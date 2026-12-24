/**
 * W-16, D-35a: backups the resident can restore. "gas-workspace" holds the case records (W-02), My checklists (M-14) and
 * attending preferences (W-05), drug sets, plan templates and phrases (W-07), notes on references (B-31); "gas-acgme-cases" is the case log backup that Log → Export already writes (D-35).
 * Restoring merges and never overwrites: a record whose id is already on the phone is kept as it is on the phone, and
 * the count of such records is reported. Every record is checked by the same validators the stores use, so a damaged
 * or edited file is refused whole. S-097: "gas-backup" is one file with both of these, whole, and what neither holds. All of it is de-identified text already (D-07); nothing here leaves the phone.
 */
import { AcgmeCase } from "./acgme/caseModel";
import { type FilingState, isBroughtAgain, isFilingStates, mayBeOffered, wasPressed } from "./acgme/filingStatus";
import { isAcgmeCases, isTemplates, type Template } from "./acgme/quickLog";
import { isStartingTotals, type StartingTotals } from "./acgme/startingTotals";
import { isTargets, type Targets } from "./acgme/targets";
import { isPlanned, type PlannedCase } from "./acgme/board";
import { type InboxItem, isInbox } from "./acgme/siriInbox";
import { isCases, type CaseRecord } from "./cases";
import { isRotations, type Rotation } from "./rotations";
import { deriveStatus, GasCase, isGasCases } from "./caseWorkspace";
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
 * Ready and missing-a-field are left out, but for one pressed once (S-655): a restore holds a case with no receipt. A file with receipts is version 2,
 * which an earlier Gas refuses whole rather than restore without them.
 */
export function withReceipts(json: string, states: Record<string, FilingState>): string {
  const file = JSON.parse(json) as { cases: (AcgmeCase | GasCase)[] };
  const filings: Record<string, FilingState> = {};
  for (const c of file.cases) {
    const id = "draft" in c ? c.draft.caseId : c.caseId;
    const s = states[id];
    if (!mayBeOffered(s) || wasPressed(s)) filings[id] = s;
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

const BACKUP_FORMAT = "gas-backup";
/** The preferences a backup holds. Not the look, the app lock, consent or the calendar, whose links are secrets. */
const SETTINGS = [
  "residencyStart",
  "residencyYears",
  "homeSite",
  "homeAttending",
  "institution",
  "emergencyContact",
  "concentrations",
  "favorites",
  "role",
  "use",
  "trainingAsked",
] as const;
/** What the two older files do not hold. */
export type BackupRest = {
  olderCases: CaseRecord[];
  templates: Template[];
  rotations: Rotation[];
  targets: Targets;
  /** S-354: left out when none were typed. A Gas from before it ignores them. */
  startingTotals?: StartingTotals;
  /** Cases that wait on the board or from Siri, and are nowhere else yet. */
  board: PlannedCase[];
  siri: InboxItem[];
  settings: Record<string, unknown>;
  /** S-488: receipts of cases that are not in the file (deleted here): an older case brought in again is then held. */
  gone: Record<string, FilingState>;
};

const pickSettings = (from: Record<string, unknown>) =>
  Object.fromEntries(SETTINGS.filter((k) => from[k] !== undefined).map((k) => [k, from[k]]));

/**
 * S-097: one backup from the case log backup and the plans backup (JSON, with their receipts) and the rest. The same
 * data gives the same text: a page's status is worked out as a restore does, and a held receipt is left out, for a
 * restore holds that case anyway and puts its own time on it.
 */
export function fullBackupJson(log: string, plans: string, rest: Partial<BackupRest>, now: Date): string {
  const part = (json: string) => {
    const file = JSON.parse(json);
    const sent = Object.entries((file.filings ?? {}) as Record<string, FilingState>).filter(([, s]) => s.status !== "held" || isBroughtAgain(s) || wasPressed(s));
    return { ...file, version: 2, filings: Object.fromEntries(sent) };
  };
  const pages = part(plans);
  return JSON.stringify({
    format: BACKUP_FORMAT,
    version: 1,
    exportedAt: now.toISOString(),
    log: part(log),
    plans: { ...pages, cases: (pages.cases as GasCase[]).map((c) => ({ ...c, status: deriveStatus(c) })) },
    ...rest,
    settings: pickSettings(rest.settings ?? {}),
  });
}

/** A backup file as the parts to restore, in order: the case log first, so that a plan finds its log entry here. */
export type BackupFile = { parts: Backup[]; rest?: BackupRest; exportedAt?: string };

/** S-097: reads any of the three backups. The whole file is checked before a part of it is given. */
export function readBackupFile(text: string): BackupFile {
  const v = parsed(text);
  const exportedAt = typeof v.exportedAt === "string" ? v.exportedAt : undefined;
  if (v.format !== BACKUP_FORMAT) return { parts: [backupIn(v)], exportedAt };
  if (v.version !== 1) throw Error("This backup was made by a newer Gas. Update Gas, then restore it.");
  const [log, plans] = [v.log, v.plans].map((p) => backupIn((p ?? {}) as Record<string, unknown>));
  if (log.kind !== "acgme" || plans.kind !== "workspace") throw Error("The cases in this backup are damaged.");
  const { olderCases = [], templates = [], rotations = [], targets = {}, startingTotals, board = [], siri = [], settings = {}, gone = {} } = v;
  if (!isCases(olderCases)) throw Error("The older case log in this backup is damaged.");
  if (!isTemplates(templates)) throw Error("The case templates in this backup are damaged.");
  if (!isRotations(rotations)) throw Error("The rotations in this backup are damaged.");
  if (!isTargets(targets)) throw Error("The case targets in this backup are damaged.");
  if (startingTotals !== undefined && !isStartingTotals(startingTotals)) throw Error("The ACGME totals in this backup are damaged.");
  if (!isPlanned(board)) throw Error("The cases on the board in this backup are damaged.");
  if (!isInbox(siri)) throw Error("The cases from Siri in this backup are damaged.");
  if (!isFilingStates(gone)) throw Error("The ACGME filing status in this backup is damaged.");
  if (!settings || typeof settings !== "object") throw Error("The settings in this backup are damaged.");
  return {
    parts: [log, plans],
    rest: { olderCases, templates, rotations, targets, startingTotals, board, siri, gone, settings: pickSettings(settings as Record<string, unknown>) },
    exportedAt,
  };
}

/** Reads a plans backup or a case log backup; throws a plain-language error when the file is not one Gas can restore. */
export const readBackup = (text: string): Backup => backupIn(parsed(text));

function parsed(text: string): Record<string, unknown> {
  let v: Record<string, unknown>;
  try {
    v = JSON.parse(text);
  } catch {
    throw Error("This is not a Gas backup file (it is not JSON).");
  }
  if (!v || typeof v !== "object")
    throw Error("This is not a Gas backup file.");
  return v;
}

function backupIn(v: Record<string, unknown>): Backup {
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
    "Unsupported backup. Gas restores its full backup, its plans-and-checklists backup and its case log backup (JSON).",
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
