/**
 * C2.6 (T-C2.6, S-079): the splash goes once a real screen is under it: a 200 ms fade, or a cut with Reduce Motion and on
 * a crisis page. A crash at the start never waits under it. Under the fade the tabs are just there: they do not slide in.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import app from "../app.json";
import { redirectSystemPath } from "../app/+native-intent";
import { palettes } from "../constants/theme";
import { nativeSheetOn } from "../content/shell";
import { SPLASH_FADE_MS, SPLASH_MAX_MS, afterFrames, splashOptions, splashReady } from "../services/splash";
import { Disk } from "./helpers/iosStorage";
import { nativeBinary, typesOf } from "./helpers/nativeBinary";
import { DRAWN, appStores, screen } from "./helpers/screen";

const FADE = { fade: true, duration: 200 };
const CUT = { fade: false, duration: 0 };

/** The phone's frames, one at a time. */
function display(t: TestContext) {
  const g = globalThis as { requestAnimationFrame?: unknown; cancelAnimationFrame?: unknown };
  const was = [g.requestAnimationFrame, g.cancelAnimationFrame];
  t.after(() => void ([g.requestAnimationFrame, g.cancelAnimationFrame] = was));
  let due = new Map<number, () => void>();
  let id = 0;
  g.requestAnimationFrame = (f: () => void) => (due.set(++id, f), id);
  g.cancelAnimationFrame = (n: number) => void due.delete(n);
  return () => {
    const now = due;
    due = new Map();
    for (const f of now.values()) f();
  };
}

test("C2.6: the splash fades for 200 ms, and cuts with Reduce Motion and on a crisis page, 2.0 or v1.0.0", () => {
  assert.equal(SPLASH_FADE_MS, 200);
  for (const path of ["/today", "/plan", "/or", "/or/tools", "/log", "/capture", "/or/crisis-notes", "/library/crisis"]) {
    assert.deepEqual(splashOptions(false, path), FADE, path);
    assert.deepEqual(splashOptions(true, path), CUT, path);
  }
  for (const path of ["/or/crisis", "/or/crisis/mh", "/appstore/crisis", "/appstore/crisis/mh"])
    for (const reduced of [false, true]) assert.deepEqual(splashOptions(reduced, path), CUT, path);
});

test("C2.6: a screen is under the splash once preferences are read and the start route has led on", () => {
  assert.equal(splashReady(true, "/today"), true);
  assert.equal(splashReady(true, "/or/crisis"), true);
  assert.equal(splashReady(true, "/"), false);
  assert.equal(splashReady(false, "/today"), false);
  assert.equal(splashReady(false, "/"), false);
});

test("C2.6: afterFrames runs once, two frames on; cancelled before either frame it never runs", (t) => {
  const frame = display(t);
  let runs = 0;
  afterFrames(() => runs++);
  frame();
  assert.equal(runs, 0);
  frame();
  frame();
  assert.equal(runs, 1);
  for (const before of [0, 1]) {
    const cancel = afterFrames(() => runs++);
    for (let i = 0; i < before; i++) frame();
    cancel();
    for (let i = 0; i < 3; i++) frame();
    assert.equal(runs, 1, `cancelled after ${before}`);
  }
});

