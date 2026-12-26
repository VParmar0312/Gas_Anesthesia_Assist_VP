/**
 * C2.3 (T-C2.3): Notice in three tones with no leading bar, and Panel on one ground with its mark on the title's first line.
 * The kinds of every notice are listed in tests/colour-meaning.test.ts; scripts/notice-count.js counts the amber ones drawn.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { AX1, increasedContrast, orDim, palettes, type Palette } from "../constants/theme";
import { fileText } from "./helpers/source";
import { nativeBinary, type Drawn } from "./helpers/nativeBinary";
import { Disk } from "./helpers/iosStorage";
import { appStores, screen, textSize } from "./helpers/screen";

const ROOT = join(__dirname, "..");
/** Row's: from here a row's icon, and a notice's mark, stands above the words. */
const ACCESSIBILITY_SCALE = Number(fileText("components/ui/Row.tsx").match(/export const ACCESSIBILITY_SCALE = ([\d.]+);/)![1]);
const walk = (dir: string): string[] =>
  readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(`${dir}/${e.name}`) : e.name.endsWith(".tsx") ? [`${dir}/${e.name}`] : [],
  );
const SCREENS = ["app", "components", "features"].flatMap(walk);
const flat = (f: string) => fileText(f).replace(/\s+/g, " ");
const SIX: [string, Palette][] = [
  ["light", palettes.light],
  ["dark", palettes.dark],
  ["OR-dim", orDim],
  ["increased light", increasedContrast(palettes.light)],
  ["increased dark", increasedContrast(palettes.dark)],
  ["increased OR-dim", increasedContrast(orDim)],
];

type Props = Record<string, unknown>;
/** A kit part as an iPhone draws it, in a palette, on a crisis route or not. `inside` is what it holds. */
async function draw(file: string, name: string, props: Props, on: { palette?: Palette; crisis?: boolean; fontScale?: number; inside?: (load: (f: string) => any, h: any) => unknown } = {}) {
  const { palette = palettes.light, crisis = false, fontScale = 1, inside } = on;
  const bin = nativeBinary({
    present: ["SymbolModule"],
    fontScale,
    given: {
      "services/data": { usePreference: () => "standard", useStoreSelect: () => false, preferencesStore: {} },
      "services/haptics": { feel: () => {} },
    },
  });
  const Part = bin.load(file)[name];
  const { CrisisLook } = bin.load("components/ui/Card");
  const { PaletteContext } = bin.load("components/ui/theme");
  const held = inside ? inside(bin.load, bin.h) : "Words";
  const tree = await bin.render(
    bin.h(PaletteContext.Provider, { value: palette }, bin.h(CrisisLook.Provider, { value: crisis }, bin.h(Part, props, ...[held].flat()))),
  );
  bin.close();
  return tree as Drawn[];
}
const styleOf = (n: Drawn): Record<string, any> => Object.assign({}, ...[n.props.style].flat(4).filter(Boolean));
const notice = async (props: Props, on = {}) => {
  const tree = await draw("components/ui/Appear", "Notice", props, on);
  return { box: styleOf(tree[0]), alert: tree[0].props.accessibilityRole, marks: tree.filter((n) => n.type === "SymbolView").map((n) => [n.props.name, n.props.tintColor]) };
};

