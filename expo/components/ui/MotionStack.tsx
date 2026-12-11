import React from "react";
import { Stack } from "expo-router";
import { useTheme } from ".";
import { useReducedMotion } from "./useReducedMotion";

/** Every navigator observes the preference, including nested case/crisis stacks (B-13). */
export default function MotionStack() {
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
