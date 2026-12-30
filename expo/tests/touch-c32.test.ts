/**
 * C3.2 (T-C3.2, craft program §3.4): the touch language. One press for the whole app, each look of it, a message that leaves,
 * every curve named, nothing that loops, and the haptics in one table. The parts are drawn here through the default engine,
 * with React Native's Animated standing in; both engines' own moves are in tests/motion-kit.test.ts.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { contrastRatio, metrics, motionCurves, motionSprings, nestedRadius, palettes, increasedContrast, orDim, orPalette } from "../constants/theme";
import { newCase } from "../content/caseWorkspace";
import { hapticEvents, hapticKind } from "../utils/hapticRules";
import * as undoDelete from "../features/case/undoDelete";
import { NOT_SAVED } from "../services/store";
import { row } from "./helpers/cases";
import { Disk } from "./helpers/iosStorage";
import { nativeBinary, typesOf, wordsOf, type Drawn } from "./helpers/nativeBinary";
import { appStores, press, screen, textIn } from "./helpers/screen";
import { fileText, ROOT } from "./helpers/source";

const ours = ["app", "components", "features", "services", "utils"].flatMap((d) =>
  readdirSync(join(ROOT, d), { recursive: true, encoding: "utf8" })
    .filter((f) => /\.tsx?$/.test(f))
    .map((f) => `${d}/${f}`),
);
const isV1 = (f: string) => f.startsWith("app/appstore/");
/** The code alone, so words in a comment are not read as code. */
const code = (f: string) => fileText(f).replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/.*$/gm, "$1");
const flat = (style: unknown): Record<string, any> => Object.assign({}, ...[style].flat(Infinity).filter(Boolean));
const { pressMs, exitMs, settleMs } = metrics.motion;

// ---------- the close test ----------

