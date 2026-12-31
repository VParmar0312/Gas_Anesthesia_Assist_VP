/** S-439: taking the case pages away in storage recovery, or while they cannot be read, never turns an open question into an answer. Synthetic data only. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readyToFile, requiredReviews } from "../content/acgme/batch";
import { UNSURE, type AcgmeCase } from "../content/acgme/caseModel";
import { quickRepeat } from "../content/acgme/quickLog";
import { changeLogAnswer } from "../content/logQuestions";
import { countsTowardProgress, progressLog } from "../content/cases";
import { givenCases, type GasCase } from "../content/caseWorkspace";
import { recordNumber, type CaseLists } from "../content/storedCase";
import { editCaseFields, editPages, finishLogged, saveToLog } from "../services/workspaceLog";
import { deleteLogged, restoreLogged } from "../services/logTrash";
import { bin, launch, later, NOW, oldPhone, OLD_KEYS, page, row, submitted, type Launch } from "./helpers/cases";
import { type Disk, IosStorage } from "./helpers/iosStorage";
import * as caseLine from "../features/log/caseLine";
import * as logListsModel from "../features/log/logListsModel";
import { appStores, screen, textIn } from "./helpers/screen";
import { at, cesarean, open, plansOf, read } from "./helpers/backups";

const ID = "G-AAAA2";
const PHONES: [string, (d: Disk, when?: Date) => Promise<Launch>][] = [
  ["records", (d, when = NOW) => launch(d, when)],
  ["old stores", (d, when = NOW) => launch(d, when, new IosStorage(d, Infinity, (_, __, key) => !!recordNumber(key)))],
];
const asking = cesarean(ID, ["asa", "ageBand"]);
/** What every screen and count takes the log's case for. */
const says = (l: CaseLists) => {
  const [c] = givenCases(l.log, l.pages) as { asa?: number; ageBand?: string }[];
  return { asa: c.asa, ageBand: c.ageBand || undefined, counts: progressLog(l.log, read(l.pages), read(l.filing)).filter(countsTowardProgress).length };
};
const NOBODY = { asa: undefined, ageBand: undefined, counts: 0 };

for (const [name, start] of PHONES)
  test(`S-439, ${name}: Reset cases with the pages sound: the log row says what is owed`, async () => {
    const a = await start(await oldPhone({ pages: [asking], log: [asking.draft], trash: [], filing: {} }));
    await finishLogged(a.cases, NOW);
    assert.deepEqual(says(a.lists()), NOBODY, "before");
    await a.pages.startFresh();
    assert.deepEqual([a.lists().pages.length, says(a.lists())], [0, NOBODY]);
  });

const ready = (l: CaseLists) => readyToFile(l.log, l.filing, requiredReviews(l.pages), "2026-12-22").map((c) => c.caseId);
test("S-439, old stores: Reset cases while the pages cannot be read: each row in the log and in Trash says that its ASA 2 and adult band may not have been answered, and is not ready to file", async () => {
  const [IN_TRASH, SENT, OWN] = ["G-AAAA4", "G-AAAA5", "G-AAAA6"];
  const own = { ...row(OWN), asa: 4, ageBand: "≥65 years" } as AcgmeCase;
  const d = await oldPhone({ pages: [asking], log: [asking.draft, row(SENT), own], trash: [bin(IN_TRASH)], filing: { [SENT]: submitted } });
  const s = new IosStorage(d);
  for (const k of [OLD_KEYS.pages, `${OLD_KEYS.pages}:previous`]) await s.setItem(k, "{oops");
  const a = await PHONES[1][1](d);
  assert.ok(a.records.onOld && a.pages.snapshot().error);
  await a.pages.startFresh();
  await finishLogged(a.cases, later(1));
  const l = a.lists();
  const note = `${UNSURE}ASA class, Patient age band`;
  const notes = (c?: AcgmeCase) => c?.reconcile?.join(" | ");
  assert.deepEqual(
    { ready: ready(l), log: notes(l.log.find((c) => c.caseId === ID)), trash: notes(l.trash[0].case), sent: notes(l.log.find((c) => c.caseId === SENT)), own: notes(l.log.find((c) => c.caseId === OWN)) },
    { ready: [OWN], log: note, trash: note, sent: undefined, own: undefined },
  );
});

