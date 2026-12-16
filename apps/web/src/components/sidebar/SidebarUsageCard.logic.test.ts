import {
  EnvironmentId,
  ProviderDriverKind,
  ProviderInstanceId,
  UsageLimitSourceId,
  type ServerProvider,
  type UsageLimitSourceSnapshot,
  type UsageProviderKind,
} from "@t3tools/contracts";
import { describe, expect, it } from "vite-plus/test";

import { buildSidebarUsageSummary, formatFreshnessLabel } from "./SidebarUsageCard.logic";

const NOW = Date.parse("2026-12-14T15:00:00.000Z");

function makeProvider(input: {
  id: string;
  driver: string;
  displayName?: string;
  accentColor?: string;
  windows?: NonNullable<ServerProvider["usageLimits"]>["windows"];
  email?: string;
  checkedAt?: string;
  installed?: boolean;
  status?: ServerProvider["status"];
  authStatus?: ServerProvider["auth"]["status"];
  message?: string;
  credentialFingerprint?: string;
  unavailable?: NonNullable<ServerProvider["usageLimits"]>["unavailable"];
}): ServerProvider {
  const checkedAt = input.checkedAt ?? "2026-12-14T14:59:30.000Z";
  const hasLimits = input.windows !== undefined || input.unavailable !== undefined;
  return {
    instanceId: ProviderInstanceId.make(input.id),
    driver: ProviderDriverKind.make(input.driver),
    ...(input.displayName ? { displayName: input.displayName } : {}),
    ...(input.accentColor ? { accentColor: input.accentColor } : {}),
    enabled: true,
    installed: input.installed ?? true,
    version: "1.0.0",
    status: input.status ?? "ready",
    auth: {
      status: input.authStatus ?? "authenticated",
      ...(input.email ? { email: input.email } : {}),
    },
    checkedAt,
    ...(input.message ? { message: input.message } : {}),
    models: [],
    slashCommands: [],
    skills: [],
    ...(hasLimits
      ? {
          usageLimits: {
            checkedAt,
            windows: input.windows ?? [],
            ...(input.credentialFingerprint
              ? { credentialFingerprint: input.credentialFingerprint }
              : {}),
            ...(input.unavailable ? { unavailable: input.unavailable } : {}),
          },
        }
      : {}),
  };
}

