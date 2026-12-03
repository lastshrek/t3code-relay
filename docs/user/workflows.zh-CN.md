<a id="workflows"></a>

# Workflows

Workflow 是一个 TypeScript 脚本，把 agents、普通代码、调度、webhooks、issue 和 pull request 事件，以及向你提出的问题串联成一次持久运行，即使服务器重启也能继续。每一步的结果在成功时都会保存，因此重启会从运行中断处继续，失败也不会丢失之前的工作。Workflows 是一项早期功能：从 `t3` CLI 或触发器启动运行，并在 app 中跟踪它们。

对于定时器或 webhook 上的单个 prompt，使用定时任务。当工作有阶段时（例如分类、修复、你的批准和发布），使用 workflow。

<a id="turn-on-workflows"></a>

## 开启 workflows

Workflows 是 Labs 功能，默认关闭。为运行它们的服务器开启 **Settings → Labs → Workflows**。在没有桌面的服务器上，在其 T3 home（默认 `~/.t3`）的 `userdata/settings.json` 中设置 `"workflowsEnabled": true`。关闭时，workflows 文件夹中的任何内容都不会运行，`t3 workflow` 会说明如何开启；运行记录会保留，并在再次开启后继续。

<a id="create-a-workflow"></a>

## 创建 workflow

Workflow 文件位于 `~/.t3/workflows/`（或 `T3CODE_WORKFLOWS` 指向的位置——可以是文件夹或单个文件）。服务器会监视该文件夹并重新加载更改，无需重启。

