import React, { useLayoutEffect, useRef, useState, type ComponentRef, type RefObject } from "react";
import { AccessibilityInfo, Platform, type Text, View } from "react-native";
import { Button, useScreenPlace } from "../components/ui";
import { spot } from "../utils/tapGuard";

/** At the largest text "epinephrine" broke before its last letter on the smallest iPhone. */
const WORD_SCALE = 2.6;

type Box = RefObject<ComponentRef<typeof View> | null>;

/**
 * S-352: from the top of a crisis page to its first step with a drug dose (FIRST_DOSE, utils/crisisSteps.ts). It scrolls
 * and moves VoiceOver to the step's heading: no tick, no event, nothing saved. It is drawn, then taken away before the
 * first paint when that dose is surely on the first screen without it; in doubt it stays. Decided once, so it never moves
 * the steps later.
 */
export function DoseJump({ title, step, heading, dose, ready, event }: {
  title: string;
  step: Box;
  heading: RefObject<ComponentRef<typeof Text> | null>;
  dose: Box;
  /** What is saved has been read: a contact line or an event moves the steps. */
  ready: boolean;
  /** An event is saved. Its footer is laid out after this and takes some of the first screen, so the button stays. */
  event: boolean;
}) {
  const place = useScreenPlace();
  const box = useRef<ComponentRef<typeof View>>(null);
  const [state, setState] = useState<"drawn" | "asked" | "kept" | "gone">("drawn");
  useLayoutEffect(() => {
    if (!ready || state === "kept" || state === "gone") return;
    // On the page's first draw the refs of the steps are set after this runs: ask again, still before the paint.
    setState(!dose.current ? "asked" : !event && place.fits(dose.current, box.current) ? "gone" : "kept");
  }, [state, ready, event, place, dose]);
  if (state === "gone") return null;
  return (
    <View ref={box}>
      <Button
        title={title}
        subtle
        textMaxScale={WORD_SCALE}
        onPress={() => {
          place.toTop(step.current);
          // The steps are under the finger now: the second tap of a bounce does nothing.
          spot.changed();
          if (Platform.OS !== "web" && heading.current)
            AccessibilityInfo.sendAccessibilityEvent(heading.current, "focus");
        }}
      />
    </View>
  );
}
