import {
  ThreadId,
  type WorkflowRun,
  type WorkflowRunsSnapshot,
  type WorkflowStep,
} from "@t3tools/contracts";
import { describe, expect, it } from "vite-plus/test";

import { selectThreadLinkedWorkflowRuns, selectWatchedAgentStep } from "./workflowThreadHelpers";

function makeRun(overrides: Partial<WorkflowRun> & Pick<WorkflowRun, "runId">): WorkflowRun {
  return {
    workflow: "review",
    version: 1,
    title: overrides.runId,
    status: "running",
    detail: null,
    result: null,
    pauses: 0,
    retired: false,
    resumesAt: null,
    parentRunId: null,
    parentStep: null,
    tags: [],
    startedAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
    endedAt: null,
    ...overrides,
  };
}

function makeStep(overrides: Partial<WorkflowStep> & Pick<WorkflowStep, "name">): WorkflowStep {
  return {
    kind: "agent",
    status: "completed",
    attempts: 1,
    detail: null,
    threadId: null,
    environmentId: null,
    result: null,
    said: null,
    startedAt: "2026-12-01T00:00:00.000Z",
    endedAt: null,
    ...overrides,
  };
}

describe("selectThreadLinkedWorkflowRuns", () => {
  it("filters runs tagged to the thread and flags runs awaiting input", () => {
    const threadId = ThreadId.make("thread-1");
    const snapshot: WorkflowRunsSnapshot = {
      workflows: [],
      runs: [
        makeRun({ runId: "run-1", tags: ["thread:thread-1"] }),
        makeRun({ runId: "run-2", tags: ["thread:thread-2"] }),
        makeRun({ runId: "run-3", tags: ["thread:thread-1"], status: "completed" }),
      ],
      questions: [
        {
          runId: "run-1",
          name: "fix",
          askedAt: "2026-12-01T00:01:00.000Z",
          thread: null,
          request: { title: "Fix?", choices: ["Yes", "No"] },
        },
      ],
    };

    expect(
      selectThreadLinkedWorkflowRuns(snapshot, threadId).map((item) => ({
        runId: item.run.runId,
        needsInput: item.needsInput,
      })),
    ).toEqual([
      { runId: "run-1", needsInput: true },
      { runId: "run-3", needsInput: false },
    ]);
  });
});

describe("selectWatchedAgentStep", () => {
  it("prefers the latest running agent step with a thread, otherwise the latest agent step", () => {
    const running = selectWatchedAgentStep([
      makeStep({ name: "think", status: "completed", threadId: "t-1" }),
      makeStep({ name: "execute", status: "running", threadId: "t-2" }),
      makeStep({ name: "ask", kind: "ask", status: "running", threadId: null }),
    ]);
    expect(running?.name).toBe("execute");

    const latest = selectWatchedAgentStep([
      makeStep({ name: "think", status: "completed", threadId: "t-1" }),
      makeStep({ name: "execute", status: "completed", threadId: "t-2" }),
      makeStep({ name: "summary", kind: "step", status: "completed", threadId: null }),
    ]);
    expect(latest?.name).toBe("execute");

    expect(selectWatchedAgentStep([])).toBeNull();
  });
});
