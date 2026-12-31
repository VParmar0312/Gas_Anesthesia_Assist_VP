/**
 * S-238 (ADR-001, D-13): what a restore, a reset and "Restore previous" do to the filing record. A case Gas cannot tell
 * was never sent to ACGME is held: it is in no filing queue until a list read finds it or the resident says it is not
 * there. Nothing here ever makes a case ready.
 */
import { asRead, type StoreView } from "./store";
import type { AcgmeCase } from "../content/acgme/caseModel";
import { isBroughtAgain, isByWord, isHeld, isHeldWaiting, isSent, mayBeOffered, moreAdvanced, pressedMark, wasPressed, type FilingState } from "../content/acgme/filingStatus";
import { stillInTrash, type Trashed } from "../content/acgme/trash";
import type { GasCase } from "../content/caseWorkspace";
import { isSample } from "../content/sample";
import { localDate } from "../content/serviceDay";
import { notInFile } from "../content/storeHealth";
import { withReceipts, type Backup } from "../content/workspaceBackup";

type States = Record<string, FilingState>;
export type FilingStores = {
  filing: StoreView<States>;
  log: StoreView<AcgmeCase[]>;
  workspace: StoreView<GasCase[]>;
  trash: StoreView<Trashed[]>;
};

/** A case not logged yet, or its page: all that receiveFilings reads of it. */
type Waiting = { draft: Pick<AcgmeCase, "caseId" | "date" | "sample">; loggedAt?: string };
/** A backup's cases with their receipts. */
type Arriving = Pick<Backup, "filings"> & { logTo?: string } & ({ kind: "acgme"; cases: AcgmeCase[] } | { kind: "workspace"; cases: Waiting[]; from?: "waiting" });

/** Not logged and dated after today: it cannot be on ACGME yet, so there is nothing to check. */
const notYet = (page: Waiting, today: string) => !page.loggedAt && page.draft.date > today;

/**
 * Before a backup's cases are added: gives each arriving case its receipt from the file, or holds it. Written first, so
 * a stop between this and the cases leaves states without cases, never a ready case. A case already on the phone changes
 * only when the file's receipt says more (moreAdvanced). Returns how many logged cases it leaves to check.
 * S-589: with `logTo`, the day and time up to which a log file was read here ("" for none), a page logged by then whose
 * entry is not here was deleted from the log before that file was made, so it is not counted: no log file has it. So is
 * one logged no later than another page of its file whose entry is here.
 */
export async function receiveFilings(s: FilingStores, b: Arriving, now: Date): Promise<number> {
  await Promise.all([s.filing.load(), s.log.load(), s.workspace.load(), s.trash.load()]);
  if (asRead(s.filing).error || asRead(s.log).error)
    throw Error("Gas could not read the case log or its filing status. Recover it below, then restore the backup.");
  if (b.kind === "workspace" && asRead(s.workspace).error)
    throw Error("Gas could not read your cases. Recover them below, then restore the backup.");
  const rows = new Set([...s.log.snapshot().data, ...stillInTrash(s.trash.snapshot().data, now).map((t) => t.case)].map((c) => c.caseId));
  const logTo =
    b.kind === "workspace" && b.logTo !== undefined && rows.size
      ? b.cases.reduce((to, c) => (rows.has(c.draft.caseId) && (c.loggedAt ?? "") > to ? c.loggedAt! : to), b.logTo)
      : "";
  const here = new Set([
    ...rows,
    // A log row can arrive for a page that is here: the page alone does not say whether the case was sent.
    ...(b.kind === "workspace" ? s.workspace.snapshot().data.map((c) => c.draft.caseId) : []),
  ]);
  const today = localDate(now);
  const arriving =
    b.kind === "acgme"
      ? b.cases.filter((c) => !isSample(c)).map((c) => ({ id: c.caseId, logged: true, at: undefined, notYet: false }))
      : b.cases
          .filter((c) => !isSample(c.draft))
          .map((c) => ({ id: c.draft.caseId, logged: !!c.loggedAt, at: c.loggedAt, notYet: notYet(c, today) }));
  const from = (b.kind === "workspace" && b.from) || "restore";
  const plan = (states: States): States => {
    const next = { ...states };
    let changed = false;
    for (const a of arriving) {
      const mine = next[a.id];
      const receipt = b.filings[a.id];
      const sent = isSent(receipt) || isByWord(receipt);
      if (!sent && !wasPressed(receipt) && (mine || here.has(a.id) || a.notYet)) continue;
      const kept = moreAdvanced(
        mine,
        // S-655: of a case whose state is here, a file that says it was not sent tells only of the press. S-666: with no state
        // here a ready one stays ready, and one held there is held here.
        (mine || (here.has(a.id) && mayBeOffered(receipt))) && !sent ? { status: "ready", pressed: true } : sent || isBroughtAgain(receipt) ? receipt : { status: "held", heldAt: now.toISOString(), from, ...pressedMark(receipt) },
      );
      if (kept === mine) continue;
      next[a.id] = kept;
      changed = true;
    }
    return changed ? next : states;
  };
  if (plan(s.filing.snapshot().data) !== s.filing.snapshot().data) await s.filing.update(plan);
  const after = s.filing.snapshot().data;
  return arriving.filter((a) => a.logged && !(a.at && a.at <= logTo) && !here.has(a.id) && isHeld(after[a.id])).length;
}

/**
 * S-488: the receipts a full backup holds for cases that are not in it. One that says a case was sent wins here too. One
 * this phone did not know may be of an older case brought in here already, so those not sent yet are held, in Trash too.
 */
