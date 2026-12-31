import React, { type ComponentProps, createContext, useContext, useRef } from "react";
import { type GestureResponderEvent, Platform, Pressable as NativePressable, type ViewProps } from "react-native";
import { changed, type Finger, landedOn } from "../../utils/ownFinger";
import { spot } from "../../utils/tapGuard";

/**
 * C3.2: true round what is on its way out (components/ui/Motion.tsx). A press in it does nothing: its cover takes the touches,
 * but a keyboard still holds the focus on a leaving Undo, and Return would run it a second time.
 */
export const Leaving = createContext(false);
/**
 * C3.5: round a row that gesture-handler drags (components/motion/engine.reanimated.tsx). `held`: a drag has it now, so nothing in
 * it is drawn as pressed. `taken`: how many drags have taken it, counted as each begins. A press under which that number changed
 * does nothing: gesture-handler ends React Native's press only once its own recognizer is on the page's surface, and after a cold
 * start on the OR tab it was not, so a swipe to Edit ticked the line as well. Counted, not drawn: the lift may come first.
 */
export const Dragged = createContext<{ held: boolean; taken: { current: number } }>({ held: false, taken: { current: 0 } });
/**
 * S-895: round every Crisis control. React Native gives the screen to one finger at a time: while a hand rests a finger anywhere, a
 * press by another one was made only once the first was lifted, or never. The touches themselves are heard all the same, so here a finger
 * that comes down on the control and is lifted there presses it, whatever the others do. Whichever of the two ways comes first
 * is the press of that touch and the other does nothing, however late: React Native's own comes when the last finger is lifted. Not on the web, where each finger clicks for itself. `anyFinger` on a control says the same.
 */
export const AnyFinger = createContext(false);
/**
 * S-895. `opened` goes up as a finger comes down on such a control, and as one acts. A press on any other control counts only while it
 * still reads what it read as it began. So a hand that rested on a row while Crisis was pressed does not act on that row as it is
 * lifted, before or after (a tool opened over Crisis, a checklist line was ticked behind it). `acted` goes up only as one acts: of the fingers on such
 * controls the first one lifted counts, once, and React Native's late report of a press already made does nothing.
 */
let opened = 0;
let acted = 0;
/** How far that finger may move: further, and it scrolls the page (iOS begins at about 10 pt, and tells the touches nothing of it). */
const STILL = 10;

/** The control hears the touches itself, so a caller cannot. */
type PressableProps = Omit<ComponentProps<typeof NativePressable>, "onTouchStart" | "onTouchMove" | "onTouchEnd" | "onTouchCancel"> & { anyFinger?: boolean };

/**
 * S-409 to S-416: React Native's Pressable, and the only one Gas draws: a touch that `spot` refused (utils/tapGuard.ts)
 * does nothing here. The refusal is asked for here and not by a view at the root taking the touch, as iOS then stops every
 * scroll view under that view: a page just opened did not scroll. A press that comes without a touch always counts.
 * C3.1 (S-850): a refused touch is not drawn as a press either, so nothing dims under a tap that does nothing.
 */
export function Pressable({ onPressIn: pressIn, onPress, onLongPress, style, anyFinger: any, ...rest }: PressableProps) {
  const refused = useRef(false);
  const leaving = useContext(Leaving);
  const { taken } = useContext(Dragged);
  const began = useRef(0);
  const round = useContext(AnyFinger);
  const anyFinger = (round || !!any) && Platform.OS !== "web" && !!onPress && !leaving && !rest.disabled;
  // Every finger on it, where it came down: a palm may come to rest beside the one that presses.
  const on = useRef(new Map<Finger["identifier"], Finger>());
  const actedThen = useRef(0);
  const openedThen = useRef(0);
  // What a press is compared with is read once, as its finger comes down on the control. React Native can say "pressed in" again for the
  // same touch: with two fingers down it follows the first in iOS's list, which may be the other hand's, and the row's own seems to leave and return.
  const down = useRef(new Set<Finger["identifier"]>());
  const read = () => {
    began.current = taken.current;
    openedThen.current = opened;
    refused.current = spot.refused();
  };
  /** Fingers that land on the control or on anything in it (iOS tells of each view by itself). True when no other is on it. */
  const land = (e: GestureResponderEvent) => {
    const now = landedOn(e).map((f) => f.identifier);
    // iOS may never have told of the end of an earlier touch.
    const there = e.nativeEvent.touches;
    down.current.forEach((id) => void ((now.includes(id) || (there && !there.some((t) => t.identifier === id))) && down.current.delete(id)));
    const first = !down.current.size;
    now.forEach((id) => down.current.add(id));
    return first;
  };
  const left = (e: GestureResponderEvent) => changed(e).forEach((f) => down.current.delete(f.identifier));
  const onPressIn = leaving ? undefined : pressIn;
  const unlessRefused = (act: typeof onLongPress) =>
    act && !leaving
      ? (e: GestureResponderEvent) => {
          const over = began.current !== taken.current || (anyFinger ? actedThen.current !== acted : openedThen.current !== opened);
          if (over && "changedTouches" in e.nativeEvent) return;
          if (anyFinger && !refused.current) {
            opened++;
            acted++;
          }
          if (!refused.current || !("changedTouches" in e.nativeEvent)) act(e);
        }
      : undefined;
  /** For each finger of the event that is still on it: whether it is where it came down. */
  const each = (e: GestureResponderEvent, then: (id: Finger["identifier"], still: boolean) => void) =>
    changed(e).forEach((f) => {
      const was = on.current.get(f.identifier);
      if (was) then(f.identifier, Math.hypot(f.pageX - was.pageX, f.pageY - was.pageY) <= STILL);
    });
  const touches: ViewProps = {
    onTouchStart: (e) => {
      const no = spot.refused();
      if (land(e)) read();
      // A second finger that is refused leaves the first one's press alone.
      if (no) return;
      refused.current = false;
      opened++;
      actedThen.current = acted;
      landedOn(e).forEach((f) => on.current.set(f.identifier, f));
    },
    onTouchMove: (e) => each(e, (id, still) => void (still || on.current.delete(id))),
    onTouchCancel: (e) => {
      left(e);
      each(e, (id) => void on.current.delete(id));
    },
    onTouchEnd: (e) => {
      left(e);
      each(e, (id, still) => {
        on.current.delete(id);
        if (still) unlessRefused(onPress)?.(e);
      });
      // React Native reports a press before it tells of the lift: one that comes later is of a hand lifted elsewhere.
      if (!on.current.size) actedThen.current = -1;
    },
  };
  // React Native says "pressed in" before it tells of the touch itself, in one turn: both read the same.
  const once: ViewProps = {
    onTouchStart: (e) => {
      if (land(e)) read();
    },
    onTouchEnd: left,
    onTouchCancel: left,
  };
  return (
    <NativePressable
      {...rest}
      {...(anyFinger ? touches : Platform.OS === "web" ? null : once)}
      style={typeof style === "function" ? (state) => style({ ...state, pressed: state.pressed && !refused.current && !leaving }) : style}
      onPressIn={(e) => {
        // Said again of a touch that is on: nothing is read anew.
        if (down.current.size) return void (refused.current || onPressIn?.(e));
        began.current = taken.current;
        openedThen.current = opened;
        refused.current = spot.refused();
        if (!refused.current) onPressIn?.(e);
      }}
      onPress={unlessRefused(onPress)}
      onLongPress={unlessRefused(onLongPress)}
    />
  );
}
