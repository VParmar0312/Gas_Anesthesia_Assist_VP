/**
 * S-516 to S-518 and S-434: a list that repeats cases already in Gas. Real screens over real stores, then generated phones
 * that import, repeat, answer, confirm, take a spelling, forget it, back up and restore in any order. Synthetic data only.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { readyToFile, requiredReviews } from "../content/acgme/batch";
import { certain, readCaseList, similarCases } from "../content/acgme/caseImport";
import { type AcgmeCase, LATER, UNSURE } from "../content/acgme/caseModel";
import { acgmeCasesCsv } from "../content/acgme/exportCases";
import type { FilingState } from "../content/acgme/filingStatus";
import { confirmAsks } from "../content/caseWorkspace";
import { countedCases, countsTowardProgress, notCountedLine, notCountedYet, progressLog } from "../content/cases";
import { toFinish } from "../content/todayCases";
import * as logListsModel from "../features/log/logListsModel";
import * as filingAttempt from "../services/filingAttempt";
import { addRows, confirmLogged, takeSpelling } from "../services/workspaceLog";
import { byWord, filed, heldBy, page, row, submitted } from "./helpers/cases";
import { Disk } from "./helpers/iosStorage";
import { appStores, press, screen, textIn } from "./helpers/screen";

const DAY = "2026-12-23";
const NOW = new Date(2026, 11, 23, 12);
type Data = ReturnType<typeof appStores>["data"];

async function open(t: TestContext, disk = new Disk()) {
  t.mock.timers.reset();
  t.mock.timers.enable({ apis: ["Date"], now: NOW });
  const { data } = appStores(t, disk);
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  return data;
}
function importer(data: Data) {
  const s = screen("features/CaseImport.tsx", data, { "features/QuickLog": { localDate: () => DAY }, "features/log/logListsModel": logListsModel });
  const draw = () => s.draw();
  const checks = (label: string) => draw().filter((n) => n.type === "Check" && n.props.label === label).map((n) => n.props);
  const question = () => draw().find((n) => n.type === "OnAcgmeQuestion")?.props;
  return {
    draw,
    question,
    asked: () => (question() ? screen("features/log/OnAcgmeQuestion.tsx", data).draw("OnAcgmeQuestion", question()!).map(textIn).join(" ") : ""),
    go: () => draw().find((n) => n.type === "AsyncButton" && /^(Add|Mark) \d/.test(n.props.title))?.props,
    checks,
    cards: () => draw().filter((n) => n.type === "Card").map((n) => textIn(n)),
    all: () => draw().map(textIn).join("\n"),
    note: () => draw().filter((n) => n.type === "Notice").map(textIn).join(" "),
    read: async (text: string) => {
      if (draw().some((n) => n.props.title === "Discard")) await press(draw(), "Discard");
      draw().find((n) => n.type === "Field")!.props.onChange(text);
      await press(draw(), "Read the list");
    },
  };
}
const now = (data: Data) => {
  const { data: log } = data.acgmeCaseStore.snapshot();
  const { data: pages } = data.workspaceStore.snapshot();
  const { data: filing } = data.filingStore.snapshot();
  const finish = toFinish(pages, log, filing).length;
  assert.equal(logListsModel.toFinishCases(log, pages, filing).length, finish, "Log and Today agree");
  return {
    log,
    filing,
    ready: readyToFile(log, filing, requiredReviews(pages), DAY).map((c) => c.caseId),
    finish,
    counted: countedCases([], progressLog(log, data.workspaceStore.snapshot(), data.filingStore.snapshot())).counted.map((c) => c.caseId),
  };
};
const here = (caseId: string, day: number, procedure: string, more: object = {}) =>
  row(caseId, `2026-12-0${day}`, { procedure, attending: "Attending B", ...more } as Partial<AcgmeCase>);
const HEAD = "Date,Age,Procedure,Anesthesia,ASA,Site,Attending";
const line = (day: number, procedure: string, asa = 2, attending = "Attending B") => `2026-12-0${day},45,${procedure},General,${asa},Main OR,${attending}`;
const list = (...lines: string[]) => [HEAD, ...lines].join("\n");
const logOf = (data: Data, cases: AcgmeCase[], filing: Record<string, FilingState> = {}) =>
  data.acgmeCaseStore.update(() => cases).then(() => data.filingStore.update(() => filing));

test("S-516 close test: a complete case that a list repeats is marked on ACGME from the import, by the resident's word, and leaves Ready to file", async (t) => {
  const disk = new Disk();
  const data = await open(t, disk);
  await logOf(data, [here("G-22222", 1, "Hernia repair")]);
  assert.deepEqual(now(data).ready, ["G-22222"]);
  const s = importer(data);
  await s.read(list(line(1, "Hernia repair")));
  assert.deepEqual([s.question()?.n, s.question()?.here, s.go()], [1, 1, undefined], "asked, and nothing is done before the answer");
  assert.match(s.asked(), /This is about 1 already in Gas, under Ready to file\. No leaves it there\./);
  s.question()!.onAnswer("No");
  assert.equal(s.go(), undefined, "No leaves it, so there is nothing to tap");
  s.question()!.onAnswer("Yes, all");
  assert.equal(s.go()!.title, "Mark 1 on ACGME");
  const { log } = now(data);
  await s.go()!.action();
  assert.equal(s.note(), "1 in Gas is on ACGME by your word now. To undo, open the case under Logged.");
  const after = now(data);
  assert.deepEqual([after.ready, after.finish, after.counted, after.filing["G-22222"].status], [[], 0, ["G-22222"], "byWord"]);
  assert.equal(after.log, log, "the case itself is not touched, and none is added");
  assert.deepEqual(after.filing["G-22222"], { status: "byWord", saidAt: NOW.toISOString() }, "no number and no filing day (D-13)");
  // The list again: said to be on ACGME, asked nothing. The next launch says the same.
  await s.read(list(line(1, "Hernia repair")));
  assert.equal(s.question(), undefined);
  assert.match(s.all(), /1 in Gas stays as it is: on ACGME by your word\./);
  const again = await open(t, disk);
  assert.deepEqual([now(again).ready, now(again).filing["G-22222"].status], [[], "byWord"]);
});

test("S-516: Undo on the case's filing screen puts it back under Ready to file", async (t) => {
  const data = await open(t);
  await logOf(data, [here("G-22222", 1, "Hernia repair")]);
  assert.deepEqual(await filingAttempt.sayListedOnAcgme(data.caseRecords, ["G-22222"], NOW, DAY), ["G-22222"]);
  assert.deepEqual(now(data).ready, []);
  const { nextFiling } = await import("../content/acgme/filingStatus");
  await data.filingStore.update((all) => ({ ...all, "G-22222": nextFiling(all["G-22222"], { type: "saidNotOnAcgme" } as never) }));
  assert.deepEqual(now(data).ready, ["G-22222"]);
});

test("S-516: only a case in Ready to file takes the word; every other says why it stays", async (t) => {
  const data = await open(t);
  const states: [string, string, Partial<AcgmeCase>, FilingState | undefined, string][] = [
    ["G-SENT2", "Sent one", {}, submitted, "sent to ACGME"],
    ["G-FILED", "Filed one", {}, filed(), "sent to ACGME"],
    ["G-CHNGD", "Changed one", {}, { ...filed("M-2"), status: "changed" } as FilingState, "sent to ACGME"],
    ["G-HELD2", "Held one", {}, heldBy, "to look for on your ACGME list"],
    ["G-WRD22", "Word one", {}, byWord, "on ACGME by your word"],
    ["G-NTE22", "Noted one", { reconcile: ["Imported from your case list: check the rest of the form"] }, undefined, "under To finish"],
    ["G-FIN22", "Unfinished one", { site: "" }, undefined, "under To finish"],
    ["G-ASK22", "Asked one", {}, undefined, "under To finish"],
  ];
  const cases = states.map(([id, procedure, more], i) => here(id, i + 1, procedure, more));
  await logOf(data, [...cases, here("G-READY", 9, "Ready one")], Object.fromEntries(states.flatMap(([id, , , s]) => (s ? [[id, s]] : []))));
  await data.workspaceStore.update(() => [{ ...page("p", "G-ASK22"), draft: cases[7], asks: confirmAsks(["asa"]) } as never]);
  const before = now(data);
  assert.deepEqual(before.ready, ["G-READY"]);
  const s = importer(data);
  await s.read(list(...states.map(([, procedure], i) => line(i + 1, procedure)), line(9, "Ready one")));
  assert.deepEqual([s.question()!.n, s.question()!.here], [1, 1]);
  states.forEach(([, procedure, , , why]) => assert.match(s.cards().find((c) => c.includes(procedure))!, new RegExp(`Stays as it is: ${why}\\.`)));
  assert.match(s.all(), /8 in Gas stay as they are: 3 sent to ACGME, 1 to look for on your ACGME list, 1 on ACGME by your word, 3 under To finish\./);
  s.question()!.onAnswer("Some");
  assert.deepEqual(s.checks("On ACGME").map((c) => c.spoken), ["On ACGME, completely logged. Line 10, Ready one"], "one switch, on the only one that can");
  s.question()!.onAnswer("Yes, all");
  await s.go()!.action();
  assert.match(s.note(), /^1 in Gas is on ACGME by your word now\..* 8 in Gas stay as they are: 3 sent/);
  const after = now(data);
  assert.deepEqual(after.filing, { ...before.filing, "G-READY": { status: "byWord", saidAt: NOW.toISOString() } });
  assert.equal(after.log, before.log);
  // The write checks again itself: none of them takes the word, whatever a screen asks for.
  assert.deepEqual(await filingAttempt.sayListedOnAcgme(data.caseRecords, [...states.map(([id]) => id), "G-NONE2"], NOW, DAY), []);
  assert.equal(now(data).filing, after.filing);
});

test("S-516: one answer for the cases to add and the ones here; Some has a switch on each", async (t) => {
  const data = await open(t);
  await logOf(data, [here("G-22222", 1, "Hernia repair"), here("G-33333", 2, "Lap chole")]);
  const s = importer(data);
  await s.read(list(line(1, "Hernia repair"), line(2, "Lap chole"), line(3, "Knee scope")));
  assert.match(s.asked(), /This is about the 1 to add and 2 already in Gas, under Ready to file\. No leaves them there\./);
  s.question()!.onAnswer("Yes, all");
  assert.equal(s.go()!.title, "Add 1: on ACGME · mark 2 already in Gas");
  s.question()!.onAnswer("Some");
  assert.equal(s.checks("On ACGME").length, 3);
  s.checks("On ACGME")[1].onPress();
  assert.equal(s.go()!.title, "Add 1: not on ACGME · mark 1 already in Gas");
  // Another patient after all: the row is added, its own switch starts off, and the case here is out of it.
  s.checks("Another patient: add it")[1].onPress();
  assert.equal(s.go()!.title, "Add 2: none on ACGME");
  s.checks("Another patient: add it")[1].onPress();
  s.checks("On ACGME")[1].onPress();
  await s.go()!.action();
  const after = now(data);
  assert.deepEqual([after.ready, after.log.length, after.filing["G-33333"]?.status], [["G-22222"], 3, "byWord"]);
  assert.equal(s.note(), "1 added under To finish. 1 in Gas is on ACGME by your word now. To undo, open the case under Logged.");
});

test("S-516: a row that could be either of two cases here marks neither; with a row for each, both are marked", async (t) => {
  const data = await open(t);
  await logOf(data, [here("G-22222", 1, "Shoulder scope"), here("G-33333", 1, "Shoulder scope")]);
  const s = importer(data);
  await s.read(list(line(1, "Shoulder scope")));
  assert.equal(s.question(), undefined);
  assert.match(s.all(), /Stays as it is: could be more than one case in your log\./);
  await s.read(list(line(1, "Shoulder scope"), line(1, "Shoulder scope")));
  s.question()!.onAnswer("Yes, all");
  assert.equal(s.go()!.title, "Mark 2 on ACGME");
  await s.go()!.action();
  assert.deepEqual(now(data).ready, []);
  const r = (is: string, ...could: string[]) => ({ logged: { is, could: [is, ...could] } });
  const [a, b, c] = [r("a", "b"), r("b", "c"), r("c", "d")];
  assert.deepEqual(certain([a, b, c]), [], "one that is in doubt puts the next in doubt");
  assert.deepEqual(certain([a, b, r("c")]).length, 3);
});

test("S-516: a student is asked nothing and marks nothing; nor is anything marked while the filing records cannot be read", async (t) => {
  const data = await open(t);
  await logOf(data, [here("G-22222", 1, "Hernia repair")]);
  await data.preferencesStore.update((p) => ({ ...p, role: "student" }));
  const s = importer(data);
  await s.read(list(line(1, "Hernia repair")));
  assert.deepEqual([s.question(), s.go()], [undefined, undefined]);
  assert.doesNotMatch(s.all(), /ACGME/);
  const broken = await open(t);
  await logOf(broken, [here("G-22222", 1, "Hernia repair")]);
  const { filingStore } = broken;
  const bad = importer({ ...broken, filingStore: { ...filingStore, snapshot: () => ({ ...filingStore.snapshot(), error: "unreadable" }) } } as never);
  await bad.read(list(line(1, "Hernia repair")));
  assert.equal(bad.question(), undefined);
});

test("S-516: a mark that cannot be saved adds nothing, says so, and the next tap does both once", async (t) => {
  const data = await open(t);
  await logOf(data, [here("G-22222", 1, "Hernia repair")]);
  const s = importer(data);
  await s.read(list(line(1, "Hernia repair"), line(3, "Knee scope")));
  s.question()!.onAnswer("Yes, all");
  const full = t.mock.method(AsyncStorage, "multiSet", async () => { throw Error("disk full"); });
  const one = t.mock.method(AsyncStorage, "setItem", async () => { throw Error("disk full"); });
  await assert.rejects(s.go()!.action());
  assert.equal(now(data).log.length, 1);
  full.mock.restore();
  one.mock.restore();
  await s.go()!.action();
  assert.deepEqual([now(data).log.length, now(data).ready.length], [2, 0]);
  assert.match(s.note(), /^1 added, on ACGME by your word\. 1 in Gas is on ACGME by your word now\./);
});

test("S-518 close test: a row dated after today and one whose ASA class may never have been given stay to finish and add 0 until confirmed, also after Yes", async (t) => {
  for (const answer of ["Yes, all", "No"]) {
    const data = await open(t);
    const s = importer(data);
    // With the private labels, so that the cards can be told apart.
    await s.read(acgmeCasesCsv([
      here("G-22222", 1, "Hernia repair", { reconcile: [`${UNSURE}ASA class, Patient age band`] }),
      row("G-33333", "2026-12-29", { procedure: "Lap chole" } as never),
      here("G-44444", 2, "Knee scope"),
    ], true));
    assert.match(s.asked(), /2 to add stay under To finish and add 0 until you confirm them, even if you answer Yes: an ASA class or age band that may never have been given, or a date after today\./);
    assert.match(s.cards().find((c) => c.includes("Hernia"))!, /To check: ASA class, patient age band\./);
    assert.match(s.cards().find((c) => c.includes("Lap chole"))!, /To check: date after today\./);
    s.question()!.onAnswer(answer);
    await s.go()!.action();
    const { finish, counted, ready, log } = now(data);
    assert.deepEqual([finish, counted, ready], [answer === "No" ? 3 : 2, ["G-44444"], []], answer);
    const filing = data.filingStore.snapshot();
    assert.match(notCountedLine(notCountedYet(progressLog(log, data.workspaceStore.snapshot(), filing))), /2 saved cases don't count yet: they need details the ACGME form requires\./);
    // Written out and read in on another phone it is still not taken as given, also once its day has come.
    const other = await open(t);
    const csv = acgmeCasesCsv(log);
    const o = importer(other);
    await o.read(csv.replace("2026-12-29", "2026-12-20"));
    o.question()!.onAnswer("Yes, all");
    await o.go()!.action();
    assert.deepEqual(now(other).counted, ["G-44444"]);
    for (const c of now(other).log) await confirmLogged(other.caseRecords, c, { ...c, reconcile: undefined } as AcgmeCase);
    assert.deepEqual([now(other).counted.length, now(other).finish], [3, 0], "confirmed, they count");
  }
});

test("S-518: a plain list's row for today counts after Yes and tomorrow's does not; the question says nothing when there is no doubt", async (t) => {
  const data = await open(t);
  const s = importer(data);
  const on = (date: string) => list(line(1, "Hernia repair")).replace("2026-12-01", date);
  await s.read(on(DAY));
  assert.doesNotMatch(s.asked(), /To finish/);
  s.question()!.onAnswer("Yes, all");
  await s.go()!.action();
  assert.equal(now(data).counted.length, 1);
  await s.read(on("2026-12-24"));
  s.question()!.onAnswer("Yes, all");
  await s.go()!.action();
  assert.deepEqual([now(data).counted.length, now(data).finish], [1, 1]);
  assert.ok(now(data).log[1].reconcile!.includes(LATER));
});

test("S-518: a case sent to ACGME counts as before, whatever its notes doubt", () => {
  const c = here("G-22222", 1, "Hernia repair", { reconcile: [`${UNSURE}ASA class`, LATER] });
  const ok = { loaded: true, error: null, data: [] } as never;
  const counted = (s: FilingState) => countedCases([], progressLog([c], ok, { loaded: true, error: null, data: { "G-22222": s } } as never)).counted.length;
  assert.deepEqual([counted(filed()), counted(submitted), counted(byWord)], [1, 1, 0]);
  // S-343: a backup made while the pages could not be read puts the first note on most of the log; those still count.
  assert.equal(countsTowardProgress({ ...c, reconcile: [`${UNSURE}ASA class`] }), true);
});

test("S-434, S-516: after Forget, a list read again says which case is like each row, adds none by itself, and one left out can be marked", async (t) => {
  const data = await open(t);
  const s = importer(data);
  await logOf(data, [here("G-22222", 1, "Hernia repair", { attending: "Mike Jones" })]);
  const offer = { field: "attending", value: "Jones, Michael", pair: { field: "attending", gas: "Mike Jones", acgme: "Jones, Michael" } } as const;
  assert.equal(await takeSpelling(data.caseRecords, data.acgmeSpellingStore, now(data).log[0], offer, data.maybeSent, NOW), "remembered");
  const again = list(line(1, "Hernia repair", 2, "Mike Jones"), line(1, "Knee scope", 2, "Mike Jones"));
  await s.read(again);
  assert.equal(s.checks("Same case: leave it out").length, 0, "with the pair it is the same case");
  await data.acgmeSpellingStore.update(() => []);
  await s.read(again);
  const [hernia, knee] = s.cards().slice(1);
  assert.match(hernia, /Similar case already in your log: Hernia repair · Tue 1 Dec · .* · ASA 2 · .*Jones, Michael/);
  assert.doesNotMatch(knee, /Similar/);
  s.question()!.onAnswer("Yes, all");
  assert.equal(s.go()!.title, "Add 2: all on ACGME", "said, never skipped by itself");
  const [leave] = s.checks("Same case: leave it out");
  assert.equal(leave.spoken, "Same case: leave it out. Line 2, Hernia repair");
  leave.onPress();
  assert.match(s.cards()[1], /^Left out: Hernia repair/);
  assert.equal(s.go()!.title, "Add 1: on ACGME · mark 1 already in Gas");
  await s.go()!.action();
  assert.deepEqual([now(data).log.length, now(data).filing["G-22222"].status], [2, "byWord"]);
});

test("S-434: the notice names a case of the same day and operation or shape, each case once, never the sample or a case another row is", () => {
  const ctx = { yearInProgram: 2 as const, site: "", attending: "", today: DAY };
  const read = (text: string, log: AcgmeCase[]) => [readCaseList(text, log, ctx).rows].flatMap((rows) => rows.map((r) => [r.skip, similarCases(rows, log).get(r)?.is]));
  const other = here("G-22222", 1, "Hernia repair", { asa: 3 });
  assert.deepEqual(read(list(line(1, "Hernia repair")), [other]), [[undefined, "G-22222"]], "another ASA class");
  assert.deepEqual(read(list(line(1, "Hernia repair")), [{ ...other, sample: true } as AcgmeCase]), [[undefined, undefined]]);
  assert.deepEqual(read(list(line(2, "Hernia repair")), [other]), [[undefined, undefined]], "another day");
  assert.deepEqual(read(list(line(1, "Knee scope")), [other]), [[undefined, undefined]], "another operation");
  assert.deepEqual(read(list(line(1, "Hernia repair"), line(1, "Hernia repair", 3)), [other]), [[undefined, "G-22222"], ["duplicate", undefined]], "S-567: it looks like the second row, and may be the first");
  const two = [other, here("G-33333", 1, "Hernia repair", { asa: 4 })];
  assert.deepEqual(read(list(line(1, "Hernia repair"), line(1, "Hernia repair", 1)), two).map(([, x]) => x), ["G-22222", "G-33333"]);
  // Gas's own list from another phone has other labels for the same cases.
  assert.deepEqual(read(acgmeCasesCsv([here("G-44444", 1, "Hernia repair")]), [other]), [[undefined, "G-22222"]]);
});

test("S-516: the calendar's own word finds a name and a site that took ACGME's spelling, and gives ACGME's; without a pair nothing changes", async (t) => {
  const data = await open(t);
  const shift = { id: "s1", date: "2026-12-01", end: "2026-12-01", allDay: true, kind: "or", service: "General OR", title: "OR day", attending: "Mike Jones", site: "Main OR", source: "Synthetic" };
  await data.scheduleStore.update((x) => ({ ...x, shifts: [shift as never] }));
  await data.acgmeSpellingStore.load();
  const names = (cases: AcgmeCase[]) => [data.calendarSite(cases, "2026-12-01"), data.calendarAttendings(cases, "2026-12-01")];
  const was = [here("G-22222", 1, "Hernia repair", { attending: "Mike Jones", site: "Main OR" })];
  const is = [here("G-22222", 1, "Hernia repair", { attending: "Jones, Michael", site: "Synthetic Main" })];
  assert.deepEqual(names(was), ["Main OR", ["Mike Jones"]]);
  assert.deepEqual(names(is), ["", []], "no pair, no guess");
  await data.acgmeSpellingStore.update(() => [
    { field: "attending", gas: "Mike Jones", acgme: "Jones, Michael" },
    { field: "site", gas: "Main OR", acgme: "Synthetic Main" },
  ]);
  assert.deepEqual(names(is), ["Synthetic Main", ["Jones, Michael"]]);
  assert.deepEqual(names([...was, ...is]), ["Synthetic Main", ["Jones, Michael"]], "offered once");
  assert.deepEqual(names([]), ["", []], "a pair alone puts forward no name that is not logged");
});

test("S-517: no date is drawn as YYYY-MM-DD on the import screen, and every text on it has a cap that keeps its words whole", async (t) => {
  const data = await open(t);
  await logOf(data, [here("G-22222", 1, "Hernia repair", { asa: 3 })]);
  const s = importer(data);
  const text = list(line(1, "Hernia repair"), line(5, "Thyroidectomy"), line(5, "Thyroidectomy"), "2025-02-03,45,TKA,Spinal,2,Main OR,Attending B");
  await s.read(text);
  s.question()!.onAnswer("Some");
  assert.doesNotMatch(s.all() + s.asked(), /\d{4}-\d\d-\d\d/);
  assert.match(s.all(), /Sat 5 Dec/);
  assert.match(s.all(), /Skipped \(duplicate\): Thyroidectomy/);
  assert.deepEqual(s.draw().filter((n) => n.type === "Txt").map(textIn), [], "each line goes through WholeTxt");
  assert.ok(s.draw().filter((n) => n.type === "Check").every((n) => n.props.labelNode));
});

test("S-516 review: under Some one of two alike is not marked, whatever tells them apart; with both switched on, both are", async (t) => {
  for (const [name, one, other] of [["site", { site: "Main OR" }, { site: "VA" }], ["private note", { note: "first" }, { note: "second" }]] as const) {
    const data = await open(t);
    await logOf(data, [here("G-FRST2", 1, "Shoulder scope", one), here("G-SCND2", 1, "Shoulder scope", other)]);
    const s = importer(data);
    const first = line(1, "Shoulder scope");
    await s.read(list(first, name === "site" ? first.replace("Main OR", "VA") : first));
    s.question()!.onAnswer("Some");
    assert.equal(s.checks("On ACGME").length, 2, name);
    s.checks("On ACGME")[0].onPress();
    assert.equal(s.go(), undefined, `${name}: the list does not say which case it is`);
    const [mine, its] = s.cards().slice(1);
    assert.match(mine, /Stays as it is: could be more than one case in your log\./);
    assert.doesNotMatch(its, /Stays as it is/);
    assert.match(s.all(), /1 in Gas stays as it is: could be more than one case in your log\./);
    s.checks("On ACGME")[1].onPress();
    assert.equal(s.go()!.title, "Mark 2 on ACGME", name);
    assert.doesNotMatch(s.all(), /Stays as it is/);
    await s.go()!.action();
    assert.deepEqual(now(data).ready, [], name);
  }
});

test("S-516 review: with a row to add too, one of two alike switched on is added or left, never the other one marked", async (t) => {
  const data = await open(t);
  await logOf(data, [here("G-FRST2", 1, "Shoulder scope"), here("G-SCND2", 1, "Shoulder scope"), here("G-THRD2", 2, "Lap chole")]);
  const s = importer(data);
  await s.read(list(line(1, "Shoulder scope"), line(1, "Shoulder scope"), line(2, "Lap chole"), line(3, "Knee scope")));
  s.question()!.onAnswer("Some");
  for (const i of [0, 2, 3]) s.checks("On ACGME")[i].onPress();
  assert.equal(s.go()!.title, "Add 1: on ACGME · mark 1 already in Gas");
  await s.go()!.action();
  assert.deepEqual(now(data).ready, ["G-FRST2", "G-SCND2"]);
  assert.match(s.note(), /1 in Gas is on ACGME by your word now\..* 1 in Gas stays as it is: could be more than one case in your log\.$/);
});

test("S-516 review: a row that is one of two alike, one sent and one ready, is not said to be the sent one", async (t) => {
  const data = await open(t);
  await logOf(data, [here("G-FRST2", 1, "Shoulder scope"), here("G-SCND2", 1, "Shoulder scope")], { "G-FRST2": submitted });
  const s = importer(data);
  await s.read(list(line(1, "Shoulder scope")));
  assert.match(s.cards()[1], /Stays as it is: could be more than one case in your log\./);
  await logOf(data, now(data).log, { "G-FRST2": submitted, "G-SCND2": submitted });
  assert.match(s.cards()[1], /Stays as it is: sent to ACGME\./, "either way it was sent");
});

test("S-434 review: a case freed by Another patient is named on the row it may be, and a tick for it goes when the case does", async (t) => {
  const data = await open(t);
  // Patient 1 is in Gas with an ASA class corrected from 3 to 2; patient 2, ASA 2, is not.
  await logOf(data, [here("G-PAT22", 1, "Hernia repair", { asa: 2 })]);
  const s = importer(data);
  await s.read(list(line(1, "Hernia repair", 3), line(1, "Hernia repair", 2)));
  assert.match(s.cards()[2], /Looks like a case already in your log: Hernia repair · Tue 1 Dec · .*ASA 2/);
  s.question()!.onAnswer("Some");
  const same = () => s.checks("Same case: leave it out");
  const another = () => s.checks("Another patient: add it")[0];
  // S-567: named before anything is tapped, with the line that looks like it too.
  assert.match(s.cards()[1], /Similar case already in your log: Hernia repair .*ASA 2.*\. Line 3 looks like it too\./);
  another().onPress();
  assert.match(s.cards()[1], /Similar case already in your log: Hernia repair/);
  assert.doesNotMatch(s.cards()[1], /Line 3/);
  same()[0].onPress();
  s.checks("On ACGME")[0].onPress();
  assert.equal(s.go()!.title, "Add 1: not on ACGME · mark 1 already in Gas");
  // Taken back: line 2 is still that case by the resident's word, and line 3 says that it is left out as the same one.
  another().onPress();
  assert.deepEqual([same()[0].checked, s.go()!.title], [true, "Mark 1 on ACGME"]);
  assert.match(s.cards()[2], /Line 2 is left out as the same case too\./);
  another().onPress();
  s.question()!.onAnswer("Yes, all");
  await s.go()!.action();
  const { log, ready, counted, filing } = now(data);
  assert.deepEqual([log.length, ready, counted.length, filing["G-PAT22"].status], [2, [], 2, "byWord"]);
});

test("S-434 review: a tick for one case does not pass to another when the names on the rows change", async (t) => {
  const data = await open(t);
  await logOf(data, [here("G-FRST2", 1, "Hernia repair", { asa: 2 }), here("G-SCND2", 1, "Hernia repair", { asa: 4, attending: "Attending C" })]);
  const s = importer(data);
  await s.read(list(line(1, "Hernia repair", 3), line(1, "Hernia repair", 2)));
  assert.match(s.cards()[1], /Similar case already in your log: .*ASA 4/);
  s.checks("Same case: leave it out")[0].onPress();
  s.checks("Another patient: add it")[0].onPress();
  assert.match(s.cards()[1], /Similar case already in your log: .*ASA 2/, "the one that differs least is free now");
  assert.equal(s.checks("Same case: leave it out")[0].checked, false);
});

test("S-516 review: each row of two sites is drawn with its site and is taken for the case there", async (t) => {
  const data = await open(t);
  await logOf(data, [here("G-FRST2", 1, "Shoulder scope", { site: "VA" })]);
  const s = importer(data);
  const main = line(1, "Shoulder scope");
  await s.read(list(main, main.replace("Main OR", "VA")));
  const [one, two] = s.cards().slice(1);
  assert.notEqual(one, two);
  assert.match(one, /^Shoulder scope.*Main OR/);
  assert.match(two, /^Skipped \(duplicate\): Shoulder scope.* VA.*Looks like a case already in your log: .* VA/);
  // Without a site in the list no guess is drawn for a row that is not added.
  await s.read("Date,Age,Procedure,Anesthesia,ASA,Attending\n2026-12-01,45,Shoulder scope,General,2,Attending B");
  assert.doesNotMatch(s.cards()[1].split("Looks like")[0], /VA|to set/);
});

test("S-516 review: a list row equal to the welcome sample is a case of its own", () => {
  const sample = { ...here("G-22222", 1, "Hernia repair"), sample: true } as AcgmeCase;
  assert.equal(readCaseList(list(line(1, "Hernia repair")), [sample], { yearInProgram: 2, site: "", attending: "" }).rows[0].skip, undefined);
});

test("S-516 review: a case that left the log after the list was read is not asked about, and the rows it stood for can still be added", async (t) => {
  const data = await open(t);
  await logOf(data, [here("G-22222", 1, "Hernia repair"), here("G-33333", 2, "Knee scope", { asa: 3 })]);
  const s = importer(data);
  await s.read(list(line(1, "Hernia repair"), line(2, "Knee scope")));
  s.checks("Same case: leave it out")[0].onPress();
  assert.equal(s.question()!.here, 2);
  await logOf(data, []);
  assert.equal(s.question(), undefined);
  assert.doesNotMatch(s.all(), /in Gas stay|Stays as it is/);
  for (const card of s.cards().slice(1)) assert.match(card, /It looked like a case that is no longer in your log\./);
  s.checks("Same case: leave it out")[0].onPress();
  s.checks("Another patient: add it")[0].onPress();
  s.question()!.onAnswer("Yes, all");
  assert.equal(s.go()!.title, "Add 2: all on ACGME");
});

test("S-516 review: a case edited after the list was read takes no word from it, and is not said to look like the row", async (t) => {
  const data = await open(t);
  await logOf(data, [here("G-22222", 1, "Hernia repair"), here("G-33333", 2, "Knee scope")]);
  const s = importer(data);
  const text = list(line(1, "Hernia repair"), line(2, "Knee scope"));
  await s.read(text);
  s.question()!.onAnswer("Yes, all");
  await data.acgmeCaseStore.update((l) => l.map((c) => (c.caseId === "G-22222" ? ({ ...c, procedure: "Lap chole", date: "2026-12-05" } as AcgmeCase) : c)));
  assert.equal(s.go()!.title, "Mark 1 on ACGME", "the case not edited still can");
  const hernia = s.cards()[1];
  assert.match(hernia, /It looked like a case that has changed since\..*Stays as it is: changed since the list was read\./);
  assert.doesNotMatch(hernia, /Lap chole/);
  await s.go()!.action();
  assert.deepEqual([now(data).ready, now(data).filing["G-33333"].status], [["G-22222"], "byWord"]);
  // Read again, the row is a case of its own.
  await s.read(text);
  assert.equal(s.checks("Another patient: add it").length, 1);
});

test("S-516 review: two rows said to be one case say so, and a screen with nothing to tap says why", async (t) => {
  const data = await open(t);
  await logOf(data, [here("G-22222", 1, "Hernia repair", { asa: 3 })]);
  const s = importer(data);
  await s.read(list(line(1, "Hernia repair", 1), line(1, "Hernia repair", 2)));
  s.checks("Same case: leave it out").forEach((c) => c.onPress());
  assert.match(s.cards()[1], /Line 3 is left out as the same case too\./);
  assert.match(s.cards()[2], /Line 2 is left out as the same case too\./);
  assert.match(s.all(), /Answer the question above to mark them\./);
  s.question()!.onAnswer("No");
  assert.equal(s.go(), undefined);
  assert.match(s.all(), /Nothing to add or to mark\./);
});

test("S-518 review: the question counts every row that stays to finish after Yes, as the note after the tap does", async (t) => {
  const data = await open(t);
  const s = importer(data);
  await s.read("Date\tProcedure\tHospital\tStaff\n12/1/2026\tTKA\t\t\n12/1/2026\tTKA\t\t\n12/30/2026\tTKA\tMain\tDr Test");
  assert.match(s.asked(), /2 to add stay under To finish and add 0 until you confirm them, even if you answer Yes: a detail Gas did not find in the list, or a date after today\./);
  s.question()!.onAnswer("Yes, all");
  await s.go()!.action();
  assert.match(s.note(), /^2 added, on ACGME by your word\. All are under To finish\./);
  assert.equal(now(data).finish, 2);
  // No row has a note: only the missing details are said.
  await s.read("Date,Age,Procedure,Anesthesia,ASA\n2026-12-03,45,Knee scope,General,2");
  assert.match(s.asked(), /1 to add stays under To finish and adds 0 until you confirm it, even if you answer Yes: a detail Gas did not find in the list\./);
});

test("S-516 review: a calendar's name that two logged people could have is offered as neither", async (t) => {
  const data = await open(t);
  const { parseFeed } = await import("../content/schedule");
  const { withBothWords } = await import("../content/acgme/spelling");
  const offers = async (pairs: object[], attendings: string[], title: string) => {
    await data.acgmeSpellingStore.update(() => pairs as never);
    const cases = attendings.map((attending, i) => here(`G-2222${i + 2}`, 1, "Hernia repair", { attending }));
    const ics = ["BEGIN:VCALENDAR", "BEGIN:VEVENT", "UID:1", "DTSTART;VALUE=DATE:20261201", "DTEND;VALUE=DATE:20261202", `SUMMARY:${title}`, "END:VEVENT", "END:VCALENDAR", ""].join("\r\n");
    const { shifts } = parseFeed(ics, { source: "Synthetic", today: DAY, attendings: withBothWords(pairs as never, "attending", data.loggedAttendings(cases)) });
    await data.scheduleStore.update((x) => ({ ...x, shifts }));
    return data.calendarAttendings(cases, "2026-12-01");
  };
  const [jones, mike] = ["Jones", "Mike Jones"].map((gas) => ({ field: "attending", gas, acgme: "Jones, Michael" }));
  assert.deepEqual(await offers([jones], ["Jones, Michael", "Jones, Sarah"], "OR Dr Jones"), []);
  assert.deepEqual(await offers([jones], ["Jones, Michael"], "OR Dr Jones"), ["Jones, Michael"]);
  assert.deepEqual(await offers([jones], ["Jones", "Jones, Sarah"], "OR Dr Jones"), ["Jones"], "logged as the calendar has it: as without a pair");
  assert.deepEqual(await offers([jones], ["Jones, Michael", "Jones, Sarah"], "OR Dr Sarah Jones"), ["Jones, Sarah"]);
  assert.deepEqual(await offers([mike], ["Jones, Michael", "Jones, Sarah"], "OR Mike Jones"), ["Jones, Michael"]);
  // The other way: the calendar has ACGME's word, the log only Gas's.
  assert.deepEqual(await offers([mike], ["Mike Jones"], "OR Michael Jones"), ["Jones, Michael"]);
  assert.deepEqual(await offers([{ ...mike, acgme: "Jones" }], ["Mike Jones", "Sarah Jones"], "OR Dr Jones"), []);
  assert.deepEqual(await offers([], ["Mike Jones"], "OR Michael Jones"), [], "no pair, no guess");
});

/** Patients of the generated phones: some alike in every column, two in all but the site, some on one day with another ASA class, some doubtful. */
type Patient = { n: number; date: string; what: string; asa: number; who: string; site: string; unsure: boolean };
const patients: Patient[] = [
  ["2026-12-01", "Shoulder scope", 2, "Mike Jones"], ["2026-12-01", "Shoulder scope", 2, "Mike Jones"], ["2026-12-01", "Shoulder scope", 3, "Mike Jones"],
  ["2026-12-02", "Hernia repair", 2, "Ana Garcia"], ["2026-12-02", "Lap chole", 2, "Mike Jones"], ["2026-12-03", "Lap chole", 1, "Ana Garcia"],
  ["2026-12-04", "TKA", 3, "Mike Jones"], ["2026-12-28", "TKA", 3, "Mike Jones"], ["2026-12-05", "Mastectomy", 2, "Ana Garcia"], ["2026-12-05", "Mastectomy", 4, "Ana Garcia"],
  ["2026-12-06", "Thyroidectomy", 2, "Mike Jones", "VA"], ["2026-12-06", "Thyroidectomy", 2, "Mike Jones"],
].sort((a, b) => String(a[0]).localeCompare(String(b[0]))).map(([date, what, asa, who, site = "Main OR"], n) => ({ n, date, what, asa, who, site, unsure: date === "2026-12-05" && asa === 2 }) as Patient);
const PAIR = { field: "attending", gas: "Mike Jones", acgme: "Jones, Michael" } as const;

