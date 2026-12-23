import { numberInput } from "../utils/calculations";
export interface PediatricSession {
  startedAt: string;
  savedAt: string | null;
  ageMonths: number | null;
  weightKg: number | null;
  checked: string[];
  /** The case whose page saved it (Gas's own id), so its ticks never show on another case with the same numbers. */
  caseId?: string;
}
export const pediatricChecks = [
  "Confirm completed-month age, gestational history where relevant, and measured weight",
  "Verify primary airway device, adjacent sizes and rescue equipment",
  "Confirm circuit, ventilation, monitoring, suction and warming resources",
  "Independently verify each prescription, concentration and administration route",
  "Discuss fluids, fasting and glucose monitoring with the pediatric team",
  "Agree on emergence, apnea monitoring and postoperative destination",
];
export const newPediatricSession = (): PediatricSession => ({
  startedAt: new Date().toISOString(),
  savedAt: null,
  ageMonths: null,
  weightKg: null,
  checked: [],
});
export function isPediatricSession(value: unknown): value is PediatricSession {
  const s = value as PediatricSession;
  return (
    !!s &&
    typeof s.startedAt === "string" &&
    Number.isFinite(Date.parse(s.startedAt)) &&
    (s.savedAt === null ||
      (typeof s.savedAt === "string" &&
        Number.isFinite(Date.parse(s.savedAt)))) &&
    (s.ageMonths === null ||
      (Number.isInteger(s.ageMonths) &&
        s.ageMonths >= 0 &&
        s.ageMonths <= 216)) &&
    (s.weightKg === null ||
      (Number.isFinite(s.weightKg) &&
        s.weightKg >= 0.1 &&
        s.weightKg <= 200)) &&
    ((s.ageMonths === null && s.weightKg === null && s.savedAt === null) ||
      (s.ageMonths !== null && s.weightKg !== null && s.savedAt !== null)) &&
    Array.isArray(s.checked) &&
    (s.caseId === undefined || typeof s.caseId === "string") &&
    s.checked.every((id) => pediatricChecks.includes(id)) &&
    new Set(s.checked).size === s.checked.length
  );
}
export function parsePediatricContext(age: string, weight: string) {
  const ageMonths = numberInput(age, "Age in completed months", 0, 216, true);
  if (!Number.isInteger(ageMonths))
    throw Error("Enter age in whole completed months; zero is valid.");
  return {
    ageMonths,
    weightKg: numberInput(weight, "Measured weight (kg)", 0.1, 200),
  };
}
export function ageContext(months: number | null) {
  if (months === null) return "Age not entered";
  if (months === 0)
    return "Zero completed months — verify neonatal and gestational context";
  if (months < 12) return "Infant preparation context";
  if (months < 144) return "Child preparation context";
  return "Adolescent preparation context";
}
export const pediatricModules = [
  {
    title: "Airway equipment",
    text: "The sizes panel gives cuffed and uncuffed tube size, tube depth, blade and LMA for the age and weight entered. Check them against the device in hand and have the next size up and down ready.",
    tone: "slate" as const,
    icon: "airway" as const,
  },
  {
    title: "Circuit & monitoring",
    text: "The sizes panel names the breathing circuit for the weight entered; normal vital signs by age are on the pediatric sizing screen. Confirm ventilation settings and warming before induction.",
    tone: "slate" as const,
    icon: "activity" as const,
  },
  {
    title: "Fluids & glucose",
    text: "The sizes panel gives the hourly maintenance rate by the 4–2–1 rule. Plan fasting deficit, glucose checks and any neonatal fluid with the pediatric team.",
    tone: "slate" as const,
    icon: "drop" as const,
  },
  {
    title: "Medication preparation",
    text: "The sizes panel shows each drug dose with its formula for the weight entered. Check the concentration, route and syringe before drawing up.",
    tone: "slate" as const,
    icon: "pill" as const,
  },
];
