import type { EnvironmentId } from "@t3tools/contracts";
import { expect, it, vi } from "vite-plus/test";

import type { WorkspaceEnvironment } from "../../state/workspaceModel";
import { buildHomeListFilterMenuItems, homeListFilterEnvironments } from "./home-list-filter-menu";

function environment(
  environmentId: string,
  environmentLabel: string,
  isEnabled: boolean,
): WorkspaceEnvironment {
  return {
    environmentId: environmentId as EnvironmentId,
    environmentLabel,
    displayUrl: "",
    isRelayManaged: false,
    isEnabled,
    connectionState: isEnabled ? "connected" : "available",
    connectionError: null,
    connectionErrorTraceId: null,
  };
}

it("offers only switched-on environments, sorted by label", () => {
  expect(
    homeListFilterEnvironments([
      environment("env-studio", "Studio", true),
      environment("env-laptop", "Laptop", false),
      environment("env-desk", "Desk", true),
    ]),
  ).toEqual([
    { environmentId: "env-desk", label: "Desk", connectionState: "connected" },
    { environmentId: "env-studio", label: "Studio", connectionState: "connected" },
  ]);
});

it("includes view mode options when onViewModeChange is provided", () => {
  const onViewModeChange = vi.fn();
  const items = buildHomeListFilterMenuItems({
    environments: [],
    projects: [],
    selectedEnvironmentId: null,
    selectedProjectKey: null,
    onEnvironmentChange: () => {},
    onProjectChange: () => {},
    viewMode: "project",
    onViewModeChange,
  });

  const viewGroup = items[0];
  expect(viewGroup && "items" in viewGroup ? viewGroup.items : []).toEqual([
    expect.objectContaining({ id: "view:flat", selected: false }),
    expect.objectContaining({ id: "view:project", selected: true }),
  ]);
  const flatItem = viewGroup && "items" in viewGroup ? viewGroup.items[0] : undefined;
  if (flatItem && "onPress" in flatItem) {
    flatItem.onPress();
  }
  expect(onViewModeChange).toHaveBeenCalledWith("flat");
});
