/**
 * C3.5 (T-C3.5): one row that is swiped, under either motion engine and React itself (react-dom, over a stand-in for the page),
 * for faults in what outlives a gesture: a value kept from a row that was taken down in the middle of a move (S-115), an action
 * that runs after the row has gone. The finger is written down as a phone sends it and `wait` is the only clock.
 *
 * Real here: React, SwipeRow, both engine files, the drag's own rules, react-native-web's PanResponder (React Native's, the same
 * arithmetic) and utils/tapGuard. Modelled: Animated's value, which stops where it is when the last view drawn from it goes
 * (AnimatedValue.js __detach); Reanimated's shared value, which does not; gesture-handler's pan (12 pt sideways before 10 up or
 * down, one start, moves, one end that says whether it was cancelled); and the hop from its thread to React's, which takes a turn.
 */
import type { TestContext } from "node:test";
import { createRequire } from "node:module";
import * as React from "react";
import * as runtime from "react/jsx-runtime";
import { palettes, type Palette } from "../../constants/theme";
import { nativeBinary } from "./nativeBinary";

type Props = Record<string, any>;
export type SwipeEngine = "legacy" | "reanimated";
/** The phone's own width: the row fills it. */
export const WIDTH = 375;

const only = (x: unknown): React.ReactNode[] => [x].flat(Infinity).filter((c) => React.isValidElement(c) || typeof c === "string") as React.ReactNode[];
export const flat = (style: unknown): Props => Object.assign({}, ...[typeof style === "function" ? style() : style].flat(Infinity).map((s) => (typeof s === "function" ? s() : s)).filter(Boolean));

/** A value and the move it is in. `at` is the clock's own time. */
class Moving {
  run: { from: number; to: number; ms: number; since: number; done?: (finished: boolean) => void } | null = null;
  constructor(public v: number) {}
  start(run: NonNullable<Moving["run"]>) {
    this.stop();
    this.run = run;
  }
  stop() {
    const run = this.run;
    this.run = null;
    run?.done?.(false);
  }
  tick(now: number) {
    const run = this.run;
    if (!run) return;
    const f = run.ms ? Math.min(1, (now - run.since) / run.ms) : 1;
    this.v = run.from + (run.to - run.from) * f;
    if (f < 1) return;
    this.run = null;
    run.done?.(true);
  }
}
/** How long a spring is given here; the real one is set by its stiffness. */
const SPRING_MS = 440;

