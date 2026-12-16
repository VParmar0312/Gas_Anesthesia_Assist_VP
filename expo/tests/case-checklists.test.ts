/** M-06, M-07, M-08: case checklists on setup pages, from owner feedback on 6 Dec 2026. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { caseSetups } from "../content/caseSetups";
import {
  checklistFor,
  clauses,
  curatedChecklists,
  listItems,
  shortCite,
} from "../content/caseChecklists";
import { sources } from "../content/sources";
import { catalog, procedureRedirects } from "../content/catalog";

const GENERIC = [
  "Discussed primary and rescue plans",
  "Confirmed equipment and access",
  "Reviewed relevant medications and references",
  "Agreed on handoff and postoperative destination",
  "Clarify urgency, airway concerns",
];

test("every setup page has a case checklist of at least 6 items drawn from its own text", () => {
  const thin: string[] = [];
  for (const s of caseSetups) {
    const c = checklistFor(s.id)!;
    const n = c.phases.reduce((k, p) => k + p.items.length, 0);
    if (n < 6) thin.push(`${s.id}: ${n}`);
  }
  assert.deepEqual(thin, []);
});

test("no checklist and no library page carries the old generic items", () => {
  for (const s of caseSetups)
    for (const p of checklistFor(s.id)!.phases)
      for (const it of p.items)
        for (const g of GENERIC)
          assert.ok(!it.text.includes(g), `${s.id}: ${g}`);
  const page = readFileSync(
    join(__dirname, "..", "app", "library", "[id].tsx"),
    "utf8",
  );
  for (const g of GENERIC) assert.ok(!page.includes(g), g);
});

test("M-06: the six September cards are gone and their ids open real setups", () => {
  assert.equal(Object.keys(procedureRedirects).length, 6);
  for (const [from, to] of Object.entries(procedureRedirects)) {
    assert.equal(
      catalog.find((e) => e.id === from),
      undefined,
      from,
    );
    assert.ok(
      caseSetups.some((s) => s.id === to),
      to,
    );
  }
});

test("curated checklists: every item cites at least one registered source", () => {
  for (const c of curatedChecklists)
    for (const p of c.phases)
      for (const it of p.items) {
        assert.ok(it.sources.length > 0, it.text);
        for (const id of it.sources)
          assert.ok(sources[id], `${c.setupId}: unknown source ${id}`);
      }
});

test("curated checklists: a number in an item cited to Jaffe alone appears in that Jaffe setup", () => {
  for (const c of curatedChecklists) {
    const s = caseSetups.find((x) => x.id === c.setupId)!;
    const jaffe = [
      s.preop,
      s.room,
      s.airway,
      s.maintenance,
      s.postop,
      s.concerns,
    ].join(" ");
    for (const p of c.phases)
      for (const it of p.items)
        if (it.sources.every((x) => x.startsWith("jaffe")))
          for (const num of it.text.match(/\d+(?:[.–]\d+)*/g) ?? [])
            assert.ok(
              jaffe.includes(num),
              `${c.setupId}: "${num}" in "${it.text}"`,
            );
  }
});

