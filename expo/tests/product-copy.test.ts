/**
 * Studio rules §5 and D-12: no review-status text in the product. Questions for the owner go to
 * ops/OWNER-REVIEW.md, never onto a screen. This scans every source file that renders copy.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import ts from "typescript";
import { provenance } from "../components/flow/model";

const root = join(__dirname, "..");
const dirs = ["app", "components", "features", "content", "services", "utils"];
const banned = [
  /pending (clinical )?review/i,
  /review build/i,
  /under review/i,
  /needs? (independent )?(clinical )?review/i,
  /awaiting review/i,
  /review is pending/i,
  /TODO: ask/i,
  // B-36: the same claims in other word orders.
  /review (is |are )?pending/i,
  /clinical ownership/i,
  /this build is for review/i,
  /reconciliation draft/i,
  // D-35 (1 Dec 2026): the TestFlight build is a true prototype; no withheld or incomplete notices.
  /\bwithheld\b/i,
  /incomplete reference/i,
  // B-24 (11 Dec 2026): a pediatric badge and module copy slipped past the patterns above.
  /pending (pediatric|source|independent|device)[a-z /]*review/i,
  /monograph pending/i,
  /remains? unavailable/i,
  /no size estimates/i,
];

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return files(path);
    return /\.(ts|tsx)$/.test(name) ? [path] : [];
  });
}

test("no review-status or owner-question text appears in product source", () => {
  const hits: string[] = [];
  for (const dir of dirs) {
    for (const file of files(join(root, dir))) {
      readFileSync(file, "utf8")
        .split("\n")
        .forEach((line, i) => {
          if (banned.some((re) => re.test(line)))
            hits.push(`${relative(root, file)}:${i + 1}: ${line.trim()}`);
        });
    }
  }
  assert.deepEqual(hits, []);
});

/**
 * C1.R (S-833, D-51): review-status wording that the line scan above cannot see, because a sentence in JSX may wrap
 * over two lines (features/DrugDetail.tsx did). Each string literal and JSX text is read whole, with its white space
 * collapsed. The trailing \b keeps the plural in a code comment or a longer word out; comments are not scanned at all.
 */
const reviewWording = /reference draft|source reconciliation\b|source-review checklist/i;

function reviewWordingHits(file: string): { line: number; text: string }[] {
  return copyStrings(file)
    .map((s) => ({ line: s.line, text: s.text.replace(/\s+/g, " ").trim() }))
    .filter((s) => reviewWording.test(s.text));
}

test("C1.R: no reference-draft, source-reconciliation or source-review-checklist wording in product strings", () => {
  const hits: string[] = [];
  let scanned = 0;
  for (const dir of dirs) {
    for (const file of files(join(root, dir))) {
      scanned += copyStrings(file).length;
      for (const { line, text } of reviewWordingHits(file))
        hits.push(`${relative(root, file).split("\\").join("/")}:${line}: ${text.slice(0, 120)}`);
    }
  }
  assert.ok(scanned > 1000, `scanned ${scanned} strings`);
  assert.deepEqual(hits, []);
});

test("C1.R: the scanner finds the wording across a line break and ignores a comment and the plural", () => {
  const probe = join(__dirname, "fixtures", "c1r-probe.tsx");
  assert.deepEqual(
    reviewWordingHits(probe).map((s) => s.text),
    ["ADULT REFERENCE DRAFT", "checked. Source reconciliation only.", "Guided source-review checklist."],
  );
});

/**
 * C-28 (D-51): the AI works in the background. Model and vendor names appear only where the rules require disclosure:
 * the per-feature consent text (content/aiConsent.ts, shown by features/AiConsent.tsx and features/AiAsk.tsx), the
 * E-23 details sheet (features/ResultDetails.tsx, which prints the model id the server returned) and the privacy policy
 * (docs/privacy-policy.html, outside the app). Only string literals and JSX text are scanned, so code comments may
 * name the model. A bare model id (`claude-haiku-5-5`) is an API value, allowed only in content/ai/, where routing and
 * pricing need it; it reaches a screen only through the E-23 sheet.
 */
