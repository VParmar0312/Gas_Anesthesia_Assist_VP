/**
 * Ask-to-finish logging (ops/v3/fable/05-CASE-FLOW-SPEC.md §6.3, packet 005): the questions Gas asks when a case is
 * logged, one per ACGME field the draft still owes. Pure: no storage, no network, no model. It widens `CaseAsk`
 * (four fields) and `owed()` (which only names fields) into one ordered list a sheet can render.
 *
 * Gas never guesses an ACGME field (E-27, D-22): every option is a value the ACGME form accepts, or, for the two
 * typed fields, a name the resident has used before. A `suggested` value is only a pre-selected chip.
 */
import {
  anesthesiaTypes,
  caseProblems,
  type AcgmeCase,
  type AnesthesiaType,
  type PainEntry,
} from "./acgme/caseModel";
import { validCaseDate } from "./acgme/caseDate";
import { isWordField, type WordField, wordQuestion, wordsOf } from "./acgme/caseWords";
import { editDraft } from "./acgme/graduation";
import type { Residency } from "./acgme/pace";
import { boardAsa } from "./boardAsa";
import { dayTitle } from "../utils/dayTitle";
import {
  answerAsk,
  askAllowed,
  deriveStatus,
  NO_CATEGORY,
  owed,
  suggestedFields,
  type CaseAsk,
  type GasCase,
} from "./caseWorkspace";
import { pageHad } from "./oneSet";
import { typedProblem } from "./typedFields";

export type LogField =
  | "anesthesia"
  | "ageBand"
  | "category"
  | "asa"
  | "yearInProgram"
  | "attending"
  | "site";

export interface LogQuestion {
  field: LogField;
  question: string;
  /** At most `MAX_SHOWN`; for a typed field, names from the resident's history (possibly none). */
  options: string[];
  /** Every value the form accepts for the field; undefined for a typed field (attending, site). */
  allowed?: string[];
  /** A pre-selected option: a value the caller vouches for, or a history default. Always one of the accepted values. */
  suggested?: string;
  hint?: string;
  /** More than one answer may be chosen (anesthesia type: two major techniques in one case both count). */
  multi: boolean;
  /** "Other" opens the remaining accepted values, or a text field for a typed field. */
  allowOther: boolean;
}

export interface LogContext {
  /** Attendings and sites the resident has used, most recent first. Staff names, never patient text. */
  attendings?: readonly string[];
  sites?: readonly string[];
  /** Values the caller vouches for as a default (05 §6.2 class C). Ignored unless the form accepts them. */
  suggested?: Partial<Record<LogField, string>>;
}

export const MAX_SHOWN = 5;
/** 05 §6.4: one to three questions are serial cards; four or more use the chip form. */
export const FORM_AT = 4;
const MAX_TYPED = 60;

/** What decides the counts comes first, then ASA and year, then the two typed fields (05 §6.3 invariant 3). */
export const LOG_ORDER: readonly LogField[] = [
  "anesthesia",
  "ageBand",
  "category",
  "asa",
  "yearInProgram",
  "attending",
  "site",
];

/** The words `caseProblems` and `openRequiredAsks` use for each field. */
const OWED_WORD: Record<string, LogField> = {
  "Anesthesia type": "anesthesia",
  "Patient age band": "ageBand",
  "ASA class": "asa",
  "Year in program": "yearInProgram",
  Attending: "attending",
  Site: "site",
};

const TEXT: Record<LogField, { question: string; hint?: string }> = {
  anesthesia: {
    question: "Anesthesia type?",
    hint: "Choose every major technique used.",
  },
  ageBand: { question: "Patient age band?" },
  category: { question: "Procedure category?" },
  asa: { question: "ASA class?" },
  yearInProgram: { question: "Year in program?" },
  attending: { question: "Attending?" },
  site: { question: "Site?" },
};

function accepted(field: LogField): string[] | undefined {
  if (field === "anesthesia") return [...anesthesiaTypes];
  if (field === "yearInProgram") return ["1", "2", "3", "4"];
  if (field === "attending" || field === "site") return undefined;
  return askAllowed(field);
}

const uniq = (xs: readonly string[]) => [
  ...new Set(xs.map((x) => x.trim()).filter(Boolean)),
];

