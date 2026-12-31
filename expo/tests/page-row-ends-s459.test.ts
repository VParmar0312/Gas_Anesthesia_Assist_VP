/**
 * S-459: rare ways a case page and its log row can disagree, after a restored backup, a full disk or a closed app. Each part
 * is numbered as in the ledger's row. Synthetic data only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readyToFile, requiredReviews } from "../content/acgme/batch";
import type { AcgmeCase } from "../content/acgme/caseModel";
import { isSent } from "../content/acgme/filingStatus";
import { asUnfinished } from "../content/acgme/quickLog";
import { CHECK_EMERGENCY, givenCases, openRequiredAsks, type GasCase } from "../content/caseWorkspace";
import { relabel } from "../content/logFlow";
import { answerLogQuestion, changeLogAnswer, savedFields, type LogField } from "../content/logQuestions";
import { recordNumber } from "../content/storedCase";
import * as logListsModel from "../features/log/logListsModel";
import * as toFinish from "../features/log/toFinish";
import { deleteCase, deleteLogged, removePage, restoreLogged } from "../services/logTrash";
import { addPages, addRows, editCaseFields, finishLogged, saveToLog } from "../services/workspaceLog";
import { filed, launch, later, NOW, oldPhone, OLD_KEYS, page, row, type Launch } from "./helpers/cases";
import { type Disk, IosStorage } from "./helpers/iosStorage";
import { appStores, screen, textIn } from "./helpers/screen";

const oldStores = (disk: Disk) => launch(disk, NOW, new IosStorage(disk, Infinity, (_, __, key) => !!recordNumber(key)));
const records = (disk: Disk) => launch(disk);
const sentOn = (a: Launch) => (id: string) => !!a.filing.snapshot().error || isSent(a.lists().filing[id]);
const withAsa = (p: GasCase, asa: number, emergency = false) => ({ ...p, draft: { ...p.draft, asa, emergency } }) as GasCase;
const rowAsa = (asa: number) => row(L, undefined, { asa } as Partial<AcgmeCase>);
const asaOf = (c: AcgmeCase) => (c as { asa?: number }).asa;
const ready = (a: Launch): string[] => {
  const l = a.lists();
  return readyToFile(givenCases(l.log, l.pages), l.filing, requiredReviews(l.pages), "2026-12-31").map((r) => r.caseId);
};
const L = "G-7K3Q2";

test("S-459 (1): an older log over a newer row in Trash is skipped, on both back ends", async () => {
  for (const on of [records, oldStores]) {
    const a = await on(await oldPhone({ log: [rowAsa(3)], pages: [], trash: [], filing: {} }));
    await deleteLogged(a.cases, a.lists().log[0], NOW, sentOn(a));
    assert.equal((await addRows(a.cases, [rowAsa(1)], sentOn(a))).inTrash, 1);
    assert.deepEqual([a.lists().log.length, asaOf(a.lists().trash[0].case), ready(a)], [0, 3, []]);
  }
});

test("S-459 (2): closed between the row's write and the page's, the next launch brings the two together", async () => {
  // The old stores only: a case record is written whole (tests/case-change.test.ts).
  for (const [field, value] of [["asa", "4"], ["site", "West"], ["attending", "Attending B"]] as [LogField, string][]) {
    let apart = 0;
    for (let k = 0, dead = true; dead; k++) {
      const a = await oldStores(await oldPhone({ log: [row(L)], pages: [page("p1", L)], trash: [], filing: {} }));
      a.raw.killAt = a.raw.steps + k;
      await editCaseFields(a.cases, "p1", (c) => changeLogAnswer(c, field, [value], later(1)), (b, x) => savedFields(field, b, x), sentOn(a)).catch(() => {});
      dead = a.raw.dead;
      const b = await oldStores(a.disk);
      const of = (l: Launch["lists"] extends () => infer R ? R : never) => [l.log[0], l.pages[0].draft].map((c) => String((c as unknown as Record<string, unknown>)[field]));
      if (of(b.lists())[0] !== of(b.lists())[1]) apart++;
      await finishLogged(b.cases, NOW);
      const [r, p] = of(b.lists());
      assert.equal(r, p, `${field}, stopped after ${k}`);
      const l = b.lists();
      const waits = logListsModel.toFinishCases(givenCases(l.log, l.pages), l.pages, l.filing).map((c) => c.caseId);
      assert.ok(!(waits.includes(L) && ready(b).includes(L)), `${field}, stopped after ${k}: in two lists`);
    }
    assert.ok(apart, `${field}: some stop left the two apart`);
  }
});

test("S-459 (4): a page given a new label after its row went to Trash can be deleted, and is", async () => {
  for (const on of [records, oldStores]) {
    const a = await on(await oldPhone({ log: [row(L)], pages: [page("p1", L)], trash: [], filing: {} }));
    await deleteLogged(a.cases, a.lists().log[0], NOW, sentOn(a));
    await editCaseFields(a.cases, "p1", (c) => relabel(c, [L], later(1), () => 0.4), ["caseId"], sentOn(a));
    await deleteCase(a.cases, "p1", later(1), sentOn(a));
    assert.deepEqual([a.lists().pages.length, a.lists().trash.map((t) => t.case.caseId)], [0, [L]]);
  }
});

/** A new phone: the older log (ASA 2 or 3), its row deleted, then the newer plans (ASA 4). */
async function newPhone(older: number, newer = withAsa(page("p1", L), 4)) {
  const a = await launch((await oldPhone({})), NOW);
  await addRows(a.cases, [rowAsa(older)], sentOn(a));
  await deleteLogged(a.cases, a.lists().log[0], later(1), sentOn(a));
  await addPages(a.cases, [newer], sentOn(a));
  return a;
}
test("S-459 (3): older log, its row deleted, newer plans: the ASA class is asked, never settled by the older one", async () => {
  for (const then of ["log it again", "Restore from Trash"]) {
    const a = await newPhone(3);
    const [p] = a.lists().pages;
    assert.deepEqual(openRequiredAsks(p), ["ASA class"], `the page reads ASA ${asaOf(p.draft)} and asks nothing`);
    if (then === "log it again") await saveToLog(a.cases, ["p1"], later(2), "finish-later", undefined, sentOn(a));
    else await restoreLogged(a.cases, a.lists().trash[0], later(2), sentOn(a));
    assert.deepEqual(ready(a), [], `${then}: ready to file as ASA ${asaOf(a.lists().log[0])}`);
  }
  // The two agree: nothing is asked.
  const same = await newPhone(4);
  assert.deepEqual(openRequiredAsks(same.lists().pages[0]), []);
});
test("S-459 (3), what must stay: on one phone, the answer deleted last counts over an older plans file and is not asked", async () => {
  const a = await launch(await oldPhone({ log: [rowAsa(4)], pages: [withAsa(page("p1", L), 4)], trash: [], filing: {} }));
  await deleteCase(a.cases, "p1", later(1), sentOn(a));
  await addPages(a.cases, [withAsa(page("p1", L), 2)], sentOn(a));
  const [p] = a.lists().pages;
  assert.deepEqual([asaOf(p.draft), openRequiredAsks(p)], [4, []]);
});

