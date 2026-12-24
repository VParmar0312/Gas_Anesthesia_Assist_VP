/**
 * S-585, S-586, S-588, S-589, S-590: the backups and the phone of the TestFlight build. Its log says nothing of a class or
 * age band that nobody gave, a delete there left the page marked logged, and its Trash names no page. Preferences, Case
 * log and the case page run here over the app's own stores. Synthetic data only.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { readyToFile, requiredReviews } from "../content/acgme/batch";
import type { AcgmeCase, ProcedureCase } from "../content/acgme/caseModel";
import { acgmeCasesCsv, acgmeCasesJson } from "../content/acgme/exportCases";
import { isHeld, isSent, type FilingState } from "../content/acgme/filingStatus";
import { fromCaseRecord } from "../content/acgme/migrate";
import { countsTowardProgress, progressLog, type CaseRecord } from "../content/cases";
import { confirmAsks, openRequiredAsks, type GasCase } from "../content/caseWorkspace";
import { removedFromLog } from "../content/logFlow";
import { recordKey, recordNumber, type CaseLists } from "../content/storedCase";
import { toFinish } from "../content/todayCases";
import { weeklyReview } from "../content/weeklyReview";
import { workspaceJson } from "../content/workspaceBackup";
import * as logListsModel from "../features/log/logListsModel";
import { deleteCase, deleteLogged, restoreLogged } from "../services/logTrash";
import { finishLogged, saveToLog } from "../services/workspaceLog";
import { bin, byWord, filed, launch, later, NOW, oldPhone, page, row, submitted, type Launch } from "./helpers/cases";
import { Disk, IosStorage } from "./helpers/iosStorage";
import { olderLog } from "./helpers/olderLog";
import { appStores, press, screen, textIn } from "./helpers/screen";
import { spot } from "../utils/tapGuard";

const TODAY = "2026-12-22";
const BAND = "12 to <65 years";
const at = (t: TestContext, time = NOW) => {
  t.mock.timers.reset();
  t.mock.timers.enable({ apis: ["Date"], now: time });
};
async function open(t: TestContext, disk = new Disk()) {
  const { data } = appStores(t, disk);
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  const files: Record<string, string> = {};
  const sheet = { picked: "" };
  const modules = {
    "services/export": { exportText: async (name: string, text: string) => ((files[name.replace(/-\d{4}-\d\d-\d\d/, "")] = text), true) },
    "services/pickText": { pickTextFile: async () => ({ name: "backup.json", text: sheet.picked }) },
    "expo-print": { printAsync: async () => {} },
    "expo-router": { useLocalSearchParams: () => ({}), useRouter: () => ({}), useFocusEffect: () => {} },
    "features/useSaveBeforeLock": { useSaveBeforeLock: () => {} },
    "features/useAccount": { useAccount: () => ({}) },
    "features/QuickLog": { localDate: () => TODAY },
    "features/log/logListsModel": logListsModel,
    "services/useServiceDay": { useLocalDay: () => TODAY },
  };
  const about = screen("app/(tabs)/today/about.tsx", data, modules);
  const lists = (): CaseLists => ({
    pages: data.workspaceStore.snapshot().data,
    log: data.acgmeCaseStore.snapshot().data,
    trash: data.trashStore.snapshot().data,
    filing: data.filingStore.snapshot().data,
  });
  return {
    disk, data, lists,
    /** Preferences, a backup file chosen; the words it then shows. */
    choose: async (text: string) => {
      sheet.picked = text;
      await press(about.draw(), "Choose a backup file");
      return about.draw().filter((n) => n.type === "Notice").map((n) => textIn(n).replace(/\s+/g, " ").trim()).at(-1)!;
    },
    backUp: async () => {
      await press(about.draw(), "Back up Gas");
      return files["gas-backup.json"];
    },
    /** Import a case list, every row added. */
    list: async (text: string) => {
      const s = screen("features/CaseImport.tsx", data, { ...modules, "services/pickText": { pickTextFile: async () => ({ name: "x.csv", text }) } });
      await press(s.draw(), "Choose a CSV file");
      s.draw().find((n) => n.type === "OnAcgmeQuestion")?.props.onAnswer("No");
      await press(s.draw(), s.draw().map((n) => n.props.title).find((x) => /^Add \d/.test(x ?? ""))!);
    },
  };
}
const read = <T,>(data: T) => ({ data, loaded: true, error: null });
const counted = (l: CaseLists) => progressLog(l.log, read(l.pages), read(l.filing)).filter(countsTowardProgress).map((c) => c.caseId);
/** To finish on Today, on the Log tab and in Weekly review, by label. */
const finish = (l: CaseLists) => {
  const labelOf = (f: { kind: string; id: string }) => (f.kind === "log" ? f.id : l.pages.find((p) => p.id === f.id)!.draft.caseId);
  return [
    toFinish(l.pages, l.log, l.filing).map(labelOf),
    logListsModel.toFinishCases(l.log, l.pages, l.filing).map((c) => c.caseId),
    weeklyReview(l.log, l.pages, null, TODAY, l.filing).toFinish.map(labelOf),
  ].map((x) => x.sort());
};
const ready = (l: CaseLists) => readyToFile(l.log, l.filing, requiredReviews(l.pages), TODAY).map((c) => c.caseId);
const sentOn = (l: () => CaseLists) => (id: string) => isSent(l().filing[id]);
const facts = (c: AcgmeCase) => [(c as ProcedureCase).asa, c.ageBand, c.site, c.attending, c.yearInProgram, c.date];