/** Problems no question can settle (a malformed case label or date): Gas sets these, so they are faults to show. */
export function unaskable(c: GasCase): string[] {
  return owed(c).filter((w) => !(w in OWED_WORD));
}

/** Fields that need an answer: owed by the draft, or left open by a question already on the case. */
function openFields(c: GasCase): Map<LogField, CaseAsk | undefined> {
  const open = new Map<LogField, CaseAsk | undefined>();
  // ASA, anesthesia type and category exist only on a procedure case; answerAsk refuses them elsewhere, so a
  // question left on a pain case for one of them is not asked (it could never be answered).
  const applies = (f: LogField) =>
    c.draft.kind === "procedure" ||
    (f !== "asa" && f !== "category" && f !== "anesthesia");
  for (const w of owed(c)) {
    const f = OWED_WORD[w];
    if (f && applies(f)) open.set(f, undefined);
  }
  for (const a of c.asks ?? []) if (applies(a.field)) open.set(a.field, a);
  return open;
}

/** B06: the ASA class the resident typed in the case's own words ("asa 4E"), while the case still asks for it. */
const typedAsa = (c: GasCase) =>
  c.draft.kind === "procedure" ? boardAsa(c.draft.procedure)?.patch : undefined;

/** B06: Emergency follows the class the resident typed with an E: on when that class is chosen, off again when the
 * class moves off it. A class that did not change, or any other move, leaves the switch as the resident set it. */
function withTypedE(before: GasCase, next: GasCase): GasCase {
  const written = typedAsa(before);
  if (
    !written?.emergency ||
    before.draft.kind !== "procedure" ||
    next.draft.kind !== "procedure"
  )
    return next;
  const asked = before.asks?.some((a) => a.field === "asa");
  const now = next.draft.asa;
  if (!asked && now === before.draft.asa) return next;
  if (now !== written.asa && (asked || before.draft.asa !== written.asa))
    return next;
  return { ...next, draft: { ...next.draft, emergency: now === written.asa } };
}
const typedEHint = (asa: number) =>
  `You typed ASA ${asa}E. Choosing ${asa} also turns on Emergency.`;
/** The draft fields an answer changed, for the log's own copy of a logged case: the class takes Emergency with it only
 * when the answer turned it on or off, and the date its year in program only when that changed (S-239). */
export const savedFields = (
  field: ReopenField,
  before: GasCase,
  after: GasCase,
): string[] => {
  const e = (c: GasCase) => c.draft.kind === "procedure" && c.draft.emergency;
  const year = (["yearInProgram", "yearByHand"] as const).filter(
    (f) => f !== field && before.draft[f] !== after.draft[f],
  );
  return field === "asa" && e(before) !== e(after)
    ? ["asa", "emergency"]
    : [field, ...year];
};

export function logQuestions(
  c: GasCase,
  context: LogContext = {},
): LogQuestion[] {
  const open = openFields(c);
  const out: LogQuestion[] = [];
  for (const field of LOG_ORDER) {
    if (!open.has(field)) continue;
    const ask = open.get(field);
    const listed = accepted(field);
    // S-601: "No listed category" is no value of the form; it is an answer where the case's own question offers it.
    const all = ask?.options.includes(NO_CATEGORY) && listed ? [...listed, NO_CATEGORY] : listed;
    const typed = !all;
    const written = field === "asa" && ask ? typedAsa(c) : undefined;
    let options: string[];
    // S-539: what this page had before the log's blank took its place, first and marked Suggested.
    const had = field === "attending" || field === "site" ? pageHad(c, field)?.trim() : undefined;
    const before = had && !typedProblem(had) ? had : undefined;
    if (typed) {
      const history =
        field === "attending" ? context.attendings : context.sites;
      options = uniq([...(before ? [before] : []), ...(ask?.options ?? []), ...(history ?? [])])
        .filter((x) => x.length <= MAX_TYPED)
        .slice(0, MAX_SHOWN - 1);
    } else {
      // A question already on the case narrows the choices; values the form refuses are dropped, never shown.
      const offered = ask ? ask.options.filter((o) => all.includes(o)) : [];
      options = (offered.length ? offered : all).slice(0, MAX_SHOWN);
    }
    const wanted =
      context.suggested?.[field] ??
      (written ? String(written.asa) : undefined) ??
      before ??
      (field === "site" ? context.sites?.[0]?.trim() : undefined);
    const suggested =
      wanted && (typed ? options.includes(wanted) : all.includes(wanted))
        ? wanted
        : undefined;
    // A suggested value outside the shown options would be invisible; show it in place of the last option.
    if (suggested && !options.includes(suggested))
      options = [...options.slice(0, MAX_SHOWN - 1), suggested];
    const q: LogQuestion = {
      field,
      question: TEXT[field].question,
      options,
      multi: field === "anesthesia",
      allowOther: typed || all.some((v) => !options.includes(v)),
    };
    if (all) q.allowed = all;
    if (suggested) q.suggested = suggested;
    if (TEXT[field].hint) q.hint = TEXT[field].hint;
    if (written?.emergency)
      q.hint = typedEHint(written.asa);
    out.push(q);
  }
  return out;
}

