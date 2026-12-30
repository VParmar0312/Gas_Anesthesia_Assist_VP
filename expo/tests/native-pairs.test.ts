/**
 * C1.1 (T-C1.1, craft design rule 11): the pairs of components/native. Each is imported and drawn as an iPhone binary
 * that lacks one native module would run it (tests/helpers/nativeBinary.ts: the registry throws for an absent name,
 * and the native packages' own source files run against it). Without its module, or with its switch off, a pair draws
 * its React twin and never loads the package; with the module and the switch, it draws the native view, so the test
 * can tell the two apart.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import * as native from "../content/native";
import { NATIVE, nativeFeatures, type NativeEntry, type NativeFeature } from "../content/native";
import { orDim, palettes } from "../constants/theme";
import { nativeBinary, typesOf, wordsOf, PACKAGES, type Drawn } from "./helpers/nativeBinary";

const root = join(__dirname, "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");
const ALL = nativeFeatures.map((f) => NATIVE[f].module);
const without = (module: string) => ALL.filter((m) => m !== module);
const OFF = Object.fromEntries(nativeFeatures.map((f) => [f, { ...NATIVE[f], on: false }])) as unknown as Record<NativeFeature, NativeEntry>;
const ON = Object.fromEntries(nativeFeatures.map((f) => [f, { ...NATIVE[f], on: true }])) as unknown as Record<NativeFeature, NativeEntry>;

type Pair = {
  name: "Glass" | "KeepAwake" | "BarItems" | "PreviewLink" | "DateField";
  feature: NativeFeature;
  /** The package its iPhone file loads after the lookup; null for expo-router, which is in every binary. */
  loads: string | null;
  /** The native views it draws when it is on. */
  views: string[];
  props: (h: ReturnType<typeof nativeBinary>["h"]) => Record<string, unknown>;
};
const noop = () => {};
const PAIRS: Pair[] = [
  {
    name: "Glass",
    feature: "glass",
    loads: "expo-glass-effect",
    views: ["native:ExpoGlassEffect.GlassView"],
    props: (h) => ({ opaque: { backgroundColor: "#FFFFFF" }, children: h("Text", null, "Saved") }),
  },
  { name: "KeepAwake", feature: "keepAwake", loads: "expo-keep-awake", views: [], props: () => ({ tag: "in-room" }) },
  {
    name: "BarItems",
    feature: "barItems",
    loads: null,
    views: ["native:ExpoRouterToolbarModule.RouterToolbarHostView", "native:ExpoRouterToolbarModule.RouterToolbarItemView"],
    props: (h) => ({ items: [{ title: "Crisis", onPress: noop }], children: h("Text", null, "React Crisis button") }),
  },
  {
    name: "PreviewLink",
    feature: "previewLink",
    loads: null,
    views: ["native:ExpoRouterNativeLinkPreview.NativeLinkPreviewView", "native:ExpoRouterNativeLinkPreview.LinkPreviewNativeActionView"],
    props: (h) => ({ href: "/library/x", privateRow: false, preview: true, actions: [{ title: "Open", onPress: noop }], children: h("Text", null, "A library row") }),
  },
  {
    name: "DateField",
    feature: "dateField",
    loads: "@expo/ui/swift-ui",
    views: ["native:ExpoUI.HostView", "native:ExpoUI.DatePickerView"],
    props: (h) => ({ label: "Case date", value: new Date(2026, 11, 25), onChange: noop, children: h("Text", null, "React date control") }),
  },
];

type Setting = { present: readonly string[]; on?: boolean; os?: "ios" | "web" | "android"; version?: string; palette?: object; glove?: boolean; contrast?: string };
// C2.5 (T-C2.5), table procedure: `on: false` was the registry as it is; a pair's switch may be on there now, so all are put off.
/** A binary with the app's settings as given; `on` puts every build switch on or off, whatever each is today. */
const binary = ({ present, on = true, os = "ios", version = "26.2", palette = palettes.light, glove = false, contrast = "standard" }: Setting) =>
  nativeBinary({
    present,
    os,
    version,
    given: {
      "content/native": { ...native, NATIVE: on ? ON : OFF },
      "services/data": { usePreference: (k: string) => (k === "contrast" ? contrast : undefined) },
      "components/ui/theme": { useTheme: () => palette, useGlove: () => glove },
    },
  });