/** Where a bare Pressable may stand, each with its reason. */
const MAY_PRESS_BARE: Record<string, string> = {
  "components/ui/Pressable.tsx": "the touch itself, which asks the bounce guard",
  "components/ui/PressableScale.tsx": "the kit's press",
  "components/ui/Motion.tsx": "a pressable with no engine, for a motion that is pressed (MotionHold)",
  "features/log/YearInGas.tsx": "THE ONE EXCEPTION: the year's picture, one image to VoiceOver, which asks where on it the finger was; nothing in it looks like a control, so nothing in it presses",
};
/** A press outside the kit's, by any name React Native gives one. */
const pressesBare = (text: string) => /<(Pressable|Touchable\w*|AnimatedPressable|Animated\.Pressable)\b|createAnimatedComponent\((Pressable|Touchable)/.test(text);

test("T-C3.2: Pressables that do not press through the kit: 0, but one named exception", () => {
  const bare = ours.filter((f) => !isV1(f) && !f.startsWith("components/motion/") && pressesBare(code(f)));
  assert.deepEqual(bare.sort(), Object.keys(MAY_PRESS_BARE).filter((f) => pressesBare(code(f))).sort());
  assert.ok(pressesBare(code("features/log/YearInGas.tsx")), "the exception is still needed, or leaves the list");
  // Each engine holds the one animated pressable the kit's press is drawn with.
  for (const f of ["components/motion/engine.tsx", "components/motion/engine.reanimated.tsx"]) assert.equal(code(f).match(/createAnimatedComponent\(Pressable\)/g)?.length, 1, f);
  // No control draws a press of its own beside the kit's.
  const own = ours.filter((f) => !isV1(f) && !(f in MAY_PRESS_BARE) && !f.startsWith("components/motion/") && /\(\{ pressed \}\)|\bpressed \?/.test(code(f)));
  assert.deepEqual(own, []);
  assert.ok(ours.filter((f) => /<PressableScale\b/.test(code(f))).length >= 30, "and they do press through it");
  // It can tell.
  for (const line of ["<Pressable onPress={x} />", "<TouchableOpacity />", "const A = Animated.createAnimatedComponent(Pressable);"]) assert.ok(pressesBare(line), line);
});

/** Every way a file has of getting a bare press: by its name, renamed or not, by the file that holds it, or off a package. */
const takesBare = (text: string) =>
  [...text.matchAll(/\b(?:import|export)\s+(?!type\b)([^;"']*?)\bfrom\s*["']([^"']+)["']/g)].some(([, names, from]) => /\b(Pressable|Touchable\w+)\b/.test(names) || (/\/Pressable$/.test(from) && !/^\{/.test(names.trim()))) ||
  /\.\s*(Pressable|Touchable\w+)\b|\brequire\(\s*["'][^"']*\/Pressable["']/.test(text) || /\bimport\(\s*["'][^"']*\/Pressable["']/.test(text);

test("T-C3.2: a bare press cannot come in under another name: who takes Pressable, from anywhere, is this list", () => {
  assert.deepEqual(ours.filter((f) => !isV1(f) && takesBare(code(f))).sort(), [
    "components/motion/engine.reanimated.tsx", "components/motion/engine.tsx",
    "components/ui/Motion.tsx", "components/ui/Pressable.tsx", "components/ui/PressableScale.tsx",
    // The old address, for v1.0.0's screens and the one exception.
    "features/Pressable.tsx", "features/log/YearInGas.tsx",
  ]);
  // It can tell.
  for (const line of [
    'import { Pressable as PressableScale } from "../Pressable";', 'import { Text, TouchableOpacity as Go } from "react-native";', 'import * as P from "../../components/ui/Pressable";',
    'export { Pressable } from "./Pressable";', 'import * as RN from "react-native"; const Go = RN.Pressable;', 'const { Pressable: Go } = require("./Pressable");',
  ]) assert.ok(takesBare(line), line);
  for (const line of ['import { PressableScale } from "./PressableScale";', 'import { type PressableProps, View } from "react-native";', 'import { Leaving } from "./Pressable";']) assert.ok(!takesBare(line), line);
});

test("T-C3.2, S-443: the kit takes its press and its guard from its own folder", () => {
  const kit = ours.filter((f) => f.startsWith("components/ui/"));
  assert.deepEqual(kit.filter((f) => /from "[^"]*features\/(Pressable|useLeaveGuard)"/.test(code(f))), []);
  assert.match(code("features/Pressable.tsx").trim(), /^export \{ Pressable \} from "\.\.\/components\/ui\/Pressable";$/);
  assert.match(code("features/useLeaveGuard.ts").trim(), /^export \{ useLeaveGuard \} from "\.\.\/components\/ui\/useLeaveGuard";$/);
});

/** Each call of a timing, with what is between its brackets. */
const timings = (text: string) =>
  [...text.matchAll(/\b(?:Animated\.timing|withTiming)\(/g)].map((m) => {
    let i = m.index! + m[0].length;
    for (let depth = 1; depth && i < text.length; i++) depth += text[i] === "(" ? 1 : text[i] === ")" ? -1 : 0;
    return text.slice(m.index!, i);
  });
const LOOPS = /\bAnimated\.loop\b|\bwithRepeat\b|\biterations: (-1|Infinity)|\binfinite\b|\brepeating\b/;

test("T-C3.2: every timing names a curve, and nothing loops", () => {
  // v1.0.0's own press on the crisis list is as it was (D-12).
  const mine = ours.filter((f) => !isV1(f));
  const all = mine.flatMap((f) => timings(code(f)).map((call) => ({ f, call })));
  assert.ok(all.length >= 5, `timings: ${all.length}`);
  assert.deepEqual(all.filter(({ call }) => !/\beasing\b/.test(call)).map(({ f, call }) => `${f}: ${call}`), []);
  // The word list of the note cleaner holds one of these words, "repeating", and moves nothing: that word alone is passed over there.
  const read = (f: string) => (f === "utils/gasWords.ts" ? code(f).replace(/\brepeating\b/, "") : code(f));
  assert.deepEqual(ours.filter((f) => LOOPS.test(read(f))), []);
  // It can tell.
  assert.equal(timings("Animated.timing(v, { toValue: f(1), duration: 3 }).start()")[0], "Animated.timing(v, { toValue: f(1), duration: 3 })");
  for (const line of ["Animated.loop(x)", "withRepeat(x)", "{ iterations: -1 }", 'effect={{ type: "pulse", repeating: true }}']) assert.match(line, LOOPS);
  // The kit's curve is the token's.
  const { easing } = nativeBinary({ present: [] }).load("components/ui/easing");
  for (const c of ["enter", "exit", "move"] as const) assert.equal(easing(c), motionCurves[c].join(), c);
  assert.equal(easing("linear"), "linear");
});

// ---------- the haptics ----------

test("T-C3.2: every haptic, in one table: what it plays, and who plays it", () => {
  assert.deepEqual(Object.fromEntries(hapticEvents.map((e) => [e, hapticKind(e)])), {
    caseSaved: "success", caseImported: "success", caseFiled: "success",
    caseUndone: "warning", filingMismatch: "warning",
    saveFailed: "error",
    templateSaved: "light", draftSaved: "light", sectionComplete: "light", caseBuilt: "light", backupMade: "light",
    answerChosen: "selection", swipeArmed: "selection", detentCrossed: "selection", stepChanged: "selection",
  });
  // Where each is played. One waits for the gesture it belongs to: detentCrossed for C3.6. C3.5 took swipeArmed off this list.
  const LATER: Record<string, string> = { detentCrossed: "C3.6" };
  const played = (e: string) => ours.filter((f) => !f.startsWith("features/dev/") && new RegExp(`\\bfeel\\(\\s*[^)]*"${e}"`).test(code(f)));
  for (const e of hapticEvents)
    if (e in LATER) assert.deepEqual(played(e), [], `${e} is wired by ${LATER[e]}, which takes it off this list`);
    else assert.ok(played(e).length > 0, `${e} is played somewhere`);
  assert.deepEqual(played("backupMade"), ["services/backup.ts"]);
  assert.deepEqual(played("stepChanged"), ["components/ui/AdaptiveSlider.tsx"]);
  assert.deepEqual(played("swipeArmed"), ["components/flow/swipeTurn.ts"]);
  // The owner's default: a tick on a checklist line has none.
  for (const f of ["components/ui/Check.tsx", "components/flow/TodoItem.tsx"]) assert.doesNotMatch(code(f), /\bfeel\(/, f);
});

// ---------- the parts, drawn ----------

type Move = { how: string; to: number; from: number; ms?: number; easing?: unknown; spring?: number };
/** The kit under the default engine. `whole`: its animated press is drawn down to the touch itself. `held`: a move stays where it began until `land` lets it end. */
function phone({ reduced = false, still = false, palette = palettes.light, given = {}, fontScale = 1, whole = false }: { reduced?: boolean; still?: boolean; palette?: unknown; given?: Record<string, unknown>; fontScale?: number; whole?: boolean } = {}) {
  const moves: Move[] = [];
  let landing: (() => void)[] = [];
  const spoken: string[] = [];
  const left: string[] = [];
  const felt: string[] = [];
  const bin = nativeBinary({
    present: ["SymbolModule"],
    fontScale,
    given: {
      "services/data": { usePreference: () => "standard", useStoreSelect: () => false, preferencesStore: {} },
      "services/haptics": { feel: (e: string) => felt.push(e) },
      "components/ui/useReducedMotion": { useReducedMotion: () => reduced },
      "components/ui/useLeaveGuard": { useLeaveGuard: () => () => left.push("guard") },
      "components/flow/SwipeRow": { SwipeRow: "SwipeRow" },
      ...given,
    },
  });
  const native = bin.importPackage("react-native") as { Animated: Record<string, unknown>; AccessibilityInfo: Record<string, unknown> };
  native.AccessibilityInfo.announceForAccessibility = (m: string) => spoken.push(m);
  class Value {
    constructor(public v: number) {}
    setValue(v: number) {
      this.v = v;
    }
    stopAnimation() {}
    interpolate({ outputRange: [a, b] }: { outputRange: number[] }) {
      return a + (b - a) * this.v;
    }
  }
  const go = (how: string) => (value: Value, c: { toValue: number; duration?: number; easing?: unknown; stiffness?: number }) => ({
    start: (done?: (r: { finished: boolean }) => void) => {
      moves.push({ how, to: c.toValue, from: value.v, ms: c.duration, easing: c.easing, spring: c.stiffness });
      landing.push(() => {
        value.v = c.toValue;
        done?.({ finished: true });
      });
    },
  });
  Object.assign(native.Animated, { Value, timing: go("timing"), spring: go("spring") });
  if (whole) native.Animated.createAnimatedComponent = (of: unknown) => Object.defineProperty((props: object) => bin.h(of, props as Record<string, unknown>), "name", { value: "AnimatedPressable" });
  const { MotionScopeContext } = bin.load("components/ui/StaticScope");
  const { PaletteContext } = bin.load("components/ui/theme");
  const { engine } = bin.load("components/motion/engine");
  const value = still ? { engine: null, still: true } : { engine, still: false };
  return {
    ...bin, moves, spoken, left, felt,
    land: () => {
      const due = landing;
      landing = [];
      due.forEach((f) => f());
    },
    draw: (file: string, part: string, props: Record<string, unknown> = {}, ...children: unknown[]): Promise<Drawn[]> =>
      bin.render(bin.h(PaletteContext.Provider, { value: palette }, bin.h(MotionScopeContext.Provider, { value }, bin.h(bin.load(file)[part], props, ...children))) as never),
  };
}
const SCALE = "components/ui/PressableScale";
const isPress = (n: Drawn) => /Pressable/.test(n.type);
const button = (tree: Drawn[]) => tree.find(isPress)!;
const look = (n: Drawn) => flat(n.props.style);

test("T-C3.2: the press: 90 ms in on the enter curve, a spring out; a card also shrinks 3%; one pressable element, which tells the guard first", async () => {
  const p = phone();
  const props = { accessibilityRole: "button", scale: true, style: { padding: 4 }, onPressIn: () => p.left.push("own"), onPress() {} };
  const draw = () => p.draw(SCALE, "PressableScale", props, "Go");
  const rest = await draw();
  assert.equal(rest.filter(isPress).length, 1);
  assert.deepEqual([look(button(rest)).opacity, look(button(rest)).transform, look(button(rest)).padding], [1, [{ scale: 1 }], 4]);
  button(rest).props.onPressIn();
  assert.deepEqual(p.left, ["guard", "own"]);
  await draw();
  assert.deepEqual(p.moves, [{ how: "timing", from: 0, to: 1, ms: pressMs, easing: motionCurves.enter.join(), spring: undefined }]);
  p.land();
  const held = button(await draw());
  assert.equal(look(held).opacity, 0.75);
  assert.ok(Math.abs(look(held).transform[0].scale - 0.97) < 1e-9);
  held.props.onPressOut();
  await draw();
  assert.equal(p.moves[1].spring, motionSprings.press.stiffness);
  p.land();
  assert.equal(look(button(await draw())).opacity, 1);
  p.close();
});

test("T-C3.2: a control dims at rest only when it should: disabled, or busy where that is given, or never with its own rest opacity", async () => {
  for (const still of [false, true])
    for (const [props, at] of [
      [{}, 1], [{ disabled: true }, 0.5], [{ disabled: true, busy: false }, 1], [{ disabled: true, busy: true }, 0.5],
      [{ disabled: true, restOpacity: 1 }, 1], [{ restOpacity: 0.4 }, 0.4], [{ disabled: true, highlight: true }, 0.5], [{ highlight: true, restOpacity: 0.4 }, 0.4],
    ] as const) {
      const p = phone({ still });
      const node = button(await p.draw(SCALE, "PressableScale", props, "Go"));
      assert.equal(look(node).opacity, at, `${JSON.stringify(props)}, ${still ? "static" : "engine"}`);
      if (still) assert.equal(flat(node.props.pressedStyle).opacity, at * 0.75, "static: the immediate dim");
      p.close();
    }
});

test("T-C3.2: a control disabled under the finger is let go", async () => {
  const p = phone();
  button(await p.draw(SCALE, "PressableScale", {}, "Go")).props.onPressIn();
  await p.draw(SCALE, "PressableScale", {}, "Go");
  p.land();
  await p.draw(SCALE, "PressableScale", { disabled: true }, "Go");
  p.land();
  assert.equal(p.moves.at(-1)!.to, 0);
  assert.equal(look(button(await p.draw(SCALE, "PressableScale", { disabled: true }, "Go"))).opacity, 0.5);
  p.close();
});

test("T-C3.2: a row's ground turns raised to the sides of its surface, mounted by the first press; its words keep their opacity", async () => {
  const p = phone();
  const draw = () => p.draw(SCALE, "PressableScale", { highlight: 16 }, "A row");
  const moving = (tree: Drawn[]) => tree.filter((n) => /^Animated/.test(n.type));
  const rest = await draw();
  assert.deepEqual(moving(rest), [], "a list at rest holds nothing for it");
  button(rest).props.onPressIn();
  await draw();
  assert.deepEqual([p.moves[0].ms, p.moves[0].easing, p.moves[0].to], [pressMs, motionCurves.enter.join(), 1]);
  p.land();
  const held = await draw();
  const [ground] = moving(held);
  const { backgroundColor, opacity, left, right, position } = look(ground);
  assert.deepEqual({ backgroundColor, opacity, left, right, position }, { backgroundColor: palettes.light.raised, opacity: 1, left: -16, right: -16, position: "absolute" });
  assert.equal(ground.props.pointerEvents, "none");
  assert.equal(look(button(held)).opacity, 1, "the words keep their opacity, so their contrast holds");
  button(held).props.onPressOut();
  await draw();
  assert.deepEqual([p.moves[1].ms, p.moves[1].easing], [settleMs, motionCurves.exit.join()]);
  p.close();
});

/** The control `which` finds, held: its words' opacity and the ground under them, if it draws one. */
async function hold(p: ReturnType<typeof phone>, draw: () => Promise<Drawn[]>, which: (tree: Drawn[]) => Drawn) {
  which(await draw()).props.onPressIn();
  await draw();
  p.land();
  const tree = await draw();
  const at = tree.indexOf(which(tree));
  const under = tree[at + 1];
  return { tree, words: look(tree[at]).opacity, ground: under && /^Animated/.test(under.type) && look(under).position === "absolute" ? look(under) : null };
}

test("T-C3.2: in OR-dim, where raised cannot be told from the surface, and in a StaticScope, a row dims; in increased contrast its ground still turns and its words stay whole", async () => {
  const shows = (p: { raised: string; surface: string }) => contrastRatio(p.raised, p.surface) >= 1.15;
  for (const [name, palette, dims] of [
    ["light", palettes.light, false], ["dark", palettes.dark, false],
    ["increased contrast, light", increasedContrast(palettes.light), false], ["increased contrast, dark", increasedContrast(palettes.dark), false],
    ["OR-dim", orPalette(palettes.dark, "on", "standard"), true], ["OR-dim, increased contrast", orPalette(palettes.dark, "on", "increased"), true],
  ] as const) {
    assert.equal(shows(palette), !dims, `${name}: the reason, ${contrastRatio(palette.raised, palette.surface).toFixed(2)}:1`);
    assert.equal(palette.raised === orDim.raised, dims, name);
    const p = phone({ palette });
    const held = await hold(p, () => p.draw(SCALE, "PressableScale", { highlight: true }, "A row"), button);
    assert.deepEqual([held.words, held.ground?.backgroundColor], dims ? [0.75, undefined] : [1, palette.raised], name);
    // What is read on the held ground can be read.
    if (!dims) for (const ink of [palette.text, palette.muted, palette.tones.amber.ink]) assert.ok(contrastRatio(ink, palette.raised) >= (name.startsWith("increased") ? 7 : 4.5), `${name}: ${ink}`);
    p.close();
  }
  const p = phone({ still: true });
  const tree = await p.draw("components/ui/Row", "Row", { title: "A row", onPress() {} });
  assert.deepEqual(typesOf(tree).filter((t) => /^Animated/.test(t)), []);
  assert.equal(flat(button(tree).props.pressedStyle).opacity, 0.75);
  p.close();
});

test("T-C3.2: the controls as they are drawn: which keep their look when off, which rest lower, and which shrink", async () => {
  const at = async (file: string, part: string, props: object, how: Parameters<typeof phone>[0] = {}, pick: (tree: Drawn[]) => Drawn = button) => {
    const p = phone(how);
    const drawn = look(pick(await p.draw(file, part, props as Record<string, unknown>)));
    p.close();
    return drawn;
  };
  // Off is these two controls' ordinary state, and what they say must be read in it.
  assert.equal((await at("components/ui/Check", "Check", { label: "Suction", checked: false, disabled: true, onPress() {} })).opacity, 1, "a Room preparation line of another day");
  assert.equal((await at("components/flow/EvidenceBadge", "EvidenceBadge", { level: "high" })).opacity, 1, "a badge that opens nothing");
  // Any other control that is off is half as strong.
  assert.equal((await at("components/ui/Button", "Button", { title: "Save", disabled: true, onPress() {} })).opacity, 0.5);
  assert.equal((await at("components/ui/Row", "Row", { title: "A row", disabled: true, onPress() {} })).opacity, 0.5);
  // Only the filled button shrinks.
  const shrinks = async (props: object) => !!(await at("components/ui/Button", "Button", { title: "Save", onPress() {}, ...props })).transform;
  assert.deepEqual([await shrinks({}), await shrinks({ subtle: true }), await shrinks({ plain: true }), await shrinks({ danger: true }), await shrinks({ bar: true })], [true, false, false, false, false]);
  // The glove stepper at the end of its range.
  const glove = { given: { "services/data": { usePreference: () => "on", useStoreSelect: () => true, useStore: () => ({ data: {} }), preferencesStore: {} } } };
  const slider = { accessibilityLabel: "Weight", value: 10, minimumValue: 0, maximumValue: 10, step: 1, onValueChange() {} };
  assert.equal((await at("components/ui/AdaptiveSlider", "default", slider, glove, (tree) => tree.filter(isPress).at(-1)!)).opacity, 0.4, "no more to add");
  assert.equal((await at("components/ui/AdaptiveSlider", "default", slider, glove)).opacity, 1, "but less can be taken");
  // The star, while its save runs.
  const p = phone({
    given: {
      "services/data": { usePreference: () => "standard", useStoreSelect: (_: unknown, f: (s: object) => unknown) => f({ loaded: true, data: { favorites: [] } }), preferencesStore: {}, toggleFavorite: () => new Promise(() => {}) },
      "features/AppLock": { useLock: () => ({ locked: false }) },
      "components/ui/index": { useTheme: () => palettes.light, Notice: "Notice" },
      "components/ui": { useTheme: () => palettes.light, Notice: "Notice" },
    },
  });
  const star = async () => button(await p.draw("features/FavoriteIcon", "FavoriteIcon", { id: "drug-1" }));
  assert.equal(look(await star()).opacity, 1);
  void (await star()).props.onPress();
  const busy = await star();
  assert.deepEqual([busy.props.disabled, look(busy).opacity], [true, 0.6]);
  p.close();
});

test("T-C3.2: a held row of a grouped list turns its ground to the sides of its surface: a panel's rows, the log entry's and its Emergency switch", async () => {
  const wide = { backgroundColor: palettes.light.raised, left: -16, right: -16 };
  const sides = (g: Record<string, any> | null) => g && { backgroundColor: g.backgroundColor, left: g.left, right: g.right };
  // A row that asks its PanelRows how far, as OR's tools and Library's results do.
  for (const [bleed, ground, words] of [[16, wide, 1], [undefined, null, 0.75]] as const) {
    const p = phone();
    const { RowBleed } = p.load("components/ui/clinical");
    const { useContext } = p.importPackage("react") as { useContext: (c: unknown) => unknown };
    const Line = () => p.h(p.load(SCALE).PressableScale, { highlight: useContext(RowBleed) }, "Words");
    const held = await hold(p, () => p.draw("components/ui/clinical", "PanelRows", { bleed }, p.h(Line)), button);
    assert.deepEqual([sides(held.ground), held.words], [ground, words], `bleed ${bleed}`);
    p.close();
  }
  for (const f of ["features/Discovery.tsx", "app/(tabs)/or/tools.tsx"]) assert.match(code(f), /highlight=\{(?:flat \? bleed : undefined|useContext\(RowBleed\))\}/, f);

  const entry = { title: "Lap chole", rows: [{ field: "site", label: "Site", value: "Main OR" }, { field: "role", label: "Role", value: "Not set", missing: true }], onEdit() {}, emergency: { on: false, onChange() {} } };
  for (const [name, which] of [
    ["a field", (tree: Drawn[]) => tree.find((n) => n.props.accessibilityLabel === "Change Role, Not set" && isPress(n))!],
    ["Emergency", (tree: Drawn[]) => tree.find((n) => n.props.accessibilityRole === "switch")!],
  ] as const) {
    const c = phone();
    const held = await hold(c, () => c.draw("components/flow/LogConfirmCard", "LogConfirmCard", entry), which);
    assert.deepEqual([sides(held.ground), held.words], [wide, 1], name);
    const card = look(held.tree[0]);
    assert.deepEqual([card.padding, card.overflow, card.borderRadius], [16, "hidden", 22], "its card, which cuts it at the corner");
    c.close();
  }
});

test("T-C3.2: with Reduce Motion a press still shows, at once", async () => {
  const p = phone({ reduced: true });
  button(await p.draw(SCALE, "PressableScale", { scale: true }, "Go")).props.onPressIn();
  await p.draw(SCALE, "PressableScale", { scale: true }, "Go");
  assert.equal(look(button(await p.draw(SCALE, "PressableScale", { scale: true }, "Go"))).opacity, 0.75);
  assert.deepEqual(p.moves, []);
  p.close();
});

// ---------- the messages ----------

const TOAST = { message: "Case deleted.", onUndo() {} };
const liveIn = (tree: Drawn[]) => tree.filter((n) => n.props.accessibilityLiveRegion === "polite").length;

test("T-C3.2: a message fades in over 160 ms on the enter curve; a case logged rises 8 pt on the move spring and its check pops, once", async () => {
  const p = phone();
  const first = await p.draw("components/ui/Toast", "Toast", TOAST);
  assert.equal(look(first[0]).opacity, 0);
  assert.deepEqual(p.moves.map((m) => [m.how, m.ms, m.easing, m.to]), [["timing", settleMs, motionCurves.enter.join(), 1]]);
  p.land();
  const there = await p.draw("components/ui/Toast", "Toast", TOAST);
  assert.equal(look(there[0]).opacity, 1);
  assert.deepEqual([liveIn(there), p.spoken], [1, ["Case deleted."]], "said once");
  p.close();

  const r = phone();
  const saved = await r.draw("components/ui/Toast", "Toast", { ...TOAST, message: "Saved lap chole.", receipt: true });
  assert.deepEqual(look(saved[0]).transform, [{ translateY: 8 }]);
  assert.deepEqual(r.moves.map((m) => m.spring).sort(), [motionSprings.move.stiffness, motionSprings.pop.stiffness].sort());
  r.land();
  const again = await r.draw("components/ui/Toast", "Toast", { ...TOAST, message: "Saved lap chole.", receipt: true });
  assert.equal(r.moves.length, 2, "once");
  assert.equal(again.filter((n) => n.type === "SymbolView").length, 1, "its check");
  assert.ok(again.some((n) => n.props["aria-hidden"] && look(n).transform), "which is not read out");
  assert.deepEqual([wordsOf(again), r.spoken], ["Saved lap chole. Undo", ["Saved lap chole."]]);
  r.close();

  for (const how of [{ reduced: true }, { still: true }]) {
    const q = phone(how);
    const tree = await q.draw("components/ui/Toast", "Toast", { ...TOAST, receipt: true });
    assert.deepEqual([look(tree[0]).opacity, liveIn(tree), q.moves.length], [1, 1, 0], JSON.stringify(how));
    q.close();
  }
});

test("T-C3.2: a message that its page stops giving fades for 120 ms, takes the touches on it, says nothing, then is gone", async () => {
  const p = phone();
  const Msg = p.load("components/ui/Toast").Toast;
  const draw = (message?: string) => p.draw("components/ui/Motion", "MotionLeave", {}, message ? p.h(Msg, { ...TOAST, message }) : null);
  assert.deepEqual(await draw(), []);
  await draw("Case deleted.");
  p.land();
  await draw("Case deleted.");
  p.moves.length = 0;
  await draw();
  assert.deepEqual(p.moves.map((m) => [m.ms, m.easing, m.to]), [[exitMs, motionCurves.exit.join(), 0]]);
  const going = await draw();
  assert.ok(wordsOf(going).includes("Case deleted."), "its last look");
  assert.equal(going[0].props.pointerEvents, "box-only", "a tap meant for Undo is not given to what is under it");
  assert.equal(going[0].props.accessibilityElementsHidden, true);
  p.land();
  await draw();
  assert.deepEqual(await draw(), [], "gone");
  assert.deepEqual(p.spoken, ["Case deleted."], "said once, as it came");
  // One that comes while another leaves is there at once, whole and to be pressed.
  await draw("First.");
  await draw();
  const next = await draw("Second.");
  assert.ok(wordsOf(next).includes("Second.") && !wordsOf(next).includes("First."));
  assert.equal(next[0].props.pointerEvents, undefined);
  p.close();
});

test("T-C3.2: what is leaving does nothing for a press that comes without a touch, as Return on a keyboard whose focus is on Undo", async () => {
  const enter = { nativeEvent: {} };
  for (const [part, on, off] of [
    ["MotionLeave", (undo: unknown) => [{}, undo], () => [{}, null]],
    ["MotionAppear", (undo: unknown) => [{ shown: true }, undo], (undo: unknown) => [{ shown: false }, undo]],
    ["MotionReceipt", (undo: unknown) => [{ shown: true }, undo], (undo: unknown) => [{ shown: false }, undo]],
  ] as [string, (u: unknown) => [object, unknown], (u: unknown) => [object, unknown]][]) {
    const p = phone({ whole: true });
    let undone = 0;
    const undo = p.h(p.load("components/ui/Toast").Toast, { message: "Case deleted.", onUndo: () => undone++ });
    const draw = ([props, child]: [object, unknown]) => p.draw("components/ui/Motion", part, props as Record<string, unknown>, child);
    const press = (tree: Drawn[]) => {
      const button = tree.find((n) => n.type === "Pressable")!;
      button.props.onPressIn?.(enter);
      button.props.onPress?.(enter);
      button.props.onLongPress?.(enter);
      button.props.onPressOut?.(enter);
    };
    await draw(on(undo));
    p.land();
    press(await draw(on(undo)));
    assert.equal(undone, 1, `${part}: live while it is there`);
    await draw(off(undo));
    const going = await draw(off(undo));
    assert.ok(wordsOf(going).includes("Undo"), `${part}: still drawn`);
    press(going);
    assert.equal(undone, 1, `${part}: not once it is leaving`);
    // Shown again before it has gone, it is live again.
    await draw(on(undo));
    press(await draw(on(undo)));
    assert.equal(undone, 2, `${part}: live again`);
    p.close();
  }
  // The answered question under the next one.
  const q = phone({ whole: true });
  const answered: string[] = [];
  const ask = (id: string) => q.draw("components/ui/Motion", "MotionAdvance", { id }, q.h(q.load(SCALE).PressableScale, { onPress: () => answered.push(id) }, id));
  await ask("one");
  await ask("two");
  for (const b of (await ask("two")).filter((n) => n.type === "Pressable")) b.props.onPress?.(enter);
  assert.deepEqual(answered, ["two"]);
  q.close();
});

test("T-C3.2: with Reduce Motion, or in a StaticScope, a message goes at once", async () => {
  for (const how of [{ reduced: true }, { still: true }]) {
    const p = phone(how);
    const Msg = p.load("components/ui/Toast").Toast;
    await p.draw("components/ui/Motion", "MotionLeave", {}, p.h(Msg, TOAST));
    await p.draw("components/ui/Motion", "MotionLeave", {}, null);
    assert.deepEqual([await p.draw("components/ui/Motion", "MotionLeave", {}, null), p.moves], [[], []], JSON.stringify(how));
    p.close();
  }
});

test("T-C3.2: every message leaves by the kit, but the two on the OR tab, which go at once", () => {
  const places: Record<string, string> = {
    "app/(tabs)/plan/index.tsx": "MessageFooter", "app/attending/[id].tsx": "MessageFooter", "features/attending/AskAfterLog.tsx": "MotionLeave",
    "features/log/QuickLog.tsx": "MotionLeave", "features/log/StartingTotalsSheet.tsx": "MotionLeave", "features/log/NotMine.tsx": "MotionLeave", "features/case/CasePage.tsx": "MotionLeave",
    // C3.5: what a result's own menu did, said by the Library.
    "features/library/StarSaid.tsx": "MessageFooter",
  };
  // Receipt.tsx draws the message QuickLog.tsx places. A receipt drawn over the lists goes with its card.
  const draws = ours.filter((f) => !f.startsWith("components/ui/") && !f.startsWith("features/dev/") && f !== "app/catalogue.tsx" && /<Toast\b/.test(code(f)));
  assert.deepEqual(draws.sort(), [...Object.keys(places), "features/log/Receipt.tsx"].sort());
  for (const [f, by] of Object.entries(places)) assert.match(code(f), new RegExp(`<${by}>`), f);
  // On the OR tab the next message may be there already, and two would cover the Crisis row (D-74): both go at once.
  assert.match(code("features/case/CasePage.tsx"), /\{place === "or" \? message : <MotionLeave>\{message\}<\/MotionLeave>\}/);
  assert.match(code("features/log/NotMine.tsx"), /return or \? toasts : <MotionLeave>\{toasts\}<\/MotionLeave>;/);
  // A footer is there only while it has something to say or it is leaving, so no page keeps an empty bar.
  assert.match(code("components/ui/index.tsx"), /export function MessageFooter\(\{ children \}: PropsWithChildren\) \{\s*const message = useLeaving\(children\);\s*return message \? <ScreenFooter>\{message\}<\/ScreenFooter> : null;/);
});

// ---------- what else the unit took ----------

test("T-C3.2: the glove stepper ticks once for a step that changes the value, and never on a crisis page", async () => {
  const slider = (value: number, max = 10, still = false) => {
    const p = phone({ still, given: { "services/data": { usePreference: () => "on", useStoreSelect: () => true, useStore: () => ({ data: {} }), preferencesStore: {} } } });
    let now = value;
    const draw = () => p.draw("components/ui/AdaptiveSlider", "default", { accessibilityLabel: "Weight", value: now, minimumValue: 0, maximumValue: max, step: 1, onValueChange: (v: number) => (now = v) });
    return { p, draw, now: () => now };
  };
  for (const [value, still, felt, after] of [[5, false, ["stepChanged"], 6], [10, false, [], 10], [5, true, [], 6]] as const) {
    const s = slider(value, 10, still);
    const plus = (await s.draw()).filter(isPress).at(-1)!;
    plus.props.onPressIn?.();
    plus.props.onPress?.();
    plus.props.onPressOut?.();
    assert.deepEqual([s.p.felt, s.now()], [felt, after], `${value}${still ? ", static" : ""}`);
    s.p.close();
  }
});

test("S-888 (3): a RowGroup in a card has the corner concentric with the card's; on the page and on a crisis page its own", async () => {
  const corner = async (wrap: [string, string, object?][]) => {
    const p = phone();
    const row = p.h(p.load("components/ui/Row").RowGroup, {}, p.h("Mark", {}));
    const el = wrap.reduceRight<unknown>((inner, [file, part, props]) => p.h((p.load(file)[part] as any).Provider ?? p.load(file)[part], props ?? {}, inner), row);
    const tree = await p.draw("components/ui/StaticScope", "StaticScope", {}, el);
    p.close();
    return look(tree[tree.findIndex((n) => n.type === "Mark") - 1]).borderRadius;
  };
  assert.equal(await corner([]), 22);
  assert.equal(await corner([["components/ui/Card", "Card"]]), nestedRadius(16));
  assert.equal(await corner([["components/ui/theme", "CrisisLook", { value: true }], ["components/ui/Card", "Card"]]), 12);
});

test("C3.3: a minimum's card on Progress cuts at its corner, so a held row of its list does not draw past it", async (t) => {
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  const s = screen("features/log/MinimumCard.tsx", data);
  const row = { id: "m", ruleId: "m", title: "Cesarean delivery", completed: 1, minimum: 20, status: "unsure", pr: "", owed: 0 };
  const [outer] = s.draw("MinimumCard", { row, yearCount: 1, today: "2026-12-29", large: false, target: null, onTarget: () => {}, planned: "", rotation: "", templates: [], open: true, onOpen: () => {}, onStarter: () => {} });
  const { borderRadius, overflow } = flat(outer.props.style);
  assert.deepEqual([outer.type, borderRadius, overflow, (outer.props.children as { type: string }).type], ["View", 22, "hidden", "Card"]);
  s.close();
});

test("S-888 (3): the weekly review's rows run flush with their card, so they draw no surface or corner of their own", async (t) => {
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  await data.workspaceStore.update(() => ["2026-09-08", "2026-09-10", "2026-09-11"].map((day, i) => ({
    ...newCase(`page-${i}`, row(`G-7K3Q0${i + 1}`, day, i ? {} : { attending: "" }), "name", "synthetic", new Date("2026-09-08T18:00:00Z")),
    ...(i ? {} : { loggedAt: "2026-09-08T19:00:00.000Z" }),
  })));
  const s = screen("app/weekly-review.tsx", data, { "features/QuickLog": { localDate: () => "2026-09-09" } });
  const tree = s.draw();
  assert.deepEqual(tree.filter((n) => n.type === "RowGroup"), []);
  const lists = tree.filter((n) => n.type === "PanelRows");
  assert.deepEqual(lists.map((l) => [l.props.inset, [l.props.children].flat(Infinity).filter(Boolean).length]), [[16, 1], [16, 2]], "a case to finish, two planned");
  s.close();
  const src = code("app/weekly-review.tsx");
  assert.match(src, /<View style=\{\{ marginHorizontal: -16 \}\}>\s*<PanelRows inset=\{16\}>\{children\}<\/PanelRows>/);
  assert.match(src, /<View style=\{\[kit\.card, \{ backgroundColor: t\.surface, borderWidth: 0, overflow: "hidden" \}\]\}>/);
  assert.equal(src.match(/<InCard>/g)?.length, 2, "To finish, Next seven days");
  // So a held one's ground is square and as wide as the list.
  const p = phone();
  const held = await hold(p, () => p.draw("components/ui/clinical", "PanelRows", { inset: 16 }, p.h(p.load("components/ui/Row").Row, { title: "Lap chole", onPress() {} })), button);
  assert.deepEqual([held.ground!.borderRadius, held.ground!.left + 0, held.ground!.right + 0, held.words], [0, 0, 0, 1]);
  assert.ok(held.tree.every((n) => !look(n).borderRadius), "nothing round it has a corner");
  p.close();
});

test("S-888 (13): a badge on the page takes the surface in light and its tone's fill in dark, the clearer of the two there", () => {
  assert.match(code("components/ui/clinical.tsx"), /backgroundColor: ground === "page" && !t\.dark \? t\.surface : c\.fill,/);
});

const settle = async () => {
  for (let i = 0; i < 20; i++) await new Promise((r) => setImmediate(r));
};
const notices = (tree: ReturnType<ReturnType<typeof screen>["draw"]>) => tree.filter((n) => n.type === "Notice").map((n) => `${n.props.error ? "error" : "note"}: ${textIn(n)}`);

test("S-888 (11): an end-of-shift reminder the phone could not save is an error, as its Sunday twin is", async (t) => {
  const { data, raw } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  const s = screen("features/FilingReminder.tsx", data, {
    "features/case/undoDelete": undoDelete,
    "expo-notifications": { setNotificationHandler: () => {}, SchedulableTriggerInputTypes: {}, requestPermissionsAsync: async () => ({ granted: true }), getPermissionsAsync: async () => ({ granted: true }) },
  });
  raw.refuse = () => true;
  s.draw("ShiftReminderSettings").find((n) => n.props.label === "Remind me to log the day's cases")!.props.onChange("on");
  await settle();
  assert.deepEqual(notices(s.draw("ShiftReminderSettings")), [`error: ${NOT_SAVED}`]);
});

test("S-888 (10): an answer to Send a new code that comes after sign-in, or after another address was chosen, is ignored", async (t) => {
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  for (const then of ["signed in", "another address", "nothing"])
    for (const refused of [false, true]) {
      const why = `${then}, ${refused ? "refused" : "sent"}`;
      let answer: (r: object) => void = () => {};
      let asked = 0;
      let email: string | null = null;
      const auth = {
        signInWithOtp: () => (asked++ ? new Promise((r) => (answer = r)) : Promise.resolve({ error: null })),
        verifyOtp: async () => ({ data: { user: { id: "synthetic" } }, error: null }),
      };
      const s = screen("app/account.tsx", data, {
        "services/supabase": { supabase: () => ({ auth, from: () => ({ upsert: async () => ({ error: null }) }) }), keychain: () => null },
        "features/useAccount": { useAccount: () => ({ email, loaded: true }) },
      });
      const button = (title: RegExp) => s.draw().find((n) => title.test(n.props.title ?? ""))!;
      s.draw().find((n) => n.props.label === "Email address")!.props.onChange("resident@example.com");
      await press(s.draw(), "Email me a code");
      button(/^Send a new code/).props.onPress();
      if (then === "signed in") {
        s.draw().find((n) => n.props.label === "Code from the email")!.props.onChange("123456");
        await press(s.draw(), "Sign in");
        email = "resident@example.com";
      } else if (then === "another address") button(/^Use a different address/).props.onPress();
      const before = notices(s.draw());
      answer(refused ? { error: { message: "synthetic", status: 500 } } : { error: null });
      await settle();
      const after = s.draw();
      if (then === "nothing") assert.equal(notices(after).length, refused ? 1 : 0, `${why}: in time, it is shown`);
      else assert.deepEqual(notices(after), before, why);
      assert.equal(after.some((n) => n.props.label === "Email address"), then === "another address", `${why}: the step in hand`);
    }
});

test("T-C3.2: a backup is felt once, after the share sheet, and never for a sheet that was closed", () => {
  const callers = ours.filter((f) => /\bbackedUp\(at\)/.test(code(f)));
  assert.deepEqual(callers.sort(), ["features/ExportCases.tsx", "features/LogNotices.tsx", "services/backup.ts"]);
  for (const f of callers) assert.match(code(f), /=== false\) return(?: null)?;\s*await backedUp\(at\);/, f);
  assert.equal(code("services/backup.ts").split('feel("backupMade")').length - 1, 1);
});

test("T-C3.2: a page whose shape was drawn first fades in over it, once, and only the one page with no clinical number", () => {
  assert.deepEqual(ours.filter((f) => /\buseShapeDrawn\(/.test(code(f))).sort(), ["app/account.tsx", "components/ui/useLoadingHold.ts"]);
  assert.match(code("components/ui/index.tsx"), /\{arrived \? <Appear gap=\{s\.screen\.gap\}>\{children\}<\/Appear> : children\}/);
  assert.equal(code("app/account.tsx").split("arrived={drawn}").length - 1, 2, "signed in or not");
  assert.deepEqual(ours.filter((f) => f !== "components/ui/index.tsx" && /<Screen\b[^>]*\barrived\b/.test(code(f))), ["app/account.tsx"]);
});
