<a id="text-generation-models"></a>

# 文本生成模型

T3 Code 会替你生成一些文本：Thread 标题、提交信息、pull request 标题和描述、分支名，以及语音转录清理。在 **Settings → Threads → Text generation model** 中选择用于此任务的模型。**Settings → Source control & issues** 和 **Settings → Voice** 也各自可以单独选择模型。

默认情况下，由 Codex 或 Claude 这类编码 agent 生成这些文本，每次请求都会启动一个 session。**文本生成器**（只负责写文本的模型 API）通常更快也更便宜。

<a id="add-a-text-generator"></a>

## 添加文本生成器

前往 **Settings → Providers → Text generators**，选择 **Add generator**：

- **OpenAI** 或 **Anthropic** —— 输入 API key。
- **OpenRouter** —— 输入 OpenRouter key，即可使用其提供的任意模型。
- **Custom (OpenAI-compatible)** —— 输入其他任意端点的 base URL，例如 `http://localhost:11434/v1` 的 Ollama 或 LM Studio。本地端点通常不需要 key。请求由环境的 server 发出，因此在远程环境上，`localhost` 指的是那台机器，而不是你的机器。

如果从同一个服务添加多个生成器，请为其命名。你的 key 与其他 [secrets](./secrets.zh-CN.md) 一样存储在环境中，也可以由 secret provider 提供，而不必手动输入。

T3 Code 会列出该服务的模型以检查连接，然后为每项文本任务显示模型选择器，你可以把其中任意一项切换到新生成器，或保留原有选择。选择器旁的 **Test** 会让所选模型回答一个很小的提示词，以验证 key 可用；有些服务只列出模型而不做验证。生成器菜单中的 **Show models** 会列出其模型，并在服务新增模型后刷新列表。

每次请求只发送该任务所需的内容，例如生成提交信息时发送暂存区的 diff。

关闭或移除某个生成器会将其工作交还给环境的文本生成模型。

<a id="what-text-generators-cant-do"></a>

## 文本生成器的局限

Review guides 会分多个步骤阅读 checkout，因此始终使用编码 agent。如果你的 source control 写作模型是文本生成器，review guides 会改用 Codex 或 Claude，若两者都未配置则会失败。要选择具体使用哪一个，请在 **Settings → Source control & issues → Review guide model** 中选择。

限制 Provider 的 [managed policy](./managed-policy.zh-CN.md) 也会关闭文本生成器。
