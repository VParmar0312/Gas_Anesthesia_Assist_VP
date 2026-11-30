/**
 * D-19: which entries on the ACGME form count toward each minimum, with the Program Requirements section. Built by
 * running every form choice through minimumsCountedBy (caseModel.ts), so the explainer can never disagree with the
 * counting the app does. The FAQ counting rules come from the versioned rule set.
 */
import {
  ageBands,
  anesthesiaTypes,
  minimumsCountedBy,
  procedureCategories,
  ProcedureCase,
  PainCase,
} from "./caseModel";
import { rules } from "./rules";

const base: ProcedureCase = {
  kind: "procedure",
  caseId: "G-22222",
  date: "2027-01-01",
  yearInProgram: 1,
  ageBand: "12 to <65 years",
  site: "x",
  attending: "x",
  asa: 1,
  emergency: false,
  anesthesia: ["General"],
  lifeThreatening: "None",
  difficultAirway: "None",
  airwayTechniques: [],
  vascularAccess: [],
  monitoring: [],
};

export type Explanation = {
  ruleId: string;
  pr: string;
  label: string;
  minimum: number;
  countedBy: string[];
  nestedIn?: string;
};

export function howCasesCount(): Explanation[] {
  const counted = new Map<string, string[]>();
  const add = (choice: string, ids: string[]) =>
    ids.forEach((id) => counted.set(id, [...(counted.get(id) ?? []), choice]));
  for (const a of ageBands)
    add(`Patient age ${a}`, minimumsCountedBy({ ...base, ageBand: a }));
  for (const c of procedureCategories)
    add(
      `Procedure category: ${c}`,
      minimumsCountedBy({ ...base, category: c }),
    );
  for (const t of anesthesiaTypes)
    add(`Anesthesia: ${t}`, minimumsCountedBy({ ...base, anesthesia: [t] }));
  for (const l of ["Trauma", "Non-trauma"] as const)
    add(
      `Life-threatening pathology: ${l}`,
      minimumsCountedBy({ ...base, lifeThreatening: l }),
    );
  const pain: PainCase = {
    ...base,
    kind: "pain",
    pain: "New patient evaluation",
  } as unknown as PainCase;
  add("Pain entry: New patient evaluation", minimumsCountedBy(pain));
  return rules.minimums.map((m) => ({
    ruleId: m.id,
    pr: m.pr,
    label: m.label,
    minimum: m.minimum,
    countedBy: counted.get(m.id) ?? [],
    nestedIn: m.parent
      ? rules.minimums.find((p) => p.id === m.parent)?.label
      : undefined,
  }));
}
