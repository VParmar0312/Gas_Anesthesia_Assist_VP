/**
 * U6.6 (S-097): one file with everything a resident would lose with the phone, and what restores the part of it that
 * the two older backups do not hold. Nothing is sent anywhere: services/export.ts hands the file to the share sheet.
 */
import type { PlannedCase } from "../content/acgme/board";
import { isHeldWaiting, mayBeOffered, wasPressed } from "../content/acgme/filingStatus";
import { uniqueCaseId } from "../content/acgme/caseModel";
import { acgmeCasesJson } from "../content/acgme/exportCases";
import { type InboxItem, NOTE_LIMIT } from "../content/acgme/siriInbox";
import { stillInTrash } from "../content/acgme/trash";
import { givenCases, unsureCases as doubted } from "../content/caseWorkspace";
import { withTrainingDepth } from "../content/onboarding";
import { olderToShare } from "../content/cases";
import { addRotations, rotationsToShare } from "../content/rotations";
import { isSample, withoutSamples } from "../content/sample";
import { localDate } from "../content/serviceDay";
import { listOf, OLDER_NOT_ADDED, storageText } from "../content/storeHealth";
import { chooseUse } from "../content/useModes";
import { fullBackupJson, mergeById, workspaceJson, type BackupFile, type BackupRest } from "../content/workspaceBackup";
import {
  acgmeCaseStore,
  acgmeSpellingStore,
  allStores,
  attendingPrefsStore,
  boardStore,
  caseRecords,
  caseStore,
  drugSetStore,
  entryNoteStore,
  filingStore,
  myChecklistStore,
  phraseStore,
  planTemplateStore,
  preferencesStore,
  rotationStore,
  siriInboxStore,
  startingTotalsStore,
  targetStore,
  templateStore,
  trashStore,
  workspaceStore,
  type Preferences,
} from "./data";
import { exportText } from "./export";
import { feel } from "./haptics";
import { backupWithFilings, receiveFilings, receiveGone } from "./filingRestore";
import { asRead, type StoreView } from "./store";

/** Said wherever a full backup is made. */
export const BACKUP_NOTE =
  "The file is not encrypted. It holds your case log, plans, notes and settings: keep it somewhere private.";

/** S-360: said with a file made while there are remembered spellings (threat row T23 keeps them out of every backup). */
const SPELLINGS_STAY =
  "The ACGME spellings Gas remembers are not in this backup. On a new phone, preferences and checklists saved under your own word for an attending or site may not open on cases that have ACGME's word.";

/** The stores beside the case records that a backup holds. */
const OTHERS = [
  myChecklistStore,
  attendingPrefsStore,
  drugSetStore,
  planTemplateStore,
  phraseStore,
  entryNoteStore,
  caseStore,
  templateStore,
  rotationStore,
  targetStore,
  startingTotalsStore,
  boardStore,
  siriInboxStore,
  preferencesStore,
] as StoreView<unknown>[];
const unreadable = (stores: StoreView<unknown>[]) =>
  allStores.filter(({ store }) => stores.includes(store) && asRead(store).error).map(({ name }) => name);
/** Throws the reason when one of these stores cannot be read. */
function mustRead(...stores: unknown[]) {
  const names = unreadable(stores as StoreView<unknown>[]);
  if (names.length) throw Error(storageText(names, caseRecords.problems())!);
}
/** S-347: no file is made while the case log cannot be read, so an empty one never passes for a copy. Gives the reason. */
export const mustReadLog = () => mustRead(acgmeCaseStore);
/** S-467: the exports of the older cases alone: with these unreadable, such a file would pass for one of all cases. */
export const mustReadCases = () => mustRead(acgmeCaseStore, workspaceStore);

