/**
 * Phase M: case setup template (M-01; content/caseSetups.ts). Every setup fills every section, cites its Jaffe 6e
 * section, and links resolve.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "./helpers/assertGuard.cjs";
import { caseSetups, SETUP_SECTIONS } from "../content/caseSetups";
import { catalog, procedureRedirects } from "../content/catalog";
import { sources } from "../content/sources";
import { findProcedure } from "../content/acgme/parsePlan";
import { checklistFor } from "../content/caseChecklists";

/** Setups no Jaffe 6e section covers (ledger row and its sources in the setup). */
const NO_JAFFE = new Set(["setup-labor-epidural", "setup-gi-endoscopy"]);

test("every setup fills every section, cites Jaffe and links resolve", () => {
  const ids = new Set(catalog.map((e) => e.id));
  for (const s of caseSetups) {
    for (const [k] of SETUP_SECTIONS)
      assert.ok(s[k].length > 100, `${s.id}.${k}`);
    // M-17: only the listed setups have no Jaffe section; each of them cites at least two other textbooks.
    if (NO_JAFFE.has(s.id)) {
      assert.equal(s.jaffeSection, "", `${s.id}: no Jaffe section`);
      assert.ok(s.sources.length >= 2, `${s.id}: two sources`);
    } else
      assert.ok(
        s.jaffeSection && s.sources.some((id) => id.startsWith("jaffe6-")),
        `${s.id}: Jaffe source`,
      );
    for (const id of s.sources) assert.ok(sources[id], `${s.id}: ${id}`);
    for (const id of s.related) assert.ok(ids.has(id), `${s.id} → ${id}`);
    const entry = catalog.find((e) => e.id === s.id)!;
    assert.equal(entry.kind, "procedure");
    assert.equal(
      entry.quick.length + entry.learn.length,
      SETUP_SECTIONS.length,
    );
  }
});

test("lap chole setup carries Jaffe 7.7's key numbers", () => {
  const s = caseSetups.find((x) => x.id === "setup-lap-chole")!;
  assert.match(s.procedure, /15 mm Hg/);
  assert.match(s.procedure, /10–12 mm Hg/);
  assert.match(s.room, /cefazolin 2 g/);
  assert.match(s.room, /8–12 mL\/kg\/h/);
  assert.match(s.concerns, /under 12 mm Hg/);
  assert.match(s.postop, /bile leak about 1%/);
});

test("M-06: the old lap-chole card id opens the Jaffe setup instead of a generic card", () => {
  assert.equal(procedureRedirects["lap-chole"], "setup-lap-chole");
  assert.equal(
    catalog.find((e) => e.id === "lap-chole"),
    undefined,
  );
  assert.ok(catalog.find((e) => e.id === "setup-lap-chole"));
});

test("lap appendectomy setup carries Jaffe 7.7's induction, fluids and outcome numbers", () => {
  const s = caseSetups.find((x) => x.id === "setup-lap-appendectomy")!;
  assert.match(s.airway, /succinylcholine 1\.5 mg\/kg/);
  assert.match(s.airway, /rapid-sequence/);
  assert.match(s.room, /3–5 mL\/kg\/h/);
  assert.match(s.maintenance, /without nitrous oxide/);
  assert.match(s.postop, /20–50% with it/);
});

test("fundoplication and Heller setups carry Jaffe 7.7's dilator and procedure facts", () => {
  const f = caseSetups.find((x) => x.id === "setup-lap-fundoplication")!;
  assert.match(f.procedure, /56–60 Fr/);
  assert.match(f.concerns, /stop at once if there is any resistance/);
  assert.match(f.airway, /rapid-sequence/);
  const h = caseSetups.find((x) => x.id === "setup-lap-heller")!;
  assert.match(h.procedure, /5–8 cm/);
  assert.match(h.postop, /more than 15%/);
});

test("laparoscopic hernia setup carries Jaffe 7.7's emergence and discharge facts", () => {
  const s = caseSetups.find((x) => x.id === "setup-lap-inguinal-hernia")!;
  assert.match(s.maintenance, /lidocaine 1 mg\/kg/);
  assert.match(s.room, /3–5 mL\/kg\/h/);
  assert.match(s.postop, /1–2 h in PACU/);
});

test("splenectomy setup carries Jaffe 7.7's platelet timing, vaccines and spleen-size facts", () => {
  const s = caseSetups.find((x) => x.id === "setup-lap-splenectomy")!;
  assert.match(s.maintenance, /after the splenic vessels are ligated/);
  assert.match(s.preop, /2 weeks before/);
  assert.match(s.procedure, /over 30 cm/);
});

test("bowel resection setup carries Jaffe 7.7's times, antibiotics and premedication", () => {
  const s = caseSetups.find((x) => x.id === "setup-lap-bowel-resection")!;
  assert.match(s.procedure, /3–4 h for colon/);
  assert.match(s.procedure, /cefotetan or cefoxitin/);
  assert.match(s.preop, /celecoxib 200 mg/);
  assert.match(s.postop, /1–4 days/);
});

test("perforated ulcer setup carries Jaffe 7.7's shock, conversion and outcome facts", () => {
  const s = caseSetups.find((x) => x.id === "setup-lap-perforated-ulcer")!;
  assert.match(s.preop, /Up to 20% are in shock/);
  assert.match(s.procedure, /Conversion 10–15%/);
  assert.match(s.airway, /rapid-sequence/);
});

test("bariatric setup carries Jaffe's dosing, gastric tube and OSA facts, and both tidal volume sources", () => {
  const s = caseSetups.find((x) => x.id === "setup-lap-bariatric")!;
  assert.match(
    s.airway,
    /propofol 2–2\.5 mg\/kg \(lean weight\) and succinylcholine 1 mg\/kg \(total weight\)/,
  );
  assert.match(
    s.maintenance,
    /withdraw the tube completely before the pouch is stapled/,
  );
  assert.match(
    s.maintenance,
    /10–12 mL\/kg ideal body weight.*6–8 mL\/kg predicted body weight/,
  );
  assert.match(s.postop, /first 72 h/);
  assert.match(s.procedure, /cefoxitin 3 g IV \(2 g under 120 kg\)/);
});

test("adrenalectomy setup carries Jaffe 7.7 and 7.11's pheochromocytoma plan", () => {
  const s = caseSetups.find((x) => x.id === "setup-lap-adrenalectomy")!;
  assert.match(s.preop, /β-blockade only after α-blockade/);
  assert.match(s.maintenance, /nitroprusside 0\.5–3 mcg\/kg\/min/);
  assert.match(s.concerns, /phenylephrine may fail/);
  assert.match(s.postop, /every 1–2 h for 12 h/);
  assert.ok(s.sources.includes("jaffe6-7.11"));
});

test("thyroidectomy setup carries Jaffe 7.11's monitoring, storm and calcium facts", () => {
  const s = caseSetups.find((x) => x.id === "setup-thyroidectomy")!;
  assert.match(
    s.maintenance,
    /avoid further relaxant when the nerve is being monitored/,
  );
  assert.match(s.maintenance, /sodium iodide 1–2\.5 g IV at least 1 h later/);
  assert.match(s.postop, /calcium gluconate IV over 20 min/);
  assert.match(s.concerns, /0\.39%/);
});

test("M-J7.11 setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(g("setup-thyroglossal-cyst").procedure, /Sistrunk/);
  assert.match(
    g("setup-parathyroidectomy").room,
    /avoid calcium-containing fluids/,
  );
  assert.match(
    g("setup-parathyroidectomy").maintenance,
    /acidosis raises ionized calcium/,
  );
  assert.match(
    g("setup-parathyroidectomy").postop,
    /10–20 mL of 10% calcium gluconate over 10 min/,
  );
  assert.match(g("setup-parathyroidectomy").procedure, /falsely low SpO₂/);
  assert.match(g("setup-open-adrenalectomy").room, /10–15 mL\/kg\/h/);
  assert.match(g("setup-open-adrenalectomy").airway, /bradycardia or asystole/);
});

test("M-J7.10 breast setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(g("setup-breast-biopsy").airway, /propofol 25–100 mcg\/kg\/min/);
  assert.match(g("setup-sentinel-node").maintenance, /2–5%/);
  assert.match(g("setup-sentinel-node").concerns, /1 in 2000/);
  assert.match(g("setup-mastectomy").airway, /T1–T6 at 4–5 mL per level/);
  assert.match(g("setup-mastectomy").preop, /550 mg\/m²/);
  assert.match(
    g("setup-mastectomy").maintenance,
    /avoid relaxants during the axillary dissection/,
  );
});

