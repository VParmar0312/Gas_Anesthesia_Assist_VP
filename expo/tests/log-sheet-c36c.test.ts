/**
 * T-C3.6c, the log sheet and the sheet's discard question (S-888 items 36, 40, 45 and 78): one count for the title and the card, and a
 * title that waits for the card it leaves; one gap under the entry's title when nothing is said there; a question that goes from where
 * it was seen; and Discard, which does not look like Crisis in any look of Gas. In a browser: scripts/motion-check.js. Synthetic only.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { contrastRatio, increasedContrast, metrics, orDim, palettes, type Palette } from "../constants/theme";
import { confirmAsks, newCase, type GasCase } from "../content/caseWorkspace";
import { logStep, logTitle } from "../content/logFlow";
import { row } from "./helpers/cases";
import { Disk } from "./helpers/iosStorage";
import { flat, phone } from "./helpers/motionPhone";
import { nativeBinary } from "./helpers/nativeBinary";
import { appStores, screen } from "./helpers/screen";
import { fileText } from "./helpers/source";
import { underReact, until } from "./helpers/underReact";

const TODAY = "2026-12-22", NOW = new Date(2026, 11, 22, 12);
const ENGINES = ["legacy", "reanimated"] as const;
const real = createRequire(__filename);
const made = (draft: object, owed: Parameters<typeof confirmAsks>[0] = []) => ({ ...newCase("c1", row("G-7K3Q1", TODAY, draft), "name", "synthetic", NOW), asks: confirmAsks(owed) }) as GasCase;

// ---- 36: one count ----

test("S-888 (36): the title and the card count the same questions: \"2 quick questions\" stays as 1 of 2 becomes 2 of 2", () => {
  const two = made({ attending: "" }, ["asa"]);
  const first = logStep(two, {}, []);
  assert.deepEqual([first.shown[0].field, first.index + 1, first.total, logTitle(first, false)], ["asa", 1, 2, "2 quick questions"]);
  const answered = made({ attending: "", asa: 3 });
  const second = logStep(answered, {}, [], undefined, first.asked);
  assert.deepEqual([second.shown[0].field, second.index + 1, second.total, logTitle(second, false)], ["attending", 2, 2, "2 quick questions"]);
  // Skipped or answered, it is the same count.
  const skipped = logStep(two, {}, ["asa"], undefined, first.asked);
  assert.deepEqual([skipped.index + 1, skipped.total], [2, 2]);
  // Without what was asked before, the count starts again: a sheet opened anew asks one.
  assert.deepEqual([logStep(answered, {}, []).total, logTitle(logStep(answered, {}, []), false)], [1, "1 quick question"]);
  // A form of four or more shows no count of its own, and its title says how many are left.
  const form = logStep(made({ attending: "", site: "", anesthesia: [] }, ["asa"]), {}, []);
  assert.equal(form.mode, "form");
  const less = logStep(made({ attending: "", site: "", anesthesia: [], asa: 3 }), {}, [], "form", form.asked);
  assert.deepEqual([less.total, logTitle(less, false)], [form.total - 1, `${form.total - 1} quick questions`]);
});

/** The log sheet under React, over a card that leaves only when told to. */
async function sheet(t: TestContext, c: GasCase) {
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  await data.workspaceStore.update(() => [c]);
  const p = await underReact(t, "features/LogFlow.tsx", data, (m) => function Page() {
    const cases = data.useStore(data.workspaceStore).data;
    return real("react").createElement(m.LogFlow, { c: cases[0], acgme: true, onClose() {} });
  }, { "features/moveReader": { moveReader() {} }, "services/useServiceDay": { useLocalDay: () => TODAY }, "components/ui/useScreenReader": { useScreenReader: () => false }, "expo-router": { useRouter: () => ({ push() {} }) } });
  const turn = () => p.part("MotionAdvance");
  return {
    ...p,
    now: () => data.workspaceStore.snapshot().data[0],
    title: () => p.part("CaseEditorSheet").title,
    card: () => p.parts().find((x) => x.type === "QuestionCard")?.props,
    /** The old card has gone, and the new one stands alone. */
    gone: () => p.step("later", () => turn().onHere(turn().id)),
  };
}

