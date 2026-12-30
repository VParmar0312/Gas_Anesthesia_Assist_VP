import { useCallback, useContext, useLayoutEffect, useRef } from "react";
import { spot } from "../../utils/tapGuard";
import { Leaving } from "./Pressable";

/**
 * S-409 to S-414: for a control its own tap can take off the screen (Delete, Undo, Confirm): when it goes, whatever
 * takes its place ignores the second tap of a bounce (utils/tapGuard.ts `spot`). Give the result to onPressIn.
 *
 * C3.4: what leaves by a motion is still drawn for 120 ms (components/ui/Motion.tsx). The guard is told as it starts to
 * leave: the second tap comes in that time, and would by then be the last one, for which nothing was refused.
 */
export function useLeaveGuard(): () => void {
  const pressed = useRef<ReturnType<typeof spot.last>>(null);
  const leaving = useContext(Leaving);
  useLayoutEffect(() => {
    if (!leaving || !pressed.current) return;
    spot.changed(pressed.current);
    pressed.current = null;
  }, [leaving]);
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

/** C3.5: whether this is drawn inside something on its way out, for a control that is no press (a swiped row). */
export const useIsLeaving = (): boolean => useContext(Leaving);
