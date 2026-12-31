/**
 * C3.5 (T-C3.5, S-115): a row that is swiped, under both motion engines. Nothing may be deleted, removed or repeated unless the
 * finger was let go past the threshold on that row; whatever else ends the drag, the row ends at 0 with nothing done.
 * Synthetic data only.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { newCase, type CaseItem, type GasCase } from "../content/caseWorkspace";
import { caseView } from "../features/case/caseView";
import * as caseMotion from "../features/caseMotion";
import { row } from "./helpers/cases";
import { Disk } from "./helpers/iosStorage";
import { fileText } from "./helpers/source";
import { appStores } from "./helpers/screen";
import { underReact } from "./helpers/underReact";
import { AX1, contrastRatio, increasedContrast, orDim, palettes, type Palette } from "../constants/theme";
import { swipeResult, SWIPE_THRESHOLD } from "../components/flow/model";
import { spot } from "../utils/tapGuard";
import { phone } from "./helpers/motionPhone";
import { nativeBinary } from "./helpers/nativeBinary";
import { flat, swipePhone, WIDTH, type SwipeEngine } from "./helpers/swipePhone";

const ENGINES: SwipeEngine[] = ["legacy", "reanimated"];
/** One test for each engine: the second is another implementation of the same row. */
const both = (name: string, body: (t: TestContext, which: SwipeEngine) => Promise<void>) => {
  for (const which of ENGINES) test(`${name} (${which})`, (t) => body(t, which));
};
function actions() {
  const done: string[] = [];
  return { done, left: { label: "Delete", onAction: () => void done.push("delete") }, right: { label: "Edit", onAction: () => void done.push("edit") } };
}

// ---------- S-115 ----------

both("S-115: a row swiped to Edit stands at its place when the editor is closed again", async (t, which) => {
  const { done, left, right } = actions();
  let edit = () => {};
  const row = await swipePhone(t, which, { left, right: { ...right, onAction: () => (right.onAction(), edit()) } });
  let editing = Promise.resolve();
  // As the case page does: the action opens the editor, which turns the swipe off in the middle of the row's return.
  edit = () => void (editing = row.give({ enabled: false }));
  await row.swipe(200);
  await editing;
  assert.deepEqual(done, ["edit"]);
  await row.wait(400);
  assert.equal(row.at(), 0, "while the editor is open");
  await row.give({ enabled: true });
  assert.equal(row.at(), 0, "after Cancel the row was drawn 200 px to the right");
  await row.wait(600);
  assert.equal(row.at(), 0);
});

both("S-115: what is in the row is not mounted again when its swipe is turned off or on", async (t, which) => {
  const row = await swipePhone(t, which, actions());
  await row.give({ enabled: false });
  await row.give({ enabled: true });
  assert.equal(row.mounts(), 1);
});

both("S-115: a swipe turned off in the middle of the drag: the row is at 0 and nothing is done, then or at release", async (t, which) => {
  const { done, left, right } = actions();
  const row = await swipePhone(t, which, { left, right });
  await row.finger.down();
  await row.finger.by(-200);
  assert.ok(row.at() <= -150, `the row follows the finger (${row.at()})`);
  await row.give({ enabled: false });
  assert.equal(row.at(), 0);
  await row.finger.by(-60);
  assert.equal(row.at(), 0, "the finger is still down");
  await row.finger.up();
  await row.wait(600);
  await row.give({ enabled: true });
  assert.equal(row.at(), 0);
  assert.deepEqual(done, []);
  // The next swipe is one like any other.
  await row.swipe(-200);
  assert.deepEqual(done, ["delete"]);
});

both("T-C3.5: a pan the system takes away past the threshold (a swipe back, a call): nothing is done and the row returns", async (t, which) => {
  const { done, left, right } = actions();
  const row = await swipePhone(t, which, { left, right });
  for (const dx of [200, -200]) {
    await row.swipe(dx, { cancelled: true });
    await row.wait(600);
    assert.equal(row.at(), 0);
  }
  assert.deepEqual(done, []);
});

