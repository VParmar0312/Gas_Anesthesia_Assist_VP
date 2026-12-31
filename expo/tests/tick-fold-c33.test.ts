/**
 * C3.3 (T-C3.3, craft program §3.4): Tick, Fold and Complete on the case checklist. In a browser, frame by frame and
 * looking for words over words: scripts/motion-check.js. Here, under both engines:
 * - a row keeps to its line, so a delete, a move or an undo plays no tick and no line stands where another was swiped to;
 * - a box at rest holds nothing that moves; its first change starts from the state it had;
 * - a ticked line dims by colour alone; its dose is never handed to a motion;
 * - a finished section shows its check in the count's own room for one hold, by one timer;
 * - with Reduce Motion each is its end state on the first draw;
 * - no fold of an app page glides; a case just built stands whole, and a section that comes back is simply there.
 * Synthetic data only.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { createElement, useRef } from "react";
import { AX1, contrastRatio, metrics, motionSprings, palettes } from "../constants/theme";
import { newCase, type CaseItem, type GasCase } from "../content/caseWorkspace";
import { lineKeys } from "../features/caseMotion";
import { row } from "./helpers/cases";
import { Disk } from "./helpers/iosStorage";
import { animated, flat, phone, type Engine } from "./helpers/motionPhone";
import { wordsOf, type Drawn } from "./helpers/nativeBinary";
import { appStores } from "./helpers/screen";
import { fileText, ROOT } from "./helpers/source";
import { underReact, until } from "./helpers/underReact";

const { pressMs, settleMs, foldDelayMs, fillMs } = metrics.motion;
const ENGINES: Engine[] = ["legacy", "reanimated"];
const code = (f: string) => fileText(f).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const light = palettes.light;
const teal = light.tones.teal.ink;

// ------------------------------------------------------------------------------------------- S-889 (1), a row keeps to its line

const now = new Date(2026, 11, 29, 12);
const line = (text: string, more: Partial<CaseItem> = {}): CaseItem => ({ text, phase: "Room", section: "room", kind: "do", source: "mine", from: "mine", done: false, ...more });
const words = (items: CaseItem[]) => lineKeys(items);

test("S-889 (1): a line's name stays with it when a line above it goes, comes back or changes places; two alike have their own", () => {
  const [a, b, c] = [line("Alpha"), line("Bravo", { done: true }), line("Charlie")];
  const [ka, kb, kc] = words([a, b, c]);
  assert.equal(new Set([ka, kb, kc]).size, 3);
  assert.deepEqual(words([b, c]), [kb, kc], "after a delete");
  assert.deepEqual(words([b, a, c]), [kb, ka, kc], "after a move");
  assert.deepEqual(words([a, { ...b, done: false }, c]), [ka, kb, kc], "a tick is no new line");
  const twice = words([a, { ...a }, line("Alpha", { source: "setup-x" })]);
  assert.equal(new Set(twice).size, 3, "the same words, by order or by where they came from");
});

/** The checklist of a case under React itself, with rows that write down the line each of them draws and the ticks it sees. */
async function checklist(t: TestContext, items: CaseItem[], { reduced = false, stage = "prep" as "prep" | "room", kept = async () => {} } = {}) {
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  const first = { ...newCase("c1", row("G-7K3Q1", "2026-12-29"), "name", "synthetic", now), checklist: items };
  await data.workspaceStore.update(() => [first]);
  const real = createRequire(__filename);
  const { caseView } = real("../features/case/caseView") as typeof import("../features/case/caseView");
  /** `kept`: what the page waits for between the case's change and the word that it is saved. */
  const save = async (f: (x: GasCase) => GasCase) => {
    const done = await data.workspaceStore.update((v) => v.map(f));
    await kept();
    return done;
  };
  const ticks: string[] = [], swapped: string[] = [];
  const names = new Proxy({} as Record<string, unknown>, { get: (o, k) => (k in o ? o[k as string] : k === "__esModule" ? true : k), has: () => true });
  /** Named as the kit's, and drawn by React: a row that is given another line keeps what it was doing. */
  const Row = (props: { text: string; checked: boolean }) => {
    const was = useRef(props);
    if (was.current.text !== props.text) swapped.push(`${was.current.text} > ${props.text}`);
    if (was.current.checked !== props.checked) ticks.push(`${props.text} ${props.checked ? "ticked" : "unticked"}`);
    was.current = props;
    return null;
  };
  names.TodoItem = Object.assign(Row, { part: "TodoItem" });
  const motion = real("../features/caseMotion") as typeof import("../features/caseMotion");
  const p = await underReact(
    t, "features/CaseSections.tsx", data,
    (m) => function Page() {
      const c = data.useStore(data.workspaceStore).data[0];
      return createElement(m.CaseSections, { c, save, view: caseView(c, { depth: "full", stage, profile: { acgme: true } as never, sent: false }) });
    },
    {
      "components/flow": names,
      "components/ui/Row": { ACCESSIBILITY_SCALE: 1.35 },
      "components/ui/useReducedMotion": { useReducedMotion: () => reduced },
      "features/caseMotion": motion,
      "features/CaseTools": { useToolOpener: () => ({ open() {}, sheet: null }) },
    },
  );
  const lines = () => p.parts().filter((x) => x.type === "TodoItem").map((x) => `${x.props.text}${x.props.checked ? " x" : ""}`);
  const section = () => p.part("ChecklistSection", (x) => x.total > 0);
  const button = (name: string) => p.part("Button", (x) => (x.label ?? x.title) === name);
  const shows = async (want: string[]) => {
    await until(() => JSON.stringify(lines()) === JSON.stringify(want));
    assert.deepEqual(lines(), want);
  };
  return { ...p, save, ticks, swapped, lines, section, button, shows };
}

