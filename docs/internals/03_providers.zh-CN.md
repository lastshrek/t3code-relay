<a id="providers"></a>

# Providers

Provider 协议、账户归属、权限和能力都属于 [adapter 边界](../../packages/provider-core/src/server/ProviderAdapter.ts)。Orchestration 和客户端读取声明的能力，绝不读取 provider 名称。

<a id="identity-and-integration-shape"></a>

## 身份与集成形态

- **App ID 是主键；provider ID 只是引用。** 绝不在没有 provider/session/thread 作用域的情况下全局匹配原生 provider ID，也绝不让子 provider 的 turn 完成关闭父运行。
- **按 provider 实例路由，而不是按 driver 类型。** Session 状态、目录（catalogs）和凭据属于 provider 实例，因此同一 driver 上的两个账户不能共享可变状态。剥离实例未配置的环境凭据。
- **对非第一方 agent 严格遵循 ACP 规范。** 通用 [ACP Registry](../user/providers-acp.zh-CN.md) 和本地 ACP 命令严格遵循 ACP 规范——不得偏离规范，也不得在共享 ACP adapter 中为非第一方 agent 添加 agent-id 检查、供应商扩展或特定 driver 的变通方案。如果上游 ACP agent 偏离或缺少部分规范，让 orchestration 通过能力降级处理，而不是在此处做特殊处理。专用的 ACP 变体（基于 `packages/provider-acp`）保留给需要超出 ACP 规范行为的第一方 driver；原生 `ProviderAdapterV2` adapter 仅用于非 ACP 协议。
- **包边界。** Provider 位于 `packages/provider-<name>`（参见 [Pi](../../packages/provider-pi) 作为参考）。服务端代码只导入 `@t3tools/provider-core/server/*`、contracts 和共享内容，通过 `ProviderHost` 而非 `apps/server` 访问宿主能力。客户端定义（`./client`）必须保持对浏览器和 React Native 安全。

<a id="choose-the-integration-shape"></a>

## 选择集成形态

通用 ACP 集成不包含针对每个 agent 的分支、私有的供应商 RPC 或 HTTP 调用，以及读取供应商 CLI 凭据或历史的逻辑。专用 driver 需要维护者明确决定承担该集成的责任。现有例外不构成先例。

拒绝为违反 ACP 规范的 agent 提供变通方案，并要求作者向该 agent 的维护者提交 issue，附上最小协议记录和相关的规范章节。缺失的可移植能力应属于 ACP 上游。欢迎与供应商无关的基元，包括共享的 ACP 文本生成和用户自托管 HTTP 配额来源。

T3 中误导性的权限保证是 T3 的 bug。修正共享行为，使能力和权限声明与协议实际能强制执行的内容一致。

<a id="honest-capabilities-and-permissions"></a>

## 诚实的能力与权限

- **只声明 provider 真正支持的能力。** 关闭 provider 不具备的 fork、rollback、steering 或子 agent 能力，让 orchestration 优雅降级（例如 fork 改用可移植上下文交接）。某项能力保持开启却在运行时失败，就是一个 bug。
- **绝不模拟缺失的权限模式。** 只暴露 provider 原生强制执行的模式；不要在 T3 中通过自动回答批准来伪造某种模式。未提供的已存储模式回退到 Supervised。原生的批准和 question option ID 原样透传，并确保每个请求都可以被拒绝。
- **隐藏 plan mode，除非它会生成 proposed-plan 卡片。**
- **启动阶段来自真实信号。** adapter 将正在启动的 turn 所处步骤报告为其 provider session 上的 `startupPhase`，且仅在协议如此说明时报告：通过通知或带单一含义的被等待请求，绝不使用计时器。一旦 provider 可能正在做别的事，就清除它。客户端会显示它直到运行的首次输出。为多个 threads 提供服务的 session 用 `startupPhaseThreadId` 指明它描述的是哪一个。adapter 在 `openSession` 期间发出的任何内容都不可见，因为此时 session 尚未附加。turn 开始会重新发布 `runtime.providerSession`，因此跨越该时刻的阶段必须位于该记录上。
- **在触碰文件之前拒绝对话回退**，当 provider 无法回退其对话时（参见 [checkpoints](./01_architecture.zh-CN.md#turn-completion-and-checkpoints)）。

<a id="process-setup-and-security-boundaries"></a>

## 进程、设置与安全边界

- **健康检查必须保持被动。** 后台状态和模型探测绝不能打开会启动 MCP servers、运行 hooks 或触发登录流程的 session。将较重的探测留给显式刷新或设置。
- **更新只能通过可证明拥有它的安装器执行。** 从解析出的可执行文件路径证明所有权（或使用检查自身安装的自我更新器）；对于含义不明、固定版本或只读的安装（如 Nix），保持手动操作。
- **附件留在项目 workspace 之外。** 绝不为绕过 provider 的沙箱或批准规则而将上传内容复制到项目树中。
- **T3 MCP 工具。** 注入 thread 经过认证的 MCP server，使 agent 能够访问 T3 工具，并在该 server 不可达时保持 turn 正常工作。

<a id="model-manifest"></a>

## 模型清单

内置的 [`model-manifest.json`](../../apps/server/src/provider/model-manifest.json) 支持离线启动，同时从 `main` 远程拉取的更新会在发布之间刷新元数据。内置清单按 `updatedAt` 优先于缓存的远程副本，因此**每次编辑都要提升 `updatedAt`**。将损坏版本的最低版本要求声明在清单策略中，而不是作为 driver 常量。用合成模型名测试目录和 adapter 语义，这样新增模型时无需在测试中重复配置。

<a id="cross-provider-traps-and-testing"></a>

## 跨 provider 陷阱与测试

用从真实 provider 录制、并通过真实 orchestrator、adapter 和投影回放的 replay fixtures 证明 adapter 行为。手写协议帧是在猜测线上行为；对于纯逻辑和真实 provider 无法按需触发的失败路径，使用单元测试。

已经让多个 adapter 栽跟头的陷阱：

- **延迟的配置通告。** provider 往往只在 session 打开或模型运行后才通告选项。等待通告后再应用设置，并跳过未提供的已存储选项，而不是报错。
- **`"Default"` 是哨兵值，不是模型 ID。** 绝不要把它发送给 provider；而是清除或重置 session 的模型选择。
- **过早 Stop。** 在 provider 注册 prompt 之前取消可能被忽略，或导致 session 悬置。将取消操作以 provider 的 turn-started 信号为门槛。
- **工作超出 turn 存活。** 后台任务、子 agent 和 provider 发起的续接可能在 T3 的 turn 已结算后才报告。按子 agent（而非当前运行）路由子 agent 更新，按需请求续接，并报告待处理的后台工作，以便空闲清理不会杀死 session。
- **终态结算。** 每一条终止路径（完成、Stop、provider 错误、进程退出）都必须结算未完成的工具调用、子 agent 和待处理请求。
- **用量限制。** 将配额/速率限制错误归类为 `usage_limit`（可用时附上重置时间），而不是通用失败。
- **符号链接的 workspace。** 测试符号链接路径（如 macOS `/tmp`）；比较规范化路径的 provider 在 cwd 处理不一致时会出问题。
