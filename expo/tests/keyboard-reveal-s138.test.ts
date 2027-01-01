/**
 * S-138 (7, native check, Gas SE iOS 26.2, dark, largest text): on the native capture sheet the autofocused note field
 * sat under the keyboard and the scroll area never moved. The focused field is now scrolled above the keyboard on the
 * iOS native sheet only. Numbers in points; synthetic layouts only.
 */
import test from "node:test";
import assert from "node:assert/strict";
import "./helpers/assertGuard.cjs";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  editorLayout,
  focusScrollY,
  keyboardViewport,
  SCROLL_SETTLED,
  type ScrollTrack,
  trackedScrollY,
  trackScroll,
} from "../content/editorLayout";
import { metrics, space, typeScale } from "../constants/theme";

const read = (...p: string[]) =>
  readFileSync(join(__dirname, "..", ...p), "utf8");

const base = { scrollY: 0, viewportHeight: 300, maxScrollY: 2000, margin: 12 };

test("S-138 (7): keyboardViewport is the scroll area above the keyboard", () => {
  // No keyboard: the whole area.
  assert.equal(keyboardViewport({ top: 89, height: 560, keyboardTop: null }), 560);
  // KeyboardAvoidingView already took the keyboard off the area: its own height is the bound.
  assert.equal(keyboardViewport({ top: 89, height: 300, keyboardTop: 407 }), 300);
  // The area still runs under the keyboard: only the part above the keyboard's top counts.
  assert.equal(keyboardViewport({ top: 89, height: 560, keyboardTop: 407 }), 318);
  // Never negative.
  assert.equal(keyboardViewport({ top: 500, height: 100, keyboardTop: 407 }), 0);
  assert.equal(keyboardViewport({ top: 0, height: -5, keyboardTop: null }), 0);
});

test("S-138 (7): the autofocused note field under the keyboard is scrolled into view", () => {
  // The simulator's case, in points: the title and the label above the field take about 400 pt of content; the area
  // above the keyboard is 300 pt. The field ends 12 pt above the keyboard, its top and its text in view.
  const y = focusScrollY({ ...base, fieldY: 400, fieldHeight: 120 });
  assert.equal(y, 400 + 120 + 12 - 300);
  assert.ok(y !== null);
  assert.ok(400 - y >= 0 && 400 + 120 - y <= 300, "the whole field is in view");
});

test("S-138 (7): a field already in view stays put; one above comes down to the top edge", () => {
  assert.equal(focusScrollY({ ...base, fieldY: 100, fieldHeight: 120 }), null);
  assert.equal(focusScrollY({ ...base, fieldY: 0, fieldHeight: 300 }), null);
  // Scrolled past it: the field's top returns, 12 pt under the top edge.
  assert.equal(focusScrollY({ ...base, scrollY: 500, fieldY: 200, fieldHeight: 100 }), 188);
  // Half under the keyboard: brought just into view.
  assert.equal(focusScrollY({ ...base, fieldY: 250, fieldHeight: 100 }), 62);
});

test("S-138 (7) review: a field taller than the view keeps its bottom (the caret at the end) above the keyboard", () => {
  // Wholly below the view (a held draft given back, caret at its end): its bottom 12 pt above the keyboard.
  assert.equal(focusScrollY({ ...base, fieldY: 400, fieldHeight: 500 }), 400 + 500 + 12 - 300);
  // Part of it in view but its bottom under the keyboard (the keyboard just showed): the bottom comes up.
  assert.equal(focusScrollY({ ...base, fieldY: 200, fieldHeight: 500 }), 200 + 500 + 12 - 300);
  // Wholly above the view: its bottom again, not its top.
  assert.equal(focusScrollY({ ...base, scrollY: 1000, fieldY: 200, fieldHeight: 500 }), 412);
  // Its bottom already in view: nothing to do.
  assert.equal(focusScrollY({ ...base, scrollY: 450, fieldY: 200, fieldHeight: 500 }), null);
});

