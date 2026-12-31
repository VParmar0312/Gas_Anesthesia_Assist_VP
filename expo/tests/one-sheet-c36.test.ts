/**
 * T-C3.6a, "One sheet" (S-836, S-866, S-887): one bar, one footer and one discard question for the drawn sheet and the native
 * one. Run here: which titles stand in the bar, when the footer is pinned over the entry, that it is dead as it appears,
 * and what the native sheet had not and has now. Synthetic data only.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { textWidth } from "../utils/factLines";
import { editorLayout, mayPin, titleLines } from "../content/editorLayout";
import { logTitle } from "../content/logFlow";
import { newCase, type GasCase } from "../content/caseWorkspace";
import { toolDefinitions } from "../content/tools";
import { BOUNCE_MS } from "../utils/tapGuard";
import { row } from "./helpers/cases";
import { common, phone } from "./helpers/keyboardPhone";
import { Disk } from "./helpers/iosStorage";
import { appStores, DRAWN, screen, textIn, textSize } from "./helpers/screen";
import { fileText } from "./helpers/source";

const SE = 375, PRO = 402, CAP = 1.3;
/** What CaseEditorSheet leaves for the title, by its own numbers: the page's sides, Crisis twice, and the gaps. */
const slot = (page: number, scale: number) => page - 2 * (16 + (Math.ceil(textWidth("Crisis", 16 * scale)) + 34) + 4);
const lines = (title: string, page: number, scale: number) => titleLines(title, slot(page, scale), 17 * scale);

test("T-C3.6a: every sheet's own title stands in the bar on an iPhone SE, at the cap too; only a calculator's may be too long", () => {
  const src = fileText("features/CaseEditorSheet.tsx").replace(/\s+/g, " ");
  assert.match(src, /const side = Math\.ceil\(textWidth\("Crisis", \(glove \? typeScale\.body\.size : typeScale\.callout\.size\) \* barScale\)\) \+ 2 \* space\.lg \+ 2;/);
  assert.match(src, /const inBar = titleLines\(title, page - 2 \* \(space\.lg \+ side \+ space\.xs\), typeScale\.body\.size \* barScale\) <= 2;/);
  const step = (total: number) => ({ stage: "ask", total }) as never;
  const own = [
    "Suggestions", "Case updated", "Add a pasted plan", "Log a case", "Start a case", "Your plan as a text", "What they prefer", "Review saved case",
    "Confirm case", "Totals ACGME shows today", "Wrap up", "Change the entry", logTitle(step(1), false), logTitle(step(12), false),
    ...[false, true].flatMap((logged) => [0, 1, 12].map((n) => logTitle({ stage: "confirm" } as never, logged, n))),
  ];
  for (const title of own) for (const scale of [1, CAP]) assert.ok(lines(title, SE, scale) <= 2, `${title} at ${scale}`);
  const long = (page: number, scale: number) => toolDefinitions.filter((d) => lines(d.title, page, scale) > 2).length;
  assert.ok(long(SE, 1) > 0 && long(SE, 1) <= 7, `${long(SE, 1)} calculators keep theirs in the page on an SE`);
  assert.ok(long(PRO, 1) <= 4);
  // A word that does not fit is never broken in the bar.
  assert.equal(titleLines("Extraordinarily", 40, 17), Infinity);
  assert.equal(titleLines("a b", 1000, 17), 1);
});

test("T-C3.6a: the button that saves is in view over the iPhone SE's keyboard, and not in a space too short for a field", () => {
  // 667 less the status bar's 20 and a 260 pt keyboard; and the number pad (216) with its Next and Done bar (57).
  assert.equal(editorLayout(SE, 387, 1, false, false).pinActions, true);
  assert.equal(editorLayout(SE, 374, 1, false, false).pinActions, true);
  assert.equal(editorLayout(SE, 374, 1, true, false).pinActions, true, "glove mode");
  assert.equal(editorLayout(SE, 320, 1, false, false).pinActions, false);
  // The bar (64, glove 80) and the footer (76, glove 88) leave a field with its label (97) and more.
  for (const [h, bar, foot] of [[387, 64, 76], [374, 64, 76], [374, 80, 88]]) assert.ok(h - bar - foot >= 200);
  // Quick Log's footer says what the case counts toward: 192 at its tallest. It stays while a field and its label fit over it.
  assert.equal(mayPin(undefined, 387, 65, 192), true);
  assert.equal(mayPin(undefined, 374, 65, 192), false);
});

