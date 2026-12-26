/**
 * S-419 to S-424, S-257, S-474, S-623, S-121: at the largest text no word breaks inside itself where the page has room for
 * it. Drawn from each file's own code, with no layout: scripts/dynamic-type-check.js --app-scale and scripts/surface-budget.js
 * --ax5 measure the words on the web export. S-437, S-438, S-441, S-462, S-463: the messages and taps found with them.
 * Synthetic data only.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { AX1 } from "../constants/theme";
import { textWidthEstimate, titleFitCap, wordFitCap } from "../content/toolLive";
import { tickKey, ticksOf } from "../utils/crisisSteps";
import * as highlight from "../utils/highlight";
import * as flowModel from "../components/flow/model";
import { factsLine } from "../features/log/logListsModel";
import type { ProcedureCase } from "../content/acgme/caseModel";
import { Disk } from "./helpers/iosStorage";
import { appStores, screen, textIn, textSize } from "./helpers/screen";
import { fileText } from "./helpers/source";

const AX5 = 3.571, PAGE = 375;
/** A file on one line, so a rewrapped line reads the same. */
const flatText = (file: string) => fileText(file).replace(/\s+/g, " ");
type Drawn = ReturnType<ReturnType<typeof screen>["draw"]>;
const has = (tree: Drawn, type: string) => tree.filter((n) => n.type === type);
const app = (t: TestContext) => appStores(t, new Disk()).data;
/** Draws at a text size, and puts the default one back. */
const at = <T,>(scale: number, f: () => T): T => {
  textSize.scale = scale;
  try {
    return f();
  } finally {
    textSize.scale = 1;
  }
};
const cap = (scale: number | undefined) => ({ cap: scale });
const colours: any = new Proxy({}, { get: (_, k) => (typeof k === "string" ? colours : undefined) });
const UI = { usePageWidth: () => PAGE, useTheme: () => colours, useGlove: () => false, useRoleProps: () => ({}), PressableScale: "PressableScale" };
const TXT = { capAt: cap };

const card = (t: TestContext) => screen("components/flow/CaseCard.tsx", app(t), {
  "components/ui": UI, "components/ui/Txt": TXT, "components/flow/model": flowModel, "components/ui/Row": { ACCESSIBILITY_SCALE: 1.35 },
});
const CASE = { done: 0, total: 0, stage: "toFinish", onPress() {} };

test("S-623: a case card's title grows no more than its longest word has room for, from AX1; below that it is as it was", (t) => {
  const of = (scale: number, title: string) => at(scale, () => card(t).draw("CaseCard", { ...CASE, title })).find((n) => n.type === "Text" && textIn(n) === title)!.props;
  for (const title of ["Thyroidectomy", "Mastectomy", "Tonsillectomy", "Laparoscopic cholecystectomy"]) {
    const { cap: most } = of(AX5, title);
    const word = title.split(" ").at(-1)!;
    assert.ok(textWidthEstimate(word, 17) * most <= PAGE - 58, `${title} fits at ${most}`);
    assert.equal(of(1, title).cap, undefined, title);
  }
});

