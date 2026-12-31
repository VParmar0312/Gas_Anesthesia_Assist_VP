/**
 * An iPhone under one of the two motion engines (components/motion), or none, that writes down every move asked of it. A move
 * lands at once: what a test sees drawn is the end state, and `moves` says from where, how and how late. With `held` a move
 * stays where it began until `land` lets it end, and one that another took over never says it ended. With `whole` an animated
 * press is drawn down to the touch itself. Used by
 * tests/motion-kit.test.ts (C3.1), tests/tick-fold-c33.test.ts and tests/slide-advance-c34.test.ts.
 */
import { palettes } from "../../constants/theme";
import { nativeBinary, typesOf, type Drawn } from "./nativeBinary";

/** `delay`: how late it sets out. `timer`: the part of that which was asked for as a delay of the library's own. */
export type Move = { how: string; to: number; ms?: number; delay?: number; timer?: number; spring?: number; from: number };
export type Engine = "none" | "legacy" | "reanimated";

/**
 * C3.7 (S-888, 44): a wait inside a timing is the part in which its curve stays at 0, to the millisecond. A plain curve is a name
 * here and has none.
 */
const timed = (duration?: number, curve?: unknown): Partial<Move> => {
  if (duration === undefined) return {};
  if (typeof curve !== "function") return { ms: duration };
  let still = 0;
  while (still < duration && curve((still + 1) / duration) === 0) still++;
  return still ? { ms: duration - still, delay: still } : { ms: duration };
};
/** A move after a delay of the library's own, over any wait its curve has. */
const late = <M extends Partial<Move>>(move: M, by = 0): M => (by ? { ...move, delay: (move.delay ?? 0) + by, timer: by } : move);
/** A named curve as both libraries give it: text to compare, and a line from 0 to 1 when it is asked. */
const bezier = (...points: number[]) => Object.assign((u: number) => u, { toString: () => points.join() });

/** Lets a move of `value` end: at once, or, held, when told to. */
type Land = (value: object, end: (finished: boolean) => void) => void;

/** Reanimated as names and plain values: what the engine file asks of it, and what it was asked to do. */
function fakeReanimated(moves: Move[], land: Land) {
  type Shared = { v: number; get: () => number; set: (x: unknown) => void };
  const ask = (move: Omit<Move, "from">, done?: (f: boolean) => void) => ({ move, done });
  const views = new Proxy({} as Record<string, unknown>, { get: (_, k) => `Reanimated.${String(k)}` });
  return {
    __esModule: true,
    default: views,
    createAnimatedComponent: (of: { name: string }) => `Reanimated(${of.name})`,
    cubicBezier: (...p: number[]) => p.join(),
    Easing: { linear: "linear", bezier: (...p: number[]) => p.join(), bezierFn: bezier },
    ReduceMotion: { Never: "never" },
    LinearTransition: { duration: (ms: number) => ({ easing: () => ({ reduceMotion: () => ({ ms }) }) }) },
    useAnimatedStyle: (f: () => unknown) => f(),
    useSharedValue: undefined as unknown as (v: number) => Shared,
    withTiming: (to: number, c: { duration: number; easing?: unknown }, done?: (f: boolean) => void) => ask({ how: "timing", to, ...timed(c.duration, c.easing) }, done),
    withSpring: (to: number, c: { stiffness: number }, done?: (f: boolean) => void) => ask({ how: "spring", to, spring: c.stiffness }, done),
    withDelay: (delay: number, m: { move: Move }) => ({ ...m, move: late(m.move, delay) }),
    shared: (v: number): Shared => {
      const s: Shared = {
        v,
        get: () => s.v,
        set: (x) => {
          if (typeof x === "number") return void (s.v = x);
          const { move, done } = x as { move: Move; done?: (f: boolean) => void };
          moves.push({ ...move, from: s.v });
          land(s, (finished) => {
            if (finished) s.v = move.to;
            done?.(finished);
          });
        },
      };
      return s;
    },
  };
}

