import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

// Y-03a (116th run): on an iPhone SE (375×667) the no-case OR tab opened with the glove switch, "Start a case", Log
// today and a badge, so the first crisis control started at 454 px and one card fit above the tab bar. The crisis
// chips now open the tab in both views, and the glove switch sits beside the tools. S-041 (D-74): the seven chips are
// now one Crisis chip that opens the crisis list (features/CrisisChip.tsx).
const src = fs.readFileSync(
  path.join(__dirname, "..", "app", "(tabs)", "or", "index.tsx"),
  "utf8",
);
const noCase = src.slice(src.indexOf('title="In the OR"'));

test("Y-03a: the Crisis chip comes first on the no-case OR tab; the glove switch follows the crisis list", () => {
  const chips = noCase.indexOf("<CrisisChip />");
  const start = noCase.indexOf("Start a case (plan");
  const list = noCase.indexOf("crisisEntries.map");
  const glove = noCase.indexOf("{glove}");
  assert.ok(chips > 0 && chips < start, "chips before Start a case");
  assert.ok(list > 0 && glove > list, "glove switch after the crisis list");
});

test("Y-03a, S-041: the Crisis chip's spoken name starts with its visible word (WCAG 2.5.3)", () => {
  const chip = fs.readFileSync(
    path.join(__dirname, "..", "features", "CrisisChip.tsx"),
    "utf8",
  );
  assert.match(chip, /title="Crisis"\s+label="Crisis scenarios"/);
});
