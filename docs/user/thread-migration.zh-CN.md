<a id="threads-from-older-t3-code-versions"></a>

# 来自旧版 T3 Code 的 Thread

首次启动 V2 时，T3 Code 会把 V1 数据库 `state.sqlite` 复制到同一数据目录中的 `statev2.sqlite`，并对副本执行迁移。你的 Thread 会自动出现，并根据需要导入完整转录。你无需运行任何导入命令。

V1 继续使用其原始数据库，V2 使用副本。数据库导入可以在 V1 打开时进行。再次打开 V2 会恢复你的 V2 历史。复制只发生一次：之后任一版本中的对话和更改都不会同步到另一版本。设置、附件和工作区文件仍然共享。

V2 桌面应用使用单独的浏览器 profile，因此浏览器 cookie 和缓存不会从 V1 带过来。你可能需要在应用内打开的网站上重新登录。首次启动时，V2 桌面应用会从 V1 复制暂存的 Prompt、未发送的草稿、布局和主题。之后你在 V2 中所做的任何更改都会留在 V2。

迁移后的 Thread 会保留其标题、项目、Provider 和模型选择、权限和交互模式、分支或 Worktree、归档状态、结算状态、稍后提醒和置顶状态，以及关联的 Pull Request。T3 Code 还会带过来用户和助手消息、它们的时间戳以及受支持的附件。服务端导入转录时，大型历史可能会分阶段显示。

迁移不会重建旧 Provider 的实时会话。它也不会把旧的 run 记录、checkpoint 和 diff、工具活动、批准历史或提议的计划历史转换为新格式。即使对话文本存在，这些项目也可能在迁移后的时间线中缺失。

<a id="continuing-a-migrated-thread"></a>

## 继续已迁移的 Thread

第一条新消息会开启全新的 Provider 会话。T3 Code 使用与切换 Provider 相同的[交接预算](./portable-handoffs.zh-CN.md)选择完整的用户和助手消息。被省略的文本仍保留在 Thread 中，agent 可以取回。迁移会保留其单独的 32,000 字符恢复摘录；该摘录和交接都不能替代完整的导入转录。

在继续一个较长或重要的 Thread 之前，请阅读最近的转录，并在下一条消息中包含 agent 仍需要的旧要求。如果旧对话含有相互冲突的指令，也可以开启新 Thread 并粘贴一份简短的交接。

<a id="keeping-a-recovery-copy"></a>

## 保留恢复副本

T3 Code 目前没有整 Thread 导出命令。在重大服务端更新之前，请停止服务端并把它的 `userdata` 目录复制到安全位置。默认是 `~/.t3/userdata`；用 `--base-dir <path>` 启动的服务端使用 `<path>/userdata`。

如果应用中缺少某条已迁移的转录，请保持该副本不变。你可以在不针对该副本启动服务端的情况下检查旧转录：

```sh
sqlite3 -readonly /path/to/recovery-copy/state.sqlite
```

在 SQLite 提示符下，列出最近的旧版 Thread：

```sql
.headers on
.mode tabs
SELECT thread_id, title, updated_at
FROM projection_threads
ORDER BY updated_at DESC;
```

然后打印一条转录，把 `<thread-id>` 替换为第一次查询得到的值：

```sql
SELECT role, text, created_at
FROM projection_thread_messages
WHERE thread_id = '<thread-id>'
  AND role IN ('user', 'assistant')
ORDER BY created_at, message_id;
```

只打开复制的数据库。不要编辑它，也不要让更新或更旧的服务端指向你的恢复副本。如果受影响的环境是远程的，请在运行该环境的机器上制作并检查副本。
