/**
 * S-534 to S-536, S-540, S-541: the ends of one set of details (S-356): Restore from Trash, a sent entry from a backup,
 * a plans backup alone, a case from a list, and a plan pasted into a sent case. Each runs on the case records and on the
 * four old stores. Synthetic data only.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { readyToFile, requiredReviews } from "../content/acgme/batch";
import { asGiven, caseProblems, type AcgmeCase, type ProcedureCase } from "../content/acgme/caseModel";
import { currentFilings } from "../content/acgme/currentFilings";
import { fieldMap as map, intendedValues } from "../content/acgme/fieldmap";
import { fingerprint, isSent, type FilingState } from "../content/acgme/filingStatus";
import { draftMark, fieldMarks, type Trashed } from "../content/acgme/trash";
import { displayStatus, toLogThroughToday } from "../content/caseNow";
import { confirmAsks, openRequiredAsks, type GasCase } from "../content/caseWorkspace";
import { countsTowardProgress, progressLog } from "../content/cases";
import { logStep, removedFromLog } from "../content/logFlow";
import { answerLogQuestion, changeLogAnswer, logQuestions, savedFields, type LogField } from "../content/logQuestions";
import { joinAll, MATCHED, pageHad } from "../content/oneSet";
import { recordNumber, type CaseLists } from "../content/storedCase";
import { toFinish } from "../content/todayCases";
import { weeklyReview } from "../content/weeklyReview";
import { toFinishCases } from "../features/log/logListsModel";
import * as readCapture from "../features/capture/readCapture";
import { caseView } from "../features/case/caseView";
import { deleteLogged, restoreLogged } from "../services/logTrash";
import { addPages, addRows, editCaseFields, finishLogged, saveToLog } from "../services/workspaceLog";
import { byWord, heldBy, launch, later, NOW, OLD_KEYS, oldPhone, page, row, same, submitted, type Launch } from "./helpers/cases";
import { Disk, IosStorage } from "./helpers/iosStorage";
import { appStores, press, screen, textIn } from "./helpers/screen";

const TODAY = "2026-12-22";
const ID = "G-23456";
const filedAs = (c: AcgmeCase): FilingState => ({
  status: "filed", acgmeCaseNumber: "M-1", filedAt: NOW.toISOString(), mapVersion: map.version, fingerprint: fingerprint(intendedValues(c, map)),
});
/** Both back ends: the case records, and the four old stores of a phone whose cases could not be moved. */
const RAW: Record<string, (d: Disk) => IosStorage> = {
  records: (d) => new IosStorage(d),
  "old stores": (d) => new IosStorage(d, Infinity, (_, __, key) => !!recordNumber(key)),
};
const PHONES = Object.entries(RAW).map(([name, raw]): [string, (d: Disk) => Promise<Launch>] => [name, (d) => launch(d, NOW, raw(d))]);
const phone = (lists: Partial<CaseLists>) => oldPhone({ pages: [], log: [], trash: [], filing: {}, ...lists });
/** That phone with one list, and its previous copy, damaged: it stays on the old stores. */
async function damaged(lists: Partial<CaseLists>, part: keyof typeof OLD_KEYS) {
  const d = await phone(lists);
  const s = new IosStorage(d);
  for (const key of [OLD_KEYS[part], `${OLD_KEYS[part]}:previous`]) await s.setItem(key, "{");
  return d;
}
const sentOn = (a: Launch) => (id: string) => isSent(a.lists().filing[id]);
const edited = (p: GasCase, more: object): GasCase => ({ ...p, draft: { ...p.draft, ...more } as AcgmeCase });
const added = (p: GasCase, from = 1) => p.history.slice(from).map((h) => h.added);
const facts = (c: AcgmeCase) => [(c as ProcedureCase).asa, (c as ProcedureCase).emergency, c.ageBand];
const read = <T,>(data: T) => ({ data, loaded: true, error: null });
const progress = (l: CaseLists) => progressLog(l.log, read(l.pages), read(l.filing)).filter(countsTowardProgress).length;
/** To finish as Today, the Log tab and Weekly review name it: label and what it owes. */
function lists(l: CaseLists) {
  const labelOf = (f: { kind: string; id: string }) => (f.kind === "log" ? f.id : l.pages.find((p) => p.id === f.id)!.draft.caseId);
  const today = toFinish(l.pages, l.log, l.filing);
  return {
    today: today.map((f) => [labelOf(f), f.owed]),
    log: toFinishCases(l.log, l.pages, l.filing).map((c) => c.caseId),
    weekly: weeklyReview(l.log, l.pages, null, TODAY, l.filing).toFinish.map((f) => [labelOf(f), f.owed]),
  };
}
const ready = (l: CaseLists) => readyToFile(l.log, l.filing, requiredReviews(l.pages), TODAY).map((c) => c.caseId);
const answer = (a: Launch, field: LogField, value: string) =>
  editCaseFields(a.cases, "p1", (c) => changeLogAnswer(c, field, [value], NOW), (b, c) => savedFields(field, b, c), sentOn(a));
