import { drugReferences } from "./drugs";
export const contentVersion = "2026.09.26-rc2";
export interface Source {
  id: string;
  title: string;
  version: string;
  /** Empty for a textbook citation (book, edition and chapter in the title and version). */
  url: string;
  checked: string;
  scope: string;
  /** D-86: a few words shown beside a dose ("FDA label (Brevibloc)", "Barash 9e ch 21"); see content/citeLabel.ts. */
  short?: string;
}
export const sources: Record<string, Source> = Object.fromEntries(
  [
    [
      "lidocaine",
      "DailyMed • Lidocaine injection",
      "Label accessed September 2026",
      "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=2c58deba-dbb2-4e73-a173-36053536f03e",
      "Normal healthy adults; specific product labeling",
    ],
    [
      "mh",
      "MHAUS • Managing a crisis",
      "Online guidance, September 2026",
      "https://www.mhaus.org/healthcare-professionals/managing-a-crisis/",
      "Suspected malignant hyperthermia; US",
    ],
    [
      "last",
      "ASRA • LAST checklist",
      "2020, version 1.1",
      "https://asra.com/docs/default-source/guidelines-articles/local-anesthetic-systemic-toxicity-rgb.pdf",
      "Local anesthetic systemic toxicity; US",
    ],
    [
      "asra",
      "ASRA • Antithrombotic guidelines",
      "Fifth edition: online 29 January 2025; Reg Anesth Pain Med 2026;51:1233–1261",
      "https://doi.org/10.1136/rapm-2024-105766",
      "Neuraxial and deep plexus/peripheral blocks; US",
    ],
    [
      "stop",
      "STOP-Bang • Screening algorithm",
      "Chest 2016",
      "https://www.stopbang.ca/publication/pdf/pubchest1.pdf",
      "Adult obstructive sleep apnea screening, not difficult-airway prediction",
    ],
    [
      "gas-v1",
      "Gas: Anesthesia Companion v1.0.0 (App Store)",
      "Physician-verified before publishing (owner attestation, 29 Nov 2026); textbook cross-check in progress",
      "https://github.com/VParmar0312/Gas_Anesthesia_Assist_VP/blob/5ca7f5b/mocks/drugs.ts",
      "Adult and pediatric anesthesia reference; confirm against local protocols",
    ],
    [
      "acgme",
      "ACGME • Anesthesiology requirements",
      "Effective July 1, 2026",
      "https://www.acgme.org/globalassets/pfassets/programrequirements/2026-prs/040_anesthesiology_2026.pdf",
      "US anesthesiology residency; program verification required",
    ],
    [
      "bridion",
      "Merck • BRIDION prescribing information",
      "March 2026",
      "https://www.merck.com/product/usa/pi_circulars/b/bridion/bridion_pi.pdf",
      "Sugammadex; US product labeling",
    ],
    [
      "rcuk",
      "Resuscitation Council UK • Perioperative anaphylaxis",
      "2024",
      "https://www.resus.org.uk/sites/default/files/2024-01/2526%20AAP%20RCUK%20periop%20anaphylaxis-8C.pdf",
      "UK perioperative specialist algorithm",
    ],
    [
      "das",
      "Difficult Airway Society • Algorithms",
      "2025 guideline collection",
      "https://das.uk.com/algorithms/",
      "Adult difficult airway; use current local adopted algorithm",
    ],
    [
      "monitor",
      "ASA • Basic anesthetic monitoring",
      "Amended October 15, 2025",
      "https://www.asahq.org/standards-and-practice-parameters/standards-for-basic-anesthetic-monitoring",
      "General monitoring; US",
    ],
    [
      "ob",
      "ASA • Obstetric anesthesia",
      "2016 practice guideline",
      "https://www.asahq.org/~/media/sites/asahq/files/public/resources/standards-guidelines/practice-guidelines-for-obstetric-anesthesia.pdf",
      "Obstetric anesthesia; US",
    ],
    [
      "robotic",
      "APSF • Obesity and robotic surgery",
      "2018",
      "https://www.apsf.org/article/obesity-and-robotic-surgery/",
      "Positioning and respiratory considerations",
    ],
    [
      "brain",
      "OpenAnesthesia • Awake craniotomy",
      "2026",
      "https://www.openanesthesia.org/keywords/anesthesia-for-awake-craniotomy/",
      "Awake craniotomy preparation",
    ],
    [
      "pbw",
      "ARDS Network • Lower tidal volume trial",
      "NEJM 2000 trial",
      "https://www.nejm.org/doi/abs/10.1056/NEJM200005043421801",
      "Adult predicted body weight; not a universal drug dosing weight",
    ],
    [
      "lbw",
      "Janmahasatian et al. • Lean body weight",
      "Clinical Pharmacokinetics 2005",
      "https://doi.org/10.2165/00003088-200544100-00004",
      "Adult population model; extremes require separate assessment",
    ],
    [
      "cpr",
      "AHA • Adult advanced life support",
      "2025",
      "https://cpr.heart.org/en/resuscitation-science/cpr-and-ecc-guidelines/adult-advanced-life-support",
      "Adult resuscitation; cause-specific modifications apply",
    ],
  ].map(([id, title, version, url, scope]) => [
    id,
    { id, title, version, url, scope, checked: "2026-09-24" },
  ]),
);

for (const drug of drugReferences) {
  if (drug.url)
    sources[drug.source] = {
      id: drug.source,
      title: drug.name + " • Selected primary source",
      version: "Source accessed September 25, 2026; exact product applies",
      url: drug.url,
      checked: "2026-09-25",
      scope: drug.scope,
    };
}

sources.lbwMethod = {
  id: "lbwMethod",
  title: "Primary cohort study • Janmahasatian equations in methods",
  version: "2021",
  url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8617769/",
  checked: "2026-09-25",
  scope: "Confirms equations used; not anesthesia dosing validation",
};
sources.bsa = {
  id: "bsa",
  title: "Mosteller BSA • Adult comparison study",
  version: "2006",
  url: "https://pubmed.ncbi.nlm.nih.gov/16546483/",
  checked: "2026-09-25",
  scope: "Adult BSA formula comparison; not a dosing recommendation",
};

// Exact label selected for the representative monograph. Reconciliation is not approval.
sources["label-propofol"] = {
  ...sources["label-propofol"],
  title: "Avet / Heritage • Propofol injectable emulsion (DailyMed)",
  version: "SPL version 14; effective 2025-05-26; label revised May 2025",
  checked: "2026-09-26",
  scope:
    "US; IV emulsion 10 mg/mL with EDTA; selected indication-specific facts, not complete prescribing information",
};

Object.assign(sources, {
  "acid-base": {
    id: "acid-base",
    title: "Merck Manual Professional • Acid-Base Disorders",
    version: "Reviewed March 2025; updated April 2025",
    url: "https://www.merckmanuals.com/professional/nephrology/acid-base-regulation-and-disorders/acid-base-disorders",
    checked: "2026-09-26",
    scope:
      "Adult educational acid-base interpretation; approximate compensation models; no treatment recommendations",
  },
  figge: {
    id: "figge",
    title: "Figge et al. • Anion gap and hypoalbuminemia",
    version: "Critical Care Medicine 1998;26:1807–1810. PMID 9824071",
    url: "https://pubmed.ncbi.nlm.nih.gov/9824071/",
    checked: "2026-09-26",
    scope:
      "Observational ICU study; albumin adjustment of gap, not a standalone diagnosis",
  },
  "mayo-renal": {
    id: "mayo-renal",
    title: "Mayo Clinic Laboratories • RFAMA serum renal panel",
    version: "Live test catalog; revision date not stated",
    url: "https://renal.testcatalog.org/show/RFAMA",
    checked: "2026-09-26",
    scope:
      "Selected adult serum reference intervals from this laboratory; not universal cutoffs",
  },
  "mayo-cbc": {
    id: "mayo-cbc",
    title: "Mayo Clinic Laboratories • CBC with differential",
    version: "Live test catalog; revision date not stated",
    url: "https://www.mayocliniclabs.com/test-catalog/overview/9109",
    checked: "2026-09-26",
    scope: "Blood CBC; laboratory and population-specific interpretation",
  },
});

// G-01: textbook citations for the clinical calculators (read 2 December 2026 from the studio's copies; no URL).
Object.assign(sources, {
  "mm7-ch5": {
    id: "mm7-ch5",
    title:
      "Morgan & Mikhail's Clinical Anesthesiology, 7th ed., chapter 5 (Cardiovascular Monitoring)",
    version:
      "Butterworth, Mackey, Wasnick; McGraw Hill 2022; ch 5, Arterial Blood Pressure",
    url: "",
    checked: "2026-12-02",
    scope:
      "Estimated mean arterial pressure from systolic and diastolic pressures",
  },
  "mm7-ch20": {
    id: "mm7-ch20",
    title:
      "Morgan & Mikhail's Clinical Anesthesiology, 7th ed., chapter 20 (Cardiovascular Physiology & Anesthesia)",
    version:
      "Butterworth, Mackey, Wasnick; McGraw Hill 2022; ch 20, Afterload and cardiac index",
    url: "",
    checked: "2026-12-02",
    scope:
      "SVR and PVR equations (factor 80; wedge pressure in place of left atrial pressure) and normal ranges; cardiac index",
  },
  "mm7-ch51": {
    id: "mm7-ch51",
    title:
      "Morgan & Mikhail's Clinical Anesthesiology, 7th ed., chapter 51 (Fluid Management & Blood Component Therapy)",
    version:
      "Butterworth, Mackey, Wasnick; McGraw Hill 2022; ch 51, Tables 51–3 and 51–5, allowable blood loss, transfusion rules of thumb, massive blood transfusion (read again 1 Dec 2026)",
    url: "",
    checked: "2026-12-02",
    scope:
      "Maintenance fluid estimate (4–2–1); a red-cell-volume method for allowable blood loss to a hematocrit of 30%; massive transfusion definition, citrate threshold of 1 unit per 5 min, point-of-care testing",
  },
  "barash9-ch17": {
    id: "barash9-ch17",
    title:
      "Barash, Cullen, and Stoelting's Clinical Anesthesia, 9th ed., chapter 17 (Hemostasis and Transfusion Medicine)",
    version:
      "Cullen et al.; Wolters Kluwer 2024; ch 17, acute normovolemic hemodilution; viscoelastic testing (Figure 17-5); plasma ratios (PROMMTT, PROPPR); cryoprecipitate; calcium (read again 1 Dec 2026)",
    url: "",
    checked: "2026-12-02",
    scope:
      "Simple allowable blood loss formula with the average hematocrit as denominator; TEG and ROTEM parameters; 1:1:1 vs 1:1:2; plasma:RBC at least 1:2 (ABC guideline); fibrinogen at least 150 mg/dL in major bleeding; hypocalcemia in 70–97%",
  },
});

// G-13 to G-15: gas-exchange equations (read 2 December 2026).
Object.assign(sources, {
  "mm7-ch23": {
    id: "mm7-ch23",
    title:
      "Morgan & Mikhail's Clinical Anesthesiology, 7th ed., chapter 23 (Respiratory Physiology & Anesthesia)",
    version:
      "Butterworth, Mackey, Wasnick; McGraw Hill 2022; ch 23, alveolar gas equation, oxygen content and transport, venous admixture worked example, Bohr equation",
    url: "",
    checked: "2026-12-02",
    scope:
      "PAO2 = (PB − PH2O) × FiO2 − PaCO2/RQ; O2 content with 1.31 mL/g and 0.003 mL/dL/mm Hg; shunt and dead space equations",
  },
  "barash9-app1": {
    id: "barash9-app1",
    title:
      "Barash, Cullen, and Stoelting's Clinical Anesthesia, 9th ed., Appendix 1 (Formulas)",
    version:
      "Cullen et al.; Wolters Kluwer 2024; hemodynamic and respiratory formulas with normal values",
    url: "",
    checked: "2026-12-02",
    scope:
      "A–a gradient, a/A ratio, O2 content with 1.34 and 0.0031, shunt, physiologic dead space, O2 transport and their normal values",
  },
});

// G-18 (read 2 December 2026).
sources["mm7-ch26"] = {
  id: "mm7-ch26",
  title:
    "Morgan & Mikhail's Clinical Anesthesiology, 7th ed., chapter 26 (Neurophysiology & Anesthesia)",
  version:
    "Butterworth, Mackey, Wasnick; McGraw Hill 2022; ch 26, cerebral perfusion pressure",
  url: "",
  checked: "2026-12-02",
  scope: "CPP = MAP − ICP (or CVP if greater); normally 80–100 mm Hg",
};

// G-12 (read 2 December 2026).
Object.assign(sources, {
  "mm7-ch16": {
    id: "mm7-ch16",
    title:
      "Morgan & Mikhail's Clinical Anesthesiology, 7th ed., chapter 16 (Local Anesthetics)",
    version:
      "Butterworth, Mackey, Wasnick; McGraw Hill 2022; ch 16, Table 16–3 (maximum dose, mg/kg)",
    url: "",
    checked: "2026-12-02",
    scope:
      "Maximum dose in mg/kg by agent; the text warns these depend on patient, block and injection rate, and that mixtures are additive",
  },
  "barash9-ch22": {
    id: "barash9-ch22",
    title:
      "Barash, Cullen, and Stoelting's Clinical Anesthesia, 9th ed., chapter 22 (Local Anesthetics)",
    version:
      "Cullen et al.; Wolters Kluwer 2024; ch 22, Table 22–9 (recommended maximum single dose, mg; adapted from Covino and Wildsmith)",
    url: "",
    checked: "2026-12-02",
    scope:
      "Recommended maximum single dose in mg by agent and use, with and without epinephrine",
  },
});

// G-20 (read 3 December 2026).
Object.assign(sources, {
  "mm7-ch35": {
    id: "mm7-ch35",
    title:
      "Morgan & Mikhail's Clinical Anesthesiology, 7th ed., chapter 35 (Anesthesia for Patients with Endocrine Disease)",
    version:
      "Butterworth, Mackey, Wasnick; McGraw Hill 2022; ch 35, hyperglycemia and plasma sodium",
    url: "",
    checked: "2026-12-03",
    scope:
      "Each 100 mg/dL rise in glucose lowers plasma sodium by about 1.6 mEq/L; hyperthyroidism and hypothyroidism: preoperative euthyroid state, drugs to avoid, thyroid storm treatment, thyroidectomy complications (nerve palsy, hematoma, hypocalcemia within 12–72 h) (read 8 Dec 2026)",
  },
  "mm7-ch49": {
    id: "mm7-ch49",
    title:
      "Morgan & Mikhail's Clinical Anesthesiology, 7th ed., chapter 49 (Management of Patients with Fluid & Electrolyte Disturbances)",
    version:
      "Butterworth, Mackey, Wasnick; McGraw Hill 2022; ch 49, calcium and albumin (read 3 December 2026); sodium, potassium, calcium and magnesium disorders with their treatment and anesthetic considerations (read 12 December 2026, J-K24)",
    url: "",
    checked: "2026-12-12",
    scope:
      "Total calcium changes about 0.8–1.0 mg/dL per 1 g/dL albumin; diagnose hypocalcemia on ionized calcium; elective surgery thresholds (sodium over 130 and not over 150 mEq/L, potassium 3 mEq/L or more, no significant hyperkalemia or hypercalcemia, symptomatic hypocalcemia corrected); correction limits for sodium; potassium replacement 8 mEq/h peripheral, 10–20 mEq/h central; hyperkalemia ECG sequence and treatment; calcium and magnesium doses",
  },
});

// G-22, G-23 (read 3 December 2026).
Object.assign(sources, {
  "mm7-ch8": {
    id: "mm7-ch8",
    title:
      "Morgan & Mikhail's Clinical Anesthesiology, 7th ed., chapter 8 (Inhalation Anesthetics)",
    version:
      "Butterworth, Mackey, Wasnick; McGraw Hill 2022; ch 8, MAC and Table 8–4",
    url: "",
    checked: "2026-12-03",
    scope:
      "MAC decreases about 6% per decade of age regardless of the volatile anesthetic",
  },
  "mm7-ch2": {
    id: "mm7-ch2",
    title:
      "Morgan & Mikhail's Clinical Anesthesiology, 7th ed., chapter 2 (The Operating Room Environment)",
    version:
      "Butterworth, Mackey, Wasnick; McGraw Hill 2022; ch 2, medical gas cylinders and Table 2–1",
    url: "",
    checked: "2026-12-03",
    scope:
      "E-cylinder oxygen 625–700 L at 1800–2200 psig; content proportional to pressure; worked example 330 L at 1000 psig lasts 110 min at 3 L/min",
  },
});

// G-21 (read 3 December 2026).
sources["mm7-ch50"] = {
  id: "mm7-ch50",
  title:
    "Morgan & Mikhail's Clinical Anesthesiology, 7th ed., chapter 50 (Acid–Base Management)",
  version:
    "Butterworth, Mackey, Wasnick; McGraw Hill 2022; ch 50, the anion gap",
  url: "",
  checked: "2026-12-03",
  scope:
    "Anion gap definition; albumin is its largest part; the gap falls about 2.5 mEq/L per 1 g/dL fall in albumin",
};

// G-24 (read 3 December 2026).
sources["mm7-ch39"] = {
  id: "mm7-ch39",
  title:
    "Morgan & Mikhail's Clinical Anesthesiology, 7th ed., chapter 39 (Anesthesia for Trauma & Emergency Surgery)",
  version:
    "Butterworth, Mackey, Wasnick; McGraw Hill 2022; ch 39, burns: Parkland and modified Brooke, urine output targets",
  url: "",
  checked: "2026-12-03",
  scope:
    "Parkland 4 and modified Brooke 2 mL/kg/% TBSA in 24 h (half in 8 h); second- and third-degree burns only; urine output targets",
};

// G-25 (read 3 December 2026; the paper via its PubMed abstract).
Object.assign(sources, {
  "lee-rcri": {
    id: "lee-rcri",
    title: "Lee et al. • Revised Cardiac Risk Index",
    version: "Circulation 1999;100:1043–1049. PMID 10477528",
    url: "https://doi.org/10.1161/01.cir.100.10.1043",
    checked: "2026-12-03",
    scope:
      "Six predictors and complication rates in elective major noncardiac surgery, age 50 or more",
  },
  "mm7-ch21": {
    id: "mm7-ch21",
    title:
      "Morgan & Mikhail's Clinical Anesthesiology, 7th ed., chapter 21 (Anesthesia for Patients with Cardiovascular Disease)",
    version:
      "Butterworth, Mackey, Wasnick; McGraw Hill 2022; ch 21, the ACC/AHA stepwise approach",
    url: "",
    checked: "2026-12-03",
    scope:
      "RCRI or NSQIP with surgical risk; functional capacity (DASI, 4 METs) when risk is elevated; troponin after surgery (Coronary Artery Disease section, read 16 Dec 2026): a rise without other signs of MI marks myocardial injury and higher risk, and which patients to test and what to do with a positive result remain controversial",
  },
});

// G-27 (read 3 December 2026).
Object.assign(sources, {
  "mm7-ch17": {
    id: "mm7-ch17",
    title:
      "Morgan & Mikhail's Clinical Anesthesiology, 7th ed., chapter 17 (Adjuncts to Anesthesia)",
    version:
      "Butterworth, Mackey, Wasnick; McGraw Hill 2022; ch 17, Figure 17–2 (Apfel simplified risk score, from the 2014 consensus guidelines) and the H1-receptor antagonist section (read 24 Dec 2026)",
    url: "",
    checked: "2026-12-03",
    scope:
      "PONV risk about 10, 20, 40, 60, 80% with 0–4 Apfel factors; diphenhydramine 25–50 mg oral, IM or IV every 3–6 h, drug-induced extrapyramidal effects among its uses",
  },
  "barash9-ch23": {
    id: "barash9-ch23",
    title:
      "Barash, Cullen, and Stoelting's Clinical Anesthesia, 9th ed., chapter 23 (Preoperative Patient Assessment and Management)",
    version:
      "Cullen et al.; Wolters Kluwer 2024; ch 23, postoperative nausea and vomiting",
    url: "",
    checked: "2026-12-03",
    scope:
      "The four Apfel factors and risks; society guidelines: two agents for 1–2 factors, three to four for more than 2",
  },
});

// H-07, H-08 (read 2 December 2026).
Object.assign(sources, {
  "mm7-ch46": {
    id: "mm7-ch46",
    title:
      "Morgan & Mikhail's Clinical Anesthesiology, 7th ed., chapter 46 (Peripheral Nerve Blocks)",
    version:
      "Butterworth, Mackey, Wasnick; McGraw Hill 2022; ch 46, upper and lower extremity and truncal blocks",
    url: "",
    checked: "2026-12-02",
    scope:
      "Brachial plexus anatomy; upper limb, femoral, fascia iliaca, adductor canal, saphenous, popliteal sciatic, paravertebral, erector spinae, Pecs, serratus, TAP, rectus sheath, quadratus lumborum, ankle and cervical plexus blocks: indications, ultrasound technique, volumes and complications",
  },
});

// M-01 (read 2 December 2026).
Object.assign(sources, {
  "jaffe6-7.7": {
    id: "jaffe6-7.7",
    title:
      "Anesthesiologist's Manual of Surgical Procedures, 6th ed., section 7.7 (Laparoscopic General Surgery)",
    version:
      "Jaffe, Schmiesing, Golianu; Wolters Kluwer 2020; laparoscopic cholecystectomy, appendectomy, fundoplication, Heller myotomy, inguinal hernia repair, splenectomy, bowel resection, perforated peptic ulcer repair and bariatric surgery (continued in the next file): surgical considerations, summary of procedure, anesthetic considerations",
    url: "",
    checked: "2026-12-02",
    scope:
      "Laparoscopic cholecystectomy: insufflation pressures, ports, time, conversion rates, antibiotic, preop, induction, maintenance, fluids, monitoring, positioning, complications, postop",
  },
});

// M-J7.10 (read 3 December 2026).
Object.assign(sources, {
  "jaffe6-7.10": {
    id: "jaffe6-7.10",
    title:
      "Anesthesiologist's Manual of Surgical Procedures, 6th ed., section 7.10 (Breast Surgery)",
    version:
      "Jaffe, Schmiesing, Golianu; Wolters Kluwer 2020; breast biopsy, lymph node surgery and sentinel node biopsy, mastectomy with or without reconstruction",
    url: "",
    checked: "2026-12-03",
    scope:
      "Sedation and general anesthesia options, blue dye effects and reactions, relaxant avoidance for the axilla, paravertebral block T1–T6, chemotherapy cardiotoxicity, multimodal analgesia doses",
  },
});

// M-J7.7 adrenalectomy (read 3 December 2026).
Object.assign(sources, {
  "jaffe6-7.11": {
    id: "jaffe6-7.11",
    title:
      "Anesthesiologist's Manual of Surgical Procedures, 6th ed., section 7.11 (Endocrine Surgery)",
    version:
      "Jaffe, Schmiesing, Golianu; Wolters Kluwer 2020; thyroglossal duct cyst, thyroidectomy (hyper- and hypothyroidism, thyroid storm, nerve monitoring), parathyroidectomy, open and laparoscopic adrenalectomy and anesthetic considerations for Cushing syndrome, Conn syndrome and pheochromocytoma",
    url: "",
    checked: "2026-12-03",
    scope:
      "Phenoxybenzamine preparation, β-blockade only after α-blockade, invasive monitoring, induction, vasodilator, esmolol and amiodarone doses, hypotension after tumor removal, postoperative hypoglycemia and steroid replacement",
  },
});

// M-J7.8 pancreatic surgery (read 3 December 2026).
Object.assign(sources, {
  "jaffe6-7.8": {
    id: "jaffe6-7.8",
    title:
      "Anesthesiologist's Manual of Surgical Procedures, 6th ed., section 7.8 (Pancreatic Surgery)",
    version:
      "Jaffe, Schmiesing, Golianu; Wolters Kluwer 2020; operative drainage for pancreatitis, pseudocyst drainage, longitudinal pancreaticojejunostomy, distal, subtotal and near-total pancreatectomy, Whipple resection and the shared anesthetic considerations for pancreatic surgery",
    url: "",
    checked: "2026-12-03",
    scope:
      "Preoperative electrolyte, glucose and MEN 1 problems, rapid-sequence induction, epidural and non-epidural multimodal analgesia doses, access and monitoring, blood loss and outcome figures, postoperative glucose control",
  },
});

// M-J1.1 intracranial neurosurgery (read 3 December 2026; files 1_ and 180_).
Object.assign(sources, {
  "jaffe6-1.1": {
    id: "jaffe6-1.1",
    title:
      "Anesthesiologist's Manual of Surgical Procedures, 6th ed., section 1.1 (Intracranial Neurosurgery)",
    version:
      "Jaffe, Schmiesing, Golianu; Wolters Kluwer 2020; craniotomy for aneurysm (including giant aneurysm under deep hypothermic arrest), cerebral embolectomy, vascular malformations, EC-IC revascularization, tumor (including awake craniotomy), skull tumor, trauma, microvascular decompression, CSF leak, transoral/transnasal odontoid, transsphenoidal pituitary, CSF shunts, Chiari decompression, stereotactic neurosurgery",
    url: "",
    checked: "2026-12-03",
    scope:
      "Induction and maintenance doses, brain relaxation, blood pressure targets for clipping and resection, rupture management, hypothermia, fluid limits, extubation, postoperative control",
  },
});

// H-36 stellate ganglion block (read 3 December 2026; file 1715_).
Object.assign(sources, {
  "mm7-ch47": {
    id: "mm7-ch47",
    title:
      "Morgan & Mikhail's Clinical Anesthesiology, 7th ed., chapter 47 (Chronic Pain Management)",
    version:
      "Butterworth, Mackey, Wasnick; McGraw Hill 2022; ch 47, sympathetic nerve blocks: cervicothoracic (stellate) block",
    url: "",
    checked: "2026-12-03",
    scope:
      "Stellate ganglion block: indications, anatomy, paratracheal and ultrasound-guided technique, test dose and volume, signs of success, complications",
  },
});

// H-36 genicular and clavipectoral blocks (read 3 December 2026, PubMed Central full text).
Object.assign(sources, {
  "eid-2023-genicular": {
    id: "eid-2023-genicular",
    title:
      "Comparison of ultrasound-guided genicular nerve block and knee periarticular infiltration for postoperative pain and functional outcomes in knee arthroplasty: a randomised trial (Eid et al.)",
    version: "Indian J Anaesth 2023;67:885–892; PMID 38044925; PMC10691610",
    url: "https://doi.org/10.4103/ija.ija_449_23",
    checked: "2026-12-03",
    scope:
      "Genicular nerve block technique (three sites, genicular arteries by Doppler, 5 mL each, inferolateral site avoided), 88 patients after TKA: more morphine than periarticular infiltration, no quadriceps weakness",
  },
  "kukreja-2020-clavipectoral": {
    id: "kukreja-2020-clavipectoral",
    title:
      "Ultrasound-guided clavipectoral fascial plane block for surgery involving the clavicle: a case series (Kukreja et al.)",
    version: "Cureus 2020;12:e9072; PMID 32782888; PMC7413568",
    url: "https://doi.org/10.7759/cureus.9072",
    checked: "2026-12-03",
    scope:
      "Clavipectoral block technique and volumes (10–15 mL between the clavipectoral fascia and the clavicle, each side of the injury), the nerves thought to pass the plane, skin over the clavicle from the supraclavicular nerves; three cases, no complications",
  },
  "xu-2023-clavipectoral": {
    id: "xu-2023-clavipectoral",
    title:
      "Ultrasound-guided superficial cervical plexus block combined with clavipectoral fascial plane block or interscalene brachial plexus block in clavicle surgery: a randomized controlled trial (Xu et al.)",
    version: "J Clin Monit Comput 2023;37:985–992; PMID 36625982; PMC10371927",
    url: "https://doi.org/10.1007/s10877-022-00968-1",
    checked: "2026-12-03",
    scope:
      "50 clavicle fixations: superficial cervical plexus plus clavipectoral block gave longer analgesia than plus interscalene, kept arm strength and caused no hemidiaphragmatic paresis",
  },
});

// H-36 common peroneal block at the fibular head (read 3 December 2026, PubMed Central full text).
Object.assign(sources, {
  "kilicaslan-2014-peroneal": {
    id: "kilicaslan-2014-peroneal",
    title:
      "Ultrasound-guided multiple peripheral nerve blocks in a superobese patient (Kilicaslan et al.; case report)",
    version: "Case Rep Anesthesiol 2014;2014:896914; PMID 24587923; PMC3920626",
    url: "https://doi.org/10.1155/2014/896914",
    checked: "2026-12-03",
    scope:
      "Common peroneal nerve block at the fibular head when the sciatic nerve could not be seen: transverse linear probe scanned down the lateral knee, nerve posterolateral to the fibular head, in-plane, 10 mL limited because of compression risk; no major vessels at this level",
  },
});

// M-J2.0 ophthalmic surgery (read 3 December 2026; file 300_).
Object.assign(sources, {
  "jaffe6-2.0": {
    id: "jaffe6-2.0",
    title:
      "Anesthesiologist's Manual of Surgical Procedures, 6th ed., section 2.0 (Ophthalmic Surgery)",
    version:
      "Jaffe, Schmiesing, Golianu; Wolters Kluwer 2020; cataract, corneal transplant, trabeculectomy, ectropion, entropion, ptosis, eyelid reconstruction, pterygium, ruptured globe, dacryocystorhinostomy, enucleation, orbitotomy and retinal surgery, with the anesthetic considerations for ophthalmic procedures under MAC and under GA",
    url: "",
    checked: "2026-12-03",
    scope:
      "Topical, intracameral, sub-Tenon, peribulbar and retrobulbar anesthesia (volumes, needles, mixtures), sedation for blocks, systemic effects of eye drops, oculocardiac reflex, block complications, preoperative assessment for MAC, open-eye rapid sequence induction and IOP, nitrous oxide with intraocular gas",
  },
});

// M-J3.0 otolaryngology (read 3 December 2026; files 300_ and 460_).
Object.assign(sources, {
  "jaffe6-3.0": {
    id: "jaffe6-3.0",
    title:
      "Anesthesiologist's Manual of Surgical Procedures, 6th ed., section 3.0 (Otolaryngology–Head and Neck Surgery)",
    version:
      "Jaffe, Schmiesing, Golianu; Wolters Kluwer 2020; introduction (surgeon's and anesthesiologist's perspectives), laryngoscopy, microlaryngoscopy and laser surgery, bronchoscopy, esophagoscopy, panendoscopy, tracheostomy and cricothyrotomy, epiglottitis, Zenker diverticulum, thyroplasty, tracheal and cricotracheal resection, laryngectomy, composite resection, neck dissection, glossectomy, transoral robotic surgery, maxillectomy, salivary gland and cervical node surgery, sinus and nasal surgery, facial cosmetic surgery, otologic surgery, neurotology and skull base, sleep apnea surgery (files 460_ and 579_)",
    url: "",
    checked: "2026-12-03",
    scope:
      "Difficult airway prediction and shared-airway planning, LMA use, TIVA and remifentanil, controlled hypotension, jet ventilation and intermittent apnea, laser fire precautions and the airway fire drill, rigid bronchoscopy ventilation, tracheostomy tube handling and false passage, obstructing airway tumors, neck dissection hemodynamics (carotid sinus, QT, air embolism, postoperative hypertension)",
  },
});

// M-J4.0 dental and oral surgery (read 3 December 2026; file 579_).
Object.assign(sources, {
  "jaffe6-4.0": {
    id: "jaffe6-4.0",
    title:
      "Anesthesiologist's Manual of Surgical Procedures, 6th ed., section 4.0 (Dental Surgery)",
    version:
      "Jaffe, Schmiesing, Golianu; Wolters Kluwer 2020; temporomandibular joint surgery, oral surgery, dental restoration, with the anesthetic considerations for dental/oral surgery",
    url: "",
    checked: "2026-12-03",
    scope:
      "Indications for GA in dental patients, nasotracheal intubation and nasal vasoconstrictors, flexible LMA, throat packs, sedation recipe, endocarditis prophylaxis, anticonvulsant levels, PONV from swallowed blood",
  },
});

// M-J5.0 thoracic surgery (read 3 December 2026; file 579_).
Object.assign(sources, {
  "jaffe6-5.0": {
    id: "jaffe6-5.0",
    title:
      "Anesthesiologist's Manual of Surgical Procedures, 6th ed., section 5.0 (Thoracic Surgery)",
    version:
      "Jaffe, Schmiesing, Golianu; Wolters Kluwer 2020; introduction (airway conflicts, tubes, positioning, postoperative issues), video-assisted thoracic surgery, lung resections, chest wall resection, pectus repair, thoracoplasty, empyema drainage, tracheal resection, tracheobronchoplasty, bullae, lung volume reduction, bronchopulmonary lavage, EBUS-TBNA, bronchoscopy and airway laser surgery, thymectomy, mediastinal tumors, mediastinoscopy",
    url: "",
    checked: "2026-12-03",
    scope:
      "Lung isolation (DLT sizes and fiberoptic confirmation, bronchial blockers), one-lung ventilation settings and hypoxemia management, preoperative lung function thresholds, lateral decubitus positioning, thoracic epidural and paravertebral dosing, restrictive fluids, postoperative arrhythmias and complications, bronchopleural fistula, central airway obstruction and laser safety, myasthenia gravis, anterior mediastinal mass",
  },
});

// M-J6.1 cardiac surgery (read 3 December 2026; files 579_ and 751_).
Object.assign(sources, {
  "jaffe6-6.1": {
    id: "jaffe6-6.1",
    title:
      "Anesthesiologist's Manual of Surgical Procedures, 6th ed., section 6.1 (Cardiac Surgery)",
    version:
      "Jaffe, Schmiesing, Golianu; Wolters Kluwer 2020; cardiopulmonary bypass, coronary artery bypass grafting, left ventricular aneurysmectomy, aortic valve replacement, mitral valve repair or replacement, tricuspid valve repair, septal myectomy, pacemaker insertion, pericardiectomy",
    url: "",
    checked: "2026-12-03",
    scope:
      "Anticoagulation and ACT targets, conduct of bypass and weaning, protamine, bleeding management after bypass, myocardial O2 balance and ischemia treatment, induction for coronary and valve disease, hemodynamic goals for aortic and mitral stenosis and regurgitation, tricuspid regurgitation and pulmonary hypertension, HOCM, pacemaker management and cautery, tamponade and constriction",
  },
});

// M-J6.2 minimally invasive cardiac surgery (read 3 December 2026; file 751_).
Object.assign(sources, {
  "jaffe6-6.2": {
    id: "jaffe6-6.2",
    title:
      "Anesthesiologist's Manual of Surgical Procedures, 6th ed., section 6.2 (Minimally Invasive Cardiac Surgery)",
    version:
      "Jaffe, Schmiesing, Golianu; Wolters Kluwer 2020; off-pump and minimally invasive CABG, port-access and TECAB coronary revascularization, limited thoracotomy and port-access valve surgery, transcatheter valve replacement, with the anesthetic considerations for percutaneous and port-access procedures",
    url: "",
    checked: "2026-12-03",
    scope:
      "Hemodynamic management during off-pump grafting, endovascular bypass catheters placed by the anesthesiologist (coronary sinus catheter, pulmonary vent) and endoaortic clamp monitoring, early extubation, TAVR sedation versus GA and rapid ventricular pacing",
  },
});

// M-J6.3 vascular surgery (read 3 December 2026; file 751_, continues in 913_).
Object.assign(sources, {
  "jaffe6-6.3": {
    id: "jaffe6-6.3",
    title:
      "Anesthesiologist's Manual of Surgical Procedures, 6th ed., section 6.3 (Vascular Surgery)",
    version:
      "Jaffe, Schmiesing, Golianu; Wolters Kluwer 2020; repair of thoracic aortic aneurysms, repair of acute aortic dissections, endovascular stent grafting, thoracoabdominal aneurysm repair, surgery of the abdominal aorta, infrainguinal bypass, arterial embolectomy, lumbar sympathectomy, venous thrombectomy, portal hypertension surgery, arteriovenous access, permanent vascular access, varicose vein surgery (files 751_ and 913_)",
    url: "",
    checked: "2026-12-03",
    scope:
      "Blood pressure and heart rate control before induction, arterial line planning around cannulation, cerebral protection with circulatory arrest, spinal cord and renal protection, cross-clamp and unclamping management, lung isolation with aortic compression, endovascular deployment, regional anesthesia for peripheral vascular surgery, cirrhosis and portal hypertension, end-stage renal disease",
  },
});

// M-J6.4 heart and lung transplantation (read 4 December 2026; file 913_).
Object.assign(sources, {
  "jaffe6-6.4": {
    id: "jaffe6-6.4",
    title:
      "Anesthesiologist's Manual of Surgical Procedures, 6th ed., section 6.4 (Heart/Lung Transplantation)",
    version:
      "Jaffe, Schmiesing, Golianu; Wolters Kluwer 2020; surgery for heart transplantation, surgery for lung and heart/lung transplantation, with the anesthetic considerations for heart, heart/lung and lung transplantation",
    url: "",
    checked: "2026-12-04",
    scope:
      "Induction in end-stage heart failure and pulmonary hypertension, the denervated heart (chronotropes, preload sensitivity), RV failure and pulmonary vasodilators, prediction of CPB need for lung transplant, one-lung ventilation and PA clamping, graft reperfusion ventilation, bleeding after bypass, immunosuppression timing",
  },
});

// M-J8.1 gynecologic oncology (read 4 December 2026; file 1528_).
Object.assign(sources, {
  "jaffe6-8.1": {
    id: "jaffe6-8.1",
    title:
      "Anesthesiologist's Manual of Surgical Procedures, 6th ed., section 8.1 (Gynecologic Oncology)",
    version:
      "Jaffe, Schmiesing, Golianu; Wolters Kluwer 2020; staging laparotomy for ovarian, fallopian tube and primary peritoneal cancer; interval, secondary cytoreductive and second-look laparotomy; radical vulvectomy; conization of the cervix; laser therapy to the vulva, vagina and cervix; suction curettage for gestational trophoblastic disease; pelvic exenteration; hysterectomy for uterine cancer; radical hysterectomy; robotic-assisted laparoscopy; interstitial perineal implants",
    url: "",
    checked: "2026-12-04",
    scope:
      "Ascites and fluid shifts, goal-directed fluids, chemotherapy toxicities (bleomycin, anthracyclines, neuropathy, marrow suppression), stress-dose steroids, epidural and multimodal analgesia, preeclampsia and thyrotoxicosis with molar pregnancy, trophoblastic embolization, massive transfusion in exenteration, laser safety, anesthesia in pregnancy; reversal with neostigmine 0.07 mg/kg and glycopyrrolate 0.01 mg/kg, or sugammadex 2–4 mg/kg",
  },
});

