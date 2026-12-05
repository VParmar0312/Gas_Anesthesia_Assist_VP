/**
 * H-33: block selection by surgery (content/blockSelection.ts; /tool/block-by-surgery).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { blockSelection } from "../content/blockSelection";
import { blocks } from "../content/regional";
import { calculateTool, toolDefinitions } from "../content/tools";

test("every option names a block that exists, with a reason and its source", () => {
  const ids = new Set(blocks.map((b) => b.id));
  for (const [surgery, options] of Object.entries(blockSelection)) {
    assert.ok(options.length > 0, surgery);
    for (const o of options) {
      assert.ok(ids.has(o.blockId), `${surgery}: ${o.blockId}`);
      assert.match(
        o.why,
        /\((M&M 7e ch 46|Barash 9e ch 36|Di Pietro 2025|D'Souza 2021)\)$/,
        `${surgery}: ${o.blockId}`,
      );
    }
  }
});

test("the pairings agree with each block's own indications", () => {
  const ind = (id: string) => blocks.find((b) => b.id === id)!.indications;
  assert.match(ind("block-interscalene"), /[Ss]houlder/);
  assert.match(ind("block-popliteal-sciatic"), /[Ff]oot and ankle/);
  assert.match(ind("block-paravertebral"), /mastectomy/);
  assert.match(ind("block-rectus-sheath"), /laparotomy/);
  assert.match(ind("block-cervical-plexus"), /carotid endarterectomy/);
});

test("tool: knee arthroplasty lists adductor canal first and needs an operation", () => {
  const tool = toolDefinitions.find((t) => t.id === "block-by-surgery")!;
  const r = calculateTool(tool, { surgery: "Knee arthroplasty" }, false);
  assert.equal(r[0].label, "Adductor canal block");
  assert.throws(() => calculateTool(tool, { surgery: "" }, false));
});
