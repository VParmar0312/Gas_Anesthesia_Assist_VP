import React, { useContext, useState, type ReactNode } from "react";
import { type GestureResponderEvent, type PressableProps, type StyleProp, type ViewStyle } from "react-native";
import { metrics, orDim } from "../../constants/theme";
import type { MoverProps } from "./Motion";
import { Dragged, Pressable } from "./Pressable";
import { useMotionEngine } from "./StaticScope";
import { usePaletteIfAny } from "./theme";
import { useLeaveGuard } from "./useLeaveGuard";

/** The 04 §2.7 press token: opacity 1 → 0.75 over metrics.motion.pressMs; with `scale`, the control also shrinks 3%. */
export const PRESSED_OPACITY = 0.75;
/**
 * U1.6c: a disabled control is drawn at half opacity. PressableScale owns the opacity (it is the last style, so a caller's
 * own `opacity` would be overridden), so the dim is applied here for every disabled control.
 */
export const DISABLED_OPACITY = 0.5;
export const PRESSED_SCALE = 0.97;

const { pressMs, settleMs } = metrics.motion;

/**
 * Highlight: a row's raised ground, in while it is pressed. The words above it keep their opacity, so their contrast holds.
 * `bleed`: how far it goes past the row's sides, to the edges of the surface the row stands in. Also MotionHighlight's.
 */
export const highlightGround = (on: boolean, ground: string, radius = 0, bleed = 0): MoverProps => ({
  pointerEvents: "none",
  to: on ? 1 : 0,
  by: on ? { ms: pressMs, curve: "enter" } : { ms: settleMs, curve: "exit" },
  draw: { opacity: [0, 1] },
  style: { position: "absolute", top: 0, bottom: 0, left: -bleed, right: -bleed, backgroundColor: ground, borderRadius: radius },
});

export type PressableScaleProps = Omit<PressableProps, "style" | "children"> & {
  children?: ReactNode;
  /** A plain style; the press state is drawn here, not by a style function. */
  style?: StyleProp<ViewStyle>;
  /** Shrink slightly while pressed: a card or a filled primary. Off for rows, chips, bar buttons and small controls. */
  scale?: boolean;
  /**
   * A row in a grouped list: its ground turns `raised` and its words keep their opacity. A number is how far the ground goes
   * past the row's sides. In OR-dim `raised` cannot be told from the surface (1.08:1), so the row dims there, as it does with
   * no engine. In increased contrast it can (1.23:1 in light, 1.17:1 in dark, as in the usual colours), so the words stay whole.
   */
  highlight?: boolean | number;
  /** Given, it says when the control is drawn at half opacity, in place of `disabled`: only while its action runs. */
  busy?: boolean;
  /** S-895: a way to Crisis: it answers while another finger rests on the screen (AnyFinger in Pressable.tsx). */
  anyFinger?: boolean;
  /** The opacity at rest, whatever the state: 1 for a control that is not dimmed when disabled (Check, EvidenceBadge). */
  restOpacity?: number;
};

/**
 * U1.7 (B-15), C3.2 (T-C3.2, craft program §3.4): the one press of the kit. Pressed, a control dims in 90 ms on the enter
 * curve; let go, it comes back on the press spring. Every role, label, state and aria prop goes to the one pressable element,
 * so VoiceOver and the web read it exactly as a plain Pressable (scripts/swipe-check.js finds a checkbox by role and
 * aria-checked). With Reduce Motion the change is instant.
 */
export function PressableScale({ style, scale = false, highlight = false, busy, restOpacity, onPressIn, onPressOut, children, ...rest }: PressableScaleProps) {
  const engine = useMotionEngine();
  // Null in a view that no palette reaches; a highlight is the only thing here that needs one.
  const t = usePaletteIfAny();
  const mayLeave = useLeaveGuard();
  const [finger, setFinger] = useState(false);
  // Disabled under the finger, or taken by a drag, it is let go.
  const { held: dragged } = useContext(Dragged);
  const down = finger && !rest.disabled && !dragged;
  // The highlight is mounted by the first press, so a list at rest holds nothing for it.
  const [seen, setSeen] = useState(false);
  const up = restOpacity ?? ((busy ?? rest.disabled) ? DISABLED_OPACITY : 1);
  // C1.1 (design rule 12), C3.1: with no engine, as in a StaticScope, no animated component is mounted; the press is an
  // immediate opacity.
  if (!engine)
    return (
      <Pressable
        {...rest}
        onPressIn={(e: GestureResponderEvent) => {
          mayLeave();
          onPressIn?.(e);
        }}
        onPressOut={onPressOut}
        style={({ pressed }) => [style, { opacity: pressed ? up * PRESSED_OPACITY : up }]}
      >
        {children}
      </Pressable>
    );
  const press: PressableProps = {
    ...rest,
    onPressIn: (e) => {
      setFinger(true);
      setSeen(true);
      mayLeave();
      onPressIn?.(e);
    },
    onPressOut: (e) => {
      setFinger(false);
      onPressOut?.(e);
    },
  };
  if (highlight !== false && t && t.raised !== orDim.raised)
    return (
      <Pressable {...press} style={[style, { opacity: up }]}>
        {seen ? <engine.Mover {...highlightGround(down, t.raised, 0, highlight === true ? 0 : highlight)} from={0} /> : null}
        {children}
      </Pressable>
    );
  return (
    <engine.Mover
      press={press}
      to={down ? 1 : 0}
      by={down ? { ms: pressMs, curve: "enter" } : { spring: "press" }}
      draw={{ opacity: [up, up * PRESSED_OPACITY], ...(scale ? { scale: [1, PRESSED_SCALE] as const } : null) }}
      style={style}
    >
      {children}
    </engine.Mover>
  );
}
