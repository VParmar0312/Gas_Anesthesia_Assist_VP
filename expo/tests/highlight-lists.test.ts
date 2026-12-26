/**
 * S-332: several amounts under one unit ("2, 4 and 16 mg/kg") were drawn with only the last, largest one in bold, so a
 * glance at sugammadex read 16 mg/kg. Every amount of the list is marked alike. Style only: no word moves (D-12).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "./helpers/assertGuard.cjs";
import { doseChipSpan, doseLineParts, doseLineRuns, highlightParts, keepTogether } from "../utils/highlight";
import { checkedDrugs } from "../content/drugChecks";
import { allDrugs } from "../content/appstore/drugs.v1";

const strong = (text: string) => highlightParts(text).filter((p) => p.strong).map((p) => p.text);

test("S-332: every amount of a list that shares one unit is marked", () => {
  assert.deepEqual(strong("depth-specific 2, 4 and 16 mg/kg contexts"), ["2", "4", "16 mg/kg"]);
  assert.deepEqual(strong("is titrated between 0.5 and 1.5 mcg/kg/h"), ["0.5", "1.5 mcg/kg/h"]);
  assert.deepEqual(strong("loading 25 or 50 mcg/kg"), ["25", "50 mcg/kg"]);
  assert.deepEqual(strong("the label escalates 20, 40, 80 mg"), ["20", "40", "80 mg"]);
  assert.deepEqual(strong("tube 20–22 and 28–36 Fr"), ["20–22", "28–36 Fr"]);
});

test("S-332: a ratio, a year or a count with its own meaning is not pulled into the list", () => {
  assert.deepEqual(strong("epinephrine 1:200,000 or 0.5% bupivacaine"), ["0.5%"]);
  assert.deepEqual(strong("In 2017, 4 mg was given"), ["4 mg"]);
  assert.deepEqual(strong("2 patients and 4 mg"), ["4 mg"]);
  assert.deepEqual(strong("grade 3, then 4 mg"), ["4 mg"]);
  assert.deepEqual(strong("label Table 1 gives 7.3% at 25 and 5.2% at 70"), ["7.3%", "5.2%"]);
  assert.deepEqual(strong("at a post-tetanic count of 1–5, and 16 mg/kg"), ["16 mg/kg"]);
});

test("S-332: the words are unchanged, and a dose line's focal number is the first of its list", () => {
  for (const text of ["2, 4 and 16 mg/kg IV", "Loading 25 or 50 mcg/kg", "20, 40, 80 mg; max 300 mg"]) {
    assert.equal(highlightParts(text).map((p) => p.text).join(""), text);
    assert.equal(doseLineParts(text).map((p) => p.text).join(""), text);
    const plain = (s: string) => s.replace(/\u2060/g, "").replace(/\u00A0/g, " ");
    assert.equal(plain(keepTogether(highlightParts(text)).map((p) => p.text).join("")), text);
  }
  assert.equal(doseLineParts("2, 4 and 16 mg/kg IV").find((p) => p.kind === "hero")?.text, "2");
  assert.equal(doseLineParts("20, 40, 80 mg; max 300 mg").find((p) => p.kind === "hero")?.text, "20");
});

test("S-332: a dose chip never shows the last amount of a list as the dose", () => {
  assert.equal(doseChipSpan("2, 4 and 16 mg/kg IV"), null);
  assert.equal(doseChipSpan("2 mg/kg IV; 25 or 50 mg later")?.chip.value, "2");
});

test("S-368: an interval written against its letter is plain at both ends, never its second number alone", () => {
  assert.deepEqual(strong("2.5 mg/kg IV bolus; repeat q5–10min until signs resolve"), ["2.5 mg/kg"]);
  assert.deepEqual(strong("Maintenance: 1 mg/kg q4–6h x24–48h"), ["1 mg/kg"]);
  assert.deepEqual(strong("Repeat q5-10min; 0.5 mg q3–5min, max 3 mg"), ["0.5 mg", "3 mg"]);
  // A range that stands alone is marked whole, as before, and so is a dose after a word with a dash.
  assert.deepEqual(strong("over 5–10 min, then 100–200 mcg/kg/min"), ["5–10 min", "100–200 mcg/kg/min"]);
  assert.deepEqual(strong("COX-2 inhibitor 200 mg"), ["200 mg"]);
  const line = "1 mg/kg q4–6h x24–48h";
  assert.equal(doseLineParts(line).map((p) => p.text).join(""), line);
});

// ---------- C1.3 (S-123): written ceilings and counted units ----------

/** Text that ends inside brackets opened after a written ceiling: an amount there is the ceiling's band, a limit. */
const IN_CEILING_BRACKET = /\b(?:no more than|max(?:imum)?\.?|up to)\s[^()]*\([^()]*$/i;
const kinds = (text: string) => doseLineParts(text).filter((p) => p.kind !== "plain").map((p) => `${p.text}:${p.kind}`);
/** Every dose string a drug page can draw: the checked doses and the v1.0.0 ones they started from. */
const everyDoseLine = () => [
  ...new Set([...checkedDrugs, ...allDrugs].flatMap((d) => [d.dose, d.pediatricDose ?? "", d.maxDose ?? ""]).filter(Boolean)),
];

test("S-123: a range after a written ceiling is a limit, never the hero or the chip, and so is its band in brackets; the next dose is the hero", () => {
  // The ceiling's own band for a group, in brackets that open after it, is a limit too: no hero, no chip.
  assert.deepEqual(kinds("no more than 300 mg PO (100–300 mg over 65 years)"), ["300:numeral", "100–300:numeral"]);
  assert.equal(doseChipSpan("no more than 300 mg PO (100–300 mg over 65 years)"), null);
  assert.deepEqual(kinds("max 4 mg in adults (2 mg under 50 kg); then 1 mg IV"), ["4:numeral", "2:numeral", "1:hero"]);
  // Brackets that open before the ceiling, or that have closed, do not make a later dose a limit.
  assert.deepEqual(kinds("(up to 2 mg) 0.5 mg IV"), ["2:numeral", "0.5:hero"]);
  assert.deepEqual(kinds("0.5 mg IV (max 2 mg)"), ["0.5:hero", "2:numeral"]);
  assert.deepEqual(kinds("up to 2 mg IV; usual 0.5 mg"), ["2:numeral", "0.5:hero"]);
  assert.deepEqual(kinds("Maximum 1 g; 15 mg/kg IV"), ["1:numeral", "15:hero"]);
  assert.deepEqual(kinds("max. 4 mg; 2 mg IV"), ["4:numeral", "2:hero"]);
  // A line that is only a ceiling has no hero and no chip.
  assert.deepEqual(kinds("no more than 300 mg PO"), ["300:numeral"]);
  assert.equal(doseChipSpan("no more than 300 mg PO"), null);
  assert.equal(doseChipSpan("up to 2 mg IV"), null);
  // A word that only ends like one is no ceiling ("climax 4 mg" is not written anywhere; the rule needs a word start).
  assert.deepEqual(kinds("premax 4 mg"), ["4:hero"]);
  // The checked gabapentin line: the ceiling was the hero and the chip. It is a ceiling and its over-65 band, so it
  // now draws no hero and no chip: both amounts are numerals where they stand.
  const gabapentin = checkedDrugs.find((d) => d.name.startsWith("Gabapentin"))!.dose;
  assert.match(gabapentin, /^Periop premedication: no more than 300 mg PO in most opioid-naive patients \(100–300 mg over 65 years\)/);
  assert.deepEqual(kinds(gabapentin), ["300:numeral", "100–300:numeral"]);
  assert.equal(doseChipSpan(gabapentin), null);
});

test("S-861: every amount of a list that a written ceiling opens is a limit, not only the first; anything that ends the list ends the limit", () => {
  // The line the review named (content/electrolyteDisorders.ts): the second ceiling was the hero and the chip.
  const potassium = "up to 8 mEq/h peripherally, 10–20 mEq/h centrally with ECG";
  assert.deepEqual(kinds(potassium), ["8:numeral", "10–20:numeral"]);
  assert.equal(doseChipSpan(potassium), null);
  for (const list of [
    "max 2 mg IV, 4 mg IM or 6 mg PO",
    "no more than 1 mg/kg in children, and 50 mg in adults",
    "Maximum 4 mg (2 mg over 65 years), 8 mg with monitoring",
    "0.5 mL, up to 2 mL/h, 4 mL/h or 6 mL/h",
    "up to 2, 4 or 8 mg",
    "max. 10 mg/day, 20 mg/day in severe pain",
    "up to 4 puffs, 2.5 mg nebulized",
  ]) {
    // Only an amount before the ceiling can be the dose.
    const first = list.startsWith("0.5 mL") ? ["0.5"] : [];
    assert.deepEqual(doseLineParts(list).filter((p) => p.kind === "hero").map((p) => p.text), first, list);
    assert.equal(doseChipSpan(list)?.chip.value, first[0], list);
    assert.equal(doseLineParts(list).map((p) => p.text).join(""), list);
  }
  // The list has ended: the next amount is the dose, as it was.
  for (const [text, dose] of [
    ["up to 8 mEq/h peripherally; 10–20 mEq/h centrally", "10–20"],
    ["up to 2 mg IV, then 0.5 mg every 5 min", "0.5"],
    ["up to 2 mg IV, usual 0.5 mg", "0.5"],
    ["max 2 mg. 0.5 mg IV", "0.5"],
    ["max 4 mg: 1 mg IV", "1"],
    ["(max 4 mg, 6 mg IM) 1 mg IV", "1"],
    ["max 4 mg IV\n1 mg, 2 mg", "1"],
    // A ceiling that is no amount of drug: a count, a weight, a time.
    ["repeat up to 3 times, 2 mg IV", "2"],
    ["up to 50 kg, 2 mg IV", "2"],
    ["over up to 10 min, 5 mg IV", "5"],
  ])
    assert.deepEqual([kinds(text).filter((k) => k.endsWith(":hero")), doseChipSpan(text)?.chip.value], [[`${dose}:hero`], dose], text);
  // One dose string of a drug page holds such a list today (neostigmine's label maximum), after its dose: the dose is
  // still the hero, so the rule changes no page.
  const listed = /\b(?:no more than|max(?:imum)?\.?|up to)\s+[\d.,–-]+\s?(?:mcg|µg|mg|g|mL|units?|U|mEq|mmol)\b[^;:()\n]*?(?:,| and| or) \d[\d.,–-]*\s?(?:mcg|µg|mg|g|mL|units?|U|mEq|mmol)\b/i;
  assert.match(potassium, listed);
  assert.deepEqual(
    everyDoseLine().filter((t) => listed.test(t)).map((t) => [kinds(t).find((k) => k.endsWith(":hero")), t.slice(t.lastIndexOf("("))]),
    [["0.015–0.03:hero", "(label maximum 0.07 mg/kg or 5 mg, whichever is less)"]],
  );
});

test("S-123: a count of puffs, tablets or drops with its strength in brackets is the dose; the strength is not", () => {
  assert.deepEqual(
    doseLineParts("MDI with spacer: 4 puffs (100 mcg each)").map((p) => [p.text, p.kind]),
    [["MDI with spacer: ", "plain"], ["4", "hero"], [" puffs", "plain"], [" (", "plain"], ["100", "numeral"], [" mcg", "plain"], [" each)", "plain"]],
  );
  assert.deepEqual(kinds("2 tablets (500 mg each) PO"), ["2:hero", "500:numeral"]);
  assert.deepEqual(kinds("1–2 drops (0.5 mg each)"), ["1–2:hero", "0.5:numeral"]);
  // The counted word is drawn as the count's unit, held to it.
  assert.deepEqual(doseLineRuns("4 puffs (100 mcg each)").slice(0, 3).map((r) => [r.text, r.kind]), [["4", "hero"], ["\u00A0puffs", "unit"], [" (", "plain"]]);
  assert.deepEqual(doseChipSpan("MDI with spacer: 4–6 puffs (100 mcg each), one at a time"), {
    chip: { value: "4–6", unit: "puffs", route: "" },
    before: "MDI with spacer: ",
    after: " (100 mcg each), one at a time",
  });
  // Without a strength in brackets a count stays running text (it is not known to be a dose), and so does a count
  // after a ceiling or after an earlier dose.
  assert.deepEqual(kinds("4–6 puffs, or 2.5 mg nebulized"), ["2.5:hero"]);
  assert.deepEqual(kinds("up to 4 puffs (100 mcg each)"), ["100:numeral"]);
  assert.deepEqual(kinds("2.5 mg nebulized, or 4 puffs (100 mcg each)"), ["2.5:hero", "100:numeral"]);
});

test("S-123: over every checked and v1.0.0 dose string the parts rejoin to the text, one hero at most, and neither hero nor chip is a ceiling", () => {
  const lines = everyDoseLine();
  assert.ok(lines.length >= 130, `dose strings read: ${lines.length}`);
  for (const text of lines) {
    const parts = doseLineParts(text);
    assert.equal(parts.map((p) => p.text).join(""), text);
    assert.equal(doseLineRuns(text).map((r) => r.text).join("").replace(/\u00A0/g, " ").replace(/[\u2060\u200B]/g, ""), text.replace(/\u00A0/g, " "));
    const heroes = parts.filter((p) => p.kind === "hero");
    assert.ok(heroes.length <= 1, text);
    const i = parts.findIndex((p) => p.kind === "hero");
    if (i >= 0) assert.doesNotMatch(parts.slice(0, i).map((p) => p.text).join(""), /(?:[≥≤<>]|\b(?:no more than|max(?:imum)?\.?|up to))\s*$/i, text);
    if (i >= 0) assert.doesNotMatch(parts.slice(0, i).map((p) => p.text).join(""), IN_CEILING_BRACKET, text);
    const span = doseChipSpan(text);
    if (span) {
      assert.equal(span.before + text.slice(span.before.length, text.length - span.after.length) + span.after, text);
      // A chip never holds a ceiling either (the drawn chips equal the hero: tests/drug-page.test.ts).
      assert.doesNotMatch(span.before, /(?:[≥≤<>]|\b(?:no more than|max(?:imum)?\.?|up to))\s*$/i, text);
      assert.doesNotMatch(span.before, IN_CEILING_BRACKET, text);
    }
  }
  // What the two rules changed, among all of them: three lines (scratch comparison of the code before and after over
  // these strings: gabapentin's hero and chip 300 mg PO to none; albuterol's 2.5 mg to 4–6 puffs; ipratropium's
  // pediatric 0.25 mg to 4 puffs).
  const counted = lines.filter((t) => doseLineParts(t).some((p, i, all) => p.kind === "hero" && /^ (?:puffs?|tablets?|drops?)$/.test(all[i + 1]?.text ?? "")));
  assert.deepEqual(
    counted.map((t) => [t.slice(0, 24), kinds(t)[0], doseChipSpan(t)?.chip]),
    [
      ["MDI with spacer: 4–6 puf", "4–6:hero", { value: "4–6", unit: "puffs", route: "" }],
      ["≤ 5 y: 4 puffs (20 mcg e", "4:hero", { value: "4", unit: "puffs", route: "" }],
    ],
    "the albuterol adult line and the ipratropium pediatric line",
  );
  const ipratropium = counted[1];
  assert.deepEqual(doseLineParts(ipratropium).filter((p) => p.kind === "hero").map((p) => p.text), ["4"]);
  // The one line that is only a ceiling and its band in brackets, which draws no hero and no chip.
  const banded = lines
    .filter((t) => doseLineParts(t).some((p, i, all) => p.kind === "numeral" && IN_CEILING_BRACKET.test(all.slice(0, i).map((q) => q.text).join(""))))
    .filter((t) => !doseLineParts(t).some((p) => p.kind === "hero"));
  assert.deepEqual(banded.map((t) => [t.slice(0, 21), kinds(t).filter((k) => k.endsWith(":hero")), doseChipSpan(t)]), [["Periop premedication:", [], null]]);
  const ceilingFirst = lines.filter((t) => /\b(?:no more than|max(?:imum)?\.?|up to) $/i.test(t.slice(0, t.search(/\d/))));
  assert.deepEqual(ceilingFirst.map((t) => kinds(t)[0]), ["300:numeral"]);
});
