import { act, useLayoutEffect, useState, type ReactElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vite-plus/test";
import type { MenuProps } from "./Menu.types";

type Target = { props: MenuProps | null };
let target: Target;

vi.mock("@react-native-menu/menu", () => ({
  MenuView(props: MenuProps) {
    // Queue events by host identity. Resolve the listener at delivery, not at enqueue.
    const [host] = useState<Target>(() => ({ props: null }));
    useLayoutEffect(() => {
      target = host;
      host.props = props;
      return () => {
        host.props = null;
      };
    }, [host, props]);
    return null;
  },
}));
vi.mock("uniwind", () => ({ withUniwind: (component: unknown) => component }));
vi.mock("../../features/settings/appearance/AppearancePreferencesProvider", () => ({
  useAppearancePreferences: () => ({ themeAppearance: "light" }),
}));

import { Menu } from "./Menu";

let root: Root;
const pin = { nativeEvent: { event: "pin" } };

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  root = createRoot(document.createElement("div"));
});

function renderRow(resetKey?: string, longPress = true) {
  const onAction = vi.fn();
  const onPress = vi.fn();
  act(() =>
    root.render(
      <Menu
        actions={[{ id: "pin", title: "Pin" }]}
        resetKey={resetKey}
        onPressAction={onAction}
        shouldOpenOnLongPress={longPress}
      >
        <Trigger key={resetKey} onPress={onPress} />
      </Menu>,
    ),
  );
  return { host: target, onAction, onPress };
}

function Trigger(_props: { onPress: () => void }) {
  return null;
}

afterEach(() => {
  act(() => root.unmount());
  vi.unstubAllGlobals();
});

it("drops a previous selection after rebinding, even if the old listener was retained", () => {
  const a = renderRow("A");
  const old = a.host.props;
  if (!old) throw new Error("Missing menu host");
  old.onMenuInteractionStart?.();
  old.onOpenMenu?.();
  const b = renderRow("B");
  a.host.props?.onPressAction?.(pin);
  b.host.props?.onPressAction?.(pin);
  expect(b.onAction).not.toHaveBeenCalled();
  old.onPressAction?.(pin);
  old.onMenuInteractionStart?.();
  old.onPressAction?.(pin);
  expect(a.onAction).not.toHaveBeenCalled();
  b.host.props?.onMenuInteractionStart?.();
  b.host.props?.onPressAction?.(pin);
  expect(b.onAction).toHaveBeenCalledTimes(1);
});

it.each([true, false])(
  "isolates a queued start and selection after reuse (long press %s)",
  (longPress) => {
    const a = renderRow("A", longPress);
    const b = renderRow("B", longPress);
    a.host.props?.onMenuInteractionStart?.();
    a.host.props?.onPressAction?.(pin);
    expect(b.onAction).not.toHaveBeenCalled();
    b.host.props?.onMenuInteractionStart?.();
    b.host.props?.onPressAction?.(pin);
    expect(b.onAction).toHaveBeenCalledTimes(1);
  },
);

it("does not replay a pending tap on A → B → A, but replays a fresh cancelled tap once", () => {
  const a = renderRow("A");
  function release(host: Target) {
    host.props?.onMenuInteractionStart?.();
    const child = host.props?.children as ReactElement<{
      onPress: (event: { nativeEvent: { identifier: number }; persist: () => void }) => void;
    }>;
    child.props.onPress({ nativeEvent: { identifier: 1 }, persist: vi.fn() });
  }
  release(a.host);
  renderRow("B");
  const again = renderRow("A");
  a.host.props?.onCloseMenu?.();
  expect(a.onPress).not.toHaveBeenCalled();
  release(again.host);
  again.host.props?.onCloseMenu?.();
  again.host.props?.onCloseMenu?.();
  expect(again.onPress).toHaveBeenCalledTimes(1);
});

it("keeps the latest handler on a same-row refresh and preserves unkeyed menus", () => {
  const a = renderRow("A");
  a.host.props?.onMenuInteractionStart?.();
  const fresh = renderRow("A");
  a.host.props?.onPressAction?.(pin);
  expect(a.onAction).not.toHaveBeenCalled();
  expect(fresh.onAction).toHaveBeenCalledWith(pin);
  const plain = renderRow(undefined, false);
  plain.host.props?.onPressAction?.(pin);
  expect(plain.onAction).toHaveBeenCalledWith(pin);
});
