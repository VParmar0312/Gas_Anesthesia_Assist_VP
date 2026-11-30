/**
 * D-36 graduation export prompt and D-29 training-year mismatch warnings. Pure logic over the residency dates the
 * resident set (D-16) and the cases. ACGME case logs become view-only after the program archives a graduate
 * (ops/ACGME-RULES.md §5), so Gas reminds the resident to keep a copy; Gas never edits ACGME.
 */
import { AcgmeCase } from "./caseModel";
import { Residency, residencyEnd } from "./pace";

const DAY = 86_400_000;
const t = (d: string) => Date.parse(`${d}T00:00:00Z`);

/** Show the export reminder from 90 days before the residency ends, unless a backup was made in that window. */
export function graduationPrompt(
  r: Residency,
  today: string,
  lastExport?: string,
): string | null {
  const end = residencyEnd(r);
  const daysLeft = Math.round((t(end) - t(today)) / DAY);
  if (daysLeft > 90) return null;
  if (lastExport && t(lastExport.slice(0, 10)) >= t(end) - 90 * DAY)
    return null;
  return daysLeft > 0
    ? `Your residency ends in ${daysLeft} days (${end}). ACGME case logs become view-only once your program archives them: export a backup and a summary now.`
    : `Your residency ended on ${end}. If you have not kept a copy of your cases, export a backup and a summary now.`;
}

/**
 * The year in program a case dated `date` falls in, counting whole years from the residency start the resident set
 * (start = year 1). Programs map Case Log years to CA years differently (ACGME FAQ); the resident's own start date
 * and the year they chose on the form are compared, never ACGME's records.
 */
export function expectedYear(r: Residency, date: string): number {
  const startYear = Number(r.start.slice(0, 4));
  let years = Number(date.slice(0, 4)) - startYear;
  if (date.slice(5) < r.start.slice(5)) years -= 1;
  return Math.min(r.years, Math.max(1, years + 1));
}

/** Cases whose year in program differs from the year their date falls in. Cases before the start are skipped. */
export function yearMismatches(cases: AcgmeCase[], r: Residency): AcgmeCase[] {
  return cases.filter(
    (c) => c.date >= r.start && c.yearInProgram !== expectedYear(r, c.date),
  );
}

/** "Fix my year": the same cases with the year from their date. Only this resident's Gas copy changes. */
export function fixYears(cases: AcgmeCase[], r: Residency): AcgmeCase[] {
  return cases.map((c) =>
    c.date >= r.start && c.yearInProgram !== expectedYear(r, c.date)
      ? ({
          ...c,
          yearInProgram: expectedYear(r, c.date) as 1 | 2 | 3 | 4,
        } as AcgmeCase)
      : c,
  );
}
