import {
  EnvironmentId,
  ProviderDriverKind,
  ProviderInstanceId,
  type ServerProvider,
} from "@t3tools/contracts";
import { describe, expect, it, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";

import "~/index.css";
import { act, fakeTimers, render } from "../../../test/render";
import { SIDEBAR_USAGE_COLLAPSED_STORAGE_KEY, SidebarUsageCard } from "./SidebarUsageCard";

const mocks = vi.hoisted(() => ({
  presentationsAtom: { kind: "presentationsAtom" },
  presentationsWithProvidersAtom: { kind: "presentationsWithProvidersAtom" },
  presentations: new Map() as ReadonlyMap<
    EnvironmentId,
    {
      readonly entry: { readonly target: { readonly label: string } };
      readonly connection: { readonly phase: string };
      readonly serverConfig: { readonly providers: readonly ServerProvider[] } | null;
    }
  >,
  navigate: vi.fn(async () => {}),
  refreshProviders: vi.fn(async () => ({ _tag: "Success" as const, value: { providers: [] } })),
  sidebarVisible: true,
  setOpenMobile: vi.fn(),
}));

vi.mock("@effect/atom-react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@effect/atom-react")>()),
  useAtomValue: (atom: unknown) => {
    if (atom === mocks.presentationsWithProvidersAtom) {
      return mocks.presentations;
    }
    return new Map(
      Array.from(mocks.presentations.entries(), ([environmentId, presentation]) => [
        environmentId,
        {
          ...presentation,
          serverConfig: presentation.serverConfig ? {} : null,
        },
      ]),
    );
  },
}));

vi.mock("@tanstack/react-router", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@tanstack/react-router")>()),
  useNavigate: () => mocks.navigate,
}));

vi.mock("../../state/presentation", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../state/presentation")>();
  return {
    ...actual,
    environmentPresentations: {
      ...actual.environmentPresentations,
      presentationsAtom: mocks.presentationsAtom,
      presentationsWithProvidersAtom: mocks.presentationsWithProvidersAtom,
    },
  };
});

vi.mock("../../state/server", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../state/server")>();
  return {
    ...actual,
    serverEnvironment: {
      ...actual.serverEnvironment,
      refreshProviders: {},
    },
  };
});

vi.mock("../../state/use-atom-command", () => ({
  useAtomCommand: () => mocks.refreshProviders,
}));

vi.mock("../../hooks/useNowMinute", () => ({
  useNowMinute: () => "2026-12-14T15:00",
}));

vi.mock("../ui/sidebar", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../ui/sidebar")>()),
  useSidebar: () => ({ isMobile: false, setOpenMobile: mocks.setOpenMobile }),
  useSidebarVisibility: () => mocks.sidebarVisible,
}));

const CHECKED_AT = "2026-12-14T14:59:30.000Z";

function makeProvider(
  id: string,
  driver: string,
  windows: NonNullable<ServerProvider["usageLimits"]>["windows"],
): ServerProvider {
  return {
    instanceId: ProviderInstanceId.make(id),
    driver: ProviderDriverKind.make(driver),
    enabled: true,
    installed: true,
    version: "1.0.0",
    status: "ready",
    auth: { status: "authenticated" },
    checkedAt: CHECKED_AT,
    models: [],
    slashCommands: [],
    skills: [],
    usageLimits: {
      checkedAt: CHECKED_AT,
      windows,
    },
  };
}

function setPresentations(envId: string, providers: readonly ServerProvider[]) {
  mocks.presentations = new Map([
    [
      EnvironmentId.make(envId),
      {
        entry: { target: { label: "Local" } },
        connection: { phase: "connected" },
        serverConfig: { providers },
      },
    ],
  ]);
}

function setupCardTest(envId: string, providers: readonly ServerProvider[]): Disposable {
  window.localStorage.clear();
  mocks.navigate.mockClear();
  mocks.refreshProviders.mockClear();
  mocks.sidebarVisible = true;
  setPresentations(envId, providers);
  return {
    [Symbol.dispose]: () => {
      mocks.presentations = new Map();
      window.localStorage.clear();
    },
  };
}

