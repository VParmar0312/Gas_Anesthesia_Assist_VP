/**
 * S-237: a crisis event left for 6 h is an earlier one: no ticks and no timer until Resume. Its ticks never go while
 * someone works on the page, the first new tick starts a new event, and that tick taken back brings the earlier one back.
 * What the pages draw is checked on the web export by scripts/s6-crisis-age-check.js.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import ts from "typescript";
import { Store } from "../services/store";
import { crisisStore, type CrisisSession } from "../services/data";
import {
  CRISIS_EVENT_LIMIT_MS,
  crisisSummary,
  dropStrayTick,
  isEarlierEvent,
  isPastEvent,
  overEarlier,
  resumeEvent,
  STRAY_TICK_WINDOW_MS,
  tickKey,
  ticksOf,
  tickStep,
} from "../utils/crisisSteps";
import { fileText } from "./helpers/source";

const H = 60 * 60_000;
const NOW = Date.UTC(2026, 11, 22, 9, 0, 0);
const other: CrisisSession = { protocol: "last", startedAt: NOW - 2 * H, checked: ["2"] };
const left = (hours: number): CrisisSession => ({ protocol: "mh", startedAt: NOW - hours * H, checked: ["1", "2", "3"] });

test("S-237: an event is an earlier one from 6 h after its start, or after its last Resume", () => {
  assert.equal(CRISIS_EVENT_LIMIT_MS, 6 * H);
  assert.deepEqual([1, 5.99, 6, 24].map((h) => isEarlierEvent(left(h), NOW)), [false, false, true, true]);
  assert.equal(isEarlierEvent(left(-1), NOW), false, "the phone's clock was set back");
  const [resumed] = resumeEvent([left(7)], left(7), NOW);
  assert.deepEqual(resumed, { ...left(7), resumedAt: NOW }, "the start and the ticks stay");
  assert.equal(isEarlierEvent(resumed, NOW + 6 * H - 1), false);
  assert.equal(isEarlierEvent(resumed, NOW + 6 * H), true, "asked again");
});

test("S-237: Resume changes only the event the page showed", () => {
  const fresh: CrisisSession = { protocol: "mh", startedAt: NOW, checked: ["1"] };
  assert.deepEqual(resumeEvent([other, fresh], left(7), NOW + 1), [other, fresh], "a new event has taken its place");
  assert.deepEqual(resumeEvent([other, left(7)], left(7), NOW)[0], other);
});

test("S-237: the weight and dose on a page go when its event turned earlier, or was replaced, ended or resumed elsewhere", () => {
  const fresh: CrisisSession = { protocol: "mh", startedAt: NOW - 1, checked: ["1"] };
  const past = (was?: CrisisSession, now?: CrisisSession) => isPastEvent(was, now, NOW - 2.5 * H, NOW);
  assert.equal(past(left(6.5), left(6.5)), true, "it turned earlier");
  assert.equal(past(left(6.5), fresh), true, "the next patient's first tick, on another page");
  assert.equal(past(left(4), undefined), true, "ended");
  assert.equal(past(undefined, fresh), true, "started on another page");
  assert.equal(past(left(6.5), { ...left(6.5), resumedAt: NOW - 1 }), true, "resumed: its ticks return, its dose does not");
  assert.equal(past(left(4), { ...left(4), checked: ["1"] }), false, "the same event, with another tick");
  assert.equal(past(undefined, undefined), false);
});

test("S-237: a tick time from before the event began is an earlier event's: not on the step, not in the summary", () => {
  const session: CrisisSession = { protocol: "mh", startedAt: NOW, checked: ["1", "2", "3"] };
  const was = left(7);
  const tickedAt = new Map([
    [tickKey(was.startedAt, "1"), NOW - 6.5 * H],
    [tickKey(NOW, "2"), NOW],
    // S-463: the phone's clock was set back an hour while the event ran; the tick keeps its time.
    [tickKey(NOW, "3"), NOW - H],
  ]);
  assert.deepEqual([...ticksOf(session, tickedAt)], [["2", NOW], ["3", NOW - H]]);
  assert.deepEqual([...ticksOf({ ...was, resumedAt: NOW }, tickedAt).keys()], ["1"], "Resume keeps its own times");
  assert.equal(ticksOf(undefined, tickedAt).size, 0);
  const guide = { title: "MH", actions: [{ id: "1", title: "One" }, { id: "2", title: "Two" }] };
  assert.match(crisisSummary(guide, session, ticksOf(session, tickedAt)), /\n1\. One, ticked \(time not kept\)\n2\. Two, ticked \d/);
  // The page reads its tick times only through ticksOf, on the step and in the summary.
  const page = fileText("app/(tabs)/or/crisis/[protocolId].tsx");
  assert.match(page, /const tickTimes = ticksOf\(session, tickedAt\);/);
  assert.match(page, /session,\s+tickTimes,\s+\),/);
  assert.equal(page.match(/tickTimes\.get\(step\)/g)?.length, 1);
  assert.equal(page.match(/\btickedAt\b/g)?.length, 2, "its state and ticksOf");
});

test("S-237: saved events without the new field still read; a damaged one does not", () => {
  const valid = (crisisStore as unknown as { validate: (v: unknown) => boolean }).validate;
  assert.equal(valid([left(7), other]), true);
  assert.equal(valid([{ ...left(7), resumedAt: NOW }]), true);
  assert.equal(valid([{ ...left(7), resumedAt: "9:00" }]), false);
});

/** Each page's own toggle, taken from its source, over a store whose saves take a turn. `shown`: the page's last draw. */
const toggles = {
  "2.0 page": (text: string) => text.slice(text.indexOf("const toggle = (step: string) => {"), text.indexOf("// U4.5 (S-089): copies the ticked")),
  "v1.0.0 pages": (text: string) => text.slice(text.indexOf("const toggle = useCallback("), text.indexOf("const resume = earlier &&")),
};
const files = { "2.0 page": "app/(tabs)/or/crisis/[protocolId].tsx", "v1.0.0 pages": "features/V1CrisisEvent.tsx" };

