<a id="keyboard-focus"></a>

# 键盘焦点

命令面板打开时会保持焦点。关闭它后，焦点会回到聊天中的输入框，或其他页面上之前的控件。选择工作区聚焦命令则会移到相应区域。打开 Pull requests 会将焦点移入该页面。当面板或模型选择器打开时，数字快捷键用于选择其中的条目，而不是切换 Thread。模型快捷键在 Settings 和输入框中同样有效。要自定义这些快捷键，请参阅 [Keybindings](./keybindings.zh-CN.md)。

如果终端启动时你又回到输入状态，终端就绪后焦点仍会保留在输入框。主动打开或切换到终端仍会将焦点移到终端。

<a id="move-between-workspace-areas"></a>

## 在工作区区域之间移动

在 Web 和桌面端，按 `F6` 或 `Shift+F6` 可在 Threads 侧边栏、对话、消息输入框和可见面板之间移动。导航会循环，并恢复每个区域中上次聚焦的控件。Pull requests 有一个页面内容区域。在 Settings 中，`F6` 在分区列表和当前打开的分区之间移动。隐藏的区域会被跳过。其他对话框和表单弹窗会保持焦点；当区域命令将焦点移走时，Thread 上下文菜单会关闭。

在浏览器中，单独按 `F6` 可能会移到浏览器自身的工具栏。请改用 `mod+F6` 和 `mod+Shift+F6`（`mod` 在 macOS 上是 Command，其他平台上是 Ctrl）。**Focus Next Workspace Area** 和 **Focus Previous Workspace Area** 也在命令面板中，可在 Settings > Keybindings 中重新映射。

<a id="browse-threads"></a>

## 浏览 Thread

Tab 会依次经过每个 Thread 及其按钮。Up 和 Down 也可在 Thread 之间移动而不打开它们；Enter 打开聚焦的 Thread 或切换分组。Right 和 Left 展开与折叠分组。`F2` 重命名聚焦的 Thread。

按 `Shift+F10` 或 Context Menu 键可打开聚焦 Thread 的菜单。用方向键在其中移动，Enter 选择，Escape 关闭。

Settings 的分区列表工作方式相同：Tab 依次经过各分区，Up 和 Down 也可在分区之间移动而不打开它们，Enter 打开某个分区。
