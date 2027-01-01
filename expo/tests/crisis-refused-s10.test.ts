/**
 * What a phone that refuses a save, a read or a copy says, and where (S-725, S-728, S-730, S-733), the offer of a likely
 * procedure over the keyboard (S-723), and words and numbers kept whole at the largest text (S-727, S-729, S-731, S-732).
 * scripts/dynamic-type-check.js, scripts/surface-budget.js --ax5 and scripts/crisis-large-text-check.js measure the last
 * on the web export. Synthetic data only.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { AX1 } from "../constants/theme";
import { focusScrollY } from "../content/editorLayout";
import { textWidthEstimate } from "../content/toolLive";
import { OLD_KEYS, oldPhone, row } from "./helpers/cases";
import { Disk } from "./helpers/iosStorage";
import { appStores, DRAWN, press, screen, textIn, textSize } from "./helpers/screen";
import { fileText } from "./helpers/source";

const AX5 = 3.571;
const flatText = (file: string) => fileText(file).replace(/\s+/g, " ");
type Drawn = ReturnType<ReturnType<typeof screen>["draw"]>;
const has = (tree: Drawn, type: string) => tree.filter((n) => n.type === type);
const settle = () => new Promise((r) => setTimeout(r, 5));
/** Draws at a text size, and puts the default one back. */
const at = <T,>(scale: number, f: () => T): T => {
  textSize.scale = scale;
  try {
    return f();
  } finally {
    textSize.scale = 1;
  }
};

test("S-725: on a v1.0.0 crisis page each refused tick is said under its own step until that step is saved", async (t) => {
  const { data } = appStores(t, new Disk());
  await data.crisisStore.load();
  let refuse = "First reason.";
  const save = data.crisisStore.update.bind(data.crisisStore);
  t.mock.method(data.crisisStore, "update", ((f: Parameters<typeof save>[0]) => (refuse ? Promise.reject(new Error(refuse)) : save(f))) as typeof save);
  const any: unknown = new Proxy({}, { get: (_, k) => (typeof k === "string" ? any : undefined) });
  const page = screen("app/appstore/crisis/[protocolId].tsx", data, {
    "expo-router": { useLocalSearchParams: () => ({ protocolId: "bronchospasm-severe" }), useRouter: () => ({}), Stack: { Screen: "StackScreen" } },
    "react-native-safe-area-context": { useSafeAreaInsets: () => ({ top: 0, bottom: 0 }) },
    "components/ui/clinical": { gridStacked: () => false },
    "components/ui": { usePageWidth: () => 375, useTheme: () => any, Txt: "Txt", useDoseRoom: () => ({}), drawnUnit: (u: string) => u, Notice: "Notice", Button: "Button", AsyncButton: "AsyncButton" },
    "components/ui/legacyPalette": { useLegacyStyles: () => ({ Colors: any, styles: any }) },
    "features/useSeenAt": { useSeenAt: () => Date.now() },
    "features/V1CrisisEvent": DRAWN,
  });
  const steps = () => page.draw().filter((n) => n.props.accessibilityRole === "checkbox");
  /** The step each reason stands under. */
  const said = () => {
    const out: Record<number, string> = {};
    let step = 0;
    for (const n of page.draw()) {
      if (n.props.accessibilityRole === "checkbox") step++;
      else if (n.type === "Notice" && n.props.error) out[step] = textIn(n);
    }
    return out;
  };
  const tick = async (n: number) => {
    steps()[n - 1].props.onPress();
    await settle();
    return said();
  };
  assert.deepEqual(await tick(1), { 1: "First reason." });
  refuse = "Second reason.";
  assert.deepEqual(await tick(3), { 1: "First reason.", 3: "Second reason." });
  refuse = "";
  assert.deepEqual(await tick(2), { 1: "First reason.", 3: "Second reason." }, "another step's save takes neither away");
  assert.deepEqual(await tick(1), { 3: "Second reason." });
  press(page.draw(), "End this event");
  await press(page.draw(), "Confirm end event");
  assert.deepEqual(said(), {}, "what was said about an ended event goes with it");
});

