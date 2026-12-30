/**
 * C3.4 (T-C3.4, craft program §3.4): Slide and Advance. In a browser, frame by frame and looking for words over words:
 * scripts/motion-check.js. Here, under both engines:
 * - the thumb of a segmented control takes its new width at once and travels, inside its track; when it has arrived the control is as it was drawn
 *   before there was a thumb that moves; where it stacks, wraps or is not measured, or nothing may move, the segment is filled at once;
 * - the next question waits until the answered one is gone; the answered one answers nothing more and is not read out, and until
 *   it is gone the next one cannot be answered either; the second tap of a bounce is refused from the moment a card starts to leave;
 * - with a screen reader nothing is seen on the way, and it is moved to the question that took the place of the answered one;
 * - the new body under the Log tab's control is under a veil that goes, and is never wrapped;
 * - the name of a checklist section holds what is drawn of it.
 * Synthetic data only.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { metrics, motionSprings, palettes } from "../constants/theme";
import type { AcgmeCase } from "../content/acgme/caseModel";
import { confirmAsks, newCase, type GasCase } from "../content/caseWorkspace";
import { spot } from "../utils/tapGuard";
import { sectionLabel, sectionLabelDrawn } from "../components/flow/model";
import { row } from "./helpers/cases";
import { Disk } from "./helpers/iosStorage";
import { animated, flat, phone, type Engine } from "./helpers/motionPhone";
import { nativeBinary, type Drawn } from "./helpers/nativeBinary";
import { appStores, DRAWN, screen } from "./helpers/screen";
import { fileText } from "./helpers/source";
import { until } from "./helpers/underReact";

const real = createRequire(__filename);
const { exitMs, settleMs, swapMs } = metrics.motion;
const ENGINES: Engine[] = ["legacy", "reanimated"];
const light = palettes.light;
const code = (f: string) => fileText(f).replace(/\{?\/\*[\s\S]*?\*\/\}?/g, "").replace(/^\s*\/\/.*$/gm, "");

// ------------------------------------------------------------------------------------------- Slide

const NAMES = ["Uno", "Dos y dos", "Tres"];
const WIDTHS = [60, 120, 80];
/** The places of the three from the inside of the track's padding, 4 between; and how wide the inside is. */
const PLACES = [0, 64, 188];
const INSIDE = 268;
type Phone = ReturnType<typeof phone>;
const isTab = (n: Drawn) => n.props.accessibilityRole === "tab" && /Pressable/.test(n.type) && !!n.props.onLayout;
/** Each segment once: the outermost of what draws it. */
const tabs = (tree: Drawn[]) => {
  const out: Drawn[] = [];
  for (const n of tree.filter(isTab)) if (!out.some((o) => o.props.onLayout === n.props.onLayout)) out.push(n);
  return out;
};
const thumbs = (tree: Drawn[]) => tree.filter((n) => /^(Animated|Reanimated)/.test(n.type) && flat(n.props.style).position === "absolute");
const fills = (tree: Drawn[]) => tabs(tree).map((n) => (flat(n.props.style).backgroundColor === light.thumb ? "filled" : "clear"));
/** What is drawn, without the functions, which are new at every draw. */
const picture = (tree: Drawn[]) => JSON.stringify(tree.map((n) => [n.type, { ...n.props, children: undefined }]));

const control = (p: Phone, value: string, wrap: (el: unknown) => unknown = (el) => el) =>
  p.show(wrap(p.h(p.load("components/ui/Segmented").Segmented, { label: "Show", options: NAMES, value, onChange() {} })));
/** The control laid out in one row, or with its last segment on a second line. */
async function laidOut(p: Phone, value: string, { wrapped = false, wrap }: { wrapped?: boolean; wrap?: (el: unknown) => unknown } = {}) {
  tabs(await control(p, value, wrap)).forEach((n, i) => n.props.onLayout({ nativeEvent: { layout: { x: 4 + PLACES[i], y: wrapped && i === 2 ? 52 : 4, width: WIDTHS[i], height: 44 } } }));
  return control(p, value, wrap);
}

