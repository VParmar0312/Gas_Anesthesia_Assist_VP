/**
 * The App Store v1.0.0 calculator formulas, moved out of the v1 screens verbatim (G-32): the clinical calculators
 * (app/appstore/calculators.tsx), the airway assessment (app/appstore/airway.tsx) and the MH protocol's dantrolene card
 * (app/appstore/crisis/[protocolId].tsx). Each expression keeps v1's order of operations and rounding, so the screens
 * show exactly what v1 showed (D-12; proved by a text diff of the web build before and after, ledger G-32). Colours stay
 * in the screens; these functions return levels. Textbook verification is Phase V; any change goes to Corrections.
 */
import type { LocalAnesthetic } from "../content/appstore/types";
import {
  OPIOID_EQUIANALGESIC,
  VOLATILE_AGENTS,
  type VasoactiveV1,
} from "../content/appstore/calculators.v1";
import { doseText } from "./calculations";

export type SexV1 = "male" | "female";

/**
 * Weight tab: Devine IBW from inches over 5 ft, James lean body mass, adjusted weight with factor 0.4, BMI class.
 * Checked (V-calc, 5 Dec 2026): IBW, LBM and the adjusted (corrected) weight IBW + 0.4 × (TBW − IBW) are the equations
 * of Miller's Basics 8e ch 4, Table 4.1 (source millers-basics8-ch4); the James LBM falls as weight rises past about
 * 127 kg, as that chapter notes. BMI = kg/m² and obesity ≥ 30, extreme obesity > 40 (M&M 7e ch 35, source mm7-ch35);
 * v1's WHO classes (overweight 25–29.9) differ from M&M's printed "24 or higher" for overweight; kept as v1 because
 * the WHO fact sheet defines adult overweight as BMI ≥ 25 and obesity as ≥ 30 (source who-bmi, read 16 Dec 2026; V-D52n).
 */
export function bodyWeightV1(weight: number, heightCm: number, gender: SexV1) {
  const heightIn = heightCm / 2.54;
  const inchesOver5ft = Math.max(heightIn - 60, 0);
  const ibw =
    gender === "male" ? 50 + 2.3 * inchesOver5ft : 45.5 + 2.3 * inchesOver5ft;
  const lbm =
    gender === "male"
      ? 1.1 * weight - 128 * (weight / heightCm) * (weight / heightCm)
      : 1.07 * weight - 148 * (weight / heightCm) * (weight / heightCm);
  const abw = ibw + 0.4 * (weight - ibw);
  const bmi = weight / ((heightCm / 100) * (heightCm / 100));
  let bmiCategory = "";
  if (bmi < 18.5) bmiCategory = "Underweight";
  else if (bmi < 25) bmiCategory = "Normal";
  else if (bmi < 30) bmiCategory = "Overweight";
  else if (bmi < 35) bmiCategory = "Obese I";
  else if (bmi < 40) bmiCategory = "Obese II";
  else bmiCategory = "Obese III (Morbid)";
  return {
    ibw: Math.max(ibw, 0).toFixed(1),
    // B27: the James equation goes to 0 and below at a very high weight for the height; that is no lean mass, not
    // 0.0 kg. Judged on the figure as shown (0.02 kg would read 0.0).
    lbm: Number(lbm.toFixed(1)) > 0 ? lbm.toFixed(1) : LBM_NOT_GIVEN,
    abw: Math.max(abw, 0).toFixed(1),
    bmi: bmi.toFixed(1),
    bmiCategory,
  };
}

/** B27: what the lean mass row says when the equation gives nothing. */
export const LBM_NOT_GIVEN = "Not valid at this size";

/** B27: the weight at which the James lean mass peaks for this height; above it the equation falls as weight rises. */
export const jamesPeakKg = (heightCm: number, gender: SexV1) =>
  gender === "male" ? (1.1 * heightCm ** 2) / 256 : (1.07 * heightCm ** 2) / 296;

/** B28: the ideal weight as computed above, its floor at 60 in included. */
export const IBW_UNDER_60_IN = "Under 60 in (152.4 cm) the height part counts as 0: 50 kg ♂, 45.5 kg ♀";

