/**
 * S-823 (D-150): an update over the air is taken only when no case is In room, nothing is being filed and no crisis event is
 * running, also when it was downloaded before the case began. services/updateHold.ts and holdUpdates run as the app runs
 * them, over a phone with the update module's own rules (helpers/updatesPhone.ts).
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { isBeingFiled } from "../content/acgme/filingStatus";
import { filingScreen } from "../content/acgme/filingRun";
import { isGasKey } from "../content/account";
import { BUILT_IN, busyNow, PREVIOUS, updateLine, type Moment } from "../content/updateMoment";
import { localDate } from "../content/serviceDay";
import { CRISIS_EVENT_LIMIT_MS } from "../utils/crisisSteps";
import { updatesPhone } from "./helpers/updatesPhone";
import { fileText } from "./helpers/source";

const ONE = { id: "11111111-aaaa", commit: 1 };
const TWO = { id: "22222222-bbbb", commit: 2 };
const THREE = { id: "33333333-cccc", commit: 3 };
/** The own bundle of a build made after TWO and THREE, and an update after it. */
const BUILD = { id: "new-build", commit: 5 };
const NEWEST = { id: "66666666-eeee", commit: 6 };
/** The build's bundle, when nothing under the name in force would start. */
const NOTHING_ELSE = "built-in, nothing else would start";
/** The channel's header as a build has it, and as an update has it: each its own, for ever (services/updateHold.ts). */
const GIVEN = "expo-channel-name";
const NAMES: Record<string, string> = { [ONE.id]: "ExPo-ChAnNeL-nAmE", [TWO.id]: "EXPo-CHAnNEL-nAME", [THREE.id]: "ExpO-ChaNNel-NAme" };
const HOUR = 3_600_000;
const ago = (ms: number) => new Date(Date.now() - ms).toISOString();
const caseAt = (ms: number, more = {}) => ({ id: "c1", roomAt: ago(ms), draft: { date: "2026-12-31" }, history: [], checklist: [], ...more }) as never;
const submitted = (ms: number) => ({ "G-22222": { status: "submitted", submittedAt: ago(ms), mapVersion: 1, fingerprint: "x" } });

test("the cause: a module that checks by itself takes an update at the next cold start, in the middle of a case", async () => {
  const p = updatesPhone({ auto: "ALWAYS" });
  p.server.latest = ONE;
  assert.equal(await p.open(), "built-in");
  p.gas.stores.pages.put([caseAt(0)]);
  await p.leaveAndEnd();
  assert.equal(await p.open(), ONE.id, "the fault");
});

test("with nothing under way an update is fetched, kept back while Gas is in front, and taken once Gas was left", async () => {
  const p = updatesPhone();
  p.server.latest = ONE;
  assert.equal(await p.open(), "built-in");
  assert.deepEqual(p.gas.state(), { on: true, waiting: ONE.id, busy: null, passed: false });
  // A crash in front is no moment to change the bundle: the resident may have just begun something.
  assert.equal(await p.open(), "built-in");
  assert.equal(p.gas.state().waiting, ONE.id, "it is still known");
  assert.equal(p.log.filter((l) => l.startsWith("fetch")).length, 1, "and not fetched again");
  await p.leaveAndEnd();
  assert.equal(await p.open(), ONE.id);
  assert.deepEqual(p.gas.state(), { on: true, waiting: null, busy: null, passed: false });
});

const UNDER_WAY: [string, (p: ReturnType<typeof updatesPhone>, t: TestContext) => void][] = [
  ["room", (p) => p.gas.stores.pages.put([caseAt(0)])],
  ["crisis", (p) => p.gas.stores.crisis.put([{ protocol: "mh", startedAt: Date.now(), checked: [] }])],
  ["filing", (p) => p.gas.stores.filing.put(submitted(0))],
];
for (const [busy, begin] of UNDER_WAY)
  test(`an update fetched before it began is not taken while it lasts (${busy}), however often iOS ends Gas`, async (t) => {
    const p = updatesPhone();
    p.server.latest = ONE;
    await p.open();
    begin(p, t);
    for (let i = 0; i < 3; i++) {
      await p.leaveAndEnd();
      assert.equal(await p.open(), "built-in", `start ${i + 2}`);
      assert.deepEqual(p.gas.state(), { on: true, waiting: ONE.id, busy, passed: false });
    }
    // Opened by iOS out of sight, before any store is read.
    p.gas.kill();
    assert.equal(await p.open(false), "built-in");
    p.gas.kill();
    assert.equal(await p.open(), "built-in");
    for (const s of ["pages", "crisis"] as const) p.gas.stores[s].put([]);
    p.gas.stores.filing.put({});
    await p.leaveAndEnd();
    assert.equal(await p.open(), ONE.id, "and is taken after");
  });

test("it begins while Gas is out of sight: the update that was let go is held again at once", async () => {
  const p = updatesPhone();
  p.server.latest = ONE;
  await p.open();
  p.gas.app("background");
  assert.equal(p.side(), NAMES[ONE.id]);
  p.gas.stores.pages.put([caseAt(0)]);
  assert.equal(p.side(), GIVEN);
});

test("an open File to ACGME screen and an open crisis page hold it too, and records that cannot be read", async () => {
  const p = updatesPhone();
  p.server.latest = ONE;
  await p.open();
  const close = filingScreen();
  p.gas.app("inactive");
  assert.equal(p.side(), GIVEN, "a filled form is open");
  close();
  p.gas.app("background");
  assert.equal(p.side(), NAMES[ONE.id]);
  p.gas.app("active");
  assert.equal(p.side(), GIVEN, "back in front");
  p.gas.gas.updatePath("/or/crisis/mh");
  p.gas.app("background");
  assert.equal(p.side(), GIVEN, "a crisis page");
  p.gas.gas.updatePath("/today");
  p.kept.pages.error = "damaged";
  p.gas.app("background");
  assert.equal(p.side(), GIVEN, "Gas does not know");
  assert.equal(p.gas.state().busy, "damaged");
});

