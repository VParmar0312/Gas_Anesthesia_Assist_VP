<!-- CANONICAL COPY. Edit here, then regenerate the Drive copy (see "Keeping copies in sync" below). -->
> **Canonical copy** of the anesthesia textbook index for every studio project. Moved here on 27 Nov 2026 from
> `lag-anesthesia-subi/design/review/REFERENCE-INDEX.md` (commit `e44de3a`). Titles, chapter maps and Drive file IDs only:
> no textbook text. The per-file list with Drive IDs is [`DRIVE-FILES.csv`](DRIVE-FILES.csv) (313 PDFs); how to fetch
> and read the books is [`HOW-TO-READ.md`](HOW-TO-READ.md).
>
> **"Reference for" columns** name units of the LA General sub-I site (`lag-anesthesia-subi`). Other projects record their
> own mapping in their own repo (or in [`FEATURE-MINING.md`](FEATURE-MINING.md)); do not add product columns here.
>
> **Keeping copies in sync** (proposal D3 in `ops/DECISIONS.md`, not yet decided): this file is the source; the Drive copy
> `_REFERENCE-INDEX.md` (file `1Lxu-mjl6j2OF1QuGet2vW6Te-ythqwLO`) is generated from it plus `DRIVE-FILES.csv` by
> `scripts/drive_copy.py`, and `python3 scripts/drive_copy.py --check <downloaded copy>` reports drift.
>
> **Errata found while moving (27 Nov 2026):**
> 1. AHA sheets: the folder holds **21 distinct sheets and 8 duplicate copies** (files ending ` (1).pdf`), counted from
>    the Phase A table. The original line said 19 and 10; corrected below.
> 2. Ehrenwerth: the Drive copy is the **2nd edition (2013)**, but the lag-anesthesia-subi ledger cites "Ehrenwerth 3e"
>    131 times and the site's visible citations mix "2e" and "3e". Logged in `OWNER-QUEUE.md`; the title page of file
>    `1_` (ID `16Cm618R0FRlqfLo1InCnrLpKkeT-1zmr`) settles which edition was read.

# Reference index: textbooks in the Drive folder "Anesthesia Reference"

**Built:** 13 November 2026 (Phase A of `NEXT-SESSION-PROMPT.md`). **Scope:** titles and mappings only. No textbook text is stored in this repository.

**Folder:** <https://drive.google.com/drive/folders/1EV2BEz-a3UPvANYBQdJ_ARcjsjpZJLXw> · 15 subfolders · 314 files (313 PDFs, 1 `.DS_Store`). The per-file list with Drive file IDs is the "Textbook index" table in `PROGRESS-LEDGER.md`.

## How to use this index

- **File names.** Every book is split by PDF page, not by chapter. A file is named `<first PDF page>_<folder name twice>.pdf`; this index writes it as the prefix only, for example `95_` in the Morgan & Mikhail folder. PDF page numbers are positions in the original PDF, not printed page numbers.
- **"Starts in"** gives the file and the page inside that file where the chapter opens. A chapter runs on into the following files until the next chapter starts. For books located by running header (Chestnut, TEE, Gaba) the page given is the first page carrying that chapter's header, which is the chapter's second page.
- **Fetching.** Use the Drive download tool with the file ID from the ledger; the result is saved as a PDF on disk. Extract text with `pdftotext -layout`. Listing the folders again is slow (the search tool returns full metadata per file), so use the IDs.
- **"Reference for"** names the site unit the chapter backs: Learn pages, drug cards (`src/data/drugs.ts`), chalk talks (`src/data/talks.ts`), calculators (`src/lib/calcs.js`), simulator scenarios (`src/sim/crisis/`), case packs and the virtual machine. "Planned" marks content the overhaul plan calls for that is not built yet. E- and M- numbers are the open engine items in `SIM-RESPONSE-MATRIX.md`.

## What is in the folder, and what is not

| Book | Edition found in the files | Files | PDF pages | Chapters |
|---|---|---|---|---|
| Morgan & Mikhail's Clinical Anesthesiology | 7th | 26 | 2352 | 59 |
| Miller's Basics of Anesthesia (Pardo) | 8th | 29 | 947 | 49 |
| Barash, Cullen, and Stoelting's Clinical Anesthesia | 9th | 87 | 5335 | 59 + 7 appendices |
| Stoelting's Pharmacology & Physiology in Anesthetic Practice | 6th | 9 | 2969 | 47 |
| Nunn's Applied Respiratory Physiology | 8th | 10 | 605 | 34 |
| Crisis Management in Anesthesiology (Gaba, Fish, Howard, Burden) | 3rd | 3 | 425 | 13 chapters, 101 events |
| Anesthesiologist's Manual of Surgical Procedures (Jaffe) | 6th | 26 | 3469 | 16 sections + 11 appendices |
| Anesthesia Equipment: Principles and Applications (Ehrenwerth) | 2nd | 22 | 767 | 34 |
| The MGH Textbook of Anesthetic Equipment | 1st | 16 | 407 | 30 |
| Chestnut's Obstetric Anesthesia | 6th | 12 | 1310 | 54 |
| Cottrell and Patel's Neuroanesthesia | 6th | 13 | 522 | 29 |
| Hadzic's Textbook of Regional Anesthesia and Acute Pain Management: Self-Assessment and Review | 2019 (1st) | 21 | 449 | question-and-answer companion, about 80 short chapters |
| Practical TEE (exact title not confirmed; no title page in the files) | 2nd (as labelled) | 8 | 349 | 21 |
| Stanford Emergency Manual: Cognitive Aids for Perioperative Crises | v4.4, 2022 | 2 | 60 | 26 events |
| American Heart Association 2025 algorithm sheets | 2025 | 29 | 29 | 29 files (21 distinct sheets, 8 duplicate copies) |

**Named in the session prompt but not in the folder:** the full *Miller's Anesthesia*, *Kaplan's Cardiac Anesthesia* and the *Stanford CA-1 Guide 2022*. Barash (not named in the prompt) is present and covers the role of the comprehensive text. The cardiac sources available are Morgan & Mikhail chapters 20–22, Barash chapters 12, 13, 39 and 40, Miller's Basics chapter 26, Gaba chapter 11, Jaffe section 6 and the TEE book.

**Hadzic is the self-assessment companion**, a question-and-answer book, not the main textbook. Its explanations can be used to check regional content, but its questions are not to be reused as site questions.

**Five AHA sheets are image-only PDFs** (no text layer): PALS Tachyarrhythmia, BLS Child FBAO, BLS Infant FBAO, and Pediatric BLS Figures 9 and 10. They open and render; read them by converting the page to PNG.

## 1. Morgan & Mikhail's Clinical Anesthesiology, 7th edition (Butterworth, Mackey, Wasnick; McGraw Hill, 2022)

**Drive folder:** `1ISL34ZuGYl_qQQNugxzPJOm3aESmaQON` · **Use:** Core text for most Learn pages, drug cards and calculators.

| Ch | Title | Starts in | Reference for |
|---|---|---|---|
| 1 | The Practice of Anesthesiology | `1_` p19 | No site unit |
| 2 | The Operating Room Environment | `1_` p31 | Virtual machine: component explainers, missions, checkout, fault finder; talk `ventilation`; calc `cylinder`; scenarios `o2fail` `highpaw` `power`; planned ventilator school |
| 3 | Breathing Systems | `1_` p66 | Virtual machine: component explainers, missions, checkout, fault finder; talk `ventilation`; calc `cylinder`; scenarios `o2fail` `highpaw` `power`; planned ventilator school |
| 4 | The Anesthesia Workstation | `1_` p88 | Virtual machine: component explainers, missions, checkout, fault finder; talk `ventilation`; calc `cylinder`; scenarios `o2fail` `highpaw` `power`; planned ventilator school |
| 5 | Cardiovascular Monitoring | `95_` p38 | Learn `monitoring`; calcs `map` `hemodynamics`; planned arterial/CVP waveform page and rhythm atlas; sim arterial trace and ECG |
| 6 | Noncardiovascular Monitoring | `149_` p41 | Learn `monitoring`; talk `oxygen`; sim monitor consistency and alarm order; planned depth-of-anesthesia and temperature pages |
| 7 | Pharmacological Principles | `203_` p21 | Talk `csht`; calcs `dilution` `infusion` `dose-volume` `percent`; planned pharmacokinetics basics page |
| 8 | Inhalation Anesthetics | `203_` p37 | Learn `inhaled`; talk `inhaled`; drug card sevoflurane; calc `mac`; machine wash-in time constant |
| 9 | Intravenous Anesthetics | `203_` p72 | Drug cards propofol, etomidate, ketamine, midazolam, dexmedetomidine; talks `induction` `csht`; calc `induction`; planned induction-sequence page; sim drug time courses |
| 10 | Analgesic Agents | `203_` p97 | Drug cards fentanyl, hydromorphone, remifentanil, acetaminophen, ketorolac; calc `pca`; planned opioid equianalgesia calculator and opioids talk; sim naloxone (M-4) |
| 11 | Neuromuscular Blocking Agents | `308_` p10 | Learn `nmb`; talk `nmb`; drug cards succinylcholine, rocuronium, cisatracurium, sugammadex, neostigmine, glycopyrrolate; calc `reversal`; planned residual-blockade scenario |
| 12 | Cholinesterase Inhibitors & Other Pharmacological Antagonists to Neuromuscular Blocking Agents | `308_` p47 | Learn `nmb`; talk `nmb`; drug cards succinylcholine, rocuronium, cisatracurium, sugammadex, neostigmine, glycopyrrolate; calc `reversal`; planned residual-blockade scenario |
| 13 | Anticholinergic Drugs | `308_` p65 | Drug cards phenylephrine, ephedrine, epinephrine, norepinephrine, vasopressin, labetalol, esmolol, hydralazine, atropine, glycopyrrolate; talk `pressors`; calc `infusion`; sim drug responses (E-1, E-2, M-4); planned autonomic pharmacology page |
| 14 | Adrenergic Agonists & Antagonists | `308_` p73 | Drug cards phenylephrine, ephedrine, epinephrine, norepinephrine, vasopressin, labetalol, esmolol, hydralazine, atropine, glycopyrrolate; talk `pressors`; calc `infusion`; sim drug responses (E-1, E-2, M-4); planned autonomic pharmacology page |
| 15 | Hypotensive Agents | `308_` p96 | Drug cards phenylephrine, ephedrine, epinephrine, norepinephrine, vasopressin, labetalol, esmolol, hydralazine, atropine, glycopyrrolate; talk `pressors`; calc `infusion`; sim drug responses (E-1, E-2, M-4); planned autonomic pharmacology page |
| 16 | Local Anesthetics | `308_` p110 | Drug cards lidocaine, bupivacaine, lipid-emulsion; calc `local`; scenario `last`; planned local anesthetics page and LAST talk |
| 17 | Adjuncts to Anesthesia | `422_` p16 | Learn `ponv`; drug cards ondansetron, dexamethasone, scopolamine; planned antiemetics talk |
| 18 | Preoperative Assessment, Premedication, & Perioperative Documentation | `422_` p53 | Learn `preop`; pre-chart builder and worked examples; planned comorbidity cards, home-medication table |
| 19 | Airway Management | `422_` p71 | `/airway`; talk `airway`; calc `ett`; scenario `airway` (CICO, M-11); planned laryngospasm and aspiration scenarios |
| 20 | Cardiovascular Physiology & Anesthesia | `517_` p42 | Talks `pv-loops` `hypotension`; calcs `hemodynamics` `oxygen-delivery` `perfusion`; sim physiology engine; planned cardiac output and oxygen delivery page |
| 21 | Anesthesia for Patients with Cardiovascular Disease | `586_` p30 | Case pack `cabg`; planned cardiac worked example, cardiac primer, valve lesions talk; scenarios `ischemia` `rvfail` |
| 22 | Anesthesia for Cardiovascular Surgery | `706_` p1 | Case pack `cabg`; planned cardiac worked example, cardiac primer, valve lesions talk; scenarios `ischemia` `rvfail` |
| 23 | Respiratory Physiology & Anesthesia | `706_` p86 | Talks `oxygen` `hypoxemia` `ventilation`; calcs `alveolar-gas` `pf-ratio` `vent`; scenarios `hypoxemia` `bronchospasm`; sim E-6; planned ventilator modes page |
| 24 | Anesthesia for Patients with Respiratory Disease | `813_` p46 | Scenario `bronchospasm` (M-5); planned COPD/asthma comorbidity card |
| 25 | Anesthesia for Thoracic Surgery | `813_` p76 | Planned thoracic primer and one-lung ventilation talk; machine one-lung mission |
| 26 | Neurophysiology & Anesthesia | `907_` p28 | Talk `neuro`; case pack `craniotomy`; worked example (craniotomy); calc `perfusion`; planned neuro primer and ICP talk |
| 27 | Anesthesia for Neurosurgery | `907_` p60 | Talk `neuro`; case pack `craniotomy`; worked example (craniotomy); calc `perfusion`; planned neuro primer and ICP talk |
| 28 | Anesthesia for Patients with Neurological & Psychiatric Diseases | `907_` p91 | Planned comorbidity cards and home-medication continue/hold table |
| 29 | Anesthesia for Patients with Neuromuscular Disease | `907_` p118 | Planned comorbidity cards and home-medication continue/hold table |
| 30 | Kidney Physiology & Anesthesia | `1033_` p20 | Case pack and case `lap-chole`; planned lap-chole (obesity, OSA) worked example; planned comorbidity cards |
| 31 | Anesthesia for Patients with Kidney Disease | `1033_` p59 | Case pack and case `lap-chole`; planned lap-chole (obesity, OSA) worked example; planned comorbidity cards |
| 32 | Anesthesia for Genitourinary Surgery | `1033_` p92 | Planned comorbidity cards and home-medication continue/hold table |
| 33 | Hepatic Physiology & Anesthesia | `1145_` p11 | Planned comorbidity cards and home-medication continue/hold table |
| 34 | Anesthesia for Patients with Liver Disease | `1145_` p39 | Case pack and case `lap-chole`; planned lap-chole (obesity, OSA) worked example; planned comorbidity cards |
| 35 | Anesthesia for Patients with Endocrine Disease | `1145_` p71 | Case pack and case `lap-chole`; planned lap-chole (obesity, OSA) worked example; planned comorbidity cards |
| 36 | Anesthesia for Ophthalmic Surgery | `1145_` p103 | Case packs `ent-shared-airway` `peds-outpatient`; worked example (tonsillectomy); planned adult ENT worked example; scenario `airwayfire` |
| 37 | Anesthesia for Otolaryngology–Head & Neck Surgery | `1145_` p124 | Case packs `ent-shared-airway` `peds-outpatient`; worked example (tonsillectomy); planned adult ENT worked example; scenario `airwayfire` |
| 38 | Anesthesia for Orthopedic Surgery | `1145_` p149 | Planned regional basics and positioning pages; planned hip fracture and total knee cases |
| 39 | Anesthesia for Trauma & Emergency Surgery | `1302_` p18 | Scenario `trauma`; case pack `urgent-abdomen`; planned trauma primer |
| 40 | Maternal & Fetal Physiology & Anesthesia | `1302_` p54 | Planned obstetric worked example, obstetric primer and obstetric talk; scenario `highspinal` |
| 41 | Obstetric Anesthesia | `1302_` p82 | Planned obstetric worked example, obstetric primer and obstetric talk; scenario `highspinal` |
| 42 | Pediatric Anesthesia | `1431_` p12 | Case pack `peds-outpatient`; calcs `peds-weight` `peds-drugs`; worked example (tonsillectomy); planned pediatric primer and talk |
| 43 | Geriatric Anesthesia | `1431_` p59 | Case pack and case `lap-chole`; planned lap-chole (obesity, OSA) worked example; planned comorbidity cards; Planned comorbidity cards and home-medication continue/hold table |
| 44 | Ambulatory & Non–Operating Room Anesthesia | `1431_` p82 | Case pack `peds-outpatient`; Learn `ponv` `emergence`; planned PACU page |
| 45 | Spinal, Epidural, & Caudal Blocks | `1513_` p28 | Talk `neuraxial`; scenario `highspinal`; planned neuraxial page and anticoagulant timing table |
| 46 | Peripheral Nerve Blocks | `1579_` p30 | Planned regional basics page; calc `local`; scenario `last` |
| 47 | Chronic Pain Management | `1676_` p27 | Planned pain and multimodal analgesia page; calc `pca` |
| 48 | Enhanced Recovery Protocols & Optimization of Perioperative Outcomes | `1790_` p22 | Case pack `peds-outpatient`; Learn `ponv` `emergence`; planned PACU page |
| 49 | Management of Patients with Fluid & Electrolyte Disturbances | `1790_` p56 | Learn `fluids-blood`; calcs `fluids` `sodium-calcium`; sim E-11 (potassium, magnesium, glucose); planned hyperkalemic arrest scenario |
| 50 | Acid–Base Management | `1869_` p38 | Calc `acid-base`; planned acid–base stepper and talk; sim lactate and pH |
| 51 | Fluid Management & Blood Component Therapy | `1869_` p75 | Learn `fluids-blood`; calcs `fluids` `sodium-calcium`; sim E-11 (potassium, magnesium, glucose); planned hyperkalemic arrest scenario; Learn `fluids-blood` `teg`; calcs `ebv` `abl` `transfusion` `mtp`; scenarios `hemorrhage` `transfusion` `trauma`; planned transfusion talk and anticoagulant timing |
| 52 | Thermoregulation, Hypothermia, & Malignant Hyperthermia | `1869_` p113 | Drug card dantrolene; scenario `mh` (M-9); planned temperature page |
| 53 | Nutrition in Perioperative & Critical Care | `1869_` p128 | Planned ventilator modes page and machine ventilator school; talk `ventilation` |
| 54 | Anesthetic Complications | `1869_` p138 | `/emergencies`; sim debrief and crisis resource management cues |
| 55 | Cardiopulmonary Resuscitation | `2034_` p20 | `/emergencies`; scenarios `pea` `brady` `svt` `vf`; sim E-1, E-12, M-12 |
| 56 | Postanesthesia Care | `2077_` p17 | Learn `emergence`; scenario `delayed`; planned PACU page |
| 57 | Common Clinical Concerns in Critical Care Medicine | `2077_` p49 | Planned ventilator modes page and machine ventilator school; talk `ventilation` |
| 58 | Inhalation Therapy & Mechanical Ventilation in the PACU & ICU | `2077_` p88 | Planned ventilator modes page and machine ventilator school; talk `ventilation` |
| 59 | Safety, Quality, & Performance Improvement | `2195_` p9 | `/emergencies`; sim debrief and crisis resource management cues |

