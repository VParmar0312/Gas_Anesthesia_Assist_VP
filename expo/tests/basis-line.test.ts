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
    // C1.4 (T-C1.4), table procedure: the removed paragraph was written `size=\{13\}`; it stays removed in that form and as a role.
    /<Txt muted (?:role="\w+"|size=\{13\})>\s*\{basis\}\s*<\/Txt>\s*\) : null\}\s*<TodoItem/,
  );
  assert.match(src, /accessibilityLabel=\{`\$\{short\}\. Sources`\}/);
});

test("S-249: a wrapped source line shrinks beside its ⓘ, so the button stays inside the card", () => {
  const src = fs.readFileSync(path.join(__dirname, "..", "features", "CaseSections.tsx"), "utf8");
  const line = src.slice(src.indexOf("function BasisLine("));
  const row = line.slice(line.indexOf("<Pressable"), line.indexOf("</Pressable>"));
  // The text's box may shrink and the icon may not: Yoga's flexShrink is 0 unless set, the web's is 1.
  assert.match(
    row,
    // C1.4 (T-C1.4), table procedure: the Txt here was written `size=\{13\}`; the same 13/19 text, now through the secondary role.
    // C2.1 (T-C2.1), table procedure: was `<Info ... style={{ flexShrink: 0 }}`; the kit's Icon, in a box that may not shrink.
    /<View style=\{\{ flexShrink: 1, minWidth: 0, maxWidth: "100%" \}\}>\s*<Txt muted role="secondary">\s*\{short\}\s*<\/Txt>\s*<\/View>\s*<View style=\{\{ flexShrink: 0 \}\}>\s*<Icon name="info"/,
  );
  // The whole line is the button, at least 44 pt tall.
  assert.match(row, /minHeight: 44,/);
});

test("S-249: at accessibility text sizes ⓘ moves under the source line and grows, so the text has the full width", () => {
  const src = fs.readFileSync(path.join(__dirname, "..", "features", "CaseSections.tsx"), "utf8");
  const line = src.slice(src.indexOf("function BasisLine("));
  const row = line.slice(line.indexOf("<Pressable"), line.indexOf("</Pressable>"));
  assert.match(src, /import \{ ACCESSIBILITY_SCALE \} from "\.\.\/components\/ui\/Row";/);
  assert.match(line, /const \{ fontScale \} = useWindowDimensions\(\);/);
  assert.match(line, /const stacked = fontScale >= ACCESSIBILITY_SCALE;/);
  // Below the accessibility sizes: the row, centred, with the 16 pt icon.
  assert.match(row, /flexDirection: stacked \? "column" : "row",\s*alignItems: stacked \? "flex-start" : "center",/);
  // C2.1 (T-C2.1), table procedure: was `<Info size={stacked ? scaledIconSize(16, fontScale) : 16}`; Icon scales its own 16.
  assert.match(row, /<Icon name="info" size=\{16\} color=\{t\.muted\} scale=\{stacked \? fontScale : 1\} \/>/);
});
