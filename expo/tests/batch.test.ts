/** D-26: batch filing queue. Synthetic data only. */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  advance,
  canFileNow,
  confirmLater,
  current,
  finished,
  progressLabel,
  readyToFile,
  startBatch,
} from "../content/acgme/batch";
import { AcgmeCase } from "../content/acgme/caseModel";
import { FilingState, fingerprint } from "../content/acgme/filingStatus";
import { fieldMap, intendedValues } from "../content/acgme/fieldmap";
import { currentFilings } from "../content/acgme/currentFilings";
import { submitAllQueue } from "../content/acgme/filingRun";
import { displayStatus } from "../content/caseNow";
import { isGasCases, newCase, type GasCase } from "../content/caseWorkspace";
import { isAcgmeCases } from "../content/acgme/quickLog";
import { changeLogAnswer } from "../content/logQuestions";
import { Store } from "../services/store";
import { casesOver } from "../services/caseChange";
import { editCaseFields } from "../services/workspaceLog";
import { addDays, localDate } from "../content/serviceDay";
import { receiptAction } from "../features/log/receiptModel";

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
    readyToFile(cases, states, undefined, "2027-03-05").map((c) => c.caseId),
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
  assert.deepEqual(readyToFile([{...c, reconcile: ["Review imported fields"]}], {}, undefined, "2027-03-02"), []);
  assert.deepEqual(readyToFile([c], {}, undefined, "2027-03-02"), [c]);
});

// U3.3 (S-005, S-102): the log sheet's "Log and file now" and the edit of a filed case. Synthetic data only.
test("U3.3: canFileNow is true for a complete case in Ready to file, false once submitted, filed or changed", () => {
  const c = mk("G-AAAA2", "2026-12-01");
  const none = new Map<string, string>();
  assert.equal(canFileNow(c, {}, none), true);
  assert.equal(canFileNow(c, { [c.caseId]: { status: "ready" } }, none), true);
  assert.equal(canFileNow(c, {}, null), false, "not until the review list is known");
  assert.equal(canFileNow(undefined, {}, none), false);
  assert.equal(canFileNow({ ...c, attending: "" }, {}, none), false, "incomplete");
  assert.equal(
    canFileNow(c, {}, new Map([[c.caseId, "case-1"]])),
    false,
    "a case with a question open needs review first",
  );
  const sent = {
    mapVersion: 1,
    fingerprint: "0123abcd",
  };
  for (const s of [
    { status: "submitted", submittedAt: "2026-12-01", ...sent },
    { status: "filed", acgmeCaseNumber: "1", filedAt: "2026-12-01", ...sent },
    { status: "changed", acgmeCaseNumber: "1", filedAt: "2026-12-01", ...sent },
  ] as FilingState[])
    assert.equal(canFileNow(c, { [c.caseId]: s }, none), false, s.status);
});