test("S-439, old stores: Restore previous cases, whose copy does not have the page: the log row says what is owed", async () => {
  const d = await oldPhone({ pages: [], log: [asking.draft], trash: [], filing: {} });
  const a = await PHONES[1][1](d);
  // The page came from a plans file: one change, so the copy before it has no page.
  await a.cases.change((l) => ({ next: { ...l, pages: [asking] }, result: undefined }));
  assert.deepEqual(says(a.lists()), NOBODY, "before");
  await a.pages.recoverPrevious();
  assert.deepEqual([a.lists().pages.length, says(a.lists())], [0, NOBODY]);
});

/** The Trash rows as the Log tab draws them, with the pages in this state. */
async function trashRow(t: Parameters<typeof appStores>[0], state: "loading" | "unreadable") {
  t.mock.timers.reset();
  t.mock.timers.enable({ apis: ["Date"], now: NOW });
  const { loggedAt: _, ...open } = asking;
  const d = await oldPhone({ pages: [open as GasCase], log: [row("G-AAAA3")], trash: [{ ...bin(ID), case: asking.draft }], filing: {} });
  if (state === "unreadable") d.manifest[OLD_KEYS.pages] = "{oops";
  const { data } = appStores(t, d, new IosStorage(d, Infinity, (_, __, key) => !!recordNumber(key)));
  const keep = state === "loading" ? data.allStores.filter(({ store }) => !Object.is(store, data.workspaceStore)) : data.allStores;
  await Promise.all(keep.map(({ store }) => store.load()));
  t.diagnostic(`pages: ${JSON.stringify({ ...data.workspaceStore.snapshot(), data: data.workspaceStore.snapshot().data.length })}`);
  const s = screen("features/CaseList.tsx", data, { "services/useServiceDay": { useLocalDay: () => "2026-12-22" }, "expo-router": { useRouter: () => ({}), useFocusEffect: () => {} }, "features/log/logListsModel": logListsModel, "features/log/caseLine": caseLine });
  const toggle = s.draw().find((n) => /^Trash/.test(n.props.title ?? ""))!;
  toggle.props.onPress();
  return s.draw().filter((n) => n.type === "Txt").map(textIn).find((x) => x.includes(ID))!;
}
test("S-439: a Trash row names no ASA class or age band while the pages load or cannot be read", async (t) => {
  for (const state of ["loading", "unreadable"] as const) {
    const said = await trashRow(t, state);
    assert.doesNotMatch(said, /ASA 2|12 to <65/, `${state}: ${said}`);
  }
});
test("S-439, kept as it is: Repeat while the pages cannot be read opens the sheet and asks both, so it writes no answer nobody gave", () => {
  const given = { ...row(ID), asa: 4, ageBand: "≥65 years" } as AcgmeCase;
  assert.equal(quickRepeat(givenCases([given], undefined), "2026-12-22"), undefined);
});