async function open(where: keyof typeof files, saved: CrisisSession[]) {
  const data = new Map<string, string>();
  const kv = {
    getItem: async (k: string) => data.get(k) ?? null,
    setItem: async (k: string, v: string) => {
      await new Promise((r) => setTimeout(r, 1));
      data.set(k, v);
    },
  };
  const store = new Store<CrisisSession[]>(kv, "t", saved, (v: unknown): v is CrisisSession[] => Array.isArray(v));
  await store.load();
  const clock = { now: NOW };
  const js = ts.transpileModule(toggles[where](fileText(files[where])), { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  const memory = { strayTick: { current: null }, stray: { current: null }, replaced: { current: undefined } };
  const none = () => undefined;
  /** The page as drawn when `earlier` is its earlier event. */
  const drawn = (earlier: CrisisSession | undefined) => {
    const env = {
      ...memory, earlier, loaded: true, id: "mh", protocol: "mh", crisisStore: store, store, tickStep, dropStrayTick, overEarlier,
      setTickedAt: none, setEnding: none, setReset: none, useCallback: (f: unknown) => f, Date: { now: () => clock.now },
      // A saved tick sets no reason: null on the v1.0.0 pages, on the 2.0 page its own step's taken away.
      setFailure: (m: null | ((was: object) => object)) => assert.deepEqual(Object.values(m?.({}) ?? {}).filter(Boolean), []),
    };
    return new Function(...Object.keys(env), `${js}\nreturn toggle;`)(...Object.values(env)) as (step: string) => void;
  };
  const settled = async () => {
    await store.update((v) => v);
    await new Promise((r) => setTimeout(r, 0));
    return store.snapshot().data;
  };
  return { drawn, settled, store, clock };
}

for (const where of Object.keys(files) as (keyof typeof files)[]) {
  test(`S-237, ${where}: the first tick starts a new event, and taken back as a stray one it brings the earlier one back`, async () => {
    const p = await open(where, [other, left(7)]);
    p.drawn(left(7))("3");
    assert.deepEqual(await p.settled(), [other, { protocol: "mh", startedAt: NOW, checked: ["3"] }], "none of the old ticks");
    p.clock.now += 3000;
    p.drawn(undefined)("3");
    assert.deepEqual(await p.settled(), [other, left(7)]);
    // After the window the new event is real, and its untick keeps it.
    p.drawn(left(7))("3");
    await p.settled();
    p.clock.now += STRAY_TICK_WINDOW_MS + 1;
    p.drawn(undefined)("3");
    assert.deepEqual(await p.settled(), [other, { protocol: "mh", startedAt: NOW + 3000, checked: [] }]);
  });

  test(`S-237, ${where}: taps faster than the page draws make one new event, and none after Resume`, async () => {
    const p = await open(where, [left(7)]);
    const toggle = p.drawn(left(7));
    toggle("1");
    toggle("2");
    assert.deepEqual(await p.settled(), [{ protocol: "mh", startedAt: NOW, checked: ["1", "2"] }]);
    // Resume, then a step before the page is drawn again: the resumed event is ticked, not replaced.
    const q = await open(where, [left(7)]);
    void q.store.update((v) => resumeEvent(v, left(7), NOW));
    q.drawn(left(7))("4");
    assert.deepEqual(await q.settled(), [{ ...left(7), resumedAt: NOW, checked: ["1", "2", "3", "4"] }]);
  });

  test(`S-237, ${where}: an earlier event replaced and then ended does not come back with the next stray tick`, async () => {
    const p = await open(where, [left(7)]);
    p.drawn(left(7))("1");
    assert.deepEqual((await p.settled())[0].checked, ["1"]);
    await p.store.update((v) => v.filter((s) => s.protocol !== "mh"));
    p.drawn(undefined)("1");
    p.drawn(undefined)("1");
    assert.deepEqual(await p.settled(), []);
  });
}

test("S-237: all three screens judge an event's age when they are looked at, never by the running clock", () => {
  const page = fileText(files["2.0 page"]);
  assert.match(page, /const earlier = saved && isEarlierEvent\(saved, seenAt\) \? saved : undefined;\s+const session = earlier \? undefined : saved;/);
  assert.match(fileText(files["v1.0.0 pages"]), /const earlier = event && isEarlierEvent\(event, seenAt\) \? event : undefined;\s+const session = earlier \? undefined : event;/);
  assert.match(fileText("app/(tabs)/or/index.tsx"), /const active = events\.filter\(\(e\) => !isEarlierEvent\(e, seenAt\)\);/);
  // The weight, the formulation, the confirm tick and the dose go with the event they were for.
  const forget = page.slice(page.indexOf("useSeenAt(saved, () => {"), page.indexOf("const earlier = saved"));
  for (const gone of ['setWeight("");', 'setForm("");', "setConfirmed(false);", "setDose(null);"]) assert.ok(forget.includes(gone), gone);
});

test("S-237: a Resume that was not saved is said beside the button, on the 2.0 page too", () => {
  // The page keeps no part of the failure: its own notice is at the top, off the screen when the footer is tapped.
  const page = fileText(files["2.0 page"]);
  assert.match(page, /onResume=\{\(\) => \{\s+strayTick\.current = null;\s+setStarting\(false\);\s+return crisisStore\.update\(\(v\) => resumeEvent\(v, earlier, Date\.now\(\)\)\);\s+\}\}/);
  const row = fileText("features/EarlierEvent.tsx");
  assert.match(row, /onResume\?\.\(\)\.then\(\(\) => setFailure\(""\), \(e: Error\) => setFailure\(e\.message\)\);/);
  // Above the row in the footer, which grows upward, so Resume stays under the finger; its words capped as the row's.
  assert.match(row, /<ScreenFooter>\s*<View style=\{\{ gap: 12 \}\}>\s*\{failed\}\s*\{row\}\s*<\/View>\s*<\/ScreenFooter>/);
  assert.match(row, /<Notice error>\{footer \? <Text \{\.\.\.cap\} [^>]*>\{RESUME_NOT_SAVED\}<\/Text> : failure\}<\/Notice>/);
});
