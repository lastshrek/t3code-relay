<a id="cursor"></a>

# Cursor

Cursor V2 通过官方的 [`@cursor/sdk`](https://cursor.com/docs/api/sdk/typescript) TypeScript 包运行。V2 执行不使用 Cursor 的 ACP 传输。

<a id="prerequisites"></a>

## 前置条件

- Node.js 22.13 或更高版本。仓库支持的 Node 版本满足此要求。
- 在 **Settings > Providers > Cursor** 中使用 Cursor 登录，或在 `CURSOR_API_KEY` 中提供 Cursor API key。
- 用于浏览器登录或 `CURSOR_API_KEY` 的账户需拥有付费 Cursor 套餐。
- Cursor SDK 接受的模型。`auto` 会作为 SDK 的 `default` 模型选择发送给它。

该 adapter 目前使用 SDK 的 local-agent runtime，因此运行会在选定的 T3 Code workspace 中执行。Cursor cloud agents 需要仓库和云环境配置，而 T3 Code 尚未开放这些配置。

T3 Code 中没有配置自定义的 Cursor MCP servers 和插件。当 agent 打开时，它们会从环境机器的 Cursor 配置加载：项目 `.cursor/mcp.json`、用户 `~/.cursor/mcp.json`，以及 `~/.cursor/plugins` 下已安装的插件。项目自身的 Cursor 配置（包括其 `.cursor/mcp.json`）仅在 **Full access** 下加载；在其他[权限模式](./permission-modes.zh-CN.md)下，checkout 无法启动 MCP servers。插件工具可能无需登录即可出现；OAuth MCP servers 仍需要凭据。运行 `agent mcp login <server>`，并将 cwd 设置为 T3 项目根目录（token 会落在 `~/.cursor/projects/<folder-slug>/mcp-auth.json`）。Cursor desktop 的 Connections 授权不会写入该文件，而本地 SDK 自身无法完成交互式 MCP OAuth——授权尝试会失败，并报出类似 "MCP authentication is not supported in local SDK runs" 或授权服务器不支持动态客户端注册的消息。添加或更改 skills、插件或 MCP servers 之后，或成功进行 CLI 登录之后，请使用 **Restart agent session**。

<a id="sign-in"></a>

## 登录

选择 **Sign in**，然后打开登录页面并在浏览器中完成。登录完成后 T3 Code 会自动更新。连接到远程环境时同样适用。在移动设备上，对已配置好的 Cursor 实例使用 **Settings > Providers**。

每个 provider 实例在运行它的环境上保留自己的登录状态。你的 Cursor editor 和 CLI 登录是分开的。已配置的 `CURSOR_API_KEY` 会覆盖浏览器登录；移除该覆盖即可使用浏览器流程。

在同一设置区域使用 **Change account** 或 **Sign out**。两者都会停止该实例正在运行的 threads 并保留其历史记录。Sign out 会忘记保存的凭据；要在生成的 key 过期前撤销它，请将其从 Cursor dashboard 的 API keys 中移除。

<a id="v2-capability-mapping"></a>

## V2 能力映射

该 adapter 支持：

- 创建和恢复本地 Cursor agent threads；
- 在 turn 之间更改模型及模型参数；
- assistant 文本、reasoning、工具活动、计划（plans）和 todo 的流式输出；
- thread 级的 T3 Code MCP 工具，以及来自磁盘的环境 Cursor MCP/插件；
- 图片附件；
- 中断、排队的 app 消息和 turn 内转向（steering）；
- 通过 `Agent.messages.list()` 获取 provider 对话快照；
- Cursor `task` 子 agent，投影为只读的子 app threads，包含其工具活动和最终结果。

公共 SDK 目前不暴露原生 agent fork 或交互式批准回调。纯文本的 steer 无需重启即可到达当前运行。当 Cursor 无法传递该 steer 时，同一条消息会排队到本次运行结束后的下一个 turn。如果你按下 Stop，该后续消息会一直保留，直到你恢复队列。带有附件的 steer 以及必须立即生效的 provider 或 runtime 更改会中断并重启运行。
同 provider 的 Cursor fork 使用 orchestrator 的可移植完整 thread 上下文交接到一个全新的 Cursor agent。**Edit from here** 和 checkpoint 回退会将同一个 Cursor agent 回退到所选消息之前，就像 `cursor-agent` 的 `/rewind` 一样，因此它保留完全一致的早期历史。回退到 thread 的第一条消息则会启动一个新的 Cursor agent。
SDK 有进程内自定义回调工具，但 V2 adapter 有意改用经过认证的 thread 级 MCP server。

可移植交接会摘要符合条件的 timeline 项，并可能省略长消息的末尾。在将 fork 用于必须完整保留精确指令的工作之前，请阅读[可移植交接中的上下文](./portable-handoffs.zh-CN.md)。

Cursor task 事件包含 `agentId`，但本地 SDK 不会将该标识符注册为可恢复的 agent：`Agent.resume()` 返回 `AgentNotFoundError`。因此 adapter 不会将 provider thread 附加到原生 task 投影，也不会公布子 agent thread ID。投影出的子 thread 是只读的：请从父 thread 发送消息。

Runtime 模式映射到本地 SDK 暴露的控制项：full access 会禁用其沙箱，而受限模式通常会启用沙箱。在 Windows 上，当 Cursor Auto-review 开启时，Auto 和 Supervised 在没有文件系统隔离的情况下运行，因为 SDK 在该平台不支持文件系统沙箱。未开启 Auto-review 的受限模式（包括默认的 Auto-accept edits 模式）仍会请求沙箱，且在 Windows 上无法启动。显式的沙箱策略始终优先，包括 Windows SDK 拒绝的限制性策略。显式的批准策略覆盖控制 Auto-review，后者不会呈现为交互式 T3 Code 批准流程。

现有的 Cursor binary 路径和 API endpoint 设置属于 CLI/ACP 集成。Cursor V2 执行不会启动该 binary，SDK 也不暴露 API endpoint 覆盖。

<a id="replay-and-live-testing"></a>

## Replay 与实时测试

Cursor replay fixtures 保留了 SDK 边界：agent 打开/恢复、发送、有序的 `onDelta` 更新、终止结果、取消、消息快照和关闭。真实的 V2 adapter、orchestrator、事件存储、投影和 checkpoint 逻辑仍然会在测试中运行。

使用以下命令针对真实 SDK 录制 fixture：

```bash
pnpm --filter t3 record:cursor-replay --scenario simple
```

使用 `--out <path>` 可录制临时探针而不替换已签入的 fixture。提供无效 scenario 时，录制器会列出支持的 scenarios。
