/** Y-04b: the v1 screens' stack header carries the Crisis button (navigation only, D-12). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

test("v1 stack header: Crisis opens the OR tab; not repeated on the v1 crisis screens themselves", () => {
  const src = readFileSync(join(__dirname, "../app/appstore/_layout.tsx"), "utf8");
  assert.match(src, /headerRight: crisis,/);
  assert.match(src, /title="Crisis"[\s\S]*router\.push\("\/\(tabs\)\/or"\)/);
  for (const name of ["crisis/index", "crisis/[protocolId]"])
    assert.match(src, new RegExp(`name="${name.replace(/[[\]/]/g, "\\$&")}"\\s*options=\\{\\{[^}]*headerRight: undefined`));
});
