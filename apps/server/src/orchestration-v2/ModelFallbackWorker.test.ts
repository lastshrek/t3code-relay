import {
  EnvironmentId,
  EventId,
  MessageId,
  type ModelProfile,
  type ModelSelection,
  NodeId,
  type OrchestrationV2Command,
  type OrchestrationV2ConversationMessage,
  type OrchestrationV2DomainEvent,
  type OrchestrationV2Run,
  type OrchestrationV2RuntimeRequest,
  type OrchestrationV2AppThread,
  type OrchestrationV2TurnItem,
  ORCHESTRATION_V2_WORKSPACE_PREPARATION_FAILURE_CODE,
  ProjectId,
  ProviderDriverKind,
  ProviderInstanceId,
  ProviderThreadId,
  ProviderTurnId,
  RunId,
  ScheduledTaskId,
  type ServerProvider,
  ThreadId,
  TurnItemId,
} from "@t3tools/contracts";
import { assert, describe, it } from "@effect/vitest";
import * as DateTime from "effect/DateTime";
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as PubSub from "effect/PubSub";
import * as Ref from "effect/Ref";
import * as Stream from "effect/Stream";

import * as ProviderRegistry from "../provider/ProviderRegistry.ts";
import * as ServerSettings from "../serverSettings.ts";
import * as ModelFallbackWorker from "./ModelFallbackWorker.ts";
import * as Orchestrator from "./Orchestrator.ts";
import * as ProjectionStore from "./ProjectionStore.ts";
import * as ThreadManagement from "./ThreadManagementService.ts";

const now = DateTime.makeUnsafe("2026-06-01T10:00:00.000Z");
const threadId = ThreadId.make("thread:fallback");
const projectId = ProjectId.make("project:fallback");

const sel = (instanceId: string, model: string): ModelSelection => ({
  instanceId: ProviderInstanceId.make(instanceId),
  model,
});

const E1 = sel("claudeAgent", "claude-sonnet-4-6");
const E2 = sel("codex", "gpt-5.4");
const E3 = sel("claudeAgent", "claude-opus-4-6");
const T1 = sel("codex", "o3");
const T2 = sel("claudeAgent", "claude-opus-4-6");

const baseProfile: ModelProfile = {
  id: "profile-1",
  name: "Primary",
  thinkModels: [T1, T2],
  executeModels: [E1, E2, E3],
};

function makeReadyProvider(
  instanceId: string,
  driver: string,
  models: ReadonlyArray<string>,
): ServerProvider {
  return {
    instanceId: ProviderInstanceId.make(instanceId),
    driver: ProviderDriverKind.make(driver),
    enabled: true,
    installed: true,
    version: "1.0.0",
    status: "ready",
    auth: { status: "authenticated" },
    checkedAt: "2026-06-01T10:00:00.000Z",
    models: models.map((slug) => ({
      slug,
      name: slug,
      supportsReasoning: true,
      supportsPlanMode: true,
      isCustom: false,
      capabilities: null,
    })),
    slashCommands: [],
    skills: [],
  };
}

const defaultProviders: ReadonlyArray<ServerProvider> = [
  makeReadyProvider("claudeAgent", "claudeAgent", ["claude-sonnet-4-6", "claude-opus-4-6"]),
  makeReadyProvider("codex", "codex", ["gpt-5.4", "o3"]),
];

function makeThread(
  overrides: {
    readonly interactionMode?: OrchestrationV2AppThread["interactionMode"];
    readonly modelSelection?: ModelSelection;
    readonly modelProfileId?: OrchestrationV2AppThread["modelProfileId"];
    readonly lineage?: OrchestrationV2AppThread["lineage"];
    readonly workflowRun?: OrchestrationV2AppThread["workflowRun"];
  } = {},
): OrchestrationV2AppThread {
  return {
    id: threadId,
    projectId,
    title: "Fallback test",
    createdBy: "user",
    creationSource: "web",
    providerInstanceId: ProviderInstanceId.make("claudeAgent"),
    modelSelection: overrides.modelSelection ?? E1,
    runtimeMode: "full-access",
    interactionMode: overrides.interactionMode ?? "default",
    branch: null,
    worktreePath: null,
    activeProviderThreadId: null,
    forkedFrom: null,
    createdAt: now,
    updatedAt: now,
    archivedAt: null,
    deletedAt: null,
    settledOverride: null,
    settledAt: null,
    lastVisitedAt: null,
    lineage: overrides.lineage ?? {
      relationshipToParent: null,
      parentThreadId: null,
      rootThreadId: threadId,
    },
    ...(overrides.workflowRun === undefined ? {} : { workflowRun: overrides.workflowRun }),
    modelProfileId: overrides.modelProfileId === undefined ? "profile-1" : overrides.modelProfileId,
  };
}

