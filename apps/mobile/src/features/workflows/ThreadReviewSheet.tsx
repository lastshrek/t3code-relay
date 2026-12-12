import { errorDisplayMessage } from "@t3tools/client-runtime/errors";
import { squashAtomCommandFailure } from "@t3tools/client-runtime/state/runtime";
import { allWorkflowRunNodes, groupWorkflowRuns } from "@t3tools/client-runtime/workflows";
import type {
  EnvironmentId,
  ModelSelection,
  ProjectId,
  ServerConfig,
  ServerProvider,
  ThreadId,
} from "@t3tools/contracts";
import { formatModelSlugName } from "@t3tools/shared/model";
import {
  resolvePhaseModelSelection,
  resolveThreadModelProfile,
} from "@t3tools/shared/modelProfiles";
import { AsyncResult } from "effect/reactivity";
import { useGT, useMessages } from "gt-react-native";
import { useMemo, useState } from "react";
import { Modal, Pressable, View } from "react-native";

import { AppBar } from "../../components/ui/AppBar";
import { SymbolView } from "../../components/ui/AppSymbol";
import { AppText as Text } from "../../components/ui/AppText";
import { Button } from "../../components/ui/Button";
import * as Dialog from "../../components/ui/Dialog";
import { EmptyState } from "../../components/ui/EmptyState";
import { Menu } from "../../components/ui/Menu";
import { uuidv4 } from "../../lib/uuid";
import { useEnvironmentQuery } from "../../state/query";
import { serverEnvironment } from "../../state/server";
import { useAtomCommand } from "../../state/use-atom-command";
import { WorkflowRunBody } from "./WorkflowRunRouteScreen";

const MODEL_SEPARATOR = "::";

function parseModelActionId(id: string): ModelSelection | null {
  const split = id.indexOf(MODEL_SEPARATOR);
  if (split <= 0) return null;
  return {
    instanceId: id.slice(0, split) as ModelSelection["instanceId"],
    model: id.slice(split + MODEL_SEPARATOR.length),
  };
}

function buildProviderMenuActions(
  providers: ReadonlyArray<ServerProvider>,
  selected: ModelSelection | null,
) {
  return providers
    .filter((provider) => provider.models.length > 0)
    .map((provider) => ({
      id: `provider:${provider.instanceId}`,
      title: provider.displayName ?? provider.driver,
      subactions: provider.models.map((model) => {
        const isSelected =
          selected?.instanceId === provider.instanceId && selected?.model === model.slug;
        return {
          id: `${provider.instanceId}${MODEL_SEPARATOR}${model.slug}`,
          title: model.name,
          state: isSelected ? ("on" as const) : ("off" as const),
        };
      }),
    }));
}

function ModelPickerChip(props: {
  readonly label: string;
  readonly selection: ModelSelection | null;
  readonly providers: ReadonlyArray<ServerProvider>;
  readonly onSelect: (next: ModelSelection) => void;
}) {
  const gt = useGT();
  const actions = useMemo(
    () => buildProviderMenuActions(props.providers, props.selection),
    [props.providers, props.selection],
  );
  const displayName = props.selection
    ? formatModelSlugName(props.selection.model)
    : gt("Select model");

  return (
    <Menu
      accessibilityLabel={`${props.label}: ${displayName}`}
      actions={actions}
      onPressAction={({ nativeEvent }) => {
        const parsed = parseModelActionId(nativeEvent.event);
        if (parsed) props.onSelect(parsed);
      }}
    >
      <Pressable
        accessibilityRole="button"
        className="flex-row items-center gap-1 rounded-full bg-subtle px-2.5 py-1.5"
      >
        <Text className="text-2xs text-foreground-muted">{props.label}</Text>
        <Text className="max-w-32 font-t3-medium text-xs text-foreground" numberOfLines={1}>
          {displayName}
        </Text>
        <SymbolView name="chevron.down" size={10} tintColorClassName="accent-foreground-muted" />
      </Pressable>
    </Menu>
  );
}

