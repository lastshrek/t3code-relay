<a id="testing"></a>

# 测试

编写测试以及在评审中要求补测试的规则。

<a id="what-to-test"></a>

## 测什么

- 测试那些可能出问题的行为，例如编排与事件溯源、Provider 协议转换、认证与权限守卫、持久化与迁移、外部格式解析、竞态修复，以及某个 bug 修复改动过的逻辑。不要为类型本身已保证的内容、琐碎逻辑、文案、冒烟运行、mock 调用的镜像、回调接线以及渲染成静态标记的属性写测试。
- 优先扩展，而不是新增。当已有测试或表格覆盖了该行为时，就在那里加一行或一个断言。只有没有任何用例合适时才写新的 `it`。
- 只在一个层次测试：选择会在 `main` 上失败的最低层次。不要在包装测试、每个调用点，或同一逻辑的 web 与 mobile 副本中重复该用例。
- 只有需要真实浏览器的行为才写浏览器测试：布局与滚动、焦点与指针输入、真实 worker，或连接到其 hooks 的组件。组件调用的逻辑在旁边写单元测试（`*.logic.test.ts`）。浏览器测试文件在 CI 中要先花几秒加载其模块图，第一个测试才能运行；单元测试只需毫秒级。
- 评审时，只有当缺失的测试能捕获真实的回归时才要求补测。不要为每个常量、标签或 `switch` 分支要求一个断言。发现违反上述规则的新测试要指出来，并说明修法：合并进现有用例或表格、删除、只保留一层，或把断言无需渲染即可通过的浏览器测试改成单元测试。
- 后端行为变更要附带针对该行为的聚焦测试。
- bug 修复的证明取决于 bug 类型。逻辑、数据、状态和协议类 bug 要先写一个失败的测试（取最少的、因该原因在 `main` 上失败的用例，优先放在模块测试文件里已有的合适用例中），然后再修复。纯视觉类 bug（间距、颜色、对齐、布局偏移）以前后截图作为证明，不写测试：不要为小细节加 UI 测试，截图已经说明问题时也不要在评审中要求测试。仅服务端、没有可见界面的修复，交付时要附带测试以及一小段运行时记录。

<a id="waiting-for-work"></a>

## 等待工作完成

- 服务端是事件溯源的，副作用在命令提交之后运行。测试中要么排空 effect worker（`OrchestrationEffectWorkerV2.drain`），要么等待标记里程碑的特定持久化事件或 `Deferred`。绝不要用 sleep 或轮询等待。需要超时才能通过的测试是错误的。具体来说：
  - `it.effect` 运行在 `TestClock` 上；`Effect.sleep` 只有通过 `TestClock.adjust` 才能推进。`it.live` 使用真实时钟，只用于子进程或网络 fixture。
  - 不要用 `yieldNow` 或 `sleep` 轮询循环。等待 `Deferred`、从 `Queue` 中取，或排空 worker。
  - 不要传每测试超时参数，也不要 `retry`。项目超时是上限，不稳定的测试要修，而不是重试。
  - 不要用 `performance.now()` 或 `Date.now()` 的差值。断言事件和计数，而不是经过的时间。
  - 浏览器测试要通过 `expect.element` 或 `vi.waitFor` 断言，绝不用 `requestAnimationFrame` 或 `transitionend`。
  - `vi.mock` 工厂不能展开那些会引入 Shiki 或 diff worker 的真实模块。
  - `it.skip` 及类似用法需要在上一行写跟踪 issue：`// quarantine: #1234 <why>`。
  - Lint 会强制这些规则：`t3code/no-test-timeout-or-unreasoned-skip`、`t3code/no-frame-waits-in-browser-tests`、`t3code/no-wall-clock-in-tests`、`t3code/no-real-time-wait-in-tests`、`t3code/no-polling-loop-in-tests`。

<a id="web-browser-tests"></a>

## Web 浏览器测试

- Web 浏览器测试是 `*.browser.test.tsx` 或 `*.browser.test.ts`，并使用 `apps/web/test/render.tsx` 中的 `await using screen = await render(...)` 渲染。`t3code/require-disposable-render` 会对旧模式报错。
  - 在挂载之后才获取测试要驱动的对象（它推进的假计时器、它在挂载后设置的 spy），这样它们会在卸载前释放。首次渲染读取的任何内容都要放在渲染之前。
  - 一个渲染后再等待或点击的辅助函数，要把 screen 放进 `AsyncDisposableStack`，并只在成功时 `move()` 出来，这样等待失败时仍会卸载。
  - `rerender` 每次调用都需要一个新元素。
  - 不要用生命周期钩子，也不要用模块级可变状态。`vi.mock` 工厂读取的共享 mock 状态要在测试开头的 `setup()` 调用中重置。
  - `router` 默认开启。只有附带一行说明原因的注释时才传 `router: false`。

  ```tsx
  it("saves on Enter", async () => {
    const onSave = vi.fn();
    using _now = vi.spyOn(Date, "now").mockReturnValue(0);
    await using screen = await render(<TitleEditor onSave={onSave} />, { router: "/threads/1" });
    await userEvent.type(screen.getByRole("textbox"), "Title{Enter}");
    expect(onSave).toHaveBeenCalledWith("Title");
  });
  ```

<a id="scenarios"></a>

## 场景测试

场景测试是 [`scripts/scenarios`](../../scripts/scenarios) 中的 [e2e](https://e2e.com/docs) 测试（`*.e2e.ts`），使用免费的 `Replay (dev)` agent 驱动真实应用（服务端、HTTP/WS、web 浏览器或 iOS 模拟器池）。当用户可复现的 bug 修复需要真实应用作为证明时使用它：

```sh
vp run scenarios                                                  # run all
vp run scenarios:prove scripts/scenarios/<name>.e2e.ts --base main --upload-command "ghdrop upload"
```

- 每个文件一个测试（`WEB` 来自 `./t3.ts`，或 `IOS` 来自 `./t3-mobile.ts`）。在调用 `t3.open(...)` 之前通过 `t3.project` / `t3.thread` 播种项目和 Thread，这样应用就不会落在首次运行设置页面上。
- 在 web 场景中，直接用 `t3.open(thread)` 或 `t3.open("/settings/...")` 导航，除非该场景就是要测试侧边栏导航。
- `expect` 断言只针对该 bug 破坏的行为，并在 bug 显现处拍 `app.screenshot("label")`，这样 `scenarios:prove` 才能把 base 与 head 的截图配对。绝不要调用 `agent.act` 或 `agent.assert`（没有配置模型）。
- 应用以最小环境启动（`PATH`、`HOME`、临时目录）；通过 `T3_SCENARIO_INHERIT_ENV='VAR,PREFIX_*'` 传入额外的环境变量。每个 checkout 一次只运行一个场景测试。
- `scenarios:prove` 只有在测试于 base 失败、于 head 通过时才退出 `0`（`1` = 未证明，`2` = 应用启动失败，`3` = 场景在断言之前失败）。iOS 场景通过 Simlock 租用模拟器，需要 `SIMLOCK_AGENT_DEVICE_URL` 和 `AGENT_DEVICE_DAEMON_AUTH_TOKEN`。
- 场景测试无法覆盖桌面 shell/IPC、Android、Provider 特定的协议行为（replay 说的是通用 ACP），以及时序/性能回归。
