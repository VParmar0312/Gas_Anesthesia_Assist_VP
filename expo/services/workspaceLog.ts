import { mustKnow, type Cases, type CasesNow } from "./caseChange";
import { finishDeletes, markLogged, meetsEntry, rowToTrash, unproven } from "./logTrash";
import { logCases } from "../content/caseNow";
import { ASKED, deriveStatus, neverGiven, pageAsRow, rowAsEdited, rowAsPage, stillOwing, timesLogged, type GasCase } from "../content/caseWorkspace";
import { wordFields, wordsOf, withWords, type WordField } from "../content/acgme/caseWords";
import { FINISH, notedFields, withoutAnswers, type AcgmeCase } from "../content/acgme/caseModel";
import { isByWord, isHeld, isSent, mayBeOffered, moreAdvanced, pressedMark } from "../content/acgme/filingStatus";
import { holdTwins } from "../content/acgme/migrate";
import { withWord } from "../content/acgme/onAcgme";
import { NO_ENTRY, purgeTrash, RESTORED_TO_LOG, sameOlder, WITHOUT_ENTRY, type Trashed } from "../content/acgme/trash";
import { asUnfinished, confirmDraft } from "../content/acgme/quickLog";
import { removedFromLog } from "../content/logFlow";
import { fixYears } from "../content/acgme/graduation";
import type { Residency } from "../content/acgme/pace";
import { mergeById } from "../content/workspaceBackup";
import { changeLogAnswer, savedFields, type LogField } from "../content/logQuestions";
import { joinAll, meet, oneCopy, withoutCopy } from "../content/oneSet";
import type { CaseLists } from "../content/storedCase";
import { isSample } from "../content/sample";
import { remember, respell, type Offer, type Pair } from "../content/acgme/spelling";
import { withoutSentWords } from "./respelled";
import type { StoreView } from "./store";

/** True for a case label that is, or may be, on ACGME (D-13). */
type Sent = (caseId: string) => boolean;

/** The page of a log row's case, by its label. */
const isPageOf = (row: AcgmeCase) => (c: GasCase) => c.draft.caseId === row.caseId;
const repeats = (ids: string[]) => new Set(ids.filter((id, i) => ids.indexOf(id) !== i));

/*
 * S-348: each action below is one `change`: it reads the lists as they are, never a render snapshot, and a case is saved
 * with its page, its log row and its Trash entry together, or not at all.
 */

/**
 * S-451, S-456: one tapped answer on a To finish row. When the case has a page, logged or not, the answer goes on the
 * page and the row together, so neither asks again; else, or when the page already says so, `done` replaces the row.
 */
export const answerLogged = (cases: Cases, done: AcgmeCase, field: LogField, value: string, now: Date): Promise<void> =>
  cases.change((lists) => {
    const answer = (c: GasCase) => changeLogAnswer(c, field, [value], now);
    const page = lists.pages.find(isPageOf(done));
    const next =
      page && !page.filedAt && answer(page) !== page
        ? withFields(lists, page.id, answer, (b, a) => savedFields(field, b, a), () => false)
        : { ...lists, log: lists.log.map((r) => (r.caseId === done.caseId ? done : r)) };
    return { next, result: undefined };
  });

/** What a screen says when a change was refused because the case is, or may be, on ACGME, or is not the one it showed. */
export const NOT_CHANGED = "Gas did not change this case: it was edited meanwhile, or it may be on ACGME already.";

/** S-358, S-523: false for a case that is, or may be, on ACGME (D-13), or while that is not known. */
function mayChange(lists: CasesNow, caseId: string, sent: Sent = () => false): boolean {
  mustKnow(lists, "filing", "pages");
  return mayBeOffered(lists.filing[caseId]) && !sent(caseId) && !lists.pages.some((c) => c.draft.caseId === caseId && c.filedAt);
}

/** S-456: the confirm sheet's Save. A case that has a page takes the same values there. S-523: its words only as writeWords. */
export const confirmLogged = (cases: Cases, original: AcgmeCase, edited: AcgmeCase): Promise<void> =>
  cases.change((lists) => {
    const page = isPageOf(edited);
    const words = (c: AcgmeCase) => JSON.stringify(wordFields.map((f) => wordsOf(c, f)));
    if (words(original) !== words(edited) && !mayChange(lists, edited.caseId)) throw Error(NOT_CHANGED);
    const log = confirmDraft(lists.log, original, edited);
    const saved = log.find((r) => r.caseId === edited.caseId)!;
    const pages = lists.pages.some(page)
      ? lists.pages.map((c) => (page(c) ? pageAsRow(c, saved, original) : c))
      : lists.pages;
    return { next: { ...lists, pages, log }, result: undefined };
  });

