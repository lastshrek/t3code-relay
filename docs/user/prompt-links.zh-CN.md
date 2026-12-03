<a id="prompt-links"></a>

# Prompt 链接

Prompt 链接会打开 T3 Code，并预填一条可发送的 Prompt。你可以用它来在社交媒体上分享 Prompt，或在 Pull Request 评论中放入一键修复。

链接本身不会运行任何东西。它只打开草稿。你阅读 Prompt，然后按 Send。链接无法更改你的权限模式、分支或 Worktree。适用的是你自己的默认设置。

<a id="make-a-link"></a>

## 创建链接

打开命令面板，选择 **Copy prompt link**。它会复制 composer 中的草稿。当项目在 GitHub 上时，**Copy prompt link with repo and model** 还会添加仓库和你选择的模型。已发送的消息也有 **Copy prompt link** 按钮。

你也可以手写链接：

```
https://app.t3.codes/new?prompt=Rate%20my%20swearing
https://app.t3.codes/new?prompt=Fix%20the%20build&repo=owner/name&provider=codex&model=gpt-5.5
https://app.t3.codes/new?pr=owner/name/123&prompt=Fix%20the%20failing%20check
```

| 参数       | 含义                                                    |
| ---------- | ------------------------------------------------------- |
| `prompt`   | Prompt。除 Pull Request 链接外必填。最多 8,000 个字符。 |
| `repo`     | GitHub 仓库，格式为 `owner/name` 或其 URL。             |
| `provider` | Provider，例如 `codex` 或 `claude`。                    |
| `model`    | 该 Provider 的模型，用其 id 或名称。                    |
| `pr`       | GitHub Pull Request，格式为 `owner/name/123` 或其 URL。 |

对 Prompt 做 URL 编码。在 JavaScript 中使用 `encodeURIComponent`。

<a id="open-a-link"></a>

## 打开链接

在 app.t3.codes 上，链接会先询问在哪里打开：桌面或移动应用、已连接到某台机器时的当前浏览器，或下载页面。选择 **Remember my choice** 可以下次跳过这一步。

- **没有 `repo`**：草稿在没有项目的状态下打开，位于你上次使用的机器上。
- **有 `repo`**：草稿在你最近使用过的该仓库项目中打开。Fork 只算其自身的 owner。当你没有该仓库时，选择 **Clone** 或 **Use without project**。
- **有 `provider` 和 `model`**：当你已配置该 Provider 时使用。否则使用你的默认模型，T3 Code 会告知你。
- **有 `pr`**：在任意已连接的机器上打开链接到该 Pull Request 的 Thread，Prompt 放在其 composer 中。如果没有关联的 Thread，草稿会放在新 Worktree 中的 Pull Request 分支上。T3 Code 只在你确认后才检出代码，因为检出会在其上运行你的设置脚本。

带 Prompt 的 Thread 链接（例如 `https://app.t3.codes/<environment>/<thread>?prompt=…`）会把 Prompt 放入该 Thread 的 composer。如果你已经在该处输入了草稿，T3 Code 会先询问再替换。

T3 Code 会移除你看不到的字符，例如零宽字符和隐藏标签字符，因为它们可能隐藏给 agent 的指令。当 Prompt 含有这些字符时，T3 Code 会警告你它可能有恶意。

<a id="share-a-thread"></a>

## 分享 Thread

**Copy thread** 会复制形如 `https://app.t3.codes/threads/<environment>/<thread>` 的链接。你可以把它粘贴到任何地方，例如 Slack、GitHub 评论或你的笔记中。在安装了 T3 Code 的手机上，它会在应用中打开该 Thread。在其他地方，打开它会先询问在哪里打开（和 Prompt 链接一样），然后打开该 Thread。只有连接到运行该 Thread 的机器的人才能看到它。在 T3 Code 中，消息里的 Thread 链接会在应用中打开该 Thread。
