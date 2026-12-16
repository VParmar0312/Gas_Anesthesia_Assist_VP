/**
 * M-07, M-08: case checklists on setup pages.
 *
 * Curated checklists (M-08) are written per case from several sources read together (studio-hq GUIDE.md §3): every
 * item names its sources, and where the sources give different numbers the checklist says so instead of choosing
 * silently. Setups without a curated checklist get one generated from their own Jaffe text (M-07), so no page falls
 * back to generic prompts.
 */
import type { TodoKind, TodoSection } from "./caseSections";
import type { CaseSetup } from "./caseSetups";
import { setupById } from "./setupEntries";
import { sources } from "./sources";

export interface ChecklistItem {
  text: string;
  sources: string[];
  /**
   * S-028: where the item sits on the case page and whether it is something to tick ("do") or to keep in mind
   * ("know"), set by hand on the curated lists. Presentation only (D-44); absent means content/caseSections.ts
   * derives it from the phase and the words.
   */
  section?: TodoSection;
  kind?: TodoKind;
}
export interface ChecklistPhase {
  phase: string;
  items: ChecklistItem[];
}
/**
 * M-18 (D-52): the view Gas follows where the textbooks differ, chosen because contemporary literature supports it
 * (or, where the evidence is equivocal, because it is the more specialized book). Shown with its citations.
 */
export interface AdoptedView {
  /** What Gas follows, in one sentence. */
  text: string;
  /** The evidence for it, in one sentence. */
  why: string;
  /** The adopted book first, then the literature. Every id is registered in content/sources.ts. */
  sources: string[];
  /**
   * M-18a (D-52): "book" when no trial or guideline settles the difference and Gas follows the more specialized book
   * (Jaffe for procedure items, Chestnut for obstetrics). Such a view cites only that book. Absent means literature.
   */
  basis?: "book";
}
export interface SourceDifference {
  topic: string;
  detail: string;
  sources: string[];
  adopted?: AdoptedView;
}
export interface CaseChecklist {
  setupId: string;
  curated: boolean;
  phases: ChecklistPhase[];
  differences: SourceDifference[];
}

const J = "jaffe6-8.3";
const C26 = "chestnut6-ch26-prep";
const C26T = "chestnut6-ch26";
const C37 = "chestnut6-ch37";
const MM = "mm7-ch41";

/** M-08: cesarean delivery, from Jaffe 6e 8.3, Chestnut 6e ch 26 and 37, and M&M 7e ch 41 (read 6 Dec 2026). */
const cesarean: CaseChecklist = {
  setupId: "setup-cesarean",
  curated: true,
  phases: [
    {
      phase: "Before you go in",
      items: [
        {
          text: "Agree the urgency with the obstetrician and whether a labor epidural is in and working; that decides spinal, epidural top-up or general anesthesia.",
          sources: [J, C26],
          section: "preop",
          kind: "do",
        },
        {
          text: "Examine the airway again in labor (mucosal edema worsens); if general anesthesia is possible, consent covers airway, aspiration and awareness.",
          sources: [J, C26],
          section: "preop",
          kind: "do",
        },
        {
          text: "Hemorrhage risk: prior uterine surgery, placenta position on imaging (previa, accreta), multiple gestation, prolonged or augmented labor. Type and screen, or crossmatch when risk is high; call the blood bank early in suspected accreta.",
          sources: [C26, C37, J],
          section: "preop",
          kind: "do",
        },
        {
          text: "Platelets and coagulation with preeclampsia, abnormal placentation or heavy bleeding before a neuraxial block.",
          sources: [J],
          section: "preop",
          kind: "do",
        },
        {
          text: "Aspiration prophylaxis: metoclopramide 10 mg IV and an H2 antagonist (famotidine 20 mg) at least 30 min before; sodium citrate 0.3 M 30 mL by mouth within 30 min of induction.",
          sources: [J, C26, MM],
          section: "preop",
          kind: "do",
        },
        {
          text: "Antibiotic within 60 min before incision: cefazolin 2 g IV, weight-based; add azithromycin 500 mg IV after labor or ruptured membranes.",
          sources: [J, C26],
          section: "preop",
          kind: "do",
        },
      ],
    },
    {
      phase: "Room and drugs",
      items: [
        {
          text: "IV 16–18 gauge (two 14–16 gauge for hemorrhage risk); rapid infuser and blood warmer in the room.",
          sources: [J, C26],
          section: "lines",
          kind: "do",
        },
        {
          text: "Phenylephrine infusion primed (25–50 mcg/min) with bolus syringe; ephedrine, atropine 0.4 mg and epinephrine drawn up.",
          sources: [J],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Oxytocin bag mixed (30 units in 500 mL) and labeled; methylergonovine 0.2 mg IM, carboprost 0.25 mg IM and tranexamic acid available.",
          sources: [C37, J],
          section: "drugs",
          kind: "do",
        },
        {
          text: "General anesthesia ready even for a planned spinal: propofol, succinylcholine, video laryngoscope, smaller tracheal tubes (6.0 mm), second-generation supraglottic airway, suction.",
          sources: [J, C26],
          section: "airway",
          kind: "do",
        },
        {
          text: "Wedge or table tilt for left uterine displacement; people overestimate the tilt they set.",
          sources: [C26, J],
          section: "room",
          kind: "do",
        },
        {
          text: "Warming: forced-air prewarming and a warmer room (raising it from 20 to 23 °C cut hypothermia in one study).",
          sources: [C26],
          section: "room",
          kind: "do",
        },
      ],
    },
    {
      phase: "Neuraxial anesthesia",
      items: [
        {
          text: "Spinal: 25–27 gauge pencil-point needle; hyperbaric bupivacaine 0.75% 11–12 mg with fentanyl 10–20 mcg and preservative-free morphine 0.1–0.15 mg.",
          sources: [J, C26T],
          section: "blocks",
          kind: "do",
        },
        {
          text: "Epidural top-up: 2% lidocaine with epinephrine 5 mcg/mL (bicarbonate speeds onset) or 3% 2-chloroprocaine, in increments, with fentanyl 50–100 mcg.",
          sources: [J, C26],
          section: "blocks",
          kind: "do",
        },
        {
          text: "Start the phenylephrine infusion with the spinal; check blood pressure every minute until stable and keep it near baseline.",
          sources: [J, MM],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Confirm a bilateral T4 level before incision, and record how you tested it (touch, pinprick or cold give different levels).",
          sources: [C26, MM],
          section: "blocks",
          kind: "do",
        },
        {
          text: "Plan for pain during surgery: epidural local anesthetic, fentanyl 50–100 mcg, 50% nitrous oxide, ketamine 10–20 mg, midazolam 1–2 mg or local infiltration while she stays awake; otherwise convert to general anesthesia.",
          sources: [J],
          section: "blocks",
          kind: "do",
        },
      ],
    },
    {
      phase: "If general anesthesia",
      items: [
        {
          text: "Preoxygenate with 100% oxygen through a tight mask for at least 3 min, or 4–8 vital-capacity breaths if there is no time.",
          sources: [C26, J],
          section: "airway",
          kind: "do",
        },
        {
          text: "Induce only after prep and drapes are on and the surgeon is ready.",
          sources: [C26, J],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Rapid sequence: cricoid pressure 10 N awake then 30 N; propofol 2–2.8 mg/kg (ketamine 1–1.5 mg/kg if hypotensive) and succinylcholine 1–1.5 mg/kg.",
          sources: [C26, J],
          section: "airway",
          kind: "do",
        },
        {
          text: "Failed intubation: oxygenate and mask-ventilate, limit attempts, call for help, decide whether to wake or go on; supraglottic airway, then front-of-neck access.",
          sources: [J],
          section: "airway",
          kind: "do",
        },
        {
          text: "Before delivery about 1 MAC volatile; after delivery 0.5–0.75 MAC with nitrous oxide, an opioid and consider midazolam against awareness.",
          sources: [C26],
          section: "drugs",
          kind: "do",
        },
      ],
    },
    {
      phase: "After delivery",
      items: [
        {
          text: "Oxytocin: 1–2 unit bolus, then about 0.13–0.25 units/min titrated to uterine tone; more after labor oxytocin or for atony; avoid large boluses (hypotension).",
          sources: [J, C37, "lit-heesen2019"],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Atony: methylergonovine 0.2 mg IM (relatively contraindicated in hypertension, preeclampsia, vascular and ischemic heart disease); carboprost 0.25 mg IM, repeat every 15–90 min up to 8 doses (can cause bronchospasm).",
          sources: [C37, J],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Measure blood loss quantitatively, not by eye.",
          sources: [C37],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Ongoing bleeding: tranexamic acid, massive transfusion (RBC:FFP 1:1), fibrinogen by labs and viscoelastic testing.",
          sources: [J, C37],
          section: "drugs",
          kind: "do",
        },
        {
          text: "New chest pain, dyspnea or desaturation: blood or packs under the diaphragm, a high block, venous air or amniotic fluid embolism.",
          sources: [J],
          section: "watch",
          kind: "know",
        },
      ],
    },
    {
      phase: "Before you leave",
      items: [
        {
          text: "After general anesthesia, extubate fully awake with full reversal.",
          sources: [J, C26],
          section: "airway",
          kind: "do",
        },
        {
          text: "Neuraxial morphine: respiratory rate and consciousness hourly for 12 h then every 2 h for 12 h; no routine sedatives or systemic opioids for 12 h.",
          sources: [J],
          section: "postop",
          kind: "do",
        },
        {
          text: "Scheduled NSAID and acetaminophen for 48–72 h; treatments for pruritus and nausea ordered; DVT prophylaxis.",
          sources: [J],
          section: "postop",
          kind: "do",
        },
      ],
    },
  ],
  differences: [
    {
      topic: "Cefazolin dose",
      detail:
        "Jaffe 6e gives 2 g, weight-based; Chestnut 6e lists 1 g as appropriate and notes that standard doses may be too low in obesity. The checklist shows Jaffe's dose.",
      sources: [J, C26],
      adopted: {
        text: "Cefazolin 2 g IV within 60 min before incision, as Jaffe gives; trials in obese women found no added benefit from 3 g.",
        why: "In obese women, 2 g kept adipose levels above the MIC by closure in one trial, and 3 g did not raise adipose levels in another; the trials studied 2 g, not 1 g.",
        sources: [
          "jaffe6-8.3",
          "chestnut6-ch26-prep",
          "lit-maggio2015",
          "lit-young2015",
        ],
      },
    },
    {
      topic: "Oxytocin infusion",
      detail:
        "Jaffe 6e: 1–2 unit bolus and 30 units/L at 250–500 mL/h (about 0.13–0.25 units/min). Chestnut 6e Box 37.4: 0.3 units/min, 0.6 after labor oxytocin, up to 0.9. The checklist shows Chestnut's protocol.",
      sources: [J, C37],
      adopted: {
        text: "Jaffe: 1–2 unit bolus, then about 0.13–0.25 units/min titrated to uterine tone; more after labor oxytocin or if tone stays poor.",
        why: "The international consensus on uterotonics at cesarean recommends a small bolus and a titrated infusion, notes that standard doses are higher than needed, and says intrapartum cesareans need more.",
        sources: ["jaffe6-8.3", "lit-heesen2019", "chestnut6-ch37"],
      },
    },
    {
      topic: "Tranexamic acid",
      detail:
        "Jaffe 6e: 10 mg/kg when blood loss exceeds 1000 mL. Chestnut 6e: 1 g over 10 min, repeated once after 30 min if bleeding continues; no continuous infusion and no higher doses.",
      sources: [J, C37],
      adopted: {
        text: "Chestnut: 1 g IV over 10 min, then a second 1 g after 30 min if bleeding continues.",
        why: "This is the WOMAN trial regimen (20,060 women): death from bleeding fell from 1.9% to 1.5%, most when tranexamic acid was given within 3 h of birth.",
        sources: ["chestnut6-ch37", "lit-woman2017"],
      },
    },
    {
      topic: "Phenylephrine boluses",
      detail:
        "Jaffe 6e: 50–100 mcg with a 25–50 mcg/min infusion. M&M 7e: 40–120 mcg boluses for hypotension (a fall of more than 20% or systolic under 100 mm Hg).",
      sources: [J, MM],
      adopted: {
        text: "Start a prophylactic phenylephrine infusion (25–50 mcg/min) with the spinal and give 50–100 mcg boluses for hypotension (Jaffe), titrated to baseline pressure.",
        why: "A meta-analysis of 21 RCTs (1504 women) found a prophylactic phenylephrine infusion cut hypotension and nausea before delivery without affecting the newborn.",
        sources: ["jaffe6-8.3", "lit-heesen2014"],
      },
    },
    {
      topic: "Propofol induction dose",
      detail: "Jaffe 6e: 2–3 mg/kg. Chestnut 6e Box 26.7: 2–2.8 mg/kg.",
      sources: [J, C26],
      adopted: {
        text: "Propofol 2–2.8 mg/kg for induction, as Chestnut gives.",
        why: "No trial settles this (only case series), so Gas follows Chestnut, the obstetric anesthesia text.",
        sources: ["chestnut6-ch26-prep"],
        basis: "book",
      },
    },
  ],
};

const J77 = "jaffe6-7.7";
const B44 = "barash9-ch44";

/** M-08: laparoscopic cholecystectomy, from Jaffe 6e 7.7 and Barash 9e ch 44 (read 7 Dec 2026). */
const lapChole: CaseChecklist = {
  setupId: "setup-lap-chole",
  curated: true,
  phases: [
    {
      phase: "Before you go in",
      items: [
        {
          text: "Acute cholecystitis can be septic (fever, tachycardia, hypotension): resuscitate before induction; expect basal atelectasis from splinting.",
          sources: [J77],
          section: "preop",
          kind: "do",
        },
        {
          text: "Severe cardiac or respiratory disease, severe COPD or uncorrectable coagulopathy may rule out laparoscopy; agree the open plan with the surgeon.",
          sources: [J77],
          section: "preop",
          kind: "do",
        },
        {
          text: "CBC; type and screen for recurrent or chronic disease (adhesions, bleeding when acutely inflamed).",
          sources: [J77],
          section: "preop",
          kind: "do",
        },
        {
          text: "ERAS: fasting confirmed, acetaminophen 1000 mg PO; aprepitant 40 mg PO with a history of severe PONV.",
          sources: [J77],
          section: "preop",
          kind: "do",
        },
        {
          text: "Reflux or other high aspiration risk: plan a rapid-sequence induction.",
          sources: [J77],
          section: "preop",
          kind: "do",
        },
      ],
    },
    {
      phase: "Room and drugs",
      items: [
        {
          text: "One 16–18 G IV with a fluid warmer; forced-air warming on.",
          sources: [J77],
          section: "lines",
          kind: "do",
        },
        {
          text: "Cefazolin 2 g IV before incision (weight-based).",
          sources: [J77],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Orogastric tube ready to empty the stomach before the left-upper-quadrant trocars go in (gastric injury).",
          sources: [J77, B44],
          section: "room",
          kind: "do",
        },
        {
          text: "Glycopyrrolate or atropine at hand: insufflation can cause vagal bradycardia, even asystole.",
          sources: [B44],
          section: "drugs",
          kind: "do",
        },
        {
          text: "PONV prophylaxis drawn up: dexamethasone, and ondansetron 4 mg IV for the end of the case.",
          sources: [J77],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Fluoroscopy and choledochoscope in the room if cholangiography or duct exploration is planned.",
          sources: [J77],
          section: "room",
          kind: "do",
        },
      ],
    },
    {
      phase: "Induction and ventilation",
      items: [
        {
          text: "General endotracheal anesthesia; etomidate may suit an acutely unwell patient, who can be sensitive to drugs and positive pressure even after resuscitation.",
          sources: [J77],
          section: "airway",
          kind: "do",
        },
        {
          text: "Keep the patient paralysed until the end (it also helps close the 10 mm port).",
          sources: [J77],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Raise minute ventilation as CO₂ is absorbed; use PEEP and watch peak pressure as compliance falls.",
          sources: [J77, B44],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Agree the insufflation pressure with the surgeon: 12–15 mm Hg, never above 15 (see where the sources differ).",
          sources: [B44, J77],
          section: "conduct",
          kind: "do",
        },
      ],
    },
    {
      phase: "Positioning",
      items: [
        {
          text: "Head-down for the trocars, then reverse Trendelenburg rotated left; listen and check the tube after every change (the carina rises with insufflation: endobronchial intubation).",
          sources: [J77, B44],
          section: "room",
          kind: "do",
        },
        {
          text: "Arms padded, pressure points and eyes checked; secure the patient so they cannot slide on a steep tilt.",
          sources: [J77, B44],
          section: "room",
          kind: "do",
        },
      ],
    },
    {
      phase: "Watch for",
      items: [
        {
          text: "Bradycardia on insufflation: ask the surgeon to stop and deflate, then reinsufflate slowly at a lower pressure.",
          sources: [B44],
          section: "watch",
          kind: "know",
        },
        {
          text: "Rising airway pressure, falling SpO₂, subcutaneous emphysema: capnothorax or capnomediastinum. Desufflate, hyperventilate, add PEEP; needle decompression or chest tube if unstable.",
          sources: [B44, J77],
          section: "watch",
          kind: "know",
        },
        {
          text: "Sudden hypotension, arrhythmia and a falling ETCO₂: CO₂ embolism. Stop insufflation and decompress, 100% oxygen, hyperventilate, give fluid, head-down and left side down; ACLS if the heart stops.",
          sources: [B44, J77],
          section: "watch",
          kind: "know",
        },
        {
          text: "Hypotension from reverse Trendelenburg and high pressure, or bleeding from a trocar injury: release the pneumoperitoneum and be ready to convert to open.",
          sources: [J77],
          section: "watch",
          kind: "know",
        },
      ],
    },
    {
      phase: "After the case",
      items: [
        {
          text: "Usually home from PACU or within 24 h.",
          sources: [J77],
          section: "postop",
          kind: "know",
        },
        {
          text: "Shoulder-tip pain and PONV are common: acetaminophen and NSAIDs first, local infiltration with the surgeon, opioid only as needed.",
          sources: [J77, B44],
          section: "postop",
          kind: "do",
        },
        {
          text: "Early feeding and walking; consider DVT prophylaxis.",
          sources: [J77],
          section: "postop",
          kind: "do",
        },
      ],
    },
  ],
  differences: [
    {
      topic: "Insufflation pressure",
      detail:
        "Jaffe 6e 7.7: above 15 mm Hg venous return falls; keep it under 12 mm Hg to limit subcutaneous emphysema. Barash 9e ch 44: 12–15 mm Hg is the recommended range; avoid above 15. The checklist shows Barash's range and the shared ceiling.",
      sources: [J77, B44],
      adopted: {
        text: "12–15 mm Hg, never above 15; a lower pressure, where the view allows, means less pain with no more conversions or complications.",
        why: "Meta-analyses of 21 and 44 trials found low-pressure pneumoperitoneum cut pain and analgesic use with similar conversion and complication rates; about 90% of cholecystectomies can be finished at low pressure.",
        sources: [
          "barash9-ch44",
          "jaffe6-7.7",
          "lit-gurusamy2014",
          "lit-ortenzi2022",
        ],
      },
    },
  ],
};

const J105 = "jaffe6-10.5";
const H33E = "hadzic2-ch33e";

/** M-08: total knee arthroplasty, from Jaffe 6e 10.5 and Hadzic 2e ch 33E (read 7 Dec 2026). */
const tka: CaseChecklist = {
  setupId: "setup-total-knee-arthroplasty",
  curated: true,
  phases: [
    {
      phase: "Before you go in",
      items: [
        {
          text: "Rheumatoid arthritis: examine the airway (cervical instability, cricoarytenoid narrowing, TMJ) and plan fiberoptic if needed; look for pericardial effusion, valve disease and conduction defects.",
          sources: [J105],
          section: "preop",
          kind: "do",
        },
        {
          text: "Hemophilia: factor replacement led by a hematologist before surgery (target activity about 40%).",
          sources: [J105],
          section: "preop",
          kind: "do",
        },
        {
          text: "ECG and Hct; poor exercise tolerance may need stress imaging first.",
          sources: [J105],
          section: "preop",
          kind: "do",
        },
        {
          text: "Anticoagulants: confirm timing for the spinal and for any catheter (Anticoagulation tool); LMWH restarts 2 h after an epidural catheter comes out.",
          sources: [J105],
          section: "preop",
          kind: "do",
        },
        {
          text: "Premedication: gabapentin 300 mg, celecoxib 200 mg and acetaminophen 1 g; aprepitant 40 mg with a history of severe PONV.",
          sources: [J105],
          section: "preop",
          kind: "do",
        },
      ],
    },
    {
      phase: "Room and drugs",
      items: [
        {
          text: "IV 14–16 gauge; fluid warmer and forced-air warming.",
          sources: [J105],
          section: "lines",
          kind: "do",
        },
        {
          text: "Tourniquet and ultrasound for the blocks in the room.",
          sources: [J105],
          section: "room",
          kind: "do",
        },
        {
          text: "Tranexamic acid 10–15 mg/kg drawn up for incision and again at closure (caution with coronary stents).",
          sources: [J105],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Ondansetron 4 mg and dexamethasone 4 mg IV.",
          sources: [J105],
          section: "drugs",
          kind: "do",
        },
      ],
    },
    {
      phase: "Anesthetic and blocks",
      items: [
        {
          text: "Spinal: 0.75% bupivacaine 12.5–15 mg with morphine about 0.1 mg (more adds nausea, not analgesia); or GA with local infiltration.",
          sources: [J105, "lit-gonvers2021"],
          section: "blocks",
          kind: "do",
        },
        {
          text: "Adductor canal block under ultrasound at mid-thigh, local anesthetic deep to sartorius and lateral to the femoral artery; Jaffe's continuous block: 30 mL 0.5% ropivacaine with epinephrine, then 0.2% at 10 mL/h.",
          sources: [H33E, J105],
          section: "blocks",
          kind: "do",
        },
        {
          text: "Large volumes can reach the quadriceps motor branches: test quadriceps strength before the patient walks.",
          sources: [H33E],
          section: "blocks",
          kind: "do",
        },
      ],
    },
    {
      phase: "During the case",
      items: [
        {
          text: "Tourniquet about 100 mm Hg above systolic, at most 2 h, then 30 min of reperfusion if more time is needed.",
          sources: [J105],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Before deflation give 5–10 mL/kg crystalloid; expect MAP to fall about 20% and 1–2 U of blood loss over the next hour.",
          sources: [J105],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Moderate to severe lung disease: keep ventilation controlled for 3–5 min after deflation.",
          sources: [J105],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Keep the patient warm.",
          sources: [J105],
          section: "conduct",
          kind: "do",
        },
      ],
    },
    {
      phase: "Watch for",
      items: [
        {
          text: "Drain output (posterior tibial artery injury) and hypotension after tourniquet release.",
          sources: [J105],
          section: "watch",
          kind: "know",
        },
        {
          text: "Foot drop from peroneal nerve palsy: examine and tell the surgeon.",
          sources: [J105],
          section: "watch",
          kind: "know",
        },
        {
          text: "Post-tourniquet syndrome (swollen, pale, weak limb), DVT and PE, rarely fat embolism.",
          sources: [J105],
          section: "watch",
          kind: "know",
        },
      ],
    },
    {
      phase: "After the case",
      items: [
        {
          text: "Acetaminophen 1 g every 6 h, celecoxib 200 mg daily, oxycodone 5–20 mg PO every 2 h as needed.",
          sources: [J105],
          section: "postop",
          kind: "do",
        },
        {
          text: "Catheter: 0.125% bupivacaine at 6–10 mL/h; remove by day 2.",
          sources: [J105],
          section: "postop",
          kind: "do",
        },
        {
          text: "Intrathecal morphine (about 0.1 mg) works up to 24 h: monitor breathing for that long.",
          sources: [J105, "lit-gonvers2021"],
          section: "postop",
          kind: "do",
        },
        {
          text: "Hct; with a coagulopathy, factor replacement continues for 6–10 days.",
          sources: [J105],
          section: "postop",
          kind: "do",
        },
      ],
    },
  ],
  differences: [
    {
      topic: "Adductor canal volume",
      detail:
        "Hadzic 2e ch 33E: 5–10 mL for a saphenous block; knee arthroplasty uses a more proximal approach and a larger volume, which can spread to the quadriceps branches and weaken the leg. Jaffe 6e 10.5: 30 mL 0.5% ropivacaine with epinephrine, then 0.2% at 10 mL/h.",
      sources: [H33E, J105],
      adopted: {
        text: "About 30 mL 0.5% ropivacaine, as Jaffe gives; check quadriceps strength before walking, since a large proximal injection can reach its nerves.",
        why: "In a blinded trial of 40 knee arthroplasties, 30 mL 0.5% ropivacaine in the adductor canal cut 24-h morphine against local infiltration (median 6 vs 17.5 mg) with no difference in quadriceps strength or mobility tests.",
        sources: ["jaffe6-10.5", "hadzic2-ch33e", "lit-tong2018"],
      },
    },
  ],
};

const J104 = "jaffe6-10.4";
const H33B = "hadzic2-ch33b";
const H39 = "hadzic2-ch39";

/**
 * M-08: total hip arthroplasty, from Jaffe 6e 10.4 (Arthroplasty of the Hip and Anesthetic Considerations for Hip
 * Procedures) with Hadzic 2e ch 33B (fascia iliaca) and ch 39 (lumbar plexus), read 8 Dec 2026. Jaffe's postoperative
 * epidural bupivacaine 0.0125% (ten times weaker than the knee section's 0.125%) is not copied into an item; V-D52g
 * (run 142) shows it as a difference with M&M ch 48's 0.0625–0.125% adopted (TESTFLIGHT-REVIEW 130).
 */
const tha: CaseChecklist = {
  setupId: "setup-total-hip-arthroplasty",
  curated: true,
  phases: [
    {
      phase: "Before you go in",
      items: [
        {
          text: "Rheumatoid arthritis airway: neck films for atlanto-occipital stability when the cervical spine is involved, hoarseness from cricoarytenoid arthritis (smaller tube), limited mouth opening from the TMJ; plan fiberoptic or video laryngoscopy.",
          sources: [J104],
          section: "preop",
          kind: "do",
        },
        {
          text: "Rheumatoid arthritis heart: ECG for every patient; echo with signs of tamponade or heart disease (effusion, valve fibrosis, aortic regurgitation, conduction defects).",
          sources: [J104],
          section: "preop",
          kind: "do",
        },
        {
          text: "Arthritis hides poor exercise tolerance: stress imaging may be needed for the cardiac work-up.",
          sources: [J104],
          section: "preop",
          kind: "know",
        },
        {
          text: "Anemia is common (rheumatoid arthritis, NSAID gastritis); NSAID coagulopathy or anticoagulants may rule out a neuraxial block (Anticoagulation tool).",
          sources: [J104],
          section: "preop",
          kind: "know",
        },
        {
          text: "Premedication: acetaminophen 1 g, celecoxib 200 mg and gabapentin; aprepitant 40 mg with a history of severe PONV.",
          sources: [J104],
          section: "preop",
          kind: "do",
        },
      ],
    },
    {
      phase: "Room and drugs",
      items: [
        {
          text: "Two 14–16 gauge IVs, fluid warmer, forced-air warming; cell saver, with cells well washed so reinfusion does not drop the BP.",
          sources: [J104],
          section: "lines",
          kind: "do",
        },
        {
          text: "Lateral position: beanbag and axillary roll, pad pressure points, protect the eyes, keep the neck neutral.",
          sources: [J104],
          section: "room",
          kind: "do",
        },
        {
          text: "Cefazolin 2 g IV before incision (vancomycin or clindamycin with a penicillin allergy).",
          sources: [J104],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Tranexamic acid 10–15 mg/kg IV before incision if the surgeon asks for it.",
          sources: [J104],
          section: "drugs",
          kind: "do",
        },
        {
          text: "For cementing: ephedrine 5–20 mg and epinephrine 10–100 mcg drawn up.",
          sources: [J104],
          section: "drugs",
          kind: "do",
        },
      ],
    },
    {
      phase: "Anesthetic and blocks",
      items: [
        {
          text: "Spinal: bupivacaine 12.5–15 mg to T10, with fentanyl 10–25 mcg and intrathecal morphine; full motor block helps place the prosthesis. Offer sedation or GA on top.",
          sources: [J104],
          section: "blocks",
          kind: "do",
        },
        {
          text: "Lumbar epidural instead: 10–15 mL 2% lidocaine with epinephrine 1:200,000 over 10 min; the slower onset gives time to treat the BP.",
          sources: [J104],
          section: "blocks",
          kind: "do",
        },
        {
          text: "GA in the lateral position usually means a tube (cuffed 6–7 mm with cricoarytenoid arthritis); neuromuscular blockade helps place and test the prosthesis.",
          sources: [J104],
          section: "airway",
          kind: "know",
        },
        {
          text: "Fascia iliaca block: in plane, lateral to the femoral artery at the femoral crease, under the fascia iliaca; 20–40 mL dilute local anesthetic (e.g., 0.2% ropivacaine) spreading to the femoral nerve and under sartorius. Misses the obturator nerve.",
          sources: [H33B],
          section: "blocks",
          kind: "do",
        },
        {
          text: "Lumbar plexus (psoas compartment) block: femoral, lateral femoral cutaneous and obturator nerves; analgesia with less hypotension and urinary retention than neuraxial, but not enough alone for surgery. Deep block: kidney and vessel injury and epidural spread are reported.",
          sources: [J104, H39],
          section: "blocks",
          kind: "do",
        },
        {
          text: "Opioid-tolerant: consider a continuous epidural and ketamine about 250 mcg/kg/h during the case.",
          sources: [J104],
          section: "blocks",
          kind: "do",
        },
      ],
    },
    {
      phase: "During the case",
      items: [
        {
          text: "Crystalloid 4–8 mL/kg/h; keep normovolemia and normothermia. A revision bleeds more than a primary hip (blood loss in the summary above).",
          sources: [J104],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Controlled hypotension (about 20% lower) can reduce bleeding in a healthy patient, but never go into cementing hypovolemic.",
          sources: [J104],
          section: "conduct",
          kind: "know",
        },
        {
          text: "Cementing: embolized air, fat, marrow and cement can drop BP and oxygenation, raise pulmonary pressures and cause collapse; fill first, then ephedrine or epinephrine, escalating as needed.",
          sources: [J104],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Arterial line, with or without a CVP, when heart or lung disease limits exercise.",
          sources: [J104],
          section: "lines",
          kind: "do",
        },
      ],
    },
    {
      phase: "Watch for",
      items: [
        {
          text: "Sciatic nerve injury: foot drop and weak knee flexion; examine and tell the surgeon.",
          sources: [J104],
          section: "watch",
          kind: "know",
        },
        {
          text: "DVT and PE (prophylaxis with SCDs and anticoagulation), ongoing bleeding, dislocation (abduction pillow between the legs).",
          sources: [J104],
          section: "watch",
          kind: "know",
        },
      ],
    },
    {
      phase: "After the case",
      items: [
        {
          text: "Acetaminophen 1 g every 6 h and celecoxib 200 mg daily from the start; PCA instead of, or on top of, a block.",
          sources: [J104],
          section: "postop",
          kind: "do",
        },
        {
          text: "Intrathecal morphine lasts up to 24 h: monitor breathing for that long.",
          sources: [J104],
          section: "postop",
          kind: "do",
        },
        {
          text: "Epidural: hydromorphone 50 mcg/mL at 100–250 mcg/h with dilute bupivacaine; catheter out on the morning of day 2; LMWH 2 h after it comes out.",
          sources: [J104],
          section: "postop",
          kind: "do",
        },
        {
          text: "Lumbar plexus catheter: 15–20 mL bolus of 0.125% bupivacaine or 0.2% ropivacaine, then 6–12 mL/h.",
          sources: [J104],
          section: "postop",
          kind: "do",
        },
        {
          text: "Hct; chest film if a central line went in; urine output.",
          sources: [J104],
          section: "postop",
          kind: "do",
        },
      ],
    },
  ],
  differences: [
    {
      topic: "Gabapentin before surgery",
      detail:
        "Jaffe 6e 10.4 gives 600 mg in its preoperative text and 300 mg in its ERAS line for the same premedication.",
      sources: [J104],
      adopted: {
        text: "Not routine; if your pathway uses it, the lower dose, 300 mg, as Jaffe's ERAS line gives.",
        why: "A meta-analysis of 281 trials (24,682 adults) found pain reductions below the clinically important difference and more dizziness and visual disturbance, so the smaller dose carries less harm for little lost benefit.",
        sources: ["jaffe6-10.4", "lit-verret2020"],
      },
    },
    {
      topic: "Intrathecal morphine dose",
      detail:
        "Jaffe 6e 10.4: 100–200 mcg added to the spinal in the regional anesthesia text; 0.2–0.3 mg in the postoperative pain table.",
      sources: [J104],
      adopted: {
        text: "About 100 mcg, the low end of Jaffe's 100–200 mcg; higher doses add nausea without better analgesia.",
        why: "A meta-analysis of 29 trials (1814 hip and knee arthroplasties) found 100 mcg the ceiling for analgesia and the threshold for more PONV, with no rise in respiratory depression; PROSPECT 2021 allows 0.1 mg.",
        sources: ["jaffe6-10.4", "lit-gonvers2021", "lit-anger2021"],
      },
    },
    {
      topic: "Fascia iliaca volume",
      detail:
        "Hadzic 2e ch 33B: 20–40 mL in the summary and technique, 30–40 mL in the tips; 0.7 mL/kg in children.",
      sources: [H33B],
      adopted: {
        text: "30–40 mL, the range in Hadzic's tips; more volume helps only above the inguinal ligament, where about 40 mL is needed to reach the obturator nerve.",
        why: "Cadaver studies: 40 mL above the ligament reached the femoral, obturator and lateral femoral cutaneous nerves; below it, doubling the volume spread only distally and never stained the obturator nerve.",
        sources: ["hadzic2-ch33b", "lit-vermeylen2018", "lit-cho2024"],
      },
    },
    {
      topic: "Which block for the hip",
      detail:
        "Jaffe 6e 10.4 names the lumbar plexus (psoas compartment) block for analgesia. Hadzic 2e ch 33B presents fascia iliaca as an alternative to a femoral or lumbar plexus block, without obturator coverage; ch 39 notes the lumbar plexus block reaches the obturator nerve but is deep, with kidney and vessel injury and epidural spread reported. Neither book compares them for hip arthroplasty outcomes.",
      sources: [J104, H33B, H39],
      adopted: {
        text: "Fascia iliaca block or local infiltration analgesia (Hadzic); a lumbar plexus block is not recommended, as its risks outweigh the benefit.",
        why: "PROSPECT 2021 (108 RCTs, 21 meta-analyses) recommends fascia iliaca block or local infiltration and advises against lumbar plexus, femoral and epidural analgesia for total hip arthroplasty.",
        sources: ["hadzic2-ch33b", "hadzic2-ch39", "lit-anger2021"],
      },
    },
    {
      topic: "Epidural bupivacaine strength",
      detail:
        "Jaffe 6e 10.4's postoperative table gives epidural bupivacaine 0.0125% with hydromorphone, ten times weaker than the 0.125% in Jaffe's knee section; M&M 7e ch 48 gives 0.0625–0.125% with a lipophilic opioid.",
      sources: [J104, "mm7-ch48"],
      adopted: {
        text: "Where an epidural is used (PROSPECT advises against it for this operation), bupivacaine 0.0625–0.125% with the opioid, as M&M gives.",
        why: "After hip replacement, bupivacaine 0.125% at 4 mL/h with morphine or fentanyl gave similar good relief; in hip and knee replacement, levobupivacaine 0.0625%, 0.125% and 0.25% all gave adequate analgesia, 0.25% the longest.",
        sources: ["mm7-ch48", "lit-berti1998", "lit-murdoch2002", "lit-anger2021"],
      },
    },
  ],
};