export type Row = { left?: Props; right?: Props; enabled?: boolean; radius?: number; [more: string]: unknown };
/** `onPress`: the row holds Gas's own Pressable, as a checklist line does; `press` is what it gives React Native. */
export async function swipePhone(t: TestContext, which: SwipeEngine, first: Row, { reduced = false, palette = palettes.light, leaving = false, fontScale = 1, onPress }: { reduced?: boolean; palette?: Palette; leaving?: boolean; fontScale?: number; onPress?: () => void } = {}) {
  let now = 0;
  const values = new Set<Moving>();
  const felt: string[] = [];
  /** What the gesture's thread asked React's to do. */
  let hops: (() => void)[] = [];
  const app = new Set<(state: string) => void>();
  const moves: { how: string; to: number }[] = [];

  class Value extends Moving {
    drawn = 0;
    constructor(v: number) {
      super(v);
      values.add(this);
    }
    setValue(v: number) {
      this.stop();
      this.v = v;
    }
    stopAnimation() {
      this.stop();
    }
    interpolate({ outputRange: [a, b] }: { outputRange: number[] }) {
      return a + (b - a) * this.v;
    }
  }
  const named = new Map<string, React.FunctionComponent<Props> & { part: string }>();
  const byName = (part: string) => {
    if (!named.has(part)) {
      const Part = (props: Props) => {
        const style = part.startsWith("Animated.") ? flat(props.style) : {};
        const held = (style.transform ?? []).flatMap((m: Props) => Object.values(m)).filter((v: unknown) => v instanceof Value) as Value[];
        React.useLayoutEffect(() => {
          // As AnimatedValue: with no view left to draw it, it stops where it is.
          for (const v of held) v.drawn++;
          return () => {
            for (const v of held) if (!--v.drawn) v.stop();
          };
          // eslint-disable-next-line react-hooks/exhaustive-deps
        }, []);
        React.useLayoutEffect(() => props.onLayout?.({ nativeEvent: { layout: { x: 0, y: 0, width: WIDTH, height: 48 } } }), []); // eslint-disable-line react-hooks/exhaustive-deps
        return React.createElement(React.Fragment, null, ...only(props.children));
      };
      named.set(part, Object.assign(Part, { part }));
    }
    return named.get(part)!;
  };
  const drawnWith = (make: typeof runtime.jsx) => (type: any, props: Props, key?: React.Key) => {
    const real = typeof type === "string" ? byName(type) : typeof type === "function" || type === React.Fragment || type?.$$typeof ? type : byName(String(type));
    return make(real, type === React.Fragment ? { children: React.Children.toArray(only(props.children)) } : props, key);
  };

  const shared = (v: number) => {
    const m = new Moving(v);
    values.add(m);
    return Object.assign(m, {
      get: () => m.v,
      set: (x: any) => {
        if (typeof x === "object" && x?.ask) {
          moves.push({ how: x.ask, to: x.to });
          return m.start({ from: m.v, to: x.to, ms: x.ms, since: now, done: x.done });
        }
        m.stop();
        m.v = x;
      },
    });
  };
  /** The config of the pan now in use: a stand-in for the one gesture-handler holds. */
  let pan: Props = {};
  const configs: Props[] = [];
  const PanResponder = createRequire(__filename)("../../node_modules/react-native-web/dist/cjs/vendor/react-native/PanResponder/index.js");
  const bin = nativeBinary({
    present: [],
    fontScale,
    given: {
      react: React,
      "react/jsx-runtime": { jsx: drawnWith(runtime.jsx), jsxs: drawnWith(runtime.jsxs), Fragment: React.Fragment },
      "services/data": { usePreference: () => "standard", useStoreSelect: () => false, preferencesStore: {} },
      "services/haptics": { feel: (e: string) => felt.push(e) },
      "content/sharedValues": { clearWhenAway() {}, clearWhenLocked() {}, clearWhenOff() {} },
      "components/ui/useReducedMotion": { useReducedMotion: () => reduced },
      // The drawing of an icon is another file's test.
      "components/ui/Icon": { Icon: "Icon" },
      "react-native-reanimated": {
        __esModule: true,
        default: new Proxy({}, { get: (_, k) => `Reanimated.${String(k)}` }),
        createAnimatedComponent: () => "Reanimated.Pressable",
        cubicBezier: () => "",
        Easing: { linear: "linear", bezier: (...p: number[]) => p.join() },
        ReduceMotion: { Never: "never" },
        LinearTransition: { duration: () => ({ easing: () => ({ reduceMotion: () => ({}) }) }) },
        useAnimatedStyle: (f: () => unknown) => f,
        useSharedValue: (v: number) => React.useState(() => shared(v))[0],
        withTiming: (to: number, c: Props, done?: (f: boolean) => void) => ({ ask: "timing", to, ms: c.duration, done }),
        withSpring: (to: number, _c: Props, done?: (f: boolean) => void) => ({ ask: "spring", to, ms: SPRING_MS, done }),
        withDelay: (_ms: number, m: unknown) => m,
        cancelAnimation: (s: Moving) => s.stop(),
      },
      "react-native-worklets": { scheduleOnRN: (f: (...a: unknown[]) => void, ...a: unknown[]) => void hops.push(() => f(...a)) },
      "react-native-gesture-handler": {
        GestureDetector: "GestureDetector",
        usePanGesture: (c: Props) => {
          React.useLayoutEffect(() => {
            pan = c;
            configs.push(c);
          }, [c]);
          return c;
        },
      },
    },
  });
  const native = bin.importPackage("react-native") as Props;
  native.PanResponder = PanResponder;
  native.Pressable = "Pressable";
  native.AppState = { currentState: "active", addEventListener: (_: string, f: (s: string) => void) => (app.add(f), { remove: () => void app.delete(f) }) };
  const go = (how: string, ms: (c: Props) => number) => (value: Value, c: Props) => ({
    start: (done?: (r: { finished: boolean }) => void) => {
      moves.push({ how, to: c.toValue });
      value.start({ from: value.v, to: c.toValue, ms: ms(c), since: now, done: (finished) => done?.({ finished }) });
    },
  });
  Object.assign(native.Animated, { Value, timing: go("timing", (c) => c.duration), spring: go("spring", () => SPRING_MS) });

  const { SwipeRow } = bin.load("components/flow/SwipeRow");
  const { MotionSwipe } = bin.load("components/ui/Motion");
  const { MotionScopeContext } = bin.load("components/ui/StaticScope");
  const { PaletteContext } = bin.load("components/ui/theme");
  const { Leaving, Pressable } = bin.load("components/ui/Pressable");
  const engine = bin.load(which === "legacy" ? "components/motion/engine" : "components/motion/engine.reanimated").engine;

  // --- the page React draws into ---
  const own = ["window", "document", "event", "setTimeout", "clearTimeout"].map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)] as const);
  const on = { addEventListener() {}, removeEventListener() {} };
  const document: Props = { ...on, nodeType: 9, defaultView: { HTMLIFrameElement: class {} } };
  const place = { ...on, nodeType: 1, nodeName: "DIV", tagName: "DIV", namespaceURI: "http://www.w3.org/1999/xhtml", ownerDocument: document, textContent: "", appendChild() {}, removeChild() {}, insertBefore() {} };
  document.documentElement = place;
  document.createTextNode = () => ({ ...on, nodeType: 3, ownerDocument: document });
  // A wait the app asks for is on this phone's clock too; React's own and this file's are not.
  const waits = new Map<object, { at: number; run: () => void }>();
  const { setTimeout: later, clearTimeout: never } = globalThis;
  Object.assign(globalThis as Props, {
    window: globalThis,
    document,
    setTimeout: (run: () => void, ms = 0, ...rest: unknown[]) => {
      if (ms < 100) return later(run, ms, ...rest);
      const id = {};
      waits.set(id, { at: now + ms, run });
      return id;
    },
    clearTimeout: (id: object) => (waits.delete(id) ? undefined : never(id as never)),
  });
  let mounts = 0;
  const Child = () => {
    React.useEffect(() => void mounts++, []);
    return onPress ? React.createElement(Pressable, { onPress, onLongPress: onPress }) : null;
  };
  let row: Row & { key?: string; gone?: boolean; part?: "row" | "kit"; leaving?: boolean } = { ...first, leaving };
  let again!: () => void;
  const Root = () => {
    const [n, set] = React.useState(0);
    again = () => set(n + 1);
    const { key = "line", gone, part = "row", leaving: goes = false, ...props } = row;
    return React.createElement(
      PaletteContext.Provider,
      { value: palette },
      React.createElement(MotionScopeContext.Provider, { value: { engine, still: false } }, React.createElement(Leaving.Provider, { value: goes }, gone ? null : React.createElement(part === "row" ? SwipeRow : MotionSwipe, { key, ...props }, React.createElement(Child)))),
    );
  };
  const web = (await import("react-dom/client" as string)) as { createRoot: (at: object, more: object) => { render: (x: unknown) => void; unmount: () => void } };
  const thrown: unknown[] = [];
  const root = web.createRoot(place, { onUncaughtError: (e: unknown) => void thrown.push(e) });
  /** Lets React draw what was asked of it. The page's own clock does not move. */
  const settle = async () => {
    for (let i = 0; i < 4; i++) {
      const due = hops;
      hops = [];
      due.forEach((f) => f());
      await new Promise((done) => setTimeout(done, 2));
      await new Promise((done) => setImmediate(done));
    }
    if (thrown.length) throw thrown[0];
  };
  const parts = () => {
    const out: { type: string; props: Props }[] = [];
    const walk = (fiber: any) => {
      for (let f = fiber; f; f = f.sibling) {
        if (f.type?.part) out.push({ type: f.type.part, props: f.memoizedProps });
        walk(f.child);
      }
    };
    walk((root as any)._internalRoot.current.child);
    return out;
  };
  root.render(React.createElement(Root));
  await settle();
  t.after(async () => {
    root.unmount();
    await settle();
    for (const [k, was] of own) if (was) Object.defineProperty(globalThis, k, was); else delete (globalThis as Props)[k];
  });

  /** Where the row is drawn: 0 when nothing in the tree is moved. */
  const at = () => {
    const mover = parts().find((p) => /^(Animated|Reanimated)\.View$/.test(p.type) && flat(p.props.style).transform?.[0] && "translateX" in flat(p.props.style).transform[0]);
    if (!mover) return 0;
    const x = flat(mover.props.style).transform[0].translateX;
    return Math.round(typeof x === "number" ? x : (x as Value).v);
  };
  const advance = (ms: number) => {
    now += ms;
    for (const v of values) v.tick(now);
    for (const [id, w] of waits) if (now >= w.at) waits.delete(id) && w.run();
  };
  /** The finger, as each system tells the row of it. */
  const history = { touchBank: [] as Props[], numberActiveTouches: 0, mostRecentTimeStamp: 0, indexOfSingleActiveTouch: 0 };
  const downs = () => history.touchBank.filter((b) => b.touchActive);
  let holds = false;
  let from = 0;
  let state: "none" | "began" | "active" | "failed" = "none";
  let grip: Props | null = null;
  const event = () => ({ nativeEvent: { touches: downs().map(() => ({})) }, touchHistory: history });
  const handlers = () => {
    const found = parts().find((p) => p.props.onMoveShouldSetResponderCapture);
    return (found?.props ?? null) as Props | null;
  };
  const centre = (k: "currentPageX" | "previousPageX") => downs().reduce((n, b) => n + b[k], 0) / Math.max(1, downs().length);
  const lies = () => ({ absoluteX: centre("currentPageX"), absoluteY: downs()[0]?.currentPageY ?? 20 });
  const stamp = () => (history.mostRecentTimeStamp += 16);
  const finger = {
    /** Another finger on the row, or the first. */
    async down(x = 187) {
      const time = stamp();
      history.touchBank.push({ touchActive: true, startPageX: x, startPageY: 20, currentPageX: x, currentPageY: 20, previousPageX: x, previousPageY: 20, startTimeStamp: time, currentTimeStamp: time, previousTimeStamp: time });
      history.numberActiveTouches = downs().length;
      if (which === "legacy") {
        if (history.numberActiveTouches === 1) grip = handlers();
        grip?.onStartShouldSetResponderCapture?.(event());
        if (holds) grip?.onResponderStart?.(event());
      } else if (state === "none" && parts().some((p) => p.type === "GestureDetector") && pan.enabled !== false) {
        state = "began";
        from = x;
        pan.onTouchesDown?.({ numberOfTouches: 1 });
        pan.onBegin?.({});
      } else if (state !== "none") {
        pan.onTouchesDown?.({ numberOfTouches: downs().length });
      }
      await settle();
    },
    /** The fingers move by this much together, sideways and down, from where they are. `draws` false: React is busy and draws nothing. */
    async by(dx: number, dy = 0, { steps = 6, draws = true } = {}) {
      for (let i = 0; i < steps; i++) {
        const time = stamp();
        for (const b of downs()) Object.assign(b, { previousPageX: b.currentPageX, previousPageY: b.currentPageY, previousTimeStamp: b.currentTimeStamp, currentPageX: b.currentPageX + dx / steps, currentPageY: b.currentPageY + dy / steps, currentTimeStamp: time });
        advance(16);
        if (which === "legacy") {
          if (!holds && grip?.onMoveShouldSetResponderCapture?.(event())) {
            holds = true;
            grip.onResponderGrant?.(event());
          }
          if (holds) grip?.onResponderMove?.(event());
        } else this.pan();
        if (draws) await settle();
        else hops.splice(0).forEach((f) => f());
      }
    },
    /** gesture-handler's pan: it fails first, or is taken, then moves. */
    pan() {
      const x = centre("currentPageX") - from;
      const y = (downs()[0]?.currentPageY ?? 20) - 20;
      const e = { translationX: x, translationY: y, velocityX: 0, numberOfPointers: downs().length, ...lies() };
      if (state === "began") {
        const [lo, hi] = pan.activeOffsetX;
        const [up, dn] = pan.failOffsetY;
        if (y < up || y > dn) {
          state = "failed";
          pan.onFinalize?.({ ...e, canceled: true });
        } else if (x < lo || x > hi) {
          state = "active";
          pan.onActivate?.(e);
        }
      } else if (state === "active") pan.onUpdate?.(e);
    },
    /** Every finger is lifted, or (`cancelled`) the system took them away: a swipe back, a call, the lock. */
    async up({ cancelled = false } = {}) {
      const e = { translationX: centre("currentPageX") - from, velocityX: 0, numberOfPointers: 0, canceled: cancelled, ...lies() };
      for (const b of downs()) b.touchActive = false;
      history.numberActiveTouches = 0;
      if (which === "legacy") {
        if (holds) {
          grip?.onResponderEnd?.(event());
          if (cancelled) grip?.onResponderTerminate?.(event());
          else grip?.onResponderRelease?.(event());
        }
      } else {
        if (state === "active") pan.onDeactivate?.(e);
        if (state === "active" || state === "began") pan.onFinalize?.(e);
      }
      history.touchBank = [];
      holds = false;
      grip = null;
      state = "none";
      await settle();
    },
  };
  return {
    finger, at, parts, felt, moves, configs, settle,
    mounts: () => mounts,
    /** A whole swipe: down, across, up. */
    swipe: async (dx: number, how?: { cancelled?: boolean; from?: number }) => {
      await finger.down(how?.from);
      await finger.by(dx);
      await finger.up(how);
    },
    /** The row as its screen draws it next. */
    give: async (next: Partial<typeof row>) => {
      row = { ...row, ...next };
      again();
      await settle();
    },
    /** The app goes to the back, or to the front again. */
    app: async (to: "inactive" | "background" | "active") => {
      [...app].forEach((f) => f(to));
      await settle();
    },
    listening: () => app.size,
    wait: async (ms: number) => {
      for (let i = 0; i < ms; i += 8) {
        advance(8);
        hops.splice(0).forEach((f) => f());
      }
      await settle();
    },
    /** What the line in the row gives React Native's own Pressable. */
    press: () => parts().find((p) => p.type === "Pressable")!.props,
    /** What is behind the row: the panel's words, its ground and its ink. */
    panel: () => {
      const hidden = parts().filter((p) => p.props.accessibilityElementsHidden && p.props.importantForAccessibility === "no-hide-descendants" && p.props.pointerEvents === "none" && flat(p.props.style).backgroundColor);
      const text = parts().filter((p) => p.type === "Text");
      const icon = parts().find((p) => p.type === "Icon");
      return hidden.length ? { words: text.map((x) => x.props.children).join(), ground: flat(hidden[0].props.style).backgroundColor as string, ink: flat(text[0]?.props.style).color as string, icon: icon?.props.name as string | undefined, iconInk: icon?.props.color as string | undefined } : null;
    },
  };
}
