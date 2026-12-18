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
