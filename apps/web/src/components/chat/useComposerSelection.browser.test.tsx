import { scopeThreadRef } from "@t3tools/client-runtime/environment";
import type { AtomCommandResult } from "@t3tools/client-runtime/state/runtime";
import type { EnvironmentThreadShell } from "@t3tools/client-runtime/state/shell";
import {
  EnvironmentId,
  type ModelProfile,
  ProviderDriverKind,
  ProviderInstanceId,
  RunId,
  ThreadId,
  type ServerProvider,
} from "@t3tools/contracts";
import { DEFAULT_UNIFIED_SETTINGS } from "@t3tools/contracts/settings";
import { createModelSelection } from "@t3tools/shared/model";
import { resolvePhaseBaselineModelSelection } from "@t3tools/shared/modelProfiles";
import * as Cause from "effect/Cause";
import { AsyncResult, Atom } from "effect/reactivity";
import { expect, it, vi } from "vite-plus/test";
import { page } from "vite-plus/test/browser";

const mocks = vi.hoisted(() => ({
  setModelSelection: null as ((value: unknown) => Promise<AtomCommandResult<void, unknown>>) | null,
}));

vi.mock(import("../../state/use-orchestration-command"), async (importOriginal) => ({
  ...(await importOriginal()),
  useOrchestrationCommand: (() => (value: unknown) => mocks.setModelSelection?.(value)) as never,
}));

vi.mock(import("../../state/threads"), async (original) => {
  const actual = await original();
  return {
    ...actual,
    environmentThreadShells: {
      ...actual.environmentThreadShells,
      threadShellAtom: ((ref: { threadId: string }) => shellAtom(ref.threadId)) as never,
    },
  };
});

import { render } from "../../../test/render";
import {
  deriveEffectiveComposerModelState,
  queuedRunEditDraftId,
  useComposerDraftStore,
} from "../../composerDraftStore";
import { AppAtomRegistryProvider, appAtomRegistry } from "../../rpc/atomRegistry";
import { useApplyThreadModelPick } from "./useApplyThreadModelPick";
import { useComposerProviderModel } from "./useComposerProviderModel";
import { useComposerSelection } from "./useComposerSelection";

// Kept alive so a shell set before the hook mounts is still there when it saves a pick.
const shellAtom = Atom.family((_threadId: string) => Atom.make<unknown>(null).pipe(Atom.keepAlive));

function setup() {
  const setModelSelection = vi.fn<(value: unknown) => Promise<AtomCommandResult<void, unknown>>>();
  mocks.setModelSelection = setModelSelection;
  return { setModelSelection };
}

const environmentId = EnvironmentId.make("environment-local");
const cursor = ProviderInstanceId.make("cursor");
const codex = ProviderInstanceId.make("codex");
const stored = createModelSelection(cursor, "claude-opus-5-5", [{ id: "effort", value: "medium" }]);

const providers: ReadonlyArray<ServerProvider> = [
  {
    instanceId: cursor,
    driver: ProviderDriverKind.make("cursor"),
    enabled: true,
    installed: true,
    version: null,
    status: "ready",
    auth: { status: "authenticated" },
    checkedAt: "2026-01-01T00:00:00.000Z",
    models: [{ slug: "auto-smart", name: "Auto", isCustom: false, capabilities: {} }],
    slashCommands: [],
    skills: [],
  },
  {
    instanceId: codex,
    driver: ProviderDriverKind.make("codex"),
    enabled: true,
    installed: true,
    version: null,
    status: "ready",
    auth: { status: "authenticated" },
    checkedAt: "2026-01-01T00:00:00.000Z",
    models: [{ slug: "gpt-5.4", name: "GPT-5.4", isCustom: false, capabilities: {} }],
    slashCommands: [],
    skills: [],
  },
];

// The hook reads only the thread's identity and stored selection.
function cursorThread(id: string) {
  return { environmentId, id: ThreadId.make(id), modelSelection: stored } as EnvironmentThreadShell;
}