/** A case typed on the TestFlight build and logged there: `asks`, what nobody answered, is on its page only. */
const typed = (id: string, asks: ("asa" | "ageBand")[], more: Partial<AcgmeCase> = {}): GasCase => {
  const p = page(`p-${id}`, id);
  const words = asks.map((a) => (a === "asa" ? "asa class" : "patient age band")).join(", ");
  return {
    ...p,
    draft: { ...p.draft, ...more } as AcgmeCase,
    ...(asks.length ? { asks: confirmAsks(asks) } : {}),
    status: asks.length ? "done" : "ready",
    history: [...p.history, { at: NOW.toISOString(), input: "manual", added: words ? `logged; still owed: ${words}` : "logged; ready to file" }],
  };
};
const planFile = (pages: GasCase[], now = NOW) => workspaceJson(pages, [], [], now);
const ORDERS = [["log", "plans"], ["plans", "log"]] as const;

test("S-585: a TestFlight backup's cases ask what nobody answered and count for nothing till then, in both orders, twice", async (t) => {
  at(t);
  // Every one differs from the others in class, band, site, attending, year or day.
  const cases = [
    typed("G-BTH22", ["asa", "ageBand"], { site: "Labor floor", attending: "Attending B", yearInProgram: 1, date: "2026-11-03" }),
    typed("G-ASA22", ["asa"], { ageBand: "3 to <12 years", attending: "Attending C", date: "2026-11-04" }),
    typed("G-AGE22", ["ageBand"], { asa: 4, site: "East", yearInProgram: 3, date: "2026-11-05" } as Partial<AcgmeCase>),
    typed("G-GVN22", [], { asa: 2, attending: "Attending D", date: "2026-11-06" } as Partial<AcgmeCase>),
    typed("G-GVN23", [], { asa: 3, ageBand: "≥65 years", site: "West", date: "2026-11-07" } as Partial<AcgmeCase>),
  ];
  // Answered on that build's log sheet: the entry has the answers, the page still asks.
  const sheet = typed("G-SHT22", ["asa", "ageBand"], { date: "2026-11-08" });
  const sheetRow = { ...sheet.draft, asa: 4 } as AcgmeCase;
  const pages = [...cases, sheet];
  const rows = [...cases.map((c) => c.draft), sheetRow, row("G-ALN22", "2026-11-09")];
  const file = { log: acgmeCasesJson(rows, NOW), plans: planFile(pages) };
  const owing = ["G-AGE22", "G-ASA22", "G-BTH22"];
  for (const order of ORDERS) {
    const a = await open(t);
    for (const k of order) await a.choose(file[k]);
    const l = a.lists();
    const what = order.join(", then ");
    const asked = (id: string) => openRequiredAsks(l.pages.find((p) => p.draft.caseId === id)!);
    assert.deepEqual([asked("G-BTH22"), asked("G-ASA22"), asked("G-AGE22")], [["ASA class", "Patient age band"], ["ASA class"], ["Patient age band"]], what);
    assert.deepEqual([asked("G-GVN22"), asked("G-GVN23"), asked("G-SHT22")], [[], [], []], what);
    assert.deepEqual(counted(l).sort(), ["G-ALN22", "G-GVN22", "G-GVN23", "G-SHT22"], what);
    assert.deepEqual(finish(l), [owing, owing, owing], what);
    for (const r of rows) {
      assert.deepEqual(facts(l.log.find((c) => c.caseId === r.caseId)!), facts(r), `${what}: ${r.caseId}`);
      const p = l.pages.find((c) => c.draft.caseId === r.caseId);
      if (p) assert.deepEqual(facts(p.draft), facts(r), `${what}: the page of ${r.caseId}`);
    }
    assert.equal(l.pages.filter((p) => !p.loggedAt).length, 0);
    const now = JSON.stringify(l);
    for (const k of order) await a.choose(file[k]);
    assert.equal(JSON.stringify(a.lists()), now, `${what}: a second time changes nothing`);
    await finishLogged(a.data.caseRecords, NOW);
    assert.equal(JSON.stringify(a.lists()), now, `${what}: nor does the next launch`);
  }
});

