import { runAtomCommand, squashAtomCommandFailure } from "@t3tools/client-runtime/state/runtime";
import { errorDisplayMessage } from "@t3tools/client-runtime/errors";
import {
  AuthOrchestrationOperateScope,
  DEFAULT_PROVIDER_INTERACTION_MODE,
  type EnvironmentId,
  type ModelProfile,
  type ModelSelection,
  type ProviderInteractionMode,
  type ThreadId,
} from "@t3tools/contracts";

import { withProfilePhaseModelOverride } from "@t3tools/shared/modelProfiles";
import { scopedThreadKey } from "../lib/scopedEntities";
import * as Dialog from "../components/ui/Dialog";
import { msg } from "gt-react-native";
import { m } from "../i18n/messages";
import { appAtomRegistry } from "./atom-registry";
import { activeComposerDraftKey, getQueuedRunEdit, isQueuedRunEditSaving } from "./queued-run-edit";
import { readEnvironmentScope } from "./session";
import { environmentThreadShells, threadEnvironment } from "./threads";
import {
  getComposerDraftSnapshot,
  releaseComposerDraftModelSelection,
  updateComposerDraftSettings,
} from "./use-composer-drafts";

/** Sets an existing thread's pick on the thread, so any next turn runs on it. */
export function selectThreadModel(
  ref: {
    readonly environmentId: EnvironmentId;
    readonly threadId: ThreadId;
    readonly draftKey?: string;
  },
  value: ModelSelection,
  options?: {
    readonly activeModelProfile?: ModelProfile | undefined;
    readonly interactionMode?: ProviderInteractionMode | undefined;
  },
): void {
  const threadKey = scopedThreadKey(ref.environmentId, ref.threadId);
  // Its own object, so an older reply for an equal pick cannot release this one.
  const modelSelection = { ...value };
  const draftKey = activeComposerDraftKey(
    threadKey,
    ref.draftKey ?? threadKey,
    getQueuedRunEdit(threadKey),
  );
  if (draftKey !== threadKey && isQueuedRunEditSaving(threadKey)) return;
  const thread = appAtomRegistry.get(environmentThreadShells.threadShellAtom(ref));
  const activeModelProfile = draftKey === threadKey ? options?.activeModelProfile : undefined;
  if (activeModelProfile) {
    const existingDraft = getComposerDraftSnapshot(draftKey);
    const nextOverrides = withProfilePhaseModelOverride(
      existingDraft.profileModelOverrides,
      {
        interactionMode:
          options?.interactionMode ?? thread?.interactionMode ?? DEFAULT_PROVIDER_INTERACTION_MODE,
        modelProfileId: activeModelProfile.id,
      },
      modelSelection,
    );
    updateComposerDraftSettings(draftKey, {
      modelSelection: undefined,
      modelSelectionScope: undefined,
      ...(nextOverrides ? { profileModelOverrides: nextOverrides } : {}),
    });
    return;
  }
  updateComposerDraftSettings(draftKey, { modelSelection, modelSelectionScope: undefined });
  if (draftKey !== threadKey) return;
  // Another instance replaces the live session, which may hold an open question; that pick
  // still waits for a sent message.
  if (
    thread?.modelSelection.instanceId !== modelSelection.instanceId ||
    !readEnvironmentScope(ref.environmentId, AuthOrchestrationOperateScope)
  ) {
    return;
  }
  void runAtomCommand(
    appAtomRegistry,
    threadEnvironment.setModelSelection,
    { environmentId: ref.environmentId, input: { threadId: ref.threadId, modelSelection } },
    { label: "change model", reportFailure: true, reportDefect: true },
  ).then((result) => {
    // Released on the reply, so a later change from another client shows.
    if (result._tag === "Success") {
      releaseComposerDraftModelSelection(threadKey, modelSelection);
    } else {
      const error = squashAtomCommandFailure(result);
      Dialog.alert(
        m(msg("Could not apply model selection")),
        m(
          msg("This model pick was not saved. {detail}", {
            detail: errorDisplayMessage(error, m) ?? m(msg("Try again.")),
          }),
        ),
      );
    }
  });
}
