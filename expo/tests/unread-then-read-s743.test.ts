/** S-743, S-744, S-925: a case record that cannot be read at one launch, and files restored meanwhile. Synthetic data only. */
import { test } from "node:test";
import assert from "node:assert/strict";
import type { AcgmeCase } from "../content/acgme/caseModel";
import { givenCases, openRequiredAsks, type GasCase } from "../content/caseWorkspace";
import { changeLogAnswer } from "../content/logQuestions";
import { recordKey, type CaseLists } from "../content/storedCase";
import { readBackup } from "../content/workspaceBackup";
import { receiveFilings } from "../services/filingRestore";
import { deleteLogged } from "../services/logTrash";
import { addPages, addRows, editCaseFields, finishLogged, saveToLog } from "../services/workspaceLog";
import { launch, later, NOW, oldPhone, page, row, same, submitted, type Launch } from "./helpers/cases";
import type { Disk } from "./helpers/iosStorage";
import { asksAndCounts, at, BOTH, cesarean, hide, logOf, open, planned, plansOf } from "./helpers/backups";

const ID = "G-AAAA2";

for (const [name, theirs, order] of [
  ["planned page", planned(ID), "log, then plans"],
  ["logged page", cesarean(ID, ["asa", "ageBand"]), "log, then plans"],
  ["planned page", planned(ID), "plans, then log"],
] as const)
  test(`S-743: ${name} that asks both, record unreadable, TestFlight ${order}: asked, 0 counted, during and after`, async (t) => {
    at(t, NOW);
    const first = await open(t);
    await first.choose(plansOf([planned(ID)]));
    assert.deepEqual(asksAndCounts(first.lists()), [[BOTH], 0, 0, 1], "at the start");
    const text = hide(first.disk);
    at(t, later(1));
    const b = await open(t, first.disk);
    assert.deepEqual(b.data.caseRecords.problems().unread.map((u) => u.n), [1]);
    const files = [logOf([planned(ID).draft]), plansOf([theirs])];
    for (const f of order === "log, then plans" ? files : files.reverse()) await b.choose(f);
    const during = asksAndCounts(b.lists());
    b.disk.files.set(recordKey(1), text);
    at(t, later(2));
    const c = await open(t, b.disk);
    const after = asksAndCounts(c.lists());
    assert.deepEqual({ during, after }, { during: [[BOTH], 0, 1, 1], after: [[BOTH], 0, 1, 1] });
  });

test("S-744: a page not in the log, answered ASA 3; record unreadable, TestFlight log restored, record reads again: the class is asked, nothing counts", async (t) => {
  at(t, NOW);
  const first = await open(t);
  // The resident answered both; the TestFlight log has the placeholders.
  const p = planned(ID);
  const mine = { ...p, asks: [], draft: { ...p.draft, asa: 3 } as AcgmeCase };
  await first.data.caseRecords.change((l) => ({ next: { ...l, pages: [mine] }, result: undefined }));
  const text = hide(first.disk);
  at(t, later(1));
  const b = await open(t, first.disk);
  await b.choose(logOf([planned(ID).draft]));
  b.disk.files.set(recordKey(1), text);
  at(t, later(2));
  const c = await open(t, b.disk);
  const l = c.lists();
  t.diagnostic(JSON.stringify({ history: l.pages[0].history.at(-1)!.added, row: (l.log[0] as { asa?: number }).asa, page: (l.pages[0].draft as { asa?: number }).asa }));
  assert.deepEqual(asksAndCounts(l), [[["ASA class"]], 0, 1, 1]);
  assert.equal((givenCases(l.log, l.pages)[0] as { asa?: number }).asa, undefined);
});

test("S-743 (D-13): the same with a receipt in the unreadable record that says the case was sent: the entry's values are the case's, and nothing is asked", async (t) => {
  at(t, NOW);
  const first = await launch(await oldPhone({ pages: [planned(ID)], log: [], trash: [], filing: { [ID]: submitted } }));
  hide(first.disk);
  const b = await launch(first.disk, later(1));
  await restore(b, logOf([planned(ID).draft]));
  await restore(b, plansOf([planned(ID)]));
  assert.deepEqual([openRequiredAsks(b.lists().pages[0]), b.lists().log.length], [[], 1]);
});

