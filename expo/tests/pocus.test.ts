/** H-32a: perioperative POCUS page and the gastric antrum area tool (Miller's Basics 8e ch 21). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { catalog } from "../content/catalog";
import { calculateTool, toolDefinitions } from "../content/tools";

test("the POCUS page carries the chapter's thresholds and its source", () => {
  const p = catalog.find((e) => e.id === "pocus")!;
  const text = JSON.stringify(p);
  assert.ok(p.sources.includes("millers-basics8-ch21"));
  assert.match(text, /21 mm/);
  assert.match(text, /more than three B-lines/i);
  assert.match(text, /20 mL/);
  assert.match(text, /1\.5 mL\/kg/);
  assert.match(text, /AP × CC × π \/ 4/);
});

test("antral area is the ellipse area, and the tool states it gives no volume", () => {
  const t = toolDefinitions.find((x) => x.id === "gastric-antrum")!;
  const r = calculateTool(t, { ap: "2", cc: "3" }, false);
  assert.match(r[0].value, /^4\.71239 cm²$/); // 2 × 3 × π / 4
  assert.match(t.scope, /reports the area only/);
  assert.throws(() => calculateTool(t, { ap: "0", cc: "3" }, false));
});

test("H-32b: vascular access and cricothyroid membrane sections carry Barash's points and sources", () => {
  const p = catalog.find((e) => e.id === "pocus")!;
  const text = JSON.stringify(p);
  assert.match(text, /standard of care for internal jugular/);
  assert.match(text, /manometry/);
  assert.match(text, /inferior third/);
  for (const id of ["barash9-ch27", "barash9-ch28", "mm7-ch19"])
    assert.ok(p.sources.includes(id), id);
});
