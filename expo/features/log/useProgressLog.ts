import { useMemo } from "react";
import { progressLog } from "../../content/cases";
import type { Start } from "../../content/acgme/startingTotals";
import { addDays, localDate } from "../../content/serviceDay";
import { mayBeDated, mayBeFiledSince, missingFrom, type Unread } from "../../content/storedCase";
import { notCounted } from "../../content/storeHealth";
import { weekOf } from "../../content/week";
import {
  acgmeCaseStore,
  caseStore,
  filingStore,
  preferencesStore,
  startingTotalsStore,
  targetStore,
  trashStore,
  useCaseProblems,
  useStore,
  useStoreSelect,
  workspaceStore,
} from "../../services/data";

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

const failed = (s: { error: string | null }) => !!s.error;
/**
 * S-734, S-735, S-738: what cannot be counted. A list that could not be read is empty here, and its 0 is no count: `log`
 * the case log, `older` the one of v1.0.0, `logs` either, `minimums` with ACGME's totals, `pace` with the residency start. ACGME's totals and the cases filed since
 * add up only with the filing status (S-787). \`targets\` the resident's own, without which ACGME's stand. \`short\` (S-739) is said beside
 * a count when only some cases could not be read: not for one that is counted all the same (S-791). The next four are the same
 * beside a count of some days alone: `week` this week's cases, `weeks` last week's with them, `filed` this week's and those filed in
 * it, `next` the seven days to come.
 */
export function useUnread() {
  const log = useStoreSelect(acgmeCaseStore, failed);
  const older = useStoreSelect(caseStore, failed);
  const totals = useStoreSelect(startingTotalsStore, failed);
  const typed = useStoreSelect(startingTotalsStore, (s) => !!s.data);
  const filings = useStoreSelect(filingStore, failed);
  const targets = useStoreSelect(targetStore, failed);
  const prefs = useStoreSelect(preferencesStore, failed);
  const { unread } = useCaseProblems();
  const logs = log || older;
  const minimums = logs || totals || (typed && filings);
  const rows = useStoreSelect(acgmeCaseStore, (s) => s.data);
  const trash = useStoreSelect(trashStore, (s) => s.data);
  const filing = useStoreSelect(filingStore, (s) => s.data);
  const missing = useMemo(() => missingFrom(unread, { log: rows, trash, filing }), [unread, rows, trash, filing]);
  const today = localDate(new Date());
  const { start, end } = weekOf(today);
  const say = (of: (u: Unread) => boolean) => (log ? "" : notCounted(missing.filter(of).length));
  const thisWeek = (u: Unread) => mayBeDated(u, start, end);
  return {
    log,
    older,
    logs,
    minimums,
    targets,
    pace: minimums || prefs,
    short: say(() => true),
    week: say(thisWeek),
    weeks: say((u) => mayBeDated(u, addDays(start, -7), end)),
    filed: say((u) => thisWeek(u) || mayBeFiledSince(u, start)),
    next: say((u) => mayBeDated(u, today, addDays(today, 7))),
  };
}
