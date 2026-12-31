// S-376, S-377, S-381, S-382, S-387 to S-389, S-391, S-393, S-399: the log says what nobody answered, and a log entry can
// always be finished or undone. Synthetic cases only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { textOf } from "./helpers/source";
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
import { finishPage, loggedCard, toFinishCard, toFinishCases } from "../features/log/logListsModel";
import { finishRow, finishWith, isToFinish } from "../features/log/toFinish";
import { tallyRepeat } from "../features/log/tally";
import { owedLine as cardOwedLine } from "../components/flow/model";
import { planCard } from "../features/plan/planModel";
import { caseView } from "../features/case/caseView";
import { casesOver } from "../services/caseChange";
import { deleteCase, deleteLogged, removePage, restoreLogged, trashLogEntry } from "../services/logTrash";
import * as both from "../services/workspaceLog";
import { editCaseFields, answerLogged, saveToLog } from "../services/workspaceLog";
import { answerLogQuestion, changeLogAnswer, savedFields } from "../content/logQuestions";
import { readyToFile, requiredReviews } from "../content/acgme/batch";
import { Store } from "../services/store";

const now = new Date("2026-12-22T12:00:00Z");
const DAY = "2026-12-22";
const flat = (p: string) => textOf(p).replace(/\s+/g, " ");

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
  await trashLogEntry(casesOver({ log, trash }), logged.cases[0], now, () => false);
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
  await editCaseFields(casesOver({ pages: work, log }), page.id, (c) => ({ ...c, draft: { ...c.draft, asa: 3 } as AcgmeCase, asks: c.asks?.filter((a) => a.field !== "asa") }), ["asa"]);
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
  // Without its own label, which is drawn at random: "G-8RASA" once made this red.
  assert.ok(caseWords(c).includes(c.caseId));
  assert.doesNotMatch(caseWords(c).replaceAll(c.caseId, ""), /ASA|undefined/);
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
  const state = ["quickLogState", "useQuickLogArrival", "useTemplateOrder"].map((f) => flat(`features/log/${f}.ts`)).join(" ");
  assert.match(state, /const \{ given, pages: work, pagesLoaded \} = useGivenLog\(\);/);
  for (const call of ["mostRecent(given)", "usualCase(given, rotation)", "repeatSource(repeat, given)", "tallyRepeat(given, tally,"])
    assert.ok(state.includes(call), call);
  const today = flat("app/(tabs)/today/index.tsx");
  assert.ok(today.includes("mostRecent(given)") && today.includes("quickRepeat(given, localDate())"));
  for (const f of ["features/ExportCases.tsx", "features/LogNotices.tsx"]) {
    assert.match(flat(f), /const \{ exported, pagesLoaded \} = useGivenLog\(\); const loaded = logLoaded && pagesLoaded;/, f);
    assert.match(flat(f), /credentialingHtml\( exported,/, f);
    // S-097 (table procedure, program §4.4): both files hand over the one full backup, which gives the case log so.
    assert.match(flat(f), /await fullBackup\(at\)/, f);
    // Every export waits for both stores.
    assert.equal(flat(f).match(/await exportText\(/g)!.length, f.includes("LogNotices") ? 2 : 3, f);
    assert.equal(flat(f).match(/if \(!loaded\) throw Error\("Cases are still loading\."\);/g)?.length, f.includes("LogNotices") ? 2 : 3, f);
  }
  assert.match(
    flat("services/backup.ts"),
    /acgmeCasesJson\(log, now, workspaceStore\.snapshot\(\)\.error \? unsureCases\(log\) : givenCases\(log, pages\)\)/,
  );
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
  // C2.2 (round 3 read), table procedure: was `subtle`; the tint made the dismissal look equal to the action above it.
  assert.match(form, /<Button title="Not now" plain onPress=\{toLog\} \/>/);
});

test("S-393: the Log tab's messages and their Undo are pinned above Log a case; at large text the Undo alone is", () => {
  assert.match(flat("app/(tabs)/log/index.tsx"), /<LogFooter>/);
  const q = flat("features/log/QuickLog.tsx");
  assert.match(q, /<ScreenFooter> \{pinned\} \{children\} <\/ScreenFooter>/);
  assert.match(q, /\{note \? <Toast key=\{note\} message=\{note\} onClose=\{q\.close\.note\} \/> : large \? newest\?\.undo : newest\?\.message\}/);
  // A message the footer does not hold keeps its Undo over the lists.
  assert.match(q, /\.\.\.all\.map\(\(m\) => \(large \|\| m !== newest \? m\.whole : m\.rest\)\)/);
  // The delete's line and its Undo are no longer at the top of the list, screens above the row.
  assert.doesNotMatch(flat("features/CaseList.tsx"), /title="Undo"/);
});

