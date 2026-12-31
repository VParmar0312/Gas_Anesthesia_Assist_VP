/** S-508: the five leftovers, each by the shortest orders that made it. Synthetic data only. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { acgmeCasesJson } from "../../../../expo/content/acgme/exportCases";
import type { AcgmeCase } from "../../../../expo/content/acgme/caseModel";
import { isSent, mayBeOffered, type FilingState } from "../../../../expo/content/acgme/filingStatus";
import { recordKey, type CaseLists } from "../../../../expo/content/storedCase";
import { readBackup } from "../../../../expo/content/workspaceBackup";
import { receiveFilings, resetFilings } from "../../../../expo/services/filingRestore";
import { deleteLogged } from "../../../../expo/services/logTrash";
import { addPages, addRows, finishLogged, saveToLog } from "../../../../expo/services/workspaceLog";
import { launch, later, NOW, oldPhone, page, row, submitted, type Launch } from "../../../../expo/tests/helpers/cases";
import { Disk } from "../../../../expo/tests/helpers/iosStorage";

const A = "G-AAAA2", B = "G-BBBB2";
const older = (label: string, more: Partial<AcgmeCase> = {}) => row(label, undefined, { legacyId: "old-1", ...more } as Partial<AcgmeCase>);
const stores = (p: Launch) => ({ filing: p.filing, log: p.log, workspace: p.pages, trash: p.trash });
const sentOn = (a: Launch) => (id: string) => isSent(a.lists().filing[id]) || a.records.hides(id);
/** The case log's own backup, restored. */
const restoreLog = async (a: Launch, rows: AcgmeCase[]) => {
  const b = readBackup(acgmeCasesJson(rows, NOW));
  await receiveFilings(stores(a), b, later(3));
  if (b.kind === "acgme") await addRows(a.cases, b.cases, sentOn(a));
};

for (const how of ["purged from Trash", "removed in Recovery, label known", "removed in Recovery, label not known"])
  test(`S-508 (1): an older case ${how}, brought in again under a new label, then an old log backup: once in the log`, async () => {
    let a = await launch(await oldPhone({ pages: [], log: [older(A)], trash: [], filing: {} }));
    if (how.startsWith("purged")) {
      await deleteLogged(a.cases, a.lists().log[0], later(1));
      await a.trash.update(() => []);
    } else {
      const d = a.disk;
      d.files.set(recordKey(1), how.includes("not known") ? "{" : d.text(recordKey(1))!.replace('"version":1', '"version":9'));
      a = await launch(d);
      assert.deepEqual(a.named(), [1]);
      await a.records.remove([1]);
    }
    await addRows(a.cases, [older(B)], sentOn(a));
    await restoreLog(a, [older(A)]);
    const b = await launch(a.disk, later(4));
    await finishLogged(b.cases, later(4));
    assert.deepEqual([b.lists().log.map((c) => c.caseId), b.lists().trash.length], [[B], 0]);
  });

test("S-508 (2): Reset ACGME filing status on a sent case whose row was deleted: not left logged, and once Trash is empty it can be logged again, held", async () => {
  for (const relaunch of [false, true]) {
    let a = await launch(await oldPhone({ pages: [page("p1", A)], log: [row(A)], trash: [], filing: { [A]: submitted } }));
    await deleteLogged(a.cases, a.lists().log[0], later(1), sentOn(a));
    assert.ok(a.lists().pages[0].loggedAt, "a sent case keeps its mark");
    await resetFilings(stores(a), later(1));
    if (relaunch) {
      a = await launch(a.disk, later(2));
      await finishLogged(a.cases, later(2));
    }
    assert.ok(!a.lists().pages[0].loggedAt, `relaunch ${relaunch}: reads logged with its row in Trash`);
    await a.trash.update(() => []);
    await saveToLog(a.cases, ["p1"], later(40), "finish-later", undefined, sentOn(a));
    const s: FilingState | undefined = a.lists().filing[A];
    assert.deepEqual([a.lists().log.length, !!a.lists().pages[0].loggedAt, mayBeOffered(s)], [1, true, false]);
  }
});

test("S-508 (4): the plans backup alone, its row nowhere: the page is not logged; the log backup marks it again", async () => {
  const a = await launch(new Disk());
  await addPages(a.cases, [page("p1", A)], sentOn(a));
  assert.ok(!a.lists().pages[0].loggedAt);
  await restoreLog(a, [row(A)]);
  assert.deepEqual([!!a.lists().pages[0].loggedAt, a.lists().log.length], [true, 1]);
});

