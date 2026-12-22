import type { MenuAction, MenuComponentProps } from "@react-native-menu/menu";
import { cloneElement, isValidElement, type ReactElement, type ReactNode } from "react";
import { use, useLayoutEffect, useRef, useState } from "react";
import type {
  AccessibilityProps,
  PressableProps,
  StyleProp,
  ViewInstance,
  ViewStyle,
} from "react-native";
import { Pressable, ScrollView, View } from "react-native";
import { KeyboardController, useKeyboardState } from "react-native-keyboard-controller";

import { useHardwareBack } from "../../lib/backHandler";
import {
  deriveMenuHorizontalPlacement,
  deriveMenuVerticalPlacement,
} from "../../lib/menu-placement";
import { WindowHingeContext } from "../../native/window-hinge-context";
import { OverlayPortal } from "./OverlayPortal";
import { useAndroidControlSizing } from "./useAndroidControlSizing";
import { MenuPopup } from "./MenuPopup";

const SCREEN_MARGIN = 12;
const ANCHOR_GAP = 6;

// 打开时固定锚点和键盘状态，避免布局变化时切换菜单的显示方式。
type AnchorSnapshot = {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly keyboardWasVisible: boolean;
};

type OverlayFrame = {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
};

export type AndroidAnchoredMenuProps = {
  readonly actions: readonly MenuAction[] | (() => readonly MenuAction[]);
  readonly resetKey?: string;
  readonly title?: string;
  readonly onPressAction?: MenuComponentProps["onPressAction"];
  readonly accessibilityLabel?: AccessibilityProps["accessibilityLabel"];
  readonly accessibilityHint?: AccessibilityProps["accessibilityHint"];
  readonly accessibilityState?: AccessibilityProps["accessibilityState"];
  readonly hitSlop?: PressableProps["hitSlop"];
  readonly className?: string;
  readonly style?: StyleProp<ViewStyle>;
  readonly children: ReactNode | ((open: () => void) => ReactNode);
};

type TriggerAccessibilityProps = {
  readonly accessible?: boolean;
  readonly accessibilityRole?: AccessibilityProps["accessibilityRole"];
  readonly accessibilityLabel?: AccessibilityProps["accessibilityLabel"];
  readonly accessibilityHint?: AccessibilityProps["accessibilityHint"];
  readonly accessibilityState?: AccessibilityProps["accessibilityState"];
  readonly importantForAccessibility?: AccessibilityProps["importantForAccessibility"];
  readonly hitSlop?: PressableProps["hitSlop"];
  readonly disabled?: boolean;
  readonly children?: ReactNode;
};

function stripTriggerAccessibility(node: ReactNode, depth = 0): ReactNode {
  if (depth >= 3) return node;
  if (Array.isArray(node)) {
    let changed = false;
    const next = node.map((child) => {
      const stripped = stripTriggerAccessibility(child, depth);
      if (stripped !== child) changed = true;
      return stripped;
    });
    return changed ? next : node;
  }
  if (!isValidElement(node)) return node;
  const element = node as ReactElement<TriggerAccessibilityProps>;
  const { accessibilityRole, accessibilityLabel, accessibilityHint, accessibilityState } =
    element.props;
  if (
    accessibilityRole !== undefined ||
    accessibilityLabel !== undefined ||
    accessibilityHint !== undefined ||
    accessibilityState !== undefined
  ) {
    return cloneElement(element, {
      accessible: false,
      accessibilityRole: undefined,
      accessibilityLabel: undefined,
      accessibilityHint: undefined,
      accessibilityState: undefined,
      importantForAccessibility: "no-hide-descendants",
    });
  }
  if (element.props.children !== undefined) {
    const nextChild = stripTriggerAccessibility(element.props.children, depth + 1);
    if (nextChild !== element.props.children) {
      return cloneElement(element, undefined, nextChild);
    }
  }
  return node;
}

