import { useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";

/**
 * B-13: the system Reduce Motion setting (iOS Settings → Accessibility → Motion; prefers-reduced-motion on the web),
 * live. Starts true so nothing animates before the setting is first known; every navigator and animation reads this one hook.
 */
// Y-12: the last answer, so a component mounted after the first one (a notice that appears after a tap) starts with the
// known setting instead of "reduced" and can animate its entrance.
let known: boolean | null = null;
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(known ?? true);
  useEffect(() => {
    let live = true;
    const set = (v: boolean) => {
      known = v;
      if (live) setReduced(v);
    };
    void AccessibilityInfo.isReduceMotionEnabled()
      .then(set)
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", set);
    return () => {
      live = false;
      sub.remove();
    };
  }, []);
  return reduced;
}
