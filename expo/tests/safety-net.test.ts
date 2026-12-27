/**
 * U2.5 (S-079): the safety net. A screen that throws while it draws shows a fallback with the Crisis chip and storage
 * recovery instead of a blank screen; the root stack and each tab stack carry one. The native splash holds until
 * preferences have loaded, with a timer for a hung read.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { nativeBinary, typesOf } from "./helpers/nativeBinary";
import { fileText, source } from "./helpers/source";
import {
  CLEAR,
  FALLBACK_TEXT,
  FALLBACK_TEXT_ROOT,
  FALLBACK_TITLE,
  OPEN_RECOVERY,
  RECOVERY,
  ROOT_CRISIS,
  ROOT_CRISIS_LABEL,
  ROOT_CRISIS_TITLE,
  TRY_AGAIN,
  caughtState,
  shouldReset,
  showDetail,
  startAgain,
  crisisListFailed,
  fallbackText,
  recoveryInPlace,
  recoveryScreenFailed,
  rootCrisisNeeded,
  tabBarGone,
  tabLayerFailed,
} from "../features/safetyNetModel";
import { CRASH_SITES } from "../features/dev/crashProbe";
import { palettes } from "../constants/theme";
import { holdSplash, SPLASH_MAX_MS } from "../services/splash";

const TABS = ["today", "plan", "or", "log", "library"] as const;
const net = fileText("features/SafetyNet.tsx");
const layout = fileText("app/_layout.tsx");

test("U2.5: the root layout wraps its stack in the safety net; the lock cover stays outside it", () => {
  assert.match(layout, /import \{ SafetyNet \} from "\.\.\/features\/SafetyNet";/);
  const body = layout.slice(layout.indexOf("function Layout() {"));
  // The root net is marked `root`: only it can catch a failure of the tab layer itself.
  // U2.2 (Y-11b), table procedure (program §4.4): was `<MotionStack \/>`; the root stack carries the native sheet's
  // screen options. The lock cover still stays outside the net and the stack.
  // C2.6 (T-C2.6), table procedure: was `<MotionStack>\{SHEET_SCREENS\}<\/MotionStack>`; RootStack draws that stack. The
  // net still wraps the whole root stack, and nothing else.
  assert.match(
    body,
    /<SafetyNet root>\s*<RootStack \/>\s*<\/SafetyNet>\s*<\/View>\s*<AppLockCover \/>/,
  );
  assert.match(layout, /function RootStack\(\) \{[^}]*return <MotionStack>/);
  // The boundary sits inside the theme (the fallback draws kit components) and inside the covered View.
  assert.ok(body.indexOf("<ThemeProvider") < body.indexOf("<SafetyNet root>"));
  assert.ok(body.indexOf("accessibilityElementsHidden={covered}") < body.indexOf("<SafetyNet root>"));
  assert.equal(layout.split("<SafetyNet").length - 1, 1);
  // Never in RootLayout, which sits above the palette context the fallback reads.
  const rootLayout = layout.slice(layout.indexOf("export default function RootLayout"), layout.indexOf("function Layout() {"));
  assert.doesNotMatch(rootLayout, /SafetyNet/);
});

test("U2.5: each tab's stack has its own safety net around the shared MotionStack", () => {
  for (const tab of TABS) {
    const src = fileText(`app/(tabs)/${tab}/_layout.tsx`);
    assert.match(src, /import \{ SafetyNet \} from "\.\.\/\.\.\/\.\.\/features\/SafetyNet";/, tab);
    // U4.2 (S-086), table procedure (program §4.4): the OR stack's net and stack sit inside its one OR-dim provider
    // (tests/palette-context.test.ts); every other tab keeps the bare shape. The net still wraps the whole stack.
    // Table procedure: was `{\s*const app = useTheme`; S-883: the OR stack first listens for a tap on its tab
    // (tests/or-tab-tap.test.ts), which draws nothing. The net still wraps the whole stack.
    if (tab === "or")
      assert.match(
        src,
        /export default function \w+\(\) \{\s*useOrPageOnTap\(\);\s*const app = useTheme\(\);\s*const palette = orPalette\(app, usePreference\("orDim"\), usePreference\("contrast"\)\);\s*const theme = useMemo\(\(\) => navTheme\(palette, palette\.dark \? DarkTheme : DefaultTheme\), \[palette\]\);\s*return \(\s*<PaletteContext\.Provider value=\{palette\}>\s*<ThemeProvider value=\{theme\}>\s*<SafetyNet>\s*<MotionStack \/>\s*<\/SafetyNet>\s*<\/ThemeProvider>\s*<\/PaletteContext\.Provider>\s*\);\s*\}/,
        tab,
      );
    else assert.match(src, /export default function \w+\(\) \{\s*return \(\s*<SafetyNet>\s*<MotionStack \/>\s*<\/SafetyNet>\s*\);\s*\}/, tab);
  }
});

test("U2.5: the fallback offers the Crisis chip first, then Try again and storage recovery, and never draws Screen", () => {
  const fallback = net.slice(net.indexOf("function Fallback("), net.indexOf("export function SafetyNet"));
  const crisis = fallback.indexOf("<CrisisChip />");
  assert.ok(crisis > 0, "the Crisis chip is in the fallback");
  assert.ok(crisis < fallback.indexOf("{FALLBACK_TITLE}"), "Crisis comes first");
  assert.ok(fallback.indexOf("router.push(ROOT_CRISIS)") < fallback.indexOf("{FALLBACK_TITLE}"), "so does the root Crisis");
  assert.match(fallback, /<Button title=\{TRY_AGAIN\} onPress=\{onRetry\} \/>/);
  assert.match(fallback, /<Button title=\{OPEN_RECOVERY\} subtle onPress=\{\(\) => router\.push\(RECOVERY\)\} \/>/);
  assert.match(net, /import \{ CrisisChip \} from "\.\/CrisisChip";/);
  // Screen sets the native header through navigation.setOptions; the kit keeps its one title="Crisis".
  assert.doesNotMatch(net, /<Screen\b|\.setOptions\(|title="Crisis"/);
  // The chip opens the crisis list, so the new path clears the net.
  assert.match(fileText("features/CrisisChip.tsx"), /CRISIS_LIST = "\/\(tabs\)\/or\/crisis"/);
});

test("U2.5: the boundary catches with getDerivedStateFromError, logs in development only, and resets on a new path", () => {
  assert.match(net, /static getDerivedStateFromError\(error: unknown\): NetState \{\s*return caughtState\(error\);\s*\}/);
  assert.match(net, /componentDidCatch\([^)]*\) \{\s*if \(__DEV__\) console\.error\(/);
  assert.match(net, /componentDidUpdate\(previous: BoundaryProps\) \{[\s\S]{0,200}shouldReset\(previous\.resetKey, this\.props\.resetKey, this\.state\)\) this\.setState\(CLEAR\)/);
  assert.match(net, /const pathname = usePathname\(\);\s*const segments = useSegments\(\);\s*return \(\s*<Boundary\s+resetKey=\{pathname\}\s+tabLayer=\{[^}]*\}\s+rootCrisis=\{[^}]*\}\s*>\s*\{children\}\s*<\/Boundary>/);
  assert.match(net, /const detail = showDetail\(__DEV__, message\);/);
  assert.doesNotMatch(net, /\.stack\b/, "no stack trace on screen");
});

test("U2.5: storage recovery is the Preferences page that holds the recovery accordion", () => {
  assert.equal(RECOVERY, "/(tabs)/today/about");
  const about = source("preferences");
  assert.match(about, /<Accordion title="Storage recovery">/);
  assert.match(about, /<Recovery \/>/);
});

test("U2.5: a forced render error becomes the failed state, and only a new path or Try again clears it", () => {
  // getDerivedStateFromError's logic, for an Error and for values that are not Errors.
  const boom = caughtState(new Error("synthetic render failure"));
  assert.deepEqual(boom, { failed: true, message: "synthetic render failure" });
  assert.deepEqual(caughtState("plain string"), { failed: true, message: "plain string" });
  assert.deepEqual(caughtState(undefined), { failed: true, message: "Unknown error" });
  assert.deepEqual(CLEAR, { failed: false, message: "" });
  // componentDidUpdate's logic.
  assert.equal(shouldReset("/today", "/or/crisis", boom), true, "a new path clears a failed net");
  assert.equal(shouldReset("/today", "/today", boom), false, "a re-render on the same path keeps the fallback");
  assert.equal(shouldReset("/today", "/or/crisis", CLEAR), false, "a healthy net has nothing to clear");
});

test("U2.5: the error's message shows in development only; production shows nothing", () => {
  assert.equal(showDetail(false, "synthetic render failure"), "");
  assert.equal(showDetail(false), "");
  assert.equal(showDetail(true, "synthetic render failure"), "synthetic render failure");
});

test("U2.5: the fallback speaks plainly, with no stack, review or vendor words", () => {
  const words = [FALLBACK_TITLE, FALLBACK_TEXT, TRY_AGAIN, OPEN_RECOVERY].join(" ");
  assert.equal(OPEN_RECOVERY, "Open storage recovery", "the same words as the storage notice (features/StoreHealth.tsx)");
  assert.match(fileText("features/StoreHealth.tsx"), /title="Open storage recovery"/);
  assert.doesNotMatch(words, /exception|stack|component|render|boundary|review|claude|openai|gemini/i);
});

test("U2.5: the splash hide runs once, on the first call or the timer", async () => {
  let hides = 0;
  const hide = holdSplash(() => hides++, 20);
  hide();
  hide();
  assert.equal(hides, 1, "a second call does nothing");
  await new Promise((r) => setTimeout(r, 40));
  assert.equal(hides, 1, "the timer does not hide again");

  let timed = 0;
  holdSplash(() => timed++, 10);
  assert.equal(timed, 0, "nothing hides before the timer");
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(timed, 1, "the timer hides a splash that preferences never released");

  const throwing = holdSplash(() => {
    throw new Error("no splash module");
  }, 10);
  assert.doesNotThrow(throwing);
  assert.equal(SPLASH_MAX_MS, 3000);
});

test("U2.5: the root layout holds the splash at load and hides it once preferences have loaded", () => {
  assert.match(layout, /^SplashScreen\.preventAutoHideAsync\(\)\.catch\(\(\) => \{\}\);$/m);
  assert.match(layout, /^const hideSplash = holdSplash\(\(\) => SplashScreen\.hide\(\)\);$/m);
  const body = layout.slice(layout.indexOf("function Layout() {"));
  assert.match(body, /const preferencesLoaded = useStoreSelect\(preferencesStore, \(s\) => s\.loaded\);/);
  // C2.6 (T-C2.6), table procedure (program §4.4): was `useEffect(() => { if (preferencesLoaded) hideSplash(); },
  // [preferencesLoaded]);`. Still never before preferences load, and now not on "/" either, which draws nothing; two
  // frames later the options are set and the same hide runs. tests/splash-launch.test.ts runs it.
  assert.match(
    body,
    /const revealApp = useEffectEvent\(\(\) => \{\s*SplashScreen\.setOptions\(splashOptions\(reduced, path\)\);\s*hideSplash\(\);\s*\}\);\s*const ready = splashReady\(preferencesLoaded, path\);\s*useEffect\(\(\) => \(ready \? afterFrames\(\(\) => revealApp\(\)\) : undefined\), \[ready\]\);/,
  );
  // A failed read still publishes loaded (services/store.ts), so a damaged store never keeps the splash up.
  assert.match(fileText("services/store.ts"), /catch \(error\) \{\s*this\.publish\(\s*this\.initial,/);
  assert.match(fileText("services/store.ts"), /this\.current = \{ data, error, loaded: true, writeError: null \};/);
});

test("U2.5: when the tab layer itself fails, Crisis opens the v1.0.0 protocols on the root stack and recovery is drawn in place", () => {
  // Only the root net, and only on a tab path: every tab screen has its own net, so the root net catching there means
  // the tabs' layout or navigator failed, and the crisis list (inside the tabs) would fail again.
  assert.equal(tabLayerFailed(true, "(tabs)"), true);
  assert.equal(tabLayerFailed(true, "tool"), false, "a root-stack screen keeps the Crisis chip");
  assert.equal(tabLayerFailed(true, undefined), false);
  assert.equal(tabLayerFailed(false, "(tabs)"), false, "a tab's own net keeps the Crisis chip");
  assert.equal(ROOT_CRISIS, "/appstore/crisis");
  assert.ok(existsSync(join(__dirname, "..", "app", "appstore", "crisis", "index.tsx")), "the v1.0.0 crisis list is a root-stack route");
  assert.equal(ROOT_CRISIS_TITLE, "Crisis");
  assert.match(ROOT_CRISIS_LABEL, /^Crisis/, "the spoken name starts with the visible word (WCAG 2.5.3)");
  const fallback = net.slice(net.indexOf("function Fallback("), net.indexOf("export function SafetyNet"));
  assert.match(fallback, /\{rootCrisis \? \(\s*<Button\s+subtle\s+danger\s+title=\{ROOT_CRISIS_TITLE\}\s+label=\{ROOT_CRISIS_LABEL\}[\s\S]{0,160}onPress=\{\(\) => router\.push\(ROOT_CRISIS\)\}\s*\/>\s*\) : \(\s*<CrisisChip \/>\s*\)\}/);
  // S-116, table procedure (program §4.4): was `\{tabLayer \? \(\s*<Recovery \/>...`. Recovery is still drawn in place when
  // the tab layer failed (recoveryInPlace(true, ...) is true, pinned below), and now also when the recovery screen itself
  // is the one that failed; the button stays everywhere else.
  assert.match(fallback, /\{recoveryHere \? \(\s*<Private>\s*<Recovery \/>\s*<\/Private>\s*\) : \(\s*<Button title=\{OPEN_RECOVERY\}/);
  assert.match(fallback, /const recoveryHere = recoveryInPlace\(tabLayer, segments, pathname\);/);
  assert.equal(recoveryInPlace(true, ["(tabs)", "today"], "/today"), true, "the tab layer failed: recovery in place");
  assert.match(net, /import Recovery from "\.\/Recovery";/);
  assert.match(net, /import \{ Private \} from "\.\/AppLock";/);
  assert.match(net, /const segments = useSegments\(\);\s*return \(\s*<Boundary\s+resetKey=\{pathname\}\s+tabLayer=\{tabLayerFailed\(root, segments\[0\]\)\}\s+rootCrisis=\{rootCrisisNeeded\(root, segments, pathname\)\}\s*>/);
  // The fallback scrolls, so drawn-in recovery never pushes Crisis off a small screen's reach.
  assert.match(fallback, /<ScrollView/);
});

test("U2.5: when the crisis list itself fails, the fallback's Crisis opens the v1.0.0 protocols, never the same list", () => {
  // The chip opens /(tabs)/or/crisis; from a fallback drawn on that path the path would not change, the net would not
  // clear and Try again would throw again, so Crisis must lead outside the failing list.
  for (const [segments, pathname] of [
    [["(tabs)", "or", "crisis"], "/or/crisis"],
    [["(tabs)", "or", "crisis"], "/or/crisis/"],
    [["(tabs)", "or", "crisis"], "/or/crisis?from=today"],
    [["(tabs)", "or", "crisis"], "/(tabs)/or/crisis"],
    [[], "/or/crisis"],
    [["(tabs)", "or", "crisis"], ""],
  ] as const) {
    assert.equal(crisisListFailed(segments, pathname), true, `${segments.join("/")} ${pathname}`);
    assert.equal(rootCrisisNeeded(false, segments, pathname), true, `a tab's net: ${pathname}`);
    assert.equal(rootCrisisNeeded(true, segments, pathname), true, `the root net: ${pathname}`);
  }
  // Everywhere else a tab's net keeps the one Crisis chip (D-74).
  for (const [segments, pathname] of [
    [["(tabs)", "or"], "/or"],
    [["(tabs)", "today"], "/today"],
    [["(tabs)", "or", "crisis", "[protocolId]"], "/or/crisis/mh"],
    [["(tabs)", "or", "tools"], "/or/tools"],
    [["tool", "[id]"], "/tool/percent"],
    [["appstore", "crisis"], "/appstore/crisis"],
    [["crisis"], "/crisis"],
  ] as const) {
    assert.equal(crisisListFailed(segments, pathname), false, pathname);
    assert.equal(rootCrisisNeeded(false, segments, pathname), false, pathname);
  }
  // The root net on a tab path is the tab layer failing, which also needs the root Crisis; on a root-stack screen
  // (including the v1.0.0 crisis list itself) it keeps the chip.
  assert.equal(rootCrisisNeeded(true, ["(tabs)", "today"], "/today"), true);
  assert.equal(rootCrisisNeeded(true, ["tool", "[id]"], "/tool/percent"), false);
  assert.equal(rootCrisisNeeded(true, ["appstore", "crisis"], ROOT_CRISIS), false);
  // The root Crisis is a different path from the chip's, so opening it clears the failed net.
  assert.notEqual(ROOT_CRISIS, fileText("features/CrisisChip.tsx").match(/CRISIS_LIST = "([^"]+)"/)?.[1]);
  assert.equal(crisisListFailed([], ROOT_CRISIS), false);
});

test("S-116: when the storage recovery screen itself fails, recovery is drawn in the fallback, never a button back to it", () => {
  // "Open storage recovery" pushes RECOVERY; from a fallback drawn on that path the path would not change and the net
  // would not clear, so the button would be a dead end.
  for (const [segments, pathname] of [
    [["(tabs)", "today", "about"], "/today/about"],
    [["(tabs)", "today", "about"], "/today/about/"],
    [["(tabs)", "today", "about"], "/today/about?from=log"],
    [["(tabs)", "today", "about"], "/today/about#data"],
    [["(tabs)", "today", "about"], RECOVERY],
    [[], "/today/about"],
    [["(tabs)", "today", "about"], ""],
  ] as const) {
    assert.equal(recoveryScreenFailed(segments, pathname), true, `${segments.join("/")} ${pathname}`);
    assert.equal(recoveryInPlace(false, segments, pathname), true, `a tab's net: ${pathname}`);
  }
  // Everywhere else a tab's net keeps the button, which opens a screen that can draw.
  for (const [segments, pathname] of [
    [["(tabs)", "today"], "/today"],
    [["(tabs)", "today", "preflight"], "/today/preflight"],
    [["(tabs)", "today", "pediatric-setup"], "/today/pediatric-setup"],
    [["(tabs)", "or"], "/or"],
    [["(tabs)", "or", "crisis"], "/or/crisis"],
    [["tool", "[id]"], "/tool/percent"],
    [["appstore", "about"], "/appstore/about"],
    [["about"], "/about"],
  ] as const) {
    assert.equal(recoveryScreenFailed(segments, pathname), false, pathname);
    assert.equal(recoveryInPlace(false, segments, pathname), false, pathname);
    assert.equal(recoveryInPlace(true, segments, pathname), true, `the tab layer failed: ${pathname}`);
  }
  // The fallback reads the route itself; the boundary's three props are unchanged.
  const fallback = net.slice(net.indexOf("function Fallback("), net.indexOf("export function SafetyNet"));
  assert.match(fallback, /const pathname = usePathname\(\);\s*const segments = useSegments\(\);\s*const recoveryHere = recoveryInPlace\(tabLayer, segments, pathname\);/);
  // The recovery screen still crashes the Today tab's own net, which keeps the one Crisis chip (D-74).
  assert.equal(rootCrisisNeeded(false, ["(tabs)", "today", "about"], "/today/about"), false);
});

test("S-116: the fallback names another tab only where a tab bar is on screen", () => {
  assert.equal(tabBarGone(false, ["(tabs)", "today"]), false, "a tab's own net leaves the bar up");
  assert.equal(tabBarGone(false, ["(tabs)", "or", "crisis"]), false);
  assert.equal(tabBarGone(true, ["(tabs)", "today"]), true, "the tab layer failed: its bar went with it");
  assert.equal(tabBarGone(false, ["tool", "[id]"]), true, "a root-stack screen has no tab bar");
  assert.equal(tabBarGone(false, ["appstore", "crisis"]), true);
  assert.equal(tabBarGone(false, []), true);
  assert.equal(fallbackText(false), FALLBACK_TEXT);
  assert.equal(fallbackText(true), FALLBACK_TEXT_ROOT);
  assert.match(FALLBACK_TEXT, /Try again, or open another tab\./);
  assert.doesNotMatch(FALLBACK_TEXT_ROOT, /another tab/i);
  // The same words otherwise: nothing else is lost when the tab clause goes.
  assert.equal(FALLBACK_TEXT_ROOT, FALLBACK_TEXT.replace(", or open another tab", ""));
  assert.match(FALLBACK_TEXT_ROOT, /Crisis protocols still open from here\. Try again\. If this keeps happening, storage recovery/);
  assert.doesNotMatch(FALLBACK_TEXT_ROOT, /exception|stack|component|render|boundary|review|claude|openai|gemini/i);
  const fallback = net.slice(net.indexOf("function Fallback("), net.indexOf("export function SafetyNet"));
  assert.match(fallback, /const text = fallbackText\(tabBarGone\(tabLayer, segments\)\);/);
  // C2.4 (T-C2.4), table procedure: was `<Txt>{text}</Txt>`; the same text, once, muted and in the middle.
  assert.equal(fallback.match(/\{text\}/g)?.length, 1);
  assert.match(fallback, /<Text style=\{\{ \.\.\.textRoles\.body, color: t\.muted,[^>]*\}\}>\s*\{text\}\s*<\/Text>/);
  assert.doesNotMatch(net, /\bFALLBACK_TEXT\b/, "the fallback never draws the tab wording unasked");
  // The browser check reads the same two texts.
  const check = readFileSync(join(__dirname, "..", "..", "scripts", "safety-net-check.js"), "utf8");
  assert.ok(check.includes(JSON.stringify(FALLBACK_TEXT_ROOT)), "the check script holds the root wording");
  assert.ok(check.includes(JSON.stringify(FALLBACK_TEXT)), "the check script holds the tab wording");
});

test("S-874: after the tab layer failed, the start path does not clear the net; every other path does", () => {
  for (const start of ["/", "", "/?from=link", "/#top", "/(tabs)", "/(tabs)/"]) {
    assert.equal(startAgain(true, start), true, `the tab layer failed: ${start}`);
    assert.equal(startAgain(false, start), false, `another screen failed, which Today can follow: ${start}`);
  }
  for (const out of [ROOT_CRISIS, "/today", "/or/crisis", "/tool/percent", "/today/about"])
    assert.equal(startAgain(true, out), false, out);
});

/**
 * The real root net (features/SafetyNet.tsx) under a small copy of what React and the router do around it, in their order
 * (traced on the web export, 27 Dec 2026):
 * - one commit draws the new path and the net's own reset together. A child that throws in it makes the net failed in that
 *   same commit; then componentDidUpdate runs, and componentDidCatch after it;
 * - a net that caught an error has unmounted the navigator, whose state is cleared: the path falls back to "/";
 * - "/" draws app/index.tsx, which leads into the tabs.
 * `broken`: the first segment of the routes that throw. `clears` counts the net's own resets.
 */
