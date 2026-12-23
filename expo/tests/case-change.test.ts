/**
 * ADR-007 §10, §18 (S-348): every action on a case is one change. Each one is stopped after every storage step and Gas
 * is opened again: on the case records each case is wholly before or wholly after; on the four old stores the lists are
 * those written so far, in today's order. Synthetic data only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readyToFile, requiredReviews } from "../content/acgme/batch";
import { isSent, type FilingState } from "../content/acgme/filingStatus";
import { draftMark, fieldMarks, purgeTrash } from "../content/acgme/trash";
import type { AcgmeCase, ProcedureCase } from "../content/acgme/caseModel";
import { deriveRequirements } from "../content/cases";
import { givenCases, type GasCase } from "../content/caseWorkspace";
import { changeLogAnswer } from "../content/logQuestions";
import { relabel } from "../content/logFlow";
import { recordNumber, type CaseLists } from "../content/storedCase";
import { storeWriteProblems, storeWriteText } from "../content/storeHealth";
import type { CasesNow } from "../services/caseChange";
import { removeSamples } from "../services/data";
import { previousFilings } from "../services/filingRestore";
import { deleteCase, deleteLogged, removePage, restoreLogged } from "../services/logTrash";
import { NOT_SAVED } from "../services/store";
import { addRows, confirmLogged, editCaseFields, finishLogged, fixLoggedYears, saveToLog } from "../services/workspaceLog";
import { bin, filed, launch, later, NOW, oldPhone, OLD_KEYS, page, row, same, submitted, type Launch } from "./helpers/cases";
import { Disk, IosStorage } from "./helpers/iosStorage";

const TODAY = "2026-12-31";
const sample = { ...row("G-SAMPL"), sample: true } as AcgmeCase;
const open = (n: number) => page(`open${n}`, `G-PEN2${n + 1}`, false);
const ready: FilingState = { status: "ready" };
/** More cases, so that each list is longer than 1,024 characters before and after: a file of its own, as on a real phone. */
const more = (n: number) => Array.from({ length: 6 }, (_, i) => `G-M${n + 1}${i + 2}XX`);
const LISTS: CaseLists = {
  pages: [page("p1", "G-LGGED"), open(1), open(2), open(3), page("p2", "G-SENTT"), { ...page("ps", "G-SAMPL"), draft: sample }, page("p3", "G-GNEEE")],
  log: [row("G-LGGED"), row("G-SENTT"), row("G-FLEDD"), sample, row("G-GNEEE"), ...more(1).map((id) => row(id))],
  trash: more(2).map((id) => bin(id)),
  filing: { "G-SENTT": submitted, "G-FLEDD": filed(), "G-LGGED": ready },
};
/** The move to case records is refused at every launch, so Gas stays on the four old stores. */
const full = (disk: Disk) => new IosStorage(disk, Infinity, (_, __, key) => !!recordNumber(key));
const PHONES = {
  records: (disk: Disk) => launch(disk),
  "old stores": (disk: Disk) => launch(disk, NOW, full(disk)),
};
type Phone = keyof typeof PHONES;
/** A phone with these lists; one case, p3's, was deleted from the log. */
async function phone(on: Phone, lists = LISTS): Promise<Disk> {
  const a = await PHONES[on](await oldPhone(lists));
  const gone = a.lists().log.find((r) => r.caseId === "G-GNEEE");
  if (gone) await deleteLogged(a.cases, gone, NOW);
  assert.equal(a.disk.keys().some((k) => recordNumber(k)), on === "records");
  return a.disk;
}
const sentOn = (a: Launch) => (id: string) => isSent(a.lists().filing[id]);
const asa = (value: string) => (c: GasCase) => changeLogAnswer(c, "asa", [value], later(1));
const rowOf = (a: Launch, id: string) => a.lists().log.find((r) => r.caseId === id)!;