/** S-481: the lists without the Trash entries past their 30 days, which only the Log tab removed: they hold no case back. */
function withoutPast(lists: CasesNow, now: Date): CasesNow {
  const trash = purgeTrash(lists.trash, now);
  return trash.length === lists.trash.length ? lists : { ...lists, trash };
}

/**
 * S-456: adds log rows from a backup or a list, none over a row already here. One with a page here meets it
 * (oneSet.ts); one `sent` names is added as it is. S-541: its page is marked logged now too, so the case reads as sent
 * at once. With no page to meet only the log is used, so the log can be restored while the pages cannot be read. S-459:
 * one whose label is in Trash is skipped (`inTrash`), for the deleted copy can be the newer one. S-488: so is another
 * copy of an older case that is here, held if the skipped one may be on ACGME; but a finished one takes the place, and
 * the hold, of a copy here still to finish that has no page. One in Trash gives way to a copy that is finished or sent.
 * S-487: a page here that read Removed from log is logged again with its row.
 * S-353: `onAcgme` holds the labels the resident says are on ACGME; only a row added here takes their word.
 * S-585, S-686: `told` names the rows that say themselves what nobody has answered: those of a full backup with their page
 * in it. The phone it is of never knew more of any other than the log file it had it from.
 */
export const addRows = (cases: Cases, rows: AcgmeCase[], sent: Sent = () => false, onAcgme: readonly string[] = [], told: ReadonlySet<string> = new Set()) =>
  cases.change((stored) => {
    const lists = withoutPast(stored, new Date());
    const here = new Set(lists.log.map((r) => r.caseId));
    const deleted = new Set(lists.trash.map((t) => t.case.caseId).filter((id) => !here.has(id)));
    const twin = (r: AcgmeCase, among: AcgmeCase[]) => (here.has(r.caseId) ? undefined : among.find((x) => sameOlder(x, r)));
    const owes = (c: AcgmeCase) => !!c.reconcile?.length;
    const bins = lists.trash.map((t) => t.case);
    const binned = (r: AcgmeCase) => {
      const x = twin(r, lists.log) ? undefined : twin(r, bins);
      return deleted.has(r.caseId) || (!!x && !(owes(x) && !owes(r)) && (!sent(r.caseId) || sent(x.caseId)));
    };
    const wanted = rows.filter((r) => !binned(r));
    // Brought in and still to finish: no page, never sent.
    const unfinished = (x: AcgmeCase) => {
      const s = lists.filing[x.caseId];
      return owes(x) && (mayBeOffered(s) || isHeld(s)) && !lists.pages.some(isPageOf(x));
    };
    const replaced = new Map<AcgmeCase, AcgmeCase>();
    for (const r of wanted) {
      const x = owes(r) ? undefined : twin(r, lists.log);
      // Of two finished copies in one file, the sent one.
      if (x && unfinished(x) && (!replaced.has(x) || sent(r.caseId))) replaced.set(x, r);
    }
    const old = lists.log.filter((x) => !replaced.has(x));
    const instead = [...replaced.values()];
    const spare = (r: AcgmeCase) => !!twin(r, old) || instead.some((c) => c !== r && sameOlder(c, r));
    const twins = wanted.filter(spare);
    const { merged, added, kept } = mergeById(old, wanted.filter((r) => !spare(r)), (c) => c.caseId);
    const said = merged.slice(old.length).map((r) => r.caseId).filter((id) => onAcgme.includes(id));
    const now = holdTwins({ ...lists, log: old, filing: withWord(lists.filing, said, new Date()) }, rows, new Date());
    const filing = replaced.size ? { ...now } : now;
    for (const [x, r] of replaced) {
      const mine = filing[x.caseId];
      if (isHeld(mine)) filing[r.caseId] = moreAdvanced(filing[r.caseId], mine);
      delete filing[x.caseId];
    }
    const fresh = new Map(merged.slice(old.length).map((r) => [r.caseId, r]));
    const at = new Date();
    const met = lists.pages.map((c) => {
      const row = c.filedAt ? undefined : fresh.get(c.draft.caseId);
      if (!row) return c;
      if (unproven(lists, row.caseId)) return meet(c, row, at, { old: true }).page; // the entry stays as it is (D-13)
      const both = meet(c, row, at, sent(row.caseId) ? { sent: true } : { late: mayBeOffered(filing[row.caseId]), old: !told.has(row.caseId) });
      fresh.set(row.caseId, both.row);
      return both.page;
    });
    const log = merged.map((r) => fresh.get(r.caseId) ?? r);
    const back = (c: GasCase) => (fresh.has(c.draft.caseId) ? lists.pages.find((p) => p.id === c.id) : undefined);
    const next = met.some(back) ? withMarks({ ...lists, pages: met, log, filing }, new Date(), back) : { ...lists, log, filing };
    return { next, result: { added, kept: kept + twins.length, inTrash: rows.filter(binned).length } };
  });