function Picker(props: {
  thread: EnvironmentThreadShell;
  runtime: Parameters<typeof useComposerSelection>[0]["activeRuntime"];
  instanceId?: ProviderInstanceId;
  model?: string;
  draftTarget?: Parameters<typeof useComposerSelection>[0]["composerDraftTarget"];
  activeModelProfile?: ModelProfile;
  effectiveThreadModelSelection?: Parameters<
    typeof useComposerSelection
  >[0]["effectiveThreadModelSelection"];
  interactionMode?: Parameters<typeof useComposerSelection>[0]["interactionMode"];
}) {
  const applyThreadModelPick = useApplyThreadModelPick();
  const draftTarget = props.draftTarget ?? scopeThreadRef(environmentId, props.thread.id);
  const { onProviderModelSelectStable } = useComposerSelection({
    environmentId,
    composerDraftTarget: draftTarget,
    draftThread: null,
    activeThread: props.thread,
    activeRuntime: props.runtime,
    activeProjectSettings: { settings: { newWorktreesStartFromOrigin: false } },
    settings: DEFAULT_UNIFIED_SETTINGS,
    providerStatuses: providers,
    lockedProvider: null,
    supportsProviderSwitchingViaHandoff: true,
    multipleModelSelections: null,
    runtimeMode: "full-access",
    isLocalDraftThread: false,
    canOverrideServerThreadEnvMode: false,
    setPendingServerThreadEnvModeEntry: () => {},
    setPendingServerThreadStartFromOriginByThreadId: () => {},
    scheduleComposerFocus: () => {},
    ...(props.activeModelProfile ? { activeModelProfile: props.activeModelProfile } : {}),
    ...(props.effectiveThreadModelSelection
      ? { effectiveThreadModelSelection: props.effectiveThreadModelSelection }
      : {}),
    ...(props.interactionMode ? { interactionMode: props.interactionMode } : {}),
  });
  return (
    <>
      <button
        type="button"
        onClick={() =>
          onProviderModelSelectStable(props.instanceId ?? cursor, props.model ?? stored.model)
        }
      >
        Pick the model
      </button>
      <button type="button" onClick={() => void applyThreadModelPick(draftTarget)}>
        Apply draft pick
      </button>
    </>
  );
}

it("keeps a Cursor thread's stored model and options when the user re-picks its unavailable row", async () => {
  setup();
  const thread = cursorThread("thread-cursor");
  await using _screen = await render(<Picker thread={thread} runtime={null} />);
  await page.getByRole("button", { name: "Pick the model" }).click();

  await vi.waitFor(() => {
    const draft = useComposerDraftStore
      .getState()
      .getComposerDraft(scopeThreadRef(environmentId, thread.id));
    expect(draft?.modelSelectionByProvider[cursor] ?? thread.modelSelection).toEqual(stored);
  });
});

it("switches back to the thread's stored model while the session runs on another instance", async () => {
  setup();
  const thread = cursorThread("thread-cursor-handoff");
  const runtime = { providerInstanceId: ProviderInstanceId.make("codex") } as Parameters<
    typeof useComposerSelection
  >[0]["activeRuntime"];
  await using _screen = await render(<Picker thread={thread} runtime={runtime} />);
  await page.getByRole("button", { name: "Pick the model" }).click();

  await vi.waitFor(() => {
    const draft = useComposerDraftStore
      .getState()
      .getComposerDraft(scopeThreadRef(environmentId, thread.id));
    expect(draft?.activeProvider).toBe(cursor);
    expect(
      deriveEffectiveComposerModelState({
        draft,
        threadStarted: true,
        providers,
        selectedProvider: ProviderDriverKind.make("cursor"),
        selectedInstanceId: cursor,
        threadModelSelection: thread.modelSelection,
        projectModelSelection: null,
        settings: DEFAULT_UNIFIED_SETTINGS,
      }),
    ).toEqual({ selectedModel: stored.model, modelOptions: { [cursor]: stored.options } });
  });
});