test("S-399: Progress prints the residency's last day, as Preferences does", () => {
  assert.match(flat("features/log/ProgressView.tsx"), /to \$\{dateTitle\(residencyLastDay\(residency\)\)\}/);
});

/** The two stores as they are on the phone, holding these pages and rows. */
async function stores(pages: GasCase[], rows: AcgmeCase[]) {
  const disk = new Map<string, string>();
  let refused = "";
  const kv = {
    getItem: async (k: string) => disk.get(k) ?? null,
    setItem: async (k: string, v: string) => {
      if (k === refused) throw Error("full");
      disk.set(k, v);
    },
  };
  const log = new Store<AcgmeCase[]>(kv, "log", [], quick.isAcgmeCases);
  const work = new Store<GasCase[]>(kv, "work", [], ws.isGasCases);
  const trash = new Store<Trashed[]>(kv, "trash", [], isTrash);
  await log.load(); await work.load(); await trash.load();
  await log.update(() => rows);
  await work.update(() => pages);
  return { log, work, trash, cases: casesOver({ pages: work, log, trash }), refuse: (key: string) => (refused = key) };
}

test("S-450: deleting a page keeps an answer the resident gave, though a question about it is open again", async () => {
  // A pasted plan that disagrees opens the question again; the resident's own answers are still on the row.
  const row = { ...logged.log[0], asa: 3, ageBand: "3 to <12 years" } as AcgmeCase;
  const c = { ...logged.cases[0], draft: { ...logged.cases[0].draft, asa: 3, ageBand: "3 to <12 years" } } as GasCase;
  assert.deepEqual(ws.openRequiredAsks(c).sort(), ["ASA class", "Patient age band"]);
  const { trash, cases } = await stores([c], [row]);
  await trashLogEntry(cases, c, now, () => false);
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
  const { log, work, cases } = await stores([c], [row]);
  const [shown] = read([row], [c]);
  assert.ok(isToFinish(shown));
  await answerLogged(cases, finishWith(shown, "asa", "4", now)!, "asa", "4", now);
  const [after] = read(log.snapshot().data, work.snapshot().data);
  assert.equal((after as ProcedureCase).asa, 4);
  assert.deepEqual(model.caseProblems(after), []);
  assert.deepEqual(ws.openRequiredAsks(work.snapshot().data[0]), []);
  assert.equal(after.reconcile, undefined);
  // A row with no page is still finished where it stands.
  const alone = await stores([], [row]);
  await answerLogged(alone.cases, finishWith(read([row], [])[0], "asa", "4", now)!, "asa", "4", now);
  assert.equal((alone.log.snapshot().data[0] as ProcedureCase).asa, 4);
  assert.match(flat("features/log/quickLogState.ts"), /await answerLogged\(caseRecords, done, field, value, new Date\(\)\);/);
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

/* S-456: a case page, its log row and its Trash entry agree. */

type Stores = Awaited<ReturnType<typeof stores>>;
/** The resident answers a question on the case's page. */
const answerOn = (s: Stores, id: string, field: "asa" | "ageBand", value: string) =>
  editCaseFields(s.cases, id, (c) => answerLogQuestion(c, field, [value], now), (b, a) => savedFields(field, b, a));
/** ASA class, Emergency and age band, as the row or page holds them. */
const facts = (c: AcgmeCase) => [(c as ProcedureCase).asa, (c as ProcedureCase).emergency, c.ageBand];
const never = () => false;
const offered = (s: Stores) =>
  readyToFile(s.log.snapshot().data, {}, requiredReviews(s.work.snapshot().data), DAY).length;
/** A logged case whose page asks for the ASA class alone. */
const asksAsa = (): GasCase => ({
  ...logged.cases[0], asks: logged.cases[0].asks!.filter((a) => a.field === "asa"),
});

test("S-456: Log case refused at its second write; an answer given on the page then still reaches the row", async () => {
  // S-348: a refused write takes the first one back, so this is what an app closed between the two leaves.
  const s = await stores([page], logCases([page], [], [page.id], now).log);
  assert.equal(s.log.snapshot().data.length, 1);
  await answerOn(s, page.id, "asa", "4");
  await answerOn(s, page.id, "ageBand", "≥65 years");
  assert.deepEqual(facts(s.log.snapshot().data[0]), [4, false, "≥65 years"]);
  await saveToLog(s.cases, [page.id], now, "ready");
  assert.deepEqual(facts(s.log.snapshot().data[0]), facts(s.work.snapshot().data[0].draft));
});

test("S-456: answers given on the page after its row was deleted go to Trash with the page, and come back", async () => {
  const s = await stores(logged.cases, logged.log);
  await deleteLogged(s.cases, s.log.snapshot().data[0], now, never);
  await answerOn(s, page.id, "asa", "4");
  const p = s.work.snapshot().data[0];
  await trashLogEntry(s.cases, p, now, never);
  await s.work.update(() => []);
  await restoreLogged(s.cases, s.trash.snapshot().data[0], now);
  const [row] = read(s.log.snapshot().data, []);
  assert.equal((row as ProcedureCase).asa, 4);
  assert.deepEqual(model.caseProblems(row), ["Patient age band"], "the age nobody gave is still owed");
  assert.equal(offered(s), 0);
});

test("S-456: a chip on a case with no page keeps the Emergency typed with its class", () => {
  const row = quick.asUnfinished({ ...whole, procedure: "ex lap GA 70M asa 4E", asa: undefined } as unknown as AcgmeCase);
  assert.deepEqual(facts(finishWith(row, "asa", "4", now)!), [4, true, whole.ageBand]);
  assert.deepEqual(facts(finishWith(row, "asa", "3", now)!), [3, false, whole.ageBand], "another class leaves it off");
});

test("S-456: a chip settles a page that is not marked logged, on the Log tab and in the weekly review", async () => {
  const { loggedAt: _, ...open } = asksAsa();
  const row = quick.asUnfinished({ ...logged.log[0], asa: undefined } as unknown as AcgmeCase);
  const s = await stores([open], [row]);
  await answerLogged(s.cases, finishWith(read([row], [open])[0], "asa", "4", now)!, "asa", "4", now);
  assert.deepEqual(ws.openRequiredAsks(s.work.snapshot().data[0]), []);
  assert.deepEqual(facts(s.work.snapshot().data[0].draft), facts(s.log.snapshot().data[0]));
  assert.equal(offered(s), 1);
  assert.match(flat("features/review/FinishChips.tsx"), /await answerLogged\(caseRecords, done, field, value, new Date\(\)\);/);
});

test("S-456: the card of a case whose page still owes its site and attending keeps opening the page", () => {
  const c = asksAsa();
  const p = { ...c, asks: undefined, draft: { ...c.draft, site: "", attending: "" } } as GasCase;
  const row = quick.asUnfinished(p.draft);
  assert.equal(finishPage(row, [p]), p);
  const done = { ...p, draft: { ...p.draft, site: "Main Hosp", attending: "Alpha" } } as GasCase;
  assert.equal(finishPage(row, [done]), undefined, "the page owes nothing, so the sheet settles the row");
});

test("S-456: a case from Gas's own CSV export draws no chips; the confirm sheet settles it whole", () => {
  const row = quick.asUnfinished({
    ...whole, asa: undefined, reconcile: ["Imported from a Gas export: check that it is not already on ACGME"],
  } as unknown as AcgmeCase);
  assert.ok(row.reconcile!.some((n) => n.startsWith("Finish: ")));
  assert.equal(isToFinish(row), false);
  assert.equal(toFinishCases([row]).length, 1, "it still waits under To finish");
});

test("S-456: a restored row owes only what its page still asks", async () => {
  const c = asksAsa();
  const s = await stores([c], [quick.asUnfinished({ ...logged.log[0], asa: undefined } as unknown as AcgmeCase)]);
  await deleteLogged(s.cases, s.log.snapshot().data[0], now, never);
  // The class the draft already held, so the page's draft reads as unchanged (S-208).
  await answerOn(s, c.id, "asa", "2");
  await restoreLogged(s.cases, s.trash.snapshot().data[0], now);
  assert.equal(s.log.snapshot().data[0].reconcile, undefined);
  assert.deepEqual(facts(s.log.snapshot().data[0]), facts(s.work.snapshot().data[0].draft));
});

test("S-456: a page delete refused after its row went to Trash; Restore never brings back what the page has changed", async () => {
  const c = { ...logged.cases[0], asks: undefined } as GasCase;
  const s = await stores([c], [c.draft]);
  await trashLogEntry(s.cases, c, now, never);
  // The page is still here, for its own delete was refused.
  await editCaseFields(s.cases, c.id, (x) => changeLogAnswer(x, "ageBand", ["≥65 years"], now), ["ageBand"]);
  assert.equal(s.work.snapshot().data[0].draft.ageBand, "≥65 years");
  await restoreLogged(s.cases, s.trash.snapshot().data[0], now).catch(() => {});
  // Restore refused (S-208) or carried the edit; either way the case is logged with what its page says.
  await saveToLog(s.cases, [c.id], now, "ready");
  assert.deepEqual(s.log.snapshot().data.map((row) => row.ageBand), ["≥65 years"]);
  assert.match(flat("features/case/CaseHistory.tsx"), /deleteCase\(caseRecords, c\.id, new Date\(\), maybeSent\)/);
});

test("S-456: the confirm sheet's Save reaches the case's page, and a refused write leaves both as they were", async () => {
  const c = asksAsa();
  const s = await stores([c], logged.log);
  const [row] = s.log.snapshot().data;
  const edited = { ...row, asa: 3, emergency: true, attending: "Beta" } as AcgmeCase;
  s.refuse("work");
  await assert.rejects(both.confirmLogged(s.cases, row, edited));
  s.refuse("");
  assert.deepEqual([facts(s.log.snapshot().data[0]), s.work.snapshot().data[0]], [facts(row), c]);
  await both.confirmLogged(s.cases, s.log.snapshot().data[0], edited);
  const p = s.work.snapshot().data[0];
  assert.deepEqual(facts(p.draft), [3, true, row.ageBand]);
  assert.deepEqual([p.draft.attending, ws.owed(p).length], ["Beta", 0]);
  assert.match(flat("features/log/quickLogState.ts"), /await confirmLogged\(caseRecords, editing, cleaned\);/);
});

test("S-456: an older backup never makes a page and its row disagree", async () => {
  const p = { ...logged.cases[0], asks: undefined, draft: { ...logged.cases[0].draft, asa: 4 } } as GasCase;
  const old = { ...p.draft, asa: 1 } as AcgmeCase;
  const page4 = await stores([p], []);
  assert.equal((await both.addRows(page4.cases, [old])).added, 1);
  assert.deepEqual(facts(page4.log.snapshot().data[0]), facts(p.draft), "the page on the phone is what counts");
  assert.deepEqual(ws.openRequiredAsks(page4.work.snapshot().data[0]), ["ASA class"], "both were given, so it is asked");
  const row4 = await stores([], [p.draft]);
  assert.equal((await both.addPages(row4.cases, [{ ...p, draft: old } as GasCase])).added, 1);
  assert.deepEqual(facts(row4.work.snapshot().data[0].draft), facts(p.draft), "so is the row on the phone");
  assert.deepEqual(ws.openRequiredAsks(row4.work.snapshot().data[0]), ["ASA class"]);
  assert.deepEqual([offered(page4), offered(row4)], [0, 0], "neither is filed until the resident answers once");
  await answerOn(row4, p.id, "asa", "1");
  assert.deepEqual([facts(row4.log.snapshot().data[0])[0], offered(row4)], [1, 1]);
  const about = flat("preferences");
  // S-686: only a full backup is believed, and only for the cases whose page is in it.
  assert.match(about, /const told = new Set\(file\.rest \? file\.parts\.flatMap\(\(p\) => \(p\.kind === "workspace" \? p\.cases\.map\(\(c\) => c\.draft\.caseId\) : \[\]\)\) : \[\]\);/);
  assert.match(about, /addRows\(caseRecords, b\.cases, maybeSent, \[\], told\)/);
  assert.match(about, /addPages\(caseRecords, b\.cases, maybeSent\)/);
});

test("S-456: an ASA question left on a pain case holds nothing up", () => {
  const { asa: _a, emergency: _e, anesthesia: _t, ...rest } = whole;
  const pain = { ...rest, kind: "pain", pain: "New patient evaluation" } as unknown as AcgmeCase;
  const c = { ...asksAsa(), draft: pain } as GasCase;
  assert.deepEqual(ws.owed(c), []);
  assert.equal(readyToFile([pain], {}, requiredReviews([c]), DAY).length, 1);
});

test("S-456: the page's own ASA chip goes through the log sheet's answer, so a typed E is kept", () => {
  assert.match(
    flat("features/case/AskChoice.tsx"),
    /a\.field === "asa" \? answerLogQuestion\(x, "asa", \[v\], new Date\(\)\)/,
  );
});

/** A logged case with every answer given, its class `asa`. */
const givenPage = (asa: number): GasCase => ({
  ...logged.cases[0], asks: undefined, draft: { ...logged.cases[0].draft, asa } as AcgmeCase,
});
const editOn = (s: Stores, id: string, field: "site" | "asa" | "ageBand", value: string) =>
  editCaseFields(s.cases, id, (c) => changeLogAnswer(c, field, [value], now), (b, a) => savedFields(field, b, a));

test("S-456: a filed row takes only the field that was edited on its page, and none when nothing was", async () => {
  // Filed as ASA 4; a later question about the class was answered 3 on the page only (AskChoice).
  const filed = givenPage(4).draft;
  const s = await stores([givenPage(3)], [filed]);
  await editOn(s, page.id, "site", filed.site);
  assert.deepEqual(s.log.snapshot().data[0], filed);
  // S-356: over the case records the page has taken the filed class by now, so it is read, not assumed.
  const asShown = (c: GasCase) => changeLogAnswer(c, "asa", [String((c.draft as ProcedureCase).asa)], now);
  await editCaseFields(s.cases, page.id, asShown, ["asa"], () => true);
  assert.deepEqual(s.log.snapshot().data[0], filed, "the class its page already shows changes nothing either");
  assert.match(flat("features/LogFlow.tsx"), /editCaseFields\( caseRecords, c\.id, change, fields, maybeSent, \)/);
  await editOn(s, page.id, "site", "West Hosp");
  assert.deepEqual(s.log.snapshot().data[0], { ...filed, site: "West Hosp" });
});

test("S-456: an answer the page already shows still reaches a row a full disk left different", async () => {
  const s = await stores([givenPage(3)], [givenPage(1).draft]);
  await editOn(s, page.id, "asa", "3");
  assert.equal(facts(s.log.snapshot().data[0])[0], 3);
});

test("S-456: a sent case's row comes back from a backup as it was filed, and its page is never asked again", async () => {
  const filed = givenPage(4).draft;
  const s = await stores([givenPage(3)], []);
  await both.addRows(s.cases, [filed], () => true);
  // S-356: the page shows what was filed, and its history keeps what it said.
  const shown = s.work.snapshot().data[0];
  assert.deepEqual([s.log.snapshot().data[0], { ...shown, history: [] }], [filed, { ...givenPage(4), status: "ready", history: [] }]);
  assert.deepEqual(shown.history.map((h) => h.added), [...givenPage(3).history.map((h) => h.added), "matched to your case log; this page had ASA 3"]);
  const { loggedAt: _, ...open } = givenPage(3);
  const t = await stores([], [filed]);
  await both.addPages(t.cases, [open], () => true);
  const back = t.work.snapshot().data[0];
  assert.deepEqual(t.log.snapshot().data[0], filed);
  assert.deepEqual([facts(back.draft), ws.owed(back)], [facts(filed), []]);
  assert.ok(back.loggedAt, "marked logged now, so the page knows it was sent");
  assert.match(flat("features/CaseImport.tsx"), /await filingStore\.load\(\); const said = on\.map\(\(r\) => r\.draft\.caseId\); await addRows\(caseRecords, clean, maybeSent, said\)/);
  assert.match(flat("preferences"), /await filingStore\.load\(\);/);
});

test("S-456: an older plans backup never replaces the answer kept in Trash", async () => {
  for (const again of [false, true]) {
    const s = await stores([givenPage(2)], [givenPage(2).draft]);
    await editOn(s, page.id, "asa", "4");
    const remove = async () => {
      await trashLogEntry(s.cases, s.work.snapshot().data[0], now, never);
      await removePage(s.cases, page.id, never);
    };
    await remove();
    await both.addPages(s.cases, [givenPage(2)], never);
    assert.equal(facts(s.work.snapshot().data[0].draft)[0], 4);
    if (again) await remove();
    await restoreLogged(s.cases, s.trash.snapshot().data[0], now);
    assert.deepEqual(s.log.snapshot().data.map((r) => facts(r)[0]), [4]);
    assert.deepEqual(s.work.snapshot().data.map((c) => facts(c.draft)[0]), again ? [] : [4]);
  }
});

test("S-456: on a new phone, backups restored in either order keep every answer, and ask again where they differ", async () => {
  const asked = page; // backed up while the class and age band were still asked
  const answered = { ...givenPage(4).draft, emergency: true, ageBand: "≥65 years" } as AcgmeCase;
  const restore = async (p: GasCase, row: AcgmeCase, pagesFirst: boolean) => {
    const s = await stores([], []);
    const steps = [() => both.addPages(s.cases, [p], never), () => both.addRows(s.cases, [row], never)];
    for (const step of pagesFirst ? steps : steps.reverse()) await step();
    const c = s.work.snapshot().data[0];
    return { row: facts(s.log.snapshot().data[0]), page: facts(c.draft), owed: ws.owed(c), ready: offered(s) };
  };
  for (const first of [true, false]) {
    const both4 = [4, true, "≥65 years"];
    assert.deepEqual(await restore(asked, answered, first), { row: both4, page: both4, owed: [], ready: 1 });
    // The other way round: the page alone holds them. The row's note can also stand over a disputed ASA 2, so they are
    // asked once more, and nothing is ready to file until then.
    const owing = quick.asUnfinished({ ...answered, asa: undefined, emergency: false, ageBand: "" } as unknown as AcgmeCase);
    const one = await restore({ ...givenPage(4), draft: answered }, owing, first);
    assert.deepEqual({ ...one, owed: [...one.owed].sort() }, { row: both4, page: both4, owed: ["ASA class", "Patient age band"], ready: 0 });
    const differ = await restore(givenPage(2), { ...givenPage(4).draft, ageBand: "≥65 years" } as AcgmeCase, first);
    assert.deepEqual(differ.row, differ.page);
    assert.deepEqual([[...differ.owed].sort(), differ.ready], [["ASA class", "Patient age band"], 0]);
    const e = await restore(givenPage(4), { ...givenPage(4).draft, emergency: true } as AcgmeCase, first);
    assert.deepEqual([e.owed, e.ready], [["ASA class"], 0], "Emergency alone differs");
  }
});

test("S-456: a refused write while restoring a log backup leaves no row whose page did not take it", async () => {
  const s = await stores([page], []);
  s.refuse("work");
  await assert.rejects(both.addRows(s.cases, [givenPage(4).draft], never));
  assert.deepEqual([s.log.snapshot().data, s.work.snapshot().data], [[], [page]]);
  // The log alone is written when no page meets a row, so it can be restored while the pages cannot be saved.
  const other = { ...givenPage(4).draft, caseId: "G-ZZZZZ" } as AcgmeCase;
  assert.equal((await both.addRows(s.cases, [other], never)).added, 1);
});

test("S-456: a row's empty lists count (S-356), and the history keeps its page's; a list the resident clears on the sheet goes", async () => {
  const lists = { airwayTechniques: ["Endotracheal tube"], vascularAccess: ["Arterial line"] };
  const none = { ...givenPage(4).draft, airwayTechniques: [], vascularAccess: [] } as AcgmeCase;
  const filled = { ...givenPage(4), draft: { ...none, ...lists } as AcgmeCase };
  const of = (c: GasCase) => [(c.draft as ProcedureCase).airwayTechniques, (c.draft as ProcedureCase).vascularAccess];
  const s = await stores([], [none]);
  await both.addPages(s.cases, [filled], never);
  // S-356: the entry counts, for they may have been taken off it; the page shows the entry, and its history keeps them.
  const kept = "matched to your case log; this page had airway Endotracheal tube; lines Arterial line";
  assert.deepEqual([s.log.snapshot().data[0], of(s.work.snapshot().data[0])], [none, [[], []]]);
  assert.equal(s.work.snapshot().data[0].history.at(-1)!.added, kept);
  await both.confirmLogged(s.cases, s.log.snapshot().data[0], { ...none, asa: 3 } as AcgmeCase);
  assert.deepEqual([of(s.work.snapshot().data[0]), s.work.snapshot().data[0].history.at(-1)!.added], [[[], []], kept]);
  const t = await stores([filled], [filled.draft]);
  await both.confirmLogged(t.cases, filled.draft, { ...filled.draft, airwayTechniques: [] } as AcgmeCase);
  assert.deepEqual(of(t.work.snapshot().data[0]), [[], ["Arterial line"]]);
});

test("S-456: a Log case that lands while its page is being deleted leaves the row owing what nobody gave", async () => {
  const s = await stores([page], []);
  await Promise.all([
    saveToLog(s.cases, [page.id], now, "finish-later"),
    deleteCase(s.cases, page.id, now, never),
  ]);
  const rows = [...s.log.snapshot().data, ...s.trash.snapshot().data.map((t) => t.case)];
  assert.deepEqual([s.work.snapshot().data.length, rows.length], [0, 1]);
  assert.deepEqual(model.caseProblems(model.asGiven(rows[0])).sort(), ["ASA class", "Patient age band"]);
  assert.match(
    flat("app/(tabs)/plan/index.tsx"),
    /await filingStore\.load\(\); await removePage\(caseRecords, c\.id, maybeSent\);/,
  );
});

/* S-456, second review. */

const inUse = () => true; // submitted or filed on ACGME
/** Log case, the app closed before its second write (the page's): the row is in the log, the page is not marked logged. */
async function halfLogged(p: GasCase): Promise<Stores> {
  const { loggedAt: _, ...open } = p;
  return stores([open], [p.draft]);
}

test("S-456: a pasted plan re-opens the class over an answer; an older backup never settles it", async () => {
  // Answered 3 (or 65 or over) after the backup, then a plan that gives the old value asks "3 or 2?".
  const over = (field: "asa" | "ageBand", value: 3 | string, other: string): GasCase => ({
    ...givenPage(2), draft: { ...givenPage(2).draft, [field]: value } as AcgmeCase,
    asks: [{ field, question: "Which?", options: [String(value), other] }],
  });
  for (const [p, i, word, value] of [
    [over("asa", 3, "2"), 0, "ASA class", 3],
    [over("ageBand", "≥65 years", "12 to <65 years"), 2, "Patient age band", "≥65 years"],
  ] as const) {
    const old = givenPage(2).draft;
    // The older log over the page, on this phone or a new one: the later answer stays, and is still asked.
    const s = await stores([p], []);
    await both.addRows(s.cases, [old], never);
    const c = s.work.snapshot().data[0];
    assert.deepEqual([facts(c.draft)[i], ws.owed(c), offered(s)], [value, [word], 0]);
    assert.deepEqual(facts(s.log.snapshot().data[0]), facts(c.draft));
    // The other order: both were given, so it is asked.
    const t = await stores([], [old]);
    await both.addPages(t.cases, [p], never);
    assert.deepEqual([ws.owed(t.work.snapshot().data[0]), offered(t)], [[word], 0]);
    // The page deleted while asked, then the older plans, then Restore.
    const u = await stores([p], [p.draft]);
    await trashLogEntry(u.cases, p, now, never);
    await removePage(u.cases, p.id, never);
    await both.addPages(u.cases, [givenPage(1)], never);
    const back = u.work.snapshot().data[0];
    assert.deepEqual([facts(back.draft)[i], ws.owed(back)], [value, [word]]);
    await restoreLogged(u.cases, u.trash.snapshot().data[0], now);
    assert.deepEqual([facts(u.log.snapshot().data[0])[i], offered(u)], [value, 0]);
  }
});

test("S-456: a plan's question in place of Gas's own is still one nobody has answered", () => {
  const plan = {
    fields: {}, questions: [{ field: "asa", question: "ASA class?", options: ["2", "3"] }],
    prepare: [], setupIds: [], calculators: [], attendingPrefs: [],
  };
  const c = ws.withBuild(
    page, { kind: "built", dropped: [], merged: plan } as unknown as Parameters<typeof ws.withBuild>[1],
    "plan", now, checklistFor, (x) => x,
  );
  // So the row's 4 answers it; the placeholder 2 is never taken for an answer.
  const met = ws.pageMeetsRow(c, givenPage(4).draft, false);
  assert.deepEqual([facts(met.draft)[0], ws.openRequiredAsks(met)], [4, []]);
});

test("S-456: a submitted row never changes from a page that was not marked logged", async () => {
  const filed = givenPage(2).draft;
  const ask3 = (c: GasCase): GasCase => ({ ...c, asks: [{ field: "asa", question: "Which?", options: ["2", "3"] }] });
  const answer = (c: GasCase) => answerLogQuestion(ask3(c), "asa", ["3"], now);
  const routes: Record<string, (s: Stores) => Promise<unknown>> = {
    "the page's question or the log sheet": (s) => editCaseFields(s.cases, page.id, answer, ["asa"], inUse),
    "the wrap-up": (s) => both.editPages(s.cases, (v) => v.map(answer), inUse),
    "Log case, or Today's Log button": async (s) => {
      await s.work.update((v) => v.map(answer));
      const r = await saveToLog(s.cases, [page.id], now, "ready", () => true, inUse);
      assert.deepEqual(r.log, [filed], "and the log it reports is the one it wrote");
    },
    "Restore": async (s) => {
      await s.work.update((v) => v.map(answer));
      await deleteLogged(s.cases, s.log.snapshot().data[0], now, inUse);
      await restoreLogged(s.cases, s.trash.snapshot().data[0], now, inUse);
    },
    "its page deleted while the row is in Trash": async (s) => {
      await deleteLogged(s.cases, s.log.snapshot().data[0], now, inUse);
      await s.work.update((v) => v.map(answer));
      await trashLogEntry(s.cases, s.work.snapshot().data[0], now, inUse);
      await removePage(s.cases, page.id, inUse);
      await restoreLogged(s.cases, s.trash.snapshot().data[0], now, inUse);
    },
  };
  for (const [name, run] of Object.entries(routes)) {
    const s = await halfLogged(givenPage(2));
    assert.deepEqual(s.log.snapshot().data, [filed]);
    await run(s);
    assert.deepEqual(s.log.snapshot().data, [filed], name);
  }
  // Every screen that can reach such a row says which cases were sent.
  assert.match(flat("features/case/AskChoice.tsx"), /savedFields\(a\.field, before, after\), maybeSent, \)/);
  assert.match(flat("features/case/BoardAsks.tsx"), /Object\.keys\(hint\.patch\), maybeSent, \)/);
  assert.match(flat("features/LogFlow.tsx"), /undefined, maybeSent, \)\.finally/);
  for (const f of ["features/log/WrapUp.tsx", "features/log/LogTodayButton.tsx", "features/CaseList.tsx"])
    assert.match(flat(f), /await filingStore\.load\(\);.{0,900}maybeSent,? ?\)/, f);
});