// M-J8.2 gynecology (read 4 December 2026; file 1528_; hysterectomy section so far).
Object.assign(sources, {
  "jaffe6-8.2": {
    id: "jaffe6-8.2",
    title:
      "Anesthesiologist's Manual of Surgical Procedures, 6th ed., section 8.2 (Gynecology/Infertility Surgery)",
    version:
      "Jaffe, Schmiesing, Golianu; Wolters Kluwer 2020; dilatation and curettage, therapeutic abortion and dilatation and evacuation, hysteroscopy, pelvic laparotomy, transvaginal oocyte retrieval, infertility operations and assisted reproductive technologies, hysterectomy (vaginal, abdominal, laparoscopic or robotic), operations for pelvic organ prolapse, operations for stress urinary incontinence (files 1528_ and 1676_)",
    url: "",
    checked: "2026-12-04",
    scope:
      "Choice of GA or neuraxial anesthesia for hysterectomy, spinal, epidural and CSE dosing, lithotomy safety, vagal and vasoconstrictor responses during vaginal surgery, PONV",
  },
});

// M-J8.3 obstetric surgery (read 5 December 2026; file 1676_).
Object.assign(sources, {
  "jaffe6-8.3": {
    id: "jaffe6-8.3",
    title:
      "Anesthesiologist's Manual of Surgical Procedures, 6th ed., section 8.3 (Obstetric Surgery)",
    version:
      "Jaffe, Schmiesing, Golianu; Wolters Kluwer 2020; cesarean section (lower segment and classic); medical and surgical management of postpartum hemorrhage; repair of uterine rupture; postpartum tubal ligation; repair of vaginal and cervical lacerations; cervical cerclage; removal of retained placenta; management of uterine inversion",
    url: "",
    checked: "2026-12-05",
    scope:
      "Physiology of pregnancy, aspiration prophylaxis, spinal, epidural and CSE dosing for cesarean delivery, vasopressors, GA with rapid sequence and failed intubation, preeclampsia and eclampsia, uterotonics, massive obstetric hemorrhage, neuraxial morphine monitoring; reversal with neostigmine 0.05 mg/kg and glycopyrrolate 0.01 mg/kg or atropine 0.02 mg/kg, or sugammadex 2–4 mg/kg",
  },
});

// M-J8.4 laparoscopic gynecologic procedures (read 5 December 2026; file 1676_).
Object.assign(sources, {
  "jaffe6-8.4": {
    id: "jaffe6-8.4",
    title:
      "Anesthesiologist's Manual of Surgical Procedures, 6th ed., section 8.4 (Laparoscopic Procedures with and without Robotic Assistance for Gynecologic Surgery)",
    version:
      "Jaffe, Schmiesing, Golianu; Wolters Kluwer 2020; endometriosis, ectopic pregnancy or adnexal mass, myomectomy, hysterectomy, vaginal vault suspension",
    url: "",
    checked: "2026-12-05",
    scope:
      "Laparoscopic entry and its injuries, pneumoperitoneum physiology in steep Trendelenburg, vasopressin injection hazards, irrigation fluid absorption, bradyarrhythmia treatment, rapid sequence induction for ectopic pregnancy, multimodal analgesia and ERAS",
  },
});

// M-J9.0 urology (read 4 December 2026; files 1676_ and 1824_).
Object.assign(sources, {
  "jaffe6-9.0": {
    id: "jaffe6-9.0",
    title:
      "Anesthesiologist's Manual of Surgical Procedures, 6th ed., section 9.0 (Urology)",
    version:
      "Jaffe, Schmiesing, Golianu; Wolters Kluwer 2020; transurethral, prostate, kidney, bladder, inguinal, penile, scrotal, perineal and vaginal operations and robotic-assisted laparoscopic urology",
    url: "",
    checked: "2026-12-04",
    scope:
      "Neuraxial levels and doses for urologic surgery, autonomic hyperreflexia, TURP syndrome and irrigants, lithotomy and lateral positioning, nephrectomy and cystectomy blood loss and monitoring, robotic pneumoperitoneum in steep Trendelenburg, postoperative analgesia",
  },
});

// M-J10.1 hand surgery (read 4 December 2026; file 1824_).
Object.assign(sources, {
  "jaffe6-10.1": {
    id: "jaffe6-10.1",
    title:
      "Anesthesiologist's Manual of Surgical Procedures, 6th ed., chapter 10.1 (Hand Surgery)",
    version:
      "Jaffe, Schmiesing, Golianu; Wolters Kluwer 2020; wrist reconstruction, soft tissue hand surgery, carpal tunnel and arthroscopy, fractures, replantation",
    url: "",
    checked: "2026-12-04",
    scope:
      "Rheumatoid airway and systemic assessment, brachial plexus block choice and doses, Bier block dosing and safety, field blocks, tourniquet limits, full-stomach trauma care and microsurgical replantation",
  },
});

// M-J10.2 shoulder and arm surgery (read 4 December 2026; files 1824_ and 1958_).
Object.assign(sources, {
  "jaffe6-10.2": {
    id: "jaffe6-10.2",
    title:
      "Anesthesiologist's Manual of Surgical Procedures, 6th ed., chapter 10.2 (Shoulder/Arm Surgery)",
    version:
      "Jaffe, Schmiesing, Golianu; Wolters Kluwer 2020; shoulder arthroscopy, rotator cuff, instability, arthroplasty, shoulder girdle trauma, brachial plexus and arm surgery",
    url: "",
    checked: "2026-12-04",
    scope:
      "Interscalene block dosing and contraindications, beach chair and lateral positioning, hypotensive arthroscopy, venous air embolism, cement reactions, rheumatoid and hypermobility assessment, trauma workup",
  },
});

// M-J10.3 orthopedic spine surgery (read 4 December 2026; file 1958_).
Object.assign(sources, {
  "jaffe6-10.3": {
    id: "jaffe6-10.3",
    title:
      "Anesthesiologist's Manual of Surgical Procedures, 6th ed., chapter 10.3 (Spine Surgery)",
    version:
      "Jaffe, Schmiesing, Golianu; Wolters Kluwer 2020; minimally invasive discectomy, lateral transpsoas fusion, anterior thoracic, thoracolumbar and lumbosacral reconstruction, cervical approaches",
    url: "",
    checked: "2026-12-04",
    scope:
      "Anesthesia for minimally invasive spine surgery, EMG and MEP/SSEP-compatible anesthesia, lung isolation, deliberate hypotension and cord perfusion targets, wake-up test, blood management, prone and lateral positioning, postoperative analgesia",
  },
});

// M-J10.4 hip, pelvis and upper leg (read 4 December 2026; files 1958_ and 2042_).
Object.assign(sources, {
  "jaffe6-10.4": {
    id: "jaffe6-10.4",
    title:
      "Anesthesiologist's Manual of Surgical Procedures, 6th ed., chapter 10.4 (Hip, Pelvis, and Upper Leg Surgery)",
    version:
      "Jaffe, Schmiesing, Golianu; Wolters Kluwer 2020; pelvic and acetabular fixation, pelvic osteotomy, SI fusion, hip amputation, hip arthroplasty, arthrodesis and synovectomy, femur fractures and osteotomy",
    url: "",
    checked: "2026-12-04",
    scope:
      "Trauma resuscitation and workup, transfusion preparation, deliberate hypotension, lung-protective ventilation, neuraxial and psoas blocks for hip surgery, cement implantation reactions, fat embolism",
  },
  "jaffe6-10.6": {
    id: "jaffe6-10.6",
    title:
      "Anesthesiologist's Manual of Surgical Procedures, 6th ed., chapter 10.6 (Lower Leg, Ankle and Foot), anesthetic considerations for lower-extremity procedures",
    version:
      "Jaffe, Schmiesing, Golianu; Wolters Kluwer 2020; the shared lower-extremity anesthetic section covering femur, tibia, ankle and foot procedures",
    url: "",
    checked: "2026-12-04",
    scope:
      "Trauma assessment for long-bone fractures, fat embolism, hidden blood loss, neuraxial levels and doses, tourniquet limits and release, warming, postoperative analgesia",
  },
});

// M-J10.5 knee surgery (read 4 December 2026; file 2042_).
Object.assign(sources, {
  "jaffe6-10.5": {
    id: "jaffe6-10.5",
    title:
      "Anesthesiologist's Manual of Surgical Procedures, 6th ed., chapter 10.5 (Knee Surgery)",
    version:
      "Jaffe, Schmiesing, Golianu; Wolters Kluwer 2020; knee arthroplasty and arthrodesis, patellar fixation and realignment, ligament surgery, arthroscopy, arthrotomy, tendon repair",
    url: "",
    checked: "2026-12-04",
    scope:
      "Adductor canal, femoral and sciatic blocks, neuraxial dosing, tranexamic acid, tourniquet limits and release, hemophilia factor replacement, rheumatoid assessment, postoperative analgesia",
  },
});

// M-J11.1 facial cosmetic surgery (read 4 December 2026; files 2042_ and 2175_).
Object.assign(sources, {
  "jaffe6-11.1": {
    id: "jaffe6-11.1",
    title:
      "Anesthesiologist's Manual of Surgical Procedures, 6th ed., chapter 11.1 (Facial Cosmetic Surgery)",
    version:
      "Jaffe, Schmiesing, Golianu; Wolters Kluwer 2020; facelift, neck and midface lift, brow lift, blepharoplasty, rhinoplasty, facial laser resurfacing",
    url: "",
    checked: "2026-12-04",
    scope:
      "Tumescent local anesthesia, hematoma prevention (BP control, antiemetics, smooth emergence), facial nerve monitoring, oculocardiac reflex, throat packs for rhinoplasty, laser fire and eye safety",
  },
});

// M-J11.2 nonfacial aesthetic surgery (read 4 December 2026; file 2175_).
Object.assign(sources, {
  "jaffe6-11.2": {
    id: "jaffe6-11.2",
    title:
      "Anesthesiologist's Manual of Surgical Procedures, 6th ed., chapter 11.2 (Nonfacial Aesthetic Surgery)",
    version:
      "Jaffe, Schmiesing, Golianu; Wolters Kluwer 2020; breast augmentation, reduction and mastopexy, brachioplasty, abdominoplasty, body lifts, liposuction",
    url: "",
    checked: "2026-12-04",
    scope:
      "Morbid obesity assessment and airway, aspiration prophylaxis, sitting position changes, post-chemotherapy reconstruction patients, tumescent lidocaine dosing and LAST, fluid management in liposuction",
  },
});

// M-J11.3 craniofacial surgery (read 4 December 2026; files 2175_ and 2255_).
Object.assign(sources, {
  "jaffe6-11.3": {
    id: "jaffe6-11.3",
    title:
      "Anesthesiologist's Manual of Surgical Procedures, 6th ed., chapter 11.3 (Craniofacial Surgery)",
    version:
      "Jaffe, Schmiesing, Golianu; Wolters Kluwer 2020; repair of facial fractures, Le Fort osteotomies, mandibular osteotomies and genioplasty",
    url: "",
    checked: "2026-12-04",
    scope:
      "Facial trauma airway (nasal, oral, submental intubation, tracheostomy), basilar skull fracture, intermaxillary fixation and extubation, throat packs, controlled hypotension, tranexamic acid, oculocardiac reflex",
  },
});

// M-J11.4 functional restoration (read 4 December 2026; file 2255_).
Object.assign(sources, {
  "jaffe6-11.4": {
    id: "jaffe6-11.4",
    title:
      "Anesthesiologist's Manual of Surgical Procedures, 6th ed., chapter 11.4 (Functional Restoration)",
    version:
      "Jaffe, Schmiesing, Golianu; Wolters Kluwer 2020; free flaps, replantation, breast and chest wall reconstruction, pressure sore reconstruction",
    url: "",
    checked: "2026-12-04",
    scope:
      "Flap perfusion (temperature, volume, vasoconstrictor avoidance, Hct), line placement around flap vessels, chemotherapy and radiation effects, sitting position changes, autonomic dysreflexia and spinal cord injury",
  },
});

// M-J11.5 burn surgery (read 4 December 2026; file 2255_).
Object.assign(sources, {
  "jaffe6-11.5": {
    id: "jaffe6-11.5",
    title:
      "Anesthesiologist's Manual of Surgical Procedures, 6th ed., chapter 11.5 (Burn Surgery)",
    version:
      "Jaffe, Schmiesing, Golianu; Wolters Kluwer 2020; free skin graft for burn wound with tangential excision, excision to fascia or debridement",
    url: "",
    checked: "2026-12-04",
    scope:
      "Burn physiology and resuscitation formulas, carbon monoxide and cyanide, succinylcholine and nondepolarizer changes, massive blood loss and excision end points, thermal management, ventilation in burn ARDS, analgesia in opioid tolerance",
  },
});

// M-J12.1 pediatric neurosurgery (read 4 December 2026; file 2255_).
Object.assign(sources, {
  "jaffe6-12.1": {
    id: "jaffe6-12.1",
    title:
      "Anesthesiologist's Manual of Surgical Procedures, 6th ed., chapter 12.1 (Pediatric Neurosurgery)",
    version:
      "Jaffe, Schmiesing, Golianu; Wolters Kluwer 2020; craniosynostosis, myelomeningocele, tethered cord, neuroendoscopy, pediatric AVM, vein of Galen malformation",
    url: "",
    checked: "2026-12-04",
    scope:
      "Pediatric neuroanesthesia: airway in syndromic craniosynostosis, blood loss and tranexamic acid, venous air embolism, latex precautions, neuromonitoring-compatible anesthesia, ICP control, BP targets, weight-based doses",
  },
});

// M-J12.2 pediatric ophthalmic surgery (read 4 December 2026; file 2255_).
Object.assign(sources, {
  "jaffe6-12.2": {
    id: "jaffe6-12.2",
    title:
      "Anesthesiologist's Manual of Surgical Procedures, 6th ed., chapter 12.2 (Pediatric Ophthalmic Surgery)",
    version:
      "Jaffe, Schmiesing, Golianu; Wolters Kluwer 2020; strabismus surgery, pediatric vitreoretinal surgery, laser photocoagulation, vitrectomy and open globe procedures",
    url: "",
    checked: "2026-12-04",
    scope:
      "Oculocardiac and oculorespiratory reflexes, forced duction testing and succinylcholine, PONV and emergence delirium in children, premature infant apnea, open globe induction and IOP, intraocular gas and N2O, systemic effects of eye drops",
  },
});

// M-J12.3 pediatric otolaryngology (read 4 December 2026; file 2255_).
Object.assign(sources, {
  "jaffe6-12.3": {
    id: "jaffe6-12.3",
    title:
      "Anesthesiologist's Manual of Surgical Procedures, 6th ed., chapter 12.3 (Pediatric Otolaryngology)",
    version:
      "Jaffe, Schmiesing, Golianu; Wolters Kluwer 2020; ear tubes, tonsillectomy, airway endoscopy and foreign bodies, laryngeal surgery, neck masses and abscesses, laryngotracheal reconstruction, choanal atresia, pediatric tracheostomy",
    url: "",
    checked: "2026-12-04",
    scope:
      "URI and surgery timing, laryngospasm treatment, OSA and opioids, shared-airway techniques (spontaneous, jet, apneic, high-flow), laser fire, foreign bodies, obstructing neck masses, subglottic stenosis, weight-based pediatric doses; reversal with neostigmine 0.07 mg/kg and atropine 0.02 mg/kg",
  },
});

// M-J12.4 pediatric cardiovascular surgery (read 4 December 2026; files 2255_ and 2448_).
Object.assign(sources, {
  "jaffe6-12.4": {
    id: "jaffe6-12.4",
    title:
      "Anesthesiologist's Manual of Surgical Procedures, 6th ed., chapter 12.4 (Pediatric Cardiovascular Surgery)",
    version:
      "Jaffe, Schmiesing, Golianu; Wolters Kluwer 2020; ASD, AV canal, VSD, PDA, coarctation, tetralogy of Fallot, TAPVC, TGA, truncus arteriosus, tricuspid atresia and Fontan, DORV, hypoplastic left heart",
    url: "",
    checked: "2026-12-04",
    scope:
      "Shunt physiology and PVR/SVR balance, fast-tracking, CPB and weaning in children, pulmonary hypertension, tet spells, ductal dependence and PGE1, aortic cross-clamping, JET and heart block, weight-based pediatric doses",
  },
});

// M-J12.5 pediatric general surgery (read 4 December 2026; files 2448_ and 2591_).
Object.assign(sources, {
  "jaffe6-12.5": {
    id: "jaffe6-12.5",
    title:
      "Anesthesiologist's Manual of Surgical Procedures, 6th ed., chapter 12.5 (Pediatric General Surgery)",
    version:
      "Jaffe, Schmiesing, Golianu; Wolters Kluwer 2020; neck masses, esophageal foreign bodies and dilation, achalasia, tracheoesophageal fistula, mediastinal masses, neonatal lung resection, empyema, pectus, and the abdominal and neonatal procedures that follow",
    url: "",
    checked: "2026-12-04",
    scope:
      "Pediatric airway risk with neck and mediastinal masses, full-stomach induction, fistula ventilation, one-lung ventilation in infants, regional analgesia in children, weight-based pediatric doses; reversal with sugammadex 2–4 mg/kg, or neostigmine 0.07 mg/kg and glycopyrrolate 0.01 mg/kg once the first twitch has returned",
  },
});

// M-J12.6 pediatric urology (read 4 December 2026; file 2591_).
Object.assign(sources, {
  "jaffe6-12.6": {
    id: "jaffe6-12.6",
    title:
      "Anesthesiologist's Manual of Surgical Procedures, 6th ed., chapter 12.6 (Pediatric Urology)",
    version:
      "Jaffe, Schmiesing, Golianu; Wolters Kluwer 2020; kidney and upper tract, stones, transurethral, open bladder, penile, genital, inguinoscrotal and laparoscopic/robotic procedures",
    url: "",
    checked: "2026-12-04",
    scope:
      "Renal failure and anesthesia in children, caudal and penile blocks with test dosing, latex allergy, CAH steroid cover, dyes, pneumoperitoneum and robot docking in children, weight-based pediatric doses; reversal with neostigmine 0.07 mg/kg and atropine 0.02 mg/kg or glycopyrrolate 0.01 mg/kg",
  },
});

// M-J12.7 pediatric orthopedic surgery (read 4 December 2026; files 2591_ and 2783_).
Object.assign(sources, {
  "jaffe6-12.7": {
    id: "jaffe6-12.7",
    title:
      "Anesthesiologist's Manual of Surgical Procedures, 6th ed., chapter 12.7 (Pediatric Orthopedic Surgery)",
    version:
      "Jaffe, Schmiesing, Golianu; Wolters Kluwer 2020; elbow fractures, bone cysts, torticollis, pollicization, syndactyly, scoliosis fusion, pelvic and hip surgery, and the lower-extremity procedures that follow",
    url: "",
    checked: "2026-12-04",
    scope:
      "Upper-extremity blocks and local anesthetic maximum doses in children, full-stomach trauma, spinal fusion with neuromonitoring and blood conservation, neuromuscular disease, weight-based pediatric doses",
  },
});

// M-J12.8 craniofacial malformations (read 4 December 2026; file 2783_).
Object.assign(sources, {
  "jaffe6-12.8": {
    id: "jaffe6-12.8",
    title:
      "Anesthesiologist's Manual of Surgical Procedures, 6th ed., chapter 12.8 (Surgery for Craniofacial Malformations)",
    version:
      "Jaffe, Schmiesing, Golianu; Wolters Kluwer 2020; craniosynostosis, major secondary craniofacial surgery, cleft lip, palatoplasty, pharyngoplasty, alveolar bone graft, secondary cleft lip and nose surgery, otoplasty and microtia",
    url: "",
    checked: "2026-12-04",
    scope:
      "Syndromic difficult airway, blood loss and antifibrinolytics in infants, VAE and the oculocardiac reflex, ICP control, shared airway with the Dingman gag, throat packs, airway fire, weight-based pediatric doses",
  },
});

// M-J12.9 pediatric transplantation (read 4 December 2026; file 2783_).
Object.assign(sources, {
  "jaffe6-12.9": {
    id: "jaffe6-12.9",
    title:
      "Anesthesiologist's Manual of Surgical Procedures, 6th ed., chapter 12.9 (Pediatric Transplantation)",
    version:
      "Jaffe, Schmiesing, Golianu; Wolters Kluwer 2020; pediatric renal and liver transplantation",
    url: "",
    checked: "2026-12-04",
    scope:
      "Adult-sized kidney reperfusion and volume loading, immunosuppression premedication, liver transplant phases, massive transfusion and hyperkalemia in small children, metabolic liver disease, weight-based pediatric doses",
  },
});

// M-J13.1 non-operating room procedures, adult (read 4 December 2026; files 2783_ and 2958_).
Object.assign(sources, {
  "jaffe6-13.1": {
    id: "jaffe6-13.1",
    title:
      "Anesthesiologist's Manual of Surgical Procedures, 6th ed., chapter 13.1 (Non-Operating Room Procedures: Adult)",
    version:
      "Jaffe, Schmiesing, Golianu; Wolters Kluwer 2020; NORA standards, ECT, interventional neuroradiology, cardioversion, ICD and CRT-D, lead extraction, and the electrophysiology, endoscopy and interventional radiology procedures that follow",
    url: "",
    checked: "2026-12-04",
    scope:
      "ASA out-of-OR standards, radiation safety, ECT physiology and drug interactions, neurointerventional BP and anticoagulation targets, contrast reactions, cardioversion energy and anticoagulation",
  },
});

// M-J13.2 non-operating room procedures, pediatric (read 4 December 2026; files 2958_ and 3086_).
Object.assign(sources, {
  "jaffe6-13.2": {
    id: "jaffe6-13.2",
    title:
      "Anesthesiologist's Manual of Surgical Procedures, 6th ed., chapter 13.2 (Non-Operating Room Procedures: Pediatric)",
    version:
      "Jaffe, Schmiesing, Golianu; Wolters Kluwer 2020; radiation therapy, cardiac catheterization and electrophysiology, oncologic procedures, GI endoscopy, epidermolysis bullosa, CT and MRI, ECMO",
    url: "",
    checked: "2026-12-04",
    scope:
      "Repeated anesthesia for radiation, hemodynamic data and anesthetic choice in congenital heart catheterization and EP, chemotherapy toxicity, shared-airway endoscopy, MRI safety in children, weight-based pediatric doses",
  },
});

// M-J14.0 office-based anesthesia (read 4 December 2026; file 3086_).
Object.assign(sources, {
  "jaffe6-14.0": {
    id: "jaffe6-14.0",
    title:
      "Anesthesiologist's Manual of Surgical Procedures, 6th ed., section 14.0 (Office-Based Anesthesia)",
    version:
      "Jaffe, Schmiesing, Golianu; Wolters Kluwer 2020; regulation, equipment, patient selection, recovery and discharge; facial laser and RF procedures, office dental rehabilitation, dental implants",
    url: "",
    checked: "2026-12-04",
    scope:
      "Office anesthesia standards and discharge criteria, sedation for laser resurfacing and dental implants, GA for pediatric and special-needs dental rehabilitation",
  },
});

// M-J15.0 emergency procedures for the anesthesiologist (read 4 December 2026; file 3086_).
Object.assign(sources, {
  "jaffe6-15.0": {
    id: "jaffe6-15.0",
    title:
      "Anesthesiologist's Manual of Surgical Procedures, 6th ed., section 15.0 (Emergency Procedures for the Anesthesiologist)",
    version:
      "Jaffe, Schmiesing, Golianu; Wolters Kluwer 2020; emergency cricothyrotomy, pericardiocentesis, needle and catheter thoracostomy (with ultrasound), intraosseous access",
    url: "",
    checked: "2026-12-04",
    scope:
      "Step-by-step rescue procedures: surgical airway techniques, tamponade and tension pneumothorax recognition and decompression, lung ultrasound signs, EZ-IO needle selection and confirmation",
  },
});

// M-J1.4 carotid endarterectomy (read 3 December 2026; file 300_).
Object.assign(sources, {
  "jaffe6-1.4": {
    id: "jaffe6-1.4",
    title:
      "Anesthesiologist's Manual of Surgical Procedures, 6th ed., section 1.4 (Carotid Endarterectomy)",
    version:
      "Jaffe, Schmiesing, Golianu; Wolters Kluwer 2020; carotid endarterectomy",
    url: "",
    checked: "2026-12-03",
    scope:
      "Preoperative cardiac and neurologic assessment, regional versus general anesthesia, induction and maintenance doses, blood pressure targets during clamping, heparin and protamine, cerebral perfusion monitoring, emergence blood pressure control, postoperative complications",
  },
});

// M-J1.2 functional neurosurgery (read 3 December 2026; file 180_).
Object.assign(sources, {
  "jaffe6-1.2": {
    id: "jaffe6-1.2",
    title:
      "Anesthesiologist's Manual of Surgical Procedures, 6th ed., section 1.2 (Functional Neurosurgery)",
    version:
      "Jaffe, Schmiesing, Golianu; Wolters Kluwer 2020; deep brain stimulation, MR-guided focused ultrasound and laser ablation, spinal cord and motor cortex stimulators, intrathecal pumps, vagus nerve stimulator, epilepsy surgery, surgery for spasticity, percutaneous trigeminal procedures",
    url: "",
    checked: "2026-12-03",
    scope:
      "Sedation stop times before mapping, blood pressure targets, drugs to avoid in Parkinson disease, thoracic epidural for stimulator placement, bradycardia during vagal lead testing, anesthetics compatible with electrocorticography and EMG, bolus anesthesia for trigeminal procedures",
  },
});

// M-J1.3 spinal neurosurgery (read 3 December 2026; files 180_ and 300_), also used for Chiari decompression (M-J1.1).
Object.assign(sources, {
  "jaffe6-1.3": {
    id: "jaffe6-1.3",
    title:
      "Anesthesiologist's Manual of Surgical Procedures, 6th ed., section 1.3 (Spinal Neurosurgery)",
    version:
      "Jaffe, Schmiesing, Golianu; Wolters Kluwer 2020; anterior and posterior fusion and fixation of the upper (C1–C2) and mid and lower cervical spine, anterior cervicothoracic spine surgery, anterior and posterior thoracic spine surgery, anterior lumbar and lumbosacral spine surgery, posterior lumbar spine surgery and fusion, combined anterior and posterior thoracolumbar instrumentation, the introductory guidelines for spine surgery, and the anesthetic considerations for cervical and thoracolumbar neurosurgical procedures",
    url: "",
    checked: "2026-12-03",
    scope:
      "Airway management with cervical disease, evoked-potential anesthesia, MAP over 80 mm Hg for cord perfusion, prone and sitting positioning, venous air embolism, esophageal and recurrent laryngeal nerve injury, extubation and airway emergencies after cervical surgery, vascular access and transfusion by surgical class, tranexamic acid, fluid limits in the prone position, postoperative visual loss",
  },
});

// M-J7.1 esophageal surgery (read 3 December 2026; files 913_ and 1037_).
Object.assign(sources, {
  "jaffe6-7.1": {
    id: "jaffe6-7.1",
    title:
      "Anesthesiologist's Manual of Surgical Procedures, 6th ed., section 7.1 (Esophageal Surgery)",
    version:
      "Jaffe, Schmiesing, Golianu; Wolters Kluwer 2020; esophagostomy, esophageal diverticulectomy, esophageal perforation, esophagomyotomy, esophagogastric fundoplasty, esophagectomy and colon interposition, and the anesthetic considerations for esophageal surgery",
    url: "",
    checked: "2026-12-03",
    scope:
      "Aspiration prophylaxis, rapid-sequence induction and double-lumen tube exchange, epidural dosing, one-lung ventilation and hypoxemia management, goal-directed fluids, extubation and weaning criteria, postoperative arrhythmias",
  },
});

// M-J7.6 biliary tract surgery (read 3 December 2026; file 1137_).
Object.assign(sources, {
  "jaffe6-7.6": {
    id: "jaffe6-7.6",
    title:
      "Anesthesiologist's Manual of Surgical Procedures, 6th ed., section 7.6 (Biliary Tract Surgery)",
    version:
      "Jaffe, Schmiesing, Golianu; Wolters Kluwer 2020; open cholecystectomy and common bile duct exploration, biliary drainage procedures, excision of bile duct tumor, choledochal cyst excision, and the anesthetic considerations for biliary tract surgery",
    url: "",
    checked: "2026-12-03",
    scope:
      "Obstructive jaundice preparation (vitamin K, bile salts), sphincter of Oddi spasm management, rapid-sequence induction when at risk, fluids, blood loss and outcome figures",
  },
});

// M-J7.4 colorectal surgery (read 3 December 2026; files 1037_ and 1137_).
Object.assign(sources, {
  "jaffe6-7.4": {
    id: "jaffe6-7.4",
    title:
      "Anesthesiologist's Manual of Surgical Procedures, 6th ed., section 7.4 (Colorectal Surgery)",
    version:
      "Jaffe, Schmiesing, Golianu; Wolters Kluwer 2020; ERAS and laparoscopic colorectal surgery, total and restorative proctocolectomy, segmental colectomy, stoma closure and parastomal hernia, rectal prolapse, rectal (transanal, TEM/TAMIS, transsacral) surgery, anal fistula, hemorrhoids, fecal incontinence, and the large bowel and anorectal anesthetic sections",
    url: "",
    checked: "2026-12-03",
    scope:
      "Rapid-sequence induction for obstruction, epidural dosing, fluid rates (5–10 and 3–5 mL/kg/h), steroid cover in IBD, MAC with perianal block, spinal to L1–L2, prone and lithotomy positioning, urinary retention",
  },
});

// M-J7.3 intestinal surgery (read 3 December 2026); 7.2 only for its peptic ulcer section, which 7.3 cites for duodenotomy.
Object.assign(sources, {
  "jaffe6-7.2": {
    id: "jaffe6-7.2",
    title:
      "Anesthesiologist's Manual of Surgical Procedures, 6th ed., section 7.2 (Stomach Surgery)",
    version:
      "Jaffe, Schmiesing, Golianu; Wolters Kluwer 2020; gastric resections, gastric or duodenal perforation, open operations for morbid obesity, gastrostomy (Stamm, Janeway, PEG), and the anesthetic considerations following operations for peptic ulcer disease",
    url: "",
    checked: "2026-12-03",
    scope:
      "Aspiration prophylaxis doses, rapid-sequence induction, thoracic and lumbar epidural dosing, fluids 8–12 mL/kg/h, extubation criteria; bariatric preoperative evaluation, weight-based induction, ventilation and positioning",
  },
});

// M-J7.9 peritoneal surgery (read 3 December 2026); 7.3 only for its shared intestinal and peritoneal section.
Object.assign(sources, {
  "jaffe6-7.9": {
    id: "jaffe6-7.9",
    title:
      "Anesthesiologist's Manual of Surgical Procedures, 6th ed., section 7.9 (Peritoneal Surgery)",
    version:
      "Jaffe, Schmiesing, Golianu; Wolters Kluwer 2020; exploratory or staging laparotomy, splenectomy, excision of intra-abdominal and retroperitoneal tumors, subphrenic abscess drainage, inguinal, femoral and incisional hernia repair, repair of abdominal dehiscence",
    url: "",
    checked: "2026-12-03",
    scope:
      "Chemotherapy toxicity, platelet timing at splenectomy, vaccines, epidural and multimodal analgesia doses, fluid rates, spinal, epidural and local doses for hernia repair, deep extubation, outcome figures",
  },
  "jaffe6-7.3": {
    id: "jaffe6-7.3",
    title:
      "Anesthesiologist's Manual of Surgical Procedures, 6th ed., section 7.3 (Intestinal Surgery)",
    version:
      "Jaffe, Schmiesing, Golianu; Wolters Kluwer 2020; duodenotomy, open appendectomy, Meckel diverticulum, enterostomy and ileostomy, continent ileostomy, small-bowel resection, enterolysis, closure of enteric fistulae, and the shared anesthetic sections (appendectomy and Meckel, ostomy, intestinal and peritoneal procedures)",
    url: "",
    checked: "2026-12-03",
    scope:
      "Aspiration risk and sodium citrate, rapid-sequence induction, epidural lidocaine dosing and opioid load, fluid rate 10–15 mL/kg/h, blood products by laboratory tests, extubation criteria",
  },
});

// M-J7.12 transplantation (read 3 December 2026); 7.5 only for its hepatic-resection section, which 7.12 cites for the liver donor.
Object.assign(sources, {
  "jaffe6-7.12": {
    id: "jaffe6-7.12",
    title:
      "Anesthesiologist's Manual of Surgical Procedures, 6th ed., section 7.12 (Liver/Kidney/Pancreas Transplantation)",
    version:
      "Jaffe, Schmiesing, Golianu; Wolters Kluwer 2020; kidney transplantation, simultaneous pancreas-kidney transplantation, living-donor and transplant nephrectomy, liver transplantation, living-donor liver transplantation, multiorgan procurement",
    url: "",
    checked: "2026-12-03",
    scope:
      "Dialysis targets, hyperkalemia treatment, rapid-sequence induction and relaxant choice, CVP and glucose targets, liver transplant phases, reperfusion preparation, TEG-guided therapy (Table 7.12-3), THAM dosing, donor management goals and drugs",
  },
  "jaffe6-7.5": {
    id: "jaffe6-7.5",
    title:
      "Anesthesiologist's Manual of Surgical Procedures, 6th ed., section 7.5 (Hepatic Surgery)",
    version:
      "Jaffe, Schmiesing, Golianu; Wolters Kluwer 2020; hepatic resection, hepatorrhaphy, and the anesthetic considerations for hepatic procedures",
    url: "",
    checked: "2026-12-03",
    scope:
      "Low versus normal CVP during resection, vascular occlusion, fluids 10–20 mL/kg/h, blood ahead, postoperative liver function and respiratory complications",
  },
});

// M-J7.13 trauma (read 3 December 2026; the section continues into file 1528_).
Object.assign(sources, {
  "jaffe6-7.13": {
    id: "jaffe6-7.13",
    title:
      "Anesthesiologist's Manual of Surgical Procedures, 6th ed., section 7.13 (Trauma Surgery)",
    version:
      "Jaffe, Schmiesing, Golianu; Wolters Kluwer 2020; initial assessment and airway, tube thoracostomy, ED thoracotomy, neck trauma, chest trauma (cardiac, great vessels, lung and airway), abdominal trauma (damage control, liver and spleen, vascular, REBOA), pediatric trauma airway and access",
    url: "",
    checked: "2026-12-03",
    scope:
      "Rapid-sequence induction and drug doses, surgical airway, chest tube thresholds, transfusion ratios, calcium target, inotrope and antiarrhythmic doses, amnesia in shock, extubation criteria, pediatric fluid and blood boluses",
  },
});

// H-24, H-19 (read 2 December 2026, full text via PubMed Central).
Object.assign(sources, {
  "dipietro-2025-peng": {
    id: "dipietro-2025-peng",
    title:
      "Comparing the pericapsular nerve group block and fascia iliaca block for acute pain management in patients with hip fracture: a randomised clinical trial (Di Pietro et al.)",
    version: "Anaesthesia 2025;80(12):1484–1492; PMID 40727959; PMC12614414",
    url: "https://doi.org/10.1111/anae.16695",
    checked: "2026-12-02",
    scope:
      "PENG technique (curvilinear probe at the inguinal ligament, needle to the iliopubic eminence under the psoas tendon, 20 mL); superior first-hour analgesia over infrainguinal fascia iliaca; no reliable cutaneous sensory change",
  },
  "dsouza-2021-ipack": {
    id: "dsouza-2021-ipack",
    title:
      "Ultrasound-guided local anesthetic infiltration between the popliteal artery and the capsule of the posterior knee (IPACK) block for primary total knee arthroplasty: a systematic review of randomized controlled trials (D'Souza et al.)",
    version: "Local Reg Anesth 2021;14:85–98; PMID 34012290; PMC8126972",
    url: "https://doi.org/10.2147/LRA.S303827",
    checked: "2026-12-02",
    scope:
      "iPACK target, proximal and distal sites, 20–25 mL; 8 RCTs: similar opioid use, mixed pain scores, no difference in gait or complications",
  },
});

// H-34 (read 2 December 2026).
Object.assign(sources, {
  "barash9-ch36": {
    id: "barash9-ch36",
    title:
      "Barash, Cullen, and Stoelting's Clinical Anesthesia, 9th ed., chapter 36 (Peripheral Nerve Blockade)",
    version:
      "Cullen et al.; Wolters Kluwer 2024; ch 36, preparation, monitoring, premedication, documentation, nerve stimulation and ultrasound basics",
    url: "",
    checked: "2026-12-02",
    scope:
      "Emergency drugs including lipid emulsion with laminated LAST guidelines; ECG, NIBP, pulse oximetry and end-tidal CO2 when sedated; 30 minutes of observation for systemic toxicity; preblock checklist, consent and documentation; limb protection",
  },
});

// G-04 (read 2 December 2026).
Object.assign(sources, {
  "barash9-ch28": {
    id: "barash9-ch28",
    title:
      "Barash, Cullen, and Stoelting's Clinical Anesthesia, 9th ed., chapter 28 (Airway Management)",
    version:
      "Cullen et al.; Wolters Kluwer 2024; ch 28, direct laryngoscopy and tracheal intubation",
    url: "",
    checked: "2026-12-02",
    scope:
      "Cuff at least 2 cm past the glottis; about 21 cm (women) and 23 cm (men) at the teeth; 7–7.5 mm ID (women), 7.5–8 mm ID (men)",
  },
  "mm7-ch19": {
    id: "mm7-ch19",
    title:
      "Morgan & Mikhail's Clinical Anesthesiology, 7th ed., chapter 19 (Airway Management)",
    version:
      "Butterworth, Mackey, Wasnick; McGraw Hill 2022; ch 19, Table 19–3 (laryngeal mask sizes and cuff volumes) and Table 19–5 (oral tracheal tube size guidelines)",
    url: "",
    checked: "2026-12-12",
    scope:
      "Adult female 7.0–7.5 mm ID, adult male 7.5–9.0 mm ID; cut length 24 cm; laryngeal mask sizes 1–5 by weight with cuff volumes; Guedel 3–5 oral airway lengths; nasal airway length; routine airway equipment list",
  },
});

