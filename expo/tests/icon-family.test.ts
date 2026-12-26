/**
 * C2.1 (T-C2.1, S-130, S-853): one icon family.
 *
 * An iPhone screen outside the v1 pages draws SF Symbols, never a Lucide icon. Icon (components/ui/Icon.tsx) is the only
 * file that names one, and there it is what the web draws and what an iPhone build made before expo-symbols falls back to.
 * One map gives every name one picture, so a caution is the same mark in every kit part.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import * as todayView from "../features/today/todayView";
import { SECTION_STYLES } from "../content/sectionStyle";
import { increasedContrast, orDim, palettes, textRoles, typeScale, type Palette } from "../constants/theme";
import { fileText } from "./helpers/source";
import { nativeBinary, type Drawn } from "./helpers/nativeBinary";
import { Disk } from "./helpers/iosStorage";
import { appStores, DRAWN, screen, textSize } from "./helpers/screen";

const ROOT = join(__dirname, "..");
const FOLDERS = ["app", "components", "features", "services", "content", "utils", "constants"];
const walk = (dir: string): string[] =>
  readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(`${dir}/${e.name}`) : /\.[jt]sx?$/.test(e.name) ? [`${dir}/${e.name}`] : [],
  );
const code = (src: string) => src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

/** The v1.0.0 screens keep the icons they shipped with (D-12). */
const V1 = "app/appstore/";
/** The one file outside v1 that may name a Lucide icon, and the module it takes them from. */
const HOLDERS = ["components/ui/Icon.tsx", "components/ui/icons.ts"];
/** Asks for a Lucide icon by any path: the kit's module (as a sibling or from a folder away) or the package itself. */
const LUCIDE = /["'](?:[^"'\n]*\/ui\/icons|\.\/icons|lucide-react-native[^"'\n]*)["']/;
const offenders = (files: Record<string, string>) =>
  Object.keys(files).filter((f) => !f.startsWith(V1) && !HOLDERS.includes(f) && LUCIDE.test(code(files[f])));

test("C2.1: no file outside the v1 screens draws a Lucide icon, in either twin of a file", () => {
  const files = Object.fromEntries(FOLDERS.flatMap(walk).map((f) => [f, fileText(f)]));
  assert.ok(Object.keys(files).length > 300, `read the source (${Object.keys(files).length})`);
  assert.ok(files["components/ui/Symbol.ios.tsx"] && files["components/ui/Symbol.tsx"], "the iPhone's file and the web's");
  assert.deepEqual(offenders(files), []);
  // The check can tell: each way of asking is found, in an .ios file too, and a v1 screen is left alone.
  const planted = {
    "features/A.tsx": `import { Star } from "../components/ui/icons";`,
    "features/B.ios.tsx": `import { Star } from "@/components/ui/icons";`,
    "components/ui/C.tsx": `import { Star } from "./icons";`,
    "components/D.tsx": `const { Star } = require("lucide-react-native");`,
    "components/E.tsx": `export { default } from "lucide-react-native/dist/esm/icons/star";`,
    "app/appstore/f.tsx": `import { Star } from "../../components/ui/icons";`,
    "features/G.tsx": `// import { Star } from "../components/ui/icons";\nimport { Icon } from "../components/ui/Icon";`,
  };
  assert.deepEqual(offenders(planted), ["features/A.tsx", "features/B.ios.tsx", "components/ui/C.tsx", "components/D.tsx", "components/E.tsx"]);
});

type Props = Record<string, unknown>;
/** Icons as names, so the web's and the fallback's drawing can be read. */
const lucide = new Proxy({}, { get: (_, k) => (k === "__esModule" ? true : `Lucide.${String(k)}`) });
async function draw(props: Props, on: { os?: "ios" | "web"; module?: boolean; palette?: Palette; still?: boolean; reduced?: boolean; part?: [string, string] } = {}) {
  const { os = "ios", module = true, palette = palettes.light, still = false, reduced = false, part = ["components/ui/Icon", "Icon"] } = on;
  const bin = nativeBinary({
    os,
    present: module ? ["SymbolModule"] : [],
    given: {
      "services/data": { usePreference: () => "standard", useStoreSelect: () => false, preferencesStore: {} },
      "services/haptics": { feel: () => {} },
      "components/ui/icons": lucide,
      "components/ui/useReducedMotion": { useReducedMotion: () => reduced },
    },
  });
  const Part = bin.load(part[0])[part[1]];
  const { StaticScope } = bin.load("components/ui/StaticScope");
  const { PaletteContext } = bin.load("components/ui/theme");
  const inner = bin.h(Part, props);
  const tree = await bin.render(bin.h(PaletteContext.Provider, { value: palette }, still ? bin.h(StaticScope, null, inner) : inner));
  bin.close();
  return tree;
}
const symbol = (tree: Drawn[]) => tree.find((n) => n.type === "SymbolView")?.props;
const mark = (tree: Drawn[]) => tree.find((n) => n.type.startsWith("Lucide."));

test("C2.1: an iPhone draws the SF Symbol and no Lucide icon; the web and a build without the module draw the Lucide one", async () => {
  const phone = await draw({ name: "caution" });
  assert.equal(symbol(phone)?.name, "exclamationmark.circle");
  assert.equal(mark(phone), undefined);
  for (const on of [{ os: "web" }, { module: false }] as const) {
    const tree = await draw({ name: "caution" }, on);
    assert.equal(symbol(tree), undefined);
    assert.equal(mark(tree)?.type, "Lucide.AlertCircle");
  }
});

test("S-130: a caution is one mark in both kits: the map's circle, and no second name or map for it", async () => {
  const icon = code(fileText("components/ui/Icon.tsx"));
  assert.equal(icon.match(/exclamationmark\.(?:circle|triangle)/g)?.length, 1, "one caution in the map");
  assert.doesNotMatch(icon, /\bowed\b|AlertTriangle/);
  assert.doesNotMatch(fileText("components/ui/clinical.tsx"), /export const symbols|LucideIcon/, "clinical.tsx has no map of its own");
  // The parts that draw one: the kit's notice glyph and the clinical kit's.
  const parts: [string, string, Props][] = [
    ["components/ui/Card", "CautionGlyph", {}],
    ["components/ui/clinical", "SymbolGlyph", { icon: "caution", tone: "amber" }],
    ["components/ui/clinical", "Badge", { label: "Check", icon: "caution", tone: "amber" }],
    ["components/ui/clinical", "IconBox", { icon: "caution", tone: "amber" }],
  ];
  for (const [file, name, props] of parts) {
    const phone = symbol(await draw(props, { part: [file, name] }));
    assert.deepEqual([phone?.name, phone?.type, phone?.tintColor], ["exclamationmark.circle", "hierarchical", palettes.light.tones.amber.ink], name);
    assert.equal(mark(await draw(props, { part: [file, name], os: "web" }))?.type, "Lucide.AlertCircle", name);
  }
});

test("C2.1: a status mark is hierarchical, and flat where that costs contrast or on a static screen; any other icon is flat", async () => {
  const type = async (props: Props, on = {}) => symbol(await draw(props, on))?.type;
  assert.equal(await type({ name: "caution" }), "hierarchical");
  assert.equal(await type({ name: "caution" }, { palette: palettes.dark }), "hierarchical");
  for (const [what, on] of [
    ["increased contrast, light", { palette: increasedContrast(palettes.light) }],
    ["increased contrast, dark", { palette: increasedContrast(palettes.dark) }],
    ["OR-dim", { palette: orDim }],
    ["OR-dim, increased", { palette: increasedContrast(orDim) }],
    ["StaticScope", { still: true }],
  ] as const)
    assert.equal(await type({ name: "caution" }, on), "monochrome", what);
  assert.equal(await type({ name: "done", status: true }), "hierarchical");
  assert.equal(await type({ name: "done" }), "monochrome", "a tick in a control");
  assert.equal(await type({ name: "book" }), "monochrome");
});

test("C2.1: four sizes, a weight that follows the text, and one chevron everywhere", async () => {
  const at = async (props: Props) => {
    const s = symbol(await draw(props))!;
    return [s.size, s.weight];
  };
  assert.deepEqual(await at({ name: "book", size: 16 }), [16, "medium"]);
  assert.deepEqual(await at({ name: "book" }), [20, "regular"]);
  assert.deepEqual(await at({ name: "book", size: 24 }), [24, "regular"]);
  assert.deepEqual(await at({ name: "book", weight: "medium" }), [20, "medium"]);
  // The chevron: 14 pt semibold in a 20 pt slot, so it neither fills its box nor stands lighter than the row's title.
  const chevron = await draw({ name: "chevron-right" });
  assert.deepEqual([symbol(chevron)!.size, symbol(chevron)!.weight], [14, "semibold"]);
  assert.deepEqual([chevron[0].props.style.width, chevron[0].props.style.height], [20, 20]);
  assert.equal(chevron[0].props["aria-hidden"], true);
  // Every size written in the source is one of the four, and no chevron outside a bar is given another.
  const sizes: string[] = [];
  for (const f of FOLDERS.flatMap(walk).filter((x) => x.endsWith(".tsx") && !x.startsWith(V1)))
    for (const m of code(fileText(f)).matchAll(/<Icon\b(?:[^>]|=>)*?\/>/g)) {
      const size = m[0].match(/\bsize=\{([^}]*)\}/)?.[1];
      if (size && !/^(16|20|24|28|small \? 20 : 24)$/.test(size)) sizes.push(`${f}: ${size}`);
      if (/chevron-(right|down|up)/.test(m[0]) && size) sizes.push(`${f}: a chevron at ${size}`);
    }
  assert.deepEqual(sizes, []);
});