// ---------- whatever else ends a drag: the row at 0 and nothing done ----------

/** A drag well past the threshold, then what happens to it, then the finger let go. */
const ENDS: [string, (row: Awaited<ReturnType<typeof swipePhone>>) => Promise<void>][] = [
  ["a second finger", async (row) => {
    await row.finger.down(240);
    await row.finger.by(-30);
  }],
  ["a second finger that does not move", (row) => row.finger.down(240)],
  ["Gas is no longer in front (a call, the app switcher, the lock cover)", (row) => row.app("inactive")],
  ["the swipe is turned off", (row) => row.give({ enabled: false })],
  ["the side loses its action", (row) => row.give({ left: undefined })],
  ["the row starts to leave", (row) => row.give({ leaving: true })],
  ["the row is taken down", (row) => row.give({ gone: true })],
  ["the row becomes another line's", (row) => row.give({ key: "another line" })],
  ["the finger comes back under the threshold", (row) => row.finger.by(140)],
  ["the finger goes to the side with no action", async (row) => {
    await row.give({ right: undefined });
    await row.finger.by(400);
  }],
];
for (const [what, happens] of ENDS)
  both(`T-C3.5: ${what}, in the middle of a drag: the row ends at 0 and nothing is done`, async (t, which) => {
    const { done, left, right } = actions();
    const row = await swipePhone(t, which, { left, right });
    await row.finger.down();
    await row.finger.by(-200);
    assert.ok(row.at() <= -150, `the row follows the finger (${row.at()})`);
    await happens(row);
    await row.finger.by(-10);
    await row.finger.up();
    assert.deepEqual(done, [], "at release");
    await row.wait(1000);
    assert.equal(row.at(), 0);
    assert.deepEqual(done, []);
    assert.equal(row.panel(), null, "nothing stands behind the row");
    assert.equal(row.listening(), 0, "nothing is listened to between drags");
    // As it was, and swiped again: one like any other.
    await row.give({ left, right, enabled: true, leaving: false, gone: false, key: "line" });
    assert.equal(row.at(), 0);
    await row.swipe(-200);
    assert.deepEqual(done, ["delete"]);
  });

for (const [what, happens] of [
  ["Gas leaves the front", (row) => row.app("inactive")],
  ["the swipe is turned off", (row) => row.give({ enabled: false })],
  ["the side loses its action", (row) => row.give({ right: undefined })],
] as typeof ENDS)
  both(`T-C3.5: the row is at 0 at once when ${what}, before the finger is lifted`, async (t, which) => {
    const row = await swipePhone(t, which, actions());
    await row.finger.down();
    await row.finger.by(200);
    await happens(row);
    assert.equal(row.at(), 0);
    assert.equal(row.panel(), null);
  });

both("T-C3.5: a second finger ends the drag as it comes down, before either moves", async (t, which) => {
  const row = await swipePhone(t, which, actions());
  await row.finger.down();
  await row.finger.by(200);
  assert.equal(row.panel()?.ground, palettes.light.tones.teal.ink);
  await row.finger.down(240);
  assert.notEqual(row.panel()?.ground, palettes.light.tones.teal.ink);
  assert.equal(row.listening(), 0);
});

both("S-115: a row that is turned off on its way back is at its place at once", async (t, which) => {
  const row = await swipePhone(t, which, actions());
  await row.finger.down();
  await row.finger.by(60);
  await row.finger.up();
  assert.ok(row.at() > 20, `on its way (${row.at()})`);
  await row.give({ enabled: false });
  assert.equal(row.at(), 0);
});

both("T-C3.5: the drag is over by the time its action runs", async (t, which) => {
  const heard: number[] = [];
  const row = await swipePhone(t, which, { left: { label: "Delete", onAction: () => heard.push(row.listening()) } });
  await row.swipe(-200);
  assert.deepEqual(heard, [0], "nothing of the drag still listens, so nothing that comes with the action can end it again");
});

