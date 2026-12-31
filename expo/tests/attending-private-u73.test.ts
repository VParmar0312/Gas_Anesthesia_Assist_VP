/**
 * U7.3: what an attending asks for stays on the phone: every place that sends something, every file Gas makes, and the
 * lock. Each place is driven with a stored preference that holds a word nothing else has. Synthetic data only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { parsePlanText } from "../content/acgme/parsePlan";
import { fieldMap, intendedValues } from "../content/acgme/fieldmap";
import { buildFillScript, liveSite } from "../content/acgme/fillScript";
import { filingReminder } from "../content/acgme/filingReminder";
import { staffNames } from "../content/acgme/quickLog";
import { runCaseBuild } from "../content/ai/caseBuildCall";
import { coverScreen, isPrivateRoute } from "../content/appLock";
import { cardId } from "../content/attendingCard";
import { attendingMessage } from "../content/attendingMessage";
import { addAttendingPrefs, addPersonalItem, caseStaff, newCase, type GasCase } from "../content/caseWorkspace";
import { feedbackNote, feedbackUrl } from "../content/feedback";
import { planNote } from "../content/planNote";
import { shiftReminder } from "../content/shiftReminder";
import { deleteMyAccount, sendCode, signOut, verifyCode } from "../services/account";
import { readFeed, type FeedDeps } from "../services/scheduleFeedCore";
import { functionInvoker, makeClient } from "../services/supabaseCore";
import { row } from "./helpers/cases";
import { Disk } from "./helpers/iosStorage";
import { appStores, press, screen, textIn } from "./helpers/screen";

const WORD = "Zebrafish", WHO = "Dr Quill";
const PREF = { name: WHO, items: [`${WORD} line before induction`], updatedAt: "2026-12-22T12:00:00.000Z" };
const TODAY = "2026-12-22", now = new Date(2026, 11, 22, 12);
/** A case that took the preference as a to-do, as the case page adds it. */
const withPref = (id: string, date = TODAY): GasCase =>
  addAttendingPrefs(newCase(id, row(`G-7K3Q${id}`, date, { attending: WHO, procedure: "Lap chole" }), "name", "synthetic", now), PREF, now).case;

const ROOT = join(__dirname, "..");
const sources = (dir: string): string[] =>
  readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((f) =>
    f.isDirectory() ? sources(`${dir}/${f.name}`) : /\.tsx?$/.test(f.name) ? [`${dir}/${f.name}`] : [],
  );

