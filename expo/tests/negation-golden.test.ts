/**
 * E-06o (D-09): negated mentions must not fill ACGME fields. tests/fixtures/negation.json was written with its answers
 * before any negation rule (commit f8b2fb5). First run, rules-2026-12-10: all four fields right in 6 of 24 (anesthesia
 * 17, vascular access 15, airway 22, monitoring 22). rules-2026-12-11 added `negated` after seeing the set, so this set
 * is now tuned (23 of 24): the floors below guard against regression, not measure accuracy on new text. The one miss
 * is a conditional ("LMA if needed" read as General), kept as written.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { negated, parseCaseText } from "../content/acgme/parseCaseText";

type Row = {
  text: string;
  anesthesia: string[];
  vascularAccess: string[];
  airwayTechniques: string[];
  monitoring: string[];
};
const set: { cases: Row[] } = JSON.parse(
  fs.readFileSync(path.join(__dirname, "fixtures", "negation.json"), "utf8"),
);
const FIELDS = [
  "anesthesia",
  "vascularAccess",
  "airwayTechniques",
  "monitoring",
] as const;

test("E-06o: negation set floors (tuned set, 24 synthetic plans)", () => {
  const right: Record<string, number> = {};
  let all = 0;
  for (const c of set.cases) {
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
  assert.equal(set.cases.length, 24);
  assert.ok(all >= 23, `all fields right ${all}/24`);
  assert.ok(right.vascularAccess >= 24, `lines ${right.vascularAccess}/24`);
  assert.ok(
    right.airwayTechniques >= 24,
    `airway ${right.airwayTechniques}/24`,
  );
  assert.ok(right.monitoring >= 24, `monitoring ${right.monitoring}/24`);
  assert.ok(right.anesthesia >= 23, `anesthesia ${right.anesthesia}/24`);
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