## 2. Miller's Basics of Anesthesia, 8th edition (Pardo; Elsevier, 2023)

**Drive folder:** `1sw8xNME7tq7RaXTDy8C4h4kpmLeIxsfr` · **Use:** Sub-I and CA-1 depth; first choice for Learn page wording and quick questions.

| Ch | Title | Starts in | Reference for |
|---|---|---|---|
| 1 | Scope of Anesthesia Practice | `1_` p27 | No site unit |
| 2 | Learning Anesthesia | `1_` p35 | No site unit |
| 3 | Clinician Well-Being | `1_` p42 | No site unit |
| 4 | Basic Pharmacologic Principles | `50_` p6 | Talk `csht`; calcs `dilution` `infusion` `dose-volume` `percent`; planned pharmacokinetics basics page |
| 5 | Clinical Cardiac and Pulmonary Physiology | `50_` p26 | Talks `pv-loops` `hypotension`; calcs `hemodynamics` `oxygen-delivery` `perfusion`; sim physiology engine; planned cardiac output and oxygen delivery page |
| 6 | Autonomic Nervous System | `81_` p13 | Drug cards phenylephrine, ephedrine, epinephrine, norepinephrine, vasopressin, labetalol, esmolol, hydralazine, atropine, glycopyrrolate; talk `pressors`; calc `infusion`; sim drug responses (E-1, E-2, M-4); planned autonomic pharmacology page |
| 7 | Inhaled Anesthetics | `81_` p26 | Learn `inhaled`; talk `inhaled`; drug card sevoflurane; calc `mac`; machine wash-in time constant |
| 8 | Intravenous Anesthetics | `110_` p22 | Drug cards propofol, etomidate, ketamine, midazolam, dexmedetomidine; talks `induction` `csht`; calc `induction`; planned induction-sequence page; sim drug time courses |
| 9 | Opioids | `137_` p13 | Drug cards fentanyl, hydromorphone, remifentanil, acetaminophen, ketorolac; calc `pca`; planned opioid equianalgesia calculator and opioids talk; sim naloxone (M-4) |
| 10 | Local Anesthetics | `137_` p31 | Drug cards lidocaine, bupivacaine, lipid-emulsion; calc `local`; scenario `last`; planned local anesthetics page and LAST talk |
| 11 | Neuromuscular Blocking and Reversal Agents | `171_` p14 | Learn `nmb`; talk `nmb`; drug cards succinylcholine, rocuronium, cisatracurium, sugammadex, neostigmine, glycopyrrolate; calc `reversal`; planned residual-blockade scenario |
| 12 | Anesthetic Neurotoxicity | `203_` p7 | No site unit |
| 13 | Preoperative Evaluation | `203_` p17 | Learn `preop`; pre-chart builder and worked examples; planned comorbidity cards, home-medication table |
| 14 | Choice of Anesthetic Technique | `236_` p10 | Learn `preop`; pre-chart builder and worked examples; planned comorbidity cards, home-medication table |
| 15 | Anesthesia Delivery Systems | `236_` p18 | Virtual machine: component explainers, missions, checkout, fault finder; talk `ventilation`; calc `cylinder`; scenarios `o2fail` `highpaw` `power`; planned ventilator school |
| 16 | Airway Management | `269_` p9 | `/airway`; talk `airway`; calc `ett`; scenario `airway` (CICO, M-11); planned laryngospasm and aspiration scenarios |
| 17 | Spinal, Epidural, and Caudal Anesthesia | `298_` p16 | Talk `neuraxial`; scenario `highspinal`; planned neuraxial page and anticoagulant timing table |
| 18 | Peripheral Nerve Blocks | `330_` p13 | Planned regional basics page; calc `local`; scenario `last` |
| 19 | Patient Positioning and Associated Risks | `357_` p4 | Planned positioning and nerve injury page |
| 20 | Anesthetic Monitoring | `357_` p19 | Learn `monitoring`; talk `oxygen`; sim monitor consistency and alarm order; planned depth-of-anesthesia and temperature pages |
| 21 | Point-of-Care Ultrasound | `389_` p19 | Planned cardiac primer (TEE basic views talk) |
| 22 | Acid–Base Balance and Blood Gas Analysis | `418_` p7 | Calc `acid-base`; planned acid–base stepper and talk; sim lactate and pH |
| 23 | Hemostasis | `418_` p21 | Learn `fluids-blood` `teg`; calcs `ebv` `abl` `transfusion` `mtp`; scenarios `hemorrhage` `transfusion` `trauma`; planned transfusion talk and anticoagulant timing |
| 24 | Fluid Management | `449_` p13 | Learn `fluids-blood`; calcs `fluids` `sodium-calcium`; sim E-11 (potassium, magnesium, glucose); planned hyperkalemic arrest scenario |
| 25 | Blood Therapy | `449_` p21 | Learn `fluids-blood` `teg`; calcs `ebv` `abl` `transfusion` `mtp`; scenarios `hemorrhage` `transfusion` `trauma`; planned transfusion talk and anticoagulant timing |
| 26 | Cardiovascular Disease | `449_` p35 | Case pack `cabg`; planned cardiac worked example, cardiac primer, valve lesions talk; scenarios `ischemia` `rvfail` |
| 27 | Chronic Pulmonary Disease | `486_` p16 | Scenario `bronchospasm` (M-5); planned COPD/asthma comorbidity card |
| 28 | Renal, Liver, and Biliary Tract Disease | `515_` p8 | Case pack and case `lap-chole`; planned lap-chole (obesity, OSA) worked example; planned comorbidity cards |
| 29 | Nutritional, Gastrointestinal, and Endocrine Disease | `515_` p25 | Case pack and case `lap-chole`; planned lap-chole (obesity, OSA) worked example; planned comorbidity cards |
| 30 | Central Nervous System Disease | `547_` p10 | Talk `neuro`; case pack `craniotomy`; worked example (craniotomy); calc `perfusion`; planned neuro primer and ICP talk |
| 31 | Ophthalmology and Otolaryngology | `547_` p24 | Case packs `ent-shared-airway` `peds-outpatient`; worked example (tonsillectomy); planned adult ENT worked example; scenario `airwayfire` |
| 32 | Orthopedic Surgery | `547_` p37 | Planned regional basics and positioning pages; planned hip fracture and total knee cases |
| 33 | Obstetrics | `584_` p18 | Planned obstetric worked example, obstetric primer and obstetric talk; scenario `highspinal` |
| 34 | Pediatrics | `616_` p21 | Case pack `peds-outpatient`; calcs `peds-weight` `peds-drugs`; worked example (tonsillectomy); planned pediatric primer and talk |
| 35 | Geriatrics | `649_` p18 | Case pack and case `lap-chole`; planned lap-chole (obesity, OSA) worked example; planned comorbidity cards; Planned comorbidity cards and home-medication continue/hold table |
| 36 | Organ Transplantation | `678_` p8 | Planned comorbidity cards and home-medication continue/hold table |
| 37 | Outpatient Anesthesia | `678_` p18 | Case pack `peds-outpatient`; Learn `ponv` `emergence`; planned PACU page |
| 38 | Anesthesia for Procedures in Nonoperating Room Locations | `678_` p25 | Case pack `peds-outpatient`; Learn `ponv` `emergence`; planned PACU page |
| 39 | Postanesthesia Recovery | `714_` p8 | Learn `emergence`; scenario `delayed`; planned PACU page |
| 40 | Perioperative Pain Management | `714_` p27 | Planned pain and multimodal analgesia page; calc `pca` |
| 41 | Critical Care Medicine | `753_` p7 | Planned ventilator modes page and machine ventilator school; talk `ventilation` |
| 42 | Perioperative Medicine | `753_` p25 | Learn `preop`; pre-chart builder and worked examples; planned comorbidity cards, home-medication table |
| 43 | Anesthesia for Trauma | `790_` p3 | Scenario `trauma`; case pack `urgent-abdomen`; planned trauma primer |
| 44 | Chronic Pain Management | `790_` p29 | Planned pain and multimodal analgesia page; calc `pca` |
| 45 | Cardiopulmonary Resuscitation | `821_` p14 | `/emergencies`; scenarios `pea` `brady` `svt` `vf`; sim E-1, E-12, M-12 |
| 46 | Quality and Patient Safety in Anesthesia Care | `847_` p7 | `/emergencies`; sim debrief and crisis resource management cues |
| 47 | Palliative Care | `847_` p17 | No site unit |
| 48 | Sleep Medicine and Anesthesia | `877_` p3 | Case pack and case `lap-chole`; planned lap-chole (obesity, OSA) worked example; planned comorbidity cards |
| 49 | Anesthesia and Environmental Health | `877_` p22 | No site unit |

## 3. Barash, Cullen, and Stoelting's Clinical Anesthesia, 9th edition (Cullen, Stock, Ortega, Sharar, Holt, Connor, Nathan; Wolters Kluwer, 2024)

**Drive folder:** `1IzfP9HBkeTkme1aACNP0wkI6shJyk4NP` · **Use:** Comprehensive reference. In the folder in place of the full Miller's Anesthesia.

