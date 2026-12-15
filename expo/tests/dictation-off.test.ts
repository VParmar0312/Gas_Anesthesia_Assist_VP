/**
 * D-82 (owner decision): dictated pre-charting moves to 3.0-1. In 2.0 a plan comes in by pasting text only: no screen
 * offers "Dictate", every older dictation link lands on the paste path, and the "dictation" AI feature is not live.
 * The dictation code stays in the repository behind one flag (content/dictation.ts DICTATION_ENABLED).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { DICTATION_ENABLED } from "../content/dictation";
import { AI_FEATURES, askableFeatures, canSend } from "../content/aiConsent";

const root = join(__dirname, "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");
function files(dir: string): string[] {
  return readdirSync(join(root, dir)).flatMap((n) => {
    const rel = join(dir, n);
    if (statSync(join(root, rel)).isDirectory()) return files(rel);
    return /\.tsx?$/.test(n) ? [rel] : [];
  });
}

test("D-82: the dictation flag is off in 2.0 and the dictation AI feature follows it", () => {
  assert.equal(DICTATION_ENABLED, false);
  const f = AI_FEATURES.find((x) => x.id === "dictation")!;
  assert.equal(f.live, false);
  assert.ok(!askableFeatures().some((x) => x.id === "dictation"));
  const all = AI_FEATURES.map((x) => ({
    feature: x.id,
    version: x.version,
    grantedAt: "2026-12-15T00:00:00Z",
  }));
  assert.equal(canSend("dictation", all), false);
  assert.equal(canSend("plan", all), true, "the paste path still builds cases");
});

const OFFERS =
  /title="Dictate|"\/pre-chart"|mode: "dictation"|or dictate|pasted or dictated plan"|paste or dictate/g;

/** Source without comments, kept the same length so indexes still line up. */
const blank = (m: string) => m.replace(/[^\n]/g, " ");
const withoutComments = (src: string) =>
  src.replace(/\/\*[\s\S]*?\*\//g, blank).replace(/(^|[^:"'`])\/\/[^\n]*/g, (m, p: string) => p + blank(m.slice(p.length)));

/**
 * Whether `at` lies in the branch that DICTATION_ENABLED turns on: after `DICTATION_ENABLED ?` (before its `:`) or
 * after `DICTATION_ENABLED &&`, inside the same expression. Brackets are counted; double-quoted strings are skipped.
 */
function gatedByFlag(src: string, at: number): boolean {
  const flag = /DICTATION_ENABLED\s*(\?|&&)/g;
  for (let m = flag.exec(src); m && m.index < at; m = flag.exec(src)) {
    const op = m[1];
    let depth = 0;
    let open = true;
    for (let i = m.index + m[0].length; i < at && open; i++) {
      const ch = src[i];
      if (ch === '"') {
        const end = src.indexOf('"', i + 1);
        if (end < 0 || end >= at) break;
        i = end;
      } else if ("([{".includes(ch)) depth++;
      else if (")]}".includes(ch)) open = --depth >= 0;
      else if (depth === 0 && (ch === ";" || ch === "," || (ch === ":" && op === "?")))
        open = false;
      else if (depth === 0 && op === "&&" && (src.startsWith("||", i) || ch === "?"))
        open = false;
    }
    if (open) return true;
  }
  return false;
}

/** Each dictation offer in a file that is not inside a DICTATION_ENABLED branch, as "file:line". */
function ungated(path: string, source: string): string[] {
  const src = withoutComments(source);
  const out: string[] = [];
  for (const m of src.matchAll(OFFERS))
    if (!gatedByFlag(src, m.index!)) out.push(`${path}:${src.slice(0, m.index).split("\n").length}`);
  return out;
}

test("D-82: the gate check counts an offer only inside the flag's branch, not a file that merely names the flag", () => {
  const flagOnly = 'import { DICTATION_ENABLED } from "x";\nconst b = <Button title="Dictate a pre-chart" />;';
  assert.deepEqual(ungated("a.tsx", flagOnly), ["a.tsx:2"]);
  const elseBranch = 'const t = DICTATION_ENABLED ? "Paste" : "Paste or dictate";';
  assert.equal(ungated("b.tsx", elseBranch).length, 1);
  const after = '{DICTATION_ENABLED ? <A /> : null}\n<Button title="Dictate" />';
  assert.equal(ungated("c.tsx", after).length, 1);
  const andAfter = 'const x = DICTATION_ENABLED && a;\nrouter.push("/pre-chart");';
  assert.equal(ungated("d.tsx", andAfter).length, 1);
  assert.deepEqual(ungated("e.tsx", '{DICTATION_ENABLED ? (\n  <Button title="Dictate" onPress={() => go("/pre-chart")} />\n) : null}'), []);
  assert.deepEqual(ungated("f.tsx", '{DICTATION_ENABLED && <Button title="Dictate" />}'), []);
  assert.deepEqual(ungated("g.tsx", 'const s = DICTATION_ENABLED\n  ? "Fill from your pasted or dictated plan"\n  : "Fill";'), []);
  assert.deepEqual(ungated("h.tsx", '// W-08: from a pasted or dictated plan"\nconst y = 1;'), [], "comments do not count");
});

test("D-82: every dictation entry point or dictation copy on a screen sits inside a DICTATION_ENABLED branch", () => {
  // Any user-facing "Dictate" button, link to /pre-chart, or "dictate"/"dictated" copy in a screen must sit in the
  // branch DICTATION_ENABLED turns on, so that the one flag hides it. Naming the flag elsewhere in the file is not enough.
  const screens = [...files("app"), ...files("features")].filter(
    (p) => !p.startsWith(join("app", "appstore")),
  );
  const offenders = screens.flatMap((p) => ungated(p, read(p)));
  assert.deepEqual(offenders, []);
  // The check sees the offers it guards (so a renamed control cannot pass it by not matching at all).
  const seen = screens.filter((p) => [...withoutComments(read(p)).matchAll(OFFERS)].length > 0);
  for (const p of ["app/(tabs)/plan.tsx", "features/case/CasePage.tsx", "features/capture/CaptureSheet.tsx"])
    assert.ok(seen.includes(join(p)), p);
});

test("D-82: Plan, the case page and Capture show no Dictate button while the flag is off", () => {
  const gated: [string, RegExp][] = [
    [
      "app/(tabs)/plan.tsx",
      /\{DICTATION_ENABLED \? \(\s*<Button\s+title="Dictate a pre-chart"/,
    ],
    [
      "features/case/CasePage.tsx",
      /\{DICTATION_ENABLED \? \(\s*<Button\s+subtle\s+title="Dictate into this case"/,
    ],
    [
      "features/capture/CaptureSheet.tsx",
      /const dictate = DICTATION_ENABLED \? \(\s*<Button\s+title="Dictate"/,
    ],
  ];
  for (const [p, re] of gated) assert.match(read(p), re, p);
  // Capture never starts in dictation mode from a link while the flag is off.
  assert.match(
    read("features/capture/CaptureSheet.tsx"),
    /useState\(\s*DICTATION_ENABLED && mode === "dictation",?\s*\)/,
  );
});

test("D-82: older dictation links (/pre-chart, paste-plan?from=dictation) land on the paste path", () => {
  assert.match(
    read("app/pre-chart.tsx"),
    /mode: DICTATION_ENABLED \? "dictation" : "plan"/,
  );
  const paste = read("app/paste-plan.tsx");
  assert.match(
    paste,
    /mode:\s*DICTATION_ENABLED && from === "dictation" \? "dictation" : "plan"/,
  );
  assert.match(
    paste,
    /input =\s*DICTATION_ENABLED && from === "dictation" \? "dictation" : "plan"/,
  );
});

test("D-82: the copy no longer asks the resident to dictate", () => {
  assert.match(
    read("app/(tabs)/today/index.tsx"),
    /: "Opens Capture: paste a note or board, or type a few words\."/,
  );
  assert.match(read("app/case-plan.tsx"), /: "Fill from your pasted plan"/);
  const consent = read("features/AiConsent.tsx");
  assert.match(consent, /Nothing you type or paste is sent/);
  assert.doesNotMatch(consent, /paste or dictate/);
});

test("D-82: the paste path still exists from Plan, the case page and Capture", () => {
  assert.match(
    read("app/(tabs)/plan.tsx"),
    /title="Paste a plan"[\s\S]*?router\.push\("\/paste-plan"\)/,
  );
  assert.match(
    read("features/case/CasePage.tsx"),
    /title="Add a pasted plan"[\s\S]*?pathname: "\/paste-plan"/,
  );
  const capture = read("features/capture/CaptureSheet.tsx");
  assert.match(capture, /title="Paste"/);
  assert.match(capture, /Clipboard\.getStringAsync\(\)/);
  assert.match(read("app/paste-plan.tsx"), /pathname: "\/capture"/);
});
