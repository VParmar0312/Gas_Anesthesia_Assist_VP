// S-499 (B-14b): with Gas locked, Preferences gives out, adds and replaces nothing, and the app lock changes only after Face
// ID or the passcode, in Recovery too. The screens' own code; synthetic data.
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_LOCK, type LockSetting } from "../content/appLock";
import { row } from "./helpers/cases";
import { Disk } from "./helpers/iosStorage";
import { appStores, button, press, screen } from "./helpers/screen";

const OFF: LockSetting = { enabled: false, timeoutMinutes: 5 };
type Data = ReturnType<typeof appStores>["data"];
async function open(t: TestContext) {
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  return data;
}
/** features/AppLock.tsx on a phone; `passes`: what Face ID answers, counted. */
function appLock(data: Data, passes: boolean) {
  const asked = { n: 0 };
  const faceId = {
    SecurityLevel: { NONE: 0 },
    getEnrolledLevelAsync: async () => 3,
    authenticateAsync: async () => ({ success: (asked.n++, passes), error: "user_cancel" }),
  };
  const router = { useIsFocused: () => true, useRouter: () => ({}), useSegments: () => [] };
  const lock = screen("features/AppLock.tsx", data, { "expo-local-authentication": faceId, "expo-router": router }, true);
  /** As the root layout does at launch. */
  const start = async () => {
    lock.draw("useAppLock");
    await new Promise(setImmediate);
  };
  return { module: lock.module, asked, start };
}
/** Preferences, with what `lock.locked` says at each draw. */
const preferences = (data: Data, lock: { locked: boolean }, more: Record<string, object> = {}) =>
  screen("app/(tabs)/today/about.tsx", data, {
    "features/AppLock": {
      Private: ({ children, fallback = { type: "UnlockCard", props: {} } }: any) => (lock.locked ? fallback : children),
      AppLockSettings: "AppLockSettings",
    },
    "features/Recovery": { __esModule: true, default: "Recovery" },
    "expo-router": { useLocalSearchParams: () => ({}), useRouter: () => ({}) },
    "features/useSaveBeforeLock": { useSaveBeforeLock: () => {} },
    "features/useAccount": { useAccount: () => ({}) },
    "services/useServiceDay": { useLocalDay: () => "2026-12-23" },
    ...more,
  });
const titles = (tree: { props: Record<string, any> }[]) => tree.map((n) => n.props.title).filter(Boolean) as string[];

test("S-499: Preferences draws no export, backup, restore, import or recovery while locked, and all of them unlocked", async (t) => {
  const data = await open(t);
  await data.acgmeCaseStore.update(() => [row("G-AAAA2")]);
  const shown = (locked: boolean) => preferences(data, { locked }).draw();
  const own = /export|back up|backup|restore|recover|raw/i;
  const unlocked = shown(false), locked = shown(true);
  assert.ok(titles(unlocked).filter((x) => own.test(x)).length >= 9, titles(unlocked).join(" | "));
  assert.ok(unlocked.some((n) => n.type === "Recovery"));
  assert.deepEqual(titles(locked).filter((x) => own.test(x)), ["Data: export, backup, import, recovery"]);
  assert.ok(!locked.some((n) => n.type === "Recovery"));
  assert.ok(locked.some((n) => n.type === "UnlockCard"), "with a way to unlock");
});

test("S-499: a restore that fails after Gas has locked still says why, locked and after unlock", async (t) => {
  const data = await open(t);
  const lock = { locked: false };
  const prefs = preferences(data, lock);
  const field = prefs.draw().find((n) => n.props.label === "Backup JSON")!;
  field.props.onChange("not a backup");
  const { action, onError } = button(prefs.draw(), "Check and restore");
  lock.locked = true;
  // As AsyncButton does (components/ui/Appear.tsx); the button itself is no longer drawn.
  onError("");
  await action().catch((e: Error) => onError(e.message));
  const said = () => prefs.draw().filter((n) => n.type === "Revealed").map((n) => n.props.say);
  assert.equal(said().length, 1);
  assert.match(said()[0], /not a Gas backup file/);
  lock.locked = false;
  assert.equal(said().length, 1);
  assert.equal(typeof button(prefs.draw(), "Choose a backup file").onError, "function");
});

test("S-499: Restore previous and Reset of the app lock ask first; a refusal leaves the lock as it was", async (t) => {
  const strict: LockSetting = { enabled: true, timeoutMinutes: 1 };
  for (const [title, becomes] of [["Restore previous app lock", OFF], ["Reset app lock", DEFAULT_LOCK]] as const)
    for (const passes of [false, true]) {
      const data = await open(t);
      const { module, asked, start } = appLock(data, passes);
      await data.appLockStore.update(() => OFF);
      await data.appLockStore.update(() => strict);
      const recovery = screen("features/Recovery.tsx", data, { "features/AppLock": module });
      press(recovery.draw(), title);
      const go = async () => press(recovery.draw(), "Confirm recovery action");
      await assert.rejects(go, /Face ID or the passcode did not pass/, "not before the lock has started");
      await start();
      if (passes) await go();
      else await assert.rejects(go, /Face ID or the passcode did not pass/);
      assert.deepEqual([asked.n, data.appLockStore.snapshot().data], [1, passes ? becomes : strict]);
    }
});

test("S-499: another store in Recovery asks nothing", async (t) => {
  const data = await open(t);
  const { module, asked } = appLock(data, false);
  const recovery = screen("features/Recovery.tsx", data, { "features/AppLock": module });
  press(recovery.draw(), "Reset preferences");
  await button(recovery.draw(), "Confirm recovery action").action();
  assert.equal(asked.n, 0);
  assert.deepEqual(data.appLockStore.snapshot().data, DEFAULT_LOCK);
});
