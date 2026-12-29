// S-007, F16: Repeat last × N (packet 007). Synthetic cases only.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  TALLY_CAP,
  clampTally,
  tallyRepeat,
  withoutBatch,
} from "../features/log/tally";
import { draftFromTemplate } from "../content/acgme/quickLog";
import { answeredStarters as starterTemplates } from "./fixtures/starters";
import type { AcgmeCase } from "../content/acgme/caseModel";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { FilingState } from "../content/acgme/filingStatus";

/** The filing store once it has loaded without an error. */
const known = (data: Record<string, FilingState>) => ({ loaded: true, error: null, data });

const ctx = {
  today: "2027-01-09",
  yearInProgram: 2 as const,
  site: "Synthetic General",
  attending: "Dr Test",
};
const last = draftFromTemplate(
  starterTemplates.find((t) => t.id === "labor-epidural")!,
  ctx,
);

test("S-007 F16: × 3 makes three complete cases with distinct IDs, dated today, copied from the last case", () => {
  const out = tallyRepeat([last], 3, "2027-01-10");
  assert.ok(out);
  assert.equal(out.length, 3);
  const ids = new Set([last.caseId, ...out.map((c) => c.caseId)]);
  assert.equal(ids.size, 4);
  for (const c of out) {
    assert.equal(c.date, "2027-01-10");
    assert.equal(c.kind, last.kind);
    assert.deepEqual(
      c.kind === "procedure" && c.anesthesia,
      last.kind === "procedure" && last.anesthesia,
    );
  }
});

test("S-007 F16: a fixed random source still gives distinct IDs (no collision inside the batch)", () => {
  const out = tallyRepeat([last], 5, "2027-01-10", () => 0.5);
  assert.ok(out);
  assert.equal(new Set(out.map((c) => c.caseId)).size, 5);
});

test("S-007 F16: the tally is capped at 10 and never below 1", () => {
  assert.equal(TALLY_CAP, 10);
  assert.equal(clampTally(25), 10);
  assert.equal(clampTally(0), 1);
  assert.equal(clampTally(Number.NaN), 1);
  assert.equal(tallyRepeat([last], 99, "2027-01-10")?.length, 10);
});

test("S-007 F16: no last case, or an incomplete copy, logs nothing (the confirm card opens instead)", () => {
  assert.equal(tallyRepeat([], 3, "2027-01-10"), undefined);
  const incomplete = { ...last, attending: "" } as AcgmeCase;
  assert.equal(tallyRepeat([incomplete], 3, "2027-01-10"), undefined);
});

test("S-007 F16: Undo removes the whole batch and keeps everything else", () => {
  const other = { ...last, caseId: "G-OTHER" } as AcgmeCase;
  const batch = tallyRepeat([last], 3, "2027-01-10")!;
  const after = [last, ...batch, other];
  assert.deepEqual(
    withoutBatch(after, batch).map((c) => c.caseId),
    [last.caseId, "G-OTHER"],
  );
});

// U3.5 (S-007, B-15): the save receipt is a toast with Undo on every receipt; Undo puts the log back as it was.
test("U3.5: Undo on a single save that cannot be filed now still shows, and restores the log", async () => {
  const { receiptAction, receiptCases, receiptLabel, receiptUndo, undoReceipt } = await import(
    "../features/log/receiptModel"
  );
  const earlier = draftFromTemplate(starterTemplates.find((t) => t.id === "cesarean-spinal")!, ctx);
  // A store write is an updater over the stored list, as acgmeCaseStore.update runs it.
  let log: AcgmeCase[] = [earlier];
  const update = (f: (v: AcgmeCase[]) => AcgmeCase[]) => (log = f(log));
  const before = [...log];
  const saved = { ...last, caseId: "G-7K3QA" } as AcgmeCase;
  update((v) => [...v, saved]);
  const all = receiptCases(saved, []);
  assert.deepEqual(all, [saved]);
  assert.equal(receiptLabel(all), "G-7K3QA");
  // Not fileable now (filing not loaded, a review pending, a student): no File now, but Undo all the same.
  assert.equal(receiptAction(all, false, true), undefined);
  assert.equal(receiptAction(all, true, false), undefined, "a student's receipt never offers filing");
  assert.equal(receiptAction(all, true, true), "file");
  assert.equal(receiptUndo(all, log, known({})), true);
  assert.equal(receiptUndo(all, log, known({ [saved.caseId]: { status: "ready" } })), true, "ready to file is still undoable");
  update((v) => undoReceipt(v, all));
  assert.deepEqual(log, before);
  assert.equal(receiptUndo(all, log, known({})), false, "once undone, the receipt has nothing to undo");
});

