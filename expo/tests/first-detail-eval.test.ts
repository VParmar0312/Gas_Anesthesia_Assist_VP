// P-09e, P-09a1: what Start a case reads from a first line, the blind set scored once, the case-build labels and the
// Wilson lower bounds. Synthetic text only; no model call.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { evaluatePlans, fieldCorrect, formatReport, wilsonLower, type GoldenPlan } from "../content/acgme/planEval";
import { rulesExtractor } from "../content/acgme/planExtractors";
import { BUILD_PHASES, LIMITS } from "../content/ai/caseBuild";
import { toolDefinitions } from "../content/tools";
import { startPrediction } from "../scripts/board-prediction";
import { deidentify } from "../utils/deidentify";
import { fileText } from "./helpers/source";

const raw = (name: string) => readFileSync(join(__dirname, "fixtures", name + ".json"), "utf8");
const plans = (name: string): GoldenPlan[] => JSON.parse(raw(name)).cases;
const FIELDS = ["anesthesia", "asa", "emergency"] as const;

/** How many lines Start a case reads right, for the three fields. */
function scores(cases: GoldenPlan[]) {
  const got = cases.map((g) => startPrediction(g.text, g.staff));
  return FIELDS.map((f) => cases.filter((g, i) => fieldCorrect(f, g, got[i])).length);
}

test("P-09e: Start a case reads anesthesia, ASA and emergency right on all 24 open first lines", () => {
  assert.deepEqual(scores(plans("first-detail-golden")), [24, 24, 24]);
});

test("P-09e: a mask or inhalational induction is General, unless the line rules it out", () => {
  const read = (text: string) => startPrediction(text, []).anesthesia;
  assert.deepEqual(read("T&A 4 yo, mask induction"), ["General"]);
  assert.deepEqual(read("Ear tubes, inhalational induction"), ["General"]);
  assert.equal(read("T&A 4 yo, no mask induction"), undefined);
});

test("P-09e: the blind set is the file hashed before the rules changed, and its only identifier is one invented age over 89", () => {
  const text = raw("first-detail-blind");
  assert.equal(
    createHash("sha256").update(text).digest("hex"),
    "c5e7a68931cd328b2a991e0ace8bb5fb405e6167b511189e43e8c86761823a97",
  );
  const cases = plans("first-detail-blind");
  assert.equal(cases.length, 80);
  const found = cases.flatMap((c) =>
    deidentify(c.text, c.staff)
      .findings.filter((f) => f.type !== "NAME" || !c.staff.some((s) => f.text.includes(s)))
      .map((f) => `${f.type} ${f.text}`),
  );
  // One invented patient is 90; the app masks that age. The set was already scored when this was seen, so it stays.
  assert.deepEqual(found, ["AGE>89 90F"]);
});

test("P-09e: the one blind score (23 Dec 2026, rules-2026-12-23a) is the floor; a miss stays a miss", () => {
  // Anesthesia 79 of 80: an epidural hematoma is read as an epidural. No rule was changed from this result.
  const floor = [79, 80, 80];
  scores(plans("first-detail-blind")).forEach((n, i) => assert.ok(n >= floor[i], `${FIELDS[i]}: ${n}`));
});

test("P-09a1: the prepare and calculator labels name real tools, real phases and the plan's own words", () => {
  type Label = { index: number; prepare: { id: string; phase: string; evidence: string }[]; calculators: string[] };
  const labels: Label[] = JSON.parse(raw("plan-build-labels")).plans;
  const golden = plans("plan-golden");
  const tools = new Set(toolDefinitions.map((t) => t.id));
  assert.equal(new Set(labels.map((l) => l.index)).size, 28);
  assert.equal(labels.length, 28);
  for (const l of labels) {
    const at = `plan ${l.index}`;
    assert.equal(new Set(l.prepare.map((p) => p.id)).size, l.prepare.length, at);
    for (const p of l.prepare) {
      assert.ok((BUILD_PHASES as readonly string[]).includes(p.phase), `${at}: ${p.phase}`);
      assert.ok(golden[l.index].text.includes(p.evidence), `${at}: ${p.evidence}`);
    }
    assert.equal(new Set(l.calculators).size, l.calculators.length, at);
    assert.ok(l.calculators.length <= LIMITS.calculators, at);
    for (const id of l.calculators) assert.ok(tools.has(id), `${at}: ${id}`);
    if (l.index >= 44) assert.deepEqual([l.prepare, l.calculators], [[], []], at);
  }
});

test("P-09e: Wilson 95% lower bounds, and formatReport prints one next to each count", () => {
  const pct = (n: number, total: number) => (100 * wilsonLower(n, total)!).toFixed(1);
  assert.equal(pct(24, 24), "86.2");
  assert.equal(pct(52, 52), "93.1");
  assert.equal(pct(51, 52), "89.9");
  assert.ok(wilsonLower(73, 73)! >= 0.95);
  assert.ok(wilsonLower(72, 72)! < 0.95);
  assert.ok(Math.abs(wilsonLower(0, 10)!) < 1e-12);
  assert.equal(wilsonLower(0, 0), undefined);
  const report = formatReport(evaluatePlans(plans("plan-heldout"), rulesExtractor));
  assert.match(report, /asa +24\/24 \(100%, 95% lower bound 86\.2%\)/);
});

test("P-09e: 'in testing' is said on the details sheet of a suggestion and on no other screen", () => {
  const files = ["app", "features", "components", "content"].flatMap((dir) =>
    (readdirSync(join(__dirname, "..", dir), { recursive: true }) as string[])
      .filter((f) => /\.tsx?$/.test(f))
      .map((f) => `${dir}/${f}`),
  );
  const said = files.filter((f) => /\bin\s+testing\b/i.test(fileText(f)));
  assert.deepEqual(said, ["features/ResultDetails.tsx"]);
});
