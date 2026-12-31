/**
 * C3.R (S-886, ops/audits/papercuts-c3r.md): one test for each papercut taken. The kit's own code is drawn as an iPhone draws
 * it (tests/helpers/nativeBinary.ts) where the change is a kit part, with and without a crisis route's look; a screen's one
 * line is read in its file. Laid-out measures are the unit's own pictures. Synthetic data only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { AX1, contrastRatio, lineFor, metrics, palettes, radius, space } from "../constants/theme";
import { nativeBinary, type Drawn } from "./helpers/nativeBinary";
import { fileText } from "./helpers/source";

const flat = (file: string) => fileText(file).replace(/\s+/g, " ");
const styleOf = (n: Drawn | undefined): Record<string, any> => Object.assign({}, ...[n?.props.style].flat(9).filter(Boolean));
const noop = () => {};

/** A component as an iPhone draws it at a text size, on a crisis route or not, in glove mode or not. */
async function draw(file: string, name: string, props: Record<string, unknown>, { fontScale = 1, crisis = false, glove = false } = {}): Promise<Drawn[]> {
  const bin = nativeBinary({
    present: ["SymbolModule"],
    fontScale,
    given: {
      "services/data": { usePreference: () => "standard", useStoreSelect: () => glove, preferencesStore: {} },
      "services/haptics": { feel: noop },
    },
  });
  const { CrisisLook } = bin.load("components/ui/Card");
  const { PaletteContext } = bin.load("components/ui/theme");
  const Part = bin.load(file)[name];
  const tree = await bin.render(
    bin.h(PaletteContext.Provider, { value: palettes.light }, bin.h(CrisisLook.Provider, { value: crisis }, bin.h(Part, props, "Words"))),
  );
  bin.close();
  return tree as Drawn[];
}

test("papercut 1: the lock card's title keeps no space above it, and its sentence never ends on one word", () => {
  const src = flat("features/AppLock.tsx");
  const top = Number(/marginTop: (\d+)/.exec(flat("components/ui/Heading.tsx"))![1]);
  assert.ok(src.includes(`<View style={{ marginTop: -${top} }}> <Heading>Your cases are locked</Heading> </View>`), "what the kit's Heading keeps above itself");
  assert.ok(src.includes("the library stay${NBSP}open.`}</Txt>"));
});

test("papercut 2: the filing strip's words start where the capture bar's and the search well's do, within 2 pt", () => {
  const strip = flat("features/FilingReminder.tsx");
  assert.match(strip.slice(strip.indexOf("export function FilingStrip")), /alignItems: "flex-start",[^}]*? gap: 12, minHeight: 48,/);
  assert.match(flat("app/(tabs)/today/index.tsx"), /gap: 12, minHeight: 56, paddingHorizontal: 16, borderWidth: 1\.5,/);
  assert.match(flat("components/ui/useSearchWell.ts"), /WELL_GAP = 12;.*gap: WELL_GAP,/);
});

test("papercut 3: a list's corner is a card's; on a crisis route it is the 12 pt it was", async () => {
  const group = async (crisis: boolean) => styleOf((await draw("components/ui/Row", "RowGroup", {}, { crisis }))[0]);
  const list = await group(false);
  assert.deepEqual([list.borderRadius, list.borderCurve], [radius.card, "continuous"]);
  const onCrisis = await group(true);
  assert.deepEqual([onCrisis.borderRadius, onCrisis.borderCurve], [radius.control, undefined]);
});

