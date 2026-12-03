<a id="web-ui"></a>

# Web UI

<a id="primitives"></a>

## 基础组件

控件来自 [`components/ui`](../../apps/web/src/components/ui)，并且这些导出有自己的外观。选择 `variant` 或 `size`；不要用 `className` 重新设置样式。如果没有合适的，且该外观是通用概念，就给组件添加一个 variant；只属于某个功能的外观留在该功能自己的组件中，而不是放进 `components/ui`。布局类（宽度、flex、外边距、定位）属于父元素。`shadcn/no-restyle` 会对违反者报错。

不要把原始的 `<button>`、`<input>`、`<select>` 或 `<textarea>` 伪装成基础组件提供的控件。当元素本身不是那种控件时，使用原始元素是正确的：语义化行、标签页、调整大小手柄、色块、编辑器表面，以及任何行为或几何结构本质上不同的东西。

<a id="styles"></a>

## 样式

在渲染元素的组件中使用 Tailwind class 设置样式。

- 全局 CSS，无论在 [`index.css`](../../apps/web/src/index.css) 还是任何其他样式表中，只用于所属组件上的 class 无法表达的内容：生成的 Markdown 或命令式 DOM、自定义元素和 shadow root、动画、运行时主题变量，以及浏览器或 Electron 集成。
- 对于 class 已覆盖的静态值，不要用 `style={{ ... }}` 或内联 `<style>`。运行时计算的值没问题。
- 仅主题的规则使用 `@variant dark` 和 `@variant light`，不要用 `.dark` 选择器。

<a id="composition"></a>

## 组合

composer 的 banner 是参考范例。

- [`ComposerBanner.tsx`](../../apps/web/src/components/chat/ComposerBanner.tsx) 导出一组小插槽对象。插槽拥有自己的 class，接受 `className`，透传其余 props，并用 `cn` 合并 class。variant 和密度是 `Root` 上的 props。需要控件的插槽渲染 `Button`。
- [`ComposerBannerStack.tsx`](../../apps/web/src/components/chat/ComposerBannerStack.tsx) 组合这些插槽，只负责栈的行为：优先级、展开和折叠、消失过渡。

用同样的方式构建新 UI。组合或扩展组件，而不是复制它的标记和 class。当某个调用点重复了另一处已有的处理方式时，把它做成共享组件上的 variant 或插槽。新的 composer banner 或通知使用 `ComposerBanner` 的插槽。

<a id="handlers-in-large-components"></a>

## 大型组件中的 handler

V8 为一次渲染中创建的每个闭包共享同一个作用域。记忆化的 handler 会保留创建它的那次渲染的作用域，而该作用域又持有那次渲染的其他记忆化值。当一个组件中的 handler 在不同时间变化时，每个 handler 都保留一个更旧的作用域，其中又有更旧的 handler，于是旧的渲染（连同它们的服务端配置和 Thread 数据）会在组件挂载期间一直留在内存中。React Compiler 记忆化的闭包也是一样。

在 `ChatView` 和 `ChatComposer` 这类大型、长生命周期组件中，把 handler 写成普通函数，只在它们离开组件的地方用 [`useStableCallback`](../../apps/web/src/hooks/useStableCallback.ts) 包装：props、hook 依赖数组，以及 effect 或 memo 内部。组件内部的调用保留普通函数，这样在 `await` 之后恢复的工作仍然作用于它开始时的那次渲染。被子组件在渲染期间或 `await` 之后调用的函数，来自一个按输入记忆化的模块级工厂，因此它的闭包只保留那些输入。

<a id="react-compiler"></a>

## React Compiler

编译器只有在能证明代码遵循 React 规则时才会记忆化组件或 hook。任何它无法证明的情况，例如在渲染期间读取 ref 或在 effect 中调用 `setState`，都会让它跳过整个函数而不报构建错误。Lint 把每次跳过报告为 `react(...)` 警告，并注明 "React Compiler skipped optimizing this component or hook"。

`apps/web/src` 下的每个文件都必须能编译。Lint 在那里把这些规则变成错误，`t3code/no-manual-memo` 会拒绝 `useMemo` 和 `useCallback`（编译器让它们变得多余；上游规则并没有完全禁止它们）。它也会拒绝 `"use memo"`。当一个值在 hook 调用两侧都到达普通函数调用时，编译器会保留缓存作用域。`"use memo"` 辅助函数会强制产生一个缓存作用域，但隐藏了顺序问题。请改为修正顺序：把该值的普通使用放在 hook 之前，或内联该辅助函数。不调用任何 hook 的 `use*` 辅助函数会被编译为普通函数，不缓存任何东西，因此派生值辅助函数应自己读取其来源 hook，而不是把值作为参数传入。`t3code/no-hookless-use-function` 会拒绝不调用 hook 的 `use*` 函数。Lint 会漏掉一些退出情况，尤其是带 `finally` 的 `try` 和 `try` 内的 `throw`，所以 [`reactCompilerCoverage.test.ts`](../../apps/web/src/reactCompilerCoverage.test.ts) 会编译每个文件，并在任何跳过时失败。异步 handler 很少需要 `try`：atom 命令会结算成结果，因此清理可以跟在 `await` 之后。如上所述，`useStableCallback` 仍会标记离开大型组件的 handler。