for (const which of ENGINES)
  test(`C3.4 Slide, ${which}: the thumb takes the new width at once and travels; when it is there the control is drawn as one that never moved`, async () => {
    const p = phone(which, false, { held: true });
    const first = await laidOut(p, NAMES[0]);
    assert.deepEqual([fills(first), thumbs(first).length, p.moves.length], [["filled", "clear", "clear"], 0, 0], "at rest, no thumb of its own");
    const way = await control(p, NAMES[1]);
    const [thumb, ...others] = thumbs(way);
    assert.equal(others.length, 0);
    assert.deepEqual(p.moves, [{ how: "spring", spring: motionSprings.move.stiffness, from: PLACES[0], to: PLACES[1] }]);
    const look = flat(thumb.props.style);
    assert.equal(look.width, WIDTHS[1], "the new one's width");
    assert.equal(look.backgroundColor, light.thumb);
    assert.equal(look.transform[0].translateX, PLACES[0], "it is still where it set out");
    const track = way[way.indexOf(thumb) - 1], cut = flat(track.props.style);
    assert.deepEqual([cut.position, cut.overflow, cut.left, cut.right, cut.top, cut.bottom, cut.borderRadius, track.props.pointerEvents], ["absolute", "hidden", 4, 4, 4, 4, metrics.radius.pill, "none"], "in the inside of the track, and cut there");
    assert.deepEqual(fills(way), ["clear", "clear", "clear"], "the thumb stands in for the fill");
    assert.deepEqual([thumb.props.pointerEvents, thumb.props.accessibilityElementsHidden, thumb.props["aria-hidden"]], ["none", true, true]);
    assert.deepEqual(tabs(way).map((n) => n.props["aria-selected"]), [false, true, false], "selected from the first frame");
    p.land();
    const there = await control(p, NAMES[1]);
    assert.deepEqual([fills(there), thumbs(there).length], [["clear", "filled", "clear"], 0]);
    const other = phone(which, false, { held: true });
    assert.equal(picture(there), picture(await laidOut(other, NAMES[1])), "as one that opened on it");
    p.close();
    other.close();
  });

for (const which of ENGINES)
  test(`C3.4 Slide, ${which}: a second choice on the way takes the one thumb on; the control is at rest only at the last`, async () => {
    const p = phone(which, false, { held: true });
    await laidOut(p, NAMES[0]);
    await control(p, NAMES[1]);
    const on = await control(p, NAMES[2]);
    assert.equal(thumbs(on).length, 1);
    assert.equal(flat(thumbs(on)[0].props.style).width, WIDTHS[2]);
    assert.deepEqual(p.moves.map((m) => m.to), [PLACES[1], PLACES[2]]);
    assert.deepEqual(fills(on), ["clear", "clear", "clear"]);
    p.land();
    assert.deepEqual(fills(await control(p, NAMES[2])), ["clear", "clear", "filled"]);
    // From there it sets out again, and back to the first.
    await control(p, NAMES[0]);
    assert.deepEqual(p.moves.slice(2).map((m) => [m.from, m.to]), [[PLACES[2], PLACES[0]]]);
    p.close();
  });

for (const which of ENGINES)
  test(`C3.4 Slide, ${which}: out of a narrow last segment into a wider one the thumb sets out with its right end on the old one's, never outside the track`, async () => {
    const p = phone(which, false, { held: true });
    await laidOut(p, NAMES[2]);
    const [thumb] = thumbs(await control(p, NAMES[1]));
    const look = flat(thumb.props.style);
    assert.equal(look.width, WIDTHS[1]);
    assert.equal(look.transform[0].translateX + look.width, INSIDE);
    assert.deepEqual(p.moves.map((m) => [m.from, m.to]), [[INSIDE - WIDTHS[1], PLACES[1]]]);
    p.close();
  });

test("C3.4 Slide: with Reduce Motion, no engine, a static scope, stacked, wrapped, or not yet measured, the segment is filled at once and nothing moves", async () => {
  const cases: [string, () => Phone, Parameters<typeof laidOut>[2] | null][] = [
    ...ENGINES.flatMap((w): [string, () => Phone, Parameters<typeof laidOut>[2] | null][] => [
      [`${w}, Reduce Motion`, () => phone(w, true, { held: true }), {}],
      [`${w}, stacked`, () => phone(w, false, { held: true, fontScale: 1.35 }), {}],
      [`${w}, wrapped`, () => phone(w, false, { held: true }), { wrapped: true }],
      [`${w}, not measured`, () => phone(w, false, { held: true }), null],
    ]),
    ["no engine", () => phone("none", false), {}],
  ];
  const check = async (name: string, p: Phone, how: Parameters<typeof laidOut>[2] | null) => {
    if (how) await laidOut(p, NAMES[0], how);
    else await control(p, NAMES[0]);
    const tree = await control(p, NAMES[1], how?.wrap);
    assert.deepEqual([fills(tree), thumbs(tree).length, p.moves.length], [["clear", "filled", "clear"], 0, 0], name);
    p.close();
  };
  for (const [name, make, how] of cases) await check(name, make(), how);
  for (const which of ENGINES) {
    const p = phone(which, false, { held: true });
    await check(`${which}, StaticScope`, p, { wrap: (el) => p.h(p.StaticScope, null, el) });
  }
});

