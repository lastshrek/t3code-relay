<a id="scripts"></a>

# 脚本

仓库和包脚本使用 TypeScript 编写，基于 Effect 和 `effect/cli`，由固定版本的 Node runtime 直接执行（`#!/usr/bin/env node`）。不要用纯 Node 胶水脚本绕过 Effect。

<a id="rules"></a>

## 规则

- **用 `effect/cli` 解析 CLI。** 使用 `Command.make`、`Flag` 和 `Argument` 定义命令、标志和位置参数（用 `Flag.withSchema` 校验取值）。不要手写 `process.argv` 解析器，也不要引入第三方 CLI 解析库。
- **优先使用平台服务而非原生 Node 内置模块。** 使用由 `@effect/platform-node/NodeServices` 提供的 Effect 平台服务——`FileSystem.FileSystem`、`Path.Path`、`ChildProcess` / `ChildProcessSpawner`、`Config`、`Console` 和 `HttpClient`。不要导入 `node:fs`、`node:child_process`，也不要直接读取 `process.env`；除非外部 API 确实需要，否则不要压制 `nodeBuiltinImport`（并附上明确的 `-- <原因>` 注释）。
- **作用域资源与类型化错误。** 遵循 [Effect services](./02_effect-services.zh-CN.md)：按子路径命名空间导入（`import * as Effect from "effect/Effect"`），用 `Schema.TaggedError` 表示失败，用 `Effect.fn("...")` 封装可复用步骤，并使用 `Effect.scoped`（如 `fs.makeTempDirectoryScoped`）确保临时目录和子进程始终被清理。
- **可导入、可测试的入口。** 导出核心 Effect 函数，并将 CLI 执行置于 `if (import.meta.main)` 保护之后：

  ```ts
  if (import.meta.main) {
    Command.run(command, { version: "0.0.0" }).pipe(
      Effect.provide(NodeServices.layer),
      NodeRuntime.runMain,
    );
  }
  ```

- **参考：** [`scripts/build-npm-launcher.ts`](../../scripts/build-npm-launcher.ts) 和 [`scripts/resolve-nightly-release.ts`](../../scripts/resolve-nightly-release.ts)。

<a id="exceptions"></a>

## 例外

在依赖存在之前运行的轻量引导 shim（如 `scripts/install.sh` / `scripts/install.ps1` 和零依赖的 `scripts/npm-launcher/t3.mjs`），以及 `scripts/scenarios/` 下在 `e2e` runner 中运行的 e2e 测试文件，不使用 `effect/cli`。