test("U7.3: every place that can send something is known here; a new one must be added, with its proof below", () => {
  const SENDS =
    /\bfetch\(|functions\.invoke|\.from\("|\.auth\.signIn|\.auth\.verify|openURL\(|Share\.share|shareAsync|<WebView|injectJavaScript|XMLHttpRequest|new WebSocket|EventSource|sendBeacon|scheduleNotificationAsync|openBrowserAsync|Clipboard\.set|printAsync|printToFileAsync/;
  const code = (f: string) => readFileSync(join(ROOT, f), "utf8").replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, "");
  const found = ["app", "components", "content", "features", "services", "utils"].flatMap(sources).filter((f) => SENDS.test(code(f)));
  assert.deepEqual(found.sort(), [
    "app/(tabs)/or/crisis/[protocolId].tsx", // copies the ticked steps of the protocol and their times
    "components/ui/CitationPanel.tsx", // opens a source's own web address, from content/sources
    "features/ExportCases.tsx", // the printed summary, driven with the files below
    "features/Feedback.tsx",
    "features/FilingReminder.tsx", // notices on this phone
    "features/attending/MessageAttending.tsx", // copies or shares attendingMessage (tests/attending-message-k21.test.ts too)
    "features/case/CasePlanNote.tsx", // copies planNote
    "features/filing/AcgmeTab.tsx",
    "features/filing/CopyFields.tsx", // copies the form's fields, filingFields
    "services/account.ts",
    "services/export.ts", // the files below, through the share sheet
    "services/scheduleFeed.ts",
    "services/scheduleFeedCore.ts",
    "services/supabaseCore.ts",
  ]);
});

test("U7.3: the case builder is sent the plan's own words, never a stored preference or the list of names", async () => {
  const bodies: unknown[] = [];
  const cases = [withPref("1")];
  const staff = [...staffNames(cases.map((c) => c.draft)), ...caseStaff(cases, [PREF, { ...PREF, name: "Dr Zebu" }])];
  assert.ok(staff.includes("Dr Zebu"));
  const clean = "62M lap chole with Dr Quill, GETA, ASA 2";
  await runCaseBuild(async (body) => (bodies.push(body), { status: 503, body: null }), { clean, staff, parsed: parsePlanText(clean, staff) });
  assert.equal(bodies.length, 1);
  const sent = JSON.stringify(bodies);
  assert.match(sent, /lap chole/);
  assert.doesNotMatch(sent, new RegExp(`${WORD}|Zebu`));
});

test("U7.3: account, calendar, ACGME form, feedback and notices carry no preference", async (t) => {
  const sent: string[] = [];
  const say = (...x: unknown[]) => void sent.push(x.map((v) => (typeof v === "string" ? v : JSON.stringify(v))).join(" "));
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  await data.attendingPrefsStore.update(() => [PREF]);
  await data.workspaceStore.update(() => [withPref("1", "2026-12-01"), withPref("2")]);
  const cases = data.workspaceStore.snapshot().data;

  const answer = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });
  const user = { id: "11111111-2222-4333-8444-555555555555", aud: "authenticated", role: "authenticated", email: "resident@example.com", app_metadata: {}, user_metadata: {}, created_at: "2026-01-01T00:00:00Z" };
  const kept = new Map<string, string>();
  const client = makeClient(
    { url: "https://example-ref.supabase.co", publishableKey: "sb_publishable_test" },
    { getItem: async (k) => kept.get(k) ?? null, setItem: async (k, v) => void kept.set(k, v), removeItem: async (k) => void kept.delete(k) },
    (async (url: RequestInfo | URL, init?: RequestInit) => {
      say(String(url), [...new Headers(init?.headers)], init?.body ?? "");
      if (String(url).includes("/verify")) return answer({ access_token: "a.b.c", token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: "r", user });
      return answer(String(url).includes("/functions/") ? { deleted: true } : {});
    }) as typeof fetch,
  );
  t.after(() => client.auth.stopAutoRefresh());
  await sendCode(client, "resident@example.com");
  assert.deepEqual(await verifyCode(client, "resident@example.com", "123456"), { ok: true });
  await deleteMyAccount({ invoke: functionInvoker(client, "delete-account"), signOut: () => signOut(client), erasePhone: async () => {} }, { confirmed: true, erasePhone: false });
  assert.ok(sent.some((s) => /delete-account/.test(s)) && sent.some((s) => /profiles/.test(s)) && sent.some((s) => /\/otp/.test(s)), sent.join("\n"));

  const calendar: FeedDeps = {
    links: null, state: data.scheduleStore as unknown as FeedDeps["state"], now: () => now, today: () => TODAY,
    attendings: () => staffNames(data.acgmeCaseStore.snapshot().data),
    fetch: async (url, init) => (say(url, init.headers), new Response("BEGIN:VCALENDAR\nEND:VCALENDAR", { status: 200 })),
  };
  await readFeed("https://calendar.example.com/private/feed.ics", "feed-1", calendar);
  assert.ok(sent.some((s) => /calendar\.example\.com/.test(s)));

  for (const c of cases) say(buildFillScript(fieldMap, intendedValues(c.draft), liveSite));
  assert.ok(sent.at(-1)!.includes(WHO), "the attending is a field of the form; what they ask for is not");
  const build = { version: "2.0", commit: "abc1234", profile: "preview", platform: "ios", from: "/attending/00000000" };
  say(feedbackUrl(build), feedbackNote(build));
  assert.doesNotMatch(sent.at(-1)!, /attending\/0/, "nor the page it was opened from");
  say(shiftReminder(cases, now, 17));
  say(filingReminder(cases.map((c) => ({ ...c.draft, reconcile: undefined })), {}, undefined, TODAY));
  assert.match(sent.at(-2)!, /cases? to log/);
  assert.match(sent.at(-1)!, /ready to file/);
  // Copied by hand from the case page.
  say(planNote(cases[0]));
  // Copied or shared by hand, ordered by the preferences and without them.
  say(attendingMessage(addPersonalItem(cases[1], "Epidural too?", [], now).case, PREF.items).text);
  assert.match(sent.at(-1)!, /Hi Dr Quill, my plan/);
  assert.deepEqual(sent.filter((s) => s.includes(WORD)), []);
});

