/** D-14: undo and 30-day trash for ACGME-shaped cases. */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  daysLeft,
  isTrash,
  moveToTrash,
  purgeTrash,
  restoreFromTrash,
} from "../content/acgme/trash";
import { draftFromTemplate, starterTemplates } from "../content/acgme/quickLog";

const ctx = {
  today: "2027-08-14",
  yearInProgram: 2 as const,
  site: "Main OR",
  attending: "Attending A",
};
const a = { ...draftFromTemplate(starterTemplates[0], ctx), caseId: "G-AAAA2" };
const b = { ...draftFromTemplate(starterTemplates[1], ctx), caseId: "G-AAAA3" };
const now = new Date("2027-08-14T12:00:00Z");

test("delete moves the case to the trash; restore puts it back unchanged", () => {
  const del = moveToTrash([a, b], [], "G-AAAA2", now);
  assert.deepEqual(
    del.cases.map((c) => c.caseId),
    ["G-AAAA3"],
  );
  assert.equal(del.trash[0].case, a);
  assert.ok(isTrash(del.trash));
  const back = restoreFromTrash(del.cases, del.trash, "G-AAAA2");
  assert.deepEqual(back.cases.map((c) => c.caseId).sort(), [
    "G-AAAA2",
    "G-AAAA3",
  ]);
  assert.deepEqual(back.trash, []);
  assert.deepEqual(
    back.cases.find((c) => c.caseId === "G-AAAA2"),
    a,
  );
});

test("unknown IDs change nothing; restoring never duplicates a case", () => {
  assert.deepEqual(moveToTrash([a], [], "G-ZZZZZ", now), {
    cases: [a],
    trash: [],
  });
  const trash = [{ case: a, deletedAt: now.toISOString() }];
  assert.deepEqual(restoreFromTrash([a], trash, "G-AAAA2").cases, [a]);
});

test("trash keeps items for 30 days, then purges them", () => {
  const t = [
    { case: a, deletedAt: "2027-07-16T12:00:01Z" }, // 29.99 days ago
    { case: b, deletedAt: "2027-07-15T12:00:00Z" }, // 30 days ago
  ];
  assert.deepEqual(
    purgeTrash(t, now).map((x) => x.case.caseId),
    ["G-AAAA2"],
  );
  assert.equal(daysLeft({ case: a, deletedAt: now.toISOString() }, now), 30);
  assert.equal(daysLeft(t[1], now), 0);
});