/** S-456: a change to the case pages that also brings the log rows they already have in line, but never one `sent` names. */
export const editPages = (cases: Cases, change: (pages: GasCase[]) => GasCase[], sent: Sent = () => false): Promise<void> =>
  cases.change((lists) => ({ next: withPages(lists, change(lists.pages), sent), result: undefined }));

function withPages(lists: CasesNow, pages: GasCase[], sent: Sent): CasesNow {
  const changed = pages.filter((c) => !lists.pages.includes(c) && !c.filedAt);
  const synced = (r: AcgmeCase) => {
    const page = sent(r.caseId) ? undefined : changed.find(isPageOf(r));
    if (!page) return r;
    const was = lists.pages.find((c) => c.id === page.id);
    return was ? rowAsEdited(r, was, page) : rowAsPage(r, page);
  };
  return { ...lists, pages, log: mapped(lists.log, synced) };
}
/** The same list when nothing in it changes, so a list that cannot be read is not in the way of a change to another. */
const mapped = <T>(all: T[], to: (x: T) => T): T[] => (all.some((x) => to(x) !== x) ? all.map(to) : all);

function notLogged({ loggedAt: _, ...own }: GasCase, now: Date, added = WITHOUT_ENTRY): GasCase {
  const c = { ...own, history: [...own.history, { at: now.toISOString(), input: "manual" as const, added }] };
  return { ...c, status: deriveStatus(c) };
}

/** The page of a case whose row is in Trash: it takes that row's values and reads Removed from log, unless sent or filed. */
function meetsTrash(lists: CasesNow, c: GasCase, gone: Trashed, now: Date, sent: Sent): GasCase {
  const page = meetsEntry(lists, c, gone, now, sent);
  return page.filedAt || sent(page.draft.caseId) || removedFromLog(page) ? page : markLogged(page, undefined, now);
}

/** A page that comes to a log entry that is here: it takes the entry's values, and asks where the two differ unless the case was sent. */
const meetsRow = (lists: CasesNow, c: GasCase, row: AcgmeCase, now: Date, sent: Sent): GasCase =>
  meet(c, row, now, sent(row.caseId) && (c.filedAt || !unproven(lists, row.caseId)) ? { sent: true } : { old: true }).page;

/**
 * S-456: adds case pages from a backup, none over a page already here. One whose log row is here meets it
 * (oneSet.ts), or takes its values when `sent` names it. One whose row is in Trash takes that row's values: it was
 * deleted on this phone, after the backup. S-487: so it reads Removed from log, as it did after the delete, unless it was
 * sent or filed (D-13). S-536: a page logged on another phone whose row is nowhere here is not logged yet: it can be
 * logged from here, and the log's own backup marks it logged again. Without this it was To finish on Today and in no log.
 */
export const addPages = (cases: Cases, pages: GasCase[], sent: Sent = () => false) =>
  cases.change((stored) => {
    const now = new Date();
    const lists = withoutPast(stored, now);
    const withoutEntry = (c: GasCase) => c.loggedAt && !c.filedAt && !sent(c.draft.caseId) && !lists.unreadable.has("log");
    const { merged, added, kept } = mergeById(lists.pages, pages, (c) => c.id);
    const met = merged.map((c) => {
      if (lists.pages.includes(c)) return c;
      const row = lists.log.find((r) => isPageOf(r)(c));
      if (row) return meetsRow(lists, c, row, now, sent);
      const gone = lists.trash.find((t) => t.pageId === c.id || isPageOf(t.case)(c));
      if (!gone) return withoutEntry(c) ? notLogged(c, now) : c;
      return meetsTrash(lists, c, gone, now, sent);
    });
    const fresh = (c: GasCase) => (lists.pages.includes(c) ? undefined : pages.find((p) => p.id === c.id));
    // A page whose row is here is marked logged now, not at the next launch, so a sent case reads as sent.
    return { next: withMarks(withPages(lists, met, sent), now, fresh), result: { added, kept } };
  });

