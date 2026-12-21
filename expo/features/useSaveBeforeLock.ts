/**
 * S-181: save what is being typed before the lock covers it. The app lock (features/AppLock.tsx) turns `hidden` on as
 * Gas leaves the front and `locked` on when it returns after the timeout; either one swaps a <Private> block for its
 * fallback, which unmounts the focused field without calling its onBlur, so a draft saved only on blur was never
 * saved, and was lost if iOS ended Gas in the background or the screen was left after unlock. `flush` runs once on the
 * rising edge of `locked || hidden`, after the render that hid the field; it renders nothing. The latest `flush` is
 * read from a ref kept current after each render, as useAppLock keeps its setting. The web has no lock, so on the web
 * this never fires.
 */
import React from "react";
import { useLock } from "./AppLock";

export function useSaveBeforeLock(flush: () => void): void {
  const { locked, hidden } = useLock();
  const covered = locked || hidden;
  const flushRef = React.useRef(flush);
  React.useLayoutEffect(() => {
    flushRef.current = flush;
  });
  const wasCovered = React.useRef(covered);
  React.useEffect(() => {
    if (covered && !wasCovered.current) flushRef.current();
    wasCovered.current = covered;
  }, [covered]);
}
