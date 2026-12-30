/**
 * B-18: onboarding is two short, skippable cards on Today. The first, "How will you use Gas?" (W-13), sets what comes
 * first. The second, "About your training", asks the role, when the residency started and its length (for pace on
 * the Log tab and the weekly review), and offers the rotation screen. Nothing is required; Preferences and the Log tab
 * change every answer later (ops/design/CASE-WORKSPACE.md §2).
 */
import type { Preferences } from "../services/data";
import type { Depth } from "./caseSections";
import { expectedYear } from "./acgme/graduation";
import { academicYear } from "./acgme/pace";
import type { AcgmeCase } from "./acgme/caseModel";
import { isSample } from "./sample";
import { typedProblem } from "./typedFields";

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
 * U3.7 fix pass 2 (density): the first-run sheet's role chip, one word ("Resident"), as Preferences' Home workspace
 * chips read, so the three roles fit one row at 375 pt and the sheet's Year chips stay above its Done bar.
 */
export const roleChip = (role: string): string =>
  roleLabel(role).replace(/^An? /, "").replace(/^./, (c) => c.toUpperCase());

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

/**
 * U3.7 (S-083): the first-run sheet ("About your training") opens on Today after the welcome sample was logged and its
 * count line shown, and only until Done or Skip (the same trainingAsked flag the Today card uses, so the
 * card does not ask again). Without a logged sample (Not now on the welcome card) the Today cards ask as before.
 */
export function showFirstRunSheet(
  p: Pick<Preferences, "trainingAsked">,
  log: readonly Pick<AcgmeCase, "sample">[],
): boolean {
  // A CA-year chip sets the residency start while the sheet is open, so only Done or Skip closes it.
  return !p.trainingAsked && log.some(isSample);
}

export const CA_YEARS = ["CA-1", "CA-2", "CA-3"] as const;

/**
 * U3.7 (S-083): the residency start a CA-year chip writes: 1 July of the academic year that holds `today`, less one year
 * for each CA year before this one, and one more in a four-year programme (its first year is the intern year, counted
 * before CA-1, as trainingDepth counts it). The Log tab's residency form changes it to the exact date.
 */
export function caYearStart(ca: 1 | 2 | 3, years: 3 | 4, today: string): string {
  const start = Number(academicYear(today).start.slice(0, 4));
  return `${start - (ca - 1) - (years === 4 ? 1 : 0)}-07-01`;
}
/** T-C3.6c: the chip a stored start came from, chosen when the sheet opens again; none for another day. */
export const caYearOf = (start: string | undefined, years: 3 | 4, today: string): string =>
  CA_YEARS.find((_, i) => caYearStart((i + 1) as 1 | 2 | 3, years, today) === start) ?? "";

/**
 * U3.7 (S-083, review fix): a main site or usual attending typed in the first-run sheet or in Preferences, kept under
 * the log sheet's rules for typed names (content/typedFields.ts typedProblem, S-025, D-07): trimmed, at most 80
 * characters (the preferences store's limit), and refused, with the reason, when it looks like patient information.
 * An empty answer clears the preference.
 */
export function homeName(raw: string): { value?: string; problem?: string } {
  const problem = typedProblem(raw);
  return problem ? { problem } : { value: raw.trim().slice(0, 80) || undefined };
}

export type HomeKey = "homeSite" | "homeAttending";

/**
 * S-181 (review fix): a field typed in since its last save, with what was stored when the typing began and the store's
 * recovery count then (services/store.ts `recoveries`: a reset, a restore or the C-08 erase adds one).
 */
export type HomeTyped = Partial<Record<HomeKey, { from: string; recoveries: number }>>;

/** S-181: the first keystroke since the last save marks the field; later ones keep that first mark. */
export function markTyped(
  typed: HomeTyped,
  key: HomeKey,
  stored: Partial<Record<HomeKey, string>>,
  recoveries: number,
): HomeTyped {
  return typed[key] ? typed : { ...typed, [key]: { from: stored[key] ?? "", recoveries } };
}

/**
 * S-181: the main site and usual attending typed in Preferences but not yet saved, saved when Gas locks or leaves the
 * front (features/useSaveBeforeLock.ts), since the lock unmounts the focused field without its onBlur. A key is
 * returned only when the user typed in that field since its last save, the store has not been reset, restored or erased
 * since (same recovery count), the stored value is still the one the typing began from, and the draft, trimmed,
 * differs from it (none stored reads as empty): an edit, a cleared field or a name homeName will refuse, so the refusal
 * still shows. A field not typed in gives nothing, so a stale draft never writes over a reset, a restore or an erase.
 */
export function homeDraftsToSave(
  drafts: Record<HomeKey, string>,
  stored: Partial<Record<HomeKey, string>>,
  typed: HomeTyped,
  recoveries: number,
): HomeKey[] {
  return (["homeSite", "homeAttending"] as const).filter((k) => {
    const mark = typed[k];
    const now = stored[k] ?? "";
    return !!mark && mark.recoveries === recoveries && mark.from === now && drafts[k].trim() !== now;
  });
}