test("S-887: the footer may be pinned only over an entry whose last row to be seen is whole; not measured, not pinned", () => {
  assert.equal(mayPin(undefined, 647, 65, 77), true, "a sheet with nothing of the kind");
  assert.equal(mayPin(null, 647, 65, 77), false);
  assert.equal(mayPin(16, 647, 0, 77), false, "the bar is not measured yet");
  assert.equal(mayPin(16, 647, 65, 0), false, "nor the footer");
  assert.equal(mayPin(505, 647, 65, 77), true);
  assert.equal(mayPin(505.5, 647, 65, 77), false, "half a point of the row under it");
});

const TODAY = "2026-12-22", NOW = new Date(2026, 11, 22, 12);
const native = {
  SafeAreaView: "SafeAreaView",
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
};
/** The kit's own values that the sheet reckons with; the rest of the kit is names. */
const KIT = {
  "components/ui/styles": { BAR_TEXT_MAX_SCALE: CAP },
  "components/ui/Txt": { capAt: (scale: number) => ({ maxFontSizeMultiplier: scale }), largeContent: () => ({}), BAR_CAP_MARK: {}, Txt: "Txt" },
  "components/ui/Row": { ACCESSIBILITY_SCALE: 1.35 },
  "components/ui/useReducedMotion": { useReducedMotion: () => false },
};
type Drawn = ReturnType<ReturnType<typeof screen>["draw"]>;
const inside = (x: unknown): Drawn => (Array.isArray(x) ? x.flatMap(inside) : x && typeof x === "object" && "props" in x ? [x as Drawn[number], ...inside((x as Drawn[number]).props.children)] : []);

/** The log sheet with its entry, laid out as the phone would: each part's height told as it is drawn. */
async function entry(t: TestContext, suggested: boolean, modules: Record<string, object> = {}) {
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  const made = newCase("c1", row("G-7K3Q1", TODAY, {}), "name", "synthetic", NOW);
  const c: GasCase = suggested
    ? { ...made, history: [...made.history, { at: made.createdAt, input: "attending", added: "Suggested attending", fields: [{ field: "attending", before: "", after: made.draft.attending, suggested: true }] }] }
    : made;
  await data.workspaceStore.update(() => [c]);
  const flow = screen("features/LogFlow.tsx", data, {
    "components/flow": DRAWN, "components/flow/LogConfirmCard": DRAWN, "features/log/wrapUpValues": DRAWN, "features/CaseEditorSheet": DRAWN,
    "components/ui/Pressable": { Leaving: { value: false, Provider: "Provider" } },
    ...KIT,
    "features/AppLock": { GuardedModal: "Modal", GuardedSheet: "GuardedSheet" },
    "services/useServiceDay": { useLocalDay: () => TODAY },
    "react-native-safe-area-context": native,
    "expo-router": { useRouter: () => ({ push() {}, canGoBack: () => true }), useIsFocused: () => true, usePreventRemove: () => () => {}, useNavigation: () => ({ setOptions() {}, addListener: () => () => {} }) },
    ...modules,
  }, () => {});
  const draw = () => flow.draw("LogFlow", { c: data.workspaceStore.snapshot().data[0], acgme: true, onClose() {} });
  /** One pass of layout: the sheet, its bar and footer, and each part of the card. `rows`: 48 pt each. */
  const lay = (sheet: number) => {
    const tree = draw();
    const laid = tree.filter((n) => n.props.onLayout && n.type !== "ScrollView");
    const tell = (n: Drawn[number], height: number) => n.props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: SE, height } } });
    // The sheet, then its bar in it: the last two that hold Crisis (S-951: the page sheet round them tells its height too).
    const [all, bar] = laid.filter((n) => inside(n.props.children).some((c) => c.props.title === "Crisis")).slice(-2);
    tell(all, sheet);
    tell(bar, 65);
    tree.find((n) => n.type === "SheetFooter")!.props.height(77);
    for (const n of laid.filter((x) => x !== all && x !== bar)) tell(n, n.type === "Text" ? 28 : 48);
  };
  const pinned = () => {
    const tree = draw();
    assert.ok(tree.some((n) => n.type === "SheetFooter"), "the footer is drawn");
    return !inside(tree.find((n) => n.type === "ScrollView")!.props.children).some((n) => n.type === "SheetFooter");
  };
  return { draw, lay, pinned };
}

