/**
 * R-2026-12c (monthly competitor read, Dec 2026): Anesto 3.12 began recording "supraglottic airway" and i-gel as an
 * LMA. Gas's plan reader already did; this pins it. "SGA" stays unread on purpose: in obstetric and neonatal plans it
 * also means small for gestational age. Synthetic plans only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { parsePlanText } from "../content/acgme/parsePlan";

const airway = (t: string) =>
  parsePlanText(t, []).fields.airwayTechniques ?? [];

test("R-2026-12c: i-gel, igel, LMA and 'supraglottic airway' are read as a supraglottic airway", () => {
  for (const t of [
    "45 yo F lap chole GA with i-gel",
    "30F knee arthroscopy GA, igel",
    "60M cystoscopy GA supraglottic airway",
    "GA with LMA for hernia",
  ])
    assert.deepEqual(airway(t), ["Supraglottic airway"], t);
});

test("R-2026-12c: 'SGA' alone is not read as an airway (small for gestational age)", () => {
  assert.deepEqual(airway("45 yo GA SGA hernia"), []);
  assert.deepEqual(airway("Repeat cesarean, fetus SGA, spinal"), []);
});
