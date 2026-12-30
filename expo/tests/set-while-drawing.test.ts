/**
 * S-879, S-880: a state set back while drawing, when an event had given it the same value more than once. Each page is drawn by
 * React itself (tests/helpers/underReact.ts), and each step is done 1, 2, 3, 4 and 7 times. Synthetic data only.
 * The last test finds every setter called while drawing that something else calls too.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { useState, createElement } from "react";
import { lineFollowed } from "../content/caseListEdits";
import { editCaseItem, newCase, type CaseItem, type GasCase } from "../content/caseWorkspace";
import { row } from "./helpers/cases";
import { Disk } from "./helpers/iosStorage";
import { appStores, DRAWN, textIn } from "./helpers/screen";
import { settersWhileDrawing } from "./helpers/settersWhileDrawing";
import { repeats, underReact, until } from "./helpers/underReact";

const real = createRequire(__filename);
const now = new Date(2026, 11, 27, 12);
async function phone(t: TestContext) {
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  return data;
}

// ------------------------------------------------------------------------------------------- S-879, the checklist's open editor

const line = (text: string, more: Partial<CaseItem> = {}): CaseItem => ({ text, phase: "Room", section: "room", kind: "do", source: "mine", from: "mine", done: false, ...more });
const LINES = ["Alpha line", "Bravo line", "Charlie line", "Delta line", "Echo line"];
async function checklist(t: TestContext, items: CaseItem[]) {
  const data = await phone(t);
  const first = { ...newCase("c1", row("G-7K3Q1", "2026-12-27"), "name", "synthetic", now), checklist: items };
  await data.workspaceStore.update(() => [first]);
  const { caseView } = real("../features/case/caseView") as typeof import("../features/case/caseView");
  let refuse = false, refusals = 0;
  // When the phone says no is for the test to say, not for a clock: on a busy machine 60 ms were over before the next two taps.
  let answer = Promise.resolve();
  const save = async (f: (x: GasCase) => GasCase) => {
    if (refuse) {
      await answer;
      refusals++;
      throw new Error("refused");
    }
    return data.workspaceStore.update((v) => v.map(f));
  };
  const p = await underReact(
    t,
    "features/CaseSections.tsx",
    data,
    (m) => function Page() {
      const c = data.useStore(data.workspaceStore).data[0];
      return createElement(m.CaseSections, { c, save, view: caseView(c, { depth: "full", stage: "prep", profile: { acgme: true } as never, sent: false }) });
    },
    {
      "components/ui/Row": { ACCESSIBILITY_SCALE: 1.35 },
      "components/ui/useReducedMotion": { useReducedMotion: () => true },
      "features/caseMotion": real("../features/caseMotion"),
      "features/CaseTools": { useToolOpener: () => ({ open() {}, sheet: null }) },
    },
  );
  const page = () => data.workspaceStore.snapshot().data[0];
  const item = (text: string) => p.part("TodoItem", (x) => x.text === text);
  const button = (title: string) => p.part("Button", (x) => (x.label ?? x.title) === title);
  return {
    ...p,
    item,
    button,
    refusals: () => refusals,
    refuse: (on: boolean) => void (refuse = on),
    /** The saves from here on wait for their answer until the function given back is called. */
    unanswered: () => {
      let say!: () => void;
      answer = new Promise((done) => (say = done));
      return say;
    },
    save: async (f: (x: GasCase) => GasCase) => {
      const was = page();
      await p.step("later", () => save(f));
      await until(() => page() !== was);
      await p.step("later", () => {});
    },
    /** The case's list has `n` lines, and is drawn. */
    has: async (n: number) => {
      await until(() => page().checklist.length === n);
      await p.step("later", () => {});
    },
    /** The line the open editor stands under, and what it holds. */
    editor: () => {
      const all = p.parts();
      const k = all.findIndex((x) => x.type === "Field" && x.props.label === "Item text");
      return k < 0 ? null : [all.slice(0, k).filter((x) => x.type === "TodoItem").at(-1)!.props.text, all[k].props.value];
    },
    type: (text: string) => p.step("tap", () => p.part("Field", (x) => x.label === "Item text").onChange(text)),
    words: () => page().checklist.map((i) => i.text),
  };
}

