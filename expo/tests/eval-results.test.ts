/**
 * P-09b (ADR-006 G2, G3): machine-readable evaluation records and the compare gate. Synthetic fixtures only; records
 * hold counts and miss positions, never plan text.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  compareResults,
  resultFileName,
  toEvalResult,
  type EvalResult,
} from "../content/acgme/evalResult";
import { evaluatePlans, PLAN_FIELDS } from "../content/acgme/planEval";
import { rulesExtractor, RULES_VERSION } from "../content/acgme/planExtractors";
import {
  readFixture,
  RESULT_SETS,
  RESULTS_DIR,
  rulesResult,
} from "../scripts/eval-results";
import { rulesHistory } from "../scripts/eval-compare";

const base = (): EvalResult => rulesResult("plan-golden.json");

test("P-09b: a record holds counts and miss positions only, never plan text or answers", () => {
  const { cases } = readFixture("plan-golden.json");
  const r = base();
  assert.deepEqual(Object.keys(r).sort(), [
    "complete",
    "extractor",
    "fixture",
    "fixtureSha256",
    "misses",
    "perField",
    "perKind",
    "schema",
    "setupAmongCandidates",
    "total",
    "version",
  ]);
  for (const m of r.misses)
    assert.deepEqual(Object.keys(m).sort(), ["field", "index"]);
  const json = JSON.stringify(r);
  for (const c of cases) {
    // No plan words and no staff names (the fixtures' only names).
    assert.ok(
      !json.includes(c.text.slice(0, 24)),
      `plan text in the record: ${c.text.slice(0, 24)}`,
    );
    for (const s of c.staff)
      assert.ok(!json.includes(s), `staff name in the record: ${s}`);
  }
  assert.equal(r.total, cases.length);
  assert.equal(resultFileName(r), `plan-golden.${RULES_VERSION}.json`);
});

test("P-09b: compare passes an identical run and fails a count drop", () => {
  const a = base();
  assert.equal(compareResults(a, structuredClone(a)).ok, true);
  const b = structuredClone(a);
  b.perField.setup -= 1;
  b.misses.push({ index: 0, field: "setup" });
  const c = compareResults(a, b);
  assert.equal(c.ok, false);
  assert.deepEqual(c.drops, [
    `setup ${a.perField.setup} -> ${a.perField.setup - 1}`,
  ]);
  assert.deepEqual(c.newMisses, ["#0 setup"]);
});

test("P-09b: one plan fixed and another broken is a failure, unless the comparison is counts only", () => {
  const a = toEvalResult(
    {
      extractor: "x",
      version: "v1",
      total: 2,
      setupAmongCandidates: 0,
      perField: Object.fromEntries(
        PLAN_FIELDS.map((f) => [f, f === "asa" ? 1 : 2]),
      ) as EvalResult["perField"],
      perKind: { normal: { total: 2, allFieldsRight: 1 } },
      misses: [{ index: 0, field: "asa", expected: 2, got: 3 }],
    },
    "set.json",
    "abc",
  );
  const b = structuredClone(a);
  b.version = "v2";
  b.misses = [{ index: 1, field: "asa" }];
  const strict = compareResults(a, b);
  assert.equal(strict.ok, false);
  assert.deepEqual(strict.drops, []);
  assert.deepEqual(strict.newMisses, ["#1 asa"]);
  assert.deepEqual(strict.fixedMisses, ["#0 asa"]);
  assert.equal(compareResults(a, b, { countsOnly: true }).ok, true);
});

test("P-09b: records on other labels, of another size or from an incomplete run are not compared", () => {
  const a = base();
  const relabelled = { ...structuredClone(a), fixtureSha256: "0".repeat(64) };
  assert.match(compareResults(a, relabelled).problems.join(), /labels changed/);
  const short = { ...structuredClone(a), total: 5 };
  assert.match(compareResults(a, short).problems.join(), /plan counts/);
  const partial = { ...structuredClone(a), complete: false };
  assert.match(compareResults(a, partial).problems.join(), /incomplete/);
  assert.equal(compareResults(a, partial).ok, false);
  // A better incomplete run is still not a pass.
  partial.perField.anesthesia = a.total;
  assert.equal(compareResults(a, partial).ok, false);
});

test(`P-09b: ops/evals/results holds the record of ${RULES_VERSION} for every plan set, exactly as the rules score it today`, () => {
  // When the rules change, bump RULES_VERSION and run `npm run eval:results`; the older record stays as the baseline.
  for (const name of RESULT_SETS) {
    const r = rulesResult(name);
    const file = path.join(RESULTS_DIR, resultFileName(r));
    assert.ok(
      fs.existsSync(file),
      `missing ${path.basename(file)}: run npm run eval:results`,
    );
    assert.equal(
      fs.readFileSync(file, "utf8"),
      JSON.stringify(r, null, 2) + "\n",
      `${path.basename(file)} differs from what ${RULES_VERSION} scores; a rules change needs a new RULES_VERSION`,
    );
    // The record agrees with the report the floors in plan-golden.test.ts read.
    assert.deepEqual(
      r.perField,
      evaluatePlans(readFixture(name).cases, rulesExtractor).perField,
    );
  }
});

test("P-09b: no rules version scores lower than the one before it on the same labels (eval:compare --latest)", () => {
  for (const [set, list] of rulesHistory()) {
    for (let i = 1; i < list.length; i++) {
      const before = [...list.slice(0, i)]
        .reverse()
        .find((r) => r.fixtureSha256 === list[i].fixtureSha256);
      if (!before) continue;
      const c = compareResults(before, list[i], { countsOnly: true });
      assert.deepEqual(
        c.drops,
        [],
        `${set}: ${before.version} -> ${list[i].version}`,
      );
    }
  }
});