test("S-456: older backups, then a delete or a Restore, never replace the newer answer in Trash", async () => {
  for (const last of ["delete", "restore"]) {
    const s = await stores([givenPage(1)], [givenPage(1).draft]);
    await editOn(s, page.id, "asa", "3");
    const remove = async () => {
      await trashLogEntry(s.cases, s.work.snapshot().data[0], later, never);
      await removePage(s.cases, page.id, never);
    };
    const later = new Date(now.getTime() + 60_000);
    await remove();
    // S-459: addRows skips a label in Trash; a phone that restored the older log before that has the row.
    await s.log.update((v) => [...v, givenPage(1).draft]);
    await both.addPages(s.cases, [givenPage(1)], never);
    await assert.rejects(
      last === "delete" ? remove() : restoreLogged(s.cases, s.trash.snapshot().data[0], later),
      /Both copies were kept/,
    );
    assert.deepEqual(s.trash.snapshot().data.map((t) => facts(t.case)[0]), [3], last);
    assert.deepEqual(s.log.snapshot().data.map((r) => facts(r)[0]), [1], last);
  }
});

test("S-456: Emergency turned on before the class was answered is kept when older plans meet the newer log", async () => {
  const older = asksAsa();
  const on = { ...older, draft: { ...older.draft, emergency: true } as AcgmeCase };
  const row = quick.asUnfinished({ ...on.draft, asa: undefined } as unknown as AcgmeCase);
  for (const pagesFirst of [true, false]) {
    const s = await stores(pagesFirst ? [older] : [], pagesFirst ? [] : [row]);
    if (pagesFirst) await both.addRows(s.cases, [row], never);
    else await both.addPages(s.cases, [older], never);
    await answerOn(s, page.id, "asa", "3");
    const all = [3, true, older.draft.ageBand];
    assert.deepEqual([facts(s.log.snapshot().data[0]), facts(s.work.snapshot().data[0].draft)], [all, all]);
  }
});

