// S-114: three kit nits found once FEATURES.kit listed every file in components/ui. Each assertion fails on the code
// before S-114 (5b4c2bf): the static chip had no box of its own, every RowGroup hairline started at 16, and a wrapped
// Segmented left one segment alone under two. The screenshots are in the S-114 ledger row.
import { test } from "node:test";
import assert from "node:assert/strict";
import { fileText } from "./helpers/source";

const flat = (p: string) => fileText(p).replace(/\s+/g, " ");

test("S-114: a static chip sits centred in a box as tall as a pressable chip, so it lines up beside them", () => {
  const chip = flat("components/ui/Chip.tsx");
  const staticChip = chip.slice(chip.indexOf("if (!onPress)"), chip.indexOf("<PressableScale"));
  assert.ok(staticChip.length > 0, "found the static branch");
  // The outer box: at the row's leading edge, a chip's target tall (64 in glove mode), the fill centred in it.
  assert.match(
    staticChip,
    /return \( <View style=\{\{ alignSelf: "flex-start", maxWidth: "100%", minHeight: glove \? metrics\.gloveTarget : metrics\.target, justifyContent: "center", \}\} > <View onLayout=\{onLayout\} style=\{\[style, \{ backgroundColor: c\.neutral\.fill \}\]\}> \{body\} <\/View> <\/View> \);/,
  );
  // The fill keeps the measured corner rule and no press state or button role.
  assert.doesNotMatch(staticChip, /accessibilityRole|onPress=/);
  // The pressable chip's target is the same expression, so the two heights cannot drift apart.
  assert.match(chip, /const target = onPress \? \(glove \? metrics\.gloveTarget : metrics\.target\) : 0;/);
  assert.match(chip, /minHeight: target,/);
});

test("S-114: a RowGroup hairline starts at the text of the row above it, after its leading icon", () => {
  const src = fileText("components/ui/Row.tsx");
  const row = flat("components/ui/Row.tsx");
  // One set of numbers for the row's layout and the hairline's inset.
  assert.match(src, /^const ROW_PADDING = 16;$/m);
  assert.match(src, /^const ROW_GAP = 12;$/m);
  assert.match(src, /^const ROW_ICON = 20;$/m);
  assert.match(row, /gap: ROW_GAP, minHeight: glove \? metrics\.gloveTarget : metrics\.target, paddingHorizontal: ROW_PADDING,/);
  // ROW_ICON is the size Row draws its icon at: Icon's default size, scaled by the font scale through scaledIconSize.
  assert.match(row, /const iconMark = icon \? <Icon name=\{icon\} color=\{t\.muted\} scale=\{fontScale\} \/> : null;/);
  const icon = flat("components/ui/Icon.tsx");
  assert.match(icon, /size: base = 20,/);
  assert.match(icon, /return Math\.round\(base \* Math\.min\(2, Math\.max\(1, scale\)\)\);/);
  assert.match(icon, /const size = scaledIconSize\(base, scale\);/);
  // Under a Row with an icon, before rows stack: padding + icon + gap. Otherwise the side padding.
  assert.match(
    row,
    /const icon = React\.isValidElement<\{ icon\?: IconName \}>\(row\) && row\.type === Row && row\.props\.icon !== undefined; return icon && fontScale < ACCESSIBILITY_SCALE \? ROW_PADDING \+ scaledIconSize\(ROW_ICON, fontScale\) \+ ROW_GAP : ROW_PADDING;/,
  );
  // The hairline reads the row above it (UIKit puts the separator on the cell above) and the window's font scale.
  const group = row.slice(row.indexOf("export function RowGroup"));
  assert.match(group, /const \{ fontScale \} = useWindowDimensions\(\);/);
  assert.match(group, /marginLeft: separatorInset\(rows\[i - 1\], fontScale\),/);
  assert.doesNotMatch(row, /marginLeft: 16/);
});

test("S-114: Segmented stacks into one full-width column once its segments would wrap, never 2 + 1", () => {
  const seg = flat("components/ui/Segmented.tsx");
  assert.match(fileText("components/ui/Row.tsx"), /^export const ACCESSIBILITY_SCALE = 1\.35;$/m);
  assert.match(seg, /import \{ ACCESSIBILITY_SCALE \} from "\.\/Row";/);
  // From xxxLarge up, or when a segment was measured on a lower line than the first (the web reports font scale 1).
  // The measure holds for one window width, font scale and number of segments; a change starts again in a row.
  assert.match(seg, /const layoutKey = `\$\{width\}:\$\{fontScale\}:\$\{options\.length\}`;/);
  assert.match(seg, /const stacked = fontScale >= ACCESSIBILITY_SCALE \|\| wrappedAt === layoutKey;/);
  assert.match(
    seg,
    /const measure = \(i: number\) => \(e: LayoutChangeEvent\) => \{ if \(stacked\) return; if \(tops\.current\.key !== layoutKey\) tops\.current = \{ key: layoutKey, ys: \[\] \}; const ys = tops\.current\.ys; ys\[i\] = e\.nativeEvent\.layout\.y; const first = ys\[0\]; if \(first !== undefined && ys\.some\(\(y\) => y !== undefined && Math\.abs\(y - first\) > 1\)\) setWrappedAt\(layoutKey\); \};/,
  );
  // C3.4 (T-C3.4), table procedure: was `onLayout={measure(i)}`. The same reading is taken of every segment, and its width with it.
  assert.match(seg, /onLayout=\{\(e\) => \{ measure\(i\)\(e\); place\(i, e\); \}\}/);
  // Stacked: one column, no wrapping, each segment the column's full width and only as tall as its content.
  assert.match(seg, /flexDirection: stacked \? "column" : "row", flexWrap: stacked \? "nowrap" : "wrap",/);
  assert.match(seg, /flexGrow: stacked \? 0 : 1,/);
  assert.doesNotMatch(seg, /alignItems: "flex-start"/, "the column stretches its segments");
});
