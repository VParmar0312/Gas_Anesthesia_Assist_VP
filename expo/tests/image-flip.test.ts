import { test } from "node:test";
import assert from "node:assert/strict";
import {
  flipLabel,
  flipTransform,
  MIRROR_NOTE,
  SIDE_OPTIONS,
} from "../utils/imageFlip";

test("H-29 mirrored images flip horizontally only and say so to VoiceOver", () => {
  assert.deepEqual([...SIDE_OPTIONS], ["As imaged", "Mirrored"]);
  assert.deepEqual(flipTransform("As imaged"), []);
  assert.deepEqual(flipTransform("Mirrored"), [{ scaleX: -1 }]);
  assert.equal(
    flipLabel("Interscalene probe.", "As imaged"),
    "Interscalene probe.",
  );
  assert.match(
    flipLabel("Interscalene probe.", "Mirrored"),
    /mirrored left to right/,
  );
  assert.match(MIRROR_NOTE, /labels read backwards/);
});
