import { test } from "node:test";
import assert from "node:assert/strict";
import { catalog, cheatSheets } from "../content/catalog";
import { drugReferences } from "../content/drugs";
import { localProducts } from "../utils/localAnesthetic";
import { anticoagulantTable } from "../content/anticoagulants";
import { crises } from "../content/crises";

test("M-03 every cheat sheet is a catalog entry with sources and resolvable links", () => {
  assert.equal(cheatSheets.length, 12);
  const ids = new Set(catalog.map((e) => e.id));
  for (const sheet of cheatSheets) {
    assert.ok(ids.has(sheet.id), sheet.id);
    assert.ok(sheet.rows.length > 0, sheet.id);
    assert.ok(sheet.sources.length > 0, sheet.id);
    for (const r of sheet.rows) {
      assert.ok(r.value.trim().length > 0, `${sheet.id}: ${r.label}`);
      if (r.link) assert.ok(ids.has(r.link), `${sheet.id}: ${r.link}`);
    }
  }
});

test("M-03 rows are taken from the cited data, not retyped", () => {
  const sheet = (id: string) => cheatSheets.find((c) => c.id === id)!;
  const drugIds = [
    "cheat-induction",
    "cheat-opioids",
    "cheat-nmb-reversal",
    "cheat-vasopressors",
    "cheat-inhaled",
    "cheat-antiemetics",
  ].flatMap((id) => sheet(id).rows.map((r) => r.link));
  // Every reconciled drug card with a category appears on exactly one drug sheet.
  const categorized = drugReferences.filter((d) => d.category.trim());
  assert.equal(drugIds.length, categorized.length);
  assert.equal(new Set(drugIds).size, drugIds.length);
  for (const d of categorized) {
    const row = drugIds.indexOf(`drug-${d.id}`);
    assert.ok(row >= 0, d.name);
  }
  const propofol = sheet("cheat-induction").rows.find((r) =>
    r.label.startsWith("Propofol"),
  )!;
  assert.ok(
    propofol.value.includes(
      drugReferences.find((d) => d.name === "Propofol")!.dose,
    ),
  );
  const local = sheet("cheat-local-max").rows;
  assert.equal(local.length, Object.keys(localProducts).length);
  assert.equal(
    local.find((r) => r.label === "Bupivacaine, plain")!.value,
    `${localProducts["Bupivacaine, plain"].mgPerKg} mg/kg; maximum single dose ${localProducts["Bupivacaine, plain"].capMg} mg`,
  );
  assert.equal(
    sheet("cheat-neuraxial-anticoag").rows.length,
    anticoagulantTable.length,
  );
  const mh = sheet("cheat-crisis").rows.find((r) => r.link === "mh")!;
  assert.equal(mh.label, "Malignant hyperthermia");
  assert.ok(
    mh.value.startsWith(
      `1. ${crises.find((c) => c.id === "mh")!.actions[0].title}`,
    ),
  );
});
