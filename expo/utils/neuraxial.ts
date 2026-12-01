/**
 * G-40: neuraxial dose arithmetic. Mass in a dose from percent and volume (1% = 10 mg/mL), epinephrine from its ratio
 * (1:200,000 = 1 g in 200,000 mL = 5 mcg/mL) and opioid from mcg/mL; labor epidural pump totals per hour from a basal
 * rate, programmed intermittent boluses (PIEB) and patient-controlled boluses (PCEA). Arithmetic only, no limits (D-14).
 */
const nonNegative = (x: number, what: string) => {
  if (!Number.isFinite(x) || x < 0) throw Error(`${what} cannot be negative.`);
};

export const epinephrineRatios = ["none", "1:200,000", "1:400,000"] as const;
export type EpinephrineRatio = (typeof epinephrineRatios)[number];

export function epinephrineMcgPerMl(ratio: EpinephrineRatio) {
  if (ratio === "none") return 0;
  const denominator = Number(ratio.split(":")[1].replace(/,/g, ""));
  return 1_000_000 / denominator; // 1 g = 1,000,000 mcg
}

export function doseContents(
  percent: number,
  volumeMl: number,
  ratio: EpinephrineRatio = "none",
  opioidMcgPerMl = 0,
) {
  [percent, volumeMl, opioidMcgPerMl].forEach((x) => nonNegative(x, "Input"));
  if (volumeMl <= 0) throw Error("Volume must be above 0.");
  return {
    localMg: percent * 10 * volumeMl,
    epinephrineMcg: epinephrineMcgPerMl(ratio) * volumeMl,
    opioidMcg: opioidMcgPerMl * volumeMl,
  };
}

export interface LaborPump {
  percent: number;
  opioidMcgPerMl: number;
  basalMlH: number;
  piebMl?: number;
  piebIntervalMin?: number;
  pceaMl?: number;
  pceaPerHour?: number;
}

/** Volume and drug delivered in one hour by a labor epidural pump. */
export function laborPumpHourly(p: LaborPump) {
  const { percent, opioidMcgPerMl, basalMlH } = p;
  [percent, opioidMcgPerMl, basalMlH].forEach((x) => nonNegative(x, "Input"));
  let piebMlH = 0;
  if (p.piebMl !== undefined || p.piebIntervalMin !== undefined) {
    if (!(p.piebMl! > 0) || !(p.piebIntervalMin! > 0))
      throw Error("Enter both the PIEB bolus volume and its interval.");
    piebMlH = (p.piebMl! * 60) / p.piebIntervalMin!;
  }
  let pceaMlH = 0;
  if (p.pceaMl !== undefined || p.pceaPerHour !== undefined) {
    if (!(p.pceaMl! > 0) || p.pceaPerHour === undefined || p.pceaPerHour < 0)
      throw Error(
        "Enter both the PCEA bolus volume and the boluses given in the hour.",
      );
    pceaMlH = p.pceaMl! * p.pceaPerHour;
  }
  const volumeMlH = basalMlH + piebMlH + pceaMlH;
  if (!(volumeMlH > 0))
    throw Error("Enter a basal rate, PIEB or PCEA boluses.");
  return {
    volumeMlH,
    piebMlH,
    pceaMlH,
    localMgH: percent * 10 * volumeMlH,
    opioidMcgH: opioidMcgPerMl * volumeMlH,
  };
}
