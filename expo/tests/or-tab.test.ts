import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

// Y-03a (116th run): on an iPhone SE (375×667) the no-case OR tab opened with the glove switch, "Start a case", Log
// today and a badge, so the first crisis control started at 454 px and one card fit above the tab bar. The crisis
// chips now open the tab in both views, and the glove switch sits beside the tools.
const src = fs.readFileSync(
  path.join(__dirname, "..", "app", "(tabs)", "or", "index.tsx"),
  "utf8",
);
const noCase = src.slice(src.indexOf('title="In the OR"'));

test("Y-03a: crisis chips come first on the no-case OR tab; the glove switch follows the crisis list", () => {
  const chips = noCase.indexOf("<CrisisChips");
  const start = noCase.indexOf("Start a case (plan");
  const list = noCase.indexOf("crisisEntries.map");
  const glove = noCase.indexOf("{glove}");
  assert.ok(chips > 0 && chips < start, "chips before Start a case");
  assert.ok(list > 0 && glove > list, "glove switch after the crisis list");
});

test("Y-03a: each crisis chip's spoken name starts with its visible words (WCAG 2.5.3)", () => {
  assert.match(src, /label=\{chipLabel\(e\.id, e\.title\)\}/);
  assert.match(src, /`\$\{short\}, crisis: \$\{title\}`/);
});
