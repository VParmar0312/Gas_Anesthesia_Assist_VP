/**
 * T-C3.6b (Y-11b): a sheet that is a page of its own on the iPhone, Starting totals the first. What is typed outlives every way
 * out but Save and Discard: Crisis, the app lock, the app switcher, a notification. It is in memory only, for half an hour of
 * the same day, and an erase empties it. The files run under React itself, over a stand-in for the router that keeps its
 * rules (helpers/sheetPages.ts). Synthetic data only.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import * as React from "react";
import { metrics } from "../constants/theme";
import { forgetSheets, SHEET_HOLD_TTL_MS, sheetHold } from "../content/sheetHold";
import { sheetTakesLink } from "../content/sheetOpener";
import { Disk } from "./helpers/iosStorage";
import { appStores, press, screen, textIn } from "./helpers/screen";
import { pages, sheetPhone } from "./helpers/sheetPages";
import { fileText, ROOT } from "./helpers/source";
import { underReact, until } from "./helpers/underReact";

const SHEET = "/starting-totals", LOG = "/log";

async function phone(t: TestContext, opts: { first?: string[]; sheet?: boolean } = {}) {
  const p = await sheetPhone(t, { file: "features/log/StartingTotalsSheet.tsx", entry: "StartingTotalsEntry", route: SHEET, ...opts });
  return {
    ...p,
    open: (times?: number) => p.tap(p.data.startingTotalsStore.snapshot().data ? "ACGME totals" : "Start from your ACGME totals", times),
    value: () => p.field("Spinal")?.value as string | undefined,
    totals: () => p.data.startingTotalsStore.snapshot().data,
  };
}

test("T-C3.6b: typed totals are there again after Crisis, and Crisis is never asked about", async (t) => {
  const p = await phone(t);
  await p.open();
  assert.deepEqual(p.nav.now(), [LOG, SHEET], "a page of its own");
  await p.type("Spinal", "31");
  await p.type("Day ACGME showed", "2026-12-20");
  await p.tap("Crisis");
  assert.deepEqual(p.nav.now(), [LOG, "/(tabs)/or/crisis"], "the sheet is gone with everything in it");
  assert.equal(p.field("Spinal"), undefined);
  await p.step("later", () => p.nav.toHome());
  await p.open();
  assert.deepEqual(p.nav.now(), [LOG, SHEET]);
  assert.equal(p.value(), "31");
  assert.equal(p.field("Day ACGME showed")!.value, "2026-12-20");
  assert.doesNotMatch(JSON.stringify([...p.raw.disk.files, p.raw.disk.manifest]), /2026-12-20|"31"/, "in memory only");
  assert.ok(p.nav.did.every((x) => !/31|2026/.test(x)), "and never in an address");
  await p.tap("Save totals");
  await until(() => p.totals());
  await p.settle();
  assert.deepEqual([p.totals()!.asOf, p.totals()!.counts], ["2026-12-20", { spinal: 31 }]);
  assert.deepEqual(p.nav.now(), [LOG], "saved, it closes by itself");
});

test("T-C3.6b: typed totals outlive the lock, the app switcher, and a notification that opens another page", async (t) => {
  const p = await phone(t);
  await p.open();
  await p.type("Spinal", "31");
  for (const away of [{ locked: false, hidden: true }, { locked: true, hidden: false }]) {
    await p.lock(away);
    assert.equal(p.field("Spinal"), undefined, "nothing of it is drawn");
    await p.lock({ locked: false, hidden: false });
    assert.equal(p.value(), "31");
    assert.deepEqual(p.nav.now(), [LOG, SHEET], "still open");
  }
  await p.step("later", () => assert.ok(sheetTakesLink("/case/c1")));
  await p.settle();
  assert.deepEqual(p.nav.now(), [LOG, "/case/c1"]);
  await p.step("later", () => p.nav.toHome());
  await p.open();
  assert.equal(p.value(), "31");
});

test("T-C3.6b: a pull down over typed totals asks; Keep editing keeps them, Discard alone drops them; with nothing typed it closes", async (t) => {
  const p = await phone(t);
  await p.open();
  await p.type("Spinal", "31");
  await p.step("later", () => p.nav.pull());
  assert.ok(p.asks());
  assert.deepEqual(p.nav.now(), [LOG, SHEET]);
  await p.tap("Keep editing");
  assert.equal(p.value(), "31");
  await p.tap("Cancel");
  assert.ok(p.asks());
  await p.tap("Discard");
  assert.deepEqual(p.nav.now(), [LOG]);
  await p.open();
  assert.equal(p.value(), "", "dropped");
  await p.step("later", () => p.nav.pull());
  assert.deepEqual([p.nav.now(), p.asks()], [[LOG], false]);
  await p.open();
  await p.tap("Cancel");
  assert.deepEqual(p.nav.now(), [LOG], "and Cancel closes it at once");
});

test("T-C3.6b: two quick taps open one sheet, and two on Cancel close one page", async (t) => {
  const p = await phone(t, { first: ["/today", LOG] });
  await p.open(2);
  assert.deepEqual(p.nav.did, [`push ${SHEET}`]);
  await p.tap("Cancel", 2);
  assert.deepEqual(p.nav.now(), ["/today", LOG]);
  assert.deepEqual(p.nav.did, [`push ${SHEET}`, `close ${SHEET}`]);
  await p.open();
  assert.deepEqual(p.nav.now(), ["/today", LOG, SHEET], "the next tap opens it again at once");
});

test("T-C3.6b: Clear closes the sheet and says so on Progress, with Undo; the message goes as the sheet is opened again", async (t) => {
  const p = await phone(t);
  await p.data.startingTotalsStore.update(() => ({ asOf: "2026-12-20", cutoff: new Date(2026, 11, 21).toISOString(), counts: { spinal: 31 } }));
  await p.open();
  await p.tap("Clear these totals");
  await until(() => !p.totals());
  await p.settle();
  assert.deepEqual(p.nav.now(), [LOG]);
  assert.equal(p.toast()?.message, "ACGME totals cleared.");
  await p.step("tap", () => p.toast()!.onUndo());
  await until(() => p.totals());
  await p.settle();
  assert.deepEqual(p.totals()!.counts, { spinal: 31 });
  assert.equal(p.toast(), undefined);
  await p.open();
  await p.tap("Clear these totals");
  await until(() => p.toast());
  await p.open();
  assert.equal(p.toast(), undefined);
});

test("T-C3.6b: a link to the sheet with nothing held leads to Log, and one with a held draft shows it", async (t) => {
  const cold = await phone(t, { first: [SHEET] });
  await cold.settle();
  assert.deepEqual([cold.nav.now(), cold.nav.did], [[LOG], [`replace ${LOG}`]]);
  await cold.open();
  await cold.type("Spinal", "31");
  await cold.tap("Crisis");
  await cold.step("later", () => cold.nav.router.push(SHEET));
  await cold.settle();
  assert.equal(cold.value(), "31");
});

test("T-C3.6b: where the sheet is drawn, no page is opened, and it is the same form", async (t) => {
  const p = await phone(t, { sheet: false });
  await p.open();
  assert.deepEqual([p.nav.now(), p.nav.did], [[LOG], []]);
  await p.type("Spinal", "31");
  await p.lock({ locked: true, hidden: false });
  await p.lock({ locked: false, hidden: false });
  assert.equal(p.value(), "31");
  await p.tap("Cancel");
  await p.tap("Discard");
  assert.equal(p.value(), undefined);
});

test("T-C3.6b: where the sheet is drawn, its address leads to Log", async (t) => {
  const cold = await phone(t, { sheet: false, first: [SHEET] });
  await cold.settle();
  assert.deepEqual(cold.nav.now(), [LOG]);
});

test("S-898: a save that ends as Crisis is pressed closes its own sheet and never Crisis", async (t) => {
  const p = await phone(t);
  await p.open();
  await p.type("Spinal", "31");
  await p.type("Day ACGME showed", "2026-12-20");
  let go = () => {};
  const held = new Promise<void>((done) => (go = done));
  const update = p.data.startingTotalsStore.update.bind(p.data.startingTotalsStore);
  t.mock.method(p.data.startingTotalsStore, "update", async (change: Parameters<typeof update>[0]) => (await held, update(change)));
  await p.tap("Save totals");
  // The router is still at the tap on Crisis as the sheet asks to be closed.
  const free = p.nav.busy();
  const crisis = p.parts().find((x) => x.props.title === "Crisis")!;
  await p.step("tap", () => (crisis.props.onPress(), go()), 40);
  await until(() => p.nav.did.at(-1) === `close ${SHEET}`);
  free();
  await p.step("later", () => {}, 80);
  assert.deepEqual(p.nav.did.slice(1), ["dismissTo /(tabs)/or/crisis", `close ${SHEET}`], "asked in this order");
  assert.deepEqual([p.nav.now(), p.totals()!.counts], [[LOG, "/(tabs)/or/crisis"], { spinal: 31 }]);
});

// ---- The holder every such sheet has ----

const at = (hour: number, minute = 0, day = 22) => new Date(2026, 11, day, hour, minute).getTime();
const words = () => sheetHold<string, string>((x) => x !== "");

test("T-C3.6b: a draft is given back for half an hour of the same day; not one without words; not while the sheet is there", () => {
  const h = words();
  assert.ok(h.open(() => "", at(9)));
  let went = h.came(at(9));
  assert.equal(h.open(() => "", at(9, 5)), false, "it is there");
  h.change("typed");
  went(at(11));
  assert.ok(h.open(() => "new", at(11) + SHEET_HOLD_TTL_MS));
  assert.equal(h.draft(), "typed", "counted from when it went, however long it was open");
  went = h.came(at(11, 30));
  went(at(11, 30));
  assert.ok(h.open(() => "new", at(11, 30) + SHEET_HOLD_TTL_MS + 1));
  assert.equal(h.draft(), "new", "lapsed");
  h.came(at(23, 50))(at(23, 50));
  h.open(() => "another day", at(0, 5, 23));
  assert.equal(h.draft(), "another day");
  h.change("");
  h.came(at(0, 5, 23))(at(0, 6, 23));
  assert.equal(h.draft(), null, "nothing worth keeping");
});

test("T-C3.6c: answers that say themselves where they belong do not lapse: a crisis can last, and a night has a midnight in it", () => {
  const h = sheetHold<string>((x) => x !== "", { lapses: false });
  h.open(() => "", at(22));
  const went = h.came(at(22));
  h.change("answered");
  went(at(22, 5));
  assert.ok(h.open(() => "new", at(6, 0, 23)));
  assert.equal(h.draft(), "answered");
  forgetSheets();
  assert.equal(h.draft(), null, "an erase takes them too");
});

test("T-C3.6b: a link brings back no lapsed draft either", () => {
  const h = words();
  h.open(() => "typed", at(9));
  h.came(at(9))(at(9, 1));
  h.came(at(12));
  assert.equal(h.draft(), null);
});

test("T-C3.6b: a tap whose page never came does not hold back the next one, nor does a clock set back", () => {
  const h = words();
  assert.ok(h.open(() => "", at(9)));
  assert.equal(h.open(() => "", at(9) + 300), false);
  assert.ok(h.open(() => "", at(9) + 1_000));
  assert.ok(h.open(() => "", at(8)));
});

test("T-C3.6b: once it is done nothing typed comes back, and what it says and opens is the first one's", () => {
  const h = words();
  h.open(() => "typed", at(9));
  h.done("Saved", "/case/c1");
  h.done("Again", "/case/c2");
  h.change("late");
  assert.deepEqual([h.draft(), h.said(), h.takeNext(), h.takeNext()], [null, "Saved", "/case/c1", null]);
  h.open(() => "", at(9));
  assert.equal(h.said(), null);
  h.done(null, "/case/c1", at(9));
  assert.equal(h.takeNext(at(9, 1)), null, "Crisis was in front meanwhile: no page comes up a minute later");
});

test("T-C3.6b: Erase everything on the Account page empties every sheet's holder", async (t) => {
  const [a, b] = [words(), words()];
  a.open(() => "typed");
  b.open(() => "typed");
  b.done("Saved", "/case/c1");
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  const account = screen("app/account.tsx", data, {
    "services/supabase": { supabase: () => ({ auth: { signOut: async () => ({ error: null }) } }), keychain: () => null },
    "services/supabaseCore": { functionInvoker: () => async () => ({ status: 200, body: { deleted: true } }), chunkedStore: () => null },
    "features/useAccount": { useAccount: () => ({ email: "resident@example.com", loaded: true }) },
    "expo-notifications": { cancelAllScheduledNotificationsAsync: async () => {} },
    "expo-router": { useRouter: () => ({ replace() {}, push() {} }) },
  });
  const words2 = (await import("../content/account")).DELETE_ACCOUNT;
  await press(account.draw(), words2.open);
  account.draw().find((n) => n.type === "Check")!.props.onPress();
  await press(account.draw(), words2.confirmErase);
  assert.deepEqual([a.draft(), b.said(), b.next()], [null, null, null]);
  forgetSheets();
});

test("T-C3.6b: a page opened from a sheet is pushed by the page under it, once, when that one is in front again", async (t) => {
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  const nav = pages([LOG, SHEET]);
  const h = words();
  h.open(() => "typed");
  const p = await underReact(
    t,
    "features/useSheetRoute.ts",
    data,
    (m) => {
      const Under = () => (m.useAfterSheet(h), null);
      return function App() {
        return React.createElement(nav.Route.Provider, { value: LOG }, nav.useStack().includes(LOG) ? React.createElement(Under) : null);
      };
    },
    { "expo-router": nav.module },
  );
  await p.step("tap", () => h.done(null, "/case/c1"), 20);
  assert.deepEqual(nav.did, [], "not from the sheet, nor while it is there");
  await p.step("later", () => nav.pull(), 20);
  assert.deepEqual(nav.did, ["push /case/c1"]);
  assert.deepEqual(nav.now(), [LOG, "/case/c1"]);
  await p.step("later", () => nav.pull(), 20);
  assert.deepEqual([nav.now(), nav.did.length], [[LOG], 1], "and Back does not open it again");
});

/** S-897, simulators, 30 Dec 2026: at the largest text a reason in the pinned footer covered the form and the button, and nothing moved. */
test("S-897: a button in the footer of a sheet of iOS's own says why it failed in the form, never in the footer", () => {
  const files = ["app", "features"].flatMap((dir) =>
    readdirSync(`${ROOT}/${dir}`, { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".tsx")).map((f) => `${dir}/${f}`));
  const native = files.filter((f) => f !== "features/CaseEditorSheet.tsx" && /^[^/*\n]*\snativeSheet(?=[=\s/>])(?! = )(?!=\{false\})/m.test(fileText(f)));
  // C3.6c (T-C3.6), table procedure: was without Wrap up and the first-run sheet, which are native sheets too. Theirs have no AsyncButton:
  // that their reasons are in the form is run in sheet-routes-c36c.test.ts and refused-saves-s595.test.ts.
  assert.deepEqual(native.sort(), ["features/capture/CaptureSheet.tsx", "features/log/StartingTotalsSheet.tsx", "features/log/WrapUp.tsx", "features/welcome/FirstRunSheet.tsx"]);
  // Those that stand in the form, where a notice of their own scrolls with it.
  const inForm = ["Clear these totals", "Turn off suggestions"];
  for (const f of native)
    for (const [tag] of fileText(f).matchAll(/<AsyncButton\b[^]*?\/>/g))
      assert.ok(/\bonError=/.test(tag) || inForm.some((title) => tag.includes(`title="${title}"`)), `${f}: ${tag}`);
});

test("T-C3.6b: Starting totals opens nothing by itself, and says that its page is a native sheet", () => {
  const src = fileText("features/log/StartingTotalsSheet.tsx");
  assert.doesNotMatch(src, /useRouter|router\./);
  assert.match(src, /return sheetIsPage\(\) \? <TotalsSheet native \/> : null;/);
  assert.match(fileText("app/starting-totals.tsx"), /^export \{ default \} from "\.\.\/features\/log\/StartingTotalsSheet";\s*$/);
});

test("T-C3.6b: a field in a row says its whole label, keeps the row's height as it takes the focus, and stacks at the large sizes", async (t) => {
  const { data } = appStores(t, new Disk());
  const draw = (scale: number, glove = false) => {
    const kit = { useGlove: () => glove, useTheme: () => ({}) };
    const s = screen("components/ui/Field.tsx", data, {
      "components/ui/theme": kit, "components/ui/Row": { ACCESSIBILITY_SCALE: 1.35 }, "components/ui/styles": { s: { input: {} } },
      "react-native": { Platform: { OS: "ios" }, Text: "Text", TextInput: "TextInput", View: "View", useWindowDimensions: () => ({ width: 375, height: 667, fontScale: scale }) },
    });
    return () => s.draw("Field", { label: "Spinal (minimum 40)", inline: { title: "Spinal", note: "(minimum 40)", width: 72 }, value: "31", onChange() {}, keyboard: "number-pad" });
  };
  const style = (n: { props: any }) => Object.assign({}, ...[n.props.style].flat(3).filter(Boolean));
  const row = draw(1);
  const input = () => row().find((n) => n.type === "TextInput")!;
  assert.equal(input().props.accessibilityLabel, "Spinal (minimum 40)");
  const { width, minHeight, textAlign, fontVariant } = style(input());
  assert.deepEqual([width, minHeight, textAlign, fontVariant], [72, 48, "right", ["tabular-nums"]]);
  const titles = () => row().filter((n) => n.type === "Text" && textIn(n) === "Spinal").map(style);
  assert.deepEqual(titles().map((x) => [x.fontWeight, x.opacity]), [["600", 0], ["400", undefined]], "the room for 600 is there at rest");
  input().props.onFocus();
  assert.deepEqual(titles().map((x) => x.fontWeight), ["600", "600"]);
  assert.equal(style(draw(1, true)().find((n) => n.type === "TextInput")!).minHeight, metrics.gloveTarget, "the glove target");
  const large = draw(1.36)();
  assert.equal(large.some((n) => textIn(n) === "Spinal"), false);
  assert.equal(style(large.find((n) => n.type === "TextInput")!).width, undefined);
  assert.ok(large.some((n) => n.type === "Txt" && textIn(n) === "Spinal (minimum 40)"));
});
