/**
 * C2.5 (T-C2.5): the system's own bar on every page of the kit. Screen hands it items and takes the ground away, or keeps the
 * React controls on the solid bar: one answer for both (components/ui/BarSystem.tsx). A page's items change only when what
 * they are changes, and never while the page is not in front (S-117, D-74). Beside crisis-chip, header-crisis-blurred and
 * header-right-empty, which hold the React bar and are not touched.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import * as React from "react";
import { orDim, palettes } from "../constants/theme";
import type { BarAction } from "../content/barItems";
import { catalog, procedureRedirects } from "../content/catalog";
import { drugReferences } from "../content/drugs";
import { setNote } from "../content/entryNotes";
import * as native from "../content/native";
import { toolDefinitions } from "../content/tools";
import * as drugPages from "../features/drugPage";
import { barGuard, BOUNCE_MS } from "../utils/tapGuard";
import { Disk } from "./helpers/iosStorage";
import { common, phone as iphone } from "./helpers/keyboardPhone";
import { nativeBinary } from "./helpers/nativeBinary";
import { appStores, nodes, screen } from "./helpers/screen";
import { fileText, ROOT } from "./helpers/source";

type Props = { title?: string; back?: boolean; crisis?: boolean; onBack?: () => void; actions?: unknown; barActions?: (BarAction | null)[] };
type Item = BarAction & { selected?: boolean };

/** One page of the kit on an iPhone with the system's own bar (`clear`) or without, and what it told its stack. */
function page(t: TestContext, { path, props = {}, clear = true, routes = 1, name = "x", profile = "production", front = true }: {
  path: string; props?: Props; clear?: boolean; routes?: number; name?: string; profile?: string; front?: boolean;
}) {
  const { data } = appStores(t, new Disk());
  // The clock of the bar's guard: each test's presses are far apart unless it says otherwise.
  const phone = { path, front, clear, at: (guardClock += 60_000), locked: false };
  t.mock.method(performance, "now", () => phone.at);
  t.mock.method(Date, "now", () => phone.at);
  /** isFocused() while a screen is drawn gives the answer from before the navigation (expo-router's own warning). */
  let drawing = false;
  const told: Record<string, unknown>[] = [];
  const went: unknown[] = [];
  const s = screen("components/ui/index.tsx", data, {
    ...common(),
    "expo-router": {
      useNavigation: () => navigation,
      usePathname: () => phone.path,
      useRoute: () => ({ key: "here", name }),
      useRouter: () => router,
    },
    "expo-router/react-navigation": { HeaderHeightContext: { value: 74 } },
    "expo-constants": { __esModule: true, default: { expoConfig: { extra: { buildProfile: profile } } } },
    "features/V1Frame": { useTitleOnScroll: () => ({}) },
    "components/ui/StackPlace": { useAnotherUnder: () => routes > 1 },
    "components/ui/BarSystem": { useSystemBar: () => phone.clear, barGround: (_: unknown, on: boolean) => ({ ground: on ? "clear" : "solid" }), SystemItems: "SystemItems" },
  }, () => void (drawing = false));
  const navigation = {
    getParent: () => undefined,
    getState: () => undefined,
    isFocused: () => (drawing ? true : phone.front),
    setOptions: (o: Record<string, unknown>) => void told.push(o),
  };
  const router = { push: (to: unknown) => void went.push(to), back: () => void went.push("back"), replace: (to: unknown) => void went.push(to), canGoBack: () => true };
  let given: Props = props;
  let tree: ReturnType<typeof s.draw> = [];
  /** Every list the bar was handed at the right, one after the other. */
  const handed: string[][] = [];
  const once = () => {
    drawing = true;
    tree = s.draw("Screen", { title: "A page", ...given });
    const now = (side("right") ?? []).map((x) => x.title);
    if (String(now) !== String(handed.at(-1) ?? [])) handed.push(now);
  };
  // Three times: React draws again when a layout effect changed what is held, the path first and then the items.
  const draw = (more: Props = {}) => {
    given = { ...given, ...more };
    for (let i = 0; i < 3; i++) once();
  };
  function side(placement: string) {
    return tree.find((n) => n.type === "SystemItems" && n.props.placement === placement)?.props.items as Item[] | undefined;
  }
  draw();
  return {
    phone, draw, told, went, handed, tree: () => tree,
    right: () => side("right"), left: () => side("left"),
    names: () => (side("right") ?? []).map((x) => x.title),
    option: (key: string) => told.filter((o) => key in o).at(-1)?.[key],
    press: (title: string) => [...(side("left") ?? []), ...(side("right") ?? [])].find((x) => x.title === title)!.onPress(),
    close: s.close,
  };
}
let guardClock = 0;
const note = (more: object = {}): BarAction => ({ key: "note", title: "Add a note", icon: "square.and.pencil", iconOnly: true, onPress: () => {}, ...more });
const star = (more: object = {}): BarAction => ({ key: "star", title: "Save favorite", icon: "star", iconOnly: true, selected: false, onPress: () => {}, ...more });

test("C2.5 (D-74): one Crisis item on a pushed page and on Plan and Log; none on Today, OR, Library, the crisis list and a protocol", (t) => {
  const crisis = (path: string, props: Props = {}, name = "x") => {
    const p = page(t, { path, props, name });
    const n = p.names().filter((x) => x === "Crisis").length;
    p.close();
    return n;
  };
  for (const path of ["/library/drug-1", "/tool/lidocaine", "/case/x", "/log/new-case", "/weekly-review"]) assert.equal(crisis(path, { back: true }), 1, path);
  for (const path of ["/plan", "/log"]) assert.equal(crisis(path), 1, path);
  for (const path of ["/", "/today", "/or", "/library"]) assert.equal(crisis(path), 0, path);
  assert.equal(crisis("/or/crisis", { back: true, crisis: false }, "crisis/index"), 0);
  assert.equal(crisis("/or/crisis/mh", { back: true, crisis: false }, "crisis/[protocolId]"), 0);
});

