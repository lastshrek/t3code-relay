import { normalizeProviderAccentColor } from "@t3tools/client-runtime/state/provider-instance-display";
import {
  isProviderAvailable,
  PROVIDER_DISPLAY_NAMES,
  type ServerProvider,
  type ServerProviderUsageWindow,
  type UsageProviderKind,
} from "@t3tools/contracts";
import {
  collectHttpQuotaSources,
  collectLimitAccounts,
  collectLimitPools,
  displayLimitWindows,
  paceOf,
  paceRemainingPercent,
  remainingPercent,
  unshownFailedHubAccounts,
  type LimitPace,
  type LimitPool,
  type LimitPoolWindow,
  type LimitPresentations,
} from "@t3tools/shared/usageLimits";
import { cursorUsageWindowDetails, formatDuration } from "@t3tools/shared/usageLimitsCopy";
import { msg } from "gt-react";

import { m, type MessageResolver } from "../../i18n/messages";
import { providerClients } from "../settings/providerDriverMeta";
import { PROVIDER_PRESENTATION } from "../usage/usageProviders";

export type UsageTone = "error" | "warning" | "normal";

export interface SidebarUsageWindowDetail {
  readonly id: string;
  readonly kind: ServerProviderUsageWindow["kind"];
  readonly label: string;
  readonly remainingPercent: number;
  readonly tone: UsageTone;
  readonly pace: LimitPace | null;
  readonly tick: number | null;
  readonly resetsAtMs: number | null;
  readonly resetsAtIso: string | null;
  readonly resetDuration: string | null;
  readonly restoresPercent: number | null;
}

export interface SidebarUsageUnavailableStatus {
  readonly kind: "unauthenticated" | "error" | "unavailable";
  readonly shortLabel: string;
  readonly detail: string;
}

export interface SidebarUsageRow {
  readonly key: string;
  readonly kind: "pool" | "account" | "http" | "unavailable";
  readonly driver: ServerProvider["driver"] | null;
  readonly shortName: string;
  readonly fullName: string;
  readonly subtitle: string | null;
  readonly accentColor: string;
  readonly showInstanceBadge: boolean;
  readonly accountCount: number;
  readonly isPooled: boolean;
  readonly primary: SidebarUsageWindowDetail | null;
  readonly windows: readonly SidebarUsageWindowDetail[];
  readonly unavailable: SidebarUsageUnavailableStatus | null;
  readonly targetRoute: "/usage" | "/settings/providers";
}

export interface SidebarUsageSummary {
  readonly rows: readonly SidebarUsageRow[];
  readonly mostUrgent: SidebarUsageRow | null;
  readonly latestCheckedAtMs: number | null;
}

const WINDOW_KIND_PRIORITY: Record<ServerProviderUsageWindow["kind"], number> = {
  session: 0,
  weekly: 1,
  monthly: 2,
  other: 3,
};

const COMPACT_DRIVER_NAMES: Partial<Record<string, string>> = {
  claudeAgent: "Claude",
  grok: "Grok",
  muse: "Muse",
};

/** Built-in drivers enabled without user action; skip bare unauthenticated stubs unless multi-instance or failed. */
const DEFAULT_ENABLED_DRIVERS = new Set<string>(["codex", "claudeAgent"]);

function usageToneForRemaining(remaining: number): UsageTone {
  if (remaining <= 10) return "error";
  if (remaining <= 20) return "warning";
  return "normal";
}

function driverBarColor(driver: ServerProvider["driver"] | null): string {
  if (driver === null) return "var(--foreground)";
  const presentation = Object.values(PROVIDER_PRESENTATION).find(
    (entry) => entry.driverKind === driver,
  );
  return presentation?.color ?? "var(--foreground)";
}

function driverFullName(driver: ServerProvider["driver"]): string {
  const presentation = Object.values(PROVIDER_PRESENTATION).find(
    (entry) => entry.driverKind === driver,
  );
  return providerClients.get(driver)?.label ?? presentation?.label ?? String(driver);
}

function driverShortName(driver: ServerProvider["driver"]): string {
  return COMPACT_DRIVER_NAMES[driver] ?? driverFullName(driver);
}

