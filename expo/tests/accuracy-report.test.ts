import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { assessment, accuracyReport } from "../scripts/accuracy-report";

test("E-24: use exact fractions, distinguish missing evidence and reject inconsistent measurements", () => {
  assert.equal(assessment(949, 1000, 95), "Below");
  assert.equal(assessment(19, 20, 95), "Meets");
  assert.equal(assessment(99, 100, 99), "Meets");
  assert.equal(assessment(99, 100, 100), "Below");
  assert.equal(assessment(9, 10, 90), "Meets");
  assert.equal(assessment(0, 0, 100), "Unmeasured");
  assert.throws(() => assessment(2, 1, 95));
  assert.throws(() => assessment(NaN, 1, 95));
});

test("E-24: keep the board, golden plan and tuned follow-up sets separate and omit patient text", () => {
  const { markdown, gaps } = accuracyReport();
  assert.match(markdown, /plan-golden · anesthesia/);
  assert.match(markdown, /plan-heldout4 · anesthesia/);
  assert.match(markdown, /first-detail-golden · anesthesia/);
  assert.doesNotMatch(markdown, /first-detail-golden · weightKg/);
  assert.ok(gaps.includes("Deployment-specific model evidence"));
  assert.ok(gaps.includes("Live literature citations"));
  assert.doesNotMatch(markdown, /Dr\.|lap chole|@|MRN\s*\d/i);
});

test("P-09f: the committed ops/evals/accuracy.md is exactly what the generator prints", () => {
  // ADR-006 G7: the committed report had drifted (49/52 written, 51/52 measured). Regenerate with
  // `npm run --silent eval:accuracy > ../ops/evals/accuracy.md` whenever rules or fixtures change.
  const committed = readFileSync(join(__dirname, "..", "..", "ops", "evals", "accuracy.md"), "utf8");
  assert.equal(committed, accuracyReport().markdown);
});
