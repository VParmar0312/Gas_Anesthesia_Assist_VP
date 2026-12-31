/**
 * U4.1 (S-085): what the Plan tab lists, as plain data. The resident's planned cases, one section per day in
 * planGroups' order (content/todayCases.ts: Today, Tomorrow, Later, Earlier, Logged; board order kept inside a day),
 * each case drawn as the shared CaseCard (components/flow/CaseCard.tsx) with the facts and next line Today uses
 * (features/today/todayView.ts). Two cases are left out: the welcome sample (content/sample.ts, never a planned real
 * case) and a case whose delete is waiting out its Undo window (features/case/undoDelete.ts), so Undo shows the same
 * card again. Pure: no React, no storage, so each rule has a test (tests/plan-model.test.ts).
 *
 * U4.1 fix: only a plan is removed from Plan. A case that is logged or filed (planGroups' "Logged" day) is listed but
 * is not `removable`: removing it here would delete its whole record (checklist, notes, history) with one swipe, and
 * that delete stays on the case page's History fold.
 */
import type { CaseStage } from "../../components/flow/model";
import { caseDiff } from "../../content/caseName";
import { checklistProgress, nextAction, plannedAnesthesia } from "../../content/caseSections";
import { displayStatus, roomCase } from "../../content/caseNow";
import type { GasCase } from "../../content/caseWorkspace";
import type { FilingState } from "../../content/acgme/filingStatus";
import { isNotMine, removedFromLog } from "../../content/logFlow";
import { isSample } from "../../content/sample";
import { isOpen, planGroups } from "../../content/todayCases";
import { dayTitle } from "../../utils/dayTitle";
import { NOT_MY_CASE } from "../case/caseStatus";
import { caseFacts, openCaseFacts, plainLine } from "../today/todayView";

export type PlanDay = keyof ReturnType<typeof planGroups>;

/** One planned case as CaseCard draws it: display strings only, plus the id the card opens and deletes. */
export interface PlanCard {
  id: string;
  title: string;
  /** S-242: what separates an open case from another of its name and day; Remove's label says it. */
  mark?: string;
  /** The case's day as Today writes it ("Tue 22 Dec"), with the year only outside this one (U1.6b rule 8). */
  when: string;
  facts: string[];
  done: number;
  total: number;
  stage: CaseStage;
  next?: string;
  /** S-387: `next` says how the case stands ("Removed from your log"), so the card writes it without "Next:". */
  standing?: boolean;
  href: string;
  /** S-948: the case in the room, whose page is the OR tab (features/case/useRoomPage.ts). */
  inRoom?: boolean;
  /** Whether Plan offers Remove (swipe and Edit): a plan only, never a logged or filed case (`isPlan`). */
  removable: boolean;
}

export interface PlanSection {
  day: PlanDay;
  cards: PlanCard[];
  /**
   * This day's cases whose delete is pending: the screen shows the Undo toast where the card was, naming the plan by its
   * day only (`when`, as the card writes it; never the procedure, B-14b).
   */
  waiting: { id: string; when: string; removable: boolean }[];
}

/** What ACGME's list says of each case, by its case ID (useCurrentFilings). */
type Filings = Record<string, FilingState>;

/** The case's stage per day: today's case is in the room, a later one is being prepared once a line is ticked. */
function stageOf(c: GasCase, day: PlanDay, done: number, filing: Filings): CaseStage {
  if (day === "Today") return "room";
  // C2.7: one read back from ACGME is whole, as on the other tabs, with no float: nothing on it is still to be done.
  if (day === "Logged") return displayStatus(c, filing[c.draft.caseId]?.status) === "filed" ? "filed" : "planned";
  return done ? "preparing" : "planned";
}

/** A case still being planned: not logged, not filed. Only these can be removed from Plan (U4.1 fix). */
export const isPlan = (c: GasCase) => !c.loggedAt && !c.filedAt;

export function planCard(c: GasCase, day: PlanDay, today: string, cases: GasCase[] = [c], filing: Filings = {}, room = roomCase(cases, today)?.id): PlanCard {
  const { done, total } = checklistProgress(c.checklist, plannedAnesthesia(c));
  const action = nextAction(c.checklist, plannedAnesthesia(c));
  // S-387: Today no longer lists a case deleted from the log; here its card says so in place of a preparation step.
  // S-244: a case marked "Not my case" keeps its preparation here, and its card says so.
  const stands = removedFromLog(c) ? "Removed from your log" : isNotMine(c) ? NOT_MY_CASE : undefined;
  return {
    id: c.id,
    title: c.draft.procedure || "Case",
    when: dayTitle(c.draft.date, today.slice(0, 4) !== c.draft.date.slice(0, 4)),
    ...(isOpen(c)
      ? { facts: openCaseFacts(c, cases), mark: caseDiff(c, cases) || undefined }
      : { facts: caseFacts(c.draft, c.asks) }),
    done,
    total,
    stage: stands ? "planned" : stageOf(c, day, done, filing),
    next: stands ?? (action ? plainLine(action.text) : undefined),
    ...(stands ? { standing: true } : {}),
    href: `/case/${c.id}`,
    ...(room === c.id ? { inRoom: true } : {}),
    removable: day !== "Logged" && isPlan(c),
  };
}

/**
 * The days that hold a case, in planGroups' order, without the sample. A case `pending` names (a delete in its Undo
 * window or being written) is not a card: it is in its day's `waiting`, so the toast keeps its place.
 */
export function planSections(
  cases: GasCase[],
  today: string,
  pending: (id: string) => boolean = () => false,
  filing: Filings = {},
): PlanSection[] {
  const groups = planGroups(
    cases.filter((c) => !isSample(c.draft)),
    today,
  );
  const room = roomCase(cases, today)?.id;
  return (Object.keys(groups) as PlanDay[])
    .map((day) => ({
      day,
      cards: groups[day].filter((c) => !pending(c.id)).map((c) => planCard(c, day, today, cases, filing, room)),
      waiting: groups[day]
        .filter((c) => pending(c.id))
        .map((c) => {
          const { when, removable } = planCard(c, day, today);
          return { id: c.id, when, removable };
        }),
    }))
    .filter((s) => s.cards.length || s.waiting.length);
}

/** Whether there is any planned case to show (drives the empty state, which waits for the store: U3.8). */
export const hasPlans = (sections: PlanSection[]) => sections.some((s) => s.cards.length > 0);

/** Whether any card can be removed (drives Edit plans: with only logged or filed cases there is nothing to remove). */
export const hasRemovable = (sections: PlanSection[]) => sections.some((s) => s.cards.some((c) => c.removable));

/**
 * U4.1 fix (fold words): the day line a card shows under its section heading. "Today" and "Tomorrow" already name the
 * day, so their cards repeat none; Later, Earlier and Logged hold several days, so each of their cards keeps its own.
 * The day stays in the card's data either way: Remove's label and the Undo toast name the plan by it.
 */
export const cardWhen = (day: PlanDay, when: string): string | undefined =>
  day === "Today" || day === "Tomorrow" ? undefined : when;
