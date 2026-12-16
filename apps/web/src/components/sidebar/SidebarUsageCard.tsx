import type { Popover as PopoverPrimitive } from "@base-ui/react/popover";
import { useAtomValue } from "@effect/atom-react";
import { useNavigate } from "@tanstack/react-router";
import type { LimitPace } from "@t3tools/shared/usageLimits";
import * as Schema from "effect/Schema";
import { ChevronDownIcon, ChevronUpIcon, GaugeIcon } from "lucide-react";
import { msg, T, useGT, useMessages } from "gt-react";
import { createContext, memo, type RefObject, use, useLayoutEffect, useRef, useState } from "react";

import { useLocalStorage } from "../../hooks/useLocalStorage";
import { useNowMinute } from "../../hooks/useNowMinute";
import { usePrimarySettings } from "../../hooks/useSettings";
import { cn } from "../../lib/utils";
import { environmentPresentations } from "../../state/presentation";
import { formatUpcomingTimestamp } from "../../timestampFormat";
import { ProviderInstanceIcon } from "../chat/ProviderInstanceIcon";
import { Popover, PopoverCreateHandle, PopoverPopup, PopoverTrigger } from "../ui/popover";
import { useSidebar, useSidebarVisibility } from "../ui/sidebar";
import {
  DEFAULT_USAGE_PAGE_PREFERENCES,
  USAGE_PAGE_PREFERENCES_STORAGE_KEY,
  UsagePagePreferencesSchema,
} from "../usage/usagePagePreferences";
import {
  buildSidebarUsageSummary,
  formatFreshnessLabel,
  type SidebarUsageRow,
  type UsageTone,
} from "./SidebarUsageCard.logic";
import { useSidebarUsageRefresh } from "./useSidebarUsageRefresh";

export const SIDEBAR_USAGE_COLLAPSED_STORAGE_KEY = "t3code:sidebar-usage-collapsed:v1";

const PACE_DETAIL_LABEL: Record<LimitPace, string> = {
  ahead: msg("Ahead of pace"),
  on: msg("On pace"),
  under: msg("Under pace"),
};

const RowPopoverContext = createContext<ReturnType<
  typeof PopoverCreateHandle<SidebarUsageRow>
> | null>(null);

function barFillStyle(tone: UsageTone, accentColor: string): string {
  if (tone === "error") return "var(--color-error)";
  if (tone === "warning") return "var(--color-warning)";
  return accentColor;
}

function toneTextClass(tone: UsageTone): string {
  if (tone === "error") return "text-error-foreground";
  if (tone === "warning") return "text-warning-foreground";
  return "text-sidebar-foreground";
}

function ProviderMark({
  row,
  className = "size-3.5",
  indicatorBackground = "var(--sidebar)",
}: {
  readonly row: SidebarUsageRow;
  readonly className?: string;
  readonly indicatorBackground?: string;
}) {
  if (row.driver === null) {
    return <GaugeIcon className={cn("shrink-0 text-sidebar-muted-foreground", className)} />;
  }
  return (
    <ProviderInstanceIcon
      driverKind={row.driver}
      displayName={row.shortName}
      accentColor={row.accentColor}
      showBadge={row.showInstanceBadge}
      size="compact"
      indicatorBackground={indicatorBackground}
      className={className}
      iconClassName={cn(className, "text-sidebar-foreground/85")}
    />
  );
}

function unavailableToneTextClass(kind: "unauthenticated" | "error" | "unavailable"): string {
  if (kind === "error") return "text-error-foreground";
  if (kind === "unauthenticated") return "text-warning-foreground";
  return "text-sidebar-muted-foreground";
}

