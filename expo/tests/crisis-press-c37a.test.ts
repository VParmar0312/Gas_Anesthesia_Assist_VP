/**
 * T-C3.7a (S-899, S-888 item 71): whenever a finger comes down on a sheet's Crisis and is lifted on it, the crisis list opens and
 * stays, once, also when the sheet goes in between. Nothing typed is lost, and each save is stored once.
 * The sheets run under React itself (helpers/sheetPages.ts). What iOS does with a touch is for a phone: here is what Gas does
 * with what it is handed, and what of the libraries that rests on. Synthetic data only.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fingerOn, GONE_MS } from "../content/crisisPress";
import { newCase } from "../content/caseWorkspace";
import { forgetSheets } from "../content/sheetHold";
import { BOUNCE_MS, SAME_SPOT, spot } from "../utils/tapGuard";
import { row } from "./helpers/cases";
import { nativeBinary } from "./helpers/nativeBinary";
import { DRAWN } from "./helpers/screen";
import { firstRun, sheetPhone } from "./helpers/sheetPages";
import { fileText, ROOT } from "./helpers/source";
import { until } from "./helpers/underReact";

const real = createRequire(__filename);
const SHEET = "/starting-totals", LOG = "/log", LIST = "/(tabs)/or/crisis";
/** Crisis on an iPhone SE, in the sheet's own points. */
const AT = { x: 283, y: 16, width: 76, height: 48 };
const ON = { pageX: 320, pageY: 40 };
const touch = (at = ON) => ({ nativeEvent: at });
/** What listens for a finger on a sheet that React has let go. */
const CRISIS_TAG = 3672;
type Dead = { heard: (x: number, y: number) => boolean; tags: ReadonlySet<number>; ms: number };
let dead: Dead[] = [];
const REAL = {
  "features/CrisisHold": DRAWN,
  "features/CrisisChip": { CRISIS_LIST: LIST },
  "features/deadTouch": {
    tagsIn: (view: object | null) => new Set(view ? [CRISIS_TAG] : []),
    onDeadTouch: (heard: Dead["heard"], tags: ReadonlySet<number>, ms: number) => void dead.push({ heard, tags, ms }),
  },
};

type Phone = Awaited<ReturnType<typeof sheetPhone>>;
/** The view round Crisis, laid out as on a phone. */
const hold = (p: Phone) => p.parts().find((x) => x.type === "View" && x.props.onTouchCancel)?.props;
async function lay(p: Phone) {
  const view = hold(p)!;
  assert.ok(view, "Crisis is held");
  view.ref.current = { measure: (f: (...n: number[]) => void) => f(0, 0, AT.width, AT.height, AT.x, AT.y) };
  await p.step("later", () => view.onLayout());
}
async function totals(t: TestContext, { sheet = true, typed = true, modules = {} as Record<string, object> } = {}) {
  dead = [];
  const p = await sheetPhone(t, { file: "features/log/StartingTotalsSheet.tsx", entry: "StartingTotalsEntry", route: SHEET, sheet, modules: { ...REAL, ...modules } });
  let stored = 0;
  const update = p.data.startingTotalsStore.update.bind(p.data.startingTotalsStore);
  t.mock.method(p.data.startingTotalsStore, "update", (change: Parameters<typeof update>[0]) => (stored++, update(change)));
  await p.tap("Start from your ACGME totals");
  await lay(p);
  if (typed) {
    await p.type("Spinal", "31");
    await p.type("Day ACGME showed", "2026-12-20");
  }
  return {
    ...p,
    stored: () => stored,
    save: async () => {
      await p.tap("Save totals");
      await until(() => p.data.startingTotalsStore.snapshot().data && !hold(p));
      await p.settle();
    },
    crisis: () => p.nav.did.filter((x) => x.endsWith(LIST)),
  };
}

test("S-899: a finger on Crisis as the save closes the sheet: the crisis list opens, once, and the save is stored once", async (t) => {
  for (const sheet of [true, false]) {
    const p = await totals(t, { sheet });
    const view = hold(p)!;
    await p.step("tap", () => view.onTouchStart(touch()));
    await p.save();
    assert.deepEqual(p.nav.now(), [LOG, LIST], sheet ? "its own page" : "drawn");
    // The finger is lifted: nothing of the sheet is there to hear it, and nothing else opens.
    await p.step("tap", () => view.onTouchEnd(touch()));
    await p.settle();
    assert.deepEqual([p.crisis(), p.stored(), p.data.startingTotalsStore.snapshot().data!.counts], [[`push ${LIST}`], 1, { spinal: 31 }]);
    assert.equal(dead.length, 0, "and nothing listens for a second one");
    await p.close();
  }
});

