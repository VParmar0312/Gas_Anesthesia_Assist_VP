import { useEffect, useState } from "react";
import { AccessibilityInfo, Platform } from "react-native";

// As useReducedMotion: the last answer, so that a component mounted later starts with the known setting.
let known = false;
/**
 * C2.4: whether VoiceOver is running, live. False until it is known, and always on the web, where React Native web answers
 * yes for everyone.
 */
export function useScreenReader(): boolean {
  const [on, setOn] = useState(known);
  useEffect(() => {
    if (Platform.OS === "web") return;
    let live = true;
    const set = (v: boolean) => {
      known = v;
      if (live) setOn(v);
    };
    void AccessibilityInfo.isScreenReaderEnabled()
      .then(set)
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener("screenReaderChanged", set);
    return () => {
      live = false;
      sub.remove();
    };
  }, []);
  return on;
}
