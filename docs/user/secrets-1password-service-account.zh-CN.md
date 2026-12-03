<a id="1password-service-account-on-a-remote-server"></a>

# 远程 server 上的 1Password service account

当 T3 Code server 运行在你不在现场的机器上（例如无头主机、VM，或通过 [remote access](./remote-access.zh-CN.md) 访问的[后台服务](./background-service.zh-CN.md)）时，请使用 1Password service account。

通过桌面应用登录 1Password 需要在 server 所在机器上审批。远程用户永远看不到该提示，因此无法读取 secret。service account 改用 token 登录，无需任何审批。

基础内容见 [Secrets](./secrets.zh-CN.md)。若要改用自托管的 Connect server，见 [1Password Connect](./secrets-1password-connect.zh-CN.md)。

<a id="set-it-up"></a>

## 设置

1. 在 1Password 中打开 Developer，然后打开 Service Accounts，创建一个。
2. 只授予它对 T3 Code 所需 vault 的读取权限。访问权限在创建账户时就固定下来，而且 service account 无法访问 Personal、Private 或 Employee vault。
3. 复制 token。它只显示一次。
4. 在运行 T3 Code server 的机器上安装 [1Password CLI](https://developer.1password.com/docs/cli/get-started/)（`op`）。
5. 将 `OP_SERVICE_ACCOUNT_TOKEN` 放入 server 的环境。对于后台服务，把它加入 `service.env` 并重启服务。见 [Configure the service environment](./background-service.zh-CN.md#configure-the-service-environment)。
6. 在 **Settings → Secrets** 中选择 **Add provider**。账户是必填项，但设置 token 后 `op` 会忽略它，因此输入任意登录地址即可，例如 `my.1password.com`。

之后照常使用引用，例如 `op://Automation/provider-token/credential`。

<a id="check-that-it-works"></a>

## 验证是否可用

在 server 所在机器上，在 shell 中将 `OP_SERVICE_ACCOUNT_TOKEN` 设为 server 使用的同一个 token，然后用干净的环境读取 secret，确保只有该 token 可用于登录：

```bash
env -i PATH="$PATH" HOME="$(mktemp -d)" OP_SERVICE_ACCOUNT_TOKEN="$OP_SERVICE_ACCOUNT_TOKEN" \
  op read --no-newline "op://Automation/provider-token/credential" >/dev/null && echo "Secret read"
```

如果输出 `Secret read`，说明该 token 可以读取 secret。这验证的是你的 shell，而不是 server 自身的环境。要确认 server 能读取它，请在某个设置中使用该引用，然后使用需要它的功能。如果 server 无法读取 secret，该功能会显示一条错误，并指出 secret provider 的名称。

<a id="things-to-know"></a>

## 注意事项

- agent 使用 server 的环境运行，因此 agent 可以用该 token 读取 service account 能读取的任何内容。只授予它那些你愿意让 agent 读取其中条目的 vault。
- 引用中的名称可以包含字母、数字、空格、`.`、`_` 和 `-`。标题为 `Service Token: CI` 的条目无法写成引用，请改用其条目 ID，例如 `op://Automation/<item-id>/credential`。
- T3 Code 最多等待 1Password 45 秒。之后该 secret 会被视为不可读，需要它的功能会显示一条错误并指出 secret provider 的名称。
- 不要在同一环境中同时设置 `OP_CONNECT_HOST` 和 `OP_CONNECT_TOKEN`。