const J106 = "jaffe6-10.6";
const MM38 = "mm7-ch38";

/**
 * M-08: hip fracture fixation, from Jaffe 6e 10.4 (ORIF of proximal femoral fractures) and the lower-extremity
 * anesthetic considerations it shares with 10.6, M&M 7e ch 38 (fracture of the proximal femur, bone cement,
 * thromboembolism and anticoagulation) and Hadzic 2e ch 33B (fascia iliaca), read 8 Dec 2026.
 */
const hipFracture: CaseChecklist = {
  setupId: "setup-hip-fracture",
  curated: true,
  phases: [
    {
      phase: "Before you go in",
      items: [
        {
          text: "Most patients are frail older adults with coronary or cerebrovascular disease, COPD or diabetes; mortality reaches 10% in hospital and over 20% at 1 year.",
          sources: [MM38],
          section: "preop",
          kind: "know",
        },
        {
          text: "Ask why they fell: a TIA, stroke, MI or arrhythmia may have caused it and changes the work-up. Prompt fixation allows early mobilization.",
          sources: [J104],
          section: "preop",
          kind: "do",
        },
        {
          text: "Expect hypovolemia from hidden bleeding and poor intake. Extracapsular fractures (base of neck, intertrochanteric, subtrochanteric) bleed more than intracapsular ones, where the capsule acts as a tourniquet.",
          sources: [MM38],
          section: "preop",
          kind: "know",
        },
        {
          text: "A normal Hct can mislead when hemoconcentration hides the loss. Tachycardia, orthostasis or hypotension: crystalloid 10–40 mL/kg, or blood if Hct is under 24%.",
          sources: [MM38, J106],
          section: "preop",
          kind: "do",
        },
        {
          text: "Look for hypoxemia before you start: fat embolism, atelectasis from immobility, heart failure with effusion, pneumonia or COPD.",
          sources: [MM38],
          section: "preop",
          kind: "do",
        },
        {
          text: "Anticoagulants set neuraxial timing (ASRA 4th edition): prophylactic LMWH at least 12 h, therapeutic LMWH 24 h, heparin 5000 units 4–6 h; warfarin only with a normal INR (Anticoagulation tool).",
          sources: [MM38],
          section: "preop",
          kind: "do",
        },
        {
          text: "Minimal premedication; for pain with movement, morphine 1–2 mg IV every 10 min; acetaminophen 1000 mg PO.",
          sources: [J106],
          section: "preop",
          kind: "do",
        },
      ],
    },
    {
      phase: "Room and drugs",
      items: [
        {
          text: "Know the repair: pinning a nondisplaced neck fracture is short (possible under local), a hip screw or nail fixes intertrochanteric and subtrochanteric fractures, and a displaced neck fracture often gets an arthroplasty, which bleeds more.",
          sources: [J104, MM38],
          section: "preop",
          kind: "know",
        },
        {
          text: "Two 14–16 gauge IVs; access that can transfuse fast if the plan is a hemiarthroplasty or THA.",
          sources: [J106, MM38],
          section: "lines",
          kind: "do",
        },
        {
          text: "Cefazolin 2 g IV before incision (vancomycin or clindamycin with a penicillin allergy).",
          sources: [J104],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Balanced salt 4–8 mL/kg/h guided by vital signs and serial Hct (fractures can hide 30 mL/kg); warm the fluids and humidify gases.",
          sources: [J106],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Arterial line (with or without a CVP) for hypotension that crystalloid does not correct, loss over one blood volume or planned postop ventilation.",
          sources: [J106],
          section: "lines",
          kind: "do",
        },
        {
          text: "Fracture or radiolucent table with fluoroscopy, supine (lateral for an arthroplasty); patients often arrive in traction: pad pressure points, protect the eyes.",
          sources: [J104, MM38],
          section: "room",
          kind: "do",
        },
      ],
    },
    {
      phase: "Anesthetic and blocks",
      items: [
        {
          text: "Spinal: T12 to S2 with full motor block, 0.5% bupivacaine 12.5–15 mg with morphine about 0.1 mg (more adds nausea, not analgesia; see differences).",
          sources: [J106, "lit-gonvers2021"],
          section: "blocks",
          kind: "do",
        },
        {
          text: "A hypobaric or isobaric spinal lets the patient stay in one position for both the block and the surgery.",
          sources: [MM38],
          section: "blocks",
          kind: "know",
        },
        {
          text: "Lumbar epidural instead: 2% lidocaine with epinephrine 1:200,000, 12–15 mL in divided doses; the catheter carries postop analgesia.",
          sources: [J106],
          section: "blocks",
          kind: "do",
        },
        {
          text: "GA: rapid sequence with cricoid pressure after trauma; otherwise standard induction with a normal airway. A regional technique on top adds postop pain control.",
          sources: [J106, MM38],
          section: "airway",
          kind: "do",
        },
        {
          text: "Fascia iliaca block: lateral to the femoral artery, under the fascia iliaca, 30–40 mL dilute local anesthetic. Always blocks the femoral nerve, usually the lateral femoral cutaneous, never the obturator.",
          sources: [H33B],
          section: "blocks",
          kind: "do",
        },
        {
          text: "Intrathecal morphine extends analgesia but needs monitoring for delayed respiratory depression; a fascia iliaca catheter gives long analgesia without that risk.",
          sources: [MM38],
          section: "blocks",
          kind: "do",
        },
      ],
    },
    {
      phase: "During the case",
      items: [
        {
          text: "Cemented hemiarthroplasty or THA: raise the inspired O₂ and be euvolemic before cementing. Cement can cause hypoxia, hypotension, heart block or sinus arrest, pulmonary hypertension and low cardiac output.",
          sources: [MM38],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Actively warm below 35°C (forced air, humidifier); warming can unmask hypovolemia.",
          sources: [J106],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Extubate with full airway reflexes and adequate oxygenation on 50% O₂ (fat embolism).",
          sources: [J106],
          section: "airway",
          kind: "do",
        },
      ],
    },
    {
      phase: "Watch for",
      items: [
        {
          text: "Fat embolism: dyspnea, confusion and petechiae, classically within 72 h of the fracture, with hypoxemia and tachycardia; O₂, ventilation as needed and careful fluids.",
          sources: [MM38, J106],
          section: "watch",
          kind: "know",
        },
        {
          text: "DVT and PE: hip surgery carries 40–80% DVT without prophylaxis; consider compression devices for everyone, and weigh anticoagulants against bleeding.",
          sources: [MM38],
          section: "watch",
          kind: "know",
        },
        {
          text: "Common after fixation in the elderly: dysrhythmias, MI, respiratory failure, urinary retention and urinary infection.",
          sources: [J104],
          section: "watch",
          kind: "know",
        },
      ],
    },
    {
      phase: "After the case",
      items: [
        {
          text: "Intrathecal morphine (about 0.1 mg) lasts up to 24 h: monitor breathing for that long.",
          sources: [J106, "lit-gonvers2021"],
          section: "postop",
          kind: "do",
        },
        {
          text: "Epidural hydromorphone 50 mcg/mL at 100–250 mcg/h or a continuous nerve block, with nonopioids; bolus or PCA opioids as needed.",
          sources: [J106],
          section: "postop",
          kind: "do",
        },
        {
          text: "Neuraxial catheter out only with INR 1.5 or lower; with once-daily prophylactic LMWH, at least 12 h after a dose, and the next dose 4 h after removal.",
          sources: [MM38],
          section: "postop",
          kind: "do",
        },
        {
          text: "Hct; chest film if a central line went in or oxygenation is poor.",
          sources: [J106],
          section: "postop",
          kind: "do",
        },
      ],
    },
  ],
  differences: [
    {
      topic: "Mortality",
      detail:
        "Jaffe 6e 10.4: 10–30% at 12 months in the elderly. M&M 7e ch 38: up to 10% during the hospital stay and over 20% within 1 year.",
      sources: [J104, MM38],
    },
    {
      topic: "Regional or general anesthesia",
      detail:
        "M&M 7e ch 38: a meta-analysis of 15 trials found less DVT and lower 1-month mortality with regional anesthesia, gone by 3 months; a New York database of over 50,000 patients found no 30-day mortality difference but a slightly shorter stay; a multicenter study found no difference in 60-day mortality or delirium between spinal and GA. Jaffe 6e (lower-extremity considerations) favors regional in trauma to follow mental status, keep airway reflexes and lower blood loss, and GA for combative patients, several procedures or cases over 2 h.",
      sources: [MM38, J106],
      adopted: {
        text: "M&M: spinal or general anesthesia, chosen for the patient; outcomes are the same.",
        why: "In REGAIN (1,600 patients aged 50 or older), spinal was not superior to general anesthesia for death or inability to walk at 60 days (18.5% vs 18.0%) or for delirium (20.5% vs 19.7%).",
        sources: ["mm7-ch38", "lit-regain2021"],
      },
    },
    {
      topic: "Continuous fascia iliaca block",
      detail:
        "M&M 7e ch 38 offers a fascia iliaca catheter for long analgesia without the respiratory risk of intrathecal opioids. Hadzic 2e ch 33B says no published data yet support a continuous fascia iliaca block, and none support the suprainguinal approach for hip surgery.",
      sources: [MM38, H33B],
      adopted: {
        text: "A fascia iliaca catheter is a reasonable choice when the wait for surgery is long or the patient cannot have intrathecal morphine (M&M).",
        why: "In 915 suprainguinal catheters there were no serious complications, though outcomes matched single shots and 17% were removed unplanned; a 2026 review favours catheters for long preoperative waits.",
        sources: ["mm7-ch38", "lit-james2022", "lit-link2026"],
      },
    },
    {
      topic: "Fascia iliaca volume",
      detail:
        "Hadzic 2e ch 33B: 20–40 mL in the summary and technique, 30–40 mL in the tips (a large-volume block that depends on spread under the fascia).",
      sources: [H33B],
      adopted: {
        text: "30–40 mL, the range in Hadzic's tips; more volume helps only above the inguinal ligament, where about 40 mL is needed to reach the obturator nerve.",
        why: "Cadaver studies: 40 mL above the ligament reached the femoral, obturator and lateral femoral cutaneous nerves; below it, doubling the volume spread only distally and never stained the obturator nerve.",
        sources: ["hadzic2-ch33b", "lit-vermeylen2018", "lit-cho2024"],
      },
    },
    {
      topic: "Intrathecal morphine dose",
      detail:
        "Jaffe 6e (lower-extremity considerations): 0.2 mg with the spinal in the regional text and 0.2–0.3 mg in the postoperative pain text. M&M 7e ch 38 gives no dose and asks for monitoring for delayed respiratory depression.",
      sources: [J106, MM38],
      adopted: {
        text: "About 0.1 mg with the spinal, and monitoring for delayed respiratory depression for up to 24 h (M&M).",
        why: "In 29 arthroplasty trials, 100 mcg was the ceiling for analgesia and larger doses added nausea; no trial supports a higher dose in frail hip fracture patients.",
        sources: ["mm7-ch38", "lit-gonvers2021"],
      },
    },
  ],
};

const J11 = "jaffe6-1.1";
const MM27 = "mm7-ch27";

/**
 * M-08: craniotomy for brain tumor, from Jaffe 6e 1.1 (Craniotomy for Tumor and its anesthetic considerations) and
 * M&M 7e ch 27 (craniotomy for mass lesions, posterior fossa, venous air embolism), read 8 Dec 2026. M&M ch 27's
 * esmolol dose for intubation ("0.5–1.0 mcg/kg") is not copied into an item; V-D52g (run 142) adds it as a difference
 * with M&M ch 14's mg/kg bolus adopted (TESTFLIGHT-REVIEW 134).
 */
const craniotomy: CaseChecklist = {
  setupId: "setup-craniotomy-tumor",
  curated: true,
  phases: [
    {
      phase: "Before you go in",
      items: [
        {
          text: "Look for raised ICP on imaging (edema, midline shift over 0.5 cm, compressed ventricles, effaced cisterns, hydrocephalus); document mental status and deficits.",
          sources: [MM27, J11],
          section: "preop",
          kind: "do",
        },
        {
          text: "Ask the surgeon about position, tumor type and blood loss: meningiomas and renal cell metastases bleed.",
          sources: [J11],
          section: "preop",
          kind: "do",
        },
        {
          text: "Continue steroids and anticonvulsants up to surgery; check glucose (steroid hyperglycemia) and electrolytes (diuretics, abnormal ADH secretion).",
          sources: [MM27],
          section: "preop",
          kind: "do",
        },
        {
          text: "No sedative or opioid premedication when ICP may be raised: hypercapnia from respiratory depression raises ICP.",
          sources: [MM27, J11],
          section: "preop",
          kind: "do",
        },
        {
          text: "A Cushing triad (hypertension, bradycardia, irregular breathing) resolves when ICP falls; do not chase the BP beforehand.",
          sources: [J11],
          section: "preop",
          kind: "know",
        },
        {
          text: "Oral 5-aminolevulinic acid 3 h before induction: limit light exposure for 24 h; hypersensitivity, lactic acidosis and nausea can follow.",
          sources: [J11],
          section: "preop",
          kind: "do",
        },
        {
          text: "Acetaminophen 1000 mg PO; aprepitant 40–80 mg PO for posterior fossa surgery or severe PONV.",
          sources: [J11],
          section: "preop",
          kind: "do",
        },
        {
          text: "Posterior fossa mass with obstructive hydrocephalus: a ventriculostomy under local anesthesia before induction may lower ICP.",
          sources: [MM27],
          section: "preop",
          kind: "do",
        },
      ],
    },
    {
      phase: "Room and drugs",
      items: [
        {
          text: "Arterial line zeroed at the head (external auditory meatus) to read CPP; ABGs to set the PaCO₂, because end-tidal CO₂ alone misleads.",
          sources: [MM27, J11],
          section: "lines",
          kind: "do",
        },
        {
          text: "Urinary catheter (diuretics, long case, fluid guide, temperature); CVP if vasoactive drugs are likely.",
          sources: [MM27, J11],
          section: "lines",
          kind: "do",
        },
        {
          text: "Two 16–18 G IVs; type and screen or cross; glucose-free isotonic crystalloid.",
          sources: [J11, MM27],
          section: "lines",
          kind: "do",
        },
        {
          text: "Precordial Doppler (or TEE) when the head is up 30° or more or the patient sits: venous air embolism.",
          sources: [J11, MM27],
          section: "lines",
          kind: "do",
        },
        {
          text: "Reinforced or RAE tube taped where the surgeon wants it; recheck the tube and every circuit connection after positioning, because the table turns 90–180° away.",
          sources: [J11, MM27],
          section: "airway",
          kind: "do",
        },
        {
          text: "Drawn up: mannitol, furosemide, dexamethasone; labetalol, esmolol, clevidipine or SNP; phenylephrine for hypotension.",
          sources: [J11, MM27],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Hemiparesis: monitor neuromuscular function on the unaffected side (the affected side resists twitch).",
          sources: [MM27],
          section: "lines",
          kind: "do",
        },
      ],
    },
    {
      phase: "Anesthetic",
      items: [
        {
          text: "Stereotactic frame or expected difficult airway: awake fiberoptic intubation first, with good topical anesthesia.",
          sources: [J11],
          section: "airway",
          kind: "do",
        },
        {
          text: "Induction: propofol 1–3 mg/kg, fentanyl 5 mcg/kg, rocuronium 0.6 mg/kg or vecuronium 0.1 mg/kg; deep and fully paralyzed before laryngoscopy.",
          sources: [J11],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Raised ICP: add hyperventilation and remifentanil 2–3 mcg/kg at induction. Treat hypertension with a β-blocker or more propofol, hypotension with phenylephrine; avoid vasodilators until the dura is open.",
          sources: [J11, MM27],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Succinylcholine stays the choice for rapid sequence or a difficult airway: hypoxemia and hypercarbia do more harm than its small ICP effect.",
          sources: [MM27],
          section: "airway",
          kind: "do",
        },
        {
          text: "Maintenance: volatile ≤1 MAC (≤½ MAC with evoked potentials) or propofol 50–100 mcg/kg/min, with remifentanil 0.05–0.2 mcg/kg/min; sevoflurane best preserves autoregulation.",
          sources: [J11, MM27],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Head up 15–30° for venous and CSF drainage; in Mayfield pins any bucking or movement risks neck or cranial injury.",
          sources: [MM27, J11],
          section: "room",
          kind: "do",
        },
      ],
    },
    {
      phase: "During the case",
      items: [
        {
          text: "Brain relaxation on request: mannitol 0.5–1.0 g/kg given slowly (fast infusion drops BP) ± furosemide 10–20 mg, watching K⁺; propofol in place of N₂O; lumbar drain opened as asked, reporting the volume.",
          sources: [J11],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Osmotic therapy aims at serum osmolality 300–315 mOsm/L; 3% saline is an alternative, with sodium checks (osmotic demyelination risk if hyponatremic).",
          sources: [MM27],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Euvolemia with glucose-free fluids: balanced salt ≤3 mL/kg/h plus urine output, albumin 5% if volume is needed. Blood loss hides under the drapes.",
          sources: [J11, MM27],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Lung-protective ventilation (tidal volume ≤6 mL/kg); avoid high mean airway pressure, which raises ICP.",
          sources: [MM27],
          section: "conduct",
          kind: "do",
        },
        {
          text: "After resection the surgeon may ask for MAP 90–100 mm Hg to test hemostasis.",
          sources: [J11],
          section: "conduct",
          kind: "do",
        },
      ],
    },
    {
      phase: "Watch for",
      items: [
        {
          text: "Venous air embolism (20–40% when sitting): falling end-tidal CO₂ or SpO₂, Doppler roar. Surgeon floods the field; stop N₂O, 100% O₂, aspirate the CVP, fluids and pressors.",
          sources: [MM27],
          section: "watch",
          kind: "know",
        },
        {
          text: "Posterior fossa: a sudden change in BP, heart rate or rhythm can mean brainstem injury; tell the surgeon.",
          sources: [MM27],
          section: "watch",
          kind: "know",
        },
        {
          text: "Sitting position: quadriplegia from neck flexion and tension pneumocephalus.",
          sources: [J11, MM27],
          section: "watch",
          kind: "know",
        },
        {
          text: "Seizures (levetiracetam 1 g or phenytoin 1 g, not with dextrose); anaphylaxis to fluorescein or 5-ALA.",
          sources: [J11],
          section: "watch",
          kind: "know",
        },
      ],
    },
    {
      phase: "After the case",
      items: [
        {
          text: "Smooth emergence: stop propofol at dural closure, keep remifentanil 0.05 mcg/kg/min, reverse, and extubate when breathing, without bucking.",
          sources: [J11, MM27],
          section: "postop",
          kind: "do",
        },
        {
          text: "Control BP at emergence (labetalol, esmolol, clevidipine or SNP) to protect the resection bed.",
          sources: [J11],
          section: "postop",
          kind: "do",
        },
        {
          text: "Metoclopramide 10–20 mg and ondansetron 4 mg 30 min before extubation; scalp block with 0.5% bupivacaine with epinephrine; acetaminophen 1 g IV.",
          sources: [J11],
          section: "postop",
          kind: "do",
        },
        {
          text: "Slow to wake: residual volatile over 0.2 MAC, opioid, metabolic cause or new injury; go to CT (tension pneumocephalus after sitting cases), re-exploration may follow.",
          sources: [MM27, J11],
          section: "postop",
          kind: "do",
        },
        {
          text: "20–30° head up, ICU or step-down for 1–3 days.",
          sources: [J11],
          section: "postop",
          kind: "do",
        },
      ],
    },
  ],
  differences: [
    {
      topic: "PaCO₂ target",
      detail:
        "Jaffe 6e 1.1 lists PaCO₂ 25–30 mm Hg among the measures to control ICP. M&M 7e ch 27 keeps normocarbia during craniotomy: a lower PaCO₂ gives little benefit and may cause cerebral ischemia; moderate hyperventilation (30–33 mm Hg) is an acute measure for impending herniation.",
      sources: [J11, MM27],
      adopted: {
        text: "Normocarbia (PaCO₂ about 35–40 mm Hg) by default; if the brain is tight, brief hyperventilation to about 25–30 mm Hg, then back to normal once it relaxes.",
        why: "In 275 adults with supratentorial tumors, PaCO₂ 25 mm Hg cut the risk of a tight brain by 45% (number needed to treat 8); in children with posterior fossa tumors it lowered cerebral oxygenation without relaxing the brain.",
        sources: ["mm7-ch27", "jaffe6-1.1", "lit-gelb2008", "lit-sarhan2023"],
      },
    },
    {
      topic: "Mannitol dose",
      detail:
        "Jaffe 6e 1.1: 0.5–1.0 g/kg. M&M 7e ch 27: 0.25–1 g/kg, aiming at serum osmolality 300–315 mOsm/L.",
      sources: [J11, MM27],
      adopted: {
        text: "0.5–1 g/kg, as Jaffe gives; 1 g/kg relaxes the brain most reliably, and doses above that add hyponatremia and hyperkalemia.",
        why: "In 124 patients with supratentorial tumors, satisfactory relaxation was 68% with 1 g/kg vs 32% with 0.25 g/kg; 1.5 g/kg added moderate hyponatremia (39%) and hyperkalemia (13%).",
        sources: ["jaffe6-1.1", "mm7-ch27", "lit-seo2017"],
      },
    },
    {
      topic: "Head elevation",
      detail:
        "Jaffe 6e 1.1: 20–30° head up. M&M 7e ch 27: 15–30° for supine craniotomies.",
      sources: [J11, MM27],
      adopted: {
        text: "About 15° head up, M&M's lower bound, going higher only while cerebral perfusion pressure stays at 60 mm Hg or more.",
        why: "In supine craniotomies, each 5° of head-up tilt to 15° lowered ICP and MAP; dural tension stopped improving after 10°, CPP fell at 10–15°, and 15° was optimal for most patients.",
        sources: ["mm7-ch27", "lit-tankisi2007", "lit-haure2003"],
      },
    },
    {
      topic: "Nitrous oxide",
      detail:
        "Jaffe 6e 1.1 maintains with a volatile in 50:50 O₂/N₂O, replacing N₂O with propofol when more ICP control is needed. M&M 7e ch 27: N₂O enlarges entrained air and pneumocephalus and is rarely used for sitting craniotomies.",
      sources: [J11, MM27],
    },
    {
      topic: "Esmolol at intubation",
      detail:
        "M&M 7e ch 27 prints the esmolol dose for intubation in micrograms (0.5–1.0 mcg/kg); M&M 7e ch 14, the drug chapter, gives a bolus of 0.2–0.5 mg/kg for laryngoscopy and intubation.",
      sources: [MM27, "mm7-ch14"],
      adopted: {
        text: "Esmolol 0.2–0.5 mg/kg IV before laryngoscopy, the dose in M&M's drug chapter; where pressure must not fall, a slower load and an infusion instead of one large bolus.",
        why: "In 38 trials with 2,009 patients, esmolol blunted the heart-rate and pressure rise at intubation in proportion to dose; a 200 mg bolus lowered diastolic pressure considerably, and the authors preferred an infusion.",
        sources: ["mm7-ch14", "lit-figueredo2001"],
      },
    },
  ],
};

const J61 = "jaffe6-6.1";
const MM22 = "mm7-ch22";

/**
 * M-08: coronary artery bypass grafting on pump, from Jaffe 6e 6.1 (CABG, its anesthetic considerations, and the
 * cardiopulmonary bypass segment at the start of the section) and M&M 7e ch 22 (Anesthesia for Cardiovascular Surgery:
 * preinduction, induction, prebypass, bypass, termination, postbypass and postoperative periods), read 8 Dec 2026.
 * Not copied: M&M's high-dose opioid technique (fentanyl 50–100 mcg/kg), described there as a historical technique.
 */
const cabg: CaseChecklist = {
  setupId: "setup-cabg",
  curated: true,
  phases: [
    {
      phase: "Before you go in",
      items: [
        {
          text: "High risk: EF under 40%, LVEDP over 18 mm Hg, CI under 2.0, left main or three-vessel disease, recent MI, valve disease, postinfarction VSD, old age.",
          sources: [J61],
          section: "preop",
          kind: "know",
        },
        {
          text: "Ask about angina pattern, exercise tolerance, heart failure, MI within 6 months, arrhythmias, carotid and aortic disease and previous stroke; read the catheterization, echo and stress test.",
          sources: [J61, MM22],
          section: "preop",
          kind: "do",
        },
        {
          text: "Assess lung, neurological and kidney function: impairment before surgery predisposes to complications after it.",
          sources: [MM22],
          section: "preop",
          kind: "do",
        },
        {
          text: "Continue nitrates, beta-blockers, calcium channel blockers, antiarrhythmics and antihypertensives on the day of surgery; hold ACE inhibitors, ARBs and diuretics.",
          sources: [J61],
          section: "preop",
          kind: "do",
        },
        {
          text: "Heparin usually stops 6–8 h before (sometimes continued into the OR); recent fibrinolytics or glycoprotein IIb/IIIa inhibitors raise bleeding risk.",
          sources: [J61, MM22],
          section: "preop",
          kind: "do",
        },
        {
          text: "Labs: Hb/Hct, platelets and PTT as indicated, creatinine, BUN, K⁺, glucose; type and cross 2–4 units, with blood in the room for a redo sternotomy.",
          sources: [J61, MM22],
          section: "preop",
          kind: "do",
        },
        {
          text: "Premedication: small IV midazolam doses before the OR (1–5 mg, less for very sick patients); avoid longer-acting agents such as lorazepam to allow fast-tracking.",
          sources: [J61, MM22],
          section: "preop",
          kind: "do",
        },
        {
          text: "Emergency revascularization: full stomach (rapid sequence despite ischemia), recent fibrinolytics, inotropes, and often an IABP before induction.",
          sources: [J61],
          section: "preop",
          kind: "do",
        },
        {
          text: "Acetaminophen 1000 mg PO; plan parasternal, paravertebral or chest wall blocks with the surgeon.",
          sources: [J61],
          section: "preop",
          kind: "do",
        },
      ],
    },
    {
      phase: "Room and drugs",
      items: [
        {
          text: "Check machine, monitors, infusion pumps and blood warmer before the patient arrives; have one vasoconstrictor and one vasodilator infusion ready before the start.",
          sources: [MM22],
          section: "room",
          kind: "do",
        },
        {
          text: "Two or more large-bore IVs (M&M 16 gauge or larger; Jaffe 14 gauge × 1–2), one central; keep one port for infusions and give boluses elsewhere.",
          sources: [J61, MM22],
          section: "lines",
          kind: "do",
        },
        {
          text: "Arterial line before induction under generous local; not in the arm of a radial artery harvest or a previous brachial cutdown; keep a backup cuff.",
          sources: [J61, MM22],
          section: "lines",
          kind: "do",
        },
        {
          text: "Five-lead ECG with leads II and V5; TEE; CVP for good LV function, PA catheter for poor LV function, pulmonary hypertension or complex surgery.",
          sources: [J61, MM22],
          section: "lines",
          kind: "do",
        },
        {
          text: "Temperatures: bladder or rectal, esophageal and PA blood; urinary catheter after induction. Red urine suggests hemolysis or a transfusion reaction.",
          sources: [MM22],
          section: "lines",
          kind: "do",
        },
        {
          text: "Antifibrinolytic: aminocaproic acid 5–10 g then 1 g/h, or tranexamic acid 10–30 mg/kg then 1–10 mg/kg/h.",
          sources: [J61],
          section: "drugs",
          kind: "do",
        },
        {
          text: "CPB team ready; defibrillator and epicardial pacing; IABP available for high-risk patients; blood gases, Hb, K⁺, ionized calcium, glucose and ACT at hand.",
          sources: [J61, MM22],
          section: "room",
          kind: "do",
        },
      ],
    },
    {
      phase: "Induction",
      items: [
        {
          text: "Smooth, controlled induction titrated to cardiac function; treat a fall in BP over 20% with a vasopressor (phenylephrine 25–100 mcg, ephedrine 5–10 mg).",
          sources: [MM22],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Fentanyl 100–500 mcg or sufentanil 10–50 mcg, with propofol 0.5–1.5 mg/kg, etomidate 0.1–0.3 mg/kg or midazolam 50–350 mcg/kg.",
          sources: [J61],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Rocuronium 0.6–1 mg/kg; vecuronium with large opioid doses or beta-blockade can cause bradycardia.",
          sources: [J61, MM22],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Blunt laryngoscopy with opioid, esmolol 100–500 mcg/kg then 40–100 mcg/kg/min, nitroprusside 0.5–3 mcg/kg/min or lidocaine 1–2 mg/kg.",
          sources: [J61],
          section: "airway",
          kind: "do",
        },
        {
          text: "BP drifts down after intubation before incision: use small vasopressor doses rather than large fluid volumes, which add to hemodilution on bypass.",
          sources: [MM22],
          section: "conduct",
          kind: "do",
        },
        {
          text: "After intubation: ABG, Hct, K⁺ and glucose; baseline ACT (normal 90–130 s), best measured after skin incision.",
          sources: [J61, MM22],
          section: "conduct",
          kind: "do",
        },
      ],
    },
    {
      phase: "Before bypass",
      items: [
        {
          text: "Deepen anesthesia ahead of incision, sternotomy, sternal retraction and pericardial opening; watch for vagal bradycardia at retraction, especially with beta-blockers.",
          sources: [MM22],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Ischemia (ST change in II and V5, new V wave, new wall motion abnormality on TEE): treat its cause (rate, pressure, preload); NTG 0.5–2 mcg/kg/min.",
          sources: [J61],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Total fentanyl 10–20 mcg/kg or sufentanil 2–5 mcg/kg with midazolam; low-dose volatile with good LV function; no nitrous oxide (it expands air bubbles).",
          sources: [J61, MM22],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Heparin 3 mg/kg (about 300 U/kg), preferably by the surgeon into the atrium; ACT at 3 min, 400–500 s before bypass.",
          sources: [J61],
          section: "drugs",
          kind: "do",
        },
        {
          text: "ACT stays low after heparin: think of antithrombin III deficiency (give antithrombin III or FFP); with a history of HIT, check antibodies before heparin.",
          sources: [MM22],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Aortic cannulation: MAP about 70 or SBP under 100 mm Hg so the aortotomy does not extend.",
          sources: [J61],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Venous cannulation can cause atrial arrhythmias and brisk blood loss: have volume ready.",
          sources: [J61],
          section: "watch",
          kind: "know",
        },
      ],
    },
    {
      phase: "On bypass",
      items: [
        {
          text: "Once there is no pulmonary flow: stop ventilation, pull the PA catheter back 4–5 cm, stop unneeded infusions; ABG within 5 min.",
          sources: [J61],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Check pupils (one dilated pupil: inflow into the innominate artery); redose relaxant and amnestic against movement, shivering and awareness.",
          sources: [J61],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Flow about 2–2.5 L/min/m² (Jaffe allows 1.2–3), MAP 50–60 mm Hg, alpha-stat; ACT over 400 s every 20–30 min.",
          sources: [J61, MM22, "lit-vedel2018"],
          section: "conduct",
          kind: "do",
        },
        {
          text: "MAP under 30 mm Hg that persists: look for aortic dissection, poor venous return, pump failure or transducer error; arterial inflow pressure stays under 300 mm Hg.",
          sources: [MM22],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Hct over 25, K⁺ about 4.5, glucose hourly with insulin over 160 mg/dL, urine over 1 mL/kg/h.",
          sources: [J61],
          section: "conduct",
          kind: "do",
        },
      ],
    },
    {
      phase: "Coming off bypass",
      items: [
        {
          text: "Before weaning: core at least 36 °C, sinus rhythm or AV pacing, K⁺ 4.5–5.5, normal ionized calcium, Hct 24 or more, ventilation resumed.",
          sources: [J61],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Lidocaine 100–200 mg and magnesium sulfate 1–2 g before cross-clamp removal may lower fibrillation; internal defibrillation 5–10 J if needed.",
          sources: [MM22],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Radial pressure can read low after bypass (hand shunts open on rewarming); compare with central aortic pressure.",
          sources: [MM22],
          section: "lines",
          kind: "do",
        },
        {
          text: "Protamine about 1 mg per 100 U heparin (more adds bleeding), 10 mg test dose then slowly; ACT back to baseline. Fast protamine drops BP; rarely, pulmonary hypertension or anaphylaxis.",
          sources: [J61, MM22, "lit-meesters2016"],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Ventricular ectopy after bypass: correct K⁺ and magnesium, think of residual ischemia, treat with amiodarone.",
          sources: [MM22],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Keep systolic pressure down after bypass to protect the aortotomy and limit bleeding; lifting the heart to check grafts can drop BP abruptly.",
          sources: [J61, MM22],
          section: "conduct",
          kind: "do",
        },
      ],
    },
    {
      phase: "After the case",
      items: [
        {
          text: "Transport with ECG, arterial line and pulse oximetry, full O₂ cylinder and bag, spare tube, laryngoscope, succinylcholine and resuscitation drugs; structured ICU handoff.",
          sources: [MM22],
          section: "postop",
          kind: "do",
        },
        {
          text: "Fast-track extubation, often within 6 h with a lower-dose opioid technique; extubate only when strength has returned and hemodynamics are stable.",
          sources: [J61, MM22],
          section: "airway",
          kind: "do",
        },
        {
          text: "Chest tube drainage over 250–300 mL/h (10 mL/kg/h) in the first 2 h without a coagulopathy may need re-exploration; over 100 mL/h later is worrisome.",
          sources: [MM22],
          section: "postop",
          kind: "know",
        },
        {
          text: "Bleeding: rule out a surgical cause and residual heparin (ACT), then platelets; check PT, PTT, fibrinogen and TEG. Watch for tamponade.",
          sources: [J61, MM22],
          section: "postop",
          kind: "do",
        },
        {
          text: "Treat hypertension promptly (vasodilator or esmolol); replace potassium and magnesium; expect relative hypovolemia for several hours.",
          sources: [MM22],
          section: "postop",
          kind: "do",
        },
        {
          text: "Sedation: dexmedetomidine preferred over propofol; multimodal analgesia with a chest wall catheter or local infiltration; dexamethasone and ondansetron.",
          sources: [J61],
          section: "postop",
          kind: "do",
        },
      ],
    },
  ],
  differences: [
    {
      topic: "Bypass flow and pressure",
      detail:
        "Jaffe 6e 6.1: flows of 1.2–3 L/min/m² with pressures of 30–80 mm Hg; a MAP of 50–60 mm Hg is generally accepted. M&M 7e ch 22: most centers aim for 2–2.5 L/min/m² (50–60 mL/kg/min) and a MAP of 65–80 mm Hg in adults.",
      sources: [J61, MM22],
      adopted: {
        text: "Flow about 2–2.5 L/min/m², as M&M gives; a MAP of 50–60 mm Hg, as Jaffe gives, is acceptable.",
        why: "With flow fixed at 2.4 L/min/m², a blinded trial of 197 patients found a MAP target of 70–80 vs 40–50 mm Hg made no difference to new brain infarcts on MRI (56% vs 53%).",
        sources: ["mm7-ch22", "jaffe6-6.1", "lit-vedel2018"],
      },
    },
    {
      topic: "Heparin and ACT",
      detail:
        "Jaffe 6e 6.1: heparin 3 mg/kg (about 300 U/kg), ACT 400–500 s, 5000–10,000 U more on bypass if needed. M&M 7e ch 22: 300–400 U/kg, ACT over 400–480 s, 100 U/kg more if the ACT is under 400 s.",
      sources: [J61, MM22],
      adopted: {
        text: "Heparin about 300 U/kg (3 mg/kg) for an ACT of 400–500 s, with 5000–10,000 U more on bypass if needed, as Jaffe gives.",
        why: "No trial or guideline found settles this, so Gas follows Jaffe, the procedure-specific manual.",
        sources: ["jaffe6-6.1"],
        basis: "book",
      },
    },
    {
      topic: "Hematocrit",
      detail:
        "Jaffe 6e 6.1: acceptable on bypass unless under 25, 24 or more to wean, optimal about 30 for O₂ supply. M&M 7e ch 22: not much below 20% on bypass; over 22% ideally at weaning, though under 22% is not by itself a transfusion trigger; 25% or more at the end.",
      sources: [J61, MM22],
      adopted: {
        text: "Limit hemodilution so Hct stays about 24–25% or more on bypass and at weaning (Jaffe), but do not transfuse to reach it: transfuse below hemoglobin 7.5 g/dL.",
        why: "A lower nadir Hct on bypass was linked to kidney injury in 2661 patients, yet in TRICS III (5243 patients) a restrictive trigger of 7.5 g/dL was as safe as a liberal one with less blood.",
        sources: ["jaffe6-6.1", "mm7-ch22", "lit-barbu2024", "lit-mazer2017"],
      },
    },
    {
      topic: "Temperature to wean",
      detail:
        "Jaffe 6e 6.1: core temperature at least 36 °C. M&M 7e ch 22: at least 37 °C.",
      sources: [J61, MM22],
      adopted: {
        text: "Wean at a nasopharyngeal or PA temperature of at least 36 °C; rewarm no faster than 0.5 °C/min and keep arterial outlet blood under 37 °C.",
        why: "The STS/SCA/AmSECT guideline finds too little evidence to set a weaning temperature, but warns that outlet temperature underestimates brain temperature and caps it below 37 °C to avoid cerebral hyperthermia.",
        sources: ["jaffe6-6.1", "mm7-ch22", "lit-engelman2015"],
      },
    },
    {
      topic: "Systolic pressure after bypass",
      detail:
        "Jaffe 6e 6.1: limit SBP to 120 mm Hg. M&M 7e ch 22: keep systolic pressure under 140 mm Hg to minimize bleeding.",
      sources: [J61, MM22],
      adopted: {
        text: "Limit systolic pressure to 120 mm Hg after bypass, as Jaffe gives.",
        why: "No trial or guideline found settles this, so Gas follows Jaffe, the procedure-specific manual.",
        sources: ["jaffe6-6.1"],
        basis: "book",
      },
    },
    {
      topic: "Protamine",
      detail:
        "Both give 1–1.3 mg per 100 U heparin. Jaffe 6e 6.1: 10 mg test dose, then over 10–20 min. M&M 7e ch 22: over 5–10 min, or a set 3–4 mg/kg; recheck the ACT 3–5 min after.",
      sources: [J61, MM22],
      adopted: {
        text: "About 1 mg per 100 U of heparin, the low end of both books' range: 10 mg test dose, then over 10 min or more; recheck the ACT 3–5 min after.",
        why: "In on-pump CABG, a 0.8 ratio gave the same ACT as 1.3 with less 24-h blood loss (470 vs 615 mL) and fewer transfusions; model-based dosing below 1:1 gave better TEG clotting times.",
        sources: [
          "jaffe6-6.1",
          "mm7-ch22",
          "lit-meesters2016",
          "lit-miles2021",
        ],
      },
    },
    {
      topic: "PA catheter on bypass",
      detail:
        "Jaffe 6e 6.1: withdraw 4–5 cm. M&M 7e ch 22: retract 2–3 cm, inflate the balloon slowly afterward, and withdraw further if it wedges with under 1.5 mL of air.",
      sources: [J61, MM22],
      adopted: {
        text: "Withdraw the PA catheter 4–5 cm on bypass, as Jaffe gives.",
        why: "No trial or guideline found settles this, so Gas follows Jaffe, the procedure-specific manual.",
        sources: ["jaffe6-6.1"],
        basis: "book",
      },
    },
  ],
};

