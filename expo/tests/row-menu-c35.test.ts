/**
 * C3.5 (T-C3.5): the menu of a row held down in the Library's results: Save or Remove favorite, and nothing else. It stands only
 * on a page that shows the same star, never on a row that says something of the resident, and never while Gas is locked or not in
 * front. Synthetic data only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { catalog } from "../content/catalog";
import { toolDefinitions } from "../content/tools";
import { palettes } from "../constants/theme";
import { fileText } from "./helpers/source";
import { nativeBinary, typesOf, wordsOf, type Drawn, type El } from "./helpers/nativeBinary";
import { appStores, screen } from "./helpers/screen";
import { Disk } from "./helpers/iosStorage";

type Props = Record<string, any>;
const MODULE = "ExpoRouterNativeLinkPreview";
const drug = catalog.find((e) => e.kind === "drug")!;
const tool = catalog.find((e) => toolDefinitions.some((x) => x.id === e.id))!;
const crisis = catalog.find((e) => e.kind === "crisis" && e.id !== "gas-crisis")!;

/** An iPhone whose root is the app's own menu provider. */
function phone({ present = [MODULE], os = "ios", caseId, refuse = false }: { present?: string[]; os?: "ios" | "web"; caseId?: string; refuse?: boolean } = {}) {
  const lock = { locked: false, hidden: false, ready: true, canLock: true };
  const prefs = { data: { favorites: [] as string[] }, loaded: true };
  const pushed: unknown[] = [];
  const recents: string[] = [];
  const toggled: string[] = [];
  const reader = { on: false };
  /** Set: the phone has not answered the write yet. */
  const slow: { answer?: () => void } = {};
  const store = { snapshot: () => prefs };
  const bin = nativeBinary({
    present,
    os,
    given: {
      "services/data": {
        preferencesStore: store,
        appLockStore: { snapshot: () => ({ data: {} }) },
        usePreference: () => "standard",
        useStore: () => prefs,
        useStoreSelect: (s: typeof store, f: (x: typeof prefs) => unknown) => (s === store ? f(s.snapshot()) : undefined),
        recordRecent: async (id: string) => void recents.push(id),
        toggleFavorite: async (id: string) => {
          if (refuse) throw new Error("full");
          if ("answer" in slow) await new Promise<void>((done) => void (slow.answer = done));
          toggled.push(id);
          // As the store does: what is drawn next is what was written.
          prefs.data = { favorites: prefs.data.favorites.includes(id) ? [] : [id] };
        },
      },
      "services/haptics": { feel: () => {} },
      "services/lockSession": { LockSession: class { snapshot = () => lock; subscribe = () => () => {}; } },
      "content/sharedValues": { clearWhenAway() {}, clearWhenLocked() {}, clearWhenOff() {} },
      "components/ui/useReducedMotion": { useReducedMotion: () => false },
      "components/ui": { Notice: "Notice", Txt: "Txt", useTheme: () => palettes.light, usePageWidth: () => 375, Toast: "Toast", MessageFooter: "MessageFooter" },
      "components/ui/useScreenReader": { useScreenReader: () => reader.on },
      "components/ui/clinical": { IconBox: "IconBox", RowBleed: { stack: [16] } },
      "features/case/undoDelete": { refusedText: () => "The phone is full." },
      "features/case/usePageCase": { usePageCase: () => caseId, useCaseRouter: () => ({ push: (to: unknown) => pushed.push(to) }) },
    },
  });
  const { EntryRow } = bin.load("features/Discovery");
  const { RowMenu } = bin.load("components/shell/RowMenu");
  const { PaletteContext } = bin.load("components/ui/theme");
  const draw = (props: Props): Promise<Drawn[]> => bin.render(bin.h(PaletteContext.Provider, { value: palettes.light }, bin.h(RowMenu, null, bin.h(EntryRow, props))) as El);
  const { StarSaid } = bin.load("features/library/StarSaid");
  /** The Library's own message, as the page draws it now. */
  const message = async () => (await bin.render(bin.h(StarSaid))).find((n) => n.type === "Toast")?.props;
  return { bin, draw, lock, prefs, pushed, recents, toggled, reader, slow, message };
}
const menus = (tree: Drawn[]) => typesOf(tree).filter((t) => t.startsWith("native:"));
const pressable = (tree: Drawn[]) => tree.find((n) => n.props.onPress && n.props.accessibilityRole === "button")!;
const item = (tree: Drawn[]) => tree.find((n) => n.props.title && n.props.icon)!;

