// S-007, F16: Repeat last × N (packet 007). Synthetic cases only.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  TALLY_CAP,
  clampTally,
  tallyRepeat,
  withoutBatch,
} from "../features/log/tally";
import { draftFromTemplate, starterTemplates } from "../content/acgme/quickLog";
import type { AcgmeCase } from "../content/acgme/caseModel";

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
