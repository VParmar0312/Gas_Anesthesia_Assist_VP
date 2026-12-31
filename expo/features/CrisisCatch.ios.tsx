import React, { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { FullWindowOverlay } from "react-native-screens";
import { PressableScale } from "../components/ui/PressableScale";
import { StaticScope } from "../components/ui/StaticScope";
import { useScreenReader } from "../components/ui/useScreenReader";
import { type Catch, crisisCatch, inside } from "../content/crisisPress";
import { onDeadTouch } from "./deadTouch";

/**
 * T-C3.7a (S-899, S-888 item 71): while iOS slides a sheet, up or out, a press at the place of the sheet's Crisis opens Crisis.
 *
 * iOS gives a sheet no touch until it stands, and what slides out is a picture that react-native-screens and React Native's Modal
 * lay over it (RNSScreen.mm addSnapshotToView, RCTModalHostViewComponentView.mm). A view of the page is under both. So this one
 * lies over the window (RNSFullWindowOverlay), as large as Crisis and no larger, and is there for that moment alone. It is
 * not seen: Crisis is drawn by the sheet, which is told of a finger here and dims it (features/CrisisHold.tsx). With Reduce Motion
 * iOS slides nothing: no place is laid over the window, and only a finger on the view that React has let go is listened for.
 * Not with VoiceOver, whose place on the page an overlay takes as it comes; a double tap of VoiceOver is no finger on Crisis. It
 * is dropped then, not kept for the day VoiceOver is switched off.
 *
 * It goes as the sheet says that it stands, by its timer at the latest. Both only take it away: late on a busy phone, it is there
 * for longer, and still opens Crisis; a finger on it keeps it.
 */
export function CrisisCatch() {
  const now = useSyncExternalStore(crisisCatch.subscribe, crisisCatch.now, crisisCatch.now);
  const listening = useScreenReader();
  useEffect(() => {
    if (listening) crisisCatch.drop(now);
  }, [listening, now]);
  if (!now || listening) return null;
  return <Taken key={now.id} way={now} />;
}

function Taken({ way }: { way: Catch }) {
  const { id, place, gone, ms, over } = way;
  const down = useRef(false);
  const late = useRef(false);
  // The sheet's views are still under the finger for some frames after React has let them go.
  useLayoutEffect(
    () => (gone ? onDeadTouch((x, y) => inside(gone, x, y) && crisisCatch.take({ id })) : undefined),
    [id, gone],
  );
  useEffect(() => {
    const end = () => {
      late.current = true;
      if (!down.current) crisisCatch.drop({ id });
    };
    if (over) return end();
    const timer = setTimeout(end, ms);
    return () => clearTimeout(timer);
  }, [id, ms, over]);
  const lifted = () => {
    down.current = false;
    // After the press that this same finger makes.
    if (late.current) setTimeout(() => crisisCatch.drop({ id }), 0);
  };
  if (!place) return null;
  const { x, y, width, height } = place;
  return (
    <FullWindowOverlay unstable_accessibilityContainerViewIsModal={false}>
      <StaticScope>
        <PressableScale
          accessible={false}
          accessibilityElementsHidden
          onTouchStart={() => void (down.current = true)}
          onTouchEnd={lifted}
          onTouchCancel={lifted}
          onPressIn={() => way.held?.(true)}
          onPressOut={() => way.held?.(false)}
          onPress={() => crisisCatch.take(way)}
          style={{ position: "absolute", left: x, top: y, width, height }}
        />
      </StaticScope>
    </FullWindowOverlay>
  );
}
