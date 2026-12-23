/** L-06a. Seven dates crossing a month boundary, local stores only. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { casesOver } from "../services/caseChange";
import { Store } from "../services/store";
import { moveToPlan } from "../services/boardTransfer";
import { saveToLog, editCaseFields } from "../services/workspaceLog";
import { isPlanned, parseBoard, planFromLines } from "../content/acgme/board";
import { isAcgmeCases } from "../content/acgme/quickLog";
import { readyToFile, requiredReviews } from "../content/acgme/batch";
import {
  isFilingStates,
  applyFilingEvents,
  type FilingState,
} from "../content/acgme/filingStatus";
import {
  isGasCases,
  toggleCaseItem,
  answerAsk,
} from "../content/caseWorkspace";
import { weeklyReview } from "../content/weeklyReview";

test("L-06a: 50 offline cases retain their labels, dates, tasks and filing states across interrupted writes", async () => {
  const disk = new Map<string, string>();
  let fault = "";
  const kv = {
    async getItem(key: string) {
      return disk.get(key) ?? null;
    },
    async setItem(key: string, value: string) {
      if (key === fault) {
        fault = "";
        throw Error("Synthetic interruption");
      }
      disk.set(key, value);
    },
  };
  const open = () => {
    const board = new Store(kv, "board", [], isPlanned);
    const workspace = new Store(kv, "workspace", [], isGasCases);
    const log = new Store(kv, "log", [], isAcgmeCases);
    const filing = new Store<Record<string, FilingState>>(
      kv,
      "filing",
      {},
      isFilingStates,
    );
    return { board, workspace, log, filing, cases: casesOver({ pages: workspace, log, filing }) };
  };
  const now = new Date("2027-02-03T12:00:00Z");
  const dates = [
    "2027-01-28",
    "2027-01-29",
    "2027-01-30",
    "2027-01-31",
    "2027-02-01",
    "2027-02-02",
    "2027-02-03",
  ];
  const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  const entries = Array.from({ length: 50 }, (_, i) => {
    const [p] = planFromLines(
      parseBoard(i % 2 ? "Lap chole GA" : "Total knee GA", []),
      dates[i % 7],
      { site: "Main OR", yearInProgram: 2 },
      () => 0,
    );
    p.draft.caseId = "G-AAA" + alphabet[Math.floor(i / 32)] + alphabet[i % 32];
    p.draft.attending = "Attending A";
    return p;
  });
  let db = open();
  await db.board.update(() => entries);
  for (const [i, p] of entries.entries()) {
    const move = () =>
      moveToPlan(db.board, db.cases, p.draft.caseId, now);
    if (i === 12 || i === 32) {
      fault = i === 12 ? "workspace" : "board";
      await assert.rejects(move());
      db = open();
    }
    await move();
  }
  assert.equal(db.board.snapshot().data.length, 0);
  // Moves prepend, so derive the expected checklist state by label, never by screen index.
  const byLabel = new Map(entries.map((p, i) => [p.draft.caseId, i]));
  await db.workspace.update((cases) =>
    cases.map((c) => {
      const n = byLabel.get(c.draft.caseId)!;
      assert.ok(c.checklist.length);
      const ticked = n % 2 === 0 ? toggleCaseItem(c, 0, now) : c;
      return n % 5 === 0
        ? ticked
        : answerAsk(
            answerAsk(ticked, "asa", "3", now),
            "ageBand",
            "≥65 years",
            now,
          );
    }),
  );
  const ids = entries.map((p) => "case-" + p.draft.caseId);
  for (const [key, group] of [
    ["log", ids.slice(0, 25)],
    ["workspace", ids.slice(25)],
  ] as const) {
    fault = key;
    await assert.rejects(
      saveToLog(db.cases, group, now, "finish-later"),
      /This phone did not save the change/,
    );
    db = open();
    await saveToLog(db.cases, group, now, "finish-later");
  }
  const replay = await saveToLog(db.cases, ids, now, "finish-later");
  assert.equal(replay.logged, 0);
  assert.equal(replay.log.length, 50);
  assert.equal(
    readyToFile(replay.log, {}, requiredReviews(replay.cases), "2027-02-03").length,
    40,
  );
  for (let n = 0; n < 50; n += 5) {
    for (const [field, value] of [
      ["asa", "2"],
      ["ageBand", "12 to <65 years"],
    ] as const)
      await editCaseFields(db.cases, ids[n], (c) => answerAsk(c, field, value, now), [field]);
  }
  const queue = readyToFile(
    db.log.snapshot().data,
    {},
    requiredReviews(db.workspace.snapshot().data),
    "2027-02-03",
  );
  assert.equal(queue.length, 50);
  const at = now.toISOString();
  await db.filing.update(() =>
    Object.fromEntries(
      queue.slice(0, 30).map(({ caseId }, i) => {
        const s = applyFilingEvents({ status: "ready" }, [
          { type: "submitted", at, fingerprint: "synthetic", mapVersion: 1 },
          {
            type: "listRead",
            at,
            mapVersion: 1,
            found: i < 20 ? "TEST-" + i : null,
          },
        ]);
        return [caseId, s];
      }),
    ),
  );
  db = open();
  await Promise.all(Object.values(db).map((store) => store.load()));
  const cases = db.workspace.snapshot().data,
    log = db.log.snapshot().data,
    filing = db.filing.snapshot().data;
  assert.equal(cases.length, 50);
  assert.equal(new Set(log.map((c) => c.caseId)).size, 50);
  for (const c of cases) {
    const i = byLabel.get(c.draft.caseId)!;
    assert.equal(c.id, ids[i]);
    assert.equal(c.checklist[0].done, i % 2 === 0);
    assert.equal(c.draft.date, dates[i % 7]);
    assert.deepEqual(
      log.find((x) => x.caseId === c.draft.caseId),
      c.draft,
    );
  }
  const r = weeklyReview(log, cases, null, "2027-02-03", filing);
  assert.equal(r.readyToFile, 20);
  assert.equal(r.notFiled.submitted, 10);
  assert.equal(r.filedThisWeek, 20);
  assert.equal(r.toFinish.length, 0);
});
