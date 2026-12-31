import React, { type ComponentProps, createContext, useContext, useRef } from "react";
import { type GestureResponderEvent, Platform, Pressable as NativePressable, type ViewProps } from "react-native";
import { SAME_SPOT, spot } from "../../utils/tapGuard";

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
/** S-895: how many times such a control has acted. A press begun before the last of them does nothing: a hand that rested on a row
 * while Crisis was opened would act on that row, behind Crisis, as it is lifted ("Repeat last" logged a case). */
let opened = 0;

/**
 * S-409 to S-416: React Native's Pressable, and the only one Gas draws: a touch that `spot` refused (utils/tapGuard.ts)
 * does nothing here. The refusal is asked for here and not by a view at the root taking the touch, as iOS then stops every
 * scroll view under that view: a page just opened did not scroll. A press by VoiceOver is not a touch and always counts.
 * C3.1 (S-850): a refused touch is not drawn as a press either, so nothing dims under a tap that does nothing.
 */
export function Pressable({ onPressIn: pressIn, onPress, onLongPress, style, anyFinger: any, ...rest }: ComponentProps<typeof NativePressable> & { anyFinger?: boolean }) {
  const refused = useRef(false);
  const leaving = useContext(Leaving);
  const { taken } = useContext(Dragged);
  const began = useRef(0);
  const round = useContext(AnyFinger);
  const anyFinger = (round || !!any) && Platform.OS !== "web" && !!onPress && !leaving && !rest.disabled;
  const from = useRef<{ x: number; y: number } | null>(null);
  // This touch has pressed. No clock: the other finger may rest for as long as it likes.
  const done = useRef(false);
  const openedThen = useRef(0);
  const onPressIn = leaving ? undefined : pressIn;
  const unlessRefused = (act: typeof onLongPress) =>
    act && !leaving
      ? (e: GestureResponderEvent) => {
          const over = began.current !== taken.current || (anyFinger ? done.current : openedThen.current !== opened);
          if (over && "changedTouches" in e.nativeEvent) return;
          if (anyFinger && !refused.current) {
            done.current = true;
            opened++;
          }
          if (!refused.current || !("changedTouches" in e.nativeEvent)) act(e);
        }
      : undefined;
  const near = ({ nativeEvent: e }: GestureResponderEvent) => !!from.current && Math.hypot(e.pageX - from.current.x, e.pageY - from.current.y) <= SAME_SPOT;
  const touches: ViewProps = {
    onTouchStart: (e) => {
      began.current = taken.current;
      refused.current = spot.refused();
      done.current = false;
      from.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
    },
    onTouchMove: (e) => {
      if (!near(e)) from.current = null;
    },
    onTouchCancel: () => void (from.current = null),
    onTouchEnd: (e) => {
      const on = near(e);
      from.current = null;
      if (on) unlessRefused(onPress)?.(e);
    },
  };
  return (
    <NativePressable
      {...rest}
      {...(anyFinger ? touches : null)}
      style={typeof style === "function" ? (state) => style({ ...state, pressed: state.pressed && !refused.current && !leaving }) : style}
      onPressIn={(e) => {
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
