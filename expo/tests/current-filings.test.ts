import { test } from "node:test";
import assert from "node:assert/strict";
import { currentFilings } from "../content/acgme/currentFilings";
import { readyToFile } from "../content/acgme/batch";
import { intendedValues } from "../content/acgme/fieldmap";
import { fingerprint, type FilingState } from "../content/acgme/filingStatus";
import { startFlow } from "../content/acgme/filingFlow";
import { changedSinceFiling } from "../content/weeklyReview";
import { parseBoard, planFromLines } from "../content/acgme/board";

const [planned] = planFromLines(
  parseBoard("Lap chole GA 55F", []),
  "2026-12-10",
  { site: "Main", yearInProgram: 1 },
);
const c = { ...planned.draft, attending: "Example", reconcile: [] };
const id = c.caseId;
const receipt: FilingState = {
  status: "filed",
  filedAt: "2026-12-10",
  acgmeCaseNumber: "123",
  mapVersion: 1,
  fingerprint: fingerprint(intendedValues(c)),
};

test("D-31c: form edits change the display after restart without changing the receipt or inviting resubmission", () => {
  const saved = { [id]: receipt };
  assert.deepEqual(readyToFile([c], {}), [c]);
  assert.equal(
    currentFilings(
      [{ ...c, note: "private", procedure: "private label" }],
      saved,
    ),
    saved,
  );
  const edited = { ...c, site: "Another" };
  const view = currentFilings([edited], saved);
  assert.equal(view[id].status, "changed");
  assert.equal(changedSinceFiling([edited], view), 1);
  assert.equal(saved[id].status, "filed");
  assert.equal(startFlow(view[id]).step, "filed");
  assert.deepEqual(readyToFile([edited], view), []);
  assert.deepEqual(
    currentFilings(JSON.parse(JSON.stringify([edited])), saved),
    view,
  );
  assert.deepEqual(currentFilings([c], view), saved);
});

test("D-31c: a missing map, imported case or pending submission cannot be promoted by comparing local values", () => {
  for (const state of [
    { ...receipt, mapVersion: 88 },
    { ...receipt, fingerprint: "imported" },
    { ...receipt, fingerprint: "legacy" },
    {
      status: "submitted" as const,
      submittedAt: "2026-12-10",
      fingerprint: receipt.fingerprint,
      mapVersion: 1,
    },
    { status: "ready" as const },
  ]) {
    const saved = { [id]: state };
    assert.equal(currentFilings([{ ...c, site: "Another" }], saved), saved);
  }
});
