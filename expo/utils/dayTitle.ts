const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/**
 * U1.6b (rule 8): a day written one way everywhere, as Today's title writes it ("Sat 19 Dec", 04 §6.1), the same on
 * every phone language. `withYear` adds the year ("Sat 19 Dec 2027") for a day outside the current one. A string that
 * is not a YYYY-MM-DD day comes back as given.
 */
export function dayTitle(day: string, withYear = false): string {
  const d = new Date(`${day}T12:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || Number.isNaN(d.getTime())) return day;
  const text = `${WEEKDAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
  return withYear ? `${text} ${d.getUTCFullYear()}` : text;
}

/**
 * U4.5 fix (rule 8): a reference date with no weekday, as a source's checked date reads: "2026-09-24" → "24 Sep 2026".
 * A string that is not a YYYY-MM-DD day comes back as given.
 */
export function dateTitle(day: string): string {
  const m = /^(\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.exec(day);
  return m ? `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}` : day;
}

/** S-355: dateTitle with the year only when it is not the year of `today` (both YYYY-MM-DD): "21 Dec", "21 Dec 2025". */
export function dateTitleIn(day: string, today: string): string {
  return day.slice(0, 4) === today.slice(0, 4) ? dateTitle(day).replace(/ \d{4}$/, "") : dateTitle(day);
}

/** U4.5 fix (rule 8): every YYYY-MM-DD day inside a line of text written as dateTitle writes it; nothing else changes. */
export function datesInWords(text: string): string {
  return text.replace(/\b\d{4}-\d{2}-\d{2}\b/g, (day) => dateTitle(day));
}

/**
 * U3.8 (S-084): a day as dayTitle writes it, with the year only when it is not the year of `today` (both YYYY-MM-DD),
 * as Plan's rows write it: "Sun 6 Dec", "Fri 1 Jan 2027".
 */
export function dayTitleIn(day: string, today: string): string {
  return dayTitle(day, day.slice(0, 4) !== today.slice(0, 4));
}

/**
 * S-172 critic (typography): a day range as one line reads it, each day kept whole (non-breaking spaces inside a day,
 * so a line never breaks inside a date) and a shared year written once, at the end: "Mon 1 Feb to Sun 28 Feb 2027";
 * a range in today's year has no year ("Mon 14 Dec to Thu 31 Dec"); one into the next year names it on the end only
 * when the start is in today's year ("Mon 14 Dec to Sun 10 Jan 2027").
 */
export function dayRangeIn(start: string, end: string, today: string): string {
  const whole = (s: string) => s.replace(/ /g, "\u00a0");
  const from = start.slice(0, 4) === end.slice(0, 4) ? dayTitle(start) : dayTitleIn(start, today);
  return `${whole(from)} to ${whole(dayTitleIn(end, today))}`;
}

/**
 * U3.8 (S-084): a case month (stored as YYYY-MM) as it reads on screen: "2026-12" → "Dec 2026". A string that is not
 * a YYYY-MM month comes back as given.
 */
export function monthTitle(month: string): string {
  const m = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(month);
  return m ? `${MONTHS[Number(m[2]) - 1]} ${m[1]}` : month;
}

/**
 * U3.8 fix (S-084): a case month as a chip names it, with the year only when it is not the year of `today`
 * (YYYY-MM-DD), as dayTitleIn writes a day: "Dec", "Nov 2025".
 */
export function monthTitleIn(month: string, today: string): string {
  const text = monthTitle(month);
  return month.slice(0, 4) === today.slice(0, 4) && text !== month ? text.slice(0, 3) : text;
}

/**
 * S-157 (5): a Start a case "When" option as it reads on screen. "Today" and "Tomorrow" stay words; a kept day
 * (useServiceDay's pinned YYYY-MM-DD) reads as Today's title writes it ("Thu 17 Dec"), not as the raw date.
 * U3.2 (S-082): "Yesterday" and "Other day" (content/captureWhen.ts) stay words too.
 */
const WHEN_WORDS = new Set(["Today", "Tomorrow", "Yesterday", "Other day"]);
export function whenTitle(option: string, today?: string): string {
  if (WHEN_WORDS.has(option)) return option;
  // U3.8 fix (S-084): given `today`, a kept day carries its year only outside today's, as dayTitleIn writes the
  // screen's other lines ("Thu 31 Dec 2026" read on 1 Jan 2027), so one screen never writes a day two ways.
  return today ? dayTitleIn(option, today) : dayTitle(option);
}

/**
 * A moment written the way Today writes a day, then the time to the minute: "Fri 18 Dec, 3:29 PM" (rule 8: no numeric
 * date, no seconds). Read in the phone's own time zone. A string that is not a time comes back as given.
 */
export function stampTitle(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const pad = (n: number) => String(n).padStart(2, "0");
  const day = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const hour = d.getHours() % 12 || 12;
  return `${dayTitle(day)}, ${hour}:${pad(d.getMinutes())} ${d.getHours() < 12 ? "AM" : "PM"}`;
}

/** Case months offered with no residency start: four years back, so an older case can still be backfilled. */
export const CASE_MONTHS_NO_START = 48;
/** Never fewer months than this, even just after the residency started. */
export const CASE_MONTHS_MIN = 12;
/** Never more than this (10 years), so a mistyped start does not draw a list of decades. */
export const CASE_MONTHS_MAX = 120;

/**
 * U3.8 (S-084): the Case month choices on the detailed form, newest first, from the month of `today` (YYYY-MM-DD)
 * back to the month the residency started (`since`, YYYY-MM-DD or YYYY-MM): at least 12 months and at most 120. With
 * no start set, 48 months. `keep` (an edited record's own month) is added when it is older. Values stay YYYY-MM;
 * monthTitle shows them. Review fix: the old free YYYY-MM field took any month, so a resident backfilling a case from
 * earlier in residency must still find its month here.
 */
export function caseMonths(today: string, keep?: string, since?: string): string[] {
  const year = Number(today.slice(0, 4));
  const month = Number(today.slice(5, 7)) - 1;
  const now = year * 12 + month;
  const start = /^(\d{4})-(0[1-9]|1[0-2])(-\d{2})?$/.exec(since?.trim() ?? "");
  const back = start ? now - (Number(start[1]) * 12 + Number(start[2]) - 1) + 1 : CASE_MONTHS_NO_START;
  const length = Math.min(CASE_MONTHS_MAX, Math.max(CASE_MONTHS_MIN, back));
  const out = Array.from({ length }, (_, i) => {
    const n = now - i;
    return `${Math.floor(n / 12)}-${String((n % 12) + 1).padStart(2, "0")}`;
  });
  return keep && !out.includes(keep) ? [...out, keep] : out;
}