test("C3.4 Slide: a control that stacks while the thumb travels is at rest at once, and stays so when it is one row again", async () => {
  for (const which of ENGINES) {
    const p = phone(which, false, { held: true });
    const native = p.importPackage("react-native") as { useWindowDimensions: () => object };
    const text = (fontScale: number) => void (native.useWindowDimensions = () => ({ width: 375, height: 667, fontScale }));
    await laidOut(p, NAMES[0]);
    assert.equal(thumbs(await control(p, NAMES[1])).length, 1);
    for (const size of [1.35, 1]) {
      text(size);
      const tree = await control(p, NAMES[1]);
      assert.deepEqual([fills(tree), thumbs(tree).length], [["clear", "filled", "clear"], 0], `${which}, text ${size}`);
    }
    p.close();
  }
});

// ------------------------------------------------------------------------------------------- Advance: the two cards

const QUESTIONS = {
  asa: { field: "asa", question: "ASA class?", options: ["1", "2"], allowed: ["1", "2"] },
  attending: { field: "attending", question: "Attending?", options: ["Attending A"], allowOther: true },
};
type Q = keyof typeof QUESTIONS;
/** The sheet's question as LogFlow hands it over, writing down what it is told. */
const asking = (p: Phone, told: string[], more: object = {}) => {
  const { QuestionCard } = p.load("components/flow/QuestionCard");
  return (id: Q) =>
    p.draw("MotionAdvance", { id, gap: 12, testID: "live", ...more }, p.h(QuestionCard, { key: id, q: QUESTIONS[id], onAnswer: (v: string[]) => told.push(`${id}: ${v}`), onSkip: () => told.push(`${id}: skipped`) }));
};
const pressable = (n: Drawn) => typeof n.props.onPress === "function";
/** Everything in the tree from the leaving copy on: it is drawn after the live one. */
const leavingOf = (tree: Drawn[]) => {
  const i = tree.findIndex((n) => /^(Animated|Reanimated)/.test(n.type) && n.props.accessibilityElementsHidden === true);
  return i < 0 ? [] : tree.slice(i);
};

for (const which of ENGINES)
  test(`C3.4 Advance, ${which}: the answered question is out of the way before the next one shows, within 240 ms in all`, async () => {
    const p = phone(which, false, { held: true });
    const draw = asking(p, []);
    await draw("asa");
    assert.equal(p.moves.length, 0, "the first one is simply there");
    const way = await draw("attending");
    const [arrives, leaves] = p.moves;
    assert.equal(p.moves.length, 2);
    assert.deepEqual([arrives.from, arrives.to, arrives.delay, arrives.ms], [0, 1, exitMs, exitMs]);
    assert.deepEqual([leaves.from, leaves.to, leaves.delay ?? 0, leaves.ms], [1, 0, 0, exitMs]);
    assert.ok(arrives.delay! >= (leaves.delay ?? 0) + leaves.ms!, "never both seen");
    assert.ok(arrives.delay! + arrives.ms! <= 240);
    const live = way.find((n) => n.props.testID === "live")!;
    assert.deepEqual([flat(live.props.style).opacity, flat(live.props.style).position, flat(live.props.style).gap], [0, undefined, 12], "in its place, not seen yet");
    const [old] = leavingOf(way);
    assert.deepEqual([flat(old.props.style).opacity, flat(old.props.style).position, old.props.pointerEvents, old.props.importantForAccessibility, old.props["aria-hidden"]], [1, "absolute", "box-only", "no-hide-descendants", true]);
    p.land();
    const there = await draw("attending");
    assert.equal(leavingOf(there).length, 0, "it is gone");
    assert.equal(there.filter((n) => n.props.accessibilityRole === "header").length, 1);
    p.close();
  });