/** 40 logged cases: 5 whose page still asks both, 5 from the log's own sheet with no page, 30 answered (10 of them ASA 2, adult). */
const FORTY = Array.from({ length: 40 }, (_, i) => {
  const id = `G-BB${"ABCDE"[Math.floor(i / 8)]}${"ABCDEFGH"[i % 8]}2`;
  if (i < 5) return { page: { ...cesarean(id, ["asa", "ageBand"]), id: `p${i}` }, row: cesarean(id, ["asa", "ageBand"]).draft };
  const draft = { ...row(id), ...(i < 20 ? {} : { asa: 3, ageBand: "≥65 years" }) } as AcgmeCase;
  return { page: i < 10 ? undefined : ({ ...page(`p${i}`, id), draft } as GasCase), row: draft };
});
const PAGES = FORTY.flatMap((c) => c.page ?? []);
/** [answers nobody gave that are asked, cases answered that are asked again]. */
function asked(l: CaseLists) {
  const open = givenCases(l.log, l.pages).map((c) => !!c.reconcile?.some((n) => n.startsWith(UNSURE)) || !(c as { asa?: number }).asa || !c.ageBand);
  return [open.slice(0, 5).filter(Boolean).length, open.slice(5).filter(Boolean).length];
}
/** `damage`: what the phone holds for the pages, and before the last change. Then `road`, and one more launch. */
async function after(start: (typeof PHONES)[0][1], road: "startFresh" | "recoverPrevious", held?: string, before?: string) {
  const d = await oldPhone({ pages: PAGES, log: FORTY.map((c) => c.row), trash: [], filing: {} });
  const s = new IosStorage(d);
  if (held !== undefined) await s.setItem(OLD_KEYS.pages, held);
  if (before !== undefined) await s.setItem(`${OLD_KEYS.pages}:previous`, before);
  const a = await start(d);
  await a.pages[road]();
  const b = await start(d, later(1));
  await finishLogged(b.cases, later(1));
  assert.deepEqual(b.lists().log.map((c) => [(c as { asa?: number }).asa, c.ageBand]), FORTY.map((c) => [(c.row as { asa?: number }).asa, c.row.ageBand]), "no stored value changes");
  return asked(b.lists());
}
const text = (pages: unknown[]) => JSON.stringify({ version: 1, data: pages });
const oneBad = () => text(PAGES.map((c, i) => (i === 12 ? { ...c, checklist: "damaged" } : c)));

test("S-439: of a log of 40, 5 never answered: what is asked again on each road", async (t) => {
  const [records, old] = PHONES.map(([, start]) => start);
  const roads: [string, () => Promise<number[]>, number[]][] = [
    ["records, Reset", () => after(records, "startFresh"), [5, 0]],
    ["old stores, Reset, pages sound", () => after(old, "startFresh"), [5, 0]],
    ["old stores, Reset, one page damaged, the copy before it sound", () => after(old, "startFresh", oneBad(), text(PAGES)), [5, 0]],
    ["old stores, Reset, one page damaged, no copy", () => after(old, "startFresh", oneBad(), "{oops"), [5, 1]],
    ["old stores, Reset, no page reads, the copy before does", () => after(old, "startFresh", "{oops", text(PAGES)), [5, 5]],
    ["old stores, Reset, no page reads and no copy", () => after(old, "startFresh", "{oops", "{oops"), [5, 15]],
    ["old stores, Restore previous, pages sound, 8 not in the copy", () => after(old, "recoverPrevious", undefined, text(PAGES.slice(8))), [5, 0]],
    ["old stores, Restore previous, no page reads, all in the copy", () => after(old, "recoverPrevious", "{oops", text(PAGES)), [5, 5]],
    ["old stores, Restore previous, no page reads, 8 not in the copy", () => after(old, "recoverPrevious", "{oops", text(PAGES.slice(8))), [5, 8]],
  ];
  for (const [name, road, want] of roads) {
    const got = await road();
    t.diagnostic(`${name}: ${got[0]} of 5 asked, ${got[1]} of 35 asked again`);
    assert.deepEqual(got, want, name);
  }
});

test("S-439, old stores: Restore previous while the pages cannot be read: a case whose page comes back is asked on that page alone", async () => {
  const d = await oldPhone({ pages: [asking], log: [asking.draft], trash: [], filing: {} });
  await new IosStorage(d).setItem(OLD_KEYS.pages, "{oops");
  const a = await PHONES[1][1](d);
  await a.pages.recoverPrevious();
  assert.deepEqual([a.lists().log, says(a.lists())], [[asking.draft], NOBODY]);
});