test("S-899: the same as the first-run sheet closes on Skip", async (t) => {
  const p = await firstRun(t, { modules: { "features/TrainingSetup": DRAWN, "features/Refused": DRAWN, "features/case/undoDelete": { refusedText: () => "" }, ...REAL } });
  await p.tap("Set up");
  await lay(p);
  await p.step("tap", () => hold(p)!.onTouchStart(touch()));
  await p.step("tap", () => p.parts().slice(p.parts().findIndex((x) => x.type === "SafeAreaView")).find((x) => x.props.title === "Skip")!.props.onPress());
  await until(() => !hold(p));
  await p.settle();
  assert.deepEqual(p.nav.now(), ["/today", LIST]);
});

test("S-899: a finger that slid off, was lifted elsewhere, or was taken by a scroll or the pull opens nothing as the sheet goes", async (t) => {
  const ways: Record<string, (v: any) => void> = {
    "slid off": (v) => (v.onTouchStart(touch()), v.onTouchMove(touch({ pageX: 200, pageY: 40 }))),
    "slid off and lifted": (v) => (v.onTouchStart(touch()), v.onTouchMove(touch({ pageX: 320, pageY: 120 })), v.onTouchEnd(touch({ pageX: 320, pageY: 120 }))),
    "taken by the system": (v) => (v.onTouchStart(touch()), v.onTouchCancel(touch())),
    "no finger": () => {},
    // A finger that came down on something else: it is not on Crisis, however long it stays there.
    "only passes over it": (v) => (v.onTouchMove(touch()), v.onTouchMove(touch())),
  };
  for (const [what, finger] of Object.entries(ways)) {
    const p = await totals(t);
    await p.step("tap", () => finger(hold(p)!));
    await p.save();
    assert.deepEqual([p.nav.now(), p.crisis(), p.stored()], [[LOG], [], 1], what);
    await p.close();
  }
  // Strayed by no more than a press may, and back.
  const p = await totals(t);
  await p.step("tap", () => (hold(p)!.onTouchStart(touch()), hold(p)!.onTouchMove(touch({ pageX: 200, pageY: 40 })), hold(p)!.onTouchMove(touch({ pageX: 270, pageY: 80 }))));
  await p.save();
  assert.deepEqual(p.nav.now(), [LOG, LIST]);
});

test("S-895, S-899: a hand that rests elsewhere and moves, or is lifted, is not taken for the finger on Crisis as the sheet goes", async (t) => {
  const on = { identifier: 2, ...ON }, hand = { identifier: 1, pageX: 60, pageY: 500 };
  // iOS tells of both in one event, whose own place is that of either.
  const told = (own: object, changedTouches: object[]) => ({ nativeEvent: { ...own, changedTouches, targetTouches: [on] } });
  const slides = { ...on, pageX: 200 };
  for (const [what, then, stack] of [
    ["trembles", (v) => (v.onTouchStart(told(on, [on])), v.onTouchMove(told(hand, [hand, on]))), [LOG, LIST]],
    ["comes down in the same frame", (v) => v.onTouchStart(told(hand, [hand, on])), [LOG, LIST]],
    ["comes down in the same frame, and the finger slides off", (v) => (v.onTouchStart(told(hand, [hand, on])), v.onTouchMove(told(slides, [slides]))), [LOG]],
    ["trembles as the finger slides off", (v) => (v.onTouchStart(told(on, [on])), v.onTouchMove(told({ ...hand, ...ON }, [{ ...hand, ...ON }, slides]))), [LOG]],
  ] as [string, (v: any) => void, string[]][]) {
    const p = await totals(t);
    await p.step("tap", () => then(hold(p)!));
    await p.save();
    assert.deepEqual(p.nav.now(), stack, what);
    await p.close();
  }
});

test("S-899: the second tap of a double one is no finger on Crisis", async (t) => {
  const p = await totals(t);
  t.mock.method(spot, "refused", () => true);
  await p.step("tap", () => hold(p)!.onTouchStart(touch()));
  await p.save();
  assert.deepEqual(p.nav.now(), [LOG]);
});