test("S-138 (7) review: a growing field follows the line being typed; typing in the middle of a long note never jumps", () => {
  // Fits, its bottom 12 pt above the keyboard (scroll 232); a new line (64 pt) moves the scroll by the same 64 pt.
  const start = { ...base, fieldY: 400, fieldHeight: 120, scrollY: 232 };
  assert.equal(focusScrollY(start), null);
  assert.equal(focusScrollY({ ...start, fieldHeight: 184, grownBy: 64 }), 232 + 64);
  // Grows past the view while its old bottom was in view: the new bottom stays 12 pt above the keyboard.
  assert.equal(
    focusScrollY({ ...start, scrollY: 296, fieldHeight: 312, grownBy: 128 }),
    400 + 312 + 12 - 300,
  );
  // A tall field shrinks (text deleted at the end) with its bottom still in view: left where it is.
  assert.equal(focusScrollY({ ...base, scrollY: 1000, fieldY: 400, fieldHeight: 836, grownBy: -64 }), null);
  // It fits again after the deletion but its top is above the view: the whole field comes back, top 12 pt clear.
  assert.equal(focusScrollY({ ...start, scrollY: 424, fieldHeight: 248, grownBy: -64 }), 388);
  // The user scrolled up into a tall field (its bottom far under the keyboard) and typed there: no jump to the end.
  assert.equal(focusScrollY({ ...base, scrollY: 300, fieldY: 200, fieldHeight: 900, grownBy: 64 }), null);
  assert.equal(focusScrollY({ ...base, scrollY: 300, fieldY: 200, fieldHeight: 836, grownBy: -64 }), null);
});

test("S-138 (7): the scroll stays within the content and does nothing it need not do", () => {
  // Never past the end of the content, never above its top.
  assert.equal(focusScrollY({ ...base, maxScrollY: 150, fieldY: 400, fieldHeight: 120 }), 150);
  assert.equal(focusScrollY({ ...base, scrollY: 40, fieldY: 5, fieldHeight: 50 }), 0);
  // Content shorter than the area (nothing to scroll): back to the top, or nothing when already there.
  assert.equal(focusScrollY({ ...base, scrollY: 30, maxScrollY: -20, fieldY: 400, fieldHeight: 120 }), 0);
  assert.equal(focusScrollY({ ...base, maxScrollY: -20, fieldY: 400, fieldHeight: 120 }), null);
  // Already at the place it would scroll to (clamped): no call.
  assert.equal(focusScrollY({ ...base, scrollY: 150, maxScrollY: 150, fieldY: 400, fieldHeight: 120 }), null);
  // No visible area (keyboard over the whole sheet): nothing to aim at.
  assert.equal(focusScrollY({ ...base, viewportHeight: 0, fieldY: 400, fieldHeight: 120 }), null);
});

test("S-138 (7) review, last pass: a growth in the middle of the reveal's own animated scroll still follows the typed line", () => {
  // The reviewer's case, in points: 302 pt above the keyboard, the note field 400 pt into the content, 420 pt tall and
  // settled at 530 (its bottom 12 pt above the keyboard). Each new line adds 64 pt. The hook keeps the offset with
  // trackScroll and hands focusScrollY trackedScrollY (features/useKeyboardReveal.ts; wiring checked below).
  const field = { fieldY: 400, viewportHeight: 302, maxScrollY: 2000, margin: 12 };
  let track: ScrollTrack = { offset: 530, target: null };
  let height = 420;
  assert.equal(focusScrollY({ ...field, fieldHeight: height, scrollY: trackedScrollY(track) }), null);
  const grow = () => {
    height += 64;
    const y = focusScrollY({ ...field, fieldHeight: height, scrollY: trackedScrollY(track), grownBy: 64 });
    if (y !== null) track = trackScroll(track, { kind: "scrollTo", y });
    return y;
  };
  const scrolled = (...ys: number[]) => {
    for (const y of ys) track = trackScroll(track, { kind: "scroll", y });
  };
  // Growth 1: the bottom (884) comes up to 12 pt above the keyboard.
  assert.equal(grow(), 594);
  // iOS reports the animation on its way (scroll events every 16 ms): none of them stands for the offset.
  scrolled(538, 551, 562);
  assert.equal(trackedScrollY(track), 594);
  // The race: judged from the partway 562, the field's old bottom (884) looks out of view and the follow stops.
  assert.equal(focusScrollY({ ...field, fieldHeight: 548, scrollY: 562, grownBy: 64 }), null);
  // Growth 2 in the middle of the animation is judged from where it is going (594): it follows.
  assert.equal(grow(), 658);
  scrolled(600, 640);
  assert.equal(trackedScrollY(track), 658);
  // The scroll reaches its target: scroll events count again.
  scrolled(658);
  assert.deepEqual(track, { offset: 658, target: null });
  // The follow resumes on the next growth, and the one after, each settled or not.
  assert.equal(grow(), 722);
  scrolled(722);
  assert.equal(grow(), 786);
  scrolled(740);
  assert.equal(grow(), 850);
  // After every growth the typed line's bottom is 12 pt above the keyboard.
  assert.equal(400 + height + 12 - trackedScrollY(track), 302);
});