/** One case each; the lists `old` writes on the old stores, in today's order. */
const ONE: Record<string, { run: (a: Launch) => Promise<unknown>; old: string }> = {
  "Log case": { run: (a) => saveToLog(a.cases, ["open1"], later(1), "finish-later", undefined, sentOn(a)), old: "log pages" },
  Delete: { run: (a) => deleteLogged(a.cases, rowOf(a, "G-LGGED"), later(1), sentOn(a)), old: "trash log pages" },
  "Delete this case": { run: (a) => deleteCase(a.cases, "p1", later(1), sentOn(a)), old: "trash log pages" },
  Restore: { run: (a) => restoreLogged(a.cases, a.lists().trash[0], later(1), sentOn(a)), old: "log pages trash" },
  "Log case, for a deleted one": { run: (a) => saveToLog(a.cases, ["p3"], later(1), "finish-later", undefined, sentOn(a)), old: "trash log pages" },
  "New label": {
    run: (a) => editCaseFields(a.cases, "p1", (c) => relabel(c, ["G-LGGED"], later(1), () => 0.4), ["caseId"], sentOn(a)),
    old: "log pages",
  },
  Edit: { run: (a) => editCaseFields(a.cases, "p1", asa("4"), ["asa"], sentOn(a)), old: "log pages" },
  "Edit on the confirm sheet": {
    run: (a) => confirmLogged(a.cases, rowOf(a, "G-LGGED"), { ...rowOf(a, "G-LGGED"), asa: 3 } as AcgmeCase),
    old: "log pages",
  },
  Sample: { run: (a) => removeSamples(a.cases), old: "log pages" },
  "Filing receipt": { run: (a) => a.filing.update((s) => ({ ...s, "G-LGGED": filed("M-2") })), old: "filing" },
};
const BATCH: typeof ONE = {
  "Log all": { run: (a) => saveToLog(a.cases, ["open1", "open2", "open3"], later(1), "finish-later", undefined, sentOn(a)), old: "log pages" },
  "Fix my year": { run: (a) => fixLoggedYears(a.cases, { start: "2026-07-01", years: 3 }, later(1)), old: "log pages" },
};

/** Each case of these lists with everything the phone has of it, by its page or its label. */
function byCase(l: CaseLists): Map<string, string> {
  const ids = new Map(l.pages.map((c) => [c.draft.caseId, c.id]));
  const out = new Map<string, unknown[]>();
  const add = (key: string, x: unknown) => out.set(key, [...(out.get(key) ?? []), x]);
  l.pages.forEach((c) => add(c.id, c));
  l.log.forEach((r) => add(ids.get(r.caseId) ?? r.caseId, r));
  l.trash.forEach((t) => add(t.pageId ?? ids.get(t.case.caseId) ?? t.case.caseId, t));
  Object.entries(l.filing).forEach(([id, s]) => add(ids.get(id) ?? id, s));
  return new Map([...out].map(([k, v]) => [k, JSON.stringify(v)]));
}
const progress = (l: CaseLists) =>
  JSON.stringify(deriveRequirements([], givenCases(l.log, l.pages)).map((r) => ("completed" in r ? r.completed : r)));
const repeats = (ids: string[]) => ids.length - new Set(ids).size;
/** What no stop may break, on either phone: `was` is the phone before the action. */
function sound(l: CaseLists, was: CaseLists, at: string) {
  assert.deepEqual([repeats(l.log.map((r) => r.caseId)), repeats(l.pages.map((c) => c.id))], [0, 0], `${at}: a case twice`);
  for (const [id, s] of Object.entries(was.filing)) if (isSent(s)) assert.deepEqual(l.filing[id], s, `${at}: receipt of ${id}`);
  const offered = readyToFile(l.log, l.filing, requiredReviews(l.pages), TODAY).map((r) => r.caseId);
  assert.ok(!offered.some((id) => isSent(l.filing[id]) || isSent(was.filing[id])), `${at}: offered again: ${offered}`);
  assert.ok(!offered.includes("G-SENTT") && !offered.includes("G-FLEDD"), at);
}
/** Runs `run` stopped after each storage step; `check` gets what the next launch reads. */
async function stopped(on: Phone, run: (a: Launch) => Promise<unknown>, check: (l: CaseLists, was: CaseLists, now: CaseLists, at: string) => void) {
  const base = await phone(on);
  const was = (await PHONES[on](base.clone())).lists();
  const whole = await PHONES[on](base.clone());
  await run(whole);
  const now = whole.lists();
  assert.notEqual(same(now), same(was), "the action does something");
  assert.equal(same((await PHONES[on](whole.disk)).lists()), same(now), "and it is saved");
  for (let k = 0, steps = 1; k <= steps; k++) {
    const a = await PHONES[on](base.clone());
    const first = a.raw.steps;
    a.raw.killAt = first + k;
    await run(a).catch(() => {});
    if (!a.raw.dead) return assert.ok(k > 1, `${k} steps`);
    steps = k + 1;
    check((await PHONES[on](a.disk)).lists(), was, now, `stopped after ${k} steps`);
  }
}

test("S-348: on the case records, a stop after any step of any action leaves the case wholly before or wholly after", async () => {
  for (const [name, { run }] of Object.entries(ONE)) {
    const seen = new Set<string>();
    await stopped("records", run, (l, was, now, at) => {
      sound(l, was, `${name}, ${at}`);
      const state = same(l) === same(was) ? "before" : same(l) === same(now) ? "after" : "part";
      assert.notEqual(state, "part", `${name}, ${at}`);
      assert.equal(progress(l), progress(state === "before" ? was : now), `${name}, ${at}: Progress`);
      seen.add(state);
    });
    assert.ok(seen.has("before"), name);
  }
});

