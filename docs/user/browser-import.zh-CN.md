<a id="import-browser-sessions"></a>

# 导入浏览器会话

桌面应用可以从另一个浏览器导入 cookie，以便你在预览浏览器中复用其已登录的会话。

打开 **Settings → Browser → Browser profiles → Add profile**，然后在 **Import from** 下选择浏览器。导入前请关闭来源浏览器，如果出现操作系统密钥环解锁提示，请允许。

这是一次性复制。之后两个浏览器的登录变化互不影响，某些网站可能仍要求你重新登录。

在 macOS 上，Safari 导入需要完全磁盘访问权限。选择 **Allow**，将 T3 Code 拖入系统设置的权限列表，并开启访问。检测到访问权限后，**Continue** 才会可用。macOS 可能要求你退出并重新打开 T3 Code 后授权才生效；之后请重新打开导入向导。导入完成后可以撤销完全磁盘访问权限。

在 Windows 上，导入支持使用标准配置文件加密的 Firefox、Zen 和 Helium profile。其他基于 Chromium 的浏览器使用应用绑定加密，无法导入。所有平台都会跳过分区 cookie。