/** Imports the pair's file for that platform and draws it. */
async function drawPair(pair: Pair, setting: Setting, more: Record<string, unknown> = {}) {
  const bin = binary(setting);
  const part = bin.load(`components/native/${pair.name}`)[pair.name];
  const tree = await bin.render(bin.h(part, { ...pair.props(bin.h), ...more }));
  return { bin, tree };
}
/** What the twin alone draws, with no native module at all. */
async function drawTwin(pair: Pair): Promise<Drawn[]> {
  const bin = binary({ present: [] });
  return bin.render(bin.h(bin.load("components/native/twins")[`${pair.name}Twin`], pair.props(bin.h)));
}
const nativeViews = (tree: Drawn[]) => typesOf(tree).filter((t) => t.startsWith("native:"));

test("C1.1: the mock binary throws as the packages do: each Build A package cannot be imported without its module", () => {
  const needs: Record<string, string> = {
    "expo-glass-effect": "ExpoGlassEffect",
    "expo-keep-awake": "ExpoKeepAwake",
    "expo-image": "ExpoImage",
    "expo-sharing": "ExpoSharing",
    "expo-store-review": "ExpoStoreReview",
    "@expo/ui/swift-ui": "ExpoUI",
  };
  assert.deepEqual(Object.keys(PACKAGES).sort(), Object.keys(needs).sort());
  for (const [pkg, module] of Object.entries(needs)) {
    assert.throws(() => nativeBinary({ present: without(module) }).importPackage(pkg), new RegExp(`'${module}'`), `${pkg} without ${module}`);
    assert.throws(() => nativeBinary({ present: [] }).importPackage(pkg), /Cannot find native/, `${pkg} in an empty binary`);
    const whole = nativeBinary({ present: ALL });
    assert.ok(Object.keys(whole.importPackage(pkg)).length > 0, `${pkg} loads when ${module} is there`);
  }
  const bin = nativeBinary({ present: ["ExpoSharing"] });
  assert.equal(bin.registry.requireOptionalNativeModule("ExpoImage"), null);
  assert.notEqual(bin.registry.requireOptionalNativeModule("ExpoSharing"), null);
  assert.throws(() => bin.registry.requireNativeModule("ExpoImage"), /Cannot find native module 'ExpoImage'/);
  assert.throws(() => bin.registry.requireNativeView("ExpoUI", "DatePickerView"), /no native module 'ExpoUI'/);
  assert.equal(bin.registry.requireNativeView("ExpoSharing", "X"), "native:ExpoSharing.X");
});