test("S-725: taking the old event back takes away what was said about the new one's ticks", async (t) => {
  const { data } = appStores(t, new Disk());
  await data.crisisStore.load();
  const old = { protocol: "bronchospasm-severe", startedAt: Date.now() - 60_000, checked: ["1"] };
  await data.crisisStore.update(() => [old]);
  let cleared = 0;
  const box = screen("features/V1CrisisEvent.tsx", data);
  const draw = () => box.draw("EarlierV1Event", { protocol: old.protocol, startedAt: data.crisisStore.snapshot().data[0]?.startedAt, onCleared: () => cleared++ });
  press(draw(), "Start a new event");
  await settle();
  assert.equal(cleared, 1);
  press(draw(), "Undo new event");
  await settle();
  assert.deepEqual([data.crisisStore.snapshot().data, cleared], [[old], 2]);
});

/** The pages that keep their work in one store, and that store's saved text. */
const PAGES: [file: string, key: string, name: string, params?: object][] = [
  ["app/(tabs)/or/index.tsx", "gas:crisis:v1", "crisis progress"],
  ["app/(tabs)/or/crisis/[protocolId].tsx", "gas:crisis:v1", "crisis progress", { protocolId: "mh" }],
  ["app/(tabs)/today/pediatric-setup.tsx", "gas:pediatric:v1", "pediatric preparation"],
  ["app/(tabs)/today/preflight.tsx", "gas:checklist:v1", "preparation session"],
  ["app/(tabs)/today/about.tsx", "gas:preferences:v1", "preferences"],
];
const RAW = /in JSON|Unexpected token|position \d|property name/;

test("S-728: a page whose saved data cannot be read says so in words, with the way out, never in the phone's own", async (t) => {
  for (const [file, key, name, params = {}] of PAGES) {
    const disk = new Disk();
    disk.manifest[key] = "{oops";
    const { data } = appStores(t, disk);
    await Promise.all(data.allStores.map(({ store }) => store.load()));
    const hurt = data.allStores.find((s) => s.name === name)!.store;
    assert.match(hurt.snapshot().error ?? "", RAW, `${key}: the store keeps the phone's own words`);
    const page = screen(file, data, {
      "expo-router": { useLocalSearchParams: () => params, useRouter: () => ({ push() {}, setParams() {} }), useNavigation: () => ({}), useFocusEffect: () => {}, Redirect: "Redirect", Link: "Link" },
      "features/useSeenAt": { useSeenAt: () => Date.now() },
      "features/AppLock": { useLock: () => ({ locked: false }), Private: "Private", UnlockCard: "UnlockCard", AppLockSettings: "AppLockSettings" },
      "features/StoreHealth": DRAWN,
    });
    const words = has(page.draw(), "Notice").filter((n) => n.props.error).map(textIn);
    assert.equal(words.length, 1, `${file}: ${words.join(" | ")}`);
    assert.match(words[0], new RegExp(`^Gas could not read your ${name} on this phone.*Storage recovery`), file);
    assert.doesNotMatch(page.draw().map(textIn).join(" "), RAW, file);
  }
});

