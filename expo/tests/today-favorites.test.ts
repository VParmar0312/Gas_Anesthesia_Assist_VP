// S-055: favorites on Today. Pure rule in features/today/todayView.ts; the screen draws it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { todayFavorites, TODAY_FAVORITES_MAX } from "../features/today/todayView";
import { catalog } from "../content/catalog";

const cat = ["a", "b", "c", "d", "e", "f", "g", "h"].map((id) => ({ id }));

test("S-055: at most 6, in saved order; the rest are counted for Library", () => {
  assert.equal(TODAY_FAVORITES_MAX, 6);
  const r = todayFavorites(["h", "a", "c", "b", "d", "e", "f", "g"], cat);
  assert.deepEqual(r.shown.map((e) => e.id), ["h", "a", "c", "b", "d", "e"]);
  assert.equal(r.more, 2);
});

test("S-055: unknown ids are skipped and do not count; none saved shows nothing", () => {
  assert.deepEqual(todayFavorites(["gone", "a"], cat), { shown: [{ id: "a" }], more: 0 });
  assert.deepEqual(todayFavorites([], cat), { shown: [], more: 0 });
});

test("S-055: a real tool id resolves against the catalog", () => {
  const tool = catalog.find((e) => e.kind === "tool");
  assert.ok(tool);
  assert.equal(todayFavorites([tool.id], catalog).shown[0].id, tool.id);
});

test("S-055: tool pages offer Save favorite, like library, drug and checklist pages", () => {
  const src = readFileSync(join(__dirname, "..", "app", "tool", "[id].tsx"), "utf8");
  // S-008 moved the toggle from a full-width button to the header star (features/FavoriteIcon.tsx).
  assert.match(src, /actions=\{<FavoriteIcon id=\{tool\.id\} \/>\}/);
});

test("S-055: Today draws the strip below the cases, last before the Preferences link", () => {
  const src = readFileSync(join(__dirname, "..", "app", "(tabs)", "today", "index.tsx"), "utf8");
  const home = src.slice(src.indexOf("export default function Home"));
  // S-041 (D-74): the strip became Today's tools row (Crisis chip first, then favorites).
  const fav = home.indexOf("<TodayTools");
  assert.ok(fav > home.indexOf("<RepeatLast"), "after Repeat last");
  assert.ok(fav < home.indexOf('title="Preferences, backups & about"'), "before the Preferences link");
});
