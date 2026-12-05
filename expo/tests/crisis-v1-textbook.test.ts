/**
 * V-crisis: the v1.0.0 crisis protocols (kept unchanged, D-12) checked against Gaba et al., Crisis Management in
 * Anesthesiology 3e (source gaba3e), M&M 7e and Barash 9e. Differences between the books are on the
 * TestFlight review list for an attending, not changed here.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { crisisProtocols } from "../content/appstore/crisisProtocols.v1";

const steps = (id: string) => {
  const p = crisisProtocols.find((x) => x.id === id);
  assert.ok(p, id);
  return p.steps.map((s) => `${s.action} — ${s.detail}`).join("\n");
};

test("V-crisis MH: v1 matches Gaba 3e Event 46 and M&M 7e ch 52", () => {
  const mh = steps("malignant-hyperthermia");
  assert.match(mh, /Dantrolene 2\.5 mg\/kg/); // both books
  assert.match(mh, /up to 10 mg\/kg/); // M&M upper limit; Gaba maximum
  assert.match(mh, /20mg vial with 60mL sterile water/); // both books
  assert.match(mh, />10 L\/min/); // Gaba: 10–15 L/min fresh gas
  assert.match(mh, /1-800-644-9737/); // Gaba, M&M Table 52–4
  assert.match(mh, /Avoid calcium channel blockers/); // both books
  assert.match(mh, /UOP >2 mL\/kg\/hr/); // Gaba
  assert.match(mh, /recrudescence \(25% of cases\)/); // Gaba: 25% in the first 24 h
  assert.match(mh, /1 mg\/kg q4-6h x 24-48h/); // M&M every 6 h for 24–48 h; Gaba 4 mg/kg/day for 48 h
  // Books differ: Gaba gives CaCl2 for hyperkalemia; M&M says IV calcium has no useful role in MH.
  assert.match(mh, /Calcium chloride 10mg\/kg/);
});

test("V-crisis LAST: v1 matches Gaba 3e Event 54, M&M 7e ch 16 and Barash 9e Table 22-13", () => {
  const last = steps("last");
  assert.match(last, /1\.5 mL\/kg IV bolus/); // Gaba, M&M; Barash gives 100 mL above 70 kg
  assert.match(last, /Over 1 minute/); // Gaba; Barash (ASRA advisory) says 2–3 min
  assert.match(last, /0\.25 mL\/kg\/min/); // all three
  assert.match(last, /Double infusion rate if unstable/); // Barash 0.5 mL/kg/min
  assert.match(last, /Max total dose: 12 mL\/kg/); // Barash about 12; Gaba and M&M 10 mL/kg
  assert.match(last, /AVOID vasopressin & CCBs/); // Gaba
  assert.match(last, /epinephrine to <1 mcg\/kg/); // Gaba; M&M 1 mcg/kg increments
  assert.match(last, /cardiopulmonary bypass/); // all three
  // Books differ: Gaba says do not hyperventilate; M&M says hyperventilation raises the seizure threshold.
  assert.match(last, /Avoid hyperventilation/);
});
