import type { Entry } from "./catalog";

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
