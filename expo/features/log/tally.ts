import type { AcgmeCase } from "../../content/acgme/caseModel";
import { uniqueCaseId } from "../../content/acgme/caseModel";
import {
  canSave,
  draftFromCase,
  mostRecent,
} from "../../content/acgme/quickLog";

/** S-007 (06-FEATURES F16): Repeat last × N, capped so a slip of the thumb cannot log a day's worth of cases. */
export const TALLY_CAP = 10;

export const clampTally = (n: number) =>
  Math.max(1, Math.min(TALLY_CAP, Number.isFinite(n) ? Math.floor(n) : 1));

/**
 * N copies of the most recent case, each with its own case ID and today's date (D-08: the private note, links and
 * unconfirmed items are not copied). Undefined when there is no last case or the copy is incomplete, so the caller
 * opens the confirm card instead of logging a batch of incomplete cases.
 */
export function tallyRepeat(
  cases: readonly AcgmeCase[],
  n: number,
  today: string,
  random?: () => number,
): AcgmeCase[] | undefined {
  const last = mostRecent([...cases]);
  if (!last) return undefined;
  const taken = new Set(cases.map((c) => c.caseId));
  const out: AcgmeCase[] = [];
  for (let i = 0; i < clampTally(n); i++) {
    const copy = draftFromCase(last, today, random);
    copy.caseId = uniqueCaseId(taken, random);
    if (!canSave(copy)) return undefined;
    taken.add(copy.caseId);
    out.push(copy);
  }
  return out;
}

/** Undo for a batch: removes exactly the cases it added, by case ID, and nothing logged since. */
export const withoutBatch = (
  cases: readonly AcgmeCase[],
  batch: readonly AcgmeCase[],
) => {
  const ids = new Set(batch.map((c) => c.caseId));
  return cases.filter((c) => !ids.has(c.caseId));
};
