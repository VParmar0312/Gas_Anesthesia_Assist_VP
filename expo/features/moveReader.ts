import type { ComponentRef } from "react";
import { AccessibilityInfo, Platform, type Text, type View } from "react-native";

export type Spot = ComponentRef<typeof Text> | ComponentRef<typeof View>;

/** Some frames: by then what React has just drawn is on the screen. */
export const MOVE_MS = 100;
let going: ReturnType<typeof setTimeout> | undefined;

/**
 * S-896: moves VoiceOver to a place that has just been drawn. An effect runs before iOS has put the new views on the screen: asked
 * for there, React Native found no view, sent the event without one, and iOS chose the place itself. So it is asked for a
 * moment later, and `place` is read then. The last one asked for wins. On a phone only: the web's focus stays where it is (S-280).
 */
export function moveReader(place: () => Spot | null | undefined): void {
  if (Platform.OS === "web") return;
  clearTimeout(going);
  going = setTimeout(() => {
    const node = place();
    if (node) AccessibilityInfo.sendAccessibilityEvent(node, "focus");
  }, MOVE_MS);
}
