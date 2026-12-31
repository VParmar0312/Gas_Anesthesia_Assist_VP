/**
 * S-596: every page that saves, tapped on a phone that refuses every save. The page says so in words: the storage notice
 * (features/StoreHealth.tsx), an error notice, its message, or the button's own notice. A tree of what is drawn, not a
 * layout: that a sheet covers a notice is not seen here (the first-run sheet has a test in refused-saves-s595).
 * Left silent, as no work of the resident's is in them: the page opened last (recordRecent), a case marked as in the room
 * (markRoom) and which sections of a reference were open. Synthetic data only.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { startingTotals } from "../content/acgme/startingTotals";
import { cardId } from "../content/attendingCard";
import { savePref } from "../content/attendingPrefs";
import { addMyChecklist } from "../content/caseWorkspace";
import { newChecklist } from "../content/myChecklists";
import { thirteenBlocks } from "../content/rotations";
import * as undoDelete from "../features/case/undoDelete";
import { NOT_SAVED } from "../services/store";
import { bin, filed, page, row } from "./helpers/cases";
import { Disk } from "./helpers/iosStorage";
import { appStores, DRAWN, screen, textIn } from "./helpers/screen";

const ROOT = join(__dirname, ".."), TODAY = "2026-12-23", now = new Date(2026, 11, 23, 12);
const files = (dir: string) =>
  readdirSync(join(ROOT, dir), { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile() && /\.tsx?$/.test(f.name))
    .map((f) => join(f.parentPath, f.name).slice(ROOT.length + 1))
    .sort();

/** Every page of app/ that saves: what it is opened with, and taps that end in a save, one for each kind of control on it. */
const MH = { protocolId: "malignant-hyperthermia" };
const NOTES = "Field.onChange: Notes for this case (no patient identifiers)";
const CASE = [
  "TodoItem.onToggle: Suction",
  "Button.onPress: Edit list: Other > Choice.onChange: Edits to lines from “List my-1”",
  "Button.onPress: Edit list: Other > Button.onPress: Delete “Suction”",
  "Button.onPress: Edit list: Other > Button.onPress: Move down: Suction",
  "Row.onPress: Checklist depth > Choice.onChange: Checklist depth",
  "Row.onPress: History and delete > Button.onPress: Undo: +3 items from “List my-1”",
  `Row.onPress: Plan and notes > ${NOTES} > AsyncButton.action: Save notes`,
  "Button.onPress: Case done · log it > AsyncButton.action: Log case",
];
const STAR = "PressableScale.onPress: Save favorite";
const ALLOW = "AsyncButton.action: Allow suggestions";
const PAGES: [file: string, params: object, taps: string[]][] = [
  ["(tabs)/today/index", {}, ["Button.onPress: Skip", "Row.onPress: Log cases fast"]],
  ["(tabs)/today/about", {}, ["Choice.onChange: Appearance", "Field.onBlur: Main site", "AsyncButton.action: Save local notes", "AsyncButton.action: Allow"]],
  ["(tabs)/today/preflight", {}, ["Check.onPress: Checkout documented", "AsyncButton.action: Start new preparation session > AsyncButton.action: Confirm new session"]],
  ["(tabs)/today/pediatric-setup", {}, ["Button.onPress: Start new pediatric session > AsyncButton.action: Confirm new pediatric session"]],
  ["(tabs)/or/index", {}, [...CASE, "PressableScale.onPress: Display > Choice.onChange: Glove mode", "PressableScale.onPress: Display > Choice.onChange: OR-dim"]],
  ["(tabs)/or/crisis/[protocolId]", MH, ["Check.onPress: Action acknowledged (clinical reassessment still required)", "Button.onPress: Start new event > AsyncButton.action: Confirm start event"]],
  ["(tabs)/log/index", {}, ["Button.onPress: Fix my year", "Button.onPress: Save the last case as a template", "AsyncButton.action: Not now, back up later", "Row.onPress: Logged (3) > Button.onPress: Delete G-AAAA5", "Row.onPress: Same as last case · General · 12 to <65 years · ASA 2 > Button.onPress: Save case"]],
  ["(tabs)/log/rotations", {}, ["AsyncButton.action: Add 13 blocks", "Field.onChange: Name > AsyncButton.action: Add rotation", "Row.onPress: Block 6 > Choice.onChange: Service", "Row.onPress: Block 6 > AsyncButton.action: Remove Block 6"]],
  ["(tabs)/library/index", {}, ["AsyncButton.action: Clear recent searches"]],
  ["library/[id]", { id: "setup-lap-chole" }, ["PressableScale.onPress: Remove favorite"]],
  ["library/[id]", { id: "drug-10" }, [STAR]],
  ["library/[id]", { id: "labs" }, [STAR]],
  ["library/[id]", { id: "abg" }, [STAR]],
  ["library/[id]", { id: "anticoag" }, [STAR]],
  ["tool/[id]", { id: "blood" }, [STAR, "Button.onPress: Add to case · your case"]],
  ["attending/[id]", { id: cardId("Attending A") }, ["Field.onChange: Add a preference > AsyncButton.action: Save preference", "Row.onPress: Art line early > Field.onChange: Preference > AsyncButton.action: Save change", "Row.onPress: Art line early > AsyncButton.action: Remove: Art line early"]],
  ["board", { manage: "1" }, ["Choice.onChange: ASA", "AsyncButton.action: Move to Plan"]],
  ["capture", {}, ["Field.onChange: Note or board > AsyncButton.action: Build case", `Field.onChange: Note or board > Button.onPress: Suggestions: Off > ${ALLOW}`]],
  ["case-plan", { id: "p3" }, [ALLOW, "AsyncButton.action: Save the plan", "AsyncButton.action: Remove .abc"]],
  ["case/[id]", { id: "p1" }, ["Row.onPress: Add the room setup"]],
  ["case/[id]", { id: "p3" }, CASE],
  ["catalogue", {}, ["Check.onPress: orDim"]],
  ["file/[id]", { id: "G-AAAA9" }, ["AsyncButton.action: Already on ACGME"]],
  ["my-checklists/[id]", { id: "my-1" }, ["Check.onPress: Suction", "Panel.onToggle: Before", "Button.onPress: Collapse all", "Button.onPress: Edit list > Button.onPress: Move down: Suction", "Button.onPress: Edit list > Button.onPress: Remove: Suction", "Button.onPress: Edit list > Button.onPress: Move phase down: Before", "Button.onPress: Edit list > Button.onPress: Edit: Suction > Field.onChange: Item text > AsyncButton.action: Save item", "Button.onPress: Edit list > Button.onPress: Rename phase: Before > Field.onChange: Phase name > AsyncButton.action: Save phase name", "Button.onPress: Versions (0) > Field.onChange: For attending > AsyncButton.action: Make version", "AsyncButton.action: Delete this checklist"]],
  ["my-checklists/index", {}, ["Button.onPress: New checklist > AsyncButton.action: Create checklist"]],
  ["paste-plan", { text: "lap chole 45F GETA asa 2" }, [ALLOW, "Button.onPress: Check for identifiers > Button.onPress: Use this text > AsyncButton.action: Just log it"]],
];

