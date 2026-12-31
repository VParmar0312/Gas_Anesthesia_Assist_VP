/**
 * W-02: the case record (ops/design/CASE-WORKSPACE.md §3). One on-device record per case that every input enriches:
 * the procedure and its setup checklists, the attending, non-identifying patient facts, the de-identified plan text,
 * the merged checklist, the ACGME draft, its status, and a history of which input added what.
 *
 * Pure functions only; the store is `workspaceStore` in services/data.ts. Text that reaches a case has already passed the
 * on-device de-identifier (D-07); this module never sees raw pasted or spoken text.
 */
import {
  AcgmeCase,
  ageBands,
  asGiven,
  caseProblems,
  FINISH,
  notedFields,
  type ProcedureCase,
  procedureCategories,
  listAnswered,
  UNSURE,
  withoutAnswers,
} from "./acgme/caseModel";
import { asUnfinished, copyable, isAcgmeCases, placeholders } from "./acgme/quickLog";
import { mayReuse } from "./acgme/listCells";
import { RESTORED_TO_LOG } from "./acgme/trash";
import { isSample } from "./sample";
import { boardAge, measuresRead, namedCase, parseBoardLine, planFromLines, PlannedCase, Unconfirmed } from "./acgme/board";
import {
  IMPERATIVE,
  SECTION_ORDER,
  type TodoKind,
  type TodoSection,
  type TodoTier,
} from "./caseSections";
import { CaseChecklist } from "./caseChecklists";
import { MyChecklist } from "./myChecklists";
import { AttendingPrefs } from "./attendingPrefs";
import type { ParsedFields } from "./acgme/parseCaseText";
import type { ParsedPlan } from "./acgme/parsePlan";
import {
  buildRecord,
  isBuildRecord,
  type BuildRecord,
} from "./ai/resultDetails";
import type { MergedBuild } from "./ai/caseBuild";
import { type BuildOutcome, outcomeNote } from "./ai/caseBuildCall";
import { cleanText, type Taken } from "./planCheck";
import { isPlanForm, PlanForm, planFormLines } from "./planForm";
import { saidOn, withLine, withNote, withoutPlan, withPlanAgain } from "./planRead";
import { counted } from "../utils/counted";

export type CaseStatus = "planned" | "prepared" | "done" | "ready" | "filed";
export type InputKind =
  | "name"
  | "attending"
  | "board"
  | "plan"
  | "dictation"
  | "checklist"
  | "template"
  | "manual";
export type ItemOrigin = "setup" | "attending" | "plan" | "mine";

export interface CaseItem {
  section?: TodoSection;
  kind?: TodoKind;
  tier?: TodoTier;
  evidence?: string;
  sourceIds?: string[];
  tools?: string[];
  text: string;
  done: boolean;
  /** Where the item came from, so the screen can colour it and "what this added" can be undone. */
  from: ItemOrigin;
  /** The phase it belongs to (checklist phase or a resident's heading). */
  phase: string;
  /** Setup id or source label when the item came from a checklist. */
  source?: string;
  /** E-33b (D-16, D-51): placed by the AI case builder from the resident's plan; shown with the "Suggested" marker. */
  suggested?: boolean;
  /** S-052: the resident rewrote the text. It is then shown as theirs, never as the source's wording. */
  edited?: boolean;
}

/** W-04: one draft field an input filled, so undo can put it back if the resident has not changed it since. */
export interface FieldChange {
  field: EnrichField;
  before: unknown;
  after: unknown;
  /** E-33b: the value came from the AI case builder, not the on-device rules. */
  suggested?: boolean;
}

export interface CaseEvent {
  at: string;
  input: InputKind;
  /** Short, de-identified description: "+30 items from Cesarean section", "attending set". */
  added: string;
  /** W-04: the item source this input added (undo removes its unticked items). */
  source?: string;
  /** E-14: the words that brought this source in: the plan's procedure phrase or the case name ("CABG x3"). */
  trigger?: string;
  /** W-04: draft fields this input filled. */
  fields?: FieldChange[];
  /** Set once the input has been undone. */
  undone?: boolean;
  /** W-07c: items this entry removed, with their places, so undo can put them back. */
  removedItems?: { index: number; item: CaseItem }[];
  /** S-760: a plan's own text, and planRead before and after it, for undo and redo. Gone once undone. */
  plan?: { text: string; before: string; after: string };
}

/** E-33e: one question the case builder left for the resident, answered by one tap. */
export type CaseAsk = {
  field: "ageBand" | "asa" | "category" | "attending";
  question: string;
  options: string[];
  /** D-33a: Gas asks because a board line did not give the value; not a suggestion from the case builder. */
  board?: true;
};
const ASK_FIELDS = new Set<string>(["ageBand", "asa", "category", "attending"]);

/** The answer that leaves a case with no category, or takes one off it (S-300), as the Log tab's sheet words it. */
export const NO_CATEGORY = "No listed category";

const ASKS: Record<Unconfirmed, { question: string; options: readonly string[] }> = {
  asa: { question: "ASA class?", options: ["1", "2", "3", "4", "5", "6"] },
  ageBand: { question: "Patient age band?", options: ageBands },
  category: {
    question: "Procedure category?",
    options: ["Cesarean section", "High-risk cesarean section", NO_CATEGORY],
  },
};
/**
 * D-33a: one-tap questions for ASA or an age band that a board line did not give (every value the form accepts). S-601:
 * and for the category where its "C/S" may be a cesarean, with "No listed category" as an answer.
 */
export function confirmAsks(fields: readonly Unconfirmed[] = []): CaseAsk[] {
  return fields.map((f) => ({ field: f, ...ASKS[f], options: [...ASKS[f].options], board: true }));
}

/** Asked when two copies of a case differ on Emergency too: the answer is a class, so it says what else to look at. */
export const CHECK_EMERGENCY = "ASA class? Then check Emergency.";

/** S-601: the case without Gas's own category question: a logged case, or one given a category, is not asked. */
export function withoutCategoryAsk(c: GasCase): GasCase {
  const asks = c.asks?.filter((a) => !(a.board && a.field === "category"));
  if (!asks || asks.length === c.asks!.length) return c;
  const { asks: _, ...rest } = c;
  return asks.length ? { ...rest, asks } : rest;
}
/** S-601: Gas's own category question is open: a case build neither fills the category nor asks for it again. */
export const asksCategory = (c: GasCase) => !!c.asks?.some((a) => a.board && a.field === "category");

/**
 * D-33a: an open question about ASA or the age band means the draft's value is not the resident's yet. S-024, S-456: ASA
 * exists only on a procedure case; an ASA question left on a pain case, which nothing can answer, holds nothing up.
 */
export function openRequiredAsks(c: { asks?: CaseAsk[]; draft?: AcgmeCase }): string[] {
  return (c.asks ?? [])
    .filter((a) => (a.field === "asa" && c.draft?.kind !== "pain") || a.field === "ageBand")
    .map((a) => (a.field === "asa" ? "ASA class" : "Patient age band"));
}

/**
 * B04: the ASA class and age band as every card and header shows them: empty while the case still asks for the field,
 * because the draft then holds only the form's placeholder.
 */
export function knownFacts(
  d: AcgmeCase,
  asks: readonly CaseAsk[] = [],
): { asa: string; ageBand: string } {
  const open = (f: CaseAsk["field"]) => asks.some((a) => a.field === f);
  return {
    asa:
      d.kind === "procedure" &&
      [1, 2, 3, 4, 5, 6].includes(d.asa) &&
      !open("asa")
        ? `ASA ${d.asa}${d.emergency ? "E" : ""}`
        : "",
    ageBand: open("ageBand") ? "" : d.ageBand,
  };
}

/** The case's anesthesia, ASA class and age band as known: the facts line under its title, on its page and the OR tab. */
export function caseHeader(c: Pick<GasCase, "draft" | "asks">): string[] {
  const { asa, ageBand } = knownFacts(c.draft, c.asks);
  return [c.draft.kind === "procedure" ? c.draft.anesthesia.join(" + ") : "", asa, ageBand].filter(Boolean);
}

/**
 * S-376: the log's cases with only the answers they were given. A case's open questions are on its page, or in its own
 * note once it has none; without this its placeholder ASA class and age band read, export and copy as if given. `pages`
 * is undefined while the pages cannot be read: nothing then says what was asked, so neither value is known.
 */
export function givenCases(log: readonly AcgmeCase[], pages: readonly GasCase[] | undefined): AcgmeCase[] {
  if (!pages) return log.map((c) => withoutAnswers(c, ["ASA class", "Patient age band"]));
  const open = new Map(pages.map((p) => [p.draft.caseId, openRequiredAsks(p)]));
  return log.map((c) => withoutAnswers(asGiven(c), open.get(c.caseId) ?? []));
}

/**
 * S-456: a log or Trash row brought in line with its case page: the page's ASA class, Emergency and age band, its site,
 * attending and technique where the row has none, and a Finish note, if it has one, for what is still owed. `leaving`:
 * the page is about to go, so the row takes the note in any case. The same row when nothing differs.
 */
