/**
 * E-06o (D-09): negated mentions must not fill ACGME fields. tests/fixtures/negation.json was written with its answers
 * before any negation rule (commit f8b2fb5). First run, rules-2026-12-10: all four fields right in 6 of 24 (anesthesia
 * 17, vascular access 15, airway 22, monitoring 22). rules-2026-12-11 added `negated` after seeing the set, so this set
 * is now tuned (23 of 24): the floors below guard against regression, not measure accuracy on new text. The one miss
 * was a conditional ("LMA if needed" read as General). E-06p (81st run) decided that a conditional fills nothing, so
 * that case's airway answer changed from Supraglottic airway to none and the set is 24 of 24 (rules-2026-12-12).
 * E-06p's own held-out set: tests/fixtures/negation-heldout.json (first run 6 of 24, now tuned 24 of 24).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  conditional,
  negated,
  parseCaseText,
} from "../content/acgme/parseCaseText";
import { fillFromPlanText } from "../content/planFormFill";

type Row = {
  text: string;
  anesthesia: string[];
  vascularAccess: string[];
  airwayTechniques: string[];
  monitoring: string[];
};
const load = (name: string): { cases: Row[] } =>
  JSON.parse(fs.readFileSync(path.join(__dirname, "fixtures", name), "utf8"));
const set = load("negation.json");
const FIELDS = [
  "anesthesia",
  "vascularAccess",
  "airwayTechniques",
  "monitoring",
] as const;

function score(cases: Row[]) {
  const right: Record<string, number> = {};
  let all = 0;
  for (const c of cases) {
    const f = parseCaseText(c.text).fields as Record<
      string,
      string[] | undefined
    >;
    let ok = true;
    for (const k of FIELDS) {
      const same =
        JSON.stringify([...(f[k] ?? [])].sort()) ===
        JSON.stringify([...c[k]].sort());
      right[k] = (right[k] ?? 0) + (same ? 1 : 0);
      ok &&= same;
    }
    all += ok ? 1 : 0;
  }
  return { all, right };
}

test("E-06p: held-out negation and conditional set (tuned after its first run of 6 of 24)", () => {
  const held = load("negation-heldout.json");
  assert.equal(held.cases.length, 24);
  const { all, right } = score(held.cases);
  assert.ok(all >= 24, `all fields right ${all}/24`);
  for (const k of FIELDS) assert.ok(right[k] >= 24, `${k} ${right[k]}/24`);
});

test("E-06p: a conditional or standby mention fills no ACGME field, but stays in the plan form", () => {
  const at = (t: string, w: string) => {
    const i = t.indexOf(w);
    return conditional(t, i, i + w.length);
  };
  assert.ok(at("LMA if needed", "LMA"));
  assert.ok(at("a-line only if hypotensive", "a-line"));
  assert.ok(at("TEE on standby", "TEE"));
  assert.ok(at("possible conversion to GA", "GA"));
  assert.ok(at("consider an a-line if MAP stays low", "a-line"));
  assert.ok(!at("GA ETT, a-line pre-induction", "a-line"));
  assert.ok(!at("Spinal, then GA if the block fails", "Spinal"));
  const f = parseCaseText("Lap chole GA ETT, a-line if hypotensive").fields;
  assert.deepEqual(f.vascularAccess ?? [], []);
  assert.deepEqual(f.anesthesia, ["General"]);
  const form = fillFromPlanText("Phenylephrine prn for hypotension");
  assert.ok(
    JSON.stringify(form).includes("henylephrine"),
    "the plan form keeps a prn drug",
  );
});

test("E-06o: negation set floors (tuned set, 24 synthetic plans)", () => {
  const { all, right } = score(set.cases);
  assert.equal(set.cases.length, 24);
  assert.ok(all >= 24, `all fields right ${all}/24`);
  assert.ok(right.vascularAccess >= 24, `lines ${right.vascularAccess}/24`);
  assert.ok(
    right.airwayTechniques >= 24,
    `airway ${right.airwayTechniques}/24`,
  );
  assert.ok(right.monitoring >= 24, `monitoring ${right.monitoring}/24`);
  assert.ok(right.anesthesia >= 24, `anesthesia ${right.anesthesia}/24`);
});

test("E-06o: the negating word governs its own clause only", () => {
  const at = (t: string, w: string) => {
    const i = t.indexOf(w);
    return negated(t, i, i + w.length);
  };
  assert.ok(at("no a-line or central line", "central line"));
  assert.ok(at("a-line was not placed", "a-line"));
  assert.ok(!at("no central line, a-line pre-induction", "a-line"));
  assert.ok(!at("No PONV history so GA ETT", "GA"), "three words away");
  assert.ok(!at("GA ETT with a-line", "a-line"));
  assert.ok(!at("not needed earlier; a-line now", "a-line"));
});
