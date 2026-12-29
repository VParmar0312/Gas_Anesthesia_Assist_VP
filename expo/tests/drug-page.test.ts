/**
 * U2.8c (S-080): one drug layout for every drug page. The 28 refurbished pages (drug-N) and the 41 v1.0.0 monograph
 * pages (rx-…) both open on features/DrugDetail.tsx, drawn from features/drugPage.ts. These tests run the page's own
 * data function over all 69 pages: no dose, maximum or caution line behind a fold, a tap or the View choice (rule 14);
 * every dose with its one true source line (D-86); chips cut verbatim from the text; nothing of a monograph withheld
 * (D-12). The rendered checks are scripts/quick-lines-check.js (no drug-page line shows More) and the chip count by
 * testID on the web export.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { textOf } from "./helpers/source";
import { catalog } from "../content/catalog";
import { drugReferences } from "../content/drugs";
import { propofolDoses } from "../content/drugDetails";
import { checkedDrugs, drugCheckFor } from "../content/drugChecks";
import { sources } from "../content/sources";
import { doseCiteLine, pediatricCiteLine, pediatricLineIsMixed, shortCite } from "../content/citeLabel";
import { allDrugs } from "../content/appstore/drugs.v1";
import { doseChip, doseChipSpan, doseLineParts, doseLineRuns, highlightParts, keepDoseLine, keepTogether } from "../utils/highlight";
import { bodyLines } from "../content/bodyLines";
import { chipLineIn, drugPage, type DrugPage } from "../features/drugPage";

const drug = textOf("drug");
const flat = drug.replace(/\s+/g, " ");
const rxEntries = catalog.filter((e) => e.id.startsWith("rx-"));
const rxPage = (id: string) => {
  const entry = rxEntries.find((e) => e.id === id)!;
  return drugPage({ entry, v1: checkedDrugs.find((d) => d.name === entry.title)! });
};
const pages: DrugPage[] = [
  ...drugReferences.map((d) => drugPage({ drug: d })),
  ...rxEntries.map((e) => rxPage(e.id)),
];
const hasNumber = (t: string) => highlightParts(t).some((p) => p.strong);
/** A broad caution vocabulary, for the data check only (the page itself is open by structure, not by words). */
const CAUTION =
  /\b(avoid\w*|cautio\w*|contraindicat\w*|warn\w*|risks?|do not|never|toxic\w*|overdos\w*|boxed|max\w*|death|fatal\w*|arrest\w*|asystol\w*|seizures?|apnea\w*|respiratory depression|hyperkal\w*|malignant hyperthermia|anaphyla\w*|arrhythmi\w*|dysrhythmi\w*|bronchospasm|laryngospasm|rigidity|withdrawal|severe|serious|life-threatening|hazard\w*)\b/i;

test("U2.8c: rx- pages route to DrugDetail with their own v1.0.0 monograph, found by title, before the library page", () => {
  const page = textOf("entry").replace(/\s+/g, " ");
  assert.match(
    page,
    /const rxV1 = entry\?\.id\.startsWith\("rx-"\) \? checkedDrugs\.find\(\(d\) => d\.name === entry\.title\) : undefined; if \(entry && rxV1\) return <DrugDetail key=\{id\} entry=\{entry\} v1=\{rxV1\} \/>; if \(!entry\)/,
  );
  assert.equal(rxEntries.length, 41);
  for (const e of rxEntries) {
    const v1 = checkedDrugs.find((d) => d.name === e.title);
    assert.ok(v1, `${e.id}: a v1 monograph with the page's title`);
    const body = (t: string) => [...e.quick, ...e.learn].find((s) => s.title === t)?.body;
    assert.equal(body("Dose"), v1.dose, `${e.id}: the dose block shows the monograph's dose`);
    assert.equal(body("Maximum dose"), v1.maxDose, `${e.id}: the dose block shows the monograph's maximum`);
  }
});

test("U2.8c (D-12): an rx page shows every section of its monograph, word for word", () => {
  for (const e of rxEntries) {
    const p = rxPage(e.id);
    const shown = [
      p.v1!.dose,
      ...(p.v1!.maxDose ? [p.v1!.maxDose] : []),
      ...p.sections.map((s) => s.text),
      ...(p.contraindications ? [p.contraindications.text] : []),
      ...p.textbooks.map((t) => t.body),
    ];
    for (const s of [...e.quick, ...e.learn]) assert.ok(shown.includes(s.body), `${e.id}: ${s.title}`);
    // The "Textbook: …" sections are the check's textbook lines, in order.
    assert.deepEqual(
      e.learn.filter((s) => s.title.startsWith("Textbook:")).map((s) => s.body),
      p.textbooks.map((t) => t.body),
      e.id,
    );
  }
});