export function rowAsPage(row: AcgmeCase, page: GasCase, leaving = false): AcgmeCase {
  const d = page.draft;
  const next = {
    ...row,
    ageBand: d.ageBand,
    site: row.site.trim() ? row.site : d.site,
    attending: row.attending.trim() ? row.attending : d.attending,
    ...(row.kind === "procedure" && d.kind === "procedure"
      ? { asa: d.asa, emergency: d.emergency, anesthesia: row.anesthesia.length ? row.anesthesia : d.anesthesia }
      : {}),
  } as AcgmeCase;
  // The page knows what was answered, so a note that only guesses (S-377) goes.
  if (row.reconcile) next.reconcile = row.reconcile.filter((n) => !n.startsWith(UNSURE));
  if (leaving || next.reconcile?.some((n) => n.startsWith(FINISH)))
    next.reconcile = asUnfinished(withoutAnswers(next, openRequiredAsks(page))).reconcile;
  if (!next.reconcile?.length) delete next.reconcile;
  return JSON.stringify(next) === JSON.stringify(row) ? row : next;
}

/**
 * S-456: the values a case was given: nothing empty unless `was` had a value there. Emergency off says nothing without a
 * class; on, it is always the resident's.
 */
function givenValues(c: AcgmeCase, was?: AcgmeCase): Record<string, unknown> {
  const blank = (v: unknown) => v === undefined || v === "" || (Array.isArray(v) && !v.length);
  const before = (was ?? {}) as Record<string, unknown>;
  const { reconcile: _, ...values } = copyable(c);
  return Object.fromEntries(
    Object.entries(values).filter(
      ([k, v]) =>
        !(blank(v) && blank(before[k])) &&
        !(k === "emergency" && !v && blank((values as { asa?: number }).asa)),
    ),
  );
}

/**
 * S-540: rowAsPage for a deleted row that comes back. The class, with its Emergency, and the age band it was given stay,
 * for the entry counts (S-356, oneSet.ts); what it still owes comes from the page.
 */
export function rowComesBack(row: AcgmeCase, page: GasCase): AcgmeCase {
  const { asa, emergency, ageBand } = copyable(row) as Partial<ProcedureCase>;
  const own = { ...(asa ? { asa, emergency } : {}), ...(ageBand ? { ageBand } : {}) };
  return rowAsPage(row, { ...page, draft: { ...page.draft, ...own } as AcgmeCase });
}

/**
 * S-553: rowAsPage after an edit of the page, `was` being the page before it. The row keeps its ASA class, with its
 * Emergency, and its age band where the page still asks for them, and on a logged case where the edit did not touch them:
 * there the entry counts (S-356, oneSet.ts).
 */
export function rowAsEdited(row: AcgmeCase, was: GasCase, page: GasCase, leaving = false): AcgmeCase {
  const given = copyable(row) as Partial<ProcedureCase>;
  const asks = (c: GasCase, f: Asked) => openRequiredAsks(c).includes(ASKED[f]);
  const said = ({ draft: d }: GasCase, f: Asked) => (f === "asa" && d.kind === "procedure" ? `${d.asa} ${d.emergency}` : d.ageBand);
  const keeps = (f: Asked) =>
    asks(page, f) || (!!was.loggedAt && !!given[f] && !asks(was, f) && said(was, f) === said(page, f));
  const own = {
    ...(row.kind === "procedure" && keeps("asa") ? { asa: row.asa, emergency: row.emergency } : {}),
    ...(keeps("ageBand") ? { ageBand: row.ageBand } : {}),
  };
  return rowAsPage(row, { ...page, draft: { ...page.draft, ...own } as AcgmeCase }, leaving);
}

/** S-356: rowAsPage where the page counts, also in what was taken off it: the row keeps only its notes and its older link. */
export function rowFromPage(row: AcgmeCase, page: GasCase): AcgmeCase {
  const { reconcile, legacyId } = row;
  const own = { ...(reconcile ? { reconcile } : {}), ...(legacyId ? { legacyId } : {}) };
  return rowAsPage({ ...page.draft, ...own } as AcgmeCase, page);
}

/** The two answers in words, as caseProblems names them. */
export const ASKED = { asa: "ASA class", ageBand: "Patient age band" } as const;
type Asked = keyof typeof ASKED;
/** S-456: true when the field holds what an unanswered one holds (placeholders); any other value was given. */
const isPlaceholder = (c: AcgmeCase, f: Asked) =>
  f === "asa" ? c.kind === "procedure" && c.asa === 2 : c.ageBand === "12 to <65 years";
/** The two answers the row's Finish note asks for. */
const owedAsks = (row: AcgmeCase) =>
  (["asa", "ageBand"] as const).filter((f) => notedFields(row.reconcile, FINISH).includes(ASKED[f]));
/** S-456: what nobody ever answered on this page: Gas's own question over a placeholder. */
export const neverGiven = (page: GasCase) =>
  openRequiredAsks({
    draft: page.draft,
    asks: page.asks?.filter((a) => a.board && (a.field === "asa" || a.field === "ageBand") && isPlaceholder(page.draft, a.field)),
  });
/** S-456: the row, with a Finish note for each placeholder nobody answered on its page; no value changes. */
export function stillOwing(row: AcgmeCase, page: GasCase): AcgmeCase {
  const never = neverGiven(page);
  const owed = (["asa", "ageBand"] as const).filter((f) => never.includes(ASKED[f]) && isPlaceholder(row, f));
  if (owed.every((f) => owedAsks(row).includes(f))) return row;
  return { ...row, reconcile: asUnfinished(withoutAnswers(row, owed.map((f) => ASKED[f]))).reconcile };
}
/** The history lines that logged the case (caseNow.ts) or put its entry back in the log, oldest first. */
export const timesLogged = (c: GasCase): CaseEvent[] => c.history.filter((h) => /^logged(;|$)/.test(h.added) || h.added === RESTORED_TO_LOG);
/**
 * S-585: stillOwing for an entry of a Gas from before S-376, which put its own class and band in the log with no note that
 * nobody gave them. Only the page, which still asks, tells. An entry with any other class or band was saved on the log's
 * own sheet, both answers with it; one whose page tells in this Gas's words what it owed ("ASA class", where that Gas wrote
 * "asa class") had a note, so without it, it was answered since. S-614: only the first such line tells which Gas made the
 * entry, for the case can have been logged again here since; S-685: a line that an entry was put back tells of none. One saved on that sheet with the very values of the
 * placeholder looks as if nobody answered, and is asked again (S-564): no value is lost, and the count errs low.
 */
export function asOwed(row: AcgmeCase, page: GasCase): AcgmeCase {
  const never = neverGiven(page);
  const silent = (["asa", "ageBand"] as const).every((f) => !never.includes(ASKED[f]) || isPlaceholder(row, f));
  const noted = !!timesLogged(page)[0]?.added.includes(ASKED.asa);
  return silent && !noted ? stillOwing(row, page) : row;
}
/** S-456: givenValues, with an answer that a Finish note asks again (a pasted plan disagreed) as the row still holds it. */
function heldValues(row: AcgmeCase, was?: AcgmeCase): Record<string, unknown> {
  const notes = (row.reconcile ?? []).filter((n) => !n.startsWith(FINISH));
  const never = owedAsks(row).filter((f) => isPlaceholder(row, f)).map((f) => ASKED[f]);
  return givenValues(withoutAnswers({ ...row, reconcile: notes }, never), was);
}

/**
 * S-456: a case page brought in line with its log row: every value the row holds, and no question it answers. What the
 * row's Finish note asks is asked here too. With `was`, the row before the resident's edit, a value cleared in that edit
 * is cleared here too.
 */
export function pageAsRow(page: GasCase, row: AcgmeCase, was?: AcgmeCase): GasCase {
  const had = heldValues(row, was);
  const next = { ...page, draft: { ...page.draft, ...had } as AcgmeCase };
  const asks = (page.asks ?? []).filter((a) => !((a.field === "asa" || a.field === "ageBand") && a.field in had));
  asks.push(...confirmAsks(owedAsks(row).filter((f) => !asks.some((a) => a.field === f))));
  if (asks.length) next.asks = asks;
  else if (page.asks) delete next.asks;
  return withoutCategoryAsk({ ...next, status: deriveStatus(next) });
}

/**
 * S-456: a page and a log row that a backup brought together; nothing says which is newer. What only one was given goes
 * on the page. An ASA class, Emergency or age band given to both that differs is asked again, over the row's value when
 * `rowCounts`, else the page's. In any other field the row's value counts (S-356).
 */
