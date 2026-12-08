/**
 * W-06: calculators pre-filled from the case. The case's weight and height are read, with their units, from the
 * plan form's patient note, the pasted or dictated plan and the resident's own checklist items (findWeightKg,
 * findHeightCm: unit required, plausible ranges). A calculator link carries only the fields that tool has and only
 * values inside that field's own range; the tool screen names what was filled in, and nothing is calculated until
 * the resident checks the values and taps Calculate.
 */
import type { GasCase } from "./caseWorkspace";
import { findHeightCm, findWeightKg } from "./acgme/parsePlan";
import { toolDefinitions, type ToolDefinition } from "./tools";

export interface CaseMeasures {
  weightKg?: number;
  heightCm?: number;
  /** The words each value was read from, e.g. "82 kg". */
  evidence: string[];
}

/** Where a case keeps text that may carry a weight or height, most specific first. */
function caseTexts(c: GasCase): string[] {
  const out: string[] = [];
  const f = c.planForm;
  if (f) out.push(f.notes.patient ?? "", f.notes.history ?? "");
  if (c.planText) out.push(c.planText);
  for (const i of c.checklist)
    if (i.from === "mine" || i.from === "plan") out.push(i.text);
  return out.filter((t) => t.trim());
}

export function caseMeasures(c: GasCase): CaseMeasures {
  const m: CaseMeasures = { evidence: [] };
  for (const t of caseTexts(c)) {
    if (m.weightKg === undefined) {
      const w = findWeightKg(t);
      if (w) {
        m.weightKg = w[0];
        m.evidence.push(w[1]);
      }
    }
    if (m.heightCm === undefined) {
      const h = findHeightCm(t);
      if (h) {
        m.heightCm = h[0];
        m.evidence.push(h[1]);
      }
    }
  }
  return m;
}

/** Calculators a case's weight or height feeds, in the order the case page lists them. */
export const CASE_TOOL_ORDER = [
  "body",
  "local-max",
  "block-plan",
  "lung-protective",
  "ebv",
  "lidocaine",
  "peds-fluids",
  "drip",
  "infusion",
  "fresh-gas",
] as const;

const MEASURE_FIELDS: Record<string, keyof CaseMeasures> = {
  weight: "weightKg",
  height: "heightCm",
};

const inRange = (f: ToolDefinition["fields"][number], v: number) =>
  (f.min === undefined || v >= f.min) && (f.max === undefined || v <= f.max);

/** The fields of one tool that this case can fill, as strings ready for the tool's inputs. */
export function prefillFor(
  tool: ToolDefinition,
  m: CaseMeasures,
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const f of tool.fields) {
    const key = MEASURE_FIELDS[f.id];
    const v = key ? (m[key] as number | undefined) : undefined;
    if (v !== undefined && inRange(f, v)) out[f.id] = String(v);
  }
  return out;
}

export interface CaseToolLink {
  toolId: string;
  title: string;
  params: Record<string, string>;
}

export function caseToolLinks(m: CaseMeasures): CaseToolLink[] {
  const out: CaseToolLink[] = [];
  for (const id of CASE_TOOL_ORDER) {
    const tool = toolDefinitions.find((t) => t.id === id);
    if (!tool) continue;
    const params = prefillFor(tool, m);
    if (Object.keys(params).length)
      out.push({ toolId: id, title: tool.title, params });
  }
  return out;
}

/**
 * Values passed to a tool screen in its link. Only that tool's weight and height fields, only plain numbers inside the
 * field's range; anything else in the link is ignored.
 */
export function prefillFromParams(
  tool: ToolDefinition,
  params: Record<string, string | string[] | undefined>,
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const f of tool.fields) {
    if (!(f.id in MEASURE_FIELDS)) continue;
    const raw = params[f.id];
    const s = Array.isArray(raw) ? raw[0] : raw;
    if (!s || !/^\d{1,3}(?:\.\d{1,2})?$/.test(s)) continue;
    if (inRange(f, Number(s))) out[f.id] = s;
  }
  return out;
}
