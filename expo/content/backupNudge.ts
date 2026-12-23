/**
 * U6.6 (S-097): how old the last backup is, and the one line on the Log tab about it. Pure: days are the phone's own.
 */
import type { AcgmeCase } from "./acgme/caseModel";
import type { GasCase } from "./caseWorkspace";
import { withoutSamples } from "./sample";
import { localDate } from "./serviceDay";
import { dayTitleIn } from "../utils/dayTitle";

const MONTH = 30;
/**
 * S-548: the storage library marks Gas's folder as left out of the phone's own backups (RCTAsyncStorageExcludeFromBackup,
 * on unless app.json says otherwise), so a file is the only copy.
 */
export const PHONE_BACKUP = "iCloud and computer backups of this phone leave your cases out.";
const dayOf = (iso: string) => localDate(new Date(iso));
const daysTo = (day: string, today: string) => Math.round((Date.parse(today) - Date.parse(day)) / 86_400_000);

/** "Last backup: Fri 11 Dec, 12 days ago". */
export function lastBackupLine(at: string | undefined, today: string): string {
  if (!at) return "No full backup made on this phone yet";
  const day = dayOf(at);
  const n = daysTo(day, today);
  const ago = n <= 0 ? "today" : n === 1 ? "yesterday" : `${n} days ago`;
  return `Last backup: ${dayTitleIn(day, today)}, ${ago}`;
}

/**
 * The line, or null: there are cases newer than the last backup, that backup is a month old (never backed up: the
 * oldest case is), and "Not now" was not tapped this month. A case is as new as the moment it was logged; one with no
 * page has only its date.
 */
export function backupNudge(
  log: readonly AcgmeCase[],
  pages: readonly GasCase[],
  { lastBackupAt: last, backupNudgeHiddenAt: hidden }: { lastBackupAt?: string; backupNudgeHiddenAt?: string },
  today: string,
): string | null {
  if (hidden && daysTo(dayOf(hidden), today) < MONTH) return null;
  const loggedAt = new Map(pages.map((p) => [p.draft.caseId, p.loggedAt]));
  const newer = withoutSamples(log).filter((c) => {
    const at = loggedAt.get(c.caseId);
    return !last || (at ? Date.parse(at) > Date.parse(last) : c.date > dayOf(last));
  });
  if (!newer.length) return null;
  const since = last
    ? dayOf(last)
    : newer.map((c) => (loggedAt.get(c.caseId) ? dayOf(loggedAt.get(c.caseId)!) : c.date)).reduce((a, b) => (a < b ? a : b));
  if (daysTo(since, today) < MONTH) return null;
  const cases = `${newer.length} case${newer.length === 1 ? "" : "s"}`;
  return last ? `${cases} since your last backup.` : `${cases} and no full backup made on this phone yet.`;
}