test("S-889 (1): a delete, its undo and a move beside a ticked line play no tick, and no row is given another row's line", async (t) => {
  const p = await checklist(t, [line("Alpha"), line("Bravo", { done: true }), line("Charlie"), line("Delta", { done: true }), line("Echo")]);
  await p.shows(["Alpha", "Bravo x", "Charlie", "Delta x", "Echo"]);
  // As a swipe to the left does.
  const swiped = p.parts().find((x) => x.type === "SwipeRow")!;
  await p.step("tap", () => swiped.props.left.onAction());
  await p.shows(["Bravo x", "Charlie", "Delta x", "Echo"]);
  await p.step("tap", () => p.button("Undo delete").onPress());
  await p.shows(["Alpha", "Bravo x", "Charlie", "Delta x", "Echo"]);
  await p.step("tap", () => p.parts().find((x) => x.type === "Button" && /^Edit list/.test(x.props.label ?? ""))!.props.onPress());
  await p.step("tap", () => p.button("Move up: Charlie").onPress());
  await p.shows(["Alpha", "Charlie", "Bravo x", "Delta x", "Echo"]);
  await p.step("tap", () => p.button("Move down: Alpha").onPress());
  await p.shows(["Charlie", "Alpha", "Bravo x", "Delta x", "Echo"]);
  assert.deepEqual([p.ticks, p.swapped], [[], []]);
  // It can tell: a tick is one.
  await p.step("tap", () => p.part("TodoItem", (x) => x.text === "Alpha").onToggle());
  await p.shows(["Charlie", "Alpha x", "Bravo x", "Delta x", "Echo"]);
  assert.deepEqual(p.ticks, ["Alpha ticked"]);
  await p.close();
});

test("S-889 (1): in the room, where a ticked line is left out, the lines after it and those of the next section keep their rows", async (t) => {
  const airway = (text: string, more: Partial<CaseItem> = {}) => line(text, { phase: "Airway", section: "airway", ...more });
  const p = await checklist(t, [line("Alpha", { done: true }), line("Bravo"), line("Charlie"), airway("Delta"), airway("Echo")], { stage: "room" });
  // The unfinished sections after the first are opened by hand.
  const open = async () => {
    for (const x of p.parts().filter((x) => x.type === "ChecklistSection" && !x.props.open)) await p.step("tap", () => x.props.onOpenChange(true));
  };
  await open();
  await p.shows(["Bravo", "Charlie", "Delta", "Echo"]);
  await p.step("tap", () => p.part("TodoItem", (x) => x.text === "Bravo").onToggle());
  await p.shows(["Charlie", "Delta", "Echo"]);
  // A tap at once after a line left is passed over, for another line is under the finger (tapLine).
  await new Promise((done) => setTimeout(done, 600));
  await p.step("tap", () => p.part("TodoItem", (x) => x.text === "Delta").onToggle());
  await p.shows(["Charlie", "Echo"]);
  assert.deepEqual(p.swapped, []);
  await p.close();
});