// G-19 (read 2 December 2026, full text via PubMed Central).
Object.assign(sources, {
  "vandenberk-2016-qtc": {
    id: "vandenberk-2016-qtc",
    title:
      "Which QT correction formulae to use for QT monitoring? (Vandenberk et al.)",
    version: "J Am Heart Assoc 2016;5(6):e003264; PMID 27317349; PMC4937268",
    url: "https://doi.org/10.1161/JAHA.116.003264",
    checked: "2026-12-02",
    scope:
      "Bazett, Fridericia, Framingham, Hodges and Rautaharju formulae; Fridericia and Framingham best rate correction; clinical standards 450 ms (men) and 470 ms (women)",
  },
});

// G-30 (read 2 December 2026).
Object.assign(sources, {
  "millers-basics8-ch49": {
    id: "millers-basics8-ch49",
    title:
      "Miller's Basics of Anesthesia, 8th ed., chapter 49 (Anesthesia and Environmental Health)",
    version:
      "Pardo (ed.); Elsevier 2023; ch 49, Table 49.2 (atmospheric lifetime, GWP100 and driving equivalent of inhaled agents), Table 49.3 and Box 49.1 (low fresh gas flow)",
    url: "",
    checked: "2026-12-02",
    scope:
      "Driving miles per hour at 0.5–5 L/min for N₂O, sevoflurane, desflurane, isoflurane; 400 g CO₂ per mile; low flow < 1 L/min, minimal < 0.5 L/min; maintenance O₂ flow from 5 mL/kg/min",
  },
});

// G-29, G-28b (read 1 December 2026).
Object.assign(sources, {
  "canet-ariscat": {
    id: "canet-ariscat",
    title:
      "Canet et al. • Prediction of postoperative pulmonary complications in a population-based surgical cohort (ARISCAT)",
    version: "Anesthesiology 2010;113(6):1338–1350. PMID 21045639",
    url: "https://doi.org/10.1097/ALN.0b013e3181fc6e0a",
    checked: "2026-12-12",
    scope:
      "The seven ARISCAT factors and the derivation cohort (abstract; the full text was not reachable from this environment)",
  },
  "gupta-2020-ppc": {
    id: "gupta-2020-ppc",
    title:
      "Gupta et al. • Perioperative risk factors for pulmonary complications after non-cardiac surgery",
    version:
      "J Anaesthesiol Clin Pharmacol 2020;36(1):88–93. PMID 32174665, PMC7047701",
    url: "https://doi.org/10.4103/joacp.JOACP_54_19",
    checked: "2026-12-12",
    scope: "Table 1: the ARISCAT points for every factor level",
  },
  "chikkala-2025-ariscat": {
    id: "chikkala-2025-ariscat",
    title:
      "Chikkala et al. • Validation of the ARISCAT score after laparotomy in an Indian population",
    version: "Cureus 2025;17(9):e92743. PMID 41122551, PMC12535847",
    url: "https://doi.org/10.7759/cureus.92743",
    checked: "2026-12-12",
    scope:
      "Table 1: SpO₂ points and the risk bands (low < 26, intermediate 26–44, high ≥ 45); AUC 0.567 in 501 laparotomies",
  },
  "millers-basics8-ch13": {
    id: "millers-basics8-ch13",
    title:
      "Miller's Basics of Anesthesia, 8th ed., chapter 13 (Preoperative Evaluation)",
    version:
      "Pardo (ed.); Elsevier 2023; ch 13, Table 13.4 (Duke Activity Status Index, from Hlatky et al., Am J Cardiol 1989;64:651–654) and Table 13.10 (PERISCOPE score, from Canet et al., Eur J Anaesthesiol 2015;32:458–470)",
    url: "",
    checked: "2026-12-01",
    scope:
      "DASI weights (0–58.2) and the METS-study threshold of 34; PERISCOPE points and low, intermediate and high bands for postoperative respiratory failure",
  },
  "barash9-ch23-mets": {
    id: "barash9-ch23-mets",
    title:
      "Barash, Cullen, and Stoelting's Clinical Anesthesia, 9th ed., chapter 23, Table 23-8 (Estimated Energy Requirement for Various Activities)",
    version:
      "Cullen et al.; Wolters Kluwer 2024; adapted from the DASI and AHA exercise standards",
    url: "",
    checked: "2026-12-01",
    scope: "Activities needing about 1, 4 and more than 10 METs",
  },
});

// G-34 (read 1 December 2026).
Object.assign(sources, {
  "barash9-ch55": {
    id: "barash9-ch55",
    title:
      "Barash, Cullen, and Stoelting's Clinical Anesthesia, 9th ed., chapter 55 (Acute Pain Management)",
    version:
      "Cullen et al.; Wolters Kluwer 2024; ch 55, Table 55-12 (Opioid Equianalgesic Dosing), Table 55-15 (morphine to methadone), the opioid-dependent patient section and Table 55-7 (intraoperative multimodal analgesia; read 24 Dec 2026)",
    url: "",
    checked: "2026-12-01",
    scope:
      "Equianalgesic doses to morphine 10 mg IV = 30 mg oral; methadone ratio variable; new opioid at less than 50% of the calculated equianalgesic dose; intraoperative IV lidocaine 0.5–1.5 mg/kg then 1–1.5 mg/kg/h, opioid sparing",
  },
  "cdc-opioid-2022": {
    id: "cdc-opioid-2022",
    title:
      "CDC Clinical Practice Guideline for Prescribing Opioids for Pain — United States, 2022",
    version:
      "Dowell et al.; MMWR Recomm Rep 2022;71(3):1–95; Table (morphine milligram equivalents); PMC9639433",
    url: "https://doi.org/10.15585/mmwr.rr7103a1",
    checked: "2026-12-01",
    scope:
      "MME conversion factors: codeine 0.15, transdermal fentanyl 2.4 per mcg/h, hydrocodone 1, hydromorphone 5, methadone 4.7, morphine 1, oxycodone 1.5, oxymorphone 3, tapentadol 0.4, tramadol 0.2; not for choosing a new opioid's dose without a reduction",
  },
});

// G-27a, V-calc Apfel PONV (read 1 December 2026).
Object.assign(sources, {
  ponv5: {
    id: "ponv5",
    title:
      "Fifth Consensus Guidelines for the Management of Postoperative Nausea and Vomiting (Gan et al.)",
    version:
      "American Society for Enhanced Recovery and Perioperative Medicine; Anesth Analg 2026;143:497–513 (PMID 41237407); full report, Appendix 1, Guidelines 1–3",
    url: "https://doi.org/10.1213/ANE.0000000000007816",
    checked: "2026-12-01",
    scope:
      "Apfel factors and risks 10, 20, 40, 60, 80%; low 0, medium 1–2, high 3 or more factors; two prophylactic interventions in adults at any risk; reduce baseline risk; a third or fourth agent needs more research",
  },
});

// G-35 (read 3 December 2026).
sources["mm7-ch52"] = {
  id: "mm7-ch52",
  title:
    "Morgan & Mikhail's Clinical Anesthesiology, 7th ed., chapter 52 (Thermoregulation, Hypothermia, & Malignant Hyperthermia)",
  version:
    "Butterworth, Mackey, Wasnick; McGraw Hill 2022; ch 52, dantrolene therapy and Table 52–5",
  url: "",
  checked: "2026-12-03",
  scope:
    "Dantrolene 2.5 mg/kg IV, repeated; 20 mg vials in 60 mL sterile water, or 250 mg in 5 mL",
};

// G-37 (read 3 December 2026).
sources["mm7-ch31"] = {
  id: "mm7-ch31",
  title:
    "Morgan & Mikhail's Clinical Anesthesiology, 7th ed., chapter 31 (Anesthesia for Patients with Kidney Disease)",
  version:
    "Butterworth, Mackey, Wasnick; McGraw Hill 2022; ch 31, serum creatinine and creatinine clearance",
  url: "",
  checked: "2026-12-03",
  scope:
    "CrCl = (140 − age) × lean body weight / (72 × plasma creatinine), × 0.85 for women; limits of creatinine-based estimates",
};

// G-33 (read 3 December 2026).
sources["mm7-ch42"] = {
  id: "mm7-ch42",
  title:
    "Morgan & Mikhail's Clinical Anesthesiology, 7th ed., chapter 42 (Pediatric Anesthesia)",
  version:
    "Butterworth, Mackey, Wasnick; McGraw Hill 2022; ch 42, tube formula, Table 42–3 (drug dosages), Table 42–6 (airway equipment)",
  url: "",
  checked: "2026-12-03",
  scope:
    "Pediatric tube size and depth, airway equipment by age group, per-kg drug doses; inhalation induction and laryngospasm, recent URI, succinylcholine and rocuronium, emergence delirium, caudal, TAP and spinal blocks, postanesthetic apnea in premature infants (read 8 Dec 2026)",
};

// G-16 (read 1 December 2026: both papers via their PubMed abstracts; M&M 7e ch 57-58 text).
Object.assign(sources, {
  "amato-dp": {
    id: "amato-dp",
    title: "Amato et al. • Driving pressure and survival in ARDS",
    version: "N Engl J Med 2015;372:747–755. PMID 25693014",
    url: "https://doi.org/10.1056/NEJMsa1410639",
    checked: "2026-12-01",
    scope:
      "ΔP = VT / respiratory-system compliance (plateau − PEEP); individual data from 3562 ARDS patients in nine trials; ΔP was the ventilation variable most strongly associated with survival. Observational; no threshold set",
  },
  "mm7-ch58": {
    id: "mm7-ch58",
    title:
      "Morgan & Mikhail's Clinical Anesthesiology, 7th ed., chapters 57–58 (Critical Care; Inhalation Therapy & Mechanical Ventilation)",
    version:
      "Butterworth, Mackey, Wasnick; McGraw Hill 2022; ch 57 ARDS treatment and ch 58 key concepts",
    url: "",
    checked: "2026-12-01",
    scope:
      "In ARDS, VT 6 mL/kg with plateau pressure under 30 cm H2O was associated with lower mortality than 12 mL/kg; avoid plateau over 30 cm H2O",
  },
});

// G-40 (read 1 December 2026: Chestnut 6e ch 23 Tables 23.2, 23.5–23.7 and ch 26 Tables 26.6–26.7 with the text on
// dose and height; M&M 7e ch 45 Table 45–2).
Object.assign(sources, {
  "chestnut6-ch23": {
    id: "chestnut6-ch23",
    title:
      "Chestnut's Obstetric Anesthesia: Principles and Practice, 6th ed., chapter 23 (Epidural and Spinal Analgesia/Anesthesia for Labor and Vaginal Delivery)",
    version:
      "Elsevier 2020; ch 23, Tables 23.2, 23.5, 23.6 and 23.7; epidural test dose section",
    url: "",
    checked: "2026-12-01",
    scope:
      "Initiation doses for epidural and spinal labor analgesia; maintenance solutions and rates; PCEA and PIEB example settings",
  },
  "chestnut6-ch26": {
    id: "chestnut6-ch26",
    title:
      "Chestnut's Obstetric Anesthesia: Principles and Practice, 6th ed., chapter 26 (Anesthesia for Cesarean Delivery)",
    version:
      "Elsevier 2020; ch 26, Tables 26.6 and 26.7; spinal bupivacaine dose and patient height",
    url: "",
    checked: "2026-12-01",
    scope:
      "Spinal and epidural drug dose ranges and durations for cesarean delivery; for 12–15 mg hyperbaric bupivacaine, age, height, weight, body mass and vertebral column length did not affect block spread",
  },
  "chestnut6-ch26-prep": {
    id: "chestnut6-ch26-prep",
    title:
      "Chestnut's Obstetric Anesthesia: Principles and Practice, 6th ed., chapter 26 (Anesthesia for Cesarean Delivery): preparation and general anesthesia",
    version:
      "Elsevier 2020; ch 26, Box 26.7 (steps for general anesthesia), Table 26.7 (epidural drugs), sections on aspiration prophylaxis, antibiotic prophylaxis, positioning, sensory level, hemorrhage preparation and hypothermia",
    url: "",
    checked: "2026-12-06",
    scope:
      "Cesarean preparation: aspiration and antibiotic prophylaxis, left uterine displacement, T4 level and how it is tested, blood bank preparation, warming; rapid-sequence induction and maintenance before and after delivery",
  },
  "chestnut6-ch37": {
    id: "chestnut6-ch37",
    title:
      "Chestnut's Obstetric Anesthesia: Principles and Practice, 6th ed., chapter 37 (Antepartum and Postpartum Hemorrhage)",
    version:
      "Elsevier 2020; ch 37, Box 37.4 (postpartum oxytocin protocol), uterotonic agents, tranexamic acid, hemorrhage bundle",
    url: "",
    checked: "2026-12-06",
    scope:
      "Oxytocin infusion rates with and without labor oxytocin exposure; methylergonovine and carboprost doses and cautions; tranexamic acid dose limits; quantitative blood loss",
  },
  "barash9-ch44": {
    id: "barash9-ch44",
    title:
      "Barash, Cullen, and Stoelting's Clinical Anesthesia, 9th ed., chapter 44 (Anesthesia for Laparoscopic and Robotic Surgeries)",
    version:
      "Wolters Kluwer 2024; ch 44, Tables 44-6 and 44-7, sections on insufflation pressure, vagal response, capnothorax, venous CO₂ embolism, positioning and gastric decompression",
    url: "",
    checked: "2026-12-07",
    scope:
      "Pneumoperitoneum physiology and limits (12–15 mm Hg), orogastric decompression before trocars, bradycardia on insufflation, endobronchial migration, capnothorax and CO₂ embolism recognition and treatment, positioning injuries; robotic surgery access and undocking, steep Trendelenburg compliance and intraocular pressure, ventilation modes and PEEP, subcutaneous emphysema (read 8 Dec 2026); nitrous oxide in laparoscopy, transversus abdominis plane block and neuraxial analgesia, PONV risk (read 8 Dec 2026, 90th run)",
  },
  "hadzic2-ch33e": {
    id: "hadzic2-ch33e",
    title:
      "Hadzic's Textbook of Regional Anesthesia and Acute Pain Management, 2nd ed., chapter 33E (Ultrasound-Guided Saphenous (Subsartorius/Adductor Canal) Nerve Block)",
    version: "McGraw-Hill Education 2017; ch 33E (book pp 615–619)",
    url: "",
    checked: "2026-12-07",
    scope:
      "Indications including knee arthroplasty analgesia, transducer position, spread deep to sartorius lateral to the femoral artery, 5–10 mL for a saphenous block, larger proximal volumes for knee arthroplasty and the risk of partial quadriceps weakness",
  },
  "hadzic2-ch33b": {
    id: "hadzic2-ch33b",
    title:
      "Hadzic's Textbook of Regional Anesthesia and Acute Pain Management, 2nd ed., chapter 33B (Ultrasound-Guided Fascia Iliaca Block)",
    version: "McGraw-Hill Education 2017; ch 33B (book pp 602–606)",
    url: "",
    checked: "2026-12-08",
    scope:
      "Indications including analgesia after hip and knee procedures, transducer position lateral to the femoral artery, spread under the fascia iliaca, 20–40 mL in adults (30–40 mL in the tips), femoral nerve always and lateral femoral cutaneous nerve usually blocked, obturator nerve not blocked, suprainguinal approach without published data",
  },
  "mm7-ch25": {
    id: "mm7-ch25",
    title:
      "Morgan & Mikhail's Clinical Anesthesiology, 7th ed., chapter 25 (Anesthesia for Thoracic Surgery)",
    version:
      "Butterworth, Mackey, Wasnick; McGraw Hill 2022; ch 25: lung separation, intraoperative and postoperative management of lung resection, one-lung ventilation, VATS",
    url: "",
    checked: "2026-12-08",
    scope:
      "Preoperative assessment for thoracic surgery, airway equipment, venous access and monitoring, induction, lateral decubitus positioning, double-lumen tube placement and checks, bronchial blockers, protective one-lung ventilation, management of hypoxemia, VATS, extubation and tube exchange, postoperative bleeding and arrhythmias, analgesia",
  },
  "mm7-ch27": {
    id: "mm7-ch27",
    title:
      "Morgan & Mikhail's Clinical Anesthesiology, 7th ed., chapter 27 (Anesthesia for Neurosurgery)",
    version:
      "Butterworth, Mackey, Wasnick; McGraw Hill 2022; ch 27: intracranial hypertension, craniotomy for mass lesions, posterior fossa surgery, venous air embolism, stereotactic surgery",
    url: "",
    checked: "2026-12-08",
    scope:
      "Preoperative signs of raised ICP, no sedative premedication, arterial transducer at the head, ABG-guided ventilation, induction without ICP rise, succinylcholine for rapid sequence, vasodilators avoided until the dura is open, head up 15–30°, normocarbia and lung-protective ventilation, glucose-free fluids, mannitol 0.25–1 g/kg and osmolality 300–315 mOsm/L, emergence and delayed awakening, obstructive hydrocephalus, brainstem injury, venous air embolism detection and treatment",
  },
  "mm7-ch38": {
    id: "mm7-ch38",
    title:
      "Morgan & Mikhail's Clinical Anesthesiology, 7th ed., chapter 38 (Anesthesia for Orthopedic Surgery)",
    version:
      "Butterworth, Mackey, Wasnick; McGraw Hill 2022; ch 38 (Mariano and Leng): bone cement, thromboembolism, neuraxial anesthesia and anticoagulation, fracture of the proximal femur",
    url: "",
    checked: "2026-12-08",
    scope:
      "Bone cement implantation syndrome and its prevention, fat embolism within 72 h, DVT and PE risk, ASRA 4th edition neuraxial timing with heparin, LMWH and warfarin, hip fracture mortality, occult blood loss by fracture site, preoperative hypoxia, regional versus general anesthesia trials, hypobaric or isobaric spinal positioning, fascia iliaca catheter; shoulder surgery: beach chair cerebral perfusion, arm cuff, arterial transducer at the ear, interscalene and distal blocks, no intra-articular bupivacaine infusion (read 8 Dec 2026)",
  },
  "hadzic2-ch39": {
    id: "hadzic2-ch39",
    title:
      "Hadzic's Textbook of Regional Anesthesia and Acute Pain Management, 2nd ed., chapter 39 (Lumbar Paravertebral Sonography and Considerations for Ultrasound-Guided Lumbar Plexus Block)",
    version: "McGraw-Hill Education 2017; ch 39 (book pp 721–739)",
    url: "",
    checked: "2026-12-08",
    scope:
      "Lumbar plexus (psoas compartment) block covers the femoral, lateral femoral cutaneous and obturator nerves, used for hip surgery; deep block with renal and vascular injury and epidural spread reported",
  },
  "mm7-ch41": {
    id: "mm7-ch41",
    title:
      "Morgan & Mikhail's Clinical Anesthesiology, 7th ed., chapter 41 (Obstetric Anesthesia)",
    version: "McGraw Hill 2022; ch 41, anesthesia for cesarean section",
    url: "",
    checked: "2026-12-06",
    scope:
      "Aspiration prophylaxis before cesarean, T4 requirement for neuraxial anesthesia, hypotension definition and phenylephrine bolus range; case discussion on appendicitis in pregnancy (fetal effects, technique, fetal heart rate and uterine monitoring from 24 weeks; read 8 Dec 2026)",
  },
  "mm7-ch45": {
    id: "mm7-ch45",
    title:
      "Morgan & Mikhail's Clinical Anesthesiology, 7th ed., chapter 45 (Spinal, Epidural, & Caudal Blocks)",
    version:
      "Butterworth, Mackey, Wasnick; McGraw Hill 2022; ch 45, Table 45–2; anatomy, surface anatomy, positioning and approaches (read 2 December 2026)",
    url: "",
    checked: "2026-12-01",
    scope:
      "Factors affecting spinal spread: baricity, position, dose and site most important; age, height, volume and pregnancy among the others; vertebral and meningeal anatomy, cord and dural sac levels, landmarks, midline and paramedian approaches; indications include lumbar spinal surgery under spinal anesthesia; complications: bradycardia and cardiac arrest after spinal anesthesia, urinary retention from S2–S4 block and epidural opioids (Drive file 1579_, read 8 Dec 2026)",
  },
});

// M-04 (read 5 December 2026).
sources["mm7-ch22"] = {
  id: "mm7-ch22",
  title:
    "Morgan & Mikhail's Clinical Anesthesiology, 7th ed., chapter 22 (Anesthesia for Cardiovascular Surgery)",
  version:
    "Butterworth, Mackey, Wasnick; McGraw Hill 2022; ch 22, Anesthetic Management of Cardiac Surgery, adult patients (preinduction to postoperative period, off-pump CABG); Anesthesia for Carotid Artery Surgery (read 8 Dec 2026)",
  url: "",
  checked: "2026-12-05",
  scope:
    "Preparation, access, monitoring, induction, anticoagulation, antifibrinolytics, cannulation, bypass flow and pressure, rewarming, separation criteria, weaning, protamine, bleeding, transport; carotid surgery: blood pressure, CO2, heparin, cerebral monitoring and shunting, cervical plexus block, emergence",
};
sources["barash9-ch39"] = {
  id: "barash9-ch39",
  title:
    "Barash, Cullen, and Stoelting's Clinical Anesthesia, 9th ed., chapter 39 (Anesthesia for Cardiac Surgery)",
  version:
    "Cullen et al.; Wolters Kluwer 2024; ch 39, CABG intraoperative management, Tables 39-16 to 39-20, A–H separation checklist",
  url: "",
  checked: "2026-12-05",
  scope:
    "Room preparation, preinduction to bypass, monitoring on bypass, rewarming and de-airing limits, separation checklist, protamine and post-bypass steps",
};

// Phase V, V-drug induction and sedation agents (read 5 December 2026).
sources["mm7-ch9"] = {
  id: "mm7-ch9",
  title:
    "Morgan & Mikhail's Clinical Anesthesiology, 7th ed., chapter 9 (Intravenous Anesthetics)",
  version:
    "Butterworth, Mackey, Wasnick; McGraw Hill 2022; ch 9, Tables 9–2 (benzodiazepines) and 9–3 (ketamine, etomidate, propofol, dexmedetomidine)",
  url: "",
  checked: "2026-12-05",
  scope:
    "Mechanism, kinetics, organ effects, interactions and doses of benzodiazepines, ketamine, etomidate, propofol and dexmedetomidine",
};
sources["barash9-ch19"] = {
  id: "barash9-ch19",
  title:
    "Barash, Cullen, and Stoelting's Clinical Anesthesia, 9th ed., chapter 19 (Intravenous Anesthetics)",
  version: "Cullen et al.; Wolters Kluwer 2024; ch 19, Tables 19-2 to 19-10",
  url: "",
  checked: "2026-12-05",
  scope:
    "Propofol, etomidate, ketamine, dexmedetomidine and benzodiazepine pharmacology, clinical uses and doses",
};
sources["mm7-ch10"] = {
  id: "mm7-ch10",
  title:
    "Morgan & Mikhail's Clinical Anesthesiology, 7th ed., chapter 10 (Analgesic Agents)",
  version:
    "Butterworth, Mackey, Wasnick; McGraw Hill 2022; ch 10, opioids, Pharmacokinetics (Absorption) and Table 10–3 (uses and doses of common opioids); read 5 and 24 Dec 2026",
  url: "",
  checked: "2026-12-24",
  scope: "Opioid mechanisms, kinetics, organ effects, interactions and doses; intrathecal, in the text and not in the table: morphine 0.1–0.5 mg and hydromorphone 0.05–0.2 mg for 12–18 h, fentanyl 10–25 mcg with local anesthetic",
};
sources["barash9-ch20"] = {
  id: "barash9-ch20",
  title:
    "Barash, Cullen, and Stoelting's Clinical Anesthesia, 9th ed., chapter 20 (Opioids)",
  version:
    "Cullen et al.; Wolters Kluwer 2024; ch 20, metabolism and clinical use of morphine, fentanyl, sufentanil, remifentanil, alfentanil and methadone",
  url: "",
  checked: "2026-12-05",
  scope: "Opioid metabolism, potency, dosing strategies and adverse effects",
};
sources["mm7-ch11"] = {
  id: "mm7-ch11",
  title:
    "Morgan & Mikhail's Clinical Anesthesiology, 7th ed., chapter 11 (Neuromuscular Blocking Agents)",
  version:
    "Butterworth, Mackey, Wasnick; McGraw Hill 2022; ch 11, Tables 11–5 and 11–6 (clinical characteristics of muscle relaxants)",
  url: "",
  checked: "2026-12-05",
  scope:
    "Succinylcholine and nondepolarizing relaxants: doses, onset, duration, clearance and side effects",
};
sources["mm7-ch12"] = {
  id: "mm7-ch12",
  title:
    "Morgan & Mikhail's Clinical Anesthesiology, 7th ed., chapter 12 (Cholinesterase Inhibitors & Other Pharmacological Antagonists to Neuromuscular Blocking Agents)",
  version:
    "Butterworth, Mackey, Wasnick; McGraw Hill 2022; ch 12, Table 12–3; sugammadex; glycopyrrolate pairing read 24 Dec 2026",
  url: "",
  checked: "2026-12-24",
  scope:
    "Neostigmine and other cholinesterase inhibitors, anticholinergic pairing (per 1 mg of neostigmine, glycopyrrolate 0.2 mg or atropine 0.4 mg; glycopyrrolate 0.05 mg per 1 mg of pyridostigmine), sugammadex",
};
sources["barash9-ch21"] = {
  id: "barash9-ch21",
  title:
    "Barash, Cullen, and Stoelting's Clinical Anesthesia, 9th ed., chapter 21 (Neuromuscular Blocking Agents)",
  version:
    "Cullen et al.; Wolters Kluwer 2024; ch 21, key points, succinylcholine, reversal by depth of block (Table 21-8), sugammadex; glycopyrrolate pairing read 24 Dec 2026",
  url: "",
  checked: "2026-12-24",
  scope:
    "Succinylcholine use and risks; neostigmine and sugammadex dosing by depth of block; glycopyrrolate 0.2 mg per 1 mg of neostigmine; residual paralysis and quantitative monitoring",
};
// J-K33 (read 11 December 2026 via Barash 9e ch 21, which summarizes these guidelines; metadata confirmed on PubMed).
sources["asa-nmb-2023"] = {
  id: "asa-nmb-2023",
  title:
    "2023 American Society of Anesthesiologists practice guidelines for monitoring and antagonism of neuromuscular blockade (Thilen et al.)",
  version:
    "Anesthesiology 2023;138(1):13–41. Report of the ASA Task Force on Neuromuscular Blockade. doi 10.1097/ALN.0000000000004379",
  url: "https://doi.org/10.1097/ALN.0000000000004379",
  checked: "2026-12-12",
  scope:
    "Quantitative monitoring at the adductor pollicis; train-of-four ratio at least 0.9 before extubation; sugammadex for deep, moderate and shallow block; neostigmine only at minimal depth. As summarized in Barash 9e ch 21; the full guideline host was not reachable from this environment",
};
sources["esaic-nmb-2023"] = {
  id: "esaic-nmb-2023",
  title:
    "Peri-operative management of neuromuscular blockade: a guideline from the European Society of Anaesthesiology and Intensive Care (Fuchs-Buder et al.)",
  version:
    "Eur J Anaesthesiol 2023;40(2):82–94. doi 10.1097/EJA.0000000000001769",
  url: "https://doi.org/10.1097/EJA.0000000000001769",
  checked: "2026-12-12",
  scope:
    "Ulnar-nerve quantitative monitoring at the adductor pollicis to exclude residual paralysis; sugammadex for deep, moderate and shallow aminosteroid block; start neostigmine only after spontaneous recovery past a train-of-four ratio of 0.2 and monitor to more than 0.9. Metadata confirmed on PubMed",
};
// J-K30 (read 11 December 2026): DAS 2015 read in full from PMC; ASA 2022 metadata confirmed on PubMed.
sources["das-2015"] = {
  id: "das-2015",
  title:
    "Difficult Airway Society 2015 guidelines for management of unanticipated difficult intubation in adults (Frerk et al.)",
  version:
    "Br J Anaesth 2015;115(6):827–848. doi 10.1093/bja/aev371; full text PMC4650961",
  url: "https://doi.org/10.1093/bja/aev371",
  checked: "2026-12-12",
  scope:
    "Plans A–D: at most 3 + 1 laryngoscopy attempts, at most three supraglottic airway insertions, a final face-mask attempt, then front-of-neck access when oxygenation fails; preoxygenation, apneic oxygenation and full neuromuscular block. DAS publishes later algorithm updates on its site (the das source)",
};
sources["asa-airway-2022"] = {
  id: "asa-airway-2022",
  title:
    "2022 American Society of Anesthesiologists Practice Guidelines for Management of the Difficult Airway (Apfelbaum et al.)",
  version: "Anesthesiology 2022;136(1):31–81. doi 10.1097/ALN.0000000000004002",
  url: "https://doi.org/10.1097/ALN.0000000000004002",
  checked: "2026-12-12",
  scope:
    "Cited here only for its advice, as quoted in Barash 9e ch 28, that a videolaryngoscope be available as a first-attempt or rescue device for every intubation; the full guideline was not reachable from this environment",
};
// J-K35a: the antiemetic drug-library entries cite this consensus guideline (metadata confirmed on PubMed).
sources["ponv-2020"] = {
  id: "ponv-2020",
  title:
    "Fourth Consensus Guidelines for the Management of Postoperative Nausea and Vomiting (Gan et al.)",
  version:
    "Anesth Analg 2020;131(2):411–448. American Society of Enhanced Recovery and Society for Ambulatory Anesthesia. doi 10.1213/ANE.0000000000004833",
  url: "https://doi.org/10.1213/ANE.0000000000004833",
  checked: "2026-12-12",
  scope:
    "Adult and pediatric PONV risk, prophylaxis and rescue; first-line agent doses and timing (5-HT3 antagonists, dexamethasone, droperidol, NK1 antagonists) and multimodal combinations. Dosing reconciliation only, not complete prescribing information",
};
sources["mm7-ch14"] = {
  id: "mm7-ch14",
  title:
    "Morgan & Mikhail's Clinical Anesthesiology, 7th ed., chapter 14 (Adrenergic Agonists & Antagonists)",
  version:
    "Butterworth, Mackey, Wasnick; McGraw Hill 2022; ch 14, phenylephrine, epinephrine, ephedrine, norepinephrine, dopamine, dobutamine, milrinone",
  url: "",
  checked: "2026-12-05",
  scope:
    "Receptor actions, doses, preparations and clinical use of vasopressors and inotropes",
};
sources["barash9-ch13"] = {
  id: "barash9-ch13",
  title:
    "Barash, Cullen, and Stoelting's Clinical Anesthesia, 9th ed., chapter 13 (Autonomic and Cardiovascular Pharmacology)",
  version:
    "Cullen et al.; Wolters Kluwer 2024; ch 13, catecholamines, sympathomimetics, phosphodiesterase inhibitors, vasopressin",
  url: "",
  checked: "2026-12-05",
  scope:
    "Epinephrine, norepinephrine, dobutamine, ephedrine, phenylephrine, milrinone and vasopressin pharmacology and use",
};
sources["mm7-ch15"] = {
  id: "mm7-ch15",
  title:
    "Morgan & Mikhail's Clinical Anesthesiology, 7th ed., chapter 15 (Hypotensive Agents)",
  version:
    "Butterworth, Mackey, Wasnick; McGraw Hill 2022; ch 15, nitroprusside, nitroglycerin, hydralazine, fenoldopam, calcium channel blockers",
  url: "",
  checked: "2026-12-05",
  scope:
    "Mechanisms, doses, toxicity and organ effects of intravenous antihypertensives",
};
sources["stoelting6-ch21"] = {
  id: "stoelting6-ch21",
  title:
    "Stoelting's Pharmacology & Physiology in Anesthetic Practice, 6th ed., chapter 21 (Antiarrhythmic Drugs)",
  version:
    "Flood, Rathmell, Urman; Wolters Kluwer 2022; ch 21, lidocaine, β-blockers, amiodarone, adenosine",
  url: "",
  checked: "2026-12-05",
  scope: "Antiarrhythmic classes, doses, kinetics and toxicity",
};
sources["mm7-ch13"] = {
  id: "mm7-ch13",
  title:
    "Morgan & Mikhail's Clinical Anesthesiology, 7th ed., chapter 13 (Anticholinergic Drugs)",
  version:
    "Butterworth, Mackey, Wasnick; McGraw Hill 2022; ch 13, atropine, scopolamine, glycopyrrolate; glycopyrrolate and ipratropium read 24 Dec 2026",
  url: "",
  checked: "2026-12-24",
  scope: "Anticholinergic pharmacology, doses and cautions; ipratropium 0.5 mg in 2.5 mL nebulized for acute bronchospasm in COPD; glycopyrrolate 0.005–0.01 mg/kg as premedication, up to 0.2–0.3 mg in adults, lasting 2–4 h IV",
};
sources["mm7-ch8"] = {
  id: "mm7-ch8",
  title:
    "Morgan & Mikhail's Clinical Anesthesiology, 7th ed., chapter 8 (Inhalation Anesthetics)",
  version:
    "Butterworth, Mackey, Wasnick; McGraw Hill 2022; ch 8, Tables 8–1 (partition coefficients) and 8–3 (MAC, vapor pressure)",
  url: "",
  checked: "2026-12-05",
  scope:
    "Uptake, MAC, organ effects, toxicity and contraindications of nitrous oxide, isoflurane, desflurane and sevoflurane",
};

// V-drug magnesium and electrolytes (read 5 December 2026).
sources["barash9-ch16"] = {
  id: "barash9-ch16",
  title:
    "Barash, Cullen, and Stoelting's Clinical Anesthesia, 9th ed., chapter 16 (Acid–Base, Fluids, and Electrolytes)",
  version:
    "Cullen, Stock, Ortega, Sharar, Holt, Connor, Nathan; Wolters Kluwer 2024; ch 16, Tables 16-17 (hyponatremia treatment and correction rates, modified from the 2014 European guideline, doi:10.1530/EJE-13-1020), 16-24 (hypocalcemia) and 16-27 (magnesium sulfate doses)",
  url: "",
  checked: "2026-12-12",
  scope:
    "Hyponatremia treatment and daily correction limits, overcorrection and osmotic demyelination risk, pace of hypernatremia correction; calcium chloride versus gluconate and repletion; magnesium sulfate doses by indication, hypermagnesemia and its treatment",
};

// V-drug bronchodilators (read 5 December 2026).
sources["stoelting6-ch25"] = {
  id: "stoelting6-ch25",
  title:
    "Stoelting's Pharmacology & Physiology in Anesthetic Practice, 6th ed., chapter 25 (Respiratory Pharmacology)",
  version:
    "Flood, Rathmell, Urman; Wolters Kluwer 2022; ch 25 (Slinger), inhaled adrenergic agonists and anticholinergics",
  url: "",
  checked: "2026-12-05",
  scope:
    "Inhaled and systemic β2 agonists (onset, duration, side effects, tolerance) and inhaled anticholinergics (ipratropium, tiotropium)",
};

// V-calc body weights (read 5 December 2026).
sources["millers-basics8-ch4"] = {
  id: "millers-basics8-ch4",
  title:
    "Miller's Basics of Anesthesia, 8th ed., chapter 4 (Basic Pharmacologic Principles)",
  version:
    "Pardo (ed.); Elsevier 2023; ch 4, Table 4.1 (common weight scalars) and Table 4.2 (dosing weights for a lean and an obese man)",
  url: "",
  checked: "2026-12-05",
  scope:
    "Devine ideal body weight, James lean body mass, fat-free mass, corrected body weight IBW + 0.4 × (TBW − IBW)",
};

// V-crisis (read 5 December 2026).
sources["gaba3e"] = {
  id: "gaba3e",
  title: "Crisis Management in Anesthesiology, 3rd ed. (Gaba et al.)",
  version:
    "3rd edition (its references run to 2024); Section II, catalog of critical events: chapter 5 (Generic Events: 1 acute hemorrhage, 2 cardiac arrest, 3 difficult tracheal intubation, 10 hypoxemia, 11 operating room fire), chapter 6 (Cardiovascular Events: 16 anaphylaxis, 21 pulmonary embolism, 22 sinus bradycardia, 24 venous gas embolism), chapter 7 (Pulmonary Events: 29 bronchospasm, 35 pneumothorax), chapter 8 (Metabolic Events: 46 malignant hyperthermia), chapter 9 (Neurologic Events: 54 local anesthetic systemic toxicity), chapter 12 (Obstetric Events: 88 magnesium toxicity, 91 total spinal anesthesia), chapter 13 (Pediatric Events: 95 bradycardia); Events 22, 29, 88 and 95 read 24 Dec 2026",
  url: "",
  checked: "2026-12-24",
  scope:
    "Recognition and management steps, drug doses and cognitive aids for perioperative critical events. Bronchospasm: albuterol 4–8 puffs (90 mcg each) or 2.5 mg nebulized, every 20 min; albuterol with ipratropium, 8 puffs. Magnesium toxicity: calcium gluconate 1 g IV over 3 min, repeated as needed. Bradycardia: glycopyrrolate 0.2 mg IV, repeated as needed, in an adult; 10–20 mcg/kg IV, at most 0.4 mg, in a stable child",
};

// H-32a (read 6 December 2026).
sources["millers-basics8-ch21"] = {
  id: "millers-basics8-ch21",
  title:
    "Miller's Basics of Anesthesia, 8th ed., chapter 21 (Point-of-Care Ultrasound)",
  version:
    "Pardo (ed.); Elsevier 2023; ch 21: probes (table), basic cardiac views and IVC, lung ultrasound (Box 21.4), FAST views, gastric ultrasound",
  url: "",
  checked: "2026-12-06",
  scope:
    "Parasternal long and short axis, apical four chamber, subcostal and IVC (21 mm, RAP thresholds); pneumothorax signs, B-lines, effusion; FAST; gastric antrum qualitative grades, antral area formula and the 1.5 mL/kg threshold",
};

// H-32b (read 6 December 2026).
sources["barash9-ch27"] = {
  id: "barash9-ch27",
  title:
    "Barash, Cullen, and Stoelting's Clinical Anesthesia, 9th ed., chapter 27 (Echocardiography and Point-of-Care Ultrasound)",
  version:
    "Cullen, Stock, Ortega, Sharar, Holt, Connor, Nathan; Wolters Kluwer 2024; ch 27, Ultrasound-Guided Vascular Cannulation",
  url: "",
  checked: "2026-12-06",
  scope:
    "Ultrasound as the standard of care for internal jugular cannulation; prescan, sterility, dynamic needle-tip tracking, manometry after central venous entry",
};