it("saves a re-picked model again when its first save failed", async () => {
  const { setModelSelection } = setup();
  setModelSelection
    .mockResolvedValueOnce(AsyncResult.failure(Cause.fail(new Error("offline"))))
    .mockResolvedValue(AsyncResult.success(undefined));
  const thread = cursorThread("thread-cursor-retry");
  appAtomRegistry.set(shellAtom(thread.id), thread);
  await using _screen = await render(
    <AppAtomRegistryProvider>
      <Picker thread={thread} runtime={null} model="auto-smart" />
    </AppAtomRegistryProvider>,
  );
  const pick = page.getByRole("button", { name: "Pick the model" });
  await pick.click();
  await vi.waitFor(() => expect(setModelSelection).toHaveBeenCalledTimes(1));
  await pick.click();

  const autoSave = expect.objectContaining({
    input: {
      threadId: thread.id,
      modelSelection: expect.objectContaining({ instanceId: cursor, model: "auto-smart" }),
    },
  });
  await vi.waitFor(() => expect(setModelSelection.mock.calls).toEqual([[autoSave], [autoSave]]));
});

it("saves a pick of a seeded model the started thread does not show", async () => {
  const { setModelSelection } = setup();
  setModelSelection.mockResolvedValue(AsyncResult.success(undefined));
  const thread = cursorThread("thread-cursor-seeded");
  appAtomRegistry.set(shellAtom(thread.id), thread);
  useComposerDraftStore
    .getState()
    .setModelSelection(
      scopeThreadRef(environmentId, thread.id),
      createModelSelection(cursor, "auto-smart"),
    );
  await using _screen = await render(
    <AppAtomRegistryProvider>
      <Picker thread={thread} runtime={null} model="auto-smart" />
    </AppAtomRegistryProvider>,
  );
  await page.getByRole("button", { name: "Pick the model" }).click();

  await vi.waitFor(() =>
    expect(setModelSelection).toHaveBeenCalledWith(
      expect.objectContaining({
        input: {
          threadId: thread.id,
          modelSelection: expect.objectContaining({ instanceId: cursor, model: "auto-smart" }),
        },
      }),
    ),
  );
});

it("keeps a queued edit's model pick in its own draft", async () => {
  const { setModelSelection } = setup();
  const thread = cursorThread("thread-queued-edit");
  const threadRef = scopeThreadRef(environmentId, thread.id);
  const draftTarget = queuedRunEditDraftId(threadRef, RunId.make("queued-run"));
  await using _screen = await render(
    <Picker thread={thread} runtime={null} model="auto-smart" draftTarget={draftTarget} />,
  );
  await page.getByRole("button", { name: "Pick the model" }).click();
  const store = useComposerDraftStore.getState();
  expect(store.getComposerDraft(draftTarget)?.modelSelectionByProvider[cursor]?.model).toBe(
    "auto-smart",
  );
  expect(store.getComposerDraft(threadRef)).toBeNull();
  expect(setModelSelection).not.toHaveBeenCalled();
});

it("keeps a scoped manual override in the draft when a model profile is active", async () => {
  const { setModelSelection } = setup();
  const thread = cursorThread("thread-cursor-profile");
  const threadRef = scopeThreadRef(environmentId, thread.id);
  const profile: ModelProfile = {
    id: "profile-main",
    name: "Main",
    thinkModels: [createModelSelection(cursor, "auto-smart")],
    executeModels: [createModelSelection(cursor, "auto-smart")],
  };
  await using _screen = await render(
    <Picker
      thread={thread}
      runtime={null}
      activeModelProfile={profile}
      effectiveThreadModelSelection={createModelSelection(cursor, "auto-smart")}
      interactionMode="plan"
    />,
  );
  await page.getByRole("button", { name: "Pick the model" }).click();

  const draft = useComposerDraftStore.getState().getComposerDraft(threadRef);
  expect(draft?.modelSelectionExplicit).toBeUndefined();
  expect(draft?.modelSelectionScope).toBeUndefined();
  expect(draft?.profileModelOverrides).toEqual({
    modelProfileId: "profile-main",
    byPhase: {
      plan: stored,
    },
  });
  expect(setModelSelection).not.toHaveBeenCalled();
});