test("the tap that opened a drawn sheet counts as one that changed what is under the finger: its second tap presses no Crisis there", async (t) => {
  // At rest since the app came up, then one tap, then the sheet. Elsewhere and later Crisis answers at once.
  const said = (at: number, x: number) => {
    t.mock.method(performance, "now", () => at);
    return spot.down(x, ON.pageY);
  };
  for (const [ms, x, refused] of [[200, ON.pageX, true], [BOUNCE_MS, ON.pageX, false], [200, ON.pageX - SAME_SPOT - 1, false]] as const) {
    t.mock.method(performance, "now", () => 10_000);
    spot.down(ON.pageX, ON.pageY);
    const p = await totals(t, { sheet: false });
    assert.equal(said(10_000 + ms, x), refused, `${ms} ms later at ${x}`);
    t.mock.restoreAll();
    await p.close();
  }
});

test("S-899: the lock takes what the sheet holds from under a finger on Crisis: Crisis opens as by its button, and what is typed is kept", async (t) => {
  const p = await totals(t);
  await p.step("tap", () => hold(p)!.onTouchStart(touch()));
  await p.lock({ locked: true, hidden: false });
  await p.settle();
  assert.deepEqual([p.nav.now(), p.crisis()], [[LOG, LIST], [`dismissTo ${LIST}`]], "never pushed from a sheet that is there");
  await p.lock({ locked: false, hidden: false });
  await p.step("later", () => p.nav.toHome());
  await p.tap("Start from your ACGME totals");
  assert.equal(p.field("Spinal")!.value, "31");
});

/** The Crisis button's own press, as the button has it now. */
const crisisPress = (p: Phone) => p.parts().find((x) => x.props.title === "Crisis")!.props.onPress as () => void;

test("S-899: a second finger that is down as Crisis takes the sheet away opens nothing more, whether it counted or was refused", async (t) => {
  for (const sheet of [true, false])
    for (const second of ["down", "refused", "refused and lifted"]) {
      const p = await totals(t, { sheet });
      // A busy phone: the router takes the press a moment later, and the second finger comes in between.
      const free = p.nav.busy();
      const view = hold(p)!;
      const press = crisisPress(p);
      await p.step("tap", () => (view.onTouchStart(touch()), view.onTouchEnd(touch()), press()));
      const refused = t.mock.method(spot, "refused", () => second.startsWith("refused"));
      await p.step("tap", () => {
        view.onTouchStart(touch());
        if (second === "refused and lifted") view.onTouchEnd(touch());
      });
      assert.ok(hold(p), "the sheet is still there");
      free();
      await until(() => !hold(p));
      await p.settle();
      refused.mock.restore();
      const what = `${sheet ? "its own page" : "drawn"}, ${second}`;
      assert.deepEqual([p.nav.now(), p.crisis()], [[LOG, LIST], [`${sheet ? "dismissTo" : "push"} ${LIST}`]], what);
      assert.equal(dead.length, 0, `${what}: nothing listens for one more`);
      await p.close();
    }
});

test("S-899: two or three presses before the router has taken the first open the list once; later Crisis is itself again", async (t) => {
  for (const sheet of [true, false]) {
    let clock = 5_000;
    const now = t.mock.method(performance, "now", () => clock);
    const p = await totals(t, { sheet });
    const press = crisisPress(p);
    p.nav.busy();
    await p.step("tap", () => (press(), press(), press()));
    assert.equal(p.crisis().length, 1, sheet ? "its own page" : "drawn");
    // Should the page not have come, a press is never refused for long.
    clock += 500;
    await p.step("tap", () => press());
    assert.equal(p.crisis().length, 2);
    now.mock.restore();
    await p.close();
  }
});

