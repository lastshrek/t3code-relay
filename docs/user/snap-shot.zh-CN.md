<a id="snapshots"></a>

# SnapShot

SnapShot 会截取你正在使用的窗口，并把它附加到当前草稿。附件带有应用名和窗口标题，在可用时还包括应用图标和窗口的辅助功能数据（其控件、文本及它们在图像中的位置）。agent 可以用这些数据来推理截图内容。

SnapShot 默认关闭，在 macOS、Windows 和带 Wayland 的 Linux 上的桌面应用中可用。不支持 X11 会话。

<a id="turning-it-on"></a>

## 开启

打开 **Settings** > **SnapShots** 并开启该功能。设置有两步：允许捕获，然后选择快捷键。每一步只显示你的桌面需要的内容。**Finish later** 会重新关闭捕获，但保留你已经安装的任何内容，这样你可以从上次中断处继续。

- **macOS** 在设置期间请求屏幕录制权限。只有当 **Include app text** 开启时才请求辅助功能权限。
- **Windows** 无需设置或权限。
- **Linux** 取决于你的桌面。参见 [Linux 桌面](#linux-desktops)。

关闭捕获会释放快捷键。它不会卸载你安装的助手或扩展。

<a id="taking-a-capture"></a>

## 截图

切换到想要的窗口并按下快捷键。macOS 和 Windows 上的默认快捷键是同时按下两个 Shift 键。T3 Code 会把图像附加到草稿并把自己置于前台。如果没有打开 Thread，它会在当前项目中启动一个草稿。

当 T3 Code 位于前台时按快捷键会截取 T3 Code 自身。

待处理的截图会保留在磁盘上，直到附件保存到草稿中，因此中途关闭应用后截图仍会保留，并在下次启动时附加。因图像过大而被拒绝的截图会被丢弃。

<a id="changing-the-shortcut"></a>

## 更改快捷键

在 Settings 中选择快捷键，按下新的组合键，然后 **Save**。在 macOS 和 Windows 上，你可以使用修饰键对，例如 Command+Command 或 Ctrl+Ctrl，也可以使用组合键。T3 Code 会拒绝与自身快捷键冲突或被操作系统保留的快捷键。

在 Linux 上，请选择组合键；不支持修饰键对。在 Niri 和 Hyprland 上，快捷键保存在你的 compositor 配置中，因此 **Change shortcut** 会重新打开设置以查看更改。

<a id="include-app-text"></a>

## 包含应用文本

**Include app text** 控制截图是否包含窗口的辅助功能数据。关闭它则只附加截图。在 macOS 上，这也会去掉辅助功能权限要求。

可用性取决于应用。某些应用只暴露其窗口控件，而不暴露文档或终端内容。如果某个应用响应缓慢，T3 Code 会只附加截图而不等待数据。

在 GNOME 上，浏览器可能需要在桌面的辅助功能设置中启用应用辅助功能，才会暴露文本。启用后请重启浏览器。

附件中应用名旁边的图标表示是否包含了辅助功能数据。选择它可查看捕获到的内容。

<a id="sound-flash-and-animation"></a>

## 声音、闪光与动画

Settings 控制捕获声音、被捕获窗口上的短暂闪光，以及把图像飞入草稿的动画。每一项都可以独立关闭。操作系统的减少动态效果设置也会禁用该动画。

<a id="linux-desktops"></a>

## Linux 桌面

SnapShot 在 Wayland 会话上可用。每个桌面提供不同的捕获方式，设置会指出你当前的桌面并只显示它需要的内容。偏好设置会跨桌面保留，但每个桌面的助手和快捷键批准是独立的。

**GNOME。** 在设置期间安装捆绑的 **T3 Code SnapShots** 扩展。它按用户安装、离线安装，不需要管理员密码。首次安装后请注销并重新登录，让 GNOME 发现它，然后从设置或 GNOME 的 Extensions 应用中启用它。如果 GNOME 已禁用所有用户扩展，请先在那里打开它们。在 GNOME 的 Extensions 应用中禁用或移除该扩展即可撤销访问。

**KDE Plasma 6.** 在设置期间安装捆绑的捕获助手；无需注销。如果快捷键没有触发，请在 **System Settings** > **Keyboard** > **Shortcuts** 下检查 T3 Code。如果某个使用 Shift 加数字的快捷键在你的键盘布局上不起作用，请改用字母组合键。在 **Manage capture** > **Access** > **Advanced** 中移除该助手。

**Hyprland 和 Omarchy。** 在设置期间安装捆绑的助手，然后选择快捷键并选中 **Review changes**。T3 Code 会显示它将对你的 Hyprland 配置做的确切更改。**Save shortcut** 只写入该更改、保留备份并重新加载 Hyprland。如果出现屏幕共享提示，请为该助手批准。在 Omarchy 上，请在自己的配置中绑定，而不是使用附带的默认值。某些 Hyprland 版本在捕获被阻止时会返回一张“access denied”图像而不是报错；请检查该助手的屏幕共享权限。

**Niri.** 选择快捷键并选中 **Review changes**。T3 Code 会显示它将添加到 Niri 配置中的确切绑定，验证结果、保留备份，并在你批准时保存。Niri 会自行重新加载配置。该绑定需要 `gdbus` 命令，它通常是发行版 GLib 工具的一部分。从配置中移除该行即可释放该按键。

**其他 Wayland 桌面。** 当桌面的截图门户能捕获活动窗口时，T3 Code 会使用它。否则 Settings 会显示 **Manual capture only**，快捷键会打开桌面的窗口选择器。选择器捕获不包含辅助功能数据。

在 Wayland 会话中通过 XWayland 运行的应用仍然可以被捕获。
