// U4.7 (S-091): Tools grouped by question. Every catalog tool is in exactly one group, and the search over the screen's
// list opens the v1 calculators' Drip, MAC and Antibiotic views.
import { test } from "node:test";
import assert from "node:assert/strict";
import { catalog } from "../content/catalog";
import { searchEntries } from "../services/search";
import {
  CALCULATORS_ID,
  SCREEN_VIEW,
  SIBLING,
  calculatorViewEntry,
  calculatorViewHref,
  calculatorViewOf,
  calculatorViews,
  listedViews,
  toolGroups,
  toolSearch,
  toolSearchList,
  viewAliases,
  viewId,
  viewRowTitle,
} from "../content/toolGroups";
import { ANTIBIOTIC_PROCEDURES, VASOACTIVE_DRUGS, VOLATILE_AGENTS } from "../content/appstore/calculators.v1";
import { localAnesthetics } from "../content/appstore/drugs.v1";
import { initialCalcTab } from "../content/calculatorViews";
import { fileText } from "./helpers/source";

const tools = catalog.filter((e) => e.kind === "tool");

test("U4.7: every catalog tool is in exactly one group, none is dropped and no group names an unknown id", () => {
  const views = new Set(calculatorViews.map((v) => viewId(v.tab)));
  const listed = toolGroups.flatMap((g) => g.ids).filter((id) => !views.has(id));
  const known = new Set(tools.map((e) => e.id));
  assert.deepEqual(listed.filter((id) => !known.has(id)), [], "no unknown id");
  const seen = new Map<string, number>();
  for (const id of listed) seen.set(id, (seen.get(id) ?? 0) + 1);
  assert.deepEqual([...seen].filter(([, n]) => n > 1), [], "no id in two groups");
  assert.deepEqual(tools.map((e) => e.id).filter((id) => !seen.has(id)), [], "no tool dropped");
  assert.equal(listed.length, tools.length);
  assert.equal(tools.length, 59, "the catalog's tool count when the groups were labelled");
  for (const g of toolGroups) {
    assert.ok(g.ids.length > 0, `${g.title} is not empty`);
    assert.match(g.holds, /^[A-Z].*\.$/, `${g.title} says what belongs in it in one sentence`);
  }
});

test("U4.7: the calculator views are the eight tabs of the v1 calculators, each linking with ?tab=", () => {
  const calc = fileText("app/appstore/calculators.tsx");
  const tabs = calc.match(/type CalcTab = ([^;]+);/)![1].match(/'(\w+)'/g)!.map((s) => s.slice(1, -1));
  assert.deepEqual(calculatorViews.map((v) => v.tab), tabs);
  for (const v of calculatorViews) {
    assert.ok(calc.includes(`{ key: '${v.tab}', label: '${v.title}',`), `${v.tab} keeps the v1 tab label`);
    assert.equal(calculatorViewHref(v.tab), `/appstore/calculators?tab=${v.tab}`);
  }
  assert.ok(toolGroups.some((g) => g.ids.includes(CALCULATORS_ID)));
});

test("U4.7 fix: each calculator view is a row in its question's group, directly after its sibling; no screen-named group", () => {
  // No group is named after a screen: the old "Clinical calculators" panel is gone.
  assert.deepEqual(toolGroups.filter((g) => /calculator/i.test(g.title)), []);
  const where = (id: string) => {
    const g = toolGroups.find((x) => x.ids.includes(id));
    return g ? { title: g.title, at: g.ids.indexOf(id) } : undefined;
  };
  // A view's row: the screen's own row for Weight, the view it opens on (S-009: one row per screen, no two rows opening
  // the same view); its own row for each of the other seven.
  assert.equal(SCREEN_VIEW, "weight");
  assert.deepEqual(listedViews.map((v) => v.tab), calculatorViews.map((v) => v.tab).filter((t) => t !== "weight"));
  const rowOf = (tab: string) => (tab === SCREEN_VIEW ? CALCULATORS_ID : viewId(tab as never));
  const all = toolGroups.flatMap((g) => g.ids);
  assert.ok(!all.includes(viewId("weight")), "no Weight row beside the Clinical calculators row");
  // Every view's row in exactly one group.
  for (const v of calculatorViews) assert.equal(all.filter((id) => id === rowOf(v.tab)).length, 1, `${v.tab} once`);
  // Beside its sibling: same group, the next row.
  for (const [tab, sib] of Object.entries(SIBLING)) {
    const v = where(rowOf(tab)),
      s = where(sib!);
    assert.ok(v && s, `${tab} and ${sib} are both listed`);
    assert.equal(v.title, s.title, `${tab} is in ${sib}'s group`);
    assert.equal(v.at, s.at + 1, `${tab} follows ${sib}`);
  }
  // The groups the review named (Local follows its sibling local-max, which the convention puts in Drugs and doses).
  const expected: Record<string, string> = {
    drip: "Drugs and doses",
    abx: "Drugs and doses",
    local: "Drugs and doses",
    mac: "Breathing and gases",
    ponv: "Risk scores",
    fluids: "Fluids and blood",
    blood: "Fluids and blood",
    weight: "Labs and physiology",
  };
  for (const v of calculatorViews) assert.equal(where(rowOf(v.tab))?.title, expected[v.tab], v.tab);
});

