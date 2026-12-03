<a id="antigravity"></a>

# Antigravity

T3 Code 会在你选定的环境上运行 Google 官方的 Antigravity ACP agent。
T3 自行管理其 CLI 安装和登录，与你的终端或 IDE 相互独立。通过该 agent 可用的模型和账户访问权限由 Google 控制。

<a id="set-up-antigravity"></a>

## 设置 Antigravity

在网页端或桌面端，打开 **Settings > Providers**，选择运行你项目的环境，然后启用 Antigravity。在该环境上安装其 runtime，接着选择 **Sign in** 并完成浏览器登录。等待 T3 Code 确认账户访问权限并加载模型后，再启动 Thread。runtime 安装完成后，你也可以在移动应用的 **Settings > Providers** 中登录。

即使离开设置页面或重新连接，安装也会继续进行。设置过程需要操作该环境的权限；如果旧版本服务器没有提供 Antigravity 设置，请先更新服务器。

<a id="sign-in-from-a-remote-device"></a>

### 在远程设备上登录

Google 的登录流程最终会停在一个显示验证码的 Antigravity 页面上。将该验证码或该页面的完整地址粘贴到你发起登录的客户端的验证码输入框中。从任何设备上操作都一样。

该验证码是临时的。请仅将其粘贴到设置输入框中。仅打开该页面并不代表账户访问权限已确认；请等待 T3 Code 的确认。

<a id="other-sign-in-methods"></a>

### 其他登录方式

在 Antigravity Provider 设置中选择 **Sign-in method**：

| 方式                       | 凭据                                                                      |
| -------------------------- | ------------------------------------------------------------------------- |
| Google account             | 在浏览器中通过个人 Google 账号登录                                        |
| Gemini Enterprise          | 浏览器登录、GCP 项目以及 GCP 位置                                         |
| Gemini API key             | API key；选择 Connect，无需浏览器                                         |
| Agent Platform / Vertex AI | API key，或环境上配置了 Application Default Credentials 的 GCP 项目和位置 |

环境会将 Antigravity API key 存储在其设置文件之外，客户端只能查看是否已保存 API key。agent 使用为此实例选择的方式和凭据；环境变量中的 `GEMINI_API_KEY` 和 Google 凭据变量不会覆盖它们。更改登录方式会停止该实例的会话。更换账户前请先退出登录。

<a id="runtime-installation"></a>

## Runtime 安装

托管安装支持 Apple Silicon 和 Intel macOS、带 glibc 或 musl 的 Linux x64 或 ARM64，以及 Windows x64 或 ARM64。请至少留出 1.25 GiB 的可用磁盘空间，用于下载和暂存更新。

<a id="use-a-manual-installation"></a>

### 使用手动安装