test("S-585: two TestFlight backups of different ages on an empty phone, in every order: 0 lost, 0 doubled, what is asked stays asked", async (t) => {
  at(t);
  const first = [typed("G-FST22", ["asa", "ageBand"]), typed("G-FST23", [], { asa: 3 } as Partial<AcgmeCase>)];
  const second = [...first, typed("G-SCN22", ["asa"], { ageBand: "<3 months", site: "East" })];
  const files = (pages: GasCase[], days: number) => [acgmeCasesJson(pages.map((p) => p.draft), later(days)), planFile(pages, later(days))];
  const [l1, p1, l2, p2] = [...files(first, 0), ...files(second, 1)];
  for (const order of [[l1, p1, l2, p2], [l2, p2, l1, p1], [p1, l2, p2, l1], [p2, l1, p1, l2]]) {
    const a = await open(t);
    for (const f of [...order, ...order]) await a.choose(f);
    const l = a.lists();
    assert.deepEqual(l.log.map((c) => c.caseId).sort(), ["G-FST22", "G-FST23", "G-SCN22"]);
    assert.deepEqual(l.pages.map((c) => c.draft.caseId).sort(), ["G-FST22", "G-FST23", "G-SCN22"]);
    assert.deepEqual(counted(l), ["G-FST23"]);
    assert.deepEqual(finish(l)[0], ["G-FST22", "G-SCN22"]);
  }
});

test("S-585: this build's own files come back as before: a silent entry was answered, and a case sent to ACGME keeps its answers", async (t) => {
  at(t);
  const open1 = typed("G-WPN22", ["asa", "ageBand"]);
  const told = { ...open1, history: [...open1.history.slice(0, 1), { ...open1.history[1], added: "logged; still owed: ASA class, patient age band" }] };
  for (const order of ORDERS) {
    const file = { log: acgmeCasesJson([told.draft], NOW), plans: planFile([told]) };
    const a = await open(t);
    for (const k of order) await a.choose(file[k]);
    assert.deepEqual([openRequiredAsks(a.lists().pages[0]), counted(a.lists())], [[], ["G-WPN22"]], order.join());
    // Sent from the old phone: ACGME has these answers (D-13).
    const sent = { log: JSON.stringify({ ...JSON.parse(acgmeCasesJson([open1.draft], NOW)), filings: { "G-WPN22": submitted } }), plans: planFile([open1]) };
    const b = await open(t);
    for (const k of order) await b.choose(sent[k]);
    assert.deepEqual([b.lists().log[0].reconcile, b.lists().filing["G-WPN22"].status, ready(b.lists())], [undefined, "submitted", []], order.join());
    assert.deepEqual([openRequiredAsks(b.lists().pages[0]), counted(b.lists())], [[], ["G-WPN22"]], order.join());
  }
  // The full backup of a phone upgraded from TestFlight says itself what is owed.
  const c = await open(t, await oldPhone({ pages: [open1], log: [open1.draft], trash: [], filing: {} }));
  const d = await open(t);
  await d.choose(await c.backUp());
  assert.deepEqual([openRequiredAsks(d.lists().pages[0]), counted(d.lists())], [["ASA class", "Patient age band"], []]);
});

