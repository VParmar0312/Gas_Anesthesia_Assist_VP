/**
 * W-06: calculators pre-filled from the case. The case's weight and height are read, with their units, from the
 * plan form's patient note, the pasted or dictated plan and the resident's own checklist items (findWeightKg,
 * findHeightCm: unit required, plausible ranges). A calculator link carries only the fields that tool has and only
 * values inside that field's own range; the tool screen names what was filled in, and nothing is calculated until
 * the resident checks the values and taps Calculate.
 */
import type { GasCase } from "./caseWorkspace";
import { A_KG, findHeightCm, findWeightKg } from "./acgme/parsePlan";
import { clearAge } from "./acgme/board";
import { ageBandFromMonths } from "./acgme/migrate";
import { lineSays, planWords } from "./planRead";
import { toolDefinitions, type ToolDefinition } from "./tools";
// E-16: a weight field that asks for another basis never takes the measured weight (one rule, shared with U4.8).
import { OTHER_WEIGHT } from "./weightBasis";

export interface CaseMeasures {
  weightKg?: number;
  heightCm?: number;
  /** Age in completed months, from an age written with its unit ("67 yo", "6 mo", "3 wk"); ages over 89 are removed
   * by de-identification before they reach the case. */
  ageMonths?: number;
  /** The words each value was read from, e.g. "82 kg". */
  evidence: string[];
}

/** Where a case keeps text that may carry a weight or height, most specific first. */
export function caseTexts(c: GasCase): string[] {
  const out: string[] = [];
  const f = c.planForm;
  if (f) out.push(f.notes.patient ?? "", f.notes.history ?? "");
  if (c.planText) out.push(c.planText);
  if (c.typed) out.push(c.typed);
  for (const i of c.checklist)
    if (i.from === "mine" || i.from === "plan") out.push(i.text);
  return out.filter((t) => t.trim());
}

const words = (t: string) => t.toLowerCase().replace(/[^a-z0-9.]+|\.(?!\d)/g, " ").replace(/ +/g, " ").trim();

