import { errorDisplayMessage } from "@t3tools/client-runtime/errors";
import { squashAtomCommandFailure } from "@t3tools/client-runtime/state/runtime";
import type { EnvironmentId, ModelSelection, ServerConfig, ThreadId } from "@t3tools/contracts";
import { resolveThreadModelProfile } from "@t3tools/shared/modelProfiles";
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
  readonly threadId?: ThreadId;
  readonly threadTitle?: string | null;
  readonly modelProfileId?: string | null | undefined;
}): (focus: string) => Promise<boolean> {
  const gt = useGT();
  const m = useMessages();
  const navigation = useNavigation<NativeStackNavigationProp<Record<string, object | undefined>>>();
  const startWorkflow = useAtomCommand(serverEnvironment.startWorkflow, { reportFailure: false });

  return async (focus: string) => {
    const profile = resolveThreadModelProfile(input.serverConfig?.settings, input.modelProfileId);
    const think = profile?.thinkModels[0];
    const execute = profile?.executeModels[0];
    if (input.cwd === null || !think || !execute) {
      Dialog.alert(
        gt("Review not started"),
        gt("A project folder and a model profile with Think and Execute models are required."),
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