test("S-585: an entry that build left in Trash answers nothing either, for a page from a backup or one that is here", async (t) => {
  at(t);
  const p = typed("G-BIN22", ["asa", "ageBand"]);
  const a = await open(t, await phone({ trash: [bin("G-BIN22", later(1).toISOString())] }));
  await a.choose(planFile([p]));
  const b = await open(t, await phone({ pages: [{ ...p, loggedAt: undefined }], trash: [bin("G-BIN22", later(1).toISOString())] }));
  for (const x of [a, b]) {
    assert.ok(!x.lists().pages[0].loggedAt);
    await restoreLogged(x.data.caseRecords, x.lists().trash[0], later(1), x.data.maybeSent);
    const l = x.lists();
    assert.deepEqual([openRequiredAsks(l.pages[0]), counted(l), l.log.length, finish(l)[1]], [["ASA class", "Patient age band"], [], 1, ["G-BIN22"]]);
  }
});

test("S-585: a case deleted before the update, or since, still asks when its page came back from the plans file and then its entry from Trash", async (t) => {
  for (const since of [false, true]) {
    at(t);
    const p = typed("G-RST22", ["asa", "ageBand"]);
    const a = await open(t, await phone({ pages: [p], log: since ? [p.draft] : [], trash: since ? [] : [bin("G-RST22")] }));
    await finishLogged(a.data.caseRecords, NOW);
    if (since) await deleteLogged(a.data.caseRecords, a.lists().log[0], NOW, a.data.maybeSent);
    at(t, later(1));
    await a.data.workspaceStore.recoverWith(() => []);
    await a.choose(planFile([p]));
    await restoreLogged(a.data.caseRecords, a.lists().trash[0], later(1), a.data.maybeSent);
    const l = a.lists();
    assert.deepEqual([openRequiredAsks(l.pages[0]), counted(l), ready(l), l.log.length], [["ASA class", "Patient age band"], [], [], 1], `deleted since: ${since}`);
  }
});

/** The two back ends: the case records, and the old stores of a phone whose cases could not be moved. */
const PHONES: [string, (d: Disk, when?: Date) => Promise<Launch>][] = [
  ["records", (d, when = NOW) => launch(d, when)],
  ["old stores", (d, when = NOW) => launch(d, when, new IosStorage(d, Infinity, (_, __, key) => !!recordNumber(key)))],
];
const phone = (l: Partial<CaseLists>) => oldPhone({ pages: [], log: [], trash: [], filing: {}, ...l });
const ID = "G-DEL22";

test("S-586: a case deleted from the log on the TestFlight build reads Removed from log after the update, and comes back from Trash", async () => {
  for (const [name, start] of PHONES) {
    const p = typed(ID, ["asa", "ageBand"]);
    const a = await start(await phone({ pages: [p], log: [row("G-KEEP2")], trash: [bin(ID)] }));
    await finishLogged(a.cases, later(1));
    let l = a.lists();
    assert.deepEqual([l.pages[0].loggedAt, removedFromLog(l.pages[0]), l.log.length, l.trash.length], [undefined, true, 1, 1], name);
    assert.deepEqual(finish(l), [[], [], []], name);
    const text = JSON.stringify(l);
    await finishLogged(a.cases, later(2));
    assert.equal(JSON.stringify(a.lists()), text, `${name}: the next launch changes nothing`);
    await restoreLogged(a.cases, a.lists().trash[0], later(2), sentOn(a.lists));
    l = a.lists();
    assert.deepEqual([l.log.length, l.trash.length, l.pages[0].loggedAt], [2, 0, p.loggedAt], name);
    assert.deepEqual([openRequiredAsks(l.pages[0]), counted(l)], [["ASA class", "Patient age band"], ["G-KEEP2"]], `${name}: still asked`);
  }
});

test("S-586: the case page offers Restore from Trash, and once Trash has let it go the case can be logged again", async (t) => {
  at(t);
  const a = await open(t, await phone({ pages: [typed(ID, [])], trash: [bin(ID)] }));
  await finishLogged(a.data.caseRecords, NOW);
  const s = screen("features/case/FinishCase.tsx", a.data, { "services/useServiceDay": { useLocalDay: () => TODAY } });
  const actions = () =>
    s.draw("FinishCase", { c: a.lists().pages[0], open: false, setOpen: () => {}, setMessage: () => {} })
      .filter((n) => n.type === "ActionList").flatMap((n) => n.props.actions.map((x: { title: string }) => x.title));
  assert.ok(actions().includes("Restore from Trash"));
  await a.data.trashStore.update(() => []);
  assert.ok(!actions().includes("Restore from Trash"));
  await saveToLog(a.data.caseRecords, [`p-${ID}`], later(40), "ready", undefined, a.data.maybeSent);
  assert.deepEqual([a.lists().log.map((c) => c.caseId), !!a.lists().pages[0].loggedAt], [[ID], true]);
});

