<a id="keybindings"></a>

# 快捷键

在 Web 和桌面端的 **设置 → 快捷键** 中自定义快捷键。该页面还会列出你的版本中可用的命令 ID 和默认值。

要将某个默认快捷键让给另一条命令，请从其行的操作菜单中选择 **取消分配**。**恢复默认** 会将其还原。

<a id="composer-controls"></a>

## Composer 控件

`mod+shift+d` 会在获得焦点的编辑器或 composer 中开始听写，再次按下则结束；`Esc` 会丢弃录音。在 **Composer: Start or Finish Dictation** 下更改该组合键，并在 **设置 → 语音** 中更改按住或切换行为。参见 [语音输入](./voice-input.zh-CN.md)。

在 **设置 → 聊天 → 发送快捷键** 中，选择 Enter 发送、多行提示词需要 `mod+Enter`，还是始终需要 `mod+Enter`。`Shift+Enter` 会插入新行。这适用于桌面宽度下的 Web 和桌面端 composer。

**后续行为** 选择 Agent 运行时使用 Queue 还是 Steer。用 `mod+Enter` 可对单条消息执行相反的操作，即使发送快捷键需要修饰键。`mod+Alt+Enter` 会发送，让该 Thread 在后台继续运行，并打开一个新的 Thread composer。在新 Thread 中，`mod+Enter` 执行相同操作。在 **设置 → 快捷键** 中，通过 **Composer: Opposite Queue or Steer Action**、**Composer: Start in Background** 或 **Composer: Send and Start New Thread** 更改这些快捷键。这些绑定优先于发送快捷键。点击发送按钮会使用配置的后续行为。

当 Thread 有排队的消息时，`mod+Shift+Enter` 会在 turn 运行时将第一条作为 steer 发送，或在 Thread 停止时作为新 turn 发送。在快捷键中通过 **Queue: Send First Queued Message** 更改。

用 `mod+shift+m` 选择模型，`mod+shift+h` 选择主机。要让新 Thread 切换到下一台机器而不是打开菜单，请在快捷键中绑定 **Composer: Cycle Host**。它没有默认快捷键。用 `mod+shift+e` 调整 effort，`mod+shift+a` 调整权限，`mod+shift+x` 调整工作区，`mod+shift+g` 调整 Git branch。工作区菜单包含当前 checkout、新 Worktree，以及可用的上一个 Worktree。用 `mod+shift+l` 可直接复用上一个 Worktree。

要不打开选择器就将 effort 调整一级，请在快捷键中绑定 **Composer: Increase Effort** 和 **Composer: Decrease Effort**。两者默认都未绑定。增加会从最高级回绕到最低级，减少会从最低级回绕到最高级。

在模型选择器中，在空搜索字段中按 Left 或 Shift+Tab 可进入 Provider 列表。用 Up/Down 移动，用 Enter 选择。Right 返回模型搜索。在搜索末尾按 Right 会进入高亮模型的 effort 等级，Left 返回。选择模型后选择器会保持打开并显示其 effort。`mod+shift+up` 和 `mod+shift+down` 可直接切换 Provider 并清除搜索。这些 Provider 快捷键也可以在设置中更改。

这些快捷键在获得焦点的 Web 或桌面客户端中运行。`mod` 在 macOS 上是 Command，在 Windows 和 Linux（包括 GNOME、KDE Plasma、Niri 和 Hyprland）上是 Ctrl。如果自定义桌面快捷键占用了相同的键，请在设置中选择另一个绑定。

<a id="copy-pull-request-references"></a>

## 复制 pull request 引用

当右侧面板或 Pull requests 页面中打开了一个 PR 时，用 `mod+shift+c` 复制其 URL，用 `mod+shift+k` 复制带 `#` 前缀的编号。两者都可在设置中更改。搜索 “Copy Link or Thread” 或 “Copy Number”。它们会复制选中的 PR，不会影响终端输入。没有 PR 时，`mod+shift+c` 会复制 Thread 本身，粘贴到 composer 中会成为 Thread chip。

<a id="find-in-a-diff"></a>

## 在 diff 中查找

