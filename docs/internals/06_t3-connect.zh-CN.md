<a id="t3-connect"></a>

# T3 Connect

T3 Connect 使用 Clerk 提供云端身份。relay 管理环境链接、bootstrap 凭据和托管隧道分配。常规 HTTP 和 WebSocket 流量直接从客户端流向环境的隧道主机名——relay Worker 不在数据路径中。

唯一被转发的例外是自动化 webhook（[`HookForwarder.ts`](../../infra/relay/src/hooks/HookForwarder.ts)），它给发送方一个稳定的 URL，同时把 token/签名验证留给环境，并让内容和 token 不进入 trace。选择开启的离线暂存会把原始 webhook 请求存储到每个链接一个 Durable Object 中（[`HookInboxObject.ts`](../../infra/relay/src/hooks/HookInboxObject.ts)），而不是 Queues 或 Postgres，因为暂存的请求需要按链接排序、重试时机和更大的载荷上限。

部署和 Clerk 配置见 [Connect setup runbook](../operations/02_connect-setup.zh-CN.md)。

<a id="the-relay-is-a-trusted-broker"></a>

## relay 是可信代理

- **DPoP 绑定的 bootstrap 签发。** 对于已链接的用户，relay 请环境签发一个绑定到客户端 DPoP key 的一次性 bootstrap 凭据。客户端直接与环境兑换它以获得[环境会话](./04_environment-auth.zh-CN.md)。relay 永远看不到会话 token，而没有客户端的证明 key，bootstrap 凭据毫无用处。
- **双向认证。** 环境只接受针对自身身份、已链接用户和操作的、有界且防重放的 relay 证明；relay 验证绑定到请求 nonce 和客户端证明 key 的签名环境响应，这样隧道后方的任何东西都无法冒充环境（[`CloudLink.ts`](../../apps/server/src/cloud/CloudLink.ts)、[`EnvironmentConnector.ts`](../../infra/relay/src/environments/EnvironmentConnector.ts)）。
- **明确的信任假设与设备批准。** DPoP 保护的是诚实的交换，而不是被攻破的 relay 签名 key。启用 `requireConnectDeviceApproval` 会把信任从 relay 转移到已批准的 DPoP key 指纹上：不受信任的 key 签发的凭据在拥有 `access:write` 的人批准该 key 之前无法使用，撤销某个 key 会撤销它的所有会话和待处理凭据。批准只是接纳一台已经登录所有者云端账号的设备，并且不会向批准者返回凭据，因此 `access:write` 就足够，关闭该设置也一样。
- **防劫持与防 SSRF 规则。** 托管隧道只暴露服务端自身的 loopback HTTP 源（忽略调用方提供的源）。relay 拒绝在未解除链接的情况下把活跃环境 ID 用不同 key 重新链接，只从自己的托管分配中解析端点，并且绝不在健康检查和签发请求上跟随重定向。

<a id="link-allocation-and-tunnel-lifetimes"></a>

## 链接、分配与隧道的生命周期

- CLI 授权、期望的暴露范围以及运行中的 connector 有各自的生命周期：停止状态下链接也能记录意图，logout 会撤销云端凭据而不卸载后台服务。
- 正常 CLI 关闭会释放付费隧道，但保留主机名预留和分配记录（因此环境显示为 offline 而不是 unauthorized）。客户端安装的链接和更新交接会在关闭期间保留隧道，这样更新就不用付出 DNS/路由传播延迟。
- 每次分配变更都会提升其 `generation`。解除链接会在外部拆除之前提交授权撤销，释放/回收会锁定在声明的 generation 上，因此延迟清理绝不会删除被并发重启或重新链接复用的隧道（[`ManagedEndpointProvider.ts`](../../infra/relay/src/environments/ManagedEndpointProvider.ts)）。
- 空闲隧道回收只删除那些主机已注册恢复能力的隧道（绝不删除未分配的孤儿隧道），这样无法自我修复的主机不会被处理。

<a id="t3-chat-plan-cap-link"></a>

## T3 Chat 套餐上限链接

T3 Chat 使用 WorkOS 而不是 Clerk，因此账号通过共享密钥经用户同意完成链接。T3 Chat 拥有链接和套餐状态；relay 不保存副本，只在账号达到其新建环境的默认上限时查询 T3 Chat，并以失败关闭方式回退到默认上限，不影响已有名额。

<a id="oauth-traps"></a>

## OAuth 陷阱

- 交互式客户端使用 Clerk session-template JWT；无头 CLI 使用没有 secret 的公开 PKCE OAuth 客户端。relay 必须同时接受两者。
- Loopback CLI 登录从托管的 `/connect` 页面开始，这样登录能在 Clerk 的 authorize 端点之前完成（直接跳到 authorize 会在登录重定向中丢失参数）。
- SSH 和无头会话直接使用 Clerk 的 OAuth device authorization grant 访问 Clerk 的 token 端点，该能力必须在 CLI OAuth 应用上保持启用。
