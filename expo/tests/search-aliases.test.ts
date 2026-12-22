/**
 * Library search leftovers. S-217: "neo" is two drugs, so both lead the list and the Search key opens neither.
 * S-218: the resident's matching cases show a page at a time. S-221: no screen embeds Discovery any more.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { catalog } from "../content/catalog";
import { searchAliases } from "../content/searchAliases";
import { CASES_PAGE, CASES_SHOWN, drugsSharing, facetSearch, leadingDrugs, moreCasesTitle, resultLayout, topRow } from "../services/librarySearch";
import { fileText, ROOT } from "./helpers/source";

const discovery = fileText("features/Discovery.tsx");
const NEO = ["drug-12", "drug-16"]; // phenylephrine, neostigmine

test("S-217: neo has a row for each drug, each with its own source, and lists both first", () => {
  const rows = searchAliases.filter((r) => r.alias === "neo");
  assert.deepEqual(rows.flatMap((r) => r.ids).sort(), NEO);
  assert.equal(new Set(rows.map((r) => r.source)).size, 2);
  for (const q of ["neo", "NEO", " neo "])
    assert.deepEqual(facetSearch(catalog, q, "all").slice(0, 2).map((e) => e.id).sort(), NEO, q);
});

test("S-217: the Search key stops for an alias of more than one drug; any other query names none", () => {
  assert.deepEqual([...drugsSharing(catalog, "Neo ")].sort(), NEO);
  // Classes in the catalog's own aliases are shared too ("opioid" opened alfentanil, the first by title).
  assert.ok(drugsSharing(catalog, "opioid").size > 1);
  // One drug's alias, a drug's title, a prefix, nothing.
  for (const q of ["phenyl", "neostig", "TXA", "propofol", "neos", "", "  "])
    assert.equal(drugsSharing(catalog, q).size, 0, q);
});

test("S-217: the Search key opens no row when the top one is a drug that shares the typed name", () => {
  const top = topRow([], facetSearch(catalog, "neo", "all"));
  assert.ok(top?.entry && drugsSharing(catalog, "neo").has(top.entry.id));
  const open = discovery.slice(discovery.indexOf("const openTopRow = () => {"), discovery.indexOf("const root ="));
  const stop = open.indexOf("if (drugsSharing(catalog, query).has(top.entry.id)) return;");
  // Before the recent search, the recently opened page and the push.
  assert.ok(stop > 0 && stop < open.indexOf("recordSearch(") && stop < open.indexOf("router.push(entryRoute("));
  // The keyboard closes by the TextInput's own default on submit; the field does not turn that off.
  assert.doesNotMatch(discovery, /submitBehavior|blurOnSubmit/);
});

test("S-217: the resident's cases never come between the drugs of a shared name", () => {
  const refs = facetSearch(catalog, "neo", "all");
  const page = resultLayout(refs, ["case-1"], 40, CASES_SHOWN, leadingDrugs("neo"));
  assert.deepEqual(page.top.map((e) => e.id).sort(), NEO);
  assert.deepEqual(page.more, refs.slice(2, 40));
  // Class words are catalog aliases of several drugs too, but not short names: one reference stays above the cases.
  // (caseWords() puts "emergency" on every emergency case, so residents find their own with it.)
  for (const q of ["emergency", "opioid", "analgesic", "antihypertensive", "propofol", "neostig", "", "  "]) {
    assert.equal(leadingDrugs(q).size, 0, q);
    const entries = facetSearch(catalog, q, "all");
    const { top, more } = resultLayout(entries, ["case-1"], 40, CASES_SHOWN, leadingDrugs(q));
    assert.equal(top.length, 1, q);
    assert.deepEqual(more, entries.slice(1, 40), q);
  }
});

test("S-218: 1,000 matching cases show 2, then 30 at a time, and the row says how many", () => {
  const cases = Array.from({ length: 1000 }, (_, i) => `case-${i + 1}`);
  assert.equal(resultLayout([], cases, 40).cases.length, 2);
  const first = resultLayout([], cases, 40, CASES_PAGE);
  assert.equal(first.cases.length, 30);
  assert.equal(first.hiddenCases, 970);
  assert.equal(moreCasesTitle(30, 1000), "Show more cases (30 of 1000 shown)");
  assert.equal(moreCasesTitle(2, 11), "Show all 11 cases", "one page holds them all");
  assert.match(discovery, /const \[casesShown, showMoreCases\] = usePagedCount\(caseKey, CASES_PAGE\);/);
  assert.match(discovery, /resultLayout\(entries, caseHits, shown, casesOpen \? casesShown : CASES_SHOWN, leadingDrugs\(deferredQuery\)\)/);
});

test("S-221: Discovery is the Library tab alone; Plan, Tools and every other screen draw no copy of it", () => {
  const files = ["app", "components", "features"].flatMap((dir) =>
    (readdirSync(join(ROOT, dir), { recursive: true }) as string[])
      .filter((f) => f.endsWith(".tsx"))
      .map((f) => `${dir}/${f}`),
  );
  assert.ok(files.length > 100, `${files.length} files`);
  const users = files.filter((f) =>
    /<Discovery\b|import Discovery\b|\{ default(?: as \w+)?[^}]*\} from "[^"]*features\/Discovery"/.test(fileText(f)),
  );
  assert.deepEqual(users, ["app/(tabs)/library/index.tsx"]);
  assert.doesNotMatch(discovery, /initialKind|title === "|\{lead\}/, "no prop or branch for an embedded copy");
});
