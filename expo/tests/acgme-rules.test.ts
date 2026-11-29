/**
 * D-01: the minimums are exactly the ACGME's (2026 PR 4.4.b–c, as recorded in ops/ACGME-RULES.md §2), nested
 * correctly, and never include the non-ACGME rows the v1.0.0 build showed (GAS2-C1, D-04).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { rules, validateRules, topLevelMinimums, nestedUnder } from "../content/acgme/rules";

test("the rule set validates: unique ids, PR sections, positive integers, nesting within parents", () => {
  assert.deepEqual(validateRules(rules), []);
});

test("every minimum matches the Program Requirements table", () => {
  const table = Object.fromEntries(rules.minimums.map((m) => [m.id, [m.pr, m.minimum]]));
  assert.deepEqual(table, {
    "peds-under-12y": ["4.4.b.1.a", 100],
    "peds-under-3y": ["4.4.b.1.b", 20],
    "peds-under-3mo": ["4.4.b.1.b", 5],
    "pain-initial-evaluation": ["4.4.b.2.a", 20],
    "vaginal-delivery": ["4.4.c.1.a", 40],
    cesarean: ["4.4.c.2.a", 20],
    cardiac: ["4.4.c.3.a", 20],
    "cardiac-cpb": ["4.4.c.3.b", 10],
    "major-vessel": ["4.4.c.4.a", 20],
    "intrathoracic-noncardiac": ["4.4.c.5.a", 20],
    intracerebral: ["4.4.c.6.a", 20],
    epidural: ["4.4.c.7.a", 40],
    "life-threatening": ["4.4.c.8.a", 20],
    spinal: ["4.4.c.9.a", 40],
    "peripheral-nerve-block": ["4.4.c.10.a", 40],
  });
});

test("nesting: <3 months within <3 years within <12 years; bypass within cardiac", () => {
  assert.deepEqual(nestedUnder("peds-under-12y").map((m) => m.id), ["peds-under-3y"]);
  assert.deepEqual(nestedUnder("peds-under-3y").map((m) => m.id), ["peds-under-3mo"]);
  assert.deepEqual(nestedUnder("cardiac").map((m) => m.id), ["cardiac-cpb"]);
  assert.equal(topLevelMinimums().length, 12);
});

test("the validator catches a child above its parent and a missing parent", () => {
  const broken = { ...rules, minimums: [...rules.minimums, { id: "x", pr: "4.4.c.3.b", label: "x", minimum: 99, parent: "cardiac" }, { id: "y", pr: "4.4.c.3.b", label: "y", minimum: 1, parent: "nope" }] };
  assert.deepEqual(validateRules(broken), ["x: nested minimum exceeds its parent", "y: parent nope missing"]);
});

test("no row that the ACGME does not require (the v1.0.0 build showed several)", () => {
  const labels = rules.minimums.map((m) => m.label.toLowerCase()).join(" | ");
  for (const banned of ["total", "difficult intubation", "arterial line", "central line", "icu month", "neuroanesthesia", "chronic pain", "off-pump"])
    assert.ok(!labels.includes(banned), banned);
});

test("the source is dated and versioned", () => {
  assert.equal(rules.version, 1);
  assert.equal(rules.source.effective, "2026-07-01");
  assert.match(rules.source.url, /^https:\/\/www\.acgme\.org\//);
  assert.equal(rules.countingRules.length, 5);
});

test("D-04/D-42: the case log shows exactly the ACGME minimums, one row per rule, from the rule set", async () => {
  const { deriveRequirements, requirements } = await import("../content/cases");
  const shown = deriveRequirements([]).map((r) => r.minimum);
  const fromRules = requirements.map(([, , , ruleId]) => rules.minimums.find((m) => m.id === ruleId)?.minimum);
  assert.deepEqual(shown, fromRules);
  assert.equal(new Set(requirements.map(([, , , ruleId]) => ruleId)).size, rules.minimums.length);
});

test("D-04/D-42: the v1.0.0 minimums (Total 600, lines, ICU months) are kept verbatim but no screen imports them", async () => {
  const { readdirSync, readFileSync, statSync } = await import("node:fs");
  const { join, relative } = await import("node:path");
  const root = join(__dirname, "..");
  const walk = (d: string): string[] =>
    readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : /\.tsx?$/.test(n) ? [join(d, n)] : []));
  const importers = ["app", "features", "components", "services"]
    .flatMap((d) => walk(join(root, d)))
    .filter((f) => /acgmeRequirements\.v1/.test(readFileSync(f, "utf8")))
    .map((f) => relative(root, f));
  assert.deepEqual(importers, []);
});
