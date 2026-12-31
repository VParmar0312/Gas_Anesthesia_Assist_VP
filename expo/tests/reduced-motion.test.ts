/**
 * B-13: every navigator and every animation reads the system Reduce Motion setting through one hook
 * (components/ui/useReducedMotion.ts). A new <Stack>, Animated, LayoutAnimation or reanimated call without it fails here.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { textOf, whereIs } from "./helpers/source";

const root = join(__dirname, "..");

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return files(path);
    return /\.tsx?$/.test(name) ? [path] : [];
  });
}

const source = ["app", "components", "features"].flatMap((d) =>
  files(join(root, d)),
);
const read = (f: string) => textOf(f);
const usesHook = (text: string) => /\buseReducedMotion\(/.test(text);

test("every stack navigator follows Reduce Motion", () => {
  const stacks = source.filter((f) => /<Stack(?!\.)/.test(read(f)));
  assert.ok(stacks.length >= 2, "found the stacks");
  const missing = stacks
    .filter((f) => !usesHook(read(f)))
    .map((f) => relative(root, f));
  assert.deepEqual(missing, []);
});

test("every file that animates follows Reduce Motion", () => {
  const animates =
    /Animated\.(timing|spring|decay|loop|sequence)|LayoutAnimation\.|withTiming|withSpring|entering=|exiting=|transitionProperty|animationName|\blayout=\{/;
  const animated = source.filter((f) => animates.test(read(f)));
  assert.ok(animated.length >= 1, "found the animations");
  const missing = animated
    .filter((f) => !usesHook(read(f)))
    .map((f) => relative(root, f));
  assert.deepEqual(missing, []);
});

test("nested tab stacks reuse the shared MotionStack", () => {
  for (const tab of ["today", "plan", "or", "library", "log"]) {
    const text = read(join(root, "app", "(tabs)", tab, "_layout.tsx"));
    assert.match(text, /MotionStack/, tab);
  }
});

test("Y-12: content that answers a tap fades in within the spec's 200 ms, never with Reduce Motion", async () => {
  const { metrics } = await import("../constants/theme");
  assert.ok(metrics.motion.settleMs <= 200);
  const ui = read(whereIs("export function Appear", "kit")[0]);
  const appear = ui.slice(ui.indexOf("export function Appear"), ui.indexOf("export function Notice"));
  assert.match(appear, /useReducedMotion\(\)/);
  assert.match(appear, /if \(reduced\) \{\s*opacity\.setValue\(1\);/);
  assert.match(appear, /duration: metrics\.motion\.settleMs/);
  assert.match(ui, /\{open && <Appear gap=\{space\.md\}>\{children\}<\/Appear>\}/, "an opened accordion fades in");
  // The notices that answer a save, an undo or a failure.
  // U3.5 (S-007): the save receipt is the kit's toast, which fades in over settleMs and at once with Reduce Motion.
  assert.match(read("quicklog"), /<Toast\s+receipt\s+message=\{`Saved /);
  const toast = read(join(root, "components", "ui", "Toast.tsx"));
  // S-445: on the phone a basis of "auto" left the message 82 pt beside two actions; now it keeps 60% or they wrap.
  assert.match(toast, /flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: "60%"/);
  // S-453: two actions wider than the screen go one under the other, each no wider than the box.
  assert.match(toast, /flexDirection: "row", flexWrap: "wrap", justifyContent: "flex-end", flexShrink: 1, maxWidth: "100%", marginLeft: "auto", marginRight: -TOAST_ACTION_SIDE/);
  assert.match(toast, /minWidth: metrics\.target,\s*maxWidth: "100%",/);
  // C3.2 (T-C3.2), table procedure (program §4.4): was a timing of the toast's own, with its own Reduce Motion. It
  // arrives by the kit's named motions, which are 160 ms on the enter curve and nothing with Reduce Motion, under both engines
  // (MotionAppear and MotionReceipt in tests/motion-kit.test.ts; the toast itself in tests/touch-c32.test.ts).
  // C3.7 (T-C3.7), table procedure: the look was the moving view's own style; it is the FloatingSurface inside it, so the motion holds
  // nothing but the motion.
  assert.match(toast, /if \(receipt\) return <MotionReceipt>\{body\}<\/MotionReceipt>;\s*return <MotionAppear live atOnce=\{atOnce\}>\{body\}<\/MotionAppear>;/);
  assert.doesNotMatch(toast, /Animated|setValue|duration:/);
  assert.match(read("today"), /<Notice appear>\{held\.text\}/);
  assert.match(ui, /<Notice error appear>/, "AsyncButton's failure notice");
  // A component mounted after the setting is known starts with it (otherwise Appear would never animate).
  assert.match(read(join(root, "components", "ui", "useReducedMotion.ts")), /useState\(known \?\? true\)/);
});