/**
 * Logs these cases: each gets its row, and its page is marked logged. A case already in the log gets no second row.
 * S-210: a case removed from the log and logged again (its page's own Log case) is logged as new: its old Trash entry
 * goes, so a later delete or Restore of that label never meets a stale copy. S-227: the entry is matched by the case's
 * own id too, so one deleted under a label since replaced goes with it. Only a case not logged and not filed is
 * logged here (logCases), so no filing record is touched. S-456: a row `sent` names stays as it is (D-13).
 * S-489: the old entry of every case logged here goes, also when its page came from a backup made before the delete.
 */
export const saveToLog = (
  cases: Cases,
  ids: string[],
  now: Date,
  intent: "ready" | "finish-later",
  keep?: (c: GasCase) => boolean,
  sent: Sent = () => false,
) =>
  cases.change((lists) => {
    const { pages, log: before } = lists;
    // S-178 fix pass 2: the ids `keep` refuses are not logged. It is asked of each case as stored now, so a write queued
    // after the caller's render is seen. An id with no case passes, as before (logCases skips it).
    const left = keep ? ids.filter((id) => pages.some((c) => c.id === id && !keep(c))) : [];
    const take = ids.filter((id) => !left.includes(id));
    const result = logCases(pages, before, take, now, sent);
    // An edit or cleanup can make a required field missing after the confirmation card was drawn. Abort the whole batch.
    if (intent !== "finish-later" && result.owed.length)
      throw Error("Some details are missing. Review the case or choose Finish later.");
    const logged = pages.filter((c, i) => result.cases[i] !== c);
    const old = lists.trash.filter((t) => logged.some((c) => t.pageId === c.id || t.case.caseId === c.draft.caseId));
    // The same list when nothing goes, so a Trash that cannot be read holds up only a case removed from the log.
    const trash = old.length || logged.some(removedFromLog) ? lists.trash.filter((t) => !old.includes(t)) : lists.trash;
    // D-13: logged from a page that did not read Removed from log, a sent row comes back from Trash as it was sent.
    const asSent = (r: AcgmeCase) =>
      before.includes(r) || !sent(r.caseId) || logged.some((c) => isPageOf(r)(c) && removedFromLog(c))
        ? r
        : old.find((t) => t.case.caseId === r.caseId)?.case ?? r;
    const log = old.length ? result.log.map(asSent) : result.log;
    // S-007 (stranger review, run 144): `before` is the log as this write found it, so a count line compares against
    // what was stored, not a render snapshot that may not have loaded yet.
    return { next: { ...lists, pages: result.cases, log, trash }, result: { ...result, log, before, left } };
  });

/**
 * S-252: a case that is in the log while its page still reads not logged is marked as saveToLog would have; the log is
 * only read. Gas closed between two writes could leave one, and still can on the old stores (ADR-007 §10). A case removed
 * from the log is left alone, and one given a new label no longer matches its old row. Filing receipts are kept by label
 * and never touched. S-356: a case whose page and row differ from before is brought together here too (joinAll), each in
 * its own write; one that Gas was closed before is brought together at the next launch. So is one the phone refused, and
 * nothing is said then: the resident changed nothing. So is a page marked logged with no log entry (withEntries), and one
 * here twice (onePage) or in a second record (withAside), and a case in two places (onePlace). S-561: a case sent just
 * before Gas closed drops its `respelled` here.
 */
export const finishLogged = (cases: Cases, now: Date): Promise<void> =>
  cases.change((lists) => {
    const once = onePage(withAside(lists, now), now);
    const known = firstMet(withEntries(onePlace(once, now), now), now, repeats(lists.pages.map((c) => c.id)));
    const marked = withMarks(known, now);
    const next = lists.unreadable.has("filing") ? marked : withoutSentWords(joinAll(marked, now));
    return { next, result: undefined, joined: !!lists.aside?.length, ...(marked === known ? { quiet: true } : {}) };
  });

