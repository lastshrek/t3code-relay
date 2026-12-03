<a id="usage-and-limits"></a>

# 用量与限制

从侧边栏或命令面板打开 **用量**，或在 Web 和桌面端终端未获得焦点时按 `mod+u`。再按一次可关闭用量。可在 **设置 → 快捷键** 中自定义 **Usage: Toggle**。

在移动端，在工作区导航中选择 **用量**。

<a id="understand-your-usage"></a>

## 理解你的用量

**用量** 汇总了你已连接环境中 Codex、Claude Code、Grok Build、OpenCode、Antigravity、Pi、Muse Code 和 Cursor 的历史记录。它显示 token 使用量、缓存节省、模型细分和估算的 API 等效成本，并按 token 类型和速度拆分。这些估算不是你的订阅账单。**Premium** 是 Fast 和 Ultrafast 请求超出标准费率的部分。无法拆分的成本（例如 Provider 上报的某个没有公开费率的模型的成本）显示为 **Other**。在 **Breakdown** 下选择某个模型，可查看其趋势、缓存命中率和每百万 token 的成本。

总计取决于每台服务器上可用的历史记录。没有保存完整 turn 记录的 Grok turn 不计入总计。文本生成（Thread 标题、commit 消息、PR 文本、branch 名称和审阅指南）不计入 Codex 或 Claude Code 2.0.63 及更新版本的总计，因为这些运行不保存会话历史。

服务器默认保留扫描到的用量历史 92 天。Claude Code 会在 30 天后删除自己的对话记录，因此对于更早的 Claude 用量，这份历史是唯一的记录。要保留更长时间，请将 `<T3 home>/userdata/settings.json` 中的 `usageHistoryRetentionDays` 设为天数（例如 `365`）或 `"unlimited"`。用量视图最多仍只显示 90 天。降低该值会在下次刷新时清理较早的历史，再次提高不会恢复已清理的历史。当 `settings.json` 无法读取时，不会进行清理。

OpenCode 会读取其 SQLite 数据库和更早的 JSON 历史。Antigravity 会读取本地对话数据库，包括 T3 管理的配置文件。在服务器上设置 `OPENCODE_DATA_DIR` 或 `ANTIGRAVITY_DATA_DIR` 可读取其他数据目录；用逗号分隔的路径可读取多个目录。

Cursor 会从 Cursor 的 API 读取你在 T3 中登录的账户或设置为 `CURSOR_API_KEY` 的账户的账户用量。这包括无头 T3 会话和跨机器的桌面端用量；同一账户在已连接环境中只计一次。T3 不会从对话文本估算缺失的 token。

用量包含每个配置账户的历史记录，包括已禁用的账户。自定义 home 会遵循账户的 home 设置或其 `CODEX_HOME`、`CLAUDE_CONFIG_DIR` 或 `GROK_HOME` 环境变量。Pi 读取 `~/.pi/agent/sessions`，或 `PI_CODING_AGENT_DIR` 下的 `sessions` 目录。设置 `PI_CODING_AGENT_SESSION_DIR` 可读取其他会话目录。要包含通过 `--session-dir` 或 Pi 的 `sessionDir` 设置保存的会话，请将此环境变量设为同一目录。Pi 会将记录的工具和摘要成本计入 `Tools/summaries`。Muse Code 会从配置的 Muse CLI 报告的 home 读取原生会话历史，包括子会话。其环境设置（包括 `XDG_DATA_HOME`）同样适用。价格未知的模型仍会计入 token 并显示为未定价；设置自定义价格即可估算其成本。在账户的环境设置中使用绝对路径或 `~/` 路径；相对路径依赖每个项目的工作目录，用量无法可靠地发现它们。共享一个历史目录的账户只计一次。

服务器会将第一个主机名保存在 `<T3 home>/usage-host-id` 中，因此当 T3 home 被持久化时，重建的容器会保留其用量身份。设置 `T3CODE_HOST_ID` 可显式指定该身份。

如果你的应用和服务器支持不同的 Provider，用量总计可能只涵盖你的应用能识别的 Provider。请更新应用以包含新支持的 Provider。

在 Web 和桌面端，可使用环境下拉菜单筛选成本、token 和限制。默认选中所有环境。下拉菜单会显示哪些环境仍在扫描；结果会在各自响应后出现，仍在更新的数字会变暗。Cursor 会先显示上次保存的总计，然后在 Cursor 的 API 响应后更新它们。

如果缺少最近的工作或新模型没有成本，请刷新以重新扫描会话历史并更新模型定价。

<a id="set-custom-model-prices"></a>

## 设置自定义模型价格

在 Web 或桌面端，打开 **用量** 上的环境下拉菜单，然后选择 **模型价格**，即可添加、编辑或重置某个模型的估算价格。**应用于** 默认使用你当前的用量筛选器；你可以选择所有环境或指定单个目标。输入确切的模型 ID 以及每百万输入和输出 token 的美元费率。你可以输入任何模型 ID，包括没有公开定价的模型。当 **用量** 上的某个模型没有已知价格时，在 **Breakdown** 下选择它并选择 **设置价格**，即可打开添加了该模型的表格。