test("S-348: a batch on the case records: each case is wholly before or wholly after, and run again it finishes", async () => {
  for (const [name, { run }] of Object.entries(BATCH)) {
    let some = 0;
    await stopped("records", run, (l, was, now, at) => {
      sound(l, was, `${name}, ${at}`);
      const [b, a, got] = [was, now, l].map(byCase);
      assert.deepEqual([...got.keys()].sort(), [...b.keys()].sort(), `${name}, ${at}: no case lost or new`);
      for (const [k, v] of got) assert.ok(v === b.get(k) || v === a.get(k), `${name}, ${at}: ${k}`);
      const done = [...got].filter(([k, v]) => v !== b.get(k)).length;
      if (done && done < [...a].filter(([k, v]) => v !== b.get(k)).length) some++;
      const marked = l.pages.filter((c) => c.loggedAt).map((c) => c.draft.caseId);
      assert.ok(marked.every((id) => l.log.some((r) => r.caseId === id)), `${name}, ${at}: Progress counts each logged page`);
    });
    assert.ok(some, `${name}: stopped between two cases`);
    const base = await phone("records");
    const a = await launch(base);
    a.raw.killAt = a.raw.steps + 5;
    await run(a).catch(() => {});
    const b = await launch(base);
    await run(b);
    const c = await launch(await phone("records"));
    await run(c);
    assert.deepEqual(byCase(b.lists()), byCase(c.lists()), name);
  }
});

test("S-348: on the old stores, a stop leaves the lists written so far, in today's order, and no case is in none", async () => {
  for (const [name, { run, old }] of Object.entries({ ...ONE, ...BATCH })) {
    await stopped("old stores", run, (l, was, now, at) => {
      sound(l, was, `${name}, ${at}`);
      const text = (x: CaseLists, p: string) => JSON.stringify(x[p as keyof CaseLists]);
      const order = old.split(" ");
      const new_ = order.filter((p) => text(l, p) !== text(was, p));
      assert.deepEqual(new_, order.slice(0, new_.length), `${name}, ${at}: order ${new_}`);
      for (const p of ["pages", "log", "trash", "filing"])
        assert.ok([text(was, p), text(now, p)].includes(text(l, p)), `${name}, ${at}: ${p}`);
      if (name === "Sample" || name === "New label") return;
      const cases = (x: CaseLists) => [...x.log, ...x.trash.map((t) => t.case), ...x.pages.map((c) => c.draft)].map((r) => r.caseId);
      for (const id of cases(was)) assert.ok(cases(l).includes(id), `${name}, ${at}: ${id} is in no list`);
    });
  }
  // S-252: Log case stopped between its two lists is finished at the next launch.
  const a = await PHONES["old stores"](await phone("old stores"));
  a.raw.refuse = (_, __, key) => {
    if (key === `${OLD_KEYS.pages}:previous`) a.raw.dead = true;
    return !!recordNumber(key);
  };
  await assert.rejects(ONE["Log case"].run(a));
  const b = await PHONES["old stores"](a.disk);
  assert.deepEqual([!!rowOf(b, "G-PEN22"), b.lists().pages.find((c) => c.id === "open1")!.loggedAt], [true, undefined]);
  await finishLogged(b.cases, NOW);
  assert.ok(b.lists().pages.find((c) => c.id === "open1")!.loggedAt);
});

test("S-348: on the old stores, a row that takes its page's open question to Trash is the same in both lists, so Delete finishes", async () => {
  const asks = [{ field: "asa" as const, question: "ASA class?", options: ["2", "3"] }];
  const base = await phone("old stores", { ...LISTS, pages: LISTS.pages.map((c) => (c.id === "p1" ? { ...c, asks } : c)) });
  let both = 0;
  for (let k = 0, dead = true; dead; k++) {
    const a = await PHONES["old stores"](base.clone());
    a.raw.killAt = a.raw.steps + k;
    await ONE["Delete this case"].run(a).catch(() => {});
    dead = a.raw.dead;
    const b = await PHONES["old stores"](a.disk);
    if (rowOf(b, "G-LGGED") && b.lists().trash.some((t) => t.case.caseId === "G-LGGED")) {
      both++;
      await ONE.Delete.run(b); // the Log tab's, which refuses two copies that differ
    }
    await ONE["Delete this case"].run(b);
    assert.ok(!rowOf(b, "G-LGGED") && !b.lists().pages.some((c) => c.id === "p1"), `stopped after ${k} steps`);
    const [entry] = b.lists().trash;
    assert.deepEqual([entry.case.caseId, entry.case.reconcile], ["G-LGGED", ["Finish: ASA class"]], `stopped after ${k} steps`);
  }
  assert.ok(both, "stopped with the case in both lists");
});