both("T-C3.5: no drag begins on a row that is leaving, is turned off, or was taken with two fingers", async (t, which) => {
  const { done, left, right } = actions();
  const row = await swipePhone(t, which, { left, right }, { leaving: true });
  await row.swipe(-200);
  await row.give({ leaving: false, enabled: false });
  await row.swipe(-200);
  await row.give({ enabled: true });
  await row.finger.down(150);
  await row.finger.down(240);
  await row.finger.by(-200);
  assert.equal(row.at(), 0);
  await row.finger.up();
  await row.wait(1000);
  assert.deepEqual(done, []);
});

both("T-C3.5: a short drag, a drag down, and one toward a side with no action do nothing", async (t, which) => {
  const { done, left } = actions();
  const row = await swipePhone(t, which, { left });
  for (const [dx, dy] of [[-60, 0], [-40, -200], [200, 0]]) {
    await row.finger.down();
    await row.finger.by(dx, dy);
    if (dx !== -60) assert.equal(row.at(), 0, `${dx}, ${dy}`);
    await row.finger.up();
    await row.wait(1000);
    assert.equal(row.at(), 0);
  }
  assert.deepEqual(done, []);
});

// ---------- the action ----------

both("T-C3.5: the action runs at release, once, and is the one the row has then", async (t, which) => {
  const { done, left, right } = actions();
  const row = await swipePhone(t, which, { left, right });
  await row.finger.down();
  await row.finger.by(-200);
  // The list is drawn again under the finger: the same line, whose place in the list is another now.
  await row.give({ left: { label: "Delete", onAction: () => void done.push("delete, at its new place") } });
  assert.ok(row.at() <= -150, "the drag goes on");
  await row.finger.by(-20);
  assert.deepEqual(done, [], "not before the finger is let go");
  await row.finger.up();
  assert.deepEqual(done, ["delete, at its new place"], "at release, with no motion waited for");
  await row.wait(1500);
  assert.equal(done.length, 1);
  await row.swipe(200);
  assert.deepEqual(done.slice(1), ["edit"]);
  assert.equal(row.mounts(), 1);
});

both("T-C3.5: a row let go to Delete goes on out; if its line is still there it comes back, and to Edit it just returns", async (t, which) => {
  const row = await swipePhone(t, which, actions());
  await row.swipe(-100);
  const seen = [row.at()];
  for (let i = 0; i < 17; i++) {
    await row.wait(8);
    seen.push(row.at());
  }
  assert.deepEqual(seen, [...seen].sort((a, b) => b - a), "never back toward its place first");
  assert.equal(row.at(), -WIDTH);
  await row.wait(200);
  assert.equal(row.at(), -WIDTH, "it waits for its line to go");
  await row.wait(760);
  assert.equal(row.at(), 0, "a delete that was refused");
  assert.equal(row.panel(), null);
  await row.swipe(100);
  assert.ok(row.at() > 0);
  await row.wait(600);
  assert.equal(row.at(), 0);
});

both("T-C3.5: a row that comes back can be swiped again on its way, and the old return does not end that drag", async (t, which) => {
  const { done, left, right } = actions();
  const row = await swipePhone(t, which, { left, right });
  await row.swipe(-100);
  await row.wait(200);
  await row.finger.down();
  await row.finger.by(-120);
  await row.wait(600);
  assert.ok(row.at() <= -90, `${row.at()}`);
  await row.finger.up();
  assert.deepEqual(done, ["delete", "delete"]);
});

both("T-C3.5: with Reduce Motion the row follows the finger and is back at once; the tick stays", async (t, which) => {
  const { done, left, right } = actions();
  const row = await swipePhone(t, which, { left, right }, { reduced: true });
  for (const dx of [-200, 200, -50]) {
    await row.finger.down();
    await row.finger.by(dx);
    assert.ok(Math.abs(row.at()) > 30);
    await row.finger.up();
    assert.equal(row.at(), 0);
    assert.equal(row.panel(), null);
  }
  assert.deepEqual(done, ["delete", "edit"]);
  assert.deepEqual(row.moves, [], "nothing slides, nothing pops");
  assert.deepEqual(row.felt, ["swipeArmed", "swipeArmed"]);
});

