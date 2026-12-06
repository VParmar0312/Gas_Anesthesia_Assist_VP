/**
 * M-07, M-08: case checklists on setup pages.
 *
 * Curated checklists (M-08) are written per case from several sources read together (studio-hq GUIDE.md §3): every
 * item names its sources, and where the sources give different numbers the checklist says so instead of choosing
 * silently. Setups without a curated checklist get one generated from their own Jaffe text (M-07), so no page falls
 * back to generic prompts.
 */
import { CaseSetup, caseSetups } from "./caseSetups";

export interface ChecklistItem {
  text: string;
  sources: string[];
}
export interface ChecklistPhase {
  phase: string;
  items: ChecklistItem[];
}
export interface SourceDifference {
  topic: string;
  detail: string;
  sources: string[];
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
        },
        {
          text: "Examine the airway again in labor (mucosal edema worsens); if general anesthesia is possible, consent covers airway, aspiration and awareness.",
          sources: [J, C26],
        },
        {
          text: "Hemorrhage risk: prior uterine surgery, placenta position on imaging (previa, accreta), multiple gestation, prolonged or augmented labor. Type and screen, or crossmatch when risk is high; call the blood bank early in suspected accreta.",
          sources: [C26, C37, J],
        },
        {
          text: "Platelets and coagulation with preeclampsia, abnormal placentation or heavy bleeding before a neuraxial block.",
          sources: [J],
        },
        {
          text: "Aspiration prophylaxis: metoclopramide 10 mg IV and an H2 antagonist (famotidine 20 mg) at least 30 min before; sodium citrate 0.3 M 30 mL by mouth within 30 min of induction.",
          sources: [J, C26, MM],
        },
        {
          text: "Antibiotic within 60 min before incision: cefazolin 2 g IV, weight-based; add azithromycin 500 mg IV after labor or ruptured membranes.",
          sources: [J, C26],
        },
      ],
    },
    {
      phase: "Room and drugs",
      items: [
        {
          text: "IV 16–18 gauge (two 14–16 gauge for hemorrhage risk); rapid infuser and blood warmer in the room.",
          sources: [J, C26],
        },
        {
          text: "Phenylephrine infusion primed (25–50 mcg/min) with bolus syringe; ephedrine, atropine 0.4 mg and epinephrine drawn up.",
          sources: [J],
        },
        {
          text: "Oxytocin bag mixed (30 units in 500 mL) and labeled; methylergonovine 0.2 mg IM, carboprost 0.25 mg IM and tranexamic acid available.",
          sources: [C37, J],
        },
        {
          text: "General anesthesia ready even for a planned spinal: propofol, succinylcholine, video laryngoscope, smaller tracheal tubes (6.0 mm), second-generation supraglottic airway, suction.",
          sources: [J, C26],
        },
        {
          text: "Wedge or table tilt for left uterine displacement; people overestimate the tilt they set.",
          sources: [C26, J],
        },
        {
          text: "Warming: forced-air prewarming and a warmer room (raising it from 20 to 23 °C cut hypothermia in one study).",
          sources: [C26],
        },
      ],
    },
    {
      phase: "Neuraxial anesthesia",
      items: [
        {
          text: "Spinal: 25–27 gauge pencil-point needle; hyperbaric bupivacaine 0.75% 11–12 mg with fentanyl 10–20 mcg and preservative-free morphine 0.1–0.15 mg.",
          sources: [J, C26T],
        },
        {
          text: "Epidural top-up: 2% lidocaine with epinephrine 5 mcg/mL (bicarbonate speeds onset) or 3% 2-chloroprocaine, in increments, with fentanyl 50–100 mcg.",
          sources: [J, C26],
        },
        {
          text: "Start the phenylephrine infusion with the spinal; check blood pressure every minute until stable and keep it near baseline.",
          sources: [J, MM],
        },
        {
          text: "Confirm a bilateral T4 level before incision, and record how you tested it (touch, pinprick or cold give different levels).",
          sources: [C26, MM],
        },
        {
          text: "Plan for pain during surgery: epidural local anesthetic, fentanyl 50–100 mcg, 50% nitrous oxide, ketamine 10–20 mg, midazolam 1–2 mg or local infiltration while she stays awake; otherwise convert to general anesthesia.",
          sources: [J],
        },
      ],
    },
    {
      phase: "If general anesthesia",
      items: [
        {
          text: "Preoxygenate with 100% oxygen through a tight mask for at least 3 min, or 4–8 vital-capacity breaths if there is no time.",
          sources: [C26, J],
        },
        {
          text: "Induce only after prep and drapes are on and the surgeon is ready.",
          sources: [C26, J],
        },
        {
          text: "Rapid sequence: cricoid pressure 10 N awake then 30 N; propofol 2–2.8 mg/kg (ketamine 1–1.5 mg/kg if hypotensive) and succinylcholine 1–1.5 mg/kg.",
          sources: [C26, J],
        },
        {
          text: "Failed intubation: oxygenate and mask-ventilate, limit attempts, call for help, decide whether to wake or go on; supraglottic airway, then front-of-neck access.",
          sources: [J],
        },
        {
          text: "Before delivery about 1 MAC volatile; after delivery 0.5–0.75 MAC with nitrous oxide, an opioid and consider midazolam against awareness.",
          sources: [C26],
        },
      ],
    },
    {
      phase: "After delivery",
      items: [
        {
          text: "Oxytocin infusion: 0.3 units/min without labor oxytocin, 0.6 units/min after labor oxytocin, up to 0.9 units/min for atony; avoid large boluses (hypotension).",
          sources: [C37, J],
        },
        {
          text: "Atony: methylergonovine 0.2 mg IM (relatively contraindicated in hypertension, preeclampsia, vascular and ischemic heart disease); carboprost 0.25 mg IM, repeat every 15–90 min up to 8 doses (can cause bronchospasm).",
          sources: [C37, J],
        },
        {
          text: "Measure blood loss quantitatively, not by eye.",
          sources: [C37],
        },
        {
          text: "Ongoing bleeding: tranexamic acid, massive transfusion (RBC:FFP 1:1), fibrinogen by labs and viscoelastic testing.",
          sources: [J, C37],
        },
        {
          text: "New chest pain, dyspnea or desaturation: blood or packs under the diaphragm, a high block, venous air or amniotic fluid embolism.",
          sources: [J],
        },
      ],
    },
    {
      phase: "Before you leave",
      items: [
        {
          text: "After general anesthesia, extubate fully awake with full reversal.",
          sources: [J, C26],
        },
        {
          text: "Neuraxial morphine: respiratory rate and consciousness hourly for 12 h then every 2 h for 12 h; no routine sedatives or systemic opioids for 12 h.",
          sources: [J],
        },
        {
          text: "Scheduled NSAID and acetaminophen for 48–72 h; treatments for pruritus and nausea ordered; DVT prophylaxis.",
          sources: [J],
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
    },
    {
      topic: "Oxytocin infusion",
      detail:
        "Jaffe 6e: 1–2 unit bolus and 30 units/L at 250–500 mL/h (about 0.13–0.25 units/min). Chestnut 6e Box 37.4: 0.3 units/min, 0.6 after labor oxytocin, up to 0.9. The checklist shows Chestnut's protocol.",
      sources: [J, C37],
    },
    {
      topic: "Tranexamic acid",
      detail:
        "Jaffe 6e: 10 mg/kg when blood loss exceeds 1000 mL. Chestnut 6e: 1 g over 10 min, repeated once after 30 min if bleeding continues; no continuous infusion and no higher doses.",
      sources: [J, C37],
    },
    {
      topic: "Phenylephrine boluses",
      detail:
        "Jaffe 6e: 50–100 mcg with a 25–50 mcg/min infusion. M&M 7e: 40–120 mcg boluses for hypotension (a fall of more than 20% or systolic under 100 mm Hg).",
      sources: [J, MM],
    },
    {
      topic: "Propofol induction dose",
      detail: "Jaffe 6e: 2–3 mg/kg. Chestnut 6e Box 26.7: 2–2.8 mg/kg.",
      sources: [J, C26],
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
        },
        {
          text: "Severe cardiac or respiratory disease, severe COPD or uncorrectable coagulopathy may rule out laparoscopy; agree the open plan with the surgeon.",
          sources: [J77],
        },
        {
          text: "CBC; type and screen for recurrent or chronic disease (adhesions, bleeding when acutely inflamed).",
          sources: [J77],
        },
        {
          text: "ERAS: fasting confirmed, acetaminophen 1000 mg PO; aprepitant 40 mg PO with a history of severe PONV.",
          sources: [J77],
        },
        {
          text: "Reflux or other high aspiration risk: plan a rapid-sequence induction.",
          sources: [J77],
        },
      ],
    },
    {
      phase: "Room and drugs",
      items: [
        {
          text: "One 16–18 G IV with a fluid warmer; forced-air warming on.",
          sources: [J77],
        },
        {
          text: "Cefazolin 2 g IV before incision (weight-based).",
          sources: [J77],
        },
        {
          text: "Orogastric tube ready to empty the stomach before the left-upper-quadrant trocars go in (gastric injury).",
          sources: [J77, B44],
        },
        {
          text: "Glycopyrrolate or atropine at hand: insufflation can cause vagal bradycardia, even asystole.",
          sources: [B44],
        },
        {
          text: "PONV prophylaxis drawn up: dexamethasone, and ondansetron 4 mg IV for the end of the case.",
          sources: [J77],
        },
        {
          text: "Fluoroscopy and choledochoscope in the room if cholangiography or duct exploration is planned.",
          sources: [J77],
        },
      ],
    },
    {
      phase: "Induction and ventilation",
      items: [
        {
          text: "General endotracheal anesthesia; etomidate may suit an acutely unwell patient, who can be sensitive to drugs and positive pressure even after resuscitation.",
          sources: [J77],
        },
        {
          text: "Keep the patient paralysed until the end (it also helps close the 10 mm port).",
          sources: [J77],
        },
        {
          text: "Raise minute ventilation as CO₂ is absorbed; use PEEP and watch peak pressure as compliance falls.",
          sources: [J77, B44],
        },
        {
          text: "Agree the insufflation pressure with the surgeon: 12–15 mm Hg, never above 15 (see where the sources differ).",
          sources: [B44, J77],
        },
      ],
    },
    {
      phase: "Positioning",
      items: [
        {
          text: "Head-down for the trocars, then reverse Trendelenburg rotated left; listen and check the tube after every change (the carina rises with insufflation: endobronchial intubation).",
          sources: [J77, B44],
        },
        {
          text: "Arms padded, pressure points and eyes checked; secure the patient so they cannot slide on a steep tilt.",
          sources: [J77, B44],
        },
      ],
    },
    {
      phase: "Watch for",
      items: [
        {
          text: "Bradycardia on insufflation: ask the surgeon to stop and deflate, then reinsufflate slowly at a lower pressure.",
          sources: [B44],
        },
        {
          text: "Rising airway pressure, falling SpO₂, subcutaneous emphysema: capnothorax or capnomediastinum. Desufflate, hyperventilate, add PEEP; needle decompression or chest tube if unstable.",
          sources: [B44, J77],
        },
        {
          text: "Sudden hypotension, arrhythmia and a falling ETCO₂: CO₂ embolism. Stop insufflation and decompress, 100% oxygen, hyperventilate, give fluid, head-down and left side down; ACLS if the heart stops.",
          sources: [B44, J77],
        },
        {
          text: "Hypotension from reverse Trendelenburg and high pressure, or bleeding from a trocar injury: release the pneumoperitoneum and be ready to convert to open.",
          sources: [J77],
        },
      ],
    },
    {
      phase: "After the case",
      items: [
        {
          text: "Usually home from PACU or within 24 h.",
          sources: [J77],
        },
        {
          text: "Shoulder-tip pain and PONV are common: acetaminophen and NSAIDs first, local infiltration with the surgeon, opioid only as needed.",
          sources: [J77, B44],
        },
        {
          text: "Early feeding and walking; consider DVT prophylaxis.",
          sources: [J77],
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
        },
        {
          text: "Hemophilia: factor replacement led by a hematologist before surgery (target activity about 40%).",
          sources: [J105],
        },
        {
          text: "ECG and Hct; poor exercise tolerance may need stress imaging first.",
          sources: [J105],
        },
        {
          text: "Anticoagulants: confirm timing for the spinal and for any catheter (Anticoagulation tool); LMWH restarts 2 h after an epidural catheter comes out.",
          sources: [J105],
        },
        {
          text: "Premedication: gabapentin 300 mg, celecoxib 200 mg and acetaminophen 1 g; aprepitant 40 mg with a history of severe PONV.",
          sources: [J105],
        },
      ],
    },
    {
      phase: "Room and drugs",
      items: [
        {
          text: "IV 14–16 gauge; fluid warmer and forced-air warming.",
          sources: [J105],
        },
        {
          text: "Tourniquet and ultrasound for the blocks in the room.",
          sources: [J105],
        },
        {
          text: "Tranexamic acid 10–15 mg/kg drawn up for incision and again at closure (caution with coronary stents).",
          sources: [J105],
        },
        {
          text: "Ondansetron 4 mg and dexamethasone 4 mg IV.",
          sources: [J105],
        },
      ],
    },
    {
      phase: "Anesthetic and blocks",
      items: [
        {
          text: "Spinal: 0.75% bupivacaine 12.5–15 mg with morphine 0.2 mg; or GA with local infiltration.",
          sources: [J105],
        },
        {
          text: "Adductor canal block under ultrasound at mid-thigh, local anesthetic deep to sartorius and lateral to the femoral artery; Jaffe's continuous block: 30 mL 0.5% ropivacaine with epinephrine, then 0.2% at 10 mL/h.",
          sources: [H33E, J105],
        },
        {
          text: "Large volumes can reach the quadriceps motor branches: test quadriceps strength before the patient walks.",
          sources: [H33E],
        },
      ],
    },
    {
      phase: "During the case",
      items: [
        {
          text: "Tourniquet about 100 mm Hg above systolic, at most 2 h, then 30 min of reperfusion if more time is needed.",
          sources: [J105],
        },
        {
          text: "Before deflation give 5–10 mL/kg crystalloid; expect MAP to fall about 20% and 1–2 U of blood loss over the next hour.",
          sources: [J105],
        },
        {
          text: "Moderate to severe lung disease: keep ventilation controlled for 3–5 min after deflation.",
          sources: [J105],
        },
        {
          text: "Keep the patient warm.",
          sources: [J105],
        },
      ],
    },
    {
      phase: "Watch for",
      items: [
        {
          text: "Drain output (posterior tibial artery injury) and hypotension after tourniquet release.",
          sources: [J105],
        },
        {
          text: "Foot drop from peroneal nerve palsy: examine and tell the surgeon.",
          sources: [J105],
        },
        {
          text: "Post-tourniquet syndrome (swollen, pale, weak limb), DVT and PE, rarely fat embolism.",
          sources: [J105],
        },
      ],
    },
    {
      phase: "After the case",
      items: [
        {
          text: "Acetaminophen 1 g every 6 h, celecoxib 200 mg daily, oxycodone 5–20 mg PO every 2 h as needed.",
          sources: [J105],
        },
        {
          text: "Catheter: 0.125% bupivacaine at 6–10 mL/h; remove by day 2.",
          sources: [J105],
        },
        {
          text: "Intrathecal morphine 0.2–0.3 mg works up to 24 h: monitor breathing for that long.",
          sources: [J105],
        },
        {
          text: "Hct; with a coagulopathy, factor replacement continues for 6–10 days.",
          sources: [J105],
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
    },
  ],
};

const curated: CaseChecklist[] = [cesarean, lapChole, tka];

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
  const s = caseSetups.find((x) => x.id === setupId);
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
  if (!m || !BOOKS[m[1]]) return id;
  return `${BOOKS[m[1]]} ${m[2]}e ${m[3] ? "ch " : ""}${m[4].toUpperCase()}`;
}

export const citeList = (ids: string[]) =>
  [...new Set(ids.map(shortCite))].join(" · ");
