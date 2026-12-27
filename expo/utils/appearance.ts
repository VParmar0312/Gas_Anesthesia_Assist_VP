import type { Appearance } from "react-native";

/**
 * C2.5: tells the phone Gas's own appearance, so what iOS draws itself (the clear bars, the tab bar, the keyboard,
 * alerts, the edge effects) is dark when Gas is dark. "system" hands it back to the phone: React Native then reads the
 * phone's scheme again and says each change, which usePreferredPalette follows (components/ui/theme.tsx).
 *
 * Said once for each change. The first is always said: after a reload the phone may still hold what was said before it.
 */
export function appearanceTeller(phone: Pick<typeof Appearance, "setColorScheme">) {
  let told: "light" | "dark" | "unspecified" | undefined;
  return (theme: "light" | "dark" | "system"): void => {
    const next = theme === "system" ? "unspecified" : theme;
    if (next === told) return;
    told = next;
    phone.setColorScheme(next);
  };
}
