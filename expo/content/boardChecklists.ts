/**
 * M-15: the checklists for a planned case on tonight's board. The board label (already de-identified) is matched to
 * Jaffe setups with the plan parser's procedure index (E-06); each match opens that setup's checklist.
 */
import { childFromBand, findProcedure } from "./acgme/parsePlan";
import { caseSetupIndex as caseSetups } from "./caseSetupIndex";

// Exact short procedure phrases route to existing setup aliases. Never expand a
// fragment in history, a differential or a longer procedure, or edit the draft.
const shortProcedures = new Map([
  ["shoulder scope", "shoulder arthroscopy"],
  ["hip fx", "hip fracture"],
  ["crani for tumor", "craniotomy for tumor"],
  ["crani for tumour", "craniotomy for tumor"],
  ["acl recon", "ACL reconstruction"],
]);

export type BoardChecklist = { setupId: string; title: string };

/**
 * W-03f: a board line names one patient, so a page for the other age group is dropped: the line's age band decides,
 * and a line with no age is taken as an adult (a child's line nearly always carries an age). When only a pediatric
 * page matches ("pyloromyotomy"), it is kept.
 */
export function checklistsForLabel(
  label: string,
  max = 2,
  ageBand?: string,
): BoardChecklist[] {
  // Expand only whole board labels. Leave plan prose, history, revisions,
  // pediatric cases and the resident's original log fields alone.
  const child = childFromBand(ageBand) ?? false;
  let query = label;
  if (!child) {
    const short = label.toLowerCase().trim().replace(/\s+/g, " ");
    const joint = /^(?:(?:left|right) )?total (knee|hip)(?: ga| spinal)?$/.exec(
      short,
    );
    if (joint) query = `total ${joint[1]} arthroplasty`;
    else if (/^(?:repeat )?cesarean(?: ga| spinal)?$/.test(short))
      query = "cesarean section";
    else {
      const procedure = short
        .replace(/^(left|right) /, "")
        .replace(/,? asa [1-6]e?$/, "")
        .replace(
          / (?:with|\+) (?:interscalene|adductor canal)(?: block| catheter)?$/,
          "",
        )
        .replace(/ (?:ga|spinal)$/, "");
      query = shortProcedures.get(procedure) ?? label;
    }
  }
  const hit = findProcedure(query, child);
  if (!hit) return [];
  return hit.setupIds.slice(0, max).map((id) => ({
    setupId: id,
    title: (caseSetups.find((s) => s.id === id)?.title ?? id).replace(
      /: case setup$/,
      "",
    ),
  }));
}