/** How the sheet presents them (05 §6.4). */
export function logMode(
  questions: readonly LogQuestion[],
): "none" | "cards" | "form" {
  if (!questions.length) return "none";
  return questions.length >= FORM_AT ? "form" : "cards";
}

/**
 * The resident's answer goes on the draft. Returns the same case, unchanged, when the field is not open or a value
 * is not one the form accepts; nothing is ever coerced to a near value.
 */
export function answerLogQuestion(
  c: GasCase,
  field: LogField,
  values: readonly string[],
  now: Date,
): GasCase {
  const open = openFields(c);
  if (!open.has(field) || !values.length) return c;
  const ask = open.get(field);
  if (
    ask &&
    field !== "anesthesia" &&
    field !== "yearInProgram" &&
    field !== "site"
  ) {
    if (values.length !== 1) return c;
    if (field === "attending" && typedProblem(values[0])) return c;
    const next = answerAsk(c, field, values[0], now, true);
    return field === "asa" && next !== c ? withTypedE(c, next) : next;
  }
  const all = accepted(field);
  let patch: Partial<Record<string, unknown>>;
  if (field === "anesthesia") {
    const picked = uniq(values);
    if (c.draft.kind !== "procedure" || picked.some((v) => !all!.includes(v)))
      return c;
    // Kept in the form's own order, whatever order they were tapped in.
    patch = {
      anesthesia: anesthesiaTypes.filter((t) =>
        picked.includes(t),
      ) as AnesthesiaType[],
    };
  } else if (values.length !== 1) {
    return c;
  } else if (all) {
    if (!all.includes(values[0])) return c;
    if (
      (field === "asa" || field === "category") &&
      c.draft.kind !== "procedure"
    )
      return c;
    patch = {
      [field]:
        field === "asa" || field === "yearInProgram"
          ? Number(values[0])
          : values[0],
    };
  } else {
    const v = values[0].trim();
    // D-07: a typed name is a staff name or a site; anything else the de-identifier recognises is refused, not kept.
    if (!v || v.length > MAX_TYPED || typedProblem(v)) return c;
    patch = { [field]: v };
  }
  const next: GasCase = {
    ...c,
    draft: editDraft(c.draft, patch as Partial<AcgmeCase>),
    updatedAt: now.toISOString(),
  };
  return { ...next, status: deriveStatus(next) };
}

/** True when nothing is owed and no question is open: the case can be logged without "Finish later". */
export const readyToLog = (c: GasCase) =>
  !caseProblems(c.draft).length && !logQuestions(c).length;

/**
 * U3.3 (S-005, S-102): every row of the confirmation card reopens its own question. Date and pain entry are never asked
 * by logQuestions (Gas sets the date; a pain case is made as one), so they sit outside LOG_ORDER and the ask flow and
 * answerLogQuestion are unchanged. A reopened question asks for any value the form accepts, whether or not the field is
 * owed; the value on the case is named in the hint and, when it is among the answers shown, is the chosen one
 * (`picked`, S-276). The multi Anesthesia question starts with the case's techniques chosen, so an added technique
 * never drops one already there. A value that is still a suggestion keeps its
 * Suggested mark on the reopened card, as on the row that opened it (D-51, rule 10): `suggested` for one value,
 * `suggestedPicked` for two or more chosen techniques.
 */
