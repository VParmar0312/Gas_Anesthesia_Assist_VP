/**
 * W-15 (first part): the weekly review (ops/design/CASE-WORKSPACE.md §4, Capnolog's notices done better): cases logged
 * this week against last week, day by day; what is still owed, named; how many complete cases wait to be filed; the
 * minimums behind pace and what each needs per month; and the cases planned for the next seven days.
 *
 * "Logged but not filed" reads the filing states kept by File to ACGME (D-22, D-25): a case counts as filed only once a
 * read of the resident's ACGME list found it. A case with no state counts as ready when it is complete, which is what
 * the batch logic does. Pure functions over the stores; no clinical content.
 */
import { AcgmeCase, caseProblems } from "./acgme/caseModel";
import {
  notYetFileable,
  readyToFile,
  requiredReviews,
  needsReview,
  type Reviews,
} from "./acgme/batch";
import { FilingState } from "./acgme/filingStatus";
import { PaceRow } from "./acgme/pace";
import { GasCase } from "./caseWorkspace";
import { removedFromLog } from "./logFlow";
import { toFinish, ToFinish } from "./todayCases";
import { isSample, withoutSamples } from "./sample";
import { localDate } from "./serviceDay";

export interface WeeklyReview {
  /** Monday to Sunday of the week that holds `today` (YYYY-MM-DD). */
  week: { start: string; end: string };
  logged: number;
  lastWeek: number;
  byDay: { date: string; n: number }[];
  toFinish: ToFinish[];
  readyToFile: number;
  /** The oldest ready case, which File all ready opens first. */
  firstReady: string | null;
  /**
   * U3.8 (S-084): every case ready to file now, in the order the filing screen takes them. The File button's n is
   * submitAllCount(firstReady, readyIds) (content/acgme/filingRun.ts), the n the filing screen's Submit all offers.
   */
  readyIds: string[];
  /** Filed this week: found on the resident's ACGME list (filedAt) between Monday and Sunday. */
  filedThisWeek: number;
  notFiled: NotFiled;
  behind: { title: string; behindBy: number; perMonth: number | null }[];
  upcoming: { id: string; date: string; title: string }[];
}

/** Logged in Gas but not on the resident's ACGME list, by why. */
export interface NotFiled {
  /** Every logged case not on the list: ready + submitted + incomplete + waiting, always. */
  total: number;
  /** Complete, dated today or earlier, not yet submitted: File all ready takes these (the same rule as readyToFile). */
  ready: number;
  /** Submitted in Gas, not yet seen on the ACGME list (the list read decides). */
  submitted: number;
  /** Missing a field ACGME requires; named under To finish. */
  incomplete: number;
  /** S-163: complete, not yet submitted, dated after today; joins `ready` on its day ("Can be filed later"). */
  waiting: number;
}

/** Filed on ACGME but edited in Gas since: the resident changes the ACGME entry themselves (D-25). */
export const changedSinceFiling = (
  log: AcgmeCase[],
  filing: Record<string, FilingState>,
) => log.filter((c) => filing[c.caseId]?.status === "changed").length;

/** The phone's calendar day (YYYY-MM-DD) of an ISO time. */
const localDay = (iso: string) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

/**
 * S-163: `today` (the phone's local day unless given) is the day Ready to file uses, so "Ready to file: N" and the File
 * ready cases button count the same cases the filing screen's Submit all offers. A complete case dated after today is
 * logged but not filed: it counts in `waiting` (and so in `total`) until its day comes, then in `ready`.
 */
export function notFiled(
  log: AcgmeCase[],
  filing: Record<string, FilingState>,
  reviews?: Reviews,
  today: string = localDate(),
): NotFiled {
  let ready = 0,
    submitted = 0,
    incomplete = 0,
    waiting = 0;
  for (const c of log) {
    const s = filing[c.caseId]?.status ?? "ready";
    if (s === "filed" || s === "changed") continue;
    if (s === "submitted") submitted++;
    else if (needsReview(c, reviews) || caseProblems(c).length) incomplete++;
    else if (notYetFileable(c, today)) waiting++;
    else ready++;
  }
  return {
    total: ready + submitted + incomplete + waiting,
    ready,
    submitted,
    incomplete,
    waiting,
  };
}

export function filedBetween(
  filing: Record<string, FilingState>,
  start: string,
  end: string,
): number {
  return Object.values(filing).filter((s) => {
    if (s.status !== "filed" && s.status !== "changed") return false;
    const day = localDay(s.filedAt);
    return day >= start && day <= end;
  }).length;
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
  // U3.7 (S-083): the welcome sample is in no count, list or recap.
  log = withoutSamples(log);
  workspace = workspace.filter((c) => !isSample(c.draft));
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
  const reviews = requiredReviews(workspace);
  const ready = readyToFile(log, filing, reviews, today);
  return {
    week: { start, end },
    logged: log.filter((c) => inRange(c, start, end)).length,
    lastWeek: log.filter((c) => inRange(c, lastStart, addDays(start, -1)))
      .length,
    byDay,
    // Weekly review separates missing form fields from confirmations on the same case.
    toFinish: toFinish(workspace, log, filing).map((item) => ({
      ...item,
      owed: item.owed.filter((word) => !item.confirmations?.includes(word)),
    })),
    readyToFile: ready.length,
    firstReady: ready[0]?.caseId ?? null,
    readyIds: ready.map((c) => c.caseId),
    filedThisWeek: filedBetween(filing, start, end),
    notFiled: notFiled(log, filing, reviews, today),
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
          !c.filedAt &&
          !removedFromLog(c),
      )
      .sort((a, b) => a.draft.date.localeCompare(b.draft.date))
      .map((c) => ({
        id: c.id,
        date: c.draft.date,
        title: c.draft.procedure ?? "Case",
      })),
  };
}
