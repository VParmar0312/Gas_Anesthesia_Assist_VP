import React from "react";
import { Stack } from "expo-router";
import { useTheme } from "./theme";
import { useReducedMotion } from "./useReducedMotion";
import { typeScale } from "../../constants/theme";

/**
 * Every navigator observes the preference, including nested case/crisis stacks (B-13).
 *
 * U1.8 (Y-11): the bar is styled here like the v1.0.0 stack (app/appstore/_layout.tsx) but stays hidden by default;
 * the kit's Screen turns it on for its own route (components/ui/index.tsx). Turning it on by route name would give a
 * double header, since the root stack also hosts (tabs), appstore and the nested stacks, which draw their own bars.
 * headerTitle stays "" here: the in-page title leads, and useTitleOnScroll (features/V1Frame.tsx) alone puts it in
 * the bar once scrolled.
 * U2.2 (Y-11b): `children` carries per-screen options, such as the root's native form sheet for /capture; the root
 * layout passes one module-level element, so the memo still holds.
 */
function MotionStack({ children }: { children?: React.ReactNode }) {
  const t = useTheme();
  const reducedMotion = useReducedMotion();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: reducedMotion ? "none" : "default",
        contentStyle: { backgroundColor: t.bg },
        headerTitle: "",
        headerBackTitle: "Back",
        headerStyle: { backgroundColor: t.chrome },
        headerTintColor: t.accent,
        // Y-13: the iOS headline size (17 pt), as in the v1.0.0 stack.
        headerTitleStyle: { color: t.text, fontSize: typeScale.body.size, fontWeight: "600" },
        headerShadowVisible: false,
      }}
    >
      {children}
    </Stack>
  );
}

// U1.4 (S-074): it takes no props but a constant child, so a root re-render (a case saved, a filing state read) does not re-render the stack;
// a palette or Reduce Motion change still does.
export default React.memo(MotionStack);
