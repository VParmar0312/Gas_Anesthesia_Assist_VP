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
    procedure:
      "For suspected appendicitis. Supine with the left arm tucked; orogastric or nasogastric tube to decompress the stomach; umbilical access (Veress or Hasson) plus suprapubic and left lower quadrant ports, sometimes a fourth in the right upper quadrant. The table is rotated left, head-down or head-up depending on where the cecum lies; the appendix base and mesoappendix are stapled. 30–90 min; blood loss under 75 mL. Pain score 4 of 5.",
    preop:
      "Usually young and otherwise healthy (commonly 19–25 years), but treat as a full stomach. Splinting can impair breathing. Fever, vomiting and poor intake cause dehydration: assess volume and hydrate before induction. Moderate leukocytosis (10,000–18,000) and hemoconcentration are common. Tests: CBC, renal panel, and a pregnancy test in women of childbearing age (consider other pelvic pathology). Ask whether opioids were given in the emergency department; consider midazolam 1–2 mg IV. ERAS: consider acetaminophen 1000 mg PO and aprepitant 40 mg PO with a history of severe PONV.",
    room: "Standard monitors and a urinary catheter; one 16–18 G IV; balanced salt solution 3–5 mL/kg/h; active warming. Broad-spectrum antibiotic before incision, for example cefotaxime 1–2 g IV or piperacillin–tazobactam. Orogastric or nasogastric tube before incision. Consider nerve blocks before incision as part of ERAS.",
    airway:
      "General endotracheal anesthesia with rapid-sequence IV induction: preoxygenate; an assistant applies cricoid pressure; etomidate 0.1–0.4 mg/kg or propofol 1.5–3 mg/kg with succinylcholine 1.5 mg/kg for intubation.",
    maintenance:
      "Standard maintenance without nitrous oxide; muscle relaxation helps umbilical closure. The pneumoperitoneum lowers venous return and cardiac output, raises SVR, and can reduce splanchnic and renal blood flow (lower urine output). Extubate awake with active laryngeal reflexes. Discuss local wound infiltration with the surgeon; PONV prophylaxis may include dexamethasone and ondansetron.",
    positioning:
      "Supine with arms secured or tucked; pad pressure points and check the eyes. Head-down with the right side of the abdomen raised (table rolled left) improves exposure.",
    concerns:
      "Aspiration at induction. The general complications of laparoscopy apply (see the laparoscopic cholecystectomy setup): hypercarbia and hypoxemia, pneumothorax, pneumomediastinum, endobronchial intubation after position change, hypotension, dysrhythmias, visceral injury, hypothermia and subcutaneous emphysema. Unexpected pathology may need laparotomy.",
    postop:
      "Many patients with simple appendicitis go home from PACU or within 24 h; stay depends on the antibiotic course. PONV and urinary retention (straight catheterization) are the main early problems. Multimodal analgesia emphasizing acetaminophen and NSAIDs (for example ketorolac 30 mg IV), opioids as needed; early feeding and walking; consider DVT prophylaxis. Morbidity about 3% without perforation and 20–50% with it (abscess, hematoma, ileus); mortality under 0.1% without perforation, 2–5% with it, higher in the elderly and infants.",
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
    procedure:
      "For complications of reflux (stricture, respiratory problems, ulceration, Barrett esophagus) or failed or unwanted lifelong medical treatment. Nissen 360° wrap; variants Toupet (270° posterior) and Dor (anterior). Supine low lithotomy with the surgeon between the legs; five upper abdominal ports; liver retractor; hiatus closed; short gastrics divided. A 56–60 Fr esophageal dilator, often passed by the anesthesiologist, calibrates the wrap. 1.5–3 h; blood loss under 75 mL; cefazolin 2 g IV. Pain score 4 of 5.",
    preop:
      "Reflux or achalasia brings aspiration risk, recurrent aspiration with bronchospasm, pneumonia or chronic pneumonitis, and restrictive and obstructive lung changes (wheeze, rhonchi); consider a chest radiograph, and blood gases and lung function tests if lung function is clearly reduced. Chest pain from reflux or achalasia can mimic cardiac pain: sort out the cause before surgery (ECG, stress testing if unclear). Erosive disease can cause iron-deficiency anemia (CBC). Treat as a full stomach. ERAS: consider acetaminophen 1000 mg PO, and aprepitant 40 mg PO with a history of severe PONV.",
    room: "Standard monitors; one 16–18 G IV (more if arms are tucked) with a fluid warmer; active warming; urinary catheter and orogastric or nasogastric tube. Esophageal dilators (56–60 Fr) ready, and an endoscope; harmonic scalpel and bipolar cautery for the surgeon. Cefazolin 2 g IV before incision (weight-based).",
    airway:
      "General endotracheal anesthesia with full-stomach precautions and rapid-sequence induction. Add IV access before draping if the arms will be inaccessible. Orogastric tube or gastroscope to decompress the stomach.",
    maintenance:
      "Standard maintenance with continued muscle relaxation; control ventilation and raise minute ventilation for absorbed CO₂. Insufflation pressure above 15 mm Hg lowers venous return and cardiac output. Keep normovolemia (balanced salt solution 8–12 mL/kg/h) and normothermia. PONV is common: give prophylaxis (for example ondansetron 4 mg IV 30–60 min before the end, with dexamethasone). After the dilator is withdrawn, an NG tube may be placed.",
    positioning:
      "Supine low lithotomy, then reverse Trendelenburg; pad pressure points, check the eyes and the legs in the stirrups; recheck the tube after position changes.",
    concerns:
      "Dilator passage is perhaps the most hazardous moment: it can perforate the esophagus at the gastroesophageal junction. Watch the junction on the video monitor as the dilator approaches the stomach so it is not held at an angle, and stop at once if there is any resistance; keep talking with the surgeon throughout. Other risks: bleeding from the short gastrics or a splenic tear, and pneumothorax (usually needs no treatment). The general complications of laparoscopy apply (see the laparoscopic cholecystectomy setup): hypercarbia, hypoxemia, pneumothorax and pneumomediastinum, endobronchial intubation after position change, hypotension, CO₂ embolism and subcutaneous emphysema.",
    postop:
      "1–2 day stay; liquids on day 1; a postoperative upper GI study may be done. Atelectasis is common; postoperative dysphagia can occur; overall morbidity about 8%, mortality under 0.1%. Multimodal analgesia emphasizing non-opioids; PONV prevention; early walking; consider DVT prophylaxis.",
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
    procedure:
      "For achalasia (the lower esophageal sphincter fails to relax and the esophagus dilates). Supine lithotomy with reverse Trendelenburg; five upper abdominal ports; myotomy of 5–8 cm from the gastroesophageal junction upward, sometimes checked by intraoperative esophagoscopy for a mucosal tear; often a loose partial wrap (Dor anterior or Toupet posterior). 1.5–2 h; minimal blood loss; cefazolin 2 g IV. A thoracoscopic or open chest approach needs a double-lumen tube to collapse the left lung. Pain score 4 of 5.",
    preop:
      "Usually 20–40 years old. Achalasia can cause severe regurgitation and aspiration; chest pain may radiate to the neck, back and arms and be hard to tell from cardiac pain. Reflux or achalasia brings aspiration risk, recurrent aspiration with bronchospasm, pneumonia or chronic pneumonitis, and restrictive and obstructive lung changes (wheeze, rhonchi); consider a chest radiograph, and blood gases and lung function tests if lung function is clearly reduced. Chest pain from reflux or achalasia can mimic cardiac pain: sort out the cause before surgery (ECG, stress testing if unclear). Erosive disease can cause iron-deficiency anemia (CBC). Treat as a full stomach. ERAS: consider acetaminophen 1000 mg PO, and aprepitant 40 mg PO with a history of severe PONV.",
    room: "Standard monitors; one 16–18 G IV (more if arms are tucked) with a fluid warmer; active warming; urinary catheter. Gastroscope available for intraoperative esophagoscopy. Cefazolin 2 g IV before incision (weight-based).",
    airway:
      "General endotracheal anesthesia with full-stomach precautions and rapid-sequence induction. Add IV access before draping if the arms will be inaccessible. Orogastric tube or gastroscope to decompress the stomach.",
    maintenance:
      "Standard maintenance with continued muscle relaxation; control ventilation and raise minute ventilation for absorbed CO₂. Insufflation pressure above 15 mm Hg lowers venous return and cardiac output. Keep normovolemia (balanced salt solution 8–12 mL/kg/h) and normothermia. PONV is common: give prophylaxis (for example ondansetron 4 mg IV 30–60 min before the end, with dexamethasone).",
    positioning:
      "Supine lithotomy, reverse Trendelenburg; pad pressure points, check the eyes and the legs; recheck the tube after position changes.",
    concerns:
      "Aspiration of retained esophageal contents at induction. Esophageal or gastric perforation is rare; the surgeon may check the mucosa endoscopically. Pneumothorax usually needs no treatment. The general complications of laparoscopy apply (see the laparoscopic cholecystectomy setup): hypercarbia, hypoxemia, pneumothorax and pneumomediastinum, endobronchial intubation after position change, hypotension, CO₂ embolism and subcutaneous emphysema.",
    postop:
      "About 2 day stay; liquids on day 1. Atelectasis is common; reflux afterward in more than 15%. Mortality rare. Multimodal analgesia emphasizing non-opioids; PONV prevention; early walking; consider DVT prophylaxis.",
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
    procedure:
      "Preferred for recurrent or bilateral hernias; for a first unilateral hernia no clear advantage over open tension-free repair. Totally extraperitoneal (TEP: balloon dissection of the preperitoneal space, midline ports) or transabdominal preperitoneal (TAPP: through the peritoneum, ports at the iliac crests; increasingly robotic). Mesh covers the defects. Supine with both arms tucked; three ports. 1–2 h; blood loss under 50 mL; cefazolin 2 g IV. Strangulated or incarcerated hernias usually need an emergency open repair. Pain score 3–4 of 5.",
    preop:
      "Usually healthy adults, more often men; hernias are mostly congenital or follow chronically raised abdominal pressure (chronic cough, obesity). Hemoglobin or hematocrit; other tests as the history indicates; standard premedication. Less pain and faster recovery than open repair. ERAS: consider acetaminophen 1000 mg PO, and aprepitant 40 mg PO with a history of severe PONV.",
    room: "Standard monitors and a urinary catheter as indicated; one 18 G IV; balanced salt solution 3–5 mL/kg/h; active warming (forced air, heated humidified gases). Balloon dissector for TEP. Cefazolin 2 g IV before incision (weight-based).",
    airway:
      "General endotracheal anesthesia with standard induction; orogastric or nasogastric tube before incision to decompress the stomach.",
    maintenance:
      "Standard maintenance; muscle relaxation may help closure. Pneumoperitoneum lowers venous return and cardiac output and raises SVR, and high pressure can reduce splanchnic and renal flow. Minimize coughing at emergence (consider lidocaine 1 mg/kg IV). Discuss local wound infiltration with the surgeon; PONV prophylaxis may include dexamethasone and ondansetron.",
    positioning:
      "Supine with both arms tucked, so the arms are out of reach during the case: secure IV access and monitoring lines before tucking (Jaffe 7.7 advises extra access when the arms are inaccessible). Careful positioning and padding of pressure points; check the eyes.",
    concerns:
      "Bleeding from trocar insertion; subcutaneous emphysema with the preperitoneal approach. The general complications of laparoscopy apply (see the laparoscopic cholecystectomy setup): hypercarbia, hypoxemia, pneumothorax, endobronchial intubation, hypotension, CO₂ embolism. Bladder injury is rarely reported.",
    postop:
      "1–2 h in PACU, then home. PONV and urinary retention (straight catheterization) are the main early problems. Multimodal analgesia emphasizing acetaminophen and NSAIDs, with gabapentin, IV ketamine or IV lidocaine to consider and opioids as needed; early walking; consider DVT prophylaxis. Morbidity about 2% (groin or testicular pain, recurrence, bowel obstruction); mortality under 0.1%.",
    sources: ["jaffe6-7.7"],
    related: ["setup-lap-chole", "block-tap", "block-by-surgery"],
  },
  {
    id: "setup-lap-splenectomy",
    title: "Laparoscopic splenectomy: case setup",
    aliases: ["splenectomy", "laparoscopic splenectomy", "ITP splenectomy"],
    summary:
      "Cytopenias, vaccines and stress steroids; platelets only after the splenic vessels are tied.",
    jaffeSection: "7.7",
    procedure:
      "Best for normal or slightly enlarged spleens (ITP is about 60% of cases). Large hilar nodes or portal hypertension usually rule it out; spleens over 30 cm are a relative contraindication (some surgeons embolize the splenic artery the day before), and 20–30 cm spleens convert to open more often (a hand-assisted approach may help). 45° or full lateral decubitus on a beanbag, kidney rest up and table flexed; 3–5 ports, one enlarged to extract the spleen; harmonic scalpel, LigaSure and vascular staplers. 1–3 h; blood loss under 100 mL (bleeding needing transfusion may mean laparotomy). Pain score 5–6.",
    preop:
      "Diseases include ITP, lymphoma, autoimmune hemolytic anemia, TTP, hereditary spherocytosis and hypersplenism; after chemotherapy, look for drug toxicity. Pneumococcal, meningococcal and H. influenzae vaccines 2 weeks before (or 2 weeks after if missed); consider stress steroids in steroid-dependent patients. Splenomegaly can cause left lower lobe atelectasis; consider a chest radiograph, and blood gases and lung function tests if indicated. Cytopenias are common: CBC with differential and platelets, type and screen (consider crossmatch; antibodies may delay it), hepatic panel and PT/PTT for liver disease. Platelets given before surgery are usually sequestered at once. ERAS: consider acetaminophen 1000 mg PO, and aprepitant 40 mg PO with a history of severe PONV.",
    room: "Standard monitors, urinary catheter and orogastric or nasogastric tube; one 16–18 G IV with a fluid warmer, and extra access if the arms will be inaccessible or bleeding is heavy; balanced salt solution 8–12 mL/kg/h; active warming (forced air, heated humidified gases). Cefazolin 2 g IV (weight-based). Platelets available when the count is low.",
    airway:
      "General endotracheal anesthesia with standard induction; adjust drugs and doses for coexisting liver disease. Orogastric or nasogastric tube before incision.",
    maintenance:
      "Standard maintenance. If platelets are needed, give them after the splenic vessels are ligated, when sequestration falls. A large spleen (over 20 cm) means more conversions and more intraoperative pain, so plan for higher analgesic needs. Closure is quick and needs no further relaxation once the surgeon has searched for an accessory spleen. Prophylactic antiemetics (for example dexamethasone and ondansetron); discuss local wound infiltration.",
    positioning:
      "45° right lateral decubitus (easy to roll supine for an urgent conversion) or full lateral on a beanbag, kidney rest raised and table flexed to open the space between costal margin and iliac crest. Pad every pressure point and secure the patient firmly; check the eyes.",
    concerns:
      "Hemorrhage, especially with conversion to open, may need platelet transfusion; injury to the pancreas, stomach or splenic flexure. The general complications of laparoscopy apply (see the laparoscopic cholecystectomy setup): hypotension, hypercarbia, visceral injury, hypothermia, subcutaneous emphysema.",
    postop:
      "PACU then ward; liquids on the day of surgery and discharge on day 1 or 2. Shoulder pain from the pneumoperitoneum usually settles (ketorolac 30 mg IV or other NSAIDs help); PONV; left lower lobe atelectasis. Multimodal analgesia emphasizing acetaminophen and NSAIDs, with gabapentin and opioids as needed; early walking; DVT prophylaxis. Morbidity about 5%; mortality 0.1%, mostly from the underlying disease.",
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
    procedure:
      "For obstruction, diverticulitis, bleeding, polyps, inflammatory bowel disease or cancer. Supine (low lithotomy for left-sided resections) with arms tucked; 4–5 ports, one in each quadrant, one enlarged for extraction in assisted cases; the table is tilted and rotated often. Right-sided anastomoses are usually done outside the body; left-sided ones inside after reinsufflation with a transanal stapler. Some surgeons check anastomotic perfusion with indocyanine green 3 mg IV. 1.5–2 h for small bowel, 3–4 h for colon, longer with inflammation; blood loss under 200 mL. Antibiotics: a second-generation cephalosporin (cefotetan or cefoxitin), or cephalexin with metronidazole. Pain score 6–7.",
    preop:
      "Inflammatory bowel disease patients may have had 5-aminosalicylates (interstitial nephritis, pancreatitis, pleuropericarditis) or steroids and methotrexate (immunosuppression, diabetes, hypertension, truncal obesity), prior surgery with adhesions, and arthritis, uveitis or biliary stasis. Tests: CBC, basic metabolic panel, type and screen. Premedication: midazolam 1–2 mg; consider acetaminophen 650–1000 mg PO, gabapentin 300–600 mg and celecoxib 200 mg. ERAS: limit fasting, and consider aprepitant 40 mg PO with a history of severe PONV.",
    room: "Standard monitors and urinary catheter; one 16–18 G IV with a fluid warmer; balanced salt solution 8–12 mL/kg/h; active warming. Antibiotic before incision. Consider nerve blocks before incision (ERAS programs use epidural analgesia, regional blocks and non-opioid IV analgesia to reduce opioid use).",
    airway:
      "General endotracheal anesthesia with standard induction, or rapid-sequence induction when aspiration risk is high (for example obstruction). Orogastric or nasogastric tube before incision.",
    maintenance:
      "Standard maintenance; muscle relaxation helps closure of several ports and the extraction site. Keep normovolemia and normothermia. If aspiration risk is high, extubate only when fully awake with protective reflexes. Discuss local wound infiltration with the surgeon; PONV prophylaxis may include dexamethasone and ondansetron.",
    positioning:
      "Supine or low lithotomy with both arms tucked so the surgeon can reach all four quadrants; the table will be moved repeatedly, so secure the patient and recheck pressure points, eyes and tube position after each change.",
    concerns:
      "Longer than the open operation. Hemorrhage, visceral injury and the general complications of laparoscopy (see the laparoscopic cholecystectomy setup): hypercarbia, hypoxemia, pneumothorax, endobronchial intubation, hypotension, dysrhythmias, hypothermia and subcutaneous emphysema.",
    postop:
      "Nasogastric tube seldom needed; most start a full liquid diet on the day of surgery and go home in 1–4 days. PONV and shoulder pain (ketorolac 30 mg IV or other NSAIDs). PCA with multimodal analgesia: acetaminophen, NSAIDs, gabapentin, and consider IV ketamine or lidocaine. Early feeding and walking; consider DVT prophylaxis. Morbidity under 5% (bleeding, infection, anastomotic leak, obstruction); mortality under 0.1%.",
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
    procedure:
      "Perforation occurs in 5–10% of peptic ulcer patients and causes over 70% of ulcer deaths. Open repair is chosen for a hostile abdomen, bleeding with perforation, hemodynamic instability, or cardiopulmonary disease that would not tolerate pneumoperitoneum. Modified lithotomy (arms can stay out) or supine, reverse Trendelenburg; 3–5 ports; suture closure with omentopexy, then a leak test and 20–30 min of irrigation with frequent table moves. The surgeon may ask you to insufflate air through the orogastric or nasogastric tube to find the perforation or test the repair. 1–1.5 h; blood loss under 75 mL; a drain is placed. Conversion 10–15%, most often when the perforation cannot be found. Pain score 3.",
    preop:
      "Usually 40–60 years; linked to H. pylori, NSAIDs, stress and steroids; associated gastrinoma, MEN 1, COPD and chronic renal failure. Up to 20% are in shock on admission and many are severely volume depleted: resuscitate before induction. Risk factors for failed laparoscopic repair: shock on admission, presentation after 24 h, comorbidities, age over 70 and ASA III–IV. Treat as a full stomach.",
    room: "Standard monitors and urinary catheter; one 16–18 G IV with a fluid warmer, more access and an arterial line (central access if unstable); balanced salt solution 8–12 mL/kg/h after resuscitation; active warming. Antibiotic before incision: an extended-spectrum penicillin (for example piperacillin) or a second-generation cephalosporin (cefotetan or cefoxitin). Gastroscope and orogastric or nasogastric tube.",
    airway:
      "General endotracheal anesthesia with full-stomach precautions and rapid-sequence induction. Acutely unwell patients may be more sensitive to anesthetic drugs and positive-pressure ventilation even after resuscitation; etomidate may be useful. Orogastric or nasogastric tube after intubation.",
    maintenance:
      "Standard maintenance with continued relaxation; control ventilation and raise minute ventilation for absorbed CO₂. Insufflation above 15 mm Hg lowers venous return and cardiac output, which matters more in a hypovolemic patient. Keep normovolemia and normothermia. Extubate awake with protective reflexes. PONV prophylaxis (for example dexamethasone and ondansetron).",
    positioning:
      "Modified lithotomy with the surgeon between the legs and both arms out, or supine with the surgeon on the left; reverse Trendelenburg; the table moves often during irrigation, so secure the patient and recheck pressure points, eyes and tube position.",
    concerns:
      "Hypotension from hypovolemia, sepsis and pneumoperitoneum; aspiration at induction. The general complications of laparoscopy apply (see the laparoscopic cholecystectomy setup): hypercarbia, hypoxemia, pneumothorax, endobronchial intubation, CO₂ embolism, hypothermia, subcutaneous emphysema. Be ready for conversion to open.",
    postop:
      "2–4 day stay; liquids on day 1; an upper GI study may be done. Morbidity 6–10% (abscess 2–8%, leak about 5%, ileus 3–6%, pneumonia); mortality usually under 0.1% but up to 3% in some series. Multimodal analgesia emphasizing non-opioids; early walking; consider DVT prophylaxis.",
    sources: ["jaffe6-7.7"],
    related: ["setup-lap-chole", "setup-lap-appendectomy", "block-tap"],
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
