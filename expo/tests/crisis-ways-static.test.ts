/**
 * C3.1 (T-C3.1, the lead's ruling of 27 Dec 2026): nothing that leads to Crisis depends on the motion engine. An engine that
 * throws the first time it draws takes down what asked for it, so every way to Crisis stands in a StaticScope and asks for
 * none; its press is the immediate dim. Here each is drawn under an engine whose every part throws, by a kit whose every
 * control asks for the engine first (as unit C3.2 makes them), then draws the real one.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { palettes } from "../constants/theme";
import { nativeBinary, wordsOf, type Drawn, type El } from "./helpers/nativeBinary";
import { fileText, ROOT } from "./helpers/source";
import { catalog, crisisEntries } from "../content/catalog";
import { v1CrisisHref, v1OnlyCrisisEntries } from "../content/crisisList";
import { leadsToCrisis } from "../content/routes";
import { startedTitle } from "../utils/crisisSteps";

const flat = (style: unknown): Record<string, any> => Object.assign({}, ...[style].flat(Infinity).filter(Boolean));
/** Every part of it throws when it is first drawn, as Reanimated's do when their native half is another version's. */
const BROKEN = {
  name: "reanimated",
  ...Object.fromEntries(["Mover", "Ink", "Fold", "Swipe"].map((part) => [part, () => { throw new Error(`the engine's ${part} threw`); }])),
};

/** An engine that draws, and with it what stands beside the control that is looked at. */
const WORKING = { name: "legacy", Mover: ({ press, children }: { press?: object; children?: unknown }) => ({ type: press ? "Control" : "View", props: { ...press, children } }) };

