// J-K32: operating room fire risk at the time out, and the oxygen a blended open source delivers.
// Barash 9e ch 5: Table 5-5 (four yes/no questions, 3 or more is high risk) and Table 5-6 (air:oxygen flow ratio to
// delivered oxygen). Table 5-6 prints whole percents that agree with the arithmetic to within 1 (7 air : 1 O2 shows
// 30%, the arithmetic 30.9%; 15 : 1 shows 26%, the arithmetic 25.9%), so Gas shows the arithmetic to one decimal.

export const FIRE_QUESTIONS = [
  { id: "aboveXiphoid", label: "Procedure above the xiphoid" },
  { id: "alcoholPrep", label: "Alcohol-based skin preparation before incision" },
  {
    id: "openOxidizer",
    label: "Open oxygen or nitrous oxide source (nasal cannula, face mask, uncuffed tube)",
  },
  { id: "ignition", label: "Ignition source (cautery, laser, fiberoptic light)" },
] as const;

export type FireAnswers = Partial<Record<(typeof FIRE_QUESTIONS)[number]["id"], string>>;

export const FIRE_HIGH_RISK = 3;

export function fireRisk(a: FireAnswers): { score: number; high: boolean } | null {
  let score = 0;
  for (const q of FIRE_QUESTIONS) {
    const v = a[q.id];
    if (v !== "Yes" && v !== "No") return null;
    if (v === "Yes") score += 1;
  }
  return { score, high: score >= FIRE_HIGH_RISK };
}

/** Delivered oxygen percent of an air and oxygen mix (air is 21% oxygen). */
export function blendedOxygen(o2Lpm: number, airLpm: number): number {
  const total = o2Lpm + airLpm;
  if (!(total > 0) || o2Lpm < 0 || airLpm < 0) throw Error("Enter a flow above 0 L/min.");
  return ((o2Lpm + 0.21 * airLpm) / total) * 100;
}

/** Prevention steps the chapter lists, the ones for an open source only when one is in use. */
export function firePrevention(a: FireAnswers, high: boolean): string[] {
  const steps: string[] = [];
  if (a.alcoholPrep === "Yes")
    steps.push(
      "Let the alcohol prep dry at least 3 minutes, with no pooled solution, before draping (longer over hair).",
    );
  if (a.openOxidizer === "Yes") {
    steps.push(
      "Give oxygen only if saturation needs it; room air is preferred. Avoid nitrous oxide (treat it as additive to oxygen).",
    );
    steps.push(
      "If oxygen is needed, blend it with air through the machine (common gas outlet or circuit elbow), 30% or less; a wall flowmeter gives 100%.",
    );
    steps.push(
      "If more than 30% is needed above the xiphoid, secure the airway (a cuffed tube or supraglottic airway).",
    );
    steps.push(
      "No tunnel under the drapes between the face and the field; suction near the face helps clear oxygen.",
    );
  }
  if (high)
    steps.push(
      "High risk: moist sponges, saline or water at hand, ignition sources away from drapes, and each team member states their part of the plan at the time out.",
    );
  return steps;
}
