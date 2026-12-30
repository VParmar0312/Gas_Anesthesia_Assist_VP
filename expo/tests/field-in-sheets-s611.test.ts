import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { newCase, type GasCase } from "../content/caseWorkspace";
import { toolDefinitions } from "../content/tools";
import { row } from "./helpers/cases";
import { Disk } from "./helpers/iosStorage";
import { BAR, common, FOOT, KEYBOARD, phone } from "./helpers/keyboardPhone";
import { appStores, DRAWN, nodes, press, screen, textIn } from "./helpers/screen";

/**
 * S-611, S-612: in each sheet Gas draws, and on the v1.0.0 pages, the field being typed in stands above the keyboard with
 * its label, and the pinned button right above it. The screens, the sheet, the fields and the scrolling are the app's own;
 * the phone gives them their places (helpers/keyboardPhone.ts). Synthetic data only.
 */
type Tree = ReturnType<typeof nodes>;
type Options = { os?: string; reduced?: boolean; height?: number; bottom?: number; keyboard?: number };
/** An iPhone with a home indicator, and its keyboard. */
const PRO = { height: 874, bottom: 34, keyboard: 336 };
type Data = ReturnType<typeof appStores>["data"];
/**
 * `top`: where the scroll area starts; `sheet`: where the page or sheet itself does; `foot`: a pinned button's height;
 * `first`: how far down the first field is.
 */
type Frame = { sheet: number; top: number; foot: number; first?: number };
const DRAWER: Frame = { sheet: 0, top: 80, foot: 90 };
const TODAY = "2026-12-23";
const MARGIN = 8;
/** What a sheet keeps under its last field, the least of any (CaseEditorSheet: space.lg and space.md). */
const TAIL = 28;
/** What a slider's card has under its number. */
const CARD = 48;
/** The scroll comes two frames into the keyboard's 250 ms, when iOS has taken the scroll view this much of the way. */
const TAKEN = 33 / 250;

const REAL = {
  "components/ui": DRAWN, "components/ui/Field": DRAWN, "components/ui/AdaptiveSlider": DRAWN, "features/CaseEditorSheet": DRAWN,
  "features/KeyboardDone": DRAWN, "features/NumberFields": DRAWN, "features/V1Scroll": DRAWN,
};
const isInput = (n: { props: any }) => !!n.props.onChangeText && !!n.props.accessibilityLabel;
/** What is in an element, without drawing its parts again. */
const inside = (n: { props: any }) => nodes(n.props.children, (_part, props) => (props as { children?: unknown }).children);
const isScroll = (n: { type: unknown; props: any }) => n.type === "ScrollView" && !n.props.horizontal;

async function stores(t: TestContext) {
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  return data;
}

