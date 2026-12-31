/**
 * S-895: Crisis opens under one finger while another rests on the screen. React Native gives the screen to one finger at a time, so
 * the press of a second one came late or never; components/ui/Pressable.tsx hears the touches themselves under `AnyFinger`.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { spot } from "../utils/tapGuard";
import { fileText } from "./helpers/source";
import { nativeBinary } from "./helpers/nativeBinary";
import { Box, pressable, touchPhone } from "./helpers/touchPhone";

const at = (pageX = 320, pageY = 40) => ({ nativeEvent: { pageX, pageY, changedTouches: [{ pageX, pageY }] } });
type Way = { os?: "ios" | "web"; any?: boolean; prop?: boolean; leaving?: boolean; disabled?: boolean; refused?: boolean };
async function crisis(t: TestContext, { os = "ios", any = true, prop, leaving = false, disabled = false, refused = false }: Way = {}) {
  const bin = nativeBinary({ present: [], os, given: { "utils/tapGuard": { ...(await import("../utils/tapGuard")), spot } } });
  t.after(() => bin.close());
  t.mock.method(spot, "refused", () => refused);
  const { Pressable, AnyFinger, Leaving } = bin.load("components/ui/Pressable");
  let opened = 0;
  const control = bin.h(Pressable, { onPress: () => opened++, disabled, anyFinger: prop });
  const tree = await bin.render(bin.h(Leaving.Provider, { value: leaving }, bin.h(AnyFinger.Provider, { value: any }, control)));
  const p = tree.find((n: any) => n.type === "Pressable")!.props as Record<string, any>;
  return { p, opened: () => opened };
}

/** Today, as a hand sees it: Crisis in the bar, a second one lower down, a row, a protocol and empty page, in one scroll view. */
async function screen(t: TestContext, turned: { fingers: boolean; views: boolean }) {
  const guard = await import("../utils/tapGuard");
  const own = guard.spotGuard(() => Date.now());
  const bin = nativeBinary({ present: [], given: { "utils/tapGuard": { ...guard, spot: own } } });
  t.after(() => bin.close());
  const { Pressable, AnyFinger } = bin.load("components/ui/Pressable");
  const did: string[] = [];
  const control = (name: string, more = {}) => bin.h(Pressable, { key: name, testID: name, onPress: () => did.push(name), ...more });
  const tree = await bin.render(
    bin.h("View", {}, bin.h(AnyFinger.Provider, { value: true, key: "bar" }, control("Crisis")), control("Crisis below", { anyFinger: true }),
      control("Repeat last", { onLongPress: () => did.push("menu") }), control("Protocol")),
  );
  let touching = false;
  const page = { coasting: false };
  const root = new Box("root", { onStartShouldSetResponderCapture: (e: any) => (own.down(e.nativeEvent.pageX, e.nativeEvent.pageY), false) }, null);
  const scroll = new Box("scroll", {
    onStartShouldSetResponderCapture: () => page.coasting,
    onScrollShouldSetResponder: () => touching,
    onTouchStart: () => (touching = true),
    onTouchEnd: (e: any) => (touching = e.nativeEvent.touches.length > 0),
  }, root);
  // React Native's own view is never handed the word: it does not know it.
  for (const n of tree.filter((x: any) => x.type === "Pressable")) assert.ok(!("anyFinger" in n.props), n.props.testID);
  const box = (name: string, rect: number[]) => new Box(name, pressable(tree.find((n: any) => n.props.testID === name)!.props), scroll, rect);
  const crisis = box("Crisis", [283, 16, 76, 48]);
  const row = box("Repeat last", [0, 380, 390, 60]);
  return {
    ...touchPhone(turned), did, page, scroll, own,
    /** As a press of a keyboard or of a helper that sends no touch. */
    spoken: () => tree.find((n: any) => n.props.testID === "Crisis")!.props.onPress({ nativeEvent: {} }),
    crisis, label: new Box("its label", {}, crisis), row, rowLabel: new Box("the row's label", {}, row), below: box("Crisis below", [0, 500, 390, 56]), protocol: box("Protocol", [0, 200, 390, 60]),
  };
}
type Screen = Awaited<ReturnType<typeof screen>>;
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** What the fingers do, and what Gas then does. Finger 0 is the hand at rest, finger 1 the one on Crisis. */
const FINGERS: [string, (s: Screen) => unknown, string[]][] = [
  ["one finger", (s) => (s.down([[1, 320, 40, s.crisis]]), s.move([[1, 322, 41]]), s.up([1])), ["Crisis"]],
  ["one finger that strays 25 pt in the bar", (s) => (s.down([[1, 300, 40, s.crisis]]), s.move([[1, 325, 40]]), s.up([1])), ["Crisis"]],
  ["a hand on a row, lifted after 700 ms", async (s) => (s.down([[0, 100, 400, s.row]]), s.down([[1, 320, 40, s.crisis]]), s.up([1]), await pause(700), s.up([0])), ["Crisis"]],
  ["a hand on the page, lifted after 700 ms", async (s) => (s.down([[0, 100, 600, s.scroll]]), s.down([[1, 320, 40, s.crisis]]), s.up([1]), await pause(700), s.up([0])), ["Crisis"]],
  ["the hand comes after the finger on Crisis", (s) => (s.down([[1, 320, 40, s.crisis]]), s.down([[0, 100, 400, s.row]]), s.up([1]), s.up([0])), ["Crisis"]],
  ["the hand on a row is lifted first", (s) => (s.down([[0, 100, 400, s.row]]), s.down([[1, 320, 40, s.crisis]]), s.up([0]), s.up([1])), ["Crisis"]],
  ...[0, 1].flatMap((first): typeof FINGERS => [
    [`the hand trembles in one frame with the finger; the event is of ${first}`, (s) => (s.down([[0, 100, 400, s.row]]), s.down([[1, 320, 40, s.crisis]]), s.move([[0, 101, 400], [1, 321, 40]], first), s.up([1]), s.up([0])), ["Crisis"]],
    [`the same on the page itself; of ${first}`, (s) => (s.down([[0, 100, 600, s.scroll]]), s.down([[1, 320, 40, s.crisis]]), s.move([[0, 101, 600], [1, 321, 40]], first), s.up([1]), s.up([0])), ["Crisis"]],
    [`both come down in one frame; of ${first}`, (s) => (s.down([[0, 100, 400, s.row], [1, 320, 40, s.crisis]], first), s.up([1]), s.up([0])), ["Crisis"]],
    [`both are lifted in one frame; of ${first}`, (s) => (s.down([[0, 100, 400, s.row]]), s.down([[1, 320, 40, s.crisis]]), s.up([0, 1], first)), ["Crisis"]],
  ]),
  ["both come down in one frame, and the hand trembles until after Crisis is lifted", (s) => {
    s.down([[0, 100, 400, s.row], [1, 320, 40, s.crisis]]);
    for (let i = 1; i < 5; i++) s.move([[0, 100 + (i % 3), 400]]);
    s.up([1]);
    for (let i = 1; i < 5; i++) s.move([[0, 100 + (i % 3), 400]]);
    s.up([0]);
  }, ["Crisis"]],
  ["two contacts of a hand on one row, on its label and beside it", (s) => {
    s.down([[0, 140, 410, s.rowLabel]]);
    s.down([[1, 320, 40, s.crisis]]);
    s.down([[2, 100, 400, s.row]]);
    s.up([0]);
    s.up([2]);
    s.up([1]);
  }, ["Crisis"]],
  ["two contacts of a hand on one row, the label's lifted first and the other trembles", (s) => {
    s.down([[0, 140, 410, s.rowLabel], [2, 100, 400, s.row]]);
    s.down([[1, 320, 40, s.crisis]]);
    s.up([0]);
    s.up([1]);
    for (let i = 1; i < 5; i++) s.move([[2, 100 + (i % 3), 400]]);
    s.up([2]);
  }, ["Crisis"]],
  ["two fingers on Crisis, one after the other", (s) => (s.down([[0, 310, 40, s.crisis]]), s.down([[1, 330, 40, s.crisis]]), s.up([0]), s.up([1])), ["Crisis"]],
  ["two fingers on Crisis at once", (s) => (s.down([[0, 310, 40, s.crisis], [1, 330, 40, s.crisis]]), s.up([0]), s.up([1])), ["Crisis"]],
  ["a finger on each of two Crisis controls: the first one lifted counts", (s) => (s.down([[0, 200, 520, s.below]]), s.down([[1, 320, 40, s.crisis]]), s.up([0]), s.up([1])), ["Crisis below"]],
  ["the same, and the palm on the second slides off", (s) => (s.down([[1, 320, 40, s.crisis]]), s.down([[0, 200, 520, s.below]]), s.up([1]), s.move([[0, 200, 600]]), s.up([0])), ["Crisis"]],
  ["one on its ground, one on its label", (s) => (s.down([[0, 290, 20, s.crisis]]), s.down([[1, 330, 40, s.label]]), s.up([1]), s.up([0])), ["Crisis"]],
  ["a palm comes to rest on the same Crisis, and the finger is lifted", (s) => (s.down([[1, 300, 40, s.crisis]]), s.down([[0, 350, 40, s.crisis]]), s.up([1])), ["Crisis"]],
  ["a hand on a row, two fingers on Crisis: one slides off, one is lifted", (s) => (s.down([[2, 100, 400, s.row]]), s.down([[1, 300, 40, s.crisis]]), s.down([[0, 350, 40, s.crisis]]), s.move([[0, 350, 140]]), s.up([1]), s.up([0, 2])), ["Crisis"]],
  ["a hand on the page, a finger that strays 15 pt on Crisis: nothing, not later either", (s) => (s.down([[0, 100, 600, s.scroll]]), s.down([[1, 300, 40, s.crisis]]), s.move([[1, 315, 40]]), s.up([1]), s.up([0])), []],
  ["the same, the other way round", (s) => (s.down([[0, 200, 520, s.below]]), s.down([[1, 320, 40, s.crisis]]), s.up([1]), s.up([0])), ["Crisis"]],
  ["a scroll of 30 pt that begins on Crisis", (s) => (s.down([[1, 200, 520, s.below]]), s.move([[1, 200, 508]]), s.scrolled(s.scroll), s.move([[1, 200, 490]]), s.scrolled(s.scroll), s.up([1])), []],
  ["a scroll of 30 pt that begins on a row", (s) => (s.down([[1, 100, 400, s.row]]), s.move([[1, 100, 388]]), s.scrolled(s.scroll), s.move([[1, 100, 370]]), s.scrolled(s.scroll), s.up([1])), []],
  ["a finger that slides off Crisis while a hand rests", (s) => (s.down([[0, 100, 600, s.scroll]]), s.down([[1, 320, 40, s.crisis]]), s.move([[1, 320, 140]]), s.up([1]), s.up([0])), []],
  ["a scroll that begins on Crisis and comes back to it", (s) => (s.down([[1, 200, 520, s.below]]), s.move([[1, 200, 490]]), s.scrolled(s.scroll), s.move([[1, 200, 520]]), s.up([1])), []],
  ["a hand on a row, and Crisis pressed with no touch", (s) => (s.down([[0, 100, 400, s.row]]), s.spoken(), s.up([0])), ["Crisis"]],
  ["a finger the phone takes away", (s) => (s.down([[1, 320, 40, s.crisis]]), s.cancel([1])), []],
  ["a hand on a row, its finger alone", (s) => (s.down([[0, 100, 400, s.row]]), s.up([0])), ["Repeat last"]],
  // Written down, not wished for: Crisis counts as a page that still coasts is stopped by the touch on it; another row does not.
  ["a tap on Crisis that stops a coasting page", (s) => ((s.page.coasting = true), s.down([[1, 200, 520, s.below]]), s.up([1])), ["Crisis below"]],
  ["a tap on a row that stops a coasting page", (s) => ((s.page.coasting = true), s.down([[1, 100, 220, s.protocol]]), s.up([1])), []],
];
test("S-895: Crisis opens once for each finger that presses it, whatever another hand does, and that hand presses nothing", async (t) => {
  for (const [name, fingers, does] of FINGERS) for (const turn of [0, 1, 2, 3]) {
    const s = await screen(t, { fingers: !!(turn & 1), views: !!(turn & 2) });
    const what = `${name}${["", " (fingers told the other way round)", " (views told the other way round)", " (both told the other way round)"][turn]}`;
    await fingers(s);
    assert.deepEqual(s.did, does, what);
    if (s.left()) s.up([0]);
    assert.deepEqual([s.did, s.left()], [does, 0], what);
    // The next honest tap counts, on a row and on Crisis (past the 500 ms of a bounce, elsewhere on the control).
    s.page.coasting = false;
    s.down([[2, 300, 430, s.row]]);
    s.up([2]);
    s.down([[3, 20, 550, s.below]]);
    s.up([3]);
    assert.deepEqual(s.did.slice(does.length), ["Repeat last", "Crisis below"], `${what}; then a tap on each`);
  }
});