test("S-348: one action writes each case once, after one copy of what it was", async () => {
  for (const [name, { run }] of Object.entries({ ...ONE, ...BATCH })) {
    const a = await launch(await phone("records"));
    a.raw.sets = [];
    const was = byCase(a.lists());
    await run(a);
    const now = byCase(a.lists());
    const changed = [...was.keys()].filter((k) => now.get(k) !== was.get(k));
    const written = a.raw.sets.map(([k]) => recordNumber(k)!);
    assert.ok(written.every(Boolean), name);
    const cases = new Set(written.map((w) => w.n));
    for (const n of cases)
      assert.deepEqual(written.filter((w) => w.n === n).map((w) => w.previous), [true, false], `${name}: case ${n}`);
    assert.equal(cases.size, changed.length, name);
    assert.ok(name in ONE ? changed.length === 1 : changed.length > 2, name);
  }
});

test("S-348: a change runs once, sees every change asked for before it, and one that throws changes nothing", async () => {
  for (const on of Object.keys(PHONES) as Phone[]) {
    const a = await PHONES[on](await phone(on));
    const before = same(a.lists());
    let runs = 0;
    const seen: number[] = [];
    const add = (id: string) => (now: CasesNow) => {
      runs++;
      seen.push(now.log.length);
      return { next: { ...now, log: [...now.log, row(id)] }, result: id };
    };
    const bad = a.cases.change((now) => {
      runs++;
      add("G-NEVER")(now);
      throw new Error("Check it again.");
    });
    const all = [a.cases.change(add("G-NEWW2")), a.log.update((v) => [...v, row("G-NEWW3")]), a.cases.change(add("G-NEWW4"))];
    await assert.rejects(bad, { message: "Check it again." });
    assert.deepEqual(await Promise.all(all), ["G-NEWW2", undefined, "G-NEWW4"], on);
    // `add` ran inside the one that threw, on the lists as they were.
    assert.deepEqual([runs, seen], [4, [10, 10, 12]], on);
    assert.deepEqual(a.lists().log.slice(10).map((r) => r.caseId), ["G-NEWW2", "G-NEWW3", "G-NEWW4"], on);
    await a.cases.change((now) => ({ next: { ...now, log: now.log.filter((r) => !r.caseId.startsWith("G-NEWW")) }, result: undefined }));
    assert.equal(same((await PHONES[on](a.disk)).lists()), before, on);
    await assert.rejects(a.cases.change((now) => ({ next: { ...now, log: [{} as AcgmeCase] }, result: undefined })), /Invalid data/);
    assert.equal(same(a.lists()), before, on);
  }
});

test("S-348: all four lists are new before any screen draws", async () => {
  const a = await launch(await phone("records"));
  const drawn: string[] = [];
  for (const v of [a.pages, a.log, a.trash]) v.subscribe(() => drawn.push(same(a.lists())));
  await ONE["Delete this case"].run(a);
  assert.ok(drawn.length >= 3);
  assert.deepEqual([...new Set(drawn)], [same(a.lists())]);
});

test("S-348: a batch refused part of the way says how many cases were saved; the old stores save all or none", async () => {
  const forty = { ...LISTS, pages: Array.from({ length: 40 }, (_, i) => page(`c${i}`, `G-${i + 22}XXX`, false)), log: [], filing: {} };
  const ids = forty.pages.map((c) => c.id);
  const run = (a: Launch) => saveToLog(a.cases, ids, later(1), "finish-later");
  const a = await launch(await phone("records", forty));
  let written = 0;
  a.raw.refuse = (step, _, key) => step === "file" && recordNumber(key)?.previous === false && ++written > 12;
  await assert.rejects(run(a), { message: "12 of 40 cases saved." });
  a.raw.refuse = () => false;
  for (const l of [a.lists(), (await launch(a.disk)).lists()]) {
    assert.equal(l.log.length, 12);
    assert.deepEqual(l.pages.filter((c) => c.loggedAt).map((c) => c.draft.caseId).sort(), l.log.map((r) => r.caseId).sort());
  }
  assert.equal(a.log.snapshot().writeError, "12 of 40 cases saved.");
  // Run again: the rest, and none twice.
  assert.equal((await run(a)).log.length, 40);
  assert.equal(a.log.snapshot().writeError, null);

  const b = await PHONES["old stores"](await phone("old stores", forty));
  const before = same(b.lists());
  b.raw.refuse = (_, __, key) => key === OLD_KEYS.pages;
  await assert.rejects(run(b), { message: NOT_SAVED });
  assert.equal(same(b.lists()), before);
  assert.equal(same((await PHONES["old stores"](b.disk)).lists()), before);
});

