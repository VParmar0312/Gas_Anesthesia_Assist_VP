/** G-25: Revised Cardiac Risk Index (Lee et al., Circulation 1999;100:1043–9). */

/** Major cardiac complication rates by number of factors (0, 1, 2, ≥3), from the paper's abstract. */
export const rcriRates = {
  derivation: ["0.5%", "1.3%", "4%", "9%"],
  validation: ["0.4%", "0.9%", "7%", "11%"],
} as const;

/** Every factor must be answered; null when any is unanswered (never counted as no). */
export function rcri(factors: (boolean | null)[]) {
  if (factors.length !== 6 || factors.some((f) => f === null)) return null;
  const count = factors.filter(Boolean).length;
  const band = Math.min(count, 3);
  return {
    count,
    derivation: rcriRates.derivation[band],
    validation: rcriRates.validation[band],
  };
}

/**
 * G-27, G-27a: Apfel simplified PONV risk score: female sex, history of PONV or motion sickness, nonsmoker,
 * postoperative opioids. Risk about 10, 20, 40, 60, 80% for 0–4 factors (M&M 7e Figure 17–2; Fifth consensus).
 * Category and prophylaxis from the Fifth PONV consensus (Gan et al., Anesth Analg 2026): low 0, medium 1–2, high 3 or
 * more factors (Guideline 1); two interventions in adults at any risk (Guideline 3); with high risk also reduce baseline
 * risk (Guideline 2), since evidence for a third or fourth agent is still limited (Guideline 3, combination therapy).
 * Corrected 1 Dec 2026 (G-27a, Corrections): the earlier rule from Barash 9e ch 23 gave no rule at 0 factors and three
 * to four agents above 2.
 */
export const apfelRisks = [
  "about 10%",
  "about 20%",
  "about 40%",
  "about 60%",
  "about 80%",
] as const;

export function apfel(factors: (boolean | null)[]) {
  if (factors.length !== 4 || factors.some((f) => f === null)) return null;
  const count = factors.filter(Boolean).length;
  const risk = apfelRisks[count];
  const category = count === 0 ? "Low" : count <= 2 ? "Medium" : "High";
  const prophylaxis =
    count >= 3
      ? "Two interventions (for example ondansetron 4 mg IV and dexamethasone 4–8 mg IV), and reduce baseline risk: propofol TIVA, regional anesthesia, opioid-sparing multimodal analgesia, no volatile or nitrous oxide where possible. A third or fourth agent has trial support, but the consensus asks for more research"
      : "Two interventions (for example ondansetron 4 mg IV and dexamethasone 4–8 mg IV); the consensus recommends two in adults at any risk";
  return { count, risk, category, prophylaxis };
}

/**
 * G-29: Duke Activity Status Index (Hlatky et al., Am J Cardiol 1989;64:651–654), weights as printed in Miller's Basics
 * 8e Table 13.4; the 12 weights sum to 58.2. Miller's Basics 8e ch 13 cites the METS study (Wijeysundera et al., Lancet
 * 2018) for a score above 34 as lower cardiac risk. MET bands follow Barash 9e Table 23-8 (activities adapted from the
 * DASI): items 4, 5, 8 and 11 need about 4 METs, item 12 more than 10.
 */
export const DASI_ITEMS = [
  {
    q: "Take care of yourself: eating, dressing, bathing or using the toilet",
    w: 2.75,
  },
  { q: "Walk indoors, such as around your house", w: 1.75 },
  { q: "Walk a block or two on level ground", w: 2.75 },
  { q: "Climb a flight of stairs or walk up a hill", w: 5.5, mets: 4 },
  { q: "Run a short distance", w: 8.0, mets: 4 },
  {
    q: "Do light work around the house, like dusting or washing dishes",
    w: 2.7,
  },
  {
    q: "Do moderate work around the house, like vacuuming, sweeping or carrying groceries",
    w: 3.5,
  },
  {
    q: "Do heavy work around the house, like scrubbing floors or moving heavy furniture",
    w: 8.0,
    mets: 4,
  },
  {
    q: "Do yardwork, like raking leaves, weeding or pushing a power mower",
    w: 4.5,
  },
  { q: "Have sexual relations", w: 5.25 },
  {
    q: "Moderate recreation, like golf, bowling, dancing, doubles tennis or throwing a ball",
    w: 6.0,
    mets: 4,
  },
  {
    q: "Strenuous sports, like swimming, singles tennis, football, basketball or skiing",
    w: 7.5,
    mets: 10,
  },
] as const;