test("S-895: a control that is disabled, on its way out, or touched by the second tap of a double one stays shut; a press with no touch counts", async (t) => {
  for (const [what, way] of Object.entries({ disabled: { disabled: true }, "on its way out": { leaving: true }, "the second tap": { refused: true } } as Record<string, Way>)) {
    const { p, opened } = await crisis(t, way);
    p.onTouchStart?.(at());
    p.onTouchEnd?.(at());
    if (!way.disabled) p.onPress?.(at());
    assert.equal(opened(), 0, what);
  }
  const { p, opened } = await crisis(t);
  p.onTouchStart(at());
  p.onTouchEnd(at(320, 90));
  assert.equal(opened(), 0, "lifted far off, with no move told before");
  p.onTouchStart(at());
  p.onTouchCancel(at());
  p.onTouchEnd(at());
  assert.equal(opened(), 0, "taken away by the phone");
  p.onPress({ nativeEvent: {} });
  assert.equal(opened(), 1);
});

test("S-895: a row whose touch iOS never ended hears the next one as new; a second finger on a held row does not renew its press", async (t) => {
  const again = (s: Screen) => void (s.down([[3, 300, 430, s.row]]), s.up([3]));
  for (const [what, then, does] of [
    ["never ended", (s) => (s.lost(0), again(s)), ["Crisis", "Repeat last"]],
    ["held", (s) => (s.down([[2, 200, 400, s.row]]), s.up([2]), s.up([0])), ["Crisis"]],
  ] as [string, (s: Screen) => void, string[]][]) {
    const s = await screen(t, { fingers: false, views: false });
    s.down([[0, 100, 400, s.row]]);
    s.down([[1, 320, 40, s.crisis]]);
    s.up([1]);
    then(s);
    assert.deepEqual(s.did, does, what);
  }
});

