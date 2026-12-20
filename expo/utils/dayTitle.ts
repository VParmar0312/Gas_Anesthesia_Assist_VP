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
 * S-157 (5): a Start a case "When" option as it reads on screen. "Today" and "Tomorrow" stay words; a kept day
 * (useServiceDay's pinned YYYY-MM-DD) reads as Today's title writes it ("Thu 17 Dec"), not as the raw date.
 * U3.2 (S-082): "Yesterday" and "Other day" (content/captureWhen.ts) stay words too.
 */
const WHEN_WORDS = new Set(["Today", "Tomorrow", "Yesterday", "Other day"]);
export function whenTitle(option: string): string {
  return WHEN_WORDS.has(option) ? option : dayTitle(option);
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