/** A cold start on `path`, with these preferences saved ("unread": they cannot be read), and what the phone is told. */
function launch(t: TestContext, path: string, saved: object | "unread" = {}) {
  const next = display(t);
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const disk = new Disk();
  const { data } = appStores(t, disk);
  const { key, snapshot } = data.preferencesStore;
  disk.manifest[key] = saved === "unread" ? "{" : JSON.stringify({ version: 1, data: { ...snapshot().data, ...saved } });
  const told: unknown[] = [];
  let answer!: (reduced: boolean) => void;
  const nothing = () => undefined;
  const layout = screen("app/_layout.tsx", data, {
    "react-native": {
      Platform: { OS: "ios" },
      Appearance: { setColorScheme: (scheme: string) => void told.push(scheme) },
      AccessibilityInfo: { isReduceMotionEnabled: () => new Promise((done) => (answer = done)), addEventListener: () => ({ remove() {} }) },
    },
    "expo-router": { Stack: "Stack", ThemeProvider: "ThemeProvider", usePathname: () => path, useRootNavigationState: () => ({ routes: [] }) },
    "expo-splash-screen": { preventAutoHideAsync: async () => {}, setOptions: (o: object) => void told.push(o), hide: () => void told.push("hide") },
    "components/shell/orChrome": { useOrChrome: () => ({ chrome: {} }) },
    "services/supabase": { keychain: nothing },
    "services/workspaceLog": { finishLoggedOnce: nothing },
    "features/useCaptureNote": { useCaptureNote: nothing },
    "features/useBounceGuard": { useBounceGuard: nothing },
    "features/schedule/useFeedRefresh": { useFeedRefresh: nothing },
  }, () => {});
  layout.draw();
  return {
    told,
    frame: () => (next(), layout.draw()),
    motion: async (reduced: boolean) => {
      answer(reduced);
      await new Promise((done) => setImmediate(done));
      layout.draw();
    },
    read: async () => {
      await data.preferencesStore.load();
      assert.equal(!!data.preferencesStore.snapshot().error, saved === "unread");
      layout.draw();
    },
    /** app/index.tsx leads on, as the router does it. */
    start: () => {
      const { href } = screen("app/index.tsx", data).draw().find((n) => n.type === "Redirect")!.props;
      path = href.replace("/(tabs)", "");
      layout.draw();
      return path;
    },
  };
}

for (const [who, saved, to, scheme] of [
  ["a new resident", {}, "/today", "unspecified"],
  ["a planner in dark", { use: "planner", theme: "dark" }, "/plan", "dark"],
  ["one whose preferences cannot be read", "unread", "/today", "unspecified"],
] as const)
  test(`C2.6: a cold start for ${who} fades into ${to}, after iOS is told the appearance, and never while "/" is in front`, async (t) => {
    const phone = launch(t, "/", saved);
    await phone.motion(false);
    for (let i = 0; i < 3; i++) phone.frame();
    assert.deepEqual(phone.told, [], "preferences are not read yet");
    await phone.read();
    for (let i = 0; i < 3; i++) phone.frame();
    assert.deepEqual(phone.told, [scheme], "nothing is drawn on the start route");
    assert.equal(phone.start(), to);
    phone.frame();
    assert.deepEqual(phone.told, [scheme]);
    phone.frame();
    assert.deepEqual(phone.told, [scheme, FADE, "hide"]);
    t.mock.timers.tick(SPLASH_MAX_MS);
    assert.deepEqual(phone.told, [scheme, FADE, "hide"], "the timer has nothing left to hide");
  });

/** The root stack as the real root layout draws it, with these pages open, the one in front last. */
function rootStack(t: TestContext, reduced: boolean, sheet = true) {
  const { data } = appStores(t, new Disk());
  const nothing = () => undefined;
  // Tags, not functions, so the drawing leaves them as they are.
  const Stack = { Screen: "Stack.Screen" };
  let open: string[] = [];
  const layout = screen("app/_layout.tsx", data, {
    "components/ui/MotionStack": DRAWN,
    "components/ui/theme": { PaletteContext: { Provider: "PaletteContext" }, usePreferredPalette: () => palettes.dark, useTheme: () => palettes.dark },
    "components/ui/BarSystem": { statusInk: () => ({}) },
    "components/ui/useReducedMotion": { useReducedMotion: () => reduced },
    "content/shell": { nativeSheetOn, NATIVE_SHEET: sheet },
    "expo-router": {
      Stack,
      ThemeProvider: "ThemeProvider",
      usePathname: () => "/",
      // The app's own stack sits in the router's one "__root" page (components/shell/orOrigin.ts).
      useRootNavigationState: () => ({ index: 0, routes: [{ name: "__root", state: { index: open.length - 1, routes: open.map((name) => ({ name })) } }] }),
    },
    "expo-splash-screen": { preventAutoHideAsync: async () => {}, setOptions: nothing, hide: nothing },
    "components/shell/orChrome": { useOrChrome: () => ({ chrome: {} }) },
    "services/supabase": { keychain: nothing },
    "services/workspaceLog": { finishLoggedOnce: nothing },
    "features/useCaptureNote": { useCaptureNote: nothing },
    "features/useBounceGuard": { useBounceGuard: nothing },
    "features/schedule/useFeedRefresh": { useFeedRefresh: nothing },
  });
  return (...pages: string[]) => {
    open = pages;
    const { screenOptions, children } = layout.draw().find((n) => n.type === Stack)!.props;
    return {
      children,
      screens: children.map((c: { type: unknown; props: { name: string } }) => (assert.equal(c.type, Stack.Screen), c.props.name)),
      own: (name: string) => children.find((c: { props: { name: string } }) => c.props.name === name)?.props.options,
      /** What the router gives the page in front: the stack's options, then its own. */
      front: () => ({ ...screenOptions, ...children.find((c: { props: { name: string } }) => c.props.name === pages.at(-1))?.props.options }),
    };
  };
}
const SHEET = { presentation: "formSheet", sheetGrabberVisible: true, sheetAllowedDetents: [1] };

