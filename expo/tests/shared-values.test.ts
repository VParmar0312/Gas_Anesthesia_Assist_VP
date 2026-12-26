// U4.8 (S-092, D-108): cross-tool patient values. Opt-in, timestamped, memory only, never filled unasked, cleared on
// demand, by Reset, by the lock and by turning the preference off; never on a crisis page or in a confirm tool; an age
// of 90 or more is never offered (D-07).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { toolDefinitions, type ToolDefinition } from "../content/tools";
import {
  AGE_NEVER_OFFERED,
  clearShared,
  clearWhenAway,
  clearWhenLocked,
  clearWhenOff,
  firstOffered,
  kindOf,
  offerFor,
  share,
  shareLeft,
  snapshot,
  subscribe,
  timeWords,
  typedNow,
  whenWords,
} from "../content/sharedValues";
import { OTHER_WEIGHT } from "../content/weightBasis";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { preferencesStore } from "../services/data";
import { erasePhoneData } from "../services/account";
import { Store } from "../services/store";
import { LockSession } from "../services/lockSession";
import { DEFAULT_LOCK, type LockSetting } from "../content/appLock";
import { source } from "./helpers/source";

const root = join(__dirname, "..");
const read = (...p: string[]) => readFileSync(join(root, ...p), "utf8");
const tool = (id: string): ToolDefinition => {
  const t = toolDefinitions.find((x) => x.id === id);
  assert.ok(t, id);
  return t;
};
// 2:14 PM local time on a fixed synthetic day.
const AT = new Date(2026, 11, 21, 14, 14).getTime();
/** A no-break space: between a number and its unit, and between a time and AM or PM (fix: AX5 wrapped "2:14 / PM"). */
const NB = "\u00A0";
const WHEN = `entered 2:14${NB}PM`;
/** The chip's label is read against a fixed clock a minute after AT, the same day (fix b: the day is named otherwise). */
const NOW = AT + 60_000;