test("S-888 (36): the title changes once the card before has left, never over it, and not again for an answer that changes no words", async (t) => {
  const p = await sheet(t, made({ attending: "" }, ["asa"]));
  assert.deepEqual([p.title(), p.card()!.position], ["2 quick questions", "1 of 2"]);
  const was = p.now();
  await p.step("tap", () => p.card()!.onAnswer(["3"]));
  await until(() => p.now() !== was && p.card()!.q.field === "attending");
  assert.deepEqual([p.title(), p.card()!.position], ["2 quick questions", "2 of 2"]);
  await p.gone();
  assert.equal(p.title(), "2 quick questions");
  await p.step("tap", () => p.card()!.onSkip());
  await until(() => !p.card());
  assert.equal(p.title(), "2 quick questions", "the last card still leaves");
  await p.gone();
  assert.notEqual(p.title(), "2 quick questions");
  const entry = p.title();
  await p.step("tap", () => p.part("LogConfirmCard").onEdit("asa"));
  assert.equal(p.title(), entry);
  await p.gone();
  assert.equal(p.title(), "Change the entry");
  await p.close();
});

for (const which of ENGINES)
  test(`S-888 (36), ${which}: an Advance says that its new thing stands alone once the old one has gone, and at once when nothing leaves`, async () => {
    for (const [reduced, more, waits] of [[false, {}, true], [true, {}, false], [false, { instant: true }, false], [false, { leaves: false }, false]] as const) {
      const told: string[] = [];
      const p = phone(which, reduced, { held: true });
      const draw = (id: string) => p.draw("MotionAdvance", { id, onHere: (x: string) => void told.push(x), ...more }, id);
      await draw("a");
      assert.deepEqual(told, ["a"], "the first is there as it opens");
      await draw("b");
      assert.deepEqual(told, waits ? ["a"] : ["a", "b"], JSON.stringify(more));
      p.land();
      await draw("b");
      await draw("b");
      assert.deepEqual(told, ["a", "b"], "and once");
      p.close();
    }
  });

// ---- 45: from where it was seen ----

for (const which of ENGINES)
  test(`S-888 (45), ${which}: in a sheet that is scrolled the leaving question stays where it was seen as the sheet goes to its top`, async () => {
    const p = phone(which, false, { held: true });
    const down = { current: 0 };
    const draw = (id: string) => p.show(p.h(p.kit.ScrolledBy.Provider, { value: down }, p.h(p.kit.MotionAdvance, { id, testID: "live" }, id)));
    const leaving = (tree: Awaited<ReturnType<typeof draw>>) => flat(tree.find((n) => /^(Animated|Reanimated)/.test(n.type) && n.props.accessibilityElementsHidden === true)!.props.style);
    await draw("a");
    down.current = 212;
    await draw("b");
    // The sheet has gone to its top meanwhile, and says so.
    down.current = 0;
    for (let i = 0; i < 2; i++) assert.deepEqual([leaving(await draw("b")).position, leaving(await draw("b")).top], ["absolute", -212]);
    p.land();
    assert.equal((await draw("b")).filter((n) => n.props.accessibilityElementsHidden).length, 0);
    // The next one leaves from the top, as the sheet now stands; past the top (a bounce) is the top.
    down.current = -30;
    await draw("c");
    assert.equal(Math.abs(leaving(await draw("c")).top), 0);
    p.close();
    // Outside a sheet that does so, nothing is moved.
    const q = phone(which, false, { held: true });
    await q.draw("MotionAdvance", { id: "a" }, "a");
    assert.equal(leaving(await q.draw("MotionAdvance", { id: "b" }, "b")).top, 0);
    q.close();
  });

