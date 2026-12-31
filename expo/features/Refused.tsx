import React, { type ComponentRef, type PropsWithChildren, useEffect, useRef } from "react";
import { AccessibilityInfo, Platform, useWindowDimensions, View } from "react-native";
import { Notice, useRevealInScreen } from "../components/ui";
import { ACCESSIBILITY_SCALE } from "../components/ui/Row";
import { space, typeScale } from "../constants/theme";
import { spot } from "../utils/tapGuard";

/**
 * Brings a box into view each time `now` becomes something else that is not empty, then lets go of it. The page moves under
 * the finger, so the second tap of a bounce there does nothing.
 */
function useShown(now: unknown) {
  const reveal = useRevealInScreen();
  const box = useRef<ComponentRef<typeof View>>(null);
  useEffect(() => {
    if (!now) return;
    reveal(box.current);
    const letGo = setTimeout(() => reveal(null), 500);
    spot.changed();
    return () => {
      clearTimeout(letGo);
      reveal(null);
    };
  }, [now, reveal]);
  return box;
}

/**
 * S-578: something already on the page, scrolled into view each time `ask` grows ("Show me" for ACGME's page, which stands
 * below the match card). `over`: so much of what stands above it comes with it (S-897: the box a reason is about).
 */
export function ShownOnAsk({ ask, over, children }: PropsWithChildren<{ ask: number; over?: number }>) {
  return (
    <View ref={useShown(ask)} pointerEvents={over ? "box-none" : "auto"} style={over ? { marginTop: -over, paddingTop: over } : undefined}>
      {children}
    </View>
  );
}

/**
 * S-316, S-413: what a tap answered with (a dose, a reason), scrolled into view as it appears, as the button may be at the
 * edge of the screen. Then let go of, so a field tapped next is not scrolled away. `say` is spoken. Draws nothing
 * without children. Give it a new `key` for each answer.
 */
export function Revealed({ say, children }: PropsWithChildren<{ say?: string }>) {
  const shown = !!children;
  const box = useShown(shown);
  useEffect(() => {
    if (say && Platform.OS !== "web") AccessibilityInfo.announceForAccessibility(say);
  }, [say]);
  if (!shown) return null;
  return (
    <View ref={box} style={{ gap: 12 }} aria-live={say && Platform.OS === "web" ? "polite" : undefined}>
      {children}
    </View>
  );
}

/**
 * s5-a (U5.2), S-316: why a button refused (Save on the case form, Calculate on the malignant hyperthermia page), scrolled
 * into view. Give it a new `key` for each try, so the same reason twice shows twice.
 */
export function Refused({ reason }: { reason: string }) {
  return (
    <Revealed>
      <Notice error appear>
        {reason}
      </Notice>
    </Revealed>
  );
}

/**
 * S-888 (90): why the button at the end of a sheet refused, under the box it is about, which comes into view with it, as in Starting
 * totals (S-897). `over`: about how tall what stands over the reason is drawn. The box's label is too tall to come with it at the accessibility sizes, so there the
 * reason says its `name`. Give it a new `key` for each try, which is `ask`.
 */
export function RefusedAt({ ask, name, reason, over }: { ask: number; name?: string; reason: string; over: number }) {
  const { fontScale } = useWindowDimensions();
  const large = fontScale >= ACCESSIBILITY_SCALE;
  return (
    <ShownOnAsk ask={ask} over={Math.round(large ? 2 * space.lg + typeScale.body.line * fontScale : over * Math.max(1, fontScale))}>
      <Notice error appear>
        {large && name ? `${name}: ${reason}` : reason}
      </Notice>
    </ShownOnAsk>
  );
}
