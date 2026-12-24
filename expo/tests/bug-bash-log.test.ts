/**
 * Bug bash 1, the case log (S-093): each test reproduces one report, named by its ledger row, and fails on the code
 * before the fix. Synthetic cases only. New functions are read through the module, so on the old code each test fails
 * on its own instead of the whole file.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { Store } from "../services/store";
import * as caseImport from "../content/acgme/caseImport";
import { acgmeCasesCsv, credentialingHtml } from "../content/acgme/exportCases";
import * as quickLog from "../content/acgme/quickLog";
import * as trash from "../content/acgme/trash";
import * as logTrash from "../services/logTrash";
import { casesOver } from "../services/caseChange";
import { saveToLog } from "../services/workspaceLog";
import * as logLists from "../features/log/logListsModel";
import * as logQuestions from "../content/logQuestions";
import { confirmRows } from "../content/logFlow";
import * as rotations from "../content/rotations";
import { toFinish } from "../content/todayCases";
import { weeklyReview } from "../content/weeklyReview";
import { todayView } from "../features/today/todayView";
import { wrapUpValues } from "../features/log/wrapUpValues";
import { searchCases } from "../services/search";
import { scene, SCENE_KEYS } from "../content/devScenes";
import { minimumsCountedBy, type AcgmeCase, type PainCase, type ProcedureCase } from "../content/acgme/caseModel";
import type { FilingState } from "../content/acgme/filingStatus";
import type { PaceRow } from "../content/acgme/pace";
import { isGasCases, newCase, type GasCase } from "../content/caseWorkspace";
import { fileText } from "./helpers/source";

const flat = (p: string) => fileText(p).replace(/\s+/g, " ");
const now = new Date("2026-12-21T18:00:00Z");
const base: ProcedureCase = {
  kind: "procedure",
  caseId: "G-7K3Q9",
  date: "2026-12-18",
  yearInProgram: 2,
  ageBand: "≥65 years",
  site: "Main OR",
  attending: "Attending A",
  asa: 3,
  emergency: true,
  anesthesia: ["General"],
  category: "Cardiac with CPB",
  lifeThreatening: "Non-trauma",
  difficultAirway: "Anticipated",
  airwayTechniques: [],
  vascularAccess: [],
  monitoring: [],
};
const mk = (caseId: string, patch: Partial<ProcedureCase> = {}): ProcedureCase => ({ ...base, caseId, ...patch });
const gas = (id: string, draft: AcgmeCase, patch: Partial<GasCase> = {}): GasCase => ({
  ...newCase(id, draft, "manual", "x", now),
  ...patch,
});
const defaults = { yearInProgram: 1 as const, site: "Default site", attending: "Default attending" };
const filed = (filedAt: string): FilingState => ({
  status: "filed",
  acgmeCaseNumber: "1",
  filedAt,
  mapVersion: 1,
  fingerprint: "imported",
});

// B41 (S-299)
test("S-299: Gas's own CSV export of the demo log, read back into the same log, has 0 cases to add", () => {
  const log = JSON.parse(scene("demo", "2026-12-21")[SCENE_KEYS.cases]).data as AcgmeCase[];
  assert.ok(log.length >= 90);
  for (const withPrivate of [false, true]) {
    const { rows } = caseImport.readCaseList(acgmeCasesCsv(log, withPrivate), log, defaults);
    assert.equal(rows.length, log.length);
    assert.equal(rows.filter((r) => !r.skip).length, 0, "0 to add");
    assert.ok(rows.every((r) => (r.skip as string) === "in log"));
  }
});

test("S-299: an export read into an empty log keeps every column it wrote, the case ID first", () => {
  const pain: PainCase = {
    kind: "pain",
    caseId: "G-8M4R2",
    date: "2026-12-17",
    yearInProgram: 3,
    ageBand: "12 to <65 years",
    site: "Pain clinic",
    attending: "Attending B",
    pain: "New patient evaluation",
  };
  const cse = mk("G-9N5S3", {
    anesthesia: ["Combined spinal-epidural", "Peripheral nerve block, single shot"],
    category: "Cesarean section",
    procedure: 'Repeat "C-section", urgent',
    note: "=first line, with a comma\nsecond line",
    tags: ["M&M", "Teaching"],
    complications: ["Awareness", "Other"],
  });
  const log: AcgmeCase[] = [base, pain, cse];
  const { rows } = caseImport.readCaseList(acgmeCasesCsv(log, true), [], defaults);
  assert.equal(rows.length, 3);
  assert.ok(rows.every((r) => !r.skip));
  for (const c of log) {
    const back = rows.find((r) => r.draft.caseId === c.caseId)?.draft;
    assert.ok(back, `${c.caseId} keeps its ID`);
    // The CSV holds no filing record, so each added case waits under To finish to be checked against ACGME.
    assert.ok(back.reconcile?.length);
    assert.deepEqual({ ...back, reconcile: undefined }, { ...c, reconcile: undefined });
  }
  // An edited copy of the file: a case already here is skipped whatever its other cells say; a new one is added.
  const some = caseImport.readCaseList(acgmeCasesCsv(log), [{ ...base, asa: 1 }], defaults).rows;
  assert.deepEqual(some.map((r) => [r.draft.caseId, r.skip ?? null]), [
    ["G-8M4R2", null],
    ["G-7K3Q9", "in log"],
    ["G-9N5S3", null],
  ]);
});

test("S-299: the import says how many cases are already in the log", () => {
  assert.match(flat("features/CaseImport.tsx"), /already in your log/);
});

test("S-299: nothing written in a Gas file's to_confirm column is kept (D-07)", () => {
  // Synthetic identifiers: one the de-identifier knows by its cues, one it cannot know.
  for (const typed of ["Confirm with Mrs Jane Testname MRN 12345678 DOB 01/02/1950", "Jane Testname"]) {
    const file = acgmeCasesCsv([{ ...base, reconcile: [typed] }]);
    assert.ok(file.includes(typed));
    const { draft } = caseImport.readCaseList(file, [], defaults).rows[0];
    assert.equal(draft.caseId, base.caseId);
    for (const part of ["Jane", "Testname", "12345678", "1950"]) {
      assert.ok(!JSON.stringify(draft).includes(part), part);
      assert.ok(!acgmeCasesCsv([draft]).includes(part), `${part} in the next export`);
    }
    assert.equal(draft.reconcile?.length, 2, "it still says the case was not confirmed");
  }
  assert.equal(caseImport.readCaseList(acgmeCasesCsv([base]), [], defaults).rows[0].draft.reconcile?.length, 1);
});

test("S-299: a case in the Trash is not added again by an import, so it can still be restored and deleted", () => {
  const file = acgmeCasesCsv([base, mk("G-8M4R2")]);
  const gone = trash.moveToTrash([base], [], base.caseId, now);
  const inTrash = gone.trash.map((t) => t.case.caseId);
  const { rows } = caseImport.readCaseList(file, gone.cases, defaults, undefined, inTrash);
  assert.deepEqual(rows.map((r) => [r.draft.caseId, r.skip ?? null]), [["G-7K3Q9", "in trash"], ["G-8M4R2", null]]);
  const log = [...gone.cases, ...rows.filter((r) => !r.skip).map((r) => r.draft)];
  const back = trash.restoreFromTrash(log, gone.trash, base.caseId);
  assert.deepEqual(back.cases.map((c) => c.caseId), ["G-7K3Q9", "G-8M4R2"]);
  assert.equal(trash.moveToTrash(back.cases, back.trash, base.caseId, now).trash.length, 1);
  // Any other list: a new label is never one the Trash holds. The first label this random gives is taken there.
  const other = "Date,Procedure\n2026-12-18,Lap chole";
  const label = (taken: string[]) =>
    caseImport.readCaseList(other, [], defaults, () => 0.42, taken).rows[0].draft.caseId;
  assert.notEqual(label([label([])]), label([]));
  const screen = flat("features/CaseImport.tsx");
  assert.match(screen, /log = cases\) => readCaseList\( ?text, log, defaultsFrom\(log, localDate\(\)\), undefined, trash\.map\(\(t\) => t\.case\.caseId\), homeResidency\(\), pairs, order\)/);
  assert.match(screen, /in your Trash/);
});

test("S-299: a stray quote never hides the rows after it, even when a later cell is quoted", () => {
  assert.deepEqual(caseImport.splitRows('a,b\n1,"lap\n2,x\n3,"y"\n4,z'), [
    ["a", "b"],
    ["1", "lap"],
    ["2", "x"],
    ["3", "y"],
    ["4", "z"],
  ]);
  // A quoted cell with line breaks, a doubled quote or a space after it is still one cell.
  assert.deepEqual(caseImport.splitRows('a,b\r\n"one\ntwo, ""x""" ,2\r\n3,"4"\r\n'), [
    ["a", "b"],
    ['one\ntwo, "x"', "2"],
    ["3", "4"],
  ]);
});

const read = (file: string) => caseImport.readCaseList(file, [], defaults).rows;
const stored = (rows: ReturnType<typeof read>) => rows.filter((r) => !r.skip).map((r) => r.draft);
/** What is kept: the stored cases without their random IDs, and the CSV of them. */
const keptText = (rows: ReturnType<typeof read>) => {
  const cases = stored(rows).map((c) => ({ ...c, caseId: "" }));
  return JSON.stringify(cases) + acgmeCasesCsv(cases, true);
};
// Synthetic name; the site and the procedures share no word with it.
const NAME_PART = /Testname|Jane|\bJJ\b|1950/; // whole word: a random case ID may hold "JJ"

