<a id="performance-regression-checks"></a>

# 性能回归检查

<a id="wire-and-payload-budgets"></a>

## 线路与载荷预算

```bash
vp run test:perf:v2-wire
```

该测试运行真实的 V2 投影和客户端 reducer。载荷预算在 [`transferBudgetV2.integration.test.ts`](../../apps/server/integration/transferBudgetV2.integration.test.ts) 中强制执行（其 opt-in 对象按契约标注为 `Required`，因此新增的客户端 opt-in 必须被测试），并在 CI 中通过 `TransferBudgetReport.integration.ts` 报告。每当修改投影 schema、历史分页、shell 同步或 Thread 状态时都要运行它。

核心线路不变量：

- **有界窗口。** 冷启动、历史分页和恢复追赶在解码完整载荷前强制执行字节与行数上限，并将已完成的运行和活跃窗口之外的重复消息表排除在外。
- **Thread 快照上不携带原始工具内容。** 原始命令输出、动态工具结果内容和内联文件改动内容在线路边界处省略（diff 和显式转录导出按需获取完整数据）。
- **实时命令输出绕过编排事件。** Adapter 在事件摄取之前把原始命令输出直接流式送到 [`CommandOutputHub`](../../apps/server/src/orchestration-v2/CommandOutputHub.ts)，客户端只在命令行展开时订阅。绝不要让输出增量走 `turn_item.updated`——一个繁忙的命令会淹没事件存储并拖慢所有 Thread。
- **增量 shell 同步。** 初始 shell 只发送活跃的导航行（省略归档行、空闲子 agent 和较早的已结算 Thread），恢复时发送增量而不是完整快照。

<a id="server-process-metrics"></a>

## 服务端进程指标

[`scripts/server-metrics.ts`](../../scripts/server-metrics.ts) 用伪造的 Anthropic API 和真实的 `claude` CLI 对服务端 CPU、唤醒次数、RSS、堆和首请求延迟进行基准测试：

- 始终在同一台机器上用 `ab <checkoutA> <checkoutB>` 比较引用，而不是比较孤立的运行。
- 用 `scaling` 把每个 Thread 的成本与服务端固定开销分开，用 `--soak <minutes>` 发现不断上升的堆斜率（泄漏）。泄漏只会出现在 soak 驱动的代码中，因此要给具有长生命周期状态的新子系统在工作负载中安排一个角色。
- 通过 `working` 引导服务端工作：多个 Worktree Thread 同时编辑文件，一个客户端订阅所有这些 Thread。如果每分钟回合数在 Thread 增加时保持平稳，说明瓶颈在服务端而不是 agent。
- 用户日常不会触及的上限（例如 20 个客户端同时重连）只用 `--stress` 运行；默认重连场景是一个用户的 3 台设备各持有 10 个 Thread。
- `--quick` 缩短每个窗口，用于每次 PR 或每晚检查；`compare` 拒绝混合 quick 与完整运行。`server-metrics --help` 说明哪种场景适用于什么。
- 用 `--no-agent-scope` 在 macOS、Windows 和 Linux 上测试：Linux 的 systemd agent scope 会掩盖其他平台上会运行的按进程轮询路径。

<a id="persistence-and-background-work-invariants"></a>

## 持久化与后台工作不变量

- 事件存储序列游标和启动恢复候选选择必须走索引，而不是扫描保留的历史或解码已完成的 Thread，只为了发现没有工作要做。
- Trace 和 Provider 日志必须使用异步、串行化写入和轮转——同步追加会在慢磁盘上（尤其是 Windows）卡住服务端事件循环。
- 后台感知和结算工作必须按 Thread 合并，并忽略高频的转录/工具输出增量。

<a id="mobile-looping-animations"></a>

## 移动端循环动画

`apps/mobile/package.json` 为 iOS 键盘避让启用了 Reanimated 的 `DISABLE_COMMIT_PAUSING_MECHANISM`，而没有启用 React Native 的 `preventShadowTreeCommitExhaustion`。持续的 Reanimated 帧（`withRepeat`）每帧都向 shadow tree 提交，可能让 React 的 JS 提交饥饿，导致屏幕冻结（或在开发中因 `ShadowTree.cpp: assertion failed` 而中止）。对于与大量内容一起运行的循环动画，请使用 React Native 的 `Animated` 并设置 `useNativeDriver: true`（参见 [`thread-work-log.tsx`](../../apps/mobile/src/features/threads/thread-work-log.tsx)）。