test("update after update: what is held is the one that runs, never the one before it or the built-in bundle", async () => {
  const p = updatesPhone();
  let running = "built-in";
  for (const next of [ONE, TWO, THREE]) {
    p.server.latest = next;
    assert.equal(await p.open(), running);
    p.gas.stores.pages.put([caseAt(0)]);
    await p.leaveAndEnd();
    assert.equal(await p.open(), running, `held before ${next.id}`);
    p.gas.stores.pages.put([]);
    await p.leaveAndEnd();
    running = next.id;
    assert.equal(await p.open(), running);
    p.gas.stores.pages.put([caseAt(0)]);
    await p.leaveAndEnd();
    assert.equal(await p.open(), running, `held on ${next.id}`);
    p.gas.stores.pages.put([]);
  }
});

test("Gas asks for nothing while a case is In room; a case that begins during the look stops the download", async () => {
  const p = updatesPhone();
  p.kept.pages.data = [caseAt(0)];
  p.server.latest = ONE;
  await p.open();
  assert.deepEqual([p.log, p.asked], [[], []]);
  p.gas.stores.pages.put([]);
  await p.step();
  p.gas.stores.pages.put([caseAt(0)]);
  await p.settle();
  assert.deepEqual(p.log.map((l) => l.split(" ")[0]), ["check", "params"]);
  assert.equal(p.side(), GIVEN);
});

/** Each way a download is cut off. */
const CUTS: [string, (p: ReturnType<typeof updatesPhone>) => Promise<void>][] = [
  ["the network", async (p) => { p.server.cut = true; await p.open(); p.server.cut = false; }],
  ["leaving Gas", async (p) => { p.server.files = 100; await p.open(); await p.leaveAndEnd(); p.server.files = 3; }],
  ["the end of the process", async (p) => { p.server.files = 100; await p.open(); p.gas.kill(); p.server.files = 3; }],
];
for (const [how, cut] of CUTS)
  for (const before of [[], [ONE]])
    for (const quiet of [false, true])
      test(`a download cut off by ${how} and ended by the version after it waits like any other (${before.length} taken before, ${quiet ? "nothing under way" : "a case In room"})`, async () => {
        const p = updatesPhone();
        await p.open();
        for (const next of before) {
          p.server.latest = next;
          p.gas.kill();
          await p.open();
          await p.leaveAndEnd();
          assert.equal(await p.open(), next.id);
        }
        p.server.latest = TWO;
        p.gas.kill();
        await p.open();
        // THREE is begun while TWO waits, and cut off. TWO is taken.
        p.server.latest = THREE;
        p.gas.kill();
        await cut(p);
        assert.equal(p.rows.find((r) => r.id === THREE.id)?.pending, true, "written down, not whole");
        p.server.online = false;
        await p.open();
        await p.leaveAndEnd();
        p.server.online = true;
        // It ends THREE's download.
        assert.equal(await p.open(), TWO.id);
        assert.deepEqual(p.gas.state(), { on: true, waiting: THREE.id, busy: null, passed: false });
        if (!quiet) p.gas.stores.pages.put([caseAt(0)]);
        for (let i = 0; !quiet && i < 3; i++) {
          await p.leaveAndEnd();
          assert.equal(await p.open(), TWO.id, "the fault: another bundle in the middle of a case");
          assert.deepEqual(p.gas.state(), { on: true, waiting: THREE.id, busy: "room", passed: false });
        }
        p.gas.stores.pages.put([]);
        await p.leaveAndEnd();
        assert.equal(await p.open(), THREE.id, "and no older one first");
        assert.deepEqual(p.gas.state(), { on: true, waiting: null, busy: null, passed: false });
      });

test("a cut download does not lose the update that waits: it is still known, held and let go", async () => {
  for (const [, cut] of CUTS.filter(([how]) => how !== "leaving Gas")) {
    const p = updatesPhone();
    p.server.latest = ONE;
    await p.open();
    p.server.latest = TWO;
    p.gas.kill();
    await cut(p);
    p.server.online = false;
    assert.equal(await p.open(), "built-in");
    assert.equal(p.gas.state().waiting, ONE.id);
    await p.leaveAndEnd();
    assert.equal(await p.open(), ONE.id);
  }
});

/**
 * ONE runs, TWO is on the server, or waits on the phone with THREE after it on the server, whose download was cut off once
 * or not begun. The next start looks.
 */
async function onTheWay(second: boolean, begun: boolean) {
  const p = await onAnUpdate();
  p.server.latest = TWO;
  p.gas.kill();
  if (second) {
    await p.open();
    p.server.latest = THREE;
    p.gas.kill();
  }
  if (begun) await CUTS[2][1](p);
  assert.equal(p.rows.some((r) => r.pending), begun);
  return { p, next: second ? THREE.id : TWO.id, waited: second ? TWO.id : null };
}
const WAYS = [[false, false], [false, true], [true, false], [true, true]] as const;
const say = (second: boolean, begun: boolean) => `${second ? "a second update" : "an update"} on the way${begun ? ", cut off once" : ""}`;

/**
 * What the module does not give: an update is written down under the name in force, so its name is in force until the module
 * has taken the call from its queue. Ended in that turn, the next start finds nothing there.
 */
