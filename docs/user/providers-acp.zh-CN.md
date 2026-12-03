<a id="acp-providers"></a>

# ACP providers

T3 Code 可以运行已安装的 ACP 命令，或来自官方 [ACP Registry](https://agentclientprotocol.com/get-started/registry) 的 coding agents。Registry 中的 agents 自带模型、工具和登录方式，而 T3 Code 提供项目、threads、checkpoints 和任务委派。

T3 Code 作为自有 provider 支持的 agents，例如 Codex、Claude、Cursor、Grok、OpenCode、Pi 和 [Antigravity](./providers-antigravity.zh-CN.md)，不会出现在 Registry 列表中。请在 **Settings → Providers** 中启用它们。

T3 Code 优先使用当前的 ACP v2 preview 协议，并在 agent 支持时使用其更丰富的 messages、用量、计划（plans）、配置、压缩（compaction）和 agent-terminal 更新。它还会与尚未迁移的 Registry agents 协商 ACP v1，使它们继续通过同一套通用集成工作。

Claude Agent 对 Registry 和本地 `claude-agent-acp` 命令默认使用 ACP v2 preview。如果遇到 preview 问题，请在 provider 实例的环境覆盖中设置 `CLAUDE_AGENT_ACP_EXPERIMENTAL_V2=0` 以使用 ACP v1。

<a id="add-an-agent"></a>

## 添加 agent

1. 打开 **Settings → Providers**。
2. 选择 **Add provider**，然后 **Show more**。
3. 在 ACP Registry 中搜索该 agent，并在结果上选择 **Add**。
4. 确认名称和实例 ID，然后完成该 agent 的登录步骤。

搜索只显示可在所连接服务器上运行的 agents。Registry agents 是第三方代码；添加前请审查 agent 的源码和许可证。

<a id="add-a-local-command"></a>

## 添加本地命令

在 **Settings → Providers → Add provider** 中选择 **Show more**，再选择 **Local ACP command**。输入所选环境上的可执行文件名或路径，每行添加一个字面参数，并选择显示名称。对于 DeepSeek Harness，使用 `dsh` 并添加参数 `--profile` 和 `acp`。

本地命令不需要 Registry 条目或下载。环境覆盖会应用于该命令；凭据和 skills 仍由已安装的 agent 或其包装器管理。模型和 reasoning 选项来自 ACP，包括包含 JSON 的模型 ID。T3 Code 会直接启动该可执行文件，不展开 shell 表达式。

<a id="where-agents-run"></a>

## agents 运行在哪里

Registry agents 始终运行在托管你的 T3 Code 服务器的机器上。无论你通过 `app.t3.codes`、T3 Connect 还是 relay 连接，都是如此。

Agents 安装在 T3 home 内的 `tools/<agent-id>/<version>/` 下。当 Registry 条目提供 SHA-256 时，T3 Code 会校验它；没有校验和的条目仍享有 Registry 的 HTTPS 分发保障。Registry 的 `npx` 和 `uvx` 包使用 T3 自有的 npm 前缀和 Python 工具目录，版本严格采用 Registry 发布的版本。其命令可在新的服务器终端中使用，以便登录和直接使用。移除某 agent 的最后一个 provider 实例会移除 T3 管理的二进制文件，但保留包安装。要使用现有的本地二进制文件，请显式设置 **Executable override**。

T3 Code 会在后台检查 Registry 是否有新版本，并在下次 provider 检查时为 T3 管理的 agents 安装它们；当某个 agent 正在启动 session 时会跳过该检查。在 Settings 中刷新 providers 会立即检查 Registry。

<a id="signing-in"></a>

## 登录

在 web 或桌面端的 **Settings → Providers** 中打开该 agent 的账户区域。选择 **Sign in**，如果该 agent 提供多种方式，请选择其中一种。对于已安装并配置好的 provider，移动端也提供 **Settings → Providers**。

浏览器登录会显示该 agent 的 URL，并等待你打开或复制它，然后才告知 agent 继续。页面在你的设备上打开，而 agent 运行在环境上。终端方式在该环境上的 app 内终端中运行。在移动端，通过终端响应字段发送回复。T3 Code 会在终端登录后重新连接，并等待 agent 确认登录后才报告成功。你可以取消或重试已过期的尝试。

浏览器和终端登录会把凭据留在 agent 自己的存储中。通过环境变量使用 API key 的 agent 仍会在实例的环境设置中读取这些 key。配置的环境或 agent home 同时适用于登录和聊天。

如果 agent 通告了登出，选择 **Sign out**。更改共享的 agent 登录会停止该环境上同一 agent 各实例正在运行的 threads。Thread 历史和 workspace 文件会保留。ACP 不描述账户隔离，因此添加另一个实例并不能保证使用独立账户；在支持时请使用 agent 自身的配置来隔离账户。

如果某个 agent 无法远程完成其通告的流程，其 CLI 在服务器上仍然可用。例如，Codex 支持 `codex login --device-auth`，Grok Build 支持 `grok login --device-auth`。

<a id="models-and-options"></a>

## 模型与选项

模型选择器列出 agent 报告的模型。如果 agent 未报告任何模型，或隐藏了部分模型，请在实例设置的 **Custom models** 下添加你自己的模型 ID。

agent 提供的其他设置（如 reasoning effort 或批准模式）会出现在 composer 的模型选择器中，位于模型列表旁边，与内置 provider 一样。agent 运行时发生变化的模型和选项会更新选择器，无需等待下一次 provider 探测。

<a id="commands-and-skills"></a>

## 命令与 skills

agent 提供的 slash commands 会在 session 运行期间出现在 `/` 菜单的 **Provider** 下。agent 以 `$` 前缀命名的命令会出现在 T3 Code 的 `$` skill 菜单中。

<a id="native-sessions"></a>

## 原生会话

当 agent 通告支持 ACP session 列表和导入时，展开其 provider 卡片，选择一个项目，然后选 **List sessions**。导入某个会话会创建一个由该原生会话支撑的确定性 T3 thread。再次导入同一个 agent 会话会返回现有 thread，即使由另一个客户端执行导入也是如此。

该 thread 会保留原生会话的标题和最后更新时间值作为 provider 元数据，而不覆盖你在 T3 Code 中设置的标题。报告 ACP 上下文用量的 agent 会驱动 thread 详情中的上下文窗口和累计成本元数据。参见[命令与 skills](./composer.zh-CN.md#commands-and-skills)以在 web 和桌面端显示它。文本资源和链接会渲染为 assistant 输出；T3 Code 尚不能渲染的二进制资源、图片和音频会显示为明确的占位符，而不是消失。

<a id="permissions-and-terminals"></a>

## 权限与终端

Registry agents 会在自己的沙箱和批准规则下自行读取文件、编辑和运行命令。它们以各自的默认模式启动，模型选项菜单中的模式选择器可切换它。agent 受限制的程度取决于该模式及其自身设置，因此在重要时请使用它的沙箱和权限控制。

当 registry agent 请求批准时，T3 Code 会按 thread 的[权限模式](./permission-modes.zh-CN.md)作答：**Supervised** 在对话中显示请求，**Auto-accept edits** 批准编辑并显示其余请求，**Auto** 和 **Full access** 自动批准。文件读取和搜索从不等待批准。

Devin 通过 T3 Code 的终端运行其命令，这些命令遵循 thread 的权限模式。对于其他 agents，T3 Code 会显示 agent 报告的命令、输出和退出状态，但不会运行或停止它们的终端。

Registry agents 可以调度任务并使用 T3 的 MCP 工具。子任务的呈现取决于 agent 暴露的内容：ACP 没有可移植的原生子 agent 谱系契约，因此更丰富的委派视图仍是特定于 agent 的。

<a id="checkpoints"></a>

## Checkpoints

Checkpoint 回退会照常恢复你的文件。ACP agents 无法回退自己的对话，因此回退后的下一个 turn 会启动一个新的 agent session，T3 Code 会将保留的对话发送给它，不包含你回退掉的 turns。

在 **Settings → Threads → Text generation model** 中选择 ACP 模型，可用于生成文本，例如 thread 标题、提交信息和 pull request 描述。分支名称也使用该模型，除非配置了 source-control writer 模型。每个请求都会在项目 checkout 之外打开一个单独的 session。当 agent 支持时，T3 会请求删除 session。是否保留 session 历史由 agent 决定。

<a id="advanced-configuration"></a>

## 高级配置

- **Executable override** 运行现有的本地可执行文件，而不是受管发布版本，同时保留 Registry 声明的参数和环境。
- **Authentication method** 在 agent 通告多种方式时选择特定的一种。
- **Custom models** 添加 agent 未报告的模型 ID。