/** `asks`: only a control with this title asks for the broken engine (a page whose other controls are not what is looked at). */
function phone({ locked = false, path = "/plan", segments = ["(tabs)", "plan"], asks }: { locked?: boolean; path?: string; segments?: string[]; asks?: string } = {}) {
  const pushed: unknown[] = [];
  const told: Record<string, any> = {};
  let stack: Record<string, any> = {};
  const go = (to: unknown) => pushed.push(to);
  const router = { push: go, navigate: go, dismissTo: go, replace: go, back() {}, canGoBack: () => true };
  const lock = { locked, hidden: false, ready: true, canLock: true };
  const kit: Record<string, unknown> = {};
  const Stack = Object.assign((props: Record<string, any>) => ((stack = props), null), { Screen: () => null });
  const given: Record<string, unknown> = {
    "components/ui": kit,
    "services/data": { usePreference: () => "standard", useStoreSelect: () => false, useStore: () => ({ data: {}, loaded: true }), recordRecent: async () => {}, preferencesStore: {}, appLockStore: { snapshot: () => ({ data: {} }) } },
    "services/haptics": { feel: () => {} },
    "services/lockSession": { LockSession: class { snapshot = () => lock; subscribe = () => () => {}; authenticate = async () => false; } },
    "content/sharedValues": { clearWhenAway() {}, clearWhenLocked() {}, clearWhenOff() {} },
    "content/appLock": { coverScreen: () => locked, sheetCover: () => (locked ? "cover" : "none"), needsCheck: () => false, TIMEOUTS: [] },
    "components/shell/OrOriginPalette": { OrOriginPalette: ({ children }: { children: unknown }) => children },
    "components/ui/ScrollView": { ScrollView: "ScrollView" },
    "components/ui/useReducedMotion": { useReducedMotion: () => false },
    "components/ui/BarSystem": { useSystemBar: () => false, barGround: () => ({}), statusInk: () => ({}), SystemItems: "SystemItems" },
    "components/ui/useBarEdge": { useBarEdge: () => ({ edge: undefined, dragged: () => {} }) },
    "components/ui/GasMark": { GasMark: "GasMark" },
    "components/ui/StackPlace": { useAnotherUnder: () => false, useFirstPage: () => "k", useFirstInApp: () => false },
    "features/Recovery": { __esModule: true, default: "Recovery" },
    "features/V1Frame": { useTitleOnScroll: () => ({}) },
    "features/titleBottom": { useTitleLayout: () => () => {} },
    "features/KeyboardDone": { useKeyboardHeight: () => 0 },
    "features/useFieldInView": { REVEAL_MARGIN: 8, useFieldInView: () => ({ show() {}, leave() {} }), useTypedInView: () => ({}), useShowIn: () => () => {} },
    "features/NumberFields": { NumberFields: "NumberFields" },
    "features/case/usePageCase": { useCaseRouter: () => router },
    "react-native-safe-area-context": { SafeAreaView: "SafeAreaView", useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) },
    "expo-constants": { __esModule: true, default: { expoConfig: { extra: {} } } },
    "expo-router": {
      Stack, usePreventRemove: () => () => {}, useRouter: () => router, usePathname: () => path, useSegments: () => segments, useIsFocused: () => true, useRoute: () => ({ key: "k", name: "plan" }),
      useNavigation: () => ({ getParent: () => undefined, getState: () => undefined, isFocused: () => true, addListener: () => () => {}, setOptions: (o: object) => void Object.assign(told, o) }),
    },
  };
  // The largest text: the safety net's page draws no picture.
  const bin = nativeBinary({ present: [], given, fontScale: 3.571 });
  (bin.importPackage("react-native") as Record<string, unknown>).Keyboard = { dismiss() {}, metrics: () => undefined, isVisible: () => false, addListener: () => ({ remove() {} }) };
  const { useMotionEngine, MotionScopeContext } = bin.load("components/ui/StaticScope");
  const { PaletteContext, useTheme, useGlove } = bin.load("components/ui/theme");
  /** A control that asks for the engine before it draws, whatever the real one does today. */
  const asking = (name: string, real: unknown) => {
    const Asking = (props: Record<string, unknown>) => {
      const engine = useMotionEngine();
      return engine && (!asks || props.title === asks) ? bin.h((BROKEN as unknown as { Mover: unknown }).Mover, props) : bin.h(real, props);
    };
    return Object.defineProperty(Asking, "name", { value: name });
  };
  // The one pressable under every control asks too, so a control that is drawn by itself (Back, a row) is no exception.
  const pressable = bin.load("components/ui/Pressable");
  if (!asks) pressable.Pressable = asking("Pressable", pressable.Pressable);
  // So does the press of a row (PressableScale), which C3.2 draws through the engine.
  const scale = bin.load("components/ui/PressableScale");
  if (!asks) scale.PressableScale = asking("PressableScale", scale.PressableScale);
  const button = bin.load("components/ui/Button");
  const RealButton = button.Button;
  button.Button = asking("Button", RealButton);
  Object.assign(kit, {
    useTheme, useGlove, usePageWidth: () => 375, RevealContext: { Provider: "Reveal" }, Row: "Row", Button: button.Button, BAR_EDGE_INSET: 8, BarBack: bin.load("components/ui/BarBack").BarBack,
    Card: asking("Card", "Card"), Heading: asking("Heading", "Heading"), Txt: asking("Txt", "Txt"), Choice: "Choice",
  });
  const draw = (el: unknown): Promise<Drawn[]> =>
    bin.render(bin.h(PaletteContext.Provider, { value: palettes.light }, bin.h(MotionScopeContext.Provider, { value: { engine: asks ? WORKING : BROKEN, still: false } }, el)));
  return { bin, draw, pushed, told, kit, stack: () => stack };
}
/** The pressable named by these words: it dims when pressed, and it goes where it says. */
function pressed(tree: Drawn[], words: string, pushed: unknown[], to: unknown) {
  const at = tree.findIndex((n, i) => n.type === "Pressable" && (n.props.accessibilityLabel === words || wordsOf(tree.slice(i, i + 14)).startsWith(words)));
  assert.ok(at >= 0, `${words} is drawn: ${wordsOf(tree)}`);
  const { style, pressedStyle, onPress } = tree[at].props;
  const rest = flat(style).opacity ?? 1;
  assert.ok(flat(pressedStyle).opacity < rest, `${words}: a press is seen (${flat(pressedStyle).opacity} from ${rest})`);
  pushed.length = 0;
  onPress();
  assert.deepEqual(pushed, [to], words);
}
const LIST = "/(tabs)/or/crisis";