for (const [second, begun] of WAYS)
  test(`ended at any step of a look, Gas starts on what ran; only the turn that hands over the download costs one start of the build's bundle (${say(second, begun)})`, async () => {
    const older: number[] = [];
    for (let at = 0; at < 30; at++) {
      const { p, next } = await onTheWay(second, begun);
      void p.open();
      for (let i = 0; i < at; i++) await p.step();
      const side = p.side();
      // iOS ends it, or it crashes, in front.
      p.gas.kill();
      p.server.online = false;
      const got = await p.open();
      if (got === NOTHING_ELSE) {
        older.push(at);
        assert.equal(side, NAMES[next], "the name being handed over");
        assert.notEqual(p.gas.state().waiting, null, "the way back");
        await p.leaveAndEnd();
      } else assert.equal(got, ONE.id, `step ${at}`);
      p.server.online = true;
      // And from wherever it ended, on to the newest.
      for (let i = 0; i < 3; i++) {
        await p.open();
        await p.leaveAndEnd();
      }
      assert.equal(await p.open(), next, `step ${at}`);
    }
    assert.ok(older.length >= 1 && older.length <= 3, `steps ${older}`);
  });

for (const [second, begun] of WAYS)
  test(`a case that begins at any step of a look never lets an update in (${say(second, begun)})`, async () => {
    for (let at = 1; at < 30; at++) {
      const { p, next } = await onTheWay(second, begun);
      const opening = p.open();
      for (let i = 0; i < at; i++) await p.step();
      p.gas.stores.pages.put([caseAt(0)]);
      await opening;
      for (let i = 0; i < 2; i++) {
        await p.leaveAndEnd();
        assert.equal(await p.open(), ONE.id, `step ${at}`);
      }
      p.gas.stores.pages.put([]);
      for (let i = 0; i < 3; i++) {
        await p.leaveAndEnd();
        await p.open();
      }
      assert.equal(p.gas.running, next, `step ${at}`);
    }
  });

test("whatever comes in whatever order: with a case In room a start runs what ran, and with none Gas comes to the newest", async () => {
  // A fixed row of numbers (Park and Miller), so that a failure can be read again.
  let seed = 823;
  const roll = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
  const did = new Set<string>();
  for (let run = 0; run < 150; run++) {
    const p = updatesPhone();
    const story: string[] = [];
    let commit = 0;
    let inRoom = false;
    let build = { id: "built-in", commit: 0, runtime: "n3" };
    p.install(build);
    const made = () => ({ id: `u-${String(++commit).padStart(4, "0")}`, commit, runtime: build.runtime });
    let running = await p.open();
    const start = async () => {
      p.gas.kill();
      running = await p.open();
      story.push(`-> ${running}`);
    };
    const acts: [string, () => Promise<unknown>][] = [
      ["publish", async () => { p.server.latest = made(); }],
      ["publish", async () => { p.server.latest = made(); }],
      ["publish broken", async () => { p.server.latest = made(); p.server.broken.add(p.server.latest.id); }],
      ["withdraw", async () => { p.server.latest = null; }],
      ["cut", async () => { p.server.cut = !p.server.cut; }],
      ["network", async () => { p.server.online = !p.server.online; }],
      ["slow", async () => { p.server.files = p.server.files === 3 ? 100 : 3; }],
      ["leave and come back", async () => { p.gas.app("background"); await p.settle(roll(20)); p.gas.app("active"); await p.settle(); }],
      ["leave and end", async () => { p.gas.app("background"); await p.settle(); await start(); }],
      ["leave and end", async () => { p.gas.app("background"); await p.settle(); await start(); }],
      ["end in front", async () => { await start(); }],
      ["case", async () => {
        inRoom = !inRoom;
        p.gas.stores.pages.put(inRoom ? [caseAt(0)] : []);
        await p.settle();
      }],
      ["build", async () => {
        if (inRoom) return;
        build = { id: `b-${String(++commit).padStart(4, "0")}`, commit, runtime: roll(2) ? build.runtime : `n${commit}` };
        if (build.runtime !== p.gas.native.runtimeVersion) p.server.latest = null;
        p.gas.app("background");
        await p.settle();
        p.install(build);
        await start();
      }],
    ];
    for (let i = 0; i < 25; i++) {
      const [name, act] = acts[roll(acts.length)];
      story.push(name);
      did.add(name);
      const ran: string = running;
      const held: boolean = inRoom;
      await act();
      const same = (id: string) => (id === NOTHING_ELSE ? build.id : id);
      if (held && inRoom) assert.equal(same(running), same(ran), `run ${run}: ${story.join(", ")}`);
    }
    // The end: nothing under way, a good network, and one more update that is whole.
    inRoom = false;
    p.gas.stores.pages.put([]);
    Object.assign(p.server, { online: true, cut: false, files: 3, latest: made() });
    for (let i = 0; i < 5; i++) {
      p.gas.app("background");
      await p.settle();
      await start();
    }
    assert.equal(running, p.server.latest!.id, `run ${run}: ${story.join(", ")}`);
    assert.equal(p.gas.native.isEmergencyLaunch, false);
    assert.deepEqual(p.gas.state(), { on: true, waiting: null, busy: null, passed: false }, `run ${run}: ${story.join(", ")}`);
  }
  assert.equal(did.size, 11);
});

test("Gas looks once when it opens and then at most every 30 minutes, and again after a failed look", async (t) => {
  const p = updatesPhone();
  p.server.online = false;
  p.server.latest = ONE;
  await p.open();
  p.gas.app("background");
  p.gas.app("active");
  await p.settle();
  assert.equal(p.asked.length, 1);
  assert.equal(p.gas.state().waiting, null);
  p.server.online = true;
  const real = Date.now();
  t.mock.method(Date, "now", () => real + 31 * 60_000);
  p.gas.app("active");
  await p.settle();
  assert.equal(p.gas.state().waiting, ONE.id);
});