test("C2.1: an effect plays once through expo-symbols, never with Reduce Motion or on a static screen, and no screen asks for one yet", async () => {
  const spec = async (on = {}) => symbol(await draw({ name: "done", effect: "bounce" }, on))?.animationSpec;
  assert.deepEqual(await spec(), { effect: { type: "bounce" } });
  assert.equal(await spec({ reduced: true }), undefined);
  assert.equal(await spec({ still: true }), undefined);
  assert.ok(!("animationSpec" in symbol(await draw({ name: "done" }))!), "none unless asked");
  const asking = FOLDERS.flatMap(walk).filter((f) => /<Icon\b(?:[^>]|=>)*\beffect=/.test(code(fileText(f))));
  assert.deepEqual(asking, [], "no screen before craft unit C3");
});

test("C2.1 (S-853, S-860 item 5, S-855 item 7): a list row's icon has no square, but a crisis row's; a way in is smaller than the page's title", () => {
  const src = code(fileText("features/Discovery.tsx"));
  const rowMark = src.slice(src.indexOf("function RowMark("), src.indexOf("function useWayCap("));
  assert.match(rowMark, /if \(tone !== "slate"\) return <IconBox icon=\{icon\} tone=\{tone\} small=\{stacked\} scale=\{squareScale\} \/>;/);
  // The root's Crisis way in stands among bare icons that grow with the text, so its square grows too; no other row's does.
  const wayRow = src.slice(src.indexOf("function WayRow("), src.indexOf("function ResultRow("));
  assert.match(wayRow, /<RowMark icon=\{icon\} tone=\{tone\} squareScale=\{fontScale\} \/>/);
  assert.equal(src.match(/squareScale=/g)?.length, 1, "the crisis list's rows keep their size");
  assert.match(rowMark, /const mark = <Icon name=\{icon\} scale=\{fontScale\} \/>;\s*if \(stacked\) return mark;/, "stacked: bare, at the text's edge");
  assert.doesNotMatch(rowMark, /backgroundColor|borderRadius/);
  assert.equal(src.match(/<IconBox\b/g)?.length, 1, "no other row draws a square");
  // From AX1 the page's title is the card title's size (17), so the label under it takes the step below, over its 13 pt detail.
  assert.ok(typeScale.subhead.size < textRoles.cardTitle.fontSize && typeScale.subhead.size > textRoles.secondary.fontSize);
  assert.match(src, /return Math\.min\(\(fontScale \* typeScale\.subhead\.size\) \/ fontSize, /);
});

test("C2.1: every row of a list starts its text at one edge, a crisis protocol's too, and the hairline starts there", async (t) => {
  // A row is its icon's slot, a 12 pt gap, then its text. A crisis row's slot is IconBox's square, drawn here for its width.
  const box = await draw({ icon: "crisis", tone: "rose" }, { part: ["components/ui/clinical", "IconBox"] });
  const square = box[0].props.style.width;
  assert.equal(square, 46);
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  const modules = {
    "features/today/todayView": todayView,
    "features/AppLock": { useLock: () => ({ locked: false }), Private: "Private" },
    "expo-router": { useRouter: () => ({ push() {}, setParams() {} }), useLocalSearchParams: () => ({}) },
  };
  const library = screen("features/Discovery.tsx", data, modules);
  type Tree = ReturnType<typeof library.draw>;
  /** The slot of each row in a tree, in order: a slate icon's View, or the crisis square. */
  const slots = (tree: Tree) =>
    tree.flatMap((n) => {
      if (n.type === "IconBox") return [`crisis ${square}`];
      const mark = n.type === "View" && n.props.children?.type === "Icon" && "height" in (n.props.style ?? {});
      return mark ? [`slate ${n.props.style.width}`] : [];
    });
  const search = (q: string) => {
    library.draw().find((n) => n.type === "TextInput")!.props.onChangeText(q);
    const tree = library.draw();
    return { slots: slots(tree), insets: tree.filter((n) => n.type === "PanelRows").map((n) => n.props.inset) };
  };
  const mixed = search("dantrolene");
  assert.deepEqual([...new Set(mixed.slots)].sort(), ["crisis 46", "slate 46"]);
  assert.deepEqual(mixed.insets, [46 + 12]);
  const slate = search("ondansetron");
  assert.ok(slate.slots.length > 1);
  assert.deepEqual([...new Set(slate.slots)], ["slate 28"]);
  assert.deepEqual(slate.insets, [28 + 12]);
  // From AX1 the rows stack: no slot and no inset.
  textSize.scale = 1.786;
  try {
    const stacked = search("dantrolene");
    assert.deepEqual([stacked.slots.filter((s) => s.startsWith("slate")), stacked.insets], [[], [0]]);
  } finally {
    textSize.scale = 1;
  }
  // A page's own list of references (Related resources, a drug's, a case's reading) holds the same mix.
  const el = (kind: string) => ({ type: "RelatedRow", props: { entry: { kind } } });
  const value = (...kinds: string[]) => library.draw("RelatedRows", { children: [kinds.map(el)] }).find((n) => n.type === "Provider")!.props.value;
  assert.deepEqual([value("tool", "crisis", "drug"), value("tool", "drug"), value()], [46, 28, 28]);
  for (const f of ["app/library/[id].tsx", "features/DrugDetail.tsx", "features/case/CaseReading.tsx"])
    assert.match(fileText(f), /<RelatedRows>\s*\{[^<]*<RelatedRow key=\{e\.id\} entry=\{e\} \/>\s*\)\)\}\s*<\/RelatedRows>/, f);
  // The crisis list (/or/crisis): the App Store set's slate row stands 12 pt under the 13 protocols, in a group of its own.
  const crisisList = screen("app/(tabs)/or/crisis/index.tsx", data, { ...modules, "features/Discovery": DRAWN });
  assert.deepEqual(slots(crisisList.draw()), [...Array(13).fill("crisis 46"), "slate 46"]);
});

test("C2.1: a section that is not finished never wears the done mark", () => {
  const icons = Object.values(SECTION_STYLES).map((s) => s.icon as string);
  assert.ok(icons.length >= 10);
  assert.ok(!icons.includes("done"), "a checklist section's icon");
  const map = code(fileText("features/CaseSections.tsx")).match(/const ICON: Record<TodoSection, IconName> = \{([^}]*)\}/);
  assert.ok(map, "the case page's section icons");
  const names = [...map[1].matchAll(/: "([a-z]+)"/g)].map((m) => m[1]);
  assert.equal(names.length, 11);
  assert.ok(!names.includes("done"), "a case section's icon");
});

test("S-863 item 3: rows drawn edge to edge start their hairline at the text's 16 pt side", () => {
  for (const f of ["features/DrugDetail.tsx", "features/log/MinimumCard.tsx"])
    assert.deepEqual(fileText(f).match(/<PanelRows\b[^>]*>/g), ["<PanelRows inset={16}>"], f);
});