test("C2.6: the tabs take the place of \"/\" with no push; over an open page they come with one, as every page does", (t) => {
  const draw = rootStack(t, false);
  assert.equal(draw("index").front().animation, "default");
  assert.equal(draw("(tabs)").front().animation, "none", "in the same draw that puts them there");
  for (const page of ["tool/[id]", "case/[id]", "library/[id]", "appstore", "weekly-review", "file/[id]"]) {
    assert.equal(draw(page, "(tabs)").front().animation, "default", `Crisis from ${page}, opened by a link`);
    assert.equal(draw("(tabs)", page).front().animation, "default", page);
    assert.equal(draw("(tabs)", page, "(tabs)").front().animation, "default", `Crisis from ${page}`);
    assert.equal(draw(page).front().animation, "default", `${page}, opened by a link`);
  }
});

test("C2.6: with Reduce Motion no page of the root stack is animated", (t) => {
  const draw = rootStack(t, true);
  for (const pages of [["index"], ["(tabs)"], ["case/[id]"], ["case/[id]", "(tabs)"], ["(tabs)", "case/[id]"], ["(tabs)", "case/[id]", "(tabs)"]])
    assert.equal(draw(...pages).front().animation, "none", pages.join(" > "));
});

test("C2.6: /capture keeps its sheet, or its page where there is none; the stack is given the same list until its first page is covered", (t) => {
  for (const sheet of [true, false]) {
    const draw = rootStack(t, false, sheet);
    // C3.6b (T-C3.6), table procedure: was ["capture", "(tabs)"]; Starting totals is the second sheet with a page of its own.
    // C3.6c (T-C3.6), table procedure: was without wrap-up and first-run, which are pages of their own too.
    const names = sheet ? ["capture", "starting-totals", "wrap-up", "first-run", "(tabs)"] : ["(tabs)"];
    const first = draw("(tabs)");
    const over = draw("(tabs)", "capture");
    for (const { screens, own } of [first, over]) {
      assert.deepEqual(screens, names, "the same screens, in the same order");
      assert.deepEqual(own("capture"), sheet ? SHEET : undefined);
      for (const page of ["starting-totals", "wrap-up", "first-run"]) assert.deepEqual(own(page), sheet ? SHEET : undefined, page);
    }
    assert.equal(over.front().presentation, sheet ? "formSheet" : undefined);
    assert.equal(over.front().animation, "default");
    assert.equal(draw("index").children, first.children, "MotionStack's memo holds");
    assert.equal(draw("(tabs)", "case/[id]", "(tabs)").children, over.children);
  }
});

