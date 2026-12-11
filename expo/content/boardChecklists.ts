/**
 * M-15: the checklists for a planned case on tonight's board. The board label (already de-identified) is matched to
 * Jaffe setups with the plan parser's procedure index (E-06); each match opens that setup's checklist.
 */
import { childFromBand, findProcedure } from "./acgme/parsePlan";
import { caseSetupIndex as caseSetups } from "./caseSetupIndex";

export type BoardChecklist = { setupId: string; title: string };

/**
 * W-03f: a board line names one patient, so a page for the other age group is dropped: the line's age band decides,
 * and a line with no age is taken as an adult (a child's line nearly always carries an age). When only a pediatric
 * page matches ("pyloromyotomy"), it is kept.
 */
export function checklistsForLabel(label: string, max = 2, ageBand?: string): BoardChecklist[] {
  const hit = findProcedure(label, childFromBand(ageBand) ?? false);
  if (!hit) return [];
  return hit.setupIds.slice(0, max).map((id) => ({
    setupId: id,
    title: (caseSetups.find((s) => s.id === id)?.title ?? id).replace(
      /: case setup$/,
      "",
    ),
  }));
}