function rootNet(broken: string | null) {
  type Route = { path: string; segments: string[] };
  const START: Route = { path: "/", segments: [] }, TODAY: Route = { path: "/today", segments: ["(tabs)", "today"] };
  let route = START;
  const pushed: string[] = [];
  const bin = nativeBinary({
    present: [],
    // The largest text: the fallback draws no picture.
    fontScale: 3.571,
    given: {
      "expo-router": { usePathname: () => route.path, useSegments: () => route.segments, useRouter: () => ({ push: (to: string) => pushed.push(to) }) },
      "react-native-safe-area-context": { useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) },
      "components/ui": { Button: "Button", Heading: "Heading", Txt: "Txt", useTheme: () => palettes.light },
      "components/ui/GasMark": { GasMark: "GasMark" },
      "components/ui/Row": { ACCESSIBILITY_SCALE: 1.35 },
      "features/CrisisChip": { CrisisChip: "CrisisChip" },
      "features/AppLock": { Private: "Private" },
      "features/Recovery": { __esModule: true, default: "Recovery" },
    },
  });
  const { SafetyNet } = bin.load("features/SafetyNet");
  const drawn = () => SafetyNet({ root: true, children: "App" });
  const Net = drawn().type;
  const boundary = new Net();
  boundary.props = drawn().props;
  let state: object | null = null;
  let next: Route | null = null;
  const app = { clears: 0, broken };
  boundary.setState = (s: object) => {
    app.clears++;
    // On screen this went on until React gave up, and the page was blank.
    assert.ok(app.clears < 10, "the net clears and the tabs throw, again and again");
    state = { ...(state ?? {}), ...s };
  };
  const throwsHere = () => !!app.broken && route.segments[0] === app.broken;
  const commit = () => {
    const [props, was] = [boundary.props, boundary.state];
    if (next) route = next;
    boundary.props = drawn().props;
    boundary.state = { ...was, ...(state ?? {}) };
    next = state = null;
    const error = new Error("synthetic");
    const threw = !boundary.state.failed && throwsHere();
    if (threw) boundary.state = { ...boundary.state, ...Net.getDerivedStateFromError(error) };
    boundary.componentDidUpdate(props, was);
    if (threw) boundary.componentDidCatch(error, { componentStack: "" });
    if (threw) next = START;
    else if (!boundary.state.failed && route === START) next = TODAY;
  };
  /** Commits until nothing is left to draw. */
  const settle = () => {
    do commit();
    while (next || state);
  };
  return {
    app,
    pushed,
    start: settle,
    path: () => route.path,
    retry: () => (boundary.retry(), settle()),
    /** A route the resident opens. */
    open: (path: string, ...segments: string[]) => {
      next = { path, segments };
      settle();
    },
    /** The child throws on the route shown, with no new path. */
    crash: () => {
      const error = new Error("synthetic");
      const was = boundary.state;
      boundary.state = { ...was, ...Net.getDerivedStateFromError(error) };
      boundary.componentDidUpdate(boundary.props, was);
      boundary.componentDidCatch(error, { componentStack: "" });
    },
    failed: () => boundary.state.failed as boolean,
    sees: async () => {
      const all = await bin.render(bin.h(() => boundary.render()));
      const root = all.find((e: { props: { title?: string } }) => e.props.title === ROOT_CRISIS_TITLE);
      root?.props.onPress();
      return { types: typesOf(all), rootCrisis: !!root, button: all.some((e: { props: { title?: string } }) => e.props.title === OPEN_RECOVERY) };
    },
    close: bin.close,
  };
}

