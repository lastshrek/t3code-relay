<a id="development"></a>

# Development

<a id="first-checkout"></a>

## 首次 checkout

安装 [Vite+](https://viteplus.dev/guide/)（`vp` 提供 `package.json` 中固定的 Node 版本）：

```sh
curl -fsSL https://vite.plus | bash
# Windows PowerShell: irm https://vite.plus/ps1 | iex
```

在 Windows 上，克隆时启用长路径，以便 `.repos/` 能干净地 checkout：

```powershell
git clone -c core.longpaths=true https://github.com/pingdotgg/t3code.git
```

从仓库根目录：

```sh
vp i
vp run dev
```

打开 dev runner 打印的配对 URL（裸 origin 无法为新浏览器做认证）。更喜欢容器？参见 [Dev container](./01_devcontainer.zh-CN.md)。

<a id="forge-mirror-optional"></a>

## Forge 镜像（可选）

GitHub 是唯一事实来源；[source.tanstack.com/@pingdotgg/t3code](https://source.tanstack.com/@pingdotgg/t3code) 是用于并行 agent 工作的双向镜像：

```sh
git remote set-url origin https://source.tanstack.com/@pingdotgg/t3code.git
git remote add github https://github.com/pingdotgg/t3code.git
src auth login --web && src auth setup-git
```

当 `origin` 指向镜像时，用 `src` 代替 `gh`。合入 `main` 的 PR 仍在 GitHub 上合并，且不同 forge 的编号可能不同——在发往 GitHub 的文本中使用 GitHub 的编号。

<a id="running-dev-servers"></a>

## 运行 dev servers

- `vp run dev`（server + web）、`vp run dev:desktop`（Electron）、`vp run dev:server`、`vp run dev:web`。移动端参见 [apps/mobile/README.md](../../apps/mobile/README.md)。
- 在任务名之后直接传递参数（例如 `vp run dev --home-dir /tmp/t3code-dev`、`--browser`）。
- **状态与端口：** 链接的 worktrees 默认使用 `<worktree>/.t3/userdata`（优先于 `T3CODE_HOME`），并在首次启动时从 `~/.t3/userdata/statev2.sqlite` 的只读快照播种（当大小不超过 500 MiB 时）（`--no-seed` 或 `T3CODE_DEV_SEED=0` 可跳过；`vp run migrate-dev-db` 手动刷新）。普通克隆和主 checkout 默认使用 `~/.t3/dev`。绝不要将 dev server 指向 `~/.t3/userdata`。从 `[dev-runner]` 输出读取实际端口（`T3CODE_PORT_OFFSET` / `T3CODE_DEV_INSTANCE` 可覆盖）。
- **资源监控：** 首次启动时会通过 Cargo 构建 `native/resource-monitor`（若缺失）；没有 Rust 时，dev 会在没有进程遥测的情况下启动。
- **共享：** `vp run dev --share` 通过 Tailscale 暴露 web 端口并打印配对 URL。加上 `--built` 可通过 `vp build --watch` 提供 `apps/web/dist`（无 HMR，在慢速链路上更快）。在 dev 中绝不要设置 `VITE_HTTP_URL` 或 `VITE_WS_URL`——Vite 以单源代理 `/api` 和 `/ws`。
- **启动性能分析：** `vp run profile:startup` 采集 Node 进程最初 20 秒的数据，保存到 `.t3/startup-profiles/<timestamp>`。

<a id="replay-provider"></a>

### Replay provider

`vp run dev` 会注册 `Replay (dev)`（[dev-replay-agent.ts](../../apps/server/scripts/dev-replay-agent.ts)），这是一个本地 ACP agent，可流式播放录制的对话记录，而不调用付费模型。在 `SCENARIOS` 下添加场景，指向通用 ACP fixture（`registry_transcript.ndjson`）或 `apps/server/scripts/dev-replay` 中的文件。

<a id="reusable-dev-credential"></a>

### 可复用的 dev 凭据

只在每个服务都可信的主机名上使用（浏览器在同一主机名上跨端口共享 cookie）。生成一次密钥并放入主 checkout 的 gitignored `.env`（`t3.json` 会将其链接到 worktrees）：

```sh
openssl rand -hex 32
# Add to .env: T3CODE_DEV_AUTH_TOKEN=<value>
```

重启 `vp run dev --share`，并为每个浏览器配置文件打开一次其打印的配对 URL。绝不要提交或公开该 token 或启动 URL。桌面端和非 dev servers 会忽略它；参见[环境认证](../internals/04_environment-auth.zh-CN.md#reusable-dev-credential)。

<a id="checks"></a>

## 检查

- `vp run check:changed` —— CI 针对你分支的快速检查（格式、lint、knip、受影响的 typecheck、邻近测试和 React Compiler 覆盖率）。
- 聚焦迭代：`vp test run <files>`、`vp lint <files>`、`vp run --filter <pkg> typecheck`、`vp run knip:check`、`vp run lint:mobile`。
- `apps/web` 使用真实 Chromium（`*.browser.test.{ts,tsx}`）做 DOM/React 测试（不用 jsdom），Node 用于 `*.test.ts`。
- Typecheck 使用 `effect-tsgo tsrs --noEmit`（`@effect/tsgo`），而不是 `typescript`（`apps/marketing` 因 Astro 除外）。在 Windows 上，通过 WSL 打开 workspace，以使用 VS Code 的 `.vscode/tsdk/tsgo`。

<a id="desktop-artifacts"></a>

## Desktop 产物

未签名本地构建写入 `release/`：

```sh
vp run dist:desktop:dmg
vp run dist:desktop:linux
vp run dist:desktop:win
# Linux ARM64: vp run dist:desktop:artifact --platform linux --target AppImage --arch arm64
```

运行 `vp run dist:desktop:artifact --help` 查看 `--arch`、`--signed` 和 `--keep-stage`。

<a id="linux-appimage-prerequisites"></a>

### Linux AppImage 前置条件

在 Linux 上构建（browser-secret helper 链接到 `libsecret`）。安装 Rust stable（`rustup`）、C/C++ 构建工具、`libsecret` 开发头文件、`pkg-config`、ImageMagick 和 Electron runtime 库（`gtk3`、`nss`、`alsa`、`gbm`）：

```sh
# Ubuntu 24.04 / Debian 13 (on 22.04/Debian 12 use libgtk-3-0 and libasound2)
sudo apt-get install build-essential libsecret-1-dev pkg-config imagemagick libgtk-3-0t64 libnss3 libasound2t64 libgbm1

# Fedora
sudo dnf install gcc gcc-c++ make libsecret-devel pkgconf-pkg-config ImageMagick gtk3 nss alsa-lib mesa-libgbm

# Arch
sudo pacman -S base-devel libsecret pkgconf imagemagick gtk3 nss alsa-lib mesa
```

<a id="macos-dmg-prerequisites"></a>

### macOS DMG 前置条件

安装 Xcode Command Line Tools（`xcode-select --install`）和 Rust。对于跨架构/universal 构建：

```sh
rustup target add aarch64-apple-darwin x86_64-apple-darwin
```

<a id="windows-installer-prerequisites"></a>

### Windows 安装器前置条件

安装 Rust、Python 3 和 Visual Studio Build Tools（**Desktop development with C++**、Windows SDK、MSVC 构建工具、Spectre-mitigated libraries），然后添加 Rust target：

```powershell
rustup target add x86_64-pc-windows-msvc   # or aarch64-pc-windows-msvc
```

WSL 支持还需要通过 `--wsl-runtime` 传入 Linux CLI 归档；参见 [release runbook](./03_release.zh-CN.md#windows-payload-topology-and-update-validation)。签名和 macOS passkeys 参见 [release](./03_release.zh-CN.md) 和 [Connect setup](./02_connect-setup.zh-CN.md#desktop-passkeys)。
