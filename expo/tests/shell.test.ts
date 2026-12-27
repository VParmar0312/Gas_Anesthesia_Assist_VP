// U1.8 (Y-11, Y-11a): the tab shell is chosen once per launch; native only on iOS with glove mode off, the build
// switch on and the classic shell (tester flag, S-073) off. The stack's bar carries Back, Preferences and Crisis.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  chooseShell,
  GLOVE_TAB_BAR_NOTICE,
  NATIVE_SHEET,
  NATIVE_SHELL,
  nativeSheetOn,
  nativeShellPossible,
} from "../content/shell";
import { palettes, typeScale } from "../constants/theme";
import { NOW, page } from "./helpers/cases";
import { Disk } from "./helpers/iosStorage";
import { appStores, nodes, screen, textIn } from "./helpers/screen";

const root = join(__dirname, "..");
const read = (...p: string[]) => readFileSync(join(root, ...p), "utf8");
const on = { os: "ios", glove: false, nativeShell: true, classicShell: false };
/** The body of the first useLayoutEffect whose body contains `marker`. */
function effectBody(src: string, marker: string): string {
  let at = 0;
  for (;;) {
    const start = src.indexOf("useLayoutEffect(() => {", at);
    assert.ok(start >= 0, `no useLayoutEffect containing ${marker}`);
    const end = src.indexOf("\n  }, [", start);
    const body = src.slice(start, end);
    if (body.includes(marker)) return body;
    at = start + 1;
  }
}

test("U1.8: the native shell is on in builds since its simulator check passed (Y-11); web, glove and classicShell keep the JavaScript tabs", () => {
  // Table procedure (program §4.4): was NATIVE_SHELL false; the program sets it true only in the commit whose native
  // check passed (iPhone 17 Pro and Gas SE simulators, UltraCode session 1, round 5).
  assert.equal(NATIVE_SHELL, true);
  assert.equal(chooseShell({ ...on, nativeShell: NATIVE_SHELL }), "native");
  assert.equal(chooseShell({ ...on, os: "web", nativeShell: NATIVE_SHELL }), "javascript");
  assert.equal(chooseShell({ ...on, glove: true, nativeShell: NATIVE_SHELL }), "javascript");
  assert.equal(chooseShell({ ...on, classicShell: true, nativeShell: NATIVE_SHELL }), "javascript");
});

test("U1.8: native only on iOS, glove mode off, switch on and classic shell off", () => {
  assert.equal(chooseShell(on), "native");
  for (const os of ["web", "android", "macos", ""]) assert.equal(chooseShell({ ...on, os }), "javascript", os);
  assert.equal(chooseShell({ ...on, glove: true }), "javascript", "glove keeps the larger JavaScript bar");
  assert.equal(chooseShell({ ...on, nativeShell: false }), "javascript", "build switch off");
  assert.equal(chooseShell({ ...on, classicShell: true }), "javascript", "tester asked for the classic shell");
});