export function pageMeetsRow(page: GasCase, row: AcgmeCase, rowCounts: boolean): GasCase {
  // A question of Gas's own over a placeholder was never answered. Any other asks about an answer already given: that
  // answer counts, and the question stays open.
  const open = (page.asks ?? []).filter(
    (a) => (a.field === "asa" || a.field === "ageBand") && !(a.board && isPlaceholder(page.draft, a.field)),
  );
  const mine = givenValues(withoutAnswers(page.draft, neverGiven(page)));
  const its = heldValues(row);
  const settled = givenValues(row);
  const differ = (f: string) => f in mine && f in its && mine[f] !== its[f];
  // A row that owes the answer can hold a disputed one equal to the placeholder, so a page that says otherwise asks.
  const ask = (f: Asked) =>
    differ(f) ||
    (f in its && !(f in settled) && !(f in mine)) ||
    (owedAsks(row).includes(f) && f in mine && !isPlaceholder(page.draft, f));
  const again = confirmAsks([
    ...(ask("asa") || differ("emergency") ? (["asa"] as const) : []),
    ...(ask("ageBand") ? (["ageBand"] as const) : []),
  ]).map((a) =>
    a.field === "asa" && differ("emergency") ? { ...a, question: CHECK_EMERGENCY } : a,
  );
  const answers = Object.entries(mine).filter(([f]) => !rowCounts && ["asa", "emergency", "ageBand"].includes(f));
  const met = pageAsRow(page, { ...its, ...Object.fromEntries(answers) } as unknown as AcgmeCase);
  const asks = [...again, ...open, ...(met.asks ?? [])].filter(
    (a, i, all) => all.findIndex((x) => x.field === a.field) === i,
  );
  if (!asks.length) return met;
  const next = { ...met, asks };
  return { ...next, status: deriveStatus(next) };
}

/**
 * S-439: a row that says of its class or band that it may not have been answered, and a page that has another: the row's can
 * be the later answer, so for the two to meet it counts as given, and what they say otherwise is asked (pageMeetsRow).
 */
export function doubtAsGiven(row: AcgmeCase, page: GasCase): AcgmeCase {
  const unsure = notedFields(row.reconcile, UNSURE);
  const differ = saidOtherwise(row, page);
  const left = unsure.filter((x) => !differ.includes(x));
  return left.length === unsure.length ? row : withDoubt(row, left);
}
/** The class, with its Emergency, and the band that the page was given and the row has otherwise. */
export function saidOtherwise(row: AcgmeCase, page: GasCase): string[] {
  const said = (c: AcgmeCase, f: Asked) => (f === "ageBand" ? c.ageBand : c.kind === "procedure" ? `${c.asa} ${!!c.emergency}` : "");
  const never = neverGiven(page);
  return (["asa", "ageBand"] as const).filter((f) => !never.includes(ASKED[f]) && said(page.draft, f) !== said(row, f)).map((f) => ASKED[f]);
}
/** The row, its note naming these as what may not have been answered. */
export function withDoubt(c: AcgmeCase, unsure: readonly string[]): AcgmeCase {
  const notes = [...(c.reconcile ?? []).filter((n) => !n.startsWith(UNSURE)), ...(unsure.length ? [UNSURE + unsure.join(", ")] : [])];
  return { ...c, reconcile: notes.length ? notes : undefined };
}

/**
 * S-377: the log to export while the pages cannot be read. Every stored value is kept, for this may be the only copy;
 * ASA 2 and the adult band, the values a placeholder has, are noted as ones that may not have been answered. S-577: not
 * one that its list's note calls answered.
 */
export function unsureCases(log: readonly AcgmeCase[]): AcgmeCase[] {
  return log.map((stored) => {
    const c = asGiven(stored);
    const unsure = [
      ...(c.kind === "procedure" && c.asa === 2 && !listAnswered(c, ASKED.asa) ? [ASKED.asa] : []),
      ...(c.ageBand === "12 to <65 years" && !listAnswered(c, ASKED.ageBand) ? [ASKED.ageBand] : []),
    ];
    return unsure.length ? withDoubt(c, unsure) : c;
  });
}

export interface BuildPending {
  input: "plan" | "dictation";
  text: string;
  staff: string[];
  attempts: number;
  since: string;
}

export interface GasCase {
  /** Already de-identified suggestion keys scoped to this case, never a staff preference. */
  dismissedSuggestions?: string[];
  id: string;
  createdAt: string;
  updatedAt: string;
  /** Matched setups (content/caseSetups.ts ids). */
  setupIds: string[];
  /** The ACGME draft this case will be logged as; its caseId is the random label (ACGME-RULES §5). */
  draft: AcgmeCase;
  /** De-identified plan text, if any was pasted or dictated. */
  planText?: string;
  /** S-641: the age and weight of the few words the case was started from ("4 yo, 17 kg"), for the calculators. */
  typed?: string;
  /** S-690: the same for the plan, read before names were taken out of it; "": it says neither. S-760: once a plan is added to
   * a case it holds what `typed` said too, and that goes. */
  planRead?: string;
  /** W-07: the plan form (sections with chips and notes), de-identified. */
  planForm?: PlanForm;
  /** W-19 (D-55): the resident's own notes on the case, de-identified on the device before they are kept. */
  notes?: string;
  /** E-33e: calculators the case builder suggested for this case, with its reason (marked "Suggested"). */
  suggestedTools?: { toolId: string; why: string }[];
  /** E-33e: where the builder's reading differs from a value on the case, the choices that settle it. */
  asks?: CaseAsk[];
  /**
   * E-25: a case-builder request that could not reach the server (no connection or a server error), kept to try again
   * when Gas next opens or comes back to the foreground. The text is the de-identified text that was to be sent.
   */
  buildPending?: BuildPending;
  /** Accepted builds, newest first. Older suggestions may have no recorded version. */
  builds?: BuildRecord[];
  checklist: CaseItem[];
  /**
   * S-048: lists (ids from My checklists) whose lines, when edited on this case, also update the list ("Also update
   * <list>"). Absent means "Only this case" for every list. Ticks never reach a list.
   */
  alsoUpdate?: string[];
  status: CaseStatus;
  /** Set when the draft has been saved to the case log (acgmeCaseStore) and when it was filed after read-back. */
  loggedAt?: string;
  filedAt?: string;
  /** S-241: ISO time the case was last worked in In room, or from a page while it was current (content/caseNow.ts). */
  roomAt?: string;
  /** S-244: "Not my case". Read it with isNotMine (logFlow.ts): a logged case is the resident's, whatever this says. */
  notMine?: true;
  history: CaseEvent[];
}

const iso = (d: Date) => d.toISOString();

export function newCase(
  id: string,
  draft: AcgmeCase,
  input: InputKind,
  added: string,
  now: Date,
): GasCase {
  return {
    id,
    createdAt: iso(now),
    updatedAt: iso(now),
    setupIds: [],
    draft,
    checklist: [],
    status: "planned",
    history: [{ at: iso(now), input, added }],
  };
}

/** W-02 migration: a planned case on tonight's board becomes a case record with the same draft and caseId. */
export function fromPlanned(p: PlannedCase, now: Date): GasCase {
  const c = newCase(
    `case-${p.draft.caseId}`,
    p.draft,
    "board",
    "from tonight's board",
    now,
  );
  if (p.unconfirmed?.length) c.asks = confirmAsks(p.unconfirmed);
  if (p.typed) c.typed = p.typed;
  if (p.loggedAt) {
    c.loggedAt = p.loggedAt;
    c.status = "done";
    return withoutCategoryAsk(c);
  }
  return c;
}

/** Cases not yet migrated from the board, keyed by the draft's caseId, so a second run adds nothing twice. */
export function migratePlanned(
  planned: PlannedCase[],
  cases: GasCase[],
  now: Date,
): GasCase[] {
  const have = new Set(cases.map((c) => c.draft.caseId));
  return planned
    .filter((p) => !have.has(p.draft.caseId))
    .map((p) => fromPlanned(p, now));
}

/**
 * Adds a setup checklist to the case. Items already on the case (same text) are not added again; the resident's ticks
 * and their own items are untouched. Returns the case and how many items were added.
 */
export function addChecklist(
  c: GasCase,
  list: CaseChecklist,
  label: string,
  now: Date,
  trigger?: string,
): { case: GasCase; added: number } {
  const have = new Set(c.checklist.map((i) => i.text));
  const items: CaseItem[] = list.phases.flatMap((p) =>
    p.items
      .filter((i) => !have.has(i.text))
      .map((i) => ({
        text: i.text,
        done: false,
        from: "setup" as const,
        phase: p.phase,
        source: list.setupId,
        // S-028: curation's placement travels with the item.
        ...(i.section ? { section: i.section } : {}),
        ...(i.kind ? { kind: i.kind } : {}),
      })),
  );
  if (!items.length) return { case: c, added: 0 };
  return {
    case: {
      ...c,
      setupIds: c.setupIds.includes(list.setupId)
        ? c.setupIds
        : [...c.setupIds, list.setupId],
      checklist: [...c.checklist, ...items],
      updatedAt: iso(now),
      history: [
        ...c.history,
        {
          at: iso(now),
          input: "checklist",
          added: `+${counted(items.length, "item")} from ${label}`,
          source: list.setupId,
          ...(trigger?.trim() ? { trigger: trigger.trim().slice(0, 80) } : {}),
        },
      ],
    },
    added: items.length,
  };
}

/** Undo one input's items (W-04): removes unticked items from that source; ticked ones stay (the resident acted on them). */
export function removeSource(c: GasCase, source: string, now: Date): GasCase {
  const checklist = c.checklist.filter((i) => i.source !== source || i.done);
  return {
    ...c,
    setupIds: c.setupIds.filter((s) => s !== source),
    checklist,
    updatedAt: iso(now),
    history: [
      ...c.history,
      { at: iso(now), input: "manual", added: `removed items from ${source}` },
    ],
  };
}

export function toggleCaseItem(c: GasCase, index: number, now: Date): GasCase {
  return {
    ...c,
    checklist: c.checklist.map((i, k) =>
      k === index ? { ...i, done: !i.done } : i,
    ),
    updatedAt: iso(now),
  };
}

