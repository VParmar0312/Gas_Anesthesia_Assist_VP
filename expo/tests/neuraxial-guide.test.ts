/**
 * J-NEURAXIAL: the neuraxial and antithrombotic timing guide is a Library topic page, found by search, whose agent
 * table is generated from content/anticoagulants.ts (so it cannot drift from the reconciled table), with a source on
 * every section and links to the anticoagulation checklist and the v1 table.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { catalog } from "../content/catalog";
import { anticoagulantTable } from "../content/anticoagulants";
import {
  agentSection,
  labLines,
  neuraxialGuideEntry,
  renalLines,
  SOURCE_LINE,
} from "../content/neuraxialGuide";
import { searchEntries } from "../services/search";
import { appstoreRoutes } from "../content/appstore/library";

const ID = "neuraxial-antithrombotic-guide";
const page = () => catalog.find((e) => e.id === ID)!;

test("J-NEURAXIAL: the guide is a Library topic page with Quick and In-depth sections", () => {
  const e = page();
  assert.ok(e, "in the catalog");
  assert.equal(e, neuraxialGuideEntry);
  assert.equal(e.kind, "topic");
  assert.ok(e.quick.length >= 4);
  assert.deepEqual(
    e.quick.map((s) => s.title),
    [
      "Three timings, three questions",
      "Deep plexus and peripheral blocks",
      "Labs before a block",
      "Kidney function",
    ],
  );
  assert.deepEqual(e.sources, ["asra"]);
});

test("J-NEURAXIAL: search finds the guide", () => {
  for (const q of [
    "neuraxial timing",
    "catheter removal",
    "deep plexus block",
    "spinal hematoma",
  ])
    assert.ok(
      searchEntries(catalog, q)
        .slice(0, 10)
        .some((e) => e.id === ID),
      q,
    );
});

test("J-NEURAXIAL: the agent table is the anticoagulation table, row for row, every field verbatim", () => {
  const agents = page().learn.slice(-anticoagulantTable.length);
  assert.equal(agents.length, anticoagulantTable.length);
  anticoagulantTable.forEach((row, i) => {
    assert.equal(agents[i].title, row.name);
    assert.deepEqual(agents[i], agentSection(row));
    for (const f of ["holdTime", "restartTime", "labCheck", "notes"] as const)
      assert.ok(agents[i].body.includes(row[f]), `${row.name} ${f}`);
  });
});

test("J-NEURAXIAL: lab and kidney lines come from the table", () => {
  const withLab = anticoagulantTable.filter(
    (r) => !/^(none|n\/a)$/i.test(r.labCheck),
  );
  assert.deepEqual(
    labLines(),
    withLab.map((r) => `• ${r.name}: ${r.labCheck}`),
  );
  const renal = renalLines();
  for (const name of [
    "Rivaroxaban",
    "Dabigatran",
    "Fondaparinux",
    "Enoxaparin — Therapeutic",
  ])
    assert.ok(
      renal.some((l) => l.startsWith(`• ${name}`)),
      name,
    );
  // Only rows that name CrCl, and the CrCl wording is the table's own.
  for (const l of renal) assert.match(l, /CrCl/);
  assert.ok(renal.some((l) => l.includes("120 hours if CrCl 30–49 mL/min")));
});

test("J-NEURAXIAL: every section ends with its source", () => {
  for (const s of [...page().quick, ...page().learn]) {
    const last = s.body.split("\n").at(-1)!;
    assert.match(last, SOURCE_LINE, s.title);
    if (
      !anticoagulantTable.some((r) => r.name === s.title) &&
      s.title !== "Lab check by agent"
    )
      assert.match(last, /\bpp? \d{4}/, `${s.title}: page cited`);
  }
});

test("J-NEURAXIAL: links to the anticoagulation checklist and the v1 table", () => {
  const ids = catalog.map((e) => e.id);
  for (const id of ["anticoag", "gas-anticoag-table", "gas-drugs"]) {
    assert.ok(page().related.includes(id), id);
    assert.ok(ids.includes(id), id);
  }
  // The v1 references screen (its Anticoag tab) is where gas-drugs opens.
  assert.equal(appstoreRoutes["gas-drugs"], "/appstore/references");
});