test("M-J7.8 pancreatic setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(g("setup-pancreatitis-drainage").procedure, /300–750 mL/);
  assert.match(
    g("setup-pancreatitis-drainage").airway,
    /etomidate 0\.2–0\.4 mg\/kg IV or ketamine 1–3 mg\/kg IV/,
  );
  assert.match(g("setup-pancreatitis-drainage").concerns, /Mortality 8–30%/);
  assert.match(g("setup-pseudocyst-drainage").concerns, /Bleeding 5–7%/);
  assert.match(g("setup-puestow").concerns, /fails in 25–50%/);
  assert.match(g("setup-pancreatectomy").procedure, /500–1000 mL Child/);
  assert.match(g("setup-pancreatectomy").maintenance, /surge of insulin/);
  assert.match(g("setup-whipple").procedure, /750–1500 mL/);
  assert.match(g("setup-whipple").maintenance, /bupivacaine 0\.125–0\.25%/);
  assert.match(
    g("setup-whipple").maintenance,
    /0\.5 mg\/kg before incision then 0\.2 mg\/kg\/h/,
  );
  assert.match(g("setup-whipple").postop, /Delayed gastric emptying 25%/);
});

test("M-J7.9 peritoneal and hernia setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(g("setup-laparotomy").preop, /bleomycin above 200 mg\/m²/);
  assert.match(g("setup-laparotomy").maintenance, /above 30%/);
  assert.match(
    g("setup-splenectomy").maintenance,
    /after the splenic vessels are ligated/,
  );
  assert.match(g("setup-splenectomy").preop, /Haemophilus influenzae vaccines/);
  assert.match(g("setup-retroperitoneal-tumor").procedure, /300–1000 mL/);
  assert.match(
    g("setup-retroperitoneal-tumor").maintenance,
    /hydromorphone 0\.5–1\.0 mg/,
  );
  assert.match(g("setup-subphrenic-abscess").procedure, /3\.375 g every 6 h/);
  assert.match(g("setup-subphrenic-abscess").preop, /sodium citrate 30 mL/);
  assert.match(
    g("setup-inguinal-hernia").airway,
    /bupivacaine 0\.75% in 8\.25% dextrose 10–15 mg/,
  );
  assert.match(g("setup-inguinal-hernia").maintenance, /deep extubation/);
  assert.match(g("setup-femoral-hernia").concerns, /6–20% if strangulated/);
  assert.match(
    g("setup-incisional-hernia").procedure,
    /3–5% of midline incisions/,
  );
  assert.match(g("setup-dehiscence").concerns, /Mortality 5–10%/);
});

test("M-J7.12 transplant setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(
    g("setup-kidney-transplant").airway,
    /succinylcholine 1 mg\/kg if K⁺ is under 5\.5 mEq\/L/,
  );
  assert.match(g("setup-kidney-transplant").maintenance, /CVP 10–15 mm Hg/);
  assert.match(
    g("setup-kidney-transplant").preop,
    /50 mL of 50% glucose with 10 units regular insulin/,
  );
  assert.match(
    g("setup-kidney-pancreas-transplant").maintenance,
    /under 300 mg\/dL .* not correct to under 150 mg\/dL/,
  );
  assert.match(g("setup-donor-nephrectomy").room, /at least 1\.5 mL\/kg\/h/);
  assert.match(g("setup-graft-nephrectomy").procedure, /200–1000 mL/);
  assert.match(g("setup-liver-transplant").maintenance, /K⁺ under 4\.5 mEq\/L/);
  assert.match(
    g("setup-liver-transplant").maintenance,
    /lean body weight in kg × base deficit/,
  );
  assert.match(
    g("setup-liver-transplant").maintenance,
    /FFP 2 U for R over 15 min/,
  );
  assert.match(g("setup-donor-hepatectomy").procedure, /80–100 U\/kg/);
  assert.match(g("setup-organ-procurement").preop, /MAP over 70 mm Hg/);
  assert.match(g("setup-organ-procurement").airway, /40% or less/);
});

test("M-J7.13 trauma setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(g("setup-trauma-airway").procedure, /within 48–72 h/);
  assert.match(
    g("setup-chest-tube").maintenance,
    /1200–1500 mL, or 250 mL\/h for 4 h/,
  );
  assert.match(g("setup-ed-thoracotomy").concerns, /blunt trauma 98%/);
  assert.match(g("setup-neck-trauma").airway, /Reduce propofol 50–75%/);
  assert.match(g("setup-cardiac-trauma").maintenance, /1\.05–1\.3 mmol\/L/);
  assert.match(g("setup-great-vessel-injury").maintenance, /under 30 min/);
  assert.match(
    g("setup-tracheobronchial-injury").concerns,
    /bronchopleural fistula/,
  );
  assert.match(g("setup-damage-control-laparotomy").procedure, /20 U PRBC/);
  assert.match(g("setup-liver-spleen-trauma").procedure, /2–10 L/);
  assert.match(g("setup-abdominal-vascular-trauma").maintenance, /1–2 mEq\/kg/);
  assert.match(g("setup-pediatric-trauma-access").maintenance, /20 mL\/kg/);
  assert.match(
    g("setup-pediatric-trauma-access").maintenance,
    /blood 10 mL\/kg/,
  );
});

test("M-J7.3 intestinal setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(
    g("setup-duodenotomy").preop,
    /metoclopramide 10 mg IV 1 h before/,
  );
  assert.match(g("setup-open-appendectomy").room, /5–8 mL\/kg\/h/);
  assert.match(g("setup-open-appendectomy").concerns, /2% if perforated/);
  assert.match(
    g("setup-meckel-diverticulum").procedure,
    /100 cm of the ileocecal valve/,
  );
  assert.match(
    g("setup-enterostomy").maintenance,
    /propofol 25–150 mcg\/kg\/min/,
  );
  assert.match(g("setup-continent-ileostomy").procedure, /45 cm/);
  assert.match(g("setup-small-bowel-resection").room, /10–15 mL\/kg\/h/);
  assert.match(g("setup-enterolysis").procedure, /150–500 mL/);
  assert.match(g("setup-enteric-fistula").concerns, /ileus 60–70%/);
});

test("M-J7.2 stomach setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(
    g("setup-gastrectomy").procedure,
    /Pull the gastric tube well back/,
  );
  assert.match(g("setup-gastrectomy").concerns, /0–22%/);
  assert.match(g("setup-perforated-ulcer-open").concerns, /5–15%/);
  assert.match(
    g("setup-open-bariatric").airway,
    /propofol 2–2\.5 mg\/kg lean body weight and succinylcholine 1 mg\/kg total body weight/,
  );
  assert.match(
    g("setup-open-bariatric").procedure,
    /cefazolin 3 g IV \(2 g if under 120 kg\)/,
  );
  assert.match(g("setup-open-bariatric").positioning, /avoid Trendelenburg/);
  assert.match(
    g("setup-gastrostomy").maintenance,
    /propofol 25–150 mcg\/kg\/min/,
  );
});

test("M-J7.4 colorectal setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(g("setup-proctocolectomy").procedure, /presacral venous plexus/);
  assert.match(g("setup-colectomy").maintenance, /hydromorphone 0\.4–0\.8 mg/);
  assert.match(g("setup-colectomy").procedure, /15–20 mm Hg/);
  assert.match(g("setup-stoma-closure").procedure, /ureteral stents/);
  assert.match(g("setup-rectal-prolapse").procedure, /60–90 min/);
  assert.match(
    g("setup-transanal-excision").procedure,
    /0\.25% bupivacaine with 1:200,000 epinephrine/,
  );
  assert.match(g("setup-anal-fistula").airway, /bupivacaine 8–12 mg/);
  assert.match(
    g("setup-hemorrhoidectomy").concerns,
    /Urinary retention 15–30%/,
  );
  assert.match(g("setup-fecal-incontinence").room, /3–5 mL\/kg\/h/);
});

