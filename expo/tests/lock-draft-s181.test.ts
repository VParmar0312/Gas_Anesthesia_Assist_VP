// S-181: a main site or usual attending typed in Preferences survives the app lock. The drafts live in SettingsForm,
// outside <Private>, and what is typed but not saved is saved as the lock or the background cover hides the fields
// (features/useSaveBeforeLock.ts). Review fix: only a field typed in since its last save is saved that way, and never
// over a reset, a restore or the C-08 erase made since (services/store.ts `recoveries`). There is no render harness
// (no react-test-renderer), so the lock and unlock run on the real LockSession and a real Store, with a model of the
// hook and of <Private>, and the wiring is pinned in the source. Synthetic names only. The real lock, background and
// kill on a phone are on the owner's phone list.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_LOCK } from "../content/appLock";
import { homeDraftsToSave, homeName, markTyped, type HomeKey, type HomeTyped } from "../content/onboarding";
import { LockSession } from "../services/lockSession";
import { Store, type KeyValue } from "../services/store";
import { fileText } from "./helpers/source";

const flat = (s: string) => s.replace(/\s+/g, " ");

test("S-181: homeDraftsToSave names only the fields typed in since their save, with the store as it was then", () => {
  const stored = { homeSite: "Synthetic General", homeAttending: "Dr Test" };
  const site = markTyped({}, "homeSite", stored, 0);
  assert.deepEqual(site, { homeSite: { from: "Synthetic General", recoveries: 0 } });
  // Later keystrokes keep the first mark.
  assert.equal(markTyped(site, "homeSite", { homeSite: "other" }, 3), site);
  const both = markTyped(site, "homeAttending", {}, 0);
  assert.deepEqual(both.homeAttending, { from: "", recoveries: 0 });

  // Not typed in: nothing, whatever the draft (a stale draft never writes).
  assert.deepEqual(homeDraftsToSave({ homeSite: "Synthetic Children's", homeAttending: "" }, stored, {}, 0), []);
  assert.deepEqual(homeDraftsToSave({ homeSite: "Old Site", homeAttending: "Dr Old" }, {}, {}, 1), []);
  // Typed, but back to the stored value (or only spaces added): nothing to write.
  assert.deepEqual(homeDraftsToSave({ homeSite: "Synthetic General  ", homeAttending: "Dr Test" }, stored, site, 0), []);
  // Typed: an edit, a cleared field.
  assert.deepEqual(homeDraftsToSave({ homeSite: "Synthetic Children's", homeAttending: "Dr Test" }, stored, site, 0), [
    "homeSite",
  ]);
  const all = markTyped(site, "homeAttending", stored, 0);
  assert.deepEqual(homeDraftsToSave({ homeSite: "", homeAttending: "" }, stored, all, 0), ["homeSite", "homeAttending"]);
  // Typed where nothing was stored.
  const fresh = markTyped({}, "homeAttending", {}, 0);
  assert.deepEqual(homeDraftsToSave({ homeSite: "", homeAttending: "Dr Example" }, {}, fresh, 0), ["homeAttending"]);
  // A reset, a restore or an erase since the typing began (one more recovery): nothing, even where the value matches.
  assert.deepEqual(homeDraftsToSave({ homeSite: "", homeAttending: "Dr Example" }, {}, fresh, 1), []);
  // The stored value changed since the typing began (another screen, a restore): nothing.
  assert.deepEqual(homeDraftsToSave({ homeSite: "Synthetic Children's", homeAttending: "" }, { homeSite: "Elsewhere" }, site, 0), []);
  // A name homeName refuses is still named, so its refusal shows (and nothing is stored: saveHome returns first).
  assert.deepEqual(homeDraftsToSave({ homeSite: "MRN 12345678", homeAttending: "Dr Test" }, stored, site, 0), ["homeSite"]);
  assert.match(homeName("MRN 12345678").problem ?? "", /looks like patient information/);
});

type Prefs = { role: string; homeSite?: string; homeAttending?: string };
const isPrefs = (v: unknown): v is Prefs => !!v && typeof (v as Prefs).role === "string";

/** In-memory storage that records every write, so "writes nothing" is checked on the storage, not only the store. */
function memory(): KeyValue & { map: Map<string, string>; writes: string[] } {
  const map = new Map<string, string>();
  const writes: string[] = [];
  return {
    map,
    writes,
    async getItem(k) {
      return map.get(k) ?? null;
    },
    async setItem(k, v) {
      writes.push(k);
      map.set(k, v);
    },
  };
}