/** What must be on screen while the tab layer cannot draw: Crisis outside the tabs, and recovery here. */
async function staysWithCrisis(app: ReturnType<typeof rootNet>) {
  assert.equal(app.failed(), true, "the fallback is still there");
  const seen = await app.sees();
  assert.equal(seen.rootCrisis, true, "Crisis is the one outside the tabs");
  assert.equal(app.pushed.at(-1), ROOT_CRISIS);
  assert.ok(!seen.types.includes("CrisisChip"), "not the chip, whose list is inside the failing tabs");
  assert.ok(seen.types.includes("Recovery") && !seen.button, "recovery is drawn here, with no button into the failing tabs");
}

test("S-874: the tabs' layout throws on an ordinary start: the fallback stays, with a Crisis that works", async (t) => {
  await t.test("thrown as /today opens, then the path falls back to /", async (t) => {
    const app = rootNet("(tabs)");
    t.after(app.close);
    app.start();
    assert.deepEqual([app.path(), app.app.clears], ["/", 0], "neither /today, which threw, nor the start is a way out");
    await staysWithCrisis(app);
  });
  await t.test("caught while the path is still /, then /today, then / again", async (t) => {
    const app = rootNet("(tabs)");
    t.after(app.close);
    app.crash();
    app.open("/today", "(tabs)", "today");
    assert.deepEqual([app.path(), app.app.clears], ["/", 1], "a new path clears it once; the tabs throw again, and it holds");
    await staysWithCrisis(app);
  });
  await t.test("opened by link: caught on /today with no new path, and the address stays", async (t) => {
    const app = rootNet(null);
    t.after(app.close);
    app.start();
    app.app.broken = "(tabs)";
    app.crash();
    assert.equal(app.path(), "/today");
    await staysWithCrisis(app);
  });
  await t.test("Crisis clears it, and a later failure outside the tabs is not taken for the tabs'", async (t) => {
    const app = rootNet("(tabs)");
    t.after(app.close);
    app.start();
    app.open(ROOT_CRISIS, "appstore", "crisis");
    assert.equal(app.failed(), false, "the way out draws");
    assert.deepEqual([app.path(), app.app.clears], [ROOT_CRISIS, 1]);
    app.crash();
    const seen = await app.sees();
    assert.equal(seen.rootCrisis, false);
    assert.ok(seen.types.includes("CrisisChip"));
  });
  await t.test("Try again draws the tabs once they can draw, and holds again while they cannot", async (t) => {
    const app = rootNet("(tabs)");
    t.after(app.close);
    app.start();
    app.retry();
    assert.equal(app.app.clears, 1);
    await staysWithCrisis(app);
    app.app.broken = null;
    app.retry();
    assert.deepEqual([app.failed(), app.path(), app.app.clears], [false, "/today", 2]);
  });
});

