/** C2.R (S-863, S-860, S-855, S-852): the papercuts left after craft session C1, one test each. Synthetic text only. */
import assert from "node:assert/strict";
import "./helpers/assertGuard.cjs";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { factLines, keepCount, liftFact, lineShare, textWidth } from "../utils/factLines";
import { rowFill, space, textRoles } from "../constants/theme";
import { pasteBoxInset, pasteButtonBox } from "../utils/pasteButton";

const read = (path: string) => readFileSync(join(__dirname, "..", path), "utf8");
const flat = (path: string) => read(path).replace(/\s+/g, " ");
const eight = (s: string) => s.length * 8;

test("S-860 item 2: a line of facts breaks between facts, with no dot at either end and no fact lost, moved or split", () => {
  const line = "General · ASA 2 · 12 to <65 years · Attending B";
  assert.equal(factLines(line, 400, eight), line, "a line that fits is as given");
  assert.equal(factLines(line, 0, eight), line, "an unmeasured room changes nothing");
  for (let room = 8; room < 420; room += 8) {
    const lines = factLines(line, room, eight).split("\n");
    assert.deepEqual(lines.flatMap((l) => l.split(" · ")), line.split(" · "), `${room}: the same facts in the same order`);
    for (const l of lines) {
      assert.doesNotMatch(l, /^\s*·|·\s*$/, `${room}: no dot at a line's end`);
      assert.ok(eight(l) <= room || !l.includes(" · "), `${room}: a line of two facts fits`);
    }
  }
  assert.equal(factLines("Same as last case", 40, eight), "Same as last case", "one fact breaks at its own spaces");
  // A fact broken before its slash (slashLines) still stands beside the fact before it where its first line fits.
  assert.equal(factLines("Diprivan · Induction\n/ sedation", 168, eight), "Diprivan · Induction\n/ sedation");
  assert.equal(factLines("Diprivan · Induction\n/ sedation · IV", 120, eight), "Diprivan\nInduction\n/ sedation · IV");
});

