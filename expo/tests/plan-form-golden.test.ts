/**
 * W-07: plan text -> plan-form chips, measured on synthetic golden sets (answers written first). Set 1 shaped the
 * rules (16/16). The held-out set was measured once before tuning: 8/12 plans with every field right (induction 12,
 * maintenance 8, emergence 12, pain 11, destination 11); after three general fixes 9/12. W-07b (78th run): a fresh
 * held-out set (plan-form-heldout2.json, 16 plans) measured once before any change: 13/16 every field (induction 13,
 * maintenance 15, emergence 15, pain 16, destination 16); after three general fixes (a heading line carries to its
 * bullets, each drug takes the nearest section word, "no paralytic" rules out blockers, "keep on" means maintenance)
 * 15/16, with held-out 1 maintenance 9 -> 10. Both held-out sets are tuned now: measure the next rule change on a new
 * set first. Floors below stop a rule change from losing ground.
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
  assert.ok(r.per.maintenance >= 10);
  assert.ok(r.per.emergence >= 12);
  assert.ok(r.per.pain >= 11);
  assert.ok(r.per.destination >= 12);
});

test("plan-form fill: held-out set 2 floors (W-07b; first run 13/16, tuned 15/16)", () => {
  const r = score("plan-form-heldout2.json");
  assert.equal(r.n, 16);
  assert.ok(r.all >= 15, `all fields ${r.all}/16`);
  assert.ok(r.per.induction >= 15);
  for (const f of ["maintenance", "emergence", "pain", "destination"] as const)
    assert.ok(r.per[f] >= 16, f);
});

test("a heading line places its bullets; no paralytic rules out blockers", () => {
  assert.deepEqual(
    fillFromPlanText("Maintenance:\n- sevoflurane\n- remifentanil\nPACU").chips,
    { maintenance: ["Sevoflurane", "Remifentanil"], destination: ["PACU"] },
  );
  assert.deepEqual(
    fillFromPlanText("TIVA for MEPs, no paralytic: propofol, remi, roc").chips,
    { maintenance: ["Propofol", "Remifentanil"] },
  );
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

test("W-07c: only sentences the form fully covers are redundant; facts the form cannot hold stay", async () => {
  const { sentenceRedundant } = await import("../content/planFormFill");
  const { planItems } = await import("../content/caseWorkspace");
  const text =
    "History: OSA, [ID]. GA ETT. Induction propofol, fentanyl, roc. Maintenance sevo. No sux. Reverse with sugammadex. PACU then home.";
  const now = new Date("2026-12-08T12:00:00Z");
  const form = applyFill(emptyPlanForm(now), fillFromPlanText(text), now).form;
  const verdict = planItems(text).map((t) => [t, sentenceRedundant(t, form)]);
  assert.deepEqual(verdict, [
    ["History: OSA, [ID]", false],
    ["GA ETT", false],
    ["Induction propofol, fentanyl, roc", true],
    ["Maintenance sevo", true],
    ["No sux", false],
    ["Reverse with sugammadex", true],
    ["PACU then home", true],
  ]);
  // A drug the form does not have keeps the sentence; so does extra content.
  assert.equal(sentenceRedundant("Induction etomidate", form), false);
  assert.equal(
    sentenceRedundant("Induction propofol, then video laryngoscope", form),
    false,
  );
  assert.equal(sentenceRedundant("Propofol 2 mg/kg", form), true);
});