| Ch | Title | Starts in | Reference for |
|---|---|---|---|
| 1 | The History of Anesthesia | `1_` p84 | No site unit |
| 2 | The Practice of Anesthesiology | `1_` p157 | No site unit |
| 3 | Occupational Health and Well-Being | `236_` p1 | No site unit |
| 4 | Anesthetic Risk, Quality Improvement, and Liability | `236_` p44 | `/emergencies`; sim debrief and crisis resource management cues |
| 5 | Electrical Safety and Fires in the Operating Room | `305_` p18 | Scenarios `airwayfire` `fieldfire` `power` |
| 6 | Genomic Basis of Perioperative Precision Medicine | `392_` p21 | No site unit |
| 7 | Experimental Design and Statistics | `446_` p51 | No site unit |
| 8 | Inflammation, Wound Healing, and Infection | `527_` p25 | No site unit |
| 9 | The Allergic Response | `585_` p24 | Scenario `anaphylaxis` (M-6) |
| 10 | Mechanisms of Anesthesia and Consciousness | `585_` p77 | Learn `inhaled`; talk `inhaled`; drug card sevoflurane; calc `mac`; machine wash-in time constant |
| 11 | Basic Principles of Clinical Pharmacology | `702_` p31 | Talk `csht`; calcs `dilution` `infusion` `dose-volume` `percent`; planned pharmacokinetics basics page |
| 12 | Cardiac Anatomy and Physiology | `845_` p1 | Talks `pv-loops` `hypotension`; calcs `hemodynamics` `oxygen-delivery` `perfusion`; sim physiology engine; planned cardiac output and oxygen delivery page |
| 13 | Autonomic and Cardiovascular Pharmacology | `890_` p50 | Drug cards phenylephrine, ephedrine, epinephrine, norepinephrine, vasopressin, labetalol, esmolol, hydralazine, atropine, glycopyrrolate; talk `pressors`; calc `infusion`; sim drug responses (E-1, E-2, M-4); planned autonomic pharmacology page |
| 14 | Autonomic Nervous System Anatomy and Physiology | `954_` p70 | Drug cards phenylephrine, ephedrine, epinephrine, norepinephrine, vasopressin, labetalol, esmolol, hydralazine, atropine, glycopyrrolate; talk `pressors`; calc `infusion`; sim drug responses (E-1, E-2, M-4); planned autonomic pharmacology page |
| 15 | Respiratory Function in Anesthesia | `1067_` p40 | Talks `oxygen` `hypoxemia` `ventilation`; calcs `alveolar-gas` `pf-ratio` `vent`; scenarios `hypoxemia` `bronchospasm`; sim E-6; planned ventilator modes page |
| 16 | Acid–Base, Fluids, and Electrolytes | `1145_` p3 | Learn `fluids-blood`; calcs `fluids` `sodium-calcium`; sim E-11 (potassium, magnesium, glucose); planned hyperkalemic arrest scenario; Calc `acid-base`; planned acid–base stepper and talk; sim lactate and pH |
| 17 | Hemostasis and Transfusion Medicine | `1223_` p41 | Learn `fluids-blood` `teg`; calcs `ebv` `abl` `transfusion` `mtp`; scenarios `hemorrhage` `transfusion` `trauma`; planned transfusion talk and anticoagulant timing |
| 18 | Inhaled Anesthetics | `1381_` p1 | Learn `inhaled`; talk `inhaled`; drug card sevoflurane; calc `mac`; machine wash-in time constant |
| 19 | Intravenous Anesthetics | `1445_` p21 | Drug cards propofol, etomidate, ketamine, midazolam, dexmedetomidine; talks `induction` `csht`; calc `induction`; planned induction-sequence page; sim drug time courses |
| 20 | Opioids | `1445_` p83 | Drug cards fentanyl, hydromorphone, remifentanil, acetaminophen, ketorolac; calc `pca`; planned opioid equianalgesia calculator and opioids talk; sim naloxone (M-4) |
| 21 | Neuromuscular Blocking Drugs | `1580_` p20 | Learn `nmb`; talk `nmb`; drug cards succinylcholine, rocuronium, cisatracurium, sugammadex, neostigmine, glycopyrrolate; calc `reversal`; planned residual-blockade scenario |
| 22 | Local Anesthetics | `1637_` p36 | Drug cards lidocaine, bupivacaine, lipid-emulsion; calc `local`; scenario `last`; planned local anesthetics page and LAST talk |
| 23 | Preoperative Patient Assessment and Management | `1698_` p46 | Learn `preop`; pre-chart builder and worked examples; planned comorbidity cards, home-medication table |
| 24 | Rare Coexisting Diseases | `1764_` p62 | Learn `preop`; pre-chart builder and worked examples; planned comorbidity cards, home-medication table |
| 25 | The Anesthesia Workstation and Delivery Systems for Inhaled Anesthetics | `1932_` p1 | Virtual machine: component explainers, missions, checkout, fault finder; talk `ventilation`; calc `cylinder`; scenarios `o2fail` `highpaw` `power`; planned ventilator school; Learn `inhaled`; talk `inhaled`; drug card sevoflurane; calc `mac`; machine wash-in time constant |
| 26 | Commonly Used Monitoring Techniques | `2099_` p1 | Learn `monitoring`; talk `oxygen`; sim monitor consistency and alarm order; planned depth-of-anesthesia and temperature pages |
| 27 | Echocardiography and Point-of-Care Ultrasound | `2160_` p12 | Planned cardiac primer (TEE basic views talk) |
| 28 | Airway Management | `2282_` p13 | `/airway`; talk `airway`; calc `ett`; scenario `airway` (CICO, M-11); planned laryngospasm and aspiration scenarios |
| 29 | Patient Positioning and Potential Injuries | `2392_` p39 | Planned positioning and nerve injury page |
| 30 | Monitored Anesthesia Care | `2466_` p16 | Case pack `peds-outpatient`; Learn `ponv` `emergence`; planned PACU page |
| 31 | Ambulatory Anesthesia | `2466_` p89 | Case pack `peds-outpatient`; Learn `ponv` `emergence`; planned PACU page |
| 32 | Office-Based Anesthesia | `2559_` p35 | Case pack `peds-outpatient`; Learn `ponv` `emergence`; planned PACU page |
| 33 | Nonoperating Room Anesthesia | `2559_` p95 | Case pack `peds-outpatient`; Learn `ponv` `emergence`; planned PACU page |
| 34 | Anesthesia for the Older Patient | `2700_` p9 | Case pack and case `lap-chole`; planned lap-chole (obesity, OSA) worked example; planned comorbidity cards |
| 35 | Neuraxial Anesthesia | `2700_` p93 | Talk `neuraxial`; scenario `highspinal`; planned neuraxial page and anticoagulant timing table |
| 36 | Peripheral Nerve Blockade | `2845_` p47 | Planned regional basics page; calc `local`; scenario `last` |
| 37 | Anesthesia for Neurosurgery | `3029_` p27 | Talk `neuro`; case pack `craniotomy`; worked example (craniotomy); calc `perfusion`; planned neuro primer and ICP talk |
| 38 | Anesthesia for Thoracic Surgery | `3063_` p72 | Planned thoracic primer and one-lung ventilation talk; machine one-lung mission |
| 39 | Anesthesia for Cardiac Surgery | `3198_` p86 | Case pack `cabg`; planned cardiac worked example, cardiac primer, valve lesions talk; scenarios `ischemia` `rvfail` |
| 40 | Anesthesia for Vascular and Endovascular Surgery | `3307_` p77 | Case pack `cabg`; planned cardiac worked example, cardiac primer, valve lesions talk; scenarios `ischemia` `rvfail` |
| 41 | Obstetric Anesthesia | `3436_` p38 | Planned obstetric worked example, obstetric primer and obstetric talk; scenario `highspinal` |
| 42 | Neonatal Anesthesia | `3547_` p21 | Case pack `peds-outpatient`; calcs `peds-weight` `peds-drugs`; worked example (tonsillectomy); planned pediatric primer and talk |
| 43 | Pediatric Anesthesia | `3662_` p38 | Case pack `peds-outpatient`; calcs `peds-weight` `peds-drugs`; worked example (tonsillectomy); planned pediatric primer and talk |
| 44 | Anesthesia for Laparoscopic and Robotic Surgeries | `3775_` p23 | Case pack and case `lap-chole`; planned lap-chole (obesity, OSA) worked example; planned comorbidity cards |
| 45 | Anesthesia and Obesity | `3775_` p69 | Case pack and case `lap-chole`; planned lap-chole (obesity, OSA) worked example; planned comorbidity cards |
| 46 | The Liver: Surgery and Anesthesia | `3775_` p132 | Case pack and case `lap-chole`; planned lap-chole (obesity, OSA) worked example; planned comorbidity cards |
| 47 | Endocrine Function | `3966_` p21 | Case pack and case `lap-chole`; planned lap-chole (obesity, OSA) worked example; planned comorbidity cards; Planned hypoglycemia scenario; scenario `hypertension` (pheochromocytoma, M-7) |
| 48 | Anesthesia for Otolaryngologic Surgery | `4050_` p29 | Case packs `ent-shared-airway` `peds-outpatient`; worked example (tonsillectomy); planned adult ENT worked example; scenario `airwayfire` |
| 49 | Anesthesia for Ophthalmologic Surgery | `4115_` p19 | Case packs `ent-shared-airway` `peds-outpatient`; worked example (tonsillectomy); planned adult ENT worked example; scenario `airwayfire` |
| 50 | The Renal System and Anesthesia for Urologic Surgery | `4219_` p9 | Case pack and case `lap-chole`; planned lap-chole (obesity, OSA) worked example; planned comorbidity cards |
| 51 | Anesthesia for Orthopedic Surgery | `4289_` p69 | Planned regional basics and positioning pages; planned hip fracture and total knee cases |
| 52 | Transplant Anesthesia | `4382_` p25 | Planned comorbidity cards and home-medication continue/hold table |
| 53 | Anesthesia for Trauma and Burns | `4504_` p17 | Scenario `trauma`; case pack `urgent-abdomen`; planned trauma primer |
| 54 | Postanesthesia Recovery | `4504_` p60 | Learn `emergence`; scenario `delayed`; planned PACU page |
| 55 | Acute Pain Management | `4504_` p132 | Planned pain and multimodal analgesia page; calc `pca` |
| 56 | Chronic Pain Management | `4690_` p46 | Planned pain and multimodal analgesia page; calc `pca` |
| 57 | Critical Care Medicine | `4784_` p27 | Planned ventilator modes page and machine ventilator school; talk `ventilation` |
| 58 | Cardiopulmonary Resuscitation | `4900_` p1 | `/emergencies`; scenarios `pea` `brady` `svt` `vf`; sim E-1, E-12, M-12 |
| 59 | Disaster Preparedness | `4944_` p30 | No site unit |

Appendices (Formulas; Atlas of Electrocardiography; Pacemaker and ICD Protocols; ASA Standards, Guidelines and Statements; ASA Difficult Airway Algorithms; Herbal Medications) and the index are in files `5042_` to `5224_`. The Atlas of Electrocardiography backs the planned rhythm atlas; the Formulas appendix backs the calculators.

## 4. Stoelting's Pharmacology & Physiology in Anesthetic Practice, 6th edition (Flood, Rathmell, Urman; Wolters Kluwer, 2022)

**Drive folder:** `1kKyhaPKq3vVivIRoW6ONDyoi0amo8-7K` · **Use:** Drug onset, peak, duration and hemodynamic effect for drug cards and the simulator.