在环境上安装 [Antigravity CLI](https://antigravity.google/docs/getting-started)。将 **Binary path** 设置为其 `agy` 可执行文件，并自行更新。将该字段留空则使用托管 runtime；如果未安装托管 runtime，则使用 `PATH` 上的兼容可执行文件。

<a id="update-the-managed-runtime"></a>

## 更新托管 runtime

在网页端或桌面端的 Provider 设置中，当有可用更新时选择 **Update Antigravity**。当 Provider 更新检查开启时，T3 会检查 Google 的 CLI 发布频道。安装或重新安装也会检查该频道。如果新版本验证失败，更新会保留你的配置文件和现有 runtime 可用。

T3 需要 Antigravity 1.5 或更高版本，推荐 1.5.12 或更高版本。runtime 过旧时会话无法启动：请在此更新托管 runtime，或更新自定义 binary path 或 `PATH` 指向的可执行文件。从低于 1.5 的 runtime 更新后，你可能需要重新登录。已在运行的 Thread 会使用原 runtime 继续执行完毕；新会话使用更新后的版本。自定义 binary path 始终使用你选择的可执行文件。

<a id="models-and-threads"></a>

## 模型和 Thread

模型列表来自你的 Antigravity 账户，如果你的套餐包含 Claude 和 GPT 模型，也会一并列出。在模型选择器中，模型列表旁可以选择思考等级；它只显示所选模型支持的等级。恢复的 Thread 会保留其选定的模型。如果对该模型的访问权限失效，请在继续之前选择另一个可用模型。

会话启动时，Antigravity 会在工作区中创建空的 `.gemini/skills` 和 `.agents/skills` 文件夹。Git 不跟踪空文件夹，因此它们永远不会出现在提交中。

规划请使用 Antigravity 原生的 `/plan` 命令。工具审批遵循 [Permission modes](./permission-modes.zh-CN.md)。带有固定选项的问题仍需从提供的答案中选择一项，即使在 **Full access** 下也是如此。

在网页端和桌面端，[Edit from here](./composer.zh-CN.md#edit-an-earlier-prompt) 可用于 Antigravity。Antigravity 无法回退自己的对话，因此下一轮会启动一个新的 Antigravity 会话，T3 Code 会向其发送保留的对话内容，不包含你移除的轮次。

当 Antigravity runtime 提供 `/compact` 命令时，用它总结长对话。如果该命令不可用，请在 Provider 设置中更新 Antigravity，或在需要全新上下文时发送 `/clear`。

<a id="skills-and-attachments"></a>

### Skills 和附件

将项目 Skills 放在 `.agents/skills` 中。T3 Code 还会读取 `.gemini/skills` 和旧版 `.agent/skills` 目录。在这些项目位置中，按以下顺序以第一个找到的副本为准：`.gemini/skills`、`.agents/skills`、`.agent/skills`。调用方式参见 [commands and skills](./composer.zh-CN.md#commands-and-skills)。

适用于所有项目的 Skills 放在 `~/.gemini/config/skills` 或 `~/.gemini/antigravity-cli/skills` 中。Antigravity 本身不会读取 `~/.agents/skills`；要共享这样的文件夹，请将其列在 `~/.gemini/config/skills.json`（或项目的 `.agents/skills.json`）中，T3 Code 会显示其中声明的 Skills，并遵循 `inherits`、`include_only` 和 `exclude`。

Antigravity 直接接收图片和音频，并将 PDF 和文本文件作为文档读取。其他附件（包括视频）会以保存的文件路径形式传递，供 agent 使用其工具检查。

<a id="subagents"></a>

### Subagent

Antigravity 会将 Subagent 活动分组为批次。打开一个批次并选择 **Subagent work**（移动端为 **Work**），即可阅读每个子 agent 的角色、提示词和最近的步骤。该视图是只读的：你无法向单个 Subagent 发送消息或进行控制，空闲的批次也不代表每个子 agent 都成功。如果 Antigravity 没有记录某个批次启动了哪些子 agent，视图会明确说明。查看活动的位置另见 [agent work](./thread-sidebar.zh-CN.md#inspect-agent-work)。

<a id="accounts-and-removal"></a>

## 账户和移除

在网页端或桌面端的 **Settings > Providers** 中，为每个 Google 账户添加一个 Antigravity Provider 实例。每个实例都有自己的登录；下载的 runtime 在环境上共享。

| 操作                      | 效果                                             |
| ------------------------- | ------------------------------------------------ |
| Disable                   | 停止该实例的会话并保留其 Google 登录状态。       |
| Sign out                  | 停止该实例的会话并移除其保存的 Google 登录信息。 |
| Remove downloaded runtime | 移除共享安装，但保留 Google 凭据。               |

这三种操作都会保留 Thread 历史和工作区文件。仅在 Thread 中发送 `/logout` 会退出该 Thread 所属实例的登录，包括停止该实例的其他会话。这需要客户端拥有管理 Provider 的权限，且必须是你的手动消息：来自 agent 或定时任务的 `/logout` 会被拒绝。退出登录后重新登录即可更换账户。

移除托管 runtime 前，请先禁用其所有实例并取消正在进行的安装。清除任何指向该 runtime 的显式 binary path。runtime 正在使用时，移除操作会被拒绝。

<a id="run-a-native-goal"></a>

## 运行原生目标

当 Antigravity runtime 提供 `/goal` 时，发送 `/goal` 后跟一个可验证的目标。Antigravity 会持续工作，直到完成目标或你取消它。

使用 Stop 中断正在运行的目标，然后在开始其他工作前要求 Antigravity 停止继续该目标。普通的后续消息会等待当前轮次结束。T3 不支持 Antigravity 的目标状态、暂停、恢复或清除命令。

<a id="check-access-and-troubleshoot"></a>

## 检查访问权限和排查问题

打开 **Usage > Limits**，查看 Google 登录账户剩余的 Gemini 和共享 Claude/GPT 额度。每组都有独立的 5 小时和每周限制以及重置时间。限制会随 Provider 状态一起刷新，并包含 T3 Code 之外的使用量。

服务器重启会保留你的 Google 登录状态。Provider 会一直显示已保存的账户，直到某个会话、刷新或退出登录报告了新的信息。

要检查访问权限并重新加载模型，请在网页端或桌面端的 Provider 设置中使用 **Refresh provider status**，或在移动端的 Thread 设置中使用 **Refresh models**。如果被要求重新登录，请使用网页端或桌面端的 Provider 设置，或移动端的 **Settings > Providers**。

如果 Google 报告 `SUBSCRIPTION_REQUIRED`、账户限制或使用量限制，请按照 Provider 的提示以及可能给出的重试时间操作。资格条件参见 [Google 的账户套餐][plans]。

[plans]: https://antigravity.google/docs/plans