test("T-C3.5: a result held down gives its page's star; a tap opens the page once, through the row's link, with its case", async () => {
  const p = phone({ caseId: "case-1" });
  const opened: string[] = [];
  const row = { entry: drug, flat: true, holds: true, onOpen: () => opened.push("search kept") };
  const tree = await p.draw(row);
  assert.ok(menus(tree).length > 0);
  assert.ok(!typesOf(tree).some((t) => /Preview$|LinkPreviewView/.test(t)), "no preview");
  assert.deepEqual([item(tree).props.title, item(tree).props.icon, item(tree).props.destructive], ["Save favorite", "star", undefined]);
  assert.equal(tree.filter((n) => n.props.title && n.props.icon).length, 1, "one item");
  const link = tree.find((n) => n.type === "Link")!;
  assert.deepEqual([link.props.asChild, link.props.push], [true, true]);
  assert.deepEqual(link.props.href, { pathname: "/library/[id]", params: { id: drug.id, caseId: "case-1" } });
  // The row's own press keeps what it kept and goes nowhere: the link does, after it.
  pressable(tree).props.onPress({ nativeEvent: {} });
  assert.deepEqual([opened, p.recents, p.pushed], [["search kept"], [drug.id], []]);
  assert.equal(pressable(tree).props.role, "button", "the link says link, and the row's own word is the last one (S-846)");
  // The link spreads its child's style, so a function or a list would lose the row its look.
  const handed = [link.props.children].flat()[0].props.children.props;
  assert.equal(Object.getPrototypeOf(handed.style), Object.prototype);
  assert.equal(handed.style.minHeight, 64);
  await item(tree).props.onPress();
  assert.deepEqual(p.toggled, [drug.id]);
  assert.deepEqual([item(await p.draw(row)).props.title, item(await p.draw(row)).props.icon], ["Remove favorite", "star.slash"]);
});

test("T-C3.5: locked, or not in front, there is no menu and an open one's row is gone; its item does nothing by then", async () => {
  const p = phone();
  const row = { entry: drug, flat: true, holds: true };
  const before = item(await p.draw(row));
  for (const state of ["locked", "hidden"] as const) {
    p.lock[state] = true;
    const tree = await p.draw(row);
    assert.deepEqual(menus(tree), [], state);
    assert.ok(!typesOf(tree).includes("Link"), state);
    await before.props.onPress();
    assert.deepEqual(p.toggled, [], state);
    // It is the row it was: a tap opens the page itself.
    pressable(tree).props.onPress({ nativeEvent: {} });
    assert.deepEqual(p.pushed.splice(0), [{ pathname: "/library/[id]", params: { id: drug.id } }]);
    p.lock[state] = false;
  }
  assert.ok(menus(await p.draw(row)).length > 0);
});

test("T-C3.5: no menu on a crisis row, on a row that was not said to have one, or until the saved pages are read", async () => {
  const p = phone();
  assert.deepEqual(menus(await p.draw({ entry: crisis, flat: true, holds: true })), []);
  assert.deepEqual(menus(await p.draw({ entry: drug, flat: true })), []);
  assert.deepEqual(menus(await p.draw({ entry: drug, flat: true, holds: true, href: "/elsewhere" })), []);
  p.prefs.loaded = false;
  const tree = await p.draw({ entry: drug, flat: true, holds: true });
  assert.deepEqual(menus(tree), []);
  assert.equal(tree.find((n) => n.type === "Link")?.props.push, true, "a plain link, which still opens the page");
});

