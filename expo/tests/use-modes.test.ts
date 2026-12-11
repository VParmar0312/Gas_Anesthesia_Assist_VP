/** W-13: use modes change order and default depth only. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  casesOrder,
  chooseUse,
  isUseMode,
  startRoute,
  todayOrder,
  USE_MODES,
  type UseMode,
} from "../content/useModes";
import { preferencesStore } from "../services/data";

test("each mode sets the library's default depth; Learner opens In-depth", () => {
  const base: { mode: "quick" | "learn"; theme: string; use?: UseMode } = {
    mode: "quick",
    theme: "system",
  };
  assert.equal(chooseUse(base, "learner").mode, "learn");
  assert.equal(chooseUse(base, "learner").use, "learner");
  for (const m of ["logger", "planner", "power"] as const)
    assert.equal(chooseUse({ ...base, mode: "learn" }, m).mode, "quick");
  assert.equal(chooseUse(base, "logger").theme, "system");
});

test("orders always hold every section; only the first changes", () => {
  for (const m of [...USE_MODES.map((x) => x.id), undefined]) {
    assert.deepEqual([...todayOrder(m)].sort(), ["cases", "search"]);
    assert.deepEqual([...casesOrder(m)].sort(), ["log", "plan"]);
  }
  assert.equal(todayOrder("learner")[0], "search");
  assert.equal(todayOrder(undefined)[0], "cases");
  assert.equal(casesOrder("planner")[0], "plan");
  assert.equal(casesOrder("logger")[0], "log");
});

test("the preference accepts a use mode, or none, and rejects anything else", () => {
  assert.ok(isUseMode("planner") && !isUseMode("admin"));
  const ok = {
    theme: "system",
    role: "resident",
    mode: "quick",
    favorites: [],
    recents: [],
    institution: "",
    emergencyContact: "",
    concentrations: "",
  };
  const valid = (v: unknown) =>
    (
      preferencesStore as unknown as { validate: (x: unknown) => boolean }
    ).validate(v);
  assert.ok(valid(ok));
  assert.ok(valid({ ...ok, use: "learner" }));
  assert.ok(!valid({ ...ok, use: "admin" }));
});

test("W-13a: a Planner starts on the Plan tab; every other mode, and no answer yet, starts on Today", () => {
  assert.equal(startRoute("planner"), "/(tabs)/plan");
  for (const use of ["logger", "learner", "power", undefined] as const)
    assert.equal(startRoute(use), "/(tabs)/today");
  const index = readFileSync(join(__dirname, "..", "app", "index.tsx"), "utf8");
  assert.match(index, /<Redirect href=\{startRoute\(p\.use\)\} \/>/);
  assert.match(index, /if \(!loaded\) return null;/);
});