test("S-516, generated phones: no case is in Gas twice unless added after the notice, Progress is never above the true count, and a word takes a case out of Ready to file", async (t) => {
  const seen: Record<string, number> = {};
  const saw = (what: string) => (seen[what] = (seen[what] ?? 0) + 1);
  // S-567, S-569: on phones 41 to 240 the resident also corrects a detail of a case once, and has lists with no procedure column.
  for (let phone = 1; phone <= 240; phone++) {
    const corrects = phone > 40;
    const right = new Set<string>();
    let seed = phone * 7919;
    const n = (max: number) => (seed = (seed * 48271) % 2147483647) % max;
    let data = await open(t);
    /** Which patient each case is; the cases the resident added after a notice; what each phone's word was given to. */
    const who = new Map<string, Patient>();
    const twice = new Set<string>();
    let said = new Set<string>();
    const settled = new Set<string>();
    let backup = "";
    const done: string[] = [];
    const about = (data: Data) => {
      const files: Record<string, string> = {};
      const picked = { text: "" };
      const s = screen("app/(tabs)/today/about.tsx", data, {
        "services/export": { exportText: async (_: string, text: string) => ((files.gas = text), true) },
        "services/pickText": { pickTextFile: async () => ({ name: "gas-backup.json", text: picked.text }) },
        "expo-router": { useLocalSearchParams: () => ({}), useRouter: () => ({}) },
        "features/useSaveBeforeLock": { useSaveBeforeLock: () => {} },
        "features/useAccount": { useAccount: () => ({}) },
        "features/QuickLog": { localDate: () => DAY },
        "services/useServiceDay": { useLocalDay: () => DAY },
      });
      return {
        backUp: async () => (await press(s.draw(), "Back up Gas"), files.gas),
        restore: async (text: string) => {
          picked.text = text;
          await press(s.draw(), "Choose a backup file");
        },
      };
    };
    const importList = async () => {
      const chosen = patients.filter(() => n(3) > 0);
      if (!chosen.length) return;
      const own = n(4) === 0;
      const unnamed = !own && corrects && n(4) === 0;
      const label = (p: Patient) => `G-P${phone % 9}${"ABCDEFGHJKLM"[p.n]}22`;
      const text = own
        ? acgmeCasesCsv(chosen.map((p) => row(label(p), p.date, { procedure: p.what, asa: p.asa, attending: p.who, site: p.site, ...(p.unsure ? { reconcile: [`${UNSURE}ASA class`] } : {}) } as never)), n(2) > 0)
        : unnamed
          ? ["Date,Age,Anesthesia,ASA,Site,Attending", ...chosen.map((p) => `${p.date},45,General,${p.asa},${p.site},${p.who}`)].join("\n")
          : ["Date,Age,Procedure,Anesthesia,ASA,Site,Attending", ...chosen.map((p) => `${p.date},45,${p.what},General,${p.asa},${p.site},${p.who}`)].join("\n");
      const s = importer(data);
      await s.read(text);
      const at = (spoken: string) => chosen[Number(/Line (\d+)/.exec(spoken)![1]) - 2];
      const lineOf = (spoken: string) => Number(/Line (\d+)/.exec(spoken)![1]);
      // The resident knows the patients. Two alike in every column stand for each other.
      const like = (p: Patient) => patients.filter((x) => x.date === p.date && x.what === p.what && x.asa === p.asa && x.who === p.who && x.site === p.site);
      /** The resident answers every row of the list on the screen, against the log as it is. */
      const answerList = () => {
        const before = now(data);
        const inLog = new Set(before.log.map((c) => who.get(c.caseId)!.n));
        const missing = new Map(chosen.map((p) => [like(p)[0].n, like(p).filter((x) => chosen.includes(x) && !inLog.has(x.n))]));
        const adds = new Map<number, Patient>();
        const free = (p: Patient) => missing.get(like(p)[0].n)!.shift();
        const same = s.checks("Same case: leave it out").map((c) => c.spoken as string);
        const maybe = s.checks("Another patient: add it").map((c) => c.spoken as string);
        const flagged = new Set([...same, ...maybe].map(lineOf));
        const by = new Set(own ? chosen.flatMap((p, i) => (before.log.some((c) => c.caseId === label(p)) ? [i + 2] : [])) : []);
        // A row with no notice at all is added: it must be a patient who is not in the log.
        chosen.forEach((p, i) => {
          if (flagged.has(i + 2) || by.has(i + 2)) return;
          const x = free(p);
          assert.ok(x, `phone ${phone}: ${p.what} ${p.date} would be added twice with no notice\n${done.join("\n")}\n${text}`);
          adds.set(i + 2, x);
        });
        // An answer given before Add asked again may still stand: the box is tapped only when it says something else.
        const set = (label: string, spoken: string, on: boolean) => {
          const box = s.checks(label).find((c) => c.spoken === spoken);
          if (box && box.checked !== on) box.onPress();
        };
        // First, for a tap here can name another case on a row, and its tick goes then.
        for (const spoken of maybe) {
          const x = free(at(spoken));
          set("Another patient: add it", spoken, !!x);
          if (!x) continue;
          adds.set(lineOf(spoken), x);
          saw("another patient");
        }
        const extra = new Set<number>();
        for (const spoken of same) {
          const x = free(at(spoken));
          const out = !x && n(5) > 0;
          set("Same case: leave it out", spoken, out);
          if (x) adds.set(lineOf(spoken), x);
          else if (out) saw("left out");
          else {
            extra.add(lineOf(spoken));
            adds.set(lineOf(spoken), at(spoken));
            saw("added after the notice");
          }
        }
        if (!s.question()) return undefined;
        const answer = ["Yes, all", "No", "Some"][n(3)];
        const one = s.question()!.n === 1 && answer === "Some" ? "Yes, all" : answer;
        s.question()!.onAnswer(one);
        const off = new Set<number>();
        if (one === "Some")
          for (const c of s.checks("On ACGME")) {
            if (n(2)) c.onPress();
            else off.add(lineOf(c.spoken));
          }
        done.push(`${own ? "own list" : unnamed ? "list with no procedure" : "list"}, ${one}: ${s.go()?.title}`);
        return { adds, extra, off };
      };
      let answered = answerList();
      // S-574: a patient of the list who is not in the log yet is logged by hand while the list is open.
      const here = new Set(now(data).log.map((c) => who.get(c.caseId)!.n));
      const byHand = corrects && n(3) === 0 ? chosen.find((p) => !here.has(p.n)) : undefined;
      if (byHand && answered) {
        const id = `G-H${"ABCDEFGHJKLM"[byHand.n]}${"23456789"[done.length % 8]}${"ABCDEFGH"[phone % 8]}2`;
        if (now(data).log.some((c) => c.caseId === id)) return;
        // As the resident gives it: the ASA class can be another one than the list's.
        const asa = n(3) ? byHand.asa : 1 + (byHand.asa % 4);
        await addRows(data.caseRecords, [row(id, byHand.date, { procedure: byHand.what, asa, attending: byHand.who, site: byHand.site } as never)]);
        who.set(id, byHand);
        settled.add(id);
        done.push(`${byHand.what} ${byHand.date} logged by hand`);
        saw("logged while the list was open");
      }
      let before = now(data);
      if (!s.go()) return;
      await s.go()!.action();
      if (/^Not added yet/.test(s.note())) {
        assert.deepEqual(now(data), before, `phone ${phone}: nothing is written before the new answers`);
        saw("asked again");
        answered = answerList();
        before = now(data);
        if (!s.go()) return;
        await s.go()!.action();
      }
      const { adds, extra, off } = answered!;
      const after = now(data);
      const fresh = after.log.filter((c) => !before.log.some((b) => b.caseId === c.caseId));
      const lines = [...adds.keys()].sort((a, b) => a - b);
      assert.equal(fresh.length, lines.length, `phone ${phone}: ${done.at(-1)}`);
      fresh.forEach((c, i) => {
        who.set(c.caseId, adds.get(lines[i])!);
        assert.equal(c.procedure ?? who.get(c.caseId)!.what, who.get(c.caseId)!.what);
        if (extra.has(lines[i])) twice.add(c.caseId);
      });
      for (const c of after.log) {
        if (after.filing[c.caseId]?.status !== "byWord" || before.filing[c.caseId]?.status === "byWord") continue;
        said.add(c.caseId);
        if (!before.log.some((b) => b.caseId === c.caseId)) continue;
        saw("marked");
        assert.ok(before.ready.includes(c.caseId), "only one in Ready to file");
        // The word goes on a patient of the list, and only when every row that is one like it here was switched on.
        const p = who.get(c.caseId)!;
        const why = `phone ${phone}: ${p.what} ${p.site} was marked\n${done.join("\n")}\n${text}\n${JSON.stringify(before.log.filter((x) => x.date === p.date))}`;
        // A row with the case's own Gas ID is that case, whichever of two alike it is: only its own switch counts.
        const byId = own ? chosen.findIndex((x) => label(x) === c.caseId) : -1;
        if (byId < 0) {
          assert.ok(chosen.includes(p), why);
          assert.ok(!chosen.some((x, i) => like(p).includes(x) && !adds.has(i + 2) && off.has(i + 2)), why);
          assert.ok(![...adds].some(([l, x]) => x === p && off.has(l)), `added again and left off, ${why}`);
        } else assert.ok(!off.has(byId + 2), `the resident left its own row off, ${why}`);
      }
    };
    for (let step = 0; step < (corrects ? 7 : 9); step++) {
      const { log } = now(data);
      const what = step ? n(corrects ? 9 : 7) : 0;
      if (what <= 1) await importList();
      else if (what > 6) {
        for (const c of log.filter((x) => !right.has(x.caseId) && n(3) === 0)) {
          if (c.kind !== "procedure") continue;
          const to = [{ asa: 1 + (c.asa % 4) }, { asa: 1 + (c.asa % 4) }, { ageBand: "≥65 years" }, { anesthesia: ["MAC / sedation"] }, { category: "Vaginal delivery" }][n(5)];
          await confirmLogged(data.caseRecords, c, { ...c, ...to, reconcile: undefined } as AcgmeCase);
          right.add(c.caseId);
          settled.add(c.caseId);
          saw(Object.keys(to)[0]);
        }
        done.push("correct");
      }
      else if (what === 2 || what === 3) {
        for (const c of log.filter((x) => x.reconcile?.length && n(3))) {
          await confirmLogged(data.caseRecords, c, { ...c, reconcile: undefined } as AcgmeCase);
          settled.add(c.caseId);
        }
        done.push("confirm");
      } else if (what === 4) {
        for (const c of log.filter((x) => x.attending === PAIR.gas))
          if ((await takeSpelling(data.caseRecords, data.acgmeSpellingStore, c, { field: "attending", value: PAIR.acgme, pair: PAIR }, data.maybeSent, NOW)) === "remembered") saw("spelled");
        done.push("spelling");
      } else if (what === 5) {
        await data.acgmeSpellingStore.update(() => []);
        done.push("forget");
        saw("forgotten");
      } else if (!backup || n(2)) {
        if (log.length) backup = await about(data).backUp();
        done.push("back up");
      } else {
        if (n(2)) {
          data = await open(t);
          said = new Set();
          done.push("new phone");
        }
        await about(data).restore(backup);
        done.push("restore");
        saw("restored");
      }
      // Whatever happened, on every phone:
      const is = now(data);
      const why = `phone ${phone}: ${done.join(" | ")}`;
      const real = is.log.filter((c) => !twice.has(c.caseId)).map((c) => who.get(c.caseId)!.n);
      assert.equal(new Set(real).size, real.length, `a case is here twice, ${why}`);
      const doubtful = (c: AcgmeCase) => (who.get(c.caseId)!.date > DAY || (!!c.reconcile?.some((x) => x.startsWith(UNSURE)))) && !settled.has(c.caseId);
      assert.ok(is.counted.length <= is.log.filter((c) => !doubtful(c)).length, `Progress is too high, ${why}`);
      assert.deepEqual(is.counted.filter((id) => is.log.some((c) => c.caseId === id && c.reconcile?.some((x) => x === LATER || x.startsWith(UNSURE)))), [], why);
      for (const id of said) assert.ok(!is.ready.includes(id), `${id} is offered again, ${why}`);
      for (const s of Object.values(is.filing)) assert.ok(s.status === "byWord" || s.status === "held" || s.status === "ready" || s.status === "draft", `${s.status}: nothing is ever filed from a list, ${why}`);
    }
  }
  for (const what of ["marked", "left out", "added after the notice", "another patient", "logged while the list was open", "asked again", "spelled", "forgotten", "restored", "asa", "ageBand", "anesthesia", "category"]) assert.ok(seen[what] >= 5, `${what}: ${seen[what]}`);
});

