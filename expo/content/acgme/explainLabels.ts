/** Labels of the minimums a case counts toward (shared by the confirm card and exports). */
import { AcgmeCase, minimumsCountedBy } from "./caseModel";
import { rules } from "./rules";

export function countsTowardLabels(c: AcgmeCase): string[] {
  const ids = minimumsCountedBy(c);
  return rules.minimums.filter((m) => ids.includes(m.id)).map((m) => m.label);
}
