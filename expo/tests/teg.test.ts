/** G-39a: TEG-guided therapy in liver transplantation (Jaffe 6e Table 7.12-3). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { tegLiverTransplant } from "../utils/teg";
import { toolDefinitions } from "../content/tools";

const normal = { rMin: 7, maMm: 60, alphaDeg: 55, lysisMin: 400 };
const says = (t: Partial<typeof normal>) =>
  tegLiverTransplant({ ...normal, ...t }).map((f) => f.tableSays);

test("normal values cross no threshold", () => {
  assert.deepEqual(says({}), []);
});

test("each Table 7.12-3 threshold, at and past its boundary", () => {
  assert.deepEqual(says({ rMin: 15 }), []);
  assert.deepEqual(says({ rMin: 15.5 }), ["FFP 2 units"]);
  assert.deepEqual(says({ maMm: 40 }), []);
  assert.deepEqual(says({ maMm: 39 }), ["Platelets 10 units"]);
  assert.deepEqual(says({ alphaDeg: 39 }), ["Cryoprecipitate 6–12 units"]);
  assert.deepEqual(says({ lysisMin: 59 }), ["ε-Aminocaproic acid 1 g"]);
  assert.deepEqual(says({ lysisMin: 60 }), []);
});

test("cryoprecipitate only with a normal MA (a small MA points to platelets)", () => {
  assert.deepEqual(says({ alphaDeg: 30, maMm: 35 }), ["Platelets 10 units"]);
  assert.deepEqual(says({ alphaDeg: 30, maMm: 45 }), []);
});

test("several findings together, and bad input is refused", () => {
  assert.deepEqual(says({ rMin: 20, maMm: 30, lysisMin: 30 }), [
    "FFP 2 units",
    "Platelets 10 units",
    "ε-Aminocaproic acid 1 g",
  ]);
  assert.throws(() => tegLiverTransplant({ ...normal, rMin: Number.NaN }));
});

test("the tool states its scope, formula and source", () => {
  const t = toolDefinitions.find((x) => x.id === "teg-liver")!;
  assert.match(t.scope, /liver transplantation only/);
  assert.match(t.scope, /do not apply these numbers to other tests/);
  assert.match(t.formula, /R > 15 min → FFP 2 U/);
  assert.deepEqual(t.sources, ["jaffe6-7.12"]);
  const out = t.calculate({ r: "20", ma: "60", alpha: "55", f: "400" });
  assert.match(out[0].value, /FFP 2 units/);
});