export async function receiveGone({ filing, log, trash, workspace }: FilingStores, gone: States, now: Date): Promise<void> {
  if (!Object.keys(gone).length) return;
  const cases = [...log.snapshot().data, ...stillInTrash(trash.snapshot().data, now).map((t) => t.case)];
  const here = new Set([...cases, ...workspace.snapshot().data.map((c) => c.draft)].map((c) => c.caseId));
  const plan = (states: States): States => {
    // S-655: of a case that is here, one not sent there tells only of the press. S-666: of another, a pressed one is held.
    const told = (id: string, s: FilingState): FilingState =>
      here.has(id) && (isHeld(s) || mayBeOffered(s))
        ? { status: "ready", pressed: true }
        : mayBeOffered(s) ? { status: "held", heldAt: now.toISOString(), from: "restore", ...pressedMark(s) } : s;
    const more = Object.entries(gone)
      .filter(([id, s]) => wasPressed(s) || (!mayBeOffered(s) && !(isHeld(s) && here.has(id))))
      .map(([id, s]): [string, FilingState] => [id, told(id, s)])
      .filter(([id, s]) => moreAdvanced(states[id], s) !== states[id]);
    if (!more.length) return states;
    const news = more.some(([id]) => !states[id] && !here.has(id));
    const older = news ? cases.filter((c) => c.legacyId && mayBeOffered(states[c.caseId])) : [];
    const held = (id: string): FilingState => ({ status: "held", heldAt: now.toISOString(), from: "older", ...pressedMark(states[id]) });
    return {
      ...states,
      ...Object.fromEntries(older.map((c) => [c.caseId, held(c.caseId)])),
      ...Object.fromEntries(more.map(([id, s]) => [id, moreAdvanced(states[id], s)])),
    };
  };
  if (plan(filing.snapshot().data) !== filing.snapshot().data) await filing.update(plan);
}

/** What "Restore previous" would bring back; nothing when there is none or it would refuse the damaged copy. */
async function previousOf<T>(store: StoreView<T>): Promise<T | undefined> {
  const raw = await store.previousRaw();
  return raw && store.reads(raw) ? JSON.parse(raw).data : undefined;
}

/**
 * Every case on this phone as held, with each one "Restore previous" can still bring back and each label the filing
 * records name: a case that returned without a state would read as ready. Refused while a store that names them cannot
 * be read.
 */
async function allHeld(s: FilingStores, now: Date): Promise<States> {
  await Promise.all([s.filing.load(), s.log.load(), s.workspace.load(), s.trash.load()]);
  if ([s.log, s.workspace, s.trash].some((store) => asRead<unknown>(store).error))
    throw Error("Gas could not read all your cases, so it cannot tell which to check on ACGME. Recover the cases first.");
  const today = localDate(now);
  const log = [...s.log.snapshot().data, ...((await previousOf(s.log)) ?? [])];
  const trash = [...s.trash.snapshot().data, ...((await previousOf(s.trash)) ?? [])];
  const pages = [...s.workspace.snapshot().data, ...((await previousOf(s.workspace)) ?? [])];
  const labels = [
    ...[...log, ...trash.map((t) => t.case)].filter((c) => !isSample(c)).map((c) => c.caseId),
    ...pages.filter((c) => !isSample(c.draft) && !notYet(c, today)).map((c) => c.draft.caseId),
    ...Object.keys({ ...s.filing.snapshot().data, ...(await previousOf(s.filing)) }),
  ];
  const was = { ...(asRead(s.filing).error ? await previousOf(s.filing) : {}), ...s.filing.snapshot().data };
  return Object.fromEntries(
    labels.map((id) => [id, isBroughtAgain(was[id]) || isHeldWaiting(was[id]) ? was[id] : ({ status: "held", heldAt: now.toISOString(), from: "reset", ...pressedMark(was[id]) } as const)]),
  );
}

/** "Reset ACGME filing status": an empty record would read as never filed, so every case is held instead. */
export async function resetFilings(s: FilingStores, now = new Date()): Promise<void> {
  await s.filing.recoverWith(await allHeld(s, now));
}

/**
 * "Restore previous ACGME filing status": the version before the last save knows less than the record it replaces, so
 * each case keeps the one that says more. With the record unreadable, a case with no sent receipt is held. The record is
 * taken as it is when it is replaced, so a receipt saved meanwhile stays (S-348).
 */
export async function previousFilings(s: FilingStores, now = new Date()): Promise<void> {
  await s.filing.load();
  if (!(await s.filing.previousRaw())) throw Error("No previous backup is available.");
  const old = await previousOf(s.filing);
  if (!old) throw Error("Backup is invalid.");
  const held = asRead(s.filing).error ? await allHeld(s, now) : {};
  await s.filing.recoverWith((states) => {
    const next = { ...held, ...states };
    for (const [id, state] of Object.entries(old)) next[id] = moreAdvanced(next[id], state);
    return next;
  });
}

/** The backup with its receipts, and what to say when the filing record, or some cases (`unread`), are left out. */
export async function backupWithFilings(
  filing: StoreView<States>,
  json: string,
  unread = 0,
): Promise<{ json: string; left: string }> {
  await filing.load();
  const { data, error } = asRead(filing);
  const missing = notInFile(unread, "backup");
  return error
    ? { json, left: `Your filing status could not be read, so it is not in this backup.${missing && ` ${missing}`}` }
    : { json: withReceipts(json, data), left: missing };
}
