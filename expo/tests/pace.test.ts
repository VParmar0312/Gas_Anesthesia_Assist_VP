/** D-16: pace, forecast and ordering against the ACGME minimums. */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  academicYear,
  elapsed,
  paceRows,
  residencyEnd,
} from "../content/acgme/pace";

const res = { start: "2027-07-01", years: 3 as const };
const row = (
  id: string,
  ruleId: string,
  minimum: number,
  completed: number,
) => ({ id, ruleId, title: id, minimum, completed });

test("residency span and elapsed share", () => {
  assert.equal(residencyEnd(res), "2030-07-01");
  assert.equal(elapsed(res, "2027-06-01"), 0);
  assert.equal(elapsed(res, "2031-01-01"), 1);
  assert.ok(Math.abs(elapsed(res, "2028-07-01") - 1 / 3) < 0.001);
});

test("one third through: expected, status, forecast and shortfall", () => {
  const rows = paceRows(
    [
      row("vaginal", "vaginal-delivery", 40, 5),
      row("cesarean", "cesarean", 20, 9),
      row("cardiac", "cardiac", 20, 20),
    ],
    res,
    "2028-07-01",
  );
  const by = Object.fromEntries(rows.map((r) => [r.id, r]));
  assert.equal(by.vaginal.expected, 13);
  assert.equal(by.vaginal.status, "behind");
  assert.equal(by.vaginal.behindBy, 8);
  assert.equal(by.vaginal.forecast, 15);
  assert.equal(by.vaginal.shortfall, 25);
  assert.equal(by.vaginal.pr, "4.4.c.1.a");
  assert.equal(by.cesarean.status, "on pace");
  assert.equal(by.cesarean.shortfall, 0);
  assert.equal(by.cardiac.status, "met");
  assert.deepEqual(
    rows.map((r) => r.id),
    ["vaginal", "cesarean", "cardiac"],
  ); // deficits first, met last
});

test("no forecast in the first 5% of the residency; per-month need is shown", () => {
  const [r] = paceRows([row("spinal", "spinal", 40, 1)], res, "2027-07-20");
  assert.equal(r.forecast, null);
  assert.equal(r.shortfall, 0);
  assert.equal(r.perMonth, 1.2); // 39 left over about 35.4 months = 1.10, rounded up to the next 0.1
});

test("academic year runs 1 July to 30 June", () => {
  assert.deepEqual(academicYear("2027-11-30"), {
    start: "2027-07-01",
    end: "2028-06-30",
  });
  assert.deepEqual(academicYear("2028-03-01"), {
    start: "2027-07-01",
    end: "2028-06-30",
  });
});
