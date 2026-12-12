// J-K26: PACU discharge scores. Miller's Basics 8e ch 39, Table 39.1 (modified Aldrete score, adapted from Aldrete,
// J Clin Anesth 1995) and Table 39.2 (Postanesthesia Discharge Scoring System, PADS, modified from Marshall and Chung,
// Anesth Analg 1999); Barash 9e ch 54, Table 54-2 prints both. Each item scores 0, 1 or 2 (PADS pain 1 or 2); both
// books give 9 or more of 10 as the discharge threshold, and both say a score supports, not replaces, the
// anesthesiologist's judgment. Aldrete circulation: Miller's Basics uses percent of the preanesthetic blood pressure
// (within 20%, 20–49%, 50% or more), as Aldrete published it; Barash prints the same bands in mm Hg (±20, ±20–50,
// ±50). Gas uses the percent bands and names the difference in the formula text.

export type ScoreItem = {
  id: string;
  label: string;
  options: readonly { text: string; points: 0 | 1 | 2 }[];
};

export const ALDRETE_ITEMS: readonly ScoreItem[] = [
  {
    id: "activity",
    label: "Activity",
    options: [
      { text: "Moves four extremities on command", points: 2 },
      { text: "Moves two extremities on command", points: 1 },
      { text: "Moves no extremities on command", points: 0 },
    ],
  },
  {
    id: "respiration",
    label: "Respiration",
    options: [
      { text: "Breathes deeply and coughs freely", points: 2 },
      { text: "Dyspnea or shallow breathing", points: 1 },
      { text: "Apnea", points: 0 },
    ],
  },
  {
    id: "circulation",
    label: "Circulation (blood pressure against the preanesthetic level)",
    options: [
      { text: "Within 20%", points: 2 },
      { text: "20–49% away", points: 1 },
      { text: "50% or more away", points: 0 },
    ],
  },
  {
    id: "consciousness",
    label: "Consciousness",
    options: [
      { text: "Fully awake", points: 2 },
      { text: "Arousable on calling", points: 1 },
      { text: "Not responding", points: 0 },
    ],
  },
  {
    id: "oxygen",
    label: "Oxygen saturation",
    options: [
      { text: "Over 92% on room air", points: 2 },
      { text: "Needs oxygen to stay over 90%", points: 1 },
      { text: "Under 90% even with oxygen", points: 0 },
    ],
  },
];

export const PADS_ITEMS: readonly ScoreItem[] = [
  {
    id: "vitals",
    label:
      "Vital signs (blood pressure and pulse against the preoperative baseline)",
    options: [
      { text: "Within 20%", points: 2 },
      { text: "20–40% away", points: 1 },
      { text: "More than 40% away", points: 0 },
    ],
  },
  {
    id: "walking",
    label: "Activity",
    options: [
      {
        text: "Steady gait without dizziness, or at the preoperative level",
        points: 2,
      },
      { text: "Needs help", points: 1 },
      { text: "Cannot walk", points: 0 },
    ],
  },
  {
    id: "nausea",
    label: "Nausea and vomiting",
    options: [
      { text: "Minimal, or treated by mouth", points: 2 },
      { text: "Moderate, or needed parenteral treatment", points: 1 },
      { text: "Severe, continuing despite treatment", points: 0 },
    ],
  },
  {
    id: "pain",
    label: "Pain controlled with oral analgesics and acceptable to the patient",
    options: [
      { text: "Yes", points: 2 },
      { text: "No", points: 1 },
    ],
  },
  {
    id: "bleeding",
    label: "Surgical bleeding",
    options: [
      { text: "Minimal, no dressing change", points: 2 },
      { text: "Moderate, up to two dressing changes", points: 1 },
      { text: "Severe, more than two dressing changes", points: 0 },
    ],
  },
];

export const DISCHARGE_SCORE = 9;

export type ScoreResult = { score: number; low: string[] };

/** Sum of the chosen options; null until every item is answered. `low` names the items scoring under 2. */
export function scoreItems(
  items: readonly ScoreItem[],
  answers: Record<string, string | undefined>,
): ScoreResult | null {
  let score = 0;
  const low: string[] = [];
  for (const item of items) {
    const chosen = item.options.find((o) => o.text === answers[item.id]);
    if (!chosen) return null;
    score += chosen.points;
    if (chosen.points < 2) low.push(item.label.replace(/ \(.*\)$/, ""));
  }
  return { score, low };
}
