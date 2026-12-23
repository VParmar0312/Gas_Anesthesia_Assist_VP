/**
 * S-256: each store keeps its newest three different recovery copies that hold data (and one older copy when it is the
 * only one that reads). Repeats and empty copies go first.
 * All values are synthetic numbers.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { RECOVERY_COPIES, Store, type KeyValue } from "../services/store";
import { erasePhoneData } from "../services/account";
import { isGasKey } from "../content/account";
import { fileText } from "./helpers/source";
import AsyncStorage from "@react-native-async-storage/async-storage";

const valid = (v: unknown): v is number[] => Array.isArray(v) && v.every(Number.isFinite);
const env = (data: number[]) => JSON.stringify({ version: 1, data });
const KEY = "gas:x:v1";

function memory(start: Record<string, string> = {}) {
  const map = new Map(Object.entries(start));
  return {
    map,
    getItem: async (k: string) => map.get(k) ?? null,
    setItem: async (k: string, v: string) => void map.set(k, v),
    getAllKeys: async (): Promise<readonly string[]> => [...map.keys()],
    multiRemove: async (ks: string[]) => ks.forEach((k) => map.delete(k)),
  };
}
type Memory = ReturnType<typeof memory>;
const make = (kv: KeyValue, key = KEY) => new Store<number[]>(kv, key, [], valid);
/** The copies' values, oldest first. */
const copies = (kv: Memory, key = KEY) =>
  [...kv.map.keys()]
    .filter((k) => k.startsWith(`${key}:recovery:`))
    .sort((a, b) => Number(a.split(":").pop()) - Number(b.split(":").pop()))
    .map((k) => kv.map.get(k));
/** Four older copies at times 1 to 4, so the next recovery has some to remove. */
const four = (value = (n: number) => env([n])) =>
  Object.fromEntries([1, 2, 3, 4].map((n) => [`${KEY}:recovery:${n}`, value(n)]));

/** Runs with a fixed clock. */
async function at(now: number, run: () => Promise<void>) {
  const real = Date.now;
  Date.now = () => now;
  try {
    await run();
  } finally {
    Date.now = real;
  }
}

test("S-256: ten recoveries leave the newest three copies, also within one millisecond", async () => {
  assert.equal(RECOVERY_COPIES, 3);
  const kv = memory({ [KEY]: env([0]) });
  const s = make(kv);
  await at(1000, async () => {
    for (let n = 1; n <= 10; n++) await s.recoverWith([n]);
  });
  assert.deepEqual(copies(kv), [env([7]), env([8]), env([9])]);
  assert.equal(kv.map.get(KEY), env([10]));
  assert.equal(s.snapshot().error, null);
});

test("S-256: Restore previous removes old copies the same way", async () => {
  const kv = memory({ ...four(), [KEY]: "damaged", [`${KEY}:previous`]: env([5]) });
  const s = make(kv);
  await s.recoverPrevious();
  assert.deepEqual(copies(kv), [env([3]), env([4]), "damaged"]);
  assert.deepEqual(s.snapshot().data, [5]);
});

test("S-256: two recoveries in one millisecond keep both copies, even when the keys cannot be listed", async () => {
  for (const list of [undefined, async () => Promise.reject(new Error("no list"))]) {
    const kv = memory({ [KEY]: env([1]) });
    const s = make({ ...kv, getAllKeys: list });
    await at(1000, async () => {
      await Promise.all([s.recoverWith([2]), s.recoverWith([3])]);
    });
    assert.deepEqual(copies(kv), [env([1]), env([2])]);
  }
});

test("S-256: after the phone's clock moves back, the newest copies are still the ones kept", async () => {
  const kv = memory({ [KEY]: env([0]) });
  const s = make(kv);
  await at(9000, async () => {
    for (let n = 1; n <= 3; n++) await s.recoverWith([n]);
  });
  await at(1000, async () => {
    for (let n = 4; n <= 6; n++) await s.recoverWith([n]);
  });
  assert.deepEqual(copies(kv), [env([3]), env([4]), env([5])]);
});

test("S-256: a sole older copy that still reads is kept beside three damaged ones, for as long as it is the only one", async () => {
  const kv = memory({ ...four((n) => (n === 2 ? env([2]) : `bad ${n}`)), [KEY]: "bad now" });
  const s = make(kv);
  await s.recoverWith([7]);
  assert.deepEqual(copies(kv), [env([2]), "bad 3", "bad 4", "bad now"]);
  // The next copy reads, so the older one is no longer the only way back.
  await s.recoverWith([8]);
  assert.deepEqual(copies(kv), ["bad 4", "bad now", env([7])]);
});

// A synthetic full log.
const log = Array.from({ length: 200 }, (_, n) => n);