test("U7.3: of the files Gas makes, the full backup, the plans file and the raw recovery export hold the list; no other does", async (t) => {
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  await data.attendingPrefsStore.update(() => [PREF]);
  const c = newCase("1", row("G-7K3Q1", "2026-12-01", { attending: WHO }), "name", "synthetic", now);
  await data.acgmeCaseStore.update(() => [c.draft]);
  await data.workspaceStore.update(() => [{ ...c, loggedAt: now.toISOString() }]);
  const files: Record<string, string> = {};
  const modules = {
    "services/export": { exportText: async (name: string, text: string) => ((files[name] = text), true) },
    "expo-print": { printAsync: async ({ html }: { html: string }) => void (files["summary.pdf"] = html) },
    "expo-router": { useLocalSearchParams: () => ({}), useRouter: () => ({}) },
    "features/useSaveBeforeLock": { useSaveBeforeLock: () => {} },
    "features/useAccount": { useAccount: () => ({}) },
    "features/QuickLog": { localDate: () => TODAY },
    "services/useServiceDay": { useLocalDay: () => TODAY },
  };
  let pressed = 0;
  for (const file of ["app/(tabs)/today/about.tsx", "features/ExportCases.tsx"]) {
    const s = screen(file, data, modules);
    const titles = s.draw().map((n) => n.props.title).filter((x) => typeof x === "string" && /^(Export|Summary as PDF|Back up Gas$)/.test(x) && x !== "Export cases");
    for (const title of new Set<string>(titles)) {
      await press(s.draw(), title);
      pressed++;
    }
  }
  assert.ok(pressed >= 7, `${pressed} exports: ${Object.keys(files)}`);
  const holds = Object.keys(files).filter((f) => files[f].includes(WORD));
  assert.deepEqual(holds.map((f) => f.replace(/-\d{4}-\d\d-\d\d/, "")).filter((f, i, a) => a.indexOf(f) === i).sort(), ["gas-backup.json", "gas-plans-and-checklists.json", "gas-raw-recovery.json"]);
  // On the phone it is in one place.
  assert.deepEqual((await data.gasStorage.getAllKeys()).filter((k) => /pref/.test(k) && !/^gas:preferences/.test(k)).map((k) => k.replace(/:previous$/, "")).filter((k, i, a) => a.indexOf(k) === i), ["gas:attending-prefs:v1"]);
});

test("U7.3 (B-14b): locked, the pages are covered whole and the OR tab draws neither a preference nor the attending", async (t) => {
  for (const s of [["attending"], ["attending", "[id]"], ["case", "[id]"], ["(tabs)", "log"]]) assert.ok(isPrivateRoute(s) && coverScreen(s, true, false), s.join("/"));
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  await data.attendingPrefsStore.update(() => [PREF]);
  await data.workspaceStore.update(() => [{ ...withPref("1"), loggedAt: now.toISOString() }]);
  const lock = { locked: false, hidden: false };
  const real = createRequire(__filename);
  const tab = screen("app/(tabs)/or/index.tsx", data, {
    "features/AppLock": { useLock: () => lock, UnlockCard: "UnlockCard" },
    "expo-router": { useRouter: () => ({ push: () => {} }), useLocalSearchParams: () => ({}), useNavigation: () => ({ addListener: () => () => {} }), useFocusEffect: () => {}, useIsFocused: () => true },
    "features/dev/crashProbe": { crashProbe: () => {} },
    "features/case/orCaseCards": real("../features/case/orCaseCards"),
    "features/case/caseStatus": real("../features/case/caseStatus"),
    "services/useServiceDay": { useLocalDay: () => TODAY },
    "services/shell": { useNativeShellPossible: () => false },
  });
  const asks = () => tab.draw().filter((n) => n.type === "AskAfterLog").length;
  assert.equal(asks(), 1);
  lock.locked = true;
  assert.equal(asks(), 0);
  assert.ok(tab.draw().some((n) => n.type === "UnlockCard"));
  assert.doesNotMatch(tab.draw().map((n) => textIn(n) + JSON.stringify(Object.values(n.props).filter((v) => typeof v === "string"))).join(), new RegExp(`${WORD}|Quill`));
  // Library is open while locked: its row names no one.
  assert.doesNotMatch(readFileSync(join(ROOT, "features/Discovery.tsx"), "utf8"), /usePeople|attendingPrefsStore/);
});

test("U7.3: what is half typed on the attending's page is there after the lock, which covers the page and does not remove it", async (t) => {
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  await data.attendingPrefsStore.update(() => [PREF]);
  const page = screen("app/attending/[id].tsx", data, {
    "expo-router": { useRouter: () => ({ setParams: () => {}, replace: () => {} }), useLocalSearchParams: () => ({ id: cardId(WHO) }) },
  });
  const field = () => page.draw().find((n) => n.props.label === "Add a preference")!.props;
  field().onChange("Half a line");
  await data.preferencesStore.update((p) => ({ ...p, favorites: ["drug-1"] }));
  assert.equal(field().value, "Half a line");
  // The one place that covers the route draws over the navigator, beside it.
  const root = readFileSync(join(ROOT, "app/_layout.tsx"), "utf8");
  assert.match(root, /<MotionStack>[\s\S]*<\/MotionStack>[\s\S]*<\/View>\s*<AppLockCover \/>/);
});