/**
 * S-925: a case that came back from its files while its record could not be read is in two records, of which the lists show
 * the first. What was written on the page of the second goes on the first one's, in step with the log entry shown; with no
 * page there it comes in as one from a backup does. `joined`: the second record then gives its page up.
 */
function withAside(lists: CasesNow, now: Date): CasesNow {
  if (!lists.aside?.length) return lists;
  const sent = (id: string) => isSent(lists.filing[id]);
  const pages = [...lists.pages];
  for (const c of lists.aside) {
    const i = pages.findIndex((x) => x.id === c.id);
    const row = lists.log.find((r) => isPageOf(r)(c));
    if (i < 0) pages.push(row ? meetsRow(lists, c, row, now, sent) : c);
    else {
      const filedAt = pages[i].filedAt ?? c.filedAt;
      pages[i] = oneCopy(filedAt ? { ...pages[i], filedAt } : pages[i], c, now, sent(c.draft.caseId));
    }
  }
  return { ...lists, pages };
}

/**
 * S-744: a page that was never marked logged, or was here `twice`, and a log entry: one of the two came from a file while the
 * other could not be read. They first meet here, and nothing tells which class or band is right, so one that they say
 * otherwise is asked. Not of two kinds: no field of the one fits the other (S-356).
 */
function firstMet(lists: CasesNow, now: Date, twice: ReadonlySet<string>): CasesNow {
  if (lists.unreadable.has("filing")) return lists;
  let next = lists;
  for (const c of lists.pages) {
    if ((c.loggedAt && !twice.has(c.id)) || c.filedAt || removedFromLog(c) || isSent(lists.filing[c.draft.caseId])) continue;
    const row = lists.log.find((r) => isPageOf(r)(c));
    if (!row || row.kind !== c.draft.kind) continue;
    const both = meet(c, stillOwing(row, c), now, {});
    if ((both.page.asks?.length ?? 0) <= (c.asks?.length ?? 0)) continue;
    next = { ...next, pages: next.pages.map((x) => (x === c ? both.page : x)), log: next.log.map((r) => (r === row ? both.row : r)) };
  }
  return next;
}

/**
 * S-508: a case that could not be read at one launch and can at the next has its page twice when a backup brought it back
 * meanwhile. Only the first could be opened. The filed one stays, else the one with the later `updatedAt`, which Log case and a
 * restore set too: so what was written on the other goes on it (oneCopy).
 */
function onePage(lists: CasesNow, now: Date): CasesNow {
  const stays = new Map<string, GasCase>();
  for (const c of lists.pages) {
    const other = stays.get(c.id);
    const wins = !other || (!!c.filedAt === !!other.filedAt ? c.updatedAt > other.updatedAt : !!c.filedAt);
    const sent = isSent(lists.filing[c.draft.caseId]);
    stays.set(c.id, !other ? c : wins ? oneCopy(c, other, now, sent) : oneCopy(other, c, now, sent));
  }
  return stays.size === lists.pages.length ? lists : { ...lists, pages: [...stays.values()] };
}

/**
 * S-687: a case that came back from a file while its own record could not be read, and now reads again. In the log and in
 * Trash (`both`), the log entry counts: the deleted copy goes, and the page says what else it had. With no page to say it, a
 * copy that differs stays. A page Removed from log whose entry is in the log is logged again; of an ASA class or age band
 * that the two say otherwise nothing tells which is right, so it is asked. Of two copies of one older case in the log one
 * stays, the sent one or else a finished one, and the other goes to Trash; when that one may be on ACGME, the one that stays
 * is held (D-13). Neither is touched when both were sent, nor while another case cannot be read, for its receipt may be there.
 */
