import {
  type ModelSelection,
  type ModelProfile,
  ORCHESTRATION_V2_WORKSPACE_PREPARATION_FAILURE_CODE,
  type OrchestrationV2ProviderFailureClass,
  type OrchestrationV2Run,
  type ProjectId,
  type ProviderInteractionMode,
  type ServerProvider,
  type ServerSettings,
  isProviderAvailable,
  resolveProjectProviderInstanceEnabled,
} from "@t3tools/contracts";

import { exhaustedUsageWindow } from "./usageLimits.ts";

export type ModelProfilePhase = "think" | "execute";

export interface ResolvePhaseModelInput {
  readonly profile: ModelProfile | undefined;
  readonly phase: ModelProfilePhase;
  readonly providers: readonly ServerProvider[];
  readonly now: number;
  readonly settings?: ServerSettings;
  readonly projectId?: ProjectId | null;
  /** Session IDs already tried and exhausted this run; skipped to avoid loops. */
  readonly tried?: ReadonlySet<string>;
}

export interface ResolvedPhaseModel {
  readonly selection: ModelSelection | null;
  /** The primary model was skipped because it was unavailable or out of quota. */
  readonly fellBack: boolean;
  readonly primary?: ModelSelection;
  readonly primaryResetAt?: string | null;
}

export const modelSelectionKey = (
  selection: Pick<ModelSelection, "instanceId" | "model">,
): string => `${selection.instanceId}\0${selection.model}`;

const phaseModels = (
  profile: ModelProfile | undefined,
  phase: ModelProfilePhase,
): readonly ModelSelection[] =>
  profile ? (phase === "think" ? profile.thinkModels : profile.executeModels) : [];

export function isFallbackEligibleFailure(input: {
  readonly class: OrchestrationV2ProviderFailureClass | null | undefined;
  readonly code?: string | null | undefined;
}): boolean {
  return (
    input.class !== null &&
    input.class !== undefined &&
    input.class !== "validation_error" &&
    input.code !== ORCHESTRATION_V2_WORKSPACE_PREPARATION_FAILURE_CODE
  );
}

export function triedModelKeysInFailureChain(
  run:
    | Pick<OrchestrationV2Run, "id" | "modelSelection" | "manualContinuationOfRunId">
    | null
    | undefined,
  runs: ReadonlyArray<
    Pick<OrchestrationV2Run, "id" | "modelSelection" | "manualContinuationOfRunId" | "status">
  >,
): ReadonlySet<string> {
  const tried = new Set<string>();
  if (!run) return tried;
  const byId = new Map(runs.map((candidate) => [candidate.id, candidate]));
  const visited = new Set<OrchestrationV2Run["id"]>();
  let current:
    | Pick<OrchestrationV2Run, "id" | "modelSelection" | "manualContinuationOfRunId">
    | undefined = run;
  while (current !== undefined && !visited.has(current.id)) {
    visited.add(current.id);
    tried.add(modelSelectionKey(current.modelSelection));
    const prevId = current.manualContinuationOfRunId;
    if (prevId === undefined) break;
    const prev = byId.get(prevId);
    if (prev === undefined || prev.status !== "failed") break;
    current = prev;
  }
  return tried;
}

/** True when a model can be used right now: provider healthy and quota left. */
function isSelectionUsable(
  selection: ModelSelection,
  providers: readonly ServerProvider[],
  now: number,
  settings: ServerSettings | undefined,
  projectId: ProjectId | null,
): { usable: boolean; resetAt?: string | null } {
  const provider = providers.find((entry) => entry.instanceId === selection.instanceId);
  if (!provider) return { usable: false };
  if (!provider.enabled || !provider.installed) return { usable: false };
  if (provider.auth.status === "unauthenticated") return { usable: false };
  if (!isProviderAvailable(provider)) return { usable: false };
  if (
    settings &&
    !resolveProjectProviderInstanceEnabled(settings, projectId, selection.instanceId)
  ) {
    return { usable: false };
  }
  const window = exhaustedUsageWindow(provider, now, selection.model);
  if (window) return { usable: false, resetAt: window.resetsAt ?? null };
  return { usable: true };
}

