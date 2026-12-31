/**
 * C3.7 (T-C3.7, craft program §3.4): what floats over a page. One opaque surface under every message and receipt, with an engine,
 * without one and on a crisis page; glass switched off and its rules whole; the words' margins; a message that takes another's place on
 * the OR tab; the reasons of a form that move nothing under the typing; the Library's star message; and the tab bar's own scheme.
 * What is seen frame by frame is in scripts/motion-check.js. Synthetic data only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import * as React from "react";
import { increasedContrast, metrics, orDim, palettes, textRoles, type Palette } from "../constants/theme";
import * as native from "../content/native";
import * as undoDelete from "../features/case/undoDelete";
import { spot } from "../utils/tapGuard";
import { TOAST_ACTION_SIDE, TOAST_SIDE } from "../utils/toastFit";
import { row } from "./helpers/cases";
import { Disk } from "./helpers/iosStorage";
import { animated, flat, phone, type Engine } from "./helpers/motionPhone";
import { nativeBinary, type Drawn } from "./helpers/nativeBinary";
import { appStores, DRAWN, screen } from "./helpers/screen";
import { fileText, ROOT } from "./helpers/source";
import { underReact } from "./helpers/underReact";

const ours = ["app", "components", "content", "features", "services", "utils"].flatMap((d) =>
  readdirSync(join(ROOT, d), { recursive: true, encoding: "utf8" }).filter((f) => /\.tsx?$/.test(f)).map((f) => `${d}/${f}`),
);
const { NATIVE, NATIVE_GLASS } = native;
const code = (f: string) => fileText(f).replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/.*$/gm, "$1");
const SIX: [string, Palette][] = (
  [["light", palettes.light], ["dark", palettes.dark], ["OR-dim", orDim]] as [string, Palette][]
).flatMap(([name, p]) => [[name, p], [`increased ${name}`, increasedContrast(p)]] as [string, Palette][]);

/** A message under an engine, or none, in a palette; `still`: in a StaticScope, as on a crisis page. */
async function drawn(which: Engine, palette: Palette, props: Record<string, unknown>, still = false): Promise<Drawn[]> {
  const p = phone(which, false);
  const { PaletteContext } = p.load("components/ui/theme");
  const toast = p.h(PaletteContext.Provider, { value: palette }, p.h(p.load("components/ui/Toast").Toast, props));
  const tree = await p.show(still ? p.h(p.StaticScope, null, toast) : toast);
  p.close();
  return tree;
}
const MESSAGES = [{ message: "Case deleted.", onUndo() {} }, { message: "Saved G-8M4R2.", receipt: true, onClose() {} }, { message: "Copied." }];

test("T-C3.7: a message and a receipt stand on one opaque FloatingSurface in every palette, with an engine, without one and on a crisis page; no glass", async () => {
  for (const [name, p] of SIX)
    for (const [which, still] of [["legacy", false], ["reanimated", false], ["none", false], ["legacy", true]] as [Engine, boolean][])
      for (const props of MESSAGES) {
        const why = `${name}, ${which}${still ? " in a StaticScope" : ""}, ${props.message}`;
        const tree = await drawn(which, p, props, still);
        const grounds = tree.filter((n) => flat(n.props.style).backgroundColor);
        assert.equal(grounds.length, 1, `${why}: one ground`);
        const look = flat(grounds[0].props.style);
        assert.equal(grounds[0].type, "View", `${why}: the ground itself never moves`);
        assert.match(look.backgroundColor, /^#[0-9A-Fa-f]{6}$/, `${why}: opaque`);
        assert.equal(look.opacity ?? 1, 1, `${why}: and not seen through as a whole`);
        assert.deepEqual([look.backgroundColor, look.borderRadius, look.borderWidth, look.borderColor, !!look.boxShadow],
          [p.floating, metrics.radius.control, p.containerEdge, p.line, !p.dark], why); // S-928: increased contrast has its line in light too
        assert.ok(tree.every((n) => !/Glass/.test(n.type)), why);
        // What arrives is told to a screen reader by the view that moves, over the surface.
        assert.equal(tree[0].props.accessibilityLiveRegion, "polite", why);
        assert.equal(animated(tree).length > 0, which !== "none" && !still, why);
      }
});

test("T-C3.7: one file draws the top layer's ground, one names expo-glass-effect, and no screen draws the pair", () => {
  assert.deepEqual(ours.filter((f) => /\.floating\b|\bfloating[,} ]*=\s*(useTheme|t)\b/.test(code(f))).sort(), [
    "components/ui/FloatingSurface.tsx",
    // The paper of the kit's drawings, no ground.
    "components/ui/spots.tsx",
  ].concat(ours.includes("constants/theme.ts") ? ["constants/theme.ts"] : []));
  assert.deepEqual(ours.filter((f) => /expo-glass-effect/.test(code(f))), ["components/native/Glass.ios.tsx"]);
  assert.deepEqual(ours.filter((f) => /["'][^"']*\/Glass["']|<Glass(Twin)?\b/.test(code(f)) && !f.startsWith("components/native/")), []);
  assert.equal(NATIVE_GLASS, false);
  assert.equal(NATIVE.glass.on, false);
  assert.match(code("components/ui/Toast.tsx"), /<FloatingSurface style=/);
  assert.doesNotMatch(code("components/ui/Toast.tsx"), /backgroundColor|boxShadow|borderRadius/);
});

