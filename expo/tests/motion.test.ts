/**
 * U2.4 (S-078): motion on the case page. The tokens, which tick finishes a section (it folds after foldDelayMs and is
 * felt), the one-shot that assembles a captured case once, and the rules every new animation keeps: a Reduce Motion
 * path, nothing looping, no percentage height, no Reanimated. Synthetic checklist items only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { metrics } from "../constants/theme";
import {
  JUST_CAPTURED_TTL_MS,
  clearJustCaptured,
  isJustCaptured,
  markJustCaptured,
  sectionsCompleted,
} from "../features/caseMotion";
import type { CaseItem } from "../content/caseWorkspace";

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

test("U2.4: a captured case assembles on its first show only", () => {
  // C3.3 (T-C3.3), table procedure: assembleDelay's three lines went with it. The wait of each section, and its cap of 300 ms,
  // is the kit's: tests/tick-fold-c33.test.ts reads it from the drawn motion under both engines.
  assert.equal(isJustCaptured("case-synthetic-1"), false);
  markJustCaptured("case-synthetic-1");
  assert.equal(isJustCaptured("case-synthetic-2"), false);
  assert.equal(isJustCaptured("case-synthetic-1"), true);
  assert.equal(isJustCaptured("case-synthetic-1"), true, "reading twice in one mount is safe");
  clearJustCaptured("case-synthetic-2");
  assert.equal(isJustCaptured("case-synthetic-1"), true, "clearing another case leaves this one");
  clearJustCaptured("case-synthetic-1");
  assert.equal(isJustCaptured("case-synthetic-1"), false, "a later show does not assemble again");
  const page = read("features/CaseSections.tsx");
  // C3.3 (T-C3.3), table procedure: was one answer kept for the whole visit (`const [assemble] = useState(...)`), so a section that
  // left and came back assembled again. Each asks as it is first drawn; tests/tick-fold-c33.test.ts draws one that comes back.
  assert.match(page, /const assembles = \(\) => isJustCaptured\(c\.id\);\s*useEffect\(\(\) => clearJustCaptured\(c\.id\), \[c\.id\]\);/);
  assert.match(page, /<Assemble key=\{g\.section\} when=\{assembles\} index=\{index\}>/);
  const capture = read("features/capture/CaptureSheet.tsx");
  assert.match(capture, /if \(items\.length === 1\) markJustCaptured\(items\[0\]\.id\);/);
});

test("U2.4: every animation in SectionMotion has a Reduce Motion path and reads the motion tokens", () => {
  const src = read("components/flow/SectionMotion.tsx");
  const parts = src.split(/(?=export function )/).filter((p) => p.startsWith("export function"));
  const animated = parts.filter((p) => /Animated\.timing/.test(p));
  // C2.7 (T-C2.7), table procedure: was 3; the tube's float is the fourth, under the same rules below. C3.3 (T-C3.3), table
  // procedure: was 4; Assemble is the kit's own motion, and nothing here times it a second time.
  assert.equal(animated.length, 3, "TurnChevron, RailFill, FloatTravel");
  assert.deepEqual(parts.filter((p) => !animated.includes(p)).map((p) => p.replace(/\s+/g, " ").trim()), [
    "export function Assemble({ when, index, children }: PropsWithChildren<{ when: () => boolean; index: number }>) { const [on] = useState(when); return <MotionAssemble on={on} index={index}>{children}</MotionAssemble>; }",
  ]);
  for (const p of animated) {
    const name = p.slice(16, p.indexOf("("));
    assert.match(p, /useReducedMotion\(\)/, name);
    assert.match(p, /if \(reduced[^)]*\) \{\s*\w+\.setValue\(/, `${name}: set at once`);
    assert.match(p, /duration: metrics\.motion\.(expandMs|fillMs)/, name);
  }
  assert.match(src, /outputRange: \["0deg", "180deg"\]/);
  assert.match(src, /transformOrigin: "bottom", transform: \[\{ scaleY: scale \}\]/);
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
  assert.doesNotMatch(motion, /height:/);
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

// S-136: Capture marks the case as soon as it is stored but opens it only while its form is still in front. A mark
// left behind by a detour (crisis) must not make that case assemble when it is opened minutes later. Times are passed
// in; nothing here waits. Each test clears the slot, which the whole file shares.
test("S-136: a mark older than JUST_CAPTURED_TTL_MS does not assemble, and stays lapsed", () => {
  const t0 = 1_000_000;
  assert.equal(JUST_CAPTURED_TTL_MS, 5000);
  markJustCaptured("case-synthetic-3", t0);
  assert.equal(isJustCaptured("case-synthetic-3", t0 + JUST_CAPTURED_TTL_MS + 1), false, "opened late: no assembly");
  assert.equal(isJustCaptured("case-synthetic-3", t0), false, "the lapsed mark was dropped, not kept for later");
  // The last instant inside the window still counts.
  markJustCaptured("case-synthetic-3", t0);
  assert.equal(isJustCaptured("case-synthetic-3", t0 + JUST_CAPTURED_TTL_MS), true);
  clearJustCaptured("case-synthetic-3");
  assert.equal(isJustCaptured("case-synthetic-3", t0), false);
});

test("S-136: another case neither consumes nor clears the mark", () => {
  const t0 = 2_000_000;
  markJustCaptured("case-synthetic-4", t0);
  assert.equal(isJustCaptured("case-synthetic-5", t0 + 10), false, "an unrelated case page does not assemble");
  clearJustCaptured("case-synthetic-5");
  assert.equal(isJustCaptured("case-synthetic-4", t0 + 20), true, "the marked case still assembles");
  clearJustCaptured("case-synthetic-4");
  assert.equal(isJustCaptured("case-synthetic-4", t0 + 30), false);
});

test("S-136: the marked case assembles once inside the window; a second mark replaces the first", () => {
  const t0 = 3_000_000;
  markJustCaptured("case-synthetic-6", t0);
  assert.equal(isJustCaptured("case-synthetic-6", t0 + 100), true);
  assert.equal(isJustCaptured("case-synthetic-6", t0 + 100), true, "a valid read changes nothing");
  clearJustCaptured("case-synthetic-6");
  assert.equal(isJustCaptured("case-synthetic-6", t0 + 200), false, "a later show does not assemble again");
  markJustCaptured("case-synthetic-6", t0);
  markJustCaptured("case-synthetic-7", t0 + 4000);
  assert.equal(isJustCaptured("case-synthetic-6", t0 + 4100), false, "one slot: the first mark is gone");
  // The second mark carries its own time: still valid past the first one's window.
  assert.equal(isJustCaptured("case-synthetic-7", t0 + JUST_CAPTURED_TTL_MS + 1000), true);
  clearJustCaptured("case-synthetic-7");
  assert.equal(isJustCaptured("case-synthetic-7", t0 + 4200), false);
});