test("C2.5: items and no ground, or the React controls and the solid ground: never one without the other", (t) => {
  const p = page(t, { path: "/library/drug-1", props: { back: true, actions: "icons", barActions: [note(), star()] }, routes: 2 });
  const system = () => {
    assert.deepEqual(p.names(), ["Add a note", "Save favorite", "Crisis"]);
    assert.equal(p.option("ground"), "clear");
    assert.equal(p.option("headerRight"), undefined);
  };
  const react = () => {
    assert.equal(p.right(), undefined);
    assert.equal(p.option("ground"), "solid");
    assert.equal(typeof p.option("headerRight"), "function");
  };
  system();
  p.phone.clear = false; // Glove mode, OR-dim, increased contrast or Reduce Transparency, while the page is open.
  p.draw();
  react();
  p.phone.clear = true;
  p.draw();
  system();
  p.close();
  // The left side: the first page of its stack, and one that says where Back goes, have a Back of Gas's own.
  for (const [why, props, routes] of [["first in its stack", {}, 1], ["its own onBack", { onBack: () => {} }, 2]] as const) {
    const q = page(t, { path: "/library/drug-1", props: { back: true, ...props }, routes });
    for (const clear of [true, false, true]) {
      q.phone.clear = clear;
      q.draw();
      const all = [...(q.left() ?? []), ...(q.right() ?? [])].map((x) => x.title);
      assert.deepEqual(all, clear ? ["Back", "Crisis"] : [], `${why}, ${clear ? "clear" : "solid"}`);
      assert.equal(typeof q.option("headerLeft"), clear ? "undefined" : "function", `${why}, ${clear ? "clear" : "solid"}`);
    }
    q.close();
  }
});

test("C2.5: a crisis page keeps the solid bar and its React controls where every other page has the system's", (t) => {
  for (const [path, name] of [["/or/crisis", "crisis/index"], ["/or/crisis/mh", "crisis/[protocolId]"]]) {
    const p = page(t, { path, name, props: { back: true, crisis: false } });
    assert.equal(p.option("ground"), "solid", path);
    assert.equal(p.tree().some((n) => n.type === "SystemItems"), false, path);
    p.close();
  }
});

test("C2.5 (S-006): Today outside tester builds has no bar, so no toolbar, which would turn it on", (t) => {
  const bare = page(t, { path: "/today" });
  assert.equal(bare.option("headerShown"), false);
  assert.equal(bare.tree().some((n) => n.type === "SystemItems"), false);
  bare.close();
  const tester = page(t, { path: "/today", profile: "testflight" });
  assert.equal(tester.option("headerShown"), true);
  assert.deepEqual(tester.names(), ["Feedback"]);
  tester.close();
});

test("C2.5: drawn again with nothing new, a page hands over the same items; a new press alone is no new item", (t) => {
  const done: string[] = [];
  const p = page(t, { path: "/library/drug-1", props: { back: true, barActions: [note({ onPress: () => done.push("first") })] } });
  const [left, right] = [p.left(), p.right()];
  assert.ok(right!.length === 2 && left!.length === 1);
  p.draw({ barActions: [note({ onPress: () => done.push("second") })] });
  assert.equal(p.right(), right);
  assert.equal(p.left(), left);
  p.press("Add a note");
  assert.deepEqual(done, ["second"], "and the press is the one of now");
  p.draw({ barActions: [note({ title: "Edit note" })] });
  assert.notEqual(p.right(), right);
  assert.deepEqual(p.names(), ["Edit note", "Crisis"]);
  p.close();
});

test("C2.5: a star being saved is not a new item, so a press makes the bar's buttons anew once and not three times", (t) => {
  const p = page(t, { path: "/library/drug-1", props: { back: true, barActions: [star()] } });
  const before = p.right();
  p.draw({ barActions: [star({ busy: true })] });
  assert.equal(p.right(), before);
  p.draw({ barActions: [star({ busy: true, selected: true, title: "Remove favorite", icon: "star.fill" })] });
  const saved = p.right();
  p.draw({ barActions: [star({ busy: false, selected: true, title: "Remove favorite", icon: "star.fill" })] });
  assert.equal(p.right(), saved);
  p.close();
});

test("C2.5 (S-117): Today and the OR root, drawn again under a pushed page with its path, keep their items; so does the ground", (t) => {
  for (const [path, was] of [["/today", ["Feedback"]], ["/or", ["Feedback", "Preferences"]], ["/library", ["Feedback", "Preferences"]]] as const) {
    const p = page(t, { path, profile: "testflight" });
    assert.deepEqual(p.names(), was);
    const [items, told] = [p.right(), p.told.length];
    // The page is pushed: the path is the new page's, and while drawing isFocused() still says yes.
    p.phone.path = "/library/drug-1";
    p.phone.front = false;
    p.draw();
    assert.equal(p.right(), items, `${path}: the same items`);
    assert.equal(p.told.length, told, `${path}: nothing is told to the stack`);
    // Back: in front again, on its own path.
    p.phone.path = path;
    p.phone.front = true;
    p.draw();
    assert.equal(p.right(), items);
    assert.equal(p.told.length, told, `${path}: nor on coming back`);
    p.close();
  }
});

test("C2.5 (D-74): a tab's root first drawn under another page has no item of that page's, and its own once it is in front", (t) => {
  for (const profile of ["production", "testflight"]) {
    const feedback = profile === "testflight" ? ["Feedback"] : [];
    for (const [root, own] of [
      ["/today", feedback],
      ["/or", [...feedback, "Preferences"]],
      ["/library", [...feedback, "Preferences"]],
      ["/plan", [...feedback, "Preferences", "Crisis"]],
    ] as const)
      for (const open of ["/log/new-case", "/log/rotations", "/plan", "/library/drug-1", "/tool/lidocaine", "/case/x", "/or/crisis"]) {
        const p = page(t, { path: open, front: false, profile });
        assert.deepEqual(p.names(), [], `${root}, first drawn on ${open}`);
        p.phone.path = "/log";
        p.draw();
        assert.deepEqual(p.names(), [], `${root}, drawn again on another path`);
        p.phone.path = root;
        p.phone.front = true;
        p.draw();
        assert.deepEqual(p.names(), own, `${root} in front, after ${open}`);
        assert.deepEqual(p.handed, own.length ? [own] : [], `${root}: no other list on the way, after ${open}`);
        assert.equal(p.option("headerShown"), own.length > 0, `${root}: the bar`);
        const [items, told] = [p.right(), p.told.length];
        p.draw();
        assert.equal(p.right(), items, `${root}: held from then on`);
        assert.equal(p.told.length, told);
        p.close();
      }
  }
});

