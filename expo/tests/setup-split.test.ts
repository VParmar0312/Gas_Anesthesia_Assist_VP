/**
 * B-40 (P-04): case setups are split into a light index (loaded at start-up) and the section text (1.8 MB, loaded the
 * first time a setup page or a generated checklist needs it). These tests keep the two halves matched and keep the
 * section text off the start-up path.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
// Loaded first, as the app does: the catalog (search, Plan, Today) must not pull in the section text.
import { catalog } from "../content/catalog";
import { caseSetupIndex, SETUP_SECTIONS } from "../content/caseSetupIndex";

const loaded = (name: string) =>
  Object.keys(require.cache).some((k) => k.includes(`content/${name}.ts`));

test("B-40: loading the catalog does not load the setup section text", () => {
  assert.ok(catalog.some((e) => e.kind === "procedure"));
  assert.equal(loaded("caseSetupBodies"), false);
  assert.equal(loaded("caseSetups"), false);
});

test("B-40: a setup page's sections load on first read and match the bodies", () => {
  const entry = catalog.find((e) => e.id === "setup-lap-chole");
  assert.ok(entry);
  const quick = entry.quick;
  assert.equal(loaded("caseSetupBodies"), true);
  assert.deepEqual(
    quick.map((s) => s.title),
    SETUP_SECTIONS.slice(0, 5).map(([, t]) => t),
  );
  assert.deepEqual(
    entry.learn.map((s) => s.title),
    SETUP_SECTIONS.slice(5).map(([, t]) => t),
  );
  assert.ok(quick.every((s) => s.body.length > 20));
  assert.equal(entry.quick, quick, "sections are built once");
});

test("B-40: every index record has a body with all eight sections, and every body has a record", async () => {
  const { caseSetupBodies } = await import("../content/caseSetupBodies");
  const ids = caseSetupIndex.map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length, "ids are unique");
  assert.deepEqual(Object.keys(caseSetupBodies).sort(), [...ids].sort());
  for (const id of ids)
    for (const [k] of SETUP_SECTIONS)
      assert.ok(
        caseSetupBodies[id][k]?.trim(),
        `${id} has no "${k}" section in caseSetupBodies.ts`,
      );
});

const root = join(__dirname, "..");
function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) return sources(p);
    return /\.tsx?$/.test(f) ? [p] : [];
  });
}

test("B-40: app code imports caseSetups or caseSetupBodies only as types", () => {
  const offenders: string[] = [];
  for (const dir of [
    "app",
    "components",
    "features",
    "services",
    "content",
    "utils",
  ])
    for (const f of sources(join(root, dir))) {
      if (/content\/caseSetups\.ts$/.test(f)) continue; // the module that joins the two halves
      const src = readFileSync(f, "utf8");
      for (const m of src.matchAll(
        /^import\s+(type\s+)?[^;]*?from\s+"[^"]*\/(caseSetups|caseSetupBodies)";/gms,
      ))
        if (!m[1]) offenders.push(`${f.slice(root.length + 1)}: ${m[2]}`);
    }
  assert.deepEqual(offenders, []);
});