const J50 = "jaffe6-5.0";
const MM25 = "mm7-ch25";

/**
 * M-08: video-assisted thoracoscopic surgery, from Jaffe 6e 5.0 (VATS and robotic thoracic surgery and its
 * anesthetic considerations) and M&M 7e ch 25 (Anesthesia for Thoracic Surgery: lung separation, double-lumen tube
 * placement and checks, bronchial blockers, intraoperative management, one-lung ventilation and hypoxemia, VATS,
 * postoperative care), read 8 Dec 2026.
 */
const vats: CaseChecklist = {
  setupId: "setup-vats",
  curated: true,
  phases: [
    {
      phase: "Before you go in",
      items: [
        {
          text: "Judge tolerance of one-lung ventilation: dyspnea, cough, smoking, cyanosis, clubbing, wheeze; PFTs, ABG and CXR.",
          sources: [J50],
          section: "preop",
          kind: "do",
        },
        {
          text: "Read the chest CT for airway anomalies that could hinder a double-lumen tube, and note bullae, abscesses and effusions.",
          sources: [J50, MM25],
          section: "preop",
          kind: "do",
        },
        {
          text: "Treat infection and bronchospasm and stop smoking before surgery; avoid heavy sedation.",
          sources: [J50],
          section: "preop",
          kind: "do",
        },
        {
          text: "Supraventricular arrhythmias are common after thoracic surgery and rise with age and the amount of lung resected.",
          sources: [MM25],
          section: "preop",
          kind: "know",
        },
        {
          text: "Plan analgesia with the surgeon (paravertebral, epidural or intercostal); antiplatelet and anticoagulant drugs may rule out an epidural.",
          sources: [J50, MM25],
          section: "preop",
          kind: "do",
        },
        {
          text: "Acetaminophen 1000 mg PO; aprepitant 40–80 mg PO for a history of severe PONV.",
          sources: [J50],
          section: "preop",
          kind: "do",
        },
        {
          text: "Confirm the operative side on recent imaging in the OR.",
          sources: [J50],
          section: "preop",
          kind: "do",
        },
      ],
    },
    {
      phase: "Room and drugs",
      items: [
        {
          text: "Single- and double-lumen tubes in several sizes, a fiberoptic bronchoscope, a tube exchanger long enough for a double-lumen tube, a CPAP system and a bronchodilator adapter.",
          sources: [MM25],
          section: "airway",
          kind: "do",
        },
        {
          text: "Lubricate the bronchoscope with a glycol or silicone ointment, not aqueous jelly.",
          sources: [J50],
          section: "airway",
          kind: "do",
        },
        {
          text: "Standard monitors; arterial line for limited pulmonary reserve, significant cardiovascular disease or a large tumor.",
          sources: [J50, MM25],
          section: "lines",
          kind: "do",
        },
        {
          text: "IV 16–18 gauge × 1; blood warmer and rapid infuser when major blood loss is possible; conversion to thoracotomy is about 4%.",
          sources: [J50, MM25],
          section: "lines",
          kind: "do",
        },
        {
          text: "Restrictive fluids (balanced salt about 2 mL/kg/h): excess fluid promotes lung injury and dependent-lung edema during one-lung ventilation.",
          sources: [J50, MM25],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Robotic cases: extend lines and the circuit; access to the patient is limited once the robot is in place.",
          sources: [J50],
          section: "room",
          kind: "do",
        },
      ],
    },
    {
      phase: "Induction and lung isolation",
      items: [
        {
          text: "Preoxygenate; deepen anesthesia before laryngoscopy (opioid, more induction agent or a volatile) to prevent reflex bronchospasm and a pressor response.",
          sources: [MM25],
          section: "airway",
          kind: "do",
        },
        {
          text: "Double-lumen tube or bronchial blocker to collapse the operative lung; double-lumen tubes are used most, left-sided for nearly every case.",
          sources: [J50, MM25],
          section: "airway",
          kind: "do",
        },
        {
          text: "Left double-lumen tube: turn it 90° toward the bronchus once past the cords; average depth about 29 cm at the teeth; confirm with the bronchoscope.",
          sources: [MM25],
          section: "airway",
          kind: "do",
        },
        {
          text: "Through the tracheal lumen: carina in view, blue bronchial cuff just below it; inflate the bronchial cuff (1–2 mL) only until the leak stops.",
          sources: [MM25],
          section: "airway",
          kind: "do",
        },
        {
          text: "Bronchial blocker: place and inflate (4–8 mL) under direct vision; the lung collapses more slowly and the blocker dislodges more often than a double-lumen tube.",
          sources: [MM25],
          section: "airway",
          kind: "do",
        },
        {
          text: "Double-lumen tube will not pass: intubate with a single-lumen tube, then exchange over a tube exchanger.",
          sources: [MM25],
          section: "airway",
          kind: "do",
        },
        {
          text: "Children: lung isolation may not be achievable; CO₂ chest insufflation is described but risky.",
          sources: [J50],
          section: "airway",
          kind: "know",
        },
      ],
    },
    {
      phase: "Positioning",
      items: [
        {
          text: "Recheck tube position with the bronchoscope after turning lateral: the tube moves relative to the carina.",
          sources: [MM25],
          section: "airway",
          kind: "do",
        },
        {
          text: "Axillary roll (check the radial pulse; oximeter on the down arm), head and neck neutral, arms padded, pillows between the legs, no pressure on the eyes or down ear.",
          sources: [J50, MM25],
          section: "room",
          kind: "do",
        },
      ],
    },
    {
      phase: "During the case",
      items: [
        {
          text: "Speed collapse: start one-lung ventilation early with FiO₂ 1.0, gentle suction on the operative lung, trocars open to air for 30–60 s.",
          sources: [J50],
          section: "airway",
          kind: "do",
        },
        {
          text: "Protective one-lung ventilation: tidal volume under 6 mL/kg, plateau under 25 and peak under 35 cm H₂O, PEEP and recruitment; accept hypercapnia if saturation is good.",
          sources: [MM25],
          section: "airway",
          kind: "do",
        },
        {
          text: "Volatile 0.6–1 MAC (little effect on hypoxic pulmonary vasoconstriction below 1 MAC), no N₂O; short-acting relaxant; remifentanil 0.1–0.2 mcg/kg/min is an option.",
          sources: [J50, MM25],
          section: "drugs",
          kind: "do",
        },
        {
          text: "CO₂ insufflation: a sudden rise in intrathoracic pressure causes hypotension, bradycardia and hypoxemia; absorbed CO₂ raises PaCO₂; gas embolism is possible.",
          sources: [J50],
          section: "watch",
          kind: "know",
        },
        {
          text: "End-tidal CO₂ can misread PaCO₂ during one-lung ventilation: check arterial gases.",
          sources: [MM25],
          section: "airway",
          kind: "do",
        },
        {
          text: "Before closure: stump leak test at 30 cm H₂O; reinflate the operative lung gradually, peak under 30 cm H₂O.",
          sources: [MM25],
          section: "conduct",
          kind: "do",
        },
      ],
    },
    {
      phase: "Hypoxemia on one-lung ventilation",
      items: [
        {
          text: "Check tube or blocker position with the bronchoscope and suction both lumens.",
          sources: [MM25],
          section: "watch",
          kind: "know",
        },
        {
          text: "FiO₂ 1.0; recruit the ventilated lung and give it enough, not excessive, PEEP.",
          sources: [MM25],
          section: "watch",
          kind: "know",
        },
        {
          text: "CPAP or oxygen to the operative lung, carefully during VATS: inflation blocks the surgeon's view.",
          sources: [MM25],
          section: "watch",
          kind: "know",
        },
        {
          text: "Severe hypoxemia: return to two-lung ventilation.",
          sources: [MM25],
          section: "watch",
          kind: "know",
        },
        {
          text: "COPD with sudden severe hypoxemia: suspect pneumothorax on the ventilated side; stop surgery, reexpand the operative lung and place a chest tube on the other side.",
          sources: [MM25],
          section: "watch",
          kind: "know",
        },
      ],
    },
    {
      phase: "After the case",
      items: [
        {
          text: "Extubate in the OR once standard criteria are met; for postoperative ventilation, change the double-lumen tube to a single-lumen tube over an exchanger.",
          sources: [J50, MM25],
          section: "airway",
          kind: "do",
        },
        {
          text: "Ketorolac 30 mg with IV or PCA opioid; intercostal blocks or local infiltration (repeat blocks placed more than 4 h before).",
          sources: [J50],
          section: "postop",
          kind: "do",
        },
        {
          text: "Intrapleural 0.25% bupivacaine with 1:200,000 epinephrine 0.5 mL/kg through the chest tube after reexpansion, before suction.",
          sources: [J50],
          section: "postop",
          kind: "do",
        },
        {
          text: "Bleeding: chest tube drainage over 200 mL/h, hypotension, tachycardia, falling hematocrit; treat new supraventricular tachycardia promptly.",
          sources: [MM25],
          section: "postop",
          kind: "do",
        },
        {
          text: "Semi-upright over 30°, oxygen, incentive spirometry, ECG monitoring and a CXR for tube position and lung expansion.",
          sources: [MM25, J50],
          section: "postop",
          kind: "do",
        },
        {
          text: "Air leak without a chest tube can become tension pneumothorax: 14-gauge catheter in the 2nd intercostal space, midclavicular line, then a chest tube.",
          sources: [J50],
          section: "postop",
          kind: "do",
        },
        {
          text: "Dexamethasone and ondansetron; pain can be moderate to severe, and chronic pain is not uncommon.",
          sources: [J50],
          section: "postop",
          kind: "do",
        },
      ],
    },
  ],
  differences: [
    {
      topic: "Oxygen during one-lung ventilation",
      detail:
        "Jaffe 6e 5.0: FiO₂ 1.0 at the start of one-lung ventilation to speed collapse, O₂ 60–100% for maintenance. M&M 7e ch 25: a lower FiO₂ (50–80%) as part of protective ventilation, given growing evidence of oxygen toxicity; FiO₂ 1.0 is a step for hypoxemia.",
      sources: [J50, MM25],
      adopted: {
        text: "M&M: FiO₂ 50–80% during one-lung ventilation; FiO₂ 1.0 only briefly to speed collapse (Jaffe) and again for hypoxemia.",
        why: "Reviews of lung-protective one-lung ventilation list a low inspired oxygen fraction alongside small tidal volumes, PEEP and low airway pressures.",
        sources: ["mm7-ch25", "jaffe6-5.0", "lit-lederman2019"],
      },
    },
    {
      topic: "Venous access",
      detail:
        "Jaffe 6e 5.0, for VATS: one 16–18 gauge IV. M&M 7e ch 25, for all open thoracic procedures: at least one 14- or 16-gauge line, with a blood warmer and rapid infuser when extensive blood loss is expected.",
      sources: [J50, MM25],
      adopted: {
        text: "One 16–18 gauge IV for VATS, as Jaffe gives; open thoracic cases need more.",
        why: "No trial or guideline found settles this, so Gas follows Jaffe, the procedure-specific manual.",
        sources: ["jaffe6-5.0"],
        basis: "book",
      },
    },
    {
      topic: "Regional analgesia",
      detail:
        "Jaffe 6e 5.0: intercostal or multilevel paravertebral blocks, paravertebral or epidural catheters for compromised patients, likely conversion or decortication, and intrapleural bupivacaine. M&M 7e ch 25 adds erector spinae blocks, liposomal bupivacaine and wound catheters, and notes that antithrombotic drugs increasingly rule out epidurals.",
      sources: [J50, MM25],
      adopted: {
        text: "Paravertebral or erector spinae plane block first, serratus anterior plane block second, on top of acetaminophen and an NSAID; opioids for rescue only.",
        why: "The PROSPECT review of 69 trials after VATS recommends basic analgesia plus a paravertebral or erector spinae plane block as first choice and a serratus anterior block as second.",
        sources: ["mm7-ch25", "jaffe6-5.0", "lit-feray2022"],
      },
    },
  ],
};

const J30 = "jaffe6-3.0";
const J123 = "jaffe6-12.3";
const MM42 = "mm7-ch42";

/**
 * M-08: tonsillectomy and adenoidectomy, from Jaffe 6e 3.0 (adult tonsillectomy and its anesthetic considerations)
 * and 12.3 (pediatric), and M&M 7e ch 42 (tonsillectomy and adenoidectomy, recent URI, extubation, Down syndrome),
 * read 8 Dec 2026.
 */
const tonsillectomy: CaseChecklist = {
  setupId: "setup-tonsillectomy",
  curated: true,
  phases: [
    {
      phase: "Before you go in",
      items: [
        {
          text: "Ask about snoring and sleep apnea (difficult mask ventilation and intubation), pulmonary hypertension or right heart failure, and family anesthetic problems.",
          sources: [J30, J123],
          section: "preop",
          kind: "do",
        },
        {
          text: "Postpone for an acute URI (purulent secretions, fever) or a suspected clotting problem.",
          sources: [J30, MM42],
          section: "preop",
          kind: "do",
        },
        {
          text: "Bleeding history guides labs: CBC, platelets, PT, INR and PTT only if positive; ask about aspirin.",
          sources: [J30, J123],
          section: "preop",
          kind: "do",
        },
        {
          text: "Document loose teeth and warn parents: the mouth gag can dislodge them.",
          sources: [J30, J123],
          section: "preop",
          kind: "do",
        },
        {
          text: "Down syndrome or skeletal dysplasia: atlantoaxial instability (avoid neck extension), heart disease, a difficult airway and a smaller tube than age predicts.",
          sources: [J30, J123, MM42],
          section: "preop",
          kind: "do",
        },
        {
          text: "Admit severe OSA, children under 2 and those with comorbidity overnight.",
          sources: [J123],
          section: "preop",
          kind: "do",
        },
        {
          text: "Severe OSA: reduced-dose oral midazolam under monitoring, or intranasal dexmedetomidine 1–2 mcg/kg 45–60 min before; watch SpO₂ after premedication.",
          sources: [J123],
          section: "preop",
          kind: "do",
        },
        {
          text: "Adults: acetaminophen 500–1000 mg PO; aprepitant 40–80 mg PO for a history of severe PONV.",
          sources: [J30],
          section: "preop",
          kind: "do",
        },
      ],
    },
    {
      phase: "Room and drugs",
      items: [
        {
          text: "IV 18 gauge in adults, 20 gauge in children; balanced salt 2–4 mL/kg/h in adults.",
          sources: [J30],
          section: "lines",
          kind: "do",
        },
        {
          text: "6.0 mm reinforced tube (resists gag compression better than an oral RAE), other sizes, rubber-tipped suction.",
          sources: [J30],
          section: "airway",
          kind: "do",
        },
        {
          text: "An anticholinergic decreases pharyngeal secretions; some surgeons ask for one.",
          sources: [MM42, J30],
          section: "drugs",
          kind: "know",
        },
      ],
    },
    {
      phase: "Induction",
      items: [
        {
          text: "Adults: propofol 2 mg/kg and fentanyl 2–3 mcg/kg suit most; relax for exposure and to stop swallowing.",
          sources: [J30],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Airway obstruction or apnea: inhalational induction without relaxant until positive-pressure ventilation is shown to work.",
          sources: [MM42],
          section: "airway",
          kind: "do",
        },
        {
          text: "Hard mask ventilation: an oral, not nasal, airway (large adenoids bleed); CPAP 10–20 cm H₂O relieves obstruction.",
          sources: [J30, J123],
          section: "airway",
          kind: "do",
        },
        {
          text: "Peritonsillar abscess: trismus usually resolves after induction and relaxation; place the blade gently to avoid rupture or bleeding; no lightwand.",
          sources: [J30],
          section: "airway",
          kind: "do",
        },
        {
          text: "Tape the tube midline to the lower lip, deep enough for the cuff to clear the cords.",
          sources: [J30, J123],
          section: "airway",
          kind: "do",
        },
      ],
    },
    {
      phase: "During the case",
      items: [
        {
          text: "Check the tube (chest movement, equal breath sounds, normal peak pressure) before and after every gag placement or move: it can kink, block, slip into a bronchus or come out.",
          sources: [J30, J123, MM42],
          section: "airway",
          kind: "do",
        },
        {
          text: "Keep relaxation until the gag is out: movement against it can injure the neck.",
          sources: [J30],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Gag opening and dissection are very stimulating: keep anesthesia deep enough, treating moderate hypotension with vasoactive drugs rather than very deep anesthesia.",
          sources: [J30],
          section: "conduct",
          kind: "do",
        },
        {
          text: "FiO₂ 30% or less with cautery near open oxygen.",
          sources: [J123],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Dexamethasone (4–12 mg in adults, 0.5 mg/kg in children) and ondansetron 0.1 mg/kg up to 4 mg.",
          sources: [J30, J123],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Children: fentanyl 1–2 mcg/kg, hydromorphone 2–5 mcg/kg or morphine 0.05–0.1 mg/kg, titrated carefully in OSA; dexmedetomidine spares opioids.",
          sources: [J123],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Watch for hidden blood loss: swallowed blood goes unseen, so follow the suction canister and talk to the surgeon.",
          sources: [J30, MM42],
          section: "watch",
          kind: "know",
        },
      ],
    },
    {
      phase: "Emergence",
      items: [
        {
          text: "Remove the throat pack; gently inspect and suction the pharynx, and suction the stomach.",
          sources: [J30, J123, MM42],
          section: "airway",
          kind: "do",
        },
        {
          text: "Extubate awake (less aspiration) or deep in the tonsillar position (lateral, head down; less laryngospasm and coughing); the stage in between is the most hazardous.",
          sources: [J30, MM42],
          section: "airway",
          kind: "do",
        },
        {
          text: "Laryngospasm: 100% O₂, jaw thrust and CPAP, then rapid sequence intubation if it persists.",
          sources: [J30],
          section: "watch",
          kind: "know",
        },
      ],
    },
    {
      phase: "After the case",
      items: [
        {
          text: "Bleeding: restlessness, pallor, tachycardia, hypotension and frequent swallowing; hypovolemia can come before visible blood.",
          sources: [MM42, J30],
          section: "postop",
          kind: "know",
        },
        {
          text: "Return for bleeding: restore volume first unless the airway is threatened; empty the stomach, then rapid sequence induction with strong suction and blood ready.",
          sources: [MM42, J123],
          section: "postop",
          kind: "do",
        },
        {
          text: "Obstruction is commoner under 2 years (CPAP, oral airway, PICU, rarely reintubation); a retained throat pack obstructs (Magill forceps).",
          sources: [J123],
          section: "postop",
          kind: "know",
        },
        {
          text: "Reduced opioid doses in OSA (respiratory depression risk for 24 h); acetaminophen 10 mg/kg alternating with ibuprofen 7.5 mg/kg; never codeine.",
          sources: [J123],
          section: "postop",
          kind: "do",
        },
        {
          text: "Adults: fentanyl in PACU, then morphine or hydromorphone; ibuprofen works as well as acetaminophen-opioid combinations; ice water or lidocaine mouth rinse.",
          sources: [J30],
          section: "postop",
          kind: "do",
        },
        {
          text: "Postoperative vomiting is common; postobstructive pulmonary edema is rare.",
          sources: [MM42, J30],
          section: "postop",
          kind: "know",
        },
      ],
    },
  ],
  differences: [
    {
      topic: "Induction with obstruction",
      detail:
        "Jaffe 6e 12.3: IV propofol induction can be faster and safer with severe OSA. M&M 7e ch 42: a history of obstruction or apnea suggests an inhalational induction without paralysis until positive-pressure ventilation is established.",
      sources: [J123, MM42],
      adopted: {
        text: "Children at high respiratory risk (recent URI, wheeze, smoke exposure): IV propofol induction (Jaffe). Known airway obstruction: keep spontaneous breathing and give no relaxant until mask ventilation works, whichever induction (M&M).",
        why: "In an RCT of 300 high-risk children, IV propofol cut respiratory events against sevoflurane (26 vs 43%; at induction 11 vs 32%); a meta-analysis of four trials pointed the same way without reaching significance.",
        sources: [
          "jaffe6-12.3",
          "mm7-ch42",
          "lit-ramgolam2018",
          "lit-porter2020",
        ],
      },
    },
    {
      topic: "Awake or deep extubation",
      detail:
        "Jaffe 6e 3.0: awake once following commands; deep in the tonsillar position for small children, not routine in adults. Jaffe 6e 12.3: awake or deep. M&M 7e ch 42: deep lowers laryngospasm and coughing, but awake is generally preferred to reduce aspiration.",
      sources: [J30, J123, MM42],
      adopted: {
        text: "Either is acceptable, as Jaffe gives: deep removal means less coughing but more airway obstruction afterward, and no difference in laryngospasm.",
        why: "A 2026 meta-analysis of seven studies (1571 children, mostly tonsillectomy) found deep removal cut cough (RR 0.57) and raised airway obstruction (RR 1.82), with laryngospasm unchanged (RR 0.99).",
        sources: ["jaffe6-12.3", "mm7-ch42", "lit-pivetta2026"],
      },
    },
    {
      topic: "Overnight admission",
      detail:
        "Jaffe 6e 12.3: severe OSA, children under 2 and those with comorbidity. M&M 7e ch 42: children under 3 may be admitted; sleep apnea and recent infection may call for admission.",
      sources: [J123, MM42],
      adopted: {
        text: "Admit for overnight monitoring children under 3, as M&M gives, and those with severe OSA (AHI 10 or more, or an SpO₂ nadir under 80%).",
        why: "The 2019 AAO-HNS tonsillectomy guideline recommends overnight inpatient monitoring after tonsillectomy for children under 3 years or with severe OSA defined by those polysomnography thresholds.",
        sources: ["mm7-ch42", "lit-mitchell2019"],
      },
    },
    {
      topic: "Recent URI",
      detail:
        "Jaffe 6e 3.0: postpone elective surgery for an acute URI (purulent secretions, fever) for 7–14 days. M&M 7e ch 42: a viral infection within 2–4 weeks raises the risk of wheezing about 10-fold and laryngospasm 5-fold; whether to proceed depends on severity, urgency and other illness.",
      sources: [J30, MM42],
      adopted: {
        text: "Postpone elective surgery about 2 weeks after a URI with fever or purulent secretions; symptoms 2–4 weeks earlier do not raise the risk.",
        why: "In 9297 children, URI symptoms on the day or within 2 weeks doubled perioperative respiratory events (relative risk 2.05 and 2.34); symptoms 2–4 weeks before did not (0.66).",
        sources: ["jaffe6-3.0", "mm7-ch42", "lit-vonungern2010"],
      },
    },
    {
      topic: "Tube or LMA",
      detail:
        "Jaffe 6e 3.0: a flexible LMA is a safe alternative, used more outside the United States. Jaffe 6e 12.3 prefers a tube. M&M 7e ch 42: a reinforced or preformed tube to resist kinking by the mouth gag.",
      sources: [J30, J123, MM42],
      adopted: {
        text: "A reinforced or preformed tube is the default (M&M, Jaffe 12.3); a flexible LMA is a safe alternative in selected patients with an experienced team (Jaffe 3.0).",
        why: "A meta-analysis of 12 studies (4176 patients) found no more respiratory events with an LMA and shorter surgery and emergence, but 8% needed conversion to a tube.",
        sources: ["jaffe6-3.0", "mm7-ch42", "lit-khoury2024"],
      },
    },
  ],
};

const J14 = "jaffe6-1.4";

/**
 * M-08a: carotid endarterectomy, from Jaffe 6e 1.4 and M&M 7e ch 22 (anesthesia for carotid artery surgery: general and
 * regional anesthesia, cerebral monitoring), read 8 Dec 2026.
 */
const cea: CaseChecklist = {
  setupId: "setup-carotid-endarterectomy",
  curated: true,
  phases: [
    {
      phase: "Before you go in",
      items: [
        {
          text: "Look for coronary disease, hypertension, diabetes and lung disease: myocardial infarction is the most common major complication.",
          sources: [J14, MM22],
          section: "preop",
          kind: "do",
        },
        {
          text: "Document any existing neurologic deficit so a new one can be recognized after surgery.",
          sources: [MM22],
          section: "preop",
          kind: "do",
        },
        {
          text: "Postpone for severe uncontrolled hypertension, uncontrolled diabetes or recent MI unless it is an emergency; angina stable, no overt heart failure.",
          sources: [J14, MM22],
          section: "preop",
          kind: "do",
        },
        {
          text: "Measure BP in both arms and use the higher arm.",
          sources: [J14],
          section: "preop",
          kind: "do",
        },
        {
          text: "Continue antihypertensives, other cardiac drugs and aspirin on schedule.",
          sources: [J14, MM22],
          section: "preop",
          kind: "do",
        },
        {
          text: "Rehearse the operative head position: dizziness or diplopia means vertebrobasilar compromise; never test by compressing the carotid.",
          sources: [J14],
          section: "preop",
          kind: "do",
        },
        {
          text: "Light premedication only (reassurance, or midazolam 1–3 mg rather than opioids): older patients are sensitive, and sedation blurs a new deficit.",
          sources: [J14, MM22],
          section: "preop",
          kind: "do",
        },
      ],
    },
    {
      phase: "Room and drugs",
      items: [
        {
          text: "Arterial line (before induction if symptomatic), transducer at the tragus; ECG with a V4 or V5 lead and ST analysis.",
          sources: [J14, MM22],
          section: "lines",
          kind: "do",
        },
        {
          text: "Cerebral monitoring by local practice (EEG, stump pressure, cerebral oximetry, SSEP, transcranial Doppler); none reliably predicts the need for a shunt.",
          sources: [J14, MM22],
          section: "lines",
          kind: "do",
        },
        {
          text: "Two 16 G IVs; glucose-free NS or LR 5–10 mL/kg/h; treat glucose over 180 mg/dL.",
          sources: [J14, MM22],
          section: "lines",
          kind: "do",
        },
        {
          text: "Phenylephrine and nitroglycerin infusions, esmolol, labetalol, clevidipine or nicardipine, atropine, heparin and protamine.",
          sources: [J14, MM22],
          section: "drugs",
          kind: "do",
        },
      ],
    },
    {
      phase: "Induction",
      items: [
        {
          text: "Propofol 1–2 mg/kg titrated (etomidate 0.1–0.4 mg/kg if unstable); fentanyl 2–5 mcg/kg, remifentanil 1–3 mcg/kg or a small β-blocker dose to blunt intubation.",
          sources: [J14, MM22],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Vecuronium 0.15 mg/kg or rocuronium 0.6 mg/kg.",
          sources: [J14],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Cuff at the lowest pressure that seals: the recurrent laryngeal nerve can be trapped between cuff and retractor.",
          sources: [J14],
          section: "airway",
          kind: "do",
        },
        {
          text: "Awake alternative: cervical plexus block with local infiltration and minimal sedation; test consciousness, speech and contralateral grip during clamping.",
          sources: [J14, MM22],
          section: "blocks",
          kind: "do",
        },
      ],
    },
    {
      phase: "During the case",
      items: [
        {
          text: "MAP at or slightly above the usual awake value (about 90–110 mm Hg during clamping); phenylephrine in small increments.",
          sources: [J14, MM22],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Avoid tachycardia; nitroglycerin for mild to moderate hypertension; nicardipine, nitroprusside or clevidipine when marked.",
          sources: [MM22],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Normocapnia (hypercapnia can steal flow, marked hypocapnia lowers cerebral perfusion) and steady depth so the EEG stays readable.",
          sources: [MM22, J14],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Heparin before clamping, ACT about twice baseline (dose: see differences).",
          sources: [J14, MM22],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Bradycardia or heart block from carotid sinus traction: atropine; lidocaine at the bulb can prevent it, though the injection itself can slow the heart.",
          sources: [MM22, J14],
          section: "watch",
          kind: "know",
        },
        {
          text: "Shunt if monitoring shows ischemia on clamping; EEG changes lasting over 10 min may mean a new deficit.",
          sources: [MM22, J14],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Record total occlusion time.",
          sources: [J14],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Dexamethasone 4 mg; no long-acting opioids or scopolamine patches, which cloud the neurologic exam.",
          sources: [J14],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Protamine (about 0.5 mg per 100 U heparin) slowly, once the artery is reopened and bleeding is controlled.",
          sources: [J14, MM22],
          section: "drugs",
          kind: "do",
        },
      ],
    },
    {
      phase: "Emergence",
      items: [
        {
          text: "Fast, smooth emergence for an early neurologic exam; wean vasopressors and be ready for hypertension and tachycardia (labetalol, or esmolol with nitroglycerin).",
          sources: [J14, MM22],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Ondansetron 4 mg 30 min before the end; acetaminophen 1 g.",
          sources: [J14],
          section: "drugs",
          kind: "do",
        },
        {
          text: "A new deficit on waking: immediate re-exploration or angiography.",
          sources: [J14],
          section: "conduct",
          kind: "do",
        },
      ],
    },
    {
      phase: "After the case",
      items: [
        {
          text: "Keep MAP 80–100 mm Hg: hypertension risks bleeding, MI and hyperperfusion; the denervated baroreceptor makes BP labile.",
          sources: [J14, MM22],
          section: "postop",
          kind: "do",
        },
        {
          text: "Give oxygen: the denervated carotid body blunts the response to hypoxemia.",
          sources: [J14, MM22],
          section: "postop",
          kind: "do",
        },
        {
          text: "Watch the neck: a hematoma threatening the airway may need the wound opened, before reintubation if possible.",
          sources: [J14, MM22],
          section: "postop",
          kind: "do",
        },
        {
          text: "Hoarseness or tongue deviation to the operated side: recurrent laryngeal or hypoglossal nerve retraction, usually transient.",
          sources: [MM22, J14],
          section: "postop",
          kind: "know",
        },
        {
          text: "Monitored bed 3–24 h; aspirin from day 1; fentanyl 25–50 mcg as needed.",
          sources: [J14],
          section: "postop",
          kind: "do",
        },
      ],
    },
  ],
  differences: [
    {
      topic: "Heparin dose",
      detail:
        "Jaffe 6e 1.4: heparin 100 U/kg IV before clamping, ACT about twice baseline. M&M 7e ch 22: heparin 5000–7500 units IV before carotid occlusion.",
      sources: [J14, MM22],
      adopted: {
        text: "Heparin 100 U/kg IV before clamping, aiming for an ACT about twice baseline, as Jaffe gives.",
        why: "No trial or guideline found settles this, so Gas follows Jaffe, the procedure-specific manual.",
        sources: ["jaffe6-1.4"],
        basis: "book",
      },
    },
    {
      topic: "Stump pressure",
      detail:
        "Jaffe 6e 1.4: ischemia is rare with a stump pressure above 40 mm Hg (its procedure summary uses 50). M&M 7e ch 22: consider a shunt below 50 mm Hg.",
      sources: [J14, MM22],
      adopted: {
        text: "Treat a mean stump pressure under 40 mm Hg (some centres use 50) as a shunt indication, ideally combined with a second monitor such as cerebral oximetry or EEG.",
        why: "A 300-patient series shunting for stump pressure under 40 or a 10% oximetry drop almost eliminated clamp ischemia; reviews note stump pressure alone has a wide range and no monitor is clearly best.",
        sources: ["jaffe6-1.4", "lit-findlay2017", "lit-bozzani2022"],
      },
    },
    {
      topic: "Cervical plexus block",
      detail:
        "Jaffe 6e 1.4: superficial and deep cervical plexus blocks plus a field block. M&M 7e ch 22: the superficial block is enough and the deep block is not required; many patients need local anesthetic from the surgeon into the carotid sheath.",
      sources: [J14, MM22],
      adopted: {
        text: "Superficial (or intermediate) cervical plexus block, as M&M gives, with the surgeon adding local anesthetic in the carotid sheath as needed; skip the deep injection.",
        why: "A review of 69 papers (about 10,000 blocks) found deep or combined blocks had more needle-related serious complications (odds ratio 2.13) and more conversions to GA (5.15) than superficial or intermediate blocks.",
        sources: ["mm7-ch22", "jaffe6-1.4", "lit-pandit2007"],
      },
    },
    {
      topic: "Carotid sinus bradycardia",
      detail:
        "Jaffe 6e 1.4: the surgeon infiltrates 2–3 mL of 1% plain lidocaine at the bulb. M&M 7e ch 22: treat with atropine; lidocaine infiltration can prevent it, but the infiltration itself can cause bradycardia.",
      sources: [J14, MM22],
      adopted: {
        text: "Treat reflex bradycardia with atropine, as M&M gives; routine lidocaine infiltration at the carotid bulb is optional, as it does not steady blood pressure or heart rate.",
        why: "Two randomized trials (80 and 120 patients) found routine carotid sinus infiltration with 1% lidocaine did not change blood pressure, heart rate or vasoactive drug use during or after endarterectomy.",
        sources: ["mm7-ch22", "lit-fearn2002", "lit-ajduk2011"],
      },
    },
    {
      topic: "Indications and risk",
      detail:
        "Jaffe 6e 1.4: symptomatic stenosis of 50–99% and asymptomatic of 60% or more; mortality 0.3–1.1%. M&M 7e ch 22: stenting is now recommended for asymptomatic stenosis; operative mortality 1–4%, mainly cardiac.",
      sources: [J14, MM22],
      adopted: {
        text: "Symptomatic stenosis of 50–99% remains the main indication (Jaffe). For asymptomatic stenosis of 70% or more, stenting now has the stronger trial evidence (M&M). Perioperative deaths are mostly cardiac.",
        why: "CREST-2 (2485 patients, 2026): added to intensive medical therapy, stenting cut 4-year stroke or death (2.8 vs 6.0%); endarterectomy's 3.7 vs 5.3% was not significant.",
        sources: ["jaffe6-1.4", "mm7-ch22", "lit-brott2026"],
      },
    },
  ],
};