test("S-888 (45): the sheet says how far down it is only where it goes to its top by itself, and both of its scroll areas tell it", () => {
  const src = fileText("features/CaseEditorSheet.tsx").replace(/\s+/g, " ");
  assert.match(src, /<ScrolledBy\.Provider value=\{shows === undefined \? null : down\}>/);
  assert.equal(src.match(/onScroll=\{\(e\) => \{ follow\(e\);/g)?.length, 2);
});

// ---- 40: one gap ----

test("S-888 (40): with nothing to say under the entry's title no empty box is drawn there, and the last row's place is told without its gap", (t) => {
  const { data } = appStores(t, new Disk());
  const at = (counts: string) => {
    const ends: (number | null)[] = [];
    const s = screen("components/flow/LogConfirmCard.tsx", data, {}, () => {});
    const props = { title: "Your log entry", counts, needs: [], faults: [], rows: [{ label: "Site", value: "Main OR", suggested: true }], onSeenTo: (y: number | null) => void ends.push(y) };
    let tree = s.draw("LogConfirmCard", props);
    const boxes = tree.filter((n) => n.props.onLayout);
    for (const n of boxes) n.props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: 300, height: 40 } } });
    tree = s.draw("LogConfirmCard", props);
    s.draw("LogConfirmCard", props);
    return { boxes: boxes.length, end: ends.at(-1) };
  };
  const [none, some] = [at(""), at("Counts toward: Total cases")];
  assert.equal(none.boxes, some.boxes - 1, "the title and the row");
  assert.equal(some.end! - none.end!, 40 + 12, "the lines' own height and one gap");
});

// ---- 78: Discard is not Crisis ----

const LOOKS: [string, Palette][] = [
  ["light", palettes.light], ["dark", palettes.dark], ["OR-dim", orDim],
  ["light, increased contrast", increasedContrast(palettes.light)], ["dark, increased contrast", increasedContrast(palettes.dark)], ["OR-dim, increased contrast", increasedContrast(orDim)],
];
for (const glove of [false, true])
  test(`S-888 (78): beside Crisis, Discard has no pill, in the danger colour at 4.5:1 or more, in every look${glove ? ", in glove mode" : ""}; Crisis keeps its own`, async () => {
    const bin = nativeBinary({ present: [], given: { "services/data": { usePreference: () => undefined, preferencesStore: {}, useStoreSelect: (_: unknown, read: (s: object) => unknown) => read({ data: { glove: glove ? "on" : "off" }, loaded: true }) }, "services/haptics": { feel() {} }, "components/ui/useReducedMotion": { useReducedMotion: () => true } } });
    const { Button } = bin.load("components/ui/Button");
    const { PaletteContext } = bin.load("components/ui/theme");
    for (const [name, value] of LOOKS) {
      const look = async (more: object) => {
        const tree = await bin.render(bin.h(PaletteContext.Provider, { value }, bin.h(Button, { capText: true, onPress() {}, danger: true, ...more })) as never);
        const box = flat(tree.find((n) => typeof n.props.onPress === "function")!.props.style);
        const words = tree.find((n) => n.type === "Text")!;
        return { fill: box.backgroundColor, line: box.borderWidth ? box.borderColor : undefined, tall: box.minHeight, ink: flat(words.props.style).color, role: tree.find((n) => n.props.accessibilityRole)?.props.accessibilityRole };
      };
      const [discard, crisis, filled] = [await look({ title: "Discard", plain: true }), await look({ title: "Crisis", subtle: true }), await look({ title: "Crisis" })];
      const clear = (c?: string) => c === undefined || c === "transparent";
      assert.ok(clear(discard.fill) && clear(discard.line), `${name}: ${JSON.stringify(discard)}`);
      assert.equal(discard.ink, value.danger, name);
      assert.ok(contrastRatio(value.danger, value.bg) >= 4.5, `${name}: ${contrastRatio(value.danger, value.bg)}`);
      assert.equal(discard.role, "button");
      assert.ok(discard.tall >= (glove ? metrics.gloveTarget : metrics.target), `${name}: ${discard.tall}`);
      assert.ok(!clear(crisis.fill) || !clear(crisis.line), `${name}: Crisis is a pill`);
      assert.ok(!clear(filled.fill), `${name}: and a filled one on the iPhone's sheet`);
    }
    bin.close?.();
  });
