<a id="install-t3-code"></a>

# 安装 T3 Code

T3 Code 在你的电脑上运行编码 Agent，并让你通过其桌面、Web 或移动应用控制它们。请先设置 Agent 将要工作的机器。

<a id="requirements"></a>

## 要求

启动 Thread 前，你需要一个已安装并完成认证的 Provider。你可以先启动 T3 Code，之后再配置 Provider。

<a id="command-line"></a>

## 命令行

```bash
curl -fsSL https://t3.codes/install.sh | sh
```

在 Windows 上，在 PowerShell 中：

```powershell
irm https://t3.codes/install.ps1 | iex
```

这会将 `t3` 命令安装到 `~/.local/bin`。如果该文件夹还不在你的 `PATH` 中，安装程序会提示，并针对 zsh、Linux 上的 bash 和 fish 打印一条添加它的命令。在 Windows 上，`t3` 可立即在同一个 PowerShell 窗口中使用；要在新窗口中使用，请将该文件夹添加到 `PATH`。如果已经存在一个不是由安装程序或桌面应用创建的 `t3`，它会保持原样并停止。设置 `T3CODE_CHANNEL=nightly` 可安装 nightly 通道，或用 `T3CODE_VERSION` 固定确切版本。

| 任务                      | 命令                                                                        |
| ------------------------- | --------------------------------------------------------------------------- |
| 启动服务器并打开 Web 应用 | `t3`                                                                        |
| 启动服务器但不打开浏览器  | `t3 serve`                                                                  |
| 从你的其他设备使用它      | `t3 up`（[详情](./remote-access.zh-CN.md)）                                 |
| 让它在后台持续运行        | `t3 service install`（[详情](./background-service.zh-CN.md)）               |
| 升级到最新版本            | `t3 update`                                                                 |
| 回收数据库空间            | `t3 doctor`（[详情](./background-service.zh-CN.md#reclaim-database-space)） |
| 卸载                      | `t3 uninstall`                                                              |

运行 `t3 help` 或 `t3 --help` 查看完整参考。要在新的工作目录中启动，请使用显式路径，例如 `t3 ./my-project`。仅当裸目录名已经存在时才接受它。

如果 `t3` 或 `t3 start` 报告已有服务器在运行，请运行它给出的 `t3 pair` 命令并打开配对 URL 连接到该服务器。在启动替代服务器前请先停止它，或使用不同的 `--base-dir` 启动一个独立的服务器。

要免安装试用一次 T3 Code，请改用 `npx t3@latest`（`npx` 需要 Node.js）。它会先提议安装 `t3` 命令。如果你拒绝，它会在下一个小版本再次询问，之后可用 `npx t3 install` 安装。`npx t3` 始终运行 npm 选择的版本，即使已安装了 `t3`。在 nightly 通道上，请运行你安装的 `t3`（例如 `t3 connect`），而不是 `npx t3`，后者运行最新的稳定版本。

<a id="intel-macs"></a>

### Intel Mac

Intel Mac 没有 `t3` 可执行文件（但有桌面应用）。要在其上运行服务器，请用 `vp` 从源码构建，它会提供所需的 Node 版本（[安装 vp](../operations/00_development.zh-CN.md#first-checkout)）：

```bash
git clone https://github.com/pingdotgg/t3code
cd t3code && vp i && vp run build:desktop
node apps/server/dist/bin.mjs
```

`t3 update` 和后台服务不适用于以这种方式运行的服务器；请用 `git pull` 和重新构建来更新它。

<a id="desktop-app"></a>

## 桌面应用

从 [GitHub Releases](https://github.com/pingdotgg/t3code/releases) 下载版本，或使用包管理器：

| 平台               | 安装                                                         |
| ------------------ | ------------------------------------------------------------ |
| Windows            | `winget install T3Tools.T3Code`                              |
| Windows (Scoop)    | `scoop install extras/t3code`                                |
| macOS              | `brew install --cask t3-code`                                |
| Debian、Ubuntu     | `sudo apt install ./T3-Code-*.deb`                           |
| Arch Linux         | `yay -S t3code-bin`                                          |
| Arch Linux nightly | `yay -S t3code-nightly-bin`                                  |
| Nix                | `nix profile add github:NixOS/nixpkgs/nixos-unstable#t3code` |

<a id="linux"></a>

### Linux

x86_64 和 ARM64 均可下载 AppImage 和 `.deb`。用 `uname -m` 检查你的架构：`x86_64` 请选择以 `x86_64.AppImage` 或 `amd64.deb` 结尾的文件；`aarch64` 请选择 `arm64.AppImage` 或 `arm64.deb`。

要启动 AppImage，请在下载文件夹中打开终端。将下面的 `T3-Code.AppImage` 替换为你下载的确切文件名：

```bash
chmod +x ./T3-Code.AppImage
./T3-Code.AppImage
```

`.deb` 会像其他桌面构建一样自我更新。每次更新时它会要求你的密码。如果你的桌面没有密码提示，更新会失败。请下载新的 `.deb` 并以相同方式安装。

AUR 软件包支持 x86_64 和 ARM64。请用 AUR 助手（例如 `yay -Syu`）更新 AUR 安装，而不是使用应用内更新程序。

<a id="nix-nixpkgs"></a>

### Nix（nixpkgs）

T3 Code 在 [nixpkgs](https://github.com/NixOS/nixpkgs/tree/nixos-unstable/pkgs/by-name/t3/t3code) 中维护。上面的命令从 `nixos-unstable` 安装，需要 Nix 2.30 或更高版本，并启用 `nix-command` 和 `flakes`。用 `t3code-desktop` 启动桌面应用；该软件包也包含 `t3` 命令。

在 NixOS 上，你也可以把该软件包加入系统配置，前提是使用包含 `t3code` 的 nixpkgs 修订版本：

```nix
environment.systemPackages = [ pkgs.t3code ];
```

用 `sudo nixos-rebuild switch` 应用更改。对于 Home Manager，将 `pkgs.t3code` 添加到 `home.packages` 并运行 `home-manager switch`。

用 `nix profile upgrade t3code` 更新 profile 安装。对于 NixOS 或 Home Manager，请更新配置中的 nixpkgs 输入或 channel 并重新构建。Nix 同时管理桌面应用和随附的 `t3` 命令；请用 Nix 更新它们，而不是使用应用内更新程序或 `t3 update`。

<a id="the-t3-command"></a>

### `t3` 命令

桌面应用包含 `t3` 命令行工具。新安装会在首次启动时配置它；更新后或任何时候，都可以在 **设置 → 关于** 中 **t3 command** 旁选择 **安装**。在 macOS 和 Linux 上，它会在 `~/.local/bin`（或 `~/bin`）中添加一个 `t3` 链接；在 Windows 上，它会将应用的命令文件夹添加到你的 `PATH`。之后请打开一个新终端。如果该文件夹不在你的 `PATH` 中，欢迎页或 **设置 → 关于** 中的 **添加到 PATH** 会在 shell 的启动文件中添加一行。**移除** 会把它去掉，应用不会再次添加。如果你已经有另一个 `t3`，它会保持原样。

<a id="windows-subsystem-for-linux"></a>

### Windows Subsystem for Linux

在 **设置 → 共享与访问** 中选择一个 WSL 发行版，在其中运行 Agent 和项目。请在该发行版中安装 Provider CLI。T3 Code 会自动在其中安装自己的服务器运行时；应用更新后的首次启动可能需要更长时间。

<a id="open-a-project-from-a-terminal"></a>

### 从终端打开项目

当桌面应用已在同一台机器上运行时：

```bash
t3 app
```

这会为当前目录打开一个新 Thread，必要时添加该项目。传入路径（例如 `t3 app ../my-project`）可打开其他目录。它需要桌面应用，因此仅靠独立服务器或 SSH 会话是不够的。如果该命令无法连接到应用，请启动或更新桌面应用后重试。

<a id="drop-a-folder-on-the-sidebar"></a>

### 将文件夹拖到侧边栏

从 Finder、资源管理器或文件管理器中将一个或多个文件夹拖到侧边栏。每个文件夹都会作为本机上的项目打开，与 `t3 app` 相同。拖到 Thread 上的文件仍会作为该 Thread 的附件。浏览器不共享文件夹路径，因此在 Web 应用中请改用 **添加项目**。

<a id="mobile-app"></a>

## 移动应用

从 [App Store](https://apps.apple.com/us/app/t3-code-remote-claude-more/id6787819824) 或 [Google Play](https://play.google.com/store/apps/details?id=com.t3tools.t3code) 安装 T3 Code。手机会连接到另一台机器上的服务器。请按照[远程访问](./remote-access.zh-CN.md)通过 T3 Connect 或配对 URL 连接。

Web 和桌面端的 **设置 → 关于 → 移动应用** 中也提供商店链接和二维码。商店版本同时适用于稳定版和 Nightly 服务器。测试版本是可选的：

- **iPhone 和 iPad：** TestFlight 仅限邀请。
- **Android：** 从 [Android beta 版本](https://github.com/pingdotgg/t3code/releases?q=android-beta-) 下载 APK。

如果应用在启动时崩溃，请在下一次成功启动后打开“设置 → 诊断”。它会列出过去 7 天的启动崩溃，以及商店崩溃报告所不包含的错误和组件堆栈。复制报告并粘贴到 GitHub issue 中。错误消息可能引用应用中的值，分享前请先阅读一遍。

<a id="providers"></a>

## Provider

在 Web 或桌面应用中打开 **设置 → Provider**，选择环境，然后启用你想要的 Provider。安装、登录和配置都属于该环境所在的机器，即使你是从手机或另一台电脑连接的。

| Provider           | 安装与认证                                                                                                                                               |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Codex              | [使用 ChatGPT 连接](./providers-codex.zh-CN.md#connect-with-chatgpt)，或安装 [Codex CLI](https://developers.openai.com/codex/cli) 并运行 `codex login`。 |
| Claude             | 安装 [Claude Code](https://claude.com/product/claude-code)，然后运行 `claude auth login`。                                                               |
| Cursor             | 安装 [Cursor CLI](https://cursor.com/cli)，然后运行 `agent login`。                                                                                      |
| Grok Build         | 安装 [Grok Build CLI](https://x.ai/cli)，然后运行 `grok login`。                                                                                         |
| Kiro               | 安装 [Kiro CLI](https://kiro.dev/docs/cli/)，然后运行 `kiro-cli login`。                                                                                 |
| OpenCode           | 安装 [OpenCode](https://opencode.ai)，然后运行 `opencode auth login`。                                                                                   |
| Antigravity        | 在 T3 Code 的 Provider 设置中安装并用 Google 登录。                                                                                                      |
| Pi                 | 用 Node.js 22.19 或更高版本安装 [Pi](./providers-pi.zh-CN.md#set-up-pi)，然后运行 `pi` 和 `/login`。                                                     |
| Muse Code          | 在服务器上安装 [Muse Code](https://dev.meta.ai/docs/muse-code)，运行 `muse login`，然后在设置 → Provider 中启用它。                                      |
| fx                 | 用 `curl -fsSL https://fx.sh/setup.sh \| bash` 安装 [fx](https://fx.sh)，然后运行 `fx login`。                                                           |
| ACP Registry Agent | 从 **设置 → Provider → 添加 Provider → 显示更多** 添加 GitHub Copilot 和其他 [ACP Agent](./providers-acp.zh-CN.md#add-an-agent)。                        |

Provider CLI 必须位于服务器的 `PATH` 中。如果 T3 Code 找不到某个 CLI，请在 Provider 设置中设置其 **二进制路径**，尤其是在使用版本管理器时。Cursor 的可执行文件是 `cursor-agent`，尽管其登录命令是 `agent login`。通过 ChatGPT 连接的 Codex 和 Antigravity 可以使用其托管运行时，而无需 `PATH` 条目。

当某个 Provider 版本与你的版本存在已知兼容性问题时，T3 Code 会发出警告。请在该环境的 **设置 → Provider** 中查看推荐版本或版本范围。当其包管理器支持安装特定版本时，可以在那里安装推荐版本。否则，请在该环境的机器上使用 Provider 的安装程序。未列出的版本尚未经过验证。

当 Provider CLI 落后于其最新版本时，其 Provider 卡片会显示可用版本。**立即更新** 会运行拥有该 CLI 的安装程序（Homebrew、mise，或全局 npm、pnpm、Yarn、Bun、Volta 或 Vite+ 安装），如果 T3 Code 无法判断，则运行该 CLI 自己的更新命令。T3 Code 无法识别的 Claude、Codex 和 OpenCode 安装仍需手动更新：请通过你使用的安装程序更新它们。只有当 Provider 的二进制路径是 mise shim 或位于该工具的 `installs/<tool>/latest` 链接下，并且你的 mise 配置将某工具指定为 `latest` 时，T3 Code 才会为该工具运行 `mise upgrade`；固定版本或指向某个版本目录的路径请自行通过 mise 更新。用 Nix 安装的 CLI 请通过 Nix 更新。Cursor 和 Antigravity 会随 T3 Code 一起更新。Homebrew 和 Chocolatey 安装会与其包管理器提供的版本比较，后者可能落后于 npm 版本；通过 Chocolatey 安装的 Claude 请用 Chocolatey 更新。

Antigravity 和通过 ChatGPT 连接的 Codex 的托管运行时会先安装 T3 Code 测试过的版本。当 T3 Code 发现更新的兼容版本时，其 **设置 → Provider** 中的设置会提供更新。

要为单独的账户或配置添加另一个 Provider 实例。每个实例可以有自己的环境变量，例如 API key 或自定义 base URL。将秘密值标记为敏感；保存后，T3 Code 不会显示其原始值。

有关特定 Provider 的设置和账户，参见 [Codex](./providers-codex.zh-CN.md)、[Claude](./providers-claude.zh-CN.md)、[OpenCode](./providers-opencode.zh-CN.md)、[Antigravity](./providers-antigravity.zh-CN.md)、[Kiro](./providers-kiro.zh-CN.md)、[Pi](./providers-pi.zh-CN.md)、[Muse Code](./providers-muse.zh-CN.md)、[fx](./providers-fx.zh-CN.md) 和 [ACP Registry Agent](./providers-acp.zh-CN.md)。

<a id="provider-check-timeouts"></a>

### Provider 检查超时

如果某个 Provider 在其 CLI 中可用，但 T3 Code 在检查时报告超时，请在 T3 服务器的环境中允许更长时间。例如，为 Codex 和 Claude 的就绪检查设置 60 秒：

```bash
T3CODE_CODEX_PROBE_TIMEOUT_MS=60000 T3CODE_CLAUDE_PROBE_TIMEOUT_MS=60000 t3 serve
```

对于远程环境，请在运行 T3 服务器的机器上设置这些变量。将它们保留在你的启动器或服务配置中，以便在更新后仍然有效，然后重启服务器。对于 systemd，请在 service override 的 `[Service]` 下添加 `Environment=T3CODE_CODEX_PROBE_TIMEOUT_MS=60000`，重新加载 systemd，并重启服务。Provider 实例也可以在设置 → Provider 中设置自己的覆盖值。

每个变量都会延长该 Provider 就绪探测的时限；默认已经更长的阶段会保留其默认值。有多个阶段的 Provider 总共可能需要超过单个时限的时间。值必须是小于或等于 2147483647 的整数毫秒；未设置或无效的值会保留默认值。

| Provider           | 环境变量                               |
| ------------------ | -------------------------------------- |
| Codex              | `T3CODE_CODEX_PROBE_TIMEOUT_MS`        |
| Claude             | `T3CODE_CLAUDE_PROBE_TIMEOUT_MS`       |
| Cursor             | `T3CODE_CURSOR_PROBE_TIMEOUT_MS`       |
| Antigravity        | `T3CODE_ANTIGRAVITY_PROBE_TIMEOUT_MS`  |
| Grok               | `T3CODE_GROK_PROBE_TIMEOUT_MS`         |
| Kiro               | `T3CODE_KIRO_PROBE_TIMEOUT_MS`         |
| fx                 | `T3CODE_FX_PROBE_TIMEOUT_MS`           |
| Pi                 | `T3CODE_PI_PROBE_TIMEOUT_MS`           |
| Muse Code          | `T3CODE_MUSE_PROBE_TIMEOUT_MS`         |
| OpenCode           | `T3CODE_OPENCODE_PROBE_TIMEOUT_MS`     |
| ACP Registry Agent | `T3CODE_ACP_REGISTRY_PROBE_TIMEOUT_MS` |

更长的时限也会让停滞的检查需要更长时间才被报告。这些覆盖值涵盖就绪检查和发现，包括 OpenCode 服务器启动。用量和配置增强保留其自身较短的限制。turn 执行、包安装、更新检查和关闭限制保持现有行为。

<a id="next-steps"></a>

## 下一步

- [使用 Thread](./thread-sidebar.zh-CN.md)：启动任务并组织并行工作。
- [权限模式](./permission-modes.zh-CN.md)：选择 Agent 在行动前何时询问。
- [远程访问](./remote-access.zh-CN.md)：从另一台设备连接。
- [在后台运行](./background-service.zh-CN.md)：让主机保持可用。
- [更新 T3 Code](./updating.zh-CN.md)：更新应用和已连接的服务器。
- [托管策略](./managed-policy.zh-CN.md)：为机器上的所有人配置 T3 Code。