const J13 = "jaffe6-1.3";
const MM45 = "mm7-ch45";

/**
 * M-08a: posterior lumbar fusion, from Jaffe 6e 1.3 and M&M 7e ch 27 (anesthesia for surgery on the spine: positioning,
 * vision loss, monitoring) and ch 45 (spinal anesthesia for lumbar surgery), read 8 Dec 2026.
 */
const lumbarFusion: CaseChecklist = {
  setupId: "setup-lumbar-fusion",
  curated: true,
  phases: [
    {
      phase: "Before you go in",
      items: [
        {
          text: "Document leg weakness, sensory loss and bowel or bladder dysfunction.",
          sources: [J13, MM27],
          section: "preop",
          kind: "do",
        },
        {
          text: "Check neck mobility: a diseased neck goes in its collar before turning prone.",
          sources: [MM27, J13],
          section: "preop",
          kind: "do",
        },
        {
          text: "Chronic pain and opioid tolerance are common; pain can be worse after stopping NSAIDs or skipping morning medications.",
          sources: [J13],
          section: "preop",
          kind: "know",
        },
        {
          text: "Baseline Hct, platelets and coagulation; two units available for instrumented decompression; consider cell salvage.",
          sources: [J13, MM27],
          section: "preop",
          kind: "do",
        },
        {
          text: "Midazolam 2–4 mg IV as needed; acetaminophen 1000 mg PO; gabapentin 600 mg PO only with chronic pain.",
          sources: [J13],
          section: "preop",
          kind: "do",
        },
        {
          text: "Note risks for postoperative visual loss: long surgery, large blood loss, obesity, diabetes (lists differ: see differences).",
          sources: [J13, MM27],
          section: "preop",
          kind: "do",
        },
      ],
    },
    {
      phase: "Room and drugs",
      items: [
        {
          text: "Access by class: minor 18–20 G; major 16 G plus 18–20 G; complex two 14–16 G or a central introducer.",
          sources: [J13],
          section: "lines",
          kind: "do",
        },
        {
          text: "Arterial line for major or complex surgery or heart disease, placed before turning prone.",
          sources: [J13, MM27],
          section: "lines",
          kind: "do",
        },
        {
          text: "Urinary catheter for long cases; urine output falls prone, so do not chase it with crystalloid.",
          sources: [J13],
          section: "lines",
          kind: "do",
        },
        {
          text: "SSEP and MEP if the cord is at risk; BIS with TIVA.",
          sources: [J13, MM27],
          section: "lines",
          kind: "do",
        },
        {
          text: "Crystalloid 3–5 mL/kg/h and no more than 40 mL/kg in prone cases (then albumin 5% or blood); no hetastarch.",
          sources: [J13],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Tranexamic acid 10 mg/kg bolus to discuss for major spine surgery (caution with prior thrombosis or malignancy).",
          sources: [J13],
          section: "drugs",
          kind: "do",
        },
      ],
    },
    {
      phase: "Induction",
      items: [
        {
          text: "Standard induction without neuromonitoring. With MEPs: succinylcholine, rocuronium 0.5 mg/kg, or deep anesthesia with a remifentanil bolus of 1.5 mcg/kg.",
          sources: [J13],
          section: "drugs",
          kind: "do",
        },
        {
          text: "EMG monitoring (XLIF, MIS TLIF): succinylcholine only.",
          sources: [J13],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Record baseline potentials before turning prone.",
          sources: [J13],
          section: "lines",
          kind: "do",
        },
      ],
    },
    {
      phase: "Turning prone",
      items: [
        {
          text: "Turn with the neck neutral; turning is a critical step and can drop the BP.",
          sources: [MM27, J13],
          section: "room",
          kind: "do",
        },
        {
          text: "Abdomen free on a Jackson table, frame or chest rolls: compression engorges epidural veins and adds bleeding.",
          sources: [J13, MM27],
          section: "room",
          kind: "do",
        },
        {
          text: "Head in a cutout foam pillow, pins or tongs, at or above heart level; check eyes, nose, ears and chin often.",
          sources: [J13, MM27],
          section: "room",
          kind: "do",
        },
        {
          text: "Shoulders abducted under 90° and elbows flexed; pad breasts and genitals; support the circuit so the tube is not strained.",
          sources: [J13, MM27],
          section: "room",
          kind: "do",
        },
      ],
    },
    {
      phase: "During the case",
      items: [
        {
          text: "With MEPs and SSEPs: no relaxant after intubation; about 0.5 MAC volatile with under 50% N₂O plus remifentanil, or TIVA.",
          sources: [J13, MM27],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Tell the monitoring team about changes in depth, agent, BP, PaCO₂ and PaO₂.",
          sources: [J13],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Avoid MAP falls over 20% from baseline; 80–90 mm Hg may be needed with myelopathy or spinal trauma.",
          sources: [J13],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Major surgery or chronic pain: ketamine 0.5 mg/kg then 0.25 mg/kg/h (stop 30–45 min before the end); lidocaine 100 mg then 1–2 mg/kg/h.",
          sources: [J13],
          section: "drugs",
          kind: "do",
        },
        {
          text: "A sudden fall in BP is vascular injury until proved otherwise: tell the surgeon and prepare for massive bleeding.",
          sources: [J13, MM27],
          section: "watch",
          kind: "know",
        },
      ],
    },
    {
      phase: "Emergence",
      items: [
        {
          text: "Turn supine onto the bed, then a standard emergence; hydromorphone 0.2–0.6 mg IV before emergence.",
          sources: [J13],
          section: "room",
          kind: "do",
        },
        {
          text: "Keep the tube after a difficult intubation or a long case with airway or facial edema: reintubation would be harder.",
          sources: [J13, MM27],
          section: "airway",
          kind: "do",
        },
        {
          text: "Document neurologic status on waking.",
          sources: [J13],
          section: "conduct",
          kind: "do",
        },
      ],
    },
    {
      phase: "After the case",
      items: [
        {
          text: "Acetaminophen 1 g; fentanyl 25–50 mcg as needed or PCA; NSAIDs are usually avoided after fusion (ask the surgeon).",
          sources: [J13],
          section: "postop",
          kind: "do",
        },
        {
          text: "Watch drain output, vital signs and serial Hct; an evolving deficit suggests epidural hematoma.",
          sources: [J13],
          section: "postop",
          kind: "do",
        },
        {
          text: "Postoperative visual loss is rare (under 1 in 1000) but usually permanent.",
          sources: [J13, MM27],
          section: "postop",
          kind: "know",
        },
        {
          text: "Ondansetron 4 mg ± metoclopramide 10–20 mg.",
          sources: [J13],
          section: "postop",
          kind: "do",
        },
      ],
    },
  ],
  differences: [
    {
      topic: "Blood pressure goal",
      detail:
        "Jaffe 6e 1.3: avoid MAP falls of more than 20% from baseline, and 80–90 mm Hg may be needed with myelopathy or spinal trauma. M&M 7e ch 27: deliberate hypotension was used to reduce bleeding, but only with full understanding that it may raise the risk of postoperative visual loss.",
      sources: [J13, MM27],
      adopted: {
        text: "Avoid MAP falls of more than 20% from baseline, as Jaffe gives; use deliberate hypotension in high-risk patients only when surgeon and anesthesiologist agree it is essential.",
        why: "The 2019 ASA advisory on visual loss after spine surgery finds the evidence on hypotension equivocal, asks for case-by-case use of deliberate hypotension, and for treatment of prolonged significant falls in pressure.",
        sources: ["jaffe6-1.3", "lit-asa-povl2019"],
      },
    },
    {
      topic: "Visual loss risk factors",
      detail:
        "Jaffe 6e 1.3: male sex, obesity, diabetes, long surgery, large blood loss and the Wilson frame. M&M 7e ch 27: long head-down positioning, major blood loss, relative hypotension, diabetes, obesity and smoking.",
      sources: [J13, MM27],
      adopted: {
        text: "Male sex, obesity, Wilson frame, long anesthesia, large blood loss and a low colloid share of non-blood fluid. Discuss visual loss when consenting high-risk patients.",
        why: "The largest multicenter case-control study (80 cases, 315 controls) found these six independent factors, closest to Jaffe's list; a later review advises consent discussion for high-risk patients.",
        sources: ["jaffe6-1.3", "lit-povl2012", "lit-kla2016"],
      },
    },
    {
      topic: "Testing the cord",
      detail:
        "Jaffe 6e 1.3: SSEP and MEP monitoring when the cord is at risk. M&M 7e ch 27: a wake-up test under nitrous oxide-opioid or TIVA after distraction is an alternative; continuous SSEP and MEP avoid the need to wake the patient.",
      sources: [J13, MM27],
      adopted: {
        text: "Continuous SSEP and MEP (with EMG for roots) when the cord or roots are at risk (Jaffe); keep the wake-up test as a backup when signals are lost or cannot be recorded (M&M).",
        why: "In lumbar surgery SSEP alone caught only 36% of new deficits (specificity 92%), so a 2026 meta-analysis recommends adding MEP and EMG where motor pathways are at risk.",
        sources: ["jaffe6-1.3", "mm7-ch27", "lit-velur2026"],
      },
    },
    {
      topic: "Spinal anesthesia",
      detail:
        "Jaffe 6e 1.3: spinal or epidural would suit a simple lumbar discectomy but are seldom used, and do not suit long fusions. M&M 7e ch 45: lumbar spinal surgery may be performed under spinal anesthesia.",
      sources: [J13, MM45],
      adopted: {
        text: "Spinal anesthesia is a reasonable choice for one- to three-level lumbar surgery, including short fusions, as M&M allows; general anesthesia for long fusions, as Jaffe gives.",
        why: "Two meta-analyses (2796 and 7820 patients, mostly single-level and not randomized) found shorter surgery and hospital stay and less nausea with spinal than general anesthesia.",
        sources: ["mm7-ch45", "jaffe6-1.3", "lit-urick2022", "lit-rajjoub2024"],
      },
    },
  ],
};

const J90 = "jaffe6-9.0";
const MM32 = "mm7-ch32";

/**
 * M-08a: transurethral resection of the prostate, from Jaffe 6e 9.0 and M&M 7e ch 32 (anesthesia for genitourinary
 * surgery: lithotomy position, TURP), read 8 Dec 2026.
 */
const turp: CaseChecklist = {
  setupId: "setup-turp",
  curated: true,
  phases: [
    {
      phase: "Before you go in",
      items: [
        {
          text: "Mostly men in their 70s–80s with CAD, CHF, PVD, cerebrovascular disease, COPD and renal impairment from chronic obstruction.",
          sources: [J90, MM32],
          section: "preop",
          kind: "know",
        },
        {
          text: "Record baseline mental status: in an awake patient it is the best monitor for TURP syndrome.",
          sources: [J90, MM32],
          section: "preop",
          kind: "do",
        },
        {
          text: "Exercise tolerance (a flight of stairs without dyspnea) and an ECG; PFTs for over 50 pack-years or respiratory symptoms.",
          sources: [J90],
          section: "preop",
          kind: "do",
        },
        {
          text: "BUN, creatinine, electrolytes and Hct; continue digitalis, beta-blockers, diuretics and nitrates.",
          sources: [J90],
          section: "preop",
          kind: "do",
        },
        {
          text: "Type and screen for most; crossmatch for anemia or a large gland with extensive resection (see differences).",
          sources: [MM32, J90],
          section: "preop",
          kind: "do",
        },
        {
          text: "Prostate cancer: 1–2% carry subclinical DIC that can become clinical after surgery.",
          sources: [J90],
          section: "preop",
          kind: "know",
        },
        {
          text: "Prophylactic antibiotic before resection: the prostate is often colonized and bacteremia is common (cefazolin 2 g IV; M&M also lists gentamicin or levofloxacin).",
          sources: [J90, MM32],
          section: "drugs",
          kind: "do",
        },
      ],
    },
    {
      phase: "Room and drugs",
      items: [
        {
          text: "IV 16–18 gauge × 1; balanced salt 1–3 mL/kg/h with zero-balance fluid management.",
          sources: [J90],
          section: "lines",
          kind: "do",
        },
        {
          text: "Know the irrigant: glycine 1.5% or sorbitol 2.7% with mannitol 0.54% (hypotonic) with monopolar scopes; saline with bipolar scopes.",
          sources: [J90, MM32],
          section: "room",
          kind: "know",
        },
        {
          text: "Warm the irrigant to body temperature: large volumes at room temperature cool the patient.",
          sources: [MM32],
          section: "room",
          kind: "do",
        },
        {
          text: "Furosemide and 3% saline available; plan serum sodium checks.",
          sources: [J90],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Laser eye protection for everyone in laser cases.",
          sources: [J90],
          section: "room",
          kind: "do",
        },
      ],
    },
    {
      phase: "Induction",
      items: [
        {
          text: "Regional is often chosen: an awake patient shows TURP syndrome and bladder perforation earliest.",
          sources: [J90, MM32],
          section: "blocks",
          kind: "know",
        },
        {
          text: "Spinal to T9: 0.75% bupivacaine 12 mg in 7.5% dextrose (1.6 mL); extra doses are rarely needed.",
          sources: [J90],
          section: "blocks",
          kind: "do",
        },
        {
          text: "Postdural puncture headache is under 1% at this age.",
          sources: [J90],
          section: "blocks",
          kind: "know",
        },
        {
          text: "GA: standard induction; TURP syndrome and perforation may then show only as hypertension and tachycardia, occasionally hypotension.",
          sources: [J90],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Two people raise the legs together; pad the supports and keep the lateral knee off the strap (peroneal nerve, foot drop).",
          sources: [MM32, J90],
          section: "room",
          kind: "do",
        },
      ],
    },
    {
      phase: "During the case",
      items: [
        {
          text: "Ask the awake patient often about headache, nausea, visual change, restlessness or confusion.",
          sources: [MM32, J90],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Absorption rises with resection time, irrigant bag height and opened venous sinuses; Jaffe keeps resection ideally to 1 h, never over 2 h.",
          sources: [J90, MM32],
          section: "conduct",
          kind: "know",
        },
        {
          text: "Absorbing 2 L or more gives volume overload and hyponatremia; glycine adds solute toxicity (transient blindness, raised ammonia).",
          sources: [MM32],
          section: "watch",
          kind: "know",
        },
        {
          text: "Blood loss hides in the irrigant: judge it by clinical signs of hypovolemia (amounts in differences).",
          sources: [MM32, J90],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Sudden hypotension or hypertension, vagal bradycardia, poor irrigant return, or abdominal or shoulder pain: suspect bladder perforation.",
          sources: [MM32, J90],
          section: "watch",
          kind: "know",
        },
        {
          text: "Check sodium with any symptom; severe symptoms usually start below 120 mmol/L, and below 100 hemolysis can follow.",
          sources: [MM32, J90],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Mild TURP syndrome: water restriction and furosemide 5–20 mg IV; treat hypoxemia and hypoperfusion.",
          sources: [J90, MM32],
          section: "watch",
          kind: "know",
        },
        {
          text: "Seizures or coma: 3% saline (Jaffe: 100 mL over 1–2 h, to above 120 mmol/L); midazolam 2–4 mg for seizures; consider intubation.",
          sources: [J90, MM32],
          section: "watch",
          kind: "know",
        },
        {
          text: "Diffuse bleeding: send coagulation tests; DIC from prostatic thromboplastins, or primary fibrinolysis with metastatic cancer (tranexamic or aminocaproic acid).",
          sources: [MM32],
          section: "watch",
          kind: "know",
        },
      ],
    },
    {
      phase: "Emergence",
      items: [
        {
          text: "Lower the legs together and slowly, then take a BP at once: venous return falls and anesthetic vasodilation adds to it.",
          sources: [MM32, J90],
          section: "room",
          kind: "do",
        },
        {
          text: "Slow emergence after GA may be acute hyponatremia: check sodium.",
          sources: [MM32],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Prevent shivering: it can dislodge clots and restart bleeding.",
          sources: [MM32],
          section: "conduct",
          kind: "do",
        },
      ],
    },
    {
      phase: "After the case",
      items: [
        {
          text: "Pain is minimal: acetaminophen 1 g is often enough; ondansetron for PONV.",
          sources: [J90],
          section: "postop",
          kind: "do",
        },
        {
          text: "Irrigate the Foley to keep it clear of clots.",
          sources: [J90],
          section: "postop",
          kind: "do",
        },
        {
          text: "Hct and serum sodium; a fall in Hct may be dilution from absorbed irrigant rather than bleeding.",
          sources: [J90, MM32],
          section: "postop",
          kind: "do",
        },
        {
          text: "Fever: blood cultures. Suspected TURP syndrome: serum osmolality, CXR and ECG.",
          sources: [J90],
          section: "postop",
          kind: "do",
        },
      ],
    },
  ],
  differences: [
    {
      topic: "Sensory level",
      detail:
        "Jaffe 6e 9.0: spinal to T9. M&M 7e ch 32: spinal or epidural with a T10 sensory level.",
      sources: [J90, MM32],
      adopted: {
        text: "Spinal to a T9 sensory level, as Jaffe gives.",
        why: "No trial or guideline found settles this, so Gas follows Jaffe, the procedure-specific manual.",
        sources: ["jaffe6-9.0"],
        basis: "book",
      },
    },
    {
      topic: "Spinal or epidural",
      detail:
        "Jaffe 6e 9.0: a continuous epidural offers no advantage and may be less reliable. M&M 7e ch 32: either spinal or epidural to T10 gives excellent conditions.",
      sources: [J90, MM32],
      adopted: {
        text: "Spinal; a continuous epidural offers no advantage and may be less reliable, as Jaffe gives.",
        why: "No trial or guideline found settles this, so Gas follows Jaffe, the procedure-specific manual.",
        sources: ["jaffe6-9.0"],
        basis: "book",
      },
    },
    {
      topic: "Blood for the case",
      detail:
        "Jaffe 6e 9.0: no crossmatch for glands under 80 g. M&M 7e ch 32: type and screen for most; crossmatched blood for anemic patients and large glands with extensive resection.",
      sources: [J90, MM32],
      adopted: {
        text: "No crossmatch for glands under 80 g, as Jaffe gives.",
        why: "No trial or guideline found settles this, so Gas follows Jaffe, the procedure-specific manual.",
        sources: ["jaffe6-9.0"],
        basis: "book",
      },
    },
    {
      topic: "Blood loss",
      detail:
        "Jaffe 6e 9.0: about 500 mL, significant bleeding in 10%. M&M 7e ch 32: about 3–5 mL per minute of resection (usually 200–300 mL); very few patients need transfusion.",
      sources: [J90, MM32],
    },
    {
      topic: "How often TURP syndrome occurs",
      detail:
        "Jaffe 6e 9.0: irrigant absorption with hyponatremia, confusion and heart failure in 2–5%. M&M 7e ch 32: under 1%, and bipolar resection with saline avoids it apart from fluid overload.",
      sources: [J90, MM32],
      adopted: {
        text: "It depends on the scope: about 2% with monopolar resection in hypotonic irrigant; bipolar resection in saline cuts it by about 80%, but absorbed saline can still overload the circulation.",
        why: "A Cochrane review of 44 trials (6745 men) found a risk ratio of 0.17 with bipolar resection, about 20 fewer cases per 1000; an earlier meta-analysis put the monopolar excess at 2.0%.",
        sources: [
          "mm7-ch32",
          "jaffe6-9.0",
          "lit-alexander2019",
          "lit-mamoulakis2009",
        ],
      },
    },
    {
      topic: "Regional or general",
      detail:
        "Jaffe 6e 9.0: choose by comorbidity and preference. M&M 7e ch 32: regional may lower postoperative venous thrombosis; studies show no difference in blood loss, postoperative cognition or mortality.",
      sources: [J90, MM32],
      adopted: {
        text: "Choose regional or general by comorbidity and preference, as Jaffe gives.",
        why: "No trial or guideline found settles this, so Gas follows Jaffe, the procedure-specific manual.",
        sources: ["jaffe6-9.0"],
        basis: "book",
      },
    },
  ],
};

const J125 = "jaffe6-12.5";

/**
 * M-08a: pediatric inguinal hernia, from Jaffe 6e 12.5 and M&M 7e ch 42 (pediatric anesthesia: inhalation induction,
 * laryngospasm, recent URI, caudal and TAP blocks, spinal, postanesthetic apnea in premature infants), read 8 Dec 2026.
 */
const pediatricHernia: CaseChecklist = {
  setupId: "setup-pediatric-hernia",
  curated: true,
  phases: [
    {
      phase: "Before you go in",
      items: [
        {
          text: "Born before 37 weeks? Work out postconceptual age: postoperative apnea risk lasts to about 60 weeks (see differences); plan overnight admission.",
          sources: [J125, MM42],
          section: "preop",
          kind: "do",
        },
        {
          text: "NICU history: BPD, tracheomalacia, subglottic stenosis, home O₂, apnea-bradycardia, PDA ligation, diuretics, seizures.",
          sources: [J125],
          section: "preop",
          kind: "do",
        },
        {
          text: "Apnea risk rises with anemia, hypothermia, sepsis and neurologic disease (M&M: Hct under 30%).",
          sources: [MM42, J125],
          section: "preop",
          kind: "know",
        },
        {
          text: "Viral URI within 2–4 weeks raises wheezing and laryngospasm risk: weigh symptoms and urgency; avoid a tube if feasible.",
          sources: [MM42],
          section: "preop",
          kind: "do",
        },
        {
          text: "CXR, electrolytes, Hct and coagulation only as indicated.",
          sources: [J125],
          section: "preop",
          kind: "do",
        },
        {
          text: "Over 9 months: midazolam 0.5 mg/kg PO (max 20 mg) 30 min before.",
          sources: [J125],
          section: "preop",
          kind: "do",
        },
      ],
    },
    {
      phase: "Room and drugs",
      items: [
        {
          text: "OR at 24–27°C with a forced-air warmer; keep small infants warm during the block.",
          sources: [J125],
          section: "room",
          kind: "do",
        },
        {
          text: "IV 22–24 gauge; under 1 month, dextrose maintenance (e.g., D10W) and glucose checks in premature infants.",
          sources: [J125],
          section: "lines",
          kind: "do",
        },
        {
          text: "Infants on diuretics: 10–20 mL/kg before volatiles to avoid hypotension.",
          sources: [J125],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Caudal kit and caffeine 10 mg/kg IV ready.",
          sources: [J125, MM42],
          section: "blocks",
          kind: "do",
        },
        {
          text: "Until an IV is in: IM succinylcholine 4 mg/kg (max 150 mg) and atropine 0.02 mg/kg (max 0.4 mg) ready for laryngospasm or bradycardia.",
          sources: [MM42],
          section: "drugs",
          kind: "do",
        },
      ],
    },
    {
      phase: "Induction",
      items: [
        {
          text: "Mask induction with sevoflurane, N₂O and O₂, then the IV.",
          sources: [J125, MM42],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Laryngospasm during the excitement stage: steady 10 cm H₂O PEEP usually breaks it; tell it apart from breath-holding.",
          sources: [MM42],
          section: "watch",
          kind: "know",
        },
        {
          text: "LMA for healthy children over 18 months; otherwise intubate (premature: atropine 0.02 mg/kg first).",
          sources: [J125],
          section: "airway",
          kind: "do",
        },
        {
          text: "Relaxant if needed: rocuronium 0.6–1.2 mg/kg; succinylcholine is avoided for routine intubation in children.",
          sources: [J125, MM42],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Block: caudal for a bilateral repair; ilioinguinal/iliohypogastric or TAP for one side.",
          sources: [J125, MM42],
          section: "blocks",
          kind: "do",
        },
        {
          text: "Caudal: lateral, short-bevel 22 G needle, saline (not air) for loss of resistance, aspirate, then a 2 mL test dose with epinephrine 1:200,000.",
          sources: [MM42],
          section: "blocks",
          kind: "do",
        },
        {
          text: "Caudal dose: ropivacaine 0.2% or bupivacaine 0.25%, 1 mL/kg (Jaffe: max 10 mL); onset 10–15 min.",
          sources: [J125],
          section: "blocks",
          kind: "do",
        },
      ],
    },
    {
      phase: "During the case",
      items: [
        {
          text: "With a working block: less volatile and little or no opioid.",
          sources: [J125],
          section: "conduct",
          kind: "do",
        },
        {
          text: "LMA with spontaneous breathing: deepen to about 2 MAC at incision to prevent laryngospasm.",
          sources: [J125],
          section: "airway",
          kind: "do",
        },
        {
          text: "Bronchospasm: albuterol and deepen.",
          sources: [J125],
          section: "watch",
          kind: "know",
        },
        {
          text: "Fentanyl 1–1.5 mcg/kg or dexmedetomidine 0.5 mcg/kg 15–20 min before the end reduces emergence delirium when pain is expected.",
          sources: [MM42],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Watch for local anesthetic toxicity (seizures, hypotension, arrhythmias), hypothermia and hypoglycemia.",
          sources: [J125, MM42],
          section: "watch",
          kind: "know",
        },
      ],
    },
    {
      phase: "Emergence",
      items: [
        {
          text: "Reverse with sugammadex 2–4 mg/kg, or neostigmine 0.07 mg/kg with glycopyrrolate 0.01 mg/kg once the first twitch has returned.",
          sources: [J125],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Extubate fully awake or deep (LMA out deep with an oral airway); the stage in between is when laryngospasm happens.",
          sources: [J125, MM42],
          section: "airway",
          kind: "do",
        },
        {
          text: "A single-shot caudal lasts 4–12 h and does not cause urinary retention.",
          sources: [MM42],
          section: "blocks",
          kind: "know",
        },
      ],
    },
    {
      phase: "After the case",
      items: [
        {
          text: "Apnea monitor and pulse oximetry for 12–18 h: premature infants up to 60 weeks, term infants up to 44 weeks postconceptual age.",
          sources: [J125],
          section: "postop",
          kind: "do",
        },
        {
          text: "Caffeine 10 mg/kg IV lowers apnea risk but does not replace monitoring.",
          sources: [J125, MM42],
          section: "postop",
          kind: "know",
        },
        {
          text: "Without a caudal: the surgeon's field block (bupivacaine 0.25% 2–3 mL).",
          sources: [J125],
          section: "postop",
          kind: "do",
        },
        {
          text: "Ketorolac 0.5 mg/kg IV every 6 h; acetaminophen 10 mg/kg PO or IV, or 20 mg/kg PR, every 6 h as needed.",
          sources: [J125],
          section: "postop",
          kind: "do",
        },
      ],
    },
  ],
  differences: [
    {
      topic: "Apnea age and monitoring",
      detail:
        "Jaffe 6e 12.5: monitor 12–18 h for premature infants up to 60 weeks and term infants up to 44 weeks postconceptual age. M&M 7e ch 42: defer elective surgery until at least 50 weeks (some say 60); under 50 weeks, oximetry for 12–24 h; 50–60 weeks, at least 2 h of close PACU observation.",
      sources: [J125, MM42],
      adopted: {
        text: "Jaffe: monitor 12–18 h after surgery for former premature infants up to 60 weeks and term infants up to 44 weeks postconceptual age.",
        why: "A combined analysis of 8 studies found apnea risk stays at 1% or more until 54–56 weeks postconceptual age, and later with anemia, so stopping monitoring at 50 weeks is too early.",
        sources: ["jaffe6-12.5", "lit-cote1995"],
      },
    },
    {
      topic: "Caudal volume",
      detail:
        "Jaffe 6e 12.5: 1 mL/kg, max 10 mL. M&M 7e ch 42: volume by level, from 0.5 mL/kg for a sacral block to 1.25 mL/kg for a midthoracic block; bupivacaine 0.125–0.25% or ropivacaine 0.2%.",
      sources: [J125, MM42],
      adopted: {
        text: "For an inguinal hernia, 1 mL/kg (Jaffe; M&M's lumbar level) of bupivacaine 0.125–0.25% or ropivacaine 0.2%; smaller volumes from 0.6 mL/kg also work.",
        why: "In a randomized trial of 40 children having hernia repair or orchidopexy, 0.6, 0.8 and 1.0 mL/kg of 0.25% levobupivacaine gave the same analgesia during and after surgery.",
        sources: ["jaffe6-12.5", "mm7-ch42", "lit-marjanovic2017"],
      },
    },
    {
      topic: "Block for one side",
      detail:
        "Jaffe 6e 12.5: ilioinguinal/iliohypogastric block, or the surgeon's field block. M&M 7e ch 42: a unilateral TAP block is commonly used after hernia repair.",
      sources: [J125, MM42],
      adopted: {
        text: "Either an ilioinguinal/iliohypogastric block or a unilateral TAP block: they give similar analgesia, so use the one you do best.",
        why: "In a trial of 60 children having open hernia repair, time to first analgesic was similar after TAP (median 6 h) and ilioinguinal/iliohypogastric blocks (8 h); a quadratus lumborum block lasted longest (12 h).",
        sources: ["jaffe6-12.5", "mm7-ch42", "lit-priyadarshini2022"],
      },
    },
    {
      topic: "Spinal without GA",
      detail:
        "Jaffe 6e 12.5: awake spinal is a rarer option for ex-preterm infants at high apnea risk. M&M 7e ch 42: used in some centers for infraumbilical surgery in neonates and infants; little hypotension, and the IV can go in the foot after the block.",
      sources: [J125, MM42],
      adopted: {
        text: "An awake spinal is a reasonable option for infant hernia repair: it lowers early apnea, but ex-premature infants still need monitoring afterward.",
        why: "In the GAS trial (722 infants), apnea in the first 30 min was 1% after awake regional vs 3% after GA; by 12 h rates were similar (3% vs 4%), and 96% of apneas were in premature infants.",
        sources: ["mm7-ch42", "jaffe6-12.5", "lit-davidson2015"],
      },
    },
  ],
};

const J74 = "jaffe6-7.4";
const MM48 = "mm7-ch48";

/**
 * M-08a: open or laparoscopic colectomy, from Jaffe 6e 7.4 and M&M 7e ch 48 (enhanced recovery), read 8 Dec 2026.
 */