test("S-895: the tap after a refused one is drawn and told as a press from its first moment", async (t) => {
  const bin = nativeBinary({ present: [], given: { "utils/tapGuard": { ...(await import("../utils/tapGuard")), spot } } });
  t.after(() => bin.close());
  let refuse = true, told = 0;
  const { Pressable } = bin.load("components/ui/Pressable");
  t.mock.method(spot, "refused", () => refuse);
  const [p] = (await bin.render(bin.h(Pressable, { onPress: () => {}, onPressIn: () => told++ }))).filter((n: any) => n.type === "Pressable").map((n: any) => n.props);
  for (const [now, count] of [[true, 0], [false, 1]] as const) {
    refuse = now;
    p.onPressIn(at());
    p.onTouchStart(at());
    p.onTouchEnd(at());
    assert.equal(told, count);
  }
});

test("S-895: every other control, and the web, hears its press as before", async (t) => {
  for (const way of [{ any: false }, { os: "web" }] as Way[]) {
    const { p, opened } = await crisis(t, way);
    // Its touches are only looked at, on the phone; they press nothing.
    assert.equal(!!p.onTouchEnd, way.os !== "web");
    p.onTouchStart?.(at());
    p.onTouchEnd?.(at());
    assert.equal(opened(), 0);
    p.onPress(at());
    p.onPress(at());
    assert.equal(opened(), 2);
  }
});

