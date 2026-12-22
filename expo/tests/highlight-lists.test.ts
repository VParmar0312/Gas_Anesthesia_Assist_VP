/**
 * S-332: several amounts under one unit ("2, 4 and 16 mg/kg") were drawn with only the last, largest one in bold, so a
 * glance at sugammadex read 16 mg/kg. Every amount of the list is marked alike. Style only: no word moves (D-12).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { doseChipSpan, doseLineParts, highlightParts, keepTogether } from "../utils/highlight";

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
