/**
 * C3.1: Reduce Motion is asked once and listened to once, however many components read it (every moving part does), and each
 * still starts reduced until the phone has answered.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { nativeBinary } from "./helpers/nativeBinary";

test("C3.1: sixty readers of Reduce Motion are one question and one listener; each starts reduced and hears the answer and a change", async () => {
  const bin = nativeBinary({ present: [] });
  const heard = new Set<(v: boolean) => void>();
  let asked = 0;
  let added = 0;
  let answer: (v: boolean) => void = () => {};
  (bin.importPackage("react-native") as Record<string, unknown>).AccessibilityInfo = {
    isReduceMotionEnabled: () => (asked++, new Promise<boolean>((done) => (answer = done))),
    addEventListener: (_: string, tell: (v: boolean) => void) => (added++, heard.add(tell), { remove: () => void heard.delete(tell) }),
  };
  const { useReducedMotion } = bin.load("components/ui/useReducedMotion");
  const Reader = () => bin.h("Reader", { reduced: useReducedMotion() });
  const draw = async (n: number) => (await bin.render(bin.h("Page", null, ...Array.from({ length: n }, (_, i) => bin.h(Reader, { key: i }))))).slice(1).map((r) => r.props.reduced);
  const all = (n: number, v: boolean) => Array.from({ length: n }, () => v);
  assert.deepEqual(await draw(60), all(60, true), "reduced until the phone answers");
  assert.deepEqual([asked, added, heard.size], [1, 1, 1]);
  answer(false);
  await new Promise((done) => setImmediate(done));
  assert.deepEqual(await draw(60), all(60, false), "the answer");
  // One that arrives later starts with what is known, and asks nothing.
  assert.deepEqual(await draw(61), all(61, false));
  assert.deepEqual([asked, added, heard.size], [1, 1, 1]);
  for (const tell of heard) tell(true);
  assert.deepEqual(await draw(61), all(61, true), "a change reaches every one");
  bin.close();
});

test("C3.1: a change that comes before the first answer is the newer of the two", async () => {
  const bin = nativeBinary({ present: [] });
  let tell: (v: boolean) => void = () => {};
  let answer: (v: boolean) => void = () => {};
  (bin.importPackage("react-native") as Record<string, unknown>).AccessibilityInfo = {
    isReduceMotionEnabled: () => new Promise<boolean>((done) => (answer = done)),
    addEventListener: (_: string, f: typeof tell) => ((tell = f), { remove() {} }),
  };
  const { useReducedMotion } = bin.load("components/ui/useReducedMotion");
  const Reader = () => bin.h("Reader", { reduced: useReducedMotion() });
  await bin.render(bin.h(Reader));
  tell(true);
  answer(false);
  await new Promise((done) => setImmediate(done));
  assert.equal((await bin.render(bin.h(Reader)))[0].props.reduced, true);
  bin.close();
});