test("C1.1: every pair has a plain file and an iPhone file, and no file asks for a native package before the lookup", () => {
  const files = readdirSync(join(root, "components", "native")).sort();
  assert.deepEqual(files, [
    ...PAIRS.flatMap((p) => [`${p.name}.ios.tsx`, `${p.name}.tsx`]),
    "optional.ts",
    "twins.tsx",
    "useNativeOn.ts",
  ].sort());
  const packages = /from\s+["'](expo-glass-effect|expo-keep-awake|expo-image|expo-sharing|expo-store-review|@expo\/ui[^"']*|react-native-reanimated|react-native-worklets)["']/;
  for (const f of files) {
    const text = read(`components/native/${f}`);
    // `import type` is erased; `typeof import("…")` is a type. A value import at the top of a file would run the package.
    const values = text.split("\n").filter((l) => /^\s*(import|export)\b/.test(l) && !/^\s*(import|export) type\b/.test(l));
    for (const line of values) assert.doesNotMatch(line, packages, `${f}: ${line}`);
    assert.doesNotMatch(text, /await import\(/, f);
  }
  for (const p of PAIRS) {
    assert.match(read(`components/native/${p.name}.tsx`), new RegExp(`^export \\{ ${p.name}Twin as ${p.name}, [^}]*\\} from "\\./twins";$`, "m"));
    const ios = read(`components/native/${p.name}.ios.tsx`);
    assert.match(ios, new RegExp(`const on = useNativeOn\\("${p.feature}"\\);`), `${p.name} asks content/native.ts`);
    assert.match(ios, new RegExp(`<${p.name}Twin \\{\\.\\.\\.props\\} />`), `${p.name} draws its twin`);
    if (p.loads) {
      const at = ios.indexOf(`require("${p.loads}")`);
      assert.ok(at > 0, `${p.name} loads ${p.loads}`);
      assert.match(ios, new RegExp(`optional\\(NATIVE\\.${p.feature}\\.module, \\(\\) => require\\("${p.loads.replace("/", "\\/")}"\\)`), `${p.name}: behind the lookup`);
      assert.equal(ios.split(`require(`).length, 2, `${p.name}: one require`);
    } else assert.doesNotMatch(ios, /require\(/, p.name);
  }
  // The lookup comes first: the package is loaded only when the registry has the module.
  assert.match(read("components/native/optional.ts"), /lib = requireOptionalNativeModule\(module\) != null \? load\(\) : null;/);
  assert.doesNotMatch(read("components/native/twins.tsx"), /from "expo"|require\(/);
});

test("C1.1: each pair, imported and drawn in a binary without each native module in turn, does not throw", async () => {
  let drawn = 0;
  for (const pair of PAIRS) {
    const twin = await drawTwin(pair);
    const own = NATIVE[pair.feature].module;
    for (const missing of ALL) {
      const { bin, tree } = await drawPair(pair, { present: without(missing) });
      drawn++;
      if (missing === own) {
        // Its own module is not in this binary: the twin, and the package's files never ran.
        assert.deepEqual(tree, twin, `${pair.name} without ${missing} draws its twin`);
        assert.deepEqual(nativeViews(tree), [], `${pair.name} without ${missing}`);
        assert.deepEqual(bin.imported, [], `${pair.name} without ${missing} loads no package`);
        assert.deepEqual(bin.calls, [], `${pair.name} without ${missing} calls no module`);
      } else {
        // Another module is missing: this pair is whole, and draws the native surface.
        assert.deepEqual([...new Set(nativeViews(tree))], pair.views, `${pair.name} without ${missing}`);
        assert.deepEqual(bin.imported, pair.loads ? [pair.loads] : [], `${pair.name} without ${missing}`);
      }
      bin.close();
    }
    // A binary made before Build A: no module of the list at all.
    const { bin, tree } = await drawPair(pair, { present: [] });
    assert.deepEqual(tree, twin, `${pair.name} in an empty binary`);
    assert.deepEqual(bin.imported, []);
    drawn++;
  }
  assert.equal(drawn, PAIRS.length * (ALL.length + 1));
});

test("C1.1: with its switch off a pair draws its twin and loads nothing, module or not", async () => {
  for (const pair of PAIRS)
    for (const present of [ALL, []]) {
      const twin = await drawTwin(pair);
      const { bin, tree } = await drawPair(pair, { present, on: false });
      assert.deepEqual(tree, twin, pair.name);
      assert.deepEqual(bin.imported, [], pair.name);
      assert.deepEqual(bin.calls, [], pair.name);
    }
});

test("C1.1: the plain file is the twin on the web and Android, where nothing native is asked for", async () => {
  for (const pair of PAIRS)
    for (const os of ["web", "android"] as const) {
      const twin = await drawTwin(pair);
      const bin = binary({ present: ALL, os });
      const file = bin.load(`components/native/${pair.name}`);
      assert.equal(file[pair.name], bin.load("components/native/twins")[`${pair.name}Twin`], `${pair.name} on ${os} is the twin itself`);
      assert.deepEqual(await bin.render(bin.h(file[pair.name], pair.props(bin.h))), twin);
      assert.deepEqual(bin.imported, []);
    }
});

test("C1.1: the twins draw what the caller handed over", async () => {
  const words = async (name: Pair["name"]) => wordsOf(await drawTwin(PAIRS.find((p) => p.name === name)!));
  assert.equal(await words("Glass"), "Saved");
  assert.equal(await words("KeepAwake"), "");
  assert.equal(await words("BarItems"), "React Crisis button");
  assert.equal(await words("PreviewLink"), "A library row");
  assert.equal(await words("DateField"), "React date control");
  const glass = await drawTwin(PAIRS[0]);
  assert.deepEqual(glass[0].props.style, [undefined, { backgroundColor: "#FFFFFF" }], "the opaque ground is the last style");
  const link = await drawTwin(PAIRS[3]);
  assert.deepEqual([link[0].type, link[0].props.href, link[0].props.asChild], ["Link", "/library/x", true]);
});

test("C1.1 (spike S5): glass is drawn in the light appearance on iOS 26 only; the opaque twin everywhere else", async () => {
  const glass = PAIRS[0];
  const twin = await drawTwin(glass);
  const on = await drawPair(glass, { present: ALL });
  assert.deepEqual(nativeViews(on.tree), ["native:ExpoGlassEffect.GlassView"]);
  assert.deepEqual([on.tree[0].props.glassEffectStyle, on.tree[0].props.colorScheme], ["regular", "light"]);
  assert.ok(!("opaque" in on.tree[0].props), "the twin's ground is not handed to the native view");
  for (const [why, setting] of Object.entries({
    dark: { palette: palettes.dark },
    "OR-dim": { palette: orDim },
    "glove mode": { glove: true },
    "increased contrast": { contrast: "increased" },
    "iOS 18": { version: "18.6" },
  } satisfies Record<string, Partial<Setting>>)) {
    const { bin, tree } = await drawPair(glass, { present: ALL, ...setting });
    assert.deepEqual(tree, twin, why);
    assert.deepEqual(bin.imported, [], `${why}: the package is not loaded`);
  }
});

test("C1.1: KeepAwake holds the screen on only when it is on and the module is there, and lets go when it leaves", async () => {
  const pair = PAIRS[1];
  const on = await drawPair(pair, { present: ALL });
  assert.deepEqual(on.bin.calls, ["ExpoKeepAwake.activate(in-room)"]);
  on.bin.close();
  assert.deepEqual(on.bin.calls, ["ExpoKeepAwake.activate(in-room)", "ExpoKeepAwake.deactivate(in-room)"]);
  const absent = await drawPair(pair, { present: without("ExpoKeepAwake") });
  absent.bin.close();
  assert.deepEqual(absent.bin.calls, []);
});

test("C1.1 (spike S4): a private row is always the plain link; a link with nothing to peek at is plain too", async () => {
  const pair = PAIRS[3];
  const twin = await drawTwin(pair);
  assert.deepEqual((await drawPair(pair, { present: ALL }, { privateRow: true })).tree, twin);
  // Closed by default: with the prop left out (a caller that slipped past the type), there is no peek and no menu.
  const leftOut = await drawPair(pair, { present: ALL }, { privateRow: undefined });
  assert.deepEqual(nativeViews(leftOut.tree), [], "the prop left out draws no native peek or menu");
  assert.deepEqual(leftOut.tree, twin, "the prop left out draws the plain link");
  // Only an explicit false draws them.
  assert.deepEqual([...new Set(nativeViews((await drawPair(pair, { present: ALL }, { privateRow: false })).tree))], pair.views);
  // The type makes every caller state it.
  assert.match(read("components/native/twins.tsx"), /^  privateRow: boolean;$/m);
  assert.match(read("components/native/PreviewLink.ios.tsx"), /privateRow !== false/);
  assert.deepEqual((await drawPair(pair, { present: ALL }, { preview: false, actions: [] })).tree, twin);
  const menuOnly = await drawPair(pair, { present: ALL }, { preview: false });
  assert.deepEqual([...new Set(nativeViews(menuOnly.tree))], ["native:ExpoRouterNativeLinkPreview.LinkPreviewNativeActionView"]);
  assert.doesNotMatch(read("components/native/PreviewLink.ios.tsx"), /AppleZoom|withAppleZoom/, "no zoom transition (S4: no-go)");
});

test("C1.1: two files of the app draw a native pair, the bar's (C2.5) and the results' menu (C3.5), and the kit never reaches the folder", () => {
  const walk = (dir: string): string[] =>
    readdirSync(join(root, dir), { withFileTypes: true }).flatMap((e) =>
      e.isDirectory() ? walk(`${dir}/${e.name}`) : /\.tsx?$/.test(e.name) ? [`${dir}/${e.name}`] : [],
    );
  const users = ["app", "features", "services", "content", "utils", "constants", "components/ui", "components/flow", "components/shell"]
    .flatMap(walk)
    .filter((f) => /components\/native|["']\.\.?\/native\//.test(read(f)));
  // C2.5 (T-C2.5), table procedure: was []; the shell installs the bar's items, and the kit asks its own context.
  // C3.5 (T-C3.5), table procedure: was the bar's alone; the shell installs the menu of the Library's results the same way.
  assert.deepEqual(users.sort(), ["components/shell/RowMenu.ios.tsx", "components/shell/SystemBar.ios.tsx"]);
  assert.deepEqual(users.filter((f) => f.startsWith("components/ui/")), []);
});