test("U3.5: Undo on a × N batch removes the batch and keeps a case logged after it", async () => {
  const { receiptCases, receiptLabel, receiptUndo, undoReceipt } = await import("../features/log/receiptModel");
  let log: AcgmeCase[] = [last];
  const update = (f: (v: AcgmeCase[]) => AcgmeCase[]) => (log = f(log));
  const batch = tallyRepeat(log, 3, "2027-01-10")!;
  update((v) => [...v, ...batch]);
  const later = { ...last, caseId: "G-7K3QB" } as AcgmeCase;
  update((v) => [...v, later]);
  const all = receiptCases(batch[2], batch);
  assert.equal(receiptLabel(all), "3 cases");
  assert.equal(receiptUndo(all, log, known({})), true);
  update((v) => undoReceipt(v, all));
  assert.deepEqual(log, [last, later]);
  // A receipt for one save that is not the batch's last case covers that case alone.
  assert.deepEqual(receiptCases(batch[0], batch), [batch[0]]);
});

// D-13, ADR-001: a case that went to ACGME is never removed from the receipt. Undo would orphan its filing record and
// read-back could no longer mark a submitted case filed.
test("U3.5: a receipt whose case was submitted, filed or changed since filing offers no Undo", async () => {
  const { receiptCases, receiptUndo } = await import("../features/log/receiptModel");
  const saved = { ...last, caseId: "G-7K3QC" } as AcgmeCase;
  const log = [saved];
  const one = receiptCases(saved, []);
  const sent = { submittedAt: "2027-01-10T10:00:00Z", mapVersion: 1, fingerprint: "f" };
  const done = { acgmeCaseNumber: "A1", filedAt: "2027-01-10T10:05:00Z", mapVersion: 1, fingerprint: "f" };
  assert.equal(receiptUndo(one, log, known({ [saved.caseId]: { status: "submitted", ...sent } })), false);
  assert.equal(receiptUndo(one, log, known({ [saved.caseId]: { status: "filed", ...done } })), false);
  assert.equal(receiptUndo(one, log, known({ [saved.caseId]: { status: "changed", ...done } })), false);
  // A × N batch with one case filed offers no Undo for the batch either.
  const batch = tallyRepeat([last], 3, "2027-01-10")!;
  const all = receiptCases(batch[2], batch);
  assert.equal(receiptUndo(all, [last, ...batch], known({ [batch[1].caseId]: { status: "submitted", ...sent } })), false);
  assert.equal(receiptUndo(all, [last, ...batch], known({})), true);
});

// U3.5 fix pass (D-13, ADR-001): before the filing store loads, or when it cannot be read, its data is empty, so a
// submitted, filed or changed case looked unsent and Undo showed. Fails on the patch before this fix, where receiptUndo
// read only the store's data (an empty map passed every case).
test("U3.5: no Undo while the filing store is loading or unreadable, for one case or a batch", async () => {
  const { receiptCases, receiptUndo } = await import("../features/log/receiptModel");
  const saved = { ...last, caseId: "G-7K3QD" } as AcgmeCase;
  const one = receiptCases(saved, []);
  assert.equal(receiptUndo(one, [saved], { loaded: false, error: null, data: {} }), false, "loading");
  assert.equal(receiptUndo(one, [saved], { loaded: true, error: "Could not read filing records.", data: {} }), false, "unreadable");
  assert.equal(receiptUndo(one, [saved], { loaded: false, error: "Could not read filing records.", data: {} }), false);
  const batch = tallyRepeat([last], 3, "2027-01-10")!;
  const all = receiptCases(batch[2], batch);
  assert.equal(receiptUndo(all, [last, ...batch], { loaded: false, error: null, data: {} }), false, "a batch while loading");
  // Once the store has loaded without an error, the same receipts offer Undo.
  assert.equal(receiptUndo(one, [saved], known({})), true);
  assert.equal(receiptUndo(all, [last, ...batch], known({})), true);
});

test("U3.5: the Log tab's receipt passes Undo only while its cases are in the log and unsent, and undo writes undoReceipt", () => {
  const read = (p: string) => readFileSync(join(__dirname, "..", p), "utf8").replace(/\s+/g, " ");
  const receipt = read("features/log/Receipt.tsx");
  assert.match(receipt, /const filing = useStore\(filingStore\);/);
  assert.match(receipt, /const undo = receiptUndo\(savedAll, cases, filing\);/);
  assert.match(receipt, /<Toast receipt message=\{`Saved \$\{savedLabel\} · \$\{summary\(saved\)\}\$\{reached \? `\. \$\{reached\}` : ""\}`\} onUndo=\{undo \? onUndo : undefined\}/);
  assert.doesNotMatch(receipt, /actionable/);
  const state = read("features/log/quickLogState.ts");
  assert.match(state, /await acgmeCaseStore\.update\(\(v\) => undoReceipt\(v, undone\)\);/);
  // The handler refuses a stale tap on a case that went to ACGME after the toast was drawn.
  assert.match(state, /if \(!receiptUndo\(undone, cases, filing\)\) return; try \{ await acgmeCaseStore\.update/);
});