test("T-C3.5: a phone without the module, and the web, draw the row as it was", async () => {
  for (const where of [{ present: [] }, { os: "web" as const }]) {
    const p = phone(where);
    const tree = await p.draw({ entry: drug, flat: true, holds: true });
    assert.deepEqual([menus(tree), typesOf(tree).includes("Link"), pressable(tree).props.role], [[], false, undefined]);
    pressable(tree).props.onPress({ nativeEvent: {} });
    assert.equal(p.pushed.length, 1);
  }
});

test("T-C3.5: a star the phone refused is said at the row", async () => {
  const p = phone({ refuse: true });
  const row = { entry: drug, flat: true, holds: true };
  await item(await p.draw(row)).props.onPress();
  assert.equal(await p.message(), undefined, "not said to be saved");
  const tree = await p.draw(row);
  assert.ok(typesOf(tree).includes("Notice"));
  assert.match(wordsOf(tree), /The phone is full\./);
});

test("T-C3.5: a star saved or removed from the menu is said by the Library, for three seconds, each time", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const p = phone();
  const row = { entry: drug, flat: true, holds: true };
  assert.equal(await p.message(), undefined);
  const press = async () => item(await p.draw(row)).props.onPress();
  await press();
  const first = (await p.message())!;
  assert.deepEqual([first.message, first.onClose, first.onUndo], ["Saved to Favorites", undefined, undefined]);
  t.mock.timers.tick(2900);
  assert.equal((await p.message())?.message, "Saved to Favorites");
  t.mock.timers.tick(200);
  assert.equal(await p.message(), undefined, "its time is over");
  await press();
  assert.equal((await p.message())?.message, "Removed from Favorites");
  // The next one comes while the last still stands: its own three seconds.
  t.mock.timers.tick(2000);
  await press();
  assert.equal((await p.message())?.message, "Saved to Favorites");
  t.mock.timers.tick(2000);
  assert.equal((await p.message())?.message, "Saved to Favorites");
  // With VoiceOver on it waits to be closed, as every message does.
  p.reader.on = true;
  await press();
  const kept = (await p.message())!;
  t.mock.timers.tick(60_000);
  assert.equal((await p.message())?.message, "Removed from Favorites");
  kept.onClose();
  assert.equal(await p.message(), undefined);
});

test("T-C3.5: nothing is said of a star once Gas is locked or not in front, then or when it comes back", async () => {
  const row = { entry: drug, flat: true, holds: true };
  for (const state of ["locked", "hidden"] as const) {
    // Saved, and Gas covered before the phone had answered.
    const p = phone();
    p.slow.answer = undefined;
    const press = item(await p.draw(row)).props.onPress();
    await new Promise((done) => setImmediate(done));
    p.lock[state] = true;
    assert.equal(await p.message(), undefined, `${state}, before the answer`);
    p.slow.answer!();
    await press;
    assert.deepEqual(p.toggled, [drug.id], state);
    assert.equal(await p.message(), undefined, state);
    p.lock[state] = false;
    assert.equal(await p.message(), undefined, `${state}, then back`);
    // Said, and Gas covered while the message stands.
    delete p.slow.answer;
    await item(await p.draw(row)).props.onPress();
    assert.equal((await p.message())?.message, "Removed from Favorites");
    p.lock[state] = true;
    assert.equal(await p.message(), undefined, `${state}, in its time`);
    p.lock[state] = false;
    assert.equal(await p.message(), undefined, `${state}, in its time, then back`);
    p.bin.close();
  }
});

test("T-C3.5: the Library draws the message once, at its foot", () => {
  const code = fileText("features/Discovery.tsx");
  assert.equal(code.split("<StarSaid />").length, 2);
  // C3.7 (S-888 item 62), table procedure: was always there; not while the four ways in are, whose Crisis tile it covered.
  assert.match(code, /\{!query && root \? null : <StarSaid \/>\}\s*<\/Screen>/);
  assert.match(fileText("features/library/StarSaid.tsx"), /<MessageFooter>/);
});

