import React, { useEffect, useMemo } from "react";
import { DarkTheme, DefaultTheme, ThemeProvider, useNavigation, useRouter } from "expo-router";
import MotionStack from "../../../components/ui/MotionStack";
import { navTheme } from "../../../components/ui/navTheme";
import { PaletteContext, useTheme } from "../../../components/ui/theme";
import { orPalette } from "../../../constants/theme";
import { SafetyNet } from "../../../features/SafetyNet";
import { usePreference } from "../../../services/data";

/**
 * S-883: a tap on the OR tab while the only page of its stack is not OR's own puts OR's page there. Crisis opened from a
 * page outside the tabs (a drug, a tool), or before OR was in glove mode and on the web, is alone in the stack, and the tab
 * bars then do nothing on that tap: the case and the tools could not be reached. OR's page is not laid under the list
 * instead, since Back on the list would then go to it and not to the page Crisis was opened from (S-314).
 */
function useOrPageOnTap() {
  const navigation = useNavigation<{
    addListener: (type: "tabPress", tapped: () => void) => () => void;
    isFocused: () => boolean;
    getState: () => { routes: { name: string; state?: { index?: number; routes: { name: string }[] } }[] } | undefined;
  }>();
  const router = useRouter();
  useEffect(
    () =>
      navigation.addListener("tabPress", () => {
        const stack = navigation.isFocused() ? navigation.getState()?.routes.find((r) => r.name === "or")?.state : undefined;
        if (stack?.index === 0 && stack.routes[0]?.name !== "index") router.replace("/(tabs)/or");
      }),
    [navigation, router],
  );
}

/**
 * U2.5 (S-079): this tab's stack has its own safety net, so a crash here leaves the tab bar and the other tabs working.
 * U4.2 (S-086): the whole OR stack (the tab's root, its tools and crisis pages, and the stack's bar) draws one scheme:
 * OR-dim (constants/theme.ts orDim) when Gas is drawn dark, unless the resident set it on or off with the room control.
 * This provider sits inside the root one and its value is orPalette over the root palette, so a screen here gets the
 * app's palette unchanged or OR-dim, never the light fallback. The stack's navigation theme is built from the same
 * palette (Y-02, components/ui/navTheme.ts), so its cards never show the app's ground (light, when OR-dim is set on in
 * a light system) behind the dim screens.
 */
export default function TabStack() {
  useOrPageOnTap();
  const app = useTheme();
  const palette = orPalette(app, usePreference("orDim"), usePreference("contrast"));
  const theme = useMemo(() => navTheme(palette, palette.dark ? DarkTheme : DefaultTheme), [palette]);
  return (
    <PaletteContext.Provider value={palette}>
      <ThemeProvider value={theme}>
        <SafetyNet>
          <MotionStack />
        </SafetyNet>
      </ThemeProvider>
    </PaletteContext.Provider>
  );
}