// S-951, table procedure: the SE's sheet was 647 (667 less the clock's 20), of which 24 was the page seen over it. It is a page sheet
// now, whose top iOS puts 38 pt down (keyboard-reveal-s138.test.ts), so all of its 629 is the sheet's own: 6 pt more than before.
test("S-887: on an iPhone SE a suggested attending puts Log case after the last row; on a tall phone, or with none, it is pinned", async (t) => {
  const p = await entry(t, true);
  assert.equal(p.pinned(), false, "before anything is measured");
  const seen: boolean[] = [];
  for (let i = 0; i < 6; i++) {
    p.lay(629);
    seen.push(p.pinned());
  }
  assert.deepEqual(seen.slice(2), [false, false, false, false], "and it does not turn itself round");
  for (let i = 0; i < 4; i++) p.lay(1100);
  assert.equal(p.pinned(), true, "every row to be seen is whole");
  for (let i = 0; i < 4; i++) p.lay(629);
  assert.equal(p.pinned(), false, "decided again as the room changes");
  const plain = await entry(t, false);
  for (let i = 0; i < 4; i++) plain.lay(629);
  assert.equal(plain.pinned(), true, "all that must be seen is whole over it");
  textSize.scale = 1.35;
  t.after(() => void (textSize.scale = 1));
  for (let i = 0; i < 4; i++) plain.lay(1100);
  assert.equal(plain.pinned(), false, "never at the accessibility sizes");
});

test("S-887: while Log case stands under the end of the screen the sheet says so, and a press goes there", async (t) => {
  const p = await entry(t, true);
  const cue = () => p.draw().find((n) => n.type === "MoreBelow");
  const area = () => p.draw().find((n) => n.type === "ScrollView")!.props;
  const told = (view: number, page: number, y = 0) => {
    area().onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: SE, height: view } } });
    area().onContentSizeChange(SE, page);
    area().onScroll({ nativeEvent: { contentOffset: { x: 0, y } } });
  };
  assert.equal(cue(), undefined, "nothing is measured yet");
  for (let i = 0; i < 4; i++) p.lay(629);
  assert.equal(p.pinned(), false);
  // The iPhone 17 Pro's own numbers: the card ended whole, and the button began 28 pt under the screen.
  told(753, 857);
  assert.equal(cue()?.props.words, "More below", "this entry still needs something; a ready one says Log case is below (editor-audit.js)");
  told(753, 857, 60);
  assert.ok(cue(), "44 pt of it are still out of sight");
  told(753, 857, 80);
  assert.equal(cue(), undefined, "the button is whole: only the space under it is out of sight");
  told(753, 857, 0);
  assert.ok(cue(), "scrolled up again");
  // Crisis and back, or the lock: the scroll view is another one, at its top, and tells its size and no scroll.
  told(753, 857, 104);
  assert.equal(cue(), undefined);
  area().onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: SE, height: 753 } } });
  area().onContentSizeChange(SE, 857);
  assert.ok(cue(), "drawn anew it stands at its top");
  // A press goes to the end, but at the largest text not past rows that were never in view.
  const went: object[] = [];
  area().ref.current = { scrollTo: (to: object) => void went.push(to), getInnerViewRef: () => null };
  cue()!.props.onPress();
  told(500, 2000, 100);
  cue()!.props.onPress();
  assert.deepEqual(went, [{ y: 104, animated: true }, { y: 400, animated: true }]);
  for (let i = 0; i < 4; i++) p.lay(1100);
  assert.equal(p.pinned(), true);
  assert.equal(cue(), undefined, "never beside the pinned button");
});

