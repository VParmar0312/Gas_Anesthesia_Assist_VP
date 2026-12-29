import { useCallback, useLayoutEffect, useRef } from "react";
import { spot } from "../../utils/tapGuard";

/**
 * S-409 to S-414: for a control its own tap can take off the screen (Delete, Undo, Confirm): when it goes, whatever
 * takes its place ignores the second tap of a bounce (utils/tapGuard.ts `spot`). Give the result to onPressIn.
 */
export function useLeaveGuard(): () => void {
  const pressed = useRef<ReturnType<typeof spot.last>>(null);
  useLayoutEffect(
    () => () => {
      if (pressed.current) spot.changed(pressed.current);
    },
    [],
  );
  return useCallback(() => {
    pressed.current = spot.last();
  }, []);
}