for (const above of ["a suggestion above it dismissed", "a line above it deleted, then Undo delete"] as const)
  test(`S-879: a line held again and again, ${above}: the editor is still under it, and Save changes that line`, async (t) => {
    const wrong = await repeats(async (r) => {
      const undo = above.endsWith("Undo delete");
      const p = await checklist(t, LINES.map((text, i) => line(text, i || undo ? {} : { suggested: true })));
      if (undo) {
        await p.step("tap", () => p.part("Button", (x) => x.title === "Edit").onPress());
        await p.step("tap", () => p.button("Delete “Alpha line”").onPress());
        await until(() => p.parts().some((x) => x.props.title === "Undo delete"));
      }
      // A long press is told by a timer.
      await p.repeat("later", r, () => p.item("Delta line").onLongPress());
      assert.deepEqual(p.editor(), ["Delta line", "Delta line"]);
      await p.step("tap", () => (undo ? p.button("Undo delete").onPress() : p.item("Alpha line").onDismiss()));
      await p.has(undo ? 5 : 4);
      const [under] = p.editor() ?? ["no line"];
      await p.type("Delta line, my words");
      await p.step("tap", () => p.button("Save").onPress());
      await until(() => p.words().includes("Delta line, my words"));
      const words = p.words();
      await p.close();
      const want = LINES.slice(undo ? 0 : 1).map((x) => (x === "Delta line" ? "Delta line, my words" : x));
      return words.join() === want.join() ? undefined : `under ${under}; saved ${words.join(", ")}`;
    });
    assert.deepEqual(wrong, []);
  });

test("S-879: the editor goes with its line, holding what was typed, and closes when the line is gone", async (t) => {
  const p = await checklist(t, LINES.map((x) => line(x)));
  const held = async (text: string) => {
    await p.step("later", () => p.item("Charlie line").onLongPress());
    await p.type(text);
    assert.deepEqual(p.editor(), ["Charlie line", text]);
  };
  const list = (f: (x: CaseItem[]) => CaseItem[]) => p.save((x) => ({ ...x, checklist: f(x.checklist) }));
  await held("typed");
  // Ticked, moved, and with lines gone and come above it.
  await p.step("tap", () => p.item("Charlie line").onToggle());
  await until(() => p.item("Charlie line").checked);
  assert.deepEqual(p.editor(), ["Charlie line", "typed"]);
  await list(([a, b, c, ...more]) => [a, c, b, ...more]);
  assert.deepEqual(p.editor(), ["Charlie line", "typed"]);
  await list(([, ...more]) => [line("New one"), line("New two"), ...more]);
  assert.deepEqual(p.editor(), ["Charlie line", "typed"]);
  // Gone, and another line put in, so the list is as long as before.
  await list((v) => [...v.filter((x) => x.text !== "Charlie line"), line("Foxtrot line")]);
  assert.equal(p.editor(), null);
  assert.deepEqual(p.words(), ["New one", "New two", "Bravo line", "Delta line", "Echo line", "Foxtrot line"]);
  await p.close();
});

test("S-879, S-596: a refused edit opens on its own line again with what was typed, unless another line is open by then", async (t) => {
  const p = await checklist(t, LINES.map((x) => line(x)));
  p.refuse(true);
  await p.step("later", () => p.item("Bravo line").onLongPress());
  await p.type("Bravo line, my words");
  await p.step("tap", () => p.button("Save").onPress());
  await until(p.editor);
  assert.deepEqual(p.editor(), ["Bravo line", "Bravo line, my words"]);
  // Another line opened and closed while the save runs: the words are still those typed for this one.
  let answered = p.unanswered();
  await p.step("tap", () => p.button("Save").onPress(), 5);
  await p.step("later", () => p.item("Delta line").onLongPress(), 5);
  assert.deepEqual(p.editor(), ["Delta line", "Delta line"]);
  await p.step("tap", () => p.button("Cancel").onPress());
  assert.equal(p.editor(), null);
  answered();
  await until(p.editor);
  assert.deepEqual(p.editor(), ["Bravo line", "Bravo line, my words"]);
  // Another line still open: it stays.
  answered = p.unanswered();
  await p.step("tap", () => p.button("Save").onPress(), 5);
  await p.step("later", () => p.item("Delta line").onLongPress());
  const refusals = p.refusals();
  answered();
  await until(() => p.refusals() > refusals);
  await p.step("later", () => {});
  assert.deepEqual(p.editor(), ["Delta line", "Delta line"]);
  await p.step("tap", () => p.button("Cancel").onPress());
  assert.equal(p.editor(), null);
  await p.close();
});

