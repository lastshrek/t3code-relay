<a id="remote-access"></a>

# 远程访问

将手机、浏览器或其他桌面应用连接到运行在另一台机器上的 T3 Code。工作期间，那台机器必须保持运行且可访问。

<a id="t3-connect"></a>

## T3 Connect

T3 Connect 无需设置路由器转发即可让你的其他设备访问某个环境。在主机上的桌面应用中，打开 **Settings → Sharing & access**，登录并为该环境启用 **T3 Connect**。

对于命令行主机，请运行：

```bash
t3 up
```

它会询问你的其他设备如何访问该机器：T3 Connect、本地网络，或两者。选择 T3 Connect 并按照登录说明操作。随后它会将 T3 Code 作为[后台服务](./background-service.zh-CN.md)运行。`t3 connect` 等同于 `t3 up --connect`。再次运行 `t3 up` 可更改选择，运行 `t3 status` 可查看当前选择。

你也可以不使用后台服务，而是让桌面应用保持运行并启用其本地环境。关闭桌面应用的最后一个窗口会停止其本地服务器。仅保存登录状态不会启动服务器，也不会让机器变得可访问。

在你的其他设备上，登录同一 T3 Connect 账号并选择该环境。在尚未添加任何计算机的 app.t3.codes 主页上，登录会添加链接到你账号的兼容计算机。通过 SSH 时，CLI 会打印一个浏览器链接和短码。在任意设备上打开该链接，确认短码一致，然后批准。CLI 会自行继续，因此你无需转发 OAuth 回调端口。

T3 Connect 会在需要时续期访问凭据，而不会断开健康的连接。在旧凭据过期后，pull request 的 diff 和 provider 设置仍可正常工作。续期失败只会影响该请求，不会断开原本健康的对话。

<a id="approve-new-devices"></a>

### 批准新设备

默认情况下，任何登录了你的 T3 Connect 账号的设备都可以打开已链接的机器。若要改为需要批准，请在主机上的 **Settings → Sharing & access** 中的 T3 Connect 设置里开启 **Require approval for new devices**，或在首次设置 T3 Connect 时开启。这样，即使有人接管了你的 T3 Connect 账号，未经你的批准也无法从新设备访问该机器。请检查已经批准的设备，如下所述。

新设备会等待并显示一个短码，例如 `K7QM-2XFD`。请在已连接的设备上通过提示或 **Settings → Sharing & access** 批准它。请确认短码与等待设备上的一致。在无图形界面的主机上，运行 `t3 auth connect-device list`，然后运行 `t3 auth connect-device approve K7QM-2XFD`。请求会在 10 分钟后过期，设备重试时会再次请求。拒绝会使该设备在其请求过期前无法接入。

每台设备只需批准一次。可在同一设置页面的 **T3 Connect devices** 中撤销它，或使用 `t3 auth connect-device revoke <code>`。开启批准时，设备需要再次请求；关闭批准时，它可以自行重新连接，因此在应用中撤销时会建议先开启批准。在批准关闭期间通过 T3 Connect 连接过的设备会保持已批准状态，并出现在该列表中供你检查。自你更新 T3 Code 后未曾连接过的设备会像新设备一样请求批准。较旧的应用无法显示短码，因此请在开启批准前先更新它们。

<a id="scripts-and-agents"></a>

### 脚本与 agent

当你明确指定选项时，`t3 up` 不会询问：`--connect`、`--lan` 或其 `--no-` 形式。未指定的选项保持其原有设置，`--yes` 则采用默认值。没有终端时：

- T3 Connect 登录会打印 URL 和短码。可在任意设备上批准。
- 必要的重启会直接执行，不再询问，并会停止正在运行的 agent 轮次。
- 如果尚未进行任何设置且未指定选项，`t3 up` 会停止并列出相应标志。

`t3 status --json` 会打印设置。`t3 up --help` 会列出所有标志并附带示例。

<a id="more-machines-with-t3-chat"></a>

### 使用 T3 Chat 链接更多机器

每个 T3 Connect 账号最多可链接 3 台机器。手机和浏览器不计入。付费 T3 Chat 套餐可将上限提高到 Pro 的 10 台或 Premier 的 100 台。

要链接 T3 Chat，请在 web 或桌面应用中打开账号菜单，进入 **T3 Chat**，然后选择 **Link T3 Chat**。在弹出的窗口中登录 T3 Chat 并批准。新上限会在你下次添加机器时生效。如果你取消或降级 T3 Chat，已链接的机器仍保持链接，但在重新低于上限之前无法添加更多机器。

<a id="pair-over-a-lan-or-private-network"></a>

## 通过 LAN 或专用网络配对

当其他设备可以访问主机的网络地址时，请使用直接配对。

