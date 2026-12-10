import {
  DEFAULT_SERVER_SETTINGS,
  ModelProfile,
  ProviderDriverKind,
  ProviderInstanceId,
  type ServerProvider,
} from "@t3tools/contracts";
import { describe, expect, it } from "vite-plus/test";

import {
  isSameModelSelectionOverrideScope,
  resolveActiveModelProfile,
  resolvePhaseBaselineModelSelection,
  resolvePhaseModelSelection,
  resolveThreadModelProfile,
} from "./modelProfiles.ts";

const now = Date.parse("2026-09-03T12:00:00.000Z");

function provider(overrides: Partial<ServerProvider>): ServerProvider {
  return {
    instanceId: ProviderInstanceId.make("codex"),
    driver: ProviderDriverKind.make("codex"),
    enabled: true,
    installed: true,
    version: null,
    status: "ready",
    auth: { status: "authenticated" },
    checkedAt: "2026-09-03T11:00:00.000Z",
    models: [],
    slashCommands: [],
    skills: [],
    ...overrides,
  };
}

const sel = (instanceId: string, model: string) => ({
  instanceId: ProviderInstanceId.make(instanceId),
  model,
});

const profile = (overrides: Partial<ModelProfile> = {}): ModelProfile =>
  ({
    id: "main",
    name: "主力",
    thinkModels: [sel("codex", "gpt-6.1-sol")],
    executeModels: [sel("claude", "claude-fable-5-1")],
    ...overrides,
  }) as ModelProfile;

