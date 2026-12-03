<a id="glossary"></a>

# 术语表

T3 Code 中的共享词汇。架构与生命周期约束见 [architecture](./01_architecture.zh-CN.md)。

<a id="workspace-and-conversation"></a>

## 工作区与对话

| Term           | Meaning                                                                                            |
| -------------- | -------------------------------------------------------------------------------------------------- |
| Environment    | 一个运行中的 server，以及它拥有的机器、凭据、工作区访问权限和状态。                                |
| Client         | 连接到 environment 的 Web、桌面或移动端 UI。桌面应用也可以承载 server。                            |
| Project        | environment 本地的工作区记录，以某个目录为根。                                                     |
| Workspace root | 项目在 environment 上的基础文件系统目录。                                                          |
| Worktree       | Thread 可以使用的独立 Git checkout，替代项目的主 checkout。                                        |
| Thread         | 某个项目的持久化对话与工作历史。Provider 进程退出后仍然存在。                                      |
| Turn           | 一次用户到 agent 的循环（一次 run）。Provider 的工作可能在 checkpoint 和 diff 工作稳定之前就结束。 |
| T3 home        | 基础数据目录。运行时状态通常位于其 `userdata` 目录下。                                             |

<a id="orchestration"></a>

## 编排

| Term                    | Meaning                                                                   |
| ----------------------- | ------------------------------------------------------------------------- |
| Command                 | 改变领域状态的请求。接受它意味着意图已提交，并不代表副作用已完成。        |
| Event                   | 由 Command 产生的、已持久化的事实。                                       |
| Orchestrator            | 将 Command 串行化并根据当前状态决定其 Event 的服务，不执行 I/O。          |
| Projection / read model | 当前状态的持久化视图，与改变它的 Event 在同一个事务中提交。               |
| Command receipt         | Command 结果的持久化记录，用于让重试具备幂等性。                          |
| Outbox effect           | 与 Event 一起提交的副作用意图，例如启动 Provider turn 或捕获 checkpoint。 |
| Effect worker           | 在提交后运行 outbox effect，并将其结果作为 Command 回送的 worker。        |

<a id="providers-and-checkpoints"></a>

## Provider 与 checkpoint

| Term              | Meaning                                                                          |
| ----------------- | -------------------------------------------------------------------------------- |
| Provider          | T3 Code 控制的 agent 运行时，例如 Codex 或 Claude Code。                         |
| Driver            | 针对某一类 Provider 的集成。                                                     |
| Provider instance | 一个配置好的 Provider，拥有自己的设置和生命周期。多个实例可以使用同一个 Driver。 |
| Adapter           | 将 Provider 的原生协议转换为 T3 Code 操作与事件的边界。                          |
| Session           | 附加到 Thread 的 Provider 运行时。Session 可以停止和恢复，而无需删除 Thread。    |
| Runtime mode      | Thread 的权限策略。见 [permission modes](../user/permission-modes.zh-CN.md)。    |
| Interaction mode  | agent 处理任务的方式，例如规划。与权限策略相互独立。                             |
| Checkpoint        | 保存的工作区状态，用于 diff 和还原，存储为隐藏的 Git ref。                       |
