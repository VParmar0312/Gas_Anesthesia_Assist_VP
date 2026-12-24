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
import { FilingState, isByWord, isHeld, isRead } from "./acgme/filingStatus";
import { byStanding, majorityShort, majorityWords, needWords, openCheck, openNotKnown, type PaceRow } from "./acgme/pace";
import type { PlacedRow } from "./acgme/targets";
import { GasCase } from "./caseWorkspace";
import { setAside } from "./logFlow";
import { toFinish, ToFinish } from "./todayCases";
import { isSample, withoutSamples } from "./sample";
import { addDays, localDate } from "./serviceDay";
import { filedInWeek, loggedInWeek, weekOf } from "./week";
export { mondayOf } from "./week";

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
  /** `need`: "1.5 a month to finish", and first "Your target 60" where that is the resident's own number (S-392). */
  behind: { title: string; behindBy: number; need: string }[];
  /** S-305: minimums behind pace beyond those in `behind`. */
  behindMore: number;
  /** S-471, S-542: an intracerebral count that is not behind, but has too few open cases, in words. */
  majorityShort?: string;
  /** S-542: the same words for one that is behind its number as well, or (S-604) what to look up on ACGME, as Progress says. */
  behindOpen?: string;
  /** S-354: minimums whose pace cannot be told from ACGME's number (content/acgme/pace.ts). */
  unsure: number;
  upcoming: { id: string; date: string; title: string }[];
}

/** Logged in Gas but not on the resident's ACGME list, by why. A case on ACGME by the resident's word is not one. */
export interface NotFiled {
  /** Every logged case not on the list: ready + submitted + incomplete + waiting + toCheck, always. */
  total: number;
  /** Complete, dated today or earlier, not yet submitted: File all ready takes these (the same rule as readyToFile). */
  ready: number;
  /** Submitted in Gas, not yet seen on the ACGME list (the list read decides). */
  submitted: number;
  /** Missing a field ACGME requires; named under To finish. */
  incomplete: number;
  /** S-163: complete, not yet submitted, dated after today; joins `ready` on its day ("Can be filed later"). */
  waiting: number;
  /** S-238: held, to look for on the ACGME list before filing; left out when there are none. */
  toCheck?: number;
}

/** Filed on ACGME but edited in Gas since: the resident changes the ACGME entry themselves (D-25). */
export const changedSinceFiling = (
  log: AcgmeCase[],
  filing: Record<string, FilingState>,
) => log.filter((c) => filing[c.caseId]?.status === "changed").length;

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
    waiting = 0,
    toCheck = 0;
  for (const c of log) {
    const s = filing[c.caseId];
    // S-351: on ACGME by the resident's word; one that owes a field is named under To finish.
    if (isRead(s) || isByWord(s)) continue;
    if (s?.status === "submitted") submitted++;
    else if (needsReview(c, reviews) || caseProblems(c).length) incomplete++;
    else if (notYetFileable(c, today)) waiting++;
    else if (isHeld(s)) toCheck++;
    else ready++;
  }
  return {
    total: ready + submitted + incomplete + waiting + toCheck,
    ready,
    submitted,
    incomplete,
    waiting,
    ...(toCheck ? { toCheck } : {}),
  };
}

export const filedBetween = (filing: Record<string, FilingState>, start: string, end: string): number =>
  filedInWeek(filing, { start, end });

/** How many minimums behind pace the review lists; `behindMore` counts the rest. */
const BEHIND_SHOWN = 5;

export function weeklyReview(
  log: AcgmeCase[],
  workspace: GasCase[],
  pace: (PaceRow & Partial<Pick<PlacedRow, "edited" | "ownOnly">>)[] | null,
  today: string,
  filing: Record<string, FilingState> = {},
): WeeklyReview {
  // U3.7 (S-083): the welcome sample is in no count, list or recap.
  log = withoutSamples(log);
  workspace = workspace.filter((c) => !isSample(c.draft));
  const week = weekOf(today);
  const { start } = week;
  const byDay = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(start, i);
    return { date, n: log.filter((c) => c.date === date).length };
  });
  const horizon = addDays(today, 7);
  const reviews = requiredReviews(workspace);
  const ready = readyToFile(log, filing, reviews, today);
  const at = byStanding(pace ?? []);
  // S-392: ACGME's minimums first, then the rows short of the resident's own higher target alone.
  const behind = at.short.filter((p) => p.status === "behind").sort((a, b) => Number(!!a.ownOnly) - Number(!!b.ownOnly));
  const split = [...at.short, ...at.unsure].find((p) => p.status !== "behind" && majorityShort(p));
  const both = behind.find((p) => majorityShort(p) || openNotKnown(p));
  return {
    week,
    logged: loggedInWeek(log, week),
    lastWeek: loggedInWeek(log, weekOf(addDays(start, -7))),
    byDay,
    // Weekly review separates missing form fields from confirmations on the same case.
    toFinish: toFinish(workspace, log, filing).map((item) => ({
      ...item,
      owed: item.owed.filter((word) => !item.confirmations?.includes(word)),
    })),
    readyToFile: ready.length,
    firstReady: ready[0]?.caseId ?? null,
    readyIds: ready.map((c) => c.caseId),
    filedThisWeek: filedInWeek(filing, week),
    notFiled: notFiled(log, filing, reviews, today),
    behind: behind.slice(0, BEHIND_SHOWN).map((p) => ({
      title: p.title,
      behindBy: p.behindBy,
      need: `${p.edited ? `Your target ${p.minimum} · ` : ""}${needWords(p, "finish")}`,
    })),
    behindMore: Math.max(0, behind.length - BEHIND_SHOWN),
    ...(split ? { majorityShort: `${split.title}: ${majorityWords(split)}.` } : {}),
    ...(both ? { behindOpen: `${both.title}: ${openNotKnown(both) ? openCheck : majorityWords(both)}.` } : {}),
    unsure: at.unsure.filter((p) => p !== split).length,
    upcoming: workspace
      .filter(
        (c) =>
          c.draft.date >= today &&
          c.draft.date <= horizon &&
          !c.loggedAt &&
          !c.filedAt &&
          !setAside(c),
      )
      .sort((a, b) => a.draft.date.localeCompare(b.draft.date))
      .map((c) => ({
        id: c.id,
        date: c.draft.date,
        title: c.draft.procedure ?? "Case",
      })),
  };
}