test("U4.7 fix: each calculator view's summary says what it computes, not the screen's name", () => {
  const summaries = listedViews.map((v) => calculatorViewEntry(v).summary);
  assert.equal(new Set(summaries).size, listedViews.length, "one summary per listed view");
  for (const [i, v] of listedViews.entries()) {
    const sum = summaries[i];
    assert.doesNotMatch(sum, /clinical calculators|\bview\b/i, `${v.tab}: not the screen or tab name`);
    assert.ok(sum.length <= 75, `${v.tab}: fits two lines (${sum.length} chars)`);
  }
  assert.equal(calculatorViewEntry(listedViews.find((v) => v.tab === "drip")!).summary,
    "Infusion rate in mL/hr from dose, weight and standard mix");
});

test("U4.7: the v1 calculators open on the ?tab= view; a missing or unknown value opens Weight", () => {
  // Each of the eight keys opens its own view.
  for (const v of calculatorViews) assert.equal(initialCalcTab(v.tab), v.tab, `?tab=${v.tab}`);
  assert.equal(calculatorViews.length, 8);
  // Fallback: missing, empty, unknown, wrong case, a label instead of a key, a repeated param.
  for (const bad of [undefined, "", "nope", "DRIP", "Antibiotic", " mac", ["drip", "mac"]]) {
    assert.equal(initialCalcTab(bad), "weight", `${JSON.stringify(bad)} falls back to Weight`);
  }
  // The screen reads ?tab= only as its first view: one useState seeded from it, tab presses still set it.
  const calc = fileText("app/appstore/calculators.tsx");
  assert.match(calc, /const \{ tab \} = useLocalSearchParams<\{ tab\?: string \}>\(\);/);
  assert.match(calc, /useState<CalcTab>\(initialCalcTab\(tab\)\)/);
  assert.equal(calc.match(/useState<CalcTab>/g)?.length, 1);
});

test("U4.7: the Tools search finds Drip, MAC and Antibiotic, each opening its calculator view", () => {
  for (const [query, tab] of [
    ["Drip", "drip"],
    ["MAC", "mac"],
    ["Antibiotic", "abx"],
  ] as const) {
    const hits = searchEntries(toolSearchList, query, "tool");
    const view = hits.map((e) => calculatorViewOf(e.id)).find((v) => v?.tab === tab);
    assert.ok(view, `${query}: a row for the ${tab} view`);
    assert.equal(calculatorViewHref(view.tab), `/appstore/calculators?tab=${tab}`);
    assert.ok(hits.indexOf(hits.find((e) => calculatorViewOf(e.id) === view)!) < 3, `${query}: near the top`);
  }
  // Only tools: no drug, crisis protocol or library page comes back from the Tools search.
  assert.deepEqual(
    searchEntries(toolSearchList, "propofol", "tool").filter((e) => e.kind !== "tool"),
    [],
  );
});

