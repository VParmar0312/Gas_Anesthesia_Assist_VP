/**
 * B-40: the light half of the Phase M case setups, loaded at start-up: what search, the Plan list, paste-to-plan and the
 * case builder need (id, title, aliases, summary, Jaffe section, sources, related). The section text of each setup is
 * in `caseSetupBodies.ts`, which only `caseSetups.ts` imports; screens reach it through `setupEntries.ts`, which loads
 * it the first time a setup page or a generated checklist needs it. A new setup gets one record here and one body
 * there with the same id (tests/case-setups.test.ts checks both ways).
 */
export interface CaseSetupSummary {
  id: string;
  title: string;
  aliases: string[];
  summary: string;
  /** Jaffe 6e section, e.g. "7.7"; "" only where no Jaffe section covers the case (M-17 labor epidural). */
  jaffeSection: string;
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

export type SetupSectionKey = (typeof SETUP_SECTIONS)[number][0];

export const caseSetupIndex: CaseSetupSummary[] = [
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
    sources: ["jaffe6-7.7"],
    related: ["apfel", "block-tap"],
  },
  {
    id: "setup-lap-appendectomy",
    title: "Laparoscopic appendectomy: case setup",
    aliases: [
      "lap appy",
      "appendectomy",
      "appendicitis",
      "laparoscopic appendectomy",
    ],
    summary:
      "Full stomach: rapid-sequence induction; no nitrous oxide; often home within 24 h.",
    jaffeSection: "7.7",
    sources: ["jaffe6-7.7"],
    related: ["setup-lap-chole", "apfel", "block-tap", "block-by-surgery"],
  },
  {
    id: "setup-lap-fundoplication",
    title: "Laparoscopic fundoplication (Nissen): case setup",
    aliases: [
      "Nissen",
      "fundoplication",
      "Toupet",
      "Dor",
      "antireflux surgery",
      "GERD surgery",
    ],
    summary:
      "Reflux patients: rapid-sequence induction; the anesthetist may pass the esophageal dilator.",
    jaffeSection: "7.7",
    sources: ["jaffe6-7.7"],
    related: ["setup-lap-chole", "setup-lap-heller", "apfel"],
  },
  {
    id: "setup-lap-heller",
    title: "Laparoscopic Heller myotomy: case setup",
    aliases: ["Heller", "Heller myotomy", "achalasia", "esophageal myotomy"],
    summary:
      "Achalasia: a dilated esophagus full of debris; rapid-sequence induction.",
    jaffeSection: "7.7",
    sources: ["jaffe6-7.7"],
    related: ["setup-lap-fundoplication", "setup-lap-chole", "apfel"],
  },
  {
    id: "setup-lap-inguinal-hernia",
    title: "Laparoscopic inguinal hernia repair: case setup",
    aliases: ["TEP", "TAPP", "laparoscopic hernia", "inguinal hernia repair"],
    summary:
      "Healthy outpatients; avoid coughing at emergence; home after 1–2 h.",
    jaffeSection: "7.7",
    sources: ["jaffe6-7.7"],
    related: ["setup-lap-chole", "block-tap"],
  },
  {
    id: "setup-lap-splenectomy",
    title: "Laparoscopic splenectomy: case setup",
    aliases: ["splenectomy", "laparoscopic splenectomy", "ITP splenectomy"],
    summary:
      "Cytopenias, vaccines and stress steroids; platelets only after the splenic vessels are tied.",
    jaffeSection: "7.7",
    sources: ["jaffe6-7.7"],
    related: ["setup-lap-chole", "transfusion", "block-by-surgery"],
  },
  {
    id: "setup-lap-bowel-resection",
    title: "Laparoscopic or robotic bowel resection: case setup",
    aliases: [
      "colectomy",
      "laparoscopic colectomy",
      "bowel resection",
      "hemicolectomy",
      "small bowel resection",
    ],
    summary:
      "ERAS pathway, arms tucked, frequent table tilts; usually home in 1–4 days.",
    jaffeSection: "7.7",
    sources: ["jaffe6-7.7"],
    related: [
      "setup-lap-chole",
      "block-tap",
      "block-rectus-sheath",
      "block-by-surgery",
    ],
  },
  {
    id: "setup-lap-perforated-ulcer",
    title: "Laparoscopic repair of perforated peptic ulcer: case setup",
    aliases: [
      "perforated ulcer",
      "perforated peptic ulcer",
      "Graham patch",
      "omentopexy",
    ],
    summary:
      "Often in shock and volume depleted; full stomach; conversion in 10–15%.",
    jaffeSection: "7.7",
    sources: ["jaffe6-7.7"],
    related: ["setup-lap-chole", "setup-lap-appendectomy", "block-tap"],
  },
  {
    id: "setup-lap-bariatric",
    title: "Laparoscopic bariatric surgery (Roux-en-Y): case setup",
    aliases: [
      "bariatric",
      "gastric bypass",
      "sleeve gastrectomy",
      "laparoscopic sleeve gastrectomy",
      "Roux-en-Y",
      "RYGB",
      "obesity surgery",
    ],
    summary:
      "Ramped preoxygenation, lean-weight dosing, gastric tube out before stapling, OSA monitoring after.",
    jaffeSection: "7.7",
    sources: ["jaffe6-7.7", "pbw", "jaffe6-12.5"],
    related: ["lung-protective", "stop-bang", "body", "setup-lap-chole"],
  },
  {
    id: "setup-lap-adrenalectomy",
    title:
      "Laparoscopic adrenalectomy (including pheochromocytoma): case setup",
    aliases: [
      "adrenalectomy",
      "pheochromocytoma",
      "pheo",
      "Conn",
      "Cushing",
      "aldosteronoma",
    ],
    summary:
      "Know the tumor: α-blockade for pheochromocytoma, labile pressure at manipulation, hypotension after removal.",
    jaffeSection: "7.7",
    sources: ["jaffe6-7.7", "jaffe6-7.11"],
    related: ["setup-lap-chole", "drip", "transfusion"],
  },
  {
    id: "setup-thyroidectomy",
    title: "Thyroidectomy: case setup",
    aliases: [
      "thyroidectomy",
      "thyroid lobectomy",
      "goiter",
      "Graves",
      "nerve monitoring tube",
      "NIM tube",
    ],
    summary:
      "Euthyroid first; nerve-monitoring tube and no relaxant after intubation; watch for hematoma, nerve palsy and hypocalcemia.",
    jaffeSection: "7.11",
    sources: ["jaffe6-7.11"],
    related: ["mh", "failed-airway"],
  },
  {
    id: "setup-thyroglossal-cyst",
    title: "Excision of thyroglossal duct cyst (Sistrunk): case setup",
    aliases: ["thyroglossal duct cyst", "Sistrunk", "midline neck cyst"],
    summary:
      "Short midline neck case, often in children; avoid coughing at emergence.",
    jaffeSection: "7.11",
    sources: ["jaffe6-7.11"],
    related: ["setup-thyroidectomy", "pediatric"],
  },
  {
    id: "setup-parathyroidectomy",
    title: "Parathyroidectomy: case setup",
    aliases: [
      "parathyroidectomy",
      "hyperparathyroidism",
      "parathyroid adenoma",
      "MIP",
    ],
    summary:
      "Control calcium first; no calcium-containing fluids; arterial line for PTH samples; watch for hypocalcemia.",
    jaffeSection: "7.11",
    sources: ["jaffe6-7.11"],
    related: [
      "setup-thyroidectomy",
      "corrected-calcium",
      "block-cervical-plexus",
    ],
  },
  {
    id: "setup-open-adrenalectomy",
    title: "Open adrenalectomy: case setup",
    aliases: [
      "open adrenalectomy",
      "flank adrenalectomy",
      "transabdominal adrenalectomy",
    ],
    summary:
      "For large or invasive tumors: epidural option, large-bore access, blood ready; same endocrine plans as laparoscopic.",
    jaffeSection: "7.11",
    sources: ["jaffe6-7.11"],
    related: ["setup-lap-adrenalectomy", "drip", "transfusion"],
  },
  {
    id: "setup-breast-biopsy",
    title: "Breast biopsy or lumpectomy: case setup",
    aliases: [
      "lumpectomy",
      "breast biopsy",
      "wire-localized biopsy",
      "excisional biopsy",
    ],
    summary:
      "Outpatient; sedation with local or a supraglottic airway; no relaxant needed.",
    jaffeSection: "7.10",
    sources: ["jaffe6-7.10"],
    related: [
      "setup-sentinel-node",
      "setup-mastectomy",
      "block-paravertebral",
      "block-pecs-serratus",
    ],
  },
  {
    id: "setup-sentinel-node",
    title: "Sentinel node biopsy and axillary node surgery: case setup",
    aliases: [
      "sentinel lymph node biopsy",
      "SLNB",
      "axillary dissection",
      "ALND",
      "isosulfan blue",
    ],
    summary:
      "Blue dye: falsely low SpO₂ and rare anaphylaxis; often no relaxant for the axilla.",
    jaffeSection: "7.10",
    sources: ["jaffe6-7.10"],
    related: [
      "setup-breast-biopsy",
      "setup-mastectomy",
      "anaphylaxis",
      "block-pecs-serratus",
    ],
  },
  {
    id: "setup-mastectomy",
    title: "Mastectomy with or without reconstruction: case setup",
    aliases: [
      "mastectomy",
      "modified radical mastectomy",
      "simple mastectomy",
      "breast reconstruction",
      "DIEP",
      "tissue expander",
    ],
    summary:
      "Paravertebral or chest wall block; no relaxant in the axilla; cuff and IV on the other side.",
    jaffeSection: "7.10",
    sources: ["jaffe6-7.10"],
    related: [
      "block-paravertebral",
      "block-pecs-serratus",
      "block-erector-spinae",
      "block-tap",
      "apfel",
      "setup-sentinel-node",
    ],
  },
  {
    id: "setup-pancreatitis-drainage",
    title:
      "Operative drainage and debridement for necrotizing pancreatitis: case setup",
    aliases: [
      "necrosectomy",
      "pancreatic debridement",
      "infected pancreatic necrosis",
      "pancreatic abscess drainage",
    ],
    summary:
      "Septic, hypovolemic and often already intubated: RSI, large-bore access, arterial line, ICU after.",
    jaffeSection: "7.8",
    sources: ["jaffe6-7.8"],
    related: [
      "massive-transfusion",
      "corrected-calcium",
      "setup-pancreatectomy",
      "setup-whipple",
    ],
  },
  {
    id: "setup-pseudocyst-drainage",
    title: "Pancreatic pseudocyst drainage: case setup",
    aliases: [
      "cystgastrostomy",
      "cystoduodenostomy",
      "cystojejunostomy",
      "pseudocyst",
    ],
    summary:
      "Internal drainage into stomach, duodenum or a Roux loop; full-stomach risk if obstructed.",
    jaffeSection: "7.8",
    sources: ["jaffe6-7.8"],
    related: [
      "setup-pancreatitis-drainage",
      "setup-puestow",
      "block-tap",
      "ponv",
    ],
  },
  {
    id: "setup-puestow",
    title: "Longitudinal pancreaticojejunostomy (Puestow): case setup",
    aliases: [
      "Puestow",
      "pancreaticojejunostomy",
      "chronic pancreatitis surgery",
      "Frey",
      "Beger",
    ],
    summary:
      "Chronic pancreatitis with a dilated duct: opioid tolerance is the main anesthetic problem.",
    jaffeSection: "7.8",
    sources: ["jaffe6-7.8"],
    related: [
      "opioid-convert",
      "setup-whipple",
      "setup-pancreatectomy",
      "rx-ketamine-analgesic",
    ],
  },
  {
    id: "setup-pancreatectomy",
    title: "Distal, subtotal or near-total pancreatectomy: case setup",
    aliases: [
      "distal pancreatectomy",
      "subtotal pancreatectomy",
      "Child procedure",
      "near-total pancreatectomy",
      "insulinoma resection",
    ],
    summary:
      "Splenic vessels at risk; check glucose often, especially for insulinoma.",
    jaffeSection: "7.8",
    sources: ["jaffe6-7.8"],
    related: [
      "setup-lap-splenectomy",
      "setup-whipple",
      "rx-ketamine-analgesic",
      "block-tap",
    ],
  },
  {
    id: "setup-whipple",
    title: "Whipple resection (pancreaticoduodenectomy): case setup",
    aliases: [
      "Whipple",
      "pancreaticoduodenectomy",
      "PPPD",
      "pylorus-preserving Whipple",
      "total pancreatectomy",
    ],
    summary:
      "4–6 h, 500–1500 mL blood loss: arterial line, two large-bore IVs, epidural, goal-directed fluids.",
    jaffeSection: "7.8",
    sources: ["jaffe6-7.8"],
    related: [
      "massive-transfusion",
      "setup-pancreatectomy",
      "neuraxial-dose",
      "rx-ketamine-analgesic",
    ],
  },
  {
    id: "setup-laparotomy",
    title: "Exploratory or staging laparotomy (non-trauma): case setup",
    aliases: [
      "exploratory laparotomy",
      "ex lap",
      "staging laparotomy",
      "Hodgkin staging",
    ],
    summary:
      "Prior chemotherapy matters: bleomycin lungs (keep FiO₂ low), anthracycline heart, low counts.",
    jaffeSection: "7.9",
    sources: ["jaffe6-7.9"],
    related: [
      "setup-splenectomy",
      "setup-retroperitoneal-tumor",
      "neuraxial-dose",
      "block-tap",
    ],
  },
  {
    id: "setup-splenectomy",
    title: "Open splenectomy: case setup",
    aliases: [
      "splenectomy",
      "splenorrhaphy",
      "open splenectomy",
      "ITP splenectomy",
    ],
    summary:
      "Give platelets after the splenic artery is tied; vaccines; bleeding can be sudden.",
    jaffeSection: "7.9",
    sources: ["jaffe6-7.9"],
    related: [
      "setup-lap-splenectomy",
      "setup-laparotomy",
      "transfusion",
      "massive-transfusion",
    ],
  },
  {
    id: "setup-retroperitoneal-tumor",
    title: "Excision of intra-abdominal or retroperitoneal tumor: case setup",
    aliases: [
      "retroperitoneal sarcoma",
      "liposarcoma resection",
      "GIST resection",
      "tumor debulking",
    ],
    summary:
      "3–4 h, 300–1000 mL blood loss, possible great-vessel injury: arterial line, blood ready.",
    jaffeSection: "7.9",
    sources: ["jaffe6-7.9", "jaffe6-7.3"],
    related: [
      "setup-laparotomy",
      "massive-transfusion",
      "neuraxial-dose",
      "block-tap",
    ],
  },
  {
    id: "setup-subphrenic-abscess",
    title: "Open drainage of subphrenic abscess: case setup",
    aliases: ["subphrenic abscess", "subhepatic abscess", "lesser sac abscess"],
    summary:
      "Usually after recent surgery; septic, full stomach, may need lateral position.",
    jaffeSection: "7.9",
    sources: ["jaffe6-7.9", "jaffe6-7.3"],
    related: [
      "setup-laparotomy",
      "setup-pancreatitis-drainage",
      "transfusion",
      "ponv",
    ],
  },
  {
    id: "setup-inguinal-hernia",
    title: "Open inguinal hernia repair: case setup",
    aliases: [
      "inguinal herniorrhaphy",
      "Lichtenstein",
      "mesh plug",
      "Shouldice",
      "Bassini",
    ],
    summary:
      "Local, spinal or general; deep extubation to avoid straining; vagal bradycardia with traction.",
    jaffeSection: "7.9",
    sources: ["jaffe6-7.9"],
    related: [
      "setup-lap-inguinal-hernia",
      "setup-femoral-hernia",
      "neuraxial-dose",
      "block-tap",
      "block-ilioinguinal",
    ],
  },
  {
    id: "setup-femoral-hernia",
    title: "Femoral hernia repair: case setup",
    aliases: ["femoral herniorrhaphy", "McVay repair", "femoral hernia"],
    summary:
      "Higher strangulation risk: if it will not reduce, plan rapid-sequence induction.",
    jaffeSection: "7.9",
    sources: ["jaffe6-7.9"],
    related: [
      "setup-inguinal-hernia",
      "setup-lap-inguinal-hernia",
      "neuraxial-dose",
      "ponv",
    ],
  },
  {
    id: "setup-incisional-hernia",
    title: "Open incisional hernia repair: case setup",
    aliases: [
      "incisional hernia",
      "ventral hernia repair",
      "mesh hernia repair",
    ],
    summary:
      "General anesthesia with relaxation; consider an epidural for a large hernia.",
    jaffeSection: "7.9",
    sources: ["jaffe6-7.9"],
    related: [
      "setup-dehiscence",
      "block-tap",
      "block-rectus-sheath",
      "neuraxial-dose",
    ],
  },
  {
    id: "setup-dehiscence",
    title: "Repair of abdominal wound dehiscence: case setup",
    aliases: [
      "wound dehiscence",
      "fascial dehiscence",
      "burst abdomen",
      "evisceration",
    ],
    summary:
      "Malnourished, often septic or with ascites; general anesthesia with full relaxation.",
    jaffeSection: "7.9",
    sources: ["jaffe6-7.9"],
    related: [
      "setup-incisional-hernia",
      "setup-laparotomy",
      "block-tap",
      "ponv",
    ],
  },
  {
    id: "setup-kidney-transplant",
    title: "Kidney transplantation (deceased or living donor): case setup",
    aliases: [
      "renal transplant",
      "kidney transplant",
      "deceased donor kidney",
      "living donor kidney recipient",
    ],
    summary:
      "Rapid sequence (sux only if K⁺ < 5.5), CVP 10–15 before reperfusion, guard the fistula, no bucking.",
    jaffeSection: "7.12",
    sources: ["jaffe6-7.12"],
    related: [
      "setup-kidney-pancreas-transplant",
      "setup-donor-nephrectomy",
      "electrolytes",
      "reversal",
    ],
  },
  {
    id: "setup-kidney-pancreas-transplant",
    title: "Simultaneous pancreas-kidney transplantation: case setup",
    aliases: [
      "SPK",
      "pancreas transplant",
      "kidney-pancreas transplant",
      "PAK",
    ],
    summary:
      "Brittle diabetics with CAD and gastroparesis: glucose every 10–30 min, keep it under 300 but not under 150 before reperfusion.",
    jaffeSection: "7.12",
    sources: ["jaffe6-7.12"],
    related: [
      "setup-kidney-transplant",
      "setup-pancreatectomy",
      "electrolytes",
      "reversal",
    ],
  },
  {
    id: "setup-donor-nephrectomy",
    title: "Living-donor nephrectomy (laparoscopic or open): case setup",
    aliases: [
      "donor nephrectomy",
      "laparoscopic donor nephrectomy",
      "hand-assisted nephrectomy",
      "live kidney donor",
    ],
    summary:
      "Healthy donor: keep urine output ≥ 1.5 mL/kg/h, normocapnia, pneumoperitoneum < 15 mm Hg.",
    jaffeSection: "7.12",
    sources: ["jaffe6-7.12"],
    related: [
      "setup-kidney-transplant",
      "setup-graft-nephrectomy",
      "setup-lap-adrenalectomy",
      "ponv",
    ],
  },
  {
    id: "setup-graft-nephrectomy",
    title: "Transplant (graft) nephrectomy: case setup",
    aliases: [
      "transplant nephrectomy",
      "allograft nephrectomy",
      "graft nephrectomy",
    ],
    summary:
      "Back on dialysis, friable graft: large-bore access, blood available, stress-dose steroids if on them.",
    jaffeSection: "7.12",
    sources: ["jaffe6-7.12"],
    related: [
      "setup-kidney-transplant",
      "transfusion",
      "electrolytes",
      "massive-transfusion",
    ],
  },
  {
    id: "setup-liver-transplant",
    title: "Liver transplantation: case setup",
    aliases: [
      "orthotopic liver transplant",
      "OLT",
      "OLTx",
      "piggyback liver transplant",
      "venovenous bypass",
    ],
    summary:
      "Three phases; before unclamping: normal pH and ionized Ca²⁺, K⁺ < 4.5, epinephrine, CaCl₂ and bicarbonate drawn up.",
    jaffeSection: "7.12",
    sources: ["jaffe6-7.12"],
    related: [
      "massive-transfusion",
      "mtp-tally",
      "teg-liver",
      "corrected-calcium",
      "setup-donor-hepatectomy",
    ],
  },
  {
    id: "setup-donor-hepatectomy",
    title: "Living liver donor hepatectomy: case setup",
    aliases: [
      "living donor liver",
      "donor hepatectomy",
      "right lobe donor",
      "left lateral segmentectomy donor",
    ],
    summary:
      "Healthy donor, inflow kept open during transection: blood ready, low CVP, heparin before division.",
    jaffeSection: "7.12",
    sources: ["jaffe6-7.12", "jaffe6-7.5"],
    related: [
      "setup-liver-transplant",
      "transfusion",
      "block-tap",
      "neuraxial-dose",
    ],
  },
  {
    id: "setup-organ-procurement",
    title: "Multiorgan procurement (brain-dead donor): case setup",
    aliases: [
      "organ procurement",
      "organ donor",
      "brain-dead donor",
      "DCD",
      "donation after circulatory death",
    ],
    summary:
      "Treat as a live patient until cross-clamp: MAP > 70, UO > 1 mL/kg/h, relaxant for reflexes; FiO₂ < 40% if lungs are taken.",
    jaffeSection: "7.12",
    sources: ["jaffe6-7.12"],
    related: [
      "lung-protective",
      "massive-transfusion",
      "electrolytes",
      "setup-liver-transplant",
    ],
  },
  {
    id: "setup-trauma-airway",
    title: "Trauma airway and cricothyrotomy: case setup",
    aliases: [
      "trauma airway",
      "cricothyrotomy",
      "surgical airway",
      "ATLS primary survey",
      "in-line stabilization",
    ],
    summary:
      "RSI with in-line stabilization and three people; cric kit open; no chin lift; blind nasal only in narrow cases.",
    jaffeSection: "7.13",
    sources: ["jaffe6-7.13"],
    related: [
      "failed-airway",
      "airway",
      "setup-neck-trauma",
      "setup-pediatric-trauma-access",
    ],
  },
  {
    id: "setup-chest-tube",
    title: "Emergency tube thoracostomy: case setup",
    aliases: [
      "chest tube",
      "tube thoracostomy",
      "needle decompression",
      "tension pneumothorax",
      "hemothorax",
    ],
    summary:
      "Tension pneumothorax: decompress first (2nd space, midclavicular), x-ray later; 28–36 Fr for blood.",
    jaffeSection: "7.13",
    sources: ["jaffe6-7.13"],
    related: [
      "setup-trauma-airway",
      "setup-ed-thoracotomy",
      "massive-transfusion",
      "lidocaine",
    ],
  },
  {
    id: "setup-ed-thoracotomy",
    title: "Emergency department resuscitative thoracotomy: case setup",
    aliases: [
      "ED thoracotomy",
      "resuscitative thoracotomy",
      "clamshell",
      "aortic cross-clamp",
    ],
    summary:
      "Only for loss of signs of life shortly before or in the ED; secure the airway first; no anesthetic usually.",
    jaffeSection: "7.13",
    sources: ["jaffe6-7.13"],
    related: [
      "arrest",
      "massive-transfusion",
      "setup-cardiac-trauma",
      "setup-chest-tube",
    ],
  },
  {
    id: "setup-neck-trauma",
    title: "Exploration for penetrating neck trauma: case setup",
    aliases: [
      "neck trauma",
      "penetrating neck injury",
      "zone II neck exploration",
      "carotid injury",
    ],
    summary:
      "Distorted airway and hematoma: surgical airway kit open before induction; no blind techniques; keep BP low-normal.",
    jaffeSection: "7.13",
    sources: ["jaffe6-7.13"],
    related: [
      "setup-trauma-airway",
      "failed-airway",
      "setup-great-vessel-injury",
      "airway",
    ],
  },
  {
    id: "setup-cardiac-trauma",
    title:
      "Cardiac injury: pericardial window, release of tamponade, laceration repair: case setup",
    aliases: [
      "cardiac tamponade",
      "pericardial window",
      "cardiac laceration",
      "stab wound to the heart",
      "blunt cardiac injury",
    ],
    summary:
      "Keep spontaneous breathing until the chest is open if you can; volume, preload, rate and SVR up; blood in the room.",
    jaffeSection: "7.13",
    sources: ["jaffe6-7.13"],
    related: [
      "setup-ed-thoracotomy",
      "massive-transfusion",
      "corrected-calcium",
      "setup-great-vessel-injury",
    ],
  },
  {
    id: "setup-great-vessel-injury",
    title: "Repair of thoracic great-vessel injury: case setup",
    aliases: [
      "aortic transection",
      "blunt aortic injury",
      "great vessel injury",
      "subclavian artery injury",
      "TEVAR trauma",
    ],
    summary:
      "Isthmus tears: clamp under 30 min, vasodilator for clamping, volume before unclamping; avoid fluid overload of contused lungs.",
    jaffeSection: "7.13",
    sources: ["jaffe6-7.13"],
    related: [
      "massive-transfusion",
      "setup-cardiac-trauma",
      "setup-tracheobronchial-injury",
      "mtp-tally",
    ],
  },
  {
    id: "setup-tracheobronchial-injury",
    title: "Trauma lung resection and tracheobronchial repair: case setup",
    aliases: [
      "tracheobronchial injury",
      "bronchial rupture",
      "trauma pneumonectomy",
      "trauma lobectomy",
      "tractotomy",
    ],
    summary:
      "Bronchoscope first; tube beyond the tear or lung isolation; jet ventilation ready; no PEEP after resection.",
    jaffeSection: "7.13",
    sources: ["jaffe6-7.13"],
    related: [
      "lung-protective",
      "setup-great-vessel-injury",
      "setup-chest-tube",
      "setup-trauma-airway",
    ],
  },
  {
    id: "setup-damage-control-laparotomy",
    title: "Damage control laparotomy: case setup",
    aliases: [
      "damage control",
      "trauma laparotomy",
      "abdominal packing",
      "open abdomen",
      "lethal triad",
    ],
    summary:
      "Stop bleeding and spillage, pack, close temporarily; fight hypothermia, acidosis and coagulopathy.",
    jaffeSection: "7.13",
    sources: ["jaffe6-7.13"],
    related: [
      "massive-transfusion",
      "mtp-tally",
      "setup-liver-spleen-trauma",
      "setup-abdominal-vascular-trauma",
    ],
  },
  {
    id: "setup-liver-spleen-trauma",
    title: "Laparotomy for liver or spleen injury: case setup",
    aliases: [
      "liver laceration",
      "splenic injury",
      "trauma splenectomy",
      "Pringle maneuver",
      "perihepatic packing",
    ],
    summary:
      "Expect collapse on opening; 2–10 L blood loss; the surgeon may need to pause for you to catch up.",
    jaffeSection: "7.13",
    sources: ["jaffe6-7.13"],
    related: [
      "setup-damage-control-laparotomy",
      "setup-splenectomy",
      "massive-transfusion",
      "mtp-tally",
    ],
  },
  {
    id: "setup-abdominal-vascular-trauma",
    title: "Abdominal vascular injury repair (and REBOA): case setup",
    aliases: [
      "abdominal vascular injury",
      "aortic injury",
      "IVC injury",
      "REBOA",
      "iliac injury",
    ],
    summary:
      "IVs above the diaphragm, 5–10 L blood loss, bicarbonate after long aortic clamping, leg fasciotomies after IVC ligation.",
    jaffeSection: "7.13",
    sources: ["jaffe6-7.13"],
    related: [
      "massive-transfusion",
      "setup-damage-control-laparotomy",
      "mtp-tally",
      "corrected-calcium",
    ],
  },
  {
    id: "setup-pediatric-trauma-access",
    title: "Pediatric trauma: airway and vascular access: case setup",
    aliases: [
      "pediatric trauma",
      "intraosseous access",
      "needle cricothyrotomy child",
      "saphenous cutdown",
      "Broselow",
    ],
    summary:
      "Heart rate is the best shock sign; IO if no IV in 2 min; 20 mL/kg boluses then blood 10 mL/kg.",
    jaffeSection: "7.13",
    sources: ["jaffe6-7.13"],
    related: [
      "peds-fluids",
      "pediatric",
      "setup-trauma-airway",
      "massive-transfusion",
    ],
  },
  {
    id: "setup-duodenotomy",
    title: "Duodenotomy: case setup",
    aliases: [
      "duodenotomy",
      "bleeding duodenal ulcer",
      "ampullary procedure",
      "sphincteroplasty",
    ],
    summary:
      "Often a bleeding ulcer: aspiration of blood, hypovolemia, rapid sequence after volume.",
    jaffeSection: "7.3",
    sources: ["jaffe6-7.3", "jaffe6-7.2"],
    related: [
      "setup-lap-perforated-ulcer",
      "transfusion",
      "setup-small-bowel-resection",
      "ponv",
    ],
  },
  {
    id: "setup-open-appendectomy",
    title: "Open appendectomy: case setup",
    aliases: ["open appendectomy", "McBurney incision", "appendicitis open"],
    summary:
      "Healthy but full stomach: hydrate, rapid sequence, extubate awake.",
    jaffeSection: "7.3",
    sources: ["jaffe6-7.3"],
    related: [
      "setup-lap-appendectomy",
      "setup-meckel-diverticulum",
      "block-tap",
      "ponv",
    ],
  },
  {
    id: "setup-meckel-diverticulum",
    title: "Excision of Meckel diverticulum: case setup",
    aliases: ["Meckel diverticulum", "Meckel's diverticulectomy"],
    summary:
      "Young patient, possible bleeding or obstruction: full-stomach precautions.",
    jaffeSection: "7.3",
    sources: ["jaffe6-7.3"],
    related: [
      "setup-open-appendectomy",
      "setup-small-bowel-resection",
      "block-tap",
      "ponv",
    ],
  },
  {
    id: "setup-enterostomy",
    title: "Enterostomy, feeding jejunostomy or ileostomy: case setup",
    aliases: [
      "feeding jejunostomy",
      "Witzel jejunostomy",
      "ileostomy",
      "Brooke ileostomy",
      "enterostomy",
    ],
    summary:
      "Frail, aspiration-prone patients: consider rapid sequence; extubate with reflexes back.",
    jaffeSection: "7.3",
    sources: ["jaffe6-7.3"],
    related: [
      "setup-continent-ileostomy",
      "setup-small-bowel-resection",
      "ponv",
      "block-tap",
    ],
  },
  {
    id: "setup-continent-ileostomy",
    title: "Continent ileostomy (Kock or Barnett pouch): case setup",
    aliases: ["Kock pouch", "continent ileostomy", "Barnett pouch"],
    summary:
      "3–4 h, 200–300 mL blood loss in IBD or polyposis patients; ostomy anesthetic plan.",
    jaffeSection: "7.3",
    sources: ["jaffe6-7.3"],
    related: [
      "setup-enterostomy",
      "setup-small-bowel-resection",
      "neuraxial-dose",
      "ponv",
    ],
  },
  {
    id: "setup-small-bowel-resection",
    title: "Open small-bowel resection with anastomosis: case setup",
    aliases: [
      "small bowel resection",
      "SBR",
      "bowel obstruction surgery",
      "ischemic bowel",
    ],
    summary:
      "Obstruction or ischemia: rapid sequence, NG decompression, fluids 10–15 mL/kg/h.",
    jaffeSection: "7.3",
    sources: ["jaffe6-7.3"],
    related: [
      "setup-lap-bowel-resection",
      "setup-enterolysis",
      "massive-transfusion",
      "neuraxial-dose",
    ],
  },
  {
    id: "setup-enterolysis",
    title: "Enterolysis (lysis of adhesions): case setup",
    aliases: [
      "adhesiolysis",
      "lysis of adhesions",
      "enterolysis",
      "adhesive small bowel obstruction",
    ],
    summary:
      "Distended bowel, full stomach; 1–4 h with up to 500 mL blood loss.",
    jaffeSection: "7.3",
    sources: ["jaffe6-7.3"],
    related: [
      "setup-small-bowel-resection",
      "setup-enteric-fistula",
      "neuraxial-dose",
      "block-tap",
    ],
  },
  {
    id: "setup-enteric-fistula",
    title: "Closure of enteric fistula: case setup",
    aliases: [
      "enterocutaneous fistula",
      "enterovesical fistula",
      "fistula takedown",
      "enteric fistula",
    ],
    summary:
      "Malnourished (30%) patients after weeks of TPN; long case; ileus 60–70% afterwards.",
    jaffeSection: "7.3",
    sources: ["jaffe6-7.3"],
    related: [
      "setup-small-bowel-resection",
      "setup-enterolysis",
      "setup-subphrenic-abscess",
      "neuraxial-dose",
    ],
  },
  {
    id: "setup-gastrectomy",
    title: "Open total or partial gastrectomy: case setup",
    aliases: [
      "gastrectomy",
      "total gastrectomy",
      "subtotal gastrectomy",
      "Billroth II",
      "gastric cancer resection",
    ],
    summary:
      "Malnourished cancer patients; pull the gastric tube back before stapling; bleeding from short gastrics.",
    jaffeSection: "7.2",
    sources: ["jaffe6-7.2"],
    related: [
      "setup-duodenotomy",
      "setup-perforated-ulcer-open",
      "neuraxial-dose",
      "block-tap",
    ],
  },
  {
    id: "setup-perforated-ulcer-open",
    title: "Open repair of perforated gastric or duodenal ulcer: case setup",
    aliases: [
      "Graham patch",
      "omental patch",
      "perforated ulcer open",
      "peritonitis",
    ],
    summary:
      "Peritonitis and a full stomach: resuscitate, rapid sequence, relaxation for closure.",
    jaffeSection: "7.2",
    sources: ["jaffe6-7.2"],
    related: [
      "setup-lap-perforated-ulcer",
      "setup-gastrectomy",
      "setup-duodenotomy",
      "ponv",
    ],
  },
  {
    id: "setup-open-bariatric",
    title: "Open bariatric surgery (gastric bypass or sleeve): case setup",
    aliases: [
      "open gastric bypass",
      "open sleeve gastrectomy",
      "open bariatric",
      "duodenal switch",
    ],
    summary:
      "Ramp, RSI with propofol by lean weight and sux by total weight, avoid Trendelenburg, recover sitting up.",
    jaffeSection: "7.2",
    sources: ["jaffe6-7.2"],
    related: [
      "setup-lap-bariatric",
      "lung-protective",
      "stop-bang",
      "neuraxial-dose",
    ],
  },
  {
    id: "setup-gastrostomy",
    title: "Gastrostomy (open Stamm or Janeway, or PEG): case setup",
    aliases: [
      "PEG",
      "percutaneous endoscopic gastrostomy",
      "Stamm gastrostomy",
      "Janeway gastrostomy",
      "G-tube",
    ],
    summary:
      "Often neurologically impaired with poor airway reflexes: PEG under MAC, open under general with RSI considered.",
    jaffeSection: "7.2",
    sources: ["jaffe6-7.2", "jaffe6-7.3"],
    related: [
      "setup-enterostomy",
      "setup-breast-biopsy",
      "setup-gastrectomy",
      "ponv",
    ],
  },
  {
    id: "setup-proctocolectomy",
    title:
      "Total proctocolectomy or restorative proctocolectomy (IPAA): case setup",
    aliases: [
      "proctocolectomy",
      "IPAA",
      "ileal pouch anal anastomosis",
      "J-pouch",
      "total colectomy ulcerative colitis",
    ],
    summary:
      "Steroid- and biologic-treated IBD patients; 3–5 h in lithotomy; presacral bleeding can be massive.",
    jaffeSection: "7.4",
    sources: ["jaffe6-7.4"],
    related: [
      "setup-colectomy",
      "setup-continent-ileostomy",
      "setup-lap-bowel-resection",
      "neuraxial-dose",
    ],
  },
  {
    id: "setup-colectomy",
    title: "Open or laparoscopic segmental colectomy: case setup",
    aliases: [
      "colectomy",
      "hemicolectomy",
      "sigmoid colectomy",
      "Hartmann procedure",
      "low anterior resection",
    ],
    summary:
      "Elective ERAS case or septic emergency; rapid sequence for obstruction; spleen and ureter at risk.",
    jaffeSection: "7.4",
    sources: ["jaffe6-7.4"],
    related: [
      "setup-lap-bowel-resection",
      "setup-proctocolectomy",
      "setup-stoma-closure",
      "block-tap",
    ],
  },
  {
    id: "setup-stoma-closure",
    title: "Stoma closure or parastomal hernia repair: case setup",
    aliases: [
      "ileostomy reversal",
      "colostomy reversal",
      "Hartmann reversal",
      "loop ileostomy closure",
      "parastomal hernia",
    ],
    summary:
      "Loop closure is short and minor; end-colostomy reversal is a reoperative pelvic case, often with ureteral stents.",
    jaffeSection: "7.4",
    sources: ["jaffe6-7.4"],
    related: [
      "setup-colectomy",
      "setup-enterostomy",
      "setup-incisional-hernia",
      "block-tap",
    ],
  },
  {
    id: "setup-rectal-prolapse",
    title: "Rectal prolapse repair (rectopexy or perineal): case setup",
    aliases: [
      "rectopexy",
      "Altemeier",
      "Delorme",
      "perineal rectosigmoidectomy",
      "rectal prolapse",
    ],
    summary:
      "Abdominal rectopexy for fit patients; perineal repair prone, under general, spinal or MAC for frail ones.",
    jaffeSection: "7.4",
    sources: ["jaffe6-7.4"],
    related: [
      "setup-fecal-incontinence",
      "setup-colectomy",
      "neuraxial-dose",
      "setup-hemorrhoidectomy",
    ],
  },
  {
    id: "setup-transanal-excision",
    title:
      "Transanal excision, TEM/TAMIS and transsacral rectal resection: case setup",
    aliases: [
      "transanal excision",
      "TEM",
      "TAMIS",
      "Kraske",
      "York-Mason",
      "rectal polyp excision",
    ],
    summary:
      "Position follows the lesion (prone, lithotomy or lateral); CO₂ insufflation of the rectum for TEM/TAMIS.",
    jaffeSection: "7.4",
    sources: ["jaffe6-7.4"],
    related: [
      "setup-rectal-prolapse",
      "setup-anal-fistula",
      "neuraxial-dose",
      "ponv",
    ],
  },
  {
    id: "setup-anal-fistula",
    title: "Anal fistula surgery (fistulotomy, seton, plug, LIFT): case setup",
    aliases: [
      "fistula in ano",
      "fistulotomy",
      "seton",
      "LIFT procedure",
      "perianal abscess",
    ],
    summary:
      "Often MAC with a perianal block; general or spinal when the tract is deep or unknown.",
    jaffeSection: "7.4",
    sources: ["jaffe6-7.4"],
    related: [
      "setup-hemorrhoidectomy",
      "setup-transanal-excision",
      "neuraxial-dose",
      "ponv",
    ],
  },
  {
    id: "setup-hemorrhoidectomy",
    title: "Hemorrhoidectomy or stapled hemorrhoidopexy: case setup",
    aliases: [
      "hemorrhoidectomy",
      "stapled hemorrhoidopexy",
      "PPH",
      "THD",
      "hemorrhoidal dearterialization",
    ],
    summary:
      "Very painful (score 9); urinary retention 15–30%: keep IV fluids modest.",
    jaffeSection: "7.4",
    sources: ["jaffe6-7.4"],
    related: [
      "setup-anal-fistula",
      "setup-rectal-prolapse",
      "neuraxial-dose",
      "ponv",
    ],
  },
  {
    id: "setup-fecal-incontinence",
    title:
      "Operations for fecal incontinence (sphincteroplasty, Parks, Thiersch): case setup",
    aliases: [
      "sphincteroplasty",
      "overlapping sphincteroplasty",
      "Parks postanal repair",
      "Thiersch",
    ],
    summary:
      "Prone jackknife after bowel prep; urinary catheter; mostly women with obstetric injury or neuropathy.",
    jaffeSection: "7.4",
    sources: ["jaffe6-7.4"],
    related: [
      "setup-rectal-prolapse",
      "setup-hemorrhoidectomy",
      "neuraxial-dose",
      "ponv",
    ],
  },
  {
    id: "setup-hepatic-resection",
    title: "Open hepatic resection: case setup",
    aliases: [
      "hepatectomy",
      "liver resection",
      "right hepatectomy",
      "segmentectomy",
      "Pringle maneuver",
    ],
    summary:
      "Blood loss is the main predictor of outcome: low CVP, blood ahead, no cell saver with cancer.",
    jaffeSection: "7.5",
    sources: ["jaffe6-7.5"],
    // S-030: the transfusion tool (expected rise after red cells) is listed because the setup's own source asks for
    // red cells ahead of the case: Jaffe, Anesthesiologist's Manual of Surgical Procedures 6e, section 7.5 (Hepatic
    // Surgery; sources.ts "jaffe6-7.5"): type and cross 2-4 U PRBC, at least 2 U PRBC in the room, massive
    // hemorrhage within minutes. The tool's own arithmetic is cited on the tool (Morgan & Mikhail 7e ch 51).
    related: [
      "setup-donor-hepatectomy",
      "massive-transfusion",
      "transfusion",
      "block-tap",
      "hepatic-labs",
    ],
  },
  {
    id: "setup-hepatorrhaphy",
    title: "Hepatorrhaphy for liver laceration: case setup",
    aliases: [
      "hepatorrhaphy",
      "liver laceration repair",
      "perihepatic packing",
    ],
    summary:
      "Trauma: rapid sequence, blood running, warm the patient to prevent coagulopathy.",
    jaffeSection: "7.5",
    sources: ["jaffe6-7.5"],
    related: [
      "setup-liver-spleen-trauma",
      "massive-transfusion",
      "mtp-tally",
      "setup-damage-control-laparotomy",
    ],
  },
  {
    id: "setup-open-cholecystectomy",
    title: "Open cholecystectomy and common bile duct exploration: case setup",
    aliases: [
      "open cholecystectomy",
      "common bile duct exploration",
      "choledochotomy",
      "converted lap chole",
    ],
    summary:
      "Often a conversion or a sick patient; rapid sequence if at risk; cholangiogram may need spasm management.",
    jaffeSection: "7.6",
    sources: ["jaffe6-7.6"],
    related: ["setup-lap-chole", "setup-biliary-drainage", "block-tap", "ponv"],
  },
  {
    id: "setup-biliary-drainage",
    title:
      "Biliary drainage procedures (hepaticojejunostomy, bypass, sphincteroplasty): case setup",
    aliases: [
      "hepaticojejunostomy",
      "choledochojejunostomy",
      "cholecystojejunostomy",
      "transduodenal sphincteroplasty",
      "bile duct injury repair",
    ],
    summary:
      "Jaundiced, malnourished, stented patients: bacteremia when stents are handled; vitamin K.",
    jaffeSection: "7.6",
    sources: ["jaffe6-7.6"],
    related: [
      "setup-open-cholecystectomy",
      "setup-bile-duct-tumor",
      "setup-whipple",
      "block-tap",
    ],
  },
  {
    id: "setup-bile-duct-tumor",
    title: "Excision of bile duct tumor (cholangiocarcinoma): case setup",
    aliases: [
      "cholangiocarcinoma",
      "Klatskin tumor",
      "hilar cholangiocarcinoma",
      "bile duct resection",
    ],
    summary:
      "3–8 h, 500–5000 mL if liver resection or portal hypertension: arterial line, large-bore access, ICU.",
    jaffeSection: "7.6",
    sources: ["jaffe6-7.6"],
    related: [
      "setup-hepatic-resection",
      "setup-whipple",
      "setup-biliary-drainage",
      "massive-transfusion",
    ],
  },
  {
    id: "setup-choledochal-cyst",
    title: "Choledochal cyst excision: case setup",
    aliases: ["choledochal cyst", "biliary cyst excision", "Caroli disease"],
    summary:
      "Children or adults; excision to the hepatic bifurcation with Roux-en-Y; reoperations bleed more.",
    jaffeSection: "7.6",
    sources: ["jaffe6-7.6", "jaffe6-12.5"],
    related: [
      "setup-biliary-drainage",
      "setup-open-cholecystectomy",
      "pediatric",
      "block-tap",
      "setup-kasai",
    ],
  },
  {
    id: "setup-esophagostomy",
    title: "Cervical esophagostomy: case setup",
    aliases: ["esophagostomy", "spit fistula", "cervical esophagostomy"],
    summary:
      "Short neck case, but these patients have perforations or obstruction: rapid sequence.",
    jaffeSection: "7.1",
    sources: ["jaffe6-7.1"],
    related: [
      "setup-esophageal-perforation",
      "setup-esophagectomy",
      "setup-trauma-airway",
      "ponv",
    ],
  },
  {
    id: "setup-esophageal-diverticulum",
    title: "Esophageal diverticulectomy (Zenker or epiphrenic): case setup",
    aliases: [
      "Zenker diverticulum",
      "Zenker diverticulectomy",
      "cricopharyngeal myotomy",
      "epiphrenic diverticulum",
      "Dohlman",
    ],
    summary:
      "Pouch full of food: aspiration risk at induction; neck case supine, epiphrenic by left thoracotomy.",
    jaffeSection: "7.1",
    sources: ["jaffe6-7.1"],
    related: [
      "setup-esophagomyotomy",
      "setup-lap-fundoplication",
      "setup-esophagostomy",
      "lung-protective",
    ],
  },
  {
    id: "setup-esophageal-perforation",
    title: "Repair or drainage of esophageal perforation: case setup",
    aliases: [
      "esophageal perforation",
      "Boerhaave",
      "esophageal rupture",
      "mediastinitis",
    ],
    summary:
      "Septic and emergent: rapid sequence, lung isolation for thoracotomy, piperacillin-tazobactam.",
    jaffeSection: "7.1",
    sources: ["jaffe6-7.1"],
    related: [
      "setup-esophagostomy",
      "setup-esophagectomy",
      "setup-chest-tube",
      "lung-protective",
    ],
  },
  {
    id: "setup-esophagomyotomy",
    title: "Esophagomyotomy for achalasia (open or thoracoscopic): case setup",
    aliases: [
      "esophagomyotomy",
      "Heller myotomy open",
      "achalasia surgery",
      "POEM",
    ],
    summary:
      "Dilated esophagus full of food: rapid sequence; the thoracic approach compresses the heart.",
    jaffeSection: "7.1",
    sources: ["jaffe6-7.1"],
    related: [
      "setup-lap-heller",
      "setup-esophageal-diverticulum",
      "lung-protective",
      "neuraxial-dose",
    ],
  },
  {
    id: "setup-open-fundoplication",
    title:
      "Open or transthoracic fundoplication (Nissen, Toupet, Belsey): case setup",
    aliases: [
      "Nissen fundoplication open",
      "open Nissen",
      "open fundoplication",
      "transthoracic fundoplication",
      "Belsey Mark IV",
      "Hill repair",
      "paraesophageal hernia repair open",
      "Collis gastroplasty",
    ],
    summary:
      "Reflux and hiatal hernia: rapid sequence; Belsey through the left chest needs lung isolation.",
    jaffeSection: "7.1",
    sources: ["jaffe6-7.1"],
    related: [
      "setup-lap-fundoplication",
      "setup-esophagomyotomy",
      "lung-protective",
      "ponv",
    ],
  },
  {
    id: "setup-esophagectomy",
    title:
      "Esophagectomy (Ivor Lewis, transhiatal, three-field) and colon interposition: case setup",
    aliases: [
      "esophagectomy",
      "Ivor Lewis",
      "transhiatal esophagectomy",
      "McKeown",
      "MIE",
      "colon interposition",
    ],
    summary:
      "Long, wet case: epidural, DLT for the chest part, goal-directed fluids, protect the anastomosis with pressure.",
    jaffeSection: "7.1",
    sources: ["jaffe6-7.1"],
    related: [
      "lung-protective",
      "neuraxial-dose",
      "setup-esophageal-perforation",
      "massive-transfusion",
    ],
  },
  {
    id: "setup-aneurysm-clipping",
    title: "Craniotomy for intracranial aneurysm clipping: case setup",
    aliases: [
      "aneurysm clipping",
      "SAH craniotomy",
      "pterional craniotomy",
      "temporary clipping",
      "Hunt-Hess",
    ],
    summary:
      "Smooth induction, arterial line first; MAP ~80% for exposure, ~120% during temporary clips; adenosine and carotid compression for rupture.",
    jaffeSection: "1.1",
    sources: ["jaffe6-1.1"],
    related: [
      "setup-giant-aneurysm",
      "setup-cerebral-embolectomy",
      "setup-avm-resection",
      "cerebral-perfusion",
    ],
  },
  {
    id: "setup-giant-aneurysm",
    title:
      "Giant aneurysm under deep hypothermic circulatory arrest: case setup",
    aliases: [
      "giant aneurysm",
      "deep hypothermic circulatory arrest",
      "DHCA aneurysm",
      "fem-fem bypass aneurysm",
    ],
    summary:
      "Fem-fem bypass to ~18°C, arrest up to 45 min; heparin 300 U/kg; 6 U cross-matched; ICU intubated.",
    jaffeSection: "1.1",
    sources: ["jaffe6-1.1"],
    related: [
      "setup-aneurysm-clipping",
      "massive-transfusion",
      "corrected-calcium",
      "cerebral-perfusion",
    ],
  },
  {
    id: "setup-cerebral-embolectomy",
    title: "Craniotomy for cerebral embolectomy: case setup",
    aliases: ["cerebral embolectomy", "open embolectomy", "MCA embolectomy"],
    summary:
      "Rare, urgent; keep MAP 80–100 and 90–110 during temporary occlusion; anesthesia as for aneurysm clipping.",
    jaffeSection: "1.1",
    sources: ["jaffe6-1.1"],
    related: [
      "setup-aneurysm-clipping",
      "setup-ec-ic-bypass",
      "cerebral-perfusion",
      "anticoag",
    ],
  },
  {
    id: "setup-avm-resection",
    title: "Craniotomy for AVM or vascular malformation resection: case setup",
    aliases: [
      "AVM resection",
      "arteriovenous malformation",
      "cavernous malformation",
      "cavernoma resection",
    ],
    summary:
      "Blood loss up to 3000 mL; MAP ≤20% below normal during resection; avoid hypertension after (hyperemia).",
    jaffeSection: "1.1",
    sources: ["jaffe6-1.1"],
    related: [
      "setup-aneurysm-clipping",
      "massive-transfusion",
      "cerebral-perfusion",
      "setup-ec-ic-bypass",
    ],
  },
  {
    id: "setup-ec-ic-bypass",
    title:
      "Extracranial-intracranial bypass (STA-MCA) and indirect revascularization: case setup",
    aliases: [
      "EC-IC bypass",
      "STA-MCA bypass",
      "moyamoya surgery",
      "EDAS",
      "cerebral revascularization",
    ],
    summary:
      "Keep pressure up and PaCO₂ about 40; burst suppression before the cross-clamp; no scalp block.",
    jaffeSection: "1.1",
    sources: ["jaffe6-1.1"],
    related: [
      "setup-cerebral-embolectomy",
      "setup-aneurysm-clipping",
      "cerebral-perfusion",
      "anticoag",
    ],
  },
  {
    id: "setup-craniotomy-tumor",
    title: "Craniotomy for brain tumor: case setup",
    aliases: [
      "craniotomy for tumor",
      "brain tumor resection",
      "glioblastoma resection",
      "meningioma resection",
      "posterior fossa craniotomy",
    ],
    summary:
      "Avoid ICP spikes at intubation; brain relaxation on request; tight BP at emergence; extubate for an early neuro exam.",
    jaffeSection: "1.1",
    sources: ["jaffe6-1.1"],
    related: [
      "setup-awake-craniotomy",
      "setup-skull-tumor",
      "cerebral-perfusion",
      "setup-avm-resection",
    ],
  },
  {
    id: "setup-awake-craniotomy",
    title: "Awake craniotomy for eloquent-cortex mapping: case setup",
    aliases: [
      "awake craniotomy",
      "speech mapping",
      "asleep-awake",
      "cortical mapping",
    ],
    summary:
      "Dexmedetomidine 1 mcg/kg load then 0.2–0.7 mcg/kg/h, scalp blocks, stop sedation for mapping; iced saline and propofol for seizures.",
    jaffeSection: "1.1",
    sources: ["jaffe6-1.1"],
    related: [
      "setup-craniotomy-tumor",
      "cerebral-perfusion",
      "setup-avm-resection",
      "ponv",
    ],
  },
  {
    id: "setup-skull-tumor",
    title: "Craniotomy or craniectomy for skull tumor: case setup",
    aliases: ["skull tumor", "cranioplasty", "calvarial tumor", "chordoma"],
    summary:
      "Like a tumor craniotomy but ICP is rarely an issue; venous sinus injury can bleed massively.",
    jaffeSection: "1.1",
    sources: ["jaffe6-1.1"],
    related: [
      "setup-craniotomy-tumor",
      "massive-transfusion",
      "cerebral-perfusion",
      "ponv",
    ],
  },
  {
    id: "setup-trauma-craniotomy",
    title:
      "Craniotomy for head trauma (hematoma, decompressive craniectomy): case setup",
    aliases: [
      "trauma craniotomy",
      "epidural hematoma",
      "subdural hematoma evacuation",
      "decompressive hemicraniectomy",
      "TBI craniotomy",
    ],
    summary:
      "Time matters; no hypotension (SBP ≥100–110), CPP ~70; rapid sequence with C-spine care; usually stays intubated.",
    jaffeSection: "1.1",
    sources: ["jaffe6-1.1", "jaffe6-7.13"],
    related: [
      "setup-trauma-airway",
      "cerebral-perfusion",
      "massive-transfusion",
      "setup-craniotomy-tumor",
    ],
  },
  {
    id: "setup-microvascular-decompression",
    title: "Microvascular decompression of a cranial nerve: case setup",
    aliases: [
      "MVD",
      "microvascular decompression",
      "trigeminal neuralgia surgery",
      "hemifacial spasm surgery",
      "Jannetta",
    ],
    summary:
      "Avoid the facial trigger zones with the mask; ICP is normal but the surgeon needs a slack brain; PONV is common.",
    jaffeSection: "1.1",
    sources: ["jaffe6-1.1"],
    related: [
      "setup-craniotomy-tumor",
      "ponv",
      "setup-chiari-decompression",
      "cerebral-perfusion",
    ],
  },
  {
    id: "setup-csf-leak-repair",
    title: "Bifrontal craniotomy or endoscopic repair of CSF leak: case setup",
    aliases: [
      "CSF leak repair",
      "CSF rhinorrhea repair",
      "anterior skull base repair",
      "encephalocele repair",
    ],
    summary:
      "No positive-pressure mask ventilation with an anterior leak (pneumocephalus); smooth emergence without coughing.",
    jaffeSection: "1.1",
    sources: ["jaffe6-1.1"],
    related: [
      "setup-transsphenoidal-pituitary",
      "setup-craniotomy-tumor",
      "ponv",
      "setup-trauma-craniotomy",
    ],
  },
  {
    id: "setup-transoral-odontoid",
    title:
      "Transoral or transnasal approach to the odontoid (craniocervical junction): case setup",
    aliases: [
      "transoral odontoidectomy",
      "transnasal odontoidectomy",
      "basilar invagination surgery",
      "craniovertebral junction decompression",
    ],
    summary:
      "Unstable neck: awake fiberoptic (or tracheostomy first); tube taped away from the field; may stay intubated for swelling.",
    jaffeSection: "1.1",
    sources: ["jaffe6-1.1"],
    related: [
      "setup-transsphenoidal-pituitary",
      "setup-chiari-decompression",
      "failed-airway",
      "setup-trauma-airway",
    ],
  },
  {
    id: "setup-transsphenoidal-pituitary",
    title: "Transsphenoidal resection of pituitary tumor: case setup",
    aliases: [
      "transsphenoidal",
      "pituitary surgery",
      "endoscopic endonasal pituitary",
      "acromegaly surgery",
      "Cushing disease surgery",
    ],
    summary:
      "Acromegaly can mean a difficult airway; tube to the left; normocapnia; watch for carotid injury and DI after.",
    jaffeSection: "1.1",
    sources: ["jaffe6-1.1"],
    related: [
      "setup-csf-leak-repair",
      "ponv",
      "setup-craniotomy-tumor",
      "electrolytes",
    ],
  },
  {
    id: "setup-csf-shunt",
    title:
      "Ventriculoperitoneal or ventriculoatrial shunt and endoscopic third ventriculostomy: case setup",
    aliases: [
      "VP shunt",
      "VA shunt",
      "shunt revision",
      "ETV",
      "endoscopic third ventriculostomy",
      "hydrocephalus surgery",
    ],
    summary:
      "Treat as raised ICP; keep PaCO₂ 35–40 (hypocapnia makes the ventricle hard to hit); ETV can cause sudden bradycardia or asystole.",
    jaffeSection: "1.1",
    sources: ["jaffe6-1.1"],
    related: [
      "setup-craniotomy-tumor",
      "pediatric",
      "cerebral-perfusion",
      "ponv",
    ],
  },
  {
    id: "setup-chiari-decompression",
    title: "Suboccipital decompression for Chiari malformation: case setup",
    aliases: [
      "Chiari decompression",
      "suboccipital craniectomy",
      "Arnold-Chiari",
      "syringomyelia surgery",
      "foramen magnum decompression",
    ],
    summary:
      "Prone in pins, neck neutral; brainstem handling makes BP and HR swing; respiratory depression can appear for days after.",
    jaffeSection: "1.1",
    sources: ["jaffe6-1.1", "jaffe6-1.3"],
    related: [
      "setup-microvascular-decompression",
      "setup-transoral-odontoid",
      "ponv",
      "setup-craniotomy-tumor",
    ],
  },
  {
    id: "setup-stereotactic-neurosurgery",
    title:
      "Stereotactic neurosurgery (frame or frameless biopsy, radiosurgery): case setup",
    aliases: [
      "stereotactic biopsy",
      "stereotactic frame",
      "frameless navigation",
      "radiosurgery anesthesia",
      "Gamma Knife anesthesia",
    ],
    summary:
      "A frame blocks the airway: keep the removal key with the patient; light sedation so the surgeon can test the patient.",
    jaffeSection: "1.1",
    sources: ["jaffe6-1.1"],
    related: [
      "setup-craniotomy-tumor",
      "setup-avm-resection",
      "setup-awake-craniotomy",
      "failed-airway",
    ],
  },
  {
    id: "setup-deep-brain-stimulation",
    title:
      "Deep brain stimulation, laser ablation and MR-guided focused ultrasound: case setup",
    aliases: [
      "DBS",
      "deep brain stimulator",
      "microelectrode recording",
      "MRgFUS",
      "LiTT",
      "Parkinson surgery",
    ],
    summary:
      "Awake for mapping: stop propofol or dexmedetomidine 20 min before recording; MAP ~20% below normal; no metoclopramide.",
    jaffeSection: "1.2",
    sources: ["jaffe6-1.2"],
    related: [
      "setup-stereotactic-neurosurgery",
      "setup-awake-craniotomy",
      "ponv",
      "cerebral-perfusion",
    ],
  },
  {
    id: "setup-spinal-cord-stimulator",
    title:
      "Spinal cord stimulator, intrathecal pump and motor cortex stimulator: case setup",
    aliases: [
      "spinal cord stimulator",
      "SCS",
      "intrathecal pump",
      "intrathecal drug delivery",
      "motor cortex stimulation",
    ],
    summary:
      "Chronic pain patients: continue their opioids; light sedation so they can report paresthesias; thoracic epidural with 0.75% bupivacaine works well.",
    jaffeSection: "1.2",
    sources: ["jaffe6-1.2"],
    related: [
      "opioid-convert",
      "setup-deep-brain-stimulation",
      "neuraxial-dose",
      "rx-ketamine-analgesic",
    ],
  },
  {
    id: "setup-vagus-nerve-stimulator",
    title: "Vagus nerve stimulator implantation: case setup",
    aliases: ["VNS", "vagus nerve stimulator", "vagal nerve stimulation"],
    summary:
      "Bradycardia or asystole during lead testing (stop, atropine 0.5 mg); antiepileptics continued; neck hematoma risk.",
    jaffeSection: "1.2",
    sources: ["jaffe6-1.2"],
    related: [
      "setup-epilepsy-surgery",
      "failed-airway",
      "ponv",
      "setup-deep-brain-stimulation",
    ],
  },
  {
    id: "setup-epilepsy-surgery",
    title:
      "Epilepsy surgery (temporal lobectomy, grids, laser ablation, RNS): case setup",
    aliases: [
      "temporal lobectomy",
      "epilepsy surgery",
      "amygdalohippocampectomy",
      "subdural grids",
      "corpus callosotomy",
      "laser ablation epilepsy",
    ],
    summary:
      "No volatile during electrocorticography; antiepileptics continued; awake or asleep-awake-asleep if the focus is in dominant cortex.",
    jaffeSection: "1.2",
    sources: ["jaffe6-1.2"],
    related: [
      "setup-awake-craniotomy",
      "setup-vagus-nerve-stimulator",
      "setup-craniotomy-tumor",
      "ponv",
    ],
  },
  {
    id: "setup-spasticity-surgery",
    title:
      "Surgery for spasticity (selective dorsal rhizotomy, RF rhizotomy): case setup",
    aliases: [
      "selective dorsal rhizotomy",
      "dorsal rhizotomy",
      "RF rhizotomy spasticity",
      "myelotomy spasticity",
    ],
    summary:
      "EMG-guided: no muscle relaxation after intubation; stable anesthesia for hours of rootlet testing; head flat after.",
    jaffeSection: "1.2",
    sources: ["jaffe6-1.2"],
    related: [
      "setup-spinal-cord-stimulator",
      "pediatric",
      "neuraxial-dose",
      "ponv",
    ],
  },
  {
    id: "setup-trigeminal-rhizotomy",
    title:
      "Percutaneous trigeminal procedures (RF rhizotomy, balloon, glycerol): case setup",
    aliases: [
      "trigeminal rhizotomy",
      "RF rhizotomy trigeminal",
      "balloon compression trigeminal",
      "glycerol rhizotomy",
      "gasserian ganglion",
    ],
    summary:
      "Repeated short boluses (methohexital 0.5 mg/kg or propofol 1 mg/kg ± remifentanil 0.5 mcg/kg) with fast waking; jaw thrust; expect hypertension.",
    jaffeSection: "1.2",
    sources: ["jaffe6-1.2"],
    related: [
      "setup-microvascular-decompression",
      "ponv",
      "setup-deep-brain-stimulation",
      "setup-awake-craniotomy",
    ],
  },
  {
    id: "setup-odontoid-screw",
    title: "Anterior odontoid screw fixation: case setup",
    aliases: [
      "odontoid screw",
      "dens fracture fixation",
      "type II odontoid fracture",
      "transodontoid screw",
    ],
    summary:
      "Type II dens fracture: fiberoptic intubation if C1–C2 is unstable; supine with traction and a radiolucent mouth prop; MAP above 80 mm Hg.",
    jaffeSection: "1.3",
    sources: ["jaffe6-1.3"],
    related: [
      "setup-transoral-odontoid",
      "setup-posterior-c1-c2-fusion",
      "failed-airway",
      "setup-neck-trauma",
    ],
  },
  {
    id: "setup-posterior-c1-c2-fusion",
    title: "Posterior C1–C2 and occipitocervical fusion: case setup",
    aliases: [
      "atlantoaxial fusion",
      "C1-C2 fusion",
      "occipitocervical fusion",
      "Harms fusion",
      "transarticular screw",
      "Gallie fusion",
      "Brooks fusion",
    ],
    summary:
      "Unstable upper neck: fiberoptic intubation and SSEPs; prone in pins; vertebral artery injury 4.1% with transarticular screws; MAP above 80 mm Hg.",
    jaffeSection: "1.3",
    sources: ["jaffe6-1.3"],
    related: [
      "setup-odontoid-screw",
      "setup-transoral-odontoid",
      "setup-chiari-decompression",
      "failed-airway",
    ],
  },
  {
    id: "setup-acdf",
    title:
      "Anterior cervical discectomy and fusion, corpectomy and disc replacement: case setup",
    aliases: [
      "ACDF",
      "anterior cervical discectomy",
      "cervical corpectomy",
      "cervical disc arthroplasty",
      "artificial disc cervical",
    ],
    summary:
      "Supine with a shoulder roll; lower the cuff pressure once retractors are in; a fall in HR or BP during instrumentation may mean cord compression.",
    jaffeSection: "1.3",
    sources: ["jaffe6-1.3"],
    related: [
      "setup-posterior-cervical",
      "setup-cervicothoracic-anterior",
      "failed-airway",
      "ponv",
    ],
  },
  {
    id: "setup-posterior-cervical",
    title:
      "Posterior cervical laminectomy, foraminotomy and fusion: case setup",
    aliases: [
      "cervical laminectomy",
      "cervical foraminotomy",
      "laminotomy cervical",
      "posterior cervical fusion",
      "lateral mass screws",
      "intramedullary spinal cord tumor",
      "combined anterior posterior cervical",
    ],
    summary:
      "Prone in pins (or sitting: venous air embolism up to 76%); neutral neck; MEP-compatible anesthetic; MAP above 80 mm Hg.",
    jaffeSection: "1.3",
    sources: ["jaffe6-1.3"],
    related: [
      "setup-acdf",
      "setup-posterior-c1-c2-fusion",
      "setup-chiari-decompression",
      "failed-airway",
    ],
  },
  {
    id: "setup-cervicothoracic-anterior",
    title: "Anterior cervicothoracic junction surgery (C7–T3): case setup",
    aliases: [
      "cervicothoracic junction",
      "transsternal spine",
      "transclavicular approach spine",
      "C7-T3 anterior",
    ],
    summary:
      "Sternotomy, clavicle resection or high thoracotomy (one-lung ventilation) to reach C7–T3; great vessels at risk; pain scores 7–10.",
    jaffeSection: "1.3",
    sources: ["jaffe6-1.3"],
    related: [
      "setup-acdf",
      "setup-esophagectomy",
      "hemorrhage",
      "failed-airway",
    ],
  },
  {
    id: "setup-anterior-thoracic-spine",
    title:
      "Anterior thoracic and thoracolumbar spine surgery (transthoracic, transdiaphragmatic, thoracoscopic): case setup",
    aliases: [
      "transthoracic spine",
      "thoracolumbar transdiaphragmatic",
      "thoracoscopic spine surgery",
      "anterior thoracic corpectomy",
      "thoracic discectomy anterior",
    ],
    summary:
      "Lateral with a double-lumen tube (one-lung ventilation mandatory for thoracoscopic work); blood loss up to 5 L with tumor; transfer to bed before emergence.",
    jaffeSection: "1.3",
    sources: ["jaffe6-1.3"],
    related: [
      "setup-posterior-thoracic-spine",
      "setup-combined-spinal-fusion",
      "hemorrhage",
      "setup-esophagectomy",
    ],
  },
  {
    id: "setup-posterior-thoracic-spine",
    title:
      "Posterior thoracic spine surgery (laminectomy, transpedicular, lateral extracavitary): case setup",
    aliases: [
      "thoracic laminectomy",
      "costotransversectomy",
      "transpedicular approach",
      "lateral extracavitary approach",
      "thoracic spinal cord tumor",
    ],
    summary:
      "Prone; MEP-compatible anesthetic when the cord is at risk; up to 3 L blood loss with the extracavitary approach; pleura may be breached.",
    jaffeSection: "1.3",
    sources: ["jaffe6-1.3"],
    related: [
      "setup-anterior-thoracic-spine",
      "setup-combined-spinal-fusion",
      "setup-posterior-cervical",
      "hemorrhage",
    ],
  },
  {
    id: "setup-anterior-lumbar-spine",
    title:
      "Anterior lumbar spine surgery (ALIF, lumbar disc replacement): case setup",
    aliases: [
      "ALIF",
      "anterior lumbar interbody fusion",
      "lumbar disc replacement",
      "lumbar artificial disc",
      "retroperitoneal spine approach",
    ],
    summary:
      "Great vessels mobilized (vascular injury 2–15%); relaxation kept until closure; smooth emergence so the graft stays put.",
    jaffeSection: "1.3",
    sources: ["jaffe6-1.3"],
    related: [
      "setup-lumbar-fusion",
      "setup-combined-spinal-fusion",
      "hemorrhage",
      "ponv",
    ],
  },
  {
    id: "setup-lumbar-laminectomy",
    title: "Lumbar laminectomy, laminotomy and microdiscectomy: case setup",
    aliases: [
      "lumbar laminectomy",
      "microdiscectomy",
      "lumbar discectomy",
      "laminotomy",
      "MIS lumbar decompression",
      "spinal stenosis surgery",
    ],
    summary:
      "Prone, usually under 2 h; troublesome epidural bleeding; a deep rongeur can reach the great vessels (hypotension is bleeding until proved otherwise).",
    jaffeSection: "1.3",
    sources: ["jaffe6-1.3"],
    related: [
      "setup-lumbar-fusion",
      "neuraxial-dose",
      "opioid-convert",
      "ponv",
    ],
  },
  {
    id: "setup-lumbar-fusion",
    title: "Posterior lumbar fusion (PLF, PLIF, TLIF, XLIF): case setup",
    aliases: [
      "lumbar fusion",
      "posterolateral fusion",
      "PLIF",
      "TLIF",
      "XLIF",
      "DLIF",
      "lateral lumbar interbody fusion",
      "pedicle screw fusion",
    ],
    summary:
      "Prone (lateral for XLIF, with EMG: succinylcholine only); 250–1000 mL blood loss; TXA bolus to discuss; no more than 40 mL/kg crystalloid prone.",
    jaffeSection: "1.3",
    sources: ["jaffe6-1.3"],
    related: [
      "setup-lumbar-laminectomy",
      "setup-anterior-lumbar-spine",
      "setup-combined-spinal-fusion",
      "rx-ketamine-analgesic",
    ],
  },
  {
    id: "setup-combined-spinal-fusion",
    title:
      "Combined anterior and posterior thoracolumbar instrumentation and complex spine surgery: case setup",
    aliases: [
      "combined anterior posterior fusion",
      "360 fusion",
      "circumferential fusion",
      "multilevel spinal fusion",
      "pedicle subtraction osteotomy",
      "vertebral column resection",
      "complex spine surgery",
      "scoliosis fusion",
    ],
    summary:
      "4–10 h, 500–5000 mL blood loss: two large IVs or an introducer, arterial line, TXA bolus plus infusion, cell saver, transfusion plan; postoperative visual loss risk.",
    jaffeSection: "1.3",
    sources: ["jaffe6-1.3"],
    related: [
      "setup-lumbar-fusion",
      "setup-anterior-thoracic-spine",
      "hemorrhage",
      "rx-ketamine-analgesic",
    ],
  },
  {
    id: "setup-carotid-endarterectomy",
    title: "Carotid endarterectomy: case setup",
    aliases: [
      "CEA",
      "carotid endarterectomy",
      "carotid stenosis surgery",
      "carotid patch angioplasty",
    ],
    summary:
      "MAP at or slightly above awake levels (90–110 during clamping); heparin 100 U/kg with ACT twice baseline; carotid sinus bradycardia (lidocaine to the bulb); watch the neck for hematoma.",
    jaffeSection: "1.4",
    sources: ["jaffe6-1.4"],
    related: [
      "setup-ec-ic-bypass",
      "cerebral-perfusion",
      "failed-airway",
      "hemorrhage",
    ],
  },
  {
    id: "setup-cataract",
    title: "Cataract extraction with lens implant: case setup",
    aliases: [
      "cataract",
      "phaco",
      "phacoemulsification",
      "IOL",
      "lens implant",
      "cataract surgery",
    ],
    summary:
      "Mostly topical anesthesia (tetracaine 0.5%, lidocaine 2–4%) ± intracameral lidocaine, light or no sedation; patient must stay still.",
    jaffeSection: "2.0",
    sources: ["jaffe6-2.0"],
    related: [
      "setup-trabeculectomy",
      "setup-corneal-transplant",
      "ponv",
      "last",
    ],
  },
  {
    id: "setup-corneal-transplant",
    title: "Corneal transplant (penetrating keratoplasty): case setup",
    aliases: [
      "corneal transplant",
      "keratoplasty",
      "PKP",
      "penetrating keratoplasty",
      "lamellar keratoplasty",
    ],
    summary:
      "Open globe: general anesthesia or a retrobulbar/peribulbar block; absolutely no coughing, bucking or Valsalva once the eye is open.",
    jaffeSection: "2.0",
    sources: ["jaffe6-2.0"],
    related: ["setup-cataract", "setup-open-globe", "ponv", "last"],
  },
  {
    id: "setup-trabeculectomy",
    title: "Trabeculectomy and glaucoma drainage implants: case setup",
    aliases: [
      "trabeculectomy",
      "glaucoma surgery",
      "Ahmed valve",
      "Baerveldt",
      "tube shunt",
      "goniotomy",
    ],
    summary:
      "Usually sub-Tenon or topical anesthesia; general anesthesia for children or if low IOP is wanted; no Valsalva while the globe is open.",
    jaffeSection: "2.0",
    sources: ["jaffe6-2.0"],
    related: ["setup-cataract", "setup-corneal-transplant", "ponv", "last"],
  },
  {
    id: "setup-ectropion",
    title: "Ectropion repair: case setup",
    aliases: ["ectropion", "lateral tarsal strip", "eyelid ectropion"],
    summary:
      "Local anesthesia with MAC; table turned away, face draped; elderly patients with the usual comorbidities.",
    jaffeSection: "2.0",
    sources: ["jaffe6-2.0"],
    related: [
      "setup-entropion",
      "setup-eyelid-reconstruction",
      "setup-ptosis",
      "ponv",
    ],
  },
  {
    id: "setup-entropion",
    title: "Entropion repair: case setup",
    aliases: ["entropion", "eyelid entropion", "Quickert sutures"],
    summary:
      "Outpatient local anesthesia with MAC; nasal intubation only if a hard-palate mucosal graft is taken.",
    jaffeSection: "2.0",
    sources: ["jaffe6-2.0"],
    related: [
      "setup-ectropion",
      "setup-eyelid-reconstruction",
      "setup-ptosis",
      "ponv",
    ],
  },
  {
    id: "setup-ptosis",
    title: "Ptosis repair and frontalis sling: case setup",
    aliases: [
      "ptosis",
      "ptosis repair",
      "levator advancement",
      "frontalis sling",
      "blepharoplasty",
    ],
    summary:
      "Adults: local ± epinephrine with MAC, and the patient sits up during surgery to check lid height; children and frontalis slings: general anesthesia.",
    jaffeSection: "2.0",
    sources: ["jaffe6-2.0"],
    related: ["setup-ectropion", "setup-eyelid-reconstruction", "ponv", "last"],
  },
  {
    id: "setup-eyelid-reconstruction",
    title: "Eyelid tumor excision and reconstruction: case setup",
    aliases: [
      "eyelid reconstruction",
      "eyelid tumor",
      "Mohs eyelid",
      "lid reconstruction",
    ],
    summary:
      "Local anesthesia with MAC; after same-day Mohs surgery, check that the patient stayed fasting.",
    jaffeSection: "2.0",
    sources: ["jaffe6-2.0"],
    related: ["setup-ectropion", "setup-ptosis", "ponv", "last"],
  },
  {
    id: "setup-pterygium",
    title: "Pterygium excision: case setup",
    aliases: ["pterygium", "pterygium excision", "conjunctival autograft"],
    summary:
      "Topical tetracaine 0.5% and subconjunctival lidocaine 2% by the surgeon; often clinic-based, larger lesions in the OR with MAC.",
    jaffeSection: "2.0",
    sources: ["jaffe6-2.0"],
    related: ["setup-cataract", "setup-trabeculectomy", "ponv", "last"],
  },
  {
    id: "setup-open-globe",
    title: "Ruptured globe repair (open eye injury): case setup",
    aliases: [
      "ruptured globe",
      "open globe",
      "open eye injury",
      "penetrating eye injury",
      "globe laceration",
    ],
    summary:
      "Full stomach plus open eye: rapid sequence without raising IOP (no mask pressure, deep relaxation), no block behind the globe, smooth emergence.",
    jaffeSection: "2.0",
    sources: ["jaffe6-2.0"],
    related: [
      "setup-corneal-transplant",
      "setup-retinal-surgery",
      "ponv",
      "failed-airway",
    ],
  },
  {
    id: "setup-dcr",
    title: "Dacryocystorhinostomy: case setup",
    aliases: [
      "DCR",
      "dacryocystorhinostomy",
      "nasolacrimal duct obstruction",
      "Jones tube",
    ],
    summary:
      "MAC with local or GA; cocaine and phenylephrine nasal packs; blood can run into the airway; 100–200 mL blood loss.",
    jaffeSection: "2.0",
    sources: ["jaffe6-2.0"],
    related: [
      "setup-eyelid-reconstruction",
      "setup-orbitotomy",
      "ponv",
      "last",
    ],
  },
  {
    id: "setup-enucleation",
    title: "Enucleation, evisceration and exenteration: case setup",
    aliases: [
      "enucleation",
      "evisceration",
      "exenteration",
      "eye removal",
      "orbital implant",
    ],
    summary:
      "General anesthesia; expect the oculocardiac reflex when the recti are cut; correct side checked twice.",
    jaffeSection: "2.0",
    sources: ["jaffe6-2.0"],
    related: ["setup-orbitotomy", "setup-open-globe", "ponv", "last"],
  },
  {
    id: "setup-orbitotomy",
    title: "Orbitotomy (anterior, lateral, medial): case setup",
    aliases: [
      "orbitotomy",
      "orbital tumor",
      "orbital abscess",
      "lateral orbitotomy",
      "orbital fracture",
    ],
    summary:
      "General anesthesia; lateral orbitotomy needs a bone cut; watch for orbital hemorrhage and the oculocardiac reflex.",
    jaffeSection: "2.0",
    sources: ["jaffe6-2.0"],
    related: ["setup-enucleation", "setup-dcr", "ponv", "last"],
  },
  {
    id: "setup-retinal-surgery",
    title:
      "Retinal surgery (scleral buckle, vitrectomy, pneumatic retinopexy): case setup",
    aliases: [
      "retinal detachment",
      "vitrectomy",
      "scleral buckle",
      "pneumatic retinopexy",
      "retinal surgery",
      "PPV",
    ],
    summary:
      "Block with MAC, or GA for long cases; no N₂O once gas is injected (stop 15 min before, avoid for 14–90 days after); patient may need to lie face down.",
    jaffeSection: "2.0",
    sources: ["jaffe6-2.0"],
    related: ["setup-open-globe", "setup-cataract", "ponv", "last"],
  },
  {
    id: "setup-panendoscopy",
    title: "Direct laryngoscopy and panendoscopy: case setup",
    aliases: [
      "panendoscopy",
      "triple endoscopy",
      "direct laryngoscopy",
      "DL with biopsy",
      "laryngoscopy biopsy",
    ],
    summary:
      "Short, very stimulating, nearly painless: propofol and remifentanil, full relaxation, a shared airway and a backup plan for a tumor that may obstruct.",
    jaffeSection: "3.0",
    sources: ["jaffe6-3.0"],
    related: [
      "setup-microlaryngoscopy",
      "setup-rigid-bronchoscopy",
      "failed-airway",
      "ponv",
    ],
  },
  {
    id: "setup-microlaryngoscopy",
    title:
      "Microlaryngoscopy and laser airway surgery (jet ventilation): case setup",
    aliases: [
      "microlaryngoscopy",
      "MLS",
      "laser laryngoscopy",
      "CO2 laser",
      "vocal cord surgery",
      "papilloma laser",
      "jet ventilation",
    ],
    summary:
      "Still vocal cords, a 5.0 mm laser-safe tube or jet ventilation, FiO₂ 0.3 or less and no N₂O; airway fire drill ready.",
    jaffeSection: "3.0",
    sources: ["jaffe6-3.0"],
    related: [
      "setup-panendoscopy",
      "setup-rigid-bronchoscopy",
      "failed-airway",
      "ponv",
    ],
  },
  {
    id: "setup-rigid-bronchoscopy",
    title: "Rigid bronchoscopy (foreign body, tumor, stent): case setup",
    aliases: [
      "rigid bronchoscopy",
      "bronchoscopy foreign body",
      "airway foreign body",
      "flexible bronchoscopy ENT",
    ],
    summary:
      "Hyperventilate with 100% O₂, relax, let the surgeon in without a tube; ventilate through the side port with high flows and watch exhalation.",
    jaffeSection: "3.0",
    sources: ["jaffe6-3.0"],
    related: [
      "setup-panendoscopy",
      "setup-microlaryngoscopy",
      "failed-airway",
      "ponv",
    ],
  },
  {
    id: "setup-esophagoscopy",
    title: "Esophagoscopy (rigid and flexible): case setup",
    aliases: [
      "esophagoscopy",
      "rigid esophagoscopy",
      "esophageal foreign body",
      "food bolus removal",
    ],
    summary:
      "Aspiration risk (obstruction, Zenker, bleeding, foreign body): rapid sequence when reflux is active; reinforced tube to the left corner of the mouth.",
    jaffeSection: "3.0",
    sources: ["jaffe6-3.0"],
    related: [
      "setup-panendoscopy",
      "setup-rigid-bronchoscopy",
      "ponv",
      "failed-airway",
    ],
  },
  {
    id: "setup-tracheostomy",
    title: "Tracheostomy: case setup",
    aliases: [
      "tracheostomy",
      "tracheotomy",
      "surgical airway elective",
      "trach",
    ],
    summary:
      "Advance the tube before the trachea is opened, withdraw it slowly under the surgeon's eye (never fully out), FiO₂ 1.0 with cautery is a fire risk; false passage is an emergency.",
    jaffeSection: "3.0",
    sources: ["jaffe6-3.0", "jaffe6-12.3"],
    related: [
      "setup-cricothyrotomy",
      "setup-epiglottitis",
      "failed-airway",
      "ponv",
    ],
  },
  {
    id: "setup-cricothyrotomy",
    title: "Cricothyrotomy (emergency surgical airway): case setup",
    aliases: [
      "cricothyrotomy",
      "cricothyroidotomy",
      "surgical airway",
      "front of neck access",
      "CICO",
    ],
    summary:
      "Cannot intubate, cannot oxygenate: scalpel through the cricothyroid membrane, small tube in, convert to a tracheostomy as soon as convenient.",
    jaffeSection: "3.0",
    sources: ["jaffe6-3.0"],
    related: [
      "setup-tracheostomy",
      "setup-epiglottitis",
      "failed-airway",
      "hypoxia",
    ],
  },
  {
    id: "setup-epiglottitis",
    title: "Epiglottitis (airway management): case setup",
    aliases: ["epiglottitis", "supraglottitis", "acute epiglottitis"],
    summary:
      "Sitting, drooling, stridor: no x-ray trip, no IM injections or upsetting a child; inhalational induction sitting up with an ENT surgeon scrubbed for tracheostomy.",
    jaffeSection: "3.0",
    sources: ["jaffe6-3.0"],
    related: [
      "setup-tracheostomy",
      "setup-cricothyrotomy",
      "failed-airway",
      "hypoxia",
    ],
  },
  {
    id: "setup-zenker",
    title: "Zenker diverticulum repair (open and endoscopic): case setup",
    aliases: [
      "Zenker",
      "Zenker diverticulum",
      "cricopharyngeal myotomy",
      "diverticulotomy",
      "pharyngeal pouch",
    ],
    summary:
      "Aspiration risk from the pouch: consider awake intubation when symptoms are severe; cricoid pressure does little above the cricoid; laser rules apply for endoscopic CO₂ laser.",
    jaffeSection: "3.0",
    sources: ["jaffe6-3.0"],
    related: [
      "setup-esophagoscopy",
      "setup-microlaryngoscopy",
      "ponv",
      "failed-airway",
    ],
  },
  {
    id: "setup-thyroplasty",
    title:
      "Thyroplasty, arytenoid adduction and injection laryngoplasty: case setup",
    aliases: [
      "thyroplasty",
      "medialization thyroplasty",
      "injection laryngoplasty",
      "arytenoid adduction",
      "vocal fold paralysis surgery",
    ],
    summary:
      "Thyroplasty under MAC: deep for the approach, light enough to phonate for implant sizing, deep again to close; arytenoid adduction and injection under GA with a 5.0 mm tube.",
    jaffeSection: "3.0",
    sources: ["jaffe6-3.0"],
    related: [
      "setup-microlaryngoscopy",
      "setup-panendoscopy",
      "ponv",
      "failed-airway",
    ],
  },
  {
    id: "setup-neck-dissection",
    title: "Neck dissection (radical, modified radical, selective): case setup",
    aliases: [
      "neck dissection",
      "radical neck dissection",
      "MRND",
      "selective neck dissection",
      "SOHND",
      "lymphadenectomy neck",
    ],
    summary:
      "Smooth emergence, no relaxation until the nerves are found, moderate controlled hypotension; watch for carotid sinus bradycardia, long QT on the right, air embolism and postoperative hypertension.",
    jaffeSection: "3.0",
    sources: ["jaffe6-3.0"],
    related: [
      "setup-composite-resection",
      "setup-laryngectomy",
      "setup-tracheostomy",
      "ponv",
    ],
  },
  {
    id: "setup-composite-resection",
    title: "Composite resection (mandibulectomy) with free flap: case setup",
    aliases: [
      "composite resection",
      "mandibulectomy",
      "segmental mandibulectomy",
      "fibula free flap",
      "floor of mouth resection",
      "commando",
    ],
    summary:
      "Armored tube converted to (or starting as) a tracheostomy; 3–6 h plus 3–4 h for a free flap; protect the flap: avoid hypertension and keep perfusion.",
    jaffeSection: "3.0",
    sources: ["jaffe6-3.0"],
    related: [
      "setup-neck-dissection",
      "setup-laryngectomy",
      "setup-tracheostomy",
      "ponv",
    ],
  },
  {
    id: "setup-laryngectomy",
    title:
      "Laryngectomy (total, partial, supracricoid) and pharyngolaryngectomy: case setup",
    aliases: [
      "laryngectomy",
      "total laryngectomy",
      "partial laryngectomy",
      "supraglottic laryngectomy",
      "pharyngolaryngectomy",
      "TEP",
    ],
    summary:
      "Laryngeal tumors may obstruct and distort: endoscopic airway exam first, awake fiberoptic or tracheostomy under local when intubation looks unlikely; after the stoma, a sterile 6.0–7.0 mm reinforced tube and FiO₂ at least 0.5.",
    jaffeSection: "3.0",
    sources: ["jaffe6-3.0"],
    related: [
      "setup-neck-dissection",
      "setup-tracheostomy",
      "setup-panendoscopy",
      "failed-airway",
    ],
  },
  {
    id: "setup-tracheal-resection",
    title: "Tracheal and cricotracheal resection: case setup",
    aliases: [
      "tracheal resection",
      "cricotracheal resection",
      "subglottic stenosis",
      "tracheal stenosis",
      "tracheal reconstruction",
    ],
    summary:
      "Intubating past a stenosis may need dilation first; the tube is pulled back while the surgeon intubates the distal trachea, then advanced past the anastomosis; no coughing at the end, then check that a vocal cord moves.",
    jaffeSection: "3.0",
    sources: ["jaffe6-3.0"],
    related: [
      "setup-tracheostomy",
      "setup-tracheal-carinal-resection",
      "setup-laryngectomy",
      "setup-rigid-bronchoscopy",
      "failed-airway",
    ],
  },
  {
    id: "setup-tonsillectomy",
    title: "Tonsillectomy and adenoidectomy: case setup",
    aliases: [
      "tonsillectomy",
      "adenotonsillectomy",
      "adenoidectomy",
      "T&A",
      "tonsil",
      "post-tonsillectomy bleed",
    ],
    summary:
      "Shared airway with a mouth gag: 6.0 mm reinforced tube, check it after every gag move, relax until the gag is out; awake extubation (or deep in the tonsillar position); watch for laryngospasm and the bleeding tonsil.",
    jaffeSection: "3.0",
    sources: ["jaffe6-3.0", "jaffe6-12.3"],
    related: [
      "setup-panendoscopy",
      "setup-neck-dissection",
      "ponv",
      "failed-airway",
    ],
  },
  {
    id: "setup-glossectomy",
    title: "Partial glossectomy: case setup",
    aliases: [
      "glossectomy",
      "partial glossectomy",
      "tongue cancer",
      "tongue resection",
      "base of tongue resection",
    ],
    summary:
      "Full relaxation; base-of-tongue tumors may need awake fiberoptic (often nasal) intubation with the tube seen passing the cords; check for edema before extubation.",
    jaffeSection: "3.0",
    sources: ["jaffe6-3.0"],
    related: [
      "setup-transoral-robotic",
      "setup-composite-resection",
      "setup-neck-dissection",
      "failed-airway",
    ],
  },
  {
    id: "setup-transoral-robotic",
    title: "Transoral robotic surgery (TORS): case setup",
    aliases: [
      "TORS",
      "transoral robotic surgery",
      "robotic oropharyngectomy",
      "robotic base of tongue",
    ],
    summary:
      "Nasal 6.0 mm microlaryngeal tube sutured to the septum, deep enough not to slip into the larynx; lights off, robot over the head: secure everything; propofol–remifentanil TIVA.",
    jaffeSection: "3.0",
    sources: ["jaffe6-3.0"],
    related: [
      "setup-glossectomy",
      "setup-tonsillectomy",
      "setup-neck-dissection",
      "failed-airway",
    ],
  },
  {
    id: "setup-maxillectomy",
    title: "Maxillectomy and orbital exenteration: case setup",
    aliases: [
      "maxillectomy",
      "partial maxillectomy",
      "orbital exenteration",
      "Weber-Ferguson",
    ],
    summary:
      "Can bleed more than 500 mL suddenly: controlled hypotension, 16 G access, head up; smooth extubation with packed nose; watch for air embolism and the trigeminocardiac reflex.",
    jaffeSection: "3.0",
    sources: ["jaffe6-3.0"],
    related: [
      "setup-orbitotomy",
      "setup-enucleation",
      "setup-composite-resection",
      "hemorrhage",
    ],
  },
  {
    id: "setup-parotidectomy",
    title: "Parotidectomy (superficial, total, radical): case setup",
    aliases: [
      "parotidectomy",
      "superficial parotidectomy",
      "total parotidectomy",
      "parotid tumor",
      "facial nerve graft",
    ],
    summary:
      "No relaxation (facial nerve monitoring), tube taped to the other side, moderate controlled hypotension, fast smooth wake-up so the surgeon can test the face.",
    jaffeSection: "3.0",
    sources: ["jaffe6-3.0"],
    related: [
      "setup-submandibular-gland",
      "setup-neck-dissection",
      "ponv",
      "last",
    ],
  },
  {
    id: "setup-submandibular-gland",
    title: "Submandibular gland excision: case setup",
    aliases: [
      "submandibular gland excision",
      "submandibular gland",
      "sialadenectomy",
      "salivary stone surgery",
    ],
    summary:
      "As for parotidectomy: no relaxation if the surgeon stimulates the marginal mandibular nerve; usually same-day discharge.",
    jaffeSection: "3.0",
    sources: ["jaffe6-3.0"],
    related: ["setup-parotidectomy", "setup-neck-dissection", "ponv", "last"],
  },
  {
    id: "setup-cervical-node-biopsy",
    title: "Open cervical lymph node biopsy: case setup",
    aliases: [
      "cervical node biopsy",
      "lymph node biopsy neck",
      "excisional node biopsy",
      "lymphoma biopsy",
    ],
    summary:
      "Small, about 10 minutes, often under local anesthesia with or without monitoring; otherwise Jaffe treats it like a selective neck dissection.",
    jaffeSection: "3.0",
    sources: ["jaffe6-3.0"],
    related: ["setup-neck-dissection", "setup-parotidectomy", "ponv", "last"],
  },
  {
    id: "setup-endoscopic-sinus",
    title:
      "Endoscopic sinus surgery (FESS) and related endoscopic nasal procedures: case setup",
    aliases: [
      "FESS",
      "ESS",
      "endoscopic sinus surgery",
      "sinus surgery",
      "nasal polyps surgery",
      "septoplasty",
      "turbinate reduction",
      "sphenopalatine artery ligation",
      "endoscopic orbital decompression",
    ],
    summary:
      "Controlled hypotension (about 80% of baseline) for a 4 mm scope; eyes taped but visible; avoid NSAIDs in aspirin-sensitive polyp patients; note the cocaine and epinephrine used.",
    jaffeSection: "3.0",
    sources: ["jaffe6-3.0"],
    related: [
      "setup-transsphenoidal-pituitary",
      "setup-csf-leak-repair",
      "setup-dcr",
      "ponv",
    ],
  },
  {
    id: "setup-rhinoplasty",
    title: "Septoplasty, rhinoplasty and septorhinoplasty: case setup",
    aliases: [
      "rhinoplasty",
      "septoplasty",
      "septorhinoplasty",
      "nasal surgery",
      "deviated septum surgery",
      "nasal fracture reduction",
    ],
    summary:
      "Cocaine pledgets and epinephrine infiltration; LMA preferred; packed nose means a mouth breather at extubation: suction carefully, no mask pressure on the nose.",
    jaffeSection: "3.0",
    sources: ["jaffe6-3.0", "jaffe6-11.1"],
    related: [
      "setup-endoscopic-sinus",
      "setup-facelift",
      "ponv",
      "failed-airway",
    ],
  },
  {
    id: "setup-facelift",
    title: "Rhytidectomy (facelift): case setup",
    aliases: [
      "facelift",
      "rhytidectomy",
      "neck lift",
      "lower facelift",
      "midface lift",
      "SMAS facelift",
      "meloplasty",
    ],
    summary:
      "No relaxants (facial nerve twitches are watched); tube or LMA at the midline of the lower lip and prepped into the field; hematoma is the main complication: no hypertension or coughing.",
    jaffeSection: "3.0",
    sources: ["jaffe6-3.0", "jaffe6-11.1"],
    related: ["setup-blepharoplasty", "setup-rhinoplasty", "ponv", "last"],
  },
  {
    id: "setup-blepharoplasty",
    title: "Blepharoplasty: case setup",
    aliases: [
      "blepharoplasty",
      "eyelid lift",
      "upper blepharoplasty",
      "lower blepharoplasty",
      "eyelid rejuvenation",
    ],
    summary:
      "Often local with sedation; GA (LMA) when combined with facelift or brow lift; avoid coughing and any rise in orbital pressure, which can threaten vision.",
    jaffeSection: "3.0",
    sources: ["jaffe6-3.0", "jaffe6-11.1"],
    related: [
      "setup-facelift",
      "setup-ptosis",
      "ponv",
      "last",
      "setup-brow-lift",
    ],
  },
  {
    id: "setup-external-sinus",
    title:
      "External sinus surgery and anterior cranial base resection: case setup",
    aliases: [
      "Caldwell-Luc",
      "external ethmoidectomy",
      "osteoplastic frontal sinus",
      "anterior cranial base resection",
      "craniofacial resection",
    ],
    summary:
      "Planned as endoscopic sinus surgery (controlled hypotension, head up 30°); anterior cranial base resection adds a bifrontal craniotomy, 150–750 mL blood loss and a possible lumbar drain.",
    jaffeSection: "3.0",
    sources: ["jaffe6-3.0"],
    related: [
      "setup-endoscopic-sinus",
      "setup-maxillectomy",
      "setup-craniotomy-tumor",
      "ponv",
    ],
  },
  {
    id: "setup-myringotomy",
    title: "Myringotomy and ear tubes: case setup",
    aliases: [
      "myringotomy",
      "ear tubes",
      "PE tubes",
      "pressure equalization tubes",
      "tympanostomy tubes",
      "BMT",
    ],
    summary:
      "A few minutes under mask anesthesia (an LMA gives less hypoxemia and better conditions); watch for URI symptoms.",
    jaffeSection: "3.0",
    sources: ["jaffe6-3.0", "jaffe6-12.3"],
    related: [
      "setup-tympanomastoidectomy",
      "setup-tonsillectomy",
      "ponv",
      "failed-airway",
    ],
  },
  {
    id: "setup-tympanomastoidectomy",
    title:
      "Tympanoplasty and mastoidectomy (tympanomastoid surgery): case setup",
    aliases: [
      "tympanoplasty",
      "mastoidectomy",
      "tympanomastoidectomy",
      "cholesteatoma surgery",
      "canalplasty",
      "ossicular reconstruction",
      "myringoplasty",
    ],
    summary:
      "No paralysis after intubation (facial nerve monitoring), no N₂O, still and dry field with moderate hypotension; smooth emergence protects the graft.",
    jaffeSection: "3.0",
    sources: ["jaffe6-3.0"],
    related: [
      "setup-stapedectomy",
      "setup-cochlear-implant",
      "setup-myringotomy",
      "ponv",
    ],
  },
  {
    id: "setup-stapedectomy",
    title: "Stapedectomy (stapedotomy): case setup",
    aliases: ["stapedectomy", "stapedotomy", "otosclerosis surgery"],
    summary:
      "Local or general; extreme precision: absolutely still patient, dry field, no N₂O, smooth emergence.",
    jaffeSection: "3.0",
    sources: ["jaffe6-3.0"],
    related: [
      "setup-tympanomastoidectomy",
      "setup-cochlear-implant",
      "ponv",
      "last",
    ],
  },
  {
    id: "setup-cochlear-implant",
    title: "Cochlear implantation: case setup",
    aliases: ["cochlear implant", "cochlear implantation"],
    summary:
      "Mastoidectomy approach with facial nerve monitoring (no paralysis after intubation); patients are profoundly deaf, so plan communication.",
    jaffeSection: "3.0",
    sources: ["jaffe6-3.0"],
    related: [
      "setup-tympanomastoidectomy",
      "setup-stapedectomy",
      "ponv",
      "last",
    ],
  },
  {
    id: "setup-acoustic-neuroma",
    title:
      "Vestibular schwannoma (acoustic neuroma) and cerebellopontine angle surgery: case setup",
    aliases: [
      "acoustic neuroma",
      "vestibular schwannoma",
      "translabyrinthine",
      "retrosigmoid craniotomy",
      "middle fossa approach",
      "cerebellopontine angle tumor",
    ],
    summary:
      "No relaxants after intubation (facial and cochlear nerve monitoring), remifentanil with 0.5 MAC or less volatile, mannitol and mild hyperventilation; watch for vagal and trigeminal bradycardia and air embolism.",
    jaffeSection: "3.0",
    sources: ["jaffe6-3.0"],
    related: [
      "setup-glomus-jugulare",
      "setup-craniotomy-tumor",
      "setup-tympanomastoidectomy",
      "ponv",
    ],
  },
  {
    id: "setup-glomus-jugulare",
    title:
      "Glomus jugulare (jugular foramen paraganglioma) resection: case setup",
    aliases: [
      "glomus jugulare",
      "jugular foramen tumor",
      "paraganglioma skull base",
      "transjugular craniotomy",
      "glomus tumor",
    ],
    summary:
      "Highly vascular (embolized first; 2–4 units ready, large-bore access); check catecholamines (about 5% secrete); lower cranial nerve palsies threaten the airway before and after.",
    jaffeSection: "3.0",
    sources: ["jaffe6-3.0"],
    related: [
      "setup-acoustic-neuroma",
      "setup-neck-dissection",
      "setup-lap-adrenalectomy",
      "hemorrhage",
    ],
  },
  {
    id: "setup-osa-surgery",
    title:
      "Sleep apnea surgery (UPPP, tongue base, hyoid, maxillomandibular advancement): case setup",
    aliases: [
      "obstructive sleep apnea surgery",
      "UPPP",
      "uvulopalatopharyngoplasty",
      "uvulopalatal flap",
      "genioglossal advancement",
      "hyoid suspension",
      "maxillomandibular advancement",
      "MMA",
      "MMO",
      "lingualplasty",
      "midline glossectomy",
    ],
    summary:
      "OSA patients: opioid- and sedative-sensitive, often hard to mask; preoxygenate with CPAP head-up; TIVA with controlled hypotension (SBP below 100 during MMO down-fracture); extubate fully awake; treat postop hypertension.",
    jaffeSection: "3.0",
    sources: ["jaffe6-3.0"],
    related: [
      "setup-tonsillectomy",
      "setup-tracheostomy",
      "setup-glossectomy",
      "ponv",
    ],
  },
  {
    id: "setup-tmj-surgery",
    title:
      "Temporomandibular joint surgery (arthroscopy and arthrotomy): case setup",
    aliases: [
      "TMJ arthroscopy",
      "TMJ arthrotomy",
      "temporomandibular joint",
      "TMJ arthroplasty",
      "condylar fracture",
      "discectomy TMJ",
      "TMJ replacement",
    ],
    summary:
      "Mouth opening may be limited by pain, trismus or ankylosis and may not improve with relaxation: plan nasal fiberoptic intubation (awake when difficult); facial nerve monitoring.",
    jaffeSection: "4.0",
    sources: ["jaffe6-4.0"],
    related: [
      "setup-oral-surgery",
      "setup-dental-restoration",
      "setup-myringotomy",
    ],
  },
  {
    id: "setup-oral-surgery",
    title:
      "Oral surgery (third molars, extractions, implants, bone grafts): case setup",
    aliases: [
      "third molar extraction",
      "wisdom teeth",
      "dental extraction",
      "oral surgery",
      "dental implants",
      "alveolar bone graft",
      "apicoectomy",
      "dentigerous cyst",
    ],
    summary:
      "Nasal intubation with a throat pack; vasoconstrictor for the nose; remove the pack before extubation; PONV from swallowed blood.",
    jaffeSection: "4.0",
    sources: ["jaffe6-4.0"],
    related: ["setup-tmj-surgery", "setup-dental-restoration", "ponv"],
  },
  {
    id: "setup-dental-restoration",
    title: "Dental restoration under general anesthesia: case setup",
    aliases: [
      "dental rehabilitation",
      "full mouth dental rehabilitation",
      "dental under GA",
      "multiple dental restorations",
      "special needs dentistry",
    ],
    summary:
      "Children with rampant caries and patients with intellectual disability or seizures: nasal intubation, throat pack, outpatient; check anticonvulsants and cardiac history.",
    jaffeSection: "4.0",
    sources: ["jaffe6-4.0"],
    related: ["setup-oral-surgery", "setup-tmj-surgery", "ponv"],
  },
  {
    id: "setup-vats",
    title:
      "Video-assisted thoracoscopic surgery (VATS) and robotic thoracic surgery: case setup",
    aliases: [
      "VATS",
      "thoracoscopy",
      "video-assisted thoracoscopic surgery",
      "RATS",
      "robotic thoracic surgery",
      "wedge resection VATS",
      "pleurodesis",
      "pleural biopsy",
      "sympathectomy thoracoscopic",
      "nonintubated VATS",
    ],
    summary:
      "Lung isolation (DLT or blocker) is required to see; collapse is slower than in open surgery (start OLV early, FiO₂ 1.0, gentle suction, ports open); CO₂ insufflation risks hypotension and gas embolism.",
    jaffeSection: "5.0",
    sources: ["jaffe6-5.0"],
    related: [
      "setup-lung-resection",
      "block-paravertebral",
      "setup-lap-heller",
      "lung-protective",
    ],
  },
  {
    id: "setup-lung-resection",
    title:
      "Lung resection (lobectomy, pneumonectomy, segmentectomy, sleeve, wedge): case setup",
    aliases: [
      "lobectomy",
      "pneumonectomy",
      "segmentectomy",
      "sleeve lobectomy",
      "bilobectomy",
      "wedge resection",
      "thoracotomy",
      "lung cancer resection",
    ],
    summary:
      "Predicted postop FEV₁ and DLCO above 40% and VO₂ max above 15 mL/kg/min; DLT 39–41 Fr men, 35–37 Fr women; OLV with VT 4–6 mL/kg, plateau under 25; restrict fluids; epidural or paravertebral; extubate in the OR.",
    jaffeSection: "5.0",
    sources: ["jaffe6-5.0"],
    related: [
      "setup-vats",
      "block-paravertebral",
      "lung-protective",
      "setup-esophagectomy",
    ],
  },
  {
    id: "setup-chest-wall-resection",
    title: "Chest wall resection and reconstruction: case setup",
    aliases: [
      "chest wall resection",
      "chest wall tumor",
      "Pancoast en bloc",
      "rib resection tumor",
      "chest wall reconstruction",
      "sternal resection",
    ],
    summary:
      "Often debilitated cancer patients; lung isolation usually needed; large anterior resections can leave a flail chest; epidural recommended for extensive resections.",
    jaffeSection: "5.0",
    sources: ["jaffe6-5.0"],
    related: [
      "setup-lung-resection",
      "setup-pectus-repair",
      "block-paravertebral",
    ],
  },
  {
    id: "setup-pectus-repair",
    title:
      "Pectus excavatum and carinatum repair (Ravitch and Nuss): case setup",
    aliases: [
      "pectus excavatum",
      "pectus carinatum",
      "Nuss procedure",
      "Ravitch procedure",
      "funnel chest",
      "pigeon chest",
      "pectus bar",
    ],
    summary:
      "Severe pectus can compress the heart (RV outflow obstruction, arrhythmias) and is linked to Marfan and MVP; epidural recommended; watch for pneumothorax and, rarely, cardiac perforation with the Nuss bar.",
    jaffeSection: "5.0",
    sources: ["jaffe6-5.0", "jaffe6-12.5"],
    related: [
      "setup-chest-wall-resection",
      "setup-vats",
      "block-paravertebral",
    ],
  },
  {
    id: "setup-thoracoplasty",
    title:
      "Thoracoplasty and muscle flap obliteration of a pleural space: case setup",
    aliases: [
      "thoracoplasty",
      "rib resection pleural space",
      "muscle flap empyema space",
      "postpneumonectomy empyema space",
    ],
    summary:
      "Rare: obliterates a pleural space the lung cannot fill (TB, empyema, BPF after pneumonectomy); manage as empyema with BPF (protect the good lung, DLT, chest tube open until isolated).",
    jaffeSection: "5.0",
    sources: ["jaffe6-5.0"],
    related: [
      "setup-empyema-drainage",
      "setup-lung-resection",
      "setup-chest-wall-resection",
    ],
  },
  {
    id: "setup-empyema-drainage",
    title:
      "Empyema drainage, decortication, Eloesser flap and Clagett window: case setup",
    aliases: [
      "empyema",
      "decortication",
      "Eloesser flap",
      "Clagett procedure",
      "open window thoracostomy",
      "VATS decortication",
      "bronchopleural fistula",
    ],
    summary:
      "Protect the healthy lung from pus: infected side down for induction, large DLT with the bronchial lumen away from the BPF, keep the chest tube open until isolated, ventilate only the good lung.",
    jaffeSection: "5.0",
    sources: ["jaffe6-5.0", "jaffe6-12.5"],
    related: [
      "setup-thoracoplasty",
      "setup-vats",
      "setup-lung-resection",
      "setup-neonatal-lung-resection",
    ],
  },
  {
    id: "setup-tracheal-carinal-resection",
    title:
      "Tracheal and carinal resection (cervical or right thoracotomy approach): case setup",
    aliases: [
      "tracheal resection thoracic",
      "carinal resection",
      "tracheal stenosis resection",
      "tracheal tumor",
      "cross-field ventilation",
      "adenoid cystic carcinoma trachea",
      "sleeve carinal resection",
    ],
    summary:
      "Surgeon scrubbed with a rigid bronchoscope ready; inhalational or awake fiberoptic induction for proximal or tight lesions; cross-field ventilation through a sterile armored tube; TIVA; extubate early with the neck flexed.",
    jaffeSection: "5.0",
    sources: ["jaffe6-5.0"],
    related: [
      "setup-tracheal-resection",
      "setup-tracheobronchoplasty",
      "setup-rigid-bronchoscopy",
      "failed-airway",
    ],
  },
  {
    id: "setup-tracheobronchoplasty",
    title:
      "Tracheobronchoplasty (posterior splinting for tracheobronchomalacia): case setup",
    aliases: [
      "tracheobronchoplasty",
      "tracheobronchomalacia",
      "posterior tracheal splinting",
      "membranous wall plication",
      "Y-stent trial",
    ],
    summary:
      "Right thoracotomy with left-lung ventilation through a long wire-reinforced endobronchial tube (or a 37–39 Fr left DLT with the tracheal part cut off); cuff deflated and apnea while the surgeon sews on the left main bronchus.",
    jaffeSection: "5.0",
    sources: ["jaffe6-5.0"],
    related: [
      "setup-tracheal-carinal-resection",
      "setup-lung-resection",
      "setup-rigid-bronchoscopy",
    ],
  },
  {
    id: "setup-bullectomy",
    title: "Bullectomy and bleb resection: case setup",
    aliases: [
      "bullectomy",
      "bleb resection",
      "giant bulla",
      "spontaneous pneumothorax surgery",
      "bullous emphysema",
      "VATS blebectomy",
      "pleurodesis pneumothorax",
    ],
    summary:
      "Young apical-bleb patients are routine; giant or bilateral bullae risk tension pneumothorax and tamponade with positive pressure: isolate the lung (DLT for bilateral disease) before PPV, low pressures, no N₂O, chest tube ready.",
    jaffeSection: "5.0",
    sources: ["jaffe6-5.0"],
    related: ["setup-lvrs", "setup-vats", "setup-lung-resection"],
  },
  {
    id: "setup-lvrs",
    title:
      "Lung volume reduction surgery (open, VATS and bronchoscopic): case setup",
    aliases: [
      "LVRS",
      "lung volume reduction",
      "endobronchial valves",
      "bronchoscopic lung volume reduction",
      "emphysema surgery",
      "Zephyr valves",
      "lung coils",
    ],
    summary:
      "End-stage emphysema with pulmonary hypertension: no sedative premedication; DLT; avoid air trapping and pressures over 20–25 cm H₂O; suspect tamponade if BP falls as PIP rises; extubate in the OR with a working epidural.",
    jaffeSection: "5.0",
    sources: ["jaffe6-5.0"],
    related: ["setup-bullectomy", "setup-vats", "setup-lung-resection"],
  },
  {
    id: "setup-whole-lung-lavage",
    title: "Whole-lung lavage (pulmonary alveolar proteinosis): case setup",
    aliases: [
      "whole lung lavage",
      "bronchopulmonary lavage",
      "pulmonary alveolar proteinosis",
      "lung lavage",
      "WLL",
    ],
    summary:
      "Largest DLT, cuff seal tested to 50 cm H₂O; worst lung first (left if equal); saline in 500–1000 mL aliquots from 30 cm above the midaxillary line; tally in and out (about 90% back); spillage shows as falling compliance of the ventilated lung.",
    jaffeSection: "5.0",
    sources: ["jaffe6-5.0"],
    related: [
      "setup-lung-resection",
      "setup-rigid-bronchoscopy",
      "lung-protective",
    ],
  },
  {
    id: "setup-ebus",
    title:
      "Endobronchial ultrasound-guided needle aspiration (EBUS-TBNA): case setup",
    aliases: [
      "EBUS",
      "EBUS-TBNA",
      "endobronchial ultrasound",
      "mediastinal staging bronchoscopy",
      "transbronchial needle aspiration",
    ],
    summary:
      "LMA or i-gel (size 3 or larger) for high nodes, large tube (8.5 mm women, 9.0 men) for low nodes; slit adaptor leaks, so TIVA and pressure-controlled or manual ventilation; check ETCO₂ by closing the leak between passes.",
    jaffeSection: "5.0",
    sources: ["jaffe6-5.0"],
    related: [
      "setup-rigid-bronchoscopy",
      "setup-lung-resection",
      "setup-panendoscopy",
    ],
  },
  {
    id: "setup-flexible-bronchoscopy",
    title:
      "Flexible bronchoscopy under sedation or general anesthesia: case setup",
    aliases: [
      "flexible bronchoscopy",
      "fiberoptic bronchoscopy",
      "FOB",
      "transbronchial biopsy",
      "airway topicalization",
      "bronchoalveolar lavage bronchoscopy",
    ],
    summary:
      "Topicalize well (transtracheal 2% lidocaine 2–4 mL, superior laryngeal blocks, 4% spray) and watch the local anesthetic total; under GA use an 8.0 mm or larger tube or an LMA, and beware intrinsic PEEP from the scope.",
    jaffeSection: "5.0",
    sources: ["jaffe6-5.0"],
    related: [
      "setup-interventional-bronchoscopy",
      "setup-ebus",
      "setup-rigid-bronchoscopy",
      "last",
    ],
  },
  {
    id: "setup-interventional-bronchoscopy",
    title:
      "Rigid and laser bronchoscopy (tumor debulking, stents, dilation, foreign body): case setup",
    aliases: [
      "rigid bronchoscopy thoracic",
      "laser bronchoscopy",
      "Nd:YAG laser airway",
      "airway stent",
      "tracheal stent",
      "central airway obstruction",
      "tumor debulking bronchoscopy",
      "bronchial dilation",
      "photodynamic therapy airway",
      "foreign body bronchoscopy adult",
    ],
    summary:
      "Define the obstruction first; proximal lesions: awake fiberoptic or inhalational induction, no relaxant until the airway is secure; TIVA; FiO₂ under 0.4 and no N₂O while lasering; ventilate through the side arm or by jet; keep a blocker ready for bleeding.",
    jaffeSection: "5.0",
    sources: ["jaffe6-5.0"],
    related: [
      "setup-rigid-bronchoscopy",
      "setup-flexible-bronchoscopy",
      "setup-microlaryngoscopy",
      "failed-airway",
    ],
  },
  {
    id: "setup-thymectomy",
    title: "Thymectomy (myasthenia gravis and thymoma): case setup",
    aliases: [
      "thymectomy",
      "myasthenia gravis surgery",
      "thymoma resection",
      "transcervical thymectomy",
      "VATS thymectomy",
      "robotic thymectomy",
      "sternotomy thymectomy",
    ],
    summary:
      "Myasthenia: avoid relaxants if you can (inhalational or propofol-remifentanil induction); if needed, tiny titrated doses with a twitch monitor or rocuronium with sugammadex; succinylcholine needs 1.5–2 mg/kg; extubate on strict criteria; watch for myasthenic versus cholinergic crisis.",
    jaffeSection: "5.0",
    sources: ["jaffe6-5.0"],
    related: ["setup-mediastinal-mass", "setup-vats", "setup-mediastinoscopy"],
  },
  {
    id: "setup-mediastinal-mass",
    title:
      "Mediastinal mass excision (anterior, middle and posterior): case setup",
    aliases: [
      "anterior mediastinal mass",
      "mediastinal tumor",
      "germ cell tumor resection",
      "teratoma mediastinum",
      "mediastinal mass anesthesia",
      "posterior mediastinal tumor",
      "neurogenic tumor mediastinum",
    ],
    summary:
      "Anterior masses can obstruct the airway or compress the heart and great vessels at induction: keep spontaneous ventilation in the safe position or intubate awake, avoid relaxants until secured, rigid bronchoscope in the room, plan elective CPB if needed.",
    jaffeSection: "5.0",
    sources: ["jaffe6-5.0", "jaffe6-12.5"],
    related: [
      "setup-thymectomy",
      "setup-mediastinoscopy",
      "setup-interventional-bronchoscopy",
      "failed-airway",
    ],
  },
  {
    id: "setup-mediastinoscopy",
    title:
      "Mediastinoscopy and anterior mediastinotomy (Chamberlain): case setup",
    aliases: [
      "mediastinoscopy",
      "cervical mediastinoscopy",
      "Chamberlain procedure",
      "anterior mediastinotomy",
      "mediastinal lymph node biopsy",
    ],
    summary:
      "Pressure cuff on the left arm, arterial line and oximeter on the right: the scope compresses the innominate artery (right pulse disappears with a normal ECG, stroke risk); vascular injury may need sternotomy; screen for a compressive anterior mass.",
    jaffeSection: "5.0",
    sources: ["jaffe6-5.0"],
    related: ["setup-ebus", "setup-mediastinal-mass", "setup-lung-resection"],
  },
  {
    id: "setup-cpb",
    title: "Cardiopulmonary bypass: conduct of bypass and weaning",
    aliases: [
      "cardiopulmonary bypass",
      "CPB",
      "going on bypass",
      "weaning from bypass",
      "heparin protamine",
      "ACT",
      "alpha-stat",
      "cardioplegia",
      "coming off bypass",
    ],
    summary:
      "Heparin 3 mg/kg to ACT 400–500 s; MAP about 70 for aortic cannulation; on bypass flow 1.2–3 L/min/m² and MAP 50–60; rewarm to 36 °C, K⁺ 4.5–5.5, Hct 24 or more before weaning; protamine 1–1.3 mg per 100 U slowly after a 10 mg test.",
    jaffeSection: "6.1",
    sources: ["jaffe6-6.1"],
    related: [
      "setup-cabg",
      "setup-avr",
      "transfusion",
      "hemorrhage",
      "cabg-step-by-step",
    ],
  },
  {
    id: "setup-cabg",
    title: "Coronary artery bypass grafting (CABG, on pump): case setup",
    aliases: [
      "CABG",
      "coronary artery bypass",
      "bypass surgery",
      "LIMA graft",
      "on-pump CABG",
      "coronary revascularization",
      "emergency CABG",
    ],
    summary:
      "Protect the myocardial O₂ balance: arterial line before induction, opioid-based induction with blunted laryngoscopy response, treat ischemia by its cause (rate, pressure, preload); poor LV function gets a PA catheter, inotropes, and IABP or VAD backup.",
    jaffeSection: "6.1",
    sources: ["jaffe6-6.1"],
    related: [
      "setup-cpb",
      "setup-lv-aneurysmectomy",
      "setup-avr",
      "cardiac-labs",
      "cabg-step-by-step",
    ],
  },
  {
    id: "setup-lv-aneurysmectomy",
    title: "Left ventricular aneurysmectomy: case setup",
    aliases: [
      "LV aneurysm",
      "left ventricular aneurysm",
      "aneurysmectomy",
      "ventricular reconstruction",
      "Dor procedure",
    ],
    summary:
      "Poor LV function: full monitoring with a PA catheter, IABP or VAD ready; after resection the smaller stiff LV needs preload, a faster rate (AV pacing) and sinus rhythm; bleeding is common.",
    jaffeSection: "6.1",
    sources: ["jaffe6-6.1"],
    related: ["setup-cabg", "setup-cpb"],
  },
  {
    id: "setup-avr",
    title: "Aortic valve replacement (surgical): case setup",
    aliases: [
      "AVR",
      "aortic valve replacement",
      "SAVR",
      "aortic stenosis surgery",
      "aortic regurgitation surgery",
      "Ross procedure",
      "homograft aortic",
    ],
    summary:
      "AS: keep preload, sinus rhythm, a normal-to-slow rate and SVR; treat hypotension at once with phenylephrine (cycle of hypotension and ischemia); bypass ready at induction. AR: keep the rate around 90, fluid, and afterload reduced.",
    jaffeSection: "6.1",
    sources: ["jaffe6-6.1"],
    related: ["setup-cpb", "setup-cabg", "cardiac-labs"],
  },
  {
    id: "setup-mitral-valve",
    title: "Mitral valve repair or replacement: case setup",
    aliases: [
      "mitral valve repair",
      "mitral valve replacement",
      "MVR",
      "mitral stenosis surgery",
      "mitral regurgitation surgery",
      "minimally invasive mitral",
      "right thoracotomy mitral",
      "closed commissurotomy",
    ],
    summary:
      "MS: keep the rate slow, sinus rhythm, the ventricle full but not flooded, PVR low. MR: keep the rate up, preload normal-to-high, afterload low (nitroprusside or NTG). Check for SAM after repair on TEE.",
    jaffeSection: "6.1",
    sources: ["jaffe6-6.1"],
    related: ["setup-cpb", "setup-tricuspid-valve", "setup-avr"],
  },
  {
    id: "setup-tricuspid-valve",
    title: "Tricuspid valve repair or replacement: case setup",
    aliases: [
      "tricuspid valve repair",
      "tricuspid annuloplasty",
      "tricuspid valve replacement",
      "tricuspid regurgitation surgery",
      "Ebstein anomaly adult",
    ],
    summary:
      "Keep preload up, rate normal-to-fast, and PVR low (no N₂O, hypoxia, hypercarbia or acidosis); after repair the RV loses its pop-off valve, so expect RV failure and give inotropes and pulmonary vasodilators; heart block in 10%.",
    jaffeSection: "6.1",
    sources: ["jaffe6-6.1"],
    related: ["setup-mitral-valve", "setup-cpb"],
  },
  {
    id: "setup-septal-myectomy",
    title:
      "Septal myectomy for hypertrophic obstructive cardiomyopathy: case setup",
    aliases: [
      "septal myectomy",
      "HOCM surgery",
      "hypertrophic cardiomyopathy surgery",
      "Morrow procedure",
      "LVOT obstruction surgery",
      "asymmetric septal hypertrophy",
    ],
    summary:
      "Do not let the outflow tract obstruct: keep preload and afterload up, contractility and rate down, sinus rhythm; avoid sympathetic surges (no ketamine), inotropes and vasodilators; phenylephrine and esmolol are the treatments; pacing ready for heart block.",
    jaffeSection: "6.1",
    sources: ["jaffe6-6.1"],
    related: ["setup-mitral-valve", "setup-avr", "setup-cpb"],
  },
  {
    id: "setup-pacemaker-insertion",
    title: "Permanent pacemaker insertion: case setup",
    aliases: [
      "pacemaker insertion",
      "permanent pacemaker",
      "PPM",
      "pacemaker generator change",
      "epicardial pacemaker",
      "dual chamber pacemaker",
      "heart block pacemaker",
    ],
    summary:
      "Usually local and light sedation; know the indication, the escape rhythm and the device; have temporary pacing working, atropine 0.5–2 mg and isoproterenol 10–100 ng/kg/min ready; monitor the pulse, not just the ECG, during cautery.",
    jaffeSection: "6.1",
    sources: ["jaffe6-6.1"],
    related: ["setup-septal-myectomy", "setup-cpb"],
  },
  {
    id: "setup-pericardiectomy",
    title:
      "Pericardiectomy and pericardial window (constriction and tamponade): case setup",
    aliases: [
      "pericardiectomy",
      "constrictive pericarditis",
      "pericardial window",
      "cardiac tamponade surgery",
      "subxiphoid window",
      "pericardial effusion drainage",
    ],
    summary:
      "Keep it full, fast and squeezing: high preload, avoid bradycardia, preserve contractility; with tamponade keep spontaneous ventilation until drained (positive pressure can cause arrest), consider draining under local first, prep and drape before induction; CPB on standby.",
    jaffeSection: "6.1",
    sources: ["jaffe6-6.1"],
    related: ["setup-cardiac-trauma", "setup-cpb", "setup-mitral-valve"],
  },
  {
    id: "setup-opcab",
    title:
      "Off-pump and minimally invasive direct CABG (OPCAB, MIDCAB): case setup",
    aliases: [
      "OPCAB",
      "off-pump CABG",
      "beating heart surgery",
      "MIDCAB",
      "MICAB",
      "minimally invasive CABG",
      "left anterior small thoracotomy CABG",
    ],
    summary:
      "No pump to support you: heart positioning and coronary occlusion cause hypotension, ischemia and arrhythmias; treat with volume, vasoconstrictor, inotropes, Trendelenburg and rest periods; heparin before occlusion; perfusionist ready to convert; plan early extubation.",
    jaffeSection: "6.2",
    sources: ["jaffe6-6.2"],
    related: ["setup-cabg", "setup-port-access-cabg", "setup-cpb"],
  },
  {
    id: "setup-port-access-cabg",
    title: "Port-access and totally endoscopic (robotic) CABG: case setup",
    aliases: [
      "port-access CABG",
      "TECAB",
      "totally endoscopic coronary artery bypass",
      "robotic CABG",
      "PACAB",
      "endoaortic balloon clamp",
    ],
    summary:
      "Peripheral (femoral) bypass with an endoaortic balloon clamp and catheters you may place yourself (coronary sinus catheter, pulmonary vent); right-arm and second arterial lines to catch clamp migration; lung isolation; aim for early extubation.",
    jaffeSection: "6.2",
    sources: ["jaffe6-6.2"],
    related: ["setup-opcab", "setup-cabg", "setup-port-access-mitral"],
  },
  {
    id: "setup-port-access-mitral",
    title:
      "Minimally invasive mitral surgery (limited thoracotomy, port-access, robotic): case setup",
    aliases: [
      "minimally invasive mitral",
      "port-access mitral",
      "robotic mitral repair",
      "micromitral",
      "right minithoracotomy mitral",
      "partial sternotomy mitral",
    ],
    summary:
      "DLT for right lung collapse; you may place the coronary sinus catheter and pulmonary vent through right IJ sheaths under TEE; femoral bypass with an endoaortic clamp (watch right-arm pressure); de-air with TEE; check the catheters are free before weaning.",
    jaffeSection: "6.2",
    sources: ["jaffe6-6.2"],
    related: ["setup-mitral-valve", "setup-port-access-cabg", "setup-tavr"],
  },
  {
    id: "setup-tavr",
    title: "Transcatheter aortic valve replacement (TAVR/TAVI): case setup",
    aliases: [
      "TAVR",
      "TAVI",
      "transcatheter aortic valve",
      "transfemoral TAVR",
      "transapical TAVR",
      "balloon aortic valvuloplasty",
      "BAV",
    ],
    summary:
      "Frail critical AS: arterial line and defibrillator pads before induction, MAC or GA; keep volume, sinus rhythm and pressure; MAP over 75 (SBP over 120) before rapid ventricular pacing at 160–220 bpm; avoid hypertension after deployment (ventricular rupture).",
    jaffeSection: "6.2",
    sources: ["jaffe6-6.2"],
    related: ["setup-avr", "setup-port-access-mitral", "setup-cpb"],
  },
  {
    id: "setup-thoracic-aortic-aneurysm",
    title:
      "Thoracic aortic aneurysm repair (ascending, arch, descending): case setup",
    aliases: [
      "thoracic aortic aneurysm",
      "ascending aortic aneurysm",
      "aortic root replacement",
      "Bentall",
      "valve-sparing root replacement",
      "aortic arch replacement",
      "hemiarch",
      "descending thoracic aneurysm open",
      "circulatory arrest",
    ],
    summary:
      "Plan arterial lines around the cannulation and the lesion; ascending and arch on CPB with circulatory arrest and cerebral perfusion; descending through a left thoracotomy with lung isolation, partial bypass or shunt, CSF drain and short clamp time; control BP throughout.",
    jaffeSection: "6.3",
    sources: ["jaffe6-6.3"],
    related: ["setup-aortic-dissection", "setup-cpb", "setup-avr"],
  },
  {
    id: "setup-aortic-dissection",
    title:
      "Acute aortic dissection repair (type A and open type B): case setup",
    aliases: [
      "aortic dissection",
      "type A dissection",
      "type B dissection",
      "Stanford A",
      "acute dissection repair",
      "dissection with tamponade",
    ],
    summary:
      "Before induction: SBP 105–115 (NTG or nitroprusside) and HR 60–80 (esmolol); blunt laryngoscopy hard; tamponade can collapse at induction; arterial lines where the dissection allows; large-bore access and 6–8 units; then manage as thoracic aortic repair.",
    jaffeSection: "6.3",
    sources: ["jaffe6-6.3"],
    related: [
      "setup-thoracic-aortic-aneurysm",
      "setup-cpb",
      "setup-pericardiectomy",
    ],
  },
  {
    id: "setup-endovascular-aortic",
    title: "Endovascular aortic stent grafting (TEVAR and EVAR): case setup",
    aliases: [
      "TEVAR",
      "EVAR",
      "endovascular aneurysm repair",
      "thoracic endovascular aortic repair",
      "aortic stent graft",
      "endograft",
    ],
    summary:
      "High-risk patients: right radial arterial line (the left brachial may be needed), large-bore access and blood available, plan for rupture with the team; lower MAP to 50–60 (or rapid pacing for ascending targets) during proximal deployment; protect the cord after TEVAR (CSF drain, MAP 90–100, check hip flexion).",
    jaffeSection: "6.3",
    sources: ["jaffe6-6.3"],
    related: [
      "setup-thoracic-aortic-aneurysm",
      "setup-aortic-dissection",
      "setup-tavr",
    ],
  },
  {
    id: "setup-thoracoabdominal-aneurysm",
    title: "Thoracoabdominal aortic aneurysm repair: case setup",
    aliases: [
      "thoracoabdominal aneurysm",
      "TAAA",
      "Crawford repair",
      "thoracoabdominal aortic aneurysm open repair",
      "supraceliac clamp",
    ],
    summary:
      "Lung isolation (DLT mandatory), CSF drain and epidural beforehand, 8–10 units and a rapid infuser, supraceliac clamping is the greatest hemodynamic stress in surgery: nitroprusside and esmolol on, volume up and base excess above −5 before a stepwise release.",
    jaffeSection: "6.3",
    sources: ["jaffe6-6.3"],
    related: [
      "setup-thoracic-aortic-aneurysm",
      "setup-abdominal-aorta",
      "setup-endovascular-aortic",
    ],
  },
  {
    id: "setup-abdominal-aorta",
    title: "Open abdominal aortic aneurysm and aortoiliac repair: case setup",
    aliases: [
      "open AAA repair",
      "abdominal aortic aneurysm",
      "aortobifemoral bypass",
      "aortoiliac occlusive disease",
      "ruptured AAA",
      "aortic tube graft",
      "retroperitoneal AAA",
    ],
    summary:
      "CAD in up to 70%: arterial line in the arm with the higher pressure, epidural with GA, control BP to protect the aneurysm; at clamping lower afterload; before unclamping stop dilators, load volume and start phenylephrine or norepinephrine to MAP about 20% above baseline; ruptured AAA resuscitates to SBP 90–100.",
    jaffeSection: "6.3",
    sources: ["jaffe6-6.3"],
    related: [
      "setup-endovascular-aortic",
      "setup-thoracoabdominal-aneurysm",
      "setup-damage-control-laparotomy",
    ],
  },
  {
    id: "setup-infrainguinal-bypass",
    title:
      "Infrainguinal arterial bypass (femoral-popliteal, femoral-distal): case setup",
    aliases: [
      "fem-pop bypass",
      "femoral popliteal bypass",
      "femoral distal bypass",
      "infrainguinal bypass",
      "lower extremity bypass",
      "tibial bypass",
    ],
    summary:
      "Assume CAD; regional anesthesia may favor graft survival (no mortality difference); stable hemodynamics, normothermia and normovolemia; avoid overhydration with neuraxial blocks.",
    jaffeSection: "6.3",
    sources: ["jaffe6-6.3"],
    related: [
      "setup-arterial-embolectomy",
      "setup-abdominal-aorta",
      "setup-lumbar-sympathectomy",
    ],
  },
  {
    id: "setup-arterial-embolectomy",
    title: "Arterial embolectomy (acute limb ischemia): case setup",
    aliases: [
      "embolectomy",
      "femoral embolectomy",
      "acute limb ischemia",
      "Fogarty embolectomy",
      "brachial embolectomy",
      "thrombectomy arterial",
    ],
    summary:
      "Heparinized at diagnosis, often AF or recent MI; plan for reperfusion acidosis, hyperkalemia and myoglobinuria; cardiac causes dominate a 10–40% mortality.",
    jaffeSection: "6.3",
    sources: ["jaffe6-6.3"],
    related: [
      "setup-infrainguinal-bypass",
      "setup-mitral-valve",
      "setup-venous-thrombectomy",
    ],
  },
  {
    id: "setup-lumbar-sympathectomy",
    title: "Lumbar sympathectomy: case setup",
    aliases: [
      "lumbar sympathectomy",
      "sympathectomy for causalgia",
      "L2 L3 ganglionectomy",
      "sympathectomy for rest pain",
    ],
    summary:
      "Uncommon: causalgia, inoperable limb ischemia, vasospasm; retroperitoneal flank, posterior (prone) or transperitoneal approach; anesthesia as for peripheral vascular surgery (regional or GA).",
    jaffeSection: "6.3",
    sources: ["jaffe6-6.3"],
    related: ["setup-infrainguinal-bypass", "setup-abdominal-aorta"],
  },
  {
    id: "setup-venous-thrombectomy",
    title: "Venous thrombectomy and thrombosed vein excision: case setup",
    aliases: [
      "venous thrombectomy",
      "iliofemoral thrombectomy",
      "phlegmasia cerulea dolens",
      "thrombophlebitis excision",
      "saphenous vein excision",
    ],
    summary:
      "Massive DVT threatening the limb: GA with positive pressure may reduce embolism during extraction; patients are heparinized; septic phlebitis needs culture-guided antibiotics.",
    jaffeSection: "6.3",
    sources: ["jaffe6-6.3"],
    related: ["setup-arterial-embolectomy", "setup-infrainguinal-bypass"],
  },
  {
    id: "setup-portosystemic-shunt",
    title:
      "Portosystemic shunt surgery (portacaval, splenorenal, mesocaval, Warren): case setup",
    aliases: [
      "portacaval shunt",
      "splenorenal shunt",
      "distal splenorenal shunt",
      "Warren shunt",
      "mesocaval shunt",
      "portal hypertension surgery",
      "variceal bleeding surgery",
    ],
    summary:
      "Cirrhotic, hyperdynamic and coagulopathic, often bleeding: rapid sequence, two large-bore lines with a rapid infuser and cell saver, 8–10 units plus FFP, platelets and cryo; no esophageal probes; expect hypotension when ascites drains.",
    jaffeSection: "6.3",
    sources: ["jaffe6-6.3"],
    related: [
      "setup-portal-devascularization",
      "setup-liver-transplant",
      "setup-damage-control-laparotomy",
    ],
  },
  {
    id: "setup-portal-devascularization",
    title:
      "Nonshunt procedures for variceal bleeding (Sugiura, Hassab, esophageal transection): case setup",
    aliases: [
      "Sugiura procedure",
      "Hassab procedure",
      "esophageal transection",
      "esophagogastric devascularization",
      "variceal devascularization",
    ],
    summary:
      "Same cirrhotic physiology as shunt surgery with 1000–2000 mL expected blood loss; the Sugiura thoracic stage adds a left thoracotomy.",
    jaffeSection: "6.3",
    sources: ["jaffe6-6.3"],
    related: ["setup-portosystemic-shunt", "setup-esophagectomy"],
  },
  {
    id: "setup-av-fistula",
    title: "Arteriovenous fistula and graft for hemodialysis: case setup",
    aliases: [
      "AV fistula",
      "arteriovenous fistula",
      "Brescia-Cimino",
      "AV graft",
      "dialysis access",
      "brachiocephalic fistula",
      "fistula revision",
    ],
    summary:
      "ESRD patients (ASA III–IV) returning often: check potassium and the last dialysis; local, upper extremity block or GA; no IV or BP cuff on the operative arm; succinylcholine only if K⁺ under 5.5.",
    jaffeSection: "6.3",
    sources: ["jaffe6-6.3"],
    related: [
      "setup-vascular-access-port",
      "block-axillary",
      "block-supraclavicular",
    ],
  },
  {
    id: "setup-vascular-access-port",
    title: "Tunneled central catheter and implanted port placement: case setup",
    aliases: [
      "port placement",
      "Mediport",
      "Portacath",
      "Hickman catheter",
      "Broviac",
      "tunneled dialysis catheter",
      "PermCath",
      "central line tunneled",
    ],
    summary:
      "Usually local with IV sedation in slight Trendelenburg under fluoroscopy; watch for ectopy as the wire passes, pneumothorax and arterial puncture; GA or block mainly for renal failure or other high-risk patients.",
    jaffeSection: "6.3",
    sources: ["jaffe6-6.3"],
    related: ["setup-av-fistula"],
  },
  {
    id: "setup-varicose-veins",
    title:
      "Varicose vein stripping, ablation and perforator ligation: case setup",
    aliases: [
      "varicose vein stripping",
      "vein stripping",
      "stab avulsion",
      "high ligation and stripping",
      "perforator ligation",
      "saphenous vein ablation",
      "SEPS",
    ],
    summary:
      "Healthy patients; GA (LMA often), spinal or epidural, or surgeon's tumescent local; avoid large hyperbaric intrathecal doses (cauda equina); expect urinary retention after regional.",
    jaffeSection: "6.3",
    sources: ["jaffe6-6.3"],
    related: ["setup-venous-thrombectomy", "setup-infrainguinal-bypass"],
  },
  {
    id: "setup-heart-transplant",
    title: "Heart transplantation: case setup",
    aliases: [
      "heart transplant",
      "orthotopic heart transplant",
      "cardiac transplantation",
      "OHT",
      "LVAD explant transplant",
    ],
    summary:
      "End-stage heart failure, often on inotropes, a VAD or ECMO: arterial line before induction, slow full-stomach induction with epinephrine support, avoid bradycardia; after bypass the denervated heart needs isoproterenol or epinephrine to HR 100–120 and RV support for pulmonary hypertension; expect bleeding.",
    jaffeSection: "6.4",
    sources: ["jaffe6-6.4"],
    related: ["setup-cpb", "setup-lung-transplant", "setup-tricuspid-valve"],
  },
  {
    id: "setup-lung-transplant",
    title: "Lung transplantation (single and bilateral sequential): case setup",
    aliases: [
      "lung transplant",
      "single lung transplant",
      "bilateral lung transplant",
      "BSLT",
      "double lung transplant",
      "lung transplantation CPB",
    ],
    summary:
      "Predict CPB need (room-air PaO₂ under 45, little perfusion to the other lung, mean PAP over 40, PVR over 5); induce only once the donor lungs are confirmed; guard PVR (no hypoxemia, acidosis, hypercarbia or light anesthesia); PA clamping can cause RV failure; ventilate the new lung gently with low FiO₂.",
    jaffeSection: "6.4",
    sources: ["jaffe6-6.4", "jaffe6-5.0"],
    related: [
      "setup-heart-lung-transplant",
      "setup-lung-resection",
      "setup-cpb",
    ],
  },
  {
    id: "setup-heart-lung-transplant",
    title: "Heart-lung transplantation: case setup",
    aliases: [
      "heart lung transplant",
      "heart-lung transplantation",
      "Eisenmenger transplant",
      "en bloc heart lung",
    ],
    summary:
      "Eisenmenger or primary pulmonary hypertension with heart failure: guard PVR at induction, no N₂O or IV air (right-to-left shunts), 8.0 mm or larger tube; on CPB; after reperfusion ventilate the new lungs gently and pace the denervated heart to 100–120.",
    jaffeSection: "6.4",
    sources: ["jaffe6-6.4"],
    related: ["setup-heart-transplant", "setup-lung-transplant", "setup-cpb"],
  },
  {
    id: "setup-ovarian-cancer-staging",
    title:
      "Staging and cytoreductive laparotomy for ovarian, tubal and peritoneal cancer: case setup",
    aliases: [
      "ovarian cancer debulking",
      "cytoreductive surgery",
      "staging laparotomy",
      "TAH BSO omentectomy",
      "ovarian cancer surgery",
      "primary debulking",
    ],
    summary:
      "Ascites, effusions and big fluid shifts: full-stomach precautions with ascites, two large IVs, goal-directed fluid (third space up to 10–15 mL/kg/h), hypotension when ascites drains, blood loss often over 1 L; epidural or TAP and multimodal analgesia.",
    jaffeSection: "8.1",
    sources: ["jaffe6-8.1", "label-bloxiverz"],
    related: [
      "setup-ovarian-second-look",
      "setup-pelvic-exenteration",
      "setup-laparotomy",
    ],
  },
  {
    id: "setup-ovarian-second-look",
    title:
      "Interval, secondary cytoreductive and second-look laparotomy: case setup",
    aliases: [
      "interval debulking",
      "secondary cytoreduction",
      "second look laparotomy",
      "neoadjuvant chemotherapy debulking",
      "intraperitoneal port placement",
    ],
    summary:
      "After 3–6 cycles of chemotherapy: check bleomycin lungs (FiO₂ at or below 39%), anthracycline heart, neuropathy, marrow and kidneys; steroid cover if needed; anesthesia as for primary cytoreduction.",
    jaffeSection: "8.1",
    sources: ["jaffe6-8.1", "label-bloxiverz"],
    related: ["setup-ovarian-cancer-staging", "setup-vascular-access-port"],
  },
  {
    id: "setup-radical-vulvectomy",
    title: "Radical vulvectomy and groin node dissection: case setup",
    aliases: [
      "radical vulvectomy",
      "vulvar cancer surgery",
      "hemivulvectomy",
      "inguinofemoral lymphadenectomy",
      "groin node dissection",
      "vulvar sentinel node",
    ],
    summary:
      "Elderly patients with hypertension, diabetes and obesity; GA, epidural or CSE (hyperbaric bupivacaine 10–12 mg ± morphine 0.1–0.2 mg to T10); femoral vessel injury can bleed fast; VTE risk.",
    jaffeSection: "8.1",
    sources: ["jaffe6-8.1"],
    related: [
      "setup-pelvic-exenteration",
      "setup-cervical-conization",
      "setup-ovarian-cancer-staging",
    ],
  },
  {
    id: "setup-cervical-conization",
    title:
      "Cervical conization and laser therapy to the vulva, vagina and cervix: case setup",
    aliases: [
      "cone biopsy",
      "cervical conization",
      "LEEP",
      "laser conization",
      "laser vaporization vulva",
      "CO2 laser cervix",
      "conization in pregnancy",
    ],
    summary:
      "Short lithotomy cases: MAC, LMA or GA, or spinal to T10 (hyperbaric bupivacaine 10–12 mg); laser precautions (goggles for all, FiO₂ at or below 0.3); in pregnancy prefer regional, left uterine displacement after 20 weeks and no vasoconstrictor injection.",
    jaffeSection: "8.1",
    sources: ["jaffe6-8.1"],
    related: ["setup-radical-vulvectomy", "setup-molar-evacuation"],
  },
  {
    id: "setup-molar-evacuation",
    title:
      "Suction curettage for gestational trophoblastic disease (molar pregnancy): case setup",
    aliases: [
      "molar pregnancy evacuation",
      "hydatidiform mole",
      "suction curettage mole",
      "gestational trophoblastic disease",
      "trophoblastic embolization",
    ],
    summary:
      "Check for preeclampsia (25%), hyperthyroidism (5%), hypovolemia and anemia; rapid sequence with BP control; oxytocin halfway, under 1 MAC volatile; large moles (over 16 weeks) risk trophoblastic embolization and pulmonary edema, so go easy on fluids and consider TEE or CVP.",
    jaffeSection: "8.1",
    sources: ["jaffe6-8.1"],
    related: ["setup-cervical-conization", "setup-ovarian-second-look"],
  },
  {
    id: "setup-pelvic-exenteration",
    title: "Pelvic exenteration (total, anterior, posterior): case setup",
    aliases: [
      "pelvic exenteration",
      "total pelvic exenteration",
      "anterior exenteration",
      "posterior exenteration",
      "recurrent cervical cancer surgery",
    ],
    summary:
      "8–12 h, blood loss 1200–4000 mL (median 5 units): two large-bore IVs and a rapid infuser, arterial line and CVP, ionized calcium and potassium with transfusion, PEEP 5–7, warmth; may stop early if the tumor is unresectable; usually ICU.",
    jaffeSection: "8.1",
    sources: ["jaffe6-8.1"],
    related: [
      "setup-radical-hysterectomy",
      "setup-ovarian-cancer-staging",
      "setup-proctocolectomy",
    ],
  },
  {
    id: "setup-uterine-cancer-staging",
    title:
      "Hysterectomy and staging for uterine (endometrial) cancer, open or laparoscopic: case setup",
    aliases: [
      "endometrial cancer staging",
      "TAH BSO endometrial cancer",
      "laparoscopic hysterectomy cancer",
      "robotic hysterectomy endometrial",
      "uterine cancer surgery",
    ],
    summary:
      "Older, often obese, diabetic and hypertensive patients; laparoscopic or robotic in steep Trendelenburg with arms tucked (watch for argon subcutaneous emphysema of the face and neck); open cases with epidural or TAP; pelvic vessel injury can bleed heavily.",
    jaffeSection: "8.1",
    sources: ["jaffe6-8.1", "label-bloxiverz"],
    related: [
      "setup-robotic-gyn-oncology",
      "setup-radical-hysterectomy",
      "setup-ovarian-cancer-staging",
    ],
  },
  {
    id: "setup-radical-hysterectomy",
    title: "Radical hysterectomy, open or laparoscopic/robotic: case setup",
    aliases: [
      "radical hysterectomy",
      "Wertheim hysterectomy",
      "cervical cancer surgery",
      "robotic radical hysterectomy",
      "oophoropexy",
    ],
    summary:
      "Younger women with early cervical cancer: nodes first (frozen section may abort the case); open blood loss 500–1500 mL, laparoscopic 100–500 mL in steep Trendelenburg; epidural or TAP for open; bladder dysfunction is common after.",
    jaffeSection: "8.1",
    sources: ["jaffe6-8.1", "label-bloxiverz"],
    related: [
      "setup-pelvic-exenteration",
      "setup-uterine-cancer-staging",
      "setup-robotic-gyn-oncology",
    ],
  },
  {
    id: "setup-robotic-gyn-oncology",
    title:
      "Laparoscopic and robotic surgery in gynecologic oncology: case setup",
    aliases: [
      "robotic gynecologic oncology",
      "endometrial cancer",
      "laparoscopic staging",
      "robotic lymphadenectomy",
      "minimally invasive gynecologic oncology",
      "robotic gyn onc",
    ],
    summary:
      "Long insufflation in steep Trendelenburg with the patient tucked and inaccessible: GA, secure padding (brachial plexus), watch for subcutaneous emphysema, pneumomediastinum and gas embolism; be ready for rapid conversion to laparotomy.",
    jaffeSection: "8.1",
    sources: ["jaffe6-8.1", "jaffe6-8.2"],
    related: [
      "setup-uterine-cancer-staging",
      "setup-radical-hysterectomy",
      "setup-interstitial-implants",
    ],
  },
  {
    id: "setup-interstitial-implants",
    title:
      "Interstitial perineal brachytherapy implants (Syed-Neblett, MUPIT): case setup",
    aliases: [
      "interstitial implants",
      "brachytherapy implant",
      "Syed template",
      "MUPIT",
      "perineal template implant",
      "tandem and ovoids",
    ],
    summary:
      "Two teams with laparotomy or laparoscopy guiding needles placed through a perineal template; GA or regional, keep the patient still during insertion; an epidural helps the very painful bed-bound days that follow in a shielded room.",
    jaffeSection: "8.1",
    sources: ["jaffe6-8.1"],
    related: [
      "setup-robotic-gyn-oncology",
      "setup-radical-hysterectomy",
      "setup-pelvic-exenteration",
    ],
  },
  {
    id: "setup-dilation-curettage",
    title:
      "Dilation and curettage (D&C) and first-trimester suction termination: case setup",
    aliases: [
      "D&C",
      "dilation and curettage",
      "suction curettage",
      "therapeutic abortion",
      "missed abortion",
      "incomplete abortion",
      "endometrial sampling",
    ],
    summary:
      "Short lithotomy case: MAC, spinal to T10 or GA with an LMA; watch for vagal bradycardia on cervical dilation; rapid sequence from 20 weeks; keep volatile under 1 MAC (atony); severe pain afterwards suggests perforation.",
    jaffeSection: "8.2",
    sources: ["jaffe6-8.2"],
    related: [
      "setup-dilation-evacuation",
      "setup-hysteroscopy",
      "setup-molar-evacuation",
    ],
  },
  {
    id: "setup-dilation-evacuation",
    title: "Second-trimester dilation and evacuation (D&E): case setup",
    aliases: [
      "D&E",
      "dilation and evacuation",
      "second trimester termination",
      "therapeutic abortion second trimester",
    ],
    summary:
      "Often GA: rapid sequence from 20 weeks, left uterine displacement after 20 weeks, volatile under 1 MAC, oxytocin infusion (the uterus responds more after 20 weeks), methylergonovine IM only.",
    jaffeSection: "8.2",
    sources: ["jaffe6-8.2"],
    related: ["setup-dilation-curettage", "setup-molar-evacuation"],
  },
  {
    id: "setup-hysteroscopy",
    title: "Diagnostic and operative hysteroscopy: case setup",
    aliases: [
      "hysteroscopy",
      "operative hysteroscopy",
      "hysteroscopic myomectomy",
      "hysteroscopic polypectomy",
      "TCRE",
      "distension media absorption",
    ],
    summary:
      "Track the fluid deficit with the surgeon: stop near 500 mL of hypotonic or 1000 mL of isotonic medium (suggested maxima 1000 and 2500 mL); risks are hyponatremia, pulmonary and cerebral edema; a sudden rise in deficit may mean perforation; vagal bradycardia on dilation.",
    jaffeSection: "8.2",
    sources: ["jaffe6-8.2"],
    related: ["setup-dilation-curettage", "setup-cervical-conization"],
  },
  {
    id: "setup-pelvic-laparotomy",
    title:
      "Pelvic laparotomy for benign disease (myomectomy, ovarian cystectomy, colpopexy, presacral neurectomy): case setup",
    aliases: [
      "myomectomy",
      "abdominal myomectomy",
      "ovarian cystectomy",
      "oophorectomy",
      "abdominal sacrocolpopexy",
      "Moschcowitz",
      "presacral neurectomy",
      "Pfannenstiel laparotomy",
    ],
    summary:
      "Good relaxation for packing and closure; myoma injection of epinephrine (tachycardia, hypertension) or vasopressin (bradycardia, hypertension) changes hemodynamics; check hypovolemia from preop bleeding; TAP or epidural analgesia.",
    jaffeSection: "8.2",
    sources: ["jaffe6-8.2"],
    related: [
      "setup-ectopic-pregnancy",
      "setup-gyn-hysterectomy",
      "setup-infertility-surgery",
    ],
  },
  {
    id: "setup-ectopic-pregnancy",
    title: "Ruptured ectopic pregnancy (laparoscopy or laparotomy): case setup",
    aliases: [
      "ectopic pregnancy",
      "ruptured ectopic",
      "salpingectomy",
      "salpingostomy",
      "hemoperitoneum gynecologic",
    ],
    summary:
      "Possibly hemorrhagic shock and full stomach: rapid sequence with ketamine 1–2 mg/kg or etomidate, large-bore access, no neuraxial block when unstable; laparotomy if unstable.",
    jaffeSection: "8.2",
    sources: ["jaffe6-8.2"],
    related: [
      "setup-lap-adnexal",
      "setup-pelvic-laparotomy",
      "setup-dilation-curettage",
      "hemorrhage",
    ],
  },
  {
    id: "setup-oocyte-retrieval",
    title: "Transvaginal oocyte retrieval: case setup",
    aliases: [
      "oocyte retrieval",
      "egg retrieval",
      "TVOR",
      "IVF retrieval",
      "follicle aspiration",
    ],
    summary:
      "Healthy patients, 10–30 min of deep sedation (propofol 50–200 mcg/kg/min ± midazolam and fentanyl) so they lie perfectly still while follicles are punctured; no NSAIDs if a fresh embryo transfer is planned.",
    jaffeSection: "8.2",
    sources: ["jaffe6-8.2"],
    related: ["setup-infertility-surgery", "setup-hysteroscopy"],
  },
  {
    id: "setup-infertility-surgery",
    title:
      "Infertility operations and laparoscopic assisted reproduction (fimbrioplasty, tubal reanastomosis, GIFT, ZIFT): case setup",
    aliases: [
      "tubal reanastomosis",
      "fimbrioplasty",
      "metroplasty",
      "proximal tubal cannulation",
      "GIFT",
      "ZIFT",
      "chromopertubation",
      "tubal reversal",
    ],
    summary:
      "Young healthy patients: GA with controlled ventilation for laparoscopy (pneumoperitoneum and Trendelenburg), regional possible for simple laparotomy; anesthetic agents including N₂O do not affect fertilization rates.",
    jaffeSection: "8.2",
    sources: ["jaffe6-8.2"],
    related: [
      "setup-oocyte-retrieval",
      "setup-pelvic-laparotomy",
      "setup-hysteroscopy",
    ],
  },
  {
    id: "setup-gyn-hysterectomy",
    title:
      "Hysterectomy for benign disease (vaginal, abdominal, laparoscopic, robotic): case setup",
    aliases: [
      "hysterectomy",
      "vaginal hysterectomy",
      "abdominal hysterectomy",
      "TAH",
      "TLH",
      "LAVH",
      "robotic hysterectomy",
      "supracervical hysterectomy",
    ],
    summary:
      "Laparoscopic and robotic cases need GA; spinal, epidural or CSE suit normovolemic patients for Pfannenstiel or vaginal hysterectomy (T4–T6); watch vagal bradycardia with cervical traction and hypertension or arrhythmias from vasoconstrictor injection; high PONV risk.",
    jaffeSection: "8.2",
    sources: ["jaffe6-8.2"],
    related: [
      "setup-lap-hysterectomy",
      "setup-pelvic-laparotomy",
      "setup-uterine-cancer-staging",
      "setup-infertility-surgery",
    ],
  },
  {
    id: "setup-prolapse-repair",
    title:
      "Pelvic organ prolapse repair (colporrhaphy, enterocele, vault suspension, sacrocolpopexy, colpocleisis): case setup",
    aliases: [
      "anterior colporrhaphy",
      "posterior colporrhaphy",
      "A&P repair",
      "enterocele repair",
      "sacrospinous ligament suspension",
      "uterosacral ligament suspension",
      "sacrocolpopexy",
      "colpocleisis",
      "LeFort colpocleisis",
      "paravaginal repair",
    ],
    summary:
      "Older women in high lithotomy: spinal, epidural or GA; good relaxation (low abdominal pressure) for enterocele reduction; vasoconstrictor injection shifts HR and BP; laparoscopic or robotic sacrocolpopexy adds steep Trendelenburg.",
    jaffeSection: "8.2",
    sources: ["jaffe6-8.2"],
    related: [
      "setup-lap-sacrocolpopexy",
      "setup-stress-incontinence",
      "setup-gyn-hysterectomy",
      "setup-pelvic-laparotomy",
    ],
  },
  {
    id: "setup-stress-incontinence",
    title:
      "Operations for stress urinary incontinence (midurethral sling, TVT, TOT, Burch, pubovaginal sling): case setup",
    aliases: [
      "TVT",
      "tension-free vaginal tape",
      "TOT",
      "transobturator tape",
      "midurethral sling",
      "Burch colposuspension",
      "pubovaginal sling",
      "Kelly plication",
      "bladder neck suspension",
    ],
    summary:
      "Midurethral slings can be done under local with sedation, regional or GA; cystoscopy checks the needle path; vasoconstrictor injection shifts HR and BP; abdominal approaches (Burch) need T4.",
    jaffeSection: "8.2",
    sources: ["jaffe6-8.2"],
    related: ["setup-prolapse-repair", "setup-gyn-hysterectomy"],
  },
  {
    id: "setup-labor-epidural",
    title:
      "Labor epidural (neuraxial labor analgesia: epidural, CSE, DPE): case setup",
    aliases: [
      "labor epidural",
      "labour epidural",
      "epidural for labor",
      "labor analgesia",
      "neuraxial labor analgesia",
      "CSE for labor",
      "combined spinal epidural for labor",
      "dural puncture epidural",
      "vaginal delivery",
      "walking epidural",
    ],
    summary:
      "Lumbar epidural, CSE or DPE with dilute local anesthetic plus opioid (bupivacaine 0.0625–0.125% or ropivacaine 0.08–0.2% with fentanyl). Test dose just after a contraction, then 5–15 mL in 5 mL steps with BP every 2–3 min. Maintain by PIEB, PCEA or infusion; watch for hypotension, a failing block, LAST and a high block.",
    jaffeSection: "",
    sources: ["chestnut6-ch23", "mm7-ch41"],
    related: [
      "labor-epidural",
      "ob-neuraxial",
      "setup-cesarean",
      "last",
      "gas-anticoag-table",
      "neuraxial-anatomy",
    ],
  },
  {
    id: "setup-cesarean",
    title: "Cesarean section (lower segment and classical): case setup",
    aliases: [
      "cesarean section",
      "C-section",
      "C/S",
      "cesarean delivery",
      "CS",
      "stat cesarean",
      "crash cesarean",
      "classical cesarean",
      "repeat cesarean",
    ],
    summary:
      "Spinal is preferred (hyperbaric bupivacaine 11–12 mg + fentanyl + morphine 0.1–0.15 mg to T4) with phenylephrine infusion and left uterine displacement; extend a working epidural with 2% lidocaine-epinephrine-bicarbonate or 3% chloroprocaine; GA by rapid sequence only when needed, with a failed-intubation plan ready.",
    jaffeSection: "8.3",
    sources: ["jaffe6-8.3", "label-bloxiverz"],
    related: [
      "setup-postpartum-hemorrhage",
      "labor-epidural",
      "ob-neuraxial",
      "failed-airway",
    ],
  },
  {
    id: "setup-postpartum-hemorrhage",
    title:
      "Postpartum hemorrhage and emergency obstetric hysterectomy: case setup",
    aliases: [
      "postpartum hemorrhage",
      "PPH",
      "obstetric hysterectomy",
      "peripartum hysterectomy",
      "uterine atony",
      "placenta accreta hysterectomy",
      "B-Lynch",
      "Bakri balloon",
    ],
    summary:
      "Causes: atony, retained products, lacerations, coagulopathy. Treat atony and resuscitate at the same time (massive transfusion, tranexamic acid, fibrinogen); temporize (packing, Bakri, B-Lynch, embolization); hysterectomy blood loss 3000–4000 mL.",
    jaffeSection: "8.3",
    sources: ["jaffe6-8.3"],
    related: [
      "setup-cesarean",
      "setup-uterine-rupture",
      "setup-retained-placenta",
      "hemorrhage",
    ],
  },
  {
    id: "setup-uterine-rupture",
    title: "Repair of uterine rupture: case setup",
    aliases: [
      "uterine rupture",
      "ruptured uterus",
      "scar dehiscence",
      "TOLAC rupture",
    ],
    summary:
      "True emergency: fetal mortality 35–45%, often loss of fetal heart tones; O₂, aggressive resuscitation and transfusion (over 5 units in 58%), rapid-sequence GA, DIC monitoring; check the bladder (about 10% lacerated).",
    jaffeSection: "8.3",
    sources: ["jaffe6-8.3"],
    related: ["setup-postpartum-hemorrhage", "setup-cesarean"],
  },
  {
    id: "setup-postpartum-tubal-ligation",
    title: "Postpartum tubal ligation: case setup",
    aliases: [
      "postpartum tubal ligation",
      "PPTL",
      "tubal ligation postpartum",
      "Pomeroy tubal ligation",
      "sterilization postpartum",
    ],
    summary:
      "Reuse a working labor epidural (2% lidocaine with epinephrine or 3% chloroprocaine 15–20 mL), otherwise spinal (hyperbaric bupivacaine 7.5–10 mg to T6); treat as full stomach 8–24 h after delivery; postpartum hemorrhage can start without warning.",
    jaffeSection: "8.3",
    sources: ["jaffe6-8.3"],
    related: ["setup-cesarean", "labor-epidural"],
  },
  {
    id: "setup-obstetric-lacerations",
    title:
      "Repair of vaginal, cervical and perineal lacerations after delivery: case setup",
    aliases: [
      "perineal laceration repair",
      "fourth degree laceration",
      "third degree tear",
      "cervical laceration",
      "vaginal laceration repair",
      "OASIS repair",
    ],
    summary:
      "Hidden blood loss is common: resuscitate before anesthesia; top up a working epidural (1.5–2% lidocaine 10–15 mL, sitting), or spinal with bupivacaine 7.5 mg (10 mg for extensive tears); rapid sequence with ketamine or etomidate if bleeding.",
    jaffeSection: "8.3",
    sources: ["jaffe6-8.3"],
    related: ["setup-postpartum-hemorrhage", "setup-retained-placenta"],
  },
  {
    id: "setup-cerclage",
    title:
      "Cervical cerclage (McDonald, Shirodkar; elective and rescue): case setup",
    aliases: [
      "cervical cerclage",
      "cerclage",
      "McDonald cerclage",
      "Shirodkar cerclage",
      "rescue cerclage",
      "cervical insufficiency",
    ],
    summary:
      "Pregnant at 14–24 weeks: spinal is ideal (hyperbaric bupivacaine 7.5–10 mg to T8–T10); keep maternal BP and SpO₂ normal; rapid sequence and a tube beyond 16–18 weeks if GA; left uterine displacement after 20 weeks; GA with volatile if bulging membranes need uterine relaxation.",
    jaffeSection: "8.3",
    sources: ["jaffe6-8.3"],
    related: ["setup-cesarean", "setup-dilation-evacuation"],
  },
  {
    id: "setup-retained-placenta",
    title:
      "Manual removal of retained placenta and placental fragments: case setup",
    aliases: [
      "retained placenta",
      "manual removal of placenta",
      "retained products postpartum",
      "placenta accreta bleeding",
      "postpartum curettage",
    ],
    summary:
      "Resuscitate first (blood loss 300–900 mL, brisk); options range from sedation to extended epidural or spinal to rapid-sequence GA; NTG 100 mcg IV (or 400 mcg SL) relaxes the uterus; ketamine over 1.5 mg/kg may raise uterine tone; oxytocin after removal.",
    jaffeSection: "8.3",
    sources: ["jaffe6-8.3"],
    related: [
      "setup-postpartum-hemorrhage",
      "setup-uterine-inversion",
      "setup-obstetric-lacerations",
    ],
  },
  {
    id: "setup-uterine-inversion",
    title: "Management of acute uterine inversion: case setup",
    aliases: [
      "uterine inversion",
      "inverted uterus",
      "Johnson maneuver",
      "Huntington procedure",
      "Haultain procedure",
    ],
    summary:
      "Shock out of proportion to visible bleeding (vagal traction plus 250–3000 mL loss): resuscitate and relax the uterus at the same time (stop oxytocin; NTG 50–200 mcg IV, terbutaline or magnesium, or volatile GA); after replacement, switch to uterotonics.",
    jaffeSection: "8.3",
    sources: ["jaffe6-8.3"],
    related: ["setup-retained-placenta", "setup-postpartum-hemorrhage"],
  },
  {
    id: "setup-lap-endometriosis",
    title: "Laparoscopic surgery for endometriosis (± robotic): case setup",
    aliases: [
      "endometriosis excision",
      "laparoscopic endometriosis",
      "deep infiltrating endometriosis",
      "DIE",
      "endometrioma cystectomy",
      "bladder endometriosis",
      "diaphragmatic endometriosis",
      "thoracic endometriosis",
    ],
    summary:
      "GETA in steep Trendelenburg, often for chronic pelvic pain (consider ketamine); large hydrodissection volumes can be absorbed; diaphragmatic or thoracic disease may need one-lung ventilation with a VATS; ureter, bladder and bowel injury risks.",
    jaffeSection: "8.4",
    sources: ["jaffe6-8.4"],
    related: ["setup-lap-hysterectomy", "setup-vats", "setup-lap-appendectomy"],
  },
  {
    id: "setup-lap-adnexal",
    title:
      "Laparoscopy for ectopic pregnancy or adnexal mass (salpingostomy, salpingectomy, hydrosalpinx, tubo-ovarian abscess): case setup",
    aliases: [
      "laparoscopic salpingostomy",
      "laparoscopic salpingectomy",
      "unruptured ectopic",
      "adnexal mass laparoscopy",
      "hydrosalpinx",
      "tubo-ovarian abscess drainage",
      "TOA",
    ],
    summary:
      "Rapid sequence induction for ectopic pregnancy; assess for hypovolemia and cross-match 2 units; dilute vasopressin injected into the mesosalpinx can cause acute hypertension and bradycardia if it enters a vessel.",
    jaffeSection: "8.4",
    sources: ["jaffe6-8.4"],
    related: [
      "setup-ectopic-pregnancy",
      "setup-oocyte-retrieval",
      "hemorrhage",
    ],
  },
  {
    id: "setup-lap-myomectomy",
    title: "Laparoscopic myomectomy: case setup",
    aliases: [
      "myomectomy",
      "laparoscopic myomectomy",
      "fibroids",
      "leiomyoma",
      "laparoscopically assisted myomectomy",
      "LAM",
    ],
    summary:
      "Often anemic from menorrhagia; blood loss 100–600 mL and sometimes severe; the surgeon injects dilute vasopressin into the myometrium, and intravascular vasopressin can cause hypertension, myocardial ischemia, arrhythmias or cardiac arrest.",
    jaffeSection: "8.4",
    sources: ["jaffe6-8.4"],
    related: [
      "setup-lap-hysterectomy",
      "setup-hysteroscopy",
      "setup-infertility-surgery",
    ],
  },
  {
    id: "setup-lap-hysterectomy",
    title:
      "Laparoscopic hysterectomy (TLH, LAVH, supracervical, ± culdoplasty): case setup",
    aliases: [
      "total laparoscopic hysterectomy",
      "TLH",
      "LAVH",
      "laparoscopically assisted vaginal hysterectomy",
      "laparoscopic supracervical hysterectomy",
      "VALH",
      "culdoplasty",
    ],
    summary:
      "GETA in steep Trendelenburg for 2–6 h; blood loss 100–800 mL; pneumoperitoneum is lost during contained morcellation; cystoscopy at the end checks the ureters and bladder.",
    jaffeSection: "8.4",
    sources: ["jaffe6-8.4"],
    related: [
      "setup-gyn-hysterectomy",
      "setup-robotic-gyn-oncology",
      "setup-lap-endometriosis",
    ],
  },
  {
    id: "setup-lap-sacrocolpopexy",
    title:
      "Laparoscopic or robotic sacrocolpopexy (vaginal vault suspension): case setup",
    aliases: [
      "laparoscopic sacrocolpopexy",
      "robotic sacrocolpopexy",
      "vaginal vault suspension",
      "laparoscopic vault suspension",
      "pelvic organ prolapse laparoscopy",
    ],
    summary:
      "Older women in steep Trendelenburg for 2–6 h under GA; blood loss 100–800 mL; presacral dissection near the middle sacral vessels, right ureter and sigmoid.",
    jaffeSection: "8.4",
    sources: ["jaffe6-8.4", "jaffe6-8.2"],
    related: [
      "setup-prolapse-repair",
      "setup-stress-incontinence",
      "setup-lap-hysterectomy",
    ],
  },
  {
    id: "setup-cystoscopy",
    title:
      "Cystoscopy and transurethral bladder procedures (TURBT, fulguration, stone extraction, stricture incision): case setup",
    aliases: [
      "cystoscopy",
      "urethroscopy",
      "TURBT",
      "transurethral resection of bladder tumor",
      "bladder biopsy",
      "retrograde pyelogram",
      "cystolitholapaxy",
      "urethral stricture incision",
    ],
    summary:
      "Short, often outpatient lithotomy cases: topical lidocaine for simple cystoscopy, spinal (sacral to T9–T10) or GA with an LMA for longer work; no succinylcholine in paralyzed patients, and prevent autonomic hyperreflexia with high cord injuries.",
    jaffeSection: "9.0",
    sources: ["jaffe6-9.0"],
    related: ["setup-ureteroscopy", "setup-turp", "setup-cystectomy"],
  },
  {
    id: "setup-ureteroscopy",
    title:
      "Ureteroscopy and nephroscopy (stone extraction, laser lithotripsy, ureteral stricture, stent): case setup",
    aliases: [
      "ureteroscopy",
      "URS",
      "laser lithotripsy",
      "ureteral stone",
      "ureteral stent",
      "holmium laser",
      "ureteral stricture balloon",
      "nephroscopy",
    ],
    summary:
      "Lithotomy, usually outpatient: spinal to T8 or GA (LMA often enough); the shared transurethral plan applies, including autonomic hyperreflexia precautions for cord-injured stone formers.",
    jaffeSection: "9.0",
    sources: ["jaffe6-9.0"],
    related: [
      "setup-cystoscopy",
      "setup-percutaneous-nephrolithotomy",
      "setup-pyeloplasty",
    ],
  },
  {
    id: "setup-percutaneous-nephrolithotomy",
    title: "Percutaneous nephrostomy and nephrolithotomy: case setup",
    aliases: [
      "PCNL",
      "percutaneous nephrolithotomy",
      "percutaneous nephrostomy",
      "nephroscopy percutaneous",
      "staghorn stone",
    ],
    summary:
      "Prone or flank access through the costovertebral angle for upper-tract stones: 2–3 h with about 500 mL blood loss; Jaffe's transurethral plan (spinal, epidural or GA) plus careful prone or lateral positioning.",
    jaffeSection: "9.0",
    sources: ["jaffe6-9.0"],
    related: ["setup-ureteroscopy", "setup-cystoscopy", "setup-nephrectomy"],
  },
  {
    id: "setup-turp",
    title:
      "Transurethral resection of the prostate (TURP) and laser or thermal prostate procedures: case setup",
    aliases: [
      "TURP",
      "transurethral resection of the prostate",
      "bipolar TURP",
      "photoselective vaporization of the prostate",
      "PVP",
      "GreenLight laser",
      "TUVP",
      "TUNA",
      "TUMT",
      "UroLift",
      "TURP syndrome",
    ],
    summary:
      "Spinal to T9 (bupivacaine 12 mg hyperbaric) keeps the patient awake for early signs of TURP syndrome; resection time is limited (Jaffe: ideally 1 h, never over 2 h); monopolar irrigants cause hypotonic hyponatremia, saline with bipolar does not; check sodium.",
    jaffeSection: "9.0",
    sources: ["jaffe6-9.0"],
    related: [
      "setup-cystoscopy",
      "setup-open-prostatectomy",
      "setup-hysteroscopy",
    ],
  },
  {
    id: "setup-open-prostatectomy",
    title:
      "Open prostatectomy (simple suprapubic or retropubic, radical retropubic): case setup",
    aliases: [
      "simple prostatectomy",
      "suprapubic prostatectomy",
      "retropubic prostatectomy",
      "radical retropubic prostatectomy",
      "open radical prostatectomy",
      "RRP",
    ],
    summary:
      "Older men; spinal, epidural, GA or combined to T8–T10; blood loss about 500 mL (simple) or 1500 mL (radical, mostly from the dorsal vein complex): large-bore access, arterial line often, crossmatch by gland size.",
    jaffeSection: "9.0",
    sources: ["jaffe6-9.0"],
    related: [
      "setup-robotic-prostatectomy",
      "setup-turp",
      "block-rectus-sheath",
    ],
  },
  {
    id: "setup-robotic-prostatectomy",
    title: "Robotic-assisted laparoscopic radical prostatectomy: case setup",
    aliases: [
      "robotic prostatectomy",
      "RALP",
      "RARP",
      "da Vinci prostatectomy",
      "laparoscopic radical prostatectomy",
    ],
    summary:
      "GA with intubation and relaxation for hours in steep Trendelenburg with CO₂: recheck the tube after positioning and insufflation, no movement while docked, and watch for airway edema, raised ICP and IOP, subcutaneous emphysema and gas embolism.",
    jaffeSection: "9.0",
    sources: ["jaffe6-9.0"],
    related: [
      "setup-open-prostatectomy",
      "setup-robotic-gyn-oncology",
      "setup-lap-nephrectomy",
    ],
  },
  {
    id: "setup-nephrectomy",
    title:
      "Open nephrectomy (simple, partial, radical, nephroureterectomy): case setup",
    aliases: [
      "nephrectomy",
      "radical nephrectomy",
      "partial nephrectomy",
      "simple nephrectomy",
      "nephroureterectomy",
      "renal cell carcinoma",
      "IVC tumor thrombus",
    ],
    summary:
      "GETA in the lateral flexed position, which can drop BP through caval compression; mannitol 0.5 g/kg before renal vessel clamping; arterial line for partial nephrectomy; watch for pneumothorax; plan epidural, rectus sheath or TAP analgesia.",
    jaffeSection: "9.0",
    sources: ["jaffe6-9.0"],
    related: [
      "setup-lap-nephrectomy",
      "setup-donor-nephrectomy",
      "setup-cpb",
      "block-rectus-sheath",
    ],
  },
  {
    id: "setup-lap-nephrectomy",
    title:
      "Laparoscopic or robotic nephrectomy and partial nephrectomy: case setup",
    aliases: [
      "laparoscopic nephrectomy",
      "robotic partial nephrectomy",
      "hand-assisted nephrectomy",
      "laparoscopic radical nephrectomy",
      "retroperitoneoscopic nephrectomy",
      "laparoscopic nephroureterectomy",
    ],
    summary:
      "GA with intubation and relaxation in the flank position with CO₂ at 14–16 mm Hg: lateral positioning hypotension plus insufflation effects, subcutaneous emphysema and pneumothorax; mannitol before renal clamping for partial nephrectomy.",
    jaffeSection: "9.0",
    sources: ["jaffe6-9.0"],
    related: [
      "setup-nephrectomy",
      "setup-donor-nephrectomy",
      "setup-robotic-prostatectomy",
    ],
  },
  {
    id: "setup-pyeloplasty",
    title:
      "Pyeloplasty and open renal pelvis or upper ureter surgery (pyelolithotomy, ureterolithotomy, transureteroureterostomy): case setup",
    aliases: [
      "pyeloplasty",
      "Anderson-Hynes pyeloplasty",
      "dismembered pyeloplasty",
      "UPJ obstruction",
      "pyelolithotomy",
      "ureterolithotomy",
      "transureteroureterostomy",
      "TUU",
    ],
    summary:
      "Flank or prone (supine midline for transureteroureterostomy), 1–3 h, minimal blood loss but very painful (score 10): GETA, ideally with neuraxial or truncal block analgesia; nephrectomy precautions for positioning and pneumothorax.",
    jaffeSection: "9.0",
    sources: ["jaffe6-9.0"],
    related: ["setup-nephrectomy", "setup-ureteroscopy", "block-tap"],
  },
  {
    id: "setup-cystectomy",
    title:
      "Cystectomy (simple, partial, radical) with ileal conduit or neobladder: case setup",
    aliases: [
      "radical cystectomy",
      "cystoprostatectomy",
      "simple cystectomy",
      "partial cystectomy",
      "ileal conduit",
      "neobladder",
      "orthotopic bladder substitution",
      "urinary diversion",
    ],
    summary:
      "Up to 6 h of open pelvic surgery in older patients: GA combined with an epidural to T4 is often best; blood loss 1000–1500 mL (crossmatch 2–4 U), arterial and central lines, warm fluids and humidified gases; urine output is lost as a volume guide.",
    jaffeSection: "9.0",
    sources: ["jaffe6-9.0"],
    related: [
      "setup-open-prostatectomy",
      "block-rectus-sheath",
      "block-tap",
      "hemorrhage",
    ],
  },
  {
    id: "setup-open-bladder",
    title:
      "Open bladder operations (augmentation cystoplasty, vesicovaginal or enterovesical fistula repair, ureteral reimplantation): case setup",
    aliases: [
      "augmentation cystoplasty",
      "enterocystoplasty",
      "gastrocystoplasty",
      "vesicovaginal fistula repair abdominal",
      "enterovesical fistula",
      "colovesical fistula",
      "ureteral reimplantation",
      "psoas hitch",
    ],
    summary:
      "Lower abdominal surgery of 3–4 h with little blood loss: spinal, epidural, GA or light GA with regional (T10 for the bladder, T4 if the peritoneum is opened); neurogenic bladder patients may have autonomic hyperreflexia.",
    jaffeSection: "9.0",
    sources: ["jaffe6-9.0"],
    related: [
      "setup-cystectomy",
      "setup-urologic-vaginal-surgery",
      "setup-cystoscopy",
    ],
  },
  {
    id: "setup-inguinal-urologic",
    title:
      "Inguinal urologic operations (orchiopexy, radical orchiectomy, varicocele ligation, groin dissection): case setup",
    aliases: [
      "orchiopexy",
      "radical orchiectomy",
      "inguinal orchiectomy",
      "varicocelectomy",
      "spermatic vein ligation",
      "inguinal lymphadenectomy",
      "groin dissection",
      "inguinofemoral lymphadenectomy",
    ],
    summary:
      "Mostly healthy outpatients: local with sedation, spinal or epidural (T6) or GA with an LMA; ilioinguinal block or wound infiltration with 0.25% bupivacaine; keep IV fluid low to avoid urinary retention.",
    jaffeSection: "9.0",
    sources: ["jaffe6-9.0"],
    related: [
      "setup-inguinal-hernia",
      "setup-scrotal-surgery",
      "setup-penile-surgery",
    ],
  },
  {
    id: "setup-penile-surgery",
    title:
      "Penile operations (partial or total penectomy, penile prosthesis): case setup",
    aliases: [
      "penectomy",
      "partial penectomy",
      "penile prosthesis",
      "inflatable penile prosthesis",
      "malleable penile prosthesis",
      "penile implant",
    ],
    summary:
      "Saddle block, caudal, epidural or GA (LMA for short cases); intense stimulation needs a deep plane (hypertension, laryngospasm); prosthesis patients often have diabetes or spinal cord injury (neuropathy, autonomic hyperreflexia).",
    jaffeSection: "9.0",
    sources: ["jaffe6-9.0"],
    related: [
      "setup-inguinal-urologic",
      "setup-scrotal-surgery",
      "setup-perineal-urologic",
    ],
  },
  {
    id: "setup-scrotal-surgery",
    title:
      "Scrotal operations (simple orchiectomy, hydrocelectomy, spermatocelectomy, vasovasostomy, testicular prosthesis, torsion): case setup",
    aliases: [
      "simple orchiectomy",
      "bilateral orchiectomy",
      "hydrocelectomy",
      "spermatocelectomy",
      "vasovasostomy",
      "vasectomy reversal",
      "testicular torsion",
      "testicular prosthesis",
      "scrotal exploration",
    ],
    summary:
      "Short outpatient cases: local with sedation for simple ones, otherwise spinal or epidural to T10 or GA with an LMA and a deep plane; in metastatic prostate cancer check for spinal metastases before neuraxial block. Torsion must be fixed within 6 h.",
    jaffeSection: "9.0",
    sources: ["jaffe6-9.0"],
    related: [
      "setup-inguinal-urologic",
      "setup-penile-surgery",
      "setup-perineal-urologic",
    ],
  },
  {
    id: "setup-perineal-urologic",
    title:
      "Perineal urologic operations (urethroplasty, urethrectomy, artificial urinary sphincter, prostate brachytherapy): case setup",
    aliases: [
      "urethroplasty",
      "buccal mucosa graft urethroplasty",
      "urethrectomy",
      "artificial urinary sphincter",
      "AUS",
      "prostate brachytherapy",
      "prostate seed implant",
      "LDR brachytherapy",
    ],
    summary:
      "Exaggerated lithotomy in mostly healthy patients: saddle spinal, caudal or GA with an LMA and a deep plane; arthritic patients may not tolerate the position awake; hypotension when the legs come down.",
    jaffeSection: "9.0",
    sources: ["jaffe6-9.0"],
    related: [
      "setup-penile-surgery",
      "setup-turp",
      "setup-urologic-vaginal-surgery",
    ],
  },
  {
    id: "setup-urologic-vaginal-surgery",
    title:
      "Urologic vaginal operations (vesicovaginal fistula repair, bladder neck suspension and slings, urethral diverticulum): case setup",
    aliases: [
      "vesicovaginal fistula repair vaginal",
      "Stamey procedure",
      "Raz bladder neck suspension",
      "pubovaginal sling",
      "midurethral sling urology",
      "urethral diverticulectomy",
      "Marshall-Marchetti-Krantz",
      "bladder neck suspension",
    ],
    summary:
      "Lithotomy in healthy women: spinal (T9–T10, higher with a suprapubic incision), epidural or GA; urinary retention follows 20% of incontinence operations; watch for bladder perforation.",
    jaffeSection: "9.0",
    sources: ["jaffe6-9.0"],
    related: [
      "setup-stress-incontinence",
      "setup-open-bladder",
      "setup-prolapse-repair",
    ],
  },
  {
    id: "setup-darrach",
    title:
      "Darrach procedure (distal ulna resection) and Sauvé-Kapandji: case setup",
    aliases: [
      "Darrach",
      "distal ulna resection",
      "Sauvé-Kapandji",
      "DRUJ arthritis",
      "ulnar head resection",
    ],
    summary:
      "Outpatient wrist surgery often in rheumatoid patients: brachial plexus block (avoids a difficult rheumatoid airway) or GA; tourniquet; splint applied before emergence.",
    jaffeSection: "10.1",
    sources: ["jaffe6-10.1"],
    related: [
      "setup-wrist-arthrodesis",
      "setup-rheumatoid-wrist-synovectomy",
      "block-supraclavicular",
      "block-infraclavicular",
      "block-axillary",
    ],
  },
  {
    id: "setup-rheumatoid-wrist-synovectomy",
    title:
      "Dorsal stabilization and extensor synovectomy of the rheumatoid wrist: case setup",
    aliases: [
      "extensor tenosynovectomy",
      "rheumatoid wrist synovectomy",
      "dorsal wrist stabilization",
      "extensor tendon rupture repair",
    ],
    summary:
      "Rheumatoid patients for 2 h of tourniquet surgery: assess cervical spine, TMJ and cricoarytenoid joints; brachial plexus block preferred, awake fiberoptic intubation if GA is needed with a difficult airway.",
    jaffeSection: "10.1",
    sources: ["jaffe6-10.1"],
    related: [
      "setup-darrach",
      "setup-total-wrist-replacement",
      "block-supraclavicular",
      "block-infraclavicular",
      "block-axillary",
    ],
  },
  {
    id: "setup-finger-joint-arthroplasty",
    title:
      "MCP and PIP joint arthroplasty or arthrodesis of the hand: case setup",
    aliases: [
      "MCP arthroplasty",
      "metacarpophalangeal arthroplasty",
      "Swanson implant",
      "PIP arthroplasty",
      "finger joint fusion",
      "interphalangeal arthrodesis",
    ],
    summary:
      "Rheumatoid hands, 2.5 h under tourniquet: brachial plexus block (0.5% bupivacaine or ropivacaine for longer analgesia) or GA with rheumatoid airway precautions; critical splinting before emergence.",
    jaffeSection: "10.1",
    sources: ["jaffe6-10.1"],
    related: [
      "setup-wrist-arthrodesis",
      "setup-thumb-cmc-arthroplasty",
      "block-supraclavicular",
      "block-infraclavicular",
      "block-axillary",
    ],
  },
  {
    id: "setup-wrist-arthrodesis",
    title:
      "Wrist arthrodesis (total or partial, proximal row carpectomy alternative): case setup",
    aliases: [
      "wrist fusion",
      "total wrist arthrodesis",
      "radiolunate fusion",
      "four-corner fusion",
      "scaphotrapeziotrapezoid fusion",
      "STT fusion",
      "SLAC wrist",
      "SNAC wrist",
      "Kienböck",
    ],
    summary:
      "2 h under tourniquet; iliac crest graft adds a second painful site and more blood loss: combine a brachial plexus block with GA when the iliac crest is used; rheumatoid airway precautions.",
    jaffeSection: "10.1",
    sources: ["jaffe6-10.1"],
    related: [
      "setup-darrach",
      "setup-total-wrist-replacement",
      "setup-hand-fracture-fixation",
      "block-supraclavicular",
      "block-infraclavicular",
      "block-axillary",
    ],
  },
  {
    id: "setup-total-wrist-replacement",
    title: "Total wrist replacement: case setup",
    aliases: ["total wrist arthroplasty", "TWR", "wrist replacement"],
    summary:
      "Low-demand rheumatoid patients (often the dominant hand, with the other wrist fused): 2 h under tourniquet; brachial plexus block or GA with rheumatoid airway precautions; intraop radiographs.",
    jaffeSection: "10.1",
    sources: ["jaffe6-10.1"],
    related: [
      "setup-wrist-arthrodesis",
      "setup-rheumatoid-wrist-synovectomy",
      "block-supraclavicular",
      "block-infraclavicular",
      "block-axillary",
    ],
  },
  {
    id: "setup-thumb-cmc-arthroplasty",
    title:
      "Thumb carpometacarpal arthroplasty, fusion or stabilization: case setup",
    aliases: [
      "thumb CMC arthroplasty",
      "basal joint arthroplasty",
      "LRTI",
      "trapeziectomy",
      "CMC fusion",
      "CMC ligament reconstruction",
    ],
    summary:
      "Very painful outpatient surgery (pain score 8–9) under tourniquet: brachial plexus block with a long-acting local anesthetic or GA; rheumatoid precautions where relevant.",
    jaffeSection: "10.1",
    sources: ["jaffe6-10.1"],
    related: [
      "setup-finger-joint-arthroplasty",
      "setup-carpal-tunnel-release",
      "block-supraclavicular",
      "block-infraclavicular",
      "block-axillary",
    ],
  },
  {
    id: "setup-ganglion-excision",
    title: "Excision of wrist ganglion: case setup",
    aliases: [
      "ganglion cyst excision",
      "dorsal wrist ganglion",
      "volar wrist ganglion",
      "ganglionectomy",
    ],
    summary:
      "Short outpatient case: field block with lidocaine and epinephrine (no tourniquet), Bier block, brachial plexus block or GA; Allen test before volar ganglion excision near the radial artery.",
    jaffeSection: "10.1",
    sources: ["jaffe6-10.1"],
    related: [
      "setup-carpal-tunnel-release",
      "setup-wrist-arthroscopy",
      "block-supraclavicular",
      "block-infraclavicular",
      "block-axillary",
    ],
  },
  {
    id: "setup-dupuytren-fasciectomy",
    title:
      "Palmar and digital fasciectomy for Dupuytren contracture: case setup",
    aliases: [
      "Dupuytren",
      "palmar fasciectomy",
      "digital fasciectomy",
      "Dupuytren contracture release",
      "needle aponeurotomy",
    ],
    summary:
      "1–3 h under tourniquet, which must be released for hemostasis, so a Bier block is unsuitable: brachial plexus block or GA; groin skin graft site possible.",
    jaffeSection: "10.1",
    sources: ["jaffe6-10.1"],
    related: [
      "setup-tendon-nerve-repair",
      "block-stellate",
      "block-supraclavicular",
      "block-infraclavicular",
      "block-axillary",
    ],
  },
  {
    id: "setup-tendon-nerve-repair",
    title:
      "Repair of lacerated flexor tendons and nerves of the hand: case setup",
    aliases: [
      "flexor tendon repair",
      "jersey finger",
      "FDP avulsion",
      "digital nerve repair",
      "median nerve repair",
      "tendon graft",
      "zone II flexor tendon",
    ],
    summary:
      "Field block with epinephrine lets the awake patient test the repair; otherwise brachial plexus block or GA; splint before emergence and a smooth emergence to protect the repair; full stomach after recent injury.",
    jaffeSection: "10.1",
    sources: ["jaffe6-10.1"],
    related: [
      "setup-dupuytren-fasciectomy",
      "setup-replantation",
      "block-supraclavicular",
      "block-infraclavicular",
      "block-axillary",
    ],
  },
  {
    id: "setup-wrist-arthroscopy",
    title: "Wrist arthroscopy and TFCC repair: case setup",
    aliases: [
      "wrist arthroscopy",
      "TFCC repair",
      "triangular fibrocartilage complex",
      "scapholunate ligament",
      "ulnar impaction",
    ],
    summary:
      "Short case with the forearm in finger-trap traction: Bier block, brachial plexus block, local or GA; the patient is often awake watching the monitor; GA or a block if an open procedure may follow.",
    jaffeSection: "10.1",
    sources: ["jaffe6-10.1"],
    related: [
      "setup-carpal-tunnel-release",
      "setup-ganglion-excision",
      "block-supraclavicular",
      "block-infraclavicular",
      "block-axillary",
    ],
  },
  {
    id: "setup-carpal-tunnel-release",
    title: "Carpal tunnel release (open or endoscopic): case setup",
    aliases: [
      "carpal tunnel release",
      "CTR",
      "endoscopic carpal tunnel release",
      "median nerve decompression",
      "Camitz opponensplasty",
    ],
    summary:
      "The commonest hand operation: 30 min under local infiltration, Bier block (reduced dose with a forearm cuff) or a brachial plexus block; outpatient.",
    jaffeSection: "10.1",
    sources: ["jaffe6-10.1"],
    related: [
      "setup-wrist-arthroscopy",
      "setup-thumb-cmc-arthroplasty",
      "block-supraclavicular",
      "block-infraclavicular",
      "block-axillary",
    ],
  },
  {
    id: "setup-hand-fracture-fixation",
    title: "Fixation of wrist and hand fractures and dislocations: case setup",
    aliases: [
      "distal radius ORIF",
      "Colles fracture",
      "scaphoid fixation",
      "perilunate dislocation",
      "metacarpal fracture",
      "phalangeal fracture",
      "hand external fixation",
      "open hand fracture",
    ],
    summary:
      "Mostly healthy patients: brachial plexus block suits 1–2 h cases and avoids aspiration risk in an unfasted emergency; combine with GA for long cases, iliac crest graft or free flaps.",
    jaffeSection: "10.1",
    sources: ["jaffe6-10.1"],
    related: [
      "setup-replantation",
      "setup-wrist-arthrodesis",
      "block-stellate",
      "block-supraclavicular",
      "block-infraclavicular",
      "block-axillary",
    ],
  },
  {
    id: "setup-replantation",
    title: "Digit and hand replantation: case setup",
    aliases: [
      "replantation",
      "digit replantation",
      "hand replantation",
      "traumatic amputation hand",
      "finger reattachment",
      "microsurgical replant",
    ],
    summary:
      "Emergency microsurgery of 3–12 h in an unfasted patient: rapid sequence GETA, ideally with a brachial plexus catheter placed first for sympathectomy and analgesia; keep warm and well hydrated; heparin and dextran; screen for other trauma.",
    jaffeSection: "10.1",
    sources: ["jaffe6-10.1"],
    related: [
      "setup-tendon-nerve-repair",
      "setup-hand-fracture-fixation",
      "block-infraclavicular",
    ],
  },
  {
    id: "setup-shoulder-arthroscopy",
    title:
      "Arthroscopic shoulder surgery (subacromial decompression, labral and SLAP repair, capsular release): case setup",
    aliases: [
      "shoulder arthroscopy",
      "subacromial decompression",
      "SAD",
      "Mumford",
      "distal clavicle resection",
      "SLAP repair",
      "capsular release",
      "frozen shoulder",
      "biceps tenodesis",
    ],
    summary:
      "Beach chair or lateral; interscalene block (± sedation) or GA or both; surgeon wants MAP under 80 mm Hg with epinephrine irrigant, so watch cerebral perfusion in beach chair, venous air embolism and fluid extravasation.",
    jaffeSection: "10.2",
    sources: ["jaffe6-10.2"],
    related: [
      "setup-rotator-cuff-repair",
      "setup-shoulder-instability",
      "block-interscalene",
      "block-supraclavicular",
    ],
  },
  {
    id: "setup-rotator-cuff-repair",
    title:
      "Surgery for impingement, rotator cuff tears and AC joint disease (open, mini-open or arthroscopic): case setup",
    aliases: [
      "rotator cuff repair",
      "RCR",
      "acromioplasty",
      "impingement",
      "AC joint arthritis",
      "distal clavicle excision",
      "AC separation repair",
      "mini-open rotator cuff",
    ],
    summary:
      "Beach chair, 1–3 h, blood loss 200–400 mL open; interscalene block with GA is ideal; relaxation while the cuff is mobilized and closed; keep the patient asleep until the sling or abduction pillow is on.",
    jaffeSection: "10.2",
    sources: ["jaffe6-10.2"],
    related: [
      "setup-shoulder-arthroscopy",
      "setup-shoulder-arthroplasty",
      "block-interscalene",
      "block-supraclavicular",
    ],
  },
  {
    id: "setup-shoulder-instability",
    title:
      "Surgery for shoulder instability (Bankart, capsular shift, Latarjet): case setup",
    aliases: [
      "Bankart repair",
      "shoulder stabilization",
      "capsular shift",
      "Latarjet",
      "Bristow",
      "posterior shoulder stabilization",
      "multidirectional instability",
    ],
    summary:
      "Mostly young healthy patients, but watch for hypermobility syndromes (Marfan aortic root, Ehlers-Danlos bleeding) and seizure disorders; interscalene with GA; keep asleep until the immobilizer is on.",
    jaffeSection: "10.2",
    sources: ["jaffe6-10.2"],
    related: [
      "setup-shoulder-arthroscopy",
      "setup-rotator-cuff-repair",
      "block-interscalene",
      "block-supraclavicular",
    ],
  },
  {
    id: "setup-shoulder-arthroplasty",
    title:
      "Shoulder arthroplasty (total, reverse, hemiarthroplasty): case setup",
    aliases: [
      "total shoulder arthroplasty",
      "TSA",
      "reverse shoulder arthroplasty",
      "RSA",
      "reverse TSA",
      "shoulder hemiarthroplasty",
      "shoulder replacement",
    ],
    summary:
      "Older patients in beach chair for 2–5 h with blood loss 200–1000 mL: GA plus interscalene block or catheter, 16 gauge IV, cell saver if large loss expected; cement can cause sudden hypotension or arrest; venous air embolism risk.",
    jaffeSection: "10.2",
    sources: ["jaffe6-10.2"],
    related: [
      "setup-rotator-cuff-repair",
      "setup-shoulder-girdle-fracture",
      "block-interscalene",
    ],
  },
  {
    id: "setup-shoulder-girdle-fracture",
    title:
      "Shoulder girdle trauma (proximal humerus, clavicle, scapula, sternoclavicular, scapulothoracic dissociation): case setup",
    aliases: [
      "proximal humerus fracture ORIF",
      "clavicle ORIF",
      "scapula fracture",
      "sternoclavicular dislocation",
      "scapulothoracic dissociation",
      "glenoid fracture",
    ],
    summary:
      "From clavicle plating to life-threatening scapulothoracic dissociation: GETA with rapid sequence in unscheduled cases, trauma workup for chest and great vessel injury, blood loss 200–1200 mL or more.",
    jaffeSection: "10.2",
    sources: ["jaffe6-10.2"],
    related: [
      "setup-brachial-plexus-surgery",
      "setup-shoulder-arthroplasty",
      "hemorrhage",
    ],
  },
  {
    id: "setup-brachial-plexus-surgery",
    title:
      "Brachial plexus exploration, nerve grafting and transfer: case setup",
    aliases: [
      "brachial plexus exploration",
      "brachial plexus repair",
      "nerve transfer",
      "sural nerve graft",
      "Erb palsy repair",
      "obstetric brachial plexus palsy",
      "spinal accessory transfer",
    ],
    summary:
      "4–10 h GETA (no block, so the plexus can be examined afterward) with limited relaxation for nerve stimulation; blood loss 400–2000 mL; trauma workup including C-spine; SSEP may be used.",
    jaffeSection: "10.2",
    sources: ["jaffe6-10.2"],
    related: [
      "setup-shoulder-girdle-fracture",
      "setup-arm-surgery",
      "setup-tendon-nerve-repair",
    ],
  },
  {
    id: "setup-arm-surgery",
    title:
      "Arm surgery (humerus fractures and nonunion, tumors, radial nerve, tendon transfers, distal humerus): case setup",
    aliases: [
      "humerus ORIF",
      "humeral shaft fracture",
      "distal humerus fracture",
      "olecranon osteotomy",
      "humerus nonunion",
      "arm tumor excision",
      "radial nerve exploration",
      "pectoralis to biceps transfer",
    ],
    summary:
      "Brachial plexus block (interscalene for proximal humerus, supraclavicular, infraclavicular or axillary for distal) with sedation or with GA for cases over 3 h; regional alone avoids aspiration risk in emergencies.",
    jaffeSection: "10.2",
    sources: ["jaffe6-10.2"],
    related: [
      "setup-shoulder-girdle-fracture",
      "setup-hand-fracture-fixation",
      "block-infraclavicular",
    ],
  },
  {
    id: "setup-microdiscectomy",
    title:
      "Minimally invasive lumbar microdiscectomy and percutaneous discectomy: case setup",
    aliases: [
      "microdiscectomy",
      "lumbar microdiscectomy",
      "minimally invasive discectomy",
      "percutaneous discectomy",
      "tubular discectomy",
      "herniated lumbar disc",
    ],
    summary:
      "Short prone or kneeling case, usually GA (wire-reinforced tube) though spinal, epidural or local work; percutaneous discectomy is done under MAC with the patient awake enough to report nerve root contact.",
    jaffeSection: "10.3",
    sources: ["jaffe6-10.3"],
    related: [
      "setup-lumbar-laminectomy",
      "setup-lateral-lumbar-interbody-fusion",
      "setup-lumbar-fusion",
    ],
  },
  {
    id: "setup-lateral-lumbar-interbody-fusion",
    title:
      "Lateral transpsoas lumbar interbody fusion (XLIF, LLIF): case setup",
    aliases: [
      "XLIF",
      "LLIF",
      "lateral lumbar interbody fusion",
      "transpsoas fusion",
      "extreme lateral interbody fusion",
      "DLIF",
    ],
    summary:
      "Lateral decubitus on a flexed table with EMG monitoring of the lumbar plexus: no neuromuscular blockade after intubation (succinylcholine, or rocuronium with sugammadex ready and full reversal confirmed); TIVA encouraged.",
    jaffeSection: "10.3",
    sources: ["jaffe6-10.3"],
    related: [
      "setup-microdiscectomy",
      "setup-anterior-lumbosacral-reconstruction",
      "setup-lumbar-fusion",
    ],
  },
  {
    id: "setup-anterior-thoracolumbar-reconstruction",
    title:
      "Anterior thoracic and thoracolumbar spinal reconstruction (cervicothoracic, transthoracic, transdiaphragmatic; scoliosis): case setup",
    aliases: [
      "anterior scoliosis fusion",
      "anterior spinal fusion thoracic",
      "transthoracic spine",
      "transdiaphragmatic spine",
      "thoracoabdominal spine approach",
      "Pott abscess debridement",
      "thoracolumbar corpectomy",
    ],
    summary:
      "2–6 h with blood loss 200–5000 mL: lung isolation for transthoracic exposure, SSEP and MEP (no relaxants while MEPs are monitored, TIVA), MAP floors for cord perfusion, wake-up test readiness, gentle transfer before extubation.",
    jaffeSection: "10.3",
    sources: ["jaffe6-10.3"],
    related: [
      "setup-anterior-thoracic-spine",
      "setup-combined-spinal-fusion",
      "setup-posterior-thoracic-spine",
      "hemorrhage",
    ],
  },
  {
    id: "setup-anterior-lumbosacral-reconstruction",
    title:
      "Anterior lumbosacral spinal reconstruction (retroperitoneal, transperitoneal, supine retroperitoneal): case setup",
    aliases: [
      "anterior lumbar interbody fusion orthopedic",
      "ALIF",
      "retroperitoneal lumbar approach",
      "transperitoneal lumbosacral fusion",
      "L5-S1 anterior fusion",
    ],
    summary:
      "3–6 h, blood loss 200–5000 mL (great vessels at L4–L5), lateral or supine: arterial line, two large IVs, cell salvage, neuromonitoring-friendly anesthesia; ileus for 24–72 h.",
    jaffeSection: "10.3",
    sources: ["jaffe6-10.3"],
    related: [
      "setup-anterior-lumbar-spine",
      "setup-lateral-lumbar-interbody-fusion",
      "setup-lumbar-fusion",
      "hemorrhage",
    ],
  },
  {
    id: "setup-pelvic-ring-orif",
    title:
      "ORIF of the pelvic ring (symphysis, rami, sacroiliac joint, iliac wing, sacrum): case setup",
    aliases: [
      "pelvic ORIF",
      "pelvic ring fixation",
      "symphysis plating",
      "sacroiliac screw fixation",
      "pelvic fracture fixation",
      "sacral fracture fixation",
    ],
    summary:
      "Major trauma with blood loss of 1000 mL or more: GETA with rapid sequence in acute cases, arterial and central lines, cell salvage, 2–4 U in the room, lung-protective ventilation, relaxation for reduction.",
    jaffeSection: "10.4",
    sources: ["jaffe6-10.4"],
    related: [
      "setup-pelvic-external-fixation",
      "setup-acetabular-orif",
      "hemorrhage",
    ],
  },
  {
    id: "setup-pelvic-external-fixation",
    title: "Closed reduction and external fixation of the pelvis: case setup",
    aliases: [
      "pelvic external fixator",
      "pelvic ex-fix",
      "anterior pelvic external fixation",
      "unstable pelvic fracture",
    ],
    summary:
      "Short (1–1.5 h) but in an unstable trauma patient: little surgical bleeding, yet expect 4 U or more from the fracture itself; rapid sequence, large-bore access, look for other injuries.",
    jaffeSection: "10.4",
    sources: ["jaffe6-10.4"],
    related: [
      "setup-pelvic-ring-orif",
      "setup-damage-control-laparotomy",
      "hemorrhage",
    ],
  },
  {
    id: "setup-acetabular-orif",
    title:
      "ORIF of acetabular fractures (ilioinguinal, extended iliofemoral, Kocher-Langenbeck): case setup",
    aliases: [
      "acetabular ORIF",
      "acetabulum fracture fixation",
      "Kocher-Langenbeck",
      "ilioinguinal approach",
      "extended iliofemoral approach",
    ],
    summary:
      "2–5 h, blood loss 100–2000 mL, supine, lateral or prone by approach: GETA with relaxation for reduction, arterial line, cell salvage, lead aprons for fluoroscopy; postop anticoagulation.",
    jaffeSection: "10.4",
    sources: ["jaffe6-10.4"],
    related: [
      "setup-pelvic-ring-orif",
      "setup-total-hip-arthroplasty",
      "hemorrhage",
    ],
  },
  {
    id: "setup-periacetabular-osteotomy",
    title:
      "Pelvic osteotomy and bone graft augmentation (periacetabular osteotomy for hip dysplasia): case setup",
    aliases: [
      "periacetabular osteotomy",
      "PAO",
      "Ganz osteotomy",
      "pelvic osteotomy",
      "shelf procedure",
      "acetabular dysplasia surgery",
    ],
    summary:
      "Elective, usually young women with dysplasia: GETA plus postop epidural analgesia, about 3 h and 500 mL or more of blood loss with cell salvage; shelf procedures may need only standard monitoring.",
    jaffeSection: "10.4",
    sources: ["jaffe6-10.4"],
    related: ["setup-femoral-osteotomy", "setup-total-hip-arthroplasty"],
  },
  {
    id: "setup-si-joint-fusion",
    title: "Sacroiliac joint arthrodesis: case setup",
    aliases: ["sacroiliac fusion", "SI joint fusion", "SI arthrodesis"],
    summary:
      "2–3 h, blood loss 250–500 mL, supine or prone: GETA (consider epidural analgesia for elective cases), cell saver; anterior approach puts the L5 root at risk.",
    jaffeSection: "10.4",
    sources: ["jaffe6-10.4"],
    related: ["setup-pelvic-ring-orif", "setup-lumbar-fusion"],
  },
  {
    id: "setup-hip-disarticulation",
    title:
      "Hip disarticulation and hindquarter amputation (hemipelvectomy): case setup",
    aliases: [
      "hip disarticulation",
      "hindquarter amputation",
      "hemipelvectomy",
      "external hemipelvectomy",
    ],
    summary:
      "Rare, often lifesaving surgery for tumor, trauma or infection in sick patients: 3–5 h, blood loss 1000–3000 mL, invasive monitoring, ICU afterward; epidural analgesia controls the severe postop pain.",
    jaffeSection: "10.4",
    sources: ["jaffe6-10.4"],
    related: ["setup-pelvic-ring-orif", "hemorrhage"],
  },
  {
    id: "setup-total-hip-arthroplasty",
    title:
      "Hip arthroplasty (total, hemiarthroplasty, revision, Girdlestone resection): case setup",
    aliases: [
      "total hip arthroplasty",
      "THA",
      "total hip replacement",
      "hip hemiarthroplasty",
      "bipolar hemiarthroplasty",
      "revision hip arthroplasty",
      "Girdlestone",
      "resection arthroplasty",
    ],
    summary:
      "Spinal (bupivacaine 12.5–15 mg ± intrathecal morphine) or GA, blood loss 250–750 mL primary and 1000 mL or more for revision; watch for cement implantation syndrome; DVT prophylaxis matters.",
    jaffeSection: "10.4",
    sources: ["jaffe6-10.4"],
    related: [
      "setup-hip-fracture",
      "setup-hip-arthrodesis",
      "block-peng",
      "block-fascia-iliaca",
    ],
  },
  {
    id: "setup-hip-arthrodesis",
    title: "Hip arthrodesis: case setup",
    aliases: ["hip fusion", "hip arthrodesis"],
    summary:
      "3–4 h on a fracture table with blood loss 500–1000 mL (cell saver): GETA or neuraxial per the hip arthroplasty plan; usually young patients unsuitable for arthroplasty; spica cast afterward.",
    jaffeSection: "10.4",
    sources: ["jaffe6-10.4"],
    related: ["setup-total-hip-arthroplasty", "setup-hip-synovectomy"],
  },
  {
    id: "setup-hip-synovectomy",
    title: "Hip synovectomy and arthrotomy: case setup",
    aliases: [
      "hip synovectomy",
      "hip arthrotomy",
      "pigmented villonodular synovitis hip",
      "septic hip washout",
      "synovial chondromatosis",
    ],
    summary:
      "About 2 h, blood loss under 500 mL, often rheumatoid or septic hips: GA or neuraxial per the hip plan; careful limb handling (fracture, skin slough); high thromboembolism risk.",
    jaffeSection: "10.4",
    sources: ["jaffe6-10.4"],
    related: ["setup-total-hip-arthroplasty", "setup-hip-arthrodesis"],
  },
  {
    id: "setup-hip-fracture",
    title:
      "Hip fracture fixation (femoral neck pinning, sliding hip screw, cephalomedullary nail): case setup",
    aliases: [
      "hip fracture",
      "femoral neck fracture",
      "intertrochanteric fracture",
      "subtrochanteric fracture",
      "sliding hip screw",
      "DHS",
      "cephalomedullary nail",
      "percutaneous pinning hip",
    ],
    summary:
      "Mostly frail elderly patients after falls: spinal (T12, or T8 with tourniquet, to S2) or GA, fracture table, blood loss up to 500 mL or more; 1-year mortality 10–30%.",
    jaffeSection: "10.4",
    sources: ["jaffe6-10.4", "jaffe6-10.6"],
    related: [
      "setup-total-hip-arthroplasty",
      "block-fascia-iliaca",
      "block-peng",
      "block-femoral",
    ],
  },
  {
    id: "setup-distal-femur-orif",
    title: "ORIF of distal femur fractures: case setup",
    aliases: [
      "distal femur ORIF",
      "supracondylar femur fracture",
      "periprosthetic distal femur fracture",
      "distal femur plating",
    ],
    summary:
      "About 3 h with blood loss of 750 mL or more under tourniquet: neuraxial or GA (rapid sequence in trauma), cell salvage, arterial line if loss is large; often young trauma or elderly periprosthetic fractures.",
    jaffeSection: "10.4",
    sources: ["jaffe6-10.4", "jaffe6-10.6"],
    related: [
      "setup-femoral-im-nail",
      "setup-femoral-shaft-plating",
      "block-femoral",
    ],
  },
  {
    id: "setup-femoral-shaft-plating",
    title: "ORIF of the femoral shaft with plate: case setup",
    aliases: [
      "femoral shaft plating",
      "femur ORIF plate",
      "femoral shaft fracture plate",
    ],
    summary:
      "3 h or more with about 750 mL blood loss (cell saver), usually young trauma patients: GA with rapid sequence or neuraxial; fat embolism and hypotension are not uncommon.",
    jaffeSection: "10.4",
    sources: ["jaffe6-10.4", "jaffe6-10.6"],
    related: ["setup-femoral-im-nail", "setup-distal-femur-orif"],
  },
  {
    id: "setup-femoral-im-nail",
    title:
      "Intramedullary nailing of the femoral shaft (antegrade or retrograde): case setup",
    aliases: [
      "femoral IM nail",
      "femoral intramedullary nailing",
      "femoral rodding",
      "retrograde femoral nail",
      "antegrade femoral nail",
      "femoral shaft fracture",
    ],
    summary:
      "Standard fixation for femoral shaft fractures, often in polytrauma: up to 1 L may already be hidden in the thigh, reaming showers marrow to the lungs (fat embolism 10%), and blood loss is underestimated because the procedure is nearly percutaneous.",
    jaffeSection: "10.4",
    sources: ["jaffe6-10.4", "jaffe6-10.6"],
    related: [
      "setup-femoral-shaft-plating",
      "setup-femoral-external-fixation",
      "hemorrhage",
    ],
  },
  {
    id: "setup-femoral-osteotomy",
    title:
      "Repair of proximal femoral nonunion or malunion and proximal femoral osteotomy: case setup",
    aliases: [
      "proximal femoral osteotomy",
      "femoral nonunion repair",
      "femoral malunion repair",
      "intertrochanteric osteotomy",
    ],
    summary:
      "2–3 h with blood loss of 500–750 mL or more (cell saver): GA or neuraxial per the lower-extremity plan; leg-length change and later arthritis common.",
    jaffeSection: "10.4",
    sources: ["jaffe6-10.4", "jaffe6-10.6"],
    related: ["setup-periacetabular-osteotomy", "setup-femoral-im-nail"],
  },
  {
    id: "setup-femoral-external-fixation",
    title: "Closed reduction and external fixation of the femur: case setup",
    aliases: [
      "femoral external fixator",
      "femur ex-fix",
      "damage control orthopedics femur",
      "open femur fracture",
    ],
    summary:
      "About 1 h for severe open, comminuted femur fractures in multiple trauma: little surgical bleeding but large losses before surgery; rapid sequence, resuscitation, look for other injuries.",
    jaffeSection: "10.4",
    sources: ["jaffe6-10.4", "jaffe6-10.6"],
    related: [
      "setup-femoral-im-nail",
      "setup-damage-control-laparotomy",
      "hemorrhage",
    ],
  },
  {
    id: "setup-total-knee-arthroplasty",
    title:
      "Knee arthroplasty (total, unicompartmental, revision, resection): case setup",
    aliases: [
      "total knee arthroplasty",
      "TKA",
      "total knee replacement",
      "TKR",
      "unicompartmental knee",
      "partial knee replacement",
      "revision knee arthroplasty",
      "knee resection arthroplasty",
    ],
    summary:
      "GA or spinal with a continuous adductor canal block (Jaffe's preferred approach), tranexamic acid at incision and closure, tourniquet; expect hypotension and 1–2 U of bleeding in the hour after tourniquet release.",
    jaffeSection: "10.5",
    sources: ["jaffe6-10.5"],
    related: [
      "setup-knee-arthrodesis",
      "block-adductor-canal",
      "block-ipack",
      "block-genicular",
    ],
  },
  {
    id: "setup-knee-arthrodesis",
    title: "Knee arthrodesis: case setup",
    aliases: ["knee fusion", "knee arthrodesis"],
    summary:
      "Usually after failed or infected knee replacement: about 3–4 h; blood loss under 100 mL with a tourniquet but 500–1000 mL without one or with intramedullary fixation; high thromboembolism risk.",
    jaffeSection: "10.5",
    sources: ["jaffe6-10.5"],
    related: ["setup-total-knee-arthroplasty", "block-adductor-canal"],
  },
  {
    id: "setup-patellar-orif",
    title: "ORIF of patellar fractures and patellectomy: case setup",
    aliases: [
      "patella ORIF",
      "patellar fracture fixation",
      "tension band wiring patella",
      "patellectomy",
    ],
    summary:
      "1.5–2 h with blood loss under 100 mL under tourniquet: spinal (full motor block for fixation) or GA ± femoral or adductor canal block; often after falls.",
    jaffeSection: "10.5",
    sources: ["jaffe6-10.5"],
    related: [
      "setup-total-knee-arthroplasty",
      "block-femoral",
      "block-adductor-canal",
    ],
  },
  {
    id: "setup-acl-reconstruction",
    title:
      "Knee ligament repair or reconstruction (ACL, PCL, collateral): case setup",
    aliases: [
      "ACL reconstruction",
      "anterior cruciate ligament reconstruction",
      "PCL reconstruction",
      "MCL repair",
      "collateral ligament repair",
      "knee ligament reconstruction",
    ],
    summary:
      "About 2 h, usually young healthy trauma patients, often arthroscopically assisted under tourniquet: GA or spinal with an adductor canal or femoral block; home or overnight.",
    jaffeSection: "10.5",
    sources: ["jaffe6-10.5"],
    related: [
      "setup-knee-arthroscopy",
      "block-adductor-canal",
      "block-femoral",
    ],
  },
  {
    id: "setup-patellar-realignment",
    title: "Patellar realignment and tibial tubercle transfer: case setup",
    aliases: [
      "patellar realignment",
      "lateral release",
      "medial retinacular reefing",
      "tibial tubercle transfer",
      "Fulkerson osteotomy",
      "patellar instability surgery",
    ],
    summary:
      "1–1.5 h under tourniquet for chronic patellar instability: GA or spinal ± adductor canal block; watch for compartment syndrome after tubercle transfer.",
    jaffeSection: "10.5",
    sources: ["jaffe6-10.5", "jaffe6-12.7"],
    related: [
      "setup-acl-reconstruction",
      "setup-knee-arthroscopy",
      "block-adductor-canal",
    ],
  },
  {
    id: "setup-knee-arthroscopy",
    title:
      "Knee arthroscopy (diagnostic, meniscectomy, debridement): case setup",
    aliases: [
      "knee arthroscopy",
      "arthroscopic meniscectomy",
      "meniscus repair",
      "knee debridement arthroscopic",
      "knee scope",
    ],
    summary:
      "Short outpatient case (0.5–2 h) in mostly healthy patients: GA or spinal per Jaffe's knee plan, with local injected into the joint at the end; home from PACU.",
    jaffeSection: "10.5",
    sources: ["jaffe6-10.5"],
    related: [
      "setup-acl-reconstruction",
      "setup-knee-arthrotomy",
      "block-adductor-canal",
    ],
  },
  {
    id: "setup-knee-arthrotomy",
    title: "Knee arthrotomy (drainage, debridement, synovectomy): case setup",
    aliases: [
      "knee arthrotomy",
      "knee washout",
      "septic knee",
      "knee synovectomy",
      "open knee debridement",
    ],
    summary:
      "1–2 h under tourniquet, often for infection or inflammatory arthritis: neuraxial or GA per the knee plan; infection rates up to 20% after synovectomy.",
    jaffeSection: "10.5",
    sources: ["jaffe6-10.5"],
    related: ["setup-knee-arthroscopy", "setup-total-knee-arthroplasty"],
  },
  {
    id: "setup-leg-tendon-repair",
    title:
      "Repair of knee and leg tendons (patellar, quadriceps, posterior tibial, Achilles): case setup",
    aliases: [
      "Achilles tendon repair",
      "patellar tendon repair",
      "quadriceps tendon repair",
      "posterior tibial tendon repair",
      "tendon rupture leg",
    ],
    summary:
      "About 1 h under tourniquet; Achilles repair is prone: GA (intubate for prone) or spinal, with adductor canal (saphenous) or popliteal sciatic blocks; cast in equinus before waking.",
    jaffeSection: "10.5",
    sources: ["jaffe6-10.5"],
    related: [
      "setup-acl-reconstruction",
      "block-adductor-canal",
      "block-popliteal-sciatic",
    ],
  },
  {
    id: "setup-tibial-plateau-orif",
    title:
      "ORIF of tibial plateau fractures and proximal tibial osteotomy: case setup",
    aliases: [
      "tibial plateau ORIF",
      "proximal tibia fracture",
      "high tibial osteotomy",
      "HTO",
      "Schatzker fracture",
    ],
    summary:
      "About 2.5–3 h under tourniquet with blood loss under 200 mL: spinal or GA (rapid sequence in trauma); compartment syndrome is a real risk after plateau fractures.",
    jaffeSection: "10.6",
    sources: ["jaffe6-10.6"],
    related: [
      "setup-tibial-im-nail",
      "setup-leg-fasciotomy",
      "block-popliteal-sciatic",
    ],
  },
  {
    id: "setup-tibial-im-nail",
    title: "Intramedullary nailing of the tibia: case setup",
    aliases: [
      "tibial IM nail",
      "tibial nailing",
      "tibial shaft fracture",
      "tibial rodding",
    ],
    summary:
      "About 2 h on a fracture table (consider inducing before moving the patient), blood loss about 200 mL: spinal or GA; watch for compartment syndrome.",
    jaffeSection: "10.6",
    sources: ["jaffe6-10.6"],
    related: [
      "setup-tibial-plateau-orif",
      "setup-tibial-external-fixation",
      "setup-leg-fasciotomy",
    ],
  },
  {
    id: "setup-tibial-external-fixation",
    title:
      "External fixation of the tibia (including Ilizarov frames): case setup",
    aliases: [
      "tibial external fixator",
      "tibial ex-fix",
      "Ilizarov frame",
      "ring fixator",
      "limb lengthening tibia",
    ],
    summary:
      "Short (0.5–1 h) for a simple frame, 3–5 h for small-pin ring fixators: spinal or GA; often open fractures with irrigation and debridement.",
    jaffeSection: "10.6",
    sources: ["jaffe6-10.6"],
    related: ["setup-tibial-im-nail", "setup-femoral-external-fixation"],
  },
  {
    id: "setup-ankle-orif",
    title: "ORIF of distal tibia, ankle and foot fractures: case setup",
    aliases: [
      "ankle ORIF",
      "bimalleolar fracture",
      "trimalleolar fracture",
      "pilon fracture",
      "calcaneus ORIF",
      "Lisfranc ORIF",
      "ankle fracture fixation",
    ],
    summary:
      "About 2 h under tourniquet with little blood loss: spinal or GA, ± a continuous nerve block for analgesia; lateral position for calcaneus fractures; common (about 250,000 cases a year in the US).",
    jaffeSection: "10.6",
    sources: ["jaffe6-10.6"],
    related: [
      "setup-ankle-arthrodesis",
      "block-popliteal-sciatic",
      "block-ankle",
    ],
  },
  {
    id: "setup-tibial-nonunion",
    title:
      "Repair of tibial nonunion or malunion (± iliac crest graft): case setup",
    aliases: [
      "tibial nonunion",
      "tibial malunion",
      "tibial osteotomy",
      "iliac crest bone graft tibia",
    ],
    summary:
      "2–3 h with blood loss 100–300 mL: spinal or GA; iliac crest graft adds a second painful site; antibiotics may be held until cultures if infection is suspected.",
    jaffeSection: "10.6",
    sources: ["jaffe6-10.6"],
    related: ["setup-tibial-im-nail", "setup-tibial-external-fixation"],
  },
  {
    id: "setup-ankle-arthroscopy",
    title: "Ankle arthroscopy: case setup",
    aliases: [
      "ankle arthroscopy",
      "ankle scope",
      "ankle debridement arthroscopic",
      "osteochondral lesion talus",
    ],
    summary:
      "Usually diagnostic or debridement, 1–2 h, outpatient: spinal or GA; distractor strap to the bed frame.",
    jaffeSection: "10.6",
    sources: ["jaffe6-10.6"],
    related: [
      "setup-ankle-arthrodesis",
      "block-popliteal-sciatic",
      "block-ankle",
    ],
  },
  {
    id: "setup-ankle-arthrotomy",
    title: "Ankle arthrotomy (drainage, debridement): case setup",
    aliases: ["ankle arthrotomy", "septic ankle", "ankle washout"],
    summary:
      "1–2 h under tourniquet for infection, trauma or arthritis: spinal or GA; septic patients need the trauma and sepsis precautions of the lower-extremity plan.",
    jaffeSection: "10.6",
    sources: ["jaffe6-10.6"],
    related: ["setup-ankle-arthroscopy", "setup-ankle-arthrodesis"],
  },
  {
    id: "setup-ankle-arthrodesis",
    title: "Ankle arthrodesis: case setup",
    aliases: ["ankle fusion", "tibiotalar arthrodesis", "ankle arthrodesis"],
    summary:
      "About 2 h under tourniquet, painful (score 8): spinal or GA ± a continuous nerve block; blood loss about 100 mL.",
    jaffeSection: "10.6",
    sources: ["jaffe6-10.6"],
    related: [
      "setup-total-ankle-replacement",
      "block-popliteal-sciatic",
      "block-adductor-canal",
    ],
  },
  {
    id: "setup-total-ankle-replacement",
    title: "Total ankle replacement: case setup",
    aliases: ["total ankle arthroplasty", "TAA", "ankle replacement"],
    summary:
      "2–3 h under tourniquet, painful (score 8): spinal or GA ± a continuous nerve block; blood loss about 100 mL.",
    jaffeSection: "10.6",
    sources: ["jaffe6-10.6"],
    related: [
      "setup-ankle-arthrodesis",
      "block-popliteal-sciatic",
      "block-adductor-canal",
    ],
  },
  {
    id: "setup-ankle-ligament-reconstruction",
    title:
      "Lateral ankle ligament repair or reconstruction (Broström, peroneus brevis): case setup",
    aliases: [
      "Brostrom",
      "lateral ankle ligament reconstruction",
      "ankle instability surgery",
      "ankle ligament repair",
    ],
    summary:
      "About 2 h for chronic lateral instability, supine or lateral: spinal or GA; outpatient or overnight.",
    jaffeSection: "10.6",
    sources: ["jaffe6-10.6"],
    related: ["setup-ankle-arthroscopy", "block-popliteal-sciatic"],
  },
  {
    id: "setup-syme-amputation",
    title: "Syme amputation (ankle disarticulation): case setup",
    aliases: ["Syme amputation", "ankle disarticulation"],
    summary:
      "1.5–2 h with about 100 mL blood loss, often in sick vascular or infected patients: neuraxial or GA, careful cardiac assessment; heel pad flap.",
    jaffeSection: "10.6",
    sources: ["jaffe6-10.6"],
    related: [
      "setup-transmetatarsal-amputation",
      "setup-below-knee-amputation",
      "block-popliteal-sciatic",
    ],
  },
  {
    id: "setup-transmetatarsal-amputation",
    title: "Transmetatarsal and other partial-foot amputations: case setup",
    aliases: [
      "transmetatarsal amputation",
      "TMA",
      "ray amputation",
      "midfoot amputation",
      "toe amputation",
    ],
    summary:
      "1–2 h with about 50 mL blood loss, usually diabetic or ischemic feet: neuraxial or GA per Jaffe's lower-extremity plan; tight glucose and cardiac care.",
    jaffeSection: "10.6",
    sources: ["jaffe6-10.6"],
    related: [
      "setup-syme-amputation",
      "block-ankle",
      "block-popliteal-sciatic",
    ],
  },
  {
    id: "setup-foot-tendon-transfer",
    title:
      "Tendon lengthening or transfer at the ankle and foot (including Achilles lengthening): case setup",
    aliases: [
      "Achilles tendon lengthening",
      "tendo-Achilles lengthening",
      "TAL",
      "tendon transfer foot",
      "posterior tibial tendon transfer",
      "Z-lengthening",
    ],
    summary:
      "1–2 h with minimal blood loss for neuromuscular or post-traumatic imbalance: spinal or GA; Achilles lengthening is prone.",
    jaffeSection: "10.6",
    sources: ["jaffe6-10.6", "jaffe6-12.7"],
    related: ["setup-leg-tendon-repair", "block-popliteal-sciatic"],
  },
  {
    id: "setup-leg-foot-biopsy",
    title:
      "Biopsy of the leg and foot (incisional, needle, excisional): case setup",
    aliases: [
      "leg biopsy",
      "foot biopsy",
      "bone biopsy leg",
      "Craig needle biopsy",
      "exostosis excision",
    ],
    summary:
      "Short (0.5–2 h) with little blood loss: local with sedation, regional or GA; frozen section may be requested; avoid spilling tumor into adjacent tissue.",
    jaffeSection: "10.6",
    sources: ["jaffe6-10.6"],
    related: ["setup-bone-tumor-excision", "block-popliteal-sciatic"],
  },
  {
    id: "setup-bone-tumor-excision",
    title:
      "Biopsy or drainage of abscess and excision of bone tumor (femur, pelvis, acetabulum): case setup",
    aliases: [
      "bone tumor excision",
      "osteomyelitis debridement",
      "pelvic abscess drainage",
      "femur tumor resection",
      "septic arthritis drainage",
    ],
    summary:
      "From 1 h for a small abscess to 12 h for radical tumor resection with blood loss 100–1000 mL or more: GA for major excisions, large-bore access, ICU if extensive.",
    jaffeSection: "10.6",
    sources: ["jaffe6-10.6"],
    related: [
      "setup-leg-foot-biopsy",
      "setup-hip-disarticulation",
      "hemorrhage",
    ],
  },
  {
    id: "setup-above-knee-amputation",
    title: "Above-knee amputation (including guillotine): case setup",
    aliases: [
      "above-knee amputation",
      "AKA",
      "transfemoral amputation",
      "guillotine amputation thigh",
    ],
    summary:
      "Often very sick vascular, septic or trauma patients: neuraxial (T12, or T8 with tourniquet) or GA, cardiac risk management, glucose control; mortality 10–20% (10–39% with PVD).",
    jaffeSection: "10.6",
    sources: ["jaffe6-10.6"],
    related: [
      "setup-below-knee-amputation",
      "setup-hip-disarticulation",
      "block-fascia-iliaca",
    ],
  },
  {
    id: "setup-below-knee-amputation",
    title: "Below-knee amputation (including guillotine): case setup",
    aliases: [
      "below-knee amputation",
      "BKA",
      "transtibial amputation",
      "guillotine amputation leg",
    ],
    summary:
      "Usually dysvascular or infected limbs: neuraxial (an epidural can continue as postop analgesia) or GA; silent CAD in diabetics; tourniquet only for traumatic cases.",
    jaffeSection: "10.6",
    sources: ["jaffe6-10.6"],
    related: [
      "setup-above-knee-amputation",
      "setup-syme-amputation",
      "block-popliteal-sciatic",
    ],
  },
  {
    id: "setup-thigh-fasciotomy",
    title: "Fasciotomy of the thigh: case setup",
    aliases: [
      "thigh fasciotomy",
      "thigh compartment syndrome",
      "necrotizing fasciitis thigh debridement",
    ],
    summary:
      "An emergency: GA in septic necrotizing fasciitis (vasopressors, invasive lines, DIC care); otherwise spinal is possible if the surgeon agrees; protect kidneys from myoglobin.",
    jaffeSection: "10.6",
    sources: ["jaffe6-10.6"],
    related: ["setup-leg-fasciotomy", "setup-femoral-im-nail", "hemorrhage"],
  },
  {
    id: "setup-leg-fasciotomy",
    title: "Four-compartment fasciotomy of the leg: case setup",
    aliases: [
      "leg fasciotomy",
      "four-compartment fasciotomy",
      "lower leg compartment syndrome",
      "calf fasciotomy",
    ],
    summary:
      "An emergency, often short (30 min or more): many surgeons avoid regional so they can follow the nerves; GA for sepsis or instability; mannitol and fluids for myoglobinuria.",
    jaffeSection: "10.6",
    sources: ["jaffe6-10.6"],
    related: [
      "setup-thigh-fasciotomy",
      "setup-tibial-plateau-orif",
      "setup-tibial-im-nail",
    ],
  },
  {
    id: "setup-brow-lift",
    title: "Brow lift (open coronal or endoscopic forehead lift): case setup",
    aliases: [
      "brow lift",
      "forehead lift",
      "endoscopic brow lift",
      "coronal brow lift",
      "temporal brow lift",
    ],
    summary:
      "1–2 h, often combined with blepharoplasty: GA (tube or LMA) or MAC with local; dressing on before waking and a gentle emergence, because BP rises or emesis cause hematoma.",
    jaffeSection: "11.1",
    sources: ["jaffe6-11.1"],
    related: [
      "setup-blepharoplasty",
      "setup-facelift",
      "setup-facial-laser-resurfacing",
    ],
  },
  {
    id: "setup-facial-laser-resurfacing",
    title: "Facial laser resurfacing (CO₂, erbium, Nd:YAG): case setup",
    aliases: [
      "laser resurfacing",
      "CO2 laser resurfacing",
      "fractional laser face",
      "erbium laser resurfacing",
      "laser skin resurfacing",
    ],
    summary:
      "Usually added at the end of another facial procedure: the anesthetic follows the main operation, and the laser adds fire, eye and plume hazards (laser tube or wet protection, low or no open O₂, wavelength-specific eyewear, smoke evacuation).",
    jaffeSection: "11.1",
    sources: ["jaffe6-11.1", "jaffe6-14.0"],
    related: [
      "setup-facelift",
      "setup-brow-lift",
      "setup-blepharoplasty",
      "setup-office-based-anesthesia",
    ],
  },
  {
    id: "setup-breast-augmentation",
    title: "Augmentation mammoplasty (implants or fat grafting): case setup",
    aliases: [
      "breast augmentation",
      "augmentation mammoplasty",
      "breast implants",
      "fat grafting breast",
      "breast implant exchange",
    ],
    summary:
      "About 1 h outpatient case: GETA (or local with sedation); the patient may be sat up to judge symmetry; PONV is common, so prevent it aggressively.",
    jaffeSection: "11.2",
    sources: ["jaffe6-11.2"],
    related: [
      "setup-breast-reduction",
      "setup-mastopexy",
      "block-pecs-serratus",
    ],
  },
  {
    id: "setup-breast-reduction",
    title: "Reduction mammoplasty: case setup",
    aliases: [
      "breast reduction",
      "reduction mammoplasty",
      "Wise pattern reduction",
      "vertical reduction mammoplasty",
      "macromastia surgery",
    ],
    summary:
      "2–5 h with 100–200 mL blood loss, sometimes in morbidly obese patients: GETA, sitting checks for symmetry, PONV prevention; avoid ketorolac in the first 24 h.",
    jaffeSection: "11.2",
    sources: ["jaffe6-11.2"],
    related: [
      "setup-mastopexy",
      "setup-breast-augmentation",
      "block-paravertebral",
    ],
  },
  {
    id: "setup-mastopexy",
    title: "Mastopexy (breast lift, ± augmentation): case setup",
    aliases: ["mastopexy", "breast lift", "augmentation mastopexy"],
    summary:
      "2–4 h with blood loss under 100 mL: GETA with sitting checks; same plan as reduction mammoplasty.",
    jaffeSection: "11.2",
    sources: ["jaffe6-11.2"],
    related: ["setup-breast-reduction", "setup-breast-augmentation"],
  },
  {
    id: "setup-brachioplasty",
    title: "Brachioplasty (arm lift): case setup",
    aliases: ["brachioplasty", "arm lift", "upper arm contouring"],
    summary:
      "1–2 h, often after massive weight loss: both arms are prepped to the hands, so plan IV access in a leg or the neck; obese airway and aspiration precautions; avoid ketorolac for 24–48 h.",
    jaffeSection: "11.2",
    sources: ["jaffe6-11.2"],
    related: ["setup-abdominoplasty", "setup-body-lift", "setup-lap-bariatric"],
  },
  {
    id: "setup-abdominoplasty",
    title: "Abdominoplasty and panniculectomy: case setup",
    aliases: [
      "abdominoplasty",
      "tummy tuck",
      "panniculectomy",
      "fleur-de-lis abdominoplasty",
      "mini-abdominoplasty",
      "rectus plication",
    ],
    summary:
      "1.5–4 h, healthy or morbidly obese: GETA (RSI and awake fiberoptic options for the obese), consider a thoracic epidural; keep the table flexed into recovery; smooth emergence; avoid ketorolac for 24–48 h.",
    jaffeSection: "11.2",
    sources: ["jaffe6-11.2"],
    related: [
      "setup-body-lift",
      "setup-liposuction",
      "setup-lap-bariatric",
      "block-tap",
    ],
  },
  {
    id: "setup-body-lift",
    title:
      "Body lift after massive weight loss (circumferential torsoplasty, thigh lift): case setup",
    aliases: [
      "body lift",
      "lower body lift",
      "belt lipectomy",
      "circumferential abdominoplasty",
      "thigh lift",
      "torsoplasty",
    ],
    summary:
      "2–6 h with several position changes (supine, lateral, prone): GETA, obese airway and aspiration precautions, careful padding at each turn, warming; avoid ketorolac for 24–48 h.",
    jaffeSection: "11.2",
    sources: ["jaffe6-11.2"],
    related: [
      "setup-abdominoplasty",
      "setup-liposuction",
      "setup-brachioplasty",
    ],
  },
  {
    id: "setup-liposuction",
    title: "Liposuction (tumescent, ultrasound- or laser-assisted): case setup",
    aliases: [
      "liposuction",
      "tumescent liposuction",
      "suction-assisted lipectomy",
      "large-volume liposuction",
      "ultrasound-assisted liposuction",
    ],
    summary:
      "Confirm the tumescent volume and composition before starting: tumescent lidocaine up to 55 mg/kg (Jaffe) peaks 10–12 h later; limit IV fluid in large-volume cases; watch for LAST, fluid overload, fat and pulmonary embolism, hypothermia.",
    jaffeSection: "11.2",
    sources: ["jaffe6-11.2"],
    related: ["setup-abdominoplasty", "setup-body-lift", "last"],
  },
  {
    id: "setup-facial-fracture",
    title:
      "Repair of facial fractures (mandible, Le Fort maxilla, zygoma, orbit, NOE, frontal sinus, nasal): case setup",
    aliases: [
      "facial fracture repair",
      "mandible fracture ORIF",
      "Le Fort fracture",
      "zygomatic fracture",
      "orbital floor fracture",
      "NOE fracture",
      "frontal sinus fracture",
      "panfacial fracture",
      "intermaxillary fixation",
      "maxillomandibular fixation",
    ],
    summary:
      "Airway first: full stomach, limited mouth opening, blood, unstable C-spine and possible basilar skull fracture; nasal intubation for fractures that change occlusion (not with basilar fracture), submental intubation or tracheostomy when neither route works; wire cutters at the bedside after IMF.",
    jaffeSection: "11.3",
    sources: ["jaffe6-11.3"],
    related: [
      "setup-lefort-osteotomy",
      "setup-mandibular-osteotomy",
      "failed-airway",
      "setup-trauma-craniotomy",
    ],
  },
  {
    id: "setup-lefort-osteotomy",
    title:
      "Le Fort osteotomies (I, II, III; ± distraction osteogenesis): case setup",
    aliases: [
      "Le Fort I osteotomy",
      "Le Fort osteotomy",
      "maxillary osteotomy",
      "orthognathic surgery maxilla",
      "maxillary advancement",
      "midface advancement",
      "Le Fort III",
      "maxillary distraction",
    ],
    summary:
      "Nasal RAE intubation (the osteotomy runs toward the tube and can cut it), controlled hypotension and blood ready for the downfracture (loss up to 1500–2000 mL), IMF at the end: awake extubation with wire cutters at the bedside.",
    jaffeSection: "11.3",
    sources: ["jaffe6-11.3"],
    related: [
      "setup-mandibular-osteotomy",
      "setup-facial-fracture",
      "hemorrhage",
    ],
  },
  {
    id: "setup-mandibular-osteotomy",
    title:
      "Mandibular osteotomies and genioplasty (BSSO, bimaxillary advancement for OSA): case setup",
    aliases: [
      "BSSO",
      "bilateral sagittal split osteotomy",
      "mandibular advancement",
      "mandibular setback",
      "genioplasty",
      "chin implant",
      "bimaxillary advancement",
      "maxillomandibular advancement",
      "MMA for sleep apnea",
      "mandibular distraction",
    ],
    summary:
      "Nasal RAE intubation, 2–4 h (genioplasty 0.5–1 h), blood loss 100–200 mL; IMF may follow, so extubate awake with wire cutters ready; bimaxillary advancement for OSA goes to ICU overnight.",
    jaffeSection: "11.3",
    sources: ["jaffe6-11.3"],
    related: [
      "setup-lefort-osteotomy",
      "setup-facial-fracture",
      "setup-tmj-surgery",
    ],
  },
  {
    id: "setup-free-flap",
    title: "Microsurgical free-flap reconstruction: case setup",
    aliases: [
      "free flap",
      "free tissue transfer",
      "microvascular reconstruction",
      "ALT flap",
      "fibula free flap",
      "radial forearm free flap",
      "latissimus free flap",
      "gracilis free flap",
    ],
    summary:
      "4–12 h with two teams: agree IV and line sites with the surgeon (protect flap vessels), keep the patient warm, full and pain-free, avoid vasoconstrictors and diuretics, Hct 30–35%, ICU for flap checks.",
    jaffeSection: "11.4",
    sources: ["jaffe6-11.4"],
    related: [
      "setup-breast-reconstruction",
      "setup-replantation",
      "setup-composite-resection",
    ],
  },
  {
    id: "setup-extremity-scalp-replantation",
    title: "Replantation of extremities and scalp: case setup",
    aliases: [
      "arm replantation",
      "leg replantation",
      "limb replantation",
      "major replantation",
      "scalp replantation",
      "scalp avulsion",
    ],
    summary:
      "Urgent microsurgery in trauma patients (full stomach): rapid sequence GETA; 4–8 h; blood loss of 2–8 U (temporary shunts for limbs, brisk bleeding after the first scalp artery); keep warm and hydrated; look for missed injuries and C-spine injury with scalp avulsion.",
    jaffeSection: "11.4",
    sources: ["jaffe6-11.4"],
    related: ["setup-replantation", "setup-free-flap", "hemorrhage"],
  },
  {
    id: "setup-breast-reconstruction",
    title:
      "Breast reconstruction (tissue expander or implant, latissimus flap, TRAM or DIEP flap): case setup",
    aliases: [
      "breast reconstruction",
      "tissue expander",
      "expander exchange",
      "latissimus dorsi flap",
      "TRAM flap",
      "DIEP flap",
      "pedicled TRAM",
      "free TRAM",
      "SIEA flap",
      "SGAP flap",
    ],
    summary:
      "Expander 1–2 h; latissimus 4 h with a lateral-to-supine turn; TRAM 4 h pedicled or 6–8 h free (ICU): GETA, keep the flap warm, full and off vasopressors, no N₂O for abdominal closure, sitting checks.",
    jaffeSection: "11.4",
    sources: ["jaffe6-11.4"],
    related: [
      "setup-mastectomy",
      "setup-free-flap",
      "block-paravertebral",
      "block-tap",
    ],
  },
  {
    id: "setup-chest-wall-reconstruction",
    title:
      "Chest wall reconstruction (sternal wound debridement, muscle flaps, rib reconstruction): case setup",
    aliases: [
      "sternal wound reconstruction",
      "mediastinitis flap",
      "pectoralis flap",
      "sternal dehiscence repair",
      "chest wall resection reconstruction",
      "osteoradionecrosis chest wall",
    ],
    summary:
      "Often sick patients after sternotomy or tumor resection: GETA, invasive lines for cardiac disease or major bleeding (sternal debridement can bleed heavily), keep flaps warm and perfused, expect reduced ventilatory capacity after rib resection.",
    jaffeSection: "11.4",
    sources: ["jaffe6-11.4"],
    related: [
      "setup-breast-reconstruction",
      "setup-free-flap",
      "setup-chest-wall-resection",
    ],
  },
  {
    id: "setup-pressure-sore-reconstruction",
    title:
      "Pressure sore reconstruction (sacral, ischial, trochanteric flaps): case setup",
    aliases: [
      "pressure sore flap",
      "decubitus ulcer reconstruction",
      "sacral ulcer flap",
      "ischial ulcer flap",
      "gluteal rotation flap",
      "pressure ulcer surgery",
    ],
    summary:
      "Mostly spinal cord injured patients, prone or lateral for about 3 h: watch for autonomic dysreflexia (T10 or above; deep anesthesia or neuraxial block, vasodilators ready), avoid succinylcholine, prevent hypothermia, handle osteoporotic bones gently.",
    jaffeSection: "11.4",
    sources: ["jaffe6-11.4"],
    related: ["setup-free-flap", "setup-cystoscopy"],
  },
  {
    id: "setup-burn-excision-grafting",
    title:
      "Burn excision and skin grafting (tangential or fascial excision, split-thickness graft): case setup",
    aliases: [
      "burn excision",
      "tangential excision",
      "burn debridement",
      "split-thickness skin graft",
      "STSG burn",
      "fascial excision burn",
      "burn grafting",
      "escharectomy",
    ],
    summary:
      "Blood must be in the room before excision (up to about 200 mL per 1% TBSA excised, as fast as 8 U in 15 min); stop at 2–3 h, core 35°C or 10 U; no succinylcholine after the first 24 h; 1.5 times the usual nondepolarizer dose for large burns; warm room (about 28°C), warm everything.",
    jaffeSection: "11.5",
    sources: ["jaffe6-11.5"],
    related: ["burns", "setup-free-flap", "hemorrhage", "failed-airway"],
  },
  {
    id: "setup-craniosynostosis",
    title:
      "Craniosynostosis repair (cranial vault reconstruction or endoscopic strip craniectomy): case setup",
    aliases: [
      "craniosynostosis",
      "cranial vault reconstruction",
      "CCVR",
      "endoscopic strip craniectomy",
      "sagittal synostosis",
      "metopic synostosis",
      "fronto-orbital advancement",
      "Crouzon",
      "Apert",
    ],
    summary:
      "Infants 3–9 months: three risks are airway (difficult in syndromic midface hypoplasia; secure the tube against accidental extubation); blood loss (95% of open repairs transfused; start RBC and FFP early; TXA) and venous air embolism (30–80% in open repairs; precordial Doppler).",
    jaffeSection: "12.1",
    sources: ["jaffe6-12.1", "jaffe6-12.8"],
    related: [
      "setup-csf-shunt",
      "setup-lefort-osteotomy",
      "hemorrhage",
      "setup-craniofacial-advancement",
    ],
  },
  {
    id: "setup-myelomeningocele",
    title: "Myelomeningocele repair (neonatal): case setup",
    aliases: [
      "myelomeningocele",
      "spina bifida repair",
      "meningocele repair",
      "myeloschisis",
      "neural tube defect repair",
    ],
    summary:
      "Neonate within 72 h of birth: latex precautions, intubate supine on a donut protecting the moist-dressed defect, limit neck movement (Chiari II), then prone; blood rarely needed; dextrose infusion; prone postop.",
    jaffeSection: "12.1",
    sources: ["jaffe6-12.1"],
    related: [
      "setup-tethered-cord",
      "setup-csf-shunt",
      "setup-chiari-decompression",
    ],
  },
  {
    id: "setup-tethered-cord",
    title:
      "Laminectomy and release of tethered spinal cord (spina bifida occulta): case setup",
    aliases: [
      "tethered cord release",
      "spina bifida occulta",
      "lipomyelomeningocele",
      "diastematomyelia",
      "filum terminale section",
      "dermal sinus tract",
    ],
    summary:
      "Prone, 1.5–4 h, usually older children without an IV: inhalational then IV induction, neuromonitoring-friendly TIVA when the lesion involves the cord, no further relaxants, latex precautions; watch for reflex bradycardia; flat and off the back afterward.",
    jaffeSection: "12.1",
    sources: ["jaffe6-12.1"],
    related: ["setup-myelomeningocele", "setup-lumbar-laminectomy"],
  },
  {
    id: "setup-neuroendoscopy",
    title:
      "Intracranial neuroendoscopy (endoscopic third ventriculostomy, choroid plexus coagulation, cyst fenestration): case setup",
    aliases: [
      "endoscopic third ventriculostomy",
      "ETV",
      "neuroendoscopy",
      "ventriculoscopy",
      "choroid plexus coagulation",
      "arachnoid cyst fenestration",
      "ETV/CPC",
    ],
    summary:
      "Hydrocephalus with possible raised ICP: propofol IV induction, normocarbia (hypocarbia makes ventricular cannulation harder), normothermic irrigation, watch for bradycardia and arrhythmias from hypothalamic irritation or raised ICP; delayed emergence possible.",
    jaffeSection: "12.1",
    sources: ["jaffe6-12.1"],
    related: ["setup-csf-shunt", "setup-craniotomy-tumor"],
  },
  {
    id: "setup-pediatric-avm",
    title: "Pediatric intracranial AVM resection: case setup",
    aliases: [
      "pediatric AVM",
      "pediatric arteriovenous malformation",
      "pediatric AVM resection",
      "AVM embolization pediatric",
    ],
    summary:
      "Usually after embolization: BP within 10% of the child's normal (vasoactive and antihypertensive infusions), neuromonitoring-friendly TIVA, blood in the room, brain relaxation measures; often kept intubated for BP control; postop MRI.",
    jaffeSection: "12.1",
    sources: ["jaffe6-12.1"],
    related: [
      "setup-vein-of-galen",
      "setup-avm-resection",
      "setup-awake-craniotomy",
    ],
  },
  {
    id: "setup-vein-of-galen",
    title:
      "Vein of Galen malformation (embolization, occipital burr hole, rarely craniotomy): case setup",
    aliases: [
      "vein of Galen malformation",
      "VGAM",
      "vein of Galen aneurysm",
      "torcular approach embolization",
    ],
    summary:
      "Infants in high-output heart failure: cardiology input, careful IV induction (etomidate or ketamine if cardiac function is poor), tight BP control as for AVM, often kept intubated; treated mainly by staged embolization, not open surgery.",
    jaffeSection: "12.1",
    sources: ["jaffe6-12.1"],
    related: ["setup-pediatric-avm", "setup-csf-shunt"],
  },
  {
    id: "setup-strabismus",
    title: "Strabismus surgery (pediatric): case setup",
    aliases: [
      "strabismus surgery",
      "strabismus repair",
      "eye muscle surgery",
      "recession resection",
      "adjustable suture strabismus",
      "esotropia surgery",
      "exotropia surgery",
    ],
    summary:
      "The commonest pediatric eye operation, 20–90 min: anticholinergic ready for the oculocardiac reflex, no succinylcholine within 20 min of forced duction testing, aggressive PONV prophylaxis (45–85% untreated), watch for emergence delirium.",
    jaffeSection: "12.2",
    sources: ["jaffe6-12.2"],
    related: ["setup-rop-laser", "setup-ptosis", "ponv"],
  },
  {
    id: "setup-rop-laser",
    title:
      "Retinopathy of prematurity laser photocoagulation and pediatric eye exam under anesthesia: case setup",
    aliases: [
      "ROP laser",
      "retinopathy of prematurity",
      "laser photocoagulation pediatric",
      "exam under anesthesia eye",
      "EUA eye",
      "intravitreal injection pediatric",
      "anti-VEGF injection infant",
      "fluorescein angiography pediatric",
    ],
    summary:
      "Premature infants, often under 1000 g with lung, heart and brain comorbidity: mask exam may convert to GETA; controlled ventilation may be needed even for brief procedures; apnea monitoring afterward.",
    jaffeSection: "12.2",
    sources: ["jaffe6-12.2"],
    related: ["setup-pediatric-vitrectomy", "setup-strabismus"],
  },
  {
    id: "setup-pediatric-vitrectomy",
    title:
      "Pediatric vitrectomy, scleral buckle and open globe repair: case setup",
    aliases: [
      "pediatric vitrectomy",
      "infant vitrectomy",
      "scleral buckle pediatric",
      "pediatric retinal detachment",
      "pediatric open globe",
      "penetrating eye injury child",
    ],
    summary:
      "Motionless field with GETA and relaxation, no coughing or bucking at emergence; open globe trauma pits aspiration risk against IOP (high-dose rocuronium rather than succinylcholine when the eye is at stake; calm the child first); no N₂O with intraocular gas.",
    jaffeSection: "12.2",
    sources: ["jaffe6-12.2"],
    related: ["setup-rop-laser", "setup-open-globe", "setup-retinal-surgery"],
  },
  {
    id: "setup-airway-foreign-body",
    title:
      "Pediatric bronchoscopy, esophagoscopy and airway or esophageal foreign body removal: case setup",
    aliases: [
      "airway foreign body",
      "foreign body aspiration child",
      "pediatric rigid bronchoscopy",
      "pediatric flexible bronchoscopy",
      "esophageal foreign body",
      "coin ingestion",
      "esophageal dilation pediatric",
      "bronchoalveolar lavage child",
    ],
    summary:
      "An inhaled foreign body is a surgical emergency: agree the airway plan with ENT, induce with sevoflurane keeping spontaneous breathing (gentle assistance only) so the object is not pushed distally, ventilate through the rigid scope's side port, expect laryngospasm afterward.",
    jaffeSection: "12.3",
    sources: ["jaffe6-12.3"],
    related: [
      "setup-pediatric-laryngoscopy",
      "setup-rigid-bronchoscopy",
      "setup-esophagoscopy",
    ],
  },
  {
    id: "setup-pediatric-laryngoscopy",
    title:
      "Pediatric laryngoscopy, sleep endoscopy, supraglottoplasty and laryngeal lesion excision: case setup",
    aliases: [
      "supraglottoplasty",
      "laryngomalacia surgery",
      "pediatric direct laryngoscopy",
      "microlaryngoscopy child",
      "recurrent respiratory papillomatosis",
      "laryngeal papilloma",
      "drug-induced sleep endoscopy",
      "DISE",
      "subglottic stenosis dilation",
    ],
    summary:
      "Tubeless shared airway in infants and children: spontaneous breathing for dynamic assessment, TIVA, jet or apneic techniques with an endotracheal tube on the field, laser fire rules (FiO₂ 30% or less with plastic in the field); sleep endoscopy needs a light, physiologic-sleep plane.",
    jaffeSection: "12.3",
    sources: ["jaffe6-12.3"],
    related: [
      "setup-airway-foreign-body",
      "setup-microlaryngoscopy",
      "setup-laryngotracheal-reconstruction",
    ],
  },
  {
    id: "setup-deep-neck-abscess",
    title:
      "Drainage of pediatric deep neck abscess (retropharyngeal, parapharyngeal, peritonsillar): case setup",
    aliases: [
      "retropharyngeal abscess",
      "parapharyngeal abscess",
      "peritonsillar abscess drainage",
      "deep neck abscess child",
      "quinsy",
    ],
    summary:
      "Emergency with risk of acute obstruction at induction: IV first, sevoflurane in 100% O₂ keeping spontaneous breathing, gentle laryngoscopy to avoid rupturing the abscess, all tube sizes and fiberoptic ready; some stay intubated.",
    jaffeSection: "12.3",
    sources: ["jaffe6-12.3"],
    related: [
      "setup-branchial-cleft-cyst",
      "failed-airway",
      "setup-tonsillectomy",
    ],
  },
  {
    id: "setup-branchial-cleft-cyst",
    title:
      "Excision of branchial cleft cyst or pediatric thyroglossal duct cyst: case setup",
    aliases: [
      "branchial cleft cyst",
      "branchial cleft sinus",
      "pediatric thyroglossal duct cyst",
      "Sistrunk child",
      "neck cyst child",
      "cystic hygroma excision",
    ],
    summary:
      "Usually elective in healthy children, but large neck masses (cystic hygroma) may compress the airway or great vessels: review imaging, plan the airway, blood ready if vessels are involved.",
    jaffeSection: "12.3",
    sources: ["jaffe6-12.3"],
    related: ["setup-thyroglossal-cyst", "setup-deep-neck-abscess"],
  },
  {
    id: "setup-laryngotracheal-reconstruction",
    title:
      "Laryngotracheal reconstruction, cricotracheal resection and cricoid split: case setup",
    aliases: [
      "laryngotracheal reconstruction",
      "LTR",
      "laryngotracheoplasty",
      "cricotracheal resection",
      "CTR",
      "anterior cricoid split",
      "subglottic stenosis repair",
      "single-stage LTR",
    ],
    summary:
      "Subglottic stenosis, often with a tracheostomy: small cuffed tube (as small as 2.5 mm), air-O₂ mixture (fire), cuff damage and leaks when the airway is opened; single-stage repairs stay intubated and sedated in PICU for days.",
    jaffeSection: "12.3",
    sources: ["jaffe6-12.3"],
    related: [
      "setup-pediatric-laryngoscopy",
      "setup-tracheostomy",
      "setup-tracheal-resection",
    ],
  },
  {
    id: "setup-choanal-atresia",
    title: "Choanal atresia repair: case setup",
    aliases: [
      "choanal atresia",
      "choanal atresia repair",
      "transnasal choanal repair",
      "transpalatal choanal repair",
      "CHARGE choanal atresia",
    ],
    summary:
      "Obligate nasal-breathing neonates with bilateral atresia (cyanosis at rest that improves with crying): oral airway early at induction, oral RAE tube, avoid opioids other than remifentanil in the first month, extubate fully awake with secure, clear stents.",
    jaffeSection: "12.3",
    sources: ["jaffe6-12.3"],
    related: ["setup-pediatric-laryngoscopy", "setup-endoscopic-sinus"],
  },
  {
    id: "setup-asd-repair",
    title:
      "Atrial septal defect repair (secundum and other types, surgical or device): case setup",
    aliases: [
      "ASD repair",
      "atrial septal defect closure",
      "secundum ASD",
      "sinus venosus ASD",
      "PFO closure",
      "ASD device closure",
    ],
    summary:
      "Usually a fast-track case in a well child: CPB with brief cross-clamp (10–30 min), shunt precautions against paradoxical air, extubation in the OR or within 4 h with regional or remifentanil-based analgesia.",
    jaffeSection: "12.4",
    sources: ["jaffe6-12.4"],
    related: ["setup-avsd-repair", "setup-vsd-repair", "setup-cpb"],
  },
  {
    id: "setup-avsd-repair",
    title:
      "Atrioventricular canal (AVSD) repair, partial or complete: case setup",
    aliases: [
      "AV canal repair",
      "AVSD repair",
      "complete atrioventricular canal",
      "partial AV canal",
      "ostium primum ASD",
      "endocardial cushion defect",
      "Rastelli",
    ],
    summary:
      "Often infants with Down syndrome (difficult airway, atlantoaxial instability, pulmonary hypertension): complete repairs are not fast-tracked; plan for pulmonary hypertension and AV valve regurgitation after bypass (TEE), heart block from VSD closure.",
    jaffeSection: "12.4",
    sources: ["jaffe6-12.4"],
    related: ["setup-asd-repair", "setup-vsd-repair", "setup-cpb"],
  },
  {
    id: "setup-vsd-repair",
    title: "Ventricular septal defect repair: case setup",
    aliases: [
      "VSD repair",
      "VSD closure",
      "ventricular septal defect closure",
      "perimembranous VSD",
      "muscular VSD",
      "Swiss cheese septum",
      "PA banding for VSD",
    ],
    summary:
      "Patch closure on CPB through a right atriotomy: small restrictive defects can be fast-tracked like an ASD; large nonrestrictive defects bring both-ventricle volume overload and possible pulmonary hypertension, so avoid lowering PVR before bypass and watch for heart block, JET and residual shunt after.",
    jaffeSection: "12.4",
    sources: ["jaffe6-12.4"],
    related: [
      "setup-asd-repair",
      "setup-avsd-repair",
      "setup-tetralogy-repair",
      "setup-cpb",
    ],
  },
  {
    id: "setup-pda-ligation",
    title:
      "Patent ductus arteriosus ligation (thoracotomy, VATS or NICU bedside): case setup",
    aliases: [
      "PDA ligation",
      "PDA clipping",
      "ductus ligation",
      "patent ductus closure",
      "VATS PDA",
      "NICU PDA ligation",
    ],
    summary:
      "Two different patients: an unstable ventilated preterm infant ligated at the NICU bedside with ketamine or fentanyl and rocuronium, or a well child fast-tracked after a thoracotomy or VATS with a regional block. Pre- and postductal SpO₂ and pressures catch a wrong vessel ligated.",
    jaffeSection: "12.4",
    sources: ["jaffe6-12.4"],
    related: [
      "setup-coarctation-repair",
      "setup-vats",
      "setup-asd-repair",
      "block-caudal",
    ],
  },
  {
    id: "setup-coarctation-repair",
    title:
      "Coarctation of the aorta repair (infant and child, left thoracotomy): case setup",
    aliases: [
      "coarctation repair",
      "CoA repair",
      "aortic coarctation",
      "end-to-end anastomosis",
      "extended end-to-end",
      "subclavian flap aortoplasty",
      "patch aortoplasty",
    ],
    summary:
      "Right-arm arterial line (nothing in the left arm), pressures above and below the clamp, mild hypothermia to 34–35°C, a short cross-clamp (10–20 min; over 30 min risks paraplegia) and preparation for unclamping acidosis; critical neonatal coarctation is ductal-dependent on PGE1 and is not fast-tracked.",
    jaffeSection: "12.4",
    sources: ["jaffe6-12.4"],
    related: ["setup-pda-ligation", "setup-vsd-repair", "setup-vats"],
  },
  {
    id: "setup-tetralogy-repair",
    title:
      "Tetralogy of Fallot repair (including pulmonary atresia with MAPCAs): case setup",
    aliases: [
      "TOF repair",
      "tetralogy repair",
      "tet repair",
      "complete repair of tetralogy",
      "Rastelli",
      "transannular patch",
      "MAPCA unifocalization",
      "tet spell",
    ],
    summary:
      "Keep preload, heart rate, contractility and SVR up and be ready for a tet spell (knee-chest, abdominal compression, volume, O₂, bicarbonate, morphine, phenylephrine, esmolol). After bypass expect a stiff RV: lower its afterload with ventilation, NO and milrinone, and watch for JET and heart block.",
    jaffeSection: "12.4",
    sources: ["jaffe6-12.4"],
    related: ["setup-vsd-repair", "setup-avsd-repair", "setup-cpb"],
  },
  {
    id: "setup-tapvc-repair",
    title:
      "Total anomalous pulmonary venous connection (TAPVC) repair: case setup",
    aliases: [
      "TAPVC repair",
      "TAPVR repair",
      "total anomalous pulmonary venous return",
      "obstructed TAPVC",
      "supracardiac TAPVC",
      "infradiaphragmatic TAPVC",
    ],
    summary:
      "Obstructed TAPVC is a true neonatal surgical emergency: the infant arrives intubated, in shock with pulmonary edema; volatiles are rarely tolerated, lowering PVR before repair worsens the edema, TEE can obstruct the confluence, and severe pulmonary hypertension after bypass may need NO 40 ppm or ECMO.",
    jaffeSection: "12.4",
    sources: ["jaffe6-12.4"],
    related: ["setup-asd-repair", "setup-cpb", "setup-tga-arterial-switch"],
  },
  {
    id: "setup-tga-arterial-switch",
    title:
      "Transposition of the great arteries: arterial switch (and Rastelli for TGA/VSD/PS): case setup",
    aliases: [
      "arterial switch",
      "Jatene",
      "ASO",
      "d-TGA",
      "D-transposition",
      "TGA repair",
      "LeCompte",
      "balloon atrial septostomy",
    ],
    summary:
      "Parallel circulations: survival depends on mixing (PFO, ASD, VSD, PDA on PGE1). Keep the PVR/SVR ratio from rising before bypass; after the switch watch the LA pressure, ECG and TEE for coronary ischemia (kinking, air, spasm) and a deconditioned LV.",
    jaffeSection: "12.4",
    sources: ["jaffe6-12.4"],
    related: ["setup-tapvc-repair", "setup-vsd-repair", "setup-cpb"],
  },
  {
    id: "setup-truncus-repair",
    title: "Truncus arteriosus repair: case setup",
    aliases: [
      "truncus arteriosus",
      "truncus repair",
      "common arterial trunk",
      "persistent truncus",
      "Collett and Edwards",
    ],
    summary:
      "Pulmonary overcirculation steals systemic and coronary flow: before bypass keep SpO₂ 75–85% with FiO₂ 0.21, no hyperventilation and PEEP, and diastolic pressure over 20 mm Hg. After the RV-PA conduit, expect pulmonary hypertensive crises (more after 1 month of age) and DiGeorge hypocalcemia.",
    jaffeSection: "12.4",
    sources: ["jaffe6-12.4"],
    related: ["setup-tetralogy-repair", "setup-vsd-repair", "setup-cpb"],
  },
  {
    id: "setup-bt-shunt-pa-band",
    title:
      "Modified Blalock-Taussig shunt or pulmonary artery band (single-ventricle palliation): case setup",
    aliases: [
      "BT shunt",
      "Blalock-Taussig shunt",
      "modified BT shunt",
      "systemic-to-pulmonary shunt",
      "PA banding",
      "pulmonary artery band",
      "tricuspid atresia palliation",
    ],
    summary:
      "First-stage palliation chosen by pulmonary blood flow: a 3–4 mm Gore-Tex B-T shunt when flow is low, a PA band (target SaO₂ about 80–85%) when flow is high. Balance PVR and SVR, keep IV lines free of air and particles, and be ready for CPB through the midline approach.",
    jaffeSection: "12.4",
    sources: ["jaffe6-12.4"],
    related: ["setup-bidirectional-glenn", "setup-fontan", "setup-norwood"],
  },
  {
    id: "setup-bidirectional-glenn",
    title: "Bidirectional Glenn (superior cavopulmonary) shunt: case setup",
    aliases: [
      "bidirectional Glenn",
      "BDG",
      "Glenn shunt",
      "superior cavopulmonary anastomosis",
      "hemi-Fontan",
      "stage II single ventricle",
    ],
    summary:
      "Second single-ventricle stage at about 3–6 months: SVC to right PA, unloading the single ventricle. Pulmonary flow becomes passive, so control PVR carefully, plan early extubation and spontaneous ventilation, and watch for SVC hypertension and cyanosis.",
    jaffeSection: "12.4",
    sources: ["jaffe6-12.4"],
    related: ["setup-bt-shunt-pa-band", "setup-fontan", "setup-norwood"],
  },
  {
    id: "setup-fontan",
    title: "Fontan (extracardiac total cavopulmonary connection): case setup",
    aliases: [
      "Fontan",
      "extracardiac Fontan",
      "total cavopulmonary connection",
      "TCPC",
      "fenestrated Fontan",
      "stage III single ventricle",
    ],
    summary:
      "Final single-ventricle stage: IVC to PA by an extracardiac Gore-Tex conduit, completing passive pulmonary flow. Early extubation, adequate preload, low PVR and sinus rhythm or AV pacing keep output up; the transpulmonary gradient (CVP minus atrial pressure) tracks the circuit.",
    jaffeSection: "12.4",
    sources: ["jaffe6-12.4"],
    related: [
      "setup-bidirectional-glenn",
      "setup-bt-shunt-pa-band",
      "setup-norwood",
    ],
  },
  {
    id: "setup-dorv-repair",
    title: "Double-outlet right ventricle repair: case setup",
    aliases: [
      "DORV repair",
      "double outlet right ventricle",
      "Taussig-Bing",
      "intraventricular tunnel repair",
      "DORV subaortic VSD",
    ],
    summary:
      "Physiology and anesthetic follow the VSD position: subaortic VSD behaves like a large VSD, DORV with pulmonary stenosis like tetralogy, subpulmonary VSD (Taussig-Bing) like TGA; plan from the specific repair.",
    jaffeSection: "12.4",
    sources: ["jaffe6-12.4"],
    related: [
      "setup-vsd-repair",
      "setup-tetralogy-repair",
      "setup-tga-arterial-switch",
    ],
  },
  {
    id: "setup-norwood",
    title:
      "Hypoplastic left heart syndrome: Norwood (stage I, B-T or Sano shunt): case setup",
    aliases: [
      "Norwood",
      "stage I palliation",
      "HLHS",
      "hypoplastic left heart",
      "Sano shunt",
      "RV-PA conduit",
      "Kishimoto/Sano modification",
    ],
    summary:
      "Systemic flow depends on the duct (PGE1) and the RV supplies both circulations: hold SaO₂ 75–85% (no hyperventilation; over 85% means systemic hypoperfusion). Deep hypothermic low-flow bypass or arrest; after repair aim for PaO₂ 30–50 mm Hg with MAP 40–50 mm Hg, often with the sternum left open.",
    jaffeSection: "12.4",
    sources: ["jaffe6-12.4"],
    related: [
      "setup-bt-shunt-pa-band",
      "setup-bidirectional-glenn",
      "setup-fontan",
    ],
  },
  {
    id: "setup-pediatric-neck-mass",
    title:
      "Pediatric neck mass excision (cystic hygroma, vascular malformation, lymph node, branchial and thyroglossal remnants): case setup",
    aliases: [
      "cystic hygroma",
      "lymphatic malformation",
      "cervical lymphangioma",
      "neck mass child",
      "lymph node excision child",
      "atypical mycobacterial adenitis",
      "vascular malformation neck",
    ],
    summary:
      "Most children are healthy, but large hygromas and malformations can obstruct the airway, encase great vessels and bleed suddenly: secure IV access first when obstruction is possible; keep spontaneous ventilation until the airway is secured; skip relaxant if the facial nerve is monitored; watch for postop edema.",
    jaffeSection: "12.5",
    sources: ["jaffe6-12.5"],
    related: [
      "setup-branchial-cleft-cyst",
      "setup-thyroglossal-cyst",
      "setup-deep-neck-abscess",
      "failed-airway",
    ],
  },
  {
    id: "setup-esophageal-foreign-body",
    title:
      "Pediatric esophageal foreign body removal and esophageal dilation (rigid esophagoscopy): case setup",
    aliases: [
      "esophageal foreign body",
      "coin ingestion",
      "rigid esophagoscopy child",
      "esophageal dilation child",
      "balloon dilation esophagus",
      "esophageal stricture dilation",
    ],
    summary:
      "Foreign body: full stomach, usually rapid sequence intubation, a very short case that can end abruptly. Dilation: often repeat patients after TEF repair, caustic ingestion or epidermolysis bullosa, with their own airway and preference history. The rigid scope can compress the trachea and perforate the esophagus.",
    jaffeSection: "12.5",
    sources: ["jaffe6-12.5"],
    related: [
      "setup-airway-foreign-body",
      "setup-esophagoscopy",
      "setup-tef-repair",
    ],
  },
  {
    id: "setup-pediatric-achalasia",
    title:
      "Pediatric achalasia: laparoscopic Heller myotomy with fundoplication or POEM: case setup",
    aliases: [
      "achalasia child",
      "pediatric Heller myotomy",
      "POEM",
      "peroral endoscopic myotomy",
      "Dor fundoplication",
      "Toupet fundoplication",
    ],
    summary:
      "A dilated esophagus full of retained material is an aspiration risk: two days of liquid diet, IV before induction, rapid sequence with cricoid pressure, and endoscopic suction before extubation. Watch for capnothorax or pneumothorax and low venous return during insufflation.",
    jaffeSection: "12.5",
    sources: ["jaffe6-12.5"],
    related: [
      "setup-lap-heller",
      "setup-esophagomyotomy",
      "setup-esophageal-foreign-body",
    ],
  },
  {
    id: "setup-tef-repair",
    title:
      "Tracheoesophageal fistula and esophageal atresia repair (thoracoscopic or thoracotomy): case setup",
    aliases: [
      "TEF repair",
      "esophageal atresia repair",
      "EA/TEF",
      "tracheoesophageal fistula",
      "long-gap esophageal atresia",
      "Foker procedure",
      "VACTERL",
    ],
    summary:
      "The neonatal fistula can steal ventilation into the stomach: suction the upper pouch; ventilate with low pressures; place the tube below the fistula (bevel posterior, depth from rigid bronchoscopy, confirmed with a flexible scope); expect desaturation during lung retraction; avoid neck extension and blind reintubation after repair.",
    jaffeSection: "12.5",
    sources: ["jaffe6-12.5"],
    related: [
      "setup-esophageal-foreign-body",
      "setup-pda-ligation",
      "setup-vats",
      "block-caudal",
    ],
  },
  {
    id: "setup-neonatal-lung-resection",
    title:
      "Neonatal and infant lung resection (CPAM, sequestration, congenital lobar overdistension): case setup",
    aliases: [
      "CPAM resection",
      "CCAM resection",
      "pulmonary sequestration",
      "congenital lobar emphysema",
      "congenital lobar overdistension",
      "infant lobectomy",
      "thoracoscopic lobectomy infant",
    ],
    summary:
      "Small airways make lung isolation hard: options are mainstem intubation, a bronchial blocker (outside or through the tube) or a DLT in older children. With congenital lobar overdistension avoid high-pressure ventilation and be ready for a rapid thoracotomy. Sequestrations carry a large systemic feeding artery.",
    jaffeSection: "12.5",
    sources: ["jaffe6-12.5"],
    related: [
      "setup-lung-resection",
      "setup-vats",
      "setup-empyema-drainage",
      "block-caudal",
    ],
  },
  {
    id: "setup-esophageal-replacement",
    title:
      "Pediatric esophageal replacement (colon interposition or gastric pull-up): case setup",
    aliases: [
      "colon interposition",
      "esophageal replacement child",
      "gastric pull-up child",
      "gastric tube esophagoplasty",
      "caustic stricture surgery",
      "long-gap esophageal atresia replacement",
    ],
    summary:
      "Toddlers after caustic stricture or failed atresia repair, often hypovolemic from bowel prep and with reflux: rapid sequence if reflux; no N₂O; epidural; moderate blood loss (20–40 mL/kg); traction on the trachea and mediastinum during the neck and pull-through stages.",
    jaffeSection: "12.5",
    sources: ["jaffe6-12.5"],
    related: [
      "setup-tef-repair",
      "setup-esophageal-foreign-body",
      "setup-esophagectomy",
    ],
  },
  {
    id: "setup-cdh-repair",
    title: "Congenital diaphragmatic hernia repair (neonate): case setup",
    aliases: [
      "CDH repair",
      "congenital diaphragmatic hernia",
      "Bochdalek hernia",
      "Morgagni hernia",
      "diaphragm repair neonate",
      "CDH on ECMO",
    ],
    summary:
      "Repair after stabilization: pulmonary hypoplasia and reactive pulmonary hypertension rule the case. Pressure-limited ventilation (PIP under 30 cm H₂O), preductal SaO₂ 95–100%, permissive hypercapnia, NO continued; avoid hypoxia, acidosis and hypothermia. Sudden desaturation suggests a contralateral pneumothorax.",
    jaffeSection: "12.5",
    sources: ["jaffe6-12.5"],
    related: [
      "setup-tef-repair",
      "setup-neonatal-lung-resection",
      "setup-pda-ligation",
    ],
  },
  {
    id: "setup-pyloromyotomy",
    title: "Pyloromyotomy for pyloric stenosis: case setup",
    aliases: [
      "pyloric stenosis",
      "pyloromyotomy",
      "Ramstedt",
      "laparoscopic pyloromyotomy",
      "hypertrophic pyloric stenosis",
    ],
    summary:
      "A medical problem first: correct dehydration and hypochloremic hypokalemic alkalosis before surgery. Then empty the stomach with repeated OG passes, rapid sequence, no opioids (post-alkalosis apnea), local infiltration and acetaminophen, and apnea monitoring for 24 h.",
    jaffeSection: "12.5",
    sources: ["jaffe6-12.5"],
    related: [
      "setup-pediatric-laparoscopy",
      "setup-inguinal-hernia",
      "setup-tef-repair",
    ],
  },
  {
    id: "setup-pediatric-abdominal-tumor",
    title:
      "Pediatric abdominal tumor resection (neuroblastoma, Wilms tumor, hepatoblastoma): case setup",
    aliases: [
      "neuroblastoma resection",
      "Wilms tumor",
      "nephroblastoma",
      "radical nephrectomy child",
      "hepatoblastoma resection",
      "pediatric liver resection",
      "Kasabach-Merritt",
    ],
    summary:
      "Large blood loss (20–100 mL/kg), IVs above the diaphragm (IVC invasion or clamping), combined epidural and GA, and catecholamine surges with neuroblastoma manipulation. Wilms tumor can extend up the IVC to the right atrium and embolize.",
    jaffeSection: "12.5",
    sources: ["jaffe6-12.5"],
    related: ["setup-nephrectomy", "setup-donor-hepatectomy", "hemorrhage"],
  },
  {
    id: "setup-nec-laparotomy",
    title:
      "Laparotomy or peritoneal drain for NEC and intestinal perforation (premature neonate): case setup",
    aliases: [
      "NEC laparotomy",
      "necrotizing enterocolitis",
      "perforated NEC",
      "spontaneous intestinal perforation",
      "peritoneal drain neonate",
      "bowel resection neonate",
    ],
    summary:
      "A septic, often extremely premature, coagulopathic neonate who may lose several blood volumes: resuscitate with volume before pressors, keep Hct over 35%, watch ionized calcium and potassium with transfusion, keep glucose up and the baby warm; SpO₂ 92–94% for retinopathy. Unstable infants may be operated on in the NICU.",
    jaffeSection: "12.5",
    sources: ["jaffe6-12.5"],
    related: ["setup-cdh-repair", "setup-abdominal-wall-defect", "hemorrhage"],
  },
  {
    id: "setup-kasai",
    title:
      "Kasai portoenterostomy for biliary atresia (with intraoperative cholangiogram): case setup",
    aliases: [
      "Kasai",
      "portoenterostomy",
      "biliary atresia",
      "intraoperative cholangiogram infant",
      "hepatoportoenterostomy",
    ],
    summary:
      "An infant of 6–12 weeks with cholestasis: give vitamin K beforehand and have FFP if the PT stays high; caudal catheter threaded to thoracic levels if coagulation is normal; no N₂O; large third-space losses; packs that shift the tube into the right mainstem.",
    jaffeSection: "12.5",
    sources: ["jaffe6-12.5"],
    related: [
      "setup-choledochal-cyst",
      "setup-pediatric-abdominal-tumor",
      "setup-donor-hepatectomy",
      "block-caudal",
    ],
  },
  {
    id: "setup-abdominal-wall-defect",
    title:
      "Gastroschisis and omphalocele repair (primary closure or silo): case setup",
    aliases: [
      "gastroschisis",
      "omphalocele",
      "abdominal wall defect",
      "silo placement",
      "exomphalos",
      "pentalogy of Cantrell",
    ],
    summary:
      "Large evaporative heat and fluid losses: rapid sequence after an OG tube, 10–15+ mL/kg/h third-space replacement, and pressure-guided closure. Intragastric pressure over 20 mm Hg with a CVP rise of 4 mm Hg means staged (silo) repair instead of a tight closure that causes abdominal compartment syndrome.",
    jaffeSection: "12.5",
    sources: ["jaffe6-12.5"],
    related: [
      "setup-nec-laparotomy",
      "setup-cdh-repair",
      "setup-pediatric-laparoscopy",
    ],
  },
  {
    id: "setup-pediatric-laparoscopy",
    title:
      "Laparoscopy and thoracoscopy in children (general principles): case setup",
    aliases: [
      "pediatric laparoscopy",
      "laparoscopic appendectomy child",
      "pediatric Nissen fundoplication",
      "laparoscopic cholecystectomy child",
      "pneumoperitoneum infant",
      "pediatric minimally invasive surgery",
    ],
    summary:
      "Pneumoperitoneum hits infants hardest (under 6 months): less FRC and compliance, rising CO₂ that may need hand ventilation, low venous return, endobronchial intubation as the carina rises, and possible reversal of shunts through a PFO or ductus.",
    jaffeSection: "12.5",
    sources: ["jaffe6-12.5"],
    related: [
      "setup-pyloromyotomy",
      "setup-inguinal-hernia",
      "setup-neonatal-lung-resection",
    ],
  },
  {
    id: "setup-hirschsprung-pullthrough",
    title:
      "Hirschsprung disease: leveling colostomy or pull-through (transanal, Soave, Swenson, Duhamel): case setup",
    aliases: [
      "Hirschsprung",
      "pull-through",
      "transanal pull-through",
      "Soave",
      "Swenson",
      "Duhamel",
      "leveling colostomy",
      "congenital megacolon",
    ],
    summary:
      "Usually healthy, sometimes malnourished infants: combined epidural and GA, relaxant still needed, upper-limb IVs, 10–20 mL/kg to replace bowel-prep deficits, glucose for neonates, and time spent waiting for frozen sections. Enterocolitis raises mortality.",
    jaffeSection: "12.5",
    sources: ["jaffe6-12.5"],
    related: [
      "setup-anorectoplasty",
      "setup-pediatric-laparoscopy",
      "setup-nec-laparotomy",
    ],
  },
  {
    id: "setup-anorectoplasty",
    title:
      "Imperforate anus and cloaca repair (PSARP or laparoscopic pull-through): case setup",
    aliases: [
      "imperforate anus",
      "anorectal malformation",
      "PSARP",
      "posterior sagittal anorectoplasty",
      "Pena procedure",
      "cloaca repair",
      "VACTERL",
    ],
    summary:
      "Check the VACTERL list (heart, C-spine, kidneys, radius, prior TEF), then combined lumbar epidural and GA, prone jackknife with possible turn, upper-limb IVs, moderate third-space loss and mild acidosis when losses are replaced with bicarbonate-free fluids.",
    jaffeSection: "12.5",
    sources: ["jaffe6-12.5"],
    related: [
      "setup-hirschsprung-pullthrough",
      "setup-tef-repair",
      "setup-pediatric-hernia",
    ],
  },
  {
    id: "setup-pediatric-hernia",
    title:
      "Pediatric inguinal hernia, hydrocele and umbilical hernia repair (including ex-premature infants): case setup",
    aliases: [
      "pediatric inguinal hernia",
      "inguinal hernia",
      "herniorrhaphy child",
      "hydrocele repair",
      "umbilical hernia child",
      "ex-premature hernia",
      "laparoscopic hernia child",
      "spinal anesthesia infant",
    ],
    summary:
      "The most common pediatric operation: mask induction, caudal (bilateral) or ilioinguinal/iliohypogastric block (unilateral), LMA if healthy and over 18 months. Ex-premature infants under about 60 weeks postconceptual age need overnight apnea and bradycardia monitoring; awake spinal is an option for the highest-risk ones.",
    jaffeSection: "12.5",
    sources: ["jaffe6-12.5"],
    related: [
      "setup-inguinal-hernia",
      "setup-pediatric-laparoscopy",
      "setup-lap-inguinal-hernia",
      "block-ilioinguinal",
      "block-caudal",
    ],
  },
  {
    id: "setup-sacrococcygeal-teratoma",
    title: "Sacrococcygeal teratoma resection (neonate or infant): case setup",
    aliases: [
      "sacrococcygeal teratoma",
      "SCT resection",
      "neonatal teratoma",
      "coccygectomy infant",
      "Currarino triad",
    ],
    summary:
      "Massive bleeding (20–80 mL/kg) from a vascular pelvic tumor with AV fistulas, possible high-output heart failure and coagulopathy; no epidural; two large IVs, arterial line, calcium and acidosis correction; prone, often after an abdominal stage; usually ventilated after.",
    jaffeSection: "12.5",
    sources: ["jaffe6-12.5"],
    related: [
      "setup-pediatric-abdominal-tumor",
      "setup-myelomeningocele",
      "hemorrhage",
    ],
  },
  {
    id: "setup-exit-procedure",
    title: "EXIT procedure (ex utero intrapartum treatment): case setup",
    aliases: [
      "EXIT procedure",
      "ex utero intrapartum treatment",
      "EXIT to ECMO",
      "EXIT to airway",
      "fetal neck mass delivery",
      "CHAOS",
      "uteroplacental bypass",
    ],
    summary:
      "Two patients: the mother under GA with deep uterine relaxation (high-concentration volatile ± NTG, BP held with phenylephrine and ephedrine, minimal fluid) while the partly delivered fetus stays on placental gas exchange until its airway is secured; then cord clamped, volatile off, oxytocin on, and watch for atony.",
    jaffeSection: "12.5",
    sources: ["jaffe6-12.5"],
    related: [
      "setup-cesarean",
      "setup-pediatric-neck-mass",
      "setup-cdh-repair",
    ],
  },
  {
    id: "setup-pediatric-renal-surgery",
    title:
      "Pediatric kidney and upper tract surgery (nephrectomy, partial nephrectomy, nephroureterectomy, open pyeloplasty, TUU): case setup",
    aliases: [
      "pediatric nephrectomy",
      "partial nephrectomy child",
      "heminephrectomy",
      "nephroureterectomy child",
      "Anderson-Hynes pyeloplasty",
      "dismembered pyeloplasty",
      "UPJ obstruction child",
      "transureteroureterostomy",
      "dorsal lumbotomy",
    ],
    summary:
      "From healthy infants with UPJ obstruction to children with end-stage renal disease: no succinylcholine with renal failure; rocuronium or cisatracurium; protect AV fistulas; washed or fresh blood if K⁺ is high; minimal fluids if oliguric; careful flank or prone positioning; hydromorphone rather than morphine in renal failure.",
    jaffeSection: "12.6",
    sources: ["jaffe6-12.6"],
    related: [
      "setup-pediatric-robotic-urology",
      "setup-pyeloplasty",
      "setup-pediatric-abdominal-tumor",
    ],
  },
  {
    id: "setup-pediatric-pcnl",
    title: "Pediatric percutaneous nephrolithotomy (PCNL): case setup",
    aliases: [
      "PCNL child",
      "percutaneous nephrolithotomy child",
      "pediatric kidney stone surgery",
      "nephrostomy stone removal",
    ],
    summary:
      "Prone GA with blood available (the tract can disrupt intrarenal vessels), warmed irrigation, and attention to how much and which irrigating fluid is absorbed (TUR-like hyponatremia and volume overload). No ketorolac.",
    jaffeSection: "12.6",
    sources: ["jaffe6-12.6"],
    related: [
      "setup-pediatric-cystoscopy",
      "setup-percutaneous-nephrolithotomy",
      "setup-pediatric-renal-surgery",
    ],
  },
  {
    id: "setup-pediatric-cystoscopy",
    title:
      "Pediatric cystoscopy, PUV ablation, stents, ureteroscopy and ESWL: case setup",
    aliases: [
      "pediatric cystoscopy",
      "posterior urethral valves",
      "PUV ablation",
      "ureterocele incision",
      "Deflux injection",
      "subureteric injection",
      "pediatric ureteroscopy",
      "laser lithotripsy child",
      "ESWL child",
      "stent removal child",
    ],
    summary:
      "Short lithotomy (frog-leg in small children) cases, often LMA or mask; avoid large relaxant doses before ureteral access is confirmed (a failed access becomes a short stent-only case), but paralyze for upper-tract work. Indigo carmine, methylene blue and fluorescein each have side effects.",
    jaffeSection: "12.6",
    sources: ["jaffe6-12.6"],
    related: [
      "setup-pediatric-pcnl",
      "setup-ureteral-reimplant",
      "setup-cystoscopy",
    ],
  },
  {
    id: "setup-ureteral-reimplant",
    title: "Ureteral reimplantation and vesicostomy (open): case setup",
    aliases: [
      "ureteral reimplantation",
      "ureteroneocystostomy",
      "Cohen reimplant",
      "vesicoureteral reflux surgery",
      "megaureter repair",
      "vesicostomy",
      "Blocksom vesicostomy",
    ],
    summary:
      "Extraperitoneal Pfannenstiel surgery on a relaxed patient (the surgeon may ask to limit N₂O); caudal or epidural helps, but ask early whether a urethral catheter will stay, because neuraxial blocks raise the risk of retention.",
    jaffeSection: "12.6",
    sources: ["jaffe6-12.6"],
    related: [
      "setup-pediatric-cystoscopy",
      "setup-bladder-augmentation",
      "setup-pediatric-robotic-urology",
    ],
  },
  {
    id: "setup-bladder-augmentation",
    title:
      "Bladder augmentation, continent catheterizable stoma (Mitrofanoff, Monti) and bladder neck reconstruction: case setup",
    aliases: [
      "bladder augmentation",
      "augmentation cystoplasty",
      "enterocystoplasty",
      "Mitrofanoff",
      "appendicovesicostomy",
      "Monti",
      "bladder neck reconstruction",
      "exstrophy repair",
      "neurogenic bladder surgery",
    ],
    summary:
      "Long, open, often repeat operations in children with spina bifida, cerebral palsy or exstrophy: latex-free room, check bowel-prep dehydration and electrolytes, protect VP shunts, large insensible losses from wide intraperitoneal exposure, epidural recommended.",
    jaffeSection: "12.6",
    sources: ["jaffe6-12.6"],
    related: [
      "setup-ureteral-reimplant",
      "setup-tethered-cord",
      "setup-myelomeningocele",
    ],
  },
  {
    id: "setup-hypospadias",
    title: "Hypospadias repair and circumcision: case setup",
    aliases: [
      "hypospadias repair",
      "TIP urethroplasty",
      "MAGPI",
      "circumcision child",
      "penile block",
      "chordee repair",
      "urethrocutaneous fistula repair",
    ],
    summary:
      "Healthy toddlers: GA (tube or LMA) with a caudal or penile block. For distal hypospadias without a urethral catheter, skip the caudal (retention would force catheterization of the new urethra). Saline injected to make an artificial erection can be absorbed in small children. Caudal blocks are still considered appropriate despite a reported link to fistulas.",
    jaffeSection: "12.6",
    sources: ["jaffe6-12.6"],
    related: [
      "setup-orchiopexy",
      "setup-pediatric-hernia",
      "setup-penile-surgery",
      "block-caudal",
    ],
  },
  {
    id: "setup-pediatric-genitoplasty",
    title:
      "Pediatric genital surgery: urethral prolapse, clitoroplasty and vaginoplasty (CAH, urogenital sinus): case setup",
    aliases: [
      "clitoroplasty",
      "vaginoplasty child",
      "feminizing genitoplasty",
      "urogenital sinus repair",
      "urethral prolapse repair",
      "CAH surgery",
      "introital mass biopsy",
    ],
    summary:
      "Lithotomy perineal or abdominoperineal surgery; children with congenital adrenal hyperplasia need stress-dose glucocorticoid and mineralocorticoid replacement before the start and electrolyte and glucose checks, with adrenal insufficiency a postop risk. Epidural recommended for complex cases.",
    jaffeSection: "12.6",
    sources: ["jaffe6-12.6"],
    related: [
      "setup-hypospadias",
      "setup-anorectoplasty",
      "setup-urologic-vaginal-surgery",
    ],
  },
  {
    id: "setup-orchiopexy",
    title:
      "Orchiopexy, testicular torsion, hydrocelectomy and radical orchiectomy (inguinoscrotal surgery): case setup",
    aliases: [
      "orchiopexy",
      "orchidopexy",
      "undescended testis",
      "cryptorchidism surgery",
      "testicular torsion",
      "scrotal exploration",
      "Fowler-Stevens",
      "radical orchiectomy child",
      "hydrocelectomy",
    ],
    summary:
      "Short outpatient groin or scrotal cases: mask induction, LMA or tube, caudal or ilioinguinal block (equally effective; caudal risks retention), at least 2 MAC before incision without a block. Torsion is an emergency (testis infarcts within hours), so treat as a full stomach as appropriate and do not delay.",
    jaffeSection: "12.6",
    sources: ["jaffe6-12.6"],
    related: [
      "setup-pediatric-hernia",
      "setup-pediatric-robotic-urology",
      "setup-hypospadias",
      "block-ilioinguinal",
      "block-caudal",
    ],
  },
  {
    id: "setup-pediatric-robotic-urology",
    title:
      "Pediatric laparoscopic and robotic urology (nonpalpable testis, varicocele, robotic pyeloplasty, nephrectomy, reimplant): case setup",
    aliases: [
      "diagnostic laparoscopy nonpalpable testis",
      "laparoscopic orchiopexy",
      "varicocelectomy child",
      "robotic pyeloplasty child",
      "robotic nephrectomy child",
      "robotic ureteral reimplant",
      "Lich-Gregoir",
    ],
    summary:
      "Pneumoperitoneum (12–16 mm Hg) in children plus a docked robot that blocks access: OG tube after induction; secure the child for table tilts; check lines before docking; rehearse undocking; never move the table with instruments in; watch urine output; hold large relaxant doses until the diagnostic look decides the case.",
    jaffeSection: "12.6",
    sources: ["jaffe6-12.6"],
    related: [
      "setup-pediatric-laparoscopy",
      "setup-orchiopexy",
      "setup-pediatric-renal-surgery",
    ],
  },
  {
    id: "setup-supracondylar-pinning",
    title:
      "Supracondylar humerus fracture: closed reduction and percutaneous pinning (or open reduction): case setup",
    aliases: [
      "supracondylar fracture",
      "CRPP elbow",
      "pediatric elbow fracture",
      "Gartland type 3",
      "percutaneous pinning humerus",
    ],
    summary:
      "The most common pediatric fracture needing GA: often a full stomach, document the neurovascular exam before induction and on waking, complete relaxation for the reduction; regional blocks are relatively contraindicated when neurovascular function is compromised.",
    jaffeSection: "12.7",
    sources: ["jaffe6-12.7"],
    related: [
      "setup-lateral-condyle-fracture",
      "setup-arm-surgery",
      "block-supraclavicular",
    ],
  },
  {
    id: "setup-lateral-condyle-fracture",
    title:
      "Lateral condyle humerus fracture: closed or open reduction and pinning: case setup",
    aliases: [
      "lateral condyle fracture",
      "lateral condylar fracture",
      "elbow ORIF child",
      "physeal elbow fracture",
    ],
    summary:
      "An intra-articular physeal fracture that needs anatomic reduction (displacement over 2 mm): GA with relaxation, sterile tourniquet for open cases, fluoroscopy. Neurovascular injury is rare, unlike supracondylar fractures.",
    jaffeSection: "12.7",
    sources: ["jaffe6-12.7"],
    related: [
      "setup-supracondylar-pinning",
      "setup-arm-surgery",
      "block-infraclavicular",
    ],
  },
  {
    id: "setup-bone-cyst-injection",
    title:
      "Unicameral bone cyst aspiration and injection (or open curettage): case setup",
    aliases: [
      "unicameral bone cyst",
      "UBC injection",
      "simple bone cyst",
      "bone marrow injection cyst",
      "bone cyst curettage",
    ],
    summary:
      "A short percutaneous procedure under GA with fluoroscopy; the main hazard is intraosseous air embolism if the first needle is aspirated once the venting needle is in.",
    jaffeSection: "12.7",
    sources: ["jaffe6-12.7"],
    related: [
      "setup-bone-tumor-excision",
      "setup-supracondylar-pinning",
      "setup-leg-foot-biopsy",
    ],
  },
  {
    id: "setup-torticollis-release",
    title:
      "Sternocleidomastoid release for congenital muscular torticollis: case setup",
    aliases: [
      "torticollis release",
      "sternocleidomastoid release",
      "unipolar release",
      "bipolar release",
      "congenital muscular torticollis",
    ],
    summary:
      "A short neck operation in a healthy child over 1 year: GA with a well-secured tube, head turned, and a surgical field close to the spinal accessory nerve, jugular veins and carotid.",
    jaffeSection: "12.7",
    sources: ["jaffe6-12.7"],
    related: [
      "setup-pediatric-neck-mass",
      "setup-branchial-cleft-cyst",
      "setup-thyroglossal-cyst",
    ],
  },
  {
    id: "setup-pollicization",
    title:
      "Pollicization (index finger to thumb) for thumb aplasia or hypoplasia: case setup",
    aliases: [
      "pollicization",
      "thumb reconstruction child",
      "hypoplastic thumb",
      "radial longitudinal deficiency",
      "thumb aplasia",
    ],
    summary:
      "A 3–4 h hand operation under tourniquet in a toddler who may have VACTERL, Holt-Oram (septal defects), TAR (thrombocytopenia) or Fanconi anemia: screen the heart and blood count before GA ± brachial plexus block.",
    jaffeSection: "12.7",
    sources: ["jaffe6-12.7"],
    related: [
      "setup-syndactyly-release",
      "setup-hand-fracture-fixation",
      "block-axillary",
    ],
  },
  {
    id: "setup-syndactyly-release",
    title: "Syndactyly release with full-thickness skin graft: case setup",
    aliases: [
      "syndactyly release",
      "webbed fingers",
      "syndactyly reconstruction",
      "Apert hand surgery",
    ],
    summary:
      "A 2–4 h tourniquet hand case in an infant or toddler, usually before 18 months; groin skin graft; long-arm cast. Apert syndrome patients need a careful airway evaluation.",
    jaffeSection: "12.7",
    sources: ["jaffe6-12.7"],
    related: [
      "setup-pollicization",
      "setup-hand-fracture-fixation",
      "block-axillary",
    ],
  },
  {
    id: "setup-pediatric-spinal-fusion",
    title:
      "Posterior spinal instrumentation and fusion for pediatric scoliosis (idiopathic or neuromuscular): case setup",
    aliases: [
      "scoliosis surgery",
      "posterior spinal fusion child",
      "PSF",
      "adolescent idiopathic scoliosis surgery",
      "neuromuscular scoliosis",
      "pedicle screw fusion child",
      "wake-up test",
    ],
    summary:
      "Long prone surgery (2–6 h) with blood loss of 1200–3000 mL, most toward the end; SSEP/MEP monitoring and sometimes a wake-up test; neuromuscular patients add cardiomyopathy, MH risk (muscular dystrophy), GERD and poor reflexes (cerebral palsy) and latex allergy (myelomeningocele).",
    jaffeSection: "12.7",
    sources: ["jaffe6-12.7", "jaffe6-1.3"],
    related: [
      "setup-combined-spinal-fusion",
      "setup-anterior-scoliosis-fusion",
      "mh",
    ],
  },
  {
    id: "setup-anterior-scoliosis-fusion",
    title:
      "Anterior spinal release or instrumented fusion for scoliosis (thoracoabdominal approach): case setup",
    aliases: [
      "anterior spinal fusion",
      "anterior release scoliosis",
      "thoracoabdominal spine approach",
      "front and back fusion",
      "anterior instrumentation scoliosis",
    ],
    summary:
      "Full lateral decubitus with an opened chest and divided diaphragm near the great vessels: lung isolation or retraction, chest tube, possible massive bleeding (500–2000 mL), often followed by a posterior fusion; any elective hypotension must be reversed before closure.",
    jaffeSection: "12.7",
    sources: ["jaffe6-12.7", "jaffe6-1.3"],
    related: [
      "setup-pediatric-spinal-fusion",
      "setup-anterior-thoracolumbar-reconstruction",
      "setup-combined-spinal-fusion",
    ],
  },
  {
    id: "setup-pediatric-pelvic-osteotomy",
    title:
      "Pediatric pelvic osteotomy (Salter, Pemberton, Dial) and shelf or Chiari acetabular augmentation: case setup",
    aliases: [
      "Salter osteotomy",
      "Pemberton osteotomy",
      "Dial osteotomy",
      "Steel triple osteotomy",
      "shelf procedure",
      "Chiari osteotomy",
      "acetabular augmentation",
      "DDH surgery",
    ],
    summary:
      "Hip dysplasia surgery ending in a spica cast: blood loss 100–800 mL can approach a small child's blood volume, so plan access and transfusion; caudal or epidural analgesia; keep the child asleep until the final radiograph confirms the cast.",
    jaffeSection: "12.7",
    sources: ["jaffe6-12.7"],
    related: [
      "setup-hip-open-reduction",
      "setup-proximal-femoral-osteotomy",
      "setup-periacetabular-osteotomy",
    ],
  },
  {
    id: "setup-hip-open-reduction",
    title:
      "Open reduction of developmental hip dislocation ± femoral shortening: case setup",
    aliases: [
      "open reduction hip child",
      "DDH open reduction",
      "congenital hip dislocation surgery",
      "femoral shortening osteotomy",
      "closed reduction hip arthrogram",
    ],
    summary:
      "Arthrogram and often an attempted closed reduction first, then open reduction (± subtrochanteric shortening): blood loss up to 400 mL, spica cast on a frame, and no waking until the last radiograph confirms the cast. Watch for associated arthrogryposis, Larsen disease, myelomeningocele.",
    jaffeSection: "12.7",
    sources: ["jaffe6-12.7"],
    related: [
      "setup-pediatric-pelvic-osteotomy",
      "setup-proximal-femoral-osteotomy",
      "setup-adductor-psoas-release",
    ],
  },
  {
    id: "setup-adductor-psoas-release",
    title:
      "Adductor and psoas release or transfer, Ober fasciotomy and Yount release (neuromuscular contractures): case setup",
    aliases: [
      "adductor tenotomy",
      "adductor release",
      "psoas release",
      "adductor transfer",
      "Ober fasciotomy",
      "Yount release",
      "cerebral palsy hip surgery",
    ],
    summary:
      "Short, often bilateral contracture releases in children with cerebral palsy or flaccid paralysis: GERD and weak airway reflexes, succinylcholine sensitivity and nondepolarizer resistance (cerebral palsy), avoid depolarizers with profound weakness, pressure sores, and casts applied under anesthesia.",
    jaffeSection: "12.7",
    sources: ["jaffe6-12.7"],
    related: [
      "setup-hip-open-reduction",
      "setup-pediatric-pelvic-osteotomy",
      "setup-foot-tendon-transfer",
    ],
  },
  {
    id: "setup-scfe-pinning",
    title:
      "Slipped capital femoral epiphysis: in situ screw fixation or open epiphysiodesis: case setup",
    aliases: [
      "SCFE pinning",
      "slipped capital femoral epiphysis",
      "in situ pinning",
      "modified Dunn",
      "cannulated screw hip child",
    ],
    summary:
      "Often obese adolescents (aspiration risk and airway planning; endocrine causes such as hypothyroidism); short percutaneous screw fixation on a fracture or radiolucent table, frequently bilateral; open epiphysiodesis bleeds more (200–500 mL).",
    jaffeSection: "12.7",
    sources: ["jaffe6-12.7"],
    related: [
      "setup-proximal-femoral-osteotomy",
      "setup-hip-fracture",
      "setup-lap-bariatric",
    ],
  },
  {
    id: "setup-flexible-nailing",
    title:
      "Flexible intramedullary nailing of pediatric long-bone fractures: case setup",
    aliases: [
      "flexible nailing",
      "elastic nail",
      "TEN nailing",
      "titanium elastic nails",
      "pediatric femur fracture",
      "Nancy nail",
    ],
    summary:
      "Trauma in a usually healthy school-age child: full-stomach precautions, relaxation for reduction, fracture or radiolucent table with fluoroscopy; blood loss mostly from the fracture itself (50–200 mL if opened).",
    jaffeSection: "12.7",
    sources: ["jaffe6-12.7"],
    related: [
      "setup-femoral-im-nail",
      "setup-tibial-im-nail",
      "setup-supracondylar-pinning",
    ],
  },
  {
    id: "setup-proximal-femoral-osteotomy",
    title:
      "Pediatric proximal femoral (varus derotation) osteotomy: case setup",
    aliases: [
      "varus derotation osteotomy",
      "VDRO",
      "proximal femoral osteotomy child",
      "Southwick osteotomy",
      "Kramer osteotomy",
      "femoral derotation osteotomy child",
    ],
    summary:
      "A lateral-thigh osteotomy with plate fixation, often in children with cerebral palsy or myelomeningocele: blood loss 250–1000 mL (a perforating profunda branch can bleed), fracture or radiolucent table, frequent spica cast.",
    jaffeSection: "12.7",
    sources: ["jaffe6-12.7"],
    related: [
      "setup-hip-open-reduction",
      "setup-pediatric-pelvic-osteotomy",
      "setup-femoral-osteotomy",
    ],
  },
  {
    id: "setup-epiphysiodesis",
    title:
      "Epiphysiodesis and guided growth (drilling, staples, eight-plates): case setup",
    aliases: [
      "epiphysiodesis",
      "guided growth",
      "eight-plate",
      "physeal stapling",
      "percutaneous epiphysiodesis",
      "leg length discrepancy surgery",
    ],
    summary:
      "A short knee-level operation in a healthy adolescent (about 1 h, under 50 mL blood loss), often under tourniquet with fluoroscopy; rare compartment syndrome and peroneal palsy.",
    jaffeSection: "12.7",
    sources: ["jaffe6-12.7"],
    related: [
      "setup-limb-lengthening",
      "setup-flexible-nailing",
      "setup-scfe-pinning",
    ],
  },
  {
    id: "setup-sofield-rodding",
    title:
      "Sofield fragmentation and rodding (osteogenesis imperfecta): case setup",
    aliases: [
      "Sofield procedure",
      "fragmentation rodding",
      "osteogenesis imperfecta surgery",
      "telescoping rod",
      "Fassier-Duval rod",
      "Bailey-Dubow rod",
    ],
    summary:
      "Osteogenesis imperfecta: bones (and teeth) break with a BP cuff, positioning or laryngoscopy, intraop hyperthermia is common, neck motion is often limited, and severe cases have restrictive lung disease.",
    jaffeSection: "12.7",
    sources: ["jaffe6-12.7"],
    related: [
      "setup-flexible-nailing",
      "setup-limb-lengthening",
      "setup-epiphysiodesis",
    ],
  },
  {
    id: "setup-limb-lengthening",
    title:
      "Limb lengthening with external fixation (Wagner, Orthofix, Ilizarov): case setup",
    aliases: [
      "limb lengthening",
      "Ilizarov",
      "Orthofix",
      "distraction osteogenesis",
      "external fixator lengthening",
      "callotasis",
    ],
    summary:
      "Placement of a lengthening frame for discrepancies over 5 cm: 1–4 h, little blood loss, acute lengthening can raise BP, and the months of distraction bring severe pain (7–8), pin infections and psychological strain, so plan strong multimodal analgesia.",
    jaffeSection: "12.7",
    sources: ["jaffe6-12.7"],
    related: [
      "setup-epiphysiodesis",
      "setup-tibial-external-fixation",
      "setup-femoral-external-fixation",
    ],
  },
  {
    id: "setup-triple-arthrodesis",
    title:
      "Triple arthrodesis and Grice extra-articular subtalar fusion: case setup",
    aliases: [
      "triple arthrodesis",
      "Grice procedure",
      "subtalar arthrodesis child",
      "hindfoot fusion",
      "cavovarus foot surgery",
    ],
    summary:
      "Hindfoot realignment in children with neuromuscular disease (cerebral palsy, polio, myelomeningocele, Charcot-Marie-Tooth): 1–5 h, little blood loss, above-knee cast; relaxant sensitivity in Charcot-Marie-Tooth and GERD in cerebral palsy.",
    jaffeSection: "12.7",
    sources: ["jaffe6-12.7"],
    related: [
      "setup-clubfoot-release",
      "setup-foot-tendon-transfer",
      "setup-ankle-arthrodesis",
    ],
  },
  {
    id: "setup-clubfoot-release",
    title: "Surgical clubfoot release (Turco, Cincinnati, Carroll): case setup",
    aliases: [
      "clubfoot release",
      "talipes equinovarus surgery",
      "posteromedial release",
      "Cincinnati incision",
      "Achilles tenotomy infant",
      "Ponseti tenotomy",
    ],
    summary:
      "Infants and young children whose clubfoot resisted Ponseti casting: 1–2 h per foot (often bilateral) under tourniquet, prone or supine; check for arthrogryposis, Larsen or Freeman-Sheldon syndromes (difficult intubation) and spinal dysraphism.",
    jaffeSection: "12.7",
    sources: ["jaffe6-12.7"],
    related: [
      "setup-triple-arthrodesis",
      "setup-foot-tendon-transfer",
      "setup-tethered-cord",
    ],
  },
  {
    id: "setup-epidermolysis-bullosa",
    title:
      "Anesthesia for epidermolysis bullosa (hand contracture release and other surgery): case setup",
    aliases: [
      "epidermolysis bullosa",
      "EB anesthesia",
      "recessive dystrophic EB",
      "mitten hand release",
      "EB hand surgery",
    ],
    summary:
      "Friction and shear, not pressure, raise new blisters: no adhesive anywhere, lubricate masks, tubes and laryngoscopes, pad cuffs, plan for a difficult airway (oral scarring, small mouth) and aspiration (esophageal stricture), and use a smaller tube.",
    jaffeSection: "12.7",
    sources: ["jaffe6-12.7", "jaffe6-13.2"],
    related: [
      "setup-syndactyly-release",
      "setup-burn-excision-grafting",
      "setup-esophageal-foreign-body",
      "setup-pediatric-gi-endoscopy",
    ],
  },
  {
    id: "setup-craniofacial-advancement",
    title:
      "Major secondary craniofacial surgery (monobloc or frontofacial advancement, LeFort III, facial bipartition): case setup",
    aliases: [
      "monobloc advancement",
      "frontofacial advancement",
      "LeFort III child",
      "facial bipartition",
      "box osteotomy",
      "hypertelorism correction",
      "midface distraction",
    ],
    summary:
      "Long (4–10 h) combined intra- and extracranial surgery in syndromic children (Crouzon, Apert): difficult airway, oral RAE sutured in place, heavy blood loss, ICP control, VAE and the oculocardiac reflex, and often postop ventilation.",
    jaffeSection: "12.8",
    sources: ["jaffe6-12.8"],
    related: [
      "setup-craniosynostosis",
      "setup-lefort-osteotomy",
      "setup-mandibular-osteotomy",
    ],
  },
  {
    id: "setup-cleft-lip-repair",
    title:
      "Cleft lip repair (unilateral or bilateral, lip adhesion, nasoalveolar molding removal): case setup",
    aliases: [
      "cleft lip repair",
      "cheiloplasty",
      "Millard rotation advancement",
      "bilateral cleft lip",
      "lip adhesion",
      "primary cleft rhinoplasty",
    ],
    summary:
      "Infants (often by the rule of 10s: Hb over 10 g/dL, 10 weeks, 10 lb): inhalational induction; oral RAE midline on the lower lip; table turned; a calm emergence (crying strains the repair) and nasal stents that may block nasal breathing.",
    jaffeSection: "12.8",
    sources: ["jaffe6-12.8"],
    related: [
      "setup-palatoplasty",
      "setup-alveolar-bone-graft",
      "setup-secondary-cleft-surgery",
    ],
  },
  {
    id: "setup-palatoplasty",
    title:
      "Cleft palate repair (palatoplasty: von Langenbeck, Wardill-Kilner, Furlow): case setup",
    aliases: [
      "palatoplasty",
      "cleft palate repair",
      "Furlow palatoplasty",
      "intravelar veloplasty",
      "von Langenbeck",
      "submucous cleft repair",
    ],
    summary:
      "A 9–18 month old with a smaller oropharyngeal airway: the Dingman gag can kink or displace the RAE; blood collects in the pharynx; up to 30% of Pierre Robin children struggle to breathe afterward (tongue stitch, no oral or nasal airways, ICU for difficult airways).",
    jaffeSection: "12.8",
    sources: ["jaffe6-12.8"],
    related: [
      "setup-cleft-lip-repair",
      "setup-pharyngoplasty",
      "setup-tonsillectomy",
    ],
  },
  {
    id: "setup-pharyngoplasty",
    title:
      "Pharyngoplasty for velopharyngeal insufficiency (pharyngeal flap, sphincter pharyngoplasty): case setup",
    aliases: [
      "pharyngoplasty",
      "pharyngeal flap",
      "sphincter pharyngoplasty",
      "Orticochea",
      "velopharyngeal insufficiency surgery",
      "VPI surgery",
    ],
    summary:
      "Secondary palate surgery in children aged 3–11 for hypernasal speech: shared airway with a Dingman gag, no nasal suctioning or nasal airways afterward, and new OSA from the flap. In velocardiofacial syndrome the internal carotids may lie medially in the posterior pharynx.",
    jaffeSection: "12.8",
    sources: ["jaffe6-12.8"],
    related: [
      "setup-palatoplasty",
      "setup-tonsillectomy",
      "setup-cleft-lip-repair",
    ],
  },
  {
    id: "setup-alveolar-bone-graft",
    title:
      "Alveolar cleft repair with bone graft (iliac crest or cranial): case setup",
    aliases: [
      "alveolar bone graft",
      "alveolar cleft repair",
      "secondary alveolar bone grafting",
      "gingivoalveoloplasty",
      "oronasal fistula repair",
    ],
    summary:
      "School-age children (8–12) with an oral and an iliac (or cranial) site: two instrument setups, graft site on the side away from the anesthesiologist, throat pack, Dingman gag, no nasal suctioning on the cleft side, and hip pain afterward.",
    jaffeSection: "12.8",
    sources: ["jaffe6-12.8"],
    related: [
      "setup-cleft-lip-repair",
      "setup-palatoplasty",
      "setup-secondary-cleft-surgery",
    ],
  },
  {
    id: "setup-secondary-cleft-surgery",
    title:
      "Secondary cleft lip and nose surgery (lip revision, cleft rhinoplasty, Abbe lip-switch flap): case setup",
    aliases: [
      "cleft lip revision",
      "cleft rhinoplasty",
      "Abbe flap",
      "Abbe-Estlander flap",
      "lip switch flap",
      "secondary cleft deformity",
    ],
    summary:
      "From a short scar revision to rhinoplasty with septal or ear cartilage, or an Abbe lip-switch flap that leaves the lips joined by a fragile pedicle for 7–11 days: plan the airway and extubation (nasal RAE for lip-only work); a calm emergence and minimal sedation-related obstruction.",
    jaffeSection: "12.8",
    sources: ["jaffe6-12.8"],
    related: [
      "setup-cleft-lip-repair",
      "setup-rhinoplasty",
      "setup-alveolar-bone-graft",
    ],
  },
  {
    id: "setup-otoplasty",
    title:
      "Otoplasty and microtia reconstruction (rib cartilage or porous polyethylene framework): case setup",
    aliases: [
      "otoplasty",
      "prominent ear correction",
      "microtia reconstruction",
      "ear reconstruction rib graft",
      "Medpor ear",
      "hemifacial microsomia ear",
    ],
    summary:
      "Prominent ears are usually an isolated finding in a healthy child; microtia belongs to hemifacial microsomia (small asymmetric jaw and possible difficult intubation), and the rib cartilage harvest risks pneumothorax. The head is turned side to side, so secure the tube.",
    jaffeSection: "12.8",
    sources: ["jaffe6-12.8", "jaffe6-3.0"],
    related: [
      "setup-tympanomastoidectomy",
      "setup-cochlear-implant",
      "setup-cleft-lip-repair",
    ],
  },
  {
    id: "setup-pediatric-kidney-transplant",
    title:
      "Pediatric kidney transplantation (adult-sized kidney in a small child): case setup",
    aliases: [
      "pediatric renal transplant",
      "kidney transplant child",
      "adult-sized kidney",
      "ASK reperfusion",
      "living related kidney transplant child",
    ],
    summary:
      "An adult-sized kidney fills a small child's abdomen and steals a large share of the blood volume at reperfusion: load to a CVP of about 10–15 (8–10 over 20 kg) before unclamping; keep SBP over 120 mm Hg with dopamine (± epinephrine or vasopressin); K⁺-free fluids; full relaxation; plan to keep children under 20 kg intubated.",
    jaffeSection: "12.9",
    sources: ["jaffe6-12.9"],
    related: [
      "setup-kidney-transplant",
      "setup-pediatric-renal-surgery",
      "setup-pediatric-liver-transplant",
    ],
  },
  {
    id: "setup-pediatric-liver-transplant",
    title:
      "Pediatric liver transplantation (whole, reduced, split or living donor left lateral segment): case setup",
    aliases: [
      "pediatric liver transplant",
      "split liver transplant",
      "living donor liver transplant child",
      "left lateral segment graft",
      "biliary atresia transplant",
      "PELD",
    ],
    summary:
      "Massive transfusion in a small child through SVC-territory access only (the IVC is clamped), two arterial lines, freshest blood under 10 kg, a calcium infusion, and preparation for hyperkalemic arrest, air embolism and RV failure at reperfusion. Keep Hct 25–30% afterward (polycythemia promotes hepatic artery thrombosis).",
    jaffeSection: "12.9",
    sources: ["jaffe6-12.9"],
    related: [
      "setup-liver-transplant",
      "setup-kasai",
      "setup-pediatric-kidney-transplant",
    ],
  },
  {
    id: "setup-ect",
    title: "Electroconvulsive therapy (ECT): case setup",
    aliases: [
      "ECT",
      "electroconvulsive therapy",
      "shock therapy",
      "ECT anesthesia",
      "methohexital ECT",
    ],
    summary:
      "A 15-minute anesthetic with large physiologic swings: brief IV induction (methohexital, propofol or etomidate), a cuffed limb to watch the seizure, small-dose succinylcholine, bite block, hyperventilation; vagal bradycardia or asystole, then a sympathetic surge (HR and BP up 20–30% or more) that can cause ischemia.",
    jaffeSection: "13.1",
    sources: ["jaffe6-13.1"],
    related: [
      "setup-cardioversion",
      "setup-pacemaker-insertion",
      "failed-airway",
    ],
  },
  {
    id: "setup-neurointerventional",
    title:
      "Interventional neuroradiology: aneurysm coiling, flow diversion, AVM, fistula and tumor embolization: case setup",
    aliases: [
      "aneurysm coiling",
      "endovascular coiling",
      "flow diverter",
      "pipeline stent",
      "AVM embolization",
      "dural AV fistula embolization",
      "tumor embolization",
      "Wada test",
      "balloon test occlusion",
      "vasospasm angioplasty",
    ],
    summary:
      "Long, immobile procedures in the angiography suite: GA or sedation chosen with the team (awake testing needs a cooperative patient); tight BP control; heparin with protamine ready; readiness for rupture, vasospasm, occlusion and contrast reactions with an airway you cannot easily reach.",
    jaffeSection: "13.1",
    sources: ["jaffe6-13.1"],
    related: [
      "setup-aneurysm-clipping",
      "setup-avm-resection",
      "setup-stroke-thrombectomy",
    ],
  },
  {
    id: "setup-stroke-thrombectomy",
    title:
      "Acute stroke mechanical thrombectomy (large vessel occlusion): case setup",
    aliases: [
      "stroke thrombectomy",
      "mechanical thrombectomy",
      "large vessel occlusion",
      "LVO",
      "stent retriever",
      "aspiration thrombectomy",
      "intracranial angioplasty",
    ],
    summary:
      "Time is brain: go with sedation when the patient can lie still and protect the airway (retrospective data favor awake patients, but with selection bias), GA otherwise; keep SBP 140–180 mm Hg before recanalization, avoid glucose, and be ready to convert to GA.",
    jaffeSection: "13.1",
    sources: ["jaffe6-13.1"],
    related: [
      "setup-neurointerventional",
      "setup-cerebral-embolectomy",
      "setup-tcar",
    ],
  },
  {
    id: "setup-tcar",
    title:
      "Transcarotid artery revascularization (TCAR) and carotid artery stenting: case setup",
    aliases: [
      "TCAR",
      "transcarotid artery revascularization",
      "carotid artery stenting",
      "carotid stent",
      "flow reversal carotid",
    ],
    summary:
      "Carotid stenting through a small neck incision with flow reversal to the femoral vein: GA or surgeon's field block with MAC; arterial line; ACT 250–300 s; a plan to convert quickly to GA if the patient does not tolerate loss of antegrade flow.",
    jaffeSection: "13.1",
    sources: ["jaffe6-13.1"],
    related: [
      "setup-carotid-endarterectomy",
      "setup-neurointerventional",
      "setup-stroke-thrombectomy",
    ],
  },
  {
    id: "setup-cardioversion",
    title: "Elective or urgent DC cardioversion: case setup",
    aliases: [
      "cardioversion",
      "DC cardioversion",
      "electrical cardioversion",
      "synchronized cardioversion",
      "AF cardioversion",
      "TEE cardioversion",
    ],
    summary:
      "A few minutes of deep sedation or brief GA, often in patients with poor ventricles: etomidate (or slow propofol), mask ventilation, synchronized shock with pads away from any device; check anticoagulation or TEE for left atrial thrombus, and be ready for VF, bradycardia, hypotension and loss of airway.",
    jaffeSection: "13.1",
    sources: ["jaffe6-13.1"],
    related: ["setup-pacemaker-insertion", "setup-tavr", "arrest"],
  },
  {
    id: "setup-icd-crt",
    title: "ICD, subcutaneous ICD and CRT-D implantation: case setup",
    aliases: [
      "ICD implantation",
      "CRT-D",
      "biventricular pacemaker",
      "cardiac resynchronization therapy",
      "subcutaneous ICD",
      "S-ICD",
      "defibrillation threshold testing",
      "DFT testing",
    ],
    summary:
      "Mostly sedation with local in patients with EF 10–35%: deep sedation or brief GA for defibrillation testing (now often skipped), GA for the subcutaneous ICD (more testing) and long CRT-D cases; external pads on, inotropes ready, and minimal fluid.",
    jaffeSection: "13.1",
    sources: ["jaffe6-13.1"],
    related: [
      "setup-pacemaker-insertion",
      "setup-lead-extraction",
      "setup-cardioversion",
    ],
  },
  {
    id: "setup-lead-extraction",
    title:
      "Transvenous pacemaker or ICD lead extraction (laser or mechanical sheaths): case setup",
    aliases: [
      "lead extraction",
      "laser lead extraction",
      "pacemaker lead removal",
      "ICD lead extraction",
      "infected device extraction",
    ],
    summary:
      "Sheaths cutting through fibrosis along the subclavian, innominate-SVC junction, SVC and tricuspid valve can tear a great vein with rapid exsanguination: GETA; prepped and draped for sternotomy with a surgeon, perfusionist and CPB in the room; large-bore and central access, arterial line, TEE, blood available; temporary pacing for dependent patients.",
    jaffeSection: "13.1",
    sources: ["jaffe6-13.1"],
    related: ["setup-icd-crt", "setup-pacemaker-insertion", "hemorrhage"],
  },
  {
    id: "setup-af-ablation",
    title:
      "Catheter ablation of atrial fibrillation (pulmonary vein isolation, cryoballoon): case setup",
    aliases: [
      "AF ablation",
      "pulmonary vein isolation",
      "PVI",
      "cryoballoon ablation",
      "atrial fibrillation ablation",
      "left atrial ablation",
    ],
    summary:
      "Usually GETA for 2–4 h of transseptal left atrial ablation: a still patient keeps the 3D map accurate, esophageal temperature probing needs anesthesia, and perforation (left atrium, aorta) may need emergency thoracotomy; heparinized throughout, with cardioversions and isoproterenol or adenosine testing.",
    jaffeSection: "13.1",
    sources: ["jaffe6-13.1"],
    related: ["setup-vt-ablation", "setup-cardioversion", "setup-icd-crt"],
  },
  {
    id: "setup-vt-ablation",
    title:
      "Catheter ablation of ventricular tachycardia (focal or scar-related, endocardial or epicardial): case setup",
    aliases: [
      "VT ablation",
      "ventricular tachycardia ablation",
      "scar VT ablation",
      "epicardial ablation",
      "RVOT VT ablation",
      "substrate homogenization",
    ],
    summary:
      "Focal outflow-tract VT in a normal heart is done under light MAC (lightening sedation helps induction); scar-related VT in a failing heart needs GETA, repeated VT inductions and external cardioversions, phenylephrine or a percutaneous LV assist device, and often delayed extubation.",
    jaffeSection: "13.1",
    sources: ["jaffe6-13.1"],
    related: ["setup-af-ablation", "setup-icd-crt", "arrest"],
  },
  {
    id: "setup-tips",
    title:
      "Transjugular intrahepatic portosystemic shunt (TIPS) and DIPS: case setup",
    aliases: [
      "TIPS",
      "transjugular intrahepatic portosystemic shunt",
      "DIPS",
      "variceal bleeding procedure",
      "refractory ascites procedure",
      "Budd-Chiari shunt",
    ],
    summary:
      "End-stage liver disease with ascites, varices and coagulopathy: rapid sequence (ascites, encephalopathy, blood in the stomach); GETA usually needed because balloon dilation of the tract is very painful; large-bore access and blood; watch for capsular or portal vein rupture, arrhythmias and heart failure as the shunt opens.",
    jaffeSection: "13.1",
    sources: ["jaffe6-13.1"],
    related: ["setup-ercp", "setup-liver-transplant", "hemorrhage"],
  },
  {
    id: "setup-gi-endoscopy",
    title: "Adult upper endoscopy (EGD) and colonoscopy: case setup",
    aliases: [
      "EGD",
      "esophagogastroduodenoscopy",
      "upper endoscopy",
      "upper GI endoscopy",
      "colonoscopy",
      "GI endoscopy",
      "EGD and colonoscopy",
      "endoscopy suite",
    ],
    summary:
      "Mostly sedation or MAC in the endoscopy suite, held to operating-room standards. Capnography from moderate sedation on. Respiratory depression from oversedation is the most common adverse event in closed claims. GA with a tube (or LMA) when the airway or the procedure needs it.",
    jaffeSection: "",
    sources: ["mm7-ch44", "barash9-ch32", "barash9-ch33"],
    related: [
      "setup-ercp",
      "setup-pediatric-gi-endoscopy",
      "setup-panendoscopy",
      "failed-airway",
    ],
  },
  {
    id: "setup-ercp",
    title: "Endoscopic retrograde cholangiopancreatography (ERCP): case setup",
    aliases: [
      "ERCP",
      "endoscopic sphincterotomy",
      "biliary stent",
      "pancreatic stent",
      "common bile duct stone extraction",
      "cholangioscopy",
    ],
    summary:
      "Frail (ASA 3–4) jaundiced or pancreatitic patients, left lateral then prone, with an airway shared with the duodenoscope: propofol deep sedation with topical oropharyngeal anesthesia for many; GETA (higher success) for complex cases, aspiration risk or poor cooperation.",
    jaffeSection: "13.1",
    sources: ["jaffe6-13.1"],
    related: [
      "setup-tips",
      "setup-esophagoscopy",
      "setup-open-cholecystectomy",
    ],
  },
  {
    id: "setup-imaging-anesthesia",
    title:
      "Anesthesia for CT, MRI and image-guided procedures in adults (including interventional MRI): case setup",
    aliases: [
      "MRI anesthesia",
      "MRI sedation",
      "CT-guided biopsy",
      "interventional radiology sedation",
      "IR drainage",
      "iMRI",
      "claustrophobia MRI",
    ],
    summary:
      "Patients must lie still, the airway is far away and often shared with a scanner, and in MRI every ferromagnetic object is a missile: MRI-compatible machine, monitors and pumps (or microdrip); induction in the anteroom; hearing protection; looped-lead burn prevention; a plan to pull the patient out of the bore for any airway emergency.",
    jaffeSection: "13.1",
    sources: ["jaffe6-13.1"],
    related: [
      "setup-neurointerventional",
      "setup-thermal-ablation",
      "setup-ire",
    ],
  },
  {
    id: "setup-airway-stent",
    title:
      "Tracheobronchial stenting (silicone by rigid bronchoscopy, metallic by flexible bronchoscopy): case setup",
    aliases: [
      "tracheal stent",
      "bronchial stent",
      "airway stent",
      "Y stent",
      "silicone airway stent",
      "metallic airway stent",
      "Dumon stent",
    ],
    summary:
      "Patients with critical central airway obstruction: keep spontaneous ventilation until the lesion is defined and the airway is assured, have rigid bronchoscopy and surgical airway backup, small tubes (5–6 mm), heliox, and TIVA for the shared airway; emergence can be stormy.",
    jaffeSection: "13.1",
    sources: ["jaffe6-13.1"],
    related: [
      "setup-rigid-bronchoscopy",
      "setup-interventional-bronchoscopy",
      "failed-airway",
    ],
  },
  {
    id: "setup-thermal-ablation",
    title:
      "Percutaneous thermal tumor ablation (RFA, microwave, cryoablation, HIFU): case setup",
    aliases: [
      "radiofrequency ablation",
      "RFA tumor",
      "microwave ablation",
      "MWA",
      "cryoablation",
      "HIFU",
      "osteoid osteoma ablation",
      "liver tumor ablation",
      "renal tumor ablation",
    ],
    summary:
      "Image-guided liver, kidney, lung and bone ablations: most tolerate MAC (fentanyl, midazolam, propofol ± remifentanil for brief intense pain), but large lesions and microwave ablation often need GA; RFA needs enough grounding pads to avoid burns; watch for occult hemorrhage, pneumothorax and temperature swings.",
    jaffeSection: "13.1",
    sources: ["jaffe6-13.1"],
    related: [
      "setup-ire",
      "setup-imaging-anesthesia",
      "setup-hepatic-resection",
    ],
  },
  {
    id: "setup-ire",
    title:
      "Irreversible electroporation (IRE, NanoKnife) tumor ablation: case setup",
    aliases: [
      "irreversible electroporation",
      "IRE ablation",
      "NanoKnife",
      "pancreatic IRE",
      "prostate IRE",
    ],
    summary:
      "GA with complete neuromuscular blockade is mandatory (high-voltage pulses cause violent muscle and diaphragm contractions), with ECG-synchronized pulse delivery and defibrillator pads on; expect BP rises of 20–30 mm Hg (extreme near the adrenal), dysrhythmias, hyperkalemia with large tumors, and arms-up brachial plexus risk.",
    jaffeSection: "13.1",
    sources: ["jaffe6-13.1"],
    related: [
      "setup-thermal-ablation",
      "setup-imaging-anesthesia",
      "setup-pancreatectomy",
    ],
  },
  {
    id: "setup-pediatric-radiation-therapy",
    title:
      "Anesthesia for pediatric radiation therapy (simulation, daily XRT, TBI, radiosurgery): case setup",
    aliases: [
      "radiation therapy anesthesia",
      "XRT sedation child",
      "proton therapy anesthesia",
      "craniospinal irradiation",
      "total body irradiation child",
      "radiosurgery child",
      "retinoblastoma radiation",
    ],
    summary:
      "Daily brief anesthetics for weeks in children under about 4: propofol through the central line with spontaneous ventilation; the same head and neck position every day under a molded mask; monitoring by camera from outside the vault; strict central line asepsis; no dexamethasone.",
    jaffeSection: "13.2",
    sources: ["jaffe6-13.2"],
    related: [
      "setup-pediatric-oncology-procedures",
      "setup-pediatric-imaging",
      "setup-mediastinal-mass",
    ],
  },
  {
    id: "setup-pediatric-cardiac-cath",
    title:
      "Pediatric cardiac catheterization, interventions and electrophysiology: case setup",
    aliases: [
      "pediatric cardiac cath",
      "congenital heart catheterization",
      "balloon valvuloplasty child",
      "device closure ASD",
      "pulmonary valve transcatheter",
      "pediatric EP study",
      "pediatric SVT ablation",
      "endomyocardial biopsy child",
    ],
    summary:
      "Sick and small children with abnormal circulations: room air and spontaneous breathing when possible for honest hemodynamic data (tell the cardiologist about any FiO₂ or drug change); keep Fontan and shunt patients hydrated; blood and resuscitation ready for vessel or valve rupture; choose EP anesthetics (propofol; avoid dexmedetomidine and remifentanil for SVT) that do not suppress the arrhythmia.",
    jaffeSection: "13.2",
    sources: ["jaffe6-13.2"],
    related: ["setup-asd-repair", "setup-fontan", "setup-pediatric-imaging"],
  },
  {
    id: "setup-pediatric-oncology-procedures",
    title:
      "Pediatric oncology procedures: lumbar puncture with intrathecal chemotherapy, bone marrow aspiration, central line removal: case setup",
    aliases: [
      "intrathecal chemotherapy anesthesia",
      "lumbar puncture child sedation",
      "bone marrow aspiration child",
      "BMA sedation",
      "Broviac removal",
      "port removal child",
      "leukemia procedures",
    ],
    summary:
      "Short, frequent procedures over years of therapy: brief propofol GA through the central line (aspirate and check flow before and after turning lateral); check counts with the oncology team; screen new lymphoma or leukemia patients for a mediastinal mass; no dexamethasone; no rectal drugs; acetaminophen only with the oncologist's agreement.",
    jaffeSection: "13.2",
    sources: ["jaffe6-13.2"],
    related: [
      "setup-pediatric-radiation-therapy",
      "setup-mediastinal-mass",
      "setup-pediatric-imaging",
    ],
  },
  {
    id: "setup-pediatric-gi-endoscopy",
    title: "Pediatric upper and lower GI endoscopy: case setup",
    aliases: [
      "pediatric EGD",
      "pediatric colonoscopy",
      // M-16: the plain terms too, so a child's "EGD" keeps this page (byAge) and an adult's finds the adult page.
      "EGD",
      "colonoscopy",
      "upper endoscopy",
      "endoscopy sedation child",
      "PEG placement child",
      "variceal banding child",
      "pediatric esophageal dilation endoscopy",
    ],
    summary:
      "Propofol with spontaneous breathing for most children 2 and older; GETA for children under 2 (large scope, more obstruction and laryngospasm), dilations, foreign bodies, severe GERD, bleeding and varices. The scope in the mouth rules out mask or LMA, and it can pull the tube out.",
    jaffeSection: "13.2",
    sources: ["jaffe6-13.2"],
    related: [
      "setup-esophageal-foreign-body",
      "setup-epidermolysis-bullosa",
      "setup-pediatric-imaging",
    ],
  },
  {
    id: "setup-pediatric-imaging",
    title: "Pediatric CT and MRI anesthesia: case setup",
    aliases: [
      "pediatric MRI anesthesia",
      "pediatric MRI sedation",
      "CT sedation child",
      "propofol MRI child",
      "CT-guided biopsy child",
    ],
    summary:
      "Noninvasive CT often needs little or nothing; MRI needs 1–2 h of stillness, usually propofol with spontaneous breathing (or volatile through an MRI-compatible machine), a second metal check after induction, ear protection, warming for small children, and emergence back in the induction area.",
    jaffeSection: "13.2",
    sources: ["jaffe6-13.2"],
    related: [
      "setup-imaging-anesthesia",
      "setup-pediatric-oncology-procedures",
      "setup-pediatric-cardiac-cath",
    ],
  },
  {
    id: "setup-ecmo-pediatric",
    title:
      "Neonatal and pediatric ECMO cannulation and surgery on ECMO: case setup",
    aliases: [
      "ECMO cannulation neonate",
      "VA ECMO child",
      "VV ECMO neonate",
      "ECPR child",
      "surgery on ECMO",
      "CDH on ECMO",
    ],
    summary:
      "Bedside or OR cannulation of the neck vessels in an anticoagulated, critically ill infant, and anesthesia for procedures (often CDH repair) on ECMO: tell the perfusionist before changing table height; expect the oxygenator to soak up fentanyl; keep volume and pressors ready; protect the cannulae during transport.",
    jaffeSection: "13.2",
    sources: ["jaffe6-13.2"],
    related: ["setup-cdh-repair", "setup-cpb", "setup-pediatric-cardiac-cath"],
  },
  {
    id: "setup-office-based-anesthesia",
    title:
      "Office-based anesthesia: setup, patient selection and discharge: case setup",
    aliases: [
      "office-based anesthesia",
      "OBA",
      "office sedation",
      "dental office anesthesia",
      "office surgery anesthesia",
      "AAAHC accreditation",
    ],
    summary:
      "Same risks and standards as a surgery center, but you may be bringing the machine, O₂, suction, monitors and rescue equipment yourself, with staff unfamiliar with anesthesia: choose ASA 1–2 (stable ASA 3) patients; be ready to rescue from any depth of sedation; recover and discharge in the room.",
    jaffeSection: "14.0",
    sources: ["jaffe6-14.0"],
    related: [
      "setup-office-dental-rehabilitation",
      "setup-office-dental-implants",
      "setup-facial-laser-resurfacing",
    ],
  },
  {
    id: "setup-office-dental-rehabilitation",
    title:
      "Office dental rehabilitation under GA or deep sedation (children and special-needs patients): case setup",
    aliases: [
      "office dental rehabilitation",
      "pediatric dental GA office",
      "dental anesthesia special needs",
      "full mouth dental rehabilitation office",
      "IM ketamine premedication dental",
    ],
    summary:
      "Children too young, anxious or disabled for chairside care, treated quadrant by quadrant for 1.5–3 h: intubation (preferably nasal) with throat packs tied to floss outside the mouth is recommended; airway protection is paramount and Down syndrome, obesity, snoring or OSA, and recent URIs make the office a poor choice.",
    jaffeSection: "14.0",
    sources: ["jaffe6-14.0"],
    related: [
      "setup-dental-restoration",
      "setup-office-based-anesthesia",
      "setup-office-dental-implants",
    ],
  },
  {
    id: "setup-office-dental-implants",
    title:
      "Office dental implants and bone grafting under sedation: case setup",
    aliases: [
      "dental implant sedation",
      "dental implants",
      "alveolar bone graft adult",
      "office oral surgery sedation",
      "IV sedation oral surgery",
    ],
    summary:
      "Older adults with comorbidities, lightly sedated (midazolam, fentanyl or meperidine, ± low-dose ketamine) so they can cooperate when asked; not intubated electively; glycopyrrolate for secretions, throat packs against aspirated debris, and antiemetics.",
    jaffeSection: "14.0",
    sources: ["jaffe6-14.0"],
    related: [
      "setup-oral-surgery",
      "setup-office-based-anesthesia",
      "setup-office-dental-rehabilitation",
    ],
  },
  {
    id: "setup-emergency-cricothyrotomy",
    title:
      "Emergency cricothyrotomy (stab, four-step, bougie-guided): procedure card",
    aliases: [
      "cricothyrotomy",
      "emergency surgical airway",
      "CICO",
      "cannot intubate cannot oxygenate",
      "scalpel bougie tube",
      "front of neck access",
    ],
    summary:
      "For the hypoxic patient who cannot be ventilated by mask or LMA and cannot be intubated: identify the cricothyroid membrane, cut, keep the path open, pass a 6.0 tube, inflate, confirm with capnography, secure.",
    jaffeSection: "15.0",
    sources: ["jaffe6-15.0"],
    related: [
      "failed-airway",
      "setup-tracheostomy",
      "setup-emergency-thoracostomy",
    ],
  },
  {
    id: "setup-emergency-pericardiocentesis",
    title:
      "Emergency pericardiocentesis (landmark and ultrasound-guided): procedure card",
    aliases: [
      "pericardiocentesis",
      "cardiac tamponade needle",
      "subxiphoid pericardiocentesis",
      "parasternal pericardiocentesis",
      "tamponade PEA",
    ],
    summary:
      "For severe hypotension with tamponade physiology (distant heart sounds, pulsus paradoxus, raised CVP, low-voltage ECG or electrical alternans, PEA): an 18-gauge spinal needle 2.5 cm below and left of the xiphoid, under 45° toward the left shoulder, aspirating; BP should rise as soon as fluid comes out.",
    jaffeSection: "15.0",
    sources: ["jaffe6-15.0"],
    related: [
      "setup-pericardiectomy",
      "arrest",
      "setup-emergency-thoracostomy",
    ],
  },
  {
    id: "setup-emergency-thoracostomy",
    title:
      "Emergency needle or catheter thoracostomy for tension pneumothorax (landmark and ultrasound): procedure card",
    aliases: [
      "needle decompression",
      "needle thoracostomy",
      "tension pneumothorax",
      "catheter thoracostomy",
      "lung ultrasound pneumothorax",
    ],
    summary:
      "Severe hypotension and hypoxemia with high airway pressure and an absent, hyperresonant hemithorax: first disconnect the circuit to rule out auto-PEEP; then a 16-gauge 5 cm catheter over the upper border of the rib in the 2nd interspace midclavicular (or 4th–5th interspace anterior or midaxillary); a chest tube follows later.",
    jaffeSection: "15.0",
    sources: ["jaffe6-15.0"],
    related: [
      "setup-emergency-pericardiocentesis",
      "setup-emergency-cricothyrotomy",
      "hypoxia",
    ],
  },
  {
    id: "setup-emergency-intraosseous",
    title: "Emergency intraosseous access (EZ-IO): procedure card",
    aliases: [
      "intraosseous access",
      "IO access",
      "EZ-IO",
      "tibial IO",
      "humeral IO",
    ],
    summary:
      "When immediate vascular access is needed and peripheral or central access fails: choose the needle by size (red 15 mm under 40 kg, blue 25 mm over 40 kg, yellow 45 mm for large patients or humerus); drill until the pop; confirm with three of four signs; secure; flush 10 mL saline (lidocaine first if the patient feels pain).",
    jaffeSection: "15.0",
    sources: ["jaffe6-15.0"],
    related: ["arrest", "hemorrhage", "setup-emergency-thoracostomy"],
  },
];