/**
 * Returns every currently usable model in the phase list in priority order,
 * excluding models already tried and deduplicating identical entries.
 */
export function resolvePhaseFallbackCandidates(
  input: ResolvePhaseModelInput,
): ReadonlyArray<ModelSelection> {
  const list = phaseModels(input.profile, input.phase);
  if (list.length === 0) return [];
  const projectId = input.projectId ?? null;
  const tried = input.tried;
  const seen = new Set<string>();
  const candidates: Array<ModelSelection> = [];
  for (const selection of list) {
    const key = modelSelectionKey(selection);
    if (tried?.has(key) || seen.has(key)) continue;
    seen.add(key);
    const { usable } = isSelectionUsable(
      selection,
      input.providers,
      input.now,
      input.settings,
      projectId,
    );
    if (usable) candidates.push(selection);
  }
  return candidates;
}

/**
 * Walks the ordered model list for a phase and returns the first usable model.
 * Missing profiles fall back to the primary without any availability check so
 * behavior is identical to the ordinary model picker when the feature is off.
 */
export function resolvePhaseModelSelection(input: ResolvePhaseModelInput): ResolvedPhaseModel {
  const list = phaseModels(input.profile, input.phase);
  if (list.length === 0) return { selection: null, fellBack: false };
  const primary = list[0]!;
  const primaryKey = modelSelectionKey(primary);
  const projectId = input.projectId ?? null;
  const tried = input.tried;
  const primaryResetAt = tried?.has(primaryKey)
    ? null
    : (isSelectionUsable(primary, input.providers, input.now, input.settings, projectId).resetAt ??
      null);
  const selection = resolvePhaseFallbackCandidates(input)[0] ?? null;
  if (selection) {
    const fellBack = modelSelectionKey(selection) !== primaryKey;
    return {
      selection,
      fellBack,
      ...(fellBack ? { primary, primaryResetAt } : {}),
    };
  }
  return {
    selection: null,
    fellBack: true,
    primary,
    primaryResetAt,
  };
}

/** Promotes `next` to the front and moves `failed` to the tail of a phase list. */
export function rotatePhaseModels(
  list: readonly ModelSelection[],
  input: {
    readonly failed?: Pick<ModelSelection, "instanceId" | "model">;
    readonly next?: Pick<ModelSelection, "instanceId" | "model">;
  },
): ReadonlyArray<ModelSelection> {
  if (list.length <= 1) return list;
  const nextKey = input.next ? modelSelectionKey(input.next) : null;
  const failedKey = input.failed ? modelSelectionKey(input.failed) : null;
  const nextItems = nextKey ? list.filter((item) => modelSelectionKey(item) === nextKey) : [];
  const failedItems =
    failedKey && failedKey !== nextKey
      ? list.filter((item) => modelSelectionKey(item) === failedKey)
      : [];
  const middleItems = list.filter((item) => {
    const key = modelSelectionKey(item);
    return key !== nextKey && key !== failedKey;
  });
  const rotated = [...nextItems, ...middleItems, ...failedItems];
  if (rotated.length === list.length && rotated.every((item, index) => item === list[index])) {
    return list;
  }
  return rotated;
}

/** Rotates the configured list for `phase` inside `profileId`, returning `profiles` unchanged if no-op. */
export function rotateModelProfilePhase(
  profiles: readonly ModelProfile[],
  profileId: string,
  phase: ModelProfilePhase,
  input: {
    readonly failed?: Pick<ModelSelection, "instanceId" | "model">;
    readonly next?: Pick<ModelSelection, "instanceId" | "model">;
  },
): ReadonlyArray<ModelProfile> {
  const field = phase === "think" ? "thinkModels" : "executeModels";
  let changed = false;
  const updated = profiles.map((profile) => {
    if (profile.id !== profileId) return profile;
    const rotated = rotatePhaseModels(profile[field], input);
    if (rotated === profile[field]) return profile;
    changed = true;
    return { ...profile, [field]: rotated };
  });
  return changed ? updated : profiles;
}

