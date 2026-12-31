/**
 * S-356: one set of ACGME details per logged case. A case's record holds them on its page and on its log row, so an older
 * Gas can still read it; every write keeps the two the same, whichever screen it came from (services/caseChange.ts), and
 * `joinAll` brings together those that differ from before. Pure functions.
 */
import { asGiven, FINISH, withListAnswers, withoutAnswers, type AcgmeCase } from "./acgme/caseModel";
import { isSent } from "./acgme/filingStatus";
import { asUnfinished } from "./acgme/quickLog";
import {
  ASKED,
  asOwed,
  CHECK_EMERGENCY,
  confirmAsks,
  deriveStatus,
  doubtAsGiven,
  FIELD_WORDS,
  neverGiven,
  openRequiredAsks,
  pageAsRow,
  pageMeetsRow,
  rowAsPage,
  type GasCase,
} from "./caseWorkspace";
import { applyPlanTemplate, type PlanForm } from "./planForm";
import { ofBoth } from "./planRead";
import type { CaseLists, Records, StoredCase } from "./storedCase";
import { dateTitle } from "../utils/dayTitle";

type Values = Record<string, unknown>;
/** Not details of the case: what its row still owes, and its link to the older log. */
const OWN = ["reconcile", "legacyId"];
const detailsOf = (c: AcgmeCase): Values =>
  Object.fromEntries(Object.entries(c).filter(([k, v]) => !OWN.includes(k) && v !== undefined));
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const blank = (v: unknown) =>
  v === undefined || (typeof v === "string" && !v.trim()) || (Array.isArray(v) && !v.length);
/** The same to a reader: the order of a list and a space at the end say nothing. */
const alike = (a: unknown, b: unknown) => {
  const plain = (v: unknown) => (Array.isArray(v) ? [...v].sort() : typeof v === "string" ? v.trim() : v);
  return same(plain(a), plain(b));
};
/** Whether two copies of a case say the same of it. */
export function sameDetails(a: AcgmeCase, b: AcgmeCase): boolean {
  const [x, y] = [detailsOf(a), detailsOf(b)];
  return Object.keys({ ...x, ...y }).every((k) => alike(x[k], y[k]));
}
const ASKS = ["asa", "ageBand"] as const;

/** In the log sheet's order. */
const WORDS: Record<string, string> = {
  date: "date",
  yearInProgram: "year in program",
  ageBand: "age band",
  asa: "ASA",
  pain: "pain entry",
  lifeThreatening: "life-threatening",
  difficultAirway: "difficult airway",
  ...FIELD_WORDS,
  note: "note",
  tags: "tags",
  complications: "complications",
};
/** The history line that keeps what the page said: "matched to your case log; this page had ASA 3E; site Main OR". */
export const MATCHED = "matched to your case log; this page had ";
function said(k: string, page: Values): string {
  const v = page[k];
  const words = Array.isArray(v) ? v.join(" + ") : k === "date" ? dateTitle(String(v)) : String(v);
  const more = k === "asa" && page.emergency ? "E" : k === "yearInProgram" && page.yearByHand === v ? ", chosen by you" : "";
  return `${WORDS[k]} ${words}${more}`;
}

/**
 * S-539: the site or attending that the newest such line names, for a case that still asks for it: an offer, never a value.
 * A name can hold a "; " itself, so what follows is part of it until another detail begins.
 */
export function pageHad(c: GasCase, k: "site" | "attending"): string | undefined {
  const line = [...c.history].reverse().find((h) => h.added.startsWith(MATCHED))?.added.slice(MATCHED.length) ?? "";
  const starts = (part: string) => Object.values(WORDS).some((w) => part.startsWith(`${w} `));
  const parts = line.split("; ").reduce<string[]>((all, p) => (all.length && !starts(p) ? [...all.slice(0, -1), `${all.at(-1)}; ${p}`] : [...all, p]), []);
  return parts.find((p) => p.startsWith(`${WORDS[k]} `))?.slice(WORDS[k].length + 1);
}

/** Nobody answered it on this page: what it holds there is Gas's own placeholder. */
const never = (c: GasCase, k: string) =>
  neverGiven(c).includes(k === "ageBand" ? "Patient age band" : k === "asa" || k === "emergency" ? "ASA class" : "");

type Pair = { page?: GasCase; row?: AcgmeCase };
/** `had`: the page as it came, when what it says was already laid beside the row; its history names those values. */
type How = { sent: boolean; at: string; had?: GasCase };

/**
 * One logged case in step, `was` being its page and row before the change. What the change set on the page, or answered
 * there, goes on the row, unless the case was sent (D-13); in all else the row counts, also where it is empty: the
 * resident may have taken that value off. A value of the page's that goes is named in its history. A question stays open
 * until it is answered, and what the row holds for one nobody answered is no detail yet: no screen shows it. A page and
 * row that were both here take only what the change touched: joinAll settles the rest.
 */