describe("resolvePhaseModelSelection", () => {
  const healthyCodex = provider({});
  const healthyClaude = provider({
    instanceId: ProviderInstanceId.make("claude"),
    driver: ProviderDriverKind.make("claudeAgent"),
  });
  const exhaustedCodex = provider({
    usageLimits: {
      checkedAt: "2026-09-03T11:00:00.000Z",
      windows: [
        {
          id: "primary",
          kind: "session",
          label: "Session",
          usedPercent: 100,
          resetsAt: "2026-09-03T14:00:00.000Z",
        },
      ],
    },
  });

  it("returns the primary for the requested phase when it is usable", () => {
    const result = resolvePhaseModelSelection({
      profile: profile(),
      phase: "think",
      providers: [healthyCodex, healthyClaude],
      now,
    });
    expect(result.selection?.model).toBe("gpt-6.1-sol");
    expect(result.fellBack).toBe(false);
  });

  it("skips an exhausted primary and falls back to the next model in order", () => {
    const result = resolvePhaseModelSelection({
      profile: profile({
        thinkModels: [sel("codex", "gpt-6.1-sol"), sel("claude", "claude-fable-5-1")],
      }),
      phase: "think",
      providers: [exhaustedCodex, healthyClaude],
      now,
    });
    expect(result.selection?.instanceId).toBe(ProviderInstanceId.make("claude"));
    expect(result.fellBack).toBe(true);
    expect(result.primaryResetAt).toBe("2026-09-03T14:00:00.000Z");
  });

  it("skips disabled providers", () => {
    const disabled = provider({ instanceId: ProviderInstanceId.make("claude"), enabled: false });
    const result = resolvePhaseModelSelection({
      profile: profile({
        executeModels: [sel("claude", "claude-fable-5-1"), sel("codex", "gpt-6.1-sol")],
      }),
      phase: "execute",
      providers: [healthyCodex, disabled],
      now,
    });
    expect(result.selection?.instanceId).toBe(ProviderInstanceId.make("codex"));
    expect(result.fellBack).toBe(true);
  });

  it("avoids retrying models already tried this run", () => {
    const result = resolvePhaseModelSelection({
      profile: profile({
        thinkModels: [sel("codex", "gpt-6.1-sol"), sel("claude", "claude-fable-5-1")],
      }),
      phase: "think",
      providers: [healthyCodex, healthyClaude],
      now,
      tried: new Set([
        `${ProviderInstanceId.make("codex")}\0gpt-6.1-sol`,
        `${ProviderInstanceId.make("claude")}\0claude-fable-5-1`,
      ]),
    });
    expect(result.selection).toBeNull();
  });

  it("resolves the active profile by id", () => {
    const p = profile();
    const settings = { ...DEFAULT_SERVER_SETTINGS, modelProfiles: [p] };
    expect(resolveActiveModelProfile(settings, "main")?.id).toBe("main");
    expect(resolveActiveModelProfile(settings, "missing")).toBeUndefined();
    expect(resolveActiveModelProfile(undefined, "main")).toBeUndefined();
  });

  describe("resolveThreadModelProfile", () => {
    const main = profile();
    const other = profile({ id: "other", name: "Other" });
    const settings = {
      ...DEFAULT_SERVER_SETTINGS,
      modelProfiles: [main, other],
      activeModelProfileId: "main",
    };

    it("follows the environment default when the thread has no choice", () => {
      expect(resolveThreadModelProfile(settings, undefined)?.id).toBe("main");
    });

    it("uses the thread's own profile", () => {
      expect(resolveThreadModelProfile(settings, "other")?.id).toBe("other");
    });

    it("turns profiles off for a thread with null", () => {
      expect(resolveThreadModelProfile(settings, null)).toBeUndefined();
    });

    it("falls back to the environment default when the chosen profile was deleted", () => {
      const withoutOther = { ...settings, modelProfiles: [main] };
      expect(resolveThreadModelProfile(withoutOther, "other")?.id).toBe("main");
    });

    it("returns undefined when the default is gone too", () => {
      const empty = { ...settings, modelProfiles: [], activeModelProfileId: "" };
      expect(resolveThreadModelProfile(empty, "other")).toBeUndefined();
      expect(resolveThreadModelProfile(empty, undefined)).toBeUndefined();
    });
  });

  describe("resolvePhaseBaselineModelSelection", () => {
    const healthyCodex = provider({});
    const healthyClaude = provider({
      instanceId: ProviderInstanceId.make("claude"),
      driver: ProviderDriverKind.make("claudeAgent"),
    });
    const exhaustedCodex = provider({
      usageLimits: {
        checkedAt: "2026-09-03T11:00:00.000Z",
        windows: [
          {
            id: "primary",
            kind: "session",
            label: "Session",
            usedPercent: 100,
            resetsAt: "2026-09-03T14:00:00.000Z",
          },
        ],
      },
    });

    it("resolves phase models with quota fallback and primary fallback", () => {
      const target = profile({
        thinkModels: [sel("codex", "gpt-6.1-sol"), sel("claude", "claude-fable-5-1")],
        executeModels: [sel("claude", "claude-fable-5-1")],
      });
      expect(
        resolvePhaseBaselineModelSelection({
          profile: target,
          interactionMode: "plan",
          providers: [exhaustedCodex, healthyClaude],
          now,
        }),
      ).toEqual(sel("claude", "claude-fable-5-1"));

      expect(
        resolvePhaseBaselineModelSelection({
          profile: target,
          interactionMode: "default",
          providers: [exhaustedCodex],
          now,
        }),
      ).toEqual(sel("claude", "claude-fable-5-1"));

      expect(
        resolvePhaseBaselineModelSelection({
          profile: undefined,
          interactionMode: "plan",
          providers: [healthyCodex],
          now,
        }),
      ).toBeNull();
    });

    it("compares model selection override scopes", () => {
      expect(
        isSameModelSelectionOverrideScope(
          { interactionMode: "plan", modelProfileId: "main" },
          { interactionMode: "plan", modelProfileId: "main" },
        ),
      ).toBe(true);
      expect(
        isSameModelSelectionOverrideScope(
          { interactionMode: "plan", modelProfileId: "main" },
          { interactionMode: "default", modelProfileId: "main" },
        ),
      ).toBe(false);
    });
  });
});
