<a id="outside-agents"></a>

# 外部 agent

非 T3 Code 启动的 agent 可以通过环境的 MCP server 与之协作。它们可以读取项目和 Thread、启动 Thread 并向其发送消息，以及查看可用的 Provider 和模型。这涵盖你自己的终端中的 Claude Code 或 Codex、ChatGPT，以及支持 MCP 的机器人。每个 agent 登录一次，由你决定它允许做什么。

<a id="add-t3-code-to-an-assistant-app"></a>

## 将 T3 Code 添加到助手应用

打开命令面板（`Cmd/Ctrl+K`）并选择 **Use T3 Code in another app (MCP)**，或使用 **Settings → Sharing & access** 中的按钮。选择应用并按照针对该应用的步骤操作。像 Poke 和 Claude 这样的助手运行在云端，因此向导首先要求你登录 T3 Connect 并为该环境启用它。要通过同一个连接访问你的其他机器，请在 Labs 中开启 **Linked environments** 并[链接它们](./remote-access.zh-CN.md#link-another-environment)。

当应用打开登录页面时，选择它允许做什么，并用你的 T3 Connect 账户批准。在较旧的环境上，向导会要求选择级别，并给出一个验证码让你粘贴。验证码只能使用一次，有效期 5 分钟，且只批准所选的级别。

对于未列出的应用，选择 **Something else…**，在该应用中添加一个带 OAuth 的远程 MCP server，然后粘贴 URL。要求使用自身 client ID 的应用无法连接。

<a id="get-the-mcp-url"></a>

## 获取 MCP URL

在 **Settings → Environments** 中，打开已保存环境的菜单并选择 **Copy MCP URL**。该 URL 是环境地址后跟 `/mcp`，例如：

```text
https://<environment-address>/mcp
```

当 T3 Connect 为该环境提供服务时，复制的 URL 是其 T3 Connect 地址，agent 可以从任何地方访问。否则它使用本设备当前连接的路由，因此同一设备上的 agent 可以访问它。

- **你自己计算机上的 agent** 可以使用主机上的 `localhost`、T3 Connect，或任何 `https` 地址，例如 [Tailscale HTTPS](./remote-access.zh-CN.md#tailscale-https)。登录时会将 agent 的凭据发送到环境，agent 只通过 `https` 或向 `localhost` 这样做。普通的 `http` 局域网或 Tailscale 地址（如 `http://100.x.y.z:3773`）能让 agent 找到环境，但无法完成登录。
- **托管 agent**（如 ChatGPT 或运行在云端的机器人）必须能从互联网访问环境。请使用 T3 Connect 地址。Tailscale 地址只能从你自己的 tailnet 中访问。

<a id="approve-a-sign-in"></a>

## 批准登录

agent 首次连接时会打开登录页面。当 agent 通过 T3 Connect 访问环境时，该页面会在 T3 Code 网页应用上打开：使用该环境所链接的 T3 Connect 账户登录并在那里批准，无需验证码。否则页面会在环境上打开。两个页面都会标明 agent 的名称及其访问权限指向何处：

- 对于你计算机上的 agent，批准后会跳转回打开页面的计算机上的 `localhost` 地址。
- 对于托管 agent，批准会跳转到相应服务，例如 `chatgpt.com`。任何运行该服务的人都会获得该访问权限。

只批准你刚刚发起的登录。在环境自身的页面上，输入来自 **Use T3 Code in another app (MCP)**、**Settings → Sharing & access** 或主机上的 `t3 auth pairing create` 的验证码。已在该环境上登录且具有管理访问权限的浏览器无需验证码即可批准。在网页应用上，**Use a sign-in code instead** 会打开环境自身的页面。

来自 **Use T3 Code in another app (MCP)** 的验证码已经带有你在此选择的级别。使用其他验证码时，请在此选择 agent 可以做什么：默认选中 **Auto**，或你所在组织策略允许的最接近的较低模式。无验证码批准时从 **Read only** 开始：

- **Read only** 允许 agent 读取项目和 Thread，查看可用的 Provider 和模型。它不能更改任何内容。
- **Supervised** 到 **Full access** 还允许它在所有项目中启动 Thread、向 Thread 发送消息并停止 Thread。它启动或 steer 的 Thread 不能以高于所选模式的权限运行。[Workflow runs](workflows.zh-CN.md) 自行选择模式，因此只有 **Full access**（或你所在组织策略允许的最高模式）才能启动、回答、恢复或取消它们，更改 workflow 存储的内容，或读取 webhook 路径。较低的模式仍然可以读取 run。

<a id="what-outside-agents-can-call"></a>

## 外部 agent 可以调用什么

有些工具只对运行在 T3 Thread 内部的 agent 有效，因为它们以该 Thread 的身份执行：Subagent、secret 请求、渲染的 HTML、浏览器预览、设备以及 Worktree 交接。它们仍然会出现在外部 agent 的工具列表中，但调用时会返回错误，说明需要运行在 T3 Code 内部的 agent。

- 要交接工作，请用 `t3_thread_launch` 启动 Thread，然后用 `t3_thread_wait` 或 `t3_thread_read` 跟进，而不是 `create_threads` 或 `delegate_task`。
- 默认使用调用方自身项目或 Thread 的工具需要显式的 `projectId` 或 `threadId`。
- 要列出跨项目的 Thread，请使用 `allProjects: true` 调用 `t3_thread_list`，或使用 `t3_thread_search`。

<a id="claude-code"></a>

## Claude Code

```sh
claude mcp add --transport http t3 https://<environment-address>/mcp
claude mcp login t3
```

`claude mcp login` 会在你的浏览器中打开登录页面。在没有浏览器的机器上，添加 `--no-browser`，在其他地方打开打印出的 URL，并在询问时粘贴最终 URL。批准后，`claude mcp list` 会显示 `t3` 已连接。

<a id="codex"></a>

## Codex

```sh
codex mcp add t3 --url https://<environment-address>/mcp
codex mcp login t3
```

`codex mcp login --no-browser` 会打印登录 URL 而不是打开它。批准后，`codex mcp list` 会显示 `t3` 及 OAuth。

<a id="chatgpt"></a>

## ChatGPT

在 ChatGPT 的应用设置中将该环境添加为自定义 MCP 应用：

1. 创建一个新应用或插件，使用自定义 MCP server。
2. 将 server URL 设置为 `https://<environment-address>/mcp`，使用 T3 Connect 地址。
3. 选择 **OAuth** 作为认证方式。ChatGPT 会自动发现其余设置；你不需要 client ID 或 secret。
4. 创建应用，然后批准打开的登录页面。

<a id="other-agents-and-bots"></a>

## 其他 agent 和机器人

任何支持通过 HTTP 使用 OAuth 连接远程 MCP server 的 agent 都可以连接。给它 MCP URL 并选择 OAuth，agent 会自行找到登录设置。不支持 OAuth 的 agent 无法连接。

支持 MCP Events（`io.modelcontextprotocol/events`）的机器人无需反复读取 Thread 就能知道何时发生了事情：一轮结束、agent 等待人工、访客提问、被关注的 Pull Request 唤醒其 Thread。[Workflow runs](workflows.zh-CN.md) 也是事件：run 启动、暂停、恢复或结束，或等待人工。机器人可以轮询、流式接收或通过 webhook 接收每种事件类型，并可限定到项目和 Thread，或限定到 workflow 和 run；由另一个 run 启动的 run 不会被包含，除非明确要求，Subagent Thread 也是如此，而将 Thread 事件限定到某个 run 会筛选出其 agent 步骤。环境会在内存中保留最近 1,000 个里程碑，因此长时间离线或在重启后重新连接的机器人会被告知可能有些缺失，应重新读取它关心的内容。Webhook 只发往公开的 `https` 地址，订阅最多有效一小时，之后机器人必须续订，将机器人退出登录会结束其订阅。要在你自己机器或网络上使用接收端测试，请启动环境时设置 `T3CODE_MCP_WEBHOOK_ALLOWED_HOSTS` 为其主机名，例如 `localhost,127.0.0.1`；这些主机也可以使用普通的 `http`。

<a id="scripts-on-the-host"></a>

## 主机上的脚本

在运行环境的机器上，`t3 thread` 使用相同的工具而无需登录：

```sh
id=$(t3 thread start . "Find why the tests are slow")
t3 thread send "$id" "Now fix it" --wait
t3 thread show "$id"
t3 thread list
```

`.` 表示包含当前文件夹的项目，或其仓库的 Git Worktree；也可以使用项目 id。新 Thread 使用项目的默认模型和权限模式，除非你传入 `--worktree <base-branch>`，否则在项目文件夹中运行。其标题是消息的第一行，或 `--title`；添加 `--generate-title` 可让标题根据消息生成，就像在应用中启动的 Thread 一样。`send` 从不打断：繁忙的 Thread 会把该消息作为下一轮。传入 `-` 作为消息可从 stdin 读取。

要选择模型，请传入 `--provider <instance-id> --model <slug>`。对每个模型选项添加 `--option id=value`。对于推理 effort，Codex 使用 `--option reasoningEffort=high`，Claude 使用 `--option effort=high`。选项 id 和允许值取决于 Provider 和模型；请使用 `orchestrator_capabilities` 报告的值。`true` 和 `false` 用于设置开/关选项。

`--wait` 会打印 agent 的回复。当运行失败或停止时退出码为 1，当 agent 等待你在应用中给出的答案时退出码为 2。添加 `--json` 可获得始终包含 Thread id 的结果。

<a id="remove-an-agent"></a>

## 移除 agent

已批准的 agent 会像其他客户端一样显示在 **Settings → Sharing & access** 下。在那里撤销可立即切断其访问权限。登录有效期为 30 天；之后 agent 会要求你重新批准。