test("S-879: a line is followed by its words, or by its place when only its own words changed; never to another line", () => {
  const c = { ...newCase("c1", row("G-7K3Q1", "2026-12-27"), "name", "synthetic", now), checklist: LINES.map((x) => line(x)) };
  const at = (list: CaseItem[], k = 2) => lineFollowed({ ...c, checklist: list }, c.checklist, k);
  const [a, b, x, d, e] = c.checklist;
  assert.equal(at(c.checklist), 2);
  assert.equal(at([a, b, { ...x, done: true }, d, e]), 2, "ticked");
  assert.equal(at([b, x, d, e]), 1, "a line above gone");
  assert.equal(at([a, x, b, d, e]), 1, "moved");
  assert.equal(lineFollowed(editCaseItem(c, 2, "Other words", [], now).case, c.checklist, 2), 2, "other words in its place");
  assert.equal(at([a, b, d, e]), -1, "gone");
  assert.equal(at([a, b, d, e, line("New")]), -1, "gone, and one added at the end");
  assert.equal(at([a, b, line("New"), d, e]), 2, "one line of the same origin in its place, and nothing else changed: its new words");
  assert.equal(at([a, b, line("New", { from: "plan", source: "plan" }), d, e]), -1, "a plan's line in its place");
  assert.equal(at([a, b, line("Delta line, edited"), line("New"), e]), -1, "gone, the next one edited, one added");
  assert.equal(at(c.checklist, 9), -1, "no such line");
});

// ------------------------------------------------------------------------------------------------ S-880, the typed value

/** One value typed into the calculators' number field, and set by the page. */
async function typedValue(t: TestContext, first: number, min: number, max: number) {
  const data = await phone(t);
  await data.preferencesStore.update((v) => ({ ...v, sliderEntry: "keypad" as const }));
  let set!: (v: number) => void, value!: number;
  const p = await underReact(t, "components/ui/AdaptiveSlider.tsx", data, (m) => function Page() {
    [value, set] = useState(first);
    return createElement(m.default, { minimumValue: min, maximumValue: max, step: 1, value, onValueChange: set });
  });
  return {
    ...p,
    type: (text: string) => p.part("TextInput").onChangeText(text),
    set: (v: number) => set(v),
    /** The field, the value in use, and the refusal. */
    now: () => [p.part("TextInput").value, value, p.parts().filter((x) => x.type === "Text").map((x) => textIn(x.props.children)).filter((x) => /result/.test(x)).join()],
  };
}
const REFUSED = "Enter a number from 20 to 180. The result still uses 82.";

for (const [again, typed] of [["82", ["82", 82, ""]], ["820", ["820", 82, REFUSED]]] as const)
  for (const [typing, setting] of [["tap", "later"], ["later", "tap"]] as const)
    test(`S-880: ${again} typed again and again (${typing}), then the page sets 70 (${setting}): the field says 70, with no refusal`, async (t) => {
      const wrong = await repeats(async (r) => {
        const p = await typedValue(t, 70, 20, 180);
        await p.step(typing, () => p.type("82"));
        await p.repeat(typing, r, () => p.type(again));
        assert.deepEqual(p.now(), typed);
        await p.step(setting, () => p.set(70));
        await p.redraw();
        const [field, value, refusal] = p.now();
        await p.close();
        return field === "70" && value === 70 && !refusal ? undefined : `field ${field}, value ${value}, ${refusal || "no refusal"}`;
      });
      assert.deepEqual(wrong, []);
    });

