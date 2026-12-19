<p align="center">
  <img src="./assets/readme/hero.png" width="100%" alt="T3 Code 定制版：在一处编排本机多智能体，支持线程级思考/执行模型套装、一键 /review、默认关闭遥测与手机外网直连审批" />
</p>

<p align="center">
  <a href="https://github.com/lastshrek/t3code-relay/releases"><strong>定制版 Releases</strong></a> ·
  <a href="./docs/README.zh-CN.md"><strong>中文文档索引</strong></a> ·
  <a href="#快速开始与构建">快速开始</a> ·
  <a href="./README.en.md">English</a>
</p>

> 本仓库基于上游 [pingdotgg/t3code](https://github.com/pingdotgg/t3code) 深度定制，面向中文网络环境与多模型重度开发工作流。默认分支为 `master`，上游更新保留在 `upstream/main`。

<p align="center">
  <img src="./.github/readme/hero.webp" width="100%" alt="T3 Code 桌面端多项目会话列表与对话面板，配合手机端实时审批命令" />
</p>

<p align="center"><sub>界面实景图来自上游版本，用于展示桌面 + 移动双端形态；定制版新增能力以下方说明与本仓库代码为准。</sub></p>

**T3 Code（定制版）**将本机已登录的 **Claude Code、Codex、OpenCode、Antigravity、Kiro、CodeBuddy** 等编码智能体统一接入同一工作台：在桌面端以线程维度管理思考 / 执行模型套装、一键发起代码审查，离开电脑后通过手机局域网或 HTTPS 外网直连继续审批与跟进。源码沿用 MIT 许可，可自由构建与二次改造。

<p align="center">
  <img src="./assets/readme/workflow-phases.gif" width="100%" alt="T3 Code 定制版四步工作流：01 Tab 切换线程级思考模型、02 切执行模型并自动顺位额度备选、03 一键 /review 审查修复闭环、04 手机局域网或 HTTPS 外网直连审批" />
</p>

<p align="center"><sub>流程示意动图（<a href="./assets/readme/workflow-phases.svg">查看静态矢量版 SVG</a>）。</sub></p>

<p align="center">
  <img src="./assets/readme/section-features.svg" width="100%" alt="定制版核心增强：线程级模型套装、一键 /review、会话导入、默认零遥测与外网直连配对" />
</p>

### 模型套装、阶段切换与额度接力

- **思考 / 执行双阶段**：在 `设置 → 会话 → 模型套装` 配置多套模型，每套包含思考模型与执行模型；Web / 桌面端输入框内按 **`Tab`** 或点击底部胶囊即可一键切换阶段，并自动套用对应模型。
- **输入框快切与线程隔离**：点击输入框右下角套装图标可弹出全部套装并立即同步当前草稿；模型套装按**单个线程独立生效**，不同任务互不串用。
- **额度自动备选链**：模型列表按顺序自动跳过已限额或不可用模型；触发限额时，额度横幅提供一键使用下一个可用模型继续运行。
- **移动端同步支持**：原生 App 工具栏提供阶段切换胶囊，发送前自动避让已限额模型，限额恢复卡片支持一键切备选模型续跑。

> **当前限制**：设置界面每套模型目前只编辑主模型；多模型备选链在运行时已完整支持，可通过编辑 `~/.t3/userdata/settings.json` 中的 `modelProfiles[].thinkModels` / `executeModels` 数组追加后续备选条目。

### 一键 `/review` 审查工作流

- 在输入框直接输入 `/review`（可附加关注点），自动使用当前项目目录（含 worktree）以及该线程激活套装的思考 / 执行模型启动持久化审查工作流。
- 工作流默认先由思考模型只读审查改动，征询确认后再交由执行模型修复并复审，直到通过或达到轮次上限。

### 配对与外网直连

- 在 `Settings → Sharing & access` 配置公网 HTTPS 地址，保存后立即生效，无需重启桌面端。
- 创建配对链接时可直接选择**局域网**或**外网地址**，生成 `https://<域名>/pair#token=...` 直连链接，手机在 4G/5G 网络下也能稳定审批；本机开启代理时自动保持回环地址直连。

### 会话视图与本地导入

- **双视图侧栏**：侧栏顶部可在「按会话查看」与「按项目查看」之间切换；按项目视图自动归拢同一项目跨智能体、跨机器的会话，已收尾（`settled`）线程留在对应项目文件夹中，右键可 `Un-settle` 继续。
- **OpenCode 导入**：欢迎页扫描本机 `opencode.db`（兼容 `session_v2` 与旧版 `session` 表），一键导入为 T3 线程。
- **WorkBuddy / CodeBuddy 导入**：扫描 `~/.workbuddy/projects/*/*.jsonl`，自动剥离注入的 `<system-reminder>`、优先取 `ai-title`、回读外置工具结果，并绑定 `acpRegistry` 以便续接原生会话。
- **积分与交互细节**：ACP `usage_update` 中无币种积分映射为 `CRD` 并在详情面板显示「已用积分」；欢迎页新增跳过关闭按钮；选区浮动 `Cite` 按钮固定在选区下方并保留 12px 间距。

### 隐私与遥测（默认关闭）

- 产品分析与 Relay tracing 默认关闭，仅在显式设置 `T3CODE_TELEMETRY_ENABLED=true` 时开启；关闭时不读取也不创建分析用安装身份。
- 移动端崩溃报告与连接 traces 默认关闭，Axiom traces 地址不再默认内置。详见[产品使用数据说明](./docs/user/telemetry.zh-CN.md)。

<details>
<summary>Provider 兼容修复、品牌与构建细节</summary>

- **Antigravity CLI 凭据与续期**：注入 `AGY_CLI_FORCE_FILE_TOKEN_STORAGE=1` 为每个 profile 独立存储 token 文件，修复「能对话但 Limits 提示未登录」；闲置 token 通过 `agy acp` 握手静默续期，并在界面显示对应 Google 邮箱。
- **CodeBuddy Code 国际站默认**：ACP Registry 的 `codebuddy-code` 默认注入 `CODEBUDDY_INTERNET_ENVIRONMENT=external` 并默认使用 `external`（Google/GitHub）登录方式，可通过实例环境变量覆盖切换国内站（`internal`）。
- **OpenCode 稳定性**：回合结束但缺少 `session.idle` 时清理 `busySessionIds`，避免跨 Provider 切换被锁死。
- **品牌与版本管理**：正式版去掉 `(Beta)` 后缀，显示为 **T3 Code**（stage label 为 `Latest`），版本号自 `1.0.0` 起；执行 `pnpm dist:desktop:*` 打包前会自动将补丁号 `+1`（改动留在工作区，不自动提交）。
- **构建与菜单修复**：修复 `build-desktop-artifact` 临时 workspace 在 pnpm 12 下缺少 `packages` 字段的问题；修复套装菜单标题导致生产环境 Base UI 报错的问题。

</details>

<a id="快速开始与构建"></a>

<p align="center">
  <img src="./assets/readme/section-quickstart.svg" width="100%" alt="快速开始与构建：下载安装包、源码启动与本地打包命令" />
</p>

### 下载安装包

前往 [定制版 Releases](https://github.com/lastshrek/t3code-relay/releases) 直接获取预构建包：

- **macOS (Apple Silicon)**：`DMG` / `ZIP` 安装包
- **Android**：`Preview APK` 移动端安装包

其他平台请参考下方源码启动或[中文安装文档](./docs/user/install.zh-CN.md)。

### 从源码启动

```bash
vp i
vp run dev
```

Node 版本要求以 [`package.json`](./package.json) 的 `engines` 字段为准。

### 首次运行与导入会话

1. 启动桌面应用，欢迎页会自动检测本机已安装并登录的编码智能体；
2. 若需导入 OpenCode 或 WorkBuddy / CodeBuddy 历史会话，先在 `Settings → Providers` 添加对应 Provider；
3. 在欢迎页勾选需要导入的项目并启动导入，完成后即可按项目或会话视图开始使用。

### 本地打包构建

```bash
pnpm dist:desktop:dmg:arm64   # 自动递增 patch 版本号并构建 macOS arm64 DMG
```

Windows、Linux 与 Intel Mac 等打包脚本见 [`package.json`](./package.json) 中的 `dist:desktop:*`。打包触发的版本号变更不会自动提交，请按需检查后提交。

## 中文文档

本仓库已提供全部 76 篇使用、架构与运维指南的中文译文：

- [完整中文文档索引](./docs/README.zh-CN.md)
- [安装与首次运行](./docs/user/install.zh-CN.md) · [消息与上下文](./docs/user/composer.zh-CN.md) · [会话操作](./docs/user/thread-sidebar.zh-CN.md)
- [远程访问与配对](./docs/user/remote-access.zh-CN.md) · [用量与额度](./docs/user/usage.zh-CN.md) · [产品使用数据（遥测）](./docs/user/telemetry.zh-CN.md)
- [开发与本地构建手册](./docs/operations/00_development.zh-CN.md)

英文原版 README 见 [README.en.md](./README.en.md)。

## 许可与商标

本仓库源码沿用上游 [MIT License](./LICENSE)。MIT 许可**仅适用于源码**，不授予 T3 Tools, Inc. 的商标、品牌或商业外观权利，包括 **T3 Code** 名称、字标、Logo 与应用图标。

若你分发或基于本源码构建，请使用自己的品牌并明确说明为非官方版本、与 T3 Tools, Inc. 无关联。详见 [TRADEMARK.md](./TRADEMARK.md)。