test("S-562: a page marked logged whose entry is nowhere reads not logged and is held once logged again; one sent, filed or logged is left alone", async () => {
  for (const [name, start] of PHONES) {
    const pages = [page("gone", "G-GNE22"), page("sent", "G-SNT22"), { ...page("filed", "G-FLD22"), filedAt: NOW.toISOString() }, page("here", "G-HRE22"), page("word", "G-WRD22")];
    const a = await start(await phone({ pages, log: [row("G-HRE22")], filing: { "G-SNT22": submitted, "G-WRD22": byWord } }));
    await finishLogged(a.cases, later(1));
    let l = a.lists();
    const logged = l.pages.filter((p) => p.loggedAt).map((p) => p.id);
    assert.deepEqual(logged, ["sent", "filed", "here"], name);
    assert.equal(removedFromLog(l.pages[0]), false, `${name}: nothing says it was deleted`);
    assert.deepEqual([l.log.length, isHeld(l.filing["G-GNE22"]), l.filing["G-WRD22"], l.filing["G-SNT22"]], [1, true, byWord, submitted], name);
    for (const names of finish(l)) assert.deepEqual(names, [], name);
    await saveToLog(a.cases, ["gone"], later(1), "ready", undefined, sentOn(a.lists));
    l = a.lists();
    assert.deepEqual([l.log.length, ready(l)], [2, ["G-HRE22"]], `${name}: logged, and to look for on the ACGME list first`);
  }
});

test("S-586, S-562: while a case or a list cannot be read, no page loses its logged mark", async () => {
  const pages = [page("p1", ID), page("p2", "G-LST22"), page("p3", "G-HRE22")];
  const a = await launch(await phone({ pages, log: [row("G-LST22"), row("G-HRE22")], trash: [bin(ID)] }));
  // One case's text is damaged, with no copy of it: the others' entries may be in it.
  const n = Math.max(...[...a.disk.files.keys()].map((k) => recordNumber(k)?.n ?? 0));
  a.disk.files.set(recordKey(n), "{");
  const b = await launch(a.disk);
  assert.ok(b.named().length, "one is unread");
  const was = b.lists().pages.filter((p) => p.loggedAt).map((p) => p.id);
  await finishLogged(b.cases, later(1));
  assert.deepEqual(b.lists().pages.filter((p) => p.loggedAt).map((p) => p.id), was);
  // The old stores with a list that cannot be read.
  for (const key of ["gas:acgme-cases:v1", "gas:acgme-trash:v1", "gas:acgme-filing:v1"]) {
    const d = await phone({ pages, log: [row("G-HRE22")] });
    const s = new IosStorage(d);
    for (const k of [key, `${key}:previous`]) await s.setItem(k, "{");
    const c = await launch(d);
    await finishLogged(c.cases, later(1)).catch(() => {});
    assert.deepEqual(c.lists().pages.filter((p) => p.loggedAt).map((p) => p.id), ["p1", "p2", "p3"], key);
  }
});

test("S-589: with the log file here, the plans file asks for it only when it is an older one", async (t) => {
  at(t, later(3));
  const ASKS = /1 logged before: restore your case log backup too\./;
  const kept = typed("G-KPT22", []);
  const gone = typed(ID, []);
  const log = acgmeCasesJson([kept.draft], later(1));
  const a = await open(t);
  await a.choose(log);
  assert.doesNotMatch(await a.choose(planFile([kept, gone], later(1))), /restore your case log backup/, "deleted there: no log file has it");
  assert.ok(!a.lists().pages.find((p) => p.draft.caseId === ID)!.loggedAt);
  const b = await open(t);
  assert.match(await b.choose(planFile([gone])), ASKS, "no log file was read");
  // Logged after the log file was made: a newer one has it.
  const late = { ...typed("G-LTE22", []), loggedAt: later(2).toISOString() };
  const c = await open(t);
  await c.choose(log);
  assert.match(await c.choose(planFile([kept, gone, late], later(2))), ASKS);
  // Every case was erased since that file was read.
  const e = await open(t);
  await e.choose(log);
  await e.data.acgmeCaseStore.update(() => []);
  assert.match(await e.choose(planFile([gone], later(1))), ASKS);
});

