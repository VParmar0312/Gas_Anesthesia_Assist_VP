/** B-03e: each build names the commit it came from, so a TestFlight build can be matched to the repository. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { buildLabel } from "../utils/buildInfo";

test("the About line shows version, short commit and profile", () => {
  assert.equal(
    buildLabel(
      "2.0.0",
      "563578b75368e6d3780fb557b10cf3b29769ae44",
      "production",
    ),
    "Version 2.0.0 · commit 563578b · production build",
  );
  assert.equal(
    buildLabel("2.0.0", "", ""),
    "Version 2.0.0 · commit not recorded",
  );
  assert.equal(
    buildLabel(undefined, "not-a-sha", ""),
    "Version unknown · commit not recorded",
  );
});

test("app.config.ts only adds to app.json (bundle ID and everything else come through unchanged)", () => {
  const s = readFileSync(join(__dirname, "..", "app.config.ts"), "utf8");
  assert.match(s, /\.\.\.config,/);
  assert.match(s, /\.\.\.config\.extra,/);
  assert.match(s, /EAS_BUILD_GIT_COMMIT_HASH/);
  assert.doesNotMatch(s, /bundleIdentifier/);
});

test("the About screen shows the build line", () => {
  const s = readFileSync(
    join(__dirname, "..", "app", "(tabs)", "today", "about.tsx"),
    "utf8",
  );
  assert.match(s, /buildLabel\(\s*Constants\.expoConfig\?\.version/);
});