test("S-138 (7) review, last pass: a drag or fling by the user ends the reveal's own scroll; settled within a point", () => {
  let t = trackScroll({ offset: 530, target: null }, { kind: "scrollTo", y: 594 });
  t = trackScroll(t, { kind: "scroll", y: 560 });
  assert.deepEqual(t, { offset: 530, target: 594 });
  // The user takes the scroll (onScrollBeginDrag, onMomentumScrollBegin): the user's offset, and later events, count.
  t = trackScroll(t, { kind: "user", y: 560 });
  assert.deepEqual(t, { offset: 560, target: null });
  t = trackScroll(t, { kind: "scroll", y: 300 });
  assert.equal(trackedScrollY(t), 300);
  // Pixel rounding: an event within SCROLL_SETTLED of the target settles it.
  assert.equal(SCROLL_SETTLED, 1);
  t = trackScroll(trackScroll(t, { kind: "scrollTo", y: 594 }), { kind: "scroll", y: 593.5 });
  assert.deepEqual(t, { offset: 593.5, target: null });
  // With nothing under way every scroll event counts (the user, or the sheet's own layout moving it).
  assert.deepEqual(trackScroll({ offset: 10, target: null }, { kind: "scroll", y: 40 }), { offset: 40, target: null });
});

/**
 * S-138 (7) review: the native bar's height, from the code's own numbers. Crisis and Discard are kit Buttons (s.button
 * minHeight 48, the glove target in glove mode), Cancel a 44 pt Pressable (the glove target in glove mode), in a row
 * padded by space.sm below and, on the native sheet, space.lg above (the grabber, last pass). The floor is exact; the
 * largest-text figure is an estimate (Crisis's capped 16 pt text on a line about 1.19x, plus s.button's padding and
 * border), checked as a case, not pinned.
 */
function barHeights() {
  const styles = read("components", "ui", "styles.ts");
  const button = styles.slice(styles.indexOf("  button: {"), styles.indexOf("  input:"));
  const buttonMin = Number(/minHeight: (\d+),/.exec(button)?.[1]);
  const buttonPad = Number(/paddingVertical: (\d+),/.exec(button)?.[1]);
  const scale = Number(/^export const BAR_TEXT_MAX_SCALE = ([\d.]+);$/m.exec(styles)?.[1]);
  assert.equal(buttonMin, metrics.target, "the kit button's floor is the 48 pt target");
  const editor = read("features", "CaseEditorSheet.tsx");
  const bar = editor.slice(editor.indexOf("const bar = ("), editor.indexOf("const pinned = "));
  // S-951, table procedure: was `nativeSheet ?`. The drawn sheet of an iPhone has the grabber too now, and the same room under it.
  const top = /paddingTop: nativeSheet \|\| pulls \? space\.(\w+) : space\.sm,/.exec(bar)?.[1] as keyof typeof space | undefined;
  assert.ok(top && top in space, "the native bar's top padding is a step of the space scale");
  assert.match(bar, /paddingBottom: space\.sm,/);
  assert.doesNotMatch(bar, /paddingVertical:/);
  assert.match(editor, /minHeight: glove \? metrics\.gloveTarget : 44,/);
  const pad = space[top] + space.sm;
  const floor = Math.max(buttonMin, 44) + pad;
  const glove = Math.max(metrics.gloveTarget, metrics.gloveTarget) + pad;
  const largestText = Math.max(floor, typeScale.callout.size * scale * 1.19 + 2 * buttonPad + 2 + pad);
  return { floor, glove, largestText, rowTop: space[top] };
}

