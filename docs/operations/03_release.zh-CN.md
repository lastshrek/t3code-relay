<a id="release-runbook"></a>

# 发布 Runbook

统一发布工作流：`.github/workflows/release.yml`。Beta 是产品标签，不是发布渠道——渠道仍然是 `stable` 和 `nightly`（另外还有供维护者测试构建使用的 `preview`）。

<a id="channels-and-triggers"></a>

## 渠道与触发条件

- **Stable（`main` 上 `channel=stable`，或推送 `vX.Y.Z` tag）：** 手动派发会使用最新发布的 nightly commit（不是 `main` HEAD）及其基础版本进行升级，除非显式覆盖。推送 `vX.Y.Z` tag 会发布该确切 commit。收尾提交使用 `RELEASE_APP_ID` / `RELEASE_APP_PRIVATE_KEY` 把版本号提交到 `main`。
- **Nightly（每 30 分钟在有新 commit 且距上次超过 6 小时时定时触发，或在 `main` 上手动 `channel=nightly`）：** 发布 GitHub prerelease、`nightly` 桌面更新渠道、`nightly` npm dist-tag、托管的 `nightly` web 别名以及营销网站。不会在 `main` 上提升版本号。
  - 暂停/恢复自动 nightly：`gh variable set PAUSE_NIGHTLY -b true -R pingdotgg/t3code` / `gh variable delete PAUSE_NIGHTLY -R pingdotgg/t3code`。
- **Preview（`channel=preview`，任意分支——默认派发渠道）：** 演练构建、签名、公证和冒烟测试，输出到 GitHub **draft** release，并跳过 npm、web、AUR 和公告。**绝不要发布 preview draft 或推送测试 tag**——没有任何 dry-run tag 路径（任何非 nightly 的 `v*` tag 都会发布 stable），而且已发布的 preview tag 会让 nightly 从更新源中消失。派发 `preview` 前请先 rebase 到 `main`。
- **PR macOS 预览：** 打上 `preview:mac` 标签会触发双工作流拆分（`desktop-macos-preview.yml` 构建不可信的 JS bundle；`desktop-macos-preview-publish.yml` 根据 `main` 的 `.github/VOUCHED.td` 检查作者信任，使用 `main` 打包/签名，并发布到滚动的 `desktop-preview`）。每个 commit 只触发一次；标签会自动移除。

<a id="critical-release-invariants"></a>

## 关键发布不变量

- **服务端自更新顺序：** 已连接的客户端会下载 GitHub Release 的 CLI 归档（或 `npx t3@<version>`）更新到确切的客户端版本。严格保持发布图顺序：`release`（CLI 归档 + `SHA256SUMS` + 桌面安装包）→ `publish_cli`（`t3` npm launcher）→ `deploy_web`（托管渠道别名）。绝不要在归档和 npm launcher 存在之前发布客户端。
- **独立 CLI 归档与 Node 固定：** 根目录 `package.json` 中的 `engines.node` 必须保持精确值（Node SEA 构建会拒绝不匹配）。不存在 macOS x64 的 CLI 归档（SEA 在该平台不受支持；x64 桌面使用 Electron）。
- **冒烟 fixture：** `scripts/fixtures/desktop-launch` 故意保留为旧的 SQLite 快照，用于验证打包构建上的前向迁移——schema 变更时绝不要重新生成它。
- **托管 web 与营销网站：** Vercel Git 自动部署保持禁用（`apps/{web,marketing}/vercel.ts`）。发布时使用 `--skip-domain` 构建，并且只在发布之后才把别名 `app.t3.codes` / `latest.app.t3.codes`（stable）或 `nightly.app.t3.codes` + 营销网站（nightly）指向它。

<a id="update-feed"></a>

## 更新源

Nightly 安装会先检查 `releases.atom`（最新的 10 个 git tag），然后是 `update-feed` release 中的 `nightly.json` 指针，最后以 GitHub API 作为后备。**绝不要删除 `update-feed` release。**

- 如果 `Check the update feed` 因为散乱的/preview tag 把最新的 nightly 挤出 `releases.atom` 而失败，请删除不需要的 tag（`git push origin :refs/tags/<tag>`——把 release 转为 draft 会保留其 tag）。
- **撤回有问题的 nightly：** 删除其 release 和 tag，运行 `gh release delete-asset update-feed nightly.json`（这样安装在下一个 tick 重写它之前会使用后备），并用 `npm dist-tag add t3@<last-good> nightly` 把 npm 的 `nightly` dist-tag 移回去。

<a id="t3-connect-relay-deployment"></a>

## T3 Connect relay 部署

