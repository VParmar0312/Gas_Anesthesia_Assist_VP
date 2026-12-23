/**
 * W-16, D-35a: backups the resident can restore. "gas-workspace" holds the case records (W-02), My checklists (M-14) and
 * attending preferences (W-05), drug sets, plan templates and phrases (W-07), notes on references (B-31); "gas-acgme-cases" is the case log backup that Log → Export already writes (D-35).
 * Restoring merges and never overwrites: a record whose id is already on the phone is kept as it is on the phone, and
 * the count of such records is reported. Every record is checked by the same validators the stores use, so a damaged
 * or edited file is refused whole. All of it is de-identified text already (D-07); nothing here leaves the phone.
 */
import { AcgmeCase } from "./acgme/caseModel";
import { type FilingState, isFilingStates } from "./acgme/filingStatus";
import { isAcgmeCases } from "./acgme/quickLog";
import { GasCase, isGasCases } from "./caseWorkspace";
import { isMyChecklists, MyChecklist } from "./myChecklists";
import { AttendingPrefs, isAttendingPrefs, MAX_PREFS } from "./attendingPrefs";
import {
  DrugSet,
  isDrugSets,
  isPhrases,
  isPlanTemplates,
  Phrase,
  PlanTemplate,
} from "./planForm";
import { EntryNote, isEntryNotes } from "./entryNotes";
import { isSample } from "./sample";

export const WORKSPACE_FORMAT = "gas-workspace";

export function workspaceJson(
  cases: GasCase[],
  lists: MyChecklist[],
  prefs: AttendingPrefs[],
  now: Date,
  drugSets: DrugSet[] = [],
  planTemplates: PlanTemplate[] = [],
  phrases: Phrase[] = [],
  entryNotes: EntryNote[] = [],
): string {
  return JSON.stringify(
    {
      format: WORKSPACE_FORMAT,
      version: 1,
      exportedAt: now.toISOString(),
      // U3.7 (S-083): the welcome sample is never in a backup.
      cases: cases.filter((c) => !isSample(c.draft)),
      checklists: lists,
      attendingPreferences: prefs,
      drugSets,
      planTemplates,
      phrases,
      entryNotes,
    },
    null,
    2,
  );
}

/**
 * S-238: either backup with the filing receipts of the cases in it, so a restored case is not taken for one never sent.
 * Ready and missing-a-field are left out: a restore holds a case with no receipt. A file with receipts is version 2,
 * which an earlier Gas refuses whole rather than restore without them.
 */
export function withReceipts(json: string, states: Record<string, FilingState>): string {
  const file = JSON.parse(json) as { cases: (AcgmeCase | GasCase)[] };
  const filings: Record<string, FilingState> = {};
  for (const c of file.cases) {
    const id = "draft" in c ? c.draft.caseId : c.caseId;
    const s = states[id];
    if (s && s.status !== "ready" && s.status !== "draft") filings[id] = s;
  }
  return Object.keys(filings).length ? JSON.stringify({ ...file, version: 2, filings }, null, 2) : json;
}

/** `filings`: the receipts by case label; empty in a file from before S-238. */
export type Backup = { filings: Record<string, FilingState> } & (
  | {
      kind: "workspace";
      cases: GasCase[];
      checklists: MyChecklist[];
      prefs: AttendingPrefs[];
      drugSets: DrugSet[];
      planTemplates: PlanTemplate[];
      phrases: Phrase[];
      entryNotes: EntryNote[];
    }
  | { kind: "acgme"; cases: AcgmeCase[] }
);

/** Reads a pasted or opened backup; throws a plain-language error when the file is not one Gas can restore. */
export function readBackup(text: string): Backup {
  let v: Record<string, unknown>;
  try {
    v = JSON.parse(text);
  } catch {
    throw Error("This is not a Gas backup file (it is not JSON).");
  }
  if (!v || typeof v !== "object")
    throw Error("This is not a Gas backup file.");
  const read = v.version === 1 || v.version === 2;
  const filings = (read && v.filings) || {};
  if (!isFilingStates(filings))
    throw Error("The filing status in this backup is damaged.");
  if (v.format === WORKSPACE_FORMAT && read) {
    const cases = v.cases ?? [];
    const checklists = v.checklists ?? [];
    const prefs = v.attendingPreferences ?? [];
    const drugSets = v.drugSets ?? [];
    const planTemplates = v.planTemplates ?? [];
    const phrases = v.phrases ?? [];
    const entryNotes = v.entryNotes ?? [];
    if (!isGasCases(cases))
      throw Error("The cases in this backup are damaged.");
    if (!isMyChecklists(checklists))
      throw Error("The checklists in this backup are damaged.");
    if (!isAttendingPrefs(prefs))
      throw Error("The attending preferences in this backup are damaged.");
    if (!isDrugSets(drugSets))
      throw Error("The drug sets in this backup are damaged.");
    if (!isPlanTemplates(planTemplates))
      throw Error("The plan templates in this backup are damaged.");
    if (!isPhrases(phrases))
      throw Error("The phrases in this backup are damaged.");
    if (!isEntryNotes(entryNotes))
      throw Error("The notes in this backup are damaged.");
    return {
      kind: "workspace",
      filings,
      cases,
      checklists,
      prefs,
      drugSets,
      planTemplates,
      phrases,
      entryNotes,
    };
  }
  if (v.format === "gas-acgme-cases" && read) {
    if (!isAcgmeCases(v.cases))
      throw Error("The case log in this backup is damaged.");
    return { kind: "acgme", filings, cases: v.cases };
  }
  throw Error(
    "Unsupported backup. Gas restores its plans-and-checklists backup and its case log backup (JSON).",
  );
}

/** Adds the records whose id is not on the phone yet; records already here stay exactly as they are. */
export function mergeById<T>(
  have: T[],
  incoming: T[],
  id: (t: T) => string,
): { merged: T[]; added: number; kept: number } {
  const ids = new Set(have.map(id));
  const fresh = incoming.filter((t) => {
    const k = id(t);
    if (ids.has(k)) return false;
    ids.add(k);
    return true;
  });
  return {
    merged: [...have, ...fresh],
    added: fresh.length,
    kept: incoming.length - fresh.length,
  };
}

/** Attending preferences merge item by item (same attending, case-insensitive; no duplicate items). */
export function mergePrefs(
  have: AttendingPrefs[],
  incoming: AttendingPrefs[],
): { merged: AttendingPrefs[]; added: number } {
  let added = 0;
  const merged = have.map((p) => ({ ...p, items: [...p.items] }));
  for (const p of incoming) {
    const mine = merged.find(
      (m) => m.name.trim().toLowerCase() === p.name.trim().toLowerCase(),
    );
    if (!mine) {
      const items = [...new Set(p.items)].slice(0, MAX_PREFS);
      merged.push({ ...p, items });
      added += items.length;
      continue;
    }
    for (const i of p.items) {
      if (mine.items.length >= MAX_PREFS) break;
      if (mine.items.some((x) => x.toLowerCase() === i.toLowerCase())) continue;
      mine.items.push(i);
      added++;
    }
  }
  return { merged, added };
}
