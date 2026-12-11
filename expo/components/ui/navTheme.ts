/**
 * Y-02 finding: react-navigation paints each tab scene and stack card with its own light default (rgb 242,242,242)
 * unless a navigation theme is given, so in dark mode a light grey sat behind every screen and showed during
 * transitions and iOS overscroll. The navigation theme is built from Gas's palette, in both schemes.
 */
import type { Theme } from "expo-router";

type Palette = { dark: boolean; bg: string; chrome: string; text: string; line: string; accent: string };

/** `base` is expo-router's DarkTheme or DefaultTheme (passed in, so this module loads without React Native). */
export function navTheme(t: Palette, base: Theme): Theme {
  return {
    ...base,
    dark: t.dark,
    colors: {
      ...base.colors,
      background: t.bg,
      card: t.chrome,
      text: t.text,
      border: t.line,
      primary: t.accent,
    },
  };
}
