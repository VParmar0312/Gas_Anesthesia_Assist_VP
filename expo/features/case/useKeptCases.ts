import { useSyncExternalStore } from "react";
import type { GasCase } from "../../content/caseWorkspace";
import { caseDeletes } from "./CaseHistory";

/** S-635: the cases without those being deleted, so nothing is added to one while its Undo runs. After Undo it is back. */
export function useKeptCases(cases: GasCase[]): GasCase[] {
  useSyncExternalStore(caseDeletes.subscribe, caseDeletes.snapshot, caseDeletes.snapshot);
  return cases.filter((c) => !caseDeletes.isPending(c.id));
}
