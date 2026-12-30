import { useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";

/**
 * B-13: the system Reduce Motion setting (iOS Settings → Accessibility → Motion; prefers-reduced-motion on the web),
 * live. Starts true so nothing animates before the setting is first known; every navigator and animation reads this one hook.
 */
// Y-12: the last answer, so a component mounted after the first one (a notice that appears after a tap) starts with the
// known setting instead of "reduced" and can animate its entrance.
let known: boolean | null = null;

// C3.1: the phone is asked once and listened to once, however many components read the setting (every Mover does): from the
// first one mounted to the last one gone. The root layout reads it, so in the app that is the whole session.
const readers = new Set<(v: boolean) => void>();
let stop = () => {};
function listen(): () => void {
  let changed = false; // or over: an answer is no longer wanted
  const set = (v: boolean) => {
    known = v;
    for (const read of readers) read(v);
  };
  // An answer that comes after a change is the older of the two.
  void AccessibilityInfo.isReduceMotionEnabled()
    .then((v) => (changed ? undefined : set(v)))
    .catch(() => {});
  const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", (v) => {
    changed = true;
    set(v);
  });
  return () => {
    // S-888 (16): the first answer may still be on its way when the last reader has gone, and a new one has heard since.
    changed = true;
    sub.remove();
  };
}
function join(read: (v: boolean) => void): () => void {
  if (!readers.size) stop = listen();
  readers.add(read);
  // The answer may have come between this component's first drawing and now.
  if (known !== null) read(known);
  return () => {
    readers.delete(read);
    if (!readers.size) stop();
  };
}

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(known ?? true);
  useEffect(() => join(setReduced), []);
  return reduced;
}
