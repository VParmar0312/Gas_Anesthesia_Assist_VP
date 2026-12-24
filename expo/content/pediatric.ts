import { numberInput } from "../utils/calculations";
/** S-484: the numbers saved on one case's page. `link`: the age and weight the case itself gave then ("48 17", "48 ?"), or "". */
export interface SavedForCase {
  ageMonths: number;
  weightKg: number;
  savedAt: string;
  link: string;
}
export interface PediatricSession {
  startedAt: string;
  savedAt: string | null;
  ageMonths: number | null;
  weightKg: number | null;
  checked: string[];
  /** The case whose page saved it (Gas's own id), so its ticks never show on another case with the same numbers. */
  caseId?: string;
  /** S-484: the last save of each case's page, by the case's id. A new session keeps them. */
  cases?: Record<string, SavedForCase>;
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
const isTime = (t: unknown) => typeof t === "string" && Number.isFinite(Date.parse(t));
const isAge = (n: unknown) => Number.isInteger(n) && (n as number) >= 0 && (n as number) <= 216;
const isWeight = (n: unknown) => Number.isFinite(n) && (n as number) >= 0.1 && (n as number) <= 200;
const isSavedForCase = (x: SavedForCase) =>
  !!x && isAge(x.ageMonths) && isWeight(x.weightKg) && isTime(x.savedAt) && typeof x.link === "string";
export function isPediatricSession(value: unknown): value is PediatricSession {
  const s = value as PediatricSession;
  return (
    !!s &&
    isTime(s.startedAt) &&
    (s.savedAt === null || isTime(s.savedAt)) &&
    (s.ageMonths === null || isAge(s.ageMonths)) &&
    (s.weightKg === null || isWeight(s.weightKg)) &&
    ((s.ageMonths === null && s.weightKg === null && s.savedAt === null) ||
      (s.ageMonths !== null && s.weightKg !== null && s.savedAt !== null)) &&
    Array.isArray(s.checked) &&
    (s.caseId === undefined || typeof s.caseId === "string") &&
    (s.cases === undefined ||
      (!!s.cases && typeof s.cases === "object" && Object.values(s.cases).every(isSavedForCase))) &&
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
/**
 * S-484: what one case's page shows. The numbers saved there come back in place of the case's own, unless the case itself
 * gives other numbers than it did then: those are newer. `kept`: what was saved, shown or not.
 */
export function childOfCase(
  session: PediatricSession,
  caseId: string | undefined,
  own: { age?: string; weight?: string },
): { age?: string; weight?: string; link: string; kept?: SavedForCase; saved?: SavedForCase } {
  const kept = caseId ? session.cases?.[caseId] : undefined;
  const link = own.age || own.weight ? `${own.age ?? "?"} ${own.weight ?? "?"}` : "";
  const saved = kept && (!link || !kept.link || kept.link === link) ? kept : undefined;
  return {
    age: saved ? String(saved.ageMonths) : own.age,
    weight: saved ? String(saved.weightKg) : own.weight,
    link,
    kept,
    saved,
  };
}
const measures = (age?: string, weight?: string) =>
  [age && `age ${age} month${age === "1" ? "" : "s"}`, weight && `weight ${weight} kg`].filter(Boolean).join(", ");
/** S-484: where a case's page has its numbers from, and what was saved for the case. Empty: the case gave none. */
export function childWords(
  { kept, saved }: Pick<ReturnType<typeof childOfCase>, "kept" | "saved">,
  own: { age?: string; weight?: string },
  when: (at: number) => string,
): string {
  const was = kept ? when(Date.parse(kept.savedAt)) : "";
  if (saved) {
    const other = measures(
      Number(own.age) === saved.ageMonths ? undefined : own.age,
      Number(own.weight) === saved.weightKg ? undefined : own.weight,
    );
    return `Saved for this case, ${was}: ${measures(String(saved.ageMonths), String(saved.weightKg))}.${other ? ` The case itself says ${other}.` : ""} Check them against the chart.`;
  }
  const from = measures(own.age, own.weight);
  if (!from) return "";
  return `From the case: ${from}. Check them against the chart; they are kept only when you save.${kept ? ` Saved here before the case changed, ${was}: ${measures(String(kept.ageMonths), String(kept.weightKg))}.` : ""}`;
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
