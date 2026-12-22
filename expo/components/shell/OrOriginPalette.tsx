import React, { useMemo, type PropsWithChildren } from "react";
import { DarkTheme, DefaultTheme, ThemeProvider, useRootNavigationState } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { navTheme } from "../ui/navTheme";
import { PaletteContext, useTheme } from "../ui/theme";
import { orPalette } from "../../constants/theme";
import { usePreference } from "../../services/data";
import { openedFromOr, type NavStateLike } from "./orOrigin";

/**
 * S-216: the OR tab's palette for a root stack screen opened from the OR tab (the v1.0.0 screens): OR-dim
 * when it is on, as the OR stack draws it (app/(tabs)/or/_layout.tsx), so a screen opened from OR in a dim room stays
 * dim. Opened from anywhere else, or with OR-dim off, the app's own palette (the same object). The providers are always
 * drawn, so a change of setting never remounts the screens under them. The screens themselves are unchanged (D-12):
 * they read the palette through useTheme.
 *
 * S-216 fix (S-086 on the v1.0.0 screens): the root status bar follows the OR tab only (components/shell/orChrome.ts,
 * pinned), so with OR-dim on and the phone light it drew dark glyphs over this dim bar. While this palette is the dim
 * one, a status bar drawn from it is mounted here; it is mounted after the root one, so its style wins (expo-status-bar
 * merges in mount order), and unmounting it gives the root one back. On the web it draws nothing.
 *
 * Only the v1.0.0 stack uses it: its bar is drawn by its own stack, inside this provider. The tool page (app/tool/[id])
 * does not: its bar is drawn by the root stack, outside any provider a page can add, so its header Crisis button stayed
 * in the app's palette over a dim bar (measured on the web export, 21 Dec 2026). That needs the kit's header to read
 * the page's palette first.
 */
export function OrOriginPalette({ screen, children }: PropsWithChildren<{ screen: string }>) {
  const app = useTheme();
  const dim = orPalette(app, usePreference("orDim"), usePreference("contrast"));
  const fromOr = openedFromOr(useRootNavigationState() as NavStateLike, screen);
  const palette = fromOr ? dim : app;
  const theme = useMemo(() => navTheme(palette, palette.dark ? DarkTheme : DefaultTheme), [palette]);
  return (
    <PaletteContext.Provider value={palette}>
      {fromOr && palette !== app && <StatusBar style={palette.dark ? "light" : "dark"} />}
      <ThemeProvider value={theme}>{children}</ThemeProvider>
    </PaletteContext.Provider>
  );
}