test("S-744: the entry from the file was deleted before the record reads again: the class is asked on its page", async (t) => {
  at(t, NOW);
  const p = { ...planned(ID), asks: [], draft: { ...planned(ID).draft, asa: 3 } as AcgmeCase };
  const first = await launch(await oldPhone({ pages: [p], log: [], trash: [], filing: {} }));
  const text = hide(first.disk);
  const b = await launch(first.disk, later(1));
  await restore(b, logOf([planned(ID).draft]));
  await deleteLogged(b.cases, b.lists().log[0], later(1), b.records.hides);
  const l = (await readsAgain(b.disk, text, 2)).lists();
  assert.deepEqual([l.log.length, l.trash.length, l.pages.map((x) => openRequiredAsks(x))], [0, 1, [["ASA class"]]]);
  assert.ok(l.pages[0].history.some((h) => /ASA 3/.test(h.added)), "its history names the resident's");
});

const restore = async (a: Launch, text: string) => {
  const b = readBackup(text);
  await receiveFilings({ filing: a.filing, log: a.log, workspace: a.pages, trash: a.trash }, b, later(1));
  if (b.kind === "acgme") await addRows(a.cases, b.cases, a.records.hides);
  else await addPages(a.cases, b.cases, a.records.hides);
};
/** The next launch, `day` days on, with record 1 as it was. */
async function readsAgain(disk: Disk, text: string | undefined, day: number) {
  if (text) disk.files.set(recordKey(1), text);
  const a = await launch(disk, later(day));
  await finishLogged(a.cases, later(day));
  return a;
}
const write = (a: Launch, change: (c: GasCase) => GasCase, day: number) =>
  editCaseFields(a.cases, a.lists().pages[0].id, (c) => ({ ...change(c), updatedAt: later(day).toISOString() }), [], a.records.hides);

/** A case whose record cannot be read, its files restored, and `meanwhile`; then it reads again. */
async function cameBack(lists: Partial<CaseLists>, meanwhile: (b: Launch) => Promise<unknown>, files: string[]) {
  const first = await launch(await oldPhone({ pages: [], log: [], trash: [], filing: {}, ...lists }));
  const text = hide(first.disk);
  const b = await launch(first.disk, later(1));
  assert.deepEqual(b.named(), [1]);
  for (const f of files) await restore(b, f);
  await meanwhile(b);
  return { b, text };
}
const P = { ...page("p1", ID), notes: "first" } as GasCase;
const FILES = [plansOf([P]), logOf([row(ID)])];

test("S-925: a note typed on a case that came back from its files is on its page once the record reads again, and a word deleted then stays deleted over three launches", async () => {
  const { b, text } = await cameBack({ pages: [P], log: [row(ID)] }, (a) => write(a, (c) => ({ ...c, notes: "first\ntyped since" }), 1), FILES);
  assert.equal(b.lists().pages[0].notes, "first\ntyped since");
  const c = await readsAgain(b.disk, text, 2);
  assert.deepEqual([c.lists().pages.map((x) => x.notes), c.lists().log.length], [["first\ntyped since"], 1]);
  assert.deepEqual(c.named(), [], "the second record says nothing more, so none is named and nothing offers to remove the note");
  await write(c, (x) => ({ ...x, notes: "first" }), 2);
  for (const day of [3, 4, 5]) {
    const d = await readsAgain(c.disk, undefined, day);
    assert.deepEqual([d.lists().pages.map((x) => x.notes), d.lists().log.length, d.named()], [["first"], 1, []], `launch ${day - 2}`);
  }
});

test("S-925: with nothing new on the second page it is settled too, so a word deleted later does not come back from it", async () => {
  const { b, text } = await cameBack({ pages: [P], log: [row(ID)] }, async () => {}, FILES);
  const c = await readsAgain(b.disk, text, 2);
  await write(c, (x) => ({ ...x, notes: "" }), 2);
  assert.deepEqual((await readsAgain(c.disk, undefined, 3)).lists().pages.map((x) => x.notes), [""]);
});

