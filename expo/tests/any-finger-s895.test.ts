/**
 * S-895: Crisis opens under one finger while another rests on the screen. React Native gives the screen to one finger at a time, so
 * the press of a second one came late or never; components/ui/Pressable.tsx hears the touches themselves under `AnyFinger`.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { SAME_SPOT, spot } from "../utils/tapGuard";
import { fileText } from "./helpers/source";
import { nativeBinary } from "./helpers/nativeBinary";

const at = (pageX = 320, pageY = 40) => ({ nativeEvent: { pageX, pageY, changedTouches: [{ pageX, pageY }] } });
type Way = { os?: "ios" | "web"; any?: boolean; prop?: boolean; leaving?: boolean; disabled?: boolean; refused?: boolean };
async function crisis(t: TestContext, { os = "ios", any = true, prop, leaving = false, disabled = false, refused = false }: Way = {}) {
  const bin = nativeBinary({ present: [], os, given: { "utils/tapGuard": { ...(await import("../utils/tapGuard")), spot } } });
  t.after(() => bin.close());
  t.mock.method(spot, "refused", () => refused);
  let now = 10_000;
  t.mock.method(performance, "now", () => now);
  const { Pressable, AnyFinger, Leaving } = bin.load("components/ui/Pressable");
  let opened = 0;
  const control = bin.h(Pressable, { onPress: () => opened++, disabled, anyFinger: prop });
  const tree = await bin.render(bin.h(Leaving.Provider, { value: leaving }, bin.h(AnyFinger.Provider, { value: any }, control)));
  const p = tree.find((n: any) => n.type === "Pressable")!.props as Record<string, any>;
  return { p, opened: () => opened, later: (ms: number) => void (now += ms) };
}

test("S-895: a finger that comes down on Crisis and is lifted there opens it, though another finger holds the screen", async (t) => {
  // The other finger has the screen: React Native tells this control of the touches and of no press.
  const row = await crisis(t, { any: false, prop: true });
  row.p.onTouchStart(at());
  row.p.onTouchEnd(at());
  assert.equal(row.opened(), 1, "a row that says so itself");
  assert.ok(!("anyFinger" in row.p), "not handed on to the view");
  const { p, opened, later } = await crisis(t);
  p.onTouchStart(at());
  assert.equal(opened(), 0, "not as it comes down");
  p.onTouchMove(at(330, 60));
  p.onTouchEnd(at(330, 60));
  assert.equal(opened(), 1);
  // And the press that React Native makes late, once the resting finger is lifted, opens nothing more, however long that finger
  // rested: at 550 ms and later a second list came over the first on both simulators (r18).
  for (const ms of [480, 70, 2000, 60_000]) {
    later(ms);
    p.onPress(at());
    assert.equal(opened(), 1, `${ms} ms more`);
  }
  p.onTouchStart(at());
  p.onTouchEnd(at());
  assert.equal(opened(), 2, "Crisis is itself again");
});

test("S-895: one finger alone opens it once, whichever way comes first; VoiceOver's press has no touch and counts", async (t) => {
  for (const order of [["onPress", "onTouchEnd"], ["onTouchEnd", "onPress"]]) {
    const { p, opened } = await crisis(t);
    p.onTouchStart(at());
    p.onPressIn(at());
    for (const way of order) p[way](at());
    assert.equal(opened(), 1, order.join());
  }
  const { p, opened } = await crisis(t);
  p.onPress({ nativeEvent: {} });
  assert.equal(opened(), 1);
});

test("S-895: no touch opens it that slid off, was taken by a scroll, came down elsewhere, or was refused", async (t) => {
  const ways: Record<string, [Way, (p: Record<string, any>) => void]> = {
    "slid off": [{}, (p) => (p.onTouchStart(at()), p.onTouchMove(at(320, 40 + SAME_SPOT + 1)), p.onTouchEnd(at()))],
    "lifted far off with no move told": [{}, (p) => (p.onTouchStart(at()), p.onTouchEnd(at(200, 300)))],
    "taken by a scroll": [{}, (p) => (p.onTouchStart(at()), p.onTouchCancel(at()), p.onTouchEnd(at()))],
    "came down elsewhere": [{}, (p) => p.onTouchEnd(at())],
    "the second tap of a double one": [{ refused: true }, (p) => (p.onTouchStart(at()), p.onTouchEnd(at()))],
    "on its way out": [{ leaving: true }, (p) => (p.onTouchStart?.(at()), p.onTouchEnd?.(at()))],
    disabled: [{ disabled: true }, (p) => (p.onTouchStart?.(at()), p.onTouchEnd?.(at()))],
  };
  for (const [what, [way, fingers]] of Object.entries(ways)) {
    const { p, opened } = await crisis(t, way);
    fingers(p);
    assert.equal(opened(), 0, what);
  }
});

test("S-895: a row under the resting finger does nothing as that finger is lifted once Crisis was opened; the next press on it counts", async (t) => {
  for (const os of ["ios", "web"] as const) {
    const bin = nativeBinary({ present: [], os, given: { "utils/tapGuard": { ...(await import("../utils/tapGuard")), spot } } });
    t.after(() => bin.close());
    const { Pressable } = bin.load("components/ui/Pressable");
    const did: string[] = [];
    const draw = async (props: object) => (await bin.render(bin.h(Pressable, props))).find((n: any) => n.type === "Pressable")!.props as Record<string, any>;
    const row = await draw({ onPress: () => did.push("Repeat last"), onLongPress: () => did.push("menu") });
    const crisis = await draw({ onPress: () => did.push("Crisis"), anyFinger: true });
    row.onPressIn(at(100, 400));
    if (os === "web") crisis.onPress(at());
    else {
      crisis.onTouchStart(at());
      crisis.onTouchEnd(at());
    }
    row.onLongPress(at(100, 400));
    row.onPress(at(100, 400));
    assert.deepEqual(did, os === "web" ? ["Crisis", "menu", "Repeat last"] : ["Crisis"], os);
    row.onPress({ nativeEvent: {} });
    row.onPressIn(at(100, 400));
    row.onPress(at(100, 400));
    assert.deepEqual(did.slice(os === "web" ? 3 : 1), ["Repeat last", "Repeat last"], "VoiceOver's press, and a new touch");
  }
});

test("S-895: every other control, and the web, hears its press as before", async (t) => {
  for (const way of [{ any: false }, { os: "web" }] as Way[]) {
    const { p, opened } = await crisis(t, way);
    assert.equal(p.onTouchEnd, undefined);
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