for (const [good, bad] of [[[], ONE], [[ONE], TWO], [[ONE, TWO], THREE]] as const)
  test(`an update that cannot start (${bad.commit}) costs one older start; the version before it is back once nothing is under way, and stays`, async () => {
    const p = updatesPhone();
    let before = await p.open();
    const take = async (next: typeof ONE) => {
      p.server.latest = next;
      p.gas.kill();
      await p.open();
      await p.leaveAndEnd();
      return p.open();
    };
    for (const next of good) before = await take(next);
    p.server.broken.add(bad.id);
    assert.equal(await take(bad), NOTHING_ELSE);
    // The build's own bundle runs, and before the first update that is the version before it.
    const waiting = good.length ? PREVIOUS : null;
    for (let i = 0; i < 2; i++) {
      assert.equal(p.gas.state().waiting, waiting);
      p.gas.stores.pages.put([caseAt(0)]);
      await p.leaveAndEnd();
      assert.equal(await p.open(), "built-in", "that too waits for the case");
    }
    assert.equal(p.gas.state().waiting, waiting);
    p.gas.stores.pages.put([]);
    for (let i = 0; i < 3; i++) {
      await p.leaveAndEnd();
      assert.equal(await p.open(), before);
      assert.equal(p.gas.state().waiting, null);
    }
    const fixed = { id: "99999999-ffff", commit: 9 };
    assert.equal(await take(fixed), fixed.id, "the fix is taken");
  });

test("a new build of Gas is not mistaken for a fall back to an older bundle", async () => {
  const p = updatesPhone();
  p.server.latest = ONE;
  await p.open();
  // Held by a case, so the build's own name is in force when the newer build comes.
  p.gas.stores.pages.put([caseAt(0)]);
  await p.leaveAndEnd();
  p.install(BUILD);
  assert.equal(await p.open(), BUILD.id);
  p.gas.stores.pages.put([]);
  await p.settle();
  assert.equal(p.gas.state().waiting, null);
  await p.leaveAndEnd();
  assert.equal(await p.open(), BUILD.id);
});

/** ONE runs under its own name and nothing newer waits: a build is installed over it. */
async function onAnUpdate() {
  const p = updatesPhone();
  p.server.latest = ONE;
  await p.open();
  await p.leaveAndEnd();
  assert.equal(await p.open(), ONE.id);
  assert.deepEqual([p.side(), p.gas.state().waiting], [NAMES[ONE.id], null]);
  return p;
}

test("a newer build with the same runtime, installed while an update's name is in force: its own bundle waits and is taken", async () => {
  const p = await onAnUpdate();
  p.install(BUILD);
  assert.equal(await p.open(), ONE.id, "what the module does: it refuses the build's own bundle");
  assert.deepEqual(p.gas.state(), { on: true, waiting: BUILT_IN, busy: null, passed: false });
  p.gas.stores.pages.put([caseAt(0)]);
  for (let i = 0; i < 2; i++) {
    await p.leaveAndEnd();
    assert.equal(await p.open(), ONE.id, "it too waits for the case");
    assert.deepEqual(p.gas.state(), { on: true, waiting: BUILT_IN, busy: "room", passed: false });
  }
  p.gas.stores.pages.put([]);
  for (let i = 0; i < 3; i++) {
    await p.leaveAndEnd();
    assert.equal(await p.open(), BUILD.id);
    assert.deepEqual(p.gas.state(), { on: true, waiting: null, busy: null, passed: false });
  }
  p.server.latest = NEWEST;
  p.gas.kill();
  await p.open();
  await p.leaveAndEnd();
  assert.equal(await p.open(), NEWEST.id, "and updates go on from there");
  assert.equal(p.gas.state().waiting, null);
});

test("a look that began before the build was read does not put its answer in the place of the build's own bundle", async () => {
  for (const latest of [ONE, TWO])
    for (let slow = 0; slow < 20; slow++) {
      const p = await onAnUpdate();
      p.server.latest = latest;
      p.install({ ...BUILD, slow });
      await p.open();
      assert.equal(p.gas.state().waiting, BUILT_IN, `update ${latest.commit}, step ${slow}`);
      await p.leaveAndEnd();
      assert.equal(await p.open(), BUILD.id);
      assert.equal(p.gas.state().waiting, null);
    }
});

test("records that an older bundle cannot read do not keep it running: the version before the broken update is back", async () => {
  const p = await onAnUpdate();
  p.server.latest = TWO;
  p.server.broken.add(TWO.id);
  p.gas.kill();
  await p.open();
  await p.leaveAndEnd();
  p.kept.pages.error = "damaged";
  assert.equal(await p.open(), NOTHING_ELSE);
  assert.deepEqual(p.gas.state(), { on: true, waiting: PREVIOUS, busy: "damaged", passed: false });
  await p.leaveAndEnd();
  p.kept.pages.error = null;
  assert.equal(await p.open(), ONE.id);
});

test("records that cannot be read keep an update waiting, not the bundle of a build the resident installed", async () => {
  const p = await onAnUpdate();
  p.install(BUILD);
  p.kept.pages.error = "damaged";
  assert.equal(await p.open(), ONE.id);
  assert.deepEqual(p.gas.state(), { on: true, waiting: BUILT_IN, busy: "damaged", passed: false });
  // What can be read still counts.
  p.gas.stores.crisis.put([{ protocol: "mh", startedAt: Date.now(), checked: [] }]);
  await p.leaveAndEnd();
  assert.equal(await p.open(), ONE.id);
  p.gas.stores.crisis.put([]);
  await p.leaveAndEnd();
  assert.equal(await p.open(), BUILD.id);
});