test("S-899: Wrap up: the case is logged once with a finger on Crisis; the case page it asked for never comes up over Crisis", async (t) => {
  const NOW = new Date(2026, 11, 22, 12);
  const own = Object.fromEntries(["logBatch", "wrapUpModel", "wrapUpValues", "wrapUpWrite"].map((f) => [`features/log/${f}`, real(`../features/log/${f}`)]));
  for (const [way, finger] of [["Log", "down"], ["Open case page", "down"], ["Open case page", "lifted before the router took the sheet"]]) {
    forgetSheets();
    t.mock.timers.reset();
    t.mock.timers.enable({ apis: ["Date"], now: NOW });
    const p = await sheetPhone(t, {
      file: "features/log/WrapUp.tsx", entry: "WrapUp", route: "/wrap-up",
      modules: { ...own, "features/log/WrapUpRow": DRAWN, "features/log/IncludeValues": { IncludeValues: "IncludeValues", withValues: (x: unknown) => x }, "features/moveReader": { moveReader() {} }, ...REAL },
      before: (data) =>
        data.workspaceStore.update(() => [newCase("a", row("G-22222", "2026-12-22", { procedure: "Hernia repair", ...(way === "Log" ? {} : { attending: "" }) }), "name", "synthetic", NOW)]),
    });
    await p.tap("Wrap up");
    if (way === "Log") await p.step("tap", () => p.parts().find((x) => /^Log Hernia repair/.test(x.props.label ?? ""))!.props.onPress());
    await lay(p);
    // Crisis's own press comes between the other control and the router: both are heard, and Crisis is what stays.
    const press = finger === "down" ? null : crisisPress(p);
    const free = press ? p.nav.busy() : () => {};
    if (!press) await p.step("tap", () => hold(p)!.onTouchStart(touch()));
    const at = p.parts().find((x) => x.props.onPress && (x.props.title === way || (way === "Log" && /^Log 1/.test(x.props.title ?? ""))));
    assert.ok(at, `${way}: ${p.parts().map((x) => x.props.title).filter(Boolean).join(" | ")}`);
    await p.step("tap", () => at.props.onPress());
    if (press) {
      assert.ok(hold(p), "the sheet is still there");
      await p.step("tap", press);
      free();
    }
    await until(() => !hold(p));
    // A page asked for late comes late.
    await p.step("later", () => {}, press ? 200 : 40);
    assert.deepEqual(p.nav.now(), [LOG, LIST], `${way}, ${finger}: ${p.nav.did.join(", ")}`);
    if (!press) assert.deepEqual(p.nav.did.slice(1), ["close /wrap-up", `push ${LIST}`], way);
    if (way === "Log") {
      await until(() => p.data.workspaceStore.snapshot().data[0].loggedAt);
      assert.equal(p.data.acgmeCaseStore.snapshot().data.length, 1);
    }
    await p.close();
  }
});

test("S-899: the finger's own rules", () => {
  const f = fingerOn();
  f.move(320, 40);
  assert.equal(f.on(), false, "a finger that came down elsewhere and passes over");
  f.down(320, 40);
  f.move(350, 60);
  assert.equal(f.on(), true, "not measured yet: near where it came down");
  f.move(320, 90);
  assert.equal(f.on(), false);
  f.placed(AT);
  f.move(264, 90);
  assert.equal(f.on(), true, "as far as React Native lets a press stray");
  f.move(262, 90);
  assert.equal(f.on(), false);
  f.up();
  assert.equal(f.pressed(), false);
  f.move(320, 40);
  assert.equal(f.on(), false, "nor does one count that passes over a Crisis whose place is known");
  f.up();
  assert.equal(f.pressed(), false);
  f.down(320, 40);
  f.up();
  assert.deepEqual([f.on(), f.pressed()], [false, false], "lifted is not pressed yet: the button may have refused it");
  f.answered();
  // The second of a double tap; and the lift of one that was refused, so that no `down` was counted.
  f.down(320, 40);
  assert.deepEqual([f.on(), f.pressed()], [true, true]);
  f.up();
  f.up();
  assert.deepEqual([f.on(), f.pressed()], [false, true], "no finger that comes after takes it back");
});

test("S-899: a finger that comes down on Crisis after React let the sheet go opens the list, once; beside it, or after Crisis itself, nothing", async (t) => {
  for (const sheet of [true, false]) {
    const p = await totals(t, { sheet });
    await p.save();
    assert.deepEqual([dead.length, [...dead[0].tags], dead[0].ms, p.nav.now()], [1, [CRISIS_TAG], GONE_MS, [LOG]]);
    await p.step("tap", () => assert.equal(dead[0].heard(320, 300), false, "anywhere else is not for it"));
    assert.deepEqual(p.nav.now(), [LOG]);
    await p.step("tap", () => assert.equal(dead[0].heard(ON.pageX, ON.pageY), true));
    await p.settle();
    assert.deepEqual([p.nav.now(), p.crisis(), p.stored()], [[LOG, LIST], [`push ${LIST}`], 1]);
    await p.close();
    // Crisis was pressed: the way out is Crisis, and a second one would open it twice.
    const q = await totals(t, { sheet });
    await q.step("tap", crisisPress(q));
    await until(() => !hold(q));
    await q.settle();
    assert.deepEqual([q.nav.now(), q.crisis().length, dead.length], [[LOG, LIST], 1, 0]);
    // The form counts as leaving for a second (useJustLeft): its timer ends before the page is taken away.
    await q.step("later", () => {}, 1_050);
    await q.close();
  }
});