test("M-J7.5 and M-J7.6 hepatic and biliary setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(g("setup-hepatic-resection").maintenance, /at least 12 mm Hg/);
  assert.match(g("setup-hepatic-resection").procedure, /10–14 mm Hg/);
  assert.match(g("setup-hepatorrhaphy").procedure, /48–72 h/);
  assert.match(
    g("setup-open-cholecystectomy").airway,
    /naloxone in 40 mcg increments/,
  );
  assert.match(g("setup-biliary-drainage").maintenance, /Bacteremia/);
  assert.match(g("setup-bile-duct-tumor").procedure, /500–5000 mL/);
  assert.match(g("setup-choledochal-cyst").procedure, /2–4 h/);
});

test("M-J7.1 esophageal setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(g("setup-esophagostomy").procedure, /25–50 mL/);
  assert.match(
    g("setup-esophageal-diverticulum").preop,
    /aspiration \(30–40%\)/,
  );
  assert.match(
    g("setup-esophageal-perforation").procedure,
    /3\.375 g IV every 6 h/,
  );
  assert.match(g("setup-esophagectomy").airway, /tube exchanger/);
  assert.match(
    g("setup-esophagectomy").maintenance,
    /hydromorphone 0\.4–1 mg thoracic/,
  );
  assert.match(g("setup-esophagectomy").postop, /RSBI ≤ 100/);
  assert.match(g("setup-open-fundoplication").procedure, /3–4 cm/);
  assert.match(g("setup-esophagomyotomy").procedure, /at least 1 cm/);
});

test("M-J1.1 vascular neurosurgery setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(
    g("setup-aneurysm-clipping").maintenance,
    /~120% during temporary clipping/,
  );
  assert.match(g("setup-aneurysm-clipping").airway, /fentanyl 7–10 mcg\/kg/);
  assert.match(g("setup-giant-aneurysm").procedure, /under 45 min/);
  assert.match(g("setup-giant-aneurysm").maintenance, /300 U\/kg/);
  assert.match(g("setup-cerebral-embolectomy").maintenance, /MAP 90–110/);
  assert.match(g("setup-avm-resection").procedure, /500–3000 mL/);
  assert.match(g("setup-ec-ic-bypass").maintenance, /PaCO₂ about 40/);
  assert.match(g("setup-ec-ic-bypass").postop, /No scalp blocks/);
});

test("M-J1.1 tumor, awake and trauma craniotomy setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(g("setup-craniotomy-tumor").maintenance, /MAP 90–100 mm Hg/);
  assert.match(g("setup-awake-craniotomy").maintenance, /0\.2–0\.7 mcg\/kg\/h/);
  assert.match(g("setup-awake-craniotomy").maintenance, /propofol 20–30 mg/);
  assert.match(g("setup-skull-tumor").preop, /rarely have raised ICP/);
  assert.match(g("setup-trauma-craniotomy").maintenance, /SBP over 100 mm Hg/);
  assert.match(
    g("setup-trauma-craniotomy").maintenance,
    /Tranexamic acid 1 g over 10 min/,
  );
  assert.match(g("setup-trauma-craniotomy").postop, /5 mg\/kg\/h/);
});

test("M-J1.1 skull-base, pituitary, shunt, Chiari and stereotactic setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(
    g("setup-microvascular-decompression").maintenance,
    /PaCO₂ 25–30/,
  );
  assert.match(g("setup-csf-leak-repair").airway, /pneumocephalus/);
  assert.match(g("setup-transoral-odontoid").procedure, /unstable/);
  assert.match(
    g("setup-transsphenoidal-pituitary").airway,
    /far left of the mouth/,
  );
  assert.match(g("setup-transsphenoidal-pituitary").postop, /1\.005/);
  assert.match(g("setup-csf-shunt").maintenance, /PetCO₂ 35–40/);
  assert.match(
    g("setup-chiari-decompression").maintenance,
    /MAP over 80 mm Hg/,
  );
  assert.match(g("setup-stereotactic-neurosurgery").room, /remove the frame/);
});

test("M-J1.2 functional neurosurgery setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.equal(caseSetups.filter((x) => x.jaffeSection === "1.2").length, 6);
  assert.match(
    g("setup-deep-brain-stimulation").maintenance,
    /stopped 20 min before recording/,
  );
  assert.match(g("setup-deep-brain-stimulation").maintenance, /metoclopramide/);
  assert.match(
    g("setup-spinal-cord-stimulator").maintenance,
    /8–10 mL of 0\.75% bupivacaine/,
  );
  assert.match(
    g("setup-vagus-nerve-stimulator").maintenance,
    /atropine 0\.5 mg/,
  );
  assert.match(
    g("setup-epilepsy-surgery").maintenance,
    /No volatile agents during electrocorticography/,
  );
  assert.match(
    g("setup-spasticity-surgery").maintenance,
    /no muscle relaxation after intubation/,
  );
  assert.match(
    g("setup-trigeminal-rhizotomy").maintenance,
    /Methohexital 0\.5 mg\/kg/,
  );
});

test("M-J1.3 cervical spine setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(g("setup-acdf").concerns, /Recurrent laryngeal nerve palsy 5%/);
  assert.match(g("setup-acdf").maintenance, /MAP above 80 mm Hg/);
  assert.match(g("setup-posterior-c1-c2-fusion").concerns, /4\.1%/);
  assert.match(g("setup-posterior-cervical").concerns, /up to 76%/);
  assert.match(g("setup-odontoid-screw").airway, /rocuronium 0\.5 mg\/kg/);
  assert.match(
    g("setup-cervicothoracic-anterior").airway,
    /one-lung ventilation/,
  );
  assert.match(
    g("setup-acdf").postop,
    /open the wound before trying to intubate/,
  );
});

test("M-J1.3 thoracic and lumbar spine setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.equal(caseSetups.filter((x) => x.jaffeSection === "1.3").length, 11);
  assert.match(g("setup-lumbar-fusion").room, /no more than 40 mL\/kg/);
  assert.match(
    g("setup-combined-spinal-fusion").room,
    /10 mg\/kg then 1 mg\/kg\/h/,
  );
  assert.match(g("setup-combined-spinal-fusion").room, /Hct 24%/);
  assert.match(
    g("setup-anterior-lumbar-spine").concerns,
    /Vascular injury 2–15%/,
  );
  assert.match(g("setup-anterior-thoracic-spine").postop, /over 200 mL\/h/);
  assert.match(
    g("setup-lumbar-fusion").maintenance,
    /phenylephrine up to 0\.4 mcg\/kg\/min/,
  );
  assert.match(g("setup-posterior-thoracic-spine").postop, /under 1 in 1000/);
});

test("M-J1.4 carotid endarterectomy setup carries Jaffe's key facts", () => {
  const g = caseSetups.find((x) => x.id === "setup-carotid-endarterectomy")!;
  assert.equal(g.jaffeSection, "1.4");
  assert.match(g.maintenance, /heparin 100 U\/kg IV/);
  assert.match(g.maintenance, /90–110 mm Hg/);
  assert.match(g.concerns, /1% plain lidocaine/);
  assert.match(g.postop, /MAP 80–100 mm Hg/);
  assert.match(g.room, /no glucose-containing fluids/);
});

test("M-J2.0 ophthalmic MAC setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(g("setup-cataract").airway, /tetracaine 0\.5%/);
  assert.match(g("setup-cataract").airway, /retrobulbar 3–5 mL/);
  assert.match(g("setup-cataract").airway, /peribulbar 6–8 mL/);
  assert.match(g("setup-trabeculectomy").airway, /no Honan balloon/);
  assert.match(
    g("setup-corneal-transplant").concerns,
    /Expulsion of intraocular contents/,
  );
  assert.match(g("setup-ptosis").summary, /sits up/);
  assert.match(g("setup-pterygium").procedure, /37%/);
  assert.match(
    g("setup-cataract").concerns,
    /physostigmine 0\.01–0\.03 mg\/kg/,
  );
});

test("M-J2.0 open globe, orbital and retinal setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.equal(caseSetups.filter((x) => x.jaffeSection === "2.0").length, 13);
  assert.match(g("setup-open-globe").airway, /succinylcholine 1\.5 mg\/kg/);
  assert.match(
    g("setup-open-globe").airway,
    /retrobulbar block is contraindicated/,
  );
  assert.match(g("setup-retinal-surgery").maintenance, /90 days after C₃F₈/);
  assert.match(
    g("setup-retinal-surgery").maintenance,
    /at least 15 min before gas injection/,
  );
  assert.match(g("setup-dcr").procedure, /100–200 mL/);
  assert.match(g("setup-enucleation").maintenance, /brainstem anesthesia/);
});