test("S-623, S-424, S-257: a title with a very long word is still drawn larger than at the default text size", (t) => {
  const word = "Esophagogastroduodenoscopy";
  assert.equal(at(AX5, () => card(t).draw("CaseCard", { ...CASE, title: word })).find((n) => n.type === "Text" && textIn(n) === word)!.props.cap, AX1);
  assert.deepEqual([titleFitCap("Tonsillectomy", PAGE - 58, 17), titleFitCap("", PAGE, 17), titleFitCap("Hernia", 0, 17)], [wordFitCap(["Tonsillectomy"], PAGE - 58, 17), undefined, undefined]);
  for (const f of ["app/(tabs)/or/crisis/[protocolId].tsx", "components/ui/clinical.tsx", "components/ui/Row.tsx", "app/(tabs)/or/tools.tsx"]) {
    assert.match(fileText(f), /titleFitCap\(/, f);
    assert.doesNotMatch(fileText(f), /wordFitCap\(/, f);
  }
});

test("S-421: at large text what a case needs, and the checklist's next line, are read to their end", (t) => {
  const lines = (scale: number) => at(scale, () => card(t).draw("CaseCard", { ...CASE, title: "Hernia", owed: ["anesthesia type"] })).find((n) => n.type === "Text" && /^Needs/.test(textIn(n)))!.props.numberOfLines;
  assert.deepEqual([lines(1), lines(1.353), lines(AX5)], [1, undefined, undefined]);
  assert.match(flatText("components/flow/ChecklistSection.tsx"), /numberOfLines=\{stacked \? undefined : 1\}/);
});

test("S-462: a sideways swipe on a case card is not a tap; a tap, a scroll's end and VoiceOver's press are as before", (t) => {
  let opened = 0;
  const tree = card(t).draw("CaseCard", { ...CASE, title: "Hernia", onPress: () => opened++ });
  const { onPressIn, onPress } = has(tree, "PressableScale")[0].props;
  const press = (x: number, y: number) => (onPressIn?.({ nativeEvent: { pageX: 300, pageY: 200 } }), onPress({ nativeEvent: { pageX: x, pageY: y } }));
  press(180, 205);
  press(420, 200);
  assert.equal(opened, 0, "a swipe either way");
  press(306, 203);
  assert.equal(opened, 1, "a finger that shook");
  onPress({ nativeEvent: {} });
  assert.equal(opened, 2, "no touch before it: VoiceOver");
  onPressIn({ nativeEvent: {} });
  onPress({ nativeEvent: {} });
  assert.equal(opened, 3, "Enter on a keyboard: a press with no place on the screen");
});

test("S-419: the technique buttons say the full type; where a third is too narrow for a word they take their own width", (t) => {
  const draw = (scale: number) => at(scale, () => screen("features/TechniqueChips.tsx", app(t)).draw("default", { value: [], onChange() {} }));
  assert.deepEqual(has(draw(1), "Button").map((b) => b.props.label), [
    "Technique: General", "Technique: MAC, MAC / sedation", "Technique: Spinal", "Technique: Epidural", "Technique: CSE, Combined spinal-epidural",
    "Technique: Block, Peripheral nerve block, single shot", "Technique: Block catheter, Peripheral nerve block, continuous",
  ]);
  const basis = (scale: number) => new Set(draw(scale).flatMap((n) => (n.props.style?.minWidth === "30%" ? [n.props.style.width] : [])));
  assert.deepEqual([basis(1), basis(1.353), basis(AX5)], [new Set([0]), new Set([undefined]), new Set([undefined])]);
});

test("S-420: what a fold opens stands right under its own row, before the rows that follow it", (t) => {
  const list = screen("features/case/Details.tsx", app(t));
  const props = {
    actions: [],
    folds: ["First", "Second"].map((title) => ({ title, content: { type: "Content", props: { of: title } } })),
    rows: [{ row: { type: "Row", props: { title: "Last" }, key: "last" } }],
  };
  const order = () => {
    const tree = list.draw("ActionList", props);
    return tree.flatMap((n) => (n.type === "Row" ? [n.props.title] : n.type === "View" && n.props.style?.display ? [`<${n.props.style.display}>`] : []));
  };
  assert.deepEqual(order(), ["First", "Second", "Last"]);
  const tap = () => list.draw("ActionList", props).find((n) => n.props.title === "First")!.props.onPress();
  tap();
  assert.deepEqual(order(), ["First", "<flex>", "Second", "Last"]);
  tap();
  assert.deepEqual(order(), ["First", "Second", "Last", "<none>"], "a closed one stays mounted, so what was typed in it stays");
});

test("S-424, S-257, S-474: from AX1 the shield, the tick and the panel's icon stand above the words, not beside them", () => {
  const step = flatText("app/(tabs)/or/crisis/[protocolId].tsx");
  assert.match(step, /<View style=\{stacked \? \{ gap: 8 \} : \{ flexDirection: "row", alignItems: "center", gap: 12 \}\}>/);
  // C2.1 (T-C2.1), table procedure: was `const stacked = useWindowDimensions().fontScale >= AX1;`; the head's icon also reads the scale.
  // C2.3 (T-C2.3), table procedure: was the icon in its tone's ink, over the title only when stacked; the one mark is over the title
  // when stacked, on its first line when not, and slate takes the text's ink.
  assert.match(flatText("components/ui/clinical.tsx"), /const \{ fontScale \} = useWindowDimensions\(\); const stacked = fontScale >= AX1;[^]*?const mark = <Icon name=\{icon\} color=\{tone === "slate" \? t\.text : t\.tones\[tone\]\.ink\} scale=\{fontScale\} \/>;[^]*?\{stacked \? null : <View style=\{firstLine\}>\{mark\}<\/View>\}[^]*?\{stacked \? mark : null\}/);
  assert.match(flatText("components/flow/TodoItem.tsx"), /const stacked = [^;]*>= AX1;/);
  assert.match(flatText("components/ui/Check.tsx"), /stacked && \{ flexDirection: "column", alignItems: "flex-start" \}/);
  // The dose's room is the column that is there, so "min" is not cut at 1.353 on a 320 pt phone.
  assert.match(flatText("features/CaseChecklist.tsx"), /usePageWidth\(\) - 72 - checkSide\(useWindowDimensions\(\)\.fontScale\)/);
});

test("S-474: a number wider than a checklist's words' width draws its line smaller, so it is not cut; others are as they were", (t) => {
  const line = (text: string, column?: number) =>
    screen("features/CaseChecklist.tsx", app(t), {
      "utils/highlight": highlight, "content/toolLive": { wordFitCap }, "components/ui/Txt": TXT,
      "components/ui": { ...UI, useDoseRoom: () => ({ line: 200, numberSize: 16, unitSize: 16, scale: AX5 }), drawnUnit: (u: string) => u },
    }).draw("Highlighted", { text, tone: "teal", column }).find((n) => n.type === "Text" && n.props.style?.fontSize)!.props;
  const { cap: most } = line("Platelets can rise above 1,000,000/µL", 248);
  assert.ok(most > 1 && most < AX5 && textWidthEstimate("1,000,000", 16) * most <= 248, String(most));
  assert.ok(line("Fentanyl 50 mcg", 248).cap > AX5);
  assert.deepEqual([line("No number here", 248).cap, line("1,000,000 units").cap], [undefined, undefined]);
});

test("S-121: Today's full-width buttons keep each word whole", () => {
  const today = flatText("app/(tabs)/today/index.tsx");
  assert.match(today, /title="Preferences, backups & about" plain textMaxScale=\{wholeWords\("Preferences,"\)\}/);
  assert.match(today, /title=\{repeat\.title\} label=\{repeat\.label\} textMaxScale=\{wholeWords\(repeat\.title\)\}/);
  // The hook runs on every draw: called after RepeatLast's early return it blanked Today's lower half.
  assert.match(today, /function RepeatLast\(\) \{ const wholeWords = useWholeWords\(\);/);
});

const quick = (t: TestContext, q: object, scale = 1) =>
  at(scale, () => {
    const s = screen("features/log/QuickLog.tsx", app(t), {
      "features/log/quickLogState": { useQuickLogState: () => ({ acgme: true, cases: [], savedAll: [], error: null, failure: "", note: "", saved: null, removed: null, draft: null, toConfirm: [], close: { saved: () => {}, removed: () => {}, note: () => {} }, ...q }) },
      "features/log/logListsModel": { cardTitle: () => "Hernia" },
      "features/log/receiptModel": { receiptUndo: () => true },
      "components/ui/Row": { ACCESSIBILITY_SCALE: 1.35 },
    });
    s.draw("QuickLogProvider", { children: null });
    return { footer: s.draw("LogFooter", { children: null }), page: s.draw("default") };
  });

test("S-438: a log the phone could not read is said by the storage notice alone; the footer holds only what a tap was refused", (t) => {
  const raw = "Expected property name or '}' in JSON at position 1";
  const { footer, page } = quick(t, { error: raw });
  assert.equal(has([...footer, ...page], "Notice").length, 0);
  assert.doesNotMatch(flatText("app/(tabs)/log/index.tsx"), /<Notice/);
  assert.deepEqual(has(quick(t, { error: raw, failure: "This phone did not save the change." }).footer, "Notice").map(textIn), ["This phone did not save the change."]);
  // The sheet over the page still says why nothing can be saved, in words.
  assert.match(flatText("features/log/QuickLog.tsx"), /failure=\{q\.failure \|\| \(q\.error \? "Gas could not read your case log, so this case cannot be saved\." : ""\)\}/);
});

test("S-437: only the message is pinned, with Undo and a way to close it; what the case counts toward is over the lists", (t) => {
  const saved = { caseId: "G-AAAA1" }, closed: string[] = [];
  const close = { saved: () => closed.push("saved"), removed: () => closed.push("removed"), note: () => closed.push("note") };
  const { footer, page } = quick(t, { saved, savedAll: [saved], close });
  assert.deepEqual([...has(footer, "Receipt"), ...has(page, "Receipt")].map((r) => r.props.part), ["message", "rest"]);
  has(footer, "Receipt")[0].props.onClose();
  const entry = { case: { caseId: "G-AAAA2" } };
  has(quick(t, { removed: { entry, undo() {}, over: null }, close }).footer, "Toast")[0].props.onClose();
  has(quick(t, { note: "Template saved", close }).footer, "Toast")[0].props.onClose();
  assert.deepEqual(closed, ["saved", "removed", "note"]);
});

test("S-437: at the largest text a refused change is said in the footer and its reason waits over the lists; the page stays where it is", (t) => {
  const { footer, page } = quick(t, { failure: "The whole reason." }, AX5);
  assert.deepEqual([has(footer, "Notice").map(textIn), has(page, "Notice").map(textIn)], [["Not saved."], ["The whole reason."]]);
  assert.equal(has(page, "Refused").length, 0, "Refused scrolls the page to itself");
});

test("S-437: what appears over the lists after a refused change does not move the row under the finger", (t) => {
  const log = screen("app/(tabs)/log/index.tsx", app(t), { "content/onboarding": { logView: () => ({ title: "Log", acgme: true }) } }).draw();
  // Screen's own prop (S-529): iOS then keeps in place what is in view. The browser does it by itself.
  assert.equal(has(log, "Screen")[0].props.steady, true);
});

test("S-437: the message's cross; a toast without onClose is as it was", (t) => {
  const native = { Animated: { Value: class { setValue() {} }, View: "AnimatedView" }, Platform: { OS: "web" }, AccessibilityInfo: {}, Text: "Text", View: "View", useWindowDimensions: () => ({ width: 375, height: 667, fontScale: 1 }) };
  const draw = (props: object) => screen("components/ui/Toast.tsx", app(t), { "react-native": native }).draw("Toast", { message: "Saved", ...props });
  let closed = 0;
  const cross = draw({ onUndo() {}, onClose: () => closed++ }).find((n) => n.props.accessibilityLabel === "Close this message")!;
  cross.props.onPress();
  assert.equal(closed, 1);
  assert.equal(draw({ onUndo() {} }).filter((n) => n.type === "PressableScale").length, 1);
});

test("S-437: after two deletes the last one's Undo shows, and once it is used the one before", () => {
  const state = flatText("features/log/quickLogState.ts");
  assert.match(state, /removed: removed\.findLast\(\(r\) => trash\.includes\(r\.entry\)\) \?\? null,/);
  assert.match(state, /setRemoved\(\(v\) => \[\.\.\.v, \{ entry, undo, over: saved \}\]\)/);
});

test("S-441: the message of a ticked line waits until the ticking has stopped; one already there changes at once", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const s = screen("features/case/usePageState.ts", app(t));
  let api!: ReturnType<typeof import("../features/case/usePageState")["useFeedback"]>;
  s.module.probe = () => void (api = s.module.useFeedback());
  const now = () => (s.draw("probe"), api);
  for (const line of ["one", "two", "three"]) {
    now().say(line, undefined, true);
    t.mock.timers.tick(700);
    assert.equal(now().text, "", `${line}: nothing under the finger yet`);
  }
  t.mock.timers.tick(900);
  assert.equal(now().text, "three");
  now().say("four", undefined, true);
  assert.equal(now().text, "four");
  now().say("five");
  assert.equal(now().text, "five", "any other message comes at once");
  now().hush();
  now().say("six", undefined, true);
  now().hush();
  t.mock.timers.tick(5000);
  assert.equal(now().text, "", "leaving the stage takes a waiting one too");
  assert.match(flatText("features/CaseSections.tsx"), /tickedNote\(ticked\.text\), undo, true\);/);
});

test("S-462: an import row says that its ASA class and age are not in the list, and its day in words", () => {
  const c = { kind: "procedure", caseId: "G-AAAA1", date: "2026-12-18", procedure: "Hernia repair", anesthesia: ["General"], attending: "Attending A", site: "Main OR", reconcile: [] } as unknown as ProcedureCase;
  assert.equal(factsLine({ ...c, asa: 0, ageBand: "" } as unknown as ProcedureCase, "2026-12-24"), "Fri 18 Dec · age band to set · ASA class to set · General · Attending A · Main OR");
  assert.doesNotMatch(factsLine({ ...c, asa: 2, ageBand: "12 to <65 years" } as ProcedureCase, "2026-12-24"), /to set/);
  assert.doesNotMatch(factsLine({ ...c, asa: 0, ageBand: "" } as unknown as ProcedureCase, "2026-12-24", false), /to set/, "a row that is not added owes nothing");
});

test("S-462: the pasted list's field brings its Read the list button into view with it", () => {
  assert.match(flatText("features/CaseImport.tsx"), /<View ref=\{paste\} [^>]*> <Field label=\{PASTE\} inputRef=\{field\}[\s\S]*?onFocus=\{\(\) => showTogether\(field\.current\?\.parentElement \?\? null, paste\.current\)\}[\s\S]*?title="Read the list"[\s\S]*?<\/View>/);
});

test("S-463: a refused tick is said under its own step until that step is saved; no other step's tick or refusal takes it away", async (t) => {
  const { crisisStore } = app(t);
  await crisisStore.load();
  let refuse = "First reason.";
  const save = crisisStore.update.bind(crisisStore);
  t.mock.method(crisisStore, "update", ((f: Parameters<typeof save>[0]) => (refuse ? Promise.reject(new Error(refuse)) : save(f))) as typeof save);
  const page = screen("app/(tabs)/or/crisis/[protocolId].tsx", { crisisStore, preferencesStore: { snapshot: () => ({ data: {}, loaded: true }) } } as never, {
    "expo-router": { useLocalSearchParams: () => ({ protocolId: "mh" }), Redirect: "Redirect" },
    "features/useSeenAt": { useSeenAt: () => Date.now() },
    "expo-clipboard": { setStringAsync: () => Promise.reject(new Error("no")) },
  });
  /** What each step says, by its number; 0 is the footer (S-730). */
  const said = () => {
    const out: Record<number, string> = {};
    let step = 0;
    for (const n of page.draw()) {
      const own = /^(\d+)\. .*: Action acknowledged/.exec(n.props.spoken ?? "");
      if (n.type === "ScreenFooter") step = 0;
      if (own) step = Number(own[1]);
      else if (n.type === "Notice" && n.props.error) out[step] = textIn(n);
    }
    return out;
  };
  const settle = () => new Promise((r) => setTimeout(r, 5));
  const tick = async (step: number) => {
    page.draw().find((n) => n.props.spoken?.startsWith(`${step}. `))!.props.onPress();
    await settle();
    return said();
  };
  assert.deepEqual(said(), {});
  assert.deepEqual(await tick(2), { 2: "First reason." });
  refuse = "Second reason.";
  assert.deepEqual(await tick(3), { 2: "First reason.", 3: "Second reason." });
  refuse = "";
  assert.deepEqual(await tick(4), { 2: "First reason.", 3: "Second reason." }, "another step's save takes neither away");
  page.draw().find((n) => n.props.title === "Copy summary")!.props.onPress();
  await settle();
  assert.deepEqual(said(), { 0: "This device did not copy the summary.", 2: "First reason.", 3: "Second reason." });
  assert.deepEqual(Object.keys(await tick(2)), ["0", "3"], "its own save does");
});

test("S-463: a tick keeps its time after the phone's clock was set back; an earlier event's is still not shown", () => {
  const start = 1_800_000_000_000, session = { protocol: "mh", startedAt: start, checked: ["1", "2"] };
  const kept = new Map([[tickKey(start, "2"), start - 3_600_000], [tickKey(start - 9e7, "1"), start - 9e7]]);
  assert.deepEqual([...ticksOf(session, kept)], [["2", start - 3_600_000]]);
});

test("S-463: the 2.0 page's footer too says that an earlier event's ticks are not shown; Active events is right under the chip", (t) => {
  const row = screen("features/EarlierEvent.tsx", app(t)).draw("EarlierEvent", { footer: true, event: { protocol: "mh", startedAt: 1, checked: ["1"] }, onResume: async () => {} });
  assert.ok(row.some((n) => n.type === "Text" && textIn(n) === "Its ticks are not shown."));
  const or = fileText("app/(tabs)/or/index.tsx");
  const bare = or.slice(or.indexOf('<Screen title="In the OR"'));
  assert.ok(bare.indexOf("{activeEvents}") > 0 && bare.indexOf("{activeEvents}") < bare.indexOf("Start a case (plan"));
});
