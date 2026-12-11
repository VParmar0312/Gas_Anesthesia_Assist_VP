/**
 * M-15: the checklists for a planned case on tonight's board. The board label (already de-identified) is matched to
 * Jaffe setups with the plan parser's procedure index (E-06); each match opens that setup's checklist.
 */
import { findProcedure } from "./acgme/parsePlan";
import { caseSetupIndex as caseSetups } from "./caseSetupIndex";

export type BoardChecklist = { setupId: string; title: string };

export function checklistsForLabel(label: string, max = 2): BoardChecklist[] {
  const hit = findProcedure(label);
  if (!hit) return [];
  return hit.setupIds.slice(0, max).map((id) => ({
    setupId: id,
    title: (caseSetups.find((s) => s.id === id)?.title ?? id).replace(
      /: case setup$/,
      "",
    ),
  }));
}