缓存读取和缓存写入费率是可选的，留空时使用输入费率。对于免费的 token，输入 `0`。保存的价格会替换该环境所有历史记录的自动定价，并与连接到它的客户端共享。当不同环境的价格不一致时，单元格会显示 **Mixed**。直接在表格中编辑费率，然后选择 **保存更改** 应用所有编辑过的行。未改动的单元格会保留各环境自己的费率。选择一个环境可查看其价格。**重置为自动** 会在你保存时标记要移除某个模型的覆盖值；保存前你可以撤销。

要将某个模型计为另一个模型，例如将预览模型计为其正式名称，请在 **映射到** 下输入目标模型 ID。被映射的模型不再显示在 **用量** 上：它的 token 和成本会转移到目标模型，并使用目标的价格。清除 **映射到** 或重置该行可让该模型再次单独显示。

每个目标都会报告更改是否保存成功。离线或不可用的环境会标记为 **未保存**。重新连接它们并选择 **重试失败的保存**，即可完成相同的更改，而不会向已保存的环境再次写入。关闭对话框后，更改不会排队。

<a id="show-only-some-models"></a>

## 只显示部分模型

要只统计部分模型或排除某些模型，请在服务器 `userdata` 目录中的 `settings.json`（例如 `~/.t3/userdata/settings.json`）里添加 `usageModelFilter`：

```json
{
  "usageModelFilter": {
    "include": [{ "provider": "claude", "model": "orbit-1" }, { "model": "orbit-2" }],
    "exclude": [{ "model": "drift-9" }]
  }
}
```

`include` 只保留列出的模型，`exclude` 排除列出的模型。`provider` 为 `claude`、`codex`、`cursor`、`grok`、`opencode`、`antigravity`、`pi` 或 `muse` 之一；省略它可匹配任意 Provider 的模型 ID。使用用量显示的模型 ID（不带 **映射到**），例如 Pi 带 Provider 前缀的 ID。筛选器在 **映射到** 之前生效，因此你排除的模型不会以其映射后的名称计入。用量会应用每个环境自己的筛选器。移除该设置即可再次显示所有模型。

如果该设置无效，用量会忽略它并显示所有模型，下次保存任何其他设置时也会将它从 `settings.json` 中移除。

<a id="track-subscription-limits"></a>

## 跟踪订阅限制

**用量 → 限制** 会按 Provider 汇总它能看到的所有订阅账户，因此当你在已启用的环境和 hub 中有多个 Codex 或 Claude 账户时，每个窗口只会看到一个汇总数字，而不是一个列表。每个窗口卡片会显示汇总还剩多少，以及每个账户一段的进度条，各窗口中的列顺序保持一致。账户按下一次 5 小时补充时间排序，最早的在前。对于每周配额已用完的账户，这就是其会话重新可用的时间。当没有账户报告 5 小时限制时，使用第一个可用窗口。空缺表示该账户不报告该窗口。当 Provider 报告重置时间时，卡片还会说明下一次重置何时到来以及会返还多少。区段中的斜线部分是该重置会恢复的量。点按某个区段或账户行可查看该账户的套餐、登录位置及其重置时间。在 Web 上也可以悬停查看。有储存的重置额度的 Codex 和 Claude 账户会在账户详情中显示票数和 **使用重置** 操作。当服务器运行在 macOS 上时，Claude 重置不可用，因为 Claude 将登录信息保存在 Keychain 中。在窄屏上，进度条下方带编号的行会显示每个账户的配额、倒计时和额度。点按某行可打开其详情。

在多个环境上登录的同一账户，或由 hub 同时上报的账户，只计一次。使用环境下拉菜单筛选可查看单台机器的情况。

当 Claude 或 Codex 账户的每周总配额用完时，其汇总会话贡献显示为剩余 0%。下一次补充取决于两个重置时间：已耗尽的会话也必须重置，而部分使用的会话可能只在每周重置时恢复其未使用的部分。缺失或过期的重置时间没有补充估算；请刷新限制以获取新读数。Claude 按模型划分的每周额度保持其上报的值。

打开限制会自动检查所选的已连接环境。每个客户端对同一环境的自动检查之间至少等待五分钟，包括检查失败之后。如果某个窗口仍显陈旧，请刷新限制以重新检查所有 Provider 和 hub。

从 composer 的命令菜单中选择 `/usage-limits`，或将它作为消息发送，即可在不离开对话的情况下检查当前模型的限制。结果显示在 composer 上方，你关闭它或发送下一条消息时会消失。它使用与 **用量 → 限制** 相同的快照，因此不会运行 Agent，也不会刷新任何内容。该命令只针对出现在 **用量 → 限制** 下的 Provider 提供。

要在 Web 和桌面端保持它们可见，请在 **设置 → 外观 → Thread 详情** 中开启 **用量限制**，或右键点击 Thread 详情卡片。然后 Thread 详情卡片底部会显示当前 Provider 账户每个限制窗口还剩多少。某些窗口（例如每周 Opus 限制）只统计一个模型。悬停某行可查看其重置时间和你的使用速度。开启 **上下文窗口** 还可显示 Thread 的上下文用量与模型限制的对比。进度条上的刻度标记表示 Provider 自动压缩的位置（如果它报告该位置）。