test("S-348: a refused delete on the old stores puts back the lists already written, and stops where that is refused too", async () => {
  const d = await phone("old stores");
  const a = await PHONES["old stores"](d.clone());
  const before = same(a.lists());
  a.raw.refuse = (_, __, key) => key === OLD_KEYS.log;
  await assert.rejects(ONE.Delete.run(a), { message: NOT_SAVED });
  assert.equal(same(a.lists()), before);
  // Trash cannot be put back: the case is in both lists, and Delete finishes.
  const b = await PHONES["old stores"](d.clone());
  let trash = 0;
  b.raw.refuse = (_, __, key) => key === OLD_KEYS.log || (key === OLD_KEYS.trash && ++trash > 1);
  await assert.rejects(ONE.Delete.run(b), { message: NOT_SAVED });
  b.raw.refuse = () => false;
  assert.ok(rowOf(b, "G-LGGED") && b.lists().trash.some((t) => t.case.caseId === "G-LGGED"));
  await ONE.Delete.run(b);
  assert.ok(!rowOf(b, "G-LGGED") && b.lists().trash.filter((t) => t.case.caseId === "G-LGGED").length === 1);
});

/** Short lists, which iOS keeps in its manifest: a log of `rows`, with a page for G-LGGED whose question is open. */
const shortLists = (rows: number, withPage = true, deleted = 0): CaseLists => ({
  pages: withPage ? [{ ...page("p1", "G-LGGED"), asks: [{ field: "asa", question: "ASA class?", options: ["2", "3"] }] }] : [],
  log: ["G-LGGED", ...more(1)].slice(0, rows).map((id) => row(id)),
  trash: more(2).slice(0, deleted).map((id) => bin(id)),
  filing: {},
});
const SHORT: Record<string, { run: (a: Launch) => Promise<unknown>; first?: (a: Launch) => Promise<unknown>; undo: (a: Launch) => Promise<unknown> }> = {
  Delete: { run: ONE.Delete.run, undo: ONE.Restore.run },
  "Delete this case": { run: ONE["Delete this case"].run, undo: ONE.Restore.run },
  Restore: { run: ONE.Restore.run, first: ONE.Delete.run, undo: ONE.Delete.run },
};
/** The phone refuses these steps, counted from now; what the move to case records tries is refused as before. */
function refuseSteps(a: Launch, steps: number[]) {
  const seen = { n: 0, hits: 0 };
  a.raw.refuse = (_, __, key) => {
    if (recordNumber(key)) return true;
    const hit = steps.includes(seen.n++);
    if (hit) seen.hits++;
    return hit;
  };
  return { seen, end: () => (a.raw.refuse = (_, __, key) => !!recordNumber(key)) };
}
/** Any other setting: iOS saves its manifest, with every entry it refused before. */
const anotherSetting = (a: Launch) => a.storage.setItem("gas:preferences:v1", "{ }");

test("S-348: short lists on the old stores: one refused step puts everything back, two lose no case, and run again it finishes", async () => {
  const reopen = async (a: Launch) => {
    const b = await PHONES["old stores"](a.disk);
    for (const v of [b.pages, b.log, b.trash]) assert.equal(v.snapshot().error, null);
    return b.lists();
  };
  const entries = (l: CaseLists) => [...new Set([...l.log, ...l.trash.map((t) => t.case)].map((r) => r.caseId))].sort();
  for (const [name, { run, first, undo }] of Object.entries(SHORT))
    for (const [rows, deleted] of [[1, 0], [2, 6], [3, 0], [3, 2], [4, 2]])
      for (const withPage of name === "Delete this case" ? [true] : [true, false]) {
        const start = await PHONES["old stores"](await oldPhone(shortLists(rows, withPage, deleted)));
        await first?.(start);
        await anotherSetting(start);
        const base = start.disk;
        const was = start.lists();
        for (let i = 0, one = true; one; i++)
          for (let j = i; j < i + 12; j++)
            for (const then of ["closed", "another setting", "run again", "undone"]) {
              const a = await PHONES["old stores"](base.clone());
              const { seen, end } = refuseSteps(a, [i, j]);
              const said = await run(a).then(() => "", (e: Error) => e.message);
              end();
              if (j === i && !seen.hits) one = false;
              if (seen.hits < (i === j ? 1 : 2)) continue;
              const at = `${name}, ${rows} rows, ${deleted} in Trash, page ${withPage}, refused ${i} and ${j}, ${then}`;
              if (i === j && said) assert.equal(same(a.lists()), same(was), at);
              if (then === "another setting") await anotherSetting(a);
              if (then === "run again") await run(a).catch(() => {});
              if (then === "undone") await undo(a).catch(() => {});
              const l = await reopen(a);
              assert.deepEqual(entries(l), entries(was), `${at}: a case is in no list`);
              if (i === j && said && (then === "closed" || then === "another setting")) assert.equal(same(l), same(was), at);
              if (i === j && said && then === "run again") assert.notEqual(same(l), same(was), at);
            }
      }
});

