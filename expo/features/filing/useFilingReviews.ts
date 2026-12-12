import { useMemo } from "react";
import { requiredReviews } from "../../content/acgme/batch";
import { useStore, workspaceStore } from "../../services/data";

/** null means we cannot yet tell whether the log contains placeholders. */
export function useFilingReviews() {
  const { loaded, error, data } = useStore(workspaceStore);
  return useMemo(
    () => (loaded && !error ? requiredReviews(data) : null),
    [loaded, error, data],
  );
}
