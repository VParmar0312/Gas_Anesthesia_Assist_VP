/**
 * Phase H: block pages (content/regional.ts). Every block has every section, a known source and resolvable links,
 * and shows up in Library search under its common names.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { blocks } from "../content/regional";
import { catalog } from "../content/catalog";
import { sources } from "../content/sources";

test("every block has all sections, a registered source and links that resolve", () => {
  const ids = new Set(catalog.map((e) => e.id));
  for (const b of blocks) {
    for (const k of [
      "indications",
      "ultrasound",
      "volume",
      "anatomy",
      "cautions",
    ] as const)
      assert.ok(b[k].length > 80, `${b.id}.${k}`);
    for (const s of b.sources) assert.ok(sources[s], `${b.id}: source ${s}`);
    for (const r of b.related) assert.ok(ids.has(r), `${b.id}: related ${r}`);
    assert.ok(ids.has(b.id));
  }
});

test("interscalene and supraclavicular carry the source's key cautions and volumes", () => {
  const isb = blocks.find((b) => b.id === "block-interscalene")!;
  assert.match(
    isb.cautions,
    /bilateral interscalene blocks are contraindicated/,
  );
  assert.match(isb.volume, /10 mL.*20–30 mL/);
  const scb = blocks.find((b) => b.id === "block-supraclavicular")!;
  assert.match(scb.ultrasound, /corner pocket/);
  assert.match(scb.cautions, /Nearly half/);
});

test("common names find the blocks", () => {
  for (const [alias, id] of [
    ["ISB", "block-interscalene"],
    ["spinal of the arm", "block-supraclavicular"],
  ])
    assert.ok(catalog.find((e) => e.id === id)!.aliases.includes(alias), alias);
});

test("infraclavicular and axillary carry the source's targets and volumes", () => {
  const icb = blocks.find((b) => b.id === "block-infraclavicular")!;
  assert.match(icb.volume, /single 30 mL/);
  assert.match(icb.ultrasound, /posterior cord/);
  const axb = blocks.find((b) => b.id === "block-axillary")!;
  assert.match(axb.volume, /5–10 mL around each nerve/);
  assert.match(axb.indications, /musculocutaneous/);
});