const colectomy: CaseChecklist = {
  setupId: "setup-colectomy",
  curated: true,
  phases: [
    {
      phase: "Before you go in",
      items: [
        {
          text: "Elective or emergency? Obstruction, perforation or peritonitis means fast desaturation, sepsis, acidosis and a rapid sequence induction.",
          sources: [J74],
          section: "preop",
          kind: "know",
        },
        {
          text: "Even elective patients may be dry (poor intake, vomiting, diarrhea, bowel prep, ACE inhibitors); vomiting gives alkalosis, diarrhea and prep acidosis.",
          sources: [J74],
          section: "preop",
          kind: "know",
        },
        {
          text: "Look for anemia from chronic loss (often right-sided cancers), low albumin and coagulopathy; IBD may involve lungs, liver and a stiff neck.",
          sources: [J74],
          section: "preop",
          kind: "do",
        },
        {
          text: "CBC, platelets, INR, BMP and ECG (ABG if septic); type and screen or cross.",
          sources: [J74],
          section: "preop",
          kind: "do",
        },
        {
          text: "Chronic steroids: keep the daily dose; full stress dosing may be needed.",
          sources: [J74],
          section: "preop",
          kind: "do",
        },
        {
          text: "Elective enhanced recovery: clear fluids up to 2 h before; a carbohydrate drink (e.g., 50 g maltodextrin 2–3 h before), drunk quickly, not sipped.",
          sources: [MM48],
          section: "preop",
          kind: "do",
        },
        {
          text: "Keep beta-blockers and statins going.",
          sources: [MM48],
          section: "preop",
          kind: "do",
        },
        {
          text: "Acetaminophen 1000 mg PO ± gabapentin 300 mg and/or celecoxib 200 mg; aprepitant 40 mg with a history of severe PONV.",
          sources: [J74],
          section: "preop",
          kind: "do",
        },
        {
          text: "Open surgery: discuss a thoracic epidural (for laparoscopy see differences).",
          sources: [J74, MM48],
          section: "blocks",
          kind: "do",
        },
      ],
    },
    {
      phase: "Room and drugs",
      items: [
        {
          text: "One 18 G IV for elective cases, more and larger for emergencies or instability; check access before the arms are tucked.",
          sources: [J74],
          section: "lines",
          kind: "do",
        },
        {
          text: "Arterial line and CVP as the patient's status requires; follow urine output.",
          sources: [J74],
          section: "lines",
          kind: "do",
        },
        {
          text: "Goal-directed fluid: too much and too little both worsen ileus (Jaffe: balanced salt 5–10 mL/kg/h guided by goal-directed measures).",
          sources: [MM48, J74],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Forced-air warming, warm room and warm fluids: hypothermia slows healing and raises infection risk.",
          sources: [J74, MM48],
          section: "room",
          kind: "do",
        },
        {
          text: "Antibiotic within 1 h before incision, repeated in long cases: cefazolin 2 g with metronidazole 500 mg, or cefotetan 2 g IV.",
          sources: [MM48, J74],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Beanbag and straps: the patient must stay secure in steep Trendelenburg and reverse Trendelenburg.",
          sources: [J74],
          section: "room",
          kind: "do",
        },
      ],
    },
    {
      phase: "Induction",
      items: [
        {
          text: "Acute abdomen: preoxygenate well and use rapid sequence with cricoid pressure; restore volume first.",
          sources: [J74],
          section: "airway",
          kind: "do",
        },
        {
          text: "Elderly or septic patients may still need vasopressors to offset the induction drugs.",
          sources: [J74],
          section: "conduct",
          kind: "know",
        },
        {
          text: "An NG tube may stay (suctioned) or come out just before induction.",
          sources: [J74],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Elective fasted patients without another reason do not need a rapid sequence.",
          sources: [J74],
          section: "airway",
          kind: "know",
        },
      ],
    },
    {
      phase: "During the case",
      items: [
        {
          text: "No nitrous oxide.",
          sources: [J74],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Pneumoperitoneum and steep tilt push the diaphragm up and cut venous return: expect atelectasis, hypoxemia and hypercarbia.",
          sources: [J74],
          section: "conduct",
          kind: "know",
        },
        {
          text: "Epidural: 0.125% bupivacaine 4–8 mL/h, or 3–5 mL every 45–60 min.",
          sources: [J74],
          section: "blocks",
          kind: "do",
        },
        {
          text: "Epidural hydromorphone 0.4–0.8 mg 1–2 h before the end; keep systemic sedatives low (delayed respiratory depression).",
          sources: [J74],
          section: "blocks",
          kind: "do",
        },
        {
          text: "Without an epidural: IV lidocaine 100 mg or 1.5–2 mg/kg, then 1.5–3 mg/kg/h; low-dose ketamine also spares opioids.",
          sources: [MM48],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Work at the splenic or hepatic flexure: be ready for sudden hemorrhage.",
          sources: [J74],
          section: "watch",
          kind: "know",
        },
        {
          text: "Avoid long-acting anticholinergics.",
          sources: [J74],
          section: "drugs",
          kind: "do",
        },
      ],
    },
    {
      phase: "Emergence",
      items: [
        {
          text: "Remove gastric tubes placed in the OR at the end; keep an NG only for obstruction.",
          sources: [J74, MM48],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Extubate when stable, warm, alert, cooperative, fully reversed and breathing adequately.",
          sources: [J74],
          section: "airway",
          kind: "do",
        },
        {
          text: "PONV prophylaxis with dexamethasone and ondansetron.",
          sources: [J74],
          section: "drugs",
          kind: "do",
        },
      ],
    },
    {
      phase: "After the case",
      items: [
        {
          text: "Multimodal analgesia: acetaminophen, NSAID (leak risk debated: see differences), ketamine, gabapentin, epidural or PCA, nerve blocks.",
          sources: [J74, MM48],
          section: "postop",
          kind: "do",
        },
        {
          text: "Early feeding and catheter removal; sit in a chair that evening and walk the same or next day.",
          sources: [MM48, J74],
          section: "postop",
          kind: "do",
        },
        {
          text: "DVT prophylaxis, timed around any epidural catheter.",
          sources: [J74, MM48],
          section: "postop",
          kind: "do",
        },
        {
          text: "Septic patients: invasive monitoring, ICU and vasopressors as needed.",
          sources: [J74],
          section: "postop",
          kind: "do",
        },
        {
          text: "CBC, electrolytes and glucose; CXR if a central line was placed.",
          sources: [J74],
          section: "postop",
          kind: "do",
        },
      ],
    },
  ],
  differences: [
    {
      topic: "Thoracic epidural",
      detail:
        "Jaffe 6e 7.4: general anesthesia with or without a thoracic epidural for open procedures. M&M 7e ch 48: recommended for open abdominal surgery; benefit unclear after laparoscopy, where it may delay recovery; lumbar epidurals are discouraged.",
      sources: [J74, MM48],
      adopted: {
        text: "Thoracic epidural for open colectomy, as both books give; after laparoscopy it is optional: it eases early pain but does not shorten the stay.",
        why: "Six trials in laparoscopic colorectal surgery found a thoracic epidural lowered pain scores and brought bowel function back slightly sooner, with no change in length of stay.",
        sources: ["mm7-ch48", "jaffe6-7.4", "lit-khan2013"],
      },
    },
    {
      topic: "NSAIDs and the anastomosis",
      detail:
        "Jaffe 6e 7.4: NSAID and celecoxib in the multimodal plan. M&M 7e ch 48: whether NSAIDs raise anastomotic leak risk is controversial; they may also impair kidney function and wound healing.",
      sources: [J74, MM48],
      adopted: {
        text: "Keep an NSAID in the plan, preferring celecoxib or ketorolac over diclofenac; agree on it with the surgeon, and skip it with kidney risk.",
        why: "Meta-analyses conflict: one found non-selective NSAIDs, mainly diclofenac, raised leak odds about 1.6–1.8-fold while selective drugs and ketorolac did not; another of 10,868 cancer resections found no increase.",
        sources: ["jaffe6-7.4", "mm7-ch48", "lit-modasi2019", "lit-arron2020"],
      },
    },
    {
      topic: "Chewing gum",
      detail:
        "Jaffe 6e 7.4: chewing gum may help bowel function. M&M 7e ch 48: a recent multicenter trial does not support it within an enhanced recovery program.",
      sources: [J74, MM48],
      adopted: {
        text: "Not needed within an enhanced recovery program: it is harmless but does not speed bowel recovery or discharge.",
        why: "In a 12-hospital trial of 2000 patients on enhanced recovery pathways, gum three times a day left length of stay (7 days in both groups), time to flatus and complications unchanged.",
        sources: ["mm7-ch48", "jaffe6-7.4", "lit-deleede2018"],
      },
    },
    {
      topic: "Fluids",
      detail:
        "Jaffe 6e 7.4: balanced salt 5–10 mL/kg/h guided by goal-directed measures. M&M 7e ch 48: excess and restriction both worsen ileus; goal-directed therapy helps most with large fluid shifts or high risk.",
      sources: [J74, MM48],
      adopted: {
        text: "M&M: goal-directed, moderately liberal fluid, avoiding both excess and restriction; Jaffe's 5–10 mL/kg/h is a starting range.",
        why: "In the RELIEF trial (3,000 high-risk abdominal surgery patients), a restrictive regimen gave no better disability-free survival and more acute kidney injury (8.6% vs 5.0%).",
        sources: ["mm7-ch48", "jaffe6-7.4", "lit-relief2018"],
      },
    },
  ],
};

const J84 = "jaffe6-8.4";

/**
 * M-08a: laparoscopic hysterectomy, from Jaffe 6e 8.4 and Barash 9e ch 44 (laparoscopic and robotic surgery),
 * read 8 Dec 2026.
 */
const lapHysterectomy: CaseChecklist = {
  setupId: "setup-lap-hysterectomy",
  curated: true,
  phases: [
    {
      phase: "Before you go in",
      items: [
        {
          text: "Abnormal bleeding can cause severe anemia: Hb/Hct, electrolytes, type and screen or cross (especially if anemic).",
          sources: [J84],
          section: "preop",
          kind: "do",
        },
        {
          text: "Advanced lung or heart disease and diaphragmatic hernia tolerate pneumoperitoneum and steep tilt poorly; high BMI makes steep Trendelenburg harder.",
          sources: [J84, B44],
          section: "preop",
          kind: "know",
        },
        {
          text: "Glaucoma, diabetes, atherosclerosis, cerebrovascular disease or intracranial tumor: long steep head-down raises intraocular pressure and can cause cerebral edema.",
          sources: [B44],
          section: "preop",
          kind: "know",
        },
        {
          text: "Prior pelvic or abdominal surgery, endometriosis or PID may force conversion to laparotomy.",
          sources: [J84],
          section: "preop",
          kind: "know",
        },
        {
          text: "Midazolam 1–2 mg IV; acetaminophen 650–1000 mg, gabapentin 300–600 mg and/or celecoxib 400 mg PO; aprepitant 40 mg for severe PONV history.",
          sources: [J84],
          section: "preop",
          kind: "do",
        },
        {
          text: "Normal fasting rules; mechanical bowel prep is not advised.",
          sources: [J84],
          section: "preop",
          kind: "do",
        },
      ],
    },
    {
      phase: "Room and drugs",
      items: [
        {
          text: "IV 18–16 gauge × 1–2, placed before the arms are tucked; balanced salt 2–6 mL/kg/h.",
          sources: [J84],
          section: "lines",
          kind: "do",
        },
        {
          text: "Foley catheter; OG or NG tube to empty the stomach before the first trocar.",
          sources: [J84, B44],
          section: "lines",
          kind: "do",
        },
        {
          text: "Atropine 0.5 mg and glycopyrrolate 0.2–0.4 mg ready for insufflation bradycardia.",
          sources: [J84],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Invasive monitoring only for significant heart or lung disease; CVP is unreliable in steep Trendelenburg.",
          sources: [B44],
          section: "lines",
          kind: "do",
        },
        {
          text: "Ask the surgeon about expected blood loss: usually small, but it can be large.",
          sources: [J84],
          section: "preop",
          kind: "do",
        },
      ],
    },
    {
      phase: "Induction",
      items: [
        {
          text: "GETA with full relaxation for the first trocar.",
          sources: [J84, B44],
          section: "airway",
          kind: "do",
        },
        {
          text: "Tape the tube securely and pad the face: robotic arms sit above the head.",
          sources: [B44],
          section: "airway",
          kind: "do",
        },
        {
          text: "Lithotomy in stirrups: limit hip abduction and external rotation; pad knees, heels and tucked hands.",
          sources: [J84],
          section: "room",
          kind: "do",
        },
        {
          text: "After tilt and insufflation, recheck the tube: the carina moves up and the tube can go endobronchial.",
          sources: [B44],
          section: "airway",
          kind: "do",
        },
        {
          text: "Entry is the riskiest step: over half of bowel and major vessel injuries happen at the first port.",
          sources: [J84],
          section: "conduct",
          kind: "know",
        },
      ],
    },
    {
      phase: "During the case",
      items: [
        {
          text: "Insufflation can cause profound vagal bradycardia or asystole: stop, release the pneumoperitoneum, and give atropine or glycopyrrolate if it persists.",
          sources: [J84, B44],
          section: "watch",
          kind: "know",
        },
        {
          text: "Steep tilt with pneumoperitoneum can nearly halve compliance: peak pressure rises on volume control, tidal volume falls on pressure control; add PEEP.",
          sources: [B44],
          section: "conduct",
          kind: "know",
        },
        {
          text: "Rising ETCO₂: raise minute ventilation; sudden unexplained hypercarbia suggests subcutaneous emphysema.",
          sources: [B44],
          section: "watch",
          kind: "know",
        },
        {
          text: "High airway pressure, hypoxia and hypotension: think tension capnothorax; desufflate, PEEP; needle or chest tube if severe.",
          sources: [B44],
          section: "watch",
          kind: "know",
        },
        {
          text: "Refractory hypotension: desufflate, level the table, and look for bleeding or capnothorax.",
          sources: [B44],
          section: "watch",
          kind: "know",
        },
        {
          text: "Count irrigation and hydrodissection fluid in and out: absorbed volume can cause overload.",
          sources: [J84],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Deep block needs train-of-four monitoring even with the arms tucked; reverse fully.",
          sources: [B44],
          section: "lines",
          kind: "do",
        },
        {
          text: "Chronic pain: ketamine 0.5 mg/kg then 5 mcg/kg/min.",
          sources: [J84],
          section: "drugs",
          kind: "do",
        },
        {
          text: "In a crisis, undock the robotic arms from the trocars before moving the patient.",
          sources: [B44],
          section: "conduct",
          kind: "do",
        },
      ],
    },
    {
      phase: "Emergence",
      items: [
        {
          text: "Standard emergence; dexamethasone and ondansetron, because PONV risk is very high.",
          sources: [J84],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Obese or COPD patients clear CO₂ slowly: keep ventilating if hypercarbia persists.",
          sources: [B44],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Phenazopyridine before culdoplasty shows ureteral jets at cystoscopy.",
          sources: [J84],
          section: "drugs",
          kind: "do",
        },
      ],
    },
    {
      phase: "After the case",
      items: [
        {
          text: "Ketorolac 15–30 mg IV at closing ± local anesthetic in the wounds; acetaminophen 1000 mg every 8 h.",
          sources: [J84],
          section: "postop",
          kind: "do",
        },
        {
          text: "Ibuprofen 200–800 mg every 6 h; hydromorphone 0.2–0.5 mg IV for breakthrough pain.",
          sources: [J84],
          section: "postop",
          kind: "do",
        },
        {
          text: "Shoulder pain from diaphragmatic irritation is common.",
          sources: [J84],
          section: "postop",
          kind: "know",
        },
        {
          text: "Bowel or bladder injury may show only after surgery; VTE prophylaxis; early feeding, Foley out and walking.",
          sources: [J84],
          section: "postop",
          kind: "do",
        },
      ],
    },
  ],
  differences: [
    {
      topic: "Insufflation pressure",
      detail:
        "Jaffe 6e 8.4 quotes 14–22 mm Hg. Barash 9e ch 44: at 15 mm Hg the IVC is compressed and cardiac output falls; pressure over 15 mm Hg is a risk factor for subcutaneous emphysema.",
      sources: [J84, B44],
      adopted: {
        text: "Keep it at 15 mm Hg or less, as Barash gives; above that, venous return falls and subcutaneous emphysema is more likely.",
        why: "Trials of laparoscopic surgery use 12–16 mm Hg as standard, and 44 trials found lower pressures cut pain without more complications; the 14–22 mm Hg Jaffe quotes runs above that range.",
        sources: [
          "barash9-ch44",
          "jaffe6-8.4",
          "lit-gurusamy2014",
          "lit-ortenzi2022",
        ],
      },
    },
    {
      topic: "Preventing bradycardia",
      detail:
        "Jaffe 6e 8.4: treat persistent or severe bradycardia with atropine 0.5 mg or glycopyrrolate 0.2–0.4 mg. Barash 9e ch 44: slower insufflation, lower pressure and glycopyrrolate beforehand can prevent it.",
      sources: [J84, B44],
      adopted: {
        text: "Treat persistent or severe bradycardia with atropine 0.5 mg or glycopyrrolate 0.2–0.4 mg, as Jaffe gives.",
        why: "No trial or guideline found settles this, so Gas follows Jaffe, the procedure-specific manual.",
        sources: ["jaffe6-8.4"],
        basis: "book",
      },
    },
    {
      topic: "Anesthetic and PONV",
      detail:
        "Jaffe 6e 8.4: standard maintenance with dexamethasone, ondansetron and aprepitant for a severe history. Barash 9e ch 44: propofol TIVA is an alternative with a PONV history, though not proven better than volatiles.",
      sources: [J84, B44],
      adopted: {
        text: "With a PONV history, propofol TIVA, as Barash offers, plus dexamethasone and ondansetron (aprepitant for a severe history), as Jaffe gives.",
        why: "A meta-analysis of 229 trials (20,991 patients) found PONV less common with propofol maintenance than with inhaled agents (relative risk 0.61), with slightly higher patient satisfaction.",
        sources: ["barash9-ch44", "jaffe6-8.4", "lit-schraag2018"],
      },
    },
  ],
};

/**
 * M-08b: cystoscopy and transurethral bladder procedures, from Jaffe 6e 9.0 and M&M 7e ch 32 (lithotomy position,
 * cystoscopy), read 8 Dec 2026.
 */
const cystoscopy: CaseChecklist = {
  setupId: "setup-cystoscopy",
  curated: true,
  phases: [
    {
      phase: "Before you go in",
      items: [
        {
          text: "Bladder tumor patients are usually older with CAD, CHF, PVD, cerebrovascular disease, COPD or renal impairment: find and treat these first.",
          sources: [J90, MM32],
          section: "preop",
          kind: "do",
        },
        {
          text: "Spinal cord injury: ask about autonomic hyperreflexia (flushing, headache, nasal stuffiness with voiding or stimuli below the injury).",
          sources: [J90],
          section: "preop",
          kind: "do",
        },
        {
          text: "Contractures and pressure sores complicate positioning; record any neuropathy before lithotomy.",
          sources: [J90, MM32],
          section: "preop",
          kind: "do",
        },
        {
          text: "Tests per history; lorazepam 1–2 mg PO 1–2 h before, or midazolam 1–2 mg IV.",
          sources: [J90],
          section: "preop",
          kind: "do",
        },
        {
          text: "Children usually need GA; biopsy, cautery or stent work needs regional or GA at any age.",
          sources: [MM32],
          section: "preop",
          kind: "know",
        },
      ],
    },
    {
      phase: "Room and drugs",
      items: [
        {
          text: "IV 18 gauge × 1; balanced salt 1–3 mL/kg/h (zero-balance approach).",
          sources: [J90],
          section: "lines",
          kind: "do",
        },
        {
          text: "Fluoroscopy with lead protection; electrocautery.",
          sources: [J90],
          section: "room",
          kind: "do",
        },
        {
          text: "With a cord injury, have antihypertensives ready: nitroprusside 0.5–5 mcg/kg/min, labetalol 5–10 mg or phentolamine 2–5 mg.",
          sources: [J90],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Water irrigation is kept to bladder tumor resection: it is hypotonic, and large absorption causes water intoxication.",
          sources: [MM32],
          section: "room",
          kind: "know",
        },
      ],
    },
    {
      phase: "Anesthetic",
      items: [
        {
          text: "Simple cystoscopy: topical 2% lidocaine jelly.",
          sources: [J90],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Block level: sacral for urethral work, T9–T10 for the bladder, up to T8 for the ureters (see differences).",
          sources: [J90, MM32],
          section: "blocks",
          kind: "know",
        },
        {
          text: "Spinal 0.75% bupivacaine 10–12 mg; for cases under 1 h, 7.5 mg, or 1.5% mepivacaine 45 mg.",
          sources: [J90],
          section: "blocks",
          kind: "do",
        },
        {
          text: "Avoid spinal lidocaine in lithotomy: transient neurologic symptoms reach about 30%.",
          sources: [J90],
          section: "blocks",
          kind: "do",
        },
        {
          text: "GA: standard induction, often with an LMA; watch saturation in obese, older or marginal-lung patients in lithotomy or head-down.",
          sources: [J90, MM32],
          section: "airway",
          kind: "do",
        },
        {
          text: "No succinylcholine in paraplegic or quadriplegic patients: hyperkalemia can cause VF or asystole.",
          sources: [J90],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Two people raise the legs together; pad the supports and keep the lateral knee off the strap (peroneal nerve).",
          sources: [MM32, J90],
          section: "room",
          kind: "do",
        },
      ],
    },
    {
      phase: "During the case",
      items: [
        {
          text: "Relaxation is not essential and long-acting opioids are unnecessary: pain is usually minimal.",
          sources: [J90],
          section: "drugs",
          kind: "know",
        },
        {
          text: "Autonomic hyperreflexia (injury above T10, milder below T5): severe hypertension, bradycardia, arrhythmias; deepen the anesthetic and treat the pressure.",
          sources: [J90],
          section: "watch",
          kind: "know",
        },
        {
          text: "Bladder perforation: shoulder pain when awake; under GA unexplained hypertension, tachycardia, rarely hypotension.",
          sources: [J90, MM32],
          section: "watch",
          kind: "know",
        },
      ],
    },
    {
      phase: "Emergence",
      items: [
        {
          text: "Lower the legs together and slowly, then take a BP at once; treat hypotension with fluid or ephedrine.",
          sources: [MM32, J90],
          section: "room",
          kind: "do",
        },
        {
          text: "After long lithotomy, check for foot drop (peroneal), medial calf numbness (saphenous) or thigh weakness (obturator, femoral).",
          sources: [MM32, J90],
          section: "conduct",
          kind: "do",
        },
      ],
    },
    {
      phase: "After the case",
      items: [
        {
          text: "Pain is mild: acetaminophen 1000 mg, fentanyl 25–50 mcg IV, ketorolac 15–30 mg IM or IV.",
          sources: [J90],
          section: "postop",
          kind: "do",
        },
        {
          text: "Irrigate tubes and catheters to clear clots.",
          sources: [J90],
          section: "postop",
          kind: "do",
        },
        {
          text: "Fever after stone or stent work: think bacteremia.",
          sources: [J90],
          section: "postop",
          kind: "do",
        },
        {
          text: "PONV protocol; early feeding, catheter removal and walking.",
          sources: [J90],
          section: "postop",
          kind: "do",
        },
      ],
    },
  ],
  differences: [
    {
      topic: "Block level",
      detail:
        "Jaffe 6e 9.0: level by site, sacral for the urethra, T9–T10 for the bladder, up to T8 for the ureters. M&M 7e ch 32: a T10 sensory level gives excellent anesthesia for all cystoscopic procedures.",
      sources: [J90, MM32],
      adopted: {
        text: "Set the level by site: sacral for the urethra, T9–T10 for the bladder, up to T8 for the ureters, as Jaffe gives.",
        why: "No trial or guideline found settles this, so Gas follows Jaffe, the procedure-specific manual.",
        sources: ["jaffe6-9.0"],
        basis: "book",
      },
    },
    {
      topic: "Spinal or epidural",
      detail:
        "Jaffe 6e 9.0: spinal or a continuous lumbar epidural with IV sedation. M&M 7e ch 32: most prefer spinal for its faster, denser block.",
      sources: [J90, MM32],
      adopted: {
        text: "Spinal or a continuous lumbar epidural with IV sedation, as Jaffe gives.",
        why: "No trial or guideline found settles this, so Gas follows Jaffe, the procedure-specific manual.",
        sources: ["jaffe6-9.0"],
        basis: "book",
      },
    },
    {
      topic: "Who needs more than topical",
      detail:
        "Jaffe 6e 9.0: topical lidocaine jelly suits simple cystoscopy. M&M 7e ch 32: children usually need GA, and any biopsy, cautery or stent work needs regional or GA.",
      sources: [J90, MM32],
      adopted: {
        text: "Adults having simple flexible cystoscopy: intraurethral lidocaine gel (Jaffe). Children, and any biopsy, cautery or stent work: regional or GA (M&M).",
        why: "A meta-analysis of four RCTs (411 men) found lidocaine gel made moderate-to-severe pain during flexible cystoscopy less likely than plain gel (odds ratio 1.7 for no such pain).",
        sources: ["jaffe6-9.0", "mm7-ch32", "lit-aaronson2009"],
      },
    },
  ],
};

const J82 = "jaffe6-8.2";

/**
 * M-08b: hysterectomy for benign disease (vaginal, abdominal), from Jaffe 6e 8.2, M&M 7e ch 48 (enhanced recovery) and
 * ch 32 (lithotomy position), read 8 Dec 2026.
 */
const hysterectomy: CaseChecklist = {
  setupId: "setup-gyn-hysterectomy",
  curated: true,
  phases: [
    {
      phase: "Before you go in",
      items: [
        {
          text: "Usually healthy; with advanced cancer get a CXR for effusion, and an ABG ± PFTs with lung involvement.",
          sources: [J82],
          section: "preop",
          kind: "do",
        },
        {
          text: "Blood loss from the primary problem and bowel prep (dehydration, electrolytes): Hb/Hct, type and screen or cross, pregnancy test.",
          sources: [J82],
          section: "preop",
          kind: "do",
        },
        {
          text: "Clear fluids up to 2 h before; a carbohydrate drink 2–3 h before helps most in open abdominal surgery.",
          sources: [MM48],
          section: "preop",
          kind: "do",
        },
        {
          text: "Midazolam 1–2 mg IV; acetaminophen 1000 mg, celecoxib 200 mg PO (gabapentin is not routine: see differences); aprepitant 40 mg for severe PONV history.",
          sources: [J82, "mm7-ch48", "lit-verret2020"],
          section: "preop",
          kind: "do",
        },
        {
          text: "Gabapentin can cause sedation and dizziness in older patients, raising fall risk.",
          sources: [MM48],
          section: "preop",
          kind: "know",
        },
        {
          text: "Plan analgesia: TAP block or epidural.",
          sources: [J82],
          section: "blocks",
          kind: "do",
        },
      ],
    },
    {
      phase: "Room and drugs",
      items: [
        {
          text: "IV 18 gauge × 1–2 with warm fluids; type and screen or cross for higher bleeding risk (cancer, prior radiation or surgery).",
          sources: [J82],
          section: "lines",
          kind: "do",
        },
        {
          text: "Abdominal: Foley ± arterial line and CVP for expected bleeding or major comorbidity. Vaginal: standard monitors ± Foley.",
          sources: [J82],
          section: "lines",
          kind: "do",
        },
        {
          text: "Antibiotic within 1 h before incision: cefoxitin or cefotetan 2 g + clindamycin 600 mg.",
          sources: [MM48, J82],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Be ready for vagal bradycardia with cervical or peritoneal traction.",
          sources: [J82],
          section: "watch",
          kind: "know",
        },
      ],
    },
    {
      phase: "Anesthetic",
      items: [
        {
          text: "Laparoscopic and robotic cases: GA with standard induction.",
          sources: [J82],
          section: "airway",
          kind: "do",
        },
        {
          text: "Pfannenstiel or vaginal in a normovolemic patient: spinal, epidural or CSE to T4–T6 with a pencil-point needle (see differences).",
          sources: [J82, MM48],
          section: "blocks",
          kind: "do",
        },
        {
          text: "Spinal 0.75% hyperbaric bupivacaine 10–15 mg ± fentanyl 10–20 mcg, with IV sedation.",
          sources: [J82],
          section: "blocks",
          kind: "do",
        },
        {
          text: "Epidural 1.5–2.0% lidocaine with epinephrine 1:200,000, 15–20 mL, then 3–5 mL as needed; test dose before using a CSE catheter.",
          sources: [J82],
          section: "blocks",
          kind: "do",
        },
        {
          text: "Open abdominal surgery: a thoracic epidural gives the best analgesia and less ileus.",
          sources: [MM48],
          section: "blocks",
          kind: "do",
        },
        {
          text: "Lithotomy: cushion the leg against the stirrup, avoid hip hyperflexion, keep shoulder abduction under 90°, protect fingers.",
          sources: [J82, MM32],
          section: "room",
          kind: "do",
        },
      ],
    },
    {
      phase: "During the case",
      items: [
        {
          text: "Relaxation for abdominal procedures.",
          sources: [J82],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Cervical or peritoneal manipulation can cause vagal bradycardia.",
          sources: [J82],
          section: "watch",
          kind: "know",
        },
        {
          text: "Epinephrine or vasopressin injected for cuff bleeding can cause hypertension and brady- or tachyarrhythmias.",
          sources: [J82],
          section: "watch",
          kind: "know",
        },
        {
          text: "Ketamine 0.5 mg/kg then 5 mcg/kg/min; low-dose ketamine also lowers opioid use and PONV.",
          sources: [J82, MM48],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Goal-directed fluid: too much and too little both worsen ileus.",
          sources: [MM48],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Laparoscopic or robotic: pneumoperitoneum and steep Trendelenburg precautions (see the laparoscopic hysterectomy setup).",
          sources: [J82],
          section: "conduct",
          kind: "do",
        },
      ],
    },
    {
      phase: "Emergence",
      items: [
        {
          text: "Dexamethasone and ondansetron: PONV incidence is high.",
          sources: [J82],
          section: "drugs",
          kind: "do",
        },
        {
          text: "From lithotomy, lower the legs together and slowly, then take a BP at once.",
          sources: [MM32],
          section: "room",
          kind: "do",
        },
      ],
    },
    {
      phase: "After the case",
      items: [
        {
          text: "Nonopioid-first analgesia; epidural opioid if a catheter is in, otherwise PCA.",
          sources: [J82, MM48],
          section: "postop",
          kind: "do",
        },
        {
          text: "Hct; CXR if a central line was placed.",
          sources: [J82],
          section: "postop",
          kind: "do",
        },
        {
          text: "Early feeding, Foley removal and walking; DVT prophylaxis timed around any epidural.",
          sources: [J82, MM48],
          section: "postop",
          kind: "do",
        },
        {
          text: "Watch for bladder, bowel or ureteral injury.",
          sources: [J82],
          section: "postop",
          kind: "know",
        },
      ],
    },
  ],
  differences: [
    {
      topic: "Which epidural",
      detail:
        "Jaffe 6e 8.2: spinal, epidural or CSE to T4–T6 for a Pfannenstiel or vaginal hysterectomy. M&M 7e ch 48: thoracic epidural for open abdominal surgery; lumbar epidurals are discouraged for abdominal incisions (patchy segmental analgesia, urinary retention, leg weakness, falls).",
      sources: [J82, MM48],
      adopted: {
        text: "Spinal, epidural or CSE to T4–T6 for a Pfannenstiel or vaginal hysterectomy, as Jaffe gives.",
        why: "No trial or guideline found settles this, so Gas follows Jaffe, the procedure-specific manual.",
        sources: ["jaffe6-8.2"],
        basis: "book",
      },
    },
    {
      topic: "Gabapentin",
      detail:
        "Jaffe 6e 8.2: gabapentin 600 mg PO before surgery. M&M 7e ch 48: a single preoperative dose may cut pain and opioid use for 24 h, but the dose is debated, and sedation and dizziness raise fall risk in older patients.",
      sources: [J82, MM48],
      adopted: {
        text: "Not routine: its pain benefit is below what patients notice, and dizziness and sedation raise fall risk; if your pathway uses it, give a single preoperative dose.",
        why: "A meta-analysis of 281 trials (24,682 adults) found pain reductions below the clinically important difference, no effect on chronic pain, and more dizziness and visual disturbance.",
        sources: ["mm7-ch48", "jaffe6-8.2", "lit-verret2020"],
      },
    },
  ],
};

const B45 = "barash9-ch45";

/**
 * M-08b: laparoscopic bariatric surgery, from Jaffe 6e 7.7 and Barash 9e ch 45 (anesthesia and obesity), read 8 Dec 2026.
 */
const bariatric: CaseChecklist = {
  setupId: "setup-lap-bariatric",
  curated: true,
  phases: [
    {
      phase: "Before you go in",
      items: [
        {
          text: "Airway: neck circumference (40 cm or more predicts difficulty), Mallampati and old anesthetic records.",
          sources: [J77, B45],
          section: "preop",
          kind: "do",
        },
        {
          text: "OSA is often undiagnosed: STOP-Bang 5–8 suggests moderate or severe OSA; patients bring their CPAP.",
          sources: [J77, B45],
          section: "preop",
          kind: "do",
        },
        {
          text: "Look for pulmonary hypertension and heart failure, which adiposity hides: ECG, and echo if symptomatic.",
          sources: [J77, B45],
          section: "preop",
          kind: "do",
        },
        {
          text: "After earlier bariatric surgery: protein, vitamin, iron and calcium deficiency.",
          sources: [J77, B45],
          section: "preop",
          kind: "do",
        },
        {
          text: "Hold diabetic drugs that morning and check glucose; stop ACE inhibitors and ARBs; H₂ blocker the night before and that morning.",
          sources: [J77],
          section: "preop",
          kind: "do",
        },
        {
          text: "Avoid sedative premedication (midazolam 1–2 mg IV only if very anxious).",
          sources: [J77],
          section: "preop",
          kind: "do",
        },
        {
          text: "Venous thromboembolism risk is high: compression devices with heparin, as the surgeon plans.",
          sources: [B45, J77],
          section: "preop",
          kind: "do",
        },
      ],
    },
    {
      phase: "Room and drugs",
      items: [
        {
          text: "A table rated for the weight (standard tables hold about 200 kg), with a beanbag and straps.",
          sources: [B45],
          section: "room",
          kind: "do",
        },
        {
          text: "Forearm or ankle cuff if the upper arm cuff does not fit; one 16–18 G IV with a fluid warmer.",
          sources: [J77],
          section: "lines",
          kind: "do",
        },
        {
          text: "Balanced salt 8–12 mL/kg/h, usually 2–3 L in total, to protect the kidneys and avoid rhabdomyolysis.",
          sources: [J77],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Difficult airway set: ramp, short handle, video laryngoscope, bougie, supraglottic airway, fiberoptic scope, front-of-neck kit; a second operator.",
          sources: [J77, B45],
          section: "airway",
          kind: "do",
        },
      ],
    },
    {
      phase: "Induction",
      items: [
        {
          text: "Ramp until the ear is level with the sternum; preoxygenate head-up until SpO₂ has been 100% for several minutes.",
          sources: [J77, B45],
          section: "airway",
          kind: "do",
        },
        {
          text: "Head-up gives the longest safe apnea time; still expect fast desaturation.",
          sources: [B45, J77],
          section: "airway",
          kind: "know",
        },
        {
          text: "Rapid sequence when indicated (reflux, diabetes, full stomach; see differences): propofol 2–2.5 mg/kg lean weight and succinylcholine 1 mg/kg total weight.",
          sources: [J77, B45, "lit-harter1998"],
          section: "airway",
          kind: "do",
        },
        {
          text: "Succinylcholine needs a larger dose (more pseudocholinesterase); dose rocuronium by lean weight, or it lasts longer.",
          sources: [B45],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Mask with two hands (thumbs along the mask, fingers behind the jaw angle); limit laryngoscopy to three attempts, then change plan.",
          sources: [B45],
          section: "airway",
          kind: "do",
        },
        {
          text: "Expected difficulty: awake fiberoptic or video laryngoscopic intubation; dexmedetomidine sedates without depressing breathing.",
          sources: [J77, B45],
          section: "airway",
          kind: "do",
        },
      ],
    },
    {
      phase: "During the case",
      items: [
        {
          text: "Pneumoperitoneum no higher than 15 mm Hg: 20 mm Hg or more compresses the cava and lowers cardiac output.",
          sources: [B45],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Recheck the tube after insufflation: the carina moves up and the tube can go endobronchial.",
          sources: [B45, J77],
          section: "airway",
          kind: "do",
        },
        {
          text: "Tidal volume 6–8 mL/kg predicted body weight; PEEP with recruitment maneuvers prevents atelectasis (see differences).",
          sources: [B45, J77, "lit-probese2019"],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Short-acting opioids (fentanyl, remifentanil 0.05–0.2 mcg/kg/min); dexmedetomidine spares opioid; avoid morphine and hydromorphone.",
          sources: [J77],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Profound relaxation; loss of pneumoperitoneum or tight port sites means the block is wearing off.",
          sources: [J77, B45],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Leak test through the gastric tube: keep the cuff sealed so saline or dye is not aspirated.",
          sources: [B45],
          section: "airway",
          kind: "do",
        },
        {
          text: "Withdraw every gastric tube and esophageal probe completely before the pouch is stapled.",
          sources: [J77, B45],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Dexamethasone 4–8 mg as part of multimodal PONV prophylaxis.",
          sources: [J77],
          section: "drugs",
          kind: "do",
        },
      ],
    },
    {
      phase: "Emergence",
      items: [
        {
          text: "Reverse fully: sugammadex dosed by actual weight; counsel on oral contraceptives after sugammadex.",
          sources: [B45, J77],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Extubate fully awake, upper body up 30–45°, often with a nasal airway.",
          sources: [J77],
          section: "airway",
          kind: "do",
        },
      ],
    },
    {
      phase: "After the case",
      items: [
        {
          text: "Recover semi-upright on oxygen; resume home CPAP or BiPAP.",
          sources: [J77, B45],
          section: "postop",
          kind: "do",
        },
        {
          text: "Continuous pulse oximetry with known or suspected OSA; hypoxic respiratory failure risk is highest in the first 72 h.",
          sources: [J77],
          section: "postop",
          kind: "do",
        },
        {
          text: "PCA dosed by lean weight; NSAIDs only for a day or two because of ulcer risk.",
          sources: [J77],
          section: "postop",
          kind: "do",
        },
        {
          text: "VTE prophylaxis and early walking; most go home within 48 h.",
          sources: [J77],
          section: "postop",
          kind: "do",
        },
      ],
    },
  ],
  differences: [
    {
      topic: "Rapid sequence",
      detail:
        "Jaffe 6e 7.7: rapid sequence with cricoid pressure for most patients. Barash 9e ch 45: decide case by case; fasted nondiabetic obese patients without reflux disease are unlikely to have large acidic gastric volumes, and normal fasting rules may be safe.",
      sources: [J77, B45],
      adopted: {
        text: "Decide case by case, as Barash gives: rapid sequence for reflux, diabetes or a full stomach; otherwise a standard induction after full preoxygenation.",
        why: "In 256 fasted surgical patients without gastrointestinal disease, high-volume acidic gastric contents were less common in obese than lean patients (27% vs 42%).",
        sources: ["barash9-ch45", "jaffe6-7.7", "lit-harter1998"],
      },
    },
    {
      topic: "Tidal volume",
      detail:
        "Jaffe 6e 7.7: 10–12 mL/kg ideal body weight in reverse Trendelenburg. Barash 9e ch 45: 6–8 mL/kg predicted body weight, with PEEP and recruitment maneuvers; larger volumes add pressure without better oxygenation.",
      sources: [J77, B45],
      adopted: {
        text: "Barash: 6–8 mL/kg predicted body weight, with PEEP and recruitment maneuvers.",
        why: "Lung-protective ventilation by predicted weight is the current standard; the largest trial in obese patients (PROBESE, 2,013 patients) ventilated every patient at 7 mL/kg predicted body weight.",
        sources: ["barash9-ch45", "lit-probese2019"],
      },
    },
  ],
};

