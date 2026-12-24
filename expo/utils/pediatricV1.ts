/**
 * The App Store v1.0.0 pediatric sizing and dose formulas, moved out of app/appstore/pediatric.tsx verbatim (G-33,
 * B-35) so the v1 screen and the 2.0 pediatric workspace show identical numbers. Values and rounding are unchanged
 * (D-12); verification against textbooks and guidelines happens in Phase V, and any change is logged in Corrections.
 * Inputs: age in years (fractions allowed), weight in kg. Outputs are display strings, as v1 rendered them, except that
 * a small dose keeps the digits its formula gives (B25: v1 showed 0.015 mg as 0.01 and 0.004 mg as 0.00).
 */
import { doseText } from "./calculations";

export type PediatricV1 = {
  ettUncuffed: string;
  ettCuffed: string;
  ettDepth: string;
  bladeRec: string;
  circuitType: string;
  lmaSize: string;
  maintenanceFluid: number;
  aplsWeight: string;
  atropine: string;
  atropineMax: string;
  succinylcholine: string;
  propofol: string;
  ketamine: string;
  fentanyl: string;
  rocuronium: string;
  morphine: string;
  defibInitial: string;
  defibSubsequent: string;
  fluidBolus10: string;
  fluidBolus20: string;
  epiACLS: string;
};

export function pediatricV1(age: number, weight: number): PediatricV1 {
  // Airway
  const ettUncuffed = age / 4 + 4;
  const ettCuffed = age / 4 + 3.5;
  const ettDepth = age / 2 + 12;

  let bladeRec = "";
  if (age < 1) bladeRec = "Miller 0 or 1";
  else if (age < 3) bladeRec = "Miller 1";
  else if (age < 8) bladeRec = "Miller 2 or Macintosh 2";
  else bladeRec = "Macintosh 3";

  let circuitType = "";
  if (weight < 10) circuitType = "Mapleson D / Jackson-Rees";
  else if (weight < 20) circuitType = "Mapleson D or Circle";
  else circuitType = "Adult Circle System";

  let lmaSize = "";
  if (weight < 5) lmaSize = "1";
  else if (weight < 10) lmaSize = "1.5";
  else if (weight < 20) lmaSize = "2";
  else if (weight < 30) lmaSize = "2.5";
  else if (weight < 50) lmaSize = "3";
  else lmaSize = "4";

  const maintenanceFluid =
    weight <= 10 ? weight * 4 : weight <= 20 ? 40 + (weight - 10) * 2 : 60 + (weight - 20) * 1;

  // APLS estimated weight
  const aplsWeight = age < 1 ? age * 12 * 0.5 + 4 : Math.round(3 * age + 7);

  // Drug doses
  const atropine = Math.max(0.02 * weight, 0.1); // min 0.1 mg
  const atropineMax = Math.min(atropine, 0.5);
  // D-30: the owner keeps the v1 weight rule until a pediatric anesthesiologist has reviewed it (GAS2-C2).
  const succinylcholine = weight < 2 ? weight * 2 : weight * 1.5;
  const propofol = weight * 2.5;
  const ketamine = weight * 2;
  const fentanyl = weight * 2;
  const rocuronium = weight * 0.6;
  const morphine = weight * 0.1;

  // CPR / Resus
  const defibInitial = weight * 2;
  const defibSubsequent = weight * 4;
  const fluidBolus10 = weight * 10;
  const fluidBolus20 = weight * 20;
  const epiACLS = weight * 0.01;

  return {
    ettUncuffed: ettUncuffed.toFixed(1),
    ettCuffed: ettCuffed.toFixed(1),
    ettDepth: ettDepth.toFixed(1),
    bladeRec,
    circuitType,
    lmaSize,
    // Without float noise: 10.12 kg gives 40.24, not the float's 40.239999999999995.
    maintenanceFluid: Number(maintenanceFluid.toFixed(2)),
    aplsWeight: aplsWeight.toFixed(0),
    atropine: atropine.toFixed(2),
    atropineMax: atropineMax.toFixed(2),
    succinylcholine: doseText(succinylcholine, 0),
    propofol: doseText(propofol, 0),
    ketamine: doseText(ketamine, 0),
    fentanyl: doseText(fentanyl, 0),
    rocuronium: doseText(rocuronium, 1),
    morphine: doseText(morphine, 1),
    defibInitial: doseText(defibInitial, 0),
    defibSubsequent: doseText(defibSubsequent, 0),
    fluidBolus10: doseText(fluidBolus10, 0),
    fluidBolus20: doseText(fluidBolus20, 0),
    epiACLS: doseText(epiACLS, 2),
  };
}

