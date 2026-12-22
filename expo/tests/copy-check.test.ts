/**
 * L-09 copy check, the three parts in one place:
 * 1. Endorsement: tests/acgme-copy.test.ts bans ACGME endorsement or compliance claims in app source, app.json and
 *    docs/ (D-40); this file checks that suite still exists and covers those paths.
 * 2. Judgment reminder (App Store 1.4.1, ops/REGULATORY.md §1): About shows content/judgment.ts.
 * 3. Model-made labels (D-51): every place the case workspace shows an AI-made field, item or tool carries the
 *    "Suggested" marker, and no everyday screen names the model or vendor.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { textOf } from "./helpers/source";
import { judgmentReminder } from "../content/judgment";

const root = join(__dirname, "..");
const read = (p: string) => textOf(p);

test("the endorsement check covers app source, app.json and the web pages", () => {
  const suite = read("tests/acgme-copy.test.ts");
  for (const part of [
    '"app"',
    '"content"',
    '"features"',
    '"app.json"',
    '"docs"',
  ])
    assert.ok(suite.includes(part), part);
});

test("About shows the judgment reminder", () => {
  assert.match(judgmentReminder, /your own judgment/);
  assert.match(judgmentReminder, /policy/);
  assert.match(read("app/(tabs)/today/about.tsx"), /\{judgmentReminder\}/);
});

test("AI-made fields, checklist items and tools carry the Suggested marker (D-51)", () => {
  const ws = read("case");
  // S-004: checklist items are drawn by features/CaseSections.tsx. A suggested item gets the "suggested" provenance,
  // which components/flow gives the visible word "Suggested" and the spoken "Suggested, not yet accepted", with
  // Accept and Dismiss in place of the checkbox.
  const sections = read("features/CaseSections.tsx");
  assert.match(sections, /from=\{it\.provenance\}/, "checklist item provenance");
  const view=read("features/case/caseView.ts");
  assert.match(view,/provenance: provenanceOf\(\{\s*\.\.\.it,\s*suggested: !!it\.suggested && !it\.done,/);
  assert.match(sections, /onAccept=/);
  assert.match(sections, /onDismiss=/);
  const model = read("components/flow/model.ts");
  assert.match(
    model,
    /suggested: \{ role: "suggested", word: "Suggested", spoken: "Suggested, not yet accepted" \}/,
    "checklist item text and spoken label",
  );
  assert.match(model, /if \(item\.suggested\) return "suggested";/);
  const todo = read("components/flow/TodoItem.tsx");
  assert.match(todo, /const spoken = `\$\{text\.replace\([^`]*\)\}\. \$\{provenance\[from\]\.spoken\}\.`;/);
  assert.match(todo, /kind === "do" && !suggested \?/, "a suggested item has no checkbox");
  assert.match(ws, /`Suggested: \$\{fields/, "suggested fields notice");
  assert.match(ws, /· Suggested\$\{why/, "suggested tool button");
  // The only producer of suggested fields and items marks them, so the screen can tell them apart.
  const build = read("content/caseWorkspace.ts");
  assert.match(build, /from === "suggested" \? \{ suggested: true \}/);
  assert.match(build, /source,\n\s+suggested: true,/);
});

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return files(path);
    return /\.tsx$/.test(name) ? [path] : [];
  });
}

test("everyday screens do not name the model or vendor (D-51)", () => {
  // Disclosure lives in content/aiConsent.ts (the consent screen), the privacy policy and the E-23 details sheet; no
  // screen file names the model today (L-09, 116th run), so none is exempt.
  const hits: string[] = [];
  for (const dir of ["app", "features", "components"])
    for (const file of files(join(root, dir))) {
      const rel = relative(root, file);
      if (rel.startsWith("app/appstore/")) continue;
      readFileSync(file, "utf8")
        .split("\n")
        .forEach((line, i) => {
          if (/^\s*(\/\/|\*|\/\*)/.test(line)) return;
          if (/\b(Claude|Anthropic|GPT|OpenAI|LLM)\b/.test(line))
            hits.push(`${rel}:${i + 1}: ${line.trim().slice(0, 120)}`);
        });
    }
  assert.deepEqual(hits, []);
});
