/**
 * K-29a: the one line a save adds when a new case makes an ACGME minimum met, or is the 100th, 250th or 500th in Gas.
 * "Met" is what Progress says of ACGME's own number, never of a higher target, and only a case that counts there counts
 * here (D-88). Pure: services/milestones.ts reads the stores and keeps what was shown.
 */
import { countedCases, deriveRequirements, type CaseRecord } from "../cases";
import type { AcgmeCase } from "./caseModel";
import { withoutPace } from "./pace";
import type { Start } from "./startingTotals";
import { applyTargets } from "./targets";

export const CASE_MILESTONES = [100, 250, 500] as const;

/** `before` and `after`: the log around the save, as Progress counts it. `shown`: the ids already said once. */
export function milestone(
  legacy: readonly CaseRecord[],
  before: readonly AcgmeCase[],
  after: readonly AcgmeCase[],
  start: Start,
  shown: readonly string[] = [],
): { line: string; ids: string[] } | null {
  const ids = new Set(before.map((c) => c.caseId));
  // Only what the save added: an entry that changed is no new case.
  const all = [...before, ...after.filter((c) => !ids.has(c.caseId))];
  if (all.length === before.length) return null;
  const at = (log: readonly AcgmeCase[]) => {
    const { older, counted } = countedCases(legacy, log);
    const rows = withoutPace(applyTargets(deriveRequirements([...legacy], [...log], undefined, start), {}));
    return { cases: older.length + counted.length, met: rows.filter((r) => r.status === "met") };
  };
  const [was, now] = [at(before), at(all)];
  const met = now.met.filter((r) => !was.met.some((w) => w.ruleId === r.ruleId) && !shown.includes(`met:${r.ruleId}`));
  if (met.length)
    return { line: `Minimum${met.length > 1 ? "s" : ""} met: ${met.map((r) => r.title).join(", ")}`, ids: met.map((r) => `met:${r.ruleId}`) };
  const n = CASE_MILESTONES.find((m) => was.cases < m && now.cases >= m && !shown.includes(`cases:${m}`));
  return n ? { line: `${n}th case in Gas`, ids: [`cases:${n}`] } : null;
}
