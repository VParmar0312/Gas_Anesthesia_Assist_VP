/**
 * S-239: with a residency start set, a case's year in program is the year its own date falls in, on every entry path and
 * after a date change, unless the resident chose the year. Synthetic cases only. The tests marked (guard) hold on the
 * code before this row too; every other test fails on it.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import * as grad from "../content/acgme/graduation";
import type { AcgmeCase } from "../content/acgme/caseModel";
import type { Residency } from "../content/acgme/pace";
import { planFromLines } from "../content/acgme/board";
import { readCaseList } from "../content/acgme/caseImport";
import { acgmeCasesCsv, acgmeCasesJson } from "../content/acgme/exportCases";
import { fromCaseRecord } from "../content/acgme/migrate";
import { parsePlanText } from "../content/acgme/parsePlan";
import { plannedForLog, plannedFromPlan } from "../content/acgme/planToCase";
import {
  defaultsFrom, draftFromCase, draftFromTemplate, isAcgmeCases, quickRepeat, starterTemplates, templateFromCase,
} from "../content/acgme/quickLog";
import { caseFromInboxItem, type InboxItem } from "../content/acgme/siriInbox";
import type { CaseRecord } from "../content/cases";
import { startFromText, type GasCase } from "../content/caseWorkspace";
import { confirmRows } from "../content/logFlow";
import { changeLogAnswer, savedFields, type ReopenField } from "../content/logQuestions";
import { tallyRepeat } from "../features/log/tally";
import { logSheetRows } from "../features/log/wrapUpValues";
import { deleteLogged, restoreLogged } from "../services/logTrash";
import { addPages, addRows, confirmLogged, editCaseFields, finishLogged, fixLoggedYears, saveToLog } from "../services/workspaceLog";
import { launch, later, NOW, oldPhone, page, row, type Launch } from "./helpers/cases";
import { fileText } from "./helpers/source";

const three: Residency = { start: "2025-07-01", years: 3 };
const JUNE = "2026-06-30";
const JULY = "2026-07-01";
const LABEL = "G-7K3Q9";
type Year = AcgmeCase["yearInProgram"];
/** Each day with its year, and the last logged case on the other side of 1 July. */
const sides = [
  { day: JUNE, year: 1 as Year, last: row(LABEL, JULY, { yearInProgram: 2 }) },
  { day: JULY, year: 2 as Year, last: row(LABEL, JUNE, { yearInProgram: 1 }) },
];
const flat = (f: string) => fileText(f).replace(/\s+/g, " ");
const oldRecord = (month: string, date?: string) =>
  ({
    id: "r1", month, ageMonths: 540, asa: 2, emergency: false, procedure: "x", techniques: ["general"], credits: [], note: "",
    ...(date ? { v1: { date, procedures: [] } } : {}),
  }) as unknown as CaseRecord;
const siri = (day: string) =>
  ({
    id: "1", capturedAt: "", capturedOn: day, clean: "x", removed: "", evidence: {}, missing: [],
    fields: { anesthesia: ["General"], ageBand: "12 to <65 years", asa: 2 },
  }) as unknown as InboxItem;

/** The year each entry path gives a case on `day`, called with what its screen passes; `today` is the phone's day. */
function paths(last: AcgmeCase, day: string, today: string, r?: Residency): Record<string, Year> {
  const on = (d: string) => defaultsFrom([last], d, "", "", "", r);
  const dated = <T extends AcgmeCase | undefined>(c: T) => (grad.yearByDate ? grad.yearByDate(c, r) : c);
  const parsed = parsePlanText("Lap chole, ASA 2, general anesthesia, 45M");
  const pasted = plannedFromPlan(parsed, { ageBand: "12 to <65 years" }, on(day), day, new Set());
  const spoken = caseFromInboxItem(siri(day), on(day), {}, new Set());
  if ("problems" in pasted || "problems" in spoken) throw Error(`incomplete fixture: ${JSON.stringify([pasted, spoken])}`);
  const few = startFromText("TKA spinal", day, on(today), [], "x", NOW, () => undefined, () => "", () => [])!;
  return {
    template: draftFromTemplate(starterTemplates[0], on(day)).yearInProgram,
    "own template": draftFromTemplate(templateFromCase(last), on(day)).yearInProgram,
    repeat: dated(draftFromCase(last, day)).yearInProgram,
    "hold Repeat last": dated(quickRepeat([last], day))!.yearInProgram,
    "repeat x 2": tallyRepeat([last], 2, day)!.map(dated)[1].yearInProgram,
    board: planFromLines([{ label: "TKA", anesthesia: ["General"], findings: [] }], day, on(day))[0].draft.yearInProgram,
    // Capture and its board use today's defaults; `keep` dates every case.
    "capture, board": dated(planFromLines([{ label: "TKA", anesthesia: ["General"], findings: [] }], day, on(today))[0].draft).yearInProgram,
    "capture, note": dated(plannedForLog(parsed, {}, on(today), day, new Set()).draft).yearInProgram,
    "capture, few words": dated(few.case.draft).yearInProgram,
    "paste a plan": pasted.planned.draft.yearInProgram,
    "just log it": plannedForLog(parsed, {}, on(day), day, new Set()).draft.yearInProgram,
    siri: spoken.case.yearInProgram,
    import: readCaseList(`Date,Procedure\n${day},Lap chole`, [last], on(today), undefined, [], r).rows[0].draft.yearInProgram,
    "older log": dated(fromCaseRecord(oldRecord(day.slice(0, 7), day))).yearInProgram,
    "older log, month only": dated(fromCaseRecord(oldRecord(day.slice(0, 7)))).yearInProgram,
  };
}

