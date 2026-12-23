import { type FilingState, isByWord, isHeld } from "../../content/acgme/filingStatus";
import { suggestedFields, type GasCase } from "../../content/caseWorkspace";
import { setAside } from "../../content/logFlow";
import { wrapUpApply, type WrapAnswer } from "./wrapUpModel";
import { wrapUpValues } from "./wrapUpValues";

/**
 * S-180: the one Log's first write. The answers go on each case as the store holds it when this write runs (wrapUpApply
 * leaves a field that is no longer open as it is), never a render snapshot. A case with no answers is left as it is.
 * Kept apart from wrapUpModel.ts and WrapUp.tsx, which are at the features/log 400-line cap.
 */
export function wrapUpWrite(
  cases: readonly GasCase[],
  answers: Readonly<Record<string, readonly WrapAnswer[]>>,
  now: Date,
): GasCase[] {
  return cases.map((c) => {
    const list = answers[c.id];
    return list?.length ? wrapUpApply(c, list, now) : c;
  });
}

/** What a case would be filed with, as the sheet compares it: each value with its Suggested mark, every suggested field. */
const filedAs = (c: GasCase): string =>
  JSON.stringify([
    wrapUpValues(c).map((r) => [r.field, r.value, !!r.missing, !!r.suggested]),
    [...suggestedFields(c)].sort(),
  ]);

/**
 * S-178 fix pass 2 (lead review): the Log's `keep` for saveToLog, built from the cases as this render drew them with the
 * answers applied (wrapUpPlan's `cases`). saveToLog asks it of each case inside its own queue, so a write that lands
 * after the sheet was drawn, even between the answers' write and the log, is seen. A case whose values or suggested
 * fields differ from the drawn copy (a build that filled a blank category with a suggestion, an answered field filled
 * since) is left out: it is not logged, stays in the wrap-up and comes back with its values on screen. This holds for an
 * answered case and for a checked one alike. A case the render did not draw is never kept.
 */
export function wrapUpKeep(drawn: readonly GasCase[]): (c: GasCase) => boolean {
  const seen = new Map(drawn.map((c) => [c.id, filedAs(c)]));
  // S-209, S-244: a case removed from the log, or marked not theirs, since the sheet was drawn is never logged by it.
  return (c) => seen.get(c.id) === filedAs(c) && !setAside(c);
}

/** S-238: how many of the cases just logged are held: looked for on the ACGME list before filing. */
export const wrapUpHeld = (
  cases: GasCase[],
  log: string[],
  left: string[],
  states: Record<string, FilingState>,
): number =>
  cases.filter((c) => {
    const s = states[c.draft.caseId];
    return log.includes(c.id) && !left.includes(c.id) && (isHeld(s) || isByWord(s));
  }).length;
