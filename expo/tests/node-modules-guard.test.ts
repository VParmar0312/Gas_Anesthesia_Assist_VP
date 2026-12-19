/**
 * Session 2 lesson (19 Dec 2026, HANDOFF §6): a subagent's `ln -s` once made expo/node_modules/node_modules, a link
 * back into a node_modules tree. Unit tests do not bundle, so they stayed green while Metro and the web export bundled
 * two copies of React and every screen failed to start. This guard makes `npm run check` fail on that path.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

test("no node_modules folder or link nested directly inside expo/node_modules", () => {
  const nested = path.join(__dirname, "..", "node_modules", "node_modules");
  let found = false;
  try {
    fs.lstatSync(nested);
    found = true;
  } catch {
    found = false;
  }
  assert.equal(
    found,
    false,
    `${nested} exists: remove it (a stray link bundles React twice), then restart Metro with --clear`,
  );
});