// M-16 (read 8 December 2026): adult GI endoscopy outside the operating room.
Object.assign(sources, {
  "mm7-ch44": {
    id: "mm7-ch44",
    title:
      "Morgan & Mikhail's Clinical Anesthesiology, 7th ed., chapter 44 (Ambulatory, Nonoperating Room & Office-Based Anesthesia)",
    version:
      "McGraw Hill 2022; ch 44, non-operating room anesthesia, Tables 44–9 to 44–12",
    url: "",
    checked: "2026-12-08",
    scope:
      "Operating-room standards apply outside the OR; NORA closed claims are more severe, many from inadequate oxygenation during endoscopy under MAC; sedation complications; endoscopy patients range from screening to cholangitis, sepsis and bleeding",
  },
  "barash9-ch32": {
    id: "barash9-ch32",
    title:
      "Barash, Cullen, and Stoelting's Clinical Anesthesia, 9th ed., chapter 32 (Office-Based Anesthesia)",
    version:
      "Cullen et al.; Wolters Kluwer 2024; ch 32, gastrointestinal endoscopy, monitoring, OSA and discharge",
    url: "",
    checked: "2026-12-08",
    scope:
      "EGD under small doses of propofol with or without midazolam; colonoscopy discomfort and cardiovascular effects; opioid with midazolam; remifentanil-propofol discharge readiness; capnography from moderate sedation through GA; OSA observation; discharge criteria",
  },
  "barash9-ch33": {
    id: "barash9-ch33",
    title:
      "Barash, Cullen, and Stoelting's Clinical Anesthesia, 9th ed., chapter 33 (Nonoperating Room Anesthesia)",
    version:
      "Cullen et al.; Wolters Kluwer 2024; ch 33, Tables 33-3 and 33-4, gastroenterology",
    url: "",
    checked: "2026-12-08",
    scope:
      "ASA standards for non-operating room locations; oversedation the most common closed-claims event; capnography recommended; upper GI endoscopy airway (tube or LMA, bite block, topical benzocaine), prone or semiprone position, 10 to 30 minutes",
  },
});

// M-08a (read 8 December 2026): TURP checklist.
sources["mm7-ch32"] = {
  id: "mm7-ch32",
  title:
    "Morgan & Mikhail's Clinical Anesthesiology, 7th ed., chapter 32 (Anesthesia for Genitourinary Surgery)",
  version:
    "Butterworth, Mackey, Wasnick; McGraw Hill 2022; ch 32, lithotomy position, cystoscopy, transurethral resection of the prostate (Tables 32–1 and 32–2)",
  url: "",
  checked: "2026-12-08",
  scope:
    "Lithotomy nerve injuries and blood pressure on lowering the legs; TURP complications, irrigating fluids, TURP syndrome and its treatment, hypothermia, bladder perforation, coagulopathy, bacteremia, choice of anesthesia (T10 level), monitoring and blood loss",
};

// M-08a (read 8 December 2026): colectomy checklist.
sources["mm7-ch48"] = {
  id: "mm7-ch48",
  title:
    "Morgan & Mikhail's Clinical Anesthesiology, 7th ed., chapter 48 (Enhanced Recovery Protocols & Optimization of Perioperative Outcomes)",
  version:
    "Butterworth, Mackey, Wasnick; McGraw Hill 2022; ch 48, preoperative, intraoperative and surgical-unit elements of enhanced recovery programs",
  url: "",
  checked: "2026-12-08",
  scope:
    "Clear fluids to 2 h and carbohydrate drinks; antibiotic timing; thoracic epidural for open but not clearly for laparoscopic abdominal surgery; multimodal analgesia (NSAIDs, acetaminophen, gabapentinoids, ketamine, IV lidocaine 100 mg or 1.5–2 mg/kg then 1.5–3 mg/kg/h); ileus: no routine nasogastric tube, goal-directed fluid, chewing gum not supported within a program; early mobilization",
};

// M-08b (read 8 December 2026): bariatric checklist.
sources["barash9-ch45"] = {
  id: "barash9-ch45",
  title:
    "Barash, Cullen, and Stoelting's Clinical Anesthesia, 9th ed., chapter 45 (Anesthesia and Obesity)",
  version:
    "Cullen et al.; Wolters Kluwer 2024; ch 45, drug dosing by weight, preoperative evaluation, equipment, airway, induction and maintenance, mechanical ventilation",
  url: "",
  checked: "2026-12-08",
  scope:
    "Neck circumference of 40 cm or more and OSA; dosing by lean, ideal or total body weight; sugammadex by actual weight; tables about 200 kg; head-up preoxygenation; ramped position; two-hand mask grip; three laryngoscopy attempts; rapid sequence individualized; pneumoperitoneum no higher than 15 mm Hg; gastric tubes out before stapling; tidal volume 6–8 mL/kg PBW with PEEP and recruitment; thromboprophylaxis",
};

// M-08b (read 8 December 2026): cataract checklist.
sources["mm7-ch36"] = {
  id: "mm7-ch36",
  title:
    "Morgan & Mikhail's Clinical Anesthesiology, 7th ed., chapter 36 (Anesthesia for Ophthalmic Surgery)",
  version:
    "Butterworth, Mackey, Wasnick; McGraw Hill 2022; ch 36, oculocardiac reflex, systemic effects of eye drugs, regional anesthesia, topical anesthesia, intravenous sedation",
  url: "",
  checked: "2026-12-08",
  scope:
    "Oculocardiac reflex and its management (atropine 10 mcg/kg if bradycardia persists); echothiophate and timolol; retrobulbar (2–5 mL), peribulbar (5 mL, a second 5 mL nasally) and sub-Tenon (3–4 mL) blocks and their complications, including post-retrobulbar apnea within 20 min; when not to do a retrobulbar block; topical anesthesia for anterior chamber surgery; light sedation",
};
sources["mm7-ch46"] = {
  id: "mm7-ch46",
  title:
    "Morgan & Mikhail's Clinical Anesthesiology, 7th ed., chapter 46 (Peripheral Nerve Blocks)",
  version:
    "Butterworth, Mackey, Wasnick; McGraw Hill 2022; ch 46, truncal blocks: paravertebral, transversus abdominis plane and rectus sheath blocks (Drive file 1676_)",
  url: "",
  checked: "2026-12-08",
  scope:
    "Paravertebral coverage T10–L2 for inguinal hernia repair and its complications; transversus abdominis plane block (subcostal, ilioinguinal and iliohypogastric nerves, about 30 mL under ultrasound, supplementation for peritoneal traction, peritoneal and bowel puncture); rectus sheath block for umbilical hernia",
};
sources["lit-ross2016"] = {
  id: "lit-ross2016",
  title:
    "Ross DS, Burch HB, Cooper DS, et al. 2016 American Thyroid Association guidelines for diagnosis and management of hyperthyroidism and other causes of thyrotoxicosis. Thyroid 2016;26(10):1343–1421. PMID 27521067",
  version: "Ross et al., Thyroid 2016",
  url: "https://doi.org/10.1089/thy.2016.0229",
  checked: "2026-12-08",
  scope:
    "Specialty guideline for thyrotoxicosis, including thyroid storm; cited for the adopted thyroid storm regimen (M-18, D-52)",
};
sources["lit-fu2002"] = {
  id: "lit-fu2002",
  title:
    "Fu AD, McDonald HR, Eliott D, et al. Complications of general anesthesia using nitrous oxide in eyes with preexisting gas bubbles. Retina 2002;22(5):569–574. PMID 12441721",
  version: "Fu et al., Retina 2002",
  url: "https://doi.org/10.1097/00006982-200210000-00006",
  checked: "2026-12-08",
  scope:
    "Five eyes given N₂O with a gas bubble of 40–90%: four ended 20/200 or worse, three with no light perception (M-18, D-52)",
};
sources["lit-probese2019"] = {
  id: "lit-probese2019",
  title:
    "Writing Committee for the PROBESE Collaborative Group. Effect of intraoperative high PEEP with recruitment maneuvers vs low PEEP on postoperative pulmonary complications in obese patients: a randomized clinical trial. JAMA 2019;321(23):2292–2305. PMID 31157366",
  version: "PROBESE, JAMA 2019",
  url: "https://doi.org/10.1001/jama.2019.7505",
  checked: "2026-12-08",
  scope:
    "2,013 patients with BMI ≥ 35, all ventilated at 7 mL/kg predicted body weight; high PEEP with recruitment did not reduce pulmonary complications but halved intraoperative hypoxemia (5.0% vs 13.6%) (M-18, D-52)",
};
sources["lit-lederman2019"] = {
  id: "lit-lederman2019",
  title:
    "Lederman D, Easwar J, Feldman J, Shapiro V. Anesthetic considerations for lung resection: preoperative assessment, intraoperative challenges and postoperative analgesia. Ann Transl Med 2019;7(15):356. PMID 31516902",
  version: "Lederman et al., Ann Transl Med 2019",
  url: "https://doi.org/10.21037/atm.2019.03.67",
  checked: "2026-12-08",
  scope:
    "Review: protective one-lung ventilation uses small tidal volumes, PEEP, low peak and plateau pressures and a low inspired oxygen fraction (M-18, D-52)",
};
sources["lit-relief2018"] = {
  id: "lit-relief2018",
  title:
    "Myles PS, Bellomo R, Corcoran T, et al. Restrictive versus liberal fluid therapy for major abdominal surgery. N Engl J Med 2018;378(24):2263–2274. PMID 29742967",
  version: "RELIEF, N Engl J Med 2018",
  url: "https://doi.org/10.1056/NEJMoa1801601",
  checked: "2026-12-08",
  scope:
    "3,000 high-risk patients: restrictive fluid gave no better disability-free survival at 1 year and more acute kidney injury (8.6% vs 5.0%) (M-18, D-52)",
};
sources["lit-regain2021"] = {
  id: "lit-regain2021",
  title:
    "Neuman MD, Feng R, Carson JL, et al. Spinal anesthesia or general anesthesia for hip surgery in older adults. N Engl J Med 2021;385(22):2025–2035. PMID 34623788",
  version: "REGAIN, N Engl J Med 2021",
  url: "https://doi.org/10.1056/NEJMoa2113514",
  checked: "2026-12-08",
  scope:
    "1,600 patients aged 50 or older: death or inability to walk at 60 days 18.5% spinal vs 18.0% general; delirium 20.5% vs 19.7% (M-18, D-52)",
};
sources["lit-cote1995"] = {
  id: "lit-cote1995",
  title:
    "Coté CJ, Zaslavsky A, Downes JJ, et al. Postoperative apnea in former preterm infants after inguinal herniorrhaphy: a combined analysis. Anesthesiology 1995;82(4):809–822. PMID 7717551",
  version: "Coté et al., Anesthesiology 1995",
  url: "https://doi.org/10.1097/00000542-199504000-00002",
  checked: "2026-12-08",
  scope:
    "Apnea risk not below 1% (95% confidence) until 56 weeks postconceptual age at 32 weeks' gestation or 54 weeks at 35 weeks; anemia a risk factor (M-18, D-52)",
};
sources["lit-heesen2019"] = {
  id: "lit-heesen2019",
  title:
    "Heesen M, Carvalho B, Carvalho JCA, et al. International consensus statement on the use of uterotonic agents during caesarean section. Anaesthesia 2019;74(10):1305–1319. PMID 31347151",
  version: "Heesen et al., Anaesthesia 2019",
  url: "https://doi.org/10.1111/anae.14757",
  checked: "2026-12-08",
  scope:
    "Small initial oxytocin bolus then a titrated infusion; standard doses are higher than required; intrapartum cesarean needs more (M-18, D-52)",
};
sources["lit-woman2017"] = {
  id: "lit-woman2017",
  title:
    "WOMAN Trial Collaborators. Effect of early tranexamic acid administration on mortality, hysterectomy, and other morbidities in women with post-partum haemorrhage (WOMAN): an international, randomised, double-blind, placebo-controlled trial. Lancet 2017;389(10084):2105–2116. PMID 28456509",
  version: "WOMAN trial, Lancet 2017",
  url: "https://doi.org/10.1016/S0140-6736(17)30638-4",
  checked: "2026-12-08",
  scope:
    "1 g IV tranexamic acid, a second 1 g if bleeding continued after 30 min or restarted within 24 h; death from bleeding 1.5% vs 1.9% (M-18, D-52)",
};
sources["lit-gelb2008"] = {
  id: "lit-gelb2008",
  title:
    "Gelb AW, Craen RA, Rao GSU, et al. Does hyperventilation improve operating condition during supratentorial craniotomy? A multicenter randomized crossover trial. Anesth Analg 2008;106(2):585–594. PMID 18227320",
  version: "Gelb et al., Anesth Analg 2008",
  url: "https://doi.org/10.1213/01.ane.0000295804.41688.8a",
  checked: "2026-12-08",
  scope:
    "275 adults with supratentorial tumors: PaCO₂ 25 vs 37 mm Hg for 20 min; hyperventilation cut the risk of increased brain bulk by 45% (NNT 8) and lowered subdural ICP (M-18, D-52)",
};
sources["lit-sarhan2023"] = {
  id: "lit-sarhan2023",
  title:
    "Sarhan KA, Emad R, Mahmoud D, et al. The effect of hyperventilation versus normoventilation on cerebral oxygenation using near infrared spectroscopy in children undergoing posterior fossa tumor resection: a randomized controlled cross-over trial. Anaesth Crit Care Pain Med 2023;42(3):101190. PMID 36565745",
  version: "Sarhan et al., Anaesth Crit Care Pain Med 2023",
  url: "https://doi.org/10.1016/j.accpm.2022.101190",
  checked: "2026-12-08",
  scope:
    "42 children, posterior fossa craniotomy: moderate hyperventilation lowered cerebral oxygen saturation without improving brain relaxation or ICP (M-18, D-52)",
};
sources["lit-alexander2019"] = {
  id: "lit-alexander2019",
  title:
    "Alexander CE, Scullion MMF, Omar MI, et al. Bipolar versus monopolar transurethral resection of the prostate for lower urinary tract symptoms secondary to benign prostatic obstruction. Cochrane Database Syst Rev 2019;12(12):CD009629. PMID 31792928",
  version: "Cochrane review, 2019",
  url: "https://doi.org/10.1002/14651858.CD009629.pub4",
  checked: "2026-12-08",
  scope:
    "59 trials, 8924 men: bipolar TURP reduces TUR syndrome (RR 0.17, 44 trials, 6745 men; about 20 fewer per 1000) and transfusion (RR 0.42) with similar symptom relief (M-18, D-52)",
};
sources["lit-mamoulakis2009"] = {
  id: "lit-mamoulakis2009",
  title:
    "Mamoulakis C, Ubbink DT, de la Rosette JJ. Bipolar versus monopolar transurethral resection of the prostate: a systematic review and meta-analysis of randomized controlled trials. Eur Urol 2009;56(5):798–809. PMID 19595501",
  version: "Mamoulakis et al., Eur Urol 2009",
  url: "https://doi.org/10.1016/j.eururo.2009.06.037",
  checked: "2026-12-08",
  scope:
    "16 trials, 1406 patients: bipolar TURP gives one fewer TUR syndrome per 50 treated (risk difference 2.0%) (M-18, D-52)",
};
sources["lit-meesters2016"] = {
  id: "lit-meesters2016",
  title:
    "Meesters MI, Veerhoek D, de Lange F, et al. Effect of high or low protamine dosing on postoperative bleeding following heparin anticoagulation in cardiac surgery: a randomised clinical trial. Thromb Haemost 2016;116(2):251–261. PMID 27277211",
  version: "Meesters et al., Thromb Haemost 2016",
  url: "https://doi.org/10.1160/TH16-02-0117",
  checked: "2026-12-08",
  scope:
    "96 on-pump CABG patients: protamine-to-heparin ratio 0.8 vs 1.3 gave similar post-protamine ACT, less 24-h blood loss (470 vs 615 mL) and fewer plasma and platelet transfusions (M-18, D-52)",
};
sources["lit-miles2021"] = {
  id: "lit-miles2021",
  title:
    "Miles LF, Burt C, Arrowsmith J, et al. Optimal protamine dosing after cardiopulmonary bypass: the PRODOSE adaptive randomised controlled trial. PLoS Med 2021;18(6):e1003658. PMID 34097705",
  version: "PRODOSE trial, PLoS Med 2021",
  url: "https://doi.org/10.1371/journal.pmed.1003658",
  checked: "2026-12-08",
  scope:
    "228 patients: model-based protamine (median 180 mg) vs a fixed 1 mg per 100 U (280 mg) gave a shorter kaolin TEG r-time, with no difference in drainage or transfusion (M-18, D-52)",
};
sources["lit-modasi2019"] = {
  id: "lit-modasi2019",
  title:
    "Modasi A, Pace D, Godwin M, et al. NSAID administration post colorectal surgery increases anastomotic leak rate: systematic review/meta-analysis. Surg Endosc 2019;33(3):879–885. PMID 29998389",
  version: "Modasi et al., Surg Endosc 2019",
  url: "https://doi.org/10.1007/s00464-018-6355-1",
  checked: "2026-12-08",
  scope:
    "7 studies: postoperative NSAIDs OR 1.58 for anastomotic leak; non-selective OR 1.79, diclofenac OR 2.79; selective NSAIDs and ketorolac not significant (M-18, D-52)",
};
sources["lit-arron2020"] = {
  id: "lit-arron2020",
  title:
    "Arron MNN, Lier EJ, de Wilt JHW, et al. Postoperative administration of non-steroidal anti-inflammatory drugs in colorectal cancer surgery does not increase anastomotic leak rate; a systematic review and meta-analysis. Eur J Surg Oncol 2020;46(12):2167–2173. PMID 32792221",
  version: "Arron et al., Eur J Surg Oncol 2020",
  url: "https://doi.org/10.1016/j.ejso.2020.07.017",
  checked: "2026-12-08",
  scope:
    "9 studies, 10,868 colorectal cancer resections: NSAIDs did not raise the leak rate (RR 1.23, 95% CI 0.81–1.86), selective or not (M-18, D-52)",
};
sources["lit-maggio2015"] = {
  id: "lit-maggio2015",
  title:
    "Maggio L, Nicolau DP, DaCosta M, et al. Cefazolin prophylaxis in obese women undergoing cesarean delivery: a randomized controlled trial. Obstet Gynecol 2015;125(5):1205–1210. PMID 25932849",
  version: "Maggio et al., Obstet Gynecol 2015",
  url: "https://doi.org/10.1097/AOG.0000000000000789",
  checked: "2026-12-08",
  scope:
    "57 women with BMI 30 or more: 3 g did not raise adipose cefazolin concentration over 2 g (M-18, D-52)",
};
sources["lit-young2015"] = {
  id: "lit-young2015",
  title:
    "Young OM, Shaik IH, Twedt R, et al. Pharmacokinetics of cefazolin prophylaxis in obese gravidae at time of cesarean delivery. Am J Obstet Gynecol 2015;213(4):541.e1–7. PMID 26103528",
  version: "Young et al., Am J Obstet Gynecol 2015",
  url: "https://doi.org/10.1016/j.ajog.2015.06.034",
  checked: "2026-12-08",
  scope:
    "26 obese women: with 2 g or 3 g, adipose cefazolin stayed above the MIC through fascial closure; plasma levels fall as BMI rises (M-18, D-52)",
};
sources["lit-deleede2018"] = {
  id: "lit-deleede2018",
  title:
    "de Leede EM, van Leersum NJ, Kroon HM, et al. Multicentre randomized clinical trial of the effect of chewing gum after abdominal surgery. Br J Surg 2018;105(7):820–828. PMID 29469944",
  version: "de Leede et al., Br J Surg 2018",
  url: "https://doi.org/10.1002/bjs.10828",
  checked: "2026-12-09",
  scope:
    "2000 patients in 12 hospitals on enhanced recovery pathways: chewing gum did not change length of stay, time to flatus or defecation, or 30-day complications (M-18, D-52)",
};
sources["lit-vonungern2010"] = {
  id: "lit-vonungern2010",
  title:
    "von Ungern-Sternberg BS, Boda K, Chambers NA, et al. Risk assessment for respiratory complications in paediatric anaesthesia: a prospective cohort study. Lancet 2010;376(9743):773–783. PMID 20816545",
  version: "von Ungern-Sternberg et al., Lancet 2010",
  url: "https://doi.org/10.1016/S0140-6736(10)61193-2",
  checked: "2026-12-09",
  scope:
    "9297 children: URI symptoms present or within 2 weeks raised perioperative respiratory adverse events (RR 2.05, 2.34); symptoms 2–4 weeks before did not (RR 0.66); positive respiratory history and inhalational induction raised risk (M-18, D-52)",
};
sources["lit-engelman2015"] = {
  id: "lit-engelman2015",
  title:
    "Engelman R, Baker RA, Likosky DS, et al. The Society of Thoracic Surgeons, the Society of Cardiovascular Anesthesiologists, and the American Society of ExtraCorporeal Technology: clinical practice guidelines for cardiopulmonary bypass—temperature management during cardiopulmonary bypass. J Cardiothorac Vasc Anesth 2015;29(4):1104–1113. PMID 26279227",
  version: "STS/SCA/AmSECT temperature guideline 2015",
  url: "https://doi.org/10.1053/j.jvca.2015.07.011",
  checked: "2026-12-09",
  scope:
    "Arterial outlet temperature under 37 °C; gradients no more than 10 °C on cooling and rewarming, 4 °C and 0.5 °C/min once rewarming above 30 °C; PA or nasopharyngeal temperature for weaning; no recommendation on weaning temperature (M-18, D-52)",
};
sources["lit-vedel2018"] = {
  id: "lit-vedel2018",
  title:
    "Vedel AG, Holmgaard F, Rasmussen LS, et al. High-target versus low-target blood pressure management during cardiopulmonary bypass to prevent cerebral injury in cardiac surgery patients: a randomized controlled trial. Circulation 2018;137(17):1770–1780. PMID 29339351",
  version: "Vedel et al., Circulation 2018",
  url: "https://doi.org/10.1161/CIRCULATIONAHA.117.030308",
  checked: "2026-12-09",
  scope:
    "197 patients, pump flow fixed at 2.4 L/min/m²: MAP target 70–80 vs 40–50 mm Hg on bypass did not change the volume or number of new cerebral infarcts on diffusion MRI (M-18, D-52)",
};
sources["lit-gurusamy2014"] = {
  id: "lit-gurusamy2014",
  title:
    "Gurusamy KS, Vaughan J, Davidson BR. Low pressure versus standard pressure pneumoperitoneum in laparoscopic cholecystectomy. Cochrane Database Syst Rev 2014;(3):CD006930. PMID 24639018",
  version: "Cochrane review, 2014",
  url: "https://doi.org/10.1002/14651858.CD006930.pub3",
  checked: "2026-12-09",
  scope:
    "21 trials, 1092 participants: standard pneumoperitoneum 12–16 mm Hg; low pressure completes about 90% of cholecystectomies; conversion and stay similar; low-quality evidence (M-18, D-52)",
};
sources["lit-ortenzi2022"] = {
  id: "lit-ortenzi2022",
  title:
    "Ortenzi M, Montori G, Sartori A, et al. Low-pressure versus standard-pressure pneumoperitoneum in laparoscopic cholecystectomy: a systematic review and meta-analysis of randomized controlled trials. Surg Endosc 2022;36(10):7092–7113. PMID 35437642",
  version: "Ortenzi et al., Surg Endosc 2022",
  url: "https://doi.org/10.1007/s00464-022-09201-1",
  checked: "2026-12-09",
  scope:
    "44 trials: low-pressure pneumoperitoneum lowered postoperative pain and analgesic use; stay, conversion and complications did not differ (M-18, D-52)",
};
sources["lit-khan2013"] = {
  id: "lit-khan2013",
  title:
    "Khan SA, Khokhar HA, Nasr ARH, et al. Effect of epidural analgesia on bowel function in laparoscopic colorectal surgery: a systematic review and meta-analysis. Surg Endosc 2013;27(7):2581–2591. PMID 23389071",
  version: "Khan et al., Surg Endosc 2013",
  url: "https://doi.org/10.1007/s00464-013-2794-x",
  checked: "2026-12-09",
  scope:
    "6 trials, laparoscopic colorectal surgery: thoracic epidural improved pain scores and time to first bowel motion; no change in length of stay, operative time or side effects (M-18, D-52)",
};
sources["lit-priyadarshini2022"] = {
  id: "lit-priyadarshini2022",
  title:
    "Priyadarshini K, Behera BK, Tripathy BB, Misra S. Ultrasound-guided transverse abdominis plane block, ilioinguinal/iliohypogastric nerve block, and quadratus lumborum block for elective open inguinal hernia repair in children: a randomized controlled trial. Reg Anesth Pain Med 2022;47(4):217–221. PMID 35039439",
  version: "Priyadarshini et al., Reg Anesth Pain Med 2022",
  url: "https://doi.org/10.1136/rapm-2021-103201",
  checked: "2026-12-09",
  scope:
    "60 children, open inguinal hernia repair: median time to first analgesia TAP 360, II/IH 480, QL 720 min; TAP and II/IH not different; QL used least tramadol (M-18, D-52)",
};
sources["lit-seo2017"] = {
  id: "lit-seo2017",
  title:
    "Seo H, Kim E, Jung H, et al. A prospective randomized trial of the optimal dose of mannitol for intraoperative brain relaxation in patients undergoing craniotomy for supratentorial brain tumor resection. J Neurosurg 2017;126(6):1839–1846. PMID 27540904",
  version: "Seo et al., J Neurosurg 2017",
  url: "https://doi.org/10.3171/2016.6.JNS16537",
  checked: "2026-12-09",
  scope:
    "124 patients: mannitol 0.25, 0.5, 1.0 or 1.5 g/kg; satisfactory relaxation 32% at 0.25 vs 68% at 1.0 g/kg; 1.5 g/kg added moderate hyponatremia (39%) and hyperkalemia (13%); authors suggest 1.0 g/kg (M-18, D-52)",
};
sources["lit-harter1998"] = {
  id: "lit-harter1998",
  title:
    "Harter RL, Kelly WB, Kramer MG, Perez CE, Dzwonczyk RR. A comparison of the volume and pH of gastric contents of obese and lean surgical patients. Anesth Analg 1998;86(1):147–152. PMID 9428870",
  version: "Harter et al., Anesth Analg 1998",
  url: "https://doi.org/10.1097/00000539-199801000-00030",
  checked: "2026-12-09",
  scope:
    "256 fasted surgical patients without gastroesophageal disease: high-volume, low-pH gastric contents in 27% of obese vs 42% of lean patients (M-18, D-52)",
};
sources["lit-pivetta2026"] = {
  id: "lit-pivetta2026",
  title:
    "Pivetta HB, Almeida AO, Miranda RL, et al. Awake versus deep airway device removal in pediatric tonsillectomy: a systematic review and meta-analysis. Braz J Anesthesiol 2026;76(6):844840. PMID 42855124",
  version: "Pivetta et al., Braz J Anesthesiol 2026",
  url: "https://doi.org/10.1016/j.bjane.2026.844840",
  checked: "2026-12-09",
  scope:
    "7 studies (6 RCTs), 1571 children: deep removal raised airway obstruction (RR 1.82) and lowered cough (RR 0.57); laryngospasm no different (RR 0.99); LMA and tube alike (M-18, D-52)",
};
sources["lit-feray2022"] = {
  id: "lit-feray2022",
  title:
    "Feray S, Lubach J, Joshi GP, Bonnet F, Van de Velde M; PROSPECT Working Group of the European Society of Regional Anaesthesia and Pain Therapy. PROSPECT guidelines for video-assisted thoracoscopic surgery: a systematic review and procedure-specific postoperative pain management recommendations. Anaesthesia 2022;77(3):311–325. PMID 34739134",
  version: "PROSPECT VATS, Anaesthesia 2022",
  url: "https://doi.org/10.1111/anae.15609",
  checked: "2026-12-09",
  scope:
    "69 RCTs: acetaminophen and NSAID or COX-2 inhibitor; paravertebral or erector spinae plane block first choice, serratus anterior second; dexmedetomidine when blocks cannot be given; opioids as rescue (M-18, D-52)",
};
sources["lit-tong2018"] = {
  id: "lit-tong2018",
  title:
    "Tong QJ, Lim YC, Tham HM. Comparing adductor canal block with local infiltration analgesia in total knee arthroplasty: a prospective, blinded and randomized clinical trial. J Clin Anesth 2018;46:39–43. PMID 29414612",
  version: "Tong et al., J Clin Anesth 2018",
  url: "https://doi.org/10.1016/j.jclinane.2018.01.014",
  checked: "2026-12-09",
  scope:
    "40 knee arthroplasties under spinal: adductor canal block with 30 mL 0.5% ropivacaine vs local infiltration; 24-h morphine median 6 vs 17.5 mg; no difference in quadriceps strength or function tests (M-18, D-52)",
};
sources["lit-davidson2015"] = {
  id: "lit-davidson2015",
  title:
    "Davidson AJ, Morton NS, Arnup SJ, et al. Apnea after awake regional and general anesthesia in infants: the General Anesthesia compared to Spinal anesthesia study—comparing apnea and neurodevelopmental outcomes, a randomized controlled trial. Anesthesiology 2015;123(1):38–54. PMID 26001033",
  version: "GAS trial, Anesthesiology 2015",
  url: "https://doi.org/10.1097/ALN.0000000000000709",
  checked: "2026-12-09",
  scope:
    "722 infants up to 60 weeks postmenstrual age, inguinal herniorrhaphy: apnea 0–12 h 3% regional vs 4% GA; 0–30 min 1% vs 3%; prematurity the strongest predictor (96% of apneas); monitor all ex-premature infants (M-18, D-52)",
};
sources["lit-pandit2007"] = {
  id: "lit-pandit2007",
  title:
    "Pandit JJ, Satya-Krishna R, Gration P. Superficial or deep cervical plexus block for carotid endarterectomy: a systematic review of complications. Br J Anaesth 2007;99(2):159–169. PMID 17576970",
  version: "Pandit et al., Br J Anaesth 2007",
  url: "https://doi.org/10.1093/bja/aem160",
  checked: "2026-12-09",
  scope:
    "69 papers, 7558 deep or combined and 2533 superficial or intermediate blocks: deep injection had more needle-related serious complications (OR 2.13) and conversions to GA (OR 5.15); systemic complications equal (M-18, D-52)",
};
sources["lit-schubert2019"] = {
  id: "lit-schubert2019",
  title:
    "Schubert AK, Dinges HC, Wulf H, Wiesmann T. Interscalene versus supraclavicular plexus block for the prevention of postoperative pain after shoulder surgery: a systematic review and meta-analysis. Eur J Anaesthesiol 2019;36(6):427–435. PMID 31045699",
  version: "Schubert et al., Eur J Anaesthesiol 2019",
  url: "https://doi.org/10.1097/EJA.0000000000000988",
  checked: "2026-12-09",
  scope:
    "12 RCTs: supraclavicular vs interscalene gave comparable 24-h pain and morphine use, less hemidiaphragmatic paresis (RR 0.56) and Horner syndrome (RR 0.29); evidence called inadequate for a firm conclusion (M-18, D-52)",
};
sources["lit-schraag2018"] = {
  id: "lit-schraag2018",
  title:
    "Schraag S, Pradelli L, Alsaleh AJO, et al. Propofol vs. inhalational agents to maintain general anaesthesia in ambulatory and in-patient surgery: a systematic review and meta-analysis. BMC Anesthesiol 2018;18(1):162. PMID 30409186",
  version: "Schraag et al., BMC Anesthesiol 2018",
  url: "https://doi.org/10.1186/s12871-018-0632-3",
  checked: "2026-12-09",
  scope:
    "229 RCTs, 20,991 patients: PONV lower with propofol maintenance (RR 0.61); slightly shorter PACU stay and higher satisfaction; extubation about 0.7 min later. Two authors were employed by a propofol maker (M-18, D-52)",
};
sources["lit-daly2025"] = {
  id: "lit-daly2025",
  title:
    "Daly GR, Dowling GP, Hembrecht S, et al. Laparoscopic-assisted transversus abdominis plane block versus port-site infiltration in appendicectomy: multicentre randomized clinical trial. Br J Surg 2025;113(1). PMID 41511871",
  version: "Daly et al., Br J Surg 2025",
  url: "https://doi.org/10.1093/bjs/znaf257",
  checked: "2026-12-09",
  scope:
    "167 adults, three hospitals: laparoscopic-assisted TAP block lowered pain at 6 and 12 h (not 24 h) and oxycodone use vs port-site infiltration (M-18, D-52)",
};
sources["lit-abdallah2012"] = {
  id: "lit-abdallah2012",
  title:
    "Abdallah FW, Chan VW, Brull R. Transversus abdominis plane block: a systematic review. Reg Anesth Pain Med 2012;37(2):193–209. PMID 22286518",
  version: "Abdallah et al., Reg Anesth Pain Med 2012",
  url: "https://doi.org/10.1097/AAP.0b013e3182429531",
  checked: "2026-12-09",
  scope:
    "18 RCTs: TAP block improved analgesia after colorectal laparotomy, laparoscopic cholecystectomy and open and laparoscopic appendectomy; 15 mL or more per side and pre-incision placement trended better (M-18, D-52)",
};
sources["lit-povl2012"] = {
  id: "lit-povl2012",
  title:
    "Postoperative Visual Loss Study Group. Risk factors associated with ischemic optic neuropathy after spinal fusion surgery. Anesthesiology 2012;116(1):15–24. PMID 22185873",
  version: "POVL Study Group, Anesthesiology 2012",
  url: "https://doi.org/10.1097/ALN.0b013e31823d012a",
  checked: "2026-12-09",
  scope:
    "80 cases from the ASA registry vs 315 controls: male sex, obesity, Wilson frame, anesthesia duration, blood loss and a lower colloid share of non-blood fluid were independent risk factors (M-18, D-52)",
};
sources["lit-kla2016"] = {
  id: "lit-kla2016",
  title:
    "Kla KM, Lee LA. Perioperative visual loss. Best Pract Res Clin Anaesthesiol 2016;30(1):69–77. PMID 27036604",
  version: "Kla and Lee, Best Pract Res Clin Anaesthesiol 2016",
  url: "https://doi.org/10.1016/j.bpa.2015.11.004",
  checked: "2026-12-09",
  scope:
    "Review: visual loss after spine surgery is mostly ischemic optic neuropathy; avoid large hemodynamic swings; consider consent for high-risk patients (M-18, D-52)",
};
sources["lit-findlay2017"] = {
  id: "lit-findlay2017",
  title:
    "Findlay JM, Kesarwani R, Jacka M, Marchak BE. Combined stump pressure and oximetry for shunt use during carotid endarterectomy. Can J Neurol Sci 2017;44(6):692–696. PMID 28829010",
  version: "Findlay et al., Can J Neurol Sci 2017",
  url: "https://doi.org/10.1017/cjn.2017.210",
  checked: "2026-12-09",
  scope:
    "300 consecutive CEAs under GA: shunt for a 10% or greater oximetry drop or mean stump pressure under 40 mm Hg; 25% shunted, one watershed infarct (M-18, D-52)",
};
sources["lit-bozzani2022"] = {
  id: "lit-bozzani2022",
  title:
    "Bozzani A, Arici V, Ticozzelli G, et al. Intraoperative cerebral monitoring during carotid surgery: a narrative review. Ann Vasc Surg 2022;78:36–44. PMID 34537350",
  version: "Bozzani et al., Ann Vasc Surg 2022",
  url: "https://doi.org/10.1016/j.avsg.2021.06.044",
  checked: "2026-12-09",
  scope:
    "Narrative review: every cerebral monitor during CEA has limits; stump pressure has a wide operative range; no consensus, so choose by local expertise (M-18, D-52)",
};
sources["lit-barbu2024"] = {
  id: "lit-barbu2024",
  title:
    "Barbu M, Hjärpe A, Martinsson A, et al. Cardiopulmonary bypass management and acute kidney injury in cardiac surgery patients. Acta Anaesthesiol Scand 2024;68(3):328–336. PMID 38069475",
  version: "Barbu et al., Acta Anaesthesiol Scand 2024",
  url: "https://doi.org/10.1111/aas.14357",
  checked: "2026-12-09",
  scope:
    "2661 CABG or valve patients, observational: longer bypass and clamp time, compromised flow and lower nadir hematocrit were associated with acute kidney injury (M-18, D-52)",
};
sources["lit-mazer2017"] = {
  id: "lit-mazer2017",
  title:
    "Mazer CD, Whitlock RP, Fergusson DA, et al. Restrictive or liberal red-cell transfusion for cardiac surgery (TRICS III). N Engl J Med 2017;377(22):2133–2144. PMID 29130845",
  version: "Mazer et al. (TRICS III), N Engl J Med 2017",
  url: "https://doi.org/10.1056/NEJMoa1711818",
  checked: "2026-12-09",
  scope:
    "5243 moderate-to-high-risk cardiac surgery patients: transfusing below hemoglobin 7.5 g/dL from induction was noninferior to a liberal trigger for death, MI, stroke or dialysis, with less blood given (M-18, D-52)",
};
sources["lit-heesen2014"] = {
  id: "lit-heesen2014",
  title:
    "Heesen M, Kölhr S, Rossaint R, Straube S. Prophylactic phenylephrine for caesarean section under spinal anaesthesia: systematic review and meta-analysis. Anaesthesia 2014;69(2):143–165. PMID 24588024",
  version: "Heesen et al., Anaesthesia 2014",
  url: "https://doi.org/10.1111/anae.12445",
  checked: "2026-12-09",
  scope:
    "21 RCTs, 1504 women: a prophylactic phenylephrine infusion reduced hypotension (RR 0.36 vs placebo) and nausea and vomiting, with no effect on neonatal endpoints (M-18, D-52)",
};
sources["lit-james2022"] = {
  id: "lit-james2022",
  title:
    "James M, Bentley RA, Womack J, Goodman BA. Safety profile and outcome after ultrasound-guided suprainguinal fascia iliaca catheters for hip fracture: a single-centre propensity-matched historical cohort study. Can J Anaesth 2022;69(9):1139–1150. PMID 35819630",
  version: "James et al., Can J Anaesth 2022",
  url: "https://doi.org/10.1007/s12630-022-02279-0",
  checked: "2026-12-09",
  scope:
    "915 suprainguinal fascia iliaca catheters for hip fracture: no serious complications, 17% unplanned removal, no difference in 30-day mortality or length of stay vs single shot (M-18, D-52)",
};
sources["lit-link2026"] = {
  id: "lit-link2026",
  title:
    "Link BC, Haefeli PC, Rohner-Spengler M, van de Wall B, Beeres FJP. Perioperative management of trochanteric femoral fractures: fasting, fluid therapy and multimodal pain management (in German). Unfallchirurgie 2026;129(10):675–683. PMID 42545487",
  version: "Link et al., Unfallchirurgie 2026",
  url: "https://doi.org/10.1007/s00113-026-01732-9",
  checked: "2026-12-09",
  scope:
    "Narrative review (English abstract read): nerve blocks reduce pain, opioid use and delirium; continuous catheters are attractive when the wait for surgery is long (M-18, D-52)",
};
sources["lit-brodsky2005"] = {
  id: "lit-brodsky2005",
  title:
    "Brodsky JB, Lemmens HJM, Collins JS, et al. Nitrous oxide and laparoscopic bariatric surgery. Obes Surg 2005;15(4):494–496. PMID 15946427",
  version: "Brodsky et al., Obes Surg 2005",
  url: "https://doi.org/10.1381/0960892053723286",
  checked: "2026-12-09",
  scope:
    "50 patients randomized to N₂O or air: surgeons could not tell which was used at 30, 60 or 90 min, so no noticeable bowel distension in shorter laparoscopic cases (M-18, D-52)",
};
sources["lit-pant2014"] = {
  id: "lit-pant2014",
  title:
    "Pant S, Bokor DJ, Low AK. Cerebral oxygenation using near-infrared spectroscopy in the beach-chair position during shoulder arthroscopy under general anesthesia. Arthroscopy 2014;30(11):1520–1527. PMID 25108906",
  version: "Pant et al., Arthroscopy 2014",
  url: "https://doi.org/10.1016/j.arthro.2014.05.042",
  checked: "2026-12-09",
  scope:
    "Systematic review, 9 studies (339 patients, level III–IV): cerebral desaturation in 28.8% of beach-chair cases, rising with head elevation; MAP must be measured correctly to protect cerebral perfusion (M-18, D-52)",
};
sources["lit-marjanovic2017"] = {
  id: "lit-marjanovic2017",
  title:
    "Marjanovic V, Budic I, Stevic M, Simic D. A comparison of three different volumes of levobupivacaine for caudal block in children undergoing orchidopexy and inguinal hernia repair. Med Princ Pract 2017;26(4):331–336. PMID 28437787",
  version: "Marjanovic et al., Med Princ Pract 2017",
  url: "https://doi.org/10.1159/000475936",
  checked: "2026-12-09",
  scope:
    "40 children aged 1–7 years randomized to 0.6, 0.8 or 1.0 mL/kg of 0.25% levobupivacaine: same intra- and postoperative analgesia (M-18, D-52)",
};
sources["lit-gonvers2021"] = {
  id: "lit-gonvers2021",
  title:
    "Gonvers E, El-Boghdadly K, Grape S, Albrecht E. Efficacy and safety of intrathecal morphine for analgesia after lower joint arthroplasty: a systematic review and meta-analysis with meta-regression and trial sequential analysis. Anaesthesia 2021;76(12):1648–1658. PMID 34448492",
  version: "Gonvers et al., Anaesthesia 2021",
  url: "https://doi.org/10.1111/anae.15569",
  checked: "2026-12-09",
  scope:
    "29 RCTs, 1814 hip or knee arthroplasties under spinal: intrathecal morphine cut rest pain at 8–12 h by 1.7/10 with no dose difference; PONV rose above 100 mcg; no more respiratory depression. 100 mcg is the analgesic ceiling (M-18, D-52)",
};
sources["lit-anger2021"] = {
  id: "lit-anger2021",
  title:
    "Anger M, Valovska T, Beloeil H, et al.; PROSPECT Working Group and ESRA. PROSPECT guideline for total hip arthroplasty: a systematic review and procedure-specific postoperative pain management recommendations. Anaesthesia 2021;76(8):1082–1097. PMID 34015859",
  version: "PROSPECT THA, Anaesthesia 2021",
  url: "https://doi.org/10.1111/anae.15498",
  checked: "2026-12-09",
  scope:
    "108 RCTs and 21 meta-analyses: paracetamol, NSAID or COX-2 inhibitor and dexamethasone 8–10 mg; fascia iliaca block or local infiltration recommended; epidural, femoral and lumbar plexus blocks and gabapentinoids not recommended; intrathecal morphine 0.1 mg may be used (M-18, D-52)",
};
sources["lit-khoury2024"] = {
  id: "lit-khoury2024",
  title:
    "Khoury S, Zabihi-Pour D, Davidson J, et al. The safety of the laryngeal mask airway in adenotonsillectomy: a systematic review and meta-analysis. J Otolaryngol Head Neck Surg 2024;53:19160216241263851. PMID 38899617",
  version: "Khoury et al., J Otolaryngol Head Neck Surg 2024",
  url: "https://doi.org/10.1177/19160216241263851",
  checked: "2026-12-09",
  scope:
    "12 studies, 4176 patients: LMA vs tube in adenotonsillectomy showed no difference in respiratory adverse events or desaturation; shorter surgery and emergence; 8% converted to a tube (M-18, D-52)",
};
sources["lit-brott2026"] = {
  id: "lit-brott2026",
  title:
    "Brott TG, Howard G, Lal BK, et al.; CREST-2 Investigators. Medical management and revascularization for asymptomatic carotid stenosis. N Engl J Med 2026;394(3):219–231. PMID 41269206",
  version: "CREST-2, N Engl J Med 2026",
  url: "https://doi.org/10.1056/NEJMoa2508800",
  checked: "2026-12-09",
  scope:
    "Two parallel RCTs in asymptomatic stenosis of 70% or more (2485 patients): stenting plus intensive medical therapy lowered 4-year stroke or death vs medical therapy alone (2.8 vs 6.0%); endarterectomy did not (3.7 vs 5.3%, P = 0.24) (M-18, D-52)",
};
sources["lit-ramgolam2018"] = {
  id: "lit-ramgolam2018",
  title:
    "Ramgolam A, Hall GL, Zhang G, Hegarty M, von Ungern-Sternberg BS. Inhalational versus intravenous induction of anesthesia in children with a high risk of perioperative respiratory adverse events: a randomized controlled trial. Anesthesiology 2018;128(6):1065–1074. PMID 29498948",
  version: "Ramgolam et al., Anesthesiology 2018",
  url: "https://doi.org/10.1097/ALN.0000000000002152",
  checked: "2026-12-09",
  scope:
    "300 children aged 0–8 years with two or more respiratory risk factors: IV propofol induction had fewer perioperative respiratory adverse events than sevoflurane (26 vs 43%; at induction 11 vs 32%) (M-18, D-52)",
};
sources["lit-porter2020"] = {
  id: "lit-porter2020",
  title:
    "Porter LL, Blaauwendraad SM, Pieters BM. Respiratory and hemodynamic perioperative adverse events in intravenous versus inhalational induction in pediatric anesthesia: a systematic review and meta-analysis. Paediatr Anaesth 2020;30(8):859–866. PMID 32358815",
  version: "Porter et al., Paediatr Anaesth 2020",
  url: "https://doi.org/10.1111/pan.13904",
  checked: "2026-12-09",
  scope:
    "Four RCTs: more respiratory events with inhalational induction, especially with several risk factors, but the pooled difference was not significant and data were heterogeneous (M-18, D-52)",
};
sources["lit-velur2026"] = {
  id: "lit-velur2026",
  title:
    "Velur PL, Velur V, Gong M. Diagnostic accuracy of somatosensory evoked potentials in lumbar spine surgery: a systematic review and meta-analysis. Clin Neurophysiol Pract 2026;11:579–588. PMID 42518974",
  version: "Velur et al., Clin Neurophysiol Pract 2026",
  url: "https://doi.org/10.1016/j.cnp.2026.07.005",
  checked: "2026-12-09",
  scope:
    "Five studies, 1017 lumbar spine patients: SSEP sensitivity 36% and specificity 92% for new deficits; irreversible changes carry the weight; adding MEP and EMG recommended where motor roots are at risk (M-18, D-52)",
};
sources["lit-aaronson2009"] = {
  id: "lit-aaronson2009",
  title:
    "Aaronson DS, Walsh TJ, Smith JF, Davies BJ, Hsieh MH, Konety BR. Meta-analysis: does lidocaine gel before flexible cystoscopy provide pain relief? BJU Int 2009;104(4):506–509. PMID 19239453",
  version: "Aaronson et al., BJU Int 2009",
  url: "https://doi.org/10.1111/j.1464-410X.2009.08417.x",
  checked: "2026-12-09",
  scope:
    "Four RCTs, 411 men: intraurethral lidocaine gel vs plain lubricant made moderate-to-severe pain during flexible cystoscopy less likely (OR 1.7 for no such pain) (M-18, D-52)",
};
sources["barash9-ch51"] = {
  id: "barash9-ch51",
  title:
    "Barash, Cullen, and Stoelting's Clinical Anesthesia, 9th ed., chapter 51 (Anesthesia for Orthopedic Surgery)",
  version:
    "Wolters Kluwer 2024; ch 51, knee positioning and blood loss, analgesia for total knee arthroplasty, Table 51-4, ambulatory knee surgery, ACL reconstruction, tourniquets",
  url: "",
  checked: "2026-12-09",
  scope:
    "Knee arthroscopy and ACL reconstruction: neuraxial vs GA for ambulatory knee surgery, short-acting spinal drugs and transient neurologic symptoms, adductor canal block preferred over femoral for ACL, IPACK, tourniquet pressure (100 mm Hg above systolic for the thigh, 50 for the arm), 2 h limit and deflation effects (read 9 Dec 2026, M-08c)",
};
sources["lit-gebhardt2018"] = {
  id: "lit-gebhardt2018",
  title:
    "Gebhardt V, Zawierucha V, Schöffski O, Schwarz A, Weiss C, Schmittner MD. Spinal anaesthesia with chloroprocaine 1% versus total intravenous anaesthesia for outpatient knee arthroscopy: a randomised controlled trial. Eur J Anaesthesiol 2018;35(10):774–781. PMID 29521661",
  version: "Gebhardt et al., Eur J Anaesthesiol 2018",
  url: "https://doi.org/10.1097/EJA.0000000000000794",
  checked: "2026-12-09",
  scope:
    "50 outpatients: spinal chloroprocaine 1% 40 mg reached discharge criteria sooner than propofol-sufentanil TIVA with an LMA (117 vs 142 min), cost less and left patients more comfortable (M-08c, D-52)",
};
sources["lit-wesselink2022"] = {
  id: "lit-wesselink2022",
  title:
    "Wesselink EJ, Koopman SJ, van der Vegt R, et al. ED90 of spinal 2-chloroprocaine 1% in ambulatory knee arthroscopy up to 45 min: a randomized biased-coin up-and-down sequential allocation trial. Reg Anesth Pain Med 2022;47(4):212–216. PMID 35027477",
  version: "Wesselink et al., Reg Anesth Pain Med 2022",
  url: "https://doi.org/10.1136/rapm-2021-103089",
  checked: "2026-12-09",
  scope:
    "ED90 of plain 2-chloroprocaine 1% for knee arthroscopy up to 45 min: 27.8 mg; 28 mg worked in 49 of 50; motor recovery median 60 min, discharge about 2.9 h (M-08c, D-52)",
};
sources["lit-smith2020"] = {
  id: "lit-smith2020",
  title:
    "Smith JH, Belk JW, Kraeutler MJ, Houck DA, Scillia AJ, McCarty EC. Adductor canal versus femoral nerve block after anterior cruciate ligament reconstruction: a systematic review of level I randomized controlled trials. Arthroscopy 2020;36(7):1973–1980. PMID 32315764",
  version: "Smith et al., Arthroscopy 2020",
  url: "https://doi.org/10.1016/j.arthro.2020.03.040",
  checked: "2026-12-09",
  scope:
    "Five level I RCTs, 442 patients: similar analgesic use in the first 24 h; three trials found better quadriceps function at 24–48 h with the adductor canal block (M-08c, D-52)",
};
sources["lit-fernandez2025"] = {
  id: "lit-fernandez2025",
  title:
    "Fernandez CF, Angeles BS. Comparison of analgesic efficiency between local infiltration of a long-acting analgesic and regional nerve block among patients undergoing arthroscopic anterior cruciate ligament reconstruction: meta-analysis of randomized controlled trials. Clin Orthop Surg 2025;17(2):228–237. PMID 40170781",
  version: "Fernandez and Angeles, Clin Orthop Surg 2025",
  url: "https://doi.org/10.4055/cios23149",
  checked: "2026-12-09",
  scope:
    "Eight RCTs: long-acting local infiltration matched regional nerve blocks for pain at 0, 24 and 48 h and for opioid use after ACL reconstruction, without motor weakness (M-08c, D-52)",
};
sources["lit-smith2019"] = {
  id: "lit-smith2019",
  title:
    "Smith ZL, Mullady DK, Lang GD, et al. A randomized controlled trial evaluating general endotracheal anesthesia versus monitored anesthesia care and the incidence of sedation-related adverse events during ERCP in high-risk patients. Gastrointest Endosc 2019;89(4):855–862. PMID 30217726",
  version: "Smith et al., Gastrointest Endosc 2019",
  url: "https://doi.org/10.1016/j.gie.2018.09.001",
  checked: "2026-12-09",
  scope:
    "200 ERCP patients at high risk (STOP-BANG 3 or more, ascites, BMI 35 or more, chronic lung disease, ASA over 3, Mallampati 4, heavy alcohol use): sedation-related events 51.5% with propofol MAC vs 9.9% with a tube; 10.1% of MAC cases converted; no difference in cannulation or times (M-08c, D-52)",
};
sources["lit-wilson2007"] = {
  id: "lit-wilson2007",
  title:
    "Wilson W, Taubert KA, Gewitz M, et al. Prevention of infective endocarditis: guidelines from the American Heart Association. J Am Dent Assoc 2007;138(6):739–760 (also Circulation 2007). PMID 17545263",
  version: "AHA infective endocarditis guideline, 2007",
  url: "https://doi.org/10.14219/jada.archive.2007.0262",
  checked: "2026-12-09",
  scope:
    "Antibiotics solely to prevent endocarditis are not recommended for gastrointestinal or genitourinary procedures (M-08c, D-52)",
};
sources["lit-brand2010"] = {
  id: "lit-brand2010",
  title:
    "Brand M, Bizos D, O'Farrell P. Antibiotic prophylaxis for patients undergoing elective endoscopic retrograde cholangiopancreatography. Cochrane Database Syst Rev 2010;(10):CD007345. PMID 20927758",
  version: "Brand et al., Cochrane review 2010",
  url: "https://doi.org/10.1002/14651858.CD007345.pub2",
  checked: "2026-12-09",
  scope:
    "Nine RCTs, 1573 patients: prophylaxis reduced bacteremia; cholangitis and sepsis effects held only in fixed-effect models; no benefit for cholangitis when the first ERCP relieved the obstruction (M-08c, D-52)",
};
sources["lit-merchan2022"] = {
  id: "lit-merchan2022",
  title:
    "Merchan MFS, de Moura DTH, de Oliveira GHP, et al. Antibiotic prophylaxis to prevent complications in endoscopic retrograde cholangiopancreatography: a systematic review and meta-analysis of randomized controlled trials. World J Gastrointest Endosc 2022;14(11):718–730. PMID 36438881",
  version: "Merchan et al., World J Gastrointest Endosc 2022",
  url: "https://doi.org/10.4253/wjge.v14.i11.718",
  checked: "2026-12-09",
  scope:
    "Ten RCTs, 1757 elective ERCP patients: prophylaxis cut bacteremia by 7% but not cholangitis, sepsis, pancreatitis or mortality (M-08c, D-52)",
};
sources["lit-daza2018"] = {
  id: "lit-daza2018",
  title:
    "Daza JF, Tan CM, Fielding RJ, Brown A, Farrokhyar F, Yang I. Propofol administration by endoscopists versus anesthesiologists in gastrointestinal endoscopy: a systematic review and meta-analysis of patient safety outcomes. Can J Surg 2018;61(4):226–236. PMID 30067180",
  version: "Daza et al., Can J Surg 2018",
  url: "https://doi.org/10.1503/cjs.008117",
  checked: "2026-12-09",
  scope:
    "Five studies, mostly ASA I–II: endoscopist propofol did not raise airway interventions or hypotension but raised bradycardia (OR 3.7) and awareness with recall (OR 20) (M-08c, D-52)",
};
sources["lit-johnson2025"] = {
  id: "lit-johnson2025",
  title:
    "Johnson G, Okoli GN, Askin N, Abou-Setta AM, Singh H. Propofol for sedation during colonoscopy. Cochrane Database Syst Rev 2025;10:CD006268. PMID 41147535",
  version: "Johnson et al., Cochrane review 2025",
  url: "https://doi.org/10.1002/14651858.CD006268.pub3",
  checked: "2026-12-09",
  scope:
    "33 RCTs, 12,485 participants: propofol may shorten recovery and improve satisfaction vs opioid-benzodiazepine sedation; non-anesthesiologist vs anesthesiologist propofol made little difference to completion or satisfaction (3 RCTs) (M-08c, D-52)",
};
sources["lit-bheemreddy2006"] = {
  id: "lit-bheemreddy2006",
  title:
    "BheemReddy S, Messineo F, Roychoudhury D. Methemoglobinemia following transesophageal echocardiography: a case report and review. Echocardiography 2006;23(4):319–321. PMID 16640711",
  version: "BheemReddy et al., Echocardiography 2006",
  url: "https://doi.org/10.1111/j.1540-8175.2006.00159.x",
  checked: "2026-12-09",
  scope:
    "Topical benzocaine for oropharyngeal anesthesia can cause methemoglobinemia (65 reported cases by 2006); untreated it can cause cardiopulmonary compromise, neurologic injury and death; dose, recognition and treatment matter (M-08c)",
};
sources["lit-jacobs2020"] = {
  id: "lit-jacobs2020",
  title:
    "Jacobs A, Lemoine A, Joshi GP, Van de Velde M, Bonnet F; PROSPECT Working Group. PROSPECT guideline for oncological breast surgery: a systematic review and procedure-specific postoperative pain management recommendations. Anaesthesia 2020;75(5):664–673. PMID 31984479",
  version: "PROSPECT breast surgery, Anaesthesia 2020",
  url: "https://doi.org/10.1111/anae.14964",
  checked: "2026-12-09",
  scope:
    "53 RCTs and 9 meta-analyses: paracetamol and NSAID, preoperative gabapentin and dexamethasone; for major breast surgery a paravertebral or Pecs block and/or wound infiltration; opioids as rescue (M-08c, D-52)",
};
sources["lit-jin2020"] = {
  id: "lit-jin2020",
  title:
    "Jin Z, Durrands T, Li R, Gan TJ, Lin J. Pectoral block versus paravertebral block: a systematic review, meta-analysis and trial sequential analysis. Reg Anesth Pain Med 2020;45(9):727–732. PMID 32727818",
  version: "Jin et al., Reg Anesth Pain Med 2020",
  url: "https://doi.org/10.1136/rapm-2020-101512",
  checked: "2026-12-09",
  scope:
    "10 RCTs (252 Pecs, 250 paravertebral): no difference in 24 h opioid use or time to rescue analgesia for mastectomy; choose by skill and institutional practice (M-08c, D-52)",
};
sources["mm7-ch37"] = {
  id: "mm7-ch37",
  title:
    "Morgan & Mikhail's Clinical Anesthesiology, 7th ed., chapter 37 (Anesthesia for Otolaryngology–Head & Neck Surgery)",
  version: "McGraw Hill 2022; ch 37, key concepts",
  url: "",
  checked: "2026-12-09",
  scope:
    "Airway fire is the greatest concern of laser airway surgery: FiO₂ under 30% if tolerated and no combustible material in the airway; with serious airway concern, awake or spontaneously breathing intubation with equipment and people for an emergency tracheostomy immediately available (read 9 Dec 2026, M-08c)",
};
sources["lit-gorphe2014"] = {
  id: "lit-gorphe2014",
  title:
    "Gorphe P, Sarfati B, Janot F, et al. Airway fire during tracheostomy. Eur Ann Otorhinolaryngol Head Neck Dis 2014;131(3):197–199. PMID 24703002",
  version: "Gorphe et al., Eur Ann Otorhinolaryngol Head Neck Dis 2014",
  url: "https://doi.org/10.1016/j.anorl.2013.07.001",
  checked: "2026-12-09",
  scope:
    "25 airway fires during tracheostomy reported in the literature, plus a case: 100% oxygen in the tube ignited when monopolar diathermy opened the trachea, with severe respiratory failure and multiple laryngotracheal stenoses (M-08c, D-52)",
};
sources["lit-ho2007"] = {
  id: "lit-ho2007",
  title:
    "Ho AM-H, Wan S, Karmakar MK. Flooding with carbon dioxide prevents airway fire induced by diathermy during open tracheostomy. J Trauma 2007;63(1):228–231. PMID 17622897",
  version: "Ho et al., J Trauma 2007",
  url: "https://doi.org/10.1097/TA.0b013e31805f7011",
  checked: "2026-12-09",
  scope:
    "Pigs ventilated with pure oxygen (cuff deflated): diathermy through the trachea caused fire 5 of 5 times without CO₂ flooding of the field and 0 of 5 with it (M-08c, D-52)",
};
sources["lit-herniasurge2018"] = {
  id: "lit-herniasurge2018",
  title:
    "HerniaSurge Group. International guidelines for groin hernia management. Hernia 2018;22(1):1–165. PMID 29330835",
  version: "HerniaSurge international guideline, 2018",
  url: "https://doi.org/10.1007/s10029-017-1668-x",
  checked: "2026-12-09",
  scope:
    "Endorsed by the five continental hernia societies, the International Endo Hernia Society and the EAES: no antibiotic prophylaxis for average-risk open repair and never in laparo-endoscopic repair; local anesthesia recommended for open repair by experienced surgeons; GA suggested over regional at 65 or older; day surgery for most (M-08c, D-52). The 2023 update (Stabilini et al., BJS Open, doi 10.1093/bjsopen/zrad080) was not read in full",
};
sources["lit-donmez2024"] = {
  id: "lit-donmez2024",
  title:
    "Donmez T, Tulubas EK, Bostanci I. Laparoscopic totally extraperitoneal inguinal hernia repair under combined spinal epidural anesthesia versus general anesthesia. Surg Laparosc Endosc Percutan Tech 2024;34(6):566–570. PMID 39632424",
  version: "Donmez et al., Surg Laparosc Endosc Percutan Tech 2024",
  url: "https://doi.org/10.1097/SLE.0000000000001314",
  checked: "2026-12-09",
  scope:
    "Retrospective, 81 TEP repairs: combined spinal-epidural gave lower pain scores and analgesic need than GA, the same surgical time, longer anesthesia time (80 vs 60 min) and post-dural puncture headache in 15% (M-08c, D-52)",
};
sources["lit-mann1975"] = {
  id: "lit-mann1975",
  title:
    "Mann T, McLaurin L, Grossman W, Craige E. Assessing the hemodynamic severity of acute aortic regurgitation due to infective endocarditis. N Engl J Med 1975;293(3):108–113. PMID 1134517",
  version: "Mann et al., N Engl J Med 1975",
  url: "https://doi.org/10.1056/NEJM197507172930302",
  checked: "2026-12-09",
  scope:
    "Nine patients with acute AR from endocarditis: LV pressure exceeded left atrial pressure in late diastole and closed the mitral valve early, the degree of early closure tracking the rise in LVEDP (M-08c, D-52)",
};
sources["lit-alan2002"] = {
  id: "lit-alan2002",
  title:
    "Alan S, Ulgen MS, Ozdemir K, Keles T, Toprak N. Reliability and efficacy of metoprolol and diltiazem in patients having mild to moderate mitral stenosis with sinus rhythm. Angiology 2002;53(5):575–581. PMID 12365866",
  version: "Alan et al., Angiology 2002",
  url: "https://doi.org/10.1177/000331970205300512",
  checked: "2026-12-09",
  scope:
    "Randomized, 80 outpatients with mild to moderate MS in sinus rhythm: IV metoprolol 5 mg then oral metoprolol lowered peak and mean transmitral gradients and relieved dyspnea; diltiazem did neither (M-08c, D-52). Not a surgical population",
};
sources["lit-klein2001"] = {
  id: "lit-klein2001",
  title:
    "Klein AL, Grimm RA, Murray RD, et al. Use of transesophageal echocardiography to guide cardioversion in patients with atrial fibrillation. N Engl J Med 2001;344(19):1411–1420. PMID 11346805",
  version: "ACUTE trial, N Engl J Med 2001",
  url: "https://doi.org/10.1056/NEJM200105103441901",
  checked: "2026-12-09",
  scope:
    "Randomized, 1222 patients with AF over 2 days: TEE-guided cardioversion after a short period of anticoagulation had the same embolic rate as 3 weeks of warfarin first (0.8% vs 0.5%), less bleeding and earlier cardioversion (M-08c, D-52)",
};

