/**
 * S-004 (spec 05 §5): the tools a case page offers under its header, ranked, at most four. Ranking only: which
 * tool opens and with which values comes from the modules that already decide that (the setup's related tools in
 * the catalog, content/caseRisk.ts, content/caseSizing.ts). No number is computed here and no result is shown; a chip
 * names the value the case fills in, or the one it lacks.
 */
import { catalog } from "./catalog";
import { caseRiskScores } from "./caseRisk";
import { caseMeasures, caseToolLinks, prefillFor } from "./caseSizing";
import type { GasCase } from "./caseWorkspace";
import { toolDefinitions } from "./tools";

export type ToolReason = "setup" | "risk" | "sizing" | "block";
export interface CaseTool {
  id: string;
  /** Two or three words for the chip; the tool's own title is its accessible name. */
  name: string;
  title: string;
  reason: ToolReason;
  /** A value the case fills in ("98 kg", "3 answers from the plan"). */
  detail?: string;
  /** What the tool still needs from the resident ("weight", "2 answers"). */
  needs?: string;
  /** A screen that is not a calculator page (the pediatric workspace). */
  pathname?: string;
  params: Record<string, string>;
}

export const TOOL_ROW_MAX = 4;

/** Chip names for tools whose titles are too long for a chip. Presentation only. */
const SHORT: Record<string, string> = {
  apfel: "Apfel",
  "stop-bang": "STOP-Bang",
  rcri: "RCRI",
  "airway-assessment": "Airway",
  airway: "Airway",
  body: "Body size",
  "local-max": "LA maximum",
  "adult-ett": "Tube size",
  "pediatric-setup": "Peds sizes",
  "block-by-surgery": "Block by surgery",
  "block-plan": "Block volumes",
  "lung-protective": "Lung-protective",
  "neuraxial-dose": "Neuraxial dose",
  "cerebral-perfusion": "CPP",
  "corrected-calcium": "Corrected Ca",
  "opioid-convert": "Opioid convert",
  "mtp-tally": "MTP tally",
  "teg-liver": "TEG",
  "peds-fluids": "Peds fluids",
  "labor-epidural": "Labor epidural",
  transfusion: "Transfusion",
  lidocaine: "Lidocaine",
  drip: "Drip rate",
  burns: "Burns",
};

const plural = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`;

/** Anesthesia types that put local anesthetic near a nerve or the neuraxis (rank 4). */
const USES_LOCAL = /spinal|epidural|nerve block/i;

/** Every tool the ranking finds for the case, best first; `caseTools` cuts it to the row. */
export function rankedCaseTools(c: GasCase): CaseTool[] {
  const m = caseMeasures(c);
  const scores = caseRiskScores(c);
  const links = caseToolLinks(m);
  const out: CaseTool[] = [];
  const add = (id: string, reason: ToolReason, pathname?: string) => {
    if (out.some((t) => t.id === id)) return;
    const def = toolDefinitions.find((t) => t.id === id);
    const entry = catalog.find((e) => e.id === id);
    const link = links.find((l) => l.toolId === id);
    const title = def?.title ?? link?.title ?? entry?.title;
    if (!title) return;
    const score = scores.find((s) => s.toolId === id);
    const params = {
      ...(def ? prefillFor(def, m) : {}),
      ...(link?.params ?? {}),
      ...(score?.params ?? {}),
    };
    const tool: CaseTool = {
      id,
      name: SHORT[id] ?? title,
      title,
      reason,
      params,
      pathname: pathname ?? link?.pathname,
    };
    if (score) {
      const known = Object.keys(score.answers).length;
      if (score.missing.length)
        tool.needs = plural(score.missing.length, "answer");
      else tool.detail = `${plural(known, "answer")} from the plan`;
    } else if (params.weight) tool.detail = `${params.weight} kg`;
    else if (def?.fields.some((f) => f.id === "weight")) tool.needs = "weight";
    out.push(tool);
  };
  // 1. Tools the matched setup lists.
  for (const s of c.setupIds)
    for (const r of catalog.find((e) => e.id === s)?.related ?? [])
      if (catalog.find((e) => e.id === r)?.kind === "tool") add(r, "setup");
  // 2. Risk scores for which the case states at least one factor the score counts. A score answered only with
  //    "No" (a woman's STOP-Bang sex item, say) stays in the page's risk score section and out of the row.
  for (const s of scores)
    if (Object.values(s.answers).some((x) => !/^no$/i.test(x.value)))
      add(s.toolId, "risk");
  // 3. Sizes: the pediatric workspace for a child, body size once a weight or height is known.
  for (const id of ["pediatric-setup", "body"])
    if (links.some((l) => l.toolId === id)) add(id, "sizing");
  // 4. Local anesthetic maximum when the technique is a block or neuraxial.
  if (
    c.draft.kind === "procedure" &&
    c.draft.anesthesia.some((a) => USES_LOCAL.test(a))
  )
    add("local-max", "block");
  return out;
}

/** The row under the case header: the first four, and how many more the ranking found. */
export function caseTools(c: GasCase): { row: CaseTool[]; more: number } {
  const all = rankedCaseTools(c);
  return {
    row: all.slice(0, TOOL_ROW_MAX),
    more: Math.max(0, all.length - TOOL_ROW_MAX),
  };
}