/**
 * What the case is now, derived so the screen never shows a stale status: filed after read-back; done once logged
 * (ready when nothing is owed); prepared when it has a checklist; otherwise planned.
 */
export function deriveStatus(c: GasCase): CaseStatus {
  if (c.filedAt) return "filed";
  if (c.loggedAt) return owed(c).length ? "done" : "ready";
  if (c.checklist.length) return "prepared";
  return "planned";
}

/** Capnolog's "To finish": what the ACGME draft still needs, in words. */
export function owed(c: GasCase): string[] {
  const p = caseProblems(c.draft);
  return [...p, ...openRequiredAsks(c).filter((x) => !p.includes(x))];
}

function isBuildPending(p: unknown): p is BuildPending {
  const b = p as BuildPending;
  return (
    !!b &&
    (b.input === "plan" || b.input === "dictation") &&
    typeof b.text === "string" &&
    Array.isArray(b.staff) &&
    b.staff.every((x) => typeof x === "string") &&
    typeof b.attempts === "number" &&
    typeof b.since === "string"
  );
}

const strings = (v: unknown) =>
  Array.isArray(v) && v.every((x) => typeof x === "string");
export function isGasCases(v: unknown): v is GasCase[] {
  return (
    Array.isArray(v) &&
    v.every(
      (c) =>
        c &&
        typeof c.id === "string" &&
        typeof c.createdAt === "string" &&
        typeof c.updatedAt === "string" &&
        Array.isArray(c.setupIds) &&
        c.setupIds.every((s: unknown) => typeof s === "string") &&
        isAcgmeCases([c.draft]) &&
        (c.planText === undefined || typeof c.planText === "string") &&
        (c.typed === undefined || typeof c.typed === "string") &&
        (c.planRead === undefined || typeof c.planRead === "string") &&
        (c.planForm === undefined || isPlanForm(c.planForm)) &&
        (c.notes === undefined || typeof c.notes === "string") &&
        (c.suggestedTools === undefined ||
          (Array.isArray(c.suggestedTools) &&
            c.suggestedTools.every(
              (t: { toolId: unknown; why: unknown }) =>
                t && typeof t.toolId === "string" && typeof t.why === "string",
            ))) &&
        (c.asks === undefined ||
          (Array.isArray(c.asks) &&
            c.asks.every(
              (a: CaseAsk) =>
                a &&
                ASK_FIELDS.has(a.field) &&
                typeof a.question === "string" &&
                (a.board === undefined || a.board === true) &&
                Array.isArray(a.options) &&
                a.options.every((o) => typeof o === "string"),
            ))) &&
        (c.builds === undefined ||
          (Array.isArray(c.builds) && c.builds.every(isBuildRecord))) &&
        (c.buildPending === undefined || isBuildPending(c.buildPending)) &&
        (c.dismissedSuggestions === undefined ||
          strings(c.dismissedSuggestions)) &&
        (c.alsoUpdate === undefined || strings(c.alsoUpdate)) &&
        Array.isArray(c.checklist) &&
        c.checklist.every(
          (i: CaseItem) =>
            i &&
            typeof i.text === "string" &&
            typeof i.done === "boolean" &&
            typeof i.phase === "string" &&
            (i.section === undefined || SECTION_ORDER.includes(i.section)) &&
            (i.kind === undefined || ["do", "know"].includes(i.kind)) &&
            (i.tier === undefined ||
              ["core", "standard", "specific"].includes(i.tier)) &&
            (i.evidence === undefined || typeof i.evidence === "string") &&
            (i.sourceIds === undefined || strings(i.sourceIds)) &&
            (i.tools === undefined ||
              (strings(i.tools) && i.tools.length <= 2)) &&
            (i.suggested === undefined || typeof i.suggested === "boolean") &&
            (i.edited === undefined || typeof i.edited === "boolean") &&
            ["setup", "attending", "plan", "mine"].includes(i.from),
        ) &&
        ["planned", "prepared", "done", "ready", "filed"].includes(c.status) &&
        (c.loggedAt === undefined || typeof c.loggedAt === "string") &&
        (c.filedAt === undefined || typeof c.filedAt === "string") &&
        (c.roomAt === undefined || typeof c.roomAt === "string") &&
        (c.notMine === undefined || typeof c.notMine === "boolean") &&
        Array.isArray(c.history) &&
        c.history.every(
          (h: CaseEvent) =>
            h &&
            typeof h.at === "string" &&
            typeof h.added === "string" &&
            (h.source === undefined || typeof h.source === "string") &&
            (h.trigger === undefined || typeof h.trigger === "string") &&
            (h.fields === undefined || Array.isArray(h.fields)) &&
            (h.plan === undefined ||
              (!!h.plan && [h.plan.text, h.plan.before, h.plan.after].every((x) => typeof x === "string"))) &&
            (h.removedItems === undefined ||
              (Array.isArray(h.removedItems) &&
                h.removedItems.every(
                  (x) =>
                    x &&
                    typeof x.index === "number" &&
                    x.item &&
                    typeof x.item.text === "string",
                ))),
        ),
    )
  );
}

/**
 * W-03: start a case from one short input: a case name ("lap chole"), a board line ("0730 TKA spinal Dr. A") or text
 * that names an attending. The text is read with the board parser (names before the age and identifiers are dropped,
 * D-32b), and every setup it matches adds its checklist. Returns null when nothing usable remains.
 */
export function startFromText(
  text: string,
  date: string,
  /** `attending`: the resident's usual one, used when the text names none (B07), as plannedForLog does. */
  defaults: { yearInProgram: 1 | 2 | 3 | 4; site: string; attending?: string },
  attendings: string[],
  id: string,
  now: Date,
  checklistFor: (setupId: string) => CaseChecklist | undefined,
  setupTitle: (setupId: string) => string,
  matchSetups: (label: string, ageBand?: string) => string[],
  /** The words as typed, when `text` had names taken out: "gastroschisis, mom 31F 82 kg" reads as a name and an adult. */
  typedText = text,
): { case: GasCase; removed: number } | null {
  const line = parseBoardLine(text, attendings, false, "", typedText);
  if (!line) return null;
  const typed = measuresRead(text, typedText, line.ageBand);
  const [planned] = planFromLines(
    [{ ...line, attending: line.attending ?? defaults.attending }],
    date,
    defaults,
  );
  let c = newCase(
    id,
    planned.draft,
    line.attending ? "attending" : "name",
    `started from "${line.label}"`,
    now,
  );
  if (typed) c = { ...c, typed };
  if (planned.unconfirmed?.length)
    c = { ...c, asks: confirmAsks(planned.unconfirmed) };
  for (const setupId of matchSetups(line.label, line.ageBand)) {
    const list = checklistFor(setupId);
    if (list)
      c = addChecklist(c, list, setupTitle(setupId), now, line.label).case;
  }
  return {
    case: { ...c, status: deriveStatus(c) },
    removed: line.findings.length,
  };
}

/** S-641: a case's name without the ASA class, once the class is on the case; as it was when nothing else is in it. */
function withoutAsa(name: string): string {
  const rest = name
    .replace(/\basa\s*(?:(?:ps|class|status|is)\s+|[:=]\s*)*(?:[1-6]|iv|vi?|i{1,3}|one|two|three|four|five|six)(?:\s*-?\s*e)?\b/i, " ")
    .replace(/\s*[,;:-]\s*(?=[,;:-]|$)|^[\s,;:-]+/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
  return /[a-z](?: ?[&+] ?)?[a-z]/i.test(rest) ? rest : name;
}

/**
 * S-379: the facts read from the typed words, on a case started from them, so "Start the case" saves what "Just log it"
 * saves. The technique and category come from the same reading only: a word the text rules out is on neither.
 */
export function withTyped(c: GasCase, fields: ParsedFields): GasCase {
  if (c.draft.kind !== "procedure") return c;
  const { category: _, ...draft } = c.draft;
  return {
    ...c,
    draft: {
      ...draft,
      ...(fields.asa ? { procedure: withoutAsa(draft.procedure ?? "") } : {}),
      anesthesia: [],
      ...fields,
    },
    asks: c.asks?.filter((a) => !(a.field in fields)),
  };
}

// ---------------------------------------------------------------------------------------------------------------
// W-03 (more inputs), W-04 (enrich with "what this added" and undo), W-05 (plan, attending and personal items).

const event = (c: GasCase, e: Omit<CaseEvent, "at">, now: Date): GasCase => ({
  ...c,
  updatedAt: iso(now),
  history: [...c.history, { at: iso(now), ...e }],
});

/** Adds items under one source; items already on the case (same text) are skipped. */
function addItems(
  c: GasCase,
  items: Omit<CaseItem, "done">[],
): { case: GasCase; added: number } {
  const have = new Set(c.checklist.map((i) => i.text.toLowerCase()));
  const fresh: CaseItem[] = [];
  for (const i of items) {
    const k = i.text.toLowerCase();
    if (!i.text.trim() || have.has(k)) continue;
    have.add(k);
    fresh.push({ ...i, done: false });
  }
  return {
    case: { ...c, checklist: [...c.checklist, ...fresh] },
    added: fresh.length,
  };
}

export const MAX_PLAN_ITEMS = 20;
const PLAN_ITEM_MAX = 160;

/**
 * W-05: the resident's own plan as tickable items, in their words: one item per line, bullet or sentence ("GA/ETT,
 * RSI. Art line pre-induction. PONV: dex + ondansetron"). Gas adds no clinical advice here; the text has already been
 * de-identified (D-07). Fragments under three characters are dropped; at most 20 items.
 */
export function planItems(clean: string): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const raw of clean.split(
    /\r?\n|;|•|(?<!\b(?:Dr|Drs|Mr|Mrs|Ms|vs|St|approx|e\.g|i\.e)\.)(?<=[.!?])\s+(?=[A-Z0-9])/,
  )) {
    const t = raw
      .trim()
      // "1. Art line" loses its list number; "0.5% bupivacaine" and "1.5 mg/kg" are not list items (S-486).
      .replace(/^(?:[-*▪◦]|\d+(?:\.(?!\d)|\)))\s*/, "")
      .replace(/[.]+$/, "")
      .trim();
    if (t.length < 3 || seen.has(t.toLowerCase())) continue;
    seen.add(t.toLowerCase());
    out.push(
      t.length > PLAN_ITEM_MAX ? `${t.slice(0, PLAN_ITEM_MAX - 1)}…` : t,
    );
    if (out.length >= MAX_PLAN_ITEMS) break;
  }
  return out;
}

