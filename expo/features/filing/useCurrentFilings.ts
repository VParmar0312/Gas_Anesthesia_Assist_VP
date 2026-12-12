import { useMemo } from "react";
import { currentFilings } from "../../content/acgme/currentFilings";
import { acgmeCaseStore, filingStore, useStore } from "../../services/data";

export function useCurrentFilings() {
  const log = useStore(acgmeCaseStore);
  const filing = useStore(filingStore);
  const data = useMemo(
    () => currentFilings(log.data, filing.data),
    [log.data, filing.data],
  );
  return {
    ...filing,
    data,
    loaded: log.loaded && filing.loaded,
    error: log.error ?? filing.error,
  };
}