test("S-874: a root-stack page that throws as it opens still ends on Today, not on a blank screen", async (t) => {
  const app = rootNet("tool");
  t.after(app.close);
  app.start();
  app.open("/tool/percent", "tool", "[id]");
  assert.deepEqual([app.failed(), app.path(), app.app.clears], [false, "/today", 1]);
});

test("U2.5: the crash probe throws only in a check build that was asked to, and every site is wired to a screen", () => {
  const probe = fileText("features/dev/crashProbe.ts");
  assert.match(probe, /if \(!\(__DEV__ \|\| process\.env\.EXPO_PUBLIC_GAS_CRASH_PROBE === "1"\)\) return;/);
  assert.match(probe, /\(globalThis as \{ __GAS_CRASH__\?: unknown \}\)\.__GAS_CRASH__ === site/);
  const wired: Record<(typeof CRASH_SITES)[number], string> = {
    "today-home": "app/(tabs)/today/index.tsx",
    "today-about": "app/(tabs)/today/about.tsx",
    "or-home": "app/(tabs)/or/index.tsx",
    "or-crisis": "app/(tabs)/or/crisis/index.tsx",
    tool: "app/tool/[id].tsx",
    "tabs-layout": "app/(tabs)/_layout.tsx",
  };
  assert.deepEqual([...CRASH_SITES].sort(), Object.keys(wired).sort());
  for (const [site, file] of Object.entries(wired)) {
    const src = fileText(file);
    assert.equal(src.split("crashProbe(").length - 1, 1, file);
    assert.match(src, new RegExp(`export default function \\w+\\(\\) \\{\\n  // U2\\.5 \\(S-079\\)[^\\n]*\\n  crashProbe\\("${site}"\\);`), file);
  }
  // Nothing in the app sets the site; only scripts/safety-net-check.js does, in the browser.
  for (const dir of ["app", "components", "content", "features", "services", "utils"]) {
    const walk = (d: string): string[] =>
      readdirSync(d, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? walk(join(d, e.name)) : /\.tsx?$/.test(e.name) ? [join(d, e.name)] : [],
      );
    for (const f of walk(join(__dirname, "..", dir)))
      assert.doesNotMatch(readFileSync(f, "utf8"), /__GAS_CRASH__\s*=[^=]/, f);
  }
  // No build configuration turns the probe on: release builds fold the condition to false.
  for (const f of [".env", ".env.local", ".env.production", "eas.json", "app.json"]) {
    const p = join(__dirname, "..", f);
    if (existsSync(p)) assert.doesNotMatch(readFileSync(p, "utf8"), /EXPO_PUBLIC_GAS_CRASH_PROBE/, f);
  }
  const check = readFileSync(join(__dirname, "..", "..", "scripts", "safety-net-check.js"), "utf8");
  for (const site of CRASH_SITES) assert.match(check, new RegExp(`open\\("${site}"`), site);
  assert.match(check, /takePort\(0\)/);
});