test("cesarean checklist carries the case-specific details the owner asked for", () => {
  const c = checklistFor("setup-cesarean")!;
  assert.equal(c.curated, true);
  const all = c.phases.flatMap((p) => p.items.map((i) => i.text)).join("\n");
  for (const must of [
    /bilateral T4/,
    /bupivacaine 0\.75% 11–12 mg/,
    /morphine 0\.1–0\.15 mg/,
    /1–2 unit bolus, then about 0\.13–0\.25 units\/min titrated to uterine tone; more after labor oxytocin/,
    /cefazolin 2 g/,
    /azithromycin 500 mg/,
    /sodium citrate 0\.3 M 30 mL/,
    /methylergonovine 0\.2 mg IM \(relatively contraindicated in hypertension, preeclampsia/,
    /hourly for 12 h then every 2 h for 12 h/,
    /6\.0 mm/,
  ])
    assert.match(all, must);
  assert.ok(c.phases.length >= 5);
});

test("source differences are shown, each naming at least two sources", () => {
  const c = checklistFor("setup-cesarean")!;
  assert.ok(c.differences.length >= 4);
  for (const d of c.differences)
    assert.ok(new Set(d.sources).size >= 2, d.topic);
  assert.ok(c.differences.some((d) => d.topic === "Tranexamic acid"));
});

test("clauses and list items never split inside parentheses", () => {
  assert.deepEqual(
    clauses(
      "IV 16–18 gauge (more for hemorrhage; two lines); warmer. Arterial line.",
    ),
    [
      "IV 16–18 gauge (more for hemorrhage; two lines)",
      "Warmer",
      "Arterial line",
    ],
  );
  assert.deepEqual(
    listItems("hypotension, failed intubation (rare, but fatal), and VTE."),
    ["Hypotension", "Failed intubation (rare, but fatal)", "VTE"],
  );
  assert.deepEqual(clauses("Dose 0.5 mg. Next."), ["Dose 0.5 mg", "Next"]);
});

test("short citations read as book, edition and chapter", () => {
  assert.equal(shortCite("jaffe6-8.3"), "Jaffe 6e 8.3");
  assert.equal(shortCite("chestnut6-ch26-prep"), "Chestnut 6e ch 26");
  assert.equal(shortCite("mm7-ch41"), "M&M 7e ch 41");
  assert.equal(shortCite("hadzic2-ch33e"), "Hadzic 2e ch 33E");
});

test("lap chole checklist carries the laparoscopy-specific details (Jaffe 7.7, Barash 9e ch 44)", () => {
  const c = checklistFor("setup-lap-chole")!;
  assert.equal(c.curated, true);
  const all = c.phases.flatMap((p) => p.items.map((i) => i.text)).join("\n");
  for (const must of [
    /Orogastric tube/,
    /12–15 mm Hg, never above 15/,
    /vagal bradycardia/,
    /CO₂ embolism\. Stop insufflation/,
    /capnothorax/,
    /check the tube after every change/,
    /Cefazolin 2 g/,
    /aprepitant 40 mg/,
  ])
    assert.match(all, must);
  assert.equal(c.differences[0].topic, "Insufflation pressure");
});

test("TKA checklist carries tourniquet, tranexamic acid and block details (Jaffe 10.5, Hadzic 2e ch 33E)", () => {
  const c = checklistFor("setup-total-knee-arthroplasty")!;
  assert.equal(c.curated, true);
  const all = c.phases.flatMap((p) => p.items.map((i) => i.text)).join("\n");
  for (const must of [
    /Tranexamic acid 10–15 mg\/kg/,
    /100 mm Hg above systolic, at most 2 h/,
    /5–10 mL\/kg crystalloid/,
    /quadriceps strength before the patient walks/,
    /peroneal nerve palsy/,
    /12\.5–15 mg with morphine about 0\.1 mg \(more adds nausea, not analgesia\)/,
  ])
    assert.match(all, must);
  assert.equal(c.differences[0].topic, "Adductor canal volume");
});

test("M-08: total hip arthroplasty checklist reads Jaffe 10.4 with Hadzic's two hip blocks and shows where they differ", () => {
  const c = checklistFor("setup-total-hip-arthroplasty")!;
  assert.equal(c.curated, true);
  const items = c.phases.flatMap((p) => p.items);
  assert.equal(items.length, 27);
  const all = items.map((i) => i.text).join("\n");
  for (const must of [
    /cementing/i,
    /fascia iliaca/i,
    /lumbar plexus/i,
    /obturator/i,
    /sciatic/i,
    /beanbag/i,
  ])
    assert.match(all, must);
  const cited = new Set(items.flatMap((i) => i.sources));
  for (const id of ["jaffe6-10.4", "hadzic2-ch33b", "hadzic2-ch39"])
    assert.ok(cited.has(id), id);
  assert.deepEqual(
    c.differences.map((d) => d.topic),
    [
      "Gabapentin before surgery",
      "Intrathecal morphine dose",
      "Fascia iliaca volume",
      "Which block for the hip",
      "Epidural bupivacaine strength",
    ],
  );
  // V-D52g: the epidural strength is a difference with M&M ch 48's 0.0625–0.125% adopted.
  const epidural = c.differences.find((d) => d.topic === "Epidural bupivacaine strength")!;
  assert.match(epidural.adopted!.text, /0\.0625–0\.125%/);
  for (const id of ["lit-berti1998", "lit-murdoch2002"]) assert.ok(epidural.adopted!.sources.includes(id), id);
  // The postoperative table's 0.0125% epidural bupivacaine looks misprinted (TESTFLIGHT-REVIEW 130): not copied into an item.
  assert.ok(!/0\.0125/.test(all));
});

test("M-08: hip fracture checklist reads Jaffe 10.4 and 10.6, M&M ch 38 and Hadzic 33B and shows where they differ", () => {
  const c = checklistFor("setup-hip-fracture")!;
  assert.equal(c.curated, true);
  const items = c.phases.flatMap((p) => p.items);
  assert.equal(items.length, 29);
  const all = items.map((i) => i.text).join("\n");
  for (const must of [
    /hemoconcentration/,
    /Extracapsular/,
    /hypobaric or isobaric/,
    /fascia iliaca/i,
    /obturator/,
    /cementing/,
    /72 h/,
    /INR 1\.5 or lower/,
    /TIA, stroke, MI or arrhythmia/,
  ])
    assert.match(all, must);
  const cited = new Set(items.flatMap((i) => i.sources));
  for (const id of ["jaffe6-10.4", "jaffe6-10.6", "mm7-ch38", "hadzic2-ch33b"])
    assert.ok(cited.has(id), id);
  assert.deepEqual(
    c.differences.map((d) => d.topic),
    [
      "Mortality",
      "Regional or general anesthesia",
      "Continuous fascia iliaca block",
      "Fascia iliaca volume",
      "Intrathecal morphine dose",
    ],
  );
  for (const it of items) assert.ok(it.text.split(/\s+/).length <= 40, it.text);
});

test("M-08: craniotomy for tumor checklist reads Jaffe 1.1 with M&M ch 27 and shows where they differ", () => {
  const c = checklistFor("setup-craniotomy-tumor")!;
  assert.equal(c.curated, true);
  const items = c.phases.flatMap((p) => p.items);
  assert.equal(items.length, 35);
  const all = items.map((i) => i.text).join("\n");
  for (const must of [
    /external auditory meatus/,
    /Cushing triad/,
    /awake fiberoptic/,
    /Venous air embolism/,
    /brainstem injury/,
    /300–315 mOsm\/L/,
    /90–100 mm Hg/,
    /0\.2 MAC/,
  ])
    assert.match(all, must);
  const cited = new Set(items.flatMap((i) => i.sources));
  for (const id of ["jaffe6-1.1", "mm7-ch27"]) assert.ok(cited.has(id), id);
  assert.deepEqual(
    c.differences.map((d) => d.topic),
    ["PaCO₂ target", "Mannitol dose", "Head elevation", "Nitrous oxide", "Esmolol at intubation"],
  );
  // V-D52g: the esmolol dose is a difference with M&M ch 14's mg/kg bolus adopted.
  const esmolol = c.differences.find((d) => d.topic === "Esmolol at intubation")!;
  assert.match(esmolol.adopted!.text, /0\.2–0\.5 mg\/kg IV/);
  assert.ok(esmolol.adopted!.sources.includes("lit-figueredo2001"));
  // M&M prints the esmolol intubation dose as 0.5–1.0 mcg/kg (TESTFLIGHT-REVIEW 134): not copied into an item.
  assert.ok(!/mcg\/kg[^.;]*esmolol|esmolol[^.;]*mcg\/kg/.test(all));
  for (const it of items) assert.ok(it.text.split(/\s+/).length <= 40, it.text);
});

test("M-08: CABG checklist reads Jaffe 6.1 with M&M ch 22 and shows where they differ", () => {
  const c = checklistFor("setup-cabg")!;
  assert.equal(c.curated, true);
  const items = c.phases.flatMap((p) => p.items);
  assert.equal(items.length, 46);
  const all = items.map((i) => i.text).join("\n");
  for (const must of [
    /one vasoconstrictor and one vasodilator infusion/,
    /Heparin 3 mg\/kg \(about 300 U\/kg\)/,
    /antithrombin III/,
    /MAP about 70 or SBP under 100 mm Hg/,
    /pull the PA catheter back 4–5 cm/,
    /core at least 36 °C/,
    /Protamine about 1 mg per 100 U heparin \(more adds bleeding\)/,
    /250–300 mL\/h/,
  ])
    assert.match(all, must);
  const cited = new Set(items.flatMap((i) => i.sources));
  for (const id of ["jaffe6-6.1", "mm7-ch22"]) assert.ok(cited.has(id), id);
  assert.deepEqual(
    c.differences.map((d) => d.topic),
    [
      "Bypass flow and pressure",
      "Heparin and ACT",
      "Hematocrit",
      "Temperature to wean",
      "Systolic pressure after bypass",
      "Protamine",
      "PA catheter on bypass",
    ],
  );
  // M&M's high-dose opioid technique (fentanyl 50–100 mcg/kg) is described as historical: not copied.
  assert.ok(!/50–100 mcg\/kg/.test(all));
  for (const it of items) assert.ok(it.text.split(/\s+/).length <= 40, it.text);
});

test("M-08: VATS checklist reads Jaffe 5.0 with M&M ch 25 and shows where they differ", () => {
  const c = checklistFor("setup-vats")!;
  assert.equal(c.curated, true);
  const items = c.phases.flatMap((p) => p.items);
  assert.equal(items.length, 40);
  const all = items.map((i) => i.text).join("\n");
  for (const must of [
    /tube exchanger/,
    /about 29 cm at the teeth/,
    /inflate \(4–8 mL\)/,
    /trocars open to air for 30–60 s/,
    /plateau under 25 and peak under 35 cm H₂O/,
    /pneumothorax on the ventilated side/,
    /1:200,000 epinephrine 0\.5 mL\/kg/,
    /over 200 mL\/h/,
  ])
    assert.match(all, must);
  const cited = new Set(items.flatMap((i) => i.sources));
  for (const id of ["jaffe6-5.0", "mm7-ch25"]) assert.ok(cited.has(id), id);
  assert.deepEqual(
    c.differences.map((d) => d.topic),
    [
      "Oxygen during one-lung ventilation",
      "Venous access",
      "Regional analgesia",
    ],
  );
  for (const it of items) assert.ok(it.text.split(/\s+/).length <= 40, it.text);
});

test("M-08: tonsillectomy checklist reads Jaffe 3.0 and 12.3 with M&M ch 42 and shows where they differ", () => {
  const c = checklistFor("setup-tonsillectomy")!;
  assert.equal(c.curated, true);
  const items = c.phases.flatMap((p) => p.items);
  assert.equal(items.length, 32);
  const all = items.map((i) => i.text).join("\n");
  for (const must of [
    /6\.0 mm reinforced tube/,
    /before and after every gag placement or move/,
    /inhalational induction without relaxant/,
    /tonsillar position/,
    /restore volume first unless the airway is threatened/,
    /never codeine/,
    /FiO₂ 30% or less/,
  ])
    assert.match(all, must);
  const cited = new Set(items.flatMap((i) => i.sources));
  for (const id of ["jaffe6-3.0", "jaffe6-12.3", "mm7-ch42"])
    assert.ok(cited.has(id), id);
  assert.deepEqual(
    c.differences.map((d) => d.topic),
    [
      "Induction with obstruction",
      "Awake or deep extubation",
      "Overnight admission",
      "Recent URI",
      "Tube or LMA",
    ],
  );
  for (const it of items) assert.ok(it.text.split(/\s+/).length <= 40, it.text);
});

test("M-08a: carotid endarterectomy checklist reads Jaffe 1.4 with M&M ch 22 and shows where they differ", () => {
  const c = checklistFor("setup-carotid-endarterectomy")!;
  assert.equal(c.curated, true);
  const items = c.phases.flatMap((p) => p.items);
  assert.equal(items.length, 32);
  const all = items.map((i) => i.text).join("\n");
  for (const must of [
    /both arms and use the higher arm/,
    /never test by compressing the carotid/,
    /transducer at the tragus/,
    /about 90–110 mm Hg during clamping/,
    /Record total occlusion time/,
    /MAP 80–100 mm Hg/,
    /denervated carotid body/,
  ])
    assert.match(all, must);
  const cited = new Set(items.flatMap((i) => i.sources));
  for (const id of ["jaffe6-1.4", "mm7-ch22"]) assert.ok(cited.has(id), id);
  assert.deepEqual(
    c.differences.map((d) => d.topic),
    [
      "Heparin dose",
      "Stump pressure",
      "Cervical plexus block",
      "Carotid sinus bradycardia",
      "Indications and risk",
    ],
  );
  for (const it of items) assert.ok(it.text.split(/\s+/).length <= 40, it.text);
});

test("M-08a: lumbar fusion checklist reads Jaffe 1.3 with M&M ch 27 and 45 and shows where they differ", () => {
  const c = checklistFor("setup-lumbar-fusion")!;
  assert.equal(c.curated, true);
  const items = c.phases.flatMap((p) => p.items);
  assert.equal(items.length, 31);
  const all = items.map((i) => i.text).join("\n");
  for (const must of [
    /no more than 40 mL\/kg in prone cases/,
    /succinylcholine only/,
    /Record baseline potentials before turning prone/,
    /Abdomen free/,
    /vascular injury until proved otherwise/,
    /under 1 in 1000/,
  ])
    assert.match(all, must);
  const cited = new Set(items.flatMap((i) => i.sources));
  for (const id of ["jaffe6-1.3", "mm7-ch27"]) assert.ok(cited.has(id), id);
  assert.deepEqual(
    c.differences.map((d) => d.topic),
    [
      "Blood pressure goal",
      "Visual loss risk factors",
      "Testing the cord",
      "Spinal anesthesia",
    ],
  );
  for (const it of items) assert.ok(it.text.split(/\s+/).length <= 40, it.text);
});

test("M-08a: TURP checklist reads Jaffe 9.0 with M&M ch 32 and shows where they differ", () => {
  const c = checklistFor("setup-turp")!;
  assert.equal(c.curated, true);
  const items = c.phases.flatMap((p) => p.items);
  assert.equal(items.length, 33);
  const all = items.map((i) => i.text).join("\n");
  for (const must of [
    /Record baseline mental status/,
    /Spinal to T9/,
    /Warm the irrigant/,
    /suspect bladder perforation/,
    /below 120 mmol\/L/,
    /3% saline/,
    /take a BP at once/,
  ])
    assert.match(all, must);
  const cited = new Set(items.flatMap((i) => i.sources));
  for (const id of ["jaffe6-9.0", "mm7-ch32"]) assert.ok(cited.has(id), id);
  assert.deepEqual(
    c.differences.map((d) => d.topic),
    [
      "Sensory level",
      "Spinal or epidural",
      "Blood for the case",
      "Blood loss",
      "How often TURP syndrome occurs",
      "Regional or general",
    ],
  );
  for (const it of items) assert.ok(it.text.split(/\s+/).length <= 40, it.text);
});

test("M-08a: pediatric hernia checklist reads Jaffe 12.5 with M&M ch 42 and shows where they differ", () => {
  const c = checklistFor("setup-pediatric-hernia")!;
  assert.equal(c.curated, true);
  const items = c.phases.flatMap((p) => p.items);
  assert.equal(items.length, 30);
  const all = items.map((i) => i.text).join("\n");
  for (const must of [
    /postconceptual age/,
    /10 cm H₂O PEEP/,
    /saline \(not air\)/,
    /about 2 MAC at incision/,
    /does not replace monitoring/,
  ])
    assert.match(all, must);
  const cited = new Set(items.flatMap((i) => i.sources));
  for (const id of ["jaffe6-12.5", "mm7-ch42"]) assert.ok(cited.has(id), id);
  assert.deepEqual(
    c.differences.map((d) => d.topic),
    [
      "Apnea age and monitoring",
      "Caudal volume",
      "Block for one side",
      "Spinal without GA",
    ],
  );
  for (const it of items) assert.ok(it.text.split(/\s+/).length <= 40, it.text);
});

test("M-08a: colectomy checklist reads Jaffe 7.4 with M&M ch 48 and shows where they differ", () => {
  const c = checklistFor("setup-colectomy")!;
  assert.equal(c.curated, true);
  const items = c.phases.flatMap((p) => p.items);
  assert.equal(items.length, 34);
  const all = items.map((i) => i.text).join("\n");
  for (const must of [
    /rapid sequence with cricoid pressure/,
    /clear fluids up to 2 h before/,
    /No nitrous oxide/,
    /IV lidocaine 100 mg/,
    /keep an NG only for obstruction/,
  ])
    assert.match(all, must);
  const cited = new Set(items.flatMap((i) => i.sources));
  for (const id of ["jaffe6-7.4", "mm7-ch48"]) assert.ok(cited.has(id), id);
  assert.deepEqual(
    c.differences.map((d) => d.topic),
    [
      "Thoracic epidural",
      "NSAIDs and the anastomosis",
      "Chewing gum",
      "Fluids",
    ],
  );
  for (const it of items) assert.ok(it.text.split(/\s+/).length <= 40, it.text);
});

test("M-08a: laparoscopic hysterectomy checklist reads Jaffe 8.4 with Barash ch 44 and shows where they differ", () => {
  const c = checklistFor("setup-lap-hysterectomy")!;
  assert.equal(c.curated, true);
  const items = c.phases.flatMap((p) => p.items);
  assert.equal(items.length, 32);
  const all = items.map((i) => i.text).join("\n");
  for (const must of [
    /empty the stomach before the first trocar/,
    /endobronchial/,
    /tension capnothorax/,
    /undock the robotic arms/,
    /Shoulder pain/,
  ])
    assert.match(all, must);
  const cited = new Set(items.flatMap((i) => i.sources));
  for (const id of ["jaffe6-8.4", "barash9-ch44"]) assert.ok(cited.has(id), id);
  assert.deepEqual(
    c.differences.map((d) => d.topic),
    ["Insufflation pressure", "Preventing bradycardia", "Anesthetic and PONV"],
  );
  for (const it of items) assert.ok(it.text.split(/\s+/).length <= 40, it.text);
});

test("M-08b: cystoscopy checklist reads Jaffe 9.0 with M&M ch 32 and shows where they differ", () => {
  const c = checklistFor("setup-cystoscopy")!;
  assert.equal(c.curated, true);
  const items = c.phases.flatMap((p) => p.items);
  assert.equal(items.length, 25);
  const all = items.map((i) => i.text).join("\n");
  for (const must of [
    /autonomic hyperreflexia/,
    /No succinylcholine in paraplegic/,
    /transient neurologic symptoms/,
    /take a BP at once/,
  ])
    assert.match(all, must);
  const cited = new Set(items.flatMap((i) => i.sources));
  for (const id of ["jaffe6-9.0", "mm7-ch32"]) assert.ok(cited.has(id), id);
  assert.deepEqual(
    c.differences.map((d) => d.topic),
    ["Block level", "Spinal or epidural", "Who needs more than topical"],
  );
  for (const it of items) assert.ok(it.text.split(/\s+/).length <= 40, it.text);
});

test("M-08b: hysterectomy checklist reads Jaffe 8.2 with M&M ch 48 and 32 and shows where they differ", () => {
  const c = checklistFor("setup-gyn-hysterectomy")!;
  assert.equal(c.curated, true);
  const items = c.phases.flatMap((p) => p.items);
  assert.equal(items.length, 28);
  const all = items.map((i) => i.text).join("\n");
  for (const must of [
    /to T4–T6 with a pencil-point needle/,
    /vagal bradycardia/,
    /thoracic epidural/,
    /vasopressin injected/,
  ])
    assert.match(all, must);
  const cited = new Set(items.flatMap((i) => i.sources));
  for (const id of ["jaffe6-8.2", "mm7-ch48", "mm7-ch32"])
    assert.ok(cited.has(id), id);
  assert.deepEqual(
    c.differences.map((d) => d.topic),
    ["Which epidural", "Gabapentin"],
  );
  for (const it of items) assert.ok(it.text.split(/\s+/).length <= 40, it.text);
});

test("M-08b: bariatric checklist reads Jaffe 7.7 with Barash ch 45 and shows where they differ", () => {
  const c = checklistFor("setup-lap-bariatric")!;
  assert.equal(c.curated, true);
  const items = c.phases.flatMap((p) => p.items);
  assert.equal(items.length, 31);
  const all = items.map((i) => i.text).join("\n");
  for (const must of [
    /ear is level with the sternum/,
    /three attempts/,
    /before the pouch is stapled/,
    /first 72 h/,
  ])
    assert.match(all, must);
  const cited = new Set(items.flatMap((i) => i.sources));
  for (const id of ["jaffe6-7.7", "barash9-ch45"]) assert.ok(cited.has(id), id);
  assert.deepEqual(
    c.differences.map((d) => d.topic),
    ["Rapid sequence", "Tidal volume"],
  );
  for (const it of items) assert.ok(it.text.split(/\s+/).length <= 40, it.text);
});

test("M-08b: shoulder arthroplasty checklist reads Jaffe 10.2 with M&M ch 38 and shows where they differ", () => {
  const c = checklistFor("setup-shoulder-arthroplasty")!;
  assert.equal(c.curated, true);
  const items = c.phases.flatMap((p) => p.items);
  assert.equal(items.length, 31);
  const all = items.map((i) => i.text).join("\n");
  for (const must of [
    /hemidiaphragmatic paralysis is inevitable/,
    /never the calf/,
    /bone cement implantation syndrome/,
    /sling and swathe/,
  ])
    assert.match(all, must);
  const cited = new Set(items.flatMap((i) => i.sources));
  for (const id of ["jaffe6-10.2", "mm7-ch38"]) assert.ok(cited.has(id), id);
  assert.deepEqual(
    c.differences.map((d) => d.topic),
    ["Block choice", "Lowering blood pressure"],
  );
  for (const it of items) assert.ok(it.text.split(/\s+/).length <= 40, it.text);
});

test("M-08b: ureteroscopy checklist reads Jaffe 9.0 with M&M ch 32 and shows where they differ", () => {
  const c = checklistFor("setup-ureteroscopy")!;
  assert.equal(c.curated, true);
  const items = c.phases.flatMap((p) => p.items);
  assert.equal(items.length, 20);
  const all = items.map((i) => i.text).join("\n");
  for (const must of [
    /up to T8/,
    /Ureteral perforation/,
    /autonomic hyperreflexia/,
  ])
    assert.match(all, must);
  const cited = new Set(items.flatMap((i) => i.sources));
  for (const id of ["jaffe6-9.0", "mm7-ch32"]) assert.ok(cited.has(id), id);
  assert.deepEqual(
    c.differences.map((d) => d.topic),
    ["Block level", "Spinal or epidural"],
  );
  for (const it of items) assert.ok(it.text.split(/\s+/).length <= 40, it.text);
});

test("M-08b: cataract checklist reads Jaffe 2.0 with M&M ch 36 and shows where they differ", () => {
  const c = checklistFor("setup-cataract")!;
  assert.equal(c.curated, true);
  const items = c.phases.flatMap((p) => p.items);
  assert.equal(items.length, 25);
  const all = items.map((i) => i.text).join("\n");
  for (const must of [
    /FiO₂ under 0.3/,
    /apnea within 20 min/,
    /Oculocardiac reflex/,
    /No retrobulbar block with anticoagulation/,
  ])
    assert.match(all, must);
  const cited = new Set(items.flatMap((i) => i.sources));
  for (const id of ["jaffe6-2.0", "mm7-ch36"]) assert.ok(cited.has(id), id);
  assert.deepEqual(
    c.differences.map((d) => d.topic),
    ["Retrobulbar volume", "Peribulbar technique", "Topical regimen"],
  );
  for (const it of items) assert.ok(it.text.split(/\s+/).length <= 40, it.text);
});

test("M-08b: retinal surgery checklist reads Jaffe 2.0 with M&M ch 36 and shows where they differ", () => {
  const c = checklistFor("setup-retinal-surgery")!;
  assert.equal(c.curated, true);
  const items = c.phases.flatMap((p) => p.items);
  assert.equal(items.length, 25);
  const all = items.map((i) => i.text).join("\n");
  for (const must of [
    /Stop N₂O at least 15 min before/,
    /central retinal artery occlusion/,
    /no N₂O at any later anesthetic/,
  ])
    assert.match(all, must);
  const cited = new Set(items.flatMap((i) => i.sources));
  for (const id of ["jaffe6-2.0", "mm7-ch36"]) assert.ok(cited.has(id), id);
  assert.deepEqual(
    c.differences.map((d) => d.topic),
    ["N₂O after gas injection"],
  );
  for (const it of items) assert.ok(it.text.split(/\s+/).length <= 40, it.text);
});

test("M-08c: laparoscopic appendectomy checklist reads Jaffe 7.7 with Barash ch 44 and M&M ch 41", () => {
  const c = checklistFor("setup-lap-appendectomy")!;
  assert.equal(c.curated, true);
  const items = c.phases.flatMap((p) => p.items);
  assert.equal(items.length, 32);
  const all = items.map((i) => i.text).join("\n");
  for (const must of [
    /treat as a full stomach/,
    /Rapid sequence/,
    /From 24 weeks: fetal heart rate and uterine activity/,
    /CO₂ embolism/,
  ])
    assert.match(all, must);
  const cited = new Set(items.flatMap((i) => i.sources));
  for (const id of ["jaffe6-7.7", "barash9-ch44", "mm7-ch41"])
    assert.ok(cited.has(id), id);
  assert.deepEqual(
    c.differences.map((d) => d.topic),
    ["Nitrous oxide", "Truncal blocks"],
  );
  for (const it of items) assert.ok(it.text.split(/\s+/).length <= 40, it.text);
});

test("M-08c: inguinal hernia checklist reads Jaffe 7.9 with M&M ch 45 and 46 and shows where they differ", () => {
  const c = checklistFor("setup-inguinal-hernia")!;
  assert.equal(c.curated, true);
  const items = c.phases.flatMap((p) => p.items);
  assert.equal(items.length, 22);
  const all = items.map((i) => i.text).join("\n");
  for (const must of [
    /Spinal to T4–T6/,
    /deep extubation/,
    /not peritoneal traction/,
    /Urinary retention/,
  ])
    assert.match(all, must);
  const cited = new Set(items.flatMap((i) => i.sources));
  for (const id of ["jaffe6-7.9", "mm7-ch45", "mm7-ch46"])
    assert.ok(cited.has(id), id);
  assert.deepEqual(
    c.differences.map((d) => d.topic),
    ["Block for a local technique"],
  );
  for (const it of items) assert.ok(it.text.split(/\s+/).length <= 40, it.text);
});

test("M-08c: thyroidectomy checklist reads Jaffe 7.11 with M&M ch 35 and shows where they differ", () => {
  const c = checklistFor("setup-thyroidectomy")!;
  assert.equal(c.curated, true);
  const items = c.phases.flatMap((p) => p.items);
  assert.equal(items.length, 27);
  const all = items.map((i) => i.text).join("\n");
  for (const must of [
    /only when euthyroid/,
    /open the wound and evacuate the clot/,
    /Hypocalcemia \(3–5%\)/,
    /mimic MH/,
  ])
    assert.match(all, must);
  const cited = new Set(items.flatMap((i) => i.sources));
  for (const id of ["jaffe6-7.11", "mm7-ch35"]) assert.ok(cited.has(id), id);
  assert.deepEqual(
    c.differences.map((d) => d.topic),
    ["Thyroid storm drugs", "Checking the cords"],
  );
  for (const it of items) assert.ok(it.text.split(/\s+/).length <= 40, it.text);
});

test("M-18 (D-52): adopted views on checklist differences are sourced, and their number only grows", () => {
  const all = curatedChecklists.flatMap((c) => c.differences);
  // Literature-based views only; book-based views (M-18a) have their own test below.
  const adopted = all.filter((d) => d.adopted && d.adopted.basis !== "book");
  // Ratchet: raise this floor as batches land; the target is every difference (81 on 8 Dec 2026).
  assert.ok(adopted.length >= 72, `adopted ${adopted.length}`);
  for (const d of adopted) {
    const a = d.adopted!;
    assert.ok(a.text.length > 0 && a.why.length > 0, d.topic);
    // The adopted view names one of the books that differ, and every citation is registered.
    assert.ok(
      a.sources.some((s) => d.sources.includes(s)),
      `${d.topic}: adopted view cites neither book`,
    );
    for (const s of a.sources)
      assert.ok(sources[s], `${d.topic}: ${s} not registered`);
    // At least one piece of literature beyond the textbooks supports the choice.
    assert.ok(
      a.sources.some(
        (s) => s.startsWith("lit-") && /doi\.org|pubmed/.test(sources[s].url),
      ),
      d.topic,
    );
    for (const t of [a.text, a.why]) assert.ok(t.split(/\s+/).length <= 45, t);
  }
});

test("M-18a (D-52): where no literature settles a difference, Gas follows the more specialized book and says so", () => {
  const all = curatedChecklists.flatMap((c) => c.differences);
  const book = all.filter((d) => d.adopted?.basis === "book");
  // Ratchet: 18 on 10 Dec 2026 (Jaffe for procedure items, Chestnut for obstetrics).
  assert.ok(book.length >= 18, `book-based ${book.length}`);
  for (const d of book) {
    const a = d.adopted!;
    // Cites only the book it follows, which is one of the books that differ.
    assert.equal(a.sources.length, 1, d.topic);
    assert.ok(d.sources.includes(a.sources[0]), `${d.topic}: adopted book is not one of the books that differ`);
    assert.ok(sources[a.sources[0]], `${d.topic}: ${a.sources[0]} not registered`);
    // Says plainly that no literature settles it and names the book; the text says which book it follows.
    assert.match(a.why, /^No trial/, d.topic);
    assert.match(a.why, /Gas follows (Jaffe|Chestnut)/, d.topic);
    assert.match(a.text, /as (Jaffe|Chestnut) gives/, d.topic);
    for (const t of [a.text, a.why]) assert.ok(t.split(/\s+/).length <= 45, t);
  }
  // Every difference is either adopted (literature or book) or one of the few left for an attending.
  const open = all.filter((d) => !d.adopted).map((d) => d.topic);
  assert.ok(open.length <= 5, `open: ${open.join(", ")}`);
});

test("M-08c: knee arthroscopy checklist reads Jaffe 10.5 with Barash ch 51 and shows where they differ", () => {
  const c = checklistFor("setup-knee-arthroscopy")!;
  assert.equal(c.curated, true);
  const items = c.phases.flatMap((p) => p.items);
  assert.equal(items.length, 17);
  const all = items.map((i) => i.text).join("\n");
  for (const must of [
    /foot of the table dropped so the knee hangs flexed/,
    /lidocaine causes transient neurologic symptoms/,
    /Hemarthrosis in 5–20%/,
    /surgeon injects local anesthetic into the joint/,
  ])
    assert.match(all, must);
  const cited = new Set(items.flatMap((i) => i.sources));
  for (const id of ["jaffe6-10.5", "barash9-ch51"])
    assert.ok(cited.has(id), id);
  assert.deepEqual(
    c.differences.map((d) => d.topic),
    ["Spinal drug for an outpatient knee"],
  );
  assert.match(
    c.differences[0].adopted!.text,
    /chloroprocaine 1%, about 28–40 mg/,
  );
  for (const it of items) assert.ok(it.text.split(/\s+/).length <= 40, it.text);
});

test("M-08c: ACL reconstruction checklist reads Jaffe 10.5 with Barash ch 51 and shows where they differ", () => {
  const c = checklistFor("setup-acl-reconstruction")!;
  assert.equal(c.curated, true);
  const items = c.phases.flatMap((p) => p.items);
  assert.equal(items.length, 17);
  const all = items.map((i) => i.text).join("\n");
  for (const must of [
    /a nerve block alone is not enough/,
    /Adductor canal block for analgesia/,
    /femoral block can hide it/,
    /Blood loss about 100 mL/,
  ])
    assert.match(all, must);
  const cited = new Set(items.flatMap((i) => i.sources));
  for (const id of ["jaffe6-10.5", "barash9-ch51"])
    assert.ok(cited.has(id), id);
  assert.deepEqual(
    c.differences.map((d) => d.topic),
    ["Femoral or adductor canal block"],
  );
  for (const it of items) assert.ok(it.text.split(/\s+/).length <= 40, it.text);
});

test("M-08c: GI endoscopy checklist reads Barash ch 32 and 33 with M&M ch 44 and shows where they differ", () => {
  const c = checklistFor("setup-gi-endoscopy")!;
  assert.equal(c.curated, true);
  const items = c.phases.flatMap((p) => p.items);
  assert.equal(items.length, 17);
  const all = items.map((i) => i.text).join("\n");
  for (const must of [
    /Capnography for every depth from moderate sedation to GA/,
    /benzocaine blunts the gag reflex but may raise aspiration risk/,
    /methemoglobinemia/,
    /at least 3 h of observation/,
  ])
    assert.match(all, must);
  const cited = new Set(items.flatMap((i) => i.sources));
  for (const id of ["barash9-ch32", "barash9-ch33", "mm7-ch44"])
    assert.ok(cited.has(id), id);
  assert.deepEqual(
    c.differences.map((d) => d.topic),
    ["Who gives propofol for endoscopy"],
  );
  for (const it of items) assert.ok(it.text.split(/\s+/).length <= 40, it.text);
});

test("M-08c: ERCP checklist reads Jaffe 13.1 with Barash ch 33 and shows where they differ", () => {
  const c = checklistFor("setup-ercp")!;
  assert.equal(c.curated, true);
  const items = c.phases.flatMap((p) => p.items);
  assert.equal(items.length, 18);
  const all = items.map((i) => i.text).join("\n");
  for (const must of [
    /Sphincter of Oddi manometry/,
    /etomidate 0\.1–0\.3 mg\/kg if unstable/,
    /endoscopist decompresses the stomach and duodenum/,
    /not for valve disease alone/,
  ])
    assert.match(all, must);
  const cited = new Set(items.flatMap((i) => i.sources));
  for (const id of ["jaffe6-13.1", "barash9-ch33"])
    assert.ok(cited.has(id), id);
  assert.deepEqual(
    c.differences.map((d) => d.topic),
    ["Antibiotics before ERCP", "Deep sedation or a tube"],
  );
  for (const d of c.differences) assert.ok(d.adopted, d.topic);
  for (const it of items) assert.ok(it.text.split(/\s+/).length <= 40, it.text);
});

test("M-08c: mastectomy checklist reads Jaffe 7.10 with M&M ch 46 and shows where they differ", () => {
  const c = checklistFor("setup-mastectomy")!;
  assert.equal(c.curated, true);
  const items = c.phases.flatMap((p) => p.items);
  assert.equal(items.length, 20);
  const all = items.map((i) => i.text).join("\n");
  for (const must of [
    /doxorubicin above 550 mg\/m²/,
    /No relaxant during the axillary dissection/,
    /Pecs II: 10–15 mL between pectoralis major and minor/,
    /SpO₂ to read falsely low/,
  ])
    assert.match(all, must);
  const cited = new Set(items.flatMap((i) => i.sources));
  for (const id of ["jaffe6-7.10", "mm7-ch46"]) assert.ok(cited.has(id), id);
  assert.deepEqual(
    c.differences.map((d) => d.topic),
    ["Paravertebral or Pecs block"],
  );
  for (const it of items) assert.ok(it.text.split(/\s+/).length <= 40, it.text);
});

test("M-08c: tracheostomy checklist reads Jaffe 3.0 with M&M ch 37 and ch 44 and shows where they differ", () => {
  const c = checklistFor("setup-tracheostomy")!;
  assert.equal(c.curated, true);
  const items = c.phases.flatMap((p) => p.items);
  assert.equal(items.length, 18);
  const all = items.map((i) => i.text).join("\n");
  for (const must of [
    /pull the tube back slowly under the surgeon's view; never take it out/,
    /only then remove the oral tube/,
    /The tube stays 5–7 days/,
    /no cautery into the trachea/,
  ])
    assert.match(all, must);
  const cited = new Set(items.flatMap((i) => i.sources));
  for (const id of ["jaffe6-3.0", "mm7-ch37", "mm7-ch44"])
    assert.ok(cited.has(id), id);
  assert.deepEqual(
    c.differences.map((d) => d.topic),
    ["Oxygen when the trachea is opened"],
  );
  for (const it of items) assert.ok(it.text.split(/\s+/).length <= 40, it.text);
});

test("M-08c: laparoscopic inguinal hernia checklist reads Jaffe 7.7 with Barash ch 44 and shows where they differ", () => {
  const c = checklistFor("setup-lap-inguinal-hernia")!;
  assert.equal(c.curated, true);
  const items = c.phases.flatMap((p) => p.items);
  assert.equal(items.length, 17);
  const all = items.map((i) => i.text).join("\n");
  for (const must of [
    /TEP puts CO₂ outside the peritoneum/,
    /Avoid coughing at emergence/,
    /urinary retention/,
    /secure IV access and monitoring lines before tucking/,
  ])
    assert.match(all, must);
  const cited = new Set(items.flatMap((i) => i.sources));
  for (const id of ["jaffe6-7.7", "barash9-ch44"]) assert.ok(cited.has(id), id);
  assert.deepEqual(
    c.differences.map((d) => d.topic),
    ["General or regional anesthesia", "Antibiotic for laparoscopic repair"],
  );
  for (const it of items) assert.ok(it.text.split(/\s+/).length <= 40, it.text);
});

test("M-08c: aortic valve replacement checklist reads Jaffe 6.1 with M&M ch 21 and shows where they differ", () => {
  const c = checklistFor("setup-avr")!;
  assert.equal(c.curated, true);
  const items = c.phases.flatMap((p) => p.items);
  assert.equal(items.length, 24);
  const all = items.map((i) => i.text).join("\n");
  for (const must of [
    /spiral of ischemia and falling output/,
    /under 50 is poorly tolerated/,
    /VF may not respond to defibrillation/,
    /rate at 80–100 \(Jaffe: about 90\)/,
  ])
    assert.match(all, must);
  const cited = new Set(items.flatMap((i) => i.sources));
  for (const id of ["jaffe6-6.1", "mm7-ch21"]) assert.ok(cited.has(id), id);
  assert.deepEqual(
    c.differences.map((d) => d.topic),
    [
      "Grading aortic stenosis",
      "Beta-blockers in aortic stenosis",
      "Wedge pressure in acute aortic regurgitation",
    ],
  );
  for (const it of items) assert.ok(it.text.split(/\s+/).length <= 40, it.text);
});

test("M-08c: mitral valve checklist reads Jaffe 6.1 with M&M ch 21 and shows where they differ", () => {
  const c = checklistFor("setup-mitral-valve")!;
  assert.equal(c.curated, true);
  const items = c.phases.flatMap((p) => p.items);
  assert.equal(items.length, 23);
  const all = items.map((i) => i.text).join("\n");
  for (const must of [
    /wedge reflects the valve gradient/,
    /annuloplasty ring can cause SAM/,
    /inodilator such as milrinone/,
    /no N₂O, acidosis, hypoxia or hypercarbia/,
  ])
    assert.match(all, must);
  const cited = new Set(items.flatMap((i) => i.sources));
  for (const id of ["jaffe6-6.1", "mm7-ch21"]) assert.ok(cited.has(id), id);
  assert.deepEqual(
    c.differences.map((d) => d.topic),
    ["Rate control in mitral stenosis", "New atrial fibrillation in mitral stenosis"],
  );
  for (const it of items) assert.ok(it.text.split(/\s+/).length <= 40, it.text);
});
