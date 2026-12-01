import type { Entry } from "./catalog";
/** Superseded by content/appstore/library.ts (D-12); kept only for the historical name list. */
export const pendingTopics: Entry[] = [
  [
    "mac-context",
    "MAC & age context",
    "Age-adjusted MAC, MAC-awake and MAC-BAR",
    "Open Clinical calculators → MAC for age-adjusted MAC (6% per decade after 40), N₂O and opioid adjustments, MAC-awake, MAC-BAR and blood:gas coefficients for sevoflurane, desflurane and isoflurane.",
    ["gas-calculators", "drug-20", "drug-21", "drug-22"],
  ],
  [
    "ponv",
    "PONV risk and prophylaxis",
    "Apfel score with prophylaxis by risk level",
    "Open Clinical calculators → PONV: four Apfel factors (female, non-smoker, prior PONV or motion sickness, postoperative opioids), risk of 10/20/40/60/80%, and the prophylaxis recommendation for each level.",
    ["gas-calculators"],
  ],
  [
    "antibiotics",
    "Antibiotic prophylaxis",
    "Agent, dose, penicillin-allergy alternative, redosing and timing by procedure",
    "Open Clinical calculators → Antibiotics for ten procedure groups with first-line agent and weight-based dose, alternative for penicillin allergy, redosing interval and timing before incision.",
    ["gas-calculators"],
  ],
  [
    "opioid-equivalence",
    "Opioid equivalence",
    "Route, tolerance and incomplete cross-tolerance",
    "Open OR → Tools → Opioid conversion for the equianalgesic estimate by drug and route (Barash 9e Table 55-12; CDC 2022). Reduce the calculated dose for incomplete cross-tolerance and titrate to effect.",
    ["opioid-convert", "drug-5", "drug-19"],
  ],
].map(([id, title, summary, body, related]) => ({
  id: id as string,
  title: title as string,
  summary: summary as string,
  aliases: [],
  kind: "topic" as const,
  sources: ["gas-v1"],
  quick: [{ title: "Where to find it", body: body as string }],
  learn: [],
  related: related as string[],
}));