export type ReopenField = LogField | "date" | "pain" | "lifeThreatening";
/** S-523: and every field a tapped row of the entry can change. */
export type EntryField = ReopenField | WordField;

export { NO_CATEGORY };
const lifeThreatening = ["None", "Trauma", "Non-trauma"];

/**
 * U3.3 fix (D-51): the fields whose value can still be a suggestion (E-33b suggestedFields), on the confirmation row and
 * on the question it reopens alike. The date, year, site and pain entry are never marked.
 */
export const SUGGESTABLE_FIELDS: ReadonlySet<ReopenField> = new Set<ReopenField>([
  "ageBand",
  "asa",
  "anesthesia",
  "category",
  "attending",
]);

/** True when the field's value on the case is still a suggestion the resident has not changed (D-51). */
export const stillSuggested = (c: GasCase, field: ReopenField): boolean =>
  SUGGESTABLE_FIELDS.has(field) && (suggestedFields(c) as string[]).includes(field);

/** The three pain entries of the ACGME form, in the PainEntry type's order. */
export const painEntries: readonly PainEntry[] = [
  "New patient evaluation",
  "Post-operative evaluation",
  "Pain procedure",
];

export interface ReopenContext extends LogContext {
  /** The phone's local day, YYYY-MM-DD, for the recent-day chips of the date question. */
  today?: string;
}

export interface ReopenQuestion extends Omit<LogQuestion, "field"> {
  field: EntryField;
  /** Words to show for an option whose value is not itself readable (a date). */
  labels?: Record<string, string>;
  /**
   * The case's own answers, already chosen when the card opens. When they are still a
   * suggestion they are marked: `suggested` for one technique, `suggestedPicked` for two or more.
   */
  picked?: string[];
  /** Chosen answers that are still a suggestion, each marked Suggested (a reopened list of two or more techniques). */
  suggestedPicked?: string[];
  /** S-523: the answer can be none of them. */
  mayBeEmpty?: true;
}

const shiftDay = (iso: string, n: number) => {
  const t = new Date(`${iso}T12:00:00Z`);
  t.setUTCDate(t.getUTCDate() + n);
  return t.toISOString().slice(0, 10);
};

/** How many recent days the date question offers as chips (today first). */
export const RECENT_DAYS = MAX_SHOWN;

/**
 * U3.5 (S-007): the recent days a case date is chosen from, today first, each with its chip word: "Today",
 * "Yesterday", then the day as Today's title writes it. The date question below and the Log tab's confirm sheet
 * share it. No days for a today that is not a valid case date.
 */
export function recentDays(today: string): { day: string; label: string }[] {
  if (!validCaseDate(today)) return [];
  return Array.from({ length: RECENT_DAYS }, (_, n) => {
    const day = shiftDay(today, -n);
    return { day, label: n === 0 ? "Today" : n === 1 ? "Yesterday" : dayTitle(day) };
  });
}

const REOPEN_TEXT: Record<"date" | "pain" | "lifeThreatening", { question: string }> = {
  lifeThreatening: { question: "Life-threatening pathology?" },
  date: { question: "Case date?" },
  pain: { question: "Pain entry?" },
};

/** The value on the case now, in words, for the hint. */
function shownValue(c: GasCase, field: ReopenField): string | undefined {
  const d = c.draft;
  let v: string | undefined;
  if (field === "date") v = validCaseDate(d.date) ? dayTitle(d.date) : undefined;
  else if (field === "pain") v = d.kind === "pain" ? d.pain : undefined;
  else if (field === "anesthesia")
    v = d.kind === "procedure" ? d.anesthesia.join(", ") : undefined;
  else if (field === "asa" || field === "category" || field === "lifeThreatening")
    v = d.kind === "procedure" && d[field] ? String(d[field]) : undefined;
  else v = String(d[field] ?? "").trim();
  return v || undefined;
}

/** The fields a case's draft has: ASA, anesthesia type and category only on a procedure case, pain entry only on a pain case. */
export function reopenApplies(c: GasCase, field: EntryField): boolean {
  if (field === "asa" || field === "category" || field === "anesthesia" || field === "lifeThreatening" || isWordField(field))
    return c.draft.kind === "procedure";
  if (field === "pain") return c.draft.kind === "pain";
  return true;
}