test("S-887: a press on the words tells the tap guard, so a second one in the same place does nothing; as they appear they keep it from what is under them", (t) => {
  const done: string[] = [];
  let settled = false;
  const s = screen("features/SheetFooter.tsx", appStores(t, new Disk()).data, {
    ...common(), ...KIT, "utils/tapGuard": { spot: { changed: () => void done.push("guard") }, BOUNCE_MS }, "features/useSettled": { useSettled: (atOnce?: boolean) => atOnce || settled },
  });
  const cue = () => s.draw("MoreBelow", { words: "More below", color: "x", onPress: () => void done.push("down") }).find((n) => n.props.onPress)!.props;
  // On an iPhone 17 Pro the Emergency switch is under them: a touch they let through turned it on.
  assert.notEqual(cue().pointerEvents, "none");
  assert.notEqual(cue().disabled, true);
  cue().onPress();
  assert.deepEqual(done, [], "taken, and nothing done");
  settled = true;
  cue().onPress();
  assert.deepEqual(done, ["guard", "down"]);
});

for (const nativeSheet of [false, true])
  test(`S-887, ${nativeSheet ? "native" : "drawn"} sheet: what takes a question's place is shown from its top, at once; the field that was typed in does not draw it down`, (t) => {
    const p = phone(t);
    let tree: Drawn = [];
    const s = screen("features/CaseEditorSheet.tsx", appStores(t, new Disk()).data, {
      ...common(), "react-native": p.native, "components/ui/Pressable": { Leaving: { value: false, Provider: "Provider" } }, ...KIT,
      "features/AppLock": { GuardedModal: "Modal", GuardedSheet: "GuardedSheet" },
      "expo-router": { useRouter: () => ({ canGoBack: () => true }), useIsFocused: () => true, usePreventRemove: () => () => {}, useNavigation: () => ({ setOptions() {}, addListener: () => () => {} }) },
    }, (drawn) => {
      const at = drawn.find((n) => n.type === "ScrollView")!.props.ref;
      at.current = p.scroll;
    });
    const area = () => tree.find((n) => n.type === "ScrollView")!.props;
    const draw = (shows: string) => (tree = s.draw("CaseEditorSheet", { title: "Sample editor", dirty: false, onCancel() {}, children: "form", nativeSheet, shows }));
    Object.assign(p.view, { top: 85, foot: 667 });
    draw("attending");
    draw("attending");
    p.flush();
    assert.deepEqual(p.scrolls, [], "as it opens nothing is moved");
    // The last answers of a long question: its field, 700 down, is typed in over the keyboard.
    const field = p.inPage({ top: 700, height: 50 });
    p.focus(field);
    p.setKeyboard(260);
    area().onLayout?.({ nativeEvent: { layout: { y: 85, height: 322 } } });
    area().onContentSizeChange?.(375, 900);
    area().onFocus?.({ target: field });
    p.flush();
    assert.ok(p.view.offset > 300, `brought over the keyboard: ${p.view.offset}`);
    area().onScroll?.({ nativeEvent: { contentOffset: { y: p.view.offset } } });
    p.scrolls.length = 0;
    draw("attending");
    assert.deepEqual(p.scrolls, [], "the same question is left where it is");
    draw("entry");
    assert.deepEqual(p.scrolls, [{ y: 0, animated: false }]);
    // For 120 ms the answered question is still there, and its field has the focus as the footer comes and the page is another.
    area().onLayout?.({ nativeEvent: { layout: { y: 85, height: 245 } } });
    area().onContentSizeChange?.(375, 800);
    p.flush();
    assert.equal(p.view.offset, 0, "nothing draws it down again");
    // The next question's own field is brought into view as ever.
    p.focus(p.inPage({ top: 700, height: 50 }));
    p.setKeyboard(260);
    area().onFocus?.({ target: field });
    p.flush();
    assert.ok(p.view.offset > 300);
  });

