import React from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { StatusBar } from "expo-status-bar";
import { useTheme } from "../components/ui";
import MotionStack from "../components/ui/MotionStack";
import { useSiriImport } from "../features/SiriInbox";
export default function Layout() {
  const t = useTheme();
  // B-29k: waiting Siri cases are imported (de-identified, parsed) when Gas opens or returns to the foreground.
  useSiriImport();
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: t.bg }}>
      <StatusBar style={t.dark ? "light" : "dark"} />
      <MotionStack />
    </GestureHandlerRootView>
  );
}