both("T-C3.5: a slanted scroll that begins on a row is the page's, slow or quick, and a swipe that dips a little is the row's", async (t, which) => {
  const { done, left, right } = actions();
  const row = await swipePhone(t, which, { left, right });
  for (const side of [1, -1])
    for (const down of [75, -75])
      for (const steps of [6, 40]) {
        await row.finger.down();
        await row.finger.by(120 * side, down, { steps });
        assert.equal(row.at(), 0, `${120 * side} across, ${down} down, in ${steps}`);
        await row.finger.up();
      }
  assert.deepEqual(done, []);
  // In six steps it is a flick: the first the row hears of it is 25 pt across and 7 down.
  for (const side of [1, -1])
    for (const steps of [6, 40]) {
      await row.finger.down();
      await row.finger.by(150 * side, 40, { steps });
      await row.finger.up();
      await row.wait(1000);
    }
  assert.deepEqual(done, ["edit", "edit", "delete", "delete"]);
});

both("T-C3.5: a finger that comes down anywhere else on the screen ends the drag", async (t, which) => {
  const { done, left, right } = actions();
  const row = await swipePhone(t, which, { left, right });
  for (const dx of [200, -200]) {
    spot.down(187, 20); // The drag's own finger, as the app's root hears it first.
    await row.finger.down();
    await row.finger.by(dx);
    assert.ok(Math.abs(row.at()) > 100);
    spot.down(300, 600);
    await row.settle();
    assert.equal(row.at(), 0, "at once, before either is lifted");
    await row.finger.by(dx / 4);
    assert.equal(row.at(), 0);
    await row.finger.up();
  }
  assert.deepEqual(done, []);
  spot.down(187, 20);
  await row.swipe(200);
  assert.deepEqual(done, ["edit"], "the next drag counts");
});

both("S-888 (61): two fingers that land at the same moment, one of them beside the row, do nothing, and the row is at its place", async (t, which) => {
  const { done, left, right } = actions();
  const row = await swipePhone(t, which, { left, right });
  for (const dx of [200, -200]) {
    // As the app's root hears them, one after the other, each with how many are on the screen. The row's gesture is told of its own alone.
    spot.down(300, 600, 2);
    spot.down(187, 20, 2);
    await row.finger.down();
    await row.finger.by(dx);
    await row.settle();
    assert.equal(row.at(), 0, "it does not follow");
    await row.finger.up();
    await row.wait(1000);
    assert.equal(row.at(), 0);
  }
  assert.deepEqual(done, []);
  spot.down(187, 20, 1);
  await row.swipe(200);
  assert.deepEqual(done, ["edit"], "one finger again");
});

test("S-888 (61): the app's root says how many fingers are on the screen", async (t) => {
  t.after(() => void spot.down(-999, -999));
  const bin = nativeBinary({ present: [], given: { "expo-router": { usePathname: () => "/" }, "utils/tapGuard": { spot } } });
  const { useBounceGuard } = bin.load("features/useBounceGuard");
  let root!: ReturnType<typeof useBounceGuard>;
  const Root = () => ((root = useBounceGuard()), null);
  await bin.render(bin.h(Root) as never);
  const down = (touches: number) => root.onStartShouldSetResponderCapture({ nativeEvent: { pageX: 1, pageY: 1, touches: Array(touches).fill({}) } });
  assert.equal(down(2), false, "it never takes the touch");
  assert.equal(spot.several(), true);
  down(1);
  assert.equal(spot.several(), false);
  bin.close();
});

