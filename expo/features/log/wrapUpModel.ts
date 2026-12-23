import type { GasCase } from "../../content/caseWorkspace";
import { isSample } from "../../content/sample";
import { caseTitle } from "../../content/caseName";
import { validCaseDate } from "../../content/acgme/caseDate";
import { addDays, localDate } from "../../content/serviceDay";
import { isOpen } from "../../content/todayCases";
import { dayTitleIn } from "../../utils/dayTitle";
import {
  answerLogQuestion,
  LOG_ORDER,
  logQuestions,
  readyToLog,
  type LogContext,
  type LogField,
  type LogQuestion,
} from "../../content/logQuestions";
import type { WrapValue } from "./wrapUpValues";
import { wrapUpValues } from "./wrapUpValues";

export { wrapUpShownValues, wrapUpSuggestedHint, wrapUpValues, wrapUpValueText, wrapUpValuesSpoken } from "./wrapUpValues";

/**
 * S-007 (06-FEATURES F09): the day wrap-up. One sheet, one entry per open case (not yet logged or filed), each with its
 * open questions; one Log then logs every case that owes nothing. A case still owing a field after the resident's
 * answers is skipped and named, never guessed (D-22); filing stays the resident's tap (D-13, D-49).
 * U3.6 (K-23a): every open day in one scrolling list, a section per day ("Yesterday · 2"), newest day first; a day
 * with no open case has no section. Only cases already done: a case dated after today is planned work (Plan and OR)
 * and is left out (owner item GAS2-S3-5). Fix pass: a day's cases are rows on one grouped surface, and a case whose
 * last question is answered folds to one row (wrapUpSummary) until it is tapped open again.
 * Rebase fix pass (lead decisions, GAS2-S3-5): the list holds the last seven days only (today and the six before it;
 * an older open case is on Today's "Log earlier cases (n)", LogTodayButton), and the one Log never logs a case the
 * resident has not seen: a case whose questions were answered is included by those answers, and a case that owes
 * nothing needs one tap on its check.
 * Fix pass 5 (lead review): the wrap-up's cases are not logged, so To finish (logged cases and case-log drafts only,
 * content/todayCases.ts toFinish) never holds them. A detail no chip can give is typed on the case's own page, in its
 * log sheet (wrapUpFinishHref), and a case the Log cannot take never has the include check (wrapUpIncludable).
 * S-178 to S-180: an answer counts only while its case still asks that field (wrapUpLive); the Log applies answers to
 * the stored cases (wrapUpApply); a case that owes nothing shows the values it files (wrapUpValues, D-51).
 */

/** Days the wrap-up lists: today and the six days before it. */
export const WRAP_UP_DAYS = 7;

/** A wrap-up question: a log question with no pre-selected value, so a rules answer never reads as Suggested (D-51). */
export type WrapQuestion = Omit<LogQuestion, "suggested">;

export type WrapCard = {
  id: string;
  title: string;
  /** The first open question; absent when the case already owes nothing. */
  question?: WrapQuestion;
  /** U3.6: every open question, in LOG_ORDER (the card asks them all). */
  questions: WrapQuestion[];
  /** How many questions the case has open. */
  open: number;
  /**
   * S-179: the values the Log would file (anesthesia, ASA, age band, attending, site, category, as the confirmation rows
   * write them; S-189: and the procedure, airway, lines or monitoring while suggested); a suggestion carries `suggested`.
   */
  values: WrapValue[];
};

/** A case the wrap-up can offer: not the welcome sample (U3.7), not logged, not filed, not removed from the log (S-209). */
const openCase = (c: GasCase) => !isSample(c.draft) && isOpen(c);

