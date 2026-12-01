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