const modelNames =
  /\b(claude|anthropic|sonnet|haiku|opus|chatgpt|openai|gpt-?\d|gemini|llama|mistral)\b/i;
const disclosureFiles = new Set([
  "content/aiConsent.ts",
  "features/AiConsent.tsx",
  "features/AiAsk.tsx",
  "features/ResultDetails.tsx",
]);
const modelId = /^claude-[a-z]+-\d{1,2}(-\d{1,2})?(-\d{8})?$/;

function copyStrings(file: string): { line: number; text: string }[] {
  const source = ts.createSourceFile(
    file,
    readFileSync(file, "utf8"),
    ts.ScriptTarget.Latest,
    true,
    file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  const out: { line: number; text: string }[] = [];
  const walk = (n: ts.Node) => {
    if (
      ts.isStringLiteral(n) ||
      ts.isNoSubstitutionTemplateLiteral(n) ||
      ts.isTemplateHead(n) ||
      ts.isTemplateMiddle(n) ||
      ts.isTemplateTail(n) ||
      ts.isJsxText(n)
    )
      out.push({
        line: source.getLineAndCharacterOfPosition(n.getStart()).line + 1,
        text: n.text,
      });
    ts.forEachChild(n, walk);
  };
  walk(source);
  return out;
}

test("C-28: no model or vendor name in product strings outside consent, the E-23 sheet and model ids in content/ai", () => {
  const hits: string[] = [];
  let scanned = 0;
  for (const dir of [...dirs, "constants"]) {
    for (const file of files(join(root, dir))) {
      const rel = relative(root, file).split("\\").join("/");
      if (disclosureFiles.has(rel)) continue;
      for (const { line, text } of copyStrings(file)) {
        scanned++;
        if (!modelNames.test(text)) continue;
        if (rel.startsWith("content/ai/") && modelId.test(text)) continue;
        hits.push(`${rel}:${line}: ${text.trim().slice(0, 120)}`);
      }
    }
  }
  assert.ok(scanned > 1000, `scanned ${scanned} strings`);
  assert.deepEqual(hits, []);
  // The app's own name and the iOS permission texts are user-visible too.
  const appJson = readFileSync(join(root, "app.json"), "utf8");
  assert.equal(modelNames.test(appJson), false, "app.json names a model");
});

test("C-28: the scanner finds a model name in a string and ignores one in a comment", () => {
  const probe = join(__dirname, "fixtures", "c28-probe.tsx");
  const found = copyStrings(probe).filter((s) => modelNames.test(s.text));
  assert.deepEqual(
    found.map((s) => s.text.trim()),
    ["Claude says hello", "Sonnet"],
  );
});

test("C-28: the disclosure that consent requires is still there", () => {
  const consent = readFileSync(join(root, "content", "aiConsent.ts"), "utf8");
  assert.match(consent, /Anthropic/);
  const details = readFileSync(
    join(root, "features", "ResultDetails.tsx"),
    "utf8",
  );
  assert.match(details, /Model · \$\{b\.model/);
  assert.match(details, /AI also reads/);
});

/**
 * C-28 (D-51): one marker for what the AI made until the resident accepts it: the word "Suggested" with its icon
 * (components/flow/ProvenanceTag.tsx). Other labels for the same thing are not used.
 */
test("C-28: AI-made items carry one marker word, Suggested", () => {
  assert.equal(provenance.suggested.word, "Suggested");
  assert.match(provenance.suggested.spoken, /^Suggested/);
  const other =
    /\b(AI[- ](suggested|generated|made|drafted)|auto-?generated|machine[- ]generated|generated by|proposed by|smart suggestion)\b/i;
  const hits: string[] = [];
  for (const dir of dirs)
    for (const file of files(join(root, dir)))
      for (const { line, text } of copyStrings(file))
        if (other.test(text))
          hits.push(`${relative(root, file)}:${line}: ${text.trim()}`);
  assert.deepEqual(hits, []);
});