/** The board's cases that are nowhere else: not logged, not on a case page, not in Trash. */
function waitingOnBoard(board: PlannedCase[]): PlannedCase[] {
  const elsewhere = new Set([
    ...acgmeCaseStore.snapshot().data.map((c) => c.caseId),
    ...workspaceStore.snapshot().data.map((c) => c.draft.caseId),
    ...stillInTrash(trashStore.snapshot().data, new Date()).map((t) => t.case.caseId),
  ]);
  return board.filter((p) => !p.loggedAt && !elsewhere.has(p.draft.caseId));
}

/** S-488: the receipts of the cases that `labels` does not name, but for a hold on one that waited. S-666: one pressed and not sent keeps its mark. */
function receiptsAlone(labels: string[]): BackupRest["gone"] {
  const inFile = new Set(labels);
  return Object.fromEntries(Object.entries(filingStore.snapshot().data).filter(([id, s]) => !inFile.has(id) && (!mayBeOffered(s) || wasPressed(s)) && !isHeldWaiting(s)));
}

/** The backup, and what is not in it ("" when all is). */
export async function fullBackup(now: Date): Promise<{ json: string; left: string }> {
  await Promise.all([acgmeCaseStore, workspaceStore, trashStore, ...OTHERS].map((s) => s.load()));
  mustReadLog();
  // A store that cannot be read shows its starting value, which is empty.
  const data = <T>(store: StoreView<T>) => store.snapshot().data;
  const log = data(acgmeCaseStore);
  const pages = data(workspaceStore);
  // S-797: with sound pages an `error` says only why a recovery was refused, and what was given is known.
  const unsureCases = (rows: typeof log) => (workspaceStore.sound ? givenCases(rows, pages) : doubted(rows));
  const cases = await backupWithFilings(
    filingStore,
    acgmeCasesJson(log, now, workspaceStore.snapshot().error ? unsureCases(log) : givenCases(log, pages)),
    caseRecords.problems().unread.length,
  );
  const plans = await backupWithFilings(
    filingStore,
    workspaceJson(
      pages,
      data(myChecklistStore),
      data(attendingPrefsStore),
      now,
      data(drugSetStore),
      data(planTemplateStore),
      data(phraseStore),
      data(entryNoteStore),
    ),
  );
  await acgmeSpellingStore.load();
  // One that cannot be read shows none, but has some.
  const spelled = !!asRead(acgmeSpellingStore).error || data(acgmeSpellingStore).length > 0;
  const older = olderToShare(data(caseStore));
  const schedule = rotationsToShare(data(rotationStore));
  const names = unreadable([workspaceStore as StoreView<unknown>, ...OTHERS]);
  const others = names.length ? `Gas could not read your ${listOf(names)}, so this backup leaves that out.` : "";
  return {
    json: fullBackupJson(
      cases.json,
      plans.json,
      {
        olderCases: older.cases,
        templates: data(templateStore),
        rotations: schedule.rotations,
        targets: data(targetStore),
        startingTotals: data(startingTotalsStore) ?? undefined,
        board: waitingOnBoard(data(boardStore)),
        siri: data(siriInboxStore).map(({ caseId: _given, ...item }) => item),
        settings: { ...data(preferencesStore) },
        gone: receiptsAlone([...log, ...pages.map((c) => c.draft)].map((c) => c.caseId)),
      },
      now,
    ),
    left: [cases.left, older.left, schedule.left, others, spelled ? SPELLINGS_STAY : ""].filter(Boolean).join(" "),
  };
}

/**
 * Notes when the backup handed over was made. Preferences that cannot be read keep no date. Every backup comes here, after
 * the share sheet, so this is where it is felt (C3.2): once, and never for a sheet that was closed.
 */
export async function backedUp(at: Date): Promise<void> {
  if (!asRead(preferencesStore).error)
    await preferencesStore.update((p) => ({ ...p, lastExportAt: at.toISOString(), lastBackupAt: at.toISOString() }));
  feel("backupMade");
}