/**
 * The phone: the real lock session, a real preferences Store, and a model of SettingsForm (its drafts, the typed marks,
 * the setters and saveHome as in about.tsx), <Private> and useSaveBeforeLock.
 */
async function phone(initial: Partial<Prefs> = { homeSite: "Synthetic General" }) {
  const session = new LockSession(true);
  session.start({ ...DEFAULT_LOCK }, true);
  session.disable(); // unlocked at start, as after the first Face ID
  const kv = memory();
  const store = new Store<Prefs>(kv, "prefs", { role: "resident" }, isPrefs);
  await store.update((v) => ({ ...v, ...initial }));
  const refusals: string[] = [];
  const pending: Promise<void>[] = [];
  // SettingsForm state (about.tsx useState): outside <Private>, so the lock does not reset it. Set once, at mount.
  const p0 = store.snapshot().data;
  const drafts: Record<HomeKey, string> = { homeSite: p0.homeSite ?? "", homeAttending: p0.homeAttending ?? "" };
  let typed: HomeTyped = {};
  const type = (key: HomeKey, text: string) => {
    typed = markTyped(typed, key, store.snapshot().data, store.recoveries);
    drafts[key] = text;
  };
  const saveHome = (key: HomeKey, raw: string) => {
    typed = { ...typed, [key]: undefined };
    const kept = homeName(raw);
    if (kept.problem) return refusals.push(key);
    pending.push(store.update((v) => ({ ...v, [key]: kept.value })));
  };
  // useSaveBeforeLock: flush on the rising edge of locked || hidden.
  let flushes = 0;
  const covered = () => session.snapshot().locked || session.snapshot().hidden;
  let was = covered();
  session.subscribe(() => {
    const now = covered();
    if (now && !was) {
      flushes++;
      for (const key of homeDraftsToSave(drafts, store.snapshot().data, typed, store.recoveries))
        saveHome(key, drafts[key]);
    }
    was = now;
  });
  // <Private fallback={null}>: the fields, or nothing while locked.
  const render = () => (session.snapshot().locked ? null : { ...drafts });
  const settle = () => Promise.all(pending);
  const stored = () => store.snapshot().data;
  return { session, store, kv, drafts, type, saveHome, refusals, render, settle, stored, flushes: () => flushes };
}

