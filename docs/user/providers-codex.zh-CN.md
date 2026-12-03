<a id="codex"></a>

# Codex

使用你的 ChatGPT 套餐或现有的 Codex CLI 登录，在 T3 Code 中编写代码。

<a id="connect-with-chatgpt"></a>

## 通过 ChatGPT 连接

在引导流程中或 **Settings → Providers** 中连接。对于远程机器，先选择该环境。T3 Code 负责安装 Codex；在 OpenAI 上登录并允许共享你的 ChatGPT 套餐。

在 ChatGPT 中通过 T3 Code 的 **Manage usage** 管理共享使用量和额度。如果某个请求使用了 ChatGPT 共享不支持的功能，请对该请求使用其他 Provider。

此连接方式不支持 Fast 和 Ultrafast 速度。要使用你的账户支持的速度选项，请[使用现有的 Codex 登录](#use-an-existing-codex-login)。

重新连接时，请在 T3 Code 和 OpenAI 的登录页面上选择同一个账户。断开连接会停止正在运行的 Thread，但保留其历史，并允许你稍后重新连接。

如果远程登录无法自动返回，请将最终 localhost 页面的完整 URL 粘贴到登录面板中，即使该页面无法加载。

<a id="use-an-existing-codex-login"></a>

## 使用现有的 Codex 登录

T3 Code 可以使用你已安装的 Codex 及其现有登录。在环境的机器上运行 `codex login` 登录。[Provider 设置](./install.zh-CN.md#providers)介绍了安装和自定义配置。

运行 `codex login` 不会改变托管的 ChatGPT 连接。在 **Settings > Providers** 中，添加一个 Codex 实例，选择 **Configure manually**，然后完成向导。接着在 Thread 的模型选择器中选择该实例。参见 [使用多个账户](#use-multiple-accounts)。

<a id="allow-more-time-for-provider-checks"></a>

## 延长 Provider 检查的超时时间

如果某个已认证的 Codex 安装报告 “Timed out while checking Codex app-server provider status”，请在 T3 服务器的环境中设置 `T3CODE_CODEX_PROBE_TIMEOUT_MS=60000` 并重启它。配置方法和其他 Provider 参见 [Provider 检查超时](./install.zh-CN.md#provider-check-timeouts)。

<a id="generate-images"></a>

## 生成图片

当你的 Codex 版本、模型和账户支持原生图片生成时，Codex 可以直接在 T3 Code Thread 中生成图片。

如果 Codex 报告其图片工具不可用，可能是其配置中禁用了图片生成。在 **Settings → Providers** 中，编辑你现有的 Codex Provider，将以下内容添加到 **Launch arguments**，并保留其他参数：

```text
-c features.image_generation=true
```

这只会为相应 T3 Code Provider 启用该功能，而不改变你共享的 Codex 配置。你不需要额外的 Provider 实例或单独的图片 API key。该标志不会为不支持的模型或账户添加图片支持。

启动参数适用于保存后启动的 Codex 会话。使用相同的 Codex Provider 启动一个新 Thread，并要求它生成图片。生成的图片会出现在 Thread 中。

<a id="use-multiple-accounts"></a>

## 使用多个账户

在 **Settings → Providers** 中添加另一个 ChatGPT 账户，然后从 Thread 的模型选择器中选择该账户。兼容的账户可以继续同一个 Thread。通过 T3 Code 连接账户不会改变你的 CLI 登录状态。

<a id="multiple-cli-logins"></a>

### 多个 CLI 登录

通过共享 Codex home 和 shadow home，工作账户和个人账户可以继续同一个 Thread。这些账户共享 Codex 会话和配置，但各自的登录和可用模型保持独立。

将第一个账户保留在 `~/.codex`。在环境的机器上，将第二个账户登录到一个新目录：

```bash
mkdir -p ~/.codex_personal
CODEX_HOME=~/.codex_personal codex login
```

然后在 **Settings > Providers** 中添加第二个 Codex 实例：

| 实例           | CODEX_HOME 路径 | Shadow home 路径    |
| -------------- | --------------- | ------------------- |
| Codex Work     | `~/.codex`      | 留空                |
| Codex Personal | `~/.codex`      | `~/.codex_personal` |

两个实例必须使用相同的 **CODEX_HOME path**。T3 Code 会在 shadow 目录中准备共享状态；不要通过复制整个 Codex home 来填充它。

shadow 账户需要自己的 `auth.json` 文件。如果 Codex 使用操作系统凭据存储，请为此配置改用文件存储。参见 [OpenAI 的凭据存储指南](https://learn.chatgpt.com/docs/auth#credential-storage)。

当你希望会话和配置完全分离时，使用完全不同的 **CODEX_HOME path**，且不设置 shadow home。该实例无法继续来自另一个 home 的 Thread。

<a id="switch-accounts-in-an-existing-thread"></a>

## 在现有 Thread 中切换账户

从 Thread 的模型选择器中选择另一个账户。T3 Code 会提供与该 Thread 的 **CODEX_HOME path** 相同的兼容 Codex 实例。切换账户不会把对话移到另一个 Codex home。

如果选择器中没有该账户，请比较 Provider 设置中的 home 路径。如果两个实例显示相同的意外账户或模型，请检查它们报告的账户、刷新 Provider 状态，并确认第二个实例有自己的 shadow 路径和登录。shadow home 冲突通常意味着该目录中含有复制来的 Codex 配置。换一个全新的 shadow 目录并重新登录。

<a id="answer-questions-while-codex-works"></a>

## 在 Codex 工作时回答问题

Codex 可以提出问题并继续工作。在 Thread 的问题面板中回答。该回答会成为一条新消息：它会被送到当前轮次，或者如果 Codex 已完成，则启动另一轮。未回答的问题在重新连接后仍然存在。如果不想回答，可在问题面板中关闭它。关闭只会将其关闭，不会向 Codex 发送任何内容。这需要支持异步问题的 Codex 版本。

<a id="approve-app-access"></a>

## 批准应用访问

Codex 工具可以请求访问另一个应用。在网页端、桌面端或移动端的 Thread 中响应该应用的请求。有些工具提供单次请求、当前会话或永久的访问选项。命令和文件审批参见 [Permission modes](./permission-modes.zh-CN.md)。

<a id="sign-in-to-an-mcp-server"></a>

## 登录 MCP 服务器

当你添加到 Codex 的 MCP 服务器需要你登录时，Thread 会显示一条带 **Sign in** 的通知；在移动端，点按该通知。在打开的页面上批准访问。之后你的浏览器会跳转到一个可能无法加载的页面，尤其是当 Codex 运行在另一台机器上时：复制该页面的地址，粘贴到 T3 Code 中，然后选择 **Finish sign-in**。Codex 会在该 Thread 中重新连接服务器，并在同一 Codex 实例的其他 Thread 中保留登录状态；具有独立 home 的实例（例如第二个账户）可能需要单独登录。登录需要管理 Provider 的权限。

<a id="use-the-openai-chrome-extension"></a>

## 使用 OpenAI Chrome 扩展

在 **Settings → Providers** 中连接 ChatGPT 会登录 Codex Provider。要通过扩展使用你已登录的 Chrome 配置文件，当前 Codex Thread 需要浏览器连接。

如果 T3 Code Thread 报告 `The browser access host is unavailable`，表示其浏览器 host 不可用；这并不说明扩展连接失败。对于请求使用 Chrome 的任务，请按照 [OpenAI 的设置指南](https://learn.chatgpt.com/docs/chrome-extension)操作，然后在 ChatGPT 桌面应用的 Codex 聊天中选择 Chrome。如果任务运行在远程环境上，桌面浏览器中的 `localhost` 指的是你的计算机。在重试任务前，请转发远程页面的端口，或使用你的计算机可以访问的 URL。通过 relay 或隧道连接 T3 Code 本身不会暴露该页面。T3 Code 内置的浏览器预览使用其自己的浏览器会话。

<a id="use-daybreak"></a>

## 使用 Daybreak

带有 cyber access 计划的模型会在模型选项中显示 Cyber Access 选项。它默认以 Standard 启动，或者当 Codex home 中的 `config.toml` 设置了 `daybreak = true`，或模型只能在 Daybreak 下运行时，以 Daybreak 启动。你的选择会带入新 Thread。自定义模型不提供该选项。如果 Codex 因为你的登录没有该计划而拒绝某一轮，请将 Cyber Access 切回 Standard，或使用有该计划的账户登录 Codex。

<a id="codex-says-i-hit-a-usage-limit"></a>

## Codex 提示达到使用量限制

当 Codex 因使用量限制而停止时，如果 Codex 提供了相关信息，Thread 会指出已耗尽的窗口和重置时间。重置后重新发送消息。在 workspace 套餐上，该消息还会说明你的 workspace 所有者是否需要添加额度或提高支出上限，以便更早继续。

<a id="send-feedback-to-openai"></a>

## 向 OpenAI 发送反馈

在现有 Codex Thread 中，发送 `/feedback` 并附带可选描述，例如 `/feedback The agent stopped before finishing the tests`。这会将对话和 Codex 日志上传到 OpenAI。返回的 Thread ID 可提供给 OpenAI 支持人员。