| Ch | Title | Starts in | Reference for |
|---|---|---|---|
| 1 | Basic Principles of Physiology | `1_` p105 | Virtual machine gas-law explainers; calc `cylinder` |
| 2 | Basic Principles of Pharmacology | `1_` p136 | Talk `csht`; calcs `dilution` `infusion` `dose-volume` `percent`; planned pharmacokinetics basics page |
| 3 | Neurophysiology | `1_` p236 | Talk `neuro`; case pack `craniotomy`; worked example (craniotomy); calc `perfusion`; planned neuro primer and ICP talk |
| 4 | Inhaled Anesthetics | `250_` p121 | Learn `inhaled`; talk `inhaled`; drug card sevoflurane; calc `mac`; machine wash-in time constant |
| 5 | Intravenous Sedatives and Hypnotics | `250_` p287 | Drug cards propofol, etomidate, ketamine, midazolam, dexmedetomidine; talks `induction` `csht`; calc `induction`; planned induction-sequence page; sim drug time courses |
| 6 | Pain Physiology | `541_` p140 | Planned pain and multimodal analgesia page; calc `pca` |
| 7 | Opioid Agonists and Antagonists | `541_` p171 | Drug cards fentanyl, hydromorphone, remifentanil, acetaminophen, ketorolac; calc `pca`; planned opioid equianalgesia calculator and opioids talk; sim naloxone (M-4) |
| 8 | Centrally Acting Nonopioid Analgesics | `541_` p291 | Drug cards fentanyl, hydromorphone, remifentanil, acetaminophen, ketorolac; calc `pca`; planned opioid equianalgesia calculator and opioids talk; sim naloxone (M-4) |
| 9 | Peripherally Acting Analgesics | `541_` p327 | Drug cards fentanyl, hydromorphone, remifentanil, acetaminophen, ketorolac; calc `pca`; planned opioid equianalgesia calculator and opioids talk; sim naloxone (M-4) |
| 10 | Local Anesthetics | `888_` p17 | Drug cards lidocaine, bupivacaine, lipid-emulsion; calc `local`; scenario `last`; planned local anesthetics page and LAST talk |
| 11 | Neuromuscular Physiology | `888_` p115 | Learn `nmb`; talk `nmb`; drug cards succinylcholine, rocuronium, cisatracurium, sugammadex, neostigmine, glycopyrrolate; calc `reversal`; planned residual-blockade scenario |
| 12 | Neuromuscular-Blocking Drugs and Reversal Agents | `888_` p141 | Learn `nmb`; talk `nmb`; drug cards succinylcholine, rocuronium, cisatracurium, sugammadex, neostigmine, glycopyrrolate; calc `reversal`; planned residual-blockade scenario |
| 13 | Neurologically Active Drugs | `888_` p207 | Planned comorbidity cards and home-medication continue/hold table |
| 14 | Circulatory Physiology | `888_` p273 | Talks `pv-loops` `hypotension`; calcs `hemodynamics` `oxygen-delivery` `perfusion`; sim physiology engine; planned cardiac output and oxygen delivery page |
| 15 | Cardiac Physiology | `1248_` p1 | Talks `pv-loops` `hypotension`; calcs `hemodynamics` `oxygen-delivery` `perfusion`; sim physiology engine; planned cardiac output and oxygen delivery page |
| 16 | Renal Physiology | `1248_` p80 | Case pack and case `lap-chole`; planned lap-chole (obesity, OSA) worked example; planned comorbidity cards |
| 17 | Intravenous Fluids and Electrolytes | `1248_` p127 | Learn `fluids-blood`; calcs `fluids` `sodium-calcium`; sim E-11 (potassium, magnesium, glucose); planned hyperkalemic arrest scenario |
| 18 | Sympathomimetic Drugs | `1248_` p173 | Drug cards phenylephrine, ephedrine, epinephrine, norepinephrine, vasopressin, labetalol, esmolol, hydralazine, atropine, glycopyrrolate; talk `pressors`; calc `infusion`; sim drug responses (E-1, E-2, M-4); planned autonomic pharmacology page |
| 19 | Sympatholytics Steven E. Miller | `1248_` p229 | Drug cards phenylephrine, ephedrine, epinephrine, norepinephrine, vasopressin, labetalol, esmolol, hydralazine, atropine, glycopyrrolate; talk `pressors`; calc `infusion`; sim drug responses (E-1, E-2, M-4); planned autonomic pharmacology page |
| 20 | Vasodilators | `1521_` p22 | Drug cards phenylephrine, ephedrine, epinephrine, norepinephrine, vasopressin, labetalol, esmolol, hydralazine, atropine, glycopyrrolate; talk `pressors`; calc `infusion`; sim drug responses (E-1, E-2, M-4); planned autonomic pharmacology page |
| 21 | Antiarrhythmic Drugs | `1521_` p74 | Drug cards phenylephrine, ephedrine, epinephrine, norepinephrine, vasopressin, labetalol, esmolol, hydralazine, atropine, glycopyrrolate; talk `pressors`; calc `infusion`; sim drug responses (E-1, E-2, M-4); planned autonomic pharmacology page |
| 22 | Diuretics | `1521_` p131 | Planned comorbidity cards and home-medication continue/hold table |
| 23 | Lipid-Lowering Drugs | `1521_` p161 | No site unit |
| 24 | Gas Exchange | `1521_` p183 | Talks `oxygen` `hypoxemia` `ventilation`; calcs `alveolar-gas` `pf-ratio` `vent`; scenarios `hypoxemia` `bronchospasm`; sim E-6; planned ventilator modes page |
| 25 | Respiratory Pharmacology | `1521_` p295 | Scenario `bronchospasm` (M-5); planned COPD/asthma comorbidity card |
| 26 | Acid–Base Disorders | `1824_` p56 | Calc `acid-base`; planned acid–base stepper and talk; sim lactate and pH |
| 27 | Physiology of Blood and Hemostasis | `1824_` p85 | Learn `fluids-blood` `teg`; calcs `ebv` `abl` `transfusion` `mtp`; scenarios `hemorrhage` `transfusion` `trauma`; planned transfusion talk and anticoagulant timing |
| 28 | Blood Products and Blood Components | `1824_` p110 | Learn `fluids-blood` `teg`; calcs `ebv` `abl` `transfusion` `mtp`; scenarios `hemorrhage` `transfusion` `trauma`; planned transfusion talk and anticoagulant timing |
| 29 | Procoagulants | `1824_` p156 | Learn `fluids-blood` `teg`; calcs `ebv` `abl` `transfusion` `mtp`; scenarios `hemorrhage` `transfusion` `trauma`; planned transfusion talk and anticoagulant timing |
| 30 | Anticoagulants | `1824_` p184 | Learn `fluids-blood` `teg`; calcs `ebv` `abl` `transfusion` `mtp`; scenarios `hemorrhage` `transfusion` `trauma`; planned transfusion talk and anticoagulant timing |
| 31 | Physiology and Management of Massive Transfusion | `1824_` p222 | Learn `fluids-blood` `teg`; calcs `ebv` `abl` `transfusion` `mtp`; scenarios `hemorrhage` `transfusion` `trauma`; planned transfusion talk and anticoagulant timing |
| 32 | Gastrointestinal Physiology | `1824_` p246 | No site unit |
| 33 | Metabolism | `1824_` p290 | No site unit |
| 34 | Antiemetics | `1824_` p317 | Learn `ponv`; drug cards ondansetron, dexamethasone, scopolamine; planned antiemetics talk |
| 35 | Antacids and Gastrointestinal Motility Drugs | `2173_` p1 | Learn `ponv`; drug cards ondansetron, dexamethasone, scopolamine; planned antiemetics talk |
| 36 | Nutrition | `2173_` p46 | No site unit |
| 37 | Normal Endocrine Function | `2173_` p102 | Case pack and case `lap-chole`; planned lap-chole (obesity, OSA) worked example; planned comorbidity cards; Planned hypoglycemia scenario; scenario `hypertension` (pheochromocytoma, M-7) |
| 38 | Drugs that Alter Glucose Regulation | `2173_` p147 | Planned hypoglycemia scenario; scenario `hypertension` (pheochromocytoma, M-7) |
| 39 | Drugs for the Treatment of Hypothyroidism and Hyperthyroidism | `2173_` p178 | No site unit |
| 40 | Other Endocrine Drugs | `2173_` p191 | Case pack and case `lap-chole`; planned lap-chole (obesity, OSA) worked example; planned comorbidity cards; Planned hypoglycemia scenario; scenario `hypertension` (pheochromocytoma, M-7) |
| 41 | Antimicrobials, Antiseptics, Disinfectants, and Management of Perioperative Infection | `2173_` p239 | Drug card cefazolin |
| 42 | Chemotherapeutic Drugs | `2173_` p308 | No site unit |
| 43 | Psychopharmacologic Drugs | `2173_` p377 | Planned comorbidity cards and home-medication continue/hold table |
| 44 | Physiology of the Newborn | `2641_` p16 | Case pack `peds-outpatient`; calcs `peds-weight` `peds-drugs`; worked example (tonsillectomy); planned pediatric primer and talk |
| 45 | Maternal and Fetal Physiology and Pharmacology | `2641_` p31 | Planned obstetric worked example, obstetric primer and obstetric talk; scenario `highspinal` |
| 46 | Physiology and Pharmacology of the Elderly | `2641_` p95 | Planned comorbidity cards and home-medication continue/hold table |
| 47 | Physiology and Pharmacology of Resuscitation | `2641_` p136 | `/emergencies`; scenarios `pea` `brady` `svt` `vf`; sim E-1, E-12, M-12 |

## 5. Nunn's Applied Respiratory Physiology, 8th edition (Lumb; Elsevier, 2017)

**Drive folder:** `1npa8kFi5ytslwewK4Pzh9x4dyVrl6yk9` · **Use:** Hypoxemia, apnea, shunt and ventilation physiology for the simulator and respiratory talks.

| Ch | Title | Starts in | Reference for |
|---|---|---|---|
| 1 | Functional Anatomy of the Respiratory Tract | `1_` p7 | Sim respiratory engine (E-6, hypoxic pulmonary vasoconstriction); talks `oxygen` `hypoxemia` |
| 2 | Elastic Forces and Lung Volumes | `17_` p6 | Talks `oxygen` `hypoxemia` `ventilation`; calcs `alveolar-gas` `pf-ratio` `vent`; scenarios `hypoxemia` `bronchospasm`; sim E-6; planned ventilator modes page |
| 3 | Respiratory System Resistance | `17_` p23 | Talks `oxygen` `hypoxemia` `ventilation`; calcs `alveolar-gas` `pf-ratio` `vent`; scenarios `hypoxemia` `bronchospasm`; sim E-6; planned ventilator modes page |
| 4 | Control of Breathing | `17_` p43 | Sim respiratory engine (E-6, hypoxic pulmonary vasoconstriction); talks `oxygen` `hypoxemia` |
| 5 | Pulmonary Ventilation | `17_` p67 | Talks `oxygen` `hypoxemia` `ventilation`; calcs `alveolar-gas` `pf-ratio` `vent`; scenarios `hypoxemia` `bronchospasm`; sim E-6; planned ventilator modes page |
| 6 | The Pulmonary Circulation | `89_` p13 | Sim respiratory engine (E-6, hypoxic pulmonary vasoconstriction); talks `oxygen` `hypoxemia` |
| 7 | Distribution of Pulmonary Ventilation and Perfusion | `89_` p34 | Talks `oxygen` `hypoxemia` `ventilation`; calcs `alveolar-gas` `pf-ratio` `vent`; scenarios `hypoxemia` `bronchospasm`; sim E-6; planned ventilator modes page |
| 8 | Diffusion of Respiratory Gases | `89_` p63 | Sim respiratory engine (E-6, hypoxic pulmonary vasoconstriction); talks `oxygen` `hypoxemia` |
| 9 | Carbon Dioxide | `161_` p7 | Talks `oxygen` `hypoxemia` `ventilation`; calcs `alveolar-gas` `pf-ratio` `vent`; scenarios `hypoxemia` `bronchospasm`; sim E-6; planned ventilator modes page |
| 10 | Oxygen | `161_` p26 | Talks `oxygen` `hypoxemia` `ventilation`; calcs `alveolar-gas` `pf-ratio` `vent`; scenarios `hypoxemia` `bronchospasm`; sim E-6; planned ventilator modes page |
| 11 | Nonrespiratory Functions of the Lung | `161_` p63 | No site unit |
| 12 | Pregnancy, Neonates and Children | `161_` p77 | Planned obstetric worked example, obstetric primer and obstetric talk; scenario `highspinal`; Case pack `peds-outpatient`; calcs `peds-weight` `peds-drugs`; worked example (tonsillectomy); planned pediatric primer and talk |
| 13 | Exercise | `161_` p88 | No site unit |
| 14 | Sleep | `257_` p1 | No site unit |
| 15 | High Altitude and Flying | `257_` p11 | No site unit |
| 16 | High Pressure and Diving | `257_` p26 | No site unit |
| 17 | Respiration in Closed Environments and Space | `257_` p35 | No site unit |
| 18 | Drowning | `257_` p45 | No site unit |
| 19 | Smoking and Air Pollution | `257_` p50 | No site unit |
| 20 | Anaesthesia | `257_` p61 | Talks `oxygen` `hypoxemia` `ventilation`; calcs `alveolar-gas` `pf-ratio` `vent`; scenarios `hypoxemia` `bronchospasm`; sim E-6; planned ventilator modes page |
| 21 | Changes in the Carbon Dioxide Partial Pressure | `330_` p18 | Talks `oxygen` `hypoxemia` `ventilation`; calcs `alveolar-gas` `pf-ratio` `vent`; scenarios `hypoxemia` `bronchospasm`; sim E-6; planned ventilator modes page |
| 22 | Hypoxia | `330_` p26 | Talks `oxygen` `hypoxemia` `ventilation`; calcs `alveolar-gas` `pf-ratio` `vent`; scenarios `hypoxemia` `bronchospasm`; sim E-6; planned ventilator modes page |
| 23 | Anaemia | `330_` p35 | Sim respiratory engine (E-6, hypoxic pulmonary vasoconstriction); talks `oxygen` `hypoxemia` |
| 24 | Oxygen Toxicity and Hyperoxia | `330_` p42 | Sim respiratory engine (E-6, hypoxic pulmonary vasoconstriction); talks `oxygen` `hypoxemia` |
| 25 | Comparative Respiratory Physiology | `330_` p60 | Talks `oxygen` `hypoxemia` `ventilation`; calcs `alveolar-gas` `pf-ratio` `vent`; scenarios `hypoxemia` `bronchospasm`; sim E-6; planned ventilator modes page |
| 26 | Ventilatory Failure | `399_` p12 | Planned ventilator modes page and machine ventilator school; talk `ventilation` |
| 27 | Airways Disease | `399_` p22 | Scenario `bronchospasm` (M-5); planned COPD/asthma comorbidity card |
| 28 | Pulmonary Vascular Disease | `399_` p41 | Case pack `cabg`; planned cardiac worked example, cardiac primer, valve lesions talk; scenarios `ischemia` `rvfail` |
| 29 | Diseases of the Lung Parenchyma and Pleura | `399_` p54 | No site unit |
| 30 | Acute Lung Injury | `468_` p6 | Planned ventilator modes page and machine ventilator school; talk `ventilation` |
| 31 | Respiratory Support and Artificial Ventilation | `468_` p18 | Planned ventilator modes page and machine ventilator school; talk `ventilation` |
| 32 | Pulmonary Surgery | `468_` p49 | Planned thoracic primer and one-lung ventilation talk; machine one-lung mission |
| 33 | The Atmosphere | `521_` p15 | No site unit |
| 34 | The History of Respiratory Physiology | `521_` p24 | Talks `oxygen` `hypoxemia` `ventilation`; calcs `alveolar-gas` `pf-ratio` `vent`; scenarios `hypoxemia` `bronchospasm`; sim E-6; planned ventilator modes page |

## 6. Anesthesia Equipment: Principles and Applications, 2nd edition (Ehrenwerth, Eisenkraft, Berry; Elsevier, 2013)

**Drive folder:** `1vu2RYgL074w41j62s4kzNGuhVeqfRzXf` · **Use:** Primary source for the virtual anesthesia machine.