/**
 * Fluids tab: 4-2-1 maintenance, NPO deficit = maintenance × hours, first hour half, second hour a quarter.
 * Checked (V-calc, 5 Dec 2026) against M&M 7e ch 51, Table 51–3 (4, 2, 1 mL/kg/h) and its deficit rule (maintenance ×
 * hours fasted; 70 kg for 8 h = 880 mL): both match. The half-then-quarter replacement schedule is not in the chapter.
 */
export function fluidsV1(weight: number, npoHours: number) {
  const hourlyRate =
    weight <= 10
      ? weight * 4
      : weight <= 20
        ? 40 + (weight - 10) * 2
        : 60 + (weight - 20) * 1;
  const npoDeficit = hourlyRate * npoHours;
  const firstHour = npoDeficit / 2 + hourlyRate;
  const secondHour = npoDeficit / 4 + hourlyRate;
  return {
    hourlyRate: Math.round(hourlyRate),
    npoDeficit: Math.round(npoDeficit),
    firstHour: Math.round(firstHour),
    secondHour: Math.round(secondHour),
  };
}

/**
 * Blood tab: EBV 80 / 75 / 70 / 65 mL/kg by age and sex; ABL = EBV × (Hct i − Hct min) / Hct i; Hgb ≈ Hct / 3.
 * Checked (V-calc, 5 Dec 2026) against M&M 7e ch 51, Table 51–5: infants 80 and women 65 mL/kg match; M&M gives men
 * 75 (v1 70, which Barash 9e ch 17 also uses as one blood volume), full-term neonates 85 and premature neonates 95
 * (v1 80 for every age under 1), and no band for children. M&M's allowable blood loss is 3 × the red cell volume lost
 * (EBV × (Hct i − Hct min) × 3) and Barash uses EBV × (Hct i − Hct min) / mean Hct; v1's form is the most conservative
 * of the three. Unchanged pending attending review (TESTFLIGHT-REVIEW 119; ledger V-calc-b).
 */
/**
 * V-calc-b (D-52, run 127): the v1 formula card said "Neonate: 80", but 80 mL/kg is Morgan & Mikhail 7e Table 51-5's
 * infant value; the same table gives full-term neonates 85 and premature neonates 95 (a measured preterm mean of
 * 88 mL/kg, Bauer 1993, supports the higher neonatal bands). The age slider moves in whole years, so the arithmetic
 * keeps 80 for every age under 1 and the card now names the neonatal values. Men stay at 70 mL/kg (Barash 9e ch 17;
 * weight-based estimates already exceed measured volumes in cardiac surgery, Hilberath 2015), not M&M's 75.
 */
export const EBV_BANDS_V1 = [
  "Under 1 yr: 80 (term neonate 85, premature 95) | Child: 75",
  "Adult ♂: 70 | Adult ♀: 65",
];

export function bloodV1(
  weight: number,
  age: number,
  gender: SexV1,
  hctInitial: number,
  hctMinimum: number,
) {
  let ebv: number;
  if (age < 1) ebv = weight * 80;
  else if (age < 12) ebv = weight * 75;
  else if (gender === "male") ebv = weight * 70;
  else ebv = weight * 65;
  const abl =
    hctInitial > 0 ? ebv * ((hctInitial - hctMinimum) / hctInitial) : 0;
  const transfusionTrigger = hctMinimum / 3;
  return {
    ebv: Math.round(ebv),
    abl: Math.round(Math.max(abl, 0)),
    transfusionTrigger: transfusionTrigger.toFixed(1),
    mtpRisk: abl < 0,
  };
}

/**
 * Local tab: mg/kg maximum (with or without epinephrine) × weight, rounded to whole mg (to a tenth where whole mg is over 5% off, B26).
 * Checked (V-calc, 5 Dec 2026) against M&M 7e Table 16–3 (mg/kg; source mm7-ch16) and Barash 9e Table 22–9 (mg caps;
 * barash9-ch22): lidocaine and mepivacaine match; v1 is lower than M&M for plain bupivacaine, plain prilocaine, plain
 * chloroprocaine and tetracaine; v1 is higher than M&M's single value for ropivacaine (3.5) and chloroprocaine (14)
 * with epinephrine, which at 70 kg equal Barash's caps (250 and 1000 mg). v1 applies no mg cap (D-14); the 2.0
 * calculator (utils/localAnesthetic.ts) shows the lower of mg/kg and the cap. Unchanged; TESTFLIGHT-REVIEW 120.
 */
