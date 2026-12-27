import React from "react";
import { Platform } from "react-native";
import { Stack } from "expo-router";
import { statusInk } from "./BarSystem";
import { useTheme } from "./theme";
import { useReducedMotion } from "./useReducedMotion";
import { typeScale, type Palette } from "../../constants/theme";

/**
 * Every navigator observes the preference, including nested case/crisis stacks (B-13).
 *
 * U1.8 (Y-11): the bar is styled here like the v1.0.0 stack (app/appstore/_layout.tsx) but stays hidden by default;
 * the kit's Screen turns it on for its own route (components/ui/index.tsx). Turning it on by route name would give a
 * double header, since the root stack also hosts (tabs), appstore and the nested stacks, which draw their own bars.
 * headerTitle stays "" here: the in-page title leads, and useTitleOnScroll (features/V1Frame.tsx) alone puts it in
 * the bar once scrolled.
 * U2.2 (Y-11b): `children` carries per-screen options, such as the root's native form sheet for /capture; the root
 * layout passes lists made once at module level, so the memo still holds.
 */
/**
 * S-195: on the web the stack draws the JS header (expo-router's vendored elements/Header), which gives a left-aligned
 * title a fixed maxWidth (the bar less 52 px a side) that never shrinks, while the right-hand group (star and Crisis)
 * grows from a zero basis and spills left over it: a long compact title ran under the star at iPhone SE width. Here the
 * title box may shrink to what is left and the right-hand group keeps its own width, so the title ends in an ellipsis
 * before the first right-hand button. NativeStackNavigationOptions does not type these two keys, but the web
 * NativeStackView passes them through to the Header, hence the spread. iOS (the native bar) is unchanged.
 */
export const WEB_BAR_FIT = {
  headerTitleContainerStyle: { flexShrink: 1, minWidth: 0 },
  headerRightContainerStyle: { flexBasis: "auto", flexShrink: 0 },
} as const;

/** The stack's ground and bar colours; a page with its own palette sets them again on its route (S-216). */
export const barColours = (t: Palette) => ({
  contentStyle: { backgroundColor: t.bg },
  headerStyle: { backgroundColor: t.chrome },
  headerTintColor: t.accent,
  // Y-13: the iOS headline size (17 pt), as in the v1.0.0 stack.
  headerTitleStyle: { color: t.text, fontSize: typeScale.body.size, fontWeight: "600" as const },
});

function MotionStack({ children }: { children?: React.ReactNode }) {
  const t = useTheme();
  const reducedMotion = useReducedMotion();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: reducedMotion ? "none" : "default",
        ...barColours(t),
        ...statusInk(t),
        headerTitle: "",
        headerBackTitle: "Back",
        headerShadowVisible: false,
        ...(Platform.OS === "web" ? WEB_BAR_FIT : null),
      }}
    >
      {children}
    </Stack>
  );
}

// U1.4 (S-074): it takes no props but children made once, so a root re-render (a case saved, a filing state read) does not
// re-render the stack; a palette or Reduce Motion change still does.
export default React.memo(MotionStack);
