/**
 * C2.5 (T-C2.5, S-838): the phone is told Gas's own appearance (utils/appearance.ts), so what iOS draws itself agrees with
 * Gas; and the clock's ink comes from the palette in front (statusInk), not from the phone.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import type { Appearance } from "react-native";
import { orDim, palettes } from "../constants/theme";
import { appearanceTeller } from "../utils/appearance";
import { nativeBinary } from "./helpers/nativeBinary";
import { fileText } from "./helpers/source";

/** React Native's Appearance over a phone: an override stands until it is handed back. */
function phoneSet(to: "light" | "dark") {
  let phone = to, over: "light" | "dark" | null = null;
  const said: string[] = [];
  return {
    said,
    setColorScheme: (scheme: Parameters<typeof Appearance.setColorScheme>[0]) => {
      said.push(scheme);
      over = scheme === "light" || scheme === "dark" ? scheme : null;
    },
    sunset: () => void (phone = "dark"),
    draws: () => over ?? phone,
  };
}

test("C2.5: the phone draws Gas's own appearance through every change of the choice, and its own under System", () => {
  for (const start of ["light", "dark"] as const) {
    const phone = phoneSet(start);
    const tell = appearanceTeller(phone);
    for (const theme of ["dark", "light", "system", "light", "system", "dark"] as const) {
      tell(theme);
      assert.equal(phone.draws(), theme === "system" ? start : theme, `${theme} on a ${start} phone`);
    }
  }
  // Under System the phone's own change goes through; under a choice it does not.
  const phone = phoneSet("light");
  const tell = appearanceTeller(phone);
  tell("system");
  phone.sunset();
  assert.equal(phone.draws(), "dark");
  tell("light");
  assert.equal(phone.draws(), "light");
});

test("C2.5: said once for each change, and the first is always said", () => {
  const phone = phoneSet("light");
  // A reload: the phone still holds what the last run said.
  phone.setColorScheme("dark");
  phone.said.length = 0;
  const tell = appearanceTeller(phone);
  tell("system");
  tell("system");
  assert.deepEqual(phone.said, ["unspecified"]);
  assert.equal(phone.draws(), "light");
  tell("dark");
  tell("dark");
  assert.deepEqual(phone.said, ["unspecified", "dark"]);
});

/** The root's hook, drawn on this platform with these preferences. */
async function root(os: "ios" | "web", steps: { theme: string; loaded: boolean }[]) {
  let now = steps[0];
  const bin = nativeBinary({
    present: [], os,
    given: {
      "services/data": { usePreference: () => now.theme, preferencesStore: {}, useStoreSelect: (_: unknown, f: (s: object) => unknown) => f(now) },
    },
  });
  const said: string[] = [];
  (bin.importPackage("react-native") as any).Appearance = { setColorScheme: (x: string) => void said.push(x) };
  const { useAppearance } = bin.load("features/useAppearance");
  const Root = () => (useAppearance(), null);
  for (now of steps) await bin.render(bin.h(Root, null));
  bin.close();
  return said;
}
test("C2.5: nothing is said before the choice is read, and nothing on the web", async () => {
  const steps = [{ theme: "system", loaded: false }, { theme: "dark", loaded: true }, { theme: "dark", loaded: true }, { theme: "system", loaded: true }];
  assert.deepEqual(await root("ios", steps), ["dark", "unspecified"]);
  assert.deepEqual(await root("web", steps), []);
  assert.match(fileText("app/_layout.tsx"), /\n  useAppearance\(\);/);
});

test("C2.5 (S-838): the clock is light over a dark palette, OR-dim included, whatever the phone's own scheme", () => {
  const { statusInk } = nativeBinary({ present: [] }).load("components/ui/BarSystem");
  assert.deepEqual(statusInk(palettes.light), { statusBarStyle: "dark" });
  assert.deepEqual(statusInk(palettes.dark), { statusBarStyle: "light" });
  assert.deepEqual(statusInk(orDim), { statusBarStyle: "light" });
  // Said by every stack's own screens, by the tabs' route for the tab in front, and by a page that takes the OR's palette.
  assert.match(fileText("components/ui/MotionStack.tsx"), /\.\.\.statusInk\(t\),/);
  assert.match(fileText("app/appstore/_layout.tsx"), /\.\.\.statusInk\(t\),/);
  // C2 close, table procedure: was the call alone, which passed whatever stood before it. It is said on iOS, and only there.
  assert.match(fileText("app/(tabs)/_layout.tsx"), /useLayoutEffect\(\(\) => \{\s*if \(Platform\.OS === "ios"\) navigation\.setOptions\(statusInk\(dim\)\);\s*\}, \[navigation, dim\]\);/);
  assert.match(fileText("components/shell/OrOriginPalette.tsx"), /\.\.\.statusInk\(t\)/);
});
