import { useIsFocused } from "expo-router";
import { useEffect } from "react";
import { typedSheets } from "../services/typedSheets";

/**
 * S-834 (D-153): counts a sheet that `holds` typed text while its page is in front. Under a page opened over it (Crisis, from
 * the drawn sheet's bar) it stays mounted and is not drawn (GuardedModal), and then hides nothing.
 */
export function useTypedOnScreen(holds: boolean) {
  const typed = useIsFocused() && holds;
  useEffect(() => (typed ? typedSheets.hold() : undefined), [typed]);
}
