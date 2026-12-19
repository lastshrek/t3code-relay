import {
  DEFAULT_SERVER_SETTINGS,
  ModelProfile,
  ORCHESTRATION_V2_WORKSPACE_PREPARATION_FAILURE_CODE,
  type OrchestrationV2Run,
  ProviderDriverKind,
  ProviderInstanceId,
  RunId,
  type ServerProvider,
} from "@t3tools/contracts";
import { describe, expect, it } from "vite-plus/test";

import {
  isFallbackEligibleFailure,
  isSameModelSelectionOverrideScope,
  modelSelectionKey,
  resolveActiveModelProfile,
  resolvePhaseBaselineModelSelection,
  resolvePhaseFallbackCandidates,
  resolvePhaseModelSelection,
  resolveProfilePhaseModelOverride,
  resolveThreadModelProfile,
  rotateModelProfilePhase,
  rotatePhaseModels,
  triedModelKeysInFailureChain,
  withProfilePhaseModelOverride,
  withoutProfilePhaseModelOverride,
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

  describe("fallback rotation and failure chain helpers", () => {
    const a = sel("codex", "model-a");
    const b = sel("claude", "model-b");
    const c = sel("acp", "model-c");
    const providers = [
      provider({}),
      provider({
        instanceId: ProviderInstanceId.make("claude"),
        driver: ProviderDriverKind.make("claudeAgent"),
      }),
      provider({
        instanceId: ProviderInstanceId.make("acp"),
        driver: ProviderDriverKind.make("acp"),
      }),
    ];

    it("rotates failed models to the tail and promotes the chosen next model", () => {
      expect(rotatePhaseModels([a, b, c], { failed: a, next: b })).toEqual([b, c, a]);
      expect(rotatePhaseModels([b, c, a], { failed: b, next: c })).toEqual([c, a, b]);
      expect(rotatePhaseModels([a, b, c], { failed: a, next: c })).toEqual([c, b, a]);
      expect(rotatePhaseModels([a, b, c], { failed: b })).toEqual([a, c, b]);
      const single = [a];
      expect(rotatePhaseModels(single, { failed: a, next: b })).toBe(single);
    });

    it("updates only the targeted profile and phase in rotateModelProfilePhase", () => {
      const profiles = [
        profile({ id: "main", thinkModels: [a, b, c], executeModels: [c, b] }),
        profile({ id: "other", thinkModels: [a, b], executeModels: [b, a] }),
      ];
      const next = rotateModelProfilePhase(profiles, "main", "think", { failed: a, next: b });
      expect(next[0]?.thinkModels).toEqual([b, c, a]);
      expect(next[0]?.executeModels).toEqual([c, b]);
      expect(next[1]).toBe(profiles[1]);
      expect(rotateModelProfilePhase(profiles, "missing", "think", { failed: a, next: b })).toBe(
        profiles,
      );
    });

    it("collects consecutive failed models along manualContinuationOfRunId", () => {
      const r1 = {
        id: RunId.make("r1"),
        modelSelection: a,
        status: "failed",
      } as OrchestrationV2Run;
      const r2 = {
        id: RunId.make("r2"),
        modelSelection: b,
        manualContinuationOfRunId: r1.id,
        status: "failed",
      } as OrchestrationV2Run;
      const r0 = {
        id: RunId.make("r0"),
        modelSelection: c,
        status: "interrupted",
      } as OrchestrationV2Run;
      const r3 = {
        id: RunId.make("r3"),
        modelSelection: a,
        manualContinuationOfRunId: r0.id,
        status: "failed",
      } as OrchestrationV2Run;

      expect(triedModelKeysInFailureChain(r2, [r1, r2])).toEqual(
        new Set([modelSelectionKey(a), modelSelectionKey(b)]),
      );
      expect(triedModelKeysInFailureChain(r3, [r0, r3])).toEqual(new Set([modelSelectionKey(a)]));
    });

    it("lists usable untried fallback candidates in order and excludes validation_error", () => {
      const target = profile({ executeModels: [a, b, c, b] });
      expect(
        resolvePhaseFallbackCandidates({
          profile: target,
          phase: "execute",
          providers,
          now,
          tried: new Set([modelSelectionKey(a)]),
        }),
      ).toEqual([b, c]);
      expect(isFallbackEligibleFailure({ class: "usage_limit" })).toBe(true);
      expect(isFallbackEligibleFailure({ class: "provider_error" })).toBe(true);
      expect(isFallbackEligibleFailure({ class: "transport_error" })).toBe(true);
      expect(isFallbackEligibleFailure({ class: "validation_error" })).toBe(false);
      expect(isFallbackEligibleFailure({ class: null })).toBe(false);
      expect(
        isFallbackEligibleFailure({
          class: "provider_error",
          code: ORCHESTRATION_V2_WORKSPACE_PREPARATION_FAILURE_CODE,
        }),
      ).toBe(false);
    });
  });

  describe("profile phase model overrides", () => {
    const e2 = sel("claude", "claude-fable-5-1");
    const t2 = sel("codex", "gpt-6.1-sol");

    it("stores and resolves per-phase overrides independently within a profile", () => {
      let overrides = withProfilePhaseModelOverride(
        undefined,
        { interactionMode: "default", modelProfileId: "main" },
        e2,
      );
      overrides = withProfilePhaseModelOverride(
        overrides,
        { interactionMode: "plan", modelProfileId: "main" },
        t2,
      );

      expect(resolveProfilePhaseModelOverride(overrides, "main", "default")).toEqual(e2);
      expect(resolveProfilePhaseModelOverride(overrides, "main", "plan")).toEqual(t2);
      expect(resolveProfilePhaseModelOverride(overrides, "other", "default")).toBeNull();
    });

    it("replaces overrides from another profile and supports per-phase or full clearing", () => {
      const mainOverrides = withProfilePhaseModelOverride(
        withProfilePhaseModelOverride(
          undefined,
          { interactionMode: "default", modelProfileId: "main" },
          e2,
        ),
        { interactionMode: "plan", modelProfileId: "main" },
        t2,
      );

      const withoutDefault = withoutProfilePhaseModelOverride(mainOverrides, "default");
      expect(resolveProfilePhaseModelOverride(withoutDefault, "main", "default")).toBeNull();
      expect(resolveProfilePhaseModelOverride(withoutDefault, "main", "plan")).toEqual(t2);
      expect(withoutProfilePhaseModelOverride(withoutDefault, "plan")).toBeUndefined();
      expect(withoutProfilePhaseModelOverride(mainOverrides)).toBeUndefined();

      const switched = withProfilePhaseModelOverride(
        mainOverrides,
        { interactionMode: "default", modelProfileId: "other" },
        e2,
      );
      expect(resolveProfilePhaseModelOverride(switched, "other", "default")).toEqual(e2);
      expect(resolveProfilePhaseModelOverride(switched, "other", "plan")).toBeNull();
    });
  });
});
