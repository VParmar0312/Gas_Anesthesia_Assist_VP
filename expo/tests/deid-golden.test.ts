/**
 * E-03 (D-09, ADR-002 §4, GAS2-07 proposed thresholds): de-identification recall on the 200-snippet golden set
 * (fixtures/deid-golden.json, built by scripts/make_deid_golden.py). First measurement, 2026-12-05: 210 of 252
 * identifiers (83.3%); 196 of 196 on the patterns the rules cover; MRN 23/23 and date of birth 30/30 (GAS2-07 asks
 * 100% for both); 0 false positives on the 40 clinical negatives. The 42 misses are names with no title or cue word (35)
 * and month/day dates without a year (7): the overall recall is below the proposed 99%, so no network feature may ship
 * until E-03b closes the gap (ledger). Floors are the measured numbers; a change that lowers any of them fails here.
 *
 * E-03b (same day): shape rules for names with no cue word and cue-based month/day dates. Template set 210 → 252 of 252;
 * a 30-snippet held-out set written before the rules (fixtures/deid-heldout.json) 8 → 27 of 27, 0 false positives;
 * Gas's own library text (287,384 words, no identifiers) flagged 81 → 128 spans, all eponyms or brand names after a
 * cue word ("with Trendelenburg") or in a comma list, restorable on the review screen. The template set was used to
 * write the rules; the held-out set was not.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { DeidSnippet, evaluateDeid } from "../utils/deidEval";
import { findIdentifiers } from "../utils/deidentify";
import { catalog } from "../content/catalog";

const golden: { keepNames: string[]; snippets: DeidSnippet[] } = JSON.parse(
  fs.readFileSync(path.join(__dirname, "fixtures", "deid-golden.json"), "utf8"),
);

test("E-03 golden set: 200 synthetic snippets, 40 with no identifier, spans that match their text", () => {
  assert.equal(golden.snippets.length, 200);
  assert.equal(
    golden.snippets.filter((s) => s.identifiers.length === 0).length,
    40,
  );
  for (const s of golden.snippets)
    for (const g of s.identifiers)
      assert.equal(s.text.slice(g.start, g.end), g.text);
});

test("E-03 recall does not fall below the measured floors", () => {
  const r = evaluateDeid(golden.snippets, golden.keepNames);
  assert.equal(
    r.covered.caught,
    r.covered.total,
    "every covered pattern caught",
  );
  assert.equal(r.byKey.MRN.caught, r.byKey.MRN.total, "MRN 100%");
  assert.equal(r.byKey.DOB.caught, r.byKey.DOB.total, "date of birth 100%");
  assert.ok(r.caught >= 252, `overall ${r.caught}/${r.identifiers}`);
  assert.equal(r.falsePositives.length, 0, JSON.stringify(r.falsePositives));
  // Staff on the keep list are never flagged.
  assert.ok(!r.falsePositives.some((f) => /Okafor|Menon|Fischer/.test(f.text)));
});

test("E-03b held-out set (labelled before the rules): every identifier caught, no clinical word flagged", () => {
  const held: { keepNames: string[]; snippets: DeidSnippet[] } = JSON.parse(
    fs.readFileSync(
      path.join(__dirname, "fixtures", "deid-heldout.json"),
      "utf8",
    ),
  );
  const r = evaluateDeid(held.snippets, held.keepNames);
  assert.equal(r.identifiers, 27);
  assert.equal(r.caught, 27, JSON.stringify(r.missed));
  assert.equal(r.falsePositives.length, 0, JSON.stringify(r.falsePositives));
});

// E-03e (99th run): names with an inner capital or apostrophe, labelled before the rule change: 0 -> 14 of 14.
test("E-03e inner-capital names (McDonald, O'Brien, DeShawn, McKenzie, D'Angelo) are removed whole", () => {
  const set: { keepNames: string[]; snippets: DeidSnippet[] } = JSON.parse(
    fs.readFileSync(
      path.join(__dirname, "fixtures", "deid-innercaps.json"),
      "utf8",
    ),
  );
  const r = evaluateDeid(set.snippets, set.keepNames);
  assert.equal(r.identifiers, 14);
  assert.equal(r.caught, 14, JSON.stringify(r.missed));
  assert.equal(r.falsePositives.length, 0, JSON.stringify(r.falsePositives));
  // An inner capital after a capital is not a name word ("IVs", "ETTs").
  assert.deepEqual(findIdentifiers("Saw IVs and ETTs in the cart"), []);
});

// 6 Dec 2026: identifier cues must end their word ("finger" is not FIN): 129 -> 77 on the library text.
test("E-03b false positives on Gas's own clinical text stay at or below the measured 77", () => {
  let flagged = 0;
  for (const e of catalog)
    for (const t of [
      e.summary,
      ...e.quick.map((q) => q.body),
      ...e.learn.map((l) => l.body),
    ])
      flagged += findIdentifiers(t).length;
  assert.ok(flagged <= 77, `library text flagged ${flagged} spans`);
});

test("identifier cues must end their word: 'finger' and 'encountered' are not identifiers, 'MRN12345' still is", () => {
  assert.deepEqual(
    findIdentifiers("1 to 1.5 fingerbreadths below the notch"),
    [],
  );
  assert.deepEqual(findIdentifiers("resistance encountered at 4 cm"), []);
  assert.equal(findIdentifiers("MRN12345678")[0]?.type, "ID");
  assert.ok(findIdentifiers("FIN: 99887766").length === 1);
});

// L-18 (102nd run, P-07 high): written and committed before the rule change (4b68286); first run 0 of 24.
test("L-18 names in 'Last, First', capitals and lower case after a cue are removed whole; clinical lines stay", () => {
  const set: { keepNames: string[]; snippets: DeidSnippet[] } = JSON.parse(
    fs.readFileSync(path.join(__dirname, "fixtures", "deid-l18.json"), "utf8"),
  );
  const r = evaluateDeid(set.snippets, set.keepNames);
  assert.equal(r.identifiers, 24);
  assert.equal(r.caught, 24, JSON.stringify(r.missed));
  assert.equal(r.falsePositives.length, 0, JSON.stringify(r.falsePositives));
  // Valve shorthand and prose after "patient" are not names.
  assert.deepEqual(findIdentifiers("MS: keep the rate slow. MR: maintain preload."), []);
  assert.deepEqual(findIdentifiers("Keep the patient anesthetized while the splint goes on."), []);
  assert.deepEqual(findIdentifiers("Vaginal delivery, high risk, preeclampsia, 35 year old ASA 3"), []);
});