test("an older build, a build whose manifest cannot be read, and an erase: nothing waits that is not newer, and a newer build is still found", async () => {
  let p = await onAnUpdate();
  p.install({ id: "older-build", commit: 0.5 });
  assert.equal(await p.open(), ONE.id);
  assert.equal(p.gas.state().waiting, null);
  p = await onAnUpdate();
  p.install({ ...BUILD, unread: true });
  assert.equal(await p.open(), ONE.id);
  assert.deepEqual(p.gas.state(), { on: true, waiting: null, busy: null, passed: false });
  p = await onAnUpdate();
  p.install(BUILD);
  p.kv.clear();
  await p.open();
  await p.leaveAndEnd();
  assert.equal(await p.open(), BUILD.id);
});

test("a build with another runtime string, installed while an update's name is in force, goes on under that name and takes updates", async () => {
  // As it is after a quiet leave with nothing new, with an update let go, and with one held by a case.
  for (const [more, inRoom] of [[false, false], [true, false], [true, true]]) {
    const p = await onAnUpdate();
    if (more) {
      p.server.latest = TWO;
      p.gas.kill();
      await p.open();
      if (inRoom) p.gas.stores.pages.put([caseAt(0)]);
    }
    await p.leaveAndEnd();
    p.gas.stores.pages.put([]);
    p.server.latest = null;
    p.install({ ...BUILD, runtime: "2.0.0-n4" });
    for (let i = 0; i < 3; i++) {
      assert.equal(await p.open(), BUILD.id, "not the emergency start, which keeps no record of its launches");
      assert.deepEqual(p.gas.state(), { on: true, waiting: null, busy: null, passed: false });
      await p.leaveAndEnd();
    }
    p.server.latest = { ...NEWEST, runtime: "2.0.0-n4" };
    await p.open();
    p.gas.stores.pages.put([caseAt(0)]);
    await p.leaveAndEnd();
    assert.equal(await p.open(), BUILD.id);
    p.gas.stores.pages.put([]);
    await p.leaveAndEnd();
    assert.equal(await p.open(), NEWEST.id);
  }
});

test("the version before a broken update is gone when a cut download stood between them: the build's bundle stays until the next update", async () => {
  const p = await onAnUpdate();
  p.server.latest = TWO;
  p.gas.kill();
  await CUTS[2][1](p);
  p.server.latest = THREE;
  p.server.broken.add(THREE.id);
  await p.open();
  assert.equal(p.gas.state().waiting, THREE.id);
  await p.leaveAndEnd();
  assert.equal(await p.open(), NOTHING_ELSE);
  assert.deepEqual(p.rows.map((r) => r.id).sort(), [TWO.id, THREE.id, "built-in"].sort(), "the module keeps one older, whole or not");
  assert.equal(p.gas.state().waiting, PREVIOUS);
  await p.leaveAndEnd();
  assert.equal(await p.open(), NOTHING_ELSE);
  for (let i = 0; i < 2; i++) {
    assert.equal(p.gas.state().waiting, null, "it is not promised again");
    await p.leaveAndEnd();
    assert.equal(await p.open(), "built-in");
  }
  p.server.latest = NEWEST;
  await p.gas.kill();
  await p.open();
  await p.leaveAndEnd();
  assert.equal(await p.open(), NEWEST.id);
});

test("each update has one name for ever, never the build's own", () => {
  const { nameFor } = updatesPhone().load("services/updateHold");
  for (const [id, name] of Object.entries(NAMES)) assert.equal(nameFor(id), name);
  const seen = new Set<string>();
  for (let i = 0; i < 0x4000; i++) {
    const name = nameFor(`019b7a52-0000-7000-8000-00000000${i.toString(16).padStart(4, "0")}`);
    assert.equal(name.toLowerCase(), GIVEN);
    assert.notEqual(name, GIVEN);
    seen.add(name);
  }
  assert.equal(seen.size, 16384);
});

test("an update that shares the running one's name is left on the server, and About this build says so; the one after it is taken", async () => {
  const p = await onAnUpdate();
  p.server.latest = { id: "77777777-aaaa", commit: 2 };
  p.gas.kill();
  await p.open();
  assert.deepEqual(p.gas.state(), { on: true, waiting: null, busy: null, passed: true });
  assert.ok(!p.rows.some((r) => r.id === "77777777-aaaa"), "never written down");
  await p.leaveAndEnd();
  p.server.latest = THREE;
  assert.equal(await p.open(), ONE.id);
  assert.deepEqual(p.gas.state(), { on: true, waiting: THREE.id, busy: null, passed: false });
  await p.leaveAndEnd();
  assert.equal(await p.open(), THREE.id);
});

test("an update published between Gas's question and its download is under the other one's name: neither is taken, the next one is", async () => {
  const p = await onAnUpdate();
  p.server.latest = TWO;
  p.server.published = () => void (p.server.latest = THREE);
  p.gas.kill();
  await p.open();
  p.server.published = null;
  assert.equal(JSON.stringify(p.rows.find((r) => r.id === THREE.id)?.headers), JSON.stringify({ [NAMES[TWO.id]]: "testflight" }));
  // Also when the server goes back to the first.
  for (const latest of [THREE, TWO]) {
    p.server.latest = latest;
    await p.leaveAndEnd();
    assert.equal(await p.open(), ONE.id);
    assert.deepEqual(p.gas.state(), { on: true, waiting: null, busy: null, passed: true });
  }
  p.server.latest = NEWEST;
  p.gas.kill();
  await p.open();
  await p.leaveAndEnd();
  assert.equal(await p.open(), NEWEST.id);
});

test("a phone that does not save what Gas is about to do downloads nothing", async () => {
  const p = updatesPhone();
  p.server.latest = ONE;
  p.kv.set = () => { throw new Error("full"); };
  await p.open();
  assert.deepEqual(p.log.map((l) => l.split(" ")[0]), ["check", "params"]);
  assert.equal(p.side(), GIVEN);
});

