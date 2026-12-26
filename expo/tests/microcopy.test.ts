/** Y-08 microcopy pass (ops/design/MICROCOPY.md): the old wording stays out of the Gas 2.0 screens. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { source } from "./helpers/source";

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
  const ui = source("kit");
  assert.match(ui, /title=\{display\(option\)\}/);
  assert.match(ui, /label=\{`\$\{label\}: \$\{display\(option\)\}`\}/, "the spoken name starts with the visible words");
  const about = source("preferences");
  for (const label of ["Appearance", "Contrast", "Glove mode", "Slider input", "Haptics", "Home workspace"])
    assert.match(about, new RegExp(`label="${label}"\\s*display=\\{sentence\\}`), label);
  assert.match(source("discovery"), /label="Browse by type"\s*display=\{sentence\}/);
  assert.match(source("log"), /label="History filter"\s*display=\{sentence\}/);
});

// U3.5 (S-007): the filing queue has one name, "Ready to file", on the Log tab, Weekly review, the case page and the
// filing screen. Scans what a screen can show (string literals and JSX text), not comments.
const uncommented = (text: string) =>
  text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");
const otherQueueNames: RegExp[] = [/File all ready/i, /\bready (list|queue)\b/i, /\bfiling queue\b/i];
// The list of cases still owing a field is To finish (D-88's line says "Finish it under To finish"); To confirm is gone.
const otherListNames: RegExp[] = [/\bTo confirm\b/];

test("U3.5: the filing queue is called Ready to file everywhere a screen says it", () => {
  const hits: string[] = [];
  for (const f of sources) {
    const text = uncommented(readFileSync(f, "utf8")).replace(/\s+/g, " ");
    for (const re of [...otherQueueNames, ...otherListNames]) if (re.test(text)) hits.push(`${relative(root, f)}: ${re}`);
  }
  assert.deepEqual(hits, []);
  // The Log tab's list title is the one name, from one constant.
  const lists = readFileSync(join(root, "features/log/LogLists.tsx"), "utf8");
  // C2.R (S-863 item 16), table procedure: was the string alone; at large text its count keeps the word before it.
  assert.match(lists, /<Txt bold>\{keepCount\(`\$\{READY_TO_FILE\} \(\$\{ready\.length\}\)`\)\}<\/Txt>/);
  assert.match(readFileSync(join(root, "features/log/logListsModel.ts"), "utf8"), /export const READY_TO_FILE = "Ready to file";/);
});
