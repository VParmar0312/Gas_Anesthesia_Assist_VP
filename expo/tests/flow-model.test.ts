import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  MAX_ITEM_WORDS,
  caseCardLabel,
  fraction,
  owedLine,
  provenance,
  provenanceNames,
  provenanceOf,
  provenanceText,
  sectionLabel,
  tubeState,
  wordCount,
} from "../components/flow/model";
import { flagDefaults, flagNames, resolveFlags } from "../content/flags";
import { roleNames } from "../constants/theme";

// Packet 002 (ops/v3/fable/04-DESIGN-SYSTEM.md §2.1, §5). Sample text is neutral; no clinical values.
const root = path.join(__dirname, "..");
const walk = (dir: string): string[] =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : /\.tsx?$/.test(e.name) ? [p] : [];
  });

test("packet 002: each provenance has a role, a word and a spoken form; purple is only Suggested", () => {
  for (const p of provenanceNames) {
    const v = provenance[p];
    assert.ok(roleNames.includes(v.role));
    assert.ok(v.word.length > 0 && v.word.length <= 10, p);
    assert.ok(v.spoken.length > v.word.length, p);
  }
  assert.deepEqual(
    provenanceNames.filter((p) => provenance[p].role === "suggested"),
    ["suggested"],
  );
  assert.ok(provenanceNames.every((p) => provenance[p].role !== "danger"), "red is never a provenance");
});

test("packet 002: a case item's origin maps to a provenance; a suggestion wins until accepted", () => {
  assert.equal(provenanceOf({ from: "plan" }), "note");
  assert.equal(provenanceOf({ from: "setup" }), "library");
  assert.equal(provenanceOf({ from: "attending" }), "attending");
  assert.equal(provenanceOf({ from: "mine" }), "you");
  assert.equal(provenanceOf({ from: "plan", suggested: true }), "suggested");
  assert.equal(provenanceOf({ from: "evidence" }), "evidence");
  assert.equal(provenanceText("library", " Source name "), "Gas · Source name");
  assert.equal(provenanceText("note", "ignored"), "Your note");
});

test("packet 002: spoken labels carry the progress the rail only draws", () => {
  assert.equal(sectionLabel("Drugs", 3, 7), "Drugs, 3 of 7 done");
  assert.equal(sectionLabel("Drugs", 7, 7), "Drugs, all 7 done");
  assert.equal(sectionLabel("Drugs", 0, 0), "Drugs");
  assert.equal(sectionLabel("Watch for", 0, 0, 4), "Watch for, 4 to know");
  assert.equal(
    caseCardLabel({ title: "Sample case", when: "tomorrow 7:30", done: 6, total: 24, owed: ["Patient age band"] }),
    "Sample case, tomorrow 7:30, 6 of 24 done, needs patient age band",
  );
  assert.equal(
    caseCardLabel({ title: "Sample case", done: 0, total: 0, next: "First item" }),
    "Sample case, next: First item",
  );
  assert.equal(fraction(3, 0), 0);
  assert.equal(fraction(9, 4), 1);
  assert.equal(fraction(1, 4), 0.25);
});

test("packet 002: a card shows one owed line, naming at most two fields", () => {
  assert.equal(owedLine([]), undefined);
  assert.equal(owedLine(["Site"]), "Needs: site");
  assert.equal(owedLine(["Site", "Attending", "ASA class", "Anesthesia type"]), "Needs: site, attending +2");
  // C2.7 (T-C2.7), table procedure: was stageRole.toFinish "caution" and stageRole.filed "success". A tube has no amber: one
  // with something owed is never drawn as finished, however whole its count, and a filed one always is.
  assert.equal(tubeState(4, 4, { owed: true }).whole, false);
  assert.equal(tubeState(0, 0, { filed: true }).whole, true);
  assert.equal(wordCount("  one two   three "), 3);
  assert.equal(MAX_ITEM_WORDS, 14);
});

test("packet 002: Flowline components take roles, never the purple or rose tone directly", () => {
  const bad = walk(path.join(root, "components/flow")).filter((f) =>
    /tones\.(purple|rose)|tones\[["'](purple|rose)["']\]|tone=["'](purple|rose)["']/.test(fs.readFileSync(f, "utf8")),
  );
  assert.deepEqual(bad, []);
});

test("packet 002: flags default to off and stored overrides are untrusted", () => {
  for (const f of flagNames) assert.equal(flagDefaults[f], false, f);
  assert.deepEqual(resolveFlags(undefined), flagDefaults);
  assert.deepEqual(resolveFlags("x"), flagDefaults);
  const r = resolveFlags({ orDim: true, classicShell: "yes", unknown: true });
  assert.equal(r.orDim, true);
  assert.equal(r.classicShell, false);
  assert.equal("unknown" in r, false);
});

test("packet 002: only the catalogue and services/flags.ts read a flag (S-073)", () => {
  // U1.8 (Y-11): a relative "./flags" or "../flags" import counts too, so a hook module beside services/flags.ts is
  // listed. services/shell.ts is the one hook the tab shell and the two glove switches read; no screen reads a flag.
  // S-098: services/doseForWeight.ts is the one hook the drug page's weight lines read.
  const users = ["app", "features", "services", "components"]
    .flatMap((d) => walk(path.join(root, d)))
    .filter((f) => /(content|services)\/flags["']|["']\.\.?\/flags["']/.test(fs.readFileSync(f, "utf8")))
    .map((f) => path.relative(root, f));
  // C3.1 (T-C3.1), table procedure: was the four without it. The launch readout asks whether this is a tester build, by the
  // function that shows the catalogue's switches, and reads no flag.
  assert.deepEqual(users, ["app/catalogue.tsx", "services/doseForWeight.ts", "services/flags.ts", "services/launchReadout.ts", "services/shell.ts"]);
  assert.match(fs.readFileSync(path.join(root, "services/launchReadout.ts"), "utf8"), /import \{ flagSwitchesShown \} from "\.\.\/content\/flags";/);
});

test("S-050: the progress rail fills by a level that slides, never by a height that follows it (a collapsed section stayed tall on iOS once one item was ticked)", () => {
  const rail = fs.readFileSync(path.join(__dirname, "..", "components", "flow", "Rail.tsx"), "utf8");
  assert.doesNotMatch(rail, /height:\s*`[^`]*%`/);
  assert.doesNotMatch(rail, /height:\s*["'][0-9.]+%["']/);
  // C3.7 (T-C3.7, S-888 item 35), table procedure: were the two flex weights, `f` and `1 - f`. The layout does not follow the level now: the
  // kit's Level moves a box as long as the tube, so no size, weight or length in either file is made of `f`.
  assert.match(rail, /<RailFill\s+f=\{f\}\s+across=\{across\}/);
  const motion = fs.readFileSync(path.join(__dirname, "..", "components", "flow", "SectionMotion.tsx"), "utf8");
  assert.equal(motion.match(/<MotionLevel f=\{f\} inset=\{INSET\} across=\{across\}>/g)?.length, 2, "the ink and the float");
  for (const src of [rail, motion]) assert.doesNotMatch(src, /(flex\w*|height|width|top|bottom|left|right|padding\w*|margin\w*):[^,}]*(\bf\b|%)/);
});
