import assert from "node:assert/strict";
import { test } from "node:test";
import { addDays, localDate, logDay, serviceDay } from "../content/serviceDay";
import { fileText } from "./helpers/source";

test("W-03l: relabel a pinned day without rescheduling it across midnight", () => {
  const first = serviceDay("2026-12-31");
  assert.equal(first.when, "Tomorrow");
  assert.equal(first.date, "2027-01-01");
  assert.deepEqual(serviceDay(first.date, first.date), {
    date: first.date,
    when: "Today",
    tomorrow: "2027-01-02",
  });
  assert.equal(serviceDay("2027-01-02", first.date).when, first.date);
  assert.equal(serviceDay("2026-12-30", first.date).when, first.date);
  assert.equal(serviceDay("2027-01-02").date, "2027-01-03");
});

test("D-08c: dates are local and consecutive across leap and daylight saving boundaries", () => {
  for (const [year, month, day, expected] of [
    [2024, 2, 28, "2024-02-29"],
    [2024, 2, 29, "2024-03-01"],
    [2026, 3, 8, "2026-03-09"],
    [2026, 11, 1, "2026-11-02"],
    [2026, 12, 31, "2027-01-01"],
  ] as const) {
    const first = localDate(new Date(year, month - 1, day, 0, 1));
    const last = localDate(new Date(year, month - 1, day, 23, 59));
    assert.equal(first, last);
    assert.equal(addDays(first, 1), expected);
    assert.equal(addDays(expected, -1), first);
  }
});

test("S-075: Just log it logs today, never on the intake default of tomorrow", () => {
  assert.equal(logDay("2026-12-17", serviceDay("2026-12-17").date), "2026-12-17");
  // An explicit Tomorrow is still not a future log; an earlier chosen day is kept.
  assert.equal(logDay("2026-12-31", serviceDay("2026-12-31").tomorrow), "2026-12-31");
  assert.equal(logDay("2026-12-17", "2026-12-10"), "2026-12-10");
  assert.equal(logDay("2026-12-17", "2026-12-17"), "2026-12-17");
});

test("S-075: both Just log it paths date the case with logDay", () => {
  for (const file of ["features/capture/CaptureSheet.tsx", "app/paste-plan.tsx"]) {
    const src = fileText(file);
    assert.match(src, /logNow \? logDay\(today, date\) : date/, file);
    assert.match(src, /import \{ logDay \} from "\.\.\/(\.\.\/)?content\/serviceDay"/, file);
  }
  // Capture: the log path's plannedForLog call takes the logDay date, not the raw intake day.
  const capture = fileText("features/capture/CaptureSheet.tsx");
  const call = capture.slice(capture.indexOf("const planned = plannedForLog"));
  assert.match(call.slice(0, call.indexOf(");")), /logNow \? logDay\(today, date\) : date/);
  // Paste a plan: the log path's plannedForLog call takes that same day.
  assert.match(fileText("app/paste-plan.tsx"), /plannedForLog\(parsed!, answers, ctx, day, taken\)/);
});