test("T-C3.7: glass is off while iOS's Increase Contrast is on, live, and until that is known", async () => {
  for (const [asked, want] of [[false, true], [true, false], [null, false]] as const) {
    const bin = nativeBinary({
      present: ["ExpoGlassEffect"], given: {
        "services/data": { usePreference: () => "standard", useStoreSelect: () => false, preferencesStore: {} },
        "components/ui/useReducedMotion": { useReducedMotion: () => false },
        "content/native": { ...native, NATIVE: { ...NATIVE, glass: { ...NATIVE.glass, on: true } } },
      },
    });
    const { AccessibilityInfo } = bin.importPackage("react-native") as any;
    const heard: Record<string, (on: boolean) => void> = {};
    AccessibilityInfo.isDarkerSystemColorsEnabled = () => (asked === null ? Promise.reject(Error("unknown")) : Promise.resolve(asked));
    AccessibilityInfo.addEventListener = (name: string, f: (on: boolean) => void) => ((heard[name] = f), { remove() {} });
    const { useNativeOn } = bin.load("components/native/useNativeOn");
    const { PaletteContext } = bin.load("components/ui/theme");
    const Ask = () => bin.h("Answer", { glass: useNativeOn("glass") });
    const ask = async () => (await bin.render(bin.h(PaletteContext.Provider, { value: palettes.light }, bin.h(Ask)) as never)).find((n) => n.type === "Answer")!.props.glass;
    await ask();
    await new Promise((done) => setImmediate(done));
    assert.equal(await ask(), want, String(asked));
    heard.darkerSystemColorsChanged(!asked);
    assert.equal(await ask(), !!asked, `${asked}, then changed`);
    bin.close();
  }
});

test("S-889 (3): a message's words have 16 pt on both sides, alone or over an action, and an action's own padding is part of it", async () => {
  assert.deepEqual([TOAST_SIDE, TOAST_ACTION_SIDE], [16, 12]);
  for (const props of [{ message: "Copied." }, { message: "Case deleted.", onUndo() {} }, { message: "Copied.", onClose() {} }]) {
    const tree = await drawn("none", palettes.light, props);
    const surface = tree.find((n) => flat(n.props.style).backgroundColor)!;
    assert.equal(flat(surface.props.style).paddingHorizontal, TOAST_SIDE);
    const acts = tree.filter((n) => flat(n.props.style).marginRight !== undefined);
    assert.equal(acts.length, Object.keys(props).length - 1, "no empty row beside words that stand alone");
    for (const a of acts) assert.equal(flat(a.props.style).marginRight, -TOAST_ACTION_SIDE);
    for (const b of tree.filter((n) => n.props.accessibilityRole === "button")) assert.equal(flat(b.props.style).paddingHorizontal, TOAST_ACTION_SIDE);
  }
});