for (const [kind, os, nativeSheet] of [["native", "ios", true], ["drawn", "ios", false], ["drawn, in a browser", "web", false]] as const)
  test(`T-C3.6a, the sheet (${kind}), scrolled down: the discard question opens at its first line; Keep editing goes back to the same place`, (t) => {
    const p = phone(t, { os });
    let tree: Drawn = [];
    const s = screen("features/CaseEditorSheet.tsx", appStores(t, new Disk()).data, {
      ...common(), "react-native": p.native, "components/ui/Pressable": { Leaving: { value: false, Provider: "Provider" } }, ...KIT,
      "features/AppLock": { GuardedModal: "Modal", GuardedSheet: "GuardedSheet" },
      "expo-router": { useRouter: () => ({ canGoBack: () => true }), useIsFocused: () => true, usePreventRemove: () => () => {}, useNavigation: () => ({ setOptions() {}, addListener: () => () => {} }) },
    }, (drawn) => {
      const at = drawn.find((n) => n.type === "ScrollView")!.props.ref;
      at.current = p.scroll;
    });
    const area = () => tree.find((n) => n.type === "ScrollView")!.props;
    const draw = () => (tree = s.draw("CaseEditorSheet", { title: "Sample editor", dirty: true, onCancel() {}, children: "form", nativeSheet }));
    const press = (words: string) => tree.find((n) => n.props.onPress && !n.props.title && textIn(n) === words)!.props.onPress();
    /** The page is now this tall. iOS and a browser cut the offset down to it before Gas hears of the new height. */
    const tall = (height: number) => {
      p.ios.content = height;
      p.view.offset = Math.min(p.view.offset, Math.max(0, height - p.ios.height));
    };
    const told = () => {
      area().onScroll?.({ nativeEvent: { contentOffset: { y: p.view.offset } } });
      area().onContentSizeChange?.(375, p.ios.content);
      p.flush();
    };
    Object.assign(p.view, { top: 85, foot: 667 });
    Object.assign(p.ios, { content: 3000, height: 582 });
    draw();
    draw();
    p.ios.past = !!area().scrollToOverflowEnabled;
    area().onLayout?.({ nativeEvent: { layout: { y: 85, height: 582 } } });
    // A field is typed in, and the form was scrolled to it.
    const place = { top: 1300, height: 50 };
    const field = p.inPage(place);
    p.focus(field);
    area().onFocus?.({ target: field });
    p.flush();
    p.view.offset = 1183;
    told();
    p.scrolls.length = 0;
    const ask = () => {
      press("Cancel");
      // The largest text: the question by itself is taller than the sheet.
      tall(840);
      draw();
      assert.equal(p.view.offset, 0, "the question's first line, before it is drawn");
      assert.ok(p.scrolls.every((to) => !to.animated), "at once");
      // The field, put away, still has the focus as the new height is told.
      Object.assign(place, { top: 0, height: 0 });
      told();
      area().onLayout?.({ nativeEvent: { layout: { y: 85, height: 582 } } });
      p.flush();
      assert.equal(p.view.offset, 0, "and nothing moves it from there");
      p.focus(null);
    };
    const keep = (height: number) => {
      press("Keep editing");
      tall(height);
      draw();
      told();
      assert.ok(p.scrolls.every((to) => !to.animated), "at once");
      return p.view.offset;
    };
    ask();
    assert.equal(keep(3000), 1183, "where the form was");
    Object.assign(place, { top: 1300, height: 50 });
    ask();
    assert.equal(keep(1000), 418, "a form that is shorter now: its end, and no blank under it");
  });