/** What the log's file holds: a row saved to finish later that owes the class, with Emergency on or a class in dispute. */
const owing = (more: object) => asUnfinished({ ...row(L), asa: undefined, ...more } as unknown as AcgmeCase);
const OWING: [string, AcgmeCase, GasCase][] = [
  ["the row owes the class, Emergency on; the page says ASA 3", owing({ emergency: true }), withAsa(page("p1", L), 3)],
  ["the row's ASA 3 is in dispute; the page says ASA 3E", { ...rowAsa(3), reconcile: ["Finish: ASA class"] }, withAsa(page("p1", L), 3, true)],
];
/** The chips under the case on the Log tab and in the weekly review, by their words. */
async function chips(t: Parameters<typeof appStores>[0], a: Launch): Promise<string[]> {
  const { data } = appStores(t, a.disk);
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  const log = givenCases(data.acgmeCaseStore.snapshot().data, data.workspaceStore.snapshot().data);
  assert.ok(toFinish.isToFinish(log[0]));
  const nothing = () => {};
  const own = { "features/log/toFinish": toFinish, "features/log/logListsModel": logListsModel, "services/useServiceDay": { useLocalDay: () => "2026-12-22" } };
  const drawn = [
    screen("features/log/LogLists.tsx", data, own).draw("ToFinishList", { cases: log, context: {}, busy: false, onOpen: nothing, onFinish: nothing }),
    screen("features/review/FinishChips.tsx", data, own).draw("FinishChips", { entry: log[0], log }),
  ];
  assert.ok(drawn[0].some((n) => /To finish \(1\)/.test(textIn(n))), "the case is in the list");
  return drawn.map((tree) => tree.filter((n) => n.type === "Button").map((n) => n.props.title).join(" "));
}
test("S-459 (5): two backups that differ on Emergency: no chip settles the class without a word on Emergency", async (t) => {
  for (const [what, r, p] of OWING)
    for (const rowsFirst of [true, false]) {
      const a = await launch(await oldPhone({}), NOW);
      const steps = [() => addRows(a.cases, [r], sentOn(a)), () => addPages(a.cases, [p], sentOn(a))];
      for (const s of rowsFirst ? steps : steps.reverse()) await s();
      assert.equal(a.lists().pages[0].asks?.[0].question, CHECK_EMERGENCY, `${what}: the page says it`);
      assert.deepEqual(await chips(t, a), ["", ""], `${what}, ${rowsFirst ? "log" : "plans"} first`);
    }
});
test("S-459 (5), what must stay: a row that owes the class alone still has its chips", async (t) => {
  const a = await launch(await oldPhone({}), NOW);
  await addPages(a.cases, [{ ...page("p1", L), asks: [{ field: "asa", question: "ASA class?", options: ["1", "2", "3", "4", "5", "6"], board: true }] }], sentOn(a));
  await addRows(a.cases, [owing({})], sentOn(a));
  assert.deepEqual(await chips(t, a), ["1 2 3 4 5", "1 2 3 4 5"]);
});