test("S-880: the field keeps what is being typed, and an emptied field shows 0 once the value is set to 0", async (t) => {
  const p = await typedValue(t, 100, 0, 100);
  for (const [text, value] of [["5", 5], ["5.", 5], ["5.0", 5], ["5.05", 5.05], ["7,", 7], ["7,5", 7.5]] as const) {
    await p.step("tap", () => p.type(text));
    assert.deepEqual(p.now().slice(0, 2), [text, value]);
  }
  await p.step("tap", () => p.type(""));
  assert.deepEqual(p.now(), ["", 7.5, "Enter a number from 0 to 100. The result still uses 7.5."]);
  await p.step("tap", () => p.set(0));
  assert.deepEqual(p.now(), ["0", 0, ""]);
  // Refused, the value set to another and back: the refused text is not there again.
  await p.step("tap", () => p.type("400"));
  await p.step("tap", () => p.set(100));
  await p.step("tap", () => p.set(0));
  assert.deepEqual(p.now(), ["0", 0, ""]);
  await p.close();
});

// ----------------------------------------------------------------------------------------- S-880, what Library was asked for

async function library(t: TestContext, address = {}) {
  const data = await phone(t);
  const p = await underReact(t, "features/Discovery.tsx", data, (m) => m.default, {
    "features/AppLock": { useLock: () => ({ locked: false }), Private: "Private" },
    "features/today/todayView": { todayFavorites: () => ({ shown: [] }) },
  }, address);
  return {
    ...p,
    data,
    /** A button by its title, or the row that says it. */
    open: (title: string) =>
      p.step("tap", () => {
        const all = p.parts();
        const row = all.slice(0, all.findIndex((x) => x.type === "Txt" && textIn(x.props.children) === title) + 1);
        (all.find((x) => x.props.title === title && x.props.onPress) ?? row.filter((x) => x.props.onPress).at(-1)!).props.onPress();
      }),
    chip: (kind: string) => p.part("Choice", (x) => x.label === "Browse by type").onChange(kind),
    type: (text: string) => p.part("TextInput", (x) => x.onChangeText).onChangeText(text),
    /** The type, the class and the search, as drawn. */
    now: () => [
      p.parts().find((x) => x.props.label === "Browse by type")?.props.value ?? "all",
      p.parts().find((x) => x.type === "Button" && x.props.selected)?.props.title ?? "",
      p.parts().find((x) => x.type === "TextInput")!.props.value,
    ],
  };
}
const PLAN = (trip: number) => ({ kind: "procedure", trip: `${trip}` });
const PROCEDURES = ["procedure", "", ""];

test("S-880: the chosen type tapped again and again, then Find a procedure: Library is on Procedure", async (t) => {
  const wrong = await repeats(async (r) => {
    const p = await library(t);
    await p.open("Pharmacology");
    await p.repeat("tap", r, () => p.chip("drug"));
    await p.link(PLAN(1));
    const found = p.now().join();
    await p.close();
    return found === PROCEDURES.join() ? undefined : found;
  });
  assert.deepEqual(wrong, []);
});

test("S-880: a drug class tapped again and again, then Find a procedure: the class is not there again under Pharmacology", async (t) => {
  const wrong = await repeats(async (r) => {
    const p = await library(t);
    await p.data.searchStore.update(() => ["zzz"]);
    await p.step("later", () => {});
    await p.open("Pharmacology");
    const opioid = () => p.part("Button", (x) => /^Opioid/.test(x.title));
    await p.repeat("tap", r, () => opioid().onPress());
    assert.equal(opioid().selected, true);
    await p.link(PLAN(1));
    assert.deepEqual(p.now(), PROCEDURES);
    // A recent search changes the type alone.
    await p.open("zzz");
    await p.step("tap", () => p.type(""));
    await p.open("Pharmacology");
    const found = p.now().join();
    await p.close();
    return found === "drug,All classes," ? undefined : found;
  });
  assert.deepEqual(wrong, []);
});

test("S-880: the same words put in the search again and again, as an iPhone tells it, then Find a procedure: the search is empty", async (t) => {
  const wrong = await repeats(async (r) => {
    const p = await library(t);
    await p.step("tap", () => p.type("ketamine"));
    await p.repeat("tap", r, () => p.type("ketamine"));
    await p.link(PLAN(1));
    const found = p.now().join();
    await p.close();
    return found === PROCEDURES.join() ? undefined : found;
  });
  assert.deepEqual(wrong, []);
});

