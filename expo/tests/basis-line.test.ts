// S-051 (owner, run 137): a checklist item's source line keeps its short part on screen; citations open with one tap.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { basisParts } from "../content/caseBasis";

test("S-051: the citation part of a basis line moves behind the info button, word for word", () => {
  const line =
    "Room setup for endoscopy cases · Synthetic Book, 1st ed., ch. 1";
  const { short, more } = basisParts(line);
  assert.equal(short, "Room setup for endoscopy cases");
  assert.equal(more, "Synthetic Book, 1st ed., ch. 1");
  // Nothing is lost: the two parts rebuild the line exactly (D-12).
  assert.equal(`${short} · ${more}`, line);
});

test("S-051: a line with no citation part stays as it is, with no button", () => {
  assert.deepEqual(basisParts("Your own item"), {
    short: "Your own item",
    more: "",
  });
  assert.deepEqual(basisParts("Dr Test's saved preferences"), {
    short: "Dr Test's saved preferences",
    more: "",
  });
});

test("S-051: the case to-do draws basis lines through BasisLine, not as a raw paragraph", () => {
  const src = fs.readFileSync(
    path.join(__dirname, "..", "features", "CaseSections.tsx"),
    "utf8",
  );
  assert.match(src, /<BasisLine basis=\{basis\} \/>/);
  assert.doesNotMatch(
    src,
    /<Txt muted size=\{13\}>\s*\{basis\}\s*<\/Txt>\s*\) : null\}\s*<TodoItem/,
  );
  assert.match(src, /accessibilityLabel=\{`\$\{short\}\. Sources`\}/);
});