test("S-459 (6): filing record unreadable, row in Trash: an answer given on the page goes to Trash with it", async () => {
  const start = await oldStores(await oldPhone({ log: [row(L)], pages: [{ ...page("p1", L), asks: [{ field: "asa", question: "ASA class?", options: ["2", "3", "4"], board: true }] }], trash: [], filing: { "G-FLEDD": filed() } }));
  await deleteLogged(start.cases, start.lists().log[0], NOW, sentOn(start));
  start.disk.manifest[OLD_KEYS.filing] = "damaged";
  const a = await oldStores(start.disk);
  assert.ok(a.filing.snapshot().error && a.records.onOld);
  await editCaseFields(a.cases, "p1", (c) => answerLogQuestion(c, "asa", ["4"], later(1)), (b, x) => savedFields("asa", b, x), sentOn(a));
  assert.equal(asaOf(a.lists().pages[0].draft), 4);
  await removePage(a.cases, "p1", sentOn(a));
  const [t] = a.lists().trash;
  assert.deepEqual([asaOf(t.case), t.case.reconcile], [4, undefined], "the answer is in no list");
});
test("S-459 (6), what must stay (D-13): a sent row in Trash takes nothing from a page that was not marked logged", async () => {
  const a = await launch(await oldPhone({ log: [row(L)], pages: [page("p1", L, false)], trash: [], filing: { [L]: filed() } }));
  await deleteLogged(a.cases, a.lists().log[0], NOW, sentOn(a));
  await a.pages.update((v) => v.map((c) => withAsa(c, 5)));
  await removePage(a.cases, "p1", sentOn(a));
  assert.equal(asaOf(a.lists().trash[0].case), 2);
});