for (const which of ENGINES)
  test(`C3.4 Advance, ${which}: the leaving card saves nothing: not a press, not what is typed as its field loses the focus, not Return`, async () => {
    const p = phone(which, false, { held: true, whole: true });
    const told: string[] = [];
    const draw = asking(p, told);
    let tree = await draw("attending");
    tree.find((n) => pressable(n) && n.props.accessibilityLabel === "Attending? Other")!.props.onPress({ nativeEvent: {} });
    tree = await draw("attending");
    const field = (t: Drawn[]) => t.find((n) => n.props.onChangeText || (n.props.onChange && n.props.onBlur))!;
    (field(tree).props.onChangeText ?? field(tree).props.onChange)("Attending Q");
    tree = await draw("attending");
    // While it is the question, all of these answer.
    field(tree).props.onBlur({ nativeEvent: {} });
    assert.deepEqual(told.splice(0), ["attending: Attending Q"]);
    const way = await draw("asa");
    const old = leavingOf(way);
    assert.ok(field(old), "the field leaves with what was typed in it");
    assert.match(JSON.stringify(field(old).props.value ?? ""), /Attending Q/);
    for (const n of old) for (const act of ["onBlur", "onSubmitEditing", "onSubmit", "onPress", "onPressIn", "onLongPress"]) n.props[act]?.({ nativeEvent: { text: "Attending Q" } });
    assert.deepEqual(told, [], "nothing of it answers");
    // Nor does the next one take a touch, on it or past the end of the old one, while it cannot be seen.
    const next = way.slice(0, way.length - old.length);
    const live = (t: Drawn[]) => t.find((n) => n.props.testID === "live")!;
    assert.deepEqual([live(next).props.pointerEvents, flat(live(next).props.style).opacity], ["box-only", 0]);
    const two = (t: Drawn[]) => t.filter((n) => n.props.accessibilityLabel === "ASA class? 2");
    // Once the old one is gone it answers.
    p.land();
    const there = await draw("asa");
    assert.equal(live(there).props.pointerEvents, undefined);
    two(there).find(pressable)!.props.onPress({ nativeEvent: {} });
    assert.deepEqual(told, ["asa: 2"]);
    p.close();
  });

/** A button that takes its own card away (a row of the entry), and the card that comes; `spot` as the root view asks it. */
const leaver = (p: Phone, more: object = {}) => {
  const { PressableScale } = p.load("components/ui/PressableScale");
  const draw = (id: string) => p.draw("MotionAdvance", { id, ...more }, p.h(PressableScale, { key: id, accessibilityLabel: id }));
  const touch = (x: number, y: number, tree: Drawn[], name: string) => {
    if (!spot.down(x, y)) tree.find((n) => n.props.accessibilityLabel === name && n.props.onPressIn)!.props.onPressIn({ nativeEvent: { changedTouches: [] } });
  };
  return { draw, touch };
};
for (const which of ENGINES)
  test(`C3.4 Advance, ${which}: the second tap of a bounce is refused from the moment the card starts to leave, not only once it is gone (S-409)`, async () => {
    const p = phone(which, false, { held: true, whole: true });
    const { draw, touch } = leaver(p);
    touch(180, 400, await draw("Change ASA"), "Change ASA");
    const way = await draw("ASA class?");
    assert.ok(leavingOf(way).length, "it is still leaving");
    assert.equal(spot.down(182, 398), true, "while it leaves");
    p.land();
    await draw("ASA class?");
    assert.equal(spot.down(182, 398), true, "and once it is gone: the refused tap did not take the first one's place");
    assert.equal(spot.down(180, 500), false, "a tap anywhere else counts");
    p.close();
    // A card that leaves by itself, or long after it was pressed, refuses nothing.
    const q = phone(which, false, { held: true, whole: true });
    const other = leaver(q);
    await other.draw("Change ASA");
    assert.equal(spot.down(180, 400), false);
    await other.draw("ASA class?");
    assert.equal(spot.down(180, 400), false);
    q.close();
  });

for (const which of ENGINES)
  test(`C3.4 Advance, ${which}: a card that was leaving as VoiceOver came on does not come back when it goes off, and the question can be answered`, async () => {
    const p = phone(which, false, { held: true, whole: true });
    const told: string[] = [];
    await asking(p, told)("attending");
    assert.ok(leavingOf(await asking(p, told)("asa")).length);
    await asking(p, told, { instant: true })("asa");
    await asking(p, told)("asa");
    const tree = await asking(p, told)("asa");
    assert.equal(leavingOf(tree).length, 0);
    tree.find((n) => pressable(n) && n.props.accessibilityLabel === "ASA class? 2")!.props.onPress({ nativeEvent: {} });
    assert.deepEqual(told, ["asa: 2"]);
    p.close();
  });

