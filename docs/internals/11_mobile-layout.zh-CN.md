<a id="mobile-layout"></a>

# 移动端布局

移动应用运行在手机、折叠屏、平板和可调整大小的 iPad 窗口上。有一条规则让这一切变得可控：下面每一层只做一个决定，不做其他层的决定。功能页面从不询问自己运行在哪种平台或窗口宽度上。

![宽窗口呈现为五层堆叠：router、workspace shell、功能页面、设计系统、原生](./images/mobile-workspace-split.png)

![紧凑的 Android 屏幕呈现为相同的五层](./images/mobile-layers.png)

<a id="the-layers"></a>

## 各层

1. **Router。** [根 stack](../../apps/mobile/src/Stack.tsx) 就是布局状态：选中了什么、压入了什么、打开了哪个 sheet。旋转、折叠或调整大小时，同一个 stack 会呈现为不同的样子。没有任何东西记住某个页面之前在哪个列里。每个路由用 [preset](../../apps/mobile/src/features/layout/route-options.ts)（`pageRoute`、`sheetRoute`、`modalRoute`、`immersiveRoute`）声明自己是什么；preset 负责 detent、圆角、header 外观和 Android 回退方案。见 [Mobile navigation](./12_mobile-navigation.zh-CN.md)。
2. **Workspace shell。** [`features/layout`](../../apps/mobile/src/features/layout/) 负责位置和宽度，依据是 [`layout.ts`](../../apps/mobile/src/lib/layout.ts) 中的宽度类别：
   - _Expanded_：侧边栏、内容和 inspector 列。
   - _Medium_（宽 600–720pt）：侧边栏位于列表旁边，并悬浮在页面上方。
   - _Compact_（任一方向小于 600pt）：侧边栏是根，页面压入栈。
   - inspector 列放不下时，inspector 以 sheet 形式呈现。

   工作区 tab、dock 和 toolbar 位于 `features/layout/workspace`。嵌套在 sheet 或 popover 中的 stack，以及在自身路由下渲染的页面，也来自这里。

3. **Feature screens。** 页面按角色放置内容。它绘制一个 `AppBar`（表单 sheet 则为 `SheetHeader`），渲染自己的页面，用 `<Inspector>` 声明其 inspector 面板，并用 `showInspector()` 请求它们。由 shell 决定使用列还是 sheet。在这里根据宽度或平台选择路由、组件、header 选项或 inset，正是这种结构要防止的错误。
4. **Design system。** 每个面板、页面、sheet 和 modal 都有一个 `AppBar`，两个平台的契约相同；sheet 或 modal 会传入 `onClose`。[`PaneContext`](../../apps/mobile/src/components/ui/Pane.tsx) 告诉 bar 它所在的列，从而添加该列的控件，例如侧边栏切换按钮。内容如何与 bar 衔接来自 [`useBarInset`](../../apps/mobile/src/components/ui/useBarInset.ts)。只有在这里，chrome 才按平台分支。
5. **Native。** 在 iOS 26 上，各列是 `UISplitViewController` 的列，每列有自己的导航栏。在 Android 和 iPadOS 18–25 上，shell 根据窗口和铰链尺寸用 JS 绘制相同的列。Android 从不显示原生 stack header；所有 bar 都在组件树中绘制。

平台分支位于第 1、2、4 层，以 `.ios` 和 `.android` 文件的形式存在。

<a id="traps"></a>

## 陷阱

- iPadOS 18–25 运行 JS 列，而 iOS 部署目标是 18。在 JS 列路径中看起来只针对 Android 的代码，在这些 iPad 上仍然存在。
- Android 会渲染两次 `Home`：一次在侧边栏列中，一次作为内容 stack 的根。侧边栏副本永远不会是聚焦的路由，因此以聚焦状态为条件的 hook（例如返回键处理）也必须接受 `usePaneRole() === "sidebar"`。
- Modal 和全屏页面呈现在列之上，渲染时没有面板角色，因此不会获得列专属的 chrome。
- 在 iOS 上，每个 inspector 面板都是独立的原生页面，只有当前激活的那个会被挂载。用 opacity 隐藏的面板仍然在窗口中保留其原生 bar、toolbar 和滚动视图，UIKit 会把它们显示在可见面板之上。
- 从 inspector sheet 打开的路由必须等待 sheet 关闭，通过 `InspectorSheetContext` 实现。在正在关闭的 sheet 之上呈现内容会与 iOS 上的关闭动画竞争。
