/** S-333: a page an old link no longer finds offers the search it names. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { fileText } from "./helpers/source";

test("S-333: the unavailable reference and tool pages both lead to the library", () => {
  for (const [path, title] of [
    ["app/library/[id].tsx", "Reference unavailable"],
    ["app/tool/[id].tsx", "Tool unavailable"],
  ]) {
    const page = fileText(path);
    const at = page.indexOf(`title="${title}"`);
    assert.ok(at > 0, path);
    assert.match(page.slice(at, page.indexOf("</Screen>", at)), /<SearchLibraryButton \/>/);
  }
  assert.match(fileText("features/SearchLibraryButton.tsx"), /dismissTo\("\/\(tabs\)\/library"\)/);
});