test("C3.4 Advance: with Reduce Motion, no engine or a screen reader there is one card at once, and nothing plays when it is turned off", async () => {
  for (const which of ["none", ...ENGINES] as Engine[])
    for (const [reduced, instant] of [[true, false], [false, true], [which === "none", false]] as const) {
      if (which !== "none" && !reduced && !instant) continue;
      const p = phone(which, reduced, { held: true });
      const draw = asking(p, [], { instant });
      await draw("asa");
      const tree = await draw("attending");
      assert.deepEqual([p.moves.length, leavingOf(tree).length, tree.filter((n) => n.props.accessibilityRole === "header").length], [0, 0, 1], `${which} ${reduced} ${instant}`);
      const live = tree.find((n) => n.props.testID === "live");
      if (which !== "none") assert.equal(flat(live!.props.style).opacity, 1);
      p.close();
    }
});

for (const which of ENGINES)
  test(`C3.4 Advance to a smaller size, ${which}: the old look is gone at once and the new one rises in 160 ms`, async () => {
    const p = phone(which, false, { held: true });
    const draw = asking(p, [], { leaves: false });
    await draw("asa");
    const way = await draw("attending");
    assert.deepEqual(p.moves.map((m) => [m.from, m.to, m.delay ?? 0, m.ms]), [[0, 1, 0, settleMs]]);
    assert.equal(way.filter((n) => n.props.accessibilityRole === "header").length, 1);
    p.close();
  });

// ------------------------------------------------------------------------------------------- the log sheet

const TODAY = "2026-12-29";
const NOW = new Date(2026, 11, 29, 12);
/** React Native as `screen` gives it, with the event VoiceOver is moved by. */
const native = (os: string, read: string[], reader: boolean) =>
  new Proxy(
    {
      AccessibilityInfo: {
        announceForAccessibility() {},
        isScreenReaderEnabled: async () => reader,
        addEventListener: () => ({ remove() {} }),
        sendAccessibilityEvent: (node: { name: string }, what: string) => void read.push(`${what}: ${node.name}`),
      },
      Platform: { OS: os, select: (o: Record<string, unknown>) => o[os] ?? o.default },
      StyleSheet: { create: (x: unknown) => x, hairlineWidth: 1 },
      useWindowDimensions: () => ({ width: 375, height: 667, fontScale: 1 }),
    } as Record<string, unknown>,
    { get: (o, k) => (k in o ? o[k as string] : k === "__esModule" ? true : k), has: () => true },
  );
/** S-896: when it is sent, and that it finds a view, is features/moveReader.ts's own (tests/move-reader-s896.test.ts). */
const mover = (os: string, read: string[]) => ({
  moveReader(place: () => { name: string } | undefined) {
    const at = place();
    if (at && os !== "web") read.push(`focus: ${at.name}`);
  },
});
/** The log sheet of one synthetic case under React's own rules for refs and effects. */
async function sheet(t: TestContext, draft: Partial<AcgmeCase>, owed: Parameters<typeof confirmAsks>[0] = [], { os = "ios", reader = false } = {}) {
  const { data, raw } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  const first = { ...newCase("c1", row("G-7K3Q1", TODAY, draft), "name", "synthetic", NOW), asks: confirmAsks(owed) };
  await data.workspaceStore.update(() => [first]);
  const read: string[] = [];
  const flow = screen(
    "features/LogFlow.tsx", data,
    { "react-native": native(os, read, reader), "features/moveReader": mover(os, read), "features/QuickLog": { localDate: () => TODAY }, "services/useServiceDay": { useLocalDay: () => TODAY }, "expo-router": { useRouter: () => ({ push() {} }) } },
    (tree) => {
      for (const n of tree) if (typeof n.props.heading === "function") n.props.heading({ name: n.props.q?.question ?? "the entry" });
    },
  );
  const now = () => data.workspaceStore.snapshot().data[0] as GasCase;
  const draw = () => flow.draw("LogFlow", { c: now(), acgme: true, onClose() {} });
  const cards = () => draw().filter((n) => n.type === "QuestionCard");
  const asked = () => cards().map((n) => n.props.q.field as string);
  const advance = () => draw().find((n) => n.type === "MotionAdvance")!.props;
  /** Answers a card, and waits until the case says so. */
  const answer = async (field: string, values: string[]) => {
    const was = now();
    cards().find((n) => n.props.q.field === field)!.props.onAnswer(values);
    await until(() => now() !== was);
    draw();
  };
  return { raw, read, now, draw, cards, asked, advance, answer };
}

