<a id="projects-with-several-repositories"></a>

# 包含多个仓库的项目

一个项目可以覆盖多个仓库，因此一个 Thread 可以读取和修改所有这些仓库。这适用于三种常见情形：

- 一个普通文件夹，其中放有多个仓库，例如 `shop/api` 和 `shop/web`。
- 一个仓库与机器上任意位置、它所依赖的其他仓库协同工作。
- 一个带有子模块的仓库。

项目文件夹本身不必是 Git 仓库。

<a id="which-repositories-a-project-covers"></a>

## 项目覆盖哪些仓库

没有需要维护的清单。项目覆盖其文件夹内的每个仓库：T3 Code 向下查看一层，并对本身不是仓库的文件夹（例如 `src` 或 `packages`）再深入一层。它每次都会读取磁盘，因此你在其中克隆的仓库会立即成为项目的一部分，删除的仓库也会立即从项目中消失。其他仓库的 Worktree 不计入其中。

**设置 → 项目 → 仓库** 会显示项目在每台机器上覆盖的仓库。

<a id="folders-outside-the-project"></a>

### 项目文件夹之外的文件夹

机器上其他位置的仓库必须添加进来，因为添加它会让 Agent 在之前无法触及的地方工作。

- 在 Web 和桌面端，使用 **仓库** 下的 **添加文件夹**。
- 如果项目文件夹中有 `.code-workspace` 文件，其中列出的项目外文件夹会带有 **添加** 按钮，移动端同样如此。
- 在脚本中，`t3 project add <path> --track <folder>` 可以添加。

**移除** 会把添加的文件夹从项目中移除，但绝不会删除文件。添加的文件夹是某台机器上的路径，因此同一个项目在另一台机器上有自己的一套。一个项目最多可覆盖 128 个文件夹。

<a id="leave-a-repository-out"></a>

### 排除某个仓库

要让项目文件夹内的某个仓库不纳入项目，请在项目文件夹的 `t3.json` 中按相对于该文件夹的路径写出它的名称：

```json
{
  "ignoreRepositories": ["vendor/big"]
}
```

这样它就不会被单独审阅，也不会获得 Worktree。由于该文件会签入，这个选择适用于所有机器。

<a id="submodules"></a>

### 子模块

创建 Worktree 时会检出子模块。如果失败，子模块会保持未初始化状态，并且 Thread 不会列出它，直到你在该 Thread 的文件夹中运行 `git submodule update --init`。修改子模块的 Thread 会将它作为独立仓库显示，带有自己的 diff 和 Git 操作；而包含它的仓库则显示变更后的 pin。子模块永远不会获得自己的 Worktree，因为检出位置由其父仓库决定。

<a id="review-changes"></a>

## 审阅变更