test("S-654: a mark already saved for a repeated case is still named after the addition fails and the answer changes", async (t) => {
  const data = await open(t);
  await logOf(data, [here("G-22222", 1, "Hernia repair")]);
  const s = importer(data);
  await s.read(list(line(1, "Hernia repair"), line(3, "Knee scope")));
  s.question()!.onAnswer("Yes, all");
  const save = AsyncStorage.multiSet;
  let writes = 0;
  const refused = t.mock.method(AsyncStorage, "multiSet", async (pairs: [string, string][]) => {
    if (writes++ === 1) throw new Error("full");
    return save(pairs);
  });
  await assert.rejects(() => s.go()!.action(), /did not save/);
  refused.mock.restore();
  assert.equal(now(data).filing["G-22222"].status, "byWord");
  s.question()!.onAnswer("No");
  await s.go()!.action();
  assert.equal(now(data).log.length, 2);
  assert.match(s.note(), /Line 2 remains marked on ACGME by your word\./);
  await data.filingStore.update(() => ({}));
  assert.doesNotMatch(s.note(), /remains marked/);
});

test("S-654: a refusal between two marks names only the saved one on retry", async (t) => {
  const data = await open(t);
  await logOf(data, [here("G-22222", 1, "Hernia repair"), here("G-33333", 2, "Lap chole")]);
  const s = importer(data);
  await s.read(list(line(1, "Hernia repair"), line(2, "Lap chole"), line(3, "Knee scope")));
  s.question()!.onAnswer("Yes, all");
  const save = AsyncStorage.setItem;
  let writes = 0;
  const refused = t.mock.method(AsyncStorage, "setItem", async (key: string, value: string) => {
    if (writes++ === 1) throw new Error("full");
    return save(key, value);
  });
  await assert.rejects(() => s.go()!.action(), /did not save|saved/);
  refused.mock.restore();
  assert.deepEqual(now(data).ready, ["G-33333"]);
  s.question()!.onAnswer("No");
  await s.go()!.action();
  assert.equal(now(data).log.length, 3);
  assert.match(s.note(), /Line 2 remains marked on ACGME by your word\./);
  assert.doesNotMatch(s.note(), /Line 3|Lines 2/);
});