test("T-C3.5: the menu stands on every page that shows the star, under the page's own id, and on no other", async (t) => {
  const { data } = appStores(t, new Disk());
  const { showsStar } = screen("features/library/useRowMenu.ts", data).module as { showsStar: (to: unknown) => boolean };
  const { entryRoute } = screen("features/Discovery.tsx", data).module as { entryRoute: (e: unknown) => any };
  const others = ["DrugDetail", "Labs", "AcidBase", "Anticoagulation"];
  // Those four pages draw their own star; each names itself, and a drug page takes the id it was opened with.
  const stars: Record<string, RegExp> = { DrugDetail: /<FavoriteIcon id=\{id\} \/>/, Labs: /<FavoriteIcon id="labs" \/>/, AcidBase: /<FavoriteIcon id="abg" \/>/, Anticoagulation: /<FavoriteIcon id="anticoag" \/>/ };
  for (const f of others) assert.match(fileText(`features/${f}.tsx`), stars[f]);
  const own: Record<string, string> = { Labs: "labs", AcidBase: "abg", Anticoagulation: "anticoag" };
  let with_ = 0;
  for (const entry of catalog) {
    const to = entryRoute(entry);
    const says = showsStar(to);
    const at = typeof to === "object" ? to.pathname : to;
    let shows: string | undefined;
    if (at === "/tool/[id]") shows = toolDefinitions.find((x) => x.id === entry.id)?.id;
    else if (at === "/library/[id]") {
      const page = screen("app/library/[id].tsx", data, {
        "expo-router": { useLocalSearchParams: () => ({ id: entry.id }) },
        ...Object.fromEntries(others.map((f) => [`features/${f}`, { __esModule: true, default: f }])),
      });
      const tree = page.draw();
      const special = tree.find((n) => others.includes(n.type as string));
      const star = tree.find((n) => n.type === "FavoriteIcon");
      if (!special) shows = star?.props.id;
      else shows = own[special.type as string] ?? (special.props.drug ? `drug-${special.props.drug.id}` : special.props.entry?.id);
    }
    assert.equal(says, shows === entry.id, `${entry.id} opens ${at}: its page's star is ${shows}`);
    if (says) with_++;
  }
  assert.ok(with_ > 100, `${with_}`);
  assert.ok(showsStar(entryRoute(tool)));
});

test("T-C3.5: only the results' rows have a menu, and the app's root installs it once", () => {
  const walk = (dir: string): string[] => readdirSync(join(__dirname, "..", dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${dir}/${e.name}`) : /\.tsx$/.test(e.name) ? [`${dir}/${e.name}`] : []));
  const code = (f: string) => fileText(f).replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
  const files = ["app", "components", "features"].flatMap(walk);
  assert.deepEqual(files.filter((f) => /^\s+holds$|\sholds(=|\s*\/?>)/m.test(code(f))), ["features/Discovery.tsx"]);
  const discovery = code("features/Discovery.tsx");
  // Taken, named, asked and, once, given.
  assert.deepEqual(discovery.match(/.*\bholds\b.*/g)?.map((l) => l.trim()), ["holds = false,", "holds?: boolean;", "const menu = Menu !== null && holds && !href && showsStar(entryRoute(entry));", "holds"]);
  assert.match(discovery.slice(discovery.indexOf("function ResultRow("), discovery.indexOf("function ShowAllRow(")), /^\s+holds$/m);
  // A case of the resident's is another row, which knows nothing of a menu.
  assert.doesNotMatch(discovery.slice(discovery.indexOf("function CaseHit("), discovery.indexOf("type CaseRow")), /Menu/);
  assert.deepEqual(files.filter((f) => /RowMenuContext\.Provider/.test(code(f))), ["components/shell/RowMenu.ios.tsx"]);
  assert.equal(code("app/_layout.tsx").split("<RowMenu>").length, 2);
});
