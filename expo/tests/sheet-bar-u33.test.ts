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

test("U3.3 fix (native feel): the drawn sheet's Cancel and Expand are plain text buttons and its Crisis is the bar's tinted chip, iOS included", () => {
  const editor = read("features", "CaseEditorSheet.tsx");
  const bar = editor.slice(editor.indexOf("const bar = ("), editor.indexOf("const footer ="));
  assert.ok(bar.length > 100, "the bar is found");
  // Cancel on the drawn sheet, Expand (the native sheet's Cancel is its own text Pressable, editor-layout.test.ts).
  assert.match(bar, /<Button\s+title=\{confirm \? "Keep editing" : closeLabel\}\s+plain\b/);
  assert.match(bar, /<Button\s+title=\{expanded \? "Shrink" : "Expand"\}\s+hint="Changes the height of the editor"\s+plain\b/);
  // No bordered (subtle, non-danger) button is left in the bar: only Discard and Crisis are subtle, both danger.
  const subtle = [...bar.matchAll(/<Button\b[\s\S]*?\/>/g)].map((m) => m[0]).filter((b) => /\bsubtle\b/.test(b));
  assert.equal(subtle.length, 2);
  for (const b of subtle) assert.match(b, /\bdanger\b/);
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
  assert.match(
    drawn,
    /<View\s+ref=\{titleRef\}\s+tabIndex=\{Platform\.OS === "web" \? -1 : undefined\}\s+style=\{\s*Platform\.OS === "web"\s*\?\s*\{ outlineStyle: "solid", outlineWidth: 0 \}\s*: undefined\s*\}\s*>\s*<Text\s+accessibilityRole="header"/,
  );
  assert.match(drawn, /\{title\}\s*<\/Text>\s*<\/View>\s*<SheetFirstFocus title=\{titleRef\} sheet=\{sheetRef\} \/>\s*\{children\}/);
  assert.equal((editor.match(/<SheetFirstFocus\b/g) ?? []).length, 1);
});