test("C2.3: a note, a caution and an error differ by fill and by mark, with no leading bar, in six palettes", async () => {
  for (const [name, p] of SIX) {
    const note = await notice({}, { palette: p });
    const caution = await notice({ caution: true }, { palette: p });
    const error = await notice({ error: true }, { palette: p });
    assert.deepEqual([note.box.backgroundColor, caution.box.backgroundColor, error.box.backgroundColor], [p.raised, p.tones.amber.fill, p.tones.rose.fill], name);
    assert.deepEqual(note.marks, [["info.circle", p.muted]], `${name}: a note`);
    assert.deepEqual(caution.marks, [["exclamationmark.circle", p.tones.amber.ink]], `${name}: a caution`);
    assert.deepEqual(error.marks, [["exclamationmark.octagon", p.tones.rose.ink]], `${name}: an error`);
    for (const n of [note, caution, error]) {
      assert.ok(!("borderLeftWidth" in n.box), `${name}: no bar`);
      assert.deepEqual([n.box.borderWidth, n.box.borderColor], [p.containerEdge, p.line], `${name}: the palette's edge`);
    }
    assert.deepEqual([note.alert, caution.alert, error.alert], [undefined, undefined, "alert"], `${name}: only an error is an alert`);
  }
  // Why the mark is needed: OR-dim gives the three one fill.
  assert.equal(new Set([orDim.raised, orDim.tones.amber.fill, orDim.tones.rose.fill]).size, 1);
});

test("C2.3: a notice can leave out a note's or an error's mark, never a caution's, and only three do", async () => {
  assert.deepEqual((await notice({ glyph: false })).marks, []);
  assert.deepEqual((await notice({ glyph: false, error: true })).marks, []);
  assert.equal((await notice({ glyph: false, caution: true })).marks.length, 1);
  const without = SCREENS.flatMap((f) => (flat(f).match(/<Notice\b[^>]*glyph=\{[^}]*\}[^>]*>/g) ?? []).map((tag) => `${f} ${tag}`));
  assert.deepEqual(without.sort(), [
    // Undo stands in it, in the pinned footer.
    "app/my-checklists/[id].tsx <Notice appear glyph={false}>",
    "app/catalogue.tsx <Notice glyph={false}>",
    // The pinned short form at large text; the whole notice, with its mark, is over the lists (S-733).
    "features/log/QuickLog.tsx <Notice error appear glyph={false}>",
    // A calculator's pinned tray, whose height is capped, at the sizes the mark would stand above the words (below).
    "features/ToolPanel.tsx <Notice error glyph={marked}>",
  ].sort());
});

test("C2.3: a calculator's error keeps its mark except in the pinned tray from the size at which the mark stands above the words", async (t) => {
  const { data } = appStores(t, new Disk());
  t.after(() => void (textSize.scale = 1));
  const colours: any = new Proxy({}, { get: () => colours });
  const kit = { useRevealInScreen: () => () => {}, useScreenPlace: () => ({ toTop: () => {} }), useTheme: () => colours, useRoleStyle: () => ({}) };
  const marked = (scale: number, pin: boolean) => {
    textSize.scale = scale;
    const s = screen("features/ToolPanel.tsx", data, {
      "components/ui": new Proxy(kit, { get: (o: any, k) => o[k] ?? k }),
      "components/ui/Row": { ACCESSIBILITY_SCALE },
      "features/KeyboardDone": { useKeyboardHeight: () => 0 },
    });
    const draw = () => s.draw("ToolPanel", { id: "percent", prefill: {}, answered: {}, pin });
    const field = () => draw().find((n) => n.type === "Field")!.props;
    field().onChange("500");
    assert.equal(draw().filter((n) => n.type === "Notice" && n.props.error).length, 0, "no error while typing");
    field().onBlur();
    const errors = draw().filter((n) => n.type === "Notice" && n.props.error);
    assert.deepEqual(errors.map((n) => n.props.children), ["Concentration: enter 0.00001–100 % w/v."]);
    return errors[0].props.glyph;
  };
  // Just under the size the mark stands beside the words, on their first line: Row's own rule.
  assert.deepEqual([1, ACCESSIBILITY_SCALE - 0.01].map((k) => marked(k, true)), [true, true], "in the tray, beside the words");
  assert.deepEqual([ACCESSIBILITY_SCALE, 2, 3.571].map((k) => marked(k, true)), [false, false, false], "in the tray, stacked");
  assert.deepEqual([1, ACCESSIBILITY_SCALE, 3.571].map((k) => marked(k, false)), [true, true, true], "in the sheet over a case, which scrolls");
});