test("S-299: a quote or comma out of place in a name never puts a piece of it in another column", () => {
  const head = "Date,Patient name,Procedure,Site\n";
  for (const row of [
    '2026-12-01,"Testname, Jane "JJ"",Lap chole,Main OR',
    '2026-12-01,"Testname, Jane" Jr,Lap chole,Main OR',
    '2026-12-01,Jane "Testname, J",Lap chole,Main OR',
  ]) {
    const rows = read(head + row);
    assert.deepEqual(stored(rows).map((c) => [c.date, c.procedure, c.site]), [["2026-12-01", "Lap chole", "Main OR"]], row);
    assert.doesNotMatch(keptText(rows), NAME_PART);
  }
  // Rows Gas cannot line up are named by their line and hold nothing that was written in them; the next row is read.
  for (const row of [
    "2026-12-01,Testname, Jane,Lap chole,Main OR", // more cells than the header
    "2026-12-01,Testname, Jane,Lap chole", // a name split at its comma, and no site
    "2026-12-01,Testname, Jane", // too short to tell
    '2026-12-01,"Testname, Jane,Lap chole,Main OR', // never closed
    '2026-12-01,Testname, Jane,"Lap chole,Main OR', // the right number of cells, by accident
  ]) {
    const rows = read(`${head}${row}\n2026-12-02,"Testname, J",Knee scope,Main OR`);
    assert.deepEqual(rows.map((r) => [r.line, r.skip ?? null]), [[2, "not read"], [3, null]], row);
    assert.doesNotMatch(JSON.stringify(rows), NAME_PART, row);
  }
  // A cell left out or a name split at its comma, wherever the name or birth date column stands.
  for (const [columns, row] of [
    ["Date,Procedure,Site,Patient name", "2026-12-01,Lap chole,Testname"],
    ["Date,Procedure,Site,Patient name", "2026-12-01,Lap chole,Testname, Jane"],
    ["Date,Procedure,Attending,Patient name", "2026-12-01,Lap chole,Testname, Jane"],
    ["Date,Procedure,Site,Patient name", "2026-12-01,Testname, Jane"],
    ["Procedure,Date,date_of_birth", "2026-12-01,01/02/1950"],
    ["Procedure,patient_name,Date,Site,Attending", "Testname, Jane,2026-12-01,Main OR,Att A"],
  ]) {
    const rows = read(`${columns}\n${row}`);
    assert.deepEqual(rows.map((r) => r.skip), ["not read"], `${columns}: ${row}`);
    assert.doesNotMatch(JSON.stringify(rows), NAME_PART, row);
  }
  // A list written with a space after every comma, and a space inside quotes, are still read.
  assert.deepEqual(
    stored(read('Date, Procedure, Site, Patient name\n2026-12-01, Lap chole, Main OR, Testname\n2026-12-02,Knee scope," Main OR","Testname, J"')).map((c) => [c.procedure, c.site]),
    [["Lap chole", "Main OR"], ["Knee scope", "Main OR"]],
  );
  // With no name or other unread column a short row is still read, as before; one with too many cells is not.
  assert.deepEqual(read("Date,Procedure,Site\n2026-12-01,Lap chole\n2026-12-01,Lap chole,Main OR,x").map((r) => r.skip ?? null), [null, "not read"]);
  assert.match(flat("features/CaseImport.tsx"), /Not read: line \$\{r\.line\}/);
  assert.match(flat("features/CaseImport.tsx"), /\$\{unread\} not read/);
});

