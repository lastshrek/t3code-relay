import {
  CommandId,
  isDelegatedAppThread,
  MessageId,
  type ModelSelection,
  type OrchestrationV2DomainEvent,
  type RunId,
  type ThreadId,
} from "@t3tools/contracts";
import * as KeyedLock from "@t3tools/shared/KeyedLock";
import {
  isFallbackEligibleFailure,
  type ModelProfilePhase,
  modelSelectionKey,
  resolvePhaseModelSelection,
  resolveThreadModelProfile,
  rotateModelProfilePhase,
  triedModelKeysInFailureChain,
} from "@t3tools/shared/modelProfiles";
import {
  latestExecutedRun,
  latestRootProviderFailure,
} from "@t3tools/shared/orchestrationV2ThreadError";
import * as Clock from "effect/Clock";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import type * as Scope from "effect/Scope";
import * as Semaphore from "effect/Semaphore";
import * as Stream from "effect/Stream";

import * as ProviderRegistry from "../provider/ProviderRegistry.ts";
import { forkParked } from "../serverActivation.ts";
import * as ServerSettings from "../serverSettings.ts";
import * as Orchestrator from "./Orchestrator.ts";
import * as ProjectionStore from "./ProjectionStore.ts";
import * as ThreadManagement from "./ThreadManagementService.ts";

const MAX_ATTEMPTED_RUN_IDS = 500;

export class ModelFallbackWorker extends Context.Service<
  ModelFallbackWorker,
  {
    readonly start: () => Effect.Effect<void, never, Scope.Scope>;
    readonly handleFailedRun: (threadId: ThreadId, runId: RunId) => Effect.Effect<boolean>;
  }
>()("t3/orchestration-v2/ModelFallbackWorker") {}

