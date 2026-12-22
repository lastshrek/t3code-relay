import { memo } from "react";
import { useGT } from "gt-react-native";
import { Pressable, ScrollView } from "react-native";
import { SymbolView } from "../../components/ui/AppSymbol";
import { ListFilterMenu } from "../layout/workspace/ListFilterMenu";
import type { EnvironmentId } from "@t3tools/contracts";
import type { ThreadListViewMode } from "../../persistence/mobile-preferences";
import type {
  HomeListFilterMenuEnvironment,
  HomeListFilterMenuProject,
} from "./home-list-filter-menu";

export const ThreadListFilters = memo(function ThreadListFilters(props: {
  readonly environments: ReadonlyArray<HomeListFilterMenuEnvironment>;
  readonly projects: ReadonlyArray<HomeListFilterMenuProject>;
  readonly selectedEnvironmentId: EnvironmentId | null;
  readonly selectedProjectKey: string | null;
  readonly onEnvironmentChange: (environmentId: EnvironmentId | null) => void;
  readonly onProjectChange: (projectKey: string | null) => void;
  readonly onResetFilters: () => void;
  readonly viewMode?: ThreadListViewMode;
  readonly onViewModeChange?: (viewMode: ThreadListViewMode) => void;
  /** List padding the scroller bleeds through so pills start where row content does. */
  readonly gutter: number;
  /** Extra horizontal inset inside the scroller so pills align with centered wide-screen rows. */
  readonly contentInsetHorizontal?: number;
}) {
  const gt = useGT();
  const contentInsetHorizontal = props.contentInsetHorizontal ?? 0;
  const viewMode = props.viewMode ?? "flat";
  const selectedEnvironment = props.environments.find(
    (environment) => environment.environmentId === props.selectedEnvironmentId,
  );
  const selectedProject = props.projects.find(
    (project) => project.key === props.selectedProjectKey,
  );
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ marginHorizontal: -props.gutter, overflow: "visible" }}
      contentContainerStyle={{
        paddingHorizontal: 20 + contentInsetHorizontal,
        paddingTop: 2,
        paddingBottom: 10,
        gap: 8,
      }}
    >
      {props.onViewModeChange ? (
        <ListFilterMenu
          label={
            viewMode === "project"
              ? gt("By project", { $context: "threads grouped by project view mode" })
              : gt("By thread", { $context: "flat thread list view mode" })
          }
          accessibilityLabel={gt("Thread list view mode")}
          active={viewMode === "project"}
          actions={[
            {
              id: "flat",
              title: gt("By thread", { $context: "flat thread list view mode" }),
              state: viewMode === "flat" ? "on" : "off",
            },
            {
              id: "project",
              title: gt("By project", { $context: "threads grouped by project view mode" }),
              state: viewMode === "project" ? "on" : "off",
            },
          ]}
          onSelect={(id) => {
            if (id === "flat" || id === "project") {
              props.onViewModeChange?.(id);
            }
          }}
        />
      ) : null}
      <ListFilterMenu
        label={selectedEnvironment?.label ?? gt("All environments")}
        accessibilityLabel={gt("Filter threads by environment")}
        active={selectedEnvironment !== undefined}
        actions={[
          {
            id: "all",
            title: gt("All environments"),
            state: props.selectedEnvironmentId === null ? "on" : "off",
          },
          ...props.environments.map((environment) => ({
            id: JSON.stringify(environment.environmentId),
            title: environment.label,
            state:
              environment.environmentId === props.selectedEnvironmentId
                ? ("on" as const)
                : ("off" as const),
          })),
        ]}
        onSelect={(id) => {
          if (id === "all") props.onEnvironmentChange(null);
          else {
            const environment = props.environments.find(
              (candidate) => JSON.stringify(candidate.environmentId) === id,
            );
            if (environment) props.onEnvironmentChange(environment.environmentId);
          }
        }}
      />
      <ListFilterMenu
        label={selectedProject?.label ?? gt("All projects")}
        accessibilityLabel={gt("Filter threads by project")}
        active={selectedProject !== undefined}
        actions={[
          {
            id: "all",
            title: gt("All projects"),
            state: props.selectedProjectKey === null ? "on" : "off",
          },
          ...props.projects.map((project) => ({
            id: JSON.stringify(project.key),
            title: project.label,
            state: project.key === props.selectedProjectKey ? ("on" as const) : ("off" as const),
          })),
        ]}
        onSelect={(id) => {
          if (id === "all") props.onProjectChange(null);
          else {
            const project = props.projects.find(
              (candidate) => JSON.stringify(candidate.key) === id,
            );
            if (project) props.onProjectChange(project.key);
          }
        }}
      />
      {props.selectedEnvironmentId !== null || props.selectedProjectKey !== null ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={gt("Reset thread filters")}
          className="h-8 w-8 items-center justify-center"
          onPress={props.onResetFilters}
        >
          <SymbolView name="xmark.circle.fill" size={18} tintColorClassName="accent-icon-muted" />
        </Pressable>
      ) : null}
    </ScrollView>
  );
});
