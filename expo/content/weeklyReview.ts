/**
 * W-15 (first part): the weekly review (ops/design/CASE-WORKSPACE.md §4, Capnolog's notices done better): cases logged
 * this week against last week, day by day; what is still owed, named; how many complete cases wait to be filed; the
 * minimums behind pace and what each needs per month; and the cases planned for the next seven days.
 *
 * "Logged here but not filed on ACGME" reads the filing states that File to ACGME keeps (D-22, D-25): ready, submitted
 * and waiting for the list, changed in Gas since filing, and filed this week (confirmed on the resident's list). A case
 * with no state counts as ready, as in the batch logic. Pure functions over the stores; no clinical content.
 */
import { AcgmeCase } from "./acgme/caseModel";
import { readyToFile } from "./acgme/batch";
import { FilingState } from "./acgme/filingStatus";
import { PaceRow } from "./acgme/pace";
import { GasCase } from "./caseWorkspace";
import { toFinish, ToFinish } from "./todayCases";

export interface WeeklyReview {
  /** Monday to Sunday of the week that holds `today` (YYYY-MM-DD). */
  week: { start: string; end: string };
  logged: number;
  lastWeek: number;
  byDay: { date: string; n: number }[];
  toFinish: ToFinish[];
  readyToFile: number;
  /** The oldest ready case, where File ready cases starts. */
  firstReady?: string;
  /** Logged here, not yet on ACGME: everything not filed (owed, ready, submitted, changed since filing). */
  notFiled: number;
  /** Submitted from Gas, not yet seen on the resident's ACGME list. */
  submitted: string[];
  /** Edited in Gas after filing; the resident updates the ACGME entry themselves. */
  changed: string[];
  /** Confirmed on the ACGME list during this week. */
  filedThisWeek: number;
  behind: { title: string; behindBy: number; perMonth: number | null }[];
  upcoming: { id: string; date: string; title: string }[];
}

const addDays = (d: string, n: number) => {
  const t = new Date(`${d}T12:00:00Z`);
  t.setUTCDate(t.getUTCDate() + n);
  return t.toISOString().slice(0, 10);
};

export function mondayOf(today: string): string {
  const d = new Date(`${today}T12:00:00Z`);
  return addDays(today, -((d.getUTCDay() + 6) % 7));
}

export function weeklyReview(
  log: AcgmeCase[],
  workspace: GasCase[],
  pace: PaceRow[] | null,
  today: string,
  filing: Record<string, FilingState> = {},
): WeeklyReview {
  const start = mondayOf(today);
  const end = addDays(start, 6);
  const lastStart = addDays(start, -7);
  const inRange = (c: AcgmeCase, a: string, b: string) =>
    c.date >= a && c.date <= b;
  const byDay = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(start, i);
    return { date, n: log.filter((c) => c.date === date).length };
  });
  const horizon = addDays(today, 7);
  const ready = readyToFile(log, filing);
  const status = (c: AcgmeCase) => filing[c.caseId]?.status ?? "ready";
  const ids = (st: string) =>
    log.filter((c) => status(c) === st).map((c) => c.caseId);
  return {
    week: { start, end },
    logged: log.filter((c) => inRange(c, start, end)).length,
    lastWeek: log.filter((c) => inRange(c, lastStart, addDays(start, -1)))
      .length,
    byDay,
    toFinish: toFinish(workspace, log),
    readyToFile: ready.length,
    firstReady: ready[0]?.caseId,
    notFiled: log.filter((c) => status(c) !== "filed").length,
    submitted: ids("submitted"),
    changed: ids("changed"),
    filedThisWeek: log.filter((c) => {
      const f = filing[c.caseId];
      if (f?.status !== "filed") return false;
      const d = f.filedAt.slice(0, 10);
      return d >= start && d <= end;
    }).length,
    behind: (pace ?? [])
      .filter((p) => p.status === "behind")
      .slice(0, 5)
      .map((p) => ({
        title: p.title,
        behindBy: p.behindBy,
        perMonth: p.perMonth,
      })),
    upcoming: workspace
      .filter(
        (c) =>
          c.draft.date >= today &&
          c.draft.date <= horizon &&
          !c.loggedAt &&
          !c.filedAt,
      )
      .sort((a, b) => a.draft.date.localeCompare(b.draft.date))
      .map((c) => ({
        id: c.id,
        date: c.draft.date,
        title: c.draft.procedure ?? "Case",
      })),
  };
}
