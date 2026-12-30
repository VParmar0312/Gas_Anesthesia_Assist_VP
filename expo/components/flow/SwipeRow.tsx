import { useCallback, useLayoutEffect, useState, useSyncExternalStore, type PropsWithChildren } from "react";
import { Animated, PanResponder, Text, useWindowDimensions, View } from "react-native";
import { useTheme } from "../ui/theme";
import { easing } from "../ui/easing";
import { Icon, type IconName } from "../ui/Icon";
import { useMotionEngine } from "../ui/StaticScope";
import { useIsLeaving, useLeaveGuard } from "../ui/useLeaveGuard";
import { useReducedMotion } from "../ui/useReducedMotion";
import { spot } from "../../utils/tapGuard";
import { swipeResult, wantsSwipe } from "./model";
import { RETURN_MS, swipeTurn, type SwipeSide } from "./swipeTurn";
import { AX1, metrics, typeScale } from "../../constants/theme";

type Action = { label: string; onAction: () => void; tone?: "teal" | "rose" };
export type SwipeRowProps = PropsWithChildren<{
  left?: Action;
  right?: Action;
  enabled?: boolean;
  /** U4.1: the corner radius of the row inside (a case card's 22), so the row's backing follows its corners. */
  radius?: number;
}>;
/** The tone of a side's panel, for both engines. */
export const swipeTone = (a: Action, side: SwipeSide) => a.tone ?? (side === "left" ? "rose" : "teal");
/** The glyph over the word, by the word, so a row says its action once. Every word a row of Gas says is here (tests/swipe-c35.test.ts): from AX1 the glyph is all it shows. */
const GLYPH: Record<string, IconName> = { Edit: "edit", Repeat: "repeat", Delete: "delete", Remove: "delete" };

/** 20 pt drawn at 34 from AX1: with the pop's 1.15 it is 39 pt, and a line's row is 44 or more. */
const LARGE_GLYPH = 1.7;

/**
 * Y-11c / S-052: a row that runs one action when swiped far enough. Swiping right runs `right` (for example Edit);
 * swiping left runs `left` (for example Delete). Swipe is a shortcut only: every action must also be reachable by a
 * tap on the same screen (B-10), so the panels are hidden from VoiceOver and carry no controls of their own.
 *
 * C3.5 (T-C3.5): the row is drawn by the engine that is installed: PanSwipe below on React Native's own PanResponder and
 * Animated, the default, or Swipe in components/motion/engine.reanimated.tsx on gesture-handler. The engine is asked for
 * through the scope, so no engine package is ever named here (B-06i). With none (C3.1) the row is the row alone.
 */
export function SwipeRow(props: SwipeRowProps) {
  const engine = useMotionEngine();
  if (!engine) return <>{props.children}</>;
  return <engine.Swipe {...props} />;
}

/**
 * What the two engines ask of a row besides moving it. `on`: a swipe may start on it now. `letGo`: a drag that acts ended here,
 * in the window. Told before the action runs, so that whatever takes the line's place under the finger (the next line, the page
 * or the sheet that opens) ignores the second tap of a bounce (utils/tapGuard.ts `spot`).
 */
export function useSwipeRow({ left, right, enabled = true }: SwipeRowProps) {
  const [turn] = useState(swipeTurn);
  const leaving = useIsLeaving();
  const mayLeave = useLeaveGuard();
  const on = enabled && !leaving && !!(left || right);
  // Before the engine's own effects, which read what is taken here.
  useLayoutEffect(() => turn.take({ left, right, on }));
  useLayoutEffect(() => () => turn.end(), [turn]);
  const letGo = useCallback(
    (side: SwipeSide, x: number, y: number) => {
      spot.lifted(x, y);
      if (side === "left") mayLeave();
    },
    [mayLeave],
  );
  return { turn, on, letGo };
}

/**
 * What stands behind a row while it is out of its place: the action's glyph over its word, and, from the threshold on, the same
 * in the solid colour, with the glyph a little larger: let go now and it runs. Drawn only during a drag, and covered by the row
 * itself, which is why it needs no fade and why a list at rest mounts none of it.
 *
 * From AX1 up the glyph stands alone, larger: a word that grows with the text was cut by the row just where it says what will run
 * ("elete" at 120 pt), and the sign must be whole in the 72 pt that the row has moved when the panel turns solid.
 */
