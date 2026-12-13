import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

// Packet 002: scripts/surface-budget.js (ops/v3/fable/03-VISION-AND-IA.md §4.4).
const { BUDGETS, ENFORCED, check } = createRequire(__filename)(
  "../../scripts/surface-budget.js",
) as {
  BUDGETS: Record<string, [number, number]>;
  ENFORCED: Set<string>;
  check: (
    m: Record<
      string,
      {
        controlsAboveFold: number;
        wordsAboveFold: number;
        primaryAboveFold?: number;
      }
    >,
  ) => {
    route: string;
    missing?: boolean;
    over?: string[];
    enforced: boolean;
  }[];
};

test("packet 002: the five tab roots and the case page have a budget; none is looser than the spec", () => {
  for (const r of ["/today", "/plan", "/or", "/log", "/library", "/case/{id}"])
    assert.ok(BUDGETS[r], r);
  for (const [route, [controls, words]] of Object.entries(BUDGETS)) {
    assert.ok(controls <= 10, `${route} controls`);
    assert.ok(words <= 60, `${route} words`);
  }
  assert.deepEqual(BUDGETS["/today"], [7, 40]);
  assert.deepEqual(BUDGETS["/case/{id}"], [7, 40]);
});

test("packet 002: a screen over either budget is reported with both numbers; a missing screen is not passed", () => {
  const rows = check({
    "/today": { controlsAboveFold: 11, wordsAboveFold: 65 },
    "/log": { controlsAboveFold: 7, wordsAboveFold: 40 },
  });
  const by = Object.fromEntries(rows.map((r) => [r.route, r]));
  assert.deepEqual(by["/today"].over, ["controls 11 > 7", "words 65 > 40"]);
  assert.deepEqual(by["/log"].over, [], "at the limit is within budget");
  assert.equal(by["/plan"].missing, true);
});

test("packet 002: only screens whose redesign has landed are enforced, and each has a budget", () => {
  for (const r of ENFORCED) assert.ok(BUDGETS[r], r);
});

test("S-002: more than one primary button in view is over budget; one or none is not", async () => {
  const rows = check({
    "/today": { controlsAboveFold: 5, wordsAboveFold: 30, primaryAboveFold: 2 },
    "/log": { controlsAboveFold: 5, wordsAboveFold: 30, primaryAboveFold: 1 },
    "/plan": { controlsAboveFold: 5, wordsAboveFold: 30, primaryAboveFold: 0 },
  });
  const by = Object.fromEntries(rows.map((r) => [r.route, r]));
  assert.deepEqual(by["/today"].over, ["primary buttons 2 > 1"]);
  assert.deepEqual(by["/log"].over, []);
  assert.deepEqual(by["/plan"].over, []);
  // The measurement keys on the light palette's action colour; if that changes, the script must change with it.
  const { palettes } = await import("../constants/theme");
  assert.equal(palettes.light.accent, "#006D66");
  const fs = await import("node:fs");
  const path = await import("node:path");
  assert.match(
    fs.readFileSync(path.join(__dirname, "../../scripts/review-pack.js"), "utf8"),
    /backgroundColor === "rgb\(0, 109, 102\)"/,
  );
});
