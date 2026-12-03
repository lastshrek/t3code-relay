<a id="appearance-and-themes"></a>

# 外观与主题

在 web 和桌面端，打开 **Settings → Appearance** 选择主题，并跟随系统外观或保持浅色/深色模式。要为浅色和深色模式使用不同主题，请在每个主题中选择相应的预览。外观偏好分别保存在每个设备或浏览器上。

在 web 和桌面端，使用命令面板中的 **Change theme** 可在不离开聊天的情况下选择主题。在 macOS 上按 **Cmd+Option+A**，在 Windows/Linux 上按 **Ctrl+Alt+A** 可直接打开主题选择器。使用命令面板中的 **Change appearance** 可独立于主题选择 System、Light 或 Dark。在 macOS 上按 **Cmd+Option+Shift+A**，在 Windows/Linux 上按 **Ctrl+Alt+Shift+A** 可在这些模式间循环。在 **Settings → Keybindings** 中自定义这些快捷键。

在移动端，打开 **Settings → Appearance**。移动端有自己的主题以及文本、代码和终端偏好设置。它不跟随环境主题或默认值。

在 Android 12 或更高版本上，在 Appearance 中选择 **Material You** 主题即可使用来自你壁纸的颜色。选择其他主题会替换这些颜色。与其他主题一样，Material You 可以分别为浅色和深色外观选择。除非你已在 Appearance 中关闭，Android 默认使用 **Material You Layout**。它会独立于所选主题改变形状、间距和控件。

<a id="composer-context"></a>

## Composer 上下文

对于由 Git 托管的项目，当你创建 thread 时，分支和 worktree 控件会显示在 composer 下方。当你发送第一条消息后，composer 停靠时这些控件会收起。

开启 **Composer context** 可在 thread 启动后仍保持这些控件可见。此偏好适用于 web 和桌面客户端。

<a id="math"></a>

## 数学公式

在 **Settings → Appearance** 中开启 **Render math**，即可在 web、桌面和移动端的消息及 Markdown 预览中排版 LaTeX。它会在代码之外识别 `$…$`、`$$…$$`、`\(…\)` 和 `\[…\]`。围栏的 `math` 代码块也会渲染。公式在表格中也能使用，包括绝对值符号。`$5 and $10` 这样的金额会保持为文本；写 `\$` 可让其他美元符号按字面保留。过宽的公式会水平滚动，而周围文本会换行。复制公式或导出表格会保留 TeX。

composer 会让 TeX 源码保持可编辑，包括启用富文本时。Render math 偏好分别保存在每个设备上。

<a id="motion"></a>

## 动效

主侧边栏、右侧面板和终端抽屉默认立即打开和关闭。将 **Panel animations** 滑块移到 0 ms 以上可添加动效，最高 400 ms，除非你的操作系统启用了减少动态效果。在 threads 之间切换时，始终直接切换到所选 thread 的面板状态，而不重放其过渡动画。

<a id="custom-themes"></a>

## 自定义主题

在 web 和桌面端，选择 **Create theme** 可调整配色方案，或导入 T3 Code 或 VS Code 主题。主题编辑器的取色器可让你选择 app 的某个区域来找到要更改的颜色。将主题导出为 JSON 即可分享。

<a id="custom-css"></a>

### 自定义 CSS

对于配色无法实现的更改，请在主题编辑器中打开 **Custom CSS**。CSS 随主题一起保存，在 web 和桌面端于 T3 Code 自身样式之后生效，并包含在导出中。使用 `.dark` 或 `:root:not(.dark)` 可针对某一种外观。

