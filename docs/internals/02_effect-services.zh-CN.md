<a id="effect-services"></a>

# Effect services

服务器功能以 Effect services 形式实现。各类 transport 调用它们：WebSocket RPC handlers 位于 [`ws.ts`](../../apps/server/src/ws.ts)、HTTP 路由、MCP 工具、定时任务和 CLI。本页记录编写它们的规则。[Effect Service Conventions](../../.macroscope/check-run-agents/effect-service-conventions.md) 审查检查强制执行同样的规则；两者保持一致。

<a id="where-a-feature-lives"></a>

## 功能放在哪里

服务器能力是领域文件夹（`project/`、`workspace/`、`git/`、`provider/` 等）中某个 service 的一个方法。扩展已拥有该领域的 service；只有当没有合适的 service 时才新增一个。

transport handler 只做三件事：解码请求、调用一个 service 方法、把 service 的类型化错误映射为 transport 的错误。仅此而已。文件系统、Git、进程或持久化工作、文件夹命名、多步骤分发、重试和回滚都属于 service。

原因在于可触达性。用户从 WebSocket 触发能力，agents 通过 MCP 工具触达它，定时任务和 CLI 也会运行它。写在一个 handler 里的逻辑在其他地方会缺失，而且测试它需要 socket。纯工作（slug、SVG、消息）的普通函数可以放在 service 旁边；能力本身就是那个方法。

```ts
// ws.ts: a thin handler
[WS_METHODS.projectsCreateNew]: (input) =>
  projectFolders
    .createNamedProject(input)
    .pipe(Effect.mapError((cause) => new ProjectCreateNewError({ cause }))),
```

Handlers 不添加自己的 span 或请求指标。分组中间件会为每次调用授权（[`RpcAuthorization.ts`](../../apps/server/src/auth/RpcAuthorization.ts)），服务器的分组也会对它做埋点（[`RpcInstrumentation.ts`](../../apps/server/src/observability/RpcInstrumentation.ts)）。带有每次调用上下文（例如 thread id）的 handler 会用 `Effect.annotateCurrentSpan` 添加它。

<a id="shape-of-a-service-module"></a>

## service 模块的形态

每个 service 一个模块，按此顺序：imports、错误和 schemas、带内联接口的 `Context.Service` tag、`make`，然后是 `layer`。[`WorkspacePaths.ts`](../../apps/server/src/workspace/WorkspacePaths.ts) 和 [`T3ProjectFileLoader.ts`](../../apps/server/src/project/T3ProjectFileLoader.ts) 是很好的参考。

```ts
export class FooWriteError extends Schema.TaggedError<FooWriteError>()("FooWriteError", {
  path: Schema.String,
  cause: Schema.Defect(),
}) {
  override get message(): string {
    return "Failed to write the foo file.";
  }
}

export class Foo extends Context.Service<
  Foo,
  { readonly write: (input: { readonly path: string }) => Effect.Effect<void, FooWriteError> }
>()("t3/area/Foo") {}

const make = Effect.gen(function* () {
  const fileSystem = yield* FileSystem.FileSystem;
  // ...
  return Foo.of({ write });
});

export const layer = Layer.effect(Foo, make);
```

- **Imports.** 从子路径以命名空间方式导入 Effect 模块：`import * as Effect from "effect/Effect"`，绝不要 `import { Effect } from "effect"`。使用 service 模块的方式相同：`import * as Foo from "./Foo.ts"`，然后 `yield* Foo.Foo` 和 `Foo.layer`。绝不要 `import { layer as fooLayer }`。对于 `@t3tools/contracts` 这类包，以及仅用于纯辅助函数、错误、schema、配置值或类型的模块，具名导入是可以的。barrel 应以 `export * as TokenStore from "./tokenStore.ts"` 暴露整个 service 模块，而不是重命名后的 `make` 和 `layer` 导出。
- **Interface.** 不要独立的 `FooShape`；类型命名为 `Foo["Service"]`。
- **依赖**来自环境（`yield* FileSystem.FileSystem`），绝不作为 `make` 的参数，这样 `make` 和 `layer` 的类型能显示它们所需的东西。绝不要把它藏在模块全局变量、对单例的闭包，或调用运行时支持/命令式 API 的 `Layer.succeed` 中。测试可以直接传入 service 实例。配置、不可变值和有意为之的回调可以作为参数；它们不是 service。
- **`make`** 在模块拥有构造过程时存在，除非其他模块导入它，否则保持私有。Knip 会因未使用的导出而让 CI 失败。不要为了使用 `Layer.effect` 而写 `make = Effect.succeed(...)`；使用合适的构造器，如 `Layer.succeed` 或 `Layer.sync`。
- **命名。** 以实现命名的模块使用普通的 `make` 和 `layer`（[`NodePtyAdapter.ts`](../../apps/server/src/terminal/NodePtyAdapter.ts)）。同时包含实现的 port 模块要为其命名，例如 `makeCloudflaredRelayClient` 和 `layerCloudflared`。
- **移动。** 移动 service 会删除旧文件并更新每个使用者，包括 orchestration、MCP、测试和集成测试框架。不要保留重新导出的兼容层。
- **测试**通过 service 验证行为，测试 layer 只用于外部依赖。不要 mock 被测逻辑本身。

