import type { Store } from "./store";
import { logCases, type LogResult } from "../content/caseNow";
import type { GasCase } from "../content/caseWorkspace";
import type { AcgmeCase } from "../content/acgme/caseModel";

/**
 * Acquire the workspace queue first, then the log queue. Never write a render snapshot.
 * If the second disk write fails the preparation is still open. Retry finds the saved
 * caseId in the log and finishes the marker without appending another copy.
 */
export async function saveToLog(
  workspace: Store<GasCase[]>,
  log: Store<AcgmeCase[]>,
  ids: string[],
  now: Date,
  intent: "ready" | "finish-later",
  keep?: (c: GasCase) => boolean,
) {
  let result: LogResult | undefined;
  // S-178 fix pass 2: the ids `keep` refused under this queue (a case changed since the caller drew it); not logged.
  let left: string[] = [];
  // S-007 (stranger review, run 144): the log as this write found it, so a count line compares against what was
  // stored, not a render snapshot that may not have loaded yet.
  let before: AcgmeCase[] = [];
  await workspace.updateAfter(async (cases) => {
    // Asked of each case as stored now, so a write queued after the caller's render is seen. An id with no case
    // passes, as before (logCases skips it).
    left = keep ? ids.filter((id) => cases.some((c) => c.id === id && !keep(c))) : [];
    const take = ids.filter((id) => !left.includes(id));
    await log.update((current) => {
      before = current;
      result = logCases(cases, current, take, now);
      // Re-evaluate under both queues. An edit or cleanup can make a required
      // field missing after the confirmation card was drawn. Abort the whole batch.
      if (intent !== "finish-later" && result.owed.length)
        throw Error(
          "Some details are missing. Review the case or choose Finish later.",
        );
      return result.log;
    });
    return result!.cases;
  });
  return { ...result!, before, left };
}

/** Only copy explicitly edited fields. A more recent unrelated log edit must survive. */
export function editCaseFields(
  workspace: Store<GasCase[]>,
  log: Store<AcgmeCase[]>,
  id: string,
  change: (c: GasCase) => GasCase,
  fields: string[],
) {
  return workspace.updateAfter(async (cases) => {
    const c = cases.find((x) => x.id === id);
    if (!c) return cases;
    const next = change(c);
    if (next === c) return cases;
    if (c.loggedAt && !c.filedAt) {
      const patch = Object.fromEntries(
        Object.entries(next.draft).filter(([key]) => fields.includes(key)),
      );
      await log.update((rows) =>
        rows.map((r) =>
          r.caseId === c.draft.caseId ? ({ ...r, ...patch } as AcgmeCase) : r,
        ),
      );
    }
    return cases.map((x) => (x === c ? next : x));
  });
}
