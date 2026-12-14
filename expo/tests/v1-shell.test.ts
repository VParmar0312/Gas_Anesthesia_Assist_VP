// S-009 (packet 009): v1 screens in the new shell; one entry per concept, no "(v1)" labels. D-12: same routes.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { catalog } from "../content/catalog";
import { appstoreRoutes } from "../content/appstore/library";

const root = join(__dirname, "..");
const files = (dir: string): string[] =>
  readdirSync(join(root, dir)).flatMap((f) => {
    const p = join(dir, f);
    return statSync(join(root, p)).isDirectory() ? files(p) : /\.tsx?$/.test(f) ? [p] : [];
  });

test("S-009: no screen labels anything '(v1)'", () => {
  const hits = ["app", "features", "components"].flatMap(files).filter((f) => /\(v1\)/.test(readFileSync(join(root, f), "utf8")));
  assert.deepEqual(hits, []);
});

test("S-009: the OR tab has one crisis list, and the App Store set is a row in it on the same route", () => {
  const or = readFileSync(join(root, "app", "(tabs)", "or", "index.tsx"), "utf8");
  assert.doesNotMatch(or, /router\.push\("\/appstore\/crisis"\)/, "no second crisis tile");
  assert.match(or, /const appstoreCrisis = catalog\.find\(\(e\) => e\.id === "gas-crisis"\);/);
  const list = or.slice(or.indexOf("<Accordion title={`All crisis protocols"), or.indexOf("</Accordion>", or.indexOf("<Accordion title={`All crisis protocols")));
  assert.match(list, /<EntryRow entry=\{\{ \.\.\.appstoreCrisis, kind: "crisis" \}\} \/>/, "shown as a crisis row");
  assert.ok(catalog.some((e) => e.id === "gas-crisis"));
  assert.equal(appstoreRoutes["gas-crisis"], "/appstore/crisis");
  // entryRoute resolves App Store ids before kind, so the crisis-styled row still opens /appstore/crisis.
  const discovery = readFileSync(join(root, "features", "Discovery.tsx"), "utf8");
  assert.ok(discovery.indexOf("if (appstoreRoutes[entry.id])") < discovery.indexOf('entry.kind === "crisis"'));
});

test("S-009: Tools lists each App Store screen once: the tiles, not a second row, until a search is typed", () => {
  const src = readFileSync(join(root, "features", "Discovery.tsx"), "utf8");
  const ids = JSON.parse(src.match(/export const TOOL_TILE_IDS = (\[[^\]]*\]);/)![1]) as string[];
  const tiles = src.slice(src.indexOf('{!query && title === "Tools" && ('), src.indexOf('{!query && title === "Prepare" && ('));
  const tileRoutes = [...tiles.matchAll(/router\.push\("(\/appstore\/[a-z]+)"\)/g)].map((m) => m[1]).sort();
  assert.deepEqual(ids.map((id) => appstoreRoutes[id]).sort(), tileRoutes, "every hidden row has its tile, and only those");
  assert.match(src.replace(/\s+/g, " "), /!\(title === "Tools" && !deferredQuery && TOOL_TILE_IDS\.includes\(e\.id\)\)/);
});