function isHealthyNativeProvider(provider: ServerProvider): boolean {
  const limits = provider.usageLimits;
  return (
    provider.enabled &&
    provider.installed &&
    isProviderAvailable(provider) &&
    limits !== undefined &&
    !limits.unavailable &&
    limits.windows.length > 0
  );
}

function normalizedEmail(email: string | undefined): string | null {
  const trimmed = email?.trim().toLowerCase();
  return trimmed ? trimmed : null;
}

function emailFromLimits(limits: ServerProvider["usageLimits"] | undefined): string | undefined {
  const fingerprint = limits?.credentialFingerprint;
  if (!fingerprint?.startsWith("email:")) return undefined;
  const value = fingerprint.slice("email:".length).trim();
  return value || undefined;
}

function isCustomDisplayName(
  displayName: string | null | undefined,
  driver: ServerProvider["driver"],
): string | null {
  const trimmed = displayName?.trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  if (
    lower === driverShortName(driver).toLowerCase() ||
    lower === driverFullName(driver).toLowerCase() ||
    lower === PROVIDER_DISPLAY_NAMES[driver]?.toLowerCase()
  ) {
    return null;
  }
  return trimmed;
}

function emailLocalPart(email: string | undefined): string | null {
  const trimmed = email?.trim();
  if (!trimmed) return null;
  const at = trimmed.indexOf("@");
  return at > 0 ? trimmed.slice(0, at) : trimmed;
}

function resolveDistinctLabels(
  candidates: ReadonlyArray<{
    readonly displayName: string | null | undefined;
    readonly email: string | undefined;
    readonly fallbackId: string;
    readonly driver: ServerProvider["driver"];
  }>,
): ReadonlyArray<{
  readonly shortName: string;
  readonly fullName: string;
  readonly subtitle: string | null;
}> {
  const localCounts = new Map<string, number>();
  for (const item of candidates) {
    const local = emailLocalPart(item.email)?.toLowerCase();
    if (local) localCounts.set(local, (localCounts.get(local) ?? 0) + 1);
  }
  const provisional = candidates.map((item) => {
    const custom = isCustomDisplayName(item.displayName, item.driver);
    if (custom) return custom;
    const email = item.email?.trim();
    const local = emailLocalPart(email);
    if (local) {
      return (localCounts.get(local.toLowerCase()) ?? 0) > 1 && email ? email : local;
    }
    return item.fallbackId;
  });
  const nameCounts = new Map<string, number>();
  for (const name of provisional) {
    const key = name.toLowerCase();
    nameCounts.set(key, (nameCounts.get(key) ?? 0) + 1);
  }
  return candidates.map((item, index) => {
    const base = provisional[index]!;
    const duplicate = (nameCounts.get(base.toLowerCase()) ?? 0) > 1;
    const shortName = duplicate && item.fallbackId !== base ? `${base} (${item.fallbackId})` : base;
    const full = driverFullName(item.driver);
    const fullName =
      shortName.toLowerCase() === full.toLowerCase() ? full : `${full} · ${shortName}`;
    const email = item.email?.trim() ?? null;
    const subtitle = email && email.toLowerCase() !== shortName.toLowerCase() ? email : null;
    return { shortName, fullName, subtitle };
  });
}

function buildNativeUnavailableStatus(
  provider: ServerProvider,
  resolve: MessageResolver,
): SidebarUsageUnavailableStatus {
  const limitsMsg = provider.usageLimits?.unavailable?.message;
  const unavailableReason = provider.usageLimits?.unavailable?.reason;
  const needsAuth =
    provider.auth.status === "unauthenticated" ||
    (provider.driver === "antigravity" &&
      unavailableReason === "unsupported" &&
      /sign in/i.test(limitsMsg ?? ""));
  if (needsAuth) {
    return {
      kind: "unauthenticated",
      shortLabel: resolve(msg("Sign in")),
      detail: limitsMsg ?? provider.message ?? resolve(msg("Sign in to view usage limits.")),
    };
  }
  if (!provider.installed || !isProviderAvailable(provider) || provider.status === "error") {
    return {
      kind: "error",
      shortLabel: resolve(msg("Error")),
      detail:
        provider.message ??
        provider.unavailableReason ??
        limitsMsg ??
        resolve(msg("Could not read limits.")),
    };
  }
  return {
    kind: "unavailable",
    shortLabel: resolve(msg("Unavailable")),
    detail: limitsMsg ?? provider.message ?? resolve(msg("Could not read limits.")),
  };
}

