import type { FilingState } from "../../content/acgme/filingStatus";
import { displayStatus } from "../../content/caseNow";
import type { GasCase } from "../../content/caseWorkspace";
import { isSample } from "../../content/sample";
import { notYetFileable } from "../../content/acgme/batch";
import { fileFromLine } from "../../content/acgme/filingScreen";
import { localDate } from "../../content/serviceDay";
import { removedFromLog } from "../../content/logFlow";

export const CASE_STATUS: Record<string, string> = {
  planned: "Planned",
  prepared: "Prepared",
  done: "Done · fields owed",
  ready: "Ready to file",
  filed: "Filed",
  submitted: "Check your ACGME list",
  changed: "Changed since filing",
};

/** S-175 fix (states): the status word of a case whose log row was deleted (statusWord). */
export const REMOVED_FROM_LOG = "Removed from log";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/** "Sat 19 Dec" from a Date, in the device's time zone. Fixed English names, so it never depends on the locale. */
function dayOf(d: Date): string {
  return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

/**
 * U2.7: "2026-12-19" → "Sat 19 Dec". Read at local noon, so no time zone moves it to the day before or after. Text
 * that is not a YYYY-MM-DD date comes back as it was.
 */
export function friendlyDay(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12);
  if (d.getMonth() !== Number(m[2]) - 1) return iso;
  return dayOf(d);
}

/** U2.7: a stored instant (UTC ISO) as local day and 24-hour time, "Sat 19 Dec 14:05". */
export function friendlyTime(at: string): string {
  const d = new Date(at);
  if (Number.isNaN(d.getTime())) return at;
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${dayOf(d)} ${hh}:${mm}`;
}

/**
 * U2.7: the one status word for a case, wherever a case is listed or titled. A case reads "Prepared" only once
 * something on its list is ticked; until then it says "Planned" (display only; deriveStatus is unchanged). A logged
 * welcome sample says "Logged" (U3.7; review fix, copy: the row under its title already says it is a sample).
 * S-163: a logged, complete case dated after `today` (the phone's clock unless given) is not in Ready to file yet; it
 * says when it can be filed, in the filing screen's words ("Can be filed from Mon 21 Dec").
 * S-175 fix (states): a case whose log row was deleted from the Log tab was done and logged, so it never reads
 * "Planned" or "Prepared"; it says it was removed from the log until it is logged again or restored.
 */
export function statusWord(
  c: GasCase,
  status?: FilingState["status"],
  today: string = localDate(),
): string {
  // U3.7 (S-083): a logged welcome sample is never "Ready to file".
  if (c.loggedAt && isSample(c.draft)) return "Logged";
  if (removedFromLog(c)) return REMOVED_FROM_LOG;
  const shown = displayStatus(c, status);
  if (shown === "ready" && notYetFileable(c.draft, today))
    return fileFromLine(c.draft.date, today);
  return shown === "prepared" && !c.checklist.some((i) => i.done)
    ? CASE_STATUS.planned
    : CASE_STATUS[shown];
}

/** The statuses of a case that is on ACGME: the case page draws them once, in its status row (FinishCase FiledStatus). */
export const ON_ACGME: readonly string[] = ["filed", "submitted", "changed"];

/**
 * "Sat 19 Dec · Planned · Dr A" under the case title; the word comes from statusWord. S-168: a case on ACGME (filed,
 * submitted, changed since filing) leaves the word out, "Sun 20 Dec · Attending B", because the status row under the
 * header already says it.
 */
export function caseSubtitle(
  c: GasCase,
  status?: FilingState["status"],
  acgme = true,
): string {
  const attending = c.draft.attending.trim();
  const word = ON_ACGME.includes(displayStatus(c, status))
    ? ""
    : ` · ${!acgme && c.loggedAt ? "Logged" : statusWord(c, status)}`;
  return `${friendlyDay(c.draft.date)}${word}${attending ? ` · ${attending}` : ""}`;
}