test("C2.3: on the crisis routes, and nowhere else, a notice keeps its bar and its fill and gains no mark", async () => {
  const p = palettes.light;
  const look = async (props: Props) => {
    const n = await notice(props, { crisis: true });
    return [n.box.borderLeftWidth, n.box.borderLeftColor, n.box.backgroundColor, n.box.borderWidth, n.marks.length];
  };
  assert.deepEqual(await look({ caution: true }), [3, p.warning, p.tones.amber.fill, undefined, 1]);
  assert.deepEqual(await look({ error: true }), [3, p.danger, p.tones.rose.fill, undefined, 0]);
  assert.deepEqual(await look({}), [3, p.tones.slate.ink, p.tones.slate.fill, undefined, 0]);
  assert.deepEqual(SCREENS.filter((f) => /<CrisisLook\.Provider value>/.test(fileText(f))).sort(), [
    "app/(tabs)/or/crisis/[protocolId].tsx",
    "app/(tabs)/or/crisis/index.tsx",
    "app/appstore/crisis/[protocolId].tsx",
  ]);
});

test("C2.3: a Card's bar leaves slate, which says nothing, and stays on the four tones that say something", async () => {
  const bar = async (tone: string, crisis = false) => {
    const tree = await draw("components/ui/Card", "Card", { tone }, { crisis });
    return [styleOf(tree[0]).paddingLeft, tree.some((n) => styleOf(n).width === 4)];
  };
  assert.deepEqual(await bar("slate"), [undefined, false]);
  for (const tone of ["green", "blue", "amber", "rose"]) assert.deepEqual(await bar(tone), [20, true], tone);
  assert.deepEqual(await bar("slate", true), [20, true], "a crisis page's slate card is as it was");
});

test("C2.3: a Panel is one ground, its mark and chevron level with the title's first line", async () => {
  const p = palettes.light;
  const at = async (tone: string, more: Props = {}) => draw("components/ui/clinical", "Panel", { title: "Dose", tone, icon: "pill", ...more });
  const grounds = (tree: Drawn[]) => tree.map((n) => styleOf(n).backgroundColor).filter(Boolean);
  assert.deepEqual(grounds(await at("slate", { subtitle: "Adults" })), [p.surface]);
  const ink = async (tone: string) => (await at(tone)).find((n) => n.type === "SymbolView")!.props.tintColor;
  assert.deepEqual([await ink("slate"), await ink("amber"), await ink("rose")], [p.text, p.tones.amber.ink, p.tones.rose.ink]);
  // Both marks stand in a box as tall as the title's line, at the head's top, so a subtitle under the title moves neither.
  const boxes = (await at("slate", { subtitle: "Adults", collapsible: true, glance: "First line" })).filter((n) => styleOf(n).height === 26);
  assert.equal(boxes.length, 2);
  // The head is the control, at least 44 pt tall, and says whether it is open.
  const [head] = (await at("slate", { collapsible: true })).filter((n) => n.props.accessibilityRole === "button");
  assert.equal(head.props["aria-expanded"], false);
});

test("C2.3 (papercuts-c2r 16): a panel adds no space over a first row, and what holds no rows keeps 12 and 16", async () => {
  /** The space under the head, and under the body. */
  const space = async (inside: (load: (f: string) => any, h: any) => unknown) => {
    const tree = await draw("components/ui/clinical", "Panel", { title: "Tools" }, { inside });
    const [, head] = tree;
    const body = tree.find((n) => styleOf(n).gap === 12 && styleOf(n).paddingHorizontal === 16 && !("paddingTop" in styleOf(n)))!;
    return [styleOf(head).paddingBottom, styleOf(body).paddingBottom];
  };
  const rows = (load: (f: string) => any, h: any) => h(load("components/ui/clinical").PanelRows, { key: "rows" }, h("View", { key: "a" }), h("View", { key: "b" }));
  assert.deepEqual(await space((load, h) => rows(load, h)), [0, 4]);
  assert.deepEqual(await space((_, h) => h("Text", { key: "t" }, "Words")), [12, 16]);
  assert.deepEqual(await space((load, h) => [h("Text", { key: "t" }, "Words"), rows(load, h)]), [12, 4]);
});