function shouldSurfaceUnavailableNative(
  provider: ServerProvider,
  totalKnownForDriver: number,
): boolean {
  if (totalKnownForDriver >= 2) return true;
  if (provider.usageLimits?.unavailable?.reason === "probeFailed") return true;
  if (DEFAULT_ENABLED_DRIVERS.has(provider.driver)) return false;
  if (provider.driver === "antigravity" && provider.usageLimits?.unavailable !== undefined) {
    return true;
  }
  return (
    provider.auth.status === "unauthenticated" ||
    provider.status === "error" ||
    !isProviderAvailable(provider)
  );
}

function filterPresentationsByHiddenProviders(
  presentations: LimitPresentations,
  hiddenProviders: ReadonlySet<UsageProviderKind>,
): LimitPresentations {
  if (hiddenProviders.size === 0) return presentations;
  const hiddenDrivers = new Set<ServerProvider["driver"]>(
    [...hiddenProviders].map((provider) => PROVIDER_PRESENTATION[provider].driverKind),
  );
  const isVisible = (driver: ServerProvider["driver"]) => !hiddenDrivers.has(driver);
  return new Map(
    [...presentations].map(([id, presentation]) => {
      const config = presentation.serverConfig;
      if (config === null) return [id, presentation] as const;
      return [
        id,
        {
          ...presentation,
          serverConfig: {
            ...config,
            providers: config.providers.filter((provider) => isVisible(provider.driver)),
            usageLimitSources: config.usageLimitSources?.flatMap((source) => {
              const accounts = source.accounts.filter((account) => isVisible(account.driver));
              return accounts.length === 0 && source.accounts.length > 0
                ? []
                : [{ ...source, accounts }];
            }),
          },
        },
      ] as const;
    }),
  );
}

function toPoolWindowDetail(
  window: LimitPoolWindow,
  label: string,
  now: number,
  resolve: MessageResolver,
): SidebarUsageWindowDetail {
  const pooled = window.columns.length > 1;
  const nextReset =
    window.resets.find((reset) => reset.at > now && (!pooled || reset.restoresPercent > 0)) ??
    window.resets.find((reset) => reset.at > now) ??
    null;
  const tick =
    window.members.length === 1 ? paceRemainingPercent(window.members[0]!.window, now) : null;
  return {
    id: `${window.kind}:${window.id}`,
    kind: window.kind,
    label,
    remainingPercent: window.remainingPercent,
    tone: usageToneForRemaining(window.remainingPercent),
    pace: window.pace,
    tick,
    resetsAtMs: nextReset?.at ?? null,
    resetsAtIso: nextReset?.member.window.resetsAt ?? null,
    resetDuration: nextReset ? formatDuration(nextReset.at - now, resolve) : null,
    restoresPercent:
      pooled && nextReset && nextReset.restoresPercent > 0 ? nextReset.restoresPercent : null,
  };
}

function toHttpWindowDetail(
  window: ServerProviderUsageWindow,
  now: number,
  resolve: MessageResolver,
): SidebarUsageWindowDetail {
  const remaining = remainingPercent(window);
  const resetsAtMs = window.resetsAt ? Date.parse(window.resetsAt) : Number.NaN;
  const upcomingResetMs = Number.isFinite(resetsAtMs) && resetsAtMs > now ? resetsAtMs : null;
  return {
    id: `${window.kind}:${window.id}`,
    kind: window.kind,
    label: window.label,
    remainingPercent: remaining,
    tone: usageToneForRemaining(remaining),
    pace: paceOf(window, now),
    tick: paceRemainingPercent(window, now),
    resetsAtMs: upcomingResetMs,
    resetsAtIso: upcomingResetMs !== null ? (window.resetsAt ?? null) : null,
    resetDuration: upcomingResetMs !== null ? formatDuration(upcomingResetMs - now, resolve) : null,
    restoresPercent: null,
  };
}

