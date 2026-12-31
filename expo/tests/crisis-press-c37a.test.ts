/**
 * T-C3.7a (S-899, S-888 item 71): whenever a finger comes down on a sheet's Crisis and is lifted on it, the crisis list opens and
 * stays, once, also when the sheet goes in between or iOS is sliding it. Nothing typed is lost, and each save is stored once.
 * The sheets run under React itself (helpers/sheetPages.ts). What iOS does with a touch is for a phone: here is what Gas does
 * with what it is handed, and what of the libraries that rests on. Synthetic data only.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { catcher, crisisCatch, fingerOn, GONE_CATCH_MS, RISE_CATCH_MS } from "../content/crisisPress";
import { newCase } from "../content/caseWorkspace";
import { forgetSheets } from "../content/sheetHold";
import { spot } from "../utils/tapGuard";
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
const PRESSED_OPACITY = 0.75;
const REAL = {
  "features/CrisisHold": DRAWN,
  "features/CrisisChip": { CRISIS_LIST: LIST },
  // Reduce Motion is off: iOS slides a drawn sheet too.
  "components/ui/useReducedMotion": { useReducedMotion: () => false },
  "components/ui/PressableScale": { PressableScale: "PressableScale", PRESSED_OPACITY },
};
/** The lock is off, and what the sheet asks React Native's Modal to tell it is kept. */
const modal: { onShow?: () => void } = {};
const OPEN_LOCK = {
  useLock: () => ({ locked: false, hidden: false }),
  GuardedSheet: ({ children }: any) => children,
  GuardedModal: ({ children, onShow }: any) => ((modal.onShow = onShow), children),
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
  t.after(() => crisisCatch.drop(crisisCatch.now()));
  crisisCatch.drop(crisisCatch.now());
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
    assert.equal(crisisCatch.now(), null, "and no second place to press is left");
    await p.close();
  }
});