test("U7.3: an item kept for every case is refused for its words before it is on the case; for this case alone it is not", async (t) => {
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  let c = newCase("1", row("G-7K3Q1", TODAY, { attending: WHO }), "name", "synthetic", now);
  const had = c.checklist.length;
  let note = "";
  const s = screen("features/case/AddToThisCase.tsx", data, { "expo-router": { useRouter: () => ({ push: () => {} }), useLocalSearchParams: () => ({}) } });
  const draw = () => s.draw("AddToThisCase", { c, staff: [WHO], save: async (f: (x: GasCase) => GasCase) => (c = f(c)), setNote: (x: string) => (note = x) });
  const type = (text: string) => draw().find((n) => n.type === "Field")!.props.onChange(text);
  type("He is so rude, warm the room");
  draw().find((n) => n.type === "Choice")!.props.onChange(`Every ${WHO} case`);
  await assert.rejects(async () => press(draw(), "Add the item"), /“rude” is about the person/);
  assert.deepEqual([c.checklist.length, data.attendingPrefsStore.snapshot().data], [had, []]);
  type("Warm the room");
  await press(draw(), "Add the item");
  assert.deepEqual([c.checklist.length, data.attendingPrefsStore.snapshot().data[0].items], [had + 1, ["Warm the room"]]);
  assert.match(note, /Saved to Dr Quill's preferences/);
});

test("U7.3: an item for the welcome sample is for that case alone, so nothing is kept under its made-up attending", async (t) => {
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  let c = newCase("1", row("G-7K3Q1", TODAY, { attending: "Sample attending", sample: true }), "name", "synthetic", now);
  const s = screen("features/case/AddToThisCase.tsx", data, { "expo-router": { useRouter: () => ({ push: () => {} }), useLocalSearchParams: () => ({}) } });
  const draw = () => s.draw("AddToThisCase", { c, staff: [], save: async (f: (x: GasCase) => GasCase) => (c = f(c)), setNote: () => {} });
  draw().find((n) => n.type === "Field")!.props.onChange("Warm the room");
  draw().find((n) => n.type === "Choice")?.props.onChange("Every Sample attending case");
  await press(draw(), "Add the item");
  assert.equal(c.checklist.at(-1)!.text, "Warm the room");
  assert.deepEqual(data.attendingPrefsStore.snapshot().data, []);
});

test("S-654: words typed while an item is being saved stay in the box; the saved item leaves it", async (t) => {
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  let c = newCase("1", row("G-7K3Q1", TODAY), "name", "synthetic", now);
  let saved = () => {};
  const s = screen("features/case/AddToThisCase.tsx", data, { "expo-router": { useRouter: () => ({ push: () => {} }), useLocalSearchParams: () => ({}) } });
  const save = (f: (x: GasCase) => GasCase) => new Promise<void>((done) => (saved = () => { c = f(c); done(); }));
  const box = () => s.draw("AddToThisCase", { c, staff: [], save, setNote: () => {} });
  const field = () => box().find((n) => n.type === "Field")!.props;
  field().onChange("Warm the room");
  const slow = press(box(), "Add the item");
  field().onChange("Second suction");
  saved();
  await slow;
  assert.deepEqual([c.checklist.at(-1)!.text, field().value], ["Warm the room", "Second suction"]);
  const quick = press(box(), "Add the item");
  saved();
  await quick;
  assert.deepEqual([c.checklist.at(-1)!.text, field().value], ["Second suction", ""]);
});

test("U7.3: the switch in Preferences is on until it is turned off, and only its two words are read", async (t) => {
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  const about = screen("app/(tabs)/today/about.tsx", data, {
    "expo-router": { useLocalSearchParams: () => ({}), useRouter: () => ({}) },
    "features/useSaveBeforeLock": { useSaveBeforeLock: () => {} },
    "features/useAccount": { useAccount: () => ({}) },
  });
  const ask = () => about.draw().find((n) => n.type === "Choice" && n.props.label === "Ask for the attending's preferences after a case")!.props;
  assert.deepEqual([ask().value, ask().options], ["on", ["on", "off"]]);
  await ask().onChange("off");
  for (let i = 0; i < 400 && data.preferencesStore.snapshot().data.askPreferences !== "off"; i++) await new Promise((r) => setTimeout(r, 5));
  assert.equal(data.preferencesStore.snapshot().data.askPreferences, "off");
  const reads = (askPreferences: unknown) => data.preferencesStore.reads(JSON.stringify({ version: 1, data: { ...data.preferencesStore.snapshot().data, askPreferences } }));
  assert.deepEqual([reads("on"), reads("off"), reads(undefined), reads("sometimes")], [true, true, true, false]);
});