/** "Back up Gas": what could not be read ("" when nothing), or null when the share sheet was closed. */
export async function backUpGas(): Promise<string | null> {
  const at = new Date();
  const { json, left } = await fullBackup(at);
  if ((await exportText(`gas-backup-${localDate(at)}.json`, json)) === false) return null;
  await backedUp(at);
  return left;
}

/**
 * Before any part of a full backup is written: throws when a store it goes to, or Trash, cannot be read, or its settings
 * are not ones Gas can use. True when no case is on this phone yet, so the file's date is that of its last backup.
 */
export async function beforeFullRestore(file: BackupFile): Promise<boolean> {
  const stores = [acgmeCaseStore, workspaceStore, trashStore, filingStore, ...OTHERS];
  await Promise.all(stores.map((s) => s.load()));
  // S-490: nothing in Gas can mend v1.0.0's own cases, so they hold back only the older log (restoreRest).
  mustRead(...stores.filter((s) => !(s as StoreView<unknown>).notCopied));
  const data = { ...preferencesStore.snapshot().data, ...file.rest?.settings };
  if (!preferencesStore.reads(JSON.stringify({ version: 1, data })))
    throw Error("The settings in this backup are damaged.");
  return (
    !withoutSamples(acgmeCaseStore.snapshot().data).length &&
    workspaceStore.snapshot().data.every((c) => isSample(c.draft)) &&
    !boardStore.snapshot().data.length &&
    !siriInboxStore.snapshot().data.length
  );
}

/** Only what this phone does not have: a setting already made here stays. */
function withSettings(p: Preferences, s: Partial<Preferences>): Preferences {
  let next = { ...p, favorites: [...new Set([...p.favorites, ...(s.favorites ?? [])])] };
  for (const k of ["homeSite", "homeAttending", "institution", "emergencyContact", "concentrations"] as const)
    if (!p[k] && s[k]) next[k] = s[k];
  if (!p.residencyStart && s.residencyStart) {
    next.residencyStart = s.residencyStart;
    next.residencyYears = s.residencyYears ?? p.residencyYears;
  }
  // The training answers go together, on a phone that was never asked.
  if (!p.trainingAsked && s.trainingAsked) {
    next.trainingAsked = true;
    if (p.role === "resident" && s.role) next.role = s.role;
    if (!p.use && s.use) next = chooseUse(next, s.use);
  }
  const trained = next.role !== p.role || next.residencyStart !== p.residencyStart;
  return trained ? withTrainingDepth(next, localDate()) : next;
}

/**
 * The file's cases from the board and from Siri that this phone does not have. The phone the file is from can have sent
 * one after the backup, so each is held first, as a restored plan is (S-238); a Siri case gets its label here for that.
 * One logged from Siri since is known by its day and words. A row of the file's own log is another case, spoken alike:
 * the file lists this one as waiting beside it. And one row is one case, so it takes the place of one item only.
 */
async function holdWaiting({ board, siri }: BackupRest, inFile: ReadonlySet<string>, madeAt: number): Promise<{ board: PlannedCase[]; siri: InboxItem[] }> {
  const rows = [...acgmeCaseStore.snapshot().data, ...trashStore.snapshot().data.map((t) => t.case)];
  const onBoard = new Set(boardStore.snapshot().data.map((p) => p.draft.caseId));
  const inInbox = new Set(siriInboxStore.snapshot().data.map((i) => i.id));
  const planned = waitingOnBoard(board).filter((p) => !onBoard.has(p.draft.caseId));
  const labels = new Set([...rows, ...workspaceStore.snapshot().data.map((c) => c.draft)].map((c) => c.caseId));
  for (const id of [...onBoard, ...planned.map((p) => p.draft.caseId)]) labels.add(id);
  // Trash is not in the file, so one in Trash since before the file was made is another case too.
  const before = new Set(trashStore.snapshot().data.filter((t) => Date.parse(t.deletedAt) < madeAt).map((t) => t.case.caseId));
  const since = rows.filter((c) => !inFile.has(c.caseId) && !before.has(c.caseId));
  const loggedSince = (i: InboxItem) => {
    const at = since.findIndex((c) => c.date === i.capturedOn && c.note === i.clean.slice(0, NOTE_LIMIT));
    return at >= 0 && since.splice(at, 1).length > 0;
  };
  const spoken = siri
    .filter((i) => !inInbox.has(i.id) && !loggedSince(i))
    .map((i) => {
      const caseId = uniqueCaseId(labels);
      labels.add(caseId);
      return { ...i, caseId };
    });
  const cases = [...planned, ...spoken.map((i) => ({ draft: { caseId: i.caseId, date: i.capturedOn } }))];
  const stores = { filing: filingStore, log: acgmeCaseStore, workspace: workspaceStore, trash: trashStore };
  if (cases.length) await receiveFilings(stores, { kind: "workspace", filings: {}, cases, from: "waiting" }, new Date());
  return { board: planned, siri: spoken };
}

