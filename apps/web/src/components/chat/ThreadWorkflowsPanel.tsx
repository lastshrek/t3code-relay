import { scopeThreadRef } from "@t3tools/client-runtime/environment";
import type { EnvironmentId, ThreadId, WorkflowRun } from "@t3tools/contracts";
import { T, useGT } from "gt-react";
import { ArrowUpRightIcon, WorkflowIcon } from "lucide-react";

import { useRightPanelStore } from "../../rightPanelStore";
import { useEnvironmentQuery } from "../../state/query";
import { serverEnvironment } from "../../state/server";
import { cn } from "../../lib/utils";
import { ThreadDetailsControl } from "./ThreadDetailsControl";
import { ThreadDetailsSection } from "./ThreadDetailsSection";
import { THREAD_DETAILS_PANEL_ICON_CLASS } from "./threadDetailsPanelStyles";

const STATUS_DOT: Record<WorkflowRun["status"], string> = {
  running: "bg-info",
  waiting: "bg-warning",
  paused: "bg-warning",
  completed: "bg-success",
  stopped: "bg-muted-foreground/50",
  skipped: "bg-muted-foreground/40",
  cancelled: "bg-destructive/70",
};

function workflowThreadTag(threadId: ThreadId): string {
  return `thread:${threadId}`;
}

export function ThreadWorkflowsPanel({
  environmentId,
  threadId,
}: {
  readonly environmentId: EnvironmentId;
  readonly threadId: ThreadId;
}) {
  const gt = useGT();
  const live = useEnvironmentQuery(serverEnvironment.workflowsLive({ environmentId, input: {} }));
  const snapshot = live.data;
  if (live.error || snapshot == null) return null;
  const tag = workflowThreadTag(threadId);
  const runs = snapshot.runs.filter((run) => run.tags?.includes(tag) === true);
  if (runs.length === 0) return null;

  const needsAnswer = new Set(
    snapshot.questions
      .filter((question) => runs.some((run) => run.runId === question.runId))
      .map((q) => q.runId),
  );

  const threadRef = scopeThreadRef(environmentId, threadId);

  return (
    <ThreadDetailsSection headingId="thread-details-workflows-heading" title={gt("Workflows")}>
      <div className="flex flex-col">
        {runs.map((run) => (
          <ThreadDetailsControl
            key={run.runId}
            onClick={() => {
              useRightPanelStore.getState().openWorkflowRun(threadRef, run.runId, run.title);
            }}
          >
            <WorkflowIcon className={THREAD_DETAILS_PANEL_ICON_CLASS} aria-hidden />
            <span
              aria-hidden
              className={cn("size-1.5 shrink-0 rounded-full", STATUS_DOT[run.status])}
            />
            <span className="min-w-0 flex-1 truncate text-left">{run.title}</span>
            {needsAnswer.has(run.runId) ? (
              <span className="shrink-0 text-2xs text-warning">
                <T>Needs you</T>
              </span>
            ) : null}
            <ArrowUpRightIcon
              className={cn(THREAD_DETAILS_PANEL_ICON_CLASS, "opacity-60")}
              aria-hidden
            />
          </ThreadDetailsControl>
        ))}
      </div>
    </ThreadDetailsSection>
  );
}
