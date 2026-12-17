/**
 * S-004 (spec 05 §5): the tools a case page offers under its header, ranked, at most four. Ranking only: which
 * tool opens and with which values comes from the modules that already decide that (the setup's related tools in
 * the catalog, content/caseRisk.ts, content/caseSizing.ts). A chip names the value the case fills in, or the one it
 * lacks; when every input of the tool comes from the case, it shows the tool's own first result (spec 05 §5: "A chip
 * shows its result when all required inputs are known"), from the tool's tested calculate (D-14), never a default.
 */
import { parseCaseText } from "./acgme/parseCaseText";
import { catalog } from "./catalog";
import { caseRiskScores, caseToolExtras, type ExtraToolId } from "./caseRisk";
import { caseMeasures, caseToolLinks, prefillFor } from "./caseSizing";
import type { GasCase } from "./caseWorkspace";
import { calculateTool, toolDefinitions } from "./tools";

export type ToolReason =
  | "setup"
  | "procedure"
  | "risk"
  | "sizing"
  | "block"
  | "suggested"
  /** S-004 (spec 05 §5 (b)): the tool serves one to-do item (content/itemTools.ts). */
  | "item";
export interface CaseTool {
  id: string;
  /** Two or three words for the chip; the tool's own title is its accessible name. */
  name: string;
  title: string;
  reason: ToolReason;
  /** A value the case fills in ("98 kg", "3 answers from the plan"), or the tool's result ("BMI 32 kg/m²"). */
  detail?: string;
  /** True when `detail` is the tool's computed result rather than an input. */
  result?: boolean;
  /** Rank 5: the case builder suggested it (validated against Gas's tool ids); shown as a suggestion. */
  suggested?: boolean;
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
  // S-004 item chips (content/itemTools.ts)
  "fire-risk": "Fire risk",
  cylinder: "O₂ cylinder",
};

/** A weight field that asks for another basis (lean, ideal); the case's measured weight never fills it. */
const OTHER_WEIGHT = /\b(?:lean|ideal|predicted|adjusted)\b/i;

const plural = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`;

/** Short labels for a first result row whose own label is long; a score ("4 of 8") needs none. */
const RESULT_LABEL: Record<string, string> = { "Body mass index": "BMI" };

/**
 * S-004 (spec 05 §5): the tool's first result row, only when every required field and every choice was filled from
 * the case (none left to a default or to the resident), and the tool asks for no confirmation first. Otherwise
 * undefined, and the chip shows the input or the missing answer as before.
 */
export function chipResult(
  def: (typeof toolDefinitions)[number],
  params: Record<string, string>,
): string | undefined {
  if (def.confirm) return undefined;
  const has = (id: string) => (params[id] ?? "").trim() !== "";
  if (!def.fields.every((f) => f.optional || has(f.id))) return undefined;
  if (!(def.choices ?? []).every((ch) => has(ch.id))) return undefined;
  try {
    // calculateTool applies the tool page's own input checks (parse, range, choice values, finite results).
    const [first] = calculateTool(def, params, false);
    if (!first?.value) return undefined;
    const label = RESULT_LABEL[first.label];
    // A chip is a glance: decimals to one place ("27.3437 kg/m²" → "27.3 kg/m²"), but only for values of 1 or more,
    // so a small dose ("0.04 mg") is never rounded away; the tool shows the full value.
    const value = first.value.replace(/\d+\.\d+/g, (x) =>
      Number(x) >= 1 ? String(Math.round(Number(x) * 10) / 10) : x,
    );
    return label ? `${label} ${value}` : value;
  } catch {
    return undefined;
  }
}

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

/** What every chip of one case is built from, computed once per case. */
export interface ToolContext {
  m: ReturnType<typeof caseMeasures>;
  scores: ReturnType<typeof caseRiskScores>;
  extras: ReturnType<typeof caseToolExtras>;
  links: ReturnType<typeof caseToolLinks>;
  child: boolean;
}

export function toolContext(c: GasCase): ToolContext {
  const m = caseMeasures(c);
  return {
    m,
    scores: caseRiskScores(c),
    extras: caseToolExtras(c),
    links: caseToolLinks(m),
    child: m.ageMonths !== undefined && m.ageMonths < 18 * 12,
  };
}

/**
 * One chip: the tool with every value the case states, and the result, input or missing answer it shows. Undefined
 * for a tool Gas does not have, and for an adult-derived score on a child's case.
 */
export function makeCaseTool(
  ctx: ToolContext,
  id: string,
  reason: ToolReason,
  pathname?: string,
): CaseTool | undefined {
  const { m, scores, extras, links, child } = ctx;
  // S-030a: a setup written for adults lists Apfel for every case, but the score was derived in adults and the
  // tool's own scope sends children to POVOC (Fifth PONV consensus, Gan et al., Anesth Analg 2026). STOP-Bang and
  // RCRI were derived in adults too; content/caseRisk.ts already leaves all three off a child's risk section.
  if (child && ADULT_SCORES.has(id)) return undefined;
  const def = toolDefinitions.find((t) => t.id === id);
  const entry = catalog.find((e) => e.id === id);
  const link = links.find((l) => l.toolId === id);
  const title = def?.title ?? link?.title ?? entry?.title;
  if (!title) return undefined;
  const score = scores.find((s) => s.toolId === id);
  // S-004: the same extras the case page passes when it opens a tool (sex, creatinine, labs), so a chip opens the
  // tool with everything the case states, as spec 05 §5 asks.
  const params = {
    ...(def ? prefillFor(def, m) : {}),
    ...(extras[id as ExtraToolId]?.params ?? {}),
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
  const result = def ? chipResult(def, params) : undefined;
  if (score?.missing.length)
    tool.needs = plural(score.missing.length, "answer");
  else if (result) {
    tool.detail = result;
    tool.result = true;
  } else if (score)
    tool.detail = `${plural(Object.keys(score.answers).length, "answer")} from the plan`;
  else if (params.weight) tool.detail = `${params.weight} kg`;
  // A weight the case states but outside this tool's range is not missing: say nothing rather than "add weight".
  else if (
    def?.fields.some((f) => f.id === "weight") &&
    (m.weightKg === undefined ||
      def.fields.some((f) => f.id === "weight" && OTHER_WEIGHT.test(f.label)))
  )
    tool.needs = "weight";
  return tool;
}

/** Every tool the ranking finds for the case, best first; `caseTools` cuts it to the row. */
export function rankedCaseTools(
  c: GasCase,
  ctx: ToolContext = toolContext(c),
): CaseTool[] {
  const { scores, links } = ctx;
  const out: CaseTool[] = [];
  const add = (id: string, reason: ToolReason, pathname?: string) => {
    if (out.some((t) => t.id === id)) return;
    const tool = makeCaseTool(ctx, id, reason, pathname);
    if (tool) out.push(tool);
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
  // 5. Tools the case builder suggested (spec 05 §5): only Gas's own calculators, and only when no rule above already
  //    offers them, so a rule-ranked tool never carries the Suggested mark.
  for (const s of c.suggestedTools ?? []) {
    if (!toolDefinitions.some((d) => d.id === s.toolId)) continue;
    const before = out.length;
    add(s.toolId, "suggested");
    if (out.length > before) out[out.length - 1].suggested = true;
  }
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
export function caseTools(
  c: GasCase,
  ctx?: ToolContext,
): { row: CaseTool[]; more: number } {
  const all = rankedCaseTools(c, ctx);
  return {
    row: all.slice(0, TOOL_ROW_MAX),
    more: Math.max(0, all.length - TOOL_ROW_MAX),
  };
}
