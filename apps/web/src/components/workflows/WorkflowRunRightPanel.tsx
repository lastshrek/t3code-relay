import { scopeProjectRef } from "@t3tools/client-runtime/environment";
import { squashAtomCommandFailure } from "@t3tools/client-runtime/state/runtime";
import {
  allWorkflowRunNodes,
  groupWorkflowRuns,
  workflowReferenceIssue,
  workflowReferencePullRequest,
} from "@t3tools/client-runtime/workflows";
import {
  EnvironmentId,
  ThreadId,
  type ModelSelection,
  type ScopedThreadRef,
  type WorkflowRunReference,
} from "@t3tools/contracts";
import { pickModelSelection } from "@t3tools/shared/model";
import {
  resolvePhaseModelSelection,
  resolveThreadModelProfile,
} from "@t3tools/shared/modelProfiles";
import { useNavigate } from "@tanstack/react-router";
import { T, useGT } from "gt-react";
import { ExternalLinkIcon, RotateCwIcon } from "lucide-react";
import { useEffect, useState } from "react";

import { useNowMinute } from "../../hooks/useNowMinute";
import { useEnvironmentSettings } from "../../hooks/useSettings";
import { randomUUID } from "../../lib/utils";
import { getCustomModelOptionsByInstance } from "../../modelSelection";
import { providerInstanceEntriesFor } from "../../providerInstances";
import { useRightPanelStore } from "../../rightPanelStore";
import { useProject, useQuietThreadShell } from "../../state/entities";
import { useEnvironmentProviders } from "../../state/environments";
import { useEnvironmentQuery } from "../../state/query";
import { EMPTY_SERVER_PROVIDERS, serverEnvironment } from "../../state/server";
import { useAtomCommand } from "../../state/use-atom-command";
import { ProviderModelPicker } from "../chat/ProviderModelPicker";
import { Button } from "../ui/button";
import { ScrollArea } from "../ui/scroll-area";
import { toastManager } from "../ui/toast";
import { WorkflowRunFeed, type WorkflowThreadTarget } from "./WorkflowRunFeed";

