<a id="secrets"></a>

# 密钥

T3 Code 可以从 secret provider 读取凭据，这样凭据保留在你的密码管理器中，T3 Code 只保存对它的引用。agent 还可以在私有卡片中向你请求密钥，而不是在聊天里请求。

Secrets 设置页处于预览阶段，尚未出现在所有构建中。agent 发起的 secret 请求在所有地方都可用。

<a id="secret-providers"></a>

## Secret provider

1Password 是唯一支持的 Provider。T3 Code 通过 [1Password CLI](https://developer.1password.com/docs/cli/)（`op`）读取密钥，因此运行 T3 Code 服务端的机器上必须安装 `op` 并已登录。当你在另一台机器或手机上通过 T3 Code 使用时，那台远程机器才是关键，而不是你面前的设备。

桌面登录需要在那台机器上批准，远程用户无法完成。在远程或无头服务器上，请改用[服务账号](./secrets-1password-service-account.zh-CN.md)或 [Connect server](./secrets-1password-connect.zh-CN.md) 登录 `op`。

要添加，打开 **Settings → Secrets**，选择 **Add provider**，并输入名称以及 1Password 账号：简称、登录地址（不含 `https://`），或 `op account list` 显示的 ID。Secret provider 属于你所连接的环境。每个环境各自维护自己的列表。

<a id="use-a-secret-reference"></a>

## 使用 secret 引用

Settings 中的凭据字段，例如 Provider 环境变量和凭据、源代码控制 token、用量上限 key 以及设备 host token，字段旁会显示来源选择器。选择 **Value** 保存凭据本身，或选择某个 secret provider 并输入引用，例如 `op://vault/item/field`。在 1Password 中用 **Copy Secret Reference** 复制引用。选中引用旁边的勾选按钮可以立即读取它。如果读取成功，使用该引用的 Provider 会开始使用新值。

T3 Code 在需要时读取密钥，例如 Provider 启动时。在 1Password 中更改凭据后刷新即可使用新值。

<a id="when-a-secret-cannot-be-read"></a>

## 无法读取 secret 时

如果 1Password 被锁定或已登出，需要该 secret 的 Provider 或功能会显示错误，并指出 secret provider 的名称。在服务端所在机器上解锁 1Password，然后在 **Settings → Providers** 中选择 **Refresh**。T3 Code 绝不会用另一次登录替换它无法读取的已保存凭据。

<a id="remove-a-secret-provider"></a>

## 移除 secret provider

当你在 **Settings → Secrets** 中移除某个 secret provider 时，T3 Code 会列出从它读取的字段。移除会清空这些字段，请在需要之前重新设置它们。1Password 中的密钥不受影响。

<a id="when-an-agent-asks-for-a-secret"></a>

## agent 请求 secret 时

需要 token 或密码的 agent 会在 Thread 中显示 secret 请求卡片，而不是让你把它粘贴到聊天里。输入或粘贴值，然后选择 **Save securely**，或选择 **Decline**。你可以从 web、桌面或移动端应答。

如果环境中有 secret provider，卡片还允许你选择它并输入引用而不是值。用引用应答需要管理 Provider 的权限，和在 Settings 中保存引用一样；没有该权限的会话只能看到值字段。T3 Code 在你应答时读取一次密钥。如果 1Password 被锁定，卡片会说明这一点，请求保持未处理：解锁后重试，或输入值。

该值绝不会出现在对话中。大多数请求也会对 agent 隐藏它：T3 Code 把它传给需要它的工具。当 agent 必须用该值运行命令时，卡片会说明这一点：该值会写入一个私有文件，agent 的命令可在约 24 小时内读取该文件。
