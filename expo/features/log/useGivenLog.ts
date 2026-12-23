import { useMemo } from "react";
import { givenCases, unsureCases } from "../../content/caseWorkspace";
import { storageText } from "../../content/storeHealth";
import { acgmeCaseStore, caseRecords, useStore, workspaceStore } from "../../services/data";

/**
 * S-376, S-377: the case log as it is shown, copied and exported: each case with only the answers it was given. The
 * questions still open are on the case pages, so until those can be read no ASA class or age band is known. What is
 * written back starts from the stored row, never from these. `exported` is the log for a file: while the pages cannot be
 * read it keeps the stored values and notes the ones that may not have been answered.
 */
export function useGivenLog() {
  const { data: log } = useStore(acgmeCaseStore);
  const { data: pages, loaded, error } = useStore(workspaceStore);
  const known = loaded && !error;
  const given = useMemo(() => givenCases(log, known ? pages : undefined), [log, known, pages]);
  const exported = useMemo(() => (known ? given : unsureCases(log)), [log, known, given]);
  return { given, exported, pages, pagesLoaded: loaded };
}

/** S-347: no file is made while the case log cannot be read, so an empty one never passes for a copy. Gives the reason. */
export function mustReadLog() {
  if (acgmeCaseStore.snapshot().error) throw Error(storageText(["case log"], caseRecords.problems())!);
}