function onePlace(lists: CasesNow, now: Date): CasesNow {
  let next = lists;
  for (const label of lists.both ?? []) {
    const row = next.log.find((r) => r.caseId === label);
    const copy = next.trash.find((t) => t.case.caseId === label);
    if (!row || !copy) continue;
    const page = next.pages.find(isPageOf(row));
    if (!page && JSON.stringify(copy.case) !== JSON.stringify(row)) continue;
    const pages = mapped(next.pages, (c) => (c === page ? withoutCopy(c, row, copy.case, now) : c));
    next = { ...next, trash: next.trash.filter((t) => t !== copy), pages };
  }
  // The page can be as it was after the delete, and the entry come from the file. What the page still asks stays asked.
  const sent = (id: string) => isSent(lists.filing[id]);
  for (const c of lists.unreadable.has("trash") || lists.unreadable.has("filing") ? [] : next.pages.filter(removedFromLog)) {
    const row = next.log.find((r) => isPageOf(r)(c));
    if (!row || next.trash.some((t) => t.case.caseId === row.caseId)) continue;
    const both = c.filedAt || sent(row.caseId) ? { page: c, row } : meet(c, stillOwing(row, c), now, {});
    const page = markLogged(both.page, timesLogged(c)[0]?.at ?? now.toISOString(), now);
    next = { ...next, pages: next.pages.map((x) => (x === c ? page : x)), log: mapped(next.log, (r) => (r === row ? both.row : r)) };
  }
  if (!lists.whole) return next;
  const rank = (r: AcgmeCase) => (sent(r.caseId) ? 4 : 0) + (r.reconcile?.length ? 0 : 2) + (lists.pages.some(isPageOf(r)) ? 1 : 0);
  // Of two that say as much, the first stays.
  for (const r of lists.log.filter((c) => c.legacyId).reverse()) {
    const stays = next.log.find((x) => x !== r && sameOlder(x, r) && rank(x) >= rank(r));
    if (!stays || sent(r.caseId) || next.trash.some((t) => t.case.caseId === r.caseId)) continue;
    next = { ...rowToTrash(next, r, now, sent).next, filing: holdTwins({ ...next, log: [stays], trash: [] }, [r], now) };
  }
  return next;
}

/**
 * S-586, S-562: a page an earlier Gas left marked logged with no log entry. With the entry in Trash its delete is finished.
 * With none, a delete whose Trash entry is gone and a plans backup restored alone look the same: the page reads not
 * logged, and as nothing says it was never sent, it is held once logged again (D-13). Only when every case was read.
 * S-508: a page that Recovery brought back as it was before it was logged, with its row in Trash, reads Removed from log.
 */
function withEntries(lists: CasesNow, now: Date): CasesNow {
  if (!lists.whole) return lists;
  const sent = (id: string) => isSent(lists.filing[id]);
  const done = finishDeletes(lists, sent);
  const labels = new Set(done.log.map((r) => r.caseId));
  const deleted = (c: GasCase) => {
    const id = c.draft.caseId;
    if (c.loggedAt || c.filedAt || removedFromLog(c) || sent(id) || labels.has(id)) return c;
    const gone = done.trash.find((t) => t.case.caseId === id);
    // S-744: not the page that the delete saw, or it would say so; the entry can be a file's.
    return gone ? meetsTrash(done, c, { ...gone, loggedAt: undefined, case: stillOwing(gone.case, c) }, now, sent) : c;
  };
  const next = { ...done, pages: mapped(done.pages, deleted) };
  const alone = next.pages.filter((c) => c.loggedAt && !c.filedAt && !sent(c.draft.caseId) && !labels.has(c.draft.caseId));
  if (!alone.length) return next.pages === lists.pages ? lists : next;
  const held = (id: string) => ({ status: "held", heldAt: now.toISOString(), from: "restore", ...pressedMark(lists.filing[id]) }) as const;
  const unsure = alone.map((c) => c.draft.caseId).filter((id) => mayBeOffered(lists.filing[id]));
  return {
    ...next,
    pages: next.pages.map((c) => (alone.includes(c) ? notLogged(c, now, NO_ENTRY) : c)),
    filing: { ...next.filing, ...Object.fromEntries(unsure.map((id) => [id, held(id)])) },
  };
}

/**
 * `back`: a page whose row a backup brings back now, as it was before it met that row; it is marked too when it was removed
 * from the log. S-616: it keeps the time it was logged. S-685: one that no line says was logged, and that asked what nobody
 * gave, reads restored to the log: "logged; still owed: ASA class" would say that this Gas made the entry (asOwed).
 */
function withMarks(lists: CasesNow, now: Date, back: (c: GasCase) => GasCase | undefined = () => undefined): CaseLists {
  const labels = new Set(lists.log.map((r) => r.caseId));
  const unmarked = lists.pages.filter(
    (c) => !c.loggedAt && !c.filedAt && (!removedFromLog(c) || back(c)) && labels.has(c.draft.caseId),
  );
  // No write when there is nothing to finish, so the one-step backup keeps the last real change.
  if (!unmarked.length) return lists;
  const pages = logCases(lists.pages, lists.log, unmarked.map((c) => c.id), now).cases.map((c, i) => {
    const was = lists.pages[i];
    const came = c === was ? undefined : back(was);
    if (!came) return c;
    const [first] = timesLogged(was);
    if (first || !neverGiven(came).length) return { ...c, loggedAt: first?.at ?? c.loggedAt };
    return { ...c, history: [...was.history, { at: now.toISOString(), input: "manual" as const, added: RESTORED_TO_LOG }] };
  });
  return { ...lists, pages };
}