test("S-887: the log sheet says when another question or the entry takes the place, and not when the same one is drawn again", async (t) => {
  const p = await entry(t, true, {
    "features/CaseEditorSheet": { CaseEditorSheet: "CaseEditorSheet" },
    "components/flow": { LogConfirmCard: "LogConfirmCard", QuestionCard: "QuestionCard" },
  });
  const shows = () => p.draw().find((n) => n.type === "CaseEditorSheet")!.props.shows;
  const card = () => p.draw().find((n) => n.type === "LogConfirmCard")!.props;
  assert.equal(shows(), "entry");
  card().onSeenTo(300);
  assert.equal(shows(), "entry", "drawn again");
  card().onEdit("site");
  assert.equal(shows(), "change-site");
  p.draw().find((n) => n.props.title === "Keep it as it is")!.props.onPress();
  assert.equal(shows(), "entry");
  // Asked in turn, each question is another; four or more are one form, which stays where it is as one is answered.
  const src = fileText("features/LogFlow.tsx").replace(/\s+/g, " ");
  assert.match(src, /const holds = reopened\.length \? changing\(editing!\) : step\.stage === "ask" && step\.mode === "form" \? "form" : shown\[0\];/);
  // C3.6c (T-C3.6, S-888 item 36), table procedure: was the same words in the tag itself. The sheet's title waits for this name.
  assert.match(src, /const turn = `\$\{c\.id\}-\$\{holds\}`;/);
  assert.match(src, /<MotionAdvance id=\{turn\} gap=\{space\.md\} instant=\{listening\} onHere=\{setHere\}>/);
  assert.match(src, / shows=\{holds\} /);
});

test("S-892: the log sheet's discard question does not say that the answers given in it are lost; every other sheet's is as it was", (t) => {
  const words = (props: object) => {
    const s = sheet(t, props);
    s.tap(s.draw(), "Cancel");
    return textIn(s.draw().find((n) => n.props.accessible && /^Discard/.test(textIn(n)))!);
  };
  assert.equal(words({}).replace(/\s+/g, " "), "Discard your changes?Only the edits in this window will be lost. Saved cases stay unchanged.");
  const own = fileText("features/LogFlow.tsx").match(/losing="([^"]+)"/)?.[1] ?? "";
  assert.equal(words({ losing: own }), `Discard your changes?${own}`);
  assert.doesNotMatch(own, /edits|changes|this window|unchanged/i);
  assert.match(own, /not finished will be lost\. Answers already given are saved\.$/);
  // Only the log sheet saves each answer as it is given.
  for (const file of ["features/capture/CaptureSheet.tsx", "features/log/QuickLogSheet.tsx", "features/log/WrapUp.tsx", "features/log/StartingTotalsSheet.tsx"])
    assert.doesNotMatch(fileText(file), /losing=/, file);
});

test("S-887: as the sheet slides up Log case takes no press until the entry has been in view a moment; at once with Reduce Motion", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { data } = appStores(t, new Disk());
  const up = (slides: boolean) => {
    const s = screen("features/SheetFooter.tsx", data, {}, true);
    return () => s.draw("Rising", { slides, children: null })[0].props.value;
  };
  const [slid, still] = [up(true), up(false)];
  assert.deepEqual([slid(), still()], [false, true]);
  t.mock.timers.tick(799);
  assert.equal(slid(), false);
  t.mock.timers.tick(1);
  assert.equal(slid(), true);
  const src = fileText("features/SheetFooter.tsx").replace(/\s+/g, " ");
  assert.match(src, /<View pointerEvents=\{useContext\(Risen\) \? "auto" : "none"\}/);
  // It is drawn anew with the modal, which slides up again after Crisis and the lock.
  assert.match(fileText("features/CaseEditorSheet.tsx").replace(/\s+/g, " "), /<GuardedModal [\s\S]*?<Rising slides=\{!reduced && !atOnce\}>[\s\S]*<\/Rising>[\s\S]*<\/GuardedModal>/);
});

test("S-887: Log case takes no press for BOUNCE_MS each time the footer appears", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { data } = appStores(t, new Disk());
  const made = () => screen("features/SheetFooter.tsx", data, {}, true);
  const takes = (s: ReturnType<typeof made>, atOnce: boolean) => s.draw("SheetFooter", { atOnce, height() {}, children: "Log case" })[0].props.pointerEvents;
  for (const again of [made(), made()]) {
    assert.equal(takes(again, false), "none");
    t.mock.timers.tick(BOUNCE_MS - 1);
    assert.equal(takes(again, false), "none");
    t.mock.timers.tick(1);
    assert.equal(takes(again, false), "auto");
  }
  assert.equal(takes(made(), true), "auto", "Start a case takes a tap at once");
  // New each time: with the entry (no footer over a question), and in its other place.
  const sheet = fileText("features/CaseEditorSheet.tsx").replace(/\s+/g, " ");
  assert.equal(sheet.match(/\{!pinned && footer\} <\/ScrollView> \{pinned && footer\}/g)?.length, 2);
});

