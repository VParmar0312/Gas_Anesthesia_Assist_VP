// U3.3 fix (native feel): the case editor sheet's top bar. Cancel and Expand are text buttons in the action colour, and
// on the drawn sheet the sheet's Crisis is the same tinted chip as the stack bar's Crisis, so neither reads as a selected
// state and Crisis never outranks the footer's one filled primary. The drawn sheet is on every platform, iOS included:
// the log sheet, Quick Log, case tools and Suggestions open it without nativeSheet, so on the iPhone their Crisis turns
// from filled red to the tinted chip. Only the native sheet (Start a case and capture, nativeSheet) keeps its filled
// Crisis chip. D-74 and the crisis routes are pinned in crisis-chip.test.ts and app-lock.test.ts; this file checks only
// the look.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const read = (...p: string[]) => fs.readFileSync(path.join(__dirname, "..", ...p), "utf8");

test("U3.3 fix (native feel): the drawn sheet's Cancel is a plain text button and its Crisis is the bar's tinted chip, iOS included", () => {
  const editor = read("features", "CaseEditorSheet.tsx");
  const bar = editor.slice(editor.indexOf("const bar = ("), editor.indexOf("const pinned = "));
  assert.ok(bar.length > 100, "the bar is found");
  // C3.6a (T-C3.6), table procedure: was a kit Button of its own for the drawn sheet's Cancel, and Expand. The bar's Cancel is the native
  // sheet's text control on both (editor-layout.test.ts), and there is no Expand: only Discard and Crisis are buttons here.
  assert.deepEqual([...bar.matchAll(/<Button\s+capText\s+title="(\w+)"/g)].map((m) => m[1]), ["Discard", "Crisis"]);
  assert.equal(bar.match(/<Button\b/g)?.length, 2);
  assert.equal(bar.match(/<PressableScale\b/g)?.length, 1);
  // No bordered (subtle, non-danger) button is left in the bar.
  // C3.6c (T-C3.6, S-888 item 78), table procedure: was Discard and Crisis both subtle, the same red pill side by side. Crisis alone
  // has a pill; Discard is words in the danger colour.
  const buttons = [...bar.matchAll(/<Button\b[\s\S]*?\/>/g)].map((m) => m[0]);
  for (const b of buttons) assert.match(b, /\bdanger\b/);
  assert.deepEqual(buttons.map((b) => [/title="(\w+)"/.exec(b)![1], /\bsubtle\b/.test(b), /\bplain\b/.test(b)]), [["Discard", false, true], ["Crisis", true, false]]);
  // Crisis: on the drawn sheet (every platform, iOS included) subtle danger, as the stack bar's Crisis chip
  // (components/ui/index.tsx); on the native sheet it stays filled, the bar's only filled control (U2.2 fix,
  // editor-layout.test.ts).
  const crisis = bar.slice(bar.indexOf('title="Crisis"'));
  const crisisButton = crisis.slice(0, crisis.indexOf("/>")).replace(/\/\/.*$/gm, "");
  assert.match(crisisButton, /\bdanger\b[\s\S]*\bsubtle=\{!nativeSheet\}/);
  assert.doesNotMatch(crisisButton.replace(/subtle=\{!nativeSheet\}/, ""), /\bsubtle\b/, "no unconditional subtle");
  assert.match(read("components", "ui", "index.tsx"), /<Button\s+title="Crisis"\s+subtle\s+danger/);
  // The plain kit button: no fill, no border, the action colour (D-60: teal is the action).
  const button = read("components", "ui", "Button.tsx");
  assert.match(button, /const ground = plain\s*\?\s*"transparent"/);
  assert.match(button, /: plain\s*\?\s*"transparent"\s*: subtle/);
  // C2.2 (round 3 read), table procedure: was t.accent alone; in a sheet opened from the OR tab's case, where no button is
  // filled, it is the text colour (S-108).
  assert.match(button, /color: plain\s*\? filled\s*\? t\.accent\s*: t\.text\s*: ring/);
});

test("U3.3 third fix pass (native feel): the drawn sheet opens with focus on its title, not a ring on Cancel (web only)", () => {
  const editor = read("features", "CaseEditorSheet.tsx").replace(/\/\/.*$/gm, "");
  const first = editor.slice(editor.indexOf("function SheetFirstFocus("), editor.indexOf("export function CaseEditorSheet("));
  assert.ok(first.length > 100, "the first-focus helper is found");
  // Web only, and never over a field that already took focus (autoFocus): only then does the title take it.
  assert.match(first, /if \(Platform\.OS !== "web"\) return;/);
  assert.match(first, /if \(!heading\?\.focus \|\| \(active && box\?\.contains\?\.\(active\)\)\) return;/);
  assert.match(first, /heading\.focus\(\{ preventScroll: true \}\);/);
  // Drawn in the drawn sheet only, inside the modal (so before the focus trap's own effect), right after the title,
  // whose box is a script-only focus target on the web that draws no ring.
  const drawn = editor.slice(editor.indexOf("<GuardedModal"));
  const native = editor.slice(editor.indexOf("<GuardedSheet"), editor.indexOf("<GuardedModal"));
  assert.doesNotMatch(native, /SheetFirstFocus|ref=\{titleRef\}|ref=\{sheetRef\}/, "the native sheet is unchanged");
  assert.match(drawn, /<View\s+ref=\{sheetRef\}\s+accessibilityViewIsModal/);
  // C3.6a (T-C3.6), table procedure: was read inside the drawn branch, over the form. The same box, one for both sheets, in the bar
  // or, for a title too long for it, in the page over the form.
  assert.match(drawn, /\{inBar \? null : heading\}\s*<SheetFirstFocus title=\{titleRef\} sheet=\{sheetRef\} \/>\s*\{form\}/);
  assert.match(editor, /\) : inBar \? \(\s*heading\s*\) : null\}/);
  assert.match(
    editor,
    /<View\s+ref=\{titleRef\}\s+tabIndex=\{Platform\.OS === "web" \? -1 : undefined\}\s+style=\{\[Platform\.OS === "web" \? \{ outlineStyle: "solid", outlineWidth: 0 \} : undefined, inBar \? \{ flex: 1 \} : undefined\]\}\s*>\s*\{inBar \? \(\s*<Text\s+ref=\{wordsRef\}\s+accessibilityRole="header"/,
  );
  assert.equal((editor.match(/<SheetFirstFocus\b/g) ?? []).length, 1);
});
