import { useSyncExternalStore } from "react";
import { AccessibilityInfo, Platform } from "react-native";

/**
 * C1.3 (S-830, spike S6): the phone's Bold Text setting (iOS Settings, Accessibility, Display & Text Size), live. With
 * it on every digit is drawn about 6% wider, so the line-break estimate (utils/highlight.ts drawnWidth) takes the
 * wider measured width. iOS only; false on the web and on Android. One listener for the whole app, started by the
 * first reader, so the many dose lines of a page add no subscription of their own to the system.
 */
let bold = false;
let started = false;
const readers = new Set<() => void>();
const set = (value: boolean) => {
  if (value === bold) return;
  bold = value;
  readers.forEach((tell) => tell());
};
function start() {
  if (started || Platform.OS !== "ios") return;
  started = true;
  // An older binary or a test's module set may lack either call: then the setting reads as off.
  void AccessibilityInfo?.isBoldTextEnabled?.()
    ?.then(set)
    .catch(() => {});
  AccessibilityInfo?.addEventListener?.("boldTextChanged", set);
}
const subscribe = (tell: () => void) => {
  start();
  readers.add(tell);
  return () => {
    readers.delete(tell);
  };
};
const read = () => bold;
const never = () => false;

export function useBoldText(): boolean {
  return useSyncExternalStore(subscribe, read, never);
}