export function localAnestheticV1(
  la: LocalAnesthetic,
  useEpi: boolean,
  weight: number,
) {
  const maxDose = useEpi ? la.maxDoseWith : la.maxDoseWithout;
  const totalDose = maxDose * weight;
  return {
    name: la.name,
    maxPerKg: maxDose,
    totalMax: Number(doseText(totalDose, 0)),
    concentrations: la.concentration,
  };
}

/** Local tab, per concentration: percent → mg/mL (× 10) and the volume that holds the rounded maximum. */
export function localVolumeV1(totalMax: number, concentration: string) {
  const pct = parseFloat(concentration) / 100;
  const mgPerMl = pct * 1000;
  const maxVol = totalMax / mgPerMl;
  return { mgPerMl, maxVol: doseText(maxVol, 1) };
}

/**
 * MAC tab: 6% per decade over 40, linear (not compounded as in the 2.0 tool G-22), floored at 30% of base MAC;
 * N2O MAC 104%; opioid saving as a percent; MAC-awake and MAC-BAR scaled by the same age factor.
 * Checked (V-calc, 5 Dec 2026) against M&M 7e ch 8 (Tables 8–3 and 8–4; source mm7-ch8): MAC sevoflurane 2.0,
 * desflurane 6.0, isoflurane 1.2 (v1 1.15), nitrous oxide 105% (v1 divides by 104); blood:gas 0.65, 0.42, 1.4; MAC falls
 * about 6% per decade of age; MACs of agents given together roughly add; MAC-awake 0.3–0.4 MAC (v1's three values are
 * 0.30, 0.40 and 0.35 MAC). MAC-BAR is not in that chapter; corrected 16 Dec 2026 from v1's about 1.1 MAC to
 * 1.5 MAC (Barash 9e ch 18, Miller's Basics 8e ch 7, Roizen 1981; Corrections, V-D52d). Sevoflurane MAC 2.0 is
 * kept: the FDA label gives 2.1% at age 40 (label-sevoflurane) and Miller's 2.05%, against 1.8% in Barash 9e
 * Table 18-1 and Mapleson's meta-analysis (V-D52o). TESTFLIGHT-REVIEW 120, 356.
 */
export function macV1(
  agentIndex: number,
  age: number,
  n2oPercent: number,
  opioidMACSavings: number,
) {
  const agent = VOLATILE_AGENTS[agentIndex];
  const ageMacAdj =
    age > 40
      ? Math.max(agent.mac * (1 - (0.06 * (age - 40)) / 10), agent.mac * 0.3)
      : agent.mac;
  const n2oFraction = n2oPercent / 104;
  const adjustedMAC = Math.max(
    ageMacAdj * (1 - n2oFraction) * (1 - opioidMACSavings / 100),
    0,
  );
  const macAwakeAdj = agent.macAwake * (ageMacAdj / agent.mac);
  const macBarAdj = agent.macBar * (ageMacAdj / agent.mac);
  return {
    baseMac: agent.mac.toFixed(2),
    ageMac: ageMacAdj.toFixed(2),
    finalMac: adjustedMAC.toFixed(2),
    macAwake: macAwakeAdj.toFixed(2),
    macBar: macBarAdj.toFixed(2),
    bloodGas: agent.bloodGas,
  };
}

export type PonvLevelV1 = "Low" | "Moderate" | "High";

/**
 * PONV tab: simplified Apfel count; 10 / 20 / 40 / 60 / 80% by factors; v1 recommendation text by level.
 * Corrected 1 Dec 2026 (V-calc Apfel PONV, Corrections) against the Fifth PONV consensus (Gan et al., Anesth Analg
 * 2026): levels are low 0, moderate 1–2, high 3–4 (v1: low 0–1, moderate 2), and two interventions are recommended in
 * adults at any risk (v1: "No prophylaxis required" at 0–1, "1–2 antiemetics" at 2). The high-risk text is unchanged.
 */
export function ponvV1(factors: boolean[]) {
  const score = factors.filter(Boolean).length;
  const risks = [10, 20, 40, 60, 80];
  const risk = risks[score];
  let level: PonvLevelV1;
  let recommendation: string;
  if (score === 0) {
    level = "Low";
    recommendation =
      "2 antiemetics recommended at any risk: Ondansetron 4 mg IV + Dexamethasone 4–8 mg IV.";
  } else if (score <= 2) {
    level = "Moderate";
    recommendation =
      "2 antiemetics: Ondansetron 4 mg IV + Dexamethasone 4–8 mg IV at induction.";
  } else {
    level = "High";
    recommendation =
      "Multimodal prophylaxis: Ondansetron 4 mg + Dexamethasone 8 mg + TIVA (propofol) + consider scopolamine patch.";
  }
  return { score, risk, level, recommendation };
}

