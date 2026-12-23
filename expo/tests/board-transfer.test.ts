import { test } from "node:test";
import assert from "node:assert/strict";
import {
  confirmPlanned,
  isPlanned,
  parseBoard,
  planFromLines,
  readyToLog,
} from "../content/acgme/board";
import { isGasCases, openRequiredAsks } from "../content/caseWorkspace";
import { isAcgmeCases } from "../content/acgme/quickLog";
import { casesOver } from "../services/caseChange";
import { Store } from "../services/store";
import {
  boardGroups,
  logFromBoard,
  moveToPlan,
} from "../services/boardTransfer";

const day = "2027-02-02",
  now = new Date(day + "T12:00:00Z");
const [item] = planFromLines(parseBoard("Lap chole GA", []), day, {
  site: "Main OR",
  yearInProgram: 2,
});
const ready = confirmPlanned(item, {
  asa: 3,
  ageBand: "≥65 years",
  attending: "Attending A",
  anesthesia: ["General"],
});
const id = item.draft.caseId;

function fixture(start = item) {
  const disk = new Map<string, string>();
  let reject = "";
  const kv = {
    async getItem(k: string) {
      return disk.get(k) ?? null;
    },
    async setItem(k: string, v: string) {
      if (k === reject) throw Error("full");
      disk.set(k, v);
    },
  };
  function open() {
    const board = new Store(kv, "board", [start], isPlanned);
    const log = new Store(kv, "log", [], isAcgmeCases);
    const workspace = new Store(kv, "workspace", [], isGasCases);
    const cases = casesOver({ pages: workspace, log });
    return {
      board,
      log,
      workspace,
      move: () => moveToPlan(board, cases, id, now),
      save: () => logFromBoard(board, cases, [id], now, day),
    };
  }
  return {
    open,
    fail: (key: string) => {
      reject = key;
    },
  };
}

test("W-02a: moving a board line keeps the label, date, missing answers and matched checklist", async () => {
  const f = fixture().open();
  await f.move();
  const [c] = f.workspace.snapshot().data;
  assert.equal(c.draft.caseId, id);
  assert.equal(c.draft.date, day);
  assert.deepEqual(openRequiredAsks(c), ["ASA class", "Patient age band"]);
  assert.ok(c.checklist.length > 0);
  assert.ok(c.history.some((h) => h.trigger === item.draft.procedure));
  assert.equal(f.log.snapshot().data.length, 0);
  assert.equal(f.board.snapshot().data.length, 0);
});

test("W-02a: disk failure on either side leaves one recoverable preparation across restart", async () => {
  for (const key of ["board", "workspace"]) {
    const disk = fixture();
    const f = disk.open();
    disk.fail(key);
    await assert.rejects(f.move());
    assert.equal(f.board.snapshot().data.length, 1);
    disk.fail("");
    const next = disk.open();
    await next.workspace.update((rows) =>
      rows.map((c) => ({ ...c, notes: "Keep this task" })),
    );
    await next.move();
    assert.equal(next.workspace.snapshot().data.length, 1);
    if (key === "board")
      assert.equal(next.workspace.snapshot().data[0].notes, "Keep this task");
    assert.equal(next.board.snapshot().data.length, 0);
  }
});

test("W-02a: competing log and move actions honor the first write only", async () => {
  for (const moveFirst of [true, false]) {
    const f = fixture(ready).open();
    const results = await Promise.allSettled(
      moveFirst ? [f.move(), f.save()] : [f.save(), f.move()],
    );
    assert.deepEqual(
      results.map((r) => r.status),
      ["fulfilled", "rejected"],
    );
    assert.equal(f.workspace.snapshot().data.length, Number(moveFirst));
    assert.equal(f.log.snapshot().data.length, Number(!moveFirst));
  }
});

test("W-02a: retry after the log write, reject label reuse and incomplete board actions", async () => {
  const disk = fixture(ready);
  disk.fail("board");
  await assert.rejects(disk.open().save());
  disk.fail("");
  const f = disk.open();
  await assert.rejects(f.move());
  await f.save();
  assert.equal(f.log.snapshot().data.length, 1);
  assert.equal(f.log.snapshot().data[0].reconcile, undefined);
  const collision = fixture(ready).open();
  await collision.log.update(() => [{ ...ready.draft, site: "Other OR" }]);
  await assert.rejects(collision.save(), /different case/);
  await assert.rejects(fixture().open().save(), /Review/);
});

test("D-32h: yesterday stays accessible but only today enters the bulk action", () => {
  const dated = (date: string) => ({
    ...ready,
    draft: { ...ready.draft, date },
  });
  const entries = [
    dated("2027-02-01"),
    ready,
    dated("2027-02-03"),
    { ...ready, loggedAt: now.toISOString() },
  ];
  const { earlier, current } = boardGroups(entries, day);
  assert.deepEqual(earlier, [entries[0]]);
  assert.deepEqual(current, [ready, entries[2]]);
  assert.deepEqual(readyToLog(entries, day), [ready]);
});
