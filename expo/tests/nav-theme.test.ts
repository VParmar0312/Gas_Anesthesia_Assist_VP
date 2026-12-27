import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { palettes } from "../constants/theme";
import { navTheme } from "../components/ui/navTheme";

// Y-02 finding: without a navigation theme, react-navigation painted its light default (#f2f2f2) behind every
// screen, also in dark mode.
test("navigation theme uses Gas's palette in both schemes", () => {
  for (const k of ["light", "dark"] as const) {
    const p = palettes[k];
    const n = navTheme(p, {
      dark: !p.dark,
      colors: { primary: "x", background: "rgb(242, 242, 242)", card: "x", text: "x", border: "x", notification: "red" },
      fonts: {} as never,
    });
    assert.equal(n.colors.notification, "red", "colours Gas does not set come from the base theme");
    assert.equal(n.dark, p.dark);
    assert.equal(n.colors.background, p.bg);
    assert.equal(n.colors.card, p.chrome);
    assert.equal(n.colors.text, p.text);
    assert.notEqual(n.colors.background.toLowerCase(), "rgb(242, 242, 242)");
  }
});

test("the root layout gives every navigator that theme", () => {
  const src = fs.readFileSync(path.join(__dirname, "..", "app", "_layout.tsx"), "utf8");
  // U2.2 (Y-11b), table procedure (program §4.4): was `<MotionStack \/>`; the root stack now carries the native sheet's
  // screen options as its child. The theme still wraps the root stack.
  // C2.6 (T-C2.6), table procedure: was `<MotionStack>\{SHEET_SCREENS\}<\/MotionStack>` in the same place; that stack now
  // sits in RootStack, which gives it the sheet's options and the tabs'. The theme still wraps the root stack.
  assert.match(src, /<ThemeProvider value=\{theme\}>[\s\S]*<RootStack \/>[\s\S]*<\/ThemeProvider>/);
  assert.match(src, /function RootStack\(\) \{[^}]*return <MotionStack>/);
});