test("papercut 4: beside its title a section's count is in its button, before the chevron; stacked it stands under it; the name says it once", async () => {
  const section = (fontScale: number) => draw("components/flow/ChecklistSection", "ChecklistSection", { title: "Room", done: 1, total: 4 }, { fontScale });
  // A drawn tree is in document order: what is inside the button comes before the chevron that ends it.
  const order = (tree: Drawn[]) => {
    const words = tree.map((n) => (n.type === "SymbolView" ? "chevron" : n.type === "Text" ? [n.props.children].flat(9).filter((c) => typeof c !== "object").join("") : ""));
    return [words.indexOf("1"), words.lastIndexOf("chevron")];
  };
  const [count, chevron] = order(await section(1));
  assert.ok(count >= 0 && chevron >= 0 && count < chevron, `count ${count}, chevron ${chevron}`);
  const [under, above] = order(await section(AX1));
  assert.ok(under > above, `stacked: count ${under}, chevron ${above}`);
  for (const fontScale of [1, AX1]) {
    const tree = await section(fontScale);
    const names = tree.map((n) => n.props.accessibilityLabel).filter((n) => /1 of 4/.test(String(n)));
    assert.deepEqual(names, ["Room, 1 of 4 done"], `${fontScale}: spoken once`);
  }
  const src = flat("components/flow/ChecklistSection.tsx");
  assert.match(src, /\{stacked \? null : count\} <TurnChevron open=\{open\} color=\{t\.muted\} \/> <\/View> <\/PressableScale> \{stacked \? count : null\}/);
  assert.match(src, /<Fraction done=\{done\} total=\{total\} silent \/>/);
});

