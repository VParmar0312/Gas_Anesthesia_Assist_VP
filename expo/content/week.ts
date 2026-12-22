/**
 * S-268, S-304: the one definition of "this week", used by Today, Weekly review and the Log tab's counts. A week runs
 * Monday to Sunday (local dates as YYYY-MM-DD). A logged case counts by its case date, so one logged for later this
 * week counts; a filed case counts by the day Gas found it on the ACGME list, whatever its case date.
 */
import type { AcgmeCase } from "./acgme/caseModel";
import type { FilingState } from "./acgme/filingStatus";
import { addDays, localDate } from "./serviceDay";

export type Week = { start: string; end: string };

export function mondayOf(today: string): string {
  const d = new Date(`${today}T12:00:00Z`);
  return addDays(today, -((d.getUTCDay() + 6) % 7));
}

export function weekOf(today: string): Week {
  const start = mondayOf(today);
  return { start, end: addDays(start, 6) };
}

export const loggedInWeek = (log: readonly AcgmeCase[], { start, end }: Week): number =>
  log.filter((c) => c.date >= start && c.date <= end).length;

/** Filed, or filed and edited in Gas since, by the phone's calendar day of the read that found the case. */
export const filedInWeek = (filing: Record<string, FilingState>, { start, end }: Week): number =>
  Object.values(filing).filter((s) => {
    if (s.status !== "filed" && s.status !== "changed") return false;
    const at = new Date(s.filedAt);
    if (Number.isNaN(at.getTime())) return false;
    const day = localDate(at);
    return day >= start && day <= end;
  }).length;