test("U4.7: /or/tools is its own grouped screen: no type chips, no tiles, flat rows in panels, search over tools", () => {
  const src = fileText("app/(tabs)/or/tools.tsx").replace(/\s+/g, " ");
  assert.doesNotMatch(src, /<Choice\b|<Tile\b|<Grid\b|<Discovery\b|<Button\b/);
  assert.match(src, /toolSearch\(deferredQuery\)/);
  // Only the crisis row keeps EntryRow (its CRISIS eyebrow and crisis tone); every other row has no kind eyebrow.
  // S-424: from AX1 it stacks as the rows around it do.
  assert.match(src, /if \(entry\.id === "gas-crisis"\) return <EntryRow entry=\{\{ \.\.\.entry, kind: "crisis" \}\} flat lines=\{stackedRow\(fontScale\) \? TITLE_LINES : undefined\} \/>;/);
  assert.equal(src.match(/<EntryRow\b/g)?.length, 1);
  assert.doesNotMatch(src, /toUpperCase\(\)/, "no TOOL eyebrow");
  // The summary is held to two lines, and to none from AX1 (S-279, as the Library's rows).
  assert.match(src, /<Text numberOfLines=\{resultLines\(fontScale, false, 2\)\} \{\.\.\.summaryProps\} style=\{\{ \.\.\.summaryStyle, color: t\.muted \}\}> \{entry\.summary\} <\/Text>/);
  assert.match(src, /useRoleStyle\("secondary"\)/);
  // No subtitle under the title; the no-match state offers its one action.
  assert.match(src, /<Screen title="Tools">/);
  assert.match(src, /action=\{\{ title: "Clear search", onPress: \(\) => setQuery\(""\) \}\}/);
  assert.match(src, /toolGroups\.map\(\(group\) => \( <Panel key=\{group\.title\}/);
  // C2.R (S-863 item 3), table procedure: was `<PanelRows>`; the hairline runs to the panel's edge, as the kit's RowGroup.
  assert.match(src, /const PANEL_SIDE = 16;/);
  assert.equal(src.match(/<PanelRows bleed=\{PANEL_SIDE\}>/g)?.length, 2, "group rows and search results both sit in PanelRows");
  // The calculator view row matches EntryRow's flat row: no border, no fill, 64 pt tall.
  assert.match(src, /highlight=\{useContext\(RowBleed\)\} style=\{\{ paddingVertical: 12, minHeight: 64, flexDirection: "row",/);
  assert.doesNotMatch(src, /borderWidth|backgroundColor/);
});

test("U4.7 fix 3 (D-60): Tools' groups are slate panels told apart by their own glyph; rows carry no icon box", () => {
  const src = fileText("app/(tabs)/or/tools.tsx").replace(/\s+/g, " ");
  const map = src.match(/const groupIcons: Record<string, SymbolName> = \{(.*?)\};/);
  assert.ok(map, "Tools names an icon per group");
  const icons = Object.fromEntries([...map[1].matchAll(/(?:"([^"]+)"|(\w+)): "(\w+)"/g)].map((m) => [m[1] ?? m[2], m[3]]));
  assert.deepEqual(Object.keys(icons), toolGroups.map((g) => g.title), "one icon per group, in order");
  assert.equal(new Set(Object.values(icons)).size, toolGroups.length, `own glyph per group: ${Object.values(icons).join(", ")}`);
  assert.equal(src.match(/<Panel\b[^>]*\btone="slate"/g)?.length, 2, "both panels write slate");
  // U4.7 fix 4: the group's panel header carries the icon; a row is its title, summary and chevron.
  assert.doesNotMatch(src, /<IconBox\b|\bIconBox\b/);
});

test("U4.7 fix 4: each listed view is found by the words it shows; 'cefazolin' lands on the Antibiotic view", () => {
  const calc = fileText("app/appstore/calculators.tsx");
  // The source of one view's render function: from its declaration to the next declaration at the same depth.
  const renderOf = (fn: string) => {
    const at = calc.indexOf(`const ${fn} = `);
    assert.ok(at > 0, `${fn} is in calculators.tsx`);
    const end = calc.indexOf("\n  const ", at + 1);
    return calc.slice(at, end > at ? end : undefined);
  };
  // Each view: its render function, and the v1 data it lists (by name) when it draws one.
  const shown: Record<string, [string, unknown]> = {
    fluids: ["renderFluidsCalc", null],
    blood: ["renderBloodCalc", null],
    local: ["renderLocalCalc", localAnesthetics],
    mac: ["renderMACCalc", VOLATILE_AGENTS],
    ponv: ["renderPONV", null],
    drip: ["renderDrip", VASOACTIVE_DRUGS],
    abx: ["renderABX", ANTIBIOTIC_PROCEDURES],
  };
  assert.deepEqual(Object.keys(viewAliases).sort(), listedViews.map((v) => v.tab).sort(), "aliases for each listed view");
  for (const v of listedViews) {
    const [fn, data] = shown[v.tab];
    const text = `${renderOf(fn)} ${data ? JSON.stringify(data) : ""}`.toLowerCase();
    const aliases = viewAliases[v.tab];
    assert.ok(aliases.length > 0, `${v.tab} has search words`);
    // U4.7 fix 5: the row's entry carries the v1 tab label first (its old row title), then these words.
    assert.deepEqual(calculatorViewEntry(v).aliases, [v.title, ...aliases], `${v.tab}: the row's entry carries them`);
    for (const a of aliases) assert.ok(text.includes(a.toLowerCase()), `${v.tab}: "${a}" is shown on the view`);
  }
  // A drug or agent the view lists lands on that view first.
  for (const [query, tab] of [
    ["cefazolin", "abx"],
    ["Cefazolin", "abx"],
    ["vancomycin", "abx"],
    ["norepinephrine", "drip"],
    ["sevoflurane", "mac"],
    ["bupivacaine", "local"],
    ["NPO deficit", "fluids"],
  ] as const) {
    const first = searchEntries(toolSearchList, query, "tool")[0];
    assert.equal(first && calculatorViewOf(first.id)?.tab, tab, `${query}: first row is the ${tab} view`);
    assert.equal(calculatorViewHref(tab), `/appstore/calculators?tab=${tab}`);
  }
  // A catalog tool titled with the words keeps its place first.
  assert.equal(searchEntries(toolSearchList, "allowable blood loss", "tool")[0]?.id, "blood");
});

test("U4.7 fix 4: Tools branches on the deferred query; its search field is named 'Search tools'", () => {
  const src = fileText("app/(tabs)/or/tools.tsx").replace(/\s+/g, " ");
  assert.match(src, /const searching = deferredQuery\.trim\(\) !== "";/);
  assert.match(src, /\{searching \? \(/);
  assert.doesNotMatch(src, /query\.trim\(\) \?/, "no branch on the live field value");
  assert.match(src, /<SearchField value=\{query\} onChange=\{setQuery\} placeholder="Search tools…" accessibilityLabel="Search tools" \/>/);
});

test("U4.7 fix 4: SearchField shows keyboard focus on its box, drops the web input ring, and takes a spoken name", () => {
  const all = fileText("components/ui/clinical.tsx");
  const at = all.indexOf("export function SearchField(");
  const src = all.slice(at, all.indexOf("\n}\n", at)).replace(/\s+/g, " ");
  // The name: a prop, defaulting to the label every other caller had.
  assert.match(src, /accessibilityLabel = "Search names, aliases or topics",/);
  assert.match(src, /<TextInput accessibilityLabel=\{accessibilityLabel\}/);
  // Focus: tracked on the input, drawn as a 2 pt accent border on the box, the extra point given back.
  assert.match(src, /onFocus=\{\(\) => setFocused\(true\)\} onBlur=\{\(\) => setFocused\(false\)\}/);
  // C2.2 (T-C2.2), table procedure: the border, padding and outline were written here (`borderWidth: focused ? 2 : 1`, `t.line`, `15 : 16`);
  // they are the search well both fields take now, drawn in tests/controls-c22.test.ts.
  assert.match(src, /const well = useSearchWell\(focused\);/);
  assert.match(src, /<View style=\{well\.box\}>/);
  const well = fileText("components/ui/useSearchWell.ts").replace(/\s+/g, " ");
  assert.match(well, /const edge = focused \? 2 : 1;/);
  assert.match(well, /borderColor: focused \? t\.accent : t\.controlLine, borderWidth: edge,/);
  assert.match(well, /paddingHorizontal: WELL_SIDE \+ 1 - edge,/);
  // Web only: no outline on the bare input.
  assert.match(src, /style=\{well\.input\}/);
  assert.match(well, /export const noWebRing = \(Platform\.OS === "web" \? \{ outlineStyle: "none", outlineWidth: 0 \} : \{\}\) as unknown as TextStyle;/);
  assert.match(well, /\.\.\.noWebRing,/);
});

test("U4.7 fix 5: each calculator view's row title names its result and reads apart from its catalog sibling", () => {
  const calc = fileText("app/appstore/calculators.tsx");
  const titles = new Map(tools.map((e) => [e.id, e.title]));
  const lower = new Set(tools.map((e) => e.title.toLowerCase()));
  const stop = new Set(["and", "by", "in", "the", "a", "an", "to", "of", "for", "with", "from"]);
  const words = (s: string) =>
    new Set(s.toLowerCase().replace(/[(),:]/g, " ").split(/\s+/).filter((w) => w && !stop.has(w)));
  assert.deepEqual(Object.keys(viewRowTitle).sort(), listedViews.map((v) => v.tab).sort(), "a row title per listed view");
  assert.equal(new Set(Object.values(viewRowTitle)).size, listedViews.length, "no two view rows share a title");
  for (const v of listedViews) {
    const row = calculatorViewEntry(v).title;
    assert.equal(row, viewRowTitle[v.tab]);
    // The v1 tab label is untouched on the calculators screen, and the row no longer uses it.
    assert.ok(calc.includes(`{ key: '${v.tab}', label: '${v.title}',`), `${v.tab} keeps the v1 tab label`);
    assert.notEqual(row.toLowerCase(), v.title.toLowerCase(), `${v.tab}: not the bare tab label`);
    assert.ok(!lower.has(row.toLowerCase()), `${v.tab}: "${row}" is not a catalog tool's title`);
    // Every row a view sits next to in its group (above and below) differs from it by two words or more.
    const group = toolGroups.find((g) => g.ids.includes(viewId(v.tab)))!;
    const at = group.ids.indexOf(viewId(v.tab));
    const neighbours = [SIBLING[v.tab], group.ids[at - 1], group.ids[at + 1]].filter((id): id is string => !!id && titles.has(id));
    for (const id of new Set(neighbours)) {
      const other = words(titles.get(id)!);
      const own = [...words(row)].filter((w) => !other.has(w));
      assert.ok(own.length >= 2, `${v.tab}: "${row}" vs "${titles.get(id)}" differs by ${own.join(", ") || "nothing"}`);
    }
  }
  // The search words still land on the view: the tab labels, as before, and a drug the view lists.
  for (const [query, tab] of [["Drip", "drip"], ["MAC", "mac"], ["Antibiotic", "abx"], ["cefazolin", "abx"]] as const) {
    const hits = searchEntries(toolSearchList, query, "tool");
    const at = hits.findIndex((e) => calculatorViewOf(e.id)?.tab === tab);
    assert.ok(at >= 0 && at < 3, `${query}: the ${tab} view is in the first three (at ${at})`);
  }
});

test("U4.7 critic (hierarchy): a search that finds a calculator view puts that view first, before Clinical calculators", () => {
  for (const [q, tab] of [
    ["Drip", "drip"],
    ["MAC", "mac"],
    ["Antibiotic", "abx"],
    ["cefazolin", "abx"],
  ] as const) {
    const found = toolSearch(q).map((e) => e.id);
    assert.equal(found[0], viewId(tab), `${q}: ${found.slice(0, 3).join(", ")}`);
    // The catch-all stays in the results, after the view.
    assert.ok(found.indexOf(CALCULATORS_ID) > 0, `${q}: Clinical calculators still listed`);
  }
  // A search that finds no view leaves the plain ranking alone.
  assert.deepEqual(toolSearch("Apfel").map((e) => e.id), searchEntries(toolSearchList, "Apfel", "tool").map((e) => e.id));
  // The screen runs this search, not the plain one.
  assert.match(fileText("app/(tabs)/or/tools.tsx"), /searching \? toolSearch\(deferredQuery\) : \[\]/);
});

test("U4.7 critic (copy): no view's summary opens with its sibling's title", () => {
  for (const v of listedViews) {
    const sib = SIBLING[v.tab] ? catalog.find((e) => e.id === SIBLING[v.tab]) : undefined;
    if (!sib) continue;
    const sum = calculatorViewEntry(v).summary.toLowerCase();
    assert.ok(!sum.startsWith(sib.title.toLowerCase()), `${v.tab}: "${sum}" opens with "${sib.title}"`);
  }
});

test("U4.7 critic (native feel): SearchField has a clear control while it holds text, and a Search key", () => {
  const src = fileText("components/ui/clinical.tsx");
  const field = src.slice(src.indexOf("export function SearchField("), src.indexOf("export { EmptyState }"));
  assert.match(field, /returnKeyType="search"/);
  assert.match(field, /\{value \? \(\s*<PressableScale\s+accessibilityRole="button"\s+accessibilityLabel="Clear search"/);
  assert.match(field, /onChange\(""\);\s*inputRef\.current\?\.focus\(\);/);
  assert.match(field, /width: 44,\s*height: 44,/);
});