OpenCode Go 会在 OpenCode 本地运行于该环境时报告其会话、每周和每月额度。T3 无法报告外部 OpenCode 服务器的限制，因为其凭据属于远程服务器。限制需要 OpenCode Go API key，或在 OpenCode 中连接了带 API key 的 OpenCode Console。仅在 Console 浏览器中登录不会报告限制。你也可以将 Go API key 作为 `OPENCODE_API_KEY` 添加到 OpenCode 实例的 **环境变量** 中，然后刷新 Provider 状态。对于设置了 `CURSOR_AUTH_TOKEN` 的账户，Cursor 会报告其每月额度，包括单独的 Auto 和 API 用量；否则报告你在 T3 中登录的账户或设置为 `CURSOR_API_KEY` 的账户。登录和 API key 只在使用 Cursor 默认 API 端点时报告限制。如果配置了自定义 Cursor 端点，请使用显式的 `CURSOR_AUTH_TOKEN` 来获取限制。

Grok 会在用 `grok login` 登录后报告当前计费周期的剩余订阅额度和重置时间。显式的 `XAI_API_KEY` 连接以及自定义认证或端点配置不报告订阅限制。

Muse Code 会在 Muse CLI 在某个 Thread 中运行后报告其会话和每周窗口及其层级。在此之前它不显示任何限制。读数不会在服务器重启后保留。

API key 账户可能不报告订阅限制。通过 `ANTHROPIC_AUTH_TOKEN` 使用代理的 Claude 连接也是如此。

<a id="connect-a-cliproxyapi-hub"></a>

## 连接 CLIProxyAPI hub

要查看汇总账户，请打开 **设置 → Provider → 用量 Provider → 添加 hub**。选择要连接到 hub 的环境，并输入其 URL 和管理密钥。

hub 中的 Codex、Claude、xAI（显示为 Grok）和 Antigravity 账户会出现在 **用量 → 限制** 下；其他 Provider 的账户不会被读取。Codex 账户会显示储存的重置额度；选择某个账户并选择 **使用重置** 即可兑换一次。无需 hub 插件。

此连接只提供用量信息；要通过 hub 发送 Agent 请求，请单独配置 Provider。只有当 Thread 的 Provider 端点与 hub 地址相同时（例如两者都是 `http://127.0.0.1:8317`），该 Thread 才会使用 hub 的限制和重置时间。不再需要时，可在同一设置区域移除该 hub。

<a id="connect-an-http-quota-source"></a>

## 连接 HTTP 配额来源

在 **设置 → Provider → 用量 Provider → 添加 HTTP 来源** 中，选择能够访问你的配额服务器的环境，并输入完整的端点 URL。如果端点需要认证，请提供 bearer token。所选的 T3 环境会发送带 `Accept: application/json` 的只读 GET 请求，并在 **用量 → 限制** 中显示结果。

按以下格式返回 JSON，账户及其窗口使用稳定的 ID。

```json
{
  "version": 1,
  "accounts": [
    {
      "id": "primary",
      "label": "My coding plan",
      "providerInstanceId": "work-codex",
      "windows": [
        {
          "id": "monthly",
          "kind": "monthly",
          "label": "Monthly budget",
          "usedPercent": 35,
          "resetsAt": "2026-12-01T00:00:00Z"
        }
      ]
    }
  ]
}
```

将 `kind` 设为 `session`、`weekly`、`monthly` 或 `other`。使用 0 到 100 之间的百分比，重置时间未知时省略 `resetsAt`。你的配额服务器负责处理上游 Provider 的凭据和 API。可将可选的 `providerInstanceId` 设为该环境中在 **设置 → Provider** 里配置的实例 ID 的确切值。这样，当该实例被选中时，账户的配额窗口会出现在 Web 和桌面端的 Thread 详情用量卡片中。未绑定的账户仍会出现在 **用量 → 限制** 中。

<a id="subscription-usage-widget"></a>

## 订阅用量小组件

从 iOS 或 Android 的小组件库中添加 **订阅用量**，即可查看剩余的 Codex 和 Claude 配额。点按它会打开 **用量 → 限制**；在 Android 上，只要 T3 在后台运行就可以这样操作，否则请从启动器打开应用。在 iOS 上，使用 **编辑小组件** 为每个 Provider 选择会话、每周或两者。重新打开 T3 可刷新过期读数。

<a id="keyboard-shortcuts"></a>

## 键盘快捷键

在 Web 和桌面端，从命令面板打开用量。位于用量页面时，不在字段中输入的情况下按 `C`、`T` 或 `L` 可分别查看成本、token 或限制。用 `Ctrl+Shift+1/2/3/4`（macOS 上为 `Cmd+Shift+1/2/3/4`）查看过去 24 小时、7 天、30 天或 90 天。时间段的快捷键在限制页面上不起作用。按 `Escape` 返回上一页。可在 **设置 → 快捷键** 中自定义这些快捷键。