/** One of the app's screens on the phone. Its fields stand 150 points apart, each 50 tall or 110 for several lines. */
function onPhone(t: TestContext, data: Data, frame: Frame, file: string, part: string, props: object, modules: object, options: Options = {}) {
  const p = phone(t, options);
  const { bottom = 0, height: tall = FOOT, keyboard: usual = KEYBOARD } = options;
  const places = new Map<string, { top: number; height: number; error: number }>();
  const inputs = new Map<string, any>();
  let tree: Tree = [];
  let keyboard = 0;
  const offsetOf = (top: number) => p.view.top - p.view.offset + top;
  const lay = (drawn: Tree) => {
    const area = drawn.find(isScroll);
    if (!area) return;
    if (area.props.ref) area.props.ref.current = p.scroll;
    drawn.slice(drawn.indexOf(area)).filter(isInput).forEach((n, i) => {
      const label = n.props.accessibilityLabel as string;
      if (!places.has(label)) places.set(label, { top: (frame.first ?? 200) + 150 * i, height: n.props.multiline ? 110 : 50, error: 0 });
      const at = () => places.get(label)!;
      const box = drawn.find((x) => x.type === "View" && x.props.ref && [x.props.children].flat(3).some((c: any) => c?.props?.ref === n.props.ref))!;
      // A slider's label is the page's own, in the card around it; a Field draws its label.
      const slider = n.props.inputMode === "decimal";
      const card = p.node(() => ({ top: offsetOf(at().top - 40), height: 40 + at().height + at().error + CARD }), p.content);
      box.props.ref.current ??= slider
        ? p.node(() => ({ top: offsetOf(at().top), height: at().height + at().error }), p.node(() => ({ top: 0, height: 0 }), card))
        : p.node(() => ({ top: offsetOf(at().top - 28), height: 28 + at().height }), p.content);
      n.props.ref.current ??= p.node(() => ({ top: offsetOf(at().top), height: at().height }), box.props.ref.current, "RN:TextInput", {
        focus: () => focus(label),
        compareDocumentPosition: (other: any) => (other.order > i ? 4 : 2),
        order: i,
      });
      inputs.set(label, n.props.ref.current);
    });
  };
  const s = screen(file, data, {
    ...common(options.reduced, bottom), "react-native": p.native, ...REAL,
    "services/useServiceDay": { useLocalDay: () => TODAY },
    "expo-router": { useRouter: () => ({ canGoBack: () => true, push: () => {} }), usePreventRemove: () => () => {}, useNavigation: () => ({ setOptions: () => {} }), useFocusEffect: () => {}, useIsFocused: () => true, useLocalSearchParams: () => ({}) },
    "expo-router/react-navigation": { HeaderHeightContext: { value: BAR } },
    ...modules,
  }, lay);
  const area = () => tree.find(isScroll)!.props;
  /** Where React Native's KeyboardAvoidingView ends, worked out as it does: in its parent, with the offset it is given. */
  const avoider = () => tree.find((n) => n.type === "KeyboardAvoidingView" && n.props.behavior === "padding");
  const floor = () => {
    const own = tall - bottom - frame.sheet, view = avoider();
    const pad = view && keyboard ? Math.max(0, own - (tall - keyboard - (view.props.keyboardVerticalOffset ?? 0))) : 0;
    return tall - bottom - pad;
  };
  /** A button in the frame and not in what scrolls. */
  const pinned = () => {
    const all = inside(tree.find((n) => n.type === "KeyboardAvoidingView") ?? { props: {} });
    const scrolled = new Set(inside(all.find(isScroll) ?? { props: {} }).map((n) => n.props.title));
    const after = all.slice(all.findIndex(isScroll));
    return after.map((n) => n.props.title).find((title) => title && !scrolled.has(title)) as string | undefined;
  };
  /** The page ends under its last field, and the button that is not pinned. */
  const ends = () => {
    const bottoms = tree.filter(isInput).map((n) => {
      const { top, height, error } = places.get(n.props.accessibilityLabel)!;
      return top + height + error + (n.props.inputMode === "decimal" ? CARD : 0);
    });
    p.ios.content = Math.max(...bottoms) + TAIL + (pinned() ? 0 : frame.foot);
  };
  /** The scroll view is as tall as it will be. A scroll went no further than the page's end, so no blank is left under it. */
  const settled = (scrolled: number) => {
    p.ios.height = p.view.foot - p.view.top;
    const end = Math.max(0, p.ios.content - p.ios.height);
    if (p.scrolls.length > scrolled) assert.ok(p.view.offset <= end, `scrolled to ${p.view.offset}, the page ends at ${end}`);
    p.view.offset = Math.min(p.view.offset, end);
  };
  const draw = () => {
    tree = s.draw(part, props);
    if (!tree.some(isScroll)) return tree;
    tree.find((n) => n.type === "SafeAreaView")?.props.onLayout?.({ nativeEvent: { layout: { y: 0, height: tall - frame.sheet } } });
    tree = s.draw(part, props);
    // The drawn sheet lays itself out for the room it has, under the status bar.
    tree.find((n) => n.type === "View" && n.props.onLayout && n.props.style?.justifyContent === "flex-end")?.props.onLayout({ nativeEvent: { layout: { width: 375, height: floor() - 20 } } });
    tree = s.draw(part, props);
    Object.assign(p.view, { top: frame.top, foot: floor() - (pinned() ? frame.foot : 0) });
    ends();
    p.ios.past = !!area().scrollToOverflowEnabled;
    const height = p.view.foot - p.view.top, scrolled = p.scrolls.length;
    p.ios.height += (height - p.ios.height) * TAKEN;
    area().onLayout?.({ nativeEvent: { layout: { y: 0, height } } });
    p.flush();
    settled(scrolled);
    return tree;
  };
  function focus(label: string, tapped?: number) {
    const input = inputs.get(label);
    assert.ok(input, `${label} is one of ${[...inputs.keys()].join(", ")}`);
    if (tapped !== undefined) area().onTouchStart?.({ target: input, nativeEvent: { locationY: tapped } });
    p.focus(input);
    const scrolled = p.scrolls.length;
    tree.find((n) => isInput(n) && n.props.accessibilityLabel === label)!.props.onFocus?.();
    area().onFocus?.({ target: input });
    p.flush();
    settled(scrolled);
  }
  draw();
  return {
    ...p, draw, focus, tree: () => tree, floor, pinned, tall, bottom, usual,
    labels: () => [...inputs.keys()],
    settle: () => (p.flush(), p.scrolls.splice(0)),
    keyboard: (height: number) => {
      keyboard = height;
      p.setKeyboard(height);
      draw();
    },
    change: (label: string, change: { grow?: number; error?: number }) => {
      const at = places.get(label)!;
      at.height += change.grow ?? 0;
      at.error = change.error ?? at.error;
      ends();
      const scrolled = p.scrolls.length;
      area().onContentSizeChange?.(335, p.ios.content);
      p.flush();
      settled(scrolled);
    },
    drag: (to: number) => {
      area().onScrollBeginDrag?.({});
      p.view.offset = to;
    },
    /** Whole, with its label (and the reason under it), between the top of the scroll area and what is pinned under it. */
    inView: (label: string) => {
      const { top, height, error } = places.get(label)!;
      const slider = tree.some((n) => isInput(n) && n.props.inputMode === "decimal");
      const box = [offsetOf(top - (slider ? 40 : 28)), offsetOf(top + height + error)];
      const band = [p.view.top + MARGIN, Math.min(p.view.foot, tall - keyboard) - MARGIN];
      assert.ok(box[0] >= band[0] && box[1] <= band[1], `${label}: ${box.join(" to ")}, not in ${band.join(" to ")}`);
    },
    inputEnd: (label: string) => offsetOf(places.get(label)!.top + places.get(label)!.height),
    /** The bar over the number pad for this field. */
    next: (label: string) => {
      const id = tree.find((n) => isInput(n) && n.props.accessibilityLabel === label)!.props.inputAccessoryViewID;
      const bar = tree.find((n) => n.type === "InputAccessoryView" && n.props.nativeID === id)!;
      return inside(bar).find((n) => n.props.title === "Next")?.props.onPress as (() => void) | undefined;
    },
  };
}
type Phone = ReturnType<typeof onPhone>;

