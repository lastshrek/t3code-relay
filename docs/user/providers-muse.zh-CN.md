<a id="muse-code"></a>

# Muse Code

Muse Code 默认禁用。在托管你环境的机器上安装 [Muse Code](https://dev.meta.ai/docs/muse-code)，然后以运行 T3 Code 的账号身份运行 `muse login`。

在 web 或桌面应用中打开 **Settings → Providers**，选择环境，启用 **Muse Code**。如果 Muse 不在主机的 `PATH` 中，请设置 **Binary path**。安装或登录后刷新 Provider 状态，然后在 Thread 的模型选择器中选择 Muse。

Provider 状态不会检查你的登录状态。如果已登出，消息会失败，直到你在主机上运行 `muse login`。

<a id="sign-in-and-api-keys"></a>

## 登录与 API key

T3 Code 会忽略 T3 服务端从自身环境继承的 `META_API_KEY`，因此 Muse 使用 `muse login` 保存在主机上的凭据。要改用 API key，请在 **Settings → Providers** 中把 `META_API_KEY` 添加到 Muse 实例的环境变量中。Muse 会让该 key 优先于已保存的登录。

<a id="remote-access-and-instances"></a>

## 远程访问与实例

通过[远程访问](./remote-access.zh-CN.md)从 web、桌面或移动端连接。Muse 使用所选环境的文件和登录；连接的设备无需安装 Muse。在每个你想运行 Muse 的主机上分别安装并登录。

要单独配置，可添加 Provider 实例。同一主机上的实例共享其 Muse 登录；为某个实例设置自己的 `META_API_KEY` 可单独计费。当现有对话的模型目录不可用时，它们仍保留原来的实例。

<a id="models"></a>

## 模型

模型和推理选项来自所选主机上的 Muse。更改 Muse 配置后，在 **Settings → Providers** 中刷新 Provider 状态。在移动端，在 Thread 设置中下拉以刷新模型。如果已保存的模型不可用，请先选择一个可用模型再发送消息。

Muse 可能列出你的账号无法使用的模型。如果消息失败并提示“不存在或你没有访问权限”，请选择其他模型，或在实例设置的 **Custom models** 下添加你的账号可用的模型。

<a id="permissions-and-limitations"></a>

## 权限与限制

Muse 提供两种[权限模式](./permission-modes.zh-CN.md)：**Supervised** 在命令和编辑前询问，**Full access** 不经询问直接执行。Muse 没有 **Auto-accept edits** 或 **Auto** 的对应模式，因此不提供这些选项。

Muse 可以使用 T3 Code 的工具。如果 Muse 无法访问它们，回合会在没有它们的情况下继续。切换 Provider 时可以将对话上下文作为交接传递。

Muse skills 不会出现在 composer 的 `$` 菜单中。Muse 仍会自行加载它们。在主机上用 `muse skills` 管理。

Fork Muse 对话会以对话上下文的副本开启新会话。对话回退不可用。

请在主机上安装 Muse 并登录；不支持在应用内安装和登录。当 T3 Code 识别到 Muse 启动器时，可以从 **Settings → Providers** 运行更新；否则请在该主机上手动更新 Muse。

要在某个环境中停止使用 Muse，请在 **Settings → Providers** 中禁用它。这会保留主机的 Muse 登录、Thread 历史和工作区文件。
