import { useAtomValue } from "@effect/atom-react";
import { refreshUsageLimits } from "@t3tools/client-runtime/state/usage";
import type { EnvironmentId } from "@t3tools/contracts";
import { useEffect, useEffectEvent } from "react";

import { environmentPresentations } from "../../state/presentation";
import { serverEnvironment } from "../../state/server";
import { useAtomCommand } from "../../state/use-atom-command";

const SIDEBAR_USAGE_POLL_INTERVAL_MS = 60_000;
const SIDEBAR_USAGE_FOCUS_MIN_INTERVAL_MS = 15_000;

function latestUsageCheckedAtMs(presentation: {
  readonly serverConfig: {
    readonly providers?: ReadonlyArray<{
      readonly usageLimits?: { readonly checkedAt: string } | undefined;
    }>;
    readonly usageLimitSources?: ReadonlyArray<{ readonly checkedAt: string }> | undefined;
  } | null;
}): number | null {
  let latest: number | null = null;
  const record = (iso: string | undefined) => {
    if (!iso) return;
    const ms = Date.parse(iso);
    if (!Number.isFinite(ms)) return;
    latest = latest === null ? ms : Math.max(latest, ms);
  };
  for (const provider of presentation.serverConfig?.providers ?? []) {
    record(provider.usageLimits?.checkedAt);
  }
  for (const source of presentation.serverConfig?.usageLimitSources ?? []) {
    record(source.checkedAt);
  }
  return latest;
}

export function useSidebarUsageRefresh(enabled: boolean): void {
  const presentations = useAtomValue(environmentPresentations.presentationsWithProvidersAtom);
  const refreshProviders = useAtomCommand(serverEnvironment.refreshProviders, {
    reportFailure: false,
  });

  const connectedEnvironmentIds: EnvironmentId[] = [];
  for (const [environmentId, presentation] of presentations) {
    if (presentation.connection.phase === "connected" && presentation.serverConfig !== null) {
      connectedEnvironmentIds.push(environmentId);
    }
  }
  const connectedKey =
    connectedEnvironmentIds.length === 0
      ? null
      : JSON.stringify([...connectedEnvironmentIds].sort());

  const triggerRefresh = useEffectEvent((minIntervalMs: number, skipFreshReadings: boolean) => {
    if (!enabled || connectedKey === null) return;
    if (typeof document !== "undefined" && document.visibilityState !== "visible") return;
    const ids = JSON.parse(connectedKey) as EnvironmentId[];
    if (ids.length === 0) return;
    const now = Date.now();
    const staleIds = skipFreshReadings
      ? ids.filter((environmentId) => {
          const presentation = presentations.get(environmentId);
          if (!presentation) return false;
          const checkedAt = latestUsageCheckedAtMs(presentation);
          return checkedAt === null || now - checkedAt >= SIDEBAR_USAGE_POLL_INTERVAL_MS;
        })
      : ids;
    if (staleIds.length === 0) return;
    void Promise.allSettled(
      staleIds.map((environmentId) =>
        refreshUsageLimits(
          environmentId,
          () => refreshProviders({ environmentId, input: { usageOnly: true } }),
          true,
          minIntervalMs,
        ),
      ),
    );
  });

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- subscribes to window focus, visibility, and a foreground 60s timer to keep sidebar quota limits live
  useEffect(() => {
    if (!enabled || connectedKey === null) return;
    // Skip re-probing on cold start when the initial server config already carries fresh limits.
    triggerRefresh(SIDEBAR_USAGE_FOCUS_MIN_INTERVAL_MS, true);

    const onVisibilityOrFocus = () => {
      if (typeof document === "undefined" || document.visibilityState === "visible") {
        triggerRefresh(SIDEBAR_USAGE_FOCUS_MIN_INTERVAL_MS, false);
      }
    };

    globalThis.window?.addEventListener("focus", onVisibilityOrFocus);
    globalThis.document?.addEventListener("visibilitychange", onVisibilityOrFocus);
    const intervalId = globalThis.window?.setInterval(() => {
      triggerRefresh(SIDEBAR_USAGE_POLL_INTERVAL_MS, false);
    }, SIDEBAR_USAGE_POLL_INTERVAL_MS);

    return () => {
      globalThis.window?.removeEventListener("focus", onVisibilityOrFocus);
      globalThis.document?.removeEventListener("visibilitychange", onVisibilityOrFocus);
      if (intervalId !== undefined) {
        globalThis.window?.clearInterval(intervalId);
      }
    };
  }, [enabled, connectedKey]);
}
