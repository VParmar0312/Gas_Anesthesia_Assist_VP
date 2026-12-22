/**
 * V-crisis: the v1.0.0 crisis protocols (D-12; changed only by a logged correction) checked against Gaba et al., Crisis Management in
 * Anesthesiology 3e (source gaba3e), M&M 7e and Barash 9e. Differences between the books are on the
 * TestFlight review list for an attending, not changed here.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { crisisProtocols } from "../content/appstore/crisisProtocols.v1";

const steps = (id: string) => {
  const p = crisisProtocols.find((x) => x.id === id);
  assert.ok(p, id);
  return p.steps.map((s) => `${s.action} — ${s.detail}`).join("\n");
};

test("V-crisis MH: v1 matches Gaba 3e Event 46 and M&M 7e ch 52, except the dantrolene limit (S-364)", () => {
  const mh = steps("malignant-hyperthermia");
  assert.match(mh, /Dantrolene 2\.5 mg\/kg/); // both books
  // S-364: M&M, Gaba and the labels stop at 10 mg/kg; MHAUS, Rosenberg 2015 and the JSA 2025 guideline set no
  // upper limit. The page follows them, as the 2.0 page does.
  assert.match(mh, /total of 10 mg\/kg is not a hard limit: keep giving it while signs persist/);
  assert.doesNotMatch(mh, /up to 10 mg\/kg/);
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
  assert.match(last, /Over 2–3 minutes/); // V-D52a (D-52): ASRA via Barash Table 22-13 and Lee & Sohn 2023; Gaba said 1 min
  assert.match(last, /0\.25 mL\/kg\/min/); // all three
  assert.match(last, /Double infusion rate if unstable/); // Barash 0.5 mL/kg/min
  assert.match(last, /Max total dose: 12 mL\/kg/); // Barash about 12; Gaba and M&M 10 mL/kg
  assert.match(last, /AVOID vasopressin & CCBs/); // Gaba
  assert.match(last, /epinephrine to <1 mcg\/kg/); // Gaba; M&M 1 mcg/kg increments
  assert.match(last, /cardiopulmonary bypass/); // all three
  // Books differ: Gaba says do not hyperventilate; M&M says hyperventilation raises the seizure threshold.
  assert.match(last, /Avoid hyperventilation/);
  // V-D52b (D-52): the ASRA goal (Barash Table 22-13; Lee & Sohn 2023) and Gaba 3e Event 54: adequate ventilation
  // without hyperventilation, because hypoxia, hypercarbia and acidosis worsen toxicity.
  assert.match(last, /prevent hypoxia, hypercarbia and acidosis/);
  // V-D52b (D-52): no trial or guideline gives a dose; Gaba 3e Event 54, the crisis-specific book, titrates 0.5–1 mg.
  assert.match(last, /Midazolam IV in 0\.5–1 mg increments/);
  assert.doesNotMatch(last, /Midazolam 0\.05 mg\/kg/);
});

test("V-protocol list: the 13 v1 protocols, and which rows check them", () => {
  assert.deepEqual(
    crisisProtocols.map((p) => p.id),
    [
      "malignant-hyperthermia",
      "last",
      "anaphylaxis",
      "failed-airway",
      "mtp",
      "hypoxia",
      "high-spinal",
      "cardiac-arrest-or",
      "pulmonary-embolism",
      "or-fire",
      "bronchospasm-severe",
      "difficult-extubation",
      "venous-air-embolism",
    ],
  );
});

test("V-crisis anaphylaxis: v1 matches Gaba 3e Event 16", () => {
  const a = steps("anaphylaxis");
  assert.match(a, /chlorhexidine/); // Gaba lists chlorhexidine and latex triggers
  assert.match(a, /IV: 10-100 mcg boluses/); // Gaba: 10–50 µg increments, escalating
  assert.match(a, /Intubate early/); // Gaba: airway edema can make intubation impossible
  assert.match(a, /may need 4-8L total/); // Gaba: many liters of crystalloid
  assert.match(a, /Vasopressin 1-2 units/); // Gaba: 1–2 U for catecholamine-resistant shock
  assert.match(a, /Diphenhydramine 25-50mg IV, Ranitidine 50mg IV/); // Gaba: 50 mg each
  assert.match(a, /Methylprednisolone 125mg IV/); // Gaba: 100 mg
  assert.match(a, /tryptase/); // Gaba: within 2 h of onset
});

test("V-crisis cardiac arrest: v1 matches Gaba 3e Event 2", () => {
  const c = steps("cardiac-arrest-or");
  assert.match(c, /100% O2/); // Gaba: turn off anesthetics, 100% O2
  assert.match(c, /100–120 compressions\/min, 2-inch depth/); // Gaba: 100/min, at least 2 inches
  assert.match(c, /Epinephrine 1 mg IV q3–5min/); // Gaba
  assert.match(c, /Biphasic: 200 J/); // Gaba: 120–200 J biphasic
  assert.match(c, /Vasopressin 40 units/); // Gaba: may replace one epinephrine dose
  assert.match(c, /Amiodarone 300 mg/); // Gaba
  assert.match(c, /Repeat 150 mg/);
});

test("V-crisis high spinal: v1 matches Gaba 3e Event 91 (ephedrine adopted from Gaba, V-D52c)", () => {
  const h = steps("high-spinal");
  assert.match(h, /phenylephrine 100–200 mcg/); // Gaba
  assert.match(h, /Atropine 0\.5–1 mg/); // Gaba 0.4–1 mg
  assert.match(h, /succinylcholine 1\.5 mg\/kg \+ ketamine 1 mg\/kg/); // Gaba 1–2 and 0.5–1 mg/kg
  assert.match(h, /ensure amnesia\/sedation/); // Gaba: sedation to prevent awareness
  // V-D52c: no trial dose found, so Gaba 3e (crisis-specialised) is adopted under D-52.
  assert.match(h, /Ephedrine 5–10 mg IV increments/);
  assert.doesNotMatch(h, /Ephedrine 10–25 mg/);
  // V-D52s (run 144): read again in Gaba 3e Event 91 — "Administer glycopyrrolate IV, 0.4 mg or atropine IV, 0.4 to
  // 1 mg". The v1 step sits inside that, so it stays; the AHA 2025 bradycardia algorithm's 1 mg is for ACLS
  // bradycardia, a different context (the v1 Atropine drug card carries it). Gaba also says the bradycardia "can be
  // profound and may require treatment with epinephrine IV, 10 to 100 µg" — before arrest, which the v1 step does not
  // say; that is ledger row V-D52x for an attending, not a change here.
  assert.match(h, /If cardiac arrest: epinephrine 1 mg IV \(ACLS\)/);
});

test("V-crisis pulmonary embolism: v1 matches Gaba 3e Event 21 (PEEP and heparin differ)", () => {
  const p = steps("pulmonary-embolism");
  assert.match(p, /RV dilation/); // Gaba: RV dilation and hypokinesis on echo
  assert.match(p, /100% FiO2/);
  assert.match(p, /ECMO/); // Gaba: percutaneous CPB or ECMO
  assert.match(p, /embolectomy/); // Gaba
  assert.match(p, /Avoid PEEP if hemodynamically unstable/); // Gaba: consider PEEP (TestFlight 122)
  // Gaba: 5000 U then 1000 U/h. V-D52c keeps v1: the 1993 Ann Intern Med RCT found 80 U/kg + 18 U/kg/h reached
  // the therapeutic range faster than 5000 U + 1000 U/h.
  assert.match(p, /UFH 80 units\/kg bolus then 18 units\/kg\/hr/);
});

test("V-crisis OR fire: v1 matches Gaba 3e Event 11", () => {
  const f = steps("or-fire");
  assert.match(f, /Remove burning\/smoldering materials/); // Gaba
  assert.match(f, /STOP all airway O2 and N2O/);
  assert.match(f, /saline/); // Gaba: pour saline or water
  assert.match(f, /CO2 extinguisher/); // Gaba: CO2 extinguisher safe in wounds
  assert.match(f, /evacuate patient/); // Gaba
  assert.match(f, /Allow alcohol prep to dry fully/); // Gaba
});

test("V-crisis venous air embolism: v1 matches Gaba 3e Event 24 (monitor sensitivity corrected, V-D52c)", () => {
  const v = steps("venous-air-embolism");
  assert.match(v, /flood surgical field with saline/); // Gaba
  assert.match(v, /STOP nitrous oxide/); // Gaba
  assert.match(v, /Aspirate air from central venous catheter/); // Gaba: multiorifice CVP
  assert.match(v, /PEEP of 5–10 cmH2O/); // Gaba: consider 5 cm H2O
  assert.match(v, /CPR if cardiac arrest/); // Gaba
  // V-D52c: Gaba Event 24 gives TEE 0.02 mL/kg vs precordial Doppler 0.05 mL/kg of air detected.
  assert.match(v, /Transesophageal echo is most sensitive and diagnostic/);
  assert.match(v, /precordial Doppler is the most sensitive noninvasive monitor/);
  assert.doesNotMatch(v, /Precordial Doppler is most sensitive/);
});

test("V-crisis bronchospasm: v1 matches Gaba 3e Event 29 (epinephrine, magnesium, ketamine differ)", () => {
  const b = steps("bronchospasm-severe");
  assert.match(b, /Albuterol MDI 4–8 puffs/); // Gaba 4–8 puffs
  assert.match(b, /nebulized 2\.5 mg/); // Gaba
  assert.match(b, /IE ratio 1:3–1:4/); // Gaba: increase expiratory time
  assert.match(b, /Deepen anesthesia/); // Gaba: deepen sevoflurane if not hypotensive
  assert.match(b, /methylprednisolone 125 mg/); // Gaba 125 mg
  assert.match(b, /Ipratropium/); // Gaba: albuterol–ipratropium combination
  // Gaba: epinephrine 0.1 µg/kg bolus, 5–20 ng/kg/min; ketamine 10 mg repeated; Barash: Mg 2 g over 30–60 min.
  assert.match(b, /Epinephrine 0\.1–1 mcg\/kg IV/);
  assert.match(b, /0\.02–0\.1 mcg\/kg\/min/);
  // V-D52k keeps v1: Cochrane 2014 trials gave 1.2 or 2 g over 15–30 min (Barash's 30–60 min is slower).
  assert.match(b, /Magnesium sulfate 2 g over 20 min/);
});

test("V-crisis failed airway: v1 matches Gaba 3e Event 3 (attempt limit differs)", () => {
  const f = steps("failed-airway");
  assert.match(f, /bougie, video laryngoscopy/); // Gaba
  assert.match(f, /supraglottic airway/); // Gaba: SGA as rescue
  assert.match(f, /2-person technique/); // Gaba: two-person mask ventilation
  assert.match(f, /Cricothyrotomy/); // Gaba: move early to cricothyrotomy
  // Gaba: limit to 2. V-D52c keeps v1: DAS 2015 allows three attempts plus a fourth by a more experienced colleague.
  assert.match(f, /Max 3 intubation attempts \+ 1 by expert/);
});

test("V-crisis massive hemorrhage: v1 matches Gaba 3e Event 1", () => {
  const m = steps("mtp");
  assert.match(m, /1:1:1 ratio/); // Gaba: RBC:FFP 1:1, 1 apheresis platelet per 6 RBC
  assert.match(m, /TXA 1g IV/); // Gaba: tranexamic acid 1 g
  assert.match(m, /fibrinogen/i); // Gaba: check fibrinogen every 30–60 min
  assert.match(m, /Fluid warmer/); // Gaba: warm fluids
  assert.match(m, /CaCl 1g IV per 4 units/); // M&M/Barash: citrate binds calcium; dose not in Gaba
});

test("V-crisis hypoxia: v1 matches Gaba 3e Events 10 and 35 (needle site corrected, V-D52c)", () => {
  const h = steps("hypoxia");
  assert.match(h, /Increase FiO2 to 100%/); // Gaba
  assert.match(h, /Check ETT position and patency/);
  assert.match(h, /backup O2 tank/);
  assert.match(h, /Epinephrine 10–100 mcg IV/);
  // Gaba Event 35: 4th–5th ICS anterior to midaxillary line preferred, or 2nd ICS midclavicular.
  // V-D52c: Injury 2016 meta-analysis, failure 13% at 4th/5th ICS anterior axillary vs 38% at 2nd ICS MCL.
  assert.match(h, /4th–5th intercostal space at the anterior axillary line/);
  assert.match(h, /or 2nd intercostal space, midclavicular line/);
});

test("V-crisis difficult extubation: v1 against M&M 7e ch 19 (dexamethasone ceiling added, V-D52k)", () => {
  const d = steps("difficult-extubation");
  assert.match(d, /full reversal \(TOF ratio >0\.9\)/); // M&M: adequate recovery from NMBs first
  assert.match(d, /difficult airway cart/);
  // M&M: dexamethasone 0.2 mg/kg up to 12 mg for postextubation edema (efficacy controversial).
  // V-D52k: the 1996 Crit Care Med RCT used 0.5 mg/kg, maximum 10 mg; the ceiling is added.
  assert.match(d, /dexamethasone 0\.5 mg\/kg \(max 10 mg\)/);
  assert.match(d, /dexamethasone 8–10 mg IV/);
});

test("S-364: neither malignant hyperthermia page shows 10 mg/kg as a limit", () => {
  const screen = readFileSync(
    join(__dirname, "..", "app", "appstore", "crisis", "[protocolId].tsx"),
    "utf8",
  );
  assert.match(screen, />10 mg\/kg Total</);
  assert.doesNotMatch(screen, /Max Total/);
  assert.match(
    readFileSync(join(__dirname, "..", "content", "crises.ts"), "utf8"),
    /10 mg\/kg is not a hard maximum/,
  );
});

test("S-363: the LAST page gives ASRA's 2020 limits as printed: 1 mcg/kg or less, at least 15 minutes", () => {
  const crises = readFileSync(join(__dirname, "..", "content", "crises.ts"), "utf8");
  assert.match(crises, /start at 1 mcg\/kg or less/);
  assert.match(crises, /for at least 15 minutes after stability/);
});

test("S-365: the anticoagulant tab names one ASRA edition", () => {
  const tab = readFileSync(join(__dirname, "..", "app", "appstore", "references.tsx"), "utf8");
  assert.match(tab, /ASRA Guidelines, Fifth Edition/);
  assert.doesNotMatch(tab, /ASRA 2018/);
});
