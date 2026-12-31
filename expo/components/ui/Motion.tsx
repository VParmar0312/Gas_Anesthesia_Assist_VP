import React, { createContext, useContext, useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type ComponentType, type PropsWithChildren, type ReactNode } from "react";
import { Text, View, type PressableProps, type StyleProp, type TextProps, type ViewProps, type ViewStyle } from "react-native";
import { metrics, space, type MotionCurve, type MotionSpring, type TextRole } from "../../constants/theme";
import type { SwipeRowProps } from "../flow/SwipeRow";
import { Leaving, Pressable } from "./Pressable";
import { highlightGround, PressableScale } from "./PressableScale";
import { useMotionEngine } from "./StaticScope";
import { Txt } from "./Txt";
import { useReducedMotion } from "./useReducedMotion";

/**
 * C3.1 (T-C3.1, craft program §3.4): the named motions, each written once. What moves, how far and for how long is here;
 * what moves it is the engine a MotionProvider installed (components/motion/), asked for through the scope and never
 * imported (design rule 12). An engine is four parts: Mover, Ink, Fold and Swipe. With none installed, and in a
 * StaticScope, the four below draw the end state with plain views.
 *
 * Every motion ends in its end state at once with Reduce Motion. Nothing loops. A dose, rate, volume, weight or
 * calculator result is never handed to any of these (tests/motion-kit.test.ts). Zoom is not built (spike S4).
 *
 * What leaves is kept by its own parent here and goes with it: there is no engine exit animation, which would keep private
 * text drawn under the lock cover.
 */

const { exitMs, fillMs, pressMs, settleMs, staggerCap, staggerMs, swapMs, foldDelayMs } = metrics.motion;

/** How a move is made: a time on a named curve, or a named spring, after a delay. */
export type MotionBy = { ms: number; curve: MotionCurve; delayMs?: number } | { spring: MotionSpring; delayMs?: number };
type Pair = readonly [number, number];
/** What is drawn at progress 0 and at progress 1; between and beyond them it is a straight line. Points, or % of itself. */
export type MotionDraw = { opacity?: Pair; x?: Pair; y?: Pair; xPct?: Pair; yPct?: Pair; scale?: Pair };
export type MoverProps = PropsWithChildren<
  Pick<ViewProps, "testID" | "pointerEvents" | "accessibilityLiveRegion" | "aria-live" | "aria-hidden" | "accessibilityElementsHidden" | "importantForAccessibility"> & {
    /** Where the progress goes. */
    to: number;
    /** Where it starts when mounted; left out, it is drawn at `to` with no motion. */
    from?: number;
    by: MotionBy;
    draw: MotionDraw;
    /** The progress has arrived. Not called for a run that another took over, nor for the first draw. */
    onEnd?: () => void;
    style?: StyleProp<ViewStyle>;
    /** The element is a pressable with these props, not a view; progress 1 is the pressed look. */
    press?: Omit<PressableProps, "style" | "children">;
  }
>;
export type InkProps = TextProps & { color: string };
export type FoldProps = PropsWithChildren<{ style?: StyleProp<ViewStyle>; testID?: string }>;
export type SwipeProps = SwipeRowProps;
/** What an engine file exports (components/motion/engine.tsx, engine.reanimated.tsx). */
export type MotionEngine = {
  /** The engine's own name. The app cannot read GAS_MOTION_ENGINE: this, in the file Metro picked, is the one true source. */
  name: "legacy" | "reanimated";
  Mover: ComponentType<MoverProps>;
  Ink: ComponentType<InkProps>;
  Fold: ComponentType<FoldProps>;
  Swipe: ComponentType<SwipeProps>;
};

/** The look of a draw at a progress. The reanimated engine has the same sum as a worklet; a test compares the two. */
export function drawnAt(draw: MotionDraw, v: number): ViewStyle {
  const at = ([a, b]: Pair) => a + (b - a) * v;
  const transform: object[] = [];
  if (draw.x) transform.push({ translateX: at(draw.x) });
  if (draw.y) transform.push({ translateY: at(draw.y) });
  if (draw.xPct) transform.push({ translateX: `${at(draw.xPct)}%` });
  if (draw.yPct) transform.push({ translateY: `${at(draw.yPct)}%` });
  if (draw.scale) transform.push({ scale: at(draw.scale) });
  return { ...(draw.opacity ? { opacity: at(draw.opacity) } : null), ...(transform.length ? { transform: transform as ViewStyle["transform"] } : null) };
}