test("U2.8c (rule 14): on all 69 pages, in both views, every section is an open panel; the only fold is Sources", () => {
  assert.equal(pages.length, 69);
  // U2.8c fix (reviewer must-fix 2): every Mechanism body on the 69 pages is one line, so a fold to its first line hid
  // nothing; Mechanism is an open panel like every other section, and no section carries a fold flag.
  let mechanisms = 0,
    cautionLines = 0,
    numberLines = 0;
  for (const p of pages)
    for (const s of [...p.sections, ...(p.contraindications ? [p.contraindications] : [])]) {
      assert.ok(!("foldable" in s) && !("collapsible" in s), `${p.id}: ${s.title} carries a fold`);
      // Every caution and every number line is in an open section, in both views (the data has no view of its own).
      for (const l of bodyLines(s.text)) {
        if (CAUTION.test(l)) cautionLines++;
        if (hasNumber(l)) numberLines++;
      }
      if (s.title !== "Mechanism") continue;
      mechanisms++;
      assert.equal(bodyLines(s.text).length, 1, `${p.id}: Mechanism is one line`);
    }
  // drug-27 (Aprepitant) has no v1.0.0 monograph and so no sections; every other page has a Mechanism.
  assert.deepEqual(pages.filter((p) => !p.sections.length).map((p) => p.id), ["drug-27"]);
  assert.equal(mechanisms, pages.length - 1, "every page with sections has a Mechanism section");
  assert.ok(cautionLines > 0 && numberLines > 0, `${cautionLines} caution lines, ${numberLines} number lines, all open`);
  // The page draws every section as an open row: no collapsible Panel, no glance, no Accordion of its own; Sources
  // (CitationPanel's Accordion) is the one fold, so drug and rx pages have one fold style. U2.8c fix (critic, density):
  // the sections are rows of one surface (SectionRow in Sections), not a Panel each; Dosing context is the one Panel.
  assert.match(flat, /<SectionRow key=\{s\.key\} title=\{s\.title\} tone=\{s\.tone\} icon=\{s\.icon\}>/);
  assert.equal(flat.match(/<Panel\b/g)?.length, 1, "Dosing context is the page's one Panel");
  assert.match(flat, /<Panel title="Dosing context"/);
  assert.doesNotMatch(drug, /\bcollapsible\b|\bglance=|<Accordion\b|numberOfLines|QuickLine|<Badge\b/);
  assert.equal(flat.match(/<CitationPanel\b/g)?.length, 1);
  assert.match(textOf("components/ui/CitationPanel.tsx"), /<Accordion title="Sources"/);
  // In-depth adds only the label metadata lines: `mode === "learn"` gates two lines and the View choice's value.
  assert.equal(flat.match(/mode === "learn" &&/g)?.length, 2);
  assert.equal(flat.match(/mode === "learn"/g)?.length, 3);
  assert.equal(flat.match(/mode !== "learn"/g)?.length, undefined);
  // The View choice shows only where In-depth adds something: the pages with label facts; never on an rx page.
  assert.match(flat, /\{page\.depth && \( <Choice label="View"/);
  assert.deepEqual(pages.filter((p) => p.depth).map((p) => p.id), ["drug-1", "drug-28"]);
  // Every refurbished page's standing caution shows, and its context note is an open panel in both views.
  assert.match(flat, /\{drug\.warning \? \( <Notice caution icon=\{<SymbolGlyph icon="caution" tone="amber" \/>\}> \{drug\.warning\} <\/Notice> \) : null\}/);
  for (const d of drugReferences) {
    const p = drugPage({ drug: d });
    assert.equal(p.dose.warning, d.warning);
    assert.equal(p.context, d.learn);
  }
  assert.match(flat, /\{page\.context \? \( <SectionRow title="Why the context matters" tone="slate" icon="book"> <Body text=\{page\.context\} \/> <\/SectionRow> \) : null\}/);
});

test("U2.8c (W-14a): every body keeps its lines; numbers take the numeral role", () => {
  // U2.8c fix: one Highlighted per line; the line holding a chip's span draws the chip in its place (before) and runs on.
  assert.match(flat, /const lines = bodyLines\(text\);/);
  assert.match(
    flat,
    /\{lines\.map\(\(l, i\) => \{ const span = i === at \? doseChipSpan\(l\) : null; return \( <Highlighted key=\{i\} tone="slate" numeral=\{dose \? "dose" : "amounts"\} text=\{span \? span\.after : l\} accessibilityLabel=\{span \? l : undefined\} \/\/ [^\n]*? lead=\{span \? span\.before : undefined\} before=\{span \? chip\?\.view : undefined\} \/> \); \}\)\}/,
  );
  for (const m of drug.matchAll(/<Highlighted [^>]*\/>/g)) assert.match(m[0], /numeral/, m[0]);
  // Text roles only: no Txt with a size or bold weight of its own.
  assert.doesNotMatch(drug, /<Txt[^>]*\b(size|bold)\b/);
});

test("U2.8c: dose tokens never split from their units or signs; the words are unchanged", () => {
  const plain = (parts: { text: string }[]) =>
    parts.map((p) => p.text).join("").replace(/\u2060/g, "").replace(/\u00A0/g, " ");
  const texts = [
    ...checkedDrugs.flatMap((d) => [d.dose, d.pediatricDose ?? "", d.maxDose ?? "", d.notes]),
    ...drugReferences.flatMap((d) => [d.dose, d.warning, d.learn]),
    ...rxEntries.flatMap((e) => [...e.quick, ...e.learn].map((s) => s.body)),
  ];
  for (const t of texts) assert.equal(plain(keepTogether(highlightParts(t))), t.replace(/\u00A0/g, " "));
  const parts = keepTogether(highlightParts("rarely up to 5 mg; ≤ 3 mg per hour; < 50 kg; 0.6–1 mg"));
  assert.deepEqual(
    parts.map((p) => p.text),
    ["rarely up to ", "5\u00A0mg", "; ≤\u00A0", "3\u00A0mg", " per hour; <\u00A0", "50\u00A0kg", "; ", "0.6\u2060–\u20601\u00A0mg"],
  );
  // U2.8c fix (reviewer note 1): the words before a chip (`lead`) and the line after it take the same parts.
  assert.match(textOf("features/CaseChecklist.tsx"), /const draw = \(s: string\) =>\s+keepTogether\(highlightParts\(s, numeral === "dose"\), room\)\.map\(/);
  // DoseLine: the unit after a numeral and the sign before one stay on its line; kinds unchanged.
  for (const d of checkedDrugs) {
    const kept = keepDoseLine(doseLineParts(d.dose));
    assert.equal(plain(kept), d.dose, d.name);
    assert.deepEqual(kept.map((p) => p.kind), doseLineParts(d.dose).map((p) => p.kind), d.name);
  }
  assert.deepEqual(
    keepDoseLine(doseLineParts("half doses (15 mg IV); ≥ 65 y, < 50 kg")).map((p) => p.text),
    ["half doses (", "15", "\u00A0mg", " IV); ≥\u00A065\u00A0y, <\u00A0", "50\u00A0kg"],
  );
  // U2.8c fix (Typography 3): DoseLine draws runs, each number's unit apart in the unit role, as a body line does.
  for (const d of checkedDrugs) {
    const runs = doseLineRuns(d.dose);
    assert.equal(plain(runs), d.dose, d.name);
    assert.deepEqual(
      runs.filter((r) => r.kind !== "unit" && r.kind !== "plain").map((r) => [r.text, r.kind]),
      doseLineParts(d.dose).filter((p) => p.kind !== "plain").map((p) => [p.text, p.kind]),
      d.name,
    );
    // Every number is followed by its unit.
    runs.forEach((r, i) => {
      if (r.kind === "hero" || r.kind === "numeral") assert.equal(runs[i + 1]?.kind, "unit", `${d.name}: ${r.text}`);
    });
  }
  assert.deepEqual(
    doseLineRuns("30 mg IV; max 120 mg/day").map((r) => [r.text, r.kind]),
    [
      ["30", "hero"],
      ["\u00A0mg", "unit"],
      [" IV; max ", "plain"],
      ["120", "numeral"],
      ["\u00A0mg/day", "unit"],
    ],
  );
  const line = textOf("features/DoseLine.tsx").replace(/\s+/g, " ");
  assert.match(line, /doseLineRuns\(s, room\)\.map\(/);
  assert.match(line, /p\.kind === "unit" \? \( <Text key=\{i\} style=\{\{ fontWeight: "400", color: t\.muted \}\}> \{drawnUnit\(p\.text, runs\[i - 1\]\?\.text, wide\)\} <\/Text>/);
});

test("U2.8c (04 §5.13): a chip is cut verbatim from a dose line's first dose, with its route, and drawn inside the line", () => {
  const chips = (p: DrugPage) => p.labelRows.length + (p.chip ? 1 : 0);
  for (const p of pages) {
    if (!p.chip) continue;
    const line = p.chipOn === "v1" ? p.v1!.dose : p.labelDose!;
    const c = p.chip;
    const shown = [`${c.value} ${c.unit}`, c.route].filter(Boolean).join(" ");
    assert.ok(line.includes(shown), `${p.id}: chip "${shown}" is in "${line}"`);
    assert.deepEqual(c, doseChip(line));
    // U2.8c fix (Density 3): the chip is drawn in place of its span, so the amount shows once and, with the span read
    // back, the line is the text unchanged. A label chip is drawn in the body line that holds its span.
    const span = doseChipSpan(line)!;
    assert.equal(`${span.before}${shown}${span.after}`, line, p.id);
    // The span is cut once, at the chip's own place: what runs after it starts right where the span ends.
    assert.equal(span.after, line.slice(span.before.length + shown.length), p.id);
    if (p.chipOn === "label") {
      const lines = bodyLines(line);
      const at = chipLineIn(lines, c);
      assert.ok(at >= 0, `${p.id}: a body line holds the chip`);
      const s = doseChipSpan(lines[at])!;
      assert.equal(`${s.before}${shown}${s.after}`, lines[at], p.id);
    }
  }
  // U2.8c fix (close test): the chip is the line's first dose, drawn in place inside the line, so a second dose, a second
  // route, a word before the amount or a unit that goes on stays text beside it, where the line has it.
  const none = (id: string) => assert.equal(pages.find((p) => p.id === id)!.chip, null, id);
  assert.deepEqual(doseChipSpan("30 mg IV or 60 mg IM"), {
    chip: { value: "30", unit: "mg", route: "IV" },
    before: "",
    after: " or 60 mg IM",
  });
  assert.deepEqual(doseChip("15–30 mg IV/IM q6h"), { value: "15–30", unit: "mg", route: "" }, "IV/IM stays text");
  assert.deepEqual(doseChipSpan("approximately 1–1.5 mg/kg IV")?.before, "approximately ");
  assert.deepEqual(doseChipSpan("1 mg per 100 units heparin")?.after, " per 100 units heparin");
  assert.deepEqual(doseChip("1–1.5 mg/kg (RSI) IV"), { value: "1–1.5", unit: "mg/kg", route: "" });
  // Not a dose: a threshold after a comparison sign, a "max" ceiling, a MAC percentage, a weight.
  assert.deepEqual(doseChip("≥ 50 kg: 1000 mg IV q6h"), { value: "1000", unit: "mg", route: "IV" });
  assert.deepEqual(doseChip("max 4 mg; 2 mg IV"), { value: "2", unit: "mg", route: "IV" });
  assert.equal(doseChip("MAC: 2.0% (adult); Induction: 6–8%"), null);
  assert.equal(doseChip("< 50 kg"), null);
  assert.deepEqual(doseChip("PONV: 0.625–1.25 mg IV; Higher doses historically used"), {
    value: "0.625–1.25",
    unit: "mg",
    route: "IV",
  });
  assert.deepEqual(doseChip("Infusion: 2–20 mcg/kg/min"), { value: "2–20", unit: "mcg/kg/min", route: "" });
  // The chip is the number DoseLine would draw as the hero: the first range with a dose unit, not after a sign.
  for (const p of pages)
    if (p.chipOn === "v1") {
      const hero = doseLineParts(p.v1!.dose).find((d) => d.kind === "hero");
      assert.equal(p.chip!.value, hero?.text, p.id);
    }
  // Close test: 24 of 28 drug-N pages show a chip (drug-1 its two label rows); the inhaled agents drug-20 to drug-23
  // give only MAC %, which is not a dose (GAS2-S2-7), so they have none.
  const drugN = pages.filter((p) => p.id.startsWith("drug-"));
  assert.equal(drugN.filter((p) => chips(p) > 0).length, 24);
  assert.deepEqual(
    drugN.filter((p) => chips(p) === 0).map((p) => p.id),
    ["drug-20", "drug-21", "drug-22", "drug-23"],
  );
  for (const id of ["drug-20", "drug-21", "drug-22", "drug-23"]) none(id);
  // drug-1's chips are its label rows; its v1 line (a second induction range) draws none of its own.
  none("drug-1");
  // Every rx page whose dose line has a dose token (a range with a dose unit that is not a limit) shows a chip: 40 of
  // the 41. C1.3 (S-123), table procedure: was `assert.equal(withToken.length, 41)` ("all 41"). rx-gabapentin's line is a written ceiling and its over-65 band ("no more than 300 mg PO ...
  // (100–300 mg over 65 years)"), so it has no dose token and draws no chip (a ceiling is never the hero); it is the
  // only rx page without one, and its dose line is on the page whole.
  const rx = pages.filter((p) => p.id.startsWith("rx-"));
  const withToken = rx.filter((p) => doseLineParts(p.v1!.dose).some((d) => d.kind === "hero"));
  assert.equal(rx.length, 41);
  assert.equal(withToken.length, 40);
  assert.deepEqual(rx.filter((p) => !withToken.includes(p)).map((p) => p.id), ["rx-gabapentin"]);
  const gabapentin = rx.find((p) => p.id === "rx-gabapentin")!;
  assert.equal(gabapentin.chip, null);
  assert.match(gabapentin.v1!.dose, /^Periop premedication: no more than 300 mg PO in most opioid-naive patients \(100–300 mg over 65 years\)/);
  assert.deepEqual(rx.filter((p) => p.chip).map((p) => p.id), withToken.map((p) => p.id));
  for (const id of ["rx-ketorolac", "rx-amiodarone", "rx-dexmedetomidine", "rx-pancuronium"])
    assert.ok(pages.find((p) => p.id === id)!.chip, id);
  // drug-1: the label's two induction rows, amount, unit and route as given; a word before the amount stays beside
  // the chip ("approximately"), unchanged.
  const propofol = drugN[0];
  assert.equal(chips(propofol), 2);
  assert.deepEqual(
    propofol.labelRows.map((d) => [d.lead, d.value, d.unit, d.route]),
    [
      ["", "2–2.5", "mg/kg", "IV"],
      ["approximately", "1–1.5", "mg/kg", "IV"],
    ],
  );
  for (const d of propofol.labelRows) {
    assert.equal([d.lead, d.value].filter(Boolean).join(" "), d.amount);
    assert.ok(drugReferences[0].dose.includes(`${d.amount} ${d.unit}`), d.amount);
  }
  assert.equal(propofolDoses.length, 2);
  assert.equal(flat.match(/testID="dose-chip"/g)?.length, 2, "one chip for label rows, one for a dose line");
  assert.match(flat, /<DoseLine text=\{`\$\{d\.amount\} \$\{d\.unit\} \$\{d\.route\}`\} noHero chip=\{<NumberChip testID="dose-chip" value=\{d\.value\} unit=\{d\.unit\} route=\{d\.route\} \/>\} \/>/);
  assert.match(flat, /<NumberChip testID="dose-chip" value=\{chip\.value\} unit=\{chip\.unit\} route=\{chip\.route\} \/>/);
  // On a page with any chip (drug-1's label rows or a chip in a line), the v1 line draws no hero: the chip is the one
  // focal number. A chip cut from the v1 line is drawn inside it, in place of its span.
  assert.match(
    flat,
    /<DoseLine text=\{v1\.dose\} noHero=\{page\.labelRows\.length > 0 \|\| page\.chipOn !== null\} chip=\{page\.chipOn === "v1" \? chipView : undefined\} \/>/,
  );
  assert.match(flat, /<Body text=\{page\.labelDose\} chip=\{page\.chipOn === "label" && chip \? \{ of: chip, view: chipView \} : undefined\} \/>/);
  // The chip is never drawn on a row of its own above the line it came from.
  assert.doesNotMatch(flat, /page\.chipOn === "(v1|label)" && chipView/);
  assert.match(textOf("features/DoseLine.tsx").replace(/\s+/g, " "), /\{draw\(span\.before\)\} \{chip\} \{draw\(span\.after\)\}/);
  assert.match(textOf("features/DoseLine.tsx").replace(/\s+/g, " "), /p\.kind === "hero" && !noHero \? \(/);
  // U2.8c fix (VoiceOver): a chip inside a line is an inline view, which iOS leaves out of a Text's spoken label, so
  // wherever a chip sits in a line the line's own words are its label (iOS and Android; the web reads the DOM in order).
  assert.match(
    textOf("features/DoseLine.tsx").replace(/\s+/g, " "),
    /return span && Platform\.OS !== "web" \? \( <View accessible accessibilityLabel=\{text\}> \{line\} <\/View> \) : \( line \);/,
  );
  assert.match(
    textOf("features/CaseChecklist.tsx").replace(/\s+/g, " "),
    /accessibilityLabel=\{Platform\.OS === "web" \? undefined : accessibilityLabel\} > \{lead \? <Text>\{draw\(lead\)\}<\/Text> : null\} \{before\} \{draw\(text\)\} <\/Text>/,
  );
  // U2.8c fix: inside the chip the number never breaks at its dash and never splits from its unit or route.
  const nc = textOf("components/flow/NumberChip.tsx").replace(/\s+/g, " ");
  assert.match(nc, /const after = \[unit, route\]\.filter\(Boolean\)\.join\("\\u00A0"\);/);
  assert.match(nc, /\{shown\}<\/Text> \{after \? \( <> \{"\\u00A0"\}/);
  assert.doesNotMatch(nc, /\{" "\}/);
});

test("U2.8c (04 §2.4): numbers in a body take the numeral role in the text colour and units the unit role", () => {
  const parts = keepTogether(highlightParts("Maximum 120 mg/day; 0.6–1 mg; 2 to 4 mg"));
  assert.deepEqual(
    parts.filter((p) => p.strong).map((p) => [p.value, p.unit]),
    [
      ["120", "\u00A0mg/day"],
      ["0.6\u2060–\u20601", "\u00A0mg"],
      ["2\u00A0to\u00A04", "\u00A0mg"],
    ],
  );
  for (const p of parts) if (p.strong) assert.equal(`${p.value}${p.unit}`, p.text);
  const hl = textOf("features/CaseChecklist.tsx").replace(/\s+/g, " ");
  assert.match(hl, /<Text style=\{\{ \.\.\.textRoles\.numeral, color: t\.text \}\}>\{p\.value\}<\/Text>/);
  assert.match(hl, /<Text style=\{\{ fontWeight: "400", color: t\.muted \}\}>\{drawnUnit\(p\.unit, p\.value, room\)\}<\/Text>/);
  // NumberChip: the same value and unit roles. U2.8c fix 4 (critic, Touch and motion 3, rule 6): only a chip that does
  // something looks like a control. A static chip (no onPress) draws no border, no fill, no 48-pt target and no press
  // state: the value in the large numeral role, in place. The box (line-colour border, radius 8, no fill), the target
  // and the press state are drawn only inside the Pressable branch, which only a chip with onPress reaches.
  const chip = textOf("components/flow/NumberChip.tsx").replace(/\s+/g, " ");
  assert.match(chip, /<Text style=\{\{ \.\.\.textRoles\.body, color: t\.muted \}\}>\{drawnUnit\(after, value, \{ \.\.\.room, column: room\.line \+ 68 \}\)\}<\/Text>/);
  assert.match(
    chip,
    /if \(!onPress\) return \( <Text testID=\{testID\} accessibilityLabel=\{label\} style=\{\{ \.\.\.textRoles\.body, color: t\.muted \}\}> \{runs\} <\/Text> \);/,
  );
  // Round h5b native critic: a static chip is a Text run, never a View (iOS draws a View inside a line of text as an
  // attachment off the baseline, clipping the number's top). NumberChip imports no View at all.
  assert.doesNotMatch(chip, /<View\b|\bView\b.*from "react-native"/);
  const pressable = chip.indexOf("<PressableScale");
  assert.ok(pressable > chip.indexOf("if (!onPress) return"), "the box is drawn after the static branch returns");
  assert.match(
    chip.slice(pressable),
    /^<PressableScale testID=\{testID\} accessibilityRole="button" accessibilityLabel=\{label\} onPress=\{onPress\} style=\{\{[^}]*minHeight: 48, minWidth: 48, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, borderWidth: 1, borderColor: t\.line, \}\}/,
  );
  assert.equal(chip.match(/borderWidth/g)?.length, 1);
  assert.equal(chip.match(/minHeight/g)?.length, 1);
  // C3.2 (T-C3.2), table procedure (program §4.4): was `pressed` twice, in the Pressable's own style; the kit's press draws it.
  assert.equal(chip.match(/<PressableScale\b/g)?.length, 1);
  assert.doesNotMatch(chip, /pressed|<Pressable\b|\shighlight(\s|=)|\sscale(\s|=)/, "the kit's press alone, at its default: it dims");
  assert.doesNotMatch(chip, /disabled=/);
  assert.doesNotMatch(chip, /backgroundColor|t\.raised|t\.surface/);
});

test("U2.8c (D-86): every dose line and label row on a drug page carries its one true source line (notes and contraindications: S-155, tests/drug-source-lines.test.ts)", () => {
  assert.equal(flat.match(/<Cite line=/g)?.length, 5, "label dose, v1 dose, a section's dose, the contraindications' and the key");
  for (const d of drugReferences) {
    const p = drugPage({ drug: d });
    // The label or guideline text: the page's own recorded source, by its registry short name. S-150: drug-11's text
    // covers three crises, so its line names a source for each, its recorded one first.
    if (d.id === "11") assert.match(p.labelCite ?? "", /^Source: Resuscitation Council UK · /);
    else assert.equal(p.labelCite, `Source: ${shortCite(d.source)}`);
    assert.ok(sources[d.source]?.short, `drug-${d.id}: ${d.source} has a short name`);
    if (p.v1) assert.match(p.v1Cite ?? "", /^(Source|Checked against): \S/, `drug-${d.id}`);
    const peds = p.sections.find((s) => s.key === "pediatrics");
    if (peds && !peds.fact) assert.equal(peds.cite, pediatricCiteLine(drugCheckFor(p.v1!.name)), `drug-${d.id}: pediatric dose`);
  }
  assert.equal(drugPage({ drug: drugReferences[0] }).sections.find((s) => s.key === "pediatrics")?.cite, null);
  const lines = rxEntries.map((e) => rxPage(e.id).v1Cite ?? "");
  assert.equal(lines.filter((l) => l.startsWith("Source: ")).length, 39);
  assert.deepEqual(
    rxEntries.filter((e) => rxPage(e.id).v1Cite?.startsWith("Checked against: ")).map((e) => e.id).sort(),
    ["rx-ketamine-analgesic", "rx-pancuronium"],
  );
  for (const e of rxEntries) {
    const peds = rxPage(e.id).sections.find((s) => s.title === "Pediatric dose");
    if (peds) assert.equal(peds.cite, pediatricCiteLine(drugCheckFor(e.title)), e.id);
  }
  // U2.8c (D-86): a corrected pediatric line says "Checked against:" the correcting label or guideline first, then the
  // textbook chapters among its dose sources, never "Source:" (lead's fix after the fix-5 review). The mixed set below
  // stays pinned as data: a corrected line that keeps a segment of the v1.0.0 line word for word (split on ";" and at a
  // sentence end, ". " before a capital; whitespace normalised, closing full stop dropped, case folded; against
  // content/appstore/drugs.v1.ts) is mixed. drug-4 (the
  // v1 oral premedication dose) and drug-11 (the v1 ACLS dose) are mixed, and so are Isoflurane (the v1 "pungent —
  // rarely used for induction") and, fix 5, Sevoflurane (the v1 "good for mask induction", now its own sentence, which
  // the label-sevoflurane scope does not cover). A pediatric dose left as it was says what it was checked against.
  const seg = (l: string | undefined) =>
    (l ?? "")
      .split(/;|\.\s+(?=[A-Z])/)
      .map((x) => x.replace(/\s+/g, " ").trim().replace(/\.$/, "").toLowerCase())
      .filter(Boolean);
  const v1Peds = (name: string) => seg(allDrugs.find((d) => d.name === name)?.pediatricDose);
  const corrected = checkedDrugs.filter((d) => drugCheckFor(d.name)?.corrections.pediatricDose);
  assert.equal(corrected.length, 19);
  const mixed = corrected.filter((d) => seg(d.pediatricDose).some((x) => v1Peds(d.name).includes(x))).map((d) => d.name);
  assert.deepEqual(mixed.sort(), ["Epinephrine", "Isoflurane", "Midazolam", "Sevoflurane"]);
  for (const [id, name] of [["4", "Midazolam"], ["11", "Epinephrine"], ["20", "Sevoflurane"]]) {
    assert.equal(drugReferences.find((r) => r.id === id)?.name, name);
    const peds = drugPage({ drug: drugReferences.find((r) => r.id === id)! }).sections.find((s) => s.key === "pediatrics");
    assert.match(peds?.cite ?? "", /^Checked against: FDA label \(/, `drug-${id}: mixed pediatric line`);
  }
  for (const d of corrected) {
    const check = drugCheckFor(d.name)!;
    assert.equal(pediatricLineIsMixed(check), mixed.includes(d.name), d.name);
    const line = pediatricCiteLine(check) ?? "";
    // Lead's fix after the fix-5 review (D-86): no corrected pediatric line says "Source:" (several restate a v1 dose
    // in new words or name a book inside the line), mixed or not.
    assert.match(line, /^Checked against: /, d.name);
    assert.doesNotMatch(line, /^Source: /, d.name);
    // S-149: the chapters of one book stand after its one name, so each chapter is read apart here.
    const named = line.replace(/^(Source|Checked against): /, "").split(" · ").flatMap((n) => {
      const book = /^(.+ ch) ([\d, ]+)$/.exec(n);
      return book ? book[2].split(", ").map((c) => `${book[1]} ${c}`) : [n];
    });
    // Every name is one of the sources on record for that dose: its own (S-150), or else the check's dose sources.
    const own = check.fieldSources?.pediatricDose ?? check.doseSources ?? [];
    for (const n of named) assert.ok(own.some((id) => shortCite(id) === n), `${d.name}: ${n} is among its dose sources`);
    const correcting = named.filter((n) => own.some((id) => shortCite(id) === n && (id.startsWith("label-") || id === "gina2026")));
    // The correcting label or guideline is listed first, mixed or not; only textbook chapters follow it.
    assert.ok(correcting.length > 0 && named[0] === correcting[0], `${d.name}: correcting source first`);
    assert.deepEqual(named.slice(correcting.length).filter((n) => /^FDA label|^GINA/.test(n)), [], d.name);
    if (/\blabel\b/i.test(check.corrections.pediatricDose!)) for (const n of correcting) assert.match(n, /^FDA label \(/, d.name);
  }
  // Every pediatric line (19 corrected, the rest left as v1 had them), pinned word for word (independent reviewers,
  // 19 Dec 2026): the correcting label or guideline first where there is one, then textbook chapters only.
  const expected = new Map<string, string>([
    ["Propofol", "M&M 7e ch 9 · Barash 9e ch 19"],
    ["Etomidate", "FDA label (Amidate) · M&M 7e ch 9 · Barash 9e ch 19"],
    ["Ketamine", "M&M 7e ch 9 · Barash 9e ch 19"],
    ["Midazolam", "FDA label (midazolam injection) · M&M 7e ch 9 · Barash 9e ch 19"],
    ["Dexmedetomidine", "FDA label (dexmedetomidine) · M&M 7e ch 9 · Barash 9e ch 19"],
    ["Lorazepam", "FDA label (lorazepam) · M&M 7e ch 9"],
    ["Fentanyl", "M&M 7e ch 10 · Barash 9e ch 20"],
    ["Sufentanil", "M&M 7e ch 10 · Barash 9e ch 20"],
    ["Remifentanil", "M&M 7e ch 10 · Barash 9e ch 20"],
    ["Morphine", "M&M 7e ch 10 · Barash 9e ch 20"],
    ["Hydromorphone", "M&M 7e ch 10 · Barash 9e ch 20"],
    ["Alfentanil", "M&M 7e ch 10 · Barash 9e ch 20"],
    ["Methadone", "FDA label (methadone) · Barash 9e ch 20"],
    ["Meperidine (Demerol)", "FDA label (Demerol) · M&M 7e ch 10"],
    ["Succinylcholine", "M&M 7e ch 11, 12 · Barash 9e ch 21"],
    ["Rocuronium", "M&M 7e ch 11, 12 · Barash 9e ch 21"],
    ["Cisatracurium", "M&M 7e ch 11, 12 · Barash 9e ch 21"],
    ["Vecuronium", "M&M 7e ch 11, 12 · Barash 9e ch 21"],
    ["Pancuronium", "M&M 7e ch 11, 12 · Barash 9e ch 21"],
    ["Epinephrine", "FDA label (epinephrine) · AHA 2025 PALS · M&M 7e ch 14"],
    ["Phenylephrine", "M&M 7e ch 14 · Barash 9e ch 13"],
    ["Ephedrine", "M&M 7e ch 14 · Barash 9e ch 13"],
    ["Vasopressin", "FDA label (Vasostrict) · Barash 9e ch 13, 39"],
    ["Norepinephrine", "M&M 7e ch 14 · Barash 9e ch 13"],
    ["Dobutamine", "M&M 7e ch 14 · Barash 9e ch 13"],
    ["Milrinone", "FDA label (milrinone) · Barash 9e ch 13, 39"],
    ["Labetalol", "M&M 7e ch 14, 15 · Barash 9e ch 13"],
    ["Esmolol", "M&M 7e ch 14, 15 · Barash 9e ch 13"],
    ["Hydralazine", "FDA label (hydralazine) · M&M 7e ch 15"],
    ["Nicardipine", "M&M 7e ch 14, 15 · Barash 9e ch 13"],
    ["Clevidipine", "M&M 7e ch 14, 15 · Barash 9e ch 13"],
    ["Nitroglycerin", "M&M 7e ch 14, 15 · Barash 9e ch 13"],
    ["Sodium Nitroprusside", "M&M 7e ch 14, 15 · Barash 9e ch 13"],
    ["Amiodarone", "Stoelting 6e ch 21 · Barash 9e ch 13"],
    ["Lidocaine (IV)", "Stoelting 6e ch 21 · Barash 9e ch 13"],
    ["Adenosine", "Stoelting 6e ch 21 · Barash 9e ch 13"],
    ["Atropine", "AHA 2025 PALS · M&M 7e ch 13"],
    ["Metoprolol (IV)", "FDA label (metoprolol IV) · M&M 7e ch 14 · Stoelting 6e ch 21"],
    ["Neostigmine", "M&M 7e ch 11, 12 · Barash 9e ch 21"],
    ["Sugammadex", "M&M 7e ch 11, 12 · Barash 9e ch 21"],
    ["Flumazenil", "M&M 7e ch 17"],
    ["Naloxone", "FDA label (naloxone) · M&M 7e ch 17"],
    ["Idarucizumab (Praxbind)", "Barash 9e ch 17"],
    ["Sevoflurane", "FDA label (sevoflurane) · M&M 7e ch 8"],
    ["Desflurane", "FDA label (desflurane) · M&M 7e ch 8"],
    ["Isoflurane", "FDA label (isoflurane) · M&M 7e ch 8"],
    ["Nitrous Oxide", "M&M 7e ch 8"],
    ["Ondansetron", "M&M 7e ch 17"],
    ["Dexamethasone", "M&M 7e ch 17"],
    ["Metoclopramide", "M&M 7e ch 17"],
    ["Droperidol", "M&M 7e ch 17"],
    ["Scopolamine (Patch)", "FDA label (Transderm Scop)"],
    ["Promethazine", "M&M 7e ch 17"],
    ["Tranexamic Acid (TXA)", "M&M 7e ch 22, 51 · Barash 9e ch 17"],
    ["Protamine", "M&M 7e ch 22, 51 · Barash 9e ch 17"],
    ["Desmopressin (DDAVP)", "M&M 7e ch 22, 51 · Barash 9e ch 17"],
    ["Calcium Chloride", "M&M 7e ch 49, 50, 52 · Barash 9e ch 16"],
    ["Sodium Bicarbonate", "M&M 7e ch 49, 50, 52 · Barash 9e ch 16"],
    ["Magnesium Sulfate", "M&M 7e ch 49, 50 · Barash 9e ch 16"],
    ["Dantrolene", "M&M 7e ch 52"],
    ["Intralipid 20%", "M&M 7e ch 16 · Barash 9e ch 22"],
    ["Ketorolac", "M&M 7e ch 10 · Barash 9e ch 55"],
    ["Acetaminophen IV (Ofirmev)", "FDA label (Ofirmev) · Barash 9e ch 55"],
    ["Gabapentin", "M&M 7e ch 10 · Barash 9e ch 55"],
    ["Ketamine (analgesic)", "M&M 7e ch 9 · Barash 9e ch 55"],
    ["Albuterol (Salbutamol)", "GINA 2026"],
    ["Ipratropium", "GINA 2026"],
  ]);
  assert.deepEqual(
    checkedDrugs.filter((d) => d.pediatricDose).map((d) => d.name),
    [...expected.keys()],
  );
  for (const [name, names] of expected)
    assert.equal(pediatricCiteLine(drugCheckFor(name)), `Checked against: ${names}`, name);
  // Independent reviewer (19 Dec 2026): the v1 dose's line is the check's own doseCiteLine on every page, and each
  // Cite is drawn where its dose is, with no view gate (rule 14).
  for (const d of drugReferences) {
    const p = drugPage({ drug: d });
    if (p.v1) assert.equal(p.v1Cite, doseCiteLine(drugCheckFor(p.v1.name)), `drug-${d.id}: v1 dose source line`);
  }
  for (const e of rxEntries) assert.equal(rxPage(e.id).v1Cite, doseCiteLine(drugCheckFor(e.title)), `${e.id}: v1 dose`);
  assert.match(flat, /<Body text=\{page\.labelDose\} chip=\{page\.chipOn === "label" && chip \? \{ of: chip, view: chipView \} : undefined\} \/> \) : null\} \{\/\* D-86[^*]*\*\/\} <Cite line=\{page\.labelCite\} \/> \{v1 && \(/);
  assert.match(flat, /<Body text=\{v1\.maxDose\} \/> <\/View> \) : null\} \{\/\* D-86[^*]*\*\/\} <Cite line=\{page\.v1Cite\} \/> <\/View> \)\}/);
  assert.match(flat, /<SectionRow key=\{s\.key\} title=\{s\.title\} tone=\{s\.tone\} icon=\{s\.icon\}> <Body text=\{s\.text\} dose=\{\/\^Pediatric\/\.test\(s\.title\)\} \/> <Cite line=\{s\.cite\} \/>/);
  assert.doesNotMatch(flat, /mode === "(quick|learn)" && \(?\s*<Cite/);
  // Round-4 reviewer (19 Dec 2026): the pediatric dose section carries a source line (none on drug-1, a label fact, or
  // drug-27, which has none; drug-28's facts are label text and name it wherever they hold an amount); S-155: so do the notes and the contraindications that hold a dose, listed here; never
  // Mechanism, Onset or a caution without a dose; every label text names its own source,
  // word for word; the two v1 lines with no recorded dose source say what they were checked against; and the Cite
  // component draws its line.
  const dosedNotes = [
    "drug-9", "drug-14", "drug-16", "rx-lorazepam", "rx-morphine", "rx-sodium-nitroprusside", "rx-lidocaine-iv",
    "rx-atropine", "rx-metoclopramide", "rx-magnesium-sulfate", "rx-dantrolene", "rx-ketorolac",
  ];
  for (const p of pages) {
    const rx = p.id.startsWith("rx-");
    const want = p.id === "drug-1" || p.id === "drug-27" ? [] : [rx ? "Pediatric dose" : "pediatrics"];
    if (p.id === "drug-28") want.push("preparation");
    if (dosedNotes.includes(p.id)) want.push(rx ? "Clinical notes" : "pearls");
    assert.deepEqual(
      p.sections.filter((x) => x.cite).map((x) => (p.id.startsWith("rx-") ? x.title : x.key)),
      want,
      `${p.id}: sections with a source line`,
    );
    const praxbind = p.id === "rx-idarucizumab-praxbind" ? "Checked against: FDA label (Praxbind)" : null;
    assert.equal(p.contraindications?.cite ?? null, praxbind, p.id);
  }
  const labelCites = [
    "FDA label (propofol)", "FDA label (etomidate)", "FDA label (ketamine)", "FDA label (midazolam)",
    "FDA label (fentanyl)", "FDA label (sufentanil)", "FDA label (remifentanil)", "FDA label (succinylcholine)",
    "FDA label (rocuronium)", "FDA label (cisatracurium)", "Resuscitation Council UK · AHA 2025 ACLS · ASRA", "FDA label (phenylephrine)",
    "FDA label (ephedrine)", "FDA label (Vasostrict)", "FDA label (norepinephrine)", "FDA label (neostigmine)",
    "Merck prescribing information", "FDA label (flumazenil)", "FDA label (naloxone)", "FDA label (sevoflurane)",
    "FDA label (desflurane)", "FDA label (isoflurane)", "gov.uk Drug Safety Update",
    "Fourth PONV consensus guidelines 2020", "Fourth PONV consensus guidelines 2020",
    "Fourth PONV consensus guidelines 2020", "Fourth PONV consensus guidelines 2020", "FDA label (glycopyrrolate)",
  ];
  assert.deepEqual(
    drugReferences.map((d) => drugPage({ drug: d }).labelCite),
    labelCites.map((n) => `Source: ${n}`),
  );
  // Round-5 reviewer: an rx page has no label text, so no label source line above its v1 dose.
  for (const e of rxEntries) assert.equal(rxPage(e.id).labelCite, null, e.id);
  assert.equal(rxPage("rx-pancuronium").v1Cite, "Checked against: M&M 7e ch 11, 12 · Barash 9e ch 21");
  assert.equal(rxPage("rx-ketamine-analgesic").v1Cite, "Checked against: M&M 7e ch 9 · Barash 9e ch 55");
  assert.ok(
    flat.includes(
      "function Cite({ line }: { line: string | null }) { return line ? ( <Txt role=\"secondary\" muted> {line} </Txt> ) : null; }",
    ),
    "Cite draws its line in the secondary role",
  );
  // A maximum dose shows only where the monograph has one: rx-ketorolac.
  assert.deepEqual(pages.filter((p) => p.v1?.maxDose).map((p) => p.id), ["rx-ketorolac"]);
  // Short names are never invented: an FDA label is named from its DailyMed URL and the drug reference's own name; the
  // rest from each entry's own title or URL (gov.uk Drug Safety Update from its URL; the PONV 2020 year from its
  // version field).
  assert.equal(sources["bridion"].short, "Merck prescribing information");
  assert.equal(sources["nitrous"].short, "gov.uk Drug Safety Update");
  assert.equal(sources["ponv-2020"].short, "Fourth PONV consensus guidelines 2020");
  assert.equal(shortCite("rcuk"), "Resuscitation Council UK");
  for (const d of drugReferences)
    if (shortCite(d.source).startsWith("FDA label"))
      assert.match(sources[d.source].url, /^https:\/\/(www\.)?dailymed\.nlm\.nih\.gov\//, d.source);
  assert.ok(drugCheckFor("Ketorolac"));
});

test("U2.8c: the dose comes first, then its caution, then Add to case; the bar carries the note and the star", () => {
  // U2.8c fix (Native feel 3): one action bar under the dose; Dose to case notes is at the page end, after the sections.
  const at = [
    'title="Dosing context"',
    '<Notice caution icon={<SymbolGlyph icon="caution" tone="amber" />}>',
    "{page.contraindications ? (",
    "<AddToCase entry={{ id, title: drug.name, kind: \"drug\" }} />",
    "<EntryNoteCard key={`note-${id}`} entryId={id} />",
    'label="View"',
    "{page.sections.map(",
    "<DoseToNotes drug={drug} />",
    "<CitationPanel",
  ].map((s) => drug.indexOf(s));
  assert.ok(at.every((n) => n > 0), JSON.stringify(at));
  assert.deepEqual([...at].sort((a, b) => a - b), at);
  // The category is in the subtitle line, not a badge row.
  // C2.P (papercuts-c2r 12), table procedure: was Screen's `subtitle={page.subtitle}`. The same words in the same style, first
  // under the title, broken only between facts or before a slash; the phone speaks page.subtitle itself.
  assert.match(
    flat,
    /\{page\.subtitle \? \( <View accessible=\{Platform\.OS !== "web"\} accessibilityLabel=\{Platform\.OS === "web" \? undefined : page\.subtitle\}> <Txt muted>\{subtitleLines\(page\.subtitle\)\}<\/Txt> <\/View> \) : null\} <FavoriteRefused id=\{id\} \/>/,
  );
  assert.match(flat, /const size = textRoles\.body\.fontSize \* fontScale; const share = useBoldText\(\) \? 1 : lineShare\(size\); return \(line\) => factLines\(slashLines\(line, room, \(text\) => textWidth\(text, size\) \* share\)\);/);
  assert.match(textOf("features/drugPage.ts").replace(/\s+/g, " "), /subtitle: \[\.\.\.ref\.aliases, ref\.category\]\.join\(" · "\),/);
});

test("U2.8c fix (critic, hierarchy): an rx page's Contraindications sits under its dose, in its v1 words; the rest keep v1 order", () => {
  const rx = pages.filter((p) => p.id.startsWith("rx-"));
  let moved = 0;
  for (const p of rx) {
    const e = rxEntries.find((x) => x.id === p.id)!;
    const v1Order = [...e.quick, ...e.learn]
      .filter((s) => !["Dose", "Maximum dose"].includes(s.title) && !s.title.startsWith("Textbook:"))
      .map((s) => s.title);
    const ci = [...e.quick, ...e.learn].find((s) => s.title === "Contraindications");
    if (ci) {
      moved++;
      // Only its place changes: the same title, the same words, amber with the caution icon (D-60).
      assert.deepEqual(
        [p.contraindications?.title, p.contraindications?.text, p.contraindications?.tone, p.contraindications?.icon],
        ["Contraindications", ci.body, "amber", "caution"],
        p.id,
      );
    } else assert.equal(p.contraindications, null, p.id);
    assert.ok(!p.sections.some((s) => s.title === "Contraindications"), `${p.id}: drawn once`);
    assert.deepEqual(p.sections.map((s) => s.title), v1Order.filter((t) => t !== "Contraindications"), p.id);
  }
  assert.ok(moved > 0, `${moved} rx pages show Contraindications under the dose`);
  // drug-N pages keep Contraindications among their sections, under the standing caution notice.
  for (const p of pages.filter((x) => x.id.startsWith("drug-"))) assert.equal(p.contraindications, null, p.id);
  // The page draws it between the standing caution's place and Add to case, as one open row in its tone and icon.
  assert.match(
    flat,
    /\{page\.contraindications \? \( <Sections> <SectionRow title=\{page\.contraindications\.title\} tone=\{page\.contraindications\.tone\} icon=\{page\.contraindications\.icon\} > <Body text=\{page\.contraindications\.text\} \/> <Cite line=\{page\.contraindications\.cite\} \/> <\/SectionRow> <\/Sections> \) : null\}/,
  );
});

test("U2.8c fix (D-86, reviewer): no drug page names two different sources by the same short name", () => {
  // Every source a page's source lines can name: its own label or guideline, its check's dose sources and the books
  // and labels it was checked against. Two different ids must never read the same on one page.
  let checked = 0;
  for (const p of pages) {
    const check = p.v1 ? drugCheckFor(p.v1.name) : undefined;
    const ids = [
      ...new Set([...p.sources, ...(check?.doseSources ?? []), ...(check?.sources ?? [])].filter((id) => !!sources[id] || shortCite(id) !== id)),
    ];
    const byName = new Map<string, string[]>();
    for (const id of ids) byName.set(shortCite(id), [...(byName.get(shortCite(id)) ?? []), id]);
    for (const [name, of] of byName) assert.equal(of.length, 1, `${p.id}: "${name}" names ${of.join(" and ")}`);
    checked++;
  }
  assert.equal(checked, 69);
  // The pairs the reviewers found: each page's own label and a second label id its check names (an injection label).
  // Vasopressin's second id was the same DailyMed document and is gone (S-151).
  for (const [own, inj] of [
    ["label-fentanyl", "label-fentanyl-inj"],
    ["label-phenylephrine", "label-phenylephrine-inj"],
    ["label-ephedrine", "label-ephedrine-inj"],
    ["label-midazolam", "label-midazolam-inj"],
  ])
    assert.notEqual(shortCite(own), shortCite(inj), `${own} and ${inj}`);
  assert.equal(shortCite("label-vasopressin"), "FDA label (Vasostrict)");
  assert.equal(sources["label-vasostrict"], undefined);
  assert.equal(shortCite("label-fentanyl-inj"), "FDA label (fentanyl injection)");
  // drug-12: the label text and the v1 bolus no longer read as one label.
  const pe = pages.find((p) => p.id === "drug-12")!;
  assert.notEqual(pe.labelCite, pe.v1Cite);
});

test("U2.8c fix 5 (critic, Hierarchy 3): a setup's glance value follows its field label and is not drawn as a numeral", () => {
  // The static chip has no box, so the label is what keeps "Supine" from reading as a second heading; the numeral roles
  // are for numbers only.
  const page = textOf("app/library/[id].tsx").replace(/\s+/g, " ");
  assert.match(page, /const GLANCE_LABEL: Partial<Record<keyof SetupGlance, string>> = \{ position: "Position", duration: "Duration" \};/);
  assert.match(page, /<NumberChip key=\{c\.field\} label=\{GLANCE_LABEL\[c\.field\]\} value=\{c\.value\} basis=\{c\.basis\} \/>/);
});