点击 Diff 面板或 pull request 的 Code 标签页中的某个 diff，然后按 `mod+f` 搜索其中的所有文件，包括折叠的文件和隐藏在变更之间的未变更行。Enter 和 `Shift+Enter` 在匹配项之间移动，折叠文件中的匹配项会展开该文件。Escape 关闭搜索。此快捷键不可配置。非常大的未提交 diff 会在滚动时加载文件，查找只搜索已加载的文件。

<a id="ipad"></a>

## iPad

使用外接键盘时，用 `Cmd+1` 到 `Cmd+9` 打开前九个显示的 Thread。快捷键遵循当前的列表筛选和排序。`Cmd+K` 打开命令面板，可搜索命令、项目和 Thread。用方向键和 Return 选择结果，或用 `Cmd+1` 到 `Cmd+9` 直接选择。Escape 或 `Cmd+K` 关闭面板。以 `>` 开头搜索只显示操作。

在新 Thread 中，`Cmd+Shift+H` 会将草稿移到下一台机器。

在 composer 中，Return 发送，`Shift+Return` 插入新行。turn 运行时，`Cmd+Return` 会用相反的后续操作发送。要让 Return 改为插入新行，请在 设置 → 键盘 中更改 Return 键行为；此时 `Cmd+Return` 用于发送。

<a id="android"></a>

## Android

使用外接键盘时，composer 对 Return 的处理与 iPad 相同，只是用 `Ctrl` 代替 `Cmd`。屏幕键盘的 Return 始终插入新行。

<a id="edit-the-configuration-file"></a>

## 编辑配置文件

快捷键位于环境所在机器上，默认在 `~/.t3/userdata/keybindings.json`。你可以直接编辑该文件。它是一个由规则组成的 JSON 数组：

```json
[
  { "key": "mod+g", "command": "terminal.toggle" },
  { "key": "mod+shift+g", "command": "terminal.new", "when": "terminalFocus" }
]
```