test("S-348: on the old stores, a refused change to one list never reaches the phone later", async () => {
  const a = await PHONES["old stores"](await oldPhone(shortLists(2, false)));
  refuseSteps(a, [1]); // the log's own write, after its previous copy
  await assert.rejects(a.log.update((v) => v.slice(1)), { message: NOT_SAVED });
  await anotherSetting(a);
  for (const l of [a.lists(), (await PHONES["old stores"](a.disk)).lists()]) assert.equal(l.log.length, 2);
});

test("S-348: short lists on the old stores: closed while a refused change is put back, the case can still be deleted", async () => {
  const base = await oldPhone(shortLists(3));
  let both = 0;
  for (let i = 0, any = true; any; i++) {
    any = false;
    for (let k = 1; k < 12; k++) {
      const a = await PHONES["old stores"](base.clone());
      const { seen } = refuseSteps(a, [i]);
      a.raw.killAt = a.raw.steps + i + k;
      await ONE["Delete this case"].run(a).catch(() => {});
      if (!seen.hits) break;
      any = true;
      const b = await PHONES["old stores"](a.disk);
      if (rowOf(b, "G-LGGED") && b.lists().trash.length) both++;
      if (rowOf(b, "G-LGGED")) await ONE.Delete.run(b); // refuses two copies that differ
      assert.deepEqual([b.lists().log.length, b.lists().trash.map((t) => t.case.caseId)], [2, ["G-LGGED"]], `refused ${i}, closed after ${k}`);
    }
  }
  assert.ok(both, "closed with the case in both lists");
});

test("S-348: a list that gets short stays in its own file, so a stop never leaves it unreadable (ADR-007 §1)", async () => {
  const base = await oldPhone(shortLists(4, false));
  assert.ok(base.text(OLD_KEYS.log)!.length > 1024);
  for (let k = 0, dead = true; dead; k++) {
    const a = await PHONES["old stores"](base.clone());
    a.raw.killAt = a.raw.steps + k;
    await ONE.Delete.run(a).catch(() => {});
    dead = a.raw.dead;
    const b = await PHONES["old stores"](a.disk);
    assert.equal(b.log.snapshot().error, null, `stopped after ${k} steps`);
    assert.ok(b.lists().log.length >= 3, `stopped after ${k} steps`);
    if (dead) continue;
    assert.ok(JSON.stringify(b.lists().log).length < 1024, "the list did get short");
    await ONE.Restore.run(b);
    assert.equal((await PHONES["old stores"](b.disk)).lists().log.length, 4);
  }
});

test("S-348: on the old stores, after two refused steps no later step leaves a list unreadable, and what is saved is on the phone", async () => {
  // A short log in a file of its own; and a list that one more case moves from the manifest to a file.
  const on = async (l: CaseLists) => PHONES["old stores"](await oldPhone(l));
  const four = await on(shortLists(4, false));
  for (const id of more(1).slice(1, 3)) await deleteLogged(four.cases, rowOf(four, id), NOW);
  const near = { ...open(1), planText: "" };
  near.planText = "x".repeat(1000 - JSON.stringify({ version: 1, data: [near] }).length);
  const starts: [string, Launch, (a: Launch) => Promise<unknown>][] = [
    ["short log in a file", four, ONE.Delete.run],
    ["Trash grows", await on(shortLists(4, false, 2)), ONE.Delete.run],
    ["log grows", await on(shortLists(3, false, 1)), ONE.Restore.run],
    ["pages grow", await on({ pages: [near], log: [], trash: [], filing: {} }), ONE["Log case"].run],
  ];
  const receipt = (a: Launch) => a.filing.update((s) => ({ ...s, "G-OTHER": ready }));
  const entries = (l: CaseLists) => [...l.log, ...l.trash.map((t) => t.case)].map((r) => r.caseId);
  for (const [name, start, run] of starts) {
    await anotherSetting(start);
    const was = start.lists();
    let [stopped, saved] = [0, 0];
    for (let i = 0; i < 8; i++)
      for (let j = i + 1; j < i + 6; j++)
        for (const [what, next] of [["again", run], ["a receipt", receipt]] as const)
          for (const third of ["closed", "refused"])
            for (let k = 0, hit = true; hit; k++) {
              const a = await PHONES["old stores"](start.disk.clone());
              const { seen, end } = refuseSteps(a, [i, j]);
              await run(a).catch(() => {});
              end();
              hit = false;
              if (seen.hits < 2) break;
              if (k % 2) await anotherSetting(a);
              const again = third === "refused" ? refuseSteps(a, [k >> 1]) : undefined;
              if (!again) a.raw.killAt = a.raw.steps + (k >> 1);
              const said = await next(a).then(() => "", (e: Error) => e.message);
              hit = again ? again.seen.hits > 0 : a.raw.dead;
              const b = await PHONES["old stores"](a.disk);
              const l = b.lists();
              const at = `${name}, refused ${i} and ${j}, then ${what} ${third} at ${k}`;
              for (const v of [b.pages, b.log, b.trash, b.filing]) assert.equal(v.snapshot().error, null, at);
              for (const id of entries(was)) assert.ok(entries(l).includes(id), `${at}: ${id} is in no list`);
              for (const c of l.pages) assert.ok(!c.loggedAt || rowOf(b, c.draft.caseId), `${at}: marked logged with no row`);
              if (hit) stopped++;
              if (said) continue;
              saved++;
              assert.equal(same(l), same(a.lists()), `${at}: saved, and not on the phone`);
            }
    assert.ok(stopped && saved, name);
    // One manifest write is refused at the first try and one at the second; the third is saved, and Gas is closed.
    for (let m = 0; m < 36; m++) {
      const a = await PHONES["old stores"](start.disk.clone());
      for (const at of [m % 6, Math.floor(m / 6), -1]) {
        let n = 0;
        a.raw.refuse = (step, _, key) => !!recordNumber(key) || (step === "manifest" && n++ === at);
        await run(a).catch(() => {});
      }
      assert.equal(same((await PHONES["old stores"](a.disk)).lists()), same(a.lists()), `${name}: manifest writes ${m % 6} and ${Math.floor(m / 6)} refused`);
    }
  }
});

