<a id="environment-authentication"></a>

# 环境认证

环境签发自己的会话并强制其能力。云端身份和 relay 凭据属于另一个信任边界，见 [T3 Connect](./06_t3-connect.zh-CN.md)。relay token 绝不等于环境登录。整体威胁模型见 [SECURITY.md](../../SECURITY.md)。

<a id="scoped-sessions-and-delegation"></a>

## 限定范围的会话与委派

- **只能收窄。** 配对委派一组 scope。兑换 bootstrap 凭据只能收窄授权，绝不能扩大。客户端标签和设备元数据没有授权作用。
- **`access:write` 会交出会话持有的一切，也能撤销一切。** 每条向调用方返回凭据的路由都要求 `access:write` 以及该凭据携带的每一个 scope：配对链接、MCP 登录批准、来自已链接环境的链接码，以及访客链接（它读取一个 Thread）。撤销不受调用方 scope 限制。接纳 T3 Connect 设备不是委派；参见 [T3 Connect](./06_t3-connect.zh-CN.md)。
- **为什么默认授权包含管理 scope。** `terminal:operate` 和 `orchestration:operate` 已经授予 OS 用户执行能力（可以调用 `t3 auth session issue`），因此从默认授权中扣留 access 或 relay 管理并不是真正的边界。范围更窄的客户端会获得显式的 scope。
- **读模型中没有可恢复的 secret。** 只有创建响应返回原始配对凭据；访问列表只暴露元数据。
- **DPoP 绑定。** 浏览器 cookie、bearer token 和 DPoP token 共享限定范围的会话模型。DPoP 把 token 绑定到客户端证明 key；无效的证明必须失败，而不是回退到 bearer 认证。普通配对的 DPoP 会话就地续期，这样活跃 socket 和 Sharing & access 行保持稳定；T3 Connect、CLI 和桌面会话不会自行续期，因此撤销/解除链接会切断它们。
- **WebSocket 票据与逐 RPC 授权。** Bearer 和 DPoP 客户端在已认证的 HTTP 上签发短期票据，这样长期 token 不会出现在 socket URL 中。DPoP 的 RPC 票据在升级时仍绑定证明 key。握手成功不会授予额外权限：每个 RPC 都在 [`RpcAuthorization.ts`](../../apps/server/src/auth/RpcAuthorization.ts) 中声明并检查其所需的 scope。
- **secret 引用需要 `providers:manage`。** 请求让服务端读取某个 secret 时，除了该方法的 scope，还需要 `providers:manage`，无论引用是保存在设置中还是一次性使用（例如用引用应答 secret 请求）。类型化值只需要该方法的 scope。没有该权限的会话会隐藏 secret provider 选择器。
- **项目脚本需要 `orchestration:operate`。** 主机自己运行已保存的项目脚本，在创建 Worktree 和结算时都会运行，因此保存脚本除了 `settings:write` 还需要 `orchestration:operate`，无论它是通过 settings patch 还是项目更新传入。
- **向后兼容的 scope 演进。** token 兑换会把请求的 scope 与配对授权取交集，丢弃已退役/未知的名称，如果没有剩余 scope 则在消费链接之前失败。scope 拆分时绝不会扩大已存储的授权。认证响应保留旧版 `scopes` 以及精确的 `permissions`，让旧客户端和服务端保持兼容。

<a id="non-standard-principals"></a>

## 非标准主体