T3 Code 会用默认规则创建该文件，并在后续启动时添加新的默认规则。新默认规则不会替换你自定义的命令。如果新默认规则与你的某个快捷键重叠，[规则顺序](#precedence) 决定哪一个生效。无效规则会被忽略；如果文件无法解析，T3 Code 会使用默认规则。

<a id="rule-shape"></a>

## 规则结构

每条规则都需要一个 `key` 快捷键和一个 `command` ID。可选的 `when` 表达式会限制它何时生效。

项目脚本使用 `script.{id}.run`，例如 `script.test.run`。

<a id="key-syntax"></a>

## 按键语法

用 `+` 连接修饰键和按键，例如 `mod+shift+d` 或 `ctrl+l`。`mod` 在 macOS 上表示 Command，在其他平台上表示 Control。其他修饰键有 `cmd` / `meta`、`ctrl` / `control`、`alt` / `option` 和 `shift`。

<a id="when-conditions"></a>

## when 条件

可用的上下文键有 `terminalFocus`、`terminalOpen`、`previewFocus`、`previewOpen`、`rightPanelOpen`、`modelPickerOpen`、`usagePageOpen`、`composerFocus`、`draftThreadRoute`、`turnRunning`、`composerEmpty`、`editableFocus`、`isWeb` 和 `isDesktop`。在 Thread 中，其右侧面板打开时 `rightPanelOpen` 为 true；默认的 `mod+t` 用它打开面板的新标签页菜单。`draftThreadRoute` 在草稿 Thread（包括恢复的草稿）上为 true，直到首次发送。`composerEmpty` 在 composer 没有文本、附件或上下文，且不在编辑排队消息或回答问题时为 true。`editableFocus` 在文本字段、composer 或其他编辑器获得键盘输入时为 true。`isWeb` 在浏览器标签页中为 true。`isDesktop` 在桌面应用中为 true。未知的键求值为 `false`。

`mod+1` 到 `mod+9` 会跳转到前九个 Thread，在模型选择器打开时则跳转到模型。模型选择器打开时不会执行 Thread 跳转。这些默认规则使用 `isDesktop`，以免抢占浏览器的标签页切换快捷键。如果你希望在浏览器中也有相同的跳转，可在设置中移除该条件。

用 `!` 表示非，`&&` 表示与，`||` 表示或，并用括号组合：

```json
{ "key": "mod+j", "command": "terminal.toggle", "when": "terminalOpen && !terminalFocus" }
```

<a id="find-in-the-current-thread"></a>

## 在当前 Thread 中查找

`chat.find` 会在活跃 Thread 中搜索对话消息和提议的计划。输入查询会搜索整个 Thread，包括更早的消息。Thread 搜索需要服务器支持；请更新较旧的服务器以启用它。搜索失败时选择 **重试**。在终端和预览之外，它默认为 `mod+f`。按 **Enter** 或 **Shift+Enter** 在匹配项之间移动，按 **Escape** 关闭查找。

<a id="find-on-a-browser-page"></a>

## 在浏览器页面中查找

`preview.find`（浏览器获得焦点时的 `mod+f`）会在桌面应用中搜索打开的页面。它也在浏览器的 **⋮** 菜单和命令面板中。自己处理 `mod+f` 的页面（例如代码编辑器）会保留自己的查找功能。请在这些页面中使用 **⋮** 菜单访问浏览器的查找。流式浏览器标签页和 Web 浏览器中的 T3 Code 不支持它。

<a id="precedence"></a>

## 优先级

键和条件都匹配的最后一条规则生效，即使它属于另一条命令。如果多条规则共享一个快捷键，请把更具体的规则放在通用规则之后。

<a id="commands-with-special-behavior"></a>

## 有特殊行为的命令

`thread.stop` 会中断获得焦点的 Thread 中正在运行的 turn。它没有默认快捷键；请在 **设置 → 快捷键** 中分配一个。

`thread.regenerateTitle` 会为获得焦点的 Thread 生成一个新标题，就像 Thread 菜单中的 **重新生成标题**。它没有默认快捷键。

`thread.undo`（默认为 `mod+z`）会撤销侧边栏底部通知中显示的操作，例如取消置顶、处理完毕、延后、归档或丢弃草稿。相同类型的连续操作会一起撤销。最新操作后通知会保留五秒。操作刚完成时，该快捷键即使在文本字段（如 composer）中也有效。一旦你输入或按下其他键，该字段就会恢复自己的撤销。终端始终保留其原生快捷键。

`navigation.back`（默认为 `mod+[`）和 `navigation.forward`（`mod+]`）会像浏览器的后退和前进按钮一样，在你访问过的页面之间移动。

当项目不止一个时，`chat.new` 可能会要求你选择项目。`chat.newLocal` 会跳过该选择器。两者都使用你的[新 Thread 默认设置](./thread-sidebar.zh-CN.md#start-a-thread)。`chat.newWithoutProject`（`mod+alt+n`）会启动一个[没有项目的 Thread](./thread-sidebar.zh-CN.md#start-without-a-project)。

<a id="reserved-shortcuts"></a>

## 保留的快捷键

在桌面应用中，`mod+w` 会关闭获得焦点的终端或活动的右侧面板标签页。当没有可关闭的内容时，它什么也不做；它绝不会关闭窗口。在浏览器中，`mod+w` 会关闭浏览器标签页；请将 `rightPanel.close` 和 `terminal.close` 重新绑定到一个可用的快捷键，例如 `alt+w`。

`mod+shift+t` 会按关闭顺序重新打开应用中上次关闭的标签页，包括文件、diff、pull request、浏览器和设备。浏览器会以全新的会话打开，没有旧的页面历史。无痕标签页可以重新打开，直到你重新加载或退出应用。此快捷键不会撤销已删除的工作。浏览器也会用它重新打开浏览器标签页；如果浏览器先占用了它，请在设置中选择另一个绑定。

许多默认规则包含 `!terminalFocus`，以免拦截终端输入。如果要获得相同的行为，请在重新映射时保留该条件。`sidebar.toggle` 绝不会从获得焦点的终端夺取 Ctrl 组合键，因此 tmux 的 `Ctrl+B` 前缀可以传到终端。在 macOS 上，`Cmd+B` 仍会在那里切换侧边栏。

<a id="desktop-quit-shortcut"></a>

## 桌面端退出快捷键

在 macOS 上使用 `Cmd+Q`，在 Windows 和 Linux 上使用 `Ctrl+Q`。在默认的 **按住** 模式下，按住 1.2 秒或在 500 毫秒内按两次。按住需要键盘重复；如果禁用了重复，请使用两次按下或应用菜单。

将 **设置 → 常规 → 确认 → 退出快捷键** 改为 **直接** 可按一次退出，或改为 **双击** 则只能按两次退出。从应用菜单选择 **退出** 始终会立即退出。