test("M-J3.0 endoscopy setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(g("setup-microlaryngoscopy").maintenance, /0\.3 or less/);
  assert.match(
    g("setup-microlaryngoscopy").concerns,
    /disconnect the circuit, pull the tube/,
  );
  assert.match(g("setup-panendoscopy").preop, /4\.5 mm/);
  assert.match(g("setup-rigid-bronchoscopy").airway, /3–4 mL of 4% lidocaine/);
  assert.match(g("setup-panendoscopy").maintenance, /orbicularis oculi/);
});

test("M-J3.0 surgical airway, epiglottitis and Zenker setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(
    g("setup-tracheostomy").maintenance,
    /Advance the tube toward the carina/,
  );
  assert.match(g("setup-tracheostomy").postop, /5–7 days/);
  assert.match(g("setup-epiglottitis").airway, /18%/);
  assert.match(
    g("setup-epiglottitis").airway,
    /sevoflurane in 100% O₂ in the sitting position/,
  );
  assert.match(
    g("setup-cricothyrotomy").maintenance,
    /conversion to a tracheostomy/,
  );
  assert.match(g("setup-zenker").procedure, /metronidazole 500 mg/);
});

test("M-J3.0 neck, laryngectomy and tracheal resection setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(g("setup-neck-dissection").maintenance, /MAP 60–70 mm Hg/);
  assert.match(g("setup-neck-dissection").postop, /up to 10%/);
  assert.match(g("setup-laryngectomy").maintenance, /6\.0–7\.0 mm tube/);
  assert.match(g("setup-laryngectomy").airway, /two attempts fail/);
  assert.match(
    g("setup-tracheal-resection").postop,
    /at least one moving vocal fold/,
  );
  assert.equal(caseSetups.filter((x) => x.jaffeSection === "3.0").length, 32);
  assert.match(
    g("setup-tympanomastoidectomy").airway,
    /remifentanil 3–4 mcg\/kg/,
  );
  assert.match(
    g("setup-tympanomastoidectomy").postop,
    /unseat the eardrum graft/,
  );
  assert.match(g("setup-facelift").maintenance, /No muscle relaxants/);
  assert.match(g("setup-rhinoplasty").room, /0\.5–1 mg\/kg/);
  assert.match(g("setup-endoscopic-sinus").procedure, /0\.1 mL of 10%/);
  assert.match(g("setup-endoscopic-sinus").preop, /26%/);
  assert.match(g("setup-parotidectomy").maintenance, /No neuromuscular block/);
  assert.match(g("setup-submandibular-gland").procedure, /20%/);
  assert.match(
    g("setup-transoral-robotic").airway,
    /6\.0 mm microlaryngeal tube/,
  );
  assert.match(g("setup-maxillectomy").maintenance, /trigeminocardiac/);
  assert.match(g("setup-glossectomy").maintenance, /atropine 0\.4 mg/);
  assert.match(g("setup-tonsillectomy").room, /6\.0 mm reinforced tube/);
  assert.match(g("setup-tonsillectomy").postop, /tonsillar position/);
});

test("M-J3.0 neurotology and sleep apnea surgery setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(
    g("setup-acoustic-neuroma").maintenance,
    /no relaxants after intubation/,
  );
  assert.match(
    g("setup-acoustic-neuroma").maintenance,
    /Mannitol 0\.5–1 g\/kg/,
  );
  assert.match(
    g("setup-glomus-jugulare").preop,
    /About 5% secrete catecholamines/,
  );
  assert.match(g("setup-glomus-jugulare").room, /2–4 units/);
  assert.match(
    g("setup-osa-surgery").airway,
    /CPAP at 25° head-up for 3–5 min/,
  );
  assert.match(g("setup-osa-surgery").maintenance, /SBP below 100 mm Hg/);
  assert.match(g("setup-osa-surgery").room, /under 2000 mL for MMO/);
});

test("M-J4.0 dental setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.equal(caseSetups.filter((x) => x.jaffeSection === "4.0").length, 3);
  assert.match(g("setup-oral-surgery").airway, /0\.5–1 mm smaller/);
  assert.match(g("setup-oral-surgery").airway, /4 mL maximum/);
  assert.match(g("setup-tmj-surgery").airway, /Assume a difficult airway/);
  assert.match(g("setup-dental-restoration").postop, /retained pack/);
  assert.match(
    g("setup-dental-restoration").preop,
    /amoxicillin 2 g PO or cefazolin 2 g IV/,
  );
  assert.match(
    g("setup-oral-surgery").maintenance,
    /dexmedetomidine 0\.5 mcg\/kg over 10 min/,
  );
});

test("M-J5.0 VATS and lung resection setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(g("setup-vats").airway, /open the trocars to air for 30–60 s/);
  assert.match(
    g("setup-vats").postop,
    /14-gauge catheter in the 2nd intercostal space/,
  );
  assert.match(g("setup-lung-resection").airway, /bronchus intermedius/);
  assert.match(g("setup-lung-resection").maintenance, /VT 4–6 mL\/kg/);
  assert.match(g("setup-lung-resection").preop, /VO₂ max under 15 mL\/kg\/min/);
  assert.match(g("setup-lung-resection").procedure, /never suction/);
});

test("M-J5.0 chest wall, pectus, thoracoplasty and empyema setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(g("setup-chest-wall-resection").postop, /doxapram/);
  assert.match(g("setup-pectus-repair").maintenance, /fentanyl 10–25 mcg\/kg/);
  assert.match(g("setup-pectus-repair").concerns, /cardiac perforation/);
  assert.match(
    g("setup-empyema-drainage").airway,
    /bronchial lumen in the side opposite the BPF/,
  );
  assert.match(
    g("setup-empyema-drainage").airway,
    /Keep a functioning chest tube unclamped/,
  );
  assert.match(g("setup-thoracoplasty").preop, /Hct under 25%/);
});

test("M-J5.0 tracheal, carinal and tracheobronchoplasty setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(
    g("setup-tracheal-carinal-resection").room,
    /left radial arterial line/,
  );
  assert.match(
    g("setup-tracheal-carinal-resection").maintenance,
    /propofol 25–100 mcg\/kg\/min/,
  );
  assert.match(
    g("setup-tracheal-carinal-resection").postop,
    /immediate reexploration/,
  );
  assert.match(g("setup-tracheobronchoplasty").maintenance, /PEEP 5–10 cm H₂O/);
  assert.ok(
    g("setup-tracheal-resection").related.includes(
      "setup-tracheal-carinal-resection",
    ),
  );
});

test("M-J5.0 bullectomy and LVRS setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(g("setup-bullectomy").airway, /before any positive pressure/);
  assert.match(g("setup-bullectomy").maintenance, /never N₂O/);
  assert.match(g("setup-lvrs").maintenance, /RR 6–10, PaCO₂ 50–70 mm Hg/);
  assert.match(g("setup-lvrs").procedure, /water seal, not suction/);
  assert.match(g("setup-lvrs").preop, /No sedative or opioid premedication/);
});

test("M-J5.0 lung lavage and EBUS setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(g("setup-whole-lung-lavage").airway, /up to 50 cm H₂O/);
  assert.match(
    g("setup-whole-lung-lavage").room,
    /30 cm above the midaxillary line/,
  );
  assert.match(g("setup-whole-lung-lavage").preop, /lavage the left first/);
  assert.match(g("setup-ebus").airway, /8\.5 mm \(women\) or 9\.0 mm \(men\)/);
  assert.match(g("setup-ebus").room, /ECG electrodes away from the sternum/);
});

test("M-J5.0 flexible and interventional bronchoscopy setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(g("setup-flexible-bronchoscopy").airway, /2% lidocaine 2–4 mL/);
  assert.match(g("setup-flexible-bronchoscopy").room, /8\.0 mm or larger/);
  assert.match(
    g("setup-interventional-bronchoscopy").maintenance,
    /FiO₂ under 0\.4/,
  );
  assert.match(
    g("setup-interventional-bronchoscopy").maintenance,
    /up to 20 L\/min/,
  );
  assert.match(
    g("setup-interventional-bronchoscopy").postop,
    /up to 48 h later/,
  );
});

