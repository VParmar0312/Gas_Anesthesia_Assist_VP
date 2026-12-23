/**
 * S-098 (flag doseForWeight, off): a drug page's own mg/kg times the weight typed, only where the cited source also
 * states which weight to use. The table below is the whole map: every row is actual weight, and says where its source
 * states it. No number of a dose is written here but the stated maximum: the rest is read from the page's own row.
 *
 * Left out (a page with no row gets no product). Labels read on DailyMed 23 Dec 2026; "Barash" and "M&M" are the lines
 * recorded in content/drugChecks.ts and content/caseChecklists.ts.
 * - Propofol: Barash ch 19 gives lean weight, in morbid obesity only; the label states no basis.
 * - Rocuronium: sources disagree in obesity: label §2.6 actual, Barash ch 45 lean; none for 1.2 mg/kg or maintenance.
 * - Fentanyl (M&M ch 10), remifentanil (label §2.9), alfentanil (label, Dosage and Administration): ideal or lean
 *   weight, in obesity only; not the weight typed here. Midazolam: ideal weight, obese children only.
 * - Succinylcholine: Barash ch 21 gives actual weight, in obesity only; the label states no basis, IV or IM.
 * - Every other page with a dose per kg: no weight basis found in its label, or in Gas's recorded text where Gas has
 *   no label. "Body weight" alone is not a basis.
 */
import { sharedFrom, snapshot } from "../content/sharedValues";
import { messageWithUnit } from "../content/toolLive";
import { numberInput, typedNumber } from "../utils/calculations";
import { doseChipSpan } from "../utils/highlight";
import type { DrugPage } from "./drugPage";

export type BasisRow = {
  /** Index in the page's rows; 0 on a page that keeps its sentence. */
  row: number;
  /** The most the source gives, in the dose's own unit. */
  max?: number;
  /** content/sources.ts id, and the part of it that states actual weight. */
  source: string;
  section: string;
};

const BRIDION = { source: "bridion", section: "2.1 Important Dosing and Administration Information" };

export const WEIGHT_BASIS: Record<string, BasisRow[]> = {
  "drug-17": [
    { row: 0, ...BRIDION },
    { row: 1, ...BRIDION },
    { row: 2, ...BRIDION },
  ],
  "rx-desmopressin-ddavp": [{ row: 0, max: 20, source: "label-desmopressin-inj", section: "2.2 Recommended Dosage" }],
};

/** The weight field, with the adult body size tool's range (content/tools.ts "body"). */
export const WEIGHT_FIELD = { id: "weight", label: "Adult's actual weight", unit: "kg", min: 30, max: 250 };
export const WEIGHT_TOOL = { id: "dose-for-weight", fields: [WEIGHT_FIELD] };

/** Why this text is not a weight the field takes, or "". */
export function weightError(text: string): string {
  try {
    numberInput(text, WEIGHT_FIELD.label, WEIGHT_FIELD.min, WEIGHT_FIELD.max);
    return "";
  } catch (e) {
    return messageWithUnit(WEIGHT_TOOL, {}, (e as Error).message);
  }
}

/** One line per mapped dose: "2 mg/kg × 70 kg (actual weight, as entered) = 140 mg IV". None for a weight not taken. */
export function doseLinesFor(page: Pick<DrugPage, "id" | "rows" | "v1">, weight: string): string[] {
  if (!page.v1 || weightError(weight)) return [];
  const rows = page.rows ?? [page.v1.dose];
  return (WEIGHT_BASIS[page.id] ?? []).flatMap(({ row, max = Infinity }) => {
    const span = doseChipSpan(rows[row]);
    if (!span?.chip.unit.endsWith("/kg")) return [];
    const { value, unit, route } = span.chip;
    // Not rounded: 12 digits only drop what binary arithmetic adds (0.3 × 66.6 = 19.979999999999997).
    const product = Number((Number(value) * Number(weight)).toPrecision(12));
    const amount = unit.replace("/kg", "");
    const cap = product > max ? `, max ${max} ${amount}` : "";
    // Words after the route (desmopressin's time and maximum) are in the row right above.
    return `${span.before}${value} ${unit} × ${typedNumber(weight)} kg (actual weight, as entered)${cap} = ${Math.min(product, max)} ${amount} ${route}`;
  });
}

const ADULT_YEARS = 18;
/**
 * Whether the weight kept from a calculator may be offered here: only one typed in the adults-only body size tool (the
 * others take a child's too), and never while the age kept is under 18.
 */
export const sharedWeightIsAdult = () =>
  sharedFrom("weight") === "body" && Number(snapshot().age?.value ?? ADULT_YEARS) >= ADULT_YEARS;
