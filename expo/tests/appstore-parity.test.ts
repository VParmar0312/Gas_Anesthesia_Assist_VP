/**
 * D-12: everything in the App Store v1.0.0 build stays available in 2.0.
 * Counts and spot values are read from the v1 source kept verbatim in content/appstore/.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { catalog } from "../content/catalog";
import { drugReferences } from "../content/drugs";
import { allDrugs, anticoagulants, localAnesthetics } from "../content/appstore/drugs.v1";
import { crisisProtocols } from "../content/appstore/crisisProtocols.v1";
import { agentKey, appstoreRoutes } from "../content/appstore/library";

test("every App Store drug is reachable: its own library entry or the reconciled card for the same agent", () => {
  assert.equal(allDrugs.length, 67);
  const reconciled = new Set(drugReferences.map((d) => agentKey(d.name)));
  const ids = new Set(catalog.map((e) => e.id));
  const missing = allDrugs.filter((d) => {
    const own = [...ids].some((id) => id.startsWith("rx-") && catalog.find((e) => e.id === id)?.title === d.name);
    return !own && !reconciled.has(agentKey(d.name));
  });
  assert.deepEqual(missing.map((d) => d.name), []);
});

test("App Store dose text is carried unchanged into the library", () => {
  const morphine = catalog.find((e) => e.title === "Morphine");
  const src = allDrugs.find((d) => d.name === "Morphine");
  assert.ok(morphine && src);
  assert.equal(morphine.quick.find((s) => s.title === "Dose")?.body, src.dose);
  assert.equal(morphine.quick.find((s) => s.title === "Pediatric dose")?.body, src.pediatricDose);
});

test("local anesthetic and anticoagulant tables are complete", () => {
  const la = catalog.find((e) => e.id === "local-products");
  assert.equal(la?.quick.length, localAnesthetics.length);
  assert.equal(localAnesthetics.length, 7);
  const ac = catalog.find((e) => e.id === "gas-anticoag-table");
  // D-12: every v1 agent is in the library entry; D-31 adds 7 more from the ASRA 5th edition
  for (const v1Row of anticoagulants) assert.ok(ac?.quick.some((q) => q.title === v1Row.name), v1Row.name);
  assert.equal(ac?.quick.length, anticoagulants.length + 7);
  assert.equal(anticoagulants.length, 15);
});

test("all App Store crisis protocols and screens are present", () => {
  assert.equal(crisisProtocols.length, 13);
  for (const p of crisisProtocols) assert.ok(p.steps.length > 0, p.id);
  for (const route of Object.values(appstoreRoutes)) {
    const file = route === "/appstore/crisis" ? "app/appstore/crisis/index.tsx" : `app${route}.tsx`;
    assert.ok(existsSync(join(__dirname, "..", file)), `${route}: screen file ${file}`);
  }
});

test("B-35: every agent in the 2.0 anticoagulation checklist shows its v1.0.0 table row(s)", async () => {
  const { antithrombotics } = await import("../content/anticoagulation");
  const { v1AnticoagRowsFor } = await import("../content/appstore/library");
  const missing = antithrombotics.filter((d) => v1AnticoagRowsFor(d.name).length === 0).map((d) => d.name);
  assert.deepEqual(missing, []);
  assert.equal(v1AnticoagRowsFor("Enoxaparin").length, 3); // daily and twice-daily prophylactic, therapeutic (D-31)
  assert.equal(v1AnticoagRowsFor("Heparin").length, 2);
  // every v1 row is reachable from some 2.0 agent, so nothing in the v1 table is hidden (D-12)
  const shown = new Set(antithrombotics.flatMap((d) => v1AnticoagRowsFor(d.name).map((r) => r.name)));
  for (const v1Row of anticoagulants) assert.ok(shown.has(v1Row.name), v1Row.name);
  const { anticoagulantTable } = await import("../content/anticoagulants");
  for (const row of anticoagulantTable) assert.ok(shown.has(row.name), `not reachable from the checklist: ${row.name}`);
});