test("S-728: no page draws a store's own error, and a restore of an unreadable copy says so in words", async (t) => {
  const files = ["app", "features", "components"].flatMap((d) =>
    (readdirSync(resolve(__dirname, "..", d), { recursive: true }) as string[]).filter((f) => f.endsWith(".tsx")).map((f) => join(d, f)));
  for (const f of files) {
    const text = fileText(f);
    // `error` is useStore's here; a component's own state or prop of that name is another thing.
    const fromStore = /\berror\b[^;]{0,40}\}\s*=\s*useStore\(|const error = useStoreSelect\(/.test(text);
    if (fromStore) assert.doesNotMatch(text, /<Notice error>\s*\{\s*\(?error\b/, f);
    assert.doesNotMatch(text, /<Notice error>\{(\w+\.error|error \|\|)/, f);
  }
  const disk = new Disk();
  disk.manifest["gas:crisis:v1"] = "{oops";
  disk.manifest["gas:crisis:v1:previous"] = "{oops too";
  const { data } = appStores(t, disk);
  await data.crisisStore.load();
  await assert.rejects(data.crisisStore.recoverPrevious(), (e: Error) => !RAW.test(e.message));
});

test("S-728: a restore refused on data that reads well is not called unreadable; a change refused after it still is said", async (t) => {
  const refused = /No previous backup is available\./;
  for (const [file, , name, params = {}] of PAGES) {
    const { data } = appStores(t, new Disk());
    await Promise.all(data.allStores.map(({ store }) => store.load()));
    const { store } = data.allStores.find((s) => s.name === name)!;
    await assert.rejects(store.recoverPrevious(), refused);
    assert.match(store.snapshot().error ?? "", refused, "the store keeps why");
    const page = screen(file, data, {
      "expo-router": { useLocalSearchParams: () => params, useRouter: () => ({ push() {}, setParams() {} }), useNavigation: () => ({}), useFocusEffect: () => {}, Redirect: "Redirect", Link: "Link" },
      "features/useSeenAt": { useSeenAt: () => Date.now() },
      "features/AppLock": { useLock: () => ({ locked: false }), Private: "Private", UnlockCard: "UnlockCard", AppLockSettings: "AppLockSettings" },
      "features/StoreHealth": DRAWN,
    });
    assert.deepEqual(has(page.draw(), "Notice").filter((n) => n.props.error).map(textIn), [], file);
  }
  // Today's and Log's notice, for every store with a "Restore previous ..." button. On this phone Gas is still on the older
  // stores, so the four lists of cases have one too; one of the lists is damaged, and stays the only one named.
  const disk = await oldPhone({ log: [row("G-AAAA1")], pages: [] });
  disk.manifest[OLD_KEYS.pages] = "{oops";
  for (const key of Object.keys(disk.manifest)) if (/:previous$|preferences/.test(key)) delete disk.manifest[key];
  const { data, raw } = appStores(t, disk);
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  assert.ok(data.caseRecords.onOld);
  for (const { store } of data.allStores) await assert.rejects(store.recoverPrevious(), refused);
  const words = (part: string, props = {}) => has(screen("features/StoreHealth.tsx", data).draw(part, props), "Notice").map(textIn).join(" | ");
  assert.match(words("StoreHealth"), /^Gas could not read your cases on this phone, so [^|]*$/);
  for (const { store, name } of data.allStores)
    assert.match(words("StoreUnread", { store }), name === "cases" ? /^Gas could not read your cases on/ : /^$/, name);
  raw.refuse = () => true;
  await assert.rejects(data.checklistStore.update((v) => ({ ...v })));
  assert.match(words("StoreHealth"), /^Your last change to your preparation session was not saved on this phone\..* \| Gas could not read your cases on/);
});

test("S-730: a refused copy is said in the footer above Copy summary, spoken once, and goes when a copy works", async (t) => {
  const { data } = appStores(t, new Disk());
  await data.crisisStore.load();
  let answer = () => Promise.reject<boolean>(new Error("no"));
  const page = screen("app/(tabs)/or/crisis/[protocolId].tsx", data, {
    "expo-router": { useLocalSearchParams: () => ({ protocolId: "mh" }), Redirect: "Redirect" },
    "features/useSeenAt": { useSeenAt: () => Date.now() },
    "expo-clipboard": { setStringAsync: () => answer() },
  });
  const copy = async () => {
    page.draw().find((n) => /^Copy summary|^Summary copied/.test(n.props.title ?? ""))!.props.onPress();
    await settle();
  };
  const said = () => {
    const tree = page.draw();
    const footer = tree.findIndex((n) => n.type === "ScreenFooter");
    return tree.flatMap((n, i) => (n.type === "Notice" && n.props.error ? [`${i > footer ? "footer" : "page"}: ${textIn(n)}`] : []));
  };
  page.draw().find((n) => n.props.spoken?.startsWith("1. "))!.props.onPress();
  await settle();
  await copy();
  assert.deepEqual(said(), ["footer: This device did not copy the summary."]);
  assert.deepEqual(page.spoken, ["This device did not copy the summary."]);
  answer = () => Promise.resolve(true);
  await copy();
  assert.deepEqual(said(), []);
  answer = () => Promise.resolve(false);
  await copy();
  assert.equal(said().length, 1, "a browser's refusal is one too");
});

test("S-730: from AX1 the footer says it in two words with a cross beside them, so the steps keep the screen", async (t) => {
  const { data } = appStores(t, new Disk());
  await data.crisisStore.load();
  const page = screen("app/(tabs)/or/crisis/[protocolId].tsx", data, {
    "expo-router": { useLocalSearchParams: () => ({ protocolId: "mh" }), Redirect: "Redirect" },
    "features/useSeenAt": { useSeenAt: () => Date.now() },
    "expo-clipboard": { setStringAsync: () => Promise.reject(new Error("no")) },
  });
  page.draw().find((n) => n.props.spoken?.startsWith("1. "))!.props.onPress();
  await settle();
  press(page.draw(), "Copy summary");
  await settle();
  const said = (scale: number) =>
    at(scale, () => {
      const tree = page.draw();
      return [has(tree, "Notice").filter((n) => n.props.error).map(textIn), has(tree, "CloseMessage").length];
    });
  const whole = [["This device did not copy the summary."], 0];
  assert.deepEqual([1, 1.35].map(said), [whole, whole]);
  assert.deepEqual([AX1, AX5].map(said), [[["Not copied."], 1], [["Not copied."], 1]]);
  assert.deepEqual(page.spoken, ["This device did not copy the summary."], "a screen reader hears the whole sentence");
  at(AX5, () => has(page.draw(), "CloseMessage")[0].props.onPress());
  assert.deepEqual(said(AX5), [[], 0]);
});

const quick = (t: TestContext, q: object, scale = AX5) =>
  at(scale, () => {
    const s = screen("features/log/QuickLog.tsx", appStores(t, new Disk()).data, {
      "components/ui": { usePageWidth: () => 375, Button: "Button", Notice: "Notice", ScreenFooter: "ScreenFooter", Txt: "Txt" },
      "features/log/quickLogState": { useQuickLogState: () => ({ acgme: true, cases: [], savedAll: [], error: null, failure: "", note: "", saved: null, removed: null, draft: null, toConfirm: [], ...q }) },
      "features/log/logListsModel": { cardTitle: () => "Hernia" },
      "features/log/receiptModel": { receiptUndo: () => true },
      "components/ui/Row": { ACCESSIBILITY_SCALE: 1.35 },
    });
    s.draw("QuickLogProvider", { children: null });
    return s.draw("LogFooter", { children: null });
  });

test("S-733: at large text the footer names what was refused, and a cross beside it puts it away", (t) => {
  const cleared: string[] = [];
  const footer = quick(t, { failure: "The whole reason.", failureShort: "Not deleted.", setFailure: (s: string) => cleared.push(s) });
  assert.deepEqual(has(footer, "Notice").map(textIn), ["Not deleted."]);
  has(footer, "CloseMessage")[0].props.onPress();
  assert.deepEqual(cleared, [""]);
  // At the default size the whole reason is there, as before.
  const plain = quick(t, { failure: "The whole reason.", failureShort: "Not deleted." }, 1);
  assert.deepEqual([has(plain, "Notice").map(textIn), has(plain, "CloseMessage").length], [["The whole reason."], 0]);
  const list = flatText("features/CaseList.tsx");
  assert.equal(list.match(/remove\(c\)\.catch\(notDeleted\)/g)?.length, 2);
  assert.match(list, /failed\(error, "Not deleted\."\)/);
});

test("S-733: a pinned Undo has its cross beside it, on one line, so the footer grows no taller", (t) => {
  const closed: string[] = [];
  const close = { saved: () => closed.push("saved"), removed: () => closed.push("removed"), note: () => {} };
  const saved = { caseId: "G-AAAA1" };
  for (const [q, title] of [
    [{ saved, savedAll: [saved], close }, "Undo save"],
    [{ removed: { entry: { case: { caseId: "G-AAAA2" } }, undo() {}, over: null }, close }, "Undo delete"],
  ] as const) {
    const footer = quick(t, q);
    const undo = has(footer, "Button")[0].props;
    assert.equal(undo.title, title);
    assert.ok(undo.textMaxScale >= AX1 && textWidthEstimate(title, 17) * undo.textMaxScale <= 375 - 40 - 48 - 36, `${title} on one line`);
    has(footer, "CloseMessage")[0].props.onPress();
  }
  assert.deepEqual(closed, ["saved", "removed"]);
});

test("S-723: the offer of a likely procedure takes the place of the note box's empty lines and comes up over the buttons", () => {
  const sheet = flatText("features/capture/CaptureSheet.tsx");
  // K1, table procedure: was `!!near` alone. On a phone as short as an SE the box has no empty lines from the start.
  assert.match(sheet, /<Field label="Note or board" multiline [^>]*onChange=\{change\} snug=\{sheet && \(short \|\| !!near\)\} \/> (\{\/\*[^]*?\*\/\} )?\{near \? \( <Revealed> <NearOffer /);
  assert.match(fileText("components/ui/Field.tsx"), /minHeight: multiline && !snug \? 110 :/);
  // iPhone SE: 193 pt between the sheet's bar and its two pinned buttons. The box starts at 84; a line of it is 24.
  const view = 193, box = 84;
  for (const lines of [1, 2]) {
    const offerY = box + 26 + 24 * lines + 12, offer = 48 + 12 + 48;
    const y = focusScrollY({ fieldY: offerY, fieldHeight: offer, scrollY: 0, viewportHeight: view, maxScrollY: 900, margin: 12 })!;
    assert.ok(offerY >= y && offerY + offer <= y + view, "both buttons of the offer are in view");
    assert.ok(box + 13 + 24 * (lines - 1) >= y, `the last of ${lines} lines typed stays in view`);
  }
});

test("S-731: from AX1 a set's labels and a row's title grow only while their longest word is whole; below that as before", (t) => {
  const { data } = appStores(t, new Disk());
  const labels = (scale: number) => {
    const caps: (number | undefined)[] = [];
    at(scale, () => {
      const tree = screen("components/ui/Choice.tsx", data).draw("Choice", { label: "Show", options: ["All", "Any complication"], value: "All", onChange() {} });
      caps.push(...has(tree, "Button").map((b) => b.props.textMaxScale));
    });
    return caps;
  };
  assert.deepEqual(labels(1), [undefined, undefined]);
  for (const cap of labels(AX5)) assert.ok(cap! >= AX1 && textWidthEstimate("complication", 16) * cap! <= 375 - 40 - 36, `${cap}`);
  const row = (scale: number) =>
    at(scale, () =>
      screen("features/Discovery.tsx", data, {
        "components/ui": { usePageWidth: () => 320, useTheme: () => new Proxy({}, { get: () => new Proxy({}, { get: () => ({}) }) }), Txt: "Txt" },
        "features/AppLock": { useLock: () => ({ locked: false }) },
      }).draw("EntryRow", { entry: { id: "gas-crisis", kind: "crisis", title: "Crisis protocols", summary: "13 protocols", keywords: [] }, flat: true }).find((n) => n.type === "Txt" && textIn(n) === "Crisis protocols")!.props.maxScale);
  assert.equal(row(1), undefined);
  assert.ok(row(AX5) >= AX1 && textWidthEstimate("protocols", 17) * row(AX5) <= 320 - 72);
});

test("S-729: from AX1 a notice and a card keep 8 pt at their sides, and a caution on a crisis page takes the page's margin too", (t) => {
  const { data } = appStores(t, new Disk());
  /** What the box's sides are drawn with; the later style wins. */
  const sides = (scale: number, file: string, part: string) => {
    const box = at(scale, () => screen(file, data, { "components/ui/Row": { ACCESSIBILITY_SCALE: 1.35 }, "components/ui/styles": { s: { card: { padding: 16 } } } }).draw(part, { caution: true, children: "Words" }))[0];
    const style = Object.assign({}, ...[box.props.style].flat().filter(Boolean));
    return style.paddingHorizontal ?? style.padding;
  };
  for (const [file, part] of [["components/ui/Appear.tsx", "Notice"], ["components/ui/Card.tsx", "Card"]] as const)
    assert.deepEqual([1, 1.35, AX1, AX5].map((s) => sides(s, file, part)), [16, 16, 8, 8], part);
  const page = (scale: number) =>
    at(scale, () =>
      screen("app/(tabs)/or/crisis/[protocolId].tsx", data, {
        "expo-router": { useLocalSearchParams: () => ({ protocolId: "mh" }), Redirect: "Redirect" },
        "features/useSeenAt": { useSeenAt: () => Date.now() },
      }).draw().filter((n) => n.props.style?.marginHorizontal === -12 && has([n.props.children].flat(), "Notice").length).length);
  assert.equal(page(1), 0);
  // The scope and each caution.
  assert.ok(page(AX5) >= 2);
});

test("S-727: a library page tells its text how wide its column is, in Quick view, in More and in In-depth", () => {
  const page = flatText("app/library/[id].tsx");
  assert.equal(page.match(/<Highlighted /g)?.length, page.match(/<Highlighted [^>]*column=\{column\}/g)?.length);
  assert.equal(page.match(/<Line /g)?.length, page.match(/<Line [^>]*column=\{column\}/g)?.length);
  const line = flatText("features/QuickLine.tsx");
  assert.equal(line.match(/<Highlighted /g)?.length, line.match(/<Highlighted [^>]*column=\{column\}/g)?.length);
});

test("S-732: the crisis list's check tells the app its text size", () => {
  const script = fileText("../scripts/crisis-large-text-check.js");
  assert.match(script, /serveExport\(dist, fontScale\)/);
  assert.match(script, /at\(AX5, foldCheck\)/);
  assert.match(script, /r\.firstLine\.bottom <= r\.fold/, "the rule is as it was: a protocol on the first screen");
});
