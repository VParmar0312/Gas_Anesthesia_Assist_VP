/**
 * U3.5 (S-007): how a logged case reads in one line, shared by the Log tab, Today, the case list and search. Moved out
 * of features/QuickLog.tsx, which re-exports it.
 */
import { AcgmeCase, minimumsCountedBy } from "../../content/acgme/caseModel";
import { knownFacts } from "../../content/caseWorkspace";
import { rules } from "../../content/acgme/rules";
import { localDate } from "../../content/serviceDay";
export { localDate };

/** S-377: an ASA class or age band the case still owes is left out (content/caseWorkspace.ts givenCases). */
export function summary(c: AcgmeCase): string {
  const { asa, ageBand } = knownFacts(c);
  return (c.kind === "pain" ? [c.pain, ageBand] : [c.category, c.anesthesia.join(" + "), ageBand, asa])
    .filter(Boolean)
    .join(" · ");
}

/** S-007: the one-line count by the Save button: the minimums this case counts toward, or that it counts toward none. */
export function countsLine(c: AcgmeCase): string {
  return countsToward(c).join(" · ") || "no ACGME minimum (still logged)";
}

export function countsToward(c: AcgmeCase): string[] {
  const ids = minimumsCountedBy(c);
  return rules.minimums.filter((m) => ids.includes(m.id)).map((m) => m.label);
}
