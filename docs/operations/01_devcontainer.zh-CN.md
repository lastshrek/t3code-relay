<a id="dev-container"></a>

# Dev container

`.devcontainer/` 提供一个与 CI 一致的 Linux 开发环境，预装 `vp`、Rust 和 GitHub CLI，并在你连接前准备好工作区依赖。在 VS Code 中打开仓库（"Reopen in Container"），或创建 GitHub Codespace。

<a id="what-works"></a>

## 可用功能

- `vp run dev`（通过转发的 Web 端口打开输出的配对 URL；在浏览器版 Codespaces 中，如果被拒绝，可通过 `T3CODE_DEV_ALLOWED_ORIGINS` 传入转发后的 origin）。
- Linux CI 检查：针对指定文件的 `vp test run <files>`、`vp lint <files>`、包类型检查、`vp run build:desktop`，以及资源监控 Cargo 构建与测试。

<a id="state-and-caching"></a>

## 状态与缓存

`T3CODE_HOME` 指向工作区中被 gitignore 的 `.t3`。命名 Docker 卷保存 pnpm store 和根目录 `node_modules`，使容器重建保持快速，避开缓慢的宿主机 bind mount。宿主机看到的 `node_modules` 是空的；请在容器内运行工具。

<a id="out-of-scope"></a>

## 不在范围内

- 带窗口的 Electron 开发和移动端原生构建（Xcode / Android SDK）仅限宿主机；容器内运行无头桌面打包和静态检查。
- `vp run dev --share` 需要 Tailscale，此处未提供。

<a id="prebuilds"></a>

## 预构建

Codespaces 预构建会自动纳入 `onCreateCommand` 和 `updateContentCommand`。注意预构建快照不包含命名缓存卷，因此"预构建优先"的工作流可能更倾向于去掉卷挂载。在 Codespaces 之外，可用以下命令推送预构建镜像：

```bash
devcontainer build --workspace-folder . --push true --image-name <registry>/t3code-devcontainer:latest
```
