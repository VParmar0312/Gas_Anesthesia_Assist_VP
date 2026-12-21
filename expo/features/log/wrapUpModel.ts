import type { GasCase } from "../../content/caseWorkspace";
import { isSample } from "../../content/sample";
import {
  answerLogQuestion,
  logQuestions,
  readyToLog,
  type LogContext,
  type LogField,
  type LogQuestion,
} from "../../content/logQuestions";

/**
 * S-007 (06-FEATURES F09): the day wrap-up. One sheet, one card per case done today and not yet logged, each with its
 * single open question; "Log all (n)" then logs every case that owes nothing. A case still owing a field after the
 * resident's answers is skipped and named, never guessed (D-22); filing stays the resident's tap (D-13, D-49).
 */
export type WrapCard = {
  id: string;
  title: string;
  /** The first open question; absent when the case already owes nothing. */
  question?: LogQuestion;
  /** How many questions the case has open; more than one means the card cannot finish it alone. */
  open: number;
};

/** Today's cases not yet logged or filed, oldest first (the order they were done); never the welcome sample (U3.7). */
export function wrapUpCases(
  cases: readonly GasCase[],
  today: string,
): GasCase[] {
  return cases
    .filter(
      (c) =>
        !isSample(c.draft) &&
        !c.loggedAt &&
        !c.filedAt &&
        c.draft.date === today,
    )
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export function wrapUpCards(
  cases: readonly GasCase[],
  context: LogContext = {},
): WrapCard[] {
  return cases.map((c) => {
    const qs = logQuestions(c, context);
    const card: WrapCard = {
      id: c.id,
      title: c.draft.procedure?.trim() || "Case",
      open: qs.length,
    };
    if (qs[0]) card.question = qs[0];
    return card;
  });
}

export type WrapAnswer = { field: LogField; values: string[] };

/**
 * The cases with the resident's answers applied, and which can be logged now. `skipped` are cases that still owe a
 * field (an unanswered or refused question, or a second question); they stay under To finish.
 */
export function wrapUpPlan(
  cases: readonly GasCase[],
  answers: Readonly<Record<string, WrapAnswer>>,
  now: Date,
): { cases: GasCase[]; ready: string[]; skipped: string[] } {
  const out = cases.map((c) => {
    const a = answers[c.id];
    return a ? answerLogQuestion(c, a.field, a.values, now) : c;
  });
  return {
    cases: out,
    ready: out.filter(readyToLog).map((c) => c.id),
    skipped: out.filter((c) => !readyToLog(c)).map((c) => c.id),
  };
}
