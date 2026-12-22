/**
 * G-24: burn fluid arithmetic (Morgan & Mikhail 7e ch 39). Parkland 4 mL/kg/% TBSA, modified Brooke 2 mL/kg/% TBSA
 * over the first 24 h from the injury: half in the first 8 h, half over the next 16 h; the second 24 h gets half the
 * first day's volume. Only second- and third-degree burns count toward TBSA.
 */
import { InputError } from "./calculations";

export const burnFormulas = {
  "Parkland (4 mL/kg/% TBSA)": 4,
  "Modified Brooke (2 mL/kg/% TBSA)": 2,
} as const;
export type BurnFormula = keyof typeof burnFormulas;

export function burnFluids(
  weightKg: number,
  tbsaPct: number,
  formula: BurnFormula,
) {
  if (!Number.isFinite(weightKg) || weightKg <= 0 || weightKg > 300)
    throw new InputError("Weight: enter more than 0 and at most 300 kg.");
  if (!Number.isFinite(tbsaPct) || tbsaPct <= 0 || tbsaPct > 100)
    throw new InputError("Burned area: enter more than 0 and at most 100%.");
  const k = burnFormulas[formula];
  if (!k) throw new InputError("Choose a formula.");
  const first24 = k * weightKg * tbsaPct;
  return {
    first24,
    first8h: first24 / 2,
    rateFirst8h: first24 / 2 / 8,
    next16h: first24 / 2,
    rateNext16h: first24 / 2 / 16,
    second24: first24 / 2,
  };
}

/**
 * M&M 7e ch 39 urine output targets used to adjust the rate. The 30 kg rule is for children ("children weighing less
 * than 30 kg"), so an adult under 30 kg gets the adult target (B38). The chapter names no age; 18 and over is an adult.
 */
export function urineTarget(weightKg: number, ageYears: number): string {
  if (ageYears < 1) return "1 to 2 mL/kg/h (infant under 1 year)";
  if (weightKg < 30 && ageYears < 18)
    return "1.0 mL/kg/h (child under 30 kg; add 5% dextrose)";
  return "0.5 to 1.0 mL/kg/h (adult; slow the infusion above 1.0)";
}