test("S-239: 30 June and 1 July cases take the year of their own date on every entry path", () => {
  for (const { day, year, last } of sides)
    for (const [path, got] of Object.entries(paths(last, day, last.date, three))) assert.equal(got, year, `${path}, ${day}`);
});

test("S-239 (guard): with no start date, or a date before it, every path gives the year it gave before", () => {
  const late: Residency = { start: "2026-09-01", years: 3 };
  for (const { day, last } of sides)
    for (const r of [undefined, late])
      for (const [path, got] of Object.entries(paths(last, day, last.date, r)))
        assert.equal(got, path.startsWith("older log") ? 1 : last.yearInProgram, `${path}, ${day}, ${r?.start}`);
});

test("S-239: a four-year programme counts to year 4, and a half-typed date has no year", () => {
  const four: Residency = { start: "2025-07-01", years: 4 };
  assert.equal(grad.yearByDate(row(LABEL, "2029-06-30"), four).yearInProgram, 4);
  assert.equal(grad.yearByDate(row(LABEL, "2029-06-30"), three).yearInProgram, 3);
  for (const date of ["2026-07-0", "2026-02-30", "", "2025-06-30"]) assert.equal(grad.yearOn(three, date), undefined, date);
  const right = row(LABEL, JULY);
  assert.equal(grad.yearByDate(right, three), right, "the same object when nothing changes");
  assert.equal(grad.yearByDate(undefined, three), undefined);
});

