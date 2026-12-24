/** S-096: the academic year's cases in Gas by day, for the year on Progress. Counts and days only. Pure. */
import type { AcgmeCase } from "./acgme/caseModel";
import { academicYear } from "./acgme/pace";
import { type CaseRecord, countedCases } from "./cases";
import { isSample } from "./sample";
import { dateTitleIn, monthTitle } from "../utils/dayTitle";

export type CaseYear = {
  start: string;
  end: string;
  /** Every day with a case, oldest first. */
  days: { date: string; n: number }[];
  cases: number;
  /** Older cases of this year that kept only their month. */
  monthOnly: number;
  /** S-544: of `cases`, those the minimums leave out, as they lack a detail ACGME requires (countedCases). */
  unfinished: number;
};

/**
 * Every case in Gas with its day, finished or not, but for the sample; an older record carried over is there once.
 * `known` is false for one that kept only its month, whose date is then that month's first day. `counts`: toward the
 * minimums.
 */
export function caseDays(older: readonly CaseRecord[], log: readonly AcgmeCase[]): { date: string; known: boolean; counts: boolean }[] {
  const which = countedCases(older, log);
  const counted = new Set(which.counted);
  return [
    ...log
      .filter((c) => !isSample(c))
      .map((c) => ({ date: c.date, known: !c.reconcile?.some((n) => n.startsWith("Case date (the older log")), counts: counted.has(c) })),
    ...which.older.map((c) => {
      const day = c.v1?.date?.startsWith(c.month) ? c.v1.date : undefined;
      return { date: day ?? `${c.month}-01`, known: day !== undefined, counts: true };
    }),
  ];
}

/** The cases dated this academic year, by day. */
export function caseYear(older: readonly CaseRecord[], log: readonly AcgmeCase[], today: string): CaseYear {
  const { start, end } = academicYear(today);
  const byDay = new Map<string, number>();
  let monthOnly = 0;
  let unfinished = 0;
  for (const { date, known, counts } of caseDays(older, log)) {
    if (date < start || date > end) continue;
    if (!known) monthOnly++;
    else {
      byDay.set(date, (byDay.get(date) ?? 0) + 1);
      if (!counts) unfinished++;
    }
  }
  const days = [...byDay].map(([date, n]) => ({ date, n })).sort((a, b) => a.date.localeCompare(b.date));
  return { start, end, days, cases: days.reduce((sum, d) => sum + d.n, 0), monthOnly, unfinished };
}

const cases = (n: number) => `${n} ${n === 1 ? "case" : "cases"}`;

/** "3 cases on 12 Dec". */
export const dayWords = ({ date, n }: { date: string; n: number }, today: string): string => `${cases(n)} on ${dateTitleIn(date, today)}`;

/** The twelve months, July first, as YYYY-MM. */
export const monthsOf = ({ start }: Pick<CaseYear, "start">): string[] =>
  Array.from({ length: 12 }, (_, i) => {
    const m = 6 + i;
    return `${Number(start.slice(0, 4)) + Math.floor(m / 12)}-${String((m % 12) + 1).padStart(2, "0")}`;
  });

/** "Jul 2026 to Jun 2027: 240 cases in Gas on 112 days." */
export const yearWords = (y: CaseYear): string =>
  `${monthTitle(y.start.slice(0, 7))} to ${monthTitle(y.end.slice(0, 7))}: ${cases(y.cases)} in Gas on ${y.days.length} ${y.days.length === 1 ? "day" : "days"}.`;

/** S-544: why the year can hold more cases than Progress counts. "" when it does not. */
export const unfinishedLine = ({ unfinished: n }: Pick<CaseYear, "unfinished">): string =>
  n ? `${n} ${n === 1 ? "is missing details, so it does" : "are missing details, so they do"} not count toward the minimums.` : "";

/** The whole picture in words, for a screen reader: yearWords, then each month that has a case. */
export function spokenYear(y: CaseYear): string {
  const months = monthsOf(y).flatMap((m) => {
    const n = y.days.reduce((sum, d) => sum + (d.date.startsWith(m) ? d.n : 0), 0);
    return n ? [`${monthTitle(m).slice(0, 3)} ${n}`] : [];
  });
  return `${yearWords(y)} ${months.join(", ")}.`;
}

/** The day with a case nearest to where the year was touched: in that month if it has one, else nearest by date. */
export function dayNear(y: CaseYear, month: string, day: number): number {
  const at = Date.parse(`${month}-01T00:00:00Z`) / 86_400_000 + day - 1;
  const away = (date: string) => Math.abs(Date.parse(`${date}T00:00:00Z`) / 86_400_000 - at) + (date.startsWith(month) ? 0 : 1000);
  let best = 0;
  y.days.forEach((d, i) => {
    if (away(d.date) < away(y.days[best].date)) best = i;
  });
  return best;
}
