/**
 * H-03a, H-04, D-40: block page images. Every path exists, is bundled through features/blockImageFiles.ts, belongs to a
 * real block, and every ultrasound frame lists the structures to find; slider pairs are the expected brachial plexus
 * frames.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { blockImages, blockImageFiles } from "../content/blockImages";
import { blocks } from "../content/regional";
import { imageCredits } from "../content/imageCredits";

const root = path.join(__dirname, "..");
const requireMap = fs.readFileSync(
  path.join(root, "features/blockImageFiles.ts"),
  "utf8",
);

test("every block image exists, is bundled and is credited", () => {
  assert.ok(blockImageFiles.length >= 40);
  for (const f of blockImageFiles) {
    assert.ok(fs.existsSync(path.join(root, f.file)), f.file);
    assert.ok(
      requireMap.includes(`"${f.file}": require("../${f.file}")`),
      `${f.file} not in require map`,
    );
    const credit = imageCredits.find((c) => c.file === f.file);
    assert.equal(credit?.licence, "CC BY-NC 4.0", f.file);
    assert.match(credit!.sourceUrl, /^https:\/\/www\.thepocusatlas\.com\//);
  }
});

test("image sets belong to real blocks and scans name their structures", () => {
  const ids = new Set(blocks.map((b) => b.id));
  for (const set of blockImages) {
    assert.ok(ids.has(set.blockId), set.blockId);
    for (const s of set.scans) {
      assert.ok(s.structures.length >= 2, s.title);
      assert.ok(s.caption.length > 40, s.title);
    }
  }
});

test("the label slider has unlabeled frames for the brachial plexus, median and radial blocks", () => {
  const withPlain = blockImages
    .filter((s) => s.scans.some((x) => x.plain))
    .map((s) => s.blockId)
    .sort();
  assert.deepEqual(withPlain, [
    "block-infraclavicular",
    "block-interscalene",
    "block-median",
    "block-radial",
    "block-supraclavicular",
  ]);
  const isb = blockImages.find((s) => s.blockId === "block-interscalene")!;
  assert.ok(isb.scans[0].structures.includes("Middle scalene"));
});

test("every block image has a measured aspect ratio", () => {
  for (const f of blockImageFiles)
    assert.match(
      requireMap,
      new RegExp(`"${f.file}": \\d+(\\.\\d+)?,`),
      f.file,
    );
});