// --- No engine: the end state, in plain views ---
function StillMover({ to, from: _from, by: _by, draw, onEnd: _onEnd, press, style, children, ...rest }: MoverProps) {
  if (press)
    return (
      <Pressable {...press} style={({ pressed }) => [style, drawnAt(draw, pressed ? 1 : to)]}>
        {children}
      </Pressable>
    );
  return (
    <View {...rest} style={[style, drawnAt(draw, to)]}>
      {children}
    </View>
  );
}
const StillInk = ({ color, style, ...rest }: InkProps) => <Text {...rest} style={[style, { color }]} />;
const StillFold = (props: FoldProps) => <View {...props} />;
/** Every swipe has a button on the same screen (B-10), so without an engine the row is the row alone. */
const StillSwipe = ({ children }: SwipeProps) => <>{children}</>;
const STILL = { Mover: StillMover, Ink: StillInk, Fold: StillFold, Swipe: StillSwipe };
const useParts = (): Omit<MotionEngine, "name"> => useMotionEngine() ?? STILL;

/** Nothing is to be seen on the way: no engine here, or Reduce Motion. */
function useInstant(): boolean {
  const reduced = useReducedMotion();
  return useMotionEngine() === null || reduced;
}
/** The same asked by a control that hides a part of itself while a motion stands for it (Segmented). */
export const useMoves = (): boolean => !useInstant();
/**
 * Whether something is drawn: while shown, and after that until `gone` says it has left. Each change of `shown` is a turn, and
 * what has left is kept by its turn, so the end of an old leaving never hides what is shown again (S-880).
 */