test("C3.4: VoiceOver is moved to the question that takes the answered one's place, then to the entry, and not as the sheet opens", async (t) => {
  const p = await sheet(t, { attending: "" }, ["asa"]);
  const [one, two] = p.asked();
  assert.ok(one && !two, "one at a time");
  assert.deepEqual(p.read, [], "not as it opens");
  const before = p.advance().id;
  const said = p.cards()[0].props.q.question;
  p.cards()[0].props.onSkip();
  const next = p.cards()[0].props.q.question;
  assert.notEqual(next, said);
  assert.deepEqual(p.read, [`focus: ${next}`]);
  assert.notEqual(p.advance().id, before);
  assert.match(p.advance().id, /^c1-/, "typed text is held by its case and its field");
  p.cards()[0].props.onSkip();
  p.draw();
  assert.equal(p.asked().length, 0);
  assert.deepEqual(p.read.slice(1), ["focus: the entry"]);
});

test("C3.4: a question opened from the entry and left again, or answered: VoiceOver goes there and back", async (t) => {
  const p = await sheet(t, {});
  assert.equal(p.asked().length, 0);
  p.draw().find((n) => n.type === "LogConfirmCard")!.props.onEdit("asa");
  const [card] = p.cards();
  assert.deepEqual(p.read, [`focus: ${card.props.q.question}`]);
  assert.equal(p.advance().id, "c1-change-asa");
  p.draw().find((n) => n.props.title === "Keep it as it is")!.props.onPress();
  p.draw();
  assert.deepEqual(p.read.splice(0).slice(1), ["focus: the entry"]);
  p.draw().find((n) => n.type === "LogConfirmCard")!.props.onEdit("asa");
  await p.answer("asa", ["3"]);
  assert.deepEqual(p.read.slice(1), ["focus: the entry"]);
  assert.equal((p.now().draft as { asa: unknown }).asa, 3);
});

test("C3.4: an answer that was not saved leaves its question where it is, and VoiceOver on it", async (t) => {
  const p = await sheet(t, {}, ["asa"]);
  const { id } = p.advance();
  p.raw.refuse = () => true;
  p.cards()[0].props.onAnswer(["3"]);
  await until(() => p.draw().some((n) => n.type === "Notice" && n.props.error));
  assert.ok(p.draw().some((n) => n.type === "Notice" && n.props.error), "it says so");
  assert.deepEqual([p.asked(), p.advance().id, p.read], [["asa"], id, []]);
});

test("C3.4: four questions or more stay one form: an answered one goes at once, the others keep what they hold, and VoiceOver is at its place", async (t) => {
  const p = await sheet(t, { attending: "", site: "", anesthesia: [] }, ["asa"]);
  const all = p.asked();
  assert.ok(all.length >= 4, all.join());
  const { id } = p.advance();
  const at = all.indexOf("asa");
  await p.answer("asa", ["2"]);
  const left = p.asked();
  assert.deepEqual(left, all.filter((f) => f !== "asa"));
  assert.equal(p.advance().id, id, "one form, so no card is mounted again and nothing typed is lost");
  const took = p.cards()[Math.min(at, left.length - 1)].props.q.question;
  assert.deepEqual(p.read, [`focus: ${took}`]);
  // The first of them too: the form is not named for what stands first in it.
  p.cards()[0].props.onSkip();
  p.draw();
  assert.deepEqual([p.asked(), p.advance().id], [left.slice(1), id]);
});

test("C3.4: on the web the browser's own focus is left alone; a screen reader makes the change at once", async (t) => {
  const web = await sheet(t, { attending: "" }, ["asa"], { os: "web" });
  web.cards()[0].props.onSkip();
  web.draw();
  assert.deepEqual(web.read, []);
  assert.equal(web.advance().instant, false);
});
test("C3.4: with VoiceOver on, the question changes at once", async (t) => {
  const p = await sheet(t, { attending: "" }, ["asa"], { reader: true });
  await until(() => p.advance().instant);
  assert.equal(p.advance().instant, true);
});

// ------------------------------------------------------------------------------------------- Wrap up

const context = { attendings: ["Attending B"], sites: ["Main OR"], today: TODAY };
const synthetic = (id: string, label: string, procedure: string, more: Partial<AcgmeCase> = {}) => ({ ...newCase(id, row(label, TODAY, { procedure, ...more }), "name", "synthetic", NOW), asks: confirmAsks(["asa"]) }) as GasCase;

