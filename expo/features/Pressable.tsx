import React, { type ComponentProps, useRef } from "react";
import { type GestureResponderEvent, Pressable as NativePressable } from "react-native";
import { spot } from "../utils/tapGuard";

/**
 * S-409 to S-416: React Native's Pressable, and the only one Gas draws: a touch that `spot` refused (utils/tapGuard.ts)
 * does nothing here. The refusal is asked for here and not by a view at the root taking the touch, as iOS then stops every
 * scroll view under that view: a page just opened did not scroll. A press by VoiceOver is not a touch and always counts.
 * C3.1 (S-850): a refused touch is not drawn as a press either, so nothing dims under a tap that does nothing.
 */
export function Pressable({ onPressIn, onPress, onLongPress, style, ...rest }: ComponentProps<typeof NativePressable>) {
  const refused = useRef(false);
  const unlessRefused = (act: typeof onPress) =>
    act &&
    ((e: GestureResponderEvent) => {
      if (!refused.current || !("changedTouches" in e.nativeEvent)) act(e);
    });
  return (
    <NativePressable
      {...rest}
      style={typeof style === "function" ? (state) => style({ ...state, pressed: state.pressed && !refused.current }) : style}
      onPressIn={(e) => {
        refused.current = spot.refused();
        if (!refused.current) onPressIn?.(e);
      }}
      onPress={unlessRefused(onPress)}
      onLongPress={unlessRefused(onLongPress)}
    />
  );
}
