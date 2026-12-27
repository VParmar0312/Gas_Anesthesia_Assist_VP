// S-008 (packet 008): favourite is a header icon, not a full-width button, on library, drug, tool and lab pages.
import { test } from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { toolDefinitions } from "../content/tools";
import { Disk } from "./helpers/iosStorage";
import { appStores, DRAWN, screen } from "./helpers/screen";
import { textOf } from "./helpers/source";

const read = (...p: string[]) => textOf(join(...p));

test("S-008: the star toggles the saved favourite and says which it will do", () => {
  const icon = read("features", "FavoriteIcon.tsx");
  // C2.5 (T-C2.5), table procedure: was `accessibilityLabel={on ? … : …}`; the words are the item's, which the native bar
  // speaks too, and the icon speaks the item's.
  // C2 close, table procedure: was `const on = p.favorites.includes(id);` on the whole store; the same question, asked of
  // the store as one value, so another write does not draw the page.
  assert.match(icon, /const on = useStoreSelect\(preferencesStore, \(s\) => s\.data\.favorites\.includes\(id\)\);[\s\S]*?title: on \? "Remove favorite" : "Save favorite",/);
  assert.match(icon, /const star = useStarItem\(id\);[\s\S]*?accessibilityLabel=\{star\.title\}/);
  assert.match(icon, /await toggleFavorite\(id\)/);
  assert.match(icon, /minWidth: 44,\s*minHeight: 44/);
  assert.match(icon, /if \(locked \|\| !loaded\) return null;/, "hidden while the app is locked (B-14)");
});

test("S-074: a tool's page and its star are drawn again for that star, not for a recent page or another page's star", async (t) => {
  const { data } = appStores(t, new Disk());
  type Any = { snapshot(): unknown };
  /** What the page reads from the stores. As in React, a read that gives something else draws the page again. */
  let reads: (() => unknown)[] = [];
  const read = (get: () => unknown) => (reads.push(get), get());
  const { id } = toolDefinitions[0];
  const s = screen("app/tool/[id].tsx", data, {
    "expo-router": { useLocalSearchParams: () => ({ id }) },
    "features/AppLock": { useLock: () => ({ locked: false }) },
    "features/FavoriteIcon": DRAWN,
    "services/data": {
      ...data,
      useStore: (x: Any) => read(() => x.snapshot()),
      useStoreSelect: (x: Any, f: (y: unknown) => unknown) => read(() => f(x.snapshot())),
      usePreference: (k: "favorites") => read(() => data.preferencesStore.snapshot().data[k]),
    },
  });
  const star = () => s.draw().find((n) => n.type === "Screen")!.props.barActions[0]?.title;
  const changed = async (write: () => Promise<unknown>) => {
    reads = [];
    star();
    const was = reads.map((get) => get());
    assert.ok(was.length >= 2, "the page reads its star, and so does the icon");
    await write();
    return reads.some((get, i) => !Object.is(get(), was[i]));
  };
  assert.equal(star(), undefined);
  assert.equal(await changed(() => data.preferencesStore.load()), true, "read: the star comes");
  assert.equal(star(), "Save favorite");
  assert.equal(await changed(() => data.recordRecent("drug-propofol")), false, "a recent page");
  assert.equal(await changed(() => data.toggleFavorite("drug-propofol")), false, "another page's star");
  assert.equal(await changed(() => data.toggleFavorite(id)), true, "its own");
  assert.equal(star(), "Remove favorite");
});

test("S-008: pages carry the star in the header and no full-width favourite button", () => {
  const pages: [string[], RegExp][] = [
    [["entry"], /actions=\{\s*<>\s*<NoteIcon entryId=\{entry\.id\} \/>\s*<FavoriteIcon id=\{entry\.id\} \/>/],
    // U2.8c (S-080): drug and rx pages carry the note icon beside the star, as library pages do.
    [["drug"], /actions=\{\s*<>\s*<NoteIcon entryId=\{id\} \/>\s*<FavoriteIcon id=\{id\} \/>/],
    [["app", "tool", "[id].tsx"], /actions=\{<FavoriteIcon id=\{tool\.id\} \/>\}/],
    [["features", "Labs.tsx"], /actions=\{<FavoriteIcon id="labs" \/>\}/],
    [["features", "AcidBase.tsx"], /actions=\{<FavoriteIcon id="abg" \/>\}/],
    [["features", "Anticoagulation.tsx"], /actions=\{<FavoriteIcon id="anticoag" \/>\}/],
  ];
  for (const [file, re] of pages) {
    const src = read(...file);
    assert.match(src, re, file.join("/"));
    assert.doesNotMatch(src, /"☆ Save favorite"/, file.join("/"));
  }
});

test("S-008: Screen draws actions in the top row of back screens, before Crisis", () => {
  const ui = read("kit");
  // U1.8 (Y-11): one right-hand group in the bar; the back screens' actions come first, the one Crisis button last.
  assert.match(ui, /\{back && actions\}[\s\S]*\{crisis && headerCrisisOnRoot\(pathname\) && \(/);
});