describe("SidebarUsageCard.logic", () => {
  it("picks the most urgent window per provider and identifies mostUrgent with tone thresholds", () => {
    const presentations = new Map([
      [
        EnvironmentId.make("local"),
        {
          entry: { target: { label: "Local" } },
          serverConfig: {
            providers: [
              makeProvider({
                id: "claude",
                driver: "claudeAgent",
                windows: [
                  {
                    id: "weekly",
                    label: "7d",
                    kind: "weekly",
                    usedPercent: 40,
                    resetsAt: "2026-12-17T15:00:00.000Z",
                  },
                  {
                    id: "session",
                    label: "5h",
                    kind: "session",
                    usedPercent: 92,
                    resetsAt: "2026-12-14T16:12:00.000Z",
                  },
                ],
              }),
              makeProvider({
                id: "codex",
                driver: "codex",
                windows: [
                  {
                    id: "primary",
                    label: "5h",
                    kind: "session",
                    usedPercent: 82,
                    resetsAt: "2026-12-14T18:30:00.000Z",
                  },
                ],
              }),
            ],
          },
        },
      ],
    ]);

    const summary = buildSidebarUsageSummary({
      presentations,
      hiddenProviders: new Set(),
      now: NOW,
    });

    expect(summary.rows).toHaveLength(2);
    const claude = summary.rows.find((row) => row.driver === "claudeAgent")!;
    expect(claude.shortName).toBe("Claude");
    expect(claude.primary?.remainingPercent).toBe(8);
    expect(claude.primary?.tone).toBe("error");
    expect(claude.primary?.resetDuration).toBe("1h 12m");
    expect(claude.windows).toHaveLength(2);

    const codex = summary.rows.find((row) => row.driver === "codex")!;
    expect(codex.primary?.remainingPercent).toBe(18);
    expect(codex.primary?.tone).toBe("warning");

    expect(summary.mostUrgent?.key).toBe("pool:claudeAgent");
  });

  it("filters out hiddenProviders matching /usage preferences", () => {
    const presentations = new Map([
      [
        EnvironmentId.make("local"),
        {
          entry: { target: { label: "Local" } },
          serverConfig: {
            providers: [
              makeProvider({
                id: "claude",
                driver: "claudeAgent",
                windows: [{ id: "session", label: "5h", kind: "session", usedPercent: 20 }],
              }),
              makeProvider({
                id: "codex",
                driver: "codex",
                windows: [{ id: "primary", label: "5h", kind: "session", usedPercent: 50 }],
              }),
            ],
          },
        },
      ],
    ]);

    const summary = buildSidebarUsageSummary({
      presentations,
      hiddenProviders: new Set<UsageProviderKind>(["claude"]),
      now: NOW,
    });

    expect(summary.rows.map((row) => row.driver)).toEqual(["codex"]);
  });

  it("includes HTTP quota sources alongside provider pools", () => {
    const httpSource: UsageLimitSourceSnapshot = {
      id: UsageLimitSourceId.make("custom-http"),
      kind: "http",
      label: "Team Proxy",
      checkedAt: "2026-12-14T14:59:00.000Z",
      accounts: [],
      quotaAccounts: [
        {
          id: "acct-1",
          label: "Shared Pool",
          windows: [
            {
              id: "daily",
              label: "Daily",
              kind: "other",
              usedPercent: 25,
              resetsAt: "2026-12-14T19:00:00.000Z",
            },
          ],
        },
      ],
    };

    const presentations = new Map([
      [
        EnvironmentId.make("local"),
        {
          entry: { target: { label: "Local" } },
          serverConfig: {
            providers: [],
            usageLimitSources: [httpSource],
          },
        },
      ],
    ]);

    const summary = buildSidebarUsageSummary({
      presentations,
      hiddenProviders: new Set(),
      now: NOW,
    });

    expect(summary.rows).toHaveLength(1);
    expect(summary.rows[0]?.kind).toBe("http");
    expect(summary.rows[0]?.shortName).toBe("Shared Pool");
    expect(summary.rows[0]?.primary?.remainingPercent).toBe(75);
  });

  it("splits multiple accounts of the same provider into separate rows with distinct labels", () => {
    const presentations = new Map([
      [
        EnvironmentId.make("local"),
        {
          entry: { target: { label: "Local" } },
          serverConfig: {
            providers: [
              makeProvider({
                id: "antigravity",
                driver: "antigravity",
                displayName: "lastmg4",
                credentialFingerprint: "email:lastmg4@gmail.com",
                windows: [
                  { id: "gemini-5h", label: "Gemini 5h", kind: "session", usedPercent: 10 },
                ],
              }),
              makeProvider({
                id: "antigravity_antigravity_lastshrek",
                driver: "antigravity",
                displayName: "lastshrek",
                credentialFingerprint: "email:lastshrek@foxmail.com",
                windows: [
                  { id: "gemini-5h", label: "Gemini 5h", kind: "session", usedPercent: 65 },
                ],
              }),
            ],
          },
        },
      ],
    ]);

    const summary = buildSidebarUsageSummary({
      presentations,
      hiddenProviders: new Set(),
      now: NOW,
    });

    expect(summary.rows).toHaveLength(2);
    expect(summary.rows.map((row) => [row.shortName, row.primary?.remainingPercent])).toEqual([
      ["lastmg4", 90],
      ["lastshrek", 35],
    ]);
    expect(summary.rows.every((row) => row.showInstanceBadge)).toBe(true);
    expect(summary.mostUrgent?.shortName).toBe("lastshrek");
  });

  it("keeps showing a second antigravity account when it cannot log in or fails quota probe", () => {
    const presentations = new Map([
      [
        EnvironmentId.make("local"),
        {
          entry: { target: { label: "Local" } },
          serverConfig: {
            providers: [
              makeProvider({
                id: "antigravity",
                driver: "antigravity",
                displayName: "lastmg4",
                credentialFingerprint: "email:lastmg4@gmail.com",
                windows: [
                  { id: "gemini-5h", label: "Gemini 5h", kind: "session", usedPercent: 20 },
                ],
              }),
              makeProvider({
                id: "antigravity_antigravity_lastshrek",
                driver: "antigravity",
                displayName: "lastshrek",
                status: "warning",
                authStatus: "unauthenticated",
                message: "Sign in with Google to use Antigravity.",
              }),
              makeProvider({
                id: "codex",
                driver: "codex",
                installed: false,
                status: "warning",
                authStatus: "unauthenticated",
              }),
            ],
          },
        },
      ],
    ]);

    const summary = buildSidebarUsageSummary({
      presentations,
      hiddenProviders: new Set(),
      now: NOW,
    });

    expect(summary.rows).toHaveLength(2);
    const healthy = summary.rows.find((row) => row.shortName === "lastmg4")!;
    const broken = summary.rows.find((row) => row.shortName === "lastshrek")!;
    expect(healthy.primary?.remainingPercent).toBe(80);
    expect(broken.kind).toBe("unavailable");
    expect(broken.unavailable?.kind).toBe("unauthenticated");
    expect(broken.unavailable?.shortLabel).toBe("Sign in");
    expect(broken.targetRoute).toBe("/settings/providers");
  });

  it("formats freshness labels relative to now", () => {
    expect(formatFreshnessLabel(null, NOW)).toBeNull();
    expect(formatFreshnessLabel(NOW - 30_000, NOW)).toBe("Just now");
    expect(formatFreshnessLabel(NOW - 5 * 60_000, NOW)).toBe("5m ago");
    expect(formatFreshnessLabel(NOW - 2 * 60 * 60_000, NOW)).toBe("2h ago");
  });
});
