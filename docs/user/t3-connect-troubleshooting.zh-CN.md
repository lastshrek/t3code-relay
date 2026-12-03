<a id="t3-connect-troubleshooting"></a>

# T3 Connect 故障排查

一次 T3 Connect 连接依次经过四个部分：

1. **本设备**通过互联网访问 T3 Connect。
2. **T3 Connect** 检查你的登录状态和主机的链接。
3. **主机的隧道**（主机上的 cloudflared）将请求传送到主机。
4. **主机上的 T3 Code** 作出响应。

连接失败时，打开 **Settings > Environments**，找到该环境并选择 **Details**。第一个标记为失败的部分就是原因所在。请在下方找到对应的章节。

要查看主机侧的情况，请在主机上运行 `t3 connect status`，或在主机上打开 **Settings > Sharing & access**。两者都会从主机检查其 T3 Connect 地址，并说明失败原因。`t3 connect` 完成设置时也会运行同样的检查。此检查无法测试其他设备的网络。如果问题只出现在一台设备上，请在该设备上使用 **Details**。

<a id="the-hosts-tunnel-is-offline"></a>

## 主机隧道离线

T3 Connect 无法连接到主机的隧道。这意味着以下情况之一：

- 主机处于睡眠、关机或离线状态。
- 主机上未运行 T3 Code。
- 主机的网络屏蔽了隧道。参见 [Port 7844 is blocked on the host](#port-7844-is-blocked-on-the-host)。

修复方法：

1. 确保主机处于唤醒状态并运行着 T3 Code。
2. 在主机上运行 `t3 connect status`。它会指出主机侧的问题。
3. 如果主机长时间离线，T3 Connect 会移除其隧道。在主机上启动 T3 Code 并更新到最新版本，它会获得一条新隧道。

<a id="port-7844-is-blocked-on-the-host"></a>

## 主机的 7844 端口被屏蔽

主机上的隧道通过 7844 端口以 TCP 和 UDP 向外连接到 Cloudflare。两种隧道协议（QUIC 和 HTTP/2）都使用该端口。当主机网络屏蔽该端口时，隧道无法启动，但正常的网页流量仍然可用。主机看起来是在线的，因此这个问题很容易被忽略。

常见原因：

- **主机上的 Tailscale exit node。** 主机的所有互联网流量都经过 exit node，而该网络屏蔽了 7844 端口。在主机上运行 `tailscale set --exit-node=` 关闭 exit node，或在 exit node 所在网络上允许 7844 端口的出站连接。
- **主机上的 VPN。** 办公 VPN 通常屏蔽未知端口。请申请允许 7844 端口，或改用直连路由（见下文）。
- **防火墙或严格的网络。** 允许 TCP 和 UDP 7844 端口出站。

如果无法解除端口屏蔽，你可以在不使用 T3 Connect 的情况下连接。当主机和本设备位于同一个 Tailscale 网络时，将主机的 Tailscale 地址添加为直连路由。参见 [通过多种方式访问同一台机器](./remote-access.zh-CN.md#reach-one-machine-several-ways)。

<a id="the-tunnel-works-but-t3-code-does-not-answer"></a>

## 隧道正常，但 T3 Code 无响应

主机的隧道已建立，但无法连接到主机上的 T3 Code。常见原因：

- 主机上的 T3 Code 已停止、崩溃或仍在启动中。
- T3 Code 在其他端口上重启，例如更新之后，而隧道仍指向旧端口。
- 服务器通过 `T3CODE_HOST` 只绑定了一个网络地址。隧道将请求发送到 `127.0.0.1`，因此服务器也必须监听该地址。

修复方法：在主机上重启 T3 Code。如果是后台服务，运行 `t3 service restart`。然后在主机上运行 `t3 connect status`。

<a id="the-t3-connect-address-does-not-resolve-or-answer"></a>

## T3 Connect 地址无法解析或无响应

主机的 T3 Connect 地址无法解析、拒绝连接、安全（TLS）连接失败或未能及时响应。

修复方法：

1. 确保主机处于唤醒状态且在线。
2. 在主机上运行 `t3 connect status`。
3. 如果检查仅在主机上失败，请检查主机的 DNS、VPN 或代理。如果提示主机网络缓存了旧结果，请等待：通常约 30 分钟内会自动清除。
4. 如果提示该地址不再指向本机的隧道，说明该环境可能已从 T3 Connect 移除。重新链接：在桌面端主机上，在 **Settings > Sharing & access** 中关闭再打开 **T3 Connect**。在命令行主机上，运行 `t3 connect link`，然后重启 T3 Code。

<a id="this-device-cant-reach-t3-connect"></a>

## 本设备无法访问 T3 Connect

问题出在本设备的网络，而不是主机。本设备无法访问 T3 Connect，或者可以访问 T3 Connect 但无法访问主机的隧道地址。

修复方法：

1. 检查本设备的互联网连接。在强制门户（captive）或无网络的 Wi-Fi 上，设备可能显示在线，但实际上无法访问任何内容。
2. 本设备上的 VPN、防火墙、广告拦截器或 DNS 过滤器可能会屏蔽 T3 Connect。暂时关闭它们进行测试。
3. 在 iPhone 上，Wi-Fi 设置中的 Connectivity Assist 可能会破坏 T3 Connect。关闭它进行测试。
4. 换一个网络，或添加通往主机的直连路由，例如其 Tailscale 地址。参见 [通过多种方式访问同一台机器](./remote-access.zh-CN.md#reach-one-machine-several-ways)。

<a id="sign-in-account-or-link-problems"></a>

## 登录、账户或链接问题

本设备的 T3 Connect 登录尚未就绪，或者 T3 Connect 在你的账户与主机之间没有有效的链接。

- **主机链接到了其他账户。** 在本设备和主机上登录同一个 T3 Connect 账户。在主机上运行 `t3 connect logout`，然后运行 `t3 connect`。
- **主机上的 T3 Connect 已关闭，或主机只发布 agent 活动。** 在主机上打开 **Settings > Sharing & access** 并打开 **T3 Connect**，或运行 `t3 connect`。
- **主机已链接，但服务器尚未应用该链接。** 重启主机上的服务器：退出并重新打开 T3 Code 桌面应用、运行 `t3 service restart`，或停止 `t3 serve` 后再次运行。
- **本设备的登录已过期，或主机不再接受本设备。** 退出 T3 Connect 并重新登录。
- **本设备仍在加载 T3 Connect 登录状态。** 稍等片刻；T3 Code 会自动重试。如果一直等待，请在本设备重新加载或重启 T3 Code。
- **主机正在等待你批准本设备。** 主机要求对新设备进行审批。在已连接的设备上批准本设备显示的验证码，或在主机上运行 `t3 auth connect-device approve <code>`。参见 [批准新设备](./remote-access.zh-CN.md#approve-new-devices)。
- **你的账户已达到隧道数量上限。** 从 T3 账户的 T3 Connect 页面移除不再使用的环境，或[链接付费 T3 Chat 账户](./remote-access.zh-CN.md#more-machines-with-t3-chat)以获得更高上限。然后重启主机上的 T3 Code。

<a id="the-clock-is-off"></a>

## 时钟不准确

T3 Connect 使用短期有效的证明对请求签名。当本设备或主机的时钟偏差几分钟时，T3 Connect 会拒绝这些请求。在两台设备上都开启自动日期和时间，然后重试。

<a id="the-host-runs-an-older-t3-code"></a>

## 主机运行的是旧版 T3 Code

本应用需要主机上运行更新版本的 T3 Code。请更新主机上的 T3 Code。参见 [更新 T3 Code](./updating.zh-CN.md)。

<a id="t3-connect-returned-an-error"></a>

## T3 Connect 返回错误

| 错误                                                 | 修复方法                                                                                                                                            |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `environment_link_limit_exceeded` 或托管隧道数量上限 | 移除不使用的环境或链接付费 T3 Chat 账户，然后重启主机上的 T3 Code。                                                                                 |
| `auth_invalid` 或 `invalid_bearer`                   | 运行 `t3 connect login`。如果凭据已被撤销，先运行 `t3 connect logout`，再运行 `t3 connect`。登录后重启服务器。                                      |
| 链接证明过期或无效                                   | 检查主机的日期和时间，更新 T3 Code，然后重启它。                                                                                                    |
| 无法识别错误内容的 HTTP 403                          | 如果主机要求批准新设备，请在更新本设备上的 T3 Code 后批准它。否则检查 relay 访问权限、代理和防火墙规则。请保留任何 Cloudflare Ray ID 用于错误报告。 |
| HTTP 408、429 或 5xx                                 | 等待几分钟。T3 Code 会自动重试临时性失败。                                                                                                          |

修复永久性拒绝问题后，使用 `t3 service restart` 重启主机的服务器。对于前台服务器，停止它后重新运行 `t3 serve`。

如果 SSH 关闭时主机上的 T3 Code 随之消失，参见 [后台服务故障排查](./background-service.zh-CN.md#troubleshooting)。

<a id="report-a-problem"></a>

## 报告问题

如果以上方法都没有帮助，请在 [GitHub](https://github.com/pingdotgg/t3code/issues) 上提交 issue。请包含：

- 环境 **Details** 中 **Copy diagnostics** 的文本。
- 主机上 `t3 connect status` 的输出。
- trace ID（如有显示）。
- 如果隧道之前断开过，提供主机的隧道日志 `relay-client.ndjson`，位于日志文件夹（默认为 `~/.t3/userdata/logs`）。该日志记录隧道连接、警告、退出和重启的时间，并已移除隧道 token。
