<a id="devices"></a>

# Devices

Device 面板会在 thread 旁边显示一个正在运行的 iOS Simulator 或 Android Emulator，这样你可以观看 agent 验证移动端工作并自己点击设备。Agents 通过 `device_*` 工具和 `agent-device` 命令行获得同样的设备，T3 Code 会为它们配置好。

<a id="open-a-device"></a>

## 打开设备

在项目 thread 中打开右侧面板并选择 **Device**。首次使用时，面板会引导三个步骤：启动 device hub、检查 iOS 和 Android 支持，以及选择是否允许 agents 控制设备。仅仅打开面板不会下载或启动任何东西。如果 hub 已安装，设置页面会说明并复用它。

选择一个正在运行的设备来观看，或选择已停止设备旁边的 **Start** 来启动它。当你或 agent 启动设备时，面板会显示。每个设备在自己的标签页中打开。用 **+ → Device** 打开另一个，双击标签名或从上下文菜单选择 **Rename** 可重命名。只有可见的标签页会传输视频；切换标签页时两个设备都会继续运行。在工具栏中选择 **Float device over chat**，可在右侧面板显示其他内容时，用小窗口持续观看和操作设备；拖动窗口的手柄可移动，从任意边缘可调整大小，用 **Open in right panel** 可把它带回。在 **Settings → Devices** 中关闭 **Use devices** 可停止辅助进程；模拟器和 emulator 会继续运行，直到你关闭电源。

模拟器运行在托管环境服务器的机器上。iOS 需要安装了 Xcode 的 macOS。Android 需要 SDK Platform-Tools、Android Emulator 和 Command-line Tools（最新版），以及在 Android Studio 的 Device Manager 中创建的虚拟设备。T3 Code 会检测标准 SDK 位置；自定义位置请设置 `ANDROID_HOME`。面板会说明缺失的依赖。安装 SDK 工具后，重启环境服务器并刷新设备。

Android emulator 视频还需要设备宿主 PATH 上带有 libx264 编码器的 `ffmpeg`，或该主机上由 `SERVE_EMU_FFMPEG` 选择的可执行文件。如果打开 emulator 时报 ffmpeg 问题，请安装或修复该可执行文件并重试打开。更改 PATH 或 `SERVE_EMU_FFMPEG` 后，对本地设备重启环境服务器，或对 SSH 设备关闭再打开设备支持，以便运行中的工具继承新环境。物理 Android 设备和 iOS 不需要 ffmpeg。

屏幕是可交互的：点击和拖动可触摸，屏幕获得焦点时可输入，工具栏提供 Android 的 Home、Back 和 Recents，iOS 的旋转，以及关机。关闭标签页即停止观看；除非你关闭设备电源，否则它继续运行。关闭的标签页在刷新后仍保持关闭。要再次观看设备，从 **+ → Device** 中选择它。

选择 **3D view** 可检查支持的设备，同时实时屏幕仍可交互。在 iPhone Duo 上，用折叠和姿态控件改变其物理姿态，或在设备上捏合来调整铰链。把模型转到另一块屏幕会将实时显示和触摸输入切换到该屏幕。**Restore 3D view** 会让设备回到面向屏幕的位置。在受支持的 Android 折叠屏上，用屏幕旁的 **Fold device** 和 **Unfold device** 在任一视图中改变其形态。

<a id="tools"></a>

## 工具

工具栏的 **Tools** 按钮会为当前打开的设备打开一个抽屉。它显示前台 app，并允许你切换浅色和深色模式、更改文本大小、翻转无障碍设置、在屏幕上叠加无障碍元素边框、设置假位置，以及授予或撤销 app 权限。iOS 还提供 Liquid Glass、颜色滤镜、VoiceOver 和发送测试推送通知；Android 增加方向和切换网络。抽屉只显示平台能做的事，每个控件都会反映更改后从设备读回的值。

<a id="agents-and-devices"></a>

## Agents 与设备

当 agent 打开设备时，在连接到该 thread 的 web 和桌面客户端中，它会浮在聊天之上，与 agent 驱动的浏览器一样。关闭 **Settings → Browser** 中的 **Auto-show floating preview** 可改为在右侧面板标签页中打开。在移动 app 中，打开 agent 的 thread 并点击 composer 上方的设备按钮即可观看实时屏幕并控制它。在带检查器的 iOS 布局中，设备会在 thread 旁边打开。将其最大化以填满屏幕；关闭全屏视图会返回检查器。如果 thread 打开了多个设备，可在查看器中选择一个。关闭查看器会停止传输，但设备仍可供 agent 使用。设备活动也会出现在 thread 时间线中。

Agents 通过 `agent-device` 命令行驱动设备。只有在 **Agents can use devices** 开启后，T3 Code 才会安装并启动它。iOS 点击操作在首次使用时会构建一个小型测试运行器，每个服务器只需一次，耗时几分钟。授予访问权限后，请重启现有的 agent session，使其接收设备 CLI 环境。

要让 agents 远离模拟器，请在 **Settings → Devices** 中关闭 **Agents can use devices**。这会对之后启动的 agents 隐藏设备工具；你自己的 Device 面板不受影响。

<a id="remote-connections"></a>

## 远程连接