function makeRun(
  ordinal: number,
  modelSelection: ModelSelection,
  overrides: Partial<OrchestrationV2Run> = {},
): OrchestrationV2Run {
  return {
    id: RunId.make(`run:${ordinal}`),
    threadId,
    ordinal,
    providerInstanceId: modelSelection.instanceId,
    modelSelection,
    providerThreadId: ProviderThreadId.make(`pt:${ordinal}`),
    userMessageId: MessageId.make(`msg:${ordinal}`),
    rootNodeId: NodeId.make(`node:${ordinal}`),
    activeAttemptId: null,
    status: "failed",
    requestedAt: now,
    startedAt: now,
    completedAt: now,
    checkpointId: null,
    contextHandoffId: null,
    ...overrides,
  };
}

function makeFailureItem(
  ordinal: number,
  failureClass: "usage_limit" | "provider_error" | "transport_error" | "validation_error",
  message = "model unavailable",
  code: string | null = null,
): OrchestrationV2TurnItem {
  return {
    id: TurnItemId.make(`err:${ordinal}`),
    threadId,
    runId: RunId.make(`run:${ordinal}`),
    nodeId: NodeId.make(`node:${ordinal}`),
    providerThreadId: ProviderThreadId.make(`pt:${ordinal}`),
    providerTurnId: ProviderTurnId.make(`pturn:${ordinal}`),
    nativeItemRef: null,
    parentItemId: null,
    ordinal,
    status: "failed",
    title: "Turn failed",
    startedAt: now,
    completedAt: now,
    updatedAt: now,
    type: "error",
    failure: {
      class: failureClass,
      message,
      code,
      retryable: null,
    },
  };
}

function layerFor(input: {
  readonly thread?: OrchestrationV2AppThread;
  readonly runs: ReadonlyArray<OrchestrationV2Run>;
  readonly messages?: ReadonlyArray<OrchestrationV2ConversationMessage>;
  readonly turnItems: ReadonlyArray<OrchestrationV2TurnItem>;
  readonly runtimeRequests?: ReadonlyArray<OrchestrationV2RuntimeRequest>;
  readonly providers?: ReadonlyArray<ServerProvider>;
  readonly autoFallback?: boolean;
  readonly profile?: ModelProfile;
  readonly dispatched?: Ref.Ref<Array<OrchestrationV2Command>>;
  readonly failDispatch?: boolean;
  readonly domainEvents?: PubSub.PubSub<OrchestrationV2DomainEvent>;
}) {
  const thread = input.thread ?? makeThread();
  const profile = input.profile ?? baseProfile;
  const runtimeRequests = input.runtimeRequests ?? [];

  const projectionLayer = Layer.succeed(ProjectionStore.ProjectionStoreV2, {
    getThread: () => Effect.succeed(thread),
  } as unknown as ProjectionStore.ProjectionStoreV2["Service"]);

  const orchestratorLayer = Layer.succeed(Orchestrator.OrchestratorV2, {
    getThreadRecords: (_threadId: ThreadId, fields: ReadonlyArray<string>) =>
      fields.includes("messages")
        ? Effect.succeed({
            messages: [...(input.messages ?? [])],
          })
        : Effect.succeed({
            runs: [...input.runs],
            turnItems: [...input.turnItems],
            runtimeRequests: [...runtimeRequests],
          }),
    streamDomainEvents: input.domainEvents ? Stream.fromPubSub(input.domainEvents) : Stream.empty,
  } as unknown as Orchestrator.OrchestratorV2["Service"]);

  const threadsLayer = Layer.succeed(ThreadManagement.ThreadManagementService, {
    dispatch: (command: OrchestrationV2Command) =>
      input.failDispatch
        ? Effect.fail(
            new Orchestrator.OrchestratorDispatchError({
              commandId: command.commandId,
              commandType: command.type,
              cause: "dispatch rejected",
            }),
          )
        : input.dispatched
          ? Ref.update(input.dispatched, (list) => [...list, command]).pipe(Effect.asVoid)
          : Effect.void,
  } as unknown as ThreadManagement.ThreadManagementService["Service"]);

  const providerRegistryLayer = Layer.succeed(ProviderRegistry.ProviderRegistry, {
    getProviders: Effect.succeed(input.providers ?? defaultProviders),
  } as unknown as ProviderRegistry.ProviderRegistry["Service"]);

  const settingsLayer = ServerSettings.layerTest({
    activeModelProfileId: profile.id,
    modelProfiles: [profile],
    autoFallbackOnUsageLimit: input.autoFallback ?? true,
  });

  const deps = Layer.mergeAll(
    projectionLayer,
    orchestratorLayer,
    threadsLayer,
    providerRegistryLayer,
    settingsLayer,
  );

  return {
    settingsLayer,
    workerServiceLayer: ModelFallbackWorker.layerService.pipe(Layer.provideMerge(deps)),
    workerStreamLayer: ModelFallbackWorker.layer.pipe(Layer.provideMerge(deps)),
  };
}