/**
 * S-244: marks a case "Not my case", or takes the mark off, and says whether it did. Only a case that is neither logged
 * nor filed, nor in the log, nor removed from it, is marked. Nothing else on the page changes, so Undo leaves it as it was.
 */
export const setNotMine = (cases: Cases, id: string, on: boolean): Promise<boolean> =>
  cases.change((lists) => {
    const c = lists.pages.find((x) => x.id === id);
    if (!c || c.loggedAt || c.filedAt || !!c.notMine === on) return { next: lists, result: false };
    if (on && (removedFromLog(c) || lists.log.some((x) => isPageOf(x)(c)))) return { next: lists, result: false };
    const { notMine: _, ...own } = c;
    const next: GasCase = on ? { ...own, notMine: true } : own;
    return { next: { ...lists, pages: lists.pages.map((x) => (x === c ? next : x)) }, result: true };
  });

/** S-252: runs finishLogged once, when the cases have loaded. Returns the unsubscribe. */
export function finishLoggedOnce(cases: Cases, now: () => Date = () => new Date()): () => void {
  let off = false;
  void cases
    .load()
    .then(() => (off ? undefined : finishLogged(cases, now())))
    .catch(() => {
      // The case stays as it was; its page can log it again without a second copy, and the next launch tries again.
    });
  return () => {
    off = true;
  };
}

/**
 * Only copy explicitly edited fields. A more recent unrelated log edit must survive. S-456: and what must never differ
 * (rowAsEdited), to any row the case has: a refused Log case or a restored backup leaves one before the page is logged.
 * The settled row of a logged page takes the edited fields only; so does the row of a logged case `sent` names (D-13).
 */
export const editCaseFields = (
  cases: Cases,
  id: string,
  change: (c: GasCase) => GasCase,
  /** The fields to copy, or how to name them from the stored case before and after the change. */
  fields: string[] | ((before: GasCase, after: GasCase) => string[]),
  sent: Sent = () => false,
): Promise<void> =>
  cases.change((lists) => ({ next: withFields(lists, id, change, fields, sent), result: undefined }));

/** S-356: a Finish note no longer names the class or band just answered; else its page would ask it again (oneSet.ts). */
function answeredNote(row: AcgmeCase, answered: string[]): AcgmeCase {
  const noted = notedFields(row.reconcile, FINISH);
  const still = noted.filter((n) => !answered.some((k) => (ASKED as Record<string, string>)[k] === n));
  if (still.length === noted.length) return row;
  const next = { ...asUnfinished(withoutAnswers(row, still)) };
  if (!next.reconcile?.length) delete next.reconcile;
  return next;
}

function withFields(
  lists: CasesNow,
  id: string,
  change: (c: GasCase) => GasCase,
  fields: string[] | ((before: GasCase, after: GasCase) => string[]),
  sent: Sent,
): CaseLists {
  mustKnow(lists, "pages");
  const c = lists.pages.find((x) => x.id === id);
  if (!c) return lists;
  const next = change(c);
  const copied = typeof fields === "function" ? fields(c, next) : fields;
  // The class takes Emergency with it, for a row a closed app left behind can still hold the last answer's; a sent
  // row takes the edited fields only.
  const patch = (r: AcgmeCase) =>
    Object.entries(next.draft).filter(
      ([key]) => copied.includes(key) || (key === "emergency" && copied.includes("asa") && !sent(r.caseId)),
    );
  // A new label parts the row from its page if only one of them is saved (the old stores), so the row itself says what
  // is owed.
  const parts = next.draft.caseId !== c.draft.caseId;
  const synced = (r: AcgmeCase) => {
    // An answer the page already shows still goes on a row that differs (a full disk can leave one). Never on a sent one,
    // which also takes nothing from a page that was not marked logged (D-13).
    if (!isPageOf(r)(c) || (sent(r.caseId) && (next === c || !c.loggedAt))) return r;
    const now = { ...r, ...Object.fromEntries(patch(r)) } as AcgmeCase;
    const edited = JSON.stringify(now) === JSON.stringify(r) ? r : now;
    const settled = sent(r.caseId) || (c.loggedAt && !r.reconcile?.length);
    return settled && !parts ? answeredNote(edited, copied) : rowAsEdited(edited, c, next, parts);
  };
  if (c.loggedAt && !c.filedAt && next !== c) mustKnow(lists, "log");
  // S-351: the resident's word is about the case, so it goes with the new label; without it the case would read as ready.
  // The old label keeps its own, for a copy in Trash can carry that label.
  const word = lists.filing[c.draft.caseId];
  return {
    ...lists,
    filing: parts && isByWord(word) ? { ...lists.filing, [next.draft.caseId]: word } : lists.filing,
    log: c.filedAt ? lists.log : mapped(lists.log, synced),
    pages: next === c ? lists.pages : lists.pages.map((x) => (x === c ? next : x)),
  };
}

