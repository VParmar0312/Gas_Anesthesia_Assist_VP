/** D-14: undo and 30-day trash for ACGME-shaped cases. */
import { test } from "node:test";
import { Store } from "../services/store";
import { casesOver } from "../services/caseChange";
import { deleteLogged, restoreLogged } from "../services/logTrash";
import assert from "node:assert/strict";
import {
  daysLeft,
  isTrash,
  moveToTrash,
  purgeTrash,
  restoreFromTrash,
} from "../content/acgme/trash";
import {
  draftFromTemplate,
  isAcgmeCases,
} from "../content/acgme/quickLog";
import { answeredStarters as starterTemplates } from "./fixtures/starters";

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

function disk() {
  const contents = new Map<string, string>();
  let fail = "";
  const kv = {
    async getItem(k: string) {
      return contents.get(k) ?? null;
    },
    async setItem(k: string, v: string) {
      if (k === fail) throw Error("simulated interruption");
      contents.set(k, v);
    },
  };
  return {
    failAt(k: string) {
      fail = k;
    },
    async open() {
      const log = new Store(kv, "log", [a, b], isAcgmeCases);
      const trash = new Store(kv, "trash", [], isTrash);
      await Promise.all([log.load(), trash.load()]);
      const cases = casesOver({ log, trash });
      return {
        log,
        trash,
        cases,
        remove: () => deleteLogged(cases, log.snapshot().data[0], now),
        restore: () => restoreLogged(cases, trash.snapshot().data[0], now),
      };
    },
  };
}

test("D-14a: a queued change invalidates the rendered delete target", async () => {
  const f = await disk().open();
  const edit = f.cases.change((lists) => {
    const [first, second] = lists.log;
    return { next: { ...lists, log: [{ ...first, note: "changed on phone" }, second] }, result: undefined };
  });
  await assert.rejects(f.remove(), /changed/);
  await edit;
  assert.equal(f.log.snapshot().data[0].note, "changed on phone");
  assert.equal(f.trash.snapshot().data.length, 0);
  await f.remove();
  assert.equal(f.trash.snapshot().data[0].case.note, "changed on phone");
});

test("D-14a: a failed delete or restore can be retried after reopening either store", async () => {
  for (const fail of ["trash", "log"]) {
    const d = disk();
    let f = await d.open();
    d.failAt(fail);
    await assert.rejects(f.remove(), /did not save/);
    d.failAt("");
    f = await d.open();
    assert.deepEqual(f.log.snapshot().data, [a, b]);
    await f.remove();
    assert.equal(f.trash.snapshot().data.length, 1);
    assert.deepEqual(f.log.snapshot().data, [b]);
    d.failAt(fail);
    await assert.rejects(f.restore(), /did not save/);
    d.failAt("");
    f = await d.open();
    assert.equal(f.trash.snapshot().data.length, 1);
    await f.restore();
    // S-270: back in its own place, not at the end.
    assert.deepEqual(f.log.snapshot().data, [a, b]);
    assert.deepEqual(f.trash.snapshot().data, []);
  }
});

test("D-14a: conflicting copies survive either action and stale Undo never touches a later deletion", async () => {
  const f = await disk().open();
  await f.trash.update(() => [
    { case: { ...a, site: "Different" }, deletedAt: now.toISOString() },
  ]);
  await assert.rejects(f.remove(), /Both copies/);
  await assert.rejects(f.restore(), /Both copies/);
  assert.equal(f.trash.snapshot().data[0].case.site, "Different");
  assert.deepEqual(f.log.snapshot().data, [a, b]);
  const g = await disk().open();
  const [old] = await Promise.all([g.remove(), g.remove()]);
  assert.ok(old);
  await g.restore();
  await deleteLogged(g.cases, old.case, now);
  await assert.rejects(restoreLogged(g.cases, old, now), /no longer/);
  assert.deepEqual(g.log.snapshot().data, [b]);
  assert.equal(g.trash.snapshot().data.length, 1);
  assert.notEqual(g.trash.snapshot().data[0], old);
});