// iOS ends a line's press when gesture-handler's pan begins only if the library has put its recognizer on the page. After a cold
// start on the OR tab it had not: a swipe to Edit ticked the line, and so did a drag of 55 pt that should do nothing (simulator).
for (const [what, dx, draws] of [["a swipe to Edit", 120, true], ["a short drag", 55, true], ["a swipe while React draws nothing", 120, false]] as const)
  test(`T-C3.5: ${what} never presses the line, though the system lets the press run on`, async (t) => {
    const { done, left, right } = actions();
    let ticked = 0;
    const row = await swipePhone(t, "reanimated", { left, right }, { onPress: () => ticked++ });
    const touch = { nativeEvent: { changedTouches: [] } };
    const press = row.press();
    await row.finger.down(100);
    press.onPressIn(touch);
    await row.finger.by(dx, 0, { draws });
    press.onLongPress(touch);
    press.onPress(touch);
    await row.finger.up();
    assert.equal(ticked, 0, "the finger was the swipe's");
    assert.deepEqual(done, dx > 72 ? ["edit"] : []);
    // The next tap is a tap, and VoiceOver's press is no touch.
    row.press().onPressIn(touch);
    row.press().onPress(touch);
    row.press().onPress({ nativeEvent: {} });
    assert.equal(ticked, 2);
  });

both("T-C3.5: a second tap that lands where the finger was let go does nothing, however slow the swipe was", async (t, which) => {
  let clock = 1_000_000 * (which === "legacy" ? 1 : 2);
  t.mock.method(performance, "now", () => clock);
  const row = await swipePhone(t, which, actions());
  for (const [side, ms] of [["left", 200], ["left", 2500], ["right", 200], ["right", 2500]] as const) {
    const what = `${side}, ${ms} ms`;
    const [from, dx] = side === "left" ? [300, -200] : [60, 200];
    // As the app's root does at every touch (features/useBounceGuard.ts).
    assert.equal(spot.down(from, 20), false, what);
    await row.finger.down(from);
    await row.finger.by(dx);
    clock += ms;
    await row.finger.up();
    clock += 30;
    // A line swiped away is taken down; the page or the sheet that Repeat opens says itself that it changed.
    if (side === "left") await row.give({ gone: true });
    else spot.changed();
    clock += 90;
    assert.equal(spot.down(from + dx + 3, 22), true, `${what}: the next line, or the new page, is under the finger now`);
    // Another place counts at once, and so does this one when the wait is over.
    assert.equal(spot.down(from, 20), false, `${what}: another place`);
    clock += 600;
    assert.equal(spot.down(from + dx, 20), false, `${what}: later`);
    clock += 5000;
    await row.give({ gone: false });
    await row.wait(1000);
  }
});

both("T-C3.5: a drag that did nothing refuses no tap", async (t, which) => {
  let clock = 5_000_000 * (which === "legacy" ? 1 : 2);
  t.mock.method(performance, "now", () => clock);
  const { done, left, right } = actions();
  const row = await swipePhone(t, which, { left, right });
  for (const [dx, cancelled] of [[-50, false], [-200, true]] as const) {
    assert.equal(spot.down(300, 20), false);
    await row.finger.down(300);
    await row.finger.by(dx);
    await row.finger.up({ cancelled });
    await row.give({ gone: true });
    clock += 100;
    assert.equal(spot.down(300 + dx, 20), false);
    await row.give({ gone: false });
    clock += 5000;
  }
  assert.deepEqual(done, []);
});

test("T-C3.5: every config the browser is given leaves it the scroll up and down", async (t) => {
  // Without it gesture-handler puts `touch-action: none` on the row, and a finger that starts there scrolls nothing.
  const row = await swipePhone(t, "reanimated", actions());
  await row.swipe(-200);
  await row.give({ enabled: false });
  await row.give({ enabled: true, right: undefined });
  assert.ok(row.configs.length > 2);
  for (const c of row.configs) assert.equal(c.touchAction, "pan-y");
});

// ---------- what is seen and felt on the way ----------

