/**
 * S-004 (spec 05 §5): the tools a case page offers under its header, ranked, at most four. Ranking only: which
 * tool opens and with which values comes from the modules that already decide that (the setup's related tools in
 * the catalog, content/caseRisk.ts, content/caseSizing.ts). No number is computed here and no result is shown; a chip
 * names the value the case fills in, or the one it lacks.
 */
import { parseCaseText } from "./acgme/parseCaseText";
import { catalog } from "./catalog";
import { caseRiskScores } from "./caseRisk";
import { caseMeasures, caseToolLinks, prefillFor } from "./caseSizing";
import type { GasCase } from "./caseWorkspace";
import { toolDefinitions } from "./tools";

export type ToolReason = "setup" | "procedure" | "risk" | "sizing" | "block";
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

/** Risk scores derived in adults (content/caseRisk.ts ADULT_MONTHS); never offered on a child's case. */
const ADULT_SCORES = new Set(["apfel", "stop-bang", "rcri"]);

/** Anesthesia types that put local anesthetic near a nerve or the neuraxis (rank 4). */
const USES_LOCAL = /spinal|epidural|nerve block/i;

/** Tools a catalog setup lists, in its order. */
const setupTools = (id: string): string[] =>
  (catalog.find((e) => e.id === id)?.related ?? []).filter(
    (r) => catalog.find((e) => e.id === r)?.kind === "tool",
  );

/**
 * S-030: when the board line matched no setup ("Craniotomy GA" names a family of setups, not one), the setups whose
 * titles carry the same procedure phrase stand in: a tool is kept only when more than half of them list it. Matching
 * only: the tools come from the setups' own lists, nothing is added that no setup lists.
 */
export function procedureFallbackTools(c: GasCase): string[] {
  if (c.setupIds.length || c.draft.kind !== "procedure") return [];
  const phrase = (c.draft.procedure ?? "")
    .toLowerCase()
    .replace(/^(?:left|right|bilateral) /, "")
    .replace(
      / (?:ga|general|spinal|epidural|cse|mac|sedation|(?:[a-z-]+ )?(?:nerve )?block)$/,
      "",
    )
    .trim();
  if (phrase.length < 5) return [];
  const re = new RegExp(
    `(?:^|[^a-z])${phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:$|[^a-z])`,
  );
  const family = catalog.filter(
    (e) =>
      e.id.startsWith("setup-") &&
      re.test(e.title.toLowerCase().replace(/: case setup$/, "")),
  );
  if (family.length < 2) return [];
  const counts = new Map<string, number>();
  for (const e of family)
    for (const t of setupTools(e.id)) counts.set(t, (counts.get(t) ?? 0) + 1);
  return [...counts]
    .filter(([, n]) => n * 2 > family.length)
    .sort((a, b) => b[1] - a[1])
    .map(([t]) => t);
}

/**
 * S-030: the plan names a block or a neuraxial technique the board line did not ("GA" on the board, "interscalene
 * block preop" in the plan). Read with the case-log parser's own anesthesia rules, which skip negated and conditional
 * mentions ("no block", "spinal if the INR allows"), from the plan text and the plan form's notes and pain chips.
 */
function planNamesLocal(c: GasCase): boolean {
  const form = c.planForm;
  const text = [
    c.planText ?? "",
    ...Object.values(form?.notes ?? {}),
    ...(form?.chips.pain ?? []),
  ]
    .filter(Boolean)
    .join(". ");
  if (!text.trim()) return false;
  return (parseCaseText(text).fields.anesthesia ?? []).some((a) =>
    USES_LOCAL.test(a),
  );
}

/** Every tool the ranking finds for the case, best first; `caseTools` cuts it to the row. */
export function rankedCaseTools(c: GasCase): CaseTool[] {
  const m = caseMeasures(c);
  const scores = caseRiskScores(c);
  const links = caseToolLinks(m);
  const out: CaseTool[] = [];
  const child = m.ageMonths !== undefined && m.ageMonths < 18 * 12;
  const add = (id: string, reason: ToolReason, pathname?: string) => {
    if (out.some((t) => t.id === id)) return;
    // S-030a: a setup written for adults lists Apfel for every case, but the score was derived in adults and the
    // tool's own scope sends children to POVOC (Fifth PONV consensus, Gan et al., Anesth Analg 2026). STOP-Bang and
    // RCRI were derived in adults too; content/caseRisk.ts already leaves all three off a child's risk section.
    if (child && ADULT_SCORES.has(id)) return;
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
  // 1. Tools the matched setup lists; with no matched setup, the tools most setups of the same name list.
  for (const s of c.setupIds) for (const r of setupTools(s)) add(r, "setup");
  for (const r of procedureFallbackTools(c)) add(r, "procedure");
  // 2. Risk scores for which the case states at least one factor the score counts. A score answered only with
  //    "No" (a woman's STOP-Bang sex item, say) stays in the page's risk score section and out of the row.
  for (const s of scores)
    if (
      Object.entries(s.answers).some(
        ([k, x]) =>
          !/^no$/i.test(x.value) &&
          (ROW_FACTORS[s.toolId]?.includes(k) ?? true),
      )
    )
      add(s.toolId, "risk");
  // 3. Sizes: the pediatric workspace for a child, body size once a weight or height is known.
  for (const id of ["pediatric-setup", "body"])
    if (links.some((l) => l.toolId === id)) add(id, "sizing");
  // 4. Local anesthetic maximum when the technique is a block or neuraxial, on the board or in the plan (S-030).
  if (
    c.draft.kind === "procedure" &&
    (c.draft.anesthesia.some((a) => USES_LOCAL.test(a)) || planNamesLocal(c))
  )
    add("local-max", "block");
  return out;
}

/**
 * S-030 (run 140): which answers bring a score into the row. STOP-Bang screens for obstructive sleep apnea; its
 * Bang items (BMI aside) are demographic (age over 50, male sex, neck size) and its STOP items and BMI are the
 * findings that point to sleep apnea (Chung F et al., Anesthesiology 2008;108:812-821, STOP questionnaire; Chung F et
 * al., Br J Anaesth 2012;108:768-775, STOP-Bang). Age or sex alone left STOP-Bang on nearly every case of a man or a
 * patient over 50; it now joins the row only when the case states snoring, tiredness, observed apneas, high blood
 * pressure or a BMI over 35. The full score, with every item, stays in the case's risk score section. Other scores:
 * any stated factor, as before.
 */
const ROW_FACTORS: Partial<Record<string, string[]>> = {
  "stop-bang": ["snoring", "tired", "observed", "pressure", "bmi"],
};

/** The row under the case header: the first four, and how many more the ranking found. */
export function caseTools(c: GasCase): { row: CaseTool[]; more: number } {
  const all = rankedCaseTools(c);
  return {
    row: all.slice(0, TOOL_ROW_MAX),
    more: Math.max(0, all.length - TOOL_ROW_MAX),
  };
}
