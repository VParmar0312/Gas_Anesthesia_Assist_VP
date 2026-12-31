/** S-459 on today's code. (1), (2), (4): closed, shown green. (3), (5), (6): red until cured. Synthetic data only. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { app } from "./root";

const { launch, later, NOW, oldPhone, OLD_KEYS, page, row, filed } = app("tests/helpers/cases.ts");
const { IosStorage } = app("tests/helpers/iosStorage.ts");
const { recordNumber } = app("content/storedCase.ts");
const { isSent } = app("content/acgme/filingStatus.ts");
const { readyToFile, requiredReviews } = app("content/acgme/batch.ts");
const { givenCases, openRequiredAsks } = app("content/caseWorkspace.ts");
const { answerLogQuestion, changeLogAnswer, savedFields } = app("content/logQuestions.ts");
const { relabel } = app("content/logFlow.ts");
const { addPages, addRows, answerLogged, editCaseFields, finishLogged, saveToLog } = app("services/workspaceLog.ts");
const { deleteCase, deleteLogged, removePage, restoreLogged } = app("services/logTrash.ts");
const { finishRow, finishWith, isToFinish } = app("features/log/toFinish.ts");
const { toFinishCases } = app("features/log/logListsModel.ts");

const oldStores = (disk: any) => launch(disk, NOW, new IosStorage(disk, Infinity, (_: any, __: any, key: string) => !!recordNumber(key)));
const records = (disk: any) => launch(disk);
const sentOn = (a: any) => (id: string) => !!a.filing.snapshot().error || isSent(a.lists().filing[id]);
const withAsa = (p: any, asa: number, emergency = false) => ({ ...p, draft: { ...p.draft, asa, emergency } });
const ready = (a: any): string[] => {
  const l = a.lists();
  return readyToFile(givenCases(l.log, l.pages), l.filing, requiredReviews(l.pages), "2026-12-31").map((r: any) => r.caseId);
};
const L = "G-7K3Q2";

test("S-459 (1) closed: an older log over a newer row in Trash is skipped, on both back ends", async () => {
  for (const on of [records, oldStores]) {
    const a = await on(await oldPhone({ log: [row(L, undefined, { asa: 3 })], pages: [], trash: [], filing: {} }));
    await deleteLogged(a.cases, a.lists().log[0], NOW, sentOn(a));
    assert.equal((await addRows(a.cases, [row(L, undefined, { asa: 1 })], sentOn(a))).inTrash, 1);
    assert.deepEqual([a.lists().log.length, a.lists().trash[0].case.asa, ready(a)], [0, 3, []]);
  }
});

test("S-459 (2) closed: closed between the row's write and the page's, the next launch brings the two together", async () => {
  // The old stores only: a case record is written whole (tests/case-change.test.ts).
  for (const [field, value] of [["asa", "4"], ["site", "West"], ["attending", "Attending B"]]) {
    let apart = 0;
    for (let k = 0, dead = true; dead; k++) {
      const a = await oldStores(await oldPhone({ log: [row(L)], pages: [page("p1", L)], trash: [], filing: {} }));
      a.raw.killAt = a.raw.steps + k;
      await editCaseFields(a.cases, "p1", (c: any) => changeLogAnswer(c, field, [value], later(1)), (b: any, x: any) => savedFields(field, b, x), sentOn(a)).catch(() => {});
      dead = a.raw.dead;
      const b = await oldStores(a.disk);
      const of = (l: any) => [String(l.log[0][field]), String(l.pages[0].draft[field])];
      if (of(b.lists())[0] !== of(b.lists())[1]) apart++;
      await finishLogged(b.cases, NOW);
      const [r, p] = of(b.lists());
      assert.equal(r, p, `${field}, stopped after ${k}`);
      const l = b.lists();
      const waits = toFinishCases(givenCases(l.log, l.pages), l.pages, l.filing).map((c: any) => c.caseId);
      assert.ok(!(waits.includes(L) && ready(b).includes(L)), `${field}, stopped after ${k}: in two lists`);
    }
    assert.ok(apart, `${field}: some stop left the two apart`);
  }
});

test("S-459 (4) closed: a page given a new label after its row went to Trash can be deleted, and is", async () => {
  for (const on of [records, oldStores]) {
    const a = await on(await oldPhone({ log: [row(L)], pages: [page("p1", L)], trash: [], filing: {} }));
    await deleteLogged(a.cases, a.lists().log[0], NOW, sentOn(a));
    await editCaseFields(a.cases, "p1", (c: any) => relabel(c, [L], later(1), () => 0.4), ["caseId"], sentOn(a));
    await deleteCase(a.cases, "p1", later(1), sentOn(a));
    assert.deepEqual([a.lists().pages.length, a.lists().trash.map((t: any) => t.case.caseId)], [0, [L]]);
  }
});

/** A new phone: the older log (ASA 2 or 3), its row deleted, then the newer plans (ASA 4). */
async function newPhone(older: number, newer = withAsa(page("p1", L), 4)) {
  const a = await launch((await oldPhone({})), NOW);
  await addRows(a.cases, [row(L, undefined, { asa: older })], sentOn(a));
  await deleteLogged(a.cases, a.lists().log[0], later(1), sentOn(a));
  await addPages(a.cases, [newer], sentOn(a));
  return a;
}
test("S-459 (3): older log, its row deleted, newer plans: the ASA class is asked, never settled by the older one", async () => {
  for (const then of ["log it again", "Restore from Trash"]) {
    const a = await newPhone(3);
    const [p] = a.lists().pages;
    assert.deepEqual(openRequiredAsks(p), ["ASA class"], `the page reads ASA ${p.draft.asa} and asks nothing`);
    if (then === "log it again") await saveToLog(a.cases, ["p1"], later(2), "finish-later", undefined, sentOn(a));
    else await restoreLogged(a.cases, a.lists().trash[0], later(2), sentOn(a));
    assert.deepEqual(ready(a), [], `${then}: ready to file as ASA ${a.lists().log[0]?.asa}`);
  }
  // The two agree: nothing is asked.
  const same = await newPhone(4);
  assert.deepEqual(openRequiredAsks(same.lists().pages[0]), []);
});
test("S-459 (3), what must stay: on one phone, the answer deleted last counts over an older plans file and is not asked", async () => {
  const a = await launch(await oldPhone({ log: [row(L, undefined, { asa: 4 })], pages: [withAsa(page("p1", L), 4)], trash: [], filing: {} }));
  await deleteCase(a.cases, "p1", later(1), sentOn(a));
  await addPages(a.cases, [withAsa(page("p1", L), 2)], sentOn(a));
  const [p] = a.lists().pages;
  assert.deepEqual([p.draft.asa, openRequiredAsks(p)], [4, []]);
});

