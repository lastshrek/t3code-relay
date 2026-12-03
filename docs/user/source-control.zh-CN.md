<a id="source-control"></a>

# 源代码管理

T3 Code 与 GitHub、GitLab、Forgejo、Gitea、Bitbucket、Azure DevOps、GitCafe 和 Cursor Origin 集成，可克隆和发布仓库、创建 pull request 以及审查更改。

<a id="review-turn-changes"></a>

## 审查轮次更改

一个轮次更改的文件和 diff 只显示该轮次自己的工作。当轮次执行 pull、merge 或 rebase 时，Git 带入的文件会被排除。如果轮次编辑、提交了某个文件或修复了其中的冲突，该文件仍会保留在列表中。使用分支比较可查看相对于基准分支的全部更改。恢复仍会返回完整保存的工作区。

在一个[包含多个仓库的项目](multi-repo-projects.zh-CN.md)中，Diff 窗格会显示该轮次更改过的每个仓库。使用来源选择器旁的仓库选择器可将 diff 限定到其中一个。diff 中的路径从 Thread 的文件夹开始，因此两个仓库中同名文件仍会区分开。即使项目文件夹本身不是 Git 仓库，这同样有效；分支比较和未提交的更改一次只读取一个仓库，从同一选择器中选择。

Thread 详情面板会列出该 Thread 更改过的每个仓库，按最近顺序排列，并显示其分支和未提交的更改。展开某个仓库可在该仓库中提交、推送或创建 pull request；在此处创建的 pull request，或轮次结束时其分支上已存在的 pull request，会链接到该 Thread。**Other repositories...** 会将项目的其他任意仓库添加到列表中，直到你重新加载。在包含多个仓库的项目中，worktree Thread 会将该仓库的一个 worktree 添加到 Thread 中；请参阅 [Worktree Thread](multi-repo-projects.zh-CN.md#worktree-threads)。单个仓库的 worktree Thread 不提供此选项。

在 web 和桌面端，打开 Diff 窗格的来源选择器并选择 **Commits**，可逐条审查本地提交。列表显示分支比较中最新的 100 条提交。merge commit 会显示其相对于第一个父提交的更改。

当 Thread 的仓库在本地某个分支上拥有该提交时，来自受支持代码托管平台的提交链接会在 Diff 窗格中打开。否则，pull request 的提交链接会打开该 pull request。其他提交链接遵循你的 **Open links in** 设置；在 web 上，如果该设置会打开新标签页，T3 Code 会先显示一个 **Open link** 按钮。Command/Ctrl+Click 始终会在浏览器中打开链接。提交链接遵循 **Settings → Diffs** 中的 **Open pull requests in T3 Code** 设置。

<a id="connect-an-account"></a>

## 连接账号

在运行 T3 Code 服务器的机器上安装 Git 并配置身份验证。对于远程环境，请在远程机器上执行此操作。登录后，打开 **Settings → Source control & issues** 并选择 **Rescan**。

<a id="github"></a>

### GitHub

T3 Code 直接与 GitHub 的 API 通信，只需要一个 token。以下任意方式均可，按优先级顺序列出：

1. 保存在 **Settings → Source control & issues → GitHub** 中的 token。它保存在服务器的密钥存储中，无需 GitHub CLI 即可工作。
2. 服务器环境中的 `GH_TOKEN`（对于 GitHub Enterprise Server，使用 `GH_HOST` 配合 `GH_ENTERPRISE_TOKEN`）。
3. [GitHub CLI](https://cli.github.com/) 2.81.0 或更高版本，通过 `gh auth login` 登录。

如果 `gh` 登录了多个账号或主机，可在同一位置展开 **GitHub**，选择每个主机使用的账号，或关闭某个主机。保存的 token 或 `GH_TOKEN` 优先于该选择；无论哪种方式，已关闭的主机都保持关闭。

对于 GitHub Enterprise，使用 `gh auth login --hostname YOUR_HOST` 登录。一旦 T3 Code 拥有某个主机的凭据，就会将自定义服务器名称视为 GitHub。

<a id="forgejo-and-gitea"></a>

### Forgejo 和 Gitea

在 T3 Code 服务器上安装 [Forgejo CLI (`fj`)](https://codeberg.org/forgejo-contrib/forgejo-cli) 或 [Gitea CLI (`tea`)](https://gitea.com/gitea/tea) 0.16 或更高版本。使用 `fj --host https://your-server auth add-token` 或 `tea login add` 登录。对你使用的每个服务器重复此操作，包括 Codeberg。

T3 Code 优先使用匹配的 `fj` 登录；当 `fj` 不可用或没有该服务器的登录时，回退到 `tea`。选定账号后，失败的操作仍留在该账号上。设置中会显示检测到的 CLI。Forgejo 和 Gitea 共用一个集成入口。托管在 URL 子路径下的服务器（如 `https://example.com/forgejo`）需使用 `tea`，因为 fj 在检查其账号时不会保留子路径。

克隆或发布时，请使用完整的仓库 URL 来指定某个服务器。当只配置了一个 fj 服务器时，可使用 `owner/repo`；当 fj 不可用或未配置时，也可结合默认的 `tea` 登录使用。如果有多个 fj 服务器，请使用完整 URL。如果你在同一服务器上有多个 `tea` 账号，可使用 `tea login default <login-name>` 选择其中一个。Git 推送和克隆还需要该服务器的 Git 凭据或 SSH 密钥。

<a id="gitlab"></a>

### GitLab

安装 [GitLab CLI](https://gitlab.com/gitlab-org/cli)，然后登录：

```bash
glab auth login
```

<a id="bitbucket"></a>

### Bitbucket

打开 **Settings → Source control & issues**，展开 **Bitbucket**，输入以下之一：

- **Access token**：为某个仓库、项目或工作区创建的 token。它只能访问其创建时所针对的内容。
- **Atlassian account email** 和 **API token**：你账号的 Atlassian API token。它可以访问你能访问的所有仓库。请授予它对仓库和 pull request 的读写权限，以及用户读取权限（`read:user:bitbucket`）和工作区读取权限（`read:workspace:bitbucket`）。

字段在离开时保存，并立即生效。两者都保存时，access token 优先。凭据保存在环境的服务器上，因此请选择远程环境进行配置。保存的 token 无法再次查看；输入新 token 可替换它，或选择 **Remove** 清除 Bitbucket 的所有已保存内容。

如果没有保存凭据，T3 Code 会回退到服务器环境中的这些变量。更改后请重启服务器：

```bash
export T3CODE_BITBUCKET_ACCESS_TOKEN="your-access-token"
# or
export T3CODE_BITBUCKET_EMAIL="you@example.com"
export T3CODE_BITBUCKET_API_TOKEN="your-token"
```

对于后台服务，请将这些 `KEY=VALUE` 条目放入 T3 home 下的 [`service.env`](./background-service.zh-CN.md#configure-the-service-environment)，然后运行 `t3 service restart`。服务安装和更新会保留该文件。

<a id="azure-devops"></a>

### Azure DevOps

安装 [Azure CLI](https://learn.microsoft.com/en-us/cli/azure/)，添加 DevOps 扩展，然后登录：

```bash
az extension add --name azure-devops
az login
```

<a id="gitcafe"></a>

### GitCafe

安装 GitCafe CLI 并登录：

```bash
bun install -g @gitcafe/cli
cafe auth login --host https://git.cafe/api
```

或者，打开 **Settings → Source control & issues**，展开 **GitCafe**，输入 token。它会保存在服务器的密钥存储中，立即生效，并优先于 `CAFE_TOKEN` 和 `cafe` 登录使用。你也可以在服务器环境中设置 `CAFE_TOKEN` 并重启服务器。这两个 token 只会发送到 `git.cafe`；如果设置了 `CAFE_HOST`，`CAFE_TOKEN` 会遵循它。`staging.git.cafe` 上的仓库需要使用 `--host https://staging.git.cafe/api` 单独登录。

GitCafe 的 pull request 暂不支持行内批注。合并 stack 会通过 GitCafe 完成，更新分支会重新堆叠其上方的各个层。

<a id="tanstack-source"></a>

### TanStack Source

TanStack Source 处于私有测试阶段，因此只有当其环境开启相应标志时，服务器才会显示它：在 shell 配置文件中执行 `export T3CODE_FEATURE_FLAGS=tanstack_source`，然后重启 T3 Code。多个标志之间用逗号分隔。如果服务器自身环境中已设置该值（例如服务定义中），则会使用该值而非配置文件中的值。安装其 CLI 并登录：

```sh
curl -fsSL https://source.tanstack.com/install | sh
src auth login --web
```

或者，打开 **Settings → Source control & issues**，展开 **TanStack Source**，输入来自 `https://source.tanstack.com/settings/tokens` 的 token。保存的 token 优先于 `SRC_TOKEN`，后者又优先于 `src` 登录。如果有多个 `src` 登录，也可在此处选择账号。

pull request 会显示 TanStack Source CI 的运行记录及其日志，并在打开时实时更新。如果你要求，agent 可以在公开仓库上创建私有 pull request：其分支会进入该仓库的私有伴随仓库，而不会进入仓库本身。Issue 可以列出、创建、编辑、评论和关闭。暂不支持回应（reactions）以及从列表中选择审查者或负责人。

<a id="cursor-origin"></a>

### Cursor Origin

安装 [Origin CLI](https://cursor.com/docs/origin/cli) 并登录。登录还会为 `origin.cursor.com` 设置 Git 凭据：

```bash
curl -fsSL https://downloads.cursor.com/origin/install.sh | sh
origin auth login
```

如果克隆或推送时要求输入用户名，请运行 `origin auth setup-git` 让 Git 重新指向 CLI 的凭据。Origin 仓库使用 HTTPS 并以私有方式发布。从 GitHub 镜像的仓库将其 pull request 保留在 GitHub 上；请从 GitHub 远程端打开它们。

<a id="start-clone-or-publish-a-project"></a>

## 创建、克隆或发布项目

要从零开始，可在命令面板（`Cmd/Ctrl+K`）中选择 **New project**，或在任何客户端的 **Add Project** 下选择 **New project**，然后输入名称。T3 Code 会在 `~/.t3/projects`（T3 数据目录的 `projects` 文件夹）中创建一个 Git 仓库，包含 README、图标和首次提交，然后在其中打开一个新 Thread。在项目拥有 Thread 之前，新 Thread 会在其文件夹中工作，即使你的默认设置是新建 worktree。文件夹以项目命名，例如“Pinball Stats”对应 `pinball-stats`。开启 **Create private repository on GitHub** 可同时发布它。如果该机器上 Git 没有配置姓名或邮箱，项目创建时不会包含首次提交。

使用命令面板（`Cmd/Ctrl+K`）中的 **Add Project** 可克隆仓库。选择托管 provider 或粘贴 Git URL，然后选择保存位置。最初只列出 GitHub。若要在此处和 **Publish Repository** 中列出其他 provider，请在 **Settings → Source control & issues** 下开启其开关。从 GitHub、GitLab、GitCafe、Codeberg 或 Bitbucket 复制的分支或文件页面也可使用：T3 Code 会克隆该仓库的默认分支。在其他主机上，请粘贴仓库的克隆 URL。克隆在后台运行时，项目会立即打开：你可以编写第一条提示词，发送会等待文件就绪。浮层提示会跟踪进度并允许取消；如果克隆失败，可从浮层提示或 composer 上方的横幅重试。当主机拒绝该机器的 SSH 密钥时，T3 Code 会改用该主机的 Git 凭据通过 HTTPS 克隆，项目的远程地址也会使用 HTTPS URL。

若要像 [ghq](https://github.com/x-motemen/ghq) 那样组织克隆目录，请开启 **Settings → Threads**（移动端为 **Source control**）下的 **Clone into host folders**。克隆随后默认放在 **Add project starts in** 下的 `<host>/<owner>/<repo>` 中，因此可将其设为 `~/ghq` 以共享 ghq 的文件夹。克隆前你仍可更改目标位置。

对于没有远程端的本地 Git 仓库，**Publish Repository** 会创建一个托管仓库，将其添加为 `origin`，并推送你的提交。如果还没有提交，它会创建远程端；请先进行首次提交再推送。

<a id="create-a-pull-request"></a>

## 创建 pull request

使用 Thread 的 Git 操作可提交、推送和创建 pull request。T3 Code 可根据你的更改生成提交信息、审查标题和描述。描述还会参考 Thread 中的工作，包括其运行的检查。

即使你在推送时未设置上游，已存在的 fork PR 仍可能显示在分支旁边。如果因为多个远程端都持有该分支而导致其徽章缺失，请使用 `git branch --set-upstream-to=<remote>/<branch>` 将该分支的上游设置为目标远程端。

在 **Settings → Source control & issues → Commits & pull requests** 中选择提交信息以及 pull request 标题和描述的编写方式。**Repository conventions** 使用项目的说明和近期提交主题。**Custom instructions** 将你自己的说明应用于提交和 pull request。

<a id="review-and-merge"></a>

## 审查与合并

打开 **Pull requests** 可审查更改和评论、请求审查者、检出分支或合并。在主机允许的情况下，你可以编辑审查标题和描述以及自己的评论。在可以编辑描述的地方，你也可以在 Summary 标签页（移动端为 Overview 标签页）中勾选其中的复选框。GitLab 将其称为 merge request。

合并或审查针对你创建 pull request 时的那些提交。如果其间有人推送了新提交，web 和桌面应用会提供 **Load new commits**；在此之前，合并或审查会被拒绝，你的审查草稿会保留。从 Thread 的 pull request 行或列表合并时，落盘的是你确认时该行所对应的 head。

在 Pull Requests 页面使用 **Views → Save current view** 可保存筛选配置。例如，选择 **Reviewing**（移动端为 **Your review**）并将其保存为“PRs Requesting My Review”。选择已保存的视图可恢复其搜索、筛选、排序顺序以及服务器/项目范围。更改筛选后，可使用 **Update saved view** 保留更改，或另存一个视图。你也可以在同一菜单中重命名或删除视图。已保存的视图只会保留在创建它们的浏览器或应用中，不会跨设备同步。

指向 pull request 某部分的链接会打开相应部分：评论或审查会在活动中标记，更改行链接会在对应行打开文件，检查链接会打开检查，提交链接会打开该提交的更改。在 web 和桌面端，悬停评论或提交链接可预览它。

在移动端，**Pull requests** 会列出你已连接环境中的审查。打开审查可阅读其描述、活动、提交和更改的文件。行内批注在提交审查前会保持为草稿。**Work on PR** 会打开一个附带该审查的聊天；发送第一条消息时会从审查的分支准备一个 worktree。

之前加载的列表、审查详情、指南和 diff 页面在移动端即使没有连接也仍可阅读，包括应用重启后。环境重新连接时，已保存的内容会刷新；提交更改需要连接。

在 Settings → Source control & issues 中开启 **Remove agent credits when merging**，可从 GitHub 的 merge 和 squash 提交信息中移除可识别的 agent 共同作者和 generated-by 行。人类共同作者仍会保留署名。该设置默认关闭，项目可以覆盖它。它也适用于自动合并，但不适用于合并队列或原生 stack 合并。原始提交会保留其提交信息，因此合并和 rebase 仍可能在这些提交中保留 agent 署名。

在 web 和桌面端，在 GitHub pull request 列表中按住 **Shift** 可执行快速操作。要关闭多条，请按下 **Close**，在同一组中拖过多个行，然后松开。松开前按 **Escape** 可取消。关闭失败的项目仍留在列表中，方便重试。

GitHub、GitLab 和 Azure DevOps 支持在检查尚未完成时自动合并。GitHub 还支持批准等待中的 fork 工作流，以及为已合并的更改创建 revert pull request。

pull request 共享默认关闭。在 Settings → Environments → Pull request sharing（移动端为 Environments 下的 Pull request routing）中，为你信任的每个环境选择 **Read PRs** 或 **Read and act**，以共享其源代码管理访问权限。请在此客户端上同时启用原始环境和响应其请求的环境。**Read and act** 可能使用比原始环境凭据更广泛的权限；请仅对你掌控并信任的环境启用它。更改已保存的端点或移除环境会清除其权限。

随后，审查详情、关联的 PR 状态和允许的审查操作可以使用另一个已连接的环境，该环境需在同一主机上登录了同一账号。每个环境都需要在该主机上有一个项目。对于操作，优先使用已连接的本地环境，它还可以响应缓慢或失败的读取。浏览器和移动端客户端需要配对的环境才能使用其 GitHub 凭据。凭据会保留在各自的机器上。在 GitHub 服务中断期间，之前已验证的凭据在十分钟内仍可用于路由；新凭据必须先经过验证。结果不确定的操作绝不会自动在其他地方重试。列表、diff 以及从 Git 操作进行的检出或 PR 创建仍会使用项目所在的环境。

对于 Azure DevOps，请使用主机网站更改评论。Bitbucket 不支持重新打开已拒绝的 pull request。

<a id="review-guides"></a>

### 审查指南

审查指南处于测试阶段。在 Settings → Source control & issues 中开启 **Review guides**，可为该服务器上的 pull request 添加 **Guide** 标签页。在移动端，可使用 **Next** 和返回按钮在各站点之间移动；过时的指南会提供重写选项，并隐藏不再匹配当前更改的片段。

**Guide** 标签页可带你浏览 pull request，而无需逐行阅读：按阅读顺序浏览更改中的各个站点。每个站点都会指出值得阅读的代码行，标记为 **Look closely** 的站点包含只有维护者才能做出的判断。重命名和快照等机械性更改会归到最后，每个更改过的文件都会出现在浏览过程中的某处。审查中已解决的对话会被省略。对于 stack 中的 pull request，指南只覆盖该层，并可能指出较低层引入的内容或较高层使用的内容。

选择 **Write guide**，可让 Settings → Source control & issues 中的审查指南模型在临时检出中阅读更改；如果未设置，则使用源代码管理写作模型。检出中的内容不会被改动，大型 pull request 可能需要几分钟；你可以转到应用的其他位置。在 web 上，指南准备好时会通知你；在移动端，请返回指南查看进度。Claude 和 Codex 可以编写指南。Claude 会使用你的用户设置编写，但这些设置中的工具批准不适用：它只读取文件并运行 `git diff`、`git log` 和 `git show`，不做其他操作。指南会为该服务器的所有用户保留。若要重新编写（例如在推送后或更改模型或说明后），可从 pull request 的 **⋯** 菜单中选择 **Rewrite guide**。

在 web 上，阅读某个站点时，可在片段中选择代码行，为你的审查添加评论或向 agent 询问；评论会与来自 **Code** 标签页的评论一起等待，直到你提交审查。选择建议的问题或 **Ask about this stop**，可打开一个已知你所在站点的 Thread。在最后一个站点选择 **Finish review**，会带上你收集的全部内容打开审查。

agent 也可以编写指南：让它为一组 pull request 准备指南，它会为你启动。每份指南都通过检出该仓库的项目来阅读。

若要按你的偏好调整指南，可在 Settings → Source control & issues 中编写 **Review guide instructions**，例如优先显示什么或跳过什么；项目可以覆盖它们。它们只改变重点和顺序，不改变指南的布局或所覆盖的文件。

<a id="mark-files-as-viewed"></a>

### 将文件标记为已查看

在 **Code** 标签页中阅读完某个文件后勾选它，它就会折叠；工具栏会持续统计数量。勾选属于 pull request 而非某个提交，因此将标签页限定到单个提交时，勾选仍会保留。在你清除勾选后又有新推送的文件，会重新标记为 **Changed**。

在 GitHub 上，这些是 GitHub 自身的已查看标记，因此审查会在 T3 Code 和 github.com 之间双向同步。Forgejo、GitLab、Bitbucket、Azure DevOps 和 Cursor Origin 没有提供 T3 Code 可读取的记录，因此由你所连接的服务器来保存这些标记：它们会在连接到该服务器的各个应用之间跟随你，但主机自身的网站不会显示它们，计数会显示为 **viewed in T3 Code**。

在移动端，打开更改的文件并从其标题栏标记为已查看。已查看的文件会折叠，其标记遵循与 web 和桌面端相同的规则。

<a id="troubleshooting"></a>

## 故障排查

- **未通过身份验证：** 在服务器上运行 provider 的登录命令，然后重新扫描。对于 Bitbucket，请检查 Settings → Source control & issues 中保存的凭据，或确认正在运行的服务器已收到环境变量。
- **无法验证 GitHub 登录：** 将 GitHub CLI 更新到至少 2.81.0，或在 Settings → Source control & issues 中保存 token。
- **账号已连接但推送失败：** 检查 Git 远程端的凭据。SSH 和 HTTPS 远程端可能需要与托管 provider 的 API 访问分开配置。
- **审查无法加载：** 在排查连接、权限或速率限制问题时，可在主机网站上打开它。

<a id="linked-pull-requests"></a>

## 关联的 pull request

一个 Thread 可以关联多个 pull request，包括来自同一主机上另一个仓库的审查。可使用命令面板或 **Linked items** 面板中的 **Link pull request**，或右键点击对话中的 pull request 链接。通过 Git 操作创建 pull request 会自动关联它，agent 使用 `gh pr create` 或 `glab mr create` 创建时也是如此。agent 可使用 `link_pull_request` 工具关联其他 pull request。

agent 还可以通过 T3 Code 自身的工具读取、打开、更新、回复和合并 Thread 仓库中的 pull request，这些工具使用与 Pull requests 页面相同的登录状态。agent 只会合并它最后读取的提交：如果其间有人推送，合并会被拒绝。在 github.com 上，agent 也可以像下方的 **Merge stack** 一样，在一次合并中落盘一个 GitHub stack。

使用命令面板中的 **Link pull request to thread** 可将 pull request 与 Thread 保持关联。在 Pull requests 页面的审查中，**Link to thread** 可让你搜索活动 Thread。审查标题还会列出关联到它的 Thread，包括已归档的 Thread，方便你回到它们的上下文。

Thread 徽章会显示 stack 的层数，或当前审查编号加上其他关联的数量。点击包含多个审查的徽章会打开 **Linked items** 面板。在移动端，Git 概览会列出关联的审查及其 stack；点击审查可将其打开。关联和取消关联仅在 web 和桌面客户端中可用。

**Linked items** 面板会列出所有审查并按 stack 分组。可从行菜单中取消关联某个审查。取消关联的 stack 层不会再参与后续同步。已打开的关联审查会在服务器上刷新；已关闭的审查会定期刷新，以便在主机上重新打开时被检测到。已合并的审查会在请求时刷新。使 Thread 沉淀（settle）会刷新其已打开和已关闭的审查一次；此后它们会停止刷新，直到你取消沉淀。开启 **Auto-settle merged threads** 后，当每个关联的审查都进入终态时，Thread 可以自动沉淀。只要还有打开或未同步的关联，Thread 就会保持活动。

让 agent watch、monitor 或 babysit 某个 pull request，它会调用 `watch_pull_request`。Thread 处于活动状态时，服务器每两分钟检查一次该 pull request，并在以下情况唤醒 agent：检查失败或等待维护者批准、必需的检查通过、失败后其他检查完成、其他人评论或审查，或分支开始出现冲突。在 github.com 上，当合并队列未合并就丢弃该 pull request 时，它也会带着 GitHub 的原因唤醒 agent。同一项目中监视同一 pull request 的 Thread 会共享一次检查。在 GitHub 上，检查会先询问是否有变化，仅在有变化时才读取 pull request，从而将监视保持在 GitHub 的速率限制内。来自你自己账号的评论不会唤醒它。当 pull request 合并或关闭时，监视结束，agent 会被唤醒一次，除非它自己通过主机的 CLI 合并或关闭了该 pull request。重新打开的 pull request 需要重新监视。如果连续 10 次唤醒只带来评论、连续 8 次读取失败，或你在 Thread 上按下 Stop，监视也会结束。速率限制只会暂停监视。沉淀或归档 Thread 也会结束其所有监视。开始新监视前请先取消 Thread 的沉淀。再次监视某个 pull request 不会重复上一次监视已报告过的检查或冲突消息；取消关联该 pull request 会清除这些记录。subagent 无法监视 pull request；委派它们的 Thread 可以。若要自行启动或停止，请使用 **Linked items** 面板中的行菜单。在 Thread 详情卡片中，被监视的 pull request 会显示一只眼睛；点击它可停止监视。

只要 pull request 仍有检查在运行，被监视的 Thread 就会计为工作中，因此会留在 **Working** 区，即使 agent 推送了修复也是如此。当所有检查都完成后（包括以检查形式报告的审查机器人），Thread 会回到你的收件箱：接下来由人来决定。这包括等待维护者批准的工作流，只有有人批准后才会继续。如果你要求 agent 对 pull request 本身采取行动，例如在队友批准后合并它，Thread 会一直留在 **Working** 中，直到 pull request 合并或关闭。监视会保持开启，并仍会在新评论、检查失败或冲突时唤醒 agent，而且被监视的 Thread 绝不会自动沉淀。

跨仓库关联需要使用同一主机上的项目。Azure DevOps 的审查需要从匹配的组织和仓库检出的项目。

<a id="issues"></a>

## Issue

Issues 页面会列出远程端位于 GitHub、GitLab、Azure DevOps 或 Forgejo 的每个项目的 issue，按 tracker 账号分组。可从侧边栏的工具行或命令面板中的 **Open issues** 打开它。可按打开或关闭、你的参与情况（分配给你、由你创建、提及你）以及 tracker 筛选。在 **Projects** 下，取消勾选你不想看到的项目；列表会记住这些设置，之后添加的项目会显示。搜索框会向 tracker 本身询问其可搜索的范围。在一组末尾按 **Load more** 可读取更早的内容。**Views** 菜单可保存和恢复搜索、筛选和排序配置，与 pull request 的处理方式相同。

要在项目的 issue 旁列出 Linear issue，请在 Settings → Source control & issues 下用 API key 连接 Linear，然后在该处为此项目选择一个或多个团队。可随时选择其他团队来添加；取消勾选所有团队可解除与项目的绑定。每个团队的 issue 会显示在 issue 列表的 Linear 组中，与其他 issue 一起按最后更新时间排序，并可各自加载更多。除非你指定另一个已绑定的团队，否则 agent 会将新 issue 提交到第一个选择的团队。若要连接另一个 Linear workspace 或用户，可在同一位置添加另一个账号；每个项目都通过你选择团队时所用的账号读取其团队。

选择一个 issue 可在列表旁打开它：描述、评论、状态变更、关联的 pull request、标签、负责人和回应。关联的 pull request 会在同一面板中打开。当 tracker 和你的账号允许时，你可以评论、编辑标题和描述、更改标签和负责人、添加回应，以及将其移动到其他状态。如果 GitHub 仓库设有 issue 状态（Backlog、Todo、In progress 等），这些就是你可切换的状态，Linear 团队的工作流状态也是如此；在其他情况下，你可以关闭或重新打开，并在 tracker 记录关闭原因时填写。通过不拥有其仓库的项目读取的 issue 会以只读方式显示。

issue 可以像 pull request 一样与 Thread 保持关联：在 Thread 旁打开它（对话中的 issue 链接会在那里打开），并使用其标题栏中的 **Link to this thread**；**Unlink** 可取消关联。点击 Thread 侧边栏中的 issue 徽章，可在 **Linked items** 中查看其 issue 和 pull request。在此处选择 issue 可在 Thread 旁打开它。agent 会使用 `link_issue` 工具关联它们处理的 issue。

通过远程连接向 tracker 写入内容需要 `source-control:write` 作用域。

<a id="github-stacks"></a>

## GitHub stack

Pull requests 页面会显示每个 PR 在其 GitHub stack 中的位置。打开审查中的 stack 徽章可浏览其各层。**Merge stack** 会将所选 pull request 及其下方所有未合并的层一起提交给 GitHub，并遵循分支规则和合并队列。确认对话框会显示范围和合并策略。合并后，GitHub 会对剩余的 stack 执行 rebase。

**Rebase stack** 会从下到上更新远程分支，而不改动你的本地检出。它可能重写历史并重启检查。如果某一层失败，较早的更新仍会保留；请先解决该层再重试。即使更改看起来相互独立，在较低层被修订后，GitHub 也可能要求手动解决冲突。stack 操作需要支持它们的环境。
