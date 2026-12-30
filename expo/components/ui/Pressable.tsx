import React, { type ComponentProps, createContext, useContext, useRef } from "react";
import { type GestureResponderEvent, Pressable as NativePressable } from "react-native";
import { spot } from "../../utils/tapGuard";

/**
 * C3.2: true round what is on its way out (components/ui/Motion.tsx). A press in it does nothing: its cover takes the touches,
 * but a keyboard still holds the focus on a leaving Undo, and Return would run it a second time.
 */
export const Leaving = createContext(false);
/**
 * C3.5: true round what a drag has taken from the finger's press (components/motion/engine.reanimated.tsx). React Native ends
 * the press when its own responder moves on, and iOS when gesture-handler's gesture begins; in a browser nothing does.
 */
export const Dragged = createContext(false);

/**
 * S-409 to S-416: React Native's Pressable, and the only one Gas draws: a touch that `spot` refused (utils/tapGuard.ts)
 * does nothing here. The refusal is asked for here and not by a view at the root taking the touch, as iOS then stops every
 * scroll view under that view: a page just opened did not scroll. A press by VoiceOver is not a touch and always counts.
 * C3.1 (S-850): a refused touch is not drawn as a press either, so nothing dims under a tap that does nothing.
 */
export function Pressable({ onPressIn: pressIn, onPress, onLongPress, style, ...rest }: ComponentProps<typeof NativePressable>) {
  const refused = useRef(false);
  const leaving = useContext(Leaving);
  const onPressIn = leaving ? undefined : pressIn;
  const unlessRefused = (act: typeof onPress) =>
    act && !leaving
      ? (e: GestureResponderEvent) => {
          if (!refused.current || !("changedTouches" in e.nativeEvent)) act(e);
        }
      : undefined;
  return (
    <NativePressable
      {...rest}
      style={typeof style === "function" ? (state) => style({ ...state, pressed: state.pressed && !refused.current && !leaving }) : style}
      onPressIn={(e) => {
        refused.current = spot.refused();
        if (!refused.current) onPressIn?.(e);
      }}
      onPress={unlessRefused(onPress)}
      onLongPress={unlessRefused(onLongPress)}
    />
  );
}
