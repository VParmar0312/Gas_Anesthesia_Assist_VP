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
 * G-27: Apfel simplified PONV risk score (Morgan & Mikhail 7e Figure 17–2; Barash 9e ch 23): female sex, history of
 * PONV or motion sickness, nonsmoker, postoperative opioids. Risk about 10, 20, 40, 60, 80% for 0–4 factors.
 * Prophylaxis per Barash 9e ch 23, citing society guidelines: two agents with 1–2 factors, 3–4 agents with more than 2.
 */
export function apfel(factors: (boolean | null)[]) {
  if (factors.length !== 4 || factors.some((f) => f === null)) return null;
  const count = factors.filter(Boolean).length;
  const risk = [
    "about 10%",
    "about 20%",
    "about 40%",
    "about 60%",
    "about 80%",
  ][count];
  const prophylaxis =
    count === 0
      ? "No factors: the guideline cited by Barash gives no multimodal rule for this level; decide by surgery and patient"
      : count <= 2
        ? "Two antiemetic agents (1–2 factors)"
        : "Three to four antiemetic agents (more than 2 factors)";
  return { count, risk, prophylaxis };
}