/** The kit's motion file on an iPhone, under an engine. */
export function phone(which: Engine, reduced: boolean, { fontScale = 1, symbols = false, held = false, whole = false } = {}) {
  const moves: Move[] = [];
  const running = new Map<object, (finished: boolean) => void>();
  const land: Land = (value, end) => {
    if (!held) return end(true);
    running.get(value)?.(false);
    running.set(value, end);
  };
  const re = fakeReanimated(moves, land);
  const bin = nativeBinary({
    // `symbols`: with SF Symbols, so an icon is one SymbolView. Without, its Lucide drawing.
    present: symbols ? ["SymbolModule"] : [],
    fontScale,
    given: {
      "services/data": { usePreference: () => "standard", useStoreSelect: () => false, preferencesStore: {} },
      "services/haptics": { feel: () => {} },
      "content/sharedValues": { clearWhenAway() {}, clearWhenLocked() {}, clearWhenOff() {} },
      "components/ui/useReducedMotion": { useReducedMotion: () => reduced },
      "components/flow/SwipeRow": { SwipeRow: "SwipeRow" },
      "react-native-reanimated": re,
      "react-native-worklets": { scheduleOnRN: (f: (...a: unknown[]) => void, ...a: unknown[]) => f(...a) },
      "react-native-gesture-handler": { GestureDetector: "GestureDetector", usePanGesture: (c: unknown) => c },
    },
  });
  const react = bin.importPackage("react") as { useRef: (v: unknown) => { current: any } };
  re.useSharedValue = (v) => (react.useRef(null).current ??= re.shared(v));
  // React Native's Animated, with a value that keeps its number and draws a straight line.
  const native = bin.importPackage("react-native") as { Animated: Record<string, unknown>; Easing: unknown };
  const { Animated } = native;
  native.Easing = { linear: "linear", bezier };
  class Value {
    constructor(public v: number) {}
    setValue(v: number) {
      this.v = v;
    }
    stopAnimation() {}
    interpolate({ outputRange: [a, b] }: { outputRange: (string | number)[] }) {
      if (typeof a === "number") return a + ((b as number) - a) * this.v;
      return `${parseFloat(a) + (parseFloat(String(b)) - parseFloat(a)) * this.v}%`;
    }
  }
  const go = (how: string) => (value: Value, c: { toValue: number; duration?: number; delay?: number; easing?: unknown; stiffness?: number }) => ({
    start: (done?: (r: { finished: boolean }) => void) => {
      moves.push(late({ how, to: c.toValue, from: value.v, ...timed(c.duration, c.easing), ...(c.stiffness ? { spring: c.stiffness } : {}) }, c.delay));
      land(value, (finished) => {
        if (finished) value.v = c.toValue;
        done?.({ finished });
      });
    },
  });
  Object.assign(Animated, { Value, timing: go("timing"), spring: go("spring") });
  if (whole) {
    const through = (of: unknown) => Object.defineProperty((props: object) => bin.h(of, props as Record<string, unknown>), "name", { value: "AnimatedPressable" });
    Animated.createAnimatedComponent = through;
    re.createAnimatedComponent = through as never;
  }
  const kit = bin.load("components/ui/Motion");
  const { MotionScopeContext, StaticScope } = bin.load("components/ui/StaticScope");
  const { PaletteContext } = bin.load("components/ui/theme");
  const engine = which === "none" ? null : bin.load(which === "legacy" ? "components/motion/engine" : "components/motion/engine.reanimated").engine;
  const wrap = (el: unknown) =>
    bin.h(PaletteContext.Provider, { value: palettes.light }, bin.h(MotionScopeContext.Provider, { value: { engine, still: false } }, el));
  return {
    ...bin, kit, engine, moves, StaticScope,
    land: () => {
      const due = [...running.values()];
      running.clear();
      due.forEach((end) => end(true));
    },
    /** Any element, under the engine. */
    show: (el: unknown): Promise<Drawn[]> => bin.render(wrap(el) as never),
    draw: (part: string, props: Record<string, unknown>, ...children: unknown[]) => bin.render(wrap(bin.h(kit[part], props, ...children)) as never),
  };
}
export const flat = (style: unknown): Record<string, any> => Object.assign({}, ...[style].flat(Infinity).filter(Boolean));
export const animated = (tree: Drawn[]) => typesOf(tree).filter((t) => /^(Animated|Reanimated)/.test(t));
export const lookOf = (tree: Drawn[], id: string) => flat(tree.find((n) => n.props.testID === id)?.props.style);