<a id="effect-functions-and-tracing"></a>

## Effect 函数与追踪

可复用函数使用 `Effect.fn("Service.operation")`，而不是返回 `Effect.gen` 的箭头函数或声明。命名形式会创建 span；`Effect.fn(function* ...)` 只捕获堆栈帧。`Effect.gen` 留给内联程序和 layer 构造。对于共享外层 operation 的 span 的内联 handler，使用 `Effect.fnUntraced(function* ...)`。

service 操作和 I/O 默认使用命名 span。对于逐块/逐事件的工作、紧凑循环，或已被同一 operation 的 span 覆盖的辅助函数，可以有意识地使用 `Effect.fnUntraced`。在函数或一组相关函数旁边说明原因。循环本身不是豁免理由：其外层 operation 仍然可以有有用的 span，而无需追踪每次迭代。将已有的 span 名称和选项移入 `Effect.fn`，而不是为同一 operation 添加第二个 span；对于依赖函数参数的属性，标注当前 span。当外层追踪覆盖必须涵盖 span 创建时，在未追踪的函数内保留显式的 `withSpan`。

effect combinator 放在 generator 主体之后。需要函数输入的变换在其后接收该输入。当 generator 需要显式返回类型时使用 `Effect.fn.Return<A, E, R>`，并保留泛型参数、惰性、作用域和中断行为。

<a id="runtime-boundaries"></a>

## 运行时边界

`ManagedRuntime.make`、`runPromise` 和 `runPromiseExit` 属于应用和框架边界：React、原生回调、CLI、HTTP adapter。绝不出现在领域 service、repository、持久化代码或 service 构造器里。命名的 adapter 可以把 service 桥接到 Promise API，但任何 Effect service 都不依赖它。

在应用自有的 layer 中组合一次共享资源，并把它的 context 提供给集成运行时。不要为每个功能创建 managed 或 Atom runtime 再分发出去。当获取可能失败且调用方需要回退时，保持错误有类型：要么在操作上返回错误，要么使用显式的可选-service layer。不要用一个命令式 runtime 绕过 layer。

<a id="errors"></a>

## 错误

- **属性。** 失败是 `Schema.TaggedError` 类，带有结构化属性：操作或阶段、资源路径或实体 id、规范化的类别或状态。消息是固定的，或由这些属性构造，绝不从 `cause`、`cause.message` 或字符串化的 defect 构造。不要有复制 `cause.message` 的 `detail` 字段。
- **Cause。** 包装失败的错误将直接的底层错误保留为 `cause`；当每次构造都包装一个错误时，将其设为必需。没有底层原因的验证错误和领域错误不带 cause。
- **安全值。** 属性和日志注解保持有界：不包含原始 payload、命令参数或输出、签名 URL、凭据、查询字符串或任意 defect 文本。精确值只存在于 `cause` 中。改为暴露类别、长度、计数或 URL 的协议和主机。`DeviceBootError.diagnostics` 是一个有意的例外：获得授权的设备用户和 agents 需要 device hub 的启动命令和失败文本来诊断主机设置。它上限为 2,000 字符并包含在错误消息中；其他 service 错误保持上述规则。
- **转换。** 在失败发生处构造错误，并只在 transport 中将其映射为 transport 错误。转换边界应让已在目标 channel 中的领域错误原样通过，只包装未知或更底层的失败。在知道上下文的地方映射每个失败；不要用一个通用错误包装整条流水线。
- **判别式。** 不要把同一个区分编码两次，例如既用特定 tag 又用单值的 `operation`、`reason`、`kind` 或 `phase` 字面量。当区分驱动控制流或面向用户的消息时，拆分成不同的类；仅用于诊断的字段保持为字段。到达 HTTP、RPC、持久化状态或 UI 的消息属于行为，重构时要保留它。
- **Mapper。** 不要写一个只做 `(...args) => new SomeError({ ...args })` 的辅助函数。只有当 mapper 做规范化、让领域错误通过或添加上下文时才保留它。属于目标错误的 mapper 应是该类上的静态工厂。
- **谓词**直接导出为 `export const isFoo = Schema.is(Foo)`，而不是包装私有 `Schema.is` 的函数。
- **捕获。** 用 `Effect.catchTags({ ... })` 捕获已知 tag，即使只有一个 tag，也不要用 `catchTag` 或带 schema 谓词的 `catchIf`。`Effect.catch` 用于处理整个 channel；`catchIf` 用于结构性检查，例如平台错误码。

<a id="before-you-push"></a>

## 推送前检查

- 你改动过的任何 handler 是否做了超出解码、调用和错误映射的事？
- agent（MCP）或定时任务能否使用这个能力？如果不能，是否有意为之？
- 在新增 service 之前，你是否扩展了该领域已有的 service？
- 你是否运行了 knip？没有导入者的新导出会让它失败。
- 你添加的每一条禁用 lint、类型检查器或 LSP 诊断的指令，是否在 `-- reason` 后缀或上方注释中说明了原因？
