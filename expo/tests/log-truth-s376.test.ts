// S-376, S-377, S-381, S-382, S-387 to S-389, S-391, S-393, S-399: the log says what nobody answered, and a log entry can
// always be finished or undone. Synthetic cases only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { fileText } from "./helpers/source";
import * as ws from "../content/caseWorkspace";
import * as model from "../content/acgme/caseModel";
import * as quick from "../content/acgme/quickLog";
import type { AcgmeCase, ProcedureCase } from "../content/acgme/caseModel";
import type { GasCase } from "../content/caseWorkspace";
import { checklistsForLabel } from "../content/boardChecklists";
import { checklistFor } from "../content/caseChecklists";
import { logCases } from "../content/caseNow";
import { confirmSummary, owedLine } from "../content/logFlow";
import { DELETED_FROM_LOG, isTrash, type Trashed } from "../content/acgme/trash";
import { acgmeCasesCsv, acgmeCasesJson, credentialingHtml } from "../content/acgme/exportCases";
import { readCaseList } from "../content/acgme/caseImport";
import { deriveRequirements } from "../content/cases";
import { caseWords } from "../services/search";
import { summary } from "../features/log/caseLine";
import { loggedCard, toFinishCard, toFinishCases } from "../features/log/logListsModel";
import { finishRow, finishWith, isToFinish } from "../features/log/toFinish";
import { tallyRepeat } from "../features/log/tally";
import { owedLine as cardOwedLine } from "../components/flow/model";
import { planCard } from "../features/plan/planModel";
import { caseView } from "../features/case/caseView";
import { trashLogEntry } from "../services/logTrash";
import { editCaseFields, answerLogged } from "../services/workspaceLog";
import { readyToFile } from "../content/acgme/batch";
import { Store } from "../services/store";

const now = new Date("2026-12-22T12:00:00Z");
const DAY = "2026-12-22";
const flat = (p: string) => fileText(p).replace(/\s+/g, " ");

/** A one-line case as Just log it makes it: the text names no ASA class and no age. */
function typed(text: string, id = "case-1"): GasCase {
  const made = ws.startFromText(
    text, DAY, { yearInProgram: 2, site: "Main Hosp", attending: "Alpha" }, [], id, now, checklistFor, (x) => x,
    (l) => checklistsForLabel(l).map((k) => k.setupId),
  );
  return made!.case;
}
const page = typed("hernia repair GA");
const logged = logCases([page], [], [page.id], now);
/** The log as the screens read it (features/log/useGivenLog.ts); on the code before S-376 they read the stored rows. */
const read = (log: AcgmeCase[], pages: GasCase[] | undefined): AcgmeCase[] =>
  (ws as { givenCases?: typeof ws.givenCases }).givenCases?.(log, pages) ?? log;
const given = read(logged.log, logged.cases);

const whole = {
  caseId: "G-AAAA2", date: "2026-12-20", yearInProgram: 2, site: "Main Hosp", attending: "Alpha", kind: "procedure",
  ageBand: "12 to <65 years", asa: 2, emergency: false, anesthesia: ["General"], lifeThreatening: "None",
  difficultAirway: "None", airwayTechniques: [], vascularAccess: [], monitoring: [], procedure: "lap chole",
} as unknown as ProcedureCase;

test("S-376: the fixture: a logged case still asks for both answers and its stored row holds placeholders", () => {
  assert.deepEqual(ws.openRequiredAsks(logged.cases[0]).sort(), ["ASA class", "Patient age band"]);
  assert.equal(logged.log.length, 1);
  assert.equal((logged.log[0] as ProcedureCase).asa, 2);
  assert.equal(logged.log[0].ageBand, "12 to <65 years");
});

