/**
 * S-216: OR-dim on the v1.0.0 screens opened from the OR tab, which sit outside its stack: the six v1.0.0-only crisis
 * protocols and every other v1.0.0 screen (app/appstore). They take the OR tab's palette when the root route under them
 * is the tab group with OR in front (components/shell/orOrigin.ts), through one provider
 * (components/shell/OrOriginPalette.tsx); no v1.0.0 screen changes (D-12). scripts/s4-f3-check.js measures the drawn
 * ground on the web export. The tool page (app/tool/[id]) uses the same provider and gives its bar, which the root stack
 * draws, the page's palette; scripts/or-dim-tool-check.js measures it.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { fileText } from "./helpers/source";
import { openedFromOr, type NavStateLike } from "../components/shell/orOrigin";

const tabs = (focused: string, index = 0): { name: string; state: NavStateLike } => ({
  name: "(tabs)",
  state: { index, routes: index ? [{ name: "today" }, { name: focused }] : [{ name: focused }] },
});
// The shape measured on the web export: the app's root stack inside one "__root" route.
const wrapped = (routes: { name: string; state?: NavStateLike }[], index = routes.length - 1): NavStateLike => ({
  index: 0,
  routes: [{ name: "__root", state: { index, routes } }],
});

test("S-216: a v1.0.0 screen or a tool opened over the OR tab is opened from OR", () => {
  assert.equal(openedFromOr(wrapped([tabs("or"), { name: "appstore" }]), "appstore"), true);
  assert.equal(openedFromOr(wrapped([tabs("or", 1), { name: "tool/[id]" }]), "tool/[id]"), true);
  // Unwrapped (a router that does not add the wrapper) reads the same.
  assert.equal(openedFromOr({ index: 1, routes: [tabs("or"), { name: "appstore" }] }, "appstore"), true);
  // A v1.0.0 screen opened from a tool that was opened from OR: the chain started on OR.
  assert.equal(openedFromOr(wrapped([tabs("or"), { name: "tool/[id]" }, { name: "appstore" }]), "appstore"), true);
});

test("S-216: opened from another tab, from a link, or with no state, it is not", () => {
  assert.equal(openedFromOr(wrapped([tabs("library"), { name: "appstore" }]), "appstore"), false, "from Library");
  assert.equal(openedFromOr(wrapped([tabs("today"), { name: "tool/[id]" }]), "tool/[id]"), false, "from Today");
  assert.equal(openedFromOr(wrapped([{ name: "appstore" }]), "appstore"), false, "no tabs under it (a direct link)");
  assert.equal(openedFromOr(wrapped([{ name: "(tabs)" }, { name: "appstore" }]), "appstore"), false, "tab group with no state");
  assert.equal(openedFromOr(undefined, "appstore"), false);
  assert.equal(openedFromOr({ routes: [] }, "appstore"), false);
  assert.equal(openedFromOr(wrapped([tabs("or")]), "appstore"), false, "the screen is not open");
  // Opened over a page that has the app's palette (a case or a library page), even one opened from OR, it keeps that one.
  for (const page of ["case/[id]", "library/[id]"])
    assert.equal(openedFromOr(wrapped([tabs("or"), { name: page }, { name: "tool/[id]" }]), "tool/[id]"), false, `over ${page}`);
  // The OR tab itself is not a screen opened from it.
  assert.equal(openedFromOr(wrapped([tabs("or")]), "(tabs)"), false);
});

test("S-216: the v1.0.0 stack draws under the OR-origin palette; the v1.0.0 stack itself is unchanged", () => {
  const layout = fileText("app/appstore/_layout.tsx").replace(/\s+/g, " ");
  assert.ok(
    layout.includes(
      'export default function AppStoreLayout() { return ( <OrOriginPalette screen="appstore"> <AppStoreStack /> </OrOriginPalette> ); }',
    ),
  );
  assert.ok(layout.includes("function AppStoreStack() { const t = useTheme();"), "the stack reads the provided palette");
  const provider = fileText("components/shell/OrOriginPalette.tsx").replace(/\s+/g, " ");
  // OR-dim exactly as the OR stack works it out, applied only when opened from OR, providers always drawn.
  assert.ok(provider.includes('const dim = orPalette(app, usePreference("orDim"), usePreference("contrast"));'));
  assert.ok(provider.includes("const fromOr = openedFromOr(useRootNavigationState() as NavStateLike, screen);"));
  assert.ok(provider.includes("const palette = fromOr ? dim : app;"));
  assert.ok(
    provider.includes(
      'return ( <PaletteContext.Provider value={palette}> {inFront && fromOr && palette !== app && <StatusBar style={palette.dark ? "light" : "dark"} />} <ThemeProvider value={theme}>{children}</ThemeProvider> </PaletteContext.Provider> );',
    ),
  );
  // The OR stack's own provider and the chrome hook are untouched (or-room.test.ts pins both).
  assert.doesNotMatch(fileText("components/shell/orChrome.ts"), /appstore|OrOrigin/);
  assert.doesNotMatch(fileText("app/(tabs)/or/_layout.tsx"), /OrOriginPalette/);
});

test("S-216 fix (S-086): a v1.0.0 screen dimmed from OR draws its own status bar from the dim palette", () => {
  // The root status bar follows OR-dim on the OR tab only (orChrome.ts, pinned by or-room.test.ts), so over the dim bar
  // of a v1.0.0 screen opened from OR, with the phone light, it drew dark glyphs. The provider mounts one more status
  // bar, from the palette it provides, only while that palette is the dim one; mounted after the root one, it wins.
  const provider = fileText("components/shell/OrOriginPalette.tsx");
  assert.match(provider, /^import \{ StatusBar \} from "expo-status-bar";$/m);
  assert.equal(provider.match(/<StatusBar /g)?.length, 1);
  // Only while its screen is in front: it stays mounted under a page opened over it (Crisis, then the Today tab).
  assert.match(provider, /const inFront = useIsFocused\(\);/);
  assert.match(provider, /\{inFront && fromOr && palette !== app && <StatusBar style=\{palette\.dark \? "light" : "dark"\} \/>\}/);
  // It sits inside the provider, before the screens, so it mounts after the root layout's status bar.
  const at = provider.indexOf("<PaletteContext.Provider value={palette}>");
  assert.ok(at > 0 && at < provider.indexOf("<StatusBar ") && provider.indexOf("<StatusBar ") < provider.indexOf("<ThemeProvider value={theme}>"));
  // The root one is unchanged: the chrome palette's.
  assert.match(fileText("app/_layout.tsx"), /<StatusBar style=\{chrome\.dark \? "light" : "dark"\} \/>/);
});

test("S-216: a tool page draws under the OR-origin palette, and so does its bar, which the root stack draws", () => {
  const page = fileText("app/tool/[id].tsx").replace(/\s+/g, " ");
  assert.ok(page.includes('return ( <OrOriginPalette screen="tool/[id]"> <ToolPage /> </OrOriginPalette> ); }'));
  assert.ok(page.includes("function ToolPage() { useBarPalette();"), "called inside the provider, so it reads its palette");
  // The bar's ground, Back tint and title: the same colours the stacks use, from the page's palette, on its own route.
  const provider = fileText("components/shell/OrOriginPalette.tsx").replace(/\s+/g, " ");
  assert.ok(
    provider.includes(
      // C2.5 (T-C2.5), table procedure: was `navigation.setOptions(barColours(t))`; the iPhone's ground and status-bar ink go with them.
      'export function useBarPalette() { const t = useTheme(); const clear = useSystemBar(); const navigation = useNavigation(); useLayoutEffect(() => { navigation.setOptions({ ...barColours(t), ...(Platform.OS === "ios" ? { ...barGround(t, clear), ...statusInk(t) } : null) }); }, [navigation, t, clear]); }',
    ),
  );
  const stack = fileText("components/ui/MotionStack.tsx").replace(/\s+/g, " ");
  assert.match(stack, /export const barColours = \(t: Palette\) => \(\{ contentStyle: \{ backgroundColor: t\.bg \}, headerStyle: \{ backgroundColor: t\.chrome \}, headerTintColor: t\.accent,/);
  assert.match(stack, /screenOptions=\{\{ headerShown: false, animation: [^,]+, \.\.\.barColours\(t\),/);
  // The bar's right-hand group (star, Crisis) carries the page's palette out to the stack.
  assert.match(
    fileText("components/ui/index.tsx"),
    /const right = \(\s*<PaletteContext\.Provider value=\{t\}>[\s\S]*title="Crisis"[\s\S]*?<\/PaletteContext\.Provider>\s*\);/,
  );
});