it("does not dispatch setModelSelection when picking another provider instance on a started thread", async () => {
  const { setModelSelection } = setup();
  const thread = cursorThread("thread-cursor-cross-provider");
  appAtomRegistry.set(shellAtom(thread.id), thread);
  await using _screen = await render(
    <AppAtomRegistryProvider>
      <Picker
        thread={thread}
        runtime={
          {
            providerInstanceId: cursor,
            status: "completed",
          } as never
        }
        instanceId={codex}
        model="gpt-5.4"
      />
    </AppAtomRegistryProvider>,
  );
  await page.getByRole("button", { name: "Pick the model" }).click();

  const draft = useComposerDraftStore
    .getState()
    .getComposerDraft(scopeThreadRef(environmentId, thread.id));
  expect(draft?.modelSelectionExplicit).toBe(true);
  expect(draft?.activeProvider).toBe(codex);
  expect(setModelSelection).not.toHaveBeenCalled();
});

it("does not dispatch setModelSelection when applyThreadModelPick runs for a profile-scoped override", async () => {
  const { setModelSelection } = setup();
  const thread = cursorThread("thread-cursor-profile-apply-guard");
  appAtomRegistry.set(shellAtom(thread.id), thread);
  const profile: ModelProfile = {
    id: "profile-main",
    name: "Main",
    thinkModels: [createModelSelection(cursor, "auto-smart")],
    executeModels: [createModelSelection(cursor, "auto-smart")],
  };
  await using _screen = await render(
    <AppAtomRegistryProvider>
      <Picker
        thread={thread}
        runtime={null}
        activeModelProfile={profile}
        effectiveThreadModelSelection={createModelSelection(cursor, "auto-smart")}
        interactionMode="plan"
      />
    </AppAtomRegistryProvider>,
  );
  await page.getByRole("button", { name: "Pick the model" }).click();
  await page.getByRole("button", { name: "Apply draft pick" }).click();

  expect(setModelSelection).not.toHaveBeenCalled();
});

