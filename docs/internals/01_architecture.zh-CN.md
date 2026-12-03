<a id="architecture"></a>

# 架构

T3 Code 把执行保留在拥有工作区的环境中。Web、桌面和移动客户端通过经过认证的 RPC 控制它。远程客户端绝不能用自己本地的文件系统、Provider 凭据或机器状态替代环境的对应内容。桌面应用捆绑了一个服务端，但其渲染进程遵循同样的边界。

<a id="ownership-boundaries"></a>

## 所有权边界

- **服务端（`apps/server`）。** 拥有 Provider 进程、终端、Git、checkpoint、持久化状态以及项目文件。
- **客户端运行时（`packages/client-runtime`）。** 拥有 web、桌面和移动端共享的连接管理和领域状态，使重连和多环境行为不会产生分歧。客户端提供平台服务和 UI。参见[连接运行时](./09_connection-runtime.zh-CN.md)和[远程环境](./05_remote.zh-CN.md)。
- **契约（`packages/contracts`）。** 独立版本化的客户端与服务端之间带类型的线路边界。订阅只发送客户端需要的状态。对 socket 的认证并不授权其上的每个方法；参见[环境认证](./04_environment-auth.zh-CN.md)。
- **Provider（`packages/provider-*`）。** Provider 特定的协议和怪癖保留在 adapter 之后。编排和客户端只读取能力，绝不读取 Provider 名称。参见 [Provider](./03_providers.zh-CN.md)。

<a id="settings-ownership"></a>

## 设置归属

客户端偏好保存在当前客户端中；环境默认值和项目覆盖保存在各自所属的服务端上。不可用的设置目标绝不能回退到另一个环境。**所有环境**是对当前已连接服务端的显式批量编辑，不是持久的全局默认或同步承诺。

<a id="durable-intent-and-side-effects"></a>

## 持久意图与副作用

编排状态以事件的形式决定，已持久化的投影在应用后成为事实来源。[orchestrator](../../apps/server/src/orchestration-v2/Orchestrator.ts) 串行化命令并决定事件，不做 I/O。[EventSink](../../apps/server/src/orchestration-v2/EventSink.ts) 在一个数据库事务中提交事件、持久化投影、命令回执和 outbox effect，然后通知订阅者。

[effect worker](../../apps/server/src/orchestration-v2/EffectWorker.ts) 在提交后运行副作用，并把结果作为命令反馈回去。因此命令确认只意味着意图已提交，并不表示 Provider、checkpoint 或后续工作已完成。绝不要把外部 I/O 放进命令决策或数据库事务。与丢失的 Provider 进程绑定的 effect 在恢复时会被退役，而不是重放。

事件日志只保留有界的重放窗口，因此无法从日志从头重建投影。保留的事件必须能跨升级解码：schema 变更影响的是启动时的存储历史，而不只是实时 RPC 流量。

<a id="turn-completion-and-checkpoints"></a>

## 回合完成与 checkpoint

Provider 回合结束和后续工作结算（checkpoint、diff、PR 同步）是不同的里程碑。迟到的收尾不能让客户端继续把 Provider 工作显示为活跃，也不能延长记录的 Provider 时长。

当 Provider 回合结束时，运行为 `completed`；回合结束的 checkpoint 随后作为 outbox effect 在该 Thread 的 effect lane 上捕获。在该捕获提交之前，读取方把缺失的 checkpoint 视为待处理，命令决策仍把该运行视为 `waiting`，因此引导输入、排队回合、回滚和恢复都排在捕获之后。

checkpoint 使用隐藏的 Git refs，因此工作区快照绝不会给用户的分支增加 commit。回退 checkpoint 必须让工作区状态与 Provider 对话协调：如果 Provider 无法回滚其对话，请在触碰文件系统之前拒绝回退。

Thread 结算由服务端负责。客户端渲染持久化的结算状态，而不是从本地时钟或 PR 缓存推导。

<a id="desktop-process-isolation"></a>

## 桌面进程隔离

原生模块绝不在 Electron 主进程的启动路径上加载。可能崩溃或卡住的原生能力（例如辅助功能或窗口捕获助手）在隔离的子进程或带期限的 worker 中运行，绝不能作为主进程中的顶层 import。

共享术语参见[术语表](./00_glossary.zh-CN.md)，设置与检查参见[开发 Runbook](../operations/00_development.zh-CN.md)。