- **访客链接不是会话。** [GuestShareService](../../apps/server/src/guest/GuestShareService.ts) 签发绑定到 Thread 投影中某个分享的 HMAC token——绝不是 `SessionStore` 行——因此任何 RPC、WebSocket 或 MCP 路由都不能接受它。关闭、替换或归档该分享会撤销所有 token。访客路由还要求 T3 Connect 仍在为该链接的主机名提供服务（绝不能只依赖请求的 `Host` 头）。
- **MCP 客户端（`mcp-client`）是独立的受众。** 外部 agent 通过 PKCE OAuth 在 `/mcp` 上认证（[McpOAuth](../../apps/server/src/auth/McpOAuth.ts)），使用无状态客户端注册，这样未认证的调用方无法让服务端状态增长。用户授予的是只读访问或运行时模式上限，而不是原始 scope。每条非 `/mcp` 的 HTTP 和 WebSocket 路由都会拒绝 `mcp-client` 会话（只读 Thread 中转以及限于[对等链接](./05_remote.zh-CN.md#peer-links)的客户端配对路由除外）。每个 MCP 工具都必须在 [`McpToolAccess.ts`](../../apps/server/src/mcp/McpToolAccess.ts) 中静态声明其访问级别，仅限 Thread 的工具仍必须在 handler 中拒绝外部调用方——从工具列表中隐藏只是发现层面的措施。工作流运行会选择自己的模式，因此只有站在 Thread 可运行的最宽模式（full access，或管理员设置的低于它的上限）的调用方才能启动或更改运行、更改工作流存储的内容或读取 webhook 路径。范围更窄的调用方仍可读取运行。
- **项目的 Worktree 布局命令只有在某人批准后才运行。** 这些命令来自项目文件夹的 `t3.json`，并以服务端的 OS 用户身份运行，因此每条命令都必须先由持有 `terminal:operate` 的客户端会话批准其针对该项目的确切文本。[`TaskFolders`](../../apps/server/src/workspace/TaskFolders.ts) 是它们唯一运行的地方，并在每次运行时检查批准、托管策略以及是谁发起的。记录批准只能是客户端 RPC：`t3code/no-layout-command-approval-writes` 让写入方不会出现在任何其他模块中，包括 MCP 工具。对于 agent 自己的 Worktree 请求，低于 Full access 的 Thread 既不会获得这些命令，也不会获得项目的设置脚本，无论是否批准。发起请求的 Thread 的模式在每条命令即将运行时读取；记录的管理员 `maxRuntimeMode` 之上的 Thread 不处于 Full access，无法再被读取的发起 Thread 也不处于该模式。因等待另一条命令的回合而被搁置的命令，在启动前会再次检查是谁发起的、文件以及批准；当时被拒绝的命令没有运行任何东西，因此项目的 `remove` 也不会为它运行。
- **对等链接的客户端配对。** 只有 Full-access 的对等链接才能在被链接的环境上签发一次性客户端配对（因为 full-access agent 本来就能运行 `t3 auth pairing create`）。被链接方自己强制执行这一点，并且该操作保持为人工触发的 RPC/HTTP 路由，而不是 MCP 工具。同一路由也会签发一个代码，用于在选定访问级别下链接另一个环境，而链接侧的 RPC 要求调用方持有该级别的 scope。

<a id="reusable-dev-credential"></a>

### 可复用的开发凭据

Web 开发服务端可以接受一个固定的 `T3CODE_DEV_AUTH_TOKEN`，在同一主机名上跨 Worktree 和端口使用（见[开发 Runbook](../operations/00_development.zh-CN.md#reusable-dev-credential)）。它授予管理员访问权限，桌面和非开发服务端会忽略它。

每个环境把该值哈希进自己的数据库记录，并维护独立的 SQLite 状态、签名密钥和撤销状态。正常凭据始终优先：被拒绝的正常凭据绝不会回退到可复用的开发凭据。

<a id="the-environment-is-the-filesystem-boundary"></a>

## 环境是文件系统边界

项目是组织边界，不是文件系统沙箱。`filesystem:read` 允许读取服务端 OS 用户能读取的任何文件（例如 agent 写在临时目录中的产物）；相对路径和写入仍受 [`WorkspaceFileSystem.ts`](../../apps/server/src/workspace/WorkspaceFileSystem.ts) 约束。

签名的资产 URL 是单个规范文件的 bearer 凭据，在服务时会按设备/inode 身份重新检查（[`AssetAccess.ts`](../../apps/server/src/assets/AssetAccess.ts)）。它们绝不会授予对同级文件的访问，而且因为 `filesystem:read` 只在签发时检查，已发出的 URL 在过期前一直有效，即使会话或授权被撤销也是如此。
