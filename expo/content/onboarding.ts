/**
 * B-18: onboarding is two short, skippable cards on Today. The first, "How will you use Gas?" (W-13), sets what comes
 * first. The second, "About your training", asks the role, when the residency started and its length (for pace on
 * the Log tab and the weekly review), and offers the rotation screen. Nothing is required; Preferences and the Log tab
 * change every answer later (ops/design/CASE-WORKSPACE.md §2).
 */
import type { Preferences } from "../services/data";

/** The second card shows once, after the first question, until it is answered or skipped. */
export function showTrainingQuestion(p: Pick<Preferences, "use" | "trainingAsked" | "residencyStart">): boolean {
  return p.use !== undefined && !p.trainingAsked && !p.residencyStart;
}

/** A real calendar date in YYYY-MM-DD, not in the future and not before 1990 (a typo guard, not a policy). */
export function validResidencyStart(text: string, today = new Date()): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text.trim());
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d) return false;
  const end = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return y >= 1990 && date.getTime() <= end;
}

/** What a saved residency form writes to the preferences. */
export function residencyAnswer(start: string, length: string): Pick<Preferences, "residencyStart" | "residencyYears"> {
  return { residencyStart: start.trim(), residencyYears: length.startsWith("4") ? "4" : "3" };
}