/**
 * S-227: "Fix my year" on the log and on the case pages of the same cases, in one action, so a case deleted and logged
 * again keeps the corrected year. A case not in the log is not touched.
 */
export const fixLoggedYears = (cases: Cases, residency: Residency, now: Date): Promise<void> =>
  cases.change((lists) => {
    const log = fixYears(lists.log, residency);
    const years = new Map(log.filter((r) => r.date >= residency.start).map((r) => [r.caseId, r.yearInProgram]));
    const pages = lists.pages.map((c) => {
      const year = years.get(c.draft.caseId);
      return year && year !== c.draft.yearInProgram
        ? { ...c, draft: { ...c.draft, yearInProgram: year }, updatedAt: now.toISOString() }
        : c;
    });
    return { next: { ...lists, log, pages }, result: undefined };
  });

/**
 * S-358: writes ACGME's words on the case, its log row and its page together, and says whether it did. Refused inside the
 * write when the row is no longer the one the resident saw, or the case is a sample or is, or may be, on ACGME (D-13).
 */
export const writeSpellings = (cases: Cases, original: AcgmeCase, offers: Offer[], sent: Sent, now: Date): Promise<boolean> =>
  cases.change((lists) => {
    const page = isPageOf(original);
    if (!mayChange(lists, original.caseId, sent) || isSample(original) || !lists.log.includes(original))
      return { next: lists, result: false };
    const spelled = <T extends AcgmeCase>(c: T) => offers.reduce<T>(respell, c);
    const log = lists.log.map((r) => (r === original ? spelled(r) : r));
    const pages = lists.pages.some(page)
      ? lists.pages.map((c) => (page(c) ? { ...c, draft: spelled(c.draft), updatedAt: now.toISOString() } : c))
      : lists.pages;
    return { next: { ...lists, log, pages }, result: true };
  });

/**
 * S-523: the airway, line or monitor words the resident chose for a case, on its log row and its page together; none takes
 * them off. Says whether it did: a case that is, or may be, on ACGME is refused, as above.
 */
export const writeWords = (cases: Cases, caseId: string, field: WordField, words: readonly string[], sent: Sent, now: Date): Promise<boolean> =>
  cases.change((lists) => {
    const its = (c: AcgmeCase) => c.caseId === caseId;
    if (!mayChange(lists, caseId, sent) || !(lists.log.some(its) || lists.pages.some((c) => its(c.draft)))) return { next: lists, result: false };
    const log = mapped(lists.log, (r) => (its(r) ? withWords(r, field, words) : r));
    const pages = lists.pages.map((c) => {
      const draft = its(c.draft) ? withWords(c.draft, field, words) : c.draft;
      return draft === c.draft ? c : { ...c, draft, updatedAt: now.toISOString() };
    });
    return { next: { ...lists, log, pages }, result: true };
  });

/** S-358: the resident's tap on one offer: the write above, then the pair. If that cannot be saved the case keeps the word ("saved"). */
export async function takeSpelling(
  cases: Cases,
  pairs: StoreView<Pair[]>,
  original: AcgmeCase,
  offer: Offer,
  sent: Sent,
  now: Date,
): Promise<"refused" | "saved" | "remembered"> {
  if (!(await writeSpellings(cases, original, [offer], sent, now))) return "refused";
  const { pair } = offer;
  if (!pair) return "saved";
  return pairs.update((all) => remember(all, pair)).then(
    () => "remembered" as const,
    () => "saved" as const,
  );
}
