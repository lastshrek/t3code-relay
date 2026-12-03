<a id="permission-modes"></a>

# 权限模式

权限模式决定 agent 何时需要你的批准才能行动。在消息 composer 中选择模式；它只作用于该 Thread。新 Thread 会在 composer 下方显示其模式。在采用你默认模式的 Thread 中，打开模型选择器并在底部选择 **Permissions**，或按 `mod+shift+a`。采用其他模式的 Thread 会在模型旁显示该模式。

在 **Settings → Threads → New threads → Permissions** 中设置新 Thread 的默认模式。项目可以覆盖环境默认值。新 Thread 使用该设置，而不是你正在查看的 Thread 的模式。初始默认值是 **Full access**；已有 Thread 以及你在草稿中选择的模式会保留其权限。

| 模式                  | 行为                                                       |
| --------------------- | ---------------------------------------------------------- |
| **Supervised**        | 命令和文件改动需要请求批准。                               |
| **Auto-accept edits** | 自动批准文件编辑；其他操作仍可能需要批准。                 |
| **Auto**              | 使用 Provider 的自动审阅来批准常规操作，并就其他操作询问。 |
| **Full access**       | 允许命令和编辑，不弹出批准提示。                           |

管理员可以通过[托管策略](./managed-policy.zh-CN.md#permission-modes)限制某台机器上可用的模式；高于上限的模式会显示是谁在管理它们。

在对话中批准或拒绝请求，让 agent 继续。权限模式不会阻止 agent 询问与任务相关的问题。子 agent 的批准请求会带着子 agent 的名字出现在父对话中，因此你无需切换 Thread 就能答复。

<a id="provider-differences"></a>

## Provider 差异

各 Provider 执行权限的方式不同。在 **Supervised** 下，某些只读操作可以直接进行。**Auto** 在 Codex、Claude、Cursor、Grok、Antigravity 和 fx 上使用自动审阅；没有等价能力的 Provider（包括 OpenCode）会回退为询问。在 Grok 和 Antigravity 上，其审阅未批准的操作会转给你批准。在 fx 上，它仍会发送的提示也会转给你。

Antigravity 仅当你的 Antigravity 登录提供其 Auto 模式时才提供 **Auto**；某些账号（包括某些个人 Google 账号）不提供。没有它时，已设为 **Auto** 的 Antigravity Thread 会以 **Supervised** 运行。

Muse Code 只提供 **Supervised** 和 **Full access**。已设为其他模式的 Muse Thread 会以 **Supervised** 运行。

T3 Code 不为 fx 提供 **Auto-accept edits**，且只在 fx 0.0.14 或更高版本上提供 **Full access**。已设为 fx 不支持模式的 fx Thread 会以 **Supervised** 运行。

Grok 不提供 **Auto-accept edits**。已设为该模式的 Grok Thread 会以 **Supervised** 运行。Grok 的文件改动批准提供 **Allow all edits this session**。其命令批准没有会话级选项，因为 Grok 会为整个项目记住该命令。

ACP Registry agent 以自己的模式运行自己的工具；T3 Code 根据权限模式答复它们的批准请求。参见 [ACP Registry 权限](./providers-acp.zh-CN.md#permissions-and-terminals)。

在 **Full access** 中，Codex 危险命令检查本会询问的命令会直接运行。除非你已允许该会话的命令，否则 Codex 仍会在其托管网络设置不允许的网络访问前询问。

即使设置为 **Full access**，当 Claude 的设置禁用绕过权限或要求对某操作批准时，它仍可能询问。绕过模式下的危险删除安全检查会以原始警告拒绝该命令。如果警告提供了安全改写，Claude 可以使用它；否则它会在不执行删除的情况下继续，并告诉你它跳过了什么。当某个 Claude 批准请求待处理时，输入文本回复即可拒绝该请求，并直接向提出请求的 agent（包括子 agent）给出反馈。其他待处理请求保持未答复。

在 **Full access** 下，Antigravity 仍可能发送原生批准请求。它只为支持记住的批准提供该选项。

Kiro 只提供 **Supervised** 和 **Full access**。在 **Supervised** 下，Kiro 还会要求你审阅一个回合的文件改动。参见 [Kiro 权限](./providers-kiro.zh-CN.md#permission-modes)。

设置和 Provider 特定的限制参见 [Provider 指南](./install.zh-CN.md#providers)。
