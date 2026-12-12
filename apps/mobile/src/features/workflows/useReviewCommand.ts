import { errorDisplayMessage } from "@t3tools/client-runtime/errors";
import { squashAtomCommandFailure } from "@t3tools/client-runtime/state/runtime";
import type {
  EnvironmentId,
  ModelSelection,
  ProjectId,
  ServerConfig,
  ThreadId,
} from "@t3tools/contracts";
import {
  resolvePhaseModelSelection,
  resolveThreadModelProfile,
} from "@t3tools/shared/modelProfiles";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { AsyncResult } from "effect/reactivity";
import { useGT, useMessages } from "gt-react-native";

import * as Dialog from "../../components/ui/Dialog";
import { uuidv4 } from "../../lib/uuid";
import { serverEnvironment } from "../../state/server";
import { useAtomCommand } from "../../state/use-atom-command";

export function useReviewCommand(input: {
  readonly environmentId: EnvironmentId;
  readonly serverConfig: ServerConfig | null;
  readonly cwd: string | null;
  readonly projectId?: ProjectId | null;
  readonly threadId?: ThreadId;
  readonly threadTitle?: string | null;
  readonly modelProfileId?: string | null | undefined;
  readonly fallbackModelSelection?: ModelSelection | null;
  readonly onReviewStarted?: (runId: string) => void;
}): (focus: string) => Promise<boolean> {
  const gt = useGT();
  const m = useMessages();
  const navigation = useNavigation<NativeStackNavigationProp<Record<string, object | undefined>>>();
  const startWorkflow = useAtomCommand(serverEnvironment.startWorkflow, { reportFailure: false });

  return async (focus: string) => {
    const settings = input.serverConfig?.settings;
    const providers = input.serverConfig?.providers ?? [];
    const profile = resolveThreadModelProfile(settings, input.modelProfileId);
    const nowMs = Date.now();
    const projectId = input.projectId ?? null;
    const fallback = input.fallbackModelSelection ?? null;
    const think =
      (profile
        ? (resolvePhaseModelSelection({
            profile,
            phase: "think",
            providers,
            now: nowMs,
            settings,
            projectId,
          }).selection ?? profile.thinkModels[0])
        : null) ?? fallback;
    const execute =
      (profile
        ? (resolvePhaseModelSelection({
            profile,
            phase: "execute",
            providers,
            now: nowMs,
            settings,
            projectId,
          }).selection ?? profile.executeModels[0])
        : null) ?? fallback;
    if (input.cwd === null || !think || !execute) {
      Dialog.alert(
        gt("Review not started"),
        gt("A project folder and a configured model are required."),
      );
      return false;
    }
    const modelInput = (selection: ModelSelection) => ({
      instanceId: selection.instanceId,
      model: selection.model,
      ...(selection.options ? { options: selection.options } : {}),
    });
    const result = await startWorkflow({
      environmentId: input.environmentId,
      input: {
        workflow: "review",
        input: {
          task:
            focus.length > 0
              ? focus
              : input.threadTitle
                ? `Review the current changes in ${input.threadTitle}`
                : "Review the current changes",
          project: input.cwd,
          ...(input.threadId === undefined ? {} : { threadId: input.threadId }),
          thinkModel: modelInput(think),
          executeModel: modelInput(execute),
        },
        idempotencyKey: uuidv4(),
      },
    });
    if (AsyncResult.isFailure(result)) {
      const error = squashAtomCommandFailure(result);
      Dialog.alert(
        gt("Review not started"),
        errorDisplayMessage(error, m) ?? (error instanceof Error ? error.message : String(error)),
      );
      return false;
    }
    const runId = result.value.runId;
    if (input.onReviewStarted) {
      input.onReviewStarted(runId);
      return true;
    }
    Dialog.alert(
      gt("Review started"),
      gt("Open Workflows to follow it and answer the fix question."),
      [
        { text: gt("Stay here"), style: "cancel" },
        {
          text: gt("Open run"),
          onPress: () =>
            navigation.navigate("WorkflowRun", {
              environmentId: String(input.environmentId),
              runId,
            }),
        },
      ],
    );
    return true;
  };
}