/** The page of a case whose entry was deleted, and that entry, as the version before S-356 left them. */
const removed = (p: GasCase): GasCase => {
  const { loggedAt: _, ...own } = p;
  return { ...own, history: [...own.history, { at: NOW.toISOString(), input: "manual", added: "deleted from the case log" }] };
};
const trashed = (p: GasCase, c: AcgmeCase): Trashed => ({
  case: c, deletedAt: NOW.toISOString(), place: 0, pageId: p.id, pageMark: draftMark(p.draft), pageFields: fieldMarks(p.draft), loggedAt: p.loggedAt,
});

test("S-540: an entry deleted beside a page with another class or age band comes back as it was logged, and the history names the page's", async () => {
  const p = page("p1", ID);
  const entry = row(ID, "2026-12-01", { asa: 1, emergency: true, ageBand: "<3 months" });
  for (const [name, open] of PHONES)
    // An entry deleted before S-227 has no fingerprint of its page.
    for (const t of [trashed(p, entry), { case: entry, deletedAt: NOW.toISOString(), loggedAt: p.loggedAt }]) {
      const a = await open(await phone({ pages: [removed(p)], trash: [t] }));
      await restoreLogged(a.cases, a.lists().trash[0], later(1), sentOn(a));
      const l = a.lists();
      assert.deepEqual(l.log, [entry], name);
      assert.deepEqual(facts(l.pages[0].draft), facts(entry));
      assert.deepEqual(added(l.pages[0], 2), ["restored to the case log", "matched to your case log; this page had age band 12 to <65 years; ASA 2"]);
      assert.deepEqual([l.pages[0].loggedAt, l.trash, ready(l)], [p.loggedAt, [], [ID]]);
    }
});

test("S-540: what the deleted entry still owed comes from its page, as before (S-456)", async () => {
  const p = edited(page("p1", ID), { asa: 4 });
  const entry = row(ID, "2026-12-01", { ageBand: "≥65 years", reconcile: ["Finish: ASA class"] });
  for (const [name, open] of PHONES) {
    const a = await open(await phone({ pages: [removed(p)], trash: [trashed(p, entry)] }));
    await restoreLogged(a.cases, a.lists().trash[0], later(1), sentOn(a));
    const [r] = a.lists().log;
    assert.deepEqual([facts(r), r.reconcile, facts(a.lists().pages[0].draft)], [[4, false, "≥65 years"], undefined, [4, false, "≥65 years"]], name);
  }
});