test("U4.8: off by default; the stored choice is the only thing Preferences keeps, and ToolPanel offers only when it is on", () => {
  assert.equal(preferencesStore.snapshot().data.shareToolValues, undefined, "absent means off");
  const valid = (preferencesStore as unknown as { validate: (v: unknown) => boolean }).validate;
  const base = preferencesStore.snapshot().data;
  assert.equal(valid({ ...base, shareToolValues: "on" }), true);
  assert.equal(valid({ ...base, shareToolValues: "off" }), true);
  assert.equal(valid({ ...base, shareToolValues: "70" }), false, "the preference never holds a value");
  const chips = read("features", "SharedValueChips.tsx");
  assert.match(chips, /const on = usePreference\("shareToolValues"\) === "on";/);
  assert.match(chips, /const offer = on \? offerFor\(tool, id, current\) : null;/);
  assert.match(
    read("content", "sharedValues.ts"),
    /export function firstOffered\([^)]*\): string \| null \{\n  if \(!on\) return null;/,
    "Clear shared values only while on",
  );
  const panel = read("features", "ToolPanel.tsx");
  assert.match(panel, /if \(shareOn\) share\(tool, c\.id, v\);/, "a choice, kept only while on");
  assert.match(panel, /if \(shareOn\) share\(tool, f\.id, v, Date\.now\(\), values\[f\.id\] \?\? ""\);/, "a keystroke, with what it replaced");
  assert.match(
    panel,
    /if \(shareOn && editing\?\.id === f\.id\) shareLeft\(tool, f\.id, values\[f\.id\] \?\? "", editing\);/,
    "leaving a typed field, as of its last keystroke (S-225)",
  );
  const calls = (panel.match(/\bshare(?:Left)?\(tool,/g) ?? []).length;
  assert.equal(calls, 3);
  assert.equal((panel.match(/if \(shareOn(?: && editing\?\.id === f\.id)?\) share(?:Left)?\(tool,/g) ?? []).length, calls, "every call gated on the setting");
  const about = source("preferences").replace(/\s+/g, " ");
  // D-108 (ops/DECISIONS.md) names the setting; the label is the owner's wording.
  assert.match(about, /label="Offer these values in other tools" display=\{sentence\} options=\{\["on", "off"\]\} value=\{p\.shareToolValues \?\? "off"\}/);
  // Fix (native feel): On | Off, the order Haptics uses, so two binary choices on one screen never read opposite ways.
  assert.match(about, /label="Haptics" display=\{sentence\} options=\{\["on", "off"\]\}/);
  assert.match(about, /update\("shareToolValues", v\); if \(v === "off"\) clearShared\(\);/, "turning it off forgets");
});

test("U4.8: which fields share: measured weight, height, age and sex; never crcl's lean weight, never a confirm tool", () => {
  const shared = (kind: string) =>
    toolDefinitions
      .filter((t) => kindOf(t, kind) === kind)
      .map((t) => t.id)
      .sort();
  assert.deepEqual(shared("weight"), [
    "block-plan", "body", "burns", "drip", "ebv", "fluid", "fresh-gas", "infusion", "local-max", "peds-fluids",
  ].sort());
  assert.deepEqual(shared("height"), ["body", "lung-protective"]);
  assert.deepEqual(shared("age"), ["burns", "crcl", "mac-age"]);
  assert.deepEqual(shared("sex"), ["adult-ett", "body", "crcl", "lung-protective", "qtc"]);
  // Nit (one rule for one fact): the case pre-fill's weight-basis rule, not a second list of tool ids.
  assert.equal(OTHER_WEIGHT.test(tool("crcl").fields.find((f) => f.id === "weight")?.label ?? ""), true);
  assert.equal(kindOf(tool("crcl"), "weight"), null, "lean body weight is another quantity");
  assert.equal(kindOf({ id: "x", fields: [{ id: "weight", label: "Ideal body weight", unit: "kg", min: 1, max: 300 }] }, "weight"), null);
  assert.equal(kindOf({ id: "x", fields: [{ id: "weight", label: "Measured weight", unit: "kg", min: 1, max: 300 }] }, "weight"), "weight");
  assert.match(read("content", "caseSizing.ts"), /import \{ OTHER_WEIGHT \} from "\.\/weightBasis";/, "caseSizing reads the same rule");
  assert.doesNotMatch(read("content", "caseSizing.ts"), /const OTHER_WEIGHT/, "and keeps no copy of it");
  assert.equal(kindOf(tool("lidocaine"), "weight"), null, "a confirm tool neither gives nor takes");
  assert.equal(kindOf(tool("mac-age"), "ref"), null, "the reference age is not the patient's");
  assert.equal(kindOf(tool("stop-bang"), "age"), null, "an age band choice is out of scope");
});

test("U4.8: a weight typed in fluid is offered in EBV and local-max with its time, never in crcl or lidocaine", () => {
  clearShared();
  share(tool("fluid"), "weight", "73.4", AT);
  assert.deepEqual(snapshot().weight, { value: "73.4", unit: "kg", at: AT });
  for (const id of ["ebv", "local-max", "body", "peds-fluids"])
    assert.deepEqual(
      offerFor(tool(id), "weight", "", NOW),
      { label: `73.4${NB}kg${NB}· ${WHEN}`, fill: "73.4", value: "73.4", unit: "kg", when: WHEN },
      id,
    );
  assert.equal(offerFor(tool("crcl"), "weight"), null);
  assert.equal(offerFor(tool("lidocaine"), "weight"), null);
  share(tool("lidocaine"), "weight", "60", AT);
  assert.equal(snapshot().weight?.value, "73.4", "a confirm tool records nothing");
  assert.equal(timeWords(new Date(2026, 0, 2, 0, 5).getTime()), `12:05${NB}AM`);
  assert.equal(timeWords(new Date(2026, 0, 2, 12, 0).getTime()), `12:00${NB}PM`);
  clearShared();
});

test("U4.8: out of the receiving field's range is not offered (a weight of 120 kg in fluid, 10 to 80)", () => {
  clearShared();
  share(tool("ebv"), "weight", "120", AT);
  assert.equal(offerFor(tool("fluid"), "weight"), null);
  assert.equal(offerFor(tool("local-max"), "weight")?.fill, "120");
  share(tool("fluid"), "weight", "120", AT + 1);
  assert.equal(snapshot().weight?.at, AT, "an out-of-range entry is not kept");
  share(tool("fluid"), "weight", "73.", AT + 2, "73");
  assert.equal(snapshot().weight?.value, "120", "a partial number in another field leaves the kept value as it was");
  share(tool("ebv"), "weight", "120.", AT + 2, "120");
  assert.equal(snapshot().weight, undefined, "a partial number in the field that gave it takes it back (fix: backspace)");
  clearShared();
  share(tool("body"), "height", "140", AT);
  assert.equal(snapshot().height, undefined, "body's height starts at 152.4 cm");
  clearShared();
});

test("U4.8 (D-07): an age of 90 or more is never kept or offered; 89 is", () => {
  clearShared();
  assert.equal(AGE_NEVER_OFFERED, 90);
  share(tool("burns"), "age", "89", AT);
  assert.equal(offerFor(tool("mac-age"), "age", "", NOW)?.label, `89${NB}years${NB}· ${WHEN}`);
  assert.equal(offerFor(tool("crcl"), "age")?.fill, "89");
  for (const age of ["90", "90.5", "110"]) {
    share(tool("crcl"), "age", age, AT + 1);
    assert.equal(snapshot().age, undefined, `${age} is not kept and drops the earlier age`);
    for (const id of ["mac-age", "burns", "crcl"]) assert.equal(offerFor(tool(id), "age"), null, `${age} in ${id}`);
    share(tool("burns"), "age", "89", AT);
  }
  clearShared();
});

test("U4.8: sex matches case-insensitively and fills the receiving tool's own option", () => {
  clearShared();
  share(tool("qtc"), "sex", "Female", AT);
  assert.deepEqual(snapshot().sex, { value: "female", unit: "", at: AT });
  assert.deepEqual(offerFor(tool("body"), "sex", "", NOW), { label: `Female${NB}· ${WHEN}`, fill: "female", value: "Female", unit: "", when: WHEN });
  assert.deepEqual(offerFor(tool("adult-ett"), "sex", "", NOW), { label: `Female${NB}· ${WHEN}`, fill: "Female", value: "Female", unit: "", when: WHEN });
  assert.equal(offerFor(tool("qtc"), "sex", "Female"), null, "already chosen");
  clearShared();
});

test("U4.8: a field already holding the value gets no chip, and nothing fills unasked (only a chip's tap changes a field)", () => {
  clearShared();
  share(tool("fluid"), "weight", "70", AT);
  assert.equal(offerFor(tool("ebv"), "weight", "70"), null);
  assert.equal(offerFor(tool("ebv"), "weight", "70.0"), null);
  assert.equal(offerFor(tool("ebv"), "weight", "65")?.fill, "70", "a typed field is offered, never overwritten");
  clearShared();
  const chips = read("features", "SharedValueChips.tsx");
  assert.equal((chips.match(/fill\(/g) ?? []).length, 1);
  assert.match(chips, /<Chip label=\{offer\.label\} runs=\{<ChipRuns offer=\{offer\} \/>\} onPress=\{\(\) => fill\(offer\.fill\)\} \/>/);
  assert.doesNotMatch(chips, /setValues|useEffect\([^)]*fill/);
  assert.doesNotMatch(
    chips.replace(/\/\*\*[\s\S]*?\*\/|\/\/[^\n]*/g, ""),
    /purple|suggested|Notice|tone=/i,
    "a neutral outlined chip (D-60), muted words, no new Notice",
  );
  const panel = read("features", "ToolPanel.tsx");
  assert.equal((panel.match(/fill=\{\(v\) => change\([cf]\.id, v\)\}/g) ?? []).length, 2, "fill is the field's own change");
  assert.equal((panel.match(/offerFor|snapshot\(\)/g) ?? []).length, 0, "the panel never reads a kept value itself");
});

/** Type `text` key by key into `tool`'s field `id`, then delete it key by key, as ToolPanel calls share. */
const typeThenDelete = (toolId: string, id: string, text: string, keep = 0) => {
  let field = "";
  for (const ch of text) {
    const next = field + ch;
    share(tool(toolId), id, next, AT, field);
    field = next;
  }
  while (field.length > keep) {
    const next = field.slice(0, -1);
    share(tool(toolId), id, next, AT + 1, field);
    field = next;
  }
  return field;
};

test("U4.8 fix (backspace): a value typed and then deleted is not offered, nor any fragment it leaves", () => {
  clearShared();
  // Typed key by key, the whole value is kept and offered.
  typeThenDelete("ebv", "weight", "73.4", 4);
  assert.equal(offerFor(tool("local-max"), "weight")?.fill, "73.4");
  // Deleted key by key to an empty field ("73.", "73", "7", ""): nothing is offered.
  clearShared();
  assert.equal(typeThenDelete("ebv", "weight", "73.4"), "");
  assert.equal(snapshot().weight, undefined);
  for (const id of ["local-max", "fluid", "body"]) assert.equal(offerFor(tool(id), "weight"), null, id);
  // Stopped part-way ("73.4" backspaced to "7"): the fragment is not offered while the field is still being edited.
  typeThenDelete("ebv", "weight", "73.4", 1);
  assert.equal(offerFor(tool("local-max"), "weight"), null, "a fragment left by a deletion");
  // Leaving the field (blur, Done) keeps what it holds: the resident entered it by leaving it so.
  share(tool("ebv"), "weight", "7", AT + 2);
  assert.equal(offerFor(tool("local-max"), "weight")?.fill, "7");
  // Ages, by the same rule: 45 backspaced to nothing leaves no 4 in mac-age.
  clearShared();
  typeThenDelete("burns", "age", "45");
  assert.equal(offerFor(tool("mac-age"), "age"), null);
  // A kept value from another field is not taken back by deleting in this one.
  share(tool("fluid"), "weight", "70", AT);
  typeThenDelete("ebv", "weight", "6");
  assert.equal(snapshot().weight, undefined, "typing 6 in EBV replaced it, then the deletion took that back");
  share(tool("fluid"), "weight", "70", AT);
  share(tool("body"), "weight", "25", AT + 1, "2");
  share(tool("body"), "weight", "2", AT + 1, "25");
  assert.equal(offerFor(tool("ebv"), "weight")?.fill, "70", "an invalid entry elsewhere leaves fluid's 70");
  clearShared();
});

test("U4.8 fix (deletion): an edit that does not extend the field's value is a deletion, wherever it is made", () => {
  // Deleting from the middle: "73.4" to "7.4" drops the kept value, and "7.4" is not kept while the field is edited.
  clearShared();
  typeThenDelete("ebv", "weight", "73.4", 4);
  assert.equal(snapshot().weight?.value, "73.4");
  share(tool("ebv"), "weight", "7.4", AT + 1, "73.4");
  assert.equal(snapshot().weight, undefined, "73.4 to 7.4 (the 3 deleted) takes the value back");
  for (const id of ["local-max", "fluid"]) assert.equal(offerFor(tool(id), "weight"), null, id);
  // Leaving the field keeps what it holds, as after a backspace.
  share(tool("ebv"), "weight", "7.4", AT + 2);
  assert.equal(offerFor(tool("local-max"), "weight")?.fill, "7.4");
  // A selection typed over ("7.4" selected, "8" typed) is a deletion too; the next key extends it again.
  share(tool("ebv"), "weight", "8", AT + 3, "7.4");
  assert.equal(snapshot().weight, undefined, "7.4 replaced by 8");
  share(tool("ebv"), "weight", "80", AT + 4, "8");
  assert.equal(snapshot().weight?.value, "80", "typing on from 8 keeps 80");
  // An edit that extends the kept value is not a deletion.
  share(tool("ebv"), "weight", "80.5", AT + 5, "80");
  assert.equal(snapshot().weight?.value, "80.5");
  // The kept value's own text counts too: a field that gave 80.5 and now holds text not starting with it is a deletion
  // even when `before` was not seen (a lost keystroke).
  share(tool("ebv"), "weight", "805", AT + 6, "80");
  assert.equal(snapshot().weight, undefined, "805 does not extend the kept 80.5");
  clearShared();
});

test("U4.8: a storage spy over AsyncStorage, SecureStore, the Store write path and web storage sees no kept value", async () => {
  const VALUE = "73.4";
  const writes: string[] = [];
  const g = globalThis as Record<string, unknown>;
  const hadWindow = "window" in g;
  const oldWindow = g.window;
  // Web storage, which AsyncStorage's web backend writes to: an in-memory stand-in that records every write.
  const memory = (name: string) => {
    const m = new Map<string, string>();
    return {
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => {
        writes.push(`${name}.setItem ${k} ${v}`);
        m.set(k, String(v));
      },
      removeItem: (k: string) => void m.delete(k),
      clear: () => m.clear(),
      key: (i: number) => [...m.keys()][i] ?? null,
      get length() {
        return m.size;
      },
    };
  };
  g.window = { localStorage: memory("localStorage"), sessionStorage: memory("sessionStorage") };
  // AsyncStorage: every write method.
  const kv = AsyncStorage as unknown as Record<string, (...a: unknown[]) => unknown>;
  const kept: Record<string, (...a: unknown[]) => unknown> = {};
  for (const k of ["setItem", "mergeItem", "multiSet", "multiMerge"]) {
    kept[k] = kv[k];
    kv[k] = (...a: unknown[]) => {
      writes.push(`AsyncStorage.${k} ${JSON.stringify(a)}`);
      return kept[k].apply(AsyncStorage, a);
    };
  }
  // The Store write path (services/store.ts, every services/data.ts store).
  const proto = Store.prototype as unknown as Record<string, (this: unknown, k: string, v: string) => Promise<void>>;
  const write = proto.write;
  proto.write = function (this: unknown, k: string, v: string) {
    writes.push(`Store.write ${k} ${v}`);
    return write.call(this, k, v);
  };
  // SecureStore: a stand-in for any require of expo-secure-store while a fresh copy of sharedValues loads.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const Module = require("node:module") as { _load: (req: string, ...rest: unknown[]) => unknown };
  const load = Module._load;
  const asked: string[] = [];
  const secure = {
    setItemAsync: async (k: string, v: string) => void writes.push(`SecureStore.setItemAsync ${k} ${v}`),
    getItemAsync: async () => null,
    deleteItemAsync: async () => undefined,
  };
  Module._load = function (this: unknown, req: string, ...rest: unknown[]) {
    asked.push(req);
    return req === "expo-secure-store" ? secure : load.call(this, req, ...rest);
  };
  try {
    const path = require.resolve("../content/sharedValues");
    delete require.cache[path];
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const fresh = require("../content/sharedValues") as typeof import("../content/sharedValues");
    Module._load = load;
    // Only the three leaf files (the lock's away rule, the day in words, the weight-basis rule), which import nothing.
    assert.deepEqual(asked.slice(1), ["./appLock", "./weightBasis", "../utils/dayTitle"], "loading sharedValues loads nothing else");
    // The preference itself is stored: the spy sees that write (it works), and never the value.
    await preferencesStore.update((p) => ({ ...p, shareToolValues: "on" }));
    for (const sv of [fresh, { share, offerFor, firstOffered, clearShared, snapshot }]) {
      sv.share(tool("fluid"), "weight", VALUE, AT, "");
      sv.share(tool("body"), "height", "170", AT, "");
      sv.share(tool("qtc"), "sex", "Female", AT);
      assert.equal(sv.offerFor(tool("ebv"), "weight")?.fill, VALUE);
      assert.equal(sv.firstOffered(true, tool("local-max"), {}), "weight");
      sv.share(tool("fluid"), "weight", "", AT + 1, VALUE);
      sv.share(tool("fluid"), "weight", VALUE, AT + 2);
      sv.clearShared();
      assert.deepEqual(sv.snapshot(), {});
    }
    await preferencesStore.update((p) => ({ ...p, shareToolValues: "off" }));
    await new Promise((r) => setTimeout(r, 10));
    assert.ok(writes.some((w) => w.includes("shareToolValues")), `the spy saw the preference: ${writes.length} writes`);
    assert.deepEqual(writes.filter((w) => w.includes(VALUE) || w.includes("Female") || w.includes("170")), []);
    assert.equal(writes.filter((w) => w.startsWith("SecureStore")).length, 0);
  } finally {
    Module._load = load;
    Object.assign(kv, kept);
    proto.write = write;
    if (hadWindow) g.window = oldWindow;
    else delete g.window;
  }
});

test("U4.8: cleared by Clear shared values and by Reset inputs", () => {
  share(tool("fluid"), "weight", "70", AT);
  let calls = 0;
  const stop = subscribe(() => calls++);
  clearShared();
  assert.deepEqual(snapshot(), {});
  assert.equal(calls, 1);
  stop();
  const panel = read("features", "ToolPanel.tsx").replace(/\s+/g, " ");
  assert.match(panel, /title="Reset inputs" plain onPress=\{\(\) => \{ setValues\(\{\}\);[^}]*setEditing\(null\); \/\/[^\n]*?clearShared\(\); \}\}/);
  assert.match(read("features", "SharedValueChips.tsx"), /onPress=\{clearShared\}[^>]*>\s*<Text style=\{\{ \.\.\.textRoles\.secondary, color: t\.accent \}\}>Clear shared values<\/Text>/);
});

test("U4.8: cleared when the app lock engages (a real LockSession: away past the timeout, then back)", () => {
  const session = new LockSession(true);
  session.start(DEFAULT_LOCK, true);
  session.disable();
  const stop = clearWhenLocked(session);
  share(tool("fluid"), "weight", "70", AT);
  share(tool("body"), "height", "170", AT);
  session.onAppState("background", DEFAULT_LOCK, 1_000);
  assert.ok(snapshot().weight, "kept while only covered");
  session.onAppState("active", DEFAULT_LOCK, 1_000 + DEFAULT_LOCK.timeoutMinutes * 60_000);
  assert.equal(session.snapshot().locked, true);
  assert.deepEqual(snapshot(), {});
  stop();
  assert.match(read("features", "AppLock.tsx"), /const session = new LockSession\(native\);\n(?:\/\/[^\n]*\n)?clearWhenLocked\(session\);/);
});

/** A stand-in for React Native's AppState: what Gas hears when it leaves the front and comes back. */
const fakeAppState = () => {
  const handlers = new Set<(status: string) => void>();
  return {
    addEventListener: (_type: "change", f: (status: string) => void) => {
      handlers.add(f);
      return { remove: () => void handlers.delete(f) };
    },
    emit: (status: string) => handlers.forEach((f) => f(status)),
    get count() {
      return handlers.size;
    },
  };
};

/**
 * Drive one LockSession and clearWhenAway from the same AppState and clock, as features/AppLock.tsx does on the phone:
 * leave at 1 s, come back `away` ms later.
 */
const awayAndBack = (setting: LockSetting, canLock: boolean, away: number, between: string[] = ["inactive", "background"]) => {
  const session = new LockSession(true);
  session.start(setting, canLock);
  if (!setting.enabled) session.disable();
  const stopLock = clearWhenLocked(session);
  const app = fakeAppState();
  let now = 1_000;
  const stopAway = clearWhenAway(app, () => setting, () => now);
  app.addEventListener("change", (status) => session.onAppState(status, setting, now));
  clearShared();
  share(tool("fluid"), "weight", "70", AT);
  share(tool("qtc"), "sex", "Female", AT);
  for (const status of between) app.emit(status);
  const keptWhileAway = !!snapshot().weight;
  now += away;
  app.emit("active");
  const result = { locked: session.snapshot().locked, kept: snapshot(), keptWhileAway, listeners: app.count };
  stopLock();
  stopAway();
  result.listeners -= app.count;
  clearShared();
  return result;
};

test("U4.8 fix (a): with the lock off, kept values are cleared on return after the lock's timeout away", () => {
  const off: LockSetting = { enabled: false, timeoutMinutes: 5 };
  const back = awayAndBack(off, true, 5 * 60_000);
  assert.equal(back.locked, false, "the lock itself stays off (its meaning unchanged)");
  assert.equal(back.keptWhileAway, true, "kept while only in the background");
  assert.deepEqual(back.kept, {}, "cleared after 5 minutes away");
  assert.equal(back.listeners, 1, "the stop function removes the AppState listener");
  const soon = awayAndBack(off, true, 5 * 60_000 - 1);
  assert.equal(soon.kept.weight?.value, "70", "kept after 4 min 59.999 s");
  assert.equal(soon.kept.sex?.value, "female");
  // The lock setting's own timeout, even with the lock off: 1 minute.
  assert.deepEqual(awayAndBack({ enabled: false, timeoutMinutes: 1 }, true, 60_000).kept, {});
  assert.equal(awayAndBack({ enabled: false, timeoutMinutes: 15 }, true, 14 * 60_000).kept.weight?.value, "70");
  // A clock that went backwards counts as away, as it locks.
  assert.deepEqual(awayAndBack(off, true, -60_000).kept, {});
});

test("U4.8 fix (a): on a phone that cannot lock (or the web), kept values are cleared on return after the timeout away", () => {
  const back = awayAndBack(DEFAULT_LOCK, false, DEFAULT_LOCK.timeoutMinutes * 60_000);
  assert.equal(back.locked, false, "a phone with no passcode never locks");
  assert.deepEqual(back.kept, {});
  assert.equal(awayAndBack(DEFAULT_LOCK, false, 60_000).kept.weight?.value, "70", "one minute away keeps them");
  // Face ID's own sheet sends only inactive, then active: never a clear.
  assert.equal(awayAndBack(DEFAULT_LOCK, false, 60 * 60_000, ["inactive"]).kept.weight?.value, "70");
  // With no lock setting at all, the default timeout (5 minutes).
  const app = fakeAppState();
  let now = 0;
  const stop = clearWhenAway(app, () => undefined, () => now);
  share(tool("fluid"), "weight", "70", AT);
  app.emit("background");
  now = 5 * 60_000;
  app.emit("active");
  assert.deepEqual(snapshot(), {});
  stop();
  // The web export renders without a document: AppState.addEventListener returns nothing there, and that is safe.
  assert.doesNotThrow(() => clearWhenAway({ addEventListener: () => undefined }, () => DEFAULT_LOCK)());
});

test("U4.8 fix (a): AppLock wires the away clear at load, on every platform, with the lock setting's timeout", () => {
  const lock = read("features", "AppLock.tsx");
  assert.match(
    lock,
    /\nclearWhenLocked\(session\);\n(?:\/\/[^\n]*\n)*clearWhenAway\(AppState, \(\) => appLockStore\.snapshot\(\)\.data\);\n/,
    "module level, next to clearWhenLocked, outside the native-only effect",
  );
  // The lock's own rule is unchanged: lockedOnReturn still answers false with the lock off or unable.
  assert.doesNotMatch(read("content", "appLock.ts"), /clearShared|sharedValues/);
  assert.doesNotMatch(read("services", "lockSession.ts"), /clearShared|sharedValues/);
});

/** A field as features/ToolPanel.tsx drives it: each key shares with what it replaced, leaving it commits the last key's stamp. */
const typedField = (toolId: string, id: string, text: string, at: number) => {
  let held = "";
  let typed = typedNow(at);
  const key = (next: string, when: number) => {
    typed = typedNow(when);
    share(tool(toolId), id, next, when, held);
    held = next;
  };
  for (const ch of text) key(held + ch, at);
  return { key, leave: () => shareLeft(tool(toolId), id, held, typed) };
};

test("S-225: a field left after the lock, a long absence, Clear or Reset does not give its old value back", () => {
  const away = (minutes: number) => {
    const app = fakeAppState();
    let now = AT;
    const stop = clearWhenAway(app, () => DEFAULT_LOCK, () => now);
    app.emit("background");
    now += minutes * 60_000;
    app.emit("active");
    stop();
  };
  const lock = () => {
    const stop = clearWhenLocked({ subscribe: () => () => undefined, snapshot: () => ({ locked: true }) });
    stop();
  };
  for (const [name, clear] of [["away", () => away(5)], ["lock", lock], ["Clear or Reset", clearShared]] as const) {
    clearShared();
    const field = typedField("fluid", "weight", "73.4", AT);
    assert.equal(offerFor(tool("ebv"), "weight")?.fill, "73.4", name);
    clear();
    field.leave();
    assert.deepEqual(snapshot(), {}, `${name}: the blur keeps nothing`);
    // Typing again after the clear is a new entry, with its own time.
    field.key("73.45", AT + 60_000);
    field.leave();
    assert.deepEqual(snapshot().weight, { value: "73.45", unit: "kg", at: AT + 60_000 }, name);
  }
  // A clear counts even when nothing is kept: a fragment left by a deletion, then a clear, then the blur.
  clearShared();
  const field = typedField("fluid", "weight", "73.4", AT);
  field.key("73", AT);
  assert.deepEqual(snapshot(), {});
  clearShared();
  field.leave();
  assert.deepEqual(snapshot(), {}, "a clear of an empty slot still counts");
  // Away for less than the timeout: kept, and the blur keeps the time it was typed, not the time it was left.
  const soon = typedField("fluid", "weight", "73.4", AT);
  away(4);
  soon.leave();
  assert.equal(snapshot().weight?.at, AT);
  soon.key("73", AT + 1);
  soon.leave();
  assert.deepEqual(snapshot().weight, { value: "73", unit: "kg", at: AT + 1 }, "a deletion left so is kept, from its last key");
  clearShared();
});

test("S-225: a chip's tap or a choice ends editing, so the blur after it shares nothing", () => {
  const panel = read("features", "ToolPanel.tsx").replace(/\s+/g, " ");
  // Every change ends editing (a chip's fill is change itself, pinned above); only a keystroke starts it again.
  assert.match(panel, /const change = \(key: string, value: string\) => \{ setEditing\(null\);/);
  assert.match(panel, /onChange=\{\(v\) => \{ change\(f\.id, v\); [^]*?setEditing\(\{ id: f\.id, \.\.\.typedNow\(\) \}\);/);
  assert.equal((panel.match(/setEditing\(\{/g) ?? []).length, 1);
});

test("S-225: the same value typed or chosen again in the same tool takes the new time", () => {
  clearShared();
  const later = AT + 6 * 60 * 60_000;
  share(tool("qtc"), "sex", "Female", AT);
  share(tool("qtc"), "sex", "Female", later);
  assert.equal(snapshot().sex?.at, later);
  typedField("mac-age", "age", "5", AT);
  typedField("mac-age", "age", "5", later);
  assert.equal(snapshot().age?.at, later);
  clearShared();
});

test("S-226: erasing the phone forgets the kept values, even when a store fails", async () => {
  const keys = { getAllKeys: async () => [], multiRemove: async () => undefined };
  share(tool("fluid"), "weight", "73.4", AT);
  await erasePhoneData({ stores: [], keys, notifications: null });
  assert.deepEqual(snapshot(), {});
  share(tool("fluid"), "weight", "73.4", AT);
  const broken = { startFresh: async () => Promise.reject(new Error("unavailable")) };
  await assert.rejects(erasePhoneData({ stores: [broken], keys, notifications: null }));
  assert.deepEqual(snapshot(), {});
});

test("S-226: whenever the setting is not on, the kept values go, with no calculator open", async () => {
  const kv = new Map<string, string>();
  const store = new Store<{ shareToolValues?: "on" | "off" }>(
    { getItem: async (k) => kv.get(k) ?? null, setItem: async (k, v) => void kv.set(k, v) },
    "gas:test-preferences:v1",
    {},
    (v): v is { shareToolValues?: "on" | "off" } => !!v,
  );
  const stop = clearWhenOff(store);
  await store.update(() => ({ shareToolValues: "on" }));
  share(tool("fluid"), "weight", "73.4", AT);
  await store.update((p) => ({ ...p }));
  assert.equal(snapshot().weight?.value, "73.4", "kept while on, through other changes");
  await store.update(() => ({ shareToolValues: "off" }));
  assert.deepEqual(snapshot(), {}, "turned off");
  await store.update(() => ({ shareToolValues: "on" }));
  share(tool("fluid"), "weight", "73.4", AT);
  await store.startFresh();
  assert.deepEqual(snapshot(), {}, "a reset or an erase takes the setting back to absent, which is off");
  stop();
  assert.match(read("features", "AppLock.tsx"), /\nclearWhenOff\(preferencesStore\);\n/, "wired once, at load");
});

test("U4.8 fix (b): a chip names the day of a value not typed today; the spoken label says the same words", () => {
  const at = new Date(2026, 11, 20, 14, 14).getTime(); // Sun 20 Dec 2026, 2:14 PM local
  const sameDay = new Date(2026, 11, 20, 23, 59).getTime();
  const nextDay = new Date(2026, 11, 21, 0, 1).getTime();
  const twoDays = new Date(2026, 11, 22, 9, 0).getTime();
  const nextYear = new Date(2027, 0, 2, 9, 0).getTime();
  assert.equal(whenWords(at, sameDay), `2:14${NB}PM`);
  assert.equal(whenWords(at, nextDay), `yesterday 2:14${NB}PM`, "two minutes past midnight: yesterday");
  assert.equal(whenWords(at, twoDays), `Sun 20 Dec, 2:14${NB}PM`, "older: the day in words, as Today writes it");
  assert.equal(whenWords(at, nextYear), `Sun 20 Dec 2026, 2:14${NB}PM`, "another year names it");
  // Across a month end.
  assert.equal(whenWords(new Date(2026, 10, 30, 8, 5).getTime(), new Date(2026, 11, 1, 8, 0).getTime()), `yesterday 8:05${NB}AM`);
  clearShared();
  share(tool("fluid"), "weight", "73.4", at);
  share(tool("qtc"), "sex", "Male", at);
  const chip = offerFor(tool("ebv"), "weight", "", nextDay);
  assert.equal(chip?.label, `73.4${NB}kg${NB}· entered yesterday 2:14${NB}PM`);
  assert.equal(chip?.when, `entered yesterday 2:14${NB}PM`);
  assert.equal(offerFor(tool("ebv"), "weight", "", twoDays)?.label, `73.4${NB}kg${NB}· entered Sun 20 Dec, 2:14${NB}PM`);
  assert.equal(offerFor(tool("body"), "sex", "", nextDay)?.label, `Male${NB}· entered yesterday 2:14${NB}PM`);
  assert.equal(offerFor(tool("ebv"), "weight", "", sameDay)?.label, `73.4${NB}kg${NB}· entered 2:14${NB}PM`, "same day: time only");
  clearShared();
  // The chip draws value, unit and `when` as runs and speaks `label`: the same words (Chip's accessibilityLabel).
  const chips = read("features", "SharedValueChips.tsx").replace(/\s+/g, " ");
  assert.match(chips, /<Chip label=\{offer\.label\} runs=\{<ChipRuns offer=\{offer\} \/>\}/);
  assert.match(read("components", "ui", "Chip.tsx").replace(/\s+/g, " "), /accessibilityLabel=\{runs \? label : undefined\}/);
  assert.match(read("content", "sharedValues.ts"), /const when = `entered \$\{whenWords\(kept\.at, now\)\}`;/);
});

/** Every .ts and .tsx file under a folder. */
const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(n) ? [p] : [];
  });

test("U4.8: memory only, and never on a crisis page or a v1.0.0 screen", () => {
  const src = read("content", "sharedValues.ts");
  // Three leaf imports only, each importing nothing itself (fix a, fix b, nit: one rule for one fact).
  assert.deepEqual(
    [...src.matchAll(/^import [^\n]* from "([^"]+)";$/gm)].map((m) => m[1]),
    ["./appLock", "./weightBasis", "../utils/dayTitle"],
  );
  assert.equal((src.match(/^\s*import\b|require\(/gm) ?? []).length, 3, "no other import or require");
  for (const leaf of [["content", "appLock.ts"], ["content", "weightBasis.ts"], ["utils", "dayTitle.ts"]])
    assert.doesNotMatch(read(...leaf), /^\s*import\b|require\(/m, `${leaf.join("/")} imports nothing`);
  assert.doesNotMatch(
    src.replace(/\/\*\*[\s\S]*?\*\/|\/\/[^\n]*/g, ""),
    /AsyncStorage|SecureStore|localStorage|sessionStorage|workspace|console\.|fetch\(|XMLHttpRequest|setItem|Store</,
  );
  const crisis = read("app", "(tabs)", "or", "crisis", "[protocolId].tsx");
  assert.doesNotMatch(crisis, /sharedValues|SharedValueChip|ToolPanel/, "the dantrolene helper takes no shared value");
  for (const f of [...files(join(root, "app", "appstore")), ...files(join(root, "app", "(tabs)", "or", "crisis"))])
    assert.doesNotMatch(readFileSync(f, "utf8"), /sharedValues|SharedValueChip/, f);
});

test("U4.8 fix (hierarchy): Clear shared values is a small link in the first chip row, not a button of its own", () => {
  clearShared();
  share(tool("fluid"), "weight", "70", AT);
  share(tool("body"), "height", "170", AT);
  share(tool("qtc"), "sex", "Male", AT);
  // body draws its sex choice first, then weight and height: the link goes on the first row that is offered.
  assert.equal(firstOffered(true, tool("body"), {}), "sex");
  assert.equal(firstOffered(true, tool("body"), { sex: "male" }), "weight", "a choice already holding the value is skipped");
  assert.equal(firstOffered(true, tool("body"), { sex: "male", weight: "70", height: "170" }), null);
  assert.equal(firstOffered(false, tool("body"), {}), null, "nothing while the setting is off");
  assert.equal(firstOffered(true, tool("ebv"), {}), "weight");
  clearShared();
  const panel = read("features", "ToolPanel.tsx");
  assert.equal((panel.match(/clear=\{clearRow === [cf]\.id\}/g) ?? []).length, 2);
  assert.doesNotMatch(panel, /ClearSharedValues|title="Clear shared values"/, "no separate Clear button above Reset inputs");
  const chips = read("features", "SharedValueChips.tsx").replace(/\s+/g, " ");
  assert.match(chips, /Check against the chart <\/Txt> \{clear \? <ClearLink \/> : null\}/, "after Check against the chart");
});

test("U4.8 fix (typography): the chip's number is the numeral role, its unit lighter, its time muted; Chip speaks the label", () => {
  const chips = read("features", "SharedValueChips.tsx").replace(/\s+/g, " ");
  assert.match(chips, /numeric \? \{ \.\.\.textRoles\.numeral, color: t\.text \}/);
  assert.match(chips, /<Text style=\{\{ \.\.\.textRoles\.body, fontWeight: "400", color: t\.text \}\}>\{`\$\{NBSP\}\$\{offer\.unit\}`\}<\/Text>/);
  // Fix (AX5): the dot is held to what comes before it, so no wrapped line starts with an orphan "·".
  assert.match(chips, /<Text style=\{\{ \.\.\.textRoles\.body, color: t\.muted \}\}>\{`\$\{NBSP\}· \$\{offer\.when\}`\}<\/Text>/);
  const chip = read("components", "ui", "Chip.tsx").replace(/\s+/g, " ");
  assert.match(chip, /\{runs \?\? label\}<\/Text>/);
  assert.match(chip, /accessibilityLabel=\{runs \? label : undefined\}/, "the chip is still read as its whole label");
});

test("U4.8 fix (density): the Preferences helper is short; the full rule lives in Privacy", () => {
  const about = source("preferences").replace(/\s+/g, " ");
  const at = about.indexOf('label="Offer these values in other tools"');
  // C1.4 (T-C1.4), table procedure: the Txt here was written `size=\{13\}`; the same 13/19 text, now through the secondary role.
  const helper = about.slice(at).match(/<Txt muted role="secondary"> ([^<]*)<\/Txt>/)?.[1].trim() ?? "";
  assert.ok(helper.split(" ").length <= 20, `helper is ${helper.split(" ").length} words`);
  // One word for them, the label's (D-108): tools.
  assert.match(helper, /tools/);
  assert.doesNotMatch(helper, /calculators/, "one word for them: tools, as the label says");
  const privacy = about.slice(about.indexOf("<Heading>Privacy</Heading>"));
  assert.match(privacy, /Offer these values in other tools is off unless you turn it on\./);
  assert.match(privacy, /An age of 90 or more is never offered\./);
  assert.match(privacy, /Clear shared values/);
  // Fix (copy): both say what the code does after fix (a) and fix (b): never saved, cleared on lock, on close and
  // after the lock's timeout away (the setting's own minutes, even with the lock off), and the day when not today.
  assert.match(helper, /Never saved; cleared on lock, on close and after \{awayMinutes\} away\./);
  assert.match(privacy, /never saved or sent/);
  assert.match(privacy, /when Gas locks, when you come back after \{awayMinutes\}\{" "\} or more away from Gas \(the app lock’s timeout, even with the lock off\), and when Gas closes\./);
  assert.match(privacy, /with the time you typed it \(and the day, if not today\)/);
  assert.match(about, /const \{ data: lock \} = useStore\(appLockStore\); const awayMinutes = `\$\{lock\.timeoutMinutes\} minute\$\{lock\.timeoutMinutes === 1 \? "" : "s"\}`;/);
});