test("M-J5.0 thymectomy, mediastinal mass and mediastinoscopy setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(g("setup-thymectomy").airway, /1\.5–2\.0 mg\/kg/);
  assert.match(
    g("setup-thymectomy").postop,
    /MIF more negative than −25 cm H₂O/,
  );
  assert.match(
    g("setup-thymectomy").maintenance,
    /cisatracurium 20–30 mcg\/kg/,
  );
  assert.match(g("setup-mediastinal-mass").airway, /safe position/);
  assert.match(g("setup-mediastinoscopy").room, /BP cuff on the left arm/);
});

test("M-J6.1 bypass, CABG, LV aneurysm and AVR setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(g("setup-cpb").airway, /heparin 3 mg\/kg/);
  assert.match(g("setup-cpb").maintenance, /flow 1\.2–3 L\/min\/m²/);
  assert.match(g("setup-cpb").postop, /protamine 1–1\.3 mg per 100 U heparin/i);
  assert.match(g("setup-cabg").maintenance, /most sensitive sign/);
  assert.match(g("setup-avr").airway, /avoid sufentanil/);
  assert.match(g("setup-lv-aneurysmectomy").postop, /AV pacing/);
});

test("M-J6.1 mitral and tricuspid setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(g("setup-mitral-valve").preop, /severe under 1\.0 cm²/);
  assert.match(g("setup-mitral-valve").maintenance, /systolic anterior motion/);
  assert.match(g("setup-tricuspid-valve").procedure, /third-degree block 10%/);
  assert.match(
    g("setup-tricuspid-valve").maintenance,
    /milrinone 0\.375–0\.75 mcg\/kg\/min/,
  );
});

test("M-J6.1 myectomy, pacemaker and pericardiectomy setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(g("setup-septal-myectomy").airway, /avoid ketamine/);
  assert.match(
    g("setup-pacemaker-insertion").room,
    /isoproterenol 10–100 ng\/kg\/min/,
  );
  assert.match(
    g("setup-pacemaker-insertion").maintenance,
    /avoid hyperventilation/,
  );
  assert.match(
    g("setup-pericardiectomy").airway,
    /keep spontaneous ventilation until drained/,
  );
  assert.match(g("setup-pericardiectomy").preop, /SBP under 100 mm Hg/);
  assert.equal(caseSetups.filter((x) => x.jaffeSection === "6.1").length, 9);
});

test("M-J6.2 minimally invasive cardiac setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(
    g("setup-opcab").maintenance,
    /Heparin before coronary occlusion/,
  );
  assert.match(g("setup-port-access-cabg").maintenance, /heparin 70 U\/kg/);
  assert.match(
    g("setup-port-access-mitral").room,
    /9 Fr for the endopulmonary vent/,
  );
  assert.match(g("setup-tavr").maintenance, /MAP over 75 mm Hg/);
  assert.match(g("setup-tavr").preop, /18–29 mm/);
  assert.equal(caseSetups.filter((x) => x.jaffeSection === "6.2").length, 4);
});

test("M-J6.3 thoracic aortic setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(g("setup-aortic-dissection").airway, /SBP 105–115/);
  assert.match(g("setup-aortic-dissection").room, /6–8 units/);
  assert.match(
    g("setup-thoracic-aortic-aneurysm").maintenance,
    /clamp time under 30 min/,
  );
  assert.match(
    g("setup-thoracic-aortic-aneurysm").maintenance,
    /release over 1–2 min/,
  );
});

test("M-J6.3 endovascular, thoracoabdominal and abdominal aortic setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(
    g("setup-endovascular-aortic").maintenance,
    /MAP to 50–60 mm Hg/,
  );
  assert.match(g("setup-endovascular-aortic").postop, /MAP 90–100 mm Hg/);
  assert.match(
    g("setup-thoracoabdominal-aneurysm").procedure,
    /under 60–75 min/,
  );
  assert.match(
    g("setup-thoracoabdominal-aneurysm").maintenance,
    /better than −5/,
  );
  assert.match(
    g("setup-abdominal-aorta").maintenance,
    /MAP about 20% above baseline/,
  );
  assert.match(g("setup-abdominal-aorta").preop, /SBP 90–100 mm Hg/);
});

test("M-J6.3 peripheral vascular setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(g("setup-infrainguinal-bypass").airway, /target T8–T10/);
  assert.match(
    g("setup-infrainguinal-bypass").airway,
    /no vasoconstrictor in diabetics/,
  );
  assert.match(g("setup-arterial-embolectomy").procedure, /within 4–6 h/);
  assert.match(
    g("setup-venous-thrombectomy").airway,
    /positive pressure ventilation may reduce pulmonary embolism/,
  );
});

test("M-J6.3 portal hypertension, access and venous setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(
    g("setup-portosystemic-shunt").room,
    /no esophageal temperature probe/,
  );
  assert.match(g("setup-portal-devascularization").procedure, /1000–2000 mL/);
  assert.match(g("setup-av-fistula").airway, /K⁺ under 5\.5 mEq\/L/);
  assert.match(g("setup-varicose-veins").airway, /up to 10 mg\/kg/);
  assert.equal(caseSetups.filter((x) => x.jaffeSection === "6.3").length, 14);
});

test("M-J6.4 transplant setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(g("setup-heart-transplant").maintenance, /HR 100–120/);
  assert.match(
    g("setup-heart-transplant").airway,
    /Epinephrine 0\.05–0\.10 mcg\/kg\/min/,
  );
  assert.match(g("setup-lung-transplant").preop, /PaO₂ under 45 mm Hg/);
  assert.match(g("setup-lung-transplant").maintenance, /FiO₂ 0\.3–0\.5/);
  assert.match(g("setup-heart-lung-transplant").airway, /no N₂O/);
  assert.equal(caseSetups.filter((x) => x.jaffeSection === "6.4").length, 3);
});

test("M-J8.1 gynecologic oncology setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(
    g("setup-ovarian-cancer-staging").maintenance,
    /10–15 mL\/kg\/h/,
  );
  assert.match(g("setup-ovarian-second-look").preop, /39%/);
  assert.match(g("setup-molar-evacuation").maintenance, /under 1 MAC/);
  assert.match(
    g("setup-pelvic-exenteration").maintenance,
    /ionized calcium and potassium/,
  );
  assert.match(g("setup-cervical-conization").room, /0\.3 or less/);
  assert.equal(caseSetups.filter((x) => x.jaffeSection === "8.1").length, 10);
});

test("M-J8.2 gynecology setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(
    g("setup-hysteroscopy").summary,
    /500 mL of hypotonic or 1000 mL of isotonic/,
  );
  assert.match(
    g("setup-dilation-curettage").maintenance,
    /glycopyrrolate 0\.1–0\.2 mg/,
  );
  assert.match(g("setup-oocyte-retrieval").postop, /fresh embryo transfer/);
  assert.match(g("setup-ectopic-pregnancy").airway, /ketamine 1–2 mg\/kg/);
  assert.match(g("setup-pelvic-laparotomy").maintenance, /vasopressin/);
});

test("M-J8.2 prolapse and incontinence setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(g("setup-prolapse-repair").maintenance, /enterocele reduction/);
  assert.match(
    g("setup-stress-incontinence").airway,
    /T4 for abdominal or combined/,
  );
  assert.equal(caseSetups.filter((x) => x.jaffeSection === "8.2").length, 10);
});

test("M-J8.3 obstetric setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(g("setup-cesarean").airway, /11–12 mg/);
  assert.match(g("setup-cesarean").airway, /phenylephrine 25–50 mcg\/min/);
  assert.match(g("setup-postpartum-hemorrhage").maintenance, /6:4:1/);
  assert.match(
    g("setup-uterine-inversion").maintenance,
    /do not give oxytocin before replacement/,
  );
  assert.match(g("setup-retained-placenta").summary, /NTG 100 mcg IV/);
  assert.equal(caseSetups.filter((x) => x.jaffeSection === "8.3").length, 8);
});

