<a id="relay-observability"></a>

# Relay 可观测性

relay 的 Alchemy 技术栈（`infra/relay`）提供按 stage 划分的 Axiom 数据集（`t3-code-relay-traces-<stage>`、`t3-code-mobile-logs-<stage>`、`t3-code-mobile-metrics-<stage>`）、作用域限定的只写摄取 token、`t3-code-mobile-sourcemaps-<stage>` R2 bucket，以及健康仪表盘（`t3-code-relay-health`、`t3-code-mobile-health`）。

优先使用 Axiom 仪表盘和 APL 查询，而不是 tail Cloudflare Worker。脚本化查询使用账户级 `AXIOM_TOKEN` + `AXIOM_ORG_ID`（运行时摄取 token 是只写的）。Effect HTTP 属性位于 `attributes.http.*` 下，relay 自定义注解位于 `attributes.custom` 下。

<a id="alerts"></a>

## 告警

当设置 `RELAY_ALERT_NOTIFIER_ID` 时，[`infra/relay/src/monitoring.ts`](../../infra/relay/src/monitoring.ts) 中的阈值监控器会激活（可选警告发送到 `RELAY_WARNING_NOTIFIER_ID`）。监控器统计 HTTP 状态码，而不是 span 错误——relay 超时 9 秒会返回 504，即使没有 span 错误标记；`/connect` 返回 502 对离线主机来说是正常的。

- **Link / 隧道恢复失败 / Cloudflare 429：** 在 `t3-code-relay-health` 上查看 "Link failures by reason" 和 Cloudflare API 状态。持续 429 表示 Cloudflare API 限流或恢复循环；Postgres 缓慢则指向 DB/Hyperdrive。
- **环境不可达：** 在归咎于主机之前，先检查 Cloudflare Tunnel 状态和最近的 relay 部署。
- **推送投递失败：** 检查 `relay.apns_deliveries.process_signed_job` 或 `relay.fcm.process` 错误——APNs 密钥过期或 FCM service account 失效会导致每个任务都失败。
- **流量骤降：** 先检查 `https://relay.t3.codes/health`。
- **隧道清理停止 / 删除失败：** 检查 `relay.managed_endpoint_reaper.sweep` span 和 Cloudflare API 错误。要在事故期间暂停清理，请设置 `RELAY_TUNNEL_CLEANUP_MODE=off` 并重新部署 relay（见 [Managed tunnel cleanup rollout](./03_release.zh-CN.md#managed-tunnel-cleanup-rollout)）。
- **账户删除失败：** 某个 Clerk 账户删除持续失败。`select * from relay_account_deletions where completed_at is null order by attempts desc` 可以查出是哪一个，每个 `relay.account_deletion.process_pending` sweep 下失败的 `relay.account_deletion.delete_account` span 会指出阶段（通常是 Cloudflare 隧道拆除）。该行会保留并每 5 分钟重试一次，直到成功。

<a id="mobile-crashes-and-errors"></a>

## 移动端崩溃与错误

移动应用将 `expo-observe` 遥测发送到 relay（`/v1/mobile/observe`），relay 再将日志、指标和 span 转发到 Axiom，并使用 R2 中的 source map 对发布版 Hermes JS 堆栈进行符号化（`relay.symbolication.status` 记录结果）。

- **统计真实的原生崩溃：** 致命 JS 错误也会触发原生 abort；统计原生崩溃时应过滤掉 `relay.crash.js_fatal`（以及表示内存压力或被用户上划关闭的 Android OS `SIGKILL`）：

  ```apl
  ['t3-code-mobile-logs-prod']
  | where ['attributes.expo.error.source'] == 'nativeCrash'
  | where isnull(['attributes.relay.crash.js_fatal'])
  | summarize count() by ['attributes.exception.type'], ['attributes.exception.message']
  ```

- **符号化 iOS 原生崩溃：** 从 R2 下载该构建的 dSYM 压缩包 `ios/dsym/<easBuildId>.zip`，并解析偏移量（`T3Code + <offset>`）：

  ```sh
  unzip <easBuildId>.zip
  atos -arch arm64 -o T3Code.app.dSYM/Contents/Resources/DWARF/T3Code -l 0x100000000 \
    $(printf '0x%x' $((0x100000000 + <offset>)))
  ```

- **Source map 上传密钥：** `MOBILE_SOURCEMAPS_R2` 来自 Alchemy 输出 `mobileSourceMapsUploadCredentials`（`cd infra/relay && vp exec alchemy state read T3CodeRelay/prod/output`）。将其保存为 GitHub Actions secret（用于 OTA 更新）以及 EAS `production` 专用 secret（绝不要放到 `preview`，因为它运行 PR 代码）。
- **移动端告警（[`infra/relay/src/mobileTelemetry/monitoring.ts`](../../infra/relay/src/mobileTelemetry/monitoring.ts)）：** 发布后立刻出现的崩溃激增通常意味着 OTA 有问题——在 EAS 中回滚。Android OS-kill 激增滞后于发布，指向内存泄漏或主线程卡顿。
