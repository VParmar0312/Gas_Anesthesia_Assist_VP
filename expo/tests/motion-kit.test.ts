/**
 * C3.1 (T-C3.1, craft program §3.4): the named motions of the kit (components/ui/Motion.tsx) and the engines that draw them
 * (components/motion). In a browser, frame by frame: scripts/motion-check.js. Here:
 * - with no engine every named motion is its end state in plain views; with one, it asks for the right move, once;
 * - with Reduce Motion nothing is asked for and the end state is set at once;
 * - an engine that throws as it loads is no engine, and the crisis pages open;
 * - the two engines draw a progress the same way;
 * - nothing loops, nothing leaves by an engine's own exit animation, and nothing clinical moves.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { metrics, motionCurves, motionSprings, palettes } from "../constants/theme";
import type { MotionDraw } from "../components/ui/Motion";
import { nativeBinary, typesOf, wordsOf, type Drawn } from "./helpers/nativeBinary";
import { fileText, ROOT } from "./helpers/source";

type Move = { how: string; to: number; ms?: number; delay?: number; spring?: number; from: number };
type Engine = "none" | "legacy" | "reanimated";

/** Reanimated as names and plain values: what the engine file asks of it, and what it was asked to do. */
function fakeReanimated(moves: Move[]) {
  type Shared = { v: number; get: () => number; set: (x: unknown) => void };
  const ask = (move: Omit<Move, "from">, done?: (f: boolean) => void) => ({ move, done });
  const views = new Proxy({} as Record<string, unknown>, { get: (_, k) => `Reanimated.${String(k)}` });
  return {
    __esModule: true,
    default: views,
    createAnimatedComponent: (of: { name: string }) => `Reanimated(${of.name})`,
    cubicBezier: (...p: number[]) => p.join(),
    Easing: { linear: "linear", bezier: (...p: number[]) => p.join() },
    ReduceMotion: { Never: "never" },
    LinearTransition: { duration: (ms: number) => ({ easing: () => ({ reduceMotion: () => ({ ms }) }) }) },
    useAnimatedStyle: (f: () => unknown) => f(),
    useSharedValue: undefined as unknown as (v: number) => Shared,
    withTiming: (to: number, c: { duration: number }, done?: (f: boolean) => void) => ask({ how: "timing", to, ms: c.duration }, done),
    withSpring: (to: number, c: { stiffness: number }, done?: (f: boolean) => void) => ask({ how: "spring", to, spring: c.stiffness }, done),
    withDelay: (delay: number, m: { move: Move }) => ({ ...m, move: { ...m.move, delay } }),
    shared: (v: number): Shared => {
      const s: Shared = {
        v,
        get: () => s.v,
        set: (x) => {
          if (typeof x === "number") return void (s.v = x);
          const { move, done } = x as { move: Move; done?: (f: boolean) => void };
          moves.push({ ...move, from: s.v });
          s.v = move.to;
          done?.(true);
        },
      };
      return s;
    },
  };
}

