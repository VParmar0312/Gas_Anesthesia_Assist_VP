import { test } from "node:test";
import assert from "node:assert/strict";
import { tileTitleSize } from "../utils/textFit";

test("tile titles step down only for long single words (B-22)", () => {
  assert.equal(tileTitleSize("Labs & ABG"), 17);
  assert.equal(tileTitleSize("Clinical calculators"), 17);
  assert.equal(tileTitleSize("Pharmacology"), 16);
  assert.equal(tileTitleSize("Anticoagulation"), 15);
  assert.equal(tileTitleSize(""), 17);
});