function usePresent(shown: boolean, instant: boolean) {
  const [turn, setTurn] = useState({ shown, n: 0, over: !shown });
  const here = turn.shown === shown ? turn : { shown, n: turn.n + 1, over: false };
  const now = instant && !shown && !here.over ? { ...here, over: true } : here;
  if (now !== turn) setTurn(now);
  const [left, setLeft] = useState(-1);
  return { present: shown || !(now.over || left === now.n), gone: () => setLeft(now.n) };
}
const ENTER: MotionBy = { ms: settleMs, curve: "enter" };
const LEAVE: MotionBy = { ms: exitMs, curve: "exit" };
const wait = (index: number) => Math.min(Math.max(0, index), staggerCap - 1) * staggerMs;
const HIDDEN = { "aria-hidden": true, accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants" } as const;
/** What is on its way out takes the touches on it, so none falls through to what is under it, and does nothing with them. */
const GOING = { ...HIDDEN, pointerEvents: "box-only" } as const;
/** Nor does a press from a keyboard, which a cover does not stop. Always there, so nothing is mounted again as it leaves. */
function Inert({ when, children }: PropsWithChildren<{ when: boolean }>) {
  const outer = useContext(Leaving);
  return <Leaving.Provider value={outer || when}>{children}</Leaving.Provider>;
}
const LIVE = { accessibilityLiveRegion: "polite", "aria-live": "polite" } as const;
const COVER = { position: "absolute", top: 0, bottom: 0, left: 0, right: 0 } as const;

/**
 * Appear and Leave: something that arrives or goes in place. On glass, whose opacity cannot change, it moves 8 pt. `atOnce`: it is
 * there when it is mounted, for what takes the place of something like it in one frame.
 */
export function MotionAppear({ shown = true, atOnce = false, onGlass = false, gap, live = false, style, children, testID }: PropsWithChildren<{ shown?: boolean; atOnce?: boolean; onGlass?: boolean; gap?: number; live?: boolean; style?: StyleProp<ViewStyle>; testID?: string }>) {
  const { Mover } = useParts();
  const { present, gone } = usePresent(shown, useInstant());
  if (!present) return null;
  return (
    <Mover testID={testID} {...(live && shown ? LIVE : null)} {...(shown ? null : GOING)} from={atOnce && shown ? 1 : 0} to={shown ? 1 : 0} by={shown ? ENTER : LEAVE} draw={onGlass ? { y: [8, 0] } : { opacity: [0, 1] }} onEnd={shown ? undefined : gone} style={[{ gap }, style]}>
      <Inert when={!shown}>{children}</Inert>
    </Mover>
  );
}
/**
 * C3.2: Leave, for what its owner simply stops giving (a message that was closed or ran out). What to draw for `node`: the
 * node, which arrives by its own motion; then, once there is none, its last look as that fades; then null. Nothing in it can
 * be pressed or is read out as it goes, and a new node takes its place at once. With Reduce Motion or in a StaticScope it
 * just goes. `node` is the caller's own prop: one made in the same render would be new each time, and never settle.
 */
export function useLeaving(node: ReactNode, testID?: string): ReactNode {
  const { Mover } = useParts();
  const shown = node != null && typeof node !== "boolean";
  const { present, gone } = usePresent(shown, useInstant());
  const [last, setLast] = useState(node);
  if (shown && last !== node) setLast(node);
  if (!present) return null;
  return (
    <Mover testID={testID} {...(shown ? null : GOING)} to={shown ? 1 : 0} by={shown ? ENTER : LEAVE} draw={{ opacity: [0, 1] }} onEnd={shown ? undefined : gone} style={{ gap: space.sm }}>
      <Inert when={!shown}>{shown ? node : last}</Inert>
    </Mover>
  );
}
/** The same for a message among other things (a footer with its button under it). */
export function MotionLeave({ children, testID }: PropsWithChildren<{ testID?: string }>) {
  return <>{useLeaving(children, testID)}</>;
}

/** Highlight (components/ui/PressableScale.tsx draws a pressed row with it): a raised ground under what it holds. */
export function MotionHighlight({ on, ground, radius = 0, children, testID }: PropsWithChildren<{ on: boolean; ground: string; radius?: number; testID?: string }>) {
  const { Mover } = useParts();
  return (
    <View>
      <Mover testID={testID} {...highlightGround(on, ground, radius)} />
      {children}
    </View>
  );
}

type TickProps = PropsWithChildren<{ done: boolean; fill: string; style?: StyleProp<ViewStyle>; testID?: string }>;
const BOX = { alignItems: "center", justifyContent: "center", overflow: "hidden" } as const;
/**
 * Tick: the box fills and its check (the child) pops. Drawn at its state when first shown, as a plain box: a case page has
 * twenty, so the two that move are mounted by the first change of `done`. Never on a crisis page.
 */
export function MotionTick(props: TickProps) {
  const { done, fill, style, children } = props;
  const [turn, setTurn] = useState({ done, n: 0 });
  const now = turn.done === done ? turn : { done, n: turn.n + 1 };
  if (now !== turn) setTurn(now);
  if (now.n) return <Ticking {...props} n={now.n} />;
  return (
    <View {...HIDDEN} style={[BOX, style, done && { backgroundColor: fill }]}>
      {done ? children : null}
    </View>
  );
}
/** `n`: which change this is, the first of them 1. */
function Ticking({ done, n, fill, style, children, testID }: TickProps & { n: number }) {
  const { Mover } = useParts();
  const instant = useInstant();
  // Once the fill has come the box is of that colour itself, so nothing of its ground shows at the inside of its line.
  const [filled, setFilled] = useState(0);
  const way = { from: done ? 0 : 1, to: done ? 1 : 0 };
  return (
    <View {...HIDDEN} style={[BOX, style, done && (instant || filled === n) && { backgroundColor: fill }]}>
      <Mover {...way} by={{ ms: pressMs, curve: done ? "enter" : "exit" }} draw={{ opacity: [0, 1] }} onEnd={() => setFilled(n)} style={{ ...COVER, backgroundColor: fill }} />
      <Mover {...way} testID={testID} by={done ? { spring: "pop" } : { ms: pressMs, curve: "exit" }} draw={{ opacity: [0, 1], scale: [0.6, 1] }}>
        {children}
      </Mover>
    </View>
  );
}

/** The label of a tick: its ink eases to the new colour, never its opacity. At once under the legacy engine. */
export function MotionInk(props: InkProps) {
  const { Ink } = useParts();
  return <Ink {...props} />;
}

/**
 * Fold: a body that opens under its header (the children). Everything takes its new place at once, on both engines, and what
 * opened fades in there (`body`, or an Appear among the children) as the header's chevron turns.
 *
 * `glide`: under the reanimated engine this box goes from its old place to its new one instead, for the rows left when one is
 * taken away. What does not glide with it is in its new place at once, so for 200 ms the words of one would lie over the
 * other: only where all that stands under the change glides too, and never where a line holds a dose. No app page does
 * (tests/tick-fold-c33.test.ts); scripts/motion-check.js looks for words over words at every frame.
 */
export function MotionFold({ open = false, body, gap, glide = false, style, children, testID }: PropsWithChildren<{ open?: boolean; body?: ReactNode; gap?: number; glide?: boolean; style?: StyleProp<ViewStyle>; testID?: string }>) {
  const { Fold } = useParts();
  const Box = glide ? Fold : View;
  return (
    <Box testID={testID} style={[{ gap }, style]}>
      {children}
      {open && body != null ? <MotionAppear gap={gap}>{body}</MotionAppear> : null}
    </Box>
  );
}

/**
 * Complete: a section's last tick. The count gives way to a check that pops, and `onHeld` is called after the hold, for the
 * fold (at once with nothing to see). A section that is complete when first shown draws its check and calls nothing. The
 * check is hidden from VoiceOver: the header's own name says how much is done. It pops about its own middle, so in a column that
 * stretches what it holds the caller's `style` gives it its own width; as wide as the column, it would slide in from the side.
 */
export function MotionComplete({ done, count, check, onHeld, style, testID }: { done: boolean; count: ReactNode; check: ReactNode; onHeld?: () => void; style?: StyleProp<ViewStyle>; testID?: string }) {
  const { Mover } = useParts();
  const instant = useInstant();
  const [first, setFirst] = useState(done);
  if (first && !done) setFirst(false);
  const was = useRef(done);
  const held = useEffectEvent(() => onHeld?.());
  const holdMs = useEffectEvent(() => (instant ? 0 : foldDelayMs));
  useEffect(() => {
    const now = done && !was.current;
    was.current = done;
    if (!now) return;
    const ms = holdMs();
    if (!ms) return held();
    const timer = setTimeout(() => held(), ms);
    return () => clearTimeout(timer);
  }, [done]);
  if (!done) return <>{count}</>;
  return (
    <Mover {...HIDDEN} testID={testID} from={first ? 1 : 0} to={1} by={{ spring: "pop" }} draw={{ opacity: [0, 1], scale: [0.6, 1] }} style={style}>
      {check}
    </Mover>
  );
}

/**
 * S-888 (45): how far down what holds an Advance is scrolled, for a sheet that goes to its top as the next thing comes
 * (features/CaseEditorSheet.tsx). What leaves is drawn that much further up, so it goes from where it was seen.
 */
export const ScrolledBy = createContext<{ readonly current: number } | null>(null);

type Turn = { id: string; n: number; node: ReactNode; old: { n: number; node: ReactNode } | null };
/**
 * Advance: the answered question leaves up 8 pt, and once it is gone the next one, which has taken its place at once, rises
 * into it: 120 ms each, 240 in all, so no words of the one are ever seen over the other's. `id` names the question. The old
 * one keeps its key, so it is the same element that leaves (nothing in it is mounted a second time): it does nothing, is not
 * read out, and takes the touches on it, so none falls through to the new one. The new one, which cannot be seen until the
 * old one is gone, takes no touch until then either: nobody answers a question that is not on the screen.
 *
 * `leaves={false}`: the old one goes at once and the new one rises in 160 ms, for a change of size, where what stands under it
 * is in its new place at once and the old one would lie over it. `instant`: nothing is seen on the way (a screen reader, which
 * is moved to the new question).
 *
 * `onHere`: the thing of this `id` stands alone now, for words outside (the sheet's title) that change with it: told before
 * anything of that is drawn when nothing leaves, else once the old one is gone.
 */
export function MotionAdvance({ id, gap, leaves = true, instant: told = false, onHere, children, testID }: PropsWithChildren<{ id: string; gap?: number; leaves?: boolean; instant?: boolean; onHere?: (id: string) => void; testID?: string }>) {
  const { Mover } = useParts();
  const still = useInstant();
  const instant = still || told;
  const [last, setLast] = useState<Turn>({ id, n: 0, node: children, old: null });
  let turn = last;
  if (last.id !== id) turn = { id, n: last.n + 1, node: children, old: instant || !leaves ? null : { n: last.n, node: last.node } };
  else if (last.node !== children) turn = { ...last, node: children };
  // Dropped for good: were it drawn again when things may move once more, it would never say that it had gone.
  if (instant && turn.old) turn = { ...turn, old: null };
  if (turn !== last) setLast(turn);
  const [dropped, setDropped] = useState(-1);
  const old = turn.old?.n === dropped ? null : turn.old;
  const here = old ? null : turn.id;
  const tell = useEffectEvent((now: string) => onHere?.(now));
  useLayoutEffect(() => {
    if (here !== null) tell(here);
  }, [here]);
  // Read before the sheet goes to its top: an effect of what it holds runs before its own.
  const downRef = useContext(ScrolledBy);
  const [seen, setSeen] = useState({ n: -1, y: 0 });
  const going = old ? old.n : -1;
  useLayoutEffect(() => {
    if (going >= 0 && downRef) setSeen({ n: going, y: Math.max(0, downRef.current) });
  }, [going, downRef]);
  return (
    <View>
      {[
        <Mover key={`turn-${turn.n}`} testID={testID} pointerEvents={old ? "box-only" : undefined} from={turn.n && !instant ? 0 : 1} to={1} by={leaves ? { ms: exitMs, curve: "enter", delayMs: exitMs } : ENTER} draw={{ opacity: [0, 1], y: [8, 0] }} style={{ gap }}>
          <Inert when={false}>{turn.node}</Inert>
        </Mover>,
        old ? (
          <Mover key={`turn-${old.n}`} {...GOING} to={0} by={LEAVE} draw={{ opacity: [0, 1], y: [-8, 0] }} onEnd={() => setDropped(old.n)} style={{ position: "absolute", top: seen.n === going ? -seen.y : 0, left: 0, right: 0, gap }}>
            <Inert when>{old.node}</Inert>
          </Mover>
        ) : null,
      ]}
    </View>
  );
}
/**
 * Swap: the body under a segmented control changes with its thumb. The new body is there at once, under a veil of the page's
 * colour (`ground`) that fades off it in 180 ms: two bodies are never drawn together, and nothing in the body is mounted a
 * second time for the motion. Put it last in what it covers; `id` names the body, and `style` says where the veil starts.
 * Never over a dose, a weight or another number of the clinic, which may not fade (design rule 15).
 */
export function MotionSwap({ id, ground, style, testID }: { id: string; ground: string; style?: StyleProp<ViewStyle>; testID?: string }) {
  const { Mover } = useParts();
  const instant = useInstant();
  // `cut`: a change that is not seen on its way, nor later, once things may move again. Set while drawing alone, and `over` by the
  // motion alone (S-880).
  const [turn, setTurn] = useState({ id, n: 0, cut: true });
  let now = turn;
  if (turn.id !== id) now = { id, n: turn.n + 1, cut: instant };
  else if (instant && !turn.cut) now = { ...turn, cut: true };
  if (now !== turn) setTurn(now);
  const [over, setOver] = useState(0);
  if (now.cut || over === now.n) return null;
  return <Mover key={now.n} testID={testID} {...HIDDEN} pointerEvents="none" from={1} to={0} by={{ ms: swapMs, curve: "enter" }} draw={{ opacity: [0, 1] }} onEnd={() => setOver(now.n)} style={[{ ...COVER, backgroundColor: ground }, style]} />;
}

/**
 * Slide: the one thumb of a segmented control, `x` points from its left. Its width is the new segment's at once; it travels.
 * `from`: mounted there, it sets out at once. `onEnd`: it has arrived. Not drawn by a control that wraps or stacks, nor by one
 * where nothing moves (`useMoves`), where it would never say so.
 */
export function MotionSlide({ x, width, from, onEnd, style, testID }: { x: number; width: number; from?: number; onEnd?: () => void; style?: StyleProp<ViewStyle>; testID?: string }) {
  const { Mover } = useParts();
  return <Mover testID={testID} {...HIDDEN} pointerEvents="none" from={from} to={x} by={{ spring: "move" }} draw={{ x: [0, 1] }} onEnd={onEnd} style={[{ position: "absolute", top: 0, bottom: 0, left: 0, width }, style]} />;
}

/** The last level each named fill was drawn at, this session: in memory only. */
const levels = new Map<string, number>();
/**
 * Fill: a bar or a tube goes from the level it was last seen at, under `name`, to `f` (0 to 1). The first show of the
 * session is drawn at its level. The fill keeps its size and slides out of its track, so its end is never squashed (S-050:
 * no percentage height). `style` is the track; `across` fills from the left, else from the bottom.
 */
export function MotionFill({ name, f, ink, across = false, index = 0, style, testID }: { name: string; f: number; ink: string; across?: boolean; index?: number; style?: ViewStyle; testID?: string }) {
  const { Mover } = useParts();
  const to = Math.min(1, Math.max(0, f));
  const [from] = useState(() => levels.get(name) ?? to);
  useEffect(() => void levels.set(name, to), [name, to]);
  return (
    <View {...HIDDEN} style={[style, { overflow: "hidden" }]}>
      <Mover testID={testID} from={from} to={to} by={{ ms: fillMs, curve: "enter", delayMs: wait(index) }} draw={across ? { xPct: [-100, 0] } : { yPct: [100, 0] }} style={{ ...COVER, backgroundColor: ink, borderRadius: style?.borderRadius }} />
    </View>
  );
}

/**
 * Level: a box as long as the way a level can go (its parent's sides less `inset` at both ends), moved so that its leading edge
 * stands at `f` (0 to 1): up from the bottom, or `across` from the left. What it holds rides on that edge. The box never changes
 * its size, and its one value is only ever told where to go, never set back to where it was: a new layout and a value set back
 * reach an iPhone's screen apart, and one frame is wrong (S-888, 35). The first show is drawn in place.
 */
export function MotionLevel({ f, inset = 0, across = false, children, testID }: PropsWithChildren<{ f: number; inset?: number; across?: boolean; testID?: string }>) {
  const { Mover } = useParts();
  return (
    <Mover testID={testID} pointerEvents="none" to={f} by={{ ms: fillMs, curve: "enter" }} draw={across ? { xPct: [-100, 0] } : { yPct: [100, 0] }} style={{ ...COVER, ...(across ? { left: inset, right: inset } : { top: inset, bottom: inset }) }}>
      {children}
    </Mover>
  );
}

/** One figure of a Roll: the old one goes up out of its place as the new one comes from under it. */
function Figure({ char, role, testID }: { char: string; role?: TextRole; testID?: string }) {
  const { Mover } = useParts();
  const instant = useInstant();
  const [last, setLast] = useState<{ now: string; was: string | null; n: number }>({ now: char, was: null, n: 0 });
  const roll = last.now === char ? last : { now: char, was: instant ? null : last.now, n: last.n + 1 };
  if (roll !== last) setLast(roll);
  const [over, setOver] = useState(-1);
  const rolling = roll.was !== null && !instant && over !== roll.n;
  return (
    <View style={{ overflow: "hidden" }}>
      <View style={{ opacity: rolling ? 0 : 1 }}>
        <Txt role={role}>{char}</Txt>
      </View>
      {rolling ? (
        <Mover key={roll.n} testID={testID} from={0} to={1} by={{ ms: fillMs, curve: "enter" }} draw={{ yPct: [0, -50] }} onEnd={() => setOver(roll.n)} style={{ position: "absolute", top: 0, left: 0, right: 0 }}>
          <Txt role={role}>{roll.was}</Txt>
          <Txt role={role}>{roll.now}</Txt>
        </Mover>
      ) : null}
    </View>
  );
}
/**
 * Roll: a count of cases or items that the resident's own action just changed. It never shows a number it never had: each
 * figure goes from the old one to the new one. Only a whole count rolls. NEVER a dose, rate, volume, weight or calculator
 * result: tests/motion-kit.test.ts names every file that may draw it.
 */
export function MotionRoll({ count, role = "numeral", testID }: { count: number; role?: TextRole; testID?: string }) {
  const text = String(count);
  if (!Number.isInteger(count) || count < 0) return <Txt role={role}>{text}</Txt>;
  return (
    <View accessible accessibilityRole="text" accessibilityLabel={text} style={{ flexDirection: "row" }}>
      {[...text].map((char, i) => (
        // By its place from the right, so 9 to 10 rolls the units.
        <Figure key={text.length - i} char={char} role={role} testID={testID} />
      ))}
    </View>
  );
}

/**
 * Hold: a control that acts when held. A fill sweeps it over the long-press delay and tracks the finger, so it is the one
 * linear move; let go early, it Leaves. `onPress` is the tap twin and is required (design rule 15). The caller plays the one
 * haptic in `onHold`.
 */
export function MotionHold({ ms = 500, ink, onHold, onPress, children, style, testID, label }: PropsWithChildren<{ ms?: number; ink: string; onHold: () => void; onPress: () => void; style?: ViewStyle; testID?: string; label: string }>) {
  const { Mover } = useParts();
  const [held, setHeld] = useState(0);
  const [down, setDown] = useState(false);
  const { present, gone } = usePresent(down, useInstant());
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      delayLongPress={ms}
      onPress={onPress}
      onLongPress={onHold}
      onPressIn={() => {
        setHeld((n) => n + 1);
        setDown(true);
      }}
      onPressOut={() => setDown(false)}
      style={[style, { overflow: "hidden" }]}
    >
      {present ? (
        <Mover key={held} {...HIDDEN} pointerEvents="none" to={down ? 1 : 0} by={LEAVE} draw={{ opacity: [0, 1] }} onEnd={gone} style={COVER}>
          <Mover testID={testID} from={0} to={1} by={{ ms, curve: "linear" }} draw={{ xPct: [-100, 0] }} style={{ ...COVER, backgroundColor: ink }} />
        </Mover>
      ) : null}
      {children}
    </PressableScale>
  );
}