test("S-456: the class takes Emergency with it to a row a closed app left with the last answer", async () => {
  // "asa 4E": 4 was answered and only the row was written; then 3 is.
  const p = { ...asksAsa(), draft: { ...asksAsa().draft, procedure: "ex lap GA 70M asa 4E" } } as GasCase;
  const s = await stores([p], [{ ...p.draft, asa: 4, emergency: true } as AcgmeCase]);
  await answerOn(s, p.id, "asa", "3");
  assert.deepEqual(facts(s.work.snapshot().data[0].draft).slice(0, 2), [3, false]);
  assert.deepEqual(facts(s.log.snapshot().data[0]).slice(0, 2), [3, false]);
  // A filed row of a logged case takes the edited field alone.
  const filed = { ...givenPage(4).draft, emergency: true } as AcgmeCase;
  const t = await stores([givenPage(4)], [filed]);
  await editCaseFields(t.cases, page.id, (c) => changeLogAnswer(c, "asa", ["3"], now), ["asa"], inUse);
  assert.deepEqual(t.log.snapshot().data[0], { ...filed, asa: 3 });
});

/* S-456, third review. */

test("S-456: a disputed ASA 2 is still asked after an older plans backup, never settled by the older answer", async () => {
  // Logged at ASA 1 and backed up; changed to 2; a pasted plan said 3. The page is deleted and its row restored.
  const s = await stores([givenPage(1)], [givenPage(1).draft]);
  await editOn(s, page.id, "asa", "2");
  await s.work.update((v) => v.map((c) => ({ ...c, asks: [{ field: "asa", question: "Which?", options: ["2", "3"] }] }) as GasCase));
  const later = new Date(now.getTime() + 60_000);
  await trashLogEntry(s.cases, s.work.snapshot().data[0], later, never);
  await removePage(s.cases, page.id, never);
  await restoreLogged(s.cases, s.trash.snapshot().data[0], later);
  await both.addPages(s.cases, [givenPage(1)], never);
  assert.deepEqual(ws.openRequiredAsks(s.work.snapshot().data[0]), ["ASA class"]);
  assert.equal(offered(s), 0);
});

test("S-456: while the filing record cannot be read, a deleted page still leaves its row owing what nobody gave", async () => {
  // maybeSent then counts every case as sent.
  for (const inTrash of [false, true]) {
    const s = await stores([page], []);
    await saveToLog(s.cases, [page.id], now, "finish-later");
    const row = s.log.snapshot().data[0];
    if (inTrash) await deleteLogged(s.cases, row, now, inUse);
    await trashLogEntry(s.cases, s.work.snapshot().data[0], now, inUse);
    await removePage(s.cases, page.id, inUse);
    const left = inTrash ? s.trash.snapshot().data[0].case : s.log.snapshot().data[0];
    assert.deepEqual(model.caseProblems(model.asGiven(left)).sort(), ["ASA class", "Patient age band"], String(inTrash));
    assert.deepEqual({ ...left, reconcile: undefined }, { ...row, reconcile: undefined }, "no value changes");
  }
});