export function ThreadReviewSheet(props: {
  readonly visible: boolean;
  readonly environmentId: EnvironmentId;
  readonly runId: string | null;
  readonly threadId: ThreadId;
  readonly threadTitle: string | null;
  readonly projectId: ProjectId | null;
  readonly cwd: string | null;
  readonly modelProfileId: string | null | undefined;
  readonly fallbackModelSelection: ModelSelection | null;
  readonly serverConfig: ServerConfig | null;
  readonly onSelectRun: (runId: string) => void;
  readonly onClose: () => void;
}) {
  const gt = useGT();
  const m = useMessages();
  const live = useEnvironmentQuery(
    props.visible
      ? serverEnvironment.workflowsLive({ environmentId: props.environmentId, input: {} })
      : null,
  );
  const startWorkflow = useAtomCommand(serverEnvironment.startWorkflow, { reportFailure: false });
  const [openedAtMs] = useState(() => Date.now());
  const [thinkOverride, setThinkOverride] = useState<ModelSelection | null>(null);
  const [executeOverride, setExecuteOverride] = useState<ModelSelection | null>(null);
  const [restarting, setRestarting] = useState(false);

  const settings = props.serverConfig?.settings;
  const providers = props.serverConfig?.providers ?? [];
  const profile = resolveThreadModelProfile(settings, props.modelProfileId);

  const defaultThink = useMemo(() => {
    if (!profile) return props.fallbackModelSelection;
    return (
      resolvePhaseModelSelection({
        profile,
        phase: "think",
        providers,
        now: openedAtMs,
        settings,
        projectId: props.projectId,
      }).selection ??
      profile.thinkModels[0] ??
      props.fallbackModelSelection
    );
  }, [profile, providers, openedAtMs, settings, props.projectId, props.fallbackModelSelection]);

  const defaultExecute = useMemo(() => {
    if (!profile) return props.fallbackModelSelection;
    return (
      resolvePhaseModelSelection({
        profile,
        phase: "execute",
        providers,
        now: openedAtMs,
        settings,
        projectId: props.projectId,
      }).selection ??
      profile.executeModels[0] ??
      props.fallbackModelSelection
    );
  }, [profile, providers, openedAtMs, settings, props.projectId, props.fallbackModelSelection]);

  const thinkModel = thinkOverride ?? defaultThink;
  const executeModel = executeOverride ?? defaultExecute;

  const snapshot = live.data;
  const groups =
    snapshot === null
      ? null
      : groupWorkflowRuns(snapshot.workflows, snapshot.runs, snapshot.questions);
  const node =
    groups === null || props.runId === null
      ? undefined
      : allWorkflowRunNodes(groups).find((candidate) => candidate.run.runId === props.runId);

  const handleRerun = async () => {
    if (restarting) return;
    if (props.cwd === null || !thinkModel || !executeModel) {
      Dialog.alert(
        gt("Review not started"),
        gt("A project folder and a configured model are required."),
      );
      return;
    }
    setRestarting(true);
    const modelInput = (selection: ModelSelection) => ({
      instanceId: selection.instanceId,
      model: selection.model,
      ...(selection.options ? { options: selection.options } : {}),
    });
    const result = await startWorkflow({
      environmentId: props.environmentId,
      input: {
        workflow: "review",
        input: {
          task: props.threadTitle
            ? `Review the current changes in ${props.threadTitle}`
            : "Review the current changes",
          project: props.cwd,
          threadId: props.threadId,
          thinkModel: modelInput(thinkModel),
          executeModel: modelInput(executeModel),
        },
        idempotencyKey: uuidv4(),
      },
    });
    setRestarting(false);
    if (AsyncResult.isFailure(result)) {
      const error = squashAtomCommandFailure(result);
      Dialog.alert(
        gt("Review not started"),
        errorDisplayMessage(error, m) ?? (error instanceof Error ? error.message : String(error)),
      );
      return;
    }
    props.onSelectRun(result.value.runId);
  };

  const modelSwitcherBar = (
    <View className="gap-2 rounded-xl border border-border bg-surface p-2.5">
      <View className="flex-row flex-wrap items-center gap-1.5">
        <ModelPickerChip
          label={gt("Review")}
          selection={thinkModel}
          providers={providers}
          onSelect={setThinkOverride}
        />
        <ModelPickerChip
          label={gt("Fix")}
          selection={executeModel}
          providers={providers}
          onSelect={setExecuteOverride}
        />
      </View>
      <View className="flex-row items-center justify-end">
        <Button
          size="compact"
          tone="secondary"
          label={gt("Re-review")}
          loading={restarting}
          disabled={restarting || props.cwd === null || !thinkModel || !executeModel}
          onPress={() => void handleRerun()}
        />
      </View>
    </View>
  );

  return (
    <Modal
      visible={props.visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={props.onClose}
    >
      <View className="flex-1 bg-screen">
        <AppBar title={node?.run.workflow ?? gt("Review")} onBack={props.onClose} />
        {snapshot === null ? (
          <EmptyState
            variant="plain"
            title={live.error === null ? gt("Loading the run…") : gt("Could not load the run")}
            detail={live.error ?? gt("One moment.")}
          />
        ) : node === undefined ? (
          <EmptyState
            variant="plain"
            title={gt("This run is not in the list")}
            detail={gt("It may be older than the runs this server still lists.")}
          />
        ) : (
          <WorkflowRunBody
            key={node.run.runId}
            environmentId={props.environmentId}
            node={node}
            onBeforeNavigate={props.onClose}
            headerExtra={modelSwitcherBar}
          />
        )}
      </View>
    </Modal>
  );
}