test("a build's own bundle that cannot start is let go once, not again and again", async () => {
  const p = await onAnUpdate();
  p.install(BUILD);
  p.server.broken.add(BUILD.id);
  await p.open();
  assert.equal(p.gas.state().waiting, BUILT_IN);
  await p.leaveAndEnd();
  assert.equal(await p.open(), NOTHING_ELSE);
  assert.equal(p.gas.state().waiting, ONE.id, "the server's newest, on the phone already");
  for (let i = 0; i < 3; i++) {
    await p.leaveAndEnd();
    assert.equal(await p.open(), ONE.id);
    assert.equal(p.gas.state().waiting, null);
  }
  // Remembered over the update that comes after, too.
  p.server.latest = TWO;
  p.gas.kill();
  await p.open();
  assert.equal(p.gas.state().waiting, TWO.id);
  assert.deepEqual(JSON.parse(p.kv.get("gas:update-waiting:v1")!).bad, [BUILD.id]);
});

test("a record that cannot be judged holds the update and never stops the save that asked", async () => {
  const p = updatesPhone();
  p.server.latest = ONE;
  await p.open();
  p.gas.app("background");
  assert.doesNotThrow(() => p.gas.stores.pages.put([null]));
  assert.equal(p.side(), GIVEN);
});

test("an update withdrawn from the server before it was taken is not taken", async () => {
  const p = updatesPhone();
  p.server.latest = ONE;
  await p.open();
  p.server.latest = null;
  p.gas.kill();
  await p.open();
  assert.equal(p.gas.state().waiting, null);
  await p.leaveAndEnd();
  assert.equal(await p.open(), "built-in");
});

for (const [why, options] of [
  ["the web", { os: "web" }],
  ["Android, whose module was not read", { os: "android" }],
  ["a build without the module", { installed: false }],
  ["updates off, as in the store's build", { enabled: false }],
  ["a build that still checks by itself", { auto: "ALWAYS" }],
  ["another channel", { headers: { "expo-channel-name": "development" } }],
  ["no channel in the build", { headers: {} }],
] as const)
  test(`nothing is asked, set or said: ${why}`, async () => {
    const p = updatesPhone(options);
    p.server.latest = ONE;
    const before = p.side();
    await p.open();
    p.gas.app("background");
    assert.deepEqual([p.log, p.asked, p.kv.size, p.side(), p.gas.state().on], [[], [], 0, before, false]);
  });

test("S-821: the only word Gas puts in a request is the channel's name, and what it keeps is ids of bundles, which an erase takes", async () => {
  const p = updatesPhone();
  p.server.latest = ONE;
  p.kept.pages.data = [caseAt(30 * HOUR, { title: "typed words" })];
  await p.open();
  assert.deepEqual(p.asked, [{ [GIVEN]: "testflight" }, { [NAMES[ONE.id]]: "testflight" }]);
  assert.deepEqual([...p.kv], [["gas:update-waiting:v1", JSON.stringify({ from: "built-in", side: GIVEN, at: 0, id: ONE.id, now: GIVEN })]]);
  assert.ok(isGasKey("gas:update-waiting:v1"));
  const eas = JSON.parse(readFileSync(join(__dirname, "../eas.json"), "utf8"));
  assert.equal(p.gas.gas.CHANNEL, eas.build.testflight.channel);
});

test("how long each keeps an update waiting: a case 24 hours after it was last In room or until logged, a submission 24, an event 6", () => {
  const now = Date.now();
  const read = <T,>(data: T) => ({ data, loaded: true, error: null });
  const at = (more: Partial<Moment>) =>
    busyNow({ pages: read([]), filing: read({}), crisis: read([]), filingOpen: false, path: "/today", tab: "/today", ...more }, now);
  const event = (ms: number, more = {}) => ({ crisis: read([{ protocol: "mh", startedAt: now - ms, checked: [], ...more }]) });
  assert.equal(at({}), null);
  assert.equal(at({ pages: read([caseAt(23 * HOUR)]) }), "room");
  assert.equal(at({ pages: read([caseAt(25 * HOUR)]) }), null);
  assert.equal(at({ pages: read([caseAt(0, { loggedAt: ago(0) })]) }), null);
  assert.equal(at({ filing: read(submitted(23 * HOUR)) as never }), "filing");
  assert.equal(at({ filing: read(submitted(25 * HOUR)) as never }), null);
  assert.equal(isBeingFiled({ status: "ready" }, now), false);
  assert.equal(at(event(CRISIS_EVENT_LIMIT_MS - 1000)), "crisis");
  assert.equal(at(event(CRISIS_EVENT_LIMIT_MS)), null);
  assert.equal(at(event(CRISIS_EVENT_LIMIT_MS, { resumedAt: now })), "crisis");
  // The phone's clock was a month ahead as the event began: it does not wait for that day.
  assert.equal(at(event(-30 * 24 * HOUR)), null);
  assert.equal(at(event(-HOUR)), "crisis");
  for (const path of ["/or/crisis", "/or/crisis/mh", "/appstore/crisis/mh"]) assert.equal(at({ path }), "crisis");
  // The OR tab shows the day's case as In room before anything is written on it.
  const unworked = { pages: read([{ ...(caseAt(0) as object), roomAt: undefined, draft: { date: localDate(new Date(now)) } } as never]) };
  assert.equal(at({ ...unworked, tab: "/or" }), "room");
  for (const tab of ["/today", "/plan", "/order"]) assert.equal(at({ ...unworked, tab }), null, tab);
  assert.equal(at({ tab: "/or" }), null, "no case");
  const sample = { ...(caseAt(0) as object), roomAt: undefined, draft: { date: localDate(new Date(now)), sample: true } } as never;
  assert.equal(at({ pages: read([sample]), tab: "/or" }), null, "the welcome sample is nobody's case");
  assert.equal(at({ filingOpen: true }), "filing");
  for (const part of ["pages", "filing", "crisis"]) {
    assert.equal(at({ [part]: { data: part === "filing" ? {} : [], loaded: false, error: null } }), "unread");
    assert.equal(at({ [part]: { data: part === "filing" ? {} : [], loaded: true, error: "x" } }), "damaged");
  }
});