/**
 * Drip tab: standard mix concentration and pump rate. Weight-based drugs: mcg/kg/min × kg × 60 / (mg/mL × 1000).
 * Corrected 1 Dec 2026 (G-32a, Corrections), arithmetic only, no preset changed:
 * - vasopressin is dosed and mixed in units: rate = units/min × 60 / (units/mL). v1 divided by mg/mL × 1000 as if
 *   units were micrograms, so 0.02 units/min of 20 units in 250 mL showed 0.0 mL/hr instead of 15.0 mL/hr; the mix and
 *   concentration read "mg" and "mcg/mL" and now read units;
 * - nicardipine (mg/hr) is not weight-based: its total in mcg/min is mg/hr × 1000 / 60 (5 mg/hr = 83.3 mcg/min). v1
 *   multiplied mg/hr by the weight and labelled it mcg/min for that weight (5 mg/hr at 70 kg showed 350 mcg/min).
 * Checked (V-calc, 5 Dec 2026): the arithmetic is unit conversion (rate mL/h = dose × kg × 60 / concentration in
 * mcg/mL; units/min × 60 / units per mL; mg/h / mg per mL). Preset ranges against the books (drug checks, sources
 * mm7-ch14, mm7-ch15, barash9-ch13, barash9-ch39): epinephrine 0.01–0.3 (M&M about 0.03–0.3), vasopressin 0.01–0.04
 * (Barash 0.01–0.05 units/min), dobutamine 2–20, milrinone 0.375–0.75 and nicardipine 5–15 mg/h match; norepinephrine
 * 0.01–0.5 (M&M about 0.03–0.3) and nitroglycerin 0.1–3 (M&M 0.5–5 mcg/kg/min) differ; no phenylephrine infusion range
 * in the books. Standard mixes are institutional. Unchanged; TESTFLIGHT-REVIEW 120.
 */
export function dripV1(drug: VasoactiveV1, dripDose: number, weight: number) {
  const units = drug.unit === "units/min";
  const amountUnit = units ? "units" : "mg";
  // mg/mL for mg presets; units/mL for vasopressin
  const concPerMl = drug.stdConc / drug.stdVolume;
  let rateMLPerHr: number;
  let totalPerMin: number | undefined;
  let totalUnit: string | undefined;
  if (units) {
    rateMLPerHr = (dripDose * 60) / concPerMl;
  } else if (drug.fixedDose) {
    // mg/hr (nicardipine)
    rateMLPerHr = dripDose / concPerMl;
    totalPerMin = (dripDose * 1000) / 60;
    totalUnit = "mcg/min";
  } else {
    rateMLPerHr = (dripDose * weight * 60) / (concPerMl * 1000);
    totalPerMin = dripDose * weight;
    totalUnit = `mcg/min (${weight} kg)`;
  }
  return {
    rateMLPerHr: doseText(rateMLPerHr, 1),
    mcgPerMin: totalPerMin === undefined ? undefined : doseText(totalPerMin, 1),
    totalUnit,
    concMgPerMl: concPerMl.toFixed(3),
    stdMix: `${drug.stdConc} ${amountUnit} in ${drug.stdVolume} mL`,
    concDisplay: units
      ? `${concPerMl.toFixed(2)} units/mL`
      : `${(concPerMl * 1000).toFixed(0)} mcg/mL`,
  };
}

/** B29: the rate formula of the drug shown, and the same formula turned round to check it. */
export function dripFormulaV1(drug: VasoactiveV1): string[] {
  if (drug.unit === "units/min")
    return [
      "Rate (mL/hr) = Dose (units/min) × 60 / Conc (units/mL)",
      "Double-check: Dose = Rate × Conc / 60",
    ];
  if (drug.fixedDose)
    return ["Rate (mL/hr) = Dose (mg/hr) / Conc (mg/mL)", "Double-check: Dose = Rate × Conc"];
  return [
    "Rate (mL/hr) = Dose × Weight × 60 / (Conc mg/mL × 1000)",
    "Double-check: Dose = Rate × Conc × 1000 / (Weight × 60)",
  ];
}