it("keeps each phase's manual profile model and option edits across phase toggles", async () => {
  setup();
  const thread = cursorThread("thread-cursor-phase-persist");
  const threadRef = scopeThreadRef(environmentId, thread.id);
  const executePrimary = createModelSelection(cursor, "auto-smart");
  const executeAlt = createModelSelection(codex, "gpt-5.4");
  const thinkPrimary = createModelSelection(cursor, "auto-smart");
  const profile: ModelProfile = {
    id: "profile-main",
    name: "Main",
    thinkModels: [thinkPrimary],
    executeModels: [executePrimary, executeAlt],
  };
  const phaseSettings = {
    ...DEFAULT_UNIFIED_SETTINGS,
    providerInstances: {
      ...DEFAULT_UNIFIED_SETTINGS.providerInstances,
      [cursor]: {
        driver: ProviderDriverKind.make("cursor"),
        enabled: true,
        config: {},
      },
    },
  };

  function PhaseHarness(props: { readonly interactionMode: "default" | "plan" }) {
    const scope = { interactionMode: props.interactionMode, modelProfileId: profile.id } as const;
    const baseline = resolvePhaseBaselineModelSelection({
      profile,
      interactionMode: props.interactionMode,
      providers,
      now: 1_700_000_000_000,
      settings: phaseSettings as never,
    });
    const model = useComposerProviderModel({
      providerStatuses: providers,
      settings: phaseSettings,
      activeProjectId: null,
      threadRef,
      threadModelSelection: thread.modelSelection,
      projectModelSelection: null,
      promptInjectionState: "none",
      candidateInstanceIds: [thread.modelSelection.instanceId],
      lockedProvider: null,
      lockedInstanceId: undefined,
      threadStarted: true,
      profileBaselineModelSelection: baseline,
      activeModelSelectionScope: scope,
    });
    const { onProviderModelSelectStable } = useComposerSelection({
      environmentId,
      composerDraftTarget: threadRef,
      draftThread: null,
      activeThread: thread,
      activeRuntime: null,
      activeProjectSettings: { settings: { newWorktreesStartFromOrigin: false } },
      settings: phaseSettings,
      providerStatuses: providers,
      lockedProvider: null,
      supportsProviderSwitchingViaHandoff: true,
      multipleModelSelections: null,
      runtimeMode: "full-access",
      isLocalDraftThread: false,
      canOverrideServerThreadEnvMode: false,
      setPendingServerThreadEnvModeEntry: () => {},
      setPendingServerThreadStartFromOriginByThreadId: () => {},
      scheduleComposerFocus: () => {},
      activeModelProfile: profile,
      effectiveThreadModelSelection: baseline ?? thread.modelSelection,
      interactionMode: props.interactionMode,
    });
    return (
      <div>
        <div data-testid="shown-model">{`${model.selectedInstanceId}:${model.selectedModel}`}</div>
        <div data-testid="shown-options">
          {JSON.stringify(model.composerModelOptions?.[model.selectedInstanceId] ?? [])}
        </div>
        <button type="button" onClick={() => onProviderModelSelectStable(codex, "gpt-5.4")}>
          Pick codex
        </button>
        <button
          type="button"
          onClick={() =>
            useComposerDraftStore
              .getState()
              .setProviderModelOptions(
                threadRef,
                model.selectedProvider,
                [{ id: "effort", value: "high" }],
                {
                  instanceId: model.selectedInstanceId,
                  model: model.selectedModel,
                  persistSticky: true,
                  scope,
                },
              )
          }
        >
          Set high effort
        </button>
      </div>
    );
  }

  const screen = await render(<PhaseHarness interactionMode="default" />);
  expect(screen.getByTestId("shown-model").element().textContent).toBe(`${cursor}:auto-smart`);

  await page.getByRole("button", { name: "Pick codex" }).click();
  expect(screen.getByTestId("shown-model").element().textContent).toBe(`${codex}:gpt-5.4`);

  // Toggle to Think (plan), adjust options on Think's model, and verify Execute wasn't clobbered.
  await screen.rerender(<PhaseHarness interactionMode="plan" />);
  expect(screen.getByTestId("shown-model").element().textContent).toBe(`${cursor}:auto-smart`);
  await page.getByRole("button", { name: "Set high effort" }).click();
  expect(screen.getByTestId("shown-options").element().textContent).toBe(
    JSON.stringify([{ id: "effort", value: "high" }]),
  );

  // Toggle back to Execute: the manually picked Execute model stays instead of snapping back to primary.
  await screen.rerender(<PhaseHarness interactionMode="default" />);
  expect(screen.getByTestId("shown-model").element().textContent).toBe(`${codex}:gpt-5.4`);

  // Picking the same model in Think still writes Think's own override instead of being ignored.
  await screen.rerender(<PhaseHarness interactionMode="plan" />);
  await page.getByRole("button", { name: "Pick codex" }).click();
  expect(screen.getByTestId("shown-model").element().textContent).toBe(`${codex}:gpt-5.4`);
  await screen.unmount();
});