test("S-888 (23): on the OR tab a new message is there at once in the last one's place, its 6 s begin again, and VoiceOver hears it", async (t) => {
  const p = phone("legacy", false);
  const { Toast } = p.load("components/ui/Toast");
  const said: string[] = [];
  (p.importPackage("react-native") as any).AccessibilityInfo.announceForAccessibility = (x: string) => said.push(x);
  const show = (props: object) => p.show(p.h(Toast, { message: "1 case taken off.", onUndo() {}, ...props }));
  await show({ atOnce: true, turn: "a" });
  assert.deepEqual(p.moves, [], "no fade");
  await show({ atOnce: true, turn: "b" });
  await show({ atOnce: true, turn: "b" });
  assert.deepEqual([p.moves, said], [[], ["1 case taken off.", "1 case taken off."]], "the same words of a new message are said again, and once");
  p.close();
  const faded = phone("legacy", false);
  await faded.show(faded.h(faded.load("components/ui/Toast").Toast, { message: "Case deleted." }));
  assert.equal(faded.moves.length, 1, "elsewhere it fades in");
  faded.close();

  // Where it is drawn: one element for every case taken off, in the footer of the OR tab and on its home.
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  const real = (await import("../content/caseWorkspace")).newCase;
  await data.workspaceStore.update(() => ["p1", "p2"].map((id) => real(id, row(`G-${id}`, "2026-12-29"), "name", "synthetic", new Date("2026-12-29T12:00:00Z"))));
  const { module: marks } = screen("features/log/useNotMine.ts", data, { "services/haptics": { feel() {} }, "features/case/undoDelete": undoDelete }) as any;
  const toasts = (props: object, from: object = marks) =>
    screen("features/log/NotMine.tsx", data, {
      "expo-router": { useIsFocused: () => true }, "features/log/useNotMine": from, "features/useToastLife": { useToastStays: () => false },
      "react-native": { View: "View", useWindowDimensions: () => ({ width: 375, height: 667, fontScale: 1 }) },
    }).draw("NotMineUndo", props).filter((n) => n.type === "Toast");
  const seen: Record<string, unknown[]> = { or: [], home: [], today: [] };
  const look = () => {
    for (const [where, props] of [["or", { or: true }], ["home", { pinned: true, atOnce: true }], ["today", { pinned: true }]] as const) {
      const [n, ...more] = toasts(props);
      assert.equal(more.length, 0);
      seen[where].push([n.key, n.props.atOnce, n.props.turn]);
    }
  };
  await marks.takeOut("p1");
  look();
  t.mock.timers.tick(5_000);
  await marks.takeOut("p2");
  look();
  assert.deepEqual(seen.or, [["one", true, "p1"], ["one", true, "p2"]]);
  assert.deepEqual(seen.home, seen.or);
  assert.deepEqual(seen.today, [["p1", false, "p1"], ["p2", false, "p2"]], "Today's fades, as every message does");
  t.mock.timers.tick(5_000);
  assert.equal(toasts({ or: true }).length, 1, "the 6 s began again");
  t.mock.timers.tick(1_001);
  assert.equal(toasts({ or: true }).length, 0);
  // A mark the phone refused, with an Undo beside it and without one.
  for (const ids of [[], ["p1"]])
    for (const [props, now] of [[{ or: true }, true], [{ pinned: true, atOnce: true }, true], [{ pinned: true }, false]] as const) {
      const all = toasts(props, { useNotMine: () => ({ ids, failed: "Not kept.", at: 1, refusedAt: 1 }), closeNotMine() {}, bringBack() {} });
      assert.ok(all.some((n) => n.props.message === "Not kept."));
      assert.deepEqual([...new Set(all.map((n) => n.props.atOnce))], [now], `${JSON.stringify(props)}, ${ids.length} to undo`);
    }
});

/** The marks and NotMineUndo with the kit's real message and press, under React itself, whose keys say what is a new control. */
async function undoing(t: Parameters<typeof underReact>[0], props: object, ids: string[]) {
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  const make = (await import("../content/caseWorkspace")).newCase;
  await data.workspaceStore.update(() => ids.map((id) => make(id, row(`G-${id}`, "2026-12-29"), "name", "synthetic", new Date("2026-12-29T12:00:00Z"))));
  const { module: marks } = screen("features/log/useNotMine.ts", data, { react: React, "services/haptics": { feel() {} }, "features/case/undoDelete": undoDelete }) as any;
  const p = await underReact(t, "features/log/NotMine.tsx", data, ({ NotMineUndo }) => function Footer() { return React.createElement(NotMineUndo, props); }, {
    "features/log/useNotMine": marks, "features/useToastLife": { useToastStays: () => false }, "components/ui/useReducedMotion": { useReducedMotion: () => false },
    ...Object.fromEntries(["", "/Toast", "/Motion", "/StaticScope", "/PressableScale", "/Pressable"].map((f) => [`components/ui${f}`, DRAWN])),
  });
  for (const id of ids) await p.step("tap", () => marks.takeOut(id), 30);
  const away = () => data.workspaceStore.snapshot().data.filter((c) => c.notMine).map((c) => c.id).join();
  const undo = () => p.parts().find((n) => n.type === "Pressable" && /^Undo: /.test(n.props.accessibilityLabel))?.props;
  const touch = { nativeEvent: { changedTouches: [] } };
  return {
    away,
    /** A finger on Undo, at this place: down, as the root view and then the button hear it, and up. */
    tap: async (x: number, y: number) => {
      const at = undo()!;
      spot.down(x, y);
      await p.step("tap", () => (at.onPressIn(touch), at.onPress(touch)), 40);
    },
    close: () => p.close(),
  };
}