sources["lit-vermeylen2018"] = {
  id: "lit-vermeylen2018",
  title:
    "Vermeylen K, Soetens F, Leunen I, et al. The effect of the volume of supra-inguinal injected solution on the spread of the injectate under the fascia iliaca: a preliminary study. J Anesth 2018;32(6):908–913. PMID 30250982",
  version: "Vermeylen et al., J Anesth 2018",
  url: "https://doi.org/10.1007/s00540-018-2558-9",
  checked: "2026-12-10",
  scope:
    "Cadaver CT and dissection, 7 sides: about 40 mL above the inguinal ligament reached the femoral, obturator and lateral femoral cutaneous nerves (M-18, D-52)",
};

sources["lit-cho2024"] = {
  id: "lit-cho2024",
  title:
    "Cho TH, Jun B, Yang HM, Kim SH. Comparison of dye spread pattern and nerve involvement between suprainguinal and infrainguinal fascia iliaca blocks with different injectate volumes: a cadaveric evaluation. Medicina (Kaunas) 2024;60(9):1391. PMID 39336432",
  version: "Cho et al., Medicina 2024",
  url: "https://doi.org/10.3390/medicina60091391",
  checked: "2026-12-10",
  scope:
    "Cadaver, 12 injections: at 30 mL neither approach stained the obturator nerve; 60 mL did so only above the ligament; below it more volume spread only distally (M-18, D-52)",
};

sources["lit-mitchell2019"] = {
  id: "lit-mitchell2019",
  title:
    "Mitchell RB, Archer SM, Ishman SL, et al. Clinical practice guideline: tonsillectomy in children (update). Otolaryngol Head Neck Surg 2019;160(1 suppl):S1–S42. PMID 30798778",
  version: "AAO-HNS guideline, 2019",
  url: "https://doi.org/10.1177/0194599818801757",
  checked: "2026-12-10",
  scope:
    "Overnight inpatient monitoring after tonsillectomy for children under 3 years or with severe OSA (AHI 10 or more, SpO2 nadir under 80%, or both) (M-18, D-52)",
};

sources["lit-fearn2002"] = {
  id: "lit-fearn2002",
  title:
    "Fearn SJ, Mortimer AJ, Faragher EB, McCollum CN. Carotid sinus nerve blockade during carotid surgery: a randomised controlled trial. Eur J Vasc Endovasc Surg 2002;24(6):480–484. PMID 12443741",
  version: "Fearn et al., Eur J Vasc Endovasc Surg 2002",
  url: "https://doi.org/10.1053/ejvs.2002.1779",
  checked: "2026-12-10",
  scope:
    "Double-blind RCT, 80 patients: 5 mL 1% lidocaine at the carotid sinus nerve gave no benefit in treated hypertensives and marginal effects in normotensives (M-18, D-52)",
};

sources["lit-ajduk2011"] = {
  id: "lit-ajduk2011",
  title:
    "Ajduk M, Tudorić I, Sarlija M, et al. Effect of carotid sinus nerve blockade on hemodynamic stability during carotid endarterectomy under local anesthesia. J Vasc Surg 2011;54(2):386–393. PMID 21658884",
  version: "Ajduk et al., J Vasc Surg 2011",
  url: "https://doi.org/10.1016/j.jvs.2011.02.036",
  checked: "2026-12-10",
  scope:
    "RCT, 120 patients: 2 mL 1% lidocaine at the carotid sinus vs saline vs nothing; no difference in blood pressure, heart rate or vasoactive drug use for 12 h (M-18, D-52)",
};

sources["lit-chandrasekhar2013"] = {
  id: "lit-chandrasekhar2013",
  title:
    "Chandrasekhar SS, Randolph GW, Seidman MD, et al. Clinical practice guideline: improving voice outcomes after thyroid surgery. Otolaryngol Head Neck Surg 2013;148(6 suppl):S1–S37. PMID 23733893",
  version: "AAO-HNS guideline, 2013",
  url: "https://doi.org/10.1177/0194599813487301",
  checked: "2026-12-10",
  scope:
    "Examine vocal fold mobility before surgery for impaired voice, invasive cancer or prior neck surgery, and after surgery when the voice changes; tell the anesthesiologist of an abnormal preoperative exam (M-18, D-52)",
};

sources["lit-zhou2019"] = {
  id: "lit-zhou2019",
  title:
    "Zhou Y, Chen M, Zhang Y, et al. Ilioinguinal/iliohypogastric nerve block versus transversus abdominis plane block for pain management following inguinal hernia repair surgery: a systematic review and meta-analysis of randomized controlled trials. Medicine (Baltimore) 2019;98(42):e17545. PMID 31626118",
  version: "Zhou et al., Medicine 2019",
  url: "https://doi.org/10.1097/MD.0000000000017545",
  checked: "2026-12-10",
  scope:
    "Six RCTs, 632 adults: same opioid use, rescue timing, PONV and complications; lower pain at 6 and 8 h with ilioinguinal/iliohypogastric block than TAP (M-18, D-52)",
};

sources["lit-minakaran2020"] = {
  id: "lit-minakaran2020",
  title:
    "Minakaran N, Ezra DG, Allan BD. Topical anaesthesia plus intracameral lidocaine versus topical anaesthesia alone for phacoemulsification cataract surgery in adults. Cochrane Database Syst Rev 2020;7:CD005276. PMID 35658539",
  version: "Cochrane review, 2020",
  url: "https://doi.org/10.1002/14651858.CD005276.pub4",
  checked: "2026-12-10",
  scope:
    "13 RCTs, 2388 eyes: intracameral lidocaine 0.5-1% added to topical drops lowered intraoperative pain (odds of any pain 0.40); no change in endothelial cell loss or postoperative pain (M-18, D-52)",
};

sources["lit-asa-povl2019"] = {
  id: "lit-asa-povl2019",
  title:
    "American Society of Anesthesiologists Task Force on Perioperative Visual Loss, North American Neuro-Ophthalmology Society, Society for Neuroscience in Anesthesiology and Critical Care. Practice advisory for perioperative visual loss associated with spine surgery 2019. Anesthesiology 2019;130(1):12–30. PMID 30531555",
  version: "ASA practice advisory, 2019",
  url: "https://doi.org/10.1097/ALN.0000000000002503",
  checked: "2026-12-10",
  scope:
    "Evidence on hypotension and ischemic optic neuropathy is equivocal; decide deliberate hypotension case by case in high-risk patients, only when anesthesiologist and surgeon agree it is essential; treat prolonged significant decreases in blood pressure (M-18, D-52)",
};

sources["lit-urick2022"] = {
  id: "lit-urick2022",
  title:
    "Urick D, Sciavolino B, Wang TY, et al. Perioperative outcomes of general versus spinal anesthesia in the lumbar spine surgery population: a systematic review and meta-analysis of data from 2005 through 2021. J Clin Orthop Trauma 2022;30:101923. PMID 35755932",
  version: "Urick et al., J Clin Orthop Trauma 2022",
  url: "https://doi.org/10.1016/j.jcot.2022.101923",
  checked: "2026-12-10",
  scope:
    "12 studies, 2796 patients, one- to three-level lumbar decompression or fusion: spinal anesthesia had shorter operative time, less blood loss, less PONV and shorter stay; a viable alternative to general anesthesia (M-18, D-52)",
};

sources["lit-rajjoub2024"] = {
  id: "lit-rajjoub2024",
  title:
    "Rajjoub R, Ghaith AK, El-Hajj VG, et al. Comparative outcomes of awake spine surgery under spinal versus general anesthesia: a comprehensive systematic review and meta-analysis. Eur Spine J 2024;33(3):985–1000. PMID 38110776",
  version: "Rajjoub et al., Eur Spine J 2024",
  url: "https://doi.org/10.1007/s00586-023-08071-y",
  checked: "2026-12-10",
  scope:
    "38 studies, 7820 patients, mostly single-level lumbar: spinal anesthesia had shorter stay and operations, fewer complications, less PONV and urinary retention (M-18, D-52)",
};

sources["lit-tankisi2007"] = {
  id: "lit-tankisi2007",
  title:
    "Tankisi A, Cold GE. Optimal reverse Trendelenburg position in patients undergoing craniotomy for cerebral tumors. J Neurosurg 2007;106(2):239–244. PMID 17410706",
  version: "Tankisi and Cold, J Neurosurg 2007",
  url: "https://doi.org/10.3171/jns.2007.106.2.239",
  checked: "2026-12-10",
  scope:
    "53 supine supratentorial craniotomies: subdural ICP, MAP and jugular pressure fell with each 5 degrees of reverse Trendelenburg to 15; dural tension improved up to 10 degrees; CPP fell at 10 and 15; 15 degrees optimal for most (ICP lowest with CPP 60 mm Hg or more) (M-18, D-52)",
};

sources["lit-haure2003"] = {
  id: "lit-haure2003",
  title:
    "Haure P, Cold GE, Hansen TM, Larsen JR. The ICP-lowering effect of 10 degrees reverse Trendelenburg position during craniotomy is stable during a 10-minute period. J Neurosurg Anesthesiol 2003;15(4):297–301. PMID 14508169",
  version: "Haure et al., J Neurosurg Anesthesiol 2003",
  url: "https://doi.org/10.1097/00008506-200310000-00001",
  checked: "2026-12-10",
  scope:
    "15 supratentorial craniotomies: 10 degrees reverse Trendelenburg lowered subdural pressure (10.9 to 7.3 mm Hg) and dural tension within 1 minute without lowering CPP, stable over 10 minutes (M-18, D-52)",
};

// J-K07 (read 12 December 2026).
sources["ehrenwerth2-ch32"] = {
  id: "ehrenwerth2-ch32",
  title:
    "Anesthesia Equipment: Principles and Applications, 2nd ed., chapter 32 (Machine Checkout and Quality Assurance)",
  version:
    "Ehrenwerth, Eisenkraft, Berry; Elsevier 2013; ch 32, Table 32-1 (summary of the 2008 ASA Recommendations for Pre-Anesthesia Checkout Procedures) and the rationale for items 1–15",
  url: "",
  checked: "2026-12-12",
  scope:
    "15 daily checkout items, 8 of them repeated before each case; pipeline 50–55 psig; circuit leak test about 30 cm H2O held 10 s or more; oxygen monitor 21% in room air and over 90% after a flush; low-oxygen alarm 25–30%; a full E cylinder may last about 30 min with an oxygen-driven ventilator; the department adapts the list to its machines",
};

// J-K32 (read 12 December 2026).
sources["barash9-ch5"] = {
  id: "barash9-ch5",
  title:
    "Barash, Cullen, and Stoelting's Clinical Anesthesia, 9th ed., chapter 5 (Electrical Safety and Fires in the Operating Room)",
  version:
    "Wolters Kluwer 2024; ch 5, Table 5-5 (fire-risk assessment), Table 5-6 (air:oxygen ratio and delivered oxygen), the 2013 ASA fire advisory summary and the 2013 closed claims analysis",
  url: "",
  checked: "2026-12-12",
  scope:
    "Four time-out questions, 3 or more high risk; alcohol prep dries at least 3 minutes; oxygen at the field 30% or less, or secure the airway; 7 air to 1 oxygen gives about 30%; electrosurgery ignited 90% of closed-claims fires, 81% under MAC or regional, 85% head, neck or upper chest",
};

// J-K31 (read 12 December 2026).
sources["millers-basics8-ch19"] = {
  id: "millers-basics8-ch19",
  title:
    "Miller's Basics of Anesthesia, 8th ed., chapter 19 (Patient Positioning and Associated Risks)",
  version:
    "Pardo (ed.); Elsevier 2023; ch 19 (Breyer), Boxes 19.1–19.4 quoting the ASA Practice Advisory for the Prevention of Perioperative Peripheral Neuropathies 2018 (Anesthesiology 2018;128:11–26)",
  url: "",
  checked: "2026-12-12",
  scope:
    "Supine, lithotomy, lateral, prone, sitting and robotic positioning checks; arm abduction under 90°; axillary roll caudal to the axilla; two fingerbreadths chin to sternum; ulnar neuropathy 0.04–0.5%; lithotomy nerve injury with cases over 2 hours; pressure injuries mostly after 3 hours; Tc-MEP bite injury 0.14%; visual loss up to 0.09% after prone spine surgery",
};

// J-K26 (read 12 December 2026).
sources["barash9-ch54"] = {
  id: "barash9-ch54",
  title:
    "Barash, Cullen, and Stoelting's Clinical Anesthesia, 9th ed., chapter 54 (Postanesthesia Recovery)",
  version:
    "Wolters Kluwer 2024; ch 54, Table 54-1 (components of the PACU admission report), Table 54-2 (modified Aldrete score and PADS), admission monitoring, discharge criteria, hypothermia and shivering",
  url: "",
  checked: "2026-12-12",
  scope:
    "Handoff report contents; vital signs every 5 min for 15 min, then every 15 min; pulse oximetry and at least one ECG lead; capnography for ventilated or at-risk patients; observe 15 min after the last IV opioid or sedative and 15 min off oxygen; vital signs steady 15 min; no mandatory minimum stay; temperature of at least 36 °C within 15 min of PACU admission (SCIP); hypothermia lengthens PACU stay 40–90 min; shivering raises oxygen consumption up to 200%",
};

sources["millers-basics8-ch39"] = {
  id: "millers-basics8-ch39",
  title:
    "Miller's Basics of Anesthesia, 8th ed., chapter 39 (Postanesthesia Recovery)",
  version:
    "Pardo (ed.); Elsevier 2023; ch 39, Boxes 39.1–39.12 and Tables 39.1 (modified Aldrete score, from Aldrete 1995) and 39.2 (PADS, from Marshall and Chung 1999), the 2013 ASA Practice Guidelines for Postanesthetic Care",
  url: "",
  checked: "2026-12-12",
  scope:
    "PACU complications up to 24% (nausea and vomiting 10%, airway support 7%, hypotension 3%); residual block 20–40% (56% in a 2015 study); pharyngeal function needs a TOF ratio over 0.9; laryngospasm: jaw thrust with CPAP, then succinylcholine 0.1–1 mg/kg IV or 4 mg/kg IM; hypoxemia, hypotension, hypertension, arrhythmia, oliguria, delirium and delayed emergence differentials; response expected within 60–90 min; naloxone 40 mcg every 2 min to 200 mcg, flumazenil 0.1–0.2 mg every min to 1 mg, physostigmine 1–4 mg; discharge score 9 or more",
};

