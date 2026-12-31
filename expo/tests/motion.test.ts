/**
 * U2.4 (S-078): motion on the case page. The tokens, which tick finishes a section (it folds after foldDelayMs and is
 * felt), a case just built that stands whole at once, and the rules every new animation keeps: a Reduce Motion path,
 * nothing looping, no percentage height, no Reanimated. Synthetic checklist items only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { metrics } from "../constants/theme";
import * as caseMotion from "../features/caseMotion";
import type { CaseItem } from "../content/caseWorkspace";

const { sectionsCompleted } = caseMotion;
const root = join(__dirname, "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");

const item = (text: string, section: CaseItem["section"], done = false): CaseItem => ({
  text,
  section,
  kind: "do",
  done,
  from: "setup",
  phase: "Before the case",
});

test("U2.4: the motion tokens; the answer-to-a-tap fade stays within 200 ms", () => {
  // C3.1 (T-C3.1), table procedure (program §4.4): was the six without exitMs, swapMs, sweepMs and staggerCap.
  assert.deepEqual(metrics.motion, {
    pressMs: 90,
    exitMs: 120,
    settleMs: 160,
    swapMs: 180,
    expandMs: 200,
    fillMs: 240,
    sweepMs: 480,
    staggerMs: 60,
    staggerCap: 6,
    foldDelayMs: 600,
  });
  assert.ok(metrics.motion.expandMs <= 200);
});

test("U2.4: a tick that fills its section finishes it; other changes do not", () => {
  const before = [item("Synthetic step A", "preop", true), item("Synthetic step B", "preop"), item("Synthetic step C", "room")];
  const ticked = before.map((x, k) => (k === 1 ? { ...x, done: true } : x));
  assert.deepEqual(sectionsCompleted(before, ticked, "full"), ["preop"]);
  // The same list, an untick, a tick that leaves the section short, an added or deleted line: nothing finished.
  assert.deepEqual(sectionsCompleted(before, before, "full"), []);
  assert.deepEqual(sectionsCompleted(ticked, before, "full"), []);
  const partial = [item("Synthetic step D", "room"), item("Synthetic step E", "room")];
  assert.deepEqual(sectionsCompleted(partial, [{ ...partial[0], done: true }, partial[1]], "full"), []);
  assert.deepEqual(sectionsCompleted(before, [...ticked, item("Synthetic step F", "room")], "full"), []);
  assert.deepEqual(sectionsCompleted(before, ticked.slice(0, 2), "full"), []);
  // A section already finished is not finished again by a tick elsewhere.
  const done = [item("Synthetic step G", "preop", true), item("Synthetic step H", "room")];
  assert.deepEqual(sectionsCompleted(done, [done[0], { ...done[1], done: true }], "full"), ["room"]);
});

// C3.6c (T-C3.6, S-888 item 31), table procedure: was "a captured case assembles on its first show only" and S-136's three tests of
// the mark that Capture left for it (it lapsed after 5 s, was one case's alone, and was read once). The rise was over before the
// sheet had uncovered the page, so it is taken out with its mark: no page can now move for a mark left behind by a crisis detour.
test("S-888 (31), S-136: a case Capture just built stands whole at once: no mark is left for its page, and nothing moves its sections", () => {
  assert.deepEqual(Object.keys(caseMotion).sort(), ["lineKeys", "sectionsCompleted"], "nothing is kept between Capture and the page");
  for (const f of ["features/capture/CaptureSheet.tsx", "features/CaseSections.tsx", "features/case/ChecklistHeading.tsx", "features/case/CasePage.tsx"])
    assert.doesNotMatch(read(f), /JustCaptured|<(Motion)?(Assemble|Appear|Rise)\b/, f);
  assert.match(read("features/CaseSections.tsx"), /\{groups\.map\(\(g\) => \(\s*<React\.Fragment key=\{g\.section\}>\s*<ChecklistSection\b/);
  assert.match(read("features/capture/CaptureSheet.tsx"), /feel\("caseBuilt"\);/, "it is still felt");
});

test("U2.4: every animation in SectionMotion has a Reduce Motion path and reads the motion tokens", () => {
  const src = read("components/flow/SectionMotion.tsx");
  const parts = src.split(/(?=export function )/).filter((p) => p.startsWith("export function"));
  const animated = parts.filter((p) => /Animated\.timing/.test(p));
  // C2.7 (T-C2.7), table procedure: was 3; the tube's float is the fourth, under the same rules below. C3.3 (T-C3.3), table
  // procedure: was 4. C3.6c (T-C3.6), table procedure: the one part that timed nothing was Assemble, which is gone; none is left.
  // C3.7 (T-C3.7, S-888 item 35), table procedure: was 3; the tube's level and its float are the kit's Level (MotionLevel), whose end state
  // with Reduce Motion and with no engine is in tests/motion-kit.test.ts. Neither sets a value itself.
  assert.equal(animated.length, 1, "TurnChevron");
  const level = parts.filter((p) => !animated.includes(p));
  assert.deepEqual(level.map((p) => p.slice(16, p.indexOf("("))), ["RailFill", "FloatTravel"]);
  for (const p of level) {
    assert.match(p, /<MotionLevel f=\{f\} inset=\{INSET\} across=\{across\}>/);
    assert.doesNotMatch(p, /setValue|Animated|useLayoutEffect|onLayout/);
  }
  for (const p of animated) {
    const name = p.slice(16, p.indexOf("("));
    assert.match(p, /useReducedMotion\(\)/, name);
    assert.match(p, /if \(reduced[^)]*\) \{\s*\w+\.setValue\(/, `${name}: set at once`);
    assert.match(p, /duration: metrics\.motion\.(expandMs|fillMs)/, name);
  }
  assert.match(src, /outputRange: \["0deg", "180deg"\]/);
});

test("U2.4: nothing loops on the case page, and no fill is a percentage height (S-050)", () => {
  const flow = readdirSync(join(root, "components", "flow"))
    .filter((f) => /\.tsx?$/.test(f))
    .map((f) => `components/flow/${f}`);
  for (const f of [...flow, "features/CaseSections.tsx", "features/caseMotion.ts"]) {
    const s = read(f);
    assert.doesNotMatch(s, /Animated\.loop|setInterval\(|react-native-reanimated/, f);
  }
  const motion = read("components/flow/SectionMotion.tsx");
  // C3.7, table procedure: was no height at all; the float's box is as high as it is wide, in points. Nothing is a percentage.
  assert.deepEqual(motion.match(/height:[^,}]*/g), ["height: size"]);
  assert.doesNotMatch(motion.replace(/\/\*[\s\S]*?\*\//g, ""), /%/);
  const rail = read("components/flow/Rail.tsx");
  assert.match(rail, /<RailFill\s+f=\{f\}/);
  const section = read("components/flow/ChecklistSection.tsx");
  assert.match(section, /<TurnChevron open=\{open\}/);
  assert.doesNotMatch(section, /ChevronUp/);
});

test("U2.4: a finished section folds after foldDelayMs (at once with Reduce Motion), its timer is cleared, and it is felt", () => {
  const page = read("features/CaseSections.tsx");
  // No remount on the first unfinished section: that closed a finished section at once.
  assert.doesNotMatch(page, /key=\{`\$\{g\.section\}-\$\{g\.section === firstOpen\}`\}/);
  assert.match(page, /open=\{isOpen\(g\.section\)\}/);
  assert.match(page, /onOpenChange=\{\(v\) => setOpen\(g\.section, v\)\}/);
  assert.match(page, /sectionsCompleted\(seen\.list, c\.checklist, depth, plannedAnesthesia\(c\)\)/);
  assert.match(page, /const hold = reduced\s*\?\s*\[\]/);
  assert.match(page, /setTimeout\([\s\S]*?metrics\.motion\.foldDelayMs,\s*\);\s*return \(\) => clearTimeout\(timer\);/);
  assert.match(page, /if \(!fold\) return;\s*feel\("sectionComplete"\);/);
});
