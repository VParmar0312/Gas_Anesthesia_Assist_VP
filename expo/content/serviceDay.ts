/** A service date is a local calendar day. Keep it independent of UTC timestamps. */
export function localDate(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Calendar arithmetic on an already selected YYYY-MM-DD, including DST days. */
export function addDays(day: string, count: number): string {
  const d = new Date(day + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + count);
  return d.toISOString().slice(0, 10);
}

export function serviceDay(today: string, pinned?: string) {
  const tomorrow = addDays(today, 1);
  const date = pinned ?? tomorrow;
  const when = date === today ? "Today" : date === tomorrow ? "Tomorrow" : date;
  return { date, when, tomorrow };
}

/** S-075: the day a case is logged on. A case is never logged in the future, so a later intake
 * day (the "Tomorrow" default) falls back to today; an earlier chosen day is kept. */
export function logDay(today: string, date: string): string {
  return date < today ? date : today;
}