both("T-C3.5: the panel turns solid at the threshold with one tick a side, and a list at rest draws none of it", async (t, which) => {
  const row = await swipePhone(t, which, actions());
  const { rose, teal } = palettes.light.tones;
  assert.equal(row.panel(), null);
  await row.finger.down();
  await row.finger.by(-60);
  assert.deepEqual(row.panel(), { words: "Delete", ground: rose.fill, ink: rose.ink, icon: "delete", iconInk: rose.ink });
  assert.deepEqual(row.felt, []);
  await row.finger.by(-40);
  assert.deepEqual(row.panel(), { words: "Delete", ground: rose.ink, ink: palettes.light.surface, icon: "delete", iconInk: palettes.light.surface });
  assert.deepEqual(row.felt, ["swipeArmed"]);
  // Over the line and back, twice: still one.
  for (const dx of [50, -50, 50, -50]) await row.finger.by(dx);
  assert.deepEqual(row.felt, ["swipeArmed"]);
  await row.finger.by(70);
  assert.equal(row.panel()?.ground, rose.fill, "let go here and nothing happens, and it says so");
  await row.finger.by(150);
  assert.deepEqual(row.panel(), { words: "Edit", ground: teal.ink, ink: palettes.light.surface, icon: "edit", iconInk: palettes.light.surface });
  assert.deepEqual(row.felt, ["swipeArmed", "swipeArmed"]);
  // The system takes the touch: the panel no longer says that it will act.
  await row.finger.up({ cancelled: true });
  if (row.panel()) assert.equal(row.panel()!.ground, teal.fill);
  await row.wait(1000);
  assert.equal(row.panel(), null);
  // A new drag has its own tick.
  await row.swipe(-200);
  assert.equal(row.felt.length, 3);
});

test("T-C3.5: the solid panel's words reach 4.5 to 1 in every palette", () => {
  const all: Record<string, Palette> = { ...palettes, orDim };
  for (const [name, p] of Object.entries(all))
    for (const [look, q] of [["standard", p], ["increased", increasedContrast(p)]] as const)
      for (const tone of ["rose", "teal"] as const) {
        const ratio = contrastRatio(q.surface, q.tones[tone].ink);
        assert.ok(ratio >= 4.5, `${name} ${look} ${tone}: ${ratio.toFixed(2)}`);
      }
});