export function dasi(answers: (boolean | null)[]) {
  if (answers.length !== DASI_ITEMS.length || answers.some((a) => a === null))
    return null;
  // Sum in hundredths so 58.2 prints exactly.
  const score =
    DASI_ITEMS.reduce(
      (s, it, i) => s + (answers[i] ? Math.round(it.w * 100) : 0),
      0,
    ) / 100;
  const yes = (min: number) =>
    DASI_ITEMS.some((it, i) => answers[i] && "mets" in it && it.mets >= min);
  const mets = yes(10)
    ? "more than 10 METs"
    : yes(4)
      ? "at least 4 METs"
      : "below 4 METs";
  return { score, above34: score > 34, mets };
}

/**
 * G-28: ARISCAT score for any postoperative pulmonary complication (Canet et al., Anesthesiology 2010;113:1338–1350,
 * PMID 21045639: seven factors from 2,464 surgical patients in Catalonia). Points as printed in Gupta et al., J
 * Anaesthesiol Clin Pharmacol 2020;36:88–93, Table 1 (PMC7047701); the SpO₂ points and the bands (low < 26,
 * intermediate 26–44, high ≥ 45) also in Chikkala et al., Cureus 2025;17:e92743, Table 1 (PMC12535847). A 2024 review
 * (J Clin Med 13:5083, Table 1) prints 15 points for a peripheral incision, the upper-abdominal value; Gupta et al. print
 * 0, the reference level, which is what Gas uses.
 */
export const ARISCAT_POINTS = {
  age: { "≤50 years": 0, "51–80 years": 3, ">80 years": 16 },
  spo2: { "≥96%": 0, "91–95%": 8, "≤90%": 24 },
  infection: { Yes: 17, No: 0 },
  anemia: { Yes: 11, No: 0 },
  incision: { Peripheral: 0, "Upper abdominal": 15, Intrathoracic: 24 },
  duration: { "<2 h": 0, "2–3 h": 16, ">3 h": 23 },
  emergency: { Yes: 8, No: 0 },
} as const;

export type AriscatInput = {
  [K in keyof typeof ARISCAT_POINTS]: string | undefined;
};

export function ariscat(v: AriscatInput) {
  let points = 0;
  for (const k of Object.keys(
    ARISCAT_POINTS,
  ) as (keyof typeof ARISCAT_POINTS)[]) {
    const table = ARISCAT_POINTS[k] as Record<string, number>;
    const answer = v[k];
    if (answer === undefined || !(answer in table)) return null;
    points += table[answer];
  }
  const level = points < 26 ? "Low" : points <= 44 ? "Intermediate" : "High";
  return { points, level };
}

/**
 * G-28b: PERISCOPE score for postoperative respiratory failure (new hypoxemia within 5 days), Canet et al., Eur J
 * Anaesthesiol 2015;32:458–470, Table 3, as printed in Miller's Basics 8e Table 13.10. Incidence (95% CI) by points:
 * low < 12: 1.1% (0.7–1.5); intermediate 12–22: 4.6% (3.4–5.6); high ≥ 23: 18.8% (15.8–21.8).
 */
export const PERISCOPE_POINTS = {
  spo2: { "≥96%": 0, "91–95%": 7, "≤90%": 10 },
  symptoms: { Yes: 10, No: 0 },
  chf: { None: 0, "NYHA I": 3, "NYHA ≥II": 8 },
  liver: { Yes: 7, No: 0 },
  emergency: { Yes: 12, No: 0 },
  incision: {
    Peripheral: 0,
    "Closed intrathoracic or upper abdominal": 3,
    "Open upper abdominal": 7,
    "Open intrathoracic": 12,
  },
  duration: { "≤2 h": 0, ">2–3 h": 5, ">3 h": 10 },
} as const;

export type PeriscopeInput = {
  [K in keyof typeof PERISCOPE_POINTS]: string | undefined;
};

export function periscope(v: PeriscopeInput) {
  let points = 0;
  for (const k of Object.keys(
    PERISCOPE_POINTS,
  ) as (keyof typeof PERISCOPE_POINTS)[]) {
    const table = PERISCOPE_POINTS[k] as Record<string, number>;
    const answer = v[k];
    if (answer === undefined || !(answer in table)) return null;
    points += table[answer];
  }
  const band =
    points < 12
      ? { level: "Low", incidence: "1.1% (95% CI 0.7–1.5)" }
      : points <= 22
        ? { level: "Intermediate", incidence: "4.6% (95% CI 3.4–5.6)" }
        : { level: "High", incidence: "18.8% (95% CI 15.8–21.8)" };
  return { points, ...band };
}