sources["mm7-ch56"] = {
  id: "mm7-ch56",
  title:
    "Morgan & Mikhail's Clinical Anesthesiology, 7th ed., chapter 56 (Postanesthesia Care)",
  version:
    "Butterworth, Mackey, Wasnick; McGraw Hill 2022; ch 56, shivering and discharge criteria",
  url: "",
  checked: "2026-12-12",
  scope:
    "Observe 20–30 min after the last parenteral opioid; vital signs stable 15–30 min; meperidine 10–25 mg IV for shivering; a spinal or epidural block not resolving 6 h after the last local anesthetic dose needs prompt neurologic evaluation and imaging for hematoma; most patients meet discharge criteria within 60 min",
};

// J-K52 (read 12 December 2026).
sources["ehrenwerth2-ch14"] = {
  id: "ehrenwerth2-ch14",
  title:
    "Anesthesia Equipment: Principles and Applications, 2nd ed., chapter 14 (Temperature Monitoring)",
  version:
    "Ehrenwerth, Eisenkraft, Berry; Elsevier 2013; ch 14 (Parikh, Rosenberg): heat loss, effects of mild hypothermia, warming, monitoring sites, the Sessler guidelines endorsed by MHAUS, the ASA standard and the SCIP temperature measure",
  url: "",
  checked: "2026-12-12",
  scope:
    "Core drop 0.5–1.5 °C in 30 min, then about 0.3 °C/h; radiation then convection; under 1 °C cooling triples colon wound infection; vecuronium duration more than doubled by 2 °C; meperidine 12.5–25 mg IV for shivering; esophageal probe about 45 cm from the nose; core temperature in most general anesthetics over 30 min; keep above 36 °C; SCIP: 36 °C within 30 min before or 15 min after anesthesia end for cases of 60 min or more; 1 L room-temperature fluid or 1 cold unit lowers mean body temperature about 0.25 °C",
};

sources["mgh1-ch19"] = {
  id: "mgh1-ch19",
  title:
    "The MGH Textbook of Anesthetic Equipment, 1st ed., chapter 19 (Patient Warming Devices)",
  version:
    "Sandberg, Urman, Ehrenfeld (eds.); Elsevier 2011; ch 19: passive and active warming, prewarming, airway heat loss, Table 19-2 thermal injuries from warming devices, ASTM surface temperature limits",
  url: "",
  checked: "2026-12-12",
  scope:
    "Room at 26 °C reduced hypothermia in at-risk patients; warmed blankets add comfort, not heat; prewarming 15–30 min with forced air; forced air average contact 46 °C, maximum 48 °C, burns from a hose without its blanket and over ischemic limbs; circulating water average 42 °C, maximum 43 °C, burns at pressure points; resistive blankets as effective as forced air; fluid warmers up to 41 °C",
};

// J-K51 (read 12 December 2026).
sources["stoelting6-ch41"] = {
  id: "stoelting6-ch41",
  title:
    "Stoelting's Pharmacology and Physiology in Anesthetic Practice, 6th ed., chapter 41 (Antimicrobials, Antiseptics, Disinfectants, and Management of Perioperative Infection)",
  version:
    "Flood, Rathmell, Urman (eds); Wolters Kluwer 2022; ch 41, Table 41.1 (doses and redosing intervals) and Table 41.2 (agents by procedure), both reproduced from Bratzler et al., ASHP/IDSA/SIS/SHEA clinical practice guidelines for antimicrobial prophylaxis in surgery, Am J Health Syst Pharm 2013;70(3):195-283 (doi:10.2146/ajhp120568)",
  url: "",
  checked: "2026-12-12",
  scope:
    "Timing within 60 min (120 for vancomycin and fluoroquinolones), adult and pediatric doses, redosing intervals and after 1,500 mL blood loss, stopping within 24 h, agents and beta-lactam-allergy alternatives by procedure, 1% cephalosporin cross-reactivity, 90% of reported penicillin allergies unconfirmed, vancomycin only for MRSA or true allergy",
};

sources["barash9-ch8"] = {
  id: "barash9-ch8",
  title:
    "Barash, Cullen, and Stoelting's Clinical Anesthesia, 9th ed., chapter 8 (Inflammation, Wound Healing, and Infection)",
  version:
    "Wolters Kluwer 2024; ch 8, section on antibiotic prophylaxis and Table 8-5 (general recommendations)",
  url: "",
  checked: "2026-12-12",
  scope:
    "Bolus cefazolin 0-30 min before incision equally effective, vancomycin started within 120 min, dose finished 5 min before tourniquet inflation, redose after about half to one blood volume, penicillin allergy almost never a contraindication to cefazolin, record the reason when no antibiotic is given",
};

// J-K51a (read 12 December 2026; abstracts in PubMed, Himebauch full text in PMC).
sources["lit-himebauch2016"] = {
  id: "lit-himebauch2016",
  title:
    "Himebauch AS, Sankar WN, Flynn JM, et al. Skeletal muscle and plasma concentrations of cefazolin during complex paediatric spinal surgery. Br J Anaesth 2016;117(1):87–94. PMID 27317707",
  version:
    "Prospective pharmacokinetic study, 17 adolescents, posterior spinal fusion",
  url: "https://doi.org/10.1093/bja/aew032",
  checked: "2026-12-12",
  scope:
    "Cefazolin 30 mg/kg, repeated for long cases, kept unbound muscle levels above the MSSA target for 98.9% of operating time (58.3% for gram-negative targets): the guideline dose is not more than children need (J-K51a, D-52)",
};

sources["lit-decock2017"] = {
  id: "lit-decock2017",
  title:
    "De Cock PAJG, Mulla H, Desmet S, et al. Population pharmacokinetics of cefazolin before, during and after cardiopulmonary bypass to optimize dosing regimens for children undergoing cardiac surgery. J Antimicrob Chemother 2017;72(3):791–800. PMID 27999040",
  version:
    "Population pharmacokinetic study, 56 children aged 6 days to 15 years",
  url: "https://doi.org/10.1093/jac/dkw496",
  checked: "2026-12-12",
  scope:
    "An extra cefazolin bolus at the start of bypass raised the probability of target attainment in a typical child from 59% to over 94%; long surgery and preserved kidney function lowered it (J-K51a)",
};

// V-calc-b (read 12 December 2026; PubMed abstracts).
sources["lit-bauer1993"] = {
  id: "lit-bauer1993",
  title:
    "Bauer K, Linderkamp O, Versmold HT. Short-term effects of blood transfusion on blood volume and resting peripheral blood flow in preterm infants. Acta Paediatr 1993;82(12):1029–1033. PMID 8155919",
  version: "Evans blue dilution, 14 preterm infants (33 ± 3 weeks) in the first week",
  url: "https://doi.org/10.1111/j.1651-2227.1993.tb12804.x",
  checked: "2026-12-12",
  scope: "Measured blood volume 88 ± 15 mL/kg in preterm infants: above the 80 mL/kg infant band (V-calc-b, D-52)",
};

sources["lit-hilberath2015"] = {
  id: "lit-hilberath2015",
  title:
    "Hilberath JN, Smith T, Jara C, et al. Blood volumes in cardiac surgery with cardiopulmonary bypass. Perfusion 2015;30(5):395–399. PMID 25249518",
  version: "Hematocrit dilution at the start of bypass, 101 adults",
  url: "https://doi.org/10.1177/0267659114550230",
  checked: "2026-12-12",
  scope:
    "Measured blood volume was smaller than the 70 mL/kg (men) and 65 mL/kg (women) estimates and correlated poorly with them: no support for raising the men's band to 75 mL/kg (V-calc-b, D-52)",
};

sources["aha2025-pals"] = {
  id: "aha2025-pals",
  title:
    "Lasa JJ, et al. Part 8: Pediatric Advanced Life Support: 2025 American Heart Association and American Academy of Pediatrics Guidelines for Cardiopulmonary Resuscitation and Emergency Cardiovascular Care. Circulation 2025;152(16 Suppl 2):S479–S537. PMID 41122885",
  version: "2025 guideline; numbers read from the 2025 AHA/AAP PALS cardiac arrest and bradycardia algorithm sheets",
  url: "https://doi.org/10.1161/CIR.0000000000001368",
  checked: "2026-12-24",
  scope:
    "Pediatric cardiac arrest: first shock 2 J/kg, second 4 J/kg, later shocks at least 4 J/kg up to 10 J/kg or the adult dose; epinephrine IV/IO 0.01 mg/kg every 3–5 min, maximum 1 mg per dose (V-calc pediatric defibrillation and epinephrine). Bradycardia: epinephrine IV/IO 0.01 mg/kg, maximum 1 mg; atropine IV/IO 0.02 mg/kg, may repeat once, minimum dose 0.1 mg, maximum single dose 0.5 mg",
  short: "AHA 2025 PALS",
};

sources["lit-rosenberg2015"] = {
  id: "lit-rosenberg2015",
  title:
    "Rosenberg H, Pollock N, Schiemann A, Bulger T, Stowell K. Malignant hyperthermia: a review. Orphanet J Rare Dis 2015;10:93. PMID 26238698",
  version: "Narrative review, open access (PMC4524368); read in full 12 Dec 2026",
  url: "https://doi.org/10.1186/s13023-015-0310-1",
  checked: "2026-12-12",
  scope:
    "Hyperkalemia in MH is managed in the standard way (calcium, bicarbonate, glucose and insulin, hyperventilation); avoid calcium channel blockers with dantrolene (V-D52a, D-52). The review states no upper dose limit for dantrolene; above 10 mg/kg, reconsider the diagnosis (S-364, read 21 Dec 2026)",
};

sources["lit-leesohn2023"] = {
  id: "lit-leesohn2023",
  title:
    "Lee SH, Sohn JT. Mechanisms underlying lipid emulsion resuscitation for drug toxicity: a narrative review. Korean J Anesthesiol 2023;76(3):171–182. PMID 36704816",
  version: "Narrative review, open access (PMC10244607), restating the ASRA practice advisory; read in full 12 Dec 2026",
  url: "https://doi.org/10.4097/kja.23031",
  checked: "2026-12-12",
  scope:
    "LAST: 20% lipid 1.5 mL/kg over 2–3 min, then 0.25 mL/kg/min (0.5 if unstable), initial upper limit about 12 mL/kg; avoid hypoxia, hypercarbia and acidosis; monitor 4–6 h after recovery (V-D52a, D-52)",
};

sources["lit-crash2-2010"] = {
  id: "lit-crash2-2010",
  title:
    "CRASH-2 trial collaborators. Effects of tranexamic acid on death, vascular occlusive events, and blood transfusion in trauma patients with significant haemorrhage (CRASH-2). Lancet 2010;376(9734):23–32. PMID 20554319",
  version: "Randomised placebo-controlled trial, 20,211 adults; abstract read 12 Dec 2026",
  url: "https://doi.org/10.1016/S0140-6736(10)60835-5",
  checked: "2026-12-12",
  scope: "Tranexamic acid 1 g over 10 min then 1 g over 8 h; all-cause death 14.5% vs 16.0% (V-D52a)",
};

sources["lit-crash2-2011"] = {
  id: "lit-crash2-2011",
  title:
    "CRASH-2 collaborators. The importance of early treatment with tranexamic acid in bleeding trauma patients: an exploratory analysis of the CRASH-2 randomised controlled trial. Lancet 2011;377(9771):1096–1101. PMID 21439633",
  version: "Exploratory analysis of CRASH-2; abstract read 12 Dec 2026",
  url: "https://doi.org/10.1016/S0140-6736(11)60278-X",
  checked: "2026-12-12",
  scope:
    "Death from bleeding fell when tranexamic acid was given within 1 h (RR 0.68) or at 1–3 h (RR 0.79) and rose when given after 3 h (RR 1.44) (V-D52a)",
};

sources["lit-pollack2017"] = {
  id: "lit-pollack2017",
  title:
    "Pollack CV Jr, Reilly PA, van Ryn J, et al. Idarucizumab for dabigatran reversal: full cohort analysis. N Engl J Med 2017;377(5):431–441. PMID 28693366",
  version: "RE-VERSE AD, prospective open-label cohort of 503 patients; abstract read 12 Dec 2026",
  url: "https://doi.org/10.1056/NEJMoa1707278",
  checked: "2026-12-12",
  scope:
    "Idarucizumab 5 g IV reversed dabigatran (median 100% within 4 h); thrombosis by 90 days 6.3–7.4% (V-D52a)",
};

sources["lit-laan2016"] = {
  id: "lit-laan2016",
  title:
    "Laan DV, Vu TDN, Thiels CA, et al. Chest wall thickness and decompression failure: a systematic review and meta-analysis comparing anatomic locations in needle thoracostomy. Injury 2016;47(4):797–804. PMID 26724173",
  version: "Systematic review and meta-analysis of observational studies; abstract read 12 Dec 2026",
  url: "https://doi.org/10.1016/j.injury.2015.11.045",
  checked: "2026-12-12",
  scope:
    "Predicted failure of a 5 cm needle: 38% at the 2nd intercostal space midclavicular line, 31% at the 4th/5th space midaxillary line, 13% at the 4th/5th space anterior axillary line (V-D52c)",
};

sources["lit-raschke1993"] = {
  id: "lit-raschke1993",
  title:
    "Raschke RA, Reilly BM, Guidry JR, Fontana JR, Srinivas S. The weight-based heparin dosing nomogram compared with a \"standard care\" nomogram: a randomized controlled trial. Ann Intern Med 1993;119(9):874–881. PMID 8214998",
  version: "Randomised controlled trial, 115 patients; abstract read 12 Dec 2026",
  url: "https://doi.org/10.7326/0003-4819-119-9-199311010-00002",
  checked: "2026-12-12",
  scope:
    "Heparin 80 U/kg bolus then 18 U/kg/h reached the therapeutic aPTT faster than 5000 U then 1000 U/h (97% vs 77% within 24 h) with less recurrent thromboembolism (V-D52c)",
};

sources["lit-anene1996"] = {
  id: "lit-anene1996",
  title:
    "Anene O, Meert KL, Uy H, Simpson P, Sarnaik AP. Dexamethasone for the prevention of postextubation airway obstruction: a prospective, randomized, double-blind, placebo-controlled trial. Crit Care Med 1996;24(10):1666–1669. PMID 8874303",
  version: "Randomised controlled trial, 66 children under 5 years; abstract read 12 Dec 2026",
  url: "https://doi.org/10.1097/00003246-199610000-00011",
  checked: "2026-12-12",
  scope:
    "Dexamethasone 0.5 mg/kg IV, maximum 10 mg, every 6 h for six doses from 6–12 h before extubation: less stridor and no reintubations (0/31 vs 7/32) (V-D52k)",
};

sources["lit-khemani2009"] = {
  id: "lit-khemani2009",
  title:
    "Khemani RG, Randolph A, Markovitz B. Corticosteroids for the prevention and treatment of post-extubation stridor in neonates, children and adults. Cochrane Database Syst Rev 2009;(3):CD001000. PMID 19588321",
  version: "Cochrane systematic review, 11 trials, 2301 people; abstract read 12 Dec 2026",
  url: "https://doi.org/10.1002/14651858.CD001000.pub3",
  checked: "2026-12-12",
  scope:
    "In adults at high risk of stridor, multiple doses begun 12–24 h before extubation reduce stridor; benefit in neonates and children not proven (V-D52k)",
};

sources["lit-kew2014"] = {
  id: "lit-kew2014",
  title:
    "Kew KM, Kirtchuk L, Michell CI. Intravenous magnesium sulfate for treating adults with acute asthma in the emergency department. Cochrane Database Syst Rev 2014;(5):CD010909. PMID 24865567",
  version: "Cochrane systematic review, 14 trials, 2313 adults; abstract read 12 Dec 2026",
  url: "https://doi.org/10.1002/14651858.CD010909.pub2",
  checked: "2026-12-12",
  scope:
    "A single infusion of 1.2 or 2 g magnesium sulfate over 15–30 min reduced admissions (OR 0.75) and improved lung function; hypotension among the side effects (V-D52k)",
};

// V-D52d (D-52): literature behind the textbook views on the v1 Calculators tabs (content/calculatorViewsV1.ts).
sources["lit-bailey2025"] = {
  id: "lit-bailey2025",
  title:
    "Bailey JG, Barry G, Volk T. Local anesthetic dosing for fascial plane blocks to avoid systemic toxicity: a narrative review. Can J Anaesth 2025;72(9):1423–1447. PMID 40954415",
  version: "Narrative review (correction published Can J Anaesth 2026;73(2):229–230); abstract read 16 Dec 2026",
  url: "https://doi.org/10.1007/s12630-025-03034-x",
  checked: "2026-12-16",
  scope:
    "High-volume fascial plane blocks: calculate weight-based doses, aspirate and inject incrementally, monitor, and lower the concentration as volume rises so the total dose stays under the maximum recommendation",
};

sources["lit-mapleson1996"] = {
  id: "lit-mapleson1996",
  title: "Mapleson WW. Effect of age on MAC in humans: a meta-analysis. Br J Anaesth 1996;76(2):179–185. PMID 8777094",
  version: "Meta-analysis of published human MAC data; abstract read 16 Dec 2026",
  url: "https://doi.org/10.1093/bja/76.2.179",
  checked: "2026-12-16",
  scope:
    "MAC at age 40: isoflurane 1.17%, sevoflurane 1.80%, desflurane 6.6%, nitrous oxide 104% (95% limits about ±7%, ±10% for desflurane); MAC falls about 6% per decade of age",
};

sources["lit-roizen1981"] = {
  id: "lit-roizen1981",
  title:
    "Roizen MF, Horrigan RW, Frazer BM. Anesthetic doses blocking adrenergic (stress) and cardiovascular responses to incision—MAC BAR. Anesthesiology 1981;54(5):390–398. PMID 7224208",
  version: "Clinical study, 170 unpremedicated adults; abstract read 16 Dec 2026",
  url: "https://doi.org/10.1097/00000542-198105000-00008",
  checked: "2026-12-16",
  scope: "MAC-BAR with 60% nitrous oxide: halothane 1.45 MAC, enflurane 1.60 MAC",
};

sources["lit-daniel1998"] = {
  id: "lit-daniel1998",
  title:
    "Daniel M, Weiskopf RB, Noorani M, Eger EI. Fentanyl augments the blockade of the sympathetic response to incision (MAC-BAR) produced by desflurane and isoflurane. Anesthesiology 1998;88(1):43–49. PMID 9447854",
  version: "Randomised trial, 71 patients; abstract read 16 Dec 2026",
  url: "https://doi.org/10.1097/00000542-199801000-00009",
  checked: "2026-12-16",
  scope:
    "MAC-BAR in 60% nitrous oxide without fentanyl: desflurane and isoflurane 1.30 MAC; fentanyl 1.5 mcg/kg lowered it to about 0.40–0.55 MAC, with no further fall at 3 mcg/kg",
};

sources["lit-katoh2000"] = {
  id: "lit-katoh2000",
  title:
    "Katoh T, Kobayashi S, Suzuki A, et al. Fentanyl augments block of sympathetic responses to skin incision during sevoflurane anaesthesia in children. Br J Anaesth 2000;84(1):63–66. PMID 10740549",
  version: "Randomised study, 61 children aged 2–6; abstract read 16 Dec 2026",
  url: "https://doi.org/10.1093/oxfordjournals.bja.a013384",
  checked: "2026-12-16",
  scope:
    "Sevoflurane MAC-BAR with 60% nitrous oxide 1.45 MAC; 0.63 and 0.38 MAC after fentanyl 2 and 4 mcg/kg",
};

sources["lit-antonucci2023"] = {
  id: "lit-antonucci2023",
  title:
    "Antonucci E, Polo T, Giovini M, et al. Refractory septic shock and alternative wordings: a systematic review of literature. J Crit Care 2023;75:154258. PMID 36706554",
  version: "Systematic review, 8 studies, 562 patients; abstract read 16 Dec 2026",
  url: "https://doi.org/10.1016/j.jcrc.2023.154258",
  checked: "2026-12-16",
  scope:
    "Refractory septic shock was broadly defined by high-dose norepinephrine, usually 1 mcg/kg/min or more; definitions varied widely",
};

// V-D52e (D-52): literature behind the fasting-deficit view on the v1 Fluids tab.
sources["lit-jacob2008"] = {
  id: "lit-jacob2008",
  title:
    "Jacob M, Chappell D, Conzen P, Finsterer U, Rehm M. Blood volume is normal after pre-operative overnight fasting. Acta Anaesthesiol Scand 2008;52(4):522–529. PMID 18339157",
  version: "Clinical measurement study, 53 patients (correction published 2008;52(6):874); abstract read 16 Dec 2026",
  url: "https://doi.org/10.1111/j.1399-6576.2008.01587.x",
  checked: "2026-12-16",
  scope:
    "After 10 h of fasting, measured blood, plasma and red cell volumes did not differ from calculated normal values; healthy patients stay normovolemic",
};

sources["lit-luo2026"] = {
  id: "lit-luo2026",
  title:
    "Luo XS, Mason M, Chan S, et al. Routine replacement of fasting deficits in pediatric ambulatory anesthesia: a propensity-matched retrospective cohort study. Paediatr Anaesth 2026;36(10):1274–1282. PMID 42439603",
  version: "Retrospective cohort, 8,508 matched procedures (PMC13551210); abstract read 16 Dec 2026",
  url: "https://doi.org/10.1002/pan.70261",
  checked: "2026-12-16",
  scope:
    "Crystalloid given fell 38% after routine fasting-deficit replacement was reduced; vasopressor use did not rise (adjusted OR 1.13, 95% CI 0.92–1.38, which does not exclude a meaningful increase); short ambulatory cases in healthy children",
};

// V-D52f2 (D-52): sugammadex dosing by depth of block.
sources["lit-abrishami2009"] = {
  id: "lit-abrishami2009",
  title:
    "Abrishami A, Ho J, Wong J, Yin L, Chung F. Sugammadex, a selective reversal medication for preventing postoperative residual neuromuscular blockade. Cochrane Database Syst Rev 2009;(4):CD007362; summarised in Anesth Analg 2010;110(4):1239. PMID 20357160",
  version: "Cochrane systematic review (Cochrane Corner summary); abstract read 16 Dec 2026",
  url: "https://doi.org/10.1213/ANE.0b013e3181ce8d5e",
  checked: "2026-12-16",
  scope:
    "Sugammadex 2, 4 and 16 mg/kg reversed rocuronium block at reappearance of the second twitch, at 1–2 post-tetanic counts, and 3–5 min after rocuronium",
};

sources["lit-hristovska2017"] = {
  id: "lit-hristovska2017",
  title:
    "Hristovska AM, Duch P, Allingstrup M, Afshari A. Efficacy and safety of sugammadex versus neostigmine in reversing neuromuscular blockade in adults. Cochrane Database Syst Rev 2017;8:CD012763. PMID 28806470",
  version: "Cochrane systematic review, 41 trials; abstract read 16 Dec 2026",
  url: "https://doi.org/10.1002/14651858.CD012763",
  checked: "2026-12-16",
  scope:
    "Sugammadex 2 mg/kg reversed moderate block (T2) about 10 min faster than neostigmine 0.05 mg/kg; 4 mg/kg reversed deep block (post-tetanic count 1–5) about 46 min faster than neostigmine 0.07 mg/kg; fewer adverse events (RR 0.60)",
};

// V-D52f7 (D-52): flumazenil and naloxone views in the drug checks.
sources["lit-brogden1988"] = {
  id: "lit-brogden1988",
  title:
    "Brogden RN, Goa KL. Flumazenil: a preliminary review of its benzodiazepine antagonist properties, intrinsic activity and therapeutic use. Drugs 1988;35(4):448–467. PMID 2839329",
  version: "Drug review; abstract read 16 Dec 2026",
  url: "https://doi.org/10.2165/00003495-198835040-00004",
  checked: "2026-12-16",
  scope:
    "Elimination half-life about 1 h; a single IV dose of up to 1 mg usually attains and keeps the desired consciousness for about 2 h after general anesthesia or benzodiazepine sedation; high-dose intoxication needs repeat doses or an infusion",
};

sources["lit-sage1988"] = {
  id: "lit-sage1988",
  title:
    "Sage DJ. Reversal of sedation with flumazenil in regional anaesthesia: a review. Eur J Anaesthesiol Suppl 1988;2:201–207. PMID 3137025",
  version: "Review; abstract read 16 Dec 2026",
  url: "https://pubmed.ncbi.nlm.nih.gov/3137025/",
  checked: "2026-12-16",
  scope:
    "Anxiety after high-dose bolus flumazenil (0.1 mg/kg) was not seen when it was titrated to effect without exceeding 1.0 mg",
};

sources["lit-saari2024"] = {
  id: "lit-saari2024",
  title:
    "Saari TI, Strang J, Dale O. Clinical pharmacokinetics and pharmacodynamics of naloxone. Clin Pharmacokinet 2024;63(4):397–422. PMID 38485851",
  version: "Narrative review; abstract read 16 Dec 2026",
  url: "https://doi.org/10.1007/s40262-024-01355-6",
  checked: "2026-12-16",
  scope:
    "Naloxone is cleared rapidly (half-life 60–120 min); intramuscular absorption is faster than nasal, and IM naloxone acts longer than IV",
};

sources["lit-isoardi2024"] = {
  id: "lit-isoardi2024",
  title:
    "Isoardi KZ, Harris K, Currey E, et al. Effectiveness of intramuscular naloxone 1,600 μg in addition to titrated intravenous naloxone 100 μg for opioid poisoning: a randomised controlled trial. Clin Toxicol (Phila) 2024;62(10):643–650. PMID 39235169",
  version: "Randomised placebo-controlled trial, 136 patients; abstract read 16 Dec 2026",
  url: "https://doi.org/10.1080/15563650.2024.2396447",
  checked: "2026-12-16",
  scope:
    "Adding 1,600 μg IM to titrated IV naloxone cut recurrence of respiratory depression within 4 h from 72% to 41%; reversal at 10 min was similar",
};

sources["lit-schwenk2018"] = {
  id: "lit-schwenk2018",
  title:
    "Schwenk ES, Viscusi ER, Buvanendran A, et al. Consensus guidelines on the use of intravenous ketamine infusions for acute pain management from the American Society of Regional Anesthesia and Pain Medicine, the American Academy of Pain Medicine, and the American Society of Anesthesiologists. Reg Anesth Pain Med 2018;43(5):456–466. PMID 29870457",
  version: "Consensus guideline; full text (PMC6023582) read 16 Dec 2026",
  url: "https://doi.org/10.1097/AAP.0000000000000806",
  checked: "2026-12-16",
  scope:
    "Subanesthetic ketamine for acute pain: bolus up to 0.35 mg/kg and infusion generally up to 1 mg/kg/h without intensive monitoring (grade B, moderate certainty); doses outside this range may be warranted for individual patients",
};

sources["lit-verret2020"] = {
  id: "lit-verret2020",
  title:
    "Verret M, Lauzier F, Zarychanski R, et al. Perioperative use of gabapentinoids for the management of postoperative acute pain: a systematic review and meta-analysis. Anesthesiology 2020;133(2):265–279. PMID 32667154",
  version: "Systematic review and meta-analysis, 281 trials; abstract read 16 Dec 2026",
  url: "https://doi.org/10.1097/ALN.0000000000003428",
  checked: "2026-12-16",
  scope:
    "Perioperative gabapentinoids lowered pain at 6–48 h by less than the minimally important difference, had no effect at 72 h or on chronic postsurgical pain, reduced nausea and vomiting and increased dizziness and visual disturbance; routine use not supported",
};

sources["lit-kranke2002"] = {
  id: "lit-kranke2002",
  title:
    "Kranke P, Eberhart LH, Roewer N, Tramèr MR. Pharmacological treatment of postoperative shivering: a quantitative systematic review of randomized controlled trials. Anesth Analg 2002;94(2):453–460. PMID 11812718",
  version: "Systematic review, 20 trials; abstract read 16 Dec 2026",
  url: "https://doi.org/10.1097/00000539-200202000-00043",
  checked: "2026-12-16",
  scope:
    "Meperidine 25 mg, clonidine 150 mcg, ketanserin 10 mg and doxapram 100 mg all beat placebo for postoperative shivering; at 5 min the number needed to treat for meperidine 25 mg was 1.3",
};

sources["lit-green2009"] = {
  id: "lit-green2009",
  title:
    "Green SM, Roback MG, Krauss B, et al. Predictors of emesis and recovery agitation with emergency department ketamine sedation: an individual-patient data meta-analysis of 8,282 children. Ann Emerg Med 2009;54(2):171–180. PMID 19501426",
  version: "Individual-patient data meta-analysis, 32 studies; abstract read 16 Dec 2026",
  url: "https://doi.org/10.1016/j.annemergmed.2009.04.004",
  checked: "2026-12-16",
  scope:
    "Emesis 8.4%, more with the IM route, unusually high IV doses and age up to 12 years; recovery agitation more with IM doses under 3 mg/kg and unusually high IV doses",
};

sources["lit-cardona2020"] = {
  id: "lit-cardona2020",
  title:
    "Cardona V, Ansotegui IJ, Ebisawa M, et al. World Allergy Organization anaphylaxis guidance 2020. World Allergy Organ J 2020;13(10):100472. PMID 33204386",
  version: "Guidance; full text (PMC7607509) read 16 Dec 2026",
  url: "https://doi.org/10.1016/j.waojou.2020.100472",
  checked: "2026-12-16",
  scope:
    "Epinephrine 0.01 mg/kg IM (1 mg/mL) into the anterolateral thigh, maximum 0.5 mg, repeated every 5–15 min if refractory; Table 6 age doses 0.15, 0.3 and 0.5 mg; IV epinephrine only in monitored patients by experienced staff, preferably as an infusion",
};

sources["lit-holden2018"] = {
  id: "lit-holden2018",
  title:
    "Holden D, Ramich J, Timm E, Pauze D, Lesar T. Safety considerations and guideline-based safe use recommendations for bolus-dose vasopressors in the emergency department. Ann Emerg Med 2018;71(1):83–92. PMID 28601272",
  version: "Review with safe-use recommendations; abstract read 16 Dec 2026",
  url: "https://doi.org/10.1016/j.annemergmed.2017.04.021",
  checked: "2026-12-16",
  scope:
    "No outcome data show bolus-dose vasopressors beat continuous infusion; preparation and administration errors can harm patients, so use needs a systems-based safety approach",
};

sources["lit-onwochei2017"] = {
  id: "lit-onwochei2017",
  title:
    "Onwochei DN, Ngan Kee WD, Fung L, et al. Norepinephrine intermittent intravenous boluses to prevent hypotension during spinal anesthesia for cesarean delivery: a sequential allocation dose-finding study. Anesth Analg 2017;125(1):212–218. PMID 28248702",
  version: "Dose-finding study, 40 women; abstract read 16 Dec 2026",
  url: "https://doi.org/10.1213/ANE.0000000000001846",
  checked: "2026-12-16",
  scope:
    "ED90 of an intermittent norepinephrine bolus to keep systolic pressure at or above 80% of baseline was 5.49–5.80 mcg; the authors suggest 6 mcg",
};

sources["lit-mentzelopoulos2012"] = {
  id: "lit-mentzelopoulos2012",
  title:
    "Mentzelopoulos SD, Zakynthinos SG, Siempos I, et al. Vasopressin for cardiac arrest: meta-analysis of randomized controlled trials. Resuscitation 2012;83(1):32–39. PMID 21787738",
  version: "Meta-analysis, 6 trials, 4,475 patients; abstract read 16 Dec 2026",
  url: "https://doi.org/10.1016/j.resuscitation.2011.07.015",
  checked: "2026-12-16",
  scope:
    "Vasopressin regimens did not improve sustained ROSC, long-term survival or neurological outcome overall versus epinephrine alone; possible benefit in asystole",
};

sources["lit-wenzel2004"] = {
  id: "lit-wenzel2004",
  title:
    "Wenzel V, Krismer AC, Arntz HR, et al. A comparison of vasopressin and epinephrine for out-of-hospital cardiopulmonary resuscitation. N Engl J Med 2004;350(2):105–113. PMID 14711909",
  version: "Randomized trial, 1,186 adults analyzed; abstract read 24 Dec 2026",
  url: "https://doi.org/10.1056/NEJMoa025431",
  checked: "2026-12-24",
  scope:
    "Two injections of vasopressin 40 IU or epinephrine 1 mg, then epinephrine if needed: no difference in hospital admission in ventricular fibrillation or pulseless electrical activity; more admissions and discharges with vasopressin in asystole",
};

// S-155 (read 24 December 2026).
sources["lit-spindler1990"] = {
  id: "lit-spindler1990",
  title:
    "Spindler JS, Mehlisch D, Brown CR. Intramuscular ketorolac and morphine in the treatment of moderate to severe pain after major surgery. Pharmacotherapy 1990;10(6 Pt 2):51S–58S. PMID 2082314",
  version: "Open randomized study, 227 patients; abstract read 24 Dec 2026",
  url: "https://pubmed.ncbi.nlm.nih.gov/2082314/",
  checked: "2026-12-24",
  scope:
    "Ketorolac 30 mg IM as needed gave equal or better pain relief than morphine 10 mg IM after major surgery, each with other analgesics allowed, and was better tolerated",
};

sources["lit-holmberg2022"] = {
  id: "lit-holmberg2022",
  title:
    "Holmberg MJ, Granfeldt A, Mentzelopoulos SD, Andersen LW. Vasopressin and glucocorticoids for in-hospital cardiac arrest: a systematic review and meta-analysis of individual participant data. Resuscitation 2022;171:48–56. PMID 34990764",
  version: "Individual participant data meta-analysis, 3 trials, 869 patients; abstract read 16 Dec 2026",
  url: "https://doi.org/10.1016/j.resuscitation.2021.12.030",
  checked: "2026-12-16",
  scope:
    "Vasopressin with glucocorticoids raised ROSC over placebo in in-hospital arrest (OR 2.09, moderate certainty); survival to discharge and neurological outcome uncertain",
};

sources["barash9-ch18"] = {
  id: "barash9-ch18",
  title:
    "Barash, Cullen, and Stoelting's Clinical Anesthesia, 9th ed., chapter 18 (Inhaled Anesthetics)",
  version: "Cullen et al.; Wolters Kluwer 2024; ch 18, anesthetic degradation by carbon dioxide absorbers",
  url: "",
  checked: "2026-12-16",
  scope:
    "Compound A: no renal injury in humans with low-flow (0.5–1 L/min) or closed-circuit sevoflurane, most countries without flow limits; desiccated absorbents form carbon monoxide and heat; calcium hydroxide absorbents avoid both",
};

sources["lit-figueredo2001"] = {
  id: "lit-figueredo2001",
  title:
    "Figueredo E, Garcia-Fuentes EM. Assessment of the efficacy of esmolol on the haemodynamic changes induced by laryngoscopy and tracheal intubation: a meta-analysis. Acta Anaesthesiol Scand 2001;45(8):1011–1022. PMID 11576054",
  version: "Meta-analysis, 38 trials, 2,009 patients; abstract read 16 Dec 2026",
  url: "https://doi.org/10.1034/j.1399-6576.2001.450815.x",
  checked: "2026-12-16",
  scope:
    "Esmolol blunts the heart-rate and blood-pressure response to laryngoscopy and intubation in a dose-dependent manner; a 200 mg bolus lowered diastolic pressure considerably; an infusion regimen is preferred to limit adverse effects",
};

sources["lit-berti1998"] = {
  id: "lit-berti1998",
  title:
    "Berti M, Fanelli G, Casati A, et al. Comparison between epidural infusion of fentanyl/bupivacaine and morphine/bupivacaine after orthopaedic surgery. Can J Anaesth 1998;45(6):545–550. PMID 9669008",
  version: "Randomized double-blind trial, 30 patients after total hip replacement; abstract read 16 Dec 2026",
  url: "https://doi.org/10.1007/BF03012705",
  checked: "2026-12-16",
  scope:
    "Epidural bupivacaine 0.125% at 4 mL/h with morphine 0.05 mg/mL or fentanyl 5 mcg/mL gave similar pain relief after total hip replacement; SpO2 fell more with morphine",
};

sources["lit-murdoch2002"] = {
  id: "lit-murdoch2002",
  title:
    "Murdoch JA, Dickson UK, Wilson PA, et al. The efficacy and safety of three concentrations of levobupivacaine administered as a continuous epidural infusion in patients undergoing orthopedic surgery. Anesth Analg 2002;94(2):438–444. PMID 11812715",
  version: "Randomized trial, 105 patients (hip or knee replacement); abstract read 16 Dec 2026",
  url: "https://doi.org/10.1097/00000539-200202000-00040",
  checked: "2026-12-16",
  scope:
    "Epidural levobupivacaine 0.0625%, 0.125% or 0.25% at 6 mL/h all gave adequate analgesia after hip or knee replacement; 0.25% gave longer analgesia and less morphine use, with motor block similar to 0.125%",
};

sources["lit-meakin1989"] = {
  id: "lit-meakin1989",
  title:
    "Meakin G, McKiernan EP, Morris P, Baker RD. Dose-response curves for suxamethonium in neonates, infants and children. Br J Anaesth 1989;62(6):655–658. PMID 2751920",
  version: "Dose-response study; abstract read 16 Dec 2026",
  url: "https://doi.org/10.1093/bja/62.6.655",
  checked: "2026-12-16",
  scope:
    "ED90 517 mcg/kg in neonates and 608 mcg/kg in infants vs 352 mcg/kg in children, all above adult values; recommends intubating doses of 3 mg/kg for neonates and infants and 2 mg/kg for children",
};

sources["lit-latini1984"] = {
  id: "lit-latini1984",
  title:
    "Latini R, Tognoni G, Kates RE. Clinical pharmacokinetics of amiodarone. Clin Pharmacokinet 1984;9(2):136–156. PMID 6370540",
  version: "Review; abstract read 16 Dec 2026",
  url: "https://doi.org/10.2165/00003088-198409020-00002",
  checked: "2026-12-16",
  scope:
    "Amiodarone plasma half-life 3.2–79.7 h after a single dose, and as long as 100 days after long-term treatment is stopped; not removed by dialysis",
};