| Ch | Title | Starts in | Reference for |
|---|---|---|---|
| 1 | Medical Gases: Storage and Supply | `1_` p21 | Virtual machine: component explainers, missions, checkout, fault finder; talk `ventilation`; calc `cylinder`; scenarios `o2fail` `highpaw` `power`; planned ventilator school |
| 2 | The Anesthesia Machine and Workstation | `39_` p5 | Virtual machine: component explainers, missions, checkout, fault finder; talk `ventilation`; calc `cylinder`; scenarios `o2fail` `highpaw` `power`; planned ventilator school |
| 3 | Anesthesia Vaporizers | `72_` p11 | Virtual machine: component explainers, missions, checkout, fault finder; talk `ventilation`; calc `cylinder`; scenarios `o2fail` `highpaw` `power`; planned ventilator school |
| 4 | Breathing Circuits | `105_` p9 | Virtual machine: component explainers, missions, checkout, fault finder; talk `ventilation`; calc `cylinder`; scenarios `o2fail` `highpaw` `power`; planned ventilator school |
| 5 | Waste Anesthetic Gases and Scavenging Systems | `134_` p10 | Virtual machine: component explainers, missions, checkout, fault finder; talk `ventilation`; calc `cylinder`; scenarios `o2fail` `highpaw` `power`; planned ventilator school |
| 6 | Anesthesia Ventilators | `134_` p33 | Virtual machine: component explainers, missions, checkout, fault finder; talk `ventilation`; calc `cylinder`; scenarios `o2fail` `highpaw` `power`; planned ventilator school |
| 7 | Humidification and Filtration | `168_` p30 | Virtual machine: component explainers, missions, checkout, fault finder; talk `ventilation`; calc `cylinder`; scenarios `o2fail` `highpaw` `power`; planned ventilator school |
| 8 | Respiratory Gas Monitoring | `168_` p42 | Learn `capnography`; talk `capnography`; sim capnogram presets; scenario `hypoxemia` |
| 9 | Monitoring Ventilation | `220_` p22 | Learn `capnography`; talk `capnography`; sim capnogram presets; scenario `hypoxemia` |
| 10 | Capnography | `220_` p44 | Learn `capnography`; talk `capnography`; sim capnogram presets; scenario `hypoxemia` |
| 11 | Pulse Oximetry | `268_` p7 | Learn `monitoring`; talk `oxygen`; sim monitor consistency and alarm order; planned depth-of-anesthesia and temperature pages |
| 12 | Blood Pressure Monitoring | `268_` p24 | Learn `monitoring`; calcs `map` `hemodynamics`; planned arterial/CVP waveform page and rhythm atlas; sim arterial trace and ECG |
| 13 | Electrocardiographic Monitoring | `268_` p34 | Learn `monitoring`; calcs `map` `hemodynamics`; planned arterial/CVP waveform page and rhythm atlas; sim arterial trace and ECG |
| 14 | Temperature Monitoring | `268_` p46 | Learn `monitoring`; talk `oxygen`; sim monitor consistency and alarm order; planned depth-of-anesthesia and temperature pages |
| 15 | Monitoring Neuromuscular Blockade | `268_` p58 | Learn `nmb`; talk `nmb`; drug cards succinylcholine, rocuronium, cisatracurium, sugammadex, neostigmine, glycopyrrolate; calc `reversal`; planned residual-blockade scenario |
| 16 | Airway Equipment | `339_` p11 | `/airway`; talk `airway`; calc `ett`; scenario `airway` (CICO, M-11); planned laryngospasm and aspiration scenarios |
| 17 | Pediatric Anesthesia Systems and Equipment | `361_` p11 | Case pack `peds-outpatient`; calcs `peds-weight` `peds-drugs`; worked example (tonsillectomy); planned pediatric primer and talk |
| 18 | Infusion Pumps | `387_` p9 | Calcs `infusion` `dilution`; sim infusions |
| 19 | Noninvasive Temporary Pacemakers and Defibrillators | `387_` p25 | `/emergencies`; scenarios `pea` `brady` `svt` `vf`; sim E-1, E-12, M-12 |
| 20 | Infection Prevention: Recommendations for Practice | `387_` p35 | No site unit |
| 21 | Computing and the Internet in Clinical Practice | `425_` p21 | No site unit |
| 22 | Perioperative Informatics | `425_` p28 | No site unit |
| 23 | Vigilance, Alarms, and Integrated Monitoring Systems | `462_` p5 | Learn `monitoring`; talk `oxygen`; sim monitor consistency and alarm order; planned depth-of-anesthesia and temperature pages; `/emergencies`; sim debrief and crisis resource management cues |
| 24 | Ergonomics of the Anesthesia Workspace | `462_` p42 | No site unit |
| 25 | Simulation Equipment, Techniques, and Applications | `513_` p16 | Sim Lab facilitator guide, debrief and team mode |
| 26 | Closed-Circuit Anesthesia | `547_` p9 | Virtual machine: component explainers, missions, checkout, fault finder; talk `ventilation`; calc `cylinder`; scenarios `o2fail` `highpaw` `power`; planned ventilator school |
| 27 | Anesthesia Delivery in the MRI Environment | `547_` p30 | No site unit |
| 28 | Anesthesia at High Altitude | `583_` p6 | No site unit |
| 29 | Anesthesia in Difficult Locations and in Developing Countries | `583_` p17 | No site unit |
| 30 | Hazards of the Anesthesia Delivery System | `583_` p27 | Virtual machine: component explainers, missions, checkout, fault finder; talk `ventilation`; calc `cylinder`; scenarios `o2fail` `highpaw` `power`; planned ventilator school |
| 31 | Electrical and Fire Safety | `619_` p21 | Scenarios `airwayfire` `fieldfire` `power` |
| 32 | Machine Checkout and Quality Assurance | `666_` p6 | Virtual machine: component explainers, missions, checkout, fault finder; talk `ventilation`; calc `cylinder`; scenarios `o2fail` `highpaw` `power`; planned ventilator school; `/emergencies`; sim debrief and crisis resource management cues |
| 33 | Risk Management and Medicolegal Aspects of Anesthesia Equipment | `677_` p24 | No site unit |
| 34 | Standards and Regulatory Considerations | `677_` p35 | No site unit |

## 7. The MGH Textbook of Anesthetic Equipment, 1st edition (Sandberg, Urman, Ehrenfeld; Elsevier, 2011)

**Drive folder:** `1YDD0aASMD_zbNJUXDfcN-YOlXX_GkuzC` · **Use:** Second source for the virtual anesthesia machine and equipment explainers.

| Ch | Title | Starts in | Reference for |
|---|---|---|---|
| 1 | Anesthesia Equipment and Patient Safety | `1_` p12 | `/emergencies`; sim debrief and crisis resource management cues |
| 2 | Medical Gases: Properties, Supply, and Removal | `1_` p21 | Virtual machine: component explainers, missions, checkout, fault finder; talk `ventilation`; calc `cylinder`; scenarios `o2fail` `highpaw` `power`; planned ventilator school |
| 3 | Anesthesia Machine: A Practical Overview | `1_` p34 | Virtual machine: component explainers, missions, checkout, fault finder; talk `ventilation`; calc `cylinder`; scenarios `o2fail` `highpaw` `power`; planned ventilator school |
| 4 | Principles and Practices of Closed Circuit Anesthesia | `1_` p52 | Virtual machine: component explainers, missions, checkout, fault finder; talk `ventilation`; calc `cylinder`; scenarios `o2fail` `highpaw` `power`; planned ventilator school |
| 5 | Manual and Mechanical Ventilators | `58_` p3 | Virtual machine: component explainers, missions, checkout, fault finder; talk `ventilation`; calc `cylinder`; scenarios `o2fail` `highpaw` `power`; planned ventilator school |
| 6 | Supraglottic Airway Devices | `58_` p26 | `/airway`; talk `airway`; calc `ett`; scenario `airway` (CICO, M-11); planned laryngospasm and aspiration scenarios |
| 7 | Intubation Equipment | `88_` p16 | `/airway`; talk `airway`; calc `ett`; scenario `airway` (CICO, M-11); planned laryngospasm and aspiration scenarios |
| 8 | Endotracheal Airway Devices | `116_` p7 | `/airway`; talk `airway`; calc `ett`; scenario `airway` (CICO, M-11); planned laryngospasm and aspiration scenarios |
| 9 | Noninvasive Physiological Monitors | `128_` p11 | Learn `monitoring`; talk `oxygen`; sim monitor consistency and alarm order; planned depth-of-anesthesia and temperature pages |
| 10 | Invasive Hemodynamic Monitoring | `144_` p16 | Learn `monitoring`; calcs `map` `hemodynamics`; planned arterial/CVP waveform page and rhythm atlas; sim arterial trace and ECG |
| 11 | Transesophageal Echocardiography | `168_` p4 | Planned cardiac primer (TEE basic views talk) |
| 12 | Depth of Anesthesia Monitoring: Principles and Applications | `168_` p15 | Learn `monitoring`; talk `oxygen`; sim monitor consistency and alarm order; planned depth-of-anesthesia and temperature pages |
| 13 | Alarms in Clinical Anesthesia | `191_` p8 | Learn `monitoring`; talk `oxygen`; sim monitor consistency and alarm order; planned depth-of-anesthesia and temperature pages |
| 14 | Equipment for Regional Anesthesia and Acute Pain Management | `191_` p18 | Planned regional basics page; calc `local`; scenario `last`; Planned pain and multimodal analgesia page; calc `pca` |
| 15 | Ultrasound for Regional Anesthesia and Vascular Access | `213_` p6 | Case pack `cabg`; planned cardiac worked example, cardiac primer, valve lesions talk; scenarios `ischemia` `rvfail`; Planned regional basics page; calc `local`; scenario `last`; Planned cardiac primer (TEE basic views talk) |
| 16 | Intravenous Therapy, Fluid Delivery Systems for Resuscitation, and Cell Salvage Devices | `213_` p17 | Virtual machine: component explainers, missions, checkout, fault finder; talk `ventilation`; calc `cylinder`; scenarios `o2fail` `highpaw` `power`; planned ventilator school; Learn `fluids-blood`; calcs `fluids` `sodium-calcium`; sim E-11 (potassium, magnesium, glucose); planned hyperkalemic arrest scenario |
| 17 | Drug Infusion Pumps in Anesthesia, Critical Care, and Pain Management | `243_` p5 | Planned pain and multimodal analgesia page; calc `pca`; Calcs `infusion` `dilution`; sim infusions; Planned ventilator modes page and machine ventilator school; talk `ventilation` |
| 18 | Devices for Cardiac Support | `243_` p16 | Planned cardiac primer (bypass, pacemakers and ICDs talks) |
| 19 | Patient Warming Devices | `261_` p14 | Drug card dantrolene; scenario `mh` (M-9); planned temperature page |
| 20 | Point-of-Care Testing in the Operating Room | `261_` p22 | Learn `teg` |
| 21 | Anesthesia Information Management Systems | `261_` p34 | No site unit |
| 22 | Pediatric Considerations | `295_` p14 | Case pack `peds-outpatient`; calcs `peds-weight` `peds-drugs`; worked example (tonsillectomy); planned pediatric primer and talk |
| 23 | Anesthesia Equipment Outside of the Operating Room | `295_` p26 | No site unit |
| 24 | Provision of Anesthesia in Difficult Situations and the Developing World | `295_` p37 | No site unit |
| 25 | Prevention of Infection: Disinfection and Sterilization of Equipment | `334_` p8 | No site unit |
| 26 | Legal and Regulatory Issues | `346_` p5 | No site unit |
| 27 | Physical Principles | `346_` p10 | Virtual machine gas-law explainers; calc `cylinder` |
| 28 | Basic Physics of Electricity | `346_` p18 | Virtual machine gas-law explainers; calc `cylinder` |
| 29 | Operating Room Electrical, Fire, Laser, and Radiation Safety | `346_` p27 | Scenarios `airwayfire` `fieldfire` `power` |
| 30 | Neuroanesthesia Equipment in the Intraoperative Setting | `346_` p38 | No site unit |

## 8. Chestnut's Obstetric Anesthesia: Principles and Practice, 6th edition (Elsevier, 2020)

**Drive folder:** `1MxHRf15KUEUVEBtmllazBOWa5vwHaLoZ` · **Use:** Obstetric worked example, primer and talks.

| Ch | Title | Starts in | Reference for |
|---|---|---|---|
| 1 | The History of Obstetric Anesthesia | `1_` p13 | Planned obstetric worked example, obstetric primer and obstetric talk; scenario `highspinal` |
| 2 | Physiologic Changes of Pregnancy | `1_` p25 | Planned obstetric worked example, obstetric primer and obstetric talk; scenario `highspinal` |
| 3 | Uteroplacental Blood Flow | `1_` p49 | No site unit |
| 4 | The Placenta: Anatomy, Physiology, and Transfer of Drugs | `1_` p67 | Planned obstetric worked example, obstetric primer and obstetric talk; scenario `highspinal` |
| 5 | Fetal Physiology | `68_` p22 | Planned obstetric worked example, obstetric primer and obstetric talk; scenario `highspinal` |
| 6 | Antepartum Fetal Assessment and Therapy | `109_` p1 | Planned obstetric worked example, obstetric primer and obstetric talk; scenario `highspinal` |
| 7 | Anesthesia for Fetal Surgery and Other Intrauterine Procedures | `109_` p35 | Planned obstetric worked example, obstetric primer and obstetric talk; scenario `highspinal` |
| 8 | Intrapartum Fetal Assessment and Therapy | `109_` p59 | Planned obstetric worked example, obstetric primer and obstetric talk; scenario `highspinal` |
| 9 | Neonatal Assessment and Resuscitation | `109_` p75 | Case pack `peds-outpatient`; calcs `peds-weight` `peds-drugs`; worked example (tonsillectomy); planned pediatric primer and talk; `/emergencies`; scenarios `pea` `brady` `svt` `vf`; sim E-1, E-12, M-12 |
| 10 | Fetal and Neonatal Neurologic Injury | `208_` p4 | Planned obstetric worked example, obstetric primer and obstetric talk; scenario `highspinal`; Case pack `peds-outpatient`; calcs `peds-weight` `peds-drugs`; worked example (tonsillectomy); planned pediatric primer and talk |
| 11 | Patient Safety and Team Training | `208_` p28 | `/emergencies`; sim debrief and crisis resource management cues |
| 12 | Spinal, Epidural, and Caudal Anesthesia: Anatomy, Physiology, and Technique | `208_` p42 | Talk `neuraxial`; scenario `highspinal`; planned neuraxial page and anticoagulant timing table |
| 13 | Local Anesthetics and Opioids | `267_` p17 | Drug cards fentanyl, hydromorphone, remifentanil, acetaminophen, ketorolac; calc `pca`; planned opioid equianalgesia calculator and opioids talk; sim naloxone (M-4); Drug cards lidocaine, bupivacaine, lipid-emulsion; calc `local`; scenario `last`; planned local anesthetics page and LAST talk |
| 14 | Pharmacology during Pregnancy and Lactation | `267_` p59 | Planned obstetric worked example, obstetric primer and obstetric talk; scenario `highspinal` |
| 15 | In Vitro Fertilization and Other Assisted Reproductive Technology | `267_` p81 | No site unit |
| 16 | Problems of Early Pregnancy | `267_` p95 | Planned obstetric worked example, obstetric primer and obstetric talk; scenario `highspinal` |
| 17 | Nonobstetric Surgery during Pregnancy | `267_` p113 | Planned obstetric worked example, obstetric primer and obstetric talk; scenario `highspinal` |
| 18 | Obstetric Management of Labor and Vaginal Delivery | `389_` p17 | Planned obstetric worked example, obstetric primer and obstetric talk; scenario `highspinal` |
| 19 | Trial of Labor and Vaginal Birth after Cesarean Delivery | `389_` p33 | Planned obstetric worked example, obstetric primer and obstetric talk; scenario `highspinal` |
| 20 | The Pain of Childbirth and Its Effect on the Mother and the Fetus | `389_` p45 | No site unit |
| 21 | Childbirth Preparation and Nonpharmacologic Analgesia | `389_` p65 | No site unit |
| 22 | Systemic Analgesia: Parenteral and Inhalational Agents | `389_` p77 | No site unit |
| 23 | Epidural and Spinal Analgesia: Anesthesia for Labor and Vaginal Delivery | `389_` p97 | Planned obstetric worked example, obstetric primer and obstetric talk; scenario `highspinal` |
| 24 | Alternative Regional Analgesic Techniques for Labor and Vaginal Delivery | `389_` p163 | Planned obstetric worked example, obstetric primer and obstetric talk; scenario `highspinal`; Planned regional basics page; calc `local`; scenario `last` |
| 25 | Postpartum Tubal Sterilization | `556_` p10 | Planned obstetric worked example, obstetric primer and obstetric talk; scenario `highspinal` |
| 26 | Anesthesia for Cesarean Delivery | `556_` p24 | Planned obstetric worked example, obstetric primer and obstetric talk; scenario `highspinal` |
| 27 | Postoperative Analgesia | `556_` p84 | No site unit |
| 28 | Aspiration: Risk, Prophylaxis, and Treatment | `556_` p128 | No site unit |
| 29 | The Difficult Airway: Risk, Assessment, Prophylaxis, and Management | `695_` p9 | `/airway`; talk `airway`; calc `ett`; scenario `airway` (CICO, M-11); planned laryngospasm and aspiration scenarios |
| 30 | Postpartum Headache | `695_` p41 | Planned obstetric worked example, obstetric primer and obstetric talk; scenario `highspinal` |
| 31 | Neurologic Complications of Pregnancy and Neuraxial Anesthesia | `695_` p69 | Planned obstetric worked example, obstetric primer and obstetric talk; scenario `highspinal`; Talk `neuraxial`; scenario `highspinal`; planned neuraxial page and anticoagulant timing table |
| 32 | Shared Decision-Making and Communication | `766_` p24 | No site unit |
| 33 | Preterm Labor and Delivery | `766_` p44 | Planned obstetric worked example, obstetric primer and obstetric talk; scenario `highspinal` |
| 34 | Abnormal Presentation and Multiple Gestation | `766_` p68 | No site unit |
| 35 | Hypertensive Disorders | `766_` p86 | Planned obstetric worked example, obstetric primer and obstetric talk; scenario `highspinal` |
| 36 | Infection | `861_` p31 | No site unit |
| 37 | Antepartum and Postpartum Hemorrhage | `861_` p53 | Planned obstetric worked example, obstetric primer and obstetric talk; scenario `highspinal`; Learn `fluids-blood` `teg`; calcs `ebv` `abl` `transfusion` `mtp`; scenarios `hemorrhage` `transfusion` `trauma`; planned transfusion talk and anticoagulant timing |
| 38 | Embolic Disorders | `861_` p89 | No site unit |
| 39 | Maternal Mortality | `861_` p107 | Planned obstetric worked example, obstetric primer and obstetric talk; scenario `highspinal` |
| 40 | Autoimmune Disorders | `861_` p124 | No site unit |
| 41 | Cardiovascular Disease | `861_` p140 | Case pack `cabg`; planned cardiac worked example, cardiac primer, valve lesions talk; scenarios `ischemia` `rvfail` |
| 42 | Chronic Pain during and after Pregnancy | `1032_` p15 | Planned obstetric worked example, obstetric primer and obstetric talk; scenario `highspinal` |
| 43 | Endocrine Disorders | `1032_` p37 | Case pack and case `lap-chole`; planned lap-chole (obesity, OSA) worked example; planned comorbidity cards |
| 44 | Hematologic and Coagulation Disorders | `1032_` p69 | No site unit |
| 45 | Liver Disease | `1032_` p93 | Case pack and case `lap-chole`; planned lap-chole (obesity, OSA) worked example; planned comorbidity cards |
| 46 | Malignant Hyperthermia | `1032_` p107 | Drug card dantrolene; scenario `mh` (M-9); planned temperature page |
| 47 | Musculoskeletal Disorders | `1032_` p121 | No site unit |
| 48 | Neurologic and Neuromuscular Disease | `1032_` p141 | Planned comorbidity cards and home-medication continue/hold table |
| 49 | Obesity | `1184_` p19 | Case pack and case `lap-chole`; planned lap-chole (obesity, OSA) worked example; planned comorbidity cards |
| 50 | Psychiatric Disorders | `1184_` p37 | No site unit |
| 51 | Renal Disease | `1184_` p45 | Case pack and case `lap-chole`; planned lap-chole (obesity, OSA) worked example; planned comorbidity cards |
| 52 | Respiratory Disease | `1184_` p61 | Scenario `bronchospasm` (M-5); planned COPD/asthma comorbidity card |
| 53 | Substance Use Disorders | `1184_` p77 | No site unit |
| 54 | Trauma and Critical Care | `1184_` p103 | Scenario `trauma`; case pack `urgent-abdomen`; planned trauma primer; Planned ventilator modes page and machine ventilator school; talk `ventilation` |

