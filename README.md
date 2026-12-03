<p align="center">
  <a href="https://github.com/lastshrek/t3code-relay">
    <img src="./assets/prod/t3-black-web-icon-192x192.png" width="72" height="72" alt="T3 Code 标识" />
  </a>
</p>

<h1 align="center">T3 Code（定制版）</h1>

<p align="center">在一处驱动本机编码智能体，开始任务后用手机继续审批与跟进。</p>

<p align="center">
  <a href="https://github.com/lastshrek/t3code-relay/releases"><strong>定制版 Releases</strong></a> ·
  <a href="./docs/README.zh-CN.md">文档</a> ·
  <a href="./README.en.md">English</a>
</p>

> 本分支基于上游 [pingdotgg/t3code](https://github.com/pingdotgg/t3code) 二开，针对中文网络环境与个人使用习惯定制。默认分支为 `master`，上游更新保留在 `upstream/main`。

<p align="center">
  <img src="./.github/readme/hero.webp" width="100%" alt="T3 Code 桌面端会话列表与回复，旁边手机端正在审批命令" />
</p>

<p align="center"><sub>截图来自上游版本，用于展示界面形态；定制版功能以本仓库为准。</sub></p>

T3 Code 把本机已登录的 Claude Code、Codex、OpenCode、Antigravity、Kiro 等编码智能体接到同一界面：在桌面发起任务，切换思考 / 执行阶段，遇到审批时用手机继续。源码沿用 MIT 许可，可自行构建与改造。

## 快速开始

### 安装

定制版 Release 提供 **macOS arm64 DMG / ZIP** 与 **Android Preview APK**；其他平台可从源码构建，或参考[上游安装文档](./docs/user/install.md)。

### 从源码启动

```bash
vp i
vp run dev
```

Node 版本以 `package.json` 的 `engines` 为准。打包命令见下方「构建」。

### 首次运行

1. 打开应用，欢迎页会检查本机已安装并登录的智能体；
2. 需要导入 OpenCode / WorkBuddy 会话时，先在 `Settings → Providers` 添加对应 provider；
3. 在欢迎页勾选要导入的项目，然后启动导入。

## 定制版功能

### 隐私与遥测：默认关闭

- 产品分析与 Relay tracing 默认关闭，需显式设置 `T3CODE_TELEMETRY_ENABLED=true` 才启用；关闭时不读取或创建分析用安装身份。
- 移动端崩溃报告与连接 traces 默认关闭，Axiom traces 地址不再默认配置。
- 详见 [遥测说明](./docs/user/telemetry.md)。

### 会话与项目视图

- 侧栏顶部可在「按会话查看」与「按项目查看」之间切换；按项目视图把同一项目跨智能体、跨机器的会话归入同一文件夹。
- 已收尾线程不再沉入独立的 Settled shelf，而是留在各自项目文件夹，右键可 Un-settle 继续。
- 欢迎页标题右侧有关闭按钮，可跳过设置直接进入主界面；浮动 Cite 按钮固定在选区下方并留 12px 间距。

### 会话导入

- **OpenCode**：欢迎页扫描本机 `opencode.db`（含 `session_v2` 与旧版 `session` 表），导入为 T3 线程。
- **WorkBuddy / CodeBuddy**：扫描 `~/.workbuddy/projects/*/*.jsonl`，剥离注入的 `<system-reminder>`、优先使用 `ai-title`、回读外置工具结果，导入后绑定 `acpRegistry` 以便续接原生会话。
- ACP `usage_update` 中 currency 为空的积分映射为 `CRD`，在会话详情面板展示「已用积分」。

### 模型套装与额度

- `设置 → 会话 → 模型套装` 可配置多套模型，每套含「思考模型」与「执行模型」；输入框底部一键切换阶段，并自动套用该阶段的模型。
- 输入框右下角的套装图标可弹出全部套装列表，选择后立即同步当前草稿模型。
- 模型链按顺序跳过额度耗尽或不可用的模型；额度横幅提供一键用下一个模型继续。
- CodeBuddy Code 默认注入 `CODEBUDDY_INTERNET_ENVIRONMENT=internal`（国内站），可通过实例环境变量覆盖。

> 限制：设置 UI 每套目前只提供主模型；备选模型链虽已支持，但需手动编辑 `~/.t3/userdata/settings.json` 中的 `modelProfiles[].thinkModels` / `executeModels` 数组添加后续条目。

### 配对与外网地址

- `Settings → Sharing & access` 可添加公网 HTTPS 地址，保存即生效，无需重启桌面端。
- 创建配对链接时可直接选择局域网或外网地址，并生成 `https://<域名>/pair#token=...` 直连链接，手机切到 4G/5G 也能连接。

<details>
<summary>其他兼容修复与构建细节</summary>

- **Antigravity CLI 文件凭据**：注入 `AGY_CLI_FORCE_FILE_TOKEN_STORAGE=1`，让每个 profile 使用独立 token 文件，修复「能对话但 Limits 提示未登录」。
- **构建脚本兼容**：build-desktop-artifact 生成的临时 workspace 配置补齐 pnpm 12 所需的 `packages` 字段。
- **品牌与版本**：正式版应用名去掉 `(Beta)` 后缀，显示为 **T3 Code**；stage label 改为 `Latest`；版本号从 `1.0.0` 起。
- `pnpm dist:desktop:*` 打包前自动把补丁号 +1（`1.0.1 → 1.0.2`），改动留在工作区不自动提交，由使用者自行决定何时提交。

</details>

## 构建

```bash
pnpm dist:desktop:dmg:arm64   # 自动 bump patch 版本后打 arm64 DMG
```

其他平台见 `package.json` 的 `dist:desktop:*` 脚本。版本号改动不会自动提交，请按需检查并提交。

## 文档

- [完整文档索引（中文）](./docs/README.zh-CN.md)
- [安装与首次运行](./docs/user/install.md)
- [会话与侧栏](./docs/user/thread-sidebar.md)
- [远程访问](./docs/user/remote-access.md)
- [用量与额度](./docs/user/usage.md)
- [开发运行手册](./docs/operations/00_development.md)

英文原版 README 见 [README.en.md](./README.en.md)。

## 许可与商标

本仓库源码沿用上游 [MIT License](./LICENSE)。MIT 许可**仅适用于源码**，不授予 T3 Tools, Inc. 的商标、品牌或商业外观权利，包括 **T3 Code** 名称、字标、Logo 与应用图标。

若你分发或基于本源码构建：请使用自己的品牌，并明确说明你的项目是非官方版本、与 T3 Tools, Inc. 无关联。详见 [TRADEMARK.md](./TRADEMARK.md)。