test("S-138 (7) review: the native bar is at least 72 pt (88 pt in glove mode), from the code's constants", () => {
  const { floor, glove, largestText } = barHeights();
  // Last pass: 8 pt more than fix2's 64 / 80 (the row starts 16 pt down, clear of the grabber).
  assert.equal(floor, 72);
  assert.equal(glove, 88);
  // Estimate only: about 75 pt at the largest text size; between the floor and the glove bar.
  assert.ok(largestText >= floor && largestText < glove);
});

test("S-138 (7) native check, last pass: no button of the native bar sits under the sheet's grabber", () => {
  // The lead's capture (Gas SE, iOS 26.2, 2x): the sheet's top at 60 px, the grabber on rows 70-79 px at the centre,
  // so 5 pt below the sheet's top and 5 pt tall. Discard (the row's centre while it asks) started at 8 pt, under it.
  const grabberBottom = (70 - 60) / 2 + 10 / 2;
  assert.equal(grabberBottom, 10);
  const { rowTop } = barHeights();
  assert.equal(rowTop, space.lg);
  assert.ok(rowTop - grabberBottom >= 4, "the row starts at least 4 pt below the grabber");
  // Before: the row started space.sm (8 pt) down, inside the grabber's rows.
  assert.ok(space.sm < grabberBottom);
});

test("S-138 (7) review, D-74: at the SE numbers the line being typed and the bar (Cancel, Crisis) stay in view", () => {
  // Gas SE (375 x 667 pt), largest text, keyboard up. Window points read off the lead's capture (2x px / 2): the sheet's
  // top 38 pt, the keyboard's top 407 pt. The note field is a multiline Field (minHeight 110 pt, s.input padding 16 pt,
  // a 2 pt focused border) whose input starts about 400 pt into the scroll content (title and label above it). At the
  // largest text a line is about 64 pt and holds about 10 characters (the reviewer's figures). Estimates, not
  // measurements: the simulator check is the lead's.
  const sheetTop = 38;
  const keyboardTop = 407;
  const innerHeight = keyboardTop - sheetTop; // the View under KeyboardAvoidingView
  // The case the review named: largest text on the SE with the keyboard up turns scrollHeader on.
  assert.equal(editorLayout(375, innerHeight, 3.1, false, false).scrollHeader, true);
  const line = 64;
  const perLine = 10;
  const inset = 16 + 2;
  const fieldY = 400;
  const fieldHeight = (chars: number) =>
    Math.max(110, Math.max(1, Math.ceil(chars / perLine)) * line + 2 * inset);
  for (const barHeight of Object.values(barHeights())) {
    // The bar stays above the scroll area on the native sheet, so the area starts under it.
    const areaTop = sheetTop + barHeight;
    const viewportHeight = keyboardViewport({ top: areaTop, height: innerHeight - barHeight, keyboardTop });
    const step = (scrollY: number, height: number, grownBy: number) =>
      focusScrollY({ fieldY, fieldHeight: height, scrollY, viewportHeight, maxScrollY: 1600, margin: 12, grownBy }) ??
      scrollY;
    const onScreen = (y: number) => areaTop + y;
    // (a) The keyboard shows with the empty field: the whole field, its top included, is between the bar and keyboard.
    let scrollY = step(0, fieldHeight(0), 0);
    assert.ok(onScreen(fieldY - scrollY) >= areaTop, `bar ${barHeight}: the field's top is under the bar`);
    assert.ok(onScreen(fieldY + fieldHeight(0) - scrollY) <= keyboardTop, `bar ${barHeight}: above the keyboard`);
    // (b) Type 45 characters, one at a time: after each, the line being typed (the last) is above the keyboard.
    let height = fieldHeight(0);
    for (let chars = 1; chars <= 45; chars++) {
      const next = fieldHeight(chars);
      if (next !== height) scrollY = step(scrollY, next, next - height);
      height = next;
      const lineBottom = onScreen(fieldY + height - inset - scrollY);
      assert.ok(lineBottom <= keyboardTop, `bar ${barHeight}, ${chars} characters: the typed line clears the keyboard`);
      assert.ok(lineBottom - line >= areaTop, `bar ${barHeight}, ${chars} characters: the typed line is under the bar`);
    }
    assert.ok(height + 24 > viewportHeight, `bar ${barHeight}: by then the field is taller than the view`);
    // A held draft given back (six lines, caret at the end): the keyboard shows and the last line comes into view.
    const held = fieldHeight(60);
    const back = step(0, held, 0);
    assert.ok(onScreen(fieldY + held - inset - back) <= keyboardTop);
    assert.ok(onScreen(fieldY + held - inset - line - back) >= areaTop);
    // The bar is outside the scroll and does not move: Cancel and Crisis stay on screen, above the keyboard.
    assert.ok(sheetTop >= 0 && sheetTop + barHeight <= keyboardTop);
    // Why it must stay outside: the scroll is larger than the bar, so a bar inside the scroll would leave the view.
    assert.ok(scrollY > barHeight && back > barHeight);
  }
});