test("S-540: Undo of a delete puts back both copies exactly", async () => {
  for (const [name, open] of PHONES) {
    const c = page("p1", ID);
    const a = await open(await phone({ pages: [c], log: [c.draft] }));
    const t = await deleteLogged(a.cases, a.lists().log[0], NOW, sentOn(a));
    await restoreLogged(a.cases, a.lists().trash.find((x) => x.case.caseId === t!.case.caseId)!, later(1), sentOn(a));
    assert.deepEqual([a.lists().log, a.lists().pages[0].draft, a.lists().pages[0].loggedAt], [[c.draft], c.draft, c.loggedAt], name);
    assert.deepEqual(added(a.lists().pages[0]), ["deleted from the case log", "restored to the case log"]);
  }
});

test("S-541 (D-13): a sent entry restored onto a page that was not logged reads submitted or filed at once, and offers no Log case", async () => {
  const entry = row(ID, "2026-12-01", { asa: 3, site: "West" });
  const open1 = edited(page("p1", ID, false), { note: "planned" });
  for (const state of [submitted, filedAs(entry)])
    for (const [name, open] of PHONES)
      for (const p of [open1, removed(open1)]) {
        const a = await open(await phone({ pages: [p], filing: { [ID]: state } }));
        await addRows(a.cases, [entry], sentOn(a));
        const l = a.lists();
        const status = currentFilings(l.log, l.filing)[ID]?.status;
        assert.equal(displayStatus(l.pages[0], status), state.status, name);
        assert.equal(caseView(l.pages[0], { stage: "log", profile: { acgme: true }, sent: true }).action, "Open the case log");
        assert.deepEqual([l.log, l.filing], [[entry], { [ID]: state }]);
        assert.deepEqual([facts(l.pages[0].draft), l.pages[0].draft.site], [facts(entry), "West"]);
        assert.equal(added(l.pages[0]).filter((x) => x === "matched to your case log; this page had ASA 2; site Main OR; note planned").length, 1);
        // The next launch finds nothing to finish.
        await finishLogged(a.cases, later(1));
        assert.equal(same(a.lists()), same(l), name);
      }
});

test("S-541: a sent case restored from Trash onto a page never marked logged reads sent at once", async () => {
  for (const [name, open] of PHONES) {
    const p = page("p1", ID, false);
    const a = await open(await phone({ pages: [p], log: [p.draft], filing: { [ID]: submitted } }));
    await deleteLogged(a.cases, a.lists().log[0], NOW, sentOn(a));
    await restoreLogged(a.cases, a.lists().trash[0], later(1), sentOn(a));
    assert.deepEqual([a.lists().log, displayStatus(a.lists().pages[0], "submitted")], [[p.draft], "submitted"], name);
  }
});

test("S-536: a plans backup alone, on an empty phone: no list holds a case that is in no log, no count moves, and it can be logged", async () => {
  const other = "G-34567";
  const owing = edited(page("p1", ID), { site: "" });
  const whole = page("p2", other);
  for (const [name, open] of PHONES) {
    // As the restore on Preferences & data leaves the record: held, for they may be on ACGME.
    const a = await open(await phone({ filing: { [ID]: heldBy, [other]: heldBy } }));
    const r = await addPages(a.cases, [owing, whole], sentOn(a));
    assert.deepEqual(r, { added: 2, kept: 0 });
    const l = a.lists();
    assert.deepEqual([lists(l), progress(l), ready(l), l.log], [{ today: [], log: [], weekly: [] }, 0, [], []], name);
    // What the resident sees: not logged, to log on its page or with the others, and why.
    assert.deepEqual(toLogThroughToday(l.pages, TODAY).map((c) => c.id), ["p1", "p2"]);
    assert.deepEqual(l.pages.map((c) => caseView(c, { stage: "prep", profile: { acgme: true } }).action), ["Case done · log it", "Case done · log it"]);
    assert.deepEqual(added(l.pages[0]), ["restored without its log entry"]);
    // Deleted once and logged again before the backup, it is not said to be removed.
    const b = await open(await phone({ filing: { [ID]: heldBy } }));
    await addPages(b.cases, [{ ...removed(owing), loggedAt: NOW.toISOString() }], sentOn(b));
    assert.equal(removedFromLog(b.lists().pages[0]), false, name);
    // Logged from here: in the log, held until ACGME is checked, and what is owed is on all three lists.
    await saveToLog(a.cases, ["p1", "p2"], NOW, "finish-later", undefined, sentOn(a));
    const done = a.lists();
    assert.deepEqual([done.log.map((c) => c.caseId), ready(done), lists(done)], [[ID, other], [], { today: [[ID, ["Site"]]], log: [ID], weekly: [[ID, ["Site"]]] }]);
  }
});

