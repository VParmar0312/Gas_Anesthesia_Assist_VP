/**
 * C3.1 (T-C3.1, S-824, spike S12): the launch readout of a tester build: what is measured, what is kept, what is said on
 * About Gas, and that no other build measures or shows anything.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { isGasKey } from "../content/account";
import { LockSession } from "../services/lockSession";
import { launchesIn, launchKinds, launchLine, LAUNCHES_KEPT, median, megabytes, sinceStart, withLaunch, type Launch } from "../utils/launchTimes";
import { nativeBinary } from "./helpers/nativeBinary";
import { fileText } from "./helpers/source";

const launch = (more: Partial<Launch> = {}): Launch => ({ at: "2026-12-26T08:00:00.000Z", bundle: "built-in", engine: "legacy", locked: false, layoutMs: 700, frameMs: 720, memoryMB: 96.5, ...more });

test("a time counts only from a real start, and not when iOS had started the process long before", () => {
  assert.equal(sinceStart(1_000, 1_730.4), 730);
  for (const start of [-1, 0, null, undefined, NaN]) assert.equal(sinceStart(start, 5_000), null, String(start));
  assert.equal(sinceStart(2_000, 1_000), null, "the clock went back");
  assert.equal(sinceStart(1_000, 21_001), null, "prewarmed");
  assert.equal(megabytes(-1), null);
  assert.equal(megabytes(101_187_584), 96.5);
});

test("the last 10 launches of each kind are kept, and medians never mix two bundles, engines or lock states", () => {
  let all: Launch[] = [];
  for (let i = 0; i < 14; i++) all = withLaunch(all, launch({ frameMs: 700 + i }));
  all = withLaunch(all, launch({ locked: true, frameMs: 500 }));
  all = withLaunch(all, launch({ engine: "reanimated", frameMs: null }));
  all = withLaunch(all, launch({ bundle: "0a1b2c3d-0000", frameMs: 900 }));
  assert.equal(all.filter((l) => !l.locked && l.engine === "legacy" && l.bundle === "built-in").length, LAUNCHES_KEPT);
  const lines = launchKinds(all).map(launchLine);
  assert.deepEqual(lines, [
    "update 0a1b2c3d, legacy motion, unlocked · 1 launch · first frame 900 ms · layout 700 ms · memory 96.5 MB",
    "built-in bundle, reanimated motion, unlocked · 1 launch · first frame not measured · layout 700 ms · memory 96.5 MB",
    "built-in bundle, legacy motion, locked · 1 launch · first frame 500 ms · layout 700 ms · memory 96.5 MB",
    "built-in bundle, legacy motion, unlocked · 10 launches · first frame 709 ms · layout 700 ms · memory 96.5 MB",
  ]);
  assert.equal(median([3, null, 1, 2]), 2);
  assert.equal(median([null]), null);
  assert.deepEqual(launchesIn("not json"), []);
  assert.deepEqual(launchesIn(JSON.stringify([launch(), { at: 1 }, null, launch({ frameMs: "x" as never })])), [launch()]);
});

function phone(t: TestContext, { profile = "testflight", present = ["GasSystem", "ExpoUpdates"], os = "ios" as "ios" | "web", updates = {} as object } = {}) {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"], now: 10_000 });
  const kept = new Map<string, string>();
  const frames: (() => void)[] = [];
  (globalThis as { requestAnimationFrame?: unknown }).requestAnimationFrame = (f: () => void) => frames.push(f);
  t.after(() => void delete (globalThis as { requestAnimationFrame?: unknown }).requestAnimationFrame);
  const modules: Record<string, unknown> = {
    GasSystem: { processStartMs: () => 9_300, memoryFootprintBytes: () => 104_857_600 },
    ExpoUpdates: { isEnabled: true, isEmbeddedLaunch: false, updateId: "ABCDEF12-3456", runtimeVersion: "2.0.0-n2", ...updates },
  };
  const session = new LockSession(true);
  const bin = nativeBinary({
    present: [], os,
    given: {
      expo: { requireOptionalNativeModule: (name: string) => (present.includes(name) ? modules[name] : null) },
      "expo-constants": { __esModule: true, default: { expoConfig: { runtimeVersion: "2.0.0-n1", extra: { buildProfile: profile } } } },
      "services/data": {
        // S-823: nothing In room, nothing filed, no event.
        ...Object.fromEntries([["workspaceStore", []], ["filingStore", {}], ["crisisStore", []]].map(([name, data]) => [name, { snapshot: () => ({ data, loaded: true, error: null }) }])),
        gasStorage: { getItem: async (k: string) => kept.get(k) ?? null, setItem: async (k: string, v: string) => void kept.set(k, v) },
      },
      "components/ui": { Txt: "Txt" },
      "features/AppLock": { useLock: () => session.snapshot() },
      "components/ui/StaticScope": { useMotionEngine: () => ({ name: "legacy" }) },
    },
  });
  const readout = bin.load("services/launchReadout");
  const settle = () => new Promise((done) => setImmediate(done));
  // The page as Today draws it, over the app's own lock, which has no answer yet when Today is first laid out.
  const { useLaunchMark } = bin.load("features/useLaunchMark") as { useLaunchMark: () => void };
  const Today = () => (useLaunchMark(), null);
  const open = async (path = "/today", lock: "off" | "on" | "on, then unlocked" | "no answer" = "off") => {
    await bin.render(bin.h(Today));
    if (lock !== "no answer") session.start({ enabled: lock !== "off", timeoutMinutes: 5 }, true);
    await bin.render(bin.h(Today));
    if (lock === "on, then unlocked") await session.authenticate("unlock", async () => true);
    await bin.render(bin.h(Today));
    readout.openedOn("/");
    readout.openedOn(path);
    t.mock.timers.setTime(10_016);
    frames.splice(0).forEach((f) => f());
    t.mock.timers.tick(5_000);
    for (let i = 0; i < 5; i++) await settle();
    return launchesIn(kept.get(readout.LAUNCHES_KEY) ?? null);
  };
  return { bin, kept, readout, session, open };
}

test("a tester's launch on Today is measured once: layout, the frame after it, memory at 5 s, the update, the engine and the lock", async (t) => {
  const p = phone(t);
  const want: Launch = { at: new Date(10_000).toISOString(), bundle: "abcdef12-3456", engine: "legacy", locked: true, layoutMs: 700, frameMs: 716, memoryMB: 100 };
  assert.deepEqual(await p.open("/today", "on"), [want]);
  assert.equal((await p.open("/today")).length, 1, "a second layout is not a launch");
  assert.ok(isGasKey(p.readout.LAUNCHES_KEY), "an erase takes it with the rest");
});

test("the lock is read once it has an answer: off is never kept as locked, an unlock is no unlocked launch, and no answer is no launch", async (t) => {
  for (const [lock, want] of [["off", [false]], ["on", [true]], ["on, then unlocked", [true]], ["no answer", []]] as const) {
    const p = phone(t);
    // What Today is laid out over: a lock that says "locked" because it does not know yet.
    assert.deepEqual([p.session.snapshot().ready, p.session.snapshot().locked], [false, true]);
    assert.deepEqual((await p.open("/today", lock)).map((l) => l.locked), want, `lock ${lock}`);
    t.mock.timers.reset();
  }
});

for (const [why, options, path] of [
  ["another page first", {}, "/or/crisis"],
  ["a store build", { profile: "production" }, "/today"],
  ["the web", { os: "web" }, "/today"],
  ["a binary without GasSystem", { present: ["ExpoUpdates"] }, "/today"],
] as [string, Parameters<typeof phone>[1], string][])
  test(`nothing is measured or kept: ${why}`, async (t) => {
    const p = phone(t, options);
    assert.deepEqual(await p.open(path), []);
    assert.equal(p.kept.size, 0);
  });

test("S-824: About Gas on a tester build names the running bundle, its runtime and the engine; other builds show nothing", async (t) => {
  const line = async (options: Parameters<typeof phone>[1]) => {
    const p = phone(t, options);
    const tree = await p.bin.render(p.bin.h(p.bin.load("features/LaunchReadout").LaunchReadout));
    t.mock.timers.reset();
    return tree.filter((n) => n.type === "#text").map((n) => n.props.value);
  };
  assert.equal((await line({}))[0], "Running the update abcdef12 · runtime 2.0.0-n2 · motion legacy");
  assert.equal((await line({ updates: { isEmbeddedLaunch: true } }))[0], "Running the built-in bundle · runtime 2.0.0-n2 · motion legacy");
  assert.equal((await line({ updates: { isEnabled: false } }))[0], "Running the built-in bundle · runtime 2.0.0-n2 · motion legacy");
  assert.equal((await line({ present: [] }))[0], "Running the built-in bundle · runtime 2.0.0-n1 · motion legacy");
  assert.deepEqual(await line({ profile: "production" }), []);
  // S-823: and whether an update waits, on a build that takes updates.
  const holds = { checkAutomatically: "NEVER", channel: "testflight", setUpdateRequestHeadersOverride() {} };
  assert.equal((await line({ updates: holds }))[1], "No update is waiting.");
  assert.doesNotMatch((await line({})).join(), /update is waiting/);
  assert.deepEqual(await line({ profile: "production", updates: holds }), []);
  // It stands under the build line and the ACGME host line, inside the closed About Gas fold.
  assert.match(fileText("app/(tabs)/today/about.tsx"), /<Txt>\{hostLabel\(acgmeHostMode\(\)\)\}<\/Txt>\s*<LaunchReadout \/>/);
});
