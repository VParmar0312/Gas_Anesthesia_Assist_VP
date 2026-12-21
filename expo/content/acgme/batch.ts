/**
 * D-26: batch filing (ADR-001 §3.1, §3.9). "Ready to file" holds every complete case that is not yet submitted or
 * filed, oldest first. A batch walks it one case at a time: "Filing 2 of 5"; the next case loads only after the
 * current one is confirmed on the list or skipped. A skipped case stays ready for the next batch. Pure logic; the
 * screen drives it with the fill, match card, submit and list-read messages.
 */
import { AcgmeCase, caseProblems, needsConfirming } from "./caseModel";
import { FilingState } from "./filingStatus";
import { isSample } from "../sample";
import { localDate } from "../serviceDay";

import { type GasCase, openRequiredAsks } from "../caseWorkspace";

// Do not rely on loggedAt. The log can reach disk just before the workspace
// marker. Even then, plausible ASA and age defaults still need confirmation.
export type Reviews = ReadonlyMap<string, string>;
export function requiredReviews(workspace: GasCase[]): Reviews {
  const result = new Map<string, string>();
  for (const c of workspace)
    if (openRequiredAsks(c).length) result.set(c.draft.caseId, c.id);
  return result;
}

export function needsReview(c: AcgmeCase, reviews?: Reviews) {
  return needsConfirming(c).length > 0 || !!reviews?.has(c.caseId);
}

/**
 * S-163 (owner item GAS2-S3-2): a case dated after `today` (YYYY-MM-DD, the phone's local day) is not offered for
 * filing until its day comes. It stays logged and the D-88 counts are unchanged; only filing waits.
 */
export const notYetFileable = (c: AcgmeCase, today: string) => c.date > today;

/**
 * Ready to file: complete, dated today or earlier (S-163), and not submitted, filed or changed since filing; oldest
 * first, then save order. U3.7 (S-083): never the welcome sample, so it is not in File now, Submit all, the badge, the
 * reminder or the review. `today` defaults to the phone's clock; a caller that already holds a day passes it.
 */
export function readyToFile(
  cases: AcgmeCase[],
  states: Record<string, FilingState>,
  reviews?: Reviews,
  today: string = localDate(),
): AcgmeCase[] {
  return cases
    .map((c, i) => ({ c, i }))
    .filter(({ c }) => {
      const s = states[c.caseId]?.status ?? "ready";
      return (
        !isSample(c) &&
        !notYetFileable(c, today) &&
        (s === "ready" || s === "draft") &&
        !needsReview(c, reviews) &&
        caseProblems(c).length === 0
      );
    })
    .sort((a, b) => a.c.date.localeCompare(b.c.date) || a.i - b.i)
    .map(({ c }) => c);
}

/**
 * U3.3 (S-005, S-102): whether this one case can go to the filing screen now. The same test the Quick Log's "File now"
 * makes: the filing receipts and the review list are both known (`reviews` is null until the workspace loads), and the
 * case is in Ready to file, so a submitted, filed or changed case (ADR-001: never re-entered) and a case that needs
 * review are not. S-163: nor is a case dated after `today`.
 */
export function canFileNow(
  row: AcgmeCase | undefined,
  states: Record<string, FilingState>,
  reviews: Reviews | null | undefined,
  today: string = localDate(),
): boolean {
  return (
    !!row && !!reviews && readyToFile([row], states, reviews, today).length === 1
  );
}

export type Batch = {
  queue: string[];
  at: number;
  filed: string[];
  skipped: string[];
  /** Submitted but not seen on the list yet; "Check again" re-reads the list. */
  unconfirmed: string[];
};

export const startBatch = (caseIds: string[]): Batch => ({
  queue: [...new Set(caseIds)],
  at: 0,
  filed: [],
  skipped: [],
  unconfirmed: [],
});

export const current = (b: Batch): string | undefined => b.queue[b.at];
export const finished = (b: Batch) => b.at >= b.queue.length;

/** "Filing 2 of 5", or the end-of-batch summary. */
export function progressLabel(b: Batch): string {
  if (!finished(b)) return `Filing ${b.at + 1} of ${b.queue.length}`;
  const parts = [`${b.filed.length} filed`];
  if (b.unconfirmed.length)
    parts.push(`${b.unconfirmed.length} submitted, not confirmed`);
  if (b.skipped.length) parts.push(`${b.skipped.length} skipped`);
  return parts.join(" · ");
}

/** Move on from the current case with its outcome. Any other case id is ignored (a stale message). */
export function advance(
  b: Batch,
  caseId: string,
  outcome: "filed" | "skipped" | "unconfirmed",
): Batch {
  if (current(b) !== caseId) return b;
  const key =
    outcome === "filed"
      ? "filed"
      : outcome === "skipped"
        ? "skipped"
        : "unconfirmed";
  return { ...b, at: b.at + 1, [key]: [...b[key], caseId] };
}

/** A later list read found a case that was submitted but not confirmed during the batch. */
export function confirmLater(b: Batch, caseId: string): Batch {
  if (!b.unconfirmed.includes(caseId)) return b;
  return {
    ...b,
    unconfirmed: b.unconfirmed.filter((id) => id !== caseId),
    filed: [...b.filed, caseId],
  };
}