test("C3.3: Undo of a delete: the note goes in the draw that brings its line back, and an earlier one stays", async (t) => {
  let wait = Promise.resolve(), go = () => {};
  const p = await checklist(t, [line("Alpha"), line("Bravo"), line("Charlie"), line("Delta")], { kept: () => wait });
  const swipe = (text: string) => p.parts().filter((x) => x.type === "SwipeRow")[p.lines().indexOf(text)].props.left.onAction();
  const note = () => p.parts().filter((x) => x.type === "Notice").map((x) => /Alpha|Bravo/.exec(JSON.stringify(x.props.children))?.[0]);
  await p.step("tap", () => swipe("Alpha"));
  await p.shows(["Bravo", "Charlie", "Delta"]);
  await until(() => note().length === 1);
  await new Promise((done) => setTimeout(done, 600));
  await p.step("tap", () => swipe("Bravo"));
  await p.shows(["Charlie", "Delta"]);
  await until(() => note()[0] === "Bravo");
  // The case has its line again, and the page has not heard yet that this is saved.
  for (const [back, left] of [[["Bravo", "Charlie", "Delta"], ["Alpha"]], [["Alpha", "Bravo", "Charlie", "Delta"], []]] as const) {
    wait = new Promise((done) => (go = done));
    await p.step("tap", () => p.button("Undo delete").onPress());
    await p.shows([...back]);
    assert.deepEqual(note(), left, "the line is back, so its own note is not drawn");
    go();
    await p.step("later", () => {});
    assert.deepEqual([p.lines(), note()], [back, left]);
  }
  await p.close();
});

// ------------------------------------------------------------------------------------------- Complete

