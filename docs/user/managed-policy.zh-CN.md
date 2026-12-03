<a id="managed-policy"></a>

# 托管策略

托管策略允许管理员为机器上的所有用户配置 T3 Code。它可为设置设定默认值和锁定项，并施加限制，例如最宽松的权限模式或允许运行哪些 Provider。机器上的 T3 Code 服务器会针对所有连接的应用程序强制执行该策略：桌面应用、浏览器或移动端应用。

<a id="roll-out-a-policy"></a>

## 部署策略

1. 从[示例](#write-a-policy)开始，将策略编写为 JSON。
2. 运行 `t3 policy check policy.json`。它会打印策略将执行的操作，或策略中存在的问题。
3. 使用设备管理工具将策略部署到每台机器，位置为[受支持的位置之一](#where-the-policy-goes)。
4. 在机器上重启 T3 Code。服务器只在启动时读取策略。
5. 在机器上运行 `t3 policy show`，以[检查服务器加载了什么](#check-what-the-server-loaded)。

桌面应用包含 `t3` 命令；参见 [`t3` 命令](./install.zh-CN.md#the-t3-command)。

<a id="write-a-policy"></a>

## 编写策略

```json
{
  "schemaVersion": 1,
  "organization": "Example Corp",
  "supportUrl": "https://it.example.com/t3",
  "settings": {
    "defaultRuntimeMode": { "value": "approval-required", "locked": false },
    "enableAgentBrowserAccess": { "value": false, "locked": true }
  },
  "limits": {
    "maxRuntimeMode": "auto-accept-edits",
    "clients": ["desktop", "local-browser"],
    "telemetry": false
  }
}
```

`schemaVersion` 和 `organization` 为必填项。用户会在设置中看到组织名称，并在每个被策略锁定的控件旁看到它，如果你设置了 `supportUrl`，还会看到一个指向它的链接。[`settings`](#settings) 用于设置默认值和锁定项，[`limits`](#limits) 用于限制 T3 Code 可以执行的操作。

机器上的所有用户都可以读取策略，因此请勿在其中放入凭据。

<a id="where-the-policy-goes"></a>

## 策略的存放位置

每台机器使用以下一种方式：

| 操作系统 | 原生策略                                                                                     | 策略文件                                          |
| -------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| macOS    | 针对 `com.t3tools.t3code` 的配置描述文件                                                     | `/Library/Application Support/T3Code/policy.json` |
| Windows  | 组策略模板，或一个 `Policy` JSON 值（两者均位于 `HKLM\SOFTWARE\Policies\T3Tools\T3Code` 下） | `C:\Program Files\T3Code\policy.json`             |
| Linux    |                                                                                              | `/etc/t3code/policy.json`                         |

T3 Code 不会合并来源。如果一台机器同时存在原生策略和策略文件，T3 Code 会拒绝启动，直到你移除其中一个。

**策略文件。** 将 JSON 复制到对应操作系统的路径。确保该文件及其文件夹只有管理员可写。

**macOS 配置描述文件。** 为首选项域 `com.t3tools.t3code` 添加一个自定义设置载荷。载荷的键即策略的顶层键（`schemaVersion`、`organization`、`supportUrl`、`settings`、`limits`）；JSON 对象会变成字典，列表会变成数组。要根据已检查过的策略文件生成载荷，可运行 `plutil -convert xml1 -o com.t3tools.t3code.plist policy.json` 并上传结果，或者运行 `t3 policy templates <directory> --policy policy.json` 来写出完整的 `macos/t3code.mobileconfig`。请将其作为设备描述文件安装，因为 T3 Code 会忽略用户描述文件，并且该域只部署一个描述文件。描述文件不能承载 `null`，因此如果某个设置的值必须为 `null`，请使用策略文件。

**Windows 组策略。** 运行 `t3 policy templates <directory>`，将 `windows/t3code.admx` 和 `windows/en-US/t3code.adml` 复制到你的 `PolicyDefinitions` 文件夹或中央存储区，或者将它们导入 Intune。这些策略会出现在「计算机配置 > 管理模板 > T3 Code」下。设置任何其他 T3 Code 策略时都要设置 **Organization**。锁定项和 Provider 字段放在两个 JSON 策略中，内容与策略文件中的对象相同。机器会在下次组策略刷新时获取更改；运行 `gpupdate /target:computer /force` 可立即应用，然后重启 T3 Code。将 **允许 T3 Connect**、**允许 Webhook 任务**、**允许导入浏览器 Cookie** 或 **允许使用数据** 设置为 **已禁用** 会关闭相应功能。将任何其他 T3 Code 策略设置为 **已禁用** 不会施加任何限制，与 **未配置** 相同。

**Windows 注册表值。** 除了模板之外，也可以通过组策略首选项或 Intune 脚本，将 `Policy` 值（`REG_SZ`）设置为单行 JSON 形式的完整策略。T3 Code 通过 Windows 注册表 API 读取它，因此即使用户无法使用 `reg.exe` 之类的注册表工具，它也能工作。只能二选一：当该键同时包含 `Policy` 值和模板的设置时，T3 Code 会拒绝启动。以管理员身份在 PowerShell 中操作：

```powershell
$json = (Get-Content -Raw -Encoding UTF8 policy.json) -replace '\r?\n\s*', ''
New-Item -Path HKLM:\SOFTWARE\Policies\T3Tools\T3Code -Force | Out-Null
Set-ItemProperty -Path HKLM:\SOFTWARE\Policies\T3Tools\T3Code -Name Policy -Value $json -Type String
```

<a id="check-what-the-server-loaded"></a>

## 检查服务器加载了什么

以运行 T3 Code 的用户身份运行 `t3 policy show`。它会打印已安装的策略及其指纹，然后说明当前运行的服务器加载的是该策略还是较旧的策略。服务器只在启动时读取策略，因此「重启 T3 Code 以应用已安装的策略」意味着它仍在强制执行旧策略。在设置中，用户会看到你的组织正在管理该环境，每个被锁定的控件都会显示 **由…管理**。

<a id="change-or-remove-a-policy"></a>

## 更改或移除策略

部署、更改或移除策略后，请重启机器上的 T3 Code 服务器：退出并重新打开桌面应用，或者针对[后台服务](./background-service.zh-CN.md)运行 `t3 service restart`。重新连接手机或浏览器不会重新加载策略。

要移除策略，请删除文件、移除描述文件、将组策略设置恢复为 **未配置**，或删除注册表值，然后重启服务器。用户会重新获得他们之前选择的设置，因为 T3 Code 从不将策略值写入其中。

<a id="when-t3-code-refuses-to-start"></a>

## 当 T3 Code 拒绝启动时

T3 Code 宁可拒绝启动，也不会在无法完整执行某策略的情况下运行。这包括无法读取或解析的策略、无法识别的设置、类型错误的值、此版本不支持的键，或者同时存在原生策略和文件的机器。错误会指明策略的来源以及问题所在。

`t3 policy check` 可以捕获 JSON 文件中的同类问题。对于描述文件或注册表值，请在转换前检查 JSON。对于组策略模板，请检查一份包含相同设置的完整策略文件，然后将其 `settings` 和 `limits.providers.instances` 对象粘贴到两个 JSON 策略中。为较新版本编写的策略可能使用旧版本无法执行的键，因此在部署使用这些键的策略之前，请先升级 T3 Code。

<a id="settings"></a>

## 设置

`settings` 下的每个键都是服务器 `settings.json` 中某个设置的路径，例如 `storageCleanup.logsAfterDays`。运行 `t3 policy settings` 可列出策略可以管理的每个路径及其默认值。

- `"locked": false` 用于设置默认值。它适用于用户尚未自行选择值的情况，且用户可以更改它。
- `"locked": true` 用于设定该值。用户和 agent 都无法在设置或项目设置中更改它，并且设置中会将该控件显示为由你的组织管理。移除策略后，用户自己的值会恢复。

有少数设置需要特别注意：

- 默认值不能添加条目（例如 Provider 实例），因为用户将永远无法删除它。请改为锁定该条目，或者使用 [`providers.instances`](#providers) 设置 Provider 字段。
- 可以为空的设置（如 `defaultModelSelection`）会作为一个整体管理。你无法管理其中的单个字段。
- `defaultRuntimeMode` 不能比 [`maxRuntimeMode`](#permission-modes) 更宽松。
- `worktreeCleanup`（项目也可以设置）会覆盖 `storageCleanup` 中的 `worktree` 规则。请将其与这些规则一起锁定；T3 Code 会拒绝只锁定规则而不锁定它的策略。
- `observability` 无法管理。它的 OTLP 端点来自每个用户的环境变量、设置文件和桌面启动输入，策略无法覆盖。
- 请管理 `idleCompaction`，而不是较旧的 `compactIdleThreads`。Claude 实例自身的空闲压缩选择仍优先于 `idleCompaction`。
- Provider 实例的字段会相互覆盖，因此请将 `providerInstances.<id>` 作为一个整体锁定，或者使用 [`providers.instances`](#providers) 固定单个字段。T3 Code 会拒绝只锁定实例内某个字段的策略。整个实例的锁定只覆盖该实例；要覆盖某个 Provider 的所有实例，请使用 `providers.instances`。

<a id="limits"></a>

## 限制

`limits` 用于限制 T3 Code 可以执行的操作。省略某个键即可保持 T3 Code 的正常行为。

```json
{
  "schemaVersion": 1,
  "organization": "Example Corp",
  "limits": {
    "maxRuntimeMode": "auto-accept-edits",
    "clients": ["desktop"],
    "connect": false,
    "webhookTasks": false,
    "browserCookieImport": false,
    "previewTunnel": false,
    "worktreeLayoutCommands": false,
    "telemetry": false,
    "providers": {
      "allowedDrivers": ["claudeAgent", "codex"],
      "instances": {
        "claudeAgent": {
          "locked": true,
          "environment": [{ "name": "CLAUDE_CODE_USE_BEDROCK", "value": "1" }]
        }
      }
    },
    "updates": { "mode": "auto", "feedUrl": "https://updates.example.com/t3code/" }
  }
}
```

<a id="permission-modes"></a>

### 权限模式

`maxRuntimeMode` 是任何 Thread 可以使用的[最宽松权限模式](./permission-modes.zh-CN.md)：`approval-required`（监督模式）、`auto-accept-edits`、`auto` 或 `full-access`。它涵盖用户启动的 Thread、agent 启动的 Thread 以及计划任务启动的 Thread。已经高于该限制的 Thread 无法再运行一个回合，除非有人降低其模式；届时排队的消息会发送出去。当用户的默认值高于该限制时，新 Thread 会以该限制作为起始模式。

在设置了 `maxRuntimeMode` 的情况下，你需要负责每个 Provider 的启动设置：二进制路径、启动参数、配置主目录，以及在每个 Provider 上设置的环境变量。它们来自 [`providers.instances`](#providers) 或 T3 Code 的默认值，用户无法更改，因为包装脚本、启动标志或诸如 `NODE_OPTIONS` 之类的变量都可能关闭 Provider 的审批机制。请在 `providers.instances` 中固定用户所需的变量，例如网关 URL。

启动 T3 Code 本身的环境中的变量仍会传递给 Provider，默认的二进制路径（如 `claude`）会在该环境的 `PATH` 上查找。桌面应用会根据用户控制的设置（如 shell 配置文件）构建该环境，因此用户可以将自己的 `claude` 放在 `PATH` 靠前的位置。请为你允许的每个 Provider 在 `providers.instances` 中固定绝对的 `binaryPath`。

在 `maxRuntimeMode` 下，ACP agent 自身的模式菜单不起作用，Antigravity 除外，T3 Code 可以将其模式置于该限制之下。用户仍可以选择运行哪个 ACP Registry agent；将 `acpRegistry` 从 `allowedDrivers` 中排除即可阻止。

该限制决定 T3 Code 向 Provider 请求哪些模式。它不是沙箱；参见[策略不涵盖的内容](#what-a-policy-does-not-cover)。

<a id="clients-and-t3-connect"></a>

### 客户端与 T3 Connect

`clients` 列出服务器可以以哪些方式运行：

- `desktop`：作为桌面应用自身的服务器。
- `local-browser`：作为只有本机浏览器可以访问的服务器，例如 `npx t3`。
- `remote`：可通过网络从手机、其他计算机和 app.t3.codes 访问。

`remote` 是关键的一项。可从网络访问的服务器也接受本机浏览器，两种本地方式的区别仅在于 T3 Code 的启动方式。在装有桌面应用的机器上，请在列表中保留 `desktop`，否则应用无法启动。

没有 `remote` 时，服务器只监听回环地址，不创建配对链接，并会让此前配对的设备退出登录。它不会以回环地址或 `localhost` 之外的主机启动。在 `T3CODE_LAN` 出现之前安装的[后台服务](./background-service.zh-CN.md)会保留私有网络访问权限，因此在没有 `remote` 时会拒绝启动。当其 `service.env` 未设置 `T3CODE_HOST` 时，运行 `t3 up --no-lan`，或者在 `service.env` 中设置 `T3CODE_HOST=127.0.0.1`，然后运行 `t3 service restart`。无论用户选择什么，桌面应用都会以网络访问权限且关闭 Tailscale Serve 的状态启动。这也会关闭 T3 Connect。要保留其他远程访问但只关闭 T3 Connect，请设置 `"connect": false`。

启动时，服务器还会关闭所有转发到它的 Tailscale Serve 路由（HTTPS 或 TCP），例如由 `t3 pair --tailscale` 设置的路由，而不影响其他路由。只要这样的路由仍然开启，或者无法读取 Tailscale 的应答，服务器就不会启动；错误会指明关闭该路由的命令。目标为名称的路由（如 `localhost` 或同一端口上的另一台机器）也会阻止启动，因为名称可能解析到该服务器；请更改路由或 T3 Code 的端口。如果安装了 Tailscale 但它不应答（例如在从未配置过的 Mac 上），服务器会一直不启动，直到 Tailscale 被配置或移除。当 Tailscale 未安装、未运行或已登出时，服务器可以启动，因为此时没有任何转发；Tailscale 再次运行时，它保留的路由会恢复，因此之后请重启 T3 Code。

<a id="other-capabilities"></a>

### 其他能力

- `webhookTasks: false`：计划任务不能使用 Webhook 触发器。现有的 Webhook 任务会保留但不会运行，也无法重新开启。用户仍可编辑或删除它们。工作流 Webhook 也会被拒绝。
- `browserCookieImport: false`：用户无法将其他浏览器的 Cookie 导入 T3 Code 的浏览器。
- `previewTunnel: false`：其他设备无法自行加载本机的 `localhost` 页面。浏览器标签页会改为从其流式加载，端口转发和 **在此设备上打开** 不可用。此项优先于用户的[预览隧道设置](./remote-access.zh-CN.md#browser-on-a-remote-environment)。
- `worktreeLayoutCommands: false`：T3 Code 不会运行项目 `t3.json` 声明的 [Worktree 布局命令](./multi-repo-projects.zh-CN.md#lay-the-folder-out-yourself)，无论用户是否批准过它们。这样的项目不会获得新的 Worktree Thread；现有 Thread 文件夹会恢复为普通检出，并在移除时不执行项目的 `remove` 命令。
- `telemetry: false`：服务器和桌面应用不会发送[产品使用数据](./telemetry.zh-CN.md)或中继连接跟踪，从服务器打开的浏览器也不会发送。策略无法开启它们。托管的 Web 应用 app.t3.codes 和移动端应用仍会发送各自的中继跟踪。

<a id="providers"></a>

### Provider

`providers.allowedDrivers` 按 ID 列出可以运行的 Provider：`codex`（Codex）、`claudeAgent`（Claude）、`cursor`（Cursor）、`grok`（Grok）、`opencode`（OpenCode）、`antigravity`（Antigravity）、`fx`（fx）、`kiro`（Kiro）、`pi`（Pi）、`muse`（Muse Code）以及 `acpRegistry`（ACP Registry）。`t3 policy check` 会拒绝此版本不认识的 ID。其他 Provider 上的 Thread 会保留并标记为不可用，用户仍可以关闭这些 Provider。

`providers.instances` 用于设置某个 Provider 所有实例的字段，例如让 Claude 通过 Amazon Bedrock 路由的环境变量，或公司网关的 base URL。`binaryPath` 和 `launchArgs` 仅对具有这些设置的 Provider 有效。使用 `"locked": true` 时，用户无法更改你设置的字段。使用 `"locked": false` 时，这些字段只会填充用户留空的部分。锁定的 `codex` 条目，或 `maxRuntimeMode` 下的任何 `codex` 条目，也会排除[使用 ChatGPT 连接](./providers-codex.zh-CN.md#connect-with-chatgpt)，因为该运行时会跳过你的字段。同样，这样的 `opencode` 条目会排除服务器 URL，使 OpenCode 启动你设置的二进制文件。

<a id="updates"></a>

### 更新

- `mode`：`auto` 保持正常的更新流程。`off` 会阻止 T3 Code 检查更新，适用于通过设备管理获取 T3 Code 的机器。
- `feedUrl`：T3 Code 从你自己的镜像而非 GitHub 更新：桌面应用、`t3 update` 以及从其他设备发起的更新。只发布你已批准的版本，并按 GitHub 发布的结构布置。发布的更新文件（`latest.yml`、`latest-mac.yml`、`latest-linux.yml`、`latest-linux-arm64.yml`，以及允许 nightly 时的 `nightly` 版本）和它们列出的桌面安装程序放在 URL 的根目录。发布的 `t3-*` 压缩包和 `SHA256SUMS` 放在 `v<version>/` 下。通过 `npx` 运行的 `t3` 来自 npm，请使用你的包管理工具将其固定。
- `allowNightly: false`：nightly 通道不可用。

<a id="what-a-policy-does-not-cover"></a>

## 策略不涵盖的内容

策略控制的是 T3 Code 的行为。agent 通过每个 Provider 自身的 CLI 运行，这些 CLI 会读取自己的配置（如 `~/.claude`），并且用户也可以在 T3 Code 之外运行它们。要限制这些 CLI，请使用它们各自的托管配置，例如 Claude Code 的托管设置。

在受管理的 Windows 机器上，桌面应用不会运行 WSL 环境。用户在 WSL 内启动的 T3 Code 服务器读取的是该发行版中的 `/etc/t3code/policy.json`，而不是 Windows 策略。如果你的用户在 WSL 中运行 T3 Code，请也在那里部署策略文件。

没有 `remote` 时，T3 Code 不会暴露服务器，但用户仍可以使用其他工具转发其本地端口。

在机器上拥有管理员权限的用户可以编辑或移除策略。T3 Code 在其自身以用户身份运行的进程中执行策略，因此它能阻止用户在 T3 Code 中更改受管理的设置，但无法阻止用户修改或替换 T3 Code 本身。早于托管策略功能的版本也会忽略它。要控制哪些构建版本可以运行，请使用设备管理工具的应用程序控制功能。
