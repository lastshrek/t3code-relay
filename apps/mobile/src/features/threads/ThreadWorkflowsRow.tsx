import { type EnvironmentId, type ThreadId, type WorkflowRun } from "@t3tools/contracts";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { T, useGT } from "gt-react-native";
import { Platform, Pressable, ScrollView, View } from "react-native";

import { SymbolView } from "../../components/ui/AppSymbol";
import { AppText as Text } from "../../components/ui/AppText";
import { cn } from "../../lib/cn";
import { useEnvironmentQuery } from "../../state/query";
import { serverEnvironment } from "../../state/server";
import { selectThreadLinkedWorkflowRuns } from "../workflows/workflowThreadHelpers";

function workflowDotClassName(run: WorkflowRun, needsInput: boolean): string {
  if (needsInput || run.status === "paused" || run.status === "waiting") {
    return "bg-warning-foreground";
  }
  if (run.status === "running") return "bg-primary";
  if (run.status === "cancelled" || run.status === "stopped") return "bg-danger-foreground";
  return "bg-foreground-muted";
}

function ThreadWorkflowsRowInner(props: {
  readonly environmentId: EnvironmentId;
  readonly threadId: ThreadId;
  readonly onOpenRun?: (runId: string) => void;
}) {
  const live = useEnvironmentQuery(
    serverEnvironment.workflowsLive({ environmentId: props.environmentId, input: {} }),
  );
  const navigation = useNavigation<NativeStackNavigationProp<Record<string, object | undefined>>>();
  const gt = useGT();
  const snapshot = live.data;
  if (!snapshot) return null;
  const items = selectThreadLinkedWorkflowRuns(snapshot, props.threadId);
  if (items.length === 0) return null;

  return (
    <View
      className={cn(
        "flex-row items-center gap-2 py-2 pl-4",
        Platform.OS === "android" ? "bg-thread-canvas" : "bg-screen",
      )}
    >
      <SymbolView name="bolt.circle" size={12} tintColorClassName="accent-foreground-muted" />
      <Text className="text-xs text-foreground-muted">
        <T>Workflows</T>
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-1">
        <View className="flex-row gap-1 pr-4">
          {items.map(({ run, needsInput }) => (
            <Pressable
              key={run.runId}
              accessibilityRole="button"
              accessibilityLabel={
                needsInput
                  ? gt("Open workflow {title}, needs input", { title: run.title })
                  : gt("Open workflow {title}", { title: run.title })
              }
              className="max-w-52 flex-row items-center gap-1.5 rounded-full bg-subtle px-2.5 py-1"
              onPress={() => {
                if (props.onOpenRun) {
                  props.onOpenRun(run.runId);
                  return;
                }
                navigation.navigate("WorkflowRun", {
                  environmentId: String(props.environmentId),
                  runId: run.runId,
                });
              }}
            >
              <View
                className={cn(
                  "h-1.5 w-1.5 shrink-0 rounded-full",
                  workflowDotClassName(run, needsInput),
                )}
              />
              <Text className="shrink text-xs text-foreground" numberOfLines={1}>
                {run.title}
              </Text>
              {needsInput ? (
                <Text className="shrink-0 font-t3-medium text-2xs text-warning-foreground">
                  {gt("Needs you")}
                </Text>
              ) : null}
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

/** Workflow runs tagged to this thread (`thread:<threadId>`), gated on workflowsEnabled. */
export function ThreadWorkflowsRow(props: {
  readonly environmentId: EnvironmentId;
  readonly threadId: ThreadId;
  readonly workflowsEnabled: boolean;
  readonly onOpenRun?: (runId: string) => void;
}) {
  if (!props.workflowsEnabled) return null;
  return (
    <ThreadWorkflowsRowInner
      environmentId={props.environmentId}
      threadId={props.threadId}
      {...(props.onOpenRun ? { onOpenRun: props.onOpenRun } : {})}
    />
  );
}
