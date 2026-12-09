/**
 * C-22a (D-21): the server's monthly budget rule (supabase/functions/_shared/meter.ts), with synthetic spend only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { callCost, PRICES } from "../content/ai/pricing";

// The Deno file is plain TypeScript with no Deno APIs, so Node can run it (same pattern as case-build-server.test.ts).
type Meter = typeof import("../../supabase/functions/_shared/meter");
const load = (): Promise<Meter> =>
  import(
    join(__dirname, "..", "..", "supabase", "functions", "_shared", "meter.ts")
  );
let meter: Meter;
test.before(async () => {
  meter = await load();
});

const now = new Date("2026-12-09T18:00:00Z");

test("C-22a: D-21 numbers: target $5, warning $10, ceiling $15", () => {
  assert.deepEqual(meter.BUDGET, { targetUsd: 5, warnUsd: 10, ceilingUsd: 15 });
});

test("C-22a: the server's cost matches the app's ADR-005 prices for the same usage", () => {
  const u = {
    input_tokens: 230,
    output_tokens: 590,
    cache_read_input_tokens: 5442,
    cache_creation_input_tokens: 0,
  };
  for (const model of Object.keys(PRICES))
    assert.equal(meter.costOf(PRICES[model], u), callCost(model, u), model);
});

test("C-22a: levels by month spend; the call is allowed until its worst case would pass $15", () => {
  assert.equal(meter.meterDecision(0, 0.003, now).level, "normal");
  assert.equal(meter.meterDecision(4.99, 0.003, now).level, "normal");
  assert.equal(meter.meterDecision(5, 0.003, now).level, "over-target");
  assert.equal(meter.meterDecision(10, 0.003, now).level, "warn");
  const last = meter.meterDecision(14.997, 0.003, now);
  assert.equal(last.allow, true, "exactly reaching the ceiling is allowed");
  const over = meter.meterDecision(14.998, 0.003, now);
  assert.equal(over.allow, false);
  assert.equal(over.level, "ceiling");
  assert.equal(over.resumes, "2027-01-01");
  assert.ok(Math.abs(over.remainingUsd - 0.002) < 1e-9);
});

test("C-22a: bad inputs never loosen the ceiling", () => {
  assert.equal(meter.meterDecision(Number.NaN, 0.003, now).spentUsd, 0);
  assert.equal(
    meter.meterDecision(20, -5, now).allow,
    false,
    "a negative reserve does not let a spent budget through",
  );
  assert.equal(meter.meterDecision(15.5, 0, now).remainingUsd, 0);
});

test("C-22a: worst case for one case-builder call on Haiku is well under a cent", () => {
  // 6,000-character plan plus a 10.5 KB system prompt, all billed as new input, and the full 4,000 output tokens.
  const w = meter.worstCaseUsd(PRICES["claude-haiku-5-5"], 6000 + 10500, 4000);
  assert.ok(w > 0.0025 && w < 0.003, `worst case ${w}`);
  // At the measured $0.00037 a plan, $15 is about 40,000 plans; the worst case still allows about 5,000.
  assert.ok(meter.BUDGET.ceilingUsd / w > 5000);
});

test("C-22a: month starts on the 1st, UTC", () => {
  assert.equal(meter.monthStart(now), "2026-12-01T00:00:00.000Z");
  assert.equal(
    meter.monthStart(new Date("2027-01-01T00:30:00-08:00")),
    "2027-01-01T00:00:00.000Z",
  );
});