function extractTriggerAccessibility(
  node: ReactNode,
  depth = 0,
  acc: {
    accessibilityLabel?: AccessibilityProps["accessibilityLabel"];
    accessibilityHint?: AccessibilityProps["accessibilityHint"];
    accessibilityState?: AccessibilityProps["accessibilityState"];
    hitSlop?: PressableProps["hitSlop"];
  } = {},
): TriggerAccessibilityProps {
  if (depth >= 3) return acc;
  if (Array.isArray(node)) {
    for (const child of node) {
      extractTriggerAccessibility(child, depth, acc);
    }
    return acc;
  }
  if (!isValidElement(node)) return acc;
  const element = node as ReactElement<TriggerAccessibilityProps>;
  const { accessibilityLabel, accessibilityHint, accessibilityState, hitSlop, disabled } =
    element.props;
  if (acc.accessibilityLabel === undefined && accessibilityLabel !== undefined) {
    acc.accessibilityLabel = accessibilityLabel;
  }
  if (acc.accessibilityHint === undefined && accessibilityHint !== undefined) {
    acc.accessibilityHint = accessibilityHint;
  }
  if (acc.accessibilityState === undefined) {
    const nextState = accessibilityState ?? (disabled !== undefined ? { disabled } : undefined);
    if (nextState !== undefined) acc.accessibilityState = nextState;
  }
  if (acc.hitSlop === undefined && hitSlop !== undefined) {
    acc.hitSlop = hitSlop;
  }
  if (
    acc.accessibilityLabel !== undefined &&
    acc.accessibilityHint !== undefined &&
    acc.accessibilityState !== undefined &&
    acc.hitSlop !== undefined
  ) {
    return acc;
  }
  if (element.props.children !== undefined) {
    extractTriggerAccessibility(element.props.children, depth + 1, acc);
  }
  return acc;
}

function OpenMenu({
  anchor,
  onClose: close,
  ...props
}: Pick<AndroidAnchoredMenuProps, "actions" | "title" | "onPressAction"> & {
  readonly anchor: AnchorSnapshot;
  readonly onClose: () => void;
}) {
  const { scale, menuWidth: desiredMenuWidth, menuItemHeight } = useAndroidControlSizing();
  const [path, setPath] = useState<readonly MenuAction[]>([]);
  const [overlay, setOverlay] = useState<OverlayFrame | null>(null);
  const windowHinge = use(WindowHingeContext);
  const overlayRef = useRef<ViewInstance>(null);

  const keyboardHeight = useKeyboardState((state) => (state.isVisible ? state.height : null));
  const keyboardDismissed = anchor.keyboardWasVisible && keyboardHeight === null;
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- 系统键盘收起后，输入区锚点已失效，需要同步关闭浮层。
  useLayoutEffect(() => {
    if (keyboardDismissed) close();
  }, [keyboardDismissed, close]);

  const measureOverlay = () => {
    overlayRef.current?.measureInWindow((x, y, width, height) => {
      setOverlay({ x, y, width, height });
    });
  };

  // 只有保留键盘焦点的浮层需要处理返回键，原生弹窗自行处理。
  useHardwareBack(anchor.keyboardWasVisible, () => {
    if (path.length > 0) {
      setPath((current) => current.slice(0, -1));
    } else {
      close();
    }
    return true;
  });

  if (keyboardDismissed) return null;

  const parent = path[path.length - 1] ?? null;
  const actions =
    parent?.subactions ?? (typeof props.actions === "function" ? props.actions() : props.actions);
  const levelActions = actions.filter((action) => !(action.attributes?.hidden ?? false));

  const local =
    overlay === null
      ? null
      : {
          x: anchor.x - overlay.x,
          y: anchor.y - overlay.y,
          width: anchor.width,
          height: anchor.height,
        };
  const { left, width: menuWidth } =
    local === null || overlay === null
      ? { left: 0, width: desiredMenuWidth }
      : deriveMenuHorizontalPlacement({
          anchorX: local.x,
          anchorWidth: local.width,
          overlayWidth: overlay.width,
          desiredWidth: desiredMenuWidth,
          margin: SCREEN_MARGIN,
          hinge: windowHinge && { x: windowHinge.x - overlay.x, width: windowHinge.width },
        });
  const verticalPlacement =
    !anchor.keyboardWasVisible || local === null || overlay === null
      ? null
      : deriveMenuVerticalPlacement({
          anchorY: local.y,
          anchorHeight: local.height,
          overlayHeight: overlay.height,
          keyboardInset: keyboardHeight ?? 0,
          gap: ANCHOR_GAP,
          margin: SCREEN_MARGIN,
          minHeight: 2 * menuItemHeight + 14 * scale,
        });

  const onPressItem = (action: MenuAction) => {
    if ((action.subactions?.length ?? 0) > 0) {
      setPath((current) => [...current, action]);
      return;
    }
    close();
    if (action.id !== undefined) {
      props.onPressAction?.({
        nativeEvent: { event: action.id },
      } as Parameters<NonNullable<MenuComponentProps["onPressAction"]>>[0]);
    }
  };

  return (
    <OverlayPortal>
      <View
        ref={overlayRef}
        collapsable={false}
        className="absolute inset-0"
        onLayout={measureOverlay}
      >
        <Pressable accessible={false} className="absolute inset-0" onPress={close} />
        {local === null ? null : !anchor.keyboardWasVisible ? (
          <MenuPopup
            // 折叠屏菜单保持在触发器所在的一侧。
            anchor={windowHinge ? { ...local, x: left, width: menuWidth } : local}
            menuWidth={menuWidth}
            actions={levelActions}
            title={props.title}
            parent={parent}
            onPress={onPressItem}
            onBack={() => setPath((current) => current.slice(0, -1))}
            onClose={close}
          />
        ) : (
          <View
            // 入场动画会在 Compose 上报尺寸前锁定这一帧的布局。
            className="absolute overflow-hidden bg-card-alt shadow-md"
            style={{
              left,
              width: menuWidth,
              borderRadius: 4 * scale,
              ...verticalPlacement,
            }}
          >
            {/* 保持编辑器焦点，让键盘展开时的第一次点击直接执行菜单操作。 */}
            <ScrollView
              contentContainerStyle={{ paddingVertical: 7 * scale }}
              bounces={false}
              keyboardShouldPersistTaps="always"
              showsVerticalScrollIndicator={false}
            >
              <MenuPopup
                inline
                anchor={local}
                menuWidth={menuWidth}
                actions={levelActions}
                title={props.title}
                parent={parent}
                onPress={onPressItem}
                onBack={() => setPath((current) => current.slice(0, -1))}
                onClose={close}
              />
            </ScrollView>
          </View>
        )}
      </View>
    </OverlayPortal>
  );
}