test("S-256: repeated resets never push out the last copy that holds anything, damaged or from a newer version included", async () => {
  const payloads = [
    env(log),
    env(log).replace("199", '"x"'), // one damaged entry
    env(log).slice(0, -5), // cut short
    JSON.stringify({ version: 2, data: log }),
  ];
  for (const payload of payloads) {
    const kv = memory({ [KEY]: payload });
    const s = make(kv);
    for (let n = 0; n < 10; n++) await s.startFresh();
    assert.deepEqual(copies(kv), [payload, env([]), env([])]);
  }
});

/** The real stores as a new launch at this time builds them, with new starting values. */
async function launch(now: number, run: (data: typeof import("../services/data")) => Promise<void>) {
  await at(now, async () => {
    delete require.cache[require.resolve("../services/data")];
    const data = createRequire(__filename)("../services/data"); // import() would return the first launch's module.
    assert.equal(data.checklistStore.snapshot().data.id, String(now), "a new launch");
    await run(data);
  });
}

test("S-256: resets in later launches never push out the last preparation session that holds anything", async (t) => {
  const kv = memory();
  for (const name of ["getItem", "setItem", "getAllKeys", "multiRemove"] as const)
    t.mock.method(AsyncStorage, name, kv[name] as never);
  const DAY = 86_400_000;
  await launch(DAY, async ({ checklistStore, pediatricStore }) => {
    await checklistStore.update((v) => ({ ...v, custom: ["Synthetic item"] }));
    await pediatricStore.update((v) => ({ ...v, ageMonths: 24, weightKg: 12, savedAt: new Date().toISOString() }));
  });
  const full = ["gas:checklist:v1", "gas:pediatric:v1"].map((key) => ({ key, raw: kv.map.get(key) }));
  for (let day = 2; day <= 8; day++)
    await launch(day * DAY, async ({ checklistStore, pediatricStore, freshSession }) => {
      await checklistStore.startFresh();
      await pediatricStore.startFresh();
      // "Start new session" on the preparation page: also blank, with its own id and time.
      await at(day * DAY + 1000, () => checklistStore.update((v) => ({ ...freshSession(), custom: v.custom })));
    });
  for (const { key, raw } of full) {
    const kept = copies(kv, key);
    assert.equal(kept.length, 3, key);
    assert.equal(kept[0], raw, key);
    assert.ok(kept.slice(1).every((c) => c !== raw), "the other two are the newest blank sessions");
  }
});

test("S-256: every starting value in services/data.ts is the same at each launch, apart from its store's launch fields", async () => {
  type Inside = { initial: object | null; launchFields: string[] };
  const starts: { name: string; data: string }[][] = [];
  for (const now of [1e12, 2e12])
    await launch(now, async ({ allStores }) => {
      starts.push(
        allStores.map(({ name, store }) => {
          const { initial, launchFields } = store as unknown as Inside;
          const rest = Object.entries(initial ?? {}).filter(([field]) => !launchFields.includes(field));
          return { name, data: JSON.stringify(rest) };
        }),
      );
    });
  assert.deepEqual(starts[0], starts[1]);
});

test("S-256: empty copies go before three damaged ones", async () => {
  const kv = memory({ ...four((n) => (n === 4 ? env([]) : `bad ${n}`)), [KEY]: env([]) });
  await make(kv).recoverWith([9]);
  assert.deepEqual(copies(kv), ["bad 1", "bad 2", "bad 3"]);
});

test("S-256: Restore previous again and again never pushes out the full log", async () => {
  // After merging a backup into a nearly empty log.
  const merged = memory({ [KEY]: env(log), [`${KEY}:previous`]: env([1]) });
  const a = make(merged);
  for (let n = 0; n < 10; n++) await a.recoverPrevious();
  assert.deepEqual(copies(merged), [env(log), env([1]), env([1])]);

  // Reset, one case logged, then Restore previous.
  const reset = memory({ [KEY]: env(log) });
  const b = make(reset);
  await b.startFresh();
  await b.update(() => [1]);
  for (let n = 0; n < 10; n++) await b.recoverPrevious();
  assert.deepEqual(copies(reset), [env(log), env([1]), env([])]);
});

test("S-256: retrying a reset that the phone refused never pushes out the full log", async () => {
  const kv = memory({ [KEY]: env(log) });
  let full = false;
  const s = make({
    ...kv,
    setItem: async (k, v) => {
      if (full && k === KEY) throw new Error("disk full");
      await kv.setItem(k, v);
    },
  });
  await s.startFresh();
  await s.update(() => [1]);
  full = true;
  for (let n = 0; n < 3; n++) await assert.rejects(s.startFresh(), /disk full/);
  assert.deepEqual(copies(kv), [env(log), env([1]), env([1]), env([1])], "a refused reset removes nothing");
  full = false;
  await s.startFresh();
  assert.deepEqual(copies(kv), [env(log), env([1]), env([1])]);
});

test("S-256: a copy that comes back as missing is neither counted nor removed", async () => {
  const kv = memory({ ...four(), [KEY]: env([0]) });
  const s = make({ ...kv, getItem: async (k) => (k === `${KEY}:recovery:1` ? null : kv.getItem(k)) });
  await s.recoverWith([9]);
  assert.deepEqual(copies(kv), [env([1]), env([3]), env([4]), env([0])]);
});