test("C3.4: once a case folds, VoiceOver goes to the next question without an answer, below it and then from the top, else to its row", () => {
  const { wrapUpCards } = real("../features/log/wrapUpModel") as typeof import("../features/log/wrapUpModel");
  const { afterFold, questionSpot, rowSpot } = nativeBinary({ present: [] }).load("features/log/useReadNext") as typeof import("../features/log/useReadNext");
  const cards = wrapUpCards([synthetic("a", "G-22222", "Hernia repair"), synthetic("b", "G-22223", "Tonsillectomy", { attending: "" }), synthetic("c", "G-22224", "Cesarean")], context);
  const [b1, b2] = cards[1].questions.map((q) => q.field);
  assert.ok(b2, "two questions on the second");
  const given = (...of: [string, string][]) => {
    const out: Record<string, { field: never; values: string[] }[]> = {};
    for (const [id, field] of of) (out[id] ??= []).push({ field: field as never, values: ["x"] });
    return out;
  };
  assert.equal(afterFold(cards, given(["a", "asa"]), "a"), questionSpot("b", b1));
  assert.equal(afterFold(cards, given(["a", "asa"], ["b", b1]), "a"), questionSpot("b", b2), "past the one already answered");
  assert.equal(afterFold(cards, given(["c", "asa"]), "c"), questionSpot("a", "asa"), "from the top");
  assert.equal(afterFold(cards, given(["a", "asa"], ["b", b1], ["b", b2], ["c", "asa"]), "c"), rowSpot("c"));
});

test("C3.4: Wrap up folds a case to its row: one Advance for each case, and VoiceOver is moved only by an answer", async (t) => {
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  await data.workspaceStore.update(() => [synthetic("a", "G-22222", "Hernia repair"), { ...synthetic("b", "G-22223", "Tonsillectomy"), asks: confirmAsks(["asa", "ageBand"]) }]);
  const read: string[] = [];
  const own = Object.fromEntries(["logBatch", "wrapUpModel", "wrapUpValues", "wrapUpWrite"].map((f) => [`features/log/${f}`, real(`../features/log/${f}`)]));
  const wrap = screen(
    "features/log/WrapUp.tsx", data,
    {
      ...own, "react-native": native("ios", read, false), "features/moveReader": mover("ios", read), "features/log/IncludeValues": { withValues: (x: unknown) => x }, "features/log/WrapUpRow": DRAWN, "content/shell": { nativeSheetOn: () => false },
      "services/useServiceDay": { useLocalDay: () => TODAY },
      "expo-router": { useIsFocused: () => true, useRouter: () => ({ push() {} }), useLocalSearchParams: () => ({}), useNavigation: () => ({ setParams() {} }) },
    },
    (tree) => {
      for (const n of tree)
        if (n.type === "View" && typeof n.props.ref === "function") {
          const held = [n.props.children].flat()[0];
          n.props.ref({ name: held?.props.title ?? held?.props.children });
        }
    },
  );
  const draw = () => wrap.draw("WrapUp");
  const looks = () => draw().filter((n) => n.type === "MotionAdvance").map((n) => [n.key, n.props.id, n.props.leaves]);
  // C3.6c (T-C3.6), table procedure: was open from the first draw by the link's parameter; now by its row, as the link's effect does.
  draw().find((n) => n.type === "Row" && n.props.title === "Wrap up")!.props.onPress();
  assert.deepEqual(looks(), [["a", "open", false], ["b", "open", false]]);
  assert.deepEqual(read, [], "not as it opens");
  const chip = (name: RegExp) => draw().find((n) => name.test(n.props.label ?? ""))!.props.onPress();
  const b = draw().filter((n) => n.type === "Txt" && n.props.role === "label").map((n) => n.props.children)[1];
  chip(/^Hernia repair: .* 3$/);
  assert.deepEqual(looks(), [["a", "folded", false], ["b", "open", false]]);
  assert.deepEqual(read, [`focus: ${b}`]);
  chip(/^Tonsillectomy: .* 3$/);
  assert.deepEqual(looks()[1], ["b", "open", false]);
  assert.equal(read.length, 1, "it still owes one: nothing left the screen, so VoiceOver stays on the chip");
  chip(/^Tonsillectomy: .*age band.*12 to <65 years$/);
  draw();
  assert.match(read[1], /^focus: Tonsillectomy · 12 to <65 years · ASA 3/, "the last one: its own row");
  assert.equal(read.length, 2);
  // Opened again by its row: VoiceOver is on what was tapped, and is not moved.
  draw().find((n) => n.type === "Row" && /^Hernia repair/.test(n.props.title))!.props.onPress();
  assert.deepEqual(looks()[0], ["a", "open", false]);
  assert.equal(read.length, 2);
});

// ------------------------------------------------------------------------------------------- Swap, on the Log tab