export function WorkflowRunRightPanel(props: {
  readonly threadRef: ScopedThreadRef;
  readonly environmentId: EnvironmentId;
  readonly runId: string;
  readonly surfaceId: string;
}) {
  const { threadRef, environmentId, runId, surfaceId } = props;
  const gt = useGT();
  const navigate = useNavigate();
  const nowMinute = useNowMinute();
  const settings = useEnvironmentSettings(environmentId);
  const providersByEnvironment = useEnvironmentProviders();
  const providers = providersByEnvironment.get(environmentId) ?? EMPTY_SERVER_PROVIDERS;
  const thread = useQuietThreadShell(threadRef);
  const projectRef = thread ? scopeProjectRef(threadRef.environmentId, thread.projectId) : null;
  const project = useProject(projectRef);
  const live = useEnvironmentQuery(serverEnvironment.workflowsLive({ environmentId, input: {} }));
  const startWorkflow = useAtomCommand(serverEnvironment.startWorkflow, { reportFailure: false });

  const [thinkOverride, setThinkOverride] = useState<ModelSelection | null>(null);
  const [executeOverride, setExecuteOverride] = useState<ModelSelection | null>(null);
  const [restarting, setRestarting] = useState(false);

  const snapshot = live.data;
  const groups = snapshot
    ? groupWorkflowRuns(snapshot.workflows, snapshot.runs, snapshot.questions)
    : null;
  const allNodes = groups ? allWorkflowRunNodes(groups) : [];
  const node = allNodes.find((candidate) => candidate.run.runId === runId) ?? null;
  const parent =
    node?.run.parentRunId != null
      ? (allNodes.find((candidate) => candidate.run.runId === node.run.parentRunId) ?? null)
      : null;

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- syncs the live workflow run title into the right-panel tab strip store
  useEffect(() => {
    if (node?.run.title) {
      useRightPanelStore.getState().setWorkflowRunTitle(threadRef, surfaceId, node.run.title);
    }
  }, [node?.run.title, surfaceId, threadRef]);

  const entries = providerInstanceEntriesFor(providers, settings, project?.id ?? null);

  const profile = resolveThreadModelProfile(settings, thread?.modelProfileId);
  const nowMs = Date.parse(`${nowMinute}:00.000Z`);
  const fallbackSelection = thread?.modelSelection ?? project?.defaultModelSelection ?? null;

  const defaultThink =
    (profile
      ? (resolvePhaseModelSelection({
          profile,
          phase: "think",
          providers,
          now: nowMs,
          settings,
          projectId: project?.id ?? null,
        }).selection ?? profile.thinkModels[0])
      : null) ?? fallbackSelection;

  const defaultExecute =
    (profile
      ? (resolvePhaseModelSelection({
          profile,
          phase: "execute",
          providers,
          now: nowMs,
          settings,
          projectId: project?.id ?? null,
        }).selection ?? profile.executeModels[0])
      : null) ?? fallbackSelection;

  const thinkModel = thinkOverride ?? defaultThink;
  const executeModel = executeOverride ?? defaultExecute;

  const thinkModelOptions = thinkModel
    ? getCustomModelOptionsByInstance(settings, providers, thinkModel.instanceId, thinkModel.model)
    : new Map();
  const executeModelOptions = executeModel
    ? getCustomModelOptionsByInstance(
        settings,
        providers,
        executeModel.instanceId,
        executeModel.model,
      )
    : new Map();

  const cwd = thread?.worktreePath ?? project?.workspaceRoot ?? null;

  const handleRerun = async () => {
    if (restarting) return;
    if (cwd === null || !thinkModel || !executeModel) {
      toastManager.add({
        type: "warning",
        title: gt("Review not started"),
        description: gt("A project folder and a configured model are required."),
      });
      return;
    }
    setRestarting(true);
    const modelInput = (selection: ModelSelection) => ({
      instanceId: selection.instanceId,
      model: selection.model,
      ...(selection.options ? { options: selection.options } : {}),
    });
    const result = await startWorkflow({
      environmentId,
      input: {
        workflow: "review",
        input: {
          task: thread?.title
            ? `Review the current changes in ${thread.title}`
            : "Review the current changes",
          project: cwd,
          threadId: threadRef.threadId,
          thinkModel: modelInput(thinkModel),
          executeModel: modelInput(executeModel),
        },
        idempotencyKey: randomUUID(),
      },
    });
    setRestarting(false);
    if (result._tag === "Failure") {
      const error = squashAtomCommandFailure(result);
      toastManager.add({
        type: "error",
        title: gt("Review not started"),
        description: error instanceof Error ? error.message : String(error),
      });
      return;
    }
    useRightPanelStore.getState().openWorkflowRun(threadRef, result.value.runId);
  };

  const handleOpenThread = (target: WorkflowThreadTarget) => {
    if (target.environmentId === null || target.environmentId === environmentId) {
      useRightPanelStore.getState().openThread(threadRef, ThreadId.make(target.threadId));
      return;
    }
    useRightPanelStore.getState().openLinkedThread(threadRef, {
      environmentId: EnvironmentId.make(target.environmentId),
      viaEnvironmentId: environmentId,
      threadId: ThreadId.make(target.threadId),
      label: target.environmentId,
      title: node?.run.title ?? gt("Review"),
    });
  };

  const handleOpenReference = (reference: WorkflowRunReference) => {
    if (project) {
      const pr = workflowReferencePullRequest(reference);
      if (pr !== null) {
        useRightPanelStore.getState().openPullRequest(threadRef, {
          environmentId,
          projectId: project.id,
          repository: pr.repository,
          number: pr.number,
          ...(pr.host ? { host: pr.host } : {}),
          ...(reference.url ? { url: reference.url } : {}),
        });
        return;
      }
      const issue = workflowReferenceIssue(reference);
      if (issue !== null) {
        useRightPanelStore.getState().openIssue(threadRef, {
          environmentId,
          projectId: project.id,
          tracker: issue.tracker,
          scope: issue.scope,
          key: issue.key,
          ...(issue.host ? { host: issue.host } : {}),
          ...(reference.url ? { url: reference.url } : {}),
        });
        return;
      }
    }
    if (reference.url) {
      window.open(reference.url, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col bg-background">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b px-3 py-2">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          {thinkModel ? (
            <span className="inline-flex items-center gap-1">
              <span>
                <T>Review:</T>
              </span>
              <ProviderModelPicker
                environmentId={environmentId}
                activeInstanceId={thinkModel.instanceId}
                model={thinkModel.model}
                lockedProvider={null}
                instanceEntries={entries}
                modelOptionsByInstance={thinkModelOptions}
                onInstanceModelChange={(instanceId, model) =>
                  setThinkOverride(pickModelSelection(thinkModel, instanceId, model))
                }
              />
            </span>
          ) : null}
          {executeModel ? (
            <span className="inline-flex items-center gap-1">
              <span>
                <T>Fix:</T>
              </span>
              <ProviderModelPicker
                environmentId={environmentId}
                activeInstanceId={executeModel.instanceId}
                model={executeModel.model}
                lockedProvider={null}
                instanceEntries={entries}
                modelOptionsByInstance={executeModelOptions}
                onInstanceModelChange={(instanceId, model) =>
                  setExecuteOverride(pickModelSelection(executeModel, instanceId, model))
                }
              />
            </span>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Button
            size="xs"
            variant="outline"
            disabled={restarting || cwd === null || !thinkModel || !executeModel}
            onClick={() => void handleRerun()}
          >
            <RotateCwIcon className={restarting ? "size-3 animate-spin" : "size-3"} />
            <T>Re-review</T>
          </Button>
          <Button
            size="icon-xs"
            variant="ghost"
            aria-label={gt("Open in Workflows")}
            title={gt("Open in Workflows")}
            onClick={() =>
              void navigate({ to: "/workflows", search: { env: environmentId, run: runId } })
            }
          >
            <ExternalLinkIcon className="size-3.5" />
          </Button>
        </div>
      </div>

      <ScrollArea className="@container/feed min-h-0 min-w-0 flex-1">
        {snapshot === null ? (
          <p className="p-4 text-sm text-muted-foreground" role="status">
            {live.error ?? gt("Loading the run…")}
          </p>
        ) : node === null ? (
          <div className="space-y-1 p-4">
            <p className="text-sm font-medium text-foreground">
              <T>This run is not in the list</T>
            </p>
            <p className="text-xs text-muted-foreground">
              <T>It may be older than the runs this server still lists.</T>
            </p>
          </div>
        ) : (
          <WorkflowRunFeed
            environmentId={environmentId}
            node={node}
            parent={parent?.run ?? null}
            shownTab={null}
            onSelect={(nextRunId) => {
              if (nextRunId !== null) {
                useRightPanelStore.getState().openWorkflowRun(threadRef, nextRunId);
              }
            }}
            onOpenThread={handleOpenThread}
            onOpenReference={handleOpenReference}
          />
        )}
      </ScrollArea>
    </div>
  );
}

export default WorkflowRunRightPanel;
