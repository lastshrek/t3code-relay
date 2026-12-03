<a id="mobile-navigation"></a>

# 移动端导航

Home 和 Thread 路由共享[根原生 stack](../../apps/mobile/src/Stack.tsx)，以便 UIKit 在同一个导航控制器内为 header 制作动画；iPad 侧边栏有自己的 stack。[Mobile layout](./11_mobile-layout.zh-CN.md) 说明了 stack 如何映射到列、sheet 和面板。

<a id="selecting-versus-drilling-in"></a>

## 选择还是深入

打开页面有两种意图：

- **选择（Select）** 通过 [`selectWorkspaceDetail`](../../apps/mobile/src/features/layout/workspace/workspace-detail-selection.ts) 替换工作区的当前详情页面，在手机和分屏中原地更新时保留路由键。
- **深入（Drill in）** 用 `StackActions.push` 将页面压入 stack，使返回键可以回退。

lint 会拒绝导航到 `Thread` 或 `PullRequest`，因为其行为取决于栈顶恰好是什么。绝不要从转场事件推断导航意图（UIKit 在侧边栏出现时也会发出这类事件）。列表旁的 Settings 页面共用一个原生页面，其内容会切换，因此在设置之间导航不会让列 pop/push 或卸载其 header。

<a id="uikit-and-react-native-screens-fork-constraints"></a>

## UIKit 与 `react-native-screens` fork 的约束

[react-native-screens fork](../../apps/mobile/deps/README.md#react-native-screens) 保留了容易被破坏的原生 header 行为：

- 将品牌保留在 `headerTitle` 中（iOS 26.5 上 UIKit 会把无背景的前置 toolbar item 变形为下一个页面的返回按钮）。
- 保留空的原生 label 以提供自定义标题几何，使 UIKit 的滚动边缘淡出效果能识别 Fabric 文本视图。
- 为前置、后置和中间 item 组（以及 header 配置）保留独立缓存，这样重建未改变的组不会把按钮从正在进行的 UIKit 动画中拽出来。
- 位于起始边缘的水平 `ScrollView` 必须让位于全屏返回手势。
- 只通过 [`NativeScrollViewMarker`](../../apps/mobile/src/native/NativeScrollViewMarker.tsx) 或 `NativeScrollView` 注册 header 滚动视图（lint 强制要求）：通过边界原点而非内容偏移来位移，可避免 React Native 布局过程在侧边栏下重置滚动位置。

<a id="native-media-presentations"></a>

## 原生媒体呈现

- iOS 使用 AVKit 播放全屏视频，使用 Quick Look 查看文档，并使用我们自己的[图片查看器](../../apps/mobile/modules/t3-native-controls/ios/T3NativeImageViewer.swift)查看图片（Quick Look 在滑动关闭时会拖动图片）。不要在 AVKit 或 Quick Look 之上叠加自定义 UIKit 缩放转场——这会破坏 AVKit 的关闭操作和 Quick Look 的交互式关闭。
- 缩略图注册持有弱引用，并且只在关闭后才 resolve promise，让调用方保持本地文件租约有效。在 UIKit 完成转场之前，应将关闭视为待处理；视频清理必须恢复之前的音频配置，而不要停用共享音频会话。
- 在视频预览的整个生命周期内固定初始签名资源 URL（响应 token 刷新会重新开始播放），并将 Quick Look 输入复制到临时目录，使预览/分享不会改动工作区文件。