/** The page or sheet ends at the keyboard; `button` is pinned there. */
function endsAtKeyboard(p: Phone, height: number, button?: string) {
  assert.equal(p.floor(), p.tall - height, "right above the keyboard, no gap");
  assert.ok(inside(p.tree().find((n) => n.type === "KeyboardAvoidingView")!).some(isScroll));
  assert.equal(p.pinned(), button);
}

/**
 * Every field: tapped with no keyboard yet, then with it up, one after another, down and back up. `button`: the pinned one,
 * with the keyboard up too, on the smallest phone as well (T-C3.6a, content/editorLayout.ts).
 */
function everyField(p: Phone, button?: string) {
  const labels = p.labels(), last = labels.at(-1)!;
  assert.equal(p.pinned(), button);
  p.focus(last);
  p.keyboard(p.usual);
  endsAtKeyboard(p, p.usual, button);
  p.inView(last);
  for (const label of [...labels, ...labels.slice().reverse()]) {
    p.focus(label);
    p.inView(label);
  }
  p.focus(last);
  p.settle();
  // The keyboard goes: the frame is whole again and Gas scrolls nothing (at the end of a page iOS draws it back to its end).
  p.keyboard(0);
  assert.equal(p.floor(), p.tall - p.bottom);
  assert.equal(p.pinned(), button);
  assert.deepEqual(p.settle(), []);
  // A hardware keyboard: only the Done bar.
  p.keyboard(57);
  endsAtKeyboard(p, 57, button);
  p.inView(last);
}
/** A field of several lines keeps the line typed on, its last, in view as it grows. */
function growing(p: Phone, label: string) {
  p.keyboard(p.usual);
  p.focus(label, 20);
  p.settle();
  p.change(label, { grow: 60 });
  p.inView(label);
  p.change(label, { grow: 900 });
  const end = () => p.inputEnd(label);
  assert.equal(end(), p.view.foot - MARGIN);
  p.change(label, { grow: 20 });
  assert.equal(end(), p.view.foot - MARGIN);
}

