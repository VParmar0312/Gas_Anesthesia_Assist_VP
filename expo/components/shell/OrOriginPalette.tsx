import React, { useLayoutEffect, useMemo, type PropsWithChildren } from "react";
import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
  useIsFocused,
  useNavigation,
  useRootNavigationState,
} from "expo-router";
import { Platform } from "react-native";
import { StatusBar } from "expo-status-bar";
import { barGround, statusInk, useSystemBar } from "../ui/BarSystem";
import { barColours } from "../ui/MotionStack";
import { navTheme } from "../ui/navTheme";
import { PaletteContext, useTheme } from "../ui/theme";
import { orPalette } from "../../constants/theme";
import { usePreference } from "../../services/data";
import { openedFromOr, type NavStateLike } from "./orOrigin";

/**
 * S-216: the OR tab's palette for a root stack screen opened from the OR tab (the v1.0.0 screens, a tool page): OR-dim
 * when it is on, as the OR stack draws it (app/(tabs)/or/_layout.tsx), so a screen opened from OR in a dim room stays
 * dim. Opened from anywhere else, or with OR-dim off, the app's own palette (the same object). The providers are always
 * drawn, so a change of setting never remounts the screens under them. The screens themselves are unchanged (D-12):
 * they read the palette through useTheme.
 *
 * S-216 fix (S-086 on the v1.0.0 screens): the root status bar follows the OR tab only (components/shell/orChrome.ts,
 * pinned), so with OR-dim on and the phone light it drew dark glyphs over this dim bar. While this palette is the dim
 * one, a status bar drawn from it is mounted here; it is mounted after the root one, so its style wins (expo-status-bar
 * merges in mount order), and unmounting it gives the root one back. On the web it draws nothing. It is mounted only
 * while its screen is in front: the screen stays mounted under a page opened over it (Crisis, then the Today tab).
 *
 * The v1.0.0 bar is drawn by its own stack, inside this provider. The tool page's (app/tool/[id]) is drawn by the root
 * stack, outside it: the page sets the bar's colours with useBarPalette, and the kit's Screen hands the bar its
 * right-hand group (star, Crisis) with the page's palette.
 */
export function OrOriginPalette({ screen, children }: PropsWithChildren<{ screen: string }>) {
  const app = useTheme();
  const dim = orPalette(app, usePreference("orDim"), usePreference("contrast"));
  const inFront = useIsFocused();
  const fromOr = openedFromOr(useRootNavigationState() as NavStateLike, screen);
  const palette = fromOr ? dim : app;
  const theme = useMemo(() => navTheme(palette, palette.dark ? DarkTheme : DefaultTheme), [palette]);
  return (
    <PaletteContext.Provider value={palette}>
      {inFront && fromOr && palette !== app && <StatusBar style={palette.dark ? "light" : "dark"} />}
      <ThemeProvider value={theme}>{children}</ThemeProvider>
    </PaletteContext.Provider>
  );
}

/**
 * S-216: for a page of the root stack drawn inside OrOriginPalette: its own route's bar takes the page's palette. C2.5: with
 * the system's own bar the page keeps it clear, and the clock takes the palette's ink with either (statusInk).
 */
export function useBarPalette() {
  const t = useTheme();
  const clear = useSystemBar();
  const navigation = useNavigation();
  useLayoutEffect(() => {
    navigation.setOptions({ ...barColours(t), ...(Platform.OS === "ios" ? { ...barGround(t, clear), ...statusInk(t) } : null) });
  }, [navigation, t, clear]);
}
