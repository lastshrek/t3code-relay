<a id="kiro"></a>

# Kiro

T3 Code 将 [Kiro CLI](https://kiro.dev/docs/cli/) 作为 agent 运行，使用你自己的 Kiro 账号、自定义 agent、steering、hooks 和 MCP 配置。

<a id="set-up-kiro"></a>

## 设置 Kiro

1. 在运行 T3 Code 服务端的机器上安装 Kiro CLI。在 macOS 或 Linux 上，运行 `curl -fsSL https://cli.kiro.dev/install | bash`。在 Windows 11 上，在 PowerShell 中运行 `irm 'https://cli.kiro.dev/install.ps1' | iex`。Kiro 的[安装指南](https://kiro.dev/docs/getting-started/installation/)列出了其他选项。
2. 在终端中运行一次 `kiro-cli login`。Kiro Pro 及更高版本的套餐也可以改为在 Kiro Provider 的环境变量中设置 API key `KIRO_API_KEY`。
3. 打开 **Settings → Providers**，启用 Kiro，并刷新。

如果 `kiro-cli` 不在服务端的 `PATH` 中，请设置它的 **Binary path**。在 macOS 和 Linux 上，安装程序通常把它放在 `~/.local/bin`。T3 Code 启动 Kiro 的 CLI V3 引擎，因此无法运行 V3 的 Kiro CLI 将无法启动。

<a id="models"></a>

## 模型

Kiro 登录后，模型选择器会列出你的 Kiro 账号可用的模型。新 Thread 默认使用你的 Kiro 默认模型 `auto`，由 Kiro 选择，除非你的账号或组织设置了其他模型。你的账号无法使用的模型会以错误结束当前回合，而不会改用其他模型运行。

支持调节推理强度的模型（例如近期的 Claude Opus 和 Sonnet 模型以及 GPT-5.6）会显示 **Reasoning** 设置，其中只列出 Kiro 为该模型提供的级别。你的默认模型和没有强度控制的模型按 Kiro 自身的设置运行。

<a id="agents"></a>

## Agent

模型旁边的 **Agent** 设置决定 Thread 以哪个 [Kiro agent](https://kiro.dev/docs/custom-agents/) 运行：Kiro 内置的 agent（如 Spec 和 Plan），以及你在 `~/.kiro/agents` 中的自定义 agent。项目 `.kiro/agents` 中的 agent 尚未列出。添加或删除 agent 后请刷新 Kiro Provider。

即使 agent 设置了自己的 `model`，Thread 的模型仍然生效。被删除的 agent 会让 Thread 回到 Kiro 当前的 agent。

<a id="permission-modes"></a>

## 权限模式

Kiro 在执行写入和命令等工具调用前会询问，T3 Code 根据权限模式来应答：

- **Supervised** 把这些请求转给你。Kiro 的 Autopilot 关闭，因此 Kiro 还会在回合结束前要求你审阅该回合的文件改动。
- **Full access** 不经询问直接批准。Autopilot 保持开启，因此没有审阅步骤。

Kiro 不提供 **Auto** 或 **Auto-accept edits**。批准只会提供 Kiro 给出的选项。Kiro 的 **Always allow** 会为整个工作区保存规则，因此只有当 Kiro 没有提供一次性选项时，T3 Code 才会显示它。

<a id="steering-forks-and-compaction"></a>

## Steering、Fork 与压缩

- 你在 Kiro 工作时发送的消息会加入正在进行的回合。Kiro 在当前步骤或工具调用完成后读取它。带图片的消息会结束当前回合，并带着图片开始新回合。
- 从某条消息 Fork Thread 时，Fork 会获得 Kiro 自身截至该消息的对话副本。
- `/compact` 使用 Kiro 自身的压缩功能。当对话填满上下文时，Kiro 也会自行压缩。