const OTHER = "G-AAAA3";
/** An old phone where the pages cannot be read, opened again. `before`: the copy before the last change stays. */
async function unread(t: Parameters<typeof open>[0], disk: Disk, before = false) {
  const s = new IosStorage(disk);
  await s.setItem(OLD_KEYS.pages, "{oops");
  if (!before) await s.setItem(`${OLD_KEYS.pages}:previous`, "{oops");
  const b = await open(t, disk, true);
  assert.ok(b.data.workspaceStore.snapshot().error);
  return b;
}
const values = (c?: AcgmeCase) => [(c as { asa?: number } | undefined)?.asa, c?.ageBand];

test("S-439, old stores: after a Reset, a plans file has another class or band than the log or Trash entry that may not have been answered: it is asked, never replaced", async (t) => {
  const NOW_IS = { asa: 2, ageBand: "12 to <65 years" };
  const THEN: Partial<Record<"asa" | "ageBand" | "emergency", unknown>>[] = [{ asa: 4 }, { ageBand: "3 to <12 years" }, { asa: 4, ageBand: "3 to <12 years" }, { emergency: true }];
  for (const then of THEN)
    for (const back of ["", "Log case", "Restore"]) {
      const what = `${JSON.stringify(then)} ${back && `deleted, then ${back}`}`;
      at(t, NOW);
      const logged = page("p1", ID);
      const { loggedAt: _, ...was } = { ...logged, draft: { ...logged.draft, ...then } as AcgmeCase };
      const plans = plansOf([was as GasCase]);
      const a = await open(t, await oldPhone({ pages: [logged], log: [row(ID)], trash: [], filing: {} }), true);
      assert.deepEqual(ready(a.lists()), [ID], "corrected and logged");
      if (back) await deleteLogged(a.data.caseRecords, a.lists().log[0], NOW, a.data.maybeSent);
      at(t, later(1));
      const b = await unread(t, a.disk);
      await b.data.workspaceStore.startFresh();
      await b.choose(plans);
      if (back === "Log case") await saveToLog(b.data.caseRecords, ["p1"], later(1), "finish-later", undefined, b.data.maybeSent);
      if (back === "Restore") await restoreLogged(b.data.caseRecords, b.lists().trash[0], later(1), b.data.maybeSent);
      for (const phone of [b, await open(t, b.disk, true)]) {
        const l = phone.lists();
        assert.deepEqual([l.pages.length, l.log.length, ready(l)], [1, 1, []], what);
        assert.deepEqual(values(l.log[0]), [NOW_IS.asa, NOW_IS.ageBand], `${what}: the later answer stays under the question`);
        const asks = l.pages[0].asks?.map((x) => x.field).sort();
        assert.deepEqual(asks, ["ageBand", "asa"].filter((f) => f in then || (f === "asa" && "emergency" in then)), what);
      }
    }
});
test("S-439, old stores: after a Reset, a plans file that says the same as the log entry settles what may not have been answered", async (t) => {
  at(t, NOW);
  const logged = page("p1", ID);
  const a = await open(t, await oldPhone({ pages: [logged], log: [row(ID)], trash: [], filing: {} }), true);
  const b = await unread(t, a.disk);
  await b.data.workspaceStore.startFresh();
  assert.deepEqual(ready(b.lists()), []);
  await b.choose(plansOf([logged]));
  assert.deepEqual([ready(b.lists()), b.lists().pages[0].asks], [[ID], undefined]);
});

