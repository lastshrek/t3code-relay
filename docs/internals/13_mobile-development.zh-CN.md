<a id="mobile-development-lifecycle"></a>

# 移动端开发生命周期

<a id="hot-reload-and-native-module-traps"></a>

## 热重载与原生模块陷阱

- **HMR 边界。** [连接运行时 HMR 包装器](../../apps/mobile/src/lib/hot-swappable-atom-runtime.ts)通过可写 atom 替换 Effect layer，而不是重置共享 atom 注册表；重置注册表会丢失已挂载消费者上的监听器，而 Metro 不会重新渲染它们。
- **注册表作用域的 supervisor。** environment supervisor 的作用域是注册表作用域的子级，因此被中断的启动或运行时替换会关闭迟到的连接，而不是泄漏 socket。
- **原生模块 `file:` 副本。** `apps/mobile/modules/` 下的模块是 `file:` 依赖，pnpm 会将它们复制到其虚拟 store。Gradle 和 CocoaPods 直接编译 worktree，但 Metro 打包的是 pnpm 的副本——修改本地模块的 TypeScript 后需要运行 `vp i`，否则改动不会出现在设备上。

<a id="measuring-renders"></a>

## 测量渲染

[`render-counter.ts`](../../apps/mobile/src/features/development/render-counter.ts) 仅在 `__DEV__` 且 `EXPO_PUBLIC_T3_RENDER_COUNTER=1` 时加载（发布构建中会剥离）。[`measure-renders.mts`](../../apps/mobile/scripts/measure-renders.mts) 通过 Metro 的 Hermes inspector 代理完成测量（在 iOS 和 Android 上均可用，无需 `simctl` 或 `adb`）。将 Metro 公布的 LAN URL 作为 `--metro` 传入：

```bash
EXPO_PUBLIC_T3_RENDER_COUNTER=1 vp run dev:client   # in apps/mobile, then pair the app
node apps/server/src/bin.ts auth session issue --base-dir <base-dir> --token-only
node apps/mobile/scripts/measure-renders.mts --server <server-origin> --token <token> \
  --metro http://<metro-lan-host>:8081 --project-root <scratch-dir>
```

在相同的 base 和设备上比较前后数据，取三次运行的中位数。

<a id="react-compiler"></a>

## React Compiler

Expo 通过 `app.config.ts` 中的 `experiments.reactCompiler` 启用编译器（不是 `babel.config.js`），并且发布构建会静默地带上未记忆化的 bailout（`panicThreshold: "NONE"`）。[`reactCompilerCoverage.test.ts`](../../apps/mobile/src/reactCompilerCoverage.test.ts) 强制要求源文件范围内都完成编译，并在出现新的 bailout 或 `KNOWN_BAILOUTS` 中有失效条目时失败。修复列表中的文件时，请在同一次改动中移除其条目以及手动添加的 `useMemo`/`useCallback`/`memo`（常见改写方式见 [Web UI](./10_web-ui.zh-CN.md#react-compiler)）。
