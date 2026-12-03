<a id="running-t3-code-in-the-background"></a>

# 在后台运行 T3 Code

在 Linux、macOS 和 Windows 上，T3 Code 可以作为你的用户服务运行，这样你无需保持终端打开。

<a id="manage-the-service"></a>

## 管理服务

先安装 `t3` CLI（[Install T3 Code](./install.zh-CN.md#command-line)），然后在将托管 T3 Code 的机器上运行以下命令：

| 任务                   | 命令                   |
| ---------------------- | ---------------------- |
| 设置从其他设备访问     | `t3 up`                |
| 查看其他设备如何访问   | `t3 status`            |
| 安装并启动             | `t3 service install`   |
| 检查状态和日志位置     | `t3 service status`    |
| 升级到新版本           | `t3 update`            |
| 重启                   | `t3 service restart`   |
| 停止并从开机启动中移除 | `t3 service uninstall` |

卸载服务不会改动你的项目、Thread 和设置。再次运行 `t3 service install` 可修复 `t3 service status` 报告为已损坏的服务。

`t3 update` 会下载你所在频道的最新版本，并将 `t3` 和服务切换到该版本。重启会中断正在运行的 agent 轮次、终端和远程客户端，因此会先询问；回答否，服务会继续使用旧版本，直到你运行 `t3 service restart`。在脚本中使用 `--yes` 可跳过询问。手动启动的服务器会保持运行；停止并重新启动它才能使用新版本。更新前请等待任何已经在进行的远程更新完成；要与远程客户端版本保持一致，请遵循 [更新 T3 Code](./updating.zh-CN.md)。

传入精确版本（`t3 update 0.0.42`）可固定版本，`--channel nightly` 可切换发布轨道，`--allow-downgrade` 可回退。`preview` 是维护者测试轨道：其构建可能损坏，且永远不会作为更新提供，因此安装程序和 `t3 update` 在安装前都会要求确认。

`t3 uninstall` 会在显示列表并询问一次后，移除后台服务、`t3` 启动器和已下载的版本。`~/.t3/userdata` 下的项目、Thread 和设置，以及 T3 home 下的 `service.env` 会保留。在脚本中传入 `--yes` 可跳过询问。

<a id="local-network-access"></a>

## 本地网络访问

新服务只在本机响应。其他设备通过 T3 Connect 访问它，或者你在 `t3 up` 中选择本地网络后直接访问（或运行 `t3 up --lan`，它会在 `service.env` 中设置 `T3CODE_LAN=true`）。之后它会监听本地网络和 Tailscale 地址，因此同一网络上的桌面应用和移动应用会直接连接，而不经过 T3 Connect。它仍然不会在公网地址上响应。同一网络上的任何人都可以访问该端口，因此只有配对码用来阻止他们。托管的网页应用 app.t3.codes 始终使用 T3 Connect，因为浏览器会阻止 HTTPS 页面发起普通的 HTTP 请求。

在 `T3CODE_LAN` 出现之前安装的服务会继续监听本地网络。`t3 status` 会说明这一点，`t3 up --no-lan` 可将其关闭。任何 `T3CODE_HOST` 值都会取代此设置。

<a id="configure-the-service-environment"></a>

## 配置服务环境

将自定义环境变量放在服务的 T3 home 目录下的 `service.env` 中，通常为 `~/.t3/service.env`。该文件在服务安装和更新后会保留。例如：

```dotenv
T3CODE_PORT=3773
T3CODE_HOST=127.0.0.1
```

使用 `KEY=VALUE` 条目，值中若包含空格或 `#` 请加引号。值是字面量：不会执行 shell 命令或变量展开。条目会覆盖继承的服务环境，但 `PATH`、`T3CODE_HOME`、`T3_BOOT_SERVICE_UNIT` 和 `T3_SERVICE_LAUNCHER_CONTEXT`（包括大小写变体）除外。

更改文件后运行 `t3 service restart`。更改在服务再次启动时生效；仅切换服务器版本会保留当前值。对于在支持 env 文件之前安装的服务，请用最新版 CLI 运行一次 `t3 service install`。文件不存在会被忽略；其他读取失败会阻止服务启动。如果文件包含凭据，请用 `chmod 600` 限制对该文件的访问（默认 T3 home 为 `chmod 600 ~/.t3/service.env`）。

<a id="platform-support"></a>

## 平台支持

Linux 需要 systemd 用户服务。设置过程会启用 lingering，使 T3 Code 在开机时启动并在注销后继续运行。如果这需要管理员权限，设置过程会在更改服务前打印一条恢复命令。

macOS 在你登录时启动服务，注销时停止。要实现无人值守的远程访问，请保持 Mac 登录并处于唤醒状态。在 Mac 屏幕前无人登录时通过 SSH 安装，可能会在最后一步启动失败；服务仍然已安装，会在下次登录时启动。

Windows 在你登录时启动服务，注销时停止。它以 `t3code-<domain>-<user name>` 任务在 Task Scheduler 中无窗口运行，如果退出，Task Scheduler 会在一分钟内重新启动它。要实现无人值守的远程访问，请锁定屏幕而不是注销，并保持 PC 唤醒。在 PC 上无人登录时通过 SSH 安装可能会在最后一步启动失败；服务仍然已安装，会在下次登录时启动。

`t3 up` 在你设置 T3 Connect 时会安装服务，但两者是分开管理的。退出 T3 Connect 登录不会停止或卸载服务。

<a id="keep-the-server-responsive-when-agents-use-all-memory"></a>

## 在 agent 占满内存时保持服务器响应

在 Linux 上，agent 的运行优先级已经低于服务器。但当它们占满机器内存时，内核仍可能拖慢或停止服务器，因为只有管理员才能为它预留内存。以普通用户身份运行：

```sh
t3 service protect
```

它会显示将要更改的系统设置，在应用前询问，然后要求输入 sudo 密码。如果机器上运行着 Tailscale 或 SSH，它还会提议保护它们，以便你仍能访问该机器。内存保护会立即生效。服务器免受内核 OOM killer 影响的保护在 `t3 service restart` 后生效。`t3 service status` 会报告保护是否到位，`t3 service protect --undo` 可移除它。

<a id="troubleshooting"></a>

## 故障排查

先在主机上运行 `t3 service status`。它会打印日志路径，并在 Linux 上检查已安装的服务是否正在运行、是否启用，以及是否允许在注销后继续存在。

如果服务在 SSH 会话关闭时停止，请检查 `linger-disabled`。管理员可以通过以下命令启用 lingering：

```sh
sudo loginctl enable-linger "$(id -un)"
```

通过 SSH 时，允许 sudo 提示输入密码：

```sh
ssh -t your-server 'sudo loginctl enable-linger "$(id -un)"'
```

然后以普通用户身份重试服务设置。只使用 sudo 运行 `loginctl` 命令；以 root 身份运行 T3 Code 会创建独立的安装和 Connect 身份。没有管理员权限时，请在终端中运行 `t3 serve` 并保持该会话打开。

| 状态问题                                | 下一步                                                                                                |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `linger-unavailable`                    | 运行 `loginctl show-user "$(id -un)" --property=Linger` 并检查 systemd-logind 是否可用。              |
| `user-manager-unavailable`              | 以服务用户的登录会话运行 `systemctl --user status`；检查你发行版对 systemd 用户会话的支持。           |
| `service-disabled` 或 `service-stopped` | 阅读日志，在 Linux 上查看 `systemctl --user status t3code.service`，然后使用 T3 Code 打印的修复命令。 |
| `restart-pending`                       | 已安装较新版本，但服务仍在运行旧版本。运行 `t3 service restart`。                                     |

在 macOS 上，如果服务不再在登录时启动，请检查 **System Settings → General → Login Items**。如果 agent 工作无法访问 Desktop、Documents 或 Downloads，可能需要为 `~/Library/LaunchAgents/com.t3tools.t3code.service.plist` 中 `ProgramArguments` 列出的 `t3` 可执行文件授予 Full Disk Access。

T3 Connect 登录后的失败，参见 [连接故障排查](./t3-connect-troubleshooting.zh-CN.md)。

<a id="reclaim-database-space"></a>

## 回收数据库空间

T3 Code 运行时会自动移除超过一天的内部历史；你的对话会保留。在此功能之前创建的数据库仍会在磁盘上占用已释放的空间，直到一次性离线修复将其归还并开启自动收缩。当至少可回收 1 GiB 时，Settings > Maintenance（网页和桌面）或 Settings > Maintenance（移动端）会建议进行修复。

当桌面应用或后台服务在该机器上运行 T3 Code 时，在网页端或桌面端的 Settings 中选择 **Reclaim**。T3 Code 会检查可用磁盘空间，然后停止、修复数据库并重新启动。修复期间它处于离线状态，正在运行的 agent 会停止。如果修复失败，Settings 会显示原因。

在其他情况下，例如手动启动的服务器，请在托管环境的机器上运行 `t3 doctor`。它会报告数据库大小和可回收空间，然后询问要运行哪些修复；传入 `--fix` 可不提示直接运行推荐的修复（用于脚本），或传入 `--dry-run` 只报告。同一数据目录的已安装后台服务会为修复而停止，并在之后重新启动，即使修复失败也是如此。先退出手动启动的服务器或桌面应用：修复会拒绝处理正在使用的数据库，并在能判断时指出占用它的服务器进程。修复运行期间，为同一数据目录启动的服务器（例如通过 SSH 连接的桌面应用）会被拒绝，直到修复结束。使用 `--base-dir` 可指定其他数据目录。

修复所需时间随整个数据库的大小增长，而不仅是它回收的空间，在大型数据库或慢速磁盘上可能超过一小时；`t3 doctor` 会显示每个正在运行的步骤。它通过临时副本重建数据库，因此需要约为仍在使用的空间两倍（数据库大小减去可回收空间）的可用空间：一份在系统临时目录（在 Linux 和 macOS 上为 `TMPDIR`，未设置时为 `/var/tmp`），另一份在数据库旁边用于其 write-ahead log。

如果你从 0.1.0 之前的版本升级，其数据库（`state.sqlite`）仍会保留在当前数据库旁边，以便回滚。`t3 doctor` 会提供删除它的选项，但绝不会替你选中该修复，`--fix` 也会跳过它：一旦删除，0.1.0 之前的版本启动时将没有 Thread 和设置。如果你尚未删除的任何项目或 Thread 在当前数据库中缺失，它不会提供删除选项，因此旧文件仍可用于恢复。