test("C3.3: the last tick of a section holds its check for foldDelayMs, by the one timer; an untick meanwhile gives the count back", async (t) => {
  const p = await checklist(t, [line("Alpha", { done: true }), line("Bravo")]);
  assert.equal(p.section().finishing, false);
  await p.step("tap", () => p.part("TodoItem", (x) => x.text === "Bravo").onToggle());
  await until(() => p.section().finishing);
  const at = performance.now();
  assert.deepEqual([p.section().finishing, p.section().open, p.section().done], [true, true, 2]);
  await until(() => !p.section().finishing);
  const held = performance.now() - at;
  assert.ok(held > foldDelayMs / 2, `held ${Math.round(held)} ms`);
  assert.deepEqual([p.section().finishing, p.section().open], [false, false], "then it folds, and the count is back");
  await p.close();
  // The section takes no time of its own: the hold is CaseSections'.
  assert.doesNotMatch(code("components/flow/ChecklistSection.tsx"), /onHeld|setTimeout|foldDelayMs/);
  assert.equal(code("features/CaseSections.tsx").match(/setTimeout\(/g)?.length, 1);
});

test("C3.3: with Reduce Motion a finished section is never held, so no check takes the count's place", async (t) => {
  const p = await checklist(t, [line("Alpha", { done: true }), line("Bravo")], { reduced: true });
  const seen: boolean[] = [];
  await p.step("tap", () => p.part("TodoItem", (x) => x.text === "Bravo").onToggle());
  await until(() => (seen.push(p.section().finishing), p.section().done === 2));
  seen.push(p.section().finishing);
  assert.deepEqual([...new Set(seen)], [false]);
  assert.equal(p.section().open, false);
  await p.close();
});

const at = (which: Engine, reduced = false, fontScale = 1) => {
  const p = phone(which, reduced, { fontScale, symbols: true });
  const flow = (file: string) => p.load(`components/flow/${file}`)[file];
  return {
    ...p,
    section: (props: object, ...children: unknown[]) => p.show(p.h(flow("ChecklistSection"), { title: "Room", done: 3, total: 3, defaultOpen: true, ...props }, ...children)),
    todo: (props: object) => p.show(p.h(flow("TodoItem"), { text: "Suction on", from: "library", onToggle() {}, ...props })),
  };
};
const symbols = (tree: Drawn[], name: string) => tree.filter((n) => n.type === "SymbolView" && JSON.stringify(n.props).includes(name));

test("C3.3: the check pops in the count's own room, and only while the section is held; from AX1 the count stays", async () => {
  for (const which of ENGINES)
    for (const reduced of [false, true]) {
      const p = at(which, reduced);
      await p.section({ done: 2 });
      p.moves.length = 0;
      const held = await p.section({ done: 3, finishing: true });
      const tree = await p.section({ done: 3, finishing: true });
      const pops = p.moves.filter((m) => m.spring === motionSprings.pop.stiffness);
      assert.equal(pops.length, reduced ? 0 : 1, `${which}: one pop`);
      if (!reduced) assert.deepEqual([pops[0].from, pops[0].to], [0, 1]);
      assert.equal(symbols(held, '"checkmark"').length, 1, `${which}: the check is there on the first draw`);
      // The count is still laid out, unseen: nothing beside it moves. A reader of the screen hears the header's name alone.
      const i = tree.findIndex((n) => n.props["aria-hidden"] === true && tree.indexOf(n) > 0 && /^(Animated|Reanimated)/.test(n.type) && n.props.importantForAccessibility);
      assert.ok(i > 0, "hidden from VoiceOver");
      const unseen = tree.findIndex((n) => flat(n.props.style).opacity === 0);
      assert.ok(unseen > i && wordsOf(tree.slice(unseen, unseen + 4)).startsWith("3/3"), "the count's room");
      assert.ok(tree.some((n) => n.props.accessibilityLabel === "Room, all 3 done"));
      // Unticked while held: the count at once. Held no more: the count.
      for (const props of [{ done: 2, finishing: true }, { done: 3, finishing: false }]) {
        await p.section(props);
        const back = await p.section(props);
        assert.equal(symbols(back, '"checkmark"').length, 0, JSON.stringify(props));
        assert.equal(back.some((n) => flat(n.props.style).opacity === 0), false);
      }
      p.close();
    }
  // From 1.35 the count is under the title, in a column that stretches what it holds: the part that pops is as wide as the count
  // and no wider, or it would slide in from the column's middle. Beside the title it stands on the title's middle line.
  for (const which of ENGINES)
    for (const [fontScale, own] of [[1, undefined], [1.235, undefined], [1.353, "flex-start"], [1.6, "flex-start"]] as const) {
      const p = at(which, false, fontScale);
      await p.section({ done: 2 });
      p.moves.length = 0;
      const tree = await p.section({ done: 3, finishing: true });
      const pop = tree.find((n) => /^(Animated|Reanimated)/.test(n.type) && n.props.importantForAccessibility && flat(n.props.style).transform);
      assert.ok(pop, `${which}, ${fontScale}: it pops`);
      assert.equal(flat(pop.props.style).alignSelf, own, `${which}, ${fontScale}`);
      p.close();
    }
  for (const fontScale of [AX1, 3.571]) {
    const p = at("legacy", false, fontScale);
    const tree = await p.section({ finishing: true });
    assert.equal(symbols(tree, '"checkmark"').length, 0, "no tube there: the count is all that says it");
    assert.ok(wordsOf(tree).includes("3/3"));
    p.close();
  }
  // A section that was already whole when the page opened shows its count.
  const p = at("legacy");
  const whole = await p.section({});
  assert.deepEqual([symbols(whole, '"checkmark"').length, p.moves.filter((m) => m.spring).length], [0, 0]);
  p.close();
});

// ------------------------------------------------------------------------------------------- Tick

const box = (tree: Drawn[]) => tree.find((n) => flat(n.props.style).width === 28)!;

test("C3.3: a box at rest is a plain box, ticked or not; its first change starts from the state it had, and comes to the same box", async () => {
  for (const which of ENGINES)
    for (const reduced of [false, true])
      for (const first of [false, true]) {
        const why = `${which}, ${first ? "ticked" : "not ticked"}${reduced ? ", Reduce Motion" : ""}`;
        const p = at(which, reduced);
        const own = (tree: Drawn[]) => animated(tree).length;
        const rest = await p.todo({ checked: first });
        assert.equal(own(rest), 1, `${why}: the press alone`);
        assert.equal(p.moves.length, 0, why);
        assert.equal(symbols(rest, '"checkmark"').length, first ? 1 : 0);
        assert.equal(flat(box(rest).props.style).backgroundColor, first ? teal : light.surface, why);
        // Three redraws with nothing changed: still a plain box.
        for (let i = 0; i < 3; i++) assert.equal(own(await p.todo({ checked: first })), 1, why);
        const changed = await p.todo({ checked: !first });
        const settled = await p.todo({ checked: !first });
        if (reduced) assert.equal(p.moves.length, 0, `${why}: nothing is asked for`);
        else {
          const [fill, mark] = p.moves;
          assert.equal(p.moves.length, 2, `${why}: ${JSON.stringify(p.moves)}`);
          assert.deepEqual([fill.from, fill.to, fill.ms], [first ? 1 : 0, first ? 0 : 1, pressMs], why);
          assert.deepEqual([mark.from, mark.to], [fill.from, fill.to], why);
          if (first) assert.equal(mark.ms, pressMs, "an untick: 90 ms");
          else assert.equal(mark.spring, motionSprings.pop.stiffness, "a tick: the check pops");
        }
        // The box says it at once by its line, and with Reduce Motion by its ground too, on the first draw.
        assert.equal(flat(box(changed).props.style).borderColor, first ? light.muted : teal, why);
        if (reduced) assert.equal(flat(box(changed).props.style).backgroundColor, first ? light.surface : teal, `${why}: first draw`);
        assert.equal(flat(box(settled).props.style).backgroundColor, first ? light.surface : teal, `${why}: at rest it is the box it would have been`);
        // And back again before anything was drawn: the same two pieces, from where they are.
        p.moves.length = 0;
        await p.todo({ checked: first });
        assert.equal(p.moves.length, reduced ? 0 : 2, why);
        p.close();
      }
});

test("C3.3 (Reduce Motion): a ticked line and a finished section are at their end on the first draw, and ask for no motion", async () => {
  for (const which of ENGINES) {
    const p = at(which, true);
    await p.section({ done: 2, open: true });
    const tree = await p.section({ done: 3, open: false });
    for (const n of tree.filter((x) => /^(Animated|Reanimated)/.test(x.type))) {
      const look = flat(n.props.style);
      assert.ok(look.opacity === undefined || look.opacity === 1, `${which}: ${n.type} ${JSON.stringify(look)}`);
    }
    assert.equal(p.moves.length, 0, which);
    p.close();
  }
});

test("C3.3: inside a StaticScope and with no engine the box is its end state in plain views", async () => {
  const p = phone("none", false, { symbols: true });
  const { TodoItem } = p.load("components/flow/TodoItem");
  const draw = (checked: boolean) => p.show(p.h(p.StaticScope, null, p.h(TodoItem, { text: "Suction on", from: "library", checked })));
  await draw(false);
  const tree = await draw(true);
  assert.deepEqual(animated(tree), []);
  assert.equal(flat(box(tree).props.style).backgroundColor, teal);
  assert.equal(symbols(tree, '"checkmark"').length, 1);
  p.close();
});

// ------------------------------------------------------------------------------------------- the ticked line's ink

test("C3.3: a ticked line is muted in every one of its inks, by colour and never by opacity, and reads at 4.5:1 or more in all six palettes", async () => {
  const text = "Cefazolin 2 g IV within 60 min of incision";
  for (const [name, t] of Object.entries(palettes)) {
    const p = phone("legacy", false);
    const { Highlighted } = p.load("features/CaseChecklist");
    const { PaletteContext } = p.load("components/ui/theme");
    const drawn = async (props: object) =>
      (await p.show(p.h(PaletteContext.Provider, { value: t }, p.h(Highlighted, { text, tone: "slate", ...props })))).filter((n) => n.type === "Text").map((n) => flat(n.props.style));
    const inks = (styles: Record<string, any>[]) => [...new Set(styles.map((s) => s.color).filter(Boolean))];
    const ticked = await drawn({ dim: true }), open = await drawn({});
    assert.deepEqual(inks(ticked), [t.muted], name);
    // S-425 item 5: the slate ink is close to the muted one, so a dose not given yet looked done.
    assert.deepEqual(inks(open), [t.text], `${name}: a line not ticked, its dose with it, is in the text's own ink`);
    assert.deepEqual(inks(await drawn({ tone: "teal" })), [t.text, t.tones.teal.ink], `${name}: a tone that says something keeps its ink`);
    assert.ok(contrastRatio(t.muted, t.surface) >= 4.5, name);
    assert.ok(ticked.every((s) => s.opacity === undefined), "S-036");
    const rest = (styles: Record<string, any>[]) => styles.map(({ color: _, ...s }) => s);
    assert.deepEqual(rest(ticked), rest(open), `${name}: the weights, the figures and the sizes stay`);
    assert.equal(p.moves.length, 0, "it changes at once");
    p.close();
  }
  // Only a case's checklist asks for it: not a drug page, a crisis step, the Library or My checklists.
  const files = ["app", "components", "features"].flatMap((d) => readdirSync(join(ROOT, d), { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".tsx")).map((f) => `${d}/${f}`));
  assert.deepEqual(files.filter((f) => /<Highlighted\b[^>]*\bdim\b/.test(code(f))), ["features/CaseSections.tsx"]);
});

// ------------------------------------------------------------------------------------------- Fold

test("C3.3: every fold of the checklist and of the kit takes its new place at once, on both engines: nothing on an app page glides over words", async () => {
  // The rule is one prop. Its one user is the catalogue's sample, whose rows all glide together.
  const files = ["app", "components", "features"].flatMap((d) => readdirSync(join(ROOT, d), { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".tsx")).map((f) => `${d}/${f}`));
  assert.deepEqual(files.filter((f) => f !== "components/ui/Motion.tsx" && /<MotionFold\b[^>]*\bglide\b/.test(code(f))), ["features/dev/MotionCatalogue.tsx"]);
  assert.deepEqual(files.filter((f) => /\blayout=|LinearTransition|<Fold\b/.test(code(f))), ["components/motion/engine.reanimated.tsx"]);
  for (const f of ["components/flow/ChecklistSection.tsx", "components/flow/TodoItem.tsx"]) assert.match(code(f), /<Appear>/, `${f}: what opened fades in`);
  assert.equal(code("components/flow/ChecklistSection.tsx").match(/<MotionFold\b/g)?.length, 1);
  assert.equal(code("components/ui/Appear.tsx").match(/<MotionFold\b/g)?.length, 2, "both forms of the Accordion");
  // Drawn, under the engine that could: opening moves an opacity and a chevron, and no box has a layout of its own.
  const p = at("reanimated");
  await p.section({ open: false, done: 1 }, "Cefazolin 2 g IV");
  p.moves.length = 0;
  const open = await p.section({ open: true, done: 1 }, "Cefazolin 2 g IV");
  assert.ok(wordsOf(open).includes("Cefazolin 2 g IV"));
  assert.deepEqual(p.moves.map((m) => m.ms).sort(), [settleMs, metrics.motion.expandMs], "the words fade in, the chevron turns");
  assert.deepEqual(open.filter((n) => n.props.layout), []);
  const [glides] = await p.draw("MotionFold", { glide: true }, "x");
  assert.equal(glides.props.layout.ms, metrics.motion.expandMs, "it can tell");
  p.close();
});

// ------------------------------------------------------------------------------------------- a case just built

// C3.6c (T-C3.6, S-888 item 31), table procedure: was "ten sections of a case Capture just built rise 6 pt, 60 ms apart and none more
// than 300 ms late; the bar comes with the first". The rise was over before Capture's sheet had uncovered the page.
test("S-888 (31): the head and the sections of a case are whole at their first draw, on both engines, and nothing goes anywhere", async () => {
  for (const which of ENGINES) {
    const p = phone(which, false);
    const head = p.load("features/case/ChecklistHeading").ChecklistHeading;
    const { ChecklistSection } = p.load("components/flow/ChecklistSection");
    const ten = Array.from({ length: 10 }, (_, k) => p.h(ChecklistSection, { key: k, title: `Section ${k}`, done: 0, total: 1, open: false, onOpenChange() {} }, "Words"));
    const drawn = await p.show(p.h("Page", null, p.h(head, { progress: { done: 0, total: 4 }, segments: [{ section: "room", done: 0, total: 4 }], filed: false }), ...ten));
    assert.deepEqual(p.moves.filter((m) => m.from !== m.to || m.delay), [], `${which}: a closed section's chevron is asked to stay where it is`);
    assert.deepEqual(drawn.filter((n) => { const o = flat(n.props.style).opacity; return typeof o === "number" && o < 1; }), [], `${which}: none is faint`);
    for (let k = 0; k < 10; k++) assert.ok(wordsOf(drawn).includes(`Section ${k}`), `${which}: section ${k}`);
    p.close();
  }
});

// C3.6c, table procedure: was "Assemble plays once: ... one that leaves and comes back, or comes later, is simply there". Now none is
// ever anything but there: a section is the page's own child, with no part of the kit round it, first shown, put back or new.
test("C3.3, S-888 (31): a section that is first shown, leaves and comes back, or comes later is simply there", async (t) => {
  const air = { phase: "Airway", section: "airway" } as const;
  const p = await checklist(t, [line("Alpha"), line("Bravo", air)], { stage: "room" });
  const titles = () => p.parts().filter((x) => x.type === "ChecklistSection").length;
  /** Every part of the kit on the page: one that moves what it holds would be named here. */
  const movers = () => p.parts().map((x) => x.type).filter((x) => /Assemble|Motion|Appear|Rise|Animated/.test(String(x)));
  assert.deepEqual([titles(), movers()], [2, []]);
  await p.step("tap", () => p.part("TodoItem", (x) => x.text === "Alpha").onToggle());
  await p.shows(["Bravo"]);
  await p.step("tap", () => void p.save((c) => ({ ...c, checklist: c.checklist.map((i) => ({ ...i, done: false })) })));
  await until(() => titles() === 2);
  assert.deepEqual([titles(), movers()], [2, []], "back in its place");
  await p.step("tap", () => void p.save((c) => ({ ...c, checklist: [...c.checklist, line("Charlie", { phase: "Drugs", section: "drugs" })] })));
  await until(() => titles() === 3);
  assert.deepEqual([titles(), movers()], [3, []], "one that was not there before");
  await p.close();
});

// ------------------------------------------------------------------------------------------- the tube's float

// C3.7 (T-C3.7, S-888 item 35), table procedure: was the float alone, set back by the difference of the two levels in points and sent to 0. The
// level and the float are now each told the new level and nothing else, so neither can be drawn at an old place on a new layout.
test("S-875 (17), S-888 (35): the level and the float go from where they were to the new level and are never set back; first shown, with Reduce Motion or no engine they are there", async () => {
  for (const which of ["legacy", "reanimated", "none"] as const)
    for (const reduced of [false, true])
      for (const across of [false, true]) {
        const p = phone(which, reduced);
        const { FloatTravel, RailFill } = p.load("components/flow/SectionMotion");
        const why = `${which}${reduced ? ", Reduce Motion" : ""}${across ? ", across" : ""}`;
        const draw = async (f: number) => {
          await p.show([p.h(RailFill, { f, across, style: {} }), p.h(FloatTravel, { f, across, size: 14, style: {} })]);
          const tree = await p.show([p.h(RailFill, { f, across, style: {} }), p.h(FloatTravel, { f, across, size: 14, style: {} })]);
          return tree.map((n) => flat(n.props.style).transform?.[0]).filter(Boolean).map((m) => m[across ? "translateX" : "translateY"]);
        };
        /** The box as long as the way, that much of it still to go. */
        const at = (left: number) => Array(2).fill(`${across ? -left : left}%`);
        assert.deepEqual(await draw(0.25), at(75), why);
        assert.equal(p.moves.length, 0, `${why}: drawn in place when first shown`);
        assert.deepEqual(await draw(0.75), at(25), why);
        assert.deepEqual(await draw(0.5), at(50), why);
        assert.deepEqual(await draw(0.5), at(50), why);
        const moves = p.moves.map((m) => [m.from, m.to, m.ms]);
        assert.deepEqual(moves, reduced || which === "none" ? [] : [[0.25, 0.75, fillMs], [0.25, 0.75, fillMs], [0.75, 0.5, fillMs], [0.75, 0.5, fillMs]], `${why}: up, and an untick back the other way`);
        p.close();
      }
  // S-875 (17), accepted: a line whose condition is met raises the section's total, so the bar is another bar, drawn at once
  // (tests/signatures-c27.test.ts holds the keys). A section's own tube goes on.
});
