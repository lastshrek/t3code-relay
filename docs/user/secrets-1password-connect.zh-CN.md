<a id="1password-connect-on-a-remote-server"></a>

# 远程 server 上的 1Password Connect

如果你已经运行了 1Password Connect server（例如家庭服务器或 Kubernetes 中），并希望 T3 Code server 通过它读取 secret，请使用 1Password Connect。Connect 不需要桌面端审批，因此可在无头主机或[远程](./remote-access.zh-CN.md)主机上工作。

如果你没有运行 Connect，[service account](./secrets-1password-service-account.zh-CN.md)更简单。基础内容见 [Secrets](./secrets.zh-CN.md)。

<a id="set-it-up"></a>

## 设置

1. 在 1Password 中创建 Connect server 和访问 token。将 token 限制在 T3 Code 所需的 vault 内。
2. 部署 Connect API 和 sync 容器，确保 T3 Code server 能够访问它们。
3. 在运行 T3 Code server 的机器上安装 [1Password CLI](https://developer.1password.com/docs/cli/get-started/)（`op`）。
4. 将 `OP_CONNECT_HOST` 和 `OP_CONNECT_TOKEN` 放入 server 的环境。`OP_CONNECT_HOST` 是 Connect API 的地址，如果端口不是该 scheme 的默认端口，还要包含端口。除非 Connect 运行在同一台机器或你信任的私有网络上，否则请使用 `https://` 地址，因为 token 和 secret 都会通过该连接传输。对于[后台服务](./background-service.zh-CN.md)，把两者都加入 `service.env` 并重启服务。见 [Configure the service environment](./background-service.zh-CN.md#configure-the-service-environment)。
5. 在 **Settings → Secrets** 中选择 **Add provider**。账户是必填项，但配置 Connect 后 `op` 会忽略它，因此输入任意登录地址即可，例如 `my.1password.com`。

之后照常使用引用，例如 `op://Automation/provider-token/credential`。

<a id="check-that-it-works"></a>

## 验证是否可用

在 server 所在机器上，在 shell 中将 `OP_CONNECT_HOST` 和 `OP_CONNECT_TOKEN` 设为 server 使用的值。先确认该地址指向 Connect server，然后用干净的环境读取 secret，确保只有 Connect 变量可用于登录：

```bash
curl -s "$OP_CONNECT_HOST/health"
env -i PATH="$PATH" HOME="$(mktemp -d)" OP_CONNECT_HOST="$OP_CONNECT_HOST" OP_CONNECT_TOKEN="$OP_CONNECT_TOKEN" \
  op read --no-newline "op://Automation/provider-token/credential" >/dev/null && echo "Secret read"
```

健康响应会显示 1Password Connect API。如果是其他页面，说明该地址指向了别的东西，例如对所有主机名都作出响应的反向代理。

这验证的是你 shell 中的 Connect 变量，而不是 server 自身的环境。要确认 server 能读取 secret，请在某个设置中使用该引用，然后使用需要它的功能。如果 server 无法读取 secret，该功能会显示错误并指出 secret provider 的名称。

<a id="things-to-know"></a>

## 注意事项

- agent 使用 server 的环境运行，因此 agent 可以用 Connect token 读取它能读取的任何内容。只授予该 token 那些你愿意让 agent 读取其中条目的 vault。
- 通过 Connect，`op` 可以读取条目，但不能列出 vault 或账户。请用 `op read` 测试，而不是 `op vault list`。
- 引用中的名称可以包含字母、数字、空格、`.`、`_` 和 `-`。标题为 `Service Token: CI` 的条目无法写成引用，请改用其条目 ID，例如 `op://Automation/<item-id>/credential`。
- Connect token 只能看到创建时指定的 vault。对其他任何 vault 的引用都无法读取。
- T3 Code 最多等待 1Password 45 秒。之后该 secret 会被视为不可读，需要它的功能会显示错误并指出 secret provider 的名称。
- 不要在同一环境中设置 `OP_SERVICE_ACCOUNT_TOKEN`。
