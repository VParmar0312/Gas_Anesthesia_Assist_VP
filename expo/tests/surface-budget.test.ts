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

test("S-020 (D-77): the enforced set keeps every screen measured within budget, by name", () => {
  // Run 140 measurement, 375x667 light: these five were within budget (9/9 controls, 28/30 words, 0 primary); every
  // other budgeted screen (tab roots, case page, three library pages) was over and stays report-only (D-61).
  for (const r of ["/capture", "/case/new", "/paste-plan", "/pre-chart", "/board"])
    assert.ok(ENFORCED.has(r), `${r} must stay enforced`);
  assert.ok(ENFORCED.size >= 5);
});

test("S-135 (D-77): the lap-chole set-up page joined the enforced set at its unchanged budget", () => {
  // Measured within budget on a fresh export (6 of 6 controls: at the limit). The budget is the packet's, not raised
  // to fit (D-61); the enforced set only grows.
  assert.ok(ENFORCED.has("/library/setup-lap-chole"), "/library/setup-lap-chole must stay enforced");
  assert.ok(ENFORCED.size >= 6);
  assert.deepEqual(BUDGETS["/library/setup-lap-chole"], [6, 60]);
});

test("S-020 (D-77): only enforced screens fail the run; a report-only screen within budget is named to join", () => {
  const { notYetEnforced } = createRequire(__filename)(
    "../../scripts/surface-budget.js",
  ) as { notYetEnforced: (rows: ReturnType<typeof check>) => string[] };
  const ok = { controlsAboveFold: 5, wordsAboveFold: 20, primaryAboveFold: 1 };
  const metrics = Object.fromEntries(Object.keys(BUDGETS).map((r) => [r, ok]));
  metrics["/today"] = { controlsAboveFold: 12, wordsAboveFold: 60, primaryAboveFold: 0 };
  const rows = check(metrics);
  const failed = rows.filter((r) => r.enforced && (r.missing || r.over?.length));
  assert.deepEqual(failed, [], "an over-budget report-only tab root does not fail the run");
  const join = notYetEnforced(rows);
  assert.ok(join.includes("/plan"), "a report-only screen within budget is listed to join");
  assert.ok(!join.includes("/today"), "an over-budget screen is not listed");
  for (const r of ENFORCED) assert.ok(!join.includes(r));
  const capture = check({ ...metrics, "/capture": { controlsAboveFold: 10, wordsAboveFold: 28 } });
  assert.ok(capture.some((r) => r.route === "/capture" && r.enforced && r.over?.length));
});