const none = () => {};
/** Any word is there; one with a capital is a part's name. */
const stub = (more: object): any =>
  new Proxy(more, { get: (o: any, k) => (k in o ? o[k] : k === "__esModule" ? true : typeof k === "string" && /^[A-Z]/.test(k) ? k : () => undefined) });
const colours: any = new Proxy({}, { get: (_, k) => (typeof k === "string" ? colours : undefined) });
const sub = () => ({ remove: none });
const run = () => ({ start: (done?: (x: object) => void) => done?.({ finished: true }), stop: none });
const features = Object.fromEntries(
  files("features")
    .filter((f) => !/\/use[A-Z]\w+\.tsx?$|\.(ios|web)\./.test(f))
    .map((f) => [f.replace(/\.tsx?$/, ""), DRAWN]),
);
const list = (id: string) => newChecklist(`List ${id}`, "Before:\nSuction\nMachine check\nAfter:\nWarm", id, now).list;

type Data = Parameters<typeof screen>[1];
/** Everything under features/ is drawn; the kit, the packages and the phone are names. */
const modules = (params: object, data: Data) => ({
  ...features,
  "features/AppLock": stub({ useLock: () => ({ locked: false }), Private: ({ children }: any) => children, lockedNow: () => false, afterCheck: (f: () => void) => f() }),
  "features/StoreHealth": { StoreHealth: "StoreHealth", CaseNotHere: "CaseNotHere" },
  "features/case/saveCase": {
    markRoom: async () => {},
    saveCase: (id: string, f: (x: any) => any) => data.workspaceStore.update((v) => v.map((x) => (x.id === id ? f(x) : x))),
  },
  "features/useAccount": { useAccount: () => ({ loaded: true, available: false }) },
  "components/ui": stub({
    useTheme: () => colours, useRoleStyle: () => ({}), useRoleProps: () => ({}), roleProps: () => ({}), iconNames: [], spotNames: [], iconMap: {},
    useDoseRoom: (numberSize: number, unitSize = 16) => ({ line: 235, numberSize, unitSize, scale: 1 }),
    useRevealInScreen: () => none, useScreenPlace: () => ({ toTop: none, fits: () => true }),
  }),
  "components/flow": stub({ provenanceNames: [], provenance: {} }),
  "react-native-safe-area-context": stub({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }),
  "expo-constants": { __esModule: true, default: { expoConfig: { version: "2.0.0", extra: { buildProfile: "testflight" } } } },
  "expo-router": stub({
    useLocalSearchParams: () => params, usePathname: () => "/x", useIsFocused: () => true, useSegments: () => [],
    useRouter: () => ({ push: none, replace: none, back: none, canGoBack: () => true, setParams: none, navigate: none, dismissTo: none }),
    useNavigation: () => ({ addListener: () => none, setOptions: none, getState: none, getParent: none, isFocused: () => true }),
  }),
  "react-native": stub({
    AccessibilityInfo: { announceForAccessibility: none, isReduceMotionEnabled: async () => false, isScreenReaderEnabled: async () => false, addEventListener: sub, setAccessibilityFocus: none },
    AppState: { currentState: "active", addEventListener: sub },
    Animated: { View: "Animated.View", Text: "Animated.Text", Value: class { setValue = none; interpolate = none; stopAnimation = none; }, timing: run, spring: run, parallel: run, sequence: run },
    // Every question is answered with its last button, the one that goes on.
    Alert: { alert: (_: string, __: string, buttons: any[]) => buttons?.at(-1)?.onPress?.() },
    Dimensions: { get: () => ({ width: 375, height: 667 }) },
    Keyboard: { dismiss: none, metrics: none, addListener: sub },
    LayoutAnimation: { configureNext: none, create: none, Types: {}, Properties: {} },
    Linking: { openURL: async () => {}, addEventListener: sub, getInitialURL: async () => null },
    PixelRatio: { getFontScale: () => 1 },
    Platform: { OS: "ios", select: (o: any) => o.ios ?? o.default },
    StyleSheet: { create: (x: unknown) => x, flatten: (x: unknown) => x, hairlineWidth: 1 },
    useWindowDimensions: () => ({ width: 375, height: 667, fontScale: 1 }), useColorScheme: () => "light",
  }),
});