/** S-384: a line that states the case ("Whipple 66M asa 3 GETA, a-line"): the operation with the patient's age or ASA
 * class, or the age opening the note. It stays on the case as typed, but it is nothing to tick or to do next. */
function statesCase(text: string, at: number): boolean {
  if (IMPERATIVE.test(text)) return false;
  const aged = !!boardAge(text) || text.includes("[AGE>89]");
  return (at === 0 && aged) || ((aged || /\basa\s*(?:[1-6]|[iv]+)\b/i.test(text)) && !!namedCase(text));
}

/** W-05: a de-identified plan's items on the case, under one source so the input can be undone (W-04). */
export function addPlanText(
  c: GasCase,
  clean: string,
  input: "plan" | "dictation",
  now: Date,
  /** What the case says of age and weight with this text: ParsedPlan.read of a new case, ParsedPlan.joint of any other. */
  read = c.planText || c.typed || c.planRead ? withNote(c, clean) : undefined,
): { case: GasCase; added: number } {
  const source = `plan-${c.history.length}`;
  const r = addItems(
    c,
    planItems(clean).map((text, at) => ({
      text,
      from: "plan" as const,
      phase: "Your plan",
      source,
      ...(statesCase(text, at) ? { kind: "know" as const } : {}),
    })),
  );
  const planText = c.planText
    ? `${c.planText}\n\n${clean.trim()}`
    : clean.trim();
  // Supersede any queued text in the same saved change, even if this plan is local only.
  const enriched = { ...r.case, planText };
  if (read !== undefined) {
    enriched.planRead = read;
    delete enriched.typed;
  }
  delete enriched.buildPending;
  const what = input === "dictation" ? "dictated pre-chart" : "pasted plan";
  return {
    case: event(
      enriched,
      {
        input,
        added: r.added
          ? `+${r.added} plan item${r.added === 1 ? "" : "s"} from the ${what}`
          : `${what} kept on the case`,
        source,
        ...(read === undefined ? {} : { plan: { text: clean.trim(), before: saidOn(c), after: read } }),
      },
      now,
    ),
    added: r.added,
  };
}

/** W-03, W-05: one of My checklists merged into the case (items keep their own phases). */
export function addMyChecklist(
  c: GasCase,
  list: MyChecklist,
  now: Date,
): { case: GasCase; added: number } {
  const source = `my:${list.id}`;
  const r = addItems(
    c,
    list.phases.flatMap((p) =>
      p.items.map((i) => ({
        text: i.text,
        from: "mine" as const,
        phase: p.phase,
        source,
      })),
    ),
  );
  if (!r.added) return { case: c, added: 0 };
  return {
    case: event(
      r.case,
      {
        input: "checklist",
        added: `+${counted(r.added, "item")} from “${list.title}”`,
        source,
      },
      now,
    ),
    added: r.added,
  };
}

/** W-05: the attending's saved preferences (content/attendingPrefs.ts) as items on the case. */
export function addAttendingPrefs(
  c: GasCase,
  prefs: AttendingPrefs,
  now: Date,
): { case: GasCase; added: number } {
  const source = `attending:${prefs.name.toLowerCase()}`;
  const r = addItems(
    c,
    prefs.items.map((text) => ({
      text,
      from: "attending" as const,
      phase: "Attending preferences",
      source,
    })),
  );
  if (!r.added) return { case: c, added: 0 };
  return {
    case: event(
      r.case,
      {
        input: "attending",
        added: `+${r.added} item${r.added === 1 ? "" : "s"} from ${prefs.name}'s preferences`,
        source,
      },
      now,
    ),
    added: r.added,
  };
}

/**
 * E-18: the room setup as MS MAIDS items (content/caseRoom.ts builds the list). Like attending preferences, the items
 * carry their own source and the case's setup ids are not touched, so no setup link appears for them.
 */
export function addRoomChecklist(
  c: GasCase,
  list: CaseChecklist,
  now: Date,
  /** What the history line calls the items (J-K30d reuses this for the airway plan). */
  what = "room setup item",
  tag = " (MS MAIDS)",
): { case: GasCase; added: number } {
  const r = addItems(
    c,
    list.phases.flatMap((p) =>
      p.items.map((i) => ({
        text: i.text,
        from: "setup" as const,
        phase: p.phase,
        source: list.setupId,
      })),
    ),
  );
  if (!r.added) return { case: c, added: 0 };
  return {
    case: event(
      r.case,
      {
        input: "checklist",
        added: `+${r.added} ${what}${r.added === 1 ? "" : "s"}${tag}`,
        source: list.setupId,
      },
      now,
    ),
    added: r.added,
  };
}

/** W-05: one item the resident types, de-identified on the device first (D-07). */
export function addPersonalItem(
  c: GasCase,
  text: string,
  keepNames: string[],
  now: Date,
): { case: GasCase; added: boolean; removed: Taken[] } {
  const r = cleanText(text.trim().slice(0, 300), keepNames);
  const added = addItems(c, [
    { text: r.text, from: "mine", phase: "My items", source: "mine" },
  ]);
  return {
    case: added.added ? { ...added.case, updatedAt: iso(now) } : c,
    added: added.added > 0,
    removed: r.taken,
  };
}

/**
 * S-054: the source of an item added from a Library, drug or tool page: one per page, so undoing that add (W-04)
 * removes that page's item only.
 */
export const librarySource = (entryId: string) => `library:${entryId}`;

/**
 * S-054 (owner feedback run 137): "Add to case" on a Library, drug or tool page puts that page on the case as one item
 * of the resident's own, named by the page title and linked to it, so it opens from the case in one tap. Only on a tap
 * (D-51); no clinical text is copied, only the title. A page already on the case is not added twice.
 */
export function addLibraryRef(
  c: GasCase,
  entry: { id: string; title: string; kind?: string },
  now: Date,
): { case: GasCase; added: boolean } {
  if (onCase(c, entry.id)) return { case: c, added: false };
  const r = addItems(c, [
    {
      // A fixed home, not the text classifier: a drug page under Drugs, any other page under Other.
      section: entry.kind === "drug" ? "drugs" : "other",
      text: entry.title,
      kind: "know",
      from: "mine",
      phase: "My items",
      source: librarySource(entry.id),
      tools: [entry.id],
    },
  ]);
  if (!r.added) return { case: c, added: false };
  return {
    case: event(
      r.case,
      {
        input: "manual",
        added: `+1 from the Library: ${entry.title}`,
        source: librarySource(entry.id),
      },
      now,
    ),
    added: true,
  };
}

/** S-054: whether a Library, drug or tool page is already on the case. */
export function onCase(c: GasCase, entryId: string): boolean {
  return c.checklist.some((i) => i.source === librarySource(entryId));
}

/**
 * S-052 (owner, run 137): the resident rewrites any item, ticked or not, from any source. The new text is
 * de-identified on the device first (D-07). An edited item keeps its origin and tick but is marked `edited`, so it is
 * shown as the resident's wording, never as the textbook's or the attending's. A suggestion is accepted or dismissed
 * first (D-51); an empty result, an unchanged text or a duplicate of another item changes nothing.
 */
export function editCaseItem(
  c: GasCase,
  index: number,
  text: string,
  keepNames: string[],
  now: Date,
): { case: GasCase; changed: boolean; removed: Taken[] } {
  const item = c.checklist[index];
  const r = cleanText(text.trim().slice(0, 300), keepNames);
  const clean = r.text;
  const key = clean.toLowerCase();
  if (
    !item ||
    item.suggested ||
    !clean ||
    clean === item.text ||
    c.checklist.some((x, k) => k !== index && x.text.toLowerCase() === key)
  )
    return { case: c, changed: false, removed: r.taken };
  // S-760: the calculators read the plan before its lines, so a weight or an age put right here goes there too.
  const planRead = item.from === "plan" ? withLine(c, item.text, text) : undefined;
  return {
    case: {
      ...c,
      ...(planRead === undefined ? {} : { planRead }),
      checklist: c.checklist.map((x, k) =>
        k === index ? { ...x, text: clean, edited: true } : x,
      ),
      updatedAt: iso(now),
    },
    changed: true,
    removed: r.taken,
  };
}

