/** Pure arithmetic. Clinical scope and citations live in content/tools.ts. */
export class InputError extends Error {}

export function numberInput(
  text: string,
  label: string,
  min: number,
  max: number,
  allowZero = false,
): number {
  // B35: ".05" and "70." are numbers; a comma is refused, and the message says what to type instead.
  if (/^\d*,\d*$/.test(text.trim()))
    throw new InputError(`${label}: leave out commas. Decimals take a point.`);
  if (!/^(\d+\.?\d*|\.\d+)$/.test(text.trim()))
    throw new InputError(`${label}: enter a number with the displayed unit.`);
  const value = Number(text);
  if (
    !Number.isFinite(value) ||
    value < min ||
    value > max ||
    (!allowZero && value === 0)
  ) {
    throw new InputError(`${label}: enter ${min}–${max}.`);
  }
  return value;
}

/** B35: a typed number as it is written in a note: ".05" is "0.05", "70." is "70"; anything else as typed. */
export const typedNumber = (text: string): string =>
  text.trim().replace(/^\./, "0.").replace(/\.$/, "");

/**
 * B25, B26: a dose or volume to `places` decimals, with more digits where rounding there would change it by more than
 * 5%, or, below 1, leave fewer than two significant digits. Zeros past `places` are dropped (0.004, never 0.0040).
 */
export function doseText(value: number, places: number): string {
  if (!(value > 0) || !Number.isFinite(value)) return value.toFixed(places);
  let digits = value < 1 ? Math.max(places, 1 - Math.floor(Math.log10(value))) : places;
  while (Math.abs(Number(value.toFixed(digits)) - value) > 0.05 * value) digits++;
  let text = value.toFixed(digits);
  for (; digits > places && text.endsWith("0"); digits--) text = text.slice(0, -1);
  return text.replace(/\.$/, "");
}

/** B39: a number to `places` decimals, with more when it would read as `limit` (or 0) without being it. */
export function apartFrom(value: number, limit: number, places: number): string {
  // 30.000000000000004 is 30: what binary arithmetic adds is never a reading.
  if (Math.abs(value - limit) < 1e-9) return limit.toFixed(places);
  let digits = places;
  const reads = () => Number(value.toFixed(digits));
  while (digits < 9 && reads() !== value && (reads() === limit || reads() === 0)) digits++;
  return value.toFixed(digits);
}

function positive(value: number, name: string) {
  if (!Number.isFinite(value) || value <= 0)
    throw new InputError(`${name} must be a positive finite number.`);
}

export function percentToMgMl(percent: number) {
  positive(percent, "Concentration");
  return percent * 10;
}

export function infusionRate(
  doseMcgKgMin: number,
  weightKg: number,
  concentrationMcgMl: number,
) {
  [doseMcgKgMin, weightKg, concentrationMcgMl].forEach((x) =>
    positive(x, "Input"),
  );
  return (doseMcgKgMin * weightKg * 60) / concentrationMcgMl;
}

export function infusionDose(
  rateMlHr: number,
  weightKg: number,
  concentrationMcgMl: number,
) {
  [rateMlHr, weightKg, concentrationMcgMl].forEach((x) => positive(x, "Input"));
  return (rateMlHr * concentrationMcgMl) / (weightKg * 60);
}

export function dilution(
  stockMgMl: number,
  targetMgMl: number,
  finalMl: number,
) {
  [stockMgMl, targetMgMl, finalMl].forEach((x) => positive(x, "Input"));
  if (targetMgMl > stockMgMl)
    throw new InputError(
      "Target concentration cannot exceed the stock concentration.",
    );
  const stockMl = (targetMgMl * finalMl) / stockMgMl;
  return {
    stockMl,
    diluentMl: finalMl - stockMl,
    totalMg: targetMgMl * finalMl,
  };
}

export function predictedBodyWeight(heightCm: number, sex: "male" | "female") {
  if (!Number.isFinite(heightCm) || heightCm < 152.4 || heightCm > 220) {
    throw new InputError(
      "This adult predicted-body-weight tool supports heights 152.4–220 cm. Do not extrapolate.",
    );
  }
  return (sex === "male" ? 50 : 45.5) + 0.91 * (heightCm - 152.4);
}

export function bodyMetrics(
  weightKg: number,
  heightCm: number,
  sex: "male" | "female",
) {
  positive(weightKg, "Weight");
  positive(heightCm, "Height");
  const bmi = weightKg / (heightCm / 100) ** 2;
  if (weightKg < 30 || weightKg > 250 || bmi < 14 || bmi > 60) {
    throw new InputError(
      "Outside this adult tool’s supported weight/BMI domain (30–250 kg; BMI 14–60).",
    );
  }
  // G-03: Devine IBW and corrected (adjusted) body weight, Miller's Basics 8e ch 4, Table 4.1:
  // 50 kg (male) or 45.5 kg (female) + 2.3 kg per 2.54 cm over 152.4 cm; corrected = IBW + 0.4 × (TBW − IBW).
  const ibw = (sex === "male" ? 50 : 45.5) + (2.3 * (heightCm - 152.4)) / 2.54;
  return {
    bmi,
    ibw,
    adjusted: ibw + 0.4 * (weightKg - ibw),
    pbw: predictedBodyWeight(heightCm, sex),
    lbw:
      (9270 * weightKg) /
      (sex === "male" ? 6680 + 216 * bmi : 8780 + 244 * bmi),
    bsa: Math.sqrt((heightCm * weightKg) / 3600),
  };
}

