import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { ROOT, fileText } from "./helpers/source";

// U1.4 (S-074): the palette is worked out once in the root layout and handed down by PaletteContext. If the provider
// went missing, every kit node would draw the light, standard-contrast palette: dark mode and Increased Contrast (Y-06a)
// would be gone while every other test stayed green. These pins keep the wiring and keep the fallback unreachable.

/** Every .ts/.tsx file under an expo/-relative folder, as expo/-relative paths. */
function filesUnder(dir: string): string[] {
  const out: string[] = [];
  const walk = (rel: string) => {
    for (const e of fs.readdirSync(path.join(ROOT, rel), { withFileTypes: true })) {
      const child = path.join(rel, e.name);
      if (e.isDirectory()) walk(child);
      else if (/\.tsx?$/.test(e.name)) out.push(child);
    }
  };
  walk(dir);
  return out;
}

const layout = fileText("app/_layout.tsx");
const theme = fileText("components/ui/theme.tsx");
/** The body of a top-level function in the source, from its declaration to the next top-level closing brace. */
const body = (src: string, decl: RegExp): string => {
  const m = decl.exec(src);
  assert.ok(m, `declaration ${decl} found`);
  const end = src.indexOf("\n}", m.index);
  assert.ok(end > m.index, `end of ${decl} found`);
  return src.slice(m.index, end + 2);
};