test("S-895: every control that opens the crisis list stands under AnyFinger", () => {
  const files = ["app", "components", "features"].flatMap((d) =>
    readdirSync(join(__dirname, "..", d), { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".tsx") && !f.includes("appstore")).map((f) => `${d}/${f}`),
  );
  const ways = files.flatMap((f) => {
    const s = fileText(f);
    return [...s.matchAll(/onPress=\{\(\) =>\s*(?:router\.\w+|leave)\((?:"\/\(tabs\)\/or\/crisis"|CRISIS_LIST)\)/g)].map((m) => {
      const before = s.slice(0, m.index);
      if (/<WayRow\b[^<]*\banyFinger\s*$/.test(before)) return { f, under: true };
      return { f, under: before.lastIndexOf("<AnyFinger.Provider value>") > before.lastIndexOf("</AnyFinger.Provider>") };
    });
  });
  assert.deepEqual(ways.filter((w) => !w.under), []);
  assert.deepEqual(ways.map((w) => w.f).sort(), [
    "app/(tabs)/today/pediatric-setup.tsx", "components/ui/index.tsx", "features/AppLock.tsx", "features/AppLock.tsx",
    "features/CrisisChip.tsx", "features/Discovery.tsx", "features/Discovery.tsx",
  ]);
  assert.match(fileText("features/Discovery.tsx"), /<PressableScale\s+anyFinger=\{anyFinger\}/);
  // A sheet's own is held by CrisisHold, whose press knows of the sheet.
  assert.match(fileText("features/CrisisHold.tsx"), /<AnyFinger\.Provider value>\s*<PressedBy onPress=\{press\}>/);
});