test("S-348: a case in the log and in Trash: a change of its Trash entry alone leaves the log row as it is", async () => {
  const live = { ...row("G-LGGED"), asa: 4, attending: "Attending Z" } as AcgmeCase;
  const last = bin("G-LASTT", later(-29).toISOString(), { place: 0 });
  for (const on of Object.keys(PHONES) as Phone[]) {
    // The purge of another entry lowers the place of this one (features/CaseList.tsx).
    const a = await PHONES[on](await oldPhone({ log: [row("G-M12XX"), live], trash: [bin("G-LGGED", NOW.toISOString(), { place: 1 }), last], pages: [], filing: { "G-LGGED": filed() } }));
    await a.trash.update((v) => purgeTrash(v, later(2)));
    // Its page has a new label; the entry takes the page's values when the page is deleted.
    const old = { pageId: "p1", pageMark: draftMark(row("G-LGGED")), pageFields: fieldMarks(row("G-LGGED")) };
    const p1 = page("p1", "G-NEWWW", false);
    const b = await PHONES[on](
      await oldPhone({ log: [live], trash: [bin("G-LGGED", NOW.toISOString(), old)], pages: [{ ...p1, draft: { ...p1.draft, attending: "Attending C" } }], filing: {} }),
    );
    await removePage(b.cases, "p1", sentOn(b));
    assert.deepEqual([a.lists().trash.map((t) => t.place), b.lists().trash[0].case.attending], [[0], "Attending C"], `${on}: Trash did change`);
    for (const x of [a, b]) for (const l of [x.lists(), (await PHONES[on](x.disk)).lists()]) assert.deepEqual(l.log.find((r) => r.caseId === "G-LGGED"), live, on);
  }
});

test("S-348: a change that is not saved is said on Today and the Log tab, until the next one is saved (Y-07b)", async () => {
  const said = (a: Launch) =>
    storeWriteText(storeWriteProblems(Object.entries({ "case log": a.log, cases: a.pages, "deleted cases": a.trash }).map(([name, v]) => ({ name, ...v.snapshot() }))));
  const DO: Record<string, [(a: Launch) => Promise<unknown>, string]> = {
    "Hold to repeat": [(a) => a.log.update((v) => [...v, row("G-NEWWW")]), "case log"],
    "A tick on the page": [(a) => a.pages.update((v) => v.map((c) => ({ ...c, planText: "tick" }))), "cases"],
    "Fix my year": [BATCH["Fix my year"].run, "case log and cases"],
    Delete: [ONE.Delete.run, "case log, cases and deleted cases"],
  };
  for (const on of Object.keys(PHONES) as Phone[])
    for (const rows of [1, 4])
      for (const [name, [run, lists]] of Object.entries(DO)) {
        const base = (await PHONES[on](await oldPhone(shortLists(rows)))).disk;
        let refused = 0;
        for (let i = 0, hit = true; hit; i++) {
          const a = await PHONES[on](base.clone());
          let n = 0;
          hit = false;
          a.raw.refuse = (_, __, key) => (on === "old stores" && !!recordNumber(key)) || (n++ === i && (hit = true));
          const ok = await run(a).then(() => true, () => false);
          assert.equal(said(a)?.includes(`your ${lists} was not saved`) ?? false, !ok, `${on}, ${name}, ${rows} rows, step ${i}`);
          if (ok) continue;
          refused++;
          await run(a);
          assert.equal(said(a), null, `${on}, ${name}, ${rows} rows, step ${i}, then saved`);
        }
        assert.ok(refused > 1, `${on}, ${name}`);
      }
  // An update of one list that throws, or gives something that is not a list of cases.
  for (const on of Object.keys(PHONES) as Phone[]) {
    const a = await PHONES[on](await phone(on));
    await assert.rejects(a.log.update(() => { throw Error("Check it again."); }));
    assert.equal(a.log.snapshot().writeError, "Check it again.", on);
    await assert.rejects(a.pages.update(() => [{} as GasCase]));
    assert.match(a.pages.snapshot().writeError!, /Invalid data/, on);
  }
});

