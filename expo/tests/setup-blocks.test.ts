import { test } from "node:test";
import assert from "node:assert/strict";
import { setupBlockCategory, blocksForSetup } from "../content/setupBlocks";
import { blockSelection } from "../content/blockSelection";
import { caseSetups } from "../content/caseSetups";
import { catalog } from "../content/catalog";

test("M-05 every mapped setup exists, is adult, and maps to a block-selection category", () => {
  for (const [id, category] of Object.entries(setupBlockCategory)) {
    const setup = caseSetups.find((s) => s.id === id);
    assert.ok(setup, id);
    assert.ok(!setup!.jaffeSection.startsWith("12."), `${id} is pediatric`);
    assert.ok(blockSelection[category], category);
  }
});

test("M-05 every block offered on a setup page resolves to a catalog entry", () => {
  for (const id of Object.keys(setupBlockCategory)) {
    const blocks = blocksForSetup(id)!;
    assert.ok(blocks.options.length > 0, id);
    for (const o of blocks.options)
      assert.ok(
        catalog.some((e) => e.id === o.blockId),
        o.blockId,
      );
  }
  assert.equal(blocksForSetup("setup-cpb"), null);
  assert.equal(
    blocksForSetup("setup-total-knee-arthroplasty")?.category,
    "Knee arthroplasty",
  );
});
