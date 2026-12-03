<a id="fx"></a>

# fx

T3 Code 可以运行 [fx](https://fx.sh)。fx 使用运行 T3 Code 服务端机器上的登录状态。

<a id="set-up-fx"></a>

## 设置 fx

1. 在那台机器上安装 fx：

   ```bash
   curl -fsSL https://fx.sh/setup.sh | bash
   ```

2. 在该机器的终端中运行 `fx login`。
3. 打开 **Settings → Providers**，启用 fx，并刷新 Provider。

如果 `fx` 不在服务端的 `PATH` 中，请把 **Binary path** 设为该可执行文件。

T3 Code 支持 fx 0.0.13 及更高版本。尽可能使用最新版本；0.0.13 之后的 fx 版本在 macOS 上需要 15 或更高版本。

同一台机器上的每个 fx 实例共享该机器的 fx 登录。T3 Code 不按实例保存单独的登录。

<a id="update-fx"></a>

## 更新 fx

当 fx 有新版本时，**Settings → Providers** 中的 fx 卡片会显示它。对于独立安装，**Update now** 会用实例选定的可执行文件运行 `upgrade`，包括 **Binary path** 中设置的可执行文件。对于 Homebrew 的 `fx-agent` formula，它会用所属的 Homebrew 安装运行 `brew upgrade fx-agent`，并检查 Homebrew 的发布版本。如果无法确认所属关系，请自行通过包管理器更新。对于 mise 管理的安装，T3 Code 会检查稳定版本，但把更新交给你的 mise 配置。MacPorts 和 Nix 安装也交给各自的包管理器。

要手动更新独立安装，请在服务端机器上运行 `fx upgrade`。如果设置了 **Binary path**，请改为运行那个确切的可执行文件，例如 `"/path/to/fx" upgrade`。独立版本检查只覆盖稳定版本；要获取 fx dev 渠道上更新的开发版本，请使用同样的手动命令。在 macOS 14 或更早版本（较新的 fx 版本不支持）上，T3 Code 不提供 fx 更新。

<a id="backends-models-and-effort"></a>

## 后端、模型与强度

fx 可以通过多个后端运行模型：Vercel AI Gateway、Codex 订阅、Grok 订阅，以及你在 fx 设置中配置的任何 OpenAI 兼容端点。在模型选择器中，fx 标签页按各自的标题列出每个后端。打开后端可查看它提供的模型，然后选择一个。搜索会把所有后端的模型一起列出。

后端是每个 Thread 模型选择的一部分，因此两个 Thread 可以同时运行在不同后端上。在 T3 Code 中切换它只改变该 Thread 的 fx 会话，绝不会改变你终端中 `fx provider` 设置的默认值。

登录状态则不同：一台机器上的每个 fx 实例共享该机器的 fx 登录。你已登出的后端会显示为不可用，并给出要在该机器上运行的命令，例如 `fx login grok`。登录后请刷新 Provider。

**Default** 会在 Thread 的项目文件夹中运行 fx 启动新会话时会用的配置，包括 fx 设置只给该文件夹指定的模型。它的标签显示机器范围的默认值。你在 Provider 设置中添加的自定义模型会原样传给 fx，使用该 Thread 当前的后端；如果该后端不提供它，fx 会报错。

fx 还有 **Effort** 控件。新 Thread 从 Medium 开始。

在 composer 中输入 `$` 会列出 fx 在其 skill 文件夹中找到的 skills，顺序与 fx 自己的 skill 菜单一致。当两个不同的 skill 同名时，菜单列出 fx 为该名称加载的那个：按 fx 的文件夹顺序（从工作区开始）的第一个副本。菜单对每个名称只显示一个 skill，不区分大小写；要运行名称仅在大小写上不同的 skill（例如 `review` 旁边的 `Review`），请输入它的确切名称。

fx Thread 会从运行 T3 Code 服务端的机器上的 fx profile 配置 `~/.fx/mcp.json` 加载 MCP server。

<a id="permission-modes"></a>

## 权限模式

| 模式            | 行为                                                      |
| --------------- | --------------------------------------------------------- |
| **Supervised**  | fx 在改动文件或运行命令前询问。只读请求不经询问直接运行。 |
| **Auto**        | fx 自行处理常规操作。它仍会询问的任何内容都会转给你。     |
| **Full access** | fx 不经询问运行所有操作。需要 fx 0.0.14 或更高版本。      |

只有当服务端上的 fx 报告支持时，T3 Code 才提供 **Full access**。升级 fx 后，在 **Settings → Providers** 中刷新 Provider 即可看到它。在较旧的 fx 上，或在 Provider 检查完成之前，设为 **Full access** 的 Thread 会以 **Supervised** 运行。

T3 Code 不为 fx 提供 **Auto-accept edits**。已设为该模式的 Thread 会以 **Supervised** 运行。更改权限模式会重启连接并重新加载同一个 fx 会话。

在 fx 0.0.14 及更高版本中，fx 会把 T3 Code 设置的模式保存为它的默认权限模式。T3 Code 每次打开 fx Thread 时都会设置它，因此之后终端中的 fx 会以该 Thread 的模式启动。

被引导进正在进行的回合的消息会停止该回合，fx 会在同一会话中答复新消息。

<a id="sub-agents"></a>

## 子 agent

当 fx 把工作交给子 agent 时，它会在父 Thread 下以独立 Thread 打开。该 Thread 显示子 agent 的任务及其回复，fx 会把回复缩短为几行。fx 不共享子 agent 的各个步骤。

fx 不传递子 agent 的权限请求，因此需要权限的子 agent 会一直等待，直到你按下 **Stop**。这主要发生在 **Supervised** 下。在 **Auto** 下，子 agent 可以自行完成常规工作。

<a id="not-supported-yet"></a>

## 尚未支持

- **Auto-accept edits**。
- Commit message、Pull Request 正文、分支名和 Thread 标题。这些请选择其他 Provider。

参见 [Provider 设置](./install.zh-CN.md#providers)和[权限模式](./permission-modes.zh-CN.md)。