/** Opioid table (computed but not rendered in v1): dose / factor = IV morphine equivalent; ≥ 90 flagged. */
export function opioidV1(fromIndex: number, dose: number) {
  const fromDrug = OPIOID_EQUIANALGESIC[fromIndex];
  const morphineEquivalent = dose / fromDrug.factor;
  const medd = morphineEquivalent;
  return {
    morphineEquivalent: morphineEquivalent.toFixed(1),
    medd: medd.toFixed(1),
    highDose: medd >= 90,
    allConversions: OPIOID_EQUIANALGESIC.map((d) => ({
      name: d.name,
      dose: (morphineEquivalent * d.factor).toFixed(1),
      unit: d.unit,
    })),
  };
}

export type AirwayRiskV1 = "HIGH RISK" | "MODERATE" | "LOW RISK";

/** Airway tab: count of exam findings (Mallampati ≥ 2 and four limited findings), combined with the LEMON count. */
export function airwayRiskV1(exam: {
  mallampati: number;
  thyromental: number;
  mouthOpening: number;
  neckMobility: number;
  interincisor: number;
  lemonScore: number;
}) {
  const { mallampati, lemonScore } = exam;
  const difficultyFactors = [
    mallampati >= 2,
    exam.thyromental === 1,
    exam.mouthOpening === 1,
    exam.neckMobility === 1,
    exam.interincisor === 1,
  ].filter(Boolean).length;
  const numericScore = difficultyFactors + lemonScore;
  let level: AirwayRiskV1 = "LOW RISK";
  if (difficultyFactors >= 3 || lemonScore >= 3 || mallampati === 3)
    level = "HIGH RISK";
  else if (difficultyFactors >= 2 || lemonScore >= 2 || mallampati === 2)
    level = "MODERATE";
  return { difficultyFactors, numericScore, level };
}

export type StopBangLevelV1 =
  "High Risk OSA" | "Intermediate Risk" | "Low Risk";

/** STOP-BANG tab of the v1 airway screen: ≥ 5 high, ≥ 3 intermediate, with v1's implication text.
 * Changed (V-calc, 5 Dec 2026): takes the eight answers and applies the Chung 2016 high-risk combination; see
 * the ledger's Corrections table.
 */
export function stopBangRiskV1(answers: boolean[]): {
  level: StopBangLevelV1;
  implication: string;
} {
  // Answers in the v1 screen's order: S, T, O, P, B (BMI > 35), A, N (neck > 40 cm), G (male).
  const score = answers.filter(Boolean).length;
  const stop = answers.slice(0, 4).filter(Boolean).length;
  // V-calc (5 Dec 2026, Corrections): Chung et al., Chest 2016 (source "stop") also rates STOP ≥ 2 with BMI > 35,
  // neck > 40 cm or male sex as high risk; v1 graded by the total score only.
  const highCombination =
    stop >= 2 && Boolean(answers[4] || answers[6] || answers[7]);
  if (score >= 5 || highCombination)
    return {
      level: "High Risk OSA",
      implication:
        "Discuss CPAP, avoid deep sedation, extended PACU monitoring. Optimize sleep apnea pre-op if elective.",
    };
  if (score >= 3)
    return {
      level: "Intermediate Risk",
      implication:
        "Judicious sedation. Avoid benzodiazepines in elderly. Have reversal agents ready.",
    };
  return {
    level: "Low Risk",
    implication: "Standard monitoring. Routine PACU care.",
  };
}

/**
 * MH protocol card: 2.5 mg/kg bolus, 10 mg/kg cumulative, 20 mg vials for the bolus.
 * Checked (V-calc, 5 Dec 2026) against M&M 7e ch 52 (source mm7-ch52): 2.5 mg/kg IV every 5 min until the
 * episode ends, upper limit 10 mg/kg. S-364: the screen labels `maxTotal` "10 mg/kg Total", because MHAUS, Rosenberg
 * 2015 and the JSA 2025 guideline set no hard limit. Conventional vials hold 20 mg (each reconstituted in 60 mL sterile water).
 */
export function dantroleneV1(weight: number) {
  return {
    bolus: (2.5 * weight).toFixed(0),
    maxTotal: (10 * weight).toFixed(0),
    vials: Math.ceil((2.5 * weight) / 20),
  };
}
