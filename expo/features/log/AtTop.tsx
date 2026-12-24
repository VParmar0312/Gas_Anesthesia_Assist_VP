import React, { type ComponentRef, type PropsWithChildren, useEffect, useRef } from "react";
import { AccessibilityInfo, Platform, View } from "react-native";
import { useScreenPlace } from "../../components/ui";

/**
 * S-582: the answer to a tap at the foot of a long list, drawn where the list begins: when it comes the page goes to it, and
 * `say` is spoken. Once: give it a new `key` for each tap. `below`: the space under it.
 */
export function AtTop({ say, below = 0, children }: PropsWithChildren<{ say: string; below?: number }>) {
  const place = useScreenPlace();
  const box = useRef<ComponentRef<typeof View>>(null);
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    place.toTop(box.current);
    if (Platform.OS !== "web") AccessibilityInfo.announceForAccessibility(say);
  }, [place, say]);
  return (
    <View ref={box} style={{ paddingBottom: below }} aria-live={Platform.OS === "web" ? "polite" : undefined}>
      {children}
    </View>
  );
}
