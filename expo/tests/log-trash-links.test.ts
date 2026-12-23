/**
 * S-227, S-228: delete, Restore and case linking. Synthetic cases only; the real stores and the app's own writes.
 * Each test fails on the code before these rows.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { Store } from "../services/store";
import { casesOver } from "../services/caseChange";
import { deleteLogged, RESTORE_CHANGED, restoreLogged } from "../services/logTrash";
import * as workspaceLog from "../services/workspaceLog";
import { isTrash, type Trashed } from "../content/acgme/trash";
import { readyToFile } from "../content/acgme/batch";
import { currentFilings } from "../content/acgme/currentFilings";
import { fieldMap, intendedValues } from "../content/acgme/fieldmap";
import { fingerprint, type FilingState } from "../content/acgme/filingStatus";
import { isAcgmeCases } from "../content/acgme/quickLog";
import type { AcgmeCase, ProcedureCase } from "../content/acgme/caseModel";
import { isGasCases, newCase, type GasCase } from "../content/caseWorkspace";
import { relabel } from "../content/logFlow";
import { changeLogAnswer, type ReopenField } from "../content/logQuestions";
import { weeklyReview } from "../content/weeklyReview";
import { todayView } from "../features/today/todayView";
import { fileText } from "./helpers/source";

const { editCaseFields, saveToLog } = workspaceLog;
const at = (hour: number) => new Date(Date.UTC(2026, 11, 13, hour));
const today = "2026-12-13";
const complete: ProcedureCase = {
  kind: "procedure",
  caseId: "G-7K3Q9",
  date: "2026-12-12",
  yearInProgram: 1,
  ageBand: "12 to <65 years",
  site: "Main OR",
  attending: "Attending A",
  asa: 2,
  emergency: false,
  anesthesia: ["General"],
  lifeThreatening: "None",
  difficultAirway: "None",
  airwayTechniques: [],
  vascularAccess: [],
  monitoring: [],
};
const gas = (id: string, patch: Partial<ProcedureCase> = {}) =>
  newCase(id, { ...complete, ...patch } as AcgmeCase, "manual", "x", at(0));

/** The three stores with `cases` in the workspace, those named in `logged` (all by default) also in the log. */
async function stores(cases: GasCase[], logged = cases.map((c) => c.id)) {
  const contents = new Map<string, string>();
  const kv = {
    getItem: async (k: string) => contents.get(k) ?? null,
    setItem: async (k: string, v: string) => void contents.set(k, v),
  };
  const work = new Store<GasCase[]>(kv, "work", cases, isGasCases);
  const log = new Store<AcgmeCase[]>(kv, "log", [], isAcgmeCases);
  const trash = new Store<Trashed[]>(kv, "trash", [], isTrash);
  await Promise.all([work.load(), log.load(), trash.load()]);
  const over = casesOver({ pages: work, log, trash });
  if (logged.length) await saveToLog(over, logged, at(1), "finish-later");
  const s = {
    work,
    log,
    trash,
    cases: over,
    rows: () => log.snapshot().data as ProcedureCase[],
    page: (id: string) => work.snapshot().data.find((c) => c.id === id)!,
    /** The Log tab's Delete, with the filing record's answer for the case. */
    remove: (sent: boolean) => deleteLogged(over, log.snapshot().data[0], at(2), () => sent),
    /** A field changed in the page's log sheet. */
    change: (id: string, field: ReopenField, value: string) =>
      editCaseFields(over, id, (c) => changeLogAnswer(c, field, [value], at(3)), [field]),
    restore: () => restoreLogged(over, trash.snapshot().data[0], at(5)),
    relog: (id: string) => saveToLog(over, [id], at(4), "ready"),
  };
  return s;
}
const receipt = (row: AcgmeCase): Record<string, FilingState> => ({
  [row.caseId]: {
    status: "filed",
    acgmeCaseNumber: "1",
    filedAt: at(1).toISOString(),
    mapVersion: fieldMap.version,
    fingerprint: fingerprint(intendedValues(row, fieldMap)),
  } as FilingState,
});

test("S-227 (ADR-001): a filed case edited after its delete is restored as changed since filing, never ready", async () => {
  const s = await stores([gas("c1")]);
  const receipts = receipt(s.rows()[0]);
  assert.equal(currentFilings(s.rows(), receipts)["G-7K3Q9"].status, "filed");
  // A value corrected on the log row alone, before the delete, is not a page edit.
  await s.log.update((rows) => rows.map((r) => ({ ...r, tags: ["M&M"] }) as AcgmeCase));
  const entry = await s.remove(true);
  assert.equal(entry?.loggedAt, undefined, "a sent case keeps its logged state");
  await s.change("c1", "asa", "3");
  await s.restore();
  assert.equal(s.rows().length, 1);
  assert.equal(s.rows()[0].asa, 3, "the row holds what the page shows");
  assert.deepEqual(s.rows()[0].tags, ["M&M"], "the row's own correction stays");
  const states = currentFilings(s.rows(), receipts);
  assert.equal(states["G-7K3Q9"].status, "changed");
  assert.deepEqual(readyToFile(s.rows(), states, new Map(), today), [], "not in Ready to file or Submit all");
  assert.deepEqual(s.trash.snapshot().data, []);
  assert.ok(s.page("c1").loggedAt);

  // With no edit the row comes back as it was, still filed.
  const same = await stores([gas("c1")]);
  await same.remove(true);
  await same.restore();
  assert.equal(currentFilings(same.rows(), receipts)["G-7K3Q9"].status, "filed");

  // Not sent, edited: refused as before, and nothing written.
  const open = await stores([gas("c1")]);
  await open.remove(false);
  await open.change("c1", "asa", "3");
  await assert.rejects(open.restore(), (e: Error) => e.message === RESTORE_CHANGED);
  assert.equal(open.rows().length, 0);
  assert.equal(open.trash.snapshot().data.length, 1);
});

