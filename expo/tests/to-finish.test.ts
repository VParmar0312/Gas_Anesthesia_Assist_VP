// S-007 (packet 007): a To-finish row owing one field is completed in one tap, without opening the case. Synthetic only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { finishRow, finishWith, isToFinish } from "../features/log/toFinish";
import {
  asUnfinished,
  canSave,
  draftFromTemplate,
  isAcgmeCases,
} from "../content/acgme/quickLog";
import { answeredStarters as starterTemplates } from "./fixtures/starters";
import { asGiven, caseProblems, type AcgmeCase } from "../content/acgme/caseModel";

const ctx = {
  today: "2027-01-10",
  yearInProgram: 2 as const,
  site: "Synthetic General",
  attending: "Dr Test",
};
const complete = draftFromTemplate(
  starterTemplates.find((t) => t.id === "cesarean-spinal")!,
  ctx,
);
const owing = (patch: Partial<AcgmeCase>) =>
  asUnfinished({ ...complete, ...patch } as AcgmeCase);
const now = new Date("2027-01-10T18:00:00Z");

test("S-007: a case saved without its attending shows the resident's attendings as chips; one tap completes it", () => {
  const c = owing({ attending: "" });
  assert.equal(caseProblems(c).length, 1);
  assert.ok(isToFinish(c));
  const row = finishRow(c, { attendings: ["Dr Alpha", "Dr Beta"] });
  assert.equal(row.field, "attending");
  assert.deepEqual(row.options, ["Dr Alpha", "Dr Beta"]);
  const done = finishWith(c, row.field!, row.options[0], now);
  assert.ok(done);
  assert.equal(done.attending, "Dr Alpha");
  assert.ok(canSave(done));
  assert.equal(done.reconcile, undefined);
  assert.equal(isToFinish(done), false);
  assert.equal(done.caseId, c.caseId);
});

test("S-007: an owed ASA class offers only values the ACGME form accepts, and a tap on one completes the case", () => {
  const c = owing({ asa: undefined } as Partial<AcgmeCase>);
  // S-376: the stored row passes the store's validator, and is still known to owe its ASA class.
  assert.ok(isAcgmeCases([c]));
  assert.deepEqual(caseProblems(asGiven(c)), ["ASA class"]);
  const row = finishRow(c);
  assert.equal(row.field, "asa");
  assert.ok(row.options.length >= 1);
  const done = finishWith(c, "asa", row.options[0], now);
  assert.ok(done && canSave(done));
});

test("S-007: two owed fields give no one-tap chips (the case opens instead)", () => {
  const c = owing({ attending: "", site: "" });
  assert.equal(caseProblems(c).length, 2);
  const row = finishRow(c, {
    attendings: ["Dr Alpha"],
    sites: ["Synthetic General"],
  });
  assert.equal(row.field, undefined);
  assert.deepEqual(row.options, []);
  assert.equal(row.missing.length, 2);
});

test("S-007: an owed typed field with no history offers no chip; Gas does not invent a name (D-22)", () => {
  const row = finishRow(owing({ attending: "" }), {});
  assert.deepEqual(row.options, []);
});

test("S-007: a value the form refuses, or an identifier typed as a name, leaves the case as it was", () => {
  const c = owing({ asa: undefined } as Partial<AcgmeCase>);
  assert.equal(finishWith(c, "asa", "9", now), undefined);
  const a = owing({ attending: "" });
  assert.equal(finishWith(a, "attending", "MRN 12345678", now), undefined);
});

test("S-007: a migrated case's own confirmations are not To finish, and they survive a one-tap answer", () => {
  const migrated = { ...complete, reconcile: ["Check the date"] } as AcgmeCase;
  assert.equal(isToFinish(migrated), false);
  const c = {
    ...complete,
    attending: "",
    reconcile: ["Check the date", "Finish: Attending"],
  } as AcgmeCase;
  const done = finishWith(c, "attending", "Dr Alpha", now);
  assert.deepEqual(done?.reconcile, ["Check the date"]);
});
