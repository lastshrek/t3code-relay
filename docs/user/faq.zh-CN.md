<a id="faq"></a>

# FAQ

<a id="is-t3-code-a-harness"></a>

## T3 Code 是 harness 吗？

不是。harness 是把 LLM 变成 agent 的东西：它给模型工具、调用工具的方式，运行它们，并把结果交回。Claude Code 有点像 harness。它是一个界面（TUI、桌面应用中的 Code 标签）加上底层的 harness（Anthropic Agent SDK）。Codex 也是同样的拆分：应用加上 Codex App Server。T3 Code 使用这些 harness。它本身不是 harness，没有 harness 就无法工作。

厨师 = LLM。厨房 = harness。T3 Code = 让你带上任何想要的厨房的餐厅。我们的 MCP 是一本交给厨房的食谱，但厨师不会打开它，除非你让他们打开 :) 长版我写在这里：[什么是 harness？](https://t3.gg/blog/post/what-is-a-harness)

自带：Claude Code、Codex、Cursor、Grok Build、OpenCode、Google Antigravity、Kiro、Pi、Muse Code 或 fx。[Provider 设置](./install.zh-CN.md#providers)

<a id="why-use-t3-code-instead-of-claude-code-or-the-codex-app"></a>

## 为什么用 T3 Code 而不是 Claude Code 或 Codex app？

我们受到 Codex 桌面应用、Conductor、Claude Desktop 和 Cursor Glass 的启发，但它们都没有达到我们的标准。你会得到：

- 自带订阅。Claude、Codex，以及你已经安装的任何其他服务。
- 一流的远程能力。在任意机器上运行 `t3 up`，从任何地方操控它。
- 一流的移动应用。
- 真正 100% 开源的代码（MIT）。如果我们走错方向，你可以用自己的品牌 fork。

在这里每种 harness 的感觉都几乎一样，所以你不用再纠结 harness，专注于构建就好 :) [安装](./install.zh-CN.md)

<a id="can-i-use-t3-code-with-my-claude-code-subscription"></a>

## 我可以把 T3 Code 和我的 Claude Code 订阅一起用吗？

可以。

<a id="how-much-does-t3-code-cost"></a>

## T3 Code 要多少钱？

不要钱。没有办法付钱给我们来使用 T3 Code。你自带订阅。源代码免费且开源（MIT）。你仍然像以前一样向你的 Provider 付费。T3 Connect 目前也免费。每个账号最多可以连接 3 台运行 T3 Code 的机器。连接到这些机器的手机和浏览器不计入。需要更多？关联一个付费的 T3 Chat 账号。[更多机器](#can-i-connect-more-than-3-machines-with-t3-connect) 我们不想为此收费，但如果账单变得无法接受，我们可能不得不改变方向。如果你遇到限制或问题，你随时可以 fork 源码（用自己的品牌）、自托管或使用 Tailscale。[安装](./install.zh-CN.md)

<a id="can-i-fork-or-redistribute-t3-code"></a>

## 我可以 fork 或再分发 T3 Code 吗？

可以，仅限源代码。[MIT 许可证](../../LICENSE)只适用于源代码，不适用于 T3 Code 名称、字标、logo 或品牌。如果你发布 fork 或定制构建，必须用你自己的品牌替换 T3 Code 的品牌，并明确说明你的项目是非官方的、与 T3 Tools, Inc. 无关联。使用 T3 Code 名称、字标、logo 或品牌而未明确说明你的项目是非官方的，或暗示非官方项目是 T3 Code 的官方版本，属于违法行为，我们将追究到底。参见 [TRADEMARK.md](../../TRADEMARK.md)。

<a id="can-i-connect-more-than-3-machines-with-t3-connect"></a>

## 我可以用 T3 Connect 连接超过 3 台机器吗？

可以。关联你的 T3 Chat 账号，T3 Connect 会提高你的上限：T3 Chat Pro 最多 10 台，Premier 最多 100 台。在 T3 Code 中打开账号菜单，进入 **T3 Chat**，选择 **Link T3 Chat**。登录 T3 Chat 并批准。免费的 T3 Chat 套餐保持正常的 3 台上限。[用 T3 Chat 获得更多机器](./remote-access.zh-CN.md#more-machines-with-t3-chat)

<a id="why-is-my-claude-5-hour-limit-draining-so-fast"></a>

## 为什么我的 Claude 5 小时限额消耗这么快？

现在不该这样了。T3 Code 通过 Anthropic 的 Agent SDK 驱动 Claude，而 Anthropic 的 5 小时计量过去对 Agent SDK 用量的计费大约是直接 Claude Code 的 1.7 倍。每周限额从未受影响。从 v0.1.7 起，T3 Code 中的 Claude 消耗你 5 小时限额的速率与 Claude Code 相同。仍然遇到？请在运行你 agent 的机器上[更新 T3 Code](./updating.zh-CN.md)。[我关于此事的帖子](https://x.com/theo/status/2114166439813017873) · [跟踪 issue](https://github.com/pingdotgg/t3code/issues/24649)

<a id="how-do-i-use-t3-code-remotely"></a>

## 如何远程使用 T3 Code？

你的 agent 运行在 T3 Code 运行的地方：你的桌面、服务器、VPS。你可以从任何地方连接到它。我经常这么做，我的 Prompt 不到 5% 是在笔记本上运行的。在那台机器上运行 `t3 up`，你会得到非常好的远程支持。T3 Connect 是简单的路径。LAN 配对和 Tailscale 也可以，[app.t3.codes](https://app.t3.codes) 是 web 客户端。[远程访问](./remote-access.zh-CN.md)

<a id="how-do-i-use-t3-code-on-my-phone"></a>

## 如何在手机上使用 T3 Code？

获取 [iOS](https://apps.apple.com/us/app/t3-code-remote-claude-more/id6787819824) 或 [Android](https://play.google.com/store/apps/details?id=com.t3tools.t3code) 应用，然后用 T3 Connect 或配对链接把它连接到你的电脑。手机是遥控器。你的电脑负责干活，需要保持开机。[移动端设置](./install.zh-CN.md#mobile-app) · [远程访问](./remote-access.zh-CN.md)

<a id="why-does-t3-connect-keep-disconnecting"></a>

## 为什么 T3 Connect 一直断线？

T3 Connect 是我们内置的 Tailscale 远程连接替代方案。如果它一直掉线，打开 **Settings > Environments**，找到那台机器，选择 **Details**。第一个标记为失败的部分就是原因。如果你把 Tailscale 设为后备，我不会失望（我自己就这么做）。[T3 Connect 排障](./t3-connect-troubleshooting.zh-CN.md)

<a id="will-i-get-banned-for-using-my-subscription"></a>

## 使用我的订阅会被封号吗？

不会。我们与所有实验室合作，T3 Code 符合 Claude Code、Codex 和 Google Antigravity 的 TOS。我们直接与 [SpaceXAI](https://x.com/SpaceXSI/status/2070195830192320600) 合作，共同推进 Grok Build 和 Cursor 集成。其他一切都使用官方 ACP 绑定。

如果它在 T3 Code 中能用，你就可以放心它是安全的。

<a id="can-i-add-a-bunch-of-accounts-for-one-provider"></a>

## 我可以为同一个 Provider 添加一堆账号吗？

我认为 T3 Code 不是管理一堆账号的合适地方。如果我们加自动切换器，就会让你的用户面临 TOS 封禁风险。

单独的工作账号没问题。两个账号的设置：[Codex](./providers-codex.zh-CN.md#use-multiple-accounts) · [Claude](./providers-claude.zh-CN.md#separate-accounts-or-configurations)。对于更大的账号池，请在 T3 Code 之外用自托管代理管理，例如 [CLIProxyAPI](https://github.com/router-for-me/CLIProxyAPI)。我在[这个视频](https://www.youtube.com/watch?v=D8PikZ1KhUo)中演示了我如何使用 6 个 Claude 订阅和 3 个 Codex 订阅，并在[这份指南](https://gist.github.com/t3dotgg/59a521d2ee8d70aaf90e280c175072af)中写了设置步骤。把它交给你的 agent，它会一步步带你完成。如果它让你被封号，提前抱歉 💀 设置好一个 hub 之后，T3 Code 可以在 Usage 下显示它的合并限额。[连接 hub](./usage.zh-CN.md#connect-a-cliproxyapi-hub)

<a id="can-i-use-an-api-key-or-openrouter-instead-of-a-subscription"></a>

## 我可以用 API key 或 OpenRouter 代替订阅吗？

可以。在 Settings 中添加另一个 Provider 实例，为它配置自己的 key 和端点。Claude 有完整的 OpenRouter 配方。你的订阅设置保持不变。[OpenRouter](./providers-claude.zh-CN.md#openrouter) · [Provider 实例](./install.zh-CN.md#providers)

<a id="does-t3-code-support-local-models"></a>

## T3 Code 支持本地模型吗？

不支持。T3 Code 是严肃的开发者工具。可在本地运行的模型无法完成有意义的工程工作。

<a id="does-my-code-go-to-t3-servers"></a>

## 我的代码会发到 T3 服务器吗？

不会。你的代码和 Prompt 从你的机器发到你的 Provider（Anthropic、OpenAI 等），而不是发给我们。使用 T3 Connect 时，流量走 Cloudflare 隧道（你机器上的 `cloudflared`）。我们的 relay 建立链接。它不代理你的 HTTP 或 WebSocket 会话。T3 Code 确实会发送基本的产品用量事件（Provider、模型、token 总数之类）。没有 Prompt，没有文件内容。无论 Tailscale、LAN 还是 T3 Connect 都是如此。如果你想关闭，请设置 `T3CODE_TELEMETRY_ENABLED=false`。[产品用量数据](./telemetry.zh-CN.md)

<a id="worktrees-are-eating-my-disk-how-do-i-clean-them-up"></a>

## Worktree 占满我的磁盘。怎么清理？

打开 **Settings → Worktrees → Cleanup** 并开启自动 Worktree 清理。你也可以从那里立刻运行清理。Worktree 堆积得很快。有位用户清掉了 500 GB。[存储清理](./project-settings.zh-CN.md#storage-cleanup)

<a id="is-there-voice-input"></a>

## 有语音输入吗？

有。在 iPhone 和 Android 上，听写默认使用设备端语音，也可以选择使用配对的环境。在 macOS 26 或更高版本上，桌面用户可以直接在 **On this Mac** 下选择 Apple Speech，或选择一个环境。Web 和其他桌面用户可以通过选择环境来启用听写。转录文本会进入你的草稿供审阅。参见[语音输入](./voice-input.zh-CN.md)。

<a id="does-it-work-on-windows-mac-and-linux"></a>

## 它支持 Windows、Mac 和 Linux 吗？

支持，三者都支持。桌面应用、CLI 等等都有。有一点例外：没有适用于 Intel Mac 的 `t3` 二进制，请在那些机器上使用桌面应用。Windows 用户也可以在 WSL 中运行 agent。[安装](./install.zh-CN.md)

<a id="why-is-my-provider-not-showing-up"></a>

## 为什么我的 Provider 没有显示？

几乎总是因为 CLI 没有安装，或者不在运行服务端的机器的 `PATH` 上。（不是你的手机，是那台电脑。）先在那台机器上登录，例如 `codex login` 或 `claude auth login`。还是没有？在 Provider 设置中把 **Binary path** 指向它。版本管理器特别容易引发这个问题。[Provider 设置](./install.zh-CN.md#providers)
