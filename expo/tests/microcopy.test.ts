/** Y-08 microcopy pass (ops/design/MICROCOPY.md): the old wording stays out of the Gas 2.0 screens. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const root = join(__dirname, "..");
const files = (d: string): string[] =>
  readdirSync(d).flatMap((n) => {
    const p = join(d, n);
    return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(n) ? [p] : [];
  });
const sources = ["app", "features", "components"]
  .flatMap((d) => files(join(root, d)))
  .filter((f) => !relative(root, f).startsWith(join("app", "appstore"))); // v1.0.0 screens keep their words (D-12)

const retired: [RegExp, string][] = [
  [/in this build/i, "developer language; the resident has a version, not a build"],
  [/No account or cloud sync is implemented/, "false since optional sign-in (C) and the AI features (E)"],
  [/does not provide\s+patient-specific AI/, "false: suggestions are made from the resident's own plan"],
  [/An explicit context\. A carefully prepared workspace/, "says nothing about the page"],
  [/Source-reconciled/, "internal term"],
  [/derived experience counts/, "internal term"],
  [/resumable events/, "internal term"],
  [/Checklist state belongs to/, "internal term"],
  [/Clinical surfaces stay opaque/, "internal term"],
  [/educational experience tracking/, "internal term"],
];

test("Y-08: retired wording does not come back", () => {
  const hits: string[] = [];
  for (const f of sources) {
    const text = readFileSync(f, "utf8").replace(/\s+/g, " ");
    for (const [re, why] of retired) if (re.test(text)) hits.push(`${relative(root, f)}: ${re} (${why})`);
  }
  assert.deepEqual(hits, []);
});

test("Y-08: lower-case stored options read in sentence case on screen, never units", () => {
  const ui = readFileSync(join(root, "components/ui/index.tsx"), "utf8");
  assert.match(ui, /title=\{display\(option\)\}/);
  assert.match(ui, /label=\{`\$\{label\}: \$\{display\(option\)\}`\}/, "the spoken name starts with the visible words");
  const about = readFileSync(join(root, "app/(tabs)/today/about.tsx"), "utf8");
  for (const label of ["Appearance", "Contrast", "Glove mode", "Slider input", "Haptics", "Home workspace"])
    assert.match(about, new RegExp(`label="${label}"\\s*display=\\{sentence\\}`), label);
  assert.match(readFileSync(join(root, "features/Discovery.tsx"), "utf8"), /label="Browse by type"\s*display=\{sentence\}/);
  assert.match(readFileSync(join(root, "app/(tabs)/log/index.tsx"), "utf8"), /label="History filter"\s*display=\{sentence\}/);
});
