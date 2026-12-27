/**
 * C2.5 (T-C2.5): how the kit's Screen gets the system's own bar without importing the native pair, which no crisis route may
 * reach (design rule 12, tests/static-scope.test.ts). The app's root installs the two halves together
 * (components/shell/SystemBar.ios.tsx): whether the system's bar is drawn here, now, and what draws its items. The default,
 * on the web and wherever nothing is installed, is the React controls on the solid bar.
 *
 * One answer decides both: a page with the system's items has no ground of its own behind them, and a page with the React
 * controls keeps the solid one (barGround).
 */
import React, { useContext } from "react";
import { Platform } from "react-native";
import type { Palette } from "../../constants/theme";
import type { BarAction } from "../../content/barItems";
import { iosMajor } from "../../content/native";

type ItemsProps = { placement: "left" | "right"; items: readonly BarAction[] };
export type BarSystem = {
  /** A hook: it follows glove mode, contrast, OR-dim and Reduce Transparency while the page is open. */
  useOn: () => boolean;
  Items: React.ComponentType<ItemsProps>;
};
export const BarSystemContext = React.createContext<BarSystem>({ useOn: () => false, Items: () => null });

/** Whether the system's own bar is drawn here, now, for the palette above. */
export function useSystemBar(): boolean {
  return useContext(BarSystemContext).useOn();
}

/** The system's items at one side of the page's bar. Nothing for an empty list: a toolbar turns the bar on (S-160). */
export function SystemItems(props: ItemsProps) {
  const { Items } = useContext(BarSystemContext);
  return props.items.length ? <Items {...props} /> : null;
}

/**
 * iOS 27 may shrink a bar with no ground, and Crisis with it, as the page is scrolled (react-native-screens gives such a bar
 * UIKit's own choice: ios/RNSScreenStackHeaderConfig.mm, resolvedMinimizationBehavior). Below iOS 27 the library warns.
 */
const FULL_SIZE =
  Platform.OS === "ios" && iosMajor(Platform.Version) >= 27
    ? ({ headerConfig: { minimizationBehavior: "never" } } as const)
    : undefined;
/** C2.5: a bar with no ground of its own: what the system draws behind its items. Its edge over the page: useBarEdge.ts. */
const CLEAR = {
  headerStyle: undefined,
  // The bare chevron: the word "Back" beside it took the title's room.
  headerBackButtonDisplayMode: "minimal",
  unstable_nativeProps: FULL_SIZE,
} as const;
/** The iPhone's bar behind one page's items: clear with the system's own (components/ui/BarSystem.tsx), solid otherwise. */
export const barGround = (t: Palette, clear: boolean) =>
  clear
    ? CLEAR
    : {
        headerStyle: { backgroundColor: t.chrome },
        headerBackButtonDisplayMode: undefined,
        unstable_nativeProps: undefined,
      };

/**
 * C2.5 (S-838): the ink of the clock and the battery, over this palette. iOS asks the screen in front of the root stack for
 * it, and a screen that says nothing answers with the phone's own appearance, whatever expo-status-bar was told: with OR-dim
 * on a light phone the clock was dark on a dark bar. `node_modules/react-native-screens/ios/RNSScreen.mm`,
 * childViewControllerForStatusBarStyle and preferredStatusBarStyle.
 */
export const statusInk = (t: Palette) => ({ statusBarStyle: t.dark ? ("light" as const) : ("dark" as const) });
