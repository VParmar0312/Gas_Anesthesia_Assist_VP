/**
 * E-06b (D-13, D-18, D-33): a pasted plan becomes a planned case on tonight's board, so after the case the resident
 * logs it with "Log all ready" and files it with Submit in Gas. Built only from the reviewed, de-identified plan (E-04)
 * and the resident's own answers: a required field the plan does not give (anesthesia type, age band, ASA class) must
 * be answered on the screen, never filled with a default. Year, site and attending come from the resident's usual
 * defaults, as in two-tap entry, unless the plan names one of their attendings.
 */
import {
  AgeBand,
  AnesthesiaType,
  caseProblems,
  ProcedureCase,
  uniqueCaseId,
} from "./caseModel";
import { mayBeCesarean, parseBoardLine, PlannedCase, Unconfirmed } from "./board";
import { isClinical } from "../../utils/clinicalWords";
import { isProcedureWord } from "../../utils/procedureWords";
import { ParsedPlan } from "./parsePlan";
import { Context } from "./quickLog";
import { NOTE_LIMIT } from "./siriInbox";

export type PlanAnswers = {
  anesthesia?: AnesthesiaType[];
  ageBand?: AgeBand;
  asa?: ProcedureCase["asa"];
  /** Typed by the resident when they have no earlier case to take a default from. */
  site?: string;
  attending?: string;
};

const TITLE_MAX = 60;

/** B09: the title of a case whose procedure no setup names: the resident's own de-identified words, read as a board
 * line, so tags, the age and the attending are not in it. From a longer note, the first line with a clinical word: a
 * line without one could be a name the de-identifier missed. */
function ownWords(p: ParsedPlan): string | undefined {
  const staff = p.plan.attending ? [p.plan.attending] : [];
  const lines = p.clean.split(/\r?\n/).filter((l) => l.trim());
  for (const line of lines) {
    const label = parseBoardLine(line, staff)?.label;
    if (!label) continue;
    if (
      lines.length > 1 &&
      !label.split(/[^A-Za-z&-]+/).some((w) => isClinical(w) || isProcedureWord(w))
    )
      continue;
    return label.length > TITLE_MAX
      ? `${label.slice(0, TITLE_MAX + 1).replace(/\s+\S*$/, "")}…`
      : label;
  }
  return undefined;
}

/** S-601: the category, where the text's "C/S" may be a cesarean and none was read. */
const openCategory = (p: ParsedPlan): Unconfirmed[] =>
  !p.fields.category && mayBeCesarean(p.clean) ? ["category"] : [];

/** S-479: the usual attending, for a text that names none. One Gas cannot tell ("Dr. Okafor", not saved) is asked. */
export const usualAttending = (p: Pick<ParsedPlan, "asked">, usual: string): string => (p.asked ? "" : usual);

/** The draft both paths share. `v` holds the three required values, given or (for plannedForLog) placeholders. */
function draftOf(
  p: ParsedPlan,
  answers: PlanAnswers,
  ctx: Context,
  date: string,
  takenIds: Set<string>,
  random: (() => number) | undefined,
  v: {
    anesthesia: AnesthesiaType[];
    ageBand: AgeBand;
    asa: ProcedureCase["asa"];
  },
): ProcedureCase {
  const draft: ProcedureCase = {
    kind: "procedure",
    caseId: uniqueCaseId(takenIds, random),
    date,
    yearInProgram: ctx.yearInProgram,
    site: answers.site?.trim() || ctx.site,
    attending: p.plan.attending ?? (answers.attending?.trim() || usualAttending(p, ctx.attending)),
    ageBand: v.ageBand,
    asa: v.asa,
    emergency: p.fields.emergency ?? false,
    anesthesia: v.anesthesia,
    category: p.fields.category,
    lifeThreatening: "None",
    difficultAirway: p.fields.difficultAirway ?? "None",
    airwayTechniques: p.fields.airwayTechniques ?? [],
    vascularAccess: p.fields.vascularAccess ?? [],
    monitoring: p.fields.monitoring ?? [],
    note: p.clean.trim().slice(0, NOTE_LIMIT),
    reconcile: ["Planned from a pasted plan: check it matches what was done"],
  };
  const title = p.plan.procedure?.text ?? ownWords(p);
  if (title) draft.procedure = title;
  if (draft.category === undefined) delete draft.category;
  return draft;
}

export function plannedFromPlan(
  p: ParsedPlan,
  answers: PlanAnswers,
  ctx: Context,
  date: string,
  takenIds: Set<string>,
  random?: () => number,
): { planned: PlannedCase } | { problems: string[] } {
  const anesthesia = answers.anesthesia?.length
    ? answers.anesthesia
    : p.fields.anesthesia;
  const ageBand = answers.ageBand ?? p.fields.ageBand;
  const asa = answers.asa ?? p.fields.asa;
  const problems: string[] = [];
  if (!anesthesia?.length) problems.push("Anesthesia type");
  if (!ageBand) problems.push("Patient age band");
  if (!asa) problems.push("ASA class");
  if (problems.length) return { problems };
  const draft = draftOf(p, answers, ctx, date, takenIds, random, {
    anesthesia: anesthesia!,
    ageBand: ageBand!,
    asa: asa!,
  });
  const left = caseProblems(draft);
  if (left.length) return { problems: left };
  const unconfirmed = openCategory(p);
  return { planned: unconfirmed.length ? { draft, unconfirmed } : { draft } };
}

/**
 * S-005 ("Just log it"): the same draft, made even when the plan lacks a required field, for a note pasted after the
 * case. Nothing is guessed: a missing ASA class or age band holds the placeholder tonight's board uses and is listed
 * in `unconfirmed`, so it stays owed and the log sheet asks for it (D-33a); a missing anesthesia type, site or
 * attending stays empty and owed.
 */
export function plannedForLog(
  p: ParsedPlan,
  answers: PlanAnswers,
  ctx: Context,
  date: string,
  takenIds: Set<string>,
  random?: () => number,
): PlannedCase {
  const ageBand = answers.ageBand ?? p.fields.ageBand;
  const asa = answers.asa ?? p.fields.asa;
  const draft = draftOf(p, answers, ctx, date, takenIds, random, {
    anesthesia: answers.anesthesia?.length
      ? answers.anesthesia
      : (p.fields.anesthesia ?? []),
    ageBand: ageBand ?? "12 to <65 years",
    asa: asa ?? 2,
  });
  const unconfirmed: Unconfirmed[] = [];
  if (!asa) unconfirmed.push("asa");
  if (!ageBand) unconfirmed.push("ageBand");
  unconfirmed.push(...openCategory(p));
  return unconfirmed.length ? { draft, unconfirmed } : { draft };
}