function UsageRowPopoverContent({
  row,
  now,
}: {
  readonly row: SidebarUsageRow;
  readonly now: number;
}) {
  const gt = useGT();
  const m = useMessages();
  const timestampFormat = usePrimarySettings((settings) => settings.timestampFormat);

  return (
    <div className="flex w-68 max-w-[calc(100vw-2.5rem)] flex-col gap-2.5 text-xs">
      <div className="flex items-center gap-2">
        <ProviderMark row={row} className="size-4" indicatorBackground="var(--popover)" />
        <div className="min-w-0 flex-1">
          <div className="truncate font-medium text-foreground">{row.fullName}</div>
          {row.subtitle ? (
            <div className="truncate text-2xs text-muted-foreground">{row.subtitle}</div>
          ) : null}
        </div>
        {row.kind === "pool" ? (
          <span className="ms-auto shrink-0 text-2xs text-muted-foreground">
            {row.isPooled
              ? gt("{count} pooled accounts", { count: row.accountCount })
              : gt("{count} account", { count: row.accountCount })}
          </span>
        ) : row.unavailable ? (
          <span
            className={cn(
              "ms-auto shrink-0 text-2xs font-medium",
              unavailableToneTextClass(row.unavailable.kind),
            )}
          >
            {row.unavailable.shortLabel}
          </span>
        ) : null}
      </div>

      {row.unavailable ? (
        <p className="border-t border-border/60 pt-2 text-2xs leading-relaxed text-muted-foreground">
          {row.unavailable.detail}
        </p>
      ) : (
        <div className="flex flex-col gap-2 border-t border-border/60 pt-2">
          {row.windows.map((window) => {
            const resetsAt =
              window.resetsAtIso && window.resetsAtMs !== null
                ? formatUpcomingTimestamp(window.resetsAtIso, timestampFormat, now, undefined, m)
                : null;
            return (
              <div key={window.id} className="flex flex-col gap-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="truncate font-medium text-foreground">{window.label}</span>
                  <span
                    className={cn(
                      "shrink-0 font-semibold tabular-nums",
                      toneTextClass(window.tone),
                    )}
                  >
                    {gt("{remaining}% left", { remaining: window.remainingPercent })}
                  </span>
                </div>
                <div className="relative h-1 rounded-full bg-muted">
                  {window.remainingPercent > 0 ? (
                    <div
                      className="absolute inset-y-0 left-0 rounded-full"
                      style={{
                        width: `max(${window.remainingPercent}%, 4px)`,
                        backgroundColor: barFillStyle(window.tone, row.accentColor),
                      }}
                    />
                  ) : null}
                  {window.tick !== null ? (
                    <span
                      aria-hidden
                      className="absolute -top-0.5 h-2 w-px -translate-x-1/2 rounded-full bg-foreground/80"
                      style={{ left: `clamp(1px, ${window.tick}%, calc(100% - 1px))` }}
                    />
                  ) : null}
                </div>
                <div className="flex items-center justify-between gap-2 text-2xs text-muted-foreground tabular-nums">
                  <span>{window.pace ? m(PACE_DETAIL_LABEL[window.pace]) : ""}</span>
                  <span className="truncate text-end">
                    {window.restoresPercent !== null && window.resetDuration
                      ? gt("+{percent}% in {duration}", {
                          percent: window.restoresPercent,
                          duration: window.resetDuration,
                        })
                      : resetsAt && window.resetDuration
                        ? `${resetsAt} · ${window.resetDuration}`
                        : (window.resetDuration ?? "")}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="flex items-center justify-between border-t border-border/60 pt-2 text-2xs text-muted-foreground">
        <span>
          <T>Auto-updates after turns</T>
        </span>
        <span>
          <T>Click for details</T>
        </span>
      </div>
    </div>
  );
}

function ActiveUsageRowPopover({
  handle,
  actions,
  payload,
  rows,
  now,
  isMobile,
}: {
  readonly handle: ReturnType<typeof PopoverCreateHandle<SidebarUsageRow>>;
  readonly actions: RefObject<PopoverPrimitive.Root.Actions | null>;
  readonly payload: SidebarUsageRow;
  readonly rows: readonly SidebarUsageRow[];
  readonly now: number;
  readonly isMobile: boolean;
}) {
  const currentRow = rows.find((candidate) => candidate.key === payload.key);
  const available = currentRow !== undefined;
  // Unmount before paint if the hovered row disappears so the popup cannot slide to (0, 0).
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- closes the popover handle and unmounts the Base UI popup before paint when its trigger is gone
  useLayoutEffect(() => {
    if (available) return;
    handle.close();
    actions.current?.unmount();
  }, [available, handle, actions]);

  return (
    <PopoverPopup
      side={isMobile ? "top" : "right"}
      align={isMobile ? "center" : "end"}
      sideOffset={8}
    >
      <UsageRowPopoverContent row={currentRow ?? payload} now={now} />
    </PopoverPopup>
  );
}

function SidebarUsageProviderRow({
  row,
  onOpenRow,
}: {
  readonly row: SidebarUsageRow;
  readonly onOpenRow: (row: SidebarUsageRow) => void;
}) {
  const gt = useGT();
  const popover = use(RowPopoverContext) ?? undefined;
  const { primary, unavailable } = row;
  const ariaSummary = unavailable
    ? `${row.fullName}: ${unavailable.shortLabel}`
    : primary
      ? primary.resetDuration
        ? gt("{provider}: {remaining}% left, resets in {duration}", {
            provider: row.fullName,
            remaining: primary.remainingPercent,
            duration: primary.resetDuration,
          })
        : gt("{provider}: {remaining}% left", {
            provider: row.fullName,
            remaining: primary.remainingPercent,
          })
      : row.fullName;

  return (
    <PopoverTrigger
      handle={popover}
      payload={row}
      openOnHover
      delay={200}
      closeDelay={80}
      render={
        <button
          type="button"
          data-sidebar-usage-row={row.key}
          aria-label={ariaSummary}
          onClick={() => onOpenRow(row)}
          className="group grid h-[22px] w-full cursor-pointer grid-cols-[minmax(0,4.75rem)_minmax(2rem,1fr)_2rem_auto] items-center gap-1.5 rounded-md px-1.5 text-left outline-hidden ring-ring transition-colors hover:bg-sidebar-row-hover focus-visible:ring-2 focus-visible:ring-inset @max-[13.5rem]/sidebar-usage:grid-cols-[minmax(0,4.25rem)_minmax(2rem,1fr)_2rem]"
        />
      }
    >
      <span className="flex min-w-0 items-center gap-1.5">
        <ProviderMark row={row} className="size-3.5" />
        <span className="truncate text-2xs text-sidebar-muted-foreground group-hover:text-sidebar-foreground">
          {row.shortName}
        </span>
      </span>
      {unavailable ? (
        <>
          <span
            aria-hidden
            className="h-0 border-b border-dashed border-sidebar-muted-foreground/35"
          />
          <span
            className={cn(
              "col-span-2 truncate text-end text-2xs font-medium @max-[13.5rem]/sidebar-usage:col-span-1",
              unavailableToneTextClass(unavailable.kind),
            )}
          >
            {unavailable.shortLabel}
          </span>
        </>
      ) : primary ? (
        <>
          <span className="relative h-[3px] rounded-full bg-sidebar-muted-foreground/25">
            {primary.remainingPercent > 0 ? (
              <span
                className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-300"
                style={{
                  width: `max(${primary.remainingPercent}%, 4px)`,
                  backgroundColor: barFillStyle(primary.tone, row.accentColor),
                }}
              />
            ) : null}
            {primary.tick !== null ? (
              <span
                aria-hidden
                className="absolute -top-[2.5px] h-2 w-px -translate-x-1/2 rounded-full bg-sidebar-foreground/75"
                style={{ left: `clamp(0.5px, ${primary.tick}%, calc(100% - 0.5px))` }}
              />
            ) : null}
          </span>
          <span
            className={cn(
              "text-end text-2xs font-semibold tabular-nums",
              toneTextClass(primary.tone),
            )}
          >
            {primary.remainingPercent}%
          </span>
          <span className="min-w-8 text-end text-3xs text-sidebar-muted-foreground/80 tabular-nums @max-[13.5rem]/sidebar-usage:hidden">
            {primary.resetDuration ?? ""}
          </span>
        </>
      ) : null}
    </PopoverTrigger>
  );
}

export const SidebarUsageCard = memo(function SidebarUsageCard() {
  const gt = useGT();
  const m = useMessages();
  const navigate = useNavigate();
  const { isMobile, setOpenMobile } = useSidebar();
  const sidebarVisible = useSidebarVisibility();
  const presentations = useAtomValue(environmentPresentations.presentationsWithProvidersAtom);
  const [preferences] = useLocalStorage(
    USAGE_PAGE_PREFERENCES_STORAGE_KEY,
    DEFAULT_USAGE_PAGE_PREFERENCES,
    UsagePagePreferencesSchema,
  );
  const [collapsed, setCollapsed] = useLocalStorage(
    SIDEBAR_USAGE_COLLAPSED_STORAGE_KEY,
    false,
    Schema.Boolean,
  );
  const [popoverHandle] = useState(() => PopoverCreateHandle<SidebarUsageRow>());
  const popoverActions = useRef<PopoverPrimitive.Root.Actions | null>(null);

  useSidebarUsageRefresh(sidebarVisible);

  const nowMinute = useNowMinute();
  const now = Date.parse(`${nowMinute}:00Z`);
  const hiddenProviders = new Set(preferences.hiddenProviders ?? []);
  const summary = buildSidebarUsageSummary({
    presentations,
    hiddenProviders,
    now,
    resolve: m,
  });

  if (summary.rows.length === 0) {
    return null;
  }

  const openRoute = (to: "/usage" | "/settings/providers") => {
    popoverHandle.close();
    if (isMobile) {
      setOpenMobile(false);
    }
    void navigate({ to });
  };
  const openUsagePage = () => openRoute("/usage");
  const openRowTarget = (row: SidebarUsageRow) => openRoute(row.targetRoute);

  if (collapsed) {
    const urgent = summary.mostUrgent;
    return (
      <div
        data-testid="sidebar-usage-card"
        data-collapsed="true"
        className="flex h-7 w-full items-center gap-1.5 rounded-lg border border-sidebar-border/70 bg-sidebar-control-surface/75 px-2 text-2xs"
      >
        <button
          type="button"
          onClick={openUsagePage}
          className="flex min-w-0 flex-1 cursor-pointer items-center gap-1.5 text-left text-sidebar-muted-foreground outline-hidden ring-ring hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-inset"
        >
          <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-success/85" />
          <span className="truncate font-medium">
            <T>Usage</T>
          </span>
          {urgent?.primary ? (
            <span
              className={cn(
                "ms-auto shrink-0 font-semibold tabular-nums",
                urgent.primary.tone === "normal"
                  ? "text-sidebar-foreground"
                  : toneTextClass(urgent.primary.tone),
              )}
            >
              {urgent.shortName} {urgent.primary.remainingPercent}%
            </span>
          ) : urgent?.unavailable ? (
            <span
              className={cn(
                "ms-auto shrink-0 font-medium",
                unavailableToneTextClass(urgent.unavailable.kind),
              )}
            >
              {urgent.shortName} · {urgent.unavailable.shortLabel}
            </span>
          ) : null}
        </button>
        <button
          type="button"
          aria-label={gt("Expand usage")}
          onClick={() => setCollapsed(false)}
          className="inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-md text-sidebar-muted-foreground outline-hidden ring-ring hover:bg-sidebar-row-hover hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-inset"
        >
          <ChevronUpIcon className="size-3.5" />
        </button>
      </div>
    );
  }

  const freshness = formatFreshnessLabel(summary.latestCheckedAtMs, now, m);

  return (
    <div
      data-testid="sidebar-usage-card"
      data-collapsed="false"
      className="@container/sidebar-usage flex w-full flex-col gap-1 rounded-lg border border-sidebar-border/70 bg-sidebar-control-surface/75 px-1.5 py-1.5"
    >
      <div className="flex items-center gap-1.5 px-1">
        <button
          type="button"
          onClick={openUsagePage}
          className="inline-flex cursor-pointer items-center gap-1.5 text-2xs font-medium text-sidebar-muted-foreground outline-hidden ring-ring hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-inset"
        >
          <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-success/85" />
          <span>
            <T>Usage</T>
          </span>
        </button>
        {freshness ? (
          <span className="ms-auto truncate text-3xs text-sidebar-muted-foreground/75 tabular-nums">
            {freshness}
          </span>
        ) : null}
        <button
          type="button"
          aria-label={gt("Collapse usage")}
          onClick={() => {
            popoverHandle.close();
            setCollapsed(true);
          }}
          className={cn(
            "inline-flex size-4.5 shrink-0 cursor-pointer items-center justify-center rounded-md text-sidebar-muted-foreground outline-hidden ring-ring hover:bg-sidebar-row-hover hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-inset",
            !freshness && "ms-auto",
          )}
        >
          <ChevronDownIcon className="size-3.5" />
        </button>
      </div>

      <RowPopoverContext value={popoverHandle}>
        <div className="flex max-h-28 flex-col gap-0.5 overflow-y-auto">
          {summary.rows.map((row) => (
            <SidebarUsageProviderRow key={row.key} row={row} onOpenRow={openRowTarget} />
          ))}
        </div>
      </RowPopoverContext>

      <Popover
        handle={popoverHandle}
        actionsRef={popoverActions}
        onOpenChange={(_open, details) => {
          if (details.reason === "trigger-press") details.cancel();
        }}
      >
        {({ payload }) =>
          payload ? (
            <ActiveUsageRowPopover
              handle={popoverHandle}
              actions={popoverActions}
              payload={payload}
              rows={summary.rows}
              now={now}
              isMobile={isMobile}
            />
          ) : null
        }
      </Popover>
    </div>
  );
});
