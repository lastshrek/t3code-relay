import { useCallback, useMemo } from "react";
import { useAtomValue } from "@effect/atom-react";
import { AsyncResult } from "effect/reactivity";

import { saveMobilePreferences, threadListShelfPreferencesAtom } from "../../state/preferences";
import { useAtomCommand } from "../../state/use-atom-command";

const EMPTY_COLLAPSED_PROJECT_GROUPS: ReadonlySet<string> = new Set();

export function useThreadListV2ShelfPreferences() {
  const preferencesResult = useAtomValue(threadListShelfPreferencesAtom);
  const savePreferences = useAtomCommand(saveMobilePreferences);
  const loaded = AsyncResult.isSuccess(preferencesResult);
  const snoozedShelfExpanded =
    loaded && preferencesResult.value.threadListSnoozedShelfExpanded === true;
  const settledShelfExpanded =
    loaded && preferencesResult.value.threadListSettledShelfExpanded === true;
  const workingShelfEnabled = loaded && preferencesResult.value.workingShelfEnabled !== false;
  const workingShelfExpanded =
    loaded && preferencesResult.value.threadListWorkingShelfExpanded !== false;
  const collapsedList = loaded ? (preferencesResult.value.collapsedProjectGroups ?? []) : [];
  const collapsedKey = collapsedList.join("\0");
  const collapsedProjectGroups = useMemo(
    () =>
      collapsedKey.length === 0
        ? EMPTY_COLLAPSED_PROJECT_GROUPS
        : new Set(collapsedKey.split("\0")),
    [collapsedKey],
  );

  // Transforms read optimistic state so same-frame presses toggle twice.
  const toggleSnoozedShelf = useCallback(() => {
    if (!loaded) return;
    void savePreferences({
      transform: (current) => ({
        threadListSnoozedShelfExpanded: current.threadListSnoozedShelfExpanded !== true,
      }),
    });
  }, [loaded, savePreferences]);
  const toggleSettledShelf = useCallback(() => {
    if (!loaded) return;
    void savePreferences({
      transform: (current) => ({
        threadListSettledShelfExpanded: current.threadListSettledShelfExpanded !== true,
      }),
    });
  }, [loaded, savePreferences]);
  const toggleWorkingShelf = useCallback(() => {
    if (!loaded) return;
    void savePreferences({
      transform: (current) => ({
        threadListWorkingShelfExpanded: current.threadListWorkingShelfExpanded === false,
      }),
    });
  }, [loaded, savePreferences]);
  const toggleProjectGroup = useCallback(
    (groupKey: string) => {
      if (!loaded) return;
      void savePreferences({
        transform: (current) => {
          const existing = current.collapsedProjectGroups ?? [];
          const collapsed = existing.includes(groupKey);
          return {
            collapsedProjectGroups: collapsed
              ? existing.filter((entry) => entry !== groupKey)
              : [...existing, groupKey],
          };
        },
      });
    },
    [loaded, savePreferences],
  );

  return {
    loaded,
    settledShelfExpanded,
    snoozedShelfExpanded,
    workingShelfEnabled,
    workingShelfExpanded,
    collapsedProjectGroups,
    toggleSettledShelf,
    toggleSnoozedShelf,
    toggleWorkingShelf,
    toggleProjectGroup,
  } as const;
}