test("S-888 (23): on the OR tab the second tap of a bounce on Undo brings back no second case; a tap that is another one does", async (t) => {
  for (const props of [{ or: true }, { pinned: true, atOnce: true }, { pinned: true }]) {
    const f = await undoing(t, props, ["p6", "p7"]);
    const why = JSON.stringify(props);
    assert.equal(f.away(), "p6,p7", why);
    spot.down(20, 100); // The scene before ended with a tap on Undo, whose bounce is refused here too.
    await f.tap(200, 600);
    assert.equal(f.away(), "p6", why);
    await f.tap(203, 598);
    assert.equal(f.away(), "p6", `${why}: the message is in the same place, and its Undo is a new one`);
    spot.down(20, 100);
    await f.tap(200, 600);
    assert.equal(f.away(), "", `${why}: chosen again`);
    await f.close();
  }
});

test("S-888 (23): the case page's own message takes the place of what Not my case said there at once", () => {
  const src = code("features/case/usePageState.ts");
  assert.match(src, /atOnce: or && !!\(marks\.failed \|\| marks\.ids\.length\),/);
  assert.match(code("features/case/CasePage.tsx"), /<Toast \{\.\.\.shown\} \/>/);
});

/** useHeldReasons under React, with the boxes' focus as a phone gives it. */
async function form(t: Parameters<typeof underReact>[0]) {
  const { data } = appStores(t, new Disk());
  let set!: (x: { now: Record<string, string>; turn: number }) => void;
  let got!: { reasons: Record<string, { text: string; gone: boolean }>; box: (row: string) => { onFocus: () => void; onBlur: () => void } };
  const p = await underReact(t, "features/log/useHeldReasons.ts", data, (m) => function Form() {
    const [at, to] = React.useState({ now: {} as Record<string, string>, turn: 0 });
    set = to;
    got = m.useHeldReasons(at.now, ["a", "b", "c"], at.turn);
    return null;
  });
  return {
    say: (now: Record<string, string>, turn: number) => p.step("tap", () => set({ now, turn })),
    focus: (row: string) => p.step("tap", () => got.box(row).onFocus()),
    blur: async (row: string) => {
      await p.step("tap", () => got.box(row).onBlur());
      await new Promise((done) => setTimeout(done, 20));
    },
    from: (a: string, b: string) => p.step("tap", () => (got.box(a).onBlur(), got.box(b).onFocus())),
    rows: () => Object.entries(got.reasons).map(([k, r]) => `${k}${r.gone ? " (room)" : `: ${r.text}`}`),
    close: () => p.close(),
  };
}

test("S-888 (81): while a box is typed in, a reason that goes leaves its room and one that comes above it waits; with the box left, or at a Save, all is as it is", async (t) => {
  const f = await form(t);
  await f.say({ a: "1", b: "2", c: "3" }, 1);
  assert.deepEqual(f.rows(), ["a: 1", "b: 2", "c: 3"]);
  await f.focus("b");
  await f.say({ c: "3" }, 1);
  assert.deepEqual(f.rows(), ["a (room)", "b (room)", "c: 3"], "nothing above or under it moves");
  await f.say({ a: "new", c: "3" }, 1);
  assert.deepEqual(f.rows(), ["a: new", "b (room)", "c: 3"], "wrong again: in the room it kept");
  await f.say({}, 1);
  await f.from("b", "c");
  await new Promise((done) => setTimeout(done, 20));
  assert.deepEqual(f.rows(), ["a (room)", "b (room)", "c (room)"], "on to the next box");
  await f.blur("c");
  assert.deepEqual(f.rows(), [], "no box is typed in");
  await f.focus("c");
  await f.say({ a: "1", c: "3" }, 1);
  assert.deepEqual(f.rows(), ["c: 3"], "one that comes to a row above waits, one at the box itself does not");
  await f.say({ a: "1", c: "3" }, 2);
  assert.deepEqual(f.rows(), ["a: 1", "c: 3"], "a Save says every one");
  await f.close();
});