## 9. Cottrell and Patel's Neuroanesthesia, 6th edition (Elsevier, 2017)

**Drive folder:** `1T8wnBBFXaDOLm-P_ZsNEbFDTuN9C6J2r` · **Use:** Neuro talk, craniotomy case pack and worked example.

| Ch | Title | Starts in | Reference for |
|---|---|---|---|
| 1 | Brain Metabolism, the Pathophysiology of Brain Injury, and Potential Beneficial Agents and Techniques | `2_` p16 | No site unit |
| 2 | Cerebral and Spinal Cord Blood Flow | `29_` p7 | Talk `neuro`; case pack `craniotomy`; worked example (craniotomy); calc `perfusion`; planned neuro primer and ICP talk |
| 3 | Cerebrospinal Fluid | `29_` p47 | Talk `neuro`; case pack `craniotomy`; worked example (craniotomy); calc `perfusion`; planned neuro primer and ICP talk; Learn `fluids-blood`; calcs `fluids` `sodium-calcium`; sim E-11 (potassium, magnesium, glucose); planned hyperkalemic arrest scenario |
| 4 | Effects of Anesthetic Agents and Other Drugs on Cerebral Blood Flow, Metabolism, and Intracranial Pressure | `29_` p63 | Talk `neuro`; case pack `craniotomy`; worked example (craniotomy); calc `perfusion`; planned neuro primer and ICP talk |
| 5 | Modern Neuroradiology Relevant to Anesthetic and Perioperative Management | `109_` p1 | No site unit |
| 6 | Evoked Potentials | `118_` p13 | Talk `neuro`; case pack `craniotomy`; worked example (craniotomy); calc `perfusion`; planned neuro primer and ICP talk |
| 7 | Transcranial Doppler Ultrasonography in Anesthesia and Neurosurgery | `143_` p2 | Talk `neuro`; case pack `craniotomy`; worked example (craniotomy); calc `perfusion`; planned neuro primer and ICP talk |
| 8 | Multi-modality Neurologic Monitoring | `155_` p4 | No site unit |
| 9 | Fluid Management During Craniotomy | `155_` p14 | Learn `fluids-blood`; calcs `fluids` `sodium-calcium`; sim E-11 (potassium, magnesium, glucose); planned hyperkalemic arrest scenario |
| 10 | Care of the Acutely Unstable Patient | `155_` p28 | No site unit |
| 11 | Supratentorial Masses: Anesthetic Considerations | `155_` p51 | Talk `neuro`; case pack `craniotomy`; worked example (craniotomy); calc `perfusion`; planned neuro primer and ICP talk |
| 12 | Anesthetic Management for Posterior Fossa Surgery | `211_` p15 | Talk `neuro`; case pack `craniotomy`; worked example (craniotomy); calc `perfusion`; planned neuro primer and ICP talk |
| 13 | Anesthetic Management of Cerebral Aneurysm Surgery | `211_` p28 | Talk `neuro`; case pack `craniotomy`; worked example (craniotomy); calc `perfusion`; planned neuro primer and ICP talk |
| 14 | Interventional Neuroradiology Anesthetic Management | `211_` p54 | No site unit |
| 15 | Anesthetic Considerations for Surgical Resection of Brain Arteriovenous Malformations | `271_` p11 | No site unit |
| 16 | Occlusive Cerebrovascular Disease: Anesthetic Considerations | `289_` p6 | No site unit |
| 17 | Awake Craniotomy, Epilepsy, Minimally Invasive and Robotic Surgery | `289_` p26 | No site unit |
| 18 | Stereotactic Surgery, Deep Brain Stimulation, Brain Biopsy, and Gene Therapies | `320_` p14 | No site unit |
| 19 | Perioperative Management of Adult Patients with Severe Head Injury | `320_` p23 | Talk `neuro`; case pack `craniotomy`; worked example (craniotomy); calc `perfusion`; planned neuro primer and ICP talk |
| 20 | Pediatric Neuroanesthesia and Critical Care | `320_` p34 | Case pack `peds-outpatient`; calcs `peds-weight` `peds-drugs`; worked example (tonsillectomy); planned pediatric primer and talk; Planned ventilator modes page and machine ventilator school; talk `ventilation` |
| 21 | Neurosurgical Diseases and Trauma of the Spine and Spinal Cord: Anesthetic Considerations | `320_` p48 | Scenario `trauma`; case pack `urgent-abdomen`; planned trauma primer |
| 22 | Neurologic Disease and Anesthesia | `402_` | Planned comorbidity cards and home-medication continue/hold table |
| 23 | Postoperative and Intensive Care Including Head Injury and Multisystem Sequelae | `402_` p25 | Talk `neuro`; case pack `craniotomy`; worked example (craniotomy); calc `perfusion`; planned neuro primer and ICP talk |
| 24 | Chronic Pain Management | `402_` p43 | Planned pain and multimodal analgesia page; calc `pca` |
| 25 | Anesthesia for Neurosurgery in the Pregnant Patient | `402_` p53 | Talk `neuro`; case pack `craniotomy`; worked example (craniotomy); calc `perfusion`; planned neuro primer and ICP talk; Planned obstetric worked example, obstetric primer and obstetric talk; scenario `highspinal` |
| 26 | Ethical Considerations in the Care of Patients with Neurosurgical Disease | `402_` | No site unit |
| 27 | The Pituitary Gland and Associated Pathologic States | `402_` p73 | No site unit |
| 28 | Information Management and Technology | `402_` | No site unit |
| 29 | Future Advances in Neuroanesthesia | `493_` p1 | No site unit |

The folder has no file starting at PDF page 1; `2_` is the first file and holds the front matter and chapter 1.

## 10. Practical TEE (transesophageal echocardiography), 2nd edition as labelled in the file (Elsevier, © 2018). The title page is not in the split files, so the exact title and editors are not confirmed

**Drive folder:** `1fh5WJRjsueggiLNjZePSe7OeYN0tv3hU` · **Use:** Cardiac primer and TEE basic views.

| Ch | Title | Starts in | Reference for |
|---|---|---|---|
| 1 | Physical Principles, Ultrasonic Image Formation, and Artifacts | `1_` p6 | Virtual machine gas-law explainers; calc `cylinder` |
| 2 | Principles of Doppler Ultrasound | `1_` p25 | Planned cardiac primer (TEE basic views talk) |
| 3 | Image Planes and Standard Views | `1_` p34 | No site unit |
| 4 | Three-dimensional Echocardiography | `1_` p54 | Planned cardiac primer (TEE basic views talk) |
| 5 | Epicardial Echocardiography and Epiaortic Ultrasonography | `61_` p11 | Planned cardiac primer (TEE basic views talk) |
| 6 | Common Diagnostic Pitfalls and Cardiac Masses | `61_` p28 | No site unit |
| 7 | Systolic Left Ventricular Function | `90_` p12 | No site unit |
| 8 | Left Ventricular Diastolic Dysfunction | `90_` p35 | No site unit |
| 9 | The Mitral Valve | `90_` p45 | No site unit |
| 10 | The Aortic Valve and Left Ventricular Outflow Tract | `141_` p22 | No site unit |
| 11 | The Thoracic Aorta | `181_` p2 | Planned thoracic primer and one-lung ventilation talk; machine one-lung mission |
| 12 | Prosthetic Valves | `181_` p21 | No site unit |
| 13 | The Right Ventricle, Tricuspid Valve, and Pulmonary Valve | `181_` p38 | No site unit |
| 14 | Adult Congenital Heart Disease | `222_` p14 | No site unit |
| 15 | Heart and Lung Transplantation | `222_` p26 | Planned comorbidity cards and home-medication continue/hold table |
| 16 | Echocardiography for Mechanical Assist Devices | `222_` p32 | Planned cardiac primer (TEE basic views talk) |
| 17 | Transthoracic Echocardiography Standard Views | `270_` p5 | Planned cardiac primer (TEE basic views talk) |
| 18 | Echocardiography in the Intensive Care Unit | `270_` p25 | Planned cardiac primer (TEE basic views talk) |
| 19 | Hemodynamic Instability in the Operating Room and the Intensive Care Unit | `270_` p35 | No site unit |
| 20 | Lung Ultrasound | `321_` p1 | Planned cardiac primer (TEE basic views talk) |
| 21 | Aspects of Quantitative and Semiquantitative Echocardiography | `321_` p9 | Planned cardiac primer (TEE basic views talk) |

## 11. Crisis Management in Anesthesiology, 3rd edition (Gaba, Fish, Howard, Burden; Elsevier; the file carries a © 2027 notice)

**Drive folder:** `1tgGFvMAWN4p0dsFYTWd4HopeabYqXHCn` · **Use:** event-by-event source for the simulator response matrix (Phase C1) and for `/emergencies`.

| File | Contents |
|---|---|
| `1_` | Front matter; chapters 1–3 (decision making, crisis resource management, teaching); start of chapter 4 |
| `83_` | Chapter 4 (Debriefing); chapters 5–13: events 1–96 |
| `405_` | Events 96 (end) to 101; index |

Chapters 1–4 back the Sim Lab facilitator guide, team mode and debrief.

