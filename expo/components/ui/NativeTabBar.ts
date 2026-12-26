import { createContext } from "react";

/**
 * C2.R (S-863 item 1): true inside the iPhone's native tabs (components/shell/NativeShellTabs.ios.tsx), where the tab bar
 * floats over the foot of the page and the safe area ends at its top edge. False in the JavaScript tabs, on the web and
 * on a page outside the tabs.
 */
export const NativeTabBar = createContext(false);
