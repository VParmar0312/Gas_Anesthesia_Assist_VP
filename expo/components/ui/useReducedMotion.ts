import { useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";

/**
 * B-13: the system Reduce Motion setting (iOS Settings → Accessibility → Motion; prefers-reduced-motion on the web),
 * live. Starts true so nothing animates before the setting is known; every navigator and animation reads this one hook.
 */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(true);
  useEffect(() => {
    let live = true;
    void AccessibilityInfo.isReduceMotionEnabled()
      .then((v) => {
        if (live) setReduced(v);
      })
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      setReduced,
    );
    return () => {
      live = false;
      sub.remove();
    };
  }, []);
  return reduced;
}