test("S-536 (D-13): a sent case's page stays logged without its entry, and the log's own backup marks the others logged again", async () => {
  const sentId = "G-34567";
  const entry = row(ID, "2026-12-01", { site: "" });
  for (const [name, open] of PHONES) {
    const a = await open(await phone({ filing: { [ID]: heldBy, [sentId]: submitted } }));
    await addPages(a.cases, [edited(page("p1", ID), { site: "" }), page("p2", sentId), { ...page("p3", "G-45678"), filedAt: NOW.toISOString(), status: "filed" }], sentOn(a));
    assert.deepEqual(a.lists().pages.map((p) => !!p.loggedAt), [false, true, true], name);
    assert.deepEqual(lists(a.lists()), { today: [], log: [], weekly: [] });
    await addRows(a.cases, [entry, row(sentId)], sentOn(a));
    const l = a.lists();
    assert.deepEqual([l.pages.map((p) => !!p.loggedAt), l.log], [[true, true, true], [entry, row(sentId)]]);
    assert.deepEqual(l.pages.map((p) => added(p)), [["restored without its log entry", "logged; still owed: site"], [], []], name);
    assert.deepEqual(lists(l), { today: [[ID, ["Site"]]], log: [ID], weekly: [[ID, ["Site"]]] });
  }
});

test("S-536: while the log cannot be read, a restored page stays logged, for its entry may be there", async () => {
  const p = page("p1", ID);
  const a = await launch(await damaged({ log: [p.draft] }, "log"));
  assert.deepEqual(await addPages(a.cases, [p], sentOn(a)), { added: 1, kept: 0 });
  assert.deepEqual(a.lists().pages, [p]);
});

const LISTS = [
  "Imported from your ACGME list (case 12): confirm year in program, site, attending, age band and the rest of the form",
  "Imported from your case list: confirm age band, ASA and the rest",
];
test("S-535: ASA 2 and the adult band answered on an imported case's page leave what Log, Today and Weekly review say it owes", async () => {
  for (const note of LISTS)
    for (const filing of [{}, { [ID]: heldBy }, { [ID]: byWord }] as CaseLists["filing"][])
      for (const [name, open] of PHONES) {
        const at = `${name}, ${JSON.stringify(filing)}, ${note.slice(0, 30)}`;
        const a = await open(await phone({ pages: [{ ...page("p1", ID), asks: confirmAsks(["asa", "ageBand"]) }], log: [row(ID, "2026-12-01", { reconcile: [note] })], filing }));
        await finishLogged(a.cases, NOW);
        const says = () => {
          const l = lists(a.lists());
          assert.deepEqual([l.log, l.weekly], [l.today.map(([id]) => id), l.today], at);
          return l.today.map(([, owes]) => owes);
        };
        assert.deepEqual(says(), [["Patient age band", "ASA class"]], at);
        await answer(a, "ageBand", "12 to <65 years");
        assert.deepEqual(says(), [["ASA class"]], at);
        const before = progress(a.lists());
        await answer(a, "asa", "2");
        const l = a.lists();
        // The import's own check stays until its sheet is saved, unless the resident said the case is on ACGME (S-353).
        assert.deepEqual(says(), filing[ID] === undefined || filing[ID].status === "held" ? [["check what was done"]] : [], at);
        assert.ok(l.log[0].reconcile![0].startsWith(note), "the import's note stays");
        assert.deepEqual([caseProblems(asGiven(l.log[0])), openRequiredAsks(l.pages[0]), ready(l)], [[], [], []], at);
        assert.deepEqual([before, progress(l)], [0, 1], `${at}: it counts from the last answer`);
        const again = await open(a.disk);
        await finishLogged(again.cases, later(1));
        assert.equal(same(again.lists()), same(l), `${at}: the next launch asks nothing again`);
      }
});