const J102 = "jaffe6-10.2";

/**
 * M-08b: shoulder arthroplasty, from Jaffe 6e 10.2 and M&M 7e ch 38 (shoulder surgery, bone cement), read 8 Dec 2026.
 */
const shoulderArthroplasty: CaseChecklist = {
  setupId: "setup-shoulder-arthroplasty",
  curated: true,
  phases: [
    {
      phase: "Before you go in",
      items: [
        {
          text: "Rheumatoid: hoarseness (cricoarytenoid disease), limited neck and jaw motion (plan fiberoptic), cervical radiculopathy (C-spine films for neck symptoms).",
          sources: [J102],
          section: "preop",
          kind: "do",
        },
        {
          text: "Rheumatoid: look for pericardial effusion and valve or conduction disease (ECG; echo when severe).",
          sources: [J102],
          section: "preop",
          kind: "do",
        },
        {
          text: "Chronic steroids: hydrocortisone 100 mg IV every 8 h is an option; routine stress dosing is questioned.",
          sources: [J102],
          section: "preop",
          kind: "do",
        },
        {
          text: "Document any axillary nerve palsy (up to 15% after dislocation).",
          sources: [J102],
          section: "preop",
          kind: "do",
        },
        {
          text: "Contralateral phrenic or recurrent laryngeal palsy rules out interscalene block: hemidiaphragmatic paralysis is inevitable.",
          sources: [J102],
          section: "blocks",
          kind: "know",
        },
        {
          text: "Stop NSAIDs 5 days and aspirin 7 days before if possible; Hb/Hct.",
          sources: [J102],
          section: "preop",
          kind: "do",
        },
        {
          text: "Acetaminophen 1000 mg ± celecoxib 200 mg ± gabapentin 300 mg PO; aprepitant 40 mg for severe PONV history.",
          sources: [J102],
          section: "preop",
          kind: "do",
        },
      ],
    },
    {
      phase: "Room and drugs",
      items: [
        {
          text: "BP cuff on the upper arm, never the calf: calf systolic can read 40 mm Hg higher.",
          sources: [MM38, J102],
          section: "lines",
          kind: "do",
        },
        {
          text: "Arterial line for controlled hypotension or high-risk patients, transducer at the ear (brainstem level).",
          sources: [MM38, J102],
          section: "lines",
          kind: "do",
        },
        {
          text: "IV 16 gauge in the opposite arm; cell saver if a large loss is expected (up to 1000 mL).",
          sources: [J102],
          section: "lines",
          kind: "do",
        },
        {
          text: "Precordial Doppler for venous air embolism in the semisitting position.",
          sources: [J102],
          section: "lines",
          kind: "do",
        },
        {
          text: "Tranexamic acid 10–15 mg/kg before incision if the surgeon asks.",
          sources: [J102],
          section: "drugs",
          kind: "do",
        },
      ],
    },
    {
      phase: "Block and induction",
      items: [
        {
          text: "Interscalene single shot: 0.5% bupivacaine or ropivacaine 20 mL (onset within 30 min, lasts up to 10–12 h).",
          sources: [J102],
          section: "blocks",
          kind: "do",
        },
        {
          text: "Or a catheter tunneled away from the field: 0.2% at 6–8 mL/h; disposable pumps give 48–72 h of analgesia.",
          sources: [J102, MM38],
          section: "blocks",
          kind: "do",
        },
        {
          text: "The top of the shoulder (C3–C4) and medial arm (T2) may need separate field blocks.",
          sources: [J102],
          section: "blocks",
          kind: "know",
        },
        {
          text: "Distal alternatives: superior trunk, supraclavicular, or suprascapular with axillary nerve blocks.",
          sources: [MM38],
          section: "blocks",
          kind: "do",
        },
        {
          text: "Sedation for the block: midazolam 0.5–1 mg boluses, propofol 25–100 mcg/kg/min.",
          sources: [J102],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Rheumatoid airway: awake fiberoptic intubation; otherwise standard induction. Tape the tube to the opposite side.",
          sources: [J102],
          section: "airway",
          kind: "do",
        },
      ],
    },
    {
      phase: "During the case",
      items: [
        {
          text: "Beach chair: sit up gradually with stockings and preloaded fluid; postural hypotension is the commonest complication.",
          sources: [J102],
          section: "room",
          kind: "do",
        },
        {
          text: "If asked to lower BP, keep cerebral perfusion: blindness, stroke and brain death are reported in beach chair.",
          sources: [MM38, J102],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Prep hypotension: about 0.5 MAC, moderate relaxation, hydration.",
          sources: [J102],
          section: "watch",
          kind: "know",
        },
        {
          text: "Cement: raise FiO₂ beforehand; watch for sudden hypotension, hypoxia, arrhythmias or arrest (bone cement implantation syndrome).",
          sources: [MM38, J102],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Stop N₂O for humeral component placement (air embolism); avoid N₂O with methotrexate.",
          sources: [J102],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Long cases: sufentanil 0.25–1 mcg/kg/h.",
          sources: [J102],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Lateral position: check that traction is not pulling the patient off the table; watch for brachial plexus stretch.",
          sources: [J102],
          section: "room",
          kind: "do",
        },
      ],
    },
    {
      phase: "Emergence",
      items: [
        {
          text: "Do not wake the patient until the shoulder is secured in the sling and swathe.",
          sources: [J102],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Awake extubation for difficult airways; ondansetron and dexamethasone.",
          sources: [J102],
          section: "airway",
          kind: "do",
        },
      ],
    },
    {
      phase: "After the case",
      items: [
        {
          text: "Block plus multimodal analgesia (NSAIDs, acetaminophen, local anesthetic infusion); bolus or PCA opioid for the rest.",
          sources: [J102, MM38],
          section: "postop",
          kind: "do",
        },
        {
          text: "No intra-articular bupivacaine infusion: it is linked to glenohumeral chondrolysis.",
          sources: [MM38],
          section: "postop",
          kind: "do",
        },
        {
          text: "From the interscalene block expect Horner syndrome, hoarseness and a weak hemidiaphragm.",
          sources: [J102],
          section: "postop",
          kind: "know",
        },
        {
          text: "Antibiotics for 48 h; immediate passive motion.",
          sources: [J102],
          section: "postop",
          kind: "do",
        },
      ],
    },
  ],
  differences: [
    {
      topic: "Block choice",
      detail:
        "Jaffe 6e 10.2: interscalene single shot or catheter, with field blocks over the top of the shoulder and medial arm. M&M 7e ch 38: interscalene is ideal; superior trunk, supraclavicular or suprascapular with axillary blocks are alternatives, or a surgeon-placed subacromial catheter.",
      sources: [J102, MM38],
      adopted: {
        text: "Interscalene, as both books give; supraclavicular when the patient cannot afford a phrenic block, since pain relief is similar and diaphragm paresis less common, though not absent.",
        why: "A meta-analysis of 12 trials found similar 24-h pain and morphine use with a supraclavicular block, and less hemidiaphragmatic paresis (risk ratio 0.56) and Horner syndrome (0.29).",
        sources: ["mm7-ch38", "jaffe6-10.2", "lit-schubert2019"],
      },
    },
    {
      topic: "Lowering blood pressure",
      detail:
        "Jaffe 6e 10.2: if asked to lower BP, keep cerebral perfusion pressure. M&M 7e ch 38: controlled hypotension needs an arterial line with the transducer at the ear.",
      sources: [J102, MM38],
      adopted: {
        text: "Before lowering BP in the beach chair, place an arterial line zeroed at the ear (M&M) and keep cerebral perfusion pressure (Jaffe); cerebral oximetry helps when available.",
        why: "A systematic review of 9 studies found cerebral desaturation in about 29% of beach-chair cases, more with greater head elevation, and stressed measuring MAP at the right level.",
        sources: ["mm7-ch38", "jaffe6-10.2", "lit-pant2014"],
      },
    },
  ],
};

/**
 * M-08b: ureteroscopy and nephroscopy, from Jaffe 6e 9.0 and M&M 7e ch 32 (lithotomy, cystoscopy; ureteroscopy is
 * managed like cystoscopy), read 8 Dec 2026.
 */
const ureteroscopy: CaseChecklist = {
  setupId: "setup-ureteroscopy",
  curated: true,
  phases: [
    {
      phase: "Before you go in",
      items: [
        {
          text: "Paraplegic and quadriplegic stone formers return often: ask about autonomic hyperreflexia; contractures and pressure sores complicate positioning.",
          sources: [J90],
          section: "preop",
          kind: "do",
        },
        {
          text: "Older tumor patients: look for CAD, CHF, PVD, cerebrovascular disease, COPD and renal impairment.",
          sources: [J90, MM32],
          section: "preop",
          kind: "do",
        },
        {
          text: "Tests per history; lorazepam 1–2 mg PO 1–2 h before, or midazolam 1–2 mg IV.",
          sources: [J90],
          section: "preop",
          kind: "do",
        },
      ],
    },
    {
      phase: "Room and drugs",
      items: [
        {
          text: "IV 18 gauge × 1; balanced salt 1–3 mL/kg/h (zero-balance approach).",
          sources: [J90],
          section: "lines",
          kind: "do",
        },
        {
          text: "Fluoroscopy with lead protection; holmium or pulsed-dye laser lithotrite when stones need fragmenting.",
          sources: [J90],
          section: "room",
          kind: "do",
        },
        {
          text: "With a cord injury, antihypertensives ready: nitroprusside 0.5–5 mcg/kg/min, labetalol 5–10 mg or phentolamine 2–5 mg.",
          sources: [J90],
          section: "drugs",
          kind: "do",
        },
      ],
    },
    {
      phase: "Anesthetic",
      items: [
        {
          text: "Spinal or epidural up to T8 for ureteral work (see differences).",
          sources: [J90, MM32],
          section: "blocks",
          kind: "do",
        },
        {
          text: "Spinal 0.75% bupivacaine 10–12 mg; under 1 h, 7.5 mg or 1.5% mepivacaine 45 mg; avoid lidocaine in lithotomy (transient neurologic symptoms about 30%).",
          sources: [J90],
          section: "blocks",
          kind: "do",
        },
        {
          text: "GA: standard induction; intubation often unnecessary (consider an LMA).",
          sources: [J90, MM32],
          section: "airway",
          kind: "do",
        },
        {
          text: "No succinylcholine in paraplegic or quadriplegic patients (hyperkalemia).",
          sources: [J90],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Two people raise the legs together; pad the supports and keep the lateral knee off the strap.",
          sources: [MM32, J90],
          section: "room",
          kind: "do",
        },
      ],
    },
    {
      phase: "During the case",
      items: [
        {
          text: "Relaxation is not essential; pain is usually minimal, so no long-acting opioids.",
          sources: [J90],
          section: "drugs",
          kind: "know",
        },
        {
          text: "Autonomic hyperreflexia: severe hypertension, bradycardia, arrhythmias; deepen the anesthetic and treat the pressure.",
          sources: [J90],
          section: "watch",
          kind: "know",
        },
        {
          text: "Ureteral perforation: shoulder pain when awake; under GA unexplained hypertension, tachycardia, rarely hypotension.",
          sources: [J90],
          section: "watch",
          kind: "know",
        },
        {
          text: "Watch saturation in obese, older or marginal-lung patients in lithotomy.",
          sources: [MM32],
          section: "conduct",
          kind: "do",
        },
      ],
    },
    {
      phase: "Emergence",
      items: [
        {
          text: "Lower the legs together and slowly, then take a BP at once.",
          sources: [MM32, J90],
          section: "room",
          kind: "do",
        },
        {
          text: "After lithotomy, check for foot drop (peroneal) or medial calf numbness (saphenous).",
          sources: [MM32, J90],
          section: "conduct",
          kind: "do",
        },
      ],
    },
    {
      phase: "After the case",
      items: [
        {
          text: "Pain is mild: acetaminophen 1000 mg, fentanyl 25–50 mcg IV, ketorolac 15–30 mg IM or IV.",
          sources: [J90],
          section: "postop",
          kind: "do",
        },
        {
          text: "Fever after stone work: think bacteremia.",
          sources: [J90],
          section: "postop",
          kind: "do",
        },
        {
          text: "Irrigate tubes and catheters to clear clots; usually home from PACU.",
          sources: [J90],
          section: "postop",
          kind: "do",
        },
      ],
    },
  ],
  differences: [
    {
      topic: "Block level",
      detail:
        "Jaffe 6e 9.0: up to T8 for the ureters. M&M 7e ch 32: a T10 level suffices for all cystoscopic procedures, and ureteroscopy is managed like cystoscopy; renal innervation runs from T10 to L2.",
      sources: [J90, MM32],
      adopted: {
        text: "A level up to T8 for the ureters, as Jaffe gives.",
        why: "No trial or guideline found settles this, so Gas follows Jaffe, the procedure-specific manual.",
        sources: ["jaffe6-9.0"],
        basis: "book",
      },
    },
    {
      topic: "Spinal or epidural",
      detail:
        "Jaffe 6e 9.0: spinal or a continuous lumbar epidural with IV sedation. M&M 7e ch 32: most prefer spinal for its faster, denser block.",
      sources: [J90, MM32],
      adopted: {
        text: "Spinal or a continuous lumbar epidural with IV sedation, as Jaffe gives.",
        why: "No trial or guideline found settles this, so Gas follows Jaffe, the procedure-specific manual.",
        sources: ["jaffe6-9.0"],
        basis: "book",
      },
    },
  ],
};

const J20 = "jaffe6-2.0";
const MM36 = "mm7-ch36";

/**
 * M-08b: cataract extraction, from Jaffe 6e 2.0 and M&M 7e ch 36 (ophthalmic surgery), read 8 Dec 2026.
 */
const cataract: CaseChecklist = {
  setupId: "setup-cataract",
  curated: true,
  phases: [
    {
      phase: "Before you go in",
      items: [
        {
          text: "Usually elderly with heart disease, hypertension and diabetes: full history and examination even for MAC; ECG.",
          sources: [J20],
          section: "preop",
          kind: "know",
        },
        {
          text: "Block or MAC is unsuitable with a movement disorder, bleeding diathesis, open eye, claustrophobia, chronic cough or reflux, or inability to lie flat or cooperate.",
          sources: [J20, MM36],
          section: "preop",
          kind: "know",
        },
        {
          text: "Antiplatelets and anticoagulants are generally continued (especially with INR ≤ 1.5); any stop is decided with the surgeon and prescriber.",
          sources: [J20],
          section: "preop",
          kind: "do",
        },
        {
          text: "Diabetes: two-thirds of the usual insulin the evening before, half the NPH dose in the morning; D5 LR if glucose under 90 mg/dL.",
          sources: [J20],
          section: "preop",
          kind: "do",
        },
        {
          text: "Review eye drops: echothiophate prolongs succinylcholine 20–30 min; timolol can cause bradycardia and bronchospasm.",
          sources: [J20, MM36],
          section: "preop",
          kind: "do",
        },
        {
          text: "Explain every step (IV, monitors, block, prep, drape, oxygen); midazolam 0.5–1 mg IV often helps.",
          sources: [J20],
          section: "preop",
          kind: "do",
        },
      ],
    },
    {
      phase: "Room and drugs",
      items: [
        {
          text: "One 18–20 G IV; NS or LR 1.5–3 mL/kg/h (a full bladder causes hypertension and agitation).",
          sources: [J20],
          section: "lines",
          kind: "do",
        },
        {
          text: "Oxygen under the drape, FiO₂ under 0.3 if cautery may be used (fire risk).",
          sources: [J20],
          section: "room",
          kind: "do",
        },
        {
          text: "Labetalol, hydralazine and atropine ready; everything for GA at hand.",
          sources: [J20, MM36],
          section: "drugs",
          kind: "do",
        },
      ],
    },
    {
      phase: "Anesthetic",
      items: [
        {
          text: "Topical: preservative-free tetracaine 0.5% or lidocaine 2–4%, intracameral 1% lidocaine for some; expect some eye and lid movement.",
          sources: [J20],
          section: "blocks",
          kind: "do",
        },
        {
          text: "Topical suits anterior chamber surgery by a fast, gentle surgeon, not posterior chamber work.",
          sources: [MM36],
          section: "blocks",
          kind: "know",
        },
        {
          text: "Block if the eye cannot stay still: retrobulbar 3–5 mL, peribulbar 6–8 mL, or sub-Tenon 3–5 mL (fewest serious complications).",
          sources: [J20, MM36],
          section: "blocks",
          kind: "do",
        },
        {
          text: "No retrobulbar block with anticoagulation, extreme myopia (long globe) or an open eye injury.",
          sources: [MM36],
          section: "blocks",
          kind: "do",
        },
        {
          text: "Aspirate before injecting: forceful injection into the ophthalmic artery can cause an instant seizure.",
          sources: [MM36, J20],
          section: "blocks",
          kind: "do",
        },
        {
          text: "Cover a painful block briefly: remifentanil 0.25–1 mcg/kg, alfentanil 5–7 mcg/kg or propofol 30–50 mg; be ready for apnea.",
          sources: [J20],
          section: "drugs",
          kind: "do",
        },
      ],
    },
    {
      phase: "During the case",
      items: [
        {
          text: "Keep sedation light: deep sedation brings snoring, head movement, apnea and aspiration risk.",
          sources: [J20, MM36],
          section: "conduct",
          kind: "do",
        },
        {
          text: "After a retrobulbar block, watch breathing: spread to the brainstem causes apnea within 20 min; ventilate until it resolves.",
          sources: [MM36],
          section: "watch",
          kind: "know",
        },
        {
          text: "Oculocardiac reflex (bradycardia, ectopy, asystole): stop manipulation, check depth and oxygenation, atropine 10 mcg/kg if it persists.",
          sources: [MM36, J20],
          section: "watch",
          kind: "know",
        },
        {
          text: "Hypertension from anxiety, pain or phenylephrine drops: reassurance, more local, labetalol 5 mg or hydralazine 2.5 mg increments.",
          sources: [J20],
          section: "watch",
          kind: "know",
        },
        {
          text: "No coughing or Valsalva; remifentanil 0.025–0.05 mcg/kg/min helps patients with arthritic pain lying flat.",
          sources: [J20],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Keep air flowing under the drape and keep talking to the patient.",
          sources: [J20],
          section: "conduct",
          kind: "do",
        },
      ],
    },
    {
      phase: "After the case",
      items: [
        {
          text: "Retrobulbar hemorrhage (1–3%): pressure bandage; the case is usually cancelled.",
          sources: [J20],
          section: "postop",
          kind: "know",
        },
        {
          text: "Cyclopentolate or atropine drops can cause central anticholinergic syndrome: physostigmine 0.01–0.03 mg/kg.",
          sources: [J20],
          section: "postop",
          kind: "know",
        },
        {
          text: "Watch for myocardial ischemia, corneal abrasion, nausea (ondansetron 4 mg) and diplopia after blocks.",
          sources: [J20],
          section: "postop",
          kind: "know",
        },
        {
          text: "Acetaminophen 325–1000 mg PO and NSAIDs if not contraindicated; patch or shield for 24 h.",
          sources: [J20],
          section: "postop",
          kind: "do",
        },
      ],
    },
  ],
  differences: [
    {
      topic: "Retrobulbar volume",
      detail:
        "Jaffe 6e 2.0: 3–5 mL plus a 4–8 mL facial nerve block. M&M 7e ch 36: 2–5 mL of lidocaine 2% or bupivacaine or ropivacaine 0.75%.",
      sources: [J20, MM36],
      adopted: {
        text: "Retrobulbar 3–5 mL plus a 4–8 mL facial nerve block, as Jaffe gives.",
        why: "No trial or guideline found settles this, so Gas follows Jaffe, the procedure-specific manual.",
        sources: ["jaffe6-2.0"],
        basis: "book",
      },
    },
    {
      topic: "Peribulbar technique",
      detail:
        "Jaffe 6e 2.0: 6–8 mL just above the inferior rim, then orbital compression. M&M 7e ch 36: 5 mL inferotemporally, with a second 5 mL nasal injection if needed for akinesia.",
      sources: [J20, MM36],
      adopted: {
        text: "Peribulbar 6–8 mL just above the inferior rim, then orbital compression, as Jaffe gives.",
        why: "No trial or guideline found settles this, so Gas follows Jaffe, the procedure-specific manual.",
        sources: ["jaffe6-2.0"],
        basis: "book",
      },
    },
    {
      topic: "Topical regimen",
      detail:
        "Jaffe 6e 2.0: tetracaine 0.5% or lidocaine 2–4%, ± intracameral 1% lidocaine. M&M 7e ch 36: proparacaine 0.5% every 5 min five times, then lidocaine gel to the conjunctival sacs; tetracaine 0.5% is an option.",
      sources: [J20, MM36],
      adopted: {
        text: "Topical drops (tetracaine 0.5% or lidocaine 2–4%), as Jaffe gives, adding intracameral 0.5–1% lidocaine to lower intraoperative pain.",
        why: "A Cochrane review of 13 trials (2388 eyes) found intracameral lidocaine lowered the odds of any intraoperative pain by 60%, with no loss of corneal endothelial cells.",
        sources: ["jaffe6-2.0", "lit-minakaran2020"],
      },
    },
  ],
};

/**
 * M-08b: retinal surgery (scleral buckle, vitrectomy), from Jaffe 6e 2.0 and M&M 7e ch 36 (intraocular gas, eye blocks,
 * oculocardiac reflex), read 8 Dec 2026.
 */
const retinalSurgery: CaseChecklist = {
  setupId: "setup-retinal-surgery",
  curated: true,
  phases: [
    {
      phase: "Before you go in",
      items: [
        {
          text: "Usually adults with diabetes, myopia, trauma or prior cataract surgery; sometimes premature infants or children.",
          sources: [J20],
          section: "preop",
          kind: "know",
        },
        {
          text: "Ask about claustrophobia, positional pain and breathlessness lying flat; explaining the procedure reduces the need for anxiolytics.",
          sources: [J20],
          section: "preop",
          kind: "do",
        },
        {
          text: "Acetazolamide causes acidosis, hypokalemia and hyponatremia: check electrolytes.",
          sources: [J20],
          section: "preop",
          kind: "do",
        },
        {
          text: "Mannitol to lower IOP: no more than 1.5–2 g/kg over 30–60 min; fast large doses cause hypotension and heart failure.",
          sources: [J20],
          section: "preop",
          kind: "do",
        },
        {
          text: "Sickle cell disease: hydrate and transfuse to HbA above 40%; avoid oversedation.",
          sources: [J20],
          section: "preop",
          kind: "do",
        },
        {
          text: "Midazolam 1–2 mg IV increments in adults (0.5 mg/kg PO in children); acetaminophen 1000 mg PO.",
          sources: [J20],
          section: "preop",
          kind: "do",
        },
      ],
    },
    {
      phase: "Room and drugs",
      items: [
        {
          text: "One 18–20 G IV (20 G in children); NS or LR 4–6 mL/kg/h.",
          sources: [J20],
          section: "lines",
          kind: "do",
        },
        {
          text: "FiO₂ under 0.3 with open oxygen if cautery may be used; blow unheated air under the drapes to clear CO₂.",
          sources: [J20],
          section: "room",
          kind: "do",
        },
        {
          text: "Processed EEG can guide sedation.",
          sources: [J20],
          section: "lines",
          kind: "do",
        },
      ],
    },
    {
      phase: "Anesthetic",
      items: [
        {
          text: "Most cases: retrobulbar, peribulbar or sub-Tenon block with MAC, for a still, comfortable patient who does not fall asleep (sudden waking means movement).",
          sources: [J20, MM36],
          section: "blocks",
          kind: "know",
        },
        {
          text: "GA for cases over about 2 h or patients who cannot cooperate: standard induction without pressing the mask on the eye.",
          sources: [J20],
          section: "airway",
          kind: "do",
        },
        {
          text: "After a retrobulbar block, watch breathing: apnea from brainstem spread starts within 20 min.",
          sources: [MM36],
          section: "watch",
          kind: "know",
        },
        {
          text: "Decide on N₂O before you start: avoiding it entirely is the simplest course in retinal surgery.",
          sources: [MM36],
          section: "conduct",
          kind: "do",
        },
      ],
    },
    {
      phase: "During the case",
      items: [
        {
          text: "Stop N₂O at least 15 min before air or gas is injected: it expands the bubble and raises IOP.",
          sources: [J20, MM36],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Nondepolarizing relaxation helps keep the eye still under GA.",
          sources: [J20],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Scleral buckle placement can hurt under a block: short-acting analgesics.",
          sources: [J20],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Oculocardiac reflex: stop manipulation, check depth and oxygenation, atropine 10 mcg/kg if it persists.",
          sources: [MM36, J20],
          section: "watch",
          kind: "know",
        },
        {
          text: "Avoid persistently low blood pressure: it can cause retinal ischemia and central retinal artery occlusion.",
          sources: [J20],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Long MAC cases: allow short breaks for the patient to shift.",
          sources: [J20],
          section: "conduct",
          kind: "do",
        },
      ],
    },
    {
      phase: "Emergence",
      items: [
        {
          text: "Smooth emergence: opioids and lidocaine 1–1.5 mg/kg IV 5 min before extubation; no coughing or bucking.",
          sources: [J20],
          section: "airway",
          kind: "do",
        },
        {
          text: "PONV prophylaxis: metoclopramide 10–20 mg and ondansetron 4–8 mg 30 min before the end.",
          sources: [J20],
          section: "drugs",
          kind: "do",
        },
      ],
    },
    {
      phase: "After the case",
      items: [
        {
          text: "Gas bubble in the eye: no N₂O at any later anesthetic until it is absorbed (see differences).",
          sources: [J20, MM36],
          section: "postop",
          kind: "do",
        },
        {
          text: "Head position as the surgeon orders (face down after gas injection).",
          sources: [J20],
          section: "postop",
          kind: "do",
        },
        {
          text: "Treat eye pain (a corneal abrasion also causes vomiting); watch for vitreous hemorrhage, raised IOP, diplopia and loss of vision.",
          sources: [J20],
          section: "postop",
          kind: "do",
        },
        {
          text: "Acetaminophen 1 g; oral opioids may be needed, especially without a retrobulbar block.",
          sources: [J20],
          section: "postop",
          kind: "do",
        },
      ],
    },
  ],
  differences: [
    {
      topic: "N₂O after gas injection",
      detail:
        "Jaffe 6e 2.0: avoid N₂O for 14 days after air, 30 days after SF₆ and 90 days after C₃F₈. M&M 7e ch 36: avoid it for 5 days after air and 10 days after SF₆, and avoiding N₂O entirely is simplest.",
      sources: [J20, MM36],
      adopted: {
        text: "Jaffe: no N₂O for 14 days after air, 30 days after SF₆ and 90 days after C₃F₈, and none while any bubble remains.",
        why: "Reports of N₂O given with gas still in the eye describe blindness from bubble expansion and high eye pressure; Jaffe also covers C₃F₈, the longest-lasting gas, which M&M omits.",
        sources: ["jaffe6-2.0", "lit-fu2002"],
      },
    },
  ],
};

/**
 * M-08c: laparoscopic appendectomy, from Jaffe 6e 7.7 with Barash 9e ch 44 (laparoscopy) and M&M 7e ch 41 (case
 * discussion: appendicitis in pregnancy), read 8 Dec 2026.
 */
const lapAppendectomy: CaseChecklist = {
  setupId: "setup-lap-appendectomy",
  curated: true,
  phases: [
    {
      phase: "Before you go in",
      items: [
        {
          text: "Usually young and healthy, but treat as a full stomach; fever, vomiting and poor intake mean dehydration: hydrate before induction.",
          sources: [J77],
          section: "preop",
          kind: "do",
        },
        {
          text: "Leukocytosis (10,000–18,000) and hemoconcentration are common: CBC and renal panel.",
          sources: [J77],
          section: "preop",
          kind: "do",
        },
        {
          text: "Pregnancy test in women of childbearing age; a positive test changes the plan (see the next phase).",
          sources: [J77, MM],
          section: "preop",
          kind: "do",
        },
        {
          text: "Ask which opioids were given in the emergency department; midazolam 1–2 mg IV if needed.",
          sources: [J77],
          section: "preop",
          kind: "do",
        },
        {
          text: "History of severe PONV: acetaminophen 1000 mg and aprepitant 40 mg PO before surgery.",
          sources: [J77],
          section: "preop",
          kind: "do",
        },
      ],
    },
    {
      phase: "If she is pregnant",
      items: [
        {
          text: "Appendectomy is the commonest general surgical operation in pregnancy (about 1 in 1500); diagnosis is harder, so disease is often advanced.",
          sources: [MM],
          section: "preop",
          kind: "know",
        },
        {
          text: "From 24 weeks: fetal heart rate and uterine activity monitored before surgery and in recovery; tocolysis if contractions start.",
          sources: [MM],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Left uterine displacement when supine; avoid maternal hypotension, hypovolemia, hypoxemia and anemia.",
          sources: [MM],
          section: "room",
          kind: "do",
        },
        {
          text: "Laparoscopy is safe: mild hyperventilation and limiting insufflation pressure and duration reduce fetal acidosis.",
          sources: [MM],
          section: "conduct",
          kind: "know",
        },
        {
          text: "Keep drug exposure to what is needed; general anesthesia suits the laparoscopic approach.",
          sources: [MM],
          section: "conduct",
          kind: "do",
        },
      ],
    },
    {
      phase: "Room and drugs",
      items: [
        {
          text: "One 16–18 G IV, balanced salt 3–5 mL/kg/h, active warming, urinary catheter.",
          sources: [J77],
          section: "lines",
          kind: "do",
        },
        {
          text: "Antibiotic before incision, for example cefotaxime 1–2 g IV or piperacillin–tazobactam.",
          sources: [J77],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Orogastric or nasogastric tube to empty the stomach before the trocars go in.",
          sources: [J77, B44],
          section: "room",
          kind: "do",
        },
        {
          text: "Glycopyrrolate or atropine at hand: insufflation can cause vagal bradycardia, even asystole.",
          sources: [B44],
          section: "drugs",
          kind: "do",
        },
      ],
    },
    {
      phase: "Anesthetic",
      items: [
        {
          text: "Rapid sequence: preoxygenate, cricoid pressure, etomidate 0.1–0.4 mg/kg or propofol 1.5–3 mg/kg, succinylcholine 1.5 mg/kg.",
          sources: [J77],
          section: "airway",
          kind: "do",
        },
        {
          text: "Maintenance without nitrous oxide (see differences).",
          sources: [J77, B44],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Muscle relaxation helps umbilical closure.",
          sources: [J77],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Consider a truncal block before incision as part of ERAS (see differences).",
          sources: [J77, B44],
          section: "blocks",
          kind: "do",
        },
      ],
    },
    {
      phase: "During the case",
      items: [
        {
          text: "Pneumoperitoneum lowers venous return and cardiac output and raises SVR; urine output may fall.",
          sources: [J77, B44],
          section: "conduct",
          kind: "know",
        },
        {
          text: "Raise minute ventilation as CO₂ is absorbed; use PEEP and watch peak pressure as compliance falls.",
          sources: [J77, B44],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Table rolled left and tilted to expose the appendix; listen and check the tube after every change (endobronchial intubation).",
          sources: [J77, B44],
          section: "room",
          kind: "do",
        },
        {
          text: "Bradycardia on insufflation: ask the surgeon to stop and deflate, then reinsufflate slowly at a lower pressure.",
          sources: [B44],
          section: "watch",
          kind: "know",
        },
        {
          text: "Rising airway pressure, falling SpO₂, subcutaneous emphysema: capnothorax. Desufflate, hyperventilate, add PEEP; decompress if unstable.",
          sources: [B44, J77],
          section: "watch",
          kind: "know",
        },
        {
          text: "Sudden hypotension, arrhythmia and a falling ETCO₂: CO₂ embolism. Stop insufflation, 100% oxygen, fluid, head-down and left side down.",
          sources: [B44, J77],
          section: "watch",
          kind: "know",
        },
        {
          text: "Unexpected pathology may need conversion to laparotomy.",
          sources: [J77],
          section: "conduct",
          kind: "know",
        },
      ],
    },
    {
      phase: "Emergence",
      items: [
        {
          text: "Extubate awake with active laryngeal reflexes.",
          sources: [J77],
          section: "airway",
          kind: "do",
        },
        {
          text: "PONV prophylaxis (dexamethasone and ondansetron): laparoscopy carries a higher PONV risk.",
          sources: [J77, B44],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Local wound infiltration agreed with the surgeon.",
          sources: [J77, B44],
          section: "blocks",
          kind: "do",
        },
      ],
    },
    {
      phase: "After the case",
      items: [
        {
          text: "Acetaminophen and NSAIDs first (ketorolac 30 mg IV), opioids only as needed.",
          sources: [J77, B44],
          section: "postop",
          kind: "do",
        },
        {
          text: "PONV and urinary retention (straight catheterization) are the main early problems.",
          sources: [J77],
          section: "postop",
          kind: "know",
        },
        {
          text: "Many go home from PACU or within 24 h; early feeding and walking; consider DVT prophylaxis.",
          sources: [J77],
          section: "postop",
          kind: "do",
        },
        {
          text: "Perforation raises morbidity from about 3% to 20–50% (abscess, hematoma, ileus).",
          sources: [J77],
          section: "postop",
          kind: "know",
        },
      ],
    },
  ],
  differences: [
    {
      topic: "Nitrous oxide",
      detail:
        "Jaffe 6e 7.7: standard maintenance without N₂O. Barash 9e ch 44: N₂O in laparoscopy is controversial; it does not appear to distend the bowel or spoil the view, its extra PONV risk is offset by prophylaxis or propofol, and although it can reach combustible levels in the abdomen within 30 min, fires are exceedingly rare.",
      sources: [J77, B44],
      adopted: {
        text: "N₂O is optional: maintenance without it is the default (Jaffe), but it may be used in short cases with PONV prophylaxis (Barash).",
        why: "In a randomized trial of laparoscopic bariatric cases, surgeons could not tell when N₂O was used; Barash 9e finds its added PONV offset by prophylaxis.",
        sources: ["jaffe6-7.7", "barash9-ch44", "lit-brodsky2005"],
      },
    },
    {
      topic: "Truncal blocks",
      detail:
        "Jaffe 6e 7.7: consider nerve blocks before incision as part of ERAS. Barash 9e ch 44: the role of the transversus abdominis plane block is unclear, though it remains a viable option; neuraxial analgesia is not routine unless conversion to laparotomy is likely.",
      sources: [J77, B44],
      adopted: {
        text: "Offer a TAP block, by ultrasound or placed laparoscopically by the surgeon, as Jaffe suggests: it eases the first 12 h better than port-site infiltration.",
        why: "In a three-center trial of 167 adults, a laparoscopic-assisted TAP block lowered pain at 6 and 12 h (not 24 h) and oxycodone use against port-site infiltration; an earlier review found benefit after appendectomy too.",
        sources: [
          "jaffe6-7.7",
          "barash9-ch44",
          "lit-daly2025",
          "lit-abdallah2012",
        ],
      },
    },
  ],
};