/** S-052: Undo for a deleted item: it goes back where it was, unless the same text was added again meanwhile. */
export function restoreCaseItem(
  c: GasCase,
  item: CaseItem,
  index: number,
  now: Date,
): GasCase {
  const key = item.text.toLowerCase();
  if (c.checklist.some((x) => x.text.toLowerCase() === key)) return c;
  const at = Math.max(0, Math.min(index, c.checklist.length));
  return {
    ...c,
    checklist: [...c.checklist.slice(0, at), item, ...c.checklist.slice(at)],
    updatedAt: iso(now),
  };
}

/** W-05: a personal item can be taken off; items from an input go with that input's undo. */
/**
 * S-004 (D-51): the resident accepts a suggested item. It becomes an ordinary item of the same origin; nothing is
 * ticked for them.
 */
export function acceptCaseItem(c: GasCase, index: number, now: Date): GasCase {
  if (!c.checklist[index]?.suggested) return c;
  return {
    ...c,
    checklist: c.checklist.map((i, k) => {
      if (k !== index) return i;
      const { suggested: _suggested, ...rest } = i;
      return rest;
    }),
    updatedAt: iso(now),
  };
}

const suggestionKey = (text: string) =>
  text.trim().toLowerCase().replace(/\s+/g, " ");
export function removeCaseItem(c: GasCase, index: number, now: Date): GasCase {
  const item = c.checklist[index];
  if (!item) return c;
  return {
    ...c,
    ...(item.suggested && !item.done
      ? {
          dismissedSuggestions: [
            ...new Set([
              ...(c.dismissedSuggestions ?? []),
              suggestionKey(item.text),
            ]),
          ],
        }
      : {}),
    checklist: c.checklist.filter((_, k) => k !== index),
    updatedAt: iso(now),
  };
}

export type EnrichField =
  | "procedure"
  | "attending"
  | "site"
  | "category"
  | "anesthesia"
  | "airwayTechniques"
  | "vascularAccess"
  | "monitoring";

const same = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b);
const blank = (v: unknown) =>
  v === undefined ||
  v === "" ||
  (Array.isArray(v) && v.length === 0) ||
  (typeof v === "string" && !v.trim());

/**
 * W-04: a later pasted plan or dictation enriches the case. Only fields that are still blank are filled, and only
 * from words in the plan (the evidence the paste screen shows); nothing the resident set is overwritten and no ACGME
 * field is guessed (E-27). Age band and ASA are never changed here: a board line may have filled them (GAS2-28) and
 * the plan's value goes to the resident instead. Then the plan's own items and every setup it names are added. Each
 * part is one entry in the history with its own undo. Returns the lines for "what this added", and in `kept` why a case
 * that may be on ACGME (`onAcgme`) took no log detail (S-534, D-13).
 */
export function enrichFromPlan(
  c: GasCase,
  parsed: ParsedPlan,
  input: "plan" | "dictation",
  now: Date,
  checklistFor: (setupId: string) => CaseChecklist | undefined,
  setupTitle: (setupId: string) => string,
  onAcgme: (caseId: string) => boolean = () => false,
): { case: GasCase; added: string[]; kept: string } {
  const stays = keepsLogDetails(c, onAcgme);
  const d: Record<string, unknown> = { ...c.draft };
  const want: Partial<Record<EnrichField, unknown>> = {
    procedure: parsed.plan.procedure?.text,
    attending: parsed.plan.attending,
  };
  if (c.draft.kind === "procedure") {
    want.category = parsed.fields.category;
    want.anesthesia = parsed.fields.anesthesia;
    want.airwayTechniques = parsed.fields.airwayTechniques;
    want.vascularAccess = parsed.fields.vascularAccess;
    want.monitoring = parsed.fields.monitoring;
  }
  const fields: FieldChange[] = [];
  const draft = { ...d };
  for (const [k, v] of Object.entries(want) as [EnrichField, unknown][]) {
    if (stays || blank(v) || !blank(d[k])) continue;
    fields.push({ field: k, before: d[k], after: v });
    draft[k] = Array.isArray(v) ? [...v] : v;
  }
  const added: string[] = [];
  let next: GasCase = c;
  if (fields.length) {
    const words = fields.map((f) => FIELD_WORDS[f.field]).join(", ");
    next = event(
      { ...(draft.category ? withoutCategoryAsk(c) : c), draft: draft as unknown as AcgmeCase },
      { input, added: `filled ${words} from the plan`, fields },
      now,
    );
    added.push(`Filled ${words}`);
  }
  const p = addPlanText(next, parsed.clean, input, now, parsed.joint);
  next = p.case;
  if (p.added) added.push(`+${p.added} plan item${p.added === 1 ? "" : "s"}`);
  for (const id of parsed.plan.procedure?.setupIds ?? []) {
    const list = checklistFor(id);
    if (!list) continue;
    const r = addChecklist(
      next,
      list,
      setupTitle(id),
      now,
      parsed.plan.procedure?.text,
    );
    next = r.case;
    if (r.added) added.push(`+${counted(r.added, "item")} from ${setupTitle(id)}`);
  }
  return { case: { ...next, status: deriveStatus(next) }, added, kept: stays ? DETAILS_KEPT : "" };
}

/** S-534: a logged case that is, or may be, on ACGME: a plan leaves its log details as they are. */
export const keepsLogDetails = (c: GasCase, onAcgme: (caseId: string) => boolean) =>
  !!c.filedAt || (!!c.loggedAt && onAcgme(c.draft.caseId));
const DETAILS_KEPT = "This case's log details were not changed, because it may already be on ACGME.";

export const FIELD_WORDS: Record<EnrichField, string> = {
  procedure: "procedure",
  attending: "attending",
  site: "site",
  category: "ACGME category",
  anesthesia: "anesthesia type",
  airwayTechniques: "airway",
  vascularAccess: "lines",
  monitoring: "monitoring",
};

/**
 * W-04: undo one input. Its unticked items go (ticked ones stay: the resident acted on them), and each field it filled
 * goes back to what it was, unless the resident has changed that field since.
 */
/**
 * W-07c: removes unticked items by index as one history entry the resident can undo (the items go back in their
 * places). Ticked items are never removed.
 */
export function removeItems(
  c: GasCase,
  indexes: number[],
  label: string,
  now: Date,
): { case: GasCase; removed: number } {
  const drop = new Set(
    indexes.filter((k) => c.checklist[k] && !c.checklist[k].done),
  );
  if (!drop.size) return { case: c, removed: 0 };
  const removedItems = [...drop]
    .sort((a, b) => a - b)
    .map((index) => ({ index, item: c.checklist[index] }));
  const next = event(
    { ...c, checklist: c.checklist.filter((_, k) => !drop.has(k)) },
    { input: "manual", added: label, removedItems },
    now,
  );
  return { case: { ...next, status: deriveStatus(next) }, removed: drop.size };
}

export function undoEvent(c: GasCase, index: number, now: Date): GasCase {
  const e = c.history[index];
  if (e && !e.undone && e.removedItems?.length) {
    const checklist = [...c.checklist];
    for (const { index: at, item } of e.removedItems)
      checklist.splice(Math.min(at, checklist.length), 0, item);
    const back: GasCase = {
      ...c,
      checklist,
      history: c.history.map((h, k) =>
        k === index ? { ...h, undone: true } : h,
      ),
    };
    return {
      ...event(back, { input: "manual", added: `undid: ${e.added}` }, now),
      status: deriveStatus(back),
    };
  }
  if (!e || e.undone || (!e.source && !e.fields?.length)) return c;
  const draft: Record<string, unknown> = { ...c.draft };
  for (const f of e.fields ?? [])
    if (same(draft[f.field], f.after)) {
      if (f.before === undefined) delete draft[f.field];
      else draft[f.field] = f.before;
    }
  const checklist = e.source
    ? c.checklist.filter((i) => i.source !== e.source || i.done)
    : c.checklist;
  const stillThere = (s: string) => checklist.some((i) => i.source === s);
  const { plan: _, ...done } = e;
  const off = withoutPlan({ ...c, draft: draft as unknown as AcgmeCase }, index);
  const next: GasCase = {
    ...off,
    checklist,
    setupIds: c.setupIds.filter((s) => s !== e.source || stillThere(s)),
    history: off.history.map((h, k) =>
      k === index ? { ...done, undone: true } : h,
    ),
  };
  return {
    ...event(next, { input: "manual", added: `undid: ${e.added}` }, now),
    status: deriveStatus(next),
  };
}

/**
 * S-414: takes back an undo made on `before`. What it took off comes back in its place, what it put back goes, and each
 * field it changed is as it was. Anything ticked, added or changed since the undo stays.
 */
