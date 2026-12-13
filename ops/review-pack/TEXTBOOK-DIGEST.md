# Textbook digest: features mined from the anesthesia library

What this is: every candidate feature in `studio-hq/knowledge/anesthesia/FEATURE-MINING.md` (catalog K01–K67, ranked by
ICE, joined to its chapter table) with its status in this repository's `ops/LEDGER.md` on 13 Dec 2026. No textbook was
opened or downloaded for this file; book and chapter come from the mining table, status from ledger rows (Phases G, H,
J, K, D, M, V). Generated in run 132 (Z-02).

**Counts:** 64 catalog features. Built 27; row open or partly built 22; not yet a row
11; assigned to another product (lag-anesthesia-subi, daily game, new) 4.

Status words: **built** = a done ledger row with evidence; **row open** = a todo/blocked row exists; **partly** = some
pieces done under other rows; **not yet a row** = mined idea with no Gas ledger row. "ch Event" in the Gaba column is
the mining table's notation for Gaba's crisis-event chapters.

## Catalog, ranked by ICE (impact × confidence × ease, mean of three 1–10 scores)

| K | Candidate feature | ICE | Books and chapters (from FEATURE-MINING) | Gas status |
|---|---|---|---|---|
| K15 | Malignant hyperthermia reference with dantrolene formulation arithmetic (reference only; not a time-critical directive) | 7.7 | Morgan & Mikhail 7e ch 52; Chestnut 6e ch 46 | built: J-K15 |
| K20 | Preop risk scores with formula and source shown: RCRI, STOP-Bang, Apfel, ARISCAT, functional capacity (METs/DASI) | 7.7 | Morgan & Mikhail 7e ch 18; Miller's Basics 8e ch 13, 42, 48; Barash 9e ch 23; Nunn 8e ch 13, 14 | built: G-26, G-29 |
| K64 | Case-log category explainer: which ACGME category a case type falls in, with the program-requirement citation | 7.7 | — | built: D-19 |
| K10 | Ventilation and oxygenation calculators: alveolar gas, A–a gradient, P/F, dead space, shunt fraction, O2 content and delivery, predicted-weight tidal volume, driving pressure | 7.3 | Morgan & Mikhail 7e ch 23, 58; Miller's Basics 8e ch 5; Barash 9e ch 15; Stoelting 6e ch 24; +1 more books | built: G-13, G-14, G-15, G-16 (no J row; calculators phase) |
| K23 | Acid–base worksheet (explicit inputs, user-chosen compensation model) | 7.3 | Morgan & Mikhail 7e ch 50; Miller's Basics 8e ch 22; Stoelting 6e ch 26; MGH Equipment 1e ch 20 | built: G-21 |
| K29 | Dosing-weight helper: ideal, adjusted and lean body weight with the weight basis named per drug class | 7.3 | Barash 9e ch 45 | built: G-03 |
| K07 | Daily machine checkout checklist (high-pressure, low-pressure, circuit, ventilator, scavenging, suction), with fault explainers | 7.0 | Morgan & Mikhail 7e ch 4; Ehrenwerth 2e ch 2, 32; MGH Equipment 1e ch 3 | built: J-K07 |
| K14 | Local anesthetic maximum-dose check by weight and product, linked to the LAST card | 7.0 | Morgan & Mikhail 7e ch 16; Miller's Basics 8e ch 10; Barash 9e ch 22; Stoelting 6e ch 10; +2 more books | built: G-12, H-05 (LA maximum with absolute caps, linked to LAST) |
| K22 | Fluids and blood calculators: estimated blood volume, maximum allowable blood loss, expected rise per unit, maintenance | 7.0 | Morgan & Mikhail 7e ch 51; Miller's Basics 8e ch 24, 25; Barash 9e ch 17; Stoelting 6e ch 17, 28, 31; +2 more books | built: G-05, G-06, G-07, G-08 |
| K25 | PONV risk and prophylaxis by risk level (Fifth consensus guideline, 2025) | 7.0 | Morgan & Mikhail 7e ch 17; Stoelting 6e ch 34 | built: G-27 |
| K30 | Airway plan: exam fields, difficult-airway algorithm summary (ASA 2022, DAS), plan A/B/C/D builder | 7.0 | Morgan & Mikhail 7e ch 19; Miller's Basics 8e ch 16; Barash 9e ch 28; Nunn 8e ch 1; +3 more books | built: J-K30 |
| K31 | Positioning injury checklist by position (supine, prone, lateral, lithotomy, beach chair) | 7.0 | Miller's Basics 8e ch 19; Barash 9e ch 29 | built: J-K31 |
| K32 | OR fire risk assessment and prevention checklist | 7.0 | Barash 9e ch 5; MGH Equipment 1e ch 29 | built: J-K32 |
| K33 | Neuromuscular monitoring and reversal guide: TOF interpretation and reversal choice by depth (ASA 2023 guideline) | 7.0 | Morgan & Mikhail 7e ch 11, 12; Miller's Basics 8e ch 11; Barash 9e ch 21; Stoelting 6e ch 11, 12; +1 more books | built: J-K33 |
| K61 | Oxygen cylinder time remaining | 7.0 | Ehrenwerth 2e ch 1; MGH Equipment 1e ch 2, 27 | built: G-23 |
| K01 | Procedure primer for each surgical procedure (position, typical duration, blood loss, monitoring, key anesthetic concerns) in original words, attached to a case by paste-to-plan | 6.7 | Morgan & Mikhail 7e ch 32, 36, 37, 38, 48; Miller's Basics 8e ch 14, 31, 32; Barash 9e ch 30, 40, 44, 48, 49, 51; Jaffe 6e ch 1.0, 1.1, 1.2, 1.3, 1.4, 2.0… | built: J-K01 |
| K02 | Comorbidity card per disease (anesthetic implications, preop questions, intraop goals), linked from the plan's history chips | 6.7 | Morgan & Mikhail 7e ch 21, 24, 28, 29; Miller's Basics 8e ch 26, 27, 30; Nunn 8e ch 19, 27, 28, 29; Cottrell & Patel 6e ch 22 | row open (todo): J-K02 todo |
| K05 | Crisis card for this event (recognize, differential, first actions) in original words, linked to the matching sub-I simulator scenario or daily-game round | 6.7 | Barash 9e ch 9; Gaba 3e ch Event, Event, Event, Event, Event, Event…; Jaffe 6e ch 15.0 | row open (todo): J-K05 todo |
| K08 | Obstetric pathway: labor epidural, cesarean (neuraxial and general), hemorrhage, hypertensive disease, embolism quick references | 6.7 | Morgan & Mikhail 7e ch 40, 41; Miller's Basics 8e ch 33; Barash 9e ch 41; Stoelting 6e ch 45; +2 more books | row open (todo): J-K08 todo |
| K11 | Lung-protective and one-lung ventilation helper: settings arithmetic and a stepwise hypoxemia checklist | 6.7 | Nunn 8e ch 22, 26, 30, 31 | row open (todo): J-K11 todo |
| K26 | PACU card: discharge scoring, common problems (hypoxemia, hypotension, delirium, residual block) and handoff checklist | 6.7 | Morgan & Mikhail 7e ch 56; Miller's Basics 8e ch 39; Barash 9e ch 54 | built: J-K26 |
| K34 | Volatile agent comparison and age-adjusted MAC | 6.7 | Morgan & Mikhail 7e ch 8; Miller's Basics 8e ch 7; Barash 9e ch 18; Stoelting 6e ch 4 | built: G-22 (age-adjusted MAC); agent comparison table not checked |
| K35 | Drug library card (mechanism, onset, duration, cautions) for this drug class, on the existing source-linked schema | 6.7 | Morgan & Mikhail 7e ch 9, 13, 14, 15; Miller's Basics 8e ch 6, 8, 9; Barash 9e ch 13, 14, 19, 20; Stoelting 6e ch 5, 7, 18, 19, 20, 21… | row open (todo): J-K35 todo |
| K37 | Cardiac surgery pathway: pre-bypass, on-bypass and separation checklists; valve lesion hemodynamic goals | 6.7 | Morgan & Mikhail 7e ch 20, 22; Barash 9e ch 12, 39; Stoelting 6e ch 14, 15 | row open (todo): J-K37 todo |
| K38 | Thoracic pathway: double-lumen tube selection and position check, one-lung ventilation steps | 6.7 | Morgan & Mikhail 7e ch 25; Barash 9e ch 38; Nunn 8e ch 32 | row open (todo): J-K38 todo |
| K42 | Trauma and burns: burn fluid arithmetic, massive transfusion reference, trauma airway | 6.7 | Morgan & Mikhail 7e ch 39; Miller's Basics 8e ch 43; Barash 9e ch 53 | row open (todo): J-K42 todo |
| K43 | Endocrine perioperative card: steroids, diabetes and insulin, GLP-1 receptor agonists (multisociety 2024), thyroid | 6.7 | Morgan & Mikhail 7e ch 35; Miller's Basics 8e ch 29; Barash 9e ch 47; Stoelting 6e ch 37, 38, 39, 40; +1 more books | row open (todo): J-K43 todo |
| K48 | Private complication and M&M tagging on cases (never sent to ACGME) | 6.7 | Morgan & Mikhail 7e ch 54, 59; Miller's Basics 8e ch 46; Barash 9e ch 4 | built: D-13 (private tags; verify scope if Fable relies on it) |
| K04 | Context-sensitive half-time explorer: infusion duration slider, curves for common IV agents, model and source shown | 6.3 | Morgan & Mikhail 7e ch 7; Miller's Basics 8e ch 4; Barash 9e ch 11; Stoelting 6e ch 2; +2 more books | row open (todo): J-K04 todo |
| K09 | Neuroanesthesia pathway: craniotomy, aneurysm, interventional neuroradiology, spine, brain injury, awake craniotomy | 6.3 | Morgan & Mikhail 7e ch 26, 27; Barash 9e ch 37; Stoelting 6e ch 3; MGH Equipment 1e ch 30; +1 more books | row open (todo): J-K09 todo |
| K17 | Monitoring waveform atlas: capnography shapes, arterial line damping, pulse oximetry limits, each with the cause list | 6.3 | Morgan & Mikhail 7e ch 5, 6; Miller's Basics 8e ch 20; Barash 9e ch 26; Ehrenwerth 2e ch 8, 9, 10, 11, 12, 13…; +2 more books | row open (todo): J-K17 todo |
| K24 | Electrolyte disorder cards (potassium, sodium, calcium, magnesium): causes, anesthetic implications, thresholds with sources | 6.3 | Morgan & Mikhail 7e ch 49; Barash 9e ch 16 | built: J-K24 |
| K40 | Non-operating-room anesthesia guide: endoscopy, interventional radiology, MRI safety zones | 6.3 | Morgan & Mikhail 7e ch 44; Miller's Basics 8e ch 38; Barash 9e ch 33; Ehrenwerth 2e ch 27; +3 more books | row open (todo): J-K40 todo |
| K41 | Ambulatory and office-based card: patient selection, OSA, discharge criteria | 6.3 | Miller's Basics 8e ch 37; Barash 9e ch 31, 32; Jaffe 6e ch 14.0 | row open (todo): J-K41 todo |
| K51 | Antibiotic prophylaxis by procedure (ASHP/IDSA/SIS/SHEA); numbers withheld until reconciled | 6.3 | Barash 9e ch 8; Stoelting 6e ch 41; Ehrenwerth 2e ch 20; MGH Equipment 1e ch 25 | built: J-K51 |
| K52 | Temperature management card (prevention of hypothermia, warming devices) | 6.3 | Ehrenwerth 2e ch 14; MGH Equipment 1e ch 19 | built: J-K52 |
| K54 | Equipment fault finder: symptom to cause for circuit, valve, gas supply and ventilator failures, linked to the virtual machine | 6.3 | Morgan & Mikhail 7e ch 2; Ehrenwerth 2e ch 30; MGH Equipment 1e ch 1; Gaba 3e ch Event, Event, Event, Event, Event, Event… | row open (todo): J-K54 todo |
| K60 | Fresh gas flow and carbon footprint calculator | 6.3 | Miller's Basics 8e ch 49; Ehrenwerth 2e ch 26; MGH Equipment 1e ch 4 | built: J-K60 |
| K06 | ACLS / PALS / neonatal flow viewer: step-through of the 2025 algorithm with a link to the AHA sheet (licence needed to reproduce the figure) | 6.0 | Morgan & Mikhail 7e ch 55; Miller's Basics 8e ch 45; Barash 9e ch 58; Stoelting 6e ch 47; +2 more books | row open (todo): J-K06 todo |
| K13 | Regional block entry: indications, anatomy, probe and needle approach, volume, complications (atlas) | 6.0 | Morgan & Mikhail 7e ch 45, 46; Miller's Basics 8e ch 17, 18; Barash 9e ch 35, 36; MGH Equipment 1e ch 14; +3 more books | built: H-07 to H-27 (21 block pages); H-01, H-28 open |
| K16 | Equipment explainer (vaporizer, ventilator, circuit, scavenging) linking to the sub-I virtual machine | 6.0 | Morgan & Mikhail 7e ch 3; Miller's Basics 8e ch 15; Barash 9e ch 25; Ehrenwerth 2e ch 3, 4, 5, 6, 7; +1 more books | other product (lag-anesthesia-subi) |
| K28 | Older-patient card: delirium risk, frailty screen, drug cautions | 6.0 | Morgan & Mikhail 7e ch 43; Miller's Basics 8e ch 35; Barash 9e ch 34; Stoelting 6e ch 46 | row open (todo): J-K28 todo |
| K44 | Renal and hepatic disease cards with drug cautions | 6.0 | Morgan & Mikhail 7e ch 30, 31, 33, 34; Miller's Basics 8e ch 28; Barash 9e ch 46, 50; Stoelting 6e ch 16 | row open (todo): J-K44 todo |
| K46 | Board-prep spaced repetition with original questions and Anki export | 6.0 | — | row open (todo): K-06 board-prep spaced repetition with Anki export |
| K47 | Clinician well-being resources (link-outs, fatigue facts) | 6.0 | Miller's Basics 8e ch 3; Barash 9e ch 3 | not yet a row |
| K50 | Crisis resource management and debriefing guide linked to the simulator and daily game | 6.0 | Ehrenwerth 2e ch 25; Chestnut 6e ch 11 | other product (daily game) |
| K53 | Pediatric crisis cards (withheld weight-based doses until reviewed) | 6.0 | Gaba 3e ch Event, Event, Event, Event, Event, Event… | row open (todo): J-K53 todo |
| K55 | Electrical safety explainer (isolated power, line isolation monitor) | 6.0 | Ehrenwerth 2e ch 31; MGH Equipment 1e ch 28 | other product (lag-anesthesia-subi) |
| K59 | Perioperative goals-of-care and DNR card | 6.0 | Miller's Basics 8e ch 47; Cottrell & Patel 6e ch 26 | not yet a row |
| K63 | Ultrasound physics primer for regional and vascular access | 6.0 | MGH Equipment 1e ch 15; Practical TEE 2e ch 1; Hadzic Self-Assessment (2019) ch `1_`,, `160_`, | built: H-21 |
| K21 | Antithrombotic and neuraxial timing reference (ASRA 5th ed.); numerical timing stays withheld until reviewed | 5.7 | Miller's Basics 8e ch 23; Stoelting 6e ch 27, 29, 30; Chestnut 6e ch 44 | built without its own J row: `expo/features/Anticoagulation.tsx` and library entry `anticoag` (ASRA 5th edition timing; v1 table carried by B-26); V-D52h re-checks the table |
| K27 | Multimodal analgesia plan builder and PCA arithmetic; opioid conversion withheld until a verified current table exists | 5.7 | Morgan & Mikhail 7e ch 10, 47; Miller's Basics 8e ch 40, 44; Barash 9e ch 55, 56; Stoelting 6e ch 6, 8, 9; +2 more books | not yet a row |
| K36 | Restore reviewed monographs for the 44 historical agents, one per review | 5.7 | — | probably covered by B-26 (v1 monographs carried into 2.0); not checked against the 44-agent list |
| K45 | Rare-disease lookup with anesthetic implications | 5.7 | Barash 9e ch 24 | not yet a row |
| K57 | Pharmacogenomics card: pseudocholinesterase deficiency, MH susceptibility, CYP2D6 | 5.7 | Barash 9e ch 6 | not yet a row |
| K67 | Mechanical circulatory support card (LVAD, ECMO, IABP basics) | 5.7 | MGH Equipment 1e ch 18; Practical TEE 2e ch 16 | not yet a row |
| K03 | Drug interaction check across the plan's drug list, each hit with mechanism and source | 5.3 | Stoelting 6e ch 13, 23, 42, 43; Chestnut 6e ch 14 | not yet a row |
| K12 | Pediatric reference (age-band vital ranges, airway anatomy differences, fasting); sizing and dosing outputs stay withheld until reviewed | 5.3 | Morgan & Mikhail 7e ch 42; Miller's Basics 8e ch 12, 34; Barash 9e ch 43; Nunn 8e ch 12; +3 more books | partly: G-33 pediatric sizing/doses as functions and M-03a pediatric cheat sheet; no reference page row |
| K18 | TEE standard-views trainer with original diagrams and view-to-structure quiz | 5.3 | MGH Equipment 1e ch 11; Practical TEE 2e ch 2, 3, 4, 5, 6, 7… | not yet a row |
| K19 | Point-of-care ultrasound reference: gastric volume, lung sliding and B-lines, focused cardiac views | 5.3 | Miller's Basics 8e ch 21; Barash 9e ch 27; Practical TEE 2e ch 17, 20 | built: H-32a, H-32b (POCUS page with antral area calculator); H-32 parent todo |
| K39 | Transplant primers (liver, kidney, heart, lung) | 5.3 | Miller's Basics 8e ch 36; Barash 9e ch 52; Practical TEE 2e ch 15 | not yet a row |
| K65 | Neonatal resuscitation and neonatal anesthesia reference (gated) | 5.3 | Barash 9e ch 42; Stoelting 6e ch 44; Chestnut 6e ch 9 | not yet a row |
| K66 | Echo-in-ICU and hemodynamic instability flowchart (TEE rescue views) | 5.3 | Practical TEE 2e ch 18, 19 | not yet a row |
| K49 | Research methods primer (biostatistics for journal club) | 5.0 | Barash 9e ch 7 | other product (new) |

