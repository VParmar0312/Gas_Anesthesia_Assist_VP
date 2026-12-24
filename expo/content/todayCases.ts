/**
 * W-09 (first part): what Today shows about the resident's cases, Capnolog-style (ops/design/CASE-WORKSPACE.md §4):
 * the cases planned for today and tomorrow with checklist progress, "To finish" with the owed fields named in words,
 * and how many cases were logged this week. Pure functions over the stores; no clinical content.
 */
import { checklistProgress, plannedAnesthesia } from "./caseSections";
import { addDays, roomClock } from "./serviceDay";
import { AcgmeCase, asGiven, caseProblems, FINISH, hasDoubt, withoutAnswers } from "./acgme/caseModel";
import { type FilingState, isByWord, isSent } from "./acgme/filingStatus";
import { deriveStatus, GasCase, openRequiredAsks, owed } from "./caseWorkspace";
import { setAside } from "./logFlow";
import { isSample, withoutSamples } from "./sample";
import { loggedInWeek, weekOf } from "./week";

export interface UpcomingCase {
  id: string;
  date: string;
  title: string;
  done: number;
  total: number;
}

export interface ToFinish {
  /** "case" opens /case/[id]; "log" opens the case log, where unfinished drafts wait under To confirm. */
  kind: "case" | "log";
  id: string;
  title: string;
  owed: string[];
  /** Answers already present in the draft that still need confirmation. */
  confirmations?: string[];
}

/** S-209, S-227, S-244: open means not logged, not filed, not removed from the log and not marked "Not my case". */
export const isOpen = (c: GasCase) => !c.loggedAt && !c.filedAt && !setAside(c);

/** S-241: whether the case was worked in In room less than 24 hours from `now`, either way: a clock can be set back. */
export const inRoomLately = (c: GasCase, now: number) =>
  Math.abs(now - Date.parse(c.roomAt ?? "")) < 24 * 3600000;

/**
 * S-241: the open cases in the one order OR, Today and Add to case use. First the case last worked in In room, which
 * stays past midnight until it is logged, removed or replaced, for up to 24 hours; then today's; then tomorrow's.
 */
export function openNow(cases: GasCase[], today: string, now = roomClock()): GasCase[] {
  const tomorrow = addDays(today, 1);
  const open = cases.filter(isOpen);
  const [held] = open
    .filter((c) => c.draft.date <= tomorrow && inRoomLately(c, now))
    .sort((a, b) => Date.parse(b.roomAt!) - Date.parse(a.roomAt!));
  const on = (day: string) => open.filter((c) => c !== held && c.draft.date === day);
  return [...(held ? [held] : []), ...on(today), ...on(tomorrow)];
}

/** The open cases as Today lists them (openNow). */
export function upcoming(cases: GasCase[], today: string): UpcomingCase[] {
  return openNow(cases, today).map((c) => {
    const { done, total } = checklistProgress(c.checklist, plannedAnesthesia(c));
    return { id: c.id, date: c.draft.date, title: c.draft.procedure ?? "Case", done, total };
  });
}

/**
 * What keeps a log row in To finish: a field the form needs, or a note to confirm. S-353 (D-119): once the resident says
 * the case is completely logged on ACGME a note alone does not, so such a case is to finish or it counts, never both.
 * S-518: a note that doubts an answer (hasDoubt) does, until the resident confirms it.
 */
export const rowOwes = (c: AcgmeCase, state?: { status?: string }): boolean =>
  caseProblems(asGiven(c)).length > 0 || (!!c.reconcile?.length && (!isByWord(state) || hasDoubt(c)));

/**
 * "To finish": case records logged with fields still owed, and case-log drafts saved to finish later (their reconcile
 * notes or the fields ACGME still needs). Owed fields are named, never just counted. S-356: each case once, so Today,
 * Weekly review and the Log tab count the same; one with an import's note is settled on the Log tab's sheet (finishPage).
 */
export function toFinish(
  cases: GasCase[],
  log: AcgmeCase[],
  states: Record<string, FilingState> = {},
): ToFinish[] {
  const actionable = (id: string) => !isSent(states[id]);
  // U3.7 (S-083): the welcome sample is never to finish, as a case record or as a log entry.
  const unfinished = cases.filter(
    (c) =>
      !isSample(c.draft) &&
      deriveStatus(c) === "done" &&
      actionable(c.draft.caseId),
  );
  const linked = new Map(unfinished.map((c) => [c.draft.caseId, c]));
  const fromLog: ToFinish[] = withoutSamples(log)
    .filter((c) => actionable(c.caseId))
    .filter((c) => !linked.has(c.caseId) || (c.reconcile ?? []).some((n) => !n.startsWith(FINISH)))
    .filter((c) => rowOwes(c, states[c.caseId]))
    .map((c) => withoutAnswers(asGiven(c), openRequiredAsks(linked.get(c.caseId) ?? {})))
    .map((c) => ({
      kind: "log",
      id: c.caseId,
      title: `${c.date} · ${c.procedure ?? c.caseId}`,
      owed: caseProblems(c).length ? caseProblems(c) : ["check what was done"],
    }));
  const listed = new Set(fromLog.map((f) => f.id));
  const fromCases: ToFinish[] = unfinished.filter((c) => !listed.has(c.draft.caseId)).map((c) => ({
    kind: "case",
    id: c.id,
    title: `${c.draft.date} · ${c.draft.procedure ?? "Case"}`,
    owed: owed(c),
    confirmations: owed(c).filter(
      (word) => !caseProblems(c.draft).includes(word),
    ),
  }));
  return [...fromCases, ...fromLog];
}

/** Cases logged this week (content/week.ts); the welcome sample is not one (U3.7). */
export const loggedThisWeek = (log: AcgmeCase[], today: string): number =>
  loggedInWeek(withoutSamples(log), weekOf(today));

/** W-23. One home per preparation, preserving board order within a day. */
export function planGroups(cases: GasCase[], today: string) {
  const tomorrow = addDays(today, 1);
  const groups: Record<
    "Today" | "Tomorrow" | "Later" | "Earlier" | "Logged",
    GasCase[]
  > = {
    Today: [],
    Tomorrow: [],
    Later: [],
    Earlier: [],
    Logged: [],
  };
  for (const c of cases) {
    const date = c.draft.date;
    if (c.loggedAt || c.filedAt) groups.Logged.push(c);
    else if (date === today) groups.Today.push(c);
    else if (date === tomorrow) groups.Tomorrow.push(c);
    else if (date < today) groups.Earlier.push(c);
    else groups.Later.push(c);
  }
  const byDate = (a: GasCase, b: GasCase) =>
    a.draft.date.localeCompare(b.draft.date);
  groups.Later.sort(byDate);
  for (const group of [groups.Earlier, groups.Logged])
    group.sort((a, b) => byDate(b, a));
  return groups;
}