export function redoEvent(c: GasCase, before: GasCase, index: number, now: Date): GasCase {
  const e = before.history[index];
  if (!e || e.undone || !c.history[index]?.undone) return c;
  const after = undoEvent(before, index, now);
  const has = (list: readonly CaseItem[], i: CaseItem) => list.some((x) => x.text === i.text);
  const checklist = c.checklist.filter((i) => i.done || has(before.checklist, i) || !has(after.checklist, i));
  before.checklist.forEach((item, at) => {
    if (!has(after.checklist, item) && !has(checklist, item))
      checklist.splice(Math.min(at, checklist.length), 0, item);
  });
  const draft: Record<string, unknown> = { ...c.draft };
  const was = before.draft as unknown as Record<string, unknown>;
  const undone = after.draft as unknown as Record<string, unknown>;
  for (const { field } of e.fields ?? [])
    if (same(draft[field], undone[field])) draft[field] = was[field];
  const said = c.history.map((h) => h.added).lastIndexOf(`undid: ${e.added}`);
  const again = withPlanAgain(c, e, before, after);
  const back: GasCase = {
    ...again,
    draft: draft as unknown as AcgmeCase,
    checklist,
    setupIds: [...new Set([...before.setupIds, ...c.setupIds])],
    history: again.history
      .map((h, k) => (k === index ? e : h))
      .filter((_, k) => k !== said),
    updatedAt: iso(now),
  };
  return { ...back, status: deriveStatus(back) };
}

/** W-04: entries the case screen offers to undo (newest first). */
export function undoable(c: GasCase): number[] {
  return c.history
    .map((h, k) =>
      !h.undone && (h.source || h.fields?.length || h.removedItems?.length)
        ? k
        : -1,
    )
    .filter((k) => k >= 0)
    .reverse();
}

/**
 * W-03: a case from a pasted plan or a dictated pre-chart. The draft comes from `plannedFromPlan`, which asks for any
 * required field the plan did not give (never a default); then the plan's items and every matched setup's checklist.
 */
export function startFromPlan(
  draft: AcgmeCase,
  parsed: ParsedPlan,
  input: "plan" | "dictation",
  id: string,
  now: Date,
  checklistFor: (setupId: string) => CaseChecklist | undefined,
  setupTitle: (setupId: string) => string,
): GasCase {
  let c = newCase(
    id,
    draft,
    input,
    `started from a ${input === "dictation" ? "dictated pre-chart" : "pasted plan"}`,
    now,
  );
  c = addPlanText(c, parsed.clean, input, now, parsed.read).case;
  for (const s of parsed.plan.procedure?.setupIds ?? []) {
    const list = checklistFor(s);
    if (list)
      c = addChecklist(
        c,
        list,
        setupTitle(s),
        now,
        parsed.plan.procedure?.text,
      ).case;
  }
  return { ...c, status: deriveStatus(c) };
}

/** W-03: a case from a log template (its ACGME fields) plus the checklist of any setup its title names. */
export function startFromTemplate(
  draft: AcgmeCase,
  title: string,
  id: string,
  now: Date,
  checklistFor: (setupId: string) => CaseChecklist | undefined,
  setupTitle: (setupId: string) => string,
  matchSetups: (label: string, ageBand?: string) => string[],
): GasCase {
  // S-376: a template kept from a case that owed its ASA class or age band leaves them empty. The case record holds the
  // form's placeholders and asks for both, as a case from a board line does.
  const owed = [
    ...(draft.kind === "procedure" && !draft.asa ? (["asa"] as const) : []),
    ...(draft.ageBand ? [] : (["ageBand"] as const)),
  ];
  let c = newCase(
    id,
    { ...draft, ...placeholders(draft) } as AcgmeCase,
    "template",
    `started from the template “${title}”`,
    now,
  );
  if (owed.length) c.asks = confirmAsks(owed);
  for (const s of matchSetups(title)) {
    const list = checklistFor(s);
    if (list) c = addChecklist(c, list, setupTitle(s), now, title).case;
  }
  return { ...c, status: deriveStatus(c) };
}

/**
 * W-05: attendings the resident already works with, beyond the case log: those on case records and those with saved
 * preferences. The text readers keep these names (staff, ADR-002 §4) instead of removing them as possible identifiers.
 */
export function caseStaff(cases: GasCase[], prefs: AttendingPrefs[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const n of [
    // U3.7 (S-083): the welcome sample's synthetic attending is never a staff name for a real case.
    ...cases.filter((c) => !isSample(c.draft)).map((c) => c.draft.attending),
    ...prefs.map((p) => p.name),
  ]) {
    const t = n.trim();
    if (t && mayReuse("attending", t) && !seen.has(t.toLowerCase())) {
      seen.add(t.toLowerCase());
      out.push(t);
    }
  }
  return out;
}

export const PLAN_FORM_SOURCE = "plan-form";

/**
 * W-07: saves the plan form on the case and keeps its "Your plan" items in step with it. Items the form no longer has
 * are removed unless ticked; ticked items stay ticked; new lines are added. Other inputs' items are never touched.
 */
export function applyPlanForm(
  c: GasCase,
  form: PlanForm,
  now: Date,
): { case: GasCase; added: number; removed: number } {
  const lines = planFormLines(form);
  if (!same(c.planForm ? planFormLines(c.planForm) : [], lines)) {
    // An edit may leave too little to request again. Never retry the old plan.
    c = { ...c };
    delete c.buildPending;
  }
  const want = new Set(lines.map((l) => l.toLowerCase()));
  const before = c.checklist.length;
  const kept = c.checklist.filter(
    (i) =>
      i.source !== PLAN_FORM_SOURCE || i.done || want.has(i.text.toLowerCase()),
  );
  const removed = before - kept.length;
  const r = addItems(
    { ...c, checklist: kept },
    lines.map((text) => ({
      text,
      from: "plan" as const,
      phase: "Your plan",
      source: PLAN_FORM_SOURCE,
    })),
  );
  if (!r.added && !removed && c.planForm)
    return {
      case: { ...c, planForm: form, updatedAt: iso(now) },
      added: 0,
      removed: 0,
    };
  const parts = [r.added ? `+${r.added}` : "", removed ? `−${removed}` : ""]
    .filter(Boolean)
    .join(" ");
  const next = event(
    { ...r.case, planForm: form },
    {
      input: "manual",
      added: `plan form saved${parts ? ` (${parts} ${r.added + removed === 1 ? "item" : "items"})` : ""}`,
    },
    now,
  );
  return {
    case: { ...next, status: deriveStatus(next) },
    added: r.added,
    removed,
  };
}

// ---------------------------------------------------------------------------------------------------------------
// E-33b (D-53): the AI case build applied to a case.

const BUILD_TO_DRAFT = [
  "procedure",
  "attending",
  "category",
  "anesthesia",
  "airwayTechniques",
  "vascularAccess",
  "monitoring",
] as const satisfies readonly EnrichField[];

export type AppliedBuild = {
  case: GasCase;
  /** Lines for "what this added". */
  added: string[];
  /** Preferences the plan attributes to the attending; nothing is saved until the resident confirms (F-09). */
  attendingProposals: string[];
  calculators: MergedBuild["calculators"];
  /** Questions from the build, plus any where the build disagrees with a value already on the case. */
  questions: MergedBuild["questions"];
};

/**
 * Applies a merged build (content/ai/caseBuild.ts) to a case. Same rules as W-04: only blank draft fields are filled,
 * nothing the resident set is overwritten, and each part is its own history entry with its own undo. The rules' fields
 * and the model's suggested fields are separate entries, so the resident can drop the suggestions alone. Age band and
 * ASA are never written here (a board line or the resident may have set them); a different value becomes a question.
 * Plan items keep the resident's words and carry `suggested`. Setups add their curated checklists.
 */
