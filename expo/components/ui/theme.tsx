import React, { useContext } from "react";
import { useColorScheme } from "react-native";
import {
  preferencesStore,
  usePreference,
  useStoreSelect,
} from "../../services/data";
import { palettes, increasedContrast, type Palette } from "../../constants/theme";

/**
 * U1.4 (S-074): the palette is worked out once, at the root (app/_layout.tsx), and every kit node reads it from this
 * context. Before, each node subscribed to the whole preferences store, so recording a recent page re-rendered all of
 * them. Null outside the root provider; nothing renders there (useTheme stops a development build if anything does).
 */
export const PaletteContext = React.createContext<Palette | null>(null);

/** The palette for the stored appearance and contrast and the phone's scheme. Called by the root provider only. */
export function usePreferredPalette(): Palette {
  const system = useColorScheme();
  const data = {
    theme: usePreference("theme"),
    contrast: usePreference("contrast"),
  };
  const palette =
    palettes[
      data.theme === "system"
        ? system === "dark"
          ? "dark"
          : "light"
        : data.theme
    ];
  // Y-06a: every ink reaches 7:1 on every surface with increased contrast (constants/theme.ts increasedContrast).
  // Both results are kept objects (palettes, and increasedContrast's per-palette cache), so the context value only
  // changes when the colours do.
  return data.contrast === "increased" ? increasedContrast(palette) : palette;
}

/**
 * The current palette, from the root provider. Every screen renders inside it (tests/palette-context.test.ts), so a
 * missing provider is a bug: a development build stops with an error rather than quietly losing dark mode and
 * increased contrast. A production build keeps the light palette so a screen still draws.
 */
export function useTheme(): Palette {
  const palette = useContext(PaletteContext);
  if (palette) return palette;
  if (__DEV__) throw new Error("useTheme: no PaletteContext provider above this component (app/_layout.tsx)");
  return palettes.light;
}

/** The same, or null in a view that no provider reaches: the In room bar over the tabs is drawn by the phone, outside the page. */
export const usePaletteIfAny = (): Palette | null => useContext(PaletteContext);

/**
 * U4.2 fix (S-108, program §3 rule 1): false inside the OR tab's case (app/(tabs)/or/index.tsx), where no button is a
 * filled primary. A kit Button there draws as subtle (the surface ground and line) unless it is plain or danger (red,
 * D-60: crisis or destructive). True everywhere else, so every other screen keeps its one filled primary.
 */
export const FilledButtons = React.createContext(true);
/**
 * C2.3 (T-C2.3): true on a crisis route (the list, a protocol, a v1.0.0 protocol). There a Notice and a slate Card keep the
 * look they had before C2.3, their leading bar included, until the crisis screens' own unit (C9). S-886: so do a RowGroup's
 * corner and a Check's mark; it is here, not in Card.tsx, because Card imports Row.
 */
export const CrisisLook = React.createContext(false);
/**
 * C1.2 (T-C1.2): true for whatever is drawn inside a surface container (a Card, a Panel's body). A fill nested there
 * takes `raised` and the nested radius, so it still reads against the surface under it (the Accordion header). S-888 (3): here
 * for the same reason, since a RowGroup reads it.
 */
export const OnSurface = React.createContext(false);

/** B-28: true when the resident has turned on glove mode (Preferences & data). */
export function useGlove(): boolean {
  return useStoreSelect(preferencesStore, (s) => s.data.glove === "on");
}
