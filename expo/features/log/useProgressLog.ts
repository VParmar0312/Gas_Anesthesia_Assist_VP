import { useMemo } from "react";
import { progressLog } from "../../content/cases";
import type { Start } from "../../content/acgme/startingTotals";
import { acgmeCaseStore, filingStore, startingTotalsStore, useStore, workspaceStore } from "../../services/data";

/** S-343: the case log as Progress counts it (content/cases.ts progressLog), for every screen that shows a count. */
export function useProgressLog() {
  const { data: log } = useStore(acgmeCaseStore);
  const pages = useStore(workspaceStore);
  const filings = useStore(filingStore);
  return useMemo(() => progressLog(log, pages, filings), [log, pages, filings]);
}

/** S-354: ACGME's totals the resident typed, for deriveRequirements on every screen that shows a count. */
export function useStart(): Start {
  const { data: totals } = useStore(startingTotalsStore);
  const { data: filings } = useStore(filingStore);
  return useMemo(() => ({ totals, filings }), [totals, filings]);
}
