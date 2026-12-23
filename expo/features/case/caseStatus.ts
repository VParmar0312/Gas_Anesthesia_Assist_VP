import { type FilingState, isSent } from "../../content/acgme/filingStatus";
import { displayStatus } from "../../content/caseNow";
import type { GasCase } from "../../content/caseWorkspace";
import { isSample } from "../../content/sample";
import { notYetFileable } from "../../content/acgme/batch";
import { BY_WORD, CHECK_LIST, FILE_THAT_DAY, fileFromLine } from "../../content/acgme/filingScreen";
import { localDate } from "../../content/serviceDay";
import { isNotMine, removedFromLog } from "../../content/logFlow";

export const CASE_STATUS: Record<string, string> = {
  planned: "Planned",
  prepared: "Prepared",
  done: "Done · fields owed",
  ready: "Ready to file",
  held: CHECK_LIST,
  byWord: BY_WORD,
  filed: "Filed",
  submitted: "Check your ACGME list",
  changed: "Changed since filing",
};

/** S-175 fix (states): the status word of a case whose log row was deleted (statusWord). */
export const REMOVED_FROM_LOG = "Removed from log";
/** S-244 */
export const NOT_MY_CASE = "Not my case";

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
  if (isNotMine(c)) return NOT_MY_CASE;
  const shown = displayStatus(c, status);
  if ((shown === "ready" || shown === "held") && notYetFileable(c.draft, today))
    return fileFromLine(c.draft.date, today);
  return shown === "prepared" && !c.checklist.some((i) => i.done)
    ? CASE_STATUS.planned
    : CASE_STATUS[shown];
}

/**
 * "Sat 19 Dec · Planned · Dr A" under the case title; the word comes from statusWord. S-168: a case on ACGME (filed,
 * submitted, changed since filing) leaves the word out, "Sun 20 Dec · Attending B", because the status row under the
 * header already says it.
 * S-186: the subtitle starts with the case's day, so a case that waits for its day says "Can be filed that day", not
 * the filing screen's "Can be filed from Tue 22 Dec" (the day twice).
 * S-187: `filingKnown` is false while the filings store loads or cannot be read; a logged case then says "Logged", never
 * a filing word ("Ready to file", "Can be filed …"), because it may already be on ACGME.
 */
export function caseSubtitle(
  c: GasCase,
  status?: FilingState["status"],
  acgme = true,
  filingKnown = true,
): string {
  const attending = c.draft.attending.trim();
  const said = statusWord(c, status);
  const waits = said === fileFromLine(c.draft.date, localDate());
  const logged =
    !!c.loggedAt &&
    (!acgme || (!filingKnown && (waits || said === CASE_STATUS.ready)));
  // The case page draws these three once, in its status row (FinishCase FiledStatus).
  const word = isSent({ status: displayStatus(c, status) })
    ? ""
    : ` · ${logged ? "Logged" : waits ? FILE_THAT_DAY : said}`;
  return `${friendlyDay(c.draft.date)}${word}${attending ? ` · ${attending}` : ""}`;
}