/**
 * M-08c: open inguinal hernia repair, from Jaffe 6e 7.9 with M&M 7e ch 45 (complications) and ch 46 (truncal
 * blocks), read 8 Dec 2026.
 */
const J79 = "jaffe6-7.9";
const MM46 = "mm7-ch46";

const inguinalHernia: CaseChecklist = {
  setupId: "setup-inguinal-hernia",
  curated: true,
  phases: [
    {
      phase: "Before you go in",
      items: [
        {
          text: "Look for what raised abdominal pressure (chronic cough, bladder outlet obstruction, constipation, heavy effort) and treat it to lower recurrence.",
          sources: [J79],
          section: "preop",
          kind: "do",
        },
        {
          text: "Neuraxial planned: examine the back and check coagulation if indicated.",
          sources: [J79],
          section: "preop",
          kind: "do",
        },
        {
          text: "Incarcerated or strangulated hernia: emergency surgery, full stomach, fluid and electrolyte loss, possible bowel resection.",
          sources: [J79],
          section: "preop",
          kind: "know",
        },
        {
          text: "Acetaminophen 1000 mg PO; aprepitant 40 mg PO with a history of severe PONV.",
          sources: [J79],
          section: "preop",
          kind: "do",
        },
      ],
    },
    {
      phase: "Room and drugs",
      items: [
        {
          text: "One 16–18 G IV; balanced salt 2–4 mL/kg/h; blood loss is minimal.",
          sources: [J79],
          section: "lines",
          kind: "do",
        },
        {
          text: "Expect vagal bradycardia and hypotension from traction on the sac or bowel.",
          sources: [J79],
          section: "watch",
          kind: "know",
        },
        {
          text: "Spinal or epidural kit if chosen; ultrasound for a TAP block.",
          sources: [J79, MM46],
          section: "blocks",
          kind: "do",
        },
      ],
    },
    {
      phase: "Anesthetic",
      items: [
        {
          text: "Local, neuraxial or general all suit an uncomplicated hernia.",
          sources: [J79],
          section: "blocks",
          kind: "know",
        },
        {
          text: "Spinal to T4–T6: hyperbaric bupivacaine 0.75% 10–15 mg or tetracaine 0.5% 12–16 mg, ± fentanyl 10–20 mcg or morphine 100–200 mcg.",
          sources: [J79],
          section: "blocks",
          kind: "do",
        },
        {
          text: "Epidural: test dose 3 mL of 1.5% lidocaine with 1:200,000 epinephrine, then 5–7 mL increments to about 20 mL.",
          sources: [J79],
          section: "blocks",
          kind: "do",
        },
        {
          text: "Local: field block plus ilioinguinal and iliohypogastric blocks with 0.5% bupivacaine and epinephrine, often by the surgeon, with a gentle technique (see differences).",
          sources: [J79, MM46],
          section: "blocks",
          kind: "do",
        },
        {
          text: "A TAP block covers the lower abdominal wall but not peritoneal traction: add IV or local supplementation.",
          sources: [MM46],
          section: "blocks",
          kind: "do",
        },
        {
          text: "General: LMA for an uncomplicated chronic hernia; obstruction, incarceration or strangulation need rapid sequence and a tube.",
          sources: [J79],
          section: "airway",
          kind: "do",
        },
      ],
    },
    {
      phase: "During the case",
      items: [
        {
          text: "Relaxant only if the surgeon needs it for the repair.",
          sources: [J79],
          section: "drugs",
          kind: "do",
        },
        {
          text: "After a spinal, bradycardia can precede cardiac arrest, even in young healthy patients: treat hypovolemia, hypotension and bradycardia promptly.",
          sources: [MM45],
          section: "watch",
          kind: "know",
        },
      ],
    },
    {
      phase: "Emergence",
      items: [
        {
          text: "Consider deep extubation so the patient does not cough and strain against the repair; not after rapid sequence or awake intubation.",
          sources: [J79],
          section: "airway",
          kind: "do",
        },
        {
          text: "PONV prophylaxis with dexamethasone and ondansetron.",
          sources: [J79],
          section: "drugs",
          kind: "do",
        },
      ],
    },
    {
      phase: "After the case",
      items: [
        {
          text: "Urinary retention is common after neuraxial anesthesia (S2–S4 block, epidural opioids): catheterize if needed.",
          sources: [J79, MM45],
          section: "postop",
          kind: "do",
        },
        {
          text: "Post-dural puncture headache is possible after neuraxial anesthesia.",
          sources: [J79],
          section: "postop",
          kind: "know",
        },
        {
          text: "Coughing or straining can disrupt the repair.",
          sources: [J79],
          section: "postop",
          kind: "know",
        },
        {
          text: "The block usually covers early pain; then oral acetaminophen, alone or with codeine or oxycodone.",
          sources: [J79],
          section: "postop",
          kind: "do",
        },
        {
          text: "Early feeding and walking; wound abscess under 3%, hematoma under 2%.",
          sources: [J79],
          section: "postop",
          kind: "do",
        },
      ],
    },
  ],
  differences: [
    {
      topic: "Block for a local technique",
      detail:
        "Jaffe 6e 7.9: field block with ilioinguinal and iliohypogastric blocks (0.5% bupivacaine with 1:200,000 epinephrine), often by the surgeon; a TAP block is discussed for analgesia. M&M 7e ch 46: an ultrasound-guided TAP block (about 30 mL) for lower abdominal wall surgery, supplemented for peritoneal traction, or paravertebral blocks covering T10–L2.",
      sources: [J79, MM46],
      adopted: {
        text: "Ilioinguinal and iliohypogastric blocks, as Jaffe gives, with local infiltration; a TAP block is a reasonable alternative for analgesia.",
        why: "A meta-analysis of six randomized trials (632 patients) found the same opioid use with either block and lower pain 6–8 h after surgery with the ilioinguinal and iliohypogastric blocks.",
        sources: ["jaffe6-7.9", "lit-zhou2019"],
      },
    },
  ],
};

/**
 * M-08c: thyroidectomy, from Jaffe 6e 7.11 with M&M 7e ch 35 (thyroid disease), read 8 Dec 2026.
 */
const J711 = "jaffe6-7.11";
const MM35 = "mm7-ch35";

const thyroidectomy: CaseChecklist = {
  setupId: "setup-thyroidectomy",
  curated: true,
  phases: [
    {
      phase: "Before you go in",
      items: [
        {
          text: "Elective surgery only when euthyroid: normal T3 and T4 and no resting tachycardia.",
          sources: [J711, MM35],
          section: "preop",
          kind: "do",
        },
        {
          text: "Continue antithyroid drugs and β-blockers through the morning of surgery (propylthiouracil and methimazole have short half-lives).",
          sources: [J711, MM35],
          section: "preop",
          kind: "do",
        },
        {
          text: "Hyperthyroid: atrial fibrillation (10–40%), heart failure, weakness and relaxant sensitivity; ECG, echo if indicated, CBC, BMP.",
          sources: [J711],
          section: "preop",
          kind: "do",
        },
        {
          text: "Large goiter: imaging for tracheal compression and mediastinal extension (which may need sternotomy).",
          sources: [J711, MM35],
          section: "preop",
          kind: "do",
        },
        {
          text: "Hypothyroid: no elective surgery if severe; look for low sodium, pericardial effusion and adrenal insufficiency (stress steroids).",
          sources: [MM35, J711],
          section: "preop",
          kind: "do",
        },
        {
          text: "Vitamin D and calcium before surgery reduce symptomatic hypocalcemia.",
          sources: [J711],
          section: "preop",
          kind: "do",
        },
        {
          text: "Midazolam 1–2 mg IV; minimal or no sedation if clinically hypothyroid.",
          sources: [J711, MM35],
          section: "preop",
          kind: "do",
        },
      ],
    },
    {
      phase: "Room and drugs",
      items: [
        {
          text: "One 18 G IV; balanced salt 5–8 mL/kg/h.",
          sources: [J711],
          section: "lines",
          kind: "do",
        },
        {
          text: "Nerve monitoring: EMG tube and video laryngoscope; fiberoptic scope for a compressing goiter.",
          sources: [J711],
          section: "airway",
          kind: "do",
        },
        {
          text: "Poorly controlled hyperthyroidism: thyroid storm drugs and an esmolol infusion at hand.",
          sources: [J711, MM35],
          section: "drugs",
          kind: "do",
        },
      ],
    },
    {
      phase: "Anesthetic",
      items: [
        {
          text: "Large goiter compromising the airway: awake fiberoptic intubation.",
          sources: [J711],
          section: "airway",
          kind: "do",
        },
        {
          text: "Place the EMG tube under video laryngoscopy so both teams confirm the electrodes sit on the cords; short-acting relaxant for intubation only.",
          sources: [J711],
          section: "airway",
          kind: "do",
        },
        {
          text: "Hyperthyroid: deep anesthesia before laryngoscopy and incision; avoid ketamine, ephedrine, pancuronium and meperidine.",
          sources: [J711, MM35],
          section: "airway",
          kind: "do",
        },
        {
          text: "Hypothyroid: very sensitive to anesthetics and relaxants; ketamine or etomidate for induction; think of adrenal insufficiency if hypotension is refractory.",
          sources: [MM35, J711],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Protect the eyes: Graves exophthalmos raises the risk of corneal injury.",
          sources: [MM35],
          section: "room",
          kind: "do",
        },
      ],
    },
    {
      phase: "During the case",
      items: [
        {
          text: "Head of the table up with the neck slightly extended for a dry field; pad pressure points.",
          sources: [J711],
          section: "room",
          kind: "do",
        },
        {
          text: "No further relaxant while the nerve is monitored; otherwise guide it with a nerve stimulator.",
          sources: [J711],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Watch temperature and heart rate in anyone with a history of hyperthyroidism.",
          sources: [MM35],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Thyroid storm can mimic MH (fever, tachycardia, delirium, hypotension) but without rigidity, CK rise or marked acidosis: cool, fluid, β-blocker, then antithyroid drugs and steroids (see differences).",
          sources: [MM35, J711],
          section: "watch",
          kind: "know",
        },
      ],
    },
    {
      phase: "Emergence",
      items: [
        {
          text: "Minimize coughing at emergence; dexamethasone and ondansetron for PONV.",
          sources: [J711],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Check cord movement around extubation if nerve injury is a concern (see differences).",
          sources: [J711, MM35],
          section: "airway",
          kind: "do",
        },
      ],
    },
    {
      phase: "After the case",
      items: [
        {
          text: "Neck hematoma compressing the airway: open the wound and evacuate the clot, then reintubate if still obstructed; be ready to do it yourself if the surgeon is away.",
          sources: [J711, MM35],
          section: "postop",
          kind: "do",
        },
        {
          text: "Hoarseness means one recurrent laryngeal nerve; aphonia and stridor mean both: reintubate and explore.",
          sources: [J711, MM35],
          section: "postop",
          kind: "know",
        },
        {
          text: "Hypocalcemia (3–5%): tingling of fingers and lips, stridor, tetany, seizures; check calcium that night and next morning; calcium gluconate IV.",
          sources: [J711, MM35],
          section: "postop",
          kind: "do",
        },
        {
          text: "Thyroid storm usually starts 6–24 h after surgery but can begin in the operating room.",
          sources: [MM35],
          section: "postop",
          kind: "know",
        },
        {
          text: "Hypothyroid: slow waking from hypothermia and slow drug clearance; multimodal analgesia rather than opioids alone.",
          sources: [MM35, J711],
          section: "postop",
          kind: "do",
        },
        {
          text: "Usually admitted 24 h; a delayed hematoma can appear around 16 h.",
          sources: [J711],
          section: "postop",
          kind: "know",
        },
      ],
    },
  ],
  differences: [
    {
      topic: "Thyroid storm drugs",
      detail:
        "Jaffe 6e 7.11: propylthiouracil 200–250 mg every 4 h, then sodium iodide 1–2.5 g IV at least 1 h later; hydrocortisone 100 mg IV every 8 h; propranolol 0.25–1 mg IV every 5 min or esmolol 50–300 mcg/kg/min. M&M 7e ch 35: esmolol infusion to a heart rate under 100/min; propylthiouracil 250–500 mg every 6 h by mouth or tube, then sodium iodide 1 g IV over 12 h; hydrocortisone 100–200 mg every 8 h.",
      sources: [J711, MM35],
      adopted: {
        text: "Jaffe: propylthiouracil 200–250 mg every 4 h, sodium iodide at least 1 h later, hydrocortisone 100 mg IV every 8 h, propranolol or esmolol.",
        why: "Jaffe's chapter cites the 2016 American Thyroid Association guideline, the current specialty guideline for thyrotoxicosis; both books give iodide only after the synthesis blocker.",
        sources: ["jaffe6-7.11", "lit-ross2016"],
      },
    },
    {
      topic: "Checking the cords",
      detail:
        "Jaffe 6e 7.11: consider checking cord movement before extubation; a spoken “e” shows the cords still move. M&M 7e ch 35: the cords can be seen by laryngoscopy just after a deep extubation, but this is rarely necessary.",
      sources: [J711, MM35],
      adopted: {
        text: "Routine laryngoscopy at extubation is rarely needed, as M&M gives; listen to the voice after extubation and have the cords examined if it has changed.",
        why: "The 2013 AAO-HNS voice guideline asks for a vocal fold examination when the voice changes after thyroid surgery, and before surgery for impaired voice, invasive cancer or prior neck surgery, not routinely.",
        sources: ["mm7-ch35", "lit-chandrasekhar2013"],
      },
    },
  ],
};

/**
 * M-08c: knee arthroscopy and knee ligament (ACL) reconstruction, from Jaffe 6e 10.5 with Barash 9e ch 51 (anesthesia
 * for orthopedic surgery: knee positioning, Table 51-4 blocks, ambulatory knee surgery, ACL, tourniquets), read 9 Dec
 * 2026.
 */
const B51 = "barash9-ch51";

const kneeArthroscopy: CaseChecklist = {
  setupId: "setup-knee-arthroscopy",
  curated: true,
  phases: [
    {
      phase: "Before you go in",
      items: [
        {
          text: "Mostly healthy outpatients with sports injuries; older patients with osteoarthritis need a workup tailored to their comorbidity.",
          sources: [J105],
          section: "preop",
          kind: "know",
        },
        {
          text: "Rheumatoid arthritis: check the airway (cervical instability, cricoarytenoid narrowing, TMJ) before choosing GA.",
          sources: [J105],
          section: "preop",
          kind: "do",
        },
        {
          text: "Plan for home from PACU: a short-acting anesthetic, PONV prophylaxis and oral analgesics to take home.",
          sources: [J105, B51],
          section: "preop",
          kind: "do",
        },
        {
          text: "Premedication: acetaminophen 1 g and celecoxib 200 mg; aprepitant 40 mg with a history of severe PONV.",
          sources: [J105],
          section: "preop",
          kind: "do",
        },
      ],
    },
    {
      phase: "Room and drugs",
      items: [
        {
          text: "Cefazolin 2 g IV (vancomycin or clindamycin if truly penicillin-allergic).",
          sources: [J105],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Thigh holder with the foot of the table dropped so the knee hangs flexed; tourniquet if the surgeon uses one.",
          sources: [J105],
          section: "room",
          kind: "do",
        },
        {
          text: "Ondansetron 4 mg and dexamethasone 4 mg IV.",
          sources: [J105],
          section: "drugs",
          kind: "do",
        },
      ],
    },
    {
      phase: "Anesthetic",
      items: [
        {
          text: "GA or neuraxial: neuraxial gives less PONV and earlier readiness for discharge, but waiting for the block to wear off may not suit fast turnover.",
          sources: [J105, B51],
          section: "blocks",
          kind: "know",
        },
        {
          text: "Outpatient spinal: a short-acting drug such as chloroprocaine; lidocaine causes transient neurologic symptoms and bupivacaine may outlast the case (see differences).",
          sources: [B51],
          section: "blocks",
          kind: "do",
        },
        {
          text: "GA: standard induction with a normal airway, then standard maintenance.",
          sources: [J105],
          section: "airway",
          kind: "do",
        },
      ],
    },
    {
      phase: "During the case",
      items: [
        {
          text: "Tourniquet about 100 mm Hg above systolic, at most 2 h; tourniquet pain grows with time and eases with opioid, hypnotic or deflation.",
          sources: [J105, B51],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Tourniquet deflation: transient acidosis, a rise in CO₂ and a fall in BP; take extra care with significant comorbidity.",
          sources: [B51],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Copious irrigation at the end; the surgeon injects local anesthetic into the joint.",
          sources: [J105],
          section: "conduct",
          kind: "know",
        },
      ],
    },
    {
      phase: "After the case",
      items: [
        {
          text: "Home from PACU with moderate pain: acetaminophen 1 g every 6 h and celecoxib 200 mg daily, with oxycodone for breakthrough.",
          sources: [J105],
          section: "postop",
          kind: "do",
        },
        {
          text: "Hemarthrosis in 5–20%; thrombophlebitis under 2%; infection 0.1%.",
          sources: [J105],
          section: "postop",
          kind: "know",
        },
        {
          text: "Before discharge, check for foot drop (peroneal nerve palsy) and a weak, pale, swollen limb after the tourniquet.",
          sources: [J105],
          section: "postop",
          kind: "do",
        },
        {
          text: "After a spinal, discharge once motor block has resolved and the patient can walk unassisted.",
          sources: [B51, "lit-wesselink2022"],
          section: "postop",
          kind: "do",
        },
      ],
    },
  ],
  differences: [
    {
      topic: "Spinal drug for an outpatient knee",
      detail:
        "Jaffe 6e 10.5 gives one knee plan for all knee cases: spinal 0.75% bupivacaine 12.5–15 mg (with morphine). Barash 9e ch 51, for ambulatory knee surgery: a short-to-intermediate drug; 2% chloroprocaine causes little transient neurologic symptoms, mepivacaine 1.5% is now acceptable, lidocaine is rarely used, and bupivacaine may last too long for discharge.",
      sources: [J105, B51],
      adopted: {
        text: "For outpatient arthroscopy, a short-acting spinal such as chloroprocaine 1%, about 28–40 mg (Barash); keep Jaffe's bupivacaine dose for knee replacement.",
        why: "In an RCT of 50 outpatients, a 40 mg chloroprocaine spinal reached discharge criteria sooner than TIVA (117 vs 142 min); a dose-finding trial put the ED90 for cases up to 45 min at about 28 mg.",
        sources: [B51, "lit-gebhardt2018", "lit-wesselink2022"],
      },
    },
  ],
};

const aclReconstruction: CaseChecklist = {
  setupId: "setup-acl-reconstruction",
  curated: true,
  phases: [
    {
      phase: "Before you go in",
      items: [
        {
          text: "Usually young, healthy patients with sports injuries; about 2 h under tourniquet; home or one night.",
          sources: [J105],
          section: "preop",
          kind: "know",
        },
        {
          text: "Ask the graft source: patellar tendon and hamstring autografts cause more pain than allograft.",
          sources: [B51],
          section: "preop",
          kind: "do",
        },
        {
          text: "Premedication: acetaminophen 1 g and celecoxib 200 mg; aprepitant 40 mg with a history of severe PONV.",
          sources: [J105],
          section: "preop",
          kind: "do",
        },
      ],
    },
    {
      phase: "Room and drugs",
      items: [
        {
          text: "Cefazolin 2 g IV (vancomycin or clindamycin if truly penicillin-allergic).",
          sources: [J105],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Tourniquet and ultrasound for the block in the room.",
          sources: [J105],
          section: "room",
          kind: "do",
        },
        {
          text: "Ondansetron 4 mg and dexamethasone 4 mg IV.",
          sources: [J105],
          section: "drugs",
          kind: "do",
        },
      ],
    },
    {
      phase: "Anesthetic",
      items: [
        {
          text: "GA or spinal for the surgery; a nerve block alone is not enough.",
          sources: [J105, B51],
          section: "blocks",
          kind: "know",
        },
        {
          text: "Adductor canal block for analgesia: pain relief like a femoral block with better quadriceps strength (see differences).",
          sources: [B51, "lit-smith2020"],
          section: "blocks",
          kind: "do",
        },
        {
          text: "IPACK added to the adductor canal block may help posterior knee pain; trials in ACL surgery are still few.",
          sources: [B51],
          section: "blocks",
          kind: "do",
        },
        {
          text: "Outpatient spinal: a short-acting drug such as chloroprocaine; bupivacaine may delay discharge.",
          sources: [B51],
          section: "blocks",
          kind: "do",
        },
      ],
    },
    {
      phase: "During the case",
      items: [
        {
          text: "Tourniquet about 100 mm Hg above systolic, at most 2 h.",
          sources: [J105, B51],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Tourniquet deflation: transient acidosis, a rise in CO₂ and a fall in BP; take extra care with significant comorbidity.",
          sources: [B51],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Blood loss about 100 mL; the splint or cast goes on while the patient is anesthetized.",
          sources: [J105],
          section: "conduct",
          kind: "know",
        },
      ],
    },
    {
      phase: "After the case",
      items: [
        {
          text: "Pain score up to 7: acetaminophen 1 g every 6 h, celecoxib 200 mg daily and oxycodone as needed.",
          sources: [J105],
          section: "postop",
          kind: "do",
        },
        {
          text: "Quadriceps weakness is common after ACL surgery from the injury itself; a femoral block can hide it, so note strength before discharge.",
          sources: [B51],
          section: "postop",
          kind: "do",
        },
        {
          text: "Check for foot drop (peroneal nerve palsy) and a weak, pale, swollen limb after the tourniquet.",
          sources: [J105],
          section: "postop",
          kind: "do",
        },
        {
          text: "Thrombophlebitis under 5%; infection under 1%.",
          sources: [J105],
          section: "postop",
          kind: "know",
        },
      ],
    },
  ],
  differences: [
    {
      topic: "Femoral or adductor canal block",
      detail:
        "Jaffe 6e 10.5 names an adductor canal or femoral block (femoral plus sciatic beats femoral alone for 36 h in its knee plan). Barash 9e ch 51 prefers the adductor canal block: a femoral block is no better than multimodal analgesia, may prolong discharge and clouds the quadriceps weakness that follows ACL surgery.",
      sources: [J105, B51],
      adopted: {
        text: "Adductor canal block (Barash), with the surgeon's local infiltration as a reasonable alternative; keep the femoral block for rescue.",
        why: "Five level I RCTs (442 patients) found similar analgesic needs and better quadriceps function at 24–48 h with the adductor canal; eight RCTs found infiltration matched nerve blocks for pain and opioid use.",
        sources: [B51, "lit-smith2020", "lit-fernandez2025"],
      },
    },
  ],
};

/**
 * M-08c: adult EGD and colonoscopy, from Barash 9e ch 32 (office-based: endoscopy, OSA, discharge) and ch 33 (NORA
 * standards, gastroenterology) with M&M 7e ch 44 (NORA closed claims, sedation by non-anesthesia providers); no Jaffe
 * section covers it. ERCP, from Jaffe 6e 13.1 with Barash 9e ch 33. Read 9 Dec 2026.
 */
const J131 = "jaffe6-13.1";
const M44 = "mm7-ch44";
const B32 = "barash9-ch32";
const B33 = "barash9-ch33";

const giEndoscopy: CaseChecklist = {
  setupId: "setup-gi-endoscopy",
  curated: true,
  phases: [
    {
      phase: "Before you go in",
      items: [
        {
          text: "Patients range from healthy screening patients to inpatients with cholangitis, sepsis, bleeding or obstruction; look for reflux, liver disease, coagulopathy and ascites.",
          sources: [M44, B33],
          section: "preop",
          kind: "do",
        },
        {
          text: "An anesthesia team for ASA III–IV, complex procedures or a past poor response to sedation (see differences).",
          sources: [B33],
          section: "preop",
          kind: "do",
        },
        {
          text: "OSA: plan for aspiration risk (PPI, antacid or H2 blocker if indicated), dose by ideal body weight and bring the patient's CPAP.",
          sources: [B32],
          section: "preop",
          kind: "do",
        },
        {
          text: "Agree with the endoscopist on sedation or GA, and on whether the patient must swallow on request.",
          sources: [B32, B33],
          section: "preop",
          kind: "do",
        },
      ],
    },
    {
      phase: "Room and drugs",
      items: [
        {
          text: "Operating-room standards: piped oxygen with a full backup E-cylinder, reliable suction, a self-inflating bag delivering at least 90% oxygen, and a checked machine.",
          sources: [B33, M44],
          section: "room",
          kind: "do",
        },
        {
          text: "Capnography for every depth from moderate sedation to GA: it gives early warning of respiratory depression.",
          sources: [B33],
          section: "lines",
          kind: "do",
        },
        {
          text: "Difficult airway kit, resuscitation drugs, defibrillator and reversal agents (naloxone, flumazenil) at hand; trained help and a reliable way to call for it.",
          sources: [B32, B33],
          section: "room",
          kind: "do",
        },
      ],
    },
    {
      phase: "Anesthetic",
      items: [
        {
          text: "EGD: small doses of propofol with or without midazolam keep the patient able to swallow when asked.",
          sources: [B32],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Bite block for the teeth and the scope; topical benzocaine blunts the gag reflex but may raise aspiration risk.",
          sources: [B33],
          section: "airway",
          kind: "do",
        },
        {
          text: "Benzocaine spray can cause methemoglobinemia, rare but dangerous if missed: use the smallest effective dose and think of it with unexplained cyanosis or desaturation.",
          sources: [B33, "lit-bheemreddy2006"],
          section: "watch",
          kind: "know",
        },
        {
          text: "GA for upper endoscopy: a tracheal tube is the gold standard; an LMA is an alternative.",
          sources: [B33],
          section: "airway",
          kind: "do",
        },
        {
          text: "Colonoscopy: an opioid with midazolam improves tolerance without more respiratory events; remifentanil with propofol allowed discharge readiness within about 15 min.",
          sources: [B32],
          section: "drugs",
          kind: "know",
        },
      ],
    },
    {
      phase: "During the case",
      items: [
        {
          text: "Sedation can slip from moderate to deep or GA; whoever gives it must be able to rescue the airway. Oversedation is the most common closed-claims event.",
          sources: [B33, M44],
          section: "conduct",
          kind: "know",
        },
        {
          text: "Prone or semiprone with the head turned: the airway is hard to reach; protect the eyes, lips and teeth and avoid extreme neck rotation.",
          sources: [B33],
          section: "room",
          kind: "do",
        },
        {
          text: "Colonoscopy can cause arrhythmias, bradycardia, hypotension or hypertension; glucagon or hyoscyamine to slow the bowel can cause sinus tachycardia.",
          sources: [B32, B33],
          section: "watch",
          kind: "know",
        },
      ],
    },
    {
      phase: "After the case",
      items: [
        {
          text: "A member of the anesthesia team takes the patient to recovery and gives a full verbal report; the recovery area meets PACU standards.",
          sources: [B33],
          section: "postop",
          kind: "do",
        },
        {
          text: "OSA: head up and on the patient's own CPAP; the ASA advises at least 3 h of observation after ambulatory surgery, longer after a respiratory event in recovery.",
          sources: [B32],
          section: "postop",
          kind: "do",
        },
      ],
    },
  ],
  differences: [
    {
      topic: "Who gives propofol for endoscopy",
      detail:
        "Barash 9e ch 32: propofol is for an anesthesiologist, per the package insert and the ASA statement on safe use. Barash 9e ch 33: gastroenterologists advocate non-anesthesiologist propofol, but agree that ASA III–IV patients, complex procedures and past poor responses need an anesthesiologist. M&M 7e ch 44: non-anesthesia providers sedate about 40% of US procedures; anesthesiologists write the policies and must be able to rescue.",
      sources: [B32, B33, M44],
      adopted: {
        text: "Barash ch 33: anesthesia care for ASA III–IV, complex procedures or a past poor response; endoscopist-directed propofol for ASA I–II only under a local policy with rescue skills.",
        why: "A meta-analysis (5 studies, mostly ASA I–II) found no more airway interventions or hypotension with endoscopist propofol but more bradycardia and recall; a 2025 Cochrane review found similar completion and satisfaction.",
        sources: [B33, "lit-daza2018", "lit-johnson2025"],
      },
    },
  ],
};

const ercp: CaseChecklist = {
  setupId: "setup-ercp",
  curated: true,
  phases: [
    {
      phase: "Before you go in",
      items: [
        {
          text: "Usually frail, with little reserve, and obstructed bile or pancreatic ducts: jaundice, liver dysfunction (coagulopathy, confusion), ascites or pleural effusions.",
          sources: [J131],
          section: "preop",
          kind: "know",
        },
        {
          text: "Some come with cholangitis and sepsis, bleeding varices and hypovolemia, or a stricture after liver transplant.",
          sources: [B33],
          section: "preop",
          kind: "know",
        },
        {
          text: "Acute pancreatitis: fluid deficits can be severe, so resuscitate first. Treat glucose over 180 mg/dL before the procedure.",
          sources: [J131],
          section: "preop",
          kind: "do",
        },
        {
          text: "Premedication: midazolam 1–2 mg IV if anxious; sodium citrate 30 mL for aspiration risk (avoid metoclopramide); avoid morphine.",
          sources: [J131],
          section: "preop",
          kind: "do",
        },
        {
          text: "Antibiotics when drainage may be incomplete or cholangitis is present, not for valve disease alone (see differences).",
          sources: [J131, B33, "lit-wilson2007"],
          section: "drugs",
          kind: "do",
        },
      ],
    },
    {
      phase: "Room and drugs",
      items: [
        {
          text: "Out-of-OR standards: piped oxygen and a full E-cylinder, suction, a self-inflating bag, standard monitors with capnography, and an emergency cart with defibrillator.",
          sources: [J131, B33],
          section: "room",
          kind: "do",
        },
        {
          text: "18 G IV; balanced salt 3–5 mL/kg/h; glucose checks if glucagon is given; mouth guard; lead protection.",
          sources: [J131],
          section: "lines",
          kind: "do",
        },
        {
          text: "Glucagon (Jaffe: 0.25–2 mg IV) or hyoscyamine slows the duodenum; expect sinus tachycardia, nausea or hypotension; no glucagon with pheochromocytoma or insulinoma.",
          sources: [J131, B33],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Sphincter of Oddi manometry: avoid drugs that change sphincter pressure (atropine, glycopyrrolate, glucagon, opioids).",
          sources: [B33],
          section: "drugs",
          kind: "do",
        },
      ],
    },
    {
      phase: "Anesthetic",
      items: [
        {
          text: "Propofol deep sedation with topical oropharyngeal anesthesia for many; a tube for complex cases, aspiration risk, poor cooperation or high sedation risk (see differences).",
          sources: [J131, "lit-smith2019"],
          section: "drugs",
          kind: "do",
        },
        {
          text: "GA: rapid sequence with gastroparesis or a distended abdomen, otherwise standard induction; etomidate 0.1–0.3 mg/kg if unstable.",
          sources: [J131],
          section: "airway",
          kind: "do",
        },
      ],
    },
    {
      phase: "During the case",
      items: [
        {
          text: "Left lateral, rotating to prone: pad pressure points, protect the eyes and keep the airway reachable.",
          sources: [J131],
          section: "room",
          kind: "do",
        },
        {
          text: "Scope movement can push the tube into a mainstem bronchus or pull it out: tape well and recheck.",
          sources: [J131],
          section: "airway",
          kind: "do",
        },
        {
          text: "ECG changes in about 25% of patients over 65; hypotension is common. An immobile patient helps the endoscopist.",
          sources: [J131],
          section: "conduct",
          kind: "know",
        },
        {
          text: "Fluoroscopy: distance is the best protection; wear lead.",
          sources: [J131],
          section: "room",
          kind: "do",
        },
      ],
    },
    {
      phase: "Emergence",
      items: [
        {
          text: "Before extubation, the endoscopist decompresses the stomach and duodenum.",
          sources: [J131],
          section: "airway",
          kind: "do",
        },
      ],
    },
    {
      phase: "After the case",
      items: [
        {
          text: "Usually PACU and home; oral analgesics, no morphine (it raises sphincter of Oddi tone).",
          sources: [J131],
          section: "postop",
          kind: "do",
        },
        {
          text: "Complications 5–10% (Barash: mortality 0.1–1%); watch for pancreatitis, the most common, plus hypoxemia, bleeding and perforation.",
          sources: [J131, B33],
          section: "postop",
          kind: "do",
        },
      ],
    },
  ],
  differences: [
    {
      topic: "Antibiotics before ERCP",
      detail:
        "Jaffe 6e 13.1: ciprofloxacin 500 mg PO 30–60 min before is common. Barash 9e ch 33: transient bacteremia occurs, and prophylaxis is recommended for patients with cardiac valve abnormalities.",
      sources: [J131, B33],
      adopted: {
        text: "Jaffe's ciprofloxacin, given selectively: when the obstruction may not be fully drained or cholangitis is present; not routinely, and not for valve disease alone.",
        why: "The AHA advises against antibiotics solely to prevent endocarditis for GI procedures. For elective ERCP, prophylaxis cut bacteremia but not cholangitis, sepsis or death (10 RCTs, 1757 patients); Cochrane found no benefit once drainage succeeded.",
        sources: [J131, "lit-wilson2007", "lit-merchan2022", "lit-brand2010"],
      },
    },
    {
      topic: "Deep sedation or a tube",
      detail:
        "Jaffe 6e 13.1: propofol deep sedation with topical oropharyngeal anesthesia is enough for many; a tube (higher success rate) for complex cases, high aspiration risk or poor cooperation. Barash 9e ch 33: GA or deep sedation is recommended, without criteria.",
      sources: [J131, B33],
      adopted: {
        text: "Jaffe's selective approach, adding a tube for high sedation risk: STOP-BANG 3 or more, BMI 35 or more, ascites, chronic lung disease, ASA over 3, Mallampati 4 or heavy alcohol use.",
        why: "In an RCT of 200 such patients, sedation-related events occurred in 51.5% under propofol MAC vs 9.9% with a tube, and 10% of MAC cases converted; cannulation and procedure times did not differ.",
        sources: [J131, "lit-smith2019"],
      },
    },
  ],
};

/**
 * M-08c: mastectomy (with sentinel node mapping), from Jaffe 6e 7.10 with M&M 7e ch 46 (paravertebral, erector
 * spinae, Pecs I/II and serratus plane blocks), read 9 Dec 2026.
 */
const J710 = "jaffe6-7.10";

