/**
 * B-13: every navigator and every animation reads the system Reduce Motion setting through one hook
 * (components/ui/useReducedMotion.ts). A new <Stack>, Animated, LayoutAnimation or reanimated call without it fails here.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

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
const read = (f: string) => readFileSync(f, "utf8");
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
    /Animated\.(timing|spring|decay|loop|sequence)|LayoutAnimation\.|withTiming|withSpring/;
  const animated = source.filter((f) => animates.test(read(f)));
  assert.ok(animated.length >= 1, "found the animations");
  const missing = animated
    .filter((f) => !usesHook(read(f)))
    .map((f) => relative(root, f));
  assert.deepEqual(missing, []);
});

test("nested tab stacks reuse the shared MotionStack", () => {
  for (const tab of ["today", "or", "library", "log"]) {
    const text = read(join(root, "app", "(tabs)", tab, "_layout.tsx"));
    assert.match(text, /MotionStack/, tab);
  }
});