for (const which of ENGINES)
  test(`C3.4 Swap, ${which}: a veil in the page's colour goes off the new body, from whole again at each change, and nothing stays`, async () => {
    const p = phone(which, false, { held: true });
    const draw = (id: string) => p.draw("MotionSwap", { id, ground: "red", testID: "veil", style: { top: 90 } });
    assert.equal((await draw("a")).length, 0);
    const [veil] = await draw("b");
    const look = flat(veil.props.style);
    assert.deepEqual([look.opacity, look.backgroundColor, look.top, look.position, veil.props.pointerEvents, veil.props.accessibilityElementsHidden], [1, "red", 90, "absolute", "none", true]);
    const again = await draw("a");
    assert.equal(again.length, 1);
    assert.deepEqual(p.moves.map((m) => [m.from, m.to, m.ms]), [[1, 0, swapMs], [1, 0, swapMs]]);
    p.land();
    assert.equal((await draw("a")).length, 0);
    p.close();
    const still = phone(which, true);
    await still.draw("MotionSwap", { id: "a", ground: "red" });
    assert.deepEqual([(await still.draw("MotionSwap", { id: "b", ground: "red" })).length, animated([]).length, still.moves.length], [0, 0, 0]);
    still.close();
  });

test("C3.4: the Log tab's body keeps its own places in a page iOS holds steady: the veil is last, over it, and wraps nothing (S-437)", () => {
  const src = code("app/(tabs)/log/index.tsx");
  assert.match(src, /<Screen [^>]*\bsteady\b/);
  assert.match(src, /<MotionSwap id=\{segment\} ground=\{t\.bg\} style=\{\{ top: bodyTop \}\} \/> : null\}\s*<\/Screen>/, "last in the page, and closed at once");
  assert.equal(src.match(/<Motion[A-Z]\w*/g)?.length, 1, "no other motion round the body");
  assert.match(src, /bodyTop !== null && !more && fontScale < ACCESSIBILITY_SCALE \?/);
});

test("C3.4: the case page's own control slides its thumb and cuts its body: a dose is never under a motion", () => {
  assert.doesNotMatch(code("features/case/CasePage.tsx"), /Motion(Swap|Advance|Rise|Assemble)\b/);
});

// ------------------------------------------------------------------------------------------- S-888 (25): the name of a section

test("S-888 (25): the web's name of a checklist section holds the words that are drawn, in their order; the iPhone keeps its own", async () => {
  /** The words of a text, as the rule reads them (axe, label-content-name-mismatch). */
  const read = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}/\s]/gu, " ").trim().split(/\s+/);
  for (const [os, wants] of [["web", ["Before the case, 0/3 done", "Before the case, 3/3 done", "Before the case, 2 to know"]], ["ios", [undefined, undefined, undefined]]] as const)
    for (const [i, count] of [{ done: 0, total: 3 }, { done: 3, total: 3 }, { done: 0, total: 0, know: 2 }].entries()) {
      const given = { "services/data": { usePreference: () => "standard", useStoreSelect: () => false }, "services/haptics": { feel() {} }, "components/ui/useReducedMotion": { useReducedMotion: () => true }, "components/flow/SwipeRow": { SwipeRow: "SwipeRow" } };
      const bin = nativeBinary({ present: [], os, given });
      const { ChecklistSection } = bin.load("components/flow/ChecklistSection");
      const { PaletteContext } = bin.load("components/ui/theme");
      const tree = await bin.render(bin.h(PaletteContext.Provider, { value: light }, bin.h(ChecklistSection, { title: "Before the case", open: false, onOpenChange() {}, ...count }, "")) as never);
      const head = tree.find((n) => /^Before the case, /.test(n.props.accessibilityLabel ?? ""))!;
      assert.equal(head.props["aria-label"], wants[i], `${os} ${i}`);
      assert.equal(head.props.accessibilityLabel, sectionLabel("Before the case", count.done, count.total, count.know));
      if (os === "ios") continue;
      // What a browser reads as one run: the title, then the count beside it.
      const drawn = tree.filter((n) => n.type === "#text").map((n) => n.props.value).join("");
      const words = read(drawn), name = read(wants[i]!);
      assert.ok(name.join(" ").includes(words.join(" ")), `${words.join(" ")} | ${name.join(" ")}`);
      bin.close();
    }
  assert.equal(sectionLabelDrawn("Drugs", 3, 7), "Drugs, 3/7 done");
  assert.equal(sectionLabel("Drugs", 3, 7), "Drugs, 3 of 7 done");
});
