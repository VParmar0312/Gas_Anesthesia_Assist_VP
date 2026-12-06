/** H-28a: limb-block coverage and comparison (M&M 7e ch 46; Barash 9e ch 36). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { blockCoverage, compareBlocks, GAPS } from "../content/blockCoverage";
import { blocks } from "../content/regional";
import { sources } from "../content/sources";
import { calculateTool, toolDefinitions } from "../content/tools";

test("every coverage entry is an atlas block with sources, and every gap and partner exists", () => {
  for (const c of blockCoverage) {
    assert.ok(
      blocks.some((b) => b.id === c.blockId),
      c.blockId,
    );
    assert.ok(
      c.sources.length && c.sources.every((s) => sources[s]),
      c.blockId,
    );
    assert.ok(c.covers.length, c.blockId);
    for (const g of c.spares) assert.ok(GAPS[g], `${c.blockId}: ${g}`);
  }
  for (const g of Object.values(GAPS))
    for (const id of g.coveredBy)
      assert.ok(
        blocks.some((b) => b.id === id),
        `${g.id}: ${id}`,
      );
});

test("popliteal sciatic plus adductor canal: the saphenous gap closes (M&M: complete below the knee)", () => {
  const r = compareBlocks(["block-popliteal-sciatic", "block-adductor-canal"]);
  assert.deepEqual(
    r.closed.map((c) => [c.gap.id, c.sparedBy, c.coveredBy]),
    [["saphenous", "Popliteal sciatic", "Adductor canal"]],
  );
  assert.deepEqual(r.open, []);
  assert.ok(r.together.includes("medial leg and ankle"));
});

test("interscalene alone leaves the ulnar nerve open; axillary closes it but leaves its own gaps", () => {
  const alone = compareBlocks(["block-interscalene"]);
  assert.ok(alone.open.some((o) => o.gap.id === "ulnar"));
  const both = compareBlocks(["block-interscalene", "block-axillary"]);
  assert.ok(
    both.closed.some((c) => c.gap.id === "ulnar" && c.coveredBy === "Axillary"),
  );
  assert.ok(
    both.open.some(
      (o) => o.gap.id === "intercostobrachial" && o.sparedBy.length === 2,
    ),
  );
  assert.deepEqual(both.together.slice(0, 5), [
    "shoulder",
    "upper arm",
    "elbow",
    "forearm",
    "hand",
  ]);
});

test("axillary's musculocutaneous and axillary-nerve gaps close only with infraclavicular", () => {
  const r = compareBlocks(["block-axillary", "block-infraclavicular"]);
  const closed = r.closed.map((c) => c.gap.id).sort();
  assert.deepEqual(closed, ["axillaryNerve", "musculocutaneous"]);
});

test("a gap with no sourced partner is never shown as closed", () => {
  const r = compareBlocks(["block-supraclavicular", "block-interscalene"]);
  assert.ok(r.open.some((o) => o.gap.id === "suprascapular"));
});

test("H-28c: untouched optional choices take their initial value, so one block is enough", () => {
  const tool = toolDefinitions.find((t) => t.id === "block-compare")!;
  const rows = calculateTool(tool, { a: "Interscalene" }, false);
  assert.match(rows[0].value, /shoulder, upper arm/);
  assert.ok(rows.some((r) => /Ulnar nerve/.test(r.label)));
  // A required choice with no initial value still has to be picked.
  assert.throws(() => calculateTool(tool, {}, false), /Select first block/);
});

test("H-28b: trunk blocks, and Pecs II closes the intercostobrachial gap every brachial plexus block leaves", () => {
  const r = compareBlocks(["block-axillary", "block-pecs-serratus"]);
  assert.ok(
    r.closed.some(
      (c) =>
        c.gap.id === "intercostobrachial" &&
        c.coveredBy === "Pecs II / serratus",
    ),
  );
  const tap = compareBlocks(["block-tap"]);
  assert.deepEqual(tap.together, ["lower abdominal wall", "groin"]);
  assert.ok(tap.open.some((o) => o.gap.id === "visceral"));
  const pvb = compareBlocks(["block-paravertebral"]);
  assert.ok(pvb.together.includes("breast") && pvb.together.includes("groin"));
  assert.equal(blockCoverage.length, 16);
});