test("S-348: on the old stores, a recovery that fails on a sound list stops no later action", async () => {
  for (const why of ["no previous copy", "refused"]) {
    const d = await phone("old stores");
    if (why === "no previous copy") {
      delete d.manifest[`${OLD_KEYS.log}:previous`];
      d.files.delete(`${OLD_KEYS.log}:previous`);
    }
    const a = await PHONES["old stores"](d);
    if (why === "refused") a.raw.refuse = () => true;
    await assert.rejects(a.log.recoverPrevious());
    a.raw.refuse = (_, __, key) => !!recordNumber(key);
    assert.ok(a.log.snapshot().error, why);
    await ONE["Log case"].run(a);
    assert.ok(rowOf(a, "G-PEN22"), why);
    await a.log.recoverWith(() => { throw Error("x"); }).catch(() => {});
    assert.ok(a.log.snapshot().error, why);
    await ONE["Delete this case"].run(a);
    assert.ok(!rowOf(a, "G-LGGED") && a.lists().trash.some((t) => t.case.caseId === "G-LGGED"), why);
  }
});

test("S-348: on the old stores, a list that cannot be read stops only an action that needs it", async () => {
  const d = await phone("old stores");
  d.manifest[OLD_KEYS.pages] = "damaged";
  d.files.delete(OLD_KEYS.pages);
  const a = await PHONES["old stores"](d);
  assert.ok(a.pages.snapshot().error);
  await assert.rejects(ONE.Delete.run(a), /Storage is unavailable/);
  await assert.rejects(ONE["Log case"].run(a));
  // A log backup with no page to meet.
  assert.equal((await addRows(a.cases, [row("G-NEWWW")], sentOn(a))).added, 1);
  assert.equal(d.text(OLD_KEYS.pages), "damaged");
});

test("S-459: a log backup skips a case that is in Trash and says how many; the case keeps its deleted copy", async () => {
  for (const on of Object.keys(PHONES) as Phone[]) {
    const a = await PHONES[on](await phone(on));
    const older = { ...row("G-GNEEE"), asa: 1 } as AcgmeCase;
    const r = await addRows(a.cases, [older, row("G-NEWWW"), row("G-LGGED")], sentOn(a));
    assert.deepEqual(r, { added: 1, kept: 1, inTrash: 1 }, on);
    assert.ok(!rowOf(a, "G-GNEEE") && rowOf(a, "G-NEWWW"), on);
    await ONE.Restore.run(a);
    assert.equal((rowOf(a, "G-GNEEE") as ProcedureCase).asa, 2, on);
  }
});

test("S-459: a Trash entry keeps its own label when its page, given a new one, is deleted", async () => {
  for (const on of Object.keys(PHONES) as Phone[]) {
    const a = await PHONES[on](await phone(on));
    await editCaseFields(a.cases, "p3", (c) => asa("4")(relabel(c, ["G-GNEEE"], later(1), () => 0.4)), ["caseId", "asa"]);
    assert.notEqual(a.lists().pages.find((c) => c.id === "p3")!.draft.caseId, "G-GNEEE");
    await removePage(a.cases, "p3", sentOn(a));
    const [entry] = a.lists().trash;
    assert.deepEqual([entry.case.caseId, (entry.case as ProcedureCase).asa], ["G-GNEEE", 4], on);
  }
});

test("S-348: Restore previous filing status keeps a receipt that is saved while it runs", async () => {
  const a = await PHONES["old stores"](await phone("old stores"));
  await a.filing.update((s) => ({ ...s, "G-LGGED": { status: "ready" }, "G-PEN22": { status: "ready" } }));
  const over = a.filing.recoverWith;
  a.filing.recoverWith = (next) => {
    void a.filing.update((s) => ({ ...s, "G-LGGED": filed("M-9") }));
    return over(next);
  };
  await previousFilings({ filing: a.filing, log: a.log, workspace: a.pages, trash: a.trash }, NOW);
  assert.deepEqual(a.lists().filing["G-LGGED"], filed("M-9"));
});
