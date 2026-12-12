import type { Entry } from "./catalog";

// M-03a: adult airway equipment. Laryngeal mask sizes and cuff volumes are Morgan & Mikhail 7e ch 19 Table 19-3;
// tube sizes and cut length are Table 19-5; oral airway sizes, the nasal airway length and the routine equipment list
// are from the same chapter's text. Depth at the teeth (21 cm women, 23 cm men) is the Barash 9e ch 28 value the
// adult-ett tool already shows. The cheat sheet is built from `adultAirwayItems`, never retyped.
export type AdultAirwayItem = {
  device: string;
  size: string;
  detail: string;
  source: "mm7-ch19" | "barash9-ch28";
};

export const laryngealMaskSizes = [
  { size: "1", patient: "Infant", weightKg: "< 6.5", cuffMl: "2–4" },
  { size: "2", patient: "Child", weightKg: "6.5–20", cuffMl: "up to 10" },
  { size: "2½", patient: "Child", weightKg: "20–30", cuffMl: "up to 15" },
  { size: "3", patient: "Small adult", weightKg: "> 30", cuffMl: "up to 20" },
  { size: "4", patient: "Normal adult", weightKg: "< 70", cuffMl: "up to 30" },
  { size: "5", patient: "Larger adult", weightKg: "> 70", cuffMl: "up to 30" },
];

const adultMasks = laryngealMaskSizes.filter((m) => /adult/i.test(m.patient));

export const adultAirwayItems: AdultAirwayItem[] = [
  {
    device: "Tracheal tube, women",
    size: "7.0–7.5 mm ID",
    detail: "Cut length 24 cm",
    source: "mm7-ch19",
  },
  {
    device: "Tracheal tube, men",
    size: "7.5–9.0 mm ID",
    detail: "Cut length 24 cm",
    source: "mm7-ch19",
  },
  {
    device: "Tube depth",
    size: "About 21 cm (women), 23 cm (men) at the teeth",
    detail: "Cuff at least 2 cm past the vocal cords",
    source: "barash9-ch28",
  },
  ...adultMasks.map((m): AdultAirwayItem => ({
    device: `Laryngeal mask, ${m.patient.toLowerCase()}`,
    size: `Size ${m.size}`,
    detail: `${m.weightKg} kg; cuff ${m.cuffMl} mL`,
    source: "mm7-ch19",
  })),
  {
    device: "Oral airway",
    size: "Guedel 3 (80 mm), 4 (90 mm), 5 (100 mm)",
    detail: "Small, medium and large adult",
    source: "mm7-ch19",
  },
  {
    device: "Nasal airway",
    size: "Nares to the ear meatus",
    detail: "About 2–4 cm longer than the oral airway",
    source: "mm7-ch19",
  },
];

export const adultAirwayEntry: Entry = {
  id: "adult-airway",
  kind: "topic",
  title: "Adult airway equipment",
  summary:
    "Routine airway equipment, tube size and depth, laryngeal mask size and cuff volume, and oral and nasal airway sizes for adults.",
  aliases: [
    "adult airway equipment",
    "adult LMA size",
    "laryngeal mask size",
    "LMA cuff volume",
    "Guedel size",
    "oral airway size adult",
    "nasal airway length",
    "airway cart",
  ],
  sources: ["mm7-ch19", "barash9-ch28"],
  quick: [
    {
      title: "Have ready for every airway",
      body: [
        "• Oxygen source, bag and mask, and suction.",
        "• Direct and video laryngoscopes; tubes of several sizes with stylets and bougies.",
        "• Oral, nasal and supraglottic airways.",
        "• Pulse oximetry and CO₂ detection, preferably a waveform; stethoscope, tape, blood pressure and ECG monitors, and IV access.",
        "• A flexible bronchoscope immediately available when a difficult intubation is expected.",
      ].join("\n"),
    },
    {
      title: "Tube and depth",
      body: [
        "• Women 7.0–7.5 mm ID, men 7.5–9.0 mm ID; cut length 24 cm (M&M 7e Table 19-5).",
        "• Depth about 21 cm (women) or 23 cm (men) at the teeth, cuff at least 2 cm past the cords (Barash 9e).",
        "• Confirm by capnography and listening; the adult tube tool gives both books' ranges.",
      ].join("\n"),
    },
    {
      title: "Laryngeal mask",
      body: [
        ...adultMasks.map(
          (m) =>
            `• Size ${m.size}: ${m.patient.toLowerCase()}, ${m.weightKg} kg; cuff ${m.cuffMl} mL.`,
        ),
        "• Check the cuff for leaks before insertion; lubricate only its back.",
        "• Relative contraindications: pharyngeal disease or obstruction, aspiration risk, or stiff lungs needing peak pressures over 30 cm H₂O.",
      ].join("\n"),
    },
  ],
  learn: [
    {
      title: "Oral and nasal airways",
      body: [
        "• Adult oral airways: small 80 mm (Guedel 3), medium 90 mm (Guedel 4), large 100 mm (Guedel 5).",
        "• Nasal airway length: about the distance from the nares to the ear meatus, 2–4 cm longer than the oral airway.",
        "• Use a nasal airway with caution, if at all, in anticoagulated or thrombocytopenic patients: it can cause epistaxis.",
        "• Either airway can provoke coughing or laryngospasm if laryngeal reflexes are intact.",
      ].join("\n"),
    },
  ],
  related: ["adult-ett", "pediatric-airway", "airway-plan"],
};
