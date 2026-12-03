<a id="observability"></a>

# 可观测性

server 可观测性有三种输出：美观的 stdout 日志（本地不持久化，SSH 管理的启动除外，其日志位于 `~/.t3/ssh-launch/<state>/server.log`）、本地 NDJSON trace 文件（始终开启），以及可选的 OTLP 导出（trace、指标、日志）。

<a id="local-traces-and-event-loop-stalls"></a>

## 本地 trace 与事件循环停顿

默认 trace 路径（`server.trace.ndjson`）：

- 生产环境 / 显式 `--home-dir` / `T3CODE_HOME`：`<home>/userdata/logs/server.trace.ndjson`
- 关联 worktree 的开发运行：`<worktree>/.t3/userdata/logs/server.trace.ndjson`
- 非 worktree 的开发运行：`~/.t3/dev/logs/server.trace.ndjson`

离线汇总计数、速率和延迟百分位（即使 server 卡住或已停止也可以）：

```sh
t3 trace summary --since 30m --limit 40
# Set T3CODE_TRACE_FILE=/path/to/server.trace.ndjson for dev or copied traces
```

在活跃 span 内发出的日志（`Effect.log*`）会作为 span event 附加，除非配置了 `T3CODE_OTLP_LOGS_URL`（此时会直接导出所有日志记录以避免重复）。

事件循环停顿（>2 s）会写入 `server.eventLoop.stall` span，并追加到 trace 文件旁的 `event-loop-stalls.ndjson`。SQLite span 带有 `db.connection`（`writer`/`reader`）和 `db.lock_wait_ms`（事件循环之外的排队等待时间——在归咎于查询速度之前应先减去它）。指标只存在于进程内，除非启用了 OTLP 导出。

<a id="local-otlp-stack-grafana-lgtm"></a>

## 本地 OTLP 技术栈（Grafana LGTM）

```sh
docker run --name lgtm -p 3000:3000 -p 4317:4317 -p 4318:4318 --rm -ti grafana/otel-lgtm
```

打开 `http://localhost:3000`（`admin`/`admin`），在 shell 中导出 OTLP URL，并从同一个 shell 重启 server（从 Finder/Dock/开始菜单启动的桌面应用不会继承 shell 环境变量）：

```sh
export T3CODE_OTLP_TRACES_URL=http://localhost:4318/v1/traces
export T3CODE_OTLP_METRICS_URL=http://localhost:4318/v1/metrics
export T3CODE_OTLP_LOGS_URL=http://localhost:4318/v1/logs
export OTEL_RESOURCE_ATTRIBUTES=deployment.environment.name=development
vp run dev
```

<a id="otlp-configuration-and-kill-switches"></a>

## OTLP 配置与终止开关

- **端点：** `T3CODE_OTLP_{TRACES,METRICS,LOGS}_URL` 优先于标准的 `OTEL_EXPORTER_OTLP_{TRACES,METRICS,LOGS}_ENDPOINT` 和 `OTEL_EXPORTER_OTLP_ENDPOINT`。`T3CODE_OTLP_HEADERS` / `T3CODE_OTLP_PROTOCOL`（默认 `http/json`）只适用于 `T3CODE_OTLP_*` 端点；`OTEL_EXPORTER_OTLP_*` 端点读取 `OTEL_EXPORTER_OTLP_*` 的 headers/protocol（默认 `http/protobuf`）。Settings 中的优先级见[用户遥测文档](../user/telemetry.zh-CN.md#export-diagnostics-to-your-own-receiver)。
- **服务名称是固定的：** `t3code-server`（后端）、`t3code-desktop`（Electron 主进程，仅 trace/日志）和 `t3code-web`（UI）。`OTEL_SERVICE_NAME` 会被忽略——用 `OTEL_RESOURCE_ATTRIBUTES` 区分不同安装（例如 `deployment.environment.name=staging`）。
- **终止开关：** `T3CODE_OTEL_SDK_DISABLED`（优先于 `OTEL_SDK_DISABLED`，接受标准布尔写法；`OTEL_SDK_DISABLED` 只接受 `true`）会禁用 server 和桌面端的所有 OTLP 导出，但保留本地 trace 和 stdout。`OTEL_{TRACES,METRICS,LOGS}_EXPORTER=none` 会禁用单个信号，除非被 `T3CODE_OTLP_*_URL` 覆盖。
- **Trace 调优：** `T3CODE_TRACE_FILE`、`T3CODE_TRACE_MAX_BYTES`、`T3CODE_TRACE_MAX_FILES`、`T3CODE_TRACE_MIN_LEVEL`、`T3CODE_TRACE_TIMING_ENABLED`。
- **埋点规则：** 用 `Effect.fn("Service.operation")` 标记操作边界（见 [Effect services](../internals/02_effect-services.zh-CN.md)）。将高基数的 ID/路径放在 span 属性上，绝不要放在指标标签上。

<a id="heap-snapshots"></a>

## 堆快照

在 macOS 和 Linux 上（不包括 Windows），从 `server-runtime.json`（在 server 状态目录中，与 `logs/` 同级）获取 server PID，并向其发送 `SIGUSR2`，即可生成供 Chrome DevTools Memory 面板使用的 `<logsDir>/server-<pid>-<timestamp>.heapsnapshot`：

```sh
pid="$(jq .pid "${T3CODE_HOME:-$HOME/.t3}/userdata/server-runtime.json")"
ps -p "$pid" -o command=   # verify it is the T3 server—never signal desktop or launcher
kill -USR2 "$pid"
```

- 写入会暂停 server（堆较大时可能超过一分钟），并且需要大约与堆同等大小的可用内存——只发送一次，并避免在发生交换的主机上执行。
- 快照包含 token、secret 和 Thread 内容。绝不要公开分享，完成后请手动删除。