sources["lit-gillis1984"] = {
  id: "lit-gillis1984",
  title:
    "Gillis AM, Kates RE. Clinical pharmacokinetics of the newer antiarrhythmic agents. Clin Pharmacokinet 1984;9(5):375–403. PMID 6437721",
  version: "Review; abstract read 16 Dec 2026",
  url: "https://doi.org/10.2165/00003088-198409050-00001",
  checked: "2026-12-16",
  scope:
    "Amiodarone: volume of distribution 1,300–11,000 L, elimination half-life about 53 days, onset of effect delayed up to 28 days and lasting weeks to months after stopping",
};

sources["lit-somani1989"] = {
  id: "lit-somani1989",
  title:
    "Somani P. Basic and clinical pharmacology of amiodarone. J Clin Pharmacol 1989;29(5):405–412. PMID 2544634",
  version: "Review; abstract read 16 Dec 2026",
  url: "https://doi.org/10.1002/j.1552-4604.1989.tb03352.x",
  checked: "2026-12-16",
  scope:
    "Amiodarone elimination half-life 14–120 days after long-term therapy; desethylamiodarone's is longer still",
};

sources["lit-schaller2010"] = {
  id: "lit-schaller2010",
  title:
    "Schaller SJ, Fink H, Ulm K, Blobner M. Sugammadex and neostigmine dose-finding study for reversal of shallow residual neuromuscular block. Anesthesiology 2010;113(5):1054–1060. PMID 20885293",
  version: "Randomized dose-finding trial, 99 patients; abstract read 16 Dec 2026",
  url: "https://doi.org/10.1097/ALN.0b013e3181f4182a",
  checked: "2026-12-16",
  scope:
    "At a train-of-four ratio of 0.5 after rocuronium, neostigmine 34 mcg/kg (or sugammadex 0.22 mg/kg) reversed to a ratio of 0.9 or more within 5 min; doses studied 5–40 mcg/kg; no recurarization",
};

sources["lit-fuchsbuder2023"] = {
  id: "lit-fuchsbuder2023",
  title:
    "Fuchs-Buder T, Romero CS, Lewald H, et al. Peri-operative management of neuromuscular blockade: a guideline from the European Society of Anaesthesiology and Intensive Care. Eur J Anaesthesiol 2023;40(2):82–94. PMID 36377554",
  version: "ESAIC guideline (GRADE); abstract read 16 Dec 2026",
  url: "https://doi.org/10.1097/EJA.0000000000001769",
  checked: "2026-12-16",
  scope:
    "Quantitative monitoring at the adductor pollicis to exclude residual paralysis; sugammadex for deep, moderate and shallow aminosteroid block; neostigmine only after spontaneous recovery to a train-of-four ratio above 0.2, with monitoring until the ratio exceeds 0.9",
};

sources["lit-bruder2015"] = {
  id: "lit-bruder2015",
  title:
    "Bruder EA, Ball IM, Ridi S, Pickett W, Hohl C. Single induction dose of etomidate versus other induction agents for endotracheal intubation in critically ill patients. Cochrane Database Syst Rev 2015;1:CD010225. PMID 25568981",
  version: "Cochrane systematic review, 8 randomized trials; abstract read 16 Dec 2026",
  url: "https://doi.org/10.1002/14651858.CD010225.pub2",
  checked: "2026-12-16",
  scope:
    "One induction dose of etomidate in critically ill patients: positive ACTH stimulation test more likely, odds ratio 19.98 at 4–6 h and 2.37 after 12 h; mortality odds ratio 1.17 (95% CI 0.86–1.60); SOFA score up by 0.70",
};

sources["lit-cherfan2012"] = {
  id: "lit-cherfan2012",
  title:
    "Cherfan AJ, Arabi YM, Al-Dorzi HM, Kenny LP. Advantages and disadvantages of etomidate use for intubation of patients with sepsis. Pharmacotherapy 2012;32(5):475–482. PMID 22488264",
  version: "Review; abstract read 16 Dec 2026",
  url: "https://doi.org/10.1002/j.1875-9114.2012.01027.x",
  checked: "2026-12-16",
  scope:
    "Etomidate suppresses adrenal steroidogenesis through 11-beta-hydroxylase inhibition, lasting up to 72 hours after a single dose; its clinical impact in sepsis is uncertain",
};

sources["lit-hannallah1991"] = {
  id: "lit-hannallah1991",
  title:
    "Hannallah RS, Baker SB, Casey W, McGill WA, Broadman LM, Norden JM. Propofol: effective dose and induction characteristics in unpremedicated children. Anesthesiology 1991;74(2):217–219. PMID 1990895",
  version: "Randomized dose-finding trial, 90 children aged 3–12 years; abstract read 16 Dec 2026",
  url: "https://pubmed.ncbi.nlm.nih.gov/1990895/",
  checked: "2026-12-16",
  scope:
    "Propofol ED95 2.0 mg/kg for loss of the eyelash reflex and 2.3 mg/kg for induction with face-mask acceptance; 2.5–3.0 mg/kg recommended before inhalational maintenance; apnea in 21%",
};

sources["lit-aun1992"] = {
  id: "lit-aun1992",
  title:
    "Aun CS, Short SM, Leung DH, Oh TE. Induction dose-response of propofol in unpremedicated children. Br J Anaesth 1992;68(1):64–67. PMID 1739570",
  version: "Randomized dose-response trial, 300 children; abstract read 16 Dec 2026",
  url: "https://doi.org/10.1093/bja/68.1.64",
  checked: "2026-12-16",
  scope:
    "Propofol ED95 for face-mask acceptance 2.88 mg/kg under 2 years, 2.53 mg/kg at 2–5 years and 2.20 mg/kg at 6–12 years; apnea was dose related",
};

sources["lit-dinges2022"] = {
  id: "lit-dinges2022",
  title:
    "Dinges HC, Schubert AK, Rücker G, et al. Equianalgesic potency ratios of opioids used in patient-controlled analgesia: a network meta-analysis. J Opioid Manag 2022;18(6):567–586. PMID 36523208",
  version: "Network meta-analysis, 52 randomized trials; abstract read 16 Dec 2026",
  url: "https://doi.org/10.5055/jom.2022.0751",
  checked: "2026-12-16",
  scope:
    "IV patient-controlled analgesia potency relative to morphine 1: hydromorphone 6 (95% CI 4.96–8.43), fentanyl 58, sufentanil 423, remifentanil 13, alfentanil 7, oxycodone 0.9, pethidine 0.12, tramadol 0.08",
};

sources["lit-quigley2002"] = {
  id: "lit-quigley2002",
  title:
    "Quigley C. Hydromorphone for acute and chronic pain. Cochrane Database Syst Rev 2002;(1):CD003447. PMID 11869661",
  version: "Cochrane systematic review, 43 trials (since updated, 2013); abstract read 16 Dec 2026",
  url: "https://doi.org/10.1002/14651858.CD003447",
  checked: "2026-12-16",
  scope:
    "Little difference between hydromorphone and morphine in efficacy, adverse effects or preference; the equianalgesic ratio was not resolved",
};

sources["lit-eap2002"] = {
  id: "lit-eap2002",
  title:
    "Eap CB, Buclin T, Baumann P. Interindividual variability of the clinical pharmacokinetics of methadone: implications for the treatment of opioid dependence. Clin Pharmacokinet 2002;41(14):1153–1193. PMID 12405865",
  version: "Review; abstract read 16 Dec 2026",
  url: "https://doi.org/10.2165/00003088-200241140-00003",
  checked: "2026-12-16",
  scope:
    "Methadone elimination half-life mean about 22 h (range 5–130 h), about 40 h for (R)-methadone; bioavailability about 75% (36–100%); up to 17-fold variation in blood level for a given dose",
};

// D-86 (run 143): FDA labels read on DailyMed, 16 Dec 2026 (research environment). Facts quoted in the scope only.
sources["label-flumazenil"] = {
  id: "label-flumazenil",
  title: "Baxter • Flumazenil injection (DailyMed)",
  version: "SPL published 2 Dec 2026; dosage and pharmacology sections read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=8175c1eb-80af-48f1-813c-c8f0e736d894",
  checked: "2026-12-16",
  scope:
    "Reversal of benzodiazepine sedation: 0.2 mg IV over 15 s, then 0.2 mg every 60 s up to 4 more doses, total 1 mg; resedation: repeat every 20 min, no more than 1 mg at a time and 3 mg per hour; overdose: most respond to 1–3 mg, rarely up to 5 mg; children: 0.01 mg/kg (up to 0.2 mg), total 0.05 mg/kg or 1 mg",
  short: "FDA label (flumazenil)",
};
sources["label-bloxiverz"] = {
  id: "label-bloxiverz",
  title: "Exela • Bloxiverz (neostigmine methylsulfate) injection (DailyMed)",
  version: "SPL published 17 Jan 2024; dosage and pharmacology sections read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=d2f55643-2b0d-4ef9-a9d8-b7138b314372",
  checked: "2026-12-16",
  scope:
    "0.03 mg/kg when a second twitch is present or after rocuronium; 0.07 mg/kg for deeper block or longer-acting relaxants; maximum 0.07 mg/kg or 5 mg, whichever is less; give with an anticholinergic; pediatric doses as adults",
  short: "FDA label (Bloxiverz)",
};
sources["label-diprivan"] = {
  id: "label-diprivan",
  title: "Fresenius Kabi • Diprivan (propofol) injectable emulsion (DailyMed)",
  version: "SPL published 22 Sep 2025; dosage and pharmacology sections read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=e3105799-a4b6-f3f4-e6e2-b2b29bbdb538",
  checked: "2026-12-16",
  scope:
    "Pediatric induction: most healthy children 3–16 years need 2.5–3.5 mg/kg, younger children toward the top of the range",
  short: "FDA label (Diprivan)",
};
sources["label-amidate"] = {
  id: "label-amidate",
  title: "Hospira • Amidate (etomidate) injection (DailyMed)",
  version: "SPL published 25 May 2026; dosage and pharmacology sections read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=b7ed5bf8-ba75-44dc-8f81-96b4ad5766be",
  checked: "2026-12-16",
  scope:
    "Reduced cortisol and aldosterone after an induction dose (0.3 mg/kg) last about 6–8 h and do not respond to ACTH; not for prolonged infusion",
  short: "FDA label (Amidate)",
};
sources["label-methadone-inj"] = {
  id: "label-methadone-inj",
  title: "Mylan • Methadone hydrochloride injection (DailyMed)",
  version:
    "SPL published 11 Aug 2026; Dosage and Administration, Contraindications, Warnings, Pediatric Use and pharmacology sections read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=092d78eb-6423-495c-bf0d-e6532bea7138",
  checked: "2026-12-16",
  scope:
    "After one IV dose, terminal half-life 8–59 h; methadone persists in liver and other tissues, so its effect can outlast plasma levels; half-life shorter in late pregnancy. Analgesia lasts 4–8 h after a single dose, and potency rises with repeated doses as it accumulates; steady state takes 3–5 days. Opioid-naive adults: 2.5–10 mg IV every 8–12 h, titrated slowly; oral to parenteral 2:1. Contraindicated in significant respiratory depression, acute or severe asthma unmonitored or without resuscitative equipment, gastrointestinal obstruction including paralytic ileus, and hypersensitivity; QT prolongation and torsades are a boxed warning, not a contraindication. Safety and effectiveness under 18 years not established",
  short: "FDA label (methadone)",
};
sources["label-nexterone"] = {
  id: "label-nexterone",
  title: "Baxter • Nexterone (amiodarone) injection (DailyMed)",
  version: "SPL published 30 Jun 2026; dosage and pharmacology sections read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=e9108958-b8d7-4fba-87c3-9a32990de551",
  checked: "2026-12-16",
  scope:
    "After one IV dose (5 mg/kg over 15 min) in healthy subjects, terminal half-life 9–36 days for amiodarone and 9–30 days for desethylamiodarone",
  short: "FDA label (Nexterone)",
};
sources["label-pacerone"] = {
  id: "label-pacerone",
  title: "Upsher-Smith • Pacerone (amiodarone) tablets (DailyMed)",
  version: "SPL published 16 Jul 2025; dosage and pharmacology sections read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=4c4ec9b0-13a5-49a8-b57b-b3f64e4316a7",
  checked: "2026-12-16",
  scope:
    "After stopping long-term oral therapy, terminal half-life 26–107 days, mean about 53 days, most patients 40–55 days",
  short: "FDA label (Pacerone)",
};
sources["label-quelicin"] = {
  id: "label-quelicin",
  title: "Hospira • Quelicin (succinylcholine) injection (DailyMed)",
  version: "SPL published 27 Aug 2026; dosage and pharmacology sections read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=fb08161e-7711-406d-e7b3-ea4515c07983",
  checked: "2026-12-16",
  scope:
    "Intramuscular use when no vein is available: up to 3–4 mg/kg in infants, children or adults, total IM dose no more than 150 mg; onset in about 2–3 min",
  short: "FDA label (Quelicin)",
};
sources["label-brevibloc"] = {
  id: "label-brevibloc",
  title: "Baxter • Brevibloc (esmolol) injection (DailyMed)",
  version: "SPL published 29 May 2026; dosage and pharmacology sections read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=220a07b8-5c68-41a3-8705-fd91f14c50b4",
  checked: "2026-12-16",
  scope:
    "Perioperative: immediate control 1 mg/kg over 30 s then 150 mcg/kg/min; gradual control 500 mcg/kg over 1 min then 50 mcg/kg/min; tachycardia: above 200 mcg/kg/min not recommended (little added effect, more adverse reactions); hypertension may need 250–300 mcg/kg/min",
  short: "FDA label (Brevibloc)",
};
sources["label-cleviprex"] = {
  id: "label-cleviprex",
  title: "Chiesi • Cleviprex (clevidipine) emulsion (DailyMed)",
  version: "SPL published 17 Nov 2025; dosage and pharmacology sections read 16 and 24 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=f9290625-b723-4eda-bab8-a97bef6041f6",
  checked: "2026-12-24",
  scope:
    "Start 1–2 mg/h, doubled at first every 90 s, then smaller steps every 5–10 min; most reach the target at about 4–6 mg/h. Most patients received 16 mg/h or less; limited experience up to 32 mg/h; because of the lipid load, no more than 1000 mL (an average of 21 mg/h) per 24 h; little experience beyond 72 h",
  short: "FDA label (Cleviprex)",
};
sources["label-nipride"] = {
  id: "label-nipride",
  title: "Exela • Nipride RTU (sodium nitroprusside) injection (DailyMed)",
  version: "SPL published 7 Jun 2019; dosage and pharmacology sections read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=5acf0836-93ff-4064-b888-3f560e8a558d",
  checked: "2026-12-16",
  scope:
    "Start 0.3 mcg/kg/min, titrate every few minutes to effect or to the maximum 10 mcg/kg/min; above 2 mcg/kg/min cyanide is made faster than the body clears it; at the maximum rate cyanide buffering is exceeded in under an hour, so keep it as short as possible",
  short: "FDA label (Nipride RTU)",
};
sources["label-ofirmev"] = {
  id: "label-ofirmev",
  title: "Ofirmev (acetaminophen) injection, repackaged label (HF Acquisition) (DailyMed)",
  version: "SPL published 24 Feb 2020; dosage and pharmacology sections read 16 and 24 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=9a38f63a-8852-6dab-e053-2a95a90a90d6",
  checked: "2026-12-24",
  scope:
    "15-min infusion; 50 kg and over: 1000 mg every 6 h or 650 mg every 4 h, maximum 4000 mg/day; under 50 kg and children 2–12 years: 15 mg/kg every 6 h or 12.5 mg/kg every 4 h, maximum 75 mg/kg/day; infants 29 days–2 years 15 mg/kg every 6 h, maximum 60 mg/kg/day; neonates to 28 days, premature ones born at 32 weeks or more included, 12.5 mg/kg every 6 h, maximum 50 mg/kg/day (under 2 years the label doses fever, not pain)",
  short: "FDA label (Ofirmev)",
};
sources["label-ketorolac"] = {
  id: "label-ketorolac",
  title: "Sagent • Ketorolac tromethamine injection (DailyMed)",
  version: "SPL published 25 Nov 2026; dosage and pharmacology sections read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=62591551-a644-4b2c-a0de-982e906fabc3",
  checked: "2026-12-16",
  scope:
    "Single dose 30 mg IV or 60 mg IM (15 mg IV or 30 mg IM at 65 years or over, under 50 kg or with renal impairment); repeated dosing 30 mg every 6 h to 120 mg/day (15 mg every 6 h to 60 mg/day in those groups); no more than 5 days in all; not indicated in children",
  short: "FDA label (ketorolac)",
};
sources["label-protamine"] = {
  id: "label-protamine",
  title: "Fresenius Kabi • Protamine sulfate injection (DailyMed)",
  version: "SPL published 15 May 2025; dosage and pharmacology sections read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=c76876da-b9a8-45d0-9278-7df3288d3a06",
  checked: "2026-12-16",
  scope:
    "Very slow IV injection over 10 min in doses not over 50 mg; because protamine itself anticoagulates, more than 50 mg over a short period only if clearly needed",
  short: "FDA label (protamine)",
};
sources["label-metoclopramide"] = {
  id: "label-metoclopramide",
  title: "Cardinal Health • Metoclopramide injection (DailyMed)",
  version: "SPL published 9 Nov 2026; dosage and pharmacology sections read 16 Dec 2026, warnings 24 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=917494a9-cff1-4ee6-9523-e112120373c5",
  checked: "2026-12-24",
  scope:
    "Undiluted IV doses slowly, allowing 1–2 min for 10 mg (rapid injection causes intense anxiety and restlessness); diluted infusions over at least 15 min; PONV: 10 mg IM near the end of surgery, 20 mg may be used; acute dystonic reaction: diphenhydramine 50 mg IM",
  short: "FDA label (metoclopramide)",
};
sources["aha2025-acls"] = {
  id: "aha2025-acls",
  title:
    "Wigginton JG, et al. Part 9: Adult Advanced Life Support: 2025 American Heart Association Guidelines for Cardiopulmonary Resuscitation and Emergency Cardiovascular Care. Circulation 2025;152(16 Suppl 2):S538–S577. PMID 41122884",
  version:
    "2025 guideline; doses read from the 2025 AHA adult cardiac arrest, bradycardia and tachycardia algorithm sheets (owner's Drive). The owner's copy of the Part 9 article (Drive, 16 Dec 2026) is a web print: its supportive text is readable, but the numbered recommendation tables, their Class and Level of Evidence, and the figures carry no text in it, and some lines are cut at the right margin",
  url: "https://doi.org/10.1161/CIR.0000000000001376",
  checked: "2026-12-24",
  scope:
    "Cardiac arrest: epinephrine 1 mg IV/IO every 3–5 min; amiodarone 300 mg then 150 mg, or lidocaine 1–1.5 mg/kg then 0.5–0.75 mg/kg; no vasopressin on the arrest algorithm. Bradycardia: atropine 1 mg, repeat every 3–5 min, maximum 3 mg; if it fails, dopamine infusion 5–20 mcg/kg/min or epinephrine infusion 2–10 mcg/min. Tachycardia: adenosine 6 mg rapid push with flush, 12 mg if needed; amiodarone 150 mg over 10 min then 1 mg/min. From the Part 9 supportive text (read 16 Dec 2026): the drugs it groups as nonvasopressors in arrest (antiarrhythmics, magnesium, sodium bicarbonate, calcium, steroids) have not definitively improved survival, though some may help selected patients",
  short: "AHA 2025 ACLS",
};

sources["gina2026"] = {
  id: "gina2026",
  title: "Global Initiative for Asthma. Global Strategy for Asthma Management and Prevention, 2026 update",
  version: "GINA 2026 Strategy Report (PDF from ginasthma.org), chapters 9 and 12, Boxes 9-4, 9-6 and 12-4; read 16 and 24 Dec 2026",
  url: "https://ginasthma.org/2026-gina-strategy-report/",
  checked: "2026-12-24",
  scope:
    "Exacerbations: inhaled salbutamol by pMDI and spacer, e.g. 4 puffs one at a time, repeated in the first hour (more for severe). From 6 years up (Boxes 9-4 and 9-6), puffs of 100 mcg, 20–30 min apart, up to 3 times: 4–6 puffs or 2.5 mg nebulized if moderate, 6–10 puffs or 5 mg nebulized if severe; mild, 4 puffs, repeated once after 30–60 min if needed; ipratropium 4 puffs of 20 mcg or 0.25 mg nebulized with it if moderate or severe. IV β2 agonists not routinely supported, and no IV dose given; adding ipratropium in the emergency department for moderate–severe attacks lowered admissions in adults. Children 5 years and under: 4 or more puffs (100 mcg) by spacer or 2.5 mg nebulized, every 20 min up to 3 times; ipratropium 4 puffs of 20 mcg (or 0.25 mg nebulized) with each, up to 3 times",
  short: "GINA 2026",
};

sources["who-bmi"] = {
  id: "who-bmi",
  title: "World Health Organization • Obesity and overweight (fact sheet)",
  version: "Online fact sheet; read 16 Dec 2026",
  url: "https://www.who.int/news-room/fact-sheets/detail/obesity-and-overweight",
  checked: "2026-12-16",
  scope: "Adults: overweight is a BMI of 25 or more; obesity a BMI of 30 or more",
  short: "WHO",
};