const named = (n: any) => String(n.props.label ?? n.props.accessibilityLabel ?? n.props.title ?? n.props.message ?? n.props.text ?? "");
/** What the control is given: another option than the one chosen, or words its field takes. */
const given = (n: any, prop: string) => {
  const { label = "", options, value, open } = n.props;
  if (prop === "onToggle") return !open;
  if (Array.isArray(options)) {
    const values = options.map((x: any) => (typeof x === "object" ? (x.value ?? x.id) : x));
    return values.find((x: unknown) => x !== value) ?? values[0];
  }
  // S-841: a rotation's name does not take a patient's age.
  if (label === "Name") return "Cardiac at Children's Hospital";
  return prop === "onChange" ? "Suction ready for lap chole 45F GA" : label;
};
const settle = async (n = 30) => {
  for (let i = 0; i < n; i++) await new Promise(setImmediate);
};

async function filledPhone(t: TestContext): Promise<Disk> {
  const { data: d, raw } = appStores(t, new Disk());
  await Promise.all(d.allStores.map(({ store }) => store.load()));
  const planned = { ...page("p3", "G-AAAA3", false, TODAY), planText: "lap chole 45F GA", notes: "x" };
  await d.workspaceStore.update(() => [page("p1", "G-AAAA9", true, "2026-12-22"), page("p2", "G-AAAA2", true, "2026-12-20"), addMyChecklist(planned, list("my-1"), now).case]);
  await d.acgmeCaseStore.update(() => [row("G-AAAA9", "2026-12-22"), row("G-AAAA2", "2026-12-20", { yearInProgram: 4 }), row("G-AAAA5", "2025-12-10")]);
  await d.trashStore.update(() => [bin("G-TRSH2", "2026-12-20T00:00:00.000Z")]);
  await d.filingStore.update(() => ({ "G-AAAA2": filed() }));
  await d.myChecklistStore.update(() => [list("my-1"), list("my-2")]);
  await d.rotationStore.update(() => thirteenBlocks("2026-07-01").slice(5, 7));
  await d.attendingPrefsStore.update((v) => savePref(v, "Attending A", "Art line early", ["Attending A"], now).all);
  await d.startingTotalsStore.update(() => startingTotals("2026-12-20", { cesarean: 5 }, now, null));
  await d.preferencesStore.update((v) => ({ ...v, residencyStart: "2025-07-01", residencyYears: "3" as const, favorites: ["setup-lap-chole"], recents: ["drug-10"] }));
  await d.searchStore.update(() => ["propofol"]);
  await d.phraseStore.update(() => [{ id: "ph1", key: "abc", text: "Synthetic", updatedAt: now.toISOString() }] as never);
  await d.boardStore.update(() => [{ draft: row("G-AAAA7", TODAY, { procedure: "lap chole" }), unconfirmed: ["asa"] }] as never);
  await d.crisisStore.update(() => [{ protocol: MH.protocolId, startedAt: now.getTime() - 5_000_000, checked: ["a"] }]);
  return raw.disk;
}