test("S-138 (7): only the iOS native sheet's scroll area is wired; the drawn sheet and the web are unchanged", () => {
  const editor = read("features", "CaseEditorSheet.tsx");
  assert.match(editor, /import \{ useKeyboardReveal \} from "\.\/useKeyboardReveal";/);
  assert.match(
    editor,
    /const reveal = useKeyboardReveal\(\{\s*enabled: nativeSheet && Platform\.OS === "ios",\s*reduced,\s*sheetTop: keyboardOffset,\s*hold: confirm,\s*shows,\s*\}\);/,
  );
  // A hook: called before the first return, so the hook order never changes.
  assert.ok(editor.indexOf("useKeyboardReveal({") < editor.indexOf("return ("));
  const native = editor.slice(editor.indexOf("if (nativeSheet) {"), editor.indexOf("<GuardedModal"));
  const drawn = editor.slice(editor.indexOf("<GuardedModal"));
  assert.match(native, /<ScrollView\s+\{\.\.\.reveal\}\s+style=/);
  // D-74: on the native sheet the bar sits above the scroll area whatever scrollHeader says, asking or not; only the
  // discard question (no keyboard) goes inside, under it. The drawn sheet keeps its scrollHeader reflow.
  assert.match(native, /\{bar\}\s*<ScrollView\s+\{\.\.\.reveal\}/);
  assert.equal((native.match(/\bbar\}/g) ?? []).length, 1, "one bar on the native sheet, outside the scroll");
  assert.doesNotMatch(native, /confirm && bar|scrollHeader\) && bar|scrollHeader && !confirm && bar/);
  // C3.6a (T-C3.6), table procedure: was `!scrollHeader && !confirm && bar` above the scroll and the same bar in it otherwise.
  // The drawn sheet's bar is above its scroll too, whatever its height, asking or not (D-74).
  assert.match(drawn, /\{bar\}\s*<ScrollView\s+ref=\{scrollRef\}/);
  assert.equal((drawn.match(/\bbar\}/g) ?? []).length, 1, "one bar on the drawn sheet, outside the scroll");
  assert.equal((editor.match(/\{\.\.\.reveal\}/g) ?? []).length, 1);
  assert.doesNotMatch(drawn, /reveal/);
  // Owner decision GAS2-U16-1 (a): the title is not capped or shrunk at accessibility sizes.
  // C3.6a (T-C3.6), table procedure: was read from the native branch. The title in the page, one element for both sheets; one that
  // fits the bar (seldom not) stands there, capped as the bar's words are, with the large content viewer.
  assert.match(native, /\{inBar \? null : heading\}/);
  const page = editor.slice(editor.indexOf(") : (", editor.indexOf("{inBar ? (")), editor.indexOf("const bar = ("));
  const title = page.slice(page.indexOf('accessibilityRole="header"'), page.indexOf("{title}"));
  assert.doesNotMatch(title, /maxFontSizeMultiplier|numberOfLines|adjustsFontSizeToFit/);
  assert.match(title, /fontSize: typeScale\.title2\.size,/);

  const hook = read("features", "useKeyboardReveal.ts");
  // No listener at all unless enabled on iOS; the props are empty otherwise.
  assert.match(hook, /if \(!enabled \|\| Platform\.OS !== "ios"\) return;/);
  assert.match(hook, /if \(!enabled\) return \{\};/);
  for (const event of ["keyboardDidShow", "keyboardDidChangeFrame", "keyboardDidHide"])
    assert.match(hook, new RegExp(`Keyboard\\.addListener\\("${event}"`));
  // S-138 (7) review: typing that changes the content's height reveals again while the keyboard is up; that reveal
  // acts only when the focused field's own height changed, and passes the change to focusScrollY.
  assert.match(
    hook,
    /onContentSizeChange: \(_w: number, h: number\) => \{\s*contentHeight\.current = h;[^}]*?if \(keyboardTop\.current !== null \|\| restore\.current !== null\) schedule\(true\);\s*\}/,
  );
  assert.match(hook, /if \(typing && grownBy === 0\) return;/);
  assert.match(hook, /margin: REVEAL_MARGIN,\s*grownBy,\s*\}\);/);
  assert.equal((hook.match(/\.remove\(\);/g) ?? []).length, 3, "every listener is removed");
  // The focused field, measured in the scroll content, then focusScrollY; Reduce Motion scrolls without animation.
  assert.match(hook, /TextInput\.State\.currentlyFocusedInput\(\)/);
  assert.match(hook, /input\.measureLayout\(\s*inner,/);
  assert.match(hook, /const inner = view\.getInnerViewRef\(\);/);
  assert.match(hook, /focusScrollY\(\{/);
  assert.match(hook, /keyboardViewport\(\{/);
  assert.match(hook, /scrollTo\(\{ y, animated: !latest\.current\.reduced \}\)/);
  assert.doesNotMatch(hook, /react-native-reanimated/);
  // Last pass (the race): the offset is kept by trackScroll; focusScrollY gets trackedScrollY, never a raw event.
  assert.doesNotMatch(hook, /offset\.current/);
  assert.match(hook, /scrollY: trackedScrollY\(track\.current\),/);
  assert.match(
    hook,
    /onScroll: \(e: NativeSyntheticEvent<NativeScrollEvent>\) => \{\s*track\.current = trackScroll\(track\.current, \{ kind: "scroll", y: e\.nativeEvent\.contentOffset\.y \}\);\s*\}/,
  );
  assert.match(hook, /onScrollBeginDrag: user,\s*onMomentumScrollBegin: user,/);
  assert.match(hook, /kind: "user", y: e\.nativeEvent\.contentOffset\.y/);
  // Every scrollTo of the hook is recorded as the target first.
  const scrollTos = hook.match(/scrollTo\(\{/g) ?? [];
  const recorded = hook.match(/track\.current = trackScroll\(track\.current, \{ kind: "scrollTo", y(: 0)? \}\);\s*(scroll\.current\?|view)\.scrollTo\(\{/g) ?? [];
  // C3.6a (S-887), table procedure: was 3. The fourth shows what takes a question's place from its top.
  assert.equal(scrollTos.length, 4);
  assert.equal(recorded.length, scrollTos.length);
});

test("S-138 (7) native check, last pass: the discard question opens at its first line; Keep editing goes back", () => {
  const hook = read("features", "useKeyboardReveal.ts");
  const effect = hook.slice(hook.indexOf("useLayoutEffect(() => {"), hook.indexOf("if (!enabled) return {};"));
  // A layout effect on the native sheet (iOS) only: held before any reveal from the same commit's layout runs.
  assert.match(effect, /if \(!enabled \|\| Platform\.OS !== "ios"\) return;\s*held\.current = hold;/);
  // Asking: the offset is saved and the area goes to its top at once (no animation).
  assert.match(effect, /saved\.current = trackedScrollY\(track\.current\);/);
  assert.match(effect, /scroll\.current\?\.scrollTo\(\{ y: 0, animated: false \}\);/);
  assert.match(effect, /\}, \[enabled, hold\]\);/);
  // Keep editing: back to the saved offset, clamped to the content's new height, once it is known.
  assert.match(effect, /restore\.current = saved\.current;/);
  assert.match(hook, /if \(!view \|\| held\.current\) return;\s*if \(restore\.current !== null\) \{/);
  assert.match(hook, /Math\.max\(0, contentHeight\.current - area\.current\.height\)/);
  assert.match(hook, /view\.scrollTo\(\{ y, animated: false \}\);/);
  // No reveal moves the area while the question shows.
  assert.match(hook, /if \(y === null \|\| held\.current\) return;/);
});

test("S-138 (7) native check, D-74: on the native sheet Keep editing, Discard and Crisis sit above the discard question", () => {
  const editor = read("features", "CaseEditorSheet.tsx");
  // The question's words are unchanged and written once.
  assert.equal((editor.match(/<Txt bold>Discard your changes\?<\/Txt>/g) ?? []).length, 1);
  assert.equal(
    (editor.match(/Only the edits in this window will be lost\. Saved cases stay\s+unchanged\./g) ?? []).length,
    1,
  );
  assert.match(editor, /const question = \(\s*<View ref=\{askRef\} accessible accessibilityLiveRegion="polite" style=\{\{ paddingHorizontal: space\.lg, paddingVertical: space\.md \}\}>\s*<Txt bold>Discard your changes\?<\/Txt>/);
  // C3.6a (T-C3.6), table procedure: was, on the drawn sheet, the question in the bar above its row, and both in the scroll. The bar
  // holds the three buttons on both sheets, and the question is the first thing under it.
  const bar = editor.slice(editor.indexOf("const bar = ("), editor.indexOf("const pinned = "));
  assert.doesNotMatch(bar, /question/);
  const order = ['"Keep editing"', 'title="Discard"', 'title="Crisis"'].map((t) => bar.indexOf(t));
  assert.ok(order.every((i, n) => i > 0 && (n === 0 || i > order[n - 1])), "Keep editing, Discard, Crisis");
  // On the native sheet the row is outside the scroll (above), and the question is the scroll's first child.
  const native = editor.slice(editor.indexOf("if (nativeSheet) {"), editor.indexOf("<GuardedModal"));
  assert.match(
    native,
    /contentContainerStyle=\{\{ paddingBottom: space\.md \}\}\s*>\s*\{confirm && question\}/,
  );
  assert.ok(native.indexOf("{bar}") < native.indexOf("<ScrollView"));
  assert.ok(native.indexOf("{confirm && question}") > native.indexOf("<ScrollView"));
  // The drawn sheet: the same. K1, table procedure: was space.md alone; the home bar's strip is at the end of it (k1-pull.test.ts).
  const drawn = editor.slice(editor.indexOf("<GuardedModal"));
  assert.ok(drawn.indexOf("{bar}") > 0 && drawn.indexOf("{bar}") < drawn.indexOf("<ScrollView"));
  assert.match(drawn, /contentContainerStyle=\{\{ paddingBottom: space\.md \+ strip \}\}\s*>\s*\{confirm && question\}/);
});