/**
 * S-300: the questions a tapped row opens. The Category row opens both optional fields that count toward a minimum, so
 * the entry has one row for them; every other row opens its own.
 */
export const reopenFields = (field: EntryField): EntryField[] =>
  field === "category" ? ["category", "lifeThreatening"] : [field];

/** The question a tapped confirmation row reopens; undefined for a field this case's draft does not have. */
export function reopenQuestion(
  c: GasCase,
  field: EntryField,
  context: ReopenContext = {},
): ReopenQuestion | undefined {
  if (!reopenApplies(c, field)) return undefined;
  if (isWordField(field)) {
    const now = wordsOf(c.draft, field);
    return { ...wordQuestion(field, now), ...(suggestedFields(c).includes(field) ? { suggestedPicked: [...now] } : {}) };
  }
  // S-276: while the case still asks for its ASA class or age band the draft holds only the form's placeholder (B04,
  // caseWorkspace.ts knownFacts), so the card neither names it nor draws it as the chosen answer.
  const placeholder = (field === "asa" || field === "ageBand") && (c.asks ?? []).some((a) => a.field === field);
  const now = placeholder ? undefined : shownValue(c, field);
  // U3.3 fix (D-51, rule 10): a value still suggested is marked on the card as on the row that opened it.
  const marked = !!now && stillSuggested(c, field);
  const base =
    field === "date" || field === "pain" || field === "lifeThreatening" ? REOPEN_TEXT[field] : TEXT[field];
  const written = field === "asa" ? typedAsa(c) : undefined;
  const hint =
    [
      now ? `Now: ${now}.` : "",
      "hint" in base && base.hint ? base.hint : "",
      written?.emergency && String(written.asa) !== now ? typedEHint(written.asa) : "",
    ]
      .filter(Boolean)
      .join(" ") || undefined;
  const q = (x: Omit<ReopenQuestion, "field" | "question" | "hint">) => {
    const out: ReopenQuestion = { field, question: base.question, ...x };
    if (hint) out.hint = hint;
    // S-276: the answer on the case is announced and drawn as the chosen one.
    const value = field === "date" ? c.draft.date : now;
    if (!out.picked && value && out.options.includes(value)) out.picked = [value];
    return out;
  };
  if (field === "date") {
    const days = recentDays(context.today ?? "");
    const options = days.map((d) => d.day);
    const labels = Object.fromEntries(days.map((d) => [d.day, d.label]));
    // A typed date ("Other") is checked with validCaseDate (reopenProblem); there is no list of accepted values.
    return q({ options, labels, multi: false, allowOther: true });
  }
  if (field === "pain") {
    const all = [...painEntries];
    return q({ options: all, allowed: all, multi: false, allowOther: false });
  }
  if (field === "lifeThreatening")
    return q({ options: lifeThreatening, allowed: lifeThreatening, multi: false, allowOther: false });
  const all = accepted(field);
  if (!all) {
    const history = field === "attending" ? context.attendings : context.sites;
    let options = uniq(history ?? [])
      .filter((x) => x.length <= MAX_TYPED)
      .slice(0, MAX_SHOWN - 1);
    if (!marked) return q({ options, multi: false, allowOther: true });
    // A suggested attending outside the names shown would be invisible; show it in place of the last one.
    const value = now!;
    if (!options.includes(value))
      options = [...options.slice(0, MAX_SHOWN - 2), value];
    return q({ options, multi: false, allowOther: true, suggested: value });
  }
  if (field === "anesthesia") {
    // U3.3 review fix: the techniques already on the case start chosen, so adding Spinal to a General case keeps
    // General (Done answers with the whole list). They are always among the answers shown, in the form's order.
    const picked =
      c.draft.kind === "procedure"
        ? all.filter((v) => (c.draft as { anesthesia: string[] }).anesthesia.includes(v))
        : [];
    const options = all.filter(
      (v, i) => i < MAX_SHOWN || picked.includes(v),
    );
    const out = q({
      options,
      allowed: all,
      multi: true,
      allowOther: all.length > options.length,
      picked,
    });
    // U3.3 fix (D-51): techniques that are still a suggestion are chosen and marked, never chosen silently.
    if (marked && picked.length === 1) out.suggested = picked[0];
    else if (marked && picked.length > 1) out.suggestedPicked = [...picked];
    return out;
  }
  let options = all.slice(0, MAX_SHOWN);
  const value = marked && all.includes(now!) ? now! : undefined;
  // A suggested value outside the shown options would be invisible; show it in place of the last option.
  if (value && !options.includes(value))
    options = [...options.slice(0, MAX_SHOWN - 1), value];
  // S-300: a category on the case can be taken off again; the answer stands last, after the listed ones.
  const asked = field === "category" && !!c.asks?.some((a) => a.field === field);
  const off = field === "category" && (now || asked) ? [NO_CATEGORY] : [];
  const out = q({
    options: [...options, ...off],
    allowed: [...all, ...off],
    multi: false,
    allowOther: all.length > options.length,
  });
  if (value) out.suggested = value;
  return out;
}

