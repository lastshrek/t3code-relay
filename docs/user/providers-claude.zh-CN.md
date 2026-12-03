<a id="claude"></a>

# Claude

T3 Code 使用 Claude Code 的登录和配置。先从默认 Provider 开始，一个账户即可；[Provider 设置](./install.zh-CN.md#providers)介绍了安装和共享的 Provider 设置。

<a id="separate-accounts-or-configurations"></a>

## 独立的账户或配置

每个账户使用独立的 Claude 配置目录。这同样适用于需要不同 Claude 设置或 router 连接的命名预设。

将现有账户保留在默认目录中。在环境的机器上创建第二个登录：

```bash
mkdir -p ~/.claude_personal
CLAUDE_CONFIG_DIR=~/.claude_personal claude auth login
```

在 **Settings > Providers** 中添加另一个 Claude 实例：

| 实例            | Binary path | CLAUDE_CONFIG_DIR 路径 |
| --------------- | ----------- | ---------------------- |
| Claude Work     | `claude`    | 留空                   |
| Claude Personal | `claude`    | `~/.claude_personal`   |

在移动端，点按 **Settings > Providers** 中的 **Add Claude account**，输入名称和配置文件夹。登录本身仍在环境的机器上进行。

配置目录设置为空时使用 Claude Code 的常规配置。自定义设置会改变 `CLAUDE_CONFIG_DIR`，而 `HOME` 和系统 keychain 位置保持不变。登录命令也使用同一个变量。改为设置 `HOME` 可能会把凭据放到该 Provider 找不到的地方。

登录后检查 Provider 设置中报告的账户。现有 Thread 只能在具有相同配置目录的 Claude 实例之间切换。不同账户目录彼此隔离，包括其本地对话状态。Claude 没有 Codex 的 shared-home 和 shadow-home 机制。

对于仅在 API key 或 endpoint 上不同的预设，请使用该实例的 **Environment variables**。变量赋值不应放在 **Launch arguments** 中。

`--settings` 和 `--append-system-prompt-file` 启动参数中的文件路径可以以 `~` 开头，表示运行 T3 Code 的机器的主目录。其他相对路径从 Thread 的项目文件夹或其 Worktree 中读取。

当你使用 Claude 进行文本生成（包括 Thread 标题、分支名、提交信息和 Pull Request 描述）时，Claude Code 的详细模式可以保持开启。在远程连接上，T3 Code 使用所连接服务器上的 Claude 配置。

<a id="compact-long-conversations"></a>

## 压缩长对话

在 Claude Provider 设置中，将 **Auto-compact after** 设置为 `100000` 到 `1000000` 之间的整数。例如，`300000` 表示让 Claude 在约 300,000 个 token 时进行总结。这改变的是压缩发生的时机，而不是模型的上下文窗口。留空则使用 Claude Code 的默认值。

你也可以在现有对话中发送 `/compact`。Claude Code 也会自动压缩。要查看上下文使用量，参见 [commands and skills](./composer.zh-CN.md#commands-and-skills)。

当 Claude 的 prompt 缓存过期后你回到一个大型 Thread 时，发送按钮旁会显示一个带有该 Thread token 数的 **Compact** chip。开启时，Enter 会先总结历史，再发送你的消息。点击该 chip 可切换到 **Keep**，为这条消息保留完整历史。移动应用显示相同的 chip，并标有 token 数：点按它可为该消息保留完整历史。Claude 订阅的缓存约持续一小时，使用 API key、Bedrock 或 Vertex 时为 5 分钟。使用 composer 命令参见 [commands and skills](./composer.zh-CN.md#commands-and-skills)。

**Settings > Providers > Advanced** 中的 **Compact idle threads** 控制超过 200,000 token 的 Thread 的这一行为。每个 Claude Provider 的设置都可以覆盖它：

- **When you return** 显示上述 **Compact** chip。这是默认设置。
- **Before the cache expires (beta)** 会在空闲 Thread 的 prompt 缓存即将过期前不久尝试压缩，此时历史仍有缓存。压缩会以 T3 Code 发送的 `/compact` 轮次出现在 Thread 中。如果错过该窗口，例如在缓存已过期后启用此模式，或压缩运行前服务器重启，则会回退到 **When you return**。将 chip 切换到 **Keep** 可为该消息保留完整历史。
- **Never** 跳过空闲压缩和 Claude 的恢复提示。**Auto-compact after** 仍然适用，你仍可手动压缩。

<a id="usage-limits"></a>

## 使用量限制

如果你的 Claude 订阅在一轮中途用完使用量，Thread 会显示达到的限制，并在 Claude 提供重置时间时显示剩余等待时间。Claude Code 会保持该轮次直到窗口重新开放，因此它可能一直显示为工作中。等待重置，或停止该轮次稍后继续。警告中的时间戳表示所显示等待时间的起点。

<a id="steering"></a>

## Steering

一条 steer 会等待 Claude 完成正在执行的工具调用，然后 Claude 在同一轮次中读取它。在那之前该消息显示为未读。如果 Claude 在读取前丢弃它，该消息会作为下一轮发送，排在此前排队的消息之后。如果 Claude 退出或服务器先重启，该消息会在队列中的同一位置等待，直到你恢复它。如果按 Stop，T3 Code 会显示一条通知，其中包含 Claude 尚未读取的 steer 文本。

<a id="skills"></a>

## Skills

Claude Skills 来自配置目录的 `skills` 文件夹和项目的 `.claude/skills` 文件夹。如果两者定义了相同的名称，以配置目录中的副本为准。在 Claude 设置中禁用的 Skills 不会出现在输入框中。

在输入框中使用 `$` 选择 Skill。已启用的已安装 Claude 插件，以及从你的 claude.ai 账户同步的插件，也会提供诸如 `plugin:review` 这样的 Skills。标记为 `disable-model-invocation` 的 Skills 仍可由你启动。每条消息只调用一个这类 Skill：Claude 会直接运行最后一个指定的 Skill，并可能通过其 Skill 工具尝试启动较早的那些，但该工具会拒绝保留给手动调用的 Skills。

<a id="task-lists"></a>

## 任务列表

要在网页端和桌面端显示 Claude 任务列表，请在 **Settings > Providers** 中 Claude 实例的 **Environment** 部分的 **Variables** 下添加 `CLAUDE_CODE_ENABLE_TODO_TOOLS=1`。每次更新会在 Thread 中显示为一个 Tasks 行；打开它可查看每个步骤。

<a id="sign-in-to-an-mcp-server"></a>

## 登录 MCP 服务器

当你添加到 Claude 的 MCP 服务器需要你登录时，Thread 会显示一条带 **Sign in** 的通知，每个会话一次；在移动端，点按该通知。在打开的页面上批准访问。之后你的浏览器会跳转到一个可能无法加载的页面，尤其是当 Claude 运行在另一台机器上时：复制该页面的地址，粘贴到 T3 Code 中，然后选择 **Finish sign-in**。Claude 会保留登录状态并重新连接服务器。你在 claude.ai 上添加的 connector 是在 claude.ai 上登录的，因此 T3 Code 不会询问它们。登录需要管理 Provider 的权限。

<a id="claude-in-chrome"></a>

## Claude in Chrome

Claude Thread 可以使用 Claude in Chrome 扩展，它在你自己的 Chrome 中工作，使用你的登录状态。T3 Code 会话仅在被要求时加载它：在 **Settings > Providers** 中 Claude 实例设置的 **Launch arguments** 里添加 `--chrome`。它适用于保存设置后启动的会话。请先按照 Claude Code 的方式设置扩展；参见 Claude Code 的 [Chrome guide](https://code.claude.com/docs/en/chrome)。

该实例必须使用 `/login` 在 Anthropic 官方套餐上登录。使用 API key 或 `claude setup-token` token 的实例即使加上 `--chrome` 也无法使用，Amazon Bedrock 等第三方 Provider 同样不行。Claude Code 在 WSL 中不支持它。

<a id="openrouter"></a>

## OpenRouter

创建一个具有独立配置目录的 Claude 实例，例如 `~/.claude_openrouter`，并保持 **Binary path** 为 `claude`。在该实例的 **Environment variables** 中使用：

| 变量                   | 值                                        |
| ---------------------- | ----------------------------------------- |
| `ANTHROPIC_BASE_URL`   | `https://openrouter.ai/api`               |
| `ANTHROPIC_AUTH_TOKEN` | 你的 OpenRouter API key，标记为 Sensitive |
| `ANTHROPIC_API_KEY`    | 一个明确为空的值                          |

如果该 Claude 配置目录中有缓存的 Anthropic 登录，请在开始设置 router 前，在使用该目录的 Claude Code 会话中运行 `/logout`。缓存的登录凭据可能与 router token 冲突。

在 T3 Code 中选择所需模型。对于内置列表之外的 OpenRouter 模型，在 **Settings > Providers** 中打开该 Claude 实例，用 **Add custom model** 添加其完整模型 ID。然后在聊天模型选择器中选择它。`ANTHROPIC_DEFAULT_*_MODEL` 变量映射 Claude Code 的别名（如 `sonnet`）；它们不会替代 T3 Code 中显式选择的模型 ID。自定义模型可能比内置模型少一些 effort、thinking 或上下文控制选项。

在 OpenRouter 的活动仪表板中验证使用的模型。关于当前的兼容性要求，参见 [OpenRouter Claude Code guide](https://openrouter.ai/docs/cookbook/coding-agents/claude-code-integration)。

<a id="other-routers"></a>

## 其他 router

本地 router 使用普通的 Claude Provider 实例。为它提供独立的配置目录，并将 router 的 endpoint 和凭据变量放在该实例的 **Environment variables** 中。router 必须运行在环境可以访问的地方。按照 [Claude Code Router 说明](https://github.com/musistudio/claude-code-router)安装并配置路由。
