<a id="messages-and-context"></a>

# 消息与上下文

在 composer 中给 agent 布置任务。当任务需要更多上下文时，可以添加文件、引用先前的回复，或加入技能。

消息最多可包含 120,000 个字符。较长的草稿会保留在 composer 中，方便你缩短内容或将其拆分为多条消息。

粘贴 32 KiB 或更多文本时，该片段会作为文本文件附件添加，这样 agent 无需占用模型上下文即可查看它。如果插入内容会超出消息限制，较小的粘贴内容也会变成附件。在硬件键盘上，Apple 设备可使用 `Cmd+Shift+V`，其他设备使用 `Ctrl+Shift+V`，让大量粘贴内容在 composer 中保持可编辑。

<a id="formatting"></a>

## 格式

composer 使用 Markdown 编写，并在你输入时实时显示样式。当光标位于带样式的文本上时，会显示其 Markdown 标记，例如 `**bold**`，这些标记可像普通文本一样编辑：删除它们即可移除样式，或将 `**` 改为 `*` 变成斜体。光标离开时样式会更新。若要编写不带样式的纯 Markdown，请关闭 **Settings → Chat → Rich text composer**。以 `- `、`1. `、`- [ ] `、`> `、`# ` 或 `---` 开头的行会变成列表、任务列表、引用、标题和分隔线；` ``` ` 后按回车会打开代码块。你输入的内容就是 agent 收到的内容，包括标记和编号；即使没有空格，`#1234` 仍会查找 pull request。

某些包含或紧邻字面 Markdown 字符的带样式文本，例如加粗的 `path\` 或 `2*3`，会保留样式而不显示标记。可使用格式快捷键或关闭富文本来编辑这些区域的格式。

Enter 发送。在列表或引用中，**Shift+Enter** 继续当前列表或引用；在空行按 Shift+Enter 会退出一级，再按则完全退出；**Tab** 将列表项嵌套到上一项之下，**Shift+Tab** 将其移回外层。在代码块中，Enter 在当前缩进处开始新行，**Tab** 和 **Shift+Tab** 对选中行缩进；输入结尾的 ` ``` ` 后按回车，或在末尾留两个空行，即可退出代码块。在代码块开头按 **Backspace** 会将其还原为普通行。在代码块角部选择语言即可更改。超大的代码块显示时不带语法高亮。

<a id="attach-files"></a>

## 添加文件

