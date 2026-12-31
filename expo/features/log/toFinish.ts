import type { AcgmeCase } from "../../content/acgme/caseModel";
import { asGiven, caseProblems, FINISH } from "../../content/acgme/caseModel";
import { isSample } from "../../content/sample";
import { CHECK_EMERGENCY, confirmAsks, type GasCase } from "../../content/caseWorkspace";
import {
  answerLogQuestion,
  logQuestions,
  type LogContext,
  type LogField,
} from "../../content/logQuestions";

/**
 * S-007 (packet 007): the Log tab's To finish rows. A case saved to finish later owes one or more ACGME fields; when it
 * owes exactly one and that question has choices, the row shows them as chips and one tap completes the case where it
 * stands, without opening it. The questions are packet 005's (content/logQuestions.ts), so the options are values the
 * ACGME form accepts or names the resident has used before; Gas never guesses a field (E-27, D-22).
 */
export type FinishRow = {
  caseId: string;
  /** Owed fields in words, as caseProblems names them. */
  missing: string[];
  /** The one question a tap can answer; absent when more than one field is owed or no choice can be offered. */
  field?: LogField;
  question?: string;
  /** The chips, the suggested value first. */
  options: string[];
};

// logQuestions reads a workspace case; a logged draft has no workspace around it, so it gets a bare shell (no asks, no
// checklist). Only `draft` and `asks` are read.
const shell = (draft: AcgmeCase): GasCase => ({
  id: draft.caseId,
  createdAt: "",
  updatedAt: "",
  setupIds: [],
  draft,
  checklist: [],
  history: [],
  status: "done",
});

/**
 * A case is to finish when it was saved with fields owed ("Finish: …", asUnfinished) and still owes them. U3.7
 * (S-083): never the welcome sample. S-452, S-456: nor one with any other note, such as an import's; the confirm sheet
 * settles that whole.
 */
export const isToFinish = (c: AcgmeCase) =>
  !isSample(c) &&
  !!c.reconcile?.length &&
  c.reconcile.every((r) => r.startsWith(FINISH)) &&
  caseProblems(asGiven(c)).length > 0;

/** S-459: the case's page asks the class and then Emergency. One tap answers one of them, so the case has no chips and is opened. */
export const asksEmergencyToo = (pages: readonly GasCase[], label: string | undefined): boolean =>
  pages.some((p) => p.draft.caseId === label && p.asks?.some((a) => a.question === CHECK_EMERGENCY));

export function finishRow(stored: AcgmeCase, context: LogContext = {}): FinishRow {
  const c = asGiven(stored);
  const missing = caseProblems(c);
  const qs = logQuestions(shell(c), context);
  const q = missing.length === 1 && qs.length === 1 ? qs[0] : undefined;
  if (!q || !q.options.length)
    return { caseId: c.caseId, missing, options: [] };
  const options = q.suggested
    ? [q.suggested, ...q.options.filter((o) => o !== q.suggested)]
    : q.options;
  return {
    caseId: c.caseId,
    missing,
    field: q.field,
    question: q.question,
    options,
  };
}

/**
 * The one-tap answer. Returns the completed case, with its "Finish" note cleared, or undefined when the answer does not
 * complete it (a value the form refuses, or other fields still owed); the caller then leaves the case as it was.
 */
export function finishWith(
  stored: AcgmeCase,
  field: LogField,
  value: string,
  now: Date,
): AcgmeCase | undefined {
  const c = asGiven(stored);
  // S-456: asked as its page asks it, so a class typed with an E ("asa 4E") turns Emergency on here too.
  const asked = field === "asa" ? { ...shell(c), asks: confirmAsks(["asa"]) } : shell(c);
  const answered = answerLogQuestion(asked, field, [value], now).draft;
  if (answered === c || caseProblems(answered).length) return undefined;
  const reconcile = (answered.reconcile ?? []).filter(
    (r) => !r.startsWith(FINISH),
  );
  const done = { ...answered } as AcgmeCase;
  if (reconcile.length) done.reconcile = reconcile;
  else delete done.reconcile;
  return done;
}