it("lets a started thread with a profile override switch back to the primary model", async () => {
  setup();
  const thread = {
    ...cursorThread("thread-cursor-started-phase-roundtrip"),
    itemCount: 1,
  } as EnvironmentThreadShell;
  const threadRef = scopeThreadRef(environmentId, thread.id);
  const executePrimary = createModelSelection(cursor, "auto-smart");
  const executeAlt = createModelSelection(codex, "gpt-5.4");
  const profile: ModelProfile = {
    id: "profile-main",
    name: "Main",
    thinkModels: [executePrimary],
    executeModels: [executePrimary, executeAlt],
  };
  const phaseSettings = {
    ...DEFAULT_UNIFIED_SETTINGS,
    providerInstances: {
      ...DEFAULT_UNIFIED_SETTINGS.providerInstances,
      [cursor]: {
        driver: ProviderDriverKind.make("cursor"),
        enabled: true,
        config: {},
      },
    },
  };

  function StartedPhaseHarness(props: { readonly interactionMode: "default" | "plan" }) {
    const scope = { interactionMode: props.interactionMode, modelProfileId: profile.id } as const;
    const baseline = resolvePhaseBaselineModelSelection({
      profile,
      interactionMode: props.interactionMode,
      providers,
      now: 1_700_000_000_000,
      settings: phaseSettings as never,
    });
    const model = useComposerProviderModel({
      providerStatuses: providers,
      settings: phaseSettings,
      activeProjectId: null,
      threadRef,
      threadModelSelection: thread.modelSelection,
      projectModelSelection: null,
      promptInjectionState: "none",
      candidateInstanceIds: [thread.modelSelection.instanceId],
      lockedProvider: null,
      lockedInstanceId: undefined,
      threadStarted: true,
      profileBaselineModelSelection: baseline,
      activeModelSelectionScope: scope,
    });
    const { onProviderModelSelectStable } = useComposerSelection({
      environmentId,
      composerDraftTarget: threadRef,
      draftThread: null,
      activeThread: thread,
      activeRuntime: null,
      activeProjectSettings: { settings: { newWorktreesStartFromOrigin: false } },
      settings: phaseSettings,
      providerStatuses: providers,
      lockedProvider: null,
      supportsProviderSwitchingViaHandoff: true,
      multipleModelSelections: null,
      runtimeMode: "full-access",
      isLocalDraftThread: false,
      canOverrideServerThreadEnvMode: false,
      setPendingServerThreadEnvModeEntry: () => {},
      setPendingServerThreadStartFromOriginByThreadId: () => {},
      scheduleComposerFocus: () => {},
      activeModelProfile: profile,
      effectiveThreadModelSelection: baseline ?? thread.modelSelection,
      interactionMode: props.interactionMode,
    });
    return (
      <div>
        <div data-testid="shown-model">{`${model.selectedInstanceId}:${model.selectedModel}`}</div>
        <button type="button" onClick={() => onProviderModelSelectStable(codex, "gpt-5.4")}>
          Pick codex
        </button>
        <button type="button" onClick={() => onProviderModelSelectStable(cursor, "auto-smart")}>
          Pick cursor
        </button>
      </div>
    );
  }

  const screen = await render(<StartedPhaseHarness interactionMode="default" />);
  expect(screen.getByTestId("shown-model").element().textContent).toBe(`${cursor}:auto-smart`);

  await page.getByRole("button", { name: "Pick codex" }).click();
  expect(screen.getByTestId("shown-model").element().textContent).toBe(`${codex}:gpt-5.4`);

  await screen.rerender(<StartedPhaseHarness interactionMode="plan" />);
  await screen.rerender(<StartedPhaseHarness interactionMode="default" />);
  expect(screen.getByTestId("shown-model").element().textContent).toBe(`${codex}:gpt-5.4`);

  // Switching back to the baseline model on a started thread must not be swallowed.
  await page.getByRole("button", { name: "Pick cursor" }).click();
  expect(screen.getByTestId("shown-model").element().textContent).toBe(`${cursor}:auto-smart`);
  await screen.unmount();
});
