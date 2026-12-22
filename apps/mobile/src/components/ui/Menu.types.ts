import type { MenuView } from "@react-native-menu/menu";
import type { ComponentProps, ReactNode } from "react";
import type { AccessibilityProps } from "react-native";

export type MenuProps = Omit<ComponentProps<typeof MenuView>, "children" | "themeVariant"> &
  Pick<AccessibilityProps, "accessible" | "accessibilityLabel" | "accessibilityRole"> & {
    readonly children: ReactNode;
    readonly className?: string;
  };

// Android 可在打开菜单时再生成操作项，iOS 需要预先交给原生菜单。
export type MenuTriggerProps = Omit<MenuProps, "actions"> & {
  readonly actions: MenuProps["actions"] | (() => MenuProps["actions"]);
  readonly resetKey?: string;
};