test("S-888 (74): a box that is wrong has the error's edge and says its reason; put right, it is a box as any other", async () => {
  const bin = nativeBinary({
    present: [], given: {
      "services/data": { usePreference: () => "standard", useStoreSelect: () => false, preferencesStore: {} },
      "features/KeyboardDone": { KeyboardDone: "KeyboardDone" }, "features/useFieldInView": { showTogether() {} },
    },
  });
  const { Field } = bin.load("components/ui/Field");
  const { PaletteContext } = bin.load("components/ui/theme");
  for (const [name, p] of SIX)
    for (const inline of [undefined, { title: "Spinal", note: "(minimum 40)", width: 72 }]) {
      const input = async (wrong?: string) => (await bin.render(bin.h(PaletteContext.Provider, { value: p }, bin.h(Field, { label: "Spinal", value: "3.5", onChange() {}, inline, wrong })) as never)).find((n) => n.type === "TextInput")!.props;
      const bad = await input("Enter a whole number.");
      assert.deepEqual([flat(bad.style).borderColor, bad.accessibilityHint], [p.tones.rose.ink, "Enter a whole number."], name);
      const good = await input();
      assert.deepEqual([flat(good.style).borderColor, good.accessibilityHint], [p.controlLine, undefined], name);
    }
  bin.close();
});

test("S-888 (53): at the largest text the Library's star message is one short line no higher than 84 pt, said whole", async () => {
  const at = (fontScale: number) => {
    const bin = nativeBinary({
      present: [], fontScale, given: {
        "services/data": { usePreference: () => "standard", useStoreSelect: () => false, preferencesStore: {} },
        "components/ui": { MessageFooter: "MessageFooter", Toast: "Toast", usePageWidth: () => 375 },
        "features/AppLock": { useLock: () => ({ locked: false, hidden: false }), lockedNow: () => false },
        "features/useToastLife": { useToastLife: () => false },
      },
    });
    const { StarSaid, sayStar } = bin.load("features/library/StarSaid");
    return { say: async (saved: boolean) => (sayStar(saved), await bin.render(bin.h(StarSaid) as never), (await bin.render(bin.h(StarSaid) as never)).find((n) => n.type === "Toast")!.props), close: bin.close };
  };
  const large = at(3.571);
  for (const [saved, line, whole] of [[true, "Saved", "Saved to Favorites"], [false, "Removed", "Removed from Favorites"]] as const) {
    const { message, spoken, maxScale } = await large.say(saved);
    assert.deepEqual([message, spoken], [line, whole]);
    // The message's own 8 and the words' 16, and one line.
    assert.ok(maxScale >= 1.8 && 24 + textRoles.body.lineHeight * maxScale <= 84, `${line} ${maxScale}`);
  }
  large.close();
  const plain = at(1);
  const { message, maxScale } = await plain.say(true);
  assert.deepEqual([message, maxScale], ["Saved to Favorites", undefined]);
  plain.close();
});

test("the native tab bar is told its own scheme with its inks, so the keyboard on OR is dark in OR-dim (S-882 is not cured by it)", () => {
  const src = code("components/shell/NativeShellTabs.ios.tsx");
  assert.match(src, /const DARK_BAR = \{ colorScheme: "dark" \} as const;\s*const LIGHT_BAR = \{ colorScheme: "light" \} as const;/);
  assert.match(src, /<NativeTabs\s[^>]*?labelStyle=\{\{ default: \{ color: t\.muted \}, selected: \{ color: t\.accent \} \}\}[^>]*?unstable_nativeProps=\{t\.dark \? DARK_BAR : LIGHT_BAR\}/);
  // The installed library hands that prop to the bar's controller.
  assert.match(fileText("node_modules/react-native-screens/ios/tabs/host/RNSTabsHostComponentView.mm"), /_controller\.overrideUserInterfaceStyle = _colorScheme;/);
  assert.match(fileText("node_modules/expo-router/build/native-tabs/NativeTabsView.ios.js"), /const \{ ios: rawIosProps, android: _ignoredRawAndroidProps, \.\.\.rawHostRestProps \} = unstable_nativeProps/);
});

