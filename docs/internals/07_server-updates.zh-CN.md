<a id="server-updates"></a>

# Server 更新

<a id="launcher-ownership-and-compatibility"></a>

## Launcher 的所有权与兼容性

[stable launcher](../../apps/server/src/serviceLauncher.ts) 拥有由 systemd、launchd 或 Task Scheduler 选择的运行时，并且是持久化服务状态的唯一运行时写入者。server 子进程通过继承的 IPC 请求更新，绝不重写自己的服务定义。前台 CLI 进程不会自我更新。

远程更新只替换 server 子进程，不替换 launcher，因此在 launcher 协议升级后，所有现有的后台服务都会落后。除非确无可能，否则让新的 server 运行时兼容上一版 launcher 协议，并在预检阶段验证协议兼容性。

安装使用精确版本，并在发布不可变运行时之前进行 stage 和预检，确保重启不依赖 npm 缓存清理或滚动的 tag。

<a id="commit-boundary-and-database-rollback"></a>

## 提交边界与数据库回滚

1. 在停止旧子进程之前，先持久化记录待处理的更新（原子重命名 + fsync）。
2. 如果磁盘放不下数据库快照，则拒绝更新。旧子进程退出后，每次更新对 SQLite（main、WAL、SHM）做一次快照，使失败的试验性迁移无需向下迁移即可回滚。重试时绝不覆盖该快照。SQLite 之外的文件（如附件）不在该回滚边界内。
3. 以试验方式启动新运行时。它必须完成迁移、获取可能失败的依赖、绑定 HTTP，并在激活闸门处保持长生命周期的 root，然后才能报告 `prepared`。
4. 只有在 launcher 持久化提交新版本并回复 `committed` 之后，子进程才可以释放激活闸门并接受工作。试验失败或超时时会停止，并在启动旧版本之前恢复快照。

<a id="client-acknowledgement"></a>

## 客户端确认

被接受的更新 RPC 仅表示待处理。客户端会将 launcher 的更新 ID 与重连后的就绪状态关联，以区分提交与回滚。桌面端更新采用两阶段交接（连接时准备 token，收到后再提交），因为安装会停止内置的后端。

<a id="recovering-interrupted-threads"></a>

## 恢复中断的 Thread

- 启动时，在接纳新工作之前先清理与丢失进程关联的 effect。
- 将重启后继续的意图持久化到 durable outbox，并等待激活后再执行，这样慢速 Provider 就不会延迟就绪状态或 launcher 的提交边界。
- 对每个未完成的 Turn 限制连续崩溃恢复次数，避免崩溃的 Turn 无限循环。
- 绝不自动继续已归档、已完成、已暂缓、用户已停止，或正在等待用户阻塞操作（审批、问题或 secret）的 Turn。
