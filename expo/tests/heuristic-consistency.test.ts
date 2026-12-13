/** Y-03 heuristic review: consistency findings that code can hold (ops/audits/2026-12-11-y03-heuristic-review.md). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const root = join(__dirname, "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");
/** The opening <Screen …> tag of a file, props included. */
const screenTag = (src: string) => src.match(/<Screen\b[\s\S]*?>/)?.[0] ?? "";

test("tab roots carry no Back button (Apple HIG: a tab's root has no back)", () => {
  for (const f of ["app/(tabs)/today/index.tsx", "app/(tabs)/log/index.tsx", "app/(tabs)/or/index.tsx", "features/Discovery.tsx"]) {
    const tag = screenTag(read(f));
    assert.ok(tag, `${f} renders a Screen`);
    assert.doesNotMatch(tag, /\bback\b/, `${f}: tab root with a Back button`);
  }
});

test("Plan and Library each have their own subtitle", () => {
  const src = read("features/Discovery.tsx");
  assert.match(src, /title === "Plan"\s*\?\s*"Equipment, context and a shared plan\."/);
  assert.match(read("app/(tabs)/plan.tsx"), /title="Plan"/);
});

test("one name for the reading view: View, Quick or In-depth, on every page", () => {
  const files: string[] = [];
  const walk = (d: string) =>
    readdirSync(join(root, d)).forEach((n) => {
      const p = join(d, n);
      if (statSync(join(root, p)).isDirectory()) walk(p);
      else if (p.endsWith(".tsx")) files.push(p);
    });
  ["app", "features", "components"].forEach(walk);
  for (const f of files) {
    if (f.startsWith(join("app", "appstore"))) continue; // v1.0.0 screens keep their own words (D-12)
    assert.doesNotMatch(read(f), /label="Reading depth"/, f);
    assert.doesNotMatch(read(f), /options=\{\["quick", "learn"\]\}/, f);
  }
});

test("stack screens: Back and Crisis share the top row; a crisis protocol has no Crisis button", () => {
  const ui = read("components/ui/index.tsx");
  const row = ui.slice(ui.indexOf("{back ? ("), ui.indexOf('accessibilityRole="header"'));
  assert.match(row, /title="‹ Back"[\s\S]*GAS \/ COMPANION[\s\S]*back && crisis && \([\s\S]*title="Crisis"/);
  assert.equal((ui.match(/title="‹ Back"/g) ?? []).length, 1, "one Back button, in the top row");
  assert.match(read("app/(tabs)/or/crisis/[protocolId].tsx"), /<Screen title=\{entry\.title\} back crisis=\{false\}>/);
});

test("Y-03f, S-006: Today carries no tagline at all; the date is its title (packet 006 removed the tagline)", () => {
  const today = read("app/(tabs)/today/index.tsx");
  assert.doesNotMatch(today, /thoughtfully within reach/);
  assert.match(today, /<Screen title=\{dayTitle\(today\)\}>/);
});