test("S-823: a tool, a drug page or a calculator over the OR tab keeps the update waiting, as the tab itself does; over another tab it does not", async () => {
  const held = async (...paths: string[]) => {
    const p = updatesPhone();
    p.server.latest = ONE;
    await p.open();
    p.gas.stores.pages.put([caseAt(0, { roomAt: undefined, draft: { date: localDate(new Date()) } })]);
    for (const path of paths) p.gas.gas.updatePath(path);
    p.gas.app("background");
    return p.side() === GIVEN;
  };
  for (const over of ["/tool/map", "/appstore/calculators", "/library/esmolol", "/case/c1", "/capture"]) {
    assert.equal(await held("/or", over), true, over);
    assert.equal(await held("/or/tools", over), true, over);
    assert.equal(await held("/or", "/today", over), false, over);
  }
  assert.equal(await held("/or", "/library"), false, "the Library's own tab");
});

test("S-823: a drug page or a tool over an open crisis page holds as the page does, and a path told only after Gas was left holds at once", async () => {
  const p = updatesPhone();
  p.server.latest = ONE;
  await p.open();
  p.gas.gas.updatePath("/or/crisis/mh");
  p.gas.gas.updatePath("/library/dantrolene");
  p.gas.app("background");
  assert.equal(p.side(), GIVEN, "a drug page over a crisis page with no step ticked");
  p.gas.gas.updatePath("/today");
  assert.equal(p.side(), NAMES[ONE.id], "let go");
  p.gas.stores.pages.put([caseAt(0, { roomAt: undefined, draft: { date: localDate(new Date()) } })]);
  assert.equal(p.side(), NAMES[ONE.id], "the day's case, Today in front");
  p.gas.gas.updatePath("/or");
  assert.equal(p.side(), GIVEN, "the tap that opened the OR tab is told late");
});

test("About this build says whether an update waits, and why", () => {
  assert.equal(updateLine(null, null), "No update is waiting.");
  assert.equal(updateLine(null, "room"), "No update is waiting. Gas does not look for one while a case is In room.");
  assert.equal(updateLine(ONE.id, "room"), "Update 11111111 waits while a case is In room.");
  assert.equal(updateLine(ONE.id, "filing"), "Update 11111111 waits while a case is being filed.");
  assert.equal(updateLine(ONE.id, "crisis"), "Update 11111111 waits while a crisis event is running or its page is open.");
  assert.equal(updateLine(ONE.id, null), "Update 11111111 is ready. Close Gas and open it again to use it.");
  assert.equal(updateLine(null, null, true), "The newest update cannot be taken by this version of Gas. The one after it can.");
  assert.equal(updateLine(ONE.id, null, true), updateLine(ONE.id, null), "one that can be taken comes first");
  assert.equal(updateLine(ONE.id, "damaged"), "Update 11111111 waits while Gas cannot read your cases.");
  assert.equal(updateLine(BUILT_IN, "room"), "The newer version inside this build waits while a case is In room.");
  for (const busy of [null, "damaged"] as const)
    assert.equal(updateLine(BUILT_IN, busy), "The newer version inside this build is ready. Close Gas and open it again to use it.");
  for (const busy of [null, "damaged"] as const)
    assert.equal(updateLine(PREVIOUS, busy), "The last update did not start. The version before it is ready. Close Gas and open it again to use it.");
});