自定义 CSS 无法加载文件。`@import`、`image-set()` 和 `url()` 会被忽略，但带有 `data:` 地址或 `#id` 的 `url()` 除外。这可防止导入的主题将你屏幕上的内容发送到其他网站。对于全尺寸图片，请使用[背景图片](#background-image)。

app 中的类名会在各版本之间变化。要写出持续有效的规则，请针对 `data-slot` 和其他 `data-` 属性，例如 `[data-chat-header]` 或 `[data-slot="button"]`。

如果某条规则隐藏了你需要的内容，请在服务器上运行 `t3 theme set t3-chat` 切换到内置主题，或在 macOS 上按 **Cmd+Option+A**、在 Windows/Linux 上按 **Ctrl+Alt+A** 选择其他主题。

<a id="ask-an-agent"></a>

### 让 agent 来做

与服务器位于同一台机器上的 agent 可以为你重新设计 T3 Code。让它更改外观，例如“让 T3 Code 的聊天标题栏更高”或“给 T3 Code 一个 solarized 主题”。它会发布一个包含颜色和 CSS 的[环境主题](#environment-themes)，该服务器的 web 和桌面客户端会切换到它。它还可以把它们切换为浅色、深色或系统模式。该 thread 必须在 **Full access** 下运行。让 agent 设置一个内置主题即可撤销。

<a id="environment-themes"></a>

## 环境主题

环境主题和默认值来自为你的 web app 提供服务的服务器，或桌面 app 的主本地环境。当桌面 app 的本地环境关闭时，只要 app 连接到同一台机器上的[后台服务](./background-service.zh-CN.md)，它们就来自该服务。app.t3.codes 及其他连接不使用它们。

在 **Settings → Appearance** 中选择已发布的主题，即可在服务器更新其配色时跟随。**Duplicate** 会创建一个你可以编辑的独立副本。具有相同 ID 的已保存自定义主题优先。如果服务器停止发布所选主题，T3 Code 会回退到其标准主题。

在服务器上运行以下命令可设置默认值并让连接的客户端切换：

```bash
t3 theme set nightfall
```

离线客户端会在重新连接时应用它。每个客户端只应用该设置一次；之后选择其他主题会一直生效，直到下一次 `t3 theme set`。再次运行命令可重新应用它，即使名称未变。

`t3 theme clear` 会移除默认值而不改变任何人的当前主题。`t3 theme show` 会列出默认主题和已发布的主题。

<a id="publish-a-theme"></a>

### 发布主题

将从 T3 Code 导出的主题保存为服务器上 `~/.t3/userdata/themes/` 中的文件，或自定义状态目录下的 `themes` 目录。文件名提供主题 ID：`nightfall.json` 可通过 `t3 theme set nightfall` 选择。更新颜色时请保持文件名不变。不要使用 `system`、`light`、`dark` 或内置主题的 ID。

对于生成配色方案的集成，这种更简短的格式也可以：

```json
{
  "name": "Nightfall",
  "appearance": "dark",
  "canvas": "#1a1b26",
  "accent": "#7aa2f7",
  "colors": {
    "terminalSelection": "#292e42",
    "error": "#f7768e"
  }
}
```

将 `appearance` 设为 `light` 或 `dark`，并为 `canvas` 和 `accent` 提供十六进制颜色。T3 Code 会生成其余部分。可选的 `colors` 覆盖项使用主题编辑器高级视图中的名称。可选的 `css` 字符串会添加[自定义 CSS](#custom-css)。

将更新写入临时文件，然后重命名到位，这样客户端永远不会读取到不完整的主题。无效文件不会被发布。

<a id="background-image"></a>

### 背景图片

已发布的主题可以有全尺寸背景图片。让 agent 来做，例如“使用 ~/Pictures/wallpaper.jpg 作为 T3 Code 的背景”，或者将一个不超过 16 MB 的 JPEG、PNG 或 WebP 文件保存在主题文件旁边：`nightfall.json` 旁边放 `nightfall.jpg`。主题的 CSS 决定图片的显示位置：

```css
[data-workspace-area="conversation"] {
  background: var(--theme-background-image) center / cover no-repeat;
}
```

删除图片文件即可移除它。