`.github/workflows/deploy-relay.yml` 在每次推送到 `main` 时部署 Alchemy stage `prod`。所需变量/secret 见 [infra/relay/README.md](../../infra/relay/README.md#deployment-ci)。保持 `.env.example` 与 `production` 公开标识同步，以便非 `main` 分支上的 preview 构建正常工作。修改 secret/变量后，手动运行 **Deploy T3 Connect relay**（不勾选 `force`）。

给同仓库的 PR 打上 `relay:preview` 标签会部署 stage `pr-<number>`（取消标签或关闭时清理）。

<a id="managed-tunnel-cleanup-rollout"></a>

### 托管隧道清理灰度发布

`RELAY_TUNNEL_CLEANUP_MODE` 和 `RELAY_LEGACY_TUNNEL_CLEANUP_MODE` 接受 `off`（默认）、`dry-run` 或 `enabled`，并在下一次 relay 部署时生效（不使用 `force`）。在 Axiom 中监控 `relay.managed_endpoint_reaper.sweep` span。要在事故期间停止清理，请把模式设为 `off` 并重新部署 relay。

<a id="mobile-releases"></a>

## 移动端发布

- **iOS TestFlight / App Store：** 合并到 `main` 会发布兼容的 OTA 并构建 TestFlight prerelease（`3.0.0` 使用 `testflight` profile）。要切一个 App Store 构建，派发 **Mobile EAS Production**（`mode=build`、`profile=production`、`platform=ios`、显式版本）。在把 `3.0.0` 发到 App Store 之前，把 `apps/mobile/eas.json` 中的 `build.testflight.env.T3CODE_MOBILE_VERSION` 推进到下一个未发布的大版本。
- **Android APK 镜像：** `.github/workflows/mobile-android-apk.yml` 每小时轮询 Google Play Alpha，把新的 Play 签名通用 APK 镜像到 `android-beta-<build-number>` prerelease（`GOOGLE_PLAY_SERVICE_ACCOUNT_JSON`）。Nightly 在可用时会附上最新的内部测试 APK。

<a id="windows-payload-topology-and-update-validation"></a>

## Windows 载荷拓扑与更新验证

Windows 把捆绑的服务端及其解压后的原生模块打包在 `resources/server.asar`（+ `server.asar.unpacked`）中，并把匹配架构的 Linux CLI 归档作为 `resources/wsl-runtime.tar.gz` + SHA-256 附带文件嵌入（通过 `--wsl-runtime` 传入）。避免整个包使用智能解压（保持解压文件数量和 NSIS 差分块图有界）。`scripts/build-desktop-artifact.ts` 在构建时强制执行所有结构、原生加载和 WSL 归档检查。

<a id="one-time-credentials-setup"></a>

## 一次性凭据设置

<a id="npm-oidc-trusted-publishing"></a>

### npm OIDC 可信发布

在 npm 上为 `t3` 配置 GitHub Actions Trusted Publishing，指向 `.github/workflows/release.yml`（该工作流只通过 `npm publish --provenance` 发布 `t3` launcher tarball）。把发布者的环境设置为 `production`，这是 `publish_cli` 声明的环境。

<a id="apple-signing-and-notarization-macos"></a>

### Apple 签名与公证（macOS）

- **Secrets：** `CSC_LINK`（base64 编码的 `.p12`）、`CSC_KEY_PASSWORD`、`APPLE_API_KEY`（原始 `.p8`）、`APPLE_API_KEY_ID`、`APPLE_API_ISSUER`、`MACOS_PROVISIONING_PROFILE`（`com.t3tools.t3code` 且带 Associated Domains 的 base64 profile）。
- **Variables：** `APPLE_TEAM_ID`、可选的 `CLERK_PASSKEY_RP_DOMAINS`。
- 打包器只启用 provisioning profile 中存在的 passkey entitlements（`keychain-access-groups`、`com.apple.developer.web-browser.public-key-credential`）；Apple 批准托管能力后，重新生成并上传 `MACOS_PROVISIONING_PROFILE`。按 [Connect setup](./02_connect-setup.zh-CN.md#desktop-passkeys) 完成 Clerk AASA 设置。

<a id="azure-trusted-signing-windows"></a>

### Azure Trusted Signing（Windows）

设置 secrets `AZURE_TENANT_ID`、`AZURE_CLIENT_ID`、`AZURE_CLIENT_SECRET`、`AZURE_TRUSTED_SIGNING_ENDPOINT`、`AZURE_TRUSTED_SIGNING_ACCOUNT_NAME`、`AZURE_TRUSTED_SIGNING_CERTIFICATE_PROFILE_NAME` 和 `AZURE_TRUSTED_SIGNING_PUBLISHER_NAME`，使用被授予 Trusted Signing 权限的 Entra service principal。

<a id="ongoing-stable-release-checklist"></a>

## 持续 stable 发布检查清单

1. 验证最新的 nightly（桌面启动、`npm view t3@<version> version`、远程服务端更新 + DB 迁移冒烟测试）。
2. 在 `main` 上以 `channel=stable` 派发 **Release**（除非要覆盖 nightly 的基础版本，否则 `version` 留空）。
3. 确认 `Resolve release commit` 与已验证的 nightly 一致，然后验证 `release` → `publish_cli` → `deploy_web` 全部成功。
4. 对已发布的产物做冒烟测试。
