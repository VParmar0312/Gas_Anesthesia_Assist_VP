/** S-520: a case found on ACGME's list keeps its mark, and one whose form was left keeps that time. Synthetic data only. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyFilingEvents, isFilingStates, nextFiling, type FilingEvent, type FilingState } from "../../../../expo/content/acgme/filingStatus";
import { addsToTotals, startingTotals } from "../../../../expo/content/acgme/startingTotals";
import { currentFilings } from "../../../../expo/content/acgme/currentFilings";
import { fingerprint } from "../../../../expo/content/acgme/filingStatus";
import { intendedValues } from "../../../../expo/content/acgme/fieldmap";
import { deriveRequirements } from "../../../../expo/content/cases";
import { row } from "../../../../expo/tests/helpers/cases";

const at = (day: number, hour = 12) => new Date(2026, 11, day, hour).toISOString();
const day = (d: number) => `2026-12-${String(d).padStart(2, "0")}`;
/** 31 spinals on ACGME, read and saved on 21 Dec at 18:00. */
const totals = startingTotals(day(21), { spinal: 31 }, new Date(2026, 11, 21, 18), null);
const heldAt = (when: string, from: "form" | "restore"): FilingState => ({ status: "held", heldAt: when, from });
const read = (when: string): FilingEvent => ({ type: "listRead", at: when, found: "M-1", mapVersion: 1 });
const saved: FilingEvent = { type: "saved", complete: true, fingerprint: "aaaaaaaa" };

test("S-520 (1): a case found after the cutoff and dated after the as-of day adds 1, before and after it is saved", () => {
  const found = applyFilingEvents(heldAt(at(22), "restore"), [read(at(23))]);
  assert.equal(addsToTotals(totals, day(22), found), true, "found");
  const now = nextFiling(found, saved);
  assert.equal(now.status, "filed");
  assert.equal(addsToTotals(totals, day(22), now), true, "saved");
  assert.equal(nextFiling(now, { ...saved, fingerprint: "bbbbbbbb" } as FilingEvent).status, "changed", "a later edit still shows");
  assert.equal(nextFiling(nextFiling(now, { ...saved, fingerprint: "bbbbbbbb" } as FilingEvent), saved).status, "filed", "and is undone");
  assert.ok(isFilingStates({ "G-AAAA2": now }));
});

test("S-520 (1): the log compares such a case with its own values, as before", () => {
  const c = row("G-AAAA2", day(22));
  const now = applyFilingEvents(heldAt(at(22), "restore"), [read(at(23)), { ...saved, fingerprint: fingerprint(intendedValues(c)) } as FilingEvent]);
  assert.equal(currentFilings([c], { "G-AAAA2": now })["G-AAAA2"].status, "filed");
  assert.equal(currentFilings([{ ...c, site: "Ambulatory" }], { "G-AAAA2": now })["G-AAAA2"].status, "changed");
});

test("S-520 (2): a form left before the cutoff and found after it adds 0 once its date is moved past the as-of day", () => {
  const found = applyFilingEvents({ status: "ready" }, [{ type: "leftForm", at: at(20) }, read(at(23))]);
  assert.equal(found.status, "filed");
  assert.equal(addsToTotals(totals, day(20), found), false, "its own date");
  assert.equal(addsToTotals(totals, day(23), found), false, "re-dated: it is one of ACGME's 31 already");
  const c = row("G-AAAA2", day(23), { anesthesia: ["Spinal"] } as never);
  assert.equal(deriveRequirements([], [c], undefined, { totals, filings: { "G-AAAA2": found } }).find((r) => r.ruleId === "spinal")!.completed, 31);
});

test("S-520 (2): it adds 0 while it is still looked for too, and a form left after the cutoff adds 1", () => {
  assert.equal(addsToTotals(totals, day(23), heldAt(at(20), "form")), false, "held, re-dated");
  assert.equal(addsToTotals(totals, day(23), heldAt(at(22), "form")), true, "left after the number was read");
  assert.equal(addsToTotals(totals, day(23), applyFilingEvents({ status: "ready" }, [{ type: "leftForm", at: at(22) }, read(at(23))])), true);
  const back = applyFilingEvents({ status: "ready" }, [{ type: "leftForm", at: at(20) }, { type: "saidNotOnAcgme", complete: true }]);
  assert.equal(addsToTotals(totals, day(23), back), true, "Not on ACGME takes the time away");
});

test("S-520 (2): over every day the form was left, found and moved to, a case in ACGME's number never adds", () => {
  let double = 0, seen = 0;
  for (let done = 1; done <= 21; done++)
    for (let left = done; left <= 21; left++)
      for (let found = left; found <= 28; found++)
        for (const moved of [done, 21, 22, 28]) {
          const s = applyFilingEvents({ status: "ready" }, [{ type: "leftForm", at: at(left, 9) }, read(at(found, 10))]);
          seen++;
          if (addsToTotals(totals, day(moved), s)) double++;
        }
  console.log(`  ${double} of ${seen} counted twice`);
  assert.equal(double, 0);
});
