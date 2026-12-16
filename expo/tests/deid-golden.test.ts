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
import { deidentify, findIdentifiers } from "../utils/deidentify";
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
// L-19 (103rd run): 77 -> 82. The 5 new spans are month-year dates in citation lines ("label revised June 2026",
// "March 2026", "to August 2010"), which Safe Harbor counts as date elements; names and every other kind stay at 77.
// V-D52u (run 144): 82 -> 60. The DOB cue now has to end its word, so the 22 spans that were the word "dobutamine"
// read as a date of birth are gone; 5 of the 60 left are month-year dates, so the other kinds stand at 55.
test("E-03b false positives on Gas's own clinical text stay at or below the measured 60, and no new kind", () => {
  let flagged = 0,
    monthYear = 0;
  for (const e of catalog)
    for (const t of [
      e.summary,
      ...e.quick.map((q) => q.body),
      ...e.learn.map((l) => l.body),
    ])
      for (const f of findIdentifiers(t)) {
        flagged++;
        if (
          f.type === "DATE" &&
          /^[A-Z][a-z]+\.?,?\s+(?:19|20)\d{2}$/.test(f.text)
        )
          monthYear++;
      }
  assert.ok(flagged <= 60, `library text flagged ${flagged} spans`);
  assert.ok(
    flagged - monthYear <= 55,
    `library text flagged ${flagged - monthYear} spans that are not month-year`,
  );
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

// L-18 (102nd run, P-07 severity high): "Last, First" before an age and sex, capital and lower-case names. Set 1 was
// labelled before the rule change (first run 2/18); set 2 after it and before any further change (first run 11/12,
// one miss fixed by rule order, so both sets are now tuned). Clinical lines in capitals must stay.
for (const [file, n] of [
  ["deid-l18.json", 18],
  ["deid-l18-heldout.json", 12],
] as const)
  test(`L-18 capital, lower-case and "Last, First" names: ${file} ${n}/${n}, 0 false positives`, () => {
    const set: { keepNames: string[]; snippets: DeidSnippet[] } = JSON.parse(
      fs.readFileSync(path.join(__dirname, "fixtures", file), "utf8"),
    );
    const r = evaluateDeid(set.snippets, set.keepNames);
    assert.equal(r.identifiers, n);
    assert.equal(r.caught, n, JSON.stringify(r.missed));
    assert.equal(r.falsePositives.length, 0, JSON.stringify(r.falsePositives));
  });

test("L-18: the probes from the 7 Dec security pass are removed whole", () => {
  for (const [text, name] of [
    ["Smith, John 45M", "Smith, John"],
    ["JOHN SMITH 45M", "JOHN SMITH"],
    ["pt john smith, 45 yo", "john smith"],
  ])
    assert.ok(
      deidentify(text).findings.some((f) => f.text.includes(name)),
      text,
    );
  // Capital clinical shorthand and "ms" (multiple sclerosis) are not names.
  for (const text of [
    "Pt: ASA 2 for ORIF",
    "OSA ON CPAP 65M",
    "hx ms flare, 40F",
  ])
    assert.deepEqual(
      findIdentifiers(text).map((f) => f.text),
      [],
      text,
    );
});

// L-18, second held-out set (102nd run, parallel session): written before, and without sight of, the rules above;
// 24 names, 14 clinical lines. The first set's rules scored 18 of 24 with 1 false positive on it; the rules now in
// utils/deidentify.ts score 24 of 24 here and keep both earlier L-18 sets whole.
test("L-18 second held-out set: Last, First, capitals and lower case after every cue; clinical lines stay", () => {
  const set: { keepNames: string[]; snippets: DeidSnippet[] } = JSON.parse(
    fs.readFileSync(
      path.join(__dirname, "fixtures", "deid-l18-b.json"),
      "utf8",
    ),
  );
  const r = evaluateDeid(set.snippets, set.keepNames);
  assert.equal(r.identifiers, 24);
  assert.equal(r.caught, 24, JSON.stringify(r.missed));
  assert.equal(r.falsePositives.length, 0, JSON.stringify(r.falsePositives));
  assert.deepEqual(
    findIdentifiers("MS: keep the rate slow. MR: maintain preload."),
    [],
  );
  assert.deepEqual(
    findIdentifiers("Keep the patient anesthetized while the splint goes on."),
    [],
  );
  assert.deepEqual(
    findIdentifiers(
      "Vaginal delivery, high risk, preeclampsia, 35 year old ASA 3",
    ),
    [],
  );
});

// L-19 (103rd run, P-07 medium): written and committed before the rule change (73729c6); first run 5 of 22.
test("L-19 dates without a year, month-year, facilities, initials, vehicle and device numbers; clinical fractions stay", () => {
  const set: { keepNames: string[]; snippets: DeidSnippet[] } = JSON.parse(
    fs.readFileSync(path.join(__dirname, "fixtures", "deid-l19.json"), "utf8"),
  );
  const r = evaluateDeid(set.snippets, set.keepNames);
  assert.equal(r.identifiers, 22);
  assert.equal(r.caught, 22, JSON.stringify(r.missed));
  assert.equal(r.falsePositives.length, 0, JSON.stringify(r.falsePositives));
  // A full date stays one finding (the month-year rule must not take its tail).
  assert.deepEqual(
    findIdentifiers("DOB 06/02/1977").map((f) => f.text),
    ["DOB 06/02/1977"],
  );
});

// L-19a (104th run): written and committed before the rule change (119c531); first run 0 of 20 with 1 false positive
// (a kept staff name in the possessive). "works at the mill in Corwin" (bare "in") was a known miss until L-19b
// (111th run): 19 -> 20 of 20.
test("L-19a towns, counties and City, ST names; units, services, books and drugs after 'in' or 'from' stay", () => {
  const set: { keepNames: string[]; snippets: DeidSnippet[] } = JSON.parse(
    fs.readFileSync(path.join(__dirname, "fixtures", "deid-l19a.json"), "utf8"),
  );
  const r = evaluateDeid(set.snippets, set.keepNames);
  assert.equal(r.identifiers, 20);
  assert.equal(r.caught, 20, JSON.stringify(r.missed));
  assert.equal(r.falsePositives.length, 0, JSON.stringify(r.falsePositives));
  // A state code that is also a clinical abbreviation needs punctuation after it; the state itself stays.
  assert.deepEqual(findIdentifiers("Regional, GA or both"), []);
  assert.deepEqual(
    findIdentifiers("from Elkton, MD, for hernia").map((f) => f.text),
    ["Elkton"],
  );
  // A kept staff name stays in the possessive.
  assert.deepEqual(
    findIdentifiers("with Ada Okafor's team", ["Ada Okafor"]),
    [],
  );
});

// L-19b (111th run): written and committed before the rule change (b359615); first run 0 of 20, 0 false positives.
// "Lorain Junction" stays a miss: "junction" is a clinical word. Library text: no place spans from this rule.
test("L-19b a town after bare 'in' or 'from'; drugs, services, positions, books, rooms and languages stay", () => {
  const set: { keepNames: string[]; snippets: DeidSnippet[] } = JSON.parse(
    fs.readFileSync(path.join(__dirname, "fixtures", "deid-l19b.json"), "utf8"),
  );
  const r = evaluateDeid(set.snippets, set.keepNames);
  assert.equal(r.identifiers, 20);
  assert.equal(r.caught, 19, JSON.stringify(r.missed));
  assert.equal(r.falsePositives.length, 0, JSON.stringify(r.falsePositives));
  // Gas's own phrasing after "in" and "from" stays.
  for (const t of [
    "Lithotomy in Allen stirrups with padded heels",
    "Prone in Mayfield pins",
    "summarized from Morgan & Mikhail 7e",
    "the live tool in Gas shows 6–8 mL/kg",
    "Fowler position, head in Mayfield-Kees pins",
    "kidney in Gerota fascia",
  ])
    assert.deepEqual(findIdentifiers(t), [], t);
  // Only a lower-case "in" or "from" counts, and the town is removed whole.
  assert.deepEqual(
    findIdentifiers("they farm in Hadley Ridge, ASA 2").map((f) => f.text),
    ["Hadley Ridge"],
  );
});

// L-19c (116th run): untitled first-and-last names opening a sentence before a person's verb or state. The held-out
// set was committed before the rule (1/20 caught, 0 false positives); after: 20/20, 0. The rule was then measured once
// on a fresh set it was never tuned on: 15/15 names, 1/15 false positives ("Blood Bank has two units ready").
test("L-19c: untitled names in prose are removed; Title Case clinical phrases mostly stay", () => {
  for (const [file, caught, maxFp] of [
    ["deid-l19c.json", 20, 0],
    ["deid-l19c-fresh.json", 15, 1],
    // W-03g: board-form ages over 89; temperatures, vitals and younger ages stay (set committed first: 1/20, 1 FP).
    ["deid-w03g.json", 20, 0],
  ] as const) {
    const set = JSON.parse(
      fs.readFileSync(path.join(__dirname, "fixtures", file), "utf8"),
    );
    const r = evaluateDeid(set.snippets, set.keepNames);
    assert.equal(r.caught, caught, `${file}: ${JSON.stringify(r.missed)}`);
    assert.ok(
      r.falsePositives.length <= maxFp,
      `${file}: ${JSON.stringify(r.falsePositives)}`,
    );
  }
  // A titled staff name stays; the rule never starts on a title.
  assert.deepEqual(
    findIdentifiers("Dr. Patel is the attending today", ["Patel"]),
    [],
  );
});

// L-31 (run 125): lower-case "miss" is also the verb. Synthetic lines, written for this row.
test("L-31: lower-case 'miss' as a verb keeps the clinical words; as a title it still finds the name", () => {
  for (const t of [
    "the spinal may miss sacral roots",
    "Easy to miss residual block",
    "touch and tetanus miss residual block",
  ])
    assert.deepEqual(findIdentifiers(t), [], t);
  for (const [t, name] of [
    ["Miss Halvorsen, 34F", "Miss Halvorsen"],
    ["miss halvorsen, 34f for lap chole", "halvorsen"],
    ["miss halvorsen 34f", "halvorsen"],
    ["pt seen. miss halvorsen to OR", "halvorsen"],
    ["saw Miss Halvorsen today", "Miss Halvorsen"],
  ] as const)
    assert.ok(
      findIdentifiers(t).some((f) => f.type === "NAME" && f.text === name),
      t,
    );
});