test("M-J8.4 laparoscopic gynecology setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(g("setup-lap-adnexal").airway, /Rapid sequence induction/);
  assert.match(g("setup-lap-adnexal").preop, /cross-match 2 units/);
  assert.match(g("setup-lap-myomectomy").maintenance, /cardiac arrest/);
  assert.match(
    g("setup-lap-endometriosis").airway,
    /double-lumen tube or bronchial blocker/,
  );
  assert.match(
    g("setup-lap-hysterectomy").maintenance,
    /atropine 0\.5 mg or glycopyrrolate 0\.2–0\.4 mg/,
  );
  assert.match(
    g("setup-lap-sacrocolpopexy").procedure,
    /middle sacral vessels/,
  );
  assert.equal(caseSetups.filter((x) => x.jaffeSection === "8.4").length, 5);
});

test("M-J9.0 urology setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(g("setup-turp").airway, /bupivacaine 12 mg in 7\.5% dextrose/);
  assert.match(g("setup-turp").maintenance, /3% saline 100 mL over 1–2 h/);
  assert.match(g("setup-cystoscopy").airway, /no succinylcholine/);
  assert.match(g("setup-cystoscopy").maintenance, /above T10/);
  assert.match(g("setup-open-prostatectomy").preop, /4 U for over 80 g/);
  assert.match(g("setup-nephrectomy").maintenance, /Mannitol 0\.5 g\/kg/);
  assert.match(g("setup-cystectomy").airway, /T4 sensory level/);
  assert.match(g("setup-robotic-prostatectomy").maintenance, /right mainstem/);
  assert.equal(caseSetups.filter((x) => x.jaffeSection === "9.0").length, 16);
});

test("M-J10.1 hand surgery setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(
    g("setup-carpal-tunnel-release").airway,
    /0\.5% lidocaine 40–50 mL/,
  );
  assert.match(g("setup-darrach").maintenance, /at least 25 min/);
  assert.match(g("setup-darrach").preop, /cricoarytenoid/);
  assert.match(
    g("setup-dupuytren-fasciectomy").airway,
    /Bier block is not suitable/,
  );
  assert.match(g("setup-replantation").airway, /rapid sequence induction/);
  assert.match(g("setup-ganglion-excision").procedure, /Allen test/);
  assert.equal(caseSetups.filter((x) => x.jaffeSection === "10.1").length, 13);
});

test("M-J10.2 shoulder and arm setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(
    g("setup-rotator-cuff-repair").airway,
    /0\.5% bupivacaine or ropivacaine 20 mL/,
  );
  assert.match(
    g("setup-shoulder-arthroscopy").maintenance,
    /MAP under 80 mm Hg/,
  );
  assert.match(g("setup-shoulder-arthroplasty").maintenance, /cement/);
  assert.match(g("setup-brachial-plexus-surgery").airway, /GETA is preferred/);
  assert.match(g("setup-arm-surgery").airway, /intercostobrachial/);
  assert.equal(caseSetups.filter((x) => x.jaffeSection === "10.2").length, 7);
});

test("M-J10.3 spine setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(g("setup-lateral-lumbar-interbody-fusion").airway, /sugammadex/);
  assert.match(
    g("setup-anterior-thoracolumbar-reconstruction").maintenance,
    /over 80 mm Hg in older patients/,
  );
  assert.match(
    g("setup-anterior-thoracolumbar-reconstruction").maintenance,
    /0\.05 mcg\/kg\/min/,
  );
  assert.match(g("setup-microdiscectomy").airway, /fentanyl 10 mcg/);
  assert.equal(caseSetups.filter((x) => x.jaffeSection === "10.3").length, 4);
});

test("M-J10.4 hip, pelvis and femur setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(
    g("setup-total-hip-arthroplasty").maintenance,
    /epinephrine 10–100 mcg/,
  );
  assert.match(g("setup-total-hip-arthroplasty").airway, /12\.5–15 mg/);
  assert.match(g("setup-pelvic-ring-orif").preop, /70 mL\/kg/);
  assert.match(g("setup-pelvic-ring-orif").maintenance, /not under 60 mm Hg/);
  assert.match(g("setup-hip-fracture").airway, /T8 with a tourniquet/);
  assert.match(g("setup-femoral-im-nail").maintenance, /1\.5–2 h/);
  assert.equal(caseSetups.filter((x) => x.jaffeSection === "10.4").length, 15);
});

test("M-J10.5 knee setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(g("setup-total-knee-arthroplasty").airway, /0\.2% at 10 mL\/h/);
  assert.match(
    g("setup-total-knee-arthroplasty").maintenance,
    /30 min reperfusion/,
  );
  assert.match(g("setup-total-knee-arthroplasty").maintenance, /3–5 min/);
  assert.match(g("setup-knee-arthrodesis").preop, /target 40%/);
  assert.doesNotMatch(g("setup-total-knee-arthroplasty").postop, /0\.0125%/);
  assert.equal(caseSetups.filter((x) => x.jaffeSection === "10.5").length, 8);
});

test("M-J10.6 lower leg, ankle and foot setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(g("setup-ankle-orif").airway, /T8 with a tourniquet/);
  assert.match(g("setup-below-knee-amputation").preop, /FFP 5–10 mL\/kg/);
  assert.match(g("setup-leg-fasciotomy").maintenance, /mannitol 0\.25 g\/kg/);
  assert.match(g("setup-thigh-fasciotomy").preop, /0\.02–0\.25 mcg\/kg\/min/);
  assert.doesNotMatch(g("setup-above-knee-amputation").airway, /5% lidocaine/);
  assert.equal(caseSetups.filter((x) => x.jaffeSection === "10.6").length, 19);
});

test("M-J11.1 facial cosmetic setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(g("setup-facelift").procedure, /5–7 times/);
  assert.match(g("setup-facelift").postop, /rule out hematoma/);
  assert.match(g("setup-blepharoplasty").maintenance, /atropine 0\.5 mg/);
  assert.match(g("setup-rhinoplasty").maintenance, /throat pack/);
  assert.match(g("setup-facial-laser-resurfacing").room, /2 cm/);
  for (const id of [
    "setup-facelift",
    "setup-blepharoplasty",
    "setup-rhinoplasty",
  ]) {
    assert.ok(g(id).sources.includes("jaffe6-3.0"));
    assert.ok(g(id).sources.includes("jaffe6-11.1"));
  }
  assert.equal(caseSetups.filter((x) => x.jaffeSection === "11.1").length, 2);
});

test("M-J11.2 nonfacial aesthetic setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(g("setup-liposuction").maintenance, /55 mg\/kg/);
  assert.match(g("setup-liposuction").procedure, /at least 10 min/);
  assert.match(g("setup-abdominoplasty").preop, /sodium citrate 0\.3 M 30 mL/);
  assert.doesNotMatch(g("setup-abdominoplasty").preop, /ranitidine/i);
  assert.match(
    g("setup-breast-reduction").procedure,
    /no ketorolac in the first 24 h/,
  );
  assert.equal(caseSetups.filter((x) => x.jaffeSection === "11.2").length, 7);
});

test("M-J11.3 craniofacial setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(g("setup-facial-fracture").airway, /submental intubation/);
  assert.match(
    g("setup-facial-fracture").preop,
    /Basilar skull fracture rules out nasal tubes/,
  );
  assert.match(g("setup-facial-fracture").room, /1 g bolus plus 1 g/);
  assert.match(g("setup-lefort-osteotomy").room, /1500–2000 mL/);
  assert.match(g("setup-mandibular-osteotomy").maintenance, /wire cutters/);
  assert.equal(caseSetups.filter((x) => x.jaffeSection === "11.3").length, 3);
});

test("M-J11.4 functional restoration setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(g("setup-free-flap").maintenance, /Hct 30–35%/);
  assert.match(g("setup-free-flap").room, /no femoral lines with rectus flaps/);
  assert.match(
    g("setup-breast-reconstruction").maintenance,
    /Avoid N₂O during abdominal closure/,
  );
  assert.match(
    g("setup-pressure-sore-reconstruction").maintenance,
    /clevidipine/,
  );
  assert.match(g("setup-extremity-scalp-replantation").procedure, /about 4 h/);
  assert.equal(caseSetups.filter((x) => x.jaffeSection === "11.4").length, 5);
});

test("M-J11.5 burn excision setup carries Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  const b = g("setup-burn-excision-grafting");
  assert.match(b.preop, /4 mL\/kg\/%TBSA/);
  assert.match(b.airway, /No succinylcholine after the first 24 h/);
  assert.doesNotMatch(b.airway, /vecuronium \(?1\.5 mg\/kg/);
  assert.match(b.procedure, /core 35°C or 10 U/);
  assert.equal(caseSetups.filter((x) => x.jaffeSection === "11.5").length, 1);
});