export function applyCaseBuild(
  c: GasCase,
  m: MergedBuild,
  input: "plan" | "dictation",
  now: Date,
  checklistFor: (setupId: string) => CaseChecklist | undefined,
  setupTitle: (setupId: string) => string,
): AppliedBuild {
  const added: string[] = [];
  const questions = [...m.questions];
  let next = c;
  if (c.draft.kind === "procedure") {
    const d = c.draft;
    const check = (k: "ageBand" | "asa", label: string) => {
      const v = m.fields[k]?.value;
      if (v === undefined || String(v) === String(d[k])) return;
      // An open board question (D-33a) already offers every value; the draft's value there is only a placeholder.
      if ((c.asks ?? []).some((a) => a.field === k)) return;
      if (!questions.some((q) => q.field === k))
        questions.push({
          field: k,
          question: label,
          options: [String(d[k]), String(v)],
        });
    };
    check("ageBand", "Patient age band?");
    check("asa", "ASA class?");
  }
  for (const from of ["rules", "suggested"] as const) {
    const draft: Record<string, unknown> = { ...next.draft };
    const fields: FieldChange[] = [];
    for (const k of BUILD_TO_DRAFT) {
      const f = m.fields[k];
      if (!f || f.from !== from || (k === "category" && asksCategory(c))) continue;
      if (
        next.draft.kind !== "procedure" &&
        k !== "procedure" &&
        k !== "attending"
      )
        continue;
      const v = LIST_DRAFT.has(k) ? [f.value].flat() : [f.value].flat()[0];
      if (blank(v) || !blank(draft[k])) continue;
      fields.push({
        field: k,
        before: draft[k],
        after: v,
        ...(from === "suggested" ? { suggested: true } : {}),
      });
      draft[k] = v;
    }
    if (!fields.length) continue;
    const words = fields.map((f) => FIELD_WORDS[f.field]).join(", ");
    next = event(
      { ...next, draft: draft as unknown as AcgmeCase },
      {
        input,
        added:
          from === "suggested"
            ? `suggested ${words} from the plan`
            : `filled ${words} from the plan`,
        fields,
      },
      now,
    );
    added.push(from === "suggested" ? `Suggested ${words}` : `Filled ${words}`);
  }
  if (m.prepare.length) {
    const source = `suggested-${next.history.length}`;
    const r = addItems(
      next,
      m.prepare
        .filter((p) => !c.dismissedSuggestions?.includes(suggestionKey(p.item)))
        .map((p) => ({
          text: p.item,
          from: "plan" as const,
          phase: p.phase,
          source,
          suggested: true,
        })),
    );
    if (r.added) {
      next = event(
        r.case,
        {
          input,
          added: `+${r.added} suggested item${r.added === 1 ? "" : "s"} from the plan`,
          source,
        },
        now,
      );
      added.push(`+${r.added} suggested item${r.added === 1 ? "" : "s"}`);
    }
  }
  for (const id of m.setupIds) {
    if (next.setupIds.includes(id)) continue;
    const list = checklistFor(id);
    if (!list) continue;
    const proc = m.fields.procedure;
    const r = addChecklist(
      next,
      list,
      setupTitle(id),
      now,
      proc ? proc.evidence || [proc.value].flat()[0] : undefined,
    );
    next = r.case;
    if (r.added) added.push(`+${counted(r.added, "item")} from ${setupTitle(id)}`);
  }
  const attendingProposals = m.fields.attending
    ? m.attendingPrefs.map((p) => p.item)
    : [];
  return {
    case: { ...next, status: deriveStatus(next) },
    added,
    attendingProposals,
    calculators: m.calculators,
    questions,
  };
}

/**
 * E-33e: a finished case-builder call applied to the case the rules already filled. Suggestions fill only blanks
 * (applyCaseBuild); suggested calculators and the questions on single-value fields are kept on the case for the case
 * page; a call that ended on the rules leaves at most one history line saying why.
 */
export function withBuild(
  c: GasCase,
  o: BuildOutcome,
  input: "plan" | "dictation",
  now: Date,
  checklistFor: (setupId: string) => CaseChecklist | undefined,
  setupTitle: (setupId: string) => string,
): GasCase {
  if (o.kind === "rules") {
    const note = outcomeNote(o);
    return note ? event(c, { input, added: note }, now) : c;
  }
  const r = applyCaseBuild(c, o.merged, input, now, checklistFor, setupTitle);
  const tools = [
    ...(r.case.suggestedTools ?? []),
    ...r.calculators
      .filter(
        (t) =>
          !(r.case.suggestedTools ?? []).some((x) => x.toolId === t.toolId),
      )
      .map((t) => ({ toolId: t.toolId, why: t.why })),
  ];
  const asks: CaseAsk[] = r.questions
    .filter((q) => ASK_FIELDS.has(q.field) && q.options.length >= 2 && !(q.field === "category" && asksCategory(c)))
    .map((q) => ({
      field: q.field as CaseAsk["field"],
      question: q.question,
      options: [...new Set(q.options)].slice(0, 8),
      // S-456: in place of Gas's own question it is still one nobody has answered.
      ...(r.case.asks?.some((a) => a.board && a.field === q.field) ? { board: true as const } : {}),
    }));
  // Questions still open on the case stay unless this build asks about the same field again.
  const kept = (r.case.asks ?? []).filter(
    (a) => !asks.some((q) => q.field === a.field),
  );
  const allAsks = [...kept, ...asks];
  return {
    ...r.case,
    builds: [buildRecord(o.source, now), ...(c.builds ?? [])],
    ...(tools.length ? { suggestedTools: tools } : {}),
    ...(allAsks.length ? { asks: allAsks } : {}),
  };
}

/** E-33e: the resident answered one of the case builder's questions; the answer goes on the draft and the ask closes. */
/**
 * E-27 (D-22, D-55): every value the ACGME form accepts for an asked field, for the "Other" choice when the question
 * offered only some of them; undefined for the attending, which is typed.
 */
export function askAllowed(field: CaseAsk["field"]): string[] | undefined {
  if (field === "ageBand") return [...ageBands];
  if (field === "asa") return ["1", "2", "3", "4", "5", "6"];
  if (field === "category") return [...procedureCategories];
  return undefined;
}

/** E-27: the question offers "Other" when the field takes values its options leave out. */
export const askHasOther = (a: CaseAsk) => {
  const all = askAllowed(a.field);
  return !all || all.some((v) => !a.options.includes(v));
};

export function answerAsk(
  c: GasCase,
  field: CaseAsk["field"],
  value: string,
  now: Date,
  other = false,
): GasCase {
  const ask = (c.asks ?? []).find((a) => a.field === field);
  // An option Gas offered, or, through "Other" (E-27), any value the ACGME form accepts for that field; never a guess.
  if (!ask || (!other && !ask.options.includes(value))) return c;
  const procedureOnly = field === "asa" || field === "category";
  if (procedureOnly && c.draft.kind !== "procedure") return c;
  // S-601: "No listed category" is an answer where the question offers it; the key stays, as S-300 keeps it.
  const none = field === "category" && value === NO_CATEGORY && ask.options.includes(value);
  const v = none ? undefined : field === "asa" ? Number(value) : value.trim();
  const valid =
    field === "ageBand"
      ? (ageBands as readonly string[]).includes(value)
      : field === "asa"
        ? [1, 2, 3, 4, 5, 6].includes(v as number)
        : field === "category"
          ? none || (procedureCategories as readonly string[]).includes(value)
          : typeof v === "string" && v.length > 0 && v.length <= 60;
  if (!valid) return c;
  const asks = (c.asks ?? []).filter((a) => a.field !== field);
  const next: GasCase = {
    ...c,
    draft: { ...c.draft, [field]: v } as AcgmeCase,
    updatedAt: iso(now),
  };
  if (asks.length) next.asks = asks;
  else delete next.asks;
  return { ...next, status: deriveStatus(next) };
}

const LIST_DRAFT = new Set<EnrichField>([
  "anesthesia",
  "airwayTechniques",
  "vascularAccess",
  "monitoring",
]);

/** E-33b: draft fields that still hold a suggested value the resident has not changed or undone. */
export function suggestedFields(c: GasCase): EnrichField[] {
  const out = new Set<EnrichField>();
  const d = c.draft as unknown as Record<string, unknown>;
  for (const h of c.history) {
    if (h.undone) continue;
    for (const f of h.fields ?? []) {
      if (f.suggested && same(d[f.field], f.after)) out.add(f.field);
      else out.delete(f.field);
    }
  }
  return [...out];
}

/** E-25: tries before Gas stops asking again, and how long a waiting request is kept. */
export const PENDING_MAX_ATTEMPTS = 5;
export const PENDING_MAX_DAYS = 7;

/** Retire ineligible work before the next send. Keep a reason beside the original waiting notice. */
export function retireBuild(c: GasCase, now: Date): GasCase {
  if (!c.buildPending) return c;
  const next = event(
    c,
    {
      input: c.buildPending.input,
      added:
        "The request for suggestions has closed. Your saved plan stays on this phone.",
    },
    now,
  );
  delete next.buildPending;
  return next;
}

/**
 * E-25: after a case-builder call, keep, count or clear the request waiting on this case. Only "offline" and "server"
 * are worth another try; every other outcome (built, signed out, budget, refused) ends the wait. The case always keeps
 * what the rules filled.
 */
export function withPending(
  c: GasCase,
  o: BuildOutcome,
  input: "plan" | "dictation",
  plan: { clean: string; staff: string[] },
  now: Date,
): GasCase {
  const retry =
    o.kind === "rules" && (o.reason === "offline" || o.reason === "server");
  if (!retry) {
    if (!c.buildPending) return c;
    const next = { ...c };
    delete next.buildPending;
    return next;
  }
  const prev = c.buildPending;
  const attempts = (prev?.attempts ?? 0) + 1;
  const since = prev?.since ?? iso(now);
  const age = (now.getTime() - new Date(since).getTime()) / 86_400_000;
  if (attempts >= PENDING_MAX_ATTEMPTS || age > PENDING_MAX_DAYS) {
    const next = event(
      c,
      {
        input,
        added: `Suggestions from the plan could not be fetched after ${attempts} tries; the case keeps what Gas read on the phone.`,
      },
      now,
    );
    delete next.buildPending;
    return next;
  }
  const pending: BuildPending = {
    input,
    text: plan.clean,
    staff: plan.staff,
    attempts,
    since,
  };
  return prev
    ? { ...c, buildPending: pending }
    : event(
        { ...c, buildPending: pending },
        {
          input,
          added:
            o.reason === "offline"
              ? "No connection: Gas will ask for suggestions from the plan when the phone is back online. Everything on the phone works now."
              : "The suggestion server did not answer: Gas will try again later. Everything on the phone works now.",
        },
        now,
      );
}

/** E-25: cases whose case-builder request is still waiting. */
export const pendingBuilds = (cases: GasCase[]) =>
  cases.filter((c) => c.buildPending);