test("T-C3.5: every word a swiped row says in Gas has its glyph, which is all that is shown from AX1", async (t) => {
  const walk = (dir: string): string[] => readdirSync(join(__dirname, "..", dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${dir}/${e.name}`) : /\.tsx$/.test(e.name) ? [`${dir}/${e.name}`] : []));
  const rows = ["app", "features", "components"].flatMap(walk).filter((f) => !f.startsWith("features/dev/")).flatMap((f) => [...fileText(f).matchAll(/<(SwipeRow|MotionSwipe)\b[\s\S]*?<\/\1>/g)].map((m) => ({ f, tag: m[0] })));
  const words = rows.flatMap(({ tag }) => [...tag.matchAll(/\blabel: "([^"]+)"/g)].map((m) => m[1]));
  assert.deepEqual([...new Set(rows.map((r) => r.f))].sort(), ["app/(tabs)/plan/index.tsx", "app/catalogue.tsx", "features/CaseList.tsx", "features/CaseSections.tsx"]);
  assert.deepEqual([...new Set(words)].sort(), ["Delete", "Edit", "Remove", "Repeat"]);
  // A word made some other way would not be seen here.
  for (const { f, tag } of rows) assert.equal((tag.match(/\blabel:/g) ?? []).length, (tag.match(/\blabel: "/g) ?? []).length, f);
  const row = await swipePhone(t, "legacy", {});
  for (const label of new Set(words)) {
    await row.give({ left: { label, onAction() {} } });
    await row.finger.down();
    await row.finger.by(-60);
    assert.ok(row.panel()?.icon, label);
    await row.finger.up();
  }
});

for (const fontScale of [AX1, 3.571])
  both(`T-C3.5: at text size ${fontScale} the panel's sign is its glyph alone, larger, and whole in the 72 pt that make it solid`, async (t, which) => {
    const { scaledIconSize } = phone("none", false).load("components/ui/Icon");
    const row = await swipePhone(t, which, { left: { label: "Remove", onAction() {} }, right: { label: "Repeat", onAction() {} } }, { fontScale });
    for (const [dx, icon] of [[-80, "delete"], [160, "repeat"]] as const) {
      if (dx < 0) await row.finger.down();
      await row.finger.by(dx);
      assert.equal(row.panel()?.icon, icon);
      assert.equal(row.panel()?.words, "", "a word would be cut");
      const size = scaledIconSize(20, row.parts().find((p) => p.type === "Icon")!.props.scale);
      const side = flat(row.parts().find((p) => p.props.accessibilityElementsHidden && p.props.pointerEvents === "none")!.props.style).paddingHorizontal;
      assert.ok(size > 28 && size * 1.15 <= 40 && side + size * 1.075 <= SWIPE_THRESHOLD, `${size} pt, ${side} from the edge`);
    }
    await row.finger.up();
  });

// ---------- which engine draws it ----------

for (const part of ["row", "kit"] as const)
  both(`T-C3.5: ${part === "row" ? "a screen's SwipeRow" : "the kit's MotionSwipe"} is drawn by the engine that is installed`, async (t, which) => {
    const row = await swipePhone(t, which, { part, ...actions() });
    const types = row.parts().map((p) => p.type);
    assert.equal(types.includes("GestureDetector"), which === "reanimated");
    assert.equal(row.parts().some((p) => p.props.onMoveShouldSetResponderCapture), which === "legacy");
  });

test("T-C3.5: with no engine, and in a StaticScope, a row is what it holds", async () => {
  const p = phone("none", false);
  const { SwipeRow } = p.load("components/flow/SwipeRow");
  const tree = await p.show(p.h(SwipeRow, actions(), p.h("Line")));
  assert.deepEqual(tree.map((n) => n.type), ["Line"]);
  const q = phone("legacy", false);
  const { SwipeRow: Under } = q.load("components/flow/SwipeRow");
  assert.deepEqual((await q.show(q.h(q.StaticScope, null, q.h(Under, actions(), q.h("Line"))))).map((n) => n.type), ["Line"]);
});

test("T-C3.5: gesture-handler's pan is never turned off or changed while a finger is on it", async (t) => {
  const row = await swipePhone(t, "reanimated", actions());
  await row.finger.down();
  await row.finger.by(-200);
  const taken = row.configs.length;
  await row.give({ enabled: false });
  await row.finger.by(-20);
  assert.equal(row.configs.length, taken, "a new config in the middle of a gesture");
  await row.finger.up();
  assert.equal(row.configs.at(-1)?.enabled, false, "it follows once the finger is gone");
  await row.give({ enabled: true });
  assert.equal(row.configs.at(-1)?.enabled, true);
});

test("T-C3.5: the reanimated engine's side rule is the kit's (components/flow/model.ts swipeResult)", () => {
  const { sideAt } = phone("reanimated", false).load("components/motion/engine.reanimated");
  for (const dx of [0, 71, 72, 73, 200, -71, -72, -73, -200])
    for (const can of [{ left: true, right: true }, { left: true, right: false }, { left: false, right: true }, { left: false, right: false }])
      assert.equal(sideAt(dx, can), swipeResult(dx, can), `${dx} ${JSON.stringify(can)}`);
});

// ---------- S-835: a pushed page on an iPhone ----------

/** The lines of a synthetic case as its checklist hands them to their rows. */
async function caseRows(t: TestContext, os: "ios" | "web", place?: "page" | "or") {
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  const now = new Date(2026, 11, 29, 12);
  const line = (text: string, more: Partial<CaseItem> = {}): CaseItem => ({ text, phase: "Room", section: "room", kind: "do", source: "mine", from: "mine", done: false, ...more });
  const items = [line("Alpha"), line("Bravo", { kind: "know" }), line("Charlie")];
  await data.workspaceStore.update(() => [{ ...newCase("c1", row("G-7K3Q1", "2026-12-29"), "name", "synthetic", now), checklist: items }]);
  const names: Record<string, unknown> = new Proxy({} as Record<string, unknown>, { get: (o, k) => (k in o ? o[k as string] : k === "__esModule" ? true : k), has: () => true });
  const native: Record<string, unknown> = new Proxy(
    { Platform: { OS: os, select: (o: Record<string, unknown>) => o[os] ?? o.default }, useWindowDimensions: () => ({ width: 375, height: 667, fontScale: 1 }), AccessibilityInfo: { addEventListener: () => ({ remove() {} }), isScreenReaderEnabled: async () => false }, StyleSheet: { create: (x: unknown) => x } } as Record<string, unknown>,
    { get: (o, k) => (k in o ? o[k as string] : k === "__esModule" ? true : k) },
  );
  const page = await underReact(
    t, "features/CaseSections.tsx", data,
    (m) => function Page() {
      const c = data.useStore(data.workspaceStore).data[0];
      return createElement(m.CaseSections, { c, save: (f: (x: GasCase) => GasCase) => data.workspaceStore.update((v) => v.map(f)), ...(place ? { place } : {}), view: caseView(c, { depth: "full", stage: "prep", profile: { acgme: true } as never, sent: false }) });
    },
    { "components/flow": names, "react-native": native, "components/ui/Row": { ACCESSIBILITY_SCALE: 1.35 }, "components/ui/useReducedMotion": { useReducedMotion: () => false }, "features/caseMotion": caseMotion, "features/CaseTools": { useToolOpener: () => ({ open() {}, sheet: null }) } },
  );
  return page.parts().filter((x) => x.type === "SwipeRow").map((x) => x.props);
}

test("S-835: on an iPhone's pushed case page a line has no action to the right, where the system goes back; it has one on the web and in the OR tab", async (t) => {
  for (const [os, place, right] of [["ios", "page", false], ["ios", undefined, false], ["ios", "or", true], ["web", "page", true], ["web", "or", true]] as const)
    await t.test(`${os}, ${place ?? "as the page draws it"}`, async (one) => {
      const rows = await caseRows(one as TestContext, os, place);
      assert.ok(rows.length >= 2, `${rows.length} lines`);
      for (const r of rows) {
        assert.equal(r.right?.label, right ? "Edit" : undefined);
        assert.equal(r.left.label, "Delete");
      }
    });
});

test("S-893: once a swipe has opened a line's editor, a second tap where the finger was let go does nothing", async (t) => {
  let clock = 9_000_000;
  t.mock.method(performance, "now", () => clock);
  const [first] = await caseRows(t, "web", "or");
  assert.equal(spot.down(90, 20), false);
  clock += 200;
  spot.lifted(290, 20);
  first.right.onAction();
  clock += 120;
  assert.equal(spot.down(290, 22), true, "the line is still there, with its box");
  clock += 600;
  assert.equal(spot.down(290, 22), false, "later it counts");
});

test("S-835: a line that can be edited says so to VoiceOver, with a box or without, and a suggested one does not", async () => {
  const p = phone("none", false);
  const { TodoItem } = p.load("components/flow/TodoItem");
  for (const kind of ["do", "know"]) {
    let edits = 0;
    const tree = await p.show(p.h(TodoItem, { text: "Synthetic line", from: "you", kind, onLongPress: () => edits++ }));
    const said = tree.filter((n) => n.props.accessibilityActions);
    assert.deepEqual(said.map((n) => n.props.accessibilityActions), [[{ name: "edit", label: "Edit" }]], kind);
    assert.match(said[0].props.accessibilityLabel, /^Synthetic line/);
    said[0].props.onAccessibilityAction({ nativeEvent: { actionName: "activate" } });
    assert.equal(edits, 0);
    said[0].props.onAccessibilityAction({ nativeEvent: { actionName: "edit" } });
    assert.equal(edits, 1);
  }
  const none = await p.show(p.h(TodoItem, { text: "Synthetic line", from: "suggested" }));
  assert.equal(none.filter((n) => n.props.accessibilityActions).length, 0);
});
