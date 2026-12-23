/** D-16: pace, forecast and ordering against the ACGME minimums. */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  academicYear,
  elapsed,
  paceRows,
  residencyEnd,
  paceStart,
} from "../content/acgme/pace";
import { deriveRequirements } from "../content/cases";
import { row as acgmeRow } from "./helpers/cases";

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

test("S-497: first-year cases of a four-year program count, but do not raise the forecast", () => {
  const four = { start: "2026-07-01", years: 4 as const };
  const blocks = (dates: string[]) =>
    dates.map((date, i) => acgmeRow(`G-AAA${"23456789"[i >> 3]}${"23456789"[i & 7]}`, date, { anesthesia: ["Peripheral nerve block, single shot"] }));
  const at = (today: string, dates: string[]) => {
    const [r] = paceRows(deriveRequirements([], blocks(dates), paceStart(four)).filter((x) => x.id === "block"), four, today);
    return [r.completed, r.forecast, r.shortfall];
  };
  const firstYear = Array.from({ length: 12 }, () => "2026-11-10");
  // 12 of 40 and none since: 12 is all the numbers say. Before: 235 on 25 Aug 2027.
  assert.deepEqual(at("2027-08-25", firstYear), [12, 12, 28]);
  assert.deepEqual(at("2028-07-01", firstYear), [12, 12, 28]);
  // 12 first, then 8 in the first third of the CA years: 12 + 8 x 3.
  assert.deepEqual(at("2028-07-01", [...firstYear, ...Array.from({ length: 8 }, () => "2027-12-01")]), [20, 36, 4]);
  // "On pace" says what the forecast says: none since the first year is behind, on every day of the CA years.
  const late = (today: string, dates: string[]) => paceRows(deriveRequirements([], blocks(dates), paceStart(four)).filter((x) => x.id === "block"), four, today)[0];
  const r = late("2028-07-01", firstYear);
  assert.deepEqual([r.status, r.expected, r.behindBy], ["behind", 21, 9]);
  for (const day of ["2027-09-15", "2028-03-01", "2029-06-30", "2030-06-01"])
    for (const since of [0, 3, 8, 15, 27]) {
      const x = late(day, [...firstYear, ...Array.from({ length: since }, () => "2027-08-01")]);
      assert.ok(x.status === "on pace" ? x.shortfall <= 1 : x.shortfall > 0, `${day}, ${since} since: ${x.status}, short ${x.shortfall}`);
    }
});