test("C2.5: a page first drawn behind another has no Back item and no note until it is in front", (t) => {
  const p = page(t, { path: "/library/drug-1", front: false, props: { back: true, barActions: [note(), star()] } });
  assert.deepEqual([p.left(), p.right()], [[], []]);
  p.phone.front = true;
  p.draw();
  assert.deepEqual([p.left()!.map((x) => x.title), p.names()], [["Back"], ["Add a note", "Save favorite", "Crisis"]]);
  p.close();
});

test("C2.5 (B-14): the note and the star leave a page that is not in front at once, and come back only when it is", (t) => {
  const p = page(t, { path: "/library/drug-1", props: { back: true, barActions: [note(), star()] } });
  p.phone.front = false;
  p.draw({ barActions: [null, null] });
  assert.deepEqual(p.names(), ["Crisis"]);
  const locked = p.right();
  p.draw({ barActions: [note(), star()] });
  assert.equal(p.right(), locked, "unlocked, and still not in front");
  p.phone.front = true;
  p.draw();
  assert.deepEqual(p.names(), ["Add a note", "Save favorite", "Crisis"]);
  p.close();
});

test("C2.5 (S-117): a page that is not in front takes no added and no changed item until it is", (t) => {
  const p = page(t, { path: "/library/drug-1", props: { back: true, barActions: [note()] } });
  const before = p.right();
  p.phone.front = false;
  for (const barActions of [[note(), star()], [note({ title: "Edit note" })], [note({ title: "Edit note" }), star()]]) {
    p.draw({ barActions });
    assert.equal(p.right(), before);
  }
  p.phone.front = true;
  p.draw();
  assert.deepEqual(p.names(), ["Edit note", "Save favorite", "Crisis"]);
  p.close();
});

test("C2.5 (S-160): locked or still loading, a page's own actions leave no empty glass circle on either bar", (t) => {
  for (const clear of [true, false]) {
    const p = page(t, { path: "/or/crisis", clear, props: { back: true, crisis: false, actions: "icons that draw nothing", barActions: [null, null] } });
    assert.equal(p.option("headerRight"), undefined);
    assert.deepEqual(p.right() ?? [], []);
    p.draw({ barActions: [null, star()] });
    if (clear) assert.deepEqual(p.names(), ["Save favorite"]);
    else assert.equal(typeof p.option("headerRight"), "function");
    p.close();
  }
});

test("C2.5: Back is the system's own above another page, and an item where the page is the first of its stack or says where Back goes", (t) => {
  const above = page(t, { path: "/library/drug-1", props: { back: true }, routes: 2 });
  assert.deepEqual([above.left(), above.option("headerBackVisible"), above.option("gestureEnabled")], [[], true, true]);
  above.close();
  const first = page(t, { path: "/library/drug-1", props: { back: true } });
  assert.deepEqual(first.left()!.map((x) => [x.title, x.icon, x.iconOnly]), [["Back", "chevron.backward", true]]);
  first.press("Back");
  assert.deepEqual(first.went, ["back"]);
  first.close();
  let own = 0;
  const asks = page(t, { path: "/log/new-case", props: { back: true, onBack: () => void own++ }, routes: 2 });
  assert.deepEqual([asks.option("headerBackVisible"), asks.option("gestureEnabled")], [false, false]);
  asks.press("Back");
  assert.deepEqual([own, asks.went], [1, []]);
  asks.close();
});

test("C2.5 (S-838): a tab's root never has the system Back, the crisis list under it or not; OR's tools and every other page keep it", (t) => {
  for (const clear of [true, false]) {
    for (const path of ["/", "/today", "/plan", "/or", "/log", "/library"]) {
      const p = page(t, { path, routes: 2, clear });
      assert.equal(p.option("headerBackVisible"), false, path);
      assert.equal(p.option("gestureEnabled"), true, `${path}: the swipe still works`);
      p.close();
    }
    for (const [path, back] of [["/or/tools", false], ["/library/drug-1", true], ["/today/about", true]] as const) {
      const p = page(t, { path, routes: 2, clear, props: { back } });
      assert.equal(p.option("headerBackVisible"), true, path);
      p.close();
    }
  }
});

test("C2.5: each item opens what the React control opens", (t) => {
  const p = page(t, { path: "/plan", profile: "testflight" });
  for (const name of ["Feedback", "Preferences", "Crisis"]) {
    p.phone.at += 60_000;
    p.press(name);
  }
  assert.deepEqual(p.went, [
    { pathname: "/(tabs)/today/about", params: { from: "/plan", feedback: "1" } },
    { pathname: "/(tabs)/today/about", params: { from: "/plan" } },
    "/(tabs)/or/crisis",
  ]);
  p.close();
});

test("C2.5: a double tap on an item opens one page, on the page it opened too; Crisis is refused only after Crisis", (t) => {
  const p = page(t, { path: "/library/drug-1", props: { back: true, barActions: [note({ onPress: () => p.went.push("note") }), star({ onPress: () => p.went.push("star") })] } });
  p.press("Crisis");
  p.phone.at += 120;
  p.press("Crisis");
  p.press("Back");
  p.press("Save favorite");
  assert.deepEqual(p.went, ["/(tabs)/or/crisis"]);
  p.phone.at += BOUNCE_MS;
  p.press("Save favorite");
  p.phone.at += 50;
  p.press("Crisis");
  assert.deepEqual(p.went.slice(1), ["star", "/(tabs)/or/crisis"], "the star refuses nothing after it");
  // Crisis is let through after any other item, so Back is asked too.
  for (const [item, key] of [["Save favorite", "star"], ["Add a note", "note"]]) {
    p.phone.at += BOUNCE_MS;
    p.press(item);
    p.phone.at += 50;
    p.press("Back");
    assert.deepEqual(p.went.slice(-2), [key, "back"], `Back at once after ${item}`);
  }
  p.close();
  // S-873: Back, then Crisis at once.
  let at = 1000;
  const guard = barGuard(() => at);
  assert.equal(guard("back", true), true);
  at += 80;
  assert.equal(guard("back", true), false, "the second tap of a double one");
  assert.equal(guard("crisis", true), true);
  at += BOUNCE_MS - 1;
  assert.deepEqual([guard("crisis", true), guard("preferences", true)], [false, false]);
  at += 1;
  assert.equal(guard("crisis", true), true);
});

