// S-009 (packet 009): v1 screens in the new shell; one entry per concept, no "(v1)" labels. D-12: same routes.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileText, whereIs } from "./helpers/source";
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
  const src = fileText(whereIs("export const TOOL_TILE_IDS", "discovery")[0]);
  const ids = JSON.parse(src.match(/export const TOOL_TILE_IDS = (\[[^\]]*\]);/)![1]) as string[];
  const tiles = src.slice(src.indexOf('{!query && title === "Tools" && ('), src.indexOf('{!query && title === "Prepare" && ('));
  const tileRoutes = [...tiles.matchAll(/router\.push\("(\/appstore\/[a-z]+)"\)/g)].map((m) => m[1]).sort();
  assert.deepEqual(ids.map((id) => appstoreRoutes[id]).sort(), tileRoutes, "every hidden row has its tile, and only those");
  assert.match(src.replace(/\s+/g, " "), /!\(title === "Tools" && !deferredQuery && TOOL_TILE_IDS\.includes\(e\.id\)\)/);
});

// S-009 unit 4 (04-DESIGN-SYSTEM §3): the four v1 tool screens carry their title in the page in the screenTitle role,
// and the bar shows it only once scrolled; the crisis list and protocol keep the bar title so no protocol moves down.
test("S-009: v1 tool screens use the page frame (title in the page, bar title on scroll)", () => {
  const dir = join(root, "app", "appstore");
  const layout = readFileSync(join(dir, "_layout.tsx"), "utf8").replace(/\s+/g, " ");
  const frame = readFileSync(join(root, "features", "V1Frame.tsx"), "utf8");
  // U1.6 (S-013): the title takes the screenTitle role through the role hooks (size and Dynamic Type cap at the
  // phone's text size) instead of spreading textRoles.screenTitle.
  assert.match(frame.replace(/\s+/g, " "), /const style = useRoleStyle\("screenTitle"\); const capProps = useRoleProps\("screenTitle"\);/);
  // U1.6c: no line cap on the title, so a long title wraps at large text sizes instead of ending in an ellipsis
  // (scripts/dynamic-type-check.js fails on a cut title).
  assert.match(frame.replace(/\s+/g, " "), /accessibilityRole="header" \{\.\.\.capProps\} style=\{\{ \.\.\.style, color: t\.text, marginBottom: 12 \}\}/);
  const v1Title = frame.match(/export function V1Title[\s\S]*?\n\}/)?.[0];
  assert.ok(v1Title, "found V1Title");
  assert.doesNotMatch(v1Title, /numberOfLines/);
  assert.match(frame, /accessibilityRole="header"/);
  assert.match(frame, /headerTitle: show \? title : ""/);
  const screens: [string, string, boolean][] = [
    ["calculators", "Clinical calculators", true],
    ["pediatric", "Pediatric sizing and doses", true],
    ["airway", "Airway assessment", true],
    ["references", "Drug reference", false],
  ];
  for (const [name, title, scrolls] of screens) {
    const src = readFileSync(join(dir, `${name}.tsx`), "utf8");
    assert.ok(src.includes(`<V1Title title="${title}" />`), `${name}: title in the page`);
    assert.ok(layout.includes(`name="${name}" options={{ title: "${title}", headerTitle: "" }}`), `${name}: bar title empty at the top`);
    if (scrolls) assert.ok(src.includes(`useTitleOnScroll('${title}')`) && src.includes("{...titleScroll}"), `${name}: bar title on scroll`);
  }
  for (const f of ["crisis/index.tsx", "crisis/[protocolId].tsx"])
    assert.doesNotMatch(readFileSync(join(dir, f), "utf8"), /V1Title/, `${f}: crisis screens unchanged`);
});
