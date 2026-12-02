import type { Entry } from "./catalog";
/**
 * Phase M: case setup reference (M-01 template). One record per procedure, every section filled, summarized in original
 * words from Jaffe 6e (Anesthesiologist's Manual of Surgical Procedures) with the section cited. Each setup becomes a
 * Library procedure page; candidate blocks link to H-33 (block selection by surgery).
 */
export interface CaseSetup {
  id: string;
  title: string;
  aliases: string[];
  summary: string;
  /** Jaffe 6e section, e.g. "7.7". */
  jaffeSection: string;
  procedure: string;
  preop: string;
  room: string;
  airway: string;
  maintenance: string;
  positioning: string;
  concerns: string;
  postop: string;
  sources: string[];
  related: string[];
}

export const SETUP_SECTIONS = [
  ["procedure", "Procedure at a glance"],
  ["preop", "Before the case"],
  ["room", "Room, monitors and access"],
  ["airway", "Induction and airway"],
  ["maintenance", "Maintenance and emergence"],
  ["positioning", "Positioning"],
  ["concerns", "Key concerns"],
  ["postop", "After the case"],
] as const;

export const caseSetups: CaseSetup[] = [
  {
    id: "setup-lap-chole",
    title: "Laparoscopic cholecystectomy: case setup",
    aliases: [
      "lap chole",
      "laparoscopic cholecystectomy",
      "cholecystectomy",
      "gallbladder",
    ],
    summary:
      "Pneumoperitoneum, reverse Trendelenburg, PONV prophylaxis; usually same-day discharge.",
    jaffeSection: "7.7",
    procedure:
      "For symptomatic gallstones, gallstone pancreatitis or acute cholecystitis. Supine; four upper abdominal ports (umbilicus and three right upper quadrant); CO₂ to 15 mm Hg (up to 18 in the super-obese), lowered to 10–12 mm Hg if ventilation or hemodynamics suffer. 0.5–2 h, longer with common duct exploration; blood loss minimal; conversion to open about 2–3% elective and about 10% in acute cholecystitis. Cholangiography adds about 15 min; for duct exploration the surgeon may ask for glucagon 1 mg to relax the sphincter of Oddi. Pain score 3 of 5.",
    preop:
      "Acute cases may be septic (fever, tachycardia, hypotension) and need resuscitation first, and may splint with basal atelectasis. Severe cardiac or respiratory disease, uncorrectable coagulopathy or severe COPD may rule out the laparoscopic approach. CBC; type and screen for recurrent or chronic disease (adhesions, bleeding when acutely inflamed). Premedication: consider midazolam 1–2 mg IV unless unstable or septic; in urgent cases check recent analgesics. ERAS: confirm fasting, consider acetaminophen 1000 mg PO, and aprepitant 40 mg PO with a history of severe PONV.",
    room: "Standard monitors, others as indicated; one 16–18 G IV with a fluid warmer; balanced salt solution 8–12 mL/kg/h; forced-air or other active warming. Add IV access, an arterial line and central access in unstable patients. Orogastric or nasogastric tube before incision to decompress the stomach; urinary catheter as indicated. Antibiotic: cefazolin 2 g IV before incision (weight-based). Laparoscopic set; fluoroscopy and choledochoscope if cholangiography or duct exploration is planned.",
    airway:
      "General endotracheal anesthesia with standard induction. Acutely unwell patients may be more sensitive to anesthetic drugs and positive-pressure ventilation even after resuscitation; etomidate may be useful. Use full-stomach precautions and rapid-sequence induction when aspiration risk is high (for example reflux or achalasia surgery).",
    maintenance:
      "Standard maintenance with continued muscle relaxation (also helps closure of the 10 mm port). Control ventilation and raise minute ventilation to offset absorbed CO₂. Insufflation raises intra-abdominal pressure and the risk of passive regurgitation; above 15 mm Hg venous return falls and SVR rises, lowering cardiac output. Keep normovolemia and normothermia. PONV is common: give prophylaxis (for example ondansetron 4 mg IV 30–60 min before the end, with dexamethasone); discuss local wound infiltration with the surgeon.",
    positioning:
      "Supine, arms padded and pressure points and eyes checked. Head-down for trocar placement (more venous return, smaller lung volumes, risk of mainstem intubation), then reverse Trendelenburg and rotated to the left (less venous return, larger lung volumes); recheck the tube position after each change.",
    concerns:
      "Pneumoperitoneum: cephalad diaphragm, lower FRC and compliance, atelectasis, higher peak pressure, hypercarbia and hypoxemia. Pneumothorax or pneumomediastinum from tracking CO₂ (low SpO₂, high airway pressure, tachycardia, hypotension, subcutaneous emphysema). Endobronchial intubation with position change. Hypotension from reverse Trendelenburg and high intra-abdominal pressure; hemorrhage from trocar injury; CO₂ embolism (hypotension, dysrhythmias, collapse). If the cardiopulmonary state deteriorates, ask for the pneumoperitoneum to be released. Visceral injury: be ready to convert to open. Subcutaneous emphysema: keep insufflation pressure under 12 mm Hg.",
    postop:
      "Usually discharged from PACU or within 24 h. PONV and shoulder-tip pain from the pneumoperitoneum are common (shoulder pain usually settles). Multimodal analgesia emphasizing non-opioids (acetaminophen, NSAIDs, gabapentin) with opioid as needed; early feeding and walking; consider DVT prophylaxis. Morbidity: bile leak about 1%, common duct injury 0.1–0.5%; mortality under 1 in 1000.",
    sources: ["jaffe6-7.7"],
    related: ["lap-chole", "apfel", "block-by-surgery", "block-tap"],
  },
];

export const setupEntries: Entry[] = caseSetups.map((s) => ({
  id: s.id,
  kind: "procedure",
  title: s.title,
  summary: s.summary,
  aliases: [...s.aliases, "case setup", `Jaffe ${s.jaffeSection}`],
  sources: s.sources,
  quick: SETUP_SECTIONS.slice(0, 5).map(([k, title]) => ({
    title,
    body: s[k],
  })),
  learn: SETUP_SECTIONS.slice(5).map(([k, title]) => ({ title, body: s[k] })),
  related: s.related,
}));