test("C2.5: the solid bar draws its edge once the page has scrolled, and not at rest, on a clear bar or on a crisis page", (t) => {
  const edges = (p: ReturnType<typeof page>) => p.tree().filter((n) => n.type === "View" && n.props.pointerEvents === "none" && n.props.style?.height === 1).length;
  const at = (p: ReturnType<typeof page>, y: number) => {
    p.tree().find((n) => n.type === "ScrollView")!.props.onScroll({ nativeEvent: { contentOffset: { y } } });
    p.draw();
    return edges(p);
  };
  const solid = page(t, { path: "/library/drug-1", clear: false, props: { back: true } });
  assert.equal(edges(solid), 0);
  assert.deepEqual([at(solid, 1), at(solid, 300), at(solid, 0), at(solid, -40)], [1, 1, 0, 0]);
  solid.close();
  const clear = page(t, { path: "/library/drug-1", props: { back: true } });
  assert.equal(at(clear, 300), 0);
  // The bar turns solid (glove mode, OR-dim) with no scroll event: the edge follows how far the page is from its own rest.
  for (const [y, edge] of [[-74, 0], [-24, 1]]) {
    clear.phone.clear = true;
    clear.draw();
    at(clear, y);
    clear.phone.clear = false;
    clear.draw();
    assert.equal(edges(clear), edge, `${y} under a clear bar`);
  }
  clear.close();
  const crisis = page(t, { path: "/or/crisis/mh", name: "crisis/[protocolId]", clear: false, props: { back: true, crisis: false } });
  assert.equal(at(crisis, 300), 0);
  crisis.close();
});

// ---------- the note and the star ----------
/** The star's and the note's hooks over this app's stores, with the lock as said. */
function hooks(t: TestContext, id = "drug-propofol") {
  const { data } = appStores(t, new Disk());
  const lock = { locked: false };
  const given = { "features/AppLock": { useLock: () => lock } };
  const part = (file: string, hook: string) => {
    let item: BarAction | null = null;
    const s = screen(file, data, given, () => {});
    s.module.Probe = function Probe() {
      item = s.module[hook](id);
      return null;
    };
    return () => (s.draw("Probe"), item);
  };
  /** The colour of the React icon for the same page, on the solid bar. */
  const ink = (file: string, icon: string, props: object) => {
    const s = screen(file, data, { ...given, "components/ui": { __esModule: true, useTheme: () => palettes.light } }, () => {});
    return s.draw(icon, props).find((n) => n.type === "Icon")?.props.color;
  };
  return { data, lock, star: part("features/FavoriteIcon.tsx", "useStarItem"), note: part("features/EntryNote.tsx", "useNoteItem"),
    inks: () => [ink("features/EntryNote.tsx", "NoteIcon", { entryId: id }), ink("features/FavoriteIcon.tsx", "FavoriteIcon", { id })] };
}
test("C2.5 (B-14): neither the note nor the star is an item before its store is read or while the phone is locked", async (t) => {
  const h = hooks(t);
  assert.deepEqual([h.star(), h.note()], [null, null], "not read yet");
  await Promise.all([h.data.preferencesStore.load(), h.data.entryNoteStore.load()]);
  assert.deepEqual([h.star()!.title, h.note()!.title], ["Save favorite", "Add a note"]);
  h.lock.locked = true;
  assert.deepEqual([h.star(), h.note()], [null, null], "locked");
  h.lock.locked = false;
  await h.star()!.onPress();
  const on = h.star()!;
  assert.deepEqual([on.title, on.icon, on.selected], ["Remove favorite", "star.fill", true]);
});

test("C2.5: a page with a note, or a saved one, has the accent on its item; without, the item has no tint of its own", async (t) => {
  const h = hooks(t);
  await Promise.all([h.data.preferencesStore.load(), h.data.entryNoteStore.load()]);
  assert.deepEqual([h.note()!.tint, h.star()!.tint], [undefined, undefined]);
  assert.deepEqual(h.inks(), [palettes.light.muted, palettes.light.muted]);
  await h.data.entryNoteStore.update((v: Parameters<typeof setNote>[0]) => setNote(v, "drug-propofol", "Draw up slowly.", new Date(), []));
  await h.star()!.onPress();
  assert.deepEqual([h.note()!.title, h.note()!.tint], ["Edit note", "accent"]);
  assert.deepEqual([h.star()!.title, h.star()!.tint], ["Remove favorite", "accent"]);
  assert.deepEqual(h.inks(), [palettes.light.accent, palettes.light.accent], "the React icons say the same");
  // Through the page: the tint is part of what the item is.
  const p = page(t, { path: "/library/drug-1", props: { back: true, barActions: [h.note(), h.star()] } });
  assert.deepEqual(p.right()!.map((x) => x.tint), ["accent", "accent", "danger"]);
  p.close();
  await h.data.entryNoteStore.update((v: Parameters<typeof setNote>[0]) => setNote(v, "drug-propofol", "", new Date(), []));
  await h.star()!.onPress();
  assert.deepEqual([h.note()!.tint, h.star()!.tint], [undefined, undefined], "deleted and removed");
});

test("C2.5: a saved page's star is a filled star in the accent, named Remove favorite, and not selected, which iOS draws as a disc behind it", async (t) => {
  const h = hooks(t);
  await h.data.preferencesStore.load();
  await h.star()!.onPress();
  assert.equal(h.star()!.selected, true, "the React icon is still told");
  const p = page(t, { path: "/library/drug-1", props: { back: true, barActions: [h.star()] } });
  const { buttons } = await throughShell({ items: p.right() });
  p.close();
  assert.equal(buttons.length, 2);
  const [saved] = buttons;
  assert.deepEqual([saved.icon, saved.tintColor, saved.accessibilityLabel, saved.selected], ["star.fill", palettes.light.accent, "Remove favorite", undefined]);
});

test("C2.5: iOS is given the palette's own accent and danger inks, and none for an item without a tint", async () => {
  for (const palette of [palettes.light, palettes.dark]) {
    const bar = await throughShell({ palette, items: [note(), note({ key: "noted", tint: "accent" }), { key: "crisis", title: "Crisis", tint: "danger", onPress: () => {} }] });
    assert.deepEqual(bar.inks, [undefined, palette.accent, palette.danger]);
  }
});