/** Adds what the two older backups do not hold; puts what was added in `said`. `newPhone`: beforeFullRestore's answer. */
export async function restoreRest({ parts, rest, exportedAt }: BackupFile, newPhone: boolean, said: string[]): Promise<void> {
  if (!rest) return;
  // Before the older log, so a stop between the two leaves receipts without cases, never a sent case that reads as new.
  await receiveGone({ filing: filingStore, log: acgmeCaseStore, workspace: workspaceStore, trash: trashStore }, rest.gone, new Date());
  /** No write when nothing is added, so the one-step copy keeps the last real change. */
  const add = async <T>(name: string, store: StoreView<T>, more: (have: T) => { merged: T; added: number }) => {
    const { added } = more(store.snapshot().data);
    if (!added) return;
    await store.update((v) => more(v).merged);
    said.push(`${name}: added ${added}.`);
  };
  if (caseStore.notCopied && asRead(caseStore).error) {
    if (rest.olderCases.length) said.push(OLDER_NOT_ADDED(rest.olderCases.length));
  } else await add("Older log", caseStore, (v) => mergeById(v, rest.olderCases, (c) => c.id));
  await add("Case templates", templateStore, (v) => mergeById(v, rest.templates, (t) => t.id));
  await add("Rotations", rotationStore, (v) => {
    const merged = addRotations(v, rest.rotations);
    return { merged, added: merged.length - v.length };
  });
  const inFile = new Set(parts.flatMap((p) => (p.kind === "acgme" ? p.cases.map((c) => c.caseId) : [])));
  const waiting = await holdWaiting(rest, inFile, Date.parse(exportedAt ?? "") || 0);
  await add("Tonight's board", boardStore, (v) => mergeById(v, waiting.board, (p) => p.draft.caseId));
  await add("Cases from Siri", siriInboxStore, (v) => mergeById(v, waiting.siri, (i) => i.id));
  await add("Case targets", targetStore, (v) => ({
    merged: { ...rest.targets, ...v },
    added: Object.keys(rest.targets).filter((k) => !(k in v)).length,
  }));
  // S-354: one as-of day goes with all the numbers, so the phone's own are kept whole.
  await add("ACGME totals", startingTotalsStore, (v) => ({
    merged: v ?? rest.startingTotals ?? null,
    added: v ? 0 : Object.keys(rest.startingTotals?.counts ?? {}).length,
  }));
  const settings = rest.settings as Partial<Preferences>;
  const made = exportedAt && newPhone && Number.isFinite(Date.parse(exportedAt)) ? new Date(exportedAt).toISOString() : undefined;
  const change = (p: Preferences): Preferences => ({
    ...withSettings(p, settings),
    ...(made && !(p.lastBackupAt && p.lastBackupAt > made) ? { lastBackupAt: made } : {}),
  });
  const before = preferencesStore.snapshot().data;
  if (JSON.stringify(change(before)) !== JSON.stringify(before)) await preferencesStore.update(change);
}
