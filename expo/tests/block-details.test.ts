/**
 * H-38: structured block fields (content/blockDetails.ts) are attached to real blocks, cite a registered source, and
 * appear on the block page with the shared local anesthetic panel.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { blockDetails, LOCAL_ANESTHETIC_GUIDE } from "../content/blockDetails";
import { blockEntries, blocks } from "../content/regional";
import { sources } from "../content/sources";

test("every block detail belongs to a block and cites registered sources", () => {
  const ids = new Set(blocks.map((b) => b.id));
  for (const [id, d] of Object.entries(blockDetails)) {
    assert.ok(ids.has(id), id);
    assert.ok(d.findOnScreen.length >= 2, id);
    assert.ok(d.probe.length > 40 && d.localAnesthetic.length > 30, id);
    for (const s of d.sources) assert.ok(sources[s], `${id}: ${s}`);
  }
  assert.ok(Object.keys(blockDetails).length >= 11);
});

test("block pages show the structured fields and the shared local anesthetic panel", () => {
  const isb = blockEntries.find((e) => e.id === "block-interscalene")!;
  const titles = isb.quick.map((s) => s.title);
  for (const t of [
    "Position",
    "Probe and view",
    "What to identify on ultrasound",
    "Needle",
    "Local anesthetic for this block",
    "Choosing the local anesthetic",
  ])
    assert.ok(titles.includes(t), t);
  assert.ok(isb.learn.some((s) => s.title === "Technique (Morgan & Mikhail)"));
  assert.ok(isb.sources.includes("barash9-ch36"));
  for (const e of blockEntries)
    assert.ok(
      e.quick.some((s) => s.body === LOCAL_ANESTHETIC_GUIDE),
      `${e.id} lacks the local anesthetic panel`,
    );
});

test("key sourced numbers stay as Barash gives them", () => {
  assert.match(LOCAL_ANESTHETIC_GUIDE, /bupivacaine 0\.125–0\.5%/);
  assert.match(LOCAL_ANESTHETIC_GUIDE, /24–36 h on the sciatic nerve/);
  assert.match(
    blockDetails["block-erector-spinae"].localAnesthetic,
    /Ropivacaine 0\.2–0\.5%, 15–20 mL/,
  );
  assert.match(
    blockDetails["block-infraclavicular"].localAnesthetic,
    /20–25 mL behind the artery/,
  );
});