test("S-181: a draft typed in Main site is saved as Gas goes to the background, hidden while locked, and there after unlock", async () => {
  const p = await phone();
  p.type("homeSite", "Synthetic Children's"); // typed, field still focused, no blur
  assert.equal(p.stored().homeSite, "Synthetic General", "not saved before the lock");
  p.session.onAppState("inactive", DEFAULT_LOCK, 0);
  p.session.onAppState("background", DEFAULT_LOCK, 0);
  await p.settle();
  assert.equal(p.flushes(), 1, "one save as the cover rises");
  assert.equal(p.stored().homeSite, "Synthetic Children's", "saved before the cover, so an end in the background keeps it");
  assert.match(p.kv.map.get("prefs") ?? "", /Synthetic Children's/, "on the storage, not only in memory");
  // Back after the timeout: locked, and nothing of the draft is drawn.
  p.session.onAppState("active", DEFAULT_LOCK, 6 * 60_000);
  assert.equal(p.session.snapshot().locked, true);
  assert.equal(p.render(), null, "nothing of the draft while locked");
  assert.equal(p.flushes(), 1, "hidden to locked is not a second rising edge");
  // Unlock: the fields come back with the draft.
  assert.equal(await p.session.authenticate("unlock", async () => true), true);
  assert.deepEqual(p.render(), { homeSite: "Synthetic Children's", homeAttending: "" });
  // Saved once: the next cover writes nothing more.
  const writes = p.kv.writes.length;
  p.session.onAppState("background", DEFAULT_LOCK, 7 * 60_000);
  await p.settle();
  assert.equal(p.kv.writes.length, writes);
});

test("S-181: a refused name is not saved by the lock; its refusal is waiting after unlock", async () => {
  const p = await phone();
  p.type("homeAttending", "pt Smith");
  p.session.onAppState("background", DEFAULT_LOCK, 0);
  await p.settle();
  assert.deepEqual(p.refusals, ["homeAttending"]);
  assert.equal(p.stored().homeAttending, undefined, "nothing stored");
  assert.equal(p.stored().homeSite, "Synthetic General", "the untouched field is not rewritten");
});

test("S-181 review fix: after a reset or an erase (startFresh), the lock and the background write nothing", async () => {
  // Preferences open with the stored names as drafts; Account is pushed above it and the phone is erased.
  const p = await phone({ homeSite: "Synthetic General", homeAttending: "Dr Test" });
  await p.store.startFresh();
  for (const k of [...p.kv.map.keys()]) p.kv.map.delete(k); // erasePhoneData removes every Gas key after startFresh
  const writes = p.kv.writes.length;
  p.session.onAppState("background", DEFAULT_LOCK, 0);
  p.session.onAppState("active", DEFAULT_LOCK, 6 * 60_000);
  await p.settle();
  assert.equal(p.flushes(), 1);
  assert.equal(p.kv.writes.length, writes, "no write after the erase");
  assert.equal(p.kv.map.size, 0, "the phone stays erased");
  assert.deepEqual(p.stored(), { role: "resident" });
});

test("S-181 review fix: typed before a reset, a restore or an erase, the draft is not saved over it", async () => {
  // Typed where nothing was stored (so the stored value is the same before and after), then reset.
  const blank = await phone({});
  blank.type("homeSite", "Synthetic Children's");
  await blank.store.startFresh();
  const before = blank.kv.writes.length;
  blank.session.onAppState("background", DEFAULT_LOCK, 0);
  await blank.settle();
  assert.equal(blank.kv.writes.length, before, "nothing written over the reset");
  assert.equal(blank.stored().homeSite, undefined);

  // Typed, then "Restore previous preferences".
  const restored = await phone({ homeSite: "Synthetic General" });
  await restored.store.update((v) => ({ ...v, homeAttending: "Dr Test" })); // keeps a previous copy with the same site
  restored.type("homeSite", "Synthetic Children's");
  await restored.store.recoverPrevious();
  restored.session.onAppState("background", DEFAULT_LOCK, 0);
  await restored.settle();
  assert.equal(restored.stored().homeSite, "Synthetic General", "the restored value stays");
  assert.equal(restored.stored().homeAttending, undefined);

  // Saved on blur, then reset: the old draft does not come back on the next cover.
  const saved = await phone({});
  saved.type("homeSite", "Synthetic Children's");
  saved.saveHome("homeSite", "Synthetic Children's");
  await saved.settle();
  await saved.store.startFresh();
  saved.session.onAppState("background", DEFAULT_LOCK, 0);
  await saved.settle();
  assert.equal(saved.stored().homeSite, undefined);
});

test("S-181: the store counts each recovery (startFresh, recoverWith, recoverPrevious), and an ordinary write does not", async () => {
  const kv = memory();
  const store = new Store<Prefs>(kv, "prefs", { role: "resident" }, isPrefs);
  await store.update((v) => ({ ...v, homeSite: "A" }));
  await store.update((v) => ({ ...v, homeSite: "B" }));
  assert.equal(store.recoveries, 0);
  await store.recoverPrevious();
  assert.equal(store.recoveries, 1);
  await store.startFresh();
  assert.equal(store.recoveries, 2);
  await store.recoverWith({ role: "attending" });
  assert.equal(store.recoveries, 3);
});

test("S-181: useSaveBeforeLock flushes once on the rising edge of locked || hidden and renders nothing", () => {
  const hook = flat(fileText("features/useSaveBeforeLock.ts"));
  assert.match(hook, /import \{ useLock \} from "\.\/AppLock";/);
  assert.match(hook, /export function useSaveBeforeLock\(flush: \(\) => void\): void \{/);
  assert.match(hook, /const \{ locked, hidden \} = useLock\(\); const covered = locked \|\| hidden;/);
  // The latest flush, kept current after each render (AppLock.tsx's settingRef pattern).
  assert.match(hook, /const flushRef = React\.useRef\(flush\); React\.useLayoutEffect\(\(\) => \{ flushRef\.current = flush; \}\);/);
  assert.match(
    hook,
    /React\.useEffect\(\(\) => \{ if \(covered && !wasCovered\.current\) flushRef\.current\(\); wasCovered\.current = covered; \}, \[covered\]\);/,
  );
  assert.doesNotMatch(hook, /\breturn\b/, "returns and renders nothing");
  // <Private> draws its fallback while locked (the model above relies on it).
  assert.match(flat(fileText("features/AppLock.tsx")), /const \{ locked \} = useLock\(\); return <>\{locked \? fallback : children\}<\/>;/);
});

test("S-181: Preferences saves only typed drafts before the lock, from SettingsForm, with the fields still inside <Private>", () => {
  const about = fileText("app/(tabs)/today/about.tsx");
  const prefs = flat(about);
  // The S-173 import stays as pinned; the hook comes from its own file.
  assert.match(prefs, /import \{ AppLockSettings, Private \} from "\.\.\/\.\.\/\.\.\/features\/AppLock";/);
  assert.match(prefs, /import \{ useSaveBeforeLock \} from "\.\.\/\.\.\/\.\.\/features\/useSaveBeforeLock";/);
  assert.match(
    prefs,
    /import \{ homeDraftsToSave, homeName, markTyped, type HomeKey, type HomeTyped, withTrainingDepth \} from "\.\.\/\.\.\/\.\.\/content\/onboarding";/,
  );
  const form = prefs.slice(prefs.indexOf("function SettingsForm()"), prefs.indexOf("export default function Settings()"));
  // The drafts are SettingsForm state, above the <Private> block, so unlocking draws them again.
  assert.ok(form.indexOf('[homeSite, setSiteDraft] = useState(p.homeSite ?? "")') >= 0);
  assert.ok(form.indexOf('[homeAttending, setAttendingDraft] = useState(p.homeAttending ?? "")') >= 0);
  assert.ok(form.indexOf("useState(p.homeSite") < form.indexOf("<Private fallback={null}>"));
  // Each keystroke marks its field (from the store as it is, with its recovery count); saveHome clears the mark first.
  assert.match(
    form,
    /const typed = React\.useRef<HomeTyped>\(\{\}\); const typing = \(key: HomeKey\) => \{ typed\.current = markTyped\(typed\.current, key, preferencesStore\.snapshot\(\)\.data, preferencesStore\.recoveries\); \};/,
  );
  assert.match(form, /const setHomeSite = \(v: string\) => \{ typing\("homeSite"\); setSiteDraft\(v\); \};/);
  assert.match(form, /const setHomeAttending = \(v: string\) => \{ typing\("homeAttending"\); setAttendingDraft\(v\); \};/);
  assert.match(
    form,
    /const saveHome = \(key: "homeSite" \| "homeAttending", raw: string\) => \{ typed\.current = \{ \.\.\.typed\.current, \[key\]: undefined \}; const kept = homeName\(raw\);/,
  );
  // The fields still set their drafts through those setters (the first-run-sheet pin is unchanged).
  assert.match(form, /<Field label="Main site" value=\{homeSite\} onChange=\{setHomeSite\}/);
  assert.match(form, /<Field label="Usual attending" value=\{homeAttending\} onChange=\{setHomeAttending\}/);
  assert.equal((form.match(/setSiteDraft\(/g) ?? []).length, 1, "the site draft changes only through setHomeSite");
  assert.equal((form.match(/setAttendingDraft\(/g) ?? []).length, 1, "the attending draft changes only through setHomeAttending");
  // The hook: once, at the top level of SettingsForm, after saveHome, with the store as it is now.
  assert.equal((prefs.match(/useSaveBeforeLock\(/g) ?? []).length, 1, "called once");
  const call = form.indexOf("useSaveBeforeLock(");
  assert.ok(call > form.indexOf("const saveHome = "), "after saveHome");
  assert.ok(call < form.indexOf("return ( <Screen"), "before the return, at the top level of SettingsForm");
  assert.match(
    form,
    /useSaveBeforeLock\(\(\) => \{ const drafts = \{ homeSite, homeAttending \}; const stored = preferencesStore\.snapshot\(\)\.data; for \(const key of homeDraftsToSave\(drafts, stored, typed\.current, preferencesStore\.recoveries\)\) saveHome\(key, drafts\[key\]\); \}\);/,
  );
  // Both fields stay inside their own <Private> block (as tests/lock-undo-counts-s173.test.ts; S-514 added one above).
  const home = form.indexOf('<Private fallback={null}> <Field label="Main site"');
  assert.ok(home > 0);
  const inside = form.slice(home, form.indexOf("</Private>", home));
  assert.equal((inside.match(/value=\{home(Site|Attending)\}/g) ?? []).length, 2);
  // The store adds one recovery as each recovery publishes, so a mark made before it no longer matches.
  const store = flat(fileText("services/store.ts"));
  assert.match(store, /this\.valid = true; this\.recoveries\+\+; this\.publish\(next\);/);
  assert.match(store, /this\.valid = true; this\.recoveries\+\+; this\.publish\(parsed\.data\);/);
});