/** The active profile from settings, or undefined when unset/removed. */
export function resolveActiveModelProfile(
  settings: ServerSettings | undefined,
  profileId: string | null | undefined,
): ModelProfile | undefined {
  if (!settings || !profileId) return undefined;
  return settings.modelProfiles.find((profile) => profile.id === profileId);
}

/**
 * `undefined` follows the environment default, `null` disables profiles for the
 * thread, an id selects that profile and falls back to the default if it was deleted.
 */
export function resolveThreadModelProfile(
  settings: ServerSettings | undefined,
  threadProfileId: string | null | undefined,
): ModelProfile | undefined {
  if (threadProfileId === undefined) {
    return resolveActiveModelProfile(settings, settings?.activeModelProfileId);
  }
  if (threadProfileId === null) return undefined;
  return (
    resolveActiveModelProfile(settings, threadProfileId) ??
    resolveActiveModelProfile(settings, settings?.activeModelProfileId)
  );
}

/**
 * Scope under which a temporary manual composer model override was chosen.
 * The override stays bound to the interaction mode it was chosen in; switching
 * model profile invalidates it.
 */
export interface ModelSelectionOverrideScope {
  readonly interactionMode: ProviderInteractionMode;
  readonly modelProfileId: string | null;
}

export function isSameModelSelectionOverrideScope(
  left: ModelSelectionOverrideScope | null | undefined,
  right: ModelSelectionOverrideScope | null | undefined,
): boolean {
  if (!left || !right) return left === right;
  return (
    left.interactionMode === right.interactionMode && left.modelProfileId === right.modelProfileId
  );
}

/**
 * Per-phase manual composer model overrides bound to a single model profile.
 * Switching phases keeps each phase's manual pick; switching or disabling the profile drops them.
 */
export interface ProfilePhaseModelOverrides {
  readonly modelProfileId: string;
  readonly byPhase: Partial<Record<ProviderInteractionMode, ModelSelection>>;
}

export function resolveProfilePhaseModelOverride(
  overrides: ProfilePhaseModelOverrides | null | undefined,
  modelProfileId: string | null | undefined,
  interactionMode: ProviderInteractionMode,
): ModelSelection | null {
  if (!overrides || !modelProfileId || overrides.modelProfileId !== modelProfileId) {
    return null;
  }
  return overrides.byPhase[interactionMode] ?? null;
}

export function withProfilePhaseModelOverride(
  overrides: ProfilePhaseModelOverrides | null | undefined,
  scope: ModelSelectionOverrideScope,
  selection: ModelSelection,
): ProfilePhaseModelOverrides | undefined {
  if (!scope.modelProfileId) return undefined;
  const baseByPhase =
    overrides && overrides.modelProfileId === scope.modelProfileId ? overrides.byPhase : {};
  return {
    modelProfileId: scope.modelProfileId,
    byPhase: {
      ...baseByPhase,
      [scope.interactionMode]: selection,
    },
  };
}

export function withoutProfilePhaseModelOverride(
  overrides: ProfilePhaseModelOverrides | null | undefined,
  interactionMode?: ProviderInteractionMode,
): ProfilePhaseModelOverrides | undefined {
  if (!overrides || interactionMode === undefined) return undefined;
  if (overrides.byPhase[interactionMode] === undefined) return overrides;
  const { [interactionMode]: _removed, ...remaining } = overrides.byPhase;
  if (Object.keys(remaining).length === 0) return undefined;
  return {
    modelProfileId: overrides.modelProfileId,
    byPhase: remaining,
  };
}

/**
 * Resolves the baseline model selection for the active phase of a model profile,
 * preserving usage-limit/availability fallback and falling back to the primary
 * configured model when every candidate is currently unavailable.
 */
export function resolvePhaseBaselineModelSelection(
  input: Omit<ResolvePhaseModelInput, "phase"> & {
    readonly interactionMode: ProviderInteractionMode;
  },
): ModelSelection | null {
  if (!input.profile) return null;
  const phase = input.interactionMode === "plan" ? "think" : "execute";
  const resolved = resolvePhaseModelSelection({ ...input, phase });
  if (resolved.selection) return resolved.selection;
  const list = phase === "think" ? input.profile.thinkModels : input.profile.executeModels;
  return list[0] ?? null;
}