在桌面主机上，打开 **Settings → Sharing & access**，启用 **Network access**，然后使用其他设备可访问的地址创建配对链接。更改网络访问设置会重启桌面应用。你可以在同一位置关闭它。

对于命令行主机，可在 `t3 up` 中选择本地网络，或运行：

```bash
t3 up --lan
```

对于终端中的服务器，请运行 `t3 serve --lan`。无论哪种方式，T3 Code 随后都会接受来自你的本地网络和 tailnet 的连接，因此只有配对码能阻止这些网络上的其他设备接入。

如果服务器已在运行，无需重启即可生成新链接：

```bash
t3 pair
```

用手机扫描二维码，或将配对 URL 粘贴到接收端应用的 **Add environment** 中。连接设置位于 web 和桌面端的 **Settings → Environments** 以及移动端的 **Settings → Environments** 下。诸如 `127.0.0.1` 之类的回环地址只能被打开该链接的设备访问。

在装有桌面应用的计算机上，你也可以打开打印出的 `t3code://pair` 应用链接。桌面应用会要求你确认服务器地址，然后添加它。

如果你的 HTTPS 端点使用自有证书颁发机构签发的证书，请在 Android 的安全设置中将该 CA 安装为 **CA certificate**；之后 Android 应用就会信任它。

配对会授权该设备未来的连接。每台新设备请使用新的一次性链接；重新连接无需原始 token。只要你持续使用，设备就会保持登录，直到你在主机上的 **Settings → Sharing & access** 中撤销它。30 天未使用的设备，或与早于本版本的主机配对的设备，需要重新配对。在设置中创建的链接只能在创建它的客户端上复制，前提是其 Sharing & access 页面保持打开。如果你离开或重新加载该页面，请另建一个链接来分享。

<a id="reach-one-machine-several-ways"></a>

### 通过多种方式访问同一台机器

一台机器可以有多条路由：LAN、Tailscale、其他 VPN、公共 URL、SSH 或 T3 Connect。Tailscale 与 Cloudflare WARP 等其他 VPN 共享其 `100.64.0.0/10` 地址范围，因此该范围内的地址会显示为 VPN，除非机器确认它在 Tailscale 上。要添加路由，请在该机器的路由列表中选择 **Add route**，或在 T3 Connect 列表中它旁边的选项。如果某条配对链接来自已保存机器尚不具备的地址，该链接会被拒绝；请改用 **Add route** 添加该地址。通过机器已有的地址重新配对仍然有效。新路由会按速度排序放置，你可以随时重新排列路由。