test("S-256: when a write fails, or does not read back, no copy is removed", async () => {
  for (const failing of [":recovery:", KEY]) {
    const kv = memory({ ...four(), [KEY]: env([0]) });
    const refuses = (k: string) => (failing === KEY ? k === KEY : k.includes(failing));
    const loud = make({
      ...kv,
      setItem: async (k, v) => {
        if (refuses(k)) throw new Error("disk full");
        await kv.setItem(k, v);
      },
    });
    await assert.rejects(loud.recoverWith([9]), /disk full/);
    for (const n of [1, 2, 3, 4]) assert.equal(kv.map.get(`${KEY}:recovery:${n}`), env([n]), failing);
    assert.equal(kv.map.get(KEY), env([0]));

    const quiet = make({ ...kv, setItem: async (k, v) => (refuses(k) ? undefined : kv.setItem(k, v)) });
    await quiet.recoverWith([9]);
    for (const n of [1, 2, 3, 4]) assert.equal(kv.map.get(`${KEY}:recovery:${n}`), env([n]), failing);

    await make(kv).recoverWith([9]);
    assert.equal(copies(kv).length, 3, "the next recovery that is written removes them");
  }
});

test("S-256: a key list or a removal that throws leaves the recovery done, with no error, and removes nothing", async () => {
  const fail = () => {
    throw new Error("unavailable");
  };
  const tries: Partial<KeyValue>[] = [
    { getAllKeys: fail },
    { getAllKeys: async () => fail() },
    { multiRemove: fail },
    { multiRemove: async () => fail() },
  ];
  for (const broken of tries) {
    const kv = memory({ ...four(), [KEY]: env([0]) });
    let calls = 0;
    const counted = Object.fromEntries(
      Object.entries(broken).map(([name, f]) => [name, (...a: never[]) => (calls++, (f as (...x: never[]) => unknown)(...a))]),
    );
    const s = make({ ...kv, ...counted });
    await s.recoverWith([9]);
    assert.equal(calls, 1, "the failing call was reached");
    assert.deepEqual(s.snapshot(), { data: [9], loaded: true, error: null, writeError: null });
    assert.equal(kv.map.get(KEY), env([9]));
    assert.deepEqual(copies(kv), [1, 2, 3, 4, 0].map((n) => env([n])));
    await s.update((v) => [...v, 10]);
    assert.deepEqual(s.snapshot().data, [9, 10], "the store still saves");
  }
});

test("S-256: another store's copies and keys that do not end in a plain number are never touched", async () => {
  const others = Object.fromEntries(
    [
      `${KEY}:more:recovery:1`, // this store's key is a prefix of that one
      `${KEY}1:recovery:1`,
      "gas:x:recovery:1", // that store's key is a prefix of this one
      `${KEY}:snapshot:5`, // as long as ":recovery:"
      `${KEY}:recovery:`,
      `${KEY}:recovery:1x`,
      `${KEY}:recovery:1:previous`,
      `${KEY}:recovery:-1`,
      `${KEY}:recovery:1.5`,
      `${KEY}:recovery:1e3`,
      `${KEY}:recovery: 1`,
      `${KEY}:recovery:0`,
      `${KEY}:recovery:007`,
      `${KEY}:recovery:99999999999999999999`,
      `${KEY}:previous`,
      `other:${KEY}:recovery:1`,
    ].map((k) => [k, env([1])]),
  );
  const kv = memory({ ...four(), ...others, [KEY]: env([0]) });
  await make(kv).recoverWith([9]);
  for (const k of Object.keys(others)) assert.equal(kv.map.get(k), env([1]), k);
  const own = [1, 2, 3, 4].filter((n) => kv.map.has(`${KEY}:recovery:${n}`));
  assert.deepEqual(own, [3, 4], "this store's own old copies did go");
});

test("S-256: Erase removes every copy, and the raw export holds the kept ones", async () => {
  const kv = memory({ ...four((n) => (n === 1 ? env([1]) : `bad ${n}`)), [KEY]: "bad now", "other-app": "1" });
  const s = make(kv);
  await s.recoverWith([9]);
  const kept = [...kv.map.keys()].filter((k) => k.includes(":recovery:"));
  assert.equal(kept.length, 4, "the newest three and the only one that reads");
  // The raw export takes every key that starts with "gas:" (Settings), so each kept copy is in it.
  assert.match(
    fileText("app/(tabs)/today/about.tsx"),
    /title="Export raw recovery data"\s+action=\{async \(\) => \{\s+const keys = \(await gasStorage\.getAllKeys\(\)\)\.filter\(\s+\(k\) =>\s+k\.startsWith\("gas:"\) \|\|/,
  );
  assert.ok(kept.every((k) => k.startsWith("gas:") && isGasKey(k)));
  await erasePhoneData({ stores: [s], keys: kv, links: null, notifications: null });
  assert.deepEqual([...kv.map.keys()], ["other-app"]);
});