const make = Effect.gen(function* () {
  const projections = yield* ProjectionStore.ProjectionStoreV2;
  const orchestrator = yield* Orchestrator.OrchestratorV2;
  const threads = yield* ThreadManagement.ThreadManagementService;
  const serverSettings = yield* ServerSettings.ServerSettingsService;
  const providerRegistry = yield* ProviderRegistry.ProviderRegistry;

  const threadLocks = yield* KeyedLock.make<ThreadId>();
  const settingsUpdateLock = yield* Semaphore.make(1);
  const attemptedRunIds = new Set<RunId>();

  const rememberAttemptedRunId = (runId: RunId) => {
    if (attemptedRunIds.has(runId)) return;
    if (attemptedRunIds.size >= MAX_ATTEMPTED_RUN_IDS) {
      const oldest = attemptedRunIds.values().next().value;
      if (oldest !== undefined) attemptedRunIds.delete(oldest);
    }
    attemptedRunIds.add(runId);
  };

  const rotateProfileAfterFallback = (input: {
    readonly profileId: string;
    readonly phase: ModelProfilePhase;
    readonly failed: ModelSelection;
    readonly next: ModelSelection;
  }) =>
    settingsUpdateLock.withPermits(1)(
      Effect.gen(function* () {
        const latestSettings = yield* serverSettings.getSettings;
        const rotated = rotateModelProfilePhase(
          latestSettings.modelProfiles,
          input.profileId,
          input.phase,
          { failed: input.failed, next: input.next },
        );
        if (rotated === latestSettings.modelProfiles) return;
        yield* serverSettings.updateSettings({ modelProfiles: [...rotated] });
      }),
    );

  const handleFailedRunUnlocked = Effect.fn("ModelFallbackWorker.handleFailedRun")(function* (
    threadId: ThreadId,
    runId: RunId,
  ) {
    if (attemptedRunIds.has(runId)) return false;

    const settings = yield* serverSettings.getSettings;
    if (!settings.autoFallbackOnUsageLimit) return false;

    const thread = yield* projections.getThread(threadId);
    if (
      thread.archivedAt !== null ||
      thread.deletedAt !== null ||
      isDelegatedAppThread(thread) ||
      thread.lineage.workflowStep === true ||
      thread.workflowRun !== undefined
    ) {
      return false;
    }

    const profile = resolveThreadModelProfile(settings, thread.modelProfileId);
    if (!profile) return false;

    const records = yield* orchestrator.getThreadRecords(
      threadId,
      ["runs", "turnItems", "runtimeRequests"],
      { turnItemTypes: ["error"] },
    );
    if (records.runtimeRequests.some((request) => request.status === "pending")) return false;
    if (
      records.runs.some(
        (run) => run.status === "queued" || run.status === "preparing" || run.status === "running",
      )
    ) {
      return false;
    }

    const failedRun = latestExecutedRun(records.runs);
    if (!failedRun || failedRun.id !== runId || failedRun.status !== "failed") {
      return false;
    }

    const { messages: runMessages } = yield* orchestrator.getThreadRecords(threadId, ["messages"], {
      messageIds: [failedRun.userMessageId],
    });
    if (runMessages[0]?.scheduledTaskId !== undefined) {
      return false;
    }

    const failure = latestRootProviderFailure(failedRun, records.turnItems);
    if (!failure || !isFallbackEligibleFailure(failure)) return false;

    rememberAttemptedRunId(runId);

    const phase: ModelProfilePhase = thread.interactionMode === "plan" ? "think" : "execute";
    const tried = triedModelKeysInFailureChain(failedRun, records.runs);
    const providers = yield* providerRegistry.getProviders;
    const now = yield* Clock.currentTimeMillis;

    const resolved = resolvePhaseModelSelection({
      profile,
      phase,
      providers,
      now,
      settings,
      projectId: thread.projectId,
      tried,
    });
    if (!resolved.selection) return false;

    const nextSelection = resolved.selection;
    const deliveryKey = `${threadId}:${failedRun.id}:${modelSelectionKey(nextSelection)}`;
    yield* threads.dispatch({
      type: "message.dispatch",
      commandId: CommandId.make(`model-fallback:${deliveryKey}`),
      messageId: MessageId.make(`model-fallback:${deliveryKey}`),
      threadId,
      modelSelection: nextSelection,
      manualContinuationOfRunId: failedRun.id,
      text: "",
      attachments: [],
      dispatchMode: { type: "start_immediately" },
      createdBy: "agent",
      creationSource: "server",
    });

    yield* rotateProfileAfterFallback({
      profileId: profile.id,
      phase,
      failed: failedRun.modelSelection,
      next: nextSelection,
    });
    return true;
  });

  const handleFailedRun: ModelFallbackWorker["Service"]["handleFailedRun"] = (threadId, runId) =>
    threadLocks.withLock(
      threadId,
      handleFailedRunUnlocked(threadId, runId).pipe(
        Effect.catchCause((cause) =>
          Effect.logWarning("orchestration-v2.model-fallback.failed", {
            threadId,
            runId,
            cause,
          }).pipe(Effect.as(false)),
        ),
      ),
    );

  const handleEvent = (event: OrchestrationV2DomainEvent) => {
    if (event.type !== "run.updated" || event.payload.status !== "failed") {
      return Effect.void;
    }
    return handleFailedRun(event.threadId, event.payload.id).pipe(Effect.asVoid);
  };

  const start: ModelFallbackWorker["Service"]["start"] = Effect.fn("ModelFallbackWorker.start")(
    function* () {
      yield* forkParked(
        Stream.runForEach(orchestrator.streamDomainEvents, (event) =>
          handleEvent(event).pipe(
            Effect.catchCause((cause) =>
              Effect.logWarning("orchestration-v2.model-fallback.event-failed", {
                threadId: event.threadId,
                cause,
              }),
            ),
          ),
        ).pipe(
          Effect.catchCause((cause) =>
            Effect.logWarning("orchestration-v2.model-fallback.stream-failed", { cause }),
          ),
        ),
      );
    },
  );

  return ModelFallbackWorker.of({ start, handleFailedRun });
});

export const layerService = Layer.effect(ModelFallbackWorker, make);

export const layer = Layer.effectDiscard(
  Effect.gen(function* () {
    const worker = yield* ModelFallbackWorker;
    yield* worker.start();
  }),
).pipe(Layer.provide(layerService));
