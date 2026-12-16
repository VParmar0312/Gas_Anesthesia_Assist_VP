/**
 * S-007, F02: the count line on every log path (packet 007: "Count line and toast shown on every log path"). The Quick
 * Log save, hold-to-log and tally showed it; Today's hold, the day wrap-up, the case page and its log sheet, and the
 * Siri inbox did not. Each of those passes the log before and after its save and appends the line to its own message.
 */
import { useCallback } from "react";
import { caseStore, targetStore, useStore } from "../../services/data";
import type { AcgmeCase } from "../../content/acgme/caseModel";
import { countLine } from "./logView";

export function useCountLine() {
  const { data: legacy } = useStore(caseStore);
  const { data: targets } = useStore(targetStore);
  return useCallback(
    (before: readonly AcgmeCase[], after: readonly AcgmeCase[]) =>
      countLine(legacy, before, after, targets),
    [legacy, targets],
  );
}

/** A message with the count line after it, when the save moved a count. */
export const withCount = (message: string, line: string | null) =>
  line ? `${message} ${line}.` : message;
