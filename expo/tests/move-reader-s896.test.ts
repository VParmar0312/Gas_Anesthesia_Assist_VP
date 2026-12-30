/**
 * S-896: VoiceOver is moved to what has just been drawn only once iOS has it on the screen. Asked for in the effect of the same
 * draw, the event went out with no view (24 of 24 on the simulators), and iOS chose the place.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { appStores, screen } from "./helpers/screen";
import { Disk } from "./helpers/iosStorage";
import { fileText, ROOT } from "./helpers/source";

function reader(t: TestContext, os: string) {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const sent: unknown[] = [];
  const { module } = screen("features/moveReader.ts", appStores(t, new Disk()).data, {
    "react-native": { Platform: { OS: os }, AccessibilityInfo: { sendAccessibilityEvent: (node: unknown, what: string) => void sent.push([what, node]) } },
  });
  return { move: module.moveReader as (place: () => unknown) => void, wait: module.MOVE_MS as number, sent };
}

test("S-896: the place is asked for after the draw, and read then; the last one asked for wins", (t) => {
  const p = reader(t, "ios");
  let view: string | null = null;
  p.move(() => "the question before");
  p.move(() => view);
  assert.deepEqual(p.sent, [], "not in the effect itself");
  assert.ok(p.wait >= 50, "three frames or more");
  view = "the new question";
  t.mock.timers.tick(p.wait);
  assert.deepEqual(p.sent, [["focus", "the new question"]]);
  p.move(() => null);
  t.mock.timers.tick(p.wait);
  assert.equal(p.sent.length, 1, "a place that is gone moves nothing");
});

test("S-896: nothing on the web", (t) => {
  const p = reader(t, "web");
  p.move(() => "x");
  t.mock.timers.tick(p.wait);
  assert.deepEqual(p.sent, []);
});

test("S-896: only what is on the screen already is asked for at once (the first dose of a crisis page)", () => {
  const files = ["app", "features", "components"].flatMap((dir) =>
    readdirSync(`${ROOT}/${dir}`, { recursive: true, encoding: "utf8" }).filter((f) => /\.tsx?$/.test(f)).map((f) => `${dir}/${f}`));
  assert.ok(files.length > 100);
  const at = files.filter((f) => /sendAccessibilityEvent\(|setAccessibilityFocus\(/.test(fileText(f)));
  assert.deepEqual(at.sort(), ["features/DoseJump.tsx", "features/moveReader.ts"]);
});