/** What the log's file holds: a row saved to finish later that owes the class, with Emergency on or a class in dispute. */
const { asUnfinished } = app("content/acgme/quickLog.ts");
const OWING: [string, any, any][] = [
  ["the row owes the class, Emergency on; the page says ASA 3", asUnfinished({ ...row(L), asa: undefined, emergency: true }), withAsa(page("p1", L), 3)],
  ["the row's ASA 3 is in dispute; the page says ASA 3E", { ...row(L, undefined, { asa: 3 }), reconcile: ["Finish: ASA class"] }, withAsa(page("p1", L), 3, true)],
];
test("S-459 (5): two backups that differ on Emergency: no chip settles the class without a word on Emergency", async () => {
  const bad: string[] = [];
  for (const [what, r, p] of OWING)
    for (const rowsFirst of [true, false]) {
      const a = await launch(await oldPhone({}), NOW);
      const steps = [() => addRows(a.cases, [r], sentOn(a)), () => addPages(a.cases, [p], sentOn(a))];
      for (const s of rowsFirst ? steps : steps.reverse()) await s();
      const l = a.lists();
      assert.equal(l.pages[0].asks[0].question, "ASA class? Then check Emergency.", `${what}: the page says it`);
      const shown = givenCases(l.log, l.pages)[0];
      // The third argument is the cure's: the case's page. Today it is not read.
      const chip: any = isToFinish(shown) ? finishRow(shown, {}, l.pages[0]) : {};
      if (!chip.field) continue;
      await answerLogged(a.cases, finishWith(shown, "asa", "3", later(1)), "asa", "3", later(1));
      if (!/Emergency/.test(chip.question))
        bad.push(`${what}, ${rowsFirst ? "log" : "plans"} first: asked "${chip.question}", one tap: ready [${ready(a)}] with Emergency ${a.lists().log[0].emergency}`);
    }
  assert.deepEqual(bad, []);
});
test("S-459 (5), what must stay: a row that owes the class alone still has its chips", async () => {
  const a = await launch(await oldPhone({}), NOW);
  const p = { ...page("p1", L), asks: [{ field: "asa", question: "ASA class?", options: ["1", "2", "3", "4", "5", "6"], board: true }] };
  await addPages(a.cases, [p], sentOn(a));
  await addRows(a.cases, [asUnfinished({ ...row(L), asa: undefined })], sentOn(a));
  const l = a.lists();
  assert.equal(finishRow(givenCases(l.log, l.pages)[0], {}, l.pages[0]).field, "asa");
});

test("S-459 (6): filing record unreadable, row in Trash: an answer given on the page goes to Trash with it", async () => {
  const start = await oldStores(await oldPhone({ log: [row(L)], pages: [{ ...page("p1", L), asks: [{ field: "asa", question: "ASA class?", options: ["2", "3", "4"], board: true }] }], trash: [], filing: { "G-FLEDD": filed() } }));
  await deleteLogged(start.cases, start.lists().log[0], NOW, sentOn(start));
  start.disk.manifest[OLD_KEYS.filing] = "damaged";
  const a = await oldStores(start.disk);
  assert.ok(a.filing.snapshot().error && a.records.onOld);
  await editCaseFields(a.cases, "p1", (c: any) => answerLogQuestion(c, "asa", ["4"], later(1)), (b: any, x: any) => savedFields("asa", b, x), sentOn(a));
  assert.equal(a.lists().pages[0].draft.asa, 4);
  await removePage(a.cases, "p1", sentOn(a));
  const [t] = a.lists().trash;
  assert.deepEqual([t.case.asa, t.case.reconcile], [4, undefined], "the answer is in no list");
});
test("S-459 (6), what must stay (D-13): a sent row in Trash takes nothing from a page that was not marked logged", async () => {
  const a = await launch(await oldPhone({ log: [row(L)], pages: [page("p1", L, false)], trash: [], filing: { [L]: filed() } }));
  await deleteLogged(a.cases, a.lists().log[0], NOW, sentOn(a));
  await a.pages.update((v: any[]) => v.map((c) => withAsa(c, 5)));
  await removePage(a.cases, "p1", sentOn(a));
  assert.equal(a.lists().trash[0].case.asa, 2);
});