function pickPrimaryWindow(
  windows: readonly SidebarUsageWindowDetail[],
): SidebarUsageWindowDetail | null {
  if (windows.length === 0) return null;
  const sorted = [...windows].sort(
    (left, right) =>
      left.remainingPercent - right.remainingPercent ||
      WINDOW_KIND_PRIORITY[left.kind] - WINDOW_KIND_PRIORITY[right.kind],
  );
  return sorted[0] ?? null;
}

function rowSeverityRank(row: SidebarUsageRow): number {
  if (row.primary) {
    switch (row.primary.tone) {
      case "error":
        return 0;
      case "warning":
        return 1;
      case "normal":
        return 2;
    }
  }
  return row.unavailable?.kind === "error" ? 3 : 4;
}

function buildWindowsForPool(
  pool: LimitPool,
  now: number,
  resolve: MessageResolver,
): readonly SidebarUsageWindowDetail[] {
  const displayed = displayLimitWindows(pool);
  return displayed.map((window) => {
    const cursorLabel =
      pool.driver === "cursor"
        ? cursorUsageWindowDetails(window.id, pool, resolve)?.label
        : undefined;
    return toPoolWindowDetail(window, cursorLabel ?? window.label, now, resolve);
  });
}

type UnavailableCandidate =
  | {
      readonly kind: "native";
      readonly key: string;
      readonly driver: ServerProvider["driver"];
      readonly provider: ServerProvider;
      readonly displayName: string | undefined;
      readonly email: string | undefined;
      readonly accentColor: string | undefined;
      readonly fallbackId: string;
      readonly status: SidebarUsageUnavailableStatus;
      readonly checkedAt: string;
      readonly targetRoute: "/settings/providers";
    }
  | {
      readonly kind: "hub";
      readonly key: string;
      readonly driver: ServerProvider["driver"];
      readonly displayName: string | undefined;
      readonly email: string | undefined;
      readonly accentColor: undefined;
      readonly fallbackId: string;
      readonly status: SidebarUsageUnavailableStatus;
      readonly checkedAt: string;
      readonly targetRoute: "/usage";
    };

