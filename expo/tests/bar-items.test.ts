/**
 * C2.5 (T-C2.5): the items at the right of a bar as a pure list (content/barItems.ts), and the native twin that will draw
 * them (components/native/BarItems.ios.tsx). Beside crisis-chip.test.ts
 * (D-74), which pins today's React controls and is not touched:
 *   - the list has an item exactly when headerRightShown says the bar does, for every path, page and build;
 *   - Crisis is in it exactly once where D-74 allows a header Crisis, never where it does not, and never on a protocol;
 *   - it holds, in order, what the kit's own right-hand group draws.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { palettes, orDim } from "../constants/theme";
import { barItems, CRISIS_ITEM, FEEDBACK_ITEM, PREFERENCES_ITEM, type BarItemSpec } from "../content/barItems";
import { feedbackInHeader } from "../content/feedback";
import * as native from "../content/native";
import { headerCrisisOnRoot, headerPrefsOnRoot, headerRightShown } from "../content/routes";
import { Disk } from "./helpers/iosStorage";
import { common } from "./helpers/keyboardPhone";
import { nativeBinary, typesOf, wordsOf } from "./helpers/nativeBinary";
import { appStores, nodes, screen } from "./helpers/screen";
import { fileText, ROOT } from "./helpers/source";

const NOTE = { key: "note", title: "Note", icon: "square.and.pencil", iconOnly: true };
const STAR = { key: "star", title: "Save favorite", icon: "star", iconOnly: true, selected: false };

/** Every route the app has, as a path: groups dropped, an id for each parameter. */
const ROUTES = (() => {
  const walk = (dir: string): string[] =>
    readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${dir}/${e.name}`) : [`${dir}/${e.name}`]));
  const paths = walk("app")
    .filter((f) => f.endsWith(".tsx") && !/\/(_layout|\+[\w-]+)\.tsx$/.test(f))
    .map((f) => f.slice("app".length, -".tsx".length).replace(/\/\([^)]+\)/g, "").replace(/\[[^\]]+\]/g, "x").replace(/\/index$/, "") || "/");
  return [...new Set(paths)].sort();
})();
/** Paths no file names: a link's odd forms, and a page that does not exist. */
const ODD = ["", "/", "/today/", "/or/", "/OR", "/or/crisis/", "/or/crisis/mh", "/library/drug-1", "/nowhere", "/today/x/y"];
const PATHS = [...new Set([...ROUTES, ...ODD])];
const both = [false, true];
const each = (see: (o: { path: string; back: boolean; crisis: boolean; actions: BarItemSpec[]; feedback: boolean }) => void) => {
  let n = 0;
  for (const path of PATHS)
    for (const back of both)
      for (const crisis of both)
        for (const actions of [[], [STAR], [NOTE, STAR]])
          for (const feedback of both) {
            see({ path, back, crisis, actions, feedback });
            n++;
          }
  return n;
};

test("C2.5: the list has an item exactly when headerRightShown gives the bar a right-hand group, for every input", () => {
  for (const known of ["/today", "/plan", "/or", "/or/tools", "/or/crisis", "/or/crisis/x", "/log", "/library", "/library/x", "/tool/x", "/case/x", "/appstore/calculators"])
    assert.ok(ROUTES.includes(known), `${known} is one of ${ROUTES.length} routes`);
  let shown = 0;
  const n = each((o) => {
    const has = headerRightShown({ ...o, hasActions: o.actions.length > 0 });
    assert.equal(barItems(o).length > 0, has, JSON.stringify(o));
    shown += Number(has);
  });
  assert.equal(n, PATHS.length * 2 * 2 * 3 * 2);
  assert.ok(shown > 0 && shown < n, "both answers occur");
});

test("C2.5 (D-74): no Crisis item where a header Crisis is not allowed, exactly one, last, where it is", () => {
  each((o) => {
    const items = barItems(o);
    const at = items.flatMap((x, i) => (/crisis/i.test(`${x.key} ${x.title}`) ? [i] : []));
    const allowed = o.crisis && headerCrisisOnRoot(o.path);
    assert.deepEqual(at, allowed ? [items.length - 1] : [], JSON.stringify(o));
    if (allowed) assert.equal(items.at(-1), CRISIS_ITEM);
  });
  // By name: Today, OR, the Library root and the crisis list never; a protocol says no itself; the rest do.
  const crisisOn = (path: string, more: object = {}) =>
    barItems({ path, back: false, crisis: true, actions: [], feedback: true, ...more }).some((x) => x.key === "crisis");
  for (const path of ["/", "/today", "/or", "/library", "/or/crisis"]) for (const back of both) assert.equal(crisisOn(path, { back }), false, path);
  assert.equal(crisisOn("/or/crisis/mh", { back: true, crisis: false }), false);
  for (const path of ["/plan", "/log", "/or/tools", "/log/new-case", "/library/drug-1", "/tool/lidocaine", "/case/x"]) assert.equal(crisisOn(path), true, path);
  // The word, in the danger ink, with no icon.
  assert.deepEqual(CRISIS_ITEM, { key: "crisis", title: "Crisis", tint: "danger" });
});

test("C2.5 (D-80): the Feedback item is a tester build's: the testflight store build has it, the App Store build does not", () => {
  const on = (platform: string, profile: string | undefined, back = false) =>
    barItems({ path: "/plan", back, crisis: true, actions: [], feedback: feedbackInHeader({ platform, profile }) }).filter((x) => x === FEEDBACK_ITEM).length;
  // Of the two store builds, testflight alone; the builds made for one phone have it as today (S-010).
  assert.deepEqual([on("ios", "testflight"), on("ios", "production")], [1, 0]);
  assert.deepEqual([on("ios", "development"), on("ios", "preview"), on("ios", undefined), on("ios", "")], [1, 1, 0, 0]);
  assert.equal(on("web", "testflight"), 0);
  assert.equal(on("ios", "testflight", true), 0, "never beside a page's own actions");
});

test("C2.5 (S-160): nothing at all on a crisis protocol, the crisis list and Today without Feedback", () => {
  const list = (o: object) => barItems({ path: "/", back: false, crisis: true, actions: [], feedback: false, ...o });
  assert.deepEqual(list({ path: "/or/crisis/mh", back: true, crisis: false }), []);
  assert.deepEqual(list({ path: "/or/crisis", back: true, crisis: false }), []);
  assert.deepEqual(list({ path: "/today" }), []);
  assert.deepEqual(list({ path: "/" }), []);
  assert.deepEqual(list({ path: "/today", feedback: true }), [FEEDBACK_ITEM]);
});

test("C2.5: page actions keep their order and stand on a page with Back only; no two items share a key", () => {
  each((o) => {
    const items = barItems(o);
    assert.deepEqual(items.filter((x) => x === NOTE || x === STAR), o.back ? o.actions : []);
    assert.equal(items.includes(PREFERENCES_ITEM), !o.back && headerPrefsOnRoot(o.path));
    assert.equal(new Set(items.map((x) => x.key)).size, items.length);
    // An item is a word or an icon with a spoken name, never both (spike S2).
    for (const x of items as BarItemSpec[]) assert.ok(x.title.length > 0 && !!x.iconOnly === (x.icon !== undefined), x.key);
  });
  const names = (o: object) => barItems({ path: "/library/x", back: true, crisis: true, actions: [NOTE, STAR], feedback: true, ...o }).map((x) => x.title);
  assert.deepEqual(names({}), ["Note", "Save favorite", "Crisis"]);
  assert.deepEqual(names({ path: "/plan", back: false }), ["Feedback", "Preferences", "Crisis"]);
});

/** The names on the kit's own right-hand group, as Screen hands it to the bar for this page. */
function drawnGroup(t: TestContext, o: { path: string; back: boolean; crisis: boolean; actions: BarItemSpec[]; profile: string }): string[] {
  const { data } = appStores(t, new Disk());
  let options: Record<string, any> = {};
  const s = screen("components/ui/index.tsx", data, {
    ...common(),
    "expo-router": {
      useNavigation: () => ({ getState: () => undefined, isFocused: () => true, setOptions: (more: object) => (options = { ...options, ...more }) }),
      usePathname: () => o.path, useRoute: () => ({ key: "x" }), useRouter: () => ({}),
    },
    "expo-router/react-navigation": { HeaderHeightContext: { value: 0 } },
    "expo-constants": { __esModule: true, default: { expoConfig: { extra: { buildProfile: o.profile } } } },
    "features/V1Frame": { useTitleOnScroll: () => ({}) },
  }, () => {});
  const actions = o.actions.length ? o.actions.map((a) => ({ type: "Pressable", key: a.key, props: { accessibilityLabel: a.title } })) : undefined;
  s.draw("Screen", { title: "A page", back: o.back, crisis: o.crisis, actions });
  const names = options.headerRight ? nodes(options.headerRight()).map((n) => n.props.accessibilityLabel ?? n.props.title).filter(Boolean) : [];
  s.close();
  return names;
}

test("C2.5: the list is what the kit's Screen draws at the right of its bar, item for item", (t) => {
  let n = 0;
  for (const path of ["/", "/today", "/plan", "/or", "/or/tools", "/or/crisis", "/or/crisis/mh", "/log", "/library", "/library/drug-1", "/tool/lidocaine", "/case/x"])
    for (const back of both)
      for (const crisis of both)
        for (const actions of [[], [NOTE, STAR]])
          for (const profile of ["testflight", "production"]) {
            const feedback = feedbackInHeader({ platform: "ios", profile });
            assert.deepEqual(
              barItems({ path, back, crisis, actions, feedback }).map((x) => x.title),
              drawnGroup(t, { path, back, crisis, actions, profile }),
              JSON.stringify({ path, back, crisis, actions: actions.length, profile }),
            );
            n++;
          }
  assert.equal(n, 12 * 2 * 2 * 2 * 2);
});

test("C2.5: the shared icons are the kit's own symbols, and the list asks nothing of React Native", () => {
  const icons = fileText("components/ui/Icon.tsx");
  assert.ok(icons.includes(`feedback: { sf: "${FEEDBACK_ITEM.icon}"`) && icons.includes(`settings: { sf: "${PREFERENCES_ITEM.icon}"`));
  const imports = [...fileText("content/barItems.ts").matchAll(/^import .* from "([^"]+)";$/gm)].map((m) => m[1]);
  assert.deepEqual(imports, ["./routes"]);
  assert.doesNotMatch(fileText("content/routes.ts"), /^import /m);
});

// ---------- the native twin ----------

type Setting = { palette?: object; glove?: boolean; contrast?: string; reduceTransparency?: boolean; on?: boolean };
/** An iOS 26 phone of Build A with the bar items' switch on, unless a setting says otherwise. */
function barPhone({ palette = palettes.light, glove = false, contrast = "standard", reduceTransparency = false, on = true }: Setting = {}) {
  const table = { ...native.NATIVE, barItems: { ...native.NATIVE.barItems, on } };
  const bin = nativeBinary({
    present: [native.NATIVE.barItems.module],
    os: "ios",
    version: "26.2",
    given: {
      "content/native": { ...native, NATIVE: table },
      "services/data": { usePreference: (k: string) => (k === "contrast" ? contrast : undefined) },
      "components/ui/theme": { useTheme: () => palette, useGlove: () => glove },
    },
  });
  const rn = bin.importPackage("react-native") as { AccessibilityInfo: Record<string, unknown> };
  rn.AccessibilityInfo.isReduceTransparencyEnabled = () => Promise.resolve(reduceTransparency);
  return bin;
}
/** BarItems.ios.tsx on that phone. */
async function drawBar(items: readonly object[], setting?: Setting) {
  const bin = barPhone(setting);
  const tree = await bin.render(bin.h(bin.load("components/native/BarItems").BarItems, { items, children: bin.h("Text", null, "React controls") }));
  bin.close();
  return tree;
}
const buttons = (tree: Awaited<ReturnType<typeof drawBar>>) => tree.filter((n) => n.type === "native:ExpoRouterToolbarModule.RouterToolbarItemView");

test("C2.5 (spike S2): an icon item has an icon, a spoken name and no text; Crisis is the plain word, 17/600, danger ink", async () => {
  const pressed: string[] = [];
  const press = (x: BarItemSpec) => ({ ...x, onPress: () => void pressed.push(x.key) });
  const items = barItems({ path: "/library/x", back: true, crisis: true, actions: [NOTE, { ...STAR, selected: true, hint: "Keeps it on Today" }], feedback: false }).map(press);
  for (const palette of [palettes.light, palettes.dark]) {
    const tree = await drawBar(items, { palette });
    const [note, star, crisis, ...rest] = buttons(tree);
    assert.deepEqual(rest, []);
    for (const [item, icon, name] of [[note, "square.and.pencil", "Note"], [star, "star", "Save favorite"]] as const) {
      assert.deepEqual([item.props.icon, item.props.accessibilityLabel, item.props.children], [icon, name, undefined]);
      assert.equal(item.props.tintColor, undefined, "the bar's own tint");
    }
    assert.deepEqual([star.props.selected, star.props.accessibilityHint], [true, "Keeps it on Today"]);
    assert.deepEqual(
      [crisis.props.children, crisis.props.accessibilityLabel, crisis.props.variant, crisis.props.tintColor, crisis.props.style],
      ["Crisis", "Crisis", "plain", palette.danger, { fontSize: 17, fontWeight: "600" }],
    );
    assert.ok(!("icon" in crisis.props), "a word has no icon beside it");
    for (const b of buttons(tree)) assert.ok(!("separateBackground" in b.props));
    assert.equal(wordsOf(tree), "Crisis", "the one word in the bar");
  }
  for (const b of buttons(await drawBar(items))) b.props.onPress();
  assert.deepEqual(pressed, ["note", "star", "crisis"]);
  // A word is never lost: asked for its icon alone without one, an item draws its word.
  const [odd] = buttons(await drawBar([{ key: "x", title: "Done", iconOnly: true, onPress: () => {} }]));
  assert.deepEqual([odd.props.children, "icon" in odd.props], ["Done", false]);
});

test("C2.5 (S-850, craft program §3.3): the React controls under glove mode, OR-dim, increased contrast and Reduce Transparency", async () => {
  assert.deepEqual([...native.NATIVE.barItems.fallsBack].sort(), ["glove", "increasedContrast", "orDim", "reduceTransparency"]);
  const items = [{ ...CRISIS_ITEM, onPress: () => {} }];
  for (const palette of [palettes.light, palettes.dark]) assert.equal(buttons(await drawBar(items, { palette })).length, 1, "native otherwise");
  for (const [why, setting] of Object.entries({
    "glove mode": { glove: true },
    "OR-dim": { palette: orDim },
    "increased contrast": { contrast: "increased" },
    "Reduce Transparency": { reduceTransparency: true },
    "its switch off": { on: false },
  } satisfies Record<string, Setting>)) {
    const tree = await drawBar(items, setting);
    assert.deepEqual([typesOf(tree).filter((x) => x.startsWith("native:")), wordsOf(tree)], [[], "React controls"], why);
  }
  // T-C2.5 second half, table procedure: was false. The rule stands: committed on only when its simulator run has passed.
  assert.equal(native.NATIVE_BAR_ITEMS, true);
});

test("C2.5: the bar's buttons are made once for a list: drawn again with it they are the same, with a new list they are new", async () => {
  const bin = barPhone();
  const { BarItems } = bin.load("components/native/BarItems");
  const made = async (items: readonly object[]) => {
    const tree = await bin.render(bin.h(BarItems, { items, children: null }));
    return tree.find((n) => n.type === "native:ExpoRouterToolbarModule.RouterToolbarHostView")!.props.children;
  };
  const items = [NOTE, CRISIS_ITEM].map((x) => ({ ...x, onPress: () => {} }));
  const first = await made(items);
  assert.deepEqual(first.map((b: { key: string }) => b.key), ["note", "crisis"]);
  assert.ok((await made(items)) === first, "the same list");
  assert.ok((await made([...items])) !== first, "a new list");
  bin.close();
});
