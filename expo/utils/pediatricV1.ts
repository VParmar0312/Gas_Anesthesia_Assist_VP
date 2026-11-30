/**
 * The App Store v1.0.0 pediatric sizing and dose formulas, moved out of app/appstore/pediatric.tsx verbatim (G-33,
 * B-35) so the v1 screen and the 2.0 pediatric workspace show identical numbers. Values and rounding are unchanged
 * (D-12) except where Phase V corrected them with a source (each logged in Corrections): succinylcholine's infant
 * threshold (D-28).
 * Inputs: age in years (fractions allowed), weight in kg. Outputs are display strings, as v1 rendered them.
 */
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
  // D-28 (GAS2-C2): v1 keyed the higher infant dose on weight < 2 kg, which almost never applied. Corrected to age
  // < 1 year: Morgan & Mikhail 7e ch 42, infants (1–12 months; neonates 0–1 month) need 2–3 mg/kg, children and
  // adults 1–1.5 mg/kg. The doses themselves are unchanged and sit inside those ranges.
  const succinylcholine = age < 1 ? weight * 2 : weight * 1.5;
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
    maintenanceFluid,
    aplsWeight: aplsWeight.toFixed(0),
    atropine: atropine.toFixed(2),
    atropineMax: atropineMax.toFixed(2),
    succinylcholine: succinylcholine.toFixed(0),
    propofol: propofol.toFixed(0),
    ketamine: ketamine.toFixed(0),
    fentanyl: fentanyl.toFixed(0),
    rocuronium: rocuronium.toFixed(1),
    morphine: morphine.toFixed(1),
    defibInitial: defibInitial.toFixed(0),
    defibSubsequent: defibSubsequent.toFixed(0),
    fluidBolus10: fluidBolus10.toFixed(0),
    fluidBolus20: fluidBolus20.toFixed(0),
    epiACLS: epiACLS.toFixed(2),
  };
}

/** The formula behind each output, shown beside the value (D-14). Written from the code above, not from a source. */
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
  succinylcholine: "1.5 mg/kg; 2 mg/kg under 1 year of age (M&M 7e ch 42: infants 2–3, children 1–1.5 mg/kg)",
  propofol: "2.5 mg/kg",
  ketamine: "2 mg/kg",
  fentanyl: "2 mcg/kg",
  rocuronium: "0.6 mg/kg",
  morphine: "0.1 mg/kg",
  defibInitial: "2 J/kg",
  defibSubsequent: "4 J/kg",
  fluidBolus10: "10 mL/kg",
  fluidBolus20: "20 mL/kg",
  epiACLS: "0.01 mg/kg",
};
