import React, { type ComponentRef, type ComponentType, type ReactElement, type RefObject, useEffect, useId, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import { type GestureResponderEvent, type PointerEvent, Platform, View } from "react-native";
import { PRESSED_OPACITY } from "../components/ui/PressableScale";
import { StaticScope } from "../components/ui/StaticScope";
import { useNavigation, useRouter } from "expo-router";
import { type Catch, crisisCatch, fingerOn, GONE_CATCH_MS, type Place, RISE_CATCH_MS } from "../content/crisisPress";
import { forgetNextPages } from "../content/sheetHold";
import { spot, tapGuard } from "../utils/tapGuard";
import { CRISIS_LIST } from "./CrisisChip";

type CrisisButton = ReactElement<{ onPress: () => void }, ComponentType<{ onPress: () => void }>>;
/** The button as it was given, with its press told to what is round it. */
const PressedBy = ({ children: { type: Button, props }, onPress }: { children: CrisisButton; onPress: () => void }) => <Button {...props} onPress={onPress} />;

/**
 * T-C3.7a (S-899, S-888 item 71): round the Crisis of a sheet's bar (features/CaseEditorSheet.tsx). It draws nothing and takes no
 * touch: the button does its own press whenever it can. It answers for it when the button cannot:
 *  - the sheet goes while a finger is on Crisis: the list opens at once, as nothing hears that finger lifted any more;
 *  - on the iPhone, while iOS slides the sheet up or out, the press is taken at Crisis's place (features/CrisisCatch.ios.tsx).
 *    A finger on that place dims Crisis here, as its own press does, at once and with no engine.
 * A press that Crisis has done is the only one: a second finger that is down as the sheet goes opens nothing more.
 * A finger that slid off, a scroll and the pull that closes the sheet open nothing. No timer and no animation stands between
 * a finger on Crisis and the list.
 *
 * `page`: the sheet is a page of its own. `slides`: iOS moves this sheet; false with Reduce Motion. `top`: where the sheet's own
 * points begin in the window. `laid`: what else moves Crisis (the sheet's size, the strip over it, the bar's height), as one text:
 * React Native says nothing of a view that keeps its place in its parent. `here`: false once the sheet itself has gone; while it is
 * true (the lock took what it holds) Crisis leaves as its button does, which keeps what is typed. `stands`: given the call that
 * says iOS has slid the drawn sheet up; a page of its own is told so by the router.
 */
export function CrisisHold({ children, page, slides, top, laid, here, stands }: {
  children: CrisisButton;
  page: boolean;
  slides: boolean;
  top: number;
  laid: string;
  here: RefObject<boolean>;
  stands: RefObject<(() => void) | null>;
}) {
  const router = useRouter();
  const box = useRef<ComponentRef<typeof View>>(null);
  const [finger] = useState(fingerOn);
  const rising = useRef<Catch | null>(null);
  const rose = useRef(false);
  const id = useId();
  const [held, setHeld] = useState(false);
  const latest = useRef({ press: children.props.onPress, slides, top, router });
  useLayoutEffect(() => {
    latest.current = { press: children.props.onPress, slides, top, router };
  });
  // Every press of Crisis comes by here, the button's own and the one at its place. A double tap can be over before the router has
  // taken the first: like the system bar's Crisis (barGuard), this one is refused after itself alone.
  const [mayPress] = useState(() => tapGuard(() => performance.now()));
  const press = () => {
    if (!mayPress()) return;
    finger.answered();
    // A page the sheet asked for a moment before, on its way out, would come up over Crisis.
    forgetNextPages();
    latest.current.press();
  };
  const inWindow = (at: Place) => ({ ...at, y: at.y + latest.current.top });

  const measured = () =>
    box.current?.measure((_x, _y, width, height, x, y) => {
      if (!width || !height) return;
      finger.placed({ x, y, width, height });
      if (Platform.OS !== "ios" || !latest.current.slides || (rose.current && !rising.current)) return;
      // iOS closes a sheet to touches until it stands. Its own press, so that nothing typed is lost.
      rose.current = true;
      // The finger on the place is a finger on Crisis: should the sheet go under it, the list opens as it does for any other.
      const onIt = (on: boolean) => {
        setHeld(on);
        if (on) finger.down(x, y);
        else finger.lost();
      };
      const now = crisisCatch.now();
      if (rising.current && now?.id !== id) return void (rising.current = null);
      rising.current = { id, place: inWindow({ x, y, width, height }), gone: null, ms: RISE_CATCH_MS, over: now?.id === id && now.over, open: press, held: onIt };
      crisisCatch.show(rising.current);
    });
  /** The sheet stands: its own Crisis takes the touches from now on. This only takes the place away. */
  const stood = () => {
    rose.current = true;
    if (rising.current && crisisCatch.now()?.id === id) crisisCatch.show((rising.current = { ...rising.current, over: true }));
  };
  useImperativeHandle(stands, () => stood);
  // A sheet pulled down has slid out before React hears of it: the page under it is in front by then, with its own buttons. The
  // router says that a page is on its way out only while that page is still there, so not of one that closed itself.
  const navigation = useNavigation();
  const pulled = useRef(false);
  useEffect(() => {
    if (!page) return;
    const on = (event: string, heard: (closing: boolean) => void) =>
      navigation.addListener?.(event as never, ((e: { data?: { closing?: boolean } }) => heard(!!e.data?.closing)) as never);
    const offs = [
      on("transitionStart", (closing) => void (pulled.current = closing)),
      on("transitionEnd", (closing) => closing || stood()),
    ];
    return () => offs.forEach((off) => off?.());
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `stood` reads refs alone
  }, [page, navigation]);
  // iOS lays a page sheet out at the window's height first and at its own a moment later; the strip over a drawn one goes as the
  // keyboard comes, and Crisis goes up with the bar.
  useLayoutEffect(() => {
    if (finger.place()) measured();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only a new place of Crisis; `measured` reads the rest from refs
  }, [top, laid]);

  useLayoutEffect(
    () => () => {
      // Read first: a place that goes lets its finger go.
      const on = finger.on();
      crisisCatch.drop(rising.current);
      const open = () => {
        // A page that the closing sheet asked for would come up over Crisis.
        forgetNextPages();
        latest.current.router.push(CRISIS_LIST);
      };
      const stays = here.current;
      // Crisis has done its press: it is what takes the sheet away.
      if (finger.pressed()) return finger.lost();
      if (on) {
        finger.lost();
        return stays ? latest.current.press() : open();
      }
      const at = finger.place();
      if (stays || !at || pulled.current || Platform.OS !== "ios") return;
      crisisCatch.show({ id: `${id} gone`, place: latest.current.slides ? inWindow(at) : null, gone: at, ms: GONE_CATCH_MS, open });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, as it goes
    [],
  );

  const at = ({ nativeEvent: e }: GestureResponderEvent) => [e.pageX, e.pageY] as const;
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
          onTouchStart: (e: GestureResponderEvent) => down(...at(e)),
          onTouchMove: (e: GestureResponderEvent) => finger.move(...at(e)),
          onTouchCancel: () => finger.lost(),
          onTouchEnd: () => finger.up(),
        };
  return (
    <StaticScope>
      <View ref={box} onLayout={measured} {...heard} style={held ? { opacity: PRESSED_OPACITY } : undefined}>
        <PressedBy onPress={press}>{children}</PressedBy>
      </View>
    </StaticScope>
  );
}