| Event | Title | Chapter | File | Simulator and site use |
|---|---|---|---|---|
| 1 | Acute Hemorrhage | 5 Generic | `83_` | `hemorrhage` |
| 2 | Cardiac Arrest | 5 Generic | `83_` | `pea` `vf`; E-12 |
| 3 | Difficult Tracheal Intubation | 5 Generic | `83_` | `airway` |
| 4 | Emergent (Crash) Induction of Anesthesia | 5 Generic | `83_` | planned post-induction hypotension and aspiration scenarios |
| 5 | Esophageal Intubation | 5 Generic | `83_` | `hypoxemia`; capnogram preset "esophageal" |
| 6 | High Inspired CO2 | 5 Generic | `83_` | machine: exhausted absorbent, rebreathing capnogram |
| 7 | High Peak Inspiratory Pressure | 5 Generic | `83_` | `highpaw` |
| 8 | Hypertension | 5 Generic | `83_` | `hypertension` |
| 9 | Hypotension | 5 Generic | `83_` | `hypotension`; M-8 |
| 10 | Hypoxemia | 5 Generic | `83_` | `hypoxemia`; E-6 |
| 11 | Operating Room Fire | 5 Generic | `83_` | `airwayfire` `fieldfire` |
| 12 | ST Segment Change | 5 Generic | `83_` | `ischemia` |
| 13 | The Septic Patient | 5 Generic | `83_` | `hypotension` |
| 14 | The Trauma Patient | 5 Generic | `83_` | `trauma` |
| 15 | Acute Coronary Syndrome | 6 Cardiovascular | `83_` | `ischemia` |
| 16 | Anaphylactic and Anaphylactoid Reactions | 6 Cardiovascular | `83_` | `anaphylaxis`; M-6 |
| 17 | Autonomic Dysreflexia | 6 Cardiovascular | `83_` | No scenario |
| 18 | Cardiac Tamponade | 6 Cardiovascular | `83_` | `pea` (tamponade cause) |
| 19 | Nonlethal Ventricular Arrhythmias | 6 Cardiovascular | `83_` | `vf`; E-1 |
| 20 | Pulmonary Edema | 6 Cardiovascular | `83_` | E-2 (pulmonary edema after epinephrine) |
| 21 | Pulmonary Embolism | 6 Cardiovascular | `83_` | `embolism` `rvfail` |
| 22 | Sinus Bradycardia | 6 Cardiovascular | `83_` | `brady`; planned bradycardia with insufflation |
| 23 | Supraventricular Arrhythmias | 6 Cardiovascular | `83_` | `svt`; E-9, M-10 |
| 24 | Venous Gas Embolism | 6 Cardiovascular | `83_` | `embolism` |
| 25 | Airway Burn | 7 Pulmonary | `83_` | `airwayfire` |
| 26 | Airway Rupture | 7 Pulmonary | `83_` | No scenario |
| 27 | Anterior Mediastinal Mass | 7 Pulmonary | `83_` | No scenario |
| 28 | Aspiration of Gastric Contents | 7 Pulmonary | `83_` | planned aspiration scenario |
| 29 | Bronchospasm | 7 Pulmonary | `83_` | `bronchospasm`; M-5 |
| 30 | Endobronchial Intubation | 7 Pulmonary | `83_` | `hypoxemia` `highpaw` |
| 31 | Epiglottitis (Supraglottitis) | 7 Pulmonary | `83_` | No scenario |
| 32 | Hypercarbia | 7 Pulmonary | `83_` | machine ventilation missions; capnogram preset "gradual rise" |
| 33 | Hypoxemia During One-Lung Ventilation | 7 Pulmonary | `83_` | planned one-lung ventilation talk and mission |
| 34 | Massive Hemoptysis | 7 Pulmonary | `83_` | No scenario |
| 35 | Pneumothorax | 7 Pulmonary | `83_` | `pneumo` |
| 36 | Postoperative Stridor | 7 Pulmonary | `83_` | planned laryngospasm scenario |
| 37 | Unplanned Extubation | 7 Pulmonary | `83_` | `airway`; M-11 |
| 38 | Tracheostomy Emergencies | 7 Pulmonary | `83_` | No scenario |
| 39 | Addisonian Crisis (Acute Adrenal Insufficiency) | 8 Metabolic | `83_` | No scenario |
| 40 | Diabetic Ketoacidosis | 8 Metabolic | `83_` | No scenario |
| 41 | Hyperkalemia | 8 Metabolic | `83_` | planned hyperkalemic arrest; E-1, E-11 |
| 42 | Hypoglycemia | 8 Metabolic | `83_` | planned hypoglycemia scenario; E-11 |
| 43 | Hypokalemia | 8 Metabolic | `83_` | E-11 |
| 44 | Hyponatremia and Hypo-osmolality | 8 Metabolic | `83_` | No scenario |
| 45 | Hypothermia | 8 Metabolic | `83_` | planned temperature page |
| 46 | Malignant Hyperthermia | 8 Metabolic | `83_` | `mh`; M-9 |
| 47 | Metabolic Acidosis | 8 Metabolic | `83_` | calc `acid-base` |
| 48 | Methemoglobinemia | 8 Metabolic | `83_` | No scenario |
| 49 | Oliguria | 8 Metabolic | `83_` | No scenario |
| 50 | Serotonin Syndrome | 8 Metabolic | `83_` | No scenario |
| 51 | Thyroid Storm | 8 Metabolic | `83_` | No scenario |
| 52 | Transfusion Reaction | 8 Metabolic | `83_` | `transfusion` |
| 53 | Central Nervous System Injury | 9 Neurologic | `83_` | No scenario |
| 54 | Local Anesthetic Systemic Toxicity | 9 Neurologic | `83_` | `last` |
| 55 | Perioperative Visual Loss | 9 Neurologic | `83_` | No scenario |
| 56 | Peripheral Nerve Injury | 9 Neurologic | `83_` | No scenario |
| 57 | Postoperative Alteration in Mental Status | 9 Neurologic | `83_` | `delayed` |
| 58 | Postoperative Failure to Breathe | 9 Neurologic | `83_` | `delayed`; planned residual blockade scenario |
| 59 | Seizures | 9 Neurologic | `83_` | No scenario |
| 60 | Carbon Monoxide in the Anesthesia Circuit | 10 Equipment | `83_` | machine: absorbent |
| 61 | Circle System Expiratory Valve Stuck Closed | 10 Equipment | `83_` | machine fault: expiratory valve |
| 62 | Circle System Inspiratory Valve Stuck Closed | 10 Equipment | `83_` | machine fault: inspiratory valve |
| 63 | Circle System Valve Stuck Open | 10 Equipment | `83_` | machine fault: incompetent valve |
| 64 | Common Gas Outlet Failure | 10 Equipment | `83_` | machine fault: common gas outlet |
| 65 | Drug Administration Error | 10 Equipment | `83_` | No scenario |
| 66 | Electrical Power Failure | 10 Equipment | `83_` | `power` |
| 67 | Faulty Oxygen Supply | 10 Equipment | `83_` | `o2fail`; machine fault: crossed or contaminated supply |
| 68 | Gas Flow Control Malfunction | 10 Equipment | `83_` | machine: flow control and proportioning |
| 69 | Intravenous Line Failure | 10 Equipment | `83_` | No scenario |
| 70 | Loss of Pipeline Oxygen | 10 Equipment | `83_` | `o2fail`; machine: pipeline loss |
| 71 | Major Leak in the Anesthesia Breathing Circuit | 10 Equipment | `83_` | machine fault: circuit leak |
| 72 | Pop-Off Valve Failure | 10 Equipment | `83_` | machine fault: APL valve; `highpaw` |
| 73 | Ventilator Failure | 10 Equipment | `83_` | machine fault: ventilator failure |
| 74 | Volatile Anesthetic Overdose | 10 Equipment | `83_` | machine: vaporizer |
| 75 | Waste Anesthesia Gas Disposal System Malfunction | 10 Equipment | `83_` | machine: scavenging |
| 76 | Cardiac Laceration | 11 Cardiac anesthesia | `83_` | planned cardiac primer |
| 77 | Coagulopathy Following Cardiopulmonary Bypass | 11 Cardiac anesthesia | `83_` | planned cardiac primer |
| 78 | Emergent “Crash” onto Cardiopulmonary Bypass | 11 Cardiac anesthesia | `83_` | planned cardiac primer |
| 79 | Hypotension During Cardiopulmonary Bypass | 11 Cardiac anesthesia | `83_` | planned cardiac primer |
| 80 | Low Cardiac Output State After Cardiopulmonary Bypass | 11 Cardiac anesthesia | `83_` | planned cardiac primer |
| 81 | Massive Systemic Air Embolism | 11 Cardiac anesthesia | `83_` | planned cardiac primer |
| 82 | Protamine Reaction | 11 Cardiac anesthesia | `83_` | planned cardiac primer |
| 83 | Amniotic Fluid Embolism (Anaphylactoid Syndrome of Pregnancy) | 12 Obstetric | `83_` | planned obstetric primer and talk |
| 84 | Maternal Cardiac Arrest | 12 Obstetric | `83_` | `pea` |
| 85 | Difficult Airway in the Pregnant Patient | 12 Obstetric | `83_` | planned obstetric primer and talk |
| 86 | Emergency Cesarean Delivery | 12 Obstetric | `83_` | planned obstetric primer and talk |
| 87 | Hypotension Following Neuraxial Anesthesia | 12 Obstetric | `83_` | `hypotension` `highspinal` |
| 88 | Magnesium Toxicity | 12 Obstetric | `83_` | planned obstetric primer and talk |
| 89 | Obstetric Hemorrhage | 12 Obstetric | `83_` | `hemorrhage` |
| 90 | Preeclampsia and Eclampsia | 12 Obstetric | `83_` | planned obstetric primer and talk |
| 91 | Total Spinal Anesthesia | 12 Obstetric | `83_` | `highspinal` |
| 92 | Acute Hemorrhage in the Pediatric Patient | 13 Pediatric | `83_` | planned pediatric primer and talk |
| 93 | Anaphylaxis in the Pediatric Patient | 13 Pediatric | `83_` | planned pediatric primer and talk |
| 94 | Aspiration of a Foreign Body | 13 Pediatric | `83_` | planned pediatric primer and talk |
| 95 | Bradycardia in the Pediatric Patient | 13 Pediatric | `83_` | planned pediatric primer and talk |
| 96 | Cardiac Arrest in the Pediatric Patient | 13 Pediatric | `83_` | planned pediatric primer and talk |
| 97 | Difficult Airway Management in the Pediatric Patient | 13 Pediatric | `405_` | planned pediatric primer and talk |
| 98 | Hypotension in the Pediatric Patient | 13 Pediatric | `405_` | planned pediatric primer and talk |
| 99 | Laryngospasm | 13 Pediatric | `405_` | planned laryngospasm scenario |
| 100 | Masseter Muscle Rigidity | 13 Pediatric | `405_` | planned pediatric primer and talk |
| 101 | Sinus Tachycardia in the Pediatric Patient | 13 Pediatric | `405_` | planned pediatric primer and talk |

## 12. Anesthesiologist's Manual of Surgical Procedures, 6th edition (Jaffe, Schmiesing, Golianu; Wolters Kluwer, 2020)

**Drive folder:** `1wJx7vtHRggl6N-ZCItIo65bXOwM-ZKqV` · **Use:** surgical details (position, incision, time, blood loss, special instrumentation) and anesthetic considerations for the pre-chart worked examples, case packs and cases.

| Section | Title | Starts in | Reference for |
|---|---|---|---|
| 1.0 | Neurosurgery | `1_` p62 | No site unit |
| 1.1 | Intracranial Neurosurgery | `1_` p62 | Worked example (craniotomy); case pack `craniotomy`; talk `neuro` |
| 1.2 | Functional Neurosurgery | `180_` p19 | No site unit |
| 1.3 | Spinal Neurosurgery | `180_` p73 | Planned spine surgery and vision loss talk |
| 1.4 | Carotid Endarterectomy | `300_` p26 | Planned comorbidity card (carotid disease) |
| 2.0 | Ophthalmic Surgery | `300_` p44 | No site unit |
| 3.0 | Otolaryngology — Head And Neck Surgery | `300_` p110 | Planned adult ENT worked example; case pack `ent-shared-airway`; adult tonsillectomy and sinus surgery in `460_` |
| 4.0 | Dental Surgery | `579_` p16 | No site unit |
| 5.0 | Thoracic Surgery | `579_` p28 | Planned thoracic primer and one-lung ventilation talk |
| 6.0 | Cardiovascular Surgery | `751_` p1 | No site unit |
| 6.1 | Cardiac Surgery | `751_` p1 | Planned cardiac worked example (CABG `751_` p10, AVR `751_` p25); case pack `cabg` |
| 6.2 | Minimally Invasive Cardiac Surgery | `751_` p79 | No site unit |
| 6.3 | Vascular Surgery | `751_` p123 | No site unit |
| 6.4 | Heart/Lung Transplantation | `913_` p82 | No site unit |
| 7.0 | General Surgery | `913_` p120 | No site unit |
| 7.1 | Esophageal Surgery | `913_` p120 | No site unit |
| 7.2 | Stomach Surgery | `1037_` p31 | No site unit |
| 7.3 | Intestinal Surgery | `1037_` p59 | Worked example (appendectomy, open); case pack `urgent-abdomen` |
| 7.4 | Colorectal Surgery | `1037_` p92 | No site unit |
| 7.5 | Hepatic Surgery | `1137_` p37 | No site unit |
| 7.6 | Biliary Tract Surgery | `1137_` p49 | Case and case pack `lap-chole` (open cholecystectomy) |
| 7.7 | Laparoscopic General Surgery | `1137_` p72 | Case and case pack `lap-chole`; worked example (laparoscopic appendectomy `1137_` p109; laparoscopic cholecystectomy `1137_` p78) |
| 7.8 | Pancreatic Surgery | `1258_` p26 | No site unit |
| 7.9 | Peritoneal Surgery | `1258_` p58 | No site unit |
| 7.10 | Breast Surgery | `1258_` p94 | No site unit |
| 7.11 | Endocrine Surgery | `1258_` p114 | Thyroidectomy `1258_` p116; planned endocrine talk |
| 7.12 | Liver/Kidney/Pancreas Transplantation | `1400_` | No site unit |
| 7.13 | Trauma Surgery | `1400_` p86 | Scenario `trauma`; planned trauma primer |
| 8.0 | Obstetric/Gynecologic Surgery | `1528_` p19 | No site unit |
| 8.1 | Gynecologic Oncology | `1528_` p19 | No site unit |
| 8.2 | Gynecology/Infertility Surgery | `1528_` p103 | No site unit |
| 8.3 | Obstetric Surgery | `1676_` p16 | Planned obstetric worked example (cesarean `1676_` p14) |
| 8.4 | Laparoscopic Procedures with and Without Robotic | `1676_` p73 | No site unit |
| 9.0 | Urology | `1676_` p101 | No site unit |
| 10.0 | Orthopedic Surgery | `1824_` p47 | No site unit |
| 10.1 | Hand Surgery | `1824_` p47 | No site unit |
| 10.2 | Shoulder/Arm Surgery | `1824_` p102 | No site unit |
| 10.3 | Spine Surgery | `1958_` p18 | No site unit |
| 10.4 | Hip, Pelvis, and Upper Leg Surgery | `1958_` p53 | Planned hip fracture case |
| 10.5 | Knee Surgery | `2042_` p31 | Planned total knee case (`2042_` p12) |
| 10.6 | Lower Leg, Ankle, Foot, and Other Lower-Extremity | `2042_` p73 | No site unit |
| 11.0 | Plastic And Reconstructive Surgery | `2042_` p121 | No site unit |
| 11.1 | Facial Cosmetic Surgery | `2042_` p121 | No site unit |
| 11.2 | Nonfacial Aesthetic Surgery | `2175_` p22 | No site unit |
| 11.3 | Craniofacial Surgery | `2175_` p58 | No site unit |
| 11.4 | Functional Restoration | `2255_` p10 | No site unit |
| 11.5 | Burn Surgery | `2255_` p56 | No site unit |
| 12.0 | Pediatric Surgery | `2255_` p69 | No site unit |
| 12.1 | Pediatric Neurosurgery | `2255_` p69 | No site unit |
| 12.2 | Pediatric Ophthalmic Surgery | `2255_` p125 | No site unit |
| 12.3 | Pediatric Otolaryngology | `2255_` p136 | Worked example (pediatric tonsillectomy `2255_` p142); case pack `peds-outpatient` |
| 12.4 | Pediatric Cardiovascular Surgery | `2255_` p183 | No site unit |
| 12.5 | Pediatric General Surgery | `2448_` p102 | No site unit |
| 12.6 | Pediatric Urology | `2591_` p102 | No site unit |
| 12.7 | Pediatric Orthopedic Surgery | `2591_` p151 | No site unit |
| 12.8 | Surgery for Craniofacial Malformations | `2783_` p56 | No site unit |
| 12.9 | Pediatric Transplantation | `2783_` p109 | No site unit |
| 13.0 | Non–Operating Room Procedures | `2783_` p144 | No site unit |
| 13.1 | Non–Operating Room Procedures: Adult | `2783_` p144 | No site unit |
| 13.2 | Non–Operating Room Procedures—Pediatric | `3086_` p1 | No site unit |
| 14.0 | Office-Based Anesthesia | `3086_` p5 | No site unit |
| 15.0 | Emergency Procedures For The Anesthesiologist | `3086_` p24 | `/emergencies` |
| 16.0 | Regional Blocks — A Brief Overview | `3086_` p48 | Planned regional basics page |
| A–K | Appendices: preoperative considerations; standard adult and pediatric anesthetic protocols; multimodal pain management (adult, pediatric); drug interaction tables; latex allergy; acupuncture; difficult airway; anticoagulation guidelines for neuraxial procedures; enhanced recovery | `3205_` | Pre-chart builder defaults; planned anticoagulant and neuraxial timing table; planned pain page |
| — | Index | `3308_` | Lookup |

