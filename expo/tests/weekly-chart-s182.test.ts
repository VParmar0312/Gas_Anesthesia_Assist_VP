/**
 * S-182: at the largest text size the weekly review's day labels grew taller than the bar row's fixed 72 px, and the
 * bars rose over "n last week" above them (scripts/dynamic-type-check.js overlap mode, /weekly-review at AX5, scene
 * demo: 24.7 px before). The row now has no fixed height; each bar sits in a fixed 44 px slot that holds no text, and
 * its day label follows the slot in normal flow, so a taller label pushes the row down.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { fileText } from "./helpers/source";

const flat = (s: string) => s.replace(/\s+/g, " ");

test("S-182: the weekly chart row has no fixed height and each bar sits in a 44 px slot above its label", () => {
  const review = flat(fileText("app/weekly-review.tsx"));
  const label = review.indexOf("accessibilityLabel={r.byDay");
  const map = review.indexOf("r.byDay.map((d, i) => (", label);
  assert.ok(label > 0 && map > label, "the chart row and its one map");
  const row = review.slice(label, map);
  assert.doesNotMatch(row, /height: 72/, "no fixed row height: a grown label would lift the bars out of it");
  assert.match(row, /alignItems: "flex-start"/, "columns hang from the row's top");
  const end = review.indexOf("{DAY[i]}", map);
  assert.ok(end > map, "the day label inside the map");
  const column = review.slice(map, end);
  const slot = column.search(/<View style=\{\{ height: 44, width: "100%", justifyContent: "flex-end", alignItems: "center", \}\} >/);
  const bar = column.indexOf("height: Math.max(2, (d.n / most) * 44)");
  // C1.4 (T-C1.4), table procedure: the Txt here was written `size={12}`; the 12 pt tag is the label role now (12/17, 600, capped at 2.0x).
  const txt = column.indexOf('<Txt role="label" muted>');
  assert.ok(slot > 0, "a fixed 44 px slot for the bar");
  assert.ok(slot < bar && bar < txt, "the bar is inside the slot and the label comes after it");
  assert.equal(column.slice(slot, txt).match(/<Txt/g), null, "the fixed-height slot holds no text");
  assert.match(column.slice(bar, txt), /^[^<]*\}\} \/> <\/View> $/, "the slot closes right after the bar, before the label");
});

/**
 * S-182 fix (stranger review): at the emulated largest size the bar's Back and Crisis grew to about 72 and 85 px in the
 * 64 px web bar, ran out of it and covered the bar title. On iOS both were already capped at BAR_TEXT_MAX_SCALE
 * (maxFontSizeMultiplier) and the bar title is a fixed font (react-native-screens RNSScreenStackHeaderConfig.mm:
 * RCTFont scaleMultiplier 1.0); the web drops maxFontSizeMultiplier, so the emulation did not know. The web now carries
 * the bar cap as data-fscap, and scripts/dynamic-type-check.js keeps the bar title at its size and checks the bar
 * (--bar: Back, Crisis and the title inside the bar, apart, the title whole).
 */
test("S-182 fix: on the web the bar's capped Back and bar buttons carry their cap, and the check keeps the bar title fixed", () => {
  const txt = flat(fileText("components/ui/Txt.tsx"));
  assert.match(
    txt,
    /export const BAR_CAP_MARK: \{ dataSet\?: \{ fscap: string \} \} = Platform\.OS === "web" \? \{ dataSet: \{ fscap: String\(BAR_TEXT_MAX_SCALE\) \} \} : \{\};/,
    "the web mark is the bar's own cap, and nothing on iOS",
  );
  assert.match(flat(fileText("components/ui/BarBack.tsx")), /accessibilityLabel="Back" \{\.\.\.BAR_CAP_MARK\}/, "the kit's Back");
  assert.match(
    flat(fileText("components/ui/Button.tsx")),
    /maxFontSizeMultiplier=\{bar \? BAR_TEXT_MAX_SCALE : undefined\} \{\.\.\.textCap\} \{\.\.\.\(bar \|\| capText \? BAR_CAP_MARK : null\)\}/,
    "a bar button (the header Crisis) and a capped button",
  );
  const script = fileText("../scripts/dynamic-type-check.js");
  assert.match(script, /const BAR_TITLE = '\[role="heading"\]\[aria-level="1"\]';/);
  assert.match(script, /if \(el\.closest\(BAR_TITLE\)\) cap = 1;/, "the bar title is a fixed font on iOS");
  assert.match(script, /const bar = args\.includes\("--bar"\);/);
  assert.match(script, /i\.bottom > r\.bar\.bottom \+ 0\.01 \|\| i\.top < r\.bar\.top - 0\.01/, "each item inside the bar");
  assert.match(script, /overTitle: name !== "title" && cross\(x, titleText\)/, "Back and Crisis apart from the title");
});
