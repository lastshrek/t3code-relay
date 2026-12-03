# T3 Code 文档索引（中文）

[中文首页](../README.md) · [English](./README.md) · [English README](../README.en.md)

本页是文档索引的中文版，链接指向对应的中文页面。

## 使用 T3 Code

- [安装](./user/install.zh-CN.md)
- [消息与上下文](./user/composer.zh-CN.md)
- [会话操作](./user/thread-sidebar.zh-CN.md)
- [权限模式](./user/permission-modes.zh-CN.md)
- [终端历史](./user/terminal.zh-CN.md)
- [版本控制](./user/source-control.zh-CN.md)
- [项目设置](./user/project-settings.zh-CN.md)
- [多仓库项目](./user/multi-repo-projects.zh-CN.md)
- [外观与主题](./user/appearance.zh-CN.md)
- [键盘快捷键](./user/keybindings.zh-CN.md)
- [语音输入](./user/voice-input.zh-CN.md)
- [文本生成模型](./user/text-generation.zh-CN.md)
- [SnapShot 快照](./user/snap-shot.zh-CN.md)
- [可视化回复](./user/html-renders.zh-CN.md)
- [导入浏览器会话](./user/browser-import.zh-CN.md)
- [将 T3 Code 设为默认浏览器](./user/default-browser.zh-CN.md)
- [设备](./user/devices.zh-CN.md)
- [用量与额度](./user/usage.zh-CN.md)
- [密钥](./user/secrets.zh-CN.md)
- [产品使用数据](./user/telemetry.zh-CN.md)
- [远程访问](./user/remote-access.zh-CN.md)
- [访客链接](./user/guest-links.zh-CN.md)
- [T3 Connect 故障排查](./user/t3-connect-troubleshooting.zh-CN.md)
- [外部智能体（MCP）](./user/outside-agents.zh-CN.md)
- [后台运行](./user/background-service.zh-CN.md)
- [更新 T3 Code](./user/updating.zh-CN.md)
- [问题分诊](./user/triage.zh-CN.md)
- Provider 文档：[Codex](./user/providers-codex.zh-CN.md) · [Claude](./user/providers-claude.zh-CN.md) · [OpenCode](./user/providers-opencode.zh-CN.md) · [Antigravity](./user/providers-antigravity.zh-CN.md) · [Kiro](./user/providers-kiro.zh-CN.md) · [Pi](./user/providers-pi.zh-CN.md) · [Muse Code](./user/providers-muse.zh-CN.md) · [fx](./user/providers-fx.zh-CN.md)

---

## 参与开发

先阅读 [开发运行手册](./operations/00_development.zh-CN.md)、[贡献规范](../CONTRIBUTING.md) 和 [商标政策](../TRADEMARK.md)。

内部文档记录架构决策、信任边界、约定，以及源码难以体现的跨模块陷阱。多数改动不需要修改内部文档；添加前请遵循[文档规范](../AGENTS.md#documentation)。

### 内部文档（建议阅读顺序）

- [00 · 术语表](./internals/00_glossary.zh-CN.md)
- [01 · 架构](./internals/01_architecture.zh-CN.md)
- [02 · Effect 服务](./internals/02_effect-services.zh-CN.md)
- [03 · Provider](./internals/03_providers.zh-CN.md)
- [04 · 环境鉴权](./internals/04_environment-auth.zh-CN.md)
- [05 · 远程环境](./internals/05_remote.zh-CN.md)
- [06 · T3 Connect](./internals/06_t3-connect.zh-CN.md)
- [07 · 服务端更新](./internals/07_server-updates.zh-CN.md)
- [08 · 产品分析](./internals/08_product-analytics.zh-CN.md)
- [09 · 连接运行时](./internals/09_connection-runtime.zh-CN.md)
- [10 · Web UI](./internals/10_web-ui.zh-CN.md)
- [11 · 移动端布局](./internals/11_mobile-layout.zh-CN.md)
- [12 · 移动端导航](./internals/12_mobile-navigation.zh-CN.md)
- [13 · 移动端开发生命周期](./internals/13_mobile-development.zh-CN.md)
- [14 · 界面翻译（i18n）](./internals/14_i18n.zh-CN.md)
- [15 · 测试](./internals/15_testing.zh-CN.md)
- [16 · 性能回归检查](./internals/16_performance-regressions.zh-CN.md)
- [17 · 脚本](./internals/17_scripts.zh-CN.md)

### 运维手册

- [00 · 开发与本地构建](./operations/00_development.zh-CN.md)
- [01 · Dev container](./operations/01_devcontainer.zh-CN.md)
- [02 · T3 Connect 配置](./operations/02_connect-setup.zh-CN.md)
- [03 · 发布](./operations/03_release.zh-CN.md)
- [04 · 可观测性](./operations/04_observability.zh-CN.md)
- [05 · Relay 可观测性](./operations/05_relay-observability.zh-CN.md)
