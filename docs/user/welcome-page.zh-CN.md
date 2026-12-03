<a id="welcome-page"></a>

# 欢迎页

当你打开一个新安装时，T3 Code 会显示欢迎页。已有 workspace 会跳过它。它在一个页面上展示 T3 Code 在你正在使用的电脑上找到的内容：你的 agents、来自 Claude Code、Codex 和 Pi 历史的项目，以及手机 app。只需一个 agent 即可开始聊天。

要再次看到该页面，请前往 **Settings → About → Welcome page** 并选择 **Open**。直接链接（如 Settings）在设置完成前会正常打开。

app.t3.codes 上的托管 app 不会打开该页面。没有电脑连接时，它会要求你登录 T3 Connect，然后在你的电脑上安装 T3 Code 并运行 `t3 connect`。从主页，它会添加链接到你账户的兼容电脑并打开 app。以后要添加更多电脑，使用 **Settings → Environments**。

如果 T3 Code 在启动期间无法确认 workspace，它会显示 **Still connecting** 而不是打开 app。选择 **Reload** 重试。

如果 T3 Code 无法读取你保存的设置，它会显示 **Could not read settings**。待存储可用后选择 **Retry**。设置过程不会用默认值覆盖无法读取的设置。

<a id="agents"></a>

## Agents

T3 Code 首先列出它在电脑上找到的 agents，就绪的排在前面。**Add more agents** 按 A 到 Z 列出 T3 Code 支持的其他所有 agent。当没有找到 agent 时，它会显示 **Set up an agent** 并自行打开：

- **Turn on** 启用这台电脑上处于关闭状态的 agent，包括仅部分项目使用的 agent。然后 T3 Code 会检查它是否已安装并登录。
- 对于 Claude Code，**Install** 或 **Sign in** 会打开终端，并准备好正确的待运行命令。Install 使用供应商自己的安装器，这样 **Update now** 在 Settings 中仍然可用。
- 对于 Codex，**Set up** 提供使用你的 ChatGPT 账户或你自己的 Codex CLI 登录的选项。**Use existing CLI** 会打开终端以安装或登录，而 **Continue with ChatGPT** 会一直可用，直到 Codex 完成登录。
- 当 T3 Code 知道某个已安装版本与它不兼容时，**Update** 会在 **Settings → Providers** 中打开该 agent，显示应使用的版本并在可以时更新它。
- 其他 agents 以及无法加载的 agents，会在 **Settings → Providers** 中打开各自的页面。
- **Browse** 会打开 ACP Registry 以获取更多 agents。

在桌面 app 上，当 `t3` 命令所在文件夹不在你的 `PATH` 中时，**Add to PATH** 会向 shell 的启动文件添加一行。

设置终端使用该 provider 实例配置的主目录和环境。敏感值在 Settings 和终端元数据中保持脱敏，但终端进程可以使用它们。

**Start** 会等待一个就绪的 agent。选择 **Start without an agent** 可在没有 agent 的情况下完成。已勾选的项目仍会被导入。

<a id="phone"></a>

## 手机

选择 **Set up** 并用手机扫描二维码。在 iPhone 上它会打开 App Store，在 Android 上打开 Google Play。然后选择 **Sign in to T3 Connect**，并在 T3 Code 询问时允许这台电脑，以便 app 能够访问它。用同一账户登录该 app。如果你已登录但这台电脑尚未共享，选择 **Set up T3 Connect**。如果 T3 Connect 已开启但 app 无法访问这台电脑，选择 **Check T3 Connect** 查看原因。在不含 T3 Connect 的构建中，或者当你的组织关闭它时，该页面会不显示手机部分。你仍然可以使用 **Settings → Sharing & access** 中的二维码将 app 配对。

<a id="projects"></a>

## 项目

T3 Code 会查找 Claude Code、Codex 或 Pi 使用过的目录。Git 仓库排在前面，活动最新的在最上面。当远程位于 GitHub 时，分组会以 `owner/name` 显示该仓库。具有相同远程的克隆共享一个分组。不是 git 仓库的目录位于 "Other folders" 下。

该页面提供最近 30 天内活跃且至少有三次对话的 git 仓库，并已默认勾选。已在 T3 Code 中的项目不会再次勾选。取消勾选即可不导入这些项目而开始，或者选择 **Review all** 从所有找到的内容中挑选，其中有 "Select all" 和 "Select none"。裸仓库的链接 worktrees 可能作为单独项目提供。其他链接 git worktrees 中的对话会计入其主 checkout，因此即使你只在某个仓库的 worktrees 中工作，该仓库也会被提供。`Documents/Codex` 下的 Codex scratch 目录以及 `Downloads` 下的任何内容都不会被提供。

庞大或损坏的历史记录可能达到扫描上限。T3 Code 会保留已找到的项目，并在项目或对话可能缺失时给出警告。

导入的项目包含最近 30 天内活跃的 Claude、Codex 和 Pi 对话。你可以在 T3 Code 中继续这些对话。Pi 默认关闭：打开 **Add more agents** 并选择 Pi 旁边的 **Turn on**，页面也会查找它的会话。Pi 会话从每个启用的 Pi provider 的会话目录读取，该目录遵循其环境中的 `PI_CODING_AGENT_SESSION_DIR` 和 `PI_CODING_AGENT_DIR`。Pi 对话会导入其活动分支，即 Pi 重新打开的那个分支。

对话导入是尽力而为。T3 Code 保留第一条用户 prompt 以及最新的剩余可见用户和 assistant 消息，总共 200 条。它会省略工具活动和附件。对于 Codex，只有当规范的用户事件和有效的共享 turn ID 标识同一个用户 turn 时，才会省略生成的设置上下文。含义模糊的旧版或仅响应上下文会保留在导入的对话中，以免 T3 Code 移除用户文本。对于 Claude，slash commands 和 `!` shell commands 会按你输入的样子显示；它们的输出、后台任务通知和中断标记会被省略，而只运行了 `/clear` 等命令且没有回复的对话会被跳过。它一次读取一个对话，并跳过大于 4 GiB 的文件。如果保留的消息文本和元数据需要超过 32 MiB 的内存，它也会跳过该对话。工具输出不计入该限制。它会跳过超过 100,000 条记录的对话，因此再次打开页面不会导入它。它会忽略损坏的记录以及没有消息的对话，例如在编辑器中打开但从未使用的会话。它会跳过无法读取或无法解析的对话。

每次导入尝试最多读取 100 个对话和每个项目 4 GiB。没有消息的对话计入 4 GiB 但不计入 100。要继续处理大批量的剩余内容，请再次打开欢迎页并在 **Review all** 中选择该项目。已完成的对话不会再次导入。你可以不等剩余历史记录而直接开始。

你可以在不导入的情况下开始。导入运行期间，T3 Code 会停留在欢迎页。如果你退出，请从 **Settings → About** 再次打开欢迎页；你已开始处理的项目会保持勾选。