test("S-899: Crisis is looked for where it stood last: with the keyboard up a drawn sheet loses the strip over it", async (t) => {
  const p = await totals(t, { sheet: false });
  const strip = () => p.parts().find((x) => x.props.accessibilityViewIsModal)!.props.style.marginTop as number;
  const tall = (height: number) =>
    p.step("later", () => p.parts().find((x) => x.type === "View" && x.props.onLayout && x.props.style?.justifyContent === "flex-end")!.props.onLayout({ nativeEvent: { layout: { width: 375, height } } }));
  hold(p)!.ref.current = { measure: (f: (...n: number[]) => void) => f(0, 0, AT.width, AT.height, AT.x, 200 * Math.sign(strip()) + 8) };
  await tall(647);
  assert.equal(strip(), 20);
  await tall(387);
  assert.equal(strip(), 0);
  await p.save();
  assert.deepEqual([dead[0].heard(ON.pageX, 230), dead[0].heard(ON.pageX, 30)], [false, true]);
});

type Heard = (e: object) => void;
test("S-899: a touch that names the Crisis that went, or no view, is taken; one on any other view is not, and the listening ends with its time or its finger", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const raw = new Set<Heard>();
  const bin = nativeBinary({
    present: [],
    given: { "react-native/Libraries/Core/RawEventEmitter": { __esModule: true, default: { addListener: (on: string, f: Heard) => (assert.equal(on, "topTouchStart"), raw.add(f), { remove: () => raw.delete(f) }) } } },
  });
  t.after(() => bin.close());
  const { onDeadTouch, tagsIn } = bin.load("features/deadTouch");
  // React Native's elements: a view, the button in it, the words in that.
  const tags = tagsIn({ __nativeTag: 10, children: [{ __nativeTag: 11, children: { length: 1, 0: { __nativeTag: 12, children: [] } } }] });
  assert.deepEqual([[...tags], [...tagsIn(null)]], [[10, 11, 12], []]);
  const at: number[][] = [];
  const down = (nativeEvent: object) => [...raw].forEach((f) => f({ eventName: "topTouchStart", nativeEvent }));
  onDeadTouch((x: number, y: number) => (at.push([x, y]), y < 100), tags, GONE_MS);
  // The Crisis of the page under the sheet, at the same place.
  down({ target: 13, changedTouches: [ON] });
  down({});
  assert.deepEqual(at, []);
  down({ changedTouches: [{ pageX: 320, pageY: 300 }] });
  assert.equal(raw.size, 1, "not for it: it goes on");
  down({ changedTouches: [ON] });
  assert.deepEqual([at, raw.size], [[[320, 300], [320, 40]], 0]);
  for (const target of [10, 11, 12]) {
    onDeadTouch(() => true, tags, GONE_MS);
    down({ target, changedTouches: [ON] });
    assert.equal(raw.size, 0, `a touch that names ${target}`);
  }
  onDeadTouch(() => assert.fail("nobody pressed"), tags, GONE_MS);
  t.mock.timers.tick(GONE_MS - 1);
  assert.equal(raw.size, 1);
  t.mock.timers.tick(1);
  assert.equal(raw.size, 0);
});

test("S-899: what the libraries do that this rests on", () => {
  const lib = (...p: string[]) => readFileSync(join(ROOT, "node_modules", ...p), "utf8");
  // Every event is named on the emitter before it is given to a component, and with no `target` where the view is gone.
  for (const kind of ["prod", "dev"]) {
    const fabric = lib("react-native", "Libraries", "Renderer", "implementations", `ReactFabric-${kind}.js`);
    const at = fabric.indexOf("function dispatchEvent(");
    assert.ok(at > 0, kind);
    assert.match(fabric.slice(at, at + 2_500), /RawEventEmitter\.emit\(\s*topLevelType,\s*event\s*\)/, kind);
  }
  const binding = lib("react-native", "ReactCommon", "react", "renderer", "uimanager", "UIManagerBinding.cpp");
  assert.match(binding, /if \(instanceHandle\.isUndefined\(\)\) \{\s*return jsi::Value::null\(\);\s*\}[\s\S]{0,400}"target", eventTarget->getTag\(\)/);
  const element = lib("react-native", "src", "private", "webapis", "dom", "nodes", "ReactNativeElement.js");
  assert.match(element, /this\.__nativeTag = tag;/);
  assert.match(lib("react-native", "src", "private", "webapis", "dom", "nodes", "ReadOnlyElement.js"), /get children\(\): HTMLCollection/);
  assert.doesNotMatch(fileText("features/deadTouch.ts"), /import|require/);
});
