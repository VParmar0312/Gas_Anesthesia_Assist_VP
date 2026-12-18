// U1.1 (S-071): the test source reader (tests/helpers/source.ts). It sits at the top of tests/ because npm test globs
// tests/*.test.ts, so a test inside tests/helpers/ would never run.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { FEATURES, ROOT, fileText, isFeature, source, textOf, whereIs, type Feature } from "./helpers/source";

const expo = join(__dirname, "..");

test("U1.1: every feature is one file today, and source() is byte-identical to the readFileSync it replaces", () => {
  assert.equal(ROOT, expo);
  const names = Object.keys(FEATURES) as Feature[];
  assert.deepEqual(names, ["kit", "today", "case", "capture", "quicklog", "log", "plan", "or", "discovery", "drug", "entry", "filing"]);
  for (const f of names) {
    assert.equal(FEATURES[f].length, 1, f);
    assert.equal(source(f), readFileSync(join(expo, FEATURES[f][0]), "utf8"), f);
    assert.equal(textOf(f), source(f), f);
    assert.deepEqual(whereIs("", f), FEATURES[f], `${f}: the empty string is in its one file`);
  }
});

test("U1.1: whereIs finds a pattern across a feature's files; source() joins them with a newline", () => {
  const root = mkdtempSync(join(tmpdir(), "gas-source-helper-"));
  try {
    mkdirSync(join(root, "parts"));
    writeFileSync(join(root, "parts", "Top.tsx"), 'export function Top() {\n  return <Button title="Alpha" />;\n}\n');
    writeFileSync(join(root, "parts", "Rest.tsx"), 'export function Rest() {\n  return <Button title="Beta" />;\n}\n');
    const two: Record<string, string[]> = { kit: ["parts/Top.tsx", "parts/Rest.tsx"] };
    assert.equal(
      source("kit", two, root),
      `${readFileSync(join(root, "parts", "Top.tsx"), "utf8")}\n${readFileSync(join(root, "parts", "Rest.tsx"), "utf8")}`,
    );
    // A string or a pattern held by the second file only is found there, not in the first.
    assert.deepEqual(whereIs('title="Beta"', "kit", two, root), ["parts/Rest.tsx"]);
    assert.deepEqual(whereIs(/export function Rest\b/, "kit", two, root), ["parts/Rest.tsx"]);
    assert.deepEqual(whereIs('title="Alpha"', "kit", two, root), ["parts/Top.tsx"]);
    // Held by both: both, in FEATURES order. Held by neither: none.
    assert.deepEqual(whereIs(/<Button title="/g, "kit", two, root), ["parts/Top.tsx", "parts/Rest.tsx"]);
    assert.deepEqual(whereIs("Gamma", "kit", two, root), []);
    // An order assertion keeps reading the one file that holds its anchor.
    const one = fileText(whereIs("export function Rest", "kit", two, root)[0], root);
    assert.ok(one.indexOf("export function Rest") < one.indexOf('title="Beta"'));
    assert.equal(one.indexOf('title="Alpha"'), -1);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("U1.1: paths resolve from the helper's folder, never from the working directory", () => {
  const before = process.cwd();
  const away = mkdtempSync(join(tmpdir(), "gas-source-cwd-"));
  try {
    process.chdir(away);
    assert.equal(source("kit"), readFileSync(join(expo, "components", "ui", "index.tsx"), "utf8"));
    assert.equal(fileText("app/(tabs)/plan.tsx"), readFileSync(join(expo, "app", "(tabs)", "plan.tsx"), "utf8"));
    assert.deepEqual(whereIs("export function AsyncButton", "kit"), ["components/ui/index.tsx"]);
  } finally {
    process.chdir(before);
    rmSync(away, { recursive: true, force: true });
  }
});

test("U1.1: textOf reads a feature by name and any other expo/ path as a plain file", () => {
  assert.equal(isFeature("today"), true);
  assert.equal(isFeature("app/(tabs)/today/index.tsx"), false);
  assert.equal(isFeature("toString"), false, "only FEATURES' own keys");
  assert.equal(textOf("features/LogFlow.tsx"), readFileSync(join(expo, "features", "LogFlow.tsx"), "utf8"));
  assert.throws(() => textOf("features/NoSuchFile.tsx"), /ENOENT/);
});
