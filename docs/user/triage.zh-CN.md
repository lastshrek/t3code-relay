<a id="triage-an-issue"></a>

# 诊断问题

Triage 让你自己的编码 agent 调查 T3 Code 的问题。agent 会读取机器的日志和状态、查看该版本的 T3 Code 源码、查找已知问题，并帮助你撰写一份高质量的 GitHub issue。在应用修复或发布任何内容之前，它都会先询问你。

<a id="in-the-app"></a>

## 在应用中

打开命令面板，选择 **Triage an issue**。会打开一个不带项目的新 Thread，消息中带有 triage playbook 的链接。选择任意 Provider，在链接后描述出了什么问题，然后发送。你撰写期间，T3 Code 会获取 server 版本对应的源码。

Triage 在你打开的 Thread 或草稿所在的机器上运行。如果没有打开任何内容，它会使用你的主机器（若该机器支持 triage），否则使用第一个支持 triage 的已连接机器。新 Thread 会显示机器名称；在移动端，命令面板的选项会在你开始前显示机器名称。如果你在发送前更换了机器，triage 也会转到该机器。agent 在该 T3 Code server 内运行，因此它会给出需要你重启的步骤，而不会自行重启。

<a id="in-a-terminal"></a>

## 在终端中

如果应用无法启动，或 triage 在应用中不起作用，请运行：

```sh
npx t3 triage
```

它会在终端中启动 Claude Code、Codex 或 Antigravity，并使用相同的指令。如果安装了多个，它会询问使用哪个。你也可以显式选择：

```sh
npx t3 triage --agent antigravity
npx t3 triage --agent codex
```

Antigravity 需要你的 `PATH` 中有 Google 独立的 `agy` CLI，并单独登录。通过 T3 Code 安装的 ACP runtime 不包含这个终端 CLI。请按照 [Google 的 CLI 设置指南](https://antigravity.google/docs/cli-getting-started)安装。传入 `--model <model-id>` 可选择模型，省略则使用 CLI 的默认值。