describe("ModelFallbackWorker", () => {
  it.effect("dispatches manual continuation on the next candidate and rotates the profile", () =>
    Effect.gen(function* () {
      const dispatched = yield* Ref.make<Array<OrchestrationV2Command>>([]);
      const run1 = makeRun(1, E1);
      const env = layerFor({
        runs: [run1],
        turnItems: [makeFailureItem(1, "provider_error")],
        dispatched,
      });

      yield* Effect.gen(function* () {
        const worker = yield* ModelFallbackWorker.ModelFallbackWorker;
        const settingsSvc = yield* ServerSettings.ServerSettingsService;
        const acted = yield* worker.handleFailedRun(threadId, run1.id);
        assert.isTrue(acted);

        const commands = yield* Ref.get(dispatched);
        assert.lengthOf(commands, 1);
        const cmd = commands[0]!;
        assert.equal(cmd.type, "message.dispatch");
        if (cmd.type === "message.dispatch") {
          assert.deepEqual(cmd.modelSelection, E2);
          assert.equal(cmd.manualContinuationOfRunId, run1.id);
          assert.equal(cmd.createdBy, "agent");
          assert.equal(cmd.creationSource, "server");
        }

        const updated = yield* settingsSvc.getSettings;
        assert.deepEqual(updated.modelProfiles[0]?.executeModels, [E2, E3, E1]);
      }).pipe(Effect.provide(env.workerServiceLayer));
    }),
  );

  it.effect(
    "continues through multiple hops without retrying already-failed candidates and stops when exhausted",
    () =>
      Effect.gen(function* () {
        const dispatched = yield* Ref.make<Array<OrchestrationV2Command>>([]);
        const run1 = makeRun(1, E1);
        const run2 = makeRun(2, E2, { manualContinuationOfRunId: run1.id });
        const rotatedProfile: ModelProfile = {
          ...baseProfile,
          executeModels: [E2, E3, E1],
        };

        const env2 = layerFor({
          thread: makeThread({ modelSelection: E2 }),
          runs: [run1, run2],
          turnItems: [makeFailureItem(1, "provider_error"), makeFailureItem(2, "transport_error")],
          profile: rotatedProfile,
          dispatched,
        });

        yield* Effect.gen(function* () {
          const worker = yield* ModelFallbackWorker.ModelFallbackWorker;
          const settingsSvc = yield* ServerSettings.ServerSettingsService;
          const acted = yield* worker.handleFailedRun(threadId, run2.id);
          assert.isTrue(acted);

          const commands = yield* Ref.get(dispatched);
          assert.lengthOf(commands, 1);
          if (commands[0]?.type === "message.dispatch") {
            assert.deepEqual(commands[0].modelSelection, E3);
            assert.equal(commands[0].manualContinuationOfRunId, run2.id);
          }
          const updated = yield* settingsSvc.getSettings;
          assert.deepEqual(updated.modelProfiles[0]?.executeModels, [E3, E1, E2]);
        }).pipe(Effect.provide(env2.workerServiceLayer));

        // All three models failed in one chain -> stop automatically without looping.
        const exhaustedDispatched = yield* Ref.make<Array<OrchestrationV2Command>>([]);
        const run3 = makeRun(3, E3, { manualContinuationOfRunId: run2.id });
        const exhaustedProfile: ModelProfile = {
          ...baseProfile,
          executeModels: [E3, E1, E2],
        };
        const env3 = layerFor({
          thread: makeThread({ modelSelection: E3 }),
          runs: [run1, run2, run3],
          turnItems: [
            makeFailureItem(1, "provider_error"),
            makeFailureItem(2, "transport_error"),
            makeFailureItem(3, "usage_limit"),
          ],
          profile: exhaustedProfile,
          dispatched: exhaustedDispatched,
        });

        yield* Effect.gen(function* () {
          const worker = yield* ModelFallbackWorker.ModelFallbackWorker;
          const settingsSvc = yield* ServerSettings.ServerSettingsService;
          const acted = yield* worker.handleFailedRun(threadId, run3.id);
          assert.isFalse(acted);
          assert.lengthOf(yield* Ref.get(exhaustedDispatched), 0);
          const settings = yield* settingsSvc.getSettings;
          assert.deepEqual(settings.modelProfiles[0]?.executeModels, [E3, E1, E2]);
        }).pipe(Effect.provide(env3.workerServiceLayer));
      }),
  );

  it.effect("rotates thinkModels when the thread is in plan mode", () =>
    Effect.gen(function* () {
      const dispatched = yield* Ref.make<Array<OrchestrationV2Command>>([]);
      const run1 = makeRun(1, T1);
      const env = layerFor({
        thread: makeThread({ interactionMode: "plan", modelSelection: T1 }),
        runs: [run1],
        turnItems: [makeFailureItem(1, "provider_error")],
        dispatched,
      });

      yield* Effect.gen(function* () {
        const worker = yield* ModelFallbackWorker.ModelFallbackWorker;
        const settingsSvc = yield* ServerSettings.ServerSettingsService;
        const acted = yield* worker.handleFailedRun(threadId, run1.id);
        assert.isTrue(acted);
        const settings = yield* settingsSvc.getSettings;
        assert.deepEqual(settings.modelProfiles[0]?.thinkModels, [T2, T1]);
        assert.deepEqual(settings.modelProfiles[0]?.executeModels, [E1, E2, E3]);
      }).pipe(Effect.provide(env.workerServiceLayer));
    }),
  );

  it.effect(
    "skips auto-fallback when disabled, validation_error, interrupted, pending approval, or profile unset",
    () =>
      Effect.gen(function* () {
        const run1 = makeRun(1, E1);
        const scenarios = [
          layerFor({
            runs: [run1],
            turnItems: [makeFailureItem(1, "provider_error")],
            autoFallback: false,
          }),
          layerFor({
            runs: [run1],
            turnItems: [makeFailureItem(1, "validation_error")],
          }),
          layerFor({
            runs: [{ ...run1, status: "interrupted" }],
            turnItems: [],
          }),
          layerFor({
            runs: [run1],
            turnItems: [makeFailureItem(1, "provider_error")],
            runtimeRequests: [
              { id: "req:1", status: "pending" } as unknown as OrchestrationV2RuntimeRequest,
            ],
          }),
          layerFor({
            thread: makeThread({ modelProfileId: null }),
            runs: [run1],
            turnItems: [makeFailureItem(1, "provider_error")],
          }),
          layerFor({
            runs: [run1],
            turnItems: [],
          }),
          layerFor({
            runs: [run1],
            turnItems: [
              makeFailureItem(
                1,
                "provider_error",
                "worktree failed",
                ORCHESTRATION_V2_WORKSPACE_PREPARATION_FAILURE_CODE,
              ),
            ],
          }),
          layerFor({
            thread: makeThread({
              lineage: {
                relationshipToParent: "subagent",
                parentThreadId: ThreadId.make("thread:parent"),
                rootThreadId: ThreadId.make("thread:parent"),
              },
            }),
            runs: [run1],
            turnItems: [makeFailureItem(1, "provider_error")],
          }),
          layerFor({
            thread: makeThread({
              workflowRun: {
                environmentId: EnvironmentId.make("env-1"),
                runId: "wf-run-1",
                workflow: "wf-1",
                step: "step-1",
              },
            }),
            runs: [run1],
            turnItems: [makeFailureItem(1, "provider_error")],
          }),
          layerFor({
            runs: [run1],
            messages: [
              {
                id: run1.userMessageId,
                scheduledTaskId: ScheduledTaskId.make("sched-1"),
              } as OrchestrationV2ConversationMessage,
            ],
            turnItems: [makeFailureItem(1, "provider_error")],
          }),
        ];

        for (const env of scenarios) {
          yield* Effect.gen(function* () {
            const worker = yield* ModelFallbackWorker.ModelFallbackWorker;
            const acted = yield* worker.handleFailedRun(threadId, run1.id);
            assert.isFalse(acted);
          }).pipe(Effect.provide(env.workerServiceLayer));
        }
      }),
  );

  it.effect("does not rotate the profile when fallback dispatch is rejected", () =>
    Effect.gen(function* () {
      const run1 = makeRun(1, E1);
      const env = layerFor({
        runs: [run1],
        turnItems: [makeFailureItem(1, "provider_error")],
        failDispatch: true,
      });

      yield* Effect.gen(function* () {
        const worker = yield* ModelFallbackWorker.ModelFallbackWorker;
        const settingsSvc = yield* ServerSettings.ServerSettingsService;
        const acted = yield* worker.handleFailedRun(threadId, run1.id);
        assert.isFalse(acted);
        const settings = yield* settingsSvc.getSettings;
        assert.deepEqual(settings.modelProfiles[0]?.executeModels, [E1, E2, E3]);
      }).pipe(Effect.provide(env.workerServiceLayer));
    }),
  );

  it.effect("reacts to run.updated failed domain events via ModelFallbackWorker.layer", () =>
    Effect.gen(function* () {
      const dispatched = yield* Ref.make<Array<OrchestrationV2Command>>([]);
      const dispatchDone = yield* Deferred.make<void>();
      const subscribed = yield* Deferred.make<void>();
      const domainEvents = yield* PubSub.unbounded<OrchestrationV2DomainEvent>();
      const run1 = makeRun(1, E1);

      const base = layerFor({
        runs: [run1],
        turnItems: [makeFailureItem(1, "provider_error")],
        domainEvents,
      });

      const interceptThreads = Layer.succeed(ThreadManagement.ThreadManagementService, {
        dispatch: (command: OrchestrationV2Command) =>
          Ref.update(dispatched, (list) => [...list, command]).pipe(
            Effect.andThen(Deferred.succeed(dispatchDone, undefined)),
            Effect.asVoid,
          ),
      } as unknown as ThreadManagement.ThreadManagementService["Service"]);

      const layer = ModelFallbackWorker.layer.pipe(
        Layer.provide(
          Layer.mergeAll(
            Layer.succeed(ProjectionStore.ProjectionStoreV2, {
              getThread: () => Effect.succeed(makeThread()),
            } as unknown as ProjectionStore.ProjectionStoreV2["Service"]),
            Layer.succeed(Orchestrator.OrchestratorV2, {
              getThreadRecords: (_threadId: ThreadId, fields: ReadonlyArray<string>) =>
                fields.includes("messages")
                  ? Effect.succeed({ messages: [] })
                  : Effect.succeed({
                      runs: [run1],
                      turnItems: [makeFailureItem(1, "provider_error")],
                      runtimeRequests: [],
                    }),
              streamDomainEvents: Stream.unwrap(
                Effect.gen(function* () {
                  const sub = yield* PubSub.subscribe(domainEvents);
                  yield* Deferred.succeed(subscribed, undefined);
                  return Stream.fromSubscription(sub);
                }),
              ),
            } as unknown as Orchestrator.OrchestratorV2["Service"]),
            interceptThreads,
            Layer.succeed(ProviderRegistry.ProviderRegistry, {
              getProviders: Effect.succeed(defaultProviders),
            } as unknown as ProviderRegistry.ProviderRegistry["Service"]),
            base.settingsLayer,
          ),
        ),
      );

      yield* Effect.scoped(
        Effect.gen(function* () {
          yield* Deferred.await(subscribed);
          yield* PubSub.publish(domainEvents, {
            id: EventId.make("evt:1"),
            type: "run.updated",
            threadId,
            runId: run1.id,
            nodeId: NodeId.make("node:1"),
            providerInstanceId: run1.providerInstanceId,
            occurredAt: now,
            payload: run1,
          });
          yield* Deferred.await(dispatchDone);
          const commands = yield* Ref.get(dispatched);
          assert.lengthOf(commands, 1);
          if (commands[0]?.type === "message.dispatch") {
            assert.deepEqual(commands[0].modelSelection, E2);
            assert.equal(commands[0].manualContinuationOfRunId, run1.id);
          }
        }).pipe(Effect.provide(layer)),
      );
    }),
  );
});