每条消息最多可添加 100 个文件。每张图片最大 10 MiB，单条消息中的图片总量最多 80 MiB。其他文件（包括视频）每个最大 50 MiB，并受所在环境的上传支持与限制约束。agent 会在环境的机器上收到这些文件。Provider 和模型的限制仍然适用，包括对话中已有的图片。视频附件只会给 agent 一个文件路径；只有 [Antigravity](./providers-antigravity.zh-CN.md#skills-and-attachments) 会将受支持的视频作为视频发送给 Gemini 模型。

添加附件后即开始上传。所有上传完成后消息才能发送。可重试或移除上传失败的文件。在 web 和桌面端，如果上传完成前刷新页面，需要重新添加该文件。

你可以将图片拖入或粘贴到 web 或桌面端的 composer。在 web 和桌面端，以及从手机相册选择时，HEIC 和 HEIF 照片会转换为 JPEG；超过图片限制的照片也会缩小以适应限制。在移动端，你还可以通过其他应用的系统分享面板将文件发送给 T3 Code。在 Android 上，你还可以在分屏模式下将其他应用中的图片拖入消息输入框。

有关预览和保存媒体内容，请参阅[消息中的图片和视频](#images-and-videos-in-messages)。

<a id="send-while-the-agent-is-working"></a>

## 在 agent 工作时发送消息

在 web 和桌面端，选择 **Settings → Chat → Follow-up behavior**，可将新消息排入队列留待下一轮发送，或立即引导当前正在运行的轮次。该设置仅对当前客户端生效；已排队的消息保持其位置。排队的消息会保存在服务器上，发送前可以编辑或移除。当 Enter 用于发送时，macOS 上的 `Cmd+Enter` 或 Windows 和 Linux 上的 `Ctrl+Enter` 会执行相反的操作：默认值为 Queue 时执行 Steer，默认值为 Steer 时执行 Queue。

诸如 `/compact` 或 `/context` 之类的斜杠命令会等待当前轮次结束，因为将命令引导进某个轮次会替换 agent 的任务。立即发送已排队的命令会将其移到队列最前面。[Goal](#goals) 命令是例外：其中一些可以停止当前轮次。

如果你的 **Send shortcut** 使用 `Cmd+Enter` 或 `Ctrl+Enter`，该快捷键会采用你默认的后续行为；加上 **Shift** 则使用相反的操作。这仅适用于你选择了多行发送选项时的多行消息。

在 macOS 上使用 `Cmd+Shift+Enter`，或在 Windows 和 Linux 上使用 `Ctrl+Shift+Enter`，可将最早排队的消息作为引导消息发送。这不会改动当前草稿，但需要有一个支持引导的活动轮次。如果该快捷键对你的草稿执行的是相反操作，请将焦点移出 composer，以引导排队的消息。可在 **Settings → Keybindings** 中更改 `thread.steerQueuedMessage` 以使用其他快捷键。若要让 `Cmd+Enter` 或 `Ctrl+Enter` 在 composer 为空时引导最早排队的消息，请将以下规则添加到你的[快捷键配置文件](keybindings.zh-CN.md#edit-the-configuration-file)：

```json
{
  "key": "mod+enter",
  "command": "thread.steerQueuedMessage",
  "when": "composerFocus && turnRunning && composerEmpty"
}
```

在 macOS 上按 `Option+Up`，或在 Windows 和 Linux 上按 `Alt+Up`，且光标位于 composer 开头时，可编辑最近排队的消息。可更改 `thread.editQueuedMessage` 以使用其他快捷键。

移动端在 **Settings → Chat** 中也有相同的选项。轮次运行时，发送按钮会显示它将执行的操作。长按该按钮可对单条消息使用另一种操作。使用硬件键盘时，`Cmd+Return`（Android 上为 `Ctrl+Return`）会执行另一种操作；如果 Return 用于插入新行，则使用 `Cmd+Shift+Return`（`Ctrl+Shift+Return`）。只有当运行中的 agent 支持时，按钮才会提供 Steer。

<a id="queue-messages-offline-on-mobile"></a>

## 在移动端离线排队消息

移动端会在本地保留草稿附件的副本，因此即使断开连接，你也能预览它们并排队消息。重新连接后上传会继续。草稿和排队的消息在应用重启后仍会保留。退出 T3 Connect 登录会将这些内容保留在你的设备上，直到你重新登录同一账号。

<a id="custom-models"></a>

## 自定义模型

在 web 和桌面端，可通过 Settings → Providers → **Models** 添加未列出的模型，并为其指定自定义名称和选项。只有 provider 集成支持的选项才会影响轮次。Antigravity 使用其账号目录，不支持自定义模型。

要在所有客户端上重命名内置模型，请编辑服务器 `userdata` 目录中的 `settings.json`。在该 provider 实例下添加一个使用内置模型 ID 和新名称的自定义模型条目：

```json
{
  "providerInstances": {
    "codex": {
      "driver": "codex",
      "config": { "customModels": [{ "slug": "gpt-5.5", "name": "Team GPT" }] }
    }
  }
}
```

<a id="model-defaults"></a>

## 模型默认值

T3 Code 会记住你为新 Thread 选择的 provider、模型和模型选项。项目配置的模型优先；重置该项目设置后会回到记忆中的选择。

不设置推理级别或服务层级时，将使用 provider 自身的配置。

<a id="quote-an-assistant-response"></a>

## 引用助手回复

在 web 和桌面端，选中某条助手回复中的文本，然后选择 **Cite in composer**。你可以为引用添加批注，并在其周围编写说明。

在草稿或已发送的消息中选择引用，可返回其来源。如果来源不可用或已更改，保存的引用仍可阅读。

该标签会在有批注时显示你的批注，否则显示引用的简短预览。使用铅笔按钮可添加或修改批注。若要移除引用，将光标放在其标签旁，像删除其他内联上下文一样删除它。复制、重新加载以及恢复[暂存提示词](#prompt-stash)都会让每条批注与其引用保持在一起；发送时会告知 agent 引用了哪些文字以及你写了什么批注。引用的文本和批注都会计入消息字数限制。

在移动端，长按助手回复，调整文本选择范围，然后选择 **Cite**，即可在 composer 光标处插入引用。如果这段文字在该部分出现多次，请选择其来源位置。如果简短片段出现得太频繁，可选择更多周围文本。点击草稿中的引用可添加或编辑批注，或将其移除。若要打开来源消息，请点击草稿或已发送消息中的引用，然后选择 **Go to message**。

<a id="recall-a-sent-prompt"></a>

## 调出已发送的提示词

在空的 composer 中按 `ArrowUp`，可调出你在此 Thread 中发送的最后一条提示词。再次按 `ArrowUp` 可继续往前查找，按 `ArrowDown` 则往后。向前越过最新的提示词会清空 composer。调出功能会遍历 Thread 中已加载的提示词。原始消息中的附件、终端上下文及其他附加内容不会恢复，只会恢复你输入的文本。含有附件或已选取元素的 composer 不算作空。

当 composer 中有文本时，方向键会像往常一样移动光标。只有当文本是未经编辑的调出提示词，且按 `ArrowUp` 时光标位于第一行可见行、按 `ArrowDown` 时位于最后一行可见行（包括换行后的行）时，调出功能才会接管。编辑调出的提示词会将其变成普通草稿。

<a id="suggested-next-prompt"></a>

## 建议的下一条提示词

在 Settings > Labs 中开启 **Suggest next prompt**。Claude 或 Codex 的轮次完成后，空的 composer 会显示一条预测的下一条消息。按 `Tab` 可将其填入，然后编辑或发送，或按 `Escape` 关闭。每条建议都会发起一次额外请求并复用该轮次的提示词缓存，因此会消耗少量你的套餐额度。Claude 在 Thread 的第一轮以及接近用量上限时不会给出建议。Codex 需要 0.165 或更高版本；如果 Codex 由 T3 Code 管理，可在 Settings > Providers 中更新它。Codex 会立即遵循该设置的变更；已打开的 Claude Thread 会在重启后遵循。建议仅显示在 web 和桌面端。

<a id="edit-an-earlier-prompt"></a>

## 编辑更早的提示词

在 web 和桌面端，选择已发送消息下方的 **Edit from here**，可将对话回退到该消息之前。选择 **Revert and keep changes** 可保持工作区文件不变，或选择 **Revert files too** 将工作区恢复到该消息之前的检查点。这也会撤销你自己所做的编辑。只有运行在 worktree 中的 Thread 才会提供文件恢复；如果另一个 Thread 或 agent 会话也在使用该目录、其中的某个文件夹或包含它的某个文件夹，恢复会被拒绝，因为恢复会抹掉它们的改动。属于回退 Thread 的已完成 subagent，如果没有排队或正在运行的工作、待处理请求或后台任务，不会阻止恢复同一个 worktree。在项目目录中工作的 Thread 只会回退对话。所选提示词及其附件会返回 composer，供你编辑和重新发送。任何未发送的草稿都会保留在恢复后的提示词上方。

这会将所选消息及其后的对话从活动 Thread 和 provider 历史中移除。它不会撤销外部操作或独立的 provider 记忆。只有当 provider 支持回退时，此操作才可用。

<a id="prompt-stash"></a>

## 提示词暂存

在 web 和桌面端，macOS 上按 `Cmd+S`，Windows 和 Linux 上按 `Ctrl+S`，可保存当前提示词及其附件供以后使用。请先等待上传完成。当 composer 为空时，同一快捷键会恢复单个暂存项，或在有多个暂存项时打开暂存菜单。

包含已上传文件的暂存项必须在原始环境中恢复。这些文件会保留 24 小时。上传过期后，可恢复提示词并使用 **Attach again**，或在发送前移除已失效的文件。

<a id="voice-input-on-web-and-desktop"></a>

## web 和桌面端的语音输入

使用 composer 的麦克风或 `mod+shift+d` 可向草稿口述内容。音频会在你在 **Settings → Voice** 中选择的环境中转写，或在 macOS 桌面应用中使用 Apple Speech 在 Mac 上转写；在你做出选择之前，不会发送任何内容。请参阅[语音输入](./voice-input.zh-CN.md)。

<a id="voice-input-on-mobile"></a>

## 移动端的语音输入

使用 composer 的麦克风录音，然后确认转写。文本会插入到开始录音时的选区位置，供你在发送前查看和编辑。

默认情况下，音频会保留在手机上。本地转写需要支持该功能的 iPhone（iOS 26 或更高版本），或装有兼容 Google 语音服务的 Android 12 或更高版本设备。若要改用已配对的环境，请打开 **Settings → Voice → Transcribe on**，选择该环境并确认。完成的录音只会发送到该环境，即使草稿属于另一个环境也是如此。这同样适用于没有本地语音识别功能的手机。如果所选环境断开连接，口述会停止，绝不会切换到其他主机。选择 **This device** 可撤销访问权限并丢弃待处理的音频。若要使用[云端听写](./voice-input.zh-CN.md#choose-where-audio-goes)，请在 **Settings → Voice** 中该环境下打开 **Cloud providers**，并确认允许哪个 provider 接收录音。在 Android 上，录音和转写期间请保持 T3 Code 处于打开状态。

设备端听写首次可能需要网络连接以下载语音模型。之后该语言即可离线使用。iPhone 会使用你的首选语言（**Settings → General → Language & Region**）中第一个受 Apple 语音模型支持的语言进行听写。如果没有受支持的语言，则会尝试应用本身的语言。Android 在录音时于设备上进行转写，并在你停止后完成。录音最长可达五分钟。取消或音频中断会丢弃录音，并保留你已有的草稿。切换到其他屏幕时听写仍会继续；可使用悬浮控件完成或取消。录音期间屏幕会保持唤醒；停止录音后屏幕可正常休眠。

在 **Settings → Voice** 中选择首选顺序。语音输入会使用列表中第一个已连接的麦克风。该列表将各类麦克风（内置、其他有线、其他蓝牙，以及 iOS 上的 CarPlay）与你曾用过的有线和蓝牙设备按名称混合排列。拖动即可统一调整它们的顺序：例如，将 **Other Bluetooth** 放在 AirPods 之上，这样新耳机更受偏好，而 AirPods 的麦克风仍排在后面。在 iOS 上，默认情况下 CarPlay 排在内置麦克风之后。向左滑动设备可将其移除。当首选麦克风无法路由时，Android 可能会使用其他输入。同名的设备可能共享已保存的偏好，但同时出现的同名输入仍可分别选择。

转写或取消后，T3 Code 会从你的手机中删除临时录音。转写文本会保留在草稿中，直到你把消息发送给 agent。

<a id="queued-messages"></a>

## 排队的消息

在 web 和桌面端，当 agent 正在工作且草稿为空时，composer 会显示 **Interrupt**。添加文本或附件后，它会变成一个发送按钮，显示你的[后续行为](#send-while-the-agent-is-working)：Queue 显示队列图标，Steer 显示引导箭头。点击该按钮或按发送快捷键即可执行相应操作。在 macOS 上按住 `Cmd`，或在 Windows 和 Linux 上按住 `Ctrl`，可将按钮切换为相反的操作，然后点击，或使用上文所述的相反操作快捷键。

在 web 和桌面端，排队的消息会以尚未发送的虚线消息形式显示在 Thread 末尾。在移动端，它们显示在 composer 上方。每条消息都会显示其文本及所附图片。**Send now** 会立即发送消息；如果有正在运行的轮次，则发送到该轮次中。轮次运行时，斜杠命令会改为移到队列最前面。你也可以编辑或移除它。

如果停止 agent 或服务器重启，排队的消息会保持原有顺序并被暂存。在空的 composer 中按 **Resume** 即可继续。对于已停止的运行和用量限制，这会使用 provider 的原生续接功能，而不发送新提示词。如果 provider 不支持，则改发一条消息来继续。如果原始请求从未到达 provider，Resume 会重新发送该请求。

发送新消息也会恢复队列，除非它是引导一个已经在运行的轮次。你可以编辑或移除暂存的消息，而不启动它们。

排队消息上的铅笔图标会在 composer 中打开它以供编辑。在你保存之前，原消息会保留在队列中，编辑期间它会高亮显示。该消息的附件会显示在文本上方并带有移除控件，新图片可按通常方式添加。对勾图标会将编辑结果原地保存到排队消息；旁边的 **Cancel** 则保持其不变。开始编辑前你在 composer 中输入的内容会在之后恢复。如果编辑期间该排队消息开始发送或被移除，编辑会结束：当 composer 为空时，改动的内容会移入 composer，否则会被丢弃。

<a id="commands-and-skills"></a>

## 命令与技能

输入 `/` 可调用命令，输入 `$` 可从所选环境和 provider 添加技能。在移动端，在开始 Thread 之前的 **New task** 上也可用这两者。

斜杠菜单也包含技能，除非你在高级选项中关闭 **Settings → Chat → Show skills in slash menu**。列表中只显示为该 provider 启用的技能。

添加或更改技能、插件或 MCP 服务器后，请在 web 和桌面端的命令面板中使用 **Restart agent session**。对话会继续，你的下一条消息会以新的配置重新启动 agent。

Provider 命令必须位于消息开头才会执行。T3 Code 命令（如 `/model`）和技能提及可在任意行生效。

当 provider 支持时，在现有对话中发送 `/compact` 可减少上下文占用。

单独发送 `/clear`，或从斜杠菜单中选择它，可在同一 Thread 中开启新会话。你的下一条消息会进入一个新的 provider 会话，该会话看不到之前的消息，Thread 会用 **New session** 标记新会话的开始位置。之前的消息和 diff 仍保留在 Thread 中。关闭 composer 上方的通知则可保留当前会话。

在 web 和桌面端，开启 **Settings → Appearance → Thread details** 中的 **Context window**，即可在 Thread 详情卡片中查看上下文用量。provider 报告用量后即会显示。

Claude 实例还可以为你压缩空闲的 Thread。请参阅[压缩长对话](./providers-claude.zh-CN.md#compact-long-conversations)。

<a id="goals"></a>

## 目标

使用 Codex、Claude 和 OpenCode 2.2.5 或更高版本时，发送 `/goal` 并跟上“完成”的标准，例如 `/goal all tests in packages/api pass`。agent 会跨轮次持续工作，直到它判断目标已达成。工作期间 Thread 会显示 **Goal**，Thread 末尾（移动端在 composer 上方）会显示目标及其进度的一行信息。

- 单独发送 `/goal` 可显示当前目标。`/goal clear` 会移除它。
- Codex 和 OpenCode 还支持 `/goal pause` 和 `/goal resume`。停止它们的目标会将其暂停。Codex 在工作结束但未达成目标时也会暂停。
- 停止 Claude 会结束当前轮次，但目标仍保持设置。Claude 会在你下一条消息结束时再次检查它。
- 在 agent 工作时发送新目标或 `/goal resume`，会停止当前轮次并开始该目标，除非你将其排队。`/goal clear` 和 `/goal pause` 仅在该轮次正致力于目标时才会停止它。其他目标命令会等待轮次结束。

<a id="context-in-your-message"></a>

## 消息中的上下文

你附加的上下文会出现在光标位置，作为文本中的一个标签：终端片段、来自 diff 或文件的审查批注、预览标注，或文件。你可以在标签前后输入文字，通过剪切和粘贴移动它，并像删除字符一样删除它。将鼠标悬停在标签上可查看简要详情。选择终端片段可打开其捕获的输出，选择审查批注、已选取元素或预览标注可打开完整详情。屏幕阅读器会将标签读作“终端片段，Terminal 1 第 3-4 行”等类似内容。

pull request 会显示为其图标和编号。其颜色反映附加时它是打开、草稿、已合并还是已关闭状态。选择它可查看捕获的标题和分支，然后选择 **Open pull request** 访问该 pull request。在 web 和桌面端，输入 `#` 可浏览当前项目仓库中最新的 pull request。与 Thread 关联的 pull request 来自任何仓库，会列在最前面（在精确编号匹配之后）。继续输入数字可按 pull request 编号的任意部分筛选最近列表。即使某个 pull request 比最近列表更旧，完整的编号也会直接解析。在 `#` 后输入单个单词可按文本搜索仓库中的 pull request。选择结果即可将其作为标签插入。

另一个 Thread 也可以作为上下文。输入 `@` 后跟其标题的一部分，可从同一服务器中选择一个 Thread；当 Linked environments 测试版开启时，也可从其链接的机器中选择，这些会显示机器名称。在 web 和桌面端，你还可以将 Thread 从侧边栏拖放到 composer 上；多选时会一起拖放。在任何客户端上，**Copy thread** 会复制该 Thread 的链接，粘贴到 composer 后会成为其标签。该标签显示 Thread 的当前标题，选择时将其打开。你的提示词只携带一个引用：agent 会按需读取 Thread 的历史，因此附加一个很长的 Thread 在 agent 查看之前不会有任何开销。附加 Thread 不会改动它，除非你要求，否则 agent 无法向它发送消息。

来自链接机器的 Thread，无论是选取、粘贴还是拖入的，都会保持为一个引用，agent 会在那台机器上读取它。粘贴指向其他机器上 Thread 的链接则保持为链接。从任何其他环境拖入 Thread 会附加一个保存的对话记录文件。来源环境必须已连接且为最新版本。对话记录包括拖入时可见的历史和已保存的文本上下文；之后的消息和所附文件的内容不会被复制。来源断开连接后，agent 仍可读取保存的对话记录。通常的文件附件限制仍然适用。

输入 `@` 和模型或 provider 名称的一部分（如 `@opus`），可为 agent 指定该模型，例如在委派任务时。这不会更改 Thread 的模型。可用 `:`、`/` 或 `-` 连接单词，如 `@opus:opencode`。

图片会在文本上方保留其缩略图栏，同时在你的光标处生成一个标签，这样你可以确切指明指的是哪张图片。删除图片标签会将图片保留在缩略图栏中；如果文本中仍提及该图片，移除缩略图时会先询问，然后同时移除两者。文件只以标签形式存在：删除文件的最后一个标签会将其从消息中移除。

复制含有标签的文本，并粘贴到同一 Thread 或其他 Thread 的另一份草稿中，标签会连同其所指向的内容一起带过去。图片和文件会重新从它们原来所在的环境获取；在此期间标签会显示虚线轮廓，如果无法完成，T3 Code 会告知你，并保留该标签供你移除或替换。上下文已不可用的标签也会显示相同的虚线轮廓；悬停可查看该如何处理。

使用复制按钮复制消息，或从中复制文本，会生成其他应用可读的 Markdown，其中每个标签都替换为链接。标签功能出现之前发送的较早消息仍会显示其上下文。暂存提示词会保留其标签及所指向的内容；恢复时会将它们带回。

在移动端，点击标签可查看其内容。文件引用会打开当前文件；附加的文件会显示附加到消息中的那份副本。

<a id="attached-files"></a>

## 附加的文件

在草稿或已发送的消息中选择文件标签可预览该文件。代码和 JSON 使用语法高亮；Markdown、HTML、CSV 和 TSV 提供渲染和原始视图。音频文件带有播放控件。较大的文本文件只显示有限预览；保存文件后可完整阅读。

在 web 和桌面端，文件会在对话旁边打开，其控件与工作区文件相同：带有视图切换、**Copy contents** 和 **Save file** 的标题行。在移动端，文档会在与工作区文件相同的文件界面中打开；其菜单包含 **Copy contents**、**Save or share** 和 **Open in file viewer**。图片、视频和 PDF 使用其原生查看器，其他文档格式（如 Word 或 Pages）在设备有自带查看器时会在其中打开。如果设备上没有能显示某种格式的应用，可保存或分享它以在其他地方打开。最大 50 MB 的 ZIP 在所有客户端上都会作为文件夹列表打开；在移动端，可选择其中的文件进行预览、保存或添加到聊天。

<a id="images-and-videos-in-messages"></a>

## 消息中的图片和视频

选择图片或视频附件或链接可预览它。播放支持取决于你的浏览器或设备；保存不支持的视频后可在其他应用中打开。

在 web 和桌面端，右键点击媒体可保存它或复制其路径或 URL。在移动端，长按图片或视频缩略图并选择 **Save or share**。在 iOS 上，观看全屏视频后返回缩略图即可打开此菜单。

文件链接指向环境的机器，包括你远程连接时。预览使用原始文件，即使它在工作区之外。移动或删除该文件可能会使预览失效，因此如需保留，请保存一份副本。

<a id="files-outside-the-workspace"></a>

## 工作区之外的文件

点击 agent 提供的文件链接可阅读工作区之外的报告或其他文件。这些文件以只读方式打开。工作区之外的 HTML 文件无法从相邻文件加载脚本、样式或图片。

<a id="html-and-pdf-files-in-the-file-viewer"></a>

## 文件查看器中的 HTML 和 PDF 文件

在 web 和桌面端，HTML 和 PDF 文件会以渲染后的页面打开。将 HTML 文件切换到源代码视图可阅读其标记；指向特定行的链接会自动打开源代码。HTML 预览无法访问你的 T3 Code 会话。

文件查看器通过文件扩展名识别图片、HTML 和 PDF 文件，包括文件名或文件夹名中包含 `#` 或 `?` 的情况。

在移动端，选择 PDF 附件或链接即可打开它。iOS 使用原生查看器；Android 会打开已安装的兼容文件查看器。
