// S-008 (packet 008): favourite is a header icon, not a full-width button, on library, drug, tool and lab pages.
import { test } from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { textOf } from "./helpers/source";

const read = (...p: string[]) => textOf(join(...p));

test("S-008: the star toggles the saved favourite and says which it will do", () => {
  const icon = read("features", "FavoriteIcon.tsx");
  // C2.5 (T-C2.5), table procedure: was `accessibilityLabel={on ? … : …}`; the words are the item's, which the native bar
  // speaks too, and the icon speaks the item's.
  assert.match(icon, /const on = p\.favorites\.includes\(id\);[\s\S]*?title: on \? "Remove favorite" : "Save favorite",/);
  assert.match(icon, /const star = useStarItem\(id\);[\s\S]*?accessibilityLabel=\{star\.title\}/);
  assert.match(icon, /await toggleFavorite\(id\)/);
  assert.match(icon, /minWidth: 44,\s*minHeight: 44/);
  assert.match(icon, /if \(locked \|\| !loaded\) return null;/, "hidden while the app is locked (B-14)");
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