export function SwipePanel({ turn, left, right, radius = 12 }: Pick<SwipeRowProps, "left" | "right" | "radius"> & { turn: ReturnType<typeof swipeTurn> }) {
  const t = useTheme();
  const reduced = useReducedMotion();
  const engine = useMotionEngine();
  const { fontScale } = useWindowDimensions();
  const look = useSyncExternalStore(turn.look.subscribe, turn.look.get, turn.look.get);
  const action = look && { left, right }[look.side];
  if (!look || !action || !engine) return null;
  const tone = t.tones[swipeTone(action, look.side)];
  const ink = look.armed ? t.surface : tone.ink;
  const glyph = GLYPH[action.label];
  const large = fontScale >= AX1;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      aria-hidden
      pointerEvents="none"
      style={{
        position: "absolute",
        top: 0,
        bottom: 0,
        left: 0,
        right: 0,
        overflow: "hidden",
        justifyContent: "center",
        // The right action's panel shows on the row's left as the row moves right, and the reverse.
        alignItems: look.side === "right" ? "flex-start" : "flex-end",
        paddingHorizontal: 16,
        backgroundColor: look.armed ? tone.ink : tone.fill,
        borderRadius: radius,
      }}
    >
      <View style={{ alignItems: "center", gap: 2 }}>
        {glyph ? (
          <engine.Mover to={look.armed && !reduced ? 1 : 0} by={{ spring: "pop" }} draw={{ scale: [1, 1.15] }}>
            <Icon name={glyph} color={ink} scale={large ? LARGE_GLYPH : 1} />
          </engine.Mover>
        ) : null}
        {large && glyph ? null : (
          <Text style={{ color: ink, fontWeight: "600", fontSize: typeScale.callout.size }}>
            {action.label}
          </Text>
        )}
      </View>
    </View>
  );
}

const { exitMs, settleMs } = metrics.motion;
/** The row's one value, the moves it makes and the finger that drags it: made once, so nothing drawn in a drag begins it anew. */
function panRow(turn: ReturnType<typeof swipeTurn>) {
  const x = new Animated.Value(0);
  let now: Pick<SwipeRowProps, "left" | "right"> & { reduced: boolean; letGo: (side: SwipeSide, x: number, y: number) => void } = { reduced: false, letGo: () => {} };
  let width = 0;
  let out: ReturnType<typeof setTimeout> | undefined;
  const rest = () => {
    clearTimeout(out);
    x.setValue(0);
    turn.rest();
  };
  const slide = (to: number, duration: number, curve: "move" | "exit", then?: () => void) =>
    Animated.timing(x, { toValue: to, duration, easing: easing(curve), useNativeDriver: false }).start((r) => {
      if (r?.finished) then?.();
    });
  const settle = () => {
    clearTimeout(out);
    if (now.reduced) rest();
    else slide(0, settleMs, "move", () => turn.rest());
  };
  const cancel = () => {
    turn.cancel();
    settle();
  };
  const sides = () => ({ left: !!now.left, right: !!now.right });
  const pan = PanResponder.create({
    // Capture: take a clearly sideways drag of one finger from the checkbox inside; a vertical one stays a scroll.
    onMoveShouldSetPanResponderCapture: (_e, g) => turn.open() && g.numberActiveTouches < 2 && wantsSwipe(g.dx, g.dy, sides()),
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: () => {
      clearTimeout(out);
      turn.begin(rest);
    },
    onPanResponderStart: (_e, g) => {
      if (g.numberActiveTouches > 1 && turn.live()) cancel();
    },
    onPanResponderMove: (_e, g) => {
      if (!turn.live()) return;
      const side = g.dx > 0 ? "right" : "left";
      if (!now[side] || !g.dx) {
        x.setValue(0);
        return turn.show(null, false);
      }
      x.setValue(g.dx);
      turn.show(side, swipeResult(g.dx, sides()) === side);
    },
    onPanResponderRelease: (_e, g) => {
      if (!turn.live()) return;
      const side = swipeResult(g.dx, sides());
      if (!side) return cancel();
      now.letGo(side, g.moveX, g.moveY);
      if (side === "left") {
        // Its line is about to go, so the row goes on out and does not come back first. Its line still there: it comes back.
        if (!now.reduced) {
          slide(-width, exitMs, "exit");
          out = setTimeout(settle, RETURN_MS);
        } else rest();
      } else settle();
      turn.act(side);
    },
    onPanResponderTerminate: () => {
      if (turn.live()) cancel();
    },
  });
  return {
    x,
    pan,
    rest,
    take: (next: typeof now) => void (now = next),
    laidOut: (w: number) => void (width = w),
    close: () => {
      clearTimeout(out);
      x.stopAnimation();
    },
  };
}

/** The row under the legacy engine (components/motion/engine.tsx). One tree whether it can be swiped or not (S-115). */
export function PanSwipe({ children, ...props }: SwipeRowProps) {
  const { left, right, radius } = props;
  const t = useTheme();
  const reduced = useReducedMotion();
  const { turn, on, letGo } = useSwipeRow(props);
  const [row] = useState(() => panRow(turn));
  useLayoutEffect(() => row.take({ left, right, reduced, letGo }));
  // S-115: the editor that a swipe opens turns the swipe off in the middle of the row's return.
  useLayoutEffect(() => {
    if (!on) row.rest();
  }, [on, row]);
  useLayoutEffect(() => row.close, [row]);
  return (
    <View onLayout={(e) => row.laidOut(e.nativeEvent.layout.width)}>
      <SwipePanel turn={turn} left={left} right={right} radius={radius} />
      <Animated.View {...row.pan.panHandlers} style={{ transform: [{ translateX: row.x }], backgroundColor: on ? t.surface : undefined, borderRadius: radius }}>
        {children}
      </Animated.View>
    </View>
  );
}