test("S-299: two neighbouring rows with a stray quote each are never joined into one case", () => {
  for (const file of [
    'Procedure,Attending,Date,MRN,Patient name\nKnee scope,"A, Att,2026-12-04,7654321,Jane Testname\nLap chole,A, Att",2026-12-08,1111111,Jane Doe',
    'Procedure,DOB,Date\nKnee scope,"Feb 2, 1950,2026-12-05\nLap chole,Feb 2, 1950",2026-12-08',
    // The first row has no date of its own to give it away.
    "Procedure,Attending,Date,MRN,Patient name\nKnee scope,\"A, Att,,7654321,Jane Testname\nLap chole,A, Att\",2026-12-08,1111111,Jane Doe",
    'Procedure,Patient name,Notes,ASA,Date\nKnee scope,Jane Testname,"ok, fine,2,\nLap chole,Jane Testname,ok, fine",2,2026-12-08',
  ]) {
    const rows = read(file);
    assert.deepEqual(rows.map((r) => [r.line, r.skip ?? null]), [[2, "not read"], [3, "not read"]], file);
    assert.doesNotMatch(JSON.stringify(rows), /Testname|Jane|7654321|1950|Knee|Lap/);
  }
  // A well-formed cell with line breaks is still one cell, a note with commas and a date in its text included.
  const list = 'Date,Patient name,Procedure,Notes\n2026-12-04,"Testname, Jane\nJJ","Lap\nchole","Stable, extubated\nseen 2026-12-05, home"\n2026-12-08,Jane,Knee scope,';
  assert.deepEqual(stored(read(list)).map((c) => [c.date, c.procedure]), [["2026-12-04", "Lap\nchole"], ["2026-12-08", "Knee scope"]]);
});