test("S-376: a repeat of a case nobody gave an ASA class or age band owes both and is never complete", () => {
  assert.equal(quick.quickRepeat(given, DAY), undefined, "hold Repeat last opens the sheet");
  assert.equal(tallyRepeat(given, 3, DAY), undefined, "Log 3 like last case opens the sheet");
  const copy = quick.draftFromCase(quick.mostRecent(given)!, DAY);
  assert.equal(quick.canSave(copy), false);
  assert.deepEqual(model.caseProblems(copy).filter((p) => /ASA|age/.test(p)).sort(), ["ASA class", "Patient age band"]);
  // Saved to finish later, the copy passes the store's check, has no page, and still owes both.
  const later = quick.asUnfinished(copy);
  assert.ok(quick.isAcgmeCases([later]));
  assert.deepEqual(readyToFile(read([later], []), {}, new Map()), []);
  assert.deepEqual(toFinishCases([later]).map((c) => c.caseId), [later.caseId]);
  assert.deepEqual(finishRow(later).missing.filter((p) => /ASA|age/.test(p)).sort(), ["ASA class", "Patient age band"]);
  // And a repeat of that copy owes them again.
  assert.equal(quick.quickRepeat(read([later], []), DAY), undefined);
});

test("S-376: a template of such a case keeps the questions, not the placeholders", () => {
  const t = quick.templateFromCase(given[0]);
  assert.ok(quick.isTemplates([t]));
  assert.doesNotMatch(t.detail, /years/);
  const draft = quick.draftFromTemplate(t, { today: DAY, yearInProgram: 2, site: "Main Hosp", attending: "Alpha" });
  assert.equal(quick.canSave(draft), false);
  assert.equal(draft.reconcile, undefined);
  assert.equal(summary(draft), "General");
});

test("S-376: a case page started from such a template is saved and asks for both answers", () => {
  const ctx = { today: DAY, yearInProgram: 2 as const, site: "Main Hosp", attending: "Alpha" };
  const start = (from: AcgmeCase) =>
    ws.startFromTemplate(
      quick.draftFromTemplate(quick.templateFromCase(from), ctx), "hernia repair GA", "case-9", now, checklistFor, (x) => x,
      (l) => checklistsForLabel(l).map((k) => k.setupId),
    );
  const c = start(given[0]);
  assert.ok(ws.isGasCases([c]), "the store refused it: Invalid data; nothing was saved");
  assert.deepEqual(ws.openRequiredAsks(c).sort(), ["ASA class", "Patient age band"]);
  // A template whose case had both answers asks nothing and keeps them.
  const full = start({ ...whole, asa: 3 } as AcgmeCase);
  assert.ok(ws.isGasCases([full]));
  assert.equal(full.asks, undefined);
  assert.equal((full.draft as ProcedureCase).asa, 3);
});

test("S-376: a case whose class was given repeats exactly as before, by a hold, a tally and a template", () => {
  const [c] = read([whole], []);
  assert.equal(c, whole, "the same row");
  const copy = quick.quickRepeat([c], DAY)!;
  assert.deepEqual({ ...copy, caseId: "", date: "" }, { ...whole, caseId: "", date: "" });
  assert.equal(tallyRepeat([c], 3, DAY)?.length, 3);
  const t = quick.templateFromCase(whole);
  assert.equal(t.detail, "General · 12 to <65 years");
  assert.ok(quick.canSave(quick.draftFromTemplate(t, { today: DAY, yearInProgram: 2, site: "S", attending: "A" })));
});

test("S-376: while the case pages cannot be read, no ASA class or age band is known", () => {
  assert.equal(quick.quickRepeat(read([whole], undefined), DAY), undefined);
  assert.equal(summary(read([whole], undefined)[0]), "General");
});

test("S-376: deleting a case's page leaves its open questions with the row in Trash", async () => {
  const disk = new Map<string, string>();
  const kv = { getItem: async (k: string) => disk.get(k) ?? null, setItem: async (k: string, v: string) => void disk.set(k, v) };
  const log = new Store<AcgmeCase[]>(kv, "log", [], quick.isAcgmeCases);
  const trash = new Store<Trashed[]>(kv, "trash", [], isTrash);
  await log.load();
  await log.update(() => logged.log);
  await trashLogEntry(logged.cases[0], log, trash, now, () => false);
  assert.equal(log.snapshot().data.length, 0);
  const [entry] = trash.snapshot().data;
  assert.equal(summary(read([entry.case], [])[0]), "General", "with the page gone the row itself says what is owed");
  assert.equal(quick.quickRepeat(read([entry.case], []), DAY), undefined);
});

