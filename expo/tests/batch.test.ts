/** D-26: batch filing queue. Synthetic data only. */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  advance,
  confirmLater,
  current,
  finished,
  progressLabel,
  readyToFile,
  startBatch,
} from "../content/acgme/batch";
import { AcgmeCase } from "../content/acgme/caseModel";
import { FilingState } from "../content/acgme/filingStatus";

const mk = (
  caseId: string,
  date: string,
  attending = "Attending A",
): AcgmeCase => ({
  caseId,
  date,
  yearInProgram: 1,
  ageBand: "12 to <65 years",
  site: "Main OR",
  attending,
  kind: "pain",
  pain: "New patient evaluation",
});

test("ready to file: complete cases not yet submitted or filed, oldest first", () => {
  const cases = [
    mk("G-AAAA5", "2027-03-05"),
    mk("G-AAAA2", "2027-03-02"),
    mk("G-AAAA3", "2027-03-02", ""),
    mk("G-AAAA4", "2027-03-01"),
    mk("G-AAAA6", "2027-03-01"),
  ];
  const states: Record<string, FilingState> = {
    "G-AAAA4": {
      status: "filed",
      acgmeCaseNumber: "M-1",
      filedAt: "x",
      mapVersion: 1,
      fingerprint: "f",
    },
    "G-AAAA5": {
      status: "submitted",
      submittedAt: "x",
      mapVersion: 1,
      fingerprint: "f",
    },
  };
  assert.deepEqual(
    readyToFile(cases, states).map((c) => c.caseId),
    ["G-AAAA6", "G-AAAA2"],
  );
});

test("a batch walks one case at a time and ends with a summary", () => {
  let b = startBatch(["G-AAAA2", "G-AAAA3", "G-AAAA4", "G-AAAA5", "G-AAAA6"]);
  assert.equal(progressLabel(b), "Filing 1 of 5");
  b = advance(b, "G-AAAA2", "filed");
  assert.equal(progressLabel(b), "Filing 2 of 5");
  b = advance(b, "G-AAAA9", "filed");
  assert.equal(
    current(b),
    "G-AAAA3",
    "a stale message for another case is ignored",
  );
  b = advance(b, "G-AAAA3", "skipped");
  b = advance(b, "G-AAAA4", "unconfirmed");
  b = advance(b, "G-AAAA5", "filed");
  b = advance(b, "G-AAAA6", "filed");
  assert.ok(finished(b));
  assert.equal(
    progressLabel(b),
    "3 filed · 1 submitted, not confirmed · 1 skipped",
  );
  b = confirmLater(b, "G-AAAA4");
  assert.equal(progressLabel(b), "4 filed · 1 skipped");
  assert.deepEqual(
    confirmLater(b, "G-AAAA3"),
    b,
    "a skipped case is not filed by a later read",
  );
});

test("duplicates in the queue are filed once", () => {
  assert.deepEqual(startBatch(["G-AAAA2", "G-AAAA2"]).queue, ["G-AAAA2"]);
});

test("D-31a: a complete-looking migration waits for confirmation before filing", () => {
  const c = mk("G-AAAA2", "2027-03-02");
  assert.deepEqual(readyToFile([{...c, reconcile: ["Review imported fields"]}], {}), []);
  assert.deepEqual(readyToFile([c], {}), [c]);
});
