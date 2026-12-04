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
  {
    id: "setup-lap-bariatric",
    title: "Laparoscopic bariatric surgery (Roux-en-Y): case setup",
    aliases: [
      "bariatric",
      "gastric bypass",
      "Roux-en-Y",
      "RYGB",
      "obesity surgery",
    ],
    summary:
      "Ramped preoxygenation, lean-weight dosing, gastric tube out before stapling, OSA monitoring after.",
    jaffeSection: "7.7",
    procedure:
      "For BMI over 40, or 35–40 with comorbidities. Reverse Trendelenburg with the head-elevated laryngoscopy position, sometimes a split-leg table; 5–6 ports. Jejunojejunostomy first, a 100 cm Roux limb (150 cm if BMI over 50), then the gastric pouch and gastrojejunostomy, tested by air through a gastric tube or gastroscope. 2–4 h; blood loss under 50 mL; cefoxitin 3 g IV (2 g under 120 kg). Open surgery is reserved for prior upper abdominal surgery, intolerance of pneumoperitoneum (heart failure, severe CAD or lung disease), revisions and some patients over BMI 60. Pain score 5–6.",
    preop:
      "Optimize comorbidities; after earlier bariatric surgery look for protein, vitamin, iron and calcium deficiency; review weight-loss drugs (sibutramine: dysrhythmias and hypertension; orlistat: low fat-soluble vitamins, so more warfarin effect). Respiratory: reduced FRC, shunt and hypoxemia that worsen supine and under anesthesia. Airway: neck circumference and Mallampati predict difficulty; read old anesthetic records. Cardiac: hypertension, LV hypertrophy and dysfunction, pulmonary hypertension (TEE if symptomatic), ECG. OSA is often undiagnosed: STOP-Bang 5–8 suggests moderate or severe OSA; patients bring their CPAP. Obesity hypoventilation patients may rely on hypoxic drive. Liver tests (fatty liver is common). Premedication: avoid sedatives where possible (midazolam 1–2 mg IV only if very anxious); stop ACE inhibitors and ARBs; hold diabetic drugs the morning of surgery and check glucose; consider an H₂ blocker the night before and morning of surgery; heparin and antibiotic as the surgeon asks.",
    room: "Standard monitors; a forearm or ankle cuff if the upper arm cuff does not fit; central line only when peripheral access fails (a standard catheter may not reach the chest in a large neck). One 16–18 G IV with a fluid warmer; balanced salt solution 8–12 mL/kg/h, usually 2–3 L in total, to protect the kidneys and avoid rhabdomyolysis. Ramp, several laryngoscope blades and a short handle, video laryngoscope, bougie, supraglottic airway, fiberoptic scope, and front-of-neck equipment; a second experienced airway operator present when difficulty is expected. Warming devices; compression stockings. Cefoxitin as above.",
    airway:
      "Preoxygenate head-up (ramped, ear level with the sternum, reverse Trendelenburg) until SpO₂ has been 100% for several minutes; expect rapid desaturation. Dose induction drugs and opioids by lean body weight. For most patients Jaffe gives rapid-sequence induction with propofol 2–2.5 mg/kg (lean weight) and succinylcholine 1 mg/kg (total weight) with cricoid pressure; awake fiberoptic or video laryngoscopic intubation if difficulty is expected. A supraglottic airway can bridge a difficult intubation. Mask ventilation is often hard, and gastric inflation raises aspiration risk.",
    maintenance:
      "Jaffe (2020) gives FiO₂ 0.5–1.0 and tidal volume 10–12 mL/kg ideal body weight in reverse Trendelenburg, warning that larger volumes cause hypocapnia and that PEEP on large volumes can lower cardiac output; the lung-protective tool in Gas shows 6–8 mL/kg predicted body weight (ARDS Network). Volatile agent; fentanyl 50–100 mcg or sufentanil 5–10 mcg boluses, or remifentanil 0.05–0.2 mcg/kg/min; dexmedetomidine can reduce opioid; avoid morphine and hydromorphone. Relaxant in increments by ideal body weight; loss of pneumoperitoneum may mean the block is wearing off; reverse fully (neostigmine or sugammadex; counsel on oral contraceptives after sugammadex). You place the gastric tube, help size the pouch and do leak tests: withdraw the tube completely before the pouch is stapled, and avoid esophageal temperature probes, which can be stapled. Dexamethasone 4–8 mg as part of multimodal PONV prophylaxis.",
    positioning:
      "Reverse Trendelenburg whenever possible (unloads the diaphragm, best FRC); supine, Trendelenburg and lithotomy all reduce lung volume. Left lateral tilt when supine to avoid caval compression. Pad pressure points, check the eyes, and secure the patient well for steep tilts.",
    concerns:
      "Difficult mask ventilation and intubation, fast desaturation and aspiration. Pneumoperitoneum raises peak pressure, CO₂, heart rate and MAP (usually tolerated). Hypoxemia, endobronchial intubation as the diaphragm shifts, massive gas embolism, pneumothorax and pneumomediastinum. A gastric tube or probe caught in the staple line. Heat loss from insufflation and cold irrigation. High risk of venous thromboembolism.",
    postop:
      "Extubate fully awake, upper body up 30–45°, often with a nasal airway; travel and recover semi-upright with oxygen; ICU and ventilation are rare after laparoscopic surgery (more likely with extremes of age, super-obesity, heart or lung disease). Resume home CPAP or BiPAP. Continuous pulse oximetry for known or suspected OSA; hypoxic respiratory failure risk is highest in the first 72 h. PCA dosed by lean weight; avoid morphine and hydromorphone; early non-opioid adjuncts (dexmedetomidine, IV acetaminophen, NSAIDs only for a day or two because of ulcer risk). VTE prophylaxis and early walking. Upper GI study the next day, then clear liquids; most go home within 48 h. Morbidity about 10% (stricture 10%, leak 1–2%); mortality under 1%.",
    sources: ["jaffe6-7.7", "pbw"],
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
    procedure:
      "For aldosteronoma, pheochromocytoma, cortisol-secreting adenoma, Cushing disease, virilizing tumors and enlarging incidentalomas; large (over 8–10 cm), invasive or malignant tumors may need an open approach. Lateral decubitus on a beanbag, kidney rest up and table flexed (transperitoneal: 3 ports left, 4 right, one to lift the liver), or prone for the retroperitoneal approach (intubated on the stretcher). The adrenal vein is usually clipped first; the right vein drains straight into the IVC, so right-sided tumors bleed and convert more. 1–3 h; blood loss usually under 75 mL but occasionally large; cefazolin 2 g IV. Discharge on day 1 or 2 depending on blood pressure. Pain score 4–6.",
    preop:
      "Pheochromocytoma: endocrinology input more than 4 weeks ahead; α-blockade (phenoxybenzamine 10–400 mg/day) titrated over 2–8 weeks until symptoms stop and pressure is normal, at full dose for 1–2 weeks before surgery; β-blockade only after α-blockade, never alone; echo for cardiomyopathy; expect postural hypotension. Conn syndrome: hypokalemia and alkalosis, weakness and sensitivity to relaxants, hypervolemia and hypertension; potassium repletion takes over 24 h (5–20 mEq/h); spironolactone. Cushing syndrome: hypertension, hyperglycemia, obesity, fragile skin and veins, osteopenia; continue replacement steroids. ECG, orthostatic vitals, electrolytes, glucose, creatinine. Midazolam 1–2 mg IV (consider withholding if morbidly obese).",
    room: "Standard monitors and urinary catheter; for pheochromocytoma an arterial line before induction (femoral or axillary preferred to radial for central pressure), central or PA catheter as indicated, TEE useful. Two 14–16 G IVs and blood available for pheochromocytoma or right-sided tumors; warm all fluids. Fluids: balanced salt solution 3–5 mL/kg/h laparoscopically, 10–15 mL/kg/h in the open and pheochromocytoma plans. Drawn up: nitroprusside, clevidipine or nitroglycerin; phentolamine; esmolol; magnesium; vasopressin and epinephrine for after removal. Epidurals are not indicated for laparoscopic adrenalectomy (consider one only if conversion is likely).",
    airway:
      "Gentle IV induction titrated to effect (propofol) with relaxation (vecuronium 0.1 mg/kg or rocuronium 0.8 mg/kg); deepen by mask before laryngoscopy, and consider laryngotracheal lidocaine (4%, 4 mL) to blunt the response. In Conn syndrome expect sensitivity to relaxants; with Cushing syndrome expect difficult venous access and possible obesity.",
    maintenance:
      "Volatile agent, opioid and relaxant; keep sedatives modest so the patient can be extubated. Pheochromocytoma: tumor handling causes surges of pressure and arrhythmia. Treat hypertension with nitroprusside 0.5–3 mcg/kg/min, clevidipine 0.1–4 mcg/kg/min (1–10 mg/h), fenoldopam 0.1–1.5 mcg/kg/min or nitroglycerin 0.5–10 mcg/kg/min, or phentolamine 2.5–5 mg every 5 min; magnesium 1–2 g IV can help; deepening the volatile is too slow; ask the surgeon to pause if needed. Esmolol 50–300 mcg/kg/min only for tachycardia; amiodarone 150 mg then 1 mg/min for ectopy. Before the veins are tied, load fluid, relax pressure control (accept MAP 90–110) and lighten the anesthetic. PONV prophylaxis should include dexamethasone and ondansetron.",
    positioning:
      "Lateral decubitus with kidney rest and table flexion, or prone with chest and hip bolsters; careful padding and taping, especially with glucocorticoid excess (thin skin, osteopenia). Check the eyes and pressure points.",
    concerns:
      "Hypotension after tumor removal is the most dangerous phase: give fluid first, then epinephrine for low output or vasopressin for low pressure with normal output; phenylephrine may fail against residual α-blockade. Bleeding near the IVC on the right. The general complications of laparoscopy apply (see the laparoscopic cholecystectomy setup). Conn syndrome: heart failure from hypervolemia, electrolyte disturbance; Cushing syndrome: acute adrenal insufficiency.",
    postop:
      "Pheochromocytoma: ICU overnight; hypoglycemia as insulin sensitivity returns (dextrose-containing maintenance fluid, glucose every 1–2 h for 12 h); continuing hypotension, myocardial dysfunction or pulmonary edema; hypertension may persist from other causes. Steroid replacement (hydrocortisone 100 mg every 8 h) after bilateral resection or with Cushing syndrome. Pneumothorax (chest radiograph). PONV, shoulder pain (ketorolac 30 mg IV); multimodal analgesia; DVT prophylaxis. Mortality under 0.1% laparoscopically; morbidity includes bleeding, pancreatic or renal injury and thrombosis.",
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
    procedure:
      "Transverse low neck incision; total, subtotal or lobar resection with the recurrent laryngeal nerve traced and often checked with intraoperative nerve monitoring (an EMG endotracheal tube with electrodes against the vocal cords); parathyroids preserved; hemostasis tested with a Valsalva before closure. Supine, head up 30° with the neck extended. 1–2 h; blood loss 50–75 mL; no routine antibiotic. Pain score 3–4.",
    preop:
      "Make the patient euthyroid (normal temperature, heart rate, pulse pressure, reflexes); continue antithyroid drugs (propylthiouracil, methimazole, iodide, β-blockers, steroids). For hyperthyroidism the 2016 ATA guideline cited by Jaffe advises Lugol solution, with a synthesis blocker given at least 1 h before iodide; vitamin D and calcium before surgery reduce symptomatic hypocalcemia. Hyperthyroid: rapid desaturation, atrial fibrillation (10–40%), heart failure, weakness and relaxant sensitivity (ECG, echo if indicated, CBC, BMP). Hypothyroid: tracheal compression from a large goiter (chest radiograph, neck CT), blunted ventilatory drive, bradycardia, pericardial effusion, low sodium, adrenal insufficiency in 5–10% of severe cases (stress steroids); replace thyroid hormone before elective surgery if clinically hypothyroid. Midazolam 1–2 mg IV (none in a clinically hypothyroid emergency).",
    room: "Standard monitors; one 18 G IV; balanced salt solution 5–8 mL/kg/h. Nerve-monitoring EMG endotracheal tube and video laryngoscope when monitoring is planned; fiberoptic scope for a compressing goiter. Drugs for thyroid storm at hand in poorly controlled hyperthyroidism.",
    airway:
      "Standard induction in euthyroid patients; awake fiberoptic intubation if a large goiter compromises the airway. With nerve monitoring, place the EMG tube with a video laryngoscope so both teams can confirm the electrodes sit against the cords, using a short-acting nondepolarizing relaxant for intubation only. In poorly controlled hyperthyroidism, ensure deep anesthesia before stimulation and avoid sympathomimetic drugs (ketamine, pancuronium, meperidine); hypothyroid patients are sensitive to anesthetics and relaxants.",
    maintenance:
      "Standard maintenance; avoid further relaxant when the nerve is being monitored, otherwise guide relaxant with a nerve stimulator. A slight head-up tilt helps a dry field. Hypothyroid patients may become markedly hypotensive and hypoventilate with small doses. Thyroid storm (fever over 40 °C, tachycardia, wide pulse pressure, delirium, rhabdomyolysis) can mimic malignant hyperthermia: cool, give fluid, oxygen and electrolytes; propylthiouracil 200–250 mg every 4 h, then sodium iodide 1–2.5 g IV at least 1 h later; hydrocortisone 100 mg IV every 8 h; propranolol 0.25–1 mg IV every 5 min or esmolol 50–300 mcg/kg/min (care with asthma, heart block, heart failure). Minimize coughing at emergence. PONV prophylaxis should include dexamethasone and ondansetron.",
    positioning:
      "Supine with the head slightly hyperextended and the head of the table up about 30°; pad pressure points and check the eyes. The head-up tilt helps keep the field dry without a substantial increase in venous air embolism risk.",
    concerns:
      "Airway obstruction after extubation from bilateral recurrent laryngeal nerve injury, tracheomalacia (large destructive goiters) or hematoma: consider checking cord movement before extubation; for hematoma, open the wound and evacuate, then reintubate if still obstructed (CPAP can buy time). Unilateral nerve injury causes hoarseness (0.77%), bilateral aphonia and obstruction (0.39%). Thyroid storm, mostly with undertreated Graves disease.",
    postop:
      'Usually admitted 24 h (lobectomy increasingly same-day); delayed hematoma can appear around 16 h. Check calcium that night and the next morning: hypocalcemia (3–5%) shows as tingling of fingers and lips, can cause stridor at 24–48 h, tetany and seizures; 1 ampule of calcium gluconate IV over 20 min usually relieves it. Saying "e" shows the cords still move. Multimodal analgesia emphasizing acetaminophen and NSAIDs. Hematoma 1–2%; mortality under 0.5%.',
    sources: ["jaffe6-7.11"],
    related: ["mh", "failed-airway", "drip"],
  },
  {
    id: "setup-thyroglossal-cyst",
    title: "Excision of thyroglossal duct cyst (Sistrunk): case setup",
    aliases: ["thyroglossal duct cyst", "Sistrunk", "midline neck cyst"],
    summary:
      "Short midline neck case, often in children; avoid coughing at emergence.",
    jaffeSection: "7.11",
    procedure:
      "Midline cyst at or below the hyoid, removed because of infection risk and a small (under 1%) cancer risk. Transverse incision; the cyst and its tract are followed up past the hyoid, the middle of the hyoid is resected, and the tract is tied at the base of the tongue (Sistrunk procedure). The surgeon may ask for a finger at the base of the tongue to show how far up to dissect. Supine with the neck hyperextended. 1–1.5 h; blood loss 5–10 mL; cefazolin 2 g IV. Pain score 3–4.",
    preop:
      "Patients range from 6 months to 30 years, and 40% present before age 10, so plan for a pediatric anesthetic when needed. The anesthetic considerations are those of thyroidectomy (Jaffe 7.11): assess the airway and any thyroid disease, and confirm euthyroid status if thyroid disease coexists. ERAS: consider acetaminophen, and aprepitant with a history of severe PONV (adult doses in the thyroidectomy setup).",
    room: "As in Jaffe's thyroidectomy considerations (adult figures): standard monitors, one 18 G IV, balanced salt solution 5–8 mL/kg/h. Cefazolin 2 g IV before incision. Nerve monitoring is not part of this operation.",
    airway:
      "General endotracheal anesthesia with standard induction, as in Jaffe's thyroidectomy considerations; awake fiberoptic intubation only if a coexisting large goiter compromises the airway.",
    maintenance:
      "Standard maintenance. Careful hemostasis before closure; coughing at emergence causes venous congestion and hematoma, so aim for a smooth emergence. Discuss local wound infiltration; PONV prophylaxis with dexamethasone and ondansetron.",
    positioning:
      "Supine with the neck hyperextended (shoulder roll); pad pressure points and check the eyes; confirm the tube position after extending the neck.",
    concerns:
      "Coughing at emergence causes venous congestion and hematoma, which can compromise the airway; bleeding and infection each under 5%.",
    postop:
      "As after thyroidectomy, watch for neck hematoma with airway compromise (open the wound and evacuate; reintubate if obstruction persists). Multimodal analgesia emphasizing acetaminophen and NSAIDs. Mortality under 0.1%.",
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
    procedure:
      "Focused (minimally invasive) removal of a localized adenoma, or four-gland exploration if localization fails; success is confirmed by a 50% fall in PTH 5–10 min after excision. Methylene blue (7.5 mg/kg in 500 mL saline, 30 min before) gives falsely low SpO₂; technetium sestamibi may be given 60–90 min before. Nerve monitoring is helpful, especially in reoperations. Supine with a shoulder roll, head up or 30° tilt, gel headrest. 1–2 h; blood loss 25–50 mL; no routine antibiotic. Pain score 3–4.",
    preop:
      "Hypercalcemia must be controlled first; symptoms track the rate of rise (under 12 mg/dL usually symptom-free, 12–14 mild, over 16 life-threatening; each 1 g/dL rise in albumin raises total calcium by 0.8 mg/dL). Look for hypovolemia, hypertension (if severe or episodic, exclude pheochromocytoma: MEN 2A), short PR and QT, weakness with enhanced relaxant effect, osteopenia and pathologic fractures, renal stones and dysfunction, low phosphate. Coexisting thyroid nodules may affect the airway. Treatment: saline volume expansion then furosemide; dialysis if dangerous. Tests: ECG, electrolytes, Mg, phosphate, CBC with platelets, BMP. Continue calcium-lowering drugs; stress-dose hydrocortisone 100 mg IV every 8 h if steroids were used.",
    room: "Standard monitors; arterial line helpful for frequent PTH samples; one 18 G IV; avoid calcium-containing fluids such as lactated Ringer's (use Normosol), 5–8 mL/kg/h. Nerve-monitoring tube and video laryngoscope if monitoring is planned. Expect the low SpO₂ reading after methylene blue.",
    airway:
      "Standard induction, restoring volume first in a hypovolemic patient and titrating the induction dose. With nerve monitoring, place the EMG tube with a video laryngoscope and use only a short-acting relaxant for intubation; avoid long-acting relaxants. Take care of osteopenic bones during laryngoscopy. Cervical plexus blocks suit selected patients (a superficial block may be enough for focused surgery), but deep blocks can paralyze the phrenic nerve.",
    maintenance:
      "Standard maintenance with relaxant titrated to effect. Avoid both hyper- and hypoventilation: acidosis raises ionized calcium and alkalosis lowers it. Keep hydration and urine output up. Propofol-based TIVA need not be avoided. Draw pre- and post-excision PTH samples when asked. PONV prophylaxis should include dexamethasone and ondansetron.",
    positioning:
      "Supine, shoulder roll, head slightly extended and up; position and pad carefully because of osteopenia and fracture risk; check the eyes. A slight head-up tilt reduces bleeding without much air embolism risk.",
    concerns:
      "Hypocalcemia (paresthesia, spasm, tetany, laryngospasm, bronchospasm, apnea); recurrent laryngeal nerve injury (hoarseness, or aphonia if bilateral); hematoma with airway compromise (CPAP helps obstruction). Unrecognized pheochromocytoma in MEN 2 can be fatal.",
    postop:
      'Usually admitted 24 h for calcium checks and airway watch; the lowest calcium is often on days 4–5, so follow calcium, phosphate and magnesium, and Trousseau and Chvostek signs. Treat severe hypocalcemia with 10–20 mL of 10% calcium gluconate over 10 min, repeated as needed, then oral calcium. Saying "e" checks cord function. Analgesia emphasizing acetaminophen and NSAIDs. Hypocalcemia under 15%, hematoma 1%, nerve palsy under 1%.',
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
    procedure:
      "For large tumors (over 5 cm adenocarcinoma or over 8–10 cm masses), malignant pheochromocytoma, invasive masses, or when laparoscopy is unsuitable. Transperitoneal (supine, midline or bilateral subcostal, access to both glands; the right vein drains into the IVC) or extraperitoneal flank (prone jackknife, 12th rib resected; smaller unilateral tumors). Retroperitoneal laparoscopy is an option after previous abdominal surgery. 1–2 h; blood loss 100–250 mL; cefazolin 2 g IV. Pain score 6–8.",
    preop:
      "As for laparoscopic adrenalectomy: pheochromocytoma needs weeks of α-blockade before β-blockade, echo and normal pressures; Conn syndrome needs potassium repletion over more than 24 h (5–20 mEq/h), spironolactone, and attention to relaxant sensitivity; Cushing syndrome brings obesity, hypertension, hyperglycemia, fragile skin and veins, osteopenia, and needs steroid cover (hydrocortisone 100 mg every 8 h). ECG, orthostatic vitals, electrolytes, glucose, creatinine; echo if indicated.",
    room: "Standard monitors and urinary catheter; arterial line (femoral or axillary for pheochromocytoma), central line, PA catheter or TEE as indicated. Two 14–16 G IVs; warm all fluids; balanced salt solution 10–15 mL/kg/h; blood immediately available; cell saver if not cancer. Vasodilators, esmolol, phentolamine, magnesium, vasopressin and epinephrine drawn up for pheochromocytoma (doses in the laparoscopic adrenalectomy setup). Forced-air warming.",
    airway:
      "General anesthesia, with an epidural for postoperative analgesia in transabdominal approaches (not in the flank or posterior approach, where it lies in the field): place it before induction and test with 5–7 mL of lidocaine (1% in Jaffe's Cushing and Conn section, 2% without epinephrine in the pheochromocytoma section) for a bilateral segmental block. Gentle induction and relaxation, deep before laryngoscopy; unopposed parasympathetic response to laryngoscopy can cause bradycardia or asystole.",
    maintenance:
      "Volatile agent, opioid and relaxant; avoid nitrous oxide (bowel distention). Epidural lidocaine 2% 3–5 mL every 60 min or an infusion of lidocaine 2% or bupivacaine 0.25% at 3–5 mL/h can help (some avoid intraoperative epidural use because the sympathectomy is hard to reverse, especially after a pheochromocytoma is removed). Epidural hydromorphone 0.4–1.0 mg at least 1 h before the end. Keep systemic sedatives modest. Handling the gland can cause severe hypertension and arrhythmia: treat as in the laparoscopic setup; prepare for hypotension after a pheochromocytoma is removed. PONV prophylaxis with dexamethasone and ondansetron.",
    positioning:
      "Supine (transperitoneal) or prone jackknife (flank); meticulous padding and taping, especially with glucocorticoid excess (thin skin, osteopenia); check the eyes.",
    concerns:
      "Labile hypertension and dysrhythmia with manipulation; hypotension after pheochromocytoma removal (fluids, epinephrine or vasopressin; phenylephrine may fail); significant bleeding, especially near the IVC. Consider postoperative ventilation if unstable, hypothermic or after large fluid shifts.",
    postop:
      "Continue pressure monitoring; PACU then ward, or ICU depending on stability (overnight ICU after pheochromocytoma). Pneumothorax (chest radiograph), hypoglycemia (glucose every 1–2 h for 12 h after pheochromocytoma), adrenal insufficiency (steroid replacement after bilateral resection), hypertension. Epidural or PCA analgesia on a ward used to epidural opioids. Mortality under 0.5%; morbidity 1–12% (bleeding under 10%, DVT 0.8%, PE 0.5%).",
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
    procedure:
      "Excision of a breast lesion (excisional biopsy for benign lesions, lumpectomy with margins for cancers of 5 cm or less), often guided by a hook wire, seed or reflector placed beforehand, with a specimen radiograph; duct excision for nipple discharge may use 0.5 mL of methylene blue in the duct. Supine with the arm on that side abducted. 0.5–1.5 h; blood loss under 25 mL; cefazolin 2 g IV optional. Home from PACU. Pain score 2–5.",
    preop:
      "Usually healthy but anxious about a possible cancer: support and premedicate (consider midazolam 1–2 mg IV). Testing as the history indicates; often none. Agree the choice of local with sedation versus general anesthesia with the surgeon and the patient; a paravertebral block may suit larger excisions or a separate axillary incision. ERAS: consider acetaminophen 1000 mg PO, and aprepitant 40 mg PO with a history of severe PONV.",
    room: "Standard monitors; one 20 G IV; balanced salt solution 3–5 mL/kg/h. For sedation, watch ventilation and depth closely. Supraglottic airway or mask for general anesthesia.",
    airway:
      "Sedation: propofol 25–100 mcg/kg/min with an opioid (fentanyl or remifentanil) and midazolam, titrated; remifentanil 0.5–1 mcg/kg 90 s before the first skin injection; adding sodium bicarbonate to 1% lidocaine (1:10) eases injection pain. General anesthesia: standard induction with a mask or supraglottic airway, preferred when nodes are staged at the same time or for deep, large or multiple lesions.",
    maintenance:
      "Standard maintenance; muscle relaxation is not needed. Discuss local infiltration with the surgeon; consider IV acetaminophen if the oral dose was more than 4–6 h ago. PONV prophylaxis should include dexamethasone and ondansetron. If analgesia under sedation is inadequate, the surgeon adds local or you convert to general anesthesia.",
    positioning:
      "Supine with the arm on the operative side abducted on an arm board; pad pressure points and check the eyes.",
    concerns:
      "Inadequate analgesia under local and sedation; airway and ventilation under deep sedation. If blue dye is used for node mapping, see the sentinel node setup (falsely low SpO₂, dye allergy).",
    postop:
      "Home from PACU. Seroma common; bruising or hematoma under 10%; infection about 1%. Oral multimodal analgesia; PONV protocol.",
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
    procedure:
      "Sentinel node mapping for invasive cancer with clinically negative nodes: technetium sulfur colloid (about 1–2 mCi) the day before or the same day, and/or isosulfan blue 3–5 mL injected in the operating room; the axilla is surveyed with a gamma probe and blue nodes are removed; frozen section may lead to axillary dissection (levels I and II) if nodes are involved or not found. 10–30 min, up to 1.5 h with dissection; minimal blood loss; cefazolin 2 g IV optional. Home from PACU. Pain score 2–5.",
    preop:
      "Usually healthy and anxious; consider midazolam 1–2 mg IV. Testing as indicated. Warn that urine, stool or vomit may be blue for 24–48 h and the skin may stay bluish. Mapping in pregnancy uses radiotracer only. ERAS: consider acetaminophen 1000 mg PO, and aprepitant 40 mg PO with a history of severe PONV.",
    room: "Standard monitors; one 20 G IV and the blood pressure cuff on the opposite arm (or a leg). Diphenhydramine and epinephrine at hand for a dye reaction. Gamma probe for the surgeon.",
    airway:
      "General anesthesia with standard induction and a mask or supraglottic airway, or local with sedation (see the breast biopsy setup). Many surgeons want no relaxant during the axillary part so nerves can be identified by stimulation.",
    maintenance:
      "Standard maintenance without relaxant for the axilla. The surgeon should tell you when dye is injected: SpO₂ often falls 2–5% (as low as 92–94%), peaking 20–25 min after injection, while real oxygenation stays normal. Dye reaction: pruritus, swelling, blue hives (diphenhydramine 10–50 mg IV) up to anaphylaxis needing epinephrine. Local infiltration; PONV prophylaxis with dexamethasone and ondansetron.",
    positioning:
      "Supine with the arm on the operative side abducted; avoid stretching the brachial plexus; pad pressure points and check the eyes.",
    concerns:
      "Isosulfan blue allergy in about 1–2% and anaphylaxis about 1 in 2000; methylene blue causes fewer allergic reactions but can cause skin necrosis if injected undiluted into the skin. Falsely low SpO₂ after dye. Axillary dissection: the surgeon preserves the long thoracic, thoracodorsal and intercostobrachial nerves.",
    postop:
      "Home from PACU; blue discoloration of urine and stool usually gone by 24 h (up to 48 h); permanent tattooing of skin is possible. Lymphedema after axillary surgery (axillary reverse mapping may reduce it). Oral multimodal analgesia; PONV protocol.",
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
    procedure:
      "Modified radical (breast and axillary nodes, one elliptical incision), total (breast alone, for extensive DCIS or prophylaxis) or skin- and nipple-sparing mastectomy, often with immediate reconstruction: a tissue expander (subpectoral or prepectoral) or autologous tissue, most often a DIEP flap from the abdomen. 1.5–3 h, plus 1–7 h for reconstruction, longer if bilateral; blood loss 150–500 mL (25–100 mL for lumpectomy with node dissection); cefazolin 2 g IV. Pain score 4–8.",
    preop:
      "Review neoadjuvant treatment: anthracycline cardiomyopathy (doxorubicin above 550 mg/m², often irreversible), trastuzumab (usually reversible LV dysfunction; echo if at risk or symptomatic), chest radiation, anemia and low platelets after chemotherapy (CBC), and metastases to lung, brain, liver or bone in under 5%. ECG if over 65 or with cardiac disease. Premedication: midazolam 1–2 mg IV; consider acetaminophen 1000 mg PO, gabapentin 300–600 mg PO and celecoxib 400 mg PO; aprepitant 40–80 mg PO with a history of severe PONV. Discuss TAP or thoracic epidural analgesia for flap reconstruction with the surgeon.",
    room: "Standard monitors; one or two 18 G IVs and the blood pressure cuff away from the operative side (opposite arm or a leg); balanced salt solution 3–5 mL/kg/h. Supplies for a paravertebral block (bupivacaine or ropivacaine 0.5% with epinephrine 1:400,000).",
    airway:
      "General anesthesia with an endotracheal tube or supraglottic airway and standard induction. Regional anesthesia with paravertebral block is linked with less PONV, less pain, earlier discharge and less chronic incisional pain: unilateral multilevel paravertebral block T1–T6 at 4–5 mL per level can provide anesthesia for modified radical mastectomy, with sedation during placement and surgery. Contraindications: refusal, local anesthetic allergy, distorted anatomy, infection at the site.",
    maintenance:
      "Standard maintenance; avoid relaxants during the axillary dissection so nerves can be identified by stimulation. A pressure dressing may be applied with the patient anesthetized and sitting up: agree the timing of emergence with the surgeon. Local infiltration or nerve block (for example TAP for the abdominal flap donor site), reinforced if placed more than 4 h earlier. PONV prophylaxis based on risk (ondansetron 4–8 mg, dexamethasone 4–8 mg, propofol infusion, scopolamine patch).",
    positioning:
      "Supine with the arm on the operative side abducted (sometimes prepped into the field) without stretching the brachial plexus; repositioning may be needed for a latissimus dorsi flap. Pad pressure points and check the eyes.",
    concerns:
      "Pneumothorax from deep dissection near intercostal perforators (rising airway pressure, hypoxemia, asymmetric breath sounds, instability; chest radiograph, chest tube, high FiO₂). Paravertebral block: failure about 10%, pleural puncture, pneumothorax, Horner syndrome, epidural spread.",
    postop:
      "PACU then 1–2 days in hospital (or home); bilateral or reconstructive surgery stays longer. Multimodal analgesia: acetaminophen 1000 mg every 6 h, gabapentin 100–600 mg three times daily, ibuprofen 200–800 mg every 6 h or celecoxib 200 mg every 12 h, with regional analgesia or PCA and oral opioids for breakthrough. Early feeding, walking and catheter removal; consider DVT prophylaxis. Lymphedema 5–30% depending on axillary surgery; seroma 25%; infection 2–10%; flap necrosis and hematoma each under 5%.",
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
    procedure:
      "Drainage and debridement of infected or necrotic pancreatic and peripancreatic tissue after medical treatment has failed: the lesser sac is entered through the gastrocolic ligament from an upper midline or transverse incision, or posteriorly through the 12th rib bed or a flank; minimally invasive retroperitoneal and laparoscopic routes are used in selected patients. NG and jejunal feeding tubes; wide drainage. 1–2 h; blood loss 300–750 mL, more if a vessel is eroded; cefoxitin 2 g IV 30 min before incision or a culture-directed antibiotic; heparin 5000 units subcutaneously. Pain score 7–9.",
    preop:
      "Often critically ill: pleural effusions, atelectasis or ARDS; severe volume loss from exudation or bleeding; low calcium (fat saponification), high or low potassium, low magnesium, high sodium; renal insufficiency; diabetes from islet loss; DIC with sepsis (hematocrit may read high from hemoconcentration). Tests: CXR, ABG, ECG, electrolytes with calcium and magnesium, glucose, LFTs, BUN and creatinine, CBC with platelets, and consider PT, PTT, fibrinogen, D-dimer or TEG. Correct potassium before surgery; potassium that will not rise suggests low magnesium. Consider midazolam 1–2 mg IV.",
    room: "Standard monitors, urine output, arterial line, central line or PA catheter as needed, TEE for severe cardiovascular impairment. Two 14–16 G IVs, warmed fluids and a rapid infuser; type and cross with blood immediately available (no cell saver with infection). Forced-air warming. Plan an ICU bed for after surgery.",
    airway:
      "Ileus is common: full-stomach precautions, NG tube suctioned before induction, and rapid-sequence induction with cricoid pressure. Restore volume first and titrate the induction dose; etomidate 0.2–0.4 mg/kg IV or ketamine 1–3 mg/kg IV hold blood pressure better than propofol, which lowers SVR.",
    maintenance:
      "Standard maintenance; give fluids and blood to perfusion, urine output and base deficit rather than a fixed rate. Manipulating infected tissue can cause sudden cardiovascular instability, worsening oxygenation and DIC; check ABG, calcium, potassium, glucose and hematocrit repeatedly. Coagulopathy and sepsis often rule out an epidural; plan IV multimodal analgesia (ketamine 0.5 mg/kg then 0.2 mg/kg/h, acetaminophen).",
    positioning:
      "Supine, or rotated slightly for a posterior or flank approach. Check and pad pressure points and protect the eyes; a long open abdomen loses heat quickly.",
    concerns:
      "Mortality 8–30%. Hypovolemia from third spacing and hemorrhage (arterial erosion can bleed before, during or after drainage); hypocalcemia; sepsis and SIRS during manipulation; respiratory failure. Repeat operations are often needed.",
    postop:
      "Usually ICU and still intubated; extubate only when cardiopulmonary status and airway edema allow. Fistula 18–55%, delayed gastric emptying 50%, ongoing sepsis 10–30%, atelectasis 5–10%, respiratory deterioration 5%, bleeding and bowel perforation. Tests: CXR if a central line was placed, ABG, electrolytes, calcium, glucose, CBC and coagulation as indicated. Early enteral (jejunal) feeding; DVT prophylaxis.",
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
    procedure:
      "Internal drainage of a pseudocyst that keeps causing symptoms after acute pancreatitis or trauma: the cyst is opened through the back wall of the stomach or duodenum and sewn to it (cystgastrostomy or cystoduodenostomy), or joined to a Roux-en-Y jejunal loop when it lies below the stomach; open, laparoscopic and endoscopic routes give similar results. Most cysts under 6 cm resolve without surgery; an infected cyst may first be drained percutaneously. 1–2 h; blood loss 100–300 mL; cefoxitin 2 g IV 30 min before incision; heparin 5000 units subcutaneously. Pain score 6–8.",
    preop:
      "Ages 15–80. Acute pancreatitis in 90%; ask about gallstones, alcohol and chronic pain. Check volume status, electrolytes (calcium, potassium, magnesium), glucose, LFTs, renal function and CBC; ECG. Ileus or intestinal obstruction means full-stomach precautions. Midazolam 1–2 mg IV; consider acetaminophen 1000 mg PO, and aprepitant 40–80 mg PO with a history of severe PONV. Discuss epidural or TAP analgesia with the surgeon.",
    room: "Standard monitors and urine output; two large-bore IVs (14–16 G) with warmed fluids; type and screen. Arterial line if comorbidities or expected blood loss warrant it. Forced-air warming. NG tube.",
    airway:
      "General anesthesia with tracheal intubation. Rapid-sequence induction with cricoid pressure if there is ileus or intestinal obstruction; suction the NG tube before induction. Restore volume before induction if hypovolemic and titrate the induction dose.",
    maintenance:
      "Standard maintenance with restrained, goal-directed fluids (overly generous fluid delays bowel recovery). Epidural (catheter at a mid-thoracic level matching the incision): bupivacaine 0.125–0.25% for analgesia (0.5% for a surgical block), usually 5–10 mL/h after a bolus; fentanyl 2 mcg/mL by infusion, or a single hydrophilic bolus (hydromorphone 0.1–0.4 mg or morphine 1–2 mg) with the first local anesthetic dose; expect hypotension (fluids, phenylephrine 50–100 mcg IV); hold epidural local anesthetic until the bleeding part is over; keep systemic opioids and benzodiazepines to a minimum. Without an epidural: ketamine 0.5 mg/kg before incision then 0.2 mg/kg/h; IV lidocaine 1.5 mg/kg bolus then an infusion; magnesium 2–4 g IV; NSAID (avoid if postop renal impairment is a risk) and acetaminophen. PONV prophylaxis with dexamethasone and ondansetron.",
    positioning:
      "Supine with arms out on padded boards. Check and pad pressure points and protect the eyes; procedures are long with an open abdomen, so keep the forced-air warmer on.",
    concerns:
      "Bleeding 5–7% (the cyst wall and nearby vessels), sepsis under 5%, mortality 5–10%. Associated chronic pain makes multimodal analgesia worth planning.",
    postop:
      "PACU or ward; NG decompression as the surgeon wants. Recurrence 2–3%. Epidural or PCA with multimodal analgesia; early feeding, mobilization and Foley removal; DVT prophylaxis.",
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
    procedure:
      "For chronic pancreatitis with a dilated, strictured duct (the 'chain of lakes'): through a midline or transverse incision the pancreas is exposed (Kocher maneuver and the lesser sac), the duct is found by aspiration or intraoperative ultrasound, opened along its length and sewn to a Roux-en-Y jejunal loop. Alternatives: Whipple for disease in the head, Frey or Beger head resections, rarely near-total pancreatectomy. 2–3 h; blood loss 300–400 mL; cefoxitin 2 g IV; heparin 5000 units subcutaneously. Pain score 6–8.",
    preop:
      "Ages 17–72, men 2.5:1; alcohol, biliary disease, idiopathic, trauma or familial. Expect chronic pain and opioid dependence; record the daily opioid dose. Check nutrition, glucose (pancreatic diabetes), electrolytes including calcium (hyperparathyroidism in under 5%), LFTs, renal function, CBC and ECG. Midazolam 1–2 mg IV; consider acetaminophen 1000 mg PO, and aprepitant 40–80 mg PO with a history of severe PONV. Discuss epidural analgesia with the surgeon.",
    room: "Standard monitors and urine output; two large-bore IVs with warmed fluids; type and screen; arterial line as comorbidity warrants. Forced-air warming. NG tube. Glucose meter and insulin available.",
    airway:
      "General anesthesia with tracheal intubation, standard induction unless there is ileus or obstruction (then rapid sequence with cricoid pressure).",
    maintenance:
      "Standard maintenance; check glucose. Epidural (catheter at a mid-thoracic level matching the incision): bupivacaine 0.125–0.25% for analgesia (0.5% for a surgical block), usually 5–10 mL/h after a bolus; fentanyl 2 mcg/mL by infusion, or a single hydrophilic bolus (hydromorphone 0.1–0.4 mg or morphine 1–2 mg) with the first local anesthetic dose; expect hypotension (fluids, phenylephrine 50–100 mcg IV); hold epidural local anesthetic until the bleeding part is over; keep systemic opioids and benzodiazepines to a minimum. Without an epidural: ketamine 0.5 mg/kg before incision then 0.2 mg/kg/h; IV lidocaine 1.5 mg/kg bolus then an infusion; magnesium 2–4 g IV; NSAID (avoid if postop renal impairment is a risk) and acetaminophen. Ketamine is particularly suited to patients on chronic high-dose opioids. PONV prophylaxis with dexamethasone and ondansetron.",
    positioning:
      "Supine with arms out on padded boards. Check and pad pressure points and protect the eyes; procedures are long with an open abdomen, so keep the forced-air warmer on.",
    concerns:
      "Pain relief fails in 25–50%; pancreatic leak 5–10%; wound infection 5%; mortality 1–4%. New or worse glucose intolerance.",
    postop:
      "Monitor glucose. Epidural or PCA plus multimodal analgesia; recover on a ward used to epidural side effects. Early feeding and mobilization; DVT prophylaxis.",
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
    procedure:
      "Distal pancreatectomy (open or laparoscopic) for tumors of the body and tail: the lesser sac is opened, the splenic artery and vein are tied at the line of division, the gland is stapled or sewn, and the spleen is removed or kept. Subtotal pancreatectomy resects to the mesenteric vessels; the Child (near-total) procedure leaves only a rim along the duodenum, mainly for chronic pancreatitis. Distal and subtotal 2–3 h, Child 3–4 h; blood loss 300–500 mL distal, 500–750 mL subtotal, 500–1000 mL Child; cefoxitin 2 g IV; heparin 5000 units subcutaneously. Pain score 6–8.",
    preop:
      "Indications: adenocarcinoma, islet cell tumors, cystic neoplasms, chronic pancreatitis, solid pseudopapillary tumors. Islet cell tumors may be part of MEN 1 (with parathyroid and pituitary adenomas): look for high calcium. Insulinoma: severe hypoglycemia, so glucose checks from the start; gastrinoma: peptic ulcer, reflux and diarrhea; VIPoma: massive watery diarrhea with low potassium; glucagonoma: hyperglycemia. Correct electrolytes before surgery. Tests: electrolytes with calcium and magnesium, glucose, LFTs, renal function, CBC, ECG. Midazolam 1–2 mg IV; acetaminophen 1000 mg PO; discuss epidural or TAP analgesia.",
    room: "Standard monitors and urine output; arterial line; two 14–16 G IVs with warmed fluids and a rapid infuser; type and cross. Cell saver only if there is no cancer or infection. Forced-air warming. Glucose meter, dextrose and insulin at hand.",
    airway:
      "General anesthesia with tracheal intubation; rapid-sequence induction with cricoid pressure only for ileus or obstruction. Laparoscopic cases add pneumoperitoneum (see the laparoscopic splenectomy setup).",
    maintenance:
      "Standard maintenance with goal-directed fluids. Insulinoma: check glucose often; handling the tumor can release a surge of insulin. Epidural (catheter at a mid-thoracic level matching the incision): bupivacaine 0.125–0.25% for analgesia (0.5% for a surgical block), usually 5–10 mL/h after a bolus; fentanyl 2 mcg/mL by infusion, or a single hydrophilic bolus (hydromorphone 0.1–0.4 mg or morphine 1–2 mg) with the first local anesthetic dose; expect hypotension (fluids, phenylephrine 50–100 mcg IV); hold epidural local anesthetic until the bleeding part is over; keep systemic opioids and benzodiazepines to a minimum. Without an epidural: ketamine 0.5 mg/kg before incision then 0.2 mg/kg/h; IV lidocaine 1.5 mg/kg bolus then an infusion; magnesium 2–4 g IV; NSAID (avoid if postop renal impairment is a risk) and acetaminophen. PONV prophylaxis with dexamethasone and ondansetron.",
    positioning:
      "Supine with arms out on padded boards. Check and pad pressure points and protect the eyes; procedures are long with an open abdomen, so keep the forced-air warmer on.",
    concerns:
      "Bleeding from the splenic vessels; severe hypoglycemia with insulinoma; hypocalcemia; hypothermia. Mortality under 5%; distal resection: diabetes 5%, wound infection 5%, pancreatic fistula under 5%; also bile duct injury, duodenal necrosis and exocrine insufficiency after near-total resection.",
    postop:
      "PACU; NG decompression. Glucose control (near-total resection can cause diabetes that is very hard to control). Epidural or PCA plus multimodal analgesia; early feeding, mobilization and Foley removal; DVT prophylaxis.",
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
    procedure:
      "Usually for pancreatic cancer: resectability is judged first (liver or peritoneal metastases, superior mesenteric vessel involvement, mesenteric root or porta hepatis invasion stop a standard resection). The pancreatic head, duodenum, gallbladder and distal bile duct are removed, then the pancreas, bile duct and stomach or duodenum are joined to jejunum (pylorus-preserving or standard). Variants: total pancreatectomy and regional pancreatectomy with vein and artery reconstruction. Whipple 4–5 h, total 4–6 h, regional 5–6 h; blood loss 500–750 mL, 750–1000 mL and 750–1500 mL; cefoxitin 2 g IV; heparin 5000 units subcutaneously. Pain score 7–9.",
    preop:
      "Ages 40–80; jaundice and abdominal pain are common presenting symptoms; tobacco, diabetes, alcohol and pancreatitis are risk factors. Check volume status, electrolytes, glucose, LFTs, coagulation, renal function, CBC and ECG; Midazolam 1–2 mg IV; acetaminophen 1000 mg PO; aprepitant 40–80 mg PO with a history of severe PONV. Plan a thoracic epidural with the surgeon unless coagulopathy or sepsis rules it out; confirm placement with 50–100 mg lidocaine (1–2%) through the catheter.",
    room: "Standard monitors, urine output and arterial line; central line or PA catheter and TEE for severe cardiac disease. Two 14–16 G IVs, warmed fluids and a rapid infuser; type and cross with blood immediately available; cell saver only if not cancer or infection. Forced-air warming.",
    airway:
      "General anesthesia with tracheal intubation; standard induction unless there is intestinal obstruction or ileus (then rapid sequence with cricoid pressure after NG suction). Restore volume first in a dehydrated patient and titrate the induction dose.",
    maintenance:
      "Standard maintenance. Goal-directed fluids to peripheral perfusion, urine output and the absence of a base deficit; generous fluid slows bowel recovery and lengthens stay. Epidural (catheter at a mid-thoracic level matching the incision): bupivacaine 0.125–0.25% for analgesia (0.5% for a surgical block), usually 5–10 mL/h after a bolus; fentanyl 2 mcg/mL by infusion, or a single hydrophilic bolus (hydromorphone 0.1–0.4 mg or morphine 1–2 mg) with the first local anesthetic dose; expect hypotension (fluids, phenylephrine 50–100 mcg IV); hold epidural local anesthetic until the bleeding part is over; keep systemic opioids and benzodiazepines to a minimum. Without an epidural: ketamine 0.5 mg/kg before incision then 0.2 mg/kg/h; IV lidocaine 1.5 mg/kg bolus then an infusion; magnesium 2–4 g IV; NSAID (avoid if postop renal impairment is a risk) and acetaminophen. Check glucose, calcium and hematocrit. PONV prophylaxis with dexamethasone and ondansetron.",
    positioning:
      "Supine; arms out on padded boards. Check and pad pressure points and protect the eyes; a long case with an open abdomen loses heat and fluid steadily.",
    concerns:
      "Major hemorrhage near the portal vein, SMV and splenic vein; large third-space losses; hypothermia; hyperglycemia, worst after total pancreatectomy. Mortality 5–10% (12% total, 15% regional).",
    postop:
      "PACU or ICU; extubate unless airway edema or cardiopulmonary status argue against it. Delayed gastric emptying 25%, pancreatic fistula 10–20%, sepsis 5–15%, hemorrhage 5%, MI 1–3%, biliary fistula under 2%. Brittle diabetes after total pancreatectomy. Epidural (on a ward used to its side effects) or PCA with multimodal analgesia; early feeding, mobilization and Foley removal; DVT prophylaxis.",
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
    procedure:
      "Midline (or transverse) laparotomy with a systematic look at the whole abdomen, for an acute abdomen, fever without a source or when no diagnosis can be made; staging laparotomy for lymphoma (now rare since PET/CT) adds splenectomy, liver wedge and needle biopsies, periaortic, celiac, mesenteric and porta hepatis node biopsies, and ovarian pexy in young women. Staging 1.5–2 h, blood loss 100–200 mL, cefoxitin 2 g IV; exploratory 1–2 h or longer, blood loss 200–500 mL, cefazolin 2 g IV; heparin 5000 units subcutaneously. Pain score 6–8. Trauma laparotomy is covered under trauma surgery.",
    preop:
      "Staging patients are often otherwise well and untreated; tumor and hypersplenism patients vary widely, so talk with the surgical team about the plan and bleeding risk. Look for chemotherapy effects: bleomycin above 200 mg/m² (pulmonary fibrosis, worse with smoking, radiation and high FiO₂); doxorubicin above 550 mg/m² (heart failure, dysrhythmias); vinblastine or cisplatin neuropathy (document it); methotrexate liver and kidney toxicity; myelosuppression. Large masses or splenomegaly lower FRC and PaO₂. Tests as indicated: CXR, PFTs, ABG, ECG, echo, CBC, electrolytes, LFTs with INR, BUN and creatinine; type and screen or cross-match when bleeding risk is significant. Midazolam 1–2 mg IV; full-stomach precautions and NG suction if gastric stasis is suspected; acetaminophen 1000 mg with or without gabapentin 300 mg PO; aprepitant 40 mg PO with a history of severe PONV.",
    room: "Standard monitors and urine output; one or two 14–16 G IVs (extra access after induction if access was difficult); balanced salt solution 3–10 mL/kg/h, warmed; rapid infuser at body temperature if large blood loss is possible. Arterial line for instability or significant bleeding risk (major staging or tumor excision); central line or TEE as needed. Forced-air warming.",
    airway:
      "General anesthesia with tracheal intubation, with or without an epidural placed before induction (test with 50–100 mg of 1–2% lidocaine for a segmental block); paravertebral or TAP blocks are alternatives. Standard induction unless aspiration risk calls for rapid-sequence induction.",
    maintenance:
      "Standard maintenance; keep inspired oxygen low (above 30% may aggravate bleomycin lung injury). Epidural at a low to mid-thoracic level: bupivacaine 0.125–0.25% at 5–10 mL/h after a bolus, fentanyl 2 mcg/mL, or a hydromorphone 0.1–0.4 mg or morphine 1–2 mg bolus with the first local anesthetic dose; treat hypotension with fluids or ephedrine 5–10 mg IV; hold epidural local anesthetic until major bleeding risk has passed. Without an epidural: low-dose ketamine, magnesium 2–4 g IV, a single dose of pregabalin 100–300 mg or gabapentin 600–1200 mg (more sedation), NSAID unless renal risk, acetaminophen, or an IV lidocaine infusion after a 1.5 mg/kg bolus. Fluids to peripheral perfusion, urine output above 0.5 mL/kg/h and no base deficit; excess fluid delays bowel recovery. Most patients are extubated at the end; PONV prophylaxis with dexamethasone and ondansetron.",
    positioning:
      "Supine with arms out on padded boards. Check and pad pressure points and protect the eyes; keep the patient covered and the forced-air warmer on, as an open abdomen loses heat quickly.",
    concerns:
      "Unexpected bleeding (platelets may be needed); after splenectomy, give platelets only once the splenic vessels are tied. Staging mortality under 1%, exploratory 2–5%; prolonged ileus 10–15%, pulmonary complications or atelectasis 5–10%, wound infection 2–3% after staging and 5–10% after exploration.",
    postop:
      "PACU then ward, ± NG decompression. Epidural (on a ward used to its side effects) or PCA with multimodal analgesia; an epidural may reduce respiratory failure in patients with lung disease. Watch for bleeding, PONV and VTE; early feeding, Foley removal and mobilization; CXR if a central line was placed; CBC, metabolic panel and coagulation as indicated.",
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
    procedure:
      "Through a midline or left subcostal incision the spleen is mobilized, the short gastric vessels divided, and the splenic artery and vein tied while sparing the pancreatic tail; in ITP the surgeon looks for accessory spleens (15–30%). After trauma, splenorrhaphy may save part of the spleen. 1–2 h; blood loss 50–100 mL (splenorrhaphy 200–500 mL), with potential for sudden major bleeding; cefoxitin 2 g IV; heparin 5000 units subcutaneously. Pain score 5–7. Near-normal-sized spleens are often removed laparoscopically (see that setup).",
    preop:
      "Indications: ITP, hereditary spherocytosis and other hemolytic anemias, myeloproliferative disorders, lymphoma staging, trauma (managed as trauma). Patients with hypersplenism may be chronically ill with prior chemotherapy or radiation (bleomycin lungs, doxorubicin heart, neuropathy, liver and kidney toxicity). Cytopenias are common: platelets given before surgery are mostly sequestered by the spleen. Splenomegaly lowers FRC and PaO₂. Tests: CBC, others as indicated; type and cross. All patients should receive pneumococcal, meningococcal and Haemophilus influenzae vaccines. Midazolam 1–2 mg IV; acetaminophen 1000 mg ± gabapentin 300 mg PO.",
    room: "Standard monitors and urine output; one or two 14–16 G IVs with warmed balanced salt solution 3–10 mL/kg/h; rapid infuser at body temperature if big blood loss is possible; arterial line for instability or high bleeding risk. Platelets available (ordered to arrive for after splenic vessel ligation). Forced-air warming.",
    airway:
      "General anesthesia with tracheal intubation, ± epidural or TAP block for analgesia (coagulopathy may rule out neuraxial techniques). Standard induction unless aspiration risk calls for rapid-sequence induction.",
    maintenance:
      "Standard maintenance; avoid high FiO₂ after bleomycin. Transfuse platelets after the splenic vessels are ligated to avoid sequestration. Epidural at a low to mid-thoracic level: bupivacaine 0.125–0.25% at 5–10 mL/h after a bolus, fentanyl 2 mcg/mL, or a hydromorphone 0.1–0.4 mg or morphine 1–2 mg bolus with the first local anesthetic dose; treat hypotension with fluids or ephedrine 5–10 mg IV; hold epidural local anesthetic until major bleeding risk has passed. Without an epidural: low-dose ketamine, magnesium 2–4 g IV, a single dose of pregabalin 100–300 mg or gabapentin 600–1200 mg (more sedation), NSAID unless renal risk, acetaminophen, or an IV lidocaine infusion after a 1.5 mg/kg bolus. PONV prophylaxis with dexamethasone and ondansetron.",
    positioning:
      "Supine with arms out on padded boards. Check and pad pressure points and protect the eyes; keep the patient covered and the forced-air warmer on, as an open abdomen loses heat quickly.",
    concerns:
      "Sudden hemorrhage from the splenic hilum or a lacerated spleen; pancreatic tail injury. Mortality 0–3%; pulmonary complications 3–23%, pancreatitis or fistula 1–8%, subphrenic abscess 0–6%, bleeding 1–5%, overwhelming sepsis 0.3–2%.",
    postop:
      "PACU then ward. Platelets can rise above 1,000,000/µL with VTE risk, so DVT prophylaxis matters. Epidural or PCA with multimodal analgesia; early feeding and mobilization. Confirm vaccines are done.",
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
    procedure:
      "Mostly sarcomas (liposarcoma, fibrous histiocytoma, mesenteric fibroma, GIST) removed through a long midline incision, sometimes with adjacent bowel or viscera; retroperitoneal oblique or thoracoabdominal approaches for some. Ureteral stents may be placed first; intraoperative radiation for residual microscopic tumor, or debulking. 3–4 h; blood loss 300–1000 mL, with risk of injury to the ureters and the vessels at the mesenteric root; blood must be available; cefoxitin 2 g IV; heparin 5000 units subcutaneously. Pain score 8–10.",
    preop:
      "Health varies widely with tumor spread and comorbidity; agree the plan and expected vascular risk with the surgical team. Partial bowel obstruction (10–15%) means aspiration risk; hydronephrosis (10–15%) may affect renal function. Large masses can splint the diaphragm and cause hypoxemia; check prior chemotherapy toxicity. Tests: CBC with platelets, electrolytes, BUN and creatinine, PT/PTT, ECG; CXR or ABG as indicated; type and cross. Midazolam 1–2 mg IV and sodium citrate 30 mL PO 10 min before induction; acetaminophen 1000 mg PO; discuss a thoracic epidural.",
    room: "Standard monitors, urine output and arterial line; central line, PA catheter or TEE by patient status. Two 14–16 G IVs, warmed balanced salt solution 10–15 mL/kg/h as Jaffe 7.3 suggests for intestinal and peritoneal cases (titrate to goal-directed measures), fluid warmer and rapid infuser; blood available before incision. Forced-air warming and a warm room.",
    airway:
      "General anesthesia with tracheal intubation, epidural placed before induction if planned. Rapid-sequence induction with cricoid pressure if there is obstruction; restore volume first in a hypovolemic patient and titrate the induction dose.",
    maintenance:
      "Balanced anesthesia with relaxation guided by the nerve stimulator; gastric tube. Epidural: 2% lidocaine with 1:200,000 epinephrine 5–15 mL, then 3–5 mL every 60 min (or 2% lidocaine or 0.25% bupivacaine at 3–5 mL/h); give an epidural opioid load (hydromorphone 0.5–1.0 mg) at least 1 h before the end; be ready for hypotension. Without an epidural, use the multimodal options in the laparotomy setup. Give platelets, FFP and cryoprecipitate by laboratory tests (platelet count, PT, PTT, DIC screen, TEG). Avoid high FiO₂ after bleomycin.",
    positioning:
      "Supine with arms out on padded boards. Check and pad pressure points and protect the eyes; keep the patient covered and the forced-air warmer on, as an open abdomen loses heat quickly.",
    concerns:
      "Major vascular injury with sudden hemorrhage; large fluid shifts; hypothermia; ureteral injury. Mortality 1–3%; respiratory problems 5–10%, wound infection 2–4%, hemorrhage 1–3%.",
    postop:
      "Extubate only if stable, warm, cooperative and fully reversed; otherwise ventilate in the ICU. Lung function (vital capacity, FRC) can stay low for a week. Epidural or PCA with acetaminophen, NSAID and gabapentin; early feeding, Foley removal and mobilization; DVT prophylaxis. CBC, electrolytes and glucose; CXR if a central line was placed.",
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
    procedure:
      "Open drainage when interventional radiology (which treats about 85%) cannot: posterior or anterior extraperitoneal, or transpleural, depending on the space (right or left subphrenic, subhepatic, lesser sac, bare area of the liver); loculations are broken up, the cavity irrigated, cultured and drained. 1–1.5 h; blood loss 50–100 mL (percutaneous 10–25 mL); piperacillin-tazobactam 3.375 g every 6 h; heparin 5000 units subcutaneously. Pain score 7–9 (percutaneous 4–5).",
    preop:
      "Most follow surgery (70–80%), peritonitis (25–30%) or trauma; often septic. Look for hypovolemia (hypotension, tachycardia) and replace volume before induction; electrolyte disturbance, malnutrition and renal insufficiency are common. Splinting and pain lower FRC and cause hypoxemia. Tests: CBC with platelets, electrolytes, BUN and creatinine, PT/PTT, ECG; CXR and ABG as indicated. Midazolam 1–2 mg IV and sodium citrate 30 mL PO 10 min before induction; acetaminophen 1000 mg PO.",
    room: "Standard monitors and urine output; one or two 14–16 G IVs, warmed fluids; type and screen. Arterial line and central access if septic or unstable; vasopressors available. Forced-air warming. Positioning supports for lateral decubitus.",
    airway:
      "General anesthesia with tracheal intubation. Consider rapid-sequence induction with cricoid pressure (abdominal pathology means aspiration risk); restore intravascular volume first and titrate the induction dose.",
    maintenance:
      "Balanced anesthesia with relaxation by nerve stimulator; gastric tube. Septic shock may need aggressive hemodynamic support, guided by a PA catheter or TEE in the unstable patient. Epidural: 2% lidocaine with 1:200,000 epinephrine 5–15 mL, then 3–5 mL every 60 min (or 2% lidocaine or 0.25% bupivacaine at 3–5 mL/h); give an epidural opioid load (hydromorphone 0.5–1.0 mg) at least 1 h before the end; be ready for hypotension. Blood products by laboratory tests. PONV prophylaxis with dexamethasone and ondansetron.",
    positioning:
      "Supine or lateral decubitus, right or left, depending on which space is drained and the approach. Check and pad pressure points and protect the eyes.",
    concerns:
      "Sepsis and septic shock needing hemodynamic support. Mortality under 5%; inadequate drainage 5–10%, pulmonary complications 5–10%, bowel perforation under 2%.",
    postop:
      "Keep drains patent. Extubate only if stable, warm, cooperative and fully reversed; otherwise ICU ventilation. Epidural or PCA with multimodal analgesia; early feeding and mobilization; DVT prophylaxis. CBC, electrolytes and glucose; CXR if a central line was placed.",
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
    procedure:
      "Anterior repair (mesh or plug, or tissue repairs such as Bassini or Shouldice) for primary direct or indirect hernia; posterior preperitoneal repair for femoral, recurrent, incarcerated or strangulated hernias; laparoscopic repair for recurrent or bilateral hernias (see that setup). The surgeon protects the nerves, cord and testicular blood supply. 1–1.5 h; blood loss 25–50 mL; cefazolin 2 g IV. PACU then home or ward. Pain score 4–5.",
    preop:
      "Look for what raised abdominal pressure (chronic cough, bladder outlet obstruction, constipation, pregnancy, vomiting, high BMI, heavy effort) and treat it before surgery to lower recurrence. Pain over the hernia; examine the back if neuraxial anesthesia is planned and check coagulation if indicated. Incarceration or strangulation means emergency surgery with fluid and electrolyte problems. Standard premedication if needed; acetaminophen 1000 mg PO; aprepitant 40 mg PO with a history of severe PONV.",
    room: "Standard monitors; one 16–18 G IV; balanced salt solution 2–4 mL/kg/h; minimal blood loss. Expect vagal bradycardia from traction. Supplies for spinal or epidural if chosen.",
    airway:
      "General, neuraxial, or local with IV sedation all suit an uncomplicated hernia. Spinal (sitting or lateral, operative side down) for a T4–T6 level: hyperbaric bupivacaine 0.75% in 8.25% dextrose 10–15 mg or tetracaine 0.5% in 5% dextrose 12–16 mg, ± fentanyl 10–20 mcg and/or morphine 100–200 mcg. Epidural: test dose 3 mL of 1.5% lidocaine with 1:200,000 epinephrine, then 2% lidocaine or 0.5% bupivacaine or ropivacaine 5–7 mL at a time, about 20 mL in total. Local: field block plus ilioinguinal and iliohypogastric blocks with 0.5% bupivacaine and 1:200,000 epinephrine, often by the surgeon, needing a gentle technique. General: an LMA suits an uncomplicated chronic hernia; obstruction, incarceration or strangulation need rapid-sequence induction and a tube.",
    maintenance:
      "Standard maintenance; relaxant if the surgeon needs it for the repair. Bowel or sac traction can cause marked bradycardia and hypotension (vagal reflex). Emergence: consider deep extubation so the patient does not cough and strain against the repair, but not after rapid-sequence induction or awake intubation. Discuss surgeon infiltration or a TAP block; PONV prophylaxis with dexamethasone and ondansetron.",
    positioning:
      "Supine for the repair. For a spinal, sitting or lateral decubitus with the operative side down. Check and pad pressure points and protect the eyes.",
    concerns:
      "Mortality 3 per 100,000; wound abscess under 3%, hematoma under 2%. Incarcerated or strangulated hernia: full stomach, fluid and electrolyte loss, possible bowel resection.",
    postop:
      "Urinary retention is common after neuraxial anesthesia and may need catheterization; post-dural puncture headache after neuraxial; coughing or straining can disrupt the repair. Field block or regional anesthesia usually covers pain; then oral acetaminophen alone or with codeine or oxycodone. PONV protocol; early feeding and mobilization.",
    sources: ["jaffe6-7.9"],
    related: [
      "setup-lap-inguinal-hernia",
      "setup-femoral-hernia",
      "neuraxial-dose",
      "block-tap",
    ],
  },
  {
    id: "setup-femoral-hernia",
    title: "Femoral hernia repair: case setup",
    aliases: ["femoral herniorrhaphy", "McVay repair", "femoral hernia"],
    summary:
      "Higher strangulation risk: if it will not reduce, plan rapid-sequence induction.",
    jaffeSection: "7.9",
    procedure:
      "The sac is found leaving the preperitoneal space through the femoral canal; if it cannot be reduced, strangulation is assumed until shown otherwise, the sac is opened above the canal to control the bowel, and ischemic bowel is resected. Repair sews the iliopubic tract to Cooper ligament without narrowing the femoral vein (McVay). 1–1.5 h; blood loss 25–50 mL; cefazolin 2 g IV. Pain score 5–6. Women are affected 4:1; 1.5% of groin hernias.",
    preop:
      "Look for what raised abdominal pressure (chronic cough, bladder outlet obstruction, constipation, pregnancy, vomiting, high BMI, heavy effort) and treat it before surgery to lower recurrence. Pain over the hernia; examine the back if neuraxial anesthesia is planned and check coagulation if indicated. Incarceration or strangulation means emergency surgery with fluid and electrolyte problems. Standard premedication if needed; acetaminophen 1000 mg PO; aprepitant 40 mg PO with a history of severe PONV.",
    room: "Standard monitors; one 16–18 G IV; balanced salt solution 2–4 mL/kg/h; minimal blood loss. Expect vagal bradycardia from traction. Supplies for spinal or epidural if chosen.",
    airway:
      "General, neuraxial, or local with IV sedation all suit an uncomplicated hernia. Spinal (sitting or lateral, operative side down) for a T4–T6 level: hyperbaric bupivacaine 0.75% in 8.25% dextrose 10–15 mg or tetracaine 0.5% in 5% dextrose 12–16 mg, ± fentanyl 10–20 mcg and/or morphine 100–200 mcg. Epidural: test dose 3 mL of 1.5% lidocaine with 1:200,000 epinephrine, then 2% lidocaine or 0.5% bupivacaine or ropivacaine 5–7 mL at a time, about 20 mL in total. Local: field block plus ilioinguinal and iliohypogastric blocks with 0.5% bupivacaine and 1:200,000 epinephrine, often by the surgeon, needing a gentle technique. General: an LMA suits an uncomplicated chronic hernia; obstruction, incarceration or strangulation need rapid-sequence induction and a tube.",
    maintenance:
      "Standard maintenance; relaxant if the surgeon needs it for the repair. Bowel or sac traction can cause marked bradycardia and hypotension (vagal reflex). Emergence: consider deep extubation so the patient does not cough and strain against the repair, but not after rapid-sequence induction or awake intubation. Discuss surgeon infiltration or a TAP block; PONV prophylaxis with dexamethasone and ondansetron.",
    positioning:
      "Supine for the repair. For a spinal, sitting or lateral decubitus with the operative side down. Check and pad pressure points and protect the eyes.",
    concerns:
      "Mortality under 1%, 6–20% if strangulated; recurrence 6%. Strangulation brings bowel resection, fluid loss and aspiration risk.",
    postop:
      "Urinary retention is common after neuraxial anesthesia and may need catheterization; post-dural puncture headache after neuraxial; coughing or straining can disrupt the repair. Field block or regional anesthesia usually covers pain; then oral acetaminophen alone or with codeine or oxycodone. PONV protocol; early feeding and mobilization.",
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
    procedure:
      "Dissection to the defect, excision of the redundant sac and freeing of the fascia; primary closure if possible, reinforced with onlay, inlay or retromuscular mesh, or laparoscopic mesh tacking. 1–2 h; blood loss 100–200 mL; cefoxitin 2 g IV; heparin 5000 units subcutaneously; retention sutures. Pain score 5–6. Occurs after 3–5% of midline incisions; obesity and malnutrition are common.",
    preop:
      "Look for what raised abdominal pressure (chronic cough, bladder outlet obstruction, constipation, pregnancy, vomiting, high BMI, heavy effort) and treat it before surgery to lower recurrence. Pain over the hernia; examine the back if neuraxial anesthesia is planned and check coagulation if indicated. Incarceration or strangulation means emergency surgery with fluid and electrolyte problems. Standard premedication if needed; acetaminophen 1000 mg PO; aprepitant 40 mg PO with a history of severe PONV.",
    room: "Standard monitors; one 16–18 G IV; balanced salt solution 2–4 mL/kg/h guided by goal-directed measures. Expect vagal bradycardia from traction. Epidural supplies for a large hernia.",
    airway:
      "General anesthesia with tracheal intubation for most, especially large hernias, with an epidural for postoperative analgesia when the hernia is unusually large (see the laparotomy setup). Rapid-sequence induction if there is obstruction or incarceration.",
    maintenance:
      "Standard maintenance with profound relaxation as the surgeon needs for closure. Traction can cause vagal bradycardia and hypotension. Consider deep extubation to avoid coughing and straining, except after rapid-sequence induction or awake intubation. Surgeon infiltration or a TAP block; PONV prophylaxis with dexamethasone and ondansetron.",
    positioning:
      "Supine with arms out on padded boards. Check and pad pressure points and protect the eyes; keep the patient warm and covered.",
    concerns:
      "Mortality under 1%; ileus 5–10%, respiratory complications 5–10%, wound infection 1–2%. Raised abdominal pressure (high BMI, chronic cough, straining) should be controlled to lower recurrence.",
    postop:
      "± NG decompression; abdominal binder; PACU then ward. Coughing or straining can disrupt the repair. Epidural or PCA for large repairs, otherwise oral acetaminophen with codeine or oxycodone; PONV protocol; early feeding and mobilization; DVT prophylaxis.",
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
    procedure:
      "Major fascial dehiscence (often with extruded bowel; the first sign is serosanguineous wound drainage) is closed with careful fascial sutures and retention sutures; minor ones are treated with dressings and a binder. 1–2 h; blood loss 50–100 mL; adequate muscle relaxation is essential; cefoxitin 2 g IV; heparin 5000 units subcutaneously. Pain score 4–5.",
    preop:
      "Ages 25–90. Causes: wound infection, coughing, distension, weak tissue, poor nutrition, hematoma, ischemia. Malnutrition (25–30%), ascites (20–25%), hypoproteinemia (20%), anemia (5–10%). Check volume status, electrolytes (vomiting, NG losses), renal function, CBC and coagulation; ileus or vomiting means full-stomach precautions. Standard premedication if needed; aprepitant 40 mg PO with a history of severe PONV.",
    room: "Standard monitors; one 16–18 G IV; balanced salt solution guided by goal-directed measures; type and screen. Expect vagal bradycardia from traction on exposed bowel. Forced-air warming.",
    airway:
      "General anesthesia with tracheal intubation; rapid-sequence induction if there is ileus, vomiting or obstruction. Consider an epidural (see the laparotomy setup) for postoperative analgesia if coagulation allows.",
    maintenance:
      "Standard maintenance with profound neuromuscular blockade for fascial closure. Traction on exposed bowel can cause vagal bradycardia and hypotension. Emergence without coughing or straining (deep extubation only if no aspiration risk). Surgeon infiltration or TAP block; PONV prophylaxis with dexamethasone and ondansetron.",
    positioning:
      "Supine with arms out on padded boards. Check and pad pressure points and protect the eyes; keep the patient covered and the forced-air warmer on.",
    concerns:
      "Mortality 5–10%; recurrent incisional hernia 5–10%, wound infection under 5%, wound ischemia 1–2%. Full-stomach risk with ileus or vomiting.",
    postop:
      "Abdominal binder to take tension off the suture line; PACU then ward. Coughing and straining can cause a repeat dehiscence. Epidural or PCA with multimodal analgesia; early mobilization; DVT prophylaxis.",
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
    procedure:
      "A 3-way Foley is placed after induction; the graft goes in the extraperitoneal iliac fossa through a lower-quadrant curvilinear incision: renal vein to external iliac vein, then renal artery to external iliac artery (iliac vein and artery clamped in turn), then ureter to bladder over a stent; native kidneys stay. The patient should be euvolemic at unclamping, when mannitol 12.5–25 g and furosemide 40–80 mg may be given; immunosuppression (steroid, antilymphocyte preparation) goes in before reperfusion. 1.5–3 h; blood loss 100–200 mL; deceased donor: piperacillin-tazobactam 3.375 g IV within 1 h of incision; living donor: cefazolin 2–3 g IV 1 h before. Pain score 5.",
    preop:
      "ESRD on dialysis, often with diabetes, hypertension and CAD; two groups: young and relatively well, or older and chronically ill. Look for pleural effusions, pericarditis or effusion, CHF and dysrhythmias (worse if under-dialyzed), autonomic neuropathy (orthostasis, silent MI, gastroparesis). After dialysis aim for K⁺ 4–5 mEq/L, BUN under 60 mg/dL and creatinine under 10 mg/dL; compare weights before and after dialysis (a loss over 2 kg is significant, as hypovolemia is likely). Acidosis, low calcium and high magnesium may need correction. Severe hyperkalemia: 50 mL of 50% glucose with 10 units regular insulin and 50 mEq sodium bicarbonate IV, plus inhaled albuterol 5–10 puffs. Anemia is common and usually left; platelet dysfunction and low platelets prolong bleeding time. Tests: ECG, creatinine, BUN, electrolytes, Hct, PT, PTT, platelets, liver screen; echo or stress testing as indicated. Gastroparesis: full-stomach precautions, ranitidine 50 mg and metoclopramide 10 mg IV 60 min before. Midazolam 1–2 mg IV; acetaminophen 1000 mg PO; aprepitant 40 mg PO with a history of severe PONV.",
    room: "Standard monitors, arterial line (not on the fistula side; the axillary artery is an alternative) and central line: CVP is essential, PA catheter only for severe cardiac disease; pulse pressure or stroke volume variation can be used instead. One 14–16 G IV; warmed potassium-free or balanced fluids (Jaffe notes balanced crystalloids with K⁺ are acceptable and preserve acid-base better than saline). Nerve stimulator. Hct, K⁺ and glucose checks.",
    airway:
      "General anesthesia with rapid-sequence induction: succinylcholine 1 mg/kg if K⁺ is under 5.5 mEq/L, otherwise rocuronium 1.2 mg/kg or cisatracurium 0.2–0.5 mg/kg; fentanyl 2–5 mcg/kg to blunt the response to laryngoscopy. Spinal, epidural or combined spinal-epidural is possible for kidney transplant if coagulation and platelet function are acceptable, but the hypotension it causes after reperfusion limits it.",
    maintenance:
      "Volatile agent with cisatracurium or rocuronium by nerve stimulator; expect prolonged drug effects, avoid drugs mainly excreted by the kidney and avoid meperidine (normeperidine CNS toxicity). Fluids to CVP 10–15 mm Hg, especially after reperfusion, to keep renal blood flow; mannitol 0.25–1 g/kg, furosemide 5–20 mg and norepinephrine may be used; empiric dopamine is no longer recommended. Avoid hypotension after the graft is in.",
    positioning:
      "Supine (heels cushioned for kidney-pancreas). Pad the arm with the AV fistula or shunt, keep the cuff and lines off it, and document its bruit every 15 min, as pressure can thrombose it. Check and pad pressure points and protect the eyes.",
    concerns:
      "Bucking or coughing at any time after implantation, including emergence, can disrupt the vascular anastomoses and need urgent repair. Hemorrhage, low urine output, hyperkalemia. Mortality 1–2%; other infections 15–40%, lymph or serous leak 3–5% (living donor 1–2%), postoperative bleeding 3–5%, MI 2–3%, ureteral leak or stenosis 2–3%, arterial or venous thrombosis 1–2% each.",
    postop:
      "Usually extubated in the OR once airway reflexes return; reverse fully (sugammadex is an option, but the complex is renally cleared, which matters if anuric; dialysis removes it). Replace urine output mL for mL; dialysis may be needed with delayed graft function (more likely after long cold storage). Fluid overload, femoral neuropathy, electrolyte problems. PCA or epidural, expecting prolonged opioid effect; emphasize acetaminophen and avoid hypotension. Tests: Hct, electrolytes, creatinine, BUN.",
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
    procedure:
      "For type 1 diabetes with ESRD (also pancreas after kidney, or pancreas alone for brittle diabetes). The pancreas goes in the right iliac fossa (portal vein to external iliac vein, donor Y-graft to the iliac artery, duodenum drained to bowel or bladder) and the kidney in the left, through a lower midline or two lower-quadrant incisions; poorly controlled mesenteric graft vessels can bleed a lot. Immunosuppression before reperfusion: methylprednisolone 125–250 mg and an antilymphocyte preparation; mannitol 0.25–0.5 g/kg on unclamping. 4–6 h; blood loss 250–500 mL; piperacillin-tazobactam 3.375 g IV every 6 h for 5 days and fluconazole 200–400 mg. Pain score 7.",
    preop:
      "ESRD on dialysis, often with diabetes, hypertension and CAD; two groups: young and relatively well, or older and chronically ill. Look for pleural effusions, pericarditis or effusion, CHF and dysrhythmias (worse if under-dialyzed), autonomic neuropathy (orthostasis, silent MI, gastroparesis). After dialysis aim for K⁺ 4–5 mEq/L, BUN under 60 mg/dL and creatinine under 10 mg/dL; compare weights before and after dialysis (a loss over 2 kg is significant, as hypovolemia is likely). Acidosis, low calcium and high magnesium may need correction. Severe hyperkalemia: 50 mL of 50% glucose with 10 units regular insulin and 50 mEq sodium bicarbonate IV, plus inhaled albuterol 5–10 puffs. Anemia is common and usually left; platelet dysfunction and low platelets prolong bleeding time. Tests: ECG, creatinine, BUN, electrolytes, Hct, PT, PTT, platelets, liver screen; echo or stress testing as indicated. Gastroparesis: full-stomach precautions, ranitidine 50 mg and metoclopramide 10 mg IV 60 min before. Midazolam 1–2 mg IV; acetaminophen 1000 mg PO; aprepitant 40 mg PO with a history of severe PONV. Pancreas candidates (ages 15–55) are severe diabetics: retinopathy, neuropathy (50%), CAD (25–50%), gastroparesis (25%) and stiff joint syndrome, which can make intubation difficult. Favor mild hyperglycemia over tight control; hold oral agents 12–24 h and reduce or hold insulin, using a sliding scale on the day.",
    room: "Standard monitors, arterial line and CVP (fistula side spared); NG tube, Foley. One or more 14–16 G IVs with warmed fluids. Glucose meter for checks every 30 min, then every 10 min for the first hour after reperfusion; insulin and dextrose available. Difficult airway equipment for stiff joints. ICU bed.",
    airway:
      "General anesthesia with rapid-sequence induction: succinylcholine 1 mg/kg if K⁺ is under 5.5 mEq/L, otherwise rocuronium 1.2 mg/kg or cisatracurium 0.2–0.5 mg/kg; fentanyl 2–5 mcg/kg to blunt the response to laryngoscopy. Spinal, epidural or combined spinal-epidural is possible for kidney transplant if coagulation and platelet function are acceptable, but the hypotension it causes after reperfusion limits it. Stiff joint syndrome: prepare for a difficult intubation.",
    maintenance:
      "As for kidney transplant (volatile, nerve-stimulator-guided relaxant, no meperidine, avoid renally excreted drugs, CVP 10–15 mm Hg). Glucose: keep under 300 mg/dL before reperfusion but do not correct to under 150 mg/dL; steroids will raise it. Reperfusion of the pancreas can cause reperfusion injury and instability.",
    positioning:
      "Supine (heels cushioned for kidney-pancreas). Pad the arm with the AV fistula or shunt, keep the cuff and lines off it, and document its bruit every 15 min, as pressure can thrombose it. Check and pad pressure points and protect the eyes.",
    concerns:
      "Bleeding from the pancreatic graft; dynamic swings in glucose; sudden cardiac arrest from autonomic neuropathy has been reported after pancreas transplant. Mortality 2%; graft thrombosis 5–10%, postoperative bleeding 5–10%, wound infection 2–6%, pancreatitis 2–4%, anastomotic leak 1%.",
    postop:
      "ICU for 1–2 days with hourly glucose: it should fall about 50 mg/dL per hour and stay under 200 mg/dL. A rise in amylase and glucose may mean graft failure. Extubate once reflexes return and reversal is complete. PCA or epidural with acetaminophen, avoiding hypotension; PONV prophylaxis (dexamethasone, ondansetron); DVT prophylaxis.",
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
    procedure:
      "Laparoscopic (usually hand-assisted, left kidney preferred for its longer vein) in over 75% of US donations: lateral decubitus on a beanbag with kidney rest; pneumoperitoneum kept under 15 mm Hg to protect renal perfusion; the patient is fully heparinized before the vessels are stapled and protamine reverses it after. Open: flank incision below the 12th rib, sometimes resecting it; heparin 75 U/kg in some centres. Furosemide and/or mannitol before the artery is clamped. Laparoscopic 2.5–4.5 h, minimal blood loss; open 2–2.5 h, about 100 mL; cefazolin 2–3 g IV. Pain score 3–5 laparoscopic, 7 open.",
    preop:
      "Donors must be healthy with normal function in both kidneys (diabetes, HIV, liver disease and cancer exclude donation); check for hypertension and CAD. Tests: creatinine and creatinine clearance, imaging as arranged. Good hydration matters, often IV fluid from the night before. Donors are making a great sacrifice and deserve special care. Midazolam 1–2 mg IV; acetaminophen 1000 mg PO; aprepitant 40 mg PO with a history of severe PONV.",
    room: "Standard monitors; CVP or arterial line rarely needed. Two 16–18 G IVs, warmed fluids; target urine output at least 1.5 mL/kg/h. Mannitol 0.25–1 g/kg when the kidney is handled and if urine output falls. Heparin and protamine ready. Beanbag, kidney rest, SCDs.",
    airway:
      "General anesthesia with standard induction and tracheal intubation; secure the tube well, as it can dislodge when turning from supine to flank. Epidural for an open nephrectomy if wanted; not needed for most laparoscopic ones.",
    maintenance:
      "Standard maintenance avoiding long-acting renally excreted drugs; ventilate to normocapnia (hypocapnia may constrict the renal artery). Vigorous hydration; dopamine infusion may be considered to support blood pressure, limiting direct vasoconstrictors. An epidural helps pain but avoid hypotension. Severe hemorrhage is possible because vessels are divided close to the aorta and IVC; pneumothorax is possible, especially with 12th rib resection.",
    positioning:
      "Lateral decubitus over a cushioned beanbag with the kidney rest raised slightly; pillows and an axillary roll prevent compression injury; check and pad pressure points and protect the eyes. The table is flexed, then straightened for closure.",
    concerns:
      "Mortality under 0.1%. Laparoscopic: ileus 2–5%, urinary retention 2–5%, wound infection 1–2%, bleeding 0.1–0.5%. Open: ileus 5–10%, urinary retention 5–10%, pneumothorax 1%.",
    postop:
      "Routine extubation in the OR; PACU then ward. PCA or epidural opioid (avoid hypotension) with acetaminophen and NSAIDs; PONV prophylaxis with dexamethasone and ondansetron. Watch for pneumothorax, bleeding, ileus and electrolyte problems. Tests: CXR, Hct, electrolytes, BUN and creatinine.",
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
    procedure:
      "Removal of a failed kidney graft through the original incision: early (first month) for primary nonfunction, vascular thrombosis or refractory rejection, extracapsular; late for irreversible rejection, infection or hypertension, often intracapsular with a clamp high on the hilum because adhesions are dense; the swollen graft can fracture and bleed heavily, so this step is done fast. 1–2.5 h; blood loss 200–1000 mL; cefazolin 2–3 g IV. Pain score 5.",
    preop:
      "Most have returned to dialysis and immunosuppression has been stopped; same comorbidities as transplant candidates (CAD 40%, hypertension, neuropathy, hyperparathyroidism). Check timing of dialysis, K⁺, volume status, Hct and coagulation; give a stress dose of steroids if on chronic steroids. Gastroparesis: full-stomach precautions. Blood cross-matched. Midazolam 1–2 mg IV; acetaminophen 1000 mg PO.",
    room: "Standard monitors; large-bore IV access for resuscitation; packed red cells available. Arterial line if comorbidity or expected bleeding warrants it (not on the fistula side). Warmed fluids. Pad and protect the AV fistula or shunt.",
    airway:
      "General anesthesia with tracheal intubation; rapid sequence if gastroparesis or full stomach; succinylcholine only if K⁺ is under 5.5 mEq/L, otherwise rocuronium or cisatracurium. Avoid drugs mainly cleared by the kidney.",
    maintenance:
      "Standard maintenance with nerve-stimulator-guided relaxant; avoid renally excreted drugs and meperidine. Be ready for sudden heavy bleeding during the intracapsular dissection; give blood to losses. After the hilum is clamped the surgeon confirms distal pulses.",
    positioning:
      "Supine. Pad the arm with the AV fistula or shunt and keep the cuff and lines off it; check its bruit. Check and pad pressure points and protect the eyes.",
    concerns:
      "Exsanguinating hemorrhage under 1%; iliac vessel injury; hyperkalemia. Mortality 1–3%; overall morbidity 3–5%, wound infection 3–5%, abscess 1–2%.",
    postop:
      "PCA for pain, then PACU and ward. Watch Hct, K⁺ and the AV fistula. PONV prophylaxis with dexamethasone and ondansetron.",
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
    procedure:
      "Hepatectomy (can be bloody with portal hypertension, coagulopathy or prior upper abdominal surgery), anhepatic phase (implantation, with caval cross-clamping, venovenous bypass or the piggyback technique that leaves the cava in place), then reperfusion, hepatic artery and bile duct reconstruction. Bilateral subcostal incision with midline extension. 4–12 h; average blood loss 6 units (range 0–100 units); third-generation cephalosporin (e.g., cefotaxime 1 g every 3 h) or a broad-spectrum penicillin before incision; methylprednisolone 250–1000 mg before reperfusion. Pain score 7–8.",
    preop:
      "Often multiorgan failure. Hypoxemia (ascites, effusions, hepatopulmonary syndrome) with respiratory alkalosis; hyperdynamic circulation (high CO, low SVR poorly responsive to α-agonists), possible cirrhotic or alcoholic cardiomyopathy, pericardial effusion, portopulmonary hypertension (very high risk); stress echo, then catheterization if abnormal. Encephalopathy; in fulminant failure raised ICP causes 40% of deaths (ICP monitoring). Hepatorenal syndrome, hyponatremia, possible hypokalemia; consider preoperative dialysis and intraoperative CVVH. Coagulopathy (all factors but VIII low), low platelets, fibrinolysis, low-grade DIC. Increased sensitivity to most drugs. Slow gastric emptying: H2 blocker and full-stomach precautions; avoid IM injections; little or no premedication. Tests: ABG, CXR, ECG, echo, bilirubin, PT, PTT, platelets, fibrinogen, FSP, TEG, ammonia, albumin, electrolytes, glucose, creatinine.",
    room: "Two 10 Fr rapid-infusion lines (right antecubital, left IJ or EJ; right IJ kept for bypass), rapid-infusion system able to give 1.5 L/min, cell salvage (stop before biliary reconstruction and with cancer, hepatitis B or SBP). Radial arterial line for sampling and often a femoral arterial line; PA catheter with SvO₂ (placed with ultrasound); TEE with care (varices); 5-lead ECG; bladder temperature. Blood ready: about 20 units PRBC, 20 units FFP, 2 units platelets. Plasma-Lyte A or Normosol preferred over saline or LR. Warming blanket, humidified gases, plastic wraps. Anesthesia technologist and lab runner; notify lab and blood bank.",
    airway:
      "Rapid-sequence induction with cricoid pressure: fentanyl 2–5 mcg/kg just before, etomidate 0.3 mg/kg and succinylcholine 1–2 mg/kg. No nitrous oxide (bowel distension, air embolism).",
    maintenance:
      "Fentanyl 10–50 mcg/kg with a volatile agent and a benzodiazepine for amnesia when the volatile must be off; FiO₂ above 0.5, PaCO₂ about 35 mm Hg, ± PEEP 5 cm H₂O; relaxant maintained. Preanhepatic: replace blood with PRBC and FFP, cryoprecipitate and platelets as needed but avoid hypercoagulability before unheparinized bypass; calcium for citrate (about 500 mg per 1000 mL of products); treat hyperkalemia; base deficit over 5 mEq/L with bicarbonate or THAM (mL of 0.3 M THAM = lean body weight in kg × base deficit); avoid α-agonists. Bypass flow at least 1 L/min. Anhepatic: keep volume without overload. Before unclamping: pH and ionized calcium normal, K⁺ under 4.5 mEq/L, CaCl₂, bicarbonate and epinephrine ready. Reperfusion syndrome: bradycardia and hypotension (30% have MAP under 70% of baseline), conduction block, high right-sided pressures; give epinephrine 10 mcg increments, CaCl₂ and bicarbonate; avoid high venous pressure (graft congestion). After the arterial anastomosis keep MAP above 65 mm Hg. TEG-guided therapy (Jaffe Table 7.12-3): FFP 2 U for R over 15 min, platelets 10 U for MA under 40 mm, cryoprecipitate 6–12 U for α under 40° with normal MA, aminocaproic acid 1 g for severe fibrinolysis, protamine 50 mg for heparin effect.",
    positioning:
      "Supine with arms tucked (left arm and groin out if bypass is planned); very well padded table and arm boards, head on foam, pad retractor posts where they meet the arms and the radial nerve. Wrap head, arms and legs in plastic; drapes that keep the patient out of pooled fluid. Protect the eyes.",
    concerns:
      "Massive hemorrhage, coagulopathy and fibrinolysis, hyperkalemic arrest at reperfusion, air or thromboembolism (caval unclamping, bypass), right heart failure, metabolic acidosis, hypothermia. Mortality 3% at 1 year; infection 20–50%, biliary stricture or leak 5–15%, retransplantation 6–14%, primary nonfunction 2–5%, hepatic artery thrombosis 0–6%, portal vein thrombosis 1–4%.",
    postop:
      "Stay intubated; ICU for 1–2 days, ventilated until stable. Serial LFTs, PT, ammonia, lactate, TEG and bile output: lactate should clear and PT improve; metabolic alkalosis often follows. Graft failure shows as rising LFTs, lactic acidosis, coagulopathy, hypoglycemia and poor bile. Hypertension, hypokalemia, low calcium, high sodium. Fentanyl analgesia, peptic ulcer prophylaxis, immunosuppression and infection control.",
    sources: ["jaffe6-7.12"],
    related: [
      "massive-transfusion",
      "mtp-tally",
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
    procedure:
      "Right or left lobectomy (about 60% or 40% of the liver; left lateral segment about 25% for a child) through a midline incision with subcostal extension, after intraoperative ultrasound and cholangiogram (cholecystectomy included). Unlike tumor resection, inflow is not tied before parenchymal transection, so bleeding can be significant; mobilizing the lobe off the vena cava can drop blood pressure. Heparin 80–100 U/kg before the vessels are divided. 3–5 h; blood loss 250–500 mL; ampicillin 1 g and ceftriaxone 1 g IV. The donor operation starts first. Pain score 7–9.",
    preop:
      "Fully screened healthy donors (ages 18–55); diabetes, hypertension or organ disease excludes donation. Possible preoperative autologous donation of 1–2 units, and acute normovolemic hemodilution (1 unit of whole blood removed) if Hct is 40% or more. Discuss an epidural (usually placed before induction) or TAP blocks. Type and cross 2–4 units. Midazolam 1–2 mg IV; aprepitant 40–80 mg PO with a history of severe PONV. Jaffe's hepatic section notes DVT prophylaxis often starts with LMWH 2–12 h before surgery.",
    room: "Standard monitors, urine output, arterial line and CVP; two 14–16 G IVs, fluid warmer, humidified gases, rapid-infusion system and cell salvage. At least 2 units PRBC ahead. Phenylephrine and epinephrine infusions ready. Forced-air warmer.",
    airway:
      "General anesthesia with tracheal intubation and standard induction after restoring intravascular volume; the epidural, if chosen, is usually placed before induction. Jaffe reserves rapid-sequence induction in hepatic surgery for trauma or ascites.",
    maintenance:
      "Standard maintenance. Low CVP (under 5 mm Hg) reduces hepatic venous congestion and bleeding but raises the risk of renal injury; euvolemia (CVP 7–10 mm Hg) bleeds more. Expect hypotension while the lobe is lifted off the vena cava. After major resection cardiac output and heart rate rise and SVR falls. Give heparin 80–100 U/kg when the surgeon asks.",
    positioning:
      "Supine with arms tucked; pad pressure points carefully for a 3–5 h case and protect the eyes; keep the patient warm with forced air.",
    concerns:
      "Hemorrhage from the cut surface or vena cava; postoperative liver dysfunction from loss of liver mass. 34 donor deaths reported worldwide in about 11,553 donor operations (to August 2010); infection 15%, biliary leak 8%, reoperation 3–5%, acute hepatic failure under 0.1%.",
    postop:
      "ICU overnight or surgical floor; stay 5–7 days. Watch liver function, glucose (hypoglycemia), electrolytes, bleeding; over 90% of hepatic resection patients have some respiratory complication. Epidural or PCA with TAP blocks and nonopioids; IV acetaminophen only as liver function allows. PONV prophylaxis with dexamethasone and ondansetron.",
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
    procedure:
      "Sternotomy and laparotomy from sternal notch to pubis; aorta and IVC dissected first so a flush line can go in fast if the donor arrests; liver, pancreas (Betadine/amphotericin B through the NG tube), heart, lungs and kidneys mobilized; heparin 30,000 U (300 U/kg) just before the supraceliac aortic cross-clamp and cold flush. About 4 h (rapid-flush technique 1.5 h); blood loss about 200 mL; ampicillin 1 g and ceftriaxone 1 g IV. Anesthetic care ends at aortic cross-clamp (for lung donors, at extubation). In donation after circulatory death, withdrawal of support is run by a separate team and the procurement starts after death is declared.",
    preop:
      "Verify documented brain death (by physicians outside the procurement), the death certificate and family consent. Expect hypotension (neurogenic shock, hypovolemia from diabetes insipidus, osmotic diuresis or bleeding), early catecholamine storm, dysrhythmias, atropine-resistant bradycardia, diabetes insipidus, hypothermia and coagulopathy. Goals: MAP over 70 mm Hg, SBP over 100 mm Hg, CVP 4–8 cm H₂O, PCWP 12 mm Hg or less, urine output over 1 mL/kg/h, Hct over 30% (Hgb over 7–8 g/dL). Ventilation: tidal volume 8–10 mL/kg, PaCO₂ 30–35, pH 7.35–7.45, PaO₂ 75–150 mm Hg, PEEP 3–5 (not over 7.5) cm H₂O, PIP under 30; lung-protective 6–8 mL/kg with PEEP 8–10 may be considered for lung donors, and FiO₂ stays under 40% if lungs are procured. Confirm tube position. Tests: frequent ABG, electrolytes and osmolality, Hgb, PT, PTT, platelets, echo.",
    room: "Arterial line, CVP, urine output; one or two 14–16 G IVs; balanced salt solution 2–4 mL/kg/h plus colloid and PRBC for third-space losses. Inotropes and pressors running or ready (dopamine 2–10 mcg/kg/min, then dobutamine 3–15 or epinephrine 0.1–1.0 mcg/kg/min, then norepinephrine); isoproterenol or pacing for bradycardia; SNP or esmolol for a hypertensive crisis. Warm room, forced air, warm fluids, heated humidified gases. Hourly ABG, Hgb, electrolytes and glucose (every 30–60 min for lung donors).",
    airway:
      "Already intubated. Ventilate as in the ICU; start FiO₂ 100% until the first ABG unless lungs are procured (then 40% or less). Give a long-acting neuromuscular blocker at the start, and more as needed, to stop spinal reflex movement and help retraction.",
    maintenance:
      "Reflex hypertension with surgical stimulation is common: wean pressors and use isoflurane, SNP or nitroglycerin. Volume first, then inotropes for hypotension. Oliguria: volume, dopamine 2–3 mcg/kg/min, then furosemide or mannitol with the transplant team. Diabetes insipidus: vasopressin or DDAVP to urine output under 1.5–3 mL/kg/h, stopped at least 1 h before cross-clamp. No dextrose solutions; no aminocaproic acid. PGE1 before cross-clamp causes profound hypotension. Methylprednisolone 30 mg/kg at least 2 h before retrieval. Deflate the lungs for sternotomy. If the donor arrests, give CPR and proceed quickly to cross-clamp and flush for the abdominal organs.",
    positioning:
      "Supine. Keep core temperature above 34–35 °C (bladder or esophageal probe): warm the room, use forced air, insulate exposed areas and warm all fluids and inspired gases.",
    concerns:
      "Hypotension, dysrhythmias, cardiac arrest, coagulopathy or DIC, hypothermia (below 32 °C: dysrhythmia, cold diuresis, pancreatitis), hyperglycemia, and ventilation problems during heart-lung dissection, which must be told to the team at once.",
    postop:
      "Stop monitoring and support at aortic cross-clamp; for lung or heart-lung procurement continue ventilation (about 4 breaths/min or as the team directs), suction, and extubate when asked, which ends anesthetic care. There is no recovery phase.",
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
    procedure:
      "Primary survey ABCDE with C-spine protection; eFAST, chest and pelvic films as adjuncts (eFAST misses retroperitoneal bleeding, bowel and diaphragm injury). Surgical airway: cricothyrotomy is preferred in adults: vertical skin incision over the membrane, transverse incision through it, then a 5–6 ETT or tracheostomy tube (a small ETT is often easier); convert to tracheostomy within 48–72 h. Percutaneous Seldinger kits are an alternative. Takes 2–5 min; minimal blood loss; antibiotics only for the primary injury. Tracheostomy when less urgent or with laryngeal injury.",
    preop:
      "Indications for a definitive airway: airway protection (obtundation, severe facial injury, bleeding or vomiting, neck or airway injury) or control of ventilation and oxygenation (apnea, distress, severe head injury, shock). Assume a full stomach and a cervical spine injury. Note maxillofacial, neck and laryngeal injuries. An airway placed in transport must be checked at once and changed to a definitive airway when appropriate.",
    room: "High-flow oxygen and pulse oximetry; suction; laryngoscopes plus video laryngoscopes, LMA and other adjuncts; fiberscope for the stable difficult airway. Cricothyrotomy kit open and within reach. At least three people for intubation with suspected C-spine injury. Jet ventilation set-up (14–16 G catheter) as a last resort.",
    airway:
      "Orotracheal intubation with rapid-sequence induction and cricoid pressure while an assistant holds manual in-line stabilization. Use jaw thrust without neck extension; avoid chin lift. Nasotracheal intubation only in spontaneously breathing patients (more vomiting; as low as 65% success in intoxicated patients) and never with unstable midface fractures, penetrating neck trauma or a large neck hematoma. Respiratory distress with severe facial or neck trauma, or an unstable C-spine, calls for a surgical airway.",
    maintenance:
      "After a failed intubation go to cricothyrotomy. If all else fails, jet ventilation through the cricothyroid membrane with a 14–16 G catheter on high-flow oxygen tubing with a side hole covered intermittently at about 1 s on, 4 s off, to allow CO₂ to escape until help arrives. Distal tracheal injury may need intubation through the wound and sternotomy or right thoracotomy.",
    positioning:
      "Supine with the head and neck neutral while an assistant holds manual in-line stabilization; jaw thrust without extending the neck. Check and pad pressure points and protect the eyes once the airway is secured.",
    concerns:
      "Failed intubation is a common source of legal claims, which suggests cricothyrotomy is underused. Cricothyrotomy causes more subglottic stricture and laryngeal damage than tracheostomy. Mortality follows the primary injury.",
    postop:
      "Mechanical ventilation; confirm tube position; convert a cricothyrotomy to tracheostomy within 48–72 h if the patient allows. Pain score 3.",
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
    procedure:
      "Tension pneumothorax is a clinical diagnosis: needle decompression with a 14–16 G catheter in the 2nd intercostal space, midclavicular line, then a tube. Simple pneumothorax: 20–22 Fr tube in the 4th space midaxillary or 5th anterior axillary line; hemothorax or tension: 28–36 Fr in the 5th space midaxillary line, through a 3 cm incision one space lower, tunnelled over the upper edge of the rib, directed posterior and superior, to 20 cm H₂O suction, ideally through an autotransfusion device. About 5 min; cefazolin 2 g IV. Pain score 5.",
    preop:
      "Penetrating chest injury: pneumothorax almost always, hemothorax in 80%; instability suggests a major vascular injury. Up to 40% of blood volume can collect in a hemothorax, and a supine film can miss 1 L. Small pneumothorax (under 10%) without compromise may be observed with a repeat film in 4–6 h; drain if over 10%, compromised, multiply injured or not monitorable (e.g., long transport). eFAST can find an anterior pneumothorax before, and sometimes better than, a supine film.",
    room: "Local anesthesia: a 20 mL syringe of 1% lidocaine also helps find the rib edge in obese patients. Chest tube tray, 20–22 and 28–36 Fr tubes, suction and collection system, autotransfusion device.",
    airway:
      "Usually done awake in the ED under local anesthesia while the airway team follows ATLS priorities; intubate for the usual indications (see the trauma airway setup).",
    maintenance:
      "After placement: repeat the chest exam and film; another tube if blood remains. Initial drainage over 1200–1500 mL, or 250 mL/h for 4 h, suggests the need for thoracotomy. Drain hemothoraces within 24–48 h to avoid clotted hemothorax and empyema.",
    positioning:
      "Supine with the arm on the injured side abducted 90°. In a multiply injured patient an upright film is usually impractical because the spine has not been cleared.",
    concerns:
      "Death rate in hospitalized patients: isolated chest injury 4–8%, one other system 10–15%, two or more over 35%. Retained or clotted hemothorax, empyema, lung abscess, lung contusion; intercostal vessel injury if the tube passes under the rib.",
    postop:
      "Remove after at least 48 h when there is no air leak and drainage is under 100–150 mL per 24 h. Analgesia for the tube site and rib fractures.",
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
    procedure:
      "Left anterolateral thoracotomy in the 5th space (extendable across the sternum): open the pericardium anterior to the phrenic nerve to relieve tamponade, control cardiac holes with a finger or an inflated Foley (which can also be used to infuse), suture before defibrillating a non-beating heart, two-hand internal massage and internal defibrillation, cross-clamp the hilum for air embolism (aspirate air from the LV apex), and clamp the descending aorta (an OG/NG tube helps feel the esophagus). About 10 min; blood loss 1–2 L; cefazolin 2 g IV.",
    preop:
      "Restricted mostly to patients with signs of life in the ED who then lose them, with massive left chest bleeding or tamponade. Survival up to 15% for penetrating cardiac injury with signs of life in the ED; under 1% after blunt trauma; almost no functional survival if the patient arrives without vital signs and reactive pupils.",
    room: "ED thoracotomy tray, internal defibrillator paddles, suction, Foley catheter, rapid-infusion device and O-negative blood.",
    airway:
      "Secure the airway first (rapid tracheal intubation with in-line stabilization if needed); place an OG or NG tube if possible. Patients are typically not anesthetized for this procedure.",
    maintenance:
      "Massive transfusion through the rapid infuser; internal defibrillation; aortic cross-clamping improves coronary perfusion when internal defibrillation fails. Survivors go to the OR for definitive repair (see the cardiac laceration and great-vessel setups).",
    positioning:
      "Supine with the entire chest prepped liberally; left anterolateral approach in the 5th intercostal space, extendable across the sternum into the right chest.",
    concerns:
      "Mortality: blunt trauma 98%, all penetrating chest injuries needing ED thoracotomy 85%, penetrating cardiac injury 50%. Arrhythmias and MI in survivors.",
    postop:
      "ICU after definitive repair in the OR. Pain score 10. Arrhythmias and acute MI are the listed complications in survivors.",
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
    procedure:
      "Penetration of the platysma; zones I (sternal notch to cricoid, high mortality), II (cricoid to mandible angle, easiest to explore) and III (to the skull base). Hard signs (airway compromise, shock, active bleeding, expanding hematoma, evolving stroke, extensive subcutaneous air) mean exploration; soft signs get CT and endoscopy. Incision along the anterior border of sternocleidomastoid; sternotomy or left anterior thoracotomy for zone I vessels. About 1 h; cefazolin 2 g IV (ampicillin 1 g and gentamicin 80 mg IV if pharynx or esophagus is injured). Pain score 4.",
    preop:
      "Extensive damage can hide behind minimal external signs; hematoma can distort the larynx and block tube passage; C-spine injury limits positioning; facial or dental injury limits mouth opening and blood collects in the stomach. Assess phonation, stridor, hoarseness (recurrent laryngeal nerve injury raises aspiration risk), subcutaneous emphysema and pneumothorax; CXR or CT for tracheal deviation; neurologic exam for cerebral ischemia. Zone I: IV access in the opposite arm. Venous injuries can entrain air. Full stomach; little or no sedation.",
    room: "Two 14–16 G IVs (opposite arm for zone I); balanced crystalloid (e.g., Normosol); type and screen early, blood for vascular injury. Standard monitors ± arterial line (without delaying surgery). Laryngoscope blades, video laryngoscopes, LMAs, tubes 5.0–8.0 mm, fiberscope and a surgical airway set ready before any attempt. Sugammadex available if rocuronium is used.",
    airway:
      "Plan asleep versus awake intubation. Rapid-sequence induction with cricoid pressure is usual, but cricoid pressure may harm an unstable C-spine; in-line stabilization if needed. No blind techniques. Reduce propofol 50–75% if hypovolemic, or use etomidate 0.2–0.3 mg/kg or ketamine 0.5–1 mg/kg IV; avoid a surge in blood pressure that expands the hematoma; sugammadex 4–16 mg/kg ready after rocuronium. An LMA can bridge without moving the neck; fiberoptic intubation or a surgical airway may be safest.",
    maintenance:
      "Standard maintenance; keep blood pressure low-normal with vascular injury. Avoid relaxants if the surgeon will test nerves. Watch blood pressure and heart rate during carotid sinus manipulation.",
    positioning:
      "Supine with the head turned away and the neck extended (midline if both sides are explored), but neutral and stabilized if the C-spine is not cleared. The bed is often turned 180°. Check and pad pressure points and protect the eyes.",
    concerns:
      "Acute hemorrhage or delayed pseudoaneurysm, acute airway loss or later tracheal stenosis, nerve and vessel damage, esophageal fistula; associated chest, spinal cord, recurrent laryngeal, phrenic and thoracic duct injuries. Mortality 1%.",
    postop:
      "Awake extubation only with minimal residual airway distortion and full reversal; otherwise keep intubated. ICU 12–24 h for airway and neurologic monitoring. Keep blood pressure low-normal (nitroprusside or nitroglycerin infusion, labetalol) and the head up 10–20° to limit edema and hematoma. Angiography after carotid repair.",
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
    procedure:
      "Stab wounds usually seal and cause tamponade (80–90%); 150 mL of pericardial blood can cause shock; Beck triad appears in only 30%; eFAST is the test of choice. Gunshot wounds cause bleeding into the pleura more than tamponade. Subxiphoid pericardial window (local or general, chest prepped for sternotomy), median sternotomy (unstable, anterior wounds) or left anterior thoracotomy; holes are controlled with a finger or Foley and closed with mattress sutures sparing coronary flow; some coronary injuries need bypass. About 45 min; blood loss 1–2 L; cefazolin 2 g IV. Pain score 8.",
    preop:
      "Look for hemothorax or pneumothorax (chest tubes), first or second rib fractures (search for great-vessel injury: wide mediastinum, apical cap), and pulmonary contusion that worsens over hours. Restore volume and watch the response; cardiac output can be low with a normal blood pressure (contusion, RV failure, hemopericardium); TTE or TEE for function, effusion and aorta. Contusion arrhythmias: lidocaine 1–1.5 mg/kg (or 1–2 mg/min) or amiodarone 150–300 mg (or 1 mg/min), or cardioversion; correct electrolytes. Check GCS (8 or less needs intubation), pupils and signs of cord injury (neurogenic shock). Type and cross (O-negative or type-specific if not ready). No sedative premedication if unstable or head-injured; assume a full stomach. Tests: CXR, CT if stable, ABG, ECG or telemetry, eFAST, serial Hct, Ca²⁺ and K⁺ after massive transfusion. Tamponade: spontaneous ventilation is preferred over positive pressure, which lowers venous return and cardiac output; keep volume, contractility, heart rate and SVR up through induction. Blunt cardiac injury mainly affects the RV and septum (arrhythmias, RBBB).",
    room: "Standard monitors, arterial line (unstable or frequent sampling), CVP or PA catheter if vasoactive infusions or ventricular dysfunction, ± TEE; place them without delaying hemorrhage control. Two 14 G IVs, fluid warmer and rapid infuser; PRBC (cross-matched, type-specific or O-negative) in the room before induction, with FFP and platelets for balanced resuscitation. Ephedrine, dopamine and epinephrine ready. Warm the OR and the patient. Large-bore lower-extremity IV and central access recommended for volume replacement; internal defibrillator; active rewarming.",
    airway:
      "General anesthesia with full-stomach precautions, usually rapid-sequence induction. Ketamine 0.5–2.0 mg/kg (may unmask myocardial depression in a catecholamine-depleted patient) or etomidate 0.2–0.6 mg/kg; introduce volatile agents and opioids cautiously. Succinylcholine, or rocuronium 1 mg/kg with sugammadex 16 mg/kg available. With an unstable C-spine, cricoid pressure (about 10 lb) may injure the cord: consider a surgical airway under local. Thoracotomy usually needs one-lung ventilation (double-lumen tube or bronchial blocker, placed with a fiberscope); if the airway is difficult, place a single-lumen tube first and exchange over a catheter.",
    maintenance:
      "Low-dose volatile and opioid as tolerated; treat hypotension with fluid, vasoconstrictor or inotrope; relaxant and positive-pressure ventilation. No nitrous oxide with one-lung ventilation or pulmonary contusion. If hypotensive and acidotic, scopolamine 0.2–0.4 mg IV lowers the risk of recall. Deepen anesthesia and wean inotropes as repairs restore pressure; follow lactate, central or mixed venous saturation and urine output. Massive transfusion: consider 1:1 PRBC:FFP; keep ionized calcium 1.05–1.3 mmol/L. Prevent hypothermia (warm room, fluids, devices). When tamponade is released, CVP falls toward normal and cardiac output and blood pressure improve sharply; arrhythmias are common during repair.",
    positioning:
      "Supine with the left arm abducted 90°; chest roll for sternotomy. Neutral neck if the C-spine is not cleared. Check and pad pressure points and protect the eyes.",
    concerns:
      "Massive bleeding on opening the pericardium; hypothermia and coagulopathy add to mortality. Survival to the OR: 97% for stab wounds and 71% for gunshot wounds. Mortality about 30% with tamponade and about 90% without; morbidity 85% (pulmonary complications, MI, arrhythmias, shunts, aneurysm, valve lesions, retained foreign bodies).",
    postop:
      "Usually stays intubated after replacing more than 50% of blood volume, with inotropes, intoxication or head injury; consider it for large contusions or flail chest, with lung-protective ventilation. Inotropes if needed: epinephrine 10–150 ng/kg/min, norepinephrine 1–20 mcg/min or dopamine 5–10 mcg/kg/min. Keep warming; with neurologic injury, targeted temperature 33–36 °C avoiding hyperthermia. Platelets, FFP or cryoprecipitate by PT, platelet count and fibrinogen. Epidural (if no coagulopathy) helps rib fractures; otherwise PCA.",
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
    procedure:
      "Blunt aortic rupture at the isthmus (97% of survivors with great-vessel injury) after deceleration; CT angiography screens, arteriography is the standard, TEE helps in intubated patients. Small dissections may be managed with tight heart rate and systolic pressure control; others with graft interposition via left posterolateral thoracotomy (4th space) under shunt or pump support, or increasingly endovascular repair. Ascending aorta and complex arch injuries need sternotomy and often bypass; innominate and right carotid via sternotomy with neck extension; left subclavian via high left thoracotomy. 1–3 h; blood loss 1–2 L or more; cefazolin 2 g IV. Pain score 10.",
    preop:
      "Look for hemothorax or pneumothorax (chest tubes), first or second rib fractures (search for great-vessel injury: wide mediastinum, apical cap), and pulmonary contusion that worsens over hours. Restore volume and watch the response; cardiac output can be low with a normal blood pressure (contusion, RV failure, hemopericardium); TTE or TEE for function, effusion and aorta. Contusion arrhythmias: lidocaine 1–1.5 mg/kg (or 1–2 mg/min) or amiodarone 150–300 mg (or 1 mg/min), or cardioversion; correct electrolytes. Check GCS (8 or less needs intubation), pupils and signs of cord injury (neurogenic shock). Type and cross (O-negative or type-specific if not ready). No sedative premedication if unstable or head-injured; assume a full stomach. Tests: CXR, CT if stable, ABG, ECG or telemetry, eFAST, serial Hct, Ca²⁺ and K⁺ after massive transfusion.",
    room: "Standard monitors, arterial line (unstable or frequent sampling), CVP or PA catheter if vasoactive infusions or ventricular dysfunction, ± TEE; place them without delaying hemorrhage control. Two 14 G IVs, fluid warmer and rapid infuser; PRBC (cross-matched, type-specific or O-negative) in the room before induction, with FFP and platelets for balanced resuscitation. Ephedrine, dopamine and epinephrine ready. Warm the OR and the patient. Blood recovery device and rapid infuser; vasodilator (e.g., nitroprusside) ready for aortic cross-clamping. Bypass may be needed.",
    airway:
      "General anesthesia with full-stomach precautions, usually rapid-sequence induction. Ketamine 0.5–2.0 mg/kg (may unmask myocardial depression in a catecholamine-depleted patient) or etomidate 0.2–0.6 mg/kg; introduce volatile agents and opioids cautiously. Succinylcholine, or rocuronium 1 mg/kg with sugammadex 16 mg/kg available. With an unstable C-spine, cricoid pressure (about 10 lb) may injure the cord: consider a surgical airway under local. Thoracotomy usually needs one-lung ventilation (double-lumen tube or bronchial blocker, placed with a fiberscope); if the airway is difficult, place a single-lumen tube first and exchange over a catheter. Left thoracotomy for the descending aorta needs lung isolation.",
    maintenance:
      "Low-dose volatile and opioid as tolerated; treat hypotension with fluid, vasoconstrictor or inotrope; relaxant and positive-pressure ventilation. No nitrous oxide with one-lung ventilation or pulmonary contusion. If hypotensive and acidotic, scopolamine 0.2–0.4 mg IV lowers the risk of recall. Deepen anesthesia and wean inotropes as repairs restore pressure; follow lactate, central or mixed venous saturation and urine output. Massive transfusion: consider 1:1 PRBC:FFP; keep ionized calcium 1.05–1.3 mmol/L. Prevent hypothermia (warm room, fluids, devices). Vasodilators (e.g., nitroprusside) limit cardiac strain during cross-clamping; a large volume is needed to prevent hypotension after clamp release. Aortic cross-clamp time under 30 min lowers paraplegia risk. Pulmonary artery injury: keep fluids to a minimum to avoid right heart failure; hilar clamping prevents air embolism.",
    positioning:
      "Supine for sternotomy or anterolateral thoracotomy, lateral decubitus with an axillary roll for posterolateral thoracotomy. Neutral neck if the C-spine is not cleared. Check and pad pressure points and protect the eyes.",
    concerns:
      "Exsanguination; paraplegia about 8% with descending aortic injury. Mortality over 70% for pulmonary vessel, suprahepatic IVC or SVC injury; about 50% for ascending aorta or arch; 5–25% for blunt descending aortic injury; 5% for subclavian artery.",
    postop:
      "Usually stays intubated after replacing more than 50% of blood volume, with inotropes, intoxication or head injury; consider it for large contusions or flail chest, with lung-protective ventilation. Inotropes if needed: epinephrine 10–150 ng/kg/min, norepinephrine 1–20 mcg/min or dopamine 5–10 mcg/kg/min. Keep warming; with neurologic injury, targeted temperature 33–36 °C avoiding hyperthermia. Platelets, FFP or cryoprecipitate by PT, platelet count and fibrinogen. Epidural (if no coagulopathy) helps rib fractures; otherwise PCA. Inappropriate fluid can worsen lung contusion; a PA catheter may help, especially in older patients. Correct coagulation with products.",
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
    procedure:
      "Lung resection is needed in 1% of stab wounds and 2% of gunshot wounds (thoracotomy in 5–10% of low-velocity and 70% of high-velocity injuries); lacerations are stapled or sewn to save lung. Tracheobronchial injury (most within 2.5 cm of the carina; 74% transverse) presents with dyspnea and massive subcutaneous emphysema; bronchoscopy confirms it. Repair through a transverse cervical incision (proximal trachea) or right (thoracic trachea, right bronchus) or left posterolateral thoracotomy (5th space); a sterile tube may be passed into the distal airway across the field. 2–3 h; cefazolin 2 g IV. Pain 5–7 cervical, 8–10 thoracic.",
    preop:
      "Look for hemothorax or pneumothorax (chest tubes), first or second rib fractures (search for great-vessel injury: wide mediastinum, apical cap), and pulmonary contusion that worsens over hours. Restore volume and watch the response; cardiac output can be low with a normal blood pressure (contusion, RV failure, hemopericardium); TTE or TEE for function, effusion and aorta. Contusion arrhythmias: lidocaine 1–1.5 mg/kg (or 1–2 mg/min) or amiodarone 150–300 mg (or 1 mg/min), or cardioversion; correct electrolytes. Check GCS (8 or less needs intubation), pupils and signs of cord injury (neurogenic shock). Type and cross (O-negative or type-specific if not ready). No sedative premedication if unstable or head-injured; assume a full stomach. Tests: CXR, CT if stable, ABG, ECG or telemetry, eFAST, serial Hct, Ca²⁺ and K⁺ after massive transfusion. Major intrathoracic airway disruption may need rigid bronchoscopy or a surgical airway.",
    room: "Standard monitors, arterial line (unstable or frequent sampling), CVP or PA catheter if vasoactive infusions or ventricular dysfunction, ± TEE; place them without delaying hemorrhage control. Two 14 G IVs, fluid warmer and rapid infuser; PRBC (cross-matched, type-specific or O-negative) in the room before induction, with FFP and platelets for balanced resuscitation. Ephedrine, dopamine and epinephrine ready. Warm the OR and the patient. Fiberoptic bronchoscope, endobronchial tubes and blockers, jet ventilator or oscillator; bypass may rarely be needed.",
    airway:
      "General anesthesia with full-stomach precautions, usually rapid-sequence induction. Ketamine 0.5–2.0 mg/kg (may unmask myocardial depression in a catecholamine-depleted patient) or etomidate 0.2–0.6 mg/kg; introduce volatile agents and opioids cautiously. Succinylcholine, or rocuronium 1 mg/kg with sugammadex 16 mg/kg available. With an unstable C-spine, cricoid pressure (about 10 lb) may injure the cord: consider a surgical airway under local. Thoracotomy usually needs one-lung ventilation (double-lumen tube or bronchial blocker, placed with a fiberscope); if the airway is difficult, place a single-lumen tube first and exchange over a catheter. With a transverse tear the surgeon may place a sterile tube into the distal airway across the field, then guide the orotracheal tube beyond the injury once posterior sutures are in.",
    maintenance:
      "Low-dose volatile and opioid as tolerated; treat hypotension with fluid, vasoconstrictor or inotrope; relaxant and positive-pressure ventilation. No nitrous oxide with one-lung ventilation or pulmonary contusion. If hypotensive and acidotic, scopolamine 0.2–0.4 mg IV lowers the risk of recall. Deepen anesthesia and wean inotropes as repairs restore pressure; follow lactate, central or mixed venous saturation and urine output. Massive transfusion: consider 1:1 PRBC:FFP; keep ionized calcium 1.05–1.3 mmol/L. Prevent hypothermia (warm room, fluids, devices). Mainstem repair under one-lung ventilation; high-frequency jet ventilation may be needed for oxygenation. The suture line is pressure-tested and checked by bronchoscopy before closing.",
    positioning:
      "Supine with the neck extended for proximal tracheal injury, or lateral decubitus with an axillary roll for thoracotomy. Check and pad pressure points and protect the eyes.",
    concerns:
      "PEEP after lobectomy or pneumonectomy can cause a bronchopleural fistula. Mortality: trauma pneumonectomy 75%, penetrating tracheobronchial injury about 15%. Bronchopleural fistula 10%, empyema 5%, hemothorax 2–5%, ARDS.",
    postop:
      "Usually stays intubated after replacing more than 50% of blood volume, with inotropes, intoxication or head injury; consider it for large contusions or flail chest, with lung-protective ventilation. Inotropes if needed: epinephrine 10–150 ng/kg/min, norepinephrine 1–20 mcg/min or dopamine 5–10 mcg/kg/min. Keep warming; with neurologic injury, targeted temperature 33–36 °C avoiding hyperthermia. Platelets, FFP or cryoprecipitate by PT, platelet count and fibrinogen. Epidural (if no coagulopathy) helps rib fractures; otherwise PCA.",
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
    procedure:
      "Rapid midline laparotomy on a heated table, prepped neck to thighs: four-quadrant packing (and manual compression of the aorta below the diaphragm if needed), pause for resuscitation if needed, then sequential unpacking with the anesthesiologist's agreement; vessels clamped, ligated or shunted, bowel stapled without reanastomosis, liver and retroperitoneum packed; temporary skin closure or vacuum dressing; re-look at 24–48 h when warm and corrected. 45–90 min; average transfusion 12 L crystalloid, 20 U PRBC, 10–15 U FFP and 6 U platelets; cefotetan 1–2 g IV. Pain score 10.",
    preop:
      "Massive hemorrhage, coagulopathy and hypothermia are the threats. Look for hemo- or pneumothorax, rib fractures and contusion, myocardial contusion dysrhythmias, head injury (GCS 8 or less needs intubation; pupils), spinal cord injury and neurogenic shock. Tachycardia can hold blood pressure despite 25–30% volume loss; pelvic and femur fractures can hide over 1000 mL. Basilar skull fracture: no nasal tubes. Type and cross (O-negative or type-specific if needed). No sedative premedication if unstable or head-injured; all have full stomachs. Tests: CXR, eFAST, ABG, serial Hct, C-spine imaging, electrolytes, liver panel, toxicology and alcohol level; Ca²⁺ and K⁺ after massive transfusion. Replacing two blood volumes with salt solution and PRBC drops clotting factors to about 15%; replace factors empirically (e.g., 1 U FFP per 1.5 U PRBC). pH under 7.0 is almost unsalvageable.",
    room: "Two 14–16 G IVs or two 7–9 Fr introducers above the diaphragm, fluid warmer and rapid infuser; PRBC with FFP, platelets and cryoprecipitate available (consider 1:1:1 in massive ongoing hemorrhage). Monitors on during transport; urinary catheter; arterial line, CVP or PA catheter and TEE as needed without delaying surgery. OR at 78–80 °F, humidified gases, forced-air and circulating-water blankets. Difficult-airway kit (video laryngoscope, fiberscope, LMA). Autotransfusion device if the abdomen is not contaminated.",
    airway:
      "Rapid-sequence induction with cricoid pressure after preoxygenation: propofol 1–2.5 mg/kg and succinylcholine 1.0–1.5 mg/kg, or ketamine 0.5–2.0 mg/kg or etomidate 0.1–0.3 mg/kg if hypotensive; in-line stabilization if C-spine injury is possible; an LMA can rescue or serve as an intubation conduit. If intubated in the ED, confirm the tube by auscultation and ETCO₂ (very low ETCO₂ can mean very low cardiac output), ventilate with 100% O₂ and paralyze.",
    maintenance:
      "Titrate O₂/air, relaxant, opioid and volatile; no nitrous oxide (pneumothorax, bowel distension, long case). Shorter-acting agents help early neurologic assessment after head injury. If hypotension rules out volatile and opioids, scopolamine 0.1–0.3 mg IV or ketamine 0.25 mg/kg every 15–30 min for amnesia (awareness may be unavoidable). Replace with balanced products to BP, HR, CVP, urine, Hct and ABG; treat coagulopathy early. Entering the abdomen can bring sudden heavy blood loss needing rapid transfusion; the operation is paused for resuscitation when needed, and unpacking proceeds after the surgeon checks with you.",
    positioning:
      "Supine on a heated table, prepped from neck to thighs. Neck immobilized if the C-spine is not cleared both radiographically and clinically. Check and pad pressure points and protect the eyes.",
    concerns:
      "Abdominal compartment syndrome at closure (rising peak pressure, falling urine output, normal filling pressures): watch PIP and urine output; bowel edema may prevent closure (silo). Mortality 70%; intra-abdominal abscess 30%, fistula 10%. About 40% of critically injured patients are saved this way.",
    postop:
      "Stays intubated; ICU for active rewarming and resuscitation; reoperation at 24–48 h. Extubate only if awake, protecting the airway, stable and breathing adequately; otherwise ICU ventilation (pulmonary injury, acidosis, instability, ongoing transfusion, coagulopathy, intoxication, neurologic injury). Keep warming. Watch for falling compliance, contusion, raised abdominal pressure, coagulopathy (dilution, hypothermia, brain injury, SIRS) and VTE. Hgb, PT/PTT, platelets, TEG, CXR. PCA, or epidural for rib fractures.",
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
    procedure:
      "Most stable liver and spleen injuries are managed without surgery (angioembolization); operated liver injuries are usually grade IV–V. Opening the abdomen with massive bleeding predictably causes collapse: aortic compression at the hiatus, clot removal and packing; for the liver, manual compression, Pringle maneuver and perihepatic packing with planned re-look (portal vein ligation needs careful volume afterwards); spleen delivered and removed by clamping the hilum. 1–2 h; blood loss 2–10 L (6–20 U transfused); cefazolin 2 g IV. Pain score 8–10.",
    preop:
      "Massive hemorrhage, coagulopathy and hypothermia are the threats. Look for hemo- or pneumothorax, rib fractures and contusion, myocardial contusion dysrhythmias, head injury (GCS 8 or less needs intubation; pupils), spinal cord injury and neurogenic shock. Tachycardia can hold blood pressure despite 25–30% volume loss; pelvic and femur fractures can hide over 1000 mL. Basilar skull fracture: no nasal tubes. Type and cross (O-negative or type-specific if needed). No sedative premedication if unstable or head-injured; all have full stomachs. Tests: CXR, eFAST, ABG, serial Hct, C-spine imaging, electrolytes, liver panel, toxicology and alcohol level; Ca²⁺ and K⁺ after massive transfusion.",
    room: "Two 14–16 G IVs or two 7–9 Fr introducers above the diaphragm, fluid warmer and rapid infuser; PRBC with FFP, platelets and cryoprecipitate available (consider 1:1:1 in massive ongoing hemorrhage). Monitors on during transport; urinary catheter; arterial line, CVP or PA catheter and TEE as needed without delaying surgery. OR at 78–80 °F, humidified gases, forced-air and circulating-water blankets. Difficult-airway kit (video laryngoscope, fiberscope, LMA). Cell salvage and active rewarming. ECG electrodes on the back so the whole chest, abdomen and both groins are available to the surgeon.",
    airway:
      "Rapid-sequence induction with cricoid pressure after preoxygenation: propofol 1–2.5 mg/kg and succinylcholine 1.0–1.5 mg/kg, or ketamine 0.5–2.0 mg/kg or etomidate 0.1–0.3 mg/kg if hypotensive; in-line stabilization if C-spine injury is possible; an LMA can rescue or serve as an intubation conduit. If intubated in the ED, confirm the tube by auscultation and ETCO₂ (very low ETCO₂ can mean very low cardiac output), ventilate with 100% O₂ and paralyze.",
    maintenance:
      "Titrate O₂/air, relaxant, opioid and volatile; no nitrous oxide (pneumothorax, bowel distension, long case). Shorter-acting agents help early neurologic assessment after head injury. If hypotension rules out volatile and opioids, scopolamine 0.1–0.3 mg IV or ketamine 0.25 mg/kg every 15–30 min for amnesia (awareness may be unavoidable). Replace with balanced products to BP, HR, CVP, urine, Hct and ABG; treat coagulopathy early. The operation may be interrupted to resuscitate if the patient becomes hypotensive; agree on this with the surgeon. Shock and transfusion coagulopathy early after surgery cause 80% of liver-injury deaths.",
    positioning:
      "Supine with arms out; whole chest and abdomen and both groins prepped. Neck immobilized if the C-spine is not cleared. Check and pad pressure points and protect the eyes.",
    concerns:
      "Massive hemorrhage, coagulopathy, hypothermia; after massive resuscitation the abdomen may be left open (compartment syndrome). Mortality about 10% for liver and 10% for spleen (usually from other injuries); perihepatic abscess 10%, septic complications after splenectomy 7%.",
    postop:
      "ICU: shock and coagulopathy management, watch for rebleeding and abdominal compartment syndrome. Extubate only if awake, protecting the airway, stable and breathing adequately; otherwise ICU ventilation (pulmonary injury, acidosis, instability, ongoing transfusion, coagulopathy, intoxication, neurologic injury). Keep warming. Watch for falling compliance, contusion, raised abdominal pressure, coagulopathy (dilution, hypothermia, brain injury, SIRS) and VTE. Hgb, PT/PTT, platelets, TEG, CXR. PCA, or epidural for rib fractures.",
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
    procedure:
      "Hypotensive patients go straight to the OR. Approach by region: supramesocolic (proximal aortic control at the hiatus, left medial visceral rotation), inframesocolic (infrarenal aorta or IVC; IVC may be ligated in exsanguination), lateral perirenal and pelvic hematomas (blunt pelvic hematomas are not explored: preperitoneal packing, external fixation, embolization). Shunts in damage control. REBOA can be considered with a pulse and systolic pressure persistently under 80 mm Hg (zone I for abdominal, zone III for pelvic bleeding), minimizing occlusion time. Blood loss 5–10 L; cefazolin 2 g IV. Pain score 8–10.",
    preop:
      "Massive hemorrhage, coagulopathy and hypothermia are the threats. Look for hemo- or pneumothorax, rib fractures and contusion, myocardial contusion dysrhythmias, head injury (GCS 8 or less needs intubation; pupils), spinal cord injury and neurogenic shock. Tachycardia can hold blood pressure despite 25–30% volume loss; pelvic and femur fractures can hide over 1000 mL. Basilar skull fracture: no nasal tubes. Type and cross (O-negative or type-specific if needed). No sedative premedication if unstable or head-injured; all have full stomachs. Tests: CXR, eFAST, ABG, serial Hct, C-spine imaging, electrolytes, liver panel, toxicology and alcohol level; Ca²⁺ and K⁺ after massive transfusion. Large-bore access only in the upper body or central veins, because of probable intra-abdominal venous injury; 2 U O-negative ready in the ED.",
    room: "Two 14–16 G IVs or two 7–9 Fr introducers above the diaphragm, fluid warmer and rapid infuser; PRBC with FFP, platelets and cryoprecipitate available (consider 1:1:1 in massive ongoing hemorrhage). Monitors on during transport; urinary catheter; arterial line, CVP or PA catheter and TEE as needed without delaying surgery. OR at 78–80 °F, humidified gases, forced-air and circulating-water blankets. Difficult-airway kit (video laryngoscope, fiberscope, LMA). No leg IVs. Autotransfusion device, thoracotomy tray and aortic compressor. Warm every infusion and irrigation fluid and the ventilator circuit.",
    airway:
      "Rapid-sequence induction with cricoid pressure after preoxygenation: propofol 1–2.5 mg/kg and succinylcholine 1.0–1.5 mg/kg, or ketamine 0.5–2.0 mg/kg or etomidate 0.1–0.3 mg/kg if hypotensive; in-line stabilization if C-spine injury is possible; an LMA can rescue or serve as an intubation conduit. If intubated in the ED, confirm the tube by auscultation and ETCO₂ (very low ETCO₂ can mean very low cardiac output), ventilate with 100% O₂ and paralyze.",
    maintenance:
      "Titrate O₂/air, relaxant, opioid and volatile; no nitrous oxide (pneumothorax, bowel distension, long case). Shorter-acting agents help early neurologic assessment after head injury. If hypotension rules out volatile and opioids, scopolamine 0.1–0.3 mg IV or ketamine 0.25 mg/kg every 15–30 min for amnesia (awareness may be unavoidable). Replace with balanced products to BP, HR, CVP, urine, Hct and ABG; treat coagulopathy early. For massive transfusion Jaffe suggests 1 U FFP per 1.5 U PRBC here (and 1:1:1 in the shared section). After prolonged aortic cross-clamping, sodium bicarbonate 1–2 mEq/kg may prevent washout acidosis at release.",
    positioning:
      "Supine with the left arm abducted 90°. Neck immobilized if the C-spine is not cleared. Check and pad pressure points and protect the eyes.",
    concerns:
      "Mortality: suprarenal aorta with IVC 100%, aorta 60%, infrarenal aorta 50%, SMA 40–80%, iliac artery 40%, iliac vein 30%, infrarenal IVC 30%, SMV 20%, renal artery 15%. Abdominal compartment syndrome, renal failure, infection, fistula.",
    postop:
      "ICU. After infrarenal IVC ligation: volume expansion, elastic wraps and leg elevation for at least 1 week (leg fasciotomies at operation). After SMV ligation: vigorous fluid for about 3 days. Extubate only if awake, protecting the airway, stable and breathing adequately; otherwise ICU ventilation (pulmonary injury, acidosis, instability, ongoing transfusion, coagulopathy, intoxication, neurologic injury). Keep warming. Watch for falling compliance, contusion, raised abdominal pressure, coagulopathy (dilution, hypothermia, brain injury, SIRS) and VTE. Hgb, PT/PTT, platelets, TEG, CXR. PCA, or epidural for rib fractures.",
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
    procedure:
      "Airway: jaw thrust and clearing debris; needle cricothyrotomy with jet insufflation for the rare complete obstruction (surgical cricothyrotomy causes subglottic stenosis; an option over age 10 if needle fails). Access: intraosseous 2 cm below the tibial tuberosity on the flat medial tibia (18–20 G spinal needle under 18 months; 13–16 G marrow needle in older children), confirmed by aspirating marrow or blood, as a bridge to IV access; saphenous cutdown at the saphenofemoral junction if peripheral access fails.",
    preop:
      "Children under 15 are about 25% of US trauma; mostly blunt; infants under 2 have higher mortality for the same injury. Smaller FRC means faster desaturation. Infants have a large head, large tongue, floppy epiglottis and a narrow subglottis, and breathe through the nose and diaphragm (nasal injury can obstruct; gastric air restricts the diaphragm). Children can lose 25–30% of blood volume without hypotension; heart rate is the most sensitive sign, with poor perfusion, altered consciousness and low urine output. Expected systolic pressure about 80 + 2 × age in years.",
    room: "Broselow tape for weight, tube size and drug doses; pediatric masks, blades and tubes; OG tube. Intraosseous needles, cutdown set. Warmed fluids and warming devices: a large surface-to-mass ratio makes infants lose heat fast, and a hypothermic infant may not respond to treatment.",
    airway:
      "Pad under the torso so the occiput rests in line for better airway alignment; in-line stabilization. The commonest reasons to intubate are loss of consciousness and shock resuscitation; complete obstruction is rare (2%). Decompress the stomach with an OG tube.",
    maintenance:
      "If no IV within 2 min in an infant, go intraosseous. Up to three crystalloid boluses of 20 mL/kg; if shock persists after the second and other causes (spinal injury, tamponade, pneumothorax) are excluded, give blood 10 mL/kg without delay. Most resuscitation drugs can be given intraosseously.",
    positioning:
      "Supine with the head neutral and in-line immobilization; towels under the shoulders may be needed to keep the head neutral for needle cricothyrotomy. Pad the torso so the occiput sits in line.",
    concerns:
      "Hypoxia within a short apnea time, unrecognized shock with normal blood pressure, hypothermia, gastric distension. Needle cricothyrotomy is a bridge only; a permanent airway must follow.",
    postop:
      "Replace intraosseous access with IV access once volume is restored. Continue warming and monitor heart rate, perfusion and urine output.",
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
    procedure:
      "Opening the duodenum (usually longitudinally, closed transversely) to suture a bleeding vessel at the base of an ulcer, deal with the ampulla or the duct of Santorini (sphincterotomy), or remove a benign ampullary or duodenal tumor. Midline or subcostal incision. 1–2 h; minimal blood loss; cefoxitin 2 g IV; heparin 5000 units subcutaneously. Pain score 6–8.",
    preop:
      "Bleeding duodenal ulcer in 50–60%, chronic pancreatitis 20–25%, impacted common duct stone 10–15%. With GI bleeding: aspiration of blood and gastric contents, hypovolemia (orthostatics), acute or chronic anemia; GI losses upset electrolytes and renal function. Tests: CBC with platelets, PT/PTT if coagulopathy is suspected, electrolytes, BUN, creatinine, ECG as indicated, CXR and ABG if aspiration occurred. Midazolam 1–2 mg; ranitidine 50 mg IV slowly, metoclopramide 10 mg IV 1 h before and sodium citrate 30 mL PO 10 min before; acetaminophen 1000 mg PO; aprepitant 40–80 mg PO with a history of severe PONV.",
    room: "Standard monitors and urine output ± arterial line and CVP. One or two 14–16 G IVs, fluid warmer; balanced salt solution 8–12 mL/kg/h; type and screen, consider cross-match of 2–4 U PRBC. Forced-air warmer, warm room, patient covered.",
    airway:
      "Rapid-sequence induction with cricoid pressure (upper GI bleeding, gastric disease); restore volume with colloid, crystalloid or blood first and titrate the induction dose. Epidural before induction only if stable and not coagulopathic (test with 5–7 mL of 1% lidocaine).",
    maintenance:
      "Balanced anesthesia (volatile and/or propofol infusion) with multimodal analgesia and nerve-stimulator-guided relaxation; agree on an NG tube, or use an OG tube to empty the stomach. Epidural: 2% lidocaine with 1:200,000 epinephrine 2–4 mL thoracic (3–6 mL lumbar every 60–90 min) or infusion 2–4 mL/h thoracic; hydromorphone load 0.4–0.6 mg thoracic (0.6–1.0 mg lumbar) at least 1 h before the end; more fluid with an epidural. Blood products by laboratory tests.",
    positioning:
      "Supine with arms out on padded boards. Check and pad pressure points and protect the eyes; keep the patient covered and warm until prep.",
    concerns:
      "Acute hemorrhage and hypoxemia. Mortality under 0.5%; duodenal leak under 2%, postoperative pancreatitis under 3%; perforation risk during sphincterotomy.",
    postop:
      "Extubate if stable, normothermic, cooperative, fully reversed and without pulmonary compromise. ± NG decompression. Epidural or PCA with TAP blocks; PONV, bleeding, VTE, ileus and hypothermia to watch. Early feeding and mobilization; DVT prophylaxis; CXR if a central line was placed.",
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
    procedure:
      "Through a right lower quadrant (McBurney) or paramedian incision the cecum and appendix are delivered, the mesoappendix tied and the base crushed, tied and cut (or stapled); the skin is left open with perforation and abscesses drained. Mostly replaced by laparoscopy; may follow a failed laparoscopic attempt. About 1 h; blood loss under 75 mL; cefoxitin 2 g IV; heparin 5000 units subcutaneously. Pain score 5–7. Appendicitis is among the commonest nonobstetric operations in pregnancy (about 1 in 1500).",
    preop:
      "Usually fit apart from the acute illness, but at risk of aspiration (delayed emptying, ileus, obstruction): full-stomach precautions. Splinting from pain; tachypnea may signal perforation and sepsis. Dehydration from fever, vomiting and poor intake (tachycardia, or hypotension with sepsis): hydrate before induction. Electrolytes (vomiting) and CBC (leukocytosis 10,000–18,000 with left shift; hemoconcentration); ECG if indicated. Midazolam 1–2 mg IV; acetaminophen 1000 mg PO; aprepitant 40 mg PO with a history of severe PONV. Opioids may be used while an acute abdomen is evaluated.",
    room: "Standard monitors; one 16–18 G IV; balanced salt solution 5–8 mL/kg/h guided by goal-directed measures. OG or NG tube to empty the stomach.",
    airway:
      "General anesthesia with rapid-sequence induction and tracheal intubation (full stomach); restore intravascular volume before induction if hypovolemic.",
    maintenance:
      "Standard maintenance; empty the stomach with an OG or NG tube; relaxation guided by the nerve stimulator. Extubate awake once airway reflexes return. Surgeon infiltration or TAP block; IV acetaminophen if the oral dose was over 4–6 h ago; PONV prophylaxis with dexamethasone and ondansetron.",
    positioning:
      "Supine with arms out on padded boards. Check and pad pressure points and protect the eyes; keep the patient covered and warm until prep.",
    concerns:
      "Mortality 2% if perforated, under 0.1% if not; abscess after perforation 20%, wound abscess under 5%, fecal fistula under 1%. Aspiration at induction; sepsis.",
    postop:
      "Sepsis after rupture (adequate antibiotics), paralytic ileus, atelectasis (pain control, incentive spirometry, early walking), PONV. Multimodal analgesia: PCA or fixed-dose opioid with acetaminophen, NSAID and gabapentin, plus TAP block or epidural. Early feeding and mobilization; DVT prophylaxis.",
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
    procedure:
      "Excision for bleeding, obstruction, perforation, inflammation, intussusception or a mass; the diverticulum (usually within 100 cm of the ileocecal valve; ectopic, mostly gastric, mucosa in about 50% of symptomatic cases) is excised with the ileum delivered into the wound, taking care not to narrow the lumen; laparoscopic if diagnosed before surgery. Midline or McBurney incision; 1–1.5 h; blood loss under 100 mL; cefoxitin 2 g IV; heparin 5000 units subcutaneously. Pain score 6–8.",
    preop:
      "Usually fit apart from the acute illness, but at risk of aspiration (delayed emptying, ileus, obstruction): full-stomach precautions. Splinting from pain; tachypnea may signal perforation and sepsis. Dehydration from fever, vomiting and poor intake (tachycardia, or hypotension with sepsis): hydrate before induction. Electrolytes (vomiting) and CBC (leukocytosis 10,000–18,000 with left shift; hemoconcentration); ECG if indicated. Midazolam 1–2 mg IV; acetaminophen 1000 mg PO; aprepitant 40 mg PO with a history of severe PONV. Opioids may be used while an acute abdomen is evaluated. Usually under 40, men 3:1.",
    room: "Standard monitors; one 16–18 G IV; balanced salt solution 5–8 mL/kg/h guided by goal-directed measures. OG or NG tube to empty the stomach.",
    airway:
      "General anesthesia with rapid-sequence induction and tracheal intubation (full stomach); restore intravascular volume before induction if hypovolemic.",
    maintenance:
      "Standard maintenance; empty the stomach with an OG or NG tube; relaxation guided by the nerve stimulator. Extubate awake once airway reflexes return. Surgeon infiltration or TAP block; IV acetaminophen if the oral dose was over 4–6 h ago; PONV prophylaxis with dexamethasone and ondansetron.",
    positioning:
      "Supine with arms out on padded boards. Check and pad pressure points and protect the eyes; keep the patient covered and warm until prep.",
    concerns:
      "Mortality under 0.5%; wound infection 5%, pulmonary complications under 5%, anastomotic leak under 1%. Associated congenital anomalies (exomphalos, esophageal or anorectal atresia, CNS or cardiovascular malformations).",
    postop:
      "Sepsis after rupture (adequate antibiotics), paralytic ileus, atelectasis (pain control, incentive spirometry, early walking), PONV. Multimodal analgesia: PCA or fixed-dose opioid with acetaminophen, NSAID and gabapentin, plus TAP block or epidural. Early feeding and mobilization; DVT prophylaxis.",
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
    procedure:
      "A tube is purse-stringed into the small bowel and tunnelled (Witzel feeding jejunostomy), or ileum is brought out as a stoma (Brooke ileostomy), for feeding, to bypass obstruction or after proctocolectomy. Midline incision; 1–1.5 h; blood loss under 100 mL; cefoxitin 2 g IV; heparin 5000 units subcutaneously. Pain score 5–6.",
    preop:
      "A very mixed group, from healthy to critically ill (IBD, cancer, after stroke or head trauma). Many have poor airway reflexes and swallowing (check the gag reflex) and are at risk of aspiration; frail, malnourished and often hypovolemic from poor intake, with electrolyte problems. Tests: CBC, electrolytes, BUN, creatinine, ECG, orthostatic vital signs; CXR to rule out pneumonia and ABG as indicated. Premedication by status: small doses of midazolam 0.25–0.5 mg or fentanyl 25–50 mcg IV. Acetaminophen 1000 mg PO; aprepitant 40 mg PO with a history of severe PONV.",
    room: "Standard monitors; one 18–20 G IV; balanced salt solution 5–8 mL/kg/h guided by goal-directed measures; minimal blood loss.",
    airway:
      "General anesthesia with tracheal intubation for most; monitored anesthesia care with local for selected patients. If general, consider rapid-sequence induction with cricoid pressure; restore volume first and titrate the induction dose.",
    maintenance:
      "General: standard maintenance. MAC: propofol 25–150 mcg/kg/min and fentanyl 25–50 mcg IV, titrated. Extubate after protective laryngeal reflexes return in anyone at aspiration risk. Surgeon infiltration or TAP block; PONV prophylaxis with dexamethasone and ondansetron.",
    positioning:
      "Supine with arms out on padded boards. Check and pad pressure points and protect the eyes; keep the patient covered and warm until prep.",
    concerns:
      "Aspiration at induction and emergence in patients with poor reflexes. Mortality under 0.5%; ileus 60–70%, wound infection under 5%, stoma necrosis under 2%.",
    postop:
      "PONV, aspiration and VTE. Multimodal analgesia: PCA or fixed-dose opioid with acetaminophen, NSAID and gabapentin, plus epidural or TAP block. Early feeding, Foley removal and mobilization; DVT prophylaxis. Tube irrigation or stoma care.",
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
    procedure:
      "An internal reservoir is made from about 45 cm of distal ileum with an intussuscepted nipple valve (Barnett adds an isoperistaltic valve and collar), mounted under a flush stoma and left intubated and decompressed for a month; after proctocolectomy or to replace a conventional ileostomy. Midline incision; staplers; 3–4 h; blood loss 200–300 mL; bowel prep with antibiotics and cefoxitin 2 g IV; heparin 5000 units subcutaneously. Pain score 6–8.",
    preop:
      "A very mixed group, from healthy to critically ill (IBD, cancer, after stroke or head trauma). Many have poor airway reflexes and swallowing (check the gag reflex) and are at risk of aspiration; frail, malnourished and often hypovolemic from poor intake, with electrolyte problems. Tests: CBC, electrolytes, BUN, creatinine, ECG, orthostatic vital signs; CXR to rule out pneumonia and ABG as indicated. Premedication by status: small doses of midazolam 0.25–0.5 mg or fentanyl 25–50 mcg IV. Acetaminophen 1000 mg PO; aprepitant 40 mg PO with a history of severe PONV. Inflammatory bowel disease or familial polyposis; extracolonic IBD features in about 10%.",
    room: "Standard monitors; one 18–20 G IV; balanced salt solution 5–8 mL/kg/h guided by goal-directed measures; expect 200–300 mL blood loss.",
    airway:
      "General anesthesia with tracheal intubation for most; monitored anesthesia care with local for selected patients. If general, consider rapid-sequence induction with cricoid pressure; restore volume first and titrate the induction dose.",
    maintenance:
      "General: standard maintenance. MAC: propofol 25–150 mcg/kg/min and fentanyl 25–50 mcg IV, titrated. Extubate after protective laryngeal reflexes return in anyone at aspiration risk. Surgeon infiltration or TAP block; PONV prophylaxis with dexamethasone and ondansetron.",
    positioning:
      "Supine with arms out on padded boards. Check and pad pressure points and protect the eyes; keep the patient covered and warm until prep.",
    concerns:
      "Valve vascularity at closing. Mortality under 1%; ileus 5%, wound infection under 5%, obstruction 2–3%, pouch fistula 1–3%, valve necrosis under 0.5%.",
    postop:
      "PONV, aspiration and VTE. Multimodal analgesia: PCA or fixed-dose opioid with acetaminophen, NSAID and gabapentin, plus epidural or TAP block. Early feeding, Foley removal and mobilization; DVT prophylaxis. Keep the pouch decompressed.",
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
    procedure:
      "The diseased segment is resected between clamps with its mesentery (wider for cancer) and joined hand-sewn or stapled; open or laparoscopic (see the laparoscopic bowel resection setup). For obstruction with gangrene, internal hernia, volvulus, intussusception, mesenteric occlusion, Crohn disease, radiation enteritis, fistula, tumors or trauma. 1–3 h; blood loss 50–100 mL; cefoxitin 2 g IV; heparin 5000 units subcutaneously. Pain score 7–9.",
    preop:
      "Abdominal pathology raises aspiration risk. Look for hypoventilation from ascites, distension, tumor, blood or pain (low FRC, hypoxemia); hypovolemia in emergencies (replace before induction) or after bowel prep; electrolyte loss from vomiting, diarrhea and NPO; malnutrition; renal insufficiency in elderly, chronically ill or hypovolemic patients. Tests: ECG, CBC with platelets, electrolytes, PT/PTT, BUN and creatinine; CXR and ABG as indicated; orthostatic vital signs. Midazolam 1–2 mg IV and sodium citrate 30 mL PO 10 min before; acetaminophen 1000 mg PO; aprepitant 40–80 mg PO with a history of severe PONV; discuss a thoracic epidural or TAP block.",
    room: "Standard monitors and urine output; arterial line, CVP/PA catheter or TEE by patient status. One or two 14–16 G IVs, fluid warmer; balanced salt solution 10–15 mL/kg/h (guided by goal-directed measures); type and screen, consider cross-match. Forced-air warmer, warming blanket, warm fluids and room, patient kept covered until prep.",
    airway:
      "General anesthesia with tracheal intubation, ± epidural placed before induction (test with 5–7 mL of 2% lidocaine for a segmental block). Consider rapid-sequence induction with cricoid pressure; restore volume first if hypovolemic and titrate the induction dose.",
    maintenance:
      "Balanced anesthesia with relaxation guided by the nerve stimulator; gastric tube to empty the stomach. Epidural: 2% lidocaine with 1:200,000 epinephrine 5–15 mL, then 3–5 mL every 60 min, or 2% lidocaine or 0.25% bupivacaine at 3–5 mL/h; hydromorphone 0.5–1.0 mg epidural load at least 1 h before the end; be ready for hypotension. Platelets, FFP and cryoprecipitate by laboratory tests (platelet count, PT, PTT, DIC screen, TEG). PONV prophylaxis with dexamethasone and ondansetron.",
    positioning:
      "Supine with arms out on padded boards. Check and pad pressure points and protect the eyes; keep the patient covered and warm until prep.",
    concerns:
      "Sepsis or septic shock may need aggressive support (PA catheter or TEE). Mortality 1–5% by cause; atelectasis under 10%, ileus under 10%, wound infection under 5%, leak or fistula under 3%.",
    postop:
      "Extubate if stable, warm, cooperative and fully reversed; otherwise ICU ventilation. Lung function (vital capacity, FRC) may stay low for a week. Epidural or PCA, plus acetaminophen, NSAID and gabapentin, and TAP blocks. Early feeding, Foley removal and mobilization; DVT prophylaxis; chewing gum may help bowel function. CBC, electrolytes, glucose; CXR if a central line was placed. NG or long intestinal tube decompression.",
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
    procedure:
      "Loops stuck to each other or to the wall are freed by sharp dissection, avoiding enterotomies; anti-adhesion membrane may be placed; laparoscopic in selected patients. A long intestinal tube may be placed for decompression. Midline incision; 1–4 h; blood loss 150–500 mL; cefoxitin 2 g IV; heparin 5000 units subcutaneously. Pain score 5–7. Over 90% follow earlier abdominal surgery.",
    preop:
      "Abdominal pathology raises aspiration risk. Look for hypoventilation from ascites, distension, tumor, blood or pain (low FRC, hypoxemia); hypovolemia in emergencies (replace before induction) or after bowel prep; electrolyte loss from vomiting, diarrhea and NPO; malnutrition; renal insufficiency in elderly, chronically ill or hypovolemic patients. Tests: ECG, CBC with platelets, electrolytes, PT/PTT, BUN and creatinine; CXR and ABG as indicated; orthostatic vital signs. Midazolam 1–2 mg IV and sodium citrate 30 mL PO 10 min before; acetaminophen 1000 mg PO; aprepitant 40–80 mg PO with a history of severe PONV; discuss a thoracic epidural or TAP block.",
    room: "Standard monitors and urine output; arterial line, CVP/PA catheter or TEE by patient status. One or two 14–16 G IVs, fluid warmer; balanced salt solution 10–15 mL/kg/h (guided by goal-directed measures); type and screen, consider cross-match. Forced-air warmer, warming blanket, warm fluids and room, patient kept covered until prep.",
    airway:
      "General anesthesia with tracheal intubation, ± epidural placed before induction (test with 5–7 mL of 2% lidocaine for a segmental block). Consider rapid-sequence induction with cricoid pressure; restore volume first if hypovolemic and titrate the induction dose.",
    maintenance:
      "Balanced anesthesia with relaxation guided by the nerve stimulator; gastric tube to empty the stomach. Epidural: 2% lidocaine with 1:200,000 epinephrine 5–15 mL, then 3–5 mL every 60 min, or 2% lidocaine or 0.25% bupivacaine at 3–5 mL/h; hydromorphone 0.5–1.0 mg epidural load at least 1 h before the end; be ready for hypotension. Platelets, FFP and cryoprecipitate by laboratory tests (platelet count, PT, PTT, DIC screen, TEG). PONV prophylaxis with dexamethasone and ondansetron. Adequate bowel decompression is needed to close the wound.",
    positioning:
      "Supine with arms out on padded boards. Check and pad pressure points and protect the eyes; keep the patient covered and warm until prep.",
    concerns:
      "Mortality 1–3%; wound abscess 15–20%, prolonged ileus 10–20%, fistula under 10%, pulmonary complications 5–10%, recurrent obstruction 5–8%.",
    postop:
      "Extubate if stable, warm, cooperative and fully reversed; otherwise ICU ventilation. Lung function (vital capacity, FRC) may stay low for a week. Epidural or PCA, plus acetaminophen, NSAID and gabapentin, and TAP blocks. Early feeding, Foley removal and mobilization; DVT prophylaxis; chewing gum may help bowel function. CBC, electrolytes, glucose; CXR if a central line was placed. PACU; intestinal decompression for 2–5 days.",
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
    procedure:
      "The fistula is excised and each organ repaired, often with a bowel resection and anastomosis, with omentum between the repairs; sometimes bypassed. Usually for fistulas to the skin, bladder or vagina after anastomotic leak (60–70%), cancer, Crohn disease, iatrogenic injury, diverticulitis or radiation. Midline incision; 2–4 h; blood loss 50–300 mL; cefoxitin 2 g IV; heparin 5000 units subcutaneously. Pain score 6–8.",
    preop:
      "Abdominal pathology raises aspiration risk. Look for hypoventilation from ascites, distension, tumor, blood or pain (low FRC, hypoxemia); hypovolemia in emergencies (replace before induction) or after bowel prep; electrolyte loss from vomiting, diarrhea and NPO; malnutrition; renal insufficiency in elderly, chronically ill or hypovolemic patients. Tests: ECG, CBC with platelets, electrolytes, PT/PTT, BUN and creatinine; CXR and ABG as indicated; orthostatic vital signs. Midazolam 1–2 mg IV and sodium citrate 30 mL PO 10 min before; acetaminophen 1000 mg PO; aprepitant 40–80 mg PO with a history of severe PONV; discuss a thoracic epidural or TAP block. Preoperative nutritional support and fistula wound care; malnutrition 30%, IBD 25%, cancer 15%.",
    room: "Standard monitors and urine output; arterial line, CVP/PA catheter or TEE by patient status. One or two 14–16 G IVs, fluid warmer; balanced salt solution 10–15 mL/kg/h (guided by goal-directed measures); type and screen, consider cross-match. Forced-air warmer, warming blanket, warm fluids and room, patient kept covered until prep.",
    airway:
      "General anesthesia with tracheal intubation, ± epidural placed before induction (test with 5–7 mL of 2% lidocaine for a segmental block). Consider rapid-sequence induction with cricoid pressure; restore volume first if hypovolemic and titrate the induction dose.",
    maintenance:
      "Balanced anesthesia with relaxation guided by the nerve stimulator; gastric tube to empty the stomach. Epidural: 2% lidocaine with 1:200,000 epinephrine 5–15 mL, then 3–5 mL every 60 min, or 2% lidocaine or 0.25% bupivacaine at 3–5 mL/h; hydromorphone 0.5–1.0 mg epidural load at least 1 h before the end; be ready for hypotension. Platelets, FFP and cryoprecipitate by laboratory tests (platelet count, PT, PTT, DIC screen, TEG). PONV prophylaxis with dexamethasone and ondansetron.",
    positioning:
      "Supine with arms out on padded boards. Check and pad pressure points and protect the eyes; keep the patient covered and warm until prep.",
    concerns:
      "Mortality 0–5%; ileus 60–70%, pulmonary complications 10%, recurrent fistula 5–10%, wound infection 5–10%.",
    postop:
      "Extubate if stable, warm, cooperative and fully reversed; otherwise ICU ventilation. Lung function (vital capacity, FRC) may stay low for a week. Epidural or PCA, plus acetaminophen, NSAID and gabapentin, and TAP blocks. Early feeding, Foley removal and mobilization; DVT prophylaxis; chewing gum may help bowel function. CBC, electrolytes, glucose; CXR if a central line was placed. NG decompression until bowel function returns; TPN.",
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
    procedure:
      "For gastric adenocarcinoma or GIST: upper midline (or subcostal) incision, omentectomy and lymph nodes, ligation of gastric vessels (short gastric and left gastric vessels can bleed, and the spleen can tear); total gastrectomy with Roux-en-Y esophagojejunostomy, or partial with Billroth I, Billroth II or Roux reconstruction; often a feeding jejunostomy. Pull the gastric tube well back into the esophagus, confirmed by the surgeon, before the stomach is stapled. Total 2–4 h, blood loss 500 mL or more open (100–500 mL laparoscopic); partial 1.5–2 h, 100–500 mL; cefazolin or cefotetan 2 g IV; SCDs and subcutaneous heparin. Pain score 7–8.",
    preop:
      "Two groups: emergencies after bleeding or perforation (often unstable; resuscitate fast) and gastric cancer. Bleeding raises aspiration risk of blood and gastric contents; consider hypovolemia with active bleeding or peritonitis (orthostatics); GI losses upset electrolytes and renal function; acute or chronic blood loss. Tests: CBC with platelets, PT/PTT if coagulopathy is suspected, electrolytes, BUN, creatinine, ECG as indicated, CXR and ABG if aspiration occurred. Midazolam 1–2 mg; ranitidine 50 mg IV slowly, metoclopramide 10 mg IV 1 h before and sodium citrate 30 mL PO 10 min before; acetaminophen 1000 mg PO; aprepitant 40–80 mg PO with a history of severe PONV; discuss a thoracic epidural or TAP block. Gastric cancer patients are mostly over 50 with weight loss, anemia and malnutrition, and a high VTE risk.",
    room: "Standard monitors and urine output ± arterial line and CVP. One or two 14–16 G IVs, fluid warmer; balanced salt solution 8–12 mL/kg/h for large third-space losses (more with an epidural); type and screen, consider cross-match of 2–4 U PRBC. Forced-air warmer, warming blanket, warm room, patient covered until prep.",
    airway:
      "Rapid-sequence induction with cricoid pressure (gastric disease or upper GI bleeding); restore volume with colloid, crystalloid or blood first and titrate the induction dose. Epidural before induction only if stable and not coagulopathic (test with 5–7 mL of 1% lidocaine).",
    maintenance:
      "Balanced anesthesia (volatile and/or propofol infusion) with multimodal analgesia and nerve-stimulator-guided relaxation (needed for closure); agree on an NG tube, or use an OG tube to empty the stomach. Epidural: 2% lidocaine with 1:200,000 epinephrine 2–4 mL thoracic (3–6 mL lumbar every 60–90 min) or infusion 2–4 mL/h thoracic (2–5 mL/h lumbar); hydromorphone load 0.4–0.6 mg thoracic (0.6–1.0 mg lumbar) at least 1 h before the end. Platelets, FFP and cryoprecipitate by laboratory tests.",
    positioning:
      "Supine with arms out on padded boards. Check and pad pressure points and protect the eyes; keep the patient covered and warm until prep.",
    concerns:
      "Accidental stapling of the gastric tube; bleeding from short gastric or left gastric vessels or a splenic tear; en bloc resections (spleen, colon, pancreas) add blood loss. Mortality 0–22% for total and 0–1.8% for partial (over 10% if emergent); pulmonary complications 15%, reoperation 0–5%, leak, sepsis, VTE.",
    postop:
      "PACU then ward or ICU; ± NG suction. Extubate if stable, normothermic, cooperative, fully reversed and without pulmonary compromise. Watch for PONV, bleeding, VTE, ileus and hypothermia. Epidural or PCA with TAP blocks and nonopioids; PONV prophylaxis with dexamethasone and ondansetron. Early feeding, Foley removal and mobilization; DVT prophylaxis; CXR if a central line was placed.",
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
    procedure:
      "Upper midline incision (or laparoscopy, see that setup): suture closure with an omental (Graham) patch for duodenal perforation; gastric perforation is biopsied and closed or resected because of cancer risk; occasionally a vagotomy and pyloroplasty in stable patients who failed medical treatment; irrigation and NG suction. About 1 h; minimal blood loss; cefotetan 2 g IV or an extended-spectrum penicillin. Pain score 7 open (3 laparoscopic).",
    preop:
      "Two groups: emergencies after bleeding or perforation (often unstable; resuscitate fast) and gastric cancer. Bleeding raises aspiration risk of blood and gastric contents; consider hypovolemia with active bleeding or peritonitis (orthostatics); GI losses upset electrolytes and renal function; acute or chronic blood loss. Tests: CBC with platelets, PT/PTT if coagulopathy is suspected, electrolytes, BUN, creatinine, ECG as indicated, CXR and ABG if aspiration occurred. Midazolam 1–2 mg; ranitidine 50 mg IV slowly, metoclopramide 10 mg IV 1 h before and sodium citrate 30 mL PO 10 min before; acetaminophen 1000 mg PO; aprepitant 40–80 mg PO with a history of severe PONV; discuss a thoracic epidural or TAP block. Usually peritonitis from H. pylori or NSAID ulcers; steroids, alcohol and smoking add risk; gastric perforation in women over 65 is increasing.",
    room: "Standard monitors and urine output ± arterial line and CVP. One or two 14–16 G IVs, fluid warmer; balanced salt solution 8–12 mL/kg/h for large third-space losses (more with an epidural); type and screen, consider cross-match of 2–4 U PRBC. Forced-air warmer, warming blanket, warm room, patient covered until prep.",
    airway:
      "Rapid-sequence induction with cricoid pressure (gastric disease or upper GI bleeding); restore volume with colloid, crystalloid or blood first and titrate the induction dose. Epidural before induction only if stable and not coagulopathic (test with 5–7 mL of 1% lidocaine).",
    maintenance:
      "Balanced anesthesia (volatile and/or propofol infusion) with multimodal analgesia and nerve-stimulator-guided relaxation (needed for closure); agree on an NG tube, or use an OG tube to empty the stomach. Epidural: 2% lidocaine with 1:200,000 epinephrine 2–4 mL thoracic (3–6 mL lumbar every 60–90 min) or infusion 2–4 mL/h thoracic (2–5 mL/h lumbar); hydromorphone load 0.4–0.6 mg thoracic (0.6–1.0 mg lumbar) at least 1 h before the end. Platelets, FFP and cryoprecipitate by laboratory tests.",
    positioning:
      "Supine with arms out on padded boards. Check and pad pressure points and protect the eyes; keep the patient covered and warm until prep.",
    concerns:
      "Sepsis and aspiration. Mortality 5–15% depending on the population; pneumonia, abscess, sepsis, wound infection, reperforation.",
    postop:
      "PACU then ward; NG suction. Extubate if stable, normothermic, cooperative, fully reversed and without pulmonary compromise. Watch for PONV, bleeding, VTE, ileus and hypothermia. Epidural or PCA with TAP blocks and nonopioids; PONV prophylaxis with dexamethasone and ondansetron. Early feeding, Foley removal and mobilization; DVT prophylaxis; CXR if a central line was placed.",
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
    procedure:
      "Open approaches are chosen for selected patients (e.g., previous upper abdominal surgery): Roux-en-Y gastric bypass (stapled small proximal pouch drained by a Roux limb), sleeve gastrectomy, biliopancreatic diversion with duodenal switch, or adjustable band. Midline incision, large table and heavy retractors; 2–3 h; blood loss under 500 mL; cefazolin 3 g IV (2 g if under 120 kg); heparin 5000 U subcutaneously 2 h before then every 12 h (boots may not fit). Allow about 20 min for closure. Pain score 7.",
    preop:
      "BMI over 40, or over 35 with comorbidity: OSA ± CO₂ retention (obesity hypoventilation: hypercarbia, polycythemia, pulmonary hypertension, CHF), hypertension (correct cuff size), LV dysfunction, CAD, diabetes, abnormal liver function (midazolam and vecuronium may last unpredictably long), GERD and hiatal hernia, high VTE risk, difficult IV access. Review weight-loss drugs: naltrexone-bupropion (Contrave) held several days before; sibutramine (dysrhythmias, hypertension); orlistat (fat-soluble vitamin and vitamin K deficiency). Prior bariatric surgery: protein, vitamin, iron and calcium deficiency. Airway exam; awake fiberoptic intubation if difficult. Tests: CXR, PFTs and room-air ABG, ECG, echo if dyspneic, fasting glucose, CBC. Avoid sedatives with OSA (midazolam 0.5–1.0 mg if very anxious); no IM injections; glycopyrrolate 0.2 mg IV 30 min before an awake fiberoptic intubation; sodium citrate 30 mL 10 min before induction; acetaminophen 1000 mg PO; aprepitant 40–80 mg PO with a history of severe PONV.",
    room: "Large OR table; standard monitors with correct-size cuff, urine output; arterial line if noninvasive pressure is unreliable. One or two 14–16 G IVs, warm fluids, balanced salt solution 10–15 mL/kg/h (third-space loss exceeds blood loss); type and screen for 2 U PRBC. Difficult-airway equipment; ramp to the sniffing position. Epidural kit (sitting placement before induction; confirm with 5–7 mL of 2% lidocaine).",
    airway:
      "Rapid-sequence induction with cricoid pressure: propofol 2–2.5 mg/kg lean body weight and succinylcholine 1 mg/kg total body weight; induction hypnotics and opioids by lean body weight. Mask ventilation and intubation may be difficult and desaturation is fast. Then OG or NG tube to empty the stomach.",
    maintenance:
      "FiO₂ 0.5–1.0 and tidal volume 10–12 mL/kg ideal body weight (IBW = height in cm − 100), as Jaffe states; the app's lung-protective tool uses 6–8 mL/kg predicted body weight. Volatile agents behave much as in non-obese patients. Epidural: 2% lidocaine with 1:200,000 epinephrine 3–5 mL thoracic (5–10 mL lumbar every 60 min) or infusion 3–5 mL/h thoracic, at about 75% of the usual dose; hydromorphone load 0.4–0.6 mg thoracic (0.6–1.0 mg lumbar) 1–2 h before the end; ephedrine 5–10 mg or phenylephrine 50–100 mcg for hypotension; minimize systemic sedatives with epidural opioids.",
    positioning:
      "Supine with reverse Trendelenburg and the head and shoulders ramped to the sniffing position; avoid Trendelenburg, which is poorly tolerated. Supine lowers FRC and worsens V/Q mismatch; 100% O₂ adds absorption atelectasis. Check and pad pressure points and protect the eyes.",
    concerns:
      "Aspiration and a difficult airway; hypoxemia from low FRC; VTE. Mortality 0.5–1.6%; wound infection 4–8%, anastomotic leak 3%, dehiscence 1.6%, PE 1–1.6%.",
    postop:
      "Extubate when stable, normothermic, alert, cooperative and fully reversed; elective ICU may be appropriate and postoperative ventilation may be needed after open surgery. Recover sitting up with supplemental O₂; watch for hypoxemia, hypercarbia and atelectasis; verify VTE prophylaxis. Epidural (hydromorphone 0.1–0.3 mg/h after the load, with a pain service) or PCA with TAP blocks and nonopioids; PONV prophylaxis with dexamethasone and ondansetron. ABG and CXR as needed.",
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
    procedure:
      "PEG: endoscope in the stomach, puncture under endoscopic guidance, tube pulled through from the mouth (you may be asked to inject air forcefully into the stomach); 0.5–1 h. Stamm: purse-strings around a tube through a small laparotomy or during another laparotomy; about 45 min. Janeway: a stapled gastric tube matured as a stoma for lifelong access; about 1 h. Minimal blood loss; ± cefazolin 1–2 g IV. Pain score PEG 1–2, open 4–5.",
    preop:
      "Often neurologically impaired (stroke, head trauma) with poor handling of secretions and high aspiration risk (check the gag reflex), or advanced cancer with obstruction or poor intake; frail, malnourished, hypovolemic and with electrolyte problems. Previous gastric surgery or esophageal or pharyngeal obstruction can make PEG difficult. Tests: CBC, electrolytes, BUN, creatinine, ECG, orthostatic vital signs; CXR to rule out pneumonia. Premedication by status: midazolam 0.25–0.5 mg or fentanyl 25–50 mcg IV.",
    room: "Standard monitors; one 18–20 G IV; balanced salt solution 5–8 mL/kg/h. For PEG: endoscope and percutaneous gastrostomy kit; propofol and fentanyl for MAC.",
    airway:
      "PEG: local anesthesia with MAC in most patients. Open: general anesthesia (local is possible in thin patients); consider rapid-sequence induction with cricoid pressure for aspiration risk, after restoring volume, titrating the induction dose.",
    maintenance:
      "MAC: propofol 25–150 mcg/kg/min and fentanyl 25–50 mcg IV titrated. General: standard maintenance with relaxation for closure of an open gastrostomy. Extubate after protective laryngeal reflexes return in anyone at aspiration risk. Surgeon infiltration; PONV prophylaxis with dexamethasone and ondansetron.",
    positioning:
      "Supine for all three techniques. Check and pad pressure points and protect the eyes, as for any ostomy procedure; blood loss is minimal.",
    concerns:
      "Aspiration pneumonia (2.2% open, 1.6% PEG), hemorrhage about 1%, wound infection 2.1–9% open, failure to function 2.2%. Mortality minimal.",
    postop:
      "Watch for aspiration, PONV and VTE. Multimodal analgesia for open gastrostomy (PCA or fixed-dose opioid with acetaminophen and NSAID, or TAP block).",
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
    procedure:
      "Removal of colon and rectum for ulcerative colitis, Crohn disease or familial polyposis: with an end ileostomy and perineal removal of the anus (two teams, sometimes finished prone), or restorative proctocolectomy with an ileal J-pouch stapled to the anal canal ± diverting loop ileostomy; open (midline) or laparoscopic. Splenic flexure mobilization can tear the spleen; entering the presacral venous plexus can cause massive bleeding; epinephrine solution may be injected under the rectal mucosa. Open 3–4 h, laparoscopic 4–5 h; blood loss 100–1000 mL (mostly pelvic and perineal); cefazolin 2 g with metronidazole 500 mg IV, or cefotetan 2 g IV. Pain score 8 open, 6 laparoscopic.",
    preop:
      "Cancer or IBD, elective or emergent. Obstruction, perforation or peritonitis: limited diaphragm movement (low tidal volume and FRC) means fast desaturation, so preoxygenate well and use rapid sequence; acidosis and electrolyte problems; hemodynamic instability with sepsis. Even elective patients may be hypovolemic (poor intake, vomiting, diarrhea, ACE inhibitors). Vomiting or NG suction gives metabolic alkalosis; diarrhea and bowel prep give acidosis. Anemia from chronic blood loss (masked by hemoconcentration), low albumin, coagulopathy from malabsorption. IBD: possible lung and liver involvement, arthritis with stiff neck. Tests: CBC, platelets, INR, BMP, ECG, ABG if septic; type and screen or cross. Patients on chronic steroids keep their daily dose and may need full stress dosing. Acetaminophen 1000 mg PO ± gabapentin 300 mg and/or celecoxib 200 mg; aprepitant 40 mg PO with a history of severe PONV; discuss a thoracic epidural for open surgery. IBD patients are often malnourished and anemic and on steroids, 6-mercaptopurine, azathioprine, anti-TNF or anti-integrin drugs (more infection and poor healing); they need DVT prophylaxis with heparin. Polyposis patients are usually healthy.",
    room: "Standard monitors and urine output; arterial line and CVP as the patient's status requires. One 18 G IV for elective cases, more and larger for emergencies or instability; balanced salt solution 5–10 mL/kg/h guided by goal-directed measures; warm fluids; type and screen or cross. Check IV access before draping (arms usually tucked for laparoscopy). Forced-air warming, warm room, patient covered until prep (hypothermia slows healing and raises infection risk). Two-table set-up for abdominal and perineal teams.",
    airway:
      "General anesthesia with tracheal intubation ± thoracic epidural for open procedures. Rapid-sequence induction with cricoid pressure for an acute abdomen (not needed in elective fasted patients without another reason); an NG tube may stay (suctioned) or be removed just before induction. Restore volume first; elderly or septic patients may still need vasopressors to offset the induction drugs.",
    maintenance:
      "Standard maintenance without nitrous oxide. Epidural: 0.125% bupivacaine 3–5 mL every 45–60 min or 1.5–2% lidocaine with 1:200,000 epinephrine 5–10 mL every 60–90 min, or 0.125% bupivacaine 4–8 mL/h; hydromorphone 0.4–0.8 mg epidural load 1–2 h before the end; watch for delayed respiratory depression and keep systemic sedatives low. Gastric tubes placed in the OR are usually removed at the end.",
    positioning:
      "Modified lithotomy in padded Allen stirrups, Foley catheter; steep Trendelenburg and reverse Trendelenburg for laparoscopy, with the patient secured (often on a beanbag); sometimes turned prone for the perineal part. Protect the peroneal nerves, pad pressure points and protect the eyes.",
    concerns:
      "Massive presacral bleeding, splenic injury, ureteral injury; septic shock and aspiration in emergencies. Mortality 2–5% for proctocolectomy in older or chronically ill patients, under 1% for IPAA. Small bowel obstruction 10–15%, stoma complications 20%, dyspareunia 5–30%, pelvic sepsis 0–4%, transient inability to void.",
    postop:
      "Extubate when stable, warm, alert, cooperative, fully reversed and breathing adequately. Third-space losses may need invasive monitoring, ICU and vasopressors in septic patients. Multimodal analgesia (epidural or PCA, NSAID, ketamine, gabapentin, acetaminophen, nerve blocks); PONV prophylaxis with dexamethasone and ondansetron; early feeding, Foley removal and mobilization; DVT prophylaxis; chewing gum may help bowel function. CBC, electrolytes, glucose; CXR if a central line was placed. Stretching of the small bowel mesentery in IPAA may cause PONV.",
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
    procedure:
      "Right or left hemicolectomy, sigmoid colectomy or abdominal colectomy with ileorectal anastomosis, for cancer or diverticulitis (also bleeding, ischemia, volvulus, IBD, trauma): mobilize colon and mesentery (protect the left ureter and duodenum), resect and join or make a stoma if unstable or inflamed. Laparoscopic CO₂ insufflation at 4–6 L/min to 15–20 mm Hg with steep position changes; conversion to open is possible. Obstruction: NG decompression and volume first, stent if possible. 1–3 h; blood loss 100–300 mL (500–2000 mL with splenic or vascular injury or reoperation); cefazolin 2 g with metronidazole 500 mg IV, or cefotetan 2 g IV. Pain score 8.",
    preop:
      "Cancer or IBD, elective or emergent. Obstruction, perforation or peritonitis: limited diaphragm movement (low tidal volume and FRC) means fast desaturation, so preoxygenate well and use rapid sequence; acidosis and electrolyte problems; hemodynamic instability with sepsis. Even elective patients may be hypovolemic (poor intake, vomiting, diarrhea, ACE inhibitors). Vomiting or NG suction gives metabolic alkalosis; diarrhea and bowel prep give acidosis. Anemia from chronic blood loss (masked by hemoconcentration), low albumin, coagulopathy from malabsorption. IBD: possible lung and liver involvement, arthritis with stiff neck. Tests: CBC, platelets, INR, BMP, ECG, ABG if septic; type and screen or cross. Patients on chronic steroids keep their daily dose and may need full stress dosing. Acetaminophen 1000 mg PO ± gabapentin 300 mg and/or celecoxib 200 mg; aprepitant 40 mg PO with a history of severe PONV; discuss a thoracic epidural for open surgery. Usually over 50 with age-related disease; right-sided cancers often present with anemia. Free perforation: resuscitate and give antibiotics before an emergency laparotomy.",
    room: "Standard monitors and urine output; arterial line and CVP as the patient's status requires. One 18 G IV for elective cases, more and larger for emergencies or instability; balanced salt solution 5–10 mL/kg/h guided by goal-directed measures; warm fluids; type and screen or cross. Check IV access before draping (arms usually tucked for laparoscopy). Forced-air warming, warm room, patient covered until prep (hypothermia slows healing and raises infection risk).",
    airway:
      "General anesthesia with tracheal intubation ± thoracic epidural for open procedures. Rapid-sequence induction with cricoid pressure for an acute abdomen (not needed in elective fasted patients without another reason); an NG tube may stay (suctioned) or be removed just before induction. Restore volume first; elderly or septic patients may still need vasopressors to offset the induction drugs.",
    maintenance:
      "Standard maintenance without nitrous oxide. Epidural: 0.125% bupivacaine 3–5 mL every 45–60 min or 1.5–2% lidocaine with 1:200,000 epinephrine 5–10 mL every 60–90 min, or 0.125% bupivacaine 4–8 mL/h; hydromorphone 0.4–0.8 mg epidural load 1–2 h before the end; watch for delayed respiratory depression and keep systemic sedatives low. Gastric tubes placed in the OR are usually removed at the end. Pneumoperitoneum raises intra-abdominal pressure (venous return, SVR, myocardial function) and pushes the diaphragm up (FRC below closing volume: atelectasis, hypoxemia, hypercarbia); steep positioning adds to this. Avoid long-acting anticholinergics.",
    positioning:
      "Supine or modified lithotomy; for laparoscopy steep Trendelenburg and reverse Trendelenburg, so secure the patient (beanbag) and tuck the arms after checking IV access. Pad pressure points and protect the eyes.",
    concerns:
      "Septic shock, aspiration, hemorrhage (splenic or hepatic flexure), bowel and ureteral injury, unresectable tumor. Mortality 0.5–2% (mostly from the disease); small bowel obstruction 5–10%, wound infection 4–10%, anastomotic leak 2–4%, dehiscence 1–2%, bleeding 1%, splenic injury 1%.",
    postop:
      "Extubate when stable, warm, alert, cooperative, fully reversed and breathing adequately. Third-space losses may need invasive monitoring, ICU and vasopressors in septic patients. Multimodal analgesia (epidural or PCA, NSAID, ketamine, gabapentin, acetaminophen, nerve blocks); PONV prophylaxis with dexamethasone and ondansetron; early feeding, Foley removal and mobilization; DVT prophylaxis; chewing gum may help bowel function. CBC, electrolytes, glucose; CXR if a central line was placed. ICU for the underlying disease if needed; NG only for obstruction.",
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
    procedure:
      "Loop stoma closure: circumstomal incision, bowel freed and closed or resected and rejoined; 45 min–1.5 h; about 25 mL blood loss. End stoma closure (usually after Hartmann's for perforated diverticulitis or obstructing cancer): laparoscopic or open, often after cystoscopy and bilateral ureteral stents, adhesiolysis and anastomosis; 1.5–3 h; 100–500 mL. Parastomal hernia: open, laparoscopic or robotic mesh repair, sometimes relocating the stoma; 1.5–3 h; under 100 mL. Cefazolin 2 g with metronidazole 500 mg IV, or cefotetan 2 g IV. Pain score 5 (loop), 8 (end), 6 (hernia).",
    preop:
      "Cancer or IBD, elective or emergent. Obstruction, perforation or peritonitis: limited diaphragm movement (low tidal volume and FRC) means fast desaturation, so preoxygenate well and use rapid sequence; acidosis and electrolyte problems; hemodynamic instability with sepsis. Even elective patients may be hypovolemic (poor intake, vomiting, diarrhea, ACE inhibitors). Vomiting or NG suction gives metabolic alkalosis; diarrhea and bowel prep give acidosis. Anemia from chronic blood loss (masked by hemoconcentration), low albumin, coagulopathy from malabsorption. IBD: possible lung and liver involvement, arthritis with stiff neck. Tests: CBC, platelets, INR, BMP, ECG, ABG if septic; type and screen or cross. Patients on chronic steroids keep their daily dose and may need full stress dosing. Acetaminophen 1000 mg PO ± gabapentin 300 mg and/or celecoxib 200 mg; aprepitant 40 mg PO with a history of severe PONV; discuss a thoracic epidural for open surgery. Loop ileostomy patients often had rectal cancer surgery with chemotherapy and radiation, or IPAA (younger).",
    room: "Standard monitors and urine output; arterial line and CVP as the patient's status requires. One 18 G IV for elective cases, more and larger for emergencies or instability; balanced salt solution 5–10 mL/kg/h guided by goal-directed measures; warm fluids; type and screen or cross. Check IV access before draping (arms usually tucked for laparoscopy). Forced-air warming, warm room, patient covered until prep (hypothermia slows healing and raises infection risk).",
    airway:
      "General anesthesia with tracheal intubation ± thoracic epidural for open procedures. Rapid-sequence induction with cricoid pressure for an acute abdomen (not needed in elective fasted patients without another reason); an NG tube may stay (suctioned) or be removed just before induction. Restore volume first; elderly or septic patients may still need vasopressors to offset the induction drugs.",
    maintenance:
      "Standard maintenance without nitrous oxide. Epidural: 0.125% bupivacaine 3–5 mL every 45–60 min or 1.5–2% lidocaine with 1:200,000 epinephrine 5–10 mL every 60–90 min, or 0.125% bupivacaine 4–8 mL/h; hydromorphone 0.4–0.8 mg epidural load 1–2 h before the end; watch for delayed respiratory depression and keep systemic sedatives low. Gastric tubes placed in the OR are usually removed at the end. End stoma closure needs relaxation to close the midline fascia.",
    positioning:
      "Supine for loop closure and hernia repair; modified lithotomy for end stoma closure. Pad pressure points, protect the eyes and peroneal nerves.",
    concerns:
      "Anastomotic leak, small bowel obstruction, wound infection; recurrent hernia. Mortality under 1% (loop), 1–3% (end), 1% (hernia).",
    postop:
      "Extubate when stable, warm, alert, cooperative, fully reversed and breathing adequately. Third-space losses may need invasive monitoring, ICU and vasopressors in septic patients. Multimodal analgesia (epidural or PCA, NSAID, ketamine, gabapentin, acetaminophen, nerve blocks); PONV prophylaxis with dexamethasone and ondansetron; early feeding, Foley removal and mobilization; DVT prophylaxis; chewing gum may help bowel function. CBC, electrolytes, glucose; CXR if a central line was placed.",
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
    procedure:
      "Full-thickness prolapse. Abdominal (open, laparoscopic or robotic) rectopexy, ± sigmoid resection or mesh sling (Ripstein), for younger or fit patients (lower recurrence). Perineal repair for elderly or high-risk patients: Altemeier perineal rectosigmoidectomy (enters the peritoneum) or Delorme mucosal sleeve and plication; usually prone, 60–90 min, usually under general anesthesia but possible under epidural or local with sedation for very high-risk patients.",
    preop:
      "Usually not bleeding or anemic (consider a CBC). Assess respiratory reserve: lithotomy is better tolerated than prone or jackknife if reserve is poor. The perineum is very painful, so patients may not be able to sit or lie for a spinal: give analgesia first and use lateral decubitus. Standard premedication; acetaminophen 1000 mg PO; aprepitant 40 mg PO with a history of severe PONV; discuss a lumbar epidural for postoperative pain where relevant. Agree the type and timing of anesthesia with the surgeon. Mostly women in their 60s–70s (women 4:1), often with fecal and urinary incontinence; check comorbidities, which drive the choice of approach.",
    room: "Standard monitors; one 18–20 G IV (more for larger procedures); balanced salt solution 3–5 mL/kg/h, kept modest because urinary retention is common after anorectal surgery. Blood rarely needed. A bed or gurney ready to turn the patient supine quickly; chest supports or bolsters for jackknife.",
    airway:
      "Sedation (MAC), general or spinal anesthesia; epidural is less used and may spare the perineum. MAC with the surgeon's perirectal or four-quadrant pudendal block: the injection hurts, so cover it with titrated propofol, remifentanil, alfentanil or ketamine (ketamine may need an anticholinergic for salivation). General: LMA or tube with standard induction; consider intubation if the airway is a concern in prone or jackknife. Spinal (sitting, lateral, prone or jackknife) to L1–L2, e.g., bupivacaine 8–12 mg: keep head up with hyperbaric and head down with hypobaric solutions to limit spread.",
    maintenance:
      "Standard maintenance, or titrated sedation; be ready to convert from MAC to general anesthesia if apnea or airway problems occur. Surgeon infiltration; IV acetaminophen if the oral dose was over 6 h ago; PONV prophylaxis with dexamethasone and ondansetron.",
    positioning:
      "Prone jackknife or lithotomy (surgeon's choice). Jackknife: chest supports or bolsters for ventilation, arms, genitals and eyes and ears checked after turning, stoma bags emptied before turning. Lithotomy: protect the peroneal nerve (foot drop); position the arms to avoid plexus stretch. Pad all pressure points. Abdominal rectopexy is done supine or in lithotomy as for colectomy.",
    concerns:
      "Prone airway management in elderly patients; conversion from MAC to general; nerve injury from positioning; the peritoneum is entered during perineal rectosigmoidectomy.",
    postop:
      "Urinary retention is common, especially after spinal: catheterize until voiding returns; limiting IV fluid helps prevent it. Multimodal analgesia (NSAID, ketamine, gabapentin, acetaminophen ± opioid, or epidural); PONV protocol; early feeding and mobilization.",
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
    procedure:
      "Local excision of rectal adenomas, carcinoid, endometrioma or solitary ulcer (full thickness if malignancy is suspected), after full bowel prep, with an anal block of 0.25% bupivacaine with 1:200,000 epinephrine. TEM/TAMIS for larger or higher lesions: operating proctoscope or port, CO₂ insufflation of the rectum (absorbed and exhaled), patient positioned so the lesion is posterior. Transsacral (Kraske, prone jackknife; coccyx may be removed; more pain and complications) and transsphincteric (York-Mason; risk of incontinence) approaches give wider exposure.",
    preop:
      "Usually not bleeding or anemic (consider a CBC). Assess respiratory reserve: lithotomy is better tolerated than prone or jackknife if reserve is poor. The perineum is very painful, so patients may not be able to sit or lie for a spinal: give analgesia first and use lateral decubitus. Standard premedication; acetaminophen 1000 mg PO; aprepitant 40 mg PO with a history of severe PONV; discuss a lumbar epidural for postoperative pain where relevant. Agree the type and timing of anesthesia with the surgeon.",
    room: "Standard monitors; one 18–20 G IV (more for larger procedures); balanced salt solution 3–5 mL/kg/h, kept modest because urinary retention is common after anorectal surgery. Blood rarely needed. A bed or gurney ready to turn the patient supine quickly; chest supports or bolsters for jackknife. CO₂ insufflated into the rectum during TEM/TAMIS is absorbed and exhaled.",
    airway:
      "Sedation (MAC), general or spinal anesthesia; epidural is less used and may spare the perineum. MAC with the surgeon's perirectal or four-quadrant pudendal block: the injection hurts, so cover it with titrated propofol, remifentanil, alfentanil or ketamine (ketamine may need an anticholinergic for salivation). General: LMA or tube with standard induction; consider intubation if the airway is a concern in prone or jackknife. Spinal (sitting, lateral, prone or jackknife) to L1–L2, e.g., bupivacaine 8–12 mg: keep head up with hyperbaric and head down with hypobaric solutions to limit spread.",
    maintenance:
      "Standard maintenance, or titrated sedation; be ready to convert from MAC to general anesthesia if apnea or airway problems occur. Surgeon infiltration; IV acetaminophen if the oral dose was over 6 h ago; PONV prophylaxis with dexamethasone and ondansetron.",
    positioning:
      "Prone jackknife or lithotomy (surgeon's choice). Jackknife: chest supports or bolsters for ventilation, arms, genitals and eyes and ears checked after turning, stoma bags emptied before turning. Lithotomy: protect the peroneal nerve (foot drop); position the arms to avoid plexus stretch. Pad all pressure points. TEM/TAMIS may need prone, lithotomy or right or left lateral decubitus.",
    concerns:
      "Airway in prone or lateral positions; CO₂ absorption during TEM/TAMIS; wound infection, fecal fistula and incontinence after transsacral or transsphincteric approaches.",
    postop:
      "Urinary retention is common, especially after spinal: catheterize until voiding returns; limiting IV fluid helps prevent it. Multimodal analgesia (NSAID, ketamine, gabapentin, acetaminophen ± opioid, or epidural); PONV protocol; early feeding and mobilization.",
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
    procedure:
      "Lay open (fistulotomy, often marsupialized) or excise (fistulectomy) a cryptoglandular tract; when cutting the sphincter would risk incontinence: seton, advancement flap, fistula plug or LIFT (ligation of the intersphincteric tract). Crohn fistulas: drainage and a long-term seton; only superficial tracts are laid open. Local anesthesia suits most; some need regional or general anesthesia because depth and course are unknown until explored.",
    preop:
      "Usually not bleeding or anemic (consider a CBC). Assess respiratory reserve: lithotomy is better tolerated than prone or jackknife if reserve is poor. The perineum is very painful, so patients may not be able to sit or lie for a spinal: give analgesia first and use lateral decubitus. Standard premedication; acetaminophen 1000 mg PO; aprepitant 40 mg PO with a history of severe PONV; discuss a lumbar epidural for postoperative pain where relevant. Agree the type and timing of anesthesia with the surgeon. Ages 20s–70s, men 2:1; Crohn disease, trauma, radiation or cancer in some.",
    room: "Standard monitors; one 18–20 G IV (more for larger procedures); balanced salt solution 3–5 mL/kg/h, kept modest because urinary retention is common after anorectal surgery. Blood rarely needed. A bed or gurney ready to turn the patient supine quickly; chest supports or bolsters for jackknife.",
    airway:
      "Sedation (MAC), general or spinal anesthesia; epidural is less used and may spare the perineum. MAC with the surgeon's perirectal or four-quadrant pudendal block: the injection hurts, so cover it with titrated propofol, remifentanil, alfentanil or ketamine (ketamine may need an anticholinergic for salivation). General: LMA or tube with standard induction; consider intubation if the airway is a concern in prone or jackknife. Spinal (sitting, lateral, prone or jackknife) to L1–L2, e.g., bupivacaine 8–12 mg: keep head up with hyperbaric and head down with hypobaric solutions to limit spread.",
    maintenance:
      "Standard maintenance, or titrated sedation; be ready to convert from MAC to general anesthesia if apnea or airway problems occur. Surgeon infiltration; IV acetaminophen if the oral dose was over 6 h ago; PONV prophylaxis with dexamethasone and ondansetron.",
    positioning:
      "Prone jackknife or lithotomy (surgeon's choice). Jackknife: chest supports or bolsters for ventilation, arms, genitals and eyes and ears checked after turning, stoma bags emptied before turning. Lithotomy: protect the peroneal nerve (foot drop); position the arms to avoid plexus stretch. Pad all pressure points.",
    concerns:
      "Painful block injection needing deep sedation; apnea and conversion to general anesthesia; positioning nerve injury.",
    postop:
      "Urinary retention is common, especially after spinal: catheterize until voiding returns; limiting IV fluid helps prevent it. Multimodal analgesia (NSAID, ketamine, gabapentin, acetaminophen ± opioid, or epidural); PONV protocol; early feeding and mobilization.",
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
    procedure:
      "Excisional hemorrhoidectomy of each symptomatic column with mucosal bridges left between them (30–90 min, under 100 mL), or stapled hemorrhoidopexy, which lifts the prolapse with a circular stapler 3–4 cm above the dentate line (10–20 min, about 100 mL; vaginal wall checked in women), or Doppler-guided dearterialization (THD, causing tenesmus). Prone jackknife, lithotomy or left lateral; no antibiotics. Pain score 9 (excisional), 5 (stapled).",
    preop:
      "Usually not bleeding or anemic (consider a CBC). Assess respiratory reserve: lithotomy is better tolerated than prone or jackknife if reserve is poor. The perineum is very painful, so patients may not be able to sit or lie for a spinal: give analgesia first and use lateral decubitus. Standard premedication; acetaminophen 1000 mg PO; aprepitant 40 mg PO with a history of severe PONV; discuss a lumbar epidural for postoperative pain where relevant. Agree the type and timing of anesthesia with the surgeon.",
    room: "Standard monitors; one 18–20 G IV (more for larger procedures); balanced salt solution 3–5 mL/kg/h, kept modest because urinary retention is common after anorectal surgery. Blood rarely needed. A bed or gurney ready to turn the patient supine quickly; chest supports or bolsters for jackknife.",
    airway:
      "Sedation (MAC), general or spinal anesthesia; epidural is less used and may spare the perineum. MAC with the surgeon's perirectal or four-quadrant pudendal block: the injection hurts, so cover it with titrated propofol, remifentanil, alfentanil or ketamine (ketamine may need an anticholinergic for salivation). General: LMA or tube with standard induction; consider intubation if the airway is a concern in prone or jackknife. Spinal (sitting, lateral, prone or jackknife) to L1–L2, e.g., bupivacaine 8–12 mg: keep head up with hyperbaric and head down with hypobaric solutions to limit spread.",
    maintenance:
      "Standard maintenance, or titrated sedation; be ready to convert from MAC to general anesthesia if apnea or airway problems occur. Surgeon infiltration; IV acetaminophen if the oral dose was over 6 h ago; PONV prophylaxis with dexamethasone and ondansetron.",
    positioning:
      "Prone jackknife or lithotomy (surgeon's choice). Jackknife: chest supports or bolsters for ventilation, arms, genitals and eyes and ears checked after turning, stoma bags emptied before turning. Lithotomy: protect the peroneal nerve (foot drop); position the arms to avoid plexus stretch. Pad all pressure points. Left lateral decubitus is also used.",
    concerns:
      "Urinary retention 15–30%, incontinence 1–6%, bleeding 2–5%, stricture 2–5%, infection 1–2%; severe pain after excision.",
    postop:
      "Urinary retention is common, especially after spinal: catheterize until voiding returns; limiting IV fluid helps prevent it. Multimodal analgesia (NSAID, ketamine, gabapentin, acetaminophen ± opioid, or epidural); PONV protocol; early feeding and mobilization. Sitz baths, fluids and fiber.",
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
    procedure:
      "Overlapping sphincteroplasty for an identified sphincter defect (1–2 h); Parks postanal repair (about 1 h, limited success); Thiersch encircling mesh for debilitated patients with prolapse or incontinence (30–45 min, high complication rate). Circumanal incisions; urinary catheter and full bowel prep for sphincteroplasty; blood loss under 100 mL; ertapenem 1 g IV or a second-generation cephalosporin. Pain score 8, 7 and 6.",
    preop:
      "Usually not bleeding or anemic (consider a CBC). Assess respiratory reserve: lithotomy is better tolerated than prone or jackknife if reserve is poor. The perineum is very painful, so patients may not be able to sit or lie for a spinal: give analgesia first and use lateral decubitus. Standard premedication; acetaminophen 1000 mg PO; aprepitant 40 mg PO with a history of severe PONV; discuss a lumbar epidural for postoperative pain where relevant. Agree the type and timing of anesthesia with the surgeon. Women 4:1; bimodal: 30s–40s after obstetric injury, fistulotomy or trauma, and 60s–80s with pudendal neuropathy and pelvic floor atrophy.",
    room: "Standard monitors; one 18–20 G IV (more for larger procedures); balanced salt solution 3–5 mL/kg/h, kept modest because urinary retention is common after anorectal surgery. Blood rarely needed. A bed or gurney ready to turn the patient supine quickly; chest supports or bolsters for jackknife.",
    airway:
      "Sedation (MAC), general or spinal anesthesia; epidural is less used and may spare the perineum. MAC with the surgeon's perirectal or four-quadrant pudendal block: the injection hurts, so cover it with titrated propofol, remifentanil, alfentanil or ketamine (ketamine may need an anticholinergic for salivation). General: LMA or tube with standard induction; consider intubation if the airway is a concern in prone or jackknife. Spinal (sitting, lateral, prone or jackknife) to L1–L2, e.g., bupivacaine 8–12 mg: keep head up with hyperbaric and head down with hypobaric solutions to limit spread.",
    maintenance:
      "Standard maintenance, or titrated sedation; be ready to convert from MAC to general anesthesia if apnea or airway problems occur. Surgeon infiltration; IV acetaminophen if the oral dose was over 6 h ago; PONV prophylaxis with dexamethasone and ondansetron.",
    positioning:
      "Prone jackknife or lithotomy (surgeon's choice). Jackknife: chest supports or bolsters for ventilation, arms, genitals and eyes and ears checked after turning, stoma bags emptied before turning. Lithotomy: protect the peroneal nerve (foot drop); position the arms to avoid plexus stretch. Pad all pressure points.",
    concerns:
      "Prone airway management; positioning nerve injury. Incontinence unimproved in 20% after sphincteroplasty (60–80% after Parks); Thiersch erosion 30–60% and obstructed defecation 20–40%; prolonged wound healing 20%.",
    postop:
      "Urinary retention is common, especially after spinal: catheterize until voiding returns; limiting IV fluid helps prevent it. Multimodal analgesia (NSAID, ketamine, gabapentin, acetaminophen ± opioid, or epidural); PONV protocol; early feeding and mobilization. Sitz baths early; fiber and stool softener later.",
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
    procedure:
      "Anatomic (hilar dissection first) or nonanatomic (tumor with a 1–2 cm margin, favored in cirrhosis) resection for HCC, metastases (mostly colorectal) or adenoma, with intraoperative ultrasound, ablation devices, water-jet or ultrasonic dissection; a Pringle maneuver may be used. Bleeding comes from intrahepatic portal and hepatic veins and can be massive within minutes. Laparoscopic minor resections use 10–14 mm Hg pneumoperitoneum with CVP under 5 mm Hg. Upper midline with right subcostal extension; right or left lobectomy or trisegmentectomy 3–8 h (blood loss 50–800 mL), left lateral segmentectomy under 3 h; vancomycin or cefazolin IV; grounding pads for possible ablation. Pain score 7–8.",
    preop:
      "Primary or metastatic tumors (usually colorectal); liver function is often normal outside cirrhosis. Ascites can compromise breathing (CXR). Assess volume status before induction (skin turgor, urine output, orthostatic BP and HR); tumors near major vessels can impede venous return (CT/MRI). Coagulopathy depends on how much function is lost (the liver makes every factor except VIII). Abnormal LFTs in an elective case need a full workup first (old results, hepatitis serology, ultrasound for cholestasis): surgery during acute hepatitis carries high mortality. Tests: LFTs, albumin, CBC, PT, PTT, platelets, imaging; type and cross 2–4 U PRBC. Midazolam 1–2 mg IV; vitamin K 10 mg IV or PO 24 h before if PT is much prolonged, FFP for rapid correction; LMWH is often started 2–12 h before; aprepitant 40–80 mg PO with a history of severe PONV; discuss a TAP block (an epidural carries hematoma risk if coagulopathy develops). Cirrhotic patients with platelets under 80,000, portal hypertension with varices, ascites, low albumin or a prolonged INR are usually not candidates for major resection.",
    room: "Standard monitors, urine output, arterial line ± CVP and TEE (place them before resection starts if its extent is unknown). Two 14–16 G IVs, fluid warmer, humidified gases, rapid-transfusion device; balanced salt solution 10–20 mL/kg/h guided by goal-directed measures; at least 2 U PRBC ahead, with FFP and platelets available. No cell saver with cancer. Phenylephrine and epinephrine infusions ready. Forced-air warmer.",
    airway:
      "General anesthesia with tracheal intubation and standard induction after restoring volume. Rapid-sequence induction with cricoid pressure for trauma or ascites; etomidate 0.2–0.4 mg/kg or ketamine 1–3 mg/kg instead of propofol if unstable.",
    maintenance:
      "Standard maintenance; nitrous oxide only if bowel distension will not hamper exposure. Low CVP (under 5 mm Hg) reduces hepatic venous congestion and bleeding but raises the risk of renal failure; euvolemia (CVP 7–10 mm Hg) bleeds more. For total vascular exclusion, raise CVP to at least 12 mm Hg with rapid fluid before clamping. After a major resection, cardiac output and heart rate rise and SVR falls. Note the duration of any Pringle maneuver (most tolerate 15–20 min). Extensive microwave or radiofrequency ablation can cause hemoglobinuria: mannitol and furosemide reduce the risk of acute tubular necrosis.",
    positioning:
      "Supine with arms out on padded boards; check and pad pressure points and protect the eyes. Keep core temperature normal throughout with forced air and warmed fluids.",
    concerns:
      "Massive hemorrhage within minutes from intrahepatic portal and hepatic veins; coagulopathy; postoperative liver dysfunction. Mortality under 2–5% (left lateral under 1%); ascites 10–30%, wound infection 5–10%, liver failure under 5%, bile leak under 5%, postoperative bleeding under 2–5%.",
    postop:
      "Most go to PACU then ward and home in 4–5 days in Jaffe's surgeon's experience. ICU after major resections; consider staying ventilated after major blood loss. Liver function may worsen after surgery even if normal before (loss of mass, ischemia from occlusion); watch for hypoglycemia, electrolyte imbalance, hypothermia, DIC and bleeding. Over 90% develop some respiratory complication (atelectasis, effusion, pneumonia). PCA with TAP blocks and nonopioids; IV acetaminophen only as liver function allows; PONV prophylaxis with dexamethasone and ondansetron; maintain normoglycemia; DVT prophylaxis; ABG and CXR.",
    sources: ["jaffe6-7.5"],
    related: [
      "setup-donor-hepatectomy",
      "massive-transfusion",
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
    procedure:
      "Suture, packing, inflow occlusion (Pringle) or resection of devitalized liver for lacerations still bleeding after observation or embolization; hepatic vein clamping for back-bleeding; if bleeding cannot be controlled, pack and close with removal at 48–72 h. Midline incision; 1–2 h; blood loss about 300–2000 mL; cefazolin 2 g IV. Pain score 7–9.",
    preop:
      "Bleeding liver laceration after trauma (blunt or penetrating), surgery, adenoma or needle biopsy. Assess volume status (BP, HR, orthostatic signs, urine output) and restore it; coagulopathy follows the extent of hepatic injury and transfusion; type and cross at least 2–4 U PRBC; CBC, PT, PTT, platelets. Trauma patients need rapid-sequence induction (full stomach). See also the liver and spleen trauma setup.",
    room: "Standard monitors, urine output, arterial line ± CVP and TEE (place them before resection starts if its extent is unknown). Two 14–16 G IVs, fluid warmer, humidified gases, rapid-transfusion device; balanced salt solution 10–20 mL/kg/h guided by goal-directed measures; at least 2 U PRBC ahead, with FFP and platelets available. No cell saver with cancer. Phenylephrine and epinephrine infusions ready. Forced-air warmer.",
    airway:
      "General anesthesia with tracheal intubation and standard induction after restoring volume. Rapid-sequence induction with cricoid pressure for trauma or ascites; etomidate 0.2–0.4 mg/kg or ketamine 1–3 mg/kg instead of propofol if unstable.",
    maintenance:
      "Standard maintenance; nitrous oxide only if bowel distension will not hamper exposure. Low CVP (under 5 mm Hg) reduces hepatic venous congestion and bleeding but raises the risk of renal failure; euvolemia (CVP 7–10 mm Hg) bleeds more. For total vascular exclusion, raise CVP to at least 12 mm Hg with rapid fluid before clamping. After a major resection, cardiac output and heart rate rise and SVR falls. Note the duration of any Pringle maneuver (most tolerate 15–20 min).",
    positioning:
      "Supine; check and pad pressure points and protect the eyes. Correct hypothermia, which drives coagulopathy.",
    concerns:
      "Continued bleeding 2–3%, biliary fistula, perihepatic abscess, intrahepatic hematoma, arterioportal fistula, hepatic and renal failure. Mortality 1–2%.",
    postop:
      "ICU after major resections; consider staying ventilated after major blood loss. Liver function may worsen after surgery even if normal before (loss of mass, ischemia from occlusion); watch for hypoglycemia, electrolyte imbalance, hypothermia, DIC and bleeding. Over 90% develop some respiratory complication (atelectasis, effusion, pneumonia). PCA with TAP blocks and nonopioids; IV acetaminophen only as liver function allows; PONV prophylaxis with dexamethasone and ondansetron; maintain normoglycemia; DVT prophylaxis; ABG and CXR.",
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
    procedure:
      "Now rare: for difficult gallbladders (inflammation, adhesions, coagulopathy, cirrhosis) or conversion from laparoscopy (about 5%), sometimes urgently after an injury with bleeding or sepsis. Right subcostal, paramedian or midline incision; ± cholangiogram (adds 10–15 min); common duct exploration through a choledochotomy closed over a T-tube adds 30 min to over 1 h. 45–90 min (exploration 1–2.5 h); blood loss minimal to 250 mL; ampicillin, piperacillin or mezlocillin 1–3 g IV ± gentamicin, or cefotetan 2 g IV. Pain score 6–7.",
    preop:
      "Very mixed group. Cirrhosis, even mild, raises the risk (hemorrhage, postoperative liver failure); bile duct tumor patients are usually jaundiced and may have a transhepatic drain or stent. Pain splints breathing; tachypnea and respiratory alkalosis may mean sepsis or just pain. Dehydration from fever and vomiting: check orthostatic BP and HR and give fluid (10–15 mL/kg before induction may be needed). Epigastric pain can mimic myocardial ischemia (ECG). Peritonitis with ileus: full-stomach precautions (laparoscopy contraindicated). Obstructive jaundice: oral bile salts or lactulose may help prevent postoperative renal insufficiency; vitamin K if PT is prolonged (10 mg IV or SC; or 10 mg/d PO or IM for 3 days). Tests: CBC with differential and platelets, coagulation, bilirubin, AST, ALT, alkaline phosphatase, albumin, UA, ECG; type and screen. Ranitidine 50 mg IV if at risk of aspiration; acetaminophen 1000 mg PO; aprepitant 40 mg PO with a history of severe PONV; discuss TAP or thoracic epidural.",
    room: "Standard monitors; one or two 16–18 G IVs sized to the risk of blood loss; balanced salt solution 5–8 mL/kg/h guided by goal-directed measures; type and screen. C-arm for cholangiography.",
    airway:
      "General anesthesia with tracheal intubation: standard induction, or rapid-sequence induction if at risk of aspiration. Jaffe notes meperidine 0.5–0.6 mg/kg IV is thought to cause less sphincter of Oddi spasm than other opioids; opioid-induced spasm (which can spoil a cholangiogram) can be reversed with naloxone in 40 mcg increments, and atropine 0.4–0.6 mg or glycopyrrolate 0.2–0.3 mg may help.",
    maintenance:
      "Standard maintenance with muscle relaxation (needed for exposure and closure). Extubate awake with reflexes back if aspiration was a risk. Surgeon infiltration or TAP block; IV acetaminophen if the oral dose was over 4–6 h ago; PONV prophylaxis with dexamethasone and ondansetron.",
    positioning:
      "Supine with arms out on padded boards; check and pad pressure points and protect the eyes. Leave room for intraoperative x-ray if a cholangiogram is planned.",
    concerns:
      "Bile leak 0–9%, pancreatitis 0–5%, bile duct injury up to 0.25%; cardiac and respiratory complications are rare but the leading cause of death. Mortality 0.1% under 50 and 0.5% over 50 for cholecystectomy; duct exploration 0–1.5% under 60 and 5% in the elderly.",
    postop:
      "Monitor for hypoxemia from ventilatory impairment and atelectasis; give oxygen; CXR if pneumothorax or subcutaneous emphysema is suspected. PCA with nonopioids and TAP block or epidural; avoid prolonged meperidine PCA (normeperidine seizures). PONV protocol; early feeding, Foley removal and mobilization; DVT prophylaxis. PACU then ward.",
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
    procedure:
      "Under general anesthesia through an upper midline or right subcostal incision: Roux-en-Y choledochojejunostomy or hepaticojejunostomy (the standard, often for bile duct injury after laparoscopic cholecystectomy; deep porta hepatis dissection, often with adhesions), cholecystojejunostomy (palliation of malignant distal obstruction), or transduodenal sphincteroplasty after failed ERCP. Previous right upper quadrant surgery or cirrhosis lengthens the case and raises blood loss. Stay 5–7 days after sphincteroplasty.",
    preop:
      "Very mixed group. Cirrhosis, even mild, raises the risk (hemorrhage, postoperative liver failure); bile duct tumor patients are usually jaundiced and may have a transhepatic drain or stent. Pain splints breathing; tachypnea and respiratory alkalosis may mean sepsis or just pain. Dehydration from fever and vomiting: check orthostatic BP and HR and give fluid (10–15 mL/kg before induction may be needed). Epigastric pain can mimic myocardial ischemia (ECG). Peritonitis with ileus: full-stomach precautions (laparoscopy contraindicated). Obstructive jaundice: oral bile salts or lactulose may help prevent postoperative renal insufficiency; vitamin K if PT is prolonged (10 mg IV or SC; or 10 mg/d PO or IM for 3 days). Tests: CBC with differential and platelets, coagulation, bilirubin, AST, ALT, alkaline phosphatase, albumin, UA, ECG; type and screen. Ranitidine 50 mg IV if at risk of aspiration; acetaminophen 1000 mg PO; aprepitant 40 mg PO with a history of severe PONV; discuss TAP or thoracic epidural. Jaundice, fat-soluble vitamin deficiency, malnutrition and pancreatic cancer are common; most have had several stents or drains, with colonized bile and earlier cholangitis.",
    room: "Standard monitors; one or two 16–18 G IVs sized to the risk of blood loss; balanced salt solution 5–8 mL/kg/h guided by goal-directed measures; type and screen. C-arm for cholangiography.",
    airway:
      "General anesthesia with tracheal intubation: standard induction, or rapid-sequence induction if at risk of aspiration. Jaffe notes meperidine 0.5–0.6 mg/kg IV is thought to cause less sphincter of Oddi spasm than other opioids; opioid-induced spasm (which can spoil a cholangiogram) can be reversed with naloxone in 40 mcg increments, and atropine 0.4–0.6 mg or glycopyrrolate 0.2–0.3 mg may help.",
    maintenance:
      "Standard maintenance with muscle relaxation (needed for exposure and closure). Extubate awake with reflexes back if aspiration was a risk. Surgeon infiltration or TAP block; IV acetaminophen if the oral dose was over 4–6 h ago; PONV prophylaxis with dexamethasone and ondansetron. Bacteremia is common when stents are manipulated: watch for sepsis.",
    positioning:
      "Supine with arms out on padded boards; check and pad pressure points and protect the eyes. Leave room for intraoperative x-ray if a cholangiogram is planned.",
    concerns:
      "Bacteremia and sepsis from colonized stents; bleeding with cirrhosis or reoperation; morbidity follows the indication more than the procedure.",
    postop:
      "Monitor for hypoxemia from ventilatory impairment and atelectasis; give oxygen; CXR if pneumothorax or subcutaneous emphysema is suspected. PCA with nonopioids and TAP block or epidural; avoid prolonged meperidine PCA (normeperidine seizures). PONV protocol; early feeding, Foley removal and mobilization; DVT prophylaxis.",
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
    procedure:
      "Proximal (Klatskin) and mid-duct tumors: bile duct excision to the hepatic bifurcation with Roux-en-Y hepaticojejunostomy, often with a major hepatic resection (always assume it); distal tumors: pancreaticoduodenectomy (see the Whipple setup). Many prove unresectable at operation; intraoperative radiation may be used. Long midline or subcostal incision; 3–8 h; blood loss 500–5000 mL; ampicillin, piperacillin or mezlocillin 1–3 g IV ± gentamicin, or cefotetan 2 g IV, plus fluconazole 200 mg IV, adjusted to bile cultures. Pain score 7–8.",
    preop:
      "Very mixed group. Cirrhosis, even mild, raises the risk (hemorrhage, postoperative liver failure); bile duct tumor patients are usually jaundiced and may have a transhepatic drain or stent. Pain splints breathing; tachypnea and respiratory alkalosis may mean sepsis or just pain. Dehydration from fever and vomiting: check orthostatic BP and HR and give fluid (10–15 mL/kg before induction may be needed). Epigastric pain can mimic myocardial ischemia (ECG). Peritonitis with ileus: full-stomach precautions (laparoscopy contraindicated). Obstructive jaundice: oral bile salts or lactulose may help prevent postoperative renal insufficiency; vitamin K if PT is prolonged (10 mg IV or SC; or 10 mg/d PO or IM for 3 days). Tests: CBC with differential and platelets, coagulation, bilirubin, AST, ALT, alkaline phosphatase, albumin, UA, ECG; type and screen. Ranitidine 50 mg IV if at risk of aspiration; acetaminophen 1000 mg PO; aprepitant 40 mg PO with a history of severe PONV; discuss TAP or thoracic epidural. Often a preoperative transhepatic drain; colonized bile with bacteremia on manipulation; vitamin K deficiency with coagulopathy; associated ulcerative colitis or sclerosing cholangitis.",
    room: "Standard monitors; large-bore IV access sized to blood loss of up to 5000 mL, with invasive monitoring as for hepatic resection when the liver is resected; balanced salt solution 5–8 mL/kg/h guided by goal-directed measures; type and screen. C-arm for cholangiography. Blood products available.",
    airway:
      "General anesthesia with tracheal intubation: standard induction, or rapid-sequence induction if at risk of aspiration. Jaffe notes meperidine 0.5–0.6 mg/kg IV is thought to cause less sphincter of Oddi spasm than other opioids; opioid-induced spasm (which can spoil a cholangiogram) can be reversed with naloxone in 40 mcg increments, and atropine 0.4–0.6 mg or glycopyrrolate 0.2–0.3 mg may help.",
    maintenance:
      "Standard maintenance with muscle relaxation (needed for exposure and closure). Extubate awake with reflexes back if aspiration was a risk. Surgeon infiltration or TAP block; IV acetaminophen if the oral dose was over 4–6 h ago; PONV prophylaxis with dexamethasone and ondansetron. Manage as for hepatic resection if the liver is resected (CVP, blood ready). NG suction at the end.",
    positioning:
      "Supine with arms out on padded boards; check and pad pressure points and protect the eyes; warm the patient for a long case.",
    concerns:
      "Major hemorrhage (higher with liver resection or portal hypertension), sepsis, anastomotic leak, wound infection, liver failure, VTE; long-standing obstruction may cause liver atrophy and portal venous compromise. Mortality 5–10%.",
    postop:
      "ICU after surgery. Monitor for hypoxemia from ventilatory impairment and atelectasis; give oxygen; CXR if pneumothorax or subcutaneous emphysema is suspected. PCA with nonopioids and TAP block or epidural; avoid prolonged meperidine PCA (normeperidine seizures). PONV protocol; early feeding, Foley removal and mobilization; DVT prophylaxis.",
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
    procedure:
      "Excision of the cyst (usually fusiform dilatation of the extrahepatic ducts) with the gallbladder, guided by cholangiogram, often to the hepatic bifurcation, with a Roux-en-Y hepaticojejunostomy; cyst-enteric bypass is now rare. Reoperations after earlier bypass are harder. Midline or right subcostal incision; 2–4 h; blood loss about 250 mL (more with reoperation); ampicillin, piperacillin or mezlocillin 1–3 g IV ± gentamicin, or cefotetan 2 g IV. Pain score 5–7.",
    preop:
      "Very mixed group. Cirrhosis, even mild, raises the risk (hemorrhage, postoperative liver failure); bile duct tumor patients are usually jaundiced and may have a transhepatic drain or stent. Pain splints breathing; tachypnea and respiratory alkalosis may mean sepsis or just pain. Dehydration from fever and vomiting: check orthostatic BP and HR and give fluid (10–15 mL/kg before induction may be needed). Epigastric pain can mimic myocardial ischemia (ECG). Peritonitis with ileus: full-stomach precautions (laparoscopy contraindicated). Obstructive jaundice: oral bile salts or lactulose may help prevent postoperative renal insufficiency; vitamin K if PT is prolonged (10 mg IV or SC; or 10 mg/d PO or IM for 3 days). Tests: CBC with differential and platelets, coagulation, bilirubin, AST, ALT, alkaline phosphatase, albumin, UA, ECG; type and screen. Ranitidine 50 mg IV if at risk of aspiration; acetaminophen 1000 mg PO; aprepitant 40 mg PO with a history of severe PONV; discuss TAP or thoracic epidural. Classically children (about 60% under 10), now also adults with colic, pancreatitis or cholangitis; women 3:1; secondary biliary cirrhosis with long obstruction.",
    room: "Standard monitors; one or two 16–18 G IVs sized to the risk of blood loss; balanced salt solution 5–8 mL/kg/h guided by goal-directed measures; type and screen. C-arm for cholangiography.",
    airway:
      "General anesthesia with tracheal intubation: standard induction, or rapid-sequence induction if at risk of aspiration. Jaffe notes meperidine 0.5–0.6 mg/kg IV is thought to cause less sphincter of Oddi spasm than other opioids; opioid-induced spasm (which can spoil a cholangiogram) can be reversed with naloxone in 40 mcg increments, and atropine 0.4–0.6 mg or glycopyrrolate 0.2–0.3 mg may help.",
    maintenance:
      "Standard maintenance with muscle relaxation (needed for exposure and closure). Extubate awake with reflexes back if aspiration was a risk. Surgeon infiltration or TAP block; IV acetaminophen if the oral dose was over 4–6 h ago; PONV prophylaxis with dexamethasone and ondansetron. NG suction at the end.",
    positioning:
      "Supine with arms out on padded boards; check and pad pressure points and protect the eyes. Leave room for intraoperative x-ray if a cholangiogram is planned.",
    concerns:
      "Anastomotic leak, wound infection, pulmonary complications, pancreatitis; reoperations after an earlier cyst-enteric bypass are harder and bleed more. Mortality very rare.",
    postop:
      "Monitor for hypoxemia from ventilatory impairment and atelectasis; give oxygen; CXR if pneumothorax or subcutaneous emphysema is suspected. PCA with nonopioids and TAP block or epidural; avoid prolonged meperidine PCA (normeperidine seizures). PONV protocol; early feeding, Foley removal and mobilization; DVT prophylaxis. PACU then ward.",
    sources: ["jaffe6-7.6"],
    related: [
      "setup-biliary-drainage",
      "setup-open-cholecystectomy",
      "pediatric",
      "block-tap",
    ],
  },
  {
    id: "setup-esophagostomy",
    title: "Cervical esophagostomy: case setup",
    aliases: ["esophagostomy", "spit fistula", "cervical esophagostomy"],
    summary:
      "Short neck case, but these patients have perforations or obstruction: rapid sequence.",
    jaffeSection: "7.1",
    procedure:
      "Diversion of saliva through a left (or right) cervical incision for a distal esophageal perforation or obstruction: the cervical esophagus is mobilized between the carotid sheath and thyroid, sparing the recurrent laryngeal nerve, and brought out as a loop or end stoma. About 45 min; blood loss 25–50 mL; cefazolin 2 g IV. Pain score 5–7.",
    preop:
      "Often elderly smokers and drinkers with COPD, CAD, obesity, malnutrition and hypovolemia from dysphagia. Reflux, hiatal hernia, Barrett esophagus or a partly obstructing cancer cause recurrent aspiration; diverticula, strictures, achalasia and obstructing tumors hold food and secretions, so treat as not fasted. Upper esophageal tumors and nodes can compress or erode the trachea or bronchi (CT, bronchoscopy, flow-volume loops). Prior chemotherapy: bleomycin (above a total of 300 U) lung toxicity worsened by high FiO₂; doxorubicin above 550 mg/m² cardiomyopathy; alcoholic cardiomyopathy. Clopidogrel after a recent stent may rule out an epidural. Tests: ECG, echo or dobutamine stress echo as indicated, PFTs (FEV₁, FVC, DLCO) and ABG if a thoracotomy or OLV is planned, CXR (MRI/CT if tracheal compression), CBC, PT, PTT, metabolic panel. Midazolam 1–2 mg IV; with reflux or partial obstruction ranitidine 50 mg IV, metoclopramide 10 mg IV 1 h before and sodium citrate 30 mL PO 10 min before (complete obstruction may not tolerate oral antacid); acetaminophen 1000 mg and gabapentin 600 mg PO; aprepitant 40 mg PO with a history of severe PONV.",
    room: "Standard monitors, urinary catheter, arterial line and CVP as the patient's condition requires. One or two 14–16 G IVs, warm fluids; balanced salt solution up to 10 mL/kg/h, goal-directed; type and cross 2–4 U PRBC for bigger operations. Double-lumen tube, fiberscope and exchange catheter for thoracic approaches. Forced-air warmer, heated humidifier, warming blanket, warm room.",
    airway:
      "Rapid-sequence induction with cricoid pressure (aspiration risk), after restoring volume. Thoracic or thoracoabdominal approaches need a double-lumen tube for one-lung ventilation; with a difficult airway, place a single-lumen tube first (bougie, through an LMA or with a fiberscope) and change it over a tube exchanger. Epidural placed and tested before induction (5–7 mL of 1–2% lidocaine with 1:200,000 epinephrine for a segmental block); cervical or endoscopic operations usually need no epidural.",
    maintenance:
      "Standard maintenance (no nitrous oxide during OLV), or combined with the epidural: 2% lidocaine with 1:200,000 epinephrine or 0.25% bupivacaine, 3–5 mL thoracic (5–10 mL lumbar), better as an infusion than hourly boluses; hydromorphone 0.4–1 mg thoracic (1–1.5 mg lumbar) early and at least 1 h before the end. Protective OLV: PEEP, lower tidal volumes, low pressures. OLV hypoxemia: suction and check the tube position, PEEP to the ventilated lung, CPAP to the other, back to two-lung ventilation; temporary PA clamping if needed. Avoid epidural boluses that drop the pressure (phenylephrine), because the new anastomosis needs perfusion. Goal-directed fluids (colloid, crystalloid, blood as needed) without excess, which swells the anastomosis and lungs. Consider ketamine or lidocaine infusions and regional blocks for multimodal analgesia.",
    positioning:
      "Supine with the head turned to the right for a left cervical incision; check and pad pressure points, including the ears, and protect the eyes.",
    concerns:
      "Skin irritation 15–20%, saliva leakage 5–10%, wound infection under 5%, recurrent laryngeal nerve injury 1–2%; mortality under 0.1% for the procedure itself, but the underlying perforation may make the patient septic.",
    postop:
      "PACU then ward; stoma pouch for saliva. Usually extubated at the end; stay intubated with large fluid shifts or a high neck anastomosis (airway edema), exchanging the double-lumen tube for a single-lumen tube over an exchange catheter with direct laryngoscopy before ICU. Wean when awake, protecting the airway and stable, with vital capacity ≥ 10 mL/kg, inspiratory force over 30 cm H₂O, RSBI ≤ 100 and RR under 25. Recover 45° head up. Watch for aspiration, atelectasis, bleeding, pneumothorax or hemothorax, recurrent laryngeal nerve injury (hoarseness), anastomotic leak, VTE (higher after cisplatin and 5-FU) and SVT or atrial fibrillation (adenosine 6 then 12 mg IV for SVT; cardioversion if unstable). Epidural hydromorphone 0.5–1.5 mg load then 0.1–0.3 mg/h with local anesthetic PCEA on a ward used to epidurals, or PCA; acetaminophen and ketorolac; PONV prophylaxis with dexamethasone and ondansetron. CBC, metabolic panel, ABG, CXR.",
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
    procedure:
      "Zenker (pharyngoesophageal, 60–65%): cricopharyngeal myotomy ± diverticulectomy or suspension through a left cervical incision, or endoscopic stapled division (Dohlman); supine; blood loss 50–100 mL. Epiphrenic (distal 10 cm): diverticulectomy with a long myotomy onto the stomach ± partial fundoplication via low left thoracotomy (right lateral) or laparoscopy; blood loss 100–200 mL. Midesophageal diverticula with fistula: right thoracotomy. 1–2 h; cefazolin 2 g IV. Pain score 6–7 for the neck (under 2 endoscopic), 7–9 thoracic.",
    preop:
      "Often elderly smokers and drinkers with COPD, CAD, obesity, malnutrition and hypovolemia from dysphagia. Reflux, hiatal hernia, Barrett esophagus or a partly obstructing cancer cause recurrent aspiration; diverticula, strictures, achalasia and obstructing tumors hold food and secretions, so treat as not fasted. Upper esophageal tumors and nodes can compress or erode the trachea or bronchi (CT, bronchoscopy, flow-volume loops). Prior chemotherapy: bleomycin (above a total of 300 U) lung toxicity worsened by high FiO₂; doxorubicin above 550 mg/m² cardiomyopathy; alcoholic cardiomyopathy. Clopidogrel after a recent stent may rule out an epidural. Tests: ECG, echo or dobutamine stress echo as indicated, PFTs (FEV₁, FVC, DLCO) and ABG if a thoracotomy or OLV is planned, CXR (MRI/CT if tracheal compression), CBC, PT, PTT, metabolic panel. Midazolam 1–2 mg IV; with reflux or partial obstruction ranitidine 50 mg IV, metoclopramide 10 mg IV 1 h before and sodium citrate 30 mL PO 10 min before (complete obstruction may not tolerate oral antacid); acetaminophen 1000 mg and gabapentin 600 mg PO; aprepitant 40 mg PO with a history of severe PONV. Zenker patients are often over 70, cachectic (25–30%), with aspiration (30–40%) and chronic lung infection (15–20%).",
    room: "Standard monitors, urinary catheter, arterial line (heart and great-vessel compression causes dysrhythmias and hypotension), CVP site chosen around the incision. One or two 14–16 G IVs, warm fluids; balanced salt solution up to 10 mL/kg/h, goal-directed; type and cross 2–4 U PRBC for bigger operations. Double-lumen tube, fiberscope and exchange catheter for thoracic approaches. Forced-air warmer, heated humidifier, warming blanket, warm room.",
    airway:
      "Rapid-sequence induction with cricoid pressure (aspiration risk), after restoring volume. Thoracic or thoracoabdominal approaches need a double-lumen tube for one-lung ventilation; with a difficult airway, place a single-lumen tube first (bougie, through an LMA or with a fiberscope) and change it over a tube exchanger. Epidural placed and tested before induction (5–7 mL of 1–2% lidocaine with 1:200,000 epinephrine for a segmental block); cervical or endoscopic operations usually need no epidural.",
    maintenance:
      "Standard maintenance (no nitrous oxide during OLV), or combined with the epidural: 2% lidocaine with 1:200,000 epinephrine or 0.25% bupivacaine, 3–5 mL thoracic (5–10 mL lumbar), better as an infusion than hourly boluses; hydromorphone 0.4–1 mg thoracic (1–1.5 mg lumbar) early and at least 1 h before the end. Protective OLV: PEEP, lower tidal volumes, low pressures. OLV hypoxemia: suction and check the tube position, PEEP to the ventilated lung, CPAP to the other, back to two-lung ventilation; temporary PA clamping if needed. Avoid epidural boluses that drop the pressure (phenylephrine), because the new anastomosis needs perfusion. Goal-directed fluids (colloid, crystalloid, blood as needed) without excess, which swells the anastomosis and lungs. Consider ketamine or lidocaine infusions and regional blocks for multimodal analgesia.",
    positioning:
      "Zenker: supine, head turned for a cervical approach. Epiphrenic: Right lateral decubitus for a left thoracotomy: axillary roll (check radial pulses), airplane arm holder, pad ears, eyes and genitals, check the down eye often; oximeter on the down arm helps monitor its perfusion.",
    concerns:
      "Aspiration of pouch contents at induction; recurrent laryngeal nerve palsy under 5%, temporary voice problems under 5%, stricture under 3%, fistula under 2%; thoracic: atelectasis 5–10%, perforation under 2%. Mortality under 1%.",
    postop:
      "Neck: PACU then ward. Thoracic: ICU for 1–2 days. Usually extubated at the end; stay intubated with large fluid shifts or a high neck anastomosis (airway edema), exchanging the double-lumen tube for a single-lumen tube over an exchange catheter with direct laryngoscopy before ICU. Wean when awake, protecting the airway and stable, with vital capacity ≥ 10 mL/kg, inspiratory force over 30 cm H₂O, RSBI ≤ 100 and RR under 25. Recover 45° head up. Watch for aspiration, atelectasis, bleeding, pneumothorax or hemothorax, recurrent laryngeal nerve injury (hoarseness), anastomotic leak, VTE (higher after cisplatin and 5-FU) and SVT or atrial fibrillation (adenosine 6 then 12 mg IV for SVT; cardioversion if unstable). Epidural hydromorphone 0.5–1.5 mg load then 0.1–0.3 mg/h with local anesthetic PCEA on a ward used to epidurals, or PCA; acetaminophen and ketorolac; PONV prophylaxis with dexamethasone and ondansetron. CBC, metabolic panel, ABG, CXR.",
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
    procedure:
      "Spontaneous (lower third), instrumental (above the cardia or cervical), traumatic or disease-related. Cervical perforations: drainage and antibiotics. Intrathoracic: emergency primary repair through the abdomen or left chest, drainage and diversion (often cervical esophagostomy) for late, unstable patients, covered stents, or urgent esophagectomy after perforating a malignant stricture. Left thoracotomy 2–4 h, blood loss 100–200 mL; cervical or right thoracic drainage about 1 h, 50–100 mL; piperacillin-tazobactam 3.375 g IV every 6 h; heparin 5000 units subcutaneously. Pain score 8–10.",
    preop:
      "Often elderly smokers and drinkers with COPD, CAD, obesity, malnutrition and hypovolemia from dysphagia. Reflux, hiatal hernia, Barrett esophagus or a partly obstructing cancer cause recurrent aspiration; diverticula, strictures, achalasia and obstructing tumors hold food and secretions, so treat as not fasted. Upper esophageal tumors and nodes can compress or erode the trachea or bronchi (CT, bronchoscopy, flow-volume loops). Prior chemotherapy: bleomycin (above a total of 300 U) lung toxicity worsened by high FiO₂; doxorubicin above 550 mg/m² cardiomyopathy; alcoholic cardiomyopathy. Clopidogrel after a recent stent may rule out an epidural. Tests: ECG, echo or dobutamine stress echo as indicated, PFTs (FEV₁, FVC, DLCO) and ABG if a thoracotomy or OLV is planned, CXR (MRI/CT if tracheal compression), CBC, PT, PTT, metabolic panel. Midazolam 1–2 mg IV; with reflux or partial obstruction ranitidine 50 mg IV, metoclopramide 10 mg IV 1 h before and sodium citrate 30 mL PO 10 min before (complete obstruction may not tolerate oral antacid); acetaminophen 1000 mg and gabapentin 600 mg PO; aprepitant 40 mg PO with a history of severe PONV. Late recognition brings mediastinitis, hydropneumothorax, fever and hemodynamic instability: resuscitate before induction.",
    room: "Standard monitors, urinary catheter, arterial line (heart and great-vessel compression causes dysrhythmias and hypotension), CVP site chosen around the incision. One or two 14–16 G IVs, warm fluids; balanced salt solution up to 10 mL/kg/h, goal-directed; type and cross 2–4 U PRBC for bigger operations. Double-lumen tube, fiberscope and exchange catheter for thoracic approaches. Forced-air warmer, heated humidifier, warming blanket, warm room.",
    airway:
      "Rapid-sequence induction with cricoid pressure (aspiration risk), after restoring volume. Thoracic or thoracoabdominal approaches need a double-lumen tube for one-lung ventilation; with a difficult airway, place a single-lumen tube first (bougie, through an LMA or with a fiberscope) and change it over a tube exchanger. Epidural placed and tested before induction (5–7 mL of 1–2% lidocaine with 1:200,000 epinephrine for a segmental block); cervical or endoscopic operations usually need no epidural.",
    maintenance:
      "Standard maintenance (no nitrous oxide during OLV), or combined with the epidural: 2% lidocaine with 1:200,000 epinephrine or 0.25% bupivacaine, 3–5 mL thoracic (5–10 mL lumbar), better as an infusion than hourly boluses; hydromorphone 0.4–1 mg thoracic (1–1.5 mg lumbar) early and at least 1 h before the end. Protective OLV: PEEP, lower tidal volumes, low pressures. OLV hypoxemia: suction and check the tube position, PEEP to the ventilated lung, CPAP to the other, back to two-lung ventilation; temporary PA clamping if needed. Avoid epidural boluses that drop the pressure (phenylephrine), because the new anastomosis needs perfusion. Goal-directed fluids (colloid, crystalloid, blood as needed) without excess, which swells the anastomosis and lungs. Consider ketamine or lidocaine infusions and regional blocks for multimodal analgesia.",
    positioning:
      "Right lateral decubitus for a left thoracotomy: axillary roll (check radial pulses), airplane arm holder, pad ears, eyes and genitals, check the down eye often; oximeter on the down arm helps monitor its perfusion. Cervical drainage is done supine.",
    concerns:
      "Sepsis and instability; mortality 5–10% after thoracotomy repair and 2–5% after drainage; pneumonia 5–10%, leak 2–10%, pericarditis 1–3%.",
    postop:
      "Chest tube to suction; PACU then ward. Usually extubated at the end; stay intubated with large fluid shifts or a high neck anastomosis (airway edema), exchanging the double-lumen tube for a single-lumen tube over an exchange catheter with direct laryngoscopy before ICU. Wean when awake, protecting the airway and stable, with vital capacity ≥ 10 mL/kg, inspiratory force over 30 cm H₂O, RSBI ≤ 100 and RR under 25. Recover 45° head up. Watch for aspiration, atelectasis, bleeding, pneumothorax or hemothorax, recurrent laryngeal nerve injury (hoarseness), anastomotic leak, VTE (higher after cisplatin and 5-FU) and SVT or atrial fibrillation (adenosine 6 then 12 mg IV for SVT; cardioversion if unstable). Epidural hydromorphone 0.5–1.5 mg load then 0.1–0.3 mg/h with local anesthetic PCEA on a ward used to epidurals, or PCA; acetaminophen and ketorolac; PONV prophylaxis with dexamethasone and ondansetron. CBC, metabolic panel, ABG, CXR.",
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
    procedure:
      "Myotomy of the distal esophagus continued at least 1 cm across the gastroesophageal junction, sparing the vagus nerves, through a left thoracotomy or from the abdomen (usually laparoscopic: see the laparoscopic Heller setup), or thoracoscopically. POEM is an endoscopic alternative with a high rate of later reflux. Jaffe's summary table for this procedure did not extract from the PDF, so no time or blood loss is given here.",
    preop:
      "Often elderly smokers and drinkers with COPD, CAD, obesity, malnutrition and hypovolemia from dysphagia. Reflux, hiatal hernia, Barrett esophagus or a partly obstructing cancer cause recurrent aspiration; diverticula, strictures, achalasia and obstructing tumors hold food and secretions, so treat as not fasted. Upper esophageal tumors and nodes can compress or erode the trachea or bronchi (CT, bronchoscopy, flow-volume loops). Prior chemotherapy: bleomycin (above a total of 300 U) lung toxicity worsened by high FiO₂; doxorubicin above 550 mg/m² cardiomyopathy; alcoholic cardiomyopathy. Clopidogrel after a recent stent may rule out an epidural. Tests: ECG, echo or dobutamine stress echo as indicated, PFTs (FEV₁, FVC, DLCO) and ABG if a thoracotomy or OLV is planned, CXR (MRI/CT if tracheal compression), CBC, PT, PTT, metabolic panel. Midazolam 1–2 mg IV; with reflux or partial obstruction ranitidine 50 mg IV, metoclopramide 10 mg IV 1 h before and sodium citrate 30 mL PO 10 min before (complete obstruction may not tolerate oral antacid); acetaminophen 1000 mg and gabapentin 600 mg PO; aprepitant 40 mg PO with a history of severe PONV. Achalasia patients are usually 30–50, with aspiration lung disease in 5–10% and a 1–20% cancer predisposition.",
    room: "Standard monitors, urinary catheter, arterial line (heart and great-vessel compression causes dysrhythmias and hypotension), CVP site chosen around the incision. One or two 14–16 G IVs, warm fluids; balanced salt solution up to 10 mL/kg/h, goal-directed; type and cross 2–4 U PRBC for bigger operations. Double-lumen tube, fiberscope and exchange catheter for thoracic approaches. Forced-air warmer, heated humidifier, warming blanket, warm room.",
    airway:
      "Rapid-sequence induction with cricoid pressure (aspiration risk), after restoring volume. Thoracic or thoracoabdominal approaches need a double-lumen tube for one-lung ventilation; with a difficult airway, place a single-lumen tube first (bougie, through an LMA or with a fiberscope) and change it over a tube exchanger. Epidural placed and tested before induction (5–7 mL of 1–2% lidocaine with 1:200,000 epinephrine for a segmental block); cervical or endoscopic operations usually need no epidural.",
    maintenance:
      "Standard maintenance (no nitrous oxide during OLV), or combined with the epidural: 2% lidocaine with 1:200,000 epinephrine or 0.25% bupivacaine, 3–5 mL thoracic (5–10 mL lumbar), better as an infusion than hourly boluses; hydromorphone 0.4–1 mg thoracic (1–1.5 mg lumbar) early and at least 1 h before the end. Protective OLV: PEEP, lower tidal volumes, low pressures. OLV hypoxemia: suction and check the tube position, PEEP to the ventilated lung, CPAP to the other, back to two-lung ventilation; temporary PA clamping if needed. Avoid epidural boluses that drop the pressure (phenylephrine), because the new anastomosis needs perfusion. Goal-directed fluids (colloid, crystalloid, blood as needed) without excess, which swells the anastomosis and lungs. Consider ketamine or lidocaine infusions and regional blocks for multimodal analgesia.",
    positioning:
      "Right lateral decubitus for a left thoracotomy: axillary roll (check radial pulses), airplane arm holder, pad ears, eyes and genitals, check the down eye often; oximeter on the down arm helps monitor its perfusion. Abdominal approaches are supine.",
    concerns:
      "Aspiration of retained esophageal contents at induction; dysrhythmias and hypotension from cardiac compression in the thoracic approach.",
    postop:
      "Usually extubated at the end; stay intubated with large fluid shifts or a high neck anastomosis (airway edema), exchanging the double-lumen tube for a single-lumen tube over an exchange catheter with direct laryngoscopy before ICU. Wean when awake, protecting the airway and stable, with vital capacity ≥ 10 mL/kg, inspiratory force over 30 cm H₂O, RSBI ≤ 100 and RR under 25. Recover 45° head up. Watch for aspiration, atelectasis, bleeding, pneumothorax or hemothorax, recurrent laryngeal nerve injury (hoarseness), anastomotic leak, VTE (higher after cisplatin and 5-FU) and SVT or atrial fibrillation (adenosine 6 then 12 mg IV for SVT; cardioversion if unstable). Epidural hydromorphone 0.5–1.5 mg load then 0.1–0.3 mg/h with local anesthetic PCEA on a ward used to epidurals, or PCA; acetaminophen and ketorolac; PONV prophylaxis with dexamethasone and ondansetron. CBC, metabolic panel, ABG, CXR.",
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
      "Belsey Mark IV",
      "Hill repair",
      "paraesophageal hernia repair open",
      "Collis gastroplasty",
    ],
    summary:
      "Reflux and hiatal hernia: rapid sequence; Belsey through the left chest needs lung isolation.",
    jaffeSection: "7.1",
    procedure:
      "Wrapping the gastric fundus around the lower 3–4 cm of esophagus (Nissen 360°, Toupet or Hill partial; Belsey Mark IV 240° through the left chest, now mostly for recurrence), transabdominal or transthoracic (laparoscopic: see that setup); short gastric vessels divided, sparing spleen and vagus; Collis gastroplasty lengthens a short esophagus. Jaffe's summary table for this procedure did not extract from the PDF, so no time or blood loss is given here.",
    preop:
      "Often elderly smokers and drinkers with COPD, CAD, obesity, malnutrition and hypovolemia from dysphagia. Reflux, hiatal hernia, Barrett esophagus or a partly obstructing cancer cause recurrent aspiration; diverticula, strictures, achalasia and obstructing tumors hold food and secretions, so treat as not fasted. Upper esophageal tumors and nodes can compress or erode the trachea or bronchi (CT, bronchoscopy, flow-volume loops). Prior chemotherapy: bleomycin (above a total of 300 U) lung toxicity worsened by high FiO₂; doxorubicin above 550 mg/m² cardiomyopathy; alcoholic cardiomyopathy. Clopidogrel after a recent stent may rule out an epidural. Tests: ECG, echo or dobutamine stress echo as indicated, PFTs (FEV₁, FVC, DLCO) and ABG if a thoracotomy or OLV is planned, CXR (MRI/CT if tracheal compression), CBC, PT, PTT, metabolic panel. Midazolam 1–2 mg IV; with reflux or partial obstruction ranitidine 50 mg IV, metoclopramide 10 mg IV 1 h before and sodium citrate 30 mL PO 10 min before (complete obstruction may not tolerate oral antacid); acetaminophen 1000 mg and gabapentin 600 mg PO; aprepitant 40 mg PO with a history of severe PONV. Ages about 46–60, women 2:1; reflux in all and hiatal hernia in 80–90%.",
    room: "Standard monitors, urinary catheter, arterial line (heart and great-vessel compression causes dysrhythmias and hypotension), CVP site chosen around the incision. One or two 14–16 G IVs, warm fluids; balanced salt solution up to 10 mL/kg/h, goal-directed; type and cross 2–4 U PRBC for bigger operations. Double-lumen tube, fiberscope and exchange catheter for thoracic approaches. Forced-air warmer, heated humidifier, warming blanket, warm room.",
    airway:
      "Rapid-sequence induction with cricoid pressure (aspiration risk), after restoring volume. Thoracic or thoracoabdominal approaches need a double-lumen tube for one-lung ventilation; with a difficult airway, place a single-lumen tube first (bougie, through an LMA or with a fiberscope) and change it over a tube exchanger. Epidural placed and tested before induction (5–7 mL of 1–2% lidocaine with 1:200,000 epinephrine for a segmental block); cervical or endoscopic operations usually need no epidural.",
    maintenance:
      "Standard maintenance (no nitrous oxide during OLV), or combined with the epidural: 2% lidocaine with 1:200,000 epinephrine or 0.25% bupivacaine, 3–5 mL thoracic (5–10 mL lumbar), better as an infusion than hourly boluses; hydromorphone 0.4–1 mg thoracic (1–1.5 mg lumbar) early and at least 1 h before the end. Protective OLV: PEEP, lower tidal volumes, low pressures. OLV hypoxemia: suction and check the tube position, PEEP to the ventilated lung, CPAP to the other, back to two-lung ventilation; temporary PA clamping if needed. Avoid epidural boluses that drop the pressure (phenylephrine), because the new anastomosis needs perfusion. Goal-directed fluids (colloid, crystalloid, blood as needed) without excess, which swells the anastomosis and lungs. Consider ketamine or lidocaine infusions and regional blocks for multimodal analgesia.",
    positioning:
      "Transabdominal: supine. Transthoracic (Belsey): Right lateral decubitus for a left thoracotomy: axillary roll (check radial pulses), airplane arm holder, pad ears, eyes and genitals, check the down eye often; oximeter on the down arm helps monitor its perfusion.",
    concerns:
      "Aspiration at induction; splenic or vagus nerve injury; dysrhythmias with transthoracic retraction; pneumothorax or hemothorax after a chest approach.",
    postop:
      "Usually extubated at the end; stay intubated with large fluid shifts or a high neck anastomosis (airway edema), exchanging the double-lumen tube for a single-lumen tube over an exchange catheter with direct laryngoscopy before ICU. Wean when awake, protecting the airway and stable, with vital capacity ≥ 10 mL/kg, inspiratory force over 30 cm H₂O, RSBI ≤ 100 and RR under 25. Recover 45° head up. Watch for aspiration, atelectasis, bleeding, pneumothorax or hemothorax, recurrent laryngeal nerve injury (hoarseness), anastomotic leak, VTE (higher after cisplatin and 5-FU) and SVT or atrial fibrillation (adenosine 6 then 12 mg IV for SVT; cardioversion if unstable). Epidural hydromorphone 0.5–1.5 mg load then 0.1–0.3 mg/h with local anesthetic PCEA on a ward used to epidurals, or PCA; acetaminophen and ketorolac; PONV prophylaxis with dexamethasone and ondansetron. CBC, metabolic panel, ABG, CXR.",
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
    procedure:
      "For cancer of the middle and lower esophagus and cardia (also stricture, Barrett with cancer, end-stage achalasia). Ivor Lewis (laparotomy and right thoracotomy, chest anastomosis), transhiatal (abdomen and neck), left thoracoabdominal, or McKeown three-field (right chest, abdomen, neck); minimally invasive versions exist. The stomach replaces the esophagus (colon or supercharged jejunum when it cannot); pyloroplasty or Botox and a feeding jejunostomy are often added. After chemoradiation, bleeding and insensible losses are greater. Open major morbidity (mostly pulmonary) 27–57%, mortality 2–14% by hospital volume; minimally invasive up to 6% mortality and 46% morbidity. Jaffe's summary table did not extract from the PDF, so no time or blood loss is given here.",
    preop:
      "Often elderly smokers and drinkers with COPD, CAD, obesity, malnutrition and hypovolemia from dysphagia. Reflux, hiatal hernia, Barrett esophagus or a partly obstructing cancer cause recurrent aspiration; diverticula, strictures, achalasia and obstructing tumors hold food and secretions, so treat as not fasted. Upper esophageal tumors and nodes can compress or erode the trachea or bronchi (CT, bronchoscopy, flow-volume loops). Prior chemotherapy: bleomycin (above a total of 300 U) lung toxicity worsened by high FiO₂; doxorubicin above 550 mg/m² cardiomyopathy; alcoholic cardiomyopathy. Clopidogrel after a recent stent may rule out an epidural. Tests: ECG, echo or dobutamine stress echo as indicated, PFTs (FEV₁, FVC, DLCO) and ABG if a thoracotomy or OLV is planned, CXR (MRI/CT if tracheal compression), CBC, PT, PTT, metabolic panel. Midazolam 1–2 mg IV; with reflux or partial obstruction ranitidine 50 mg IV, metoclopramide 10 mg IV 1 h before and sodium citrate 30 mL PO 10 min before (complete obstruction may not tolerate oral antacid); acetaminophen 1000 mg and gabapentin 600 mg PO; aprepitant 40 mg PO with a history of severe PONV. Mostly 40–80, men 2:1 for cancer.",
    room: "Standard monitors, urinary catheter, arterial line (heart and great-vessel compression causes dysrhythmias and hypotension), CVP site chosen around the incision. One or two 14–16 G IVs, warm fluids; balanced salt solution up to 10 mL/kg/h, goal-directed; type and cross 2–4 U PRBC for bigger operations. Double-lumen tube, fiberscope and exchange catheter for thoracic approaches. Forced-air warmer, heated humidifier, warming blanket, warm room.",
    airway:
      "Rapid-sequence induction with cricoid pressure (aspiration risk), after restoring volume. Thoracic or thoracoabdominal approaches need a double-lumen tube for one-lung ventilation; with a difficult airway, place a single-lumen tube first (bougie, through an LMA or with a fiberscope) and change it over a tube exchanger. Epidural placed and tested before induction (5–7 mL of 1–2% lidocaine with 1:200,000 epinephrine for a segmental block); cervical or endoscopic operations usually need no epidural.",
    maintenance:
      "Standard maintenance (no nitrous oxide during OLV), or combined with the epidural: 2% lidocaine with 1:200,000 epinephrine or 0.25% bupivacaine, 3–5 mL thoracic (5–10 mL lumbar), better as an infusion than hourly boluses; hydromorphone 0.4–1 mg thoracic (1–1.5 mg lumbar) early and at least 1 h before the end. Protective OLV: PEEP, lower tidal volumes, low pressures. OLV hypoxemia: suction and check the tube position, PEEP to the ventilated lung, CPAP to the other, back to two-lung ventilation; temporary PA clamping if needed. Avoid epidural boluses that drop the pressure (phenylephrine), because the new anastomosis needs perfusion. Goal-directed fluids (colloid, crystalloid, blood as needed) without excess, which swells the anastomosis and lungs. Consider ketamine or lidocaine infusions and regional blocks for multimodal analgesia. Transhiatal mobilization and thoracic retraction compress the heart and great vessels: watch the arterial line and check K⁺ for dysrhythmias.",
    positioning:
      "Supine for the abdominal and neck parts; left lateral decubitus for a right thoracotomy (Ivor Lewis) or right lateral for a left thoracoabdominal approach: axillary roll (check radial pulses), airplane arm holder, pad ears, eyes and genitals, check the down eye often; oximeter on the down arm helps monitor its perfusion.",
    concerns:
      "Hypoxemia during OLV, hypotension and dysrhythmias from compression, large third-space losses, anastomotic leak, recurrent laryngeal nerve injury, pneumothorax.",
    postop:
      "ICU or a ward used to epidurals. Usually extubated at the end; stay intubated with large fluid shifts or a high neck anastomosis (airway edema), exchanging the double-lumen tube for a single-lumen tube over an exchange catheter with direct laryngoscopy before ICU. Wean when awake, protecting the airway and stable, with vital capacity ≥ 10 mL/kg, inspiratory force over 30 cm H₂O, RSBI ≤ 100 and RR under 25. Recover 45° head up. Watch for aspiration, atelectasis, bleeding, pneumothorax or hemothorax, recurrent laryngeal nerve injury (hoarseness), anastomotic leak, VTE (higher after cisplatin and 5-FU) and SVT or atrial fibrillation (adenosine 6 then 12 mg IV for SVT; cardioversion if unstable). Epidural hydromorphone 0.5–1.5 mg load then 0.1–0.3 mg/h with local anesthetic PCEA on a ward used to epidurals, or PCA; acetaminophen and ketorolac; PONV prophylaxis with dexamethasone and ondansetron. CBC, metabolic panel, ABG, CXR.",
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
    procedure:
      "Microsurgical clip ligation, now for aneurysms less suited to coiling: pterional (anterior circulation), subtemporal or suboccipital (posterior) craniotomy; temporary clips on the parent vessel, sometimes a bypass; electrophysiologic monitoring, indocyanine green videoangiography (2.5–7.5 mg through the central line; contains iodine) and possibly intraoperative angiography via the femoral artery. 3–6 h; blood loss 250–1000 mL; cefazolin 2–3 g IV every 6–8 h; dexamethasone 8–12 mg IV. Mortality 0.5–1.5% unruptured, under 10% for Hunt-Hess I–III and 20–50% for IV–V. Local anesthetic with epinephrine can raise BP and risk rupture.",
    preop:
      "Unruptured aneurysms are usually found in otherwise healthy adults; after SAH expect raised ICP, hypertension (continue antihypertensives), hypovolemia, low magnesium, ECG changes (PVCs in 30–80%, T-wave or ST changes in over 50%, from catecholamine myocardial injury), neurogenic pulmonary edema (up to 23%), aspiration, hyponatremia (SIADH or cerebral salt wasting: CSW patients are hypovolemic), thrombocytopenia and liver dysfunction. Most are on nimodipine; keep SBP 120–140 mm Hg. Vasospasm (about 30%) peaks at days 7–8: treat with euvolemia and a trial of higher pressure, not triple-H therapy. Acute hydrocephalus (15–20%) may need an EVD: close it for transport, level it at the tragus and open as the surgeon asks in the OR. Arterial line before induction. Tests: CT/CTA (review the aneurysm yourself), ECG, troponin, Hct, PT, PTT, Mg²⁺, glucose, Na⁺, LFTs; target Hb about 10 g/dL. Midazolam 1–3 mg IV rather than opioids (a rebleed can look like oversedation). Acetaminophen 1000 mg PO; aprepitant 40–80 mg PO, especially for posterior fossa surgery; discuss a scalp block.",
    room: "Arterial line (transducer at the head), CVP (subclavian preferred; for vasoactive drugs and aspirating air), urinary catheter, bladder or esophageal temperature, glucose under 180 mg/dL, EEG/evoked potentials. Two 14–18 G IVs; balanced salt solution under 3 mL/kg/h plus urine output; 5% albumin if volume is low, with blood if Hct under 30%; rapid massive blood loss possible. Phenylephrine, esmolol, clevidipine, SNP, adenosine and remifentanil ready; mannitol; cooling (water pads, cold room) and rewarming (bladder irrigation, heat-exchange catheter) for mild hypothermia. Sugammadex.",
    airway:
      "Smooth induction: fentanyl 7–10 mcg/kg, propofol 1–2 mg/kg, rocuronium 0.6–1.2 mg/kg or vecuronium 0.15 mg/kg (succinylcholine if rapid sequence is needed); moderate hyperventilation. Nimodipine-treated patients may need phenylephrine; Hunt-Hess IV–V patients may not tolerate a fall in MAP. Remifentanil 100–250 mcg bolus 1–2 min before skull pins. Rupture at induction occurs in up to 2%.",
    maintenance:
      "Isoflurane or sevoflurane (half MAC with evoked potentials) ± propofol 50–100 mcg/kg/min; remifentanil 0.05–0.2 mcg/kg/min; rocuronium 4–8 mcg/kg/min if movement is a concern; no N₂O above 50%, none with high ICP. Brain relaxation: PaCO₂ about 35 mm Hg, mannitol 0.5–1 g/kg ± furosemide 0.3 mg/kg (watch K⁺; up to 320 mOsm), head up, lumbar drain drained slowly. Blood pressure: MAP ~80% of baseline during exposure, ~120% during temporary clipping (phenylephrine), 70–90 mm Hg after clipping; esmolol 50–200 mcg/kg/min to HR 50–60 with clevidipine or SNP 0.1–4 mcg/kg/min if pressure must fall. Mild hypothermia (33–34°C) in some centers for temporary clipping, with EEG burst suppression. Intraoperative rupture (6–18%): MAP 40–50 mm Hg (SNP), carotid compression, adenosine through the CVP until asystole (Jaffe: 12 mg hypothermic; 0.5–1 mg/kg normothermic; pacer available).",
    positioning:
      "Supine (or lateral) in three-point Mayfield fixation, head turned away from the lesion, shoulder roll on the operative side; the table is turned 180°, so all lines and the circuit must reach the foot of the bed. Pad pressure points, protect the eyes, SCDs.",
    concerns:
      "Rupture during induction, exposure or clipping; ischemia from temporary clips; vasospasm and delayed ischemia; hydrocephalus 15–25%; seizures 2–20%; stroke 5% (38% if ruptured); hyponatremia.",
    postop:
      "Hunt-Hess IV–V stay intubated and sedated. Grades I–III: low-dose remifentanil (0.05 mcg/kg/min) through closure, extubate with full reversal (sugammadex 2–4 mg/kg) and tight BP control (labetalol, esmolol, clevidipine or SNP, stabilized before transport); lidocaine 0.5–1 mg/kg for coughing; awake within about 10 min; extubate at ≥35°C with rewarming under way. 30° head up; ICU overnight; ondansetron 4–8 mg 30 min before extubation; acetaminophen 1 g IV; scalp block (0.5% bupivacaine with epinephrine); minimal opioid (fentanyl 25–50 mcg, meperidine 10–20 mg for shivering). New deficit or slow waking: CT and possibly return to OR.",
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
    procedure:
      "For aneurysms over 2.5 cm that cannot be clipped under temporary clips: femoral-femoral bypass/ECMO cooling to about 18°C, circulatory arrest to deflate the aneurysm (repeatable; total under 45 min), clipping, then rewarming to about 36°C on partial bypass. Both groins and the chest (defibrillation) accessible. 6–8 h; blood loss 2000–4000 mL; cefazolin 2–3 g IV. Mortality 5–10%.",
    preop:
      "Unruptured aneurysms are usually found in otherwise healthy adults; after SAH expect raised ICP, hypertension (continue antihypertensives), hypovolemia, low magnesium, ECG changes (PVCs in 30–80%, T-wave or ST changes in over 50%, from catecholamine myocardial injury), neurogenic pulmonary edema (up to 23%), aspiration, hyponatremia (SIADH or cerebral salt wasting: CSW patients are hypovolemic), thrombocytopenia and liver dysfunction. Most are on nimodipine; keep SBP 120–140 mm Hg. Vasospasm (about 30%) peaks at days 7–8: treat with euvolemia and a trial of higher pressure, not triple-H therapy. Acute hydrocephalus (15–20%) may need an EVD: close it for transport, level it at the tragus and open as the surgeon asks in the OR. Arterial line before induction. Tests: CT/CTA (review the aneurysm yourself), ECG, troponin, Hct, PT, PTT, Mg²⁺, glucose, Na⁺, LFTs; target Hb about 10 g/dL. Midazolam 1–3 mg IV rather than opioids (a rebleed can look like oversedation). Acetaminophen 1000 mg PO; aprepitant 40–80 mg PO, especially for posterior fossa surgery; discuss a scalp block. Giant aneurysms are about 5% of aneurysms, twice as common in women, often presenting with headache or visual symptoms. Type and cross 6 U PRBC; midazolam 1–2 mg.",
    room: "Arterial line (± a second arterial or large venous cannula for hemodilution), triple-lumen CVP (subclavian; esmolol, SNP, phenylephrine), temperature (esophageal, bladder, brain surface), urine output over 0.5 mL/kg/h, glucose 80–180 mg/dL. Two 14–16 G IVs; PRBC 4–6 U; 5% albumin 1000–2000 mL chilled overnight; CPD bags for isovolemic hemodilution (about 1 L removed and replaced with cold albumin, Hct 22–26%, returned at the end). Bypass pump, femoral cannulae, defibrillator; cooling blankets, ice packs, Thermogard-type device. Frequent Hct, electrolytes and ACT.",
    airway:
      "Propofol 2–3 mg/kg, fentanyl 7–10 mcg/kg, vecuronium 0.15 mg/kg or rocuronium 0.6–1.2 mg/kg. Keep BP from rising during induction and before bypass (rupture risk). Remifentanil 100–250 mcg bolus before pinning.",
    maintenance:
      "Propofol 100–200 mcg/kg/min, isoflurane ≤1%, no N₂O; extra relaxant before bypass. BP normal to 20% below; esmolol to HR 50–60 ± SNP (helps cooling and rewarming); phenylephrine if a vasoconstrictor is needed. PaCO₂ about 35 mm Hg; crystalloid under 10 mL/kg plus urine output; mannitol ± furosemide, dexamethasone 8–12 mg. Heparin 300 U/kg then 100 U/kg/h (ACT 3–4× baseline); the heart fibrillates at 22–26°C. After rewarming: protamine 1 mg per 100 U heparin, check ACT 5–10 min later, platelets, FFP and calcium as needed; correct K⁺ (cold diuresis).",
    positioning:
      "Supine (or lateral) in three-point Mayfield fixation, head turned away from the lesion, shoulder roll on the operative side; the table is turned 180°, so all lines and the circuit must reach the foot of the bed. Pad pressure points, protect the eyes, SCDs. Both groins and the chest must stay accessible.",
    concerns:
      "Rupture before bypass, hypotension from inadequate volume, dysrhythmias from low K⁺, coagulopathy after bypass, rebound cooling once bypass stops.",
    postop:
      "Stay intubated and ventilated in ICU, 30° head up, sedated (propofol). Rewarm to 36–37°C before ending bypass. Treat hypertension (esmolol + SNP), vasospasm (euvolemia, trial of higher MAP, nimodipine), seizures (phenytoin 1 g IV slowly, or levetiracetam 1 g IV; phenytoin is incompatible with dextrose). Early coagulation studies; CT for any neurologic question; scalp block, acetaminophen 1 g IV, fentanyl 25–50 mcg as needed.",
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
    procedure:
      "Microsurgical removal of an embolus (large plaque or a lost coil or balloon) when endovascular thrombectomy and thrombolysis are not possible, best within 6–24 h of the deficit: the artery is temporarily clipped, opened, cleared and closed. Supine or lateral; 3–4 h; blood loss 100–250 mL; cefazolin 2 g IV 30–60 min before incision. Mortality 5–10%.",
    preop:
      "Usually 50–80 with atherosclerosis, CAD, atrial fibrillation, hypertension or an endovascular complication; urgent, so ERAS steps rarely apply. Review the imaging and the deficit; ECG, troponin, coagulation (thrombolytics or anticoagulants may have been given). Little or no sedation.",
    room: "As for aneurysm clipping: arterial line before induction, CVP, temperature, glucose monitoring, two large IVs; phenylephrine, esmolol and vasodilators ready; neuroprotective drugs (barbiturates, mannitol) and mild hypothermia (33°C) available.",
    airway:
      "Smooth general anesthesia induction as for aneurysm surgery (fentanyl, propofol, rocuronium), avoiding both hypertension and hypotension.",
    maintenance:
      "As for aneurysm surgery. Avoid hypotension (MAP 80–100 mm Hg); induce mild hypertension (MAP 90–110 mm Hg) during temporary arterial occlusion; consider burst suppression and mild hypothermia during occlusion.",
    positioning:
      "Supine (or lateral) in three-point Mayfield fixation, head turned away from the lesion, shoulder roll on the operative side; the table is turned 180°, so all lines and the circuit must reach the foot of the bed. Pad pressure points, protect the eyes, SCDs.",
    concerns:
      "Intracerebral hemorrhage and stroke; rarely MI, thromboembolism, respiratory failure or infection. Ischemia often becomes infarction before flow is restored, so speed matters.",
    postop:
      "ICU 1–2 days; MAP 80–100 mm Hg; aspirin from postoperative day 1 (surgeon's order). CT for any change.",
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
    procedure:
      "Resection of high-flow AVMs (often embolized first) through a craniotomy over the lesion with navigation, or small stereotactic craniotomies for small or low-flow malformations (cavernous malformations); brainstem and thalamic lesions may need lateral, Concorde or semisitting positions. Standard AVM 4–10 h, blood loss 500–3000 mL; stereotactic 2–5 h, under 250 mL; cefazolin 2 g IV. Mortality 1–10% by size and venous drainage.",
    preop:
      "Usually 15–60, otherwise healthy; presentation with hemorrhage (intraparenchymal or ventricular, rarely vasospasm), seizures, headache or steal. Untreated rupture risk 2–4% a year. About 10% have an aneurysm too. Review imaging with the surgeon. Tests: CTA/MRI/angiogram, ECG, Hct, PT, PTT, platelets. Midazolam 1–3 mg IV if needed. A stereotactic frame may block the mouth: awake fiberoptic intubation before induction.",
    room: "Arterial line (at head level), CVP (subclavian; high-flow AVM may make venous blood look arterial), deep esophageal temperature, urine output, glucose 100–180 mg/dL. Two 14–16 G IVs; blood available for massive loss; balanced salt solution under 3 mL/kg/h plus urine output, albumin or blood to Hct. Esmolol, SNP or clevidipine, labetalol; cooling and Thermogard-type device; phenytoin if not already on anticonvulsants.",
    airway:
      "Propofol 1–2 mg/kg, fentanyl 7–10 mcg/kg, rocuronium 0.6–1 mg/kg or vecuronium 0.15 mg/kg; remifentanil 2–4 mcg/kg before pinning. Awake fiberoptic intubation if a frame is on.",
    maintenance:
      "Isoflurane ≤1% or sevoflurane ≤2% (half MAC with evoked potentials) in 1:1 O₂/N₂O ± remifentanil 0.05–0.2 mcg/kg/min and propofol 50–150 mcg/kg/min; mild hypothermia (33°C) in some centers. Brain relaxation for deep lesions: PaCO₂ about 35, mannitol 0.5–1 g/kg, furosemide, lumbar drain. Control BP tightly before excision (bleeding versus steal), then modestly lower MAP (≤20% below normal; Jaffe's procedure table gives MAP 60–65 mm Hg) with esmolol and SNP or clevidipine; brief induced hypertension (MAP about 90) may be asked to test hemostasis.",
    positioning:
      "Supine (or lateral) in three-point Mayfield fixation, head turned away from the lesion, shoulder roll on the operative side; the table is turned 180°, so all lines and the circuit must reach the foot of the bed. Pad pressure points, protect the eyes, SCDs.",
    concerns:
      "Massive bleeding; normal-perfusion-pressure breakthrough (swelling and bleeding of surrounding brain after resection); seizures; stroke under 15%.",
    postop:
      "Low-dose sevoflurane in 50% N₂O with remifentanil 0.05 mcg/kg/min for closure; extubate awake on remifentanil; lidocaine 1 mg/kg for coughing. 20–30° head up; ICU; keep BP about 10% below baseline (MAP 65–75 mm Hg for a day after large AVMs). Seizures: levetiracetam 1 g or phenytoin 1 g. Metoclopramide 10–20 mg and ondansetron 4 mg 30 min before extubation; acetaminophen 1 g IV, scalp block, small opioid doses. Neurologic change: reintubate, CT, possible reoperation.",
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
    procedure:
      "A scalp artery (usually the superficial temporal artery) is dissected (1–2 h) and sewn to a cortical branch (often MCA) during a 10–20 min recipient clamp, or a vein graft from the neck; indirect procedures lay vascular tissue (temporalis, dura, STA, omentum) on the brain. For moyamoya and atherosclerotic occlusion with poor reserve. 4–6 h; blood loss under 100–200 mL; cefazolin 2 g IV; dexamethasone 8–12 mg. Mortality under 0.5%.",
    preop:
      "Children (moyamoya) to elderly adults; prior TIAs or strokes, often on antiplatelets. Hypertension is often compensatory: do not 'normalize' it. Adults may have CAD (careful cardiac evaluation; cardiac disease causes about half the deaths in cerebrovascular patients). Continue aspirin; stop clopidogrel 5 days and other anticoagulants a week before. Document deficits. Tests: Hct, PT, PTT, CBC, ECG; CTA/MRI/angiogram.",
    room: "Arterial line, triple-lumen CVP (distal lumen for pressure and air; low-volume extensions for drips), EEG, deep esophageal temperature, urine output. Two 18 G IVs; balanced salt solution 1–3 mL/kg/h plus urine output (zero balance). Phenylephrine infusion; cooling blankets, Thermogard-type device, bladder irrigation for rewarming.",
    airway:
      "Propofol 1–2 mg/kg, fentanyl 7–10 mcg/kg, rocuronium 0.6–1.0 mg/kg or vecuronium 0.15 mg/kg; ephedrine or phenylephrine boluses to hold CPP; remifentanil 2–4 mcg/kg before pinning.",
    maintenance:
      "Isoflurane ≤0.6% or sevoflurane ≤1% in 1:1 O₂/N₂O with a remifentanil infusion (about 0.05–0.2 mcg/kg/min) and a phenylephrine infusion to hold normal or slightly raised MAP (90–110 during the clamp). Keep PaCO₂ about 40 mm Hg (hypocapnia constricts these vessels). Burst suppression with propofol about 1 mg/kg just before cross-clamping, with a pressor bolus. Mild hypothermia 33–34°C, rewarming once revascularized; drugs through the central line when cold.",
    positioning:
      "Supine (or lateral) in three-point Mayfield fixation, head turned away from the lesion, shoulder roll on the operative side; the table is turned 180°, so all lines and the circuit must reach the foot of the bed. Pad pressure points, protect the eyes, SCDs. Keep pressure off the donor scalp artery.",
    concerns:
      "Stroke, hemorrhage at the anastomosis, seizures (levetiracetam 1 g or phenytoin 1 g), hyperemic brain swelling, scalp necrosis.",
    postop:
      "Extubate on low-dose remifentanil, BP at baseline, 20–30° head up, ICU overnight; aspirin from day 1. No scalp blocks (they may compromise the donor vessel); acetaminophen 1 g IV, small opioid doses, meperidine 10–20 mg for shivering; ondansetron ± metoclopramide. Angiogram for graft patency; CT for any change.",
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
    procedure:
      "Supratentorial or infratentorial, intra- or extra-axial tumors resected through a linear or horseshoe incision and craniotomy (or craniectomy in the posterior fossa) with Mayfield fixation, navigation, microscope, CUSA, evoked potentials, lumbar drain or ventriculostomy; fluorescent dyes, intraoperative MRI, laser ablation or minimally invasive routes in some. Usually 3–5 h; blood loss 50–500 mL (more with meningiomas and renal cell metastases); cefazolin 2 g IV; dexamethasone every 6 h. Mortality 0–5%.",
    preop:
      "Usually healthy apart from the tumor: raised ICP (headache, vomiting, visual change), seizures, deficits; most are on steroids. A Cushing triad (hypertension, bradycardia, irregular breathing) resolves when ICP falls, so do not chase the BP beforehand. Review imaging (midline shift, effaced cisterns, hydrocephalus) and talk with the surgeon about position, tumor type and blood loss (meningiomas and renal cell metastases bleed). Some have taken oral 5-aminolevulinic acid 3 h before induction (light sensitivity for 24 h, hypersensitivity, lactic acidosis, nausea). Tests: coagulation, Hct, electrolytes, ECG as indicated. No sedation if ICP may be raised; otherwise standard premedication. Acetaminophen 1000 mg PO; aprepitant 40–80 mg PO for posterior fossa surgery or severe PONV.",
    room: "Standard monitors, arterial line (level at the head), CVP, urine output; precordial Doppler if the head is up ≥30° or sitting (venous air embolism); evoked potentials (fine with ≤0.6% isoflurane and 50% N₂O). Two 16–18 G IVs; type and screen or cross; balanced salt solution 2–3 mL/kg/h (≤3 mL/kg/h plus urine output), albumin 5% if volume is needed. Reinforced or RAE tube taped where the surgeon wants it. Mannitol, furosemide, dexamethasone; labetalol, esmolol, clevidipine or SNP.",
    airway:
      "If in a stereotactic frame or a difficult airway is expected, awake fiberoptic intubation first with good topical anesthesia. Otherwise propofol 1–3 mg/kg, fentanyl 5 mcg/kg, rocuronium 0.6 mg/kg or vecuronium 0.1 mg/kg; deep anesthesia and full paralysis before laryngoscopy; with raised ICP add hyperventilation and remifentanil 2–3 mcg/kg.",
    maintenance:
      "Isoflurane or sevoflurane ≤1 MAC (≤½ MAC with evoked potentials) in 50:50 O₂/N₂O, or propofol 50–100 mcg/kg/min in place of N₂O; remifentanil 0.05–0.2 mcg/kg/min; rocuronium 5–10 mg for excess EMG activity. ICP: normovolemia, normal BP, PaO₂ over 100, dexamethasone 8–12 mg, PaCO₂ 25–30 mm Hg, propofol instead of N₂O, mannitol 0.5–1.0 g/kg ± furosemide 10–20 mg (watch K⁺; rapid mannitol drops BP), lumbar drain opened as needed (tell the surgeon the volume), head up 20–30°. Brief ICP rises to 50–60 mm Hg are tolerated if stopped quickly; sustained ICP over 25–30 mm Hg is harmful. Fluorescent dyes (fluorescein, 5-ALA) can cause anaphylaxis. After resection the surgeon may ask for MAP 90–100 mm Hg to test hemostasis.",
    positioning:
      "Supine with head in Mayfield pins turned to the side and a shoulder roll for frontal, temporal and anterior parietal tumors; lateral (park-bench on a beanbag, axillary roll) for posterior parietal, temporal and cerebellopontine angle tumors such as acoustic neuromas; prone or sitting for occipital, midline cerebellar, 4th ventricle and pineal tumors. Pad pressure points and protect the eyes.",
    concerns:
      "Raised ICP and herniation, venous sinus injury and air embolism, massive bleeding from vascular tumors, CSF leak 1–3%, neurologic deficit 0–10%, seizures, endocrine problems; in the sitting position quadriplegia from neck flexion and tension pneumocephalus.",
    postop:
      "Stop propofol at dural closure, keep remifentanil 0.05 mcg/kg/min, reverse, and extubate when breathing; control BP (labetalol, esmolol, clevidipine or SNP) to protect the resection bed. Metoclopramide 10–20 mg and ondansetron 4 mg 30 min before extubation. 20–30° head up, ICU or step-down for 1–3 days. Acetaminophen 1 g IV, scalp block (0.5% bupivacaine with epinephrine), small opioid doses, meperidine 10–20 mg for shivering. Seizures: levetiracetam 1 g or phenytoin 1 g (not with dextrose). Slow waking or a new deficit: CT (tension pneumocephalus after sitting cases).",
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
    procedure:
      "For tumors (or AVMs) in or near speech or motor cortex: sedated for the opening, awakened once the dura is open for direct cortical stimulation and mapping, then awake (talking) or re-sedated for the resection depending on where the lesion lies. A sedation technique without an airway device is described here; some centers instead use asleep-awake-asleep with an ETT or LMA during the asleep phases.",
    preop:
      "Otherwise healthy with a lesion in eloquent cortex. The patient and family should meet the anesthesiologist and the monitoring neurologist to go through every step; a well-informed patient is the key. Warn them the Foley will feel like a full bladder once awake. Midazolam 1–3 mg IV (respiratory depression raises ICP); ondansetron 4 mg IV slowly and every 4 h; caffeine 100–200 mg PO for caffeine-dependent patients; acetaminophen 1000 mg PO; aprepitant 40–80 mg PO with a history of severe PONV.",
    room: "Standard monitors and nasal oxygen; arterial line and central line (subclavian or antecubital PICC) on the side of the lesion so the other limbs are free for mapping. Nasal airway or high-flow nasal oxygen (e.g., Optiflow), LMA ready. Iced sterile saline for the surgeon. Dexmedetomidine, propofol, remifentanil, midazolam, flumazenil; labetalol, esmolol, SNP. Wireless microphone near the mouth. Drapes leave the face and airway visible.",
    airway:
      "No airway device in the sedation technique described: oxygen by nasal prongs; nasal airway or high-flow nasal oxygen for mild obstruction; LMA if a seizure needs airway support.",
    maintenance:
      "Mannitol 0.5 g/kg slowly for space-occupying lesions (ask the surgeon). Midazolam titrated (1–10 mg); dexmedetomidine 1 mcg/kg over 10–15 min then 0.2–0.7 mcg/kg/h (typically 0.4), with low BP and HR sometimes needing a vagolytic or pressor; propofol 25–75 mcg/kg/min for the stimulating parts. Scalp blocks (supraorbital, temporal, occipital) with 0.5% bupivacaine with epinephrine; local to lines, pin sites and incision; lidocaine gel held 2–3 min before the Foley. Stop dexmedetomidine and propofol at the end of the craniotomy; awake within about 20 min (flumazenil if midazolam lingers). Stimulation seizures: iced saline on the cortex, then propofol 20–30 mg through the central line. Remifentanil about 0.05 mcg/kg/min helps an awake patient tolerate the position. Resume the infusions for closure.",
    positioning:
      "Lounge-chair position with Mayfield pins after local infiltration; drapes arranged so the anesthesiologist and neuromonitoring team see and reach the face. Pad pressure points.",
    concerns:
      "Airway obstruction or apnea under sedation, seizures during stimulation, pain or anxiety, hypotension and bradycardia with dexmedetomidine, need to convert to general anesthesia.",
    postop:
      "Stop infusions in the final phase of closure; control BP with labetalol, esmolol or SNP; usually awake and alert for transport to ICU. Reinforce scalp blocks; early walking, eating and Foley removal.",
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
    procedure:
      "Removal of bone tumors (eosinophilic granuloma, hemangioma, osteoma, epidermoid, dermoid, metastasis, osteosarcoma, fibrous dysplasia, meningioma; chordoma and chondrosarcoma at the skull base) by craniotomy or piecemeal craniectomy, usually without opening the dura, then cranioplasty (methyl methacrylate, hydroxyapatite, autologous bone or a later custom implant); skull-base lesions may be approached intracranially. Head in a horseshoe or Shea headrest, or pins if it must be still. 1–4 h; blood loss 25–500 mL; cefazolin 2 g IV. Mortality 0–2%.",
    preop:
      "As for tumor craniotomy, but these patients rarely have raised ICP. Review imaging and the plan with the surgeon (bone graft site, possible sinus exposure).",
    room: "Standard monitors, arterial line (level at the head), CVP, urine output; precordial Doppler if the head is up ≥30° or sitting (venous air embolism); evoked potentials (fine with ≤0.6% isoflurane and 50% N₂O). Two 16–18 G IVs; type and screen or cross; balanced salt solution 2–3 mL/kg/h (≤3 mL/kg/h plus urine output), albumin 5% if volume is needed. Reinforced or RAE tube taped where the surgeon wants it. Mannitol, furosemide, dexamethasone; labetalol, esmolol, clevidipine or SNP.",
    airway:
      "Standard induction (propofol, fentanyl, rocuronium); reinforced or RAE tube taped where the surgeon wants it.",
    maintenance:
      "As for tumor craniotomy; brain relaxation is usually unnecessary unless the approach is intracranial. The surgeon may ask for BP control at closure to avoid bleeding into the tumor bed.",
    positioning:
      "Supine for frontal, temporal or parietal tumors; lateral for temporal or parietal bone; prone or sitting for occipital and suboccipital tumors. Pad pressure points and protect the eyes.",
    concerns:
      "Massive bleeding from a venous sinus injury; infection, CSF leak, neurologic disability (usually under 5%).",
    postop:
      "ICU or close observation; epidural drain; BP control. Metoclopramide 10–20 mg and ondansetron 4 mg 30 min before extubation. 20–30° head up, ICU or step-down for 1–3 days. Acetaminophen 1 g IV, scalp block (0.5% bupivacaine with epinephrine), small opioid doses, meperidine 10–20 mg for shivering. Seizures: levetiracetam 1 g or phenytoin 1 g (not with dextrose). Slow waking or a new deficit: CT (tension pneumocephalus after sitting cases).",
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
    procedure:
      "Evacuation of epidural (arterial, urgent), acute subdural or intraparenchymal hematoma, debridement of penetrating or depressed fractures, frontal sinus repair, or wide frontotemporoparietal decompressive craniectomy (also for malignant edema after stroke) through a question-mark incision; temporal burr hole first so it can be widened fast. Chronic subdurals through burr holes. Lateral position if the C-spine is not cleared. 1.5–4 h; blood loss 25–500 mL (more with sinus injury); cefazolin 2 g IV. Mortality 10–50% by lesion (highest acute subdural).",
    preop:
      "TBI is the leading cause of death under 24. Secure the airway (obstruction, coma, aspiration); occipital injuries can cause apnea; neurogenic pulmonary edema in up to 20%. Most are hypertensive and tachycardic; even brief SBP under 90 mm Hg worsens outcome; a Cushing triad resolves with decompression, so go to the OR rather than treating BP. GCS (8 or less is coma), pupils, posturing. Look for other injuries (ATLS); bleeding in chest or abdomen in an unstable patient comes first. Coagulopathy resembling DIC; anticoagulated patients may need products or factor VIIa. No premedication; steroids are not recommended. Tests: CT, Hct, PT, PTT as time allows.",
    room: "Arterial line (level at the head), CVP if extensive or unstable, urine output; EEG, evoked potentials, jugular bulb saturation if wanted. One or two 14–16 G IVs; blood available (transfuse for Hct under 27, aiming for about 30); balanced salt solution 1–3 mL/kg/h (<3 mL/kg/h plus urine output), albumin 5% for volume, no glucose solutions (glucose 80–180 mg/dL). Mannitol, furosemide, 3% saline; phenylephrine or norepinephrine; tranexamic acid. Avoid hypothermia.",
    airway:
      "Full stomach and possible C-spine injury: rapid sequence with in-line stabilization as in the trauma airway setup; no nasal intubation with possible basilar or maxillary fractures. Stable: propofol 1–3 mg/kg + fentanyl 2–5 mcg/kg; unstable: etomidate 0.1–0.4 mg/kg; ketamine is not used here because of its effect on ICP. Comatose patients may need only oxygen, relaxant and low-dose isoflurane (0.5%) or sevoflurane (1%). Vecuronium 0.1 mg/kg or rocuronium 1 mg/kg; succinylcholine is still acceptable in an emergency. Remifentanil 2–5 mcg/kg 1–2 min before laryngoscopy; hydrate hypovolemic patients (saline with 5% albumin) first.",
    maintenance:
      "Isoflurane or sevoflurane under 1 MAC (with propofol and hyperventilation) or a propofol infusion; avoid N₂O with high ICP, pneumothorax or pneumocephalus. SBP over 100 mm Hg (ages 50–69) or ≥110 (15–49 and over 70), CPP about 70; treat hypotension with volume first, then phenylephrine or norepinephrine. Avoid prophylactic hyperventilation (PaCO₂ 25–30 if herniation is imminent). Mannitol 0.25–1.0 g/kg (diuresis in 20–30 min; up to 320 mOsm/L; rapid infusion causes hypotension) with furosemide 10–20 mg, or 3% saline 2–3 mL/kg. Tranexamic acid 1 g over 10 min then 1 g over 8 h for persistent bleeding, started within 3 h of injury. No high-dose steroids.",
    positioning:
      "Supine in Mayfield pins, head turned, shoulder roll; lateral if the C-spine is not cleared; prone or sitting for occipital or posterior fossa lesions. Pad pressure points, protect the eyes; the head dressing can move the tube at the end.",
    concerns:
      "Herniation, hypotension, coagulopathy and DIC, massive bleeding from venous sinuses, seizures, SIADH, cerebral salt wasting and diabetes insipidus, neurogenic pulmonary edema.",
    postop:
      "Usually stays intubated and ventilated until neurologic recovery is clear: dexmedetomidine 0.2–0.7 mcg/kg/h or propofol 20–75 mcg/kg/min (not above 5 mg/kg/h; propofol infusion syndrome). ICP monitor or EVD; serial CT. Seizures: levetiracetam 1 g or phenytoin 1 g. Distinguish SIADH, salt wasting and DI (high urine output, low urine osmolality, rising Na⁺). Late hydrocephalus may need a shunt.",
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
    procedure:
      "Retromastoid craniectomy into the cerebellopontine angle to move a compressing artery (usually superior cerebellar for trigeminal neuralgia, AICA or vertebral for hemifacial spasm, PICA or vertebral for glossopharyngeal neuralgia) off the nerve with Teflon felt, or partial nerve section; cutting IX or X can cause vasomotor instability. Facial nerve EMG and BAER monitoring. Lateral with the head up; 2–3 h; blood loss 25–250 mL (vertebral artery or sinus injury can bleed massively); cefazolin 2 g IV. Success 75–95%. Precordial Doppler or TEE if the head is up 30° or more.",
    preop:
      "Usually 60–70, often hypertensive (control it beforehand; expect exaggerated responses), failed carbamazepine, radiosurgery or rhizotomy. Identify trigger points so the mask and induction avoid them. Routine tests. Midazolam 1–3 mg IV if wanted; acetaminophen 1000 mg PO and aprepitant 40–80 mg PO.",
    room: "Standard monitors, arterial line, ± CVP, facial nerve EMG/SSEP/BAER, precordial Doppler or TEE if head-up; one 18 G IV, balanced salt solution 1–3 mL/kg/h (zero balance); mannitol; esmolol and clevidipine for postoperative hypertension; beanbag.",
    airway:
      "Propofol 1–2 mg/kg, relaxant and tracheal intubation; consider oxygen insufflation rather than a tight mask, which can set off the pain.",
    maintenance:
      "Sevoflurane or isoflurane 0.5 MAC with propofol 50 mcg/kg/min, normal BP. Brain relaxation: mannitol 0.25–0.5 g/kg (up to 0.5–1 g/kg), hyperventilation to PaCO₂ 25–30 until the nerve is isolated, lumbar drain opened at dural opening and closed when the nerve work is done.",
    positioning:
      "Lateral park-bench (far lateral) on a beanbag, head up, upper shoulder pulled caudally, shoulder padded, pillow between the legs; pad pressure points and protect the eyes.",
    concerns:
      "Air embolism with the head up, bleeding from the vertebral artery or sinuses, facial numbness 25% (often transient), aseptic meningitis up to 20% at 3–7 days, hearing loss 3%, facial weakness 2%, diplopia. Mortality about 1%.",
    postop:
      "Reverse and extubate when reflexes return; esmolol and/or clevidipine infusion for hypertension. PONV is very common: metoclopramide 20 mg and ondansetron 4–8 mg 30 min before extubation, aprepitant beforehand. ICU or step-down 12–24 h for neurologic checks; acetaminophen 1 g IV, fentanyl 25–50 mcg, scalp infiltration; CT if recovery is slow.",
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
    procedure:
      "Repair of a leak (trauma 73%, tumors, congenital, after transsphenoidal surgery), usually first tried endoscopically through the nose; open repair through a bicoronal incision and bifrontal craniotomy, intradural exploration, frontal lobe elevation (olfactory tracts may be lost), dural graft (fascia lata, pericranium) and sealant; sometimes combined with an ENT approach for tumors. Lumbar drain. 2–3.5 h; blood loss 75–500 mL (sagittal sinus); cefazolin 2 g IV. Mortality ≤5%.",
    preop:
      "Usually 15–65; diagnosis by β-2 transferrin. The anesthetic plan follows the transsphenoidal setup (including its endocrine points when a pituitary cause exists). Avoid anything that raises ICP or causes coughing.",
    room: "Standard monitors, arterial line as indicated, urine output; two 16–18 G IVs; type and screen; mannitol; lumbar drain supplies; microscope, endoscope, navigation.",
    airway:
      "Avoid positive-pressure mask ventilation in a patient with an anterior CSF leak: it can force air in and cause severe pneumocephalus. Standard intravenous induction and intubation, tube taped where the surgeon wants it.",
    maintenance:
      "As for transsphenoidal and tumor surgery; brain relaxation (mannitol, hyperventilation, lumbar drain) is needed until the repair is complete, then no longer.",
    positioning:
      "Supine in Mayfield pins; pad pressure points, protect the eyes. The full head dressing at the end jostles the tube and can cause hypertension and bucking.",
    concerns:
      "Ascending meningitis, recurrent leak, sinus bleeding; coughing, Valsalva and vomiting after surgery raise ICP and can reopen the leak.",
    postop:
      "Smooth emergence without coughing or straining; generous PONV prophylaxis (ondansetron 4–8 mg, metoclopramide); ICU or close observation; no positive-pressure mask ventilation. Acetaminophen 1 g IV, small opioid doses.",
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
    procedure:
      "Through the posterior pharynx (or endoscopically through the nose) the anterior arch of C1 and the odontoid are removed for basilar impression, rheumatoid pannus, odontoid fracture or extradural tumors (chordoma, metastasis); the palate, tongue or mandible may be split; SSEP/BAER, fluoroscopy, microscope. Leaves the craniocervical junction unstable: halo or occipitocervical fusion now or later. Supine with the head in traction or pins; 2.5–3 h; blood loss 25–250 mL; cefazolin 2 g IV. Mortality 0–3%.",
    preop:
      "Usually 20–60; rheumatoid arthritis (atlantoaxial subluxation 25%, basilar compression 8%), trauma or tumor; signs of cord or brainstem compression. Document deficits; C-spine precautions throughout.",
    room: "Standard monitors, arterial line, SSEP/BAER; two IVs; fiberoptic scope, reinforced or RAE tube; tracheostomy set if planned; traction or halo equipment.",
    airway:
      "Fiberoptic intubation (awake if the neck is unstable), nasal if the approach is transoral; sometimes a tracheostomy is done first. Tape the tube securely where the surgeon wants it.",
    maintenance:
      "As for transsphenoidal surgery (sevoflurane or propofol with remifentanil, normocapnia), adapted to evoked-potential monitoring; keep the neck neutral and in traction.",
    positioning:
      "Supine with the head in traction (tongs or halter) or pins, neck neutral; pad pressure points and protect the eyes; C-spine precautions during and after.",
    concerns:
      "Unstable craniocervical junction, airway swelling after retraction, CSF leak, infection, neurologic injury, rare massive bleeding (each under 5%).",
    postop:
      "May stay intubated; ICU or close observation watching for airway swelling and stridor; C-spine precautions; analgesia as for transsphenoidal surgery.",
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
    procedure:
      "Endonasal (endoscopic or microscopic; sublabial rarely) through the sphenoid sinus and sellar floor, keeping to the midline between the carotids; fat, muscle or fascia graft from thigh or abdomen if there is a CSF leak; nose may be packed. Supine, head up 20–30°; 2.5–3 h; blood loss 25–250 mL (much more if the carotid or cavernous sinus is entered); cefazolin 2 g IV. Mortality 1%.",
    preop:
      "Nonfunctioning pituitary tumors present large (headache, bitemporal field loss, panhypopituitarism); secreting tumors present early. Prolactinoma: few implications beyond mass effect. Cushing disease: hypertension with diastolic dysfunction, OSA, hyperglycemia (treat over 180 mg/dL), fragile skin and veins, proximal myopathy affecting apparent reversal. Acromegaly: big jaw and tongue, redundant pharyngeal tissue (hard mask and intubation; hoarseness or stridor needs airway evaluation), OSA, hypertension, cardiomyopathy, arrhythmias, diabetes; ulnar flow may be poor (do an Allen test before a radial line). Pituitary apoplexy is an emergency: stabilize with volume and high-dose steroids. Endocrine replacement established before surgery; stress-dose hydrocortisone (e.g., 100 mg IV every 8 h) is often unnecessary and should follow symptoms and cortisol levels. Tests: endocrine studies, metabolic panel, Hct; high Ca²⁺ may mean MEN 1. Midazolam 1–2 mg if ICP is not raised (acromegalic patients may obstruct with small sedative doses); mannitol 0.25 g/kg 20 min before induction if ICP is raised. Acetaminophen 1000 mg PO; aprepitant 40–80 mg PO with a history of severe PONV.",
    room: "Standard monitors ± arterial line (Allen test in acromegaly), urine output, CVP and precordial Doppler if at risk of air embolism (head up over 30°); one or two 16–18 G IVs with extra access for possible carotid bleeding; balanced salt solution 1–3 mL/kg/h; type and screen. Remove any throat pack before extubation. Table turned 90–180°: long circuit and lines.",
    airway:
      "Standard induction and standard or oral RAE tube taped at the far left of the mouth (the surgeon works from the right). Expected difficult airway (severe acromegaly): awake fiberoptic intubation before induction; an LMA may be hard to place. Raised ICP: induce as for a brain tumor.",
    maintenance:
      "Sevoflurane or propofol infusion with remifentanil; usually no more relaxant after intubation (the head is in pins). Normocapnia: hyperventilation makes the tumor harder to reach. Topical vasoconstrictors and lidocaine with epinephrine can cause hypertension, arrhythmias and ischemia; nasal dissection is stimulating. The surgeon may ask for a Valsalva, jugular compression or saline through a lumbar drain to bring the tumor down, and a Valsalva to test for a CSF leak. Carotid or sphenopalatine artery injury: large rapid bleeding and stroke risk (deliberate hypotension may help repair; carotid compression can cause ischemia). Venous air embolism if the cavernous sinus is entered.",
    positioning:
      "Supine, head up 20–30°, shoulder roll, head in pins; table turned 90–180° with the anesthesiologist at the side or foot. Pad pressure points and protect the eyes.",
    concerns:
      "Carotid or sphenopalatine artery injury, air embolism, hypertension and arrhythmias from vasoconstrictors, airway obstruction in acromegaly. Anterior pituitary insufficiency 19%, DI 0.5–31%, SIADH 9–25%, sinusitis 8.5%, CSF leak 3.5%, visual loss 1.8%, meningitis 1.5%, carotid injury 1.1%.",
    postop:
      "Suction blood from the pharynx, remove any throat pack, empty the stomach with an OG tube, then extubate before vigorous coughing (no straining after a CSF leak); with nasal packs the patient must mouth-breathe, so keep the tube until fully awake if the airway is in doubt. Ondansetron 4–8 mg and metoclopramide 20 mg 30 min before extubation. Diabetes insipidus 24–48 h after surgery (polyuria, urine specific gravity under 1.005; fluids and/or DDAVP), SIADH, hypopituitarism needing steroids, CSF leak, visual loss (check acuity and fields), cortisol levels. Frontal headache: acetaminophen 1 g IV, fentanyl 25–50 mcg.",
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
    procedure:
      "Ventricular catheter through a frontal or parietal burr hole, valve in a pocket behind the ear, distal catheter tunneled to the peritoneum (VP), the right atrium through a neck vein under fluoroscopy (VA) or the pleura (Valsalva at closure); revisions test each part. ETV fenestrates the floor of the third ventricle endoscopically. About 1 h; blood loss 5–25 mL; cefazolin 2 g IV. Mortality under 1%.",
    preop:
      "Newborn to elderly; symptoms of raised ICP (headache, vomiting, drowsiness, papilledema, seizures, Cushing response with hypertension and bradycardia); an EVD may have been clamped to enlarge the ventricles. Avoid premedication with raised ICP. Acetaminophen 1000 mg PO; aprepitant 40–80 mg PO with a history of severe PONV.",
    room: "Standard monitors (invasive only as indicated); one 18–20 G IV; balanced salt solution 1–3 mL/kg/h (zero balance); OR at 78°F and forced air for children; fluoroscopy for VA shunts.",
    airway:
      "With raised ICP, intravenous induction with propofol 1–2 mg/kg and rocuronium 0.6–1 mg/kg for intubation.",
    maintenance:
      "Isoflurane ≤1% or sevoflurane under 2% in 50:50 N₂O/O₂; rocuronium 0.2 mg/kg as needed; controlled ventilation to PetCO₂ 35–40 mm Hg; normotension. Tunneling is very stimulating (bolus propofol or remifentanil). ETV: puncturing the third-ventricle floor can cause severe bradycardia or asystole (tell the surgeon at once) and the basilar artery can be injured.",
    positioning:
      "Supine, head turned to the opposite side, bolster under the shoulder; head, chest and abdomen prepped, so equipment and lines stay at the sides; table turned 180°. Pad pressure points and protect the eyes.",
    concerns:
      "Raised ICP at induction, bradycardia or asystole and basilar artery injury with ETV, valve malfunction, infection up to 15%, bleeding or subdural hematoma under 1%.",
    postop:
      "Reverse and extubate at the end; metoclopramide 10–20 mg and ondansetron 4 mg 30 min before. PACU then ward, often flat for 24 h. Acetaminophen (children under 2: 10–15 mg/kg rectally every 4 h; adults 1 g IV every 6 h), fentanyl 25–50 mcg as needed.",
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
    procedure:
      "Suboccipital craniectomy including the foramen magnum, removal of the C1 arch (and more laminae as needed), division of bands, opening the dura, lysing adhesions, reducing the tonsils, sometimes a fourth-ventricle stent, and a loose dural patch (pericranium, fascia lata, bovine pericardium). Prone or sitting; 2.5–3.5 h; blood loss 25–250 mL (vertebral artery or transverse sinus injury); cefazolin 2 g IV. Mortality 0–3% (usually respiratory arrest).",
    preop:
      "Infant to 70 (Chiari I average 41); hydrocephalus, syringomyelia, scoliosis, myelodysplasia; dysphagia and weak gag may already be present. Document deficits; note symptoms that change with head position. Usual premedication for elective cases; acetaminophen 1000 mg PO and aprepitant 40–80 mg PO.",
    room: "Standard monitors, arterial line, ± urinary catheter, MEP/SSEP; for the sitting position also a CVP (tip confirmed before incision) and precordial Doppler (check with 1 mL agitated saline). 16–18 G IV; balanced salt solution 1–3 mL/kg/h; type and cross 1–2 U. BP cuff on the leg if an arm cuff would be leaned on.",
    airway:
      "Discuss the neck with the surgeon; minimize neck motion (video laryngoscope or fiberoptic if unstable or symptoms change with position). Propofol 0.5–2.5 mg/kg; with MEPs, succinylcholine or rocuronium 0.5 mg/kg, or deep anesthesia with remifentanil 1.5 mcg/kg, so neuromuscular function returns quickly.",
    maintenance:
      "With evoked potentials: no ongoing relaxant (MEPs), no more than 0.5 MAC volatile with 50% N₂O (or TIVA), remifentanil infusion; tell the monitoring team of any change in depth, agent, BP, CO₂ or O₂. MAP over 80 mm Hg for cord perfusion. Consider ketamine 0.25 mg/kg/h and/or lidocaine 1–2 mg/kg/h for chronic pain. Brainstem manipulation causes BP and heart rate instability; air embolism risk.",
    positioning:
      "Prone in Mayfield pins with the neck neutral and no pressure on the tube (uvula, palate), eyes and genitals checked; malposition over hours can injure the cord (consider repositioning the head if evoked potentials change without another cause). Sitting position is rarely used (air embolism monitoring).",
    concerns:
      "Air embolism, cardiovascular instability with brainstem handling, vertebral artery or sinus bleeding, postoperative respiratory depression (14%, up to 5 days), dysphagia and weak gag, aseptic meningitis, CSF leak.",
    postop:
      "Extubate only when fully awake and following commands (cuff-leak test; airway exchange catheter or keep the tube if in doubt; 4% lidocaine 4 mL down the tube limits coughing). Give a longer-acting opioid before emergence (hydromorphone 0.2–0.6 mg IV), acetaminophen 1 g IV, wound infiltration; ketorolac or celecoxib as the surgeon agrees. ICU or constant observation for neurologic and respiratory monitoring.",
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
    procedure:
      "Frame-based (four pins under local, 5–10 min in a cooperative adult; imaging with fiducials) or frameless image-guided navigation, sometimes robotic; used for biopsies, cyst drainage, catheters or electrodes through a burr or twist-drill hole, and to plan small craniotomies. Avoid hyperventilation, diuresis and CSF drainage early in image-guided cases (brain shift). Radiosurgery is done outside the OR; children usually need general anesthesia across several sites for 5–8 h (frame, imaging, planning 1–3 h, treatment 1–2 h).",
    preop:
      "Usually otherwise healthy; see the setup for the underlying procedure (tumor, AVM, functional surgery). Cooperative adults need little or no sedation for frame placement and imaging.",
    room: "Standard monitors and oxygen; the tool to remove the frame must stay with the patient for an airway emergency; airway equipment including fiberoptic; for radiosurgery in children, transport monitors and drugs for each location.",
    airway:
      "Biopsies: local anesthesia with sedation or general anesthesia; complete resections (e.g., AVM): general anesthesia. With a frame on, conventional laryngoscopy may be impossible: awake fiberoptic intubation, or remove the frame in an emergency.",
    maintenance:
      "Sedation light enough for the surgeon to test movement during and after biopsy, deepest for drilling and dural opening; watch ventilation under the drapes. For radiosurgery in children, start general anesthesia in the imaging suite before the frame and keep it through planning and treatment.",
    positioning:
      "Supine with the frame attached to the table or head in pins for frameless navigation; line of sight kept for the infrared camera; avoid patient movement during registration. Pad pressure points and protect the eyes.",
    concerns:
      "Airway access limited by the frame and drapes; sedation deep enough for drilling yet light enough for testing; for pediatric radiosurgery, anesthesia across several sites and during transport.",
    postop:
      "At the end the frame is removed and the patient goes to the recovery room; children having radiosurgery are woken once the frame comes off after treatment.",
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
    procedure:
      "Frame-based or frameless stereotactic placement of DBS electrodes (STN or GPi for Parkinson disease, GPi for dystonia, Vim for tremor) through a 2–3 cm incision and burr hole, with awake microelectrode recording and macrostimulation; the pulse generator goes in an infraclavicular pocket, often in a separate procedure or at the end under general anesthesia. MR-guided focused ultrasound lesions the Vim thalamus without an incision (frame under local; head in a cooled-water helmet); laser ablation and MRI-guided implants are done under general anesthesia with anatomic targeting. 3–5 h; blood loss 25–150 mL; cefazolin 2 g IV. Intracranial hemorrhage 3.3–6%.",
    preop:
      "Parkinson medications are held 8–24 h to bring out symptoms, so the patient may be at their worst (rigidity, tremor, poor cough, dysphagia, reflux and aspiration risk, orthostatic hypotension, urinary retention, laryngospasm or respiratory failure after abrupt withdrawal). Rebound hypertension may need treatment. Selegiline or rasagiline (MAO-B inhibitors): no meperidine; exaggerated response to sympathomimetics. Document cognition and depression. CXR, consider ABG. No premedication (small fentanyl or midazolam may have been given for the frame). Acetaminophen 1000 mg PO if tolerated.",
    room: "Standard monitors; BP cuff on a leg (less tremor) and lines and monitors on the side of surgery for unilateral cases (keeps the other side free for testing); manual BP and clinical oxygen checks if electronics interfere with recordings; precordial Doppler if the head is up ≥30°. One 18–20 G IV; balanced salt solution 1–3 mL/kg/h. Nitroglycerin, esmolol, atenolol, labetalol. A means of releasing the patient from the frame within reach for an airway emergency. Pillows under the knees; a massage therapist helps comfort.",
    airway:
      "MAC with nasal oxygen; no airway device. In an airway emergency the patient must be released from the frame. General anesthesia (with the cranial wound closed and frame removed) for pulse generator implantation and tunneling.",
    maintenance:
      "Sedation only for the opening and closing: propofol 25–75 mcg/kg/min or dexmedetomidine 0.1–0.4 mcg/kg/h, stopped 20 min before recording (propofol suppresses target neurons); low-dose remifentanil 0.01–0.05 mcg/kg/min if analgesia is needed; local without epinephrine. Keep MAP about 20% below normal during electrode passes (nitroglycerin and/or esmolol infusion or atenolol 0.5–1 mg IV increments; esmolol and atenolol cross into the brain little, so they spare tremor). Avoid central β-blockers (propranolol) and dopamine antagonists (metoclopramide, droperidol).",
    positioning:
      "Supine with the frame fixed to the table and clearance checked; pad pressure points and protect the eyes; pillows under the knees.",
    concerns:
      "Intracerebral hemorrhage (falling mental status, hemiparesis: CT, possible emergency craniotomy), airway loss with the frame on, venous air embolism (cough, chest pain, hypotension, tachycardia).",
    postop:
      "PACU then neurology ward; restart Parkinson medications in PACU (BP may fall); keep MAP under 90 mm Hg (atenolol or labetalol). Ondansetron 4 mg (no metoclopramide); acetaminophen 1 g; report any new deficit to the surgeon at once.",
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
    procedure:
      "Percutaneous or laminectomy (paddle) epidural electrodes placed 2–3 levels below the target, tested with the patient reporting paresthesias (or by EMG under general anesthesia); trial externalization, then pulse generator if pain falls ≥50%. Intrathecal pump: catheter at L3–S1 tunneled to an abdominal pump (tunneling needs general anesthesia or deep sedation). Motor cortex stimulation through a small craniotomy under general anesthesia with SSEP mapping. Prone or lateral; 1.5–3 h; blood loss about 25 mL; cefazolin 2 g IV.",
    preop:
      "Intolerant of pain yet tolerant of analgesics and still at risk of respiratory depression. Continue usual pain drugs until about 2 h before; leave fentanyl patches on unless they will be heated or compressed. Detailed pain and drug history; methadone over 200 mg/day is linked to ventricular dysrhythmias; serotonergic or antipsychotic drugs (serotonin syndrome, NMS); anticonvulsant levels. Explain the awake testing. Chronic opioids slow gastric emptying: metoclopramide 10–20 mg IV 30 min before and sodium citrate 30 mL; titrated midazolam; acetaminophen 1000 mg PO.",
    room: "Standard monitors; one 18 G IV; balanced salt solution 1–3 mL/kg/h. Bolsters or Wilson frame; supplies for a thoracic epidural; generous local (watch the total dose).",
    airway:
      "Awake or lightly sedated for electrode testing; general anesthesia for paddle laminectomies (sometimes), cortical stimulators and pump tunneling. Prone or lateral sedation needs a plan for the airway.",
    maintenance:
      "Thoracic epidural (sitting) at the incision level, 2–3 levels below the target: 8–10 mL of 0.75% bupivacaine as a single bolus gives surgical anesthesia without blocking the cord above for mapping. Avoid oversedation and keep systemic analgesics low so the patient can describe paresthesias. Serotonin syndrome versus NMS can be triggered by meperidine, droperidol, metoclopramide or oxycodone (dantrolene may help NMS, not serotonin syndrome).",
    positioning:
      "Prone, the patient positioning themself on bolsters (hips and upper chest) or a Wilson frame, or lateral; pad pressure points and protect the eyes.",
    concerns:
      "Spinal cord injury, epidural hematoma, infection and hardware failure (5–10%), withdrawal if pain relief lets usual opioids feel like an overdose or if pump therapy stops abruptly.",
    postop:
      "Prompt neurologic check. Pain may flare (neuropathic pain may need IV lidocaine or ketamine); acute pain service consult; multimodal analgesia with acetaminophen and small opioid doses, watching for respiratory depression; watch for withdrawal.",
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
    procedure:
      "Left neck incision at C6–C7 (carotid-type) to wrap the electrode around the left vagus below its cardiac branches, and an infraclavicular pocket for the generator; lead testing can cause bradycardia, rarely asystole. For refractory partial seizures or depression. About 1.5 h; blood loss under 50 mL (carotid or jugular injury can bleed); cefazolin 2 g IV.",
    preop:
      "Continue antiepileptics through the morning of surgery; get a description of the seizures. Antiepileptics add to anesthetics and shorten relaxant duration; valproate and carbamazepine affect the liver, several lower Hct, platelets or WBC (CBC, LFTs). Antidepressants (MAOIs, SSRIs) interact (meperidine and serotonin syndrome). Often developmentally delayed. Standard premedication; acetaminophen 1000 mg PO.",
    room: "Standard monitors (no EEG needed); oxygen saturation and end-tidal CO₂ show ventilation and oxygenation; one 18 G IV (carotid or jugular injury can bleed significantly); balanced salt solution 4–6 mL/kg/h; atropine ready.",
    airway:
      "General anesthesia with tracheal intubation: standard induction, then a nondepolarizing relaxant (expect resistance to relaxants, including succinylcholine, from enzyme induction).",
    maintenance:
      "Standard maintenance, usually no more relaxant. Hyperventilation can promote seizures; sevoflurane can cause epileptiform EEG activity. The surgeon says when stimulation starts: severe bradycardia or asystole (under 1%) — stop stimulation, atropine 0.5 mg IV, CPR if needed. Vagal stimulation can also cause bronchospasm.",
    positioning:
      "Supine, head turned to the right with the neck extended for the left cervical incision; pad pressure points and protect the eyes.",
    concerns:
      "Asystole during testing, bronchospasm, seizures, carotid or jugular injury; later hoarseness (about 50%), cough, dysphagia and dyspnea during stimulation (OSA may worsen).",
    postop:
      "Watch for seizures for 8 h, altered mental status, vocal cord palsy and a peritracheal hematoma that can obstruct the airway. Ondansetron 4 mg 30–60 min before extubation; acetaminophen 1 g IV, fentanyl 25–50 mcg as needed.",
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
    procedure:
      "Anterior temporal lobectomy or selective amygdalohippocampectomy through a question-mark incision (dominance from fMRI or Wada); surface or depth electrode placement for days of video-EEG before resection; resection of a lesional focus; corpus callosotomy (sagittal sinus: air embolism or bleeding); stereotactic laser ablation in the MRI under general anesthesia; responsive neurostimulation. Electrocorticography or speech mapping changes the anesthetic and must be agreed beforehand. About 3 h; blood loss 250–500 mL with craniotomy; cefazolin 2 g IV.",
    preop:
      "Continue antiepileptics through the morning; record seizure type and aura. Drug effects: liver (valproate, carbamazepine), low Hct, platelets or WBC (CBC, LFTs), vomiting with levetiracetam; additive sedation and shorter relaxant duration. Explain wake-up testing in detail if planned. Stereotactic frame: awake fiberoptic intubation. Standard premedication; acetaminophen 1000 mg PO.",
    room: "Standard monitors, arterial line, ± CVP, urine output; two 18 G IVs (one for anesthetic infusions) or one plus a CVP; balanced salt solution 4–6 mL/kg/h; iced saline for the cortex; tube changer or LMA if asleep-awake-asleep.",
    airway:
      "General anesthesia (grids, nondominant lobectomy): standard induction and a nondepolarizing relaxant for intubation only. Awake craniotomy for dominant foci: see that setup. Asleep-awake-asleep: remove the tube over a small tube changer (talking is still possible) and reintubate over it after testing, or use an LMA removed for testing and replaced for closure.",
    maintenance:
      "Standard maintenance with no further relaxant (movement shows light anesthesia; head is in pins). No volatile agents during electrocorticography. Wake-up testing: sevoflurane (± 50% N₂O) and a remifentanil infusion for fast offset and reinduction. Conscious sedation: propofol 25–75 mcg/kg/min with remifentanil 0.02–0.05 mcg/kg/min, or dexmedetomidine 1 mcg/kg over 10 min then 0.2–0.7 mcg/kg/h. Stimulation seizures: iced saline on the cortex.",
    positioning:
      "Semisitting with the head in Mayfield-Kees pins turned to the side and a shoulder roll; table rotated 180° with long lines and circuit; occasionally prone for occipital foci. Pad pressure points and protect the eyes.",
    concerns:
      "Seizures, agitation, local anesthetic toxicity, injury to the brainstem, cranial nerves III and IV, MCA or PCA; air embolism or bleeding from the sagittal sinus during callosotomy.",
    postop:
      "Ondansetron 4 mg ± metoclopramide 10–20 mg 30 min before extubation; wound infiltration with 0.5% bupivacaine (up to about 30 mL) or 0.75% ropivacaine (about 40 mL) with epinephrine; scalp block; acetaminophen 1 g IV; hydromorphone PCA (0.2–0.4 mg, 5–10 min lockout) for some; avoid oversedation. ICU 12–24 h after craniotomy; seizures or edema may need urgent reexploration and grid removal; CT for slow waking.",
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
    procedure:
      "Open laminectomy with EMG-guided stimulation of dorsal rootlets, dividing those with abnormal responses (often 50–75% in cerebral palsy spastic diplegia), or myelotomy; percutaneous RF rhizotomy of L1–S1 roots under fluoroscopy and stimulation (patients with cord injury and anesthesia below T10 may need no anesthetic). Prone; open about 4 h, blood loss 50–250 mL, cefazolin 2 g IV; RF about 2 h. The surgeon may test the dural closure with a Valsalva.",
    preop:
      "Usually 3–55, with cerebral palsy, multiple sclerosis or spinal cord injury; failed oral drugs, botulinum toxin or intrathecal baclofen. Continue usual medications. Jaffe refers the anesthetic plan to its pediatric spinal dysraphism section.",
    room: "Standard monitors; EMG and nerve stimulator; IV access for a 4 h prone case; fluoroscope and RF generator for the percutaneous version.",
    airway:
      "General anesthesia with tracheal intubation for the open procedure; relaxant for intubation only, so EMG responses can be recorded.",
    maintenance:
      "An anesthetic that allows EMG recordings: no muscle relaxation after intubation and stable depth throughout the tedious rootlet testing. Valsalva on the surgeon's request to test the dural closure.",
    positioning:
      "Prone for both the open rhizotomy or myelotomy and the percutaneous RF rhizotomy (needles in the lumbar region under A-P and lateral fluoroscopy); pad pressure points and protect the eyes.",
    concerns:
      "CSF leak, infection, hemorrhage and neurologic impairment (each under 5%); mortality under 1%; unstable anesthetic depth spoils the rootlet testing.",
    postop:
      "Head flat; PACU then room for both. Pain score about 4 of 10 after the open procedure and 2 after RF rhizotomy; the legs should be flaccid after RF rhizotomy; watch the wound for CSF leak.",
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
    procedure:
      "A needle from the cheek into the foramen ovale under fluoroscopy, then RF lesioning (most common; the patient is woken to localize the stimulus, then reanesthetized for each adjustment or ~1 min lesion), balloon compression of the ganglion (can stay sedated), or glycerol injection (now rare; sitting with the head flexed, painful, kept sitting for 1 h). 0.5–1.5 h; no blood loss; usually no antibiotics. Recurrence about 50% in 5 years (more than 50% after glycerol).",
    preop:
      "Usually 60–70, more women; most are hypertensive (control it beforehand, but intraoperative hypertension is often unavoidable). Second-line drugs (carbamazepine or oxcarbazepine, phenytoin, baclofen, gabapentin, antidepressants): CBC and platelets with carbamazepine, drug levels. Midazolam 1–4 mg IV; acetaminophen 1000 mg PO.",
    room: "Standard monitors (arterial line for poorly controlled hypertension); one 18–20 G IV; balanced salt solution 1–3 mL/kg/h; nasal cannula taped above the eye on the operative side (high-flow nasal oxygen for OSA); nasal airway; labetalol, esmolol, clevidipine; fluoroscopy.",
    airway:
      "No tube: preoxygenate with deep breaths through the nose, then bolus induction into a fast-running IV; apnea for 1–2 min and obstruction while the surgeon's hand is in the mouth — jaw thrust or a nasal airway.",
    maintenance:
      "Methohexital 0.5 mg/kg (preferred) or propofol 1 mg/kg (or less with remifentanil 0.5 mcg/kg) as boluses; infusions are unsuitable because waking is too slow. Each repeat dose can be smaller. Hypertension during stimulation and lesioning is expected: labetalol, esmolol boluses, clevidipine infusion (a preoperative clonidine patch only partly helps). Watch for the oculocardiac reflex.",
    positioning:
      "Reclining with the head midline, table turned 180°; for glycerol, sitting with the head flexed after needle placement. Pad pressure points and protect the eyes.",
    concerns:
      "Needle cannot be placed (stop after 30–40 min), cheek hematoma from a facial artery branch, apnea from glycerol reaching the fourth ventricle, oculocardiac reflex; facial numbness or anesthesia dolorosa about 4%, diplopia under 4%, chewing problems.",
    postop:
      "After glycerol: sitting with the head flexed for 1 h, ice to the cheek, opioids often needed. After RF: numb face is the end point. PACU; acetaminophen 1 g, fentanyl 25–50 mcg; ondansetron 4 mg.",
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
    procedure:
      "For type II odontoid fractures (through the waist of the dens; 10–20% of cervical fractures are odontoid). Supine, head in mild extension with 5–10 lb traction and a radiolucent jaw distractor holding the mouth open; transverse incision at about C5, dissection between trachea and esophagus and the carotid sheath; a screw is drilled through the C2 body into the dens under biplanar fluoroscopy (mandatory), then flexion-extension fluoroscopy checks C1–C2 stability. 2–3 h; blood loss 25–200 mL; cefazolin 2 g IV.",
    preop:
      "Document motor and sensory deficits carefully (head or neck position can change signs and symptoms). Antiplatelet agents stopped 5 days before elective surgery. Usual premedication for chronic disease; acetaminophen 1000 mg PO and aprepitant 40–80 mg PO with a sip of water. For an awake intubation: thorough topicalization and cautious sedation (dexmedetomidine 0.5–1 mcg/kg over 10 min) so coughing and gagging do not move the neck. Usually trauma: look for other injuries (chest, airway, face) and for neurogenic shock (low BP and HR: fluids and atropine; arterial line and MAP above 80 mm Hg if cord injury is suspected).",
    room: "Standard monitors ± arterial line (before induction if there is cord injury or severe stenosis), ± urinary catheter, ± BIS, MEP/SSEP; BP cuff on the ankle (surgeons lean on an arm cuff). One 16–18 G IV; balanced salt solution or LR 1–3 mL/kg/h, goal-directed; type and crossmatch 1–2 units. Fiberoptic scope and video laryngoscope; biplanar fluoroscopy.",
    airway:
      "Agree the airway plan with the surgeon first. Stable neck: standard laryngoscopy is acceptable (manual in-line stabilization reduces movement but makes laryngoscopy harder). Unstable neck, expected difficult airway or symptoms with neck movement: fiberoptic intubation awake or asleep (± LMA), a lighted stylet or a video laryngoscope; awake intubation allows a neurologic check after intubation and positioning. Induction propofol 0.5–2.5 mg/kg; with MEP monitoring, succinylcholine or rocuronium 0.5 mg/kg, or deep anesthesia with a remifentanil bolus of 1.5 mcg/kg. Fiberoptic intubation is advised when C1–C2 is unstable.",
    maintenance:
      "Without evoked potentials: standard maintenance; rocuronium 0.6 mg/kg or vecuronium 0.1 mg/kg for positioning and retractor placement, then usually no more. With MEPs and SSEPs: no standard relaxant doses; keep volatile agent and N₂O together under about 0.5 MAC (for example 50% N₂O with up to 0.6% isoflurane plus a remifentanil infusion) or TIVA; tell the monitoring team whenever depth, agent, BP, PaCO₂ or PaO₂ changes; switch to an inhaled agent once monitoring ends. Keep MAP above 80 mm Hg for cord perfusion. Dexamethasone 4–8 mg (discuss with the surgeon for fusions: Jaffe's spine introduction avoids steroids there); consider ketamine 0.25 mg/kg/h and/or lidocaine 1–2 mg/kg/h, especially in chronic pain.",
    positioning:
      "Supine with the head in mild extension and 5–10 lb of traction; radiolucent jaw distractor keeps the mouth open for the anteroposterior view, so secure the tube away from it. Neutral neck alignment throughout; pad pressure points and protect the eyes.",
    concerns:
      "Hardware failure (screw pullout or fracture) about 10%, nonunion 5–10%, superficial wound infection 2%, mortality about 1%; esophageal or recurrent laryngeal nerve injury from retraction (lower the cuff pressure once retractors are in); any sudden fall in MAP is vascular injury until proved otherwise.",
    postop:
      'Leave the tube in until fully awake and obeying commands if the patient goes back into a halo or body jacket. Check for a cuff leak before extubation; if in doubt keep the tube (4 mL of 4% lidocaine down the trachea limits bucking for 15–30 min) or extubate over an airway exchange catheter. Hydromorphone 0.2–0.6 mg IV before emergence (remifentanil gives no postoperative analgesia), wound infiltration, acetaminophen 1 g IV if due. PACU then ward in a cervical collar. Airway obstruction (soft tissue, edema, recurrent laryngeal palsy) or a neck hematoma: open the wound before trying to intubate. Delayed distress can also be a tension pneumothorax (needle at the 2nd intercostal space; the "puff sign" separates it from obstruction). Ketorolac 30 mg IV or celecoxib 200 mg PO after asking the surgeon; ondansetron 4 mg ± metoclopramide 10–20 mg; Hct and a repeat neurologic exam before PACU discharge.',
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
    procedure:
      "Atlantoaxial fixation with wires (Gallie, Brooks), C1–C2 transarticular screws (fusion 87–100%; about 20% of patients have an anomalous vertebral artery that rules them out) or C1 lateral mass and C2 pedicle screws with rods (less vertebral artery risk); occipitocervical fixation with contoured rods and wires or an occipital plate. Iliac or rib autograft. Prone with tong traction or pins. C1–C2 2–3 h, occipitocervical 3–4 h; blood loss 100–500 mL; cefazolin 2 g IV. Halo vest in selected cases.",
    preop:
      "Document motor and sensory deficits carefully (head or neck position can change signs and symptoms). Antiplatelet agents stopped 5 days before elective surgery. Usual premedication for chronic disease; acetaminophen 1000 mg PO and aprepitant 40–80 mg PO with a sip of water. For an awake intubation: thorough topicalization and cautious sedation (dexmedetomidine 0.5–1 mcg/kg over 10 min) so coughing and gagging do not move the neck. Indications include rheumatoid atlantoaxial instability, odontoid and other fractures, tumor, infection, failed fusion and instability after transoral odontoid resection; at least 2 units crossmatched for expected blood loss (more at C1–C2 and with tumor).",
    room: "Standard monitors, arterial line (before induction with cord compression or severe stenosis), ± urinary catheter, ± BIS, MEP/SSEP. One 16–18 G IV (more for tumor); balanced salt solution or LR 1–3 mL/kg/h, goal-directed; type and crossmatch. Fiberoptic scope; Mayfield pins; fluoroscopy.",
    airway:
      "Agree the airway plan with the surgeon first. Stable neck: standard laryngoscopy is acceptable (manual in-line stabilization reduces movement but makes laryngoscopy harder). Unstable neck, expected difficult airway or symptoms with neck movement: fiberoptic intubation awake or asleep (± LMA), a lighted stylet or a video laryngoscope; awake intubation allows a neurologic check after intubation and positioning. Induction propofol 0.5–2.5 mg/kg; with MEP monitoring, succinylcholine or rocuronium 0.5 mg/kg, or deep anesthesia with a remifentanil bolus of 1.5 mcg/kg. Jaffe lists fiberoptic intubation and SSEPs for these cases; an awake technique lets you check strength after turning prone.",
    maintenance:
      "Without evoked potentials: standard maintenance; rocuronium 0.6 mg/kg or vecuronium 0.1 mg/kg for positioning and retractor placement, then usually no more. With MEPs and SSEPs: no standard relaxant doses; keep volatile agent and N₂O together under about 0.5 MAC (for example 50% N₂O with up to 0.6% isoflurane plus a remifentanil infusion) or TIVA; tell the monitoring team whenever depth, agent, BP, PaCO₂ or PaO₂ changes; switch to an inhaled agent once monitoring ends. Keep MAP above 80 mm Hg for cord perfusion. Dexamethasone 4–8 mg (discuss with the surgeon for fusions: Jaffe's spine introduction avoids steroids there); consider ketamine 0.25 mg/kg/h and/or lidocaine 1–2 mg/kg/h, especially in chronic pain.",
    positioning:
      "Prone in Mayfield three-point pins or tong traction, neck neutral; nothing pressing the tube (it can injure the uvula or soft palate); pad pressure points, eyes and genitalia. Unexplained evoked-potential changes: consider adjusting the head for occult malpositioning.",
    concerns:
      "Vertebral artery injury (4.1% with transarticular screws), neural injury, CSF leak, instrumentation failure, nonunion; mortality under 1%; pain scores 5–10; sudden hypotension suggests vascular injury.",
    postop:
      'Leave the tube in until fully awake and obeying commands if the patient goes back into a halo or body jacket. Check for a cuff leak before extubation; if in doubt keep the tube (4 mL of 4% lidocaine down the trachea limits bucking for 15–30 min) or extubate over an airway exchange catheter. Hydromorphone 0.2–0.6 mg IV before emergence (remifentanil gives no postoperative analgesia), wound infiltration, acetaminophen 1 g IV if due. PACU then ward. Airway obstruction (soft tissue, edema, recurrent laryngeal palsy) or a neck hematoma: open the wound before trying to intubate. Delayed distress can also be a tension pneumothorax (needle at the 2nd intercostal space; the "puff sign" separates it from obstruction). Ketorolac 30 mg IV or celecoxib 200 mg PO after asking the surgeon; ondansetron 4 mg ± metoclopramide 10–20 mg; Hct and a repeat neurologic exam before PACU discharge.',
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
    procedure:
      "Smith-Robinson approach, often from the left to spare the recurrent laryngeal nerve, between trachea and esophagus and the carotid sheath; microscope discectomy, osteophyte removal, graft or cage with an anterior plate, or a mobile artificial disc placed under fluoroscopy. Corpectomy removes one or more vertebral bodies (spondylosis, OPLL, tumor, infection, trauma) with graft or expandable cage and plate. Discectomy 1–2 h (+1 h for fusion and plating); corpectomy 1.5–3 h for one level plus 20–30 min per extra level. Blood loss 25–250 mL (discectomy), 50–1000 mL (corpectomy). Cefazolin 2 g IV; soft or hard collar.",
    preop:
      "Document motor and sensory deficits carefully (head or neck position can change signs and symptoms). Antiplatelet agents stopped 5 days before elective surgery. Usual premedication for chronic disease; acetaminophen 1000 mg PO and aprepitant 40–80 mg PO with a sip of water. For an awake intubation: thorough topicalization and cautious sedation (dexmedetomidine 0.5–1 mcg/kg over 10 min) so coughing and gagging do not move the neck. Expect more blood loss with several levels or tumor; crossmatch accordingly.",
    room: "Standard monitors ± arterial line (before induction with severe stenosis or myelopathy), ± urinary catheter, ± BIS, MEP/SSEP if used; BP cuff on the ankle (surgeons lean on an arm cuff). One 16–18 G IV; balanced salt solution or LR 1–3 mL/kg/h, goal-directed; type and crossmatch 1–2 units. Shoulder roll, 5–10 lb cervical traction available.",
    airway:
      "Agree the airway plan with the surgeon first. Stable neck: standard laryngoscopy is acceptable (manual in-line stabilization reduces movement but makes laryngoscopy harder). Unstable neck, expected difficult airway or symptoms with neck movement: fiberoptic intubation awake or asleep (± LMA), a lighted stylet or a video laryngoscope; awake intubation allows a neurologic check after intubation and positioning. Induction propofol 0.5–2.5 mg/kg; with MEP monitoring, succinylcholine or rocuronium 0.5 mg/kg, or deep anesthesia with a remifentanil bolus of 1.5 mcg/kg.",
    maintenance:
      "Without evoked potentials: standard maintenance; rocuronium 0.6 mg/kg or vecuronium 0.1 mg/kg for positioning and retractor placement, then usually no more. With MEPs and SSEPs: no standard relaxant doses; keep volatile agent and N₂O together under about 0.5 MAC (for example 50% N₂O with up to 0.6% isoflurane plus a remifentanil infusion) or TIVA; tell the monitoring team whenever depth, agent, BP, PaCO₂ or PaO₂ changes; switch to an inhaled agent once monitoring ends. Keep MAP above 80 mm Hg for cord perfusion. Dexamethasone 4–8 mg (discuss with the surgeon for fusions: Jaffe's spine introduction avoids steroids there); consider ketamine 0.25 mg/kg/h and/or lidocaine 1–2 mg/kg/h, especially in chronic pain. Report a fall in HR or BP during plating or graft insertion (possible cord compression).",
    positioning:
      "Supine with a roll under the shoulders or neck and the head moderately extended on a headrest; a chin-occiput strap with 5–10 lb over the head of the bed, sometimes only during graft insertion. Pad pressure points and protect the eyes.",
    concerns:
      "Recurrent laryngeal nerve palsy 5% (lower the cuff pressure after retractor placement), esophageal perforation under 1% (test: saline in the field and air pushed through the oropharynx), carotid or jugular bleeding under 1%, root injury under 1% (1–15% after corpectomy), myelopathy, graft slip; mortality under 1% (0–5% corpectomy).",
    postop:
      'Leave the tube in until fully awake and obeying commands if the patient goes back into a halo or body jacket. Check for a cuff leak before extubation; if in doubt keep the tube (4 mL of 4% lidocaine down the trachea limits bucking for 15–30 min) or extubate over an airway exchange catheter. Hydromorphone 0.2–0.6 mg IV before emergence (remifentanil gives no postoperative analgesia), wound infiltration, acetaminophen 1 g IV if due. PACU then ward in a collar. Airway obstruction (soft tissue, edema, recurrent laryngeal palsy) or a neck hematoma: open the wound before trying to intubate. Delayed distress can also be a tension pneumothorax (needle at the 2nd intercostal space; the "puff sign" separates it from obstruction). Ketorolac 30 mg IV or celecoxib 200 mg PO after asking the surgeon; ondansetron 4 mg ± metoclopramide 10–20 mg; Hct and a repeat neurologic exam before PACU discharge.',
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
    procedure:
      "Laminotomy or foraminotomy for radiculopathy (open or through a tubular retractor), laminectomy for stenosis or extradural, intradural or intramedullary tumors, AVMs and syrinx (microscope, evoked potentials, dural closure tested with a Valsalva to 30–40 cm H₂O), with wiring, lateral mass or pedicle screws and rods when fusion is needed; combined anterior and posterior instrumentation for three-column instability on a Jackson or Stryker table. 1.5–2 h plus 30–45 min per instrumented level; combined 4–5 h. Blood loss 25–500 mL (250–600 mL combined). Cefazolin 2 g IV.",
    preop:
      "Document motor and sensory deficits carefully (head or neck position can change signs and symptoms). Antiplatelet agents stopped 5 days before elective surgery. Usual premedication for chronic disease; acetaminophen 1000 mg PO and aprepitant 40–80 mg PO with a sip of water. For an awake intubation: thorough topicalization and cautious sedation (dexmedetomidine 0.5–1 mcg/kg over 10 min) so coughing and gagging do not move the neck. Crossmatch at least 2 units for multilevel or tumor surgery.",
    room: "Standard monitors, arterial line (before induction for cord injury or severe stenosis), ± urinary catheter, ± BIS, MEP/SSEP. Sitting position: arterial line, a CVC with its tip confirmed in the right atrium (x-ray, ECG or echo) for aspirating air, and a precordial Doppler checked with 1 mL of agitated saline. One 16–18 G IV (more for combined cases); balanced salt solution or LR 1–3 mL/kg/h; type and crossmatch.",
    airway:
      "Agree the airway plan with the surgeon first. Stable neck: standard laryngoscopy is acceptable (manual in-line stabilization reduces movement but makes laryngoscopy harder). Unstable neck, expected difficult airway or symptoms with neck movement: fiberoptic intubation awake or asleep (± LMA), a lighted stylet or a video laryngoscope; awake intubation allows a neurologic check after intubation and positioning. Induction propofol 0.5–2.5 mg/kg; with MEP monitoring, succinylcholine or rocuronium 0.5 mg/kg, or deep anesthesia with a remifentanil bolus of 1.5 mcg/kg.",
    maintenance:
      "Without evoked potentials: standard maintenance; rocuronium 0.6 mg/kg or vecuronium 0.1 mg/kg for positioning and retractor placement, then usually no more. With MEPs and SSEPs: no standard relaxant doses; keep volatile agent and N₂O together under about 0.5 MAC (for example 50% N₂O with up to 0.6% isoflurane plus a remifentanil infusion) or TIVA; tell the monitoring team whenever depth, agent, BP, PaCO₂ or PaO₂ changes; switch to an inhaled agent once monitoring ends. Keep MAP above 80 mm Hg for cord perfusion. Dexamethasone 4–8 mg (discuss with the surgeon for fusions: Jaffe's spine introduction avoids steroids there); consider ketamine 0.25 mg/kg/h and/or lidocaine 1–2 mg/kg/h, especially in chronic pain. Valsalva to 30–40 cm H₂O on request to test a dural closure. Sitting: avoid N₂O if air embolism occurs.",
    positioning:
      "Prone in Mayfield pins or a horseshoe headrest with the neck neutral and no pressure on the tube; pad pressure points, eyes and genitalia; adjust the head if evoked potentials change without explanation. Sitting (rare): fewer dislodged lines and less bleeding, but measure BP at head level and watch for air embolism.",
    concerns:
      "Venous air embolism in the sitting position (up to 76%; falling ETCO₂, rising ETN₂, hypotension, arrhythmia: flood the field, stop N₂O, lower the head, aspirate the CVC, PEEP ≤ 10 cm H₂O or jugular compression); neurologic deterioration, root or vascular injury from screws, CSF leak; combined cases 5–10% morbidity including respiratory problems and graft dislodgement.",
    postop:
      'Leave the tube in until fully awake and obeying commands if the patient goes back into a halo or body jacket. Check for a cuff leak before extubation; if in doubt keep the tube (4 mL of 4% lidocaine down the trachea limits bucking for 15–30 min) or extubate over an airway exchange catheter. Hydromorphone 0.2–0.6 mg IV before emergence (remifentanil gives no postoperative analgesia), wound infiltration, acetaminophen 1 g IV if due. PACU then ward; a short ICU stay after some combined cases. Airway obstruction (soft tissue, edema, recurrent laryngeal palsy) or a neck hematoma: open the wound before trying to intubate. Delayed distress can also be a tension pneumothorax (needle at the 2nd intercostal space; the "puff sign" separates it from obstruction). Ketorolac 30 mg IV or celecoxib 200 mg PO after asking the surgeon; ondansetron 4 mg ± metoclopramide 10–20 mg; Hct and a repeat neurologic exam before PACU discharge.',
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
    procedure:
      "Discectomy, fracture fixation, tumor resection or reconstruction at C7–T3 through a modified anterior (hockey-stick) incision, a transsternal approach (sternomastoid incision extended to the xiphoid, sternum split), a transclavicular approach (medial clavicle and manubrium resected) or an axillary or high thoracotomy that needs one-lung ventilation. 3–4 h; blood loss 200–500 mL; cefazolin 2 g IV; soft collar.",
    preop:
      "Document motor and sensory deficits carefully (head or neck position can change signs and symptoms). Antiplatelet agents stopped 5 days before elective surgery. Usual premedication for chronic disease; acetaminophen 1000 mg PO and aprepitant 40–80 mg PO with a sip of water. For an awake intubation: thorough topicalization and cautious sedation (dexmedetomidine 0.5–1 mcg/kg over 10 min) so coughing and gagging do not move the neck. Patients are usually 30–50 with disc herniation, trauma, tumor or infection; crossmatch at least 2 units, more for tumor.",
    room: "Standard monitors, arterial line, ± urinary catheter, ± BIS, MEP/SSEP. One 16–18 G IV at least (blood loss 200–500 mL, great vessels close by); balanced salt solution or LR 1–3 mL/kg/h, goal-directed; type and crossmatch. Lung isolation equipment for the thoracotomy approach (one-lung ventilation is necessary).",
    airway:
      "Agree the airway plan with the surgeon first. Stable neck: standard laryngoscopy is acceptable (manual in-line stabilization reduces movement but makes laryngoscopy harder). Unstable neck, expected difficult airway or symptoms with neck movement: fiberoptic intubation awake or asleep (± LMA), a lighted stylet or a video laryngoscope; awake intubation allows a neurologic check after intubation and positioning. Induction propofol 0.5–2.5 mg/kg; with MEP monitoring, succinylcholine or rocuronium 0.5 mg/kg, or deep anesthesia with a remifentanil bolus of 1.5 mcg/kg. Thoracotomy approach: lung isolation for one-lung ventilation.",
    maintenance:
      "Without evoked potentials: standard maintenance; rocuronium 0.6 mg/kg or vecuronium 0.1 mg/kg for positioning and retractor placement, then usually no more. With MEPs and SSEPs: no standard relaxant doses; keep volatile agent and N₂O together under about 0.5 MAC (for example 50% N₂O with up to 0.6% isoflurane plus a remifentanil infusion) or TIVA; tell the monitoring team whenever depth, agent, BP, PaCO₂ or PaO₂ changes; switch to an inhaled agent once monitoring ends. Keep MAP above 80 mm Hg for cord perfusion. Dexamethasone 4–8 mg (discuss with the surgeon for fusions: Jaffe's spine introduction avoids steroids there); consider ketamine 0.25 mg/kg/h and/or lidocaine 1–2 mg/kg/h, especially in chronic pain.",
    positioning:
      "Supine (transsternal, transclavicular) or lateral (axillary or high thoracotomy); neutral neck; pad pressure points and protect the eyes.",
    concerns:
      "Injury to the great vessels at the thoracic inlet, trachea or esophagus; wound breakdown; cosmetic deformity after clavicle resection; respiratory problems after thoracotomy; mortality 1–2%.",
    postop:
      'Leave the tube in until fully awake and obeying commands if the patient goes back into a halo or body jacket. Check for a cuff leak before extubation; if in doubt keep the tube (4 mL of 4% lidocaine down the trachea limits bucking for 15–30 min) or extubate over an airway exchange catheter. Hydromorphone 0.2–0.6 mg IV before emergence (remifentanil gives no postoperative analgesia), wound infiltration, acetaminophen 1 g IV if due. PACU then ward. Airway obstruction (soft tissue, edema, recurrent laryngeal palsy) or a neck hematoma: open the wound before trying to intubate. Delayed distress can also be a tension pneumothorax (needle at the 2nd intercostal space; the "puff sign" separates it from obstruction). Ketorolac 30 mg IV or celecoxib 200 mg PO after asking the surgeon; ondansetron 4 mg ± metoclopramide 10–20 mg; Hct and a repeat neurologic exam before PACU discharge.',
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
    procedure:
      "Fracture, scoliosis or kyphosis, tumor or infection at T4–T10 through a lateral thoracotomy, or at T11–L1 through a left 10th-rib transdiaphragmatic approach (one-lung ventilation usually not needed; the diaphragm is repaired), or an 11th-rib extrapleural retroperitoneal approach (no chest drain or lung isolation). Thoracoscopic surgery uses 3–4 ports of 10–15 mm and needs one-lung ventilation. 2–6 h; blood loss 200–5000 mL (200–400 mL without tumor; 50–200 mL thoracoscopic); cefazolin 2 g IV.",
    preop:
      "Patients range from healthy to severe heart or lung disease; document leg weakness, sensory loss and bowel or bladder dysfunction. Chronic pain and opioid tolerance are common, and pain may be worse after stopping NSAIDs or skipping morning medications. Baseline Hct, platelets and coagulation. Midazolam 2–4 mg IV as needed; acetaminophen 1000 mg PO; gabapentin 600 mg PO only with chronic pain (it can cause drowsiness). Scoliosis patients are often 12–30; tumor and infection patients over 40. Two units available; cell salvage except for cancer.",
    room: "Standard monitors; arterial line for major or complex surgery or combined approaches; CVC for vasoactive drugs in extensive cases; urinary catheter for long cases (urine output falls prone: do not chase it with crystalloid); BIS with TIVA; SSEP/MEP if the cord is at risk. Access by class: minor 18–20 G; major 16 G plus 18–20 G; complex two 14–16 G or a central introducer. Balanced crystalloid 3–5 mL/kg/h, goal-directed, and no more than 40 mL/kg in prone cases (then albumin 5% or blood); no hetastarch. Double-lumen tube (or blocker) and bronchoscope.",
    airway:
      "General anesthesia (spinal or epidural would suit a simple lumbar discectomy but are seldom used, for medicolegal reasons, and do not suit long fusions or cord tumors). Standard induction unless MEPs are monitored: then succinylcholine, rocuronium 0.5 mg/kg, or deep anesthesia with a remifentanil bolus of 1.5 mcg/kg; succinylcholine if baseline potentials are recorded before turning prone, and only succinylcholine when EMG is monitored (XLIF, MIS TLIF). Transthoracic and thoracoscopic approaches need lung isolation (double-lumen tube or bronchial blocker).",
    maintenance:
      "Without neuromonitoring: standard maintenance. With MEPs and SSEPs: no relaxant after intubation (small doses only to quiet interfering EMG; rocuronium 20–40 mg after baselines if the surgeon wants paralysis for muscle stripping), about 0.5 MAC volatile with under 50% N₂O plus remifentanil, or TIVA (taper the propofol over time); tell the monitoring team about changes in depth, agent, BP, PaCO₂ and PaO₂. Avoid MAP falls over 20% from baseline (lighten the anesthetic, phenylephrine up to 0.4 mcg/kg/min, fluids if hypovolemic); 80–90 mm Hg may be needed with myelopathy or spinal trauma. Ketamine 0.5 mg/kg then 0.25 mg/kg/h (stop 30–45 min before the end) and lidocaine 100 mg then 1–2 mg/kg/h for major surgery or chronic pain. Discuss dexamethasone with the surgeon (Jaffe's spine introduction avoids steroids in fusion). Keep neuromuscular blockade until the spine work is done for thoracoscopic approaches, unless MEPs forbid it.",
    positioning:
      "Lateral decubitus with an axillary roll, table flexed, side chosen by the pathology (left for the thoracolumbar junction); pad pressure points, protect the eyes and dependent ear; keep the neck neutral.",
    concerns:
      "Any sudden fall in BP is vascular injury (segmental artery, epidural vein or a great vessel) until proved otherwise; hypotension despite vigorous volume suggests retroperitoneal or abdominal bleeding: tell the surgeon and prepare for exploration. Hemothorax, rare chylothorax; overall morbidity 5–15% (DVT, neurologic 1–2%, infection, vascular injury, atelectasis, pneumonia); thoracoscopic conversion to open 4%; mortality 3–5%.",
    postop:
      "Transfer to the bed before emergence: sudden movement can dislodge grafts or implants. Turn supine onto the bed, then a standard emergence; keep the tube overnight after a difficult intubation or a long case with airway edema (leak test, airway exchange catheter). Hydromorphone 0.2–0.6 mg IV before emergence; wound infiltration; acetaminophen 1 g; fentanyl 25–50 mcg as needed or PCA; surgeons may leave epidural morphine ± fentanyl on a hemostatic sponge (12+ h of analgesia). NSAIDs and celecoxib are usually avoided after fusion; ask the surgeon. Chest tube to water seal, chest physiotherapy and incentive spirometry, usually a short ICU stay; drainage over 200 mL/h means re-exploration. Watch drain output, vital signs and serial Hct for bleeding; an evolving deficit suggests epidural hematoma (re-exploration). Postoperative visual loss is rare (under 1 in 1000) but usually permanent: risk rises with male sex, obesity, diabetes, long surgery, large blood loss and the Wilson frame. Ondansetron 4 mg ± metoclopramide 10–20 mg; document neurologic status.",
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
    procedure:
      "Thoracic laminectomy for disc, tumor, trauma or intradural lesions (microscope; dura tested with a Valsalva to 30–40 cm H₂O); transpedicular approach for lateral discs, tumor or infection, with pedicle screws or hook-rod constructs; lateral extracavitary approach (rib, transverse process and pedicle removed) for corpectomy and reconstruction without a thoracotomy, ending with saline in the field to look for an air leak (small chest tube if present). Laminectomy 2–3 h (+30–45 min for bony or tumor decompression); extracavitary 3–7 h. Blood loss 100–1000, 200–1000 and 300–3000 mL respectively; cefazolin 2 g IV.",
    preop:
      "Patients range from healthy to severe heart or lung disease; document leg weakness, sensory loss and bowel or bladder dysfunction. Chronic pain and opioid tolerance are common, and pain may be worse after stopping NSAIDs or skipping morning medications. Baseline Hct, platelets and coagulation. Midazolam 2–4 mg IV as needed; acetaminophen 1000 mg PO; gabapentin 600 mg PO only with chronic pain (it can cause drowsiness). Two units available for instrumented decompression; prepare for more with tumor.",
    room: "Standard monitors; arterial line for major or complex surgery or combined approaches; CVC for vasoactive drugs in extensive cases; urinary catheter for long cases (urine output falls prone: do not chase it with crystalloid); BIS with TIVA; SSEP/MEP if the cord is at risk. Access by class: minor 18–20 G; major 16 G plus 18–20 G; complex two 14–16 G or a central introducer. Balanced crystalloid 3–5 mL/kg/h, goal-directed, and no more than 40 mL/kg in prone cases (then albumin 5% or blood); no hetastarch.",
    airway:
      "General anesthesia (spinal or epidural would suit a simple lumbar discectomy but are seldom used, for medicolegal reasons, and do not suit long fusions or cord tumors). Standard induction unless MEPs are monitored: then succinylcholine, rocuronium 0.5 mg/kg, or deep anesthesia with a remifentanil bolus of 1.5 mcg/kg; succinylcholine if baseline potentials are recorded before turning prone, and only succinylcholine when EMG is monitored (XLIF, MIS TLIF).",
    maintenance:
      "Without neuromonitoring: standard maintenance. With MEPs and SSEPs: no relaxant after intubation (small doses only to quiet interfering EMG; rocuronium 20–40 mg after baselines if the surgeon wants paralysis for muscle stripping), about 0.5 MAC volatile with under 50% N₂O plus remifentanil, or TIVA (taper the propofol over time); tell the monitoring team about changes in depth, agent, BP, PaCO₂ and PaO₂. Avoid MAP falls over 20% from baseline (lighten the anesthetic, phenylephrine up to 0.4 mcg/kg/min, fluids if hypovolemic); 80–90 mm Hg may be needed with myelopathy or spinal trauma. Ketamine 0.5 mg/kg then 0.25 mg/kg/h (stop 30–45 min before the end) and lidocaine 100 mg then 1–2 mg/kg/h for major surgery or chronic pain. Discuss dexamethasone with the surgeon (Jaffe's spine introduction avoids steroids in fusion). Valsalva to 30–40 cm H₂O on request to test the dural closure.",
    positioning:
      "Prone on a Jackson table, Wilson frame or bolsters (rarely knee-chest on an Andrews table) with the abdomen free; head neutral in a foam pillow with eye, nose and chin cutouts (or horseshoe, Gardner-Wells tongs, Mayfield) at or above heart level; no pressure on the eyes (check often), ears, breasts or genitals; arms abducted under 90° at the shoulder and elbows flexed under 90°; collar before turning if the neck is diseased; circuit supported so the tube is not strained.",
    concerns:
      "Any sudden fall in BP is vascular injury (segmental artery, epidural vein or a great vessel) until proved otherwise; hypotension despite vigorous volume suggests retroperitoneal or abdominal bleeding: tell the surgeon and prepare for exploration. Myelopathy, root injury, massive blood loss, CSF leak (each under 5%); pedicle screws can injure nerves, cord, vessels or lung; pneumothorax after the extracavitary approach; mortality 0–5%.",
    postop:
      "Turn supine onto the bed, then a standard emergence; keep the tube overnight after a difficult intubation or a long case with airway edema (leak test, airway exchange catheter). Hydromorphone 0.2–0.6 mg IV before emergence; wound infiltration; acetaminophen 1 g; fentanyl 25–50 mcg as needed or PCA; surgeons may leave epidural morphine ± fentanyl on a hemostatic sponge (12+ h of analgesia). NSAIDs and celecoxib are usually avoided after fusion; ask the surgeon. PACU then ward (± ICU after the extracavitary approach); thoracolumbar orthosis after transpedicular surgery. Watch drain output, vital signs and serial Hct for bleeding; an evolving deficit suggests epidural hematoma (re-exploration). Postoperative visual loss is rare (under 1 in 1000) but usually permanent: risk rises with male sex, obesity, diabetes, long surgery, large blood loss and the Wilson frame. Ondansetron 4 mg ± metoclopramide 10–20 mg; document neurologic status.",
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
    procedure:
      "Interbody fusion with cage or bone, or a mobile disc prosthesis, ± anterior screws and plates, usually with a vascular or general approach surgeon. Transperitoneal (Pfannenstiel or lower midline; aorta, vena cava and iliacs mobilized for L4–L5; laparoscopic at L5–S1 in Trendelenburg), supine or lateral retroperitoneal (left paramedian; ureter and sympathetic trunk protected; no monopolar cautery near the presacral plexus), or laparoscopic retroperitoneal in right lateral decubitus with balloon dissection and sometimes CO₂ insufflation. 3–4 h; blood loss 200–600 mL transperitoneal, 200–5000 mL retroperitoneal (200–400 mL without tumor), 100–500 mL endoscopic; cefazolin 2 g IV. NG tube; bowel preparation.",
    preop:
      "Patients range from healthy to severe heart or lung disease; document leg weakness, sensory loss and bowel or bladder dysfunction. Chronic pain and opioid tolerance are common, and pain may be worse after stopping NSAIDs or skipping morning medications. Baseline Hct, platelets and coagulation. Midazolam 2–4 mg IV as needed; acetaminophen 1000 mg PO; gabapentin 600 mg PO only with chronic pain (it can cause drowsiness). Two units available; cell salvage except for cancer.",
    room: "Standard monitors; arterial line for major or complex surgery or combined approaches; CVC for vasoactive drugs in extensive cases; urinary catheter for long cases (urine output falls prone: do not chase it with crystalloid); BIS with TIVA; SSEP/MEP if the cord is at risk. Access by class: minor 18–20 G; major 16 G plus 18–20 G; complex two 14–16 G or a central introducer. Balanced crystalloid 3–5 mL/kg/h, goal-directed, and no more than 40 mL/kg in prone cases (then albumin 5% or blood); no hetastarch. NG tube.",
    airway:
      "General anesthesia (spinal or epidural would suit a simple lumbar discectomy but are seldom used, for medicolegal reasons, and do not suit long fusions or cord tumors). Standard induction unless MEPs are monitored: then succinylcholine, rocuronium 0.5 mg/kg, or deep anesthesia with a remifentanil bolus of 1.5 mcg/kg; succinylcholine if baseline potentials are recorded before turning prone, and only succinylcholine when EMG is monitored (XLIF, MIS TLIF).",
    maintenance:
      "Without neuromonitoring: standard maintenance. With MEPs and SSEPs: no relaxant after intubation (small doses only to quiet interfering EMG; rocuronium 20–40 mg after baselines if the surgeon wants paralysis for muscle stripping), about 0.5 MAC volatile with under 50% N₂O plus remifentanil, or TIVA (taper the propofol over time); tell the monitoring team about changes in depth, agent, BP, PaCO₂ and PaO₂. Avoid MAP falls over 20% from baseline (lighten the anesthetic, phenylephrine up to 0.4 mcg/kg/min, fluids if hypovolemic); 80–90 mm Hg may be needed with myelopathy or spinal trauma. Ketamine 0.5 mg/kg then 0.25 mg/kg/h (stop 30–45 min before the end) and lidocaine 100 mg then 1–2 mg/kg/h for major surgery or chronic pain. Discuss dexamethasone with the surgeon (Jaffe's spine introduction avoids steroids in fusion). For anterior abdominal approaches keep neuromuscular blockade until the spine work is complete and closure has started.",
    positioning:
      "Supine (transperitoneal, supine retroperitoneal; Trendelenburg for laparoscopic L5–S1) or lateral decubitus with table flexion (flank retroperitoneal; right lateral for the laparoscopic retroperitoneal approach); pad pressure points and protect the eyes.",
    concerns:
      "Any sudden fall in BP is vascular injury (segmental artery, epidural vein or a great vessel) until proved otherwise; hypotension despite vigorous volume suggests retroperitoneal or abdominal bleeding: tell the surgeon and prepare for exploration. Vascular injury 2–15% (under 5% retroperitoneal), neurologic injury 2–6%, retrograde ejaculation 5–35%, bowel or ureteral injury; mortality under 1% elective, 1–2% with malignancy or sepsis.",
    postop:
      "Move to the bed while still anesthetized; a smooth emergence avoids graft or implant disruption. Turn supine onto the bed, then a standard emergence; keep the tube overnight after a difficult intubation or a long case with airway edema (leak test, airway exchange catheter). Hydromorphone 0.2–0.6 mg IV before emergence; wound infiltration; acetaminophen 1 g; fentanyl 25–50 mcg as needed or PCA; surgeons may leave epidural morphine ± fentanyl on a hemostatic sponge (12+ h of analgesia). NSAIDs and celecoxib are usually avoided after fusion; ask the surgeon. PACU then ward (ICU for infection or tumor); ileus is common. Watch drain output, vital signs and serial Hct for bleeding; an evolving deficit suggests epidural hematoma (re-exploration). Postoperative visual loss is rare (under 1 in 1000) but usually permanent: risk rises with male sex, obesity, diabetes, long surgery, large blood loss and the Wilson frame. Ondansetron 4 mg ± metoclopramide 10–20 mg; document neurologic status.",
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
    procedure:
      "Laminotomy or microdiscectomy for radiculopathy, laminectomy for stenosis, cauda equina compression, tumor or AVM, or a minimally invasive tubular approach. Level confirmed by x-ray; dural tears repaired and tested with a Valsalva to 30–40 cm H₂O. 1–2 h for one level plus 0.5–1 h per extra level (MIS 2 h plus 0.5 h); blood loss 25–500 mL laminectomy, 50–1000 mL laminotomy, 10–50 mL MIS; cefazolin 2 g IV. The patient is rolled supine onto the bed at the end.",
    preop:
      "Patients range from healthy to severe heart or lung disease; document leg weakness, sensory loss and bowel or bladder dysfunction. Chronic pain and opioid tolerance are common, and pain may be worse after stopping NSAIDs or skipping morning medications. Baseline Hct, platelets and coagulation. Midazolam 2–4 mg IV as needed; acetaminophen 1000 mg PO; gabapentin 600 mg PO only with chronic pain (it can cause drowsiness). Usually 30–60; many are on chronic opioids.",
    room: "Standard monitors are enough for simple back surgery (arterial line only if medically indicated); one 18–20 G IV for one or two levels without instrumentation; balanced crystalloid, goal-directed, no more than 40 mL/kg prone; SSEP/MEP only if the cord is at risk.",
    airway:
      "General anesthesia (spinal or epidural would suit a simple lumbar discectomy but are seldom used, for medicolegal reasons, and do not suit long fusions or cord tumors). Standard induction unless MEPs are monitored: then succinylcholine, rocuronium 0.5 mg/kg, or deep anesthesia with a remifentanil bolus of 1.5 mcg/kg; succinylcholine if baseline potentials are recorded before turning prone, and only succinylcholine when EMG is monitored (XLIF, MIS TLIF).",
    maintenance:
      "Without neuromonitoring: standard maintenance. With MEPs and SSEPs: no relaxant after intubation (small doses only to quiet interfering EMG; rocuronium 20–40 mg after baselines if the surgeon wants paralysis for muscle stripping), about 0.5 MAC volatile with under 50% N₂O plus remifentanil, or TIVA (taper the propofol over time); tell the monitoring team about changes in depth, agent, BP, PaCO₂ and PaO₂. Avoid MAP falls over 20% from baseline (lighten the anesthetic, phenylephrine up to 0.4 mcg/kg/min, fluids if hypovolemic); 80–90 mm Hg may be needed with myelopathy or spinal trauma. Ketamine 0.5 mg/kg then 0.25 mg/kg/h (stop 30–45 min before the end) and lidocaine 100 mg then 1–2 mg/kg/h for major surgery or chronic pain. Discuss dexamethasone with the surgeon (Jaffe's spine introduction avoids steroids in fusion). No relaxant needed after exposure in posterior approaches. Valsalva on request to test a dural repair.",
    positioning:
      "Prone on a Jackson table, Wilson frame or bolsters (rarely knee-chest on an Andrews table) with the abdomen free; head neutral in a foam pillow with eye, nose and chin cutouts (or horseshoe, Gardner-Wells tongs, Mayfield) at or above heart level; no pressure on the eyes (check often), ears, breasts or genitals; arms abducted under 90° at the shoulder and elbows flexed under 90°; collar before turning if the neck is diseased; circuit supported so the tube is not strained.",
    concerns:
      "Any sudden fall in BP is vascular injury (segmental artery, epidural vein or a great vessel) until proved otherwise; hypotension despite vigorous volume suggests retroperitoneal or abdominal bleeding: tell the surgeon and prepare for exploration. During disc removal the rongeur can injure retroperitoneal great vessels or bowel; epidural bleeding can need transfusion; CSF leak, root injury and infection under 5%; mortality about 0.5%.",
    postop:
      "Turn supine onto the bed, then a standard emergence; keep the tube overnight after a difficult intubation or a long case with airway edema (leak test, airway exchange catheter). Hydromorphone 0.2–0.6 mg IV before emergence; wound infiltration; acetaminophen 1 g; fentanyl 25–50 mcg as needed or PCA; surgeons may leave epidural morphine ± fentanyl on a hemostatic sponge (12+ h of analgesia). NSAIDs and celecoxib are usually avoided after fusion; ask the surgeon. PACU then ward. Watch drain output, vital signs and serial Hct for bleeding; an evolving deficit suggests epidural hematoma (re-exploration). Postoperative visual loss is rare (under 1 in 1000) but usually permanent: risk rises with male sex, obesity, diabetes, long surgery, large blood loss and the Wilson frame. Ondansetron 4 mg ± metoclopramide 10–20 mg; document neurologic status.",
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
    procedure:
      "Posterolateral fusion with pedicle screws and rods; PLIF (bilateral laminectomy, discectomy, cages from behind); TLIF (unilateral facetectomy, often minimally invasive); XLIF or DLIF from the side through the retroperitoneum with EMG nerve-root mapping; Trans1 axial L5–S1 fusion through a 1-cm presacral incision (occult bowel or vessel injury). PLF 2 h plus 0.5 h per level; PLIF 3–4 h plus 1 h per level; TLIF 2–3 h plus 1 h per level. Blood loss 250–500, 250–1000 and 250–750 mL (less with MIS); cefazolin 2 g IV.",
    preop:
      "Patients range from healthy to severe heart or lung disease; document leg weakness, sensory loss and bowel or bladder dysfunction. Chronic pain and opioid tolerance are common, and pain may be worse after stopping NSAIDs or skipping morning medications. Baseline Hct, platelets and coagulation. Midazolam 2–4 mg IV as needed; acetaminophen 1000 mg PO; gabapentin 600 mg PO only with chronic pain (it can cause drowsiness). Two units available for instrumented decompression; consider cell salvage.",
    room: "Standard monitors; arterial line for major or complex surgery or combined approaches; CVC for vasoactive drugs in extensive cases; urinary catheter for long cases (urine output falls prone: do not chase it with crystalloid); BIS with TIVA; SSEP/MEP if the cord is at risk. Access by class: minor 18–20 G; major 16 G plus 18–20 G; complex two 14–16 G or a central introducer. Balanced crystalloid 3–5 mL/kg/h, goal-directed, and no more than 40 mL/kg in prone cases (then albumin 5% or blood); no hetastarch. Tranexamic acid 10 mg/kg bolus is worth discussing for major spine surgery (caution with prior thrombosis or malignancy).",
    airway:
      "General anesthesia (spinal or epidural would suit a simple lumbar discectomy but are seldom used, for medicolegal reasons, and do not suit long fusions or cord tumors). Standard induction unless MEPs are monitored: then succinylcholine, rocuronium 0.5 mg/kg, or deep anesthesia with a remifentanil bolus of 1.5 mcg/kg; succinylcholine if baseline potentials are recorded before turning prone, and only succinylcholine when EMG is monitored (XLIF, MIS TLIF).",
    maintenance:
      "Without neuromonitoring: standard maintenance. With MEPs and SSEPs: no relaxant after intubation (small doses only to quiet interfering EMG; rocuronium 20–40 mg after baselines if the surgeon wants paralysis for muscle stripping), about 0.5 MAC volatile with under 50% N₂O plus remifentanil, or TIVA (taper the propofol over time); tell the monitoring team about changes in depth, agent, BP, PaCO₂ and PaO₂. Avoid MAP falls over 20% from baseline (lighten the anesthetic, phenylephrine up to 0.4 mcg/kg/min, fluids if hypovolemic); 80–90 mm Hg may be needed with myelopathy or spinal trauma. Ketamine 0.5 mg/kg then 0.25 mg/kg/h (stop 30–45 min before the end) and lidocaine 100 mg then 1–2 mg/kg/h for major surgery or chronic pain. Discuss dexamethasone with the surgeon (Jaffe's spine introduction avoids steroids in fusion). XLIF/DLIF: minimal or no relaxant (EMG mapping).",
    positioning:
      "Prone on a Jackson table, Wilson frame or bolsters (rarely knee-chest on an Andrews table) with the abdomen free; head neutral in a foam pillow with eye, nose and chin cutouts (or horseshoe, Gardner-Wells tongs, Mayfield) at or above heart level; no pressure on the eyes (check often), ears, breasts or genitals; arms abducted under 90° at the shoulder and elbows flexed under 90°; collar before turning if the neck is diseased; circuit supported so the tube is not strained. XLIF/DLIF: lateral decubitus with table flexion.",
    concerns:
      "Any sudden fall in BP is vascular injury (segmental artery, epidural vein or a great vessel) until proved otherwise; hypotension despite vigorous volume suggests retroperitoneal or abdominal bleeding: tell the surgeon and prepare for exploration. Nonunion 20–30% (PLF) and 10–20% (PLIF, TLIF), screw malposition and root injury, CSF leak, infection, massive blood loss; mortality 0–5%.",
    postop:
      "Turn supine onto the bed, then a standard emergence; keep the tube overnight after a difficult intubation or a long case with airway edema (leak test, airway exchange catheter). Hydromorphone 0.2–0.6 mg IV before emergence; wound infiltration; acetaminophen 1 g; fentanyl 25–50 mcg as needed or PCA; surgeons may leave epidural morphine ± fentanyl on a hemostatic sponge (12+ h of analgesia). NSAIDs and celecoxib are usually avoided after fusion; ask the surgeon. PACU then ward; no brace. Watch drain output, vital signs and serial Hct for bleeding; an evolving deficit suggests epidural hematoma (re-exploration). Postoperative visual loss is rare (under 1 in 1000) but usually permanent: risk rises with male sex, obesity, diabetes, long surgery, large blood loss and the Wilson frame. Ondansetron 4 mg ± metoclopramide 10–20 mg; document neurologic status.",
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
    procedure:
      "Anterior and posterior decompression and instrumentation for multilevel collapse, three-column injury, severe kyphosis or scoliosis, tumor or infection (staged when systemic disease or poor marrow reserve). Jaffe's complex class (blood loss 1–10 L) also includes 6–18 level instrumentation, pedicle subtraction osteotomy, vertebral column resection and tumor corpectomy; renal cell and breast metastases often benefit from preoperative embolization. 4–10 h; blood loss 500–5000 mL; cefazolin 2 g IV; one-lung ventilation for anterior thoracic approaches.",
    preop:
      "Patients range from healthy to severe heart or lung disease; document leg weakness, sensory loss and bowel or bladder dysfunction. Chronic pain and opioid tolerance are common, and pain may be worse after stopping NSAIDs or skipping morning medications. Baseline Hct, platelets and coagulation. Midazolam 2–4 mg IV as needed; acetaminophen 1000 mg PO; gabapentin 600 mg PO only with chronic pain (it can cause drowsiness). Two units available at all times; cell salvage except in cancer surgery.",
    room: "Standard monitors; arterial line for major or complex surgery or combined approaches; CVC for vasoactive drugs in extensive cases; urinary catheter for long cases (urine output falls prone: do not chase it with crystalloid); BIS with TIVA; SSEP/MEP if the cord is at risk. Access by class: minor 18–20 G; major 16 G plus 18–20 G; complex two 14–16 G or a central introducer. Balanced crystalloid 3–5 mL/kg/h, goal-directed, and no more than 40 mL/kg in prone cases (then albumin 5% or blood); no hetastarch. Tranexamic acid 10 mg/kg then 1 mg/kg/h (strongly recommended for complex surgery; caution with prior thrombosis or malignancy). Transfuse at Hct 24% (Hb 8 g/dL), or about 27% (Hb 9) while bleeding is fast; FFP after 4–6 units of red cells at FFP:RBC 1:1–2; platelets after more than 6 units or under 100,000/mcL; cryoprecipitate 10 units after 10 units to keep fibrinogen above 100 mg/dL; massive transfusion protocol if uncontrolled. Albumin 5% early (after 1–2 L crystalloid).",
    airway:
      "General anesthesia (spinal or epidural would suit a simple lumbar discectomy but are seldom used, for medicolegal reasons, and do not suit long fusions or cord tumors). Standard induction unless MEPs are monitored: then succinylcholine, rocuronium 0.5 mg/kg, or deep anesthesia with a remifentanil bolus of 1.5 mcg/kg; succinylcholine if baseline potentials are recorded before turning prone, and only succinylcholine when EMG is monitored (XLIF, MIS TLIF). Lung isolation for anterior thoracic stages.",
    maintenance:
      "Without neuromonitoring: standard maintenance. With MEPs and SSEPs: no relaxant after intubation (small doses only to quiet interfering EMG; rocuronium 20–40 mg after baselines if the surgeon wants paralysis for muscle stripping), about 0.5 MAC volatile with under 50% N₂O plus remifentanil, or TIVA (taper the propofol over time); tell the monitoring team about changes in depth, agent, BP, PaCO₂ and PaO₂. Avoid MAP falls over 20% from baseline (lighten the anesthetic, phenylephrine up to 0.4 mcg/kg/min, fluids if hypovolemic); 80–90 mm Hg may be needed with myelopathy or spinal trauma. Ketamine 0.5 mg/kg then 0.25 mg/kg/h (stop 30–45 min before the end) and lidocaine 100 mg then 1–2 mg/kg/h for major surgery or chronic pain. Discuss dexamethasone with the surgeon (Jaffe's spine introduction avoids steroids in fusion). Deliberate hypotension is no longer advised for major spine surgery (Jaffe's 1.3 introduction).",
    positioning:
      "Prone on a Jackson table, Wilson frame or bolsters (rarely knee-chest on an Andrews table) with the abdomen free; head neutral in a foam pillow with eye, nose and chin cutouts (or horseshoe, Gardner-Wells tongs, Mayfield) at or above heart level; no pressure on the eyes (check often), ears, breasts or genitals; arms abducted under 90° at the shoulder and elbows flexed under 90°; collar before turning if the neck is diseased; circuit supported so the tube is not strained. Supine or lateral for the anterior stage, then a turn (gurney or a second table), or a Jackson table rotated 180° with every line and wire watched; turn carefully to avoid disrupting instrumentation.",
    concerns:
      "Any sudden fall in BP is vascular injury (segmental artery, epidural vein or a great vessel) until proved otherwise; hypotension despite vigorous volume suggests retroperitoneal or abdominal bleeding: tell the surgeon and prepare for exploration. Tumor metastases can bleed massively; atelectasis and pneumonia, infection, wound breakdown, graft dislodgement; mortality 0–3%.",
    postop:
      "Turn supine onto the bed, then a standard emergence; keep the tube overnight after a difficult intubation or a long case with airway edema (leak test, airway exchange catheter). Hydromorphone 0.2–0.6 mg IV before emergence; wound infiltration; acetaminophen 1 g; fentanyl 25–50 mcg as needed or PCA; surgeons may leave epidural morphine ± fentanyl on a hemostatic sponge (12+ h of analgesia). NSAIDs and celecoxib are usually avoided after fusion; ask the surgeon. PACU then ward, sometimes a short ICU stay; pain scores 7–10. Watch drain output, vital signs and serial Hct for bleeding; an evolving deficit suggests epidural hematoma (re-exploration). Postoperative visual loss is rare (under 1 in 1000) but usually permanent: risk rises with male sex, obesity, diabetes, long surgery, large blood loss and the Wilson frame. Ondansetron 4 mg ± metoclopramide 10–20 mg; document neurologic status.",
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
    procedure:
      "Arteriotomy of the common and internal carotid under temporary occlusion of the common, internal and external carotid and superior thyroid arteries; plaque removed and the artery repaired, often with a Dacron or vein patch. A shunt is placed if collateral flow looks inadequate (EEG, back-bleeding, stump pressure, an awake patient's response, CBF studies). Incision along the anterior sternocleidomastoid at the thyroid cartilage. About 3 h; blood loss 50–150 mL; cefazolin 2 g IV every 6 h. For symptomatic stenosis of 50–99% and asymptomatic stenosis of 60% or more; stenting has more stroke and death but fewer MIs.",
    preop:
      "Usually 50–90 with hypertension, coronary and peripheral vascular disease, smoking, obesity and hyperlipidemia; perioperative MI (over 1%) is the most common major complication. Do not proceed with severe uncontrolled hypertension, diabetes or recent MI except in an emergency. Measure BP in both arms and use the higher arm. ECG mandatory; spirometry, ABG and CXR for lung disease; stop smoking even the night before (carbon monoxide). Continue antihypertensives and aspirin. Rehearse the operative head position: dizziness or diplopia means vertebrobasilar compromise; never test by compressing the carotid. Most studies recommend best medical therapy at once and surgery within 2 weeks of a related TIA or stroke. Premedication controversial (it blurs a new deficit): reassurance, or midazolam 1–3 mg rather than opioids. Acetaminophen 1000 mg PO; aprepitant 40–80 mg PO with severe PONV history.",
    room: "Standard monitors with a V4 or V5 lead; arterial line (before induction if symptomatic) with the transducer at the tragus; urine output; PPV/PVI; second transducer for stump pressure; CVP seldom needed. Cerebral monitoring by local practice: multilead EEG (BIS-type monitors miss most ischemia), stump pressure, cerebral oximetry, SSEP/MEP, transcranial Doppler. Two 16 G IVs (one for infusions); NS or LR 5–10 mL/kg/h, zero balance; no glucose-containing fluids (treat glucose over 180 mg/dL); albumin 5% if volume is needed. Phenylephrine and nitroglycerin infusions, esmolol, clevidipine, labetalol; heparin and protamine.",
    airway:
      "General endotracheal anesthesia or regional. GA: propofol 1–2 mg/kg titrated (etomidate 0.1–0.4 mg/kg if unstable), vecuronium 0.15 mg/kg or rocuronium 0.6 mg/kg, fentanyl 2–5 mcg/kg or remifentanil 1–3 mcg/kg to blunt intubation. Keep the cuff pressure at the minimum that seals (the recurrent laryngeal nerve can be trapped between cuff and retractor). Regional: superficial and deep cervical plexus blocks plus field block allow testing during a 2–3 min trial occlusion, but a patient can lose consciousness or seize after 10 min or more and conversion to GA is hard. Outcomes are similar; GA may carry slightly more postoperative MI.",
    maintenance:
      "Isoflurane up to 0.6% or sevoflurane up to 1% with 50% N₂O and remifentanil 0.05–0.2 mcg/kg/min (compatible with EEG and evoked potentials); keep depth and PaCO₂ stable so the EEG stays readable. Keep MAP at or slightly above the awake resting value (about 90–110 mm Hg during internal carotid occlusion, up to 20% above the highest resting pressure) with phenylephrine; nitroglycerin 0.2–0.4 mcg/kg/min can protect the heart during induced hypertension. Before clamping: heparin 100 U/kg IV, ACT about twice baseline; extra propofol for EEG burst suppression (0.5–1 mg/kg in the anesthetic section, 1–2 mg/kg in the procedure summary). Ischemia is rare with a stump pressure above 40 mm Hg (the summary uses 50). Dexamethasone 4 mg; avoid long-acting opioids and scopolamine patches, which cloud the neurologic exam. Record total occlusion time.",
    positioning:
      "Supine, head turned away and extended only as far as the preoperative rehearsal allowed; pad pressure points and protect the eyes; the saphenous vein may be harvested for a patch.",
    concerns:
      "Sudden bradycardia or hypotension from carotid sinus stimulation (surgeon infiltrates 2–3 mL of 1% plain lidocaine at the bulb); myocardial ischemia during induced hypertension (intraoperative MI 1–2%); emboli; protamine hypotension. Nerve injury up to 39% (typically 8%): vagus or laryngeal 4%, hypoglossal 4%, marginal mandibular 2%, cutaneous 12%. Mortality 0.3–1.1% (up to 17.7% combined with CABG).",
    postop:
      "Protamine about 0.5 mg per 100 U heparin, slowly, about 10 min after the artery is reopened and bleeding is controlled. Wean vasopressors during emergence; expect hypertension (labetalol, or esmolol with nitroglycerin; labetalol lasts 2–10 h). Keep MAP 80–100 mm Hg: hypertension risks bleeding, MI and hyperperfusion syndrome (a rising rSO₂ may herald it); hypotension comes from hypovolemia, residual anesthetic or the reset baroreceptor. Ipsilateral carotid body function is lost: give oxygen. A neck hematoma causing distress is evacuated before reintubation if possible; also consider tension pneumothorax and MI. A new deficit on waking means immediate re-exploration or angiography (intimal flap, thrombosis). Ondansetron 4 mg 30 min before the end; acetaminophen 1 g; fentanyl 25–50 mcg as needed (sore throat is common). Monitored bed 3–24 h; aspirin from day 1.",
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
    procedure:
      "Phacoemulsification through a 2.8 mm clear corneal incision (or an 8–10 mm incision for intact nucleus removal), the lens fragmented by ultrasound and aspirated, and a foldable lens placed in the capsular bag; intracapsular extraction is rare. 10–60 min; no blood loss; subconjunctival cefazolin 50–100 mg or gentamicin 20–40 mg, or a topical fluoroquinolone. Posterior capsule rupture 3.1%, choroidal hemorrhage 0.3%, endophthalmitis under 0.2%.",
    preop:
      "Usually elderly with heart disease, hypertension and diabetes: full history and examination even for MAC; ECG, and cardiology input if cardiac status is unclear. Contraindications to block or MAC: uncontrolled movement disorder, bleeding diathesis, open eye, claustrophobia, chronic cough or reflux, inability to lie flat, communicate or cooperate. Check antiplatelet and anticoagulant use; any decision to stop them is made with the surgeon and prescriber. Explain every step (IV, monitors, block, prep, face drape, oxygen); midazolam 0.5–1 mg IV often helps; metoclopramide 10 mg IV for hiatal hernia, gastroparesis, obesity or marked anxiety. Diabetes (Jaffe): two-thirds of the usual insulin the evening before and half the NPH dose in the morning, hold morning regular insulin, D5 LR if glucose under 90 mg/dL. Acetaminophen 1000 mg PO. Antiplatelet and anticoagulant drugs are generally continued (especially with INR ≤ 1.5).",
    room: "Standard monitors and verbal contact throughout. One 18–20 G IV; NS or LR 1.5–3 mL/kg/h (a full bladder causes hypertension and agitation). Oxygen by nasal prongs or mask, FiO₂ under 0.3 if cautery may be used (fire risk). Drugs for the eye drops' effects (phenylephrine hypertension, timolol bradycardia) and labetalol, hydralazine, atropine; everything for general anesthesia at hand.",
    airway:
      "Most often topical anesthesia alone, applied by the surgeon (preservative-free tetracaine 0.5% or lidocaine 2–4%), with intracameral 1% lidocaine for some and occasional systemic analgesia or sedation. Expect some eye and lid movement. IV sedation raised adverse events compared with topical alone; a sub-Tenon block gave less pain than topical in one study. Retrobulbar or peribulbar block with sedation for patients otherwise fit for MAC who cannot keep the eye still. Blocks: retrobulbar 3–5 mL (25–27 G, 1.5 inch, infratemporal, eye neutral, aspirate for blood and CSF) plus a facial nerve block of 4–8 mL; peribulbar 6–8 mL (25–27 G, 5/8–1 inch, just above the inferior rim at the junction of lateral and middle thirds, then orbital compression); sub-Tenon 3–5 mL through a blunt 22 G cannula (fewest serious complications, slower and less reliable akinesia). Usual mixture: equal parts bupivacaine 0.5–0.75% and lidocaine 2%, ± hyaluronidase, ± epinephrine 1:400,000. Cover a painful block with a very short agent: remifentanil 0.25–1 mcg/kg, alfentanil 5–7 mcg/kg or propofol 30–50 mg, ready for hypotension and apnea.",
    maintenance:
      "Keep sedation light once the block is in: deeper sedation brings snoring, head movement and poor cooperation. No coughing or Valsalva. Remifentanil 0.025–0.05 mcg/kg/min can help patients with arthritic pain lying flat. Hypertension from anxiety, pain or phenylephrine drops: reassurance, more local, labetalol 5 mg or hydralazine 2.5 mg increments. Bradycardia from traction or pressure: stop the surgeon; oculocardiac reflex (severe bradycardia, hypotension, ectopy, asystole): stop manipulation, atropine if persistent, CPR. Be ready to convert to general anesthesia.",
    positioning:
      "Supine, table turned 90–180° away; pillows under the knees for the back; pad pressure points and protect the other eye. The whole face is draped, so keep air or oxygen flowing under the drape and keep talking to the patient without prompting head movement.",
    concerns:
      "Topical agents at high concentration or long exposure can damage the corneal epithelium and retina; true allergy is very rare. Block complications: retrobulbar hemorrhage 1–3% (pressure bandage, usually cancel), globe perforation (1 in 1,000–10,000 injection blocks), seizures from intravascular local anesthetic, apnea and arrest from subarachnoid spread (ventilate, CPR). Eye drops act systemically: phenylephrine (hypertension, arrhythmia), echothiophate (prolongs succinylcholine 20–30 min), timolol (bradycardia, bronchospasm), acetazolamide (hypokalemic acidosis), cyclopentolate and atropine (central anticholinergic syndrome: physostigmine 0.01–0.03 mg/kg).",
    postop:
      "Possible patch or shield for 24 h and topical drops. Watch for myocardial ischemia (oxygen, BP, ECG, cardiology), corneal abrasion, photophobia, nausea (ondansetron 4 mg) and diplopia after blocks. Acetaminophen 325–1000 mg PO and NSAIDs if not contraindicated; follow a PONV protocol; early eating and walking.",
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
    procedure:
      "Scleral fixation ring, trephination of the host cornea and a donor button about 0.25 mm larger sewn in with 10-0 nylon; may be combined with cataract surgery, lens exchange, glaucoma or retinal surgery; lamellar (partial-thickness) grafts are often done under MAC. 60–90 min; minimal blood loss; subconjunctival cefazolin 50–100 mg or gentamicin 20–40 mg. Graft rejection about 5%; suprachoroidal hemorrhage under 1% (about 4% under MAC).",
    preop:
      "Usually elderly with heart disease, hypertension and diabetes: full history and examination even for MAC; ECG, and cardiology input if cardiac status is unclear. Contraindications to block or MAC: uncontrolled movement disorder, bleeding diathesis, open eye, claustrophobia, chronic cough or reflux, inability to lie flat, communicate or cooperate. Check antiplatelet and anticoagulant use; any decision to stop them is made with the surgeon and prescriber. Explain every step (IV, monitors, block, prep, face drape, oxygen); midazolam 0.5–1 mg IV often helps; metoclopramide 10 mg IV for hiatal hernia, gastroparesis, obesity or marked anxiety. Diabetes (Jaffe): two-thirds of the usual insulin the evening before and half the NPH dose in the morning, hold morning regular insulin, D5 LR if glucose under 90 mg/dL. Acetaminophen 1000 mg PO. Associated conditions include sleep apnea, atopy and asthma, Down syndrome and congenital malformations.",
    room: "Standard monitors and verbal contact throughout. One 18–20 G IV; NS or LR 1.5–3 mL/kg/h (a full bladder causes hypertension and agitation). Oxygen by nasal prongs or mask, FiO₂ under 0.3 if cautery may be used (fire risk). Drugs for the eye drops' effects (phenylephrine hypertension, timolol bradycardia) and labetalol, hydralazine, atropine; everything for general anesthesia at hand.",
    airway:
      "Full-thickness grafts usually need general anesthesia or a retrobulbar or peribulbar block, because lid or eye muscle movement can distort the open globe. Topical anesthesia in cooperative patients when coagulopathy, a perforated ulcer or severe systemic disease make those choices worse. Blocks: retrobulbar 3–5 mL (25–27 G, 1.5 inch, infratemporal, eye neutral, aspirate for blood and CSF) plus a facial nerve block of 4–8 mL; peribulbar 6–8 mL (25–27 G, 5/8–1 inch, just above the inferior rim at the junction of lateral and middle thirds, then orbital compression); sub-Tenon 3–5 mL through a blunt 22 G cannula (fewest serious complications, slower and less reliable akinesia). Usual mixture: equal parts bupivacaine 0.5–0.75% and lidocaine 2%, ± hyaluronidase, ± epinephrine 1:400,000. Cover a painful block with a very short agent: remifentanil 0.25–1 mcg/kg, alfentanil 5–7 mcg/kg or propofol 30–50 mg, ready for hypotension and apnea.",
    maintenance:
      "Keep sedation light once the block is in: deeper sedation brings snoring, head movement and poor cooperation. No coughing or Valsalva. Remifentanil 0.025–0.05 mcg/kg/min can help patients with arthritic pain lying flat. Hypertension from anxiety, pain or phenylephrine drops: reassurance, more local, labetalol 5 mg or hydralazine 2.5 mg increments. Bradycardia from traction or pressure: stop the surgeon; oculocardiac reflex (severe bradycardia, hypotension, ectopy, asystole): stop manipulation, atropine if persistent, CPR. Be ready to convert to general anesthesia.",
    positioning:
      "Supine, table turned 90–180° away; pillows under the knees for the back; pad pressure points and protect the other eye. The whole face is draped, so keep air or oxygen flowing under the drape and keep talking to the patient without prompting head movement.",
    concerns:
      "Expulsion of intraocular contents through the open wound with movement, coughing, bucking or Valsalva. Block complications: retrobulbar hemorrhage 1–3% (pressure bandage, usually cancel), globe perforation (1 in 1,000–10,000 injection blocks), seizures from intravascular local anesthetic, apnea and arrest from subarachnoid spread (ventilate, CPR). Eye drops act systemically: phenylephrine (hypertension, arrhythmia), echothiophate (prolongs succinylcholine 20–30 min), timolol (bradycardia, bronchospasm), acetazolamide (hypokalemic acidosis), cyclopentolate and atropine (central anticholinergic syndrome: physostigmine 0.01–0.03 mg/kg).",
    postop:
      "Patch or shield for 24 h; long-term topical immunosuppression. Watch for myocardial ischemia (oxygen, BP, ECG, cardiology), corneal abrasion, photophobia, nausea (ondansetron 4 mg) and diplopia after blocks. Acetaminophen 325–1000 mg PO and NSAIDs if not contraindicated; follow a PONV protocol; early eating and walking.",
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
    procedure:
      "A scleral flap and a fistula from the anterior chamber to the subconjunctival space, with mitomycin-C or 5-fluorouracil against scarring and an iridectomy; drainage implants (Ahmed, Molteno, Krupin, Baerveldt) after failed trabeculectomy; goniotomy or trabeculotomy for congenital glaucoma. 30–60 min; minimal blood loss; subconjunctival cefazolin 50–100 mg or gentamicin 20–40 mg. Hypotony, bleb leak, hyphema, choroidal effusion, suprachoroidal hemorrhage.",
    preop:
      "Usually elderly with heart disease, hypertension and diabetes: full history and examination even for MAC; ECG, and cardiology input if cardiac status is unclear. Contraindications to block or MAC: uncontrolled movement disorder, bleeding diathesis, open eye, claustrophobia, chronic cough or reflux, inability to lie flat, communicate or cooperate. Check antiplatelet and anticoagulant use; any decision to stop them is made with the surgeon and prescriber. Explain every step (IV, monitors, block, prep, face drape, oxygen); midazolam 0.5–1 mg IV often helps; metoclopramide 10 mg IV for hiatal hernia, gastroparesis, obesity or marked anxiety. Diabetes (Jaffe): two-thirds of the usual insulin the evening before and half the NPH dose in the morning, hold morning regular insulin, D5 LR if glucose under 90 mg/dL. Acetaminophen 1000 mg PO.",
    room: "Standard monitors and verbal contact throughout. One 18–20 G IV; NS or LR 1.5–3 mL/kg/h (a full bladder causes hypertension and agitation). Oxygen by nasal prongs or mask, FiO₂ under 0.3 if cautery may be used (fire risk). Drugs for the eye drops' effects (phenylephrine hypertension, timolol bradycardia) and labetalol, hydralazine, atropine; everything for general anesthesia at hand.",
    airway:
      "Sub-Tenon anesthesia lets the surgeon watch conjunctival mobility; topical and intracameral anesthesia avoid injection pain but give shorter, weaker anesthesia without akinesia. Avoid subconjunctival injection at the bleb site (scarring). In advanced glaucoma, peribulbar or retrobulbar injection can raise IOP: smaller volumes and no Honan balloon. General anesthesia for children, uncooperative patients or when a low IOP is wanted. Blocks: retrobulbar 3–5 mL (25–27 G, 1.5 inch, infratemporal, eye neutral, aspirate for blood and CSF) plus a facial nerve block of 4–8 mL; peribulbar 6–8 mL (25–27 G, 5/8–1 inch, just above the inferior rim at the junction of lateral and middle thirds, then orbital compression); sub-Tenon 3–5 mL through a blunt 22 G cannula (fewest serious complications, slower and less reliable akinesia). Usual mixture: equal parts bupivacaine 0.5–0.75% and lidocaine 2%, ± hyaluronidase, ± epinephrine 1:400,000. Cover a painful block with a very short agent: remifentanil 0.25–1 mcg/kg, alfentanil 5–7 mcg/kg or propofol 30–50 mg, ready for hypotension and apnea.",
    maintenance:
      "Keep sedation light once the block is in: deeper sedation brings snoring, head movement and poor cooperation. No coughing or Valsalva. Remifentanil 0.025–0.05 mcg/kg/min can help patients with arthritic pain lying flat. Hypertension from anxiety, pain or phenylephrine drops: reassurance, more local, labetalol 5 mg or hydralazine 2.5 mg increments. Bradycardia from traction or pressure: stop the surgeon; oculocardiac reflex (severe bradycardia, hypotension, ectopy, asystole): stop manipulation, atropine if persistent, CPR. Be ready to convert to general anesthesia.",
    positioning:
      "Supine, table turned 90–180° away; pillows under the knees for the back; pad pressure points and protect the other eye. The whole face is draped, so keep air or oxygen flowing under the drape and keep talking to the patient without prompting head movement.",
    concerns:
      "Intracameral lidocaine can harm a phakic lens and enlarge the iridectomy (intracameral acetylcholine or topical pilocarpine reduce this). Block complications: retrobulbar hemorrhage 1–3% (pressure bandage, usually cancel), globe perforation (1 in 1,000–10,000 injection blocks), seizures from intravascular local anesthetic, apnea and arrest from subarachnoid spread (ventilate, CPR). Eye drops act systemically: phenylephrine (hypertension, arrhythmia), echothiophate (prolongs succinylcholine 20–30 min), timolol (bradycardia, bronchospasm), acetazolamide (hypokalemic acidosis), cyclopentolate and atropine (central anticholinergic syndrome: physostigmine 0.01–0.03 mg/kg).",
    postop:
      "Patch or shield 24 h and at night for 1–2 weeks; topical steroids and antibiotics. Watch for myocardial ischemia (oxygen, BP, ECG, cardiology), corneal abrasion, photophobia, nausea (ondansetron 4 mg) and diplopia after blocks. Acetaminophen 325–1000 mg PO and NSAIDs if not contraindicated; follow a PONV protocol; early eating and walking.",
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
    procedure:
      "Lateral tarsal strip: lateral canthotomy and cantholysis, a strip of tarsus trimmed and fixed to the lateral orbital rim periosteum, excess skin removed; medial spindle for punctal malposition; Z-plasty or full-thickness skin graft (upper lid, postauricular or supraclavicular) for scarring. 0.5–1 h; minimal blood loss; no intraoperative antibiotics.",
    preop:
      "Usually elderly with heart disease, hypertension and diabetes: full history and examination even for MAC; ECG, and cardiology input if cardiac status is unclear. Contraindications to block or MAC: uncontrolled movement disorder, bleeding diathesis, open eye, claustrophobia, chronic cough or reflux, inability to lie flat, communicate or cooperate. Check antiplatelet and anticoagulant use; any decision to stop them is made with the surgeon and prescriber. Explain every step (IV, monitors, block, prep, face drape, oxygen); midazolam 0.5–1 mg IV often helps; metoclopramide 10 mg IV for hiatal hernia, gastroparesis, obesity or marked anxiety. Diabetes (Jaffe): two-thirds of the usual insulin the evening before and half the NPH dose in the morning, hold morning regular insulin, D5 LR if glucose under 90 mg/dL. Acetaminophen 1000 mg PO.",
    room: "Standard monitors and verbal contact throughout. One 18–20 G IV; NS or LR 1.5–3 mL/kg/h (a full bladder causes hypertension and agitation). Oxygen by nasal prongs or mask, FiO₂ under 0.3 if cautery may be used (fire risk). Drugs for the eye drops' effects (phenylephrine hypertension, timolol bradycardia) and labetalol, hydralazine, atropine; everything for general anesthesia at hand.",
    airway:
      "Local anesthesia by the surgeon with MAC. Blocks: retrobulbar 3–5 mL (25–27 G, 1.5 inch, infratemporal, eye neutral, aspirate for blood and CSF) plus a facial nerve block of 4–8 mL; peribulbar 6–8 mL (25–27 G, 5/8–1 inch, just above the inferior rim at the junction of lateral and middle thirds, then orbital compression); sub-Tenon 3–5 mL through a blunt 22 G cannula (fewest serious complications, slower and less reliable akinesia). Usual mixture: equal parts bupivacaine 0.5–0.75% and lidocaine 2%, ± hyaluronidase, ± epinephrine 1:400,000. Cover a painful block with a very short agent: remifentanil 0.25–1 mcg/kg, alfentanil 5–7 mcg/kg or propofol 30–50 mg, ready for hypotension and apnea.",
    maintenance:
      "Keep sedation light once the block is in: deeper sedation brings snoring, head movement and poor cooperation. No coughing or Valsalva. Remifentanil 0.025–0.05 mcg/kg/min can help patients with arthritic pain lying flat. Hypertension from anxiety, pain or phenylephrine drops: reassurance, more local, labetalol 5 mg or hydralazine 2.5 mg increments. Bradycardia from traction or pressure: stop the surgeon; oculocardiac reflex (severe bradycardia, hypotension, ectopy, asystole): stop manipulation, atropine if persistent, CPR. Be ready to convert to general anesthesia.",
    positioning:
      "Supine, table turned 90–180° away; pillows under the knees for the back; pad pressure points and protect the other eye. The whole face is draped, so keep air or oxygen flowing under the drape and keep talking to the patient without prompting head movement.",
    concerns:
      "Lid malposition, corneal injury, local bleeding. Block complications: retrobulbar hemorrhage 1–3% (pressure bandage, usually cancel), globe perforation (1 in 1,000–10,000 injection blocks), seizures from intravascular local anesthetic, apnea and arrest from subarachnoid spread (ventilate, CPR). Eye drops act systemically: phenylephrine (hypertension, arrhythmia), echothiophate (prolongs succinylcholine 20–30 min), timolol (bradycardia, bronchospasm), acetazolamide (hypokalemic acidosis), cyclopentolate and atropine (central anticholinergic syndrome: physostigmine 0.01–0.03 mg/kg).",
    postop:
      "Topical antibiotic ointment. Watch for myocardial ischemia (oxygen, BP, ECG, cardiology), corneal abrasion, photophobia, nausea (ondansetron 4 mg) and diplopia after blocks. Acetaminophen 325–1000 mg PO and NSAIDs if not contraindicated; follow a PONV protocol; early eating and walking.",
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
    procedure:
      "Lateral tarsal strip and/or reattachment of the lower lid retractors for involutional entropion; for cicatricial entropion, release with lid splitting, tarsal advancement or grafts, including mucosa from the hard palate; Quickert sutures under local anesthesia (frequent recurrence). 0.5–1 h; minimal blood loss; no intraoperative antibiotics.",
    preop:
      "Usually elderly with heart disease, hypertension and diabetes: full history and examination even for MAC; ECG, and cardiology input if cardiac status is unclear. Contraindications to block or MAC: uncontrolled movement disorder, bleeding diathesis, open eye, claustrophobia, chronic cough or reflux, inability to lie flat, communicate or cooperate. Check antiplatelet and anticoagulant use; any decision to stop them is made with the surgeon and prescriber. Explain every step (IV, monitors, block, prep, face drape, oxygen); midazolam 0.5–1 mg IV often helps; metoclopramide 10 mg IV for hiatal hernia, gastroparesis, obesity or marked anxiety. Diabetes (Jaffe): two-thirds of the usual insulin the evening before and half the NPH dose in the morning, hold morning regular insulin, D5 LR if glucose under 90 mg/dL. Acetaminophen 1000 mg PO. Cicatricial entropion can come with pemphigoid, Stevens-Johnson syndrome, chemical burns or trachoma.",
    room: "Standard monitors and verbal contact throughout. One 18–20 G IV; NS or LR 1.5–3 mL/kg/h (a full bladder causes hypertension and agitation). Oxygen by nasal prongs or mask, FiO₂ under 0.3 if cautery may be used (fire risk). Drugs for the eye drops' effects (phenylephrine hypertension, timolol bradycardia) and labetalol, hydralazine, atropine; everything for general anesthesia at hand.",
    airway:
      "Usually local anesthesia with MAC. A hard-palate mucosal graft needs general anesthesia with nasal intubation for access to the mouth. Blocks: retrobulbar 3–5 mL (25–27 G, 1.5 inch, infratemporal, eye neutral, aspirate for blood and CSF) plus a facial nerve block of 4–8 mL; peribulbar 6–8 mL (25–27 G, 5/8–1 inch, just above the inferior rim at the junction of lateral and middle thirds, then orbital compression); sub-Tenon 3–5 mL through a blunt 22 G cannula (fewest serious complications, slower and less reliable akinesia). Usual mixture: equal parts bupivacaine 0.5–0.75% and lidocaine 2%, ± hyaluronidase, ± epinephrine 1:400,000. Cover a painful block with a very short agent: remifentanil 0.25–1 mcg/kg, alfentanil 5–7 mcg/kg or propofol 30–50 mg, ready for hypotension and apnea.",
    maintenance:
      "Keep sedation light once the block is in: deeper sedation brings snoring, head movement and poor cooperation. No coughing or Valsalva. Remifentanil 0.025–0.05 mcg/kg/min can help patients with arthritic pain lying flat. Hypertension from anxiety, pain or phenylephrine drops: reassurance, more local, labetalol 5 mg or hydralazine 2.5 mg increments. Bradycardia from traction or pressure: stop the surgeon; oculocardiac reflex (severe bradycardia, hypotension, ectopy, asystole): stop manipulation, atropine if persistent, CPR. Be ready to convert to general anesthesia.",
    positioning:
      "Supine, table turned 90–180° away; pillows under the knees for the back; pad pressure points and protect the other eye. The whole face is draped, so keep air or oxygen flowing under the drape and keep talking to the patient without prompting head movement.",
    concerns:
      "Lid malposition, local bleeding, corneal injury. Block complications: retrobulbar hemorrhage 1–3% (pressure bandage, usually cancel), globe perforation (1 in 1,000–10,000 injection blocks), seizures from intravascular local anesthetic, apnea and arrest from subarachnoid spread (ventilate, CPR). Eye drops act systemically: phenylephrine (hypertension, arrhythmia), echothiophate (prolongs succinylcholine 20–30 min), timolol (bradycardia, bronchospasm), acetazolamide (hypokalemic acidosis), cyclopentolate and atropine (central anticholinergic syndrome: physostigmine 0.01–0.03 mg/kg).",
    postop:
      "Topical antibiotic ointment. Watch for myocardial ischemia (oxygen, BP, ECG, cardiology), corneal abrasion, photophobia, nausea (ondansetron 4 mg) and diplopia after blocks. Acetaminophen 325–1000 mg PO and NSAIDs if not contraindicated; follow a PONV protocol; early eating and walking.",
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
    procedure:
      "Levator aponeurosis reinsertion or shortening through the lid crease, ± blepharoplasty, with the lid height checked while the patient sits up; frontalis sling (silicone or fascia lata harvested from the thigh in children under 3) when levator function is poor. 0.5–1 h; minimal blood loss; cefazolin 2 g IV.",
    preop:
      "Usually elderly with heart disease, hypertension and diabetes: full history and examination even for MAC; ECG, and cardiology input if cardiac status is unclear. Contraindications to block or MAC: uncontrolled movement disorder, bleeding diathesis, open eye, claustrophobia, chronic cough or reflux, inability to lie flat, communicate or cooperate. Check antiplatelet and anticoagulant use; any decision to stop them is made with the surgeon and prescriber. Explain every step (IV, monitors, block, prep, face drape, oxygen); midazolam 0.5–1 mg IV often helps; metoclopramide 10 mg IV for hiatal hernia, gastroparesis, obesity or marked anxiety. Diabetes (Jaffe): two-thirds of the usual insulin the evening before and half the NPH dose in the morning, hold morning regular insulin, D5 LR if glucose under 90 mg/dL. Acetaminophen 1000 mg PO. Myasthenia gravis, chronic external ophthalmoplegia (dysrhythmias, seizures) and oculopharyngeal dystrophy can underlie ptosis. Agree in advance how much cooperation the surgeon needs.",
    room: "Standard monitors and verbal contact throughout. One 18–20 G IV; NS or LR 1.5–3 mL/kg/h (a full bladder causes hypertension and agitation). Oxygen by nasal prongs or mask, FiO₂ under 0.3 if cautery may be used (fire risk). Drugs for the eye drops' effects (phenylephrine hypertension, timolol bradycardia) and labetalol, hydralazine, atropine; everything for general anesthesia at hand.",
    airway:
      "Adults: local anesthesia (± subcutaneous epinephrine) with MAC, light enough for the patient to open the eyes and sit up on request. Infants, children and frontalis slings: general anesthesia. Blocks: retrobulbar 3–5 mL (25–27 G, 1.5 inch, infratemporal, eye neutral, aspirate for blood and CSF) plus a facial nerve block of 4–8 mL; peribulbar 6–8 mL (25–27 G, 5/8–1 inch, just above the inferior rim at the junction of lateral and middle thirds, then orbital compression); sub-Tenon 3–5 mL through a blunt 22 G cannula (fewest serious complications, slower and less reliable akinesia). Usual mixture: equal parts bupivacaine 0.5–0.75% and lidocaine 2%, ± hyaluronidase, ± epinephrine 1:400,000. Cover a painful block with a very short agent: remifentanil 0.25–1 mcg/kg, alfentanil 5–7 mcg/kg or propofol 30–50 mg, ready for hypotension and apnea.",
    maintenance:
      "Keep sedation light once the block is in: deeper sedation brings snoring, head movement and poor cooperation. No coughing or Valsalva. Remifentanil 0.025–0.05 mcg/kg/min can help patients with arthritic pain lying flat. Hypertension from anxiety, pain or phenylephrine drops: reassurance, more local, labetalol 5 mg or hydralazine 2.5 mg increments. Bradycardia from traction or pressure: stop the surgeon; oculocardiac reflex (severe bradycardia, hypotension, ectopy, asystole): stop manipulation, atropine if persistent, CPR. Be ready to convert to general anesthesia.",
    positioning:
      "Supine, table turned 90–180° away; pillows under the knees for the back; pad pressure points and protect the other eye. The whole face is draped, so keep air or oxygen flowing under the drape and keep talking to the patient without prompting head movement.",
    concerns:
      "Over- or undercorrection, corneal exposure (lagophthalmos), infection (more with silicone rods). Block complications: retrobulbar hemorrhage 1–3% (pressure bandage, usually cancel), globe perforation (1 in 1,000–10,000 injection blocks), seizures from intravascular local anesthetic, apnea and arrest from subarachnoid spread (ventilate, CPR). Eye drops act systemically: phenylephrine (hypertension, arrhythmia), echothiophate (prolongs succinylcholine 20–30 min), timolol (bradycardia, bronchospasm), acetazolamide (hypokalemic acidosis), cyclopentolate and atropine (central anticholinergic syndrome: physostigmine 0.01–0.03 mg/kg).",
    postop:
      "Topical antibiotic ointment and cool compresses. Watch for myocardial ischemia (oxygen, BP, ECG, cardiology), corneal abrasion, photophobia, nausea (ondansetron 4 mg) and diplopia after blocks. Acetaminophen 325–1000 mg PO and NSAIDs if not contraindicated; follow a PONV protocol; early eating and walking.",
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
    procedure:
      "Excision with frozen sections (or Mohs by a dermatologist first), then direct closure with canthotomy and cantholysis for small defects, or flaps and grafts (tarsoconjunctival advancement, cartilage, hard palate, sclera) for larger ones. 0.5–2 h; minimal blood loss; cefazolin 2 g IV.",
    preop:
      "Usually elderly with heart disease, hypertension and diabetes: full history and examination even for MAC; ECG, and cardiology input if cardiac status is unclear. Contraindications to block or MAC: uncontrolled movement disorder, bleeding diathesis, open eye, claustrophobia, chronic cough or reflux, inability to lie flat, communicate or cooperate. Check antiplatelet and anticoagulant use; any decision to stop them is made with the surgeon and prescriber. Explain every step (IV, monitors, block, prep, face drape, oxygen); midazolam 0.5–1 mg IV often helps; metoclopramide 10 mg IV for hiatal hernia, gastroparesis, obesity or marked anxiety. Diabetes (Jaffe): two-thirds of the usual insulin the evening before and half the NPH dose in the morning, hold morning regular insulin, D5 LR if glucose under 90 mg/dL. Acetaminophen 1000 mg PO. Patients coming straight from Mohs surgery may have eaten: confirm fasting.",
    room: "Standard monitors and verbal contact throughout. One 18–20 G IV; NS or LR 1.5–3 mL/kg/h (a full bladder causes hypertension and agitation). Oxygen by nasal prongs or mask, FiO₂ under 0.3 if cautery may be used (fire risk). Drugs for the eye drops' effects (phenylephrine hypertension, timolol bradycardia) and labetalol, hydralazine, atropine; everything for general anesthesia at hand.",
    airway:
      "Usually local anesthesia with MAC. Blocks: retrobulbar 3–5 mL (25–27 G, 1.5 inch, infratemporal, eye neutral, aspirate for blood and CSF) plus a facial nerve block of 4–8 mL; peribulbar 6–8 mL (25–27 G, 5/8–1 inch, just above the inferior rim at the junction of lateral and middle thirds, then orbital compression); sub-Tenon 3–5 mL through a blunt 22 G cannula (fewest serious complications, slower and less reliable akinesia). Usual mixture: equal parts bupivacaine 0.5–0.75% and lidocaine 2%, ± hyaluronidase, ± epinephrine 1:400,000. Cover a painful block with a very short agent: remifentanil 0.25–1 mcg/kg, alfentanil 5–7 mcg/kg or propofol 30–50 mg, ready for hypotension and apnea.",
    maintenance:
      "Keep sedation light once the block is in: deeper sedation brings snoring, head movement and poor cooperation. No coughing or Valsalva. Remifentanil 0.025–0.05 mcg/kg/min can help patients with arthritic pain lying flat. Hypertension from anxiety, pain or phenylephrine drops: reassurance, more local, labetalol 5 mg or hydralazine 2.5 mg increments. Bradycardia from traction or pressure: stop the surgeon; oculocardiac reflex (severe bradycardia, hypotension, ectopy, asystole): stop manipulation, atropine if persistent, CPR. Be ready to convert to general anesthesia.",
    positioning:
      "Supine, table turned 90–180° away; pillows under the knees for the back; pad pressure points and protect the other eye. The whole face is draped, so keep air or oxygen flowing under the drape and keep talking to the patient without prompting head movement.",
    concerns:
      "Graft failure, lid deformity, corneal exposure, infection under 1%; bleeding matters more in lid and orbital surgery, so check antithrombotic drugs. Block complications: retrobulbar hemorrhage 1–3% (pressure bandage, usually cancel), globe perforation (1 in 1,000–10,000 injection blocks), seizures from intravascular local anesthetic, apnea and arrest from subarachnoid spread (ventilate, CPR). Eye drops act systemically: phenylephrine (hypertension, arrhythmia), echothiophate (prolongs succinylcholine 20–30 min), timolol (bradycardia, bronchospasm), acetazolamide (hypokalemic acidosis), cyclopentolate and atropine (central anticholinergic syndrome: physostigmine 0.01–0.03 mg/kg).",
    postop:
      "Topical antibiotic ointment, cool compresses, pressure dressing. Watch for myocardial ischemia (oxygen, BP, ECG, cardiology), corneal abrasion, photophobia, nausea (ondansetron 4 mg) and diplopia after blocks. Acetaminophen 325–1000 mg PO and NSAIDs if not contraindicated; follow a PONV protocol; early eating and walking.",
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
    procedure:
      "The fibrovascular growth is dissected off the cornea and conjunctiva, leaving bare sclera, sometimes covered by conjunctival transposition or a free graft (PERFECT method), ± mitomycin-C. 15–45 min; minimal blood loss; topical antibiotics after. Recurrence 37% without grafting or adjuncts, under 1% with PERFECT.",
    preop:
      "Usually elderly with heart disease, hypertension and diabetes: full history and examination even for MAC; ECG, and cardiology input if cardiac status is unclear. Contraindications to block or MAC: uncontrolled movement disorder, bleeding diathesis, open eye, claustrophobia, chronic cough or reflux, inability to lie flat, communicate or cooperate. Check antiplatelet and anticoagulant use; any decision to stop them is made with the surgeon and prescriber. Explain every step (IV, monitors, block, prep, face drape, oxygen); midazolam 0.5–1 mg IV often helps; metoclopramide 10 mg IV for hiatal hernia, gastroparesis, obesity or marked anxiety. Diabetes (Jaffe): two-thirds of the usual insulin the evening before and half the NPH dose in the morning, hold morning regular insulin, D5 LR if glucose under 90 mg/dL. Acetaminophen 1000 mg PO. Usually young to middle-aged adults.",
    room: "Standard monitors and verbal contact throughout. One 18–20 G IV; NS or LR 1.5–3 mL/kg/h (a full bladder causes hypertension and agitation). Oxygen by nasal prongs or mask, FiO₂ under 0.3 if cautery may be used (fire risk). Drugs for the eye drops' effects (phenylephrine hypertension, timolol bradycardia) and labetalol, hydralazine, atropine; everything for general anesthesia at hand.",
    airway:
      "Topical tetracaine 0.5% and subconjunctival lidocaine 2% by the surgeon, with MAC if in the OR. Blocks: retrobulbar 3–5 mL (25–27 G, 1.5 inch, infratemporal, eye neutral, aspirate for blood and CSF) plus a facial nerve block of 4–8 mL; peribulbar 6–8 mL (25–27 G, 5/8–1 inch, just above the inferior rim at the junction of lateral and middle thirds, then orbital compression); sub-Tenon 3–5 mL through a blunt 22 G cannula (fewest serious complications, slower and less reliable akinesia). Usual mixture: equal parts bupivacaine 0.5–0.75% and lidocaine 2%, ± hyaluronidase, ± epinephrine 1:400,000. Cover a painful block with a very short agent: remifentanil 0.25–1 mcg/kg, alfentanil 5–7 mcg/kg or propofol 30–50 mg, ready for hypotension and apnea.",
    maintenance:
      "Keep sedation light once the block is in: deeper sedation brings snoring, head movement and poor cooperation. No coughing or Valsalva. Remifentanil 0.025–0.05 mcg/kg/min can help patients with arthritic pain lying flat. Hypertension from anxiety, pain or phenylephrine drops: reassurance, more local, labetalol 5 mg or hydralazine 2.5 mg increments. Bradycardia from traction or pressure: stop the surgeon; oculocardiac reflex (severe bradycardia, hypotension, ectopy, asystole): stop manipulation, atropine if persistent, CPR. Be ready to convert to general anesthesia.",
    positioning:
      "Supine, table turned 90–180° away; pillows under the knees for the back; pad pressure points and protect the other eye. The whole face is draped, so keep air or oxygen flowing under the drape and keep talking to the patient without prompting head movement.",
    concerns:
      "Extraocular muscle injury (more in re-operations), cyst, local bleeding, infection. Block complications: retrobulbar hemorrhage 1–3% (pressure bandage, usually cancel), globe perforation (1 in 1,000–10,000 injection blocks), seizures from intravascular local anesthetic, apnea and arrest from subarachnoid spread (ventilate, CPR). Eye drops act systemically: phenylephrine (hypertension, arrhythmia), echothiophate (prolongs succinylcholine 20–30 min), timolol (bradycardia, bronchospasm), acetazolamide (hypokalemic acidosis), cyclopentolate and atropine (central anticholinergic syndrome: physostigmine 0.01–0.03 mg/kg).",
    postop:
      "Topical antibiotic ointment. Watch for myocardial ischemia (oxygen, BP, ECG, cardiology), corneal abrasion, photophobia, nausea (ondansetron 4 mg) and diplopia after blocks. Acetaminophen 325–1000 mg PO and NSAIDs if not contraindicated; follow a PONV protocol; early eating and walking.",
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
    procedure:
      "Replace or remove extruded contents, close corneal (10-0 nylon) and scleral (8-0) wounds and remove foreign bodies (orbital CT first), sometimes after a 360° conjunctival opening to inspect the whole sclera; other injuries follow once the globe is closed. 1–2 h; minimal blood loss; IV gentamicin 80 mg and cefazolin 1 g plus subconjunctival and topical antibiotics. Admission for IV antibiotics. Wound leak, infection, retinal detachment, suprachoroidal hemorrhage, rarely sympathetic ophthalmia.",
    preop:
      "Usually young and healthy, but treat as a full stomach if the injury was within 8 h of a meal (pain and anxiety delay emptying). Metoclopramide 10–20 mg IV, sodium citrate 15–30 mL PO just before induction, and an H2 blocker about 15 min before (little effect on acid already in the stomach); albuterol 2–4 puffs for smokers and asthmatics. Look for other head, neck and body injuries. Anxiolysis helps (children: midazolam 0.5–0.75 mg/kg PO in juice); avoid opioid premedication (vomiting). Starting an IV in a crying child can worsen the injury.",
    room: "Standard monitors and a twitch monitor (relaxation must be kept until the eye is closed). One 18–20 G IV (20 G in children); NS or LR 5–10 mL/kg/h, warmed for large volumes. Oral RAE tube, suction, OG tube.",
    airway:
      "General endotracheal anesthesia: a retrobulbar block is contraindicated because the injection raises IOP (topical repair only when GA risk is unacceptable). Jaffe's sequence: preoxygenate without pressing on the eye; pretreat with rocuronium 0.06–0.12 mg/kg, lidocaine 1 mg/kg and fentanyl 2–3 mcg/kg; 4 min later, with cricoid pressure, propofol 1–2 mg/kg and succinylcholine 1.5 mg/kg, oral RAE tube. Succinylcholine raises IOP about 9 mm Hg, largely blunted by pretreatment, and no reports show it worsened an eye injury; rocuronium 1.2 mg/kg works in 1–2 min, but intubating too early causes coughing and a much larger IOP rise. Children: sevoflurane induction with cricoid pressure, intubating when deep.",
    maintenance:
      "Standard maintenance or TIVA; muscle relaxation until the eye is closed, guided by the twitch monitor. Avoid hypercapnia, hypertension, coughing and straining (normal IOP 10–22 mm Hg; a blink adds 10–15, forced lid closure over 70, coughing or intubation can reach 40 or more). Humidify gases in children. No N₂O if intraocular gas is injected.",
    positioning:
      "Supine, table turned 90° away from the anesthesia workstation (90–180° in Jaffe's procedure summaries); pad pressure points and protect the other, nonoperated eye.",
    concerns:
      "Extrusion of intraocular contents with any rise in IOP; aspiration of gastric contents; associated head, facial and orbital injuries; intoxication.",
    postop:
      "Empty the stomach with an OG tube; extubate awake with intact reflexes but smoothly: lidocaine 1.5 mg/kg IV 5 min before, deep pharyngeal suction and a little remifentanil (about 1 mcg/kg) to blunt coughing. PONV is common: dexamethasone 4 mg and/or ondansetron 4 mg 30 min before the end; metoclopramide 10–20 mg, droperidol 0.625 mg (boxed warning) or ondansetron 4 mg after. Watch for aspiration (oxygen, saturation, chest x-ray), corneal abrasion and diplopia; acetaminophen and NSAIDs, occasional parenteral opioid.",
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
    procedure:
      "A fistula from the lacrimal sac to the nose through a 1.5 × 1.5 cm osteotomy at the middle meatus, with silicone tubes threaded through both puncta and tied in the nose; external incision below the medial canthus (angular vessels can bleed a lot) or endoscopic endonasal (± laser, no skin incision, common in younger patients); Jones tube for proximal obstruction. 1–1.5 h; blood loss 100–200 mL; cefazolin 2 g IV. Bleeding 5%, CSF leak, failure to drain.",
    preop:
      "Generally healthy apart from the infection, tumor or trauma; look for coexisting disease and the systemic effects of earlier treatment (chemotherapy, glaucoma drops). Always confirm the correct side. Standard premedication; acetaminophen 1000 mg PO. Local anesthesia: lidocaine 1–2% and bupivacaine 0.5% in equal parts with epinephrine 1:100,000 under the skin, and 4% cocaine in the nose; most patients prefer local, and pain scores are lower than after GA.",
    room: "Standard monitors. One 18–20 G IV; NS or LR 4–6 mL/kg/h, zero balance; blood loss variable. Oral RAE tube; atropine ready for the oculocardiac reflex. Phenylephrine, cocaine and lidocaine nasal packs (systemic effects: hypertension, arrhythmia).",
    airway:
      "Local anesthesia with MAC or general anesthesia, by patient and surgeon preference; with GA, standard induction and an oral RAE tube, and protect the airway from blood draining into the pharynx.",
    maintenance:
      "Standard maintenance; muscle relaxation is not required. Oculocardiac reflex (traction on the eye muscles: severe bradycardia, hypotension, ectopy, asystole): stop manipulation, atropine if persistent, CPR. A retrobulbar block can cause brainstem anesthesia within 20 min (bradycardia, hypotension, apnea, agitation, asystole): CPR, intubation and prolonged ventilation may be needed. Meticulous hemostasis matters to the result; avoid hypertension.",
    positioning:
      "Supine, table turned 90° away from the anesthesia workstation (90–180° in Jaffe's procedure summaries); pad pressure points and protect the other, nonoperated eye.",
    concerns:
      "Blood draining into the upper airway during surgery; bleeding from the angular vessels; systemic effects of cocaine and phenylephrine; CSF leak.",
    postop:
      "No special emergence; PONV is common: dexamethasone 4 mg and/or ondansetron 4 mg during the case, metoclopramide 10–20 mg or ondansetron 4 mg after. Acetaminophen and NSAIDs if not contraindicated, occasional parenteral opioid. Suction the pharynx before extubation. The tubes are removed later in clinic.",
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
    procedure:
      "Enucleation: 360° conjunctival opening, each rectus tagged and detached, obliques cut, optic nerve clamped and cut 3–10 mm behind the globe, then an orbital implant and closure; for a painful blind eye, tumors (retinoblastoma, melanoma), sympathetic ophthalmia or trauma. Evisceration removes the contents only (endophthalmitis, never with suspected tumor); exenteration removes all orbital tissue, sometimes bone and sinus. About 1 h; blood loss under 100 mL; socket irrigated with gentamicin. Implant extrusion, infection under 1%.",
    preop:
      "Generally healthy apart from the infection, tumor or trauma; look for coexisting disease and the systemic effects of earlier treatment (chemotherapy, glaucoma drops). Always confirm the correct side. Standard premedication; acetaminophen 1000 mg PO. Diabetes is common.",
    room: "Standard monitors. One 18–20 G IV; NS or LR 4–6 mL/kg/h, zero balance; blood loss variable. Oral RAE tube; atropine ready for the oculocardiac reflex.",
    airway:
      "General endotracheal anesthesia (± local block by the surgeon): standard induction; an oral RAE tube may be preferred.",
    maintenance:
      "Standard maintenance; muscle relaxation is not required. Oculocardiac reflex (traction on the eye muscles: severe bradycardia, hypotension, ectopy, asystole): stop manipulation, atropine if persistent, CPR. A retrobulbar block can cause brainstem anesthesia within 20 min (bradycardia, hypotension, apnea, agitation, asystole): CPR, intubation and prolonged ventilation may be needed.",
    positioning:
      "Supine, table turned 90° away from the anesthesia workstation (90–180° in Jaffe's procedure summaries); pad pressure points and protect the other, nonoperated eye.",
    concerns:
      "Oculocardiac reflex during muscle traction; wrong-side surgery; hemostasis is secured before the implant goes in; later implant extrusion and infection (under 1%).",
    postop:
      "No special emergence; PONV is common: dexamethasone 4 mg and/or ondansetron 4 mg during the case, metoclopramide 10–20 mg or ondansetron 4 mg after. Acetaminophen and NSAIDs if not contraindicated, occasional parenteral opioid. Usually same-day discharge.",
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
    procedure:
      "Anterior orbitotomy (transconjunctival, transseptal or transperiosteal) for small anterior lesions; lateral orbitotomy with an osteotomy of the lateral wall (incision under the brow, in the lid crease or coronal) for larger posterior or lacrimal gland lesions, the bone replaced at the end; medial orbitotomy for lesions medial to the optic nerve. For tumors, abscess, foreign body or fractures. 1–3 h; blood loss usually minimal unless the tumor is vascular; cefazolin 2 g IV.",
    preop:
      "Generally healthy apart from the infection, tumor or trauma; look for coexisting disease and the systemic effects of earlier treatment (chemotherapy, glaucoma drops). Always confirm the correct side. Standard premedication; acetaminophen 1000 mg PO.",
    room: "Standard monitors. One 18–20 G IV; NS or LR 4–6 mL/kg/h, zero balance; blood loss variable. Oral RAE tube; atropine ready for the oculocardiac reflex. More access and blood available for vascular tumors (hemangioma, lymphangioma).",
    airway:
      "General endotracheal anesthesia, with or without a local anesthetic block by the surgeon: standard induction; an oral RAE tube may be preferred; no relaxation needed after intubation.",
    maintenance:
      "Standard maintenance; muscle relaxation is not required. Oculocardiac reflex (traction on the eye muscles: severe bradycardia, hypotension, ectopy, asystole): stop manipulation, atropine if persistent, CPR. A retrobulbar block can cause brainstem anesthesia within 20 min (bradycardia, hypotension, apnea, agitation, asystole): CPR, intubation and prolonged ventilation may be needed.",
    positioning:
      "Supine, table turned 90° away from the anesthesia workstation (90–180° in Jaffe's procedure summaries); pad pressure points and protect the other, nonoperated eye.",
    concerns:
      "Orbital (retrobulbar) hemorrhage causing proptosis and retinal ischemia; impaired eye movement, optic nerve injury and loss of vision; globe perforation with needle blocks (under 1 in 1,000); oculocardiac reflex.",
    postop:
      "No special emergence; PONV is common: dexamethasone 4 mg and/or ondansetron 4 mg during the case, metoclopramide 10–20 mg or ondansetron 4 mg after. Acetaminophen and NSAIDs if not contraindicated, occasional parenteral opioid. Check vision and watch for proptosis (orbital hemorrhage).",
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
    procedure:
      "Scleral buckle (silicone band sewn to the sclera, ± drainage or gas injection, 30 min to 2 h), vitrectomy through three 20–25 G ports with balanced salt infusion, light and instruments (1–4+ h), cryotherapy or laser, gas-fluid exchange with SF₆ or C₃F₈, perfluorocarbon liquid or silicone oil; pneumatic retinopexy (cryo or laser plus an expanding gas bubble, about 20 min) is usually an office procedure. Detachments often need surgery within 24 h. No blood loss. Hemorrhage and redetachment under 5%, infection under 1%.",
    preop:
      "Usually adults (diabetes, myopia, trauma, previous cataract surgery); sometimes premature infants (retinopathy of prematurity) or children. Explaining the procedure reduces the need for anxiolytics; ask about claustrophobia, positional pain and breathlessness lying flat. Acetazolamide causes acidosis, hypokalemia and hyponatremia (check electrolytes). Mannitol (no more than 1.5–2 g/kg over 30–60 min) can be given to lower IOP; fast large doses cause hypotension, heart failure and pulmonary edema, so check heart and kidneys. Sickle-cell disease: hydrate and transfuse to HbA above 40%, avoid oversedation. Antithrombotic decisions with the surgeon and prescriber. Midazolam 0.5 mg/kg PO in children, 1–2 mg IV increments in adults; acetaminophen 1000 mg PO.",
    room: "Standard monitors; processed EEG can guide sedation. One 18–20 G IV (20 G in children); NS or LR 4–6 mL/kg/h. FiO₂ under 0.3 with open oxygen if cautery may be used; blow unheated air from a warming-blanket hose under the drapes to stop CO₂ building up.",
    airway:
      "Most cases: retrobulbar, peribulbar or sub-Tenon block with MAC, aiming for a still, comfortable patient who does not fall asleep (sudden waking causes movement). General anesthesia for cases over about 2 h or patients who cannot cooperate: standard induction without pressing the mask on the eye. The surgeon may inject bupivacaine behind the eye or under the conjunctiva at the end of a GA case for pain.",
    maintenance:
      "Standard maintenance. N₂O expands injected gas and can raise IOP enough to stop retinal blood flow: stop it at least 15 min before gas injection (the procedure summary says 5–10 min), and avoid N₂O for later anesthetics for 14 days after air, 30 days after SF₆ and 90 days after C₃F₈. Nondepolarizing relaxation helps keep the eye still. Scleral buckle placement can hurt under block: short-acting analgesics. Oculocardiac reflex: stop manipulation, atropine if persistent.",
    positioning:
      "Supine; pad pressure points and protect the other eye; in long MAC cases allow short breaks for the patient to shift. Face-down positioning may be needed after gas injection (prone or sitting face down).",
    concerns:
      "Rise in IOP in an eye that may be ruptured; N₂O with intraocular gas; CO₂ build-up under drapes; oculocardiac reflex; persistently low blood pressure can cause retinal ischemia and central retinal artery occlusion.",
    postop:
      "Smooth emergence: opioids and lidocaine 1–1.5 mg/kg IV 5 min before extubation; no coughing, bucking or vomiting. PONV is common: metoclopramide 10–20 mg and ondansetron 4–8 mg 30 min before the end; eye pain (corneal abrasion) can also cause vomiting, so treat the pain. Watch for vitreous hemorrhage, raised IOP, ptosis, diplopia and loss of vision. Acetaminophen 1 g; oral opioids may be needed, especially without a retrobulbar block. Head position as the surgeon orders.",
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
    procedure:
      "Suspension laryngoscopy of the oropharynx, hypopharynx and larynx with biopsies, usually combined with bronchoscopy and esophagoscopy (panendoscopy) to stage a head and neck cancer, look for a second primary, or find an unknown primary (sometimes with transoral robotic tonsil or tongue-base resection). Supine, neck flexed and head extended on a headrest, teeth guarded. Bleeding usually minor (epinephrine pledgets, cautery). The surgeon may want to see the larynx before intubation or relaxation.",
    preop:
      "Often elderly smokers and drinkers: coronary disease (up to 4% myocardial ischemia from endoscopy reflexes), COPD (treat wheeze first), alcohol withdrawal to control before surgery, malnutrition with low potassium and magnesium (correct), anemia or coagulopathy; ECG, CXR, CBC, electrolytes, BUN, creatinine, LFTs and coagulation as indicated. Airway: stridor at rest suggests 4.5 mm or less of lumen (narrowing can be severe without it); hoarseness from mediastinal disease means recurrent laryngeal involvement. Document loose or damaged teeth and warn about dental injury. Glycopyrrolate 0.2 mg IV if the surgeon wants a dry field; minimal sedation in the elderly and none with upper airway obstruction; aprepitant 40–80 mg PO for severe PONV history.",
    room: "Standard monitors (arterial line if bleeding risk is high); one 20 G IV (two 14–16 G for a GI bleeder, with 2 units crossmatched in the room); balanced salt 2–3 mL/kg/h. Shared airway: table turned 90–180° away, so tape the tube well. Backup plan agreed with the surgeon: video laryngoscope, bougie, tubes of several sizes, rigid bronchoscope and tracheostomy set; high-flow nasal oxygen (THRIVE) for expected difficulty.",
    airway:
      "General endotracheal anesthesia; propofol 1–2 mg/kg. Floppy supraglottic tumors (papillomas, epiglottic cancer, large polyps) can obstruct completely after induction: agree the plan, consider awake techniques, and have the surgeon present for rigid bronchoscopy or a surgical airway. A tube of 6 mm or less for work inside the airway (less edema afterward); a 7.5–8.0 mm tube if a flexible bronchoscope must pass through it, changed for a smaller one in a long case; moved to the left corner and taped to the lower jaw for esophagoscopy. Rapid sequence if there is active reflux, obstruction or bleeding (cricoid pressure does not help above the cricoid).",
    maintenance:
      "TIVA is common (propofol 80–180 mcg/kg/min with remifentanil 0.1–0.25 mcg/kg/min), especially with rigid bronchoscopy, jet ventilation or intermittent apnea; desflurane or sevoflurane (sevoflurane with heart disease) when a tube stays in. Short-acting opioids suit these stimulating but nearly painless cases (fentanyl 1–2 mcg/kg at most); esmolol or small opioid boluses for breakthrough hypertension and tachycardia. Full relaxation is routine (vocal cords must be still); monitor at the orbicularis oculi, which recovers like the larynx; coordinate doses with the surgeon to avoid prolonged block (or succinylcholine infusion 2–6 mg/min, total under 4–6 mg/kg).",
    positioning:
      "Shoulder roll and neck extended; table turned 90° or 180° away; pad pressure points and tape the eyes; keep the Mayo stand bar that holds the suspension laryngoscope off the shoulder.",
    concerns:
      "Loss of airway, dysrhythmias with hypercapnia, airway perforation, pneumothorax, dental and eye injury from instruments, bleeding after biopsy, esophageal perforation (painful swallowing, fever, tachycardia, neck, chest or back pain).",
    postop:
      "Full return of airway reflexes before extubation; a smooth emergence protects the vocal cords (some surgeons ask for deep extubation). Postoperative airway compromise is more common than in general surgery: T3 lesions and laryngeal biopsy raise the risk of reintubation in PACU, and Nd:YAG laser can cause delayed edema. Check teeth and tell the surgeon of any damage. Fentanyl 25–50 mcg as needed; PONV protocol; CXR if pneumothorax, hemothorax or mediastinal air is possible.",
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
    procedure:
      "Suspension laryngoscopy with the microscope for vocal fold lesions (papilloma, cysts, polyps, selected cancers) using cold instruments or laser (CO₂ for precise superficial vaporization; Nd:YAG for coagulating deeper tumors, also through a bronchoscope). Can take several hours. Needs a still patient with immobile cords.",
    preop:
      "Often elderly smokers and drinkers: coronary disease (up to 4% myocardial ischemia from endoscopy reflexes), COPD (treat wheeze first), alcohol withdrawal to control before surgery, malnutrition with low potassium and magnesium (correct), anemia or coagulopathy; ECG, CXR, CBC, electrolytes, BUN, creatinine, LFTs and coagulation as indicated. Airway: stridor at rest suggests 4.5 mm or less of lumen (narrowing can be severe without it); hoarseness from mediastinal disease means recurrent laryngeal involvement. Document loose or damaged teeth and warn about dental injury. Glycopyrrolate 0.2 mg IV if the surgeon wants a dry field; minimal sedation in the elderly and none with upper airway obstruction; aprepitant 40–80 mg PO for severe PONV history. Severe lung disease may rule out jet ventilation or intermittent apnea.",
    room: "Standard monitors (arterial line if bleeding risk is high); one 20 G IV (two 14–16 G for a GI bleeder, with 2 units crossmatched in the room); balanced salt 2–3 mL/kg/h. Shared airway: table turned 90–180° away, so tape the tube well. Backup plan agreed with the surgeon: video laryngoscope, bougie, tubes of several sizes, rigid bronchoscope and tracheostomy set; high-flow nasal oxygen (THRIVE) for expected difficulty. Laser-safe tubes (5.0 mm or smaller), saline with methylene blue for the cuff, eye protection for patient and staff, jet ventilator.",
    airway:
      "General anesthesia with full relaxation. Options: a cuffed 5.0 mm microlaryngeal tube (blocks the posterior glottis); a laser-resistant tube placed deep with a dyed-saline cuff; intermittent apnea (hyperventilate, extubate for 1–5 min of laser, reintubate; more trauma and edema); manual low-frequency or automated high-frequency jet ventilation through the laryngoscope or a subglottic catheter for posterior glottic and subglottic lesions; or high-flow nasal oxygen (THRIVE) alone for short cases. Jet: align with the trachea, let the chest fall fully between breaths, time breaths between laser shots.",
    maintenance:
      "TIVA is common (propofol 80–180 mcg/kg/min with remifentanil 0.1–0.25 mcg/kg/min), especially with rigid bronchoscopy, jet ventilation or intermittent apnea; desflurane or sevoflurane (sevoflurane with heart disease) when a tube stays in. Short-acting opioids suit these stimulating but nearly painless cases (fentanyl 1–2 mcg/kg at most); esmolol or small opioid boluses for breakthrough hypertension and tachycardia. Full relaxation is routine (vocal cords must be still); monitor at the orbicularis oculi, which recovers like the larynx; coordinate doses with the surgeon to avoid prolonged block (or succinylcholine infusion 2–6 mg/min, total under 4–6 mg/kg). Laser: lowest FiO₂ that keeps saturation (0.3 or less, diluted with air, nitrogen or helium), no N₂O. Hypoxemia and hypercapnia are hard to avoid with jet ventilation or apnea.",
    positioning:
      "Shoulder roll and neck extended; table turned 90° or 180° away; pad pressure points and tape the eyes; keep the Mayo stand bar that holds the suspension laryngoscope off the shoulder. Protect the eyes with tape and wet gauze; staff wear laser goggles and, for papilloma, masks against viral spread.",
    concerns:
      "Airway fire: at once disconnect the circuit, pull the tube, pour saline, remove burning material, then mask with 100% O₂, consider reintubation, bronchoscope to assess damage and find fragments, keep the tube, humidify gases, ICU. Jet ventilation: barotrauma, pneumothorax, gastric distension. Laser or mechanical perforation (bronchospasm, hemorrhage).",
    postop:
      "Full return of airway reflexes before extubation; a smooth emergence protects the vocal cords (some surgeons ask for deep extubation). Postoperative airway compromise is more common than in general surgery: T3 lesions and laryngeal biopsy raise the risk of reintubation in PACU, and Nd:YAG laser can cause delayed edema. Check teeth and tell the surgeon of any damage. Fentanyl 25–50 mcg as needed; PONV protocol; CXR if pneumothorax, hemothorax or mediastinal air is possible. Decompress the stomach after jet ventilation.",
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
    procedure:
      "A rigid bronchoscope passed through the cords to inspect the carina, main and segmental bronchi and to remove foreign bodies, tumors or stents through its large channel; flexible bronchoscopy (more common) through a large tube, a Patil-Syracuse mask or without a tube. Supine, head raised and neck extended at the upper cervical level; bite block for flexible scopes.",
    preop:
      "Often elderly smokers and drinkers: coronary disease (up to 4% myocardial ischemia from endoscopy reflexes), COPD (treat wheeze first), alcohol withdrawal to control before surgery, malnutrition with low potassium and magnesium (correct), anemia or coagulopathy; ECG, CXR, CBC, electrolytes, BUN, creatinine, LFTs and coagulation as indicated. Airway: stridor at rest suggests 4.5 mm or less of lumen (narrowing can be severe without it); hoarseness from mediastinal disease means recurrent laryngeal involvement. Document loose or damaged teeth and warn about dental injury. Glycopyrrolate 0.2 mg IV if the surgeon wants a dry field; minimal sedation in the elderly and none with upper airway obstruction; aprepitant 40–80 mg PO for severe PONV history.",
    room: "Standard monitors (arterial line if bleeding risk is high); one 20 G IV (two 14–16 G for a GI bleeder, with 2 units crossmatched in the room); balanced salt 2–3 mL/kg/h. Shared airway: table turned 90–180° away, so tape the tube well. Backup plan agreed with the surgeon: video laryngoscope, bougie, tubes of several sizes, rigid bronchoscope and tracheostomy set; high-flow nasal oxygen (THRIVE) for expected difficulty. Racine side-port adapter, rigid scopes of several sizes, 4% lidocaine for laryngotracheal spray.",
    airway:
      "Induce, hyperventilate by mask with FiO₂ 1.0, relax, and hand over without a tube. A quick laryngoscopy to spray 3–4 mL of 4% lidocaine on larynx and trachea blunts the response (avoid with tongue-base tumors, heavy secretions or bleeding). Flexible bronchoscopy: a 7.5–8.0 mm tube taped midline, or a Patil-Syracuse mask with a Williams airway, then a 6.0 mm tube for the rest of the case.",
    maintenance:
      "TIVA is common (propofol 80–180 mcg/kg/min with remifentanil 0.1–0.25 mcg/kg/min), especially with rigid bronchoscopy, jet ventilation or intermittent apnea; desflurane or sevoflurane (sevoflurane with heart disease) when a tube stays in. Short-acting opioids suit these stimulating but nearly painless cases (fentanyl 1–2 mcg/kg at most); esmolol or small opioid boluses for breakthrough hypertension and tachycardia. Full relaxation is routine (vocal cords must be still); monitor at the orbicularis oculi, which recovers like the larynx; coordinate doses with the surgeon to avoid prolonged block (or succinylcholine infusion 2–6 mg/min, total under 4–6 mg/kg). Connect the bronchoscope to the circuit through the side port and ventilate by hand with high flows (large leak); when it is in a mainstem bronchus, lower pressures and allow full exhalation (barotrauma). Mask with 100% O₂ to restore oxygenation and normocapnia before intubating afterwards.",
    positioning:
      "Shoulder roll and neck extended; table turned 90° or 180° away; pad pressure points and tape the eyes; keep the Mayo stand bar that holds the suspension laryngoscope off the shoulder.",
    concerns:
      "Hypoxemia and hypercapnia, barotrauma and pneumothorax (rising airway pressure, falling saturation and BP, absent breath sounds: needle or chest tube, FiO₂ 1.0), airway perforation and bleeding, dental injury; document that teeth were checked after laryngoscopy.",
    postop:
      "Full return of airway reflexes before extubation; a smooth emergence protects the vocal cords (some surgeons ask for deep extubation). Postoperative airway compromise is more common than in general surgery: T3 lesions and laryngeal biopsy raise the risk of reintubation in PACU, and Nd:YAG laser can cause delayed edema. Check teeth and tell the surgeon of any damage. Fentanyl 25–50 mcg as needed; PONV protocol; CXR if pneumothorax, hemothorax or mediastinal air is possible.",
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
    procedure:
      "The esophagoscope is passed behind the arytenoids, through the cricopharyngeus and down to the gastroesophageal junction with the lumen always in view (perforation risk), for biopsy, foreign body removal or gastrostomy; flexible esophagoscopy is now far more common. Supine, head raised and neck extended at the upper cervical level.",
    preop:
      "Often elderly smokers and drinkers: coronary disease (up to 4% myocardial ischemia from endoscopy reflexes), COPD (treat wheeze first), alcohol withdrawal to control before surgery, malnutrition with low potassium and magnesium (correct), anemia or coagulopathy; ECG, CXR, CBC, electrolytes, BUN, creatinine, LFTs and coagulation as indicated. Airway: stridor at rest suggests 4.5 mm or less of lumen (narrowing can be severe without it); hoarseness from mediastinal disease means recurrent laryngeal involvement. Document loose or damaged teeth and warn about dental injury. Glycopyrrolate 0.2 mg IV if the surgeon wants a dry field; minimal sedation in the elderly and none with upper airway obstruction; aprepitant 40–80 mg PO for severe PONV history. Obstructing esophageal lesions, a Zenker diverticulum, active GI bleeding or a swallowed foreign body raise aspiration risk; check volume status with orthostatic BP in patients who cannot eat.",
    room: "Standard monitors (arterial line if bleeding risk is high); one 20 G IV (two 14–16 G for a GI bleeder, with 2 units crossmatched in the room); balanced salt 2–3 mL/kg/h. Shared airway: table turned 90–180° away, so tape the tube well. Backup plan agreed with the surgeon: video laryngoscope, bougie, tubes of several sizes, rigid bronchoscope and tracheostomy set; high-flow nasal oxygen (THRIVE) for expected difficulty.",
    airway:
      "General endotracheal anesthesia. Rapid sequence with cricoid pressure if reflux is active (cricoid pressure does little for a pouch above the cricoid). Reinforced tube (a rigid scope can compress it), or a 6.0 mm tube, moved to the left corner of the mouth and taped to the lower jaw because the mouth must open fully.",
    maintenance:
      "TIVA is common (propofol 80–180 mcg/kg/min with remifentanil 0.1–0.25 mcg/kg/min), especially with rigid bronchoscopy, jet ventilation or intermittent apnea; desflurane or sevoflurane (sevoflurane with heart disease) when a tube stays in. Short-acting opioids suit these stimulating but nearly painless cases (fentanyl 1–2 mcg/kg at most); esmolol or small opioid boluses for breakthrough hypertension and tachycardia. Full relaxation is routine (vocal cords must be still); monitor at the orbicularis oculi, which recovers like the larynx; coordinate doses with the surgeon to avoid prolonged block (or succinylcholine infusion 2–6 mg/min, total under 4–6 mg/kg).",
    positioning:
      "Shoulder roll and neck extended; table turned 90° or 180° away; pad pressure points and tape the eyes; keep the Mayo stand bar that holds the suspension laryngoscope off the shoulder.",
    concerns:
      "Aspiration; esophageal perforation with pneumothorax, pneumomediastinum or hemothorax presenting as hypotension and collapse; bleeding (GI bleeder: two large IVs, blood in the room); dental injury.",
    postop:
      "Full return of airway reflexes before extubation; a smooth emergence protects the vocal cords (some surgeons ask for deep extubation). Postoperative airway compromise is more common than in general surgery: T3 lesions and laryngeal biopsy raise the risk of reintubation in PACU, and Nd:YAG laser can cause delayed edema. Check teeth and tell the surgeon of any damage. Fentanyl 25–50 mcg as needed; PONV protocol; CXR if pneumothorax, hemothorax or mediastinal air is possible. Painful swallowing, fever, tachycardia or neck, chest or back pain suggests perforation.",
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
    procedure:
      "Short transverse or vertical incision 1–2 cm below the cricoid, strap muscles retracted, thyroid isthmus divided if needed, and in adults an inferiorly based flap of the 2nd or 3rd ring sewn to the skin (children: vertical incision with stay sutures); the tube is sutured and tied (no ties around a microvascular free flap). For expected postoperative edema, inability to protect the airway, impending obstruction, prolonged ventilation or cervical cord injury, rarely bilateral cord palsy. 3–20 min; minimal blood loss. Bleeding and cellulitis under 5%, tracheal stenosis under 1%.",
    preop:
      "Three groups: ICU patients already intubated (often on PEEP, which must continue during transport; some after cardiac surgery on inotropes with full monitoring); scheduled tracheostomy as part of larger surgery (careful airway assessment: direct laryngoscopy, awake fiberoptic intubation or tracheostomy under local); and impending or complete upper airway obstruction (Ludwig angina, retropharyngeal abscess). Most are debilitated with heart, lung, neurologic and metabolic disease; look for recurrent aspiration; document neurologic deficits; CBC and coagulation (anemia, coagulopathy). No premedication when critically ill or obstructed. Discuss superficial cervical plexus blocks with the surgeon; acetaminophen 500–1000 mg PO, aprepitant 40–80 mg PO for severe PONV history.",
    room: "Standard monitors (no ECG pads in the prepped area; invasive monitoring as the patient needs). One 18 G IV; balanced salt 2–3 mL/kg/h. Cuffed tube, sterile gas-sampling line, spare tubes and a sterile circuit for the stoma, rigid bronchoscope, airway exchange catheter, high-flow nasal oxygen.",
    airway:
      "Already intubated: turn ICU sedation into anesthesia with a carefully titrated volatile. Not intubated and no airway problem: standard IV induction. Expected difficulty or significant compromise: awake fiberoptic intubation or tracheostomy under local anesthesia. Be ready for a failed intubation with the surgeon scrubbed for a surgical airway; high-flow nasal oxygen during attempts and even during conversion to a surgical airway prolongs the safe apnea time.",
    maintenance:
      "Standard maintenance with full relaxation. FiO₂ 1.0 is usually needed before the tracheostomy tube goes in, which with cautery can start a fire: keep the cuff up so oxygen does not leak into the wound. Advance the tube toward the carina before the trachea is opened (cuff out of the surgeon's way); when the trachea is open above the cuff, pull the tube back slowly under the surgeon's view without removing it. Once the tracheostomy tube is in: suction, connect, confirm the ETCO₂ trace and inflation pressures, then remove the oral tube.",
    positioning:
      "Supine with a shoulder roll and the neck extended, which can pull the cuff up toward the incision: check depth and tape firmly. Pad pressure points and protect the eyes.",
    concerns:
      "False passage or tracheal disruption (no CO₂, high airway pressure, absent breath sounds): reinsert the oral tube from above; a rigid bronchoscope, or a large IV catheter into the trachea below the stoma for jet ventilation, if reintubation fails; an airway exchange catheter through the tube before insertion in high-risk patients. Fragile mucosa (edema, prolonged intubation, steroids) raises the risk. Airway fire: disconnect, saline, ventilate with room air by self-inflating bag, usually leave the tube. Pneumothorax, pneumomediastinum, bleeding, aspiration of blood.",
    postop:
      "ICU patients stay ventilated. Suction the tube and humidify the oxygen; opioid sedation limits the reaction to suctioning; do not remove the tube for 5–7 days until a tract forms. Blocked tube (secretions, plug, blood, mainstem or wall position) or displacement: reintubate orally or through the stoma. CXR for tube position and air leaks. Wound infiltration or superficial cervical plexus block (repeat if over 4 h), acetaminophen, opioid PCA; dexamethasone and ondansetron.",
    sources: ["jaffe6-3.0"],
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
    procedure:
      "Vertical midline incision and stab through the cricothyroid membrane, a rush of air if the patient breathes, and a small tube placed; 30 s to 2 min with only a scalpel. Convert to a formal tracheostomy as soon as convenient to reduce subglottic stenosis and cricoid chondritis. Mortality under 1%.",
    preop:
      "Usually trauma or a failed airway with impending or complete obstruction (Ludwig angina, retropharyngeal abscess, epiglottitis); there is rarely time for more than calling for help and the surgical team. In a life-threatening emergency a surgical airway may be the first choice rather than repeated intubation attempts.",
    room: "A scalpel is all that is needed at first, then a small tube; suction; keep oxygenating from above, with high-flow nasal oxygen during the conversion from failed intubation to a surgical airway; confirm the ETCO₂ trace once the tube is in.",
    airway:
      "The fastest airway in an outright emergency when intubation is not an option. Keep oxygenating from above throughout; high-flow nasal oxygen during the attempt prolongs the safe apnea time. Supine with the head extended.",
    maintenance:
      "Once the small tube is in, ventilate, confirm the ETCO₂ trace and inflation pressures, and secure it; then arrange conversion to a tracheostomy as soon as convenient (less subglottic stenosis and cricoid chondritis).",
    positioning:
      "Supine with the head extended (as for tracheostomy), with a shoulder roll if there is time; pad pressure points and protect the eyes once the airway is secure.",
    concerns:
      "Bleeding, false passage and pneumothorax (as for tracheostomy); subglottic stenosis and cricoid chondritis if it is not converted to a tracheostomy.",
    postop:
      "Convert to a tracheostomy as soon as convenient; warm humidification and suctioning; watch for bleeding and dislodgement; CXR.",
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
    procedure:
      "Securing the airway in acute epiglottitis (Haemophilus influenzae type B, streptococci, staphylococci, pneumococci, unusual organisms in the immunocompromised); since the vaccine, more common in adults (mostly men) than in children aged 3–5. Total obstruction can occur suddenly and without warning. The patient stays intubated for 24–48 h.",
    preop:
      "Sore throat, painful swallowing, fever, breathing difficulty and drooling; the patient sits up, with a muffled voice, hoarseness and retractions; children can look toxic. Stridor means high risk of obstruction. Treat quickly rather than spend time on investigations (obstruction in the x-ray suite can be disastrous); blood draws before the airway is secure may be unwise; leukocytosis is usual. No premedication.",
    room: "Experienced anesthesiologist and an ENT surgeon ready for emergency tracheostomy; tubes of several sizes; IV 18–20 G in adults, 22–26 G in children placed after induction; balanced salt 3–5 mL/kg/h in adults, 1.5 mL/kg/h in children (fever and dehydration raise needs).",
    airway:
      "Imminent or actual obstruction: intubate at once. Adults with mild to moderate symptoms: intubation is debated, but 18% go on to complete obstruction, so watch closely if it is deferred. Children: never try to see the epiglottis or do anything upsetting before anesthesia; no IM injections. Inhalational induction with sevoflurane in 100% O₂ in the sitting position, early CPAP to hold the airway open; induction can be slow and intubation very difficult. Atropine 0.02 mg/kg IV in a child if a line is already in. In adults, indirect or fiberoptic laryngoscopy beforehand is suggested by some but controversial.",
    maintenance:
      "Standard maintenance once intubated. Keep the tube secure and gases humidified: crusting from poor humidification can block the tube, and accidental extubation can be fatal.",
    positioning:
      "Sitting up for the inhalational induction (patients usually present sitting upright), then supine once intubated; pad pressure points and protect the eyes.",
    concerns:
      "Sudden total obstruction; vagal reflexes when the inflamed epiglottis is handled; short-lived postobstructive pulmonary edema after the obstruction is relieved (positive-pressure ventilation).",
    postop:
      "Stays intubated 24–48 h, sedated and restrained against accidental extubation; tube blockage from crusting if gases are not humidified, and accidental extubation, can both be fatal. Opioid PCA as needed.",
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
    procedure:
      "Open: left neck incision, cricopharyngeal myotomy and resection of the pouch (or myotomy alone for spasm), drain, ± nasogastric tube; 1–2 h. Endoscopic diverticulotomy: a diverticuloscope through the mouth and the common wall divided with a stapler or CO₂ laser; 30 min–1 h. Blood loss under 25 mL. Cefazolin 2 g with metronidazole 500 mg, or clindamycin 600 mg. Fistula, perforation and hematoma under 5%; vocal cord palsy after the open approach.",
    preop:
      "Usually 60–90, with dysphagia, regurgitation of undigested food, cough, weight loss and sometimes aspiration pneumonia; reflux is common. Correct nutrition and electrolytes; minimal sedative premedication. Anesthetic considerations follow the endoscopy section (see the panendoscopy and microlaryngoscopy setups).",
    room: "Standard monitors; one 20 G IV; balanced salt 2–3 mL/kg/h. Reinforced (anode) or laser tube; suction ready at induction.",
    airway:
      "General endotracheal anesthesia with relaxation. Aspiration precautions at induction and emergence: consider awake intubation in severely symptomatic patients; rapid sequence with cricoid pressure if reflux is active, knowing the pouch lies above the cricoid so pressure does little. Fentanyl may be used here more than in other endoscopies (more pain); propofol 1–2 mg/kg.",
    maintenance:
      "Standard maintenance or TIVA with full relaxation. Endoscopic CO₂ laser: FiO₂ under 0.3 and no N₂O, laser-safe tube with dyed-saline cuff.",
    positioning:
      "Supine, head extended, table turned 90° for the open approach; pad pressure points and protect the eyes.",
    concerns:
      "Aspiration of pouch contents at induction and emergence; esophageal perforation (painful swallowing, fever, tachycardia, chest or back pain); airway fire with laser.",
    postop:
      "Extubate awake with full reflexes; reflux precautions; nasogastric feeding for some days after the open repair; watch for fistula, hematoma and perforation. Fentanyl 25–50 mcg as needed; PONV protocol.",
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
    procedure:
      "Type I (medialization) thyroplasty: a window cut in the thyroid ala and a silicone implant sized while the patient speaks, sometimes with a nasal flexible scope to watch the cords; about 2 h, blood loss under 10 mL. Arytenoid adduction (a suture around the muscular process) for a persistent posterior gap; 10–20 mL. Injection laryngoplasty (dermis, fat, Gelfoam, calcium hydroxylapatite) percutaneously in clinic under topical lidocaine 2% with phenylephrine, or through a suspended laryngoscope under GA with slight overcorrection; about 30 min. Cefazolin 2 g. Revision 10–20%; airway obstruction needing tracheostomy 1%.",
    preop:
      "For unilateral vocal cord paralysis or bowing (recurrent laryngeal nerve injury, cancer, trauma, idiopathic); usually no airway problem, but elderly patients may have advanced cerebrovascular, cardiac or lung disease (ECG). Aspiration from glottic incompetence is uncommon except with paralysis of central origin. Midazolam premedication can often be reduced or avoided. Discuss superficial cervical plexus blocks; acetaminophen 500–1000 mg PO; aprepitant 40–80 mg PO for severe PONV history. Explain that the face will be partly covered with towels (claustrophobia).",
    room: "Standard monitors (an arterial line is usually unnecessary even with heart disease). One 20 G IV; LR 2 mL/kg/h. 5.0 mm microlaryngeal tube, jet ventilation set-up and high-flow nasal oxygen for injection cases.",
    airway:
      "Thyroplasty: usually MAC, or GA with an LMA and a flexible scope through it to watch the cords in real time. Arytenoid adduction and injection laryngoplasty: GETA with a 5.0 mm microlaryngeal tube, full relaxation, and a quick return of reflexes; jet ventilation, apneic technique or high-flow nasal oxygen alone for short injections in selected patients. After a previous medialization, intubate gently without a stylet and with a small tube (6 mm or less): a laceration can expose or dislodge the implant.",
    maintenance:
      "MAC for thyroplasty: still during local infiltration, deep for the approach to the cartilage, light and cooperative for implant placement (no straining or coughing), deep again to close. Fentanyl 1–2 mcg/kg with a propofol infusion, or midazolam with remifentanil 0.05–0.1 mcg/kg/min (higher risks respiratory depression); IV opioid may be needed when the cartilage is handled. TIVA is preferred for GA cases.",
    positioning:
      "Supine; table may be turned 90–180°; pad pressure points and protect the eyes; face partly covered by towels.",
    concerns:
      "Overmedialization causing stridor and dyspnea (quickly corrected by the surgeon); transient dyspnea or laryngospasm; coughing with stimulation.",
    postop:
      "Wound hematoma, airway obstruction, stridor, implant extrusion. Dexamethasone IV for 24 h, racemic epinephrine and cool mist as needed; fentanyl 25–50 mcg boluses; multimodal analgesia; PONV protocol.",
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
    procedure:
      "Removal of cervical lymph node levels 1–5 (radical: also internal jugular, sternocleidomastoid and accessory nerve; modified radical: preserves at least the accessory nerve) for node-positive disease, or selective dissection (supraomohyoid levels 1–3, lateral levels 2–4) for staging. Radical or modified 2–4 h, selective about 1.5 h; blood loss 50–150 mL. Cefazolin 2 g IV (+ metronidazole 500 mg if the mouth or pharynx is opened) or clindamycin 600 mg. Chyle leak under 2% with level 4; hematoma under 4%; unexpected nerve injury under 1%; shoulder pain about 20%; bilateral dissection can cause laryngeal edema.",
    preop:
      "Usually older men who smoke and drink, with COPD and chronic bronchitis (CXR; ABG with advanced COPD, CO₂ retention or home oxygen; flow-volume loops with partial obstruction) and heart disease (ECG; carotid ultrasound or stress testing if indicated; document bruits and cerebrovascular symptoms). Control hypertension first, especially before radical neck dissection and flap reconstruction. Poor nutrition: stabilize weight; LFTs, albumin, electrolytes, BUN, creatinine, CBC and coagulation. Airway may be difficult (limited neck movement and mouth opening, distorted, fixed or irradiated tissue, previous surgery): review indirect laryngoscopy and CT with the surgeon; emergency tracheostomy can be very hard. No premedication with partial obstruction. Acetaminophen 500–1000 mg PO; aprepitant 40–80 mg PO for severe PONV history.",
    room: "Standard monitors; arterial line for severe heart, lung or renal disease, cerebrovascular symptoms, tumor near the carotid, or long cases with free flaps; CVP and Foley for severe malnutrition, COPD, renal insufficiency or free flaps. One 16–18 G IV; balanced salt 5–7 mL/kg/h; fluid warmer. Humidify with low fresh gas flows rather than an in-circuit humidifier.",
    airway:
      "General endotracheal anesthesia (cervical plexus blocks or cervical epidural are described but rarely used; a flexible LMA is not recommended for major cancer neck surgery). Induction depends on any airway compromise: asleep with spontaneous breathing, awake fiberoptic intubation, or tracheostomy first. With an uncompromised airway, potent opioids are fine; reduce the hypnotic for age, illness and low albumin.",
    maintenance:
      "Moderate controlled hypotension (SBP under 100, MAP 60–70 mm Hg, unless contraindicated by heart, carotid or kidney disease) and aggressive treatment of hypertension, which can blow a clot off a flap vessel or ligature; remifentanil or esmolol 0.5–1 mg/kg then 100–300 mcg/kg/min help. Avoid relaxation while the surgeon finds nerves (marginal mandibular, accessory). Carotid sinus or vagal stimulation: bradycardia and hypotension (stop surgery, local to the carotid sinus, atropine). Right radical neck dissection can prolong QT, rarely to ventricular arrhythmia. Venous air embolism through open neck veins (falling ETCO₂, rising ETN₂, hypotension, mill-wheel murmur): tell the surgeon to compress and flood the field, left side down and head down, aspirate the CVP, FiO₂ 1.0, support the circulation; the surgeon can aspirate large bubbles from the internal jugular.",
    positioning:
      "Supine, head elevated about 30°, extended and turned to the opposite side; table turned 90–180°; secure the tube and connections for head turning; avoid overrotating the neck (brachial plexus stretch); pad pressure points and protect the eyes.",
    concerns:
      "Vagal and carotid sinus reflexes, long QT after right radical dissection, venous air embolism, sudden bleeding from the internal jugular vein or carotid (surgically controlled), tracheostomy during the case.",
    postop:
      "Smooth emergence is essential: coughing or straining causes bleeding and swelling. If the airway was compromised and no tracheostomy was done, consider staged extubation over an airway exchange catheter. Waking the patient in the OR can exclude an intraoperative stroke. Labetalol before waking can prevent rebound hypertension; up to 10% develop sustained hypertension from carotid sinus denervation (treat aggressively: stroke risk). Watch for nerve injury (facial droop, vocal cord dysfunction, phrenic palsy), pneumothorax after low neck dissection, and agitation from hypoxemia or hematoma (loosen dressings, evacuate the hematoma, reintubate, FiO₂ 1.0). Dexamethasone and ondansetron; wound infiltration, IV acetaminophen, PCA. CXR and ECG.",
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
    procedure:
      "Part of the mandible (marginal or segmental), often with floor of mouth and tongue, usually with a modified radical neck dissection, for advanced squamous cancer, osteoradionecrosis or other tumors; segmental defects are rebuilt with an osteocutaneous free flap (fibula or radial forearm). Usually needs a tracheostomy. 3–6 h, plus 3–4 h for the flap with a second team and site; blood loss 150–400 mL. Ampicillin or cefazolin 2 g (± metronidazole 500 mg) or clindamycin 600 mg. Infection or fistula under 10%, pneumonia under 3%, flap failure under 5%.",
    preop:
      "Usually older men who smoke and drink, with COPD and chronic bronchitis (CXR; ABG with advanced COPD, CO₂ retention or home oxygen; flow-volume loops with partial obstruction) and heart disease (ECG; carotid ultrasound or stress testing if indicated; document bruits and cerebrovascular symptoms). Control hypertension first, especially before radical neck dissection and flap reconstruction. Poor nutrition: stabilize weight; LFTs, albumin, electrolytes, BUN, creatinine, CBC and coagulation. Airway may be difficult (limited neck movement and mouth opening, distorted, fixed or irradiated tissue, previous surgery): review indirect laryngoscopy and CT with the surgeon; emergency tracheostomy can be very hard. No premedication with partial obstruction. Acetaminophen 500–1000 mg PO; aprepitant 40–80 mg PO for severe PONV history.",
    room: "Standard monitors; arterial line for severe heart, lung or renal disease, cerebrovascular symptoms, tumor near the carotid, or long cases with free flaps; CVP and Foley for severe malnutrition, COPD, renal insufficiency or free flaps. One 16–18 G IV; balanced salt 5–7 mL/kg/h; fluid warmer. Humidify with low fresh gas flows rather than an in-circuit humidifier. A second sterile site (arm or leg) is prepared for the flap by a second team.",
    airway:
      "Armored tube first, converted to a tracheostomy during the case (or a tracheostomy at the start); manage a difficult airway as for neck dissection (awake fiberoptic intubation or tracheostomy under local if needed). Tracheostomy ties are left off when they would obstruct venous drainage of a free flap (the tube is sutured).",
    maintenance:
      "Moderate controlled hypotension (SBP under 100, MAP 60–70 mm Hg, unless contraindicated by heart, carotid or kidney disease) and aggressive treatment of hypertension, which can blow a clot off a flap vessel or ligature; remifentanil or esmolol 0.5–1 mg/kg then 100–300 mcg/kg/min help. Avoid relaxation while the surgeon finds nerves (marginal mandibular, accessory). Carotid sinus or vagal stimulation: bradycardia and hypotension (stop surgery, local to the carotid sinus, atropine). Right radical neck dissection can prolong QT, rarely to ventricular arrhythmia. Venous air embolism through open neck veins (falling ETCO₂, rising ETN₂, hypotension, mill-wheel murmur): tell the surgeon to compress and flood the field, left side down and head down, aspirate the CVP, FiO₂ 1.0, support the circulation; the surgeon can aspirate large bubbles from the internal jugular.",
    positioning:
      "Supine, head elevated about 30°, extended and turned to the opposite side; table turned 90–180°; secure the tube and connections for head turning; avoid overrotating the neck (brachial plexus stretch); pad pressure points and protect the eyes. Coordinate arm position and head rotation for a radial forearm flap.",
    concerns:
      "Flap hematoma or failure from hypertension; bleeding; airway loss before the tracheostomy; long anesthesia in patients with COPD and heart disease.",
    postop:
      "Smooth emergence is essential: coughing or straining causes bleeding and swelling. If the airway was compromised and no tracheostomy was done, consider staged extubation over an airway exchange catheter. Waking the patient in the OR can exclude an intraoperative stroke. Labetalol before waking can prevent rebound hypertension; up to 10% develop sustained hypertension from carotid sinus denervation (treat aggressively: stroke risk). Watch for nerve injury (facial droop, vocal cord dysfunction, phrenic palsy), pneumothorax after low neck dissection, and agitation from hypoxemia or hematoma (loosen dressings, evacuate the hematoma, reintubate, FiO₂ 1.0). Dexamethasone and ondansetron; wound infiltration, IV acetaminophen, PCA. CXR and ECG. Monitored bed for flap checks; most have a tracheostomy and are woken or ventilated overnight in ICU.",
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
    procedure:
      "Total laryngectomy through a low transverse incision (apron incision with neck dissection), the trachea sewn to the skin as a permanent stoma, ± tracheoesophageal puncture for a voice prosthesis; partial (vertical, supraglottic, supracricoid with cricohyoidopexy) laryngectomies need a temporary tracheostomy; pharyngolaryngectomy may need a pectoralis or free flap, jejunal flap or gastric pull-up. 2–4 h (4–8 h with neck dissection, 8+ h for pharyngolaryngectomy); blood loss 50–150 mL (up to 250 mL with neck dissection). Cefazolin 2 g with metronidazole 500 mg, or clindamycin 600 mg. Fistula 5% (15–20% after radiation).",
    preop:
      "Usually older men who smoke and drink, with COPD and chronic bronchitis (CXR; ABG with advanced COPD, CO₂ retention or home oxygen; flow-volume loops with partial obstruction) and heart disease (ECG; carotid ultrasound or stress testing if indicated; document bruits and cerebrovascular symptoms). Control hypertension first, especially before radical neck dissection and flap reconstruction. Poor nutrition: stabilize weight; LFTs, albumin, electrolytes, BUN, creatinine, CBC and coagulation. Airway may be difficult (limited neck movement and mouth opening, distorted, fixed or irradiated tissue, previous surgery): review indirect laryngoscopy and CT with the surgeon; emergency tracheostomy can be very hard. No premedication with partial obstruction. Acetaminophen 500–1000 mg PO; aprepitant 40–80 mg PO for severe PONV history. Severe obstruction (breathlessness, night symptoms, sleeping upright, accessory muscles at rest) predicts difficult ventilation and intubation; severe stridor can bring baseline hypoxemia from narrowing and retained secretions.",
    room: "Standard monitors; arterial line for severe heart, lung or renal disease, cerebrovascular symptoms, tumor near the carotid, or long cases with free flaps; CVP and Foley for severe malnutrition, COPD, renal insufficiency or free flaps. One 16–18 G IV; balanced salt 5–7 mL/kg/h; fluid warmer. Humidify with low fresh gas flows rather than an in-circuit humidifier. Sterile reinforced tubes (6.0–7.0 mm) and a sterile circuit for the stoma; rigid bronchoscope; high-flow nasal oxygen.",
    airway:
      "Slow-growing tumors can narrow the airway to about 3 mm with few symptoms, then fail suddenly: a preoperative endoscopic airway examination is advised for every ENT patient with obstruction symptoms. No method is fail-safe; plan with the surgeon present for rigid bronchoscopy or tracheostomy, and use high-flow nasal oxygen during attempts. No stridor and a normal exam: standard induction with video laryngoscopy (or combined video and flexible scope). Moderate stridor with an intubatable lesion: awake flexible scope intubation, or inhalational induction for lesions that will not collapse and can be rescued by mask; deep and stable anesthesia to avoid cough or laryngospasm. Forcing a tube off a scope can fragment the tumor, bleed and obstruct. If two attempts fail, tracheostomy with the patient anesthetized and breathing spontaneously; severe stridor with little chance of intubation: tracheostomy first under local without sedation.",
    maintenance:
      "Moderate controlled hypotension (SBP under 100, MAP 60–70 mm Hg, unless contraindicated by heart, carotid or kidney disease) and aggressive treatment of hypertension, which can blow a clot off a flap vessel or ligature; remifentanil or esmolol 0.5–1 mg/kg then 100–300 mcg/kg/min help. Avoid relaxation while the surgeon finds nerves (marginal mandibular, accessory). Carotid sinus or vagal stimulation: bradycardia and hypotension (stop surgery, local to the carotid sinus, atropine). Right radical neck dissection can prolong QT, rarely to ventricular arrhythmia. Venous air embolism through open neck veins (falling ETCO₂, rising ETN₂, hypotension, mill-wheel murmur): tell the surgeon to compress and flood the field, left side down and head down, aspirate the CVP, FiO₂ 1.0, support the circulation; the surgeon can aspirate large bubbles from the internal jugular. Full relaxation once nerves are not being traced. After the tracheostomy the surgeon places a sterile reinforced 6.0–7.0 mm tube: confirm ETCO₂, equal breath sounds and normal compliance; raise FiO₂ to at least 0.5 because the surgeon works around and sometimes removes it; watch that it does not slip into the right main bronchus.",
    positioning:
      "Supine, head elevated about 30°, extended and turned to the opposite side; table turned 90–180°; secure the tube and connections for head turning; avoid overrotating the neck (brachial plexus stretch); pad pressure points and protect the eyes.",
    concerns:
      "Loss of the airway at induction; tumor bleeding or fragmentation; delicate suture lines (smooth emergence still matters after the tracheostomy); fistula; hematoma.",
    postop:
      "Smooth emergence is essential: coughing or straining causes bleeding and swelling. If the airway was compromised and no tracheostomy was done, consider staged extubation over an airway exchange catheter. Waking the patient in the OR can exclude an intraoperative stroke. Labetalol before waking can prevent rebound hypertension; up to 10% develop sustained hypertension from carotid sinus denervation (treat aggressively: stroke risk). Watch for nerve injury (facial droop, vocal cord dysfunction, phrenic palsy), pneumothorax after low neck dissection, and agitation from hypoxemia or hematoma (loosen dressings, evacuate the hematoma, reintubate, FiO₂ 1.0). Dexamethasone and ondansetron; wound infiltration, IV acetaminophen, PCA. CXR and ECG. A true stoma needs no tube unless there is stomal edema or ventilation; partial laryngectomy patients keep a cuffed tracheostomy tube. Do not dislodge a red rubber feeding catheter in the puncture when suctioning. Admission 5–10 days.",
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
    procedure:
      "Resection of a stenotic tracheal segment (up to 4–5 rings, more with releasing maneuvers) or of the anterior cricoid arch and subglottic scar (cricotracheal), with primary end-to-end anastomosis, usually single stage without a tracheostomy. For stenosis after intubation or tracheostomy, granulomatosis with polyangiitis, idiopathic subglottic stenosis (women 30–60), trauma, tumor or radiation. About 3 h; blood loss 50–100 mL. Cefazolin 2 g with metronidazole 500 mg, or clindamycin 600 mg, vancomycin 1 g or piperacillin-tazobactam 3.375 g. Restenosis 10–15%, vocal cord paralysis 2–5%, dehiscence up to 5%, subcutaneous emphysema 1–2%, mortality 1–2%.",
    preop:
      "ENT patients are often older smokers with coronary disease, hypertension, COPD and renal disease (Jaffe's section introduction); this group also has atherosclerosis, asthma and reflux. Causes: stenosis after prolonged intubation or tracheostomy, granulomatosis with polyangiitis (dyspnea may be its first sign), idiopathic subglottic stenosis in women aged 30–60, trauma, tumor, radiation. Know the preoperative vocal fold motion: with a unilateral palsy the other recurrent nerve must be protected; stenosis involving the vocal folds rules out cricotracheal resection.",
    room: "Major head and neck tray; sterile tubes and a sterile circuit so the surgeon can intubate the distal trachea across the field; an umbilical tape for the tube tip in cricotracheal resection; dilators and a rigid bronchoscope; high-flow nasal oxygen. Jaffe gives no separate anesthetic section for this operation.",
    airway:
      "Induction is simplest through an existing tracheostomy. Otherwise intubation may be difficult because of the stenosis: dilation before intubation is preferred to a fresh tracheostomy (which injures more trachea), but an awake tracheostomy under local at or just below the stenosis may be needed. The section introduction asks for a plan and backup plan with the surgeon (rigid scope, tracheostomy set, fiberoptic or awake intubation) and high-flow nasal oxygen for expected difficulty.",
    maintenance:
      "Shared, open airway: during resection the tube is pulled back into the subglottis; the surgeon may intubate the distal trachea across the field (switch the circuit to that tube), then the oral tube is advanced into the healthy distal segment and the anastomosis is sewn over it. In cricotracheal resection the tube comes up above the glottis; an umbilical tape tied to its tip lets the surgeon guide it back down. Keep the cuff below the suture line.",
    positioning:
      "Supine for a transverse cervical incision; table turned away from the anesthesiologist, so secure the tube and connections; pad pressure points and protect the eyes.",
    concerns:
      "Losing the airway during the open-trachea phase; cuff tension on the suture line if left intubated; bilateral recurrent laryngeal injury (no moving cord: tracheostomy).",
    postop:
      "Most are extubated at the end with as little coughing as possible; if edema is expected, stay intubated 24–48 h with the cuff below the suture line. Endoscopy before leaving the OR to show at least one moving vocal fold, and flexible laryngoscopy afterward (voice is not a reliable guide; bilateral palsy may show only as dyspnea and stridor). ICU for airway compromise and subcutaneous emphysema; temporary nasogastric feeding after laryngeal release.",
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
    procedure:
      "Adenoids curetted first and the nasopharynx packed, then each tonsil dissected off the constrictor with cautery hemostasis, through a McIvor mouth gag in the Rose position; may be combined with palatopharyngoplasty for OSA, or an oncologic oropharyngectomy (transoral robotic, ± level 2–4 neck dissection). 30–60 min; blood loss 25–200 mL (watch suction and irrigation). Oral amoxicillin. Bleeding 4%, delayed bleeding 3.2%, infection 4%; tooth damage rare.",
    preop:
      "Usually young and healthy, often a child's first anesthetic: ask about family anesthetic problems. Snoring or OSA predicts difficult mask ventilation and intubation; chronic hypoxemia can cause pulmonary hypertension and right heart failure; Down syndrome may bring heart disease and, like short-stature syndromes, atlantoaxial instability (avoid neck extension). Postpone elective surgery for an acute URI (purulent secretions, fever) for 7–14 days. Document loose or broken teeth (the gag can dislodge them). Ask about aspirin and easy bleeding; CBC. Sedative premedication is routine except with OSA or obstruction; some surgeons want an antisialagogue. Acetaminophen 500–1000 mg PO; aprepitant 40–80 mg PO for severe PONV history.",
    room: "Standard monitors. One 18 G IV in adults, 20 G in children; balanced salt 2–4 mL/kg/h in adults, and keep hydrating after. 6.0 mm reinforced tube (resists gag compression better than an oral RAE), tubes of other sizes, rubber-tipped suction.",
    airway:
      "Balanced general endotracheal anesthesia with relaxation (exposure, no swallowing). Propofol 2 mg/kg and fentanyl 2–3 mcg/kg suit most patients. If mask ventilation is hard, use an oral rather than a nasal airway (bleeding from large adenoids). Peritonsillar abscess: trismus usually resolves after induction and relaxation; place the blade gently to avoid rupturing the abscess or making large tonsils bleed; no lightwand. Tape the tube to the lower lip in the midline. A flexible LMA is a safe alternative used more outside the United States.",
    maintenance:
      "Gag opening and the dissection are very stimulating: keep anesthesia deep enough, using vasoactive drugs rather than very deep anesthesia for moderate hypotension. Check tube position (chest movement, equal breath sounds, normal peak pressure) before and after each gag placement or move: the tube can kink, block, slip into a bronchus or come out. Keep relaxation until the gag (hooked on the Mayo stand) is removed, since movement can injure the neck. Low-dose remifentanil helps stability and a smooth wake-up; desflurane or sevoflurane for these short cases (isoflurane in children may mean less emergence agitation). Suction the stomach at the end if no throat pack was used; ondansetron 0.1 mg/kg (up to 4 mg) ± dexamethasone 4–12 mg, ± metoclopramide (up to 20 mg).",
    positioning:
      "Rose position: supine, shoulder roll, head extended, surgeon at the head with the table turned 90–180°; pad pressure points and protect the eyes.",
    concerns:
      "Tube obstruction or dislodgement by the gag; bleeding hidden by swallowing into the stomach (watch the suction canister, talk to the surgeon); retained throat pack.",
    postop:
      "Confirm the throat pack is out; suction gently. Extubate smoothly once the patient follows commands; if extubating deep (small children), use the tonsillar position (lateral, head down) until fully awake, which needs enough depth to prevent laryngospasm, does not prevent obstruction, raises wound venous pressure, and is not for routine adult use. Laryngospasm (common in children): 100% O₂, jaw thrust and CPAP, then rapid sequence intubation if it persists. Bleeding tonsil: often slow and swallowed, so hypovolemia can come before visible bleeding (frequent swallowing is a warning); rapid sequence intubation may be hard (blood, edema), with strong suction ready; Hct if blood loss is suspected. Postobstructive pulmonary edema is rare. Adult tonsillectomy hurts: fentanyl in PACU, morphine or hydromorphone if needed; ibuprofen works as well as acetaminophen-opioid combinations; ice water or lidocaine mouth rinse.",
    sources: ["jaffe6-3.0"],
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
    procedure:
      "Resection of a tongue cancer with cautery through a lateral bite block and lip retractor, closed by advancing the tongue or with a radial forearm free flap; with a neck dissection or as part of a composite resection (then a tracheostomy). Nasal intubation helps but is optional; a short course of steroids reduces tongue edema; nasogastric tube for feeding. Partial: 1–3 h, blood loss 50–150 mL; with composite resection 3–8 h, 100–300 mL. Cefazolin 2 g with metronidazole 500 mg.",
    preop:
      "(Jaffe refers to the neck dissection assessment.) Usually older men who smoke and drink, with COPD and heart disease (ECG; CXR; ABG with advanced COPD), poor nutrition (albumin, electrolytes, LFTs, CBC, coagulation) and hypertension to control first. Review indirect laryngoscopy and CT with the surgeon; emergency tracheostomy can be very hard. No premedication with partial obstruction. Glycopyrrolate 0.2 mg IV can dry the field (ask the surgeon); acetaminophen 500–1000 mg PO; aprepitant 40–80 mg PO for severe PONV history. Ask the surgeon whether nasal intubation is wanted (side of tongue versus base of tongue).",
    room: "Standard monitors (arterial line by history). Nasal and oral tubes, fiberoptic scope, video laryngoscope (a blade that sits under the epiglottis, such as the Pentax AWS, suits base-of-tongue disease); tracheostomy set.",
    airway:
      "General endotracheal anesthesia with complete relaxation. Normal airway and a submucosal tumor on the side of the tongue: standard induction. Mobile, fungating base-of-tongue tumors: awake flexible scope intubation may be safer; watch the tube pass the cords (laryngoscope or video) to avoid fragmenting the tumor, seeding the lower airway or bleeding. Large fixed tumors can make conventional intubation impossible: awake nasal fiberoptic intubation.",
    maintenance:
      "Closure is quick: desflurane or sevoflurane, or TIVA. Controlled hypotension is welcome but not required. Local infiltration by the surgeon helps during and after. Base-of-tongue handling can cause vagal bradycardia and hypotension: tell the surgeon, deepen anesthesia, atropine 0.4 mg. If a tracheostomy is part of the plan, manage it as for laryngectomy.",
    positioning:
      "Supine, table turned away; secure the tube for head movement; pad pressure points and protect the eyes.",
    concerns:
      "Airway loss at induction with base-of-tongue tumors; tumor bleeding; postoperative airway edema (may need emergency tracheostomy; intraoperative steroids help); bleeding, infection, aspiration.",
    postop:
      "After long cases, especially base-of-tongue work, judge airway edema before extubation, since reintubation may be impossible; otherwise extubate quickly with full reflexes (smoothly if a skin graft was used, since hematoma ruins grafts). Some stay nasally intubated 24–48 h. Dexamethasone and ondansetron; IV acetaminophen; PCA and local anesthetic infiltration.",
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
    procedure:
      "Robotic resection from the mucosa outward for oropharyngeal and laryngeal cancers (including supraglottic laryngectomy) and multilevel sleep apnea surgery (base-of-tongue reduction, UPPP), with no skin incision and less need for tracheostomy; magnified view and no tremor shorten stays and improve swallowing and speech.",
    preop:
      "(Jaffe refers to the neck dissection assessment.) Usually older men who smoke and drink, with COPD and heart disease (ECG; CXR; ABG with advanced COPD), poor nutrition (albumin, electrolytes, LFTs, CBC, coagulation) and hypertension to control first. Review indirect laryngoscopy and CT with the surgeon; emergency tracheostomy can be very hard. No premedication with partial obstruction. Glycopyrrolate 0.2 mg IV can dry the field (ask the surgeon); acetaminophen 500–1000 mg PO; aprepitant 40–80 mg PO for severe PONV history. Check that the nose is patent for nasotracheal intubation.",
    room: "Standard monitors (arterial line by history), BIS for TIVA. One 18 G IV; balanced salt 3–4 mL/kg/h. 6.0 mm microlaryngeal tube for the nose (laser tube orally or nasally for laser work), 120° curved metal connector to route the circuit over the head; safety goggles for the eyes.",
    airway:
      "IV induction for most. Compromised airway: plan atraumatic intubation with the surgeon (as for laryngectomy). Nasal intubation with a 6.0 mm microlaryngeal tube, sutured to the septum by the surgeon, circuit led over the head by a curved connector. Place it deep enough that head extension or surgical traction cannot pull it back into the larynx: a sudden leak spoils the field and creates a fire risk with laser or cautery, and repeatedly adding cuff air to a tube that has slipped into the glottis can compress the recurrent laryngeal nerve.",
    maintenance:
      "Complete relaxation and a clear field. BIS-guided propofol–remifentanil TIVA (Jaffe's choice), with intermittent fentanyl or sufentanil and IV acetaminophen because pain afterward is moderate; large opioid doses are unnecessary. The room is dark: check lines, circuit and patient position, and coordinate any table move with the surgeon. Vagal bradycardia from base-of-tongue work: tell the surgeon, deepen, atropine 0.4 mg.",
    positioning:
      "Head raised 20–30°, table turned 180°; pad pressure points; goggles protect the eyes from heavy instruments.",
    concerns:
      "Tube displacement into the larynx (leak, fire hazard, nerve injury from overinflation), airway fire with laser or cautery, eye injury, vagal reflexes.",
    postop:
      "Most are extubated after full reversal; staged extubation over an airway exchange catheter after long base-of-tongue, posterior or laryngeal work; leave intubated if the airway is doubtful; tracheostomy rarely. Steroids help against edema. Wound infiltration or superficial cervical plexus block (repeat after 4 h); dexamethasone and ondansetron; PCA.",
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
    procedure:
      "Partial maxillectomy, usually through the mouth (rarely a Weber-Ferguson incision), with power osteotomies and an obturator or free flap; orbital exenteration through eyelash incisions, rebuilt with a pericranial, anterolateral thigh or radial flap; a bifrontal craniotomy is added when tumor reaches the dura and anterior skull base. Maxillectomy 2–4 h, blood loss 100–300 mL; exenteration 1.5–3 h, 25–100 mL. Cefazolin 2 g with metronidazole 500 mg, or clindamycin 600 mg. Bleeding, transient diplopia and infection about 5% each.",
    preop:
      "Usually older men with possible heart and lung disease; nutrition usually fine. Large tumors leave less room for the laryngoscope, though airway compromise is unlikely. Judge whether controlled hypotension is safe (not with advanced cerebrovascular or cardiac disease); ECG. Standard premedication; acetaminophen 500–1000 mg PO; aprepitant 40–80 mg PO for severe PONV history.",
    room: "Standard monitors; arterial line for anterior skull base surgery or significant heart disease. One 16 G IV; balanced salt 5–7 mL/kg/h; blood loss can be sudden and large. Small esophageal temperature probe.",
    airway:
      "Opioid-based induction with any IV agent (lower doses in the elderly and cardiac patients). Oral intubation with a 6.0 mm reinforced tube secured over the chin to leave the mouth to the surgeon; with large, especially right-sided, tumors, laryngoscopy must be gentle to avoid bleeding.",
    maintenance:
      "Long and stimulating: potent opioids help. Controlled hypotension to reduce bleeding: remifentanil or sufentanil infusion with desflurane, plus IV β-blockers if needed; keep the circulating volume up. After the specimen is out, cut the volatile sharply for a fast wake-up. Exenteration near the optic nerve, or trigeminal handling, can cause severe bradycardia (trigeminocardiac reflex). With a craniotomy, manage fluids to avoid brain edema.",
    positioning:
      "Head and back raised 20–30° to reduce bleeding; table turned 90–180°; pad pressure points and protect the other eye.",
    concerns:
      "Sudden hemorrhage over 500 mL with hypotension; venous air embolism from sinus surgery; arrhythmias from stimulation; trigeminocardiac bradycardia; brain edema with a craniotomy.",
    postop:
      "Routinely extubated even after long cases. Suction the stomach (the surgeon removes the throat pack after placing the dental prosthesis); metoclopramide 10–20 mg IV. A packed nose means mouth breathing: suction the mouth carefully; facial washing moves the head and tube, tolerated if opioids are adequate. Extubate smoothly with full reflexes; if hemoptysis follows, cover the mouth with an oxygen mask. Occult bleeding is swallowed (aspiration, hypotension); pneumocephalus if sinuses were opened. Dexamethasone and ondansetron; PCA.",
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
    procedure:
      "Superficial (lateral) parotidectomy removes gland lateral to the facial nerve, found at its trunk or traced back from a distal branch; total parotidectomy for deep or nerve-involving tumors; radical parotidectomy resects the nerve and grafts it (greater auricular or sural nerve, 9-0 sutures, sometimes mastoid drilling), with possible neck dissection or lateral temporal bone resection. Superficial 1.5–4 h, blood loss 25–200 mL; total/radical 4–8 h, 25–400 mL, no sudden large losses. Cefazolin 2 g. Temporary facial weakness 0–50%, permanent under 1%; greater auricular numbness nearly always; Frey syndrome common but clinically noticeable in under 5%.",
    preop:
      "Usually over 40: evaluate coexisting disease. Parotid disease is linked to alcohol use and autoimmune disease (Mikulicz–Sjögren syndrome): ask about both; liver panel and coagulation with heavy drinking. Mouth opening may be limited by gland enlargement or trismus when the masseter is involved. Document any facial nerve deficit before surgery. Malignancy can bring debilitation and anemia (CBC). Standard premedication; discuss superficial cervical plexus blocks; acetaminophen 500–1000 mg PO; aprepitant 40–80 mg PO for severe PONV history.",
    room: "Standard monitors; facial nerve stimulator or monitor. One 18 G IV; balanced salt 3–5 mL/kg/h (blood loss typically about 200 mL or less, little third spacing). Drill and microscope for nerve grafting.",
    airway:
      "General endotracheal anesthesia; a flexible LMA has been used but is not Jaffe's preference (the cuff can distort the neck, and surgery in the submandibular space or mouth can dislodge it). Opioid-based induction with propofol 1–2 mg/kg; secure the tube on the side away from surgery; nasal intubation if the surgeon needs to move the jaw freely (ask beforehand). Avoid relaxation, or agree with the surgeon, because the nerve is monitored.",
    maintenance:
      "Long stable periods with sudden adrenergic surges as dissection reaches deeper planes. Moderate controlled hypotension speeds surgery: remifentanil infusion with sufentanil or fentanyl. Heavy drinkers need more anesthetic. No neuromuscular block, so nerve stimulation works (facial nerve for parotid, marginal mandibular for submandibular).",
    positioning:
      "Supine, head turned slightly to the opposite side; table usually turned 90–180° away from the anesthesiologist; pad pressure points and protect the eyes.",
    concerns:
      "Facial nerve injury; sudden sympathetic responses during deep dissection; tube security with the head turned.",
    postop:
      "Emerge quickly enough for the surgeon to test facial nerve function at once; smooth emergence, and no reaction to the tube at all after a facial nerve repair. Facial paralysis after surgery: tell the surgeons. Wound infiltration or superficial cervical plexus block (repeat after 4 h), IV acetaminophen, PCA; dexamethasone and ondansetron. Admitted to the ward. After nerve grafting, function returns slowly over 12–18 months in about 60%.",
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
    procedure:
      "Skin-crease incision below the mandible; the marginal mandibular nerve (just superficial to the facial vein) is protected by dissecting deep to the ligated vein; the lingual nerve is spared and the duct ligated; for chronic sialadenitis, stones or tumors, ± neck dissection for high-grade cancers. 1–2 h; about 25 mL blood loss; antibiotics usually not needed. Marginal mandibular paresis or paralysis 20%, lingual dysesthesia 1%, hypoglossal injury 1% or less.",
    preop:
      "Usually over 40: evaluate coexisting disease. Parotid disease is linked to alcohol use and autoimmune disease (Mikulicz–Sjögren syndrome): ask about both; liver panel and coagulation with heavy drinking. Mouth opening may be limited by gland enlargement or trismus when the masseter is involved. Document any facial nerve deficit before surgery. Malignancy can bring debilitation and anemia (CBC). Standard premedication; discuss superficial cervical plexus blocks; acetaminophen 500–1000 mg PO; aprepitant 40–80 mg PO for severe PONV history.",
    room: "Standard monitors; facial nerve stimulator or monitor. One 18 G IV; balanced salt 3–5 mL/kg/h (blood loss typically about 200 mL or less, little third spacing).",
    airway:
      "General endotracheal anesthesia; a flexible LMA has been used but is not Jaffe's preference (the cuff can distort the neck, and surgery in the submandibular space or mouth can dislodge it). Opioid-based induction with propofol 1–2 mg/kg; secure the tube on the side away from surgery; nasal intubation if the surgeon needs to move the jaw freely (ask beforehand). Avoid relaxation, or agree with the surgeon, because the nerve is monitored.",
    maintenance:
      "Long stable periods with sudden adrenergic surges as dissection reaches deeper planes. Moderate controlled hypotension speeds surgery: remifentanil infusion with sufentanil or fentanyl. Heavy drinkers need more anesthetic. No neuromuscular block, so nerve stimulation works (facial nerve for parotid, marginal mandibular for submandibular).",
    positioning:
      "Supine, neck mildly extended and head turned slightly away; table turned 90–180°; pad pressure points and protect the eyes.",
    concerns:
      "Marginal mandibular, lingual and hypoglossal nerve injury; sudden sympathetic responses; tube displacement with intraoral manipulation.",
    postop:
      "Emerge quickly enough for the surgeon to test facial nerve function at once; smooth emergence, and no reaction to the tube at all after a facial nerve repair. Facial paralysis after surgery: tell the surgeons. Wound infiltration or superficial cervical plexus block (repeat after 4 h), IV acetaminophen, PCA; dexamethasone and ondansetron. Often discharged the same day.",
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
    procedure:
      "Excision of a node when needle aspiration is inadequate (for example to type a lymphoma), chosen to answer the question with least risk to nearby structures, especially the superficial accessory nerve in the posterior triangle; a few centimeters in a skin crease, little or no drain, frozen section often sent. About 10 min; minimal blood loss; cefazolin 2 g. Same-day discharge.",
    preop:
      "Local anesthesia with or without monitoring, or general anesthesia. Jaffe says the anesthetic considerations match a supraomohyoid (selective) neck dissection: assess heart and lung disease, the airway and nutrition as for neck dissection.",
    room: "Standard monitors (or none for local alone); one IV; local anesthetic for the surgeon; everything for general anesthesia if local is not enough.",
    airway:
      "Local anesthesia with or without monitored sedation, or general anesthesia planned as for a selective neck dissection (airway assessment and backup plan agreed with the surgeon).",
    maintenance:
      "Short case with little pain afterward. As in neck dissection, avoid paralysis until the surgeon has identified the marginal mandibular and accessory nerves.",
    positioning:
      "Supine, head extended and turned to the opposite side, with the incision in a resting skin tension line; pad pressure points and protect the eyes.",
    concerns:
      "Rare injury to nearby structures, especially the accessory nerve, which can lie superficially in the posterior triangle.",
    postop:
      "Pain is low (1–3 of 10); a small drain or none; the surgeon often waits for a frozen section to confirm diagnostic tissue; home the same day.",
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
    procedure:
      "Telescopes through the nostrils to open the maxillary, ethmoid, sphenoid and frontal sinuses for refractory chronic sinusitis, polyps or tumors, often with image-guided navigation, ± septoplasty or turbinate reduction. Endoscopic variants: control of epistaxis (cautery, laser, sphenopalatine artery ligation), orbital decompression for Graves ophthalmopathy, CSF leak repair (lumbar drain; intrathecal fluorescein only as 0.1 mL of 10% in 10 mL preservative-free saline over 5 min; bed rest 1–3 days), and the endoscopic transsphenoidal approach with neurosurgery. 1–3 h; blood loss 50–300 mL (over 400 mL possible with extensive polyps). Cefazolin 2 g and dexamethasone 8–12 mg IV. Major complications about 1%.",
    preop:
      "Mostly outpatients. Many have had a short steroid course; routine dexamethasone 8–12 mg makes an extra stress dose unnecessary. Up to 26% of polyp patients have reactive airway disease, some with aspirin sensitivity (triad): no NSAIDs including ketorolac (ketorolac is not recommended anyway, because of oozing). Oxymetazoline spray about 30 min before, repeated every 10–15 min. Illicit cocaine users: warn about interactions and limit vasoactive drugs. Acetaminophen 500–1000 mg PO; aprepitant 40–80 mg PO for severe PONV history.",
    room: "Standard monitors with the BP cuff on the left arm (it must not squeeze against the surgeon's hands); IV in the right arm on the surgeon's side, 20 G (18–20 G for bilateral surgery); balanced salt about 3 mL/kg/h. Esmolol drawn up. Record every local drug the surgeon uses (lidocaine 1% with epinephrine 1:100,000, cocaine 4%, oxymetazoline, epinephrine pledgets).",
    airway:
      "General anesthesia usually (MAC with local is possible, with less bleeding, but not for extensive disease, many previous operations, anxiety, reactive airways or labile hypertension). A flexible LMA lowers airway reactivity, keeps blood out of the stomach and reduces coughing at emergence; otherwise a reinforced or oral RAE tube taped to the left or midline. Throat pack and orogastric tube if more than minimal bleeding is expected. With a known skull base defect, avoid vigorous mask ventilation (pneumocephalus).",
    maintenance:
      "Controlled hypotension is essential (about 80% of the preoperative pressure): TIVA, with or without N₂O, gives stable hemodynamics with little peripheral vasodilation; esmolol rather than nitroprusside for more lowering. Skull base areas cannot be blocked by local, so surges are common: vasoactive drugs or remifentanil boluses 0.5–1 mcg/kg. Vasoconstrictors can cause tachycardia and arrhythmias (esmolol 0.5–1 mg/kg). Watch the video screen: orbital fat (orbital injury) or blood being washed out of the field (CSF leak).",
    positioning:
      "Supine, head raised 15–30°, table turned 90–180°, surgeon on the right with the monitor at the head; arms tucked and padded; eyes taped but kept visible so the surgeon can check for proptosis or bruising; navigation headset on the forehead.",
    concerns:
      "Orbital injury and hemorrhage (proptosis: emergency lateral canthotomy), CSF leak through the ethmoid roof or cribriform plate, carotid injury in the sphenoid (tamponade, resuscitation, angiography), nasolacrimal injury (tearing later); toxicity from cocaine and epinephrine (hypertension, arrhythmias, seizures).",
    postop:
      "Remove the throat pack. Smooth extubation, mandatory after a dural injury. Keep blood pressure normal; dressing changes every 20–30 min for oozing are expected, but brisk bleeding needs the surgeon; swallowed blood raises aspiration risk and may need repacking. Eye pain, visual change, diplopia or proptosis, or headache, confusion or clear one-sided rhinorrhea, need urgent assessment. Fentanyl 25–50 mcg as needed; ibuprofen where NSAIDs are safe; dexamethasone and ondansetron; usually home from PACU.",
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
    procedure:
      "Nose cocainized with 4% cocaine pledgets for 5–10 min, then 1% lidocaine with epinephrine 1:100,000; septoplasty through a hemitransfixion incision and submucoperichondrial flaps, resecting or morselizing cartilage and bone; rhinoplasty adds tip work, hump reduction and osteotomies; turbinate surgery as needed; nasal packs and splints. Septoplasty often under local with sedation. 1–2.5 h (1–3 h for rhinoplasty); blood loss 25–100 mL. Cefazolin 2 g while packs are in; dexamethasone. Septal perforation 5%, bleeding 4%.",
    preop:
      "Usually outpatients, young and healthy; some rhinoplasty, septoplasty and turbinate patients have OSA (avoid or limit sedation). Control hypertension first (hematoma risk); ECG in older patients; cocaine may be contraindicated with heart disease. Optimize reactive airway disease (coughing and straining cause bleeding). Diabetes and rheumatologic disease bring bruising, infection and slow healing. NSAIDs, aspirin, ginkgo, echinacea and vitamin E stopped at least 2 weeks before. Acetaminophen 500–1000 mg PO; aprepitant 40–80 mg PO for severe PONV history. Recent nasal fracture: possible head injury, and swallowed blood makes a full stomach. Psychologic disturbance is common in patients presenting for nasal surgery.",
    room: "Standard monitors. One 20 G IV; balanced salt 2–3 mL/kg/h; blood loss usually minimal (surgical hemostasis, epinephrine, sometimes cocaine). Esmolol (0.5–1 mg/kg boluses) for tachycardia and arrhythmias from vasoconstrictors; labetalol.",
    airway:
      "Local with IV sedation or general anesthesia, by patient wish and surgeon comfort. MAC avoids malignant hyperthermia triggers, emergence phenomena and much PONV, but without access to the airway it is often harder than GA; keep FiO₂ at 0.3 or less (fire). GA: propofol 1–2 mg/kg; a flexible LMA is strongly preferred over a tube (oral RAE or reinforced tube otherwise), taped midline; spontaneous or controlled ventilation. A mouth (throat) pack if GA is used.",
    maintenance:
      "TIVA preferred: propofol 80–150 mcg/kg/min lowers BP without reflex tachycardia and cuts PONV; remifentanil 0.1–0.25 mcg/kg/min for stability and a smooth, quick wake-up. A moderate degree of hypotension is essential.",
    positioning:
      "Head raised 15–30°, table turned 90–180°; arms tucked and padded; the surgeon protects the eyes as preferred.",
    concerns:
      "Tachycardia and arrhythmias from cocaine and epinephrine (worse with coronary disease); bleeding; septal perforation.",
    postop:
      "Prevent PONV aggressively: ondansetron 4–8 mg with dexamethasone 8–10 mg (dexamethasone is routine in facial cosmetic surgery), more agents in high-risk patients. Avoid hypertension, bucking and coughing at emergence (the LMA helps) to prevent hematoma. Laryngospasm or negative-pressure pulmonary edema: open the airway, oxygen, CPAP or intubation with PEEP, manage fluids. Occult bleeding is swallowed (aspiration risk; may need repacking); labetalol 0.1–0.2 mg/kg IV boluses for hypertensive responses. Fentanyl 25–50 mcg as needed; acetaminophen and NSAIDs if the surgeon agrees. The packed nose makes the patient an obligate mouth breather: suction the oropharynx carefully, keep the mask off the nose, an oral airway after extubation, full return of reflexes before removing the airway device. PACU then home.",
    sources: ["jaffe6-3.0"],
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
    aliases: ["facelift", "rhytidectomy", "neck lift", "lower facelift"],
    summary:
      "No relaxants (facial nerve twitches are watched); tube or LMA at the midline of the lower lip and prepped into the field; hematoma is the main complication: no hypertension or coughing.",
    jaffeSection: "3.0",
    procedure:
      "Bilateral pre- and postauricular incisions with a small submental incision for fat and platysma, dissecting near facial nerve branches while an assistant watches for twitches; circumferential pressure dressing and ear cotton at the end; neck drains. About 3 h; blood loss 25–50 mL. Dexamethasone 4–8 mg and cefazolin 2 g before. Hematoma needing evacuation is one of the most common complications; facial paralysis possible.",
    preop:
      "Usually outpatients, young and healthy; some rhinoplasty, septoplasty and turbinate patients have OSA (avoid or limit sedation). Control hypertension first (hematoma risk); ECG in older patients; cocaine may be contraindicated with heart disease. Optimize reactive airway disease (coughing and straining cause bleeding). Diabetes and rheumatologic disease bring bruising, infection and slow healing. NSAIDs, aspirin, ginkgo, echinacea and vitamin E stopped at least 2 weeks before. Acetaminophen 500–1000 mg PO; aprepitant 40–80 mg PO for severe PONV history. Usually over 40 and healthy; smoking is a contraindication (flap necrosis, poor healing).",
    room: "Standard monitors. One 20 G IV; balanced salt 2–3 mL/kg/h; blood loss usually minimal (surgical hemostasis, epinephrine, sometimes cocaine). Esmolol (0.5–1 mg/kg boluses) for tachycardia and arrhythmias from vasoconstrictors; labetalol.",
    airway:
      "Local with IV sedation or general anesthesia, by patient wish and surgeon comfort. MAC avoids malignant hyperthermia triggers, emergence phenomena and much PONV, but without access to the airway it is often harder than GA; keep FiO₂ at 0.3 or less (fire). GA: propofol 1–2 mg/kg; a flexible LMA is strongly preferred over a tube (oral RAE or reinforced tube otherwise), taped midline; spontaneous or controlled ventilation. The surgeons prefer an LMA (protects airway and esophageal inlet); a tube can be used. Secure it at the midline of the lower lip so the face and neck are not distorted; it is prepped into the field and moved side to side for the submental incision.",
    maintenance:
      "TIVA preferred: propofol 80–150 mcg/kg/min lowers BP without reflex tachycardia and cuts PONV; remifentanil 0.1–0.25 mcg/kg/min for stability and a smooth, quick wake-up. A moderate degree of hypotension is essential. No muscle relaxants: facial nerve branches are identified by visible twitches.",
    positioning:
      "Supine, head turned 30–45° away from the surgeon as needed, head raised 15–30°, table turned 90–180°; arms tucked and padded.",
    concerns:
      "Hematoma under the flaps from any Valsalva or hypertension; facial nerve injury; airway device moved during submental work.",
    postop:
      "Prevent PONV aggressively: ondansetron 4–8 mg with dexamethasone 8–10 mg (dexamethasone is routine in facial cosmetic surgery), more agents in high-risk patients. Avoid hypertension, bucking and coughing at emergence (the LMA helps) to prevent hematoma. Laryngospasm or negative-pressure pulmonary edema: open the airway, oxygen, CPAP or intubation with PEEP, manage fluids. Occult bleeding is swallowed (aspiration risk; may need repacking); labetalol 0.1–0.2 mg/kg IV boluses for hypertensive responses. Fentanyl 25–50 mcg as needed; acetaminophen and NSAIDs if the surgeon agrees. Ear dressings may make it hard for the patient to hear you.",
    sources: ["jaffe6-3.0"],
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
    procedure:
      "Upper lid: skin (and less often muscle and fat) excised along the crease under local with epinephrine. Lower lid: subciliary or transconjunctival, removing or repositioning orbital fat. 1.25 h for upper or lower, 2 h for both; blood loss under 5 mL. Dexamethasone 4–8 mg and cefazolin 2 g before. Asymmetry, dry eye, ectropion, corneal abrasion.",
    preop:
      "Usually outpatients, young and healthy; some rhinoplasty, septoplasty and turbinate patients have OSA (avoid or limit sedation). Control hypertension first (hematoma risk); ECG in older patients; cocaine may be contraindicated with heart disease. Optimize reactive airway disease (coughing and straining cause bleeding). Diabetes and rheumatologic disease bring bruising, infection and slow healing. NSAIDs, aspirin, ginkgo, echinacea and vitamin E stopped at least 2 weeks before. Acetaminophen 500–1000 mg PO; aprepitant 40–80 mg PO for severe PONV history. Usually over 30 and healthy; functional upper lid surgery for visual field obstruction.",
    room: "Standard monitors. One 20 G IV; balanced salt 2–3 mL/kg/h; blood loss usually minimal (surgical hemostasis, epinephrine, sometimes cocaine). Esmolol (0.5–1 mg/kg boluses) for tachycardia and arrhythmias from vasoconstrictors; labetalol.",
    airway:
      "Local with IV sedation or general anesthesia, by patient wish and surgeon comfort. MAC avoids malignant hyperthermia triggers, emergence phenomena and much PONV, but without access to the airway it is often harder than GA; keep FiO₂ at 0.3 or less (fire). GA: propofol 1–2 mg/kg; a flexible LMA is strongly preferred over a tube (oral RAE or reinforced tube otherwise), taped midline; spontaneous or controlled ventilation. With GA the surgeons prefer an LMA, secured at the midline of the lower lip.",
    maintenance:
      "TIVA preferred: propofol 80–150 mcg/kg/min lowers BP without reflex tachycardia and cuts PONV; remifentanil 0.1–0.25 mcg/kg/min for stability and a smooth, quick wake-up. A moderate degree of hypotension is essential.",
    positioning:
      "Head raised 15–30°, table turned 90–180°; arms tucked and padded; the surgeon protects the eyes as preferred.",
    concerns:
      "Raised orbital pressure from straining or coughing (retrobulbar bleeding, vision at risk); bleeding under the skin; corneal abrasion.",
    postop:
      "Prevent PONV aggressively: ondansetron 4–8 mg with dexamethasone 8–10 mg (dexamethasone is routine in facial cosmetic surgery), more agents in high-risk patients. Avoid hypertension, bucking and coughing at emergence (the LMA helps) to prevent hematoma. Laryngospasm or negative-pressure pulmonary edema: open the airway, oxygen, CPAP or intubation with PEEP, manage fluids. Occult bleeding is swallowed (aspiration risk; may need repacking); labetalol 0.1–0.2 mg/kg IV boluses for hypertensive responses. Fentanyl 25–50 mcg as needed; acetaminophen and NSAIDs if the surgeon agrees. No dressing; the surgeon checks symmetry before the airway device comes out.",
    sources: ["jaffe6-3.0"],
    related: ["setup-facelift", "setup-ptosis", "ponv", "last"],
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
    procedure:
      "Caldwell-Luc (sublabial to the maxillary sinus and pterygomaxillary space), external ethmoidectomy through a 3–4 cm incision beside the nasal bone, osteoplastic frontal sinus approach via a bicoronal incision, mainly for extensive tumors such as angiofibroma (often embolized beforehand); anterior cranial base resection through a bicoronal incision and bifrontal craniotomy with dural repair and a pericranial flap, ± lumbar drain; orbitozygomatic approaches to the middle cranial base. External sinus 1.5–4 h, blood loss 25–300 mL; cranial base 5–8 h, 150–750 mL. Cefazolin 2 g. Cranial base: anosmia with bifrontal craniotomy, CSF leak under 2%, stroke under 1%.",
    preop:
      "Jaffe applies the endoscopic sinus surgery considerations: reactive airway disease and aspirin sensitivity in polyp patients (no NSAIDs), steroid courses (dexamethasone 8–12 mg intraoperatively covers stress dosing), and patients unsuited to hypotension. Assess for craniotomy when the skull base is involved.",
    room: "Standard monitors, arterial line for cranial base surgery; IV sized for the expected blood loss; craniotomy set and lumbar drain set when needed. Record all topical and injected vasoconstrictors.",
    airway:
      "General anesthesia with a reinforced or oral RAE tube taped to the left or midline (as for endoscopic sinus surgery). Avoid vigorous mask ventilation with a skull base defect (pneumocephalus).",
    maintenance:
      "Controlled hypotension for a dry field (TIVA ± N₂O, esmolol, remifentanil boluses 0.5–1 mcg/kg for surges). Head up 30° also lowers intracranial pressure for cranial base work; manage it as a frontal craniotomy.",
    positioning:
      "Head and back raised 30° (less bleeding, lower ICP); table turned 90–180°; arms tucked and padded; eyes protected but visible where the orbit is near the field.",
    concerns:
      "Bleeding (vascular tumors), CSF leak, orbital injury, carotid injury, venous air embolism with head-up sinus surgery, pneumocephalus.",
    postop:
      "Smooth extubation, mandatory after a dural repair; normotension to limit bleeding; nasal packing means mouth breathing. Cranial base cases go to craniotomy-level care; watch for CSF rhinorrhea, headache, confusion and visual change. Dexamethasone and ondansetron; fentanyl and multimodal analgesia (more opioid after external approaches).",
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
    procedure:
      "Incision of the eardrum through the canal, aspiration of the middle ear and placement of a ventilation tube; a few minutes. For recurrent or chronic otitis media.",
    preop:
      "Usually young and healthy outpatients; hearing loss can make communication hard. Look for a URI (as for tonsillectomy). Document facial nerve function and the degree of hearing loss. Congenital anomalies with external ear reconstruction. ECG in older patients. Standard premedication; aprepitant 40–80 mg PO for severe PONV history. Mostly children: ask about URI symptoms and cough.",
    room: "Standard monitors; the BP cuff on the side away from the surgeon (a sudden cuff inflation can jolt the surgeon's hands); one 18–20 G IV; balanced salt 3–4 mL/kg/h. Microscope; mask and LMA (second-generation) ready.",
    airway:
      "Mask general anesthesia is usual. An LMA in children is associated with less intraoperative hypoxemia and better operating conditions than a face mask; second-generation LMAs (ProSeal, Supreme) work best, and the fixed head position keeps them stable.",
    maintenance:
      "Sevoflurane (better recovery, less coughing and agitation than desflurane, less sleepiness and PONV than isoflurane); avoid N₂O. Keep the head still for the microscope.",
    positioning:
      "Supine, head turned away from the surgeon and fixed, head up 10–15°, table turned 180°; pad pressure points, protect the eyes and the dependent ear; drapes arranged to leave limited access to the airway.",
    concerns:
      "Hypoxemia under a face mask (less with an LMA), airway reactivity with a concurrent URI, and any movement while the surgeon works under the microscope.",
    postop:
      "Smooth emergence; if laryngospasm occurs, treat it as Jaffe advises for ear surgery generally; PONV prophylaxis by risk; acetaminophen or fentanyl for pain; home the same day.",
    sources: ["jaffe6-3.0"],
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
    procedure:
      "Myringoplasty or tympanoplasty to repair a perforation, mastoidectomy (canal wall-up or wall-down, radical) for chronic infection and cholesteatoma, ossicular chain reconstruction, exostosis resection and canalplasty, through the canal or behind the ear under the microscope, with the facial nerve at risk throughout. Under 1 h to over 4 h; blood loss usually minimal (packing controls most bleeding; sigmoid sinus tears with bone wax). Antibiotics often given before. Infection, hearing loss, vertigo, facial nerve dysfunction, CSF leak.",
    preop:
      "Usually young and healthy outpatients; hearing loss can make communication hard. Look for a URI (as for tonsillectomy). Document facial nerve function and the degree of hearing loss. Congenital anomalies with external ear reconstruction. ECG in older patients. Standard premedication; aprepitant 40–80 mg PO for severe PONV history.",
    room: "Standard monitors; the BP cuff on the side away from the surgeon (a sudden cuff inflation can jolt the surgeon's hands); one 18–20 G IV; balanced salt 3–4 mL/kg/h. Facial nerve EMG monitor, microscope, drill.",
    airway:
      "General anesthesia. Propofol induction; for a tube, a single intubating dose of an intermediate-acting relaxant (rocuronium) usually does not affect facial nerve monitoring, or succinylcholine, or no relaxant at all with remifentanil 3–4 mcg/kg (or alfentanil 40–60 mcg/kg) over 90 s plus propofol 2–2.5 mg/kg. LMA (second-generation, ProSeal or Supreme, secured midline) or tube; controlled or spontaneous ventilation. Always check with the surgeon before giving any further relaxant (it blinds the facial nerve monitor).",
    maintenance:
      "Keep the patient completely still: tell the surgeon before anything that might move them. Moderate controlled hypotension and head up 10–15° reduce bleeding under the microscope; the surgeon injects epinephrine. Avoid N₂O. Inhalational, balanced, TIVA or combined techniques all work; sevoflurane suits outpatients (better recovery, less coughing and agitation than desflurane, less sleepiness and PONV than isoflurane). Fentanyl can usually be kept to 2–3 mcg/kg in total with remifentanil. Sigmoid sinus tears can entrain air (venous air embolism); a dural repair may be tested with a Valsalva on request.",
    positioning:
      "Supine, head turned away from the surgeon and fixed, head up 10–15°, table turned 180°; pad pressure points, protect the eyes and the dependent ear; drapes arranged to leave limited access to the airway.",
    concerns:
      "Facial nerve injury (monitor blinded by relaxants), patient movement under the microscope, venous air embolism from a large venous tear, rare carotid or jugular bulb injury, CSF leak.",
    postop:
      "Head movement while dressing the ear can provoke bucking: a smooth emergence is mandatory (the LMA helps). If laryngospasm follows extubation, CPAP or mask ventilation may unseat the eardrum graft or disrupt repairs. Liberal PONV prophylaxis (dexamethasone and ondansetron). Pain is mild to moderate: fentanyl for outpatients, hydromorphone or PCA for inpatients, IV acetaminophen. Check facial nerve function. Radical mastoidectomy can be quite painful.",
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
    procedure:
      "For otosclerosis: the fixed stapes is replaced by a prosthesis to restore sound conduction, through the canal under the microscope, sometimes with a laser; one of the most exacting otologic operations. Local or general anesthesia. Pain usually minimal after laser stapedectomy.",
    preop:
      "Usually young and healthy outpatients; hearing loss can make communication hard. Look for a URI (as for tonsillectomy). Document facial nerve function and the degree of hearing loss. Congenital anomalies with external ear reconstruction. ECG in older patients. Standard premedication; aprepitant 40–80 mg PO for severe PONV history.",
    room: "Standard monitors; the BP cuff on the side away from the surgeon (a sudden cuff inflation can jolt the surgeon's hands); one 18–20 G IV; balanced salt 3–4 mL/kg/h. Facial nerve EMG monitor, microscope, drill.",
    airway:
      "Local anesthesia with sedation, or general anesthesia as for other ear surgery: Propofol induction; for a tube, a single intubating dose of an intermediate-acting relaxant (rocuronium) usually does not affect facial nerve monitoring, or succinylcholine, or no relaxant at all with remifentanil 3–4 mcg/kg (or alfentanil 40–60 mcg/kg) over 90 s plus propofol 2–2.5 mg/kg. LMA (second-generation, ProSeal or Supreme, secured midline) or tube; controlled or spontaneous ventilation. Always check with the surgeon before giving any further relaxant (it blinds the facial nerve monitor).",
    maintenance:
      "Keep the patient completely still: tell the surgeon before anything that might move them. Moderate controlled hypotension and head up 10–15° reduce bleeding under the microscope; the surgeon injects epinephrine. Avoid N₂O. Inhalational, balanced, TIVA or combined techniques all work; sevoflurane suits outpatients (better recovery, less coughing and agitation than desflurane, less sleepiness and PONV than isoflurane). Fentanyl can usually be kept to 2–3 mcg/kg in total with remifentanil. Sigmoid sinus tears can entrain air (venous air embolism); a dural repair may be tested with a Valsalva on request.",
    positioning:
      "Supine, head turned away from the surgeon and fixed, head up 10–15°, table turned 180°; pad pressure points, protect the eyes and the dependent ear; drapes arranged to leave limited access to the airway.",
    concerns:
      "Any movement or bleeding under the microscope; facial nerve injury; vertigo and hearing loss afterward.",
    postop:
      "Head movement while dressing the ear can provoke bucking: a smooth emergence is mandatory (the LMA helps). If laryngospasm follows extubation, CPAP or mask ventilation may unseat the eardrum graft or disrupt repairs. Liberal PONV prophylaxis (dexamethasone and ondansetron). Pain is mild to moderate: fentanyl for outpatients, hydromorphone or PCA for inpatients, IV acetaminophen. Check facial nerve function.",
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
    procedure:
      "For severe or profound sensorineural hearing loss: a retroauricular incision and mastoidectomy, a receiver-stimulator placed under the skin behind the ear and an electrode array threaded into the cochlea; the device is switched on weeks later.",
    preop:
      "Usually young and healthy outpatients; hearing loss can make communication hard. Look for a URI (as for tonsillectomy). Document facial nerve function and the degree of hearing loss. Congenital anomalies with external ear reconstruction. ECG in older patients. Standard premedication; aprepitant 40–80 mg PO for severe PONV history. Profound hearing loss makes communication hard: agree how you will communicate before sedation.",
    room: "Standard monitors; the BP cuff on the side away from the surgeon (a sudden cuff inflation can jolt the surgeon's hands); one 18–20 G IV; balanced salt 3–4 mL/kg/h. Facial nerve EMG monitor, microscope, drill.",
    airway:
      "General anesthesia. Propofol induction; for a tube, a single intubating dose of an intermediate-acting relaxant (rocuronium) usually does not affect facial nerve monitoring, or succinylcholine, or no relaxant at all with remifentanil 3–4 mcg/kg (or alfentanil 40–60 mcg/kg) over 90 s plus propofol 2–2.5 mg/kg. LMA (second-generation, ProSeal or Supreme, secured midline) or tube; controlled or spontaneous ventilation. Always check with the surgeon before giving any further relaxant (it blinds the facial nerve monitor).",
    maintenance:
      "Keep the patient completely still: tell the surgeon before anything that might move them. Moderate controlled hypotension and head up 10–15° reduce bleeding under the microscope; the surgeon injects epinephrine. Avoid N₂O. Inhalational, balanced, TIVA or combined techniques all work; sevoflurane suits outpatients (better recovery, less coughing and agitation than desflurane, less sleepiness and PONV than isoflurane). Fentanyl can usually be kept to 2–3 mcg/kg in total with remifentanil. Sigmoid sinus tears can entrain air (venous air embolism); a dural repair may be tested with a Valsalva on request.",
    positioning:
      "Supine, head turned away from the surgeon and fixed, head up 10–15°, table turned 180°; pad pressure points, protect the eyes and the dependent ear; drapes arranged to leave limited access to the airway.",
    concerns:
      "Facial nerve injury, movement during electrode insertion, sigmoid sinus bleeding and air embolism, CSF leak.",
    postop:
      "Head movement while dressing the ear can provoke bucking: a smooth emergence is mandatory (the LMA helps). If laryngospasm follows extubation, CPAP or mask ventilation may unseat the eardrum graft or disrupt repairs. Liberal PONV prophylaxis (dexamethasone and ondansetron). Pain is mild to moderate: fentanyl for outpatients, hydromorphone or PCA for inpatients, IV acetaminophen. Check facial nerve function.",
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
    procedure:
      "Cerebellopontine angle tumors (vestibular schwannoma 91%, meningioma, epidermoid, other schwannomas, arachnoid cysts) through a translabyrinthine (mastoid and labyrinth removed; total hearing loss; large tumors), retrosigmoid (craniotomy between sigmoid and transverse sinuses, cerebellum retracted, Mayfield pins, more headache) or middle fossa (temporal lobe retracted; best hearing preservation; small tumors) approach. 4–12 h; blood loss 100–1000 mL; 1 unit crossmatched. CSF leaks closed with abdominal fat. Hearing loss, vertigo, facial weakness, CSF leak, meningitis, rarely stroke.",
    preop:
      "Examine and document cranial nerve function; look for raised ICP (then follow intracranial mass principles and premedicate cautiously or not at all). Usually fifth to sixth decade (younger with NF-2); hearing loss (use assistive devices), vertigo. CBC and coagulation. Midazolam premedication for most if there is no raised ICP or airway compromise. Acetaminophen 500–1000 mg PO; aprepitant 40–80 mg PO for severe PONV history. Large tumors can compress the brainstem and cause raised ICP.",
    room: "Standard monitors; arterial line after induction; CVP by history or expected blood loss; Foley. Large-bore IV access; balanced salt 3–4 mL/kg/h. Neurophysiologic monitoring team (EMG, auditory brainstem responses, SSEPs). Ceftriaxone 1–2 g IV (or vancomycin 1 g) for CSF penetration.",
    airway:
      "General endotracheal anesthesia; preoperative airway compromise is rare. A single intubating dose of an intermediate-acting relaxant (rocuronium) does not affect monitoring. Raised ICP: usual induction precautions. Large tumors: lumbar drain after induction to reduce brain retraction.",
    maintenance:
      "Facilitate monitoring: no relaxants after intubation; remifentanil-based anesthesia with volatile at 0.5 MAC or less. Mannitol 0.5–1 g/kg started after the scalp incision and mild hyperventilation relax the brain for dural opening; keep euvolemic and watch electrolytes. Dexamethasone 10–12 mg depending on tumor size and edema. Trigeminal or vagal stimulation can cause severe bradycardia, hypo- or hypertension, arrhythmias and even transient asystole: tell the surgeon at once, atropine. A stable low BP helps with slow bleeding. Venous air embolism from large venous injuries (watch ETCO₂). Long cases: meticulous positioning.",
    positioning:
      "Supine, turned 180° from the anesthesiologist, head turned to one side; Mayfield pins for retrosigmoid craniotomy; three straps for lateral table tilt; contralateral arm well padded (ulnar nerve); pad pressure points and protect the eyes.",
    concerns:
      "Cranial nerve VII and VIII injury, brainstem reflexes (bradycardia, asystole), venous air embolism, raised ICP, bleeding.",
    postop:
      "Smooth extubation: coughing and bucking can cause bleeding, brain edema and tension pneumocephalus. Most are extubated; exceptions are free-flap cranial base reconstruction and some patients with preexisting cranial nerve deficits. New lower cranial nerve paralysis with dysphagia is the most serious complication (aspiration; delayed extubation or tracheostomy). ICU overnight with minimal sedation for neurologic checks. Fentanyl or hydromorphone, PCA; dexamethasone and ondansetron.",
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
    procedure:
      "Transjugular craniotomy (lateral craniotomy like the translabyrinthine approach plus a limited neck dissection for control of the jugular vein and carotid), resecting the involved sigmoid sinus and jugular vein. Embolized at preoperative angiography (ICA balloon occlusion test if the carotid is encased). 4–12 h; blood loss up to 1000 mL. New lower cranial nerve deficits in 25–50% (speech therapy, cord medialization; tracheostomy and PEG rarely).",
    preop:
      "Examine and document cranial nerve function; look for raised ICP (then follow intracranial mass principles and premedicate cautiously or not at all). Usually fifth to sixth decade (younger with NF-2); hearing loss (use assistive devices), vertigo. CBC and coagulation. Midazolam premedication for most if there is no raised ICP or airway compromise. Acetaminophen 500–1000 mg PO; aprepitant 40–80 mg PO for severe PONV history. About 5% secrete catecholamines (occasionally serotonin): check urine and plasma catecholamines in every extensive tumor, even without symptoms, and prepare as for pheochromocytoma; correct dehydration and electrolytes. Cranial nerve IX–XII palsies predispose to obstruction and aspiration (gastroparesis too). ECG.",
    room: "Standard monitors; arterial line after induction; CVP by history or expected blood loss; Foley. Large-bore IV access; balanced salt 3–4 mL/kg/h. Neurophysiologic monitoring team (EMG, auditory brainstem responses, SSEPs). Ceftriaxone 1–2 g IV (or vancomycin 1 g) for CSF penetration. 2–4 units of autologous or crossmatched blood available; EMG tube (e.g., Xomed) for vagus monitoring if the surgeon requests it.",
    airway:
      "General endotracheal anesthesia; preoperative airway compromise is rare. A single intubating dose of an intermediate-acting relaxant (rocuronium) does not affect monitoring. Raised ICP: usual induction precautions. Large tumors: lumbar drain after induction to reduce brain retraction. Lower cranial nerve palsies: aspiration and obstruction precautions.",
    maintenance:
      "Facilitate monitoring: no relaxants after intubation; remifentanil-based anesthesia with volatile at 0.5 MAC or less. Mannitol 0.5–1 g/kg started after the scalp incision and mild hyperventilation relax the brain for dural opening; keep euvolemic and watch electrolytes. Dexamethasone 10–12 mg depending on tumor size and edema. Trigeminal or vagal stimulation can cause severe bradycardia, hypo- or hypertension, arrhythmias and even transient asystole: tell the surgeon at once, atropine. A stable low BP helps with slow bleeding. Venous air embolism from large venous injuries (watch ETCO₂). Long cases: meticulous positioning. Histamine and bradykinin release can cause bronchospasm, tachycardia, hypotension and hypertension; catecholamine surges as with pheochromocytoma.",
    positioning:
      "Supine, turned 180° from the anesthesiologist, head turned to one side; Mayfield pins for retrosigmoid craniotomy; three straps for lateral table tilt; contralateral arm well padded (ulnar nerve); pad pressure points and protect the eyes.",
    concerns:
      "Massive blood loss from a highly vascular tumor; catecholamine or histamine release; lower cranial nerve injury; venous air embolism; aspiration.",
    postop:
      "Smooth extubation: coughing and bucking can cause bleeding, brain edema and tension pneumocephalus. Most are extubated; exceptions are free-flap cranial base reconstruction and some patients with preexisting cranial nerve deficits. New lower cranial nerve paralysis with dysphagia is the most serious complication (aspiration; delayed extubation or tracheostomy). ICU overnight with minimal sedation for neurologic checks. Fentanyl or hydromorphone, PCA; dexamethasone and ondansetron. Airway and aspiration precautions for lower cranial nerve palsies.",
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
    procedure:
      "Enlarging the upper airway at the palate, tongue base or pharynx, or bypassing it: UPPP (rim of soft palate and uvula, tonsils) and uvulopalatal flap (20–60 min); laser midline glossectomy or lingualplasty (usually with tracheotomy; 1–3 h); inferior sagittal mandibular osteotomy with genioglossal advancement and hyoid myotomy and suspension (30–60 min); maxillomandibular osteotomy and advancement (LeFort I plus bilateral sagittal split, arches advanced about 10 mm, intermaxillary fixation; 3–5 h, blood loss 100–500 mL); tracheotomy (awake under local if the airway is severely compromised); radiofrequency tongue base reduction. Cefazolin 2 g; dexamethasone 8 mg. Pain 8–10 after palate and tongue surgery.",
    preop:
      "STOP-BANG for unknown OSA (3 or more yes answers = high risk); AHI 5–15 mild, 15–30 moderate, over 30 severe. Look for systemic and pulmonary hypertension, right heart failure, CHF, arrhythmias, CAD, polycythemia, GERD and hiatal hernia (full-stomach precautions), impaired glucose control; raised bicarbonate suggests CO₂ retention. ECG; stress echo if the ECG is abnormal; CXR, ABG, PFTs, Hct as indicated. Review the surgeon's nasopharyngoscopy. Keep sedatives to a minimum or avoid; stay with the patient if any are given. Patients on amphetamine stimulants may not respond to ephedrine. Bring their CPAP. Acetaminophen 500–1000 mg PO; aprepitant 40–80 mg PO for severe PONV history.",
    room: "Standard monitors; arterial line for MMO, ICU admissions, preexisting hypertension or labile BP. IV 16–18 gauge × 1; balanced salt 2–3 mL/kg/h, limiting total crystalloid to under 1000 mL (under 2000 mL for MMO) to reduce airway edema. Supraglottic airways with gastric access ready for rescue; laser-safe tube or tracheotomy tube for CO₂ laser cases. Labetalol, hydralazine, remifentanil and dexmedetomidine ready.",
    airway:
      "Asleep intubation is safe in most; consider awake intubation when predictors of difficult mask ventilation and difficult intubation coincide. Mask obstruction (soft palate and tongue base) is usually relieved with a supraglottic airway, which can also be a conduit for intubation. Avoid topical airway anesthesia (it can provoke collapse). Preoxygenate with CPAP at 25° head-up for 3–5 min. Oral tube, except nasal for tongue base surgery and MMO. Aspiration prophylaxis and RSI for severe GERD. Propofol, an opioid (fentanyl) and rocuronium.",
    maintenance:
      "TIVA: propofol 80–180 mcg/kg/min and remifentanil 0.05–0.3 mcg/kg/min, fentanyl boluses (usually 2–4 mcg/kg total), with or without N₂O; or TIVA plus sevoflurane 0.4–0.6%. Moderate controlled hypotension. MMO down-fracture of the pterygoid plates: keep SBP below 100 mm Hg and MAP 60–70 mm Hg with remifentanil boluses 1–3 mcg/kg, labetalol 5–10 mg and hydralazine 5 mg increments. Dexmedetomidine 0.5–1.0 mcg/kg over 10 min, then 0.2–1.0 mcg/kg/h, can be added. Dexamethasone 0.1–0.15 mg/kg for airway edema. Maxillary or mandibular advancement can cause vagal severe bradycardia or asystole. The tube can kink or dislodge during surgery.",
    positioning:
      "Supine; pad pressure points and protect the eyes. Minimal Trendelenburg or semisitting occasionally requested. Tracheotomy may be done sitting under IV sedation and local infiltration.",
    concerns:
      "Difficult mask ventilation and intubation, opioid and sedative sensitivity, airway loss at extubation (glossopalatal obstruction, laryngospasm, edema), hypertension and bleeding, vagal asystole during MMO.",
    postop:
      "Extubate only when awake and following commands, fully reversed, with swallowing; suction the stomach. Extensive tongue base or pharyngeal work: expect edema, consider extubation over a tube changer; nasopharyngeal airway before emergence after extensive surgery or severe OSA. Morphine 0.1–0.15 mg/kg before emergence; antihypertensives to prevent rebound hypertension and bleeding (hematoma can obstruct the airway). CPAP throughout the postop period (BiPAP if noncompliant); minimize IV opioids. ICU after multiple procedures, MMO or labile hypertension. Dexamethasone and ondansetron. Outpatients with OSA: ASA recommends 3 h of extra monitoring.",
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
    procedure:
      "Arthroscopy through a preauricular puncture (lysis of adhesions, lavage with LR, synovectomy, sometimes holmium:YAG laser; dexamethasone 2 mg and bupivacaine injected into the joint at the end; about 0.5 h, outpatient). Arthrotomy through a preauricular, postauricular or endaural incision for adhesions, ankylosis, tumor, dislocation or arthritis: discoplasty, discectomy, eminoplasty, or total joint replacement (costochondral graft or metal implant); open reduction of condylar fractures. 1.5–3.5 h per side, 24-h stay. Cefazolin 2 g. Facial nerve monitoring. Risks: facial and trigeminal nerve injury, bleeding, hearing loss, vertigo; arrhythmia, reflex bradycardia and pulmonary edema reported with arthroscopy.",
    preop:
      "Usual reasons for GA or deep sedation instead of the dentist's local anesthetic: young children (some with congenital heart disease or hemophilia), patients with intellectual disability, poorly controlled seizures, TMJ procedures, and oral sepsis; otherwise find out why GA is wanted. Postpone at least 2 weeks for an acute respiratory infection. Epinephrine in the local anesthetic can provoke dysrhythmias. Endocarditis prophylaxis only for prosthetic valves, congenital heart disease, previous endocarditis or heart transplant: amoxicillin 2 g PO or cefazolin 2 g IV 30–60 min before; prosthetic joints need none. Seizure patients: optimal therapy, anticonvulsant levels. Check nares for patency and loose teeth. Acetaminophen 1000 mg PO (children 10–15 mg/kg). Avoid long-acting sedatives; metoclopramide 10–20 mg IV (adult) reduces PONV from swallowed blood. Patients are mostly women aged 20–40; depression is common. Rheumatoid arthritis adds cricoarytenoid and cervical spine problems.",
    room: "Standard monitors; IV 18 gauge × 1; NS or LR 4–6 mL/kg/h. Nasal tubes a size smaller, Magill forceps, nasal vasoconstrictor, throat pack, fiberoptic scope when the airway is difficult.",
    airway:
      "Assume a difficult airway: limited opening from pain, trismus or arthritis often persists after induction and relaxation. Nasotracheal intubation is usually requested, with a tube 0.5–1 mm smaller than the oral size; after induction, topical 4% cocaine on pledgets (4 mL maximum) or 0.05% oxymetazoline shrinks the mucosa (both can raise BP and cause dysrhythmias). Pass the tube blindly or with Magill forceps under direct laryngoscopy; it is often sewn to the septum. Difficult airway: awake nasal fiberoptic intubation, with glycopyrrolate 4 mcg/kg beforehand. A flexible reinforced LMA is an alternative (no epistaxis, throat pack or relaxant) if the surgeon agrees; it can get in the way and carries aspiration risk.",
    maintenance:
      "Standard maintenance (GETA). For sedation instead: dexmedetomidine 0.5 mcg/kg over 10 min then 0.5 mcg/kg/h with midazolam 0.03 mg/kg ± propofol 25 mcg/kg/min, which spares breathing. Maintain normovolemia and normothermia. Facial nerve monitoring is indicated for open procedures.",
    positioning:
      "Supine; pad pressure points and protect the eyes. The nasal tube is often sewn to the nasal septum. Jaffe gives the same supine position for TMJ, oral and restorative cases.",
    concerns:
      "Limited mouth opening and difficult intubation, facial nerve injury, reflex bradycardia and arrhythmia during arthroscopy, bleeding.",
    postop:
      "Remove the throat pack before extubation, and suspect a retained pack in any patient with airway obstruction afterwards. Swallowed blood causes PONV: metoclopramide 10–20 mg IV ± ondansetron 4 mg IV. Nonopioid analgesics first, oral opioids as backup. LMA out once awake and following commands.",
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
    procedure:
      "Third-molar removal and surgical extractions (mucosal incision, bone removed with a drill), apicoectomy, exposure of teeth for orthodontics, osseointegrated implants, alveolar ridge and sinus bone grafts (a second team may harvest iliac crest, tibia or skull), removal of cysts and mucosal lesions. Risks: inferior alveolar and lingual nerve injury (numb lip or tongue), rarely mandibular fracture, oroantral fistula in the posterior maxilla.",
    preop:
      "Usual reasons for GA or deep sedation instead of the dentist's local anesthetic: young children (some with congenital heart disease or hemophilia), patients with intellectual disability, poorly controlled seizures, TMJ procedures, and oral sepsis; otherwise find out why GA is wanted. Postpone at least 2 weeks for an acute respiratory infection. Epinephrine in the local anesthetic can provoke dysrhythmias. Endocarditis prophylaxis only for prosthetic valves, congenital heart disease, previous endocarditis or heart transplant: amoxicillin 2 g PO or cefazolin 2 g IV 30–60 min before; prosthetic joints need none. Seizure patients: optimal therapy, anticonvulsant levels. Check nares for patency and loose teeth. Acetaminophen 1000 mg PO (children 10–15 mg/kg). Avoid long-acting sedatives; metoclopramide 10–20 mg IV (adult) reduces PONV from swallowed blood.",
    room: "Standard monitors; IV 18 gauge × 1; NS or LR 4–6 mL/kg/h. Nasal tubes a size smaller, Magill forceps, nasal vasoconstrictor, throat pack, fiberoptic scope when the airway is difficult.",
    airway:
      "Nasotracheal intubation is usually requested, with a tube 0.5–1 mm smaller than the oral size; after induction, topical 4% cocaine on pledgets (4 mL maximum) or 0.05% oxymetazoline shrinks the mucosa (both can raise BP and cause dysrhythmias). Pass the tube blindly or with Magill forceps under direct laryngoscopy; it is often sewn to the septum. Difficult airway: awake nasal fiberoptic intubation, with glycopyrrolate 4 mcg/kg beforehand. A flexible reinforced LMA is an alternative (no epistaxis, throat pack or relaxant) if the surgeon agrees; it can get in the way and carries aspiration risk.",
    maintenance:
      "Standard maintenance (GETA). For sedation instead: dexmedetomidine 0.5 mcg/kg over 10 min then 0.5 mcg/kg/h with midazolam 0.03 mg/kg ± propofol 25 mcg/kg/min, which spares breathing. Maintain normovolemia and normothermia.",
    positioning:
      "Supine; pad pressure points and protect the eyes. The nasal tube is often sewn to the nasal septum. Jaffe gives the same supine position for TMJ, oral and restorative cases.",
    concerns:
      "Shared airway, aspiration of blood and debris, retained throat pack, epistaxis from the nasal tube, epinephrine-related dysrhythmia.",
    postop:
      "Remove the throat pack before extubation, and suspect a retained pack in any patient with airway obstruction afterwards. Swallowed blood causes PONV: metoclopramide 10–20 mg IV ± ondansetron 4 mg IV. Nonopioid analgesics first, oral opioids as backup. LMA out once awake and following commands.",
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
    procedure:
      "Many restorations in one session under GA when caries are extensive, or for patients who cannot accept local anesthesia (most often intellectual disability). Ages 2 yr to adult; Down syndrome and seizures are common. 0.5–3 h, variable with the amount of work; blood loss minimal; PACU to home. Penicillin PO for 5 days. Risks: pain, swelling, aspiration of dental debris.",
    preop:
      "Usual reasons for GA or deep sedation instead of the dentist's local anesthetic: young children (some with congenital heart disease or hemophilia), patients with intellectual disability, poorly controlled seizures, TMJ procedures, and oral sepsis; otherwise find out why GA is wanted. Postpone at least 2 weeks for an acute respiratory infection. Epinephrine in the local anesthetic can provoke dysrhythmias. Endocarditis prophylaxis only for prosthetic valves, congenital heart disease, previous endocarditis or heart transplant: amoxicillin 2 g PO or cefazolin 2 g IV 30–60 min before; prosthetic joints need none. Seizure patients: optimal therapy, anticonvulsant levels. Check nares for patency and loose teeth. Acetaminophen 1000 mg PO (children 10–15 mg/kg). Avoid long-acting sedatives; metoclopramide 10–20 mg IV (adult) reduces PONV from swallowed blood.",
    room: "Standard monitors; IV 18 gauge × 1; NS or LR 4–6 mL/kg/h. Nasal tubes a size smaller, Magill forceps, nasal vasoconstrictor, throat pack, fiberoptic scope when the airway is difficult.",
    airway:
      "Nasotracheal intubation is usually requested, with a tube 0.5–1 mm smaller than the oral size; after induction, topical 4% cocaine on pledgets (4 mL maximum) or 0.05% oxymetazoline shrinks the mucosa (both can raise BP and cause dysrhythmias). Pass the tube blindly or with Magill forceps under direct laryngoscopy; it is often sewn to the septum. Difficult airway: awake nasal fiberoptic intubation, with glycopyrrolate 4 mcg/kg beforehand. A flexible reinforced LMA is an alternative (no epistaxis, throat pack or relaxant) if the surgeon agrees; it can get in the way and carries aspiration risk.",
    maintenance:
      "Standard maintenance (GETA). For sedation instead: dexmedetomidine 0.5 mcg/kg over 10 min then 0.5 mcg/kg/h with midazolam 0.03 mg/kg ± propofol 25 mcg/kg/min, which spares breathing. Maintain normovolemia and normothermia.",
    positioning:
      "Supine; pad pressure points and protect the eyes. The nasal tube is often sewn to the nasal septum. Jaffe gives the same supine position for TMJ, oral and restorative cases.",
    concerns:
      "Aspiration of dental debris, retained throat pack, seizures, congenital heart disease in young children, epinephrine-related dysrhythmia.",
    postop:
      "Remove the throat pack before extubation, and suspect a retained pack in any patient with airway obstruction afterwards. Swallowed blood causes PONV: metoclopramide 10–20 mg IV ± ondansetron 4 mg IV. Nonopioid analgesics first, oral opioids as backup. LMA out once awake and following commands.",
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
    procedure:
      "Three to five small ports, thoracoscope and instruments; no rib spreading. Pleural biopsy and effusion drainage, talc pleurodesis, blebs for pneumothorax, biopsy of nodules and infiltrates, early empyema decortication, hemothorax, wedge resection and lobectomy for small peripheral cancers, LVRS, Heller myotomy, upper dorsal sympathectomy. 1–3 h; blood loss minimal but major bleeding possible; conversion to thoracotomy about 4%. Chest tube at the end. Cefazolin 2 g. Robotic cases: long lateral position with the table turned 90°, little access to the patient (extend lines and circuit), lung isolation harder to check. Nonintubated VATS under local or regional with sedation (dexmedetomidine) is described; contraindications include BMI over 29, CAD, EF under 50%, asthma and sleep apnea.",
    preop:
      "Any age, from an asymptomatic mass to respiratory distress from undiagnosed interstitial disease. Focus on tolerance of one-lung ventilation: dyspnea, cough, smoking; cyanosis, clubbing, wheeze. PFTs, ABG, CXR; look at the chest CT for airway anomalies that could hinder DLT placement. Treat infection and bronchospasm; stop smoking. Avoid heavy sedation. Plan epidural or paravertebral analgesia with the surgeon. Acetaminophen 1000 mg PO; aprepitant 40–80 mg PO for severe PONV history.",
    room: "Standard monitors; arterial line only if the patient's condition calls for it. IV 16–18 gauge × 1; balanced salt about 2 mL/kg/h (restrictive). DLT or bronchial blocker with a fiberoptic bronchoscope (lubricate the scope with a glycol or silicone ointment, not aqueous jelly). Robotic cases: line and circuit extensions.",
    airway:
      "Standard induction; DLT or bronchial blocker to collapse the operative lung. Children: lung isolation may not be achievable; CO₂ chest insufflation is described but risky. To speed collapse: start OLV early with FiO₂ 1.0 and gentle suction on the operative lung, open the trocars to air for 30–60 s, and use slow CO₂ insufflation if needed.",
    maintenance:
      "O₂ 60–100% with isoflurane, desflurane or sevoflurane 0.6–1 MAC; no N₂O. Short-acting relaxant; opioids as needed; consider remifentanil 0.1–0.2 mcg/kg/min. Sudden CO₂ insufflation raises intrathoracic pressure (hypotension, bradycardia, hypoxemia); absorbed CO₂ causes hypercarbia; venous gas embolism is possible. Regional options: intercostal blocks at and above and below the incisions, multilevel paravertebral blocks (awake or asleep, lateral), or paravertebral or epidural catheters for compromised patients, likely conversion, or decortication.",
    positioning:
      "Lateral decubitus after induction, intubation and lung isolation: break of the bed at the xiphoid or umbilicus, beanbag or bolsters, axillary roll (check radial pulses; an oximeter on the down arm helps), lower leg flexed and upper leg extended on pillows, upper arm on an airplane holder or padded board, head and neck neutral to protect the brachial plexus, wide tape across the hips, table flexed to open the ribs. Pad eyes, ears and genitals; lower-body warming blanket. Recheck neck and arms after any position change. Review recent imaging in the OR to confirm the side.",
    concerns:
      "Inadequate lung collapse, hypoxemia on OLV, CO₂ insufflation (hypotension, gas embolism), bleeding from major vessels with conversion, air leak, tension pneumothorax.",
    postop:
      "Extubate in the OR. Ketorolac 30 mg with IV or PCA opioids; local infiltration or intercostal blocks (repeat if placed more than 4 h before); intrapleural 0.25% bupivacaine with 1:200,000 epinephrine 0.5 mL/kg through the chest tube after reexpansion and before suction. Pain can be moderate to severe and chronic pain is not uncommon. Dexamethasone and ondansetron. CXR. Air leak without a chest tube can become tension pneumothorax: decompress with a 14-gauge catheter in the 2nd intercostal space, midclavicular line, then chest tube.",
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
    procedure:
      "Lobectomy is the standard for lung cancer (stage I–II, some IIIA after neoadjuvant therapy); pneumonectomy or bilobectomy when needed for complete resection; segmentectomy or wedge for poor lung function, multiple indolent tumors, metastases or diagnosis; sleeve lobectomy instead of pneumonectomy. Open (posterolateral thoracotomy) or VATS/robotic. Flexible bronchoscopy through a single-lumen tube first, then DLT or blocker. Vessels divided before the bronchus; the surgeon may ask you to ventilate to test lobe inflation or the stump for air leak. 2–4 h; blood loss under 500 mL (more in redo or inflammatory cases); mortality about 1%. Chest tube (about 28 Fr); after pneumonectomy no tube or a balanced/water-seal system, never suction (mediastinal shift). Arrhythmias in 10% after lobectomy and 30% after pneumonectomy.",
    preop:
      "Mostly older smokers with emphysema, CAD, diabetes, hypertension, PVD. Spirometry and DLCO for any anatomic resection; split-function V/Q scan or exercise testing when borderline or for pneumonectomy. Higher risk with predicted postop FEV₁ under 40%, DLCO under 40% or VO₂ max under 15 mL/kg/min; hypercapnia and pulmonary hypertension or RV dysfunction are relative contraindications. Stop smoking more than 8 weeks before; bronchodilators ± steroids; treat infection. ECG (RV hypertrophy, ischemia), echo or stress echo as indicated. Lambert-Eaton syndrome: resistant to succinylcholine, sensitive to nondepolarizers (monitor). Optimize Hb; transfusion threshold 7 g/dL (10 with CAD); blood available. Coagulation tests if an epidural is planned. Midazolam 0.5–2 mg IV if anxious; avoid extra systemic opioids if neuraxial opioids are planned. Acetaminophen 1000 mg PO; aprepitant 40–80 mg PO for severe PONV history.",
    room: "Standard monitors, arterial line, urinary catheter; CVP optional (pneumonectomy, cardiac disease; mostly for postop use); PA catheter rarely (can interfere with PA stapling); TEE for borderline pneumonectomy to check RV tolerance of PA clamping. IV 18 gauge plus 14 or 16 gauge. Single-lumen tube 8.0 mm or larger for bronchoscopy, DLT (or blocker, Univent; Fogarty balloon in small children), fiberoptic scope. Blood available. Ephedrine and phenylephrine ready.",
    airway:
      "Open cases: epidural catheter (thoracic or lumbar, tip near the incision level) placed awake, or a paravertebral catheter placed asleep or by the surgeon under direct vision. Standard induction. Largest DLT that passes atraumatically (check the CT); never force it; bronchial cuff usually under 3 mL. Confirm with the fiberoptic scope: tracheal lumen (blue cuff not herniating above the carina) and bronchial lumen (left DLT clear of the secondary carina; right DLT in the bronchus intermedius with the cuff slot facing the right upper lobe orifice). Isolate the lung when turning lateral. Blockers: slower collapse, harder suction and CPAP.",
    maintenance:
      "Air/O₂ with volatile (0.5–0.7 MAC with a working epidural); no N₂O; TIVA not needed. FiO₂ 0.8–1.0 at the start of OLV, then lowest tolerated. Two-lung: VT 6–8 mL/kg, normocapnia, PEEP 3–5. OLV: VT 4–6 mL/kg, PaCO₂ 50–60 mm Hg allowed (not with pulmonary hypertension), PEEP 3–8 (none with BPF), peak under 35 and plateau under 25 cm H₂O, consider PCV. Epidural: 2% lidocaine or 0.25–0.5% bupivacaine hourly (thoracic 1–3 mL, lumbar 5–10 mL) or 0.125% bupivacaine infusion; hydromorphone 200–500 mcg thoracic or 1–1.5 mg lumbar before incision. Hypoxemia: check tube position, FiO₂ toward 1.0, suction, recruit, CPAP to the operative lung, PA clamp, intermittent two-lung ventilation. CO₂ above 70 mm Hg causes tachycardia and arrhythmias. Hilar retraction causes hypotension and arrhythmias; PA injury causes rapid bleeding.",
    positioning:
      "Lateral decubitus after induction, intubation and lung isolation: break of the bed at the xiphoid or umbilicus, beanbag or bolsters, axillary roll (check radial pulses; an oximeter on the down arm helps), lower leg flexed and upper leg extended on pillows, upper arm on an airplane holder or padded board, head and neck neutral to protect the brachial plexus, wide tape across the hips, table flexed to open the ribs. Pad eyes, ears and genitals; lower-body warming blanket. Recheck neck and arms after any position change. Review recent imaging in the OR to confirm the side.",
    concerns:
      "Hypoxemia on OLV, airway rupture from the DLT, pulmonary artery bleeding, fluid overload with RV failure and postpneumonectomy pulmonary edema, arrhythmias, cardiac herniation after pneumonectomy.",
    postop:
      "Inflate the lung gradually to 20–30 cm H₂O before closure to reexpand and test for air leak. Extubate in the OR; if ventilation is needed, exchange the DLT for a single-lumen tube over a tube changer. Transfer head-up with mask O₂. Fluids: restrict crystalloid to about 10–15 mL/kg, replace blood with colloid 1:1, treat epidural hypotension with ephedrine 5–10 mg or phenylephrine 50–100 mcg (overload risks RV failure and pulmonary edema). Epidural local anesthetic plus opioid or paravertebral local anesthetic; erector spinae block is an option; ketorolac 15–30 mg for shoulder pain; dexamethasone and ondansetron. Watch for atrial fibrillation (cardioversion if unstable; beta-blocker, amiodarone or calcium channel blocker), torsion of the residual lobe, bronchopleural fistula, positioning nerve injuries. Hct, CXR, ABG.",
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
    procedure:
      "Lung cancer invading the chest wall (often en bloc with lung resection, open or VATS for the lung, thoracotomy for the wall), primary chest wall tumors, radiation necrosis. Tumor resected en bloc with skin (about 4 cm margin), subcutaneous tissue and muscle; under 5 cm of one or two ribs needs no reconstruction; larger defects need PTFE or Marlex mesh, methyl methacrylate or myocutaneous flaps (plastic surgery). Anterior and sternal resections are less stable than posterior (scapula). 1–6 h; blood loss under 500 mL; mortality under 5%; some need temporary ventilation. Cefazolin 2 g.",
    preop:
      "Often extensive cancer, weak and debilitated; smoking-related and cardiovascular disease. Sarcoma patients may have had doxorubicin (cardiotoxic at high doses). CXR, PFT, ABG as indicated; Hct. Premedication: short-acting benzodiazepine; minimize systemic opioids and sedatives if epidural opioids are planned. Acetaminophen 1000 mg PO; aprepitant 40–80 mg PO for severe PONV history; plan epidural or paravertebral analgesia.",
    room: "Standard monitors; arterial and central lines for significant cardiopulmonary compromise. IV 16–18 gauge × 1; balanced salt 1–2 mL/kg/h (fluid restriction unnecessary for an extrapulmonary operation). DLT or bronchial blocker; an EZ-Blocker through a single-lumen tube allows sequential OLV.",
    airway:
      "Standard induction. Lung isolation (DLT or blocker) is usually required. Epidural is a recommended adjunct for extensive resections; GETA ± epidural for minimal ones.",
    maintenance:
      "Standard maintenance; high-dose opioid technique (fentanyl 10–25 mcg/kg) for severe right ventricular outflow obstruction, with planned ICU extubation. OLV as for lobectomy when needed. Intraoperative rise in peak pressure with hypotension and hypoxemia suggests pneumothorax from a pleural tear: FiO₂ up, stop N₂O, decompress by needle or tube. Epidural is recommended for extensive resections and pectus repair.",
    positioning:
      "Supine or lateral depending on the site. Lateral: axillary roll, upper arm on an airplane holder, arms not hyperextended, oximeter on the down arm to detect compression; pad pressure points, eyes, ears and genitals.",
    concerns:
      "Flail chest and hypoventilation after large anterior or sternal resections, pneumothorax, bleeding, doxorubicin cardiotoxicity, debility.",
    postop:
      "Extubate in the OR (ICU if a high-dose opioid technique was used). Large resections can leave a flail segment with paradoxical motion, hypoventilation and atelectasis; avoid respiratory stimulants such as doxapram (deep breaths can cause severe sternal retraction). Epidural opioid and local anesthetic are especially useful with a flail chest (less need for ventilation). Postop CXR. Local infiltration or intercostal blocks; dexamethasone and ondansetron.",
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
    procedure:
      "Ravitch: subperichondrial removal of four to six pairs of costal cartilages, transverse sternal osteotomy, sternum elevated, sometimes a temporary strut (midline or curvilinear transverse incision). Nuss: a curved metal bar passed under the sternum, often under VATS guidance. Carinatum repair removes cartilages and repositions the sternum (often after the adolescent growth spurt). Usually children 5–10 yr, sometimes teenagers. 2–3 h; blood loss 100–500 mL; ICU; pleural and wound drains. Pneumothorax 5%, wound infection, sternal necrosis, strut migration. Cefazolin 2 g.",
    preop:
      "Mild pectus rarely affects breathing; severe pectus can cause a restrictive defect, and the heart is displaced and compressed (RV outflow obstruction, arrhythmias, especially upright or on exercise; right axis deviation, functional murmur). Marfan syndrome and mitral valve prolapse are associated. ECG; echo if symptoms or signs suggest MVP or RV outflow obstruction; PFT and ABG if indicated; Hct. Premedication: short-acting benzodiazepine; minimize systemic opioids and sedatives if epidural opioids are planned. Acetaminophen 1000 mg PO; aprepitant 40–80 mg PO for severe PONV history; plan epidural or paravertebral analgesia.",
    room: "Standard monitors ± arterial line; arterial and central lines for significant cardiopulmonary compromise. IV 16–18 gauge × 1; balanced salt 1–2 mL/kg/h. Epidural supplies (a recommended adjunct for pectus repair).",
    airway:
      "Standard induction; with RV outflow obstruction avoid myocardial depressants, hypovolemia and tachycardia (short filling time). Epidural is a recommended adjunct.",
    maintenance:
      "Standard maintenance; high-dose opioid technique (fentanyl 10–25 mcg/kg) for severe right ventricular outflow obstruction, with planned ICU extubation. OLV as for lobectomy when needed. Intraoperative rise in peak pressure with hypotension and hypoxemia suggests pneumothorax from a pleural tear: FiO₂ up, stop N₂O, decompress by needle or tube. Epidural is recommended for extensive resections and pectus repair.",
    positioning:
      "Supine; pad pressure points and protect the eyes. Incision transverse (often preferred in women, more wound complications) or vertical, or thoracoscopic guidance for the Nuss bar.",
    concerns:
      "Pneumothorax, cardiac perforation by an aberrant Nuss bar (hemorrhagic or obstructive shock; the bar can hinder chest compressions), RV outflow obstruction, postoperative pain and bar displacement.",
    postop:
      "Extubate in the OR (ICU if a high-dose opioid technique was used). Large resections can leave a flail segment with paradoxical motion, hypoventilation and atelectasis; avoid respiratory stimulants such as doxapram (deep breaths can cause severe sternal retraction). Epidural opioid and local anesthetic are especially useful with a flail chest (less need for ventilation). Postop CXR. Local infiltration or intercostal blocks; dexamethasone and ondansetron. After a Nuss repair the bar can displace (poor analgesia is a contributing factor); pericarditis like postpericardiotomy syndrome usually responds to NSAIDs.",
    sources: ["jaffe6-5.0"],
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
    procedure:
      "Subperiosteal removal of several ribs so the chest wall collapses into the space (ribs regrow); small spaces in one stage, extensive ones staged to limit instability. Pedicled muscle flaps (serratus, pectoralis, latissimus) or omentum have largely replaced it for empyema and BPF. Usually lateral; 2–3 h; blood loss 500 mL or more; ICU. Paradoxical chest wall motion with atelectasis and hypoxemia in about 10%. Antibiotics by culture; TB or fungal infection may be present.",
    preop:
      "Chronically ill, septic or cachectic; often a bronchopleural fistula after lung resection (especially pneumonectomy), penetrating injury or a ruptured bulla. Ipsilateral lung collapse, impaired hypoxic vasoconstriction, mediastinal shift (ECG changes). Ask the surgeon to drain the empyema under local anesthesia, sitting up, before induction where possible; CXR to judge drainage; look at the CT for airway obstruction that would hinder the DLT. Lambert-Eaton syndrome with lung cancer (succinylcholine resistance, nondepolarizer sensitivity). No epidural if bacteremic, septic or with neurologic problems. Transfuse for Hct under 25% (under 30% with CAD). Midazolam 0.5–2 mg IV if anxious; acetaminophen 1000 mg PO.",
    room: "Standard monitors ± arterial line, ± CVP or PA catheter. IV 16–18 gauge × 1; blood available (loss 500 mL or more). Large DLT and fiberoptic scope; suction for the diseased lumen.",
    airway:
      "Protect the healthy lung. With a significant BPF consider inhalational induction (sevoflurane); semi-Fowler with a lateral tilt putting the infected side down, then rapid control and isolation; rapid-sequence induction with cricoid pressure is an alternative. Large DLT with the bronchial lumen in the side opposite the BPF, position checked by fiberoptic scope and cuffs checked; suction the tracheal (diseased-side) lumen often. Keep a functioning chest tube unclamped until the lung is isolated; positive pressure without a chest tube can cause tension pneumothorax.",
    maintenance:
      "O₂ with isoflurane 1.0–1.5% (less with an epidural); no N₂O; FiO₂ 0.5–1.0. Ventilate only the healthy lung; a large BPF leak may prevent ventilating the diseased lung once the chest is open; high-frequency ventilation shows no benefit and can enlarge the BPF. Epidural: 2% lidocaine with 1:200,000 epinephrine or 0.25% bupivacaine hourly (thoracic 3–5 mL, lumbar 5–10 mL) or by infusion; hydromorphone 0.4–1 mg thoracic or 1–1.5 mg lumbar at least 1 h before the end. Avoid hypervolemia (right heart failure, pulmonary edema); replace blood with crystalloid 3:1 or colloid 1:1; ephedrine 5–10 mg or phenylephrine 50–100 mcg for epidural hypotension.",
    positioning:
      "Usually lateral. Lateral: axillary roll, upper arm on an airplane holder, arms not hyperextended, oximeter on the down arm to detect compression; pad pressure points, eyes, ears and genitals.",
    concerns:
      "Contamination of the healthy lung, tension pneumothorax with a BPF, infectious TB or fungal disease, bleeding, postoperative paradoxical motion and hypoxemia.",
    postop:
      "Inflate the lungs gradually to 30 cm H₂O before closure. Extubate in the OR; if ventilation is needed exchange the DLT for a single-lumen tube, or with a persisting BPF ventilate selectively through the DLT (smaller tidal volume to the BPF side, or pressure control). A functioning chest tube prevents tension pneumothorax; watch for aspiration pneumonia in the dependent lung. Multimodal analgesia; dexamethasone and ondansetron. ICU.",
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
    procedure:
      "Exudative phase: chest tube ± intrapleural tPA. Fibrinopurulent: VATS drainage and decortication (three ports, lateral; much irrigation). Organized: open thoracotomy decortication (substantial blood and fluid loss; lung reexpanded often to find the plane; moderate air leak after). Too ill for thoracotomy: rib resection (6 cm) with a 50 Fr or larger tube, an Eloesser skin flap, or a Clagett window after pneumonectomy (2–3 ribs removed, skin sewn to pleura). Eloesser/Clagett about 2 h, blood loss about 100 mL, wound left open. Antibiotics by culture.",
    preop:
      "Chronically ill, septic or cachectic; often a bronchopleural fistula after lung resection (especially pneumonectomy), penetrating injury or a ruptured bulla. Ipsilateral lung collapse, impaired hypoxic vasoconstriction, mediastinal shift (ECG changes). Ask the surgeon to drain the empyema under local anesthesia, sitting up, before induction where possible; CXR to judge drainage; look at the CT for airway obstruction that would hinder the DLT. Lambert-Eaton syndrome with lung cancer (succinylcholine resistance, nondepolarizer sensitivity). No epidural if bacteremic, septic or with neurologic problems. Transfuse for Hct under 25% (under 30% with CAD). Midazolam 0.5–2 mg IV if anxious; acetaminophen 1000 mg PO.",
    room: "Standard monitors ± arterial line, ± CVP or PA catheter. IV 16–18 gauge × 1. Large DLT and fiberoptic scope; suction ready for the diseased lumen.",
    airway:
      "Protect the healthy lung. With a significant BPF consider inhalational induction (sevoflurane); semi-Fowler with a lateral tilt putting the infected side down, then rapid control and isolation; rapid-sequence induction with cricoid pressure is an alternative. Large DLT with the bronchial lumen in the side opposite the BPF, position checked by fiberoptic scope and cuffs checked; suction the tracheal (diseased-side) lumen often. Keep a functioning chest tube unclamped until the lung is isolated; positive pressure without a chest tube can cause tension pneumothorax.",
    maintenance:
      "O₂ with isoflurane 1.0–1.5% (less with an epidural); no N₂O; FiO₂ 0.5–1.0. Ventilate only the healthy lung; a large BPF leak may prevent ventilating the diseased lung once the chest is open; high-frequency ventilation shows no benefit and can enlarge the BPF. Epidural: 2% lidocaine with 1:200,000 epinephrine or 0.25% bupivacaine hourly (thoracic 3–5 mL, lumbar 5–10 mL) or by infusion; hydromorphone 0.4–1 mg thoracic or 1–1.5 mg lumbar at least 1 h before the end. Avoid hypervolemia (right heart failure, pulmonary edema); replace blood with crystalloid 3:1 or colloid 1:1; ephedrine 5–10 mg or phenylephrine 50–100 mcg for epidural hypotension.",
    positioning:
      "Usually lateral. Lateral: axillary roll, upper arm on an airplane holder, arms not hyperextended, oximeter on the down arm to detect compression; pad pressure points, eyes, ears and genitals.",
    concerns:
      "Contamination of the healthy lung, tension pneumothorax with a BPF, sepsis, bleeding during open decortication, air leak.",
    postop:
      "Inflate the lungs gradually to 30 cm H₂O before closure. Extubate in the OR; if ventilation is needed exchange the DLT for a single-lumen tube, or with a persisting BPF ventilate selectively through the DLT (smaller tidal volume to the BPF side, or pressure control). A functioning chest tube prevents tension pneumothorax; watch for aspiration pneumonia in the dependent lung. Multimodal analgesia; dexamethasone and ondansetron.",
    sources: ["jaffe6-5.0"],
    related: ["setup-thoracoplasty", "setup-vats", "setup-lung-resection"],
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
    procedure:
      "Benign stricture (after intubation or tracheostomy), tumor (squamous cell, adenoid cystic), trauma or idiopathic laryngotracheal stenosis; up to 50% of the trachea can be resected. Upper trachea: supine, neck extended, collar incision; the oral tube is pulled back, the surgeon passes a sterile armored tube into the distal trachea across the field, sutures are placed, then the oral tube is advanced across the anastomosis and the neck flexed; a chin-to-chest guardian suture keeps flexion for days. Lower trachea and carina: left lateral, right thoracotomy, OLV (DLT or single-lumen tube in the left main bronchus). Jet ventilation or CPB occasionally. About 4 h; blood loss under 200 mL (cervical) or under 500 mL (thoracotomy); ICU; mortality under 5%. Cefazolin 2 g.",
    preop:
      "Stridor, cough and dyspnea, often misdiagnosed as asthma; fixed obstruction, sometimes with a dynamic part; may be unable to lie flat. PFT with flow-volume loops, CT and bronchoscopy define site, length and caliber, which set the induction plan, tube size and tip position. Carcinoid syndrome, cardiopulmonary disease or a tracheoesophageal fistula may coexist. No sedative premedication with stridor or a critical lesion (best avoided in all). Heliox can reduce resistance before surgery. Plan epidural or paravertebral analgesia for thoracotomy. Acetaminophen 1000 mg PO.",
    room: "Standard monitors; left radial arterial line (BP stays readable during innominate artery compression) and IV in the left arm; right-hand pulse oximeter to detect innominate occlusion. IV 16–18 gauge × 1; balanced salt about 3 mL/kg/h. Laryngoscope blades and uncut tubes of many sizes including 5.0 mm; sterile armored tube and sterile circuit; jet ventilation catheters; heliox if available. Surgeon present with a rigid bronchoscope and ready for tracheostomy below the lesion.",
    airway:
      "Plan by site and severity: proximal or tight lesions, inhalational induction with sevoflurane in O₂ (no N₂O; high concentrations may be needed) or awake fiberoptic intubation; distal or mild lesions, rapid-sequence IV induction. If the tube passes the lesion, start positive pressure; if not, keep spontaneous ventilation for a dynamic obstruction, while fixed lesions tolerate ventilation through a tube above them; gradual dilation with tubes or the rigid bronchoscope may be needed. Carinal resection: sterile tube placed by the surgeon into each bronchus for cross-field ventilation, or jet catheters in the main bronchi.",
    maintenance:
      "TIVA (frequent tube changes and apnea make volatile unreliable): propofol 25–100 mcg/kg/min and remifentanil 0.05–0.2 mcg/kg/min; relaxant once the airway is secure to prevent coughing. FiO₂ 1.0 with apneic oxygenation and continuous oximetry. High-frequency jet ventilation through a small catheter if the tube is in the way (IV anesthesia only). Open-trachea phase: the surgeon puts a sterile tube in the distal trachea and connects a sterile circuit; the original tube is withdrawn above the site with a suture through its tip; suction the distal trachea before the anastomosis; after the posterior row the original tube is pulled through and the distal tube removed. Dexamethasone 6–8 mg for tracheal edema. Cervical approach: parenteral opioids; thoracotomy: epidural or paravertebral as for lobectomy.",
    positioning:
      "Cervical: supine with the neck extended, then flexed for the anastomosis (guardian suture). Thoracic: left lateral decubitus for right thoracotomy, with the usual axillary roll and arm support. Pad pressure points and protect the eyes.",
    concerns:
      "Loss of the airway at induction, during the open-trachea phase or at emergence; innominate artery compression; recurrent and superior laryngeal nerve injury; anastomotic disruption; tracheal edema.",
    postop:
      "Extubate early, awake and breathing but before bucking, since the tube and positive pressure stress the suture line; the guardian suture makes reintubation harder. Check recurrent laryngeal nerve function after high resections. Head up with the neck flexed; racemic epinephrine for edema; reintubate with a small tube under direct or fiberoptic vision. Neck swelling, subcutaneous emphysema and inability to ventilate mean anastomotic disruption: immediate reexploration. Bilateral nerve injury can obstruct the airway and make mask ventilation ineffective. ICU; dexamethasone and ondansetron.",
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
    procedure:
      "Tracheobronchomalacia collapsing more than 80% of the lumen on dynamic CT, usually after a Y-stent trial. Right posterolateral (high) thoracotomy, left lateral; a Y-shaped mesh or biologic membrane is sewn to the membranous wall of the distal trachea, both main bronchi and bronchus intermedius; the airway is usually not entered but sutures can puncture the cuff. Flexible bronchoscopy at the end. 4–6 h; blood loss under 500 mL; ICU; respiratory complications common. Cefazolin 2 g.",
    preop:
      "Older smokers with bronchitis, emphysema, asthma and GERD; constant cough, retained secretions, recurrent infection. PFTs, dynamic CT, awake functional bronchoscopy; ABG with rest dyspnea or poor exercise tolerance (higher risk with PaO₂ under 70 or PaCO₂ over 45). ECG and stress echo as indicated (cardiac disease is common). Hct and type and screen if low; BMP (potassium, creatinine). Glycopyrrolate 0.2 mg IV; midazolam 0.5–2 mg and fentanyl 25–50 mcg if needed, avoiding oversedation. Thoracic epidural at T5–T6 for opioids. Acetaminophen 1000 mg PO.",
    room: "Standard monitors, arterial line, urinary catheter ± CVP or PA catheter; IV 18 gauge plus 16 or 14 gauge. Long wire-reinforced endobronchial tube or left 37–39 Fr DLT, fiberoptic scope. Blood available (rarely needed); phenylephrine and ephedrine.",
    airway:
      "Preoxygenate; propofol 1–2 mg/kg or etomidate 0.3 mg/kg; succinylcholine 1 mg/kg or rocuronium 0.3–0.6 mg/kg; fentanyl 1–2 mcg/kg or remifentanil 0.25–1 mcg/kg. Place the long endobronchial tube over a fiberoptic scope so its tip lies just above the left secondary carina.",
    maintenance:
      "Isoflurane or sevoflurane in O₂ (FiO₂ 1.0); left lung only, VT 4–6 mL/kg, PEEP 5–10 cm H₂O. Cuff inflated while the surgeon works on the posterior trachea and right main bronchus; deflated intermittently, with intermittent ventilation, during work on the left main bronchus. Restrict fluids; vasopressors for MAP. Stop surgery to reoxygenate if hypoxic; normalize ETCO₂ before proceeding.",
    positioning:
      "Left lateral decubitus: axillary roll (check radial pulses), upper arm on an airplane holder, arm not hyperextended, arterial line or oximeter on the down arm; pad pressure points, eyes, ears and genitals.",
    concerns:
      "Hypoxemia and hypercapnia on single-lung ventilation through a long tube, cuff puncture by sutures, airway irritation and bronchospasm, hypoventilation after surgery.",
    postop:
      "Reverse relaxation and extubate sitting up; ICU for 24 h. Topical lidocaine for cough; nebulized racemic epinephrine or albuterol for bronchospasm, sometimes steroids. Humidified O₂ by mask. Epidural with minimal short-acting opioids to avoid respiratory depression and weak cough. CXR for pneumothorax or mediastinal emphysema. Dexamethasone and ondansetron.",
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
    procedure:
      "Indications: bulla over 30% of the lung, recurrent pneumothorax, dyspnea with compressed lung, recurrent infection. Small apical blebs by VATS wedge; giant bullae often by thoracotomy; stapling with buttressed staple lines (or clamp and suture) for an airtight closure; pleural abrasion or pleurectomy. Usually lateral. 1–3 h; blood loss under 500 mL; air leak in 20% or more with giant bullae; ICU or intermediate care for giant bullae. Cefazolin 2 g.",
    preop:
      "Bleb patients: young, healthy, normal lung function, history of repeated pneumothorax. Bullous emphysema: end-stage COPD, CO₂ retention ± hypoxemia, pulmonary hypertension and RV dysfunction; alpha-1 antitrypsin deficiency in some. CXR (pneumothorax?), CT for bilateral disease and airway anomalies, PFT and ABG baseline, ECG. Transfuse for Hct under 25% (30% with CAD); crossmatch 2 units. Midazolam 1–2 mg IV only if anxious and not in distress; minimize sedation if an epidural is planned. Acetaminophen 1000 mg PO.",
    room: "Standard monitors and arterial line; ± CVP, PA catheter or TEE with severe cardiac disease. IV 16 gauge × 1; balanced salt 1–2 mL/kg/h (excess fluid risks right heart failure). DLT (essential for bilateral disease) or blocker (enough for unilateral), fiberoptic scope; chest tube set ready. Ephedrine 5–10 mg and phenylephrine 50–100 mcg.",
    airway:
      "Minor blebs: standard induction. Major or bilateral bullae: establish lung isolation before positive pressure, by awake intubation (difficult with a DLT), an induction that keeps spontaneous ventilation (inhalational or IV), or a true rapid-sequence intubation if the airway is easy; confirm isolation with the fiberoptic scope before any positive pressure. A chest tube must go in quickly if a bulla ruptures.",
    maintenance:
      "Volatile with epidural, local anesthetic or IV opioids; never N₂O (bullae contain air). Pressure control with low tidal volumes, inspiratory pressure as low as possible (about 10 cm H₂O, under 20), permissive hypercapnia (PaCO₂ 50–70 mm Hg). Auto-PEEP: treat bronchospasm, low rate and long expiration, applied PEEP with caution. Hypoxemia: CPAP to the operative lung; CPB in extreme cases. Tension pneumothorax can occur on either side at induction, on the ventilated side once the chest is open, and either side after surgery: rising pressures, tracheal shift, wheeze, collapse.",
    positioning:
      "Usually lateral. Lateral decubitus (VATS): axillary roll, upper arm on an airplane holder, arms not hyperextended; pad pressure points, eyes, ears and genitals.",
    concerns:
      "Tension pneumothorax or pulmonary tamponade from positive pressure, bronchopleural-cutaneous fistula after a chest tube, hypoxemia and hypercarbia, right heart failure from fluid.",
    postop:
      "Reexpand under direct vision to check for air leaks; extubate early (lung function is better than before surgery, unlike other resections), fully reversed and wide awake. ABG if breathing is poor. Thoracoscopy: parenteral opioids, intrapleural local anesthetic and single-shot paravertebral blocks; open: epidural. Dexamethasone and ondansetron; CXR.",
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
    procedure:
      "Resection of 15–30% of lung volume (diseased, upper lobe predominant) to restore elastic recoil: median sternotomy (supine, about 2 h) or bilateral VATS (lateral, about 1 h per side, turned and redraped between sides); staple lines buttressed with bovine pericardium; inspiratory pressures over 20 cm H₂O avoided; the anesthesiologist may be asked to compare inspired and expired volumes for leak. Chest tubes to water seal, not suction. Mortality up to 5–10%. Bronchoscopic: one-way endobronchial valves (usually sedation) or coils (usually GA). Selection: age under 75, no smoking for 6 months, FEV₁ over 30–35%, PaCO₂ under 50, TLC over 100%, mean PAP under 35 mm Hg.",
    preop:
      "Chronically ill on steroids, bronchodilators and home O₂; breath sounds distant; pulmonary hypertension and RV dysfunction; CAD, PVD, cerebrovascular disease. PFTs (TLC and RV over 120%), V/Q scan, CT, 6-minute walk, ABG (hypoxemia, hypercarbia); echo or right heart catheterization as indicated. No sedative or opioid premedication (CO₂ retainers). Place and test the epidural before surgery. Acetaminophen 1000 mg PO.",
    room: "Standard monitors, arterial line, urinary catheter, CVP and/or PA catheter (by pulmonary hypertension, RV function and CAD). ABGs: baseline, during sternotomy, 15 min into OLV on each lung, at closure and before extubation. IV 14–16 gauge × 1; balanced salt 1–2 mL/kg/h; autologous blood for Hct under 30%; colloid for minor loss. DLT (preferred with bilateral disease) or blocker; in-line spirometry; ephedrine, phenylephrine, dopamine.",
    airway:
      "Standard induction; DLT or blocker is required to ventilate each lung selectively (DLT preferred for severe bilateral disease).",
    maintenance:
      "Volatile and/or propofol; no IV opioids or sedatives (remifentanil infusion is the exception); epidural local anesthetic. Two-lung: VT 6–10 mL/kg, PIP under 25 cm H₂O (PCV), low rate, long expiration. OLV: PCV, VT 4–8 mL/kg, RR 6–10, PaCO₂ 50–70 mm Hg, PIP 15–20 cm H₂O; watch compliance (the ventilated lung is emphysematous too); applied PEEP only with care; CPAP to the nonventilated lung if needed. Falling BP with rising PIP suggests dynamic hyperinflation (pulmonary tamponade); pressors (ephedrine, phenylephrine, dopamine) may be needed for stability. Higher CO₂ can cause pulmonary hypertension, RV failure and tachyarrhythmias.",
    positioning:
      "Open: supine for sternotomy. VATS: lateral decubitus for each side in turn, with axillary roll and upper arm support; pad pressure points, eyes, ears and genitals.",
    concerns:
      "Dynamic hyperinflation and tamponade, pneumothorax of the ventilated lung, air leaks, hypercarbia with RV failure, failure to wean at emergence, mucus plugging.",
    postop:
      "Emergence is critical: avoid coughing and straining (air leaks); options include deep extubation or deep conversion to pressure support; assist until wide awake, warm and comfortable, often 1–2 h in the OR; mask-assisted ventilation with O₂; sit up; suction (mucus plugging can be catastrophic). If ventilation is needed, change the DLT to a single-lumen tube and use pressure support with low CPAP. ICU. Epidural opioid and local anesthetic infusion; hydromorphone 0.2–0.5 mg IV boluses with caution and ketorolac 30 mg for breakthrough pain.",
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
    procedure:
      "One lung per session (the other days or weeks later): after induction a DLT is placed and confirmed; the lung is filled and drained with warmed saline in 500–1000 mL aliquots, often 9–12 L in all until the effluent clears, with chest percussion and table tilting to spread the fluid. Do not overdistend; keep a running tally of fluid in and out. About 45 min per side; no blood loss; usually PACU to home. Also used for refractory asthma, cystic fibrosis, bronchiectasis, lipoid pneumonia, silicosis and radioactive dust. Risks: spillage into the ventilated lung, pneumothorax or hydrothorax, atelectasis.",
    preop:
      "Usually ages 17–35: cough, dyspnea, fatigue, diffuse crackles; restrictive PFTs with low DLCO; ABG with hypoxemia and respiratory alkalosis, raised A-a gradient (LDH tracks severity); some on home O₂ or with COPD. Indications: exertional dyspnea, room-air PaO₂ under 60 mm Hg, shunt over 10–12%. V/Q scan to lavage the worse lung first; if equal, lavage the left first so the larger right lung ventilates. Treat infection; stop smoking 6–8 weeks before. Avoid heavy sedation; O₂ after premedication may be needed.",
    room: "Standard monitors and arterial line; CVP or PA catheter only for comorbidities (a PA catheter floated to the lavaged lung allows balloon occlusion to reduce shunt). IV 18 gauge × 1; balanced salt 1–2 mL/kg/h. Largest DLT and fiberoptic scope; warmed lavage saline hung 30 cm above the midaxillary line (higher or pressurized instillation can cause pulmonary edema); measured inflow and outflow; warming (hypothermia over hours). VA or VV bypass or ECMO has been used when OLV is impossible.",
    airway:
      "Thorough preoxygenation (FeO₂ over 90%), standard induction, largest DLT that fits; confirm position with the fiberoptic scope and test the cuff seal against pressures up to 50 cm H₂O. Record baseline compliance, airway pressures and ABG for each lung.",
    maintenance:
      "FiO₂ 1.0 with sevoflurane or TIVA (propofol and remifentanil); full relaxation (coughing or movement can cause spillage). Filling the lavaged lung reduces shunt (SpO₂ rises) and raises PVR (cardiac output falls); draining does the opposite. Any fall in compliance or rise in pressure of the ventilated lung suggests spillage. Hypoxemia: suction the DLT, PEEP to the ventilated lung, check position, two-lung ventilation, PA balloon if present; stop instilling if the DLT is malpositioned. Spillage: lavaged side down and head down, suction the ventilated lung, drain the lavaged lung, then two-lung ventilation with PEEP; stop if severe.",
    positioning:
      "Supine is a compromise (some keep the lavaged lung dependent to protect the other lung, others nondependent for better matching); repositioning may be needed to drain retained fluid; guard against DLT displacement. Pad pressure points and protect the eyes.",
    concerns:
      "Spillage into the ventilated lung, hypoxemia on OLV, hemodynamic swings with filling and draining, hypothermia, pulmonary edema from pressurized instillation, pneumothorax or hydrothorax.",
    postop:
      "Suction the lavaged lung thoroughly; resume two-lung ventilation; recruit the lavaged lung with a short period of higher pressure or PEEP (surfactant has been washed out), protecting the other lung from barotrauma. Extubate after reversal; if spillage occurred, change to a single-lumen tube for ventilation, or keep the DLT if differential ventilation is needed. CXR; small pneumothorax or hydrothorax treated conservatively. Acetaminophen or ketorolac 30 mg for chest wall pain from percussion.",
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
    procedure:
      "Curvilinear ultrasound bronchoscope samples mediastinal and hilar node stations 2R, 2L, 4R, 4L, 7, 10R, 10L, 11R and 11L with a 22-gauge needle (about 10 passes per node) under ultrasound and Doppler guidance; a cytopathologist examines samples in the room. By pulmonologists (often sedation and topical) or thoracic surgeons (often GA for immobility near vessels); may convert to mediastinoscopy. Under 1 h; PACU to home; mortality under 0.1%; pneumothorax and airway bleeding rare. No antibiotic needed.",
    preop:
      "Lung cancer, lymphoma or sarcoidosis. A mass compressing the airway or vessels: proceed as for an anterior mediastinal mass. PFTs with flow-volume loops if airway compression is possible; ABG with rest dyspnea or poor tolerance (higher risk with PaO₂ under 70, PaCO₂ over 45); ECG and stress echo as indicated. Lambert-Eaton syndrome: monitor blockade. Hct; type and screen if the node abuts a vessel; BMP. Glycopyrrolate 0.2 mg IV; midazolam 0.5–2 mg and fentanyl 25–50 mcg if needed.",
    room: "Standard monitors ± arterial line; pulse oximeters on both hands; ECG electrodes away from the sternum (emergency sternotomy); BP cuff or arterial line on the left (possible mediastinoscopy with innominate compression). IV 18 gauge minimum; balanced salt 2 mL/kg/h. LMA or i-gel size 3 or larger and large endotracheal tubes; angled bronchoscopy adaptor; topical lidocaine; epinephrine solution for bleeding.",
    airway:
      "Preoxygenate; propofol 1–2 mg/kg or etomidate 0.3 mg/kg; succinylcholine 1 mg/kg or rocuronium 0.3–0.6 mg/kg; fentanyl 1–2 mcg/kg or remifentanil 0.25–1 mcg/kg. LMA or i-gel for upper paratracheal nodes; endotracheal tube 8.5 mm (women) or 9.0 mm (men) for lower nodes, large enough not to damage the probe balloon. Sedation with topical anesthesia and nerve blocks is the alternative.",
    maintenance:
      "TIVA, because the slit adaptor seal leaks. High fresh gas flow with manual or pressure-controlled ventilation; ETCO₂ is unreliable, so pause between biopsies and close the leak to check it. Topical local anesthetic before intubation or during the procedure reduces later cough. Hypoxemia: stop and reoxygenate. Minor bleeding responds to epinephrine irrigation; major bleeding may need emergency sternotomy or thoracotomy.",
    positioning:
      "Supine with arms tucked, usually turned 90° from the anesthesia machine; head stabilized on a gel ring. Pad pressure points and protect the eyes.",
    concerns:
      "Leak and hypoventilation, hypoxemia during passes, vascular puncture and bleeding, airway compression by a mediastinal mass, cough and bronchospasm.",
    postop:
      "Reverse relaxation and extubate sitting up, with remifentanil 0.03–0.05 mcg/kg/min for a smooth wake-up. Humidified O₂. Topical lidocaine for cough; racemic epinephrine or albuterol for bronchospasm, occasionally steroids. Minimal analgesia. CXR for pneumothorax or mediastinal emphysema.",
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
    procedure:
      "Diagnostic and therapeutic flexible bronchoscopy (inspection, transbronchial biopsy, lavage); often done by pulmonologists with topical anesthesia and sedation. Laser ablation, stents and balloon dilation need GA. Under GA the scope goes through an 8.0 mm or larger tube; often done through a single-lumen tube before lung resection. Under 30 min; PACU to home. Risks: barotrauma, airway obstruction, pneumothorax.",
    preop:
      "From asymptomatic to severe distress; lung cancer, hemoptysis, airway obstruction, foreign body, papillomatosis. ABG with distress, rest dyspnea or poor tolerance (higher risk with PaO₂ under 70 mm Hg or PaCO₂ over 45); PFT with flow-volume loop for airway lesions; CXR; ECG; cardiology input for unstable or poorly controlled disease. Lambert-Eaton syndrome with lung cancer: succinylcholine resistance, nondepolarizer sensitivity; use a nerve stimulator. Hct; type and cross only if bleeding risk is high. Anxious patients, those with respiratory compromise, and those with reflux or aspiration risk are poor candidates for awake bronchoscopy. Glycopyrrolate 0.2 mg IV; light sedation only.",
    room: "Standard monitors; IV 18 gauge × 1; balanced salt 2 mL/kg/h (restrict). Lidocaine 4% spray or nebulizer, viscous 4%, 2% for blocks and 1% through the scope; Krause forceps and pledgets; Patil-Syracuse mask; Ovassapian airway; resuscitation equipment for local anesthetic toxicity. Tubes 8.0 mm or larger, or ProSeal LMA size 2.5 or larger; pediatric scope if the tube is under 8.0 mm.",
    airway:
      "Sedated: midazolam 1–2 mg and/or fentanyl 50–100 mcg IV; nasal route often better tolerated. Transtracheal block: needle through the cricothyroid membrane, aspirate air, inject 2% lidocaine 2–4 mL and withdraw quickly (the cough spreads it). Superior laryngeal nerve blocks: needle anterior to the superior cornu of the thyroid cartilage, aspirate, 2% lidocaine 2 mL each side. Topical: 4% lidocaine to palate, pharynx, larynx and trachea, gargled viscous lidocaine, pledgets in each piriform fossa; 1% lidocaine through the scope channel for the trachea. GA: almost any technique, including LMA (lets the proximal airway be seen).",
    maintenance:
      "Sedation or GA as above, 100% O₂ through a Patil-Syracuse mask when awake. Limit suctioning through the scope (it lowers FiO₂ and FRC and causes hypoxemia). Under GA the scope in the tube raises resistance and can cause intrinsic PEEP, dynamic hyperinflation and hypotension (tamponade).",
    positioning:
      "Supine, as in Jaffe's summary for all bronchoscopy; pad pressure points and protect the eyes. The shoulder roll is for rigid bronchoscopy only.",
    concerns:
      "Local anesthetic toxicity, hypoxemia from suctioning, aspiration, intrinsic PEEP with the scope in the tube, bleeding after biopsy, pneumothorax.",
    postop:
      "Nothing by mouth for several hours if blocks or topical anesthesia removed the gag reflex. Minimal pain. CXR in recovery for atelectasis, pneumothorax and mediastinal emphysema; humidified O₂.",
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
    procedure:
      "Rigid bronchoscopy for hemoptysis, dilation of strictures, mechanical or laser debulking, stents and foreign bodies: head and neck extended, eyes, teeth and gums protected, epiglottis lifted without levering on the teeth; ventilation through the side arm (no cuff; high volumes), interrupted when the lens is removed for suction or biopsy; Venturi jet for long lens-off periods. Nd:YAG laser (through rigid or flexible scopes) ablates central tumors; CO₂ laser for superficial upper airway lesions; photodynamic therapy has no fire risk. Under 30 min (rigid) to about 1 h (laser); mortality about 5% for laser cases. Risks: tooth damage, tracheal laceration, pneumomediastinum, esophageal perforation, airway fire, hemorrhage, perforation.",
    preop:
      "From asymptomatic to severe distress; lung cancer, hemoptysis, airway obstruction, foreign body, papillomatosis. ABG with distress, rest dyspnea or poor tolerance (higher risk with PaO₂ under 70 mm Hg or PaCO₂ over 45); PFT with flow-volume loop for airway lesions; CXR; ECG; cardiology input for unstable or poorly controlled disease. Lambert-Eaton syndrome with lung cancer: succinylcholine resistance, nondepolarizer sensitivity; use a nerve stimulator. Hct; type and cross only if bleeding risk is high. Laser debulking is usually for an unresectable central airway mass: study CXR and CT (site and severity), PFTs with flow-volume loops and ABG to choose tube size and judge the risk of obstruction at induction. Transfuse for Hct under 25% (30% with CAD). Minimal premedication; avoid respiratory depressants; glycopyrrolate.",
    room: "Standard monitors; IV 14–16 gauge × 1–2 (perforation of a major vessel can cause massive bleeding); balanced salt 1–2 mL/kg/h. Rigid bronchoscopes, jet (Sanders) or high-frequency ventilator; laser-safe tubes (saline cuff with methylene blue, no petroleum lubricant), laser eye shields for the patient and staff glasses, filter masks; bronchial blocker, uncut tubes and a DLT for bleeding; topical epinephrine; transcutaneous CO₂ or ABGs for long cases (ETCO₂ is diluted at the sample port).",
    airway:
      "Distal or no obstruction: standard induction. Proximal obstruction: awake bronchoscopy to judge intubation; awake fiberoptic intubation is safest; inhalational induction with spontaneous ventilation for less severe obstruction; no relaxant until the airway is secured. Rigid bronchoscopy: preoxygenate well; standard or rapid-sequence induction with succinylcholine 1 mg/kg or rocuronium 0.3–0.6 mg/kg; little opioid (consider remifentanil 1 mcg/kg).",
    maintenance:
      "TIVA preferred (suctioning makes volatile delivery unreliable and pollutes the room): propofol 50–150 mcg/kg/min and remifentanil 0.1–0.3 mcg/kg/min. Relaxation is required for rigid bronchoscopy and laser use (short-acting nondepolarizer, or a succinylcholine infusion 1 g/250 mL with phase II block above 5–6 mg/kg). Side-arm ventilation by hand with flows up to 20 L/min; hyperventilate before apneic periods; adjust for one-lung ventilation when the scope enters a bronchus; O₂ flush dilutes the volatile. Jet or high-frequency ventilation needs TIVA and gives variable FiO₂. During laser: air-O₂ with FiO₂ under 0.4 (Jaffe also gives 0.30), no N₂O. Hypoxemia: surgeon withdraws into the trachea or stops; remove the scope and ventilate by mask or tube if it persists. Major bleeding: uncut tube or DLT into the healthy bronchus, blocker, thoracotomy. Airway fire: stop ventilation, remove O₂, remove the tube, saline, suction, mask then reintubate, bronchoscopy, consider steroids. Venous air embolism: stop the laser, aspirate if possible, volume and vasopressors.",
    positioning:
      "Supine with a shoulder roll and head and neck extended for rigid bronchoscopy; protect eyes (laser shields), teeth and gums; pad pressure points.",
    concerns:
      "Complete obstruction at induction, hypoxemia and hypercarbia (ETCO₂ unreliable), airway fire, massive bleeding, perforation with pneumothorax, pneumomediastinum or tamponade, venous air embolism.",
    postop:
      "Secure the airway with an LMA, i-gel or tube at the end until awake with reflexes; emergence can be stormy (coughing up blood and secretions); early suction and lidocaine 1 mg/kg IV; remifentanil helps a smooth wake-up. Recover sitting with humidified O₂. Dexamethasone 6–8 mg for airway edema, nebulized racemic epinephrine; edema, bleeding or obstruction can appear up to 48 h later. CXR. Dexamethasone and ondansetron for PONV.",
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
    procedure:
      "Median sternotomy (removes all anterior mediastinal tissue), upper sternal split (manubrium only; neck extended, shoulder roll), transcervical (collar incision, sternal lifting retractor, thymic vein clipped), or VATS/robotic (supine with a bump and arm abducted). Usually no OLV, though a blocker or DLT may be requested; small suction drain. 1–2 h; blood loss under 500 mL; ICU with attention to strength; mortality under 5%. Phrenic nerve injury, pneumothorax (usually right), hemothorax. Cefazolin 2 g. Resume medications as soon as possible.",
    preop:
      "Weakness and fatigability, ptosis, diplopia, dysphagia, dysarthria; up to 50% of thymomas have myasthenia, over 85% of myasthenics have thymic abnormality; thymoma may compress (see mediastinal mass); other autoimmune disease in 10–15% (TSH, adrenal); rare cardiomyopathy. Baseline spirometry and hand and inspiratory strength. Leventhal predictors of postop ventilation (not widely validated): disease over 6 yr, chronic lung disease, pyridostigmine over 750 mg/day, VC under 2.9 L; also steroids and prior respiratory failure; warn the patient. Drugs: azathioprine may antagonize blockade; cyclosporine may prolong it. Excess anticholinesterase causes cholinergic crisis (weakness with miosis, worse after edrophonium 10 mg). Plasmapheresis (4–8 treatments for worsening disease) at least 24 h before surgery; it lowers plasma cholinesterase (longer succinylcholine and ester local anesthetic effect). Pyridostigmine: hold or halve in mild disease; give the usual dose in severe or dependent disease. Steroid cover: hydrocortisone up to 100 mg IV then 100 mg every 8 h for 24 h (new steroids can worsen weakness). No premedication (midazolam 0.5–1 mg at most); consider aspiration prophylaxis.",
    room: "Standard monitors and nerve stimulator; IV 18 gauge × 1 (leg access if bleeding is expected); balanced salt 1–2 mL/kg/h. EZ-Blocker or DLT if lung isolation is requested. Thoracic epidural for the transsternal approach. Cisatracurium, rocuronium and sugammadex available; atropine.",
    airway:
      "Inhalational induction with sevoflurane and no relaxant (aspiration risk with severe bulbar weakness), or propofol with remifentanil 1–2 mcg/kg and no relaxant. If succinylcholine is essential: 1.5–2.0 mg/kg (myasthenics are resistant), with prolonged weakness after, and anticholinesterases prolong it.",
    maintenance:
      "Volatile usually gives enough relaxation with the baseline weakness. If a relaxant is needed: about one-tenth ED95 titrated to one twitch, e.g., cisatracurium 20–30 mcg/kg every 15–20 min or 1–3 mcg/kg/min; judicious rocuronium with sugammadex. Avoid drugs that weaken further (antiarrhythmics, calcium channel blockers, diuretics, aminoglycosides, magnesium, iodinated contrast), temperature extremes, hypokalemia and hypophosphatemia. Spontaneous ventilation is possible for cervical thymectomy with normal ventilatory function; sternotomy or poor reserve needs controlled ventilation.",
    positioning:
      "Supine; neck extended with a shoulder roll for the upper sternal split; for VATS a bump under the operative side with the arm abducted. Pad pressure points and protect the eyes.",
    concerns:
      "Unpredictable relaxant response, postoperative respiratory failure, myasthenic or cholinergic crisis, aspiration with bulbar weakness, phrenic nerve injury, compression by a thymoma.",
    postop:
      "Extubate fully awake with head lift for 5 s, MIF more negative than −25 cm H₂O, VT over 5 mL/kg and full twitch recovery; some need ventilation. Follow MIF and VT whether intubated or not. Anticholinesterase need usually falls: reduce the daily dose by about 20%. Cholinergic crisis (salivation, sweating, lacrimation, cramps, urinary frequency, fasciculations, weakness, small pupils): atropine ± ventilation; edrophonium improves myasthenic but not cholinergic weakness. Grip strength and sustained head lift. Multimodal analgesia limiting opioids (anticholinesterases potentiate morphine); epidural opioid after sternotomy. CXR; chest tube if the pleura was opened.",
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
    procedure:
      "Anterior: thymic tumors, germ cell tumors (chemotherapy first; resect residual nonseminoma), lymphoma (usually biopsy only), substernal goiter (usually through the neck); sternotomy, VATS or robotic. Middle and posterior (lymph node, bronchogenic cysts, neurogenic tumors, rare mediastinal pheochromocytoma needing adrenergic preparation): thoracotomy, VATS or robotic. Pericardium, lung or one phrenic nerve may be taken en bloc; great vessel invasion is harder. About 2 h; blood loss under 500 mL; often ICU.",
    preop:
      "Two groups: with or without a significant anterior mediastinal mass that can cause airway obstruction or cardiovascular collapse at induction; plan with the surgeon, and if GA is a major threat, look for a less invasive biopsy site. Ask about lying flat, cough, dyspnea and the position they prefer (the safe position); look for cyanosis, wheeze or stridor upright and supine. SVC syndrome (facial and upper-body swelling, supine dyspnea, headache, confusion) brings airway edema and possibly raised ICP. Supine CT shows airway and vascular compression (over 50% tracheal compression is higher risk); flow-volume loops (intrathoracic masses limit expiration); echo for heart, PA or pericardial compression (tamponade). Surgery may be delayed for radiation or chemotherapy. Carotid disease raises stroke risk with innominate compression. Lambert-Eaton syndrome with lung cancer; thyroid disease and paraneoplastic syndromes. No sedation if obstruction is possible (otherwise midazolam 1–2 mg); antisialagogue for awake intubation; heliox for critical obstruction. Germ cell tumors treated with bleomycin: plan FiO₂ under 40%.",
    room: "Standard monitors ± arterial line, ± CVP or PA catheter (via the femoral vein with SVC syndrome; invasive monitors for large masses). BP cuff on the left arm; arterial line and pulse oximeter on the right (innominate compression shows as loss of the right radial pulse with a normal ECG; do not treat it as hypotension or arrest); oximeters on both hands. IV 14–16 gauge × 1, in a leg with SVC syndrome; balanced salt 1–2 mL/kg/h; blood in the room. Reinforced tubes; rigid bronchoscope and a surgeon able to use it in the room. Epidural if thoracotomy is planned.",
    airway:
      "Consider awake fiberoptic intubation if symptomatic supine; otherwise mask induction with sevoflurane in O₂, breathing spontaneously, in the safe position. Relaxants in high-risk patients can precipitate obstruction and collapse. Use a reinforced tube past compressed airway. If obstruction occurs, turn lateral or prone, and the surgeon bypasses it with the rigid bronchoscope. If percutaneous CPB is needed it must be planned and used electively; salvage CPB rarely succeeds. Rigid bronchoscopy may not relieve the obstruction, so use only short-acting or no relaxant.",
    maintenance:
      "O₂ with isoflurane 1–1.5% or sevoflurane 1.5–2.5%; no N₂O (especially during OLV); short-acting relaxant and opioid as indicated. Bleomycin-treated germ cell tumors: FiO₂ under 40%. Head-up reduces compression but raises venous air embolism risk (watch ETCO₂ and end-tidal N₂); with SVC obstruction avoid head-down with positive pressure (airway edema after extubation).",
    positioning:
      "Supine (head-up helps with an anterior mass) or lateral for thoracotomy; pad pressure points and protect the eyes.",
    concerns:
      "Airway collapse or cardiovascular collapse at induction, position change or emergence; SVC syndrome; innominate compression; bleeding; bleomycin lung toxicity; air embolism.",
    postop:
      "Extubate in the OR; obstruction can also appear at emergence. Tracheomalacia after a long-standing mass (e.g., goiter); bilateral recurrent laryngeal nerve injury can obstruct the airway and defeat mask ventilation; phrenic injury. Multimodal analgesia ± epidural. CXR in every patient.",
    sources: ["jaffe6-5.0"],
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
    procedure:
      "Cervical mediastinoscopy through a low cervical incision along the pretracheal plane samples pretracheal, paratracheal and anterior subcarinal nodes; anterior mediastinotomy (Chamberlain; 3rd costal cartilage, 2nd interspace parasternal) reaches aortopulmonary nodes without entering the pleura. Nodes are aspirated before biopsy. Contraindicated with thoracic aneurysm or SVC obstruction; relative contraindications are prior mediastinoscopy or radiation. About 1 h; minimal blood loss but major vascular injury possible; same-day discharge (overnight after Chamberlain); mortality under 0.1%. Rare: pneumothorax, vocal cord paralysis, esophageal perforation, tracheal laceration. Cefazolin 2 g.",
    preop:
      "Two groups: with or without a significant anterior mediastinal mass that can cause airway obstruction or cardiovascular collapse at induction; plan with the surgeon, and if GA is a major threat, look for a less invasive biopsy site. Ask about lying flat, cough, dyspnea and the position they prefer (the safe position); look for cyanosis, wheeze or stridor upright and supine. SVC syndrome (facial and upper-body swelling, supine dyspnea, headache, confusion) brings airway edema and possibly raised ICP. Supine CT shows airway and vascular compression (over 50% tracheal compression is higher risk); flow-volume loops (intrathoracic masses limit expiration); echo for heart, PA or pericardial compression (tamponade). Surgery may be delayed for radiation or chemotherapy. Carotid disease raises stroke risk with innominate compression. Lambert-Eaton syndrome with lung cancer; thyroid disease and paraneoplastic syndromes. No sedation if obstruction is possible (otherwise midazolam 1–2 mg); antisialagogue for awake intubation; heliox for critical obstruction.",
    room: "Standard monitors ± arterial line, ± CVP or PA catheter (via the femoral vein with SVC syndrome; invasive monitors for large masses). BP cuff on the left arm; arterial line and pulse oximeter on the right (innominate compression shows as loss of the right radial pulse with a normal ECG; do not treat it as hypotension or arrest); oximeters on both hands. IV 14–16 gauge × 1, in a leg with SVC syndrome; balanced salt 1–2 mL/kg/h; blood in the room. Reinforced tubes; rigid bronchoscope and a surgeon able to use it in the room.",
    airway:
      "Standard induction when no significant mass. With an anterior mass: Consider awake fiberoptic intubation if symptomatic supine; otherwise mask induction with sevoflurane in O₂, breathing spontaneously, in the safe position. Relaxants in high-risk patients can precipitate obstruction and collapse. Use a reinforced tube past compressed airway. If obstruction occurs, turn lateral or prone, and the surgeon bypasses it with the rigid bronchoscope. If percutaneous CPB is needed it must be planned and used electively; salvage CPB rarely succeeds.",
    maintenance:
      "O₂ with isoflurane 1–1.5% or sevoflurane 1.5–2.5%; no N₂O (especially during OLV); short-acting relaxant and opioid as indicated. Bleomycin-treated germ cell tumors: FiO₂ under 40%. Head-up reduces compression but raises venous air embolism risk (watch ETCO₂ and end-tidal N₂); with SVC obstruction avoid head-down with positive pressure (airway edema after extubation). Bleeding: tamponade through the scope; emergency sternotomy or thoracotomy for major vascular injury. Tracheal collapse may need the rigid bronchoscope; airway rupture needs immediate thoracotomy.",
    positioning:
      "Supine, head up (reduces mass effect but raises air embolism risk, especially breathing spontaneously); pad pressure points and protect the eyes.",
    concerns:
      "Innominate artery compression (false hypotension, stroke), major vessel bleeding, air embolism, tracheal injury or collapse, recurrent laryngeal nerve injury, pneumothorax.",
    postop:
      "Extubate in the OR; if recurrent laryngeal nerve injury is suspected, look at the cords breathing spontaneously at extubation (bilateral injury can obstruct the airway). Acetaminophen and parenteral opioids; CXR in all for pneumothorax.",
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
    procedure:
      "Full CPB drains systemic venous return from the right atrium (dual-stage or bicaval cannulas) to a reservoir, through a membrane oxygenator and back to the ascending aorta (or subclavian, innominate or femoral artery). Partial CPB and left heart bypass are used for the descending and thoracoabdominal aorta. Mild (32–35 °C), moderate (28–32 °C) or deep (under 28 °C) hypothermia; deep hypothermic circulatory arrest, or antegrade or retrograde cerebral perfusion, for arch repair. Myocardial protection with hyperkalemic cardioplegia, myocardial temperature under 15 °C and a decompressed ventricle; repeated doses. Bypass causes catecholamine release, bleeding, capillary leak, renal dysfunction and immune impairment.",
    preop:
      "Bleeding history; antiplatelet agents, anticoagulants and fibrinolytics raise bleeding risk and should be stopped or reversed where possible; liver or renal disease, hemophilia. PT, PTT, platelet count at minimum. Baseline ACT.",
    room: "Arterial line, CVP or PA catheter, TEE, temperature, urine output, ABGs (inline on bypass). Heparin, protamine, antifibrinolytic (aminocaproic acid 5–10 g then 1 g/h, or tranexamic acid 10–30 mg/kg then 1–10 mg/kg/h), vasopressors, inotropes, pulmonary and coronary vasodilators, defibrillator and pacing.",
    airway:
      "Prebypass: baseline ACT; heparin 3 mg/kg (about 300 U/kg) into the right atrium by the surgeon (preferred) or a central line with back-bleeding confirmed; ACT at 3 min, 400–500 s depending on the circuit. MAP about 70 mm Hg or SBP under 100 for aortic cannulation (inspect the arterial line for bubbles); venous cannulation can cause atrial arrhythmias and blood loss (give volume). Note pupil size.",
    maintenance:
      "Going on: stop ventilation once there is no pulmonary flow; withdraw the PA catheter 4–5 cm; stop unneeded infusions; ACT over 400 s at 5 min; ABG within 5 min; confirm venous drainage (CVP low) and aortic flow on TEE (no dissection); redose anesthetic and relaxant (e.g., rocuronium 50 mg) against movement and shivering; unilateral pupil dilation suggests inflow into the innominate. On bypass: ACT every 20–30 min (heparin 5000–10,000 U if low); flow 1.2–3 L/min/m², pressure 30–80 with MAP 50–60 mm Hg; alpha-stat; Hct acceptable down to 25; correct K⁺ to about 4.5; glucose hourly, insulin above 160 mg/dL; urine over 1 mL/kg/h (mannitol or furosemide); 28–34 °C. Rewarming: guard against awareness (volatile, midazolam 3–5 mg, opioid) and give relaxant.",
    positioning:
      "Supine; pad pressure points and protect the eyes. Head down for de-airing when the heart has been opened; ventilate once there is pulmonary flow and drain pleural fluid.",
    concerns:
      "Inadequate anticoagulation, aortic dissection at cannulation, awareness during rewarming, air embolism, hyperkalemia, bleeding, protamine reactions (hypotension, pulmonary hypertension, anaphylaxis), failure to wean.",
    postop:
      "Weaning: cross-clamp off long enough to reperfuse; core 36 °C or more; K⁺ 4.5–5.5, normal ionized calcium, Hct 24 or more, acidosis corrected; defibrillate and pace as needed (sinus or AV pacing preferred); fill the heart from the oxygenator and reduce flow over 15–45 s; inotropes and vasodilators as needed; return to bypass for distension or failure. Protamine 1–1.3 mg per 100 U heparin, 10 mg test then over 10–20 min (hypotension: volume, calcium, alpha agonist); ACT back to 90–130 s; SBP up to 120 mm Hg. Bleeding: more protamine 0.5–1 mg/kg if ACT over 150 s; warm to 35 °C or more; PEEP 5–10 cm H₂O (not if hypovolemic); desmopressin 0.3 mcg/kg; aminocaproic acid 50 mg/kg then 25 mg/kg/h or tranexamic acid 10 mg/kg then 1 mg/kg/h for fibrinolysis; platelets 1 unit/10 kg below 100,000; FFP 15 mL/kg if PT or aPTT over 1.5 times control; cryoprecipitate 1 unit/4 kg if fibrinogen under 100 mg/dL. Raise preload and inotropy for chest closure; limit inspiratory pressures.",
    sources: ["jaffe6-6.1"],
    related: ["setup-cabg", "setup-avr", "transfusion", "hemorrhage"],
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
    procedure:
      "Median sternotomy with vein harvest; left internal mammary (about 90% 10-yr patency) and vein grafts (50% diseased at 10 yr), radial and other arterial conduits. Usually all distal anastomoses during one cross-clamp with cardioplegic arrest, then proximal anastomoses on a partial clamp. 3.5–4.5 h; blood loss 500–600 mL; ICU 1–3 days, intubated 6–24 h; mortality 2–4%. Cognitive decline 26% over age 60, MI 3–6%, stroke 2–4%, renal dysfunction. Cefazolin 2 g, repeat every 4 h (3 g over 120 kg). Variants: off-pump, on-pump beating heart, port-access and minimally invasive (section 6.2).",
    preop:
      "High risk: EF under 40%, LVEDP over 18 mm Hg, CI under 2.0, three-vessel or left main disease, valve disease, recent MI, aneurysm, VSD, MI in progress, old age; low risk: good LV function. Angina pattern, exercise tolerance, CHF signs, MI within 6 months, arrhythmias, carotid and aortic disease. Postinfarction VSD: high risk, often IABP before induction. Emergency revascularization: full stomach (rapid sequence despite ischemia), fibrinolytics (bleeding; antifibrinolytics after bypass), inotropes, IABP. Patients continue nitrates, beta-blockers, calcium channel blockers, antiarrhythmics and antihypertensives on the day of surgery, holding ACE inhibitors, ARBs and diuretics. Stop smoking at least 2 weeks before. ECG, stress test, echo, catheterization; previous stroke or carotid disease; diabetes (glucose control); creatinine, BUN, K⁺; Hb/Hct, platelets and PTT as indicated; type and cross 2–4 units. Heparin is usually stopped 6–8 h before (sometimes continued into the OR); thrombolytics raise bleeding risk. Midazolam 1–5 mg IV before the OR; less for very sick patients. Acetaminophen 1000 mg PO; plan parasternal, paravertebral or chest wall blocks with the surgeon.",
    room: "Arterial line before induction under generous local anesthetic (BP in both arms; opposite arm to a radial artery harvest); CVP after intubation in good-LV patients, PA catheter for poor LV function; five-lead ECG (II and V5); TEE. IV 14 gauge × 1–2; balanced salt 6–8 mL/kg/h, urine 0.5–1 mL/kg/h; warm fluids and humidify gases. CPB team ready; defibrillator, epicardial pacing; antifibrinolytic (aminocaproic acid 5–10 g then 1 g/h, or tranexamic acid 10–30 mg/kg then 1–10 mg/kg/h). IABP available for high-risk patients.",
    airway:
      "Moderate- to high-dose opioid (fentanyl 100–500 mcg or sufentanil 10–50 mcg) with propofol 0.5–1.5 mg/kg, etomidate 0.1–0.3 mg/kg or midazolam 50–350 mcg/kg, titrated to cardiac function; rocuronium 0.6–1 mg/kg (vecuronium can cause bradycardia with beta-blockade). Blunt laryngoscopy with opioid, esmolol 100–500 mcg/kg then 40–100 mcg/kg/min, nitroprusside 0.5–3 mcg/kg/min or lidocaine 1–2 mg/kg; NTG 0.5–2 mcg/kg/min for ischemia. Ketamine 0.5 mg/kg may help pain and delirium.",
    maintenance:
      "Opioid (total fentanyl 10–20 mcg/kg or sufentanil 2–5 mcg/kg) with midazolam 2–5 mg; low-dose volatile for good LV function (lowers demand), avoid in poor LV function; no N₂O; propofol during rewarming and after bypass; antifibrinolytic. Ischemia (ST change in II and V5, new V wave, new wall motion abnormality on TEE, the most sensitive sign): tachycardia, esmolol 100–500 mcg/kg or verapamil 2.5–10 mg and deeper anesthesia; hypertension, NTG 0.5–4 mcg/kg/min; hypotension, phenylephrine 0.2–0.75 mcg/kg/min and preload; bradycardia, AV pacing; failure, dopamine 1–5 mcg/kg/min, epinephrine 25–150 ng/kg/min or milrinone 0.375–0.75 mcg/kg/min, then IABP, VAD or ECMO. Optimal Hct about 30. Bypass (Jaffe's CPB section): baseline ACT 90–130 s; heparin 3 mg/kg (about 300 U/kg) by the surgeon into the atrium or a central line; ACT at 3 min, 400–500 s before bypass and over 400 s every 20–30 min on bypass. MAP about 70 or SBP under 100 for aortic cannulation. On bypass: stop ventilation once there is no pulmonary flow, pull the PA catheter back 4–5 cm, stop infusions, ABG within 5 min, check pupils, redose relaxant and amnestic. Flow 1.2–3 L/min/m², MAP 50–60 mm Hg, alpha-stat, Hct over 25 (24 or more to wean), K⁺ about 4.5 (4.5–5.5 to wean), glucose hourly with insulin over 160 mg/dL, urine over 1 mL/kg/h. Wean at 36 °C or more with sinus rhythm or AV pacing; protamine 1–1.3 mg per 100 U heparin, 10 mg test dose then over 10–20 min; ACT back to baseline; SBP up to 120.",
    positioning:
      "Supine with legs prepped for saphenous vein harvest; arterial line in the arm opposite any radial artery harvest; pad pressure points and protect the eyes.",
    concerns:
      "Ischemia at intubation, incision, sternotomy and cannulation; low output with poor LV function; bleeding and coagulopathy; stroke; tamponade; arrhythmias.",
    postop:
      "To ICU sedated, intubated and ventilated; fast-track extubation, often within 6 h with lower-dose opioid technique. Dexmedetomidine preferred over propofol if sedation is needed. Multimodal analgesia limiting opioids; chest wall catheter or local infiltration. Watch for bleeding (rule out surgical cause and residual heparin, then platelets, check PT, PTT, fibrinogen, TEG), tamponade, ischemia, arrhythmias, cardiac failure. ECG, CXR, electrolytes, ABG, coagulation. Dexamethasone and ondansetron.",
    sources: ["jaffe6-6.1"],
    related: [
      "setup-cpb",
      "setup-lv-aneurysmectomy",
      "setup-avr",
      "cardiac-labs",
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
    procedure:
      "Resection of a thinned, scarred, dilated segment (usually apical) after MI and restoration of ventricular continuity on CPB with cross-clamp, often with CABG; de-airing before the clamp comes off. Indications: worsening CHF and arrhythmias. Cross-clamp 40–100 min, CPB 70–130 min, total 3–4 h; blood loss 300–400 mL; IABP needed in about 10%; mortality 5–7%; ICU 1–3 days with inotropes ± IABP or LVAD. Cefazolin 2 g, repeat every 4 h.",
    preop:
      "Usually a late complication of MI (early aneurysm with rupture carries high mortality); mitral regurgitation, pulmonary hypertension, CAD; arrhythmias that may need mapping. Patients continue nitrates, beta-blockers, calcium channel blockers, antiarrhythmics and antihypertensives on the day of surgery, holding ACE inhibitors, ARBs and diuretics. Stop smoking at least 2 weeks before. ECG, stress test, echo, catheterization; previous stroke or carotid disease; diabetes (glucose control); creatinine, BUN, K⁺; Hb/Hct, platelets and PTT as indicated; type and cross 2–4 units. Heparin is usually stopped 6–8 h before (sometimes continued into the OR); thrombolytics raise bleeding risk. Midazolam 1–5 mg IV before the OR; less for very sick patients. Acetaminophen 1000 mg PO; plan parasternal, paravertebral or chest wall blocks with the surgeon.",
    room: "Arterial line before induction under generous local anesthetic (BP in both arms; opposite arm to a radial artery harvest); CVP after intubation in good-LV patients, PA catheter for poor LV function; five-lead ECG (II and V5); TEE. IV 14 gauge × 1–2; balanced salt 6–8 mL/kg/h, urine 0.5–1 mL/kg/h; warm fluids and humidify gases. CPB team ready; defibrillator, epicardial pacing; antifibrinolytic (aminocaproic acid 5–10 g then 1 g/h, or tranexamic acid 10–30 mg/kg then 1–10 mg/kg/h). PA catheter; ECG leads placed for IABP or LVAD; large-bore access and blood products (hemostasis is often difficult).",
    airway:
      "As for CABG with poor LV function: opioid-based induction titrated slowly, etomidate or midazolam, rocuronium; blunt the laryngoscopy response.",
    maintenance:
      "As for CABG: opioid with midazolam, avoid volatile depression in poor LV function, no N₂O. Bypass (Jaffe's CPB section): baseline ACT 90–130 s; heparin 3 mg/kg (about 300 U/kg) by the surgeon into the atrium or a central line; ACT at 3 min, 400–500 s before bypass and over 400 s every 20–30 min on bypass. MAP about 70 or SBP under 100 for aortic cannulation. On bypass: stop ventilation once there is no pulmonary flow, pull the PA catheter back 4–5 cm, stop infusions, ABG within 5 min, check pupils, redose relaxant and amnestic. Flow 1.2–3 L/min/m², MAP 50–60 mm Hg, alpha-stat, Hct over 25 (24 or more to wean), K⁺ about 4.5 (4.5–5.5 to wean), glucose hourly with insulin over 160 mg/dL, urine over 1 mL/kg/h. Wean at 36 °C or more with sinus rhythm or AV pacing; protamine 1–1.3 mg per 100 U heparin, 10 mg test dose then over 10–20 min; ACT back to baseline; SBP up to 120.",
    positioning:
      "Supine, ± legs prepped for saphenous vein harvest if bypass grafts are planned; ECG leads placed for IABP or LVAD; pad pressure points and protect the eyes.",
    concerns:
      "Low cardiac output after resection (smaller, stiffer LV), arrhythmias, difficult hemostasis, need for IABP or LVAD, respiratory insufficiency, stroke.",
    postop:
      "After bypass the LV cavity is smaller and less compliant: maintain preload, a higher than normal heart rate (AV pacing if needed), sinus rhythm and inotropes; IABP often helps forward output. To ICU sedated, intubated and ventilated; fast-track extubation, often within 6 h with lower-dose opioid technique. Dexmedetomidine preferred over propofol if sedation is needed. Multimodal analgesia limiting opioids; chest wall catheter or local infiltration. Watch for bleeding (rule out surgical cause and residual heparin, then platelets, check PT, PTT, fibrinogen, TEG), tamponade, ischemia, arrhythmias, cardiac failure. ECG, CXR, electrolytes, ABG, coagulation. Dexamethasone and ondansetron.",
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
    procedure:
      "Median sternotomy, full CPB, LV vent; hyperkalemic hypothermic cardioplegia (antegrade into the ostia or retrograde) with topical cooling (hypertrophied LV); aortotomy, excision and debridement of a calcified valve, sizing, interrupted sutures, prosthesis (bioprosthetic, mechanical, or homograft); de-airing head down; vasodilators for coronary and pulmonary spasm after hypothermia. Cross-clamp 45–60 min, CPB 90–105 min, about 3 h; blood loss 300–400 mL; mortality 5–8%; stroke 1–2%. Cefazolin 2 g, repeat every 4 h. Transcatheter options are in section 6.2.",
    preop:
      "AS: angina, syncope, CHF (2-yr life expectancy); severe area 0.7–0.9 cm², critical 0.5 cm² or less, gradient 70 mm Hg or more; LVH with diastolic dysfunction and ischemia risk; depends on atrial kick and is sensitive to falls in SVR or volume and to tachycardia. AR: dyspnea, orthopnea; acute AR is poorly tolerated; bradycardia and raised SVR increase regurgitation. Drain significant pleural effusions. ECG, echo, angiography; LFTs and coagulation (congestion); renal function; document syncope deficits; digoxin level and electrolytes; type and cross 4 units. Continue digoxin and diuretics; light anxiolysis only (hypotension is dangerous in AS). Acetaminophen 1000 mg PO.",
    room: "Arterial line before induction under local; CVP or PA catheter after intubation (CVP underestimates left pressures; in acute AR PCWP underestimates LVEDP); V5; TEE; urinary catheter. IV 14 gauge × 1–2; balanced salt 6–8 mL/kg/h; warm fluids. Phenylephrine 50–100 mcg boluses and infusion 0.1–0.75 mcg/kg/min ready; cardioversion and defibrillator; CPB and surgeons ready at induction.",
    airway:
      "AS: O₂ and fentanyl 5–10 mcg/kg (avoid sufentanil, hypotension), etomidate 0.1–0.3 mg/kg or midazolam 50–350 mcg/kg, vecuronium or rocuronium. Treat hypotension aggressively with fluid and phenylephrine (infusion helpful in critical AS); avoid tachycardia; cardiovert AF or SVT; no beta-blockers or other negative inotropes; treat ventricular irritability early (VF may resist defibrillation); beware vasodilators including NTG. AR: fentanyl 5–10 mcg/kg or sufentanil 2.5–10 mcg/kg, etomidate or midazolam, rocuronium 0.6 mg/kg or vecuronium 0.1 mg/kg; fluid, heart rate about 90, afterload reduction (nitroprusside 0.25–2 mcg/kg/min). Ketamine 0.5 mg/kg may help pain and delirium.",
    maintenance:
      "Opioid (total fentanyl 10–20 mcg/kg), low-dose volatile in air/O₂, relaxant, antifibrinolytic. Goals: AS, preload up, rate normal-to-slow, sinus rhythm, contractility maintained, SVR modestly up; AR, preload normal-to-up, rate modestly up, sinus rhythm, contractility maintained, SVR down. Bypass (Jaffe's CPB section): baseline ACT 90–130 s; heparin 3 mg/kg (about 300 U/kg) by the surgeon into the atrium or a central line; ACT at 3 min, 400–500 s before bypass and over 400 s every 20–30 min on bypass. MAP about 70 or SBP under 100 for aortic cannulation. On bypass: stop ventilation once there is no pulmonary flow, pull the PA catheter back 4–5 cm, stop infusions, ABG within 5 min, check pupils, redose relaxant and amnestic. Flow 1.2–3 L/min/m², MAP 50–60 mm Hg, alpha-stat, Hct over 25 (24 or more to wean), K⁺ about 4.5 (4.5–5.5 to wean), glucose hourly with insulin over 160 mg/dL, urine over 1 mL/kg/h. Wean at 36 °C or more with sinus rhythm or AV pacing; protamine 1–1.3 mg per 100 U heparin, 10 mg test dose then over 10–20 min; ACT back to baseline; SBP up to 120.",
    positioning:
      "Supine; pad pressure points and protect the eyes; head down while the surgeon vents remaining air from the left heart and aorta before the clamp comes off.",
    concerns:
      "Hypotension-ischemia spiral at induction (AS), arrhythmias and refractory VF, low output after bypass (AR), bleeding, stroke, paravalvular leak or coronary ostial impingement.",
    postop:
      "AS: often hyperdynamic after bypass (vasodilators), though inotropes may be needed; the hypertrophied stiff LV needs higher filling pressure. AR: inotropes (dopamine 3–10 or dobutamine 5–10 mcg/kg/min, epinephrine 25–100 ng/kg/min), keep the LV filled, IABP if needed. To ICU sedated, intubated and ventilated; fast-track extubation, often within 6 h with lower-dose opioid technique. Dexmedetomidine preferred over propofol if sedation is needed. Multimodal analgesia limiting opioids; chest wall catheter or local infiltration. Watch for bleeding (rule out surgical cause and residual heparin, then platelets, check PT, PTT, fibrinogen, TEG), tamponade, ischemia, arrhythmias, cardiac failure. ECG, CXR, electrolytes, ABG, coagulation. Dexamethasone and ondansetron.",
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
    procedure:
      "Aortic and bicaval cannulation, PA vent, cardioplegic arrest with topical cooling; left atrial (or transseptal) approach; repair (posterior leaflet disease, annular dilation with ring annuloplasty; anterior leaflet repair is harder) or replacement preserving the subvalvular apparatus; de-airing; vasodilators to wean. Cross-clamp 45–150 min, CPB 90–200 min, 3–4 h; blood loss 300–400 mL; mortality 5–8%. Variant: right anterior thoracotomy, slight left-side-down position, femoral (± jugular) or central bypass, sometimes fibrillating or unclamped, lung isolation (DLT or right blocker), coronary sinus cannula, CO₂ in the field. Closed commissurotomy (left thoracotomy, no CPB) is now mostly in pregnancy. Percutaneous repair (MitraClip) is in section 6.2. Cefazolin 2 g, repeat every 4 h.",
    preop:
      "Pulmonary congestion, effusions (drain if significant), restrictive pattern; a large left atrium can paralyze the left vocal cord (Ortner). MS: dyspnea progressing to pulmonary edema, AF, hemoptysis, emboli in 15%; area mild 1.5–2, moderate 1–1.5, severe under 1.0 cm²; AF often triggers decline. MR: acute (MI, endocarditis) causes sudden low output and pulmonary edema; regurgitant fraction mild under 30%, moderate 30–60%, severe over 60%. Document neurologic deficits (atrial thrombus). Hepatic congestion (LFTs, PT, PTT); renal function. Anticoagulants may run to the day before; warfarin reversed with FFP and vitamin K. Hb/Hct, coagulation; type and cross 2–4 units. Lorazepam 1–2 mg PO or midazolam 0.05–0.2 mg/kg IM, ± morphine 0.1–0.2 mg/kg, depending on status. Acetaminophen 1000 mg PO.",
    room: "Arterial line before induction under generous local anesthetic; CVP or PA catheter after intubation; TEE; urinary catheter. IV 14 gauge × 1–2; balanced salt 6–8 mL/kg/h, urine 0.5–1 mL/kg/h; warm fluids and humidify gases; type and cross 2–4 units. Antifibrinolytic; defibrillator and pacing; CPB ready. PA catheter with care (a dilated PA can rupture); in MS PCWP overestimates LV filling.",
    airway:
      "Fentanyl 5–10 mcg/kg or sufentanil 2.5–20 mcg/kg, with midazolam 50–350 mcg/kg or etomidate 0.1–0.3 mg/kg; rocuronium or vecuronium. MS: treat hypotension with fluid but beware pulmonary edema; phenylephrine to keep SVR; treat tachycardia (deeper anesthesia, esmolol if LV function is preserved); cardiovert new AF or flutter, ideally after TEE excludes atrial thrombus. MR: maintain or augment preload by response, inotropes for contractility, afterload reduction with nitroprusside 0.5–4 mcg/kg/min (NTG 0.5–4 mcg/kg/min for ischemic MR); IABP for acute MR after MI. Both: avoid raising PVR (N₂O, acidosis, hypoxia, hypercarbia). Ketamine 0.5 mg/kg may help pain and delirium.",
    maintenance:
      "Opioid (total fentanyl 10–20 mcg/kg or sufentanil 5–20 mcg/kg) with midazolam 50–350 mcg/kg; low-dose isoflurane; O₂/air; antifibrinolytic. Goals: MS, preload normal-to-up, rate down, sinus rhythm, contractility maintained, SVR normal, avoid PVR rise; MR, preload normal-to-up, rate up, sinus rhythm, contractility maintained, SVR down, avoid PVR rise. TEE for volume, wall motion and the repair; a ring can cause systolic anterior motion (SAM) with regurgitation. Bypass (Jaffe's CPB section): baseline ACT 90–130 s; heparin 3 mg/kg (about 300 U/kg) by the surgeon into the atrium or a central line; ACT at 3 min, 400–500 s before bypass and over 400 s every 20–30 min on bypass. MAP about 70 or SBP under 100 for aortic cannulation. On bypass: stop ventilation once there is no pulmonary flow, pull the PA catheter back 4–5 cm, stop infusions, ABG within 5 min, check pupils, redose relaxant and amnestic. Flow 1.2–3 L/min/m², MAP 50–60 mm Hg, alpha-stat, Hct over 25 (24 or more to wean), K⁺ about 4.5 (4.5–5.5 to wean), glucose hourly with insulin over 160 mg/dL, urine over 1 mL/kg/h. Wean at 36 °C or more with sinus rhythm or AV pacing; protamine 1–1.3 mg per 100 U heparin, 10 mg test dose then over 10–20 min; ACT back to baseline; SBP up to 120.",
    positioning:
      "Supine for sternotomy; right side up in slight lateral decubitus for the right thoracotomy approach; pad pressure points and protect the eyes.",
    concerns:
      "Tachycardia and AF in MS, pulmonary hypertension and RV failure, PA rupture from the catheter, SAM after repair, AV disruption, conduction defects, bleeding.",
    postop:
      "MS patients usually do well after replacement, though inotropes (dopamine, dobutamine) may be needed in late disease; vasodilators for pulmonary hypertension and afterload; IABP for MR after infarction. Exclude SAM on TEE before the case ends. To ICU sedated, intubated and ventilated; fast-track extubation, often within 6 h with lower-dose opioid technique. Dexmedetomidine preferred over propofol if sedation is needed. Multimodal analgesia limiting opioids; chest wall catheter or local infiltration. Watch for bleeding (rule out surgical cause and residual heparin, then platelets, check PT, PTT, fibrinogen, TEG), tamponade, ischemia, arrhythmias, cardiac failure. ECG, CXR, electrolytes, ABG, coagulation. Dexamethasone and ondansetron.",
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
    procedure:
      "TR is usually secondary to left-sided disease and pulmonary hypertension (annular dilation); Ebstein anomaly may need replacement. On CPB with snared cavae, fibrillating or with brief cross-clamp; right atriotomy; annuloplasty when leaflets are spared. Pacing wires are placed (AV node or His bundle injury causes complete heart block). Cross-clamp 30–40 min, CPB 70–80 min, 3–4 h; blood loss 400–800 mL (hepatic congestion impairs clotting factors); third-degree block 10%, RV failure 2–3%; mortality 2–3%. Transcatheter options exist. Cefazolin 2 g, repeat every 4 h.",
    preop:
      "TR is often masked by left-sided disease and pulmonary hypertension; endocarditis raises the question of IV drug use (HIV, hepatitis tests); also after transplant biopsies and pacemaker or ICD lead removal. Large RV shifts the septum and underfills the LV; AF; high right atrial pressure can shunt across a PFO (paradoxical embolism). Mean PA pressure over 25 mm Hg, pulmonary edema, effusions; prerenal failure; hepatic congestion (PT, PTT). ECG, echo (chamber sizes, PFO), catheterization (PA pressures and vasodilator response). Hb/Hct; type and cross 2–4 units. Standard premedication. Acetaminophen 1000 mg PO.",
    room: "Arterial line before induction under generous local anesthetic; CVP or PA catheter after intubation; TEE; urinary catheter. IV 14 gauge × 1–2; balanced salt 6–8 mL/kg/h, urine 0.5–1 mL/kg/h; warm fluids and humidify gases; type and cross 2–4 units. Antifibrinolytic; defibrillator and pacing; CPB ready. Remove all air from IV lines (PFO with right-to-left shunt). CVP is a poor guide to RV or LV filling; the PA catheter helps but can be hard to place and may need withdrawing during the repair; TEE judges filling and relative LV size. Pulmonary vasodilators (NTG 1–4 mcg/kg/min, nitroprusside 0.5–2, PGE₁ 0.05–0.4 mcg/kg/min, inhaled NO 10–100 ppm) and inotropes ready.",
    airway:
      "O₂; midazolam 2–5 mg; fentanyl 5–10 mcg/kg or sufentanil 2.5–20 mcg/kg with etomidate 0.1–0.3 mg/kg or propofol 0.5–1 mg/kg; rocuronium 0.6–1.0 mg/kg or vecuronium 0.1 mg/kg. Ketamine 0.5 mg/kg may help pain and delirium.",
    maintenance:
      "Opioid-benzodiazepine (midazolam 50–200 mcg/kg) or low-dose isoflurane by lesion and ventricular function; no N₂O (pulmonary hypertension); antifibrinolytic. Goals: adequate preload, rate normal-to-up, contractility normal (inotropes for raised PVR, anesthetic depression or positive pressure), PVR normal or low; SVR matters only for left-sided disease. PVR rises with hypoxia, hypercarbia, acidosis, N₂O, alpha agonists and light anesthesia; lower it with mild hypocarbia, dopamine 5–10 mcg/kg/min, epinephrine 25–100 ng/kg/min or milrinone 0.375–0.75 mcg/kg/min, and pulmonary vasodilators. Bypass (Jaffe's CPB section): baseline ACT 90–130 s; heparin 3 mg/kg (about 300 U/kg) by the surgeon into the atrium or a central line; ACT at 3 min, 400–500 s before bypass and over 400 s every 20–30 min on bypass. MAP about 70 or SBP under 100 for aortic cannulation. On bypass: stop ventilation once there is no pulmonary flow, pull the PA catheter back 4–5 cm, stop infusions, ABG within 5 min, check pupils, redose relaxant and amnestic. Flow 1.2–3 L/min/m², MAP 50–60 mm Hg, alpha-stat, Hct over 25 (24 or more to wean), K⁺ about 4.5 (4.5–5.5 to wean), glucose hourly with insulin over 160 mg/dL, urine over 1 mL/kg/h. Wean at 36 °C or more with sinus rhythm or AV pacing; protamine 1–1.3 mg per 100 U heparin, 10 mg test dose then over 10–20 min; ACT back to baseline; SBP up to 120.",
    positioning:
      "Supine for median sternotomy; pad pressure points and protect the eyes; pacing wires are passed to the anesthesiologist after the repair.",
    concerns:
      "RV failure after repair, complete heart block, paradoxical air or clot embolism through a PFO, coagulopathy after long multivalve bypass, methemoglobinemia with inhaled NO.",
    postop:
      "Continue inotropes and pulmonary vasodilators; avoid anything that raises PVR; measure methemoglobin during NO therapy. To ICU sedated, intubated and ventilated; fast-track extubation, often within 6 h with lower-dose opioid technique. Dexmedetomidine preferred over propofol if sedation is needed. Multimodal analgesia limiting opioids; chest wall catheter or local infiltration. Watch for bleeding (rule out surgical cause and residual heparin, then platelets, check PT, PTT, fibrinogen, TEG), tamponade, ischemia, arrhythmias, cardiac failure. ECG, CXR, electrolytes, ABG, coagulation. Dexamethasone and ondansetron.",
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
    procedure:
      "On CPB with cardioplegic arrest, through an aortotomy, a trough of hypertrophied septum below the right coronary orifice is excised (two parallel incisions about 1 cm apart), relieving LVOT obstruction, SAM and mitral regurgitation; mitral replacement is occasionally needed. Pacing wires placed at the start. About 2.5 h; blood loss about 150 mL; mortality 3–4%; complete heart block 5%, persistent MR 5%, new AI 2–5%, VSD under 1%. Cefazolin 2 g, repeat every 4 h.",
    preop:
      "Syncope, angina, CHF, palpitations. Dynamic LVOT obstruction from septal hypertrophy and SAM, made worse by lower preload or afterload, higher contractility or rate; stiff LV depends on preload and atrial contraction; septal and subendocardial ischemia risk; MR worsens with the same triggers. Continue beta-blockers and calcium channel blockers to the day of surgery. ECG (septal Q waves, LVH, SVT), echo, catheterization (gradient with provocation, CAD). Document syncope deficits; Hb/Hct, electrolytes. Anxiolysis is essential (midazolam 0.05–0.2 mg/kg IM, lorazepam 1–2 mg PO or diazepam 5–10 mg PO). Acetaminophen 1000 mg PO.",
    room: "Arterial line before induction under generous local anesthetic; PA catheter after intubation (keep PCWP high-normal, SVR normal-to-high; a pacing PA catheter helps with conduction problems); TEE for filling, LVOT obstruction, MR and VSD after myectomy; urinary catheter. IV 14 gauge × 1–2; balanced salt 6–8 mL/kg/h; warm fluids. Phenylephrine, esmolol, cardioversion and reliable pacing including temporary ventricular leads.",
    airway:
      "Moderate-dose fentanyl 5–10 mcg/kg (avoid sufentanil, vasodilation) with etomidate 0.1–0.3 mg/kg, midazolam 50–350 mcg/kg or propofol 0.5–1 mg/kg; avoid ketamine (sympathetic stimulation); a volatile agent before intubation may help; vecuronium 0.1 mg/kg or rocuronium 0.6–1.0 mg/kg; no inotropes.",
    maintenance:
      "O₂, opioid (total fentanyl 10–20 mcg/kg) and volatile; midazolam for amnesia; antifibrinolytic. Avoid low preload, low afterload, high contractility, loss of sinus rhythm and tachycardia: volume and phenylephrine for low preload or afterload, phenylephrine for high contractility, esmolol for tachycardia; cardioversion for loss of sinus rhythm; pacing for heart block. A VSD after myectomy (TEE) must be repaired. Bypass (Jaffe's CPB section): baseline ACT 90–130 s; heparin 3 mg/kg (about 300 U/kg) by the surgeon into the atrium or a central line; ACT at 3 min, 400–500 s before bypass and over 400 s every 20–30 min on bypass. MAP about 70 or SBP under 100 for aortic cannulation. On bypass: stop ventilation once there is no pulmonary flow, pull the PA catheter back 4–5 cm, stop infusions, ABG within 5 min, check pupils, redose relaxant and amnestic. Flow 1.2–3 L/min/m², MAP 50–60 mm Hg, alpha-stat, Hct over 25 (24 or more to wean), K⁺ about 4.5 (4.5–5.5 to wean), glucose hourly with insulin over 160 mg/dL, urine over 1 mL/kg/h. Wean at 36 °C or more with sinus rhythm or AV pacing; protamine 1–1.3 mg per 100 U heparin, 10 mg test dose then over 10–20 min; ACT back to baseline; SBP up to 120.",
    positioning:
      "Supine for median sternotomy; pad pressure points and protect the eyes; temporary pacing wires are placed at the start of the case.",
    concerns:
      "Worsening LVOT obstruction with hypovolemia, vasodilation, catecholamines or tachycardia; complete heart block; iatrogenic VSD; new aortic insufficiency; persistent MR.",
    postop:
      "Pacing available for heart block; beta-blockers and calcium channel blockers are usually stopped; inotropes or vasodilators occasionally. A late murmur suggests a VSD needing repair. Tamponade: rising, equalized CVP and PA diastolic pressures, falling output and urine, echo; reexplore. To ICU sedated, intubated and ventilated; fast-track extubation, often within 6 h with lower-dose opioid technique. Dexmedetomidine preferred over propofol if sedation is needed. Multimodal analgesia limiting opioids; chest wall catheter or local infiltration. Watch for bleeding (rule out surgical cause and residual heparin, then platelets, check PT, PTT, fibrinogen, TEG), tamponade, ischemia, arrhythmias, cardiac failure. ECG, CXR, electrolytes, ABG, coagulation. Dexamethasone and ondansetron.",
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
    procedure:
      "Transvenous leads by subclavian puncture or cephalic cutdown to the RV (single chamber) or the right atrium and RV (dual chamber) under fluoroscopy; leads tested for sensing and pacing thresholds, amplitude and resistance; generator in a subcutaneous pocket (often in the cath lab). Guidewire in the RV causes PVCs. About 1 h; minimal blood loss; ECG monitoring for 2–4 h and CXR for lead position; lead displacement and pneumothorax 1–2% each. Epicardial leads need GA. Cefazolin 2 g.",
    preop:
      "Indications: complete or second-degree heart block, sick sinus syndrome, less often tachyarrhythmias. CAD in about 50%, hypertension 20%, cardiomyopathy, CHF, valve disease; recent syncope or CHF. Know the escape rhythm and the planned device (five-position code) and how it can be controlled. Continue antiarrhythmics, diuretics and digoxin; check digoxin and antiarrhythmic levels. With an existing pacemaker, check type and function (a rate below the set rate may mean battery failure; Valsalva or carotid massage can unmask pacing); CXR for lead continuity. Without one, place a temporary transvenous pacemaker first in most cases. K⁺ affects thresholds (low: loss of capture; high: VT). Standard premedication.",
    room: "Standard monitors (arterial line rarely); IV 16–18 gauge × 1; balanced salt 4–6 mL/kg/h. Working temporary pacemaker checked before induction (do not dislodge it in transport); atropine 0.5–2 mg and isoproterenol 10–100 ng/kg/min; magnet (check what it does on that device). Cautery: bipolar if possible, grounding pad on the leg, low output, short bursts.",
    airway:
      "Local anesthesia with MAC for transvenous leads. GA (epicardial leads): propofol 1–2 mg/kg or etomidate 0.2–0.3 mg/kg with fentanyl 1–2 mcg/kg; vecuronium 0.1 mg/kg or rocuronium 1 mg/kg.",
    maintenance:
      "Standard; avoid hyperventilation (lowers K⁺ and can cause loss of capture); volatile agents with caution (they prolong AV conduction). Cautery can inhibit or disturb pacing: watch the ECG and a pulse waveform (electrical activity does not mean output); magnet for asynchronous mode if appropriate.",
    positioning:
      "Supine on a fluoroscopy table; the left subclavicular area is the usual site. Pad pressure points and protect the eyes.",
    concerns:
      "Asystole or heart block if pacing fails or leads dislodge, cautery interference, pneumothorax or hemothorax, air embolism, tamponade.",
    postop:
      "Extubate at the end if GA was used. ECG and CXR (lead position, pneumothorax). Watch for lead dislodgement, arrhythmias and tamponade. Multimodal analgesia limiting opioids; dexamethasone and ondansetron.",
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
    procedure:
      "Constriction: removal of parietal and visceral pericardium from both ventricles through median sternotomy or left anterolateral thoracotomy (left chest elevated); dense adhesions make it slow and bloody; CPB for instability (more bleeding). 2–5 h; blood loss 100–500 mL but rapid loss is a major cause of death; mortality 5–15%, mostly cardiac failure; low output may persist. A pericardial window relieves tamponade but not constriction. Cefazolin 2 g, repeat every 4 h.",
    preop:
      "Distinguish tamponade from constriction (echo): pulsus paradoxus and electrical alternans favor tamponade; Kussmaul sign and a dip-and-plateau RV trace favor constriction. Severity: HR over 100, SBP under 100 mm Hg and filling pressure over 15 mm Hg are probably significant. Look for cardiomyopathy, CAD and valve disease (TB, radiation, lupus). Drain significant pleural effusions. Hepatic congestion (LFTs, PT, PTT), ascites and urgency: full-stomach precautions. Renal failure (renally cleared relaxants). Correct coagulopathy with FFP and platelets; Hb/Hct, platelets; type and cross 2–4 units. Little or no premedication (midazolam 0.05–0.2 mg/kg IM at most); H2 blocker, metoclopramide 10 mg IV, sodium citrate 30 mL.",
    room: "Arterial line before induction under local; CVP or PA catheter after intubation; TEE (filling and relief of constriction); urinary catheter. IV 14 gauge (or 7 Fr) × 1–2; warm fluids; type and cross 2–4 units; CPB on standby for every pericardiectomy. Inotropes (dopamine, isoproterenol, epinephrine) and vasodilators ready.",
    airway:
      "Consider pericardiocentesis or a window under local before induction; even a little drainage can help dramatically. Ketamine 1–2 mg/kg or etomidate 0.2–0.3 mg/kg ± fentanyl 5–10 mcg/kg by status. Tamponade: keep spontaneous ventilation until drained. Otherwise succinylcholine 1 mg/kg with cricoid pressure (full stomach) or vecuronium 0.1 mg/kg. Unstable patients: prep, drape and have surgeons ready before induction.",
    maintenance:
      "Opioid (total fentanyl 10–20 mcg/kg), low-dose volatile and midazolam in 100% O₂. Maintain high preload, avoid and treat bradycardia, preserve contractility; inotropes as needed; avoid alpha agonists unless needed for coronary perfusion. Opening the pericardium in acute tamponade can cause sudden hypertension (vasodilators, more anesthetic). Myocardial function recovers slowly after constriction is relieved; treat coagulopathy aggressively. Antifibrinolytic if CPB is used. Bypass (Jaffe's CPB section): baseline ACT 90–130 s; heparin 3 mg/kg (about 300 U/kg) by the surgeon into the atrium or a central line; ACT at 3 min, 400–500 s before bypass and over 400 s every 20–30 min on bypass. MAP about 70 or SBP under 100 for aortic cannulation. On bypass: stop ventilation once there is no pulmonary flow, pull the PA catheter back 4–5 cm, stop infusions, ABG within 5 min, check pupils, redose relaxant and amnestic. Flow 1.2–3 L/min/m², MAP 50–60 mm Hg, alpha-stat, Hct over 25 (24 or more to wean), K⁺ about 4.5 (4.5–5.5 to wean), glucose hourly with insulin over 160 mg/dL, urine over 1 mL/kg/h. Wean at 36 °C or more with sinus rhythm or AV pacing; protamine 1–1.3 mg per 100 U heparin, 10 mg test dose then over 10–20 min; ACT back to baseline; SBP up to 120.",
    positioning:
      "Supine for sternotomy, or supine with the left chest elevated for anterolateral thoracotomy; pad pressure points and protect the eyes.",
    concerns:
      "Cardiovascular collapse at induction or with positive pressure in tamponade, rapid hemorrhage during dissection, low output after relief of constriction, arrhythmias, coagulopathy.",
    postop:
      "Window patients improve with drainage and can be extubated in the OR; after pericardiectomy, ICU with ventilation for 4–24 h; arrhythmias and myocardial depression may persist; dopamine 5–10 mcg/kg/min may be needed for 24–48 h, and normal function can take 4–6 weeks. To ICU sedated, intubated and ventilated; fast-track extubation, often within 6 h with lower-dose opioid technique. Dexmedetomidine preferred over propofol if sedation is needed. Multimodal analgesia limiting opioids; chest wall catheter or local infiltration. Watch for bleeding (rule out surgical cause and residual heparin, then platelets, check PT, PTT, fibrinogen, TEG), tamponade, ischemia, arrhythmias, cardiac failure. ECG, CXR, electrolytes, ABG, coagulation. Dexamethasone and ondansetron.",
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
    procedure:
      "OPCAB: median sternotomy, partial heparinization and IV lidocaine, stabilizer on the retractor, LAD usually first; ischemic preconditioning, occlusion, arteriotomy with shunts and CO₂ blower; displacing the heart for lateral and posterior targets (apical suction, Trendelenburg, right tilt, opening the right pleura and pericardium) compromises filling; proximal anastomoses on a side-biting clamp with BP lowered; Doppler graft flow. MIDCAB: small left anterolateral thoracotomy, usually LIMA to LAD. 3–4 h; blood loss 200–400 mL (cell saver); often extubated in the OR; AF 10–30%; mortality 0–5%. Perfusionist present for conversion (instability, poor targets, ischemia); IABP occasionally. Cefazolin 2 g.",
    preop:
      "As for CABG. Know the coronary anatomy and graft sequence (occluding a vessel with high-grade distal disease is poorly tolerated; a collateralized proximal lesion is better). Relative contraindications for MIDCAB: low EF, morbid obesity, previous cardiac surgery, AF, and lung disease that prevents one-lung ventilation. Cardiomegaly limits manipulation. Midazolam titrated to reduce tachycardia. Acetaminophen 1000 mg PO; plan paravertebral or intercostal blocks.",
    room: "As for CABG (arterial line before induction, central access, PA catheter for poor LV function, ST analysis, TEE whose views may be limited by heart positioning); DLT, Univent or blocker for MIDCAB. Vasoconstrictor, dopamine and other inotropes, antiarrhythmics, pacing and defibrillation; IABP available; CPB primed for rapid conversion.",
    airway:
      "As for CABG but aiming for extubation at the end: moderate fentanyl 5–15 mcg/kg, no long-acting relaxant; lung isolation for MIDCAB. Paravertebral or intercostal blocks and local infiltration.",
    maintenance:
      "Volatile or propofol with reduced opioid; remifentanil infusion useful. Heparin before coronary occlusion. Ischemic preconditioning by brief occlusion and volatile agents shows how ischemia is tolerated. Elevating the apex limits LV filling and obstructs the RV outflow; smaller tidal volumes may be requested; snares cause regional ischemia; ECG voltage falls with manipulation. Treat with volume, vasoconstriction, inotropes (dopamine) and Trendelenburg; poor response means very low output and acidosis (inotropes, IABP, shunt, CPB). RCA work is prone to arrhythmias. Return the heart to its normal position between anastomoses to restore output and clear acidosis. No pump prime hemodilution.",
    positioning:
      "Supine (Jaffe's summary for OPCAB and MIDCAB); Trendelenburg and tilting the table to the right help expose lateral and posterior targets; pad pressure points and protect the eyes.",
    concerns:
      "Hemodynamic collapse with heart displacement, regional ischemia and arrhythmias during occlusion, need for emergency conversion to CPB, premature extubation, atrial fibrillation.",
    postop:
      "Extubate in the OR when stable; if not, exchange the DLT for a single-lumen tube over a tube changer. Less volume needed than after conventional CABG. Paravertebral catheters and intercostal blocks reduce opioids and help early extubation. Dexmedetomidine preferred for sedation; dexamethasone and ondansetron. Otherwise as for CABG.",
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
    procedure:
      "Left anterior thoracotomy in the 4th interspace (sometimes rib resection), thoracoscopic or robotic LIMA harvest; femoral arterial Y cannula (19–23 Fr) carrying the 10.5 Fr endoaortic clamp, femoral venous cannula (22–25 Fr) with vacuum or centrifugal assisted drainage, jugular pulmonary vent and retrograde cardioplegia catheter; arrested heart allows two- or three-vessel grafting. 3–5 h; blood loss 250–500 mL; conversion to sternotomy 4%, stroke 2%, AF 10%, rare femoral dissection; mortality 1–3%; ICU, early extubation. Cefazolin 2 g; bupivacaine field block.",
    preop:
      "Evaluate as for conventional mitral or CABG surgery. Port-access is unsuitable or difficult with more than mild-to-moderate AR (cardioplegia through the endoaortic clamp), aortic atheroma (embolization), peripheral vascular disease (retrograde dissection with femoral bypass), thoracic aneurysm or Marfan syndrome, pleural scarring, or when TEE or fluoroscopy is unavailable. Lung disease: CXR, ABG and PFTs (one-lung ventilation). Image the aorta and iliofemoral vessels (aortography, MRA, ultrasound, TEE); look for a persistent left SVC. Midazolam 1–3 mg IV. Acetaminophen 1000 mg PO.",
    room: "As for the underlying operation (arterial line, central access, TEE, urinary catheter); external defibrillator pads on every patient; right-sided arterial pressure (radial, brachial or axillary) plus a left radial or femoral line to detect innominate occlusion by a migrating endoaortic clamp; transcranial or carotid Doppler and fluoroscopy as available. Right IJ sheaths: 9 Fr for the endopulmonary vent and 11 Fr for the coronary sinus catheter. DLT or bronchial blocker.",
    airway:
      "Consider intrathecal morphine 10 mcg/kg before induction or preoperative paravertebral catheters for early extubation. Etomidate 0.1–0.3 mg/kg or propofol 0.5–2 mg/kg, fentanyl 5–20 mcg/kg, rocuronium 0.6–1 mg/kg or vecuronium 0.1 mg/kg (a long-acting relaxant is acceptable); DLT checked by auscultation and/or bronchoscopy, or blocker. Right after intubation, TEE to exclude severe AR, aortic atheroma or aneurysm, measure the ascending aorta and find the coronary sinus.",
    maintenance:
      "Volatile or propofol 25–100 mcg/kg/min before, during and after bypass, avoiding oversedation; OLV for IMA harvest or left atrial exposure; antifibrinolytic. Coronary sinus catheter (anesthesiologist): heparin 70 U/kg first; through the 11 Fr sheath until the balloon is 2–4 cm inside the sinus; confirm by ventricularized pressure on balloon inflation (note the 1–2 mL occluding volume) and gentle contrast; limit attempts to 20–30 min (perforation risk). Endopulmonary vent floated like a PA catheter. Femoral venous drain tip at the SVC–RA junction; arterial guidewire confirmed in the descending aorta on TEE before the return cannula. Endoaortic clamp 2–3 cm above the aortic valve; root mean pressure equals radial mean before bypass. On bypass: check the descending aorta for dissection, open the vent (negative pressure), inflate the clamp (balloon pressure about 250–350 mm Hg), confirm occlusion by the radial–root pressure difference; root pressure under 80 mm Hg during cardioplegia and 0–10 during venting; retrograde cardioplegia starting at low flow, balloon inflated just until sinus pressure rises, perfusion pressure under 40 mm Hg. Distal clamp migration occludes the innominate (right arm pressure falls); proximal migration happens during venting. Before weaning check the vent and sinus catheter are not caught in the atrial suture line; remove the sinus catheter before protamine.",
    positioning:
      "Supine with a roll under the left chest for the left anterior thoracotomy; pad pressure points and protect the eyes.",
    concerns:
      "Retrograde aortic dissection, endoaortic clamp migration (innominate occlusion or loss of occlusion), clamp rupture, coronary sinus injury, limb ischemia, chest wall hemorrhage, conversion to sternotomy.",
    postop:
      "Intercostal blocks with ropivacaine or bupivacaine and wound infiltration; extubate in the OR if stable, otherwise exchange the DLT for a single-lumen tube for ICU ventilation. Low output, chest wall bleeding, dissection or embolization, heart block. Multimodal analgesia; dexamethasone and ondansetron.",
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
    procedure:
      "Limited right thoracotomy in the 4th interspace (± dividing the 4th rib) with thoracoscope and atrial retractor ports, robotic or video assisted; or a 7 cm partial sternotomy with central cannulation. Port-access: femoral arterial and venous cannulation after heparin, endoaortic clamp from the femoral side limb into the ascending aorta, systemic cooling, antegrade cold blood cardioplegia through the clamp and retrograde through the coronary sinus catheter; left atriotomy; repair or replacement; de-airing (vents off, lungs inflated, volume added, Trendelenburg and left-side-down tilt). Pacing wires. 3–5 h; blood loss 250–500 mL; AF 10–40%, chest wall hemorrhage 2–9%, stroke 1–3%, conversion 2%; mortality 1–6%. Cefazolin 1–2 g.",
    preop:
      "Evaluate as for conventional mitral or CABG surgery. Port-access is unsuitable or difficult with more than mild-to-moderate AR (cardioplegia through the endoaortic clamp), aortic atheroma (embolization), peripheral vascular disease (retrograde dissection with femoral bypass), thoracic aneurysm or Marfan syndrome, pleural scarring, or when TEE or fluoroscopy is unavailable. Lung disease: CXR, ABG and PFTs (one-lung ventilation). Image the aorta and iliofemoral vessels (aortography, MRA, ultrasound, TEE); look for a persistent left SVC. Midazolam 1–3 mg IV. Acetaminophen 1000 mg PO. Mitral disease as on the mitral valve page (pulmonary hypertension, atrial arrhythmias, TR).",
    room: "As for the underlying operation (arterial line, central access, TEE, urinary catheter); external defibrillator pads on every patient; right-sided arterial pressure (radial, brachial or axillary) plus a left radial or femoral line to detect innominate occlusion by a migrating endoaortic clamp; transcranial or carotid Doppler and fluoroscopy as available. Right IJ sheaths: 9 Fr for the endopulmonary vent and 11 Fr for the coronary sinus catheter. DLT or bronchial blocker.",
    airway:
      "Consider intrathecal morphine 10 mcg/kg before induction or preoperative paravertebral catheters for early extubation. Etomidate 0.1–0.3 mg/kg or propofol 0.5–2 mg/kg, fentanyl 5–20 mcg/kg, rocuronium 0.6–1 mg/kg or vecuronium 0.1 mg/kg (a long-acting relaxant is acceptable); DLT checked by auscultation and/or bronchoscopy, or blocker. Right after intubation, TEE to exclude severe AR, aortic atheroma or aneurysm, measure the ascending aorta and find the coronary sinus.",
    maintenance:
      "Volatile or propofol 25–100 mcg/kg/min before, during and after bypass, avoiding oversedation; OLV for IMA harvest or left atrial exposure; antifibrinolytic. Coronary sinus catheter (anesthesiologist): heparin 70 U/kg first; through the 11 Fr sheath until the balloon is 2–4 cm inside the sinus; confirm by ventricularized pressure on balloon inflation (note the 1–2 mL occluding volume) and gentle contrast; limit attempts to 20–30 min (perforation risk). Endopulmonary vent floated like a PA catheter. Femoral venous drain tip at the SVC–RA junction; arterial guidewire confirmed in the descending aorta on TEE before the return cannula. Endoaortic clamp 2–3 cm above the aortic valve; root mean pressure equals radial mean before bypass. On bypass: check the descending aorta for dissection, open the vent (negative pressure), inflate the clamp (balloon pressure about 250–350 mm Hg), confirm occlusion by the radial–root pressure difference; root pressure under 80 mm Hg during cardioplegia and 0–10 during venting; retrograde cardioplegia starting at low flow, balloon inflated just until sinus pressure rises, perfusion pressure under 40 mm Hg. Distal clamp migration occludes the innominate (right arm pressure falls); proximal migration happens during venting. Before weaning check the vent and sinus catheter are not caught in the atrial suture line; remove the sinus catheter before protamine. Mitral goals as on the mitral valve page.",
    positioning:
      "Supine with a roll under the right chest (right side slightly elevated); Trendelenburg and left-side-down tilt for de-airing; pad pressure points and protect the eyes.",
    concerns:
      "Endoaortic clamp migration or rupture (sutures in the annulus), retrograde dissection, coronary sinus injury, vent caught in the atrial suture line, intracardiac air, chest wall hemorrhage, limb ischemia, heart block, perivalvular leak.",
    postop:
      "Intercostal blocks and wound infiltration, or intrathecal opioid, for early extubation; extubate in the OR if stable, otherwise exchange the DLT. Watch for low output, chest wall bleeding, heart block and perivalvular leak. Dexamethasone and ondansetron.",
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
    procedure:
      "Transfemoral (or direct aortic through a minithoracotomy) retrograde approach under MAC or GA, or transapical through a left anterolateral minithoracotomy under GA; heparin 100 U/kg with CPB on standby; pigtail in the noncoronary sinus, temporary transvenous (or epicardial) pacing, balloon valvuloplasty and valve deployment during rapid ventricular pacing at 160–220 bpm (self-expanding valves deploy without it but cause more heart block). Risks: VF, hypotension, calcific embolism and stroke (4–9%), coronary obstruction, annular rupture, dissection, AV block, paravalvular AR, vascular complications (14–24%), bleeding, kidney injury. 1–3 h (transapical 2–4 h); blood loss usually under 200 mL; 30-day mortality 5–11%. Cefazolin 2 g.",
    preop:
      "Usually too frail for open replacement: critical AS plus pulmonary hypertension, poor LV function, significant MR or TR, COPD, renal disease; CAD 50%, hypertension 40%; acquired von Willebrand disease with severe AS. Not for active endocarditis, LV or aortic thrombus, high risk of coronary ostial occlusion, or annulus outside 18–29 mm. AS assessment as for surgical AVR.",
    room: "Hybrid suite ready for open conversion; radial arterial line, external defibrillator pads and standard monitors before induction; TEE after induction if used (sizing, position, function); temporary pacemaker; vasopressors and inotropes; heparin and CPB standby.",
    airway:
      "MAC with sedation for many transvascular cases (less hemodynamic disturbance, faster recovery); GA for transapical approach and when TEE, poor cooperation or cardiopulmonary function require it. Induction as for aortic stenosis (avoid hypotension and tachycardia).",
    maintenance:
      "Guided volume, avoid hypotension and tachycardia, keep sequential AV rhythm to protect coronary perfusion; MAP over 75 mm Hg (SBP over 120) with vasopressors before each run of rapid pacing (functional asystole), with a recovery period after each run. Hemodynamics usually improve after deployment and may need vasodilators; avoid hypertension (ventricular rupture).",
    positioning:
      "Supine; vascular sheaths in the groin for transvascular access, or a left anterolateral minithoracotomy for transapical access; pad pressure points and protect the eyes.",
    concerns:
      "Hemodynamic collapse during rapid pacing or valvuloplasty, VF, stroke, coronary occlusion, annular rupture or tamponade, heart block, vascular injury and bleeding, ventricular rupture with hypertension.",
    postop:
      "Most extubated in the procedure room after GA. Diastolic dysfunction may persist or worsen and need support; avoid hypertension. Minithoracotomy: intercostal blocks by the surgeon or a paravertebral catheter. Transfemoral patients may go to a monitored cardiac floor; transapical patients usually need a short ICU stay.",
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
    procedure:
      "Ascending: full CPB, graft from the sinotubular ridge to the innominate, or composite valved conduit or valve-sparing root replacement with coronary reimplantation (Marfan, annuloaortic ectasia); cross-clamp 40–120 min, 2.5–5 h, blood loss 300–400 mL; mortality 5–10%, stroke 4–6%, renal failure 5–10%. Arch: total CPB with femoral or axillary inflow and circulatory arrest, classically at 15–18 °C, now often 24–28 °C with antegrade (innominate or axillary, unilateral or bilateral) or retrograde cerebral perfusion; vessels reimplanted on an island; arrest 30–45 min, 4–6 h, blood loss 400–700 mL; mortality 10–15%. Descending (endovascular repair preferred when possible): left posterolateral thoracotomy, partial or full bypass (left atrium or femoral vein to femoral artery), clamps above and below, interposition graft; clamp 25–45 min, 2.5–4.5 h. Cefazolin 2 g (3 g over 120 kg).",
    preop:
      "Atherosclerosis and hypertension; Marfan or Loeys-Dietz syndrome; ascending and arch aneurysms can cause AR and CHF or coronary compression; recurrent laryngeal palsy (hoarseness); tracheal or left bronchial compression (CT: intubation, DLT and TEE risks); hemoptysis or hemothorax means leaking. Document a full neurologic exam including hip flexion strength (spinal cord ischemia). Renal function; celiac or mesenteric involvement (acidosis, lactate). PT, PTT, Hb; autologous donation if time allows. Treat pain and anxiety without obtundation (morphine 0.1 mg/kg ± midazolam 0.025–0.1 mg/kg IV); rupture or dissection: full stomach. Enhanced recovery: prehabilitation, fast-track extubation, opioid-sparing multimodal analgesia, goal-directed therapy, euglycemia, delirium screening, temperature 35–38 °C.",
    room: "IV 14 gauge to 7 Fr × 2; balanced salt 6–8 mL/kg/h; warm fluids; cross-match 6–8 units; expect large blood loss. Arterial line site planned with the surgeon: left arm if innominate or axillary cannulation (right radial reads falsely on bypass); left arm or femoral when the right subclavian is involved; femoral for arch lesions; up to three lines (both arms and a femoral for distal pressure). CVP, PA catheter optional; urinary catheter; TEE (caution with esophageal compression; the probe can worsen tracheal compression); core and nasopharyngeal or bilateral tympanic temperatures; EEG or evoked potentials for arch lesions, SSEPs and MEPs for descending lesions; cerebral oximetry (false readings possible). Descending lesions: DLT or blocker, lumbar CSF drain, thoracic epidural.",
    airway:
      "Control BP and contractility before induction: NTG or nitroprusside to SBP 105–115 and esmolol to HR 60–80; give fluid if needed; with hemopericardium, induce with extreme caution and support in advance (tamponade collapse). Blunt laryngoscopy: fentanyl 10–15 mcg/kg or sufentanil 1–2 mcg/kg with etomidate 0.1–0.3 mg/kg, esmolol 5–10 mg or nitroprusside 25–50 mcg boluses, lidocaine 1.5 mg/kg; vecuronium 0.1 mg/kg or rocuronium. Full stomach: modified rapid sequence (cricoid pressure with gentle manual ventilation) to combine speed with BP control. Ascending and arch: single-lumen tube. Descending: lung isolation needed, but a left DLT may be hard to place past a compressed left main bronchus and risks rupture, so a blocker or right DLT may be preferred; confirm with the fiberoptic scope.",
    maintenance:
      "O₂, opioid and benzodiazepine (midazolam 100 mcg/kg) with low-dose isoflurane 0.3–0.5% or sevoflurane 0.5–1%; MAP 60–80 and HR under 80 (esmolol) with vasodilators, vasopressors or inotropes as needed; antifibrinolytic. Ascending and arch: hypothermic CPB (bypass page); circulatory arrest with cerebral protection: hypothermia, hydrocortisone 100 mg or dexamethasone 8 mg, head surface-cooled (protect eyes and ears from cold injury), EEG silence, tympanic temperature, no hyperglycemia, alpha-stat, maintained relaxation; antegrade or retrograde cerebral perfusion (retrograde: keep CVP under 20 mm Hg; unilateral antegrade: watch left cerebral oximetry or EEG). Descending: mannitol 0.5 g/kg and furosemide 20–40 mg before clamping; shunt or partial (left heart) bypass for distal perfusion, with pressures above and below the clamp; clamping causes hypertension, ischemia and LV failure (nitroprusside or NTG 0.5–2 mcg/kg/min); clamp time under 30 min with CSF drainage to protect the cord; serial ABGs for acidosis; before unclamping fill to CVP or PCWP 2–5 mm Hg above baseline, correct acidosis, have vasopressors, release over 1–2 min; then furosemide 1 mg/kg if stable, dopamine as needed. Mannitol 0.25–0.5 g/kg if renal perfusion is compromised.",
    positioning:
      "Ascending and arch: supine with a shoulder roll. Descending: right lateral decubitus (left side up) on a beanbag, axillary roll, pillow between the knees. Pad pressure points and protect the eyes.",
    concerns:
      "Rupture at induction, cerebral injury with circulatory arrest, spinal cord ischemia and paraplegia, renal and mesenteric ischemia, unclamping shock, massive bleeding and coagulopathy, difficult lung isolation.",
    postop:
      "ICU sedated and ventilated 6–48 h; exchange the DLT for a single-lumen tube unless bleeding continues from the left lung. MAP 60–80 and HR under 100 to protect the graft. Watch for paraplegia (anterior spinal artery syndrome), renal failure, bowel ischemia (acidosis, lactate), stroke, MI, respiratory failure and coagulopathy. Thoracic epidural after documenting normal cord function and coagulation; PCA. Dexmedetomidine for sedation; dexamethasone and ondansetron.",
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
    procedure:
      "Type A (ascending and arch): emergency median sternotomy (mortality about 1% per hour for 48 h untreated); arterial inflow via axillary (antegrade, time-consuming), ascending aorta (true lumen, rupture risk) or femoral (malperfusion and embolism risk); cooling, circulatory arrest with cerebral perfusion if the arch is repaired, layers reapproximated with Teflon felt, graft, root reconstruction (valve salvaged in about 85%). Type B: surgery for young patients, uncontrolled pain, expansion, extravasation or branch compromise; left thoracotomy with partial bypass. 3–5 h; blood loss 400–800 mL; mortality 10–25%; paraplegia 5% after descending repair. Cefazolin 2 g (3 g over 120 kg).",
    preop:
      "Sudden tearing chest or back pain; tamponade, acute AR, cardiogenic shock, MI or rupture; pulse deficits limit arterial line and cannulation sites; neurologic deficits (carotid hypoperfusion means immense risk; spinal cord in type B); renal and bowel malperfusion (urine, creatinine, acidosis, lactate); coagulopathy. ECG (ischemia, low voltage), echo or TEE (flap, lumens, AR, effusion), CT. Initial medical therapy: nitroprusside, clevidipine or nicardipine with esmolol. Elective type B patients may get a thoracic epidural and lumbar drain the night before. Full stomach; cautious vasodilators; midazolam 0.025–0.05 mg/kg IV for anxiety without obtundation.",
    room: "IV 14 gauge to 7 Fr × 2; balanced salt 6–8 mL/kg/h; warm fluids; cross-match 6–8 units; expect large blood loss. Arterial line site planned with the surgeon: left arm if innominate or axillary cannulation (right radial reads falsely on bypass); left arm or femoral when the right subclavian is involved; femoral for arch lesions; up to three lines (both arms and a femoral for distal pressure). CVP, PA catheter optional; urinary catheter; TEE (caution with esophageal compression; the probe can worsen tracheal compression); core and nasopharyngeal or bilateral tympanic temperatures; EEG or evoked potentials for arch lesions, SSEPs and MEPs for descending lesions; cerebral oximetry (false readings possible). Descending lesions: DLT or blocker, lumbar CSF drain, thoracic epidural.",
    airway:
      "Control BP and contractility before induction: NTG or nitroprusside to SBP 105–115 and esmolol to HR 60–80; give fluid if needed; with hemopericardium, induce with extreme caution and support in advance (tamponade collapse). Blunt laryngoscopy: fentanyl 10–15 mcg/kg or sufentanil 1–2 mcg/kg with etomidate 0.1–0.3 mg/kg, esmolol 5–10 mg or nitroprusside 25–50 mcg boluses, lidocaine 1.5 mg/kg; vecuronium 0.1 mg/kg or rocuronium. Full stomach: modified rapid sequence (cricoid pressure with gentle manual ventilation) to combine speed with BP control. Ascending and arch: single-lumen tube. Descending: lung isolation needed, but a left DLT may be hard to place past a compressed left main bronchus and risks rupture, so a blocker or right DLT may be preferred; confirm with the fiberoptic scope.",
    maintenance:
      "O₂, opioid and benzodiazepine (midazolam 100 mcg/kg) with low-dose isoflurane 0.3–0.5% or sevoflurane 0.5–1%; MAP 60–80 and HR under 80 (esmolol) with vasodilators, vasopressors or inotropes as needed; antifibrinolytic. Ascending and arch: hypothermic CPB (bypass page); circulatory arrest with cerebral protection: hypothermia, hydrocortisone 100 mg or dexamethasone 8 mg, head surface-cooled (protect eyes and ears from cold injury), EEG silence, tympanic temperature, no hyperglycemia, alpha-stat, maintained relaxation; antegrade or retrograde cerebral perfusion (retrograde: keep CVP under 20 mm Hg; unilateral antegrade: watch left cerebral oximetry or EEG). Descending: mannitol 0.5 g/kg and furosemide 20–40 mg before clamping; shunt or partial (left heart) bypass for distal perfusion, with pressures above and below the clamp; clamping causes hypertension, ischemia and LV failure (nitroprusside or NTG 0.5–2 mcg/kg/min); clamp time under 30 min with CSF drainage to protect the cord; serial ABGs for acidosis; before unclamping fill to CVP or PCWP 2–5 mm Hg above baseline, correct acidosis, have vasopressors, release over 1–2 min; then furosemide 1 mg/kg if stable, dopamine as needed. Mannitol 0.25–0.5 g/kg if renal perfusion is compromised.",
    positioning:
      "Ascending and arch: supine with a shoulder roll. Descending: right lateral decubitus (left side up) on a beanbag, axillary roll, pillow between the knees. Pad pressure points and protect the eyes.",
    concerns:
      "Extension or rupture with hypertension at laryngoscopy, tamponade collapse at induction, malperfusion (brain, cord, kidneys, gut), coronary involvement, massive bleeding and coagulopathy, paraplegia.",
    postop:
      "ICU sedated and ventilated 6–48 h; exchange the DLT for a single-lumen tube unless bleeding continues from the left lung. MAP 60–80 and HR under 100 to protect the graft. Watch for paraplegia (anterior spinal artery syndrome), renal failure, bowel ischemia (acidosis, lactate), stroke, MI, respiratory failure and coagulopathy. Thoracic epidural after documenting normal cord function and coagulation; PCA. Dexmedetomidine for sedation; dexamethasone and ondansetron.",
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
    procedure:
      "Femoral cutdown or percutaneous preclose (retroperitoneal iliac or aortic approach if iliacs are under 8 mm); aortogram, heparin 100 IU/kg (100–300 IU/kg), stiff wire and delivery system under fluoroscopy and fusion imaging; graft unsheathed at a 1.5 cm or longer landing zone; repeat aortogram for endoleak (balloon or extra graft); protamine and closure. Debranching or snorkel grafts and left subclavian-to-carotid bypass for short landing zones. EVAR: aorto-uni-iliac main body then a contralateral limb (bilateral femoral access). 1–3 h; blood loss usually minimal but up to 2–3 units; paraplegia 2–3% after TEVAR; mortality 2–5%. Cefazolin 2 g (3 g over 120 kg). Contrast nephropathy: hydrate.",
    preop:
      "As for open aortic repair, but often unfit for it (FEV₁ under 1 L, severe COPD, PaCO₂ over 60, CAD, renal failure, CHF); CAD, PVD and cerebrovascular disease are common. Agree with the surgical and radiology teams beforehand what happens if the aneurysm ruptures (endoaortic occlusion balloon, emergency thoracotomy or laparotomy in the suite). Fast-track EVAR (discharge in 8–12 h) for independent patients with support, few comorbidities, normal renal function and favorable anatomy; TEVAR patients are not fast-tracked (cord risk).",
    room: "Standard monitors; arterial line on the right (radiology may need the left brachial); ± central line for vasoactive drugs; urinary catheter; TEE (necks, deployment, endoleak, dissection); lumbar CSF drain for TEVAR at cord risk. IV 14–16 gauge × 2; crystalloid under 1 L per case; red cells available. DLT or bronchial blocker if thoracotomy is the rescue plan for a thoracic rupture. Nitroprusside or clevidipine, esmolol, NTG; temporary pacing for ascending targets. Underbody warming blanket.",
    airway:
      "Usually GA aiming to extubate at the end: fentanyl 5–10 mcg/kg (enough to blunt intubation, not more); rocuronium 1–1.5 mg/kg. EVAR may be done under neuraxial anesthesia; rarely local or MAC for percutaneous cases.",
    maintenance:
      "O₂/air with isoflurane or sevoflurane, fentanyl or remifentanil; control BP and heart rate (esmolol, nitroprusside, NTG, clevidipine) to avoid ischemia. For proximal (arch or ascending) targets lower MAP to 50–60 mm Hg during deployment, or use rapid ventricular pacing for ascending targets; stop immediately after deployment. Newer rapid-deploy grafts cause little change. Raise BP after deployment if cord perfusion is a concern. Watch for concealed groin bleeding, vessel injury with massive hemorrhage, aortic rupture (conversion), malposition and hypothermia (no circulating-water blanket under fluoroscopy; avoid overheating the back).",
    positioning:
      "Supine, or shallow right decubitus for thoracic grafts; underbody forced-air warming; pad pressure points and protect the eyes; groins prepped for femoral access.",
    concerns:
      "Rupture or perforation during deployment, concealed or massive bleeding, graft migration or malposition, spinal cord ischemia and paraplegia, distal embolization (limb, mesenteric, renal), contrast nephropathy, hypothermia.",
    postop:
      "Extubate in the suite if warm (hypothermia under 34 °C may delay it); otherwise reverse and wake quickly enough to test hip flexion. TEVAR: ICU; check hip flexion strength, MAP 90–100 mm Hg with a working CSF drain in patients at risk. EVAR: floor or fast track. Check pulses (femoral dehiscence, embolism); CT or angiogram before discharge. Minimal analgesia; ondansetron.",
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
    procedure:
      "Thoracoabdominal incision across the costal margin, radial diaphragm incision, viscera and left kidney reflected forward; partial heparinization, left lung collapsed, proximal clamp, aneurysm opened (inclusion technique), back-bleeding controlled with balloons and salvaged; tube graft with islands of intercostal, celiac, SMA and renal vessels reimplanted; visceral ischemia limits clamp time to under 60–75 min. Alternatives: partial CPB for distal perfusion, or full CPB with deep hypothermic circulatory arrest (cord and visceral protection, more bleeding). Crawford types I–IV. Ventilated 6–72 h.",
    preop:
      "Atherosclerosis or chronic dissection (Marfan); hypertension 75%, CAD 30% (the main cause of death), COPD 30%, renal insufficiency 15%. Thoracic epidural and lumbar CSF drain the day before or the morning of surgery. Optimize lungs (bronchodilators, smoking cessation, incentive spirometry); CXR for left main bronchus distortion (DLT); PFT and ABG as needed. ECG; document neurologic deficits; renal function; mesenteric involvement (ileus, acidosis); PT, PTT, platelets (aspirin; rarely DIC in the aneurysm). Morphine 0.1 mg/kg and midazolam 1–5 mg IV for pain and anxiety (hypertension risks rupture); emergencies: rapid sequence, metoclopramide 10 mg and famotidine 20 mg IV.",
    room: "IV 14 gauge or 7 Fr × 2, rapid infuser, cell saver, type and cross 8–10 units; warm fluids. Arterial lines placed with the surgeon's clamp and cannulation plan; CVP (secure right-neck lines for the right lateral position, or use the left IJ) ± PA catheter, ST analysis, TEE, urinary catheter, core and nasopharyngeal or tympanic temperature; ± EEG, SSEP, MEP and cerebral oximetry. DLT and fiberoptic scope. Nitroprusside, esmolol, NTG; mannitol and furosemide.",
    airway:
      "Moderate-dose opioid (fentanyl 5–10 mcg/kg or sufentanil 0.5–2 mcg/kg) with etomidate 0.2–0.3 mg/kg or propofol 1–2 mg/kg; blunt the response with esmolol 100–500 mcg/kg over 1 min, NTG, or lidocaine 1.5 mg/kg IV or sprayed; rocuronium 1 mg/kg (vecuronium can slow the heart); modified rapid sequence in emergencies. A DLT is mandatory but may be hard to place in distorted anatomy; confirm with the fiberoptic scope.",
    maintenance:
      "O₂/air/opioid ± low-dose volatile; midazolam 100 mcg/kg for amnesia (scopolamine 400 mcg if unstable); epidural sufentanil 25–50 mcg then 4–6 mcg/h. Keep output and BP at preoperative levels (transmural pressure across the aneurysm). Clamping, especially supraceliac, causes hypertension and ischemia: nitroprusside 0.25–5 mcg/kg/min and an esmolol infusion, NTG 100 mcg boluses for spikes; replace blood. Before unclamping: let filling rise gradually, stop dilators, correct base excess to better than −5; release gradually or stepwise (hypotension from hypovolemia, hyperemia, acidosis, high K⁺ or myocardial depression; the surgeon can reclamp). Mannitol or furosemide for renal concerns. Keeping warm is hard; hypothermia worsens bleeding and arrhythmias. Antifibrinolytic if CPB is used.",
    positioning:
      "Right lateral decubitus with the hips rotated back, right axillary roll, left arm in an airplane sling or on pillows; neck and spine aligned; down ear and eye free of pressure; pad pressure points.",
    concerns:
      "Supraceliac clamp hypertension and ischemia, unclamping shock, massive hemorrhage and coagulopathy, paraplegia, renal and mesenteric ischemia, hypothermia, airway edema after long surgery.",
    postop:
      "ICU ventilation 6–72 h; keep the DLT if the face and airway are swollen. Neurologic exam with bilateral hip flexion as soon as possible, even intubated. Tight BP control for graft and raw-surface bleeding. Epidural placed after surgery only once neurologic and coagulation status are normal. Watch for MI, renal and respiratory failure; ABG and lactate for mesenteric ischemia.",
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
    procedure:
      "Transperitoneal (midline) or retroperitoneal (left flank, not for emergencies) exposure from the renal vein to the iliacs; distal then proximal clamp (usually infrarenal; suprarenal or supraceliac for some), aneurysm opened, lumbar vessels oversewn, tube, aortoiliac or aortobifemoral graft. Aortoiliac occlusive disease causes smaller clamp changes. 3–5 h; blood loss about 500 mL; ICU 8–16 h, often extubated; elective mortality 2–5%, emergency 50%; MI 10–15%. Extra-anatomic grafts under local for severe COPD. Cefazolin 2 g (3 g over 120 kg).",
    preop:
      "Older men with CAD (up to 70%, the main cause of death), hypertension, COPD, PVD, renal insufficiency (contrast and bowel prep dehydration). Repair over 5 cm, painful, embolizing, growing or leaking aneurysms. Ruptured: resuscitate to SBP 90–100 mm Hg and get open or endovascular control urgently. BP in both arms; ECG, stress test or angiography if CAD is suspected; renal function; PT, PTT, platelets, Hct. Continue aspirin in known CAD; stop or bridge dual antiplatelet and other anticoagulants. Treat anxiety and pain (hypertension risks rupture); full-stomach precautions for emergencies. Optimize lungs.",
    room: "Standard monitors with ST analysis; radial arterial line in the arm with the higher pressure; CVP (enough with good function) or PA catheter (recent MI, CHF, unstable angina, emergencies); TEE for clamp and unclamp changes; urinary catheter. IV 14 gauge or 7 Fr × 2, rapid infuser and cell saver, 4 units; warm fluids, upper- or lower-body warming. Epidural placed before heparin. Vasodilators, esmolol, phenylephrine and norepinephrine, mannitol and furosemide.",
    airway:
      "To extubate after: fentanyl 4–6 mcg/kg with propofol 1–2 mg/kg or etomidate 0.2–0.4 mg/kg (etomidate if unstable), less IV opioid with an epidural; vecuronium 0.1 mg/kg or rocuronium 1 mg/kg; deepen with sevoflurane 1% by mask and lidocaine or more anesthetic if the oral airway provokes a response. Epidural opioid in 10 mL: morphine 2–4 mg, hydromorphone 0.2–0.8 mg, fentanyl 150–200 mcg or sufentanil 50 mcg. Full-stomach precautions when urgent.",
    maintenance:
      "O₂/air/opioid and volatile (N₂O can distend bowel); epidural local anesthetic gives relaxation but may need phenylephrine and can destabilize after unclamping. Clamping: afterload, preload and filling pressures rise and output falls (worse with poor LV function); vasodilators and beta-blockers, caution with negative inotropes; mannitol 0.25–0.5 g/kg and furosemide 20–80 mg before clamping; ABG, electrolytes and urine regularly. Unclamping: stop dilators and negative inotropes, raise filling gradually, phenylephrine or norepinephrine to MAP about 20% above baseline, inotropes for poor ventricles; bicarbonate rarely needed; if hypotension persists ask the surgeon to reclamp or partly clamp; furosemide 20–80 mg for low urine if stable. Prevent hypothermia.",
    positioning:
      "Supine; mild left flank elevation for the retroperitoneal approach; pad pressure points and protect the eyes.",
    concerns:
      "Myocardial ischemia, clamp hypertension and unclamping hypotension, hemorrhage and coagulopathy, renal and bowel ischemia, lower limb ischemia, hypothermia.",
    postop:
      "Extubate in the OR or soon after in the ICU if normothermic (over 35.5 °C) and uneventful (especially retroperitoneal); keep ventilated with significant cardiac or pulmonary disease. Control emergence hypertension and tachycardia with esmolol 50–300 mcg/kg/min, nitroprusside or NTG 0.25–2.0 mcg/kg/min. Epidural morphine 2–4 mg or hydromorphone 0.5–0.8 mg about 60 min before the end; full reversal. Generous fluids for third-space loss in the first 12 h; tight BP control. CXR, ABG, lactate, coagulation, renal function.",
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
    procedure:
      "For limb salvage (gangrene, ulcer, rest pain), less often claudication: groin exposure of the inflow artery, distal target at or below the knee to the ankle, saphenous (or arm) vein harvest, tunnelled conduit; heparin 10,000 U before the distal then proximal anastomosis; completion arteriogram; partial reversal. 2–5 h; blood loss 200–300 mL; ICU possible for 24 h; MI 5–12%; mortality 2–4%. Cefazolin 2 g (3 g over 120 kg).",
    preop:
      "Peripheral vascular patients: CAD, hypertension, diabetes (silent ischemia, labile BP, gastroparesis), cerebrovascular disease (document deficits), COPD, renal artery disease. ECG; CXR, PFT and ABG help choose regional versus GA. Diabetics: half the usual morning insulin once a dextrose infusion is running; frequent glucose checks. Ask about anticoagulants and antiplatelet agents and bleeding; Hct, platelets, PT and PTT as needed. Continue usual medications. Midazolam 0.5–2 mg IV (conservative in the elderly); fentanyl 25–50 mcg IV for ischemic pain; no IM injections on anticoagulants. Acetaminophen 1000 mg PO.",
    room: "Standard monitors with ST analysis; arterial line for severe cardiopulmonary disease or brittle diabetes; CVP, PA catheter or TEE only for poor LV function, recent MI or severe valve disease. IV 14–16 gauge × 1; balanced salt 3–5 mL/kg/h; warm fluids, forced-air warming; urine 0.5–1 mL/kg/h.",
    airway:
      "Regional or GA. Regional needs normal coagulation and no heparin (including LMWH) or thrombolytics; follow ASRA guidance (Jaffe: heparin at least 1 h after neuraxial manipulation; check coagulation before catheter removal; normal PTT on minidose heparin; bloody epidural tap, remove and replace at another interspace). Give 500–1000 mL crystalloid before the block (but too much causes CHF when the sympathectomy wears off); target T8–T10; operative side down helps. Spinal: 1% hyperbaric tetracaine 6–10 mg or 0.75% bupivacaine 10–15 mg, ± epinephrine 0.2 mg (about 50% longer) or phenylephrine 5 mg (about 100% longer), no vasoconstrictor in diabetics; avoid large hyperbaric doses (cauda equina). Continuous spinal: 20 gauge catheter through an 18 gauge Tuohy, redose every 60–80 min or when BP rises. Epidural: 2% lidocaine with epinephrine 1:200,000 or 0.5% bupivacaine titrated to T8–T10. GA: slow induction after preoxygenation, fentanyl 1–3 mcg/kg in increments and divided propofol, or etomidate 0.2 mg/kg with fentanyl 100–200 mcg for poor LV function; full intubating dose of vecuronium or rocuronium.",
    maintenance:
      "GA: fentanyl 1–2 mcg/kg/h with inhaled agent; relaxation not needed after intubation; usually little hemodynamic change. Emergence hypertension: NTG 0.1–4.0 or nitroprusside 0.25–5.0 mcg/kg/min, esmolol 10 mg increments or 50–200 mcg/kg/min. Pad diabetic limbs (skin ischemia).",
    positioning:
      "Supine with the leg prepped for vein harvest; pad pressure points carefully (diabetic skin ischemia) and protect the eyes.",
    concerns:
      "Myocardial ischemia, CHF from fluid after the block wears off, graft occlusion with hypothermia or vasoconstriction, bleeding on heparin, neuraxial hematoma risk with anticoagulation.",
    postop:
      "Extubate on standard criteria. Avoid overhydration (CHF as the epidural sympathectomy fades) but keep normovolemic and warm (vasoconstriction limits graft outflow). Epidural or spinal opioid or PCA; multimodal analgesia; ondansetron. Hct; CXR if a central line was placed.",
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
    procedure:
      "Groin exposure of the common, superficial and deep femoral arteries (brachial for the arm); embolectomy catheters passed distally, ± angioscopy; arteriogram; distal exploration for residual thrombus. Necrosis can start within 4–6 h; revascularization after 8–12 h is less effective. 1–4 h; blood loss 100–300 mL; reocclusion 20%, recurrent emboli 6–45%, amputation 5–10%; ICU may be needed for cardiac and metabolic monitoring and compartment syndrome. Cefazolin 2 g.",
    preop:
      "Source: AF in 50–75%, LV thrombus after MI, mitral stenosis, aortic aneurysm or plaque, paradoxical embolism through a PFO. Already on heparin (neuraxial techniques usually unsuitable). Peripheral vascular patients: CAD, hypertension, diabetes (silent ischemia, labile BP, gastroparesis), cerebrovascular disease (document deficits), COPD, renal artery disease. ECG; CXR, PFT and ABG help choose regional versus GA. Diabetics: half the usual morning insulin once a dextrose infusion is running; frequent glucose checks. Ask about anticoagulants and antiplatelet agents and bleeding; Hct, platelets, PT and PTT as needed. Continue usual medications. Midazolam 0.5–2 mg IV (conservative in the elderly); fentanyl 25–50 mcg IV for ischemic pain; no IM injections on anticoagulants. Acetaminophen 1000 mg PO.",
    room: "Standard monitors with ST analysis; arterial line for severe cardiopulmonary disease or brittle diabetes; CVP, PA catheter or TEE only for poor LV function, recent MI or severe valve disease. IV 14–16 gauge × 1; balanced salt 3–5 mL/kg/h; warm fluids, forced-air warming; urine 0.5–1 mL/kg/h.",
    airway:
      "Regional or GA. Regional needs normal coagulation and no heparin (including LMWH) or thrombolytics; follow ASRA guidance (Jaffe: heparin at least 1 h after neuraxial manipulation; check coagulation before catheter removal; normal PTT on minidose heparin; bloody epidural tap, remove and replace at another interspace). Give 500–1000 mL crystalloid before the block (but too much causes CHF when the sympathectomy wears off); target T8–T10; operative side down helps. Spinal: 1% hyperbaric tetracaine 6–10 mg or 0.75% bupivacaine 10–15 mg, ± epinephrine 0.2 mg (about 50% longer) or phenylephrine 5 mg (about 100% longer), no vasoconstrictor in diabetics; avoid large hyperbaric doses (cauda equina). Continuous spinal: 20 gauge catheter through an 18 gauge Tuohy, redose every 60–80 min or when BP rises. Epidural: 2% lidocaine with epinephrine 1:200,000 or 0.5% bupivacaine titrated to T8–T10. GA: slow induction after preoxygenation, fentanyl 1–3 mcg/kg in increments and divided propofol, or etomidate 0.2 mg/kg with fentanyl 100–200 mcg for poor LV function; full intubating dose of vecuronium or rocuronium.",
    maintenance:
      "GA: fentanyl 1–2 mcg/kg/h with inhaled agent; relaxation not needed after intubation; usually little hemodynamic change. Emergence hypertension: NTG 0.1–4.0 or nitroprusside 0.25–5.0 mcg/kg/min, esmolol 10 mg increments or 50–200 mcg/kg/min. Pad diabetic limbs (skin ischemia). Reperfusion of the ischemic limb lowers pH, raises K⁺ and releases myoglobin (acute tubular necrosis): ABG and potassium after flow is restored.",
    positioning:
      "Supine; groin, medial knee or distal leg incisions (or arm); pad pressure points and protect the eyes.",
    concerns:
      "Reperfusion acidosis and hyperkalemia, myoglobinuric renal failure, compartment syndrome, cardiac disease that caused the embolus, recurrent embolism.",
    postop:
      "Monitor potassium, acid-base, urine (myoglobin), neurovascular status and compartments; continued anticoagulation. Extubate on standard criteria. Avoid overhydration (CHF as the epidural sympathectomy fades) but keep normovolemic and warm (vasoconstriction limits graft outflow). Epidural or spinal opioid or PCA; multimodal analgesia; ondansetron. Hct; CXR if a central line was placed.",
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
    procedure:
      "Resection of the L2–L3 sympathetic chain medial to the psoas (lateral to the aorta on the left, under the IVC on the right): anterolateral retroperitoneal oblique incision (supine, flank raised, table flexed to close), posterior lumbar approach (prone; paraspinous spasm), or transperitoneal with an aortic procedure. 2–4 h; blood loss 50–100 mL; PACU to ward. Postsympathectomy neuralgia about 50%, retrograde ejaculation with bilateral L1 resection. Cefazolin 2 g.",
    preop:
      "Younger patients with vasospastic disorders or causalgia; older patients with PVD. Peripheral vascular patients: CAD, hypertension, diabetes (silent ischemia, labile BP, gastroparesis), cerebrovascular disease (document deficits), COPD, renal artery disease. ECG; CXR, PFT and ABG help choose regional versus GA. Diabetics: half the usual morning insulin once a dextrose infusion is running; frequent glucose checks. Ask about anticoagulants and antiplatelet agents and bleeding; Hct, platelets, PT and PTT as needed. Continue usual medications. Midazolam 0.5–2 mg IV (conservative in the elderly); fentanyl 25–50 mcg IV for ischemic pain; no IM injections on anticoagulants. Acetaminophen 1000 mg PO.",
    room: "Standard monitors with ST analysis; arterial line for severe cardiopulmonary disease or brittle diabetes; CVP, PA catheter or TEE only for poor LV function, recent MI or severe valve disease. IV 14–16 gauge × 1; balanced salt 3–5 mL/kg/h; warm fluids, forced-air warming; urine 0.5–1 mL/kg/h.",
    airway:
      "Regional or GA. Regional needs normal coagulation and no heparin (including LMWH) or thrombolytics; follow ASRA guidance (Jaffe: heparin at least 1 h after neuraxial manipulation; check coagulation before catheter removal; normal PTT on minidose heparin; bloody epidural tap, remove and replace at another interspace). Give 500–1000 mL crystalloid before the block (but too much causes CHF when the sympathectomy wears off); target T8–T10; operative side down helps. Spinal: 1% hyperbaric tetracaine 6–10 mg or 0.75% bupivacaine 10–15 mg, ± epinephrine 0.2 mg (about 50% longer) or phenylephrine 5 mg (about 100% longer), no vasoconstrictor in diabetics; avoid large hyperbaric doses (cauda equina). Continuous spinal: 20 gauge catheter through an 18 gauge Tuohy, redose every 60–80 min or when BP rises. Epidural: 2% lidocaine with epinephrine 1:200,000 or 0.5% bupivacaine titrated to T8–T10. GA: slow induction after preoxygenation, fentanyl 1–3 mcg/kg in increments and divided propofol, or etomidate 0.2 mg/kg with fentanyl 100–200 mcg for poor LV function; full intubating dose of vecuronium or rocuronium.",
    maintenance:
      "GA: fentanyl 1–2 mcg/kg/h with inhaled agent; relaxation not needed after intubation; usually little hemodynamic change. Emergence hypertension: NTG 0.1–4.0 or nitroprusside 0.25–5.0 mcg/kg/min, esmolol 10 mg increments or 50–200 mcg/kg/min. Pad diabetic limbs (skin ischemia).",
    positioning:
      "Anterolateral: supine with the flank slightly raised and the costal margin–iliac crest distance widened (flex for closure). Posterior: prone. Anterior: supine. Pad pressure points and protect the eyes.",
    concerns:
      "Cardiovascular disease in PVD patients, hypotension with neuraxial block, IVC or aortic injury, postoperative neuralgia.",
    postop:
      "Extubate on standard criteria. Avoid overhydration (CHF as the epidural sympathectomy fades) but keep normovolemic and warm (vasoconstriction limits graft outflow). Epidural or spinal opioid or PCA; multimodal analgesia; ondansetron. Hct; CXR if a central line was placed.",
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
    procedure:
      "Thrombectomy: groin cutdown to the common femoral vein, heparin, transverse venotomy, extraction with forceps and Fogarty catheters, distal clot expressed with an Esmarch bandage, closure; best in young patients with a first iliofemoral thrombosis (femoral under 10 days, iliac under 3 weeks). 2–3 h; blood loss 50–250 mL; cell salvage; heparin then warfarin 1–6 months. Vein excision for thrombosed or suppurative superficial veins: longitudinal or multiple small incisions, wound packed open; 1–3 h.",
    preop:
      "Phlegmasia cerulea dolens (high compartment pressure, arterial insufficiency), floating thrombus at the hip, suppurative thrombophlebitis (IV lines, IV drug use), malignancy, Buerger disease. On heparin (neuraxial techniques usually unsuitable). Peripheral vascular patients: CAD, hypertension, diabetes (silent ischemia, labile BP, gastroparesis), cerebrovascular disease (document deficits), COPD, renal artery disease. ECG; CXR, PFT and ABG help choose regional versus GA. Diabetics: half the usual morning insulin once a dextrose infusion is running; frequent glucose checks. Ask about anticoagulants and antiplatelet agents and bleeding; Hct, platelets, PT and PTT as needed. Continue usual medications. Midazolam 0.5–2 mg IV (conservative in the elderly); fentanyl 25–50 mcg IV for ischemic pain; no IM injections on anticoagulants. Acetaminophen 1000 mg PO.",
    room: "Standard monitors with ST analysis; arterial line for severe cardiopulmonary disease or brittle diabetes; CVP, PA catheter or TEE only for poor LV function, recent MI or severe valve disease. IV 14–16 gauge × 1; balanced salt 3–5 mL/kg/h; warm fluids, forced-air warming; urine 0.5–1 mL/kg/h. Red cell salvage.",
    airway:
      "GA with intermittent positive pressure ventilation may reduce pulmonary embolism during thrombectomy (lower venous return during extraction). Regional or GA. Regional needs normal coagulation and no heparin (including LMWH) or thrombolytics; follow ASRA guidance (Jaffe: heparin at least 1 h after neuraxial manipulation; check coagulation before catheter removal; normal PTT on minidose heparin; bloody epidural tap, remove and replace at another interspace). Give 500–1000 mL crystalloid before the block (but too much causes CHF when the sympathectomy wears off); target T8–T10; operative side down helps. Spinal: 1% hyperbaric tetracaine 6–10 mg or 0.75% bupivacaine 10–15 mg, ± epinephrine 0.2 mg (about 50% longer) or phenylephrine 5 mg (about 100% longer), no vasoconstrictor in diabetics; avoid large hyperbaric doses (cauda equina). Continuous spinal: 20 gauge catheter through an 18 gauge Tuohy, redose every 60–80 min or when BP rises. Epidural: 2% lidocaine with epinephrine 1:200,000 or 0.5% bupivacaine titrated to T8–T10. GA: slow induction after preoxygenation, fentanyl 1–3 mcg/kg in increments and divided propofol, or etomidate 0.2 mg/kg with fentanyl 100–200 mcg for poor LV function; full intubating dose of vecuronium or rocuronium.",
    maintenance:
      "GA: fentanyl 1–2 mcg/kg/h with inhaled agent; relaxation not needed after intubation; usually little hemodynamic change. Emergence hypertension: NTG 0.1–4.0 or nitroprusside 0.25–5.0 mcg/kg/min, esmolol 10 mg increments or 50–200 mcg/kg/min. Pad diabetic limbs (skin ischemia). Watch for pulmonary embolism during extraction; positive pressure lowers venous return and may allow more complete extraction.",
    positioning:
      "Supine for both: an ipsilateral groin incision for thrombectomy, or multiple small incisions along the vein for excision; pad pressure points and protect the eyes.",
    concerns:
      "Pulmonary embolism during extraction, bleeding on anticoagulation, sepsis with suppurative phlebitis, postthrombotic syndrome.",
    postop:
      "Heparin then warfarin; support stockings after vein excision. Extubate on standard criteria. Avoid overhydration (CHF as the epidural sympathectomy fades) but keep normovolemic and warm (vasoconstriction limits graft outflow). Epidural or spinal opioid or PCA; multimodal analgesia; ondansetron. Hct; CXR if a central line was placed.",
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
    procedure:
      "Largely replaced by TIPS. Total shunts: end-to-side portacaval (simpler, for emergencies; stops portal flow to the liver) or side-to-side portacaval, splenorenal or mesocaval with a 14–20 mm graft (better for ascites; mesocaval for portal vein thrombosis or Budd-Chiari). Selective distal splenorenal (Warren) shunt through a left subcostal incision decompresses varices while keeping portal perfusion (controls bleeding in 85%; seldom for emergencies). Portacaval through an extended right subcostal incision with a side-biting IVC clamp. Variceal bleeding carries about 50% mortality at first episode.",
    preop:
      "Cirrhosis (often alcoholic): hypoxemia (ascites, shunting, atelectasis; note the position they breathe best in and keep it until intubation and around extubation); hyperdynamic circulation with low SVR and a blunted response to stress, possible cardiomyopathy, CAD in older patients; ascites lowers FRC and venous return; encephalopathy; hepatorenal syndrome; anemia, hypersplenism (platelets under 50,000), low factors except VIII and fibrinogen, low-grade DIC; low sodium, potassium and albumin; impaired glucose regulation. Varices and ascites: full stomach. Tests: ABG, CXR, ECG (echo if LV function is uncertain), bilirubin, albumin, PT, transaminases, ammonia, CBC, platelets, PTT, DIC screen, electrolytes; type and cross 8–10 units. Midazolam 0.5–1 mg IV at most; no IM injections; metoclopramide 10 mg and famotidine 20 mg IV 60 min before.",
    room: "IV 14 gauge or 7 Fr × 2, rapid infuser, red cell salvage, 8–10 units, with FFP, platelets and cryoprecipitate available; warm fluids, humidified gases, forced-air warmer. Arterial line and CVP or PA catheter (cirrhosis, big losses and shifts); TEE only for severe cardiopulmonary disease (variceal bleeding risk); no esophageal temperature probe or stethoscope with large varices; urinary catheter (mannitol 0.25–1 g/kg to maintain output). Serial ABGs, Hct, coagulation, calcium, electrolytes and glucose.",
    airway:
      "Rapid-sequence induction: propofol 1–2 mg/kg and succinylcholine 1–2 mg/kg in stable patients after restoring volume; etomidate 0.2 mg/kg or ketamine 1 mg/kg if unstable.",
    maintenance:
      "Fentanyl and isoflurane or sevoflurane titrated to hemodynamics; midazolam 0.1–0.2 mg/kg for amnesia when volatile is not tolerated (hepatic elimination); no N₂O (bowel distension); relaxant titrated with a nerve stimulator. Draining ascites can drop BP abruptly: rapid volume ± vasopressor. Prevent hypothermia; recheck labs after large transfusion.",
    positioning:
      "Supine; incision by shunt type (right subcostal, left subcostal or chevron, left thoracoabdominal, or midline); pad pressure points and protect the eyes.",
    concerns:
      "Massive hemorrhage, coagulopathy, hypotension with ascites drainage, hypothermia, encephalopathy, hepatorenal failure, aspiration.",
    postop:
      "Usually ICU and ventilation (fluid shifts, transfusion); uneventful elective cases may be extubated. Watch for coagulopathy, hypothermia, encephalopathy and renal failure; DIC screen if bleeding continues. PCA or parenteral opioids with multimodal analgesia; ondansetron.",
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
    procedure:
      "Devascularization of the esophagogastric region with portal perfusion preserved: Sugiura (esophageal transection and devascularization, splenectomy, pyloromyotomy; abdominal stage by midline and thoracic stage by left thoracotomy, often staged; 4–6 h), Hassab (upper stomach devascularization and splenectomy; about 4 h) or stapled esophageal transection above the GE junction. Blood loss 1000–2000 mL; ICU with PA catheter monitoring; mortality 5–14% for Sugiura (emergencies higher), up to 38% Hassab and 83% transection.",
    preop:
      "Cirrhosis (often alcoholic): hypoxemia (ascites, shunting, atelectasis; note the position they breathe best in and keep it until intubation and around extubation); hyperdynamic circulation with low SVR and a blunted response to stress, possible cardiomyopathy, CAD in older patients; ascites lowers FRC and venous return; encephalopathy; hepatorenal syndrome; anemia, hypersplenism (platelets under 50,000), low factors except VIII and fibrinogen, low-grade DIC; low sodium, potassium and albumin; impaired glucose regulation. Varices and ascites: full stomach. Tests: ABG, CXR, ECG (echo if LV function is uncertain), bilirubin, albumin, PT, transaminases, ammonia, CBC, platelets, PTT, DIC screen, electrolytes; type and cross 8–10 units. Midazolam 0.5–1 mg IV at most; no IM injections; metoclopramide 10 mg and famotidine 20 mg IV 60 min before.",
    room: "IV 14 gauge or 7 Fr × 2, rapid infuser, red cell salvage, 8–10 units, with FFP, platelets and cryoprecipitate available; warm fluids, humidified gases, forced-air warmer. Arterial line and CVP or PA catheter (cirrhosis, big losses and shifts); TEE only for severe cardiopulmonary disease (variceal bleeding risk); no esophageal temperature probe or stethoscope with large varices; urinary catheter (mannitol 0.25–1 g/kg to maintain output). Serial ABGs, Hct, coagulation, calcium, electrolytes and glucose.",
    airway:
      "Rapid-sequence induction: propofol 1–2 mg/kg and succinylcholine 1–2 mg/kg in stable patients after restoring volume; etomidate 0.2 mg/kg or ketamine 1 mg/kg if unstable.",
    maintenance:
      "Fentanyl and isoflurane or sevoflurane titrated to hemodynamics; midazolam 0.1–0.2 mg/kg for amnesia when volatile is not tolerated (hepatic elimination); no N₂O (bowel distension); relaxant titrated with a nerve stimulator. Draining ascites can drop BP abruptly: rapid volume ± vasopressor. Prevent hypothermia; recheck labs after large transfusion.",
    positioning:
      "Supine (left side elevated for the Sugiura thoracic stage); pad pressure points and protect the eyes.",
    concerns:
      "Massive hemorrhage, coagulopathy, esophagopleural leak, recurrent bleeding, encephalopathy, aspiration.",
    postop:
      "Usually ICU and ventilation (fluid shifts, transfusion); uneventful elective cases may be extubated. Watch for coagulopathy, hypothermia, encephalopathy and renal failure; DIC screen if bleeding continues. PCA or parenteral opioids with multimodal analgesia; ondansetron.",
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
    procedure:
      "Radial artery to cephalic vein at the wrist (Brescia-Cimino), snuffbox or forearm; PTFE loop or straight forearm graft (radial or ulnar artery or brachial artery to antecubital or brachial veins) or upper arm graft (brachial artery to basilic or axillary vein) when veins are poor. Arm abducted on a hand table; heparin; Doppler to confirm flow. 1–2 h; blood loss 25–100 mL; often outpatient. Thrombosis 8–32%, steal, rarely cardiac failure. Cefazolin 2 g (3 g over 120 kg).",
    preop:
      "End-stage renal disease: pulmonary edema, uremic pleuritis, pneumonia; hypertension, LVH, cardiomyopathy, uremic pericarditis or effusion, impaired baroreflexes; ask about the last dialysis and dry and current weight (dialysis within 24 h is usually best; transfuse during dialysis if needed); chronic anemia, platelet dysfunction (PT and PTT usually normal); slow gastric emptying (metoclopramide 10 mg and famotidine 20 mg IV); uremic CNS changes and peripheral and autonomic neuropathy (postural hypotension; document deficits); diabetes; immune impairment; hyperkalemia, high magnesium and phosphate, acidosis, hyponatremia. ECG, echo, CBC, platelets, PT, PTT, glucose, potassium. Low-dose premedication (exaggerated effects).",
    room: "Standard monitors; BP cuff and IV (18–20 gauge; access can be hard) on the non-operative arm; balanced salt 1–2 mL/kg/h, minimal fluid. Arm table.",
    airway:
      "Local anesthesia, upper extremity block (fewer drug effects; hematoma risk; see the wrist and arm block pages) or GA. Recent dialysis may leave residual heparin; no regional anesthesia with coagulopathy. GA: propofol with fentanyl 25–50 mcg; succinylcholine only if K⁺ under 5.5 mEq/L; otherwise cisatracurium 0.1–0.2 mg/kg (renal-independent) or rocuronium if sugammadex is available; etomidate 0.2–0.3 mg/kg if unstable.",
    maintenance:
      "Isoflurane or sevoflurane (no renal elimination needed); fentanyl or remifentanil rather than morphine (glucuronide accumulation, prolonged respiratory depression); reduce benzodiazepine doses (lower protein binding). Reversal is affected by acid-base, temperature, depth of block and drugs such as diuretics and antibiotics. Minimize fluids.",
    positioning:
      "Supine with the operative arm abducted on an arm table; pad pressure points and protect the eyes; nothing on the operative arm.",
    concerns:
      "Hyperkalemia, volume overload, residual heparin and uremic platelet dysfunction, prolonged drug effects, local anesthetic toxicity, aspiration risk with gastroparesis.",
    postop:
      "Oral analgesics; rare nerve injury or hematoma after brachial plexus block. Protect the access arm. PONV prophylaxis.",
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
    procedure:
      "Subclavian, IJ or femoral puncture (or cephalic or IJ cutdown) under fluoroscopy, with a subcutaneous tunnel (Hickman, Broviac, Groshong; 13 Fr Hickman or PermCath for dialysis) or a subcutaneous port and reservoir (Mediport, Portacath). 30–90 min; blood loss 10–50 mL; CXR in recovery; often outpatient. Thrombosis, infection, arterial puncture 6%, pneumothorax 1–2%. Cefazolin 2 g.",
    preop:
      "Chemotherapy, TPN, long-term antibiotics or hemodialysis: malignancy, chronic illness or infection, renal failure. For dialysis patients: End-stage renal disease: pulmonary edema, uremic pleuritis, pneumonia; hypertension, LVH, cardiomyopathy, uremic pericarditis or effusion, impaired baroreflexes; ask about the last dialysis and dry and current weight (dialysis within 24 h is usually best; transfuse during dialysis if needed); chronic anemia, platelet dysfunction (PT and PTT usually normal); slow gastric emptying (metoclopramide 10 mg and famotidine 20 mg IV); uremic CNS changes and peripheral and autonomic neuropathy (postural hypotension; document deficits); diabetes; immune impairment; hyperkalemia, high magnesium and phosphate, acidosis, hyponatremia. ECG, echo, CBC, platelets, PT, PTT, glucose, potassium. Low-dose premedication (exaggerated effects).",
    room: "Standard monitors with ECG watched for ectopy during placement; image intensifier or fluoroscope; IV 18–20 gauge; minimal fluid, especially in renal failure.",
    airway:
      "Local anesthesia with IV sedation (MAC) for most; GA for some ESRD or uncooperative patients. Recent dialysis may leave residual heparin; no regional anesthesia with coagulopathy. GA: propofol with fentanyl 25–50 mcg; succinylcholine only if K⁺ under 5.5 mEq/L; otherwise cisatracurium 0.1–0.2 mg/kg (renal-independent) or rocuronium if sugammadex is available; etomidate 0.2–0.3 mg/kg if unstable.",
    maintenance:
      "Sedation titrated to keep the patient breathing and still; for GA, Isoflurane or sevoflurane (no renal elimination needed); fentanyl or remifentanil rather than morphine (glucuronide accumulation, prolonged respiratory depression); reduce benzodiazepine doses (lower protein binding). Reversal is affected by acid-base, temperature, depth of block and drugs such as diuretics and antibiotics. Minimize fluids.",
    positioning:
      "Supine in slight Trendelenburg for subclavian, IJ or femoral puncture under fluoroscopy; pad pressure points and protect the eyes.",
    concerns:
      "Ectopy during wire and catheter placement, arterial puncture, pneumothorax, bleeding or pocket hematoma, catheter malposition, renal failure physiology in dialysis patients.",
    postop:
      "CXR in the recovery room to confirm catheter position and exclude pneumothorax; often outpatient. Oral analgesics. PONV prophylaxis.",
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
    procedure:
      "Stab avulsion of marked varicosities, or high ligation and stripping of the greater (or lesser) saphenous vein from ankle to groin, with compression wrap; perforator ligation (subfascial, short posterior incision) after ulcers heal, saphenous resection only with a patent deep system; endovenous laser or RF ablation now usual (under local). 2–3 h; blood loss 50–250 mL; postop DVT up to 5% after stripping. Antibiotics only with an infected ulcer (by culture, or cefazolin 2 g).",
    preop:
      "ASA I–II mostly; tests by history; Hct and platelets, and coagulation status if regional is planned. Standard premedication if needed.",
    room: "Standard monitors; IV 18 gauge × 1; balanced salt 2–3 mL/kg/h. LMA or tubes; tourniquet may be used for avulsion.",
    airway:
      "GA with LMA or mask suitable for many; or spinal (sitting or lateral, operative side down) with 0.75% hyperbaric bupivacaine 7–10 mg or 0.5% hyperbaric tetracaine 10–12 mg for T10–T12 (continuous spinal titrated to T12); or epidural with a test dose of 3 mL 1.5% lidocaine with epinephrine 1:200,000, then 3–5 mL increments (usually under 15 mL). Local: field block plus ilioinguinal and iliohypogastric blocks with 0.5% bupivacaine with epinephrine, or surgeon's tumescent 0.05% buffered lidocaine with epinephrine (up to 10 mg/kg).",
    maintenance:
      "Standard maintenance, with GA, regional or local with sedation chosen by the extent of surgery, physical status and patient and surgeon preference; minimal blood loss.",
    positioning:
      "Supine (the lesser saphenous may need a posterior approach); legs prepped; pad pressure points and protect the eyes.",
    concerns:
      "Cauda equina syndrome after large intrathecal doses, urinary retention, local anesthetic toxicity with tumescent volumes, DVT.",
    postop:
      "Check bowel and bladder function and perineal sensation after continuous spinals (cauda equina; neurology if present); intermittent catheterization for retention. Oral acetaminophen with codeine or oxycodone; leg elevated, short walks, support stockings and SCDs. Ondansetron.",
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
    procedure:
      "Median sternotomy, aortic and bicaval cannulation, caval tapes against venous air, recipient heart excised; donor left atrial cuff, then cavae (bicaval) or right atrium, then PA and aorta; de-airing, unclamping and reperfusion; ICD explanted after closure. Cross-clamp 45–60 min, 3–4 h; blood loss 500–1500 mL; ICU 1–2 days. Methylprednisolone 500 mg at reperfusion; basiliximab or rATG later. Neonates (HLHS) need deep hypothermic arrest and arch reconstruction. Early rejection, infection, pulmonary hypertension with RV dysfunction, nodal rhythms, bleeding, coronary air. Cefazolin 2 g.",
    preop:
      "Severe CHF (50% 6-month mortality when severe); inotropes (dobutamine, milrinone), VAD or ECMO; pulmonary hypertension and its vasodilator responsiveness from right heart catheterization; EF, VO₂ max, sodium under 130 (worse survival), arrhythmia history and antiarrhythmics. Anticoagulation for cardiomyopathy, VAD or ECMO: reverse warfarin with FFP or PCC (Kcentra) and vitamin K. Hepatic congestion (low synthetic function), renal function; Hct, PT, PTT, fibrinogen, platelets, electrolytes, creatinine. Mild hypokalemia is usually left (the graft brings potassium). Premedication usually unnecessary; O₂ before transport; aspiration risk (unscheduled, oral cyclosporine): famotidine 20 mg and metoclopramide 10 mg IV in the OR.",
    room: "Strict asepsis for all lines (immunosuppression). Arterial line under local before induction; triple-lumen CVP after intubation through an 8.5 Fr introducer for a later PA catheter (some prefer the left IJ to spare the right for biopsies); TEE; urinary catheter with thermistor (no nasopharyngeal probe with full heparin); cerebral oximetry. IV 14–16 gauge × 1–2 (second line with previous sternotomy); balanced salt 4–6 mL/kg/h. Air on the anesthesia machine. Epinephrine, isoproterenol, milrinone, inhaled NO or epoprostenol, vasopressin, norepinephrine, nitroprusside; platelets, FFP, cryoprecipitate, PCC. Difficult airway aids.",
    airway:
      "Induce only after the harvest team confirms a normal donor heart. Preoxygenate; cricoid pressure; fentanyl 2–4 mcg/kg or sufentanil 0.5–2 mcg/kg, propofol 0.5–1 mg/kg titrated or etomidate 0.1–0.2 mg/kg, ± midazolam; rocuronium 1–1.5 mg/kg; secure the airway quickly (no hypoxia or hypercarbia). Epinephrine 0.05–0.10 mcg/kg/min during induction for low EF; slow circulation delays onset (avoid overdose); avoid bradycardia; treat hypotension with inotropes; fluid boluses poorly tolerated. If the graft is delayed, keep warm and give more opioid only just before incision.",
    maintenance:
      "Cumulative fentanyl 10–20 mcg/kg or sufentanil 1.5–5 mcg/kg, midazolam 0.15 mg/kg, rocuronium 3–4 mg/kg; antifibrinolytic. After bypass: junctional rhythm is common; isoproterenol 20–50 ng/kg/min or epinephrine 50–100 ng/kg/min to HR 100–120 (atropine and neostigmine do not act on the denervated heart; no reflex bradycardia). RV failure from pulmonary hypertension: epinephrine 20–100 ng/kg/min ± milrinone 0.2–0.5 mcg/kg/min, inhaled NO 20 ppm or epoprostenol 0.05 mcg/kg/min, PGE₁ 20–100 ng/kg/min or NTG 0.2–2.0 mcg/kg/min; coronary air in the RCA (wait for it to clear). Vasoplegia (especially after LVAD): vasopressin or norepinephrine 0.05–0.2 mcg/kg/min. Afterload: nitroprusside 0.2–2.0 mcg/kg/min or clevidipine 1–6 mg/h. The denervated heart is very preload-sensitive. TEE for RV function, air and filling. Bleeding: protamine then platelets, FFP, red cells, cryoprecipitate (redo chests), PCC after warfarin, antifibrinolytic, then factor VIIa or FEIBA. Mannitol and furosemide for poor urine output. Bypass conduct as on the cardiopulmonary bypass page.",
    positioning:
      "Supine with arms padded at the sides and a chest roll; pad pressure points and protect the eyes; raise the back of the table for dyspnea before induction.",
    concerns:
      "Hemodynamic collapse at induction, bradycardia, RV failure and pulmonary hypertension after bypass, vasoplegia, bleeding and coagulopathy, infection, rejection.",
    postop:
      "Transport with a Mapleson D or Jackson-Rees circuit and propofol 20–50 mcg/kg/min or dexmedetomidine sedation; cardiac ICU ventilation 1–2 days. Avoid hypoxia, hypercarbia, acidosis and low minute ventilation (pulmonary hypertension); continue inhaled NO, epinephrine 0.02–0.1 mcg/kg/min or isoproterenol 10–150 ng/kg/min for the RV; fluid overload from transfusion can cause RV dysfunction. Oliguria from preexisting disease, cyclosporine or CPB. PCA after extubation; multimodal analgesia.",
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
    procedure:
      "Single lung (usually left; lateral thoracotomy) or bilateral sequential (clamshell, bilateral anterior thoracotomy or sternotomy; supine), with OLV essential (or a blocker placed from the field). Recipient pneumonectomy, then bronchial, PA and left atrial (pulmonary vein) anastomoses; bilateral cases repeat this side by side. CPB as needed for instability during OLV or PA clamping, almost always with severe pulmonary hypertension; some centers do BSLT without CPB (standby). Single 2–3 h, blood loss under 500 mL (more with CPB); bilateral 5–6 h, 500–2000 mL; ICU 3–7 days; mortality about 5%; bleeding and bronchial leak or stenosis 2–4%. Cefazolin 2 g every 4 h; pseudomonas cover in cystic fibrosis. Tacrolimus, mycophenolate and steroids.",
    preop:
      "End-stage fibrosis, emphysema, cystic fibrosis, bronchiectasis or pulmonary hypertension. Predict CPB: V/Q scan (little perfusion to the nonoperative lung), room-air PaO₂ under 45 mm Hg, mean PAP over 40 and PVR over 5 mm Hg/min/L; PFT, ABG. RV dysfunction and TR (echo, catheterization; severe when PA pressure exceeds two-thirds systemic; note vasodilator response); often heavily diuresed; cystic fibrosis and bronchiectasis can develop vasoplegia on CPB (vasopressin, norepinephrine). Enlarged PA can stretch the left recurrent laryngeal nerve (hoarseness): aspiration risk. Right-to-left shunt: no IV air. Polycythemia (special coagulation tubes; autologous blood at CPB start). Cachexia excludes. Home O₂ before transport; premedication usually unnecessary; H2 blocker and metoclopramide 10–20 mg IV.",
    room: "Strict asepsis. Arterial line under local before induction; PA catheter (insert after induction and positive pressure in very dyspneic, dry patients to avoid air embolism); urinary catheter with thermistor; TEE (RV function; PA anastomosis over 1 cm, pulmonary veins over 0.5 cm, Doppler 100 cm/s or less); cerebral oximetry; tape over ECG leads. IV 14–16 gauge × 1–2; balanced salt 4 mL/kg/h; no air in lines. DLT 39–41 Fr (men) or 35–37 Fr (women), or tube and blocker for tenacious cystic fibrosis secretions; fiberoptic scope; inhaled NO or epoprostenol; NTG, nitroprusside, PGE₁, epinephrine, vasopressin, norepinephrine. CPB ready.",
    airway:
      "Arterial line first; induce once the procurement team confirms donor lung suitability and arrival time. Preoxygenate; midazolam 0.05–0.1 mg/kg, fentanyl 2–4 mcg/kg, propofol 0.5–1 mg/kg or etomidate 0.2–0.3 mg/kg, rocuronium 1–1.5 mg/kg or vecuronium 0.1–0.2 mg/kg; cricoid pressure (unscheduled surgery, possible cord dysfunction). Left DLT placed with the fiberoptic scope (a proximal left bronchial cuff does not hinder surgery) and rechecked after turning lateral.",
    maintenance:
      "Opioid/O₂/air ± isoflurane (if no hypoxemia or RV failure); cumulative fentanyl 10–20 mcg/kg or sufentanil 10–15 mcg/kg, midazolam 0.2 mg/kg; inhaled NO or epoprostenol after induction for RV function or oxygenation; frequent suctioning in cystic fibrosis; antifibrinolytic if CPB. OLV: CPAP 5 cm H₂O O₂ to the nondependent lung, adjust; reinflate intermittently; CPB if oxygenation fails. PA clamping improves V/Q but can cause severe pulmonary hypertension and RV failure: NTG 0.2–2, nitroprusside 0.2–10 mcg/kg/min, PGE₁ 20–100 ng/kg/min or inhaled NO 20–40 ppm without systemic hypotension, epinephrine 20–100 ng/kg/min for the RV; watch TEE and right atrial pressure for TR; CPB if RV failure is uncontrolled. Unclamp only when the new lung can be ventilated (otherwise profound shunt): PIP 20–25 cm H₂O, FiO₂ 0.3–0.5 (reperfusion injury), PEEP and inhaled NO; methylprednisolone 500–1000 mg at reperfusion.",
    positioning:
      "Single lung: lateral decubitus with axillary roll, airplane splint, arm not hyperextended beyond 90°; recheck the DLT after turning. Bilateral: supine with arms above the head for the clamshell (airway hard to reach; watch for kinked lines). Pad pressure points and protect the eyes.",
    concerns:
      "Hypoxemia and hypercarbia on OLV, RV failure with PA clamping, air embolism through intracardiac shunts or during line insertion, aspiration, vasoplegia, bleeding, primary graft dysfunction and pulmonary edema.",
    postop:
      "Reinflate under vision and check bronchial closure; suction both lumens and change the DLT to an 8.0 mm or larger single-lumen tube (some do this on CPB with the fiberoptic scope); ICU ventilated. Pulmonary edema (no lymphatics in the graft): diuresis and fluid restriction. Avoid hypoxemia, hypercarbia, acidosis and hypoventilation; inhaled NO 20 ppm, RV inotropes (isoproterenol combines inotropy, pulmonary vasodilation and chronotropy); ECMO for refractory hypoxemia. Epidural opioid infusion, placed in the ICU only after coagulation is normal if CPB was used.",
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
    procedure:
      "Median sternotomy (occasionally clamshell) on CPB with bicaval cannulation: recipient heart removed as for heart transplant (PA near the ligamentum preserved to protect the left recurrent laryngeal nerve), lungs excised, trachea divided above the carina; tracheal, aortic and caval anastomoses; extensive posterior mediastinal hemostasis (collaterals bleed, especially after previous thoracotomy or cystic fibrosis scarring); pleural and mediastinal drains. 4–5 h; blood loss 500–2000 mL; ICU 3–7 days; mortality 10–15%; early rejection 75%, infection 30–40%. Pacing wire and isoproterenol to HR 100–110.",
    preop:
      "Terminally ill with Eisenmenger syndrome, primary pulmonary hypertension with heart failure, or combined disease. Enlarged PA can paralyze the left vocal cord (aspiration). Right-to-left shunts: history of emboli; no IV air. Catheterization data (pulmonary pressures, vasodilator response), ECG, echo, ABG. Recent anticoagulants; Hct, PT, PTT (special tubes with severe polycythemia), platelets, fibrinogen; renal and hepatic function; mild hypokalemia left alone. O₂ before transport; premedication usually unnecessary; famotidine 20 mg and metoclopramide 10–20 mg IV.",
    room: "Strict asepsis; air available on the machine. Arterial line under local before induction; CVP after induction with an introducer for a PA catheter (double-stick right IJ, or left IJ to spare the right for biopsies); urinary catheter; TEE; cerebral oximetry. IV 14–16 gauge × 2; no air in lines. Single-lumen tube 8.0 mm or larger. Platelets, cryoprecipitate, FFP, red cells, DDAVP 0.3 mcg/kg, PCC, FEIBA, factor VIIa. Sterile Jackson-Rees circuit for transport.",
    airway:
      "Induce only after the harvest team confirms the graft. O₂ and monitors, raise the back if dyspneic; cricoid pressure for aspiration risk. Titrated propofol 0.5–1 mg/kg and fentanyl 2–4 mcg/kg (etomidate 0.1–0.2 mg/kg if hypotensive), rocuronium 1–1.5 mg/kg early; midazolam or scopolamine for amnesia; no N₂O (raises PVR, lowers FiO₂, expands air bubbles). Avoid acidosis, hypoxia, light anesthesia and extremes of lung volume. Mask ventilate and release cricoid only once the cuffed tube is in.",
    maintenance:
      "Cumulative fentanyl 10–20 mcg/kg or sufentanil 10–15 mcg/kg, midazolam 0.05–0.15 mg/kg, vecuronium 0.3–0.5 mg/kg or rocuronium 2–3 mg/kg; antifibrinolytic. After the tracheal anastomosis: sterile suction, gentle manual ventilation with air to reinflate under vision; methylprednisolone 250–1000 mg at reperfusion; once warm, lowest FiO₂ for SpO₂ 90% or more (usually 0.4–0.5), PIP 20–30 cm H₂O, VT 6–8 mL/kg, PEEP and inhaled NO as needed. Denervated heart: junctional rhythm is common; epinephrine 50–100 ng/kg/min or isoproterenol 10–75 ng/kg/min to HR 100–120; atropine and neostigmine do not change HR and hypertension causes no reflex bradycardia; biatrial anastomosis gives two P waves; output is very preload-sensitive. Afterload: nitroprusside or clevidipine; pulmonary vasodilators: inhaled NO, epoprostenol, PGE₁ 20–100 ng/kg/min, NTG 0.2–2.0 mcg/kg/min; RV inotropes epinephrine 0.05–0.10 mcg/kg/min, milrinone 0.2–0.4 mcg/kg/min or isoproterenol. Bleeding after CPB is often major (anticoagulants, liver dysfunction, previous chest surgery): protamine, platelets, cryoprecipitate, FFP, red cells, aminocaproic acid, DDAVP 0.3 mcg/kg, then PCC, FEIBA or factor VIIa. Mannitol and furosemide for oliguria.",
    positioning:
      "Supine for median sternotomy (a bilateral anterior thoracotomy is used occasionally); pad pressure points and protect the eyes.",
    concerns:
      "Pulmonary hypertensive crisis and RV failure, paradoxical air embolism, aspiration, massive bleeding from mediastinal collaterals, graft pulmonary edema, rejection and infection.",
    postop:
      "ICU ventilation 1–2 days; pulmonary edema (no lymphatics): diuresis and fluid restriction; avoid hypoxia, hypercarbia, acidosis and hypoventilation; inhaled NO 20 ppm; isoproterenol for RV support and rate. Cyclosporine nephrotoxicity, steroid effects. Endomyocardial and transbronchial biopsies for rejection. PCA; multimodal analgesia.",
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
    procedure:
      "Midline laparotomy: washings, exploration, biopsies, TAH/BSO, pelvic and paraaortic lymphadenectomy (vascular injury risk), omentectomy, appendectomy, and removal of all visible tumor (aim under 1 cm residual) with CUSA or argon beam; bowel resection in about 25%, sometimes splenectomy, pancreatectomy or gastrostomy; intraperitoneal port. Fertility-sparing unilateral salpingo-oophorectomy for selected stage I; laparoscopic staging for early disease. 1–5 h; blood loss 250–500 mL (stage I) to over 500–1000 mL (advanced); ICU for some. Cefoxitin or cefotetan 2 g, redosed. Dorsal lithotomy if lower bowel resection is likely.",
    preop:
      "Often late stage: ascites and pleural effusions (dyspnea, orthopnea; consider draining a large effusion), malnutrition, prior chemotherapy. ECHO and NT-proBNP for cardiac function; exercise tolerance. Bowel prep: hydrate IV. CBC (carboplatin thrombocytopenia), renal function, type and screen (consider cross), hepatic function and PT/PTT. Chemotherapy effects: bleomycin lung toxicity (dose-related, much more over 200 mg/m², worse with vincristine or cisplatin; keep FiO₂ at or below 39% with SpO₂ 93% or more); doxorubicin or daunorubicin cardiomyopathy (review serial echoes; cardiology for CHF or ECG changes); peripheral neuropathy (vincristine, paclitaxel, cisplatin; document deficits); vincristine SIADH and weakness (smaller relaxant doses with a twitch monitor); cyclophosphamide prolongs neuromuscular block; marrow suppression with a nadir at 10–14 days (platelets under 50,000: transfuse; caution with neuraxial blocks; neutrophils under 1000: isolation); nephrotoxicity (cisplatin). Steroids: prednisone over 10 mg/day for over 2 weeks: hydrocortisone 100 mg IV then 2–3 doses every 8 h. Midazolam 1–2 mg IV; acetaminophen 1000 mg, gabapentin 300 mg, celecoxib 200 mg PO; aprepitant 40 mg for severe PONV history; prophylactic heparin.",
    room: "IV 16–18 gauge × 2 (ports and Hickman lines can be used); balanced salt goal-directed with a fluid warmer; 5% albumin for rapid volume if Hct is acceptable; type and screen, consider type and cross. Arterial line and CVP for extensive surgery or comorbidities; Foley; SCDs; forced-air and bed warming.",
    airway:
      "GA ± epidural (placed preop for postop analgesia and to reduce anesthetic needs). Standard induction; full-stomach precautions with ascites. Epidural: 2% lidocaine ± epinephrine 1:200,000 or 0.25% bupivacaine 10–20 mL, then about 3–5 mL/h; morphine 2–4 mg or hydromorphone 0.3–0.6 mg epidurally for postop pain.",
    maintenance:
      "Balanced volatile and/or propofol 25–150 mcg/kg/min with opioid; relaxation by nerve stimulator; epidural bupivacaine-opioid; NG or OG tube; ketamine 0.5 mg/kg then 5 mcg/kg/min. Goal-directed euvolemia (BP, pulse pressure variation, HR, ABG, urine, blood loss ± CVP); third-space losses can reach 10–15 mL/kg/h; removing large ascites can drop BP; regional plus GA may need more fluid. Red cells for Hct under 25%; FFP and platelets for coagulopathy (check PT, PTT and platelets with large losses). Prevent hypothermia.",
    positioning:
      "Supine, or dorsal lithotomy if lower bowel resection is expected; pad pressure points carefully in long cases and protect the eyes; SCDs.",
    concerns:
      "Hypotension with ascites drainage, large third-space and blood losses, vascular injury during lymphadenectomy, hypothermia, coagulopathy, aspiration with ascites, chemotherapy toxicities.",
    postop:
      "Extubate at the end unless unstable or still being resuscitated (borderline lungs: ABG on spontaneous breathing first); reverse with neostigmine 0.07 mg/kg with glycopyrrolate 0.01 mg/kg or sugammadex 2–4 mg/kg; ICU for unstable patients. TAP block or wound infiltration. Multimodal analgesia: acetaminophen 1000 mg every 6 h, gabapentin, ibuprofen 200–800 mg or celecoxib 200 mg every 12 h, oxycodone 5–10 mg or hydromorphone 0.2–0.5 mg IV for breakthrough, ± PCA, epidural, IV ketamine or lidocaine. Dexamethasone and ondansetron. Early feeding, mobilization, Foley removal, VTE prophylaxis; chewing gum. Watch for bleeding, VTE, effusions and respiratory insufficiency.",
    sources: ["jaffe6-8.1"],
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
    procedure:
      "After neoadjuvant chemotherapy or suboptimal primary surgery: exploration, washings, biopsies, adhesiolysis, resection of residual tumor, lymphadenectomy if not done before; second-look assessment (now uncommon, replaced by CA 125 and imaging) to guide therapy; intraperitoneal port. 2–3 h; blood loss 350–700 mL; PACU to ward. Cefoxitin or cefotetan 2 g.",
    preop:
      "Often in poor condition from malnutrition or chemotherapy toxicity; ports usable for induction. Chemotherapy effects: bleomycin lung toxicity (dose-related, much more over 200 mg/m², worse with vincristine or cisplatin; keep FiO₂ at or below 39% with SpO₂ 93% or more); doxorubicin or daunorubicin cardiomyopathy (review serial echoes; cardiology for CHF or ECG changes); peripheral neuropathy (vincristine, paclitaxel, cisplatin; document deficits); vincristine SIADH and weakness (smaller relaxant doses with a twitch monitor); cyclophosphamide prolongs neuromuscular block; marrow suppression with a nadir at 10–14 days (platelets under 50,000: transfuse; caution with neuraxial blocks; neutrophils under 1000: isolation); nephrotoxicity (cisplatin). Steroids: prednisone over 10 mg/day for over 2 weeks: hydrocortisone 100 mg IV then 2–3 doses every 8 h. CXR if prior chemotherapy (lung injury), PFTs with dyspnea; ECG, echo and NT-proBNP; renal function; electrolytes and LFTs; CBC, creatinine, albumin, PT/PTT. Diabetes and obesity common. Midazolam 1–2 mg IV; acetaminophen 1000 mg, gabapentin 300 mg and celecoxib 200 mg PO; stress-dose hydrocortisone 100 mg IV if indicated.",
    room: "IV 16–18 gauge × 1–2 (ports and Hickman lines can be used); balanced salt goal-directed with a fluid warmer; 5% albumin for rapid volume if Hct is acceptable; type and screen, consider type and cross. Arterial line and CVP for extensive surgery or comorbidities; Foley; SCDs; forced-air and bed warming. Balanced salt about 7–10 mL/kg/h; urine over 0.5 mL/kg/h.",
    airway:
      "GA ± epidural (placed preop for postop analgesia and to reduce anesthetic needs). Standard induction; full-stomach precautions with ascites. Epidural: 2% lidocaine ± epinephrine 1:200,000 or 0.25% bupivacaine 10–20 mL, then about 3–5 mL/h; morphine 2–4 mg or hydromorphone 0.3–0.6 mg epidurally for postop pain. Choose induction agents with renal function and case length in mind.",
    maintenance:
      "Balanced volatile and/or propofol 25–150 mcg/kg/min with opioid; relaxation by nerve stimulator; epidural bupivacaine-opioid; NG or OG tube; ketamine 0.5 mg/kg then 5 mcg/kg/min. Goal-directed euvolemia (BP, pulse pressure variation, HR, ABG, urine, blood loss ± CVP); third-space losses can reach 10–15 mL/kg/h; removing large ascites can drop BP; regional plus GA may need more fluid. Red cells for Hct under 25%; FFP and platelets for coagulopathy (check PT, PTT and platelets with large losses). Prevent hypothermia.",
    positioning:
      "Supine or dorsal lithotomy; pad pressure points and protect the eyes; antiembolism stockings and SCDs.",
    concerns:
      "Bleomycin lung injury with high FiO₂, anthracycline cardiomyopathy, prolonged block with cyclophosphamide or vincristine weakness, thrombocytopenia and neuraxial bleeding, adrenal suppression, hypothermia and bleeding.",
    postop:
      "Extubate at the end unless unstable or still being resuscitated (borderline lungs: ABG on spontaneous breathing first); reverse with neostigmine 0.07 mg/kg with glycopyrrolate 0.01 mg/kg or sugammadex 2–4 mg/kg; ICU for unstable patients. TAP block or wound infiltration. Multimodal analgesia: acetaminophen 1000 mg every 6 h, gabapentin, ibuprofen 200–800 mg or celecoxib 200 mg every 12 h, oxycodone 5–10 mg or hydromorphone 0.2–0.5 mg IV for breakthrough, ± PCA, epidural, IV ketamine or lidocaine. Dexamethasone and ondansetron. Early feeding, mobilization, Foley removal, VTE prophylaxis; chewing gum. Watch for bleeding, VTE, effusions and respiratory insufficiency.",
    sources: ["jaffe6-8.1"],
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
    procedure:
      "En bloc (bull's head incision) or the commoner three-incision technique (separate groin and vulvar incisions), or hemivulvectomy with unilateral groin dissection for small lateral stage I lesions; groin and femoral node dissection (Cloquet node to frozen section), saphenous vein ligated, vulva excised to the urogenital diaphragm; drains; flaps or grafts if needed; sentinel node mapping with tracer and blue dye in selected early cancers. Modified dorsal lithotomy in Allen stirrups; two teams. 3–4 h (hemivulvectomy 2–3 h); blood loss 500–1000 mL (250–500 mL); wound breakdown 40–80%, lymphedema 25–30%; mortality 1–2%. Cefoxitin or cefotetan 2 g.",
    preop:
      "Median age 70: smoking and lung disease (CXR, PFTs if symptomatic), hypertension and atherosclerosis (ECG, NT-proBNP; cardiology for angina, recent MI, CHF or murmurs), diabetes (glucose, HbA1c; neuropathy), obesity, chronic anemia (Hb, platelets), creatinine over 65 (clearance falls with normal creatinine). IV hydration if bowel-prepped. Midazolam 1–2 mg IV; acetaminophen 1000 mg, gabapentin 300–600 mg, celecoxib PO; prophylactic heparin.",
    room: "IV 16–18 gauge × 2; balanced salt 6–8 mL/kg/h, warm fluids, goal-directed; blood available (femoral vessel injury). Arterial line (labs) and CVP for poor condition or cardiopulmonary disease; Foley; SCDs.",
    airway:
      "GA, regional or both. GA: standard induction. Epidural: 2% lidocaine ± epinephrine 1:200,000 or 0.25% bupivacaine 10–20 mL, then about 3–5 mL/h; morphine 2–4 mg epidurally. CSE: hyperbaric bupivacaine 10–12 mg ± preservative-free morphine 0.1–0.2 mg to T10.",
    maintenance:
      "Standard maintenance; ketamine 0.5 mg/kg then 5 mcg/kg/min for analgesia. Red cells for Hct under 21% in healthy patients and under 25% with cardiac or pulmonary disease. Keep warm.",
    positioning:
      "Modified dorsal lithotomy in Allen universal stirrups (two teams work at once). Lithotomy: pad pressure points (peroneal nerve at the fibular head: foot drop and numb dorsum of the foot) and protect the eyes; SCDs.",
    concerns:
      "Femoral vessel injury and rapid bleeding, hypothermia, VTE and PE (femoral vessel trauma), wound breakdown, comorbidities of the elderly.",
    postop:
      "TAP block or wound infiltration. Multimodal analgesia: acetaminophen, gabapentin 600 mg three times daily, ibuprofen or celecoxib, oxycodone or hydromorphone for breakthrough, ± epidural, IV ketamine or lidocaine. Dexamethasone and ondansetron. VTE prophylaxis; early feeding and mobilization; wound care.",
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
    procedure:
      "Cold-knife or laser cone of the cervix for dysplasia with unsatisfactory colposcopy, positive endocervical curettage or suspected microinvasion (most LEEPs are done in the office under paracervical block); dilute vasopressin, phenylephrine or 1:200,000 epinephrine infiltrated (not in pregnancy); vaginal pack. Laser vaporization of preinvasive vulvar, vaginal or cervical lesions. 30–90 min; blood loss 50–200 mL (100–350 mL in pregnancy); hemorrhage 5–10%; in pregnancy fetal loss 10–15% and preterm labor risk.",
    preop:
      "Usually young and healthy; ECG over 60 for laser cases. Pregnancy test; hemoglobin. Pregnancy: anesthetic effects on the fetus, especially the first trimester. Midazolam 1–2 mg IV (usually held in pregnancy); acetaminophen 1000 mg, celecoxib PO.",
    room: "Standard monitors; IV 18–20 gauge; balanced salt 2–4 mL/kg/h. Laser: goggles for the patient and all staff, fire precautions (FiO₂ 0.3 or less, extinguisher location), smoke evacuation for viral particles. Fetal monitoring for a viable pregnancy.",
    airway:
      "Local or MAC (propofol, midazolam and fentanyl in small doses) for most; LMA or GA otherwise (rapid sequence with cricoid pressure after 20 weeks' gestation). Spinal (hyperbaric bupivacaine 10–12 mg to T10 with a 25 gauge pencil-point needle), epidural (2% lidocaine ± epinephrine or 0.25% bupivacaine 10–15 mL; morphine 2–4 mg or hydromorphone 0.3–0.6 mg) or CSE; regional is preferred in pregnancy when local is not tolerated. Prehydrate 500–1000 mL before neuraxial block; ephedrine 5–10 mg or phenylephrine 50–100 mcg for hypotension.",
    maintenance:
      "Standard maintenance without relaxation; a rapidly reversible technique (propofol, sevoflurane or desflurane ± N₂O) suits day surgery; limit opioids. Supplemental O₂ with sedation; FiO₂ 0.3 or less during laser use.",
    positioning:
      "Lithotomy: pad pressure points (peroneal nerve at the fibular head: foot drop and numb dorsum of the foot) and protect the eyes; SCDs. Left uterine displacement with a wedge after about 20 weeks (earlier if supine hypotension).",
    concerns:
      "Bleeding (more in pregnancy), laser fire and eye injury, viral particles in the plume, peroneal nerve injury, premature labor, postdural puncture headache.",
    postop:
      "Watch for bleeding. Acetaminophen and celecoxib; ondansetron ± dexamethasone. Postdural puncture headache may need an epidural blood patch. Early feeding and mobilization.",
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
    procedure:
      "Cervical dilation, suction curettage (often under ultrasound), then gentle sharp curettage; IV oxytocin once tissue is coming out; paracervical dilute vasopressin or 1% lidocaine with epinephrine unless thyrotoxic or hypertensive. Over 12 weeks' size: laparotomy set ready; over 16 weeks: trophoblastic embolization (pulmonary hypertension and edema, hypotension, right heart failure) in 11–27%, pulmonary edema 2–11%. 30–60 min; blood loss 200–400 mL; outpatient for small moles, observation or ICU for large. Cefotetan 2 g or doxycycline; RhoGAM 300 mcg within 72 h if Rh negative.",
    preop:
      "Usually diagnosed at 12–18 weeks with a large uterus and bleeding. Hyperemesis and bleeding: hypovolemia and masked anemia (hydrate if tachycardic or orthostatic). Preeclampsia: hypertension, proteinuria, pulmonary edema; magnesium seizure prophylaxis (check level and reflexes; it depresses the myocardium, potentiates nondepolarizers and promotes uterine atony; calcium is the antidote); invasive BP if severe; seizures: propofol 20–40 mg or midazolam 1–2 mg, O₂ and intubate if needed. Hyperthyroidism from hCG: thyroid tests and treatment before surgery; beta-blockers if suspected (oxytocin, anesthesia or surgery can trigger storm). Respiratory distress may be tumor embolism (ABG). CBC, platelets, hCG, LFTs, PT, PTT, magnesium, type and screen or cross. Midazolam 1–2 mg IV.",
    room: "Standard monitors; arterial line ± CVP or PA catheter for thyrotoxicosis, preeclampsia, hemorrhage or vasodilator infusions; TEE or CVP for large moles; Foley. IV 16–18 gauge (one large line), blood available; balanced salt 2–4 mL/kg/h, cautious with magnesium. Oxytocin 30–40 U/L; methylergonovine 0.2 mg IM (not with hypertension or preeclampsia); labetalol, hydralazine, esmolol, nitroprusside.",
    airway:
      "Rapid sequence with cricoid pressure; blunt the laryngoscopy response in preeclampsia with labetalol, hydralazine, esmolol or remifentanil. Regional alternatives: spinal hyperbaric bupivacaine 10–12 mg to T10, or epidural 2% lidocaine ± epinephrine 10–20 mL or 0.25% bupivacaine 10–15 mL.",
    maintenance:
      "Standard maintenance, volatile under 1 MAC to avoid uterine relaxation; reduce relaxant with magnesium. Preeclampsia: labetalol, hydralazine or nitroprusside to DBP 90–100 mm Hg. Oxytocin started about halfway at 250 mL/h (large boluses cause hypotension). Bleeding from perforation, cervical laceration or atony. Embolization (especially over 16 weeks) may need ventilation with PEEP, hemodynamic support and ICU.",
    positioning:
      "Lithotomy: pad pressure points (peroneal nerve at the fibular head: foot drop and numb dorsum of the foot) and protect the eyes; SCDs.",
    concerns:
      "Trophoblastic embolization and pulmonary edema, hemorrhage and atony, thyroid storm, preeclampsia and magnesium effects, aspiration, uterine perforation.",
    postop:
      "Extubate fully awake with reflexes. Continue oxytocin; surgeons assess significant bleeding. Monitor BP closely in preeclampsia; ICU if unstable; treat embolization aggressively. Ondansetron 4 mg; acetaminophen, ibuprofen or celecoxib. RhoGAM if Rh negative.",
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
    procedure:
      "Exploration first (positive nodes, extrapelvic spread or sidewall extension abort the case; may then debulk with CUSA or give intraoperative radiation); en bloc removal of uterus, cervix, vagina, bladder and rectum (anterior spares the rectum; posterior spares the bladder) by combined abdominal and perineal approach, internal iliac anterior divisions ligated; urinary diversion (ileal or colonic conduit or continent), colostomy or low anastomosis, omental sling or mesh, gracilis or rectus flap vaginal reconstruction (adds 2–3 h and 300 mL). Two teams; 8–12 h (5–10 h anterior or posterior); ICU 2–3 days; mortality under 5%. Cefoxitin or cefotetan 2 g redosed (alternatives ertapenem, or ampicillin, gentamicin and metronidazole). NG tube; triple-lumen central line.",
    preop:
      "Usually recurrent cervical cancer after radiation (or other pelvic cancers); prior chemotherapy toxicities (see the second-look page). Exercise tolerance, CAD or CHF optimized, echo after cardiotoxic chemotherapy, ECG and NT-proBNP; neurologic history; diabetes (glucose, HbA1c); recent steroids; ascites and malnutrition; anemia (CBC, PT, PTT; type and cross). VTE: SCDs and heparin; consider an IVC filter for high risk. Explain possible postoperative ventilation. Midazolam 1–2 mg IV; acetaminophen 1000 mg, gabapentin 300 mg, celecoxib PO.",
    room: "IV 14–16 gauge × 2, rapid infuser, balanced salt 10–15 mL/kg/h goal-directed (BP, pulse pressure variation, HR, urine, ABG, CVP, cardiac output); blood products in reserve; red cells for Hct under 25–27%; FFP and platelets for coagulopathy. Arterial line and CVP usually; TEE in selected patients; Foley; forced-air and fluid warmers; temperature monitoring.",
    airway:
      "GA ± epidural. Standard induction; remember the case may be much shorter if found inoperable. Epidural: 2% lidocaine 10–15 mL or 0.25% bupivacaine 10–20 mL ± hydromorphone 0.3–0.8 mg (intraoperative use can add instability with heavy bleeding and fluid shifts).",
    maintenance:
      "Balanced anesthetic by comorbidity, epidural use and likely ICU stay; epidural local anesthetic and opioid reduce requirements; ketamine 0.5 mg/kg then 5 mcg/kg/min. PEEP 5–7 cm H₂O against atelectasis; serial ABGs, normocarbia, correct the cause of metabolic acidosis. Measure ionized calcium and potassium after rapid transfusion and replace calcium; check Hb and coagulation periodically. Watch for hematuria or low urine (ureteral or renal injury). Pad and check every limb in a long case.",
    positioning:
      "Modified dorsal lithotomy in Allen stirrups; pad pressure points (peroneal nerve at the fibular head) and protect the eyes; SCDs; recheck extremities through the case.",
    concerns:
      "Massive hemorrhage and coagulopathy, hypocalcemia and hyperkalemia with transfusion, hypothermia, metabolic acidosis, airway and facial edema, peripheral nerve injury, VTE.",
    postop:
      "Extubate only if stable, warm, responsive with good oxygenation; otherwise (instability, hypothermia, high O₂ need, airway edema, acidosis, ongoing fluids) stay intubated in the ICU; fluid needs stay high for 24 h. TAP block or infiltration. Multimodal analgesia: acetaminophen 1000 mg every 6 h, gabapentin, ibuprofen 200–800 mg or celecoxib 200 mg every 12 h, oxycodone 5–10 mg or hydromorphone 0.2–0.5 mg IV for breakthrough, ± PCA, epidural or TAP block. Dexamethasone and ondansetron. Early feeding, mobilization and Foley removal; VTE prophylaxis; chewing gum. Follow CBC, chemistry, coagulation and ABG.",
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
    procedure:
      "Exploration and washings, pelvic and paraaortic node sampling or dissection (near the great vessels), TAH/BSO. Minimally invasive (laparoscopic or robotic) is now first choice for early disease (fewer complications, similar survival): uterine manipulator, steep Trendelenburg, arms tucked, release the pneumoperitoneum fully, close trocar sites 10 mm or larger; endoscopic argon beam use in steep Trendelenburg can cause facial and neck subcutaneous emphysema. Open 2–4 h, blood loss 400–750 mL; laparoscopic 2–3 h, 100–500 mL, discharge day 1–2. Cefoxitin or cefotetan 2 g.",
    preop:
      "Postmenopausal bleeding; obesity, diabetes, hypertension, hypothyroidism; preop radiation effects. Lung disease and smoking; CAD, hypertension and CHF symptoms (ECG within 6–12 months over 65; NT-proBNP with CHF). Steroids within 6 months: hydrocortisone 100 mg IV every 12 h for 2 days. Anemia from bleeding (iron, CBC, type and screen or cross). Midazolam 1–2 mg IV; acetaminophen 1000 mg, gabapentin 300 mg, celecoxib 200 mg PO.",
    room: "IV 16–18 gauge × 1; balanced salt 4–6 mL/kg/h; red cells to keep Hct over 25% if anemic. Arterial line for CAD, severe hypertension or lung disease; CVP for major comorbidity; Foley; OG or NG tube for laparoscopic or robotic cases; forced-air warming. Robotic: beanbag, extra shoulder, neck and arm padding.",
    airway:
      "GA ± epidural or spinal. Standard induction. Epidural (open cases): 2% lidocaine ± epinephrine 1:200,000 10–20 mL or 0.25% bupivacaine 15–20 mL, then about 3–5 mL/h; morphine 2–4 mg or hydromorphone 0.3–0.6 mg epidurally for postop pain.",
    maintenance:
      "Standard maintenance; ketamine 0.5 mg/kg then 5 mcg/kg/min. Steep Trendelenburg with pneumoperitoneum (see the robotic gynecology page). Watch for hematuria or low urine (ureteral injury) and for vessel injury during lymphadenectomy.",
    positioning:
      "Open: supine. Laparoscopic or robotic: modified dorsal lithotomy in Allen stirrups, steep Trendelenburg, arms tucked, beanbag and padding for shoulders, neck and arms; pad pressure points (peroneal nerve at the fibular head) and protect the eyes; SCDs.",
    concerns:
      "Steep Trendelenburg physiology, subcutaneous emphysema from argon, great vessel injury, ureteral injury, hypothermia, VTE, obesity-related airway and ventilation problems.",
    postop:
      "Reverse with neostigmine 0.07 mg/kg with glycopyrrolate 0.01 mg/kg or sugammadex 2–4 mg/kg. TAP block or infiltration. Multimodal analgesia: acetaminophen 1000 mg every 6 h, gabapentin, ibuprofen 200–800 mg or celecoxib 200 mg every 12 h, oxycodone 5–10 mg or hydromorphone 0.2–0.5 mg IV for breakthrough, ± PCA, epidural or TAP block. Dexamethasone and ondansetron. Early feeding, mobilization and Foley removal; VTE prophylaxis; chewing gum.",
    sources: ["jaffe6-8.1"],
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
    procedure:
      "Pelvic and paraaortic lymphadenectomy first (positive paraaortic nodes or parametrial spread abort the case); paravesical and pararectal spaces developed, uterine arteries divided at the internal iliac, ureters freed, parametria divided at the sidewall, uterosacral ligaments divided, upper third of the vagina taken with a 3 cm margin; ovaries may be transposed out of the radiation field (oophoropexy). Often laparoscopic or robotic in steep Trendelenburg. Open 3–6 h, blood loss 500–1500 mL, ileus and bladder dysfunction common (catheter 1+ week); laparoscopic 2–4 h, 100–500 mL, discharge day 1–2. Cefoxitin or cefotetan 2 g.",
    preop:
      "Stage IA–IIA cervical cancer (also stage II endometrial, stage I vaginal); smoking-related lung disease; ECG within 6–12 months over 65, NT-proBNP with CHF; anemia (CBC, type and screen or cross); renal panel if 65 or older, hypertensive, diabetic or with renal disease. Midazolam 1–2 mg IV; acetaminophen 1000 mg, gabapentin 300 mg, celecoxib 200 mg PO; prophylactic heparin.",
    room: "IV 16–18 gauge × 1–2; balanced salt up to 6–8 mL/kg/h, warm fluids, goal-directed; urine over 0.5 mL/kg/h. Arterial line and CVP for cardiopulmonary disease, age or large expected or unexpected blood loss; Foley; forced-air warmer.",
    airway:
      "GA ± epidural or spinal analgesia. Standard induction. Epidural (open cases): 2% lidocaine ± epinephrine 1:200,000 10–20 mL or 0.25% bupivacaine 15–20 mL, then about 3–5 mL/h; morphine 2–4 mg or hydromorphone 0.3–0.6 mg epidurally for postop pain.",
    maintenance:
      "Standard maintenance; ketamine 0.5 mg/kg then 5 mcg/kg/min for open cases. Steep Trendelenburg for laparoscopic or robotic cases (see the robotic gynecology page). Watch for hematuria or falling urine (ureteral injury).",
    positioning:
      "Supine or modified lithotomy (open); modified dorsal lithotomy with steep Trendelenburg and supported head, shoulders and arms (laparoscopic or robotic); pad pressure points (peroneal nerve at the fibular head) and protect the eyes; SCDs.",
    concerns:
      "Bleeding from pelvic vessels, ureteral and bladder injury, steep Trendelenburg effects, hypothermia, atelectasis, VTE.",
    postop:
      "Reverse with neostigmine 0.07 mg/kg with glycopyrrolate 0.01 mg/kg or sugammadex 2–4 mg/kg. TAP block or infiltration (open). Multimodal analgesia: acetaminophen 1000 mg every 6 h, gabapentin, ibuprofen 200–800 mg or celecoxib 200 mg every 12 h, oxycodone 5–10 mg or hydromorphone 0.2–0.5 mg IV for breakthrough, ± PCA, epidural or TAP block. Dexamethasone and ondansetron. Early feeding, mobilization and Foley removal; VTE prophylaxis; chewing gum.",
    sources: ["jaffe6-8.1"],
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
      "laparoscopic staging",
      "robotic lymphadenectomy",
      "minimally invasive gynecologic oncology",
      "robotic gyn onc",
    ],
    summary:
      "Long insufflation in steep Trendelenburg with the patient tucked and inaccessible: GA, secure padding (brachial plexus), watch for subcutaneous emphysema, pneumomediastinum and gas embolism; be ready for rapid conversion to laparotomy.",
    jaffeSection: "8.1",
    procedure:
      "Laparoscopic or robotic adnexal assessment, staging of endometrial cancer with lymphadenectomy and hysterectomy, radical hysterectomy for early cervical cancer, interstitial implant guidance and interval cytoreduction. Dorsal lithotomy in Allen stirrups with the buttocks over the table edge, steep Trendelenburg; open (Hasson) entry favored; beanbag for robotic cases; extensive electrocautery, argon beam and CO₂ laser. 1.5–5 h; blood loss 50–1500 mL; discharge day 1–2. Conversion to laparotomy 2–7%, subcutaneous emphysema 0.3–2%, pneumomediastinum 0.26%, brachial plexus neuropathy 0.16%, bowel injury 1%, major vascular injury under 1%, gas embolism rare. Cefoxitin or cefotetan 2 g.",
    preop:
      "As for the underlying cancer (see the uterine cancer, radical hysterectomy and ovarian pages): often older, obese, diabetic and hypertensive; CXR, ABG ± PFTs with pulmonary involvement; anemia (Hb, type and screen or cross); pregnancy test where relevant. Midazolam 1–2 mg IV; acetaminophen 1000 mg, gabapentin 600 mg, celecoxib 200 mg PO.",
    room: "IV 18 gauge × 1–2, warm fluids; type and screen or cross. Standard monitors, Foley; arterial line and CVP for comorbidity or expected bleeding; OG tube. Beanbag, shoulder, neck and arm padding; laser and fire precautions.",
    airway:
      "GA is the preferred technique for laparoscopic and robotic cases (Jaffe 8.2 hysterectomy section, to which 8.1 refers); standard induction.",
    maintenance:
      "Standard maintenance with relaxation; ketamine 0.5 mg/kg then 5 mcg/kg/min; high PONV risk. Prolonged pneumoperitoneum in steep Trendelenburg: watch for subcutaneous emphysema (especially with argon beam use), pneumomediastinum and gas embolism, and be ready for rapid laparotomy for vascular injury.",
    positioning:
      "Dorsal lithotomy in Allen universal stirrups, buttocks at the table edge, steep Trendelenburg, arms tucked with shoulder abduction under 90°; beanbag and padding for the robot; pad the stirrup side of the legs (peroneal nerve) and protect the eyes; SCDs.",
    concerns:
      "Conversion for bleeding, subcutaneous emphysema and pneumomediastinum, gas embolism, brachial plexus and peroneal nerve injury, bowel, bladder and ureteral injury.",
    postop:
      "Release the pneumoperitoneum fully; close 10–12 mm fascia. Reverse relaxation (neostigmine or sugammadex). Dexamethasone and ondansetron; nonopioid multimodal analgesia; early feeding and walking (day 0), discharge day 1–2.",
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
    procedure:
      "Radiation-oncology team places needles through a perineal template (Syed-Neblett or MUPIT) while the gynecologic oncology team guides them from above by laparotomy or laparoscopy (steep Trendelenburg) to spare bowel; omental carpet or mesh lid after previous hysterectomy; template sutured to the perineum, rectal check for needle position, Foley through the template, localization films; sources afterloaded later in a shielded room. 1.5–3 h; blood loss 150–350 mL (laparoscopic minimal). Fewer cases with IMRT. Cefoxitin or cefotetan 2 g then every 12 h × 3.",
    preop:
      "Cervical, vaginal or vulvar cancer or pelvic recurrence; often elderly with cardiovascular disease (ECG if 65 or older). CBC, PT/PTT if coagulopathy is possible, renal panel; mechanical and antibiotic bowel prep. Midazolam 1–2 mg IV; acetaminophen 1000 mg, gabapentin 300 mg, celecoxib 200 mg PO.",
    room: "IV 18–20 gauge × 1; balanced salt 2–4 mL/kg/h; standard monitors. Epidural catheter (placed preop) or PCA planned for postop pain.",
    airway:
      "Regional or GA depending on the site; standard induction for GA. An epidural placed before surgery is useful for the postop period.",
    maintenance:
      "Standard maintenance; ketamine 0.5 mg/kg then 5 mcg/kg/min. The patient may need to be kept motionless during implant insertion. Laparoscopic guidance: steep Trendelenburg; release the pneumoperitoneum fully at the end.",
    positioning:
      "Modified dorsal lithotomy in Allen stirrups (steep Trendelenburg for laparoscopy); pad pressure points and protect the eyes; SCDs.",
    concerns:
      "Patient movement during needle placement, bowel and bladder injury, pain (score 8–9), VTE during bed rest, radiation safety for staff afterwards.",
    postop:
      "Bed rest while implants are in; SCDs and minidose heparin; incentive spirometry; staff behind lead shields once sources are loaded. Epidural or PCA plus multimodal analgesia (acetaminophen, gabapentin, NSAID, oxycodone or hydromorphone for breakthrough). Dexamethasone and ondansetron.",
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
    procedure:
      "Exam under anesthesia, tenaculum on the cervix, uterine sounding, graded Hegar or Pratt dilation, polyp forceps, sharp or suction curettage (suction for terminations under 12 weeks; ultrasound dating first; laminaria may predilate). 5–15 min; blood loss 0–50 mL; perforation 0.63%; severe bleeding under 1% (uterine artery or cervical injury). Doxycycline 100 mg or none. Oxytocin 20–30 U/L or ergonovine or methylergonovine 0.2 mg IM to reduce bleeding.",
    preop:
      "Usually healthy; bleeding or sepsis from retained products can change that (hypovolemia). Hb/Hct; type and screen or cross as indicated. Midazolam 1–2 mg IV; acetaminophen 1000 mg PO; aprepitant 40 mg for severe PONV history with GA.",
    room: "Standard monitors; IV 18–20 gauge × 1 (more if hypovolemic); balanced salt to replace deficit. Suction ready. Oxytocin infusion (20–30 U in 1 L, not as a rapid bolus); methylergonovine 0.2 mg IM only (hypertension, ischemia and arrhythmias; never IV); glycopyrrolate or atropine.",
    airway:
      "Local or MAC, regional or GA. Spinal to T10 with a pencil-point needle (Whitacre or Sprotte): 0.75% hyperbaric bupivacaine 7.5–12 mg ± fentanyl 10–20 mcg; epidural 1.5–2.0% lidocaine with epinephrine 1:200,000 15–20 mL with IV sedation; or CSE (needle-through-needle, 17 gauge Tuohy and 26–27 gauge pencil-point spinal; bupivacaine 7.5–12 mg ± fentanyl 10–20 mcg ± morphine 0.1–0.2 mg). Spinal is less attractive in young patients (PDPH). Paracervical block by the surgeon risks intravascular injection and local anesthetic toxicity. GA: supraglottic airway often appropriate; full-stomach precautions (rapid sequence) from 20 weeks; first and early second trimester are generally low aspiration risk.",
    maintenance:
      "Standard maintenance; volatile under 1 MAC to limit atony and bleeding; avoid light anesthesia (laryngospasm). Cervical grasping and dilation can cause a vasovagal response (bradycardia, hypotension): stop stimulation; glycopyrrolate 0.1–0.2 mg or atropine 0.2–0.4 mg IV.",
    positioning:
      "Dorsal lithotomy with the perineum at the table end: pad the lateral knee (peroneal nerve: foot drop), avoid prolonged hip hyperflexion (femoral and lateral femoral cutaneous nerves; obturator and saphenous injuries also occur), shoulders abducted under 90°, arms on boards or hands wrapped so fingers are not crushed when the bed foot moves; protect the eyes. Lithotomy can worsen pulmonary mechanics.",
    concerns:
      "Vasovagal bradycardia, laryngospasm, uterine perforation and bleeding, aspiration in later pregnancy, local anesthetic toxicity from paracervical block, lithotomy nerve injuries.",
    postop:
      "Suction ready for emergence vomiting; ketorolac 15–30 mg once bleeding is controlled; acetaminophen ± opioid; dexamethasone and ondansetron. Severe pain suggests perforation; severe bleeding from atony, retained products, perforation or cervical injury (Hb/Hct).",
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
    procedure:
      "Cervical preparation (laminaria or osmotic dilators placed more than 6 h before), dilation, suction and large-ring forceps to remove fetal parts, final sharp curettage check; products sent for histology. Oxytocin 20–30 U/1000 mL IV and ergonovine or methylergonovine 0.2 mg IM to reduce bleeding.",
    preop:
      "Usually healthy; check for bleeding, sepsis and hypovolemia. Hb/Hct; type and screen or cross. Midazolam 1–2 mg IV; acetaminophen 1000 mg PO.",
    room: "Standard monitors; IV 18–20 gauge (more if bleeding risk); suction; oxytocin infusion; methylergonovine 0.2 mg IM (not IV; not with hypertension); glycopyrrolate or atropine; wedge for left uterine displacement.",
    airway:
      "GA is common: rapid sequence with cricoid pressure at 20 weeks and beyond; supraglottic airway earlier in the second trimester if appropriate. Regional is an alternative: Spinal to T10 with a pencil-point needle (Whitacre or Sprotte): 0.75% hyperbaric bupivacaine 7.5–12 mg ± fentanyl 10–20 mcg; epidural 1.5–2.0% lidocaine with epinephrine 1:200,000 15–20 mL with IV sedation; or CSE (needle-through-needle, 17 gauge Tuohy and 26–27 gauge pencil-point spinal; bupivacaine 7.5–12 mg ± fentanyl 10–20 mcg ± morphine 0.1–0.2 mg). Spinal is less attractive in young patients (PDPH). Paracervical block by the surgeon risks intravascular injection and local anesthetic toxicity.",
    maintenance:
      "Standard maintenance with volatile under 1 MAC (uterine atony); avoid light anesthesia. Cervical grasping and dilation can cause a vasovagal response (bradycardia, hypotension): stop stimulation; glycopyrrolate 0.1–0.2 mg or atropine 0.2–0.4 mg IV.",
    positioning:
      "Dorsal lithotomy with the perineum at the table end: pad the lateral knee (peroneal nerve: foot drop), avoid prolonged hip hyperflexion (femoral and lateral femoral cutaneous nerves; obturator and saphenous injuries also occur), shoulders abducted under 90°, arms on boards or hands wrapped so fingers are not crushed when the bed foot moves; protect the eyes. Lithotomy can worsen pulmonary mechanics. Left uterine displacement after 20 weeks.",
    concerns:
      "Hemorrhage and atony, aspiration, vagal bradycardia, uterine perforation, oxytocin bolus hypotension.",
    postop:
      "Suction ready at emergence; ketorolac 15–30 mg after bleeding is controlled; acetaminophen ± opioid; dexamethasone and ondansetron. Watch for bleeding (atony, retained products, perforation, cervical injury).",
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
    procedure:
      "Exam under anesthesia, speculum and tenaculum, cervical dilation, hysteroscope with distension medium (normal saline for diagnostic and bipolar cases; sorbitol 3% or mannitol 0.5–5% for monopolar operative cases) by gravity or pump (pressure at or just above MAP), resection of myomas, polyps or septa; intracervical dilute vasopressin reduces absorption; laparoscopy sometimes added (needs GA). 15 min–2 h; blood loss 0–100 mL; uterine balloon for postop bleeding. 10–20 L of medium may be used.",
    preop:
      "Abnormal bleeding (hypovolemia, anemia: Hb/Hct), infertility or recurrent pregnancy loss; obesity. Pregnancy test. Midazolam 1–2 mg IV; acetaminophen 1000 mg PO.",
    room: "Standard monitors; IV 18–20 gauge × 1; balanced salt 2–4 mL/kg/h and restrict IV fluid as medium is absorbed; deficit tally with the surgeon; electrolytes (sodium) available.",
    airway:
      "Local with sedation (especially diagnostic), regional or GA (supraglottic airway may suit). Spinal to T10 with a pencil-point needle (Whitacre or Sprotte): 0.75% hyperbaric bupivacaine 7.5–12 mg ± fentanyl 10–20 mcg; epidural 1.5–2.0% lidocaine with epinephrine 1:200,000 15–20 mL with IV sedation; or CSE (needle-through-needle, 17 gauge Tuohy and 26–27 gauge pencil-point spinal; bupivacaine 7.5–12 mg ± fentanyl 10–20 mcg ± morphine 0.1–0.2 mg). Spinal is less attractive in young patients (PDPH). Paracervical block by the surgeon risks intravascular injection and local anesthetic toxicity.",
    maintenance:
      "Standard maintenance. Cervical grasping and dilation can cause a vasovagal response (bradycardia, hypotension): stop stimulation; glycopyrrolate 0.1–0.2 mg or atropine 0.2–0.4 mg IV. Watch the medium deficit: hypotonic overload (hyponatremia, cerebral and pulmonary edema) or isotonic overload (pulmonary edema); adjust IV fluid; check sodium. Gas distension can cause air embolism (rarely used now). Coagulopathy and anaphylactoid reactions to media are reported.",
    positioning:
      "Dorsal lithotomy with the perineum at the table end: pad the lateral knee (peroneal nerve: foot drop), avoid prolonged hip hyperflexion (femoral and lateral femoral cutaneous nerves; obturator and saphenous injuries also occur), shoulders abducted under 90°, arms on boards or hands wrapped so fingers are not crushed when the bed foot moves; protect the eyes. Lithotomy can worsen pulmonary mechanics.",
    concerns:
      "Fluid overload and hyponatremia, pulmonary and cerebral edema, uterine perforation, air embolism, vagal bradycardia, lithotomy nerve injury.",
    postop:
      "Watch for fluid overload and pulmonary edema; serum electrolytes; CXR and ABG if respiratory compromise. Acetaminophen ± NSAID (opioids rarely needed). Dexamethasone and ondansetron.",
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
    procedure:
      "Pfannenstiel (or vertical) laparotomy, bowel packed with laps under good relaxation, self-retaining retractor. Myomectomy (tourniquet, or 2–10 mL of 1:200,000 epinephrine or vasopressin 1–5 U/10 mL injected around the myoma; GnRH agonists preop), ovarian cystectomy or oophorectomy (frozen section if suspicious), abdominal, laparoscopic or robotic sacrocolpopexy with mesh to the sacral ligament (middle sacral artery bleeding) and posterior repair in lithotomy, Moschcowitz enterocele closure, presacral neurectomy (sacral and hemorrhoidal venous bleeding). 45 min–4 h (colpopexy 4–5 h); blood loss 50–1000 mL; PACU. Cefoxitin 1–2 g.",
    preop:
      "Usually healthy; myomectomy patients may be anemic or hypovolemic from bleeding. Hb/Hct; type and screen or cross. Acetaminophen 1000 mg, gabapentin 300 mg, celecoxib 200 mg PO; aprepitant 40 mg for severe PONV history; plan TAP or epidural.",
    room: "Standard monitors ± Foley ± arterial line; IV 16–18 gauge × 1–2; balanced salt 4–7 mL/kg/h, goal-directed.",
    airway:
      "GA (required for laparoscopic surgery and emergencies): standard induction; OG or NG tube after induction for laparoscopy. Regional (simple pelvic laparotomy, not unstable or laparoscopic patients) to T4–T6 with a pencil-point needle: spinal 0.75% hyperbaric bupivacaine 12–14 mg + fentanyl 10–20 mcg ± morphine 0.1–0.2 mg; epidural 1.5–2.0% lidocaine with epinephrine 5 mcg/mL 15–20 mL, then 3–5 mL as needed, with IV sedation; or CSE with the same spinal dose.",
    maintenance:
      "Standard maintenance with relaxation for packing and peritoneal closure. Myoma vasoconstrictor injection: hypertension with tachycardia (epinephrine) or bradycardia (vasopressin). Laparoscopic variants: Pneumoperitoneum with steep Trendelenburg: cephalad diaphragm, lower FRC and compliance, atelectasis, hypercarbia and hypoxemia unless ventilation is controlled; check for endobronchial tube migration on tilting; gas tracking to the mediastinum can cause pneumothorax (hypoxemia, high airway pressure, subcutaneous emphysema, hypotension); reduced venous return; venous CO₂ embolism (hypotension, arrhythmias); hypotension from bleeding or rapid reversal of head-down tilt; brachial plexus injury with arm hyperextension.",
    positioning:
      "Supine; lithotomy in Allen stirrups for examination and the posterior repair during colpopexy (lithotomy precautions: peroneal and femoral nerves, fingers, shoulder abduction under 90°); pad pressure points and protect the eyes.",
    concerns:
      "Bleeding (myoma base, sacral vessels), vasoconstrictor hemodynamic swings, pneumoperitoneum effects in laparoscopic cases, nerve injury.",
    postop:
      "Wound infiltration; multimodal analgesia with epidural or TAP and nonopioids ± PCA; dexamethasone and ondansetron; early feeding, Foley removal and mobilization; DVT prophylaxis. Shoulder pain after laparoscopy.",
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
    procedure:
      "Laparoscopy usually; laparotomy if unstable from intraabdominal hemorrhage. The pregnancy is found and bleeding controlled by hand, clamp or suture, hemoperitoneum suctioned, partial tubal resection, salpingostomy or salpingectomy; sometimes a D&C at the end.",
    preop:
      "Assess for hypovolemia from internal bleeding; urine or serum pregnancy test and pelvic ultrasound. Hb/Hct; type and screen or cross. Unfasted: full-stomach precautions.",
    room: "IV 16–18 gauge × 1–2 or more; blood available; arterial line if major hemorrhage; Foley; OG tube for laparoscopy.",
    airway:
      "Rapid-sequence induction; ketamine 1–2 mg/kg or etomidate 0.1–0.4 mg/kg if hemodynamically unstable. Avoid neuraxial anesthesia in unstable patients.",
    maintenance:
      "Standard maintenance; resuscitate to the blood loss. Laparoscopy: Pneumoperitoneum with steep Trendelenburg: cephalad diaphragm, lower FRC and compliance, atelectasis, hypercarbia and hypoxemia unless ventilation is controlled; check for endobronchial tube migration on tilting; gas tracking to the mediastinum can cause pneumothorax (hypoxemia, high airway pressure, subcutaneous emphysema, hypotension); reduced venous return; venous CO₂ embolism (hypotension, arrhythmias); hypotension from bleeding or rapid reversal of head-down tilt; brachial plexus injury with arm hyperextension.",
    positioning:
      "Supine or lithotomy (Jaffe's pelvic laparotomy summary); pad pressure points and protect the eyes; lithotomy nerve precautions.",
    concerns:
      "Hemorrhagic shock, aspiration in an unfasted patient, hypotension at induction, pneumoperitoneum in a hypovolemic patient, venous CO₂ embolism.",
    postop:
      "Hb/Hct if hemorrhage occurred; multimodal analgesia; dexamethasone and ondansetron; shoulder pain after laparoscopy.",
    sources: ["jaffe6-8.2"],
    related: [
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
    procedure:
      "35–36 h after hCG or leuprolide trigger (timing is critical); bladder emptied; lithotomy; saline-only vaginal prep (antiseptics can harm oocytes); transvaginal ultrasound probe with a 16–17 gauge needle through each fornix and sequential follicle aspiration; pressure for bleeding; 30–60 min recovery then home. The fornix puncture and follicle entry are the most stimulating moments. Cefotetan or cefazolin 2 g.",
    preop:
      "Generally healthy; tests only as indicated (thyroid disease, polycystic ovary syndrome). Midazolam 1–2 mg IV; acetaminophen 1000 mg; aprepitant 40 mg for severe PONV history.",
    room: "Standard monitors; IV 20–22 gauge; minimal fluid; propofol infusion; airway equipment for deep sedation.",
    airway:
      "Moderate to deep IV sedation with propofol 50–200 mcg/kg/min ± midazolam 1–2 mg ± fentanyl, titrated; local anesthetic with lighter midazolam ± fentanyl sedation if propofol is contraindicated. IV sedation or epidural may give better pregnancy rates than GA (one study).",
    maintenance:
      "Keep the patient relaxed and motionless during aspiration (movement loses oocytes and risks organ or vessel injury); limit opioids (little postop pain).",
    positioning:
      "Dorsal lithotomy: check hip, leg and hand positions (peroneal and femoral nerves, fingers at the bed foot); pad pressure points.",
    concerns:
      "Airway obstruction or apnea with deep sedation, movement, bleeding from vessel puncture (rare), PONV (rare with propofol).",
    postop:
      "Acetaminophen; NSAIDs only if no fresh embryo transfer is planned and hemostasis is good; fentanyl 25–50 mcg IV occasionally. Discharge after 30–60 min.",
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
    procedure:
      "Microsurgical fimbrioplasty, salpingolysis and tubal reanastomosis (laparotomy or laparoscopy, chromopertubation through a transcervical catheter, moist field), Strassman metroplasty (rare; septate uterus is treated hysteroscopically), hysteroscopic proximal tubal cannulation with laparoscopy, and laparoscopic GIFT, ZIFT or TET (now seldom; standard IVF needs no laparoscopy).",
    preop:
      "Generally fit and healthy; tests as indicated; obesity sometimes. Standard premedication; aprepitant 40 mg for severe PONV history with GA.",
    room: "Standard monitors; IV 18 gauge × 1; balanced salt about 2 mL/kg/h; OG or NG tube for laparoscopy; laparotomy set if vessels or bowel are injured.",
    airway:
      "GA with controlled ventilation for laparoscopy (avoiding succinylcholine may reduce myalgia); regional for simple laparotomy: Regional (simple pelvic laparotomy, not unstable or laparoscopic patients) to T4–T6 with a pencil-point needle: spinal 0.75% hyperbaric bupivacaine 12–14 mg + fentanyl 10–20 mcg ± morphine 0.1–0.2 mg; epidural 1.5–2.0% lidocaine with epinephrine 5 mcg/mL 15–20 mL, then 3–5 mL as needed, with IV sedation; or CSE with the same spinal dose.",
    maintenance:
      "Standard maintenance; isoflurane, propofol, N₂O and midazolam have not been shown to change pregnancy rates. Pneumoperitoneum with steep Trendelenburg: cephalad diaphragm, lower FRC and compliance, atelectasis, hypercarbia and hypoxemia unless ventilation is controlled; check for endobronchial tube migration on tilting; gas tracking to the mediastinum can cause pneumothorax (hypoxemia, high airway pressure, subcutaneous emphysema, hypotension); reduced venous return; venous CO₂ embolism (hypotension, arrhythmias); hypotension from bleeding or rapid reversal of head-down tilt; brachial plexus injury with arm hyperextension.",
    positioning:
      "Supine or lithotomy, Trendelenburg for laparoscopy; avoid arm hyperextension; pad pressure points and protect the eyes.",
    concerns:
      "Pneumoperitoneum and Trendelenburg physiology, endobronchial intubation, CO₂ embolism, rare vessel or bowel injury needing laparotomy.",
    postop:
      "Oral NSAIDs or acetaminophen usually suffice; shoulder pain from residual pneumoperitoneum. Dexamethasone and ondansetron. Early feeding and mobilization.",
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
    procedure:
      "Vaginal (preferred; dorsal lithotomy with the perineum at the table end; paracervical incision, ligaments and uterine vessels ligated, cuff closed; often with colporrhaphy and vault suspension for prolapse; vaginal pack), abdominal (Pfannenstiel, Maylard or Cherney extension, or vertical), laparoscopic-assisted vaginal (LAVH) or total laparoscopic or robotic (low lithotomy, Trendelenburg; specimen removed vaginally, sometimes morcellated). Vasoconstrictor (1:200,000 epinephrine, vasopressin) for cuff bleeding. Abdominal 1–2 h, blood loss 200–300 mL; vaginal 45 min–1.5 h, 100–200 mL. Cefoxitin or cefotetan 2 g + clindamycin 600 mg.",
    preop:
      "Often healthy, sometimes advanced cancer (CXR for effusion; ABG ± PFTs with pulmonary involvement); blood loss from the primary problem; bowel prep dehydration and electrolyte changes. Hb/Hct; type and screen or cross; pregnancy test. Midazolam 1–2 mg IV; acetaminophen 1000 mg, gabapentin 600 mg, celecoxib 200 mg PO; aprepitant 40 mg for severe PONV history; plan TAP or epidural.",
    room: "IV 18 gauge × 1–2, warm fluids; type and screen or cross for higher bleeding risk (cancer, prior radiation or surgery). Vaginal: standard monitors ± Foley. Abdominal: Foley ± arterial line and CVP for expected bleeding or major comorbidity.",
    airway:
      "GA for laparoscopic and robotic cases (standard induction). Spinal, epidural or CSE for normovolemic patients having a Pfannenstiel or vaginal hysterectomy, to T4–T6 with a pencil-point needle: spinal 0.75% hyperbaric bupivacaine 10–15 mg ± fentanyl 10–20 mcg with IV sedation; epidural 1.5–2.0% lidocaine with epinephrine 1:200,000 15–20 mL, then 3–5 mL as needed; or CSE (17 gauge Tuohy, 26–27 gauge pencil-point spinal; bupivacaine 0.6 mL of 0.75% ± fentanyl 10 mcg ± morphine 0.1–0.2 mg; test dose before using the catheter).",
    maintenance:
      "Standard maintenance; relaxation needed for abdominal procedures; ketamine 0.5 mg/kg then 5 mcg/kg/min; high PONV incidence. Cervical or peritoneal manipulation can cause vagal bradycardia; epinephrine or vasopressin injection can cause hypertension and brady- or tachyarrhythmias. Laparoscopic and robotic: pneumoperitoneum and Trendelenburg precautions (see the infertility surgery page).",
    positioning:
      "Supine (abdominal) or lithotomy (vaginal, low lithotomy for laparoscopic and robotic): cushion the leg against the stirrup (peroneal nerve), avoid hip hyperflexion, shoulder abduction under 90°, protect fingers; pad pressure points and protect the eyes.",
    concerns:
      "Bleeding (more in cancer, after radiation or prior surgery), vagal bradycardia, vasoconstrictor responses, bladder, bowel and ureteral injury, lithotomy nerve injury, PONV, VTE.",
    postop:
      "Nonopioid-first analgesia, epidural opioid if a catheter is used, PCA; dexamethasone and ondansetron; Hct; CXR if a central line was placed. Early feeding, Foley removal and mobilization; DVT prophylaxis.",
    sources: ["jaffe6-8.2"],
    related: [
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
    procedure:
      "Anterior colporrhaphy (vasoconstrictor hydrodissection with epinephrine 1:200,000 5–10 mL, phenylephrine or vasopressin 1–5 U/10 mL; fascial plication), paravaginal repair (obturator vessels and nerve at risk), posterior colporrhaphy and enterocele purse-string repair (vaginal pack), often with vaginal hysterectomy; sacrospinous ligament suspension (gluteal and pudendal bleeding, sciatic pain if misplaced) or uterosacral (high McCall) suspension with cystoscopy for ureteral patency; abdominal, laparoscopic or robotic sacrocolpopexy with Y mesh to the sacral promontory (steep Trendelenburg; often with a midurethral sling); LeFort colpocleisis or colpectomy for frail patients (no GA needed, next-day discharge). 30 min–1 h per component; blood loss 20–500 mL; delayed voiding 30%. Cefoxitin or cefotetan 2 g.",
    preop:
      "Usually older, past childbearing age, with obesity, chronic cough or previous pelvic surgery; assess comorbidities. Hb/Hct as indicated. Midazolam 1–2 mg IV; acetaminophen 1000 mg PO; aprepitant 40 mg for severe PONV history with GA.",
    room: "Standard monitors; IV 18–20 gauge × 1; balanced salt 2–4 mL/kg/h; usually minimal blood loss. Bladder drained at the start; a suprapubic catheter is often placed at the end.",
    airway:
      "Regional or GA. Regional: T10 for perineal approaches, T4 for abdominal or combined. Spinal 0.75% hyperbaric bupivacaine 10–15 mg ± fentanyl 10–20 mcg ± morphine 0.1–0.2 mg (spinal may block the perineum better); epidural 1.5–2.0% lidocaine with epinephrine 5 mcg/mL 15–20 mL, then 3–5 mL as needed, with IV sedation; or CSE (17 gauge Tuohy, 26–27 gauge pencil-point spinal, 0.6 mL of 0.75% bupivacaine ± fentanyl 10 mcg ± morphine 0.1–0.2 mg; test dose before using the catheter). GA: standard induction.",
    maintenance:
      "Standard maintenance. Submucosal vasoconstrictor injection by the surgeon: hypertension with tachyarrhythmias (epinephrine) or bradyarrhythmias (phenylephrine or vasopressin). Keep good relaxation and low intraabdominal pressure during enterocele reduction. Laparoscopic or robotic sacrocolpopexy: pneumoperitoneum and steep Trendelenburg precautions (see the infertility surgery page).",
    positioning:
      "High dorsal lithotomy with the perineum at the table end: cushion the leg against the stirrup (peroneal nerve), avoid hip hyperflexion, shoulders abducted under 90°, protect fingers; raising the legs increases venous return. Protect the eyes. Steep Trendelenburg for laparoscopic or robotic sacrocolpopexy.",
    concerns:
      "Vasoconstrictor hemodynamic effects, bleeding (sacrospinous, obturator vessels), ureteral obstruction, lithotomy nerve injury, steep Trendelenburg effects.",
    postop:
      "Rapid change to oral analgesia; regional analgesia, IV opioids or ketorolac; dexamethasone and ondansetron. Early feeding, catheter plan, mobilization; DVT prophylaxis. Delayed voiding is common after anterior repair.",
    sources: ["jaffe6-8.2"],
    related: [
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
    procedure:
      "Midurethral slings: TVT (vaginal incision, needles through the space of Retzius exiting above the pubis, cystoscopy before the polypropylene tape is pulled through, tension-free) or TOT (exits through the obturator membrane via groin incisions; inside-out or outside-in); local anesthesia then covers the vaginal and groin or suprapubic exit sites. Burch urethropexy (Pfannenstiel, sutures from paraurethral tissue to Cooper ligament; frog-leg in Allen stirrups); pubovaginal sling with rectus fascia, fascia lata or synthetic strip for failed or complex cases; Kelly plication and Stamey or Pereyra suspensions are historical. Suprapubic catheter often placed.",
    preop:
      "Usually older, past childbearing age, with obesity, chronic cough or previous pelvic surgery; assess comorbidities. Hb/Hct as indicated. Midazolam 1–2 mg IV; acetaminophen 1000 mg PO; aprepitant 40 mg for severe PONV history with GA.",
    room: "Standard monitors; IV 18–20 gauge × 1; balanced salt 2–4 mL/kg/h; usually minimal blood loss. Bladder drained at the start; a suprapubic catheter is often placed at the end.",
    airway:
      "Local with conscious sedation for midurethral slings, or Regional or GA. Regional: T10 for perineal approaches, T4 for abdominal or combined. Spinal 0.75% hyperbaric bupivacaine 10–15 mg ± fentanyl 10–20 mcg ± morphine 0.1–0.2 mg (spinal may block the perineum better); epidural 1.5–2.0% lidocaine with epinephrine 5 mcg/mL 15–20 mL, then 3–5 mL as needed, with IV sedation; or CSE (17 gauge Tuohy, 26–27 gauge pencil-point spinal, 0.6 mL of 0.75% bupivacaine ± fentanyl 10 mcg ± morphine 0.1–0.2 mg; test dose before using the catheter). GA: standard induction.",
    maintenance:
      "Standard maintenance. Submucosal vasoconstrictor injection by the surgeon: hypertension with tachyarrhythmias (epinephrine) or bradyarrhythmias (phenylephrine or vasopressin).",
    positioning:
      "High dorsal lithotomy with the perineum at the table end: cushion the leg against the stirrup (peroneal nerve), avoid hip hyperflexion, shoulders abducted under 90°, protect fingers; raising the legs increases venous return. Protect the eyes. Frog-leg in Allen stirrups for Burch or abdominal approaches.",
    concerns:
      "Bladder perforation by the needles (checked by cystoscopy), bleeding in the space of Retzius, vasoconstrictor responses, lithotomy nerve injury.",
    postop:
      "Rapid change to oral analgesia; regional analgesia, IV opioids or ketorolac; dexamethasone and ondansetron. Early feeding, catheter plan, mobilization; DVT prophylaxis.",
    sources: ["jaffe6-8.2"],
    related: ["setup-prolapse-repair", "setup-gyn-hysterectomy"],
  },
  {
    id: "setup-cesarean",
    title: "Cesarean section (lower segment and classical): case setup",
    aliases: [
      "cesarean section",
      "C-section",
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
    procedure:
      "Pfannenstiel, Maylard (very obese) or vertical skin incision; low transverse (Kerr), low vertical or classical (vertical fundal) uterine incision; fetal delivery, cord clamped and gases sent, placenta delivered manually, uterus closed in layers. Lower segment 20–90 min, blood loss 750–1000 mL; classical 40–90 min, 1000–2000 mL. Indications: failure to progress, repeat, fetal or medical reasons, nonreassuring FHR, hemorrhage (previa, abruption, rupture). Cefazolin 2 g before incision (continue labor antibiotics). Check fetal heart tones first.",
    preop:
      "Physiology: respiratory alkalosis (PaCO₂ 32–34), minute ventilation up 50%, FRC down 20%, O₂ consumption up 20% (rapid desaturation); engorged airway mucosa (smaller tube, no nasal airways; re-examine the airway in labor). SVR and MAP down about 15%, HR up 20%, cardiac output up 40%; aortocaval compression (15° left tilt); 600–800 mL autotransfusion after delivery. Blood volume up about 1500 mL, dilutional anemia (Hct about 33%), WBC up to 15,000. All parturients are full-stomach: sodium citrate 0.3 M 30 mL PO, metoclopramide 10 mg IV and an H2 blocker (famotidine 20 mg) before GA. MAC down 30%, more local anesthetic sensitivity, smaller epidural space, more sensitivity to nondepolarizers (especially with magnesium). Labs: type and screen with bleeding risk; platelets and coagulation with preeclampsia, abnormal placentation or heavy bleeding. Midazolam 0.5–1.0 mg only for extreme anxiety. Preeclampsia: cautious fluids; regional is safe with normal platelets; for GA blunt laryngoscopy (esmolol 1.5 mg/kg, NTG 2 mcg/kg, lidocaine 1.5 mg/kg, remifentanil, labetalol 20 mg or hydralazine 5–10 mg with slower onset), 6.0 mm tube ready, reduce relaxants with magnesium (no defasciculating dose). Eclampsia: O₂, midazolam 1–2 mg or propofol 20–40 mg, intubate if needed, magnesium 4–6 g over 20 min then 1–2 g/h (2 g more for a second seizure). Diabetes: glucose hourly at 80–100 mg/dL; insulin needs fall sharply after delivery.",
    room: "Standard monitors, FHR monitor; arterial line for severe or labile hypertension or hemorrhage; TTE or TEE for volume and function; CVP occasionally. IV 16–18 gauge (more for hemorrhage); rapid infuser and blood warmer available. Phenylephrine infusion and boluses, ephedrine, atropine 0.4 mg, epinephrine; oxytocin; difficult-airway cart with video laryngoscope, supraglottic airways (ProSeal) and jet ventilation in or near the delivery room. Hemorrhage: two 14–16 gauge, massive transfusion protocol, uncrossmatched or O-negative blood if needed.",
    airway:
      "Spinal (unless an epidural is working): 25–27 gauge pencil-point needle (22 gauge Sprotte if difficult or urgent), hyperbaric 0.75% bupivacaine 11–12 mg (1.5–1.6 mL) ± fentanyl 10–20 mcg + preservative-free morphine 0.1–0.15 mg, table adjusted to T4; fluid preload or co-load (1–1.5 L crystalloid or 500 mL colloid), phenylephrine 25–50 mcg/min infusion plus 50–100 mcg boluses (vasopressor of choice; ephedrine 5–10 mg can worsen fetal acidosis), atropine 0.4 mg for bradycardia, epinephrine 50–100 mcg if refractory. Epidural: 17–18 gauge Tuohy with saline loss of resistance; test dose 3 mL of 1.5–2% lidocaine with epinephrine 1:200,000; then 15–20 mL 2% lidocaine with epinephrine incrementally over 5–10 min (sodium bicarbonate 1 mEq/10 mL speeds onset), or 3% 2-chloroprocaine (450–600 mg), or 0.5% bupivacaine, levobupivacaine or ropivacaine 15–20 mL (slower); fentanyl 50–100 mcg. CSE: needle-through-needle with standard or reduced spinal dose; test the epidural catheter before using it. GA (contraindication to regional or no time): left uterine displacement, preoxygenate 3–5 min (or 4–8 maximal breaths in 30 s), head up and ramped, CPAP in obesity; after prep and drape, rapid sequence with cricoid pressure: propofol 2–3 mg/kg (ketamine 1–1.5 mg/kg or etomidate 0.2–0.6 mg/kg if unstable) and succinylcholine 1–1.5 mg/kg. Anticipated difficult airway: no rapid sequence; awake intubation, regional or local infiltration.",
    maintenance:
      "Regional: left uterine displacement, O₂ if needed, BP every minute until stable, keep BP at baseline (placenta, nausea); for inadequate block add epidural local anesthetic, fentanyl 50–100 mcg IV or epidurally, 50% N₂O, ketamine 10–20 mg, midazolam 1–2 mg or local infiltration, keeping the patient conscious; otherwise convert to GA. GA: 50% N₂O/O₂ with volatile under 1.5 MAC (atony), ETCO₂ 32–36 mm Hg; after delivery fentanyl 150–250 mcg, more N₂O or TIVA, midazolam 1–2 mg against awareness, small relaxant doses (vecuronium 2–3 mg or rocuronium 10–20 mg). Failed intubation: oxygenate and mask-ventilate, limit attempts, call help, decide whether to proceed or wake; LMA (ProSeal) or intubating LMA (6.0 mm tube through it), release cricoid if it hinders; then transtracheal jet ventilation with a 12–14 gauge catheter, then surgical airway. After delivery: oxytocin 1–2 U bolus and 30 U/L at 250–500 mL/h (large boluses cause hypotension); atony: methylergonovine 0.2 mg IM (hypertension), carboprost 0.25 mg IM or intramyometrial (bronchospasm, pulmonary hypertension) or misoprostol; Bakri balloon, B-Lynch, embolization, hysterectomy. Massive hemorrhage: RBC:FFP 1:1 or RBC:FFP:platelets 6:4:1, tranexamic acid 10 mg/kg if blood loss over 1000 mL, fibrinogen or cryoprecipitate by labs and TEG. Chest pain, mild desaturation or dyspnea after delivery: blood or packs under the diaphragm, block level, venous air or amniotic fluid embolism.",
    positioning:
      "Supine with left uterine displacement (wedge under the right hip and/or table tilt); obese pannus taped up or down; ramp for GA.",
    concerns:
      "Hypotension after spinal, failed intubation and aspiration, hemorrhage and atony, high or inadequate block, local anesthetic toxicity, amniotic fluid embolism (collapse, hypoxemia, DIC: supportive care, PEEP, vasopressors, correct coagulopathy; CPB has been used), VTE.",
    postop:
      "GA: extubate fully awake with normal strength; reverse with neostigmine 0.05 mg/kg and glycopyrrolate or sugammadex 2–4 mg/kg; hydromorphone 1–2 mg titrated; TAP block if consented. Neuraxial morphine (intrathecal 0.1–0.15 mg or epidural 3–4 mg): pruritus 70%, nausea 30% (nalbuphine 2.5–5 mg, naloxone 0.1–0.4 mg, metoclopramide 10 mg, ondansetron 4 mg); no routine sedatives or systemic opioids for 12 h; respiratory rate and consciousness hourly for 12 h then every 2 h for 12 h (more monitoring with OSA, super-morbid obesity or sedatives). Around-the-clock NSAIDs (ketorolac IV, then ibuprofen) and acetaminophen for 48–72 h; oxycodone for breakthrough; IV fentanyl 25–50 mcg or hydromorphone 0.2–0.4 mg or PCA if needed. DVT prophylaxis.",
    sources: ["jaffe6-8.3"],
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
    procedure:
      "Uterotonics first; then temporizing measures (uterine packing, Bakri balloon, B-Lynch suture; non-pneumatic antishock garment autotransfuses 1500–2000 mL, not with the fetus in situ or a thoracic source) and uterine artery embolization (catheters may be placed before cesarean in known accreta); then compression sutures, iliac artery ligation, devascularization or supracervical or total hysterectomy through engorged, friable tissue (ureter and bladder at risk). 2–3 h; blood loss 3000–4000 mL; ICU if severe. Cefazolin 2 g every 8 h × 3.",
    preop:
      "Inherited (von Willebrand, hemophilia, factor XI) or acquired coagulopathy (preeclampsia thrombocytopenia, long fetal demise, abruption, DIC). Associated with accreta, previa, rupture, inversion and cervical tears into the lower segment. Full stomach; aspiration prophylaxis as for cesarean. Physiology of pregnancy as on the cesarean page.",
    room: "Two 14–16 gauge IVs, massive transfusion protocol, crossmatched blood (uncrossmatched or O-negative until available), rapid infuser and warmer, cell saver; arterial line ± CVP; TTE or TEE; Hb/Hct, coagulation, fibrinogen and TEG serially. Uterotonics, tranexamic acid, fibrinogen concentrate or cryoprecipitate; pediatrics team if the baby is undelivered.",
    airway:
      "Full-stomach parturient: rapid sequence with ketamine 1–1.5 mg/kg or etomidate 0.2–0.6 mg/kg if hypovolemic or unstable, succinylcholine 1–1.5 mg/kg; difficult-airway plan as on the cesarean page. An existing epidural may be used if stable, but convert to GA with massive bleeding.",
    maintenance:
      "Restore volume with crystalloid or colloid until blood arrives; massive transfusion RBC:FFP 1:1 or RBC:FFP:platelets 6:4:1; tranexamic acid (e.g., 10 mg/kg) when blood loss exceeds 1000 mL; fibrinogen or cryoprecipitate empirically or by PT, PTT, fibrinogen and TEG (DIC after abruption, amniotic fluid embolism, massive loss). Atony: oxytocin 30 U/L at 250–500 mL/h (1–2 U boluses only), methylergonovine 0.2 mg IM only (every 2–4 h to 1 mg; not with hypertension, asthma, Raynaud or migraine), carboprost 0.25 mg IM or intramyometrial (to 2 mg; bronchospasm, pulmonary hypertension), misoprostol up to 1000 mcg rectally. Volatile under 1.5 MAC (atony).",
    positioning:
      "Supine with left lateral tilt (lithotomy for vaginal exploration); pad pressure points and protect the eyes.",
    concerns:
      "Massive hemorrhage and DIC, transfusion complications, hypothermia, aspiration, bladder and ureteral injury, renal failure, Sheehan syndrome.",
    postop:
      "ICU after severe bleeding; may stay intubated and ventilated. Watch for infection, acute renal failure, reoperation for bleeding and transfusion reactions. Analgesia as after cesarean.",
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
    procedure:
      "Shearing pain, cessation of contractions, loss of fetal heart tones and bleeding (often absent); risk 0.5% after low transverse and 12% after classical scars. Low transverse or midline laparotomy; hysterectomy (definitive) or two- to three-layer repair for future fertility; hypogastric or uterine artery ligation; urinary tract explored. 1–2 h; blood loss 500–3000 mL; maternal mortality 5%. Cefazolin 2 g every 8 h × 3.",
    preop:
      "Previous uterine surgery, grand multiparity, obesity, oxytocin or prostaglandin use, version, forceps, dystocia, accreta or percreta, abruption. Full stomach; little time. Physiology of pregnancy as on the cesarean page.",
    room: "Two 14–16 gauge IVs, massive transfusion protocol, crossmatched blood (uncrossmatched or O-negative until available), rapid infuser and warmer, cell saver; arterial line ± CVP; TTE or TEE; Hb/Hct, coagulation, fibrinogen and TEG serially. Uterotonics, tranexamic acid, fibrinogen concentrate or cryoprecipitate; pediatrics team if the baby is undelivered.",
    airway:
      "Full-stomach parturient: rapid sequence with ketamine 1–1.5 mg/kg or etomidate 0.2–0.6 mg/kg if hypovolemic or unstable, succinylcholine 1–1.5 mg/kg; difficult-airway plan as on the cesarean page. An existing epidural may be used if stable, but convert to GA with massive bleeding.",
    maintenance:
      "Restore volume with crystalloid or colloid until blood arrives; massive transfusion RBC:FFP 1:1 or RBC:FFP:platelets 6:4:1; tranexamic acid (e.g., 10 mg/kg) when blood loss exceeds 1000 mL; fibrinogen or cryoprecipitate empirically or by PT, PTT, fibrinogen and TEG (DIC after abruption, amniotic fluid embolism, massive loss). Atony: oxytocin 30 U/L at 250–500 mL/h (1–2 U boluses only), methylergonovine 0.2 mg IM only (every 2–4 h to 1 mg; not with hypertension, asthma, Raynaud or migraine), carboprost 0.25 mg IM or intramyometrial (to 2 mg; bronchospasm, pulmonary hypertension), misoprostol up to 1000 mcg rectally. Volatile under 1.5 MAC (atony). Hypoxia and massive loss promote DIC: monitor coagulation.",
    positioning:
      "Supine with left lateral tilt (low transverse or midline laparotomy); pad pressure points and protect the eyes; pediatrics team ready for the infant.",
    concerns:
      "Hemorrhagic shock, fetal distress or death, DIC, pulmonary edema from resuscitation, acute renal failure, bladder injury.",
    postop:
      "ICU if blood loss is severe; continued massive transfusion for ongoing bleeding; ventilation if pulmonary edema develops; monitor urine output and renal function (hypoxic and hypovolemic injury); infection.",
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
    procedure:
      "Small infraumbilical incision (or at cesarean), fimbriated end identified, midsegment excised (Pomeroy or modification; Parkland, Irving, Uchida); bladder drained first; steep Trendelenburg may be needed; special sterilization consent. 15–25 min; blood loss about 10 mL. Timing debated: immediately with a functioning epidural, or 8–24 h later.",
    preop:
      "FRC and aortocaval compression normalize at once; blood volume over days to weeks; laryngeal edema after long pushing or preeclampsia (small tube, possible difficult airway). Aspiration risk persists for at least 8–24 h (no solids in labor if surgery is planned within 8 h; prophylaxis as for cesarean). Local anesthetic requirements stay reduced for 36–48 h. Hct. Acetaminophen 1000 mg PO.",
    room: "Standard monitors; IV 18–20 gauge × 1; balanced salt 1–1.5 L. Epidural reactivation usually succeeds within 12–24 h and falls after 24 h (catheters often dislodge once walking).",
    airway:
      "Epidural: 3 mL test dose, then 15–20 mL 2% lidocaine with epinephrine 1:200,000 or 3% chloroprocaine in increments; fentanyl 100 mcg epidurally prolongs analgesia. Spinal (preferred without a working epidural): hyperbaric bupivacaine 7.5–10 mg ± fentanyl 10–20 mcg to T6; midazolam 0.5–1.0 mg if needed. GA for preference, failed regional or contraindication: rapid sequence with propofol 2–3 mg/kg and succinylcholine 1–1.5 mg/kg; a supraglottic airway (ProSeal) may suit selected patients more than 24 h after delivery.",
    maintenance:
      "Standard maintenance; the procedure is short (15–25 min) and blood loss small. Steep Trendelenburg may be requested for exposure.",
    positioning:
      "Supine, often steep Trendelenburg so the bowel falls away; bladder drained first; pad pressure points and protect the eyes.",
    concerns:
      "Aspiration, laryngeal edema, unexpected postpartum hemorrhage, reduced local anesthetic requirement (high block).",
    postop:
      "Extubate fully awake with reflexes. Neuraxial fentanyl (intrathecal 10–20 mcg or epidural 50–100 mcg); neuraxial morphine needs 24 h monitoring. Oxycodone 5–10 mg, morphine or hydromorphone IV; ketorolac 15–30 mg or ibuprofen 600 mg for cramping; acetaminophen; ondansetron.",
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
    procedure:
      "Repair of perineal tears (first to fourth degree: mucosa and skin, deep muscle, anal sphincter, rectal mucosa in two layers), upper vaginal and cervical lacerations (first stitch above the apex for retracted vessels), urethral or bladder injury (catheter, multilayer closure); vaginal packing for oozing; laparotomy or embolization if a tear extends into the lower segment or broad ligament. 10–45 min; blood loss variable, transfusion possible. Antibiotics with peritoneal or rectal involvement.",
    preop:
      "Lacerations occur in up to 11% of vaginal deliveries and may extend into the lower uterine segment with undetected bleeding: look for hypovolemia and resuscitate first. Full stomach; aspiration prophylaxis as for cesarean. Local anesthetic needs reduced for 36–48 h. Hct; coagulation with heavy loss. With a nonobstetric cause, consider assault.",
    room: "Standard monitors; IV 16–18 gauge × 1 (more if bleeding); balanced salt 1–1.5 L ± red cells. OR preferred for all but superficial tears (exposure, monitoring, anesthesia options).",
    airway:
      "Epidural: 1.5–2% lidocaine 10–15 mL ± fentanyl 50–100 mcg in increments, sitting if tolerated (perineal spread). Spinal sitting with a 25–27 gauge pencil-point needle: hyperbaric bupivacaine 0.75% 7.5 mg + fentanyl 10–20 mcg to T10 (about 10 mg for extensive repairs). CSE with 7.5 mg intrathecal. GA when regional is contraindicated: rapid sequence with propofol 2–3 mg/kg and succinylcholine 1–1.5 mg/kg (ketamine 1.5 mg/kg or etomidate 0.3 mg/kg with significant blood loss).",
    maintenance:
      "Standard maintenance; replace blood loss, which continues until the tear is repaired; vaginal packing for persistent oozing; laparotomy if the tear reaches the lower segment.",
    positioning:
      "Dorsal lithotomy (sitting for the neuraxial block if tolerated): pad the lateral fibular head (peroneal nerve, foot drop) and protect the eyes.",
    concerns:
      "Unrecognized hemorrhage and hypovolemia, aspiration, peroneal nerve injury, hematoma, rectovaginal or vesicovaginal fistula.",
    postop:
      "Extubate awake with reflexes. Neuraxial fentanyl gives 3–4 h of analgesia; oxycodone 5–10 mg or IV morphine or hydromorphone; avoid NSAIDs if bleeding was significant. Hct.",
    sources: ["jaffe6-8.3"],
    related: ["setup-postpartum-hemorrhage", "setup-retained-placenta"],
  },
  {
    id: "setup-cerclage",
    title:
      "Cervical cerclage (McDonald, Shirodkar; elective and rescue): case setup",
    aliases: [
      "cervical cerclage",
      "McDonald cerclage",
      "Shirodkar cerclage",
      "rescue cerclage",
      "cervical insufficiency",
    ],
    summary:
      "Pregnant at 14–24 weeks: spinal is ideal (hyperbaric bupivacaine 7.5–10 mg to T8–T10); keep maternal BP and SpO₂ normal; rapid sequence and a tube beyond 16–18 weeks if GA; left uterine displacement after 20 weeks; GA with volatile if bulging membranes need uterine relaxation.",
    jaffeSection: "8.3",
    procedure:
      "McDonald (purse-string of nonabsorbable monofilament high around the cervix, tied at 12 o'clock) or Shirodkar (transverse cervical incisions, bladder advanced, buried submucosal stitch); transabdominal (laparotomy or laparoscopy) if the cervix cannot be reached. Elective at 14–16 weeks (from 10); rescue for painless second-trimester dilation (not with advanced dilation, infection, contractions or bleeding; bulging membranes reduced by filling the bladder or amnioreduction). 30 min–1 h; blood loss 25–50 mL. Tocolysis (indomethacin) may follow.",
    preop:
      "Generally healthy; Hct. Uterine irritability: terbutaline, nifedipine or indomethacin. After 20 weeks, physiology as on the cesarean page. Midazolam 0.5–2 mg only for marked anxiety. Over 18 weeks with GA: aspiration prophylaxis as for cesarean.",
    room: "Standard monitors ± FHR monitoring (viable fetus; also earlier to guide BP); IV 18 gauge × 1; preload or co-load 1–1.5 L crystalloid or 500 mL colloid; phenylephrine 50–100 mcg or ephedrine 5–10 mg; cane stirrups.",
    airway:
      "Minimize drug exposure in organogenesis (days 15–56), though no anesthetic is proven teratogenic in humans (including N₂O). Spinal (ideal) with a 25–27 gauge pencil-point needle: hyperbaric bupivacaine 7.5–10 mg ± fentanyl 10–20 mcg to T8–T10; epidural is an alternative. GA when regional is contraindicated or uterine relaxation is needed: standard induction under 16–18 weeks (LMA or mask with O₂/N₂O/volatile/opioid or propofol); rapid sequence and tracheal intubation beyond 16–18 weeks.",
    maintenance:
      "Keep maternal BP and saturation normal for uteroplacental perfusion; maternal hyperventilation and positive pressure may reduce uteroplacental and umbilical flow; BP every minute after spinal until stable, treat falls below baseline with fluid and phenylephrine or ephedrine.",
    positioning:
      "Dorsal lithotomy in cane stirrups with Trendelenburg; left uterine displacement after 20 weeks; pad the lateral fibular head (peroneal nerve) and protect the eyes.",
    concerns:
      "Preterm labor, rupture of membranes, hypotension and placental perfusion, aspiration beyond 16–18 weeks, peroneal nerve injury.",
    postop:
      "Watch for preterm labor; beta-agonist tocolytics can cause arrhythmias and hypotension. Intrathecal fentanyl gives some hours of analgesia; IV fentanyl, morphine or hydromorphone; acetaminophen ± oxycodone. No NSAIDs in pregnancy (fetal cardiopulmonary and renal effects). Extubate awake beyond 16–18 weeks.",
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
    procedure:
      "Manual removal after 30 min without delivery (or umbilical vein oxytocin, unpredictable); ultrasound for fragments; banjo curette or suction curettage; uterotonics. Extensive accreta can bleed profusely and need hysterectomy. 30 min; blood loss 300–900 mL; endometritis, perforation, Asherman syndrome. Cefazolin 2 g every 8 h × 3.",
    preop:
      "Urgency varies from minimal bleeding to instability; delays increase hemorrhage risk. Laryngeal edema after long pushing (difficult intubation). Restore volume before neuraxial or general anesthesia (neuraxial can worsen hypovolemia). Consider accreta if removal is difficult. Coagulopathy can develop fast: Hct, PT, PTT, platelets, fibrinogen; type and cross 2–4 units if time allows; O-negative or type-specific blood or massive transfusion if severe; tranexamic acid for loss over 1000 mL. Aspiration prophylaxis as for cesarean; midazolam 0.5–2 mg if needed; local anesthetic needs reduced for 36–48 h.",
    room: "Standard monitors; IV 16–18 gauge × 1–2; 1–1.5 L crystalloid or 500 mL colloid or more ± red cells; crossmatched blood available. NTG for uterine relaxation; uterotonics ready.",
    airway:
      "MAC: fentanyl 25–50 mcg, midazolam 0.5–2 mg or ketamine 0.1–0.2 mg/kg titrated so the patient stays awake (unprotected airway). Extend a working epidural (2% lidocaine with epinephrine and bicarbonate or 3% chloroprocaine, fentanyl 50–100 mcg) or start a spinal if volume is restored and bleeding is not significant (hyperbaric bupivacaine 7.5–10 mg ± fentanyl 10–20 mcg to T8). GA if inadequate or bleeding is severe: preoxygenate, rapid sequence with cricoid pressure; ketamine 1 mg/kg for hypotension (higher doses may raise uterine tone) or etomidate 0.2–0.4 mg/kg.",
    maintenance:
      "N₂O/O₂ + volatile + opioid usually suffices; for relaxation, volatile above 1.5 MAC or NTG 100 mcg IV repeated (treat the transient hypotension with volume and vasopressors); relaxant rarely needed (brief case). Treat hypotension with fluid, vasopressors and less volatile. After removal: Uterotonics: oxytocin 1–2 U boluses plus 30 U in 1000 mL at 250–500 mL/h (first line); methylergonovine 0.2 mg IM (hypertension); carboprost (PGF2α) 250 mcg IM or intrauterine (cardiovascular collapse, bronchospasm); misoprostol rectally or sublingually.",
    positioning:
      "Dorsal lithotomy for manual removal or curettage: pad the lateral fibular head (peroneal nerve, foot drop); protect the eyes.",
    concerns:
      "Hemorrhage, coagulopathy, uterine atony after relaxants, aspiration, hypotension with NTG or neuraxial block in a hypovolemic patient, accreta needing hysterectomy.",
    postop:
      "Extubate fully awake. Monitor for bleeding and infection; Hct and coagulation. IV fentanyl titrated, acetaminophen, oxycodone 5–10 mg; avoid NSAIDs with significant bleeding.",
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
    procedure:
      "Johnson manual replacement first (placenta left attached, fundus pushed up through the ring, fist inside with external massage, then uterotonics and placental removal; watch for reinversion); Huntington (laparotomy, traction on the round ligaments) or Haultain (posterior fundal incision when trapped below the cervical ring) if that fails. Manual 30 min, laparotomy 1–2 h; blood loss 250–3000 mL; ±ICU (ARDS, renal failure). Cefazolin 2 g every 8 h × 3.",
    preop:
      "Associated with fundal placenta, primiparity, oxytocin, accreta, magnesium for preeclampsia, macrosomia, fundal pressure or cord traction. Call anesthesia at diagnosis; do not delay replacement for volume replacement. Large-bore IV and rapid fluids; blood often unavailable until later: Hct, platelets, coagulation, type and cross 2–4 units and keep 2 ahead, massive transfusion with O-negative if needed. Sodium citrate 30 mL within 30 min of GA; further aspiration prophylaxis if time allows.",
    room: "IV 16–18 gauge × 2 with rapid infusion; blood products; arterial line if time allows. NTG, terbutaline, magnesium; uterotonics for after replacement.",
    airway:
      "With an existing epidural or spinal, replacement may need little more ± NTG. Without it, small doses of fentanyl 25–50 mcg, ketamine 10–20 mg or midazolam 0.5–1 mg may allow reduction. GA when needed (also allows laparotomy): rapid sequence with ketamine 1.0 mg/kg (higher doses raise uterine tone) or etomidate 0.3 mg/kg.",
    maintenance:
      "Stop uterotonics; do not give oxytocin before replacement. Sevoflurane or desflurane relax the uterus (increase concentration for replacement); treat hypotension with fluid, vasopressors and transfusion. Once replaced: lower the volatile and give uterotonics (atony and continued bleeding are common). Uterotonics: oxytocin 1–2 U boluses plus 30 U in 1000 mL at 250–500 mL/h (first line); methylergonovine 0.2 mg IM (hypertension); carboprost (PGF2α) 250 mcg IM or intrauterine (cardiovascular collapse, bronchospasm); misoprostol rectally or sublingually.",
    positioning:
      "Dorsal lithotomy for manual replacement, supine for laparotomy; pad pressure points (peroneal nerve) and protect the eyes.",
    concerns:
      "Hemorrhagic and vagal shock, uterine atony after relaxants, reinversion, aspiration, ARDS, renal failure.",
    postop:
      "Extubate fully awake. IV acetaminophen; oxycodone or IV morphine or hydromorphone; avoid NSAIDs with significant bleeding; ondansetron. Hct and coagulation; ICU and ventilation for ARDS; watch renal function.",
    sources: ["jaffe6-8.3"],
    related: ["setup-retained-placenta", "setup-postpartum-hemorrhage"],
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