## Where the textbooks already feed the product (Phase M and V)

- **Phase M, case setups (74/77 done, 1 in progress).** 54 `M-J` rows built one setup family per Jaffe 6e section
  (`expo/content/caseSetups.ts`, tests in `tests/case-setups.test.ts`); M-01 to M-08c add structure, room setups,
  cheat sheets, the CABG step-through and curated, triangulated case checklists (Jaffe cross-checked with Barash 9e,
  Miller's Basics 8e and Morgan & Mikhail 7e). Open: **M-09** owner TestFlight pass, **M-12** concise "key points" per
  setup section (owner feedback 6 Dec 2026), **M-18** in progress (Gas's adopted view on each book-to-book checklist
  difference, D-52, with citations).
- **Phase V, verification of v1 content (106/115 done).** Every v1.0.0 drug (67 `V-drug` rows), calculator (18
  `V-calc`), crisis protocol (15 `V-crisis`) and protocol row was cross-checked against the textbooks; corrections are
  logged in the ledger's Corrections table. Open (9): V-D52 and its splits V-D52d, e, f, g, h, i, j, m — the remaining
  "please judge" points from the TestFlight review (LA maximums, drip ranges, MAC-BAR, fasting deficit, ABL formula,
  drug-monograph points, epidural bupivacaine strength, craniotomy esmolol, pediatric succinylcholine (D-30 waits for a
  pediatric anesthesiologist), anticoagulation table, caudal logging, protamine wording, bicarbonate in arrest, PEEP in
  massive PE, bronchospasm epinephrine and ketamine doses).
- **Phase G (44/46)** and **Phase H (43/53)** are where most top-ICE calculator and regional ideas landed; Phase J
  (19/42) holds the remaining knowledge cards.

## Highest-value gaps for a planner

1. **Top-ICE features still open:** K02 comorbidity cards, K05 crisis card per event (beyond the v1 crisis set), K08
   obstetric pathway, K11 lung-protective / one-lung ventilation helper, K35 drug library card, K37 cardiac and K38
   thoracic pathways, K42 trauma and burns, K43 endocrine card (all J rows, todo).
2. **Mined but never made a row:** K27 multimodal analgesia and PCA
   arithmetic, K12 pediatric reference page, K03 drug-interaction check across a plan, K59 goals-of-care / DNR card,
   K45 rare-disease lookup, K57 pharmacogenomics, K67 mechanical circulatory support, K18 TEE views, K39 transplant,
   K65 neonatal, K66 ICU echo flowchart, K47 well-being links. Several of these topics appear inside setup pages or drug monographs
   (PCA, LVAD, TEE, transplant, pseudocholinesterase) but have no dedicated card or tool.
3. **Blocked:** J-K33a, case-setup neostigmine reversal lines vs Barash 9e depth-based guidance (waits on an owner or attending ruling; ledger line 636).

Source files: `studio-hq/knowledge/anesthesia/FEATURE-MINING.md`, `ops/LEDGER.md` Phases D, G, H, J, K, M, V.
