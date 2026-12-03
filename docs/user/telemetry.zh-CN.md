<a id="product-usage-data"></a>

# 产品使用数据

在此定制构建中，产品分析默认关闭。服务器不会读取 T3 Connect、Claude 或 Codex 账户标识符来创建分析身份，也不会随连接元数据发送客户端账户或设备哈希。只有当你显式设置 `T3CODE_TELEMETRY_ENABLED=true` 时才会运行产品分析；启用后，服务器会创建一个随机的安装标识符，并将产品事件发送到 `ingest.t3.codes`，由它转发到 PostHog。事件可能包含 provider、模型、reasoning effort、权限模式、turn 和请求结果、时长、发布渠道，以及可用时的 token 计数。

产品事件不包含 prompts、回复、文件内容、认证 token、对话 ID、原始 provider 事件、子 agent 输出或来自你 provider 账户的标识符。唯一的例外是 [agent 反馈](#agent-feedback)，除非你开启它，否则它是关闭的。

<a id="agent-feedback"></a>

## Agent 反馈

Agent 反馈让 agents 可以向 T3 团队反映 T3 Code 的情况：某个 T3 工具或 `t3` 命令没有达到预期、令人困惑的指令，或缺失的能力。在 **Settings > Labs** 的 **Agent feedback** 中选择一种模式：

- **Off**（默认）：agents 看不到反馈工具，`t3 feedback` 会停止并给出指向 Labs 的提示。
- **When I ask**：agents 只在你要求时发送报告，内容可以是 T3 Code 的任何问题。
- **Automatic**：agents 还会主动报告自己遇到的 T3 Code 问题，例如某个 T3 工具失败导致它们另寻他法。这些报告无需询问你就会发出，因此只包含问题类型及相关的工具或命令，不含 agent 撰写的文字、大纲或对话。`t3 feedback --kind bug --subject "t3 thread send" --expected "…" --actual "…"` 会以同样方式发送一条，因此仅在该模式下有效。

当你在任一模式下要求 agent 提供报告时，T3 Code 会在 thread 中把它显示为一张卡片，准确列出将离开你机器的内容，并且只有当你按下 **Send** 时才发送。agent 会继续执行而不等待，也永远不会知道你的选择。卡片会保持打开直到你回答，即使 turn 已结束或服务器重启也是如此；**Don't send** 不会发送任何内容，并且会告知 agent 不要以其他方式发送。只有能在该机器上运行 agents 的人才能回答卡片；访客链接上的人不能。

每份报告包含问题类型、相关的 T3 工具或命令（或 `general`），以及当你从卡片发送时，由 agent 撰写的最多 300 字符的预期行为、实际行为和变通方法，agent 会被要求不要引用你的消息或代码。agent 还会说明问题跨越了最近多少个 turns。你批准的报告会附带这些 turns 的概要，以及从 agent 提出请求起至少最近 5 个 turns 的概要：谁发言、每条消息有多长、运行了哪些工具、是否成功以及耗时。概要不含文本。来自你其他 MCP servers 的工具只显示为 `mcp`。开启卡片中的 **Include the conversation** 可附上问题所涉 turns 中你的消息和 agent 回复的文本，每条消息最多 1,000 字符、总共 16 KB，最先丢弃最旧的文本；卡片会在发送前显示这些文本。要修改报告（例如它覆盖的 turns），请在聊天中要求 agent：它会显示一张新卡片，你可以拒绝旧卡片。工具输入和输出、文件及附件永远不会发送。每个 agent 每 turn 最多向你显示 3 张报告卡片并自行发送 3 份报告，`t3 feedback` 每小时最多发送 10 份。

在任何内容被保存之前，T3 Code 会移除文件路径（当文本提到路径时，该行的其余部分也会一起移除）、你的用户名、机器名、项目标题、分支和 git 远程，以及任何看起来像密钥、token、电子邮件地址或带密码的 URL 的内容。它无法识别你的代码或写在句子中的名字，因此只有在对话中不包含你不愿发送的内容时才附上对话。来自 agents 的报告还会注明 provider 和模型。不会发送 thread ID 或项目 ID，每份报告都以其自己的随机 ID 发出，因此报告无法与你的安装或彼此关联。

报告会先保存在你的机器上，被拒绝的报告完全不会保存；其卡片只保留原本会发送的内容（不含对话）。当产品使用数据关闭时，已保存的报告会留在那里且不会被发送。`t3 feedback list` 显示最近的报告、每份报告来自哪个 thread，以及概要的每一行；`t3 feedback list --json` 准确显示每份报告包含的内容。

<a id="relay-connection-diagnostics"></a>

## Relay 连接诊断

T3 Code 会向 Axiom 发送 relay 连接跟踪以诊断 T3 Connect 连接问题。这些与产品事件分开。跟踪包含连接时序、请求路径、环境和 thread 标识符以及错误类型。它们省略机器地址、查询字符串、日志行、错误信息和堆栈帧。

在此定制构建中，产品事件和 relay 跟踪默认关闭。Relay 跟踪必须通过 `T3CODE_TELEMETRY_ENABLED=true` 和配置好的跟踪目标显式启用。设置 `T3CODE_TELEMETRY_ENABLED=false` 会同时禁用两者。OpenTelemetry SDK 的禁用设置也会停止跟踪。

管理员可以通过[托管策略](./managed-policy.zh-CN.md#other-capabilities)在服务器和桌面 app 中关闭产品事件和 relay 跟踪。这不会控制托管 web app 或移动客户端发送的跟踪。

在 macOS 和 Linux 上，桌面 app 会从你的 shell 配置文件（例如 `~/.zshrc`）读取 `T3CODE_TELEMETRY_ENABLED`，因此请在其中导出该变量并重启 app。在 Windows 上，将其设置为用户环境变量。

从 T3 Code 服务器打开的浏览器只会在连接期间且该服务器策略允许时发送 relay 跟踪。除非服务器显式允许，浏览器 relay 跟踪处于关闭状态。除非客户端被显式允许并配置，托管 web relay 跟踪也处于关闭状态。

<a id="mobile-app-diagnostics"></a>

## 移动 app 诊断

移动崩溃报告默认关闭。显式启用后，iOS 或 Android 上的崩溃或错误会向 T3 Code 发送一份报告：错误信息、堆栈跟踪、app 版本、设备型号和 OS 版本。每次启动还会发送启动时序，每份报告都带有安装的随机 ID。报告通过 T3 Connect relay 发送到 Axiom。它们不包含你的 threads、prompts 或连接详情，但错误信息可能会引用 app 当时正在处理的值。

开启 **Settings > About T3 Code > Diagnostics** 中的 **Send crash reports** 即可启用。

移动 relay 连接跟踪默认关闭。显式启用并配置后，它们会携带当前 app 会话的标识符。在 **Settings > About T3 Code > Diagnostics** 中开启 **Send connection traces**，或在登录后显示的 T3 Connect 设置表单中开启。这与崩溃报告是分开的。服务器环境变量和托管策略不控制移动跟踪。

<a id="agent-activity-for-mobile-notifications"></a>

## 用于移动通知的 Agent 活动

当主机上启用了 **Publish agent activity** 时，它会向 T3 Connect relay 发送项目和 thread 标题、模型名称、活动状态以及环境和 thread 标识符，用于[移动通知和实时活动](./mobile-notifications.zh-CN.md)。这与产品事件和 relay 诊断是分开的。遥测退出选项不会禁用它。

要停止发布，请在主机的 **Settings > Sharing & access** 下关闭 **Publish agent activity**。在手机上关闭通知只控制该手机的提醒，不影响主机的发布设置。

<a id="export-diagnostics-to-your-own-receiver"></a>

## 将诊断导出到你自己的接收端

要将跟踪、指标或日志发送到 OpenTelemetry 接收端，请打开 **Settings > Maintenance > Diagnostics**，选择一个环境，并在 **OpenTelemetry export** 下输入每种信号的 OTLP HTTP 端点（例如 `http://localhost:4318/v1/traces`）。保存，然后重启该环境的服务器。接收端必须能从服务器的机器访问。**Test** 会从服务器发送一次空导出，以在保存前后检查端点；打开该部分时会检查已保存的端点。检查只会向信号当前正在运行的端点发送认证头，且不跟随重定向。要检查需要认证的新端点，请先保存它并重启服务器。

`T3CODE_OTLP_*_URL` 和标准 `OTEL_EXPORTER_OTLP_*` 环境变量会覆盖已保存的设置。被覆盖的信号会显示 **Set by environment** 并指出设置它的变量，其 **Test** 会检查正在运行的端点而不是输入框。对于此处保存的端点或使用 `T3CODE_OTLP_*_URL` 设置的端点，需要认证的接收端请设置 `T3CODE_OTLP_HEADERS`，不接受 JSON 的接收端请设置 `T3CODE_OTLP_PROTOCOL=http/protobuf`。使用 `OTEL_EXPORTER_OTLP_*` 设置的端点则从其对应的 `OTEL_EXPORTER_OTLP_HEADERS` 和 `OTEL_EXPORTER_OTLP_PROTOCOL` 获取头信息及协议。
