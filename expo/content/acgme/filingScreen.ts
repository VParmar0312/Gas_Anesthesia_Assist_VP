/**
 * U3.4 (S-058): the filing screen's title and subtitle. The title names the case's procedure ("File: Tonsillectomy");
 * the subtitle is the case label, its day as Today's title writes it (utils/dayTitle.ts, rule 8: no numeric date) and
 * the filing status in words. Pure, so the test can check every line for a YYYY-MM-DD.
 */
import { dayTitle } from "../../utils/dayTitle";

/** S-238: the one line for a held case, wherever its status is written. */
export const CHECK_LIST = "Check your ACGME list first";

/** S-351: the one line for a case on ACGME by the resident's word: Gas has not read it there, so never "Filed". */
export const BY_WORD = "On ACGME, by your word";

type Titled = { caseId: string; date: string; procedure?: string };

/** "File: Tonsillectomy"; a case with no procedure keeps the screen's general title. */
export function fileTitle(c: { procedure?: string }): string {
  const procedure = c.procedure?.trim();
  return procedure ? `File: ${procedure}` : "File to ACGME";
}

/** A case day as the filing screen writes it: "Sun 20 Dec", with the year when it is not this year's. */
export function fileDay(day: string, today: string): string {
  return dayTitle(day, day.slice(0, 4) !== today.slice(0, 4));
}

/** "G-ARAK5 · Sun 20 Dec · Ready to file". `status` is the status in words, as the screen shows it. */
export function fileSubtitle(c: Titled, status: string, today: string): string {
  return `${c.caseId} · ${fileDay(c.date, today)} · ${status}`;
}

/** S-163: the filing screen's line for a case dated after today: "Can be filed from Mon 21 Dec". */
export function fileFromLine(day: string, today: string): string {
  return `Can be filed from ${fileDay(day, today)}`;
}

/**
 * S-186: the same status where the day is already written beside it (the case page's subtitle, "Tue 22 Dec · Can be
 * filed that day"), so the day is not read twice. The filing screen's own line keeps the day (fileFromLine).
 */
export const FILE_THAT_DAY = "Can be filed that day";