test("the app runs it: the root layout starts it, the filing screen says that it is open", () => {
  assert.match(fileText("app/_layout.tsx"), /useEffect\(\(\) => updatePath\(path\), \[path\]\);\s*useEffect\(holdUpdates, \[\]\);/);
  assert.match(fileText("app/file/[id].tsx"), /function FilingSession\([^]{0,300}?\{\s*React\.useEffect\(filingScreen, \[\]\);/);
});

test("the installed module still works as this rests on (read again when it is updated)", () => {
  const at = (file: string) => readFileSync(join(__dirname, "../node_modules", file), "utf8").replace(/\s+/g, " ");
  const updates = (file: string) => at(`expo-updates/ios/EXUpdates/${file}`);
  assert.equal(JSON.parse(at("expo-updates/package.json")).version, "58.0.25");
  // Which update a cold start takes.
  assert.match(updates("SelectionPolicy/LauncherSelectionPolicyFilterAware.swift"), /\$0\.url == config\.updateUrl && \$0\.requestHeaders == config\.requestHeaders\) \} \.sorted \{ \$0\.commitTime > \$1\.commitTime \}\.first/);
  // The bundle inside a build has the build's own headers, and over an update it is taken only while those are in force.
  assert.match(updates("Update/EmbeddedUpdate.swift"), /requestHeaders: config\.originalEmbeddedRequestHeaders \)/);
  assert.match(updates("SelectionPolicy/LoaderSelectionPolicyFilterAware.swift"), /guard let launchedUpdate = launchedUpdate else \{ return true \}.*?if newUpdate\.requestHeaders != nil && newUpdate\.requestHeaders != config\.requestHeaders \{ return false \}.*?return launchedUpdate\.commitTime\.compare\(newUpdate\.commitTime\) == \.orderedAscending/);
  assert.match(updates("AppLoader/AppLoaderTask.swift"), /if self\.config\.hasEmbeddedUpdate && self\.selectionPolicy\.shouldLoadNewUpdate\( EmbeddedAppLoader\.embeddedManifest\(/);
  assert.match(updates("AppLauncher/AppLauncherWithDatabase.swift"), /if update\.status == UpdateStatus\.StatusEmbedded && update\.updateId != embeddedManifest\?\.updateId \{ continue \}/);
  // Where a build keeps that bundle's manifest, what it says, and that Gas may read it.
  assert.match(updates("AppLoader/EmbeddedAppLoader.swift"), /EXUpdatesEmbeddedManifestName = "app" public static let EXUpdatesEmbeddedManifestType = "manifest".*?appendingPathComponent\("EXUpdates\.bundle"\)/);
  assert.match(at("expo-updates/utils/build/createManifestForBuildAsync.js"), /const manifest = \{ id: _crypto\(\)\.default\.randomUUID\(\), commitTime: new Date\(\)\.getTime\(\),/);
  assert.match(at("expo-file-system/ios/FileSystemModule.swift"), /Constant\("bundleDirectory"\) \{ return Bundle\.main\.bundlePath \}/);
  assert.match(at("expo-modules-core/ios/FileSystemUtilities/FileSystemUtilities.swift"), /if url\.path\.hasPrefix\(bundleDirectory \+ "\/"\) \{ return \[\.read\] \}/);
  // A build with another runtime string finds nothing to start, and its bundle is written down with the headers in force.
  assert.match(updates("SelectionPolicy/LauncherSelectionPolicyFilterAware.swift"), /runtimeVersion == \$0\.runtimeVersion/);
  assert.match(updates("AppLoader/EmbeddedAppLoader.swift"), /if existingUpdate == nil \{ try self\.database\.addUpdate\(embeddedManifest, config: self\.config\) \}/);
  // An update is written down before its files are asked for. One that is there already is not written again: whole, it is
  // the answer; not whole, only its files are asked for.
  const loader = updates("AppLoader/AppLoader.swift");
  assert.match(loader, /if let existingUpdate = existingUpdate, existingUpdate\.status == \.StatusReady \{ self\.successBlock\.let/);
  assert.match(loader, /if existingUpdate != nil \{ [^{}]*self\.updateResponseContainingManifest = updateResponse \} else \{ if let existingUpdateError = existingUpdateError \{ [^{}]*(?:\\\([^)]*\)[^{}]*)? \} [^{}]*do \{ try self\.database\.addUpdate\(updateManifest, config: self\.config\) \}.*?if let assets = updateManifest\.assets\(\)/);
  assert.match(loader, /newAssets: self\.finishedAssets, existingAssets: assetsToLink, markFinished: self\.erroredAssets\.isEmpty/);
  const database = updates("Database/UpdatesDatabase.swift");
  // And nothing changes its headers: no statement on the updates sets them, and only one writes a row.
  const sets = [...database.matchAll(/UPDATE "?updates"? SET (.*?) WHERE/g)].map((m) => m[1]);
  assert.equal(sets.length, database.split(/UPDATE "?updates"? SET/).length - 1);
  assert.ok(sets.length >= 10, `${sets.length}`);
  for (const set of sets) assert.doesNotMatch(set, /headers/);
  assert.equal([...database.matchAll(/(INSERT|REPLACE)[A-Z ]* INTO "?updates"? /g)].length, 1);
  assert.equal([...database.matchAll(/func addUpdate\(/g)].length, 1);
  // Of the older ones on the phone one is kept, whole or not.
  assert.match(updates("SelectionPolicy/ReaperSelectionPolicyFilterAware.swift"), /self\.maxUpdatesToKeep = 2 .*?let maxOlderUpdatesToKeep = maxUpdatesToKeep - 1/);
  // One that did not start: the next under the same headers, or the process ends; then the build's bundle, in emergency.
  assert.match(updates("ErrorRecovery.swift"), /if !success \{ .*?self\.pipeline\.remove\(\.launchCached\) self\.runNextTask\(\)/);
  assert.match(updates("Procedures/StartupProcedure.swift"), /didFinishWithError error: Error\) \{ .*?emergencyLaunch\(fatalError: error\)/);
  // The headers an update is written down with are the ones in force when it was fetched.
  assert.match(updates("Database/UpdatesDatabase.swift"), /config\.updateUrl\.absoluteString, Self\.encodeRequestHeaders\(config\.requestHeaders\)/);
  // The override: kept for the next start, at once in force, by names whose capitals do not count.
  assert.match(updates("EnabledAppController.swift"), /let configOverride = UpdatesConfigOverride\.save\(requestHeaders: requestHeaders\) self\.config = try UpdatesConfig\.config\(fromConfig: self\.config, configOverride: configOverride\)/);
  assert.match(updates("UpdatesConfig.swift"), /overrideHeaders\.keys\.map \{ \$0\.lowercased\(\)/);
  // Whether this start came from the build's own name.
  assert.match(updates("AppController.swift"), /"channel": requestHeaders\["expo-channel-name"\] \?\? ""/);
  // A fetch reads the headers when it is taken from the queue, and the queue takes one call after the other.
  assert.match(updates("EnabledAppController.swift"), /let procedure = FetchUpdateProcedure\( database: self\.database, config: self\.config,/);
  assert.match(at("expo-modules-core/ios/Core/Functions/AsyncFunctionDefinition.swift"), /DispatchQueue\(label: "expo\.modules\.AsyncFunctionQueue", qos: \.userInitiated\)/);
  // With NEVER the module asks for nothing by itself, also after a crash.
  assert.match(updates("ErrorRecovery.swift"), /delegate\.config\.checkOnLaunch != \.Never \|\| delegate\.remoteLoadStatus == \.Loading/);
});
