import React, { type ComponentRef, type ComponentType, type ReactElement, type RefObject, useLayoutEffect, useRef, useState } from "react";
import { type GestureResponderEvent, type PointerEvent, Platform, View } from "react-native";
import { AnyFinger } from "../components/ui/Pressable";
import { StaticScope } from "../components/ui/StaticScope";
import { useRouter } from "expo-router";
import { fingerOn, GONE_MS, inside } from "../content/crisisPress";
import { forgetNextPages } from "../content/sheetHold";
import { type Finger, landed, sameFinger } from "../utils/ownFinger";
import { spot, tapGuard } from "../utils/tapGuard";
import { CRISIS_LIST } from "./CrisisChip";
import { onDeadTouch, tagsIn } from "./deadTouch";

type CrisisButton = ReactElement<{ onPress: () => void }, ComponentType<{ onPress: () => void }>>;
/** The button as it was given, with its press told to what is round it. */
const PressedBy = ({ children: { type: Button, props }, onPress }: { children: CrisisButton; onPress: () => void }) => <Button {...props} onPress={onPress} />;

/**
 * T-C3.7a (S-899): round the Crisis of a sheet's bar (features/CaseEditorSheet.tsx). It draws nothing and takes no touch: the button does
 * its own press whenever it can. It answers for it when the button cannot:
 *  - the sheet goes while a finger is on Crisis: the list opens at once, as nothing hears that finger lifted any more;
 *  - on the iPhone, a finger comes down on it before iOS has begun to slide the sheet out, and is heard only after React let the sheet go.
 * While iOS slides a sheet, up or out, it gives Gas no touch at all (UIPresentationController, about half a second; measured on 31 Dec
 * 2026): a press in that time is lost whatever stands there, and the next one counts.
 * A press that Crisis has done is the only one: a second finger that is down as the sheet goes opens nothing more.
 * A finger that slid off, a scroll and the pull that closes the sheet open nothing. No timer and no animation stands between
 * a finger on Crisis and the list.
 *
 * `laid`: what else moves Crisis (the sheet's size, the strip over it, the bar's height), as one text: React Native says nothing of a
 * view that keeps its place in its parent. `here`: false once the sheet itself has gone; while it is true (the lock took what it holds)
 * Crisis leaves as its button does, which keeps what is typed.
 */
export function CrisisHold({ children, laid, here }: { children: CrisisButton; laid: string; here: RefObject<boolean> }) {
  const router = useRouter();
  const box = useRef<ComponentRef<typeof View>>(null);
  const [finger] = useState(fingerOn);
  const tags = useRef<ReadonlySet<number>>(new Set());
  const latest = useRef({ press: children.props.onPress, router });
  useLayoutEffect(() => {
    latest.current = { press: children.props.onPress, router };
  });
  // Every press of Crisis comes by here. A double tap can be over before the router has taken the first: like the system bar's Crisis
  // (barGuard), this one is refused after itself alone.
  const [mayPress] = useState(() => tapGuard(() => performance.now()));
  const press = () => {
    if (!mayPress()) return;
    finger.answered();
    // A page the sheet asked for a moment before, on its way out, would come up over Crisis.
    forgetNextPages();
    latest.current.press();
  };
  const measured = () =>
    box.current?.measure((_x, _y, width, height, x, y) => {
      if (!width || !height) return;
      finger.placed({ x, y, width, height });
      tags.current = tagsIn(box.current);
    });
  // iOS lays a page sheet out at the window's height first and at its own a moment later; the strip over a drawn one goes as the
  // keyboard comes, and Crisis goes up with the bar.
  useLayoutEffect(() => {
    if (finger.place()) measured();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only a new place of Crisis; `measured` reads the rest from refs
  }, [laid]);

  useLayoutEffect(
    () => () => {
      const on = finger.on();
      const stays = here.current;
      finger.lost();
      // Crisis has done its press: it is what takes the sheet away.
      if (finger.pressed()) return;
      if (on && stays) return latest.current.press();
      const open = () => {
        // A page that the closing sheet asked for would come up over Crisis.
        forgetNextPages();
        latest.current.router.push(CRISIS_LIST);
      };
      if (on) return open();
      const at = finger.place();
      if (stays || !at) return;
      onDeadTouch((x, y) => {
        if (!inside(at, x, y)) return false;
        open();
        return true;
      }, tags.current, GONE_MS);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, as it goes
    [],
  );

  // The finger that is on Crisis: a hand at rest elsewhere changes in the same event (utils/ownFinger.ts).
  const own = useRef<Finger | null>(null);
  const ofIt = (e: GestureResponderEvent, then: (f: Finger) => void) => {
    const f = sameFinger(e, own.current);
    if (f) then(f);
  };
  const pointer = ({ nativeEvent: e }: PointerEvent) => [e.clientX, e.clientY] as const;
  // The second tap of a double one is no press (utils/tapGuard.ts), here either.
  const down = (x: number, y: number) => void (spot.refused() || finger.down(x, y));
  const heard =
    Platform.OS === "web"
      ? {
          onPointerDown: (e: PointerEvent) => down(...pointer(e)),
          onPointerMove: (e: PointerEvent) => finger.move(...pointer(e)),
          onPointerLeave: () => finger.lost(),
          onPointerCancel: () => finger.lost(),
          onPointerUp: () => finger.up(),
        }
      : {
          onTouchStart: (e: GestureResponderEvent) => {
            own.current = landed(e);
            down(own.current.pageX, own.current.pageY);
          },
          onTouchMove: (e: GestureResponderEvent) => ofIt(e, (f) => finger.move(f.pageX, f.pageY)),
          onTouchCancel: (e: GestureResponderEvent) => ofIt(e, () => finger.lost()),
          onTouchEnd: (e: GestureResponderEvent) => ofIt(e, () => finger.up()),
        };
  return (
    <StaticScope>
      <View ref={box} onLayout={measured} {...heard}>
        <AnyFinger.Provider value>
          <PressedBy onPress={press}>{children}</PressedBy>
        </AnyFinger.Provider>
      </View>
    </StaticScope>
  );
}