test("U1.8: the glove notice shows only where the native shell is possible, whatever glove mode is", () => {
  assert.equal(nativeShellPossible(on), true);
  assert.equal(nativeShellPossible({ ...on, os: "web" }), false);
  assert.equal(nativeShellPossible({ ...on, nativeShell: false }), false);
  assert.equal(nativeShellPossible({ ...on, classicShell: true }), false);
  assert.equal(GLOVE_TAB_BAR_NOTICE, "The larger tab bar applies the next time Gas opens.");
  for (const f of [["app", "(tabs)", "today", "about.tsx"], ["app", "(tabs)", "or", "index.tsx"]]) {
    const src = read(...f);
    assert.match(src, /const nativeShell = useNativeShellPossible\(\);/, f.join("/"));
    assert.match(src, /from "\.\.\/\.\.\/\.\.\/services\/shell"/, f.join("/"));
    // C1.4 (T-C1.4), table procedure: the Txt here was written `size=\{13\}`; the same 13/19 text, now through the secondary role.
    assert.match(src, /\{nativeShell \? \(\s*<Txt muted role="secondary">\s*\{GLOVE_TAB_BAR_NOTICE\}/, f.join("/"));
  }
  // services/shell.ts is the one module that reads the flag for the shell.
  assert.match(read("services", "shell.ts"), /import \{ useFlags \} from "\.\/flags";/);
});

test("U1.8: the tab layout chooses the shell once, after preferences load, and keeps native tabs out of the web", () => {
  const layout = read("app", "(tabs)", "_layout.tsx");
  assert.match(layout, /chooseShell\(\{ os: Platform\.OS, glove, nativeShell: NATIVE_SHELL, classicShell \}\)/);
  assert.match(layout, /preferencesStore, \(s\) => s\.loaded/);
  assert.match(layout, /if \(shell === null && loaded\)/);
  assert.match(layout, /if \(shell === null && possible\) return null;/);
  // The JavaScript bar clears the home indicator (12 pt at least, as before U1.8).
  assert.match(layout, /const bottom = Math\.max\(12, insets\.bottom\);/);
  assert.match(layout, /height: \(glove \? 76 : 60\) \+ bottom,\s*paddingBottom: bottom,/);
  // The web and Android bundles resolve the stub, never expo-router/native-tabs.
  assert.doesNotMatch(read("components", "shell", "NativeShellTabs.tsx"), /^import /m);
  const ios = read("components", "shell", "NativeShellTabs.ios.tsx");
  assert.match(ios, /from "expo-router\/native-tabs"/);
  assert.doesNotMatch(ios, /formSheet/);
});

test("U1.8 (SF5, D-88): the Log badge counts fileable cases only, hidden at zero and while locked or covered", () => {
  const ios = read("components", "shell", "NativeShellTabs.ios.tsx");
  const hook = ios.slice(ios.indexOf("function useReadyCount"), ios.indexOf("export default function NativeShellTabs"));
  assert.match(hook, /const \{ locked, hidden \} = useLock\(\);\s*if \(locked \|\| hidden\) return 0;/);
  assert.ok(hook.indexOf("if (locked || hidden) return 0;") < hook.indexOf("readyToFile("), "the lock check comes first");
  assert.match(hook, /readyToFile\(cases\.data, filing\.data, reviews\)\.length/);
  assert.match(ios, /<NativeTabs\.Trigger\.Badge hidden=\{ready === 0\}>/);
});

test("S-166: no tab changes before the native bar's first layout: badge and new colours wait until a tab has appeared", () => {
  // iOS measures the labels in a button 8 pt high when a tab changes before that layout, and keeps the sizes.
  const ios = read("components", "shell", "NativeShellTabs.ios.tsx");
  assert.match(ios, /const \[first\] = useState\(chrome\);/, "the first colours are kept, not read again on each draw");
  assert.match(ios, /const \[drawn, setDrawn\] = useState\(false\);/);
  assert.match(ios, /useMemo\(\(\) => \(\{ onDidAppear: \(\) => setDrawn\(true\) \}\), \[\]\)/);
  // S-877, table procedure: both were without `drawn`, which the In room line waits for; the badge and the colours as before.
  assert.match(ios, /return \{ appear, drawn, t: drawn \? chrome : first, ready: drawn \? count : 0 \};/);
  assert.match(ios, /const \{ appear, drawn, t, ready \} = useFirstLayout\(chrome, useReadyCount\(\)\);/);
  // Any tab can be the first one (a link), so each carries the signal.
  const tabs = ios.match(/<NativeTabs\.Trigger\s[^>]*>/g) ?? [];
  assert.equal(tabs.length, 5);
  for (const tab of tabs) assert.match(tab, /unstable_nativeProps=\{appear\}/, tab);
  assert.doesNotMatch(ios, /\bchrome\./, "every colour is the held one");
  // The signal must still reach the native tab screen after an update of the two libraries.
  const lib = (...p: string[]) => read("node_modules", ...p);
  assert.match(lib("expo-router", "build", "native-tabs", "NativeTabTrigger.js"), /nativeProps: unstable_nativeProps/);
  assert.match(lib("expo-router", "build", "native-tabs", "NativeTabsView.ios.js"), /\.\.\.shared\.nativeRestOverrides/);
  assert.match(lib("react-native-screens", "ios", "tabs", "screen", "RNSTabsScreenViewController.mm"), /viewDidAppear:[\s\S]*?emitOnDidAppear/);
});

test("S-877: the In room line waits until a tab has appeared, whichever is first; locked, it never comes", async (t) => {
  // A line that came after the bar was in the window and before its first layout stayed invisible on iOS 26.2.
  t.mock.timers.enable({ apis: ["Date"], now: NOW });
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  await data.workspaceStore.update(() => [page("p1", "G-AAAA2", false, "2026-12-22")]);
  for (const first of ["today", "plan", "or", "log", "library"]) {
    const lock = { locked: false, hidden: false };
    const bar = screen("components/shell/NativeShellTabs.ios.tsx", data, {
      "expo-router": { usePathname: () => "/plan", useRouter: () => ({ navigate: () => {} }) },
      "expo-router/native-tabs": { NativeTabs: Object.assign((p: { children: unknown }) => p.children, { Trigger: "Trigger", BottomAccessory: "BottomAccessory" }) },
      "react-native": { Platform: { OS: "ios", Version: "26.2" }, Text: "Text" },
      "services/useServiceDay": { useLocalDay: () => "2026-12-22" },
      "features/AppLock": { useLock: () => lock },
      "features/filing/useCurrentFilings": { useCurrentFilings: () => ({ data: {}, loaded: true, error: null }) },
      "features/filing/useFilingReviews": { useFilingReviews: () => ({}) },
      "components/shell/orChrome": { useOrChrome: () => ({ chrome: palettes.light }) },
      "components/ui/NativeTabBar": { NativeTabBar: { Provider: "Provider" } },
      "components/ui/Txt": { largeContent: () => ({}) },
      "components/ui/styles": { BAR_TEXT_MAX_SCALE: 1.35 },
    });
    const lines = () => bar.draw().filter((n) => n.type === "BottomAccessory").map((n) => nodes(n.props.children).filter((x) => x.type === "Text").map(textIn).join());
    assert.deepEqual(lines(), [], `${first}: not before the bar's first layout`);
    assert.deepEqual(lines(), [], "nor on a later draw");
    bar.draw().find((n) => n.props.name === first)!.props.unstable_nativeProps.onDidAppear();
    const [line, ...more] = lines();
    assert.match(line, /^In room · \S/, first);
    assert.deepEqual(more, []);
    lock.locked = true;
    assert.deepEqual(lines(), [], "locked");
  }
});

test("U1.8 (MF1): the keyboard offset is the stack bar's height", () => {
  const kit = read("components", "ui", "index.tsx");
  assert.match(kit, /import \{ HeaderHeightContext \} from "expo-router\/react-navigation";/);
  assert.match(kit, /const headerHeight = useContext\(HeaderHeightContext\) \?\? 0;/);
  // C2.5 (T-C2.5), table procedure: was `{headerHeight}`; under a clear bar the page starts at the top of the screen.
  assert.match(kit, /const over = clear \? headerHeight : 0;/);
  assert.match(kit, /<KeyboardAvoidingView[^>]*keyboardVerticalOffset=\{headerHeight - over\}/);
  // useHeaderHeight throws outside a header navigator; the context reads 0 there.
  assert.doesNotMatch(kit, /useHeaderHeight\(/);
});

test("U1.8 (SF6): the bar's options never set headerTitle; useTitleOnScroll alone does, from MotionStack's empty default", () => {
  const kit = read("components", "ui", "index.tsx");
  const bar = effectBody(kit, "headerShown: true");
  assert.doesNotMatch(bar, /headerTitle/);
  assert.doesNotMatch(effectBody(kit, "setOptions({ title })"), /headerTitle/);
  assert.match(kit, /const titleScroll = useTitleOnScroll\(title\);/);
  assert.match(kit, /\{\.\.\.titleScroll\}/);
  assert.match(read("components", "ui", "MotionStack.tsx"), /headerShown: false,[\s\S]*headerTitle: "",/);
});

test("U1.8 (MF3, SF8): one bar edge inset, and a bar Crisis button that keeps 44 pt in glove mode", () => {
  const styles = read("components", "ui", "styles.ts");
  assert.match(styles, /export const BAR_EDGE_INSET = Platform\.OS === "web" \? 12 : 0;/);
  const kit = read("components", "ui", "index.tsx");
  assert.equal((kit.match(/BAR_EDGE_INSET/g) ?? []).length >= 3, true, "import, export and BarRight");
  assert.match(kit, /paddingRight: BAR_EDGE_INSET/);
  assert.match(read("components", "ui", "BarBack.tsx"), /paddingLeft: BAR_EDGE_INSET/);
  assert.match(read("app", "appstore", "_layout.tsx"), /paddingRight: BAR_EDGE_INSET/);
  const button = read("components", "ui", "Button.tsx");
  assert.match(button, /const glove = useGlove\(\) && !bar;/);
  assert.match(button, /bar && \{ minHeight: 44, minWidth: 44,/);
});

test("U1.8 fix (Y-11): the bar's text is capped so Crisis fits the 44 pt bar at the largest size", () => {
  const styles = read("components", "ui", "styles.ts");
  assert.match(styles, /export const BAR_TEXT_MAX_SCALE = 1\.3;/);
  // Crisis: 16 pt x 1.3, SF line height about 1.19x, plus padding 8 x 2 and border 1 x 2, within the 44 pt bar.
  assert.ok(16 * 1.3 * 1.19 + 18 <= 44, "the capped Crisis button fits the bar");
  const button = read("components", "ui", "Button.tsx");
  assert.match(button, /import \{ BAR_TEXT_MAX_SCALE, s \} from "\.\/styles";/);
  assert.match(button, /maxFontSizeMultiplier=\{bar \? BAR_TEXT_MAX_SCALE : undefined\}/);
  assert.match(
    button,
    /bar && Platform\.OS === "ios"\s*\?\s*\{ accessibilityShowsLargeContentViewer: true, accessibilityLargeContentTitle: title \}/,
  );
  const back = read("components", "ui", "BarBack.tsx");
  assert.match(back, /import \{ BAR_EDGE_INSET, BAR_TEXT_MAX_SCALE \} from "\.\/styles";/);
  // U1.6 (S-013): the Back label takes the scale's body size (17 pt) instead of a raw number; still capped for the bar.
  assert.equal(typeScale.body.size, 17);
  assert.match(
    back,
    /<Text maxFontSizeMultiplier=\{BAR_TEXT_MAX_SCALE\} style=\{\{ color: t\.accent, fontSize: typeScale\.body\.size \}\}>\s*Back\s*<\/Text>/,
  );
});

test("U1.8: the pinned footer clears the home indicator only outside the JavaScript tabs", () => {
  const kit = read("components", "ui", "index.tsx");
  assert.match(kit, /import \{ BottomTabBarHeightContext \} from "expo-router\/tabs";/);
  assert.match(kit, /const inJsTabs = useContext\(BottomTabBarHeightContext\) !== undefined;/);
  // C2.R (S-863 item 1), table procedure: was `Math.max(8, insets.bottom - keyboard)`. The native tab bar floats over the
  // foot of the page and the safe area ends at its top, so the button stood on the bar: 8 pt go under it there only.
  assert.match(kit, /const overBar = useContext\(NativeTabBar\) \? 8 : 0;/);
  assert.match(kit, /paddingBottom: inJsTabs \? 8 : Math\.max\(8, insets\.bottom \+ overBar - keyboard\),/);
  const native = read("components", "shell", "NativeShellTabs.ios.tsx");
  assert.match(native, /<NativeTabBar\.Provider value>\s*<NativeTabs\b[\s\S]*<\/NativeTabs>\s*<\/NativeTabBar\.Provider>/);
  assert.match(read("components", "ui", "NativeTabBar.ts"), /export const NativeTabBar = createContext\(false\);/);
  // The stack's bar draws under the status bar, so the page keeps only the side insets.
  assert.match(kit, /edges=\{\["left", "right"\]\}/);
});

test("U2.2 (Y-11b): the native form sheet is on since its simulator check passed (18 Dec 2026)", () => {
  // Turned on in its own commit after the simulator close test passed on iPhone 17 Pro and Gas SE (ledger Y-11b).
  assert.equal(NATIVE_SHEET, true);
  // Annotated `: boolean`, so tsc checks the sheet branch while the switch is off.
  assert.match(read("content", "shell.ts"), /export const NATIVE_SHEET: boolean = (true|false);/);
});

test("U2.2 (Y-11b): the native sheet is used only on iOS with the switch on; the web and Android keep the drawn sheet", () => {
  assert.equal(nativeSheetOn("ios", true), true);
  assert.equal(nativeSheetOn("ios", false), false);
  for (const os of ["web", "android", "macos", ""]) {
    assert.equal(nativeSheetOn(os, true), false, os);
    assert.equal(nativeSheetOn(os, false), false, os);
  }
  // The automated gate runs on the web export, which must see the drawn sheet whatever the switch says.
  assert.equal(nativeSheetOn("web", NATIVE_SHEET), false);
});