function matched(page: GasCase, row: AcgmeCase, was: Pair, { sent, at, had }: How): Required<Pair> {
  // No screen changes a case's kind, and the fields of two kinds do not go together.
  if (page.draft.kind !== row.kind) return { page, row };
  const [mine, its] = [detailsOf(page.draft), detailsOf(row)];
  const before = was.page && detailsOf(was.page.draft);
  const rowBefore = was.row && detailsOf(was.row);
  // Logged by this change over an entry that was here already (a refused Log case left it): the two first meet now.
  const both = before && rowBefore && (was.page!.loggedAt || was.page!.filedAt);
  const asks = page.asks ?? [];
  const asked = (c: GasCase | undefined, f: string) => !!c?.asks?.some((a) => a.field === f);
  // The answer can be the value that stood in its place, so the values alone do not tell. Emergency is said with the class.
  const answered = (k: string) => {
    const f = k === "emergency" ? "asa" : k;
    return asked(was.page, f) && !asked(page, f);
  };
  const set = (k: string) => !!before && (answered(k) || !same(before[k], mine[k]));
  const touched = (k: string) => !both || set(k) || !same(rowBefore[k], its[k]);
  const differ = Object.keys({ ...mine, ...its }).filter((k) => !same(mine[k], its[k]) && touched(k) && !never(page, k));
  // The rest the change itself set on the row.
  const old = differ.filter((k) => !rowBefore || same(rowBefore[k], its[k]));
  const taken = sent ? [] : old.filter(set);
  const put = (c: Values, keys: string[], from: Values) => {
    const next = { ...c };
    for (const k of keys)
      if (from[k] === undefined) delete next[k];
      else next[k] = from[k];
    return next as unknown as AcgmeCase;
  };

  const given = detailsOf(asGiven(row));
  // Of two that first meet, or of a sent entry that owes the answer itself and does not take the page's.
  const asksAgain = (f: string) => (answered(f) ? sent : !both);
  const more = confirmAsks(ASKS.filter((f) => f in its && blank(given[f]) && !asked(page, f) && asksAgain(f)));

  const own = had ? detailsOf(had.draft) : mine;
  const lost = (k: string) =>
    !alike(own[k], its[k]) && (had ? !never(had, k) : old.includes(k) && !taken.includes(k));
  const gone = Object.keys(WORDS).filter(
    (k) =>
      !blank(own[k]) &&
      (lost(k) ||
        (k === "asa" && lost("emergency")) ||
        (k === "yearInProgram" && own.yearByHand === own[k] && lost("yearByHand"))),
  );

  let nextPage = page;
  if (differ.length || more.length || gone.length) {
    nextPage = { ...page, draft: put({ ...page.draft }, differ.filter((k) => !taken.includes(k)), its) };
    if (more.length) nextPage.asks = [...asks, ...more];
    if (gone.length)
      nextPage.history = [...page.history, { at, input: "manual", added: MATCHED + gone.map((k) => said(k, own)).join("; ") }];
    nextPage.status = deriveStatus(nextPage);
  }
  let nextRow = taken.length ? put({ ...row }, taken, mine) : row;
  const noted = row.reconcile?.some((n) => n.startsWith(FINISH));
  if (!sent && noted && (taken.length || ASKS.some(answered))) {
    // Only the note: an answer that is asked again stays under its question (S-456).
    const { reconcile } = asUnfinished(withoutAnswers(nextRow, openRequiredAsks(nextPage)));
    const next = { ...nextRow };
    if (reconcile?.length) next.reconcile = reconcile;
    else delete next.reconcile;
    if (!same(next, row)) nextRow = next;
  }
  // S-535: a list's note says the class or band was not in the list, so it also says when the page has answered it.
  const now = detailsOf(asGiven(nextRow));
  const owing = sent ? [] : ASKS.filter((f) => set(f) && !asked(page, f) && f in its && blank(now[f]));
  if (owing.length && nextRow.reconcile)
    nextRow = { ...nextRow, reconcile: withListAnswers(nextRow.reconcile, owing.map((f) => ASKED[f])) };
  return { page: nextPage, row: nextRow };
}

/** The line for what a log file had and the page's own answer took the place of. */
export const KEPT = "kept what this page had; the restored log entry had ";

