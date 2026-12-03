<a id="visual-replies"></a>

# 可视化回复

agent 可以用页面而非纯文本来回答：图表、表格、示意图、图片拼贴或原型图。只需提出要求（"show this as a chart"、"make a collage of these screenshots"），agent 就会构建一个自包含的 HTML 页面，显示在 Thread 中其文字回复的上方。Web、桌面和移动端的所有 Provider 都支持此功能。

页面使用你当前的主题（包括自定义主题），并随你切换浅色/深色模式而变化。脚本在页面内运行，但与 T3 Code 和你的会话相互隔离。你点击页面中的链接会在浏览器中打开。使用展开按钮可全屏打开页面。在 Web 和桌面端，可用缩放控件查看更多细节。

agent 可以通过文件路径将本地图片放入页面。页面发布时 T3 Code 会嵌入这些图片，因此即使原文件移动或删除，页面仍可正常使用。删除 Thread 会同时删除其页面。

发布前，agent 会用一个由 T3 Code 自带的小型无头浏览器截图检查自己的作品；它绝不会使用你安装的浏览器。某台机器上的首次预览会下载一次该浏览器（约 120 MB）到 T3 Code 的数据目录，因此首次预览可能需要一分钟。远程环境上的浏览器标签页使用同一个浏览器，所以谁先用到就由谁下载。某些 Linux 主机需要先完成[设置](remote-access.zh-CN.md#browser-host-setup)才能启动它。即使没有它，页面也能发布。

预览可以加载公共资源（如 CDN 脚本），但不能访问你本地网络中的任何内容。运行环境的机器会解析每个名称，预览会阻止解析到私有或保留地址的名称。处于 fake-IP DNS 模式的 Clash 或 Mihomo 可能返回这类地址，因此外部资源在那里可能加载失败。预览的控制台消息可以排查受影响的主机名。可将资源内联、把其主机加入 `fake-ip-filter`，或将该机器的代理 DNS 切换为 `redir-host`。

<a id="mcp-apps"></a>

## MCP apps

某些 MCP server 会按照 [MCP Apps](https://github.com/modelcontextprotocol/ext-apps) 标准随工具结果返回交互式 app。当 agent 调用其中某个工具时，该 app 会显示在 Thread 中工具调用的下方，Web、桌面和移动端均支持。工具调用保留其输入和结果，因此即使 app 没有显示任何内容，你仍可阅读它们。目前 Codex 和 Claude 支持此功能，适用于你为它们配置的任意 MCP server。Claude 需要 Claude Code 2.1.301 或更高版本；旧版本和其他 Provider 会将这些调用显示为普通工具调用。

app 会跟随你的主题。app 可以调用其自身 server 上的工具并向 Thread 发帖；除非 server 将该工具标记为只读，否则 T3 Code 会先询问，且每次发帖前都会询问。在移动端，app 打开链接前也会询问，T3 Code 还会在保存 app 提供的文件前询问。agent 停止后 app 仍可查看，但要使用它需要创建它的 Thread 的 agent 正在运行，因此如果 app 提示不可用，请先在该 Thread 中发送一条消息。app 若离开自身页面，就会被停止。app 仅在 T3 Code server 为最新版本的环境中运行：在旧版 server 上，Thread 会显示一行提示你原地更新的文字，而不是 app。

点击或触摸 app 后，它可以立即全屏打开。在 Web 和桌面端，在 T3 Code 其他位置点击或按键后五秒内对 app 的点击不算数，因此请在此之后再点一次。使用其右上角的按钮，或在 app 外按 Escape，即可将它返回 Thread。其他需要你处理的事情（例如审批）也会将它返回 Thread。在移动端，全屏会在独立页面中重新打开 app，因此 app 未自行保存的内容会从头开始。app 还可以让 agent 了解你在其中的操作（例如你选择的筛选条件）；T3 Code 会将每个 app 的最新说明随你的下一条消息一起发送。