File `1_` also holds the front matter and contents. Sections 2 (ophthalmic) and 3 (otolaryngology) fill `300_` and `460_`; section 4 (dental) and 5 (thoracic) are in `579_`.

## 13. Hadzic's Textbook of Regional Anesthesia and Acute Pain Management: Self-Assessment and Review (Hadzic, Balocco; McGraw Hill, 2019)

**Drive folder:** `1VYQt1r4e8XXVTxHHqvUaPcJ_7tuTmpEE` · **Use:** checking regional, neuraxial and local anesthetic content. Question-and-answer format; chapter numbers follow the parent textbook. Printed page = PDF page − 20.

| Files | Contents | Reference for |
|---|---|---|
| `1_`, `4_` | Front matter, contents; Part 1 History; Part 2 Foundations: anatomy, histology, pharmacology of local anesthetics (chapters 1–9) | Planned local anesthetics page; calc `local` |
| `42_` | Part 2: equipment for peripheral nerve blocks, nerve stimulators, ultrasound basics, regional anesthesia pathways, infection control, cancer recurrence (chapters 10–17) | Planned regional basics page |
| `75_`, `96_` | Part 3A–3C: local and infiltration anesthesia, intravenous regional block, neuraxial anatomy, spinal anesthesia (chapters 18–22) | Talk `neuraxial`; planned neuraxial page; scenario `highspinal` |
| `106_`, `126_` | Spinal anesthesia continued, failed spinal (22A), epidural (23), caudal (24), combined spinal-epidural (25), postdural puncture headache (26) | Talk `neuraxial`; planned neuraxial page |
| `160_`, `176_` | Part 3D: ultrasound physics, image optimization, introduction to ultrasound-guided blocks, face and cervical plexus blocks (chapters 27–31A) | Planned regional basics page with sonoanatomy cartoons |
| `187_`, `208_`, `212_` | Upper extremity blocks (brachial plexus approaches) and lower extremity blocks (chapters 31–32) | Planned regional basics page; planned hip fracture and total knee cases |
| `238_`, `242_` | Truncal blocks: transversus abdominis plane, pectoralis and serratus plane (chapters 33–34) | Planned regional basics page; case `lap-chole` |
| `252_` | Part 3E–3F oral, maxillofacial and eye blocks (35–36); Part 4 ultrasound of the neuraxial and perivertebral space (37–39) | Planned neuraxial page |
| `278_`, `288_` | Part 5 obstetric regional anesthesia (40); Part 6 pediatric regional anesthesia and pain (41–44) | Planned obstetric and pediatric primers |
| `301_` | Part 7 special populations: elderly, cardiovascular and systemic disease, compartment syndrome, outpatient surgery, anticoagulants, critically ill, opioid-dependent patients (45–54) | Planned anticoagulant and neuraxial timing table; planned comorbidity cards |
| `320_` | Part 7 continued: cardiac and thoracic, austere and humanitarian settings (55–57) | No site unit |
| `362_` | Part 8 emergency department (58); Part 9 complications and nerve injury (59–63); Part 10 local anesthetic systemic toxicity (64); Part 11 cost and outcomes (65–67); Part 12 acute pain management (68–72); Part 13 education and statistics (73–74) | Scenario `last`; drug card lipid-emulsion; planned LAST talk; planned pain page; calc `pca` |
| `441_` | Index | Lookup |

The part-to-file map for Hadzic is derived from the contents page and printed page numbers; chapter boundaries inside a file were spot-checked at `126_` (chapters 22A, 23), `252_` (chapter 35) and `362_` (chapter 58), not for every chapter.

## 14. Stanford Emergency Manual: Cognitive Aids for Perioperative Crises, v4.4 (Stanford Anesthesia Cognitive Aid Program, 2022)

**Drive folder:** `1O9yuvniW4i2HTMaZK5ydQOc6oUeNc6LJ` · **Use:** the 26 simulator scenarios follow this manual one for one; also `/emergencies`. Two files: `1_` (PDF pages 1–36) and `37_` (pages 37–61).

| No. | Event | File | Scenario id |
|---|---|---|---|
| 1 | Asystole / PEA | `1_` | `pea` |
| 2 | Bradycardia | `1_` | `brady` |
| 3 | SVT – Unstable and Stable | `1_` | `svt` |
| 4 | VFIB / VTACH | `1_` | `vf` |
| 5 | Anaphylaxis | `1_` | `anaphylaxis` |
| 6 | Bronchospasm | `1_` | `bronchospasm` |
| 7 | Delayed Emergence | `1_` | `delayed` |
| 8 | Difficult Airway / Cric | `1_` | `airway` |
| 9 | Embolism – Pulmonary | `1_` | `embolism` |
| 10 | Fire – Airway | `1_` | `airwayfire` |
| 11 | Fire – Non-Airway | `1_` | `fieldfire` |
| 12 | Hemorrhage | `1_` | `hemorrhage` |
| 13 | High Airway Pressure | `1_` | `highpaw` |
| 14 | High Spinal | `1_` | `highspinal` |
| 15 | Hypertension | `1_` | `hypertension` |
| 16 | Hypotension | `1_` | `hypotension` |
| 17 | Hypoxemia | `1_` | `hypoxemia` |
| 18 | Local Anesthetic Toxicity | `1_` | `last` |
| 19 | Malignant Hyperthermia | `37_` | `mh` |
| 20 | Myocardial Ischemia | `37_` | `ischemia` |
| 21 | Oxygen Failure | `37_` | `o2fail` |
| 22 | Pneumothorax | `37_` | `pneumo` |
| 23 | Power Failure | `37_` | `power` |
| 24 | Right Heart Failure | `37_` | `rvfail` |
| 25 | Transfusion Reaction | `37_` | `transfusion` |
| 26 | Trauma | `37_` | `trauma` |

Crisis resource management pages and the phone list are at the end of `37_`.

## 15. American Heart Association 2025 algorithm sheets

**Drive folder:** `1ehjlIdgU1zO7LM7z3L6AHl1ay5ZdOoE-` · One page each. Ten sheets are present twice (a second copy with ` (1)` in the name, identical byte size).

| File (without `.pdf`) | Sheet | Reference for |
|---|---|---|
| `Algorithm-ACLS-CA-250527` | Adult cardiac arrest | `/emergencies`; scenarios `pea` `vf`; E-12 |
| `Algorithm-ACLS-CA-Circular-250620` | Adult cardiac arrest, circular | same |
| `PCAC-Algorithm-ACLS-PCAC-250527` | Post–cardiac arrest care | M-12 (post-ROSC) |
| `Algorithm-ACLS-Bradycardia-250514` | Adult bradycardia | scenario `brady`; drug card atropine; E-1 |
| `Algorithm-ACLS-Tachycardia-250514` | Adult tachycardia with a pulse | scenario `svt`; E-9, M-10 |
| `Algorithm-ACLS-Electrical-Cardioversion-250514` | Electrical cardioversion | scenario `svt` |
| `Algorithm-SC-ACLS-CA-in-Pregnancy-250620` | Cardiac arrest in pregnancy | planned obstetric primer |
| `Algorithm-SC-ACLS-LVAD-250515` | Ventricular assist device | No site unit |
| `Algorithm-ALS-Termination-of-Resusc-250514` | Termination of resuscitation, ALS | sim "declare death" control |
| `Algorithm-BLS-Termination-of-Resusc-250514` | Termination of resuscitation, BLS | No site unit |
| `Algorithm-BLS-Adult-Healthcare-250701` | Adult BLS, healthcare provider | `/emergencies` |
| `Algorithm-BLS-Adult-Lay-Rescuer-250514` | Adult BLS, lay rescuer | No site unit |
| `Algorithm-BLS-Adult-FBAO-250630` | Adult foreign-body airway obstruction | No site unit |
| `Algorithm-BLS-Child-FBAO` | Child foreign-body airway obstruction (image only) | No site unit |
| `Algorithm-BLS-Infant-FBAO` | Infant foreign-body airway obstruction (image only) | No site unit |
| `Algorithm-PALS-CA-250123` | Pediatric cardiac arrest | calc `peds-drugs`; planned pediatric primer |
| `Algorithm-PALS-Bradycardia-250121` | Pediatric bradycardia with a pulse | calc `peds-drugs` |
| `Algorithm-PALS-Tachyarrhythmia-250117` | Pediatric tachyarrhythmia with a pulse (image only) | calc `peds-drugs` |
| `Figure-9-Pediatric-BLS-Algorithm-Single-Rescuer` | Pediatric BLS, single rescuer (image only) | No site unit |
| `Figure-10-Pediatric-BLS-Algorithm-2-or-more-Rescuers` | Pediatric BLS, two or more rescuers (image only) | No site unit |
| `1-2-Algorithm-Neonatal-Resuscitation-250129` | Neonatal resuscitation | planned obstetric primer |

## Reverse lookup: site unit → chapters to read first

| Site unit | Chapters |
|---|---|
| Learn `capnography`; talk `capnography` | M&M 6; Miller Basics 20; Ehrenwerth 10; Barash 26 |
| Learn `monitoring` | M&M 5, 6; Miller Basics 20; Ehrenwerth 11–14; MGH 9, 10; Barash 26 |
| Learn `inhaled`; talk `inhaled`; sevoflurane | M&M 8; Miller Basics 7; Stoelting 4; Barash 18; Ehrenwerth 3 |
| Learn `nmb`; talk `nmb`; relaxants and reversal | M&M 11, 12; Miller Basics 11; Stoelting 11, 12; Barash 21; Ehrenwerth 15 |
| Learn `ponv`; antiemetics | M&M 17; Stoelting 34; Miller Basics 39; Barash 31, 54 |
| Learn `preop`; pre-chart builder | M&M 18; Miller Basics 13, 14; Barash 23; Jaffe appendices A, B, F |
| Learn `fluids-blood`, `teg` | M&M 49, 51; Miller Basics 23–25; Stoelting 17, 27–31; Barash 16, 17 |
| Learn `emergence` | M&M 56; Miller Basics 39; Barash 54 |
| `/airway`; talk `airway` | M&M 19; Miller Basics 16; Barash 28 and appendix 5; Ehrenwerth 16; MGH 6–8 |
| `/emergencies`; simulator scenarios | Stanford manual (all); Gaba events (table above); AHA 2025 sheets; M&M 54, 55 |
| Induction agents and talks `induction`, `csht` | M&M 7, 9; Miller Basics 4, 8; Stoelting 2, 5; Barash 11, 19 |
| Opioids, analgesics, PCA | M&M 10; Miller Basics 9, 40; Stoelting 6–9; Barash 20, 55 |
| Pressors and autonomic drugs; talk `pressors` | M&M 13–15; Miller Basics 6; Stoelting 18–21; Barash 13, 14 |
| Local anesthetics, LAST | M&M 16; Miller Basics 10; Stoelting 10; Barash 22; Hadzic `4_`, `362_`; Gaba event 54 |
| Talk `neuraxial`; planned neuraxial page | M&M 45; Miller Basics 17; Barash 35; Chestnut 12; Hadzic `75_`–`126_` |
| Talks `oxygen`, `hypoxemia`, `ventilation` | Nunn 2, 3, 5, 7, 9, 10, 20, 22, 31; M&M 23; Miller Basics 5; Stoelting 24 |
| Talks `hypotension`, `pv-loops` | M&M 20; Stoelting 14, 15; Barash 12; Miller Basics 5 |
| Talk `neuro`; craniotomy | Cottrell 2–4, 11; M&M 26, 27; Barash 37; Jaffe 1.1 |
| Virtual machine | Ehrenwerth 1–6, 30, 32; MGH 2–5; M&M 2–4; Miller Basics 15; Barash 25; Gaba events 60–75 |
| Cardiac content (planned) | M&M 20–22; Barash 12, 39, 40; Miller Basics 26; Gaba 76–82; Jaffe 6.1; TEE 3, 7, 9, 10 |
| Obstetric content (planned) | Chestnut 2, 12, 23, 26, 35, 37; M&M 40, 41; Miller Basics 33; Barash 41; Gaba 83–91; Jaffe 8.3 |
| Pediatric content | M&M 42; Miller Basics 34; Barash 42, 43; Gaba 92–101; Jaffe 12; Ehrenwerth 17 |
| Acid–base, temperature | M&M 50, 52; Miller Basics 22; Stoelting 26; Barash 16; Ehrenwerth 14; MGH 19 |
| Positioning, PACU, pain (planned) | Miller Basics 19, 39, 40; Barash 29, 54, 55; M&M 47, 56 |

## Limits of this index

- Chapter start pages come from automated detection of chapter headings, running headers or figure and table numbering in the extracted text, followed by a manual read of the lists. For Barash and Cottrell the start is the first numbered figure or table of the chapter, so the true first page can be a few pages earlier. Cottrell chapters 22, 26 and 28 have no numbered figures; they are placed in `402_` by a title search.
- The "Reference for" column is assigned by chapter title. It says where to look first; it is not a record that the page has been checked against the chapter. That record is the Phase B table in the ledger.

