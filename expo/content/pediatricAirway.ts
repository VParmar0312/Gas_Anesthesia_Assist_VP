import type { Entry } from "./catalog";
import type { PediatricV1 } from "../utils/pediatricV1";

// M-03a: pediatric airway sizing. The age bands are Morgan & Mikhail 7e ch 42 Table 42-6 (airway equipment in
// children); the tube formulas, leak pressure and depth checks are from the same chapter's section on tracheal
// intubation. The cheat sheet is built from `pediatricAirwayBands`, and the page below states the formulas. The v1
// pediatric sizing screen keeps its own formulas (D-12; utils/pediatricV1.ts).
export type PediatricAirwayBand = {
  group: string;
  age: string;
  weightKg: string;
  tubeMm: string;
  depthCm: string;
  suctionF: string;
  blade: string;
  mask: string;
  oralAirway: string;
  lma: string;
};

export const pediatricAirwayBands: PediatricAirwayBand[] = [
  {
    group: "Premature",
    age: "0–1 month",
    weightKg: "0.5–3",
    tubeMm: "2.5–3",
    depthCm: "6–9",
    suctionF: "6",
    blade: "00",
    mask: "00",
    oralAirway: "000–00",
    lma: "none listed",
  },
  {
    group: "Neonate",
    age: "0–1 month",
    weightKg: "3–5",
    tubeMm: "3–3.5",
    depthCm: "9–10",
    suctionF: "6",
    blade: "0",
    mask: "0",
    oralAirway: "00",
    lma: "1",
  },
  {
    group: "Infant",
    age: "1–12 months",
    weightKg: "4–10",
    tubeMm: "3.5–4",
    depthCm: "10–12",
    suctionF: "8",
    blade: "1",
    mask: "0",
    oralAirway: "0 (40 mm)",
    lma: "1",
  },
  {
    group: "Toddler",
    age: "1–3 years",
    weightKg: "8–16",
    tubeMm: "4–4.5",
    depthCm: "12–14",
    suctionF: "8",
    blade: "1.5",
    mask: "1",
    oralAirway: "1 (50 mm)",
    lma: "2",
  },
  {
    group: "Small child",
    age: "3–8 years",
    weightKg: "14–30",
    tubeMm: "4.5–5.5",
    depthCm: "14–16",
    suctionF: "10",
    blade: "2",
    mask: "2",
    oralAirway: "2 (70 mm)",
    lma: "2.5",
  },
  {
    group: "Large child",
    age: "8–12 years",
    weightKg: "25–50",
    tubeMm: "5.5–6 cuffed",
    depthCm: "16–18",
    suctionF: "12",
    blade: "3",
    mask: "3",
    oralAirway: "3 (80 mm)",
    lma: "3",
  },
];

/**
 * B24: the table's row for a baby under 1 year, whom the age formulas do not fit (at age 0 they give 12 cm and 4 mm at
 * any weight), chosen by weight; null from 1 year. Where two rows share a weight (4–5 kg), a newborn takes Neonate and an
 * older baby Infant. `outside` says the weight is off the row's own range.
 */
export function infantAirwayBand(ageYears: number, weightKg: number) {
  if (!(ageYears < 1)) return null;
  const [premature, neonate, infant] = pediatricAirwayBands;
  const newborn = ageYears < 1 / 12;
  const band =
    weightKg < 3
      ? premature
      : weightKg < 4 || (newborn && weightKg <= 5)
        ? neonate
        : infant;
  const [lo, hi] = band.weightKg.split("–").map(Number);
  return {
    title: `${band.group}, ${band.weightKg} kg (M&M 7e Table 42-6)`,
    outside: weightKg < lo || weightKg > hi,
    rows: [
      { label: "ETT size", value: `${band.tubeMm} mm ID` },
      { label: "ETT depth at the lips", value: `${band.depthCm} cm` },
      { label: "Laryngoscope blade", value: band.blade },
      { label: "LMA size", value: band.lma },
    ],
  };
}
/** B24: what the app's own numbers are called where the table is shown first and may differ from it. */
export const AGE_FORMULA = "age formula, not for newborns";
export const AGE_RULE = "the app's age rule, not the table";
export const WEIGHT_RULE = "the app's weight rule, not the table";
const appRules: Partial<Record<keyof PediatricV1, string>> = {
  ettUncuffed: AGE_FORMULA,
  ettCuffed: AGE_FORMULA,
  ettDepth: AGE_FORMULA,
  bladeRec: AGE_RULE,
  lmaSize: WEIGHT_RULE,
};
/** B24: a row's label with the rule behind its number, whenever the table (`band`) is shown above it. */
export const airwayRowLabel = (
  label: string,
  key: keyof PediatricV1,
  band: ReturnType<typeof infantAirwayBand>,
) => (band && appRules[key] ? `${label} (${appRules[key]})` : label);
export const OUTSIDE_BAND = "This weight is outside the table's range for the group.";

export const pediatricAirwayEntry: Entry = {
  id: "pediatric-airway",
  kind: "topic",
  title: "Pediatric airway sizes",
  summary:
    "Tube size and depth formulas, the leak test, and airway equipment by age group from premature infant to 12 years.",
  aliases: [
    "pediatric airway",
    "pediatric tube size",
    "pediatric ETT size",
    "uncuffed tube formula",
    "age/4 + 4",
    "pediatric blade size",
    "pediatric LMA size",
    "oral airway size",
    "tube leak test",
    "cuff leak",
  ],
  sources: ["mm7-ch42"],
  quick: [
    {
      title: "Tube size and depth",
      body: [
        "• Uncuffed tube internal diameter (mm) ≈ 4 + age/4; a 4-year-old takes about 5 mm. A rough guide only.",
        "• Premature neonate 2.5–3 mm; full-term neonate 3–3.5 mm.",
        "• Have tubes 0.5 mm smaller and larger ready.",
        "• Depth at the lips (cm) ≈ 12 + age/2; confirm by listening. In an infant the tip sits only 1–2 cm past the glottis.",
      ].join("\n"),
    },
    {
      title: "Cuffed tubes and the leak",
      body: [
        "• Many clinicians no longer use uncuffed tubes of 4 mm or larger; a down-sized cuffed tube suits children at risk of aspiration.",
        "• Right size: the tube passes easily and leaks at 15–25 cm H₂O.",
        "• No leak: tube too big or cuff too full; change or deflate to prevent swelling and stridor after.",
        "• Under 5 years the cricoid is the narrowest point: a tube through the cords can still be too tight below them.",
      ].join("\n"),
    },
    {
      title: "Positioning and devices",
      body: [
        "• The large occiput flexes the head: a roll under the shoulders and a ring under the head.",
        "• Straight blades help with the anterior larynx of neonates, infants and young children.",
        "• Neonates and young infants breathe through the nose; oral airways help, nasal airways can injure small nares or adenoids.",
      ].join("\n"),
    },
  ],
  learn: [
    {
      title: "Equipment by age group",
      body: pediatricAirwayBands
        .map(
          (b) =>
            `• ${b.group} (${b.age}, ${b.weightKg} kg): tube ${b.tubeMm} mm at ${b.depthCm} cm; blade ${b.blade}; LMA ${b.lma}.`,
        )
        .join("\n"),
    },
  ],
  related: ["gas-pediatric", "pediatric", "adult-ett", "airway-plan"],
};
