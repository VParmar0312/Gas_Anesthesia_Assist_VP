/**
 * G-39: massive transfusion tally.
 *
 * Sources: M&M 7e ch 51 (massive transfusion = the estimated blood volume in under 24 h or half of it in 1 h; an adult
 * blood volume is about 10–20 units; clinically important citrate hypocalcemia is unlikely in normal patients unless the
 * rate exceeds 1 unit every 5 min). Barash 9e ch 17 (historical definition ≥ 10 units of red cells; hypocalcemia in
 * 70–97% of massive transfusions; PROPPR found no 24 h or 30 day mortality difference between 1:1:1 and 1:1:2; the
 * European ABC trauma guideline advises plasma:RBC of at least 1:2 until goal-directed therapy can follow test results;
 * fibrinogen target at least 150 mg/dL in acute major bleeding).
 */
import { apartFrom } from "./calculations";

export interface TransfusionTally {
  rbc: number;
  plasma: number;
  /** Hours since the first unit; optional. */
  hours?: number;
}

export function transfusionTally({ rbc, plasma, hours }: TransfusionTally) {
  if (!(rbc >= 0 && plasma >= 0)) throw Error("Enter units given (0 or more).");
  const plasmaPerRbc = rbc > 0 ? plasma / rbc : undefined;
  const ratioMet = plasmaPerRbc === undefined ? undefined : plasmaPerRbc >= 0.5;
  // Units per 5 minutes; M&M's threshold for citrate hypocalcemia in normal patients is above 1.
  const per5min =
    hours && hours > 0 ? (rbc + plasma) / (hours * 12) : undefined;
  return {
    plasmaPerRbc,
    ratioMet,
    tenUnits: rbc >= 10,
    per5min,
    fastCitrate: per5min === undefined ? undefined : per5min - 1 > 1e-9,
  };
}

/** "1 : 1.5" (plasma : RBC) from plasma per RBC; one decimal, more when it would read as the 1 : 2 limit (B39). */
export function ratioLabel(plasmaPerRbc: number) {
  if (plasmaPerRbc === 0) return "no plasma";
  return `1 : ${Number(apartFrom(1 / plasmaPerRbc, 2, 1))}`;
}
