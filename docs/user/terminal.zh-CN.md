<a id="terminal"></a>

# 终端

<a id="choose-a-shell"></a>

## 选择 shell

在启动 T3 Code 服务端的环境中设置 `T3CODE_TERMINAL_SHELL`，以选择新终端使用的可执行文件。使用可执行文件名或完整路径，不带引号或命令行参数。未设置或为空时保持平台默认值。如果可执行文件无法启动，T3 Code 会尝试其常用的后备 shell。

在 Windows 上，要使用标准 Git for Windows 安装中的 Git Bash，请在 PowerShell 中运行：

```powershell
[Environment]::SetEnvironmentVariable('T3CODE_TERMINAL_SHELL', 'C:\Program Files\Git\bin\bash.exe', 'User')
```

完全退出 T3 Code，然后从开始菜单重新打开并创建新终端。如果应用仍继承旧环境，请注销 Windows 并重新登录。Git Bash 以交互式登录 shell 启动。请使用 `bin\bash.exe`，而不是 `git-bash.exe`，后者会启动一个单独的终端窗口。

要恢复默认值，用同样的命令并把第二个参数设为 `$null` 来删除该变量，然后重启 T3 Code。

此设置属于托管服务端的机器，包括你从其他设备连接时。它不会改变 Provider 运行的命令，也不会改变自动项目设置和结算脚本使用的 shell。

<a id="terminal-history"></a>

## 终端历史

每个终端在其环境服务端上最多保留 5,000 行和 8 MiB 的回滚内容。达到任一上限时，T3 Code 会删除最旧的输出。长行可能会从开头被截断。新的终端输出不会被截断。

这些限制在你重连以及 T3 Code 恢复已保存的终端历史时同样适用。客户端显示的回滚内容可能少于服务端保留的内容。

在 web 和桌面上，使用 Shift+PageUp 和 Shift+PageDown 查看回滚内容而不离开终端输入。Ctrl+Shift+Home 和 Ctrl+Shift+End 跳到开头和最新输出；在 macOS 上用 Cmd 代替 Ctrl。全屏终端程序会保留这些导航键。

要复制全部保留的输出，请在终端的上下文菜单中选择 Select all，然后复制。macOS 上的 Cmd+A 和其他平台上的 Ctrl+Shift+A 会选择同样的内容。在 Windows 和 Linux 上，Ctrl+A 仍然是移到 shell 输入的开头。上下文菜单中的 Jump to latest 会回到当前输出。

当终端获得焦点时，在 macOS 上用 `Cmd+Shift+]` 切换到下一个终端，用 `Cmd+Shift+[` 切换到上一个终端。在 Windows 和 Linux 上，使用 `Ctrl+Alt+]` 和 `Ctrl+Alt+[`。循环会遍历焦点所在抽屉或右侧面板中的标签页和分屏。可以在 Settings > Keybindings 中重新绑定这些快捷键。

在 iPhone 和 iPad 上，长按终端可粘贴或选择 Select Text。Select Text 显示可见输出，你可以在其中复制文本或点击链接。

<a id="fish"></a>

## fish

T3 Code 使用 `no-query-term` 启动 fish，避免启动时等待终端回复。这会禁用依赖这些回复的可选 fish 功能。T3 Code 导出的 `fish_features` 也会隐藏你用 `set -U fish_features` 设置的任何 universal 标志。

要保留这些标志或用 `query-term` 启用查询，请在启动 T3 Code 的环境中把它们包含进 `fish_features`。从该 shell 启动 T3 Code 时，shell 导出会生效；它不会配置从 Dock 或 Finder 启动的桌面应用。启用查询可能恢复启动等待。