test("U3.3 (ADR-001): changing a filed case from the log sheet marks it changed; it leaves Ready to file and Submit all", async () => {
  const now = new Date("2026-12-13T12:00:00Z");
  const draft: AcgmeCase = {
    kind: "procedure",
    caseId: "G-7K3Q9",
    date: "2026-12-12",
    yearInProgram: 1,
    ageBand: "12 to <65 years",
    site: "Main OR",
    attending: "Attending A",
    asa: 2,
    emergency: false,
    anesthesia: ["General"],
    lifeThreatening: "None",
    difficultAirway: "None",
    airwayTechniques: [],
    vascularAccess: [],
    monitoring: [],
  };
  const other = mk("G-BBBB3", "2026-12-11");
  const disk = new Map<string, string>();
  const kv = {
    getItem: async (k: string) => disk.get(k) ?? null,
    setItem: async (k: string, v: string) => {
      disk.set(k, v);
    },
  };
  const logged: GasCase = {
    ...newCase("case-1", draft, "manual", "x", now),
    loggedAt: now.toISOString(),
  };
  const workspace = new Store<GasCase[]>(kv, "workspace", [logged], isGasCases);
  const log = new Store<AcgmeCase[]>(kv, "log", [draft, other], isAcgmeCases);
  const states: Record<string, FilingState> = {
    [draft.caseId]: {
      status: "filed",
      acgmeCaseNumber: "123",
      filedAt: "2026-12-12",
      mapVersion: fieldMap.version,
      fingerprint: fingerprint(intendedValues(draft)),
    },
  };
  assert.equal(currentFilings(log.snapshot().data, states)[draft.caseId].status, "filed");
  await editCaseFields(
    casesOver({ pages: workspace, log }),
    "case-1",
    (x) => changeLogAnswer(x, "attending", ["Attending B"], now),
    ["attending"],
  );
  const rows = log.snapshot().data;
  assert.equal(rows[0].attending, "Attending B", "Gas's own copy changed");
  const view = currentFilings(rows, states);
  assert.equal(view[draft.caseId].status, "changed");
  assert.equal(states[draft.caseId].status, "filed", "the read-back receipt is not touched");
  const ready = readyToFile(rows, view).map((c) => c.caseId);
  assert.deepEqual(ready, [other.caseId]);
  assert.ok(!submitAllQueue(other.caseId, ready).includes(draft.caseId));
  assert.equal(canFileNow(rows[0], view, new Map()), false);
  assert.equal(
    displayStatus(workspace.snapshot().data[0], view[draft.caseId].status),
    "changed",
  );
});

// S-163 (owner item GAS2-S3-2): a case dated after today waits for its day. Not in Ready to file, not in Submit all, no
// File now; the same case dated today is offered everywhere. Synthetic data only.
test("S-163: a case dated tomorrow is not ready to file, not in Submit all and cannot be filed now; dated today it is", () => {
  const today = "2026-12-20";
  const none = new Map<string, string>();
  const other = mk("G-BBBB3", "2026-12-19");
  const tomorrow = mk("G-CCCC4", addDays(today, 1));
  const ready = readyToFile([other, tomorrow], {}, none, today).map((c) => c.caseId);
  assert.deepEqual(ready, [other.caseId]);
  assert.ok(!submitAllQueue(other.caseId, ready).includes(tomorrow.caseId), "not in Submit all");
  assert.equal(canFileNow(tomorrow, {}, none, today), false);
  assert.equal(receiptAction([tomorrow], canFileNow(tomorrow, {}, none, today), true), undefined, "no File now on the receipt");
  // The next day, the same case is offered everywhere.
  const next = addDays(today, 1);
  assert.deepEqual(readyToFile([other, tomorrow], {}, none, next).map((c) => c.caseId), [other.caseId, tomorrow.caseId]);
  assert.ok(submitAllQueue(other.caseId, readyToFile([other, tomorrow], {}, none, next).map((c) => c.caseId)).includes(tomorrow.caseId));
  // Dated today it is offered at once.
  const sameDay = { ...tomorrow, date: today };
  assert.deepEqual(readyToFile([other, sameDay], {}, none, today).map((c) => c.caseId), [other.caseId, sameDay.caseId]);
  assert.equal(canFileNow(sameDay, {}, none, today), true);
  assert.equal(receiptAction([sameDay], canFileNow(sameDay, {}, none, today), true), "file");
});

test("S-163: the three-argument calls (badge, Log and file now, the receipt) read the phone's clock", () => {
  // NativeShellTabs, LogFlow's `fileable` and quickLogState call these without a day: the default is today.
  const today = localDate();
  const none = new Map<string, string>();
  const future = mk("G-DDDD5", addDays(today, 1));
  const now = { ...future, date: today };
  assert.deepEqual(readyToFile([future], {}, none), []);
  assert.equal(canFileNow(future, {}, none), false, "no Log and file now for a case dated tomorrow");
  assert.equal(receiptAction([future], canFileNow(future, {}, none), true), undefined);
  assert.deepEqual(readyToFile([now], {}, none), [now]);
  assert.equal(canFileNow(now, {}, none), true);
  assert.equal(receiptAction([now], canFileNow(now, {}, none), true), "file");
});
