import React from "react";
import { Stack } from "expo-router";
import { useTheme } from "./theme";
import { useReducedMotion } from "./useReducedMotion";

/** Every navigator observes the preference, including nested case/crisis stacks (B-13). */
function MotionStack() {
  const t = useTheme();
  const reducedMotion = useReducedMotion();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: reducedMotion ? "none" : "default",
        contentStyle: { backgroundColor: t.bg },
      }}
    />
  );
}

// U1.4 (S-074): it takes no props, so a root re-render (a case saved, a filing state read) does not re-render the stack;
// a palette or Reduce Motion change still does.
export default React.memo(MotionStack);