test("S-880: Find a procedure chooses Procedure at every tap; what is chosen after it stays, and its address opens the same list", async (t) => {
  const p = await library(t);
  for (let trip = 1; trip <= 3; trip++) {
    await p.link(PLAN(trip));
    assert.deepEqual(p.now(), PROCEDURES, `trip ${trip}`);
    await p.step("tap", () => p.chip("drug"));
    await p.step("tap", () => p.type("ketamine"));
    // Drawn again, and Today's search bar, which leaves no type in the address, change nothing.
    await p.redraw();
    if (trip === 2) await p.link({ focus: "1" });
    await p.step("tap", () => p.type(""));
    assert.deepEqual(p.now(), ["drug", "All classes", ""]);
  }
  await p.close();
  for (const address of [PLAN(3), { kind: "procedure" }]) {
    const opened = await library(t, address);
    assert.deepEqual(opened.now(), PROCEDURES);
    await opened.close();
  }
});

// ------------------------------------------------------------------------------------------- S-880, the day of a new case

test("S-880: the day chosen again and again, then a link that turns the sheet into the other one: the day is that one's own", async (t) => {
  for (const [from, day, to, want] of [["log", "Today", undefined, "Tomorrow"], [undefined, "Tomorrow", "log", "Today"]] as const) {
    const wrong = await repeats(async (r) => {
      const p = await underReact(t, "features/capture/CaptureSheet.tsx", await phone(t), (m) => m.default, {
        "services/caseBuild": { buildInBackground() {} },
        "services/useServiceDay": DRAWN,
        "features/capture/readCapture": real("../features/capture/readCapture"),
        "features/capture/boardStaff": real("../features/capture/boardStaff"),
      }, { mode: from });
      const when = () => p.part("Choice", (x) => x.label === "When");
      for (let i = 1; i <= r.times; i++) {
        await p.step("tap", () => when().onChange(day));
        // The third chip opens the other days, and Tomorrow is chosen there.
        if (day === "Tomorrow") await p.step("tap", () => p.part("Choice", (x) => x.label !== "When" && x.options.includes(day)).onChange(day));
        if (i === r.drawnAfter) await p.redraw();
      }
      assert.equal(when().value, day);
      await p.link({ mode: to });
      const { value } = when();
      await p.close();
      return value === want ? undefined : value;
    });
    assert.deepEqual(wrong, [], `from ${from ?? "Start a case"} to ${to ?? "Start a case"}`);
  }
});

// ------------------------------------------------------------------------------------------------------------- the guard

/**
 * The setters called while drawing that something else calls too, how many places do, and why a value given twice does no harm.
 * A new one, or one more place that calls it, fails here: give it a state that carries what it belongs to, made anew at each
 * change (components/ui/usePagedCount.ts is the shape), or test it with tests/helpers/underReact.ts and say why it is safe.
 */
const SAFE: Record<string, [elsewhere: number, why: string]> = {
  "components/ui/AdaptiveSlider.tsx setTyped": [2, "S-880: a new object each time, with the value it belongs to"],
  "components/ui/usePagedCount.ts setPage": [1, "a new object each time, with its key"],
  "features/CaseSections.tsx setEditor": [8, "S-879: a new object, or closed; the list it was counted in goes with it"],
  "features/CaseSections.tsx setHolding": [2, "filter gives a new list each time, so React always draws it"],
  "features/CaseSections.tsx setOpened": [1, "a new object each time"],
  "features/Discovery.tsx setAsked": [3, "S-880: a new object each time, with the link it was chosen under"],
  "features/SiriInbox.tsx setSaid": [1, "the words hold the case's own ID, so the same are not said twice"],
  "features/capture/CaptureSheet.tsx pick": [2, "S-880: useServiceDay makes a new object at each pick"],
  "features/capture/CaptureSheet.tsx setAwaitsNote": [1, "false everywhere"],
  "features/capture/CaptureSheet.tsx setConsent": [4, "its button is not drawn while the page is open, so true is not repeated"],
  "features/capture/CaptureSheet.tsx setKind": [2, "each caller calls change() first, whose new lists always draw the page"],
  "features/capture/CaptureSheet.tsx setNote": [2, "change() clears it once, with new lists that always draw the page"],
  "features/capture/CaptureSheet.tsx setOtherOpen": [2, "the chip gives the other of the two; a chosen day gives false, as the drawing does"],
  "features/capture/CaptureSheet.tsx setPending": [3, "once a build waits only Looks right is offered; a letter typed gives undefined, as the drawing does"],
  "features/capture/CaptureSheet.tsx setText": [3, "change() always draws the page, with its new lists"],
  "features/log/LogLists.tsx setAll": [1, "the button gives the other of the two, and the reset asks the state itself"],
  "features/log/QuickLog.tsx setSettled": [1, "the reset asks the state itself, so an old one is set again before it is shown"],
  "features/log/useWrapOpen.ts setOpenFor": [1, "a new object each time, with the link it belongs to"],
};

