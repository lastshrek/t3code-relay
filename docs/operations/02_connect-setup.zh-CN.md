<a id="t3-connect-setup"></a>

# T3 Connect 设置

T3 Connect 的部署和客户端配置。信任边界见 [T3 Connect](../internals/06_t3-connect.zh-CN.md)，relay 资源调配见 [infra/relay/README.md](../../infra/relay/README.md#deployment)。

<a id="public-application-configuration"></a>

## 公开应用配置

全新克隆中 T3 Connect 是禁用的。生产环境请把 `.env.example` 复制为 `.env`，或在 `.env` / `.env.local` 中设置这些公开标识（进程环境 > `.env.local` > `.env`）：

```dotenv
T3CODE_CLERK_PUBLISHABLE_KEY=<publishable key>
T3CODE_CLERK_JWT_TEMPLATE=<JWT template name>
T3CODE_CLERK_CLI_OAUTH_CLIENT_ID=<public OAuth application client ID>
T3CODE_RELAY_URL=https://relay.example.com
```

`CLERK_SECRET_KEY` 只能放在 relay secrets 中，绝不能放进客户端配置。客户端和随应用打包的服务端构建会在构建时嵌入这些值；EAS preview/production 环境需要 publishable key、JWT 模板和 relay URL。

<a id="clerk-setup"></a>

## Clerk 设置

<a id="cli-oauth-application"></a>

### CLI OAuth 应用

在 Clerk 中创建一个公开 OAuth 应用（authorization code + PKCE）：

1. Redirect URI：`http://127.0.0.1:34338/callback`
2. Scopes：`openid`、`profile`、`email`、`offline_access`
3. 启用 **Device authorization grant**（无头/SSH 登录所需；Clerk 按账号申请启用）。
4. 把 `T3CODE_CLERK_CLI_OAUTH_CLIENT_ID` 设为它的公开 client ID。

<a id="jwt-template"></a>

### JWT 模板

创建一个名为 `t3-relay` 的 Clerk JWT 模板，内容为 `{ "aud": "t3-code-relay" }`。在客户端设置 `T3CODE_CLERK_JWT_TEMPLATE=t3-relay`，在 relay 上设置 `CLERK_JWT_AUDIENCE=t3-code-relay`。

<a id="desktop-oauth-redirects"></a>

### 桌面 OAuth 重定向

启用 Clerk 的 Native API，把 `t3code-dev://app/` 和 `t3code://app/` 加入 SSO 重定向白名单，并通过 `PATCH https://api.clerk.com/v1/instance` 把 `t3code-dev://app` 和 `t3code://app` 加入 `allowed_origins`（保留现有条目）。

<a id="android-native-sign-in-redirects"></a>

### Android 原生登录重定向

在 Clerk **Native applications > Allowlist for mobile SSO redirect** 中，允许每个变体的回调：

| 变体        | 回调                                          |
| ----------- | --------------------------------------------- |
| Development | `clerk://com.t3tools.t3code.dev.callback`     |
| Preview     | `clerk://com.t3tools.t3code.preview.callback` |
| Production  | `clerk://com.t3tools.t3code.callback`         |

<a id="restricting-sign-ups"></a>

### 限制注册

对新注册使用 Clerk 的 allowlist 或 Restricted 模式（启用的空 allowlist 会阻止所有注册）。要在 Clerk 中封禁账号以撤销其现有会话。

<a id="account-deletion-webhook"></a>

### 账号删除 webhook

在 Clerk **Webhooks** 下添加一个端点 `https://<relay domain>/v1/webhooks/clerk`，订阅 `user.deleted`，并把它的 signing secret 设为 relay 上的 `CLERK_WEBHOOK_SIGNING_SECRET`。之后在 Clerk 中删除用户会记录删除操作，relay 的五分钟 cron 会拆除其托管隧道并删除其 relay 行，反复重试直到用户的 relay token 过期后某次成功。每次删除都是 `relay_account_deletions` 中的一行：`completed_at` 为 null 时表示待处理（`attempts` 不断上升意味着持续失败），之后保留为哪个账号在何时被删除的记录。从备份恢复 relay 数据库之前，请导出 `relay_account_deletions`：备份可能早于某些请求。恢复后插入导出的缺失行，再把每一行的 `completed_at` 设回 null，让恢复的数据再次被删除。没有该 secret 时，该路由会返回 404。

<a id="android-fcm-push-setup"></a>

## Android FCM 推送设置

relay 直接通过 FCM HTTP v1 发送 Android 推送通知（无需 Expo Push 账号）：

1. 在 Firebase 中注册每个 Android 包名（`com.t3tools.t3code.{dev,preview}` / `com.t3tools.t3code`）并下载 `google-services.json`。
2. 在本地预构建/构建时传入 `T3CODE_ANDROID_GOOGLE_SERVICES_FILE=/abs/path/google-services.json`，或作为 EAS 文件变量传入（fingerprint 生成也可用）。
3. 启用 FCM API，并只把 Firebase service-account JSON 存放在 relay 的 `FCM_SERVICE_ACCOUNT` secret 中（绝不要放进 EAS 应用环境或仓库）。对于仅 Android 的 relay stage，设置 `APNS_ENABLED=false`。
4. 要在不部署 relay 的情况下做本地冒烟/监视验证，请在 `infra/relay` 中使用 `vp run push:android:smoke` 和 `vp run push:android:watch`。

<a id="desktop-passkeys"></a>

## 桌面 passkey

对于已签名的 macOS 构建（`com.t3tools.t3code`）：

1. 创建一个带 **Associated Domains** 的显式 macOS App ID，以及匹配的 distribution provisioning profile。
2. 在 Clerk Native API 设置中，添加一个具有相同 Apple Team ID 和 bundle ID 的 iOS 应用，并验证 `https://<frontend-api>/.well-known/apple-app-site-association` 包含 `<TEAM_ID>.com.t3tools.t3code`。
3. 按 [Apple 签名与公证](./03_release.zh-CN.md#apple-signing-and-notarization-macos)配置签名。本地签名构建使用 `T3CODE_APPLE_TEAM_ID`、`T3CODE_MACOS_PROVISIONING_PROFILE`，以及可选的 `T3CODE_CLERK_PASSKEY_RP_DOMAINS`。更改 Associated Domains 后请提升构建版本，以便 macOS 刷新缓存的 Shared Web Credentials。

未签名的 `dev:desktop` 无法使用 passkey。要在带 passkey 的情况下对渲染进程做 HMR，请针对 `vp run dev:web` 启动已安装的签名构建：

```sh
VITE_DEV_SERVER_URL=http://127.0.0.1:5733 T3CODE_PORT=13773 \
  "/Applications/T3 Code (Alpha).app/Contents/MacOS/T3 Code (Alpha)"
```