test("C2.6: a link to a crisis page cuts two frames after preferences are read, with nothing else to wait for", async (t) => {
  for (const link of ["gas-anesthesia://or/crisis", "gas-anesthesia://or/crisis/mh", "gas-anesthesia:///crisis/mh", "rork-app://appstore/crisis/mh"])
    await t.test(link, async (t) => {
      const phone = launch(t, redirectSystemPath({ path: link, initial: true })!);
      await phone.motion(false);
      for (let i = 0; i < 3; i++) phone.frame();
      assert.deepEqual(phone.told, [], "preferences are not read yet");
      await phone.read();
      phone.frame();
      assert.deepEqual(phone.told, ["unspecified"]);
      phone.frame();
      assert.deepEqual(phone.told, ["unspecified", CUT, "hide"]);
    });
});

test("C2.6: Reduce Motion is read as the splash goes: a late answer counts, and no answer cuts", async (t) => {
  await t.test("off, between the two frames", async (t) => {
    const phone = launch(t, "/today");
    await phone.read();
    phone.frame();
    await phone.motion(false);
    phone.frame();
    assert.deepEqual(phone.told, ["unspecified", FADE, "hide"]);
  });
  await t.test("on", async (t) => {
    const phone = launch(t, "/today");
    await phone.motion(true);
    await phone.read();
    phone.frame();
    phone.frame();
    assert.deepEqual(phone.told, ["unspecified", CUT, "hide"]);
  });
  await t.test("no answer", async (t) => {
    const phone = launch(t, "/today");
    await phone.read();
    phone.frame();
    phone.frame();
    assert.deepEqual(phone.told, ["unspecified", CUT, "hide"]);
  });
});

test("C2.6: a start that never leaves \"/\" ends with the timer, at 3 s, with a cut", async (t) => {
  const phone = launch(t, "/");
  await phone.motion(false);
  await phone.read();
  t.mock.timers.tick(SPLASH_MAX_MS - 1);
  assert.deepEqual(phone.told, ["unspecified"]);
  t.mock.timers.tick(1);
  assert.deepEqual(phone.told, ["unspecified", "hide"], "no options: iOS cuts");
});

test("C2.6: a crash on the start route shows the fallback, with Crisis, at once: it takes the splash away itself", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const bin = nativeBinary({
    present: [],
    // The largest text: no picture, which is a class too.
    fontScale: 3.571,
    given: {
      "expo-router": { usePathname: () => "/", useSegments: () => [], useRouter: () => ({}) },
      "react-native-safe-area-context": { useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) },
      "components/ui": { Button: "Button", Heading: "Heading", Txt: "Txt", useTheme: () => palettes.dark },
      "components/ui/GasMark": { GasMark: "GasMark" },
      "components/ui/Row": { ACCESSIBILITY_SCALE: 1.35 },
      "features/CrisisChip": { CrisisChip: "CrisisChip" },
      "features/AppLock": { Private: "Private" },
      "features/Recovery": { default: "Recovery" },
    },
  });
  t.after(bin.close);
  let hides = 0;
  bin.load("services/splash").holdSplash(() => hides++);
  const { SafetyNet } = bin.load("features/SafetyNet");
  // The helper draws no class: the net is drawn here as React does it, before and after the child throws.
  const net = SafetyNet({ root: true, children: "Today" });
  const boundary = new net.type();
  boundary.props = net.props;
  const Net = () => boundary.render();
  await bin.render(bin.h(Net));
  assert.equal(hides, 0, "a screen that draws leaves the splash to the root layout");
  boundary.state = net.type.getDerivedStateFromError(new Error("synthetic"));
  assert.ok(typesOf(await bin.render(bin.h(Net))).includes("CrisisChip"));
  assert.equal(hides, 1);
  t.mock.timers.tick(SPLASH_MAX_MS);
  assert.equal(hides, 1);
});

test("C2.6: the splash's grounds are the light and the dark page's", () => {
  const plugin = app.expo.plugins.find((p) => p[0] === "expo-splash-screen")![1] as { backgroundColor: string; dark: { backgroundColor: string } };
  assert.equal(app.expo.splash.backgroundColor, palettes.light.bg);
  assert.equal(plugin.backgroundColor, palettes.light.bg);
  assert.equal(plugin.dark.backgroundColor, palettes.dark.bg);
});