const quickLog = {
  draft: row("G-7K3Q1", TODAY, { site: "", attending: "" }), cases: [], today: TODAY, editing: false, acgme: false, busy: false, dirty: true,
  teamOnCard: true, wordsOpen: true, failure: "", set: () => {}, onCancel: () => {}, onSave: () => {},
};
const openQuickLog = async (t: TestContext, options?: Options) =>
  onPhone(t, await stores(t), DRAWER, "features/log/QuickLogSheet.tsx", "QuickLogSheet", quickLog, {}, options);
const NOTE = "Private note (never sent; no patient identifiers)";

for (const pro of [false, true])
  test(`S-611: quick log on ${pro ? "a phone with a home indicator, Save right above the keyboard" : "the iPhone SE"}: every field comes up over the keyboard`, async (t) => {
    const p = await openQuickLog(t, pro ? PRO : {});
    assert.equal(p.labels().length, 5);
    // C3.6a (T-C3.6), table procedure: was `pro && …`: on the SE the button left for the end of the sheet as the keyboard came up.
    everyField(p, "Save and finish later");
    growing(p, NOTE);
  });

test("S-611: starting totals: every number, and Next brings the one after it", async (t) => {
  const p = onPhone(t, await stores(t), DRAWER, "features/log/StartingTotalsSheet.tsx", "StartingTotalsEntry", {}, { "content/shell": { nativeSheetOn: () => false } });
  press(p.tree(), "Start from your ACGME totals");
  p.draw();
  const [day, ...numbers] = p.labels();
  assert.match(day, /^Day ACGME showed these/);
  assert.equal(numbers.length, 15);
  // C3.6a (T-C3.6), table procedure: was `false` with the keyboard up, here and in the test below; it stays in view.
  everyField(p, "Save totals");
  p.keyboard(KEYBOARD);
  p.focus(numbers[0]);
  for (let i = 1; i < numbers.length; i++) {
    p.draw();
    p.next(numbers[i - 1])!();
    p.inView(numbers[i]);
  }
  assert.equal(p.next(numbers.at(-1)!), undefined, "the last has none");
});

test("S-611: what an attending asks for: the field comes up as the sheet opens, and grows above the keyboard", async (t) => {
  const afterLog = { subscribe: () => () => {}, snapshot: () => ({ caseId: "1", attending: "Attending A", text: "", open: true }), leave: () => {}, change: () => {} };
  const p = onPhone(t, await stores(t), DRAWER, "features/attending/AskAfterLog.tsx", "AskAfterLog", { caseId: "1" }, { "services/afterLog": { afterLog } });
  everyField(p, "Save preference");
  growing(p, "Something Attending A asks for");
});

test("S-611: a typed answer in the log flow", async (t) => {
  const data = await stores(t);
  const c: GasCase = newCase("1", row("G-7K3Q1", TODAY, { site: "", attending: "" }), "name", "synthetic", new Date(2026, 11, 23, 12));
  await data.workspaceStore.update(() => [c]);
  const p = onPhone(t, data, { ...DRAWER, foot: 0, first: 450 }, "features/LogFlow.tsx", "LogFlow", { c, acgme: true, onClose: () => {} }, {
    "components/flow": DRAWN, "components/flow/QuestionCard": DRAWN, "features/QuickLog": { localDate: () => TODAY },
  });
  assert.ok(p.labels().some((l) => /as on your ACGME list$/.test(l)), p.labels().join());
  everyField(p);
});

const TOOL = toolDefinitions.find((d) => d.id === "body")!;
test("S-611: a calculator opened in a case, and Next from one number to the next", async (t) => {
  const chip = { id: TOOL.id, name: "Body size", title: TOOL.title, reason: "setup", params: {} };
  const p = onPhone(t, await stores(t), { ...DRAWER, foot: 0 }, "features/CaseTools.tsx", "CaseTools", { tools: { row: [chip], more: 0 }, caseId: "1" }, {
    "features/ToolPanel": DRAWN, "features/AppLock": { GuardedModal: "GuardedModal", useLock: () => ({ locked: false }) },
  });
  p.tree().find((n) => n.type === "ToolChip")!.props.onPress();
  p.draw();
  const names = TOOL.fields.map((f) => `${f.label} in ${f.unit}`);
  assert.deepEqual(p.labels(), names);
  everyField(p);
  p.keyboard(KEYBOARD);
  p.focus(names[0]);
  p.draw();
  p.next(names[0])!();
  p.inView(names[1]);
});

