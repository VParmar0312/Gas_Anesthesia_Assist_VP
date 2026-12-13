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
} from "./acgme/caseModel";
import {
  answerAsk,
  askAllowed,
  deriveStatus,
  owed,
  type CaseAsk,
  type GasCase,
} from "./caseWorkspace";
import { findIdentifiers } from "../utils/deidentify";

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

export function logQuestions(
  c: GasCase,
  context: LogContext = {},
): LogQuestion[] {
  const open = openFields(c);
  const out: LogQuestion[] = [];
  for (const field of LOG_ORDER) {
    if (!open.has(field)) continue;
    const ask = open.get(field);
    const all = accepted(field);
    const typed = !all;
    let options: string[];
    if (typed) {
      const history =
        field === "attending" ? context.attendings : context.sites;
      options = uniq([...(ask?.options ?? []), ...(history ?? [])])
        .filter((x) => x.length <= MAX_TYPED)
        .slice(0, MAX_SHOWN - 1);
    } else {
      // A question already on the case narrows the choices; values the form refuses are dropped, never shown.
      const offered = ask ? ask.options.filter((o) => all.includes(o)) : [];
      options = (offered.length ? offered : all).slice(0, MAX_SHOWN);
    }
    const wanted =
      context.suggested?.[field] ??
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
    if (field === "attending" && findIdentifiers(values[0], [values[0]]).length)
      return c;
    return answerAsk(c, field, values[0], now, true);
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
    if (!v || v.length > MAX_TYPED || findIdentifiers(v, [v]).length) return c;
    patch = { [field]: v };
  }
  const next: GasCase = {
    ...c,
    draft: { ...c.draft, ...patch } as AcgmeCase,
    updatedAt: now.toISOString(),
  };
  return { ...next, status: deriveStatus(next) };
}

/** True when nothing is owed and no question is open: the case can be logged without "Finish later". */
export const readyToLog = (c: GasCase) =>
  !caseProblems(c.draft).length && !logQuestions(c).length;