const words = (tree: any[]) =>
  tree.flatMap((n) => [n.type === "Notice" && n.props.error ? textIn(n) : "", n.props.message, n.type === "Txt" ? textIn(n) : ""])
    .filter((x) => typeof x === "string" && /not save|not saved|could not/i.test(x));

/** Opens the page anew, takes the taps, the last with every save refused. Gives what is wrong; "" when the page says so. */
async function refusedTap(t: TestContext, disk: Disk, file: string, params: object, path: string) {
  const { data, raw } = appStores(t, disk.clone());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  const s = screen(`app/${file}.tsx`, data, modules(params, data), true);
  const draw = async () => (s.draw(), await settle(3), s.draw() as any[]);
  let tree = await draw(), before: string[] = [], refused = 0, thrown = "";
  const taps = path.split(" > ");
  for (const [i, tap] of taps.entries()) {
    const [, type, prop, name] = /^(\w+)\.(\w+): (.*)$/.exec(tap)!;
    const control = tree.find((n) => n.type === type && typeof n.props[prop] === "function" && !n.props.disabled && named(n) === name);
    if (!control) return (s.close(), `no ${tap}`);
    if (i === taps.length - 1) {
      before = words(tree);
      raw.refuse = () => (refused++, true);
    }
    const done = Promise.resolve(control.props[prop](given(control, prop))).catch((e: Error) => void (thrown = e.message));
    await Promise.race([done, settle(300)]);
    await settle();
    tree = await draw();
  }
  s.close();
  if (!refused) return "nothing was saved";
  // Loose in a row, the reason is one line that runs off the screen.
  if (tree.some((n) => n.type === "View" && n.props.style?.flexDirection === "row" && [n.props.children].flat().some((x) => x?.type === "AsyncButton")))
    return "a button that draws its reason stands loose in a row";
  const said =
    words(tree).some((x) => !before.includes(x)) ||
    (tree.some((n) => n.type === "StoreHealth") && data.allStores.some(({ store }) => store.snapshot().writeError)) ||
    // AsyncButton draws why its action failed (components/ui/Appear.tsx).
    (path.includes(`AsyncButton.action: ${taps.at(-1)!.slice(20)}`) && /not save|could not/i.test(thrown));
  return said ? "" : "says nothing";
}