test("M-J12.1 pediatric neurosurgery setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(
    g("setup-craniosynostosis").maintenance,
    /PEEP is not recommended/,
  );
  assert.match(g("setup-myelomeningocele").room, /D10 ¼ NS/);
  assert.match(g("setup-tethered-cord").procedure, /30 cm H₂O/);
  assert.match(g("setup-neuroendoscopy").airway, /1\.5–3\.5 mg\/kg/);
  assert.match(g("setup-pediatric-avm").maintenance, /within 10%/);
  for (const id of [
    "setup-craniosynostosis",
    "setup-myelomeningocele",
    "setup-pediatric-avm",
  ]) {
    assert.doesNotMatch(g(id).postop, /0\.25–0\.05/);
  }
  assert.equal(caseSetups.filter((x) => x.jaffeSection === "12.1").length, 6);
});

test("M-J12.2 pediatric ophthalmic setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(g("setup-strabismus").procedure, /at least 20 min/);
  assert.match(g("setup-strabismus").maintenance, /0\.01–0\.02 mg\/kg/);
  assert.match(g("setup-pediatric-vitrectomy").airway, /1–2 mg\/kg/);
  assert.match(g("setup-rop-laser").preop, /52–60 weeks/);
  for (const id of [
    "setup-strabismus",
    "setup-rop-laser",
    "setup-pediatric-vitrectomy",
  ]) {
    const all = Object.values(g(id)).join(" ");
    assert.doesNotMatch(all, /1\.02 mg\/kg/);
  }
  assert.equal(caseSetups.filter((x) => x.jaffeSection === "12.2").length, 3);
});

test("M-J12.3 pediatric otolaryngology setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(
    g("setup-airway-foreign-body").maintenance,
    /pushing a foreign body further|foreign body further/,
  );
  assert.match(g("setup-pediatric-laryngoscopy").airway, /max 2 mg\/kg/);
  assert.match(g("setup-laryngotracheal-reconstruction").airway, /2\.5 mm/);
  assert.match(g("setup-tonsillectomy").postop, /never codeine/);
  assert.match(g("setup-myringotomy").maintenance, /2–4 mg\/kg IM/);
  for (const id of [
    "setup-tonsillectomy",
    "setup-myringotomy",
    "setup-tracheostomy",
  ]) {
    assert.ok(g(id).sources.includes("jaffe6-12.3"));
  }
  assert.equal(caseSetups.filter((x) => x.jaffeSection === "12.3").length, 6);
});

test("M-J12.4 pediatric cardiac setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(g("setup-asd-repair").maintenance, /1 mg per 100 U/);
  assert.match(g("setup-avsd-repair").preop, /atlantoaxial instability \(20%/);
  assert.match(g("setup-vsd-repair").maintenance, /more than 10% above/);
  assert.match(g("setup-pda-ligation").room, /preductal/);
  assert.match(
    g("setup-coarctation-repair").concerns,
    /cross-clamp over 30 min/,
  );
  assert.match(g("setup-tetralogy-repair").maintenance, /esmolol 50 mcg\/kg/);
  assert.match(g("setup-tapvc-repair").airway, /rarely tolerated/);
  assert.match(
    g("setup-tga-arterial-switch").preop,
    /0\.01–0\.05 mcg\/kg\/min/,
  );
  assert.match(g("setup-truncus-repair").airway, /20 mm Hg/);
  assert.match(g("setup-bt-shunt-pa-band").procedure, /80–85%/);
  assert.match(g("setup-fontan").procedure, /2–4%/);
  assert.match(g("setup-norwood").maintenance, /PaO₂ 30–50 mm Hg/);
  assert.doesNotMatch(g("setup-norwood").postop, /2–7 h/);
  assert.equal(caseSetups.filter((x) => x.jaffeSection === "12.4").length, 14);
});

test("M-J12.5 pediatric general surgery setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(g("setup-pediatric-neck-mass").maintenance, /2\.5 mg\/kg/);
  assert.match(g("setup-esophageal-foreign-body").procedure, /2–5%/);
  assert.match(g("setup-pediatric-achalasia").preop, /2 days/);
  assert.match(g("setup-tef-repair").airway, /1 cm below the fistula/);
  assert.match(g("setup-neonatal-lung-resection").airway, /Fogarty/);
  for (const id of [
    "setup-pectus-repair",
    "setup-empyema-drainage",
    "setup-mediastinal-mass",
  ]) {
    assert.ok(g(id).sources.includes("jaffe6-12.5"));
  }
  const all = caseSetups
    .filter((x) => x.sources.includes("jaffe6-12.5"))
    .map((x) => Object.values(x).join(" "))
    .join(" ");
  assert.doesNotMatch(all, /0\.05–0\.1 mcg\/kg/);
  assert.match(g("setup-cdh-repair").maintenance, /PIP under 30 cm H₂O/);
  assert.match(g("setup-pyloromyotomy").preop, /plasma Cl over 100 mEq\/L/);
  assert.match(
    g("setup-pediatric-abdominal-tumor").maintenance,
    /SNP 0\.5–2\.0 mcg\/kg\/min/,
  );
  assert.match(g("setup-nec-laparotomy").maintenance, /× 0\.3/);
  assert.match(g("setup-kasai").maintenance, /0\.3 mg\/kg\/h/);
  assert.match(g("setup-abdominal-wall-defect").maintenance, /over 20 mm Hg/);
  assert.doesNotMatch(g("setup-cdh-repair").postop, /mcg\/kg\/min/);
  assert.doesNotMatch(g("setup-esophageal-replacement").preop, /ranitidine/);
  assert.doesNotMatch(g("setup-pyloromyotomy").preop, /hyperkalemic/);
  assert.ok(g("setup-choledochal-cyst").sources.includes("jaffe6-12.5"));
  assert.match(g("setup-pediatric-hernia").postop, /44 weeks/);
  assert.match(g("setup-sacrococcygeal-teratoma").procedure, /20–80 mL\/kg/);
  assert.match(g("setup-anorectoplasty").maintenance, /Hip flexion/);
  assert.doesNotMatch(g("setup-anorectoplasty").postop, /1–2 mg\/kg/);
  assert.match(g("setup-exit-procedure").room, /65–75%/);
  assert.ok(g("setup-lap-bariatric").sources.includes("jaffe6-12.5"));
  assert.doesNotMatch(
    g("setup-lap-bariatric").maintenance,
    /0\.5–1 mcg\/kg\/min/,
  );
  assert.equal(caseSetups.filter((x) => x.jaffeSection === "12.5").length, 18);
});

test("M-J12.6 pediatric urology setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(g("setup-pediatric-renal-surgery").preop, /under 6 mEq\/L/);
  assert.match(g("setup-orchiopexy").airway, /0\.1 mL\/kg test dose/);
  assert.match(g("setup-orchiopexy").maintenance, /3 mg\/kg IM/);
  assert.match(g("setup-hypospadias").procedure, /3–5 more minutes/);
  assert.match(g("setup-pediatric-robotic-urology").procedure, /12–16 mm Hg/);
  const all = caseSetups
    .filter((x) => x.sources.includes("jaffe6-12.6"))
    .map((x) => Object.values(x).join(" "))
    .join(" ");
  assert.doesNotMatch(all, /30 mcg\/kg/);
  assert.equal(caseSetups.filter((x) => x.jaffeSection === "12.6").length, 9);
});