test("S-376: one answer given on the page is kept and the other stays owed in the row's note", async () => {
  const disk = new Map<string, string>();
  const kv = { getItem: async (k: string) => disk.get(k) ?? null, setItem: async (k: string, v: string) => void disk.set(k, v) };
  const log = new Store<AcgmeCase[]>(kv, "log", [], quick.isAcgmeCases);
  const work = new Store<GasCase[]>(kv, "work", [], ws.isGasCases);
  const row = quick.asUnfinished({ ...logged.log[0], asa: undefined, ageBand: "" } as unknown as AcgmeCase);
  await log.load(); await work.load();
  await log.update(() => [row]);
  await work.update(() => logged.cases);
  await editCaseFields(work, log, page.id, (c) => ({ ...c, draft: { ...c.draft, asa: 3 } as AcgmeCase, asks: c.asks?.filter((a) => a.field !== "asa") }), ["asa"]);
  const [after] = log.snapshot().data;
  assert.equal((after as ProcedureCase).asa, 3);
  assert.deepEqual(after.reconcile, ["Finish: Patient age band"]);
});

test("S-377: cards, shortcut words, search and every export leave out what nobody answered and name it as owed", () => {
  const [c] = given;
  assert.equal(summary(c), "General");
  for (const card of [toFinishCard(c, DAY), loggedCard(c, undefined, false, false)]) {
    assert.deepEqual(card.facts, ["General", c.caseId]);
  }
  const { owed } = toFinishCard(c, DAY);
  assert.deepEqual([...owed].sort(), ["ASA class", "Patient age band"]);
  assert.doesNotMatch(caseWords(c), /ASA|undefined/);
  const [head, line] = acgmeCasesCsv(given, false).split("\r\n").map((r) => r.slice(1, -1).split('","'));
  const cell = (k: string) => line[head.indexOf(k)];
  assert.equal(cell("asa"), "");
  assert.equal(cell("age_band"), "");
  assert.match(cell("to_confirm"), /ASA class/);
  assert.match(cell("to_confirm"), /Patient age band/);
  const [kept] = JSON.parse(acgmeCasesJson(logged.log, now, given)).cases as AcgmeCase[];
  assert.match((kept.reconcile ?? []).join(), /^Finish: .*ASA class/, "the backup says the stored value is not an answer");
  assert.ok(quick.isAcgmeCases([kept]), "and can still be restored");
  assert.doesNotMatch(credentialingHtml(given, deriveRequirements([], []), now), /ASA (2|undefined)/);
  // A complete case is exported as it was.
  assert.deepEqual(JSON.parse(acgmeCasesJson([whole], now)).cases, [whole]);
});

/** The log as an export reads it while the case pages cannot be read; the code before this fix passed givenCases. */
const exportedUnread = (log: AcgmeCase[]): AcgmeCase[] =>
  (ws as { unsureCases?: typeof ws.unsureCases }).unsureCases?.(log) ?? read(log, undefined);
const infant = { ...whole, caseId: "G-AAAA4", ageBand: "<3 months", asa: 3 } as ProcedureCase;
const csvCells = (cases: AcgmeCase[]) => {
  const [head, ...rows] = acgmeCasesCsv(cases, true).split("\r\n").map((r) => r.slice(1, -1).split('","'));
  return rows.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])));
};
const defaults = { yearInProgram: 2 as const, site: "", attending: "" };

test("S-377: while the case pages cannot be read, exports keep every answer that was given", () => {
  const [row] = csvCells(exportedUnread([infant]));
  assert.deepEqual([row.asa, row.age_band, row.to_confirm], ["3", "<3 months", ""]);
  const [back] = readCaseList(acgmeCasesCsv(exportedUnread([infant]), true), [], defaults).rows;
  assert.deepEqual([(back.draft as ProcedureCase).asa, back.draft.ageBand], [3, "<3 months"]);
  const { cases } = JSON.parse(acgmeCasesJson([infant], now, exportedUnread([infant])));
  assert.deepEqual(cases, [infant], "the backup is the stored row, with no note added");
  assert.deepEqual(readyToFile(cases, {}, new Map(), DAY).map((c) => c.caseId), [infant.caseId], "restored, it is Ready to file");
  assert.match(credentialingHtml(exportedUnread([infant]), [], now), /&lt;3 months<\/td><td>General · ASA 3<\/td>/);
});

