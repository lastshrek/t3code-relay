import type { ThreadId, WorkflowRun, WorkflowRunsSnapshot, WorkflowStep } from "@t3tools/contracts";

export interface ThreadLinkedWorkflowItem {
  readonly run: WorkflowRun;
  readonly needsInput: boolean;
}

/** Workflow runs tagged to `thread:<threadId>`, annotated with whether they await user input. */
export function selectThreadLinkedWorkflowRuns(
  snapshot: WorkflowRunsSnapshot,
  threadId: ThreadId,
): ReadonlyArray<ThreadLinkedWorkflowItem> {
  const threadTag = `thread:${threadId}`;
  return snapshot.runs
    .filter((run) => run.tags?.includes(threadTag))
    .map((run) => ({
      run,
      needsInput: snapshot.questions.some((question) => question.runId === run.runId),
    }));
}

/** Pick the running agent step with a thread first, falling back to the most recent agent thread. */
export function selectWatchedAgentStep(
  steps: ReadonlyArray<WorkflowStep> | undefined,
): WorkflowStep | null {
  if (!steps) return null;
  return (
    steps.findLast(
      (step) => step.kind === "agent" && step.status === "running" && step.threadId !== null,
    ) ??
    steps.findLast((step) => step.kind === "agent" && step.threadId !== null) ??
    null
  );
}