/**
 * A page and a log entry that a backup brought together. Whichever came first the entry counts and the history names what
 * the page had, as at launch. As before S-356, a site, attending or type the entry lacks comes from the page, and an ASA
 * class or age band given to both that differs is asked again (pageMeetsRow, rowAsPage). `sent`: the entry stays as it
 * is. `late`: the entry came to a page that was here and is not on ACGME. The page's class, band and year may be newer
 * than the file, so they count (S-239, S-456), and the history names what the entry had. The year goes with its date: when
 * the two dates differ, the entry's date and year both count. `old`: a Gas that noted no open question may have made the
 * entry, so a class or band the page still asks for is not answered by its placeholder (asOwed). S-439: one that the entry
 * says may not have been answered, and a page that is not `late` has otherwise, is asked too (doubtAsGiven).
 */
export function meet(page: GasCase, entry: AcgmeCase, now: Date, how: { sent?: boolean; late?: boolean; old?: boolean }): Required<Pair> {
  const { sent = false, late = false, old = false } = how;
  const owed = old ? asOwed(entry, page) : entry;
  const row = sent || late ? owed : doubtAsGiven(owed, page);
  const at = now.toISOString();
  const { yearInProgram, yearByHand } = page.draft;
  const { yearByHand: _, ...rest } = row;
  const its =
    late && page.draft.date === row.date && yearInProgram !== row.yearInProgram
      ? ({ ...rest, yearInProgram, ...(yearByHand ? { yearByHand } : {}) } as AcgmeCase)
      : row;
  const met = sent ? pageAsRow(page, its) : pageMeetsRow(page, its, !late);
  const next = matched(met, sent ? its : rowAsPage(its, met), {}, { sent, at, had: page });
  const [had, has] = [detailsOf(asGiven(row)), detailsOf(next.row)];
  const other = (k: string) => !blank(had[k]) && !alike(had[k], has[k]);
  const gone = ["yearInProgram", "ageBand", "asa"].filter((k) => other(k) || (k === "asa" && !blank(had.asa) && other("emergency")));
  if (!gone.length) return next;
  const line = { at, input: "manual" as const, added: KEPT + gone.map((k) => said(k, had)).join("; ") };
  return { ...next, page: { ...next.page, history: [...next.page.history, line] } };
}

/** Each logged page of `lists` that has a row, put through `join`; the same lists when nothing changes. */
function eachPair(lists: CaseLists, join: (page: GasCase, row: AcgmeCase) => Required<Pair>): CaseLists {
  const rows = new Map(lists.log.map((r) => [r.caseId, r]));
  const was = new Map(rows);
  const pages = lists.pages.map((page) => {
    const row = page.loggedAt || page.filedAt ? rows.get(page.draft.caseId) : undefined;
    if (!row) return page;
    const next = join(page, row);
    rows.set(row.caseId, next.row);
    return next.page;
  });
  const log = lists.log.map((r) => (was.get(r.caseId) === r ? rows.get(r.caseId)! : r));
  const other = (a: readonly unknown[], b: readonly unknown[]) => a.some((x, i) => x !== b[i]);
  const [toPages, toLog] = [other(pages, lists.pages), other(log, lists.log)];
  return toPages || toLog ? { ...lists, pages: toPages ? pages : lists.pages, log: toLog ? log : lists.log } : lists;
}
/** Filed by its own page's mark, or sent by the filing record. */
const wasSent = (page: GasCase, lists: CaseLists) => !!page.filedAt || isSent(lists.filing[page.draft.caseId]);

/** `next` with every case that this change touched in step. `hidden`: a label that may have been sent, out of sight. */
export function keepOneSet(base: CaseLists, next: CaseLists, now: Date, hidden: (label: string) => boolean = () => false): CaseLists {
  if (next.pages === base.pages && next.log === base.log) return next;
  const pages = new Map(base.pages.map((p) => [p.id, p]));
  const rows = new Map(base.log.map((r) => [r.caseId, r]));
  return eachPair(next, (page, row) => {
    const old = pages.get(page.id);
    const was = { page: old, row: rows.get(row.caseId) ?? (old && rows.get(old.draft.caseId)) };
    if (was.page === page && was.row === row) return { page, row };
    return matched(page, row, was, { sent: wasSent(page, next) || hidden(row.caseId), at: now.toISOString() });
  });
}

/**
 * Every logged case in step, for those that differ from before; run at launch. No log entry changes, so no count does,
 * and a second run finds nothing.
 */
export const joinAll = (lists: CaseLists, now: Date): CaseLists =>
  eachPair(lists, (page, row) => matched(page, row, {}, { sent: wasSent(page, lists), at: now.toISOString() }));

/** The details that `other` was given and `own` does not have, in words. */
const saidOnly = (other: Values, own: Values) =>
  Object.keys(WORDS)
    .filter((k) => !blank(other[k]) && (!alike(own[k], other[k]) || (k === "asa" && !alike(own.emergency, other.emergency))))
    .map((k) => said(k, other))
    .join("; ");