test("S-596: every page that saves says so in words when the phone refuses", async (t) => {
  // The clock stands still: a page left open counts nothing.
  t.mock.timers.enable({ apis: ["Date", "setInterval"], now });
  // A refusal that no part of the page takes.
  const lost: string[] = [];
  let at = "";
  const onLost = (e: unknown) => void lost.push(`${at}: ${(e as Error)?.message ?? String(e)}`);
  process.on("unhandledRejection", onLost);
  t.after(() => process.off("unhandledRejection", onLost));
  const disk = await filledPhone(t);
  const wrong: string[] = [];
  for (const [file, params, taps] of PAGES)
    for (const tap of taps) {
      at = `${file} ${JSON.stringify(params)}: ${tap}`;
      const r = await refusedTap(t, disk, file, params, tap);
      if (r) wrong.push(`${at}: ${r}`);
    }
  assert.deepEqual(wrong, []);
  assert.deepEqual(lost, []);
});

test("S-596: the reminders, which only a phone draws, say it too, and stay as they were", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now });
  const { data, raw } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  const s = screen("features/FilingReminder.tsx", data, {
    "features/case/undoDelete": undoDelete,
    "expo-notifications": stub({ requestPermissionsAsync: async () => ({ granted: true }), SchedulableTriggerInputTypes: {} }),
  });
  const tap = async (part: string, name: string, prop: string, value?: string) => {
    s.draw(part).find((n) => named(n) === name)!.props[prop](value);
    await settle();
    return s.draw(part).filter((n) => n.type === "Notice" || n.type === "Txt").map(textIn);
  };
  const HOUR = "Remind me to log the day's cases";
  await tap("ShiftReminderSettings", HOUR, "onChange", "on");
  const { shiftHour } = data.filingReminderStore.snapshot().data;
  raw.refuse = () => true;
  assert.deepEqual(await tap("WeeklyReminderOptIn", "Remind me on Sundays", "onPress"), [NOT_SAVED]);
  assert.deepEqual(await tap("ShiftReminderSettings", "Reminder time", "onChange", "6 pm"), [NOT_SAVED]);
  assert.deepEqual(await tap("ShiftReminderSettings", HOUR, "onChange", "off"), [NOT_SAVED]);
  assert.deepEqual(data.filingReminderStore.snapshot().data, { weekly: false, shiftHour });
  raw.refuse = () => false;
  assert.doesNotMatch((await tap("ShiftReminderSettings", "Reminder time", "onChange", "6 pm")).join(" "), /not saved/i);
  assert.equal(data.filingReminderStore.snapshot().data.shiftHour, 18);
});
