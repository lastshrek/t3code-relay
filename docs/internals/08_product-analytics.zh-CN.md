<a id="product-analytics"></a>

# 产品分析

产品分析的投递由 server 负责。在此定制构建中，分析功能为选择加入且默认关闭（需要 `T3CODE_TELEMETRY_ENABLED=true`）。客户端从不加载 PostHog 浏览器 SDK，PostHog person profile 保持禁用，且未建立认证连接就访问托管 Web 版不计为产品使用。

<a id="identity"></a>

## 身份

- 显式启用后，`distinct_id`/`installId` 由随机的安装 ID 派生。分析关闭时不会读取或创建身份文件。
- 不会读取 T3 Connect、Codex、Claude、Provider 账户或客户端设备的身份，也不会将其附加到分析中。连接 URL 仅带描述性的客户端元数据，不含账户或设备哈希。

<a id="attribution-boundaries"></a>

## 归属边界

- 客户端维度（`surface` 等）属于事件对应的 WebSocket 连接，绝不是 server 全局的"当前客户端"。保持客户端维度与 server 维度分离；缺失的客户端元数据应保持未知，不要用 server 属性回填。
- 活跃使用报告统计 `client.turn.requested`（按命令 ID 去重），而不是连接数（T3 Connect 会话每小时续期）。

<a id="collection-boundary-and-delivery"></a>

## 采集边界与投递

- 负载严格限定为产品元数据、闭合的契约枚举和规范化度量：绝不附带提示词、文件路径、凭据、原始 Provider 负载、设备名称、会话 ID 或用户命名的 Provider 实例 ID。内置清单或厂商自身模型列表中的模型上报其目录 slug，别名和路由 ID 会映射到该 slug。任何其他模型 ID 都可能包含用户名、部署名或本地文件，因此只上报 `custom:<driver>`。
- 唯一的例外是选择加入的 `agent.feedback`，[`FeedbackService`](../../apps/server/src/feedback/FeedbackService.ts) 会清除其中的路径、私有值和类似密钥的字符串，并且仅在用户明确预览并发送时才附带有限的会话轨迹。每份报告以其自身的 ID 发送，不带 `installId` 或主机属性，且独占一个请求，因此无法关联到某个安装或其他报告；未附带预览就发送的报告只包含其分类。
- 投递（[`AnalyticsService.ts`](../../apps/server/src/telemetry/AnalyticsService.ts)）为每个事件附加 UUID，失败时退避，并在有限次重试后丢弃批次，避免卡住的批次无限循环。
- 在此定制构建中，产品分析和 relay tracing 默认关闭；需显式设置 `T3CODE_TELEMETRY_ENABLED=true` 才能选择加入。
