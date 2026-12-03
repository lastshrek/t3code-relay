<a id="connection-runtime"></a>

# 连接运行时

Web、桌面和移动端在 `packages/client-runtime` 中为每个 environment 共用一个连接所有者。平台代码提供存储、凭据、网络信号和生命周期事件；React 视图消费该运行时。将重试与 session 所有权放在这里，可避免出现相互竞争的重连循环。

<a id="one-transport-retry-owner"></a>

## 唯一的传输重试所有者

- [supervisor](../../packages/client-runtime/src/connection/supervisor.ts) 是传输重试的唯一所有者。端点解析和打开 RPC session 都只尝试一次。瞬时故障使用带抖动、有上限的指数退避，且只有在连接保持稳定后才重置；离线和认证失败会等待显式唤醒。
- 进入前台、网络变化、显式重试和离线报告都会探测已建立的 session，而不是盲目重连（操作系统的离线报告常常是错的，尤其是 loopback）。只有探测失败才会替换 socket。
- [registry](../../packages/client-runtime/src/connection/registry.ts) 按 environment 划分连接作用域。非主动断开会保留注册和缓存的 projection；显式移除会关闭作用域并清除凭据、缓存和草稿。云账户变更只作用于 relay 注册，绝不能丢弃直接配对的 environment。

<a id="http-authorization-vs-socket-lifetime"></a>

## HTTP 授权与 socket 生命周期

RPC socket 在升级时认证，而 HTTP 请求从[授权服务](../../packages/client-runtime/src/authorization/service.ts)获取当前凭据。绝不要因为 HTTP 刷新失败而拆除健康的 socket——续期失败属于 HTTP 操作本身。访问令牌即将过期的活跃 socket 会在同一 session 上原地续期，以免打断正在进行的对话。session 列表会保留凭据过期后未被撤销的已连接 session，使活跃连接仍可管理，而不必延长凭据的有效期。

<a id="transport-health-and-data-freshness-are-separate"></a>

## 传输健康与数据新鲜度相互独立

- socket 打开并不表示 environment 可用。RPC session 会等待 server 的初始配置，shell 和 Thread 订阅各自维护同步状态。当传输健康时，绝不要把失败的订阅标记为"重连中"。
- 缓存的 projection 在离线时仍可读取，但绝不能暗示存在实时连接，也不能在重连时覆盖更新的实时数据。
- **Shell 快照有意是不完整的。** server 会按需省略空闲的子 agent 和较旧的已结束 Thread；被省略的行可通过 thread-family、shelf 和搜索查询加载。因此，shell 中缺少某行并不能证明 Thread 已被删除——基于不存在就删除数据或 worktree 的代码必须先通过 family 或 server 验证。

<a id="subscriptions-caching-and-mutations"></a>

## 订阅、缓存与变更

- [Thread 详情](../../packages/client-runtime/src/state/threads.ts)将订阅生命周期与缓存生命周期分离：已挂载的消费者共享一个实时流（最后一个卸载时停止），而短期缓存保留状态及其回放游标，以便快速返回导航。
- 只有在更新完成后，才一起提交缓存状态和回放游标。取消操作不得将游标推进到已应用数据之后，旧作用域也不得覆盖新作用域的缓存。
- 持久化订阅会自动跟随替换后的 session。重连绝不会自动重放变更——重试和幂等性由每个操作自己负责。
