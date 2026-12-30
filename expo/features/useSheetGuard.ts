import { useCallback, useEffect, useState } from "react";
import { usePreventRemove } from "expo-router";

/** Longer than any leave takes to start; the sheet is gone by then, or it never left. */
const REARM_MS = 1_000;

/**
 * S-836 (3), T-C3.6a: the guard of a native sheet's draft. What it returns lets the route go for one leave (Crisis, a link,
 * Discard). The router leaves the guard off for good after that, so a sheet whose leave was not carried out lost its draft at
 * the next pull down without a word. Here it is on again a second later.
 */
export function useSheetGuard(prevent: boolean, onBlocked: () => void): () => void {
  const [letGo, setLetGo] = useState(false);
  const allow = usePreventRemove(prevent && !letGo, onBlocked);
  useEffect(() => {
    if (!letGo) return;
    const timer = setTimeout(() => setLetGo(false), REARM_MS);
    return () => clearTimeout(timer);
  }, [letGo]);
  return useCallback(() => {
    allow();
    setLetGo(true);
  }, [allow]);
}