test("S-377: a value that may be a placeholder is exported with a note, and the note is not a Finish note", () => {
  const cases = exportedUnread([whole]);
  const note = "May not have been answered: ASA class, Patient age band";
  const [row] = csvCells(cases);
  assert.deepEqual([row.asa, row.age_band, row.to_confirm], ["2", "12 to <65 years", note]);
  assert.match(credentialingHtml(cases, [], now), new RegExp(`General · ASA 2\\. ${note}<`));
  const [kept] = JSON.parse(acgmeCasesJson([whole], now, cases)).cases as AcgmeCase[];
  assert.deepEqual(kept, { ...whole, reconcile: [note] });
  // Restored: its values show, it waits under To finish for a check, and no copy takes them as answers.
  assert.equal(summary(read([kept], [])[0]), "General · 12 to <65 years · ASA 2");
  assert.deepEqual(readyToFile([kept], {}, new Map(), DAY), []);
  assert.deepEqual(toFinishCases([kept]).map((c) => c.caseId), [kept.caseId]);
  assert.equal(quick.quickRepeat(read([kept], []), DAY), undefined);
  assert.equal(quick.canSave(quick.draftFromTemplate(quick.templateFromCase(kept), { today: DAY, yearInProgram: 2, site: "S", attending: "A" })), false);
  // Exported again in the same state, the note is there once; read back from the CSV, it still says so.
  assert.deepEqual(exportedUnread([kept])[0].reconcile, [note]);
  const [back] = readCaseList(acgmeCasesCsv(cases, true), [], defaults).rows;
  assert.ok(back.draft.reconcile?.includes(note));
  assert.equal(quick.quickRepeat([back.draft], DAY), undefined);
  // One that is known to be owed says so as before.
  const owes = quick.asUnfinished({ ...whole, asa: undefined, ageBand: "<3 months" } as unknown as AcgmeCase);
  assert.deepEqual(csvCells(exportedUnread([owes])).map((r) => [r.asa, r.age_band, r.to_confirm]), [["", "<3 months", "Finish: ASA class"]]);
});

test("S-377: the Log tab's To finish card names every answer owed", () => {
  const all = ["Site", "Attending", "ASA class", "Patient age band"];
  assert.equal(cardOwedLine(all, true), "Needs: site, attending, ASA class, patient age band");
  assert.match(flat("features/log/LogLists.tsx"), /<Card c=\{toFinishCard\(c, today\)\} nameAll onPress/);
});