test("M-J12.7 pediatric orthopedic setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(g("setup-supracondylar-pinning").room, /bupivacaine 2\.5 \(3\)/);
  assert.match(g("setup-bone-cyst-injection").procedure, /air embolism/);
  assert.match(g("setup-pollicization").procedure, /max 120 min/);
  const all = caseSetups
    .filter((x) => x.sources.includes("jaffe6-12.7"))
    .map((x) => Object.values(x).join(" "))
    .join(" ");
  assert.doesNotMatch(all, /30 mcg\/kg/);
  assert.match(g("setup-pediatric-spinal-fusion").procedure, /1200–3000 mL/);
  assert.ok(g("setup-pediatric-spinal-fusion").sources.includes("jaffe6-1.3"));
  assert.match(g("setup-hip-open-reduction").maintenance, /last radiograph/);
  assert.match(
    g("setup-adductor-psoas-release").maintenance,
    /max 0\.5 mg\/kg\/h/,
  );
  assert.match(g("setup-epidermolysis-bullosa").preop, /ketamine 3\.5 mg\/kg/);
  assert.doesNotMatch(
    g("setup-epidermolysis-bullosa").maintenance,
    /mg\/kg\/h with remifentanil|0\.05–0\.1 mcg\/kg\/h/,
  );
  assert.ok(g("setup-patellar-realignment").sources.includes("jaffe6-12.7"));
  assert.ok(g("setup-foot-tendon-transfer").sources.includes("jaffe6-12.7"));
  assert.equal(caseSetups.filter((x) => x.jaffeSection === "12.7").length, 20);
});

test("M-J12.8 craniofacial setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(g("setup-palatoplasty").procedure, /30%/);
  assert.match(g("setup-cleft-lip-repair").summary, /rule of 10s/);
  assert.match(
    g("setup-craniofacial-advancement").maintenance,
    /MAP 50–60 mm Hg/,
  );
  assert.match(
    g("setup-craniosynostosis").maintenance,
    /50 mg\/kg then 5 mg\/kg\/h/,
  );
  assert.ok(g("setup-craniosynostosis").sources.includes("jaffe6-12.8"));
  assert.ok(g("setup-otoplasty").sources.includes("jaffe6-3.0"));
  assert.equal(caseSetups.filter((x) => x.jaffeSection === "12.8").length, 7);
});

test("M-J12.9 pediatric transplant setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(
    g("setup-pediatric-kidney-transplant").maintenance,
    /5–10 mL\/kg\/h/,
  );
  assert.match(
    g("setup-pediatric-liver-transplant").maintenance,
    /hydrocortisone 20 mg\/kg/,
  );
  assert.doesNotMatch(
    g("setup-pediatric-kidney-transplant").maintenance,
    /0\.5 mg\/kg/,
  );
  assert.doesNotMatch(
    g("setup-pediatric-liver-transplant").maintenance,
    /1 mcg\/kg\)|bicarbonate 1 mcg/,
  );
  assert.equal(caseSetups.filter((x) => x.jaffeSection === "12.9").length, 2);
});

test("M-J13.1 adult non-OR setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(g("setup-ect").airway, /0\.8–1 mg\/kg/);
  assert.match(g("setup-neurointerventional").maintenance, /250–350 s/);
  assert.match(g("setup-tcar").summary, /250–300 s/);
  assert.match(g("setup-cardioversion").procedure, /150–200 J/);
  assert.doesNotMatch(g("setup-ect").preop, /ranitidine/);
  assert.match(g("setup-tips").procedure, /6–12 mm Hg/);
  assert.match(g("setup-ercp").procedure, /0\.25–2 mg/);
  assert.match(g("setup-lead-extraction").summary, /sternotomy/);
  assert.match(g("setup-thermal-ablation").procedure, /400 cm²/);
  assert.match(g("setup-ire").summary, /complete neuromuscular blockade/);
  assert.match(g("setup-imaging-anesthesia").room, /130 dB/);
  assert.match(g("setup-airway-stent").maintenance, /5–6 mg\/kg/);
  assert.equal(caseSetups.filter((x) => x.jaffeSection === "13.1").length, 15);
});

test("M-J13.2 pediatric non-OR setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(g("setup-pediatric-radiation-therapy").airway, /2–4 mg\/kg/);
  assert.match(g("setup-pediatric-cardiac-cath").maintenance, /under 175 s/);
  assert.match(
    g("setup-pediatric-oncology-procedures").postop,
    /never give it rectally/,
  );
  assert.ok(g("setup-epidermolysis-bullosa").sources.includes("jaffe6-13.2"));
  assert.doesNotMatch(
    g("setup-pediatric-cardiac-cath").maintenance,
    /0\.5 mg to/,
  );
  assert.equal(caseSetups.filter((x) => x.jaffeSection === "13.2").length, 6);
});

test("M-J14.0 office-based setups carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(
    g("setup-office-based-anesthesia").postop,
    /No driving for 24 h|no driving for 24 h/,
  );
  assert.match(
    g("setup-office-dental-rehabilitation").preop,
    /ketamine 2 mg\/kg/,
  );
  assert.doesNotMatch(
    g("setup-office-dental-rehabilitation").preop,
    /glycopyrrolate 0\.1 mg\/kg/,
  );
  assert.ok(
    g("setup-facial-laser-resurfacing").sources.includes("jaffe6-14.0"),
  );
  assert.equal(caseSetups.filter((x) => x.jaffeSection === "14.0").length, 3);
});

test("M-J15.0 emergency procedure cards carry Jaffe's key facts", () => {
  const g = (id: string) => caseSetups.find((x) => x.id === id)!;
  assert.match(g("setup-emergency-cricothyrotomy").procedure, /12–15 cm/);
  assert.match(g("setup-emergency-pericardiocentesis").summary, /2\.5 cm/);
  assert.match(g("setup-emergency-thoracostomy").preop, /auto-PEEP/);
  assert.match(g("setup-emergency-intraosseous").procedure, /three of/);
  assert.equal(caseSetups.filter((x) => x.jaffeSection === "15.0").length, 4);
});

test("M-17: the labor epidural setup carries Chestnut 23 and M&M 41's doses and matches the Labor epidural template", () => {
  const s = caseSetups.find((x) => x.id === "setup-labor-epidural")!;
  assert.deepEqual(s.sources, ["chestnut6-ch23", "mm7-ch41"]);
  const all = SETUP_SECTIONS.map(([k]) => s[k]).join(" ");
  for (const fact of [
    "bupivacaine 0.0625–0.125%",
    "ropivacaine 0.08–0.2%",
    "fentanyl 50–100 mcg",
    "5–15 mL in 5 mL increments",
    "every 2–3 min for 15–20 min",
    "fentanyl 1.5–3 mcg/mL",
    "PIEB 5–10 mL every 30–60 min",
    "10–15 min lockout",
    "bupivacaine 1.25–2.5 mg",
    "HR up 20–30 beats/min",
    "T10–S4",
    "nalbuphine 2.5–5 mg",
    "blood patch (10–20 mL)",
  ])
    assert.ok(all.includes(fact), fact);
  const entry = catalog.find((e) => e.id === s.id)!;
  assert.ok(
    !entry.aliases?.some((a) => a.startsWith("Jaffe")),
    "no Jaffe alias",
  );
  assert.deepEqual(findProcedure("Labor epidural")?.setupIds, [s.id]);
  // The generated checklist splits concerns at top-level commas: each treatment stays with its problem.
  const watch = checklistFor(s.id)!.phases.find(
    (p) => p.phase === "Watch for",
  )!;
  assert.equal(watch.items.length, 9);
  assert.ok(watch.items[0].text.includes("phenylephrine or ephedrine 5–10 mg"));
});

test("M-16: the adult EGD and colonoscopy setup carries M&M 44 and Barash 32-33's facts, and EGD MAC finds it", () => {
  const s = caseSetups.find((x) => x.id === "setup-gi-endoscopy")!;
  assert.deepEqual(s.sources, ["mm7-ch44", "barash9-ch32", "barash9-ch33"]);
  const all = SETUP_SECTIONS.map(([k]) => s[k]).join(" ");
  for (const fact of [
    "10–30 min",
    "at least 90% oxygen",
    "capnography for every depth from moderate sedation to GA",
    "bite block",
    "benzocaine",
    "48–80 min",
    "prone or semiprone",
    "at least 3 h",
  ])
    assert.ok(all.includes(fact), fact);
  // An adult (12 or older) gets this page; with no age both GI endoscopy pages are offered.
  assert.deepEqual(findProcedure("EGD MAC", false)?.setupIds, [s.id]);
  assert.deepEqual(findProcedure("screening colonoscopy", false)?.setupIds, [
    s.id,
  ]);
  assert.ok(findProcedure("EGD MAC")?.setupIds.includes(s.id));
  // A child's EGD keeps the pediatric page.
  assert.deepEqual(findProcedure("EGD", true)?.setupIds, [
    "setup-pediatric-gi-endoscopy",
  ]);
});
