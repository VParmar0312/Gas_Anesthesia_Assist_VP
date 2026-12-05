/**
 * E-03 (D-09, ADR-002 §4, GAS2-07 proposed thresholds): de-identification recall on the 200-snippet golden set
 * (fixtures/deid-golden.json, built by scripts/make_deid_golden.py). First measurement, 2026-12-05: 210 of 252
 * identifiers (83.3%); 196 of 196 on the patterns the rules cover; MRN 23/23 and date of birth 30/30 (GAS2-07 asks
 * 100% for both); 0 false positives on the 40 clinical negatives. The 42 misses are names with no title or cue word (35)
 * and month/day dates without a year (7): the overall recall is below the proposed 99%, so no network feature may ship
 * until E-03b closes the gap (ledger). Floors are the measured numbers; a change that lowers any of them fails here.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { DeidSnippet, evaluateDeid } from "../utils/deidEval";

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
  assert.ok(r.caught >= 210, `overall ${r.caught}/${r.identifiers}`);
  assert.equal(r.falsePositives.length, 0, JSON.stringify(r.falsePositives));
  // Staff on the keep list are never flagged.
  assert.ok(!r.falsePositives.some((f) => /Okafor|Menon|Fischer/.test(f.text)));
});