test("S-590: deleting a case whose page still asks keeps the class and age band its entry had", async () => {
  for (const [name, start] of PHONES)
    for (const [asks, entry] of [
      [["asa", "ageBand"], { asa: 4, emergency: true, ageBand: "≥65 years" }],
      [["asa"], { asa: 4, ageBand: BAND }],
      [["ageBand"], { asa: 2, ageBand: "<3 months" }],
    ] as const) {
      const p = { ...typed(ID, [...asks]), loggedAt: undefined };
      const own = row(ID, "2026-12-01", entry as Partial<AcgmeCase>);
      const a = await start(await phone({ pages: [p], trash: [{ ...bin(ID), case: own }] }));
      await deleteCase(a.cases, p.id, later(1), sentOn(a.lists));
      const kept = a.lists().trash[0].case as ProcedureCase;
      const want = [entry.asa, "emergency" in entry, entry.ageBand];
      assert.deepEqual([kept.asa, !!kept.emergency, kept.ageBand], want, `${name}, ${asks}`);
      await restoreLogged(a.cases, a.lists().trash[0], later(2), sentOn(a.lists));
      const back = a.lists().log[0] as ProcedureCase;
      assert.deepEqual([back.asa, !!back.emergency, back.ageBand], want, `${name}, ${asks}: and Restore brings it back`);
    }
});

test("S-585: Reset cases takes the page away and not what it still asked: its log entry says it is owed", async (t) => {
  for (const [name, start] of PHONES) {
    at(t);
    const p = typed(ID, ["asa", "ageBand"]);
    const a = await start(await phone({ pages: [p], log: [p.draft] }));
    await finishLogged(a.cases, NOW);
    await a.pages.startFresh();
    const l = a.lists();
    assert.deepEqual([l.pages.length, l.log.length, counted(l), ready(l), finish(l)[1]], [0, 1, [], [], [ID]], name);
  }
});

/* S-588 */
const older = (id: string, procedure: string, more: Partial<CaseRecord> = {}): CaseRecord => ({
  id, month: "2025-03", ageMonths: 480, asa: 2, emergency: false, procedure, techniques: ["general"], credits: [], note: "", ...more,
});
const OLDER = [older("old-1", "Hernia repair"), older("old-2", "Ear tubes", { ageMonths: 24, asa: 1 }), older("old-3", "Ex lap", { asa: 4, month: "2025-05" })];
type App = Awaited<ReturnType<typeof open>>;
const FOCUS = { "expo-router": { useFocusEffect: () => {} } };
/** The offer, its look-alikes by name, and what it says when done. */
function offer(a: App) {
  const s = olderLog(a.data, "banner", FOCUS);
  const named = () => s.draw().map((n) => (n.type === "WholeTxt" ? textIn(n) : "")).filter((x) => x.startsWith("Similar case already in your log: "));
  const answers = (title: string) => s.draw().filter((n) => n.props.title === title).map((n) => n.props);
  const go = () => s.draw().find((n) => /^(Bring \d+ in|Leave \d+ out)/.test(n.props.title ?? ""))!.props;
  /** Why the button is off while a look-alike has no answer. */
  const why = () => s.draw().filter((n) => n.type === "WholeTxt").map(textIn).find((x) => x.startsWith("Answer Same case"));
  return { ...s, named, answers, go, why, note: () => s.draw().filter((n) => n.type === "Notice").map(textIn).at(-1) };
}
const csvOf = (records: CaseRecord[], withLabels: boolean) => acgmeCasesCsv(records.map((r) => fromCaseRecord(r)), withLabels);