test("U1.4: the root layout provides the preferred palette around Layout", () => {
  assert.match(
    layout,
    /export default function RootLayout\(\) \{\s*const palette = usePreferredPalette\(\);\s*return \(\s*<PaletteContext\.Provider value=\{palette\}>\s*<Layout \/>\s*<\/PaletteContext\.Provider>\s*\);\s*\}/,
  );
  assert.match(layout, /import \{ PaletteContext, usePreferredPalette \} from "\.\.\/components\/ui\/theme";/);
  // RootLayout itself sits above the provider, so it must not read the theme or draw a kit component.
  const root = body(layout, /export default function RootLayout\(\) \{/);
  assert.doesNotMatch(root, /useTheme\(|useContext\(|<(?!PaletteContext\.Provider|Layout \/|\/PaletteContext)[A-Z]/);
  // Layout reads the theme, and it is the provider's only child.
  assert.match(body(layout, /function Layout\(\) \{/), /const t = useTheme\(\);/);
});

test("U1.4: the kit's useTheme reads the palette from PaletteContext, not from the preferences store", () => {
  const hook = body(theme, /export function useTheme\(\): Palette \{/);
  assert.match(hook, /const palette = useContext\(PaletteContext\);\s*if \(palette\) return palette;/);
  assert.doesNotMatch(hook, /usePreference|useStoreSelect|preferencesStore|useColorScheme/);
  assert.match(theme, /export const PaletteContext = React\.createContext<Palette \| null>\(null\);/);
  // The provider's value carries the appearance and the Y-06a increased palette.
  const preferred = body(theme, /export function usePreferredPalette\(\): Palette \{/);
  assert.match(preferred, /usePreference\("theme"\)/);
  assert.match(preferred, /usePreference\("contrast"\)/);
  assert.match(preferred, /data\.contrast === "increased" \? increasedContrast\(palette\) : palette/);
});

test("U1.4: no rendered screen reaches the light fallback", () => {
  // By construction: a development build stops before the fallback when the provider is missing, ...
  const hook = body(theme, /export function useTheme\(\): Palette \{/);
  assert.match(hook, /if \(palette\) return palette;\s*if \(__DEV__\) throw new Error\("[^"]*"\);\s*return palettes\.light;/);
  assert.equal(theme.match(/palettes\.light/g)?.length, 1, "the fallback is the only light-palette read in theme.tsx");

  const code = ["app", "components", "features", "services"].flatMap(filesUnder);
  // ... the context is read only by useTheme and provided only by the root layout, ...
  const readers = code.filter((f) => /useContext\(PaletteContext\)/.test(fileText(f)));
  assert.deepEqual(readers, [path.join("components", "ui", "theme.tsx")]);
  const providers = code.filter((f) => /PaletteContext\.Provider/.test(fileText(f)));
  // U4.2 (S-086), table procedure (program §4.4): was `[app/_layout.tsx]`. The OR tab's stack layout adds one nested
  // provider for OR-dim. It renders inside the root one: its value is orPalette over the root palette (read with
  // useTheme), so a screen of the OR stack gets the app's palette unchanged or OR-dim, never the light fallback.
  const orStack = path.join("app", "(tabs)", "or", "_layout.tsx");
  // S-216, table procedure (program §4.4): was `[orStack, app/_layout.tsx]`. The OR-origin provider wraps the v1.0.0
  // stack, which renders inside the root layout's provider; its value is the root palette read with
  // useTheme, or orPalette over it when the screen was opened from OR, so it never reaches the light fallback either.
  const orOrigin = path.join("components", "shell", "OrOriginPalette.tsx");
  // S-216 (tools), table procedure (program §4.4): was `[orStack, orOrigin, app/_layout.tsx]`. The kit's Screen gives its
  // bar's right-hand group, which the stack draws, the page's own palette (its useTheme value), so no light fallback.
  const kitScreen = path.join("components", "ui", "index.tsx");
  // C2.7 (T-C2.7), table procedure (program §4.4): was the four without it. An instrument panel hands what it holds the
  // panel's palette, which is panelPalette over its own useTheme value, so it too never reaches the light fallback.
  const panel = path.join("components", "ui", "InstrumentPanel.tsx");
  // C3.7 (T-C3.7), table procedure (program §4.4): was the five without it. The catalogue's sample of OR-dim gives what it
  // holds that palette itself, a constant, so no light fallback.
  const catalogue = path.join("app", "catalogue.tsx");
  assert.deepEqual(providers.sort(), [orStack, orOrigin, kitScreen, panel, path.join("app", "_layout.tsx"), catalogue].sort());
  assert.deepEqual(fileText(catalogue).match(/PaletteContext\.Provider value=\{[^}]*\}/g), ["PaletteContext.Provider value={orDim}"]);
  assert.match(fileText(panel), /const t = useTheme\(\);\s*const panel = panelPalette\(t\);\s*return \(\s*<PaletteContext\.Provider value=\{panel\}>/);
  assert.equal(fileText(panel).split("PaletteContext.Provider value=").length - 1, 1, "one provider, its value the palette above");
  const kit = fileText(kitScreen);
  // S-667, table procedure (program §4.4): was 1. The bar's Back is drawn by the stack too, so it carries the same value.
  assert.equal(kit.split("PaletteContext.Provider value={t}>").length - 1, 2, "the bar's Back and its right-hand group");
  assert.equal(kit.split("PaletteContext.Provider value=").length - 1, 2, "no provider with another value");
  assert.match(kit, /<PaletteContext\.Provider value=\{t\}>\s*<BarBack/);
  assert.match(kit, /const t = useTheme\(\),[\s\S]*const right = \(\s*<PaletteContext\.Provider value=\{t\}>/);
  const origin = fileText(orOrigin);
  assert.match(
    origin,
    /const app = useTheme\(\);\s*const dim = orPalette\(app, usePreference\("orDim"\), usePreference\("contrast"\)\);[\s\S]*const palette = fromOr \? dim : app;/,
  );
  assert.equal(origin.split("PaletteContext.Provider value=").length - 1, 1, "one provider, its value the palette above");
  assert.match(origin, /<PaletteContext\.Provider value=\{palette\}>/);
  const or = fileText(orStack);
  assert.match(
    or,
    /const app = useTheme\(\);\s*const palette = orPalette\(app, usePreference\("orDim"\), usePreference\("contrast"\)\);/,
  );
  assert.equal(or.split("PaletteContext.Provider value=").length - 1, 1, "one nested provider on the OR tab");
  assert.match(or, /<PaletteContext\.Provider value=\{palette\}>\s*<ThemeProvider value=\{theme\}>\s*<SafetyNet>\s*<MotionStack \/>\s*<\/SafetyNet>\s*<\/ThemeProvider>\s*<\/PaletteContext\.Provider>/);
  // ... and nothing renders outside the root layout: expo-router draws an exported ErrorBoundary of a layout outside
  // that layout's body, a +html.tsx page is rendered apart from the app, and a second registered root has no provider.
  for (const f of filesUnder("app")) {
    const src = fileText(f);
    assert.doesNotMatch(src, /export (function|const) ErrorBoundary/, `${f} exports an ErrorBoundary`);
    if (path.basename(f) === "+html.tsx") assert.doesNotMatch(src, /components\/ui/, `${f} draws kit components`);
  }
  for (const f of code)
    assert.doesNotMatch(fileText(f), /registerRootComponent|AppRegistry\.register/, `${f} registers another root`);
});