/** A sheet by itself. */
function sheet(t: TestContext, props: object, extra: Record<string, object> = {}) {
  const { data } = appStores(t, new Disk());
  const focused: unknown[] = [];
  const Leaving = { value: false, Provider: "Provider" };
  const s = screen("features/CaseEditorSheet.tsx", data, {
    "components/ui/Pressable": { Leaving },
    ...KIT,
    "features/AppLock": { GuardedModal: "Modal", GuardedSheet: "GuardedSheet" },
    "react-native-safe-area-context": native,
    "expo-router": { useRouter: () => ({ push() {}, dismissTo() {}, canGoBack: () => true }), useIsFocused: () => true, usePreventRemove: () => () => {}, useNavigation: () => ({ setOptions() {}, addListener: () => () => {} }) },
    ...extra,
  }, true);
  const draw = () => s.draw("CaseEditorSheet", { title: "Sample editor", dirty: true, onCancel() {}, children: "form", actions: "actions", ...props });
  const tap = (tree: Drawn, words: string) => tree.find((n) => n.props.onPress && (n.props.title === words || (!n.props.title && textIn(n) === words)))!.props.onPress();
  return { draw, tap, focused };
}

for (const nativeSheet of [false, true])
  test(`T-C3.6a, ${nativeSheet ? "native" : "drawn"} sheet: one bar over what scrolls; the question first under it, form and footer away`, (t) => {
    const s = sheet(t, { nativeSheet });
    const at = () => {
      const tree = s.draw();
      const scroll = tree.find((n) => n.type === "ScrollView")!;
      const names = tree.filter((n) => n.props.onPress && !inside(scroll.props.children).includes(n)).map((n) => n.props.title ?? textIn(n));
      return { tree, scroll, names, title: tree.filter((n) => n.props.accessibilityRole === "header" && textIn(n) === "Sample editor") };
    };
    const open = at();
    assert.deepEqual(open.names, ["Cancel", "Crisis"]);
    assert.equal(open.title.length, 1);
    assert.ok(!inside(open.scroll.props.children).includes(open.title[0]), "the title does not scroll");
    assert.equal(open.title[0].props.numberOfLines, undefined);
    assert.equal(open.title[0].props.maxFontSizeMultiplier, CAP);
    s.tap(open.tree, "Cancel");
    const asks = at();
    assert.deepEqual(asks.names, ["Keep editing", "Discard", "Crisis"]);
    assert.equal(asks.title.length, 0, "the title gives its place to Discard");
    assert.equal(asks.tree.some((n) => n.type === "SheetFooter"), false);
    const [first] = inside(asks.scroll.props.children);
    assert.match(textIn(first), /^Discard your changes\?/);
    assert.equal(first.props.accessible, true, "VoiceOver has it as one thing to go to");
    const form = inside(asks.scroll.props.children).find((n) => n.props.style?.display === "none");
    assert.ok(form && textIn(form).includes("form"), "the form is kept, and put away");
    s.tap(asks.tree, "Keep editing");
    assert.deepEqual(at().names, ["Cancel", "Crisis"]);
  });

test("T-C3.6a: the native sheet has Next and Done, tells it is shown, keeps the message in view and waits, but Start a case does not", (t) => {
  let shown = 0;
  const s = sheet(t, { nativeSheet: true, onShown: () => shown++, toast: { type: "Toast", props: {} } });
  const tree = s.draw();
  assert.ok(inside(tree[0]).some((n) => n.type === "NumberFields"));
  assert.ok(tree.some((n) => n.type === "SheetShown"));
  const footer = tree.find((n) => n.type === "SheetFooter")!;
  assert.ok(inside(footer.props.children).some((n) => n.type === "Toast"), "over the buttons");
  const body = (x: Drawn) => inside(x.find((n) => n.type === "ScrollView")!.props.children).find((n) => n.props.pointerEvents)!.props.pointerEvents;
  assert.equal(body(tree), "none", "the second tap of a double one does nothing");
  assert.equal(body(sheet(t, { nativeSheet: true, atOnce: true }).draw()), "auto");
  const part = screen("features/SheetFooter.tsx", appStores(t, new Disk()).data, {}, true);
  part.draw("SheetShown", { tell: () => shown++ });
  part.draw("SheetShown", { tell: () => shown++ });
  assert.equal(shown, 1, "once each time it is mounted");
  // Start a case alone is at once.
  const files = ["features/capture/CaptureSheet.tsx", "features/LogFlow.tsx", "features/ToolPanel.tsx", "features/log/WrapUp.tsx"];
  assert.deepEqual(files.map((f) => fileText(f).match(/\batOnce=/g)?.length ?? 0), [3, 0, 0, 0]);
});