test("S-535 (D-13): a sent case's entry keeps its list's note as it is", async () => {
  const entry = row(ID, "2026-12-01", { reconcile: [LISTS[0]] });
  for (const [name, open] of PHONES) {
    const a = await open(await phone({ pages: [{ ...page("p1", ID), asks: confirmAsks(["asa"]) }], log: [entry], filing: { [ID]: submitted } }));
    await answer(a, "asa", "2");
    assert.deepEqual([a.lists().log, openRequiredAsks(a.lists().pages[0])], [[entry], ["ASA class"]], name);
  }
});

const PLAN = "Cesarean section, spinal. Arterial line pre-induction. Dr Attending B";
/** What a plan pasted into the case's page says, from each of the two screens that take one. */
const PASTE: Record<string, (data: ReturnType<typeof appStores>["data"]) => Promise<string>> = {
  "Start a case": async (data) => {
    const { draw } = screen("features/capture/CaptureSheet.tsx", data, { ...router({ into: "p1", mode: "plan" }), "features/capture/readCapture": readCapture });
    const field = () => draw().find((n) => n.type === "Field")!;
    field().props.onChange(PLAN);
    await press(draw(), "Add to this case");
    if (draw().some((n) => n.props.title === "Looks right")) await press(draw(), "Looks right");
    return textIn(draw().find((n) => n.type === "Notice"));
  },
  "Paste a plan": async (data) => {
    const { draw } = screen("app/paste-plan.tsx", data, { ...router({ into: "p1", text: PLAN, fields: "1" }), "features/DeidReview": { __esModule: true, default: "DeidReview" } });
    press(draw(), "Check for identifiers");
    draw().find((n) => n.type === "DeidReview")!.props.onAccept(PLAN);
    await press(draw(), "Add to this case");
    return textIn(draw().find((n) => n.type === "Notice"));
  },
};
const router = (params: object) => ({
  "expo-router": {
    Redirect: "Redirect",
    useIsFocused: () => true,
    useLocalSearchParams: () => params,
    useRouter: () => ({ replace: () => {}, back: () => {}, canGoBack: () => true, push: () => {} }),
  },
  "services/caseBuild": { buildInBackground: () => {} },
});
async function pasted(t: TestContext, how: string, disk: Disk, raw = RAW.records) {
  const { data } = appStores(t, disk, raw(disk));
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  const c = data.workspaceStore.snapshot().data[0];
  const said = await PASTE[how](data);
  return { said, c, now: data.workspaceStore.snapshot().data[0], entry: data.acgmeCaseStore.snapshot().data[0] as ProcedureCase };
}

