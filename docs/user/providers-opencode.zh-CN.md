<a id="opencode"></a>

# OpenCode

在运行你的环境的机器上安装并完成 OpenCode 认证，然后在 **Settings > Providers** 中启用它。参见 [Provider 设置](./install.zh-CN.md#providers)。T3 Code 要求 OpenCode 1.14.19 或更高版本，连接已有 OpenCode 服务器时也一样。

<a id="opencode-2"></a>

## OpenCode 2

T3 Code 支持 OpenCode 2.0.18 及更高版本。它会自动检测版本，因此同一份 Provider 设置适用于 OpenCode 1.x 和 2.x。OpenCode 1.x 会在其 Provider 设置中显示 **Limited support**。

OpenCode 2 是独立的包 `@opencode/cli`。要从 1.x 迁移，请自行安装，例如 `npm install -g @opencode/cli`。然后刷新 Provider 状态。T3 Code 的更新按钮会更新你已安装的那个包，绝不会把 1.x 安装切换到 2.x。

OpenCode 2 首次运行时会把共享的 OpenCode 数据库转换成自己的格式。不要在同一台机器上同时使用 OpenCode 1.x 和 2.x。你在 1.x 上启动的 Thread 会在 2.x 上继续。

<a id="compaction"></a>

## 压缩

OpenCode 会自行压缩长对话，T3 Code 没有相关设置。在 OpenCode 2 上，可在 OpenCode 配置文件（例如 `opencode.json`）的 `compaction` 下更改：`auto` 开关自动压缩，`buffer` 设置 token 余量，`keep.tokens` 设置保留多少近期上下文。OpenCode 1.x 的压缩配置方式不同。发送 `/compact` 可自行压缩某个 Thread。

<a id="local-or-external-server"></a>

## 本地或外部服务端

保持 **Server URL** 为空，让 T3 Code 在本地启动 OpenCode。Provider 设置中的密码同时适用于该服务端和 T3 Code 的连接。没有设置密码时，本地服务端使用其环境中的 `OPENCODE_SERVER_PASSWORD`；如果两者都没有，T3 Code 会为它生成一个密码。

要使用已有的 OpenCode 服务端，请在 Provider 设置中设置 **Server URL** 及其密码。对于外部服务端，T3 Code 只使用配置中的密码；它不会转发本地的 `OPENCODE_SERVER_PASSWORD`。如果连接或版本检查失败，请检查 URL、凭据和 OpenCode 版本，然后刷新 Provider 状态。

当 **Server URL** 指向本地运行的服务端（例如 `127.0.0.1`）时，更新按钮会升级其已安装的 CLI。如果该服务端是本机的 OpenCode 后台服务，T3 Code 随后会用新版本重启它。URL 必须使用该服务自身的协议、主机和端口。对于监听 `0.0.0.0` 的服务使用 `127.0.0.1`，对于 `[::]` 使用 `[::1]`。

重启会中断正在进行的回合，之后服务会使用 T3 Code 的环境运行。请用 `opencode service set env <name> <value>` 设置它需要的变量。

T3 Code 不会重启任何其他服务端，包括通过 `localhost` 访问的后台服务。那个服务端可能仍报告旧版本，直到你重启它。对于 loopback URL，T3 Code 会显示重启要求，而不是把 CLI 更新当作失败。

对于它启动的本地服务端，T3 Code 会在连接丢失后等待其恢复。重连期间你可以停止回合。如果服务端退出或外部连接无法恢复，请发送另一条 Prompt 来恢复同一个 OpenCode 会话。

<a id="approvals"></a>

## 批准

OpenCode 遵循共享的[权限模式](./permission-modes.zh-CN.md)。因为没有 AI 批准审阅者，**Auto** 与 **Supervised** 的规则相同。在受限模式下，`.env` 和 `.env.local` 等环境文件需要批准，尽管普通文件读取不需要；`.env.example` 是允许的。

**Allow for workspace** 适用于同一工作区下其他 OpenCode 会话中的匹配请求。它比当前 Thread 更广，尤其是在共享的外部服务端上。单次请求请用 **Allow once**。拒绝某个操作不会停止整个回合。

<a id="refresh-models-commands-and-skills"></a>

## 刷新模型、命令和 skills

更改 OpenCode 登录或配置后，请在该环境的 **Settings > Providers** 中使用 **Refresh provider status**。在移动端，请在 Thread 设置中使用 **Refresh models**。重连也会刷新目录；定期的 Provider 健康检查不会。

凭据更改在刷新时读取。本地 helper 运行时，原生 OpenCode 配置可能保持缓存。让它静置 30 秒，期间不要刷新模型或做文本生成工作，然后再次刷新以重新加载文件。反复刷新会让 helper 保持存活。外部服务端可能需要自己重新加载或重启，T3 Code 才能看到配置更改。

项目自身 `opencode.json` 中定义的模型只会出现在该项目的模型选择器中，并且是在 T3 Code 第一次在该处打开选择器读取项目目录之后。

即使模型从目录中消失，已有 Thread 仍保留其选定的模型和选项。如果 OpenCode 拒绝该模型，请选择一个可用的模型并重试。
