import type {
  ServerProvider,
  ServerProviderUsageWindow,
  UsageProviderKind,
} from "@t3tools/contracts";
import {
  collectHttpQuotaSources,
  collectLimitAccounts,
  collectLimitPools,
  displayLimitWindows,
  paceOf,
  paceRemainingPercent,
  remainingPercent,
  type LimitPace,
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

export interface SidebarUsageRow {
  readonly key: string;
  readonly kind: "pool" | "http";
  readonly driver: ServerProvider["driver"] | null;
  readonly shortName: string;
  readonly fullName: string;
  readonly accentColor: string;
  readonly accountCount: number;
  readonly isPooled: boolean;
  readonly primary: SidebarUsageWindowDetail;
  readonly windows: readonly SidebarUsageWindowDetail[];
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

function rowSeverityRank(tone: UsageTone): number {
  switch (tone) {
    case "error":
      return 0;
    case "warning":
      return 1;
    case "normal":
      return 2;
  }
}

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

  let latestCheckedAtMs: number | null = null;
  const recordCheckedAt = (iso: string | undefined) => {
    if (!iso) return;
    const ms = Date.parse(iso);
    if (!Number.isFinite(ms)) return;
    latestCheckedAtMs = latestCheckedAtMs === null ? ms : Math.max(latestCheckedAtMs, ms);
  };

  for (const account of accounts) {
    recordCheckedAt(account.limits.checkedAt);
  }

  const rows: SidebarUsageRow[] = [];

  for (const pool of pools) {
    const displayed = displayLimitWindows(pool);
    if (displayed.length === 0) continue;
    const windows = displayed.map((window) => {
      const cursorLabel =
        pool.driver === "cursor"
          ? cursorUsageWindowDetails(window.id, pool, resolve)?.label
          : undefined;
      return toPoolWindowDetail(window, cursorLabel ?? window.label, input.now, resolve);
    });
    const primary = pickPrimaryWindow(windows);
    if (!primary) continue;
    const fullName = driverFullName(pool.driver);
    rows.push({
      key: `pool:${pool.driver}`,
      kind: "pool",
      driver: pool.driver,
      shortName: driverShortName(pool.driver),
      fullName,
      accentColor: driverBarColor(pool.driver),
      accountCount: pool.accounts.length,
      isPooled: pool.accounts.length > 1,
      primary,
      windows,
    });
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
        accentColor: "var(--foreground)",
        accountCount: 1,
        isPooled: false,
        primary,
        windows,
      });
    }
  }

  const mostUrgent =
    rows.length === 0
      ? null
      : ([...rows].sort(
          (left, right) =>
            rowSeverityRank(left.primary.tone) - rowSeverityRank(right.primary.tone) ||
            left.primary.remainingPercent - right.primary.remainingPercent,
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