设备流会经过环境服务器，因此可在局域网、Tailscale 和 T3 Connect 上工作。实时视频需要安全页面（HTTPS 或 localhost）；在普通 HTTP 的远程 origin 上，iOS 会回退到较慢的静态图片流，Android 无法显示视频，Expo Simulators 除外。

<a id="ssh-device-hosts"></a>

## SSH 设备主机

在 Settings → Devices 中，选择应使用主机的环境，然后选择 **Add source → Machine over SSH**。输入 SSH 别名或 `user@host`，可附带身份文件和端口。这些会在环境服务器上解析，因此请使用那里可用的 SSH 配置和密钥。不支持密码提示。

主机菜单中的 **Test connection** 会在不安装任何东西的情况下检查 SSH、Node、npm 和平台工具，并对每个所选环境给出结果。解析到环境自身机器的目标会被跳过，因为它的设备已是本地的。首次列出设备时会在主机上安装固定版本的设备工具。SSH 设备主机目前需要 macOS 或 Linux。要在 Windows 机器上使用设备，请在该机器上运行 T3 Code 并连接到它的环境。Node 22.12 或更高版本以及 npm 必须可供非交互式 SSH 命令使用。T3 会检查常见的 Homebrew 和 Android SDK 位置；自定义安装需要在主机上配置相应的 PATH 和 `ANDROID_HOME` 或 `ANDROID_SDK_ROOT`。SSH 主机上的 Android 需要与环境本地相同的 SDK 工具；仅在 PATH 上有 adb 并不能启用它。Android emulator 视频需要该主机上带 libx264 的 `ffmpeg`；物理 Android 设备使用 scrcpy，不需要 ffmpeg。

配置多个主机时，选择器会按主机标识设备。连接会在中断后恢复。移除主机会关闭其设备会话，并在可达时停止其 T3 辅助进程；模拟器继续运行。

T3 提供发现、传输和控制。app 构建、安装以及到开发服务器（如 Metro）的连接需另行安排。另一台机器上的模拟器无法通过你环境的 localhost 访问 Metro，除非做转发或使用另一个可达地址。

<a id="simlock-hosts-alpha"></a>

## Simlock 主机（alpha）

[Simlock](https://incubator.callstack.com/simlock/) 可跨机器池化 iOS 模拟器和 Android emulator。如果你运行 Simlock gateway，T3 可以从它租用设备。Simlock 很新且尚未发布，因此该集成属于 alpha：它可能变化，或在使用较新 Simlock 时停止工作。T3 不安装或管理 Simlock；请自行搭建 gateway 及其 workers。它需要一个 gateway 和 workers，且由 Simlock 的 `main` 在 [6316e10](https://github.com/callstackincubator/simlock/commit/6316e10) 或更新版本构建，这是第一个支持租用方屏幕和输入的版本。

开启 **Settings → Labs → Simlock device hosts (alpha)** 和 Settings → Devices 中的 **Use devices**，然后选择 **Add source → Simlock pool** 并提供一个 **agent token**（`simlock --gateway token create --role agent`）。为每台 T3 服务器提供各自的 token：Simlock 会把使用同一 token 的所有租用都计入同一请求方，并且一次只允许一个，除非 gateway 的 `lease.maxPerRequester` 提高到主机的 **Devices at once**。该 token 用于租用设备，且只能访问自己的租用，但租用设备上的命令会在其 worker 上运行，因此请将其视作对你 workers 的 shell 访问权限。T3 会随每个请求发送它，因此请使用 HTTPS gateway URL，或仅在加密网络（如 Tailscale）上使用普通 HTTP。gateway 和 workers 需要 `capabilities.stream.enabled` 和 `capabilities.input.enabled` 才能支持实时屏幕和输入。

选择器会列出你的 workers 可以创建的型号。打开某个型号会取得一个租用；用 **Return device to the pool** 关闭它或移除主机会将其擦除后归还。面板会为正在观看的设备保持租用，上限为主机的租用限制。你可以点击、滑动、输入并按 Home，在 Android 上还可按 Back 和 Recents。Simlock 设备不提供旋转、外观、文本大小、设备工具和截图；agents 仍可通过 `device_open` 执行这些操作。在 iOS 27 模拟器上，用键盘输入无效；请点击屏幕键盘。Workers 必须运行与 T3 相同版本的 agent-device（见设备工具更新），并且 agent-device 只接受来自租用打开时所在文件夹的 app 安装，该文件夹由 `device_open` 指定。设备无法通过 localhost 访问你机器上的开发服务器；请使用其 worker 可达的地址。

<a id="device-tool-updates"></a>

## 设备工具更新

连接的 T3 服务器会在自身机器及配置的 SSH 主机上管理 device hub 和 agent 工具。所需版本会在下次使用这些工具时自动安装。在 Settings → Devices 中，选择一个版本并点击 **Check versions**，可读取已安装版本而不安装工具或启动设备。

要在远程环境获取更新的工具版本，请更新该环境的 T3 服务器。只更新浏览器或移动 app 不会更新远程服务器。离线主机会保留其已安装文件，但更新需要网络访问才能启动设备支持；T3 不会回退到旧版本。如果安装失败，请重新连接主机并使用 Retry。现有的设备和 agent 访问设置会保留。