test("S-439, old stores: a deleted case answered on its page, and only the copy before the last change reads: after the Reset its Trash entry keeps its own values and asks both", async (t) => {
  for (const marked of [true, false]) {
    at(t, NOW);
    const a = await open(t, await oldPhone({ pages: [cesarean(ID, ["asa", "ageBand"]), page("p2", OTHER, false)], log: [cesarean(ID, ["asa", "ageBand"]).draft], trash: [], filing: {} }), true);
    await deleteLogged(a.data.caseRecords, a.lists().log[0], NOW, a.data.maybeSent);
    // An entry of an older Gas does not say that its delete took the page's logged mark.
    if (!marked) await a.data.trashStore.update((v) => v.map(({ case: c, deletedAt }) => ({ case: c, deletedAt })));
    await editCaseFields(a.data.caseRecords, `p-${ID}`, (c) => changeLogAnswer(c, "asa", ["4"], later(1)), ["asa"], a.data.maybeSent);
    await editPages(a.data.caseRecords, (v) => v.map((c) => (c.id === "p2" ? { ...c, notes: "a note" } : c)));
    const b = await unread(t, a.disk, true);
    await b.data.workspaceStore.startFresh();
    const [t1] = b.lists().trash;
    const notes = t1.case.reconcile?.join(" | ");
    // The copy is not the page's last word: what was changed last is what cannot be read.
    assert.deepEqual([values(t1.case)[0], notes], [2, "Finish: Patient age band, ASA class"], `marked: ${marked}`);
  }
});
test("S-439, old stores: a Trash entry with no word of when its page changed, and a page in the copy before the last change with another class: the entry keeps its own and says that it may not be the answer", async (t) => {
  at(t, NOW);
  const { loggedAt: _, ...p } = page("p1", ID);
  const four = { ...p, draft: { ...p.draft, asa: 4 } } as GasCase;
  const a = await open(t, await oldPhone({ pages: [four], log: [], trash: [bin(ID)], filing: {} }), true);
  const b = await unread(t, a.disk, true);
  await b.data.workspaceStore.startFresh();
  const [{ case: c }] = b.lists().trash;
  assert.deepEqual([values(c), c.reconcile], [[2, "12 to <65 years"], [`${UNSURE}ASA class`]]);
});
test("S-439, old stores: a second Reset, with an older copy of the pages, never puts an earlier class or band back on a Trash entry", async (t) => {
  for (const [field, given, want] of [["asa", "4", [4, "12 to <65 years"]], ["ageBand", "≥65 years", [2, "≥65 years"]]] as const) {
    at(t, NOW);
    const logged = page("p1", ID);
    const a = await open(t, await oldPhone({ pages: [logged], log: [row(ID)], trash: [], filing: {} }), true);
    await deleteLogged(a.data.caseRecords, a.lists().log[0], NOW, a.data.maybeSent);
    await editCaseFields(a.data.caseRecords, "p1", (c) => changeLogAnswer(c, field, [given], later(1)), [field], a.data.maybeSent);
    await a.data.workspaceStore.startFresh();
    assert.deepEqual(values(a.lists().trash[0].case), want, "the first Reset takes the answer");
    const b = await unread(t, a.disk, true);
    await b.data.workspaceStore.startFresh();
    const [{ case: c }] = b.lists().trash;
    assert.deepEqual(values(c), want, "and the second leaves it");
    // The copy of the pages says otherwise, so Gas asks and never files it unasked.
    assert.ok(c.reconcile?.some((r) => r.includes(field === "asa" ? "ASA class" : "Patient age band")), JSON.stringify(c.reconcile));
  }
});
/** Logged and deleted, answered on its page (each a change of its own), Reset; then the pages cannot be read, and Reset again. */
async function resetTwice(t: Parameters<typeof open>[0], was: GasCase, answers: (readonly ["asa" | "ageBand" | "category", string])[]) {
  at(t, NOW);
  const { loggedAt: _, ...open0 } = was;
  const a = await open(t, await oldPhone({ pages: [open0 as GasCase], log: [], trash: [], filing: {} }), true);
  await saveToLog(a.data.caseRecords, [was.id], NOW, "ready", undefined, a.data.maybeSent);
  assert.deepEqual(ready(a.lists()), [ID], "complete before the delete");
  await deleteLogged(a.data.caseRecords, a.lists().log[0], NOW, a.data.maybeSent);
  for (const [field, said] of answers)
    if (field === "category") await a.data.workspaceStore.update((v) => v.map((c) => ({ ...c, draft: { ...c.draft, category: said } as AcgmeCase })));
    else await editCaseFields(a.data.caseRecords, was.id, (c) => changeLogAnswer(c, field, [said], later(1)), [field], a.data.maybeSent);
  await a.data.workspaceStore.startFresh();
  const once = a.lists().trash[0].case;
  const b = await unread(t, a.disk, true);
  await b.data.workspaceStore.startFresh();
  const twice = b.lists().trash[0].case;
  await restoreLogged(b.data.caseRecords, b.lists().trash[0], later(1), b.data.maybeSent);
  const c = await open(t, b.disk, true);
  return { once, twice, lists: c.lists() };
}
test("S-439, old stores: a Trash entry that has the page's last answer from a Reset keeps it at a second Reset, where only an older copy of the page reads, and asks", async (t) => {
  const was = page("p1", ID);
  for (const [field, said, value, name] of [["asa", "4", [4, "12 to <65 years"], "ASA class"], ["ageBand", "≥65 years", [2, "≥65 years"], "Patient age band"]] as const) {
    const { once, twice, lists } = await resetTwice(t, was, [[field, said]]);
    assert.deepEqual([values(once), once.reconcile], [value, undefined], `${field}: the first Reset`);
    assert.deepEqual([values(twice), twice.reconcile], [value, [UNSURE + name]], `${field}: the second Reset`);
    assert.deepEqual([values(lists.log[0]), ready(lists)], [value, []], `${field}: restored, and asked`);
  }
});
test("S-439, old stores: a category changed twice on the page of a deleted case is the last one after two Resets", async (t) => {
  const { twice, lists } = await resetTwice(t, page("p1", ID), [["category", "Cesarean section"], ["category", "High-risk cesarean section"]]);
  const category = (c: AcgmeCase) => (c as { category?: string }).category;
  assert.deepEqual([category(twice), twice.reconcile, category(lists.log[0]), ready(lists)], ["High-risk cesarean section", undefined, "High-risk cesarean section", [ID]]);
});
test("S-439, old stores: the copy before the last change never decides: a class or band answered after the delete is asked, also when the last change put the first one back", async (t) => {
  const ADULT = "12 to <65 years";
  for (const [field, answers, name] of [
    ["asa", ["4"], "ASA class"],
    ["asa", ["4", "2"], "ASA class"],
    ["asa", ["4", "3"], "ASA class"],
    ["ageBand", ["≥65 years", ADULT], "Patient age band"],
  ] as const) {
    at(t, NOW);
    const a = await open(t, await oldPhone({ pages: [page("p1", ID), page("p2", OTHER, false)], log: [row(ID)], trash: [], filing: {} }), true);
    await deleteLogged(a.data.caseRecords, a.lists().log[0], NOW, a.data.maybeSent);
    for (const said of answers) await editCaseFields(a.data.caseRecords, "p1", (c) => changeLogAnswer(c, field, [said], later(1)), [field], a.data.maybeSent);
    // One answer: another change after it, so the copy has it.
    if (answers.length === 1) await editPages(a.data.caseRecords, (v) => v.map((c) => (c.id === "p2" ? { ...c, notes: "a note" } : c)));
    const b = await unread(t, a.disk, true);
    await b.data.workspaceStore.startFresh();
    const [{ case: c }] = b.lists().trash;
    assert.deepEqual([values(c), c.reconcile], [[2, ADULT], [UNSURE + name]], answers.join(", then "));
    await restoreLogged(b.data.caseRecords, b.lists().trash[0], later(1), b.data.maybeSent);
    assert.deepEqual(ready(b.lists()), [], `${answers.join(", then ")}: restored, and asked before it is ready`);
  }
});