test("papercut 5, S-888 (14): Display's chevron, the prep line's and a section's stand one under another, below AX1 and from it", () => {
  // C3.3 (T-C3.3), table procedure: was `marginRight: -<its own side padding>`, which put Display's at the page's edge with the
  // prep line's, 12 pt right of the sections'. How far in from the page's edge each now ends:
  const control = /style=\{\{ left: under \? -4 : 0,.*?paddingHorizontal: (\d+),/.exec(flat("app/(tabs)/or/index.tsx"))!;
  const own = /marginRight: \(fontScale >= AX1 \? 0 : space\.md\) - (\d+),/.exec(control[0]);
  assert.ok(own, control[0]);
  assert.equal(own[1], control[1], "less its own side padding");
  assert.match(flat("features/case/CasePrep.tsx"), /paddingRight: fontScale >= AX1 \? 0 : space\.md,/);
  const section = flat("components/flow/ChecklistSection.tsx");
  assert.match(section, new RegExp(`padding: ${space.md}, // S-424[^{]*\\.\\.\\.\\(bare \\? \\{ paddingHorizontal: (\\d+), marginHorizontal: -\\1 \\} : null\\),`));
});

test("papercut 6: beside its words a tick box takes their first line's height, so its middle is that line's; not on a crisis route", async () => {
  for (const round of [false, true]) {
    const mark = async (on: { fontScale?: number; crisis?: boolean }) => {
      const tree = await draw("components/ui/Check", "Check", { label: "Confirm the dose", checked: false, onPress: noop, flat: true, round }, on);
      const at = tree.findIndex((n) => n.type === "SymbolView");
      const box = tree.findIndex((n) => n.props.accessibilityRole === "checkbox");
      const row = styleOf(tree[box + 1]);
      const holder = tree.slice(box + 2, at).map(styleOf).find((x) => "marginVertical" in x);
      return { row, lift: (holder?.marginVertical ?? NaN) as number, least: styleOf(tree[box]).minHeight as number };
    };
    for (const fontScale of [1, 1.353]) {
      const { row, lift, least } = await mark({ fontScale });
      assert.equal(row.alignItems, "flex-start", "the mark and the words start at the row's top");
      // The mark's own height and its two margins are the line's: one line stands where it stood, in the middle of the row.
      assert.ok(Math.abs(Math.round(24 * fontScale) + 2 * lift - lineFor(16) * fontScale) < 0.01, `${fontScale}: ${lift}`);
      assert.ok(least >= metrics.target, "the whole row is the target");
      const crisis = await mark({ fontScale, crisis: true });
      assert.deepEqual([crisis.row.alignItems, Math.abs(crisis.lift)], ["center", 0], "a crisis step's mark is as it was");
    }
    // The mark no longer holds its row open, so the row's least height does: the target, or the mark with its padding and line
    // (16 and 1 on each side in a box of its own, 8 in a flat row) where that is more.
    const least = async (flat: boolean, on: { fontScale: number; glove?: boolean }) =>
      styleOf((await draw("components/ui/Check", "Check", { label: "Done", checked: false, onPress: noop, flat, round }, on)).find((n) => n.props.accessibilityRole === "checkbox")).minHeight;
    assert.deepEqual([await least(false, { fontScale: 1 }), await least(false, { fontScale: 1, glove: true })], [58, 64]);
    assert.deepEqual([await least(false, { fontScale: 1.353, glove: true }), await least(false, { fontScale: 1.7, glove: true })], [66, 75]);
    assert.deepEqual([await least(true, { fontScale: 1 }), await least(true, { fontScale: 1.7 }), await least(true, { fontScale: 1.7, glove: true })], [56, 57, 64]);
    const large = await mark({ fontScale: AX1 });
    assert.deepEqual([large.row.flexDirection, Math.abs(large.lift)], ["column", 0], "from AX1 it stands above the words");
  }
});

test("papercut 7: Log's chip rows scroll to the screen's edges, and the first chip still starts at the page's side", () => {
  const src = flat("features/log/Shortcuts.tsx");
  assert.match(src, /const chipScroll = \{ marginHorizontal: -PAGE_SIDES \/ 2 \} as const;/);
  assert.match(src, /const chipRow = \{ gap: 8, paddingVertical: 4, paddingHorizontal: PAGE_SIDES \/ 2 \} as const;/);
  assert.equal(src.match(/style=\{chipScroll\} contentContainerStyle=\{chipRow\}/g)?.length, src.match(/<ScrollView horizontal/g)?.length);
});

test("papercut 7, its twin: Library's drug classes scroll to the screen's edges too, and the first still starts at the page's side", () => {
  const src = flat("features/Discovery.tsx");
  const row = src.slice(src.indexOf("Drug class </Txt>"), src.indexOf("{categories.map("));
  assert.match(row, /<ScrollView horizontal [^>]*?style=\{\{ marginHorizontal: -PAGE_SIDES \/ 2 \}\} contentContainerStyle=\{\{ gap: 8, paddingHorizontal: PAGE_SIDES \/ 2 \}\} >/);
  assert.equal(src.match(/<ScrollView horizontal/g)?.length, 1, "the file's one sideways row");
});

test("papercut 8: the text button that ends the weekly card gives back its own space, loaded and loading", () => {
  const src = flat("app/weekly-review.tsx");
  const pad = Number(/button: \{[^}]*?paddingVertical: (\d+)/.exec(flat("components/ui/styles.ts"))![1]);
  assert.ok(src.includes(`const lastPlain = { marginBottom: -${pad} } as const;`));
  assert.match(src, /<View style=\{r\.firstReady \? lastPlain : null\}> <Button plain=\{!!r\.firstReady\}/, "a filled one keeps the card's foot");
  assert.match(src, /<View style=\{lastPlain\}> <Button plain title="Open the case log"/);
});

test("papercut 9: a badge on the bare page takes the surface, as Library's do", async () => {
  assert.ok(flat("features/Anticoagulation.tsx").includes('<Badge label="REGIONAL ANESTHESIA · ASRA FIFTH EDITION" ground="page" />'));
  assert.ok(flat("features/AcidBase.tsx").includes('<Badge label="ADULT ARTERIAL SAMPLES" ground="page" />'));
  const p = palettes.light;
  assert.ok(contrastRatio(p.surface, p.bg) > contrastRatio(p.tones.slate.fill, p.bg));
});

test("papercut 10: the pediatric panel names no age or weight until both are typed", () => {
  const src = flat("app/(tabs)/today/pediatric-setup.tsx");
  // C3.6d (S-888, 93), table procedure: was "months" for an age of 1 too; drawn in small-rows-c36d.test.ts.
  assert.ok(src.includes("subtitle={age.trim() && weight.trim() ? `For ${age} ${monthsOf(Number(age))} and ${weight} kg` : undefined}"));
  assert.doesNotMatch(src, /\|\| "\?"/);
});