test("S-588: older cases that came back in a list are named before they are brought in; Same case leaves one out, for good", async (t) => {
  at(t);
  for (const labels of [true, false]) {
    const a = await open(t);
    await a.data.caseStore.update(() => OLDER);
    await a.list(csvOf(OLDER.slice(0, 2), labels));
    const before = a.lists().log;
    const s = offer(a);
    await s.tap("Bring 3 older cases in");
    assert.equal(s.named().length, 2, `labels ${labels}: both that are there are named`);
    assert.match(s.named().join(), labels ? /Hernia repair · .*Mar 2025/ : /General · .*Mar 2025/);
    const [first, second] = s.answers("Same case");
    assert.equal(new Set([first.label, second.label]).size, 2, "told apart when read aloud");
    assert.match(first.label, /^Same case: .+, Mar 2025$/);
    s.question()!.onAnswer("No");
    assert.equal(s.go().disabled, true, "nothing is brought in before each is answered");
    assert.equal(s.why(), "Answer Same case or Another patient above to go on: 2 left.");
    s.answers("Same case")[0].onPress();
    assert.equal(s.go().disabled, true);
    assert.equal(s.why(), "Answer Same case or Another patient above to go on: 1 left.");
    s.answers("Same case")[1].onPress();
    assert.equal(s.why(), undefined);
    assert.deepEqual([s.go().title, s.go().disabled, s.question()!.n], ["Bring 1 in: not on ACGME", false, 1]);
    assert.deepEqual(s.answers("Same case").map((x) => x.selected), [true, true]);
    await s.tap("Bring 1 in");
    const { log } = a.lists();
    assert.equal(log.length, 3, "3 cases, none twice");
    assert.deepEqual(log.map((c) => c.legacyId).sort(), ["old-1", "old-2", "old-3"]);
    for (const c of before) {
      const { legacyId: _, ...now } = log.find((x) => x.caseId === c.caseId)!;
      assert.deepEqual(now, c, "the case that was here is otherwise as it was");
    }
    assert.match(s.note()!, /^1 brought in.* 2 left out: already in your log\.$/);
    assert.equal(s.offer(), undefined, "not offered again");
  }
});

test("S-588: Another patient brings it in; a student is asked too, and one with no look-alike brings them in with one tap", async (t) => {
  at(t);
  const a = await open(t);
  await a.data.preferencesStore.update((p) => ({ ...p, role: "student" as const }));
  await a.data.caseStore.update(() => OLDER.slice(0, 1));
  // Its day was put right since: only the month is on the older one.
  await a.data.acgmeCaseStore.update(() => [row("G-LKE22", "2025-03-14", { procedure: "Hernia repair", asa: 3 } as Partial<AcgmeCase>)]);
  const s = offer(a);
  await s.tap("Bring 1 older case in");
  assert.deepEqual([s.named().length, s.question(), s.go().disabled], [1, undefined, true]);
  s.answers("Same case")[0].onPress();
  assert.deepEqual([s.go().title, s.go().disabled], ["Leave 1 out", false]);
  s.answers("Another patient")[0].onPress();
  assert.deepEqual([s.answers("Same case")[0].selected, s.go().title], [false, "Bring 1 in"]);
  await s.tap("Bring 1 in");
  assert.deepEqual(a.lists().log.map((c) => c.legacyId), [undefined, "old-1"]);
  const b = await open(t);
  await b.data.preferencesStore.update((p) => ({ ...p, role: "student" as const }));
  await b.data.caseStore.update(() => OLDER);
  await b.data.acgmeCaseStore.update(() => [row("G-LKE22", "2025-04-14", { procedure: "Hernia repair" })]);
  await offer(b).tap("Bring 3 older cases in");
  assert.equal(b.lists().log.length, 4);
});

test("S-588: one case of the log is one older case at most, and a case brought in from the older log is nobody's look-alike", async (t) => {
  at(t);
  const a = await open(t);
  const twins = [older("old-1", "Hernia repair"), older("old-2", "Hernia repair")];
  await a.data.caseStore.update(() => [...twins, older("old-3", "Hernia repair")]);
  await a.data.acgmeCaseStore.update(() => [
    row("G-ONE22", "2025-03-01", { procedure: "Hernia repair" }),
    row("G-OLD22", "2025-03-01", { procedure: "Hernia repair", legacyId: "old-3" }),
  ]);
  const s = offer(a);
  await s.tap("Bring 2 older cases in");
  s.question()!.onAnswer("No");
  assert.equal(s.named().length, 2, "either may be the one");
  s.answers("Same case")[0].onPress();
  assert.equal(s.named().length, 1, "then the other is not");
  assert.equal(s.go().title, "Bring 1 in: not on ACGME");
  await s.tap("Bring 1 in");
  assert.deepEqual(a.lists().log.map((c) => c.legacyId).sort(), ["old-1", "old-2", "old-3"]);
});

