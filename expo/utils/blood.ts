/** G-05, G-08: blood volume and expected rise after red cell transfusion (Morgan & Mikhail 7e ch 51). */
import { InputError } from "./calculations";

/** M&M 7e Table 51–5, average blood volumes (mL/kg). The resident chooses the line; nothing is inferred. */
export const bloodVolumeCoefficients = {
  "Premature neonate · 95 mL/kg": 95,
  "Full-term neonate · 85 mL/kg": 85,
  "Infant · 80 mL/kg": 80,
  "Adult man · 75 mL/kg": 75,
  "Adult woman · 65 mL/kg": 65,
} as const;
export type BloodVolumeLine = keyof typeof bloodVolumeCoefficients;

export function estimatedBloodVolume(
  weightKg: number,
  line: BloodVolumeLine,
): number {
  if (!Number.isFinite(weightKg) || weightKg <= 0 || weightKg > 300)
    throw new InputError("Weight: enter more than 0 and at most 300 kg.");
  const k = bloodVolumeCoefficients[line];
  if (!k) throw new InputError("Choose a line from the table.");
  return weightKg * k;
}

/**
 * M&M 7e ch 51 rules of thumb: in adults one unit of red cells raises hemoglobin about 1 g/dL and hematocrit 2%–3%;
 * 10 mL/kg of red cells raises hemoglobin about 3 g/dL and hematocrit about 10%.
 */
export function expectedRiseAdultUnits(units: number) {
  if (!Number.isFinite(units) || units <= 0 || units > 20)
    throw new InputError("Units: enter more than 0 and at most 20.");
  return { hb: units * 1, hctLow: units * 2, hctHigh: units * 3 };
}
export function expectedRiseByVolume(mlPerKg: number) {
  if (!Number.isFinite(mlPerKg) || mlPerKg <= 0 || mlPerKg > 40)
    throw new InputError("Volume: enter more than 0 and at most 40 mL/kg.");
  return { hb: (mlPerKg / 10) * 3, hct: (mlPerKg / 10) * 10 };
}
