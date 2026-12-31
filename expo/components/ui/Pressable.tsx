import React, { type ComponentProps, createContext, useContext, useRef, useState } from "react";
import { type GestureResponderEvent, Platform, Pressable as NativePressable, type ViewProps } from "react-native";
import { SAME_SPOT, spot, tapGuard } from "../../utils/tapGuard";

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
 * is the press; the other does nothing. Not on the web, where each finger clicks for itself. `anyFinger` on a control says the same.
 */
export const AnyFinger = createContext(false);

/**
 * S-409 to S-416: React Native's Pressable, and the only one Gas draws: a touch that `spot` refused (utils/tapGuard.ts)
 * does nothing here. The refusal is asked for here and not by a view at the root taking the touch, as iOS then stops every
 * scroll view under that view: a page just opened did not scroll. A press by VoiceOver is not a touch and always counts.
 * C3.1 (S-850): a refused touch is not drawn as a press either, so nothing dims under a tap that does nothing.
 */
export function Pressable({ onPressIn: pressIn, onPress: act, onLongPress, style, anyFinger: any, ...rest }: ComponentProps<typeof NativePressable> & { anyFinger?: boolean }) {
  const refused = useRef(false);
  const leaving = useContext(Leaving);
  const { taken } = useContext(Dragged);
  const began = useRef(0);
  const round = useContext(AnyFinger);
  const anyFinger = (round || !!any) && Platform.OS !== "web" && !!act && !leaving && !rest.disabled;
  const from = useRef<{ x: number; y: number } | null>(null);
  const [first] = useState(() => tapGuard(() => performance.now()));
  const onPress = anyFinger ? (e: GestureResponderEvent) => first() && act(e) : act;
  const onPressIn = leaving ? undefined : pressIn;
  const unlessRefused = (act: typeof onLongPress) =>
    act && !leaving
      ? (e: GestureResponderEvent) => {
          if (began.current !== taken.current && "changedTouches" in e.nativeEvent) return;
          if (!refused.current || !("changedTouches" in e.nativeEvent)) act(e);
        }
      : undefined;
  const near = ({ nativeEvent: e }: GestureResponderEvent) => !!from.current && Math.hypot(e.pageX - from.current.x, e.pageY - from.current.y) <= SAME_SPOT;
  const touches: ViewProps = {
    onTouchStart: (e) => {
      began.current = taken.current;
      refused.current = spot.refused();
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
        refused.current = spot.refused();
        if (!refused.current) onPressIn?.(e);
      }}
      onPress={unlessRefused(onPress)}
      onLongPress={unlessRefused(onLongPress)}
    />
  );
}