/** Why a typed answer to a reopened question may not be kept (QuestionCard's `problem`), or undefined when it may. */
export function reopenProblem(
  field: EntryField,
  typed: string,
): string | undefined {
  if (field === "date")
    return validCaseDate(typed.trim())
      ? undefined
      : "Type the date as year-month-day, for example 2026-01-31.";
  return typedProblem(typed);
}

/**
 * U3.3: the resident changed a field from the confirmation card. The same checks as answerLogQuestion (only a value
 * the form accepts; a typed name the de-identifier passes, D-07; never coerced), but the field need not be open. A
 * question already on the case for that field closes. Returns the same case when nothing would change, so an
 * unchanged answer writes nothing (services/workspaceLog.ts editCaseFields). S-523: airway, line and monitor words have
 * their own write there (writeWords).
 */
export function changeLogAnswer(
  c: GasCase,
  field: ReopenField,
  values: readonly string[],
  now: Date,
  /** S-239: with it, a changed date brings its own year in program (editDraft). */
  residency?: Residency,
): GasCase {
  if (!values.length || !reopenApplies(c, field)) return c;
  const d = c.draft;
  let patch: Partial<Record<string, unknown>>;
  if (field === "anesthesia") {
    const picked = uniq(values);
    if (picked.some((v) => !(anesthesiaTypes as readonly string[]).includes(v)))
      return c;
    patch = {
      anesthesia: anesthesiaTypes.filter((t) =>
        picked.includes(t),
      ) as AnesthesiaType[],
    };
  } else if (values.length !== 1) {
    return c;
  } else if (field === "date") {
    const v = values[0].trim();
    if (!validCaseDate(v)) return c;
    patch = { date: v };
  } else if (field === "pain") {
    if (!(painEntries as readonly string[]).includes(values[0])) return c;
    patch = { pain: values[0] };
  } else if (field === "lifeThreatening") {
    if (!lifeThreatening.includes(values[0])) return c;
    patch = { lifeThreatening: values[0] };
  } else if (field === "category" && values[0] === NO_CATEGORY) {
    // The key stays, so the log row is cleared with the page (editCaseFields copies the keys present).
    if (d.kind === "procedure" && (d.category || c.asks?.some((a) => a.field === "category"))) patch = { category: undefined };
    else return c;
  } else {
    const all = accepted(field);
    if (all) {
      if (!all.includes(values[0])) return c;
      patch = {
        [field]:
          field === "asa" || field === "yearInProgram"
            ? Number(values[0])
            : values[0],
      };
    } else {
      const v = values[0].trim();
      // D-07: as answerLogQuestion, a typed name the de-identifier flags is refused, not kept.
      if (!v || v.length > MAX_TYPED || typedProblem(v)) return c;
      patch = { [field]: v };
    }
  }
  const draft = editDraft(d, patch as Partial<AcgmeCase>, residency);
  const asked = (c.asks ?? []).some((a) => a.field === field);
  if (!asked && JSON.stringify(draft) === JSON.stringify(d)) return c;
  const edited: GasCase = { ...c, draft, updatedAt: now.toISOString() };
  const next = field === "asa" ? withTypedE(c, edited) : edited;
  if (asked) {
    const asks = (c.asks ?? []).filter((a) => a.field !== field);
    if (asks.length) next.asks = asks;
    else delete next.asks;
  }
  return { ...next, status: deriveStatus(next) };
}