export function buildSidebarUsageSummary(input: {
  readonly presentations: LimitPresentations;
  readonly hiddenProviders: ReadonlySet<UsageProviderKind>;
  readonly now: number;
  readonly resolve?: MessageResolver;
}): SidebarUsageSummary {
  const resolve = input.resolve ?? m;
  const filtered = filterPresentationsByHiddenProviders(input.presentations, input.hiddenProviders);
  const accounts = collectLimitAccounts(filtered);
  const pools = collectLimitPools(accounts, input.now);
  const httpSources = collectHttpQuotaSources(filtered);
  const failedHubAccounts = unshownFailedHubAccounts(filtered);

  const healthyEmailsByDriver = new Map<ServerProvider["driver"], Set<string>>();
  for (const account of accounts) {
    const driver = account.driver;
    let seen = healthyEmailsByDriver.get(driver);
    if (!seen) {
      seen = new Set<string>();
      healthyEmailsByDriver.set(driver, seen);
    }
    const email = normalizedEmail(account.email ?? emailFromLimits(account.limits));
    if (email) seen.add(email);
  }

  const unavailableCandidatesByDriver = new Map<ServerProvider["driver"], UnavailableCandidate[]>();
  const addUnavailableCandidate = (candidate: UnavailableCandidate) => {
    const list = unavailableCandidatesByDriver.get(candidate.driver);
    if (list) list.push(candidate);
    else unavailableCandidatesByDriver.set(candidate.driver, [candidate]);
  };

  for (const [environmentId, presentation] of filtered) {
    for (const provider of presentation.serverConfig?.providers ?? []) {
      if (!provider.enabled || isHealthyNativeProvider(provider)) continue;
      const email = provider.auth.email ?? emailFromLimits(provider.usageLimits);
      const normEmail = normalizedEmail(email);
      if (normEmail && healthyEmailsByDriver.get(provider.driver)?.has(normEmail)) {
        continue;
      }
      addUnavailableCandidate({
        kind: "native",
        key: `${environmentId}:${provider.instanceId}`,
        driver: provider.driver,
        provider,
        displayName: provider.displayName,
        email,
        accentColor: provider.accentColor,
        fallbackId: String(provider.instanceId),
        status: buildNativeUnavailableStatus(provider, resolve),
        checkedAt: provider.usageLimits?.checkedAt ?? provider.checkedAt,
        targetRoute: "/settings/providers",
      });
    }
    for (const source of presentation.serverConfig?.usageLimitSources ?? []) {
      for (const account of source.accounts) {
        const failedName = failedHubAccounts.get(account);
        if (failedName === undefined) continue;
        addUnavailableCandidate({
          kind: "hub",
          key: `${environmentId}:${source.id}:${account.id}`,
          driver: account.driver,
          displayName: account.email ? undefined : failedName,
          email: account.email,
          accentColor: undefined,
          fallbackId: failedName,
          status: {
            kind: "unavailable",
            shortLabel: resolve(msg("Unavailable")),
            detail:
              account.usageLimits.unavailable?.message ?? resolve(msg("Could not read limits.")),
          },
          checkedAt: account.usageLimits.checkedAt,
          targetRoute: "/usage",
        });
      }
    }
  }

  let latestCheckedAtMs: number | null = null;
  const recordCheckedAt = (iso: string | undefined) => {
    if (!iso) return;
    const ms = Date.parse(iso);
    if (!Number.isFinite(ms)) return;
    latestCheckedAtMs = latestCheckedAtMs === null ? ms : Math.max(latestCheckedAtMs, ms);
  };

  const poolByDriver = new Map<ServerProvider["driver"], LimitPool>(
    pools.map((pool) => [pool.driver, pool]),
  );
  const driverOrder: ServerProvider["driver"][] = [];
  for (const pool of pools) driverOrder.push(pool.driver);
  for (const driver of unavailableCandidatesByDriver.keys()) {
    if (!poolByDriver.has(driver)) driverOrder.push(driver);
  }

  const rows: SidebarUsageRow[] = [];

  for (const driver of driverOrder) {
    const pool = poolByDriver.get(driver);
    const healthyAccounts = pool?.accounts ?? [];
    const rawCandidates = unavailableCandidatesByDriver.get(driver) ?? [];
    const totalKnown = healthyAccounts.length + rawCandidates.length;
    const surfacedUnavailable = rawCandidates.filter(
      (candidate) =>
        candidate.kind === "hub" || shouldSurfaceUnavailableNative(candidate.provider, totalKnown),
    );
    const totalVisible = healthyAccounts.length + surfacedUnavailable.length;
    if (totalVisible === 0) continue;

    // Single healthy account preserves its compact driver row (`pool:<driver>`).
    if (healthyAccounts.length === 1 && surfacedUnavailable.length === 0 && pool) {
      const account = healthyAccounts[0]!;
      recordCheckedAt(account.limits.checkedAt);
      const windows = buildWindowsForPool(pool, input.now, resolve);
      const primary = pickPrimaryWindow(windows);
      if (primary) {
        const fullName = driverFullName(driver);
        rows.push({
          key: `pool:${driver}`,
          kind: "pool",
          driver,
          shortName: driverShortName(driver),
          fullName,
          subtitle: null,
          accentColor: normalizeProviderAccentColor(account.accentColor) ?? driverBarColor(driver),
          showInstanceBadge: false,
          accountCount: 1,
          isPooled: false,
          primary,
          windows,
          unavailable: null,
          targetRoute: "/usage",
        });
      }
      continue;
    }

    const labelInputs = [
      ...healthyAccounts.map((account) => ({
        displayName: account.displayName,
        email: account.email ?? emailFromLimits(account.limits),
        fallbackId:
          account.redeem && "instanceId" in account.redeem.input
            ? String(account.redeem.input.instanceId)
            : account.key,
        driver,
      })),
      ...surfacedUnavailable.map((candidate) => ({
        displayName: candidate.displayName,
        email: candidate.email,
        fallbackId: candidate.fallbackId,
        driver,
      })),
    ];
    const resolvedLabels = resolveDistinctLabels(labelInputs);

    const driverRows: SidebarUsageRow[] = [];

    healthyAccounts.forEach((account, index) => {
      recordCheckedAt(account.limits.checkedAt);
      const singlePool = collectLimitPools([account], input.now)[0];
      if (!singlePool) return;
      const windows = buildWindowsForPool(singlePool, input.now, resolve);
      const primary = pickPrimaryWindow(windows);
      if (!primary) return;
      const names = resolvedLabels[index]!;
      driverRows.push({
        key: `account:${account.key}`,
        kind: "account",
        driver,
        shortName: names.shortName,
        fullName: names.fullName,
        subtitle: names.subtitle,
        accentColor: normalizeProviderAccentColor(account.accentColor) ?? driverBarColor(driver),
        showInstanceBadge:
          totalVisible > 1 || Boolean(isCustomDisplayName(account.displayName, driver)),
        accountCount: 1,
        isPooled: false,
        primary,
        windows,
        unavailable: null,
        targetRoute: "/usage",
      });
    });

    surfacedUnavailable.forEach((candidate, index) => {
      recordCheckedAt(candidate.checkedAt);
      const names = resolvedLabels[healthyAccounts.length + index]!;
      driverRows.push({
        key: `unavailable:${candidate.key}`,
        kind: "unavailable",
        driver,
        shortName: names.shortName,
        fullName: names.fullName,
        subtitle: names.subtitle,
        accentColor: normalizeProviderAccentColor(candidate.accentColor) ?? driverBarColor(driver),
        showInstanceBadge:
          totalVisible > 1 || Boolean(isCustomDisplayName(candidate.displayName, driver)),
        accountCount: 1,
        isPooled: false,
        primary: null,
        windows: [],
        unavailable: candidate.status,
        targetRoute: candidate.targetRoute,
      });
    });

    driverRows.sort((left, right) => left.shortName.localeCompare(right.shortName));
    rows.push(...driverRows);
  }

  for (const source of httpSources) {
    recordCheckedAt(source.checkedAt);
    for (const account of source.quotaAccounts ?? []) {
      if (account.windows.length === 0) continue;
      const windows = account.windows.map((window) =>
        toHttpWindowDetail(window, input.now, resolve),
      );
      const primary = pickPrimaryWindow(windows);
      if (!primary) continue;
      const label = account.label.trim() || source.label;
      rows.push({
        key: `http:${source.key}:${account.id}`,
        kind: "http",
        driver: null,
        shortName: label,
        fullName: source.label !== label ? `${source.label} · ${label}` : label,
        subtitle: null,
        accentColor: "var(--foreground)",
        showInstanceBadge: false,
        accountCount: 1,
        isPooled: false,
        primary,
        windows,
        unavailable: null,
        targetRoute: "/usage",
      });
    }
  }

  const mostUrgent =
    rows.length === 0
      ? null
      : ([...rows].sort(
          (left, right) =>
            rowSeverityRank(left) - rowSeverityRank(right) ||
            (left.primary?.remainingPercent ?? Number.POSITIVE_INFINITY) -
              (right.primary?.remainingPercent ?? Number.POSITIVE_INFINITY),
        )[0] ?? null);

  return {
    rows,
    mostUrgent,
    latestCheckedAtMs,
  };
}

export function formatFreshnessLabel(
  checkedAtMs: number | null,
  now: number,
  resolve: MessageResolver = m,
): string | null {
  if (checkedAtMs === null) return null;
  const elapsedMs = Math.max(0, now - checkedAtMs);
  if (elapsedMs < 60_000) return resolve(msg("Just now"));
  const minutes = Math.floor(elapsedMs / 60_000);
  if (minutes < 60) return resolve(msg("{minutes}m ago", { minutes }));
  const hours = Math.floor(minutes / 60);
  return resolve(msg("{hours}h ago", { hours }));
}
