/**
 * W-07: plan text -> plan-form chips, measured on synthetic golden sets (answers written first). Set 1 shaped the
 * rules (16/16). The held-out set was measured once before tuning: 8/12 plans with every field right (induction 12,
 * maintenance 8, emergence 12, pain 11, destination 11); after three general fixes 9/12. It is now tuned; a fresh
 * held-out set is ledger row W-07b. Floors below stop a rule change from losing ground.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  applyFill,
  FILL_RULES_VERSION,
  fillFromPlanText,
} from "../content/planFormFill";
import { emptyPlanForm, toggleChip } from "../content/planForm";

const FIELDS = [
  "induction",
  "maintenance",
  "emergence",
  "pain",
  "destination",
] as const;
type Case = { text: string; want: Record<(typeof FIELDS)[number], string[]> };

function score(file: string) {
  const set: { cases: Case[] } = JSON.parse(
    fs.readFileSync(path.join(__dirname, "fixtures", file), "utf8"),
  );
  const per = Object.fromEntries(FIELDS.map((f) => [f, 0])) as Record<
    (typeof FIELDS)[number],
    number
  >;
  let all = 0;
  for (const c of set.cases) {
    const got = fillFromPlanText(c.text).chips as Record<string, string[]>;
    let ok = true;
    for (const f of FIELDS) {
      const same =
        [...(got[f] ?? [])].sort().join("|") ===
        [...c.want[f]].sort().join("|");
      if (same) per[f]++;
      else ok = false;
    }
    if (ok) all++;
  }
  return { per, all, n: set.cases.length };
}

test(`plan-form fill ${FILL_RULES_VERSION}: set 1 (tuning) every field`, () => {
  const r = score("plan-form.json");
  assert.equal(r.n, 16);
  assert.equal(r.all, 16);
});

test("plan-form fill: held-out set floors (tuned once; see W-07b)", () => {
  const r = score("plan-form-heldout.json");
  assert.equal(r.n, 12);
  assert.ok(r.all >= 9, `all fields ${r.all}/12`);
  assert.ok(r.per.induction >= 12);
  assert.ok(r.per.maintenance >= 9);
  assert.ok(r.per.emergence >= 12);
  assert.ok(r.per.pain >= 11);
  assert.ok(r.per.destination >= 12);
});

test("negated drugs and non-destination 'home' fill nothing", () => {
  const f = fillFromPlanText(
    "No sux. Avoid nitrous. Fentanyl declined. Home CPAP, home meds held. Pelvic floor case.",
  ).chips;
  assert.deepEqual(f, {});
});

test("applying a fill keeps chips already on and reports only what it added", () => {
  const now = new Date("2026-12-07T12:00:00Z");
  const form = toggleChip(emptyPlanForm(now), "induction", "Propofol", now);
  const r = applyFill(
    form,
    fillFromPlanText("Induction propofol and roc. PACU."),
    now,
  );
  assert.deepEqual(r.form.chips.induction, ["Propofol", "Rocuronium"]);
  assert.deepEqual(r.added, {
    induction: ["Rocuronium"],
    destination: ["PACU"],
  });
});