每个 turn 都会列出它修改的文件，按仓库分组，其 diff 涵盖所有仓库。参见 [审阅 turn 变更](source-control.zh-CN.md#review-turn-changes)。

在 Web 和桌面端，Diff 面板的 **Uncommitted**、**Changes** 和 **Commits** 来源一次只读取一个仓库。从来源选择器旁边的仓库选择器中选择它。选择器会列出 Thread 可触及的所有仓库，包括尚未被任何 turn 触及的仓库，因此你手动做的修改也会显示出来。

<a id="commit-push-and-open-pull-requests"></a>

## commit、push 和创建 pull request

Git 操作一次只在一个仓库中运行。

- **Web 和桌面端：** Thread 详情面板会列出该 Thread 修改过的仓库，按最近修改优先排序，每个仓库都带有其 branch 和未提交的变更。展开其中一个即可在该仓库中 commit、push 或创建 pull request。**其他仓库...** 可添加项目的任意其他仓库。
- **移动端：** 在 Thread 中打开 **Git 控件**。该面板在 **仓库** 下列出各仓库；点按其中一个即可使用它自己的 commit、push 和 pull request 操作。

在某个仓库中创建的 pull request 会链接到该仓库下的 Thread，而不是项目下的。

<a id="worktree-threads"></a>

## Worktree Thread

**新建 Worktree** 同样适用于这些项目。Thread 会获得一个自己的文件夹，其布局与项目相同，你选择的每个仓库都会在其中获得一个 Worktree，全部位于该 Thread 的 branch 上。

在发送消息前，使用工作区选择器旁边的仓库控件选择仓库。当项目覆盖 8 个或更少的仓库时，会包含所有仓库；超过 8 个时，在你选择之前不会包含任何仓库。尚无 commit 的仓库会被排除，因为它没有可从中创建 branch 的基线。在 Web 和桌面端，你在该浏览器中为项目所做的上次选择会被记住。要将另一个仓库加入正在运行的 Thread，请在 Thread 详情面板的 **其他仓库** 或移动端 Git 面板中选择它。

每个仓库都从 Thread 的基础 branch 开始（前提是该仓库有同名 branch），否则从它自己的默认 branch 开始。普通文件夹没有 branch 选择器，因此在 Web 和桌面端，你需要在仓库控件底部指定基础 branch。

在普通文件夹中，仓库之外的文件是指向原文件的共享链接，而不是副本。修改其中一个会影响所有 Thread。

<a id="lay-the-folder-out-yourself"></a>

### 自行布局文件夹

如果默认布局不适合你的项目，例如因为构建产物必须按 Thread 隔离、需要生成工作区元数据，或需要准备子模块，项目可以用自己的命令创建文件夹。将以下内容添加到项目文件夹的 `t3.json`：

```json
{
  "worktreeLayout": {
    "create": "./scripts/new-workspace.sh",
    "remove": "./scripts/remove-workspace.sh"
  }
}
```

`create` 在项目文件夹中运行，并且必须把该 Thread 的项目文件夹副本留在原处。它接收以下环境变量：

| 变量                       | 值                                              |
| -------------------------- | ----------------------------------------------- |
| `T3_PROJECT_ROOT`          | 项目文件夹。                                    |
| `T3_WORKTREE_ROOT`         | 要为该 Thread 填充的空文件夹。                  |
| `T3_WORKTREE_PROJECT_PATH` | 项目文件夹在其中放置的位置。                    |
| `T3_WORKTREE_BRANCH`       | Thread 的 branch 名称。                         |
| `T3_WORKTREE_BASE`         | 基础 branch；当 Thread 没有基础 branch 时为空。 |
| `T3_WORKTREE_REPOSITORIES` | 为该 Thread 选择的仓库，每行一个路径。          |

命令检出的每个项目仓库，只要位于相同的相对位置，就会成为该 Thread 的检出。`remove` 是可选的，会在 T3 Code 清理剩余内容之前运行。

这些命令可以依赖什么，以及必须做什么：

- **检出是该 Thread branch 上的 linked worktree。** 每个检出都要用其所属仓库中的 `git worktree add` 在 `T3_WORKTREE_BRANCH` 上创建。T3 Code 之后会通过 Git 删除、恢复和重命名这些检出，因此它会拒绝 clone 或其他 branch 上的检出，否则 Thread 不会启动。
- **`create` 可能运行多次。** 当 Thread 的文件夹丢失时会再次运行，届时 branch 已经存在。如果 branch 已存在就检出它，否则创建它。
- **`remove` 可能在部分内容已丢失的文件夹上运行**，例如 `create` 失败或之前清理过之后。存储清理绝不会删除只存在于该 Thread 文件夹中的文件，因此 `remove` 应删除 `create` 生成的内容。
- **`create` 失败会回滚**，它已创建的检出会被移除。
- **每个项目一次只运行一个命令**，因此命令可以更新项目文件夹中的共享文件，而无需自己的锁。
- **每个命令有十分钟时间。**
- **这些命令只为可以在主机上运行请求的请求运行。** 未配对 `orchestration:operate` 和 `terminal:operate` 的客户端，以及通过低于 Full access 配对的[链接环境](remote-access.zh-CN.md#link-another-environment)启动的 Thread，在声明了布局的项目中不会获得 Worktree，其清理也不会调用 `remove`。

<a id="approve-the-commands"></a>

#### 批准命令

T3 Code 只会在你批准后运行 `create` 和 `remove`。当你首次从 Web 或桌面应用在该项目中启动 Worktree Thread 时，它会完整显示这两个命令并询问。**批准并继续** 会记录批准并启动 Thread；**取消** 会让你的草稿保持原样。你也可以在项目设置的 **Worktree 布局** 下审阅、批准和撤销每个命令。批准需要能够使用终端的客户端（`terminal:operate`）。

批准记录在环境上，而不是仓库中，并且只覆盖某个项目的一条命令的确切文本。当 `t3.json` 中的文本发生变化（例如 pull 之后），该命令会停止运行，直到你批准新的文本。批准只覆盖命令文本：当命令运行一个脚本文件时，之后对该文件的修改不会再次询问。

在命令未获批准期间：

- **任何需要 `create` 的操作都不会获得 Worktree。** 从移动应用、定时任务或 Agent 启动的 Worktree Thread 会失败并显示相应消息。在 Web 或桌面应用中批准该命令，然后重新启动。
- **丢失的 Thread 文件夹会恢复为普通检出**，不使用项目的 `create`。
- **移除 Thread 的 Worktree 会跳过 `remove`**，直接移除检出。

Agent 永远不会批准命令，而且批准也不足以让命令在低于 Full access 下运行。当 Agent 将 Thread 切换到 Worktree 或启动 Worktree Thread 时，只有在命令即将运行时发起请求的 Thread 处于 Full access，命令才会运行。低于该权限，或管理员的[策略](managed-policy.zh-CN.md)不允许 Full access 时，声明了布局的项目不会从 Agent 获得 Worktree。在任何项目中，设置为 **创建 Worktree 时自动运行** 的操作，对于 Agent 在低于 Full access 下请求的 Worktree 都不会运行。自行启动 Worktree Thread，或将 Thread 切换到 Full access。

管理员可以通过 [`worktreeLayoutCommands`](managed-policy.zh-CN.md#other-capabilities) 对某台机器关闭这些命令。

没有其他仓库的项目也可以声明布局。下面的示例为每个 Thread 提供一个 Worktree，并检出其子模块。命令在 `sh` 中运行，在 Windows 上则在 `cmd.exe` 中运行，因此请根据项目所在机器的 shell 编写；本例适用于 `sh`：

```json
{
  "worktreeLayout": {
    "create": "(git worktree add \"$T3_WORKTREE_PROJECT_PATH\" \"$T3_WORKTREE_BRANCH\" 2>/dev/null || git worktree add -b \"$T3_WORKTREE_BRANCH\" \"$T3_WORKTREE_PROJECT_PATH\" ${T3_WORKTREE_BASE:-HEAD}) && git -C \"$T3_WORKTREE_PROJECT_PATH\" submodule update --init"
  }
}
```

<a id="rewind"></a>

## 回退

回退 Thread 会恢复其项目文件夹和它工作所在的每个仓库。有两种情况不会恢复：

- **普通项目文件夹。** 只有仓库有快照，因此位于所有仓库之外的文件会保持当前内容。
- **没有更早快照的仓库。** 如果在你要丢弃的 turn 之前没有为该仓库记录任何内容，它会保留这些 turn 的修改。回退仍会完成，并列出它未处理的仓库，因此之后请检查它们的未提交变更。

<a id="limits"></a>

## 限制

- 一个 Git 操作只在一个仓库中运行。没有跨多个仓库的 commit 或 push。
- 只读取项目文件夹的 `t3.json`。其任一仓库中的设置脚本和操作不会被采纳。
- Diff 面板的仓库选择器和普通文件夹的基础 branch 字段仅在 Web 和桌面端提供。