test("S-299: over 2,000 malformed rows no part of a dropped column is kept, and no row vanishes", () => {
  let seed = 299;
  const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const pick = <T,>(all: readonly T[]) => all[Math.floor(rnd() * all.length)];
  const names = ["Testname, Jane", 'Testname, Jane "JJ"', '"JJ" Testname', "Testname\nJane", 'Testname "JJ, K" Jane', "Jane Testname"];
  const heads = [
    ["Date", "Patient name", "Procedure", "Site"],
    ["Procedure", "Patient name", "Date", "Site"],
    ["Date", "Last name", "First name", "Procedure", "Site"],
    ["Date", "Procedure", "Site", "patient_name"],
    ["Date", "Name", "Procedure", "DOB", "Site"],
    ["Date", "Procedure", "Attending", "Patient name"],
    ["Procedure", "Date", "date_of_birth"],
    ["Procedure", "patient_name", "Date", "Site", "Attending"],
  ];
  const cell = (h: string) =>
    /^date$/i.test(h) ? pick(["2026-12-01", "12/2/2026"])
    : /proc/i.test(h) ? pick(["Lap chole", "Knee, left", '5" mass'])
    : /site/i.test(h) ? "Main OR"
    : /attending/i.test(h) ? "Att A"
    : /dob|birth/i.test(h) ? pick(["01/02/1950", "Feb 2, 1950"])
    : pick(names);
  const quote = (v: string) => pick([`"${v.replace(/"/g, '""')}"`, `"${v}"`, v]);
  const damage = (cells: string[]) => {
    // One cell left out, wherever it stands.
    if (rnd() < 0.3) {
      const out = pick(cells.map((_, i) => i));
      return cells.filter((_, i) => i !== out).join(",");
    }
    const row = cells.join(",");
    const at = Math.floor(rnd() * (row.length + 1));
    const next = row.indexOf('"', at);
    return pick([
      row.slice(0, at) + '"' + row.slice(at),
      next < 0 ? row + '"' : row.slice(0, next) + row.slice(next + 1),
      row.slice(0, row.lastIndexOf(",")),
      row.slice(0, at) + "\n" + row.slice(at),
    ]);
  };
  let malformed = 0;
  let kept = 0;
  while (malformed < 2000) {
    const head = pick(heads);
    const body = Array.from({ length: 4 }, () => damage(head.map(cell).map(quote)));
    malformed += body.length;
    const good = head.map((h) => (/^date$/i.test(h) ? "2026-12-09" : /proc/i.test(h) ? "Good row" : "x")).join(",");
    const file = [head.join(","), ...body, good].join("\n");
    const rows = read(file);
    kept += stored(rows).length;
    assert.doesNotMatch(keptText(rows), NAME_PART, file);
    // A row that starts with its date starts a row here too, read or named as not read.
    file.split("\n").forEach((l, i) => {
      if (/^(2026-12-01|12\/2\/2026),/.test(l) && head[0] === "Date")
        assert.ok(rows.some((r) => r.line === i + 1), `line ${i + 1} of\n${file}`);
    });
    assert.ok(rows.some((r) => r.line === file.split("\n").length), `the good last row of\n${file}`);
  }
  assert.ok(kept > 500, `${kept} rows still read`);
  // 2,000 more, in pairs: a quoted cell loses its closing quote in one row and its opening quote in the next, with the
  // date before or after it. Every row is read or named, and a case never takes its neighbour's date.
  const orders = [
    ["Procedure", "Attending", "Date", "MRN", "Patient name"],
    ["Procedure", "DOB", "Date"],
    ["Procedure", "Patient name", "Attending", "Date", "Site"],
    ["Patient name", "Procedure", "Site", "Date"],
    ["Date", "Procedure", "Attending", "Patient name"],
  ];
  for (let pair = 0; pair < 1000; pair++) {
    const head = pick(orders);
    const days = ["2026-12-04", "2026-12-08"];
    const row = (i: number) =>
      head.map((h) =>
        h === "Date" ? days[i]
        : h === "Procedure" ? `"Case${i}, left"`
        : h === "Attending" ? '"A, Att"'
        : h === "DOB" ? '"Feb 2, 1950"'
        : h === "Patient name" ? pick(['"Testname, Jane"', "Jane Testname"])
        : h === "MRN" ? "7654321"
        : "Main OR",
      );
    const at = pick(head.map((_, i) => i).filter((i) => row(0)[i].startsWith('"')));
    const [one, two] = [row(0), row(1)];
    one[at] = one[at].replace(/"$/, "");
    two[at] = two[at].replace(/^"/, "");
    const file = [head, one, two].map((r) => r.join(",")).join("\n");
    const rows = read(file);
    assert.deepEqual(rows.map((r) => r.line), [2, 3], file);
    assert.doesNotMatch(keptText(rows), /Testname|Jane|1950|7654321/, file);
    for (const c of stored(rows)) assert.equal(c.date, days[Number(/Case(\d)/.exec(c.procedure ?? "")?.[1])], file);
  }
});

test("S-299: an export read into an empty log and then read again adds 0 cases the second time", () => {
  const log = [base, mk("G-8M4R2", { note: 'one, "two"\nG-7K3Q9, 12, x', procedure: "Lap, open" })];
  const file = acgmeCasesCsv(log, true);
  const first = stored(read(file));
  assert.deepEqual(first.map((c) => c.caseId).sort(), ["G-7K3Q9", "G-8M4R2"]);
  assert.equal(first.find((c) => c.caseId === "G-8M4R2")?.note, log[1].note);
  const again = caseImport.readCaseList(file, first, defaults).rows;
  assert.deepEqual(again.map((r) => r.skip), ["in log", "in log"]);
});

test("S-299: an underscore in a header reads as a space, so an identifier is dropped however it is written", () => {
  for (const h of ["patient_name", "case_mrn", "date_of_birth", "case_name", "patient_location"])
    assert.equal(caseImport.classifyHeader(h), "dropped", h);
  assert.equal(caseImport.classifyHeader("age_band"), "age");
  assert.equal(caseImport.classifyHeader("procedure_name"), "procedure");
  assert.equal(caseImport.classifyHeader("attending_name"), "attending");
});

// B48 (S-306)
test("S-306: a Case ID column is never the procedure, and a combined spinal-epidural is one technique", () => {
  for (const h of ["Case ID", "case_id", "Case No.", "Case number", "Case #"])
    assert.equal(caseImport.classifyHeader(h), "ignored", h);
  assert.equal(caseImport.classifyHeader("Case"), "procedure");
  assert.equal(caseImport.classifyHeader("Case notes"), "procedure");
  const list = (anesthesia: string) =>
    caseImport.readCaseList(
      `Case ID,Date,Age,ASA,Procedure,Anesthesia,Attending,Site\n101,2026-11-02,34,2,Cesarean delivery,${anesthesia},Attending A,Main OR`,
      [],
      defaults,
    ).rows[0].draft as ProcedureCase;
  const c = list("Combined spinal-epidural");
  assert.equal(c.procedure, "Cesarean delivery");
  assert.equal(c.category, "Cesarean section");
  assert.deepEqual(c.anesthesia, ["Combined spinal-epidural"]);
  assert.deepEqual(list("Combined spinal epidural").anesthesia, ["Combined spinal-epidural"]);
  assert.deepEqual(list("General + Combined spinal-epidural").anesthesia, ["General", "Combined spinal-epidural"]);
  assert.deepEqual(list("Spinal; Epidural").anesthesia, ["Spinal", "Epidural"]);
});

// B05 (S-263)
async function stores(cases: GasCase[]) {
  const contents = new Map<string, string>();
  const kv = {
    getItem: async (k: string) => contents.get(k) ?? null,
    setItem: async (k: string, v: string) => void contents.set(k, v),
  };
  const work = new Store<GasCase[]>(kv, "work", cases, isGasCases);
  const log = new Store<AcgmeCase[]>(kv, "log", [], quickLog.isAcgmeCases);
  const bin = new Store<trash.Trashed[]>(kv, "trash", [], trash.isTrash);
  await Promise.all([work.load(), log.load(), bin.load()]);
  const over = casesOver({ pages: work, log, trash: bin });
  await saveToLog(over, cases.map((c) => c.id), now, "finish-later");
  return { work, log, bin, cases: over };
}

test("S-263: deleting a logged case from its page moves its log entry to the Trash in the same step", async () => {
  const s = await stores([gas("c1", base), gas("c2", mk("G-8M4R2"))]);
  await logTrash.trashLogEntry(s.cases, s.work.snapshot().data[0], now, () => false);
  await s.work.update((v) => v.filter((c) => c.id !== "c1"));
  assert.deepEqual(s.work.snapshot().data.map((c) => c.id), ["c2"]);
  assert.deepEqual(s.log.snapshot().data.map((c) => c.caseId), ["G-8M4R2"], "not in the log or Ready to file");
  assert.deepEqual(s.bin.snapshot().data.map((t) => t.case.caseId), ["G-7K3Q9"]);
  // The entry can be put back from the Trash.
  await logTrash.restoreLogged(s.cases, s.bin.snapshot().data[0], now);
  assert.deepEqual(s.log.snapshot().data.map((c) => c.caseId), ["G-7K3Q9", "G-8M4R2"]);
});

test("S-263: a submitted or filed case keeps its log entry, and the page says so before the delete", async () => {
  for (const [patch, sent] of [[{}, true], [{ filedAt: now.toISOString() }, false]] as const) {
    const s = await stores([gas("c1", base)]);
    if (Object.keys(patch).length) await s.work.update((v) => v.map((c) => ({ ...c, ...patch })));
    await logTrash.trashLogEntry(s.cases, s.work.snapshot().data[0], now, () => sent);
    assert.equal(s.log.snapshot().data.length, 1, "the log entry stays");
    assert.equal(s.bin.snapshot().data.length, 0);
  }
  const logged = gas("c1", base, { loggedAt: now.toISOString() });
  assert.match(logTrash.deleteCaseLine(logged, [base], () => true) ?? "", /log entry stays/);
  assert.match(logTrash.deleteCaseLine(logged, [base], () => false) ?? "", /Trash/);
  assert.equal(logTrash.deleteCaseLine(gas("c1", base), [], () => false), undefined, "not logged: no line");
  const page = flat("features/case/CaseHistory.tsx");
  assert.match(page, /await deleteCase\(caseRecords, c\.id, new Date\(\), maybeSent\);/);
  assert.match(page, /deleteCaseLine\(/);
});

// B44 (S-302)
test("S-302, S-397: a logged case can be corrected until it is submitted and once it is read on ACGME's list, from its Logged row and its filing screen", () => {
  const c = mk("G-7K3Q9");
  const offers = (status?: FilingState["status"], acgme = true, quick = true) =>
    logLists.offersEdit(c, { status }, acgme, quick);
  assert.equal(offers(undefined), true);
  assert.equal(offers("ready"), true);
  for (const s of ["filed", "changed", "byWord"] as const) assert.equal(offers(s), true, s);
  for (const s of ["submitted", "held"] as const) assert.equal(offers(s), false, s);
  assert.equal(logLists.offersEdit(c, null, true, true), false, "not while the filing record is unknown");
  assert.equal(logLists.offersEdit({ ...c, sample: true }, { status: undefined }, true, true), false);
  // The tap on the row is unchanged: it still opens the filing screen.
  assert.deepEqual(logLists.openTarget(c, { status: undefined }, true, true), { to: "file" });
  // A case with a page is corrected there, so page and log never differ; one without opens the confirm sheet.
  assert.equal(logLists.pageOf(c, [gas("p1", c, { loggedAt: now.toISOString() })])?.id, "p1");
  assert.equal(logLists.pageOf(c, [gas("p2", mk("G-8M4R2"))]), undefined);
  assert.match(flat("features/CaseList.tsx"), /title=\{`Edit \$\{c\.caseId\}`\}/);
  assert.match(flat("app/file/[id].tsx"), /title="Edit this case"/);
  assert.match(flat("features/log/quickLogState.ts"), /useLocalSearchParams<\{[^}]*edit\?: string;/);
});

// B45 (S-303)
test("S-303: a batch-logged case with details missing is under To finish on the Log tab, as Today and Weekly review count it", async () => {
  const s = await stores([gas("c1", mk("G-7K3Q9", { attending: "" })), gas("c2", mk("G-8M4R2"))]);
  const log = s.log.snapshot().data;
  const work = s.work.snapshot().data;
  assert.equal(log[0].reconcile, undefined, "the batch leaves no note");
  assert.deepEqual(logLists.toFinishCases(log, work, {}).map((c) => c.caseId), ["G-7K3Q9"]);
  assert.equal(logLists.toFinishCases(log, work, {}).length, toFinish(work, log, {}).length);
  assert.deepEqual(logLists.toFinishCases(log, work, { "G-7K3Q9": filed("2026-12-19T12:00:00Z") }), []);
  assert.deepEqual(logLists.toFinishCard(log[0]).owed, ["Attending"]);
  assert.match(flat("features/log/quickLogState.ts"), /toFinishCases\(cases, work, filing\.data\)/);
});

// B42 (S-300)
test("S-300: the log sheet opens category and life-threatening pathology, with one more row by default", () => {
  const plain = gas("c1", mk("G-7K3Q9", { category: undefined, lifeThreatening: "None" }));
  const labels = (c: GasCase) => confirmRows(c).map((r) => r.label);
  assert.deepEqual(labels(plain), ["Date", "Year in program", "Age band", "ASA", "Anesthesia", "Category", "Site", "Attending"]);
  const row = confirmRows(plain).find((r) => r.field === "category")!;
  assert.equal(row.missing, undefined, "neither is owed");
  // That one row asks both, with a category or without; life-threatening has its own row once it is set.
  assert.deepEqual(logQuestions.reopenFields("category"), ["category", "lifeThreatening"]);
  assert.deepEqual(logQuestions.reopenFields("asa"), ["asa"]);
  assert.match(flat("features/LogFlow.tsx"), /reopenFields\(editing\)/);
  const categorised = logQuestions.changeLogAnswer(plain, "category", ["Major vessel, open"], now);
  assert.deepEqual(labels(categorised), labels(plain));
  const q = logQuestions.reopenQuestion(plain, "lifeThreatening");
  assert.deepEqual(q?.options, ["None", "Trauma", "Non-trauma"]);
  const both = logQuestions.changeLogAnswer(categorised, "lifeThreatening", ["Non-trauma"], now);
  assert.deepEqual(labels(both).slice(5, 7), ["Category", "Life-threatening"]);
  assert.ok(minimumsCountedBy(both.draft).includes("life-threatening"));
  assert.ok(minimumsCountedBy(both.draft).includes("major-vessel"));
  assert.equal(confirmRows(both).find((r) => r.field === "lifeThreatening")?.value, "Non-trauma");
  // Set without a category, it still shows.
  const alone = logQuestions.changeLogAnswer(plain, "lifeThreatening", ["Trauma"], now);
  assert.equal(confirmRows(alone).find((r) => r.field === "lifeThreatening")?.value, "Trauma");
  // A wrong category can be taken off again, and a value the form does not have changes nothing.
  const off = logQuestions.changeLogAnswer(categorised, "category", ["No listed category"], now);
  assert.equal((off.draft as ProcedureCase).category, undefined);
  assert.ok("category" in off.draft, "the key stays, so the log row is cleared with the page (editCaseFields)");
  assert.equal(logQuestions.changeLogAnswer(plain, "lifeThreatening", ["Yes"], now), plain);
  // The wrap-up's values line still leaves out a category the case does not have.
  assert.ok(!wrapUpValues(plain).some((r) => r.field === "category"));
});

// B43 (S-301)
test("S-301: Preferences changes the residency start and length with the existing form, filled in from what is saved", () => {
  const prefs = flat("app/(tabs)/today/about.tsx");
  assert.match(prefs, /<ResidencyForm saved=\{residency\}/);
  assert.match(prefs, /"Change residency dates"/);
  const form = flat("features/TrainingSetup.tsx");
  assert.match(form, /useState\(saved\?\.start \?\? ""\)/);
  assert.match(form, /useState\(saved\?\.years === 4 \? "4 years" : "3 years"\)/);
});

// B10 (S-268) and B46 (S-304)
test("S-268: a case logged for later this week counts on Today as in Weekly review", () => {
  const log = [mk("G-7K3Q9", { date: "2026-12-22" }), mk("G-8M4R2", { date: "2026-12-20" })];
  const today = "2026-12-21";
  assert.equal(weeklyReview(log, [], null, today).logged, 1);
  assert.equal(todayView({ work: [], log, today, acgme: true }).week.logged, 1);
});

test("S-304: filed this week counts by the day a case was filed, on Today as in Weekly review", () => {
  const log = [
    mk("G-7K3Q9", { date: "2026-10-12" }),
    mk("G-8M4R2", { date: "2026-10-13" }),
    mk("G-9N5S3", { date: "2026-12-21" }),
  ];
  // Two October cases filed today, and a case of this week filed the Sunday before (local noon).
  const filing = {
    "G-7K3Q9": filed("2026-12-21T12:00:00"),
    "G-8M4R2": filed("2026-12-21T12:00:00"),
    "G-9N5S3": filed("2026-12-20T12:00:00"),
  };
  const week = todayView({ work: [], log, filing, today: "2026-12-21", acgme: true }).week;
  const review = weeklyReview(log, [], null, "2026-12-21", filing);
  assert.equal(review.filedThisWeek, 2);
  assert.deepEqual([week.logged, week.filed], [review.logged, review.filedThisWeek]);
});

// B47 (S-305)
test("S-305: a cut list says how many more there are", () => {
  const row = (n: number): PaceRow =>
    ({ id: `m${n}`, ruleId: `m${n}`, title: `Minimum ${n}`, status: "behind", behindBy: n, perMonth: 1 }) as PaceRow;
  const pace = (n: number) => weeklyReview([], [], Array.from({ length: n }, (_, i) => row(i)), "2026-12-21");
  assert.equal(pace(15).behind.length, 5);
  assert.equal(pace(15).behindMore, 10);
  assert.equal(pace(5).behindMore, 0);
  const review = flat("app/weekly-review.tsx");
  assert.match(review, /r\.behindMore > 0/);
  assert.match(review, /r\.toFinish\.length > 10/);
  assert.match(flat("features/LogNotices.tsx"), /mismatched\.length > 20/);
});

// B49 (S-307)
test("S-307: two imports that start the same day get different ids", () => {
  const ics = (name: string) =>
    `BEGIN:VEVENT\nSUMMARY:${name}\nDTSTART;VALUE=DATE:20261215\nDTEND;VALUE=DATE:20270111\nEND:VEVENT`;
  const ob = rotations.addRotations([], rotations.parseIcs(ics("OB anesthesia")).rotations);
  const both = rotations.addRotations(ob, rotations.parseIcs(ics("Cardiac")).rotations);
  assert.equal(both.length, 2);
  assert.equal(new Set(both.map((r) => r.id)).size, 2);
  assert.equal(both[0].id, ob[0].id, "a stored rotation keeps its id");
  assert.deepEqual(both.filter((r) => r.id !== both[1].id).map((r) => r.name), ["OB anesthesia"]);
  // The same rotation twice is still added once.
  assert.equal(rotations.addRotations(both, rotations.parseIcs(ics("Cardiac")).rotations).length, 2);
  assert.match(flat("app/(tabs)/log/rotations.tsx"), /addRotations\(v, rows\)/);
});

// B50 (S-308)
test("S-308: the rotation form refuses a date that does not exist and says so", () => {
  const page = flat("app/(tabs)/log/rotations.tsx");
  assert.match(page, /disabled=\{!loaded \|\| !validCaseDate\(yearStart\)\}/);
  assert.match(page, /!validCaseDate\(start\) \|\| !validCaseDate\(end\)/);
  assert.equal((page.match(/\{badDate\(/g) ?? []).length, 2, "one line for each form");
  // A calendar event with a day that does not exist is skipped, not a failed import.
  const r = rotations.parseIcs("BEGIN:VEVENT\nSUMMARY:X\nDTSTART;VALUE=DATE:20261301\nDTEND;VALUE=DATE:20261399\nEND:VEVENT");
  assert.deepEqual([r.rotations.length, r.skipped], [0, 1]);
});

// B51 (S-309)
test("S-309: a Logged card carries the year when it is not this one", () => {
  const when = (date: string) => logLists.loggedCard(mk("G-7K3Q9", { date }), undefined, false, true, "2026-12-21").when;
  assert.equal(when("2024-10-21"), "Mon 21 Oct 2024");
  assert.equal(when("2025-12-11"), "Thu 11 Dec 2025");
  assert.equal(when("2026-10-20"), "Tue 20 Oct");
});

// B52 (S-310)
test("S-310: a case is found by its day as the app writes it, and an exact date matches only that day", () => {
  const cases = ["2026-12-19", "2026-03-19", "2025-11-19", "2024-12-19"].map((date, i) =>
    mk(`G-AAAA${i + 2}`, { date, ageBand: "12 to <65 years", procedure: i === 1 ? "Decompression" : "Lap chole" }),
  );
  const find = (q: string) => searchCases(cases, q, (c) => ({ c, title: c.procedure ?? "" })).map((c) => c.date);
  assert.deepEqual(find("2026-12-19"), ["2026-12-19"]);
  assert.deepEqual(find("12/19/2026"), ["2026-12-19"]);
  assert.deepEqual(find("Sat 19 Dec 2026"), ["2026-12-19"]);
  assert.deepEqual(find("19 Dec"), ["2026-12-19", "2024-12-19"]);
  assert.deepEqual(find("Dec 2026"), ["2026-12-19"]);
  assert.deepEqual(find("lap chole 19 nov"), ["2025-11-19"]);
  assert.deepEqual(find("20 Dec"), []);
  // Words that only start like a month are not a date.
  assert.deepEqual(find("decompression"), ["2026-03-19"]);
});

// B53 (S-311)
test("S-311: the printable summary carries the phone's day, not the UTC day", () => {
  const zone = process.env.TZ;
  process.env.TZ = "America/Los_Angeles";
  try {
    // 19:34 on 21 December in Los Angeles is already 22 December in UTC.
    const html = credentialingHtml([base], [], new Date("2026-12-22T03:34:00Z"));
    assert.match(html, /exported 2026-12-21\./);
  } finally {
    if (zone === undefined) delete process.env.TZ;
    else process.env.TZ = zone;
  }
});

// B54 (S-312)
test("S-312: newest first lists the case saved last on a day before the earlier ones", () => {
  const a = mk("G-AAAA2");
  const b = mk("G-AAAA3");
  const c = mk("G-AAAA4", { date: "2026-12-17" });
  const log = [a, b, c];
  assert.deepEqual(quickLog.newestFirst(log).map((x) => x.caseId), ["G-AAAA3", "G-AAAA2", "G-AAAA4"]);
  assert.deepEqual(log, [a, b, c], "the stored list is not changed");
  assert.equal(quickLog.newestFirst(log)[0], quickLog.mostRecent(log));
  assert.match(flat("features/CaseList.tsx"), /newestFirst\(filterCases\(cases\.data, show\)\)/);
});

// B12 (S-270)
test("S-270: a restored case gets its place back, so the last case stays the last", () => {
  const [a, b, c] = ["G-AAAA2", "G-AAAA3", "G-AAAA4"].map((id) => mk(id));
  const ids = (list: AcgmeCase[]) => list.map((x) => x.caseId);
  const one = trash.moveToTrash([a, b, c], [], a.caseId, now);
  assert.deepEqual(ids(trash.restoreFromTrash(one.cases, one.trash, a.caseId).cases), ids([a, b, c]));
  // Any two deleted, restored in either order.
  for (const [x, y] of [[a, b], [b, a], [a, c], [c, a], [b, c], [c, b]])
    for (const order of [[x, y], [y, x]]) {
      let s = trash.moveToTrash([a, b, c], [], x.caseId, now);
      s = trash.moveToTrash(s.cases, s.trash, y.caseId, now);
      assert.ok(trash.isTrash(JSON.parse(JSON.stringify(s.trash))));
      for (const r of order) s = trash.restoreFromTrash(s.cases, s.trash, r.caseId);
      assert.deepEqual(ids(s.cases), ids([a, b, c]), `deleted ${x.caseId}, ${y.caseId}; restored ${ids(order)}`);
    }
  // Trash deleted for good after 30 days moves the places left behind it back.
  const first = trash.moveToTrash([a, b, c], [], a.caseId, new Date("2026-11-20T18:00:00Z"));
  const both = trash.moveToTrash(first.cases, first.trash, b.caseId, new Date("2026-12-20T18:00:00Z"));
  const kept = trash.purgeTrash(both.trash, now);
  assert.deepEqual(ids(kept.map((t) => t.case)), ids([b]));
  const back = trash.restoreFromTrash(both.cases, kept, b.caseId).cases;
  assert.deepEqual(ids(back), ids([b, c]));
  assert.equal(quickLog.mostRecent(back)?.caseId, c.caseId);
  // An entry deleted before this change has no place and goes to the end, as before.
  assert.deepEqual(ids(trash.restoreFromTrash([b, c], [{ case: a, deletedAt: now.toISOString() }], a.caseId).cases), ids([b, c, a]));
  assert.ok(!trash.isTrash([{ case: a, deletedAt: now.toISOString(), place: "0" }]));
});