test("S-534 (D-13): a plan pasted into a case that may be on ACGME says its log details were not changed, and they are not; its items are added", async (t) => {
  const c = page("p1", ID);
  const lists = { pages: [c], log: [c.draft] };
  const cases: Record<string, () => Promise<Disk>> = {
    // The filing record cannot be read, so where the case is is not known.
    unreadable: () => damaged(lists, "filing"),
    // Filed by its page's own mark, with no receipt; the second had its entry deleted.
    "filed on its page": () => phone({ ...lists, pages: [{ ...c, filedAt: NOW.toISOString() }] }),
    "filed on its page, not logged": () => phone({ ...lists, pages: [{ ...page("p1", ID, false), filedAt: NOW.toISOString() }] }),
  };
  for (const state of [submitted, filedAs(c.draft), heldBy, byWord]) cases[state.status] = () => phone({ ...lists, filing: { [ID]: state } });
  for (const how of Object.keys(PASTE))
    for (const [name, disk] of Object.entries(cases))
      for (const [back, raw] of Object.entries(RAW)) {
        const at = `${how}, ${name}, ${back}`;
        const { said, now, entry } = await pasted(t, how, await disk(), raw);
        assert.match(said, /^Added:? \+\d+ plan items.* This case's log details were not changed, because it may already be on ACGME\.$/, at);
        assert.doesNotMatch(said, /Filled/, at);
        assert.deepEqual([entry, now.draft], [c.draft, c.draft], at);
        assert.ok(now.checklist.length, `${at}: the plan's items are on the case`);
        assert.deepEqual(added(now).filter((x) => /filled|matched/.test(x)), [], `${at}: nor does its history`);
      }
});

test("S-534: a plan pasted into a logged case that is not on ACGME still fills its log details, and says so", async (t) => {
  const c = page("p1", ID);
  for (const how of Object.keys(PASTE))
    for (const [back, raw] of Object.entries(RAW)) {
      const { said, entry } = await pasted(t, how, await phone({ pages: [c], log: [c.draft] }), raw);
      assert.match(said, /^Added:? Filled .*ACGME category/, `${how}, ${back}`);
      assert.doesNotMatch(said, /not changed/);
      assert.equal(entry.category, "Cesarean section");
    }
});

test("S-539: a site or attending the page had, which the log's blank took the place of, is offered as one Suggested tap; nothing counts until it is tapped", async () => {
  for (const [name, start] of PHONES) {
    const empty = { ...row(ID), site: "", attending: "" } as AcgmeCase;
    // As a Gas before S-356 left them: the page has both, its log row neither.
    const a = await start(await phone({ pages: [{ ...page("p1", ID), draft: { ...row(ID), site: "East; Tower", attending: "Attending C" } as AcgmeCase }], log: [empty] }));
    await a.cases.change((l) => ({ next: joinAll(l, NOW), result: undefined }));
    const c = () => a.lists().pages[0];
    assert.deepEqual([c().draft.site, c().draft.attending, progress(a.lists())], ["", "", 0], name);
    assert.match(added(c(), 0).join(" | "), /matched to your case log; this page had .*site East; Tower/, name);
    const context = { sites: ["Main OR"], attendings: ["Attending A"] };
    const offered = () => logStep(c(), context, []).shown.map((q) => [q.field, q.suggested, q.options]);
    for (const [field, value, other] of [["attending", "Attending C", "Attending A"], ["site", "East; Tower", "Main OR"]] as const) {
      assert.deepEqual(offered(), [[field, value, [value, other]]], name);
      assert.equal(progress(a.lists()), 0, "an offer counts nothing");
      await editCaseFields(a.cases, "p1", (x) => answerLogQuestion(x, field, [value], later(1)), (was, now) => savedFields(field, was, now));
      assert.equal(a.lists().log[0][field], value);
    }
    assert.deepEqual([offered(), progress(a.lists())], [[], 1], name);
  }
  // The newest line counts, one with neither offers neither, and a name that reads as a patient's is not offered.
  const of = (...lines: string[]): GasCase => ({ ...page("p1", ID), draft: { ...row(ID), site: "" } as AcgmeCase, history: lines.map((x) => ({ at: NOW.toISOString(), input: "manual", added: x })) });
  assert.equal(pageHad(of(`${MATCHED}site Old`, `${MATCHED}ASA 3; site New; note x`, "logged"), "site"), "New");
  assert.deepEqual([pageHad(of(`${MATCHED}ASA 3`), "site"), pageHad(of("site Main OR"), "site"), pageHad(of(), "attending")], [undefined, undefined, undefined]);
  assert.equal(logQuestions(of(`${MATCHED}site MRN 1234567`))[0].suggested, undefined);
});