/**
 * Random orders with one or two damaged launches: a small run of the fuzzer the row names. After the last launch, with every
 * record read, a page reads logged only with its row, a label is in one place, an older case is in the log once, and
 * no case that was sent is offered.
 */
test("S-508: 3,000 random orders with a record damaged and mended", async (t) => {
  const bad: Record<string, string[]> = {};
  const rng = (seed: number) => () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  for (let seed = 1; seed <= 3000; seed++) {
    const r = rng(seed * 7919);
    const pick = <T,>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
    const legacy = r() < 0.5;
    const mk = (l: string) => (legacy ? older(l) : row(l));
    const P = { ...page("p1", A), draft: mk(A) };
    const sentEver = r() < 0.3;
    let a = await launch(await oldPhone({ pages: r() < 0.7 ? [P] : [], log: [mk(A)], trash: [], filing: sentEver ? { [A]: submitted } : {} }));
    let day = 1;
    const path: string[] = [];
    let damaged: Map<string, string> | undefined;
    const acts: Record<string, () => Promise<unknown>> = {
      delete: async () => a.lists().log[0] && deleteLogged(a.cases, pick(a.lists().log), later(day), sentOn(a)),
      purge: () => a.trash.update(() => []),
      log: () => saveToLog(a.cases, ["p1"], later(day), "finish-later", undefined, sentOn(a)),
      reset: () => resetFilings(stores(a), later(day)),
      restoreLog: () => restoreLog(a, [mk(A)]),
      bringAgain: async () => legacy && !a.lists().log.some((c) => c.legacyId) && addRows(a.cases, [mk(B)], sentOn(a)),
      plans: () => addPages(a.cases, [P], sentOn(a)),
      damage: async () => {
        if (damaged || !a.disk.keys().includes(recordKey(1)) || !a.disk.text(recordKey(1))) return;
        const text = a.disk.text(recordKey(1))!;
        damaged = new Map([[recordKey(1), text]]);
        a.disk.files.set(recordKey(1), text.replace('"version":1', '"version":9'));
        a = await launch(a.disk, later(day));
        await finishLogged(a.cases, later(day));
      },
      mend: async () => {
        if (!damaged) return;
        for (const [k, text] of damaged) if (a.disk.text(k)?.includes('"version":9')) a.disk.files.set(k, text);
        damaged = undefined;
        a = await launch(a.disk, later(day));
        await finishLogged(a.cases, later(day));
      },
      remove: async () => a.named().length && a.records.remove(a.named()),
      recover: async () => a.named().length && a.records.restore(a.named()[0]),
    };
    for (let i = 0; i < 7; i++) {
      const name = pick(Object.keys(acts));
      day++;
      await acts[name]().then(() => path.push(name), () => path.push(`${name} refused`));
    }
    day++;
    await acts.mend();
    for (let i = 0; i < 2; i++) {
      a = await launch(a.disk, later(++day));
      await finishLogged(a.cases, later(day));
    }
    if (a.named().length) continue;
    const l: CaseLists = a.lists();
    const labels = l.log.map((c) => c.caseId), bins = l.trash.map((x) => x.case.caseId);
    const say = (what: string) => (bad[what] ??= []).push(`${seed}${legacy ? " older" : ""}${sentEver ? " sent" : ""}: ${path.join(" > ")}`);
    for (const p of l.pages) if (p.loggedAt && !p.filedAt && !labels.includes(p.draft.caseId)) say(isSent(l.filing[p.draft.caseId]) ? "sent page logged, no row (kept: D-13)" : "page logged, no row");
    if (l.pages.length > 1) say("a page twice");
    if (labels.some((x) => bins.includes(x))) say("in the log and in Trash");
    if (new Set(labels).size !== labels.length || (legacy && l.log.length > 1)) say("twice in the log");
    if (sentEver && l.log.some((c) => c.caseId === A && mayBeOffered(l.filing[A]))) say("a sent case offered");
  }
  const found = Object.fromEntries(Object.entries(bad).map(([k, v]) => [k, [v.length, ...v.sort((x, y) => x.length - y.length).slice(0, 2)]]));
  t.diagnostic(JSON.stringify(found, null, 1));
  assert.deepEqual(Object.keys(bad).filter((k) => !k.includes("kept")), []);
});
