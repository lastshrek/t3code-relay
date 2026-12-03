# T3 Code 文档索引（中文）

[中文首页](../README.md) · [English](./README.md) · [English README](../README.en.md)

本页是文档索引的中文版。下列具体文档目前仍为英文，点击后会打开对应英文页面。

## 使用 T3 Code

- [安装](./user/install.md)
- [消息与上下文](./user/composer.md)
- [会话操作](./user/thread-sidebar.md)
- [权限模式](./user/permission-modes.md)
- [终端历史](./user/terminal.md)
- [版本控制](./user/source-control.md)
- [项目设置](./user/project-settings.md)
- [多仓库项目](./user/multi-repo-projects.md)
- [外观与主题](./user/appearance.md)
- [键盘快捷键](./user/keybindings.md)
- [语音输入](./user/voice-input.md)
- [文本生成模型](./user/text-generation.md)
- [SnapShot 快照](./user/snap-shot.md)
- [可视化回复](./user/html-renders.md)
- [导入浏览器会话](./user/browser-import.md)
- [将 T3 Code 设为默认浏览器](./user/default-browser.md)
- [设备](./user/devices.md)
- [用量与额度](./user/usage.md)
- [密钥](./user/secrets.md)
- [产品使用数据](./user/telemetry.md)
- [远程访问](./user/remote-access.md)
- [访客链接](./user/guest-links.md)
- [T3 Connect 故障排查](./user/t3-connect-troubleshooting.md)
- [外部智能体（MCP）](./user/outside-agents.md)
- [后台运行](./user/background-service.md)
- [更新 T3 Code](./user/updating.md)
- [问题分诊](./user/triage.md)
- Provider 文档：[Codex](./user/providers-codex.md) · [Claude](./user/providers-claude.md) · [OpenCode](./user/providers-opencode.md) · [Antigravity](./user/providers-antigravity.md) · [Kiro](./user/providers-kiro.md) · [Pi](./user/providers-pi.md) · [Muse Code](./user/providers-muse.md) · [fx](./user/providers-fx.md)

---

## 参与开发

先阅读 [开发运行手册](./operations/00_development.md)、[贡献规范](../CONTRIBUTING.md) 和 [商标政策](../TRADEMARK.md)。

内部文档记录架构决策、信任边界、约定，以及源码难以体现的跨模块陷阱。多数改动不需要修改内部文档；添加前请遵循[文档规范](../AGENTS.md#documentation)。

### 内部文档（建议阅读顺序）

- [00 · 术语表](./internals/00_glossary.md)
- [01 · 架构](./internals/01_architecture.md)
- [02 · Effect 服务](./internals/02_effect-services.md)
- [03 · Provider](./internals/03_providers.md)
- [04 · 环境鉴权](./internals/04_environment-auth.md)
- [05 · 远程环境](./internals/05_remote.md)
- [06 · T3 Connect](./internals/06_t3-connect.md)
- [07 · 服务端更新](./internals/07_server-updates.md)
- [08 · 产品分析](./internals/08_product-analytics.md)
- [09 · 连接运行时](./internals/09_connection-runtime.md)
- [10 · Web UI](./internals/10_web-ui.md)
- [11 · 移动端布局](./internals/11_mobile-layout.md)
- [12 · 移动端导航](./internals/12_mobile-navigation.md)
- [13 · 移动端开发生命周期](./internals/13_mobile-development.md)
- [14 · 界面翻译（i18n）](./internals/14_i18n.md)
- [15 · 测试](./internals/15_testing.md)
- [16 · 性能回归检查](./internals/16_performance-regressions.md)
- [17 · 脚本](./internals/17_scripts.md)

### 运维手册

- [00 · 开发与本地构建](./operations/00_development.md)
- [01 · Dev container](./operations/01_devcontainer.md)
- [02 · T3 Connect 配置](./operations/02_connect-setup.md)
- [03 · 发布](./operations/03_release.md)
- [04 · 可观测性](./operations/04_observability.md)
- [05 · Relay 可观测性](./operations/05_relay-observability.md)
