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
import { PlannedCase } from "./board";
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
  const draft: ProcedureCase = {
    kind: "procedure",
    caseId: uniqueCaseId(takenIds, random),
    date,
    yearInProgram: ctx.yearInProgram,
    site: answers.site?.trim() || ctx.site,
    attending: p.plan.attending ?? (answers.attending?.trim() || ctx.attending),
    ageBand: ageBand!,
    asa: asa!,
    emergency: p.fields.emergency ?? false,
    anesthesia: anesthesia!,
    category: p.fields.category,
    lifeThreatening: "None",
    difficultAirway: p.fields.difficultAirway ?? "None",
    airwayTechniques: p.fields.airwayTechniques ?? [],
    vascularAccess: p.fields.vascularAccess ?? [],
    monitoring: p.fields.monitoring ?? [],
    note: p.clean.trim().slice(0, NOTE_LIMIT),
    reconcile: ["Planned from a pasted plan: check it matches what was done"],
  };
  if (p.plan.procedure) draft.procedure = p.plan.procedure.text;
  if (draft.category === undefined) delete draft.category;
  const left = caseProblems(draft);
  return left.length ? { problems: left } : { planned: { draft } };
}