/** Swipe: a row that follows the finger and runs one action past the threshold. Each action also has a button (B-10). */
export function MotionSwipe(props: SwipeProps) {
  const { Swipe } = useParts();
  return <Swipe {...props} />;
}

/** The check of a receipt, which pops once; read out by the words beside it. */
export const MotionPop = ({ children, style }: PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) => {
  const { Mover } = useParts();
  return (
    <Mover {...HIDDEN} from={0} to={1} by={{ spring: "pop" }} draw={{ scale: [0.6, 1] }} style={[{ alignSelf: "flex-start" }, style]}>
      {children}
    </Mover>
  );
};
/** Receipt: a case logged. It rises 8 pt, its check pops, and it leaves in 120 ms. */
export function MotionReceipt({ shown = true, check, children, style, testID }: PropsWithChildren<{ shown?: boolean; check?: ReactNode; style?: StyleProp<ViewStyle>; testID?: string }>) {
  const { Mover } = useParts();
  const { present, gone } = usePresent(shown, useInstant());
  if (!present) return null;
  return (
    <Mover testID={testID} {...(shown ? LIVE : GOING)} from={0} to={shown ? 1 : 0} by={shown ? { spring: "move" } : LEAVE} draw={{ opacity: [0, 1], y: [8, 0] }} onEnd={shown ? undefined : gone} style={style}>
      {check ? <MotionPop>{check}</MotionPop> : null}
      <Inert when={!shown}>{children}</Inert>
    </Mover>
  );
}

/** The events whose seal has been played, this session. */
const sealed = new Set<string>();
/**
 * Seal: a case filed after read-back (D-13), or a minimum met: the mark and its word come up once per `event`. Shown again,
 * it is there. The caller draws it only for the event itself: never on a mismatch, never for an import.
 */
export function MotionSeal({ event, children, style, testID }: PropsWithChildren<{ event: string; style?: StyleProp<ViewStyle>; testID?: string }>) {
  const { Mover } = useParts();
  const [from] = useState(() => (sealed.has(event) ? 1 : 0));
  useEffect(() => void sealed.add(event), [event]);
  return (
    <Mover testID={testID} from={from} to={1} by={{ spring: "pop" }} draw={{ opacity: [0, 1], scale: [0.8, 1] }} style={style}>
      {children}
    </Mover>
  );
}
