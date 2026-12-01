/**
 * G-13, G-14, G-15: gas-exchange arithmetic as pure functions. Every equation is from Morgan & Mikhail 7e ch 23 or
 * Barash 9e Appendix 1; the constants are passed in so the screen can show which textbook's it used.
 * Units: pressures in mm Hg, fractions 0–1, hemoglobin g/dL, contents mL O2/dL blood, cardiac output L/min.
 */
import { InputError } from "./calculations";

const finite = (v: number, name: string, min: number, max: number) => {
  if (!Number.isFinite(v) || v < min || v > max)
    throw new InputError(`${name}: enter ${min}–${max}.`);
};

/** Water vapor pressure at 37 °C (M&M 7e ch 23). */
export const PH2O_37C = 47;

/** M&M 7e ch 23: PAO2 = (PB − PH2O) × FiO2 − PaCO2 / RQ. */
export function alveolarO2(
  pb: number,
  fio2: number,
  paco2: number,
  rq: number,
): number {
  finite(pb, "Barometric pressure", 200, 1100);
  finite(fio2, "FiO2", 0.21, 1);
  finite(paco2, "PaCO2", 1, 200);
  finite(rq, "Respiratory quotient", 0.5, 1.5);
  return (pb - PH2O_37C) * fio2 - paco2 / rq;
}

/** Hemoglobin O2 capacity and dissolved O2 coefficient, as each textbook gives them. */
export const o2Constants = {
  "Morgan & Mikhail 7e (1.31; 0.003)": { capacity: 1.31, dissolved: 0.003 },
  "Barash 9e (1.34; 0.0031)": { capacity: 1.34, dissolved: 0.0031 },
} as const;
export type O2Constants = keyof typeof o2Constants;

/** O2 content = Hb × capacity × SO2 + dissolved × PO2 (mL O2/dL). SO2 as a fraction. */
export function o2Content(
  hb: number,
  so2: number,
  po2: number,
  which: O2Constants,
): number {
  finite(hb, "Hemoglobin", 1, 25);
  finite(so2, "Saturation", 0, 1);
  finite(po2, "PO2", 0, 700);
  const k = o2Constants[which];
  return hb * k.capacity * so2 + k.dissolved * po2;
}

/** O2 delivery (mL O2/min) = CaO2 (mL/dL) × CO (L/min) × 10 dL/L. */
export function o2Delivery(cao2: number, co: number): number {
  finite(co, "Cardiac output", 0.1, 30);
  return cao2 * co * 10;
}

/** Venous admixture (shunt fraction) Qs/Qt = (Cc′O2 − CaO2) / (Cc′O2 − CvO2). */
export function shuntFraction(
  ccO2: number,
  caO2: number,
  cvO2: number,
): number {
  if (!(ccO2 > cvO2) || !(ccO2 >= caO2) || !(caO2 >= cvO2))
    throw new InputError(
      "Contents must run end-capillary ≥ arterial ≥ mixed venous, with end-capillary above venous.",
    );
  return (ccO2 - caO2) / (ccO2 - cvO2);
}

/** Bohr dead space with arterial CO2: VD/VT = (PaCO2 − PECO2) / PaCO2. */
export function deadSpaceFraction(paco2: number, peco2: number): number {
  finite(paco2, "PaCO2", 1, 200);
  finite(peco2, "Mixed expired CO2", 0, 200);
  if (peco2 > paco2)
    throw new InputError("Mixed expired CO2 cannot exceed arterial CO2.");
  return (paco2 - peco2) / paco2;
}

/**
 * G-16: tidal volume for a chosen mL/kg of predicted body weight (ARDS Network, NEJM 2000: 6 mL/kg PBW in the
 * lower-tidal-volume arm) and driving pressure ΔP = plateau − PEEP, which equals VT / respiratory-system compliance
 * (Amato et al., NEJM 2015). Arithmetic only; the clinician enters mL/kg and the measured pressures.
 */
export function tidalVolumeForPbw(pbwKg: number, mlPerKg: number) {
  if (!Number.isFinite(pbwKg) || pbwKg <= 0)
    throw Error("Predicted body weight must be above 0.");
  if (!Number.isFinite(mlPerKg) || mlPerKg <= 0)
    throw Error("mL/kg must be above 0.");
  return pbwKg * mlPerKg;
}

export function drivingPressure(plateauCmH2O: number, peepCmH2O: number) {
  if (![plateauCmH2O, peepCmH2O].every(Number.isFinite))
    throw Error("Enter plateau pressure and PEEP.");
  if (peepCmH2O < 0) throw Error("PEEP cannot be negative.");
  if (plateauCmH2O <= peepCmH2O)
    throw Error(
      "Plateau pressure must be above PEEP (measure it with an end-inspiratory pause).",
    );
  return plateauCmH2O - peepCmH2O;
}

/** Static respiratory-system compliance (mL/cm H2O) = delivered VT / ΔP. */
export function staticCompliance(tidalVolumeMl: number, deltaP: number) {
  if (!Number.isFinite(tidalVolumeMl) || tidalVolumeMl <= 0)
    throw Error("Tidal volume must be above 0.");
  if (!Number.isFinite(deltaP) || deltaP <= 0)
    throw Error("Driving pressure must be above 0.");
  return tidalVolumeMl / deltaP;
}
