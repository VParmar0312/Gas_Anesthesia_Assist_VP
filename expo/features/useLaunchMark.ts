import { useEffect, useLayoutEffect } from "react";
import { useMotionEngine } from "../components/ui/StaticScope";
import { markLock, markToday } from "../services/launchReadout";
import { useLock } from "./AppLock";

/** C3.1: Today's first layout, for the launch readout (services/launchReadout.ts). Draws nothing and changes nothing. */
export function useLaunchMark(): void {
  const engine = useMotionEngine()?.name ?? "none";
  const { ready, locked } = useLock();
  useLayoutEffect(() => markToday(engine), [engine]);
  // The lock starts as locked and not ready, on a phone without one too: its first answer comes after the first layout.
  useEffect(() => {
    if (ready) markLock(locked);
  }, [ready, locked]);
}