export function AndroidAnchoredMenu(props: AndroidAnchoredMenuProps) {
  // open 会传给渲染函数，用 state 保存节点可避免 React Compiler 放弃编译。
  const [anchorNode, setAnchorNode] = useState<ViewInstance | null>(null);
  const [menu, setMenu] = useState<{
    readonly resetKey: string | undefined;
    readonly anchor: AnchorSnapshot | null;
  } | null>(null);
  if (menu !== null && menu.resetKey !== props.resetKey) {
    setMenu(null);
  }

  const open = () => {
    if (!anchorNode) return;
    const keyboardWasVisible = KeyboardController.isVisible();
    const pending = { resetKey: props.resetKey, anchor: null };
    setMenu(pending);
    anchorNode.measureInWindow((x, y, width, height) => {
      // 测量返回时，列表可能已复用此行，或用户已再次打开菜单。
      const anchor = { x, y, width, height, keyboardWasVisible };
      setMenu((current) => (current === pending ? { ...pending, anchor } : current));
    });
  };

  const triggerAccessibility =
    typeof props.children === "function" ? {} : extractTriggerAccessibility(props.children);
  const triggerLabel =
    props.accessibilityLabel ?? triggerAccessibility.accessibilityLabel ?? props.title;
  const triggerHint = props.accessibilityHint ?? triggerAccessibility.accessibilityHint;
  const triggerState = props.accessibilityState ?? triggerAccessibility.accessibilityState;
  const triggerHitSlop = props.hitSlop ?? triggerAccessibility.hitSlop;

  return (
    <>
      {typeof props.children === "function" ? (
        <View
          ref={setAnchorNode}
          collapsable={false}
          className={props.className}
          style={props.style}
        >
          {props.children(open)}
        </View>
      ) : (
        <Pressable
          ref={setAnchorNode}
          accessibilityRole="button"
          accessibilityLabel={triggerLabel}
          accessibilityHint={triggerHint}
          accessibilityState={triggerState}
          hitSlop={triggerHitSlop}
          className={props.className}
          collapsable={false}
          style={props.style}
          onPress={open}
        >
          <View
            pointerEvents="none"
            accessible={false}
            importantForAccessibility="no-hide-descendants"
            accessibilityElementsHidden
          >
            {stripTriggerAccessibility(props.children)}
          </View>
        </Pressable>
      )}
      {menu?.anchor ? (
        <OpenMenu
          anchor={menu.anchor}
          actions={props.actions}
          title={props.title}
          onPressAction={props.onPressAction}
          onClose={() => setMenu((current) => (current === menu ? null : current))}
        />
      ) : null}
    </>
  );
}
