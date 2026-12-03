<a id="mobile-notifications"></a>

# 移动端通知

登录 T3 Connect，关联你的环境，并在 **Settings → Notifications** 中启用 **Device Notifications**，即可在 agent 完成、失败、需要审批或需要输入时收到提醒。点击通知会打开对应的 Thread。你的环境必须启用 agent 活动发布。

在 iOS 上启用 **Live Activity Updates**，在 Android 16 及更高版本上启用 **Agent Live Updates**，在较旧的 Android 版本上启用 **Ongoing Agent Activity**，即可无需打开应用而跟进工作。完成的结果最多保持可见 15 分钟。你可以关闭 Android 的活动卡片而不禁用提醒；关闭同一个开关即可阻止以后的卡片出现。

在 Android 8 及更高版本上，如果只想显示活动而不显示普通提醒，请保持 **Ongoing agent activity** 启用，并在 Android 系统设置中针对 T3 Code 关闭 **Agent alerts**。活动更新仍会继续，同一张卡片会显示完成结果，而不会再有单独的提醒。在 Android 16 及更高版本上，完成结果会一直作为 Live Update 保留，直到被关闭或过期。请保持应用级别的通知权限和 **Live updates** 开启，以便 Android 能够显示它。

在 iOS 上，你还可以将 **Agent Activity** 小组件添加到主屏幕或锁屏。它展示与 Live Activity 相同的 agent，使用你的 T3 Connect 登录状态。该小组件会在你打开 T3 时刷新，超过 10 分钟后将未完成的工作显示为已过期。

移动应用处于前台时，普通提醒会静默；持续活动仍会继续更新。在另一台设备上查看 Thread 不会让你手机上的提醒静音。

Android 通知要求 Android 7.0 或更高版本以及 Google Play 服务。Android 16 及更高版本可将持续活动升级为 Live Update，具体取决于系统设置和设备支持。其他设备显示普通的持续通知。如果 Android 16 或更高版本上没有出现 Live Updates，请检查 T3 Code 的 **Settings → Notifications** 中的 **Live Update Settings**。Android 7 的省电模式可能会延迟过期卡片的移除。

通知权限和 Android 通知渠道在系统设置中控制。后台推送需要 T3 Connect；仅靠直连或 Tailscale 连接不会启用推送通知。移动应用无需与你的环境保持连接。在系统设置中强制停止 Android 应用会导致推送无法送达，直到你再次打开它。