for (const pro of [false, true])
  // C3.6c (T-C3.6), table procedure: was a page sheet with a bar and a scroll area of its own, 40 under the top. It is CaseEditorSheet
  // now, laid out as every drawn sheet; the page of its own on the iPhone scrolls as Start a case's does (keyboard-reveal-s138).
  test(`S-611: the first-run sheet ${pro ? "over a home indicator" : "on the iPhone SE"}`, async (t) => {
    const data = await stores(t);
    await data.acgmeCaseStore.update(() => [{ ...row("G-22222"), sample: true }]);
    await data.preferencesStore.update((v) => ({ ...v, role: "resident" as const }));
    const p = onPhone(t, data, DRAWER, "features/welcome/FirstRunSheet.tsx", "FirstRunSheet", {}, {
      "features/AppLock": { GuardedModal: "GuardedModal", Private: "Private", useLock: () => ({ locked: false }) }, "features/TrainingSetup": DRAWN, "content/shell": { nativeSheetOn: () => false },
    }, pro ? PRO : {});
    press(p.draw(), "Set up");
    press(p.draw(), "Enter the exact start date");
    p.draw();
    assert.deepEqual(p.labels(), ["Main site (optional)", "Usual attending (optional)", "Residency start (YYYY-MM-DD)"]);
    everyField(p, "Done");
  });

const PAGE: Frame = { sheet: BAR, top: BAR, foot: 0 };
const V1 = {
  "features/V1Frame": { V1Title: "V1Title", V1Text: "Text", useTitleOnScroll: () => ({ onScroll: () => {} }) },
  "components/ui/legacyPalette": { useLegacyStyles: () => ({ Colors: new Proxy({}, { get: () => "#000" }), styles: new Proxy({}, { get: () => ({}) }) }) },
  "components/ui/clinical": { gridStacked: () => false },
};
async function v1Page(t: TestContext, name: string, options?: Options, modules: object = {}) {
  const data = await stores(t);
  await data.preferencesStore.update((p) => ({ ...p, sliderEntry: "keypad" as const }));
  return onPhone(t, data, PAGE, `app/appstore/${name}.tsx`, "default", {}, { ...V1, ...modules }, options);
}

test("S-612: every typed value on the v1.0.0 calculators and the pediatric page comes up over the keyboard with its label, and Next too", async (t) => {
  const adult = await v1Page(t, "calculators");
  const seen: string[] = [];
  for (const tab of ["Weight", "Fluids", "Blood", "Local", "MAC", "Drip", "Antibiotic"]) {
    adult.tree().find((n) => n.type === "Pressable" && textIn(n) === tab)!.props.onPress();
    adult.draw();
    // What this tab has: a label another tab shares keeps the place it had there.
    const labels = adult.tree().filter(isInput).map((n) => n.props.accessibilityLabel as string);
    seen.push(...labels);
    for (const label of labels) {
      adult.focus(label);
      adult.keyboard(KEYBOARD);
      endsAtKeyboard(adult, KEYBOARD);
      adult.inView(label);
      adult.keyboard(0);
    }
  }
  assert.equal(seen.length, 15);
  const child = await v1Page(t, "pediatric");
  assert.deepEqual(child.labels(), ["Age (yr)", "Weight (kg)"]);
  everyField(child);
  child.keyboard(KEYBOARD);
  child.focus("Age (yr)");
  child.draw();
  child.next("Age (yr)")!();
  child.inView("Weight (kg)");
});

