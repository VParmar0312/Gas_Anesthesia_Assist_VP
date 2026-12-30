// S-009 (packet 009): v1 screens in the new shell; one entry per concept, no "(v1)" labels. D-12: same routes.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileText } from "./helpers/source";
import { catalog, crisisEntries } from "../content/catalog";
import { v1OnlyCrisisEntries } from "../content/crisisList";
import { appstoreRoutes } from "../content/appstore/library";
import { calculatorViewHref, calculatorViewOf, toolGroups } from "../content/toolGroups";
import { initialCalcTab } from "../content/calculatorViews";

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

// S-215 (table procedure, program §4.4): the OR fold listed 7 protocols with the App Store set's row "Crisis protocols
// (13)" under them, a second and larger list. The fold now lists all 13 protocols and no App Store row; the App Store set
// stays a row on the Crisis chip's list (/or/crisis) on the same route, and in Tools.
test("S-009: the OR tab has one crisis list of all 13, and the App Store set is a row on the crisis list on the same route", () => {
  const or = readFileSync(join(root, "app", "(tabs)", "or", "index.tsx"), "utf8");
  assert.doesNotMatch(or, /router\.push\("\/appstore\/crisis"\)/, "no second crisis tile");
  assert.doesNotMatch(or, /appstoreCrisis|"gas-crisis"/, "no App Store set row on the OR tab");
  const list = or.slice(or.indexOf("<Accordion title={`All crisis protocols"), or.indexOf("</Accordion>", or.indexOf("<Accordion title={`All crisis protocols")));
  assert.ok(list.includes("<Accordion title={`All crisis protocols (${crisisEntries.length + v1OnlyCrisisEntries.length})`}"));
  // S-215 fix (density, rule 2): one grouped list, drawn as /or/crisis draws it: flat rows with no kind line inside one
  // surface (PanelRows); the fold itself is the quiet disclosure row (no box, no +/−).
  const rows = [...list.matchAll(/(crisisEntries|v1OnlyCrisisEntries)\.map\(\(entry\) => \(\s*<EntryRow entry=\{entry\} flat hideKind key=\{entry\.id\}( href=\{v1CrisisHref\(entry\.id\)\})? \/>/g)];
  assert.ok(list.includes("tone=\"rose\" disclosure>"), "the fold is the quiet disclosure row");
  assert.match(list, /<View style=\{\{ borderRadius: 22, backgroundColor: t\.surface, paddingHorizontal: 16, overflow: "hidden" \}\}>\s*<PanelRows>\s*\{crisisEntries\.map/);
  assert.deepEqual(rows.map((m) => [m[1], !!m[2]]), [["crisisEntries", false], ["v1OnlyCrisisEntries", true]]);
  assert.equal(list.match(/<EntryRow\b/g)?.length, 2, "only the two maps draw rows");
  assert.equal(crisisEntries.length + v1OnlyCrisisEntries.length, 13, "the fold lists 13 protocol rows");
  const crisisList = readFileSync(join(root, "app", "(tabs)", "or", "crisis", "index.tsx"), "utf8");
  assert.ok(crisisList.includes("appstoreCrisis && ("), "the App Store set is still a row on /or/crisis");
  assert.match(crisisList, /const appstoreCrisis = catalog\.find\(\(e\) => e\.id === "gas-crisis"\);/);
  assert.ok(catalog.some((e) => e.id === "gas-crisis"));
  assert.equal(appstoreRoutes["gas-crisis"], "/appstore/crisis");
  // entryRoute resolves App Store ids before kind, so the crisis-styled row still opens /appstore/crisis.
  const discovery = readFileSync(join(root, "features", "Discovery.tsx"), "utf8");
  assert.ok(discovery.indexOf("if (appstoreRoutes[entry.id])") < discovery.indexOf('entry.kind === "crisis"'));
});

// U4.7 (S-091): Tools is its own grouped screen (app/(tabs)/or/tools.tsx over content/toolGroups.ts); the Discovery tile
// grid this test read is gone, so the rule is held on the screen that draws Tools now.
test("S-009: Tools lists each App Store screen once: one row per screen, and no two rows open the same view", () => {
  const src = fileText("app/(tabs)/or/tools.tsx").replace(/\s+/g, " ");
  // The screen draws the groups' ids, each id once, as its rows.
  assert.match(src, /toolGroups\.map\(\(group\) => \( <Panel key=\{group\.title\}/);
  assert.match(src, /group\.ids\.flatMap\(\(id\) => \{ const entry = byId\.get\(id\);/);
  const ids = toolGroups.flatMap((g) => g.ids);
  // Every App Store screen the catalog lists as a tool is a row, once.
  const screens = Object.keys(appstoreRoutes).filter((id) => catalog.find((e) => e.id === id)?.kind === "tool");
  assert.equal(screens.length, 5);
  for (const id of screens) assert.equal(ids.filter((x) => x === id).length, 1, `${id}: one row`);
  // Where each row goes, worked out by Discovery's own entryRoute (run from its source, as the rows call it), so its
  // special cases (airway, preflight, block-checklist and the App Store screens) count; a calculator view's row opens
  // its ?tab= link, and a calculators link with no ?tab= opens the view initialCalcTab falls back to.
  const body = fileText("features/Discovery.tsx")
    .match(/export function entryRoute\(entry: Entry\): Href \{([\s\S]*?)\n\}/)![1]
    .replace(/ as Href/g, "");
  const entryRoute = new Function("entry", "appstoreRoutes", body) as (
    entry: (typeof catalog)[number],
    routes: Record<string, string>,
  ) => string | { pathname: string; params: Record<string, string> };
  const opens = ids.map((id) => {
    const view = calculatorViewOf(id);
    if (view) return calculatorViewHref(view.tab);
    const entry = catalog.find((e) => e.id === id)!;
    // The crisis row is EntryRow with kind "crisis" (tools.tsx); every other row passes the catalog entry.
    const r = entryRoute(id === "gas-crisis" ? { ...entry, kind: "crisis" } : entry, appstoreRoutes);
    const href = typeof r === "string" ? r : r.pathname.replace(/\[(\w+)\]/g, (_, k: string) => r.params[k]);
    return href === "/appstore/calculators" ? calculatorViewHref(initialCalcTab(undefined)) : href;
  });
  // The special cases are in the count: these rows open their own screens, not /tool/<id>.
  assert.equal(opens[ids.indexOf("preflight")], "/(tabs)/today/preflight");
  assert.equal(opens[ids.indexOf("airway")], "/(tabs)/today/airway-assessment");
  assert.equal(opens[ids.indexOf("block-checklist")], "/(tabs)/or/block-checklist");
  const twice = opens.filter((h, i) => opens.indexOf(h) !== i);
  assert.deepEqual(twice, [], "no second row for a screen or a view");
  // Discovery no longer draws a Tools page.
  assert.doesNotMatch(fileText("features/Discovery.tsx"), /title === "Tools"|TOOL_TILE_IDS/);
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

// S-215 fix (native feel, D-74): the OR fold's control was a full-width rose box reading "+ All crisis protocols (13)",
// close to the one Crisis chip above it, with the +/− glyph the anti-pattern list bans. Accordion gains an opt-in quiet
// disclosure row (no border, no fill, no sign, a trailing chevron in the tone's ink); every other fold keeps its box.
test("S-215 fix: the OR crisis fold is a quiet disclosure row; no other fold changes", () => {
  const appear = fileText("components/ui/Appear.tsx").replace(/\s+/g, " ");
  const accordion = appear.slice(appear.indexOf("export function Accordion"), appear.indexOf("export function AsyncButton"));
  // C3.3 (T-C3.3), table procedure: the other form began `<View style={{ gap: 8 }}>`; both are the kit's Fold now, and the end of
  // the quiet row has to be found.
  const from = accordion.indexOf("if (disclosure)"), to = accordion.indexOf("return ( <MotionFold gap={8}> <Pressable", from + 30);
  assert.ok(from > 0 && to > from, "the quiet row, and the other form after it");
  const row = accordion.slice(from, to);
  assert.ok(accordion.includes("disclosure = false,"), "opt-in, off by default");
  assert.ok(row.includes("<Txt bold>{title}</Txt>"), "the name is the title alone, no +/− sign");
  assert.ok(row.includes('<Icon name={open ? "chevron-up" : "chevron-down"} color={t.tones[tone].ink} scale={fontScale} />'));
  assert.ok(row.includes("minHeight: glove ? metrics.gloveTarget : 44,"), "44 pt target, 64 in glove mode");
  assert.ok(row.includes("accessibilityState={{ expanded: open }}"));
  assert.doesNotMatch(row, /borderWidth|backgroundColor|[+−]"/, "no box and no sign");
  // Only the OR crisis fold opts in.
  const users = ["app", "features", "components"].flatMap(files).filter((f) =>
    /<Accordion\b[^>]*\bdisclosure\b/.test(readFileSync(join(root, f), "utf8").replace(/\s+/g, " ")),
  );
  assert.deepEqual(users, [join("app", "(tabs)", "or", "index.tsx")]);
});
