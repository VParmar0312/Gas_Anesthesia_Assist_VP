import React from "react";
import { Stack } from "expo-router";
import { useTheme } from "../../components/ui";
import { useReducedMotion } from "../../components/ui/useReducedMotion";

/** Stack for the screens carried from the App Store v1.0.0 build (D-12): native header with a back button. */
export default function AppStoreLayout() {
  const t = useTheme();
  // B-13: push and pop without sliding when Reduce Motion is on, as in every other stack.
  const reducedMotion = useReducedMotion();
  return (
    <Stack
      screenOptions={{
        headerShown: true,
        animation: reducedMotion ? "none" : "default",
        headerBackTitle: "Back",
        headerStyle: { backgroundColor: t.chrome },
        headerTintColor: t.accent,
        headerTitleStyle: { color: t.text },
        contentStyle: { backgroundColor: t.bg },
      }}
    >
      <Stack.Screen
        name="calculators"
        options={{ title: "Clinical calculators" }}
      />
      <Stack.Screen
        name="pediatric"
        options={{ title: "Pediatric sizing and doses" }}
      />
      <Stack.Screen name="references" options={{ title: "Drug reference" }} />
      <Stack.Screen name="airway" options={{ title: "Airway assessment" }} />
      <Stack.Screen
        name="crisis/index"
        options={{ title: "Crisis protocols" }}
      />
      <Stack.Screen
        name="crisis/[protocolId]"
        options={{ title: "Protocol" }}
      />
    </Stack>
  );
}
