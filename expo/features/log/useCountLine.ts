/**
 * S-007, F02: the count line on every log path (packet 007: "Count line and toast shown on every log path"). The Quick
 * Log save, hold-to-log and tally showed it; Today's hold, the day wrap-up, the case page and its log sheet, and the
 * Siri inbox did not. Each of those passes the log before and after its save and appends the line to its own message.
 */
import { useCallback } from "react";
import {
  caseStore,
  filingStore,
  startingTotalsStore,
  targetStore,
  usePreference,
  useStore,
  workspaceStore,
  asRead,
} from "../../services/data";
import { progressLog } from "../../content/cases";
import { logView } from "../../content/onboarding";
import type { AcgmeCase } from "../../content/acgme/caseModel";
import { countsRead, newMilestone } from "../../services/milestones";
import { countLine, joinsLater, newEntries } from "./logView";

export function useCountLine() {
  const { data: legacy } = useStore(caseStore);
  const { data: targets } = useStore(targetStore);
  // Read at the call below; used here so that it is loaded on a screen opened first from a link.
  useStore(startingTotalsStore);
  // B-18a: a student keeps a personal log with no ACGME minimums, so no path shows one (stranger review, run 144).
  const acgme = logView(usePreference("role")).acgme;
  return useCallback(
    (before: readonly AcgmeCase[], after: readonly AcgmeCase[]) => {
      if (!acgme) return null;
      // S-343: read at the call, since a save's page is newer than this render.
      const counting = (log: readonly AcgmeCase[]) =>
        progressLog(log, asRead(workspaceStore), asRead(filingStore));
      const start = { totals: startingTotalsStore.snapshot().data, filings: filingStore.snapshot().data };
      const line = countLine(legacy, counting(before), counting(after), targets, start);
      // S-735: a count that is not whole is not said; that a case counts once it is filed is no count.
      if (!countsRead()) return line === joinsLater(newEntries(before, after), start) ? line : null;
      return [newMilestone(before, after), line].filter(Boolean).join(". ") || null;
    },
    [acgme, legacy, targets],
  );
}

/** A message with the count line after it, when the save moved a count. */
export const withCount = (message: string, line: string | null) =>
  line ? `${message} ${line}.` : message;
