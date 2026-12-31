/**
 * D-36 graduation export prompt and D-29 training-year mismatch warnings. Pure logic over the residency dates the
 * resident set (D-16) and the cases. ACGME case logs become view-only after the program archives a graduate
 * (ops/ACGME-RULES.md §5), so Gas reminds the resident to keep a copy; Gas never edits ACGME.
 */
import { validCaseDate } from "./caseDate";
import { AcgmeCase } from "./caseModel";
import { Residency, residencyEnd } from "./pace";
import { counted } from "../../utils/counted";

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
    ? `Your residency ends in ${counted(daysLeft, "day")} (${end}). ACGME case logs become view-only once your program archives them: export a backup and a summary now.`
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

type Year = AcgmeCase["yearInProgram"];

/** S-239: the year a case on this date takes. Undefined with no start date, a date half typed, or one before the start. */
export const yearOn = (r: Residency | undefined, date: string): Year | undefined =>
  r && validCaseDate(date) && date >= r.start ? (expectedYear(r, date) as Year) : undefined;

/** S-239: true while the case's year is the one the resident chose. A year a backup brought since is not. */
const byHand = (c: AcgmeCase) => c.yearByHand === c.yearInProgram;

/** S-239: a new case with the year of its own date, unless the resident chose one. The same object when nothing changes. */
export function yearByDate<T extends AcgmeCase | undefined>(c: T, r: Residency | undefined): T {
  const year = c && !byHand(c) ? yearOn(r, c.date) : undefined;
  return c && year && year !== c.yearInProgram ? { ...c, yearInProgram: year } : c;
}

/** S-239: what the confirm row says when the case's year is not the one its date falls in, chosen by hand or not. */
export function yearFault(c: AcgmeCase, r: Residency | undefined): string | undefined {
  const year = yearOn(r, c.date);
  return year && year !== c.yearInProgram ? `Your residency dates say year ${year}` : undefined;
}

/**
 * S-239: the one rule for an edit. A year the resident picks is theirs and holds. A new date takes its own year, unless
 * the year was picked, or already differed from the date of the case as `opened`: nothing tells whether an older case's
 * year was picked, so it is held but never marked, and the Log tab's notice and Fix my year still reach it. A sheet that
 * saves later passes `opened`, for the date passes through values that are no date while it is typed.
 */
export function editDraft(c: AcgmeCase, patch: Partial<AcgmeCase>, r?: Residency, opened = c): AcgmeCase {
  const next = { ...c, ...patch } as AcgmeCase;
  if (patch.yearInProgram !== undefined) {
    if (yearFault(c, r) || next.yearInProgram !== c.yearInProgram) next.yearByHand = next.yearInProgram;
  } else if (next.date !== c.date && !byHand(c) && !yearFault(opened, r)) {
    next.yearInProgram = yearOn(r, next.date) ?? c.yearInProgram;
  }
  return next;
}

/**
 * Cases whose year in program differs from the year their date falls in. Cases before the start are skipped, and one
 * whose year the resident chose (S-239).
 */
export function yearMismatches(cases: AcgmeCase[], r: Residency): AcgmeCase[] {
  return cases.filter(
    (c) => c.date >= r.start && c.yearInProgram !== expectedYear(r, c.date) && !byHand(c),
  );
}

/** "Fix my year": the same cases with the year from their date. Only this resident's Gas copy changes. */
export function fixYears(cases: AcgmeCase[], r: Residency): AcgmeCase[] {
  return cases.map((c) =>
    c.date >= r.start && c.yearInProgram !== expectedYear(r, c.date) && !byHand(c)
      ? ({
          ...c,
          yearInProgram: expectedYear(r, c.date) as 1 | 2 | 3 | 4,
        } as AcgmeCase)
      : c,
  );
}