describe("SidebarUsageCard", () => {
  it("renders nothing when no provider reports usage windows", async () => {
    using _state = setupCardTest("empty-env", []);
    await using screen = await render(<SidebarUsageCard />);
    expect(screen.container.querySelector('[data-testid="sidebar-usage-card"]')).toBeNull();
  });

  it("renders compact rows, opens multi-window details on hover, persists collapse, and navigates to /usage", async () => {
    using _state = setupCardTest("card-env-ui", [
      makeProvider("claude", "claudeAgent", [
        {
          id: "session",
          label: "5h",
          kind: "session",
          usedPercent: 92,
          resetsAt: "2026-12-14T16:12:00.000Z",
        },
        {
          id: "weekly",
          label: "7d",
          kind: "weekly",
          usedPercent: 35,
          resetsAt: "2026-12-17T15:00:00.000Z",
        },
      ]),
      makeProvider("codex", "codex", [
        {
          id: "primary",
          label: "5h",
          kind: "session",
          usedPercent: 40,
          resetsAt: "2026-12-14T18:00:00.000Z",
        },
      ]),
    ]);

    await using screen = await render(<SidebarUsageCard />);

    const card = screen.container.querySelector('[data-testid="sidebar-usage-card"]');
    expect(card?.getAttribute("data-collapsed")).toBe("false");
    expect(card?.textContent).toContain("Claude");
    expect(card?.textContent).toContain("8%");
    expect(card?.textContent).toContain("Codex");
    expect(card?.textContent).toContain("60%");

    const claudeRow = screen.container.querySelector<HTMLButtonElement>(
      '[data-sidebar-usage-row="pool:claudeAgent"]',
    )!;
    await userEvent.hover(claudeRow);
    await vi.waitFor(() => {
      expect(document.body.textContent).toContain("65% left");
    });

    await act(() => {
      screen.container.querySelector<HTMLButtonElement>('[aria-label="Collapse usage"]')?.click();
    });
    expect(
      screen.container
        .querySelector('[data-testid="sidebar-usage-card"]')
        ?.getAttribute("data-collapsed"),
    ).toBe("true");
    expect(screen.container.textContent).toContain("Claude 8%");
    expect(window.localStorage.getItem(SIDEBAR_USAGE_COLLAPSED_STORAGE_KEY)).toBe("true");

    await act(() => {
      screen.container.querySelector<HTMLButtonElement>('[aria-label="Expand usage"]')?.click();
    });
    expect(
      screen.container
        .querySelector('[data-testid="sidebar-usage-card"]')
        ?.getAttribute("data-collapsed"),
    ).toBe("false");

    await act(() => {
      screen.container
        .querySelector<HTMLButtonElement>('[data-sidebar-usage-row="pool:claudeAgent"]')
        ?.click();
    });
    expect(mocks.navigate).toHaveBeenCalledWith({ to: "/usage" });
  });

  it("skips mount refresh when readings are fresh, refreshes stale readings on mount, and polls every 60s", async () => {
    using _timers = fakeTimers();
    vi.setSystemTime(Date.parse("2026-12-14T15:00:00.000Z"));
    using _freshState = setupCardTest("card-env-fresh", [
      makeProvider("claude", "claudeAgent", [
        { id: "session", label: "5h", kind: "session", usedPercent: 25 },
      ]),
    ]);

    await using freshScreen = await render(<SidebarUsageCard />);
    expect(mocks.refreshProviders).not.toHaveBeenCalled();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(60_000);
    });
    expect(mocks.refreshProviders).toHaveBeenCalledTimes(1);
    expect(mocks.refreshProviders).toHaveBeenLastCalledWith({
      environmentId: EnvironmentId.make("card-env-fresh"),
      input: { usageOnly: true },
    });
    await freshScreen.unmount();

    mocks.refreshProviders.mockClear();
    vi.setSystemTime(Date.parse("2026-12-14T15:05:00.000Z"));
    using _staleState = setupCardTest("card-env-poll", [
      makeProvider("claude", "claudeAgent", [
        { id: "session", label: "5h", kind: "session", usedPercent: 25 },
      ]),
    ]);

    await using _staleScreen = await render(<SidebarUsageCard />);
    await vi.waitFor(() => expect(mocks.refreshProviders).toHaveBeenCalledTimes(1));
    expect(mocks.refreshProviders).toHaveBeenLastCalledWith({
      environmentId: EnvironmentId.make("card-env-poll"),
      input: { usageOnly: true },
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(60_000);
    });
    expect(mocks.refreshProviders).toHaveBeenCalledTimes(2);
  });

  it("renders separate rows for multiple antigravity instances including unauthenticated ones", async () => {
    using _state = setupCardTest("multi-ag-env", [
      {
        ...makeProvider("antigravity", "antigravity", [
          { id: "gemini-5h", label: "Gemini 5h", kind: "session", usedPercent: 25 },
        ]),
        displayName: "lastmg4",
        usageLimits: {
          checkedAt: CHECKED_AT,
          credentialFingerprint: "email:lastmg4@gmail.com",
          windows: [{ id: "gemini-5h", label: "Gemini 5h", kind: "session", usedPercent: 25 }],
        },
      },
      {
        instanceId: ProviderInstanceId.make("antigravity_antigravity_lastshrek"),
        driver: ProviderDriverKind.make("antigravity"),
        displayName: "lastshrek",
        enabled: true,
        installed: true,
        version: "1.0.0",
        status: "warning",
        auth: { status: "unauthenticated" },
        checkedAt: CHECKED_AT,
        message: "Sign in with Google to use Antigravity.",
        models: [],
        slashCommands: [],
        skills: [],
      },
    ]);

    await using screen = await render(<SidebarUsageCard />);
    expect(screen.container.textContent).toContain("lastmg4");
    expect(screen.container.textContent).toContain("75%");
    expect(screen.container.textContent).toContain("lastshrek");
    expect(screen.container.textContent).toContain("Sign in");

    await act(() => {
      screen.container
        .querySelector<HTMLButtonElement>(
          '[data-sidebar-usage-row="unavailable:multi-ag-env:antigravity_antigravity_lastshrek"]',
        )
        ?.click();
    });
    expect(mocks.navigate).toHaveBeenCalledWith({ to: "/settings/providers" });
  });
});