test("S-863 item 16: a heading's count keeps the word before it, at large text only", () => {
  assert.equal(keepCount("Ready to file (1)"), "Ready to file\u00a0(1)");
  assert.equal(keepCount("Ready to file"), "Ready to file");
  assert.match(flat("components/ui/useFactLines.ts"), /fontScale >= ACCESSIBILITY_SCALE \? keepCount\(title\) : title/);
  assert.equal(read("features/log/LogLists.tsx").match(/<Txt bold>\{keepCount\(`[^`]*\)`\)\}<\/Txt>/g)?.length, 4);
  assert.ok(read("app/weekly-review.tsx").includes("last week${diff ? `\\u00a0("));
});

test("S-863 item 2: on the OR tab the case's facts follow the line under its title, and the case page there does not repeat them", () => {
  const or = flat("app/(tabs)/or/index.tsx");
  assert.match(or, /\{early \? null : facts\} <RoomRow> <CrisisChip \/> <\/RoomRow> \{early \? <Txt muted>\{meta\}<\/Txt> : null\} \{early \? facts : null\}/);
  assert.match(or, /const facts = <FactLine facts=\{caseHeader\(current\)\} \/>;/);
  assert.match(flat("features/case/CasePage.tsx"), /\{place === "or" \? null : <FactLine facts=\{view\.header\} \/>\}/);
});

test("S-863 item 5: an older log with no case has no row, unless it is open, holds an Undo or cannot be read", () => {
  const src = flat("features/log/OlderHistory.tsx");
  assert.match(src, /if \(!data\.length && !error && !open && !deleted\) return null;/);
  // Bringing older cases in never went through this row: OlderLog.tsx asks for it, and the Log tab's more button lists it.
  assert.doesNotMatch(src, /<OlderLog|importOlder/);
  assert.match(read("features/log/OlderLog.tsx"), /export (default )?function/);
});

test("S-863 item 6: the iPhone paste button's icon moves towards the column's edge, and its box never leaves the window", () => {
  assert.equal(pasteBoxInset(pasteButtonBox(1, 44, 343), space.lg), 16, "the sheet's side padding, no further");
  assert.ok(Math.abs(pasteBoxInset(pasteButtonBox(1, 44, 343), 40) - 21.85) < 0.01, "with room, half of 104 less the 60.3 pt drawn");
  assert.equal(pasteBoxInset({ width: 64, displayMode: "iconOnly" }, space.lg), 0, "the icon alone was not measured");
});

test("S-852 item 2: Paste with a note in the box is off and muted, not a faded accent", () => {
  const src = flat("features/capture/CaptureSheet.tsx");
  assert.match(src, /const color = disabled \? muted : ink;/);
  // C3.2 (T-C3.2), table procedure (program §4.4): was `opacity: busy ? 0.5 : pressed ? 0.6 : 1,`; the kit's
  // `busy` says when it dims (to 0.5), in place of `disabled` (tests/touch-c32.test.ts).
  assert.match(src, /disabled=\{off\} (?:\/\/[^{]*)?busy=\{busy\} onPress/);
  assert.match(src, /const off = disabled \|\| busy;/, "it is still off");
});

test("S-863 items 7, 15, 19, 20 and S-860 item 8: small breaks and marks", () => {
  assert.ok(read("app/(tabs)/today/about.tsx").includes('title={"Feedback: what you saw, with the build filled\\u00a0in"}'));
  assert.match(flat("app/(tabs)/log/index.tsx"), /title="⋯"[^>]*? textMaxScale=\{BAR_TEXT_MAX_SCALE\}/);
  assert.match(flat("app/(tabs)/today/index.tsx"), /\{paceLoaded && !pace && !unread\.pace \? \( <ChartRow> <PaceRing percent=\{0\} \/> <\/ChartRow> \) : null\}/);
  assert.ok(read("content/useModes.ts").includes("what is owed\\u00a0first"));
});

test("S-863 item 9: the four ways into the Library keep the same number of subtitle lines", () => {
  const src = read("features/Discovery.tsx");
  // C2.P (papercuts-c2r 20), table procedure: was `subtitleLines={tileLines}` on each, which kept an empty line under three of
  // them for the one subtitle that took two. Each is now one line on the narrowest phone: two tiles in 335 pt, 12
  // between them, 16 inside each side.
  const tiles = src.slice(src.indexOf("<Grid>"), src.indexOf("</Grid>"));
  const subtitles = [...tiles.matchAll(/ {16}subtitle="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(subtitles.length, 4);
  for (const s of subtitles) assert.ok(textWidth(s, textRoles.secondary.fontSize) <= (335 - 12) / 2 - 32, s);
  assert.doesNotMatch(src, /subtitleLines|tileLines/);
  assert.match(flat("components/ui/clinical.tsx"), /minHeight: subtitleLines \* textRoles\.secondary\.lineHeight \* fontScale/);
});

test("S-863 item 21: ASA and its class are joined where the words are drawn, not in the content", () => {
  assert.ok(read("features/DrugDetail.tsx").includes('d.text.replace(/\\bASA (?=[IV]+\\b)/g, "ASA\\u00a0")'));
  assert.doesNotMatch(read("content/drugDetails.ts"), /ASA\u00a0|ASA\\u00a0/);
});

test("S-860 items 1 and 3, S-855 items 8 and 10: Plan's empty page, the type list, web Back and the swatches", () => {
  assert.match(flat("app/(tabs)/plan/index.tsx"), /const EMPTY_TUCK = SECTION_GAP \+ 8;/);
  // C2.7 (T-C2.7), table procedure: was the empty state's `tuck={EMPTY_TUCK}`; Get ready's own header gives the space back now.
  assert.match(flat("app/(tabs)/plan/index.tsx"), /<GroupHeader gap=\{empty \? GET_READY_GAP - EMPTY_TUCK : GET_READY_GAP\}>Get ready</);
  const page = flat("app/catalogue.tsx");
  assert.match(page, /\(Object\.keys\(textRoles\) as TextRole\[\]\)\.map\(\(k\) => \( <Txt key=\{k\} role=\{k\}>/);
  assert.match(page, /width: fontScale >= AX1 \? "100%" : 96, minHeight: 48,/);
  assert.match(flat("components/ui/BarBack.tsx"), /paddingRight: BAR_EDGE_INSET,/);
});

test("C2.R critic: where the hero's facts do not fit one line, the attending stands beside the day and no fact is lost", () => {
  const facts = ["General", "ASA 2", "12 to <65 years", "Attending B"];
  const lift = (room: number, whenRoom = room, list = facts, who: string | undefined = "Attending B") =>
    liftFact(list, who, "Tomorrow", (l) => factLines(l, room, eight), (l) => factLines(l, whenRoom, eight));
  assert.equal(lift(400), undefined, "they fit: the card stays as it is");
  assert.deepEqual(lift(280), { when: "Tomorrow · Attending B", line: "General · ASA 2 · 12 to <65 years" });
  assert.equal(lift(280, 100), undefined, "no room beside the day");
  assert.equal(lift(280, 280, facts.slice(0, 3)), undefined, "a fact the card does not list is not added");
  assert.equal(lift(280, 280, facts, ""), undefined, "no attending");
  const card = flat("components/flow/CaseCard.tsx");
  assert.match(card, /const split = hero && !large \? liftFact\(allFacts, attending, when, factLines, whenLines\) : undefined;/);
  assert.match(card, /\{when && !compact \? <Text style=\{\{ \.\.\.textRoles\.secondary, color: t\.muted \}\}>\{eyebrow\}<\/Text> : null\}/);
});

test("C2.R critic: two subtitle lines in a Library tile are paid for by the gap above them", () => {
  // C2.3 (T-C2.3), table procedure: was `-8 : 0`; a one-line subtitle stands 4 pt under its title, not 8.
  assert.match(flat("components/ui/clinical.tsx"), /marginTop: subtitleLines > 1 \? -8 : -4 \}\}/);
});

test("C2.R critic: Preferences' six folds share one text size at the accessibility sizes", () => {
  const src = read("app/(tabs)/today/about.tsx");
  const list = src.slice(src.indexOf("const FOLDS = ["), src.indexOf("];", src.indexOf("const FOLDS = [")));
  const named = [...list.matchAll(/^ {2}"(.*)",$/gm)].map((m) => m[1]);
  // The page's own folds are the ones six spaces in; the folds inside them are a level below and keep their own size.
  const drawn = [...src.matchAll(/^ {6}<Accordion\s([^>]*)>/gm)].map((m) => m[1]);
  assert.equal(drawn.length, 6);
  assert.deepEqual(drawn.map((p) => /title=\{?"([^"]*)"/.exec(p)?.[1]), named, "the list is the page's own titles, in order");
  for (const p of drawn) assert.match(p, /peers=\{FOLDS\}/);
  assert.ok(flat("components/ui/Appear.tsx").includes('titleFitCap((peers ?? [title]).join(" "), room, textRoles.body.fontSize)'));
});

test("a row that stacks at large text comes back in shape when the text size changes with the page open", () => {
  // React Native keeps the first flex basis it works out for a box and works an explicit width out every time (Yoga,
  // computeFlexBasisForChild), so a child whose flex changes with the text size takes rowFill, never flex: 1 or a basis.
  assert.deepEqual({ ...rowFill }, { flexGrow: 1, flexShrink: 1, width: 0 });
  const walk = (dir: string): string[] =>
    readdirSync(join(__dirname, "..", dir), { withFileTypes: true }).flatMap((f) =>
      f.isDirectory() ? walk(`${dir}/${f.name}`) : /\.tsx?$/.test(f.name) ? [`${dir}/${f.name}`] : [],
    );
  const SCALE = String.raw`\b(?:!?(?:stacked|large|countUnder|stackRows|thirds|axTray)|(?:gridStacked|crisisFirst)\([^)]*\)|\w*[sS]cale\s*[<>]=?\s*[\w.]+)`;
  const swaps = [
    new RegExp(String.raw`flex(?:Basis)?:[^,{}?]*${SCALE}\s*\?`, "g"),
    new RegExp(String.raw`${SCALE}\s*(?:\?|&&)\s*\{[^{}]*\bflex(?:Basis)?:`, "g"),
    new RegExp(String.raw`${SCALE}\s*\?[^:;?]*(?::\s*[^:;?{}]*)*:\s*\{[^{}]*\bflex(?:Basis)?:`, "g"),
    new RegExp(String.raw`${SCALE}\s*\?\s*(?:null|undefined|\{[^{}]*\})\s*:\s*\{[^{}]*\bflex(?:Basis)?:`, "g"),
  ];
  const found = ["app", "components", "features"].flatMap(walk).flatMap((f) => {
    const src = flat(f);
    return swaps.flatMap((r) => [...src.matchAll(r)].map((m) => `${f}: ${m[0]}`));
  });
  assert.deepEqual([...new Set(found)], [], "use rowFill (constants/theme.ts)");
  // The forms a new row might be written in, each caught.
  for (const form of [
    "flex: stacked ? undefined : 1",
    "flex: stack || large ? undefined : 1",
    "stacked ? { gap: 8 } : { flex: 1 }",
    "!stacked ? { flex: 1 } : undefined",
    "fontScale < AX1 ? { flex: 1 } : null",
    "...(!stacked && { flex: 1 })",
    "[!large && { gap: 4, flex: 1 }]",
    'flexBasis: gridStacked(fontScale) ? "auto" : 145',
  ])
    assert.ok(swaps.some((r) => form.match(r)), form);
  assert.ok(!swaps.some((r) => "stacked ? null : rowFill".match(r)));
  // The v1 screens name their styles: each one drawn beside something at the usual sizes and stacked at the large ones.
  for (const [f, names] of [
    ["app/appstore/airway.tsx", ["toggleBtnShared"]],
    ["app/appstore/calculators.tsx", ["half"]],
    ["app/appstore/pediatric.tsx", ["half", "valueHalf", "vitalsHalf"]],
    ["app/appstore/crisis/[protocolId].tsx", ["stepContent", "dantroleneResult"]],
  ] as const)
    for (const n of names) assert.match(flat(f), new RegExp(String.raw`\b${n}: (?:rowFill,|\{ \.\.\.rowFill,)`), `${f}: ${n}`);
  assert.match(flat("app/appstore/crisis/[protocolId].tsx"), /sizedByWords: \{ flexGrow: 0, flexShrink: 0, width: 'auto' as const, \}/);
});

test("a line of facts is measured at the weight and size it is drawn", () => {
  assert.deepEqual([lineShare(13), lineShare(14.9), lineShare(15), lineShare(57)], [0.98, 0.98, 0.95, 0.95]);
  // iPhone 17 Pro, Plan's card: 322 pt of room, 317 pt drawn, 337 by the 700 weight.
  const line = "General · ASA 2 · 12 to <65 years · Attending B";
  assert.equal(factLines(line, 322, (text) => textWidth(text, 15) * lineShare(15)), line);
  assert.notEqual(factLines(line, 322, (text) => textWidth(text, 15)), line, "as wide as the 700 weight it took two");
  assert.match(flat("components/ui/useFactLines.ts"), /const share = useBoldText\(\) \? 1 : lineShare\(size \* fontScale\);/);
});