test("C2.3: from AX1, where the title is a row title's size, a line and 12 pt stand between it and the first row", async () => {
  const p = palettes.light;
  const at = async (fontScale: number, props: Props, first: "PanelRows" | "Text" = "PanelRows") => {
    const inside = (load: (f: string) => any, h: any) =>
      h(first === "Text" ? "Text" : load("components/ui/clinical").PanelRows, { key: "rows", bleed: 16 }, h("View", { key: "a" }), h("View", { key: "b" }));
    const tree = await draw("components/ui/clinical", "Panel", { title: "Airway", ...props }, { fontScale, inside });
    const lines = tree.map(styleOf).filter((s) => s.backgroundColor === p.separator).map((s) => [s.height, s.marginLeft, s.marginRight + 0]);
    return [styleOf(tree[1]).paddingBottom, lines];
  };
  const between = [1, 0, -16];
  assert.deepEqual(await at(1.3, {}), [0, [between]], "below AX1 only the line between the two rows");
  // From the title's leading edge to where the rows' own lines end.
  for (const scale of [AX1, 3.571]) assert.deepEqual(await at(scale, {}), [12, [[1, 16, 0], between]], `at ${scale}`);
  assert.deepEqual(await at(3.571, {}, "Text"), [12, []], "no rows, no line");
  assert.deepEqual(await at(3.571, { collapsible: true }), [16, []], "a closed panel shows neither");
});

test("C2.3 (D-86): two panels fold, as before, and none that holds a dose, a tool or a caution", () => {
  const folds = SCREENS.flatMap((f) => [...flat(f).matchAll(/<Panel\b(?:[^>{]|\{[^}]*\})*?\bcollapsible\b/g)].map(() => f));
  assert.deepEqual(folds.sort(), ["app/library/[id].tsx", "app/my-checklists/[id].tsx"]);
});

test("C2.3 (S-853): an amber or a rose panel names the mark that carries its meaning", () => {
  const toned = SCREENS.filter((f) => f !== "app/catalogue.tsx").flatMap((f) =>
    [...flat(f).matchAll(/<Panel\b((?:[^>{]|\{[^}]*\})*)>/g)]
      .map((m) => [m[1].match(/tone="(amber|rose)"/)?.[1], m[1].match(/icon="(\w+)"/)?.[1]])
      .filter(([tone]) => tone)
      .map((x) => `${f} ${x.join(" ")}`),
  );
  assert.deepEqual(toned.sort(), [
    "app/(tabs)/or/index.tsx rose clock",
    "app/(tabs)/today/pediatric-setup.tsx rose crisis",
    "features/Anticoagulation.tsx amber caution",
    "features/CaseChecklist.tsx amber caution",
  ]);
});

test("C2.3: what the lighter head and the closer subtitle gave up stays on the page, so nothing new rises above the fold", () => {
  // The setup page is enforced at its limit (scripts/surface-budget.js, D-77): its sections stand 28 pt apart, 12 and the page's own 16.
  const page = flat("app/library/[id].tsx");
  assert.match(page, /style=\{\{ flexDirection: "row", flexWrap: "wrap", gap: 8, paddingVertical: 12 \}\}/);
  // Under the facts row, which brings its own 12, the tools panel adds none; under Add to case it does (page-of-case-s478.test.ts).
  assert.match(page, /<AfterAddToCase> <Panel title="Calculators and tools for this case"/);
  assert.ok(page.includes('{viewAt === "tools" && <View style={{ marginTop: 12 }}>{viewChoice}</View>}'), "the View choice after the tools");
  // A Tile: 4 pt from between its title and its subtitle to over the title.
  const tile = flat("components/ui/clinical.tsx").split("export function Tile(")[1];
  assert.match(tile, /marginBottom: subtitleLines > 1 \? 0 : 4, \}\} > <IconBox/);
});
