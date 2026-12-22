import type { EnvironmentId, SidebarProjectGroupingMode } from "@t3tools/contracts";
import { DEFAULT_SIDEBAR_PROJECT_SORT_ORDER } from "@t3tools/contracts";
import {
  createContext,
  createElement,
  startTransition,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  type PropsWithChildren,
} from "react";

import type { ThreadListFilters, ThreadListViewMode } from "../../persistence/mobile-preferences";
import { saveMobilePreferences } from "../../state/preferences";
import { useAtomCommand } from "../../state/use-atom-command";
import type { HomeProjectSortOrder } from "./homeThreadList";

export interface HomeListOptions {
  readonly selectedEnvironmentId: EnvironmentId | null;
  readonly selectedProjectKey: string | null;
  readonly projectSortOrder: HomeProjectSortOrder;
  readonly viewMode: ThreadListViewMode;
}

export interface ResolvedHomeListOptions extends HomeListOptions {
  readonly projectGroupingMode: SidebarProjectGroupingMode;
}

function defaultHomeListOptions(
  filters?: ThreadListFilters,
  viewMode?: ThreadListViewMode,
): HomeListOptions {
  return {
    selectedEnvironmentId: filters?.environmentId ?? null,
    selectedProjectKey: filters?.projectKey ?? null,
    projectSortOrder:
      DEFAULT_SIDEBAR_PROJECT_SORT_ORDER === "manual"
        ? "updated_at"
        : DEFAULT_SIDEBAR_PROJECT_SORT_ORDER,
    viewMode: viewMode ?? "flat",
  };
}

interface HomeListOptionsContextValue {
  readonly options: HomeListOptions;
  readonly updateOptions: (patch: Partial<HomeListOptions>) => void;
  readonly projectGroupingMode: SidebarProjectGroupingMode;
}

const HomeListOptionsContext = createContext<HomeListOptionsContextValue | null>(null);

function applyHomeListOptionsPatch(
  current: HomeListOptions,
  patch: Partial<HomeListOptions>,
): HomeListOptions {
  let changed = false;
  for (const key of Object.keys(patch) as Array<keyof HomeListOptions>) {
    if (current[key] !== patch[key]) {
      changed = true;
      break;
    }
  }
  return changed ? { ...current, ...patch } : current;
}

export function HomeListOptionsProvider({
  children,
  projectGroupingMode,
  savedFilters,
  savedViewMode,
}: PropsWithChildren<{
  readonly projectGroupingMode: SidebarProjectGroupingMode;
  readonly savedFilters?: ThreadListFilters | undefined;
  readonly savedViewMode?: ThreadListViewMode | undefined;
}>) {
  const [options, dispatch] = useReducer(applyHomeListOptionsPatch, undefined, () =>
    defaultHomeListOptions(savedFilters, savedViewMode),
  );
  const savePreferences = useAtomCommand(saveMobilePreferences);
  // 状态提交后再落盘：同一事件里的连续选择合并进一次更新，也不需要在渲染期间读取 ref。
  const lastPersisted = useRef(options);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- 把已提交的列表选项同步到持久的偏好设置存储
  useEffect(() => {
    const previous = lastPersisted.current;
    if (previous === options) return;
    lastPersisted.current = options;
    const filtersChanged =
      options.selectedEnvironmentId !== previous.selectedEnvironmentId ||
      options.selectedProjectKey !== previous.selectedProjectKey;
    const viewModeChanged = options.viewMode !== previous.viewMode;
    if (!filtersChanged && !viewModeChanged) return;
    void savePreferences({
      ...(filtersChanged
        ? {
            threadListFilters: {
              environmentId: options.selectedEnvironmentId,
              projectKey: options.selectedProjectKey,
            },
          }
        : {}),
      ...(viewModeChanged ? { threadListViewMode: options.viewMode } : {}),
    });
  }, [options, savePreferences]);
  // 列表更新可以让位于菜单关闭，连续操作由 reducer 基于最近一次选择合并。
  const updateOptions = useCallback((patch: Partial<HomeListOptions>) => {
    startTransition(() => dispatch(patch));
  }, []);
  const value = useMemo(
    () => ({ options, updateOptions, projectGroupingMode }),
    [options, projectGroupingMode, updateOptions],
  );
  return createElement(HomeListOptionsContext, { value }, children);
}

export function useHomeListOptions(availableEnvironmentIds: ReadonlySet<EnvironmentId>) {
  const shared = useContext(HomeListOptionsContext);
  const [localOptions, dispatchLocal] = useReducer(applyHomeListOptionsPatch, undefined, () =>
    defaultHomeListOptions(),
  );
  const options = shared?.options ?? localOptions;
  const fallbackUpdateOptions = useCallback((patch: Partial<HomeListOptions>) => {
    startTransition(() => dispatchLocal(patch));
  }, []);
  const updateOptions = shared?.updateOptions ?? fallbackUpdateOptions;
  const selectedEnvironmentId =
    options.selectedEnvironmentId !== null &&
    availableEnvironmentIds.has(options.selectedEnvironmentId)
      ? options.selectedEnvironmentId
      : null;
  const availableOptions =
    selectedEnvironmentId === options.selectedEnvironmentId
      ? options
      : { ...options, selectedEnvironmentId };
  const resolvedOptions: ResolvedHomeListOptions = {
    ...availableOptions,
    projectGroupingMode: shared?.projectGroupingMode ?? "repository",
  };

  const setSelectedEnvironmentId = useCallback(
    (value: EnvironmentId | null) => {
      updateOptions({ selectedEnvironmentId: value });
    },
    [updateOptions],
  );
  const setSelectedProjectKey = useCallback(
    (value: string | null) => {
      updateOptions({ selectedProjectKey: value });
    },
    [updateOptions],
  );
  const resetFilters = useCallback(() => {
    updateOptions({ selectedEnvironmentId: null, selectedProjectKey: null });
  }, [updateOptions]);
  const setProjectSortOrder = useCallback(
    (value: HomeProjectSortOrder) => {
      updateOptions({ projectSortOrder: value });
    },
    [updateOptions],
  );
  const setViewMode = useCallback(
    (value: ThreadListViewMode) => {
      updateOptions({ viewMode: value });
    },
    [updateOptions],
  );
  return {
    options: resolvedOptions,
    setSelectedEnvironmentId,
    setSelectedProjectKey,
    resetFilters,
    setProjectSortOrder,
    setViewMode,
  } as const;
}