test("S-925: closed at any step of the join, the next launch finishes it: the note once, and one line in the history", async () => {
  const typed = (a: Launch) => write(a, (c) => ({ ...c, notes: "first\ntyped since", draft: { ...c.draft, site: "Annex" } }), 1);
  const { b, text } = await cameBack({ pages: [P], log: [row(ID)] }, typed, FILES);
  b.disk.files.set(recordKey(1), text);
  let steps = 0;
  for (let dead = true; dead; steps++) {
    const c = await launch(b.disk.clone(), later(2));
    c.raw.killAt = c.raw.steps + steps;
    await finishLogged(c.cases, later(2)).catch(() => {});
    dead = c.raw.dead;
    const d = await readsAgain(c.disk, undefined, 3);
    const [p] = d.lists().pages;
    assert.deepEqual([p.notes, p.history.filter((h) => /site Annex/.test(h.added)).length], ["first\ntyped since", 1], `closed after ${steps} steps`);
    assert.equal(same((await readsAgain(d.disk, undefined, 4)).lists()), same(d.lists()), "the launch after that changes nothing");
  }
  assert.ok(steps > 2);
});

test("S-925: with only the entry in the first record, the page of the second is shown; of a class given to both that differs Gas asks", async () => {
  const only = await cameBack({ log: [row(ID)] }, (a) => write(a, (c) => ({ ...c, notes: "typed" }), 1), FILES);
  const c = await readsAgain(only.b.disk, only.text, 2);
  assert.deepEqual([c.lists().pages.map((x) => [x.notes, !!x.loggedAt]), c.lists().log.length], [[["typed", true]], 1]);
  const mine = { ...P, draft: { ...P.draft, asa: 3 } as AcgmeCase };
  const { b, text } = await cameBack({ pages: [mine], log: [mine.draft] }, async () => {}, FILES);
  const l = (await readsAgain(b.disk, text, 2)).lists();
  assert.deepEqual([openRequiredAsks(l.pages[0]), l.log.length], [["ASA class"], 1]);
});

test("S-925 (D-13): of a sent case the second record's entry stays set aside and named when it says something else, and its page's note is kept", async () => {
  const mine = { ...P, draft: { ...P.draft, asa: 3 } as AcgmeCase };
  const { b, text } = await cameBack({ pages: [mine], log: [mine.draft], filing: { [ID]: submitted } }, (a) => write(a, (c) => ({ ...c, notes: "first\ntyped since" }), 1), FILES);
  const c = await readsAgain(b.disk, text, 2);
  const l = c.lists();
  assert.deepEqual([l.pages[0].notes, openRequiredAsks(l.pages[0]), (l.log[0] as { asa: number }).asa, l.filing[ID]?.status], ["first\ntyped since", [], 3, "submitted"]);
  assert.deepEqual(c.named(), [2]);
});

test("S-744: a page and an entry of two kinds are left as they are: no field of the one fits the other", async () => {
  const p = { ...page("p1", ID, false), draft: { ...row(ID), kind: "pain", pain: "New patient evaluation", ageBand: "≥65 years" } as unknown as AcgmeCase };
  const a = await launch(await oldPhone({ pages: [p], log: [row(ID)], trash: [], filing: {} }));
  await finishLogged(a.cases, later(1));
  assert.deepEqual([a.lists().pages[0].asks, a.lists().pages[0].draft, a.lists().log[0]], [undefined, p.draft, row(ID)]);
});

test("S-744: the class answered on a page from the plans file, while the case and its deleted entry cannot be read, is asked, not taken from that entry", async () => {
  const first = await launch(await oldPhone({ pages: [planned(ID)], log: [], trash: [], filing: {} }));
  await saveToLog(first.cases, [planned(ID).id], NOW, "finish-later");
  await deleteLogged(first.cases, first.lists().log[0], NOW);
  const text = hide(first.disk);
  const b = await launch(first.disk, later(1));
  await restore(b, plansOf([planned(ID)]));
  await editCaseFields(b.cases, planned(ID).id, (c) => changeLogAnswer(c, "asa", ["3"], later(1)), ["asa"], b.records.hides);
  const l = (await readsAgain(b.disk, text, 2)).lists();
  assert.deepEqual([l.trash.length, l.pages.map((x) => openRequiredAsks(x))], [1, [BOTH]]);
  assert.ok(l.pages[0].history.some((h) => /ASA 3/.test(h.added)));
});
