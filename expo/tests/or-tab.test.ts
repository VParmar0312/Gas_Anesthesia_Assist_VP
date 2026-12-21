import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

// Y-03a (116th run): on an iPhone SE (375×667) the no-case OR tab opened with the glove switch, "Start a case", Log
// today and a badge, so the first crisis control started at 454 px and one card fit above the tab bar. The crisis
// chips now open the tab in both views, and the glove switch sits beside the tools. S-041 (D-74): the seven chips are
// now one Crisis chip that opens the crisis list (features/CrisisChip.tsx).
const src = fs.readFileSync(
  path.join(__dirname, "..", "app", "(tabs)", "or", "index.tsx"),
  "utf8",
);
const noCase = src.slice(src.indexOf('title="In the OR"'));

// U4.2 (S-086), table procedure (program §4.4): was "the glove switch follows the crisis list" (`{glove}` after
// crisisEntries.map). The spec moves glove mode, with OR-dim, into one control right after the Crisis chip in both views:
// one pressable beside the chip, in the chip's row (RoomRow), that opens both settings in place (fix pass 1).
test("Y-03a, U4.2: the Crisis chip comes first on the no-case OR tab; the room control shares its row, before Start a case", () => {
  const chips = noCase.indexOf("<CrisisChip />");
  const start = noCase.indexOf("Start a case (plan");
  const list = noCase.indexOf("crisisEntries.map");
  assert.ok(chips > 0 && chips < start, "chips before Start a case");
  assert.ok(list > start, "the crisis list after Start a case");
  const withCase = src.slice(src.indexOf("if (current)"), src.indexOf('title="In the OR"'));
  for (const [name, view] of [["with a case", withCase], ["without a case", noCase]] as const) {
    assert.match(view, /<RoomRow>\s*<CrisisChip \/>\s*<\/RoomRow>\s*\{early \? <Txt muted>\{meta\}<\/Txt> : null\}/, name);
    assert.equal(view.split("<RoomRow>").length - 1, 1, `${name}: one room row`);
  }
  // In the row the chip comes first, then the one room control: a single pressable naming both settings and their state.
  const row = src.slice(src.indexOf("function RoomRow("));
  const head = row.slice(0, row.indexOf("{open ? ("));
  assert.ok(head.indexOf("{children}") < head.indexOf("<PressableScale"), "the chip before the room control");
  assert.equal(head.split("<PressableScale").length - 1, 1, "one pressable");
  assert.doesNotMatch(head, /<Button\b/, "no bordered box beside the chip");
  // Fix pass 4 (copy), fix pass 8: one short visible line (roomWords): "Display" at the defaults, else the changed setting.
  assert.match(head, /const words = roomWords\(glove, dim\);/);
  assert.match(head, /<PressableScale[\s\S]*?>\s*(\{\/\*[^*]*\*\/\}\s*)?<Txt muted>\{words\}<\/Txt>\s*<Icon name=\{open \? "chevron-up" : "chevron-down"\} \/>\s*<\/PressableScale>/);
  assert.equal(head.split("<Txt").length - 1, 1, "one line of visible words on the control");
  // The spoken name is the visible words (WCAG 2.5.3).
  assert.match(head, /accessibilityLabel=\{words\.replace\(" · ", ", "\)\}/);
  assert.match(head, /aria-expanded=\{open\}\s*onPress=\{\(\) => setOpen\(!open\)\}/);
  assert.match(head, /minHeight: glove \? metrics\.gloveTarget : 44,/);
  // What it opens: glove mode (B-28) and OR-dim, each the kit's Choice, named as on the control.
  const panel = row.slice(row.indexOf("{open ? ("));
  assert.match(panel, /<Choice\s+label="Glove mode"\s+options=\{GLOVE_SETTINGS\}\s+value=\{glove \? "on" : "off"\}\s+display=\{sentence\}/);
  assert.match(panel, /preferencesStore\.update\(\(x\) => \(\{\s*\.\.\.x,\s*glove: v as \(typeof GLOVE_SETTINGS\)\[number\],\s*\}\)\)/);
  assert.match(src, /const GLOVE_SETTINGS = \["off", "on"\] as const;/);
  assert.doesNotMatch(panel, /<Button\b/, "the panel draws the kit's Choice, not its own buttons");
  assert.match(panel, /<Choice\s+label="OR-dim"\s+options=\{DIM_SETTINGS\}\s+value=\{dim\}\s+display=\{sentence\}/);
  assert.doesNotMatch(src, /Glove mode (on|off) · tap to turn|"Gloves: |"Dim: |`Dim: /, "no second glove switch, no second name for OR-dim");
});

test("Y-03a, S-041: the Crisis chip's spoken name starts with its visible word (WCAG 2.5.3)", () => {
  const chip = fs.readFileSync(
    path.join(__dirname, "..", "features", "CrisisChip.tsx"),
    "utf8",
  );
  assert.match(chip, /title="Crisis"\s+label="Crisis scenarios"/);
});
