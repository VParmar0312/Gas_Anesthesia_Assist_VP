import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

// Y-02b: v1 screens use at least 12 px text, as Gas 2.0 screens do. S-009 (run 139): the calculator tab row, the one
// 11 px exception, now uses the 12 pt label role too (it fits four across on an iPhone SE with a 2 pt icon gap), and
// v1 text takes its size from textRoles (constants/theme.ts), so no raw size is left to drift.
test("Y-02b, S-009: no text under 12 px on the v1 screens, with no exception", () => {
  const dir = path.join(__dirname, "..", "app", "appstore");
  const files = ["airway.tsx", "references.tsx", "calculators.tsx", "pediatric.tsx", "crisis/[protocolId].tsx", "crisis/index.tsx"];
  const small: string[] = [];
  for (const f of files) {
    const src = fs.readFileSync(path.join(dir, f), "utf8");
    for (const m of src.matchAll(/^\s*(\w+)?:?.*fontSize: (\d+)/gm))
      if (Number(m[2]) < 12) small.push(`${f}: ${m[0].trim().slice(0, 60)}`);
  }
  assert.deepEqual(small, []);
});

test("S-009: v1 screens size text only through textRoles, and every role is at least 12 px", async () => {
  const { textRoles } = await import("../constants/theme");
  for (const [k, v] of Object.entries(textRoles)) assert.ok(v.fontSize >= 12, k);
  const dir = path.join(__dirname, "..", "app", "appstore");
  for (const f of ["airway.tsx", "references.tsx", "calculators.tsx", "pediatric.tsx", "crisis/[protocolId].tsx", "crisis/index.tsx"]) {
    const src = fs.readFileSync(path.join(dir, f), "utf8");
    assert.doesNotMatch(src, /fontSize:\s*\d/, `${f}: a raw font size`);
    assert.match(src, /textRoles\./, `${f}: uses the roles`);
  }
});

// S-009 unit 5 (04 §2.4 "instrument numerals"): every computed value on the v1 calculators and pediatric screens is set
// in tabular figures, so a number keeps its width while a slider changes it (no jitter under the thumb).
test("S-009: v1 computed values use tabular figures", () => {
  const dir = path.join(__dirname, "..", "app", "appstore");
  const want: Record<string, string[]> = {
    "calculators.tsx": ["inputValue", "resultValue", "concValue", "riskScore", "abxValue"],
    "pediatric.tsx": ["inputValue", "resultValue", "infoValue", "vitalsValue"],
  };
  for (const [f, names] of Object.entries(want)) {
    const src = fs.readFileSync(path.join(dir, f), "utf8");
    for (const n of names) {
      const line = src.match(new RegExp(`^  ${n}: \\{[^\\n]*`, "m"))?.[0] ?? "";
      assert.match(line, /textRoles\.numeral|tabular-nums/, `${f} ${n}`);
    }
  }
});

// S-448 (22 Dec 2026): at the largest text size on the phone the weight's "kg" ran out of its card, the v1 crisis steps'
// number was cut to an unreadable corner in a 30 pt box, and the dantrolene doses stood in three narrow columns.
test("S-448: at a large text size v1 values go under their labels and a crisis step's number stays readable", () => {
  const src = (f: string) => fs.readFileSync(path.join(__dirname, "..", "app", "appstore", f), "utf8").replace(/\s+/g, " ");
  for (const f of ["calculators.tsx", "pediatric.tsx"]) assert.match(src(f), /inputRow: \{ flexDirection: 'row', flexWrap: 'wrap',/, f);
  assert.match(src("calculators.tsx"), /large && styles\.resultLabelLarge/);
  assert.match(src("calculators.tsx"), /resultLabelLarge: \{ minWidth: '60%' \}/);
  const crisis = src("crisis/[protocolId].tsx");
  // The number's cap and its box's growth are one constant, and the box has the same size ticked or not (S-318: a tick
  // moves no step).
  assert.match(crisis, /const box = STEP_NUMBER_BOX \* Math\.min\(Math\.max\(fontScale, 1\), STEP_NUMBER_MAX_SCALE\);/);
  assert.match(crisis, /<Text maxFontSizeMultiplier=\{STEP_NUMBER_MAX_SCALE\} style=\{styles\.stepNumberText\}>/);
  assert.match(crisis, /\{ width: box, height: box \}/);
  assert.match(crisis, /styles\.dantroleneResults, large && styles\.dantroleneResultsLarge/);
});

// S-457 (22 Dec 2026): at 2.6 to 3.6 times the text size "15.8 mL max" ran off the screen on the Local tab, and a tube
// size broke inside the number ("14." over "5") on the pediatric page.
test("S-457: at a large text size a volume, a tube size, a vital sign and a dose have the whole width", () => {
  const src = (f: string) => fs.readFileSync(path.join(__dirname, "..", "app", "appstore", f), "utf8").replace(/\s+/g, " ");
  const calc = src("calculators.tsx");
  assert.match(calc, /concRow: \{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 8,/);
  // The unit runs on from its number in one text.
  assert.match(calc, /\{large \? \( <Text style=\{\[styles\.resultValue, styles\.shrinks, [^>]*> \{value\} \{unit && <Text style=\{styles\.resultUnit\}> \{unit\}<\/Text>\} <\/Text>/);
  assert.equal(calc.match(/styles\.genderBtn, !large && styles\.half/g)?.length, 8);
  assert.equal(calc.match(/styles\.genderRow, large && styles\.stacked/g)?.length, 4);
  for (const f of [calc, src("pediatric.tsx")]) assert.match(f, /stacked: \{ flexDirection: 'column', flexWrap: 'nowrap' \}/);
  const peds = src("pediatric.tsx");
  assert.match(peds, /\(wide \|\| large\) && styles\.resultCardWide/);
  assert.match(peds, /style=\{large \? styles\.infoStack : styles\.infoRow\}/);
  assert.equal(peds.match(/styles\.vitalsCell, !large && styles\.vitalsHalf/g)?.length, 4);
});
