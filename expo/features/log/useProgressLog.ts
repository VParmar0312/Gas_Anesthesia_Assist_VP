import { useMemo } from "react";
import { progressLog } from "../../content/cases";
import { acgmeCaseStore, filingStore, useStore, workspaceStore } from "../../services/data";

/** S-343: the case log as Progress counts it (content/cases.ts progressLog), for every screen that shows a count. */
export function useProgressLog() {
  const { data: log } = useStore(acgmeCaseStore);
  const pages = useStore(workspaceStore);
  const filings = useStore(filingStore);
  return useMemo(() => progressLog(log, pages, filings), [log, pages, filings]);
}
