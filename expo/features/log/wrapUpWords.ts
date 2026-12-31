import type { LogField } from "../../content/logQuestions";
import type { WrapAnswer, WrapCard, WrapDay } from "./wrapUpModel";

/**
 * The words of the wrap-up: a day's header, a finished case's row, the footer and what is said after a log. Kept apart
 * from wrapUpModel.ts, which re-exports them, so both files stay under the features/log 400-line cap (T-C3.2).
 */

/** U3.6: a section header, "Yesterday · 2". */
export const wrapUpHeader = (d: WrapDay): string => `${d.label} · ${d.count}`;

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

const cases = (n: number) => `${n} ${n === 1 ? "case" : "cases"}`;
const questions = (n: number) => `${n} ${n === 1 ? "question" : "questions"}`;

/**
 * U3.6: the sheet's one footer. With a case ready it is the Log button, its count always in the label ("Log 5 cases"),
 * and a line naming what is left when some still owe an answer. With none ready it is no button: a plain line naming
 * what is left ("Answer 6 questions to log 5 cases."), or, when no chip can finish a case here, where they are finished.
 * Rebase fix pass: `ready` counts the cases the Log takes (plan.log); `unchecked` cases owe nothing and wait for their
 * check, and the line names them when no question is left. Fix pass (copy): this line is the one place that says to
 * check them (the row's hint only states "Owes nothing."); every line is one sentence with its object and a full stop,
 * and `owing` is how many cases the questions left would log (wrapUpOwing). S-888 (93): `open` is how many cases the sheet shows.
 */
export function wrapUpFooter(
  ready: number,
  left: number,
  unchecked = 0,
  owing = 0,
  open = 2,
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
  return { note: open === 1 ? "This case needs a detail typed in on its case page." : "These cases need a detail typed in on their case page." };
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
  const all = n === 1 ? "it" : "them";
  const check = held ? ` Check ${held === n ? all : held} on your ACGME list first.` : "";
  return `${n ? `Logged ${n}.${held === n ? "" : ` File ${all} from Ready to file.`}${check}` : "Nothing logged."}${rest}`;
}