test("T-C3.6a: VoiceOver goes to the discard question as it appears and back to the title on Keep editing", () => {
  const src = fileText("features/CaseEditorSheet.tsx").replace(/\s+/g, " ");
  // S-896, table procedure: was AccessibilityInfo.sendAccessibilityEvent in the effect itself, which reached iOS before the question
  // was on the screen. features/moveReader.ts sends it a moment later (tests/move-reader-s896.test.ts).
  assert.match(src, /if \(asked\.current === confirm\) return; asked\.current = confirm; if \(confirm\) Keyboard\.dismiss\(\); moveReader\(\(\) => \(confirm \? askRef\.current : wordsRef\.current\)\); \}, \[confirm\]\);/);
  assert.equal(src.match(/ref=\{wordsRef\}/g)?.length, 2, "in the bar or in the page");
});

test("S-836 (3): a leave that was not carried out does not leave the draft without its guard", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { data } = appStores(t, new Disk());
  const asked: boolean[] = [];
  let went = 0;
  const hook = screen("features/useSheetGuard.ts", data, { "expo-router": { usePreventRemove: (on: boolean) => (asked.push(on), () => void went++) } }, true);
  let leave = () => {};
  function Probe() {
    leave = hook.module.useSheetGuard(true, () => {});
    return null;
  }
  hook.module.Probe = Probe;
  const on = () => (hook.draw("Probe"), asked.at(-1));
  assert.equal(on(), true);
  leave();
  assert.equal(went, 1, "the router lets this one go");
  assert.equal(on(), false);
  t.mock.timers.tick(999);
  assert.equal(on(), false);
  t.mock.timers.tick(1);
  assert.equal(on(), true, "still here a second later: guarded again");
});

test("T-C3.6a: the sheet's ground, its footer's and the native route's are one; in the dark the drawn sheet has an edge", () => {
  const src = fileText("features/CaseEditorSheet.tsx").replace(/\s+/g, " ");
  assert.doesNotMatch(src, /theme\.surface/, "no white band at the top or the bottom");
  assert.match(src, /\{theme\.dark && inset \? <SheetEdge \/> : null\}/);
  const edge = fileText("features/SheetFooter.tsx").replace(/\s+/g, " ").split("export function SheetEdge()")[1];
  assert.match(edge, /pointerEvents="none"/);
  assert.match(edge, /borderWidth: 1, borderBottomWidth: 0,/);
  assert.match(edge, /borderColor: theme\.separator,/);
  assert.match(fileText("components/ui/MotionStack.tsx").replace(/\s+/g, " "), /contentStyle: \{ backgroundColor: t\.bg \}/, "every route's, /capture among them");
});

test("S-887: what makes room for the entry or the question passes no second tap: Skip, Done, a typed answer, Keep it as it is", () => {
  const card = fileText("components/flow/QuestionCard.tsx").replace(/\s+/g, " ");
  assert.match(card, /if \(leaving \|\| !text \|\| refused\) return; spot\.changed\(\); onAnswer\(\[text\]\);/);
  assert.match(card, /onPress=\{\(\) => \{ spot\.changed\(\); onAnswer\(picked\); \}\}/);
  assert.match(card, /onPress=\{\(\) => \{ spot\.changed\(\); onSkip\(\); \}\}/);
  assert.match(fileText("features/LogFlow.tsx").replace(/\s+/g, " "), /spot\.changed\(\); drop\(\); setEditing\(null\);/);
});
