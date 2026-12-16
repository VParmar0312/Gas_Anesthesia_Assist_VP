/**
 * B-18: onboarding is two short, skippable cards on Today. The first, "How will you use Gas?" (W-13), sets what comes
 * first. The second, "About your training", asks the role, when the residency started and its length (for pace on
 * the Log tab and the weekly review), and offers the rotation screen. Nothing is required; Preferences and the Log tab
 * change every answer later (ops/design/CASE-WORKSPACE.md §2).
 */
import type { Preferences } from "../services/data";
import type { Depth } from "./caseSections";
import { expectedYear } from "./acgme/graduation";

/**
 * Z-02e: one first-run card at a time. On a clean phone the welcome sample comes first (S-010); "How will you use
 * Gas?" waits until it is tried or put away, so the question's choices are not stacked under the sample card and cut
 * by the tab bar at 375×667.
 */
export function showUseQuestion(
  p: Pick<Preferences, "use">,
  welcomeShowing: boolean,
): boolean {
  return p.use === undefined && !welcomeShowing;
}

/** The second card shows once, after the first question, until it is answered or skipped. */
export function showTrainingQuestion(
  p: Pick<Preferences, "use" | "trainingAsked" | "residencyStart">,
): boolean {
  return p.use !== undefined && !p.trainingAsked && !p.residencyStart;
}

/** A real calendar date in YYYY-MM-DD, not in the future and not before 1990 (a typo guard, not a policy). */
export function validResidencyStart(text: string, today = new Date()): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text.trim());
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d));
  if (
    date.getUTCFullYear() !== y ||
    date.getUTCMonth() !== mo - 1 ||
    date.getUTCDate() !== d
  )
    return false;
  const end = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return y >= 1990 && date.getTime() <= end;
}

/** What a saved residency form writes to the preferences. */
export function residencyAnswer(
  start: string,
  length: string,
): Pick<Preferences, "residencyStart" | "residencyYears"> {
  return {
    residencyStart: start.trim(),
    residencyYears: length.startsWith("4") ? "4" : "3",
  };
}

/**
 * B-18a (IA §6, CASE-WORKSPACE §2 Learner): what the Log tab shows for a role. A student has no ACGME account, so the
 * Log tab is a personal log: no ACGME filing buttons, no minimums, pace or forecast. The role changes in Preferences.
 */
/**
 * S-007 (04 §6.4, 01 R9: one screen title, no tagline under it): the resident's Log tab has no subtitle. A student's
 * keeps one line, because it says something the title does not: the log is for their own learning, not ACGME.
 */
export function logView(role: Preferences["role"]): {
  title: string;
  subtitle?: string;
  acgme: boolean;
} {
  return role === "student"
    ? {
        title: "Your case log",
        subtitle:
          "Cases you took part in, on this phone, for your own learning",
        acgme: false,
      }
    : {
        title: "Resident case log",
        acgme: true,
      };
}

/** The training card's role answer, as the card and Preferences show it. */
export const roleLabel = (role: string): string =>
  role === "resident"
    ? "A resident"
    : role === "student"
      ? "A student"
      : "An attending";

/**
 * S-010 (03 §3 and 05 §4.4: Full for CA-1 and students, Focused for CA-2, Minimal for CA-3 and attendings): the case
 * checklist depth that follows a training answer. A resident's CA year comes from the residency start and the date;
 * in a four-year programme the first year is the intern year, so it counts with CA-1. No start date, no depth.
 */
export function trainingDepth(
  p: Pick<Preferences, "role" | "residencyStart" | "residencyYears">,
  today: string,
): Depth | undefined {
  if (p.role === "student") return "full";
  if (p.role === "attending") return "minimal";
  if (!p.residencyStart || !validResidencyStart(p.residencyStart))
    return undefined;
  const years = p.residencyYears === "4" ? 4 : 3;
  const year = expectedYear({ start: p.residencyStart, years }, today);
  const ca = years === 4 ? year - 1 : year;
  return ca <= 1 ? "full" : ca === 2 ? "focused" : "minimal";
}

/** The preferences after a training answer: the depth follows it unless the resident chose a depth by hand. */
export function withTrainingDepth<P extends Preferences>(
  p: P,
  today: string,
): P {
  if (p.caseDepth !== undefined && p.caseDepthFrom !== "training") return p;
  const depth = trainingDepth(p, today);
  return depth ? { ...p, caseDepth: depth, caseDepthFrom: "training" } : p;
}
