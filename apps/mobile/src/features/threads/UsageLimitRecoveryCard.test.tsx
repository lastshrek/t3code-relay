import type { EnvironmentThreadShell } from "@t3tools/client-runtime/state/shell";
import type { EnvironmentId } from "@t3tools/contracts";
import * as Cause from "effect/Cause";
import { AsyncResult } from "effect/reactivity";
import {
  CHATGPT_USAGE_LIMIT_CODE,
  CHATGPT_WORKSPACE_USAGE_LIMIT_CODE,
} from "@t3tools/shared/usageLimits";
import * as Clipboard from "expo-clipboard";
import type { ReactNode } from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vite-plus/test";

type ButtonProps = { label: string; disabled?: boolean; onPress: () => void };

vi.mock("react-native", () => ({
  Linking: { openURL: vi.fn() },
  Pressable: ({ children, disabled, onPress }: ButtonProps & { children: ReactNode }) => (
    <button type="button" disabled={disabled} onClick={onPress}>
      {children}
    </button>
  ),
  View: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));
vi.mock("expo-clipboard", () => ({ setStringAsync: vi.fn() }));
vi.mock("expo-crypto", () => ({
  getRandomBytes: vi.fn(() => new Uint8Array(16)),
  randomUUID: vi.fn(() => "test-uuid"),
}));
vi.mock("../../components/ProviderIcon", () => ({ ProviderIcon: () => null }));
vi.mock("../../components/ui/AppText", () => ({
  AppText: ({ children }: { children: ReactNode }) => <span>{children}</span>,
}));
vi.mock("../../components/ui/Button", () => ({
  Button: ({ label, disabled, onPress }: ButtonProps) => (
    <button type="button" disabled={disabled} onClick={onPress}>
      {label}
    </button>
  ),
}));
const mockServerConfig = vi.fn(() => null as unknown);
const mockCommand = vi.fn(async () => ({ _tag: "Success" }));
const mockClearComposerDraftModelSelection = vi.fn();
vi.mock("../../state/entities", () => ({ useEnvironmentServerConfig: () => mockServerConfig() }));
vi.mock("../../state/server", () => ({ serverEnvironment: { updateSettings: "updateSettings" } }));
vi.mock("../../state/session", () => ({ useEnvironmentScope: () => true }));
vi.mock("../../state/threads", () => ({
  threadEnvironment: { startTurn: "startTurn", updateMetadata: "updateMetadata" },
}));
vi.mock("../../state/use-atom-command", () => ({
  useAtomCommand: () => mockCommand,
}));
vi.mock("../../state/use-composer-drafts", () => ({
  clearComposerDraftModelSelection: (draftKey: string, options?: unknown) =>
    mockClearComposerDraftModelSelection(draftKey, options),
}));

import { UsageLimitRecoveryCard } from "./UsageLimitRecoveryCard";

const DAY_MS = 24 * 60 * 60 * 1000;

function failedThread(
  resetAt: string | null,
  lastErrorCode?: string,
  lastErrorClass = "usage_limit",
): EnvironmentThreadShell {
  return {
    id: "thread-1",
    updatedAt: new Date(0).toISOString(),
    snoozedUntil: null,
    latestRun: { runId: "run-1", completedAt: new Date(0).toISOString() },
    limitRecovery: null,
    runtime: { status: "failed", lastErrorClass, lastErrorCode, usageLimitResetAt: resetAt },
  } as unknown as EnvironmentThreadShell;
}

describe("UsageLimitRecoveryCard", () => {
  // Older servers report ChatGPT sharing limits as provider errors and may store a reset.
  it.each([
    [CHATGPT_USAGE_LIMIT_CODE, "usage_limit", null, ["Manage usage"]],
    [CHATGPT_WORKSPACE_USAGE_LIMIT_CODE, "usage_limit", null, ["Copy request for admin"]],
    [CHATGPT_USAGE_LIMIT_CODE, "provider_error", null, ["Manage usage"]],
    [
      CHATGPT_USAGE_LIMIT_CODE,
      "usage_limit",
      new Date(DAY_MS).toISOString(),
      ["Manage usage", "Resume at reset", "Snooze until reset"],
    ],
  ])("shows one ChatGPT notice for %s (%s, reset %s)", (code, errorClass, resetAt, actions) => {
    using _timers = { [Symbol.dispose]: () => vi.useRealTimers() };
    vi.useFakeTimers({ now: 0 });
    const container = document.createElement("div");
    const root = createRoot(container);
    using _root = { [Symbol.dispose]: () => act(() => root.unmount()) };
    act(() =>
      root.render(
        <UsageLimitRecoveryCard
          thread={failedThread(resetAt, code, errorClass)}
          environmentId={"env-1" as EnvironmentId}
        />,
      ),
    );
    expect(container.textContent).toContain("ChatGPT usage limit reached");
    expect(container.textContent).not.toContain("did not report a reset time");
    expect([...container.querySelectorAll("button")].map((button) => button.textContent)).toEqual(
      actions,
    );
  });

  it("drops a failed copy's error once a retry copies the request", async () => {
    vi.mocked(Clipboard.setStringAsync)
      .mockRejectedValueOnce(new Error("denied"))
      .mockResolvedValueOnce(true);
    const container = document.createElement("div");
    const root = createRoot(container);
    using _root = { [Symbol.dispose]: () => act(() => root.unmount()) };
    act(() =>
      root.render(
        <UsageLimitRecoveryCard
          thread={failedThread(null, CHATGPT_WORKSPACE_USAGE_LIMIT_CODE)}
          environmentId={"env-1" as EnvironmentId}
        />,
      ),
    );
    const copy = () => container.querySelector("button")!.click();
    await act(async () => copy());
    expect(container.textContent).toContain("Could not copy the request");
    await act(async () => copy());
    expect(container.textContent).toContain("Request copied");
    expect(container.textContent).not.toContain("Could not copy the request");
  });

  it("ignores a second copy while the first is still in flight", async () => {
    const first = Promise.withResolvers<boolean>();
    vi.mocked(Clipboard.setStringAsync).mockReset().mockReturnValueOnce(first.promise);
    const container = document.createElement("div");
    const root = createRoot(container);
    using _root = { [Symbol.dispose]: () => act(() => root.unmount()) };
    act(() =>
      root.render(
        <UsageLimitRecoveryCard
          thread={failedThread(null, CHATGPT_WORKSPACE_USAGE_LIMIT_CODE)}
          environmentId={"env-1" as EnvironmentId}
        />,
      ),
    );
    const copy = () => container.querySelector("button")!.click();
    act(() => copy());
    act(() => copy());
    expect(Clipboard.setStringAsync).toHaveBeenCalledTimes(1);
    await act(async () => first.resolve(true));
    expect(container.textContent).toContain("Request copied");
  });

  it("disables Snooze once a reset more than 24.8 days away passes", () => {
    using _timers = { [Symbol.dispose]: () => vi.useRealTimers() };
    vi.useFakeTimers({ now: 0 });
    const container = document.createElement("div");
    const root = createRoot(container);
    using _root = { [Symbol.dispose]: () => act(() => root.unmount()) };
    act(() =>
      root.render(
        <UsageLimitRecoveryCard
          thread={failedThread(new Date(30 * DAY_MS).toISOString())}
          environmentId={"env-1" as EnvironmentId}
        />,
      ),
    );
    const snooze = () =>
      [...container.querySelectorAll("button")].find(
        (button) => button.textContent === "Snooze until reset",
      );
    expect(snooze()?.disabled).toBe(false);
    expect(container.textContent).toContain("Usage limit reached. Resets ");
    expect([...container.querySelectorAll("button")].map((button) => button.textContent)).toEqual([
      "Resume at reset",
      "Snooze until reset",
    ]);

    act(() => vi.advanceTimersByTime(30 * DAY_MS));

    expect(snooze()?.disabled).toBe(true);
    expect(container.textContent).toContain("Usage limit reached. Reset ");
    expect([...container.querySelectorAll("button")].map((button) => button.textContent)).toEqual([
      "Resume now",
      "Snooze until reset",
    ]);
  });

  it("offers manual fallback and rotates the active profile on non-usage-limit failure even when auto-fallback is off", async () => {
    mockCommand.mockClear();
    mockServerConfig.mockReturnValue({
      providers: [
        {
          instanceId: "claudeAgent",
          driver: "claudeAgent",
          enabled: true,
          installed: true,
          status: "ready",
          auth: { status: "authenticated" },
          checkedAt: new Date(0).toISOString(),
          models: [],
          slashCommands: [],
          skills: [],
        },
        {
          instanceId: "codex",
          driver: "codex",
          enabled: true,
          installed: true,
          status: "ready",
          auth: { status: "authenticated" },
          checkedAt: new Date(0).toISOString(),
          models: [],
          slashCommands: [],
          skills: [],
        },
      ],
      settings: {
        activeModelProfileId: "profile-1",
        autoFallbackOnUsageLimit: false,
        providers: {},
        providerInstances: {},
        projectSettingsOverrides: {},
        modelProfiles: [
          {
            id: "profile-1",
            name: "Main",
            thinkModels: [{ instanceId: "claudeAgent", model: "claude-sonnet-4-6" }],
            executeModels: [
              { instanceId: "claudeAgent", model: "claude-sonnet-4-6" },
              { instanceId: "codex", model: "gpt-5.4" },
              { instanceId: "claudeAgent", model: "claude-opus-4-6" },
            ],
          },
        ],
      },
    });
    const thread = {
      ...failedThread(null, undefined, "provider_error"),
      interactionMode: "default",
      modelProfileId: "profile-1",
      modelSelection: { instanceId: "claudeAgent", model: "claude-sonnet-4-6" },
    } as unknown as EnvironmentThreadShell;

    const container = document.createElement("div");
    const root = createRoot(container);
    using _root = { [Symbol.dispose]: () => act(() => root.unmount()) };
    act(() =>
      root.render(
        <UsageLimitRecoveryCard thread={thread} environmentId={"env-1" as EnvironmentId} />,
      ),
    );
    const buttons = [...container.querySelectorAll("button")];
    expect(buttons.map((b) => b.textContent)).toEqual(["Use gpt-5.4", "Use claude-opus-4-6"]);
    await act(async () => buttons[0]!.click());
    expect(mockCommand).toHaveBeenCalledWith(
      expect.objectContaining({
        environmentId: "env-1",
        input: {
          patch: {
            modelProfiles: [
              expect.objectContaining({
                id: "profile-1",
                executeModels: [
                  { instanceId: "codex", model: "gpt-5.4" },
                  { instanceId: "claudeAgent", model: "claude-opus-4-6" },
                  { instanceId: "claudeAgent", model: "claude-sonnet-4-6" },
                ],
              }),
            ],
          },
        },
      }),
    );
    expect(mockCommand).toHaveBeenCalledWith(
      expect.objectContaining({
        environmentId: "env-1",
        input: expect.objectContaining({
          threadId: "thread-1",
          manualContinuationOfRunId: "run-1",
          modelSelection: { instanceId: "codex", model: "gpt-5.4" },
        }),
      }),
    );
    mockServerConfig.mockReturnValue(null);
  });

  it("does not rotate the profile when continuing with the fallback model fails, and respects canOperateThread", async () => {
    mockCommand.mockReset();
    mockCommand.mockResolvedValueOnce(
      AsyncResult.failure(Cause.fail(new Error("Previous session still awaits background work."))),
    );
    mockServerConfig.mockReturnValue({
      providers: [
        {
          instanceId: "claudeAgent",
          driver: "claudeAgent",
          enabled: true,
          installed: true,
          status: "ready",
          auth: { status: "authenticated" },
          checkedAt: new Date(0).toISOString(),
          models: [],
          slashCommands: [],
          skills: [],
        },
        {
          instanceId: "codex",
          driver: "codex",
          enabled: true,
          installed: true,
          status: "ready",
          auth: { status: "authenticated" },
          checkedAt: new Date(0).toISOString(),
          models: [],
          slashCommands: [],
          skills: [],
        },
      ],
      settings: {
        activeModelProfileId: "profile-1",
        autoFallbackOnUsageLimit: false,
        providers: {},
        providerInstances: {},
        projectSettingsOverrides: {},
        modelProfiles: [
          {
            id: "profile-1",
            name: "Main",
            thinkModels: [{ instanceId: "claudeAgent", model: "claude-sonnet-4-6" }],
            executeModels: [
              { instanceId: "claudeAgent", model: "claude-sonnet-4-6" },
              { instanceId: "codex", model: "gpt-5.4" },
            ],
          },
        ],
      },
    });
    const thread = {
      ...failedThread(null, undefined, "provider_error"),
      interactionMode: "default",
      modelProfileId: "profile-1",
      modelSelection: { instanceId: "claudeAgent", model: "claude-sonnet-4-6" },
    } as unknown as EnvironmentThreadShell;

    const container = document.createElement("div");
    const root = createRoot(container);
    using _root = { [Symbol.dispose]: () => act(() => root.unmount()) };
    act(() =>
      root.render(
        <UsageLimitRecoveryCard
          thread={thread}
          environmentId={"env-1" as EnvironmentId}
          canOperateThread={false}
        />,
      ),
    );
    expect(container.querySelectorAll("button")).toHaveLength(0);

    act(() =>
      root.render(
        <UsageLimitRecoveryCard
          thread={thread}
          environmentId={"env-1" as EnvironmentId}
          canOperateThread={true}
        />,
      ),
    );
    await act(async () => container.querySelector("button")!.click());
    expect(mockCommand).toHaveBeenCalledTimes(1);
    expect(container.textContent).toContain("Previous session still awaits background work.");
    mockServerConfig.mockReturnValue(null);
  });

  it("clears armed limitRecovery with null after manual fallback starts a continuation run", async () => {
    using _timers = { [Symbol.dispose]: () => vi.useRealTimers() };
    vi.useFakeTimers({ now: 0 });
    mockCommand.mockReset();
    mockClearComposerDraftModelSelection.mockReset();
    mockCommand.mockResolvedValue({ _tag: "Success" });
    const resetAt = new Date(DAY_MS).toISOString();
    mockServerConfig.mockReturnValue({
      providers: [
        {
          instanceId: "claudeAgent",
          driver: "claudeAgent",
          enabled: true,
          installed: true,
          status: "ready",
          auth: { status: "authenticated" },
          checkedAt: new Date(0).toISOString(),
          models: [],
          slashCommands: [],
          skills: [],
        },
        {
          instanceId: "codex",
          driver: "codex",
          enabled: true,
          installed: true,
          status: "ready",
          auth: { status: "authenticated" },
          checkedAt: new Date(0).toISOString(),
          models: [],
          slashCommands: [],
          skills: [],
        },
      ],
      settings: {
        activeModelProfileId: "profile-1",
        autoFallbackOnUsageLimit: false,
        providers: {},
        providerInstances: {},
        projectSettingsOverrides: {},
        modelProfiles: [
          {
            id: "profile-1",
            name: "Main",
            thinkModels: [{ instanceId: "claudeAgent", model: "claude-sonnet-4-6" }],
            executeModels: [
              { instanceId: "claudeAgent", model: "claude-sonnet-4-6" },
              { instanceId: "codex", model: "gpt-5.4" },
            ],
          },
        ],
      },
    });
    const thread = {
      ...failedThread(resetAt, undefined, "usage_limit"),
      interactionMode: "default",
      modelProfileId: "profile-1",
      modelSelection: { instanceId: "claudeAgent", model: "claude-sonnet-4-6" },
      limitRecovery: { runId: "run-1", resetAt, autoResume: true, snooze: true },
    } as unknown as EnvironmentThreadShell;

    const container = document.createElement("div");
    const root = createRoot(container);
    using _root = { [Symbol.dispose]: () => act(() => root.unmount()) };
    act(() =>
      root.render(
        <UsageLimitRecoveryCard thread={thread} environmentId={"env-1" as EnvironmentId} />,
      ),
    );
    const fallbackButton = [...container.querySelectorAll("button")].find(
      (b) => b.textContent === "Use gpt-5.4",
    );
    expect(fallbackButton).toBeDefined();
    await act(async () => fallbackButton!.click());
    expect(mockCommand).toHaveBeenCalledWith({
      environmentId: "env-1",
      input: {
        threadId: "thread-1",
        limitRecovery: null,
      },
    });
    expect(mockClearComposerDraftModelSelection).toHaveBeenCalledWith("env-1:thread-1", {
      interactionMode: "default",
    });
    mockServerConfig.mockReturnValue(null);
  });
});
