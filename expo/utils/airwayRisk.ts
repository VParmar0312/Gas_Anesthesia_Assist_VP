// J-K30b: the bedside airway examination before induction, as Barash 9e ch 28 tabulates it.
// - Difficult intubation: Table 28-7's simplified score (five factors, a multi-institution study of 3,763 patients):
//   upper front teeth present, a history of difficult intubation, Mallampati above 1, Mallampati 4 and mouth opening
//   under 4 cm. Mallampati 4 therefore counts twice. Incidence by count: 0 → 0, 1 → 2%, 2 → 4%, 3 → 8%, 4 or 5 → 17%.
// - Difficult mask ventilation: Table 28-8(B), Langeron's five independent factors (beard, BMI over 26 kg/m², no
//   teeth, age over 55, snoring); two or more mean a high likelihood.
// - Videolaryngoscopy: the chapter's list of findings that contribute to its failure (neck scarring, radiation, mass
//   or thickness; thyromental distance under 6 cm; limited neck movement) plus small mouth opening (Aziz 2016, as
//   Barash cites it). The chapter gives no score for these, so Gas lists them without a number.
// Every answer is required: an unanswered finding is never taken as absent.

export const MALLAMPATI = ["I", "II", "III", "IV"] as const;

export const AIRWAY_QUESTIONS = [
  { id: "teeth", label: "Upper front teeth present" },
  { id: "priorDifficult", label: "History of difficult intubation" },
  { id: "mouth", label: "Mouth opening under 4 cm" },
  { id: "beard", label: "Beard" },
  { id: "bmi", label: "BMI over 26 kg/m²" },
  { id: "edentulous", label: "No teeth (edentulous)" },
  { id: "age", label: "Age over 55" },
  { id: "snoring", label: "History of snoring" },
  { id: "tmd", label: "Thyromental distance under 6 cm" },
  { id: "neck", label: "Neck scarring, radiation, mass or thickness" },
  { id: "movement", label: "Limited neck movement" },
] as const;

export type AirwayAnswers = Partial<
  Record<(typeof AIRWAY_QUESTIONS)[number]["id"] | "mallampati", string>
>;

/** Table 28-7: incidence of difficult intubation by number of risk factors (4 and 5 share a row). */
export const INTUBATION_INCIDENCE = [
  "0%",
  "2%",
  "4%",
  "8%",
  "17%",
  "17%",
] as const;

export const MASK_HIGH = 2;

export interface AirwayAssessment {
  /** Table 28-7 factors present, 0–5. */
  intubationScore: number;
  intubationFactors: string[];
  intubationIncidence: string;
  /** Table 28-8(B) factors present, 0–5. */
  maskScore: number;
  maskFactors: string[];
  maskHigh: boolean;
  /** Findings the chapter links to harder videolaryngoscopy (no score). */
  videoFactors: string[];
}

export function airwayAssessment(a: AirwayAnswers): AirwayAssessment | null {
  const mp = MALLAMPATI.indexOf(a.mallampati as (typeof MALLAMPATI)[number]);
  if (mp < 0) return null;
  for (const q of AIRWAY_QUESTIONS)
    if (a[q.id] !== "Yes" && a[q.id] !== "No") return null;
  const yes = (id: (typeof AIRWAY_QUESTIONS)[number]["id"]) => a[id] === "Yes";

  const intubationFactors: string[] = [];
  if (yes("teeth")) intubationFactors.push("Upper front teeth present");
  if (yes("priorDifficult"))
    intubationFactors.push("History of difficult intubation");
  if (mp >= 1) intubationFactors.push("Mallampati above I");
  if (mp === 3) intubationFactors.push("Mallampati IV");
  if (yes("mouth")) intubationFactors.push("Mouth opening under 4 cm");

  const maskFactors: string[] = [];
  if (yes("beard")) maskFactors.push("Beard");
  if (yes("bmi")) maskFactors.push("BMI over 26 kg/m²");
  if (yes("edentulous")) maskFactors.push("No teeth");
  if (yes("age")) maskFactors.push("Age over 55");
  if (yes("snoring")) maskFactors.push("Snoring");

  const videoFactors: string[] = [];
  if (yes("neck"))
    videoFactors.push("Neck scarring, radiation, mass or thickness");
  if (yes("tmd")) videoFactors.push("Thyromental distance under 6 cm");
  if (yes("movement")) videoFactors.push("Limited neck movement");
  if (yes("mouth")) videoFactors.push("Small mouth opening");

  return {
    intubationScore: intubationFactors.length,
    intubationFactors,
    intubationIncidence: INTUBATION_INCIDENCE[intubationFactors.length],
    maskScore: maskFactors.length,
    maskFactors,
    maskHigh: maskFactors.length >= MASK_HIGH,
    videoFactors,
  };
}