export function caseMeasures(c: GasCase): CaseMeasures {
  const m: CaseMeasures = { evidence: [] };
  // S-477: the checklist holds the plan's own lines. One of them alone ("60 kg", its "IBW" on the line above) never gives
  // the weight that the whole plan left unclear. S-692: the plan itself is read, also when it is one line.
  const plan = ` ${words(c.planText ?? "")} `;
  // S-760: nor does a ticked line of a plan that was undone.
  const undone = new Set(c.history?.filter((e) => e.undone && e.source).map((e) => e.source));
  const ofPlan = new Set(c.checklist.filter((i) => i.from === "plan" && ((undone.has(i.source) && !i.edited) || plan.includes(` ${words(i.text)}${i.text.endsWith("…") ? "" : " "}`))).map((i) => i.text));
  // S-690: nor whose a number is once names are out of the plan ("foster mom 44F 89 kg"), so what was read before is taken.
  const read = planWords(c);
  // S-760: read also where an undo left no text.
  const band = c.asks?.some((a) => a.field === "ageBand") ? undefined : c.draft?.ageBand;
  const texts = c.planText || !read ? caseTexts(c) : [read, ...caseTexts(c)];
  for (const t of texts) {
    // S-804, S-750: any other line or note is read with the case: "mom 31F 82 kg here" is not the child's.
    const own = t === c.planText ? (read ?? "") : ofPlan.has(t) ? "" : t === read || t === c.typed ? t : A_KG.test(t) || findWeightKg(t) || clearAge(t) ? lineSays(c, t) : "";
    if (m.weightKg === undefined) {
      const w = findWeightKg(own);
      if (w) {
        m.weightKg = w[0];
        m.evidence.push(w[1]);
      }
    }
    if (m.ageMonths === undefined) {
      const a = clearAge(own);
      // S-808: the resident set another band than that of the age read: the age is not known.
      if (a && !((t === c.typed || (c.planRead !== undefined && own === read)) && band && ageBandFromMonths(a.months) !== band)) {
        m.ageMonths = a.months;
        m.evidence.push(a.text.trim());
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
  "mac-age",
  "crcl",
] as const;

const MEASURE_FIELDS: Record<string, keyof CaseMeasures> = {
  weight: "weightKg",
  height: "heightCm",
  age: "ageMonths",
};

/** Tool age fields are in years: whole completed years, and only from one year up. */
const fieldValue = (id: string, m: CaseMeasures): number | undefined => {
  const key = MEASURE_FIELDS[id];
  const v = key ? (m[key] as number | undefined) : undefined;
  if (v === undefined || id !== "age") return v;
  return v >= 12 ? Math.floor(v / 12) : undefined;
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
    if (f.id === "weight" && OTHER_WEIGHT.test(f.label)) continue;
    const v = fieldValue(f.id, m);
    if (v !== undefined && inRange(f, v)) out[f.id] = String(v);
  }
  return out;
}

export interface CaseToolLink {
  toolId: string;
  title: string;
  params: Record<string, string>;
  /** Route to open; a calculator when absent. */
  pathname?: string;
}

const ADULT_MONTHS = 18 * 12;

export function caseToolLinks(m: CaseMeasures): CaseToolLink[] {
  const out: CaseToolLink[] = [];
  // Under 18: the pediatric preparation workspace (sizes and doses by age and weight) comes first.
  if (m.ageMonths !== undefined && m.ageMonths < ADULT_MONTHS) {
    const params: Record<string, string> = { age: String(m.ageMonths) };
    if (m.weightKg !== undefined) params.weight = String(m.weightKg);
    out.push({
      toolId: "pediatric-setup",
      title: "Pediatric preparation (sizes and doses)",
      params,
      pathname: "/(tabs)/today/pediatric-setup",
    });
  }
  for (const id of CASE_TOOL_ORDER) {
    const tool = toolDefinitions.find((t) => t.id === id);
    if (!tool) continue;
    const params = prefillFor(tool, m);
    if (Object.keys(params).length)
      out.push({ toolId: id, title: tool.title, params });
  }
  // 18 and over: the adult tube size and depth (it takes only sex, so nothing is filled in).
  if (m.ageMonths !== undefined && m.ageMonths >= ADULT_MONTHS) {
    const ett = toolDefinitions.find((t) => t.id === "adult-ett");
    if (ett) out.splice(1, 0, { toolId: ett.id, title: ett.title, params: {} });
  }
  return out;
}

/** E-16: fields a case link may also carry, read by caseToolExtras (content/caseRisk.ts): plasma creatinine (mg/dL),
 * hemoglobin (g/dL) and hematocrit (%, "hct" and the blood loss model's "initial"). */
const LINK_ONLY_FIELDS = new Set(["cr", "hb", "hct", "initial"]);

/**
 * Values passed to a tool screen in its link. Only that tool's weight, height, age and creatinine fields, only plain numbers inside the
 * field's range; anything else in the link is ignored.
 */
export function prefillFromParams(
  tool: ToolDefinition,
  params: Record<string, string | string[] | undefined>,
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const f of tool.fields) {
    if (!(f.id in MEASURE_FIELDS) && !LINK_ONLY_FIELDS.has(f.id)) continue;
    const raw = params[f.id];
    const s = Array.isArray(raw) ? raw[0] : raw;
    if (!s || !/^\d{1,3}(?:\.\d{1,2})?$/.test(s)) continue;
    if (f.id === "age" && !/^\d+$/.test(s)) continue;
    if (inRange(f, Number(s))) out[f.id] = s;
  }
  return out;
}

/** W-06: a link from a case may carry its age (completed months, 0–215) and weight (kg); anything else is ignored. */
export function pediatricPrefill(p: { age?: string; weight?: string }): {
  age?: string;
  weight?: string;
} {
  const out: { age?: string; weight?: string } = {};
  if (p.age && /^\d{1,3}$/.test(p.age) && Number(p.age) < 216) out.age = p.age;
  if (
    p.weight &&
    /^\d{1,3}(?:\.\d{1,2})?$/.test(p.weight) &&
    Number(p.weight) >= 0.3 &&
    Number(p.weight) <= 300
  )
    out.weight = p.weight;
  return out;
}

/**
 * E-17: a link from a case may also answer a risk score's yes/no questions. Only that tool's own choices, and only a
 * value the choice offers, are taken; anything else in the link is ignored.
 */
export function choicesFromParams(
  tool: ToolDefinition,
  params: Record<string, string | string[] | undefined>,
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const c of tool.choices ?? []) {
    const raw = params[c.id];
    const s = Array.isArray(raw) ? raw[0] : raw;
    if (s && c.values.includes(s)) out[c.id] = s;
  }
  return out;
}
