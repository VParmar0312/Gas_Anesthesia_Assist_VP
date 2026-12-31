/**
 * U4.4 (S-088): Library root and search, results first. While the field has text the results sit directly under it
 * (the type chips and tiles hide); the field has a clear button and a Search key that opens the top row; Today's
 * search bar opens Library with the cursor in the field; a nerve-block facet sits with the type chips.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { catalog } from "../content/catalog";
import { pageType } from "../content/sectionState";
import {
  CASES_PAGE,
  CASES_SHOWN,
  facetSearch,
  inFacet,
  LIBRARY_KINDS,
  resultLayout,
  resultLines,
  rowSummary,
  stackedRow,
  SUMMARY_LINES,
  TITLE_LINES,
  topRow,
  wayDetailLines,
} from "../services/librarySearch";
import { AX1, AX3 } from "../constants/theme";
import { searchEntries } from "../services/search";
import { fileText, source } from "./helpers/source";

const discovery = fileText("features/Discovery.tsx");
// What renders between the search field and the reference rows, one top-level child per line (6-space indent).
const between = () => {
  const from = discovery.indexOf("<LibrarySearchField");
  const field = discovery.slice(from, discovery.indexOf("/>", from) + 2);
  const start = from + field.length;
  return discovery.slice(start, discovery.indexOf(RESULTS, start));
};
// The first results block: the best reference (or, with no case match, every reference on the page).
const RESULTS = "{results.top.length > 0 && (";

test("U4.4: while the field has text, nothing but the facet note and the resident's cases sits above the results", () => {
  const children = between()
    .split("\n")
    .filter((line) => /^ {6}\S/.test(line))
    .map((line) => line.trim())
    // Closing lines of a child, and JSX comments.
    .filter((line) => !/^(\)\}|\) : null\}|\}|\/>|<\/>|\{\/\*|\*\/\})/.test(line));
  const allowed = [
    /^\{(!locked && )?!query && /,
    /^\{!!query && kind !== "all" && \($/,
  ];
  for (const child of children)
    assert.ok(allowed.some((re) => re.test(child)), `shown above the results while typing: ${child}`);
  // U4.4 fix (hierarchy): the best reference, then "Your cases", then the other references.
  const top = discovery.indexOf(RESULTS);
  const cases = discovery.indexOf("<Heading>Your cases</Heading>");
  const more = discovery.indexOf("<Heading>More references</Heading>");
  assert.ok(top > 0 && top < cases && cases < more, "best reference, the resident's cases, then the rest");
});

test("U4.4: the type chips and the drug-class row show only with an empty field", () => {
  assert.match(discovery, /\{!query && !root && \(\s*<Choice\s+label="Browse by type"\s+display=\{sentence\}/);
  // C1.4 (T-C1.4), table procedure: the Txt here was written `size=\{15\}`; the 15 pt line is the body role now (16/23).
  assert.match(discovery, /\{!query && kind === "drug" && \(\s*<>\s*<Txt bold role="body">\s*Drug class/);
  assert.equal(discovery.match(/<Choice\b/g)?.length, 1);
});

test("U4.4: the reference count moves below the results while the field has text", () => {
  const rows = discovery.indexOf(RESULTS);
  assert.ok(rows > 0 && discovery.indexOf("{!query && count}") < rows, "empty field: count above the list");
  assert.ok(discovery.indexOf("{!!query && count}") > rows, "with text: count after the results");
  assert.equal(discovery.match(/<Badge label="OFFLINE COLLECTION" ground="page" \/>/g)?.length, 1, "drawn once, placed twice");
});

// U4.4 fix 6: Library's own field (features/Discovery.tsx), so the kit's SearchField, which U4.7 edits, is left alone.
const libraryField = () => discovery.slice(discovery.indexOf("function LibrarySearchField("));

test("U4.4: the field has a Search key and a clear button shown only while there is text", () => {
  const field = libraryField();
  assert.ok(field.length > 0, "LibrarySearchField exists");
  assert.match(field, /accessibilityLabel="Search names, aliases or topics"/, "journeys type into this name");
  assert.match(field, /returnKeyType="search"/);
  assert.match(field, /onSubmitEditing=\{onSubmit\}/);
  assert.match(
    field,
    /\{value \? \(\s*<PressableScale\s+accessibilityRole="button"\s+accessibilityLabel="Clear search"[\s\S]*?onChange\(""\);\s+inputRef\.current\?\.focus\(\);[\s\S]*?width: 44,\s+height: 44,/,
  );
  assert.match(field, /<Icon name="close" \/>/);
  assert.match(field, /<TextInput\s+ref=\{inputRef\}/, "the ref the screen focuses");
  // The kit's SearchField opens no row on the Search key (that is Library's, onSubmit above). U4.7's critic gave the kit
  // field its own clear button (pinned in tests/tool-groups.test.ts), so a clear control there is no longer a sign that
  // Library's field leaked into it.
  const kit = fileText("components/ui/clinical.tsx");
  const shared = kit.slice(kit.indexOf("export function SearchField"), kit.indexOf("export { EmptyState }"));
  assert.doesNotMatch(shared, /onSubmitEditing|onSubmit\b/);
});

test("U4.4 fix 4: the Search key opens the top row the list shows (the best reference, else the first of the resident's cases), from the typed text", () => {
  const open = discovery.slice(discovery.indexOf("const openTopRow = () => {"), discovery.indexOf("const root ="));
  assert.ok(open.length > 0, "openTopRow exists");
  assert.match(
    open,
    /const top = topRow\(\s*searchCases\(caseRows, query, \(h\) => h\),\s*facetSearch\(catalog, query, kind, category, notesById\),\s*\);/,
    "the same two lists the results draw, recomputed from the typed text",
  );
  assert.doesNotMatch(open, /deferredQuery/);
  // With no reference, a case row opens its page; one with no page (it only unfolds) leaves the list. No recent search
  // for a case.
  assert.match(open, /if \(top\?\.case\) \{\s*if \(top\.case\.open\) router\.push\(top\.case\.open\);\s*return;\s*\}/);
  assert.match(open, /if \(!top\?\.entry\) return;/, "no result: the list stays");
  assert.match(open, /recordSearch\(query\)[\s\S]*recordRecent\(top\.entry\.id\)[\s\S]*router\.push\(entryRoute\(top\.entry\)\)/);
  assert.match(discovery, /<LibrarySearchField\s+value=\{query\}\s+onChange=\{setQuery\}\s+onSubmit=\{openTopRow\}\s+inputRef=\{inputRef\}/);
  // The case rows the Search key reads are the ones the list draws: the list searches the same caseRows.
  assert.match(discovery, /const caseHits = useMemo\(\(\) => searchCases\(caseRows, deferredQuery, \(h\) => h\), \[caseRows, deferredQuery\]\);/);
  // topRow (U4.4 fix, hierarchy): the best reference wins, as it leads the list; then the first case; then nothing.
  const [a, b] = catalog;
  assert.deepEqual(topRow(["case-1", "case-2"], [a, b]), { entry: a });
  assert.deepEqual(topRow(["case-1", "case-2"], []), { case: "case-1" });
  assert.deepEqual(topRow([], [a, b]), { entry: a });
  assert.equal(topRow([], []), undefined);
});

test("U4.4: Today's search bar opens Library with the cursor in the field", () => {
  const today = source("today");
  const bar = today.slice(today.indexOf("function SearchBar()"), today.indexOf("export default function Home"));
  assert.match(bar, /router\.push\(\{ pathname: "\/\(tabs\)\/library", params: \{ focus: "1" \} \}\)/);
  assert.match(
    discovery,
    /if \(focus !== "1"\) return;\s+inputRef\.current\?\.focus\(\);\s+navigation\.setParams\(\{ focus: undefined \} as never\);/, // S-901, table procedure: was router.setParams
    "focused, and the param cleared so a later visit does not raise the keyboard",
  );
});

test("U4.4: with an empty field, the four tiles (Crisis among them) come first, then favourites and recents as grouped flat rows", () => {
  const fav = discovery.indexOf("<Heading>Favorites</Heading>\n                <RowList");
  const recent = discovery.indexOf("<Heading>Recently opened</Heading>");
  const grid = discovery.indexOf('title="Case setups"');
  const choice = discovery.indexOf('label="Browse by type"');
  // D-74: /library has no header Crisis because its first screen holds the way to the protocols, so the tile row sits
  // right under the field and the recent searches, above lists whose length the resident controls.
  const searches = discovery.indexOf("RECENT SEARCHES · NO PATIENT DETAILS");
  assert.ok(
    searches > 0 && searches < grid && grid < fav && fav < recent && recent < choice,
    "recent searches, tiles, favourites, recents, then the chips",
  );
  const block = discovery.slice(discovery.lastIndexOf("{!query && root && (", grid), fav);
  // S-204 (§4.4 table): the block's first child is the choice between the 2x2 grid (below AX1, first in the source)
  // and, from AX1, one grouped list of the four ways in; Favorites and Recently opened follow either one.
  assert.match(
    block,
    /^\{!query && root && \(\s*<>\s*\{\/\*[\s\S]*?\*\/\}\s*\{!waysAsRows \? \(\s*<Grid>[\s\S]*?<\/Grid>\s*\) : \(\s*(?:\/\/[^\n]*\n\s*)*<RowGroup>\s*(?:<WayRow\b[\s\S]*?\/>\s*){4}<\/RowGroup>\s*\)\}\s*\{\/\*[\s\S]*?\*\/\}\s*<Private fallback=\{null\}>/,
    "the ways in (grid or rows) are the block's first child",
  );
  assert.match(discovery, /<RowGroup>\s*\{entries\.map\(\(e\) => \(\s*<EntryRow entry=\{e\} key=\{`\$\{keyPrefix\}-\$\{e\.id\}`\} flat lines=\{TITLE_LINES\} \/>/);
  const root = discovery.slice(grid, discovery.indexOf("</Grid>", grid));
  for (const [title, press] of [
    ["Case setups", 'setKind("procedure")'],
    ["Nerve blocks", 'setKind("block")'],
    ["Calculators", 'setKind("tool")'],
    ["Crisis", 'router.push("/(tabs)/or/crisis")'],
  ])
    assert.match(root.slice(root.indexOf(`title="${title}"`)), new RegExp(`onPress=\\{\\(\\) => ${press.replace(/[()/[\]]/g, "\\$&")}\\}`), title);
});

test("S-204: from AX1 a row shows one line of detail below AX3 and none from AX3; AX3 is React Native's 2.643", () => {
  // RCTAccessibilityManager.mm, multipliers table: UIContentSizeCategoryAccessibilityExtraLarge (AX3) is 2.643.
  assert.equal(AX3, 2.643);
  assert.ok(AX1 < AX3);
  for (const scale of [AX1, 2.143, AX3 - 0.001]) assert.equal(wayDetailLines(scale), 1, `one line at ${scale}`);
  for (const scale of [AX3, 3.143, 3.571]) assert.equal(wayDetailLines(scale), 0, `no detail at ${scale}`);
});

test("S-204: from AX1 the four ways in are one grouped list of rows, Crisis first, outside the lock, opening what the tiles open", () => {
  assert.match(discovery, /const \{ fontScale \} = useWindowDimensions\(\);\s*const waysAsRows = stackedRow\(fontScale\);/);
  const root = discovery.slice(discovery.indexOf("{!query && root && ("), discovery.indexOf("<Private fallback={null}>"));
  const rows = root.slice(root.indexOf(") : ("), root.indexOf("</RowGroup>"));
  assert.ok(root.indexOf("{!waysAsRows ? (") < root.indexOf("<Grid>"), "the grid is the below-AX1 branch");
  assert.ok(rows.includes("<RowGroup>") && !/<Tile\b|<Grid>|<Private\b/.test(rows), "one grouped list, no tile, not behind the lock");
  const tags = [...rows.matchAll(/<WayRow\s+([\s\S]*?)\/>/g)].map((m) => m[1]);
  assert.deepEqual(
    tags.map((t) => t.match(/\btitle="([^"]+)"/)?.[1]),
    ["Crisis", "Case setups", "Nerve blocks", "Calculators"],
    "Crisis first, so its row starts on an iPhone SE's first screen at AX5",
  );
  const grid = root.slice(root.indexOf("<Grid>"), root.indexOf("</Grid>"));
  for (const t of tags) {
    const title = t.match(/\btitle="([^"]+)"/)![1];
    const tile = grid.slice(grid.indexOf(`title="${title}"`));
    const field = (src: string, name: string) => src.match(new RegExp(`\\b${name}=("[^"]*"|\\{\\(\\) => [^\\n]*\\})`))?.[1];
    for (const name of ["onPress", "icon", "tone", "detail"]) assert.ok(field(t, name), `${title}: a literal ${name}`);
    assert.equal(field(t, "onPress"), field(tile, "onPress"), `${title}: opens what its tile opens`);
    assert.equal(field(t, "icon"), field(tile, "icon"), `${title}: the tile's icon`);
    assert.equal(field(t, "tone"), field(tile, "tone"), `${title}: the tile's tone`);
    assert.equal(field(t, "detail"), field(tile, "subtitle"), `${title}: the tile's subtitle as its detail`);
  }
  // A row: stacked as More in Library's rows are from AX1 (a small icon above the text, no chevron), 44 pt at least,
  // named by its visible text; its detail lines come from wayDetailLines.
  const row = discovery.slice(discovery.indexOf("function WayRow("), discovery.indexOf("/** U4.4 (S-088): one reference in the results"));
  assert.match(row, /accessibilityRole="button"\s+onPress=\{onPress\}\s+style=\{\{\s+minHeight: 44,/);
  // C1.4 (T-C1.4), table procedure: the Txt here was written `size=\{17\} bold`; the same 17/25 at 600, now through the cardTitle role.
  // C2.1 (T-C2.1), table procedure: was `<IconBox icon={icon} tone={tone} small />` and an uncapped title; a slate row's icon has no
  // square (RowMark, tests/icon-family.test.ts), and the title stands a step under the page's (S-855 item 7).
  assert.match(row, /<RowMark icon=\{icon\} tone=\{tone\} squareScale=\{fontScale\} \/>\s*<Txt role="cardTitle" maxScale=\{useWayCap\(title\)\}>\s*\{title\}\s*<\/Txt>/);
  assert.match(row, /const detailLines = wayDetailLines\(fontScale\);/);
  // C1.4 (T-C1.4), table procedure: the Txt here was written `size=\{13\}`; the same 13/19 text, now through the secondary role.
  assert.match(row, /\{detailLines \? \(\s*<Txt role="secondary" muted numberOfLines=\{detailLines\}>\s*\{detail\}\s*<\/Txt>\s*\) : null\}/);
  assert.doesNotMatch(row, /accessibilityLabel|ChevronRight|borderWidth|backgroundColor/);
});

test("U4.4 fix 4 (states): an empty Favorites or Recently opened list shows nothing on the Library root", () => {
  // The empty Favorites heading and its hint took about 80 px of the first screen and offered nothing to tap.
  assert.equal(discovery.match(/<Heading>Favorites<\/Heading>/g)?.length, 1, "one Favorites heading");
  assert.match(discovery, /\{favorites\.length \? \(\s*<>\s*<Heading>Favorites<\/Heading>\s*<RowList entries=\{favorites\}/);
  assert.match(discovery, /\{recents\.length \? \(\s*<>\s*<Heading>Recently opened<\/Heading>\s*<RowList entries=\{recents\}/);
  assert.doesNotMatch(discovery, /Save useful references/);
  assert.doesNotMatch(discovery, /!favorites\.length/, "nothing is drawn for an empty list");
});

test("U4.4: a nerve-block facet keeps exactly the block pages and leaves the ranking to the search engine", () => {
  assert.ok(LIBRARY_KINDS.includes("block"));
  assert.match(discovery, /options=\{LIBRARY_KINDS\}/);
  const blocks = catalog.filter((e) => pageType(e) === "block");
  assert.ok(blocks.length > 20, `${blocks.length} block pages`);
  assert.deepEqual(
    facetSearch(catalog, "", "block").map((e) => e.id).sort(),
    blocks.map((e) => e.id).sort(),
  );
  // Same order as the engine's own results, filtered: no ranking of its own.
  for (const q of ["interscalene", "femoral", "volume"])
    assert.deepEqual(
      facetSearch(catalog, q, "block").map((e) => e.id),
      searchEntries(catalog, q, "all").filter((e) => pageType(e) === "block").map((e) => e.id),
      q,
    );
  assert.equal(facetSearch(catalog, "interscalene", "block")[0]?.id, "block-interscalene");
  // The other facets are unchanged: a kind, and for drugs a class.
  assert.deepEqual(facetSearch(catalog, "pro", "drug"), searchEntries(catalog, "pro", "drug"));
  const opioid = catalog.find((e) => e.kind === "drug" && e.summary === "Opioid")!;
  assert.equal(inFacet(opioid, "drug", "Opioid"), true);
  assert.equal(inFacet(opioid, "drug", "Vasopressor"), false);
  assert.equal(inFacet(opioid, "block"), false);
});

test("U4.4 fix: the results are grouped lists of flat rows, the same as Favorites, not a box per row", () => {
  const start = discovery.indexOf(RESULTS);
  assert.ok(start > 0, "results block");
  const end = discovery.indexOf("{entries.length > shown && (", start);
  const block = discovery.slice(start, end);
  // Three groups: the best reference; "Your cases" with its Show all row; the other references.
  assert.match(block, /^\{results\.top\.length > 0 && \(\s*<RowGroup>\s*\{results\.top\.map\(\(e\) => \(\s*<ResultRow key=\{e\.id\} entry=\{e\} query=\{query\} \/>/);
  assert.match(block, /\{results\.cases\.length > 0 && \(\s*<>\s*<Heading>Your cases<\/Heading>\s*<RowGroup>\s*\{results\.cases\.map\(\(h\) => \(\s*<CaseHit/);
  assert.match(block, /\{results\.hiddenCases > 0 && \(\s*<ShowAllRow\s+title=\{moreCasesTitle\(results\.cases\.length, caseHits\.length\)\}\s+onPress=\{casesOpen \? showMoreCases : \(\) => setOpenCasesFor\(caseKey\)\}/);
  assert.match(block, /\{results\.more\.length > 0 && \(\s*<>\s*<Heading>More references<\/Heading>\s*<RowGroup>\s*\{results\.more\.map\(\(e\) => \(\s*<ResultRow key=\{e\.id\} entry=\{e\} query=\{query\} \/>/);
  assert.doesNotMatch(block, /\bsubtle\b/, "no filled button inside the lists");
  assert.equal(block.match(/<RowGroup>/g)?.length, 3);
  // A result row is a flat EntryRow, its title cut to three lines, that keeps the typed text as a recent search.
  const row = discovery.slice(discovery.indexOf("function ResultRow("), discovery.indexOf("function ShowAllRow("));
  assert.match(row, /<EntryRow\s+entry=\{entry\}\s+flat\s+lines=\{TITLE_LINES\}\s+onOpen=\{\(\) => \{\s*if \(!locked\) void recordSearch\(query\)/);
  // RowGroup: one surface, a fill and no border, PanelRows drawing the hairlines.
  const rowGroup = discovery.slice(discovery.indexOf("function RowGroup("), discovery.indexOf("function RowList("));
  // C2.R (S-863 item 3), table procedure: was `<PanelRows>`; the hairline runs from the row's text to the surface's edge.
  // C2.1 (T-C2.1), table procedure: the inset was 58 (a 46 pt square and the 12 pt gap); the icon's slot is ROW_SLOT, 28.
  // Where a row of the list is a crisis protocol, which keeps its 46 pt square, the slot of every row in it is 46.
  assert.match(discovery, /\nconst ROW_SLOT = 28;\nconst CRISIS_SLOT = 46;\n/);
  assert.match(rowGroup, /const slot = rowSlot\(children\);/);
  // C2.3 (S-859 item 1), table procedure: was a fill alone; the palette's edge (0 in light and dark) returns in increased contrast.
  assert.match(rowGroup, /<View style=\{plain \? undefined : \{ backgroundColor: t\.surface, borderRadius: 22, paddingHorizontal: 16, borderWidth: t\.containerEdge, borderColor: t\.line, overflow: "hidden" \}\}>\s*(?:\{\/\*[\s\S]*?\*\/\}\s*)?<RowSlot\.Provider value=\{slot\}>\s*<PanelRows inset=\{plain \? 0 : slot \+ 12\} bleed=\{plain \? 0 : 16\}>\{children\}<\/PanelRows>\s*<\/RowSlot\.Provider>/);
  // U4.4 fix 4 (large text): from AX1 a plain list, so the group's inset never breaks a word that fits the screen.
  assert.match(rowGroup, /const plain = stackedRow\(fontScale\);/);
  // C2.3 (S-859 item 1), table procedure: was no borderWidth or borderColor at all; the one line is the palette's edge.
  assert.deepEqual([...rowGroup.matchAll(/border\w*(?:Width|Color): [^, ]+/g)].map((x) => x[0]), ["borderWidth: t.containerEdge", "borderColor: t.line"]);
  // A case row and the Show all row are flat too: no border, no stripe, no fill of their own; 44 pt at least.
  const hit = discovery.slice(discovery.indexOf("function CaseHit("), discovery.indexOf("type CaseRow"));
  assert.doesNotMatch(hit, /borderWidth|borderLeftWidth|borderRadius|backgroundColor/);
  assert.match(hit, /highlight=\{useContext\(RowBleed\)\}[\s\S]*paddingVertical: 12,\s+minHeight: 64,/);
  const all = discovery.slice(discovery.indexOf("function ShowAllRow("), discovery.indexOf("function ShortcutRow("));
  assert.doesNotMatch(all, /borderWidth|borderRadius|backgroundColor|t\.accent/);
  assert.match(all, /accessibilityRole="button"[\s\S]*minHeight: 44,[\s\S]*<Txt size=\{17\}>\{title\}<\/Txt>/, "named by its visible text");
});

test("U4.4 fix (hierarchy): the best reference leads, then at most two of the resident's cases, then the rest", () => {
  const refs = facetSearch(catalog, "cesarean", "all");
  assert.ok(refs.length >= 2, `${refs.length} references for cesarean`);
  assert.match(refs[0].title, /^Cesarean section .*: case setup$/, "the best match is the cesarean case setup");
  const cases = Array.from({ length: 11 }, (_, i) => `case-${i + 1}`);
  const folded = resultLayout(refs, cases, 40);
  assert.deepEqual(folded.top, [refs[0]], "the best reference alone above the cases");
  assert.equal(CASES_SHOWN, 2);
  assert.deepEqual(folded.cases, ["case-1", "case-2"]);
  assert.equal(folded.hiddenCases, 9, "Show all 11 cases");
  assert.deepEqual(folded.more, refs.slice(1, 40));
  assert.ok(folded.more.length >= 1);
  const open = resultLayout(refs, cases, 40, CASES_PAGE);
  assert.deepEqual(open.cases, cases);
  assert.equal(open.hiddenCases, 0);
  // No case match: the page's references are one list, as before.
  const plain = resultLayout(refs, [], 40);
  assert.deepEqual(plain.top, refs.slice(0, 40));
  assert.deepEqual(plain.more, []);
  // No reference: the cases alone.
  assert.deepEqual(resultLayout([], cases.slice(0, 1), 40), { top: [], cases: ["case-1"], hiddenCases: 0, more: [] });
  // The per-row YOUR CASE overline is gone: the group's label names the rows.
  assert.doesNotMatch(discovery, /YOUR CASE/);
  assert.equal(discovery.match(/<Heading>Your cases<\/Heading>/g)?.length, 1);
});

test("U4.4 fix 4 (hierarchy): a Library list row's title takes three lines at most below AX1, icon at the top", () => {
  // A long setup (pediatric radiation therapy: a 97-character title) took a whole SE screen in one row. The page keeps
  // the whole title.
  const row = discovery.slice(discovery.indexOf("export function EntryRow("), discovery.indexOf("function CaseHit("));
  assert.match(row, /alignItems: lines \? "flex-start" : "center",/, "top-aligned when cut; other screens unchanged");
  // C1.4 (T-C1.4), table procedure: the Txt here was written `size=\{17\} bold`; the same 17/25 at 600, now through the cardTitle role.
  assert.match(row, /<Txt role="cardTitle" bold numberOfLines=\{lines && resultLines\(fontScale, false, lines\)\} maxScale=\{fit\(entry\.title, 17\)\}>\s*\{entry\.title\}/);
  assert.equal(TITLE_LINES, 3);
  assert.ok(TITLE_LINES > SUMMARY_LINES, "a case row's title may run longer than its detail");
  const hit = discovery.slice(discovery.indexOf("function CaseHit("), discovery.indexOf("type CaseRow"));
  assert.match(hit, /alignItems: "flex-start",/);
  // Only Library's lists cut a title: the EntryRows on OR, Crisis, a library page and the catalogue pass no lines.
  for (const file of ["app/(tabs)/or/index.tsx", "app/(tabs)/or/crisis/index.tsx", "app/library/[id].tsx", "app/catalogue.tsx"])
    assert.doesNotMatch(fileText(file), /<EntryRow[^>]*\blines=/, file);
  assert.match(fileText("components/ui/Txt.tsx"), /<Text\s+numberOfLines=\{numberOfLines\}/);
});

test("U4.4 (lead decision, session 4): every row's summary is its catalog summary, whole, at every text size", () => {
  // Five passes at a shortened summary each dropped a condition or a caution somewhere; the row shows the summary as
  // it did before U4.4. Run over the whole catalog: the text the row draws is the entry's summary, character for
  // character.
  assert.ok(catalog.length > 600, `${catalog.length} entries`);
  for (const e of catalog) assert.equal(rowSummary(e), e.summary, e.id);
  const row = discovery.slice(discovery.indexOf("export function EntryRow("), discovery.indexOf("function CaseHit("));
  // The row draws that text in one Txt with no line limit (no clamp at any text size), and nothing else of the summary.
  // C1.4 (T-C1.4), table procedure: the Txt here was written `size=\{13\}`; the same 13/19 text, now through the secondary role.
  assert.match(row, /<Txt role="secondary" muted maxScale=\{fit\(rowSummary\(entry\), 13\)\}>\s*\{rowSummary\(entry\)\}\s*<\/Txt>/);
  assert.equal(row.match(/entry\.summary/g)?.length, 1, "the summary is read once, for the drug's class icon");
  assert.match(row, /categoryIcon\(entry\.summary, "pill"\)/);
  assert.doesNotMatch(discovery + fileText("services/librarySearch.ts"), /summaryPreview|previewChars|…`/, "no preview or cut left");
});

test("U4.4 fix (large text): result titles, and a case row's title and detail, wrap at AX1 and up and on an opened case row", () => {
  // At the accessibility text sizes a few lines of a 17 pt title hold a few words, so long catalog titles that share
  // their opening words ("Anesthesia for …") read the same; an opened YOUR CASE row kept its detail cut.
  assert.equal(resultLines(1), TITLE_LINES, "default size");
  assert.equal(resultLines(1.353), TITLE_LINES, "xxxLarge, the largest non-accessibility size");
  assert.equal(resultLines(AX1 - 0.001), TITLE_LINES);
  assert.equal(resultLines(1, false, SUMMARY_LINES), SUMMARY_LINES);
  for (const scale of [AX1, 2.143, 2.643, 3.571]) {
    assert.equal(resultLines(scale), undefined, `no cut at ${scale}`);
    assert.equal(resultLines(scale, false, SUMMARY_LINES), undefined, `no cut at ${scale}`);
  }
  assert.equal(resultLines(1, true), undefined, "an opened case row");
  const row = discovery.slice(discovery.indexOf("export function EntryRow("), discovery.indexOf("function CaseHit("));
  assert.doesNotMatch(row, /numberOfLines=\{lines\}/, "the title's cut is not fixed at every size");
  const hit = discovery.slice(discovery.indexOf("function CaseHit("), discovery.indexOf("type CaseRow"));
  assert.match(hit, /const \{ fontScale \} = useWindowDimensions\(\);/);
  assert.match(hit, /const titleLines = resultLines\(fontScale, expanded\);/);
  assert.match(hit, /const detailLines = resultLines\(fontScale, expanded, SUMMARY_LINES\);/);
  // C1.4 (T-C1.4), table procedure: the Txt here was written `size=\{17\} bold`; the same 17/25 at 600, now through the cardTitle role.
  assert.match(hit, /<Txt role="cardTitle" numberOfLines=\{titleLines\}>\s*\{title\}/);
  // C1.4 (T-C1.4), table procedure: the Txt here was written `size=\{13\}`; the same 13/19 text, now through the secondary role.
  assert.match(hit, /<Txt role="secondary" muted numberOfLines=\{detailLines\}>\s*\{detail\}/);
  assert.doesNotMatch(hit, /numberOfLines=\{(TITLE|SUMMARY)_LINES\}/);
});

test("U4.4 fix 4 (large text): from AX1 a Library row stacks, a small icon inline and no chevron, and the tile grids are one column", () => {
  // At 3.571 the rows kept a 46 pt icon column and the chevron, and "Propofol" broke as "Propof / ol".
  assert.equal(stackedRow(1), false);
  assert.equal(stackedRow(AX1 - 0.001), false);
  for (const scale of [AX1, 2.143, 3.571]) assert.equal(stackedRow(scale), true, `stacked at ${scale}`);
  const row = discovery.slice(discovery.indexOf("export function EntryRow("), discovery.indexOf("function CaseHit("));
  // S-731, S-732: every EntryRow stacks, not only Library's: on the crisis list "Malignant" broke beside its icon.
  assert.match(row, /const stacked = stackedRow\(fontScale\);/);
  // C2.1 (T-C2.1), table procedure: RowMark, here and below, was IconBox (a square of 46, or 36 when stacked).
  assert.match(row, /\{stacked \? null : <RowMark icon=\{icon\} tone=\{tone\} line=\{lines \? textRoles\[hideKind \? "cardTitle" : "label"\]\.lineHeight : undefined\} \/>\}/);
  // U4.5 (S-089) hides the kind line on the crisis list (hideKind); the small icon stays.
  // C1.4 (T-C1.4), table procedure: the Txt here was written `size=\{12\}`; the 12 pt tag is the label role now (12/17, 600, capped at 2.0x).
  assert.match(row, /<RowMark icon=\{icon\} tone=\{tone\} \/>\s*\{!hideKind && \(\s*<Txt role="label" muted>\s*\{entry\.kind\.toUpperCase\(\)\}/);
  // C2.R (S-863 item 3), table procedure: was `<ChevronRight` for every kind; the kit's chevron, but a crisis row keeps its own.
  // C2.1 (T-C2.1), table procedure: a crisis row's was `<ChevronRight size={18} ...>`; the same chevron, still in rose.
  assert.match(row, /\{stacked \? null : \(\s*<View style=\{\{ alignSelf: "center" \}\}>\s*(?:\{\/\*[^\n]*\s*)?<Icon name="chevron-right" color=\{tone === "slate" \? t\.muted : t\.tones\[tone\]\.ink\} \/>/);
  const hit = discovery.slice(discovery.indexOf("function CaseHit("), discovery.indexOf("type CaseRow"));
  assert.match(hit, /const stacked = stackedRow\(fontScale\);/);
  assert.match(hit, /\{stacked \? null : <RowMark icon="notebook" tone=\{tone\} line=\{textRoles\.cardTitle\.lineHeight\} \/>\}/);
  assert.match(hit, /\{stacked \? <RowMark icon="notebook" tone=\{tone\} \/> : null\}/);
  // C2.R (S-863 item 3), table procedure: was `<ChevronRight`; the kit's chevron.
  assert.match(hit, /\{stacked \? null : \(\s*<View style=\{\{ alignSelf: "center" \}\}>\s*<Icon name="chevron-right" color=\{t\.muted\} \/>/);
  // The tile grids go to one column above 1.4 (Grid), so a tile's title has the screen's width before AX1.
  const kit = fileText("components/ui/clinical.tsx");
  const grid = kit.slice(kit.indexOf("export function Grid("), kit.indexOf("export function Progress("));
  assert.match(kit, /export function gridStacked\(fontScale: number\): boolean \{\s*return fontScale > 1\.4;/);
  assert.match(grid, /flexDirection: gridStacked\(fontScale\) \? "column" : "row",/);
  assert.ok(1.4 < AX1);
  // In one column a fixed basis would be the tile's height and the larger text ran out of it ("Case" with "setups"
  // and "By procedure" spilling over the next tile at 3.571); there the tile is as tall as its content.
  const tile = kit.slice(kit.indexOf("export function Tile("), kit.indexOf("export function gridStacked("));
  assert.match(tile, /width: gridStacked\(fontScale\) \? undefined : 145,/);
});

test("U4.4 fix (native feel): the search field shows focus on its rounded border, not the browser's square outline", () => {
  const field = libraryField();
  // C2.2 (T-C2.2), table procedure: the outline, border, corner and padding below were written in this field (`borderWidth: focused ? 2 : 1`,
  // `t.line`, 12, `15 : 16`, `54 : 56`); they are the search well both fields take now, drawn in tests/controls-c22.test.ts.
  assert.match(field, /const well = useSearchWell\(focused\);/);
  assert.match(field, /<View style=\{well\.box\}>/);
  assert.match(field, /style=\{well\.input\}/);
  const well = fileText("components/ui/useSearchWell.ts");
  assert.match(well, /export const noWebRing = \(Platform\.OS === "web" \? \{ outlineStyle: "none", outlineWidth: 0 \} : \{\}\) as unknown as TextStyle;/, "the inner input's outline is removed on the web only");
  assert.match(well, /input: \{[^}]*\.\.\.noWebRing,/s);
  // S-855 item 6: the note field drew the browser's ring outside its own 2-pt focus edge.
  assert.match(fileText("components/ui/Field.tsx"), /\.\.\.noWebRing,/);
  assert.match(field, /onFocus=\{\(\) => setFocused\(true\)\}\s+onBlur=\{\(\) => setFocused\(false\)\}/);
  assert.match(well, /const edge = focused \? 2 : 1;/);
  assert.match(well, /borderColor: focused \? t\.accent : t\.controlLine,\s+borderWidth: edge,\s+borderRadius: radius\.pill,/, "the visible focus indicator");
  // The wider border takes its pixel from the padding and the input's height, so nothing moves on focus.
  assert.match(well, /paddingHorizontal: WELL_SIDE \+ 1 - edge,/);
  assert.match(well, /minHeight: Math\.max\(wellHeight\(glove\), Math\.ceil\(typeScale\.body\.line \* fontScale\) \+ 2\) - 2 \* edge,/);
});

test("U4.4 fix: the no-results hint names nothing that is hidden while typing", () => {
  assert.match(discovery, /title="No matching references"\s+detail="Try a generic name or an abbreviation\."/);
  assert.doesNotMatch(discovery, /different content type/, "the type chips hide while the field has text");
});

test("U4.4 fix 2: the Library root offers one way to each place; the chips appear once a facet is chosen", () => {
  // The tiles (Case setups, Nerve blocks, Calculators, Crisis) are the root's way in, so the chips that duplicate
  // them hide while the facet is "all"; Plan's link starts on procedures, with the chips.
  assert.doesNotMatch(discovery, /\{!query && \(\s*<Choice/);
  assert.match(discovery, /\{!query && !root && \(\s*<Choice\s+label="Browse by type"/);
  // Choosing "all" from the chips must bring the root back, so "all" stays an option.
  assert.ok(LIBRARY_KINDS.includes("all"));
});

test("U4.4 fix 2: the Library footer carries no review-status sentence (D-51)", () => {
  assert.match(discovery, /Content is bundled for offline access\. External sources require a\s+connection\.\s*<\/Txt>/);
  assert.doesNotMatch(discovery, /Review states/);
});

test("U4.4 fix 6 (rule 2): the other six Library shortcuts are one grouped list under More in Library, after the resident's own lists", () => {
  const grid = discovery.indexOf('title="Case setups"');
  const recent = discovery.indexOf("<Heading>Recently opened</Heading>");
  const more = discovery.indexOf("<Heading>More in Library</Heading>");
  assert.ok(grid > 0 && grid < recent && recent < more, "the four tiles, the resident's lists, then the shortcuts");
  // U4.4 fix 4: the reference count (what the collection holds, offline) sits between the resident's lists and the
  // shortcuts; on a clean phone the first screen ends on the four ways in, the count and the More heading.
  const count = discovery.indexOf("{!query && count}");
  assert.ok(recent < count && count < more, "the count comes before More in Library");
  const block = discovery.slice(more, discovery.indexOf("</RowGroup>", more));
  // One surface (RowGroup: a fill, the hairlines from PanelRows), as Favorites and Recently opened; no tile in it.
  assert.match(block, /^<Heading>More in Library<\/Heading>\s*<RowGroup>/);
  assert.doesNotMatch(block, /<Tile\b|<Grid>/);
  const titles = [...block.matchAll(/<ShortcutRow\s+title="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(titles, ["Pharmacology", "Labs & ABG", "Anticoagulation", "Cheat sheets", "Airway", "Attending preferences"]);
  assert.match(block, /title="Pharmacology"[\s\S]*?onPress=\{\(\) => setKind\("drug"\)\}/, "the drug facet stays one tap from the root");
  // A row: icon, title, one line of detail below AX1, chevron; 44 pt at least, named by its visible text (no label).
  const row = discovery.slice(discovery.indexOf("function ShortcutRow("), discovery.indexOf("type SearchInput"));
  assert.match(row, /accessibilityRole="button"\s+onPress=\{onPress\}\s+highlight=\{useContext\(RowBleed\)\}\s+style=\{\{\s+minHeight: 44,/);
  assert.doesNotMatch(row, /accessibilityLabel|borderWidth|backgroundColor/);
  // C2.1 (T-C2.1), table procedure: was `<IconBox icon={icon} tone="slate" />` and an uncapped title (S-855 item 7).
  assert.match(row, /\{stacked \? null : <RowMark icon=\{icon\} tone="slate" \/>\}/);
  // C1.4 (T-C1.4), table procedure: the Txt here was written `size=\{17\} bold / size=\{13\}`; the same 17/25 at 600, now through the cardTitle role; the same 13/19 text, now through the secondary role.
  assert.match(row, /<Txt role="cardTitle" maxScale=\{useWayCap\(title\)\}>\s*\{title\}\s*<\/Txt>\s*<Txt role="secondary" muted numberOfLines=\{resultLines\(fontScale, false, 1\)\}>\s*\{detail\}/);
  // C2.R (S-863 item 3), table procedure: was `<ChevronRight size={18} color={t.tones.slate.ink} />`; the kit's chevron.
  assert.match(row, /\{stacked \? null : <Icon name="chevron-right" color=\{t\.muted\} \/>\}/);
});

test("U4.4 fix 4 (rule 2): the Library root's tiles are a fill with no border and as tall as their content; other grids keep theirs", () => {
  const kit = fileText("components/ui/clinical.tsx");
  const tile = kit.slice(kit.indexOf("export function Tile("), kit.indexOf("export function Grid("));
  assert.match(tile, /plain = false,/, "opt-in");
  // C1.2 (T-C1.2), table procedure: was `borderWidth: plain ? 0 : 1,`. C1.3 (T-C1.3), table procedure: was
  // `borderWidth: plain ? 0 : t.containerEdge,`. Every tile, plain or not, draws the palette's edge in the palette's line
  // (0 in light and dark, so still a fill with no border there; 1 in increased contrast and OR-dim).
  assert.match(tile, /borderWidth: t\.containerEdge,\s+borderColor: t\.line,/);
  assert.doesNotMatch(tile, /borderWidth: plain|borderColor: c\.line/);
  assert.doesNotMatch(tile, /borderWidth: (plain \? 0 : )?[1-9]/);
  assert.match(tile, /minHeight: plain \? 44 : 153,/, "44 pt target, no fixed tile height");
  // Every Tile on the root (the four ways in; the five shortcuts are list rows, U4.4 fix 6) is plain. S-221: the root's
  // grid is the only one left in this file.
  const root = (marker: string) => {
    const at = discovery.indexOf(marker);
    return discovery.slice(discovery.lastIndexOf("<Grid>", at), discovery.indexOf("</Grid>", at));
  };
  for (const grid of [root('title="Case setups"')]) {
    const tiles = grid.split("<Tile").slice(1);
    assert.ok(tiles.length >= 4);
    for (const t of tiles) assert.match(t, /\n\s+plain\n/, t.slice(0, 40));
  }
  assert.equal(discovery.match(/<Grid>/g)?.length, 1);
  // Crisis is told apart by its rose icon box and chevron (the tone), not by a border.
  // C2.P (papercuts-c2r 20), table procedure: was "Step-by-step protocols", two lines on an iPhone SE.
  assert.match(root('title="Crisis"'), /title="Crisis"\s+\/\/[^\n]*\s+subtitle="Step by step"\s+tone="rose"\s+icon="crisis"\s+plain/);
});

test("U4.4 fix 4: the facet note widens the search to every type", () => {
  const note = discovery.slice(discovery.indexOf("{!!query && kind"), discovery.indexOf("{!locked && !query && searches.length"));
  assert.match(note, /^\{!!query && kind !== "all" && \(/);
  assert.match(note, /title="Search all types"\s+plain\s+onPress=\{\(\) => \{\s*setKind\("all"\);\s*setCategory\("All classes"\);/);
  assert.doesNotMatch(note, /initialKind/);
});

test("U4.4 fix 4 (D-60): a YOUR CASE row has its own slate glyph, not a case setup's clipboard; the Log tab has one glyph on every phone", () => {
  const hit = discovery.slice(discovery.indexOf("function CaseHit("), discovery.indexOf("type CaseRow"));
  // C2.1 (T-C2.1), table procedure: was clinical.tsx's `notebook: NotebookPen` and the tab bar's own `<NotebookPen`; one name for both.
  assert.match(hit, /<RowMark icon="notebook" tone=\{tone\} \/>/);
  assert.match(hit, /tone = "slate" as const/);
  assert.match(fileText("components/ui/Icon.tsx"), /\n  notebook: \{ sf: "square\.and\.pencil", lucide: NotebookPen \},/);
  // C2.5 (T-C2.5), table procedure: the Log tab was the notebook too, square.and.pencil on the iPhone, which has no filled
  // form for the selected tab. It is a page of text now, the same picture in both tab bars and used for nothing else.
  assert.match(fileText("components/ui/Icon.tsx"), /\n  log: \{ sf: "doc\.text", lucide: FileText \},/);
  assert.match(fileText("app/(tabs)/_layout.tsx"), /name="log"[\s\S]*?<Icon name="log" size=\{24\} color=\{color\} \/>/, "the Log tab's glyph");
  assert.match(
    fileText("components/shell/NativeShellTabs.ios.tsx"),
    // S-166, table procedure (program §4.4): was `name="log">`; every tab now also carries unstable_nativeProps. Same symbol.
    /<NativeTabs\.Trigger name="log"[^>]*>\s*<NativeTabs\.Trigger\.Icon sf=\{\{ default: "doc\.text", selected: "doc\.text\.fill" \}\} \/>/,
    "and the iPhone's tab bar",
  );
});

test("U4.4 fix 4: the Library root has no subtitle; the search field is the first thing under the title", () => {
  assert.doesNotMatch(discovery, /Clinical context, a little easier to find\./);
  assert.match(discovery, /<Screen title="Library">\s*<LibrarySearchField\b/);
});

test("U4.4 fix 3: the root's blocks show only with no facet chosen, all through the one root flag", () => {
  // S-221: no screen embeds this page on a facet any more, so the flag is the facet alone.
  assert.match(discovery, /const root = kind === "all";/);
  assert.doesNotMatch(discovery, /params\.kind === "drug"|kind=drug/, "no link opens the drug list since S-006");
  assert.doesNotMatch(discovery, /\{!query && kind (===|!==) "all"/, "no root-only block gated on the facet alone");
  for (const marker of ['title="Case setups"', "<Heading>More in Library</Heading>"]) {
    const at = discovery.indexOf(marker);
    assert.ok(at > 0, marker);
    const gate = discovery.lastIndexOf("{!query && ", at);
    assert.match(discovery.slice(gate, gate + 30), /^\{!query && root\b/, `${marker} is gated on root`);
  }
});

test("U4.4 fix 6 (copy): with no results the button names what it clears, and no '0 references' line shows", () => {
  // C2.4 (T-C2.4), table procedure: was a Button after the empty state, `title={kind === …}`. The same title and the same
  // clearing are one `clear` now: the empty state's own action, or the button alone where the search is for preferences.
  const clear = discovery.slice(discovery.indexOf("const clear = {"), discovery.indexOf("return (", discovery.indexOf("const clear = {")));
  assert.match(
    clear,
    /title: kind === "all" && category === "All classes" \? "Clear search" : "Clear search and filters",/,
    "'Clear search' with no facet or class set; 'and filters' only when one is",
  );
  const empty = discovery.slice(discovery.indexOf("{entries.length ? null : asksPreferences ? ("), discovery.indexOf("{!!query && count}"));
  assert.match(empty, /^\{entries\.length \? null : asksPreferences \? \(\s*<Button subtle \{\.\.\.clear\} \/>\s*\) : \(\s*<EmptyState[^>]*action=\{clear\}\s*\/>\s*\)\}/);
  assert.match(clear, /setQuery\(""\);\s*setKind\("all"\);\s*setCategory\("All classes"\);/);
  // The count row is drawn only when there is an entry; both places it shows read the same element.
  assert.match(discovery, /const count = entries\.length \? \(\s*<View/);
  assert.match(discovery, /<Badge label="OFFLINE COLLECTION" ground="page" \/>\s*<\/View>\s*\) : null;/);
});