/**
 * S-403: the lowest acceptable systolic pressure for an age, from the PALS table (source lit-sinton2022). v1 used
 * 70 + 2 × age at every age: too high for a newborn, and above 90 mmHg from 11 years. The age slider has one step for
 * the whole first year, so a baby gets both of its lines.
 */
export function minSystolic(age: number): { rows: { label: string; mmHg: number }[]; rule: string } {
  if (age < 1)
    return {
      rows: [
        { label: "Min SBP, full-term neonate to 28 days", mmHg: 60 },
        { label: "Min SBP, 1–12 months", mmHg: 70 },
      ],
      rule: "A fixed value under 1 year",
    };
  if (age < 10) return { rows: [{ label: "Min SBP", mmHg: 70 + 2 * age }], rule: "70 + (2 × age in years), 1–10 years" };
  return { rows: [{ label: "Min SBP", mmHg: 90 }], rule: "90 mmHg from 10 years" };
}

/**
 * The formula behind each output, shown beside the value (D-14). Written from the code above; the epinephrine and
 * later-shock limits are from the 2025 AHA/AAP PALS cardiac arrest algorithm (source aha2025-pals). They are shown as
 * text only: the arithmetic has no cap (D-14), so the reader applies the 1 mg and 10 J/kg limits.
 */
export const pediatricV1Formulas: Record<keyof PediatricV1, string> = {
  ettUncuffed: "age (y) ÷ 4 + 4 mm ID",
  ettCuffed: "age (y) ÷ 4 + 3.5 mm ID",
  ettDepth: "age (y) ÷ 2 + 12 cm at the lip",
  bladeRec: "< 1 y Miller 0–1; 1–2 y Miller 1; 3–7 y Miller 2 or Mac 2; ≥ 8 y Mac 3",
  circuitType: "< 10 kg Mapleson D / Jackson-Rees; 10–19 kg Mapleson D or circle; ≥ 20 kg adult circle",
  lmaSize: "< 5 kg 1; 5–9 kg 1.5; 10–19 kg 2; 20–29 kg 2.5; 30–49 kg 3; ≥ 50 kg 4",
  maintenanceFluid: "4-2-1: 4 mL/kg/h for the first 10 kg, 2 for the next 10, 1 thereafter",
  aplsWeight: "< 1 y: age (months) × 0.5 + 4; ≥ 1 y: 3 × age (y) + 7",
  atropine: "0.02 mg/kg, at least 0.1 mg",
  atropineMax: "the atropine dose, capped at 0.5 mg",
  succinylcholine: "1.5 mg/kg (2 mg/kg when weight < 2 kg)",
  propofol: "2.5 mg/kg",
  ketamine: "2 mg/kg",
  fentanyl: "2 mcg/kg",
  rocuronium: "0.6 mg/kg",
  morphine: "0.1 mg/kg",
  defibInitial: "2 J/kg",
  defibSubsequent: "4 J/kg; later shocks ≥ 4 J/kg, max 10 J/kg or the adult dose",
  fluidBolus10: "10 mL/kg",
  fluidBolus20: "20 mL/kg",
  epiACLS: "0.01 mg/kg every 3–5 min, max 1 mg per dose",
};
