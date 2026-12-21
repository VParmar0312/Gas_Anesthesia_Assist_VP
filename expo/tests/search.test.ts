import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { catalog } from "../content/catalog";
import { searchAliases } from "../content/searchAliases";
import { near, searchEntries } from "../services/search";

const top = (q: string, n = 1) => searchEntries(catalog, q).slice(0, n).map((e) => e.id);

test("S-087: TXA, Precedex and porpofol each open the right page first", () => {
  assert.equal(top("TXA")[0], "rx-tranexamic-acid-txa");
  assert.equal(top("Precedex")[0], "rx-dexmedetomidine");
  assert.equal(top("porpofol")[0], "drug-1");
});

test("S-087: one edit apart includes two adjacent letters swapped (Damerau), and no more", () => {
  assert.ok(near("porpofol", "propofol"), "swap");
  assert.ok(near("propfol", "propofol"), "deletion");
  assert.ok(near("proppofol", "propofol"), "insertion");
  assert.ok(near("propofel", "propofol"), "substitution");
  assert.ok(!near("poprofol", "propofol"), "a swap of letters two apart is two edits");
  assert.ok(!near("orpopfol", "propofol"), "two swaps");
  assert.ok(!near("propo", "propofol"), "length differs by more than one");
});

test("S-087: an abbreviation with two drug meanings returns both", () => {
  assert.deepEqual(new Set(top("dex", 2)), new Set(["drug-25", "rx-dexmedetomidine"]));
  const neo = top("neo", 3);
  assert.ok(neo.includes("drug-12") && neo.includes("drug-16"), neo.join(", "));
});

test("S-087: equal scores rank crisis, then drug, then tool, then the rest", () => {
  // Before S-087, "vasopressin" put the vasopressor cheat sheet (a topic) above the drug page at the same score.
  assert.equal(top("vasopressin")[0], "drug-14");
  // The MH crisis and the dantrolene drug page both name dantrolene exactly: the crisis comes first.
  assert.deepEqual(top("dantrolene", 2), ["mh", "rx-dantrolene"]);
});

test("S-087: an empty query (the Library browse list) keeps title order, with no kind ranking", () => {
  const all = searchEntries(catalog, "");
  assert.equal(all.length, catalog.length);
  const titles = all.map((e) => e.title);
  assert.deepEqual(titles, [...titles].sort((a, b) => a.localeCompare(b)));
  const inKind = searchEntries(catalog, "", "drug").map((e) => e.title);
  assert.deepEqual(inKind, [...inKind].sort((a, b) => a.localeCompare(b)));
});

test("S-087: every alias row has a source of the right shape, and its ids exist", () => {
  const ids = new Set(catalog.map((e) => e.id));
  const shape =
    /^(expo\/)?[\w/.[\]-]+\.tsx?:\d+$|^DailyMed setid [0-9a-f-]{36} rev \d{4}-\d{2}-\d{2}$/;
  assert.ok(searchAliases.length > 0);
  for (const row of searchAliases) {
    assert.ok(row.alias.trim(), "alias is not empty");
    assert.match(row.source, shape, row.alias);
    assert.ok(row.ids.length > 0, row.alias);
    for (const id of row.ids) assert.ok(ids.has(id), `${row.alias}: ${id} is not in the catalog`);
    const gas = row.source.match(/^(?:expo\/)?(.+\.tsx?):(\d+)$/);
    if (gas) {
      // A Gas source must still name the alias on that line.
      const line = readFileSync(join(__dirname, "..", gas[1]), "utf8").split("\n")[Number(gas[2]) - 1] ?? "";
      assert.ok(line.toLowerCase().includes(row.alias.toLowerCase()), `${row.source} does not name ${row.alias}`);
    }
  }
});

/** The held-out set's numbers from its single scoring run (2026-12-21): hit@1 19/20, hit@3 19/20. */
const HELDOUT_AT1 = 19;
const HELDOUT_AT3 = 19;

type Golden = { queries: { q: string; any: string[] }[] };
const hits = (file: string) => {
  const { queries } = JSON.parse(
    readFileSync(join(__dirname, "fixtures", file), "utf8"),
  ) as Golden;
  let at1 = 0;
  let at3 = 0;
  for (const { q, any } of queries) {
    const ids = top(q, 3);
    if (any.includes(ids[0])) at1++;
    if (ids.some((id) => any.includes(id))) at3++;
  }
  return { n: queries.length, at1, at3 };
};

test("S-087: golden set floors (40 queries; before the change hit@1 25, hit@3 26)", () => {
  const { n, at1, at3 } = hits("search-golden.json");
  assert.equal(n, 40);
  assert.ok(at1 >= 38, `hit@1 ${at1}/40 is below the floor of 38`);
  assert.ok(at3 >= 38, `hit@3 ${at3}/40 is below the floor of 38`);
});

test("S-087: held-out set, scored once after the change and pinned at that run (20 queries)", () => {
  // Scored once, on 2026-12-21, after the engine change; not read while tuning. Before the change: hit@1 11, hit@3 12;
  // the single run gave hit@1 19, hit@3 19.
  const { n, at1, at3 } = hits("search-heldout.json");
  assert.equal(n, 20);
  assert.ok(at1 >= HELDOUT_AT1, `hit@1 ${at1}/20 is below the floor of ${HELDOUT_AT1}`);
  assert.ok(at3 >= HELDOUT_AT3, `hit@3 ${at3}/20 is below the floor of ${HELDOUT_AT3}`);
});
