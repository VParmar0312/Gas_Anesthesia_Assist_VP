/**
 * D-01: the ACGME anesthesiology case minimums and counting rules as versioned data (rules.v1.json), so a new
 * Program Requirements revision is a data change with its own version, not a code change (ops/ACGME-RULES.md §2).
 * The progress screens (D-16) and the corrected minimums (D-04, D-42) read only from here.
 */
import data from "./rules.v1.json";

export type Minimum = {
  id: string;
  /** Program Requirements section, e.g. "4.4.c.3.b". */
  pr: string;
  label: string;
  minimum: number;
  /** A nested minimum counts toward its parent ("of these, …"). */
  parent?: string;
  note?: string;
};

export type RuleSet = {
  id: string;
  version: number;
  specialty: string;
  source: {
    title: string;
    effective: string;
    url: string;
    sections: string;
    read: string;
    alsoChecked: string;
  };
  minimums: Minimum[];
  experienceWithoutNumber: { pr: string; label: string }[];
  notRequirements: string[];
  countingRules: { id: string; pr?: string; text: string }[];
  countingRulesSource: string;
};

export const rules: RuleSet = data;

/** Problems with a rule set; empty when it is safe to show. */
export function validateRules(r: RuleSet): string[] {
  const problems: string[] = [];
  const ids = new Set<string>();
  for (const m of r.minimums) {
    if (ids.has(m.id)) problems.push(`duplicate id ${m.id}`);
    ids.add(m.id);
    if (!/^4\.4\.[bc]\.\d+\.[a-z]$/.test(m.pr))
      problems.push(`${m.id}: unexpected PR section ${m.pr}`);
    if (!(Number.isInteger(m.minimum) && m.minimum > 0))
      problems.push(`${m.id}: minimum must be a positive integer`);
  }
  for (const m of r.minimums) {
    if (!m.parent) continue;
    const parent = r.minimums.find((p) => p.id === m.parent);
    if (!parent) problems.push(`${m.id}: parent ${m.parent} missing`);
    else if (m.minimum > parent.minimum)
      problems.push(`${m.id}: nested minimum exceeds its parent`);
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(r.source.effective))
    problems.push("effective date must be YYYY-MM-DD");
  return problems;
}

export const topLevelMinimums = () => rules.minimums.filter((m) => !m.parent);
export const nestedUnder = (id: string) =>
  rules.minimums.filter((m) => m.parent === id);