test("C3.1: the test can tell: a control outside a StaticScope takes its page down with a broken engine", async () => {
  const p = phone();
  await assert.rejects(p.draw(p.bin.h(p.kit.Button, { title: "Crisis", onPress() {} })), /the engine's Mover threw/);
});

test("C3.1: the Crisis chip (Today, the OR tab and the safety net) draws, dims and opens the list under a broken engine", async () => {
  const p = phone();
  pressed(await p.draw(p.bin.h(p.bin.load("features/CrisisChip").CrisisChip)), "Crisis scenarios", p.pushed, LIST);
});

test("C3.1: both safety nets draw every way out under a broken engine", async () => {
  // The root net over a tab layout that failed, and a tab's own net.
  for (const [root, to, label] of [[true, "/appstore/crisis", "Crisis protocols"], [false, LIST, "Crisis scenarios"]] as const) {
    const p = phone({ path: "/today", segments: ["(tabs)", "today"] });
    const { SafetyNet } = p.bin.load("features/SafetyNet");
    /** The net after a page threw: the class React would have made, with the state React would have given it. */
    const Failed = () => {
      const { type, props } = SafetyNet({ root, children: null }) as { type: any; props: object };
      const net = new type(props);
      Object.assign(net, { props, state: type.getDerivedStateFromError(new Error("a page threw")) });
      return net.render() as El;
    };
    const tree = await p.draw(p.bin.h(Failed));
    pressed(tree, label, p.pushed, to);
    assert.ok(tree.some((n) => n.type === "Pressable" && /Try again/.test(wordsOf(tree.slice(tree.indexOf(n), tree.indexOf(n) + 6)))), "Try again");
  }
});

test("C3.1: the bar over the v1.0.0 screens draws Back and Crisis under a broken engine", async () => {
  const p = phone();
  await p.draw(p.bin.h(p.bin.load("app/appstore/_layout").default));
  const options = p.stack().screenOptions({ route: { key: "k" } });
  pressed(await p.draw(p.bin.h("Bar", null, options.headerRight())), "Crisis", p.pushed, LIST);
  assert.equal(wordsOf(await p.draw(p.bin.h("Bar", null, options.headerLeft()))), "Back");
});

test("C3.1: the bar of every page draws Crisis under a broken engine", async () => {
  const p = phone({ path: "/case/x" });
  const { Screen } = p.bin.load("components/ui/index");
  // The page hands its bar its own scope, with the broken engine in it; the stack draws the bar beside the page.
  await p.draw(p.bin.h(Screen, { title: "A case", back: true }));
  pressed(await p.draw(p.bin.h("Bar", null, p.told.headerRight())), "Crisis", p.pushed, LIST);
});

test("C3.1: Crisis protocols on the lock's cover, and on a sheet's, draws under a broken engine", async () => {
  for (const part of ["AppLockCover", "GuardedSheet"]) {
    const p = phone({ locked: true });
    pressed(await p.draw(p.bin.h(p.bin.load("features/AppLock")[part], {}, "a private page")), "Crisis protocols", p.pushed, LIST);
  }
});

test("C3.1: the bar of an editor's sheet, drawn and native, draws Crisis under a broken engine", async () => {
  for (const nativeSheet of [false, true]) {
    const p = phone({ asks: "Crisis" });
    const { CaseEditorSheet } = p.bin.load("features/CaseEditorSheet");
    pressed(await p.draw(p.bin.h(CaseEditorSheet, { title: "Edit", dirty: false, nativeSheet, onCancel() {} })), "Crisis", p.pushed, LIST);
  }
});

test("C3.1: a protocol's row, wherever it stands, draws and opens the protocol under a broken engine", async () => {
  const p = phone();
  const { EntryRow } = p.bin.load("features/Discovery");
  const entry = { id: "mh", kind: "crisis", title: "Malignant hyperthermia", summary: "Dantrolene", sources: [] };
  pressed(await p.draw(p.bin.h(EntryRow, { entry, hideKind: true, flat: true })), "Malignant hyperthermia", p.pushed, { pathname: `${LIST}/[protocolId]`, params: { protocolId: "mh" } });
});

test("C3.1: Crisis protocols, a tool by its kind, is a static row by where it leads", async () => {
  const p = phone();
  const { EntryRow, entryRoute } = p.bin.load("features/Discovery");
  const entry = catalog.find((e) => e.id === "gas-crisis")!;
  assert.equal(entry.kind, "tool");
  pressed(await p.draw(p.bin.h(EntryRow, { entry, hideKind: true, flat: true })), entry.title, p.pushed, "/appstore/crisis");
  // Another tool's row is not in a scope: it asks for the engine, so the case above can tell.
  await assert.rejects(p.draw(p.bin.h(EntryRow, { entry: catalog.find((e) => e.id === "gas-calculators"), flat: true })), /the engine's Mover threw/);
  // Every entry of the catalog and every v1.0.0-only protocol, by the one rule.
  const crisis = catalog.filter((e) => leadsToCrisis(entryRoute(e))).map((e) => e.id);
  assert.deepEqual(crisis.sort(), [...crisisEntries.map((e) => e.id), "gas-crisis"].sort());
  for (const e of v1OnlyCrisisEntries) assert.ok(leadsToCrisis(v1CrisisHref(e.id)), e.id);
  for (const [href, is] of [["/or/crisis", true], ["/(tabs)/or/crisis?from=x", true], ["/appstore/crisis/or-fire", true], ["/or", false], ["/library/crisis-resource", false], [{ pathname: "/tool/[id]" }, false], [null, false]] as const)
    assert.equal(leadsToCrisis(href), is, JSON.stringify(href));
});

/** A piece of a page that is not exported, from its own source, run with what it names. */
function piece(file: string, from: string, to: string, gives: string, names: Record<string, unknown>): any {
  const text = fileText(file);
  const start = text.indexOf(from);
  const end = text.indexOf(to, start);
  assert.ok(start >= 0 && end > start, `${file}: ${from}`);
  const js = ts.transpileModule(`${text.slice(start, end)}\nreturn ${gives};`, { fileName: "x.tsx", compilerOptions: { target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.React } }).outputText;
  return new Function(...Object.keys(names), js)(...Object.values(names));
}

test("C3.1: an earlier event's row on the OR tab draws and opens its protocol under a broken engine", async () => {
  const p = phone();
  const Row = p.bin.load("components/ui/Row");
  const { StaticScope } = p.bin.load("components/ui/StaticScope");
  const startedAt = "2026-12-28T08:00:00.000Z";
  const names = {
    React: p.bin.importPackage("react"), StaticScope, RowGroup: Row.RowGroup, Row: Row.Row, crisisEntries, v1OnlyCrisisEntries, v1CrisisHref, startedTitle, active: [],
    router: { push: (to: unknown) => p.pushed.push(to) },
  };
  for (const [id, title, to] of [
    ["mh", "Malignant hyperthermia", { pathname: `${LIST}/[protocolId]`, params: { protocolId: "mh" } }],
    [v1OnlyCrisisEntries[0].id, v1OnlyCrisisEntries[0].title, v1CrisisHref(v1OnlyCrisisEntries[0].id)],
  ] as const) {
    const make = (more: object) => piece("app/(tabs)/or/index.tsx", "const earlier = events.flatMap", "const activeEvents =", "earlierEvents", { ...names, events: [{ protocol: id, startedAt }], ...more });
    pressed(await p.draw(make({})), title, p.pushed, to);
    await assert.rejects(p.draw(make({ StaticScope: "NoScope" })), /the engine's Mover threw/, "without the scope");
  }
});

test("C3.1: a favourite on Today that is a crisis page draws and opens it under a broken engine", async () => {
  const p = phone();
  const { entryRoute } = p.bin.load("features/Discovery");
  const { CrisisWay } = p.bin.load("features/CrisisWay");
  const draw = (id: string, way: unknown) => {
    const Favorites = piece("app/(tabs)/today/index.tsx", "function TodayFavorites()", "/** W-13", "TodayFavorites", {
      React: p.bin.importPackage("react"), View: "View", Button: p.kit.Button, CrisisWay: way, entryRoute, catalog,
      useRouter: () => ({ push: (to: unknown) => p.pushed.push(to) }), useLock: () => ({ locked: false }), usePreference: () => [id],
      todayFavorites: () => ({ shown: catalog.filter((e) => e.id === id), more: 0 }),
    });
    return p.draw(p.bin.h(Favorites));
  };
  pressed(await draw("mh", CrisisWay), "Malignant hyperthermia", p.pushed, { pathname: `${LIST}/[protocolId]`, params: { protocolId: "mh" } });
  pressed(await draw("gas-crisis", CrisisWay), "Crisis protocols (13)", p.pushed, "/appstore/crisis");
  await assert.rejects(draw("mh", "NoScope"), /the engine's Mover threw/, "without the scope");
  await assert.rejects(draw("gas-calculators", CrisisWay), /the engine's Mover threw/, "another favourite is not in one");
});

test("C3.1: a tool chip of a case that opens a crisis page draws and opens it under a broken engine", async () => {
  const p = phone();
  const { ToolChip } = p.bin.load("components/flow/ToolChip");
  const { CrisisWay } = p.bin.load("features/CrisisWay");
  const { entryRoute } = p.bin.load("features/Discovery");
  const { toolRoute } = p.bin.load("features/CaseTools");
  const to = { pathname: `${LIST}/[protocolId]`, params: { protocolId: "mh" } };
  const tool = (id: string) => ({ id, name: "MH", title: "Malignant hyperthermia" });
  assert.deepEqual(toolRoute(tool("mh"), "1"), to);
  // The chips on a line of the case: one the case ranked, and one added from a page of the Library.
  const chips = (way: unknown) => piece("features/CaseSections.tsx", "function libraryChip(", "/** S-642", "{ libraryChip, itemChips }", {
    React: p.bin.importPackage("react"), ToolChip, CrisisWay: way, entryRoute, toolRoute, catalog,
  });
  const go = (x: any) => p.pushed.push(x.id ? toolRoute(x) : x);
  pressed(await p.draw(chips(CrisisWay).itemChips([tool("mh")], go)), "MH", p.pushed, to);
  pressed(await p.draw(chips(CrisisWay).libraryChip({ source: "library:mh", tools: ["mh"] }, go)), "Open", p.pushed, to);
  await assert.rejects(p.draw(chips("NoScope").itemChips([tool("mh")], go)), /the engine's Mover threw/, "without the scope");
  await assert.rejects(p.draw(chips(CrisisWay).itemChips([tool("apfel")], go)), /the engine's Mover threw/, "a calculator's chip is not in one");
  // The case's own tool row.
  const only = phone();
  only.bin.load("components/flow/ToolChip");
  const { CaseTools } = only.bin.load("features/CaseTools");
  // "All tools" after the chip leads to no crisis page and asks for the engine here, so only the chips are drawn.
  const [, row] = [].concat(CaseTools({ tools: { row: [tool("mh")], more: 0 } }).props.children) as El[];
  pressed(await only.draw((row.props.children as unknown[])[0]), "MH", only.pushed, to);
});

// ------------------------------------------------------------------------------------------ every other way, by its source

const TO_CRISIS = /^\/(\(tabs\)\/)?(or|appstore)\/crisis\b/;
const NAMES = new Set(["CRISIS_LIST", "ROOT_CRISIS", "v1CrisisHref"]);
/** What may give one: where an entry or a tool leads. */
const MAY_NAME = new Set(["entryRoute", "toolRoute"]);
/**
 * What draws all it holds in a StaticScope, each checked below or above; a component by its name, or a function or const of a
 * file. SystemItems are the iPhone's own bar buttons (components/ui/BarSystem.tsx): no view of ours, so nothing of an engine.
 */
const STATIC = new Set(["StaticScope", "CrisisWay", "CoverFrame", "EntryRow", "WayRow", "SystemItems"]);
const STATIC_IN = new Set(["features/SafetyNet.tsx FallbackPage", "features/Discovery.tsx EntryRow", "app/(tabs)/or/index.tsx earlier"]);
/** Each control whose props name a crisis page, and whether it stands in something static. */
function ways(file: string, text: string): { at: string; still: boolean }[] {
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const out = new Map<string, boolean>();
  const names = (node: ts.Node) =>
    ts.isStringLiteralLike(node) || ts.isTemplateHead(node) ? TO_CRISIS.test(node.text) : ts.isIdentifier(node) && (NAMES.has(node.text) || consts.has(node.text));
  // A const that names a crisis page, or a function in one that goes there, is followed to where it is used; one that holds
  // what is drawn is not, for the controls in it are looked at themselves.
  const consts = new Set<string>();
  const some = (node: ts.Node, is: (n: ts.Node) => boolean): boolean => is(node) || !!ts.forEachChild(node, (c) => some(c, is) || undefined);
  for (let before = -1; before < consts.size; ) {
    before = consts.size;
    some(source, (n) => {
      if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.initializer && !some(n.initializer, (x) => ts.isJsxElement(x) || ts.isJsxSelfClosingElement(x)) && some(n.initializer, names)) consts.add(n.name.text);
      return false;
    });
  }
  const tagOf = (n: ts.Node) =>
    ts.isJsxElement(n) ? n.openingElement.tagName.getText() : ts.isJsxSelfClosingElement(n) || ts.isJsxOpeningElement(n) ? n.tagName.getText() : undefined;
  const visit = (node: ts.Node): void => {
    const named = names(node) || (ts.isIdentifier(node) && MAY_NAME.has(node.text));
    if (named) {
      let control: string | undefined;
      let still = false;
      for (let up: ts.Node | undefined = node.parent, inAttribute = false; up; up = up.parent) {
        if (ts.isJsxAttribute(up)) inAttribute = true;
        const tag = tagOf(up);
        if (tag && inAttribute) control ??= `${tag}:${source.getLineAndCharacterOfPosition(up.getStart()).line + 1}`;
        if (tag && STATIC.has(tag)) still = true;
        if ((ts.isFunctionDeclaration(up) || ts.isVariableDeclaration(up)) && up.name && ts.isIdentifier(up.name) && STATIC_IN.has(`${file} ${up.name.text}`)) still = true;
      }
      if (control) out.set(control, still);
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return [...out].map(([at, still]) => ({ at: `${file} ${at}`, still }));
}

test("C3.1: every control in the app that opens a crisis page stands in a StaticScope", () => {
  const files = ["app", "components", "features"].flatMap((dir) =>
    readdirSync(join(ROOT, dir), { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".tsx")).map((f) => `${dir}/${f}`));
  // The v1 list's own cards are inside their route's StaticScope (tests/static-scope.test.ts).
  const all = files.filter((f) => !/^app\/(appstore|\(tabs\)\/or)\/crisis\//.test(f)).flatMap((f) => ways(f, fileText(f)));
  assert.deepEqual(all.filter((w) => !w.still).map((w) => w.at), []);
  const found = new Set(all.map((w) => w.at.split(" ").slice(0, -1).join(" ")));
  for (const f of [
    "app/(tabs)/or/index.tsx", "app/(tabs)/today/pediatric-setup.tsx", "app/appstore/_layout.tsx", "components/ui/index.tsx",
    "features/AppLock.tsx", "features/CaseEditorSheet.tsx", "features/CrisisChip.tsx", "features/Discovery.tsx", "features/SafetyNet.tsx",
  ])
    assert.ok(found.has(f), `${f}: its way to Crisis is seen`);
  // What the walk trusts is static: the lock's frame, a protocol's row, and the fold of all protocols on the OR tab.
  assert.match(fileText("features/AppLock.tsx"), /function CoverFrame\([\s\S]*?<StaticScope>\{children\}<\/StaticScope>\s*<\/ScrollView>/);
  assert.match(fileText("features/Discovery.tsx"), /return <CrisisWay to=\{href \?\? entryRoute\(entry\)\}>\{row\}<\/CrisisWay>;/);
  assert.match(fileText("features/CrisisWay.tsx"), /return leadsToCrisis\(to\) \? <StaticScope>\{children\}<\/StaticScope> : <>\{children\}<\/>;/);
  assert.match(fileText("features/Discovery.tsx"), /function WayRow\([\s\S]*?  return \(\n    <StaticScope>\n      <PressableScale[\s\S]*?<\/PressableScale>\n    <\/StaticScope>\n  \);\n\}/);
  assert.match(fileText("features/SafetyNet.tsx"), /function Fallback\(props[^)]*\)[^{]*\{\s*return \(\s*<StaticScope>\s*<FallbackPage \{\.\.\.props\} \/>\s*<\/StaticScope>/);
  assert.match(fileText("app/(tabs)/or/index.tsx"), /<StaticScope>\s*<RowGroup>\{earlier\}<\/RowGroup>\s*<\/StaticScope>/);
  assert.equal(fileText("app/(tabs)/or/index.tsx").split("{earlier}").length, 2, "drawn there and nowhere else");
  assert.match(fileText("app/(tabs)/or/index.tsx"), /<StaticScope>\s*<Accordion title=\{`All crisis protocols/);
  for (const f of ["app/(tabs)/today/index.tsx", "app/(tabs)/or/tools.tsx", "features/CaseSections.tsx", "features/CaseTools.tsx"]) assert.ok(found.has(f), `${f}: a control that may open one is seen`);
  assert.ok(all.some((w) => /or\/index\.tsx Row:/.test(w.at)), "the earlier events' rows, by a const");
  // The walk can tell.
  for (const [line, tag] of [
    ['const href = ok ? { pathname: "/(tabs)/or/crisis/[protocolId]" } : v1CrisisHref(id); return <Row onPress={() => router.push(href)} />;', "Row"],
    ['const go = () => router.push("/or/crisis"); return <Button onPress={go} />;', "Button"],
    ['const to = "/or/crisis"; const go = () => router.push(to); return <Button onPress={go} />;', "Button"],
    ["return <ToolChip onPress={() => open(entryRoute(entry))} />;", "ToolChip"],
  ])
    assert.deepEqual(ways("a.tsx", `function A() { ${line} }`), [{ at: `a.tsx ${tag}:1`, still: false }], line);
  assert.deepEqual(ways("a.tsx", `const A = () => <Button title="Crisis" onPress={() => router.push("/(tabs)/or/crisis")} />;`), [{ at: "a.tsx Button:1", still: false }]);
  assert.deepEqual(ways("a.tsx", `const A = () => <StaticScope><Tile onPress={() => go(\`/appstore/crisis/\${id}\`)} /></StaticScope>;`), [{ at: "a.tsx Tile:1", still: true }]);
  assert.deepEqual(ways("a.tsx", `const A = () => <Row href={v1CrisisHref(id)} />;`), [{ at: "a.tsx Row:1", still: false }]);
});