test("S-227: deleted while the filing record is not known, the restored row still matches its page", async () => {
  const s = await stores([gas("c1")]);
  // features/CaseList.tsx: while filings load or cannot be read, every case counts as sent.
  await s.remove(true);
  await s.change("c1", "asa", "3");
  await s.change("c1", "site", "East OR");
  await s.restore();
  const page = s.page("c1").draft as ProcedureCase;
  assert.deepEqual([s.rows()[0].asa, s.rows()[0].site], [page.asa, page.site]);
  assert.deepEqual([page.asa, page.site], [3, "East OR"]);
  // The record then loads: filed, so changed; absent, so ready once, with the page's values.
  assert.equal(currentFilings(s.rows(), receipt(complete))["G-7K3Q9"].status, "changed");
  assert.equal(readyToFile(s.rows(), {}, new Map(), today).length, 1);
  // The new fields survive a read from disk; a damaged one is refused.
  const t = { case: complete, deletedAt: at(2).toISOString(), pageId: "c1", pageFields: { asa: "x" } };
  assert.ok(isTrash(JSON.parse(JSON.stringify([t]))));
  assert.ok(!isTrash([{ ...t, pageId: 5 }]) && !isTrash([{ ...t, pageFields: { asa: 5 } }]));
});

test("S-227: a case deleted from the log is not Today's next case or in the week's upcoming cases", async () => {
  const s = await stores(
    [
      gas("deleted", { date: today, procedure: "Deleted case" }),
      gas("room", { date: today, caseId: "G-8M4R2", procedure: "Case in the room" }),
    ],
    ["deleted"],
  );
  await s.remove(false);
  const work = s.work.snapshot().data;
  const view = todayView({ work, log: s.rows(), today, acgme: true });
  assert.deepEqual([view.hero, ...view.more].map((c) => c?.title), ["Case in the room"]);
  assert.deepEqual(weeklyReview(s.rows(), work, null, today).upcoming.map((c) => c.id), ["room"]);
});

test("S-228: a deleted case given a new Gas label keeps one Trash entry and one log row", async () => {
  const newLabel = (s: Awaited<ReturnType<typeof stores>>) =>
    editCaseFields(s.cases, "c1", (c) => relabel(c, ["OLD-1"], at(3)), ["caseId"]);
  const s = await stores([gas("c1", { caseId: "OLD-1" })]);
  await s.remove(false);
  await newLabel(s);
  // Restoring the old entry would put the case in the log under a label its page no longer has.
  await assert.rejects(s.restore(), (e: Error) => e.message === RESTORE_CHANGED);
  assert.equal(s.rows().length, 0);
  await s.relog("c1");
  assert.deepEqual(s.trash.snapshot().data, [], "the old label's entry goes when the case is logged again");
  assert.deepEqual(s.rows().map((r) => r.caseId), [s.page("c1").draft.caseId]);

  // The filing record not known at the delete: the page stays logged, and the row comes back under the new label.
  const kept = await stores([gas("c1", { caseId: "OLD-1" })]);
  await kept.remove(true);
  await newLabel(kept);
  await kept.restore();
  assert.deepEqual(kept.rows().map((r) => r.caseId), [kept.page("c1").draft.caseId]);
  assert.deepEqual(kept.trash.snapshot().data, []);
});

test("S-228: Fix my year corrects the case page too, so delete and log again keeps the year", async () => {
  const s = await stores([gas("c1"), gas("c2", { caseId: "G-8M4R2" })], ["c1"]);
  await workspaceLog.fixLoggedYears(s.cases, { start: "2025-07-01", years: 3 }, at(2));
  assert.equal(s.rows()[0].yearInProgram, 2);
  assert.equal(s.page("c1").draft.yearInProgram, 2);
  assert.ok(s.page("c1").loggedAt);
  assert.equal(s.page("c2").draft.yearInProgram, 1, "a case not in the log is left alone");
  await s.remove(false);
  await s.relog("c1");
  assert.deepEqual(s.rows().map((r) => r.yearInProgram), [2]);
  // The Log tab's button runs it.
  assert.match(
    fileText("features/LogNotices.tsx").replace(/\s+/g, " "),
    /title="Fix my year" subtle onPress=\{\(\) => void fixLoggedYears\(caseRecords, residency, new Date\(\)\) \}/,
  );
});

test("S-228: risk scores and calculators opened from a case page carry that case", () => {
  const src = fileText("features/case/CaseReading.tsx").replace(/\s+/g, " ");
  const pushes = src.match(/pathname: "\/tool\/\[id\]",.*?params: \{[^}]*\}/g) ?? [];
  assert.equal(pushes.length, 2);
  for (const p of pushes) assert.match(p, /, caseId: c\.id \}$/);
});
