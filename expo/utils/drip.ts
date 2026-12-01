/**
 * G-36: vasoactive drip builder arithmetic over the v1 presets (content/appstore/calculators.v1.ts). Each preset is
 * dosed in its own unit: mcg/kg/min (weight-based), units/min (vasopressin) or mg/hr (nicardipine). The mix is either
 * the v1 standard mix or the clinician's own (amount and bag volume). Arithmetic only, no limits (D-14): the dose is
 * whatever the clinician enters; the v1 typical range is shown beside the result, never enforced.
 */
import type { VasoactiveV1 } from "../content/appstore/calculators.v1";

/** The quantity a preset's dose counts: micrograms for mg-mixed drugs, units for vasopressin. */
export type DripBase = "mcg" | "units";

export function dripUnits(preset: VasoactiveV1) {
  const units = preset.unit === "units/min";
  const perKg = preset.unit.includes("/kg/");
  // base quantity per minute for 1 of the preset's dose unit (before weight)
  const perMinFactor = preset.unit === "mg/hr" ? 1000 / 60 : 1;
  return {
    base: (units ? "units" : "mcg") as DripBase,
    mixUnit: units ? "units" : "mg",
    perKg,
    perMinFactor,
  };
}

const positive = (x: number, what: string) => {
  if (!Number.isFinite(x) || x <= 0) throw Error(`${what} must be above 0.`);
};

/** Concentration in base units per mL: mg mixes become mcg/mL (× 1000); unit mixes stay units/mL. */
export function mixConcentration(
  preset: VasoactiveV1,
  amount: number,
  volumeMl: number,
) {
  positive(amount, "Drug amount in the bag");
  positive(volumeMl, "Bag volume");
  const { base } = dripUnits(preset);
  return ((base === "mcg" ? 1000 : 1) * amount) / volumeMl;
}

/** Total delivered per minute in base units (mcg/min or units/min). */
export function dripPerMinute(
  preset: VasoactiveV1,
  dose: number,
  weightKg: number,
) {
  positive(dose, "Dose");
  const { perKg, perMinFactor } = dripUnits(preset);
  if (perKg) positive(weightKg, "Weight (needed for a per-kg dose)");
  return dose * perMinFactor * (perKg ? weightKg : 1);
}

/** Pump rate in mL/h for a dose in the preset's unit. */
export function dripRate(
  preset: VasoactiveV1,
  dose: number,
  weightKg: number,
  concPerMl: number,
) {
  positive(concPerMl, "Concentration");
  return (dripPerMinute(preset, dose, weightKg) * 60) / concPerMl;
}

/** The reverse: the dose in the preset's unit that a pump rate (mL/h) delivers. */
export function dripDoseFromRate(
  preset: VasoactiveV1,
  rateMlH: number,
  weightKg: number,
  concPerMl: number,
) {
  positive(rateMlH, "Pump rate");
  positive(concPerMl, "Concentration");
  const { perKg, perMinFactor } = dripUnits(preset);
  if (perKg) positive(weightKg, "Weight (needed for a per-kg dose)");
  const perMinute = (rateMlH * concPerMl) / 60;
  return perMinute / perMinFactor / (perKg ? weightKg : 1);
}