test("C2.5: every page that gives Screen actions gives the bar the same ones as items", () => {
  const walk = (dir: string): string[] =>
    readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${dir}/${e.name}`) : e.name.endsWith(".tsx") ? [`${dir}/${e.name}`] : []));
  let pages = 0;
  for (const file of ["app", "features"].flatMap(walk)) {
    const src = fileText(file);
    const icons = src.match(/<Screen\b[\s\S]*?\bactions=\{[\s\S]*?\n\s*(barActions=\{[^}]*\})?/g) ?? [];
    if (!icons.some((x) => /<(NoteIcon|FavoriteIcon)\b/.test(x)) && !/<Screen\b[^>]*\bactions=/.test(src)) continue;
    pages++;
    assert.match(src, /barActions=\{/, file);
    for (const [icon, hook] of [["NoteIcon", "useNoteItem"], ["FavoriteIcon", "useStarItem"]])
      assert.equal(src.includes(`<${icon} `), new RegExp(`\\b${hook}\\(`).test(src), `${file}: ${icon} and ${hook}`);
  }
  assert.equal(pages, 6, "library and drug pages, tools, labs, acid-base, anticoagulation");
});

test("C2.5: the bar's note and star are those of the same page as the icons'", (t) => {
  const { data } = appStores(t, new Disk());
  const item = (key: string) => (id: string) => ({ key, id });
  const drug = drugReferences[0];
  const setup = catalog.find((e) => e.id.startsWith("setup-"))!, moved = Object.entries(procedureRedirects)[0];
  const tool = toolDefinitions[0];
  for (const [file, id, props, want] of [
    ["app/library/[id].tsx", setup.id, {}, { note: setup.id, star: setup.id }],
    ["app/library/[id].tsx", moved[0], {}, { note: moved[1], star: moved[1] }],
    ["features/DrugDetail.tsx", "", { drug }, { note: `drug-${drug.id}`, star: `drug-${drug.id}` }],
    ["app/tool/[id].tsx", tool.id, {}, { star: tool.id }],
    ["features/Labs.tsx", "", {}, { star: "labs" }],
    ["features/AcidBase.tsx", "", {}, { star: "abg" }],
    ["features/Anticoagulation.tsx", "", {}, { star: "anticoag" }],
  ] as const) {
    const s = screen(file, data, {
      "expo-router": { useLocalSearchParams: () => ({ id }), useRouter: () => ({}) },
      "features/FavoriteIcon": { FavoriteIcon: "FavoriteIcon", FavoriteRefused: "FavoriteRefused", useStarItem: item("star") },
      "features/EntryNote": { NoteIcon: "NoteIcon", EntryNoteCard: "EntryNoteCard", useNoteItem: item("note") },
      "features/drugPage": drugPages,
    });
    const { actions, barActions } = s.draw("default", props).find((n) => n.type === "Screen")!.props;
    const icons = nodes(actions).filter((n) => /^(Note|Favorite)Icon$/.test(String(n.type)));
    assert.deepEqual(Object.fromEntries(icons.map((n) => [n.type === "NoteIcon" ? "note" : "star", n.props.entryId ?? n.props.id])), want, `${file}: the icons`);
    assert.deepEqual(Object.fromEntries(barActions.map((x: { key: string; id: string }) => [x.key, x.id])), want, `${file}: the items`);
    s.close();
  }
});

// ---------- through the native files ----------
type Setting = { on?: boolean; os?: "ios" | "web"; version?: string; palette?: object; glove?: boolean; contrast?: string; reduceTransparency?: boolean | "unread"; items?: BarAction[] };
/** The app's own SystemBar around a page that asks it for the ground and hands it an item, as Screen does, with the bar items' switch on unless `on` says otherwise. */
async function throughShell({ on = true, os = "ios", version = "26.2", palette = palettes.light, glove = false, contrast = "standard", reduceTransparency = false, items = [{ key: "crisis", title: "Crisis", onPress: () => {} }] }: Setting = {}) {
  const bin = nativeBinary({
    present: [native.NATIVE.barItems.module], os, version,
    given: {
      "content/native": { ...native, NATIVE: { ...native.NATIVE, barItems: { ...native.NATIVE.barItems, on } } },
      "services/data": { usePreference: (k: string) => (k === "contrast" ? contrast : undefined) },
      "components/ui/theme": { useTheme: () => palette, useGlove: () => glove },
    },
  });
  (bin.importPackage("react-native") as any).AccessibilityInfo.isReduceTransparencyEnabled = () =>
    reduceTransparency === "unread" ? new Promise(() => {}) : Promise.resolve(reduceTransparency);
  const { SystemBar } = bin.load("components/shell/SystemBar");
  const { useSystemBar, SystemItems, barGround } = bin.load("components/ui/BarSystem");
  const { useBarEdge } = bin.load("components/ui/useBarEdge");
  let clear: boolean | undefined;
  let edge: unknown;
  const Page = () => {
    clear = useSystemBar();
    ({ edge } = useBarEdge(palette, clear));
    return bin.h(SystemItems, { placement: "right", items });
  };
  const tree = await bin.render(bin.h(SystemBar, null, bin.h(Page, null)));
  bin.close();
  const buttons = tree.filter((n) => n.type.endsWith("RouterToolbarItemView"));
  return { clear, items: buttons.length, inks: buttons.map((n) => n.props.tintColor), buttons: buttons.map((n) => n.props), ground: barGround(palette, clear), edge: edge as any };
}
test("C2.5 (S-850): on iOS 26 and later both halves are the system's; under each fallback, below iOS 26 and on the web neither is", async () => {
  for (const setting of [{}, { palette: palettes.dark }, { version: "27.2" }] satisfies Setting[]) {
    const bar = await throughShell(setting);
    assert.deepEqual([bar.clear, bar.items, bar.ground.headerStyle], [true, 1, undefined], JSON.stringify(setting));
    assert.equal(bar.ground.headerBackButtonDisplayMode, "minimal");
    assert.deepEqual([bar.edge.top, bar.edge.bottom, "scrollEdgeEffects" in bar.ground], ["soft", "soft", false]);
  }
  for (const [why, setting] of Object.entries({
    "glove mode": { glove: true },
    "OR-dim": { palette: orDim },
    "increased contrast": { contrast: "increased" },
    "Reduce Transparency": { reduceTransparency: true },
    "its switch off": { on: false },
    "iOS 18": { version: "18.5" },
    "the web": { os: "web" },
  } satisfies Record<string, Setting>)) {
    const bar = await throughShell(setting);
    const chrome = ((setting as Setting).palette as typeof palettes.light ?? palettes.light).chrome;
    assert.deepEqual([bar.clear, bar.items, bar.ground.headerStyle], [false, 0, { backgroundColor: chrome }], why);
    assert.equal(bar.ground.headerBackButtonDisplayMode, undefined, why);
    // S-878, table procedure: the bottom was soft at first.
    assert.deepEqual([bar.edge.top, bar.edge.bottom, "scrollEdgeEffects" in bar.ground], ["automatic", "automatic", false], why);
  }
});

test("S-878: as committed, every iPhone has the solid bar with the React controls, in light and in dark", async () => {
  for (const version of ["18.5", "26.2", "27.2"])
    for (const palette of [palettes.light, palettes.dark]) {
      const bar = await throughShell({ on: native.NATIVE_BAR_ITEMS, version, palette });
      assert.deepEqual([bar.clear, bar.items, bar.ground.headerStyle, bar.edge.top, bar.edge.bottom], [false, 0, { backgroundColor: palette.chrome }, "automatic", "automatic"], version);
    }
});

/**
 * The edges the stack has for one page as light and dark change under it, on a clock of the test's: the real Screen, the real
 * ground, and on a tool page the real useBarPalette, whose layout effect runs after Screen's (a parent's after its child's)
 * or, with `first`, before it.
 */
type EdgeSetting = { os?: "ios" | "web"; version?: string; dark?: boolean; clear?: boolean; tool?: "first" | "last"; name?: string };
function edges(t: TestContext, { os = "ios", version = "26.2", dark = false, clear = true, tool, name = "tool/[id]" }: EdgeSetting = {}) {
  const { data } = appStores(t, new Disk());
  const { native } = iphone(t, { os });
  Object.assign(native.Platform as object, { Version: version });
  t.mock.timers.reset();
  t.mock.timers.enable({ apis: ["setTimeout"] });
  /** The timers of 400 ms that were started. */
  let timers = 0;
  const start = globalThis.setTimeout as (f: () => void, ms?: number) => unknown;
  (globalThis as { setTimeout: unknown }).setTimeout = (f: () => void, ms?: number) => ((timers += ms === 400 ? 1 : 0), start(f, ms));
  const now = { palette: dark ? palettes.dark : palettes.light, clear };
  /** The options as the stack keeps them: each call lays its own over what is there. */
  const options: Record<string, any> = {};
  const navigation = { getParent: () => undefined, getState: () => undefined, isFocused: () => true, setOptions: (o: object) => void Object.assign(options, o) };
  const ran: string[] = [];
  const field = { show: () => {}, leave: () => {}, props: { onScrollBeginDrag: () => void ran.push("the field's own") } };
  const modules = {
    ...common(), "react-native": native,
    "components/ui/theme": { useTheme: () => now.palette, useGlove: () => false, PaletteContext: { Provider: "Provider" } },
    "features/V1Frame": { useTitleOnScroll: () => ({}) },
    "features/useFieldInView": { REVEAL_MARGIN: 8, useFieldInView: () => field },
    "expo-router": { useNavigation: () => navigation, usePathname: () => "/tool/x", useRoute: () => ({ key: "x", name }), useRouter: () => ({}) },
    "expo-router/react-navigation": { HeaderHeightContext: { value: 74 } },
  };
  const ground = { ...screen("components/ui/BarSystem.tsx", data, modules).module, useSystemBar: () => now.clear, SystemItems: "SystemItems" };
  const kit = screen("components/ui/index.tsx", data, { ...modules, "components/ui/BarSystem": ground }, () => {});
  const palette = screen("components/shell/OrOriginPalette.tsx", data, { ...modules, "components/ui/BarSystem": ground, "components/ui/MotionStack": { barColours: () => ({}) } }, () => {});
  let tree: ReturnType<typeof nodes> = [];
  let page = "Screen";
  const draw = (more: Partial<typeof now> = {}) => {
    Object.assign(now, more);
    // Twice: React draws again when the page's state changed.
    for (let i = 0; i < 2; i++) {
      if (tool === "first") palette.draw("useBarPalette");
      tree = kit.draw(page, { title: "A page", back: true });
      if (tool === "last") palette.draw("useBarPalette");
    }
  };
  draw();
  return {
    draw, ran, options,
    timers: () => timers,
    /** The items at the right, as the bar is handed them. */
    items: () => tree.find((n) => n.type === "SystemItems" && n.props.placement === "right")?.props.items as Item[],
    turn: (to: "light" | "dark") => draw({ palette: palettes[to] }),
    tick: (ms: number) => {
      t.mock.timers.tick(ms);
      draw();
    },
    drag: () => {
      tree.find((n) => n.type === "ScrollView")!.props.onScrollBeginDrag({});
      draw();
    },
    /** Another Screen of the same app takes this one's place, on its route. */
    replace: () => {
      page = "Another";
      kit.module.Another = kit.module.Screen;
      draw();
    },
    edge: () => {
      const at = options.scrollEdgeEffects;
      assert.deepEqual([at.left, at.right], ["automatic", "automatic"]);
      return [at.top, at.bottom];
    },
    close: () => (kit.close(), palette.close()),
  };
}
/** A page without useBarPalette, and a tool page with it, its effect before Screen's and after. */
const PAGES = [undefined, "first", "last"] as const;
/** Pages with a solid bar: glove mode, OR-dim or increased contrast, and a crisis page where every other bar is clear. */
const SOLID = { "solid": { clear: false }, "a crisis page": { name: "crisis/[protocolId]" } } satisfies Record<string, EdgeSetting>;

test("C2.5: a clear bar's top edge is soft until the first drag, and soft again for each change of light and dark; a drag in the first 400 ms leaves it soft", (t) => {
  for (const version of ["26.2", "27.2"])
    for (const tool of PAGES)
      for (const [from, to] of [["light", "dark"], ["dark", "light"]] as const) {
        const why = `${version}, ${from} to ${to}, useBarPalette ${tool ?? "not called"}`;
        const p = edges(t, { version, dark: from === "dark", tool });
        const top = () => p.edge()[0];
        /** Soft whatever is dragged while the glass takes the look, and after it by no timer; hard at the first drag after it. */
        const softThenHard = (when: string) => {
          assert.equal(top(), "soft", `${why}: ${when}`);
          p.drag();
          assert.equal(top(), "soft", `${why}: dragged at once, ${when}`);
          p.tick(399);
          p.drag();
          assert.equal(top(), "soft", `${why}: dragged at 399 ms, ${when}`);
          p.tick(1);
          assert.equal(top(), "soft", `${why}: 400 ms, ${when}`);
          p.tick(5000);
          assert.equal(top(), "soft", `${why}: no timer makes it hard, ${when}`);
          p.drag();
          assert.equal(top(), "hard", `${why}: dragged, ${when}`);
        };
        softThenHard("at first");
        p.turn(to);
        softThenHard("changed");
        p.turn(from);
        assert.equal(top(), "soft", `${why}: changed back`);
        p.tick(300);
        p.turn(to);
        p.tick(300);
        p.drag();
        assert.equal(top(), "soft", `${why}: the 400 ms count from the last change`);
        p.tick(100);
        p.drag();
        assert.equal(top(), "hard", `${why}: 400 ms after the last change`);
        p.close();
      }
});

// S-878, table procedure: was "under a solid bar too", where iOS 26.2 then kept the tab bar's old look (the S-878 test below).
test("C2.5: under a clear bar the bottom edge is soft for 400 ms from the start and from each change of light and dark, then hard", (t) => {
  for (const version of ["26.2", "27.2"])
    for (const tool of PAGES) {
      const why = `${version}, useBarPalette ${tool ?? "not called"}`;
      const p = edges(t, { version, tool });
      const bottom = () => p.edge()[1];
      const softThenHard = (when: string) => {
        assert.equal(bottom(), "soft", `${why}: ${when}`);
        p.tick(399);
        assert.equal(bottom(), "soft", `${why}: 399 ms, ${when}`);
        p.tick(1);
        assert.equal(bottom(), "hard", `${why}: 400 ms, ${when}`);
      };
      softThenHard("at first");
      p.turn("dark");
      assert.equal(bottom(), "soft", why);
      p.tick(300);
      p.turn("light");
      softThenHard("back before the time was up");
      p.close();
    }
});

test("C2.5: a page that is closed leaves no timer behind", (t) => {
  const p = edges(t);
  p.close();
  p.tick(400);
  assert.deepEqual(p.edge(), ["soft", "soft"]);
});

// S-878, table procedure: was the top edge alone; the bottom one was soft, then hard, and the tab bar kept its old look by it.
test("S-878: under a solid bar both edges are the system's own, whatever is dragged or changes, and no timer is started; they are soft once the bar is clear", (t) => {
  for (const [bar, setting] of Object.entries(SOLID))
    for (const version of ["26.2", "27.2"])
      for (const tool of PAGES) {
        const p = edges(t, { ...setting, version, tool });
        const own = (when: string) => assert.deepEqual([...p.edge(), p.timers()], ["automatic", "automatic", 0], `${bar}, ${version}, useBarPalette ${tool ?? "not called"}: ${when}`);
        own("at first");
        p.tick(400);
        own("400 ms later");
        p.drag();
        own("dragged");
        for (const to of ["dark", "light"] as const) {
          p.turn(to);
          own(`changed to ${to}`);
          p.tick(400);
          own(`400 ms after ${to}`);
        }
        p.replace();
        own("another Screen in its place");
        if (bar === "solid") {
          p.draw({ clear: true });
          assert.deepEqual(p.edge(), ["soft", "soft"]);
          p.tick(400);
          assert.deepEqual(p.edge(), ["soft", "hard"]);
          p.draw({ clear: false });
          assert.deepEqual(p.edge(), ["automatic", "automatic"]);
        }
        p.close();
      }
});

test("C2.5: a page opened after a change starts soft, whatever was dragged on another page", (t) => {
  const p = edges(t);
  p.turn("dark");
  p.tick(400);
  p.drag();
  assert.deepEqual(p.edge(), ["hard", "hard"]);
  p.replace();
  assert.deepEqual(p.edge(), ["soft", "soft"]);
  p.close();
});

// S-878, table procedure: was under a solid bar too. There both edges are the system's own, which iOS has with nothing applied.
test("C2.5: under a clear bar a Screen that takes another's place on its route changes an edge, without which iOS applies neither", (t) => {
  for (const dragged of [false, true]) {
    const p = edges(t);
    p.tick(400);
    if (dragged) p.drag();
    const before = p.edge();
    p.replace();
    assert.notDeepEqual(p.edge(), before, dragged ? "dragged" : "at rest");
    p.close();
  }
});

test("C2.5: the edges are one object until one of them changes, and a change of theirs hands over no new item", (t) => {
  const p = edges(t);
  const items = p.items();
  assert.deepEqual(items.map((x) => x.title), ["Crisis"]);
  for (const step of [() => p.tick(400), () => p.drag()]) {
    const was = p.options.scrollEdgeEffects;
    p.draw();
    assert.equal(p.options.scrollEdgeEffects, was, "drawn again");
    // The same colours in another palette object, as from Preferences: the options are sent anew.
    p.draw({ palette: { ...palettes.light } });
    assert.equal(p.options.scrollEdgeEffects, was, "another palette, the same appearance");
    step();
    assert.notEqual(p.options.scrollEdgeEffects, was);
    assert.equal(p.items(), items);
  }
  const hard = p.options.scrollEdgeEffects;
  p.drag();
  assert.equal(p.options.scrollEdgeEffects, hard, "a second drag");
  p.close();
});

test("C2.5 (S-581): the page's drag still tells the field being typed in, with the edge soft and with it hard", (t) => {
  const p = edges(t);
  p.drag();
  assert.deepEqual([p.ran.length, p.edge()[0]], [1, "soft"]);
  p.tick(400);
  p.drag();
  assert.deepEqual([p.ran.length, p.edge()[0]], [2, "hard"]);
  p.drag();
  assert.equal(p.ran.length, 3);
  p.close();
});

test("C2.5: the web is told of no edge and starts no timer for one", (t) => {
  const p = edges(t, { os: "web", clear: false });
  assert.deepEqual(["scrollEdgeEffects" in p.options, p.timers()], [false, 0]);
  p.close();
  const phone = edges(t);
  assert.equal(phone.timers(), 1);
  phone.close();
});

/**
 * The edges under React itself (react-dom, over a stand-in for the page's place), since what went wrong was in how it keeps a
 * state: the look comes as useColorScheme's does, at once, and a drag as one under a finger does, a little less urgent.
 */
async function drawnByReact(t: TestContext, dark: boolean) {
  const { data } = appStores(t, new Disk());
  const { useBarEdge } = screen("components/ui/useBarEdge.ts", data, { react: React }).module;
  const on = { addEventListener() {}, removeEventListener() {} };
  const document = { ...on, nodeType: 9, defaultView: { HTMLIFrameElement: class {} }, documentElement: {} };
  const place = { ...on, nodeType: 1, nodeName: "DIV", tagName: "DIV", namespaceURI: "http://www.w3.org/1999/xhtml", ownerDocument: document };
  document.documentElement = place;
  const own = Object.fromEntries(["window", "document"].map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)]));
  Object.assign(globalThis, { window: globalThis, document });
  const heard = new Set<() => void>();
  let bar!: { edge: { top: string; bottom: string }; dragged: () => void };
  let redraw!: (n: number) => void;
  const Page = () => {
    const now = React.useSyncExternalStore((f) => (heard.add(f), () => void heard.delete(f)), () => dark);
    redraw = React.useState(0)[1];
    bar = useBarEdge(now ? palettes.dark : palettes.light, true);
    return null;
  };
  // Its types are not installed.
  const web = (await import("react-dom/client" as string)) as { createRoot: (at: object) => { render: (page: unknown) => void; unmount: () => void } };
  // React has its own timers by now; the hook's 400 ms are the test's.
  t.mock.timers.reset();
  const later = setTimeout;
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const root = web.createRoot(place);
  // The 15 ms alone is no proof that React has drawn: on a machine that stalls, the timer comes before React's own turns, which
  // it takes by setImmediate. So its turns are waited for too.
  const turn = setImmediate;
  const step = async (f: () => void) => {
    f();
    await new Promise((done) => later(done, 15));
    for (let i = 0; i < 10; i++) await new Promise((done) => turn(done));
  };
  await step(() => root.render(React.createElement(Page)));
  let draws = 0;
  return {
    edge: () => [bar.edge.top, bar.edge.bottom],
    /** What the page's drag calls, as the last draw gave it. */
    said: () => bar.dragged,
    drag: () => step(() => bar.dragged()),
    redraw: () => step(() => redraw(++draws)),
    turn: () => step(() => ((dark = !dark), heard.forEach((f) => f()))),
    tick: (ms: number) => step(() => t.mock.timers.tick(ms)),
    close: async () => {
      await step(() => root.unmount());
      for (const [k, was] of Object.entries(own)) if (was) Object.defineProperty(globalThis, k, was); else delete (globalThis as Record<string, unknown>)[k];
    },
  };
}
test("C2.5: however often the page was dragged, the top edge is soft after a change of light and dark, and hard at the next drag", async (t) => {
  for (const dark of [true, false])
    for (const drags of [1, 2, 3, 4, 7])
      for (const drawnAfter of [0, 1, 2]) {
        const why = `${dark ? "dark to light" : "light to dark"}, ${drags} drags, the page drawn again after drag ${drawnAfter}`;
        const p = await drawnByReact(t, dark);
        assert.equal(p.edge()[0], "soft", why);
        await p.tick(400);
        for (let i = 1; i <= drags; i++) {
          await p.drag();
          assert.equal(p.edge()[0], "hard", why);
          if (i === drawnAfter) await p.redraw();
        }
        for (const change of ["there", "and back"]) {
          await p.turn();
          assert.equal(p.edge()[0], "soft", `${why}: ${change}`);
          await p.redraw();
          assert.equal(p.edge()[0], "soft", `${why}: ${change}, drawn again`);
          await p.drag();
          await p.tick(400);
          await p.redraw();
          assert.deepEqual(p.edge(), ["soft", "hard"], `${why}: ${change}, dragged before the 400 ms were up`);
        }
        await p.drag();
        assert.equal(p.edge()[0], "hard", `${why}: dragged again`);
        await p.close();
      }
});
test("C2.5: a drag from before a change of light and dark, heard after it, leaves the top edge soft", async (t) => {
  const p = await drawnByReact(t, true);
  await p.tick(400);
  const before = p.said();
  await p.turn();
  before();
  await p.redraw();
  assert.equal(p.edge()[0], "soft");
  await p.tick(400);
  assert.deepEqual(p.edge(), ["soft", "hard"]);
  await p.close();
});

test("C2.5: until the phone has said whether Reduce Transparency is on, no native bar is drawn", async () => {
  const bar = await throughShell({ reduceTransparency: "unread" });
  assert.deepEqual([bar.clear, bar.items, bar.ground.headerStyle], [false, 0, { backgroundColor: palettes.light.chrome }]);
});

test("C2.5: on iOS 27 a clear bar never shrinks as the page is scrolled; the setting is not sent below iOS 27, and leaves with the clear bar", async () => {
  const native27 = async (setting: Setting) => {
    const { clear, ground } = await throughShell(setting);
    // Named even when it is not set: an option left out would keep what it was.
    assert.ok("unstable_nativeProps" in ground, JSON.stringify(setting));
    return [clear, ground.unstable_nativeProps];
  };
  assert.deepEqual(await native27({ version: "27.2" }), [true, { headerConfig: { minimizationBehavior: "never" } }]);
  assert.deepEqual(await native27({ version: "26.2" }), [true, undefined]);
  for (const setting of [{ glove: true }, { palette: orDim }, { contrast: "increased" }, { reduceTransparency: true }, { os: "web" }] satisfies Setting[])
    assert.deepEqual(await native27({ version: "27.2", ...setting }), [false, undefined], JSON.stringify(setting));
  // Android counts its versions past 27 too.
  for (const os of ["web", "android"] as const) {
    const { barGround } = nativeBinary({ present: [], os, version: "35" }).load("components/ui/BarSystem");
    assert.equal(barGround(palettes.light, true).unstable_nativeProps, undefined, os);
  }
});

test("C2.5: the app installs the system's bar once, around every navigator", () => {
  const root = fileText("app/_layout.tsx");
  assert.equal(root.split("<SystemBar>").length - 1, 1);
  assert.ok(root.indexOf("<SystemBar>") < root.indexOf("<GestureHandlerRootView"));
  assert.doesNotMatch(fileText("components/ui/BarSystem.tsx") + fileText("components/ui/index.tsx") + fileText("components/ui/useHeldItems.ts"), /\/native\//);
});