test("S-239: the screens pass the residency to each path", () => {
  const state = flat("features/log/quickLogState.ts") + flat("features/log/useQuickLogArrival.ts") + flat("features/log/useTemplateOrder.ts");
  assert.equal(state.match(/yearByDate\(draftFromCase\((source|last|usual), (date|localDate\(\))\), homeResidency\(\)\)/g)?.length, 4);
  assert.equal(state.match(/draftFromCase\(/g)?.length, 4, "no copy is left out");
  assert.match(state, /tallyRepeat\(given, tally, localDate\(\)\)\?\.map\(\(c\) => yearByDate\(c, homeResidency\(\)\)\)/);
  assert.match(state, /editDraft\(d, patch, homeResidency\(\), editing \? asLogged\(editing\) : d\)/);
  assert.match(flat("app/(tabs)/today/index.tsx"), /yearByDate\(quickRepeat\(given, localDate\(\)\), homeResidency\(\)\)/);
  assert.match(
    flat("features/capture/CaptureSheet.tsx"),
    /const items = \[first, \.\.\.rest\]\.map\(\(c\) => \(\{ \.\.\.c, draft: yearByDate\(c\.draft, homeResidency\(\)\) \}\)\);/,
  );
  for (const f of ["features/log/OlderLog.tsx", "app/(tabs)/log/new-case.tsx"])
    assert.match(flat(f), /\.map\(\(r\) => fromCaseRecord\(r\)\)\s?\.map\(\(c\) => yearByDate\(c, homeResidency\(\)\)\)/, f);
  const paste = flat("app/paste-plan.tsx");
  assert.match(paste, /const day = logNow \? logDay\(today, date\) : date; [^;]*const ctx = defaultsFrom\(cases, day, /);
  assert.match(paste, /answers, defaultsFrom\(cases, date, /);
  assert.match(flat("features/SiriInbox.tsx"), /defaultsFrom\(cases, item\.capturedOn, /);
  assert.match(flat("features/CaseImport.tsx"), /trash\.map\(\(t\) => t\.case\.caseId\), homeResidency\(\), pairs, order\)/);
  const flow = flat("features/LogFlow.tsx");
  assert.match(flow, /changeLogAnswer\(x, field, values, at, homeResidency\(\)\)/);
  assert.match(flow, /logSheetRows\(c, homeResidency\(\), wordsOpen\)/);
  assert.match(flat("features/log/QuickLogSheet.tsx"), /const yearSays = yearFault\(draft, homeResidency\(\)\);.*year \$\{draft\.yearInProgram\}`\}<\/Txt> \{yearSays \? <StatusRow title=\{yearSays\} \/> : null\} <Txt bold>/);
});

test("S-239: an imported row with a year of its own keeps it; Gas's own CSV with a blank one takes its date's", () => {
  const usual = { yearInProgram: 1 as Year, site: "Main OR", attending: "" };
  const read = (text: string) => readCaseList(text, [], usual, undefined, [], three).rows.map((r) => r.draft.yearInProgram);
  assert.deepEqual(read(`Date,Procedure,Year\n${JULY},Lap chole,3\n${JULY},Lap chole,`), [3, 2]);
  const csv = acgmeCasesCsv([row(LABEL, JULY, { yearInProgram: 3 })]);
  assert.deepEqual(read(csv), [3]);
  assert.deepEqual(read(csv.replace(`"${JULY}","3"`, `"${JULY}",""`)), [2]);
});

// ---- A changed date, on the page and its log row ----

const change = (s: Launch, id: string, field: ReopenField, value: string, r: Residency | undefined = three) =>
  editCaseFields(s.cases, id, (c) => changeLogAnswer(c, field, [value], NOW, r), (b, a) => savedFields(field, b, a));
const logged = (draft: AcgmeCase): GasCase => ({ ...page("c1", LABEL), draft });
const phone = async (draft: AcgmeCase) => launch(await oldPhone({ pages: [logged(draft)], log: [draft], trash: [], filing: {} }));
const both = (s: Launch) => [s.lists().pages[0].draft, s.lists().log[0]].map((c) => [c.date, c.yearInProgram]);

test("S-239: a date changed on the log sheet brings its year, on the page and the row, both ways", async () => {
  const s = await phone(row(LABEL, JUNE, { yearInProgram: 1 }));
  await change(s, "c1", "date", JULY);
  assert.deepEqual(both(s), [[JULY, 2], [JULY, 2]]);
  await change(s, "c1", "date", JUNE);
  assert.deepEqual(both(s), [[JUNE, 1], [JUNE, 1]]);
  assert.equal("yearByHand" in s.lists().log[0], false, "a year from the date is not marked as chosen");
});

test("S-239: savedFields names the year only when the date changed it", () => {
  const c = logged(row(LABEL, JUNE, { yearInProgram: 1 }));
  const to = (date: string) => savedFields("date", c, changeLogAnswer(c, "date", [date], NOW, three));
  assert.deepEqual(to(JULY), ["date", "yearInProgram"]);
  assert.deepEqual(to("2026-06-29"), ["date"]);
});

/** The confirm sheet: the date of the case it opened is deleted and typed, one key at a time (quickLogState.ts `set`). */
const type = (from: AcgmeCase, to: string) => {
  let d = from;
  for (let n = from.date.length - 1; n >= 0; n--) d = grad.editDraft(d, { date: from.date.slice(0, n) }, three, from);
  for (let n = 1; n <= to.length; n++) d = grad.editDraft(d, { date: to.slice(0, n) }, three, from);
  return d;
};

test("S-239: a date changed on the confirm sheet, typed one key at a time, brings its year, both ways", () => {
  const june = row(LABEL, JUNE, { yearInProgram: 1 });
  assert.deepEqual(type(june, JULY), row(LABEL, JULY, { yearInProgram: 2 }));
  assert.deepEqual(type(type(june, JULY), JUNE), june);
  // A year chosen, or one that already differed, stays through the dates that are not valid yet.
  const chosen = grad.editDraft(june, { yearInProgram: 3 }, three);
  assert.equal(type(chosen, JULY).yearInProgram, 3);
  assert.equal(type(row(LABEL, JULY, { yearInProgram: 3 }), JUNE).yearInProgram, 3);
});

test("S-239: the confirm sheet's Save of a changed date reaches the row and the page", async () => {
  const s = await phone(row(LABEL, JUNE, { yearInProgram: 1 }));
  const [stored] = s.lists().log;
  await confirmLogged(s.cases, stored, grad.editDraft(stored, { date: JULY }, three));
  assert.deepEqual(both(s), [[JULY, 2], [JULY, 2]]);
});

test("S-239 (guard): with no start date a changed date leaves the year, and an unchanged answer writes nothing", () => {
  const c = logged(row(LABEL, JUNE, { yearInProgram: 1 }));
  assert.deepEqual(changeLogAnswer(c, "date", [JULY], NOW).draft, { ...c.draft, date: JULY });
  const wrong = logged(row(LABEL, JULY, { yearInProgram: 1 }));
  assert.equal(changeLogAnswer(wrong, "date", [JULY], NOW, three), wrong);
  assert.equal(changeLogAnswer(c, "yearInProgram", ["1"], NOW, three), c);
});

// ---- A year that was wrong before the date changed ----

test("S-239: a wrong year nobody chose is still listed after a date change on either sheet, and Fix my year corrects it", async () => {
  const wrong = row(LABEL, JULY, { yearInProgram: 1 });
  const sheets: Record<string, (s: Launch, to: string) => Promise<void>> = {
    "log sheet": (s, to) => change(s, "c1", "date", to),
    "confirm sheet": (s, to) => confirmLogged(s.cases, s.lists().log[0], type(s.lists().log[0], to)),
  };
  for (const [sheet, edit] of Object.entries(sheets)) {
    const s = await phone(wrong);
    await edit(s, "2026-07-02");
    assert.deepEqual(both(s), [["2026-07-02", 1], ["2026-07-02", 1]], `${sheet}: held, for it may have been chosen`);
    for (const c of [s.lists().pages[0].draft, s.lists().log[0]]) assert.equal("yearByHand" in c, false, `${sheet}: not marked`);
    assert.equal(grad.yearMismatches(s.lists().log, three).length, 1, `${sheet}: still listed`);
    await fixLoggedYears(s.cases, three, NOW);
    assert.deepEqual(both(s), [["2026-07-02", 2], ["2026-07-02", 2]], `${sheet}: Fix my year`);
  }
});

test("S-239: an older log's case given its real day on the confirm sheet is still listed, and Fix my year corrects it", async () => {
  // As the build before S-239 stored it: the month's first day and year 1, both to check.
  const old = fromCaseRecord(oldRecord("2026-08"));
  assert.ok(old.reconcile?.includes("Year in program"));
  const s = await launch(await oldPhone({ pages: [], log: [old], trash: [], filing: {} }));
  await confirmLogged(s.cases, s.lists().log[0], type(s.lists().log[0], "2026-08-14"));
  const [saved] = s.lists().log;
  assert.deepEqual([saved.date, saved.yearInProgram, saved.yearByHand, saved.reconcile], ["2026-08-14", 1, undefined, undefined]);
  assert.equal(grad.yearMismatches([saved], three).length, 1);
  await fixLoggedYears(s.cases, three, NOW);
  assert.equal(s.lists().log[0].yearInProgram, 2);
});

test("S-239: the same date deleted and typed again changes nothing", () => {
  for (const c of [row(LABEL, JULY, { yearInProgram: 1 }), row(LABEL, JULY)]) assert.deepEqual(type(c, JULY), c);
});

// ---- A year chosen by hand ----

test("S-239: a year set by hand holds through a date change, delete and log again, Restore and Fix my year", async () => {
  const s = await phone(row(LABEL, JUNE, { yearInProgram: 1 }));
  await change(s, "c1", "yearInProgram", "3");
  await change(s, "c1", "date", JULY);
  assert.deepEqual(both(s), [[JULY, 3], [JULY, 3]]);
  const remove = () => deleteLogged(s.cases, s.lists().log[0], later(0));
  await remove();
  await saveToLog(s.cases, ["c1"], later(0), "ready");
  assert.deepEqual(both(s), [[JULY, 3], [JULY, 3]], "deleted and logged again");
  await remove();
  await restoreLogged(s.cases, s.lists().trash[0], later(0));
  assert.deepEqual(both(s), [[JULY, 3], [JULY, 3]], "deleted and restored");
  assert.deepEqual(grad.yearMismatches(s.lists().log, three), [], "the Log tab's notice does not list it");
  await fixLoggedYears(s.cases, three, NOW);
  await change(s, "c1", "date", JUNE);
  assert.deepEqual(both(s), [[JUNE, 3], [JUNE, 3]], "and it still holds");
});

test("S-239: choosing the year the case already shows, against its dates, is a choice too", async () => {
  const s = await phone(row(LABEL, JULY, { yearInProgram: 1 }));
  assert.equal(grad.yearMismatches(s.lists().log, three).length, 1);
  await change(s, "c1", "yearInProgram", "1");
  await fixLoggedYears(s.cases, three, NOW);
  assert.deepEqual(both(s), [[JULY, 1], [JULY, 1]]);
});

test("S-239: Fix my year corrects the row and the page, and marks neither as chosen", async () => {
  const s = await phone(row(LABEL, JULY, { yearInProgram: 1 }));
  await fixLoggedYears(s.cases, three, NOW);
  await change(s, "c1", "date", JUNE);
  assert.deepEqual(both(s), [[JUNE, 1], [JUNE, 1]], "so a later date change still brings its year");
});

test("S-239: a template and a repeat of a case with a chosen year take the date's year", () => {
  const chosen = grad.editDraft(row(LABEL, JUNE, { yearInProgram: 1 }), { yearInProgram: 3 }, three);
  assert.deepEqual(new Set(Object.values(paths(chosen, JULY, JUNE, three))), new Set([2]));
  for (const c of [draftFromCase(chosen, JULY), templateFromCase(chosen).body]) assert.equal("yearByHand" in c, false);
});

test("S-239: a chosen year is in the JSON backup and valid when read back, and is no CSV column", () => {
  const chosen = grad.editDraft(row(LABEL, JULY), { yearInProgram: 3 }, three);
  const back = JSON.parse(acgmeCasesJson([chosen], NOW)).cases as AcgmeCase[];
  assert.equal(isAcgmeCases(back), true);
  assert.equal(grad.editDraft(back[0], { date: JUNE }, three).yearInProgram, 3);
  assert.equal(isAcgmeCases([{ ...chosen, yearByHand: true }]), false);
  assert.doesNotMatch(acgmeCasesCsv([chosen], true), /by.?hand/i);
});

test("S-239: a backup that brings another year never makes it count as chosen", async () => {
  const chosen = grad.editDraft(row(LABEL, JULY), { yearInProgram: 3 }, three);
  const plain = row(LABEL, JULY, { yearInProgram: 1 });
  // The page's year counts over a row that comes back, and the row's over a page that comes back.
  const s = await launch(await oldPhone({ pages: [{ ...logged(plain), loggedAt: undefined }], log: [], trash: [], filing: {} }));
  await addRows(s.cases, [chosen]);
  const t = await launch(await oldPhone({ pages: [], log: [plain], trash: [], filing: {} }));
  await addPages(t.cases, [logged(chosen)]);
  for (const x of [s, t]) {
    const { draft } = x.lists().pages[0];
    assert.equal(draft.yearInProgram, 1);
    assert.equal(grad.yearByDate(draft, three).yearInProgram, 2);
  }
});

// ---- What is said, and what the update leaves alone ----

test("S-239: the confirm row says a disagreement, for a chosen year too, and nothing without one", () => {
  const says = (c: AcgmeCase, r?: Residency) => logSheetRows(logged(c), r).filter((x) => x.fault).map((x) => [x.field, x.value, x.fault]);
  const old = row(LABEL, JULY, { yearInProgram: 1 });
  assert.deepEqual(says(old, three), [["yearInProgram", "1", "Your residency dates say year 2"]]);
  assert.deepEqual(says(grad.editDraft(old, { yearInProgram: 3 }, three), three), [["yearInProgram", "3", "Your residency dates say year 2"]]);
  assert.deepEqual(says(row(LABEL, JULY), three), []);
  assert.deepEqual(says(old), []);
  assert.deepEqual(confirmRows(logged(old)), logSheetRows(logged(old)));
});

test("S-239 (guard): a case from before the update is not changed by opening the app", async () => {
  const old = row(LABEL, JULY, { yearInProgram: 1 });
  const s = await phone(old);
  await finishLogged(s.cases, NOW);
  assert.equal(JSON.stringify(s.lists().log[0]), JSON.stringify(old));
  assert.equal(JSON.stringify(s.lists().pages[0]), JSON.stringify(logged(old)));
  // No launch code touches years: the rule is called only where a case is made or edited.
  assert.doesNotMatch(fileText("app/_layout.tsx"), /yearByDate|fixYears|fixLoggedYears/);
});