export function bloodLoss(
  ebvMl: number,
  initialHct: number,
  targetHct: number,
) {
  positive(ebvMl, "Estimated blood volume");
  if (
    ![initialHct, targetHct].every(
      (x) => Number.isFinite(x) && x > 0 && x <= 100,
    )
  )
    throw new InputError(
      "Hematocrit must be greater than zero and at most 100%.",
    );
  if (targetHct >= initialHct)
    throw new InputError(
      "Target hematocrit must be below the starting hematocrit.",
    );
  // Barash 9e ch 17: the average of the starting and target hematocrit is the denominator.
  return (ebvMl * (initialHct - targetHct)) / ((initialHct + targetHct) / 2);
}

export function lidocaineCeiling(
  weightKg: number,
  epinephrine: boolean,
  priorMg = 0,
) {
  if (!Number.isFinite(weightKg) || weightKg < 30 || weightKg > 200)
    throw new InputError(
      "This reference is restricted to confirmed healthy adults, 30–200 kg.",
    );
  if (!Number.isFinite(priorMg) || priorMg < 0)
    throw new InputError("Prior dose must be a non-negative finite number.");
  const ceilingMg = Math.min(
    weightKg * (epinephrine ? 7 : 4.5),
    epinephrine ? 500 : 300,
  );
  if (priorMg > 0)
    throw new InputError(
      "Repeated or prior local-anesthetic exposure requires an individualized plan. A new maximum cannot be calculated here.",
    );
  return ceilingMg;
}

export function dantroleneBolus(
  weightKg: number,
  formulation: "20mg" | "250mg",
) {
  if (!Number.isFinite(weightKg) || weightKg < 1 || weightKg > 300)
    throw new InputError(
      "Confirm weight between 1 and 300 kg; outside this range use the source and MH hotline.",
    );
  const doseMg = 2.5 * weightKg;
  const vialMg = formulation === "20mg" ? 20 : 250;
  return {
    doseMg,
    vials: Math.ceil(doseMg / vialMg),
    diluentPerVialMl: formulation === "20mg" ? 60 : 5,
  };
}

export function maintenance421(weightKg: number) {
  if (!Number.isFinite(weightKg) || weightKg < 10 || weightKg > 80)
    throw new InputError(
      "This educational example supports 10–80 kg; it is not a fluid prescription.",
    );
  return weightKg <= 20 ? 40 + (weightKg - 10) * 2 : 60 + weightKg - 20;
}

export function stopBang(answers: (boolean | null)[]) {
  if (answers.length !== 8 || answers.some((a) => a === null)) return null;
  const score = answers.filter(Boolean).length;
  const stopScore = answers.slice(0, 4).filter(Boolean).length;
  const highCombination =
    stopScore >= 2 && (answers[4] || answers[6] || answers[7]);
  return {
    score,
    risk:
      score >= 5 || highCombination
        ? "High screening risk"
        : score >= 3
          ? "Intermediate screening risk"
          : "Low screening risk",
  };
}

export function roundDown(value: number, decimals = 2) {
  return Math.floor(value * 10 ** decimals + 1e-9) / 10 ** decimals;
}

/** G-10: dose units the infusion tool accepts, as mcg per minute per unit dose. */
export const doseUnits = [
  "mcg/kg/min",
  "mcg/kg/h",
  "mg/kg/h",
  "mcg/min",
  "mg/h",
] as const;
export type DoseUnit = (typeof doseUnits)[number];
const perKg = (u: DoseUnit) => u.includes("/kg/");
function mcgPerMinPerUnit(u: DoseUnit): number {
  const mass = u.startsWith("mg") ? 1000 : 1;
  const time = u.endsWith("/h") ? 1 / 60 : 1;
  return mass * time;
}

/** mL/h for a dose in any of the accepted units; concentration in mcg/mL. Weight is used only for per-kg units. */
export function rateFromDose(
  dose: number,
  unit: DoseUnit,
  weightKg: number,
  concMcgMl: number,
) {
  [dose, concMcgMl].forEach((x) => positive(x, "Input"));
  if (perKg(unit)) positive(weightKg, "Weight");
  const mcgMin = dose * mcgPerMinPerUnit(unit) * (perKg(unit) ? weightKg : 1);
  return (mcgMin * 60) / concMcgMl;
}

/** The reverse: the dose in the chosen unit delivered by a rate in mL/h. */
export function doseFromRate(
  rateMlH: number,
  unit: DoseUnit,
  weightKg: number,
  concMcgMl: number,
) {
  [rateMlH, concMcgMl].forEach((x) => positive(x, "Input"));
  if (perKg(unit)) positive(weightKg, "Weight");
  const mcgMin = (rateMlH * concMcgMl) / 60;
  return mcgMin / mcgPerMinPerUnit(unit) / (perKg(unit) ? weightKg : 1);
}

/** G-11: volume to draw up for a dose. */
export function doseToVolume(doseMg: number, concMgMl: number) {
  [doseMg, concMgMl].forEach((x) => positive(x, "Input"));
  return doseMg / concMgMl;
}
