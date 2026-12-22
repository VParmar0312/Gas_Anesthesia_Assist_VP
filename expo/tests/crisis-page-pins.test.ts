/**
 * U4.5 (S-089): pins written before any layout change to the crisis protocol page, so moving its parts cannot drop a
 * safety line. The protocol content (content/crises.ts) is hashed as content-hash.test.ts hashes content (sha256 of
 * JSON.stringify, first 16 hex characters); a deliberate content change updates the hash in the same commit, with a
 * Corrections row. Every string below is pinned as it stood in app/(tabs)/or/crisis/[protocolId].tsx on 21 Dec 2026.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { crises } from "../content/crises";

const page = readFileSync(join(__dirname, "..", "app", "(tabs)", "or", "crisis", "[protocolId].tsx"), "utf8");
// JSX may wrap a long line anywhere a space is; the pins read the page with its runs of white space made one space.
const flat = page.replace(/\s+/g, " ");

test("S-089: the crisis protocol content is unchanged (hash of content/crises.ts)", () => {
  const hash = createHash("sha256").update(JSON.stringify(crises)).digest("hex").slice(0, 16);
  // S-363 (21 Dec 2026): two LAST limits as the ASRA 2020 checklist prints them (was d0c716e09a89e3e5).
  assert.equal(hash, "a5a4fdc9926f0942");
});

test("S-089: the protocol page keeps its crisis badge, scope notice, step tick and timer caveat", () => {
  assert.ok(flat.includes('<Badge label="CRISIS REFERENCE · CALL FOR HELP"'), "crisis badge (U+00B7 dot)");
  assert.ok(flat.includes("<Notice caution>{guide.scope}</Notice>"), "scope notice");
  assert.ok(flat.includes('label="Action acknowledged (clinical reassessment still required)"'), "step tick label");
  assert.ok(flat.includes("Elapsed wall-clock time, not a dosing alarm."), "timer caveat");
});

test("S-089: the dantrolene helper keeps its three gates and its vial caveat", () => {
  assert.ok(flat.includes('label="Confirmed patient weight"'), "confirmed weight field");
  assert.ok(flat.includes('label="I confirmed measured weight and the available formulation."'), "confirm tick");
  assert.ok(flat.includes('title="Calculate 2.5 mg/kg initial bolus"'), "explicit Calculate button");
  assert.match(flat, /if \(!confirmed \|\| !form\) throw Error\("Confirm weight and formulation first\."\);/);
  assert.ok(flat.includes("A vial count is not the dose to administer."), "vial caveat");
});