test("S-588: the word on a case sent to ACGME stays, and a case answered Same case is told apart from those said to be there", async (t) => {
  at(t);
  const a = await open(t);
  await a.data.caseStore.update(() => OLDER);
  await a.data.acgmeCaseStore.update(() => [row("G-FLD22", "2025-03-09", { procedure: "Hernia repair" })]);
  await a.data.filingStore.update((): Record<string, FilingState> => ({ "G-FLD22": filed() }));
  const s = offer(a);
  await s.tap("Bring 3 older cases in");
  s.answers("Same case")[0].onPress();
  s.question()!.onAnswer("Yes, all");
  await s.tap("Bring 2 in");
  const l = a.lists();
  assert.deepEqual([l.filing["G-FLD22"], l.log.length], [filed(), 3]);
  assert.deepEqual(l.log.slice(1).map((c) => l.filing[c.caseId].status), ["byWord", "byWord"]);
  assert.deepEqual(ready(l), []);
});

test("S-588: of two like cases the copy a list gave is named first, and after Another patient the next is asked about", async (t) => {
  at(t);
  const other = row("G-THR22", "2025-03-20", { procedure: "Hernia repair" });
  const { legacyId: _, ...copy } = fromCaseRecord(OLDER[0]);
  const finished = { ...copy, date: "2025-03-11", site: "Main OR", attending: "Attending A", reconcile: undefined } as AcgmeCase;
  for (const [log, asked] of [[[other, copy], 1], [[copy, other], 1], [[other, finished], 2]] as [AcgmeCase[], number][]) {
    const a = await open(t);
    await a.data.caseStore.update(() => OLDER.slice(0, 1));
    await a.data.acgmeCaseStore.update(() => log);
    const s = offer(a);
    await s.tap("Bring 1 older case in");
    s.question()!.onAnswer("No");
    if (asked === 2) {
      assert.match(s.named()[0], /20 Mar 2025/);
      s.answers("Another patient")[0].onPress();
      assert.deepEqual([s.go().disabled, s.answers("Another patient")[0].selected], [true, false], "the other one is asked about too");
      assert.match(s.named()[0], /11 Mar 2025/);
    } else assert.match(s.named()[0], /1 Mar 2025/);
    s.answers("Same case")[0].onPress();
    await s.tap("Leave 1 out");
    assert.deepEqual([a.lists().log.length, a.lists().log.find((c) => c.legacyId)?.caseId], [2, copy.caseId], "2 cases, none twice");
  }
});

test("S-588: the second tap of a bounce on Another patient does not answer for the next look-alike, which has just come under the finger", async (t) => {
  at(t);
  const other = row("G-THR22", "2025-03-20", { procedure: "Hernia repair" });
  const { legacyId: _, ...copy } = fromCaseRecord(OLDER[0]);
  const finished = { ...copy, date: "2025-03-11", site: "Main OR", attending: "Attending A", reconcile: undefined } as AcgmeCase;
  const a = await open(t);
  await a.data.caseStore.update(() => OLDER.slice(0, 1));
  await a.data.acgmeCaseStore.update(() => [other, finished]);
  const s = offer(a);
  await s.tap("Bring 1 older case in");
  s.question()!.onAnswer("No");
  /** A touch as the app takes it: the root view shows it to `spot`, and a refused one presses nothing (features/Pressable.tsx). */
  const touch = () => void (spot.down(180, 400) || s.answers("Another patient")[0].onPress());
  touch();
  touch();
  assert.match(s.named()[0], /11 Mar 2025/);
  assert.equal(s.go().disabled, true, "the case of 11 March is still asked about");
  assert.equal(s.why(), "Answer Same case or Another patient above to go on: 1 left.");
});

test("S-588: Same case takes away the card of another older case like it, and the second tap of a bounce does not answer for the one that moved up", async (t) => {
  at(t);
  const a = await open(t);
  await a.data.caseStore.update(() => [older("old-1", "Hernia repair"), older("old-2", "Hernia repair"), older("old-3", "Ear tubes")]);
  await a.data.acgmeCaseStore.update(() => [row("G-ONE22", "2025-03-01", { procedure: "Hernia repair" }), row("G-TWR22", "2025-03-01", { procedure: "Ear tubes" })]);
  const s = offer(a);
  await s.tap("Bring 3 older cases in");
  s.question()!.onAnswer("No");
  /** The second card's place on the screen: each card is as tall as the next. */
  const touch = () => void (spot.down(80, 600) || s.answers("Same case")[1].onPress());
  touch();
  assert.equal(s.named().length, 2, "the first card is gone, so the ear tubes are now under the finger");
  touch();
  assert.equal(s.why(), "Answer Same case or Another patient above to go on: 1 left.");
  assert.deepEqual(s.answers("Same case").map((x) => x.selected), [true, false]);
});
