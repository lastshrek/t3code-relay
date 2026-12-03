<a id="remote-architecture"></a>

# 远程架构

每个连接通过 HTTP 和 WebSocket 把一个客户端连接到一个环境。直接访问、Tailscale、SSH 和 T3 Connect 改变的是客户端访问服务端的方式；它们不会引入不同的执行模型。

<a id="identity-is-independent-of-the-route"></a>

## 身份与路径无关

- 环境在重启和端点变更时保持其 ID。仓库身份可以关联跨环境的 clone（PR 功能优先使用 `upstream`，fork 按 `origin` 分组），但工作绝不会静默跨越环境。
- [环境 ID 初始化](../../apps/server/src/environment/ServerEnvironment.ts)以原子方式发布并保留修复状态，使并发的初始化者选择同一个胜者；不要把这个恢复状态当作临时清理掉。
- **路由是不可信的提示。** 只有发起连接的客户端才能证明可达性。当可共享的端点不可用时，绝不要回退到 loopback（loopback 指向的是客户端自己的机器）。在发送凭据之前，先验证直接或获知的路由确实以预期的环境应答，绝不要让通过 HTTPS 配对的 token 降级为明文 HTTP。
- Pull Request 路由信任覆盖已保存的路由集合：添加或更改路由会撤销信任；重新排序不会。

<a id="peer-links"></a>

## 对等链接

[对等链接](../../apps/server/src/peer/PeerLinks.ts)让一个环境的 agent 在另一个环境中工作，方式是作为普通 OAuth 客户端（`t3code-peer-link`）登录目标的 `/mcp`。接收方会在 Sharing & access 中像其他会话一样列出和撤销它，并负责它的过期/续期。

- **模式上限只会收窄。** 转发的调用在 `T3-Mode-Limit` 中携带调用方 agent 的模式，接收方 `/mcp` 只能与链接已批准的访问取交集，进一步向下收窄。
- **非 Full access 链接通过 `linkOrigin` 隔离。** 由对等链接启动的 Thread（以及它们派生的 fork、子 agent 和衍生 Thread）带有不可变的 `linkOrigin` 标记，由共享访问规则强制校验（[`mcp/linkOrigin.ts`](../../apps/server/src/mcp/linkOrigin.ts)）。低于 full access 时，链接的工作只能修改具有相同 origin 的 Thread，不能触碰项目、设置、定时任务或更多链接，并且跳过项目设置脚本和 Worktree 布局命令（在声明了布局的项目中，此类 Thread 的 Worktree 启动或交接会失败；恢复缺失文件夹会回到普通检出）。Full-access 链接不受隔离，因为它们的 agent 已经以接收方 OS 用户身份运行。不受隔离只回答“是谁发起的”：布局命令仍然只有在某人批准其确切文本后才运行，而对 agent 来说只能来自处于 Full access 的 Thread，这两点在每次运行时都由 [`TaskFolders`](../../apps/server/src/workspace/TaskFolders.ts) 检查。
- **命名空间化幂等 key。** 链接侧的所有调用方在接收侧共享一个会话，因此幂等 key 在转发前必须与调用方的命名空间做哈希。
- **客户端把链接的 Thread 作为标准 Thread 流读取。** [`PeerThreadRelay`](../../apps/server/src/peer/PeerThreadRelay.ts) 以只读方式代理相同的流格式，因此无需维护第二套转录 schema。

<a id="hosted-web-is-a-client"></a>

## 托管 web 是一个客户端

托管的 web 应用把连接目录保存在浏览器中，并直接连接到每个环境，不代理流量。[托管配对 URL](../../apps/web/src/hostedPairing.ts) 把后端目标放在查询参数中，把配对密钥放在 URL fragment 中，这样密钥永远不会到达托管源，随后还会从历史记录中移除它。

<a id="desktop-previews-tunnel-loopback"></a>

## 桌面预览为 loopback 建立隧道

远程环境的桌面 webview 保留 `localhost` URL，并通过环境自身源上的 `/api/preview/tunnel` 为 loopback 连接建立隧道：

- **固定 SOCKS5 代理，而不是 PAC。** Chromium 对 loopback 主机忽略 PAC 脚本。使用只把 loopback（不包括 link-local 地址）路由到隧道的固定代理，并且绝不直接回退——隧道失败或禁用时必须报错，而不是静默加载审阅者自己的 localhost。
- **媒体票据与本地所有者检查。** 桌面主进程不持有环境凭据，因此渲染进程为每次连接提供媒体票据（也跟踪路由切换）。由于 Chromium 无法向 SOCKS5 认证，而被转发的端口只是普通本地端口，在 Linux 和 macOS 上两个 listener 只服务系统判定为当前 OS 用户的连接（Linux 上通过 `/proc/net/tcp`，macOS 上通过 `lsof`），无法读取所有者的连接会被拒绝。在 Windows 上，listener 不检查所有者。

<a id="access-and-process-ownership-are-separate"></a>

## 访问与进程所有权相互独立

- Tailscale 为常规配对提供端点；认证仍由环境负责。
- [SSH 清理](../../packages/ssh/src/tunnel.ts)只在启动方启动了远程服务端时才停止它；发现已在运行的服务端必须在客户端断开后继续存在。
- 远程服务端的生命周期长于客户端版本。客户端通过通告的能力协商功能，而不是假设版本一致。进程替换使用[更新协议](./07_server-updates.zh-CN.md)。
