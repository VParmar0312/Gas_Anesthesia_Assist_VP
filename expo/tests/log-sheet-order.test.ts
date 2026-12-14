// S-007 (04 §5.6): the confirm sheet asks ASA, age and anesthesia type first and keeps the count line by Save.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const src = readFileSync(
  join(__dirname, "..", "features", "QuickLog.tsx"),
  "utf8",
);
const at = (needle: string) => {
  const i = src.indexOf(needle);
  assert.ok(i >= 0, `missing ${needle}`);
  return i;
};

test("S-007: ASA, then age, then anesthesia type, then Change details", () => {
  assert.ok(at('label="ASA"') < at('label="Patient age"'));
  assert.ok(at('label="Patient age"') < at("<Txt bold>Anesthesia</Txt>"));
  assert.ok(at("<Txt bold>Anesthesia</Txt>") < at('title="Change details"'));
});

test("S-007: first use keeps the owed site and attending above the chips", () => {
  assert.ok(at("{teamOnCard && (") < at('label="ASA"'));
});

test("S-007: the count line sits by Save, and the required-fields line shows only while one is missing", () => {
  assert.ok(at("Counts toward: {countsLine(draft)}") < at('title="Save case"'));
  assert.match(src, /\{\(!acgme \|\| !canSave\(draft\)\) && \(/);
});