test("S-612: the dantrolene weight on the v1.0.0 malignant hyperthermia page comes up over the keyboard, wherever it was tapped", async (t) => {
  const p = await v1Page(t, "crisis/[protocolId]", {}, {
    "expo-router": { useLocalSearchParams: () => ({ protocolId: "malignant-hyperthermia" }), useRouter: () => ({ push: () => {} }), useNavigation: () => ({ setOptions: () => {} }), useFocusEffect: () => {}, Stack: { Screen: "StackScreen" } },
    "features/V1CrisisEvent": { EarlierV1Event: "EarlierV1Event", V1CrisisEvent: "V1CrisisEvent", V1StepsNotSaved: "V1StepsNotSaved", useV1CrisisTicks: () => ({ ticked: [], failure: {}, toggle: () => {} }) },
    "components/ui/clinical": { gridStacked: () => false },
  });
  assert.deepEqual(p.labels(), ["Patient Weight (kg)"]);
  everyField(p);
});

test("S-612: a value that is refused shows why, above the keyboard", async (t) => {
  const p = await v1Page(t, "pediatric");
  p.focus("Weight (kg)");
  p.keyboard(KEYBOARD);
  p.settle();
  p.change("Weight (kg)", { error: 18 });
  p.inView("Weight (kg)");
  // Put right, the page stays; scrolled away and refused again, it comes back.
  p.settle();
  p.change("Weight (kg)", { error: 0 });
  assert.deepEqual(p.settle(), []);
  p.drag(0);
  p.change("Weight (kg)", { error: 18 });
  p.inView("Weight (kg)");
});

test("S-612: the results of the v1.0.0 drug search end at the keyboard, so the last one can be reached", async (t) => {
  const p = await v1Page(t, "references");
  p.keyboard(KEYBOARD);
  endsAtKeyboard(p, KEYBOARD);
  p.keyboard(0);
  assert.equal(p.floor(), FOOT);
});

for (const [what, label, open] of [
  ["a sheet", NOTE, openQuickLog],
  ["a v1.0.0 page", "Weight (kg)", (t: TestContext, options: Options) => v1Page(t, "pediatric", options)],
] as const)
  test(`S-611, S-612: ${what} moves at once under Reduce Motion; on the web and Android it is as it was`, async (t) => {
    for (const reduced of [true, false]) {
      const p = await open(t, { reduced });
      p.focus(label);
      p.keyboard(KEYBOARD);
      p.inView(label);
      assert.ok(p.scrolls.length && p.scrolls.every((s) => s.animated === !reduced));
    }
    for (const os of ["web", "android"]) {
      const p = await open(t, { os });
      const area = p.tree().find(isScroll)!.props;
      for (const name of ["onFocus", "onTouchStart", "onScrollBeginDrag", "onContentSizeChange", "onLayout", "scrollToOverflowEnabled"]) assert.equal(area[name], undefined, `${os} ${name}`);
      assert.equal(p.tree().find((n) => n.type === "KeyboardAvoidingView")!.props.behavior, undefined, os);
      p.focus(label, 20);
      p.keyboard(KEYBOARD);
      p.change(label, { grow: 400 });
      assert.deepEqual(p.settle(), [], os);
    }
  });

test("S-611: a sheet scrolled away by the finger stays there until something is typed", async (t) => {
  const p = await openQuickLog(t);
  p.focus(NOTE);
  p.keyboard(KEYBOARD);
  p.drag(0);
  p.settle();
  p.keyboard(KEYBOARD + 40);
  assert.deepEqual(p.settle(), []);
  p.change(NOTE, { grow: 25 });
  p.inView(NOTE);
});

test("S-647: on the v1.0.0 pages, and on a row that scrolls by itself, the first tap on a chip or a result acts, with the keyboard up too", () => {
  // A row of chips is a scroll view of its own, and takes the first tap by itself.
  const counts = { "features/V1Scroll.tsx": 1, "app/appstore/references.tsx": 1, "app/appstore/calculators.tsx": 4, "app/appstore/pediatric.tsx": 0, "app/appstore/crisis/[protocolId].tsx": 1, "features/CaseTools.tsx": 1, "features/Discovery.tsx": 1, "features/log/Shortcuts.tsx": 2 };
  for (const [file, count] of Object.entries(counts)) {
    const views = [...readFileSync(join(process.cwd(), file), "utf8").matchAll(/<ScrollView[^>]*>/g)];
    assert.equal(views.length, count, file);
    for (const [open] of views) assert.match(open, /keyboardShouldPersistTaps="handled"/, file);
  }
});
