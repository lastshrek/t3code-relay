<a id="pi"></a>

# Pi

T3 Code 可以使用你已有的 Pi coding agent 安装，同时保留 Pi 的模型、认证、扩展、skills、上下文文件和原生会话历史。

<a id="set-up-pi"></a>

## 设置 Pi

1. 在运行 T3 Code 服务端的机器上安装 [Pi](https://pi.dev)。Pi 需要 Node.js 22.19 或更高版本；它的平台安装程序可以在需要时安装 Node。T3 Code 支持 Pi 0.84.3 或更高版本。
2. 在终端中运行 `pi`，然后运行 `/login` 连接你的模型 Provider 或配置它的 API key。
3. 打开 T3 Code Settings，启用 Pi，并刷新 Provider。

对于 npm 安装，使用：

```sh
npm install -g --ignore-scripts @earendil-works/pi-coding-agent
```

如果 `pi` 不在服务端的 `PATH` 中，请把 Pi 的 binary path 设为该可执行文件。对于需要自定义 agent 目录、端点或模型配置的安装，也可以使用 Provider 环境变量和启动参数。`--provider` 必须与 `--model` 配对。T3 Code 会拒绝改变 Pi 执行模式或选择会话的启动参数，因为这些部分由 T3 负责进程生命周期。

在远程或无头服务端上，通过 SSH 连接到该机器并运行 `pi`，然后 `/login`。在你自己的电脑上打开授权 URL。如果回调无法到达服务端，请在 Pi 提示时把最终重定向 URL 或授权码粘贴回去。你也可以在 Pi 实例的设置中设置模型 Provider 的 API key 环境变量；把 secret 值标记为敏感。

用 `pi update` 更新由安装程序管理的 Pi。如果安装由其他包管理器管理，请改用该管理器更新。例如，Nix profile 安装使用 `nix profile upgrade pi`。

<a id="what-carries-over"></a>

## 会继承的内容

T3 Code 会发现 Pi 报告的模型，并暴露其支持的思考级别。思考选择器把发现的活跃模型的配置级别标记为默认值，但不覆盖它。当未选择级别时，其他模型保留其 Pi 默认值。在其 Pi 定义中列出 `serviceTiers` 的模型（例如 `[{ "id": "priority", "name": "Fast" }]`）会获得一个速度选择器，包含 Standard 加这些层级。选定的层级会作为请求的 `service_tier` 发送；Standard 不发送任何值，让端点使用默认值。Thread 使用 Pi 的原生会话文件在同一 Pi 实例内做恢复、回滚和 fork。Fork 会在目标工作区中保留到所选回合为止的原生对话。切换 Provider 时使用可移植的对话上下文。扩展对话框会出现在 T3 Code composer 中，Thread 详情中的上下文窗口在响应流式传输期间和结算后都遵循 Pi 自己的用量报告。

Pi skills 会出现在 composer 的 `$` 菜单中。包括 Pi 为当前工作区加载的用户 skills 和项目 skills；选择其中一个会使用 Pi 原生的 skill 展开。

Pi 会加载它常规的用户扩展，以及在 Pi 中信任该文件夹后的项目扩展。阻塞式 `select`、`confirm`、`input` 和 `editor` 对话框在 T3 Code 中可用。通知会出现在工作日志中。扩展可以在 composer 附近发布状态文本。终端标题和通用小部件没有 T3 Code 对应物。

<a id="permission-modes"></a>

## 权限模式

T3 Code 通过 Pi 的阻塞式工具 hook 应用 composer 的权限模式：

- **Supervised** 在命令、文件改动和扩展工具前询问。只读工具继续运行。
- **Auto-accept edits** 允许 Pi 的编辑和写入工具，但在命令和扩展工具前询问。
- **Full access** 允许工具运行，不弹出 T3 Code 批准提示。

Pi 不显示 **Auto** 选项，因为 Pi 没有暴露 AI 批准审阅者。在 Pi 支持之前就已保存 Auto 的 Thread 会以 Supervised 运行和显示。

更改模式会重启 Pi Provider 会话并恢复同一个原生对话。该策略覆盖 Pi 的工具调用；它不是操作系统沙箱，受信任的 Pi 扩展在工具调用之外运行的代码仍受 Pi 自己的扩展信任模型约束。

T3 Code 的 `delegate_task` 工具会在共享的子 agent UI 中创建持久的子 Thread。如果用户安装了 Pi 的示例 `subagent` 扩展，T3 Code 也会在该 UI 中显示它的任务进度和结果。Pi 运行这些子 agent 时不带会话，因此它们不能作为 T3 Code Thread 打开或恢复。

<a id="troubleshooting"></a>

## 排障

- 如果 Pi 不可用，请确认配置的二进制文件能在服务端机器上运行，然后在 Settings 中刷新 Provider。
- 如果没有出现模型，请直接打开 Pi，确认它的认证和模型配置。
- 如果发现无法完成，T3 Code 会以 `Pi default` 模型保持 Pi 可用。启动一个 Thread，让交互式 Pi 会话处理任何启动提示。
- 如果 Pi 因为文件夹不受信任而跳过项目设置、扩展、skills、prompt、MCP server 或 system prompt 文件，Thread 会在 Pi 会话的第一个回合显示提示。请在服务端机器上、使用该文件夹下配置的 Pi 二进制文件，并使用相同的 Provider 环境（如果设置了 `PI_CODING_AGENT_DIR` 也包括它）。用 `/trust` 信任该文件夹或其父目录，然后使用同一个 Worktree 启动新 Thread。带 `--no-approve` 的启动参数可以在不显示提示的情况下不加载项目文件。
- 要在 web 和桌面上查看上下文用量，请在 **Settings → Appearance → Thread details** 中打开 **Context window**。它会在 Pi 报告该 Thread 的用量后出现。某些模型 Provider 只在响应完成时报告用量，因此可能要等到第一条回复。