const mastectomy: CaseChecklist = {
  setupId: "setup-mastectomy",
  curated: true,
  phases: [
    {
      phase: "Before you go in",
      items: [
        {
          text: "Review neoadjuvant treatment: anthracycline cardiomyopathy (doxorubicin above 550 mg/m², often irreversible), trastuzumab LV dysfunction (usually reversible; echo if at risk or symptomatic), chest radiation.",
          sources: [J710],
          section: "preop",
          kind: "do",
        },
        {
          text: "CBC for anemia and low platelets after chemotherapy; metastases to lung, brain, liver or bone in under 5%; ECG if over 65 or with heart disease.",
          sources: [J710],
          section: "preop",
          kind: "do",
        },
        {
          text: "Premedication: midazolam 1–2 mg IV; consider acetaminophen 1000 mg, gabapentin 300–600 mg and celecoxib 400 mg PO; aprepitant 40–80 mg with a history of severe PONV.",
          sources: [J710, "lit-jacobs2020"],
          section: "preop",
          kind: "do",
        },
        {
          text: "Flap reconstruction: agree TAP or thoracic epidural analgesia for the donor site with the surgeon.",
          sources: [J710],
          section: "blocks",
          kind: "do",
        },
      ],
    },
    {
      phase: "Room and drugs",
      items: [
        {
          text: "One or two 18 G IVs and the BP cuff on the opposite arm or a leg; balanced salt 3–5 mL/kg/h.",
          sources: [J710],
          section: "lines",
          kind: "do",
        },
        {
          text: "Block supplies and ultrasound: bupivacaine or ropivacaine 0.5% with epinephrine 1:400,000.",
          sources: [J710, MM46],
          section: "blocks",
          kind: "do",
        },
        {
          text: "If blue dye is injected for sentinel nodes: diphenhydramine and epinephrine at hand, and expect SpO₂ to read falsely low for a while.",
          sources: [J710],
          section: "drugs",
          kind: "do",
        },
      ],
    },
    {
      phase: "Anesthetic",
      items: [
        {
          text: "GA with a tube or supraglottic airway and standard induction.",
          sources: [J710],
          section: "airway",
          kind: "do",
        },
        {
          text: "Add a paravertebral or Pecs II block (see differences); paravertebral cuts pain, PONV and chronic incisional pain.",
          sources: [J710, MM46, "lit-jacobs2020"],
          section: "blocks",
          kind: "do",
        },
        {
          text: "Paravertebral T1–T6 at 4–5 mL per level can be the anesthetic for a modified radical mastectomy, with sedation.",
          sources: [J710],
          section: "blocks",
          kind: "know",
        },
        {
          text: "Paravertebral risks: failure about 10%, pleural puncture, pneumothorax, Horner syndrome, epidural spread.",
          sources: [J710],
          section: "blocks",
          kind: "know",
        },
        {
          text: "Pecs II: 10–15 mL between pectoralis major and minor, then 10–15 mL between pectoralis minor and serratus anterior over the third and fourth ribs.",
          sources: [MM46],
          section: "blocks",
          kind: "do",
        },
        {
          text: "Serratus plane (20–30 mL) and erector spinae (30–50 mL) are alternatives; erector spinae gave less analgesia than paravertebral in trials.",
          sources: [MM46],
          section: "blocks",
          kind: "do",
        },
      ],
    },
    {
      phase: "During the case",
      items: [
        {
          text: "No relaxant during the axillary dissection: the surgeon stimulates nerves to find them.",
          sources: [J710],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Arm on the operative side abducted without stretching the brachial plexus; pad pressure points and check the eyes.",
          sources: [J710],
          section: "room",
          kind: "do",
        },
        {
          text: "Pneumothorax from deep dissection: rising airway pressure, hypoxemia, asymmetric breath sounds, instability; chest radiograph, chest tube, high FiO₂.",
          sources: [J710],
          section: "watch",
          kind: "know",
        },
        {
          text: "PONV prophylaxis by risk: ondansetron 4–8 mg, dexamethasone 4–8 mg, propofol infusion, scopolamine patch.",
          sources: [J710],
          section: "drugs",
          kind: "do",
        },
      ],
    },
    {
      phase: "Emergence",
      items: [
        {
          text: "A pressure dressing may go on with the patient anesthetized and sitting up: agree the timing of emergence with the surgeon.",
          sources: [J710],
          section: "conduct",
          kind: "do",
        },
      ],
    },
    {
      phase: "After the case",
      items: [
        {
          text: "Acetaminophen 1000 mg every 6 h, an NSAID, gabapentin, and the block or PCA; opioids for breakthrough only.",
          sources: [J710, "lit-jacobs2020"],
          section: "postop",
          kind: "do",
        },
        {
          text: "Lymphedema 5–30% depending on axillary surgery; seroma 25%; infection 2–10%; flap necrosis and hematoma each under 5%.",
          sources: [J710],
          section: "postop",
          kind: "know",
        },
      ],
    },
  ],
  differences: [
    {
      topic: "Paravertebral or Pecs block",
      detail:
        "Jaffe 6e 7.10 uses the paravertebral block (T1–T6, 4–5 mL per level): less PONV, pain and chronic pain, and it can be the anesthetic. M&M 7e ch 46 offers Pecs I/II as a less invasive alternative, plus serratus plane and erector spinae blocks; erector spinae gave less analgesia than paravertebral, and the newer blocks still need head-to-head trials.",
      sources: [J710, MM46],
      adopted: {
        text: "Either Pecs II or paravertebral, by the operator's skill (M&M); paravertebral when the block is to be the anesthetic (Jaffe).",
        why: "A meta-analysis of 10 RCTs (502 patients) found equal 24 h opioid use and time to rescue; PROSPECT 2020 recommends either for major breast surgery, with paracetamol, an NSAID, gabapentin and dexamethasone.",
        sources: [J710, MM46, "lit-jin2020", "lit-jacobs2020"],
      },
    },
  ],
};

/**
 * M-08c: tracheostomy, from Jaffe 6e 3.0 with M&M 7e ch 37 (airway fire, readiness for an emergency surgical airway)
 * and ch 44 (bedside tracheostomy: keep the oral tube until CO₂ returns from the new tube), read 9 Dec 2026.
 */
const MM37 = "mm7-ch37";

const tracheostomy: CaseChecklist = {
  setupId: "setup-tracheostomy",
  curated: true,
  phases: [
    {
      phase: "Before you go in",
      items: [
        {
          text: "Three groups: intubated ICU patients (keep PEEP going during transport), tracheostomy within larger head and neck surgery, and impending or complete upper airway obstruction.",
          sources: [J30],
          section: "preop",
          kind: "know",
        },
        {
          text: "Most are debilitated with heart, lung, neurologic and metabolic disease: look for recurrent aspiration, document neurologic deficits, check CBC and coagulation.",
          sources: [J30],
          section: "preop",
          kind: "do",
        },
        {
          text: "No premedication when critically ill or obstructed; discuss superficial cervical plexus blocks with the surgeon.",
          sources: [J30],
          section: "preop",
          kind: "do",
        },
        {
          text: "Threatened airway: awake fiberoptic intubation or tracheostomy under local, with the surgeon scrubbed and emergency surgical airway equipment and people ready.",
          sources: [J30, MM37],
          section: "airway",
          kind: "do",
        },
      ],
    },
    {
      phase: "Room and drugs",
      items: [
        {
          text: "One 18 G IV; balanced salt 2–3 mL/kg/h; no ECG pads in the prepped neck.",
          sources: [J30],
          section: "lines",
          kind: "do",
        },
        {
          text: "Spare tubes, a sterile circuit and gas-sampling line for the stoma, a rigid bronchoscope, an airway exchange catheter and high-flow nasal oxygen.",
          sources: [J30],
          section: "airway",
          kind: "do",
        },
      ],
    },
    {
      phase: "Anesthetic",
      items: [
        {
          text: "Already intubated: turn ICU sedation into anesthesia with a titrated volatile. Not intubated with a normal airway: standard IV induction. Full relaxation.",
          sources: [J30],
          section: "airway",
          kind: "do",
        },
        {
          text: "High-flow nasal oxygen during intubation attempts, and even during conversion to a surgical airway, prolongs the safe apnea time.",
          sources: [J30],
          section: "airway",
          kind: "know",
        },
      ],
    },
    {
      phase: "During the case",
      items: [
        {
          text: "The shoulder roll and neck extension can pull the cuff toward the incision: check depth and tape firmly.",
          sources: [J30],
          section: "airway",
          kind: "do",
        },
        {
          text: "Fire: before the trachea is opened, the lowest FiO₂ the patient tolerates, cuff up, and no cautery into the trachea (see differences).",
          sources: [J30, MM37, "lit-gorphe2014"],
          section: "airway",
          kind: "do",
        },
        {
          text: "Advance the tube toward the carina before the trachea is opened, so the cuff is out of the surgeon's way.",
          sources: [J30],
          section: "airway",
          kind: "do",
        },
        {
          text: "Once the trachea is open above the cuff, pull the tube back slowly under the surgeon's view; never take it out.",
          sources: [J30],
          section: "airway",
          kind: "do",
        },
        {
          text: "Tracheostomy tube in: suction, connect, confirm the ETCO₂ trace and inflation pressures; only then remove the oral tube.",
          sources: [J30, M44],
          section: "airway",
          kind: "do",
        },
        {
          text: "False passage (no CO₂, high airway pressure, no breath sounds): reinsert the oral tube from above; rigid bronchoscope or jet ventilation through the trachea below the stoma if that fails.",
          sources: [J30],
          section: "watch",
          kind: "know",
        },
        {
          text: "Airway fire: disconnect, pour saline, ventilate with room air by self-inflating bag; the tube usually stays.",
          sources: [J30],
          section: "watch",
          kind: "know",
        },
      ],
    },
    {
      phase: "After the case",
      items: [
        {
          text: "ICU patients stay ventilated; suction and humidify; opioid sedation blunts the reaction to suctioning.",
          sources: [J30],
          section: "postop",
          kind: "do",
        },
        {
          text: "The tube stays 5–7 days until a tract forms; if it blocks or comes out before then, reintubate orally or through the stoma.",
          sources: [J30],
          section: "postop",
          kind: "do",
        },
        {
          text: "CXR for tube position, pneumothorax and air leak. Infiltration or cervical plexus block, acetaminophen, opioid PCA, dexamethasone and ondansetron.",
          sources: [J30],
          section: "postop",
          kind: "do",
        },
      ],
    },
  ],
  differences: [
    {
      topic: "Oxygen when the trachea is opened",
      detail:
        "Jaffe 6e 3.0: FiO₂ 1.0 is usually needed before the tracheostomy tube goes in, which with cautery can start a fire; keep the cuff up. M&M 7e ch 37: the greatest concern in airway surgery near an ignition source is fire, so keep FiO₂ under 30% if the patient tolerates it and remove combustible material from the airway.",
      sources: [J30, MM37],
      adopted: {
        text: "M&M: the lowest FiO₂ that keeps saturation safe (under 30% if tolerated) before the trachea is opened, cuff up, and a cold knife or scissors into the trachea; FiO₂ 1.0 only if the patient cannot manage with less.",
        why: "About 25 airway fires during tracheostomy were reported by 2014, typically 100% oxygen ignited by diathermy opening the trachea; in pigs ventilated with pure oxygen, diathermy through the trachea started a fire every time (5 of 5).",
        sources: [MM37, "lit-gorphe2014", "lit-ho2007"],
      },
    },
  ],
};

/**
 * M-08c: laparoscopic inguinal hernia (TEP, TAPP), from Jaffe 6e 7.7 with Barash 9e ch 44 (laparoscopy:
 * extraperitoneal CO₂, subcutaneous emphysema, technique), read 9 Dec 2026.
 */
const lapInguinalHernia: CaseChecklist = {
  setupId: "setup-lap-inguinal-hernia",
  curated: true,
  phases: [
    {
      phase: "Before you go in",
      items: [
        {
          text: "Usually healthy adults, more often men; look for what raised abdominal pressure (chronic cough, obesity).",
          sources: [J77],
          section: "preop",
          kind: "do",
        },
        {
          text: "Laparoscopy is preferred for recurrent or bilateral hernias; an incarcerated or strangulated hernia usually goes to an emergency open repair.",
          sources: [J77],
          section: "preop",
          kind: "know",
        },
        {
          text: "Hemoglobin or hematocrit, other tests as the history indicates; consider acetaminophen 1000 mg PO, and aprepitant 40 mg with a history of severe PONV.",
          sources: [J77],
          section: "preop",
          kind: "do",
        },
      ],
    },
    {
      phase: "Room and drugs",
      items: [
        {
          text: "Standard monitors with capnography; one 18 G IV; balanced salt 3–5 mL/kg/h; active warming.",
          sources: [J77, B44],
          section: "lines",
          kind: "do",
        },
        {
          text: "Both arms tucked: secure IV access and monitoring lines before tucking, with extra access if needed.",
          sources: [J77],
          section: "lines",
          kind: "do",
        },
        {
          text: "Antibiotic only if the surgeon or local protocol asks, or infection risk is high (see differences).",
          sources: [J77, "lit-herniasurge2018"],
          section: "drugs",
          kind: "do",
        },
      ],
    },
    {
      phase: "Anesthetic",
      items: [
        {
          text: "GA with a tube and standard induction; orogastric tube before incision to decompress the stomach.",
          sources: [J77, B44],
          section: "airway",
          kind: "do",
        },
        {
          text: "Spinal or combined spinal-epidural is possible for TEP in selected patients (see differences).",
          sources: [B44, "lit-donmez2024"],
          section: "blocks",
          kind: "know",
        },
        {
          text: "Desflurane, sevoflurane or propofol TIVA (helpful with a PONV history); relaxation may help closure.",
          sources: [B44, J77],
          section: "drugs",
          kind: "do",
        },
      ],
    },
    {
      phase: "During the case",
      items: [
        {
          text: "Pneumoperitoneum lowers venous return and cardiac output and raises SVR; high pressure can reduce splanchnic and renal flow.",
          sources: [J77],
          section: "conduct",
          kind: "know",
        },
        {
          text: "TEP puts CO₂ outside the peritoneum: absorption is less predictable and can be larger, with a steady state in about 30 min.",
          sources: [B44],
          section: "conduct",
          kind: "know",
        },
        {
          text: "Subcutaneous emphysema can spread to the neck, face, chest and mediastinum; risk rises with pressure over 15 mm Hg, ETCO₂ over 50 and long cases.",
          sources: [B44, J77],
          section: "watch",
          kind: "know",
        },
        {
          text: "Laparoscopy complications: hypercarbia, hypoxemia, pneumothorax, endobronchial intubation, hypotension, CO₂ embolism; bleeding from trocars, rarely bladder injury.",
          sources: [J77, B44],
          section: "watch",
          kind: "know",
        },
      ],
    },
    {
      phase: "Emergence",
      items: [
        {
          text: "Avoid coughing at emergence (consider lidocaine 1 mg/kg IV); dexamethasone and ondansetron; local wound infiltration.",
          sources: [J77],
          section: "drugs",
          kind: "do",
        },
      ],
    },
    {
      phase: "After the case",
      items: [
        {
          text: "1–2 h in PACU, then home. PONV and urinary retention (straight catheter) are the main early problems.",
          sources: [J77],
          section: "postop",
          kind: "know",
        },
        {
          text: "Acetaminophen and NSAIDs first; gabapentin, IV ketamine or IV lidocaine to consider; opioids as needed; early walking.",
          sources: [J77],
          section: "postop",
          kind: "do",
        },
        {
          text: "Morbidity about 2% (groin or testicular pain, recurrence, bowel obstruction); mortality under 0.1%.",
          sources: [J77],
          section: "postop",
          kind: "know",
        },
      ],
    },
  ],
  differences: [
    {
      topic: "General or regional anesthesia",
      detail:
        "Jaffe 6e 7.7 uses GA with a tube. Barash 9e ch 44: GA with a tube, relaxation and controlled ventilation remains the preferred technique for laparoscopy, but regional anesthesia might suit brief procedures with little change of position.",
      sources: [J77, B44],
      adopted: {
        text: "GA with a tube (Jaffe, Barash); spinal or combined spinal-epidural for TEP only in selected patients with a team used to it.",
        why: "A 2024 series of 81 TEP repairs found less pain with combined spinal-epidural but longer anesthesia time (80 vs 60 min) and headache in 15%; the hernia guideline suggests GA over regional at 65 or older.",
        sources: [J77, B44, "lit-donmez2024", "lit-herniasurge2018"],
      },
    },
    {
      topic: "Antibiotic for laparoscopic repair",
      detail:
        "Jaffe 6e 7.7 gives cefazolin 2 g IV before incision. The international groin hernia guideline (HerniaSurge 2018) does not recommend prophylaxis for average-risk open repair and never for laparo-endoscopic repair.",
      sources: [J77, "lit-herniasurge2018"],
      adopted: {
        text: "No routine prophylaxis for laparoscopic repair in an average-risk patient (HerniaSurge); Jaffe's cefazolin 2 g IV when the surgeon or local protocol asks or infection risk is high.",
        why: "The guideline, endorsed by all five continental hernia societies, the International Endo Hernia Society and the European Association for Endoscopic Surgery, recommends against prophylaxis in laparo-endoscopic repair.",
        sources: ["lit-herniasurge2018", J77],
      },
    },
  ],
};

const MM21 = "mm7-ch21";

/**
 * M-08c: surgical aortic valve replacement, from Jaffe 6e 6.1 (AVR and its anesthetic considerations, with the
 * section's CPB segment) and M&M 7e ch 21 (aortic stenosis and aortic regurgitation: objectives, monitoring, choice
 * of agents), read 9 Dec 2026. Bypass details stay in the CABG checklist.
 */
const avr: CaseChecklist = {
  setupId: "setup-avr",
  curated: true,
  phases: [
    {
      phase: "Before you go in",
      items: [
        {
          text: "AS: angina, syncope and heart failure; severe at a valve area of 0.7–0.9 cm², critical at 0.5 cm² or less (see differences).",
          sources: [J61],
          section: "preop",
          kind: "know",
        },
        {
          text: "AS: the stiff, hypertrophied LV fills late and depends on the atrial kick; with a fixed stroke volume, output becomes rate dependent.",
          sources: [J61, MM21],
          section: "preop",
          kind: "know",
        },
        {
          text: "AR: dyspnea and orthopnea; acute AR is poorly tolerated and often needs IV inotropes and vasodilators before surgery.",
          sources: [J61, MM21],
          section: "preop",
          kind: "know",
        },
        {
          text: "ECG, echo, angiography; LFTs and coagulation (congestion), renal function, digoxin level and electrolytes; type and cross 4 units.",
          sources: [J61],
          section: "preop",
          kind: "do",
        },
        {
          text: "Drain significant pleural effusions; document any deficit from syncope.",
          sources: [J61],
          section: "preop",
          kind: "do",
        },
        {
          text: "Continue digoxin and diuretics; light anxiolysis only, because hypotension is dangerous in AS; acetaminophen 1000 mg PO.",
          sources: [J61],
          section: "preop",
          kind: "do",
        },
      ],
    },
    {
      phase: "Room and drugs",
      items: [
        {
          text: "Arterial line before induction under local; CVP or PA catheter after intubation; V5; TEE; urinary catheter.",
          sources: [J61, MM21],
          section: "lines",
          kind: "do",
        },
        {
          text: "IV 14 gauge × 1–2; balanced salt 6–8 mL/kg/h; warm fluids.",
          sources: [J61],
          section: "lines",
          kind: "do",
        },
        {
          text: "Phenylephrine 50–100 mcg boluses and an infusion of 0.1–0.75 mcg/kg/min ready; defibrillator for cardioversion; bypass and surgeons ready at induction.",
          sources: [J61],
          section: "drugs",
          kind: "do",
        },
      ],
    },
    {
      phase: "Anesthetic",
      items: [
        {
          text: "AS: fentanyl 5–10 mcg/kg with etomidate 0.1–0.3 mg/kg or midazolam 50–350 mcg/kg, then vecuronium or rocuronium; avoid sufentanil (hypotension).",
          sources: [J61],
          section: "drugs",
          kind: "do",
        },
        {
          text: "AS: treat hypotension at once with fluid and phenylephrine; even brief hypotension starts a spiral of ischemia and falling output.",
          sources: [J61, MM21],
          section: "drugs",
          kind: "do",
        },
        {
          text: "AS: keep sinus rhythm and a rate of about 60–90; under 50 is poorly tolerated. AF with a rapid response needs cardioversion at once.",
          sources: [MM21, J61],
          section: "conduct",
          kind: "do",
        },
        {
          text: "AS: be wary of vasodilators, NTG included; vasopressin or norepinephrine are alternatives to phenylephrine. Tachycardia: see differences.",
          sources: [J61, MM21],
          section: "conduct",
          kind: "do",
        },
        {
          text: "AS: treat ventricular irritability early; VF may not respond to defibrillation.",
          sources: [J61],
          section: "conduct",
          kind: "do",
        },
        {
          text: "AR: fentanyl 5–10 mcg/kg or sufentanil 2.5–10 mcg/kg, etomidate or midazolam, rocuronium 0.6 mg/kg or vecuronium 0.1 mg/kg.",
          sources: [J61],
          section: "drugs",
          kind: "do",
        },
        {
          text: "AR: keep the rate at 80–100 (Jaffe: about 90), the LV filled without overload, and afterload low (nitroprusside 0.25–2 mcg/kg/min).",
          sources: [J61, MM21],
          section: "conduct",
          kind: "do",
        },
        {
          text: "AR: bradycardia and a rise in SVR increase the regurgitant volume; large doses of phenylephrine can worsen it.",
          sources: [MM21, J61],
          section: "conduct",
          kind: "know",
        },
      ],
    },
    {
      phase: "During the case",
      items: [
        {
          text: "Opioid to a total fentanyl of 10–20 mcg/kg, low-dose volatile in air/O₂, relaxant and an antifibrinolytic.",
          sources: [J61],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Heparin 3 mg/kg by the surgeon, ACT 400–500 s before bypass; MAP about 70 or SBP under 100 for aortic cannulation.",
          sources: [J61],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Head down while the surgeon de-airs the left heart and aorta before the clamp comes off; wean at 36 °C or more with sinus rhythm or AV pacing.",
          sources: [J61],
          section: "conduct",
          kind: "do",
        },
      ],
    },
    {
      phase: "After the case",
      items: [
        {
          text: "AS: often hyperdynamic after bypass (vasodilators), but the stiff LV still needs a higher filling pressure; inotropes are sometimes needed.",
          sources: [J61],
          section: "postop",
          kind: "know",
        },
        {
          text: "AR: inotropes (dopamine 3–10 or dobutamine 5–10 mcg/kg/min, epinephrine 25–100 ng/kg/min); keep the LV filled; IABP if needed.",
          sources: [J61],
          section: "postop",
          kind: "do",
        },
        {
          text: "Watch for bleeding, tamponade, ischemia, arrhythmias, stroke, paravalvular leak and coronary ostial impingement.",
          sources: [J61],
          section: "postop",
          kind: "know",
        },
        {
          text: "Fast-track extubation, often within 6 h; dexmedetomidine preferred over propofol for sedation; multimodal analgesia limiting opioids.",
          sources: [J61],
          section: "airway",
          kind: "do",
        },
      ],
    },
  ],
  differences: [
    {
      topic: "Grading aortic stenosis",
      detail:
        "Jaffe 6e 6.1: severe at a valve area of 0.7–0.9 cm², critical at 0.5 cm² or less or a gradient of 70 mm Hg or more. M&M 7e ch 21: critical at 0.5–0.7 cm² (normal 2.5–3.5), with a resting gradient of about 50 mm Hg.",
      sources: [J61, MM21],
    },
    {
      topic: "Beta-blockers in aortic stenosis",
      detail:
        "Jaffe 6e 6.1: avoid tachycardia and cardiovert AF or SVT, but give no beta-blockers or other negative inotropes. M&M 7e ch 21: treat significant tachycardia or severe hypertension at once by deepening anesthesia or with a β-blocker.",
      sources: [J61, MM21],
    },
    {
      topic: "Wedge pressure in acute aortic regurgitation",
      detail:
        "Jaffe 6e 6.1: in acute AR, PCWP underestimates LVEDP. M&M 7e ch 21: premature mitral closure in acute AR may make PCWP give a falsely high estimate of LVEDP.",
      sources: [J61, MM21],
      adopted: {
        text: "In acute AR, PCWP underestimates LVEDP (Jaffe): a normal wedge does not mean a normally filled LV.",
        why: "In acute AR, LV pressure rises above left atrial pressure in late diastole and closes the mitral valve early, so the wedge, an atrial pressure, reads below LVEDP (catheter study of 9 patients, NEJM 1975).",
        sources: [J61, MM21, "lit-mann1975"],
      },
    },
  ],
};

/**
 * M-08c: mitral valve repair or replacement, from Jaffe 6e 6.1 (mitral valve surgery, its minimally invasive variant
 * and anesthetic considerations) and M&M 7e ch 21 (mitral stenosis and mitral regurgitation: objectives, monitoring,
 * choice of agents), read 9 Dec 2026. Bypass details stay in the CABG checklist.
 */
const mitralValve: CaseChecklist = {
  setupId: "setup-mitral-valve",
  curated: true,
  phases: [
    {
      phase: "Before you go in",
      items: [
        {
          text: "Look for pulmonary congestion and effusions (drain if significant); a large left atrium can paralyze the left vocal cord.",
          sources: [J61],
          section: "preop",
          kind: "do",
        },
        {
          text: "MS: dyspnea, AF, hemoptysis, emboli in 15%; severe at a valve area under 1.0 cm². New AF often starts the decline.",
          sources: [J61],
          section: "preop",
          kind: "know",
        },
        {
          text: "MR: regurgitant fraction under 30% mild, 30–60% moderate, over 60% severe; acute MR (MI, endocarditis) brings sudden low output and pulmonary edema.",
          sources: [J61, MM21],
          section: "preop",
          kind: "know",
        },
        {
          text: "Document neurologic deficits (atrial thrombus); LFTs, PT and PTT for hepatic congestion; renal function; type and cross 2–4 units.",
          sources: [J61],
          section: "preop",
          kind: "do",
        },
        {
          text: "Anticoagulants may run to the day before; reverse warfarin with FFP and vitamin K.",
          sources: [J61],
          section: "preop",
          kind: "do",
        },
        {
          text: "Premedicate by status: lorazepam 1–2 mg PO or midazolam 0.05–0.2 mg/kg IM, ± morphine 0.1–0.2 mg/kg; acetaminophen 1000 mg PO.",
          sources: [J61],
          section: "preop",
          kind: "do",
        },
      ],
    },
    {
      phase: "Room and drugs",
      items: [
        {
          text: "Arterial line before induction under generous local; CVP or PA catheter after intubation; TEE; urinary catheter.",
          sources: [J61, MM21],
          section: "lines",
          kind: "do",
        },
        {
          text: "Float the PA catheter with care: a dilated PA can rupture. In MS the wedge reflects the valve gradient and overestimates LV filling.",
          sources: [J61, MM21],
          section: "lines",
          kind: "do",
        },
        {
          text: "IV 14 gauge × 1–2; balanced salt 6–8 mL/kg/h, aiming for urine 0.5–1 mL/kg/h; warm fluids and humidified gases.",
          sources: [J61],
          section: "lines",
          kind: "do",
        },
        {
          text: "Antifibrinolytic; defibrillator and pacing; bypass ready.",
          sources: [J61],
          section: "drugs",
          kind: "do",
        },
      ],
    },
    {
      phase: "Anesthetic",
      items: [
        {
          text: "Fentanyl 5–10 mcg/kg or sufentanil 2.5–20 mcg/kg with midazolam 50–350 mcg/kg or etomidate 0.1–0.3 mg/kg; rocuronium or vecuronium.",
          sources: [J61],
          section: "drugs",
          kind: "do",
        },
        {
          text: "MS: slow rate, sinus rhythm, and a ventricle full but not flooded; overzealous fluid brings on pulmonary edema.",
          sources: [J61, MM21],
          section: "conduct",
          kind: "do",
        },
        {
          text: "MS: phenylephrine keeps SVR without the β effect of ephedrine; vasopressin or norepinephrine also work. Tachycardia and new AF: see differences.",
          sources: [J61, MM21],
          section: "drugs",
          kind: "do",
        },
        {
          text: "MR: keep the rate at 80–100 and avoid bradycardia; preload by response; afterload down with nitroprusside 0.5–4 mcg/kg/min (NTG for ischemic MR).",
          sources: [J61, MM21],
          section: "conduct",
          kind: "do",
        },
        {
          text: "MR with poor LV function: inotropes, or an inodilator such as milrinone, favor forward flow; IABP for acute MR after MI.",
          sources: [J61, MM21],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Both: avoid a rise in PVR, so no N₂O, acidosis, hypoxia or hypercarbia.",
          sources: [J61],
          section: "conduct",
          kind: "do",
        },
      ],
    },
    {
      phase: "During the case",
      items: [
        {
          text: "Opioid to a total fentanyl of 10–20 mcg/kg or sufentanil 5–20 mcg/kg, low-dose isoflurane, O₂/air, antifibrinolytic.",
          sources: [J61],
          section: "drugs",
          kind: "do",
        },
        {
          text: "Heparin 3 mg/kg by the surgeon, ACT 400–500 s before bypass; wean at 36 °C or more with sinus rhythm or AV pacing.",
          sources: [J61],
          section: "drugs",
          kind: "do",
        },
        {
          text: "TEE guides volume, wall motion and the repair: an annuloplasty ring can cause SAM with regurgitation; exclude it before the case ends.",
          sources: [J61],
          section: "conduct",
          kind: "do",
        },
        {
          text: "Right thoracotomy approach: lung isolation (double-lumen tube or right blocker), slight left-side-down position, often femoral bypass.",
          sources: [J61],
          section: "airway",
          kind: "do",
        },
      ],
    },
    {
      phase: "After the case",
      items: [
        {
          text: "MS usually does well after replacement; late disease may need dopamine or dobutamine, and vasodilators for pulmonary hypertension.",
          sources: [J61],
          section: "postop",
          kind: "do",
        },
        {
          text: "Watch for pulmonary hypertension with RV failure, AV disruption, conduction defects, bleeding and tamponade.",
          sources: [J61],
          section: "postop",
          kind: "know",
        },
        {
          text: "Fast-track extubation, often within 6 h; dexmedetomidine preferred over propofol; multimodal analgesia; dexamethasone and ondansetron.",
          sources: [J61],
          section: "airway",
          kind: "do",
        },
      ],
    },
  ],
  differences: [
    {
      topic: "Rate control in mitral stenosis",
      detail:
        "Jaffe 6e 6.1: treat tachycardia by deepening anesthesia, with esmolol if LV function is preserved. M&M 7e ch 21: deepen anesthesia with an opioid (not meperidine) or give a β-blocker (esmolol or metoprolol).",
      sources: [J61, MM21],
      adopted: {
        text: "Deepen anesthesia with an opioid first; then a β-blocker, as both books allow: esmolol, titrated, if LV function is preserved (Jaffe).",
        why: "In a randomized trial of 80 patients with MS in sinus rhythm, IV metoprolol 5 mg lowered the transmitral gradient and diltiazem did not. No surgical trial was found, so Jaffe's limit to a preserved LV stays.",
        sources: [J61, MM21, "lit-alan2002"],
      },
    },
    {
      topic: "New atrial fibrillation in mitral stenosis",
      detail:
        "Jaffe 6e 6.1: cardiovert new AF or flutter, ideally after TEE excludes atrial thrombus. M&M 7e ch 21: control the ventricular rate in AF; marked deterioration from sudden SVT needs cardioversion.",
      sources: [J61, MM21],
      adopted: {
        text: "Unstable: cardiovert at once (M&M). Stable: control the rate and look for left atrial thrombus on TEE before cardioversion (Jaffe).",
        why: "In 1222 patients with AF over 2 days, cardioversion once TEE showed no atrial thrombus had the same embolic rate as 3 weeks of warfarin first (0.8% vs 0.5%); TEE is already in place for the case.",
        sources: [J61, MM21, "lit-klein2001"],
      },
    },
  ],
};

const curated: CaseChecklist[] = [
  cesarean,
  lapChole,
  tka,
  tha,
  hipFracture,
  craniotomy,
  cabg,
  vats,
  tonsillectomy,
  cea,
  lumbarFusion,
  turp,
  pediatricHernia,
  colectomy,
  lapHysterectomy,
  cystoscopy,
  hysterectomy,
  bariatric,
  shoulderArthroplasty,
  ureteroscopy,
  cataract,
  retinalSurgery,
  lapAppendectomy,
  inguinalHernia,
  thyroidectomy,
  kneeArthroscopy,
  aclReconstruction,
  giEndoscopy,
  ercp,
  mastectomy,
  tracheostomy,
  lapInguinalHernia,
  avr,
  mitralValve,
];

/** Split text into clauses at semicolons and sentence ends, but never inside parentheses. */
export function clauses(text: string): string[] {
  const out: string[] = [];
  let depth = 0,
    cur = "";
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === "(") depth++;
    if (ch === ")") depth = Math.max(0, depth - 1);
    const sentenceEnd =
      ch === "." &&
      depth === 0 &&
      /\s/.test(text[i + 1] ?? " ") &&
      !/\d/.test(text[i - 1] ?? "");
    if (depth === 0 && (ch === ";" || sentenceEnd)) {
      if (cur.trim()) out.push(cur.trim());
      cur = "";
    } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim().replace(/\.$/, ""));
  return out.map((c) => c.charAt(0).toUpperCase() + c.slice(1));
}

/** Split a list of concerns at top-level commas ("hypotension, failed intubation (rare), …"). */
export function listItems(text: string): string[] {
  const out: string[] = [];
  let depth = 0,
    cur = "";
  for (const ch of text.replace(/\.$/, "")) {
    if (ch === "(") depth++;
    if (ch === ")") depth = Math.max(0, depth - 1);
    if (depth === 0 && (ch === "," || ch === ";")) {
      if (cur.trim()) out.push(cur.trim());
      cur = "";
    } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out
    .map((c) => c.replace(/^and\s+/i, ""))
    .map((c) => c.charAt(0).toUpperCase() + c.slice(1));
}

/** M-07: a checklist from the setup's own room, induction and concern text (Jaffe), for setups without a curated one. */
export function generatedChecklist(s: CaseSetup): CaseChecklist {
  const src = s.sources;
  const phase = (name: string, items: string[]): ChecklistPhase => ({
    phase: name,
    items: items
      .filter((t) => t.length > 2)
      .map((text) => ({ text, sources: src })),
  });
  return {
    setupId: s.id,
    curated: false,
    phases: [
      phase("Room, monitors and drugs", clauses(s.room)),
      phase("Induction and airway plan", clauses(s.airway)),
      phase("Watch for", listItems(s.concerns)),
      phase("Before you leave", clauses(s.postop)),
    ].filter((p) => p.items.length > 0),
    differences: [],
  };
}

export function checklistFor(setupId: string): CaseChecklist | undefined {
  const c = curated.find((x) => x.setupId === setupId);
  if (c) return c;
  const s = setupById(setupId);
  return s ? generatedChecklist(s) : undefined;
}

export const curatedChecklists = curated;

const BOOKS: Record<string, string> = {
  jaffe: "Jaffe",
  chestnut: "Chestnut",
  mm: "M&M",
  barash: "Barash",
  millers: "Miller's Basics",
  stoelting: "Stoelting",
  hadzic: "Hadzic",
  gaba: "Gaba",
};

/** "jaffe6-8.3" → "Jaffe 6e 8.3", "chestnut6-ch26-prep" → "Chestnut 6e ch 26", "mm7-ch41" → "M&M 7e ch 41". */
export function shortCite(id: string): string {
  const m = /^([a-z]+)(\d+)-(ch)?(\d+(?:\.\d+)?[a-z]?)/.exec(id);
  // M-18: literature sources ("lit-…") carry their short citation, e.g. "Ross et al., Thyroid 2016", in `version`.
  if (!m || !BOOKS[m[1]])
    return id.startsWith("lit-") ? (sources[id]?.version ?? id) : id;
  return `${BOOKS[m[1]]} ${m[2]}e ${m[3] ? "ch " : ""}${m[4].toUpperCase()}`;
}

export const citeList = (ids: string[]) =>
  [...new Set(ids.map(shortCite))].join(" · ");