// D-86: short names for sources whose titles are long sentences (shown beside a dose).
sources["ponv5"].short = "PONV consensus 2026";
// U2.8c (D-86): short names for the drug pages' own dose sources, never invented. A source whose URL is on DailyMed is
// an FDA label, named with the first word of the drug reference's own name; the rest are named from each entry's own
// title or URL (gov.uk Drug Safety Update from its URL; the PONV 2020 year from the entry's version field).
for (const drug of drugReferences) {
  const s = sources[drug.source];
  if (s && !s.short && /^https:\/\/(?:www\.)?dailymed\.nlm\.nih\.gov\//.test(s.url))
    s.short = `FDA label (${drug.name.split(" ")[0].toLowerCase()})`;
}
sources["rcuk"].short = "Resuscitation Council UK";
sources["bridion"].short = "Merck prescribing information";
sources["nitrous"].short = "gov.uk Drug Safety Update";
sources["ponv-2020"].short = "Fourth PONV consensus guidelines 2020";
sources["lit-crash2-2010"].short = "CRASH-2 2010";
sources["lit-crash2-2011"].short = "CRASH-2 2011";

sources["millers-basics8-ch7"] = {
  id: "millers-basics8-ch7",
  title:
    "Miller's Basics of Anesthesia, 8th ed., chapter 7 (Inhaled Anesthetics)",
  version: "Pardo (ed.); Elsevier 2023; ch 7 (Hudson), Table 7.1 and the MAC section; read 16 Dec 2026",
  url: "",
  checked: "2026-12-16",
  scope:
    "MAC at age 40: sevoflurane 2.05%, desflurane 6.0%, isoflurane 1.28%, nitrous oxide 104%; MAC-BAR (blunting the adrenergic response to incision) approximately 1.5-1.6 times MAC; MAC falls 6-7% per decade and rises in infants after the neonatal period",
  short: "Miller's Basics 8e ch 7",
};

sources["label-sevoflurane"] = {
  id: "label-sevoflurane",
  title: "Baxter • Sevoflurane, volatile liquid for inhalation (DailyMed)",
  version: "SPL published 23 Feb 2026; Indications, Warnings and Dosage sections, Table 9; read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=22700993-851a-48aa-941e-1d2b6b04081f",
  checked: "2026-12-16",
  scope:
    "MAC in oxygen by age (Table 9): 0-1 month 3.3%, 1-<6 months 3.0%, 6 months-<3 years 2.8%, 3-12 years 2.5%, 25 years 2.6%, 40 years 2.1%, 60 years 1.7%, 80 years 1.4%; in 65% nitrous oxide 1.4% at 25, 1.1% at 40, 0.9% at 60 and 0.7% at 80, and 50% nitrous oxide cuts the requirement by about half in adults and about a quarter in children; MAC in premature infants has not been determined; surgical maintenance usually 0.5-3%. Compound A: sevoflurane given for more than 2 MAC-hours at fresh gas flows under 2 L/min may be associated with proteinuria and glycosuria, exposure should not exceed 2 MAC-hours at flows of 1 to under 2 L/min, and flows under 1 L/min are not recommended. Contraindicated in known or suspected genetic susceptibility to malignant hyperthermia",
  short: "FDA label (sevoflurane)",
};

sources["lit-katoh1999"] = {
  id: "lit-katoh1999",
  title:
    "Katoh T, Kobayashi S, Suzuki A, et al. The effect of fentanyl on sevoflurane requirements for somatic and sympathetic responses to surgical incision. Anesthesiology 1999;90(2):398-405. PMID 9952144",
  version: "Randomized trial, 226 patients; abstract read from PubMed 16 Dec 2026",
  url: "https://doi.org/10.1097/00000542-199902000-00012",
  checked: "2026-12-16",
  scope:
    "Fentanyl cut the MAC-BAR of sevoflurane steeply then plateaued: 3 ng/mL reduced MAC-BAR by 83% and MAC by 61%; 6 ng/mL added only about 9% more; with 66% nitrous oxide no ceiling was seen",
  short: "Katoh 1999",
};

sources["lit-albertin2004"] = {
  id: "lit-albertin2004",
  title:
    "Albertin A, Casati A, Bergonzi P, et al. Effects of two target-controlled concentrations (1 and 3 ng/ml) of remifentanil on MAC(BAR) of sevoflurane. Anesthesiology 2004;100(2):255-259. PMID 14739797",
  version: "Randomized double-blind trial, 74 patients aged 20-50; abstract read from PubMed 16 Dec 2026",
  url: "https://doi.org/10.1097/00000542-200402000-00012",
  checked: "2026-12-16",
  scope:
    "With 60% nitrous oxide and no opioid the sevoflurane MAC-BAR was 2.8% (95% CI 2.5-3.0), about 1.95 MAC counting the nitrous oxide; remifentanil 1 ng/mL took it to 1.1 MAC and 3 ng/mL to 0.68 MAC",
  short: "Albertin 2004",
};

sources["lit-suempelmann2017"] = {
  id: "lit-suempelmann2017",
  title:
    "Sumpelmann R, Becke K, Brenner S, et al. Perioperative intravenous fluid therapy in children: guidelines from the Association of the Scientific Medical Societies in Germany. Paediatr Anaesth 2017;27(1):10-18. PMID 27747968",
  version: "Consensus (S1) guideline; abstract read from PubMed 16 Dec 2026",
  url: "https://doi.org/10.1111/pan.13007",
  checked: "2026-12-16",
  scope:
    "Keep perioperative fasting as short as possible to avoid discomfort, dehydration and ketoacidosis; a balanced isotonic solution with 1-2.5% glucose as background infusion; more fluid given to the effect sought rather than to a calculated deficit",
  short: "German S1 guideline 2017",
};

sources["lit-vetter2024"] = {
  id: "lit-vetter2024",
  title:
    "Vetter L, Sumpelmann R, Rudolph D, et al. Short anesthesia without intravenous fluid therapy in children: results of a prospective non-interventional multicenter observational study. Paediatr Anaesth 2024;34(5):454-458. PMID 38269449",
  version: "Prospective observational study, 427 children, three centres; abstract read from PubMed 16 Dec 2026",
  url: "https://doi.org/10.1111/pan.14847",
  checked: "2026-12-16",
  scope:
    "Children aged 1 month to 18 years given no IV fluid for anesthesia under 1 hour: hypotension in 3 of 427 (0.7%), hypoglycemia in 1 of 355 (0.3%), ketosis in 52 of 233 (21.9%), ketosis linked to longer fasting for solids or milk and not for clear fluids",
  short: "Vetter 2024",
};

sources["label-nitroglycerin"] = {
  id: "label-nitroglycerin",
  title: "Baxter • Nitroglycerin in 5% Dextrose Injection (DailyMed)",
  version:
    "SPL published 6 Apr 2026; Dosage and Administration, Contraindications, Warnings and Pediatric Use sections; read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=457a026c-ebce-4701-9deb-2d7652759a99",
  checked: "2026-12-16",
  scope:
    "Start at 5 mcg/min through non-absorptive tubing and titrate to effect, 5 mcg/min steps every 3-5 min, then 10-20 mcg/min steps above 20 mcg/min; some patients respond to 5 mcg/min, others need one or two orders of magnitude more; no weight-based maximum is given; PVC tubing adsorbs 40-80% of the dose. Contraindicated with PDE-5 inhibitors or riociguat, in allergy to nitroglycerin, in raised intracranial pressure and where cardiac output depends on venous return (pericardial tamponade, restrictive cardiomyopathy, constrictive pericarditis); tolerance and cross-tolerance are reported and drug-free intervals of 10-12 hours are known to be enough to avoid it; pediatric safety not established, literature doses 0.5-5 mcg/kg/min",
  short: "FDA label (nitroglycerin)",
};

sources["label-epinephrine"] = {
  id: "label-epinephrine",
  title: "Apotex • Epinephrine Injection, USP 1 mg/mL (DailyMed)",
  version:
    "SPL published 4 Dec 2026; Indications, Dosage and Administration, Contraindications and Pediatric Use sections; read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=8ef128d4-2e5c-feca-cb90-bb6957879e5d",
  checked: "2026-12-16",
  scope:
    "Anaphylaxis: 0.3-0.5 mg IM or subcutaneously into the anterolateral thigh (vastus lateralis) every 5-10 min for adults and children of 30 kg or more, no more than 0.5 mg per injection; 0.01 mg/kg up to 0.3 mg below 30 kg; the deltoid is not recommended. Hypotension of septic shock: 0.05-2 mcg/kg/min, adjusted every 10-15 min in steps of 0.05-0.2 mcg/kg/min, diluted 1 mg in 1,000 mL of 5% dextrose to 1 mcg/mL; saline alone is not recommended as the diluent. No absolute contraindication",
  short: "FDA label (epinephrine)",
};

// S-151: one DailyMed document, one id: this fuller record replaces the one built from content/drugs.ts.
sources["label-vasopressin"] = {
  id: "label-vasopressin",
  title: "Par Health USA • Vasostrict (vasopressin) Injection (DailyMed)",
  version:
    "SPL published 20 May 2026; Dosage and Administration, Contraindications, Pediatric Use and Clinical Pharmacology sections; read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=b1147beb-743e-4c62-8927-91192447f8b8",
  checked: "2026-12-16",
  scope:
    "Vasodilatory shock: post-cardiotomy 0.03-0.1 units/minute, septic shock 0.01-0.07 units/minute, started at the bottom of the range and titrated up by 0.005 units/minute every 10-15 min to the blood pressure target, then tapered by 0.005 units/minute every hour after 8 hours off catecholamines; diluted to 0.1 or 1 unit/mL; limited data above 0.1 (post-cardiotomy) and 0.07 (septic) units/minute. Apparent half-life at these rates 10 minutes or less. No bolus dose. Contraindicated only in allergy to vasopressin or, for the 10 mL multiple-dose vial, to chlorobutanol; safety and effectiveness in children with vasodilatory shock not established",
  short: "FDA label (Vasostrict)",
};

sources["label-dobutamine"] = {
  id: "label-dobutamine",
  title: "Hospira • Dobutamine in 5% Dextrose Injection (DailyMed)",
  version:
    "SPL published 9 Nov 2026; Dosage and Administration, Contraindications, Warnings, Precautions and Clinical Pharmacology sections; read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=9943a961-3b50-4847-8a84-d8414ce38daa",
  checked: "2026-12-16",
  scope:
    "Infusion started at 0.5-1 mcg/kg/min, usual effective range 2-20 mcg/kg/min, rarely up to 40 mcg/kg/min; plasma half-life 2 minutes. Contraindicated in idiopathic hypertrophic subaortic stenosis and in hypersensitivity to dobutamine or any component; the premix contains sodium metabisulfite, which can provoke anaphylactic or asthmatic reactions. Precautions: correct hypovolemia with volume expanders before starting; in atrial fibrillation dobutamine slightly speeds atrioventricular conduction, so give a digitalis preparation first. Effective in all pediatric age groups but less effective than dopamine in premature neonates, with no pediatric rate given; the premixed container may be inappropriate below 30 kg",
  short: "FDA label (dobutamine)",
};

sources["label-milrinone"] = {
  id: "label-milrinone",
  title: "Hospira • Milrinone Lactate Injection (DailyMed)",
  version:
    "SPL published 2 Oct 2025; Dosage and Administration, Contraindications, Warnings, Precautions and Clinical Pharmacology sections; read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=813e8ca2-de54-4a7c-a2d2-8bd44396c341",
  checked: "2026-12-16",
  scope:
    "Loading dose 50 mcg/kg over 10 minutes, then 0.375 (minimum), 0.50 (standard) or 0.75 (maximum) mcg/kg/min, giving 0.59, 0.77 and 1.13 mg/kg over 24 hours; terminal elimination half-life 2.3 hours, longer in severe renal impairment, with a table of reduced rates from 0.20 mcg/kg/min at a creatinine clearance of 5 mL/min to 0.43 at 50 mL/min. Hypersensitivity is the only contraindication; milrinone should not be used in severe obstructive aortic or pulmonic valvular disease in place of surgical relief, may aggravate outflow obstruction in hypertrophic subaortic stenosis, and can raise the ventricular rate in atrial flutter or fibrillation not controlled by digitalis. Safety and effectiveness in children not established",
  short: "FDA label (milrinone)",
};

sources["label-hydralazine-inj"] = {
  id: "label-hydralazine-inj",
  title: "Fresenius Kabi • Hydralazine Hydrochloride Injection (DailyMed)",
  version:
    "SPL published 15 Oct 2026; Indications, Dosage and Administration, Contraindications, Warnings and Pediatric Use sections; read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=8223c44a-73a9-4da5-a468-d1d8bdb0bbd6",
  checked: "2026-12-16",
  scope:
    "For severe essential hypertension only when the drug cannot be given orally: the usual dose is 20 to 40 mg intramuscularly or by rapid intravenous bolus, repeated as necessary, with blood pressure checked often and the patient moved to oral therapy as soon as possible. Contraindications: hypersensitivity to hydralazine, coronary artery disease, mitral valvular rheumatic heart disease. Warnings include a lupus-like syndrome and, in precautions, anginal attacks and ECG changes of myocardial ischemia. Pediatric safety not established in controlled trials, but the usual recommended parenteral dose is 1.7 to 3.5 mg/kg of body weight daily, divided into four to six doses",
  short: "FDA label (hydralazine)",
};

sources["label-metoprolol-inj"] = {
  id: "label-metoprolol-inj",
  title: "Baxter • Metoprolol Tartrate Injection (DailyMed)",
  version:
    "SPL published 30 Nov 2026; Indications, Dosage and Administration, Contraindications, Pediatric Use and Clinical Pharmacology sections; read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=09566368-f91d-43a3-b683-30c844fb125a",
  checked: "2026-12-16",
  scope:
    "Indicated for the early treatment of myocardial infarction: three bolus injections of 5 mg each at approximately 2-minute intervals, started in a coronary care or similar unit once the patient is hemodynamically stable, with blood pressure, heart rate and electrocardiogram monitored, then transition to oral metoprolol. Contraindicated with a heart rate below 45 beats/min, second- or third-degree heart block (unless paced), first-degree block with a P-R interval of 0.24 sec or more, systolic blood pressure below 100 mmHg, decompensated cardiac failure, sick sinus syndrome without a pacemaker, and hypersensitivity to metoprolol or to other beta blockers. Plasma half-life approximately 3 to 7 hours; safety and effectiveness in children not established",
  short: "FDA label (metoprolol IV)",
};

sources["label-fentanyl-inj"] = {
  id: "label-fentanyl-inj",
  title: "Hospira • Fentanyl Citrate Injection (DailyMed)",
  version:
    "SPL published 25 Aug 2026; Indications, Dosage and Administration and Warnings sections; read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=bfa8018a-4cbc-434b-e09e-782872b0340a",
  checked: "2026-12-16",
  scope:
    "Total dose for the operation, by how big it is: 2 mcg/kg for minor but painful surgery; 2-20 mcg/kg for major surgery, expecting to ventilate; 20-50 mcg/kg for open heart and long neurosurgical or orthopedic work; 50-100 mcg/kg, and exceptionally up to 150 mcg/kg, with oxygen and a muscle relaxant as a technique to attenuate the stress response. Maintenance 25-100 mcg, or up to half the loading dose, as vital signs indicate. Children 2 to 12 years: a reduced dose as low as 2-3 mcg/kg; no dose below 2 years. No infusion rate and no numeric onset are given. ECG monitoring is indicated when a neuroleptic is given with it",
  // U2.8c fix (D-86): the title names the injection; label-fentanyl (drug-5's own) is "FDA label (fentanyl)".
  short: "FDA label (fentanyl injection)",
};

sources["label-sufentanil"] = {
  id: "label-sufentanil",
  title: "Hospira • Sufentanil Citrate Injection (DailyMed)",
  version:
    "SPL published 3 Jun 2026; Indications, Dosage and Administration (intravenous and epidural) and Pharmacokinetics sections; read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=20293943-46ff-4345-1aa4-929b4e017a25",
  checked: "2026-12-16",
  scope:
    "Analgesic adjunct in an intubated, ventilated patient: 1-2 mcg/kg to start, incremental 10-25 mcg as needed; 2-8 mcg/kg where more of the stress response is to be obtunded; as the primary anesthetic 8-30 mcg/kg with 100% oxygen and a muscle relaxant. In the adjunct bands the total dose should not exceed 1 mcg/kg for each hour of expected surgical time. Children under 12 having cardiovascular surgery: 10-25 mcg/kg with 100% oxygen; no pediatric analgesic dose. Epidural for labor: 10-15 mcg with 10 mL of bupivacaine 0.125%, with or without epinephrine, mixed before injection, repeatable twice (three doses in all) at not less than one-hour intervals",
  short: "FDA label (sufentanil)",
};

sources["label-morphine-inj"] = {
  id: "label-morphine-inj",
  title: "Hospira • Morphine Sulfate Injection, preservative-free (DailyMed)",
  version:
    "SPL published 16 Oct 2026; Dosage and Administration and Contraindications sections; read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=be420e8b-bcb0-49b5-bb4d-1df8b9959809",
  checked: "2026-12-16",
  scope:
    "Intravenous use only: the usual adult starting dose is 0.1 to 0.2 mg/kg every 4 hours as needed, injected slowly, since rapid injection can cause chest wall rigidity. Contraindicated in significant respiratory depression; acute or severe bronchial asthma in an unmonitored setting or without resuscitative equipment; concurrent MAOI use or within the last 14 days; known or suspected gastrointestinal obstruction including paralytic ileus; and hypersensitivity to morphine",
  short: "FDA label (morphine)",
};

sources["label-duramorph"] = {
  id: "label-duramorph",
  title: "Hikma • DURAMORPH (morphine sulfate) Injection (DailyMed)",
  version:
    "SPL published 30 Jan 2026; Dosage for Intravenous, Epidural and Intrathecal Administration, and the boxed warning; read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=ebb18761-e5c4-4238-bb84-f9549f500210",
  checked: "2026-12-16",
  scope:
    "Intravenous 2-10 mg per 70 kg, titrated. Epidural: 5 mg in the lumbar region may relieve pain for up to 24 hours, then 1-2 mg increments if an hour brings no relief, and not more than 10 mg in 24 hours. Intrathecal: usually a tenth of the epidural dose, a single injection of 0.2-1 mg for up to 24 hours; repeated intrathecal injections are not recommended. Keep neuraxial use to the lumbar area and the epidural route in preference to the intrathecal one; observe in a fully equipped and staffed setting for at least 24 hours, because single-dose neuraxial morphine can depress respiration up to 24 hours later; naloxone 0.6 mg/hr for 24 hours may reduce intrathecal side effects",
  short: "FDA label (Duramorph)",
};

sources["label-praxbind"] = {
  id: "label-praxbind",
  title: "Boehringer Ingelheim • PRAXBIND (idarucizumab) Injection (DailyMed)",
  version:
    "SPL published 8 Feb 2024; Dosage and Administration, Contraindications, Warnings and Pediatric Use sections; read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=c7400f8a-dcf4-a6df-6d07-983081b1bf34",
  checked: "2026-12-16",
  scope:
    "5 g IV as two 2.5 g/50 mL vials, given as two consecutive infusions or as two consecutive bolus injections by syringe; limited data support a second 5 g. Dabigatran can be restarted 24 hours later. No contraindications. Warnings: reversal exposes the patient to the thrombotic risk of the underlying disease; in a few patients coagulation tests rose again 12-24 hours later; the dose holds 4 g of sorbitol, a risk in hereditary fructose intolerance. Safety and effectiveness in children not established",
  short: "FDA label (Praxbind)",
};

sources["label-desmopressin-inj"] = {
  id: "label-desmopressin-inj",
  title: "Sun Pharmaceutical • Desmopressin Acetate Injection (DailyMed)",
  version:
    "SPL published 19 Oct 2026; boxed warning, Dosage and Administration, Contraindications and Pediatric Use sections; read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=539d7da2-72b8-45f9-836c-4e3351dd488e",
  checked: "2026-12-16",
  scope:
    "Hemophilia A and type I von Willebrand disease with factor VIII above 5%: 0.3 mcg/kg actual body weight, to a maximum of 20 mcg, IV over 15-30 minutes, 30 minutes before a procedure; repeat after 8-12 hours, then daily if needed; tachyphylaxis if given more often than every 48 hours. Not indicated in severe type I disease or with an abnormal molecular form of factor VIII. Boxed warning: hyponatremia, which can be fatal; check that sodium is normal before a dose. Contraindicated in hypersensitivity, creatinine clearance below 50 mL/min, hyponatremia or a history of it, SIADH, polydipsia, and with loop diuretics or systemic or inhaled glucocorticoids. Established from 3 months of age for hemophilia A and von Willebrand disease",
  short: "FDA label (desmopressin)",
};

sources["label-dantrium-iv"] = {
  id: "label-dantrium-iv",
  title: "Par Health USA • Dantrium Intravenous (dantrolene sodium) (DailyMed)",
  version:
    "SPL published 28 Apr 2026; Contraindications, Warnings, Dosage and Administration and Preparation sections; read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=4df35098-8702-46be-ac67-30cfdf1aa570",
  checked: "2026-12-16",
  scope:
    "Malignant hyperthermia: stop all triggers, give 100% oxygen, and give dantrolene by continuous rapid IV push from a minimum of 1 mg/kg until signs subside or a cumulative 10 mg/kg is reached; repeat the regimen if signs return. Children take the adult dose. Prophylaxis 2.5 mg/kg over about an hour, starting about 75 minutes before anesthesia. After a crisis, oral dantrolene 4-8 mg/kg/day in four doses for 1-3 days. Each 20 mg vial holds 3 g mannitol and is reconstituted with 60 mL sterile water, not dextrose or saline, used within 6 hours. No contraindications. Calcium channel blockers with IV dantrolene have caused hyperkalemia and cardiovascular collapse",
  short: "FDA label (Dantrium IV)",
};

sources["label-ryanodex"] = {
  id: "label-ryanodex",
  title: "Eagle Pharmaceuticals • RYANODEX (dantrolene sodium) for injectable suspension (DailyMed)",
  version: "SPL published 1 Nov 2024; Dosage and Administration section; read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=8f7b3ac0-604d-4c78-b545-5e0f8ea3d698",
  checked: "2026-12-16",
  scope:
    "250 mg vial reconstituted with 5 mL sterile water (not dextrose or saline), used within 6 hours. Malignant hyperthermia: IV push of at least 1 mg/kg, more boluses to a cumulative 10 mg/kg while signs continue, and the same again from 1 mg/kg if they return. Prophylaxis 2.5 mg/kg over at least 1 minute about 75 minutes before surgery",
  short: "FDA label (Ryanodex)",
};

sources["label-calcium-chloride"] = {
  id: "label-calcium-chloride",
  title: "Glenmark • Calcium Chloride Injection, 10% (DailyMed)",
  version:
    "SPL published 27 Nov 2026; Indications, Dosage and Administration, Contraindications and Warnings sections; read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=28c8a6c6-ffe4-40ed-816c-bd9e23464e4e",
  checked: "2026-12-16",
  scope:
    "Indicated for acute symptomatic hypocalcemia in adults and children. Adults 200-1,000 mg, children 2.7-5 mg/kg, by slow IV infusion in a central or deep vein, not as a bolus, at no more than 1 mL/minute (100 mg/minute); 200 mg or 2.7 mg/kg in renal impairment. 10% is 100 mg/mL, 27 mg or 1.4 mEq of elemental calcium per mL. Contraindicated in ventricular fibrillation, in asystole and electromechanical dissociation, and in newborns who need ceftriaxone. Avoid with digoxin (arrhythmias); faster than 1 mL/minute can cause hypotension, bradycardia, arrhythmia and syncope",
  short: "FDA label (calcium chloride)",
};

sources["label-magnesium-sulfate"] = {
  id: "label-magnesium-sulfate",
  title: "Baxter • Magnesium Sulfate in Water for Injection (DailyMed)",
  version:
    "SPL published 27 Nov 2026; Indications, Contraindications, Warnings, Precautions and Dosage sections; read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=ea05b8f9-6e11-45c3-824a-4a78818019df",
  checked: "2026-12-16",
  scope:
    "Indicated to prevent and control seizures in preeclampsia and eclampsia. Severe preeclampsia or eclampsia: total initial dose 10-14 g; 4 g IV at no more than 150 mg/minute except in severe eclampsia with seizures, with 4-5 g IM into each buttock, or 1-2 g/hour by constant IV infusion after the IV dose; no more than 30-40 g in 24 hours. Overdose: IV calcium, 10-20 mL of a 5% solution (0.5-1 g), counters hypermagnesemia. Reflexes fade above about 4 mEq/L and vanish near 10 mEq/L, where respiratory paralysis and heart block can occur; renal excretion only, so caution in renal impairment. Contraindication as printed: IV magnesium is not to be given to mothers with toxemia in the 2 hours before delivery. Continuous use beyond 5-7 days in pregnancy can cause fetal hypocalcemia and bone abnormalities",
  short: "FDA label (magnesium sulfate)",
};

sources["label-dexamethasone-inj"] = {
  id: "label-dexamethasone-inj",
  title: "Fresenius Kabi • Dexamethasone Sodium Phosphate Injection (DailyMed)",
  version: "SPL published 16 Nov 2026; Indications, Contraindications and Warnings sections; read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=4fedef4f-ec96-4f36-b2f0-01e243e3b89e",
  checked: "2026-12-16",
  scope:
    "PONV is not a labelled indication, so the label gives no antiemetic dose. Contraindicated in systemic fungal infection and in hypersensitivity; live vaccines are contraindicated in people taking immunosuppressive doses. Corticosteroids suppress the immune system and raise the risk of infection with any pathogen. Contains benzyl alcohol and sodium sulfite",
  short: "FDA label (dexamethasone)",
};

sources["label-transderm-scop"] = {
  id: "label-transderm-scop",
  title: "Baxter • TRANSDERM SCOP (scopolamine) transdermal system (DailyMed)",
  version:
    "SPL published 6 Nov 2026; Dosage and Administration, Contraindications, Warnings and Pediatric Use sections; read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=b877a694-a1d0-4280-937a-a06820b12a88",
  checked: "2026-12-16",
  scope:
    "Each system delivers about 1 mg of scopolamine over 3 days. PONV, for surgery other than cesarean delivery: apply behind one ear the evening before surgery and remove it 24 hours after surgery; motion sickness: at least 4 hours before the effect is needed. Contraindicated in angle-closure glaucoma and in hypersensitivity to scopolamine or other belladonna alkaloids. Warnings include acute angle-closure glaucoma, neuropsychiatric effects and hyperthermia, fatal in some cases. Safety and effectiveness in children not established; children are especially prone to its anticholinergic effects",
  short: "FDA label (Transderm Scop)",
};

sources["label-demerol"] = {
  id: "label-demerol",
  title: "Hospira • DEMEROL (meperidine hydrochloride) Injection (DailyMed)",
  version:
    "SPL published 22 Jul 2026; Dosage and Administration, Contraindications and Warnings sections; read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=b31d1308-28c3-43f4-e0a6-2f3ed76b8975",
  checked: "2026-12-16",
  scope:
    "Pain: adults 50-150 mg IM or SC every 3-4 hours; children 0.5-0.8 mg/lb IM or SC up to the adult dose, every 3-4 hours; IV as repeated slow fractional doses (for example 10 mg/mL) or a dilute infusion (1 mg/mL), titrated. Preoperative: adults 50-100 mg, children 0.5-1 mg/lb, IM or SC 30-90 minutes before anesthesia. Contraindicated with an MAO inhibitor now or recently. Warns of serotonin syndrome with serotonergic drugs, SSRIs and SNRIs named",
  short: "FDA label (Demerol)",
};

sources["label-sodium-bicarbonate"] = {
  id: "label-sodium-bicarbonate",
  title: "Hospira • Sodium Bicarbonate Injection, USP (DailyMed)",
  version: "SPL published 11 Mar 2026; Indications, Warnings and Dosage sections; read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=084f5572-8c1f-4802-b179-ca0cc838fc68",
  checked: "2026-12-16",
  scope:
    "Indicated in metabolic acidosis including cardiac arrest. In cardiac arrest: one to two 50 mL vials (44.6-100 mEq) rapidly IV, then 50 mL every 5-10 min if needed, guided by arterial pH and blood gases. Less urgent acidosis: 2-5 mEq/kg over 4-8 h. Children under 2 years: no faster than 10 mL/min of hypertonic solution and no more than 8 mEq/kg/day, because of hypernatremia and intracranial hemorrhage; in an emergency such as arrest that risk is weighed against death from acidosis",
  short: "FDA label (sodium bicarbonate)",
};

sources["label-dilaudid-inj"] = {
  id: "label-dilaudid-inj",
  title: "Fresenius Kabi • DILAUDID (hydromorphone) Injection (DailyMed)",
  version: "SPL published 31 Aug 2026; sections 2.2, 2.4 and 8.4; read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=9eebd88a-5632-460f-b7b6-26c8a180540d",
  checked: "2026-12-16",
  scope:
    "Opioid-naive adults: 0.2-1 mg IV every 2-3 h, given slowly over at least 2-3 min; lower the first dose in the elderly or debilitated, which may mean 0.2 mg. Hepatic or renal impairment: start at one-quarter to one-half the usual starting dose, by the degree of impairment, and watch closely while titrating. Safety and effectiveness in pediatric patients have not been established",
  short: "FDA label (Dilaudid injection)",
};

sources["label-alfenta"] = {
  id: "label-alfenta",
  title: "Akorn / Taylor Pharmaceuticals • ALFENTA (alfentanil) Injection (DailyMed)",
  version: "SPL published 19 Mar 2008 (text rev. 06/05), the only injectable alfentanil label on DailyMed; Dosage Guidelines; read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=bb56df52-5abf-47dc-ab8d-902cfe19ccb2",
  checked: "2026-12-16",
  scope:
    "Spontaneous or assisted ventilation: induction of analgesia 8-20 mcg/kg, total 8-40 mcg/kg for procedures up to 30 min; continuous infusion 0.5-3 mcg/kg/min with nitrous oxide and oxygen. No duration-of-action figure. \"Clinical data to support the use of ALFENTA in patients under 12 years of age are not presently available\"",
  short: "FDA label (Alfenta)",
};

sources["label-ultiva"] = {
  id: "label-ultiva",
  title: "Mylan Institutional • ULTIVA (remifentanil) for Injection (DailyMed)",
  version: "SPL published 20 Aug 2026; section 2.2 and Table 1; read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=4dbcb8f9-1987-4b66-bd2f-d251fda0be10",
  checked: "2026-12-16",
  scope:
    "Induction infusion 0.5-1 mcg/kg/min; if intubation is to occur less than 8 min after the infusion starts, 1 mcg/kg may be given over 30-60 s as well. Maintenance 0.25 mcg/kg/min typically, range 0.05-2. Postoperative analgesia 0.025 mcg/kg/min, raised in 0.025 mcg/kg/min steps every 5 min. Children 1-12 years: 0.25 mcg/kg/min, range 0.05-1.3. Birth to 2 months: 0.4 mcg/kg/min, range 0.4-1.0. Contraindicated epidurally and intrathecally because of the glycine vehicle",
  short: "FDA label (Ultiva)",
};

sources["label-rocuronium"] = {
  id: "label-rocuronium",
  title: "Hospira • Rocuronium Bromide Injection (DailyMed)",
  version: "SPL published 7 Dec 2026; sections 2.2, 2.3 and 2.5; read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=309aeb1b-8022-4df7-8194-ae6529e3395c",
  checked: "2026-12-16",
  scope:
    "Initial dose 0.6 mg/kg whatever the anesthetic, 80% block in a median of 1 min (range 0.4-6) and intubation complete within 2 min in most patients; rapid sequence intubation 0.6-1.2 mg/kg. Maintenance 0.1, 0.15 or 0.2 mg/kg at 25% recovery of T1 (3 twitches), giving a median 12, 17 and 24 min of clinical duration. Continuous infusion from 12 mcg/kg/min at 10% recovery (one twitch), titrated by the nerve stimulator; trial rates ranged from 4 to 16 mcg/kg/min. ICU: after 0.6-1.2 mg/kg, 8 mcg/kg/min supported 6-12 h of ventilation",
  short: "FDA label (rocuronium)",
};

sources["label-cisatracurium"] = {
  id: "label-cisatracurium",
  title: "Fresenius Kabi • Cisatracurium Besylate Injection (DailyMed)",
  version: "SPL published 10 Dec 2026; sections 2.2 and 2.6; read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=f78a07e2-0d3b-4460-b29e-8c10c90afbda",
  checked: "2026-12-16",
  scope:
    "Tracheal intubation in adults with a propofol or thiopental induction: 0.15-0.2 mg/kg by bolus; doses up to 0.4 mg/kg have been given safely, including in serious cardiovascular disease. 0.15 mg/kg gives a clinically effective block (25% recovery) of about 43 min (range 34-58); 0.1 mg/kg about 28 min (21-38). Neuromuscular disease (myasthenia gravis, myasthenic syndrome, carcinomatosis): maximum initial bolus 0.02 mg/kg. Geriatric patients and end-stage renal disease: maximum block is about 1 min slower, so wait at least 1 min longer before intubating. Infusion after recovery begins: 3 mcg/kg/min, then 1-2 mcg/kg/min to maintain the block; in the ICU 3 mcg/kg/min, range 0.5-10.2",
  short: "FDA label (cisatracurium)",
};

sources["label-vecuronium"] = {
  id: "label-vecuronium",
  title: "Phlow • Vecuronium Bromide for Injection (DailyMed)",
  version: "SPL published 26 Oct 2026; Dosage and Administration; read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=b012b1b1-9e59-4525-8f4d-dae98344d15f",
  checked: "2026-12-16",
  scope:
    "Intubation 0.08-0.1 mg/kg (1.4-1.75 times the ED90) by IV bolus, good or excellent non-emergency intubating conditions in 2.5-3 min and first twitch depression in about 1 min. The first maintenance dose, suggested 0.01-0.015 mg/kg, is generally needed 25-40 min after the intubating dose under balanced anesthesia; under enflurane 0.01 mg/kg is about equal to 0.015 mg/kg under balanced anesthesia",
  short: "FDA label (vecuronium)",
};

sources["label-phenylephrine-inj"] = {
  id: "label-phenylephrine-inj",
  title: "Dr. Reddy's • Phenylephrine Hydrochloride Injection (DailyMed)",
  version: "SPL published 10 Apr 2026; section 2.2; read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=71b8fb8a-e13a-246f-f7b4-aa912b9ccd54",
  checked: "2026-12-16",
  scope:
    "Clinically important hypotension in anesthesia: bolus 50-250 mcg IV, the most frequently reported initial bolus being 50 or 100 mcg; or a continuous infusion of 0.5-1.4 mcg/kg/min titrated to the blood pressure goal, not to exceed 200 mcg/min",
  // U2.8c fix (D-86): the title names the injection; label-phenylephrine (drug-12's own) is "FDA label (phenylephrine)".
  short: "FDA label (phenylephrine injection)",
};

sources["label-ephedrine-inj"] = {
  id: "label-ephedrine-inj",
  title: "Fresenius Kabi • Ephedrine Sulfate Injection (DailyMed)",
  version: "SPL published 2 Nov 2026; sections 2.2 and 2.3; read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=5ecd9746-25c7-4bd4-9503-eb97e7db5aa5",
  checked: "2026-12-16",
  scope:
    "Clinically important hypotension in the setting of anesthesia: an initial 5-10 mg IV bolus, further boluses as needed, titrated to the blood pressure goal, not to exceed a total of 50 mg. For bolus use, dilute 50 mg (1 mL of 50 mg/mL) with 9 mL of 5% dextrose or 0.9% sodium chloride to 5 mg/mL",
  // U2.8c fix (D-86): the title names the injection; label-ephedrine (drug-13's own) is "FDA label (ephedrine)".
  short: "FDA label (ephedrine injection)",
};

sources["label-norepinephrine"] = {
  id: "label-norepinephrine",
  title: "Baxter • Norepinephrine Bitartrate in Dextrose or Sodium Chloride Injection (DailyMed)",
  version: "SPL published 9 Dec 2026; sections 2.1 and 2.2; read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=6363e9b4-29df-4553-904d-a563e5adda6e",
  checked: "2026-12-16",
  scope:
    "Initial dosage 8-12 mcg/min by IV infusion, then adjusted to the desired hemodynamic effect; typical maintenance 2-4 mcg/min. No bolus dose is given. Blood pressure every 2 min until the target is reached, then every 5 min for the rest of the infusion. Correct hypovolemia first, and suspect occult hypovolemia if the patient does not respond. Infuse into a large vein; avoid leg veins in the elderly and in occlusive vascular disease of the legs, and avoid a catheter-tie-in technique",
  short: "FDA label (norepinephrine)",
};

sources["label-nicardipine"] = {
  id: "label-nicardipine",
  title: "Fresenius Kabi • Nicardipine Hydrochloride Injection (DailyMed)",
  version: "SPL published 1 Oct 2026; sections 2.1 to 2.5; read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=6fd1dafe-4b51-49c7-bce1-c4295b2bd292",
  checked: "2026-12-16",
  scope:
    "Start at 5 mg/hr and raise by 2.5 mg/hr every 15 min, or every 5 min for a rapid reduction, to a maximum of 15 mg/hr. Once the target is reached, cut the rate, for example to 3 mg/hr. In trials the average maintenance rate was 3 mg/hr, and 8 mg/hr in severe hypertension; the mean time to response was 12 min in severe hypertension and 77 +/- 5 min after surgery",
  short: "FDA label (nicardipine)",
};

sources["label-labetalol-inj"] = {
  id: "label-labetalol-inj",
  title: "Baxter • Labetalol Hydrochloride Injection (DailyMed)",
  version: "SPL published 30 Nov 2026; Dosage and Administration; read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=b17a7b3a-e7a5-4987-ae85-ad970e7540c7",
  checked: "2026-12-16",
  scope:
    "Repeated injection: 20 mg (0.25 mg/kg for an 80 kg patient) by slow IV injection over 2 min, then 40 or 80 mg every 10 min to effect or to a cumulative 300 mg; maximum effect usually within 5 min of each injection. Continuous infusion: 2 mg/min from a 1 mg/mL or 2 mg/3 mL dilution",
  short: "FDA label (labetalol)",
};

sources["label-droperidol"] = {
  id: "label-droperidol",
  title: "American Regent • Droperidol Injection (DailyMed)",
  version: "SPL published 21 Mar 2023; boxed warning and Dosage and Administration; read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=147e033d-d997-4ef6-8bb5-a9ba372590b2",
  checked: "2026-12-16",
  scope:
    "Boxed warning: QT prolongation and torsade de pointes have been reported at or below recommended doses, some in patients with no known risk factors and some fatal; droperidol is reserved for patients who fail other adequate treatments; all patients should have a 12-lead ECG before administration and it should NOT be given if the QTc is over 440 ms in a man or 450 ms in a woman; where the benefit is judged to outweigh the risk, ECG monitoring before and for 2-3 h after. Contraindicated in known or suspected QT prolongation, including congenital long QT syndrome. Adults: 2.5 mg IM or slow IV, with further 1.25 mg doses only with caution. Children 2-12 years: maximum initial dose 0.1 mg/kg; safety under 2 years is not established",
  short: "FDA label (droperidol)",
};

sources["label-ondansetron-inj"] = {
  id: "label-ondansetron-inj",
  title: "Apotex • Ondansetron Injection (DailyMed)",
  version: "SPL published 26 Oct 2026; section 2.2 Table 1; read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=60d09eb8-40e8-48f8-bbbf-70ba701754e2",
  checked: "2026-12-16",
  scope:
    "Prevention of postoperative nausea and vomiting, single dose, undiluted: adults and children over 12 years 4 mg IV over at least 30 s and preferably 2-5 min, or 4 mg IM, given immediately before induction, or afterwards if no prophylaxis was given and nausea or vomiting begins within 2 h of surgery; children 1 month to 12 years 4 mg over 40 kg, 0.1 mg/kg at 40 kg or less. A second postoperative 4 mg dose after a 4 mg prophylactic dose gives no further control of nausea and vomiting. A 16 mg dose infused over 15 min raised QTcF by a mean 9.1 ms",
  short: "FDA label (ondansetron)",
};

sources["label-promethazine-inj"] = {
  id: "label-promethazine-inj",
  title: "Henry Schein • Promethazine Hydrochloride Injection (DailyMed)",
  version: "SPL published 18 Nov 2026; boxed warning, Contraindications, Warnings and Dosage; read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=7fa840ad-10e7-4faf-9325-451648604161",
  checked: "2026-12-16",
  scope:
    "Contraindicated under 2 years of age because of potentially fatal respiratory depression, and used with caution at 2 years and older; avoid in compromised respiratory function or risk of respiratory failure (COPD, sleep apnea). Severe chemical irritation and tissue damage, including gangrene, regardless of the route of parenteral administration, worst after intra-arterial or subcutaneous injection; intra-arterial use is contraindicated; deep intramuscular injection is the preferred route; stop an infusion at once if pain or burning occurs and look for arterial injection or extravasation. Postoperative nausea and vomiting: 12.5-25 mg, no more often than every 4 h",
  short: "FDA label (promethazine)",
};

sources["label-naloxone"] = {
  id: "label-naloxone",
  title: "Baxter • Naloxone Hydrochloride Injection, USP (DailyMed)",
  version: "SPL published 2 Dec 2026; Dosage and Administration and Pediatric Use sections; read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=3d8813be-6d22-46f1-ac25-0d8a817a521c",
  checked: "2026-12-16",
  scope:
    "Known or suspected opioid overdose in adults: 0.4-2 mg IV, repeated every 2-3 min; question the diagnosis after 10 mg. Postoperative opioid depression in adults: increments of 0.1-0.2 mg IV every 2-3 min, titrated to adequate ventilation without pain; repeat doses may be needed every 1-2 h. Children, overdose: 0.01 mg/kg IV first, then 0.1 mg/kg if that does not improve the child. Children, postoperative depression: increments of 0.005-0.01 mg IV every 2-3 min. Neonates, opioid-induced depression: 0.01 mg/kg IV, IM or SC, repeated as for adult postoperative depression. Neonatal plasma half-life 3.1 +/- 0.5 h; adult serum half-life 30-81 min. Naloxone given to the mother shortly before delivery lasts only the first 2 h of neonatal life, and has no apparent benefit in a newly born infant whose asphyxia is not opioid-related",
  short: "FDA label (naloxone)",
};

sources["label-isoflurane"] = {
  id: "label-isoflurane",
  title: "Baxter • FORANE (isoflurane, USP) (DailyMed)",
  version: "SPL published 19 Feb 2026; Dosage and Administration, Table 1 and Contraindications; read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=3d30eb8d-a62e-475f-926b-78ba63bee9c8",
  checked: "2026-12-16",
  scope:
    "MAC in 100% oxygen by age (Table 1): preterm under 32 weeks 1.28%, preterm 32-37 weeks 1.41%, 0-1 month 1.60%, 1-6 months 1.87%, 6-12 months 1.80%, 1-5 years 1.60%, 6-10 years 1.45%, 11-18 years 1.38%, 19-30 years 1.28%, 31-55 years 1.15%, 55-83 years 1.05%; in 70% nitrous oxide 0.56% at 19-30, 0.50% at 31-55 and 0.37% at 55-83. Inspired 1.5-3% usually gives surgical anesthesia in 7-10 min, but induction may cause coughing, breath holding, laryngospasm and bronchospasm. Surgical levels are held with 1-2.5% alongside nitrous oxide, or a further 0.5-1% with oxygen alone. Contraindicated where general anesthesia is contraindicated, in known sensitivity to halogenated agents, in known or suspected genetic susceptibility to malignant hyperthermia, and after confirmed hepatitis or unexplained moderate to severe hepatic dysfunction following a halogenated inhalational anesthetic. Coronary steal is not among the label's contraindications",
  short: "FDA label (isoflurane)",
};

sources["label-desflurane"] = {
  id: "label-desflurane",
  title: "Baxter • SUPRANE (desflurane, USP) (DailyMed)",
  version: "SPL published 3 Dec 2026; Dosage and Administration, Table 1 and Contraindications; read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=3fe3d468-d283-4dd0-a1a7-29291a9b2d0b",
  checked: "2026-12-16",
  scope:
    "MAC in 100% oxygen by age (Table 1): 2 weeks 9.2%, 10 weeks 9.4%, 9 months 10.0%, 2 years 9.1%, 4 years 8.6%, 7 years 8.1%, 25 years 7.3%, 45 years 6.0%, 70 years 5.2%; in 60% nitrous oxide 7.5% at 9 months, 6.4% at 3 years, 4.0% at 25, 2.8% at 45 and 1.7% at 70. Surgical levels are held with 2.5-8.5% in adults and 5.2-10% in children, with or without nitrous oxide; after an intravenous induction it can be started at about 0.5-1 MAC. Over 1 MAC it may raise the heart rate, so a rising rate is not a reliable sign of light anesthesia. With a space-occupying intracranial lesion it should be given at 0.8 MAC or less with a barbiturate induction and hyperventilation. Contraindicated for induction of anesthesia in pediatric patients, in known or suspected genetic susceptibility to malignant hyperthermia, where general anesthesia is contraindicated, in known sensitivity to halogenated agents, and after unexplained moderate to severe hepatic dysfunction following a halogenated agent",
  short: "FDA label (desflurane)",
};

sources["label-ketalar"] = {
  id: "label-ketalar",
  title: "Par Health USA • KETALAR (ketamine hydrochloride) Injection (DailyMed)",
  version: "SPL published 26 Mar 2026; Dosage and Administration, Contraindications and Pediatric Use; read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=14e8f864-8b8a-4e7e-8439-e510d3107063",
  checked: "2026-12-16",
  scope:
    "Induction, intravenous: 1-4.5 mg/kg given slowly over 60 seconds, the average needed for 5-10 min of surgical anesthesia being 2 mg/kg, with onset within 30 seconds; it may also be infused at 0.5 mg/kg/min. Induction, intramuscular: 6.5-13 mg/kg, where 9-13 mg/kg usually gives surgical anesthesia in 3-4 min lasting 12-25 min. Maintenance: increments of one-half to the full induction dose as needed, or a slow microdrip of 0.1-0.5 mg/min; purposeless and tonic-clonic movements do not mean the plane is light. Give an antisialagogue before induction, and a benzodiazepine to prevent emergence phenomena. Not recommended where nil per os guidance has not been followed. Contraindicated where a significant rise in blood pressure would be a serious hazard, and in known hypersensitivity. Safety and effectiveness below 16 years of age have not been established; longer than 3 h in a child under 3 years raises the question of long-term cognitive deficit",
  short: "FDA label (Ketalar)",
};

sources["label-midazolam-inj"] = {
  id: "label-midazolam-inj",
  title: "Hospira • Midazolam Hydrochloride Injection (DailyMed)",
  version: "SPL published 13 Aug 2026; boxed warning, Contraindications and Dosage and Administration; read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=1abda8b8-48a8-4995-af86-39220d1aa240",
  checked: "2026-12-16",
  scope:
    "Boxed warning: intravenous midazolam has been associated with respiratory depression and respiratory arrest, above all when used for sedation outside critical care, with death or hypoxic encephalopathy where this was not recognised and treated; it is for settings with continuous respiratory and cardiac monitoring, resuscitation drugs and size-appropriate airway equipment to hand, and a deeply sedated child needs a dedicated person other than the proceduralist watching throughout; with opioids it can cause profound sedation, respiratory depression, coma and death. Sedation, healthy adult under 60: titrate, some respond to 1 mg, no more than 2.5 mg over at least 2 min, a total over 5 mg usually unnecessary, and about 30% less with opioid premedication. Age 60 or older, debilitated or chronically ill: no more than 1.5 mg over no less than 2 min, then no more than 1 mg per 2 min, total over 3.5 mg usually unnecessary. Maintenance: increments of 25% of the dose that first reached the endpoint. Induction, adult under 55: 0.3-0.35 mg/kg unpremedicated, 0.15-0.35 mg/kg (typically 0.25) premedicated. Children: 6 months to 5 years 0.05-0.1 mg/kg to a total usually under 6 mg; 6-12 years 0.025-0.05 mg/kg to a total usually under 10 mg; 12-16 years as adults. Contraindicated in known hypersensitivity and in acute narrow-angle glaucoma",
  // U2.8c fix: the title names the injection; label-midazolam (drug-4's own label) is "FDA label (midazolam)".
  short: "FDA label (midazolam injection)",
};

sources["label-dexmedetomidine"] = {
  id: "label-dexmedetomidine",
  title: "Mylan Institutional • Dexmedetomidine Injection (DailyMed)",
  version: "SPL published 11 Dec 2026; Tables 1 and 2 of Dosage and Administration, Contraindications, Pediatric Use; read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=ebdfe2e8-30ca-4f18-935a-41bcbbce4937",
  checked: "2026-12-16",
  scope:
    "Procedural sedation in an adult: a loading infusion of 1 mcg/kg over 10 min (0.5 mcg/kg over 10 min for a less invasive procedure such as ophthalmic surgery, and 0.5 mcg/kg over 10 min over 65 years), then a maintenance infusion generally started at 0.6 mcg/kg/h and titrated between 0.2 and 1 mcg/kg/h. Awake fiberoptic intubation: 1 mcg/kg over 10 min, then 0.7 mcg/kg/h until the tube is secured. Intensive care sedation: 1 mcg/kg over 10 min, then 0.2-0.7 mcg/kg/h, with a dose reduction considered over 65 years and in hepatic impairment. Children, sedation during non-invasive procedures: a loading infusion of 1.5 mcg/kg over 10 min from 1 month to under 2 years and 2 mcg/kg over 10 min from 2 to under 18 years, then a maintenance infusion generally started at 1.5 mcg/kg/h and titrated between 0.5 and 1.5 mcg/kg/h; safety and effectiveness are not established under 1 month, nor for intensive care sedation in children, where the trials did not meet their primary endpoint. Contraindications: none. Warnings: clinically significant bradycardia and sinus arrest, reported in young healthy volunteers with high vagal tone and after rapid or bolus administration; hypotension and bradycardia more pronounced in hypovolemia, diabetes, chronic hypertension and the elderly; caution in advanced heart block or severe ventricular dysfunction",
  short: "FDA label (dexmedetomidine)",
};

sources["label-lorazepam-inj"] = {
  id: "label-lorazepam-inj",
  title: "Civica • Lorazepam Injection, USP (DailyMed)",
  version: "SPL published 11 Nov 2026; Contraindications and Dosage and Administration; read 16 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=5140798d-8571-41fb-84a4-e182aac3f64c",
  checked: "2026-12-16",
  scope:
    "Preanesthetic, intravenous: 2 mg in total, or 0.044 mg/kg, whichever is the smaller; this suffices for most adults and ordinarily should not be exceeded over 50 years of age, though up to 0.05 mg/kg to a total of 4 mg may be given where more amnesia would help, 15-20 min before the procedure. Preanesthetic, intramuscular: 0.05 mg/kg up to a maximum of 4 mg, at least 2 h before, injected deep into muscle. Status epilepticus: 4 mg slowly (2 mg/min) at 18 years and older, repeated once after 10-15 min if seizures continue. Before intravenous use the solution must be diluted with an equal volume of compatible fluid and given no faster than 2 mg/min, with airway equipment to hand. The intended effects of the recommended adult dose usually last 6-8 h. No dose adjustment is needed in the elderly or in hepatic disease; halve the dose with probenecid or valproate. Contraindicated in known sensitivity to benzodiazepines or to the vehicle (polyethylene glycol, propylene glycol and benzyl alcohol), acute narrow-angle glaucoma, sleep apnea syndrome, severe respiratory insufficiency except where anxiety relief is needed in a ventilated patient, and in premature infants because of the benzyl alcohol. There are insufficient data to recommend a dose under 18 years of age by either route, and safety in children is not established",
  short: "FDA label (lorazepam)",
};

sources["lit-jsa-mh2025"] = {
  id: "lit-jsa-mh2025",
  title:
    "Japanese Society of Anesthesiologists guideline for management of malignant hyperthermia in 2025. J Anesth. PMID 41504952",
  version: "Guideline, English version, open access (PMC12860801); treatment section read 21 Dec 2026",
  url: "https://doi.org/10.1007/s00540-025-03647-y",
  checked: "2026-12-21",
  scope:
    "Sets no upper limit for dantrolene: repeat until ETCO2, temperature and rigidity improve; notes that Western guidelines go above 10 mg/kg while it remains effective, and that the Japanese label stops at 7 mg/kg (S-364)",
  short: "JSA 2025",
};

sources["lit-sinton2022"] = {
  id: "lit-sinton2022",
  title:
    "Sinton JW, Cooper DS, Wiley S. Down syndrome and the autonomic nervous system, an educational review for the anesthesiologist. Paediatr Anaesth 2022;32(5):609–616. PMID 35156260",
  version: "Review, open access (PMC9355312); Table 2, adapted from the Pediatric Advanced Life Support guidelines; read 24 Dec 2026",
  url: "https://doi.org/10.1111/pan.14416",
  checked: "2026-12-24",
  scope:
    "Hypotension in children, systolic pressure: below 60 mmHg at 0–28 days (full-term), below 70 at 1–12 months, below 70 + 2 × age in years at 1–10 years, below 90 from 10 years (S-403)",
  short: "PALS limits, Sinton 2022",
};

// S-430: brand names for the drug searches (content/searchAliases.ts); DailyMed lists no label under them.
sources["fda-toradol"] = {
  id: "fda-toradol",
  title: "Drugs@FDA • TORADOL (ketorolac tromethamine) injection, NDA 019698",
  version: "FDA approval record (Roche Palo Alto; discontinued); read 24 Dec 2026",
  url: "https://www.accessdata.fda.gov/scripts/cder/daf/index.cfm?event=overview.process&ApplNo=019698",
  checked: "2026-12-24",
  scope: "Toradol is a brand of ketorolac tromethamine; this record is the injection (S-430)",
  short: "Drugs@FDA (Toradol)",
};

// S-673: the salt, dose and rate of calcium for magnesium toxicity.
sources["chestnut6-ch35"] = {
  id: "chestnut6-ch35",
  title: "Chestnut's Obstetric Anesthesia: Principles and Practice, 6th ed., chapter 35 (Hypertensive Disorders)",
  version: "Elsevier 2020; ch 35, magnesium sulfate section; read 24 Dec 2026",
  url: "",
  checked: "2026-12-24",
  scope: "Suspected magnesium toxicity: stop the infusion and give calcium gluconate 1 g IV over 10 min",
  short: "Chestnut 6e ch 35",
};

// S-679: the glycopyrrolate page's label; its record is written out, as the drug entry has no url for the loop above.
sources["label-glycopyrrolate"] = {
  id: "label-glycopyrrolate",
  title: "Hikma • Glycopyrrolate Injection, USP (DailyMed)",
  version:
    "SPL published 17 Dec 2026, version 8; label revised Oct 2026; sections 1 to 8, 10 to 12; read 24 Dec 2026",
  url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=516cc4f8-3583-4405-ab66-29d4fcc56d05",
  checked: "2026-12-24",
  scope:
    "Reversal, adults and children: 0.2 mg IV for each 1 mg of neostigmine or 5 mg of pyridostigmine. During surgery: adults 0.1 mg IV every 2–3 min as needed; children 0.004 mg/kg IV, no more than 0.1 mg in a single dose. Before anesthesia: 0.004 mg/kg IM 30–60 min before induction; under 2 years up to 0.009 mg/kg. Peptic ulcer, adults only: 0.1 mg IV or IM every 4 h, 3 or 4 times daily. IV onset within 1 min; IM 15–30 min, peak about 30–45 min; vagal block 2–3 h, dry mouth up to 7 h. Contains benzyl alcohol 9 mg/mL: a product without it for neonates through 44 weeks postmenstrual age when possible",
  short: "FDA label (glycopyrrolate)",
};