test("S-880: no setter called while drawing is also called from elsewhere, but those known to be safe", () => {
  const found = new Map(settersWhileDrawing().map((x) => [`${x.at} ${x.name}`, x]));
  for (const [key, x] of found) {
    assert.ok(SAFE[key], `${x.at}:${x.drawing.join(", ")}: ${x.name} is called while drawing, and from ${x.elsewhere} other places. A value given twice there can come back over it.`);
    assert.equal(x.elsewhere, SAFE[key][0], `${key}: called from another number of places than when it was found safe (${SAFE[key][1]})`);
  }
  assert.deepEqual(Object.keys(SAFE).filter((k) => !found.has(k)), [], "gone from the code: take it out of the list");
});

test("S-880: the guard sees the shapes this fault had, and those it could take", () => {
  const seen = (body: string, more = "") =>
    settersWhileDrawing([{ file: "features/A.tsx", text: `function Page({ now, onDay }) { const [was, setWas] = useState(now); const [x, setX] = useState(0); ${body} }\n${more}` }]).map((s) => `${s.name} ${s.elsewhere}`);
  const event = "return <Button onPress={() => setX(1)} />;";
  assert.deepEqual(seen(`if (was !== now) { setWas(now); setX(0); } ${event}`), ["setX 1"], "as in S-878");
  assert.deepEqual(seen(`const back = () => setX(0); if (was !== now) back(); return <Button onPress={back} />;`), ["setX 1"], "a helper called in both");
  assert.deepEqual(seen(`const back = () => setX(0); if (was !== now) back(); ${event}`), ["setX 1"], "a helper called while drawing");
  assert.deepEqual(seen(`useMemo(() => setX(0), [now]); ${event}`), ["setX 1"], "in useMemo");
  assert.deepEqual(seen(`[1].forEach(() => setX(0)); ${event}`), ["setX 1"], "in forEach");
  assert.deepEqual(seen(`const [, setY] = React.useReducer<number>(f, 0); setY(1); return <Button onPress={setY} />;`), ["setY 1"], "useReducer, given as it is");
  const hook = "export function useDay() { const [d, setD] = useState(); const pick = (day) => setD(day); return { d, pick }; }";
  const over = "export const useDays = () => { const { pick } = useDay(); return [1, pick]; };";
  assert.deepEqual(seen("const { pick } = useDay(); if (was !== now) pick(now); return <Row onPress={() => pick(1)} />;", hook), ["pick 1"], "as in S-880's day");
  assert.deepEqual(seen("const [, choose] = useDays(); if (was !== now) choose(now); return <Row onPress={() => choose(1)} />;", over + hook), ["choose 1"], "a hook over a hook");
  assert.deepEqual(seen("const day = useDay(); if (was !== now) day.pick(now); return <Row />;", hook), ["day.pick 0"], "by the hook's own object");
  assert.deepEqual(seen("if (was !== now) onDay(now); return <Row />;"), ["onDay 0"], "a parent's");
  // No fault: set only while drawing, or only elsewhere.
  assert.deepEqual(seen(`if (was !== now) setWas(now); ${event}`), []);
  assert.deepEqual(seen(`useEffect(() => { setX(0); }, [now]); const d = useDay(); return <Row title={d.d} onPress={() => { setX(2); d.pick(1); onDay(1); }} />;`, hook), []);
});