/** The kit's motion file on an iPhone, under an engine. */
function phone(which: Engine, reduced: boolean) {
  const moves: Move[] = [];
  const re = fakeReanimated(moves);
  const bin = nativeBinary({
    present: [],
    given: {
      "services/data": { usePreference: () => "standard", useStoreSelect: () => false, preferencesStore: {} },
      "services/haptics": { feel: () => {} },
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
  native.Easing = { linear: "linear", bezier: (...points: number[]) => points.join() };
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
  const go = (how: string) => (value: Value, c: { toValue: number; duration?: number; delay?: number; stiffness?: number }) => ({
    start: (done?: (r: { finished: boolean }) => void) => {
      moves.push({ how, to: c.toValue, from: value.v, ...(c.duration === undefined ? {} : { ms: c.duration }), ...(c.stiffness ? { spring: c.stiffness } : {}), ...(c.delay ? { delay: c.delay } : {}) });
      value.v = c.toValue;
      done?.({ finished: true });
    },
  });
  Object.assign(Animated, { Value, timing: go("timing"), spring: go("spring") });
  const kit = bin.load("components/ui/Motion");
  const { MotionScopeContext, StaticScope } = bin.load("components/ui/StaticScope");
  const { PaletteContext } = bin.load("components/ui/theme");
  const engine = which === "none" ? null : bin.load(which === "legacy" ? "components/motion/engine" : "components/motion/engine.reanimated").engine;
  const wrap = (el: unknown) =>
    bin.h(PaletteContext.Provider, { value: palettes.light }, bin.h(MotionScopeContext.Provider, { value: { engine, still: false } }, el));
  return {
    ...bin, kit, engine, moves, StaticScope,
    draw: (part: string, props: Record<string, unknown>, ...children: unknown[]) => bin.render(wrap(bin.h(kit[part], props, ...children)) as never),
  };
}
const flat = (style: unknown): Record<string, any> => Object.assign({}, ...[style].flat(Infinity).filter(Boolean));
const animated = (tree: Drawn[]) => typesOf(tree).filter((t) => /^(Animated|Reanimated)/.test(t));
const lookOf = (tree: Drawn[], id: string) => flat(tree.find((n) => n.props.testID === id)?.props.style);

/** Every named motion from its first state to its second; what is asked for; what is then drawn on the element of the id. */
const { pressMs, exitMs, settleMs, swapMs, fillMs, staggerMs, staggerCap } = metrics.motion;
const CASES: { part: string; first: Record<string, unknown>; then: Record<string, unknown>; asks: Partial<Move>[]; ends: object | null }[] = [
  { part: "MotionAppear", first: { shown: false }, then: { shown: true }, asks: [{ how: "timing", ms: settleMs, from: 0, to: 1 }], ends: { opacity: 1 } },
  { part: "MotionAppear", first: { shown: true }, then: { shown: false }, asks: [{ how: "timing", ms: settleMs }, { how: "timing", ms: exitMs, from: 1, to: 0 }], ends: null },
  { part: "MotionAppear", first: { shown: false, onGlass: true }, then: { shown: true, onGlass: true }, asks: [{ how: "timing", ms: settleMs }], ends: { transform: [{ translateY: 0 }] } },
  { part: "MotionHighlight", first: { on: false, ground: "red" }, then: { on: true, ground: "red" }, asks: [{ how: "timing", ms: pressMs, to: 1 }], ends: { opacity: 1 } },
  { part: "MotionTick", first: { done: false, fill: "red" }, then: { done: true, fill: "red" }, asks: [{ how: "timing", ms: pressMs }, { how: "spring", spring: motionSprings.pop.stiffness }], ends: { opacity: 1, transform: [{ scale: 1 }] } },
  { part: "MotionComplete", first: { done: false, count: "2 of 3", check: "done" }, then: { done: true, count: "2 of 3", check: "done" }, asks: [{ how: "spring", spring: motionSprings.pop.stiffness, from: 0 }], ends: { opacity: 1, transform: [{ scale: 1 }] } },
  { part: "MotionAssemble", first: { on: true, index: 2 }, then: { on: true, index: 2 }, asks: [{ how: "timing", ms: settleMs, delay: 2 * staggerMs }], ends: { opacity: 1, transform: [{ translateY: 0 }] } },
  { part: "MotionAssemble", first: { on: true, index: 30 }, then: { on: true, index: 30 }, asks: [{ how: "timing", ms: settleMs, delay: (staggerCap - 1) * staggerMs }], ends: { opacity: 1, transform: [{ translateY: 0 }] } },
  { part: "MotionAdvance", first: { id: "a" }, then: { id: "b" }, asks: [{ how: "timing", ms: settleMs, from: 0, to: 1 }, { how: "timing", ms: exitMs, from: 1, to: 0 }], ends: { opacity: 1, transform: [{ translateY: 0 }] } },
  { part: "MotionSwap", first: { id: "a" }, then: { id: "b" }, asks: [{ how: "timing", ms: swapMs, from: 0, to: 1 }, { how: "timing", ms: swapMs, from: 1, to: 0 }], ends: { opacity: 1, transform: [{ translateY: 0 }] } },
  { part: "MotionSlide", first: { x: 0, width: 50 }, then: { x: 50, width: 50 }, asks: [{ how: "spring", spring: motionSprings.move.stiffness, from: 0, to: 50 }], ends: { transform: [{ translateX: 50 }] } },
  { part: "MotionFill", first: { name: "n", f: 0.25, ink: "red", across: true }, then: { name: "n", f: 0.75, ink: "red", across: true }, asks: [{ how: "timing", ms: fillMs, from: 0.25, to: 0.75 }], ends: { transform: [{ translateX: "-25%" }] } },
  { part: "MotionReceipt", first: { shown: false }, then: { shown: true }, asks: [{ how: "spring", spring: motionSprings.move.stiffness, from: 0 }], ends: { opacity: 1, transform: [{ translateY: 0 }] } },
  { part: "MotionSeal", first: { event: "filed-1" }, then: { event: "filed-1" }, asks: [{ how: "spring", spring: motionSprings.pop.stiffness, from: 0 }], ends: { opacity: 1, transform: [{ scale: 1 }] } },
];

test("C3.1: under each engine every named motion asks for its own move, once, and ends in its end state; with Reduce Motion and with no engine it asks for nothing and is there", async () => {
  for (const which of ["legacy", "reanimated", "none"] as const)
    for (const reduced of [false, true]) {
      for (const { part, first, then, asks, ends } of CASES) {
        const p = phone(which, reduced);
        const why = `${part} ${JSON.stringify(then)} (${which}${reduced ? ", Reduce Motion" : ""})`;
        await p.draw(part, { ...first, testID: "it" }, "words");
        await p.draw(part, { ...then, testID: "it" }, "words");
        const tree = await p.draw(part, { ...then, testID: "it" }, "words");
        if (reduced || which === "none") assert.deepEqual(p.moves, [], `${why}: nothing is asked for`);
        else {
          assert.equal(p.moves.length, asks.length, `${why}: ${JSON.stringify(p.moves)}`);
          for (const ask of asks)
            assert.ok(p.moves.some((m) => Object.entries(ask).every(([k, v]) => m[k as keyof Move] === v)), `${why}: ${JSON.stringify(ask)} in ${JSON.stringify(p.moves)}`);
        }
        if (which === "none") assert.deepEqual(animated(tree), [], `${why}: plain views`);
        if (ends) for (const [k, v] of Object.entries(ends)) assert.deepEqual(lookOf(tree, "it")[k], v, `${why}: ${k}`);
        else assert.equal(tree.some((n) => n.props.testID === "it"), false, `${why}: gone`);
        p.close();
      }
    }
});

test("C3.1: an installed engine draws with its own parts, and a StaticScope below it with none", async () => {
  for (const which of ["legacy", "reanimated"] as const) {
    const p = phone(which, false);
    assert.equal(p.engine.name, which);
    const el = p.h(p.load("components/ui/PressableScale").PressableScale, { onPress: () => {} }, p.h(p.kit.MotionInk, { color: "red" }, "Ink"));
    assert.ok(animated(await p.draw("MotionFold", {}, el)).length >= (which === "legacy" ? 1 : 3), which);
    const still = await p.draw("MotionFold", {}, "x").then(() => p.render(p.h(p.StaticScope, null, p.h(p.kit.MotionFold, {}, el))));
    assert.deepEqual(animated(still), []);
    assert.equal(wordsOf(still), "Ink");
    p.close();
  }
});

test("C3.1: a press dims to 0.75 on the one pressable element, at once with no engine; a disabled one keeps its dim", async () => {
  const p = phone("none", false);
  const press = (props: Record<string, unknown>) => p.draw("MotionFold", {}, p.h(p.load("components/ui/PressableScale").PressableScale, props, "Go")).then((tree) => tree.filter((n) => n.type === "Pressable"));
  const [node, ...more] = await press({ onPress: () => {}, accessibilityRole: "button", style: { padding: 4 } });
  assert.equal(more.length, 0);
  assert.equal(node.type, "Pressable");
  assert.equal(node.props.accessibilityRole, "button");
  assert.deepEqual([flat(node.props.style).opacity, flat(node.props.pressedStyle).opacity, flat(node.props.style).padding], [1, 0.75, 4]);
  const [off] = await press({ disabled: true });
  assert.equal(flat(off.props.style).opacity, 0.5);
  p.close();
});

test("C3.1: a count rolls from the old figure to the new one, reads as one number, and only a whole count rolls", async () => {
  const p = phone("legacy", false);
  await p.draw("MotionRoll", { count: 9, testID: "it" });
  assert.equal(p.moves.length, 0, "the first show does not move");
  await p.draw("MotionRoll", { count: 10, testID: "it" });
  const tree = await p.draw("MotionRoll", { count: 10, testID: "it" });
  assert.deepEqual(p.moves.map((m) => [m.how, m.ms]), [["timing", fillMs]], "the units; the new ten is there");
  assert.equal(tree[0].props.accessibilityLabel, "10");
  assert.equal(wordsOf(tree), "1 0");
  p.moves.length = 0;
  for (const count of [2.5, -1, NaN]) assert.deepEqual(animated(await p.draw("MotionRoll", { count })), [], String(count));
  p.close();
});

test("C3.1: both engines draw a progress as the kit's own sum does, past its end too", async () => {
  const draws: MotionDraw[] = [{ opacity: [0, 1] }, { opacity: [1, 0.75], scale: [1, 0.97] }, { x: [0, 1] }, { y: [8, 0] }, { xPct: [-100, 0] }, { yPct: [0, -50], opacity: [0, 1] }];
  for (const which of ["legacy", "reanimated"] as const)
    for (const draw of draws)
      for (const to of [0, 0.25, 1, 1.02]) {
        const p = phone(which, true);
        const [node] = await p.render(p.h(p.engine.Mover, { to, by: { spring: "pop" }, draw }));
        assert.deepEqual(flat(node.props.style), p.kit.drawnAt(draw, to), `${which} ${JSON.stringify(draw)} at ${to}`);
        p.close();
      }
});

test("C3.1: an engine that throws while it loads is no engine: nothing moves, and the crisis list and a protocol's frame open", async () => {
  const broken = { get engine(): never { throw new Error("[Reanimated] Native part of Reanimated doesn't seem to be initialized"); } };
  const given = {
    "components/motion/engine": broken,
    "services/data": { usePreference: () => "standard", useStoreSelect: () => false, preferencesStore: {} },
    "services/haptics": { feel: () => {} },
    "components/ui": { ...Object.fromEntries(["Notice", "Screen", "useTheme"].map((k) => [k, k])), useTheme: () => palettes.light, StaticScope: undefined as unknown },
    "components/ui/clinical": { PanelRows: "PanelRows" },
    "features/Discovery": { EntryRow: "EntryRow", RelatedRows: "RelatedRows" },
  };
  const bin = nativeBinary({ present: [], given });
  given["components/ui"].StaticScope = bin.load("components/ui/StaticScope").StaticScope;
  const { MotionProvider, engineName } = bin.load("components/motion/index");
  assert.equal(engineName, "none");
  const { useMotionEngine } = bin.load("components/ui/StaticScope");
  let seen: unknown = "not asked";
  const Probe = () => ((seen = useMotionEngine()), "still here");
  assert.equal(wordsOf(await bin.render(bin.h(MotionProvider, null, bin.h(Probe)))), "still here");
  assert.equal(seen, null);
  const list = await bin.render(bin.h(MotionProvider, null, bin.h(bin.load("app/(tabs)/or/crisis/index").default)));
  assert.equal(list[0].type, "Screen");
  assert.ok(list.filter((n) => n.type === "EntryRow").length >= 10, "the list's protocols are drawn");
  assert.deepEqual(animated(list), []);
  bin.close();
  // The same file with an engine that loads installs it; a StaticScope above keeps its stillness.
  const whole = nativeBinary({ present: [], given: { "components/flow/SwipeRow": { SwipeRow: "SwipeRow" }, "services/data": given["services/data"] } });
  assert.equal(whole.load("components/motion/index").engineName, "legacy");
  whole.close();
  // It is asked for as the file loads and inside a try, never when something is first drawn.
  const door = fileText("components/motion/index.tsx");
  assert.match(door, /try \{\s*return \(require\("\.\/engine"\) as [^\n]*\n\s*\} catch \{\s*return null;/);
  assert.match(door, /\nconst engine = load\(\);\n/);
  assert.equal(door.split("load()").length - 1, 2, "called once, at the top of the file");
});

/** How far a spring goes past its end, as a part of the way. */
const overshoot = ({ stiffness, damping, mass }: { stiffness: number; damping: number; mass: number }) => {
  const z = damping / (2 * Math.sqrt(stiffness * mass));
  return z >= 1 ? 0 : Math.exp((-Math.PI * z) / Math.sqrt(1 - z * z));
};
test("C3.1: the curves are the cubics they are named for, and no spring goes 2% past its end", () => {
  assert.deepEqual(motionCurves.enter, [1 / 3, 1, 2 / 3, 1]);
  assert.deepEqual(motionCurves.exit, [1 / 3, 0, 2 / 3, 0]);
  // With x at 1/3 and 2/3 the curve's time is even, so y at t is the cubic itself.
  const y = ([, y1, , y2]: readonly number[], t: number) => 3 * (1 - t) ** 2 * t * y1 + 3 * (1 - t) * t ** 2 * y2 + t ** 3;
  for (const t of [0.1, 0.5, 0.9]) {
    assert.ok(Math.abs(y(motionCurves.enter, t) - (1 - (1 - t) ** 3)) < 1e-9);
    assert.ok(Math.abs(y(motionCurves.exit, t) - t ** 3) < 1e-9);
    assert.ok(Math.abs(y(motionCurves.linear, t) - t) < 1e-9);
  }
  for (const [name, s] of Object.entries(motionSprings)) assert.ok(overshoot(s) < 0.02, `${name}: ${overshoot(s)}`);
  assert.ok(overshoot({ stiffness: 300, damping: 15, mass: 1 }) > 0.02, "the check can tell");
});

test("C3.1: the bar's Back and its right-hand group, which the stack draws outside the page, are as still as the page", async () => {
  const seen: Record<string, unknown> = {};
  const told: Record<string, any> = {};
  const given: Record<string, unknown> = {
    "services/data": { usePreference: () => "standard", useStoreSelect: () => false, preferencesStore: {} },
    "services/haptics": { feel: () => {} },
    "components/ui/BarBack": { BarBack: () => ((seen.back = scope.useMotionEngine()), "Back") },
    "components/ui/BarSystem": { useSystemBar: () => false, barGround: () => ({}), SystemItems: "SystemItems" },
    "components/ui/useBarEdge": { useBarEdge: () => ({ edge: undefined, dragged: () => {} }) },
    "components/ui/ScrollView": { ScrollView: "ScrollView" },
    "components/ui/useReducedMotion": { useReducedMotion: () => false },
    "features/V1Frame": { useTitleOnScroll: () => ({}) },
    "features/titleBottom": { useTitleLayout: () => () => {} },
    "features/KeyboardDone": { useKeyboardHeight: () => 0 },
    "features/useFieldInView": { REVEAL_MARGIN: 8, useFieldInView: () => ({ show() {}, leave() {} }) },
    "features/NumberFields": { NumberFields: "NumberFields" },
    "react-native-safe-area-context": { SafeAreaView: "SafeAreaView", useSafeAreaInsets: () => ({ top: 0, bottom: 0 }) },
    "expo-constants": { __esModule: true, default: { expoConfig: { extra: {} } } },
    "expo-router": {
      useNavigation: () => ({ getParent: () => undefined, getState: () => undefined, isFocused: () => true, setOptions: (o: object) => void Object.assign(told, o) }),
      usePathname: () => "/or/crisis/mh", useRoute: () => ({ key: "mh", name: "crisis/[protocolId]" }), useRouter: () => ({}),
    },
  };
  const bin = nativeBinary({ present: [], given });
  const scope = bin.load("components/ui/StaticScope");
  const { PaletteContext } = bin.load("components/ui/theme");
  const { Screen } = bin.load("components/ui/index");
  const { engine } = bin.load("components/motion/engine");
  const Probe = () => ((seen.right = scope.useMotionEngine()), "Right");
  /** Under the root's engine, as the whole app is. */
  const root = (el: unknown) =>
    bin.render(bin.h(PaletteContext.Provider, { value: palettes.light }, bin.h(scope.MotionScopeContext.Provider, { value: { engine, still: false } }, el)));
  for (const still of [true, false]) {
    const page = bin.h(Screen, { title: "MH", back: true, crisis: false, actions: bin.h(Probe) });
    await root(still ? bin.h(scope.StaticScope, null, page) : page);
    // The stack draws both here, beside the page and not in it.
    const bar = await root(bin.h("Bar", null, told.headerLeft(), told.headerRight()));
    assert.equal(wordsOf(bar), "Back Right", `drawn${still ? " still" : ""}`);
    const want = still ? null : engine;
    assert.ok(seen.back === want && seen.right === want, still ? "a crisis page's bar has no engine" : "another page's bar has the root's");
    bin.close();
  }
});

const every = (dir: string): string[] =>
  readdirSync(join(ROOT, dir), { recursive: true, encoding: "utf8" }).filter((f) => /\.tsx?$/.test(f)).map((f) => `${dir}/${f}`);
const ours = ["app", "components", "features"].flatMap(every);
/** Without comments, which name what the code may not do. */
const code = (f: string) => fileText(f).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

test("C3.1: nothing loops, and nothing leaves or arrives by an engine's own animation, which would outlive the lock cover", () => {
  for (const f of ours) {
    assert.doesNotMatch(code(f), /\bwithRepeat\b|Animated\.loop\b|animationIterationCount|\bexiting=|\bentering=/, f);
    if (/components\/(motion|ui\/Motion)/.test(f)) assert.doesNotMatch(code(f), /setInterval/, f);
  }
});

/**
 * The motions that take old content away and bring new (Swap, Advance) or roll a figure (Roll), and who may use one, with what
 * it moves. A file that is not here fails, whatever it moves: add it with its reason, which can never be a dose, a rate, a
 * volume, a weight or a calculator result (design rule 15).
 */
const CONTENT_MOTIONS = /\bMotion(Swap|Roll|Advance)\b/;
const MAY_MOVE_CONTENT: Record<string, string> = {
  "features/dev/MotionCatalogue.tsx": "neutral samples for /catalogue",
};
/** Files that draw a number of the clinic by other means than the kit's parts below: nothing of theirs moves at all. */
const NUMBERS_OF_THE_CLINIC = [
  "app/(tabs)/or/block-checklist.tsx",
  "app/(tabs)/or/crisis/[protocolId].tsx",
  "app/(tabs)/today/pediatric-setup.tsx",
  "app/appstore/calculators.tsx",
  "app/appstore/crisis/[protocolId].tsx",
  "app/appstore/pediatric.tsx",
  "app/appstore/references.tsx",
  "app/paste-plan.tsx",
  "app/tool/[id].tsx",
  "components/flow/NumberChip.tsx",
  "components/ui/InstrumentPanel.tsx",
  "components/ui/Result.tsx",
  "features/Anticoagulation.tsx",
  "features/DoseForWeight.tsx",
  "features/DoseJump.tsx",
  "features/DoseLine.tsx",
  "features/DrugDetail.tsx",
  "features/SharedValueChips.tsx",
  "features/ToolPanel.tsx",
  "features/case/DoseToNotes.tsx",
];
const KIT_MOTION = ["components/ui/Motion.tsx", "components/ui/index.tsx"];
/** Everything of ours or React Native's that moves what it is given, by the name it is exported under. */
const MOVES = /^(Motion(?!Stack$|Provider$|ScopeContext$|Engine$|Scope$)[A-Z]\w*|useMotionEngine|Animated|LayoutAnimation|Appear|Rise|Assemble|RailFill|FloatTravel)$/;
/** What a file imports or hands on that moves, by its exported name, whatever it is called here; and those handed on under another. */
const readMoves = new Map<string, { moves: string[]; renamed: string[] }>();
function movesOf(text: string): { moves: string[]; renamed: string[] } {
  if (!readMoves.has(text)) {
    const moves = new Set<string>();
    const renamed: string[] = [];
    for (const s of ts.createSourceFile("x.tsx", text, ts.ScriptTarget.ES2022, true, ts.ScriptKind.TSX).statements) {
      if (ts.isImportDeclaration(s) && !s.importClause?.isTypeOnly) {
        if (/^react-native-(reanimated|worklets)/.test((s.moduleSpecifier as ts.StringLiteral).text)) moves.add("react-native-reanimated");
        const names = s.importClause?.namedBindings;
        if (names && ts.isNamedImports(names)) for (const e of names.elements) if (!e.isTypeOnly && MOVES.test((e.propertyName ?? e.name).text)) moves.add((e.propertyName ?? e.name).text);
        // The whole module under one name: what is asked of it.
        if (names && ts.isNamespaceImport(names)) for (const m of text.matchAll(new RegExp(`\\b${names.name.text}\\.(\\w+)`, "g"))) if (MOVES.test(m[1])) moves.add(m[1]);
      } else if (ts.isExportDeclaration(s) && s.exportClause && ts.isNamedExports(s.exportClause)) {
        for (const e of s.exportClause.elements) if (e.propertyName && MOVES.test(e.propertyName.text)) renamed.push(`${e.propertyName.text} as ${e.name.text}`);
      }
    }
    readMoves.set(text, { moves: [...moves].sort(), renamed });
  }
  return readMoves.get(text)!;
}
/**
 * Files that show a number of the clinic and yet hold an older motion of ours, round something else or by an older decision.
 * Each names what it may hold; anything more fails.
 */
const HELD_BEFORE: Record<string, { moves: string[]; why: string }> = {
  "app/(tabs)/plan/index.tsx": { moves: ["Appear"], why: "round the Get ready rows, five links with no number of the clinic; the plans' panel stands outside it" },
  // Not a clean case: the lines of the assembled sections do hold doses and their chips a weight (U2.4, older than this unit). The lead rules.
  "features/CaseSections.tsx": { moves: ["Assemble"], why: "HOLDS DOSES: a checklist's sections fade in once, for a case Capture just built (U2.4)" },
};
/** Who uses a motion of content without being named, which file of clinical numbers holds any motion, and who renames one. */
function movedNumbers(text: (f: string) => string) {
  const unnamed = ours.filter((f) => !KIT_MOTION.includes(f) && CONTENT_MOTIONS.test(text(f)) && !(f in MAY_MOVE_CONTENT));
  const drawsOne = ours.filter((f) => /<(Result|InstrumentPanel|DoseLine|DoseRows|DoseForWeight|DrugDetail|ToolPanel|SharedValueChips?|Highlighted|NumeralRow|AdaptiveSlider)\b|calculat/i.test(text(f)) && !/^app\/(catalogue|_layout)|^features\/dev\//.test(f));
  const still = [...new Set([...NUMBERS_OF_THE_CLINIC, ...drawsOne])];
  const byWord = /\bMotion(?!Stack|Provider|ScopeContext)[A-Z]\w*|\buseMotionEngine\b|Animated\.(timing|spring|View|Text)|react-native-reanimated/;
  const moving = still.filter((f) => !KIT_MOTION.includes(f) && (byWord.test(text(f)) || movesOf(text(f)).moves.some((m) => !HELD_BEFORE[f]?.moves.includes(m))));
  const renamed = ours.flatMap((f) => movesOf(text(f)).renamed.map((r) => `${f}: ${r}`));
  return { unnamed, moving, drawsOne, still, renamed };
}

test("C3.1 (design rule 15): no dose, rate, volume, weight or calculator result is ever handed to a motion", () => {
  const { unnamed, moving, drawsOne, still, renamed } = movedNumbers(code);
  assert.deepEqual(unnamed, [], "add the file to MAY_MOVE_CONTENT with what it moves, never a clinical number");
  assert.deepEqual(moving, [], "a file that draws a clinical number holds nothing that moves");
  assert.deepEqual(renamed, [], "a motion is handed on under its own name, so it is known where it is used");
  assert.ok(drawsOne.length >= 15, `files that draw a number of the clinic: ${drawsOne.length}`);
  for (const f of ["features/CaseTools.tsx", "features/case/CaseSuggestions.tsx", "app/library/[id].tsx"]) assert.ok(still.includes(f), `${f} draws one through another file`);
  for (const f of [...NUMBERS_OF_THE_CLINIC, ...Object.keys(MAY_MOVE_CONTENT)]) assert.ok(ours.includes(f), `${f} is there`);
  for (const f of Object.keys(MAY_MOVE_CONTENT)) assert.match(code(f), CONTENT_MOTIONS, `${f} still uses one, or leaves the list`);
  for (const [f, { moves }] of Object.entries(HELD_BEFORE)) {
    assert.ok(still.includes(f), `${f} shows a number of the clinic`);
    assert.deepEqual(movesOf(code(f)).moves, moves, `${f} still holds them, or leaves the list`);
    for (const m of moves) assert.equal(code(f).split(`<${m}`).length - 1, 1, `${f}: ${m}, once`);
  }
  assert.match(code("app/(tabs)/plan/index.tsx"), /<Appear>\s*<RowGroup>(\s*<Row\s(?:(?!<)[\s\S])*?\/>){5}\s*<\/RowGroup>\s*<\/Appear>/, "five links and nothing else");
  // Only the kit and the readout ask for the engine itself, so no screen can hand it a number past the named motions.
  const asks = ours.filter((f) => /\buseMotionEngine\b|\bMotionScopeContext\b/.test(code(f)));
  assert.deepEqual(asks.sort(), [
    "components/flow/SectionMotion.tsx", "components/flow/SwipeRow.tsx", "components/motion/index.tsx", "components/ui/Appear.tsx",
    "components/ui/Motion.tsx", "components/ui/PressableScale.tsx", "components/ui/StaticScope.tsx", "components/ui/Toast.tsx", "components/ui/index.tsx",
    "features/LaunchReadout.tsx", "features/useLaunchMark.ts",
  ]);
  // The check can tell: a dose handed to a Swap is found in any file, by its own name or another, and in these twice over.
  const withMore = (f: string, more: string) => movedNumbers((g) => (g === f ? `${code(g)}\n${more}` : code(g)));
  for (const f of [...NUMBERS_OF_THE_CLINIC, "features/case/CaseNotes.tsx", "app/(tabs)/plan/index.tsx"])
    for (const more of ["<MotionSwap id={dose}>{dose}</MotionSwap>", 'import { MotionRoll as R } from "../components/ui";', "<ui.MotionAdvance id={dose} />"]) {
      const got = withMore(f, more);
      assert.deepEqual(got.unnamed, [f], `${f}: ${more}`);
      if (NUMBERS_OF_THE_CLINIC.includes(f)) assert.deepEqual(got.moving, [f], `${f}: ${more}`);
    }
  // So is any other thing that moves, by what is imported and not by the word where it is used.
  for (const f of ["components/ui/Result.tsx", "features/SharedValueChips.tsx", "app/tool/[id].tsx", "features/CaseTools.tsx", "features/CaseSections.tsx", "app/(tabs)/plan/index.tsx"])
    for (const more of [
      'import { Animated as A } from "react-native";', 'import { View as V, LayoutAnimation } from "react-native";', 'import * as RN from "react-native";\nRN.LayoutAnimation.easeInEaseOut();',
      'import { Rise as R } from "../components/ui";', 'import { MotionAppear as Show } from "../components/ui";', 'import { FloatTravel, RailFill as F } from "../components/flow/SectionMotion";',
    ])
      assert.deepEqual(withMore(f, more).moving, [f], `${f}: ${more}`);
  assert.deepEqual(withMore("components/ui/index.tsx", 'export { MotionSwap as Change } from "./Motion";').renamed, ["components/ui/index.tsx: MotionSwap as Change"]);
});

test("C3.1 (S-850): a touch the bounce guard refuses is not drawn as a press", async () => {
  let refused = true;
  const bin = nativeBinary({ present: [], given: { "utils/tapGuard": { spot: { refused: () => refused } } } });
  const { Pressable } = bin.load("features/Pressable");
  const asked: boolean[] = [];
  const style = ({ pressed }: { pressed: boolean }) => (asked.push(pressed), { opacity: pressed ? 0.6 : 1 });
  const el = bin.h(Pressable, { style, onPress: () => {} });
  const [first] = await bin.render(el);
  assert.equal(first.props.pressedStyle.opacity, 0.6, "a press of VoiceOver or a keyboard is drawn");
  first.props.onPressIn({});
  assert.equal((await bin.render(el))[0].props.pressedStyle.opacity, 1, "refused");
  refused = false;
  first.props.onPressIn({});
  assert.equal((await bin.render(el))[0].props.pressedStyle.opacity, 0.6, "the next touch has its own answer");
  assert.deepEqual((await bin.render(bin.h(Pressable, { style: { padding: 1 } })))[0].props.style, { padding: 1 }, "a plain style is handed on");
  bin.close();
});