- **让 agent 来做（推荐）：** 将 [`t3-workflows` skill](https://github.com/pingdotgg/t3code/blob/main/skills/t3-workflows/SKILL.md) 复制到你的 agent 的 skills 文件夹（例如 `~/.claude/skills/` 或 `~/.agents/skills/`），然后描述你想要的内容。
- **直接编辑：** 编辑 `~/.t3/workflows/` 中的文件，或使用 Workflows 页面上的 **Definitions**（在 app 中保存和删除需要终端访问权限）。在尚未运行任何内容之前，通过命令面板中的 **Open workflows** 打开该页面。

一个保存为 `~/.t3/workflows/release.ts` 的小型 workflow：

```ts
const { workflow, step, ask, stop, title } = T3;

export default workflow(
  "release",
  { version: 1, payload: Schema.Struct({ name: Schema.String }) },
  Effect.fn(function* (payload) {
    yield* title(`Release ${payload.name}`);
    const notes = yield* step("notes", { returns: Schema.String }, Effect.succeed("3 fixes"));
    const answer = yield* ask("ship", {
      title: `Ship ${payload.name}? ${notes}`,
      choices: ["Ship", "Hold"],
    });
    if (Option.isNone(answer) || answer.value.choice !== "Ship") return yield* stop("held back");
    return { shipped: payload.name };
  }),
);
```

用 `t3 workflow start release --input '{"name":"v1.4"}' --key v1.4` 启动它，然后在 app 中回答它的问题。`T3`、`Effect`、`Schema` 和 `Option` 由环境提供；workflow 文件不需要从 T3 或 Effect 导入任何内容。文件名只能包含字母、数字、`-`、`_` 和 `.`；其他名称会被跳过并给出警告。

保存时会检查文件能否加载、workflow 名称和版本是否重复，以及是否移除仍有未完成运行的版本。未通过这些检查的文件会保留其上一个可用版本，Workflows 页面（以及服务器日志）会显示原因；其他文件不受影响。因未完成运行而被搁置的更改会在这些运行结束或取消后自动生效。workflow 内部的错误会在运行遇到它们时显现并暂停。要在运行未完成时更改步骤，请以更高的 `version` 添加新主体，并保留旧主体直到那些运行结束。

以点开头的文件和子文件夹会被忽略。将共享辅助代码放在子文件夹中，并在编辑被导入的文件后重启服务器。

<a id="start-and-steer"></a>

## 启动与 steer

```sh
t3 workflow start <name> --input '<json>' --key <key>
t3 workflow list [--status paused] [--tag <tag>]
t3 workflow show <run>
t3 workflow resume <run>
t3 workflow cancel <run> [--reason '<why>']
t3 workflow questions [--kind <kind>]
t3 workflow signal '{"choice":"yes"}' --run <run> --wait <name>
t3 workflow signal '<json>' --workflow <name> --channel <channel>
t3 workflow hooks
t3 workflow store list
t3 workflow store set <key> '<json>'
```

每次启动都需要 `--key`：使用相同 key 启动两次会返回同一个运行——即使在版本升级后也是如此——因此重试不会重复工作。使用 `signal` 配合 `--run` 和 `--wait` 来回答问题或唤醒运行，或配合 `--workflow` 和 `--channel` 来唤醒任何正在该 channel 上等待的运行。对于已不再开放的问题发送 signal 会被保留给之后的等待，而不是被拒绝，因此请先检查 `t3 workflow questions`。使用 `store` 读取或更改运行之间保留的状态。

<a id="kinds-of-question-and-tags"></a>

## 问题类型与标签

一个 workflow 如果提出不止一种问题，可以命名这些类型，以便你一次只回答一种。在 workflow 的选项中列出类型及要显示的标签，并为每个 `ask` 指定其 `kind`：

```ts
const { workflow, ask, tags, Issue } = T3;

workflow(
  "triage",
  {
    version: 1,
    payload: Issue,
    asks: { feature: "Feature wanted?", intended: "Bug or intended?" },
  },
  Effect.fn(function* (issue) {
    yield* tags(["backlog"]);
    yield* ask("wanted", {
      kind: "feature",
      title: `Build ${issue.title}?`,
      choices: ["Yes", "No"],
    });
  }),
);
```

在 **Needs you** 下，选择器会显示每种类型及其未解决的问题数量，其余的显示在 **Other** 下；你的选择会记在该设备上。某个问题的类型不在 workflow 自身的 `asks` 中时，它会像其他问题一样被提出并显示在 **Other** 下，未指定类型的问题也是如此。`t3 workflow questions --kind feature` 从 CLI 列出恰好以该类型提出的问题。

`tags([...])` 为运行打标签，以便 `t3 workflow list --tag backlog` 筛选，无论它是否在等待任何人。

<a id="triggers"></a>

## 触发器

- **调度：** `every` 按间隔运行，在 workflow 加载后一个间隔开始；`daily` 在每天本地某个时间运行（服务器宕机期间错过超过 10 分钟的时间会被跳过）。
- **Webhooks：** `t3 workflow hooks` 会打印每个 hook 的路径；在前面加上你的服务器地址。路径包含 hook 的密钥，因此只与发送方共享。发送方重复相同投递头（如 GitHub 的 `X-GitHub-Delivery`）的重试不会启动第二次运行，超过 1 MiB 的请求体会被拒绝。一个 hook 每分钟最多启动 60 次运行；超出的请求会收到 `429`，可以在一分钟后重新发送。阻止 webhook 任务的组织策略也会阻止 workflow webhooks。
- **Issues 和 pull requests：** workflows 可以在新 issue 或 pull request 上启动，并通过 **Settings → Source control & issues** 读取、评论或更新它们——不需要 webhook。T3 Code 大约每分钟检查一次，只有 workflow 首次加载后创建的条目才会启动运行。

<a id="follow-runs-in-the-app"></a>

## 在 app 中跟踪运行

在 web 或桌面 app 的命令面板中用 **Open workflows** 打开 Workflows 页面；当连接的服务器开启了 workflows 后，该入口会出现。按 **Needs you**、**Running** 或 **All** 筛选（跳过的运行默认隐藏，除非开启显示），从父运行打开子运行，回答问题、恢复暂停的运行或取消活动运行（需要操作 threads 的权限）。某次运行涉及的 issue 和 pull request 会显示为其标题下以及涉及它们的操作步骤上的标签（chips）；点击标签会在运行旁边打开该条目，位于你打开的任何 agent 对话记录旁边的标签页中。

顶层被跳过的运行（例如 workflow 选择忽略的 webhook 投递）不会保留其启动时的 payload。每个 workflow 保留最近 500 个此类运行，并在它们结束后约一小时删除更早的；在 **Settings → Labs → Skipped runs kept** 中更改数量（0 表示不保留），或在 `userdata/settings.json` 中设置 `"workflowSkippedRunsKept"`。做过其他任何操作的运行永远不会被删除。某个被跳过的运行被删除后，使用其 key 启动或携带其投递头重试 webhook 会启动一次新的运行。

<a id="agent-threads"></a>

### Agent threads

每个 `agent` 步骤都在普通 thread 中运行，但不会出现在 thread 列表中（包括 `t3 thread list`）。从该运行打开它即可实时观看、阅读其对话记录或发送后续消息；thread 会链接回该运行。

`agent` 步骤可以启动一个新 thread，带有自己的 `workspace`（如 worktree）、`runtimeMode`、`interactionMode`、`title` 和带类型的 `returns`，或者继续之前步骤的 thread。运行可以通过 `title(text)` 设置其显示名称。`agent` 步骤还可以指向[链接环境](remote-access.zh-CN.md#link-another-environment)上的项目（需要 **Settings → Labs → Linked environments**）；运行本身仍留在启动它的服务器上。

<a id="failures-pause-and-cancel"></a>

### 失败、暂停与取消

普通代码步骤只运行一次，除非它要求重试。当某一步失败时，运行会在此暂停，而不是丢失之前的工作：

- **代码步骤失败**默认在 5、20 和 80 分钟后自动重试，或者在你恢复时立即重试；只有该步骤会再次运行。
- **Agent 失败**——agent 运行了但放弃或超时——会暂停并等待你恢复，而不是自动重试。如果某个 agent 根本无法启动（例如其环境离线），它会像失败的步骤一样自行重试。

取消运行会停止其活动的 agent turns 并取消它调用的子运行。被取消的运行无法恢复。

<a id="limits"></a>

## 限制

- 运行只存在于启动它们的服务器上，并且仅在该服务器运行时推进；对于不能错过的调度或 webhooks，请使用常开的机器。
- 保留较旧的 workflow 版本定义，直到其未完成的运行结束或被取消。
- 在运行于某个 `channel` 上等待之前发送到该 channel 的 signal 默认保留 7 天。