test("S-899: the same as the first-run sheet closes on Skip", async (t) => {
  crisisCatch.drop(crisisCatch.now());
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

test("S-899: the second tap of a double one is no finger on Crisis", async (t) => {
  const p = await totals(t);
  t.mock.method(spot, "refused", () => true);
  await p.step("tap", () => hold(p)!.onTouchStart(touch()));
  await p.save();
  assert.deepEqual(p.nav.now(), [LOG]);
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

test("S-899: as a sheet goes by itself, a press at Crisis's place in the window opens Crisis, once; not after Crisis itself, nor a pull", async (t) => {
  let p = await totals(t);
  crisisCatch.drop(crisisCatch.now());
  await p.save();
  const way = crisisCatch.now()!;
  assert.deepEqual([way.place, way.gone, way.ms, p.nav.now()], [AT, AT, GONE_CATCH_MS, [LOG]]);
  await p.step("tap", () => (crisisCatch.take(way), crisisCatch.take(way)));
  await p.settle();
  assert.deepEqual([p.nav.now(), p.crisis(), crisisCatch.now()], [[LOG, LIST], [`push ${LIST}`], null]);
  await p.close();
  // Crisis was pressed: the way out is Crisis, and a second one would open it twice.
  p = await totals(t);
  crisisCatch.drop(crisisCatch.now());
  await p.step("tap", () => (hold(p)!.onTouchStart(touch()), hold(p)!.onTouchEnd(touch()), p.parts().find((x) => x.props.title === "Crisis")!.props.onPress()));
  await until(() => !hold(p));
  await p.settle();
  assert.deepEqual([p.nav.now(), p.crisis(), crisisCatch.now()], [[LOG, LIST], [`dismissTo ${LIST}`], null]);
  await p.close();
});

/** The Crisis button's own press, as the button has it now. */
const crisisPress = (p: Phone) => p.parts().find((x) => x.props.title === "Crisis")!.props.onPress as () => void;

test("S-899: a second finger that is down as Crisis takes the sheet away opens nothing more, whether it counted or was refused", async (t) => {
  for (const sheet of [true, false])
    for (const second of ["down", "refused", "refused and lifted", "at its place in the window"]) {
      const p = await totals(t, { sheet });
      // A busy phone: the router takes the press a moment later, and the second finger comes in between.
      p.nav.slow(60);
      const view = hold(p)!;
      const risen = crisisCatch.now()!;
      if (second !== "at its place in the window") crisisCatch.drop(risen);
      const press = crisisPress(p);
      await p.step("tap", () => (view.onTouchStart(touch()), view.onTouchEnd(touch()), press()));
      const refused = t.mock.method(spot, "refused", () => second.startsWith("refused"));
      await p.step("tap", () => {
        if (second === "at its place in the window") return risen.held!(true);
        view.onTouchStart(touch());
        if (second === "refused and lifted") view.onTouchEnd(touch());
      });
      assert.ok(hold(p), "the sheet is still there");
      await until(() => !hold(p));
      await p.settle();
      refused.mock.restore();
      const what = `${sheet ? "its own page" : "drawn"}, ${second}`;
      assert.deepEqual([p.nav.now(), p.crisis()], [[LOG, LIST], [`${sheet ? "dismissTo" : "push"} ${LIST}`]], what);
      assert.equal(crisisCatch.now(), null, `${what}: no place is left to press over the list`);
      await p.close();
    }
});

test("S-899: two or three presses before the router has taken the first open the list once; later Crisis is itself again", async (t) => {
  for (const sheet of [true, false]) {
    let clock = 5_000;
    const now = t.mock.method(performance, "now", () => clock);
    const p = await totals(t, { sheet });
    const press = crisisPress(p);
    const way = crisisCatch.now()!;
    p.nav.slow(60);
    await p.step("tap", () => (press(), press(), way.open()));
    assert.equal(p.crisis().length, 1, sheet ? "its own page" : "drawn");
    // Should the page not have come, a press is never refused for long.
    clock += 500;
    await p.step("tap", () => press());
    assert.equal(p.crisis().length, 2);
    now.mock.restore();
    await p.close();
  }
});

test("S-899: lifted on Crisis, but its button took no press: a save that ends then still leaves Crisis's place to press", async (t) => {
  const p = await totals(t);
  crisisCatch.drop(crisisCatch.now());
  await p.step("tap", () => (hold(p)!.onTouchStart(touch()), hold(p)!.onTouchEnd(touch())));
  await p.save();
  assert.deepEqual([p.nav.now(), crisisCatch.now()?.place], [[LOG], AT]);
});

test("S-899: the place is the window's: the page sheet's own top is added, also when iOS lays the sheet out a moment later", async (t) => {
  const p = await totals(t);
  // The window of the stand-in is 667 pt high (helpers/screen.ts); the sheet starts 54 pt down.
  await p.step("later", () => p.parts().find((x) => x.type === "SafeAreaView")!.props.onLayout({ nativeEvent: { layout: { width: 375, height: 613 } } }));
  assert.deepEqual([crisisCatch.now()!.place, crisisCatch.now()!.gone], [{ ...AT, y: AT.y + 54 }, null], "sliding up");
  await p.save();
  assert.deepEqual([crisisCatch.now()!.place, crisisCatch.now()!.gone], [{ ...AT, y: AT.y + 54 }, AT], "sliding out");
});

test("S-899: a page sheet that was pulled down has slid out already: the page under it has its own buttons", async (t) => {
  // Let go half way it stands again, and it is as any other.
  for (const [told, left] of [[[true], null], [[true, false], AT]] as const) {
    const p = await totals(t, { typed: false });
    crisisCatch.drop(crisisCatch.now());
    await p.step("later", () => told.forEach((closing) => p.nav.tell(SHEET, "transitionStart", { closing })));
    await p.step("later", () => p.nav.pull());
    await until(() => !hold(p));
    assert.deepEqual([p.nav.now(), crisisCatch.now()?.place ?? null], [[LOG], left]);
    await p.close();
  }
});

test("S-888 (71): while iOS slides a sheet up, a press at Crisis's place is Crisis's own: what is typed is kept", async (t) => {
  const p = await totals(t);
  const way = crisisCatch.now()!;
  assert.deepEqual([way.place, way.gone, way.ms], [AT, null, RISE_CATCH_MS]);
  // Laid out again once the time is over: it does not come back.
  await p.step("tap", () => crisisCatch.take(way));
  await until(() => !hold(p));
  await p.settle();
  assert.deepEqual([p.nav.now(), p.crisis(), crisisCatch.now()], [[LOG, LIST], [`dismissTo ${LIST}`], null]);
  await p.step("later", () => p.nav.toHome());
  await p.tap("Start from your ACGME totals");
  assert.equal(p.field("Spinal")!.value, "31");
  await lay(p);
  assert.ok(crisisCatch.now());
  crisisCatch.drop(crisisCatch.now());
  await p.step("later", () => hold(p)!.onLayout());
  await p.step("later", () => hold(p)!.onLayout());
  assert.equal(crisisCatch.now(), null);
});

test("S-899: a finger on the place over the window dims the sheet's Crisis, at once, and one that slid off does not", async (t) => {
  for (const sheet of [true, false]) {
    const p = await totals(t, { sheet });
    const over = phoneWith();
    const place = async () => (await over.draw())[1].props;
    const look = () => flat(hold(p)!.style).opacity ?? 1;
    assert.equal(look(), 1, "at rest it is as it was");
    const press = await place();
    press.onTouchStart();
    await p.step("tap", () => press.onPressIn({ nativeEvent: {} }));
    assert.equal(look(), PRESSED_OPACITY);
    await p.step("tap", () => press.onPressOut({ nativeEvent: {} }));
    assert.equal(look(), 1, "slid off");
    await p.step("tap", () => press.onPressIn({ nativeEvent: {} }));
    // Its longest time is over and the sheet stands, but a finger is on it.
    await p.step("later", () => crisisCatch.show({ ...crisisCatch.now()!, over: true }));
    await place();
    assert.equal(look(), PRESSED_OPACITY, "a hold stays dimmed");
    await p.step("tap", () => (press.onTouchEnd(), press.onPress({ nativeEvent: {} })));
    await until(() => !hold(p));
    await p.settle();
    assert.deepEqual([p.nav.now(), p.crisis().length, crisisCatch.now()], [[LOG, LIST], 1, null]);
    over.bin.close();
    await p.close();
  }
});

test("S-899: a place that goes leaves no Crisis dimmed; a sheet that goes under a finger on it opens the list", async (t) => {
  const p = await totals(t);
  await p.step("tap", () => crisisCatch.now()!.held!(true));
  await p.step("later", () => crisisCatch.drop(crisisCatch.now()));
  assert.equal(hold(p)!.style, undefined);
  await p.save();
  assert.deepEqual(p.nav.now(), [LOG]);
  await p.close();
  const q = await totals(t);
  await q.step("tap", () => crisisCatch.now()!.held!(true));
  await q.save();
  assert.deepEqual([q.nav.now(), q.crisis(), q.stored(), crisisCatch.now()], [[LOG, LIST], [`push ${LIST}`], 1, null]);
});

test("S-899: the place goes as the sheet says that it stands, never from under a finger, and does not come back", async (t) => {
  for (const sheet of [true, false]) {
    const p = await totals(t, { sheet, modules: { "features/AppLock": OPEN_LOCK } });
    const stands = () => p.step("later", () => (sheet ? p.nav.tell(SHEET, "transitionEnd", { closing: false }) : modal.onShow!()));
    assert.ok(!crisisCatch.now()!.over);
    if (sheet) await p.step("later", () => p.nav.tell(SHEET, "transitionEnd", { closing: true }));
    assert.ok(!crisisCatch.now()!.over, "on its way out it does not stand");
    const over = phoneWith();
    const press = (await over.draw())[1].props;
    press.onTouchStart();
    await stands();
    assert.equal(crisisCatch.now()!.over, true);
    await over.draw();
    assert.ok(crisisCatch.now(), "a finger is on it");
    press.onTouchEnd();
    await p.settle();
    assert.equal(crisisCatch.now(), null, "lifted, slid off");
    await p.step("later", () => hold(p)!.onLayout());
    await p.step("later", () => hold(p)!.onLayout());
    assert.equal(crisisCatch.now(), null);
    over.bin.close();
    await p.close();
  }
  // With no finger on it, at once; and a sheet that stood before it was laid out needs none.
  crisisCatch.show({ id: "one", place: AT, gone: null, ms: 10_000, over: true, open() {} });
  await phoneWith().draw();
  assert.equal(crisisCatch.now(), null);
});

test("S-899: Reduce Motion: iOS slides nothing, so nothing lies over the window; a finger on Crisis still opens the list", async (t) => {
  const modules = { "components/ui/useReducedMotion": { useReducedMotion: () => true } };
  for (const sheet of [true, false]) {
    const p = await totals(t, { sheet, modules });
    assert.equal(crisisCatch.now(), null, "as it comes");
    await p.save();
    const way = crisisCatch.now()!;
    assert.deepEqual([way.place, way.gone, p.nav.now()], [null, AT, [LOG]], "as it goes");
    const over = phoneWith();
    assert.equal((await over.draw()).length, 0, "the page under it has every touch");
    // A view of the sheet that React has let go and iOS has not taken away yet.
    await p.step("tap", () => [...over.raw.get("topTouchStart")!].forEach((f) => f({ nativeEvent: { changedTouches: [ON] } })));
    await p.settle();
    assert.deepEqual([p.nav.now(), p.crisis(), crisisCatch.now()], [[LOG, LIST], [`push ${LIST}`], null]);
    over.bin.close();
    await p.close();
    const q = await totals(t, { sheet, modules });
    await q.step("tap", () => hold(q)!.onTouchStart(touch()));
    await q.save();
    assert.deepEqual([q.nav.now(), q.crisis(), q.stored(), crisisCatch.now()], [[LOG, LIST], [`push ${LIST}`], 1, null]);
    await q.close();
  }
});

test("S-899: with the keyboard up a drawn sheet loses the strip over it and Crisis goes up: its place goes with it", async (t) => {
  const p = await totals(t, { sheet: false });
  const strip = () => p.parts().find((x) => x.props.accessibilityViewIsModal)!.props.style.marginTop as number;
  const tall = (height: number) =>
    p.step("later", () => p.parts().find((x) => x.type === "View" && x.props.onLayout && x.props.style?.justifyContent === "flex-end")!.props.onLayout({ nativeEvent: { layout: { width: 375, height } } }));
  hold(p)!.ref.current = { measure: (f: (...n: number[]) => void) => f(0, 0, AT.width, AT.height, AT.x, 8 + strip()) };
  await tall(647);
  assert.deepEqual([strip(), crisisCatch.now()!.place!.y], [20, 28]);
  // While it slides up, under a finger: it is the same place still.
  const { id } = crisisCatch.now()!;
  await tall(387);
  assert.deepEqual([strip(), crisisCatch.now()!.place!.y, crisisCatch.now()!.id], [0, 8, id], "as it comes");
  // Its time is over: measured again, it does not come back.
  crisisCatch.drop(crisisCatch.now());
  await tall(647);
  await tall(387);
  assert.equal(crisisCatch.now(), null);
  await p.save();
  assert.deepEqual([crisisCatch.now()!.place!.y, crisisCatch.now()!.gone!.y], [8, 8], "as it goes");
});

test("S-899: Wrap up: the case is logged once with a finger on Crisis; the case page it asked for never comes up over Crisis", async (t) => {
  const NOW = new Date(2026, 11, 22, 12);
  const own = Object.fromEntries(["logBatch", "wrapUpModel", "wrapUpValues", "wrapUpWrite"].map((f) => [`features/log/${f}`, real(`../features/log/${f}`)]));
  for (const [way, finger] of [["Log", "down"], ["Open case page", "down"], ["Open case page", "lifted before the router took the sheet"]]) {
    forgetSheets();
    crisisCatch.drop(crisisCatch.now());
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
    if (press) p.nav.slow(60);
    else await p.step("tap", () => hold(p)!.onTouchStart(touch()));
    const at = p.parts().find((x) => x.props.onPress && (x.props.title === way || (way === "Log" && /^Log 1/.test(x.props.title ?? ""))));
    assert.ok(at, `${way}: ${p.parts().map((x) => x.props.title).filter(Boolean).join(" | ")}`);
    await p.step("tap", () => at.props.onPress());
    if (press) {
      assert.ok(hold(p), "the sheet is still there");
      await p.step("tap", press);
    }
    await until(() => !hold(p));
    // A page asked for late comes as late as the router is slow.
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
  const c = catcher();
  const [a, b] = ["a", "b"].map((id) => ({ id, place: AT, gone: null, ms: 1, open: () => assert.fail("not its press") }));
  c.show(a);
  c.show(b);
  c.drop(a);
  c.take(a);
  assert.equal(c.now(), b, "a sheet that goes takes away only its own");
});

// ---- The place over the window (iPhone) ----

type Heard = (e: object) => void;
function phoneWith({ listening = false, timers = [] as (() => void)[] } = {}) {
  const raw = new Map<string, Set<Heard>>();
  const bin = nativeBinary({
    present: [],
    given: {
      "react-native-screens": { FullWindowOverlay: "FullWindowOverlay" },
      "components/ui/useScreenReader": { useScreenReader: () => listening },
      "react-native/Libraries/Core/RawEventEmitter": {
        __esModule: true,
        default: { addListener: (on: string, f: Heard) => (raw.set(on, (raw.get(on) ?? new Set()).add(f)), { remove: () => raw.get(on)!.delete(f) }) },
      },
    },
  });
  return { bin, raw, timers, draw: () => bin.render(bin.h(bin.load("features/CrisisCatch").CrisisCatch)) };
}
const flat = (style: unknown): Record<string, any> => Object.assign({}, ...[style].flat(Infinity).filter(Boolean));

test("S-899: over the window there is nothing but Crisis's own place, not seen and not read out", async (t) => {
  t.after(() => crisisCatch.drop(crisisCatch.now()));
  let opened = 0;
  crisisCatch.show({ id: "one", place: { ...AT, y: 36 }, gone: null, ms: 10_000, open: () => void opened++ });
  const tree = await phoneWith().draw();
  assert.deepEqual(tree.map((x) => x.type), ["FullWindowOverlay", "Pressable"], "no engine, no wrapper that would take touches beside it");
  assert.equal(tree[0].props.unstable_accessibilityContainerViewIsModal, false);
  const { left, top, width, height, ...more } = flat(tree[1].props.style);
  assert.deepEqual([left, top, width, height, more], [283, 36, 76, 48, { position: "absolute", opacity: 1 }]);
  assert.deepEqual([tree[1].props.accessible, tree[1].props.accessibilityElementsHidden], [false, true]);
  tree[1].props.onPress({ nativeEvent: {} });
  assert.deepEqual([opened, crisisCatch.now()], [1, null]);
  assert.equal((await phoneWith().draw()).length, 0, "at rest there is no window over the app");
});

test("S-899: with VoiceOver nothing is laid over the window, and nothing is kept for the day it is switched off", async (t) => {
  t.after(() => crisisCatch.drop(crisisCatch.now()));
  for (const gone of [null, AT]) {
    crisisCatch.show({ id: "one", place: AT, gone, ms: 10_000, open: () => assert.fail("nobody pressed Crisis") });
    assert.equal((await phoneWith({ listening: true }).draw()).length, 0);
    assert.equal(crisisCatch.now(), null);
    assert.equal((await phoneWith().draw()).length, 0);
  }
});

test("S-899: its time only takes it away, and never from under a finger", async (t) => {
  t.after(() => crisisCatch.drop(crisisCatch.now()));
  const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
  let opened = 0;
  const show = () => crisisCatch.show({ id: "one", place: AT, gone: null, ms: 20, open: () => void opened++ });
  show();
  await phoneWith().draw();
  await wait(60);
  assert.equal(crisisCatch.now(), null, "gone by itself");
  show();
  let [, press] = await phoneWith().draw();
  press.props.onTouchStart();
  await wait(60);
  assert.ok(crisisCatch.now(), "a finger is on it");
  // React Native tells the view first that the finger was lifted, or the press first: either way it counts.
  press.props.onTouchEnd();
  press.props.onPress({ nativeEvent: {} });
  assert.equal(opened, 1);
  show();
  [, press] = await phoneWith().draw();
  press.props.onTouchStart();
  await wait(60);
  press.props.onTouchCancel();
  await wait(10);
  assert.deepEqual([opened, crisisCatch.now()], [1, null], "slid off: nothing, and it goes");
});

test("S-899: a finger on the sheet's Crisis after React let the sheet go, before iOS did, opens Crisis; a live touch and any other place do not", async (t) => {
  t.after(() => crisisCatch.drop(crisisCatch.now()));
  let opened = 0;
  crisisCatch.show({ id: "one", place: { ...AT, y: 70 }, gone: AT, ms: 10_000, open: () => void opened++ });
  const p = phoneWith();
  await p.draw();
  const down = (nativeEvent: object) => [...p.raw.get("topTouchStart")!].forEach((f) => f({ eventName: "topTouchStart", nativeEvent }));
  down({ target: 12, changedTouches: [ON] });
  down({ changedTouches: [{ pageX: 320, pageY: 300 }] });
  down({});
  assert.equal(opened, 0);
  down({ changedTouches: [ON] });
  down({ changedTouches: [ON] });
  assert.deepEqual([opened, crisisCatch.now()], [1, null]);
  // As a sheet slides up nothing of it is dead, so nothing is listened for.
  crisisCatch.show({ id: "one", place: AT, gone: null, ms: 10_000, open() {} });
  const rise = phoneWith();
  await rise.draw();
  assert.equal(rise.raw.get("topTouchStart"), undefined);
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
  assert.match(lib("react-native", "src", "react-private-interface.js"), /get RawEventEmitter\(\)[^{]*\{\s*return require\('\.\.\/Libraries\/Core\/RawEventEmitter'\)\.default;/);
  const binding = lib("react-native", "ReactCommon", "react", "renderer", "uimanager", "UIManagerBinding.cpp");
  assert.match(binding, /if \(instanceHandle\.isUndefined\(\)\) \{\s*return jsi::Value::null\(\);\s*\}[\s\S]{0,400}"target", eventTarget->getTag\(\)/);
  // The overlay hangs on the window itself, over what is presented there, and takes a touch only where a view of ours is.
  const overlay = lib("react-native-screens", "ios", "RNSFullWindowOverlay.mm");
  assert.match(overlay, /\[window addSubview:_container\];/);
  assert.match(overlay, /pointInside:\(CGPoint\)point[\s\S]{0,200}for \(UIView \*view in \[self subviews\]\)/);
});

test("S-899: the place over the window is asked for in the root layout alone, and on the iPhone alone", () => {
  assert.match(fileText("app/_layout.tsx"), /<AppLockCover \/>[\s\S]{0,200}<CrisisCatch \/>/);
  assert.doesNotMatch(fileText("features/CrisisCatch.tsx"), /import|require/);
  assert.doesNotMatch(fileText("features/deadTouch.ts"), /import|require/);
});