export const DELETED_COPY = "this case was in the log and in Trash; the copy in Trash had ";
/** S-687: the page of `row`, whose other copy goes from Trash: its history names what only that one had. */
export function withoutCopy(page: GasCase, row: AcgmeCase, copy: AcgmeCase, now: Date): GasCase {
  const had = saidOnly(detailsOf(asGiven(copy)), detailsOf(asGiven(row)));
  return had ? { ...page, history: [...page.history, { at: now.toISOString(), input: "manual", added: DELETED_COPY + had }] } : page;
}

export const TWICE = "this page was here twice; the other copy had ";
/** Both texts: one that goes on from the other, or else the lines that only the second has after the first. */
function bothTexts(a = "", b = ""): string | undefined {
  if (b.startsWith(a) || a.startsWith(b)) return (a.length > b.length ? a : b) || undefined;
  const have = a.split("\n");
  return [a, ...b.split("\n").filter((l) => !have.includes(l))].join("\n");
}
/**
 * S-508: one page of two copies of it. Nothing tells which one the resident wrote on last, so what they wrote on `goes`, its
 * notes, plan and checklist, is added to `stays`. The details of the case are those of `stays`; its history names the others,
 * with those that the history of `goes` names. An ASA class or age band given to both that differs is asked, unless the case
 * was `sent`. Joined once more, nothing is added.
 */
export function oneCopy(stays: GasCase, goes: GasCase, now: Date, sent = false): GasCase {
  const [own, other] = [detailsOf(stays.draft), detailsOf(goes.draft)];
  const differs = (k: string) => !alike(own[k], other[k]) || never(stays, k);
  const gone = Object.keys(WORDS).filter((k) => !blank(other[k]) && !never(goes, k) && (differs(k) || (k === "asa" && differs("emergency"))));
  const again = ASKS.filter((k) => !sent && !stays.filedAt && gone.includes(k) && !blank(own[k]) && !never(stays, k) && !stays.asks?.some((a) => a.field === k));
  const named = goes.history.filter((h) => [MATCHED, KEPT, DELETED_COPY, TWICE].some((x) => h.added.startsWith(x)));
  if (gone.length) named.push({ at: now.toISOString(), input: "manual", added: TWICE + gone.map((k) => said(k, other)).join("; ") });
  const news = named.filter((h) => !stays.history.some((x) => x.added === h.added));
  const [plan, had] = [stays.planForm, goes.planForm];
  const planRead = ofBoth(stays, goes);
  const sections = Object.keys({ ...plan?.notes, ...had?.notes }) as (keyof PlanForm["notes"])[];
  const next: GasCase = {
    ...stays,
    notes: bothTexts(stays.notes, goes.notes),
    planText: bothTexts(stays.planText, goes.planText),
    // S-760: planRead, where there is one, has the typed words too.
    typed: planRead === undefined ? (stays.typed ?? goes.typed) : undefined,
    planRead,
    planForm: plan && had
      ? { ...applyPlanTemplate(plan, { ...had, id: "", name: "" }, now), notes: Object.fromEntries(sections.map((s) => [s, bothTexts(plan.notes[s], had.notes[s]) ?? ""])) }
      : (plan ?? had),
    setupIds: [...new Set([...stays.setupIds, ...goes.setupIds])],
    checklist: [...stays.checklist, ...goes.checklist.filter((i) => !stays.checklist.some((x) => x.text === i.text))],
    history: [...stays.history, ...news],
    ...(again.length ? { asks: [...(stays.asks ?? []), ...confirmAsks(again).map((a) => (a.field === "asa" && differs("emergency") ? { ...a, question: CHECK_EMERGENCY } : a))] } : {}),
  };
  return { ...next, status: deriveStatus(next) };
}

/**
 * S-925: the second records whose page is joined to the one on screen (services/workspaceLog.ts): without the page, which
 * would be joined again at every launch and bring back what the resident deletes, and without a log or Trash entry that says
 * no more than that page or the entry on screen. Of a sent case an entry that differs may be the one that was sent, so it
 * stays set aside and named (D-13). The receipts stay.
 */
export function settledCopies(records: Records, twice: readonly number[], { log, trash, filing }: CaseLists): [number, StoredCase][] {
  return twice.flatMap((n): [number, StoredCase][] => {
    const { page, ...r } = records.get(n)!;
    if (!page) return [];
    const said = (c: AcgmeCase, shown: AcgmeCase | undefined) =>
      !!shown && (sameDetails(c, shown) || (!isSent(filing[c.caseId]) && sameDetails(c, page.value.draft)));
    if (r.log && said(r.log.value, log.find((c) => c.caseId === r.log!.value.caseId))) delete r.log;
    const deleted = r.deleted?.filter(({ value: { case: c } }) => !said(c, trash.find((t) => t.case.caseId === c.caseId)?.case));
    return [[n, { ...r, deleted: deleted?.length ? deleted : undefined }]];
  });
}