test("S-376, S-377: every screen that shows, copies or exports the log reads the given answers", () => {
  const state = flat("features/log/quickLogState.ts");
  assert.match(state, /const \{ given, pages: work, pagesLoaded \} = useGivenLog\(\);/);
  for (const call of ["mostRecent(given)", "usualCase(given, rotation)", "repeatSource(repeat, given)", "tallyRepeat(given, tally,"])
    assert.ok(state.includes(call), call);
  const today = flat("app/(tabs)/today/index.tsx");
  assert.ok(today.includes("mostRecent(given)") && today.includes("quickRepeat(given, localDate())"));
  for (const f of ["features/ExportCases.tsx", "features/LogNotices.tsx"]) {
    assert.match(flat(f), /const \{ exported, pagesLoaded \} = useGivenLog\(\); const loaded = logLoaded && pagesLoaded;/, f);
    assert.match(flat(f), /credentialingHtml\( exported,/, f);
    assert.match(flat(f), /acgmeCasesJson\(cases, new Date\(\), exported\)/, f);
    // Every export waits for both stores.
    assert.equal(flat(f).match(/await exportText\(/g)!.length, f.includes("LogNotices") ? 2 : 3, f);
    assert.equal(flat(f).match(/if \(!loaded\) throw Error\("Cases are still loading\."\);/g)?.length, f.includes("LogNotices") ? 2 : 3, f);
  }
  assert.match(flat("features/log/useGivenLog.ts"), /exported = useMemo\(\(\) => \(known \? given : unsureCases\(log\)\)/);
  assert.match(flat("features/Discovery.tsx"), /givenCases\(/);
});

test("S-381: the pinned action of a logged case that owes answers opens the log sheet, once", () => {
  const [c] = logged.cases;
  const v = caseView(c, { stage: "prep", profile: { acgme: true } });
  assert.equal(v.action, `Finish the log (${ws.owed(c).length} to answer)`);
  assert.equal(caseView(c, { stage: "prep", profile: { acgme: true }, sent: true }).action, "Open the case log");
  assert.match(flat("features/case/CasePage.tsx"), /c\.loggedAt && !view\.finish \? router\.push\("\/\(tabs\)\/log"\) : setLogging\(true\)/);
  assert.doesNotMatch(flat("features/case/FinishCase.tsx"), /title=\{`Finish the log/, "one way to it");
});

test("S-382: a case logged without its site or attending does not hide the last ones that were given", () => {
  const blank = { ...whole, caseId: "G-AAAA3", date: DAY, site: "", attending: "" };
  const d = quick.defaultsFrom([whole, blank], DAY, "Home Site", "", "Dr Home");
  assert.deepEqual([d.site, d.attending], ["Main Hosp", "Alpha"]);
  const first = quick.defaultsFrom([blank], DAY, "Home Site", "", "Dr Home");
  assert.deepEqual([first.site, first.attending], ["Home Site", "Dr Home"]);
});

test("S-387: Plan says a case was removed from the log in place of a preparation step", () => {
  const { loggedAt: _, ...unlogged } = logged.cases[0];
  const gone = { ...unlogged, history: [...unlogged.history, { at: now.toISOString(), input: "manual" as const, added: DELETED_FROM_LOG }] };
  const card = planCard(gone as GasCase, "Today", DAY);
  assert.equal(card.next, "Removed from your log");
  assert.equal(card.stage, "planned");
  assert.notEqual(planCard(page, "Today", DAY).next, "Removed from your log");
});

test("S-388: a deleted case is named in its message, its Trash row and its Restore button", () => {
  assert.match(flat("features/log/QuickLog.tsx"), /`Moved \$\{cardTitle\(removed\.entry\.case\)\} \(\$\{removed\.entry\.case\.caseId\}\) to the trash \(kept 30 days\)\.`/);
  const list = flat("features/CaseList.tsx");
  assert.match(list, /<Txt bold>\{cardTitle\(t\.case\)\}<\/Txt>/);
  assert.match(list, /title=\{`Restore \$\{cardTitle\(t\.case\)\}`\}/);
});

test("S-389: ASA keeps its capitals wherever owed answers are listed", () => {
  const plan = typed("lap chole GETA", "case-2");
  assert.match(owedLine(plan), /ASA class/);
  assert.ok(confirmSummary(plan).needs.includes("ASA class"));
  assert.match(quick.requiredStatus({ ...whole, asa: undefined } as unknown as AcgmeCase), /ASA class still blank/);
  assert.equal(cardOwedLine(["Site", "ASA class"]), "Needs: site, ASA class");
});

test("S-391: the detailed form says before Save where the case goes, and after it offers to bring the case in", () => {
  const form = flat("app/(tabs)/log/new-case.tsx");
  assert.ok(form.indexOf("This form saves to your older log.") > 0);
  assert.match(form, /if \(existing\) return toLog\(\);.{0,140}navigation\.setOptions\(\{ headerTitle: "" \}\); setSaved\(record\);/);
  assert.match(form, /title="Bring it into your log"/);
  assert.match(form, /unmigrated\(\[saved\], v\)\.map\(\(r\) => fromCaseRecord\(r\)\)/);
  assert.match(form, /<Button title="Not now" subtle onPress=\{toLog\} \/>/);
});

test("S-393: the Log tab's messages and their Undo are pinned above Log a case; at large text the Undo alone is", () => {
  assert.match(flat("app/(tabs)/log/index.tsx"), /<LogFooter>/);
  const q = flat("features/log/QuickLog.tsx");
  assert.match(q, /<ScreenFooter> \{pinned\} \{children\} <\/ScreenFooter>/);
  assert.match(q, /\{note \? <Toast key=\{note\} message=\{note\} \/> : large \? newest\?\.undo : newest\?\.whole\}/);
  // A message the footer does not hold keeps its Undo over the lists.
  assert.match(q, /\.\.\.all\.filter\(\(m\) => large \|\| m !== newest\)\.map\(\(m\) => m\.whole\)/);
  // The delete's line and its Undo are no longer at the top of the list, screens above the row.
  assert.doesNotMatch(flat("features/CaseList.tsx"), /title="Undo"/);
});

test("S-399: Progress prints the residency's last day, as Preferences does", () => {
  assert.match(flat("app/(tabs)/log/index.tsx"), /to \$\{dateTitle\(residencyLastDay\(residency\)\)\}/);
});

/** The two stores as they are on the phone, holding these pages and rows. */
async function stores(pages: GasCase[], rows: AcgmeCase[]) {
  const disk = new Map<string, string>();
  const kv = { getItem: async (k: string) => disk.get(k) ?? null, setItem: async (k: string, v: string) => void disk.set(k, v) };
  const log = new Store<AcgmeCase[]>(kv, "log", [], quick.isAcgmeCases);
  const work = new Store<GasCase[]>(kv, "work", [], ws.isGasCases);
  const trash = new Store<Trashed[]>(kv, "trash", [], isTrash);
  await log.load(); await work.load(); await trash.load();
  await log.update(() => rows);
  await work.update(() => pages);
  return { log, work, trash };
}

test("S-450: deleting a page keeps an answer the resident gave, though a question about it is open again", async () => {
  // A pasted plan that disagrees opens the question again; the resident's own answers are still on the row.
  const row = { ...logged.log[0], asa: 3, ageBand: "3 to <12 years" } as AcgmeCase;
  const c = { ...logged.cases[0], draft: { ...logged.cases[0].draft, asa: 3, ageBand: "3 to <12 years" } } as GasCase;
  assert.deepEqual(ws.openRequiredAsks(c).sort(), ["ASA class", "Patient age band"]);
  const { log, trash } = await stores([c], [row]);
  await trashLogEntry(c, log, trash, now, () => false);
  const kept = trash.snapshot().data[0].case as ProcedureCase;
  assert.equal(kept.asa, 3);
  assert.equal(kept.ageBand, "3 to <12 years");
  assert.match(kept.reconcile!.join(), /^Finish: .*ASA class/);
});

test("S-451: a chip answers the case's page and its row together, so neither asks again", async () => {
  // As after both backups are restored: the row's note and the page both ask for the ASA class only.
  const asks = logged.cases[0].asks!.filter((a) => a.field === "asa");
  const c = { ...logged.cases[0], asks, draft: { ...logged.cases[0].draft, ageBand: "12 to <65 years" } } as GasCase;
  const row = quick.asUnfinished({ ...logged.log[0], ageBand: "12 to <65 years", asa: undefined } as unknown as AcgmeCase);
  const { log, work } = await stores([c], [row]);
  const [shown] = read([row], [c]);
  assert.ok(isToFinish(shown));
  await answerLogged(work, log, finishWith(shown, "asa", "4", now)!, "asa", "4", now);
  const [after] = read(log.snapshot().data, work.snapshot().data);
  assert.equal((after as ProcedureCase).asa, 4);
  assert.deepEqual(model.caseProblems(after), []);
  assert.deepEqual(ws.openRequiredAsks(work.snapshot().data[0]), []);
  assert.equal(after.reconcile, undefined);
  // A row with no page is still finished where it stands.
  const alone = await stores([], [row]);
  await answerLogged(alone.work, alone.log, finishWith(read([row], [])[0], "asa", "4", now)!, "asa", "4", now);
  assert.equal((alone.log.snapshot().data[0] as ProcedureCase).asa, 4);
  assert.match(flat("features/log/quickLogState.ts"), /await answerLogged\(workspaceStore, acgmeCaseStore, done, field, value, new Date\(\)\);/);
});

test("S-452: a case still carrying its list's note draws no chips; the confirm sheet settles it whole", () => {
  for (const note of [
    "Imported from your ACGME list (case 12): confirm year in program, site, attending and the rest of the form",
    "Imported from your case list: confirm ASA and the rest",
  ]) {
    const row = quick.asUnfinished({ ...whole, asa: undefined, reconcile: [note] } as unknown as AcgmeCase);
    assert.ok(row.reconcile!.some((r) => r.startsWith("Finish: ")));
    assert.equal(isToFinish(row), false, note);
    assert.ok(toFinishCases([row]).length, "it still waits under To finish");
  }
});