/** The day's cases not yet logged or filed, oldest first (the order they were done); never the welcome sample. */
export function wrapUpCases(cases: readonly GasCase[], day: string): GasCase[] {
  return cases
    .filter((c) => openCase(c) && c.draft.date === day)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export type WrapDay = {
  day: string;
  /**
   * The section's word: "Today", "Yesterday", then the day as Today's title writes it ("Fri 18 Dec"), with the year only
   * outside today's ("Wed 30 Dec 2026" read on 2 Jan 2027), as dayTitleIn writes the other screens' days.
   */
  label: string;
  /** How many open cases the day holds (never 0: an empty day has no section). */
  count: number;
};

/** A day as the wrap-up names it: Today, Yesterday, then as dayTitleIn writes it (the year only outside today's). */
export function wrapUpDayLabel(day: string, today: string): string {
  if (day === today) return "Today";
  if (validCaseDate(today) && day === addDays(today, -1)) return "Yesterday";
  return dayTitleIn(day, today);
}

/** Whether a case's day is one the wrap-up lists: a valid day from six days before today through today. */
const inWindow = (day: string, today: string): boolean =>
  validCaseDate(day) &&
  validCaseDate(today) &&
  day <= today &&
  day >= addDays(today, -(WRAP_UP_DAYS - 1));

/**
 * U3.6: the wrap-up's sections, from the same filter as wrapUpCases: every day of the last seven (today back six days)
 * that holds an open case, newest first (Today, Yesterday, then older days). A day with no open case is not listed
 * (Today included), a case with no valid date is not a day, a case dated after today is not wrapped up (it has not been
 * done), and a case older than seven days is left to Today's "Log earlier cases" (rebase fix pass).
 */
export function wrapUpDays(cases: readonly GasCase[], today: string): WrapDay[] {
  const counts = new Map<string, number>();
  for (const c of cases)
    if (openCase(c) && inWindow(c.draft.date, today))
      counts.set(c.draft.date, (counts.get(c.draft.date) ?? 0) + 1);
  return [...counts.keys()]
    .sort()
    .reverse()
    .map((day) => ({ day, label: wrapUpDayLabel(day, today), count: counts.get(day) ?? 0 }));
}

/** U3.6: every case the sheet shows, in its order (newest day first, each day's cases in the order they were done). */
export const wrapUpOpen = (cases: readonly GasCase[], today: string): GasCase[] =>
  wrapUpDays(cases, today).flatMap((d) => wrapUpCases(cases, d.day));

/**
 * A log question as the wrap-up shows it: never a pre-selected (Suggested) value (D-51). U3.6 fix pass: the wrap-up has
 * no "Other", so a field with a fixed list (anesthesia type, age band, category, ASA, year) offers every value the form
 * accepts as a chip, the log question's own first (a block-only case must find "Peripheral nerve block" here, not pick
 * a wrong chip). A typed field (attending, site) keeps its known names and `allowOther`: the view says where to finish
 * a name that is not listed.
 */
function plain(q: LogQuestion): WrapQuestion {
  const out = { ...q } as LogQuestion & { suggestedPicked?: string[] };
  delete out.suggested;
  delete out.suggestedPicked;
  if (q.allowed) {
    out.options = [...q.options, ...q.allowed.filter((v) => !q.options.includes(v))];
    out.allowOther = false;
  }
  return out;
}

/** S-242: `all` (every case) and `today` give each card a title no other open case has: it is on every answer button. */
export function wrapUpCards(cases: readonly GasCase[], context: LogContext = {}, all = cases, today = localDate()): WrapCard[] {
  return cases.map((c) => {
    const qs = logQuestions(c, context).map(plain);
    const card: WrapCard = {
      id: c.id,
      title: caseTitle(c, all, today),
      questions: qs,
      open: qs.length,
      values: wrapUpValues(c),
    };
    if (qs[0]) card.question = qs[0];
    return card;
  });
}

export type WrapSection = WrapDay & { cards: WrapCard[] };

/** U3.6: the one scrolling list: a section per open day (wrapUpDays), each with its cards. */
export function wrapUpSections(
  cases: readonly GasCase[],
  today: string,
  context: LogContext = {},
): WrapSection[] {
  return wrapUpDays(cases, today).map((d) => ({
    ...d,
    cards: wrapUpCards(wrapUpCases(cases, d.day), context, cases, today),
  }));
}

/** U3.6: a section header, "Yesterday · 2". */
export const wrapUpHeader = (d: WrapDay): string => `${d.label} · ${d.count}`;

export type WrapAnswer = { field: LogField; values: string[] };

/** How an answer reads in a finished case's row: a bare number names its field ("ASA 2", "Year 3"). */
function answerText(field: LogField, value: string): string {
  if (field === "asa") return `ASA ${value}`;
  if (field === "yearInProgram") return `Year ${value}`;
  return value;
}

/**
 * U3.6 fix pass: a finished case folds to one row, the procedure then the answers chosen in the order asked
 * ("Cesarean · General", "Hernia repair · ASA 3 · Attending B"). A case that owed nothing is its procedure alone.
 */
export function wrapUpSummary(card: WrapCard, answers: readonly WrapAnswer[] = []): string {
  const picked = card.questions.flatMap((q) => {
    const values = answers.find((a) => a.field === q.field)?.values ?? [];
    return values.length ? [values.map((v) => answerText(q.field, v)).join(", ")] : [];
  });
  return [card.title, ...picked].join(" · ");
}

/**
 * U3.6 fix pass: whether a case shows as its one summary row: it owes nothing once its answers are applied (`ready`),
 * and the resident has not tapped the row to reopen it.
 */
export const wrapUpFolded = (
  id: string,
  ready: readonly string[],
  reopened: ReadonlySet<string>,
): boolean => ready.includes(id) && !reopened.has(id);

/**
 * U3.6 fix pass: which finished cases stay open after a chip tap. Anesthesia type takes every major technique (multi),
 * so its tap keeps the case open for the next technique (a GA + epidural case is not folded, and logged, as General
 * alone); the resident folds it with its row or by answering another question. Any single-choice answer folds it.
 */
export function wrapUpReopenAfter(
  reopened: ReadonlySet<string>,
  id: string,
  q: Pick<WrapQuestion, "multi">,
): ReadonlySet<string> {
  if (q.multi === reopened.has(id)) return reopened;
  const out = new Set(reopened);
  if (q.multi) out.add(id);
  else out.delete(id);
  return out;
}

/** The answers given for one case as a list (a single answer is a list of one). */
const answerList = (a: WrapAnswer | readonly WrapAnswer[] | undefined): WrapAnswer[] =>
  !a ? [] : Array.isArray(a) ? [...(a as readonly WrapAnswer[])] : [a as WrapAnswer];

/**
 * S-178: a case's answers to a field it asks now (logQuestions; the field set does not depend on the context). An answer
 * to a field set elsewhere since it was tapped is dropped: it neither changes the case nor marks it as seen.
 */
function liveAnswers(c: GasCase, a: WrapAnswer | readonly WrapAnswer[] | undefined): WrapAnswer[] {
  const list = answerList(a);
  if (!list.length) return list;
  const asked = new Set(logQuestions(c).map((q) => q.field));
  return list.filter((x) => asked.has(x.field));
}

/**
 * S-180: a case's answers applied in LOG_ORDER, whatever order they were tapped in. answerLogQuestion leaves a field
 * that is no longer open untouched, so applying them to the stored case as a write finds it never overwrites a value set
 * since the sheet was drawn.
 */
export function wrapUpApply(c: GasCase, list: readonly WrapAnswer[], now: Date): GasCase {
  return [...list]
    .sort((x, y) => LOG_ORDER.indexOf(x.field) - LOG_ORDER.indexOf(y.field))
    .reduce((acc, x) => answerLogQuestion(acc, x.field, x.values, now), c);
}

/**
 * The cases with the resident's answers applied, and which owe nothing now (`ready`). `skipped` are cases that still owe
 * a field (an unanswered or refused question); they stay open in the wrap-up. U3.6: a case may carry one answer per open
 * question; they are applied in LOG_ORDER, whatever order they were tapped in.
 * Rebase fix pass: `log` is what the one Log logs, the ready cases the resident has seen: answered here, or (a case
 * that owed nothing) checked in `included`. `unchecked` are ready cases that are neither; they stay open in the list.
 * S-178: only answers to a field the case still asks count (liveAnswers): a case answered, then given that field from
 * elsewhere, owes nothing and waits for its check like any other.
 */
export function wrapUpPlan(
  cases: readonly GasCase[],
  answers: Readonly<Record<string, WrapAnswer | readonly WrapAnswer[]>>,
  now: Date,
  included: ReadonlySet<string> = new Set(),
): { cases: GasCase[]; ready: string[]; skipped: string[]; log: string[]; unchecked: string[] } {
  const live = new Map(cases.map((c) => [c.id, liveAnswers(c, answers[c.id])]));
  const out = cases.map((c) => {
    const list = live.get(c.id) ?? [];
    return list.length ? wrapUpApply(c, list, now) : c;
  });
  const ready = out.filter(readyToLog).map((c) => c.id);
  const seen = (id: string) => included.has(id) || wrapUpAnswered(live.get(id));
  return {
    cases: out,
    ready,
    skipped: out.filter((c) => !readyToLog(c)).map((c) => c.id),
    log: ready.filter(seen),
    unchecked: ready.filter((id) => !seen(id)),
  };
}

/**
 * S-178: the answers the sheet still holds that count: those to a question its card asks now. An answer to a field the
 * card no longer asks, and every answer for a case with no card (logged, filed or deleted elsewhere), is dropped, so the
 * plan, the footer, the summaries and the sheet's unsaved-changes state all read the same answers.
 */
export function wrapUpLive(
  cards: readonly Pick<WrapCard, "id" | "questions">[],
  given: Readonly<Record<string, readonly WrapAnswer[]>>,
): Record<string, WrapAnswer[]> {
  const out: Record<string, WrapAnswer[]> = {};
  for (const card of cards) {
    const asked = new Set(card.questions.map((q) => q.field));
    const kept = (given[card.id] ?? []).filter((a) => asked.has(a.field));
    if (kept.length) out[card.id] = kept;
  }
  return out;
}

/** Whether the resident answered anything on a case (a chip holding a value): that case counts as seen. */
function wrapUpAnswered(a: WrapAnswer | readonly WrapAnswer[] | undefined): boolean {
  return answerList(a).some((x) => x.values.length > 0);
}

/**
 * Fix pass 5: whether a card is drawn as the include check: it asks nothing and the Log can take it (`ready`, from
 * wrapUpPlan). A card that asks nothing yet is not ready (a problem no question asks, such as a malformed case label:
 * readyToLog also needs no caseProblems) is never offered to the Log; it names its case page instead.
 */
export const wrapUpIncludable = (card: Pick<WrapCard, "id" | "questions">, ready: readonly string[]): boolean =>
  card.questions.length === 0 && ready.includes(card.id);

/**
 * Fix pass 5: where a detail no chip can give is typed: the case's own page (app/case/[id].tsx, which holds every
 * workspace case), with its log sheet open (`log=1`: CasePage opens LogFlow for a case not yet logged).
 */
export const wrapUpFinishHref = (id: string) => ({ pathname: "/case/[id]" as const, params: { id, log: "1" as const } });

/**
 * Fix pass 5: whether a card offers its case page: a question with no chip, a name that may not be listed, or (asking
 * nothing) a problem only the case page's log sheet can fix.
 */
export const wrapUpTypes = (card: Pick<WrapCard, "id" | "questions">, ready: readonly string[]): boolean =>
  card.questions.length === 0
    ? !ready.includes(card.id)
    : card.questions.some((q) => !q.options.length || q.allowOther);

/** Rebase fix pass: a case that owes nothing toggles in or out of the one Log with a tap on its check. */
export function wrapUpToggle(included: ReadonlySet<string>, id: string): ReadonlySet<string> {
  const out = new Set(included);
  if (out.has(id)) out.delete(id);
  else out.add(id);
  return out;
}

/** U3.6: the questions still open that a chip can answer (a typed field with no known name is finished elsewhere). */
export function wrapUpLeft(
  cards: readonly WrapCard[],
  answers: Readonly<Record<string, readonly WrapAnswer[]>>,
): number {
  return cards.reduce(
    (n, card) =>
      n +
      card.questions.filter(
        (q) =>
          q.options.length > 0 &&
          !answers[card.id]?.some((a) => a.field === q.field && a.values.length),
      ).length,
    0,
  );
}

/**
 * U3.6 fix pass (copy): the cases a chip can still move, those with a question a chip answers left unanswered. The
 * no-button footer names them ("Answer 6 questions to log 5 cases.").
 */
export function wrapUpOwing(
  cards: readonly WrapCard[],
  answers: Readonly<Record<string, readonly WrapAnswer[]>>,
): number {
  return cards.filter((card) => wrapUpLeft([card], answers) > 0).length;
}

const cases = (n: number) => `${n} ${n === 1 ? "case" : "cases"}`;
const questions = (n: number) => `${n} ${n === 1 ? "question" : "questions"}`;

/**
 * U3.6: the sheet's one footer. With a case ready it is the Log button, its count always in the label ("Log 5 cases"),
 * and a line naming what is left when some still owe an answer. With none ready it is no button: a plain line naming
 * what is left ("Answer 6 questions to log 5 cases."), or, when no chip can finish a case here, where they are finished.
 * Rebase fix pass: `ready` counts the cases the Log takes (plan.log); `unchecked` cases owe nothing and wait for their
 * check, and the line names them when no question is left. Fix pass (copy): this line is the one place that says to
 * check them (the row's hint only states "Owes nothing."); every line is one sentence with its object and a full stop,
 * and `owing` is how many cases the questions left would log (wrapUpOwing).
 */
export function wrapUpFooter(
  ready: number,
  left: number,
  unchecked = 0,
  owing = 0,
): { log?: string; note?: string } {
  const owesNothing = (n: number, tail: string) =>
    `Check the ${cases(n)} that ${n === 1 ? "owes" : "owe"} nothing to log ${n === 1 ? "it" : "them"}${tail}.`;
  if (ready > 0) {
    if (left > 0)
      return { log: `Log ${cases(ready)}`, note: `Answer ${left} more ${left === 1 ? "question" : "questions"} to log the rest.` };
    return unchecked > 0 ? { log: `Log ${cases(ready)}`, note: owesNothing(unchecked, " too") } : { log: `Log ${cases(ready)}` };
  }
  if (left > 0) return { note: `Answer ${questions(left)} to log ${owing > 0 ? cases(owing) : "them"}.` };
  if (unchecked > 0) return { note: owesNothing(unchecked, "") };
  return { note: "These cases need a detail typed in on their case page." };
}

/**
 * U3.6: what the wrap-up says after a log of `n` cases (every one dated today or earlier: filed from Ready to file now).
 * Fix pass 5: a case the Log skipped is not logged, so it is named where it still is, the wrap-up, never To finish.
 * S-238: `held` of the logged cases are looked for on the ACGME list first, so they are not in Ready to file.
 * S-178 fix pass 2: a case left out because it changed since the render is not `skipped` (wrapUpChangedSaid names it).
 */
export function wrapUpSaid(n: number, skipped: number, held = 0): string {
  const rest = skipped
    ? ` ${cases(skipped)} still ${skipped === 1 ? "needs a detail and stays" : "need a detail and stay"} in Wrap up.`
    : "";
  const check = held ? ` Check ${held === n ? "them" : held} on your ACGME list first.` : "";
  return `${n ? `Logged ${n}.${held === n ? "" : " File them from Ready to file."}${check}` : "Nothing logged."}${rest}`;
}
