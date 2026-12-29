import { useEffect, useState } from "react";

/**
 * C2.4: a screen that waits for its store draws its title alone for the first 150 ms, then the shape of what is coming for
 * at least 400 ms, so a quick read shows no flash of bars and a slower one no flicker.
 */
export const SKELETON_AFTER_MS = 150;
export const SKELETON_LEAST_MS = 400;

/** True from `ms` after the first draw on. */
export function useAfter(ms: number): boolean {
  const [past, setPast] = useState(ms <= 0);
  useEffect(() => {
    if (past) return;
    const id = setTimeout(() => setPast(true), ms);
    return () => clearTimeout(id);
  }, [past, ms]);
  return past;
}

/**
 * Whether a screen may draw its content: at once when its store is loaded, or is within 150 ms; otherwise once it is loaded
 * and its ScreenSkeleton has had its 400 ms. Only for the screens that draw a ScreenSkeleton: Today, Plan and the crisis
 * pages never wait for it.
 */
export function useLoadingHold(loaded: boolean): boolean {
  const [held, setHeld] = useState(false);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (loaded || shown) return;
    const id = setTimeout(() => {
      setShown(true);
      setHeld(true);
    }, SKELETON_AFTER_MS);
    return () => clearTimeout(id);
  }, [loaded, shown]);
  useEffect(() => {
    if (!held) return;
    const id = setTimeout(() => setHeld(false), SKELETON_LEAST_MS);
    return () => clearTimeout(id);
  }, [held]);
  return loaded && !held;
}

/**
 * C3.2: whether the shape was drawn before the content: the screen was still not `ready` (useLoadingHold's answer) when it is
 * due. Then the content takes its place with the kit's Appear (Screen `arrived`), and never waits for it; what was read in
 * time is simply there. Only for a page with no number of the clinic on it: Account (Preferences holds drug concentrations).
 */
export function useShapeDrawn(ready: boolean): boolean {
  const [drawn, setDrawn] = useState(false);
  useEffect(() => {
    if (ready || drawn) return;
    const id = setTimeout(() => setDrawn(true), SKELETON_AFTER_MS);
    return () => clearTimeout(id);
  }, [ready, drawn]);
  return drawn;
}
