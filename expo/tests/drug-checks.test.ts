/** Phase V (V-drug induction and sedation agents): checks against M&M 7e ch 9 and Barash 9e ch 19. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { allDrugs } from "../content/appstore/drugs.v1";
import {
  checkedDrug,
  checkedDrugs,
  drugCheckFor,
  drugChecks,
} from "../content/drugChecks";
import { sources } from "../content/sources";
import { catalog } from "../content/catalog";

test("every check names a v1 monograph, cites registered textbook sources and says what it did not verify", () => {
  assert.deepEqual(
    drugChecks.map((c) => c.name),
    [
      "Propofol",
      "Etomidate",
      "Ketamine",
      "Midazolam",
      "Dexmedetomidine",
      "Lorazepam",
    ],
  );
  for (const c of drugChecks) {
    assert.ok(
      allDrugs.some((d) => d.name === c.name),
      c.name,
    );
    for (const s of c.sources) assert.ok(sources[s], `${c.name}: ${s}`);
    assert.ok(c.textbook.length >= 2, c.name);
    for (const t of c.textbook)
      assert.match(
        t.body,
        /\b(M&M|Barash)\b/,
        `${c.name}: ${t.title} names its book`,
      );
  }
});

test("only the two contradicted v1 values change; the v1 file stays verbatim as history", () => {
  const changed = drugChecks
    .filter((c) => Object.keys(c.corrections).length)
    .map((c) => c.name);
  assert.deepEqual(changed, ["Propofol", "Etomidate"]);
  const v1Propofol = allDrugs.find((d) => d.name === "Propofol")!;
  assert.match(
    v1Propofol.dose,
    /25–75 mcg\/kg\/min \(TIVA\)/,
    "v1 text kept verbatim",
  );
  const propofol = checkedDrug(v1Propofol);
  assert.match(
    propofol.dose,
    /100–200 mcg\/kg\/min \(maintenance of general anesthesia, TIVA\)/,
  );
  assert.match(propofol.dose, /25–75 mcg\/kg\/min \(sedation\)/);
  assert.equal(propofol.pediatricDose, v1Propofol.pediatricDose);
  const etomidate = checkedDrugs.find((d) => d.name === "Etomidate")!;
  assert.doesNotMatch(etomidate.interactions!, /does not inhibit CYP/);
  assert.match(etomidate.interactions!, /CYP11B1/);
  // Unchecked drugs pass through unchanged.
  const morphine = allDrugs.find((d) => d.name === "Morphine")!;
  assert.equal(checkedDrug(morphine), morphine);
});

test("library entries carry the corrected text, the textbook sections and the citations", () => {
  const entries = catalog.filter((e) => e.kind === "drug");
  const withCheck = entries.filter((e) =>
    e.learn.some((l) => l.title.startsWith("Textbook:")),
  );
  assert.ok(withCheck.length >= 1);
  for (const e of withCheck)
    assert.ok(
      e.sources.includes("mm7-ch9") && e.sources.includes("barash9-ch19"),
      e.id,
    );
  const all = JSON.stringify(catalog);
  assert.doesNotMatch(all, /25–75 mcg\/kg\/min \(TIVA\)/);
  assert.doesNotMatch(all, /does not inhibit CYP enzymes/);
  assert.ok(drugCheckFor("Lorazepam"));
});