通过 T3 Connect 或已配对的地址连接时，T3 Code 还会获知该机器当前的 LAN 和 Tailscale 地址，并将它们添加为路由，因此只需通过 T3 Connect 配对一次，就足以在家中使用 LAN。当机器的 LAN 地址发生变化（例如加入另一个 Wi-Fi 网络后），获知的路由会随之更新。要获知机器的 LAN 地址，该机器必须允许网络访问：桌面应用中的 **Network access**，或 `t3 up` 中的[本地网络](./background-service.zh-CN.md#local-network-access)选项。你可以重新排序获知的路由，但不能删除它；它会随其赖以获知的路由一起消失，或在机器不再报告该地址时消失。

T3 Code 会使用第一个有响应的路由连接。外出时，无响应的 LAN 地址会被短暂检查后跳过。只有当其他路由都无法连接时，才会在它们之后再次尝试该地址。通过较靠后的路由连接时，T3 Code 会在你的网络变化、你返回应用时以及每分钟检查较靠前的路由，一旦某个可用就立即切回。如果某条路由对应的机器拒绝了此设备的登录，它会被标记为 **Sign-in refused**；请用 **Add route** 重新配对该地址以使用它。

在 web 和桌面端，选择 **Settings → Environments** 中机器名称下方的路由数量可查看其路由。拖动路由可更改顺序，或将其移除。在移动端，打开 **Settings → Environments** 下的机器并选择 **Edit**。退出 T3 Connect 登录只会移除该路由；如果仍能通过其他方式访问该机器，它仍会保留。

在 web 或桌面端，打开 **Routes** 旁边的 **Permissions**，或在移动端路由详情中打开 **Your permissions**，可查看当前连接在该环境上可执行的操作。对于远程环境，此项位于其路由详情中。此处显示的权限仅适用于标记为 **In use** 的路由；其他路由不会被检查。直接配对和 T3 Connect 使用独立的会话，可能授予不同的权限。

<a id="balance-new-threads-across-machines"></a>

### 在多台机器之间均衡新 Thread

自动均衡默认关闭。在 web 和桌面端，可在 **Settings → Environments → Load balancing** 中启用它，为跨已连接环境分组的项目中的新 Thread 自动选择机器。当两台或更多机器开启后，该部分才会出现。

每台机器初始为 **Normal**。选择 **Prefer** 可在它有可用 CPU 和内存时优先使用它，**Less often** 可减少其分担，**Manual only** 可将它排除在自动选择之外。这些是偏好设置，并非固定的流量百分比。偏好设置会在每个客户端分别保存。

composer 在为草稿选择环境时会检查符合条件的机器，然后保持该选择稳定。再次选择 **Auto balance** 可重新检查当前资源，或选择某台特定机器来覆盖它。选择分支或 worktree 也会让草稿留在那台机器上。现有 Thread 会保持在其最初所在的机器。如果资源检查不可用或所有符合条件的机器都已满载，请手动选择一台机器以继续。移动端仍保留手动选择环境的方式。

<a id="tailscale-https"></a>

### Tailscale HTTPS

将两台设备加入同一 tailnet。在桌面应用中，在 **Settings → Sharing & access** 中启用 **Tailscale HTTPS**。在同一位置关闭它可移除该路由。

你的 tailnet 需要启用 MagicDNS 和 HTTPS 证书；请参阅 [Tailscale 的 HTTPS 设置](https://tailscale.com/docs/how-to/set-up-https-certificates)。在 Linux 上，T3 Code 还需要管理 Tailscale 的权限；非 root 用户请参阅[操作员权限](https://tailscale.com/docs/reference/troubleshooting/linux/linux-operator-permission)。如果其中任何一项缺失，T3 Code 仍会启动，但无法添加 HTTPS 路由。

要使用 Tailscale HTTPS 启动命令行服务器：

```bash
t3 serve --tailscale-serve
```

对于已在运行的服务器：

```bash
t3 pair --tailscale
```

配对链接使用诸如 `https://machine.tailnet.ts.net/` 的地址。由 `pair --tailscale` 创建的映射在重启后仍会保留。可使用以下命令移除其默认端口映射：

```bash
tailscale serve --https=443 --set-path=/ off
```

如果该端口已被占用，可使用 `--tailscale-serve-port` 选择其他端口。其他配对选项请参阅 `t3 pair --help`。

<a id="hosted-web-app"></a>

### 托管 web 应用

[app.t3.codes](https://app.t3.codes) 需要 HTTPS 端点。它直接连接到你的服务器；托管配对链接不会让无法访问的后端变得可访问，也不会将 HTTP 转换为 HTTPS。打开托管配对链接会显示服务器地址，并在添加前要求你确认。

对于普通的 HTTP LAN 端点，请在可以打开它的浏览器中使用直接配对 URL，或从桌面应用配对。在移动端，未带协议头输入的 IP 地址会使用 HTTP，因此当服务器使用 HTTPS 时，请包含 `https://`。

<a id="desktop-managed-ssh"></a>

## 由桌面应用管理的 SSH

在桌面应用中，打开 **Settings → Environments → Add environment**，选择 **SSH**，并输入主机或 SSH 别名，例如 `user@example.com`。T3 Code 会在那里启动或复用服务器，并为你打开端口转发。项目、provider 凭据和 agent 工作都会留在远程机器上。

远程主机必须是 Linux 或 Apple Silicon Mac，并装有 `curl` 或 `wget`、`tar`、`sha256sum` 或 `shasum`，以及完成 [provider 设置](./install.zh-CN.md#providers)。首次启动会将 T3 Code 的服务器下载到主机上的 `~/.t3/runtime`，因此比后续启动耗时更长。

Provider CLI 必须位于该机器上非交互式登录 shell 的 `PATH` 中；可使用以下命令检查：

```bash
ssh user@example.com 'sh -lc "command -v claude codex"'
```

T3 Code 无法响应二次登录提示（例如 Duo 验证码）。在 macOS 和 Linux 上，它可以复用你在终端中已登录的连接：在 `~/.ssh/config` 中为该主机开启连接共享，运行 `ssh <alias>`，然后连接。当该连接关闭时，请在终端中重新登录并重试。

```sshconfig
Host <alias>
  ControlMaster auto
  ControlPath ~/.ssh/cm-%C
  ControlPersist 8h
```

如果应用更新后 SSH 重新连接失败，请重试启动一次。移除连接会停止由 T3 Code 启动的服务器；原本已在运行的服务器则不受影响。

每个桌面应用都会为该 SSH 连接在主机上保留一个会话，并在重新连接时复用它。可在主机上的 **Settings → Sharing & access** 中撤销不再使用的会话，或在无图形界面的主机上使用 `t3 auth session list` 和 `t3 auth session revoke <id>`。仍能通过 SSH 登录的桌面应用会在下次连接时重新配对。

有关远程主机上 Antigravity 的 Google 回调，请参阅[远程登录](./providers-antigravity.zh-CN.md#sign-in-from-a-remote-device)。

<a id="browser-on-a-remote-environment"></a>

## 远程环境中的浏览器

浏览器标签页属于环境，因此你和你的 agent 在任何设备上都能看到相同的标签页。桌面应用会直接显示其自身环境的标签页。其他每台设备，以及用于其他环境的桌面应用，都会从主机流式传输这些标签页。即使没有设备连接，agent 也会继续使用它们，`localhost` 地址会访问主机上的服务器。

你在桌面应用中为其他环境自行打开的标签页会在你的计算机上加载，因此元素选择器、截图和标注会像在本地一样工作。它的 `localhost` 地址仍会通过应用已有的连接访问主机上的服务器，无论你采用哪种连接方式。如果无法访问主机，该标签页会显示连接错误；`localhost`、`127.0.0.1` 或 `[::1]` 地址绝不会打开你自己计算机上的服务器。指向你计算机的其他名称（如 `/etc/hosts` 条目）仍会这样做。这些标签页会忽略你的系统代理设置，因此无法访问仅通过代理连接的主机，或使用私有签发证书的 HTTPS 主机。web 应用会继续以流式方式显示。

桌面应用还可以将主机上的端口转发到你的计算机，这样你计算机上的任何应用（如你自己的浏览器、`curl` 或数据库客户端）都能通过 `localhost` 访问它。可使用 Thread 的 **Servers** 列表中某个服务器上的转发按钮，或命令面板中的 **Forwarded ports**；在那里你也可以输入任意端口号并停止转发。转发会保留主机的端口号，除非该端口在你的计算机上已被占用，此时会使用一个空闲端口并显示出来。转发会在你停止它或退出应用时结束。在远程服务器上按 ⌘-click（Windows 和 Linux 上为 Ctrl-click）会转发它并在你的浏览器中打开。

转发的端口表现得像运行在你计算机上的服务器：你计算机上的任何程序都可以访问它，包括浏览器中打开的网页，因此转发的服务会像本地开发服务器一样暴露。转发只监听你计算机的回环地址，从不在你的网络上监听。在 Linux 上，它们只接受以你的用户身份运行的应用；在 macOS 和 Windows 上，登录同一计算机的其他用户也可以访问它们。

在 iPhone、iPad 和 Android 上，显示主机 `localhost` 页面的标签页在其菜单中包含 **Open on this device**。长按聊天中的 `localhost` 链接也是如此。它会在手机自身的浏览器视图中以相同的 `localhost` 地址打开该页面，因此滚动和触摸响应都是原生的。与桌面应用一样，它绝不会在手机本身上打开服务器。流式传输的标签页会保持原样，agent 也会继续使用它。每台主机在手机上保留各自的 cookie 和站点数据。在 iPhone 和 iPad 上，页面会在一个替代地址下运行，而地址栏显示 `localhost`，因此需要安全页面的浏览器功能（如剪贴板或 service worker）在此不可用。

所有这些都依托主机的预览隧道。在主机上关闭 **Settings → Sharing & access → Preview tunnel**，可阻止其他设备自行加载其 `localhost` 页面：端口转发和 **Open on this device** 会消失，已打开的隧道会关闭。标签页仍可通过从主机流式传输而工作，因此任何能使用主机浏览器标签页的人仍可在那里查看其 `localhost` 页面。管理员也可以通过[托管策略](./managed-policy.zh-CN.md#other-capabilities)关闭它。

第一个标签页会将无头 Chrome（约 120 MB）下载到 T3 home。它与 [HTML 渲染](html-renders.zh-CN.md)使用相同的浏览器，因此每台主机只需下载一次。某些 Linux 主机需要先进行[设置](#browser-host-setup)才能启动它。

agent 标签页有独立的存储，并共享一个 Chromium 进程。在向 agent 的标签页输入内容前请先接管控制权，想让 agent 继续时再释放控制权。只读连接可以观看而不改动页面。

当你拥有控制权时，标签页会与你的设备协同工作：页面复制或剪切的文本会进入你的剪贴板，页面上的文件选择器会打开你设备上的选择器，下载完成后会提供给你保存。登录窗口等弹窗会作为独立标签页打开。下载内容会保留在主机上，直到标签页关闭。音频不会在你的设备上播放。

在手机上，点击悬浮预览的角点可显示其控件，然后选择 **Pop into separate window**，以画中画形式在其他应用之上继续观看。

<a id="local-servers"></a>

### 本地服务器

浏览器会列出由你的终端和 agent 启动的进程所占用的端口。T3 Code 会读取哪个进程占用每个端口，但从不会连接它，因此列出的端口会以 `http://localhost:<port>` 打开，可能并不是网页。对于 HTTPS 服务器或特定路径，请在启动它的项目脚本上设置 **Preview URL**；T3 Code 会检查该地址并按所写内容打开。

若要停止列出端口，请在启动 T3 Code 服务器的环境中设置 `T3CODE_PORT_DISCOVERY=0`，例如后台服务的 [`service.env`](./background-service.zh-CN.md#configure-the-service-environment)，然后重启它。脚本的预览 URL 仍会显示。

<a id="browser-host-setup"></a>

### 浏览器主机设置

macOS、Windows 和 Linux 桌面可直接运行浏览器。某些 Linux 主机需要一次性设置：Ubuntu 23.10 及更高版本会阻止浏览器运行的沙箱，精简镜像和容器缺少它加载的库。发生这种情况时，服务器会在启动时说明，浏览器标签页和 HTML 预览会显示在主机上运行的命令：

```sh
sudo t3 browser setup
```

服务器会显示与你启动方式对应的准确命令行；当你用 `npx` 启动且 Node 仅安装于你的用户时，它会保留你的 `PATH`。如果 `t3` 不在你的 `PATH` 中（例如只安装了桌面应用），它会给出应用自带 `t3` 的完整路径。它会通过 AppArmor 配置允许 Chrome 的沙箱，并用 apt 安装任何缺失的库和系统字体；页面能加载却没有文字可能意味着主机没有字体。重复运行是安全的，每次运行都会重新加载 AppArmor 配置：如果浏览器在从镜像或快照恢复的主机上报告沙箱被阻止，请再次运行它，因为配置可能已在磁盘上但未被加载。不使用 `sudo` 时，它只报告将要进行的更改。

浏览器默认在 Chrome 沙箱中运行。Chrome 无法以 root 身份启动该沙箱。如果你的 T3 服务器以 root 运行，请以非 root 用户运行它，以保持沙箱启用。`t3 browser setup` 无法解决这一 root 限制。

如果你需要以 root 运行，或无法在主机上启用沙箱，请在 **T3 服务器的环境**中设置 `T3CODE_SERVER_BROWSER_SANDBOX=0` 并重启服务器。这会禁用 Chrome 沙箱。对于手动启动：

```sh
T3CODE_SERVER_BROWSER_SANDBOX=0 t3 serve
```

对于 systemd 服务，请在其配置中的 `[Service]` 下添加 `Environment=T3CODE_SERVER_BROWSER_SANDBOX=0`，运行 `sudo systemctl daemon-reload`，然后重启 T3 服务。在 agent 的终端中设置该变量不会改变已运行 T3 服务器的环境。

<a id="connect-an-outside-agent"></a>

## 连接外部 agent

Claude Code、Codex、ChatGPT 以及其他并非由 T3 Code 启动的 agent，可以通过环境的 MCP 服务器驱动其中的 Thread。设置方法请参阅[外部 agent](./outside-agents.zh-CN.md)。

<a id="link-another-environment"></a>

## 链接另一个环境

将两台机器（例如你的笔记本和 VPS）链接起来，其中一台上的 agent 就可以在另一台上工作：启动、发消息、等待和停止其 Thread，回答它们的问题，并管理其队列、项目和计划任务。

链接环境功能处于测试阶段。请在两台机器上的 **Settings → Labs** 中开启它；在移动端，**Settings → Labs** 会列出每台已连接的机器。在无图形界面的服务器上，可在浏览器中打开其地址并配对，以访问其 **Settings → Labs**，或在其 `userdata` 目录（如 `~/.t3/userdata/settings.json`）的 `settings.json` 中添加 `"linkedEnvironmentsEnabled": true`；运行中的服务器会读取它。只要其中一台机器关闭了该功能，agent 就不会通过它们之间的链接启动任何工作。另一台上已经在运行的任务仍会完成，如果该机器关闭了此功能，其结果会在重新开启后到达。

在你将要工作的机器上，打开 **Settings → Environments → Linked environments**，选择 **Link**，然后选中另一台机器或输入其地址。该列表包含此应用已知的机器以及你 T3 Connect 账号上的机器。如果此应用拥有该机器的地址，并且通过一个可在那里管理访问权限的会话与其连接，它会自行生成配对码；否则，请粘贴来自该机器 **Settings → Sharing & access** 的配对码。你手动输入的地址始终需要粘贴配对码。在终端中，可使用 `t3 environment link <address> --pairing-code <code> --access <mode>`。

要一次链接多台机器，请选择 **Link several…**（当此应用保存了另外两台机器时，该选项才会出现）。勾选这些机器，为它们统一选择一个访问级别，然后一次确认。只有当此应用通过一个可在那里管理访问权限的会话与该机器连接，并且拥有另一台机器可访问的地址时，才能勾选它；无法勾选时，列表会说明原因。每台机器会各自报告结果，失败的机器会保持勾选，方便你只重试它们。已链接的机器保持原样。

对于没有应用与之连接的机器，可在一个文件中每行写入一个 `<address> <pairing-code>`（在每台机器上使用 `t3 pair` 生成配对码），然后运行 `t3 environment link --from <file> --access <mode>`，或使用 `--from -` 读取标准输入。它会逐行打印结果，已链接的机器保持原样，并在任一行失败时以非零状态退出，因此你可以用新的配对码为失败的机器再次运行同一文件。

你也可以让 agent 按名称链接某台机器，例如“delegate this to my vps”。它会在 Thread 中显示一张卡片，你可以用同样的方式选择机器和访问权限，然后批准。如果 agent 给出的地址是此应用对你某台机器所不知道的，也需要粘贴配对码。只对你信任的地址粘贴配对码：该码会被发送到那里。

- 你选择的访问权限是此机器的 agent 在那台机器上可执行操作的上限。agent 在那里的权限也不会超过它在此处的自身模式。
- 由链接启动的 Thread 在那里会标记为 **From** 及此机器的名称。
- 完全访问权限的链接在那里的作用与该机器自身的 agent 相同。低于完全访问时，链接的 agent 只能更改它启动的 Thread，不能更改该机器自身的 Thread、项目或设置，并且会跳过其项目设置脚本。
- 该链接会像其他外部 agent 一样出现在那台机器的 **Settings → Sharing & access** 中，并可在那里撤销。此机器上的 **Forget** 在那台机器确认后也会结束链接。如果无法确认（例如它处于离线状态或运行较旧的 T3 Code），Forget 会说明；请在那台机器的 Sharing & access 中撤销它。
- 只要 agent 在使用，链接就会保持有效。30 天未使用的链接会过期，链接到运行较旧 T3 Code 的机器在 30 天后也会过期；请使用新的配对码重新链接。

在 web 和桌面端，**Settings → Environments** 会以机器地图的形式打开：此应用、每个环境（每条路由一行，正在使用的那条会高亮），以及某个环境链接到的机器。选择某台机器可对其进行管理，或切换到 **List** 以使用与行相同的控件。要从地图中链接，可将某个环境上的加号拖到另一台机器上，或按下它并选择一台机器。如果此应用同时连接到两台机器，知道第一台可访问另一台的地址，并且它在另一台上的会话可在那里管理访问权限，则无需配对码。

此应用未连接、仅因另一个环境链接到它而显示的机器，在该链接具有完全访问权限时仍可无需配对码而链接：将加号拖到它上面，持有该链接的环境会从它那里获取配对码。你在该环境上的会话必须能在那里管理访问权限，并且已拥有你选择的访问权限。结果是一条具有你所选访问权限的独立链接，与其他链接一样会列出并可在被链接的机器上撤销。链接仍不能链式传递。

链接是单向的。若要让另一台机器的 agent 反向工作，请在创建链接时勾选 **Also link … back**，或选择一条单向链接并使用 **Link back…**。当此应用同时连接到两台机器并可在每台机器上管理访问权限时，才会提供该选项。以相同访问权限互相链接的两台机器会画成一条两端各有一个箭头的一条线；它们仍是两条链接，各自单独被遗忘。

要一次将一个环境链接到多台机器，可按住 Shift 点击这些机器（或按住 Shift 拖框选中它们，或在聚焦的机器上按空格），然后将该环境的加号拖到其中任意一台上，或使用地图上方的 **Link several…**。将加号拖到某个 stack 上会提供该 stack 的机器。对话框会勾选无需配对码即可链接的机器，并说明其余机器不可链接的原因。当此应用与它们都未连接时，每台都需要配对码，因此地图会说明这一点，并改为提供逐一链接。

大型配置会折叠：仅通过链接已知、且共享相同链接环境和访问级别的机器会合并为一个 stack；当此应用知道超过 12 个环境时，未连接且无链接的环境会按状态折叠。选择某个 stack 可列出并筛选其中的每台机器。在地图上打开一个 stack 会在其卡片下方绘制前 24 台机器：地图其余部分保持原位，地图会变高，因此可平移或按下适应按钮查看全部。地图上方的 **Find a machine** 可按名称搜索，按 Enter 会跳到第一个匹配项。地图上方的 **?** 按钮会列出这些手势。

地图只绘制此应用已连接机器的链接；它未连接的机器可能持有地图无法显示的链接。链接只到达一台机器，不会通过该机器自身的链接继续传递。

agent 还可以通过 `delegate_task` 将任务交给已链接的机器：它会作为普通 Thread 在那里运行，运行在具有相同仓库的项目中（或 `target.projectId` 指定的项目），结束时此 Thread 会带着结果被唤醒，与其他委派任务一样。重启后它会继续跟踪该任务。如果另一台机器撤销了链接，或在此处移除了链接，任务会因该原因失败。

<a id="read-a-linked-machines-threads"></a>

### 读取已链接机器的 Thread

你无需将此应用连接到已链接的机器，即可读取其上的 Thread。从 Thread 的 agent 打开委派到那里的任务，或指向那里的 Thread 链接，该 Thread 会以只读方式打开，并通过你所连接的机器经由其链接流式传输。它会实时跟随该 Thread。在 web 和桌面端，它会在右侧面板中作为标签页打开，位于你所在 Thread 的旁边，或通过 ⌘/Ctrl-click 在主视图中打开，就像[subagent 和旁聊](thread-sidebar.zh-CN.md#open-a-thread-beside-the-one-you-are-in)一样。在移动端，在有检查器的布局中它会在检查器中打开，可用 Maximize 填满屏幕，在其他布局中则作为独立屏幕打开。在 web 和桌面端，它显示与任何其他 Thread 相同的时间线；在移动端则显示更简短的只读列表。

- 该视图会标记为 **Read-only** 并显示两台机器的名称。若要回复、批准或停止该 Thread，请选择 **Connect to interact**。当链接具有完全访问权限时，此应用会一步完成与该机器的配对并在那里打开 Thread；你需要拥有在所连接机器上管理访问权限的权限。否则，会打开该机器的添加环境表单，并要求提供你在其上创建的配对码。
- 此应用会直接连接到那台机器，因此它必须能访问链接所使用的某个地址。如果不能，视图会说明并保持只读。新连接会出现在那台机器的 **Settings → Sharing & access** 中，以此设备及其经由的机器命名，并可像其他连接一样在那里撤销。
- 文件、图片和已发布的视觉内容会留在该机器上，不会在此处加载。命令的输出显示为你打开其行时的状态。
- 如果此应用已连接到那台机器，则 Thread 会照常在那里打开。
- 你需要拥有在所连接机器上读取 Thread 的权限，并且该机器上必须开启 Linked environments。两台机器都需要拥有具备此视图的 T3 Code 版本。

<a id="manage-or-revoke-access"></a>

## 管理或撤销访问权限

在主机上，**Settings → Sharing & access** 允许获得授权的管理员创建配对链接并撤销客户端会话。撤销未使用的链接可阻止新的配对；撤销设备的会话可移除其现有访问权限。命令行管理可通过 `t3 auth --help` 使用。

当应用连接到多个环境时，请在页面顶部选择其中一个。关闭了 **Local environment** 的桌面应用也可以通过这种方式管理同一台机器上的后台服务，包括其 T3 Connect 链接。

连接处于打开状态的会话即使访问凭据过期，仍会保留在列表中。

要选择 token 的权限，可为每个所需作用域传递一次 `--scope`：

```sh
t3 pair --scope orchestration:read --scope relay:read
```

所选作用域会替换默认权限。同一选项也适用于 `t3 auth pairing create` 和 `t3 auth session issue`；每个命令的 `--help` 都会列出可用的作用域。不使用 `--scope` 时，配对 token 和签发的 bearer 会话会获得标准客户端权限，包括管理访问权限。设置或替换 T3 Connect 链接需要单独的 `relay:configure` 权限。主机上的终端或完全访问权限的 agent 也能访问这些权限，因此不应管理访问权限的客户端还需要去掉 `terminal:operate` 和 `orchestration:operate`。

要更改现有客户端的权限，请使用其所需作用域创建新的配对链接。在直接打开该环境的浏览器中，打开该链接可替换浏览器当前的授权。对于移动端，或 web/桌面端中已保存的远程环境，请使用新链接或短码执行 **Add Environment**；对同一环境重新配对会替换其已保存的授权。仅重新连接不会改变权限。

将多个检出分组不会合并它们的权限。共享项目设置要求每个成员环境都具有 `orchestration:operate`；对某个检出的操作使用该检出的权限。

`source-control:write` 涵盖从客户端直接进行的 Git 和 pull request 更改：推送、切换或创建分支、克隆以及移除 worktree。它不会限制任务的行为。在新 worktree 中启动任务仍会用 `orchestration:operate` 创建该分支和 worktree，其中运行的 agent 可以按环境允许的方式使用 Git。使用[自定义命令布局 worktree](multi-repo-projects.zh-CN.md#lay-the-folder-out-yourself) 的项目会在主机上运行该命令，因此从客户端在那里创建 worktree 也需要 `orchestration:operate` 或 `terminal:operate`；如果没有其中之一，移除 worktree 会跳过项目的 `remove` 命令。该命令还必须首先由具有 `terminal:operate` 的客户端[批准](multi-repo-projects.zh-CN.md#approve-the-commands)。

设置更改、provider 管理、环境维护、访问管理和 T3 Connect 偏好设置都可以分别授予。设置或替换 T3 Connect 链接需要管理性的 `relay:configure` 权限。`relay:write` 涵盖偏好设置和取消链接。不使用 `--scope` 的新配对会包含标准客户端权限。现有客户端会保留其配对时的权限，并在更新后保持连接，但新分离出来的功能可能需要使用所需权限重新配对。较旧的客户端可能显示服务器拒绝的控件。请创建新的配对链接来更改客户端的权限。

`filesystem:read` 允许浏览主机文件、打开工作区文件以及查看本地更改。添加 `filesystem:write` 可允许编辑文件或将计划保存到工作区。这些作用域控制来自客户端的直接文件访问。

某些权限还会让客户端获得间接访问。借助 `terminal:operate`，客户端可以运行命令，读取或更改服务器操作系统账号可访问的任何文件，即使配对链接未包含文件权限。借助 `relay:configure`，客户端可以替换配对凭据的可信签发者。请仅将这些权限授予你信任其具备这些能力的客户端。

要从 T3 Connect 中移除某个环境，请打开账号菜单的 **T3 Connect** 页面，或移动端的 **Settings → T3 Connect**，然后选择 **Deregister**。这会撤销其云端访问权限并释放其主机空间，即使该环境处于离线状态或已被清空也是如此。当 T3 Connect 拒绝某台主机的链接时，主机会显示它已从 T3 Connect 中移除。要重新链接它，请在 web 或桌面端的 **Settings → Sharing & access** 中开启 **T3 Connect**，或在移动端的 **Settings → Notifications** 中开启 **Live Activity Updates**；如果已开启，请先关闭再重新开启。两者都需要一个配对了 `relay:read`、`relay:write` 和 `relay:configure` 的客户端。桌面应用自身的会话和启动时的配对链接包含这三项；在 **Settings → Sharing & access** 中创建的配对链接需要选中 `relay:configure`。你也可以在主机上运行 `t3 connect link`，然后在那里重启 T3 Code。上次停止时释放了隧道的命令行主机可能会在下次启动时自行重新链接；在该主机上运行 `t3 connect unlink` 可使其保持关闭。从设备的连接设置中移除某个环境只会在该设备上忘记它，不会改变你的 T3 Connect 账号。环境被注销后，设备仍会保留已保存的该环境，直到你从该设备上移除它。

启用空闲隧道清理后，T3 Connect 会在已链接的环境离线数分钟后移除其隧道。该环境仍保持链接并保留相同地址。当主机再次启动或唤醒时，T3 Connect 会自行创建替代隧道。你无需重新配对。清理通常在隧道断开后五到十分钟执行。

对于运行较旧版本 T3 Code 的环境，T3 Connect 还会在其离线七天后移除其隧道。该环境会显示一条消息，要求你更新。请在那台计算机上启动 T3 Code 并更新到最新版本；它会以相同地址重新连接，无需再次配对。

在命令行主机上，`t3 connect unlink` 会禁用对外暴露，同时保留你的登录；`t3 connect logout` 还会清除该登录。后台服务的[移除](./background-service.zh-CN.md#manage-the-service)是另一回事。

请将配对 URL 和授权码视为密码。不要将它们包含在截图、日志或错误报告中。

<a id="t3-connect-troubleshooting"></a>

## T3 Connect 故障排查

当 T3 Connect 连接失败时，请参阅 [T3 Connect 故障排查](./t3-connect-troubleshooting.zh-CN.md)。它会解释每种错误、问题所在以及修复方法。

<a id="using-the-desktop-app-as-a-remote-only"></a>

## 将桌面应用仅用作远程端

如果某台计算机只用于驱动别处运行的工作，请关闭其本地环境。在桌面应用中，打开 **Settings → Environments** 并关闭 **Local environment**。T3 Code 会在没有本地服务器的情况下重启：不运行本地 agent 或终端，WSL 后端保持关闭，其他设备也无法再连接到这台计算机。你的项目、历史和已保存的连接都会保留，你仍可通过配对、T3 Connect 或 SSH 继续工作。如果这台计算机上的[后台服务](./background-service.zh-CN.md)使用相同的 T3 home，应用仍会将其视为这台计算机：无论你通过哪种连接访问，其项目的 **Open in** 和文件定位都会在此处执行。

在同一位置重新开启 **Local environment**，即可按之前的本地设置重启。
