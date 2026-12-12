/** Calendar dates never depend on the phone's timezone. Reject normalized rollovers. */
export function validCaseDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(date);
  return (
    Number.isFinite(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === date
  );
}

/** The two formats understood on the US case list and in case-log imports. */
export function listDate(text: string | undefined): string | null {
  if (!text) return null;
  const shown = text.trim();
  const us = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(shown);
  const date = us
    ? `${us[3]}-${us[1].padStart(2, "0")}-${us[2].padStart(2, "0")}`
    : shown;
  return validCaseDate(date) ? date : null;
}
