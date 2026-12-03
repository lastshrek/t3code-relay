<a id="activity-log"></a>

# 活动日志

在 Web 和桌面端，连续的工具调用会显示为一个可展开的摘要。展开后可查看命令、工具输入、状态和退出码。展开某个工具调用可查看其输出。正在运行的命令输出会实时更新，较长的输出只显示最近部分。对文件更改可使用 **Open diff** 查看其内容。

T3 Orchestrator 的摘要会描述已采取的操作，例如 **Ran 2 commands and sent messages to 3 threads**。向相同目标重复发送消息会同时显示两个计数：**Sent 5 messages to 2 threads**。Thread 创建数统计工具返回的 Thread 数，包括批量创建。

活动种类较多的分组最多显示两个具体的操作类别，以及其余操作的计数。命令、文件更改和编排操作优先于读取和状态检查。展开分组可查看完整列表。

失败的调用不会计为成功的消息或创建。等待某个 Thread 并不表示它已完成，中断或取消请求也不表示该 Thread 已停止。当工具详情不可用时，摘要会使用更宽泛的描述，而不是猜测影响了多少个 Thread。

<a id="hide-tool-calls"></a>

## 隐藏工具调用

**Settings → Chat**（Web 和桌面端）或 **Settings → Appearance**（移动端）中的 **Tool calls in chat** 会在对话中隐藏命令、文件编辑、搜索和 MCP 工具调用。**Hide successful** 会在调用运行时显示它，失败时保留它。**Hide all** 会隐藏所有调用，并在 agent 工作时显示 **Thinking**。**Zen** 还会隐藏 agent 的中间消息，因此每个 Turn 只显示你的消息和 agent 的最后一条回复（在 Turn 结束时出现）。如果你在 agent 回答时进行了引导，它在读到你的引导之前已完成的回答也会保留。在 Web 和桌面端，Find 打开期间会显示中间消息。审批、问题和错误始终显示。该设置仅适用于当前浏览器或设备。

<a id="screen-reader-announcements"></a>

## 屏幕阅读器播报

在 Web 和桌面端，屏幕阅读器会播报当前打开的 Thread 正在进行的 Turn。**Settings → Chat** 中的 **Screen reader announcements** 控制播报程度。**Status only** 只播报 Turn 开始、需要你审批或输入，以及结束。**Status and messages** 还会在 agent 写出的每条消息完成后播报它，并继续处理后续工作。很长的消息会被截断。结束 Turn 的回复不会被播报，这样你听到 **Done** 后可以自己阅读它。**Everything** 还会加上 agent 当前正在执行的步骤，例如它正在运行的命令。步骤之间有间隔，因此较快的步骤可能被更新的步骤跳过。agent 的推理文本从不被播报。该设置遵循 agent 的真实活动，不受 **Tool calls in chat** 隐藏内容的影响，且仅适用于当前浏览器或设备。

要在切换到 T3 Code 时听到当前打开的 Thread 及其正在做什么，请在同一区域开启 **Screen reader window title**。此后窗口标题会以 Thread 的状态（**Working**、**Needs approval** 或 **Needs your input**）及其名称开头，然后是项目名，这样屏幕阅读器会先读它们。Turn 结束时只移除状态。任何能看到你的任务栏、窗口切换器或共享屏幕的人也会看到这些内容，而按窗口标题分组的时间跟踪工具会把每种状态分别计数。
