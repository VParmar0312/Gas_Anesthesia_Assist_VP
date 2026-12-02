# Progress ledger: Gas 2.0

**Rules:** `studio-hq/standards/LEDGER-SPEC.md`. One row per unit of work; a row is `done` only when its evidence
exists; populate a phase's whole table before starting it; commit and push the ledger at the end of every phase and
before stopping. Recount with `python3 scripts/ledger.py`.

**Last updated:** 2026-12-02, `claude/gas-2-0-plan-vpqc9l`. Owner decisions D-11–D-20 recorded; the app now builds on the
refurbishment in `expo/` with every App Store v1.0.0 screen and monograph carried in (B-26).

## Summary

| Phase | Done | Total | State |
|---|---|---|---|
| A. Adopt the studio kit | 7 | 7 | Complete |
| 0. Plan (research and specification) | 8 | 8 | Complete |
| B. Baseline, design system and UI/UX | 26 | 60 | In progress; 1 blocked |
| C. Accounts, sync and backend | 1 | 26 | In progress; 1 blocked |
| D. Case log and ACGME filing | 39 | 50 | In progress; 1 blocked |
| E. Paste-to-plan | 3 | 37 | In progress; 2 blocked |
| F. Shared attending knowledge base | 0 | 14 | Not started |
| G. Calculators | 41 | 45 | In progress; 1 blocked |
| H. Regional anesthesia atlas | 26 | 35 | In progress |
| I. Program director side | 0 | 20 | Not started |
| J. Knowledge features from textbook mining | 0 | 33 | Not started |
| M. Case setup reference (Jaffe first) | 18 | 59 | In progress |
| N. Guideline watch and content updates | 0 | 14 | Not started |
| V. Verification of v1 content against the textbooks | 3 | 98 | In progress |
| R. Continuous improvement loop | 0 | 3 | Not started |
| K. Further ideation (evaluate and rank) | 1 | 15 | In progress |
| L. Hardening and release | 0 | 16 | Not started; 2 blocked |

**Next row:** Phase B, row "B-29b Siri: verify the Apple platform facts in the memo" (in progress)

**Working notes for the next run**

- The app is in `expo/` (D-11). The v1.0.0 store content is kept verbatim in `expo/content/appstore/` and served by the
  screens under `expo/app/appstore/`; nothing in it is withheld (D-12). Changes to it go through Phase V with sources.
- Counts follow the code: main's `mocks/drugs.ts` holds 67 drugs (README says "80+"); `mocks/crisisProtocols.ts` holds
  26 protocol titles; the refurb holds 23 source-linked drugs, 44 withheld, 110 review entries.
- Phase J rows are the catalog features scored ICE ≥ 6.0 that belong in Gas; everything else stays in
  studio-hq `knowledge/anesthesia/FEATURE-MINING.md`.

## Corrections to existing clinical content

Every change to existing clinical wording, with its source (`studio-hq/standards/CLINICAL-CONTENT.md` §2).

| Page or unit | Old | New | Source | Commit |
|---|---|---|---|---|
| Malignant hyperthermia crisis summary (first sentence) | "Suspected malignant hyperthermia. Source-reconciled MHAUS summary; independent clinical review pending. Activate local resources immediately." | "Suspected malignant hyperthermia. Summary of the MHAUS guidance. Activate local resources immediately." | D-12 and the no-review-status rule; status text only, no step or dose changed | fdeaf64 |
| Acid–base tool badge; sources panel; About | "ADULT ARTERIAL SAMPLES · REVIEW PENDING"; "Sources & review status" panel text; "Source reconciliation draft — independent clinical review pending" | "ADULT ARTERIAL SAMPLES"; "Sources" with the content version only; sentence removed | No-review-status rule (tests/product-copy.test.ts); status text only | fdeaf64 |
| v1 Calculators → Drip → Vasopressin (`/appstore/calculators`) | Infusion rate "0.0 mL/hr" at 0.02 units/min (every dose in the 0.01–0.04 range showed 0.0); mix "20 mg in 250 mL"; concentration "80 mcg/mL" | "15.0 mL/hr" at 0.02 units/min; "20 units in 250 mL"; "0.08 units/mL" | Arithmetic: rate (mL/h) = dose (units/min) × 60 ÷ concentration (units/mL); vasopressin is dosed in units (v1's own range 0.01–0.04 units/min and v1 vasopressin monograph). v1 divided by mg/mL × 1000 | 47a0c59 |
| v1 Calculators → Drip → Nicardipine | "Total Dose" = mg/hr × weight labelled "mcg/min (weight)", e.g. 5 mg/hr at 70 kg → "350.0 mcg/min (70 kg)" | 5 mg/hr → "83.3 mcg/min", no weight (pump rate 50.0 mL/hr unchanged) | Arithmetic: mcg/min = mg/hr × 1000 ÷ 60; nicardipine is dosed in mg/hr, not per kg (v1 nicardipine monograph: 5–15 mg/hr) | 47a0c59 |
| Library → Anticoagulation & regional anesthesia, section title | "Timing table withheld" | "Timing table" (body unchanged: points to the anticoagulation table) | D-12, D-35; status text only | b0fd5a9 |
| Library → Labs → CBC, limitation | "A reference interval is not a treatment trigger. The old single platelet clearance and universal transfusion rules are intentionally withheld." | "A reference interval is not a treatment trigger." | D-35; status text only, no value | b0fd5a9 |
| Library → Labs → Hepatic panel, limitation | "The former universal hepatic thresholds and automatic dose-reduction statements remain withheld. This is an incomplete reference." | "A reference interval is not a dose-adjustment rule; use drug-specific labeling for hepatic dosing." | D-35; status text replaced by the entry's existing scope (no value) | b0fd5a9 |
| Tools: Allowable blood loss model (`/tool/blood`), formula | "EBV × (initial Hct − target Hct) / initial Hct" (5525 mL, 35% → 30%: 789 mL) | "EBV × (initial Hct − target Hct) / average Hct" (same case: 850 mL); scope notes the M&M red-cell method | Barash, Cullen, and Stoelting's Clinical Anesthesia 9e, ch 17 (allowable blood loss formula, average hematocrit); Morgan & Mikhail 7e ch 51 worked example (about 800 mL) for comparison | 2b23018 |
| Anticoagulation table: apixaban, rivaroxaban, edoxaban, dabigatran (hold wording, notes) | "High (treatment) dose … Low (prophylactic, 2.5 mg twice daily) dose" and similar | "High dose … Low dose …" with the guideline's indication-based definitions in the notes (apixaban 2.5 mg twice daily for atrial fibrillation is high dose; edoxaban has no low-dose regimen) | ASRA Pain Medicine antithrombotic guideline, 5th ed. (Kopp et al., Reg Anesth Pain Med 2026;51:1233–1261), Table 1 and the agent sections | 78ad779 |
| Anticoagulation table: 7 rows added (not changes) | — | Enoxaparin twice-daily prophylaxis; cilostazol; cangrelor; GP IIb/IIIa inhibitors; parenteral thrombin inhibitors; thrombolytics; herbals | ASRA Pain Medicine antithrombotic guideline, 5th ed. (Kopp et al., Reg Anesth Pain Med 2026;51:1233–1261), Table 1 and the agent sections | 78ad779 |
| Pediatric sizing and doses: succinylcholine dose rule (reversal) | 2 mg/kg when age < 1 year (commit 9bddb14) | 2 mg/kg when weight < 2 kg, otherwise 1.5 mg/kg (the v1.0.0 rule) | Owner decision D-30 (kept until a pediatric anesthesiologist reviews it); GAS2-C2 | 5e2a846 |
| Pediatric sizing (v1 screen): succinylcholine formula note (reversal) | "Under 1 year (neonates and infants): succinylcholine 2 mg/kg (M&M 7e ch 42: 2–3 mg/kg)" | "Neonates: succinylcholine 2 mg/kg (higher dose)" (the v1.0.0 text) | Owner decision D-30 | 5e2a846 |
| Pediatric sizing and doses (v1 screen and 2.0 workspace): succinylcholine dose rule | 2 mg/kg when weight < 2 kg, otherwise 1.5 mg/kg | 2 mg/kg when age < 1 year, otherwise 1.5 mg/kg (doses unchanged) | Morgan & Mikhail's Clinical Anesthesiology, 7th ed. (2022), ch 42 Pediatric Anesthesia: infants 2–3 mg/kg, children and adults 1–1.5 mg/kg; infants 1–12 months, neonates 0–1 month; owner decision D-28 | 9bddb14 |
| Pediatric sizing (v1 screen): succinylcholine formula note | "Neonates: succinylcholine 2 mg/kg (higher dose)" | "Under 1 year (neonates and infants): succinylcholine 2 mg/kg (M&M 7e ch 42: 2–3 mg/kg)" | Same | 9bddb14 |
| Anticoagulation table: Warfarin (Coumadin) (holdTime, restartTime, notes, labCheck) | holdTime: 5 days; restartTime: 24 hours post-op; notes: Check INR < 1.5 before neuraxial. Bridging with LMWH if high VTE/stroke risk.; labCheck: INR | holdTime: 5 days, and INR normal (local laboratory range) before needle placement; restartTime: May be started with a neuraxial catheter in place: check the INR daily and remove the catheter when the INR is < 1.5; notes: If the first dose was given > 24 hours before, or a second dose has been given, check the INR before needle placement. INR > 3 with a catheter in place: hold or reduce the dose. Neurological checks for at least 48 hours after catheter removal. Bridging with LMWH if high VTE/stroke risk.; labCheck: INR (normal before needle placement; < 1.5 for catheter removal) | ASRA Pain Medicine antithrombotic guideline, 5th ed. (Kopp et al., Reg Anesth Pain Med 2026;51:1233–1261, doi 10.1136/rapm-2024-105766) | e5c3ad3 |
| Anticoagulation table: Clopidogrel (Plavix) (restartTime) | restartTime: 24 hours post-op | restartTime: After needle placement or catheter removal if no loading dose; with a loading dose, 6 hours after catheter removal. A catheter may stay 1–2 days after restarting without a loading dose | ASRA Pain Medicine antithrombotic guideline, 5th ed. (Kopp et al., Reg Anesth Pain Med 2026;51:1233–1261, doi 10.1136/rapm-2024-105766) | e5c3ad3 |
| Anticoagulation table: Prasugrel (Effient) (restartTime) | restartTime: 24 hours post-op | restartTime: After needle placement or catheter removal if no loading dose; with a loading dose, 6 hours after catheter removal. Do not keep a neuraxial or deep catheter in place once it is restarted | ASRA Pain Medicine antithrombotic guideline, 5th ed. (Kopp et al., Reg Anesth Pain Med 2026;51:1233–1261, doi 10.1136/rapm-2024-105766) | e5c3ad3 |
| Anticoagulation table: Ticagrelor (Brilinta) (holdTime, restartTime, notes) | holdTime: 5–7 days; restartTime: 24 hours post-op; notes: Reversible P2Y12 inhibitor. Faster offset than clopidogrel but still requires 5–7 day hold. | holdTime: 5 days; restartTime: After catheter removal (no loading dose); with a loading dose, 6 hours after catheter removal. Do not keep a neuraxial or deep catheter in place once it is restarted; notes: Reversible P2Y12 inhibitor with a rapid onset. The 5th edition shortened the interval from 5–7 days to 5 days. | ASRA Pain Medicine antithrombotic guideline, 5th ed. (Kopp et al., Reg Anesth Pain Med 2026;51:1233–1261, doi 10.1136/rapm-2024-105766) | e5c3ad3 |
| Anticoagulation table: Apixaban (Eliquis) (holdTime, restartTime, notes, labCheck) | holdTime: 3–5 days (>48h per ASRA); restartTime: 24 hours post-op; notes: Factor Xa inhibitor. No antidote in most settings (andexanet alfa available). Anti-Xa levels can be measured if needed.; labCheck: Anti-Xa (if needed) | holdTime: High (treatment) dose: at least 72 hours. Low (prophylactic, 2.5 mg twice daily) dose: at least 36 hours; restartTime: First dose at least 24 hours (high dose) or 6 hours (low dose) after needle placement or catheter removal; notes: Factor Xa inhibitor. If the interval is shorter, an apixaban level < 30 ng/mL or anti-Xa ≤ 0.1 IU/mL is acceptable. Reversal agents (andexanet alfa, PCC) are not advised just to allow a neuraxial procedure. Dose given unexpectedly with a catheter in place: withhold 72 hours (high dose) or 36 hours (low dose), or check a level, before removal.; labCheck: Apixaban level or anti-Xa if < 72 h (high dose) or < 36 h (low dose) | ASRA Pain Medicine antithrombotic guideline, 5th ed. (Kopp et al., Reg Anesth Pain Med 2026;51:1233–1261, doi 10.1136/rapm-2024-105766) | e5c3ad3 |
| Anticoagulation table: Rivaroxaban (Xarelto) (holdTime, restartTime, notes, labCheck) | holdTime: 3 days (>24h per ASRA); restartTime: 24 hours post-op; notes: Factor Xa inhibitor. OD dosing — predictable pharmacokinetics. Anti-Xa level for reversal guidance.; labCheck: Anti-Xa (if needed) | holdTime: High (treatment) dose: at least 72 hours. Low (prophylactic) dose: at least 24 hours (30 hours if CrCl < 30 mL/min); restartTime: First dose at least 24 hours (high dose) or 6 hours (low dose) after needle placement or catheter removal; notes: Factor Xa inhibitor. If the interval is shorter, a rivaroxaban level < 30 ng/mL or anti-Xa ≤ 0.1 IU/mL is acceptable. Reversal agents are not advised just to allow a neuraxial procedure.; labCheck: Rivaroxaban level or anti-Xa if < 72 h (high dose) or < 24 h (low dose) | ASRA Pain Medicine antithrombotic guideline, 5th ed. (Kopp et al., Reg Anesth Pain Med 2026;51:1233–1261, doi 10.1136/rapm-2024-105766) | e5c3ad3 |
| Anticoagulation table: Edoxaban (Savaysa) (holdTime, restartTime, notes, labCheck) | holdTime: 3 days; restartTime: 24 hours post-op; notes: Factor Xa inhibitor. Less published neuraxial data than other DOACs.; labCheck: Anti-Xa (if needed) | holdTime: High (treatment) dose: at least 72 hours; restartTime: First dose at least 24 hours after needle placement or catheter removal; notes: Factor Xa inhibitor. If the interval is shorter, an edoxaban level < 30 ng/mL or anti-Xa ≤ 0.1 IU/mL is acceptable. Less published neuraxial data than other DOACs.; labCheck: Edoxaban level or anti-Xa if < 72 h | ASRA Pain Medicine antithrombotic guideline, 5th ed. (Kopp et al., Reg Anesth Pain Med 2026;51:1233–1261, doi 10.1136/rapm-2024-105766) | e5c3ad3 |
| Anticoagulation table: Dabigatran (Pradaxa) (holdTime, restartTime, notes, labCheck) | holdTime: 5 days (CrCl >50 mL/min); 6 days (CrCl <50); restartTime: 24 hours post-op; notes: Direct thrombin inhibitor. Renally cleared — hold longer in renal failure. Reversal: Idarucizumab (Praxbind).; labCheck: dTT, ECT (aPTT crude estimate) | holdTime: High (treatment) dose: at least 72 hours if CrCl ≥ 50 mL/min; 120 hours if CrCl 30–49 mL/min; avoid neuraxial and deep blocks if CrCl < 30 mL/min unless a dabigatran level is < 30 ng/mL. Low (prophylactic) dose: at least 48 hours; restartTime: First dose at least 24 hours (high dose) or 6 hours (low dose) after needle placement or catheter removal; notes: Direct thrombin inhibitor, renally cleared. A residual dabigatran level < 30 ng/mL is acceptable before a block. Idarucizumab is not advised just to allow a neuraxial procedure.; labCheck: Dabigatran level if < 72 h (high dose; < 120 h if CrCl 30–49) or < 48 h (low dose) | ASRA Pain Medicine antithrombotic guideline, 5th ed. (Kopp et al., Reg Anesth Pain Med 2026;51:1233–1261, doi 10.1136/rapm-2024-105766) | e5c3ad3 |
| Anticoagulation table: Enoxaparin — Prophylactic (40 mg daily) (restartTime, notes, labCheck) | restartTime: 4 hours post-op (single-shot); 24h (catheter removal); notes: Low-dose — bridging standard. ASRA: neuraxial safe if 12h hold observed. No routine lab monitoring needed.; labCheck: Anti-Xa (if renal failure/obesity) | restartTime: First postoperative dose at least 12 hours after needle or catheter placement; second dose at least 24 hours after the first. A catheter may stay: remove it 12 hours after the last dose, and give the next dose at least 4 hours after removal; notes: Once-daily prophylactic dose. No other drug that affects hemostasis while a neuraxial catheter is in place. Platelet count before the block if LMWH has been given > 4 days.; labCheck: Anti-Xa if < 12 h since the last dose (≤ 0.1 IU/mL acceptable) | ASRA Pain Medicine antithrombotic guideline, 5th ed. (Kopp et al., Reg Anesth Pain Med 2026;51:1233–1261, doi 10.1136/rapm-2024-105766) | e5c3ad3 |
| Anticoagulation table: Enoxaparin — Therapeutic (1 mg/kg BID) (restartTime, notes, labCheck) | restartTime: 24 hours post-op; notes: Therapeutic dosing carries higher bleeding risk. Anti-Xa monitoring recommended. Neuraxial contraindicated if <24h hold.; labCheck: Anti-Xa | restartTime: First postoperative dose at least 24 hours after needle or catheter placement, and catheters removed at least 4 hours before it (whichever is later); resume 24 hours after surgery with low bleeding risk, 48–72 hours after high bleeding risk; notes: Therapeutic dosing carries higher bleeding risk. Halve the last preoperative dose if CrCl < 50 mL/min. Neuraxial contraindicated if <24h hold.; labCheck: Anti-Xa if < 24 h, especially age > 75 or CrCl ≤ 30 (≤ 0.1 IU/mL acceptable) | ASRA Pain Medicine antithrombotic guideline, 5th ed. (Kopp et al., Reg Anesth Pain Med 2026;51:1233–1261, doi 10.1136/rapm-2024-105766) | e5c3ad3 |
| Anticoagulation table: Fondaparinux (Arixtra) (holdTime, restartTime, notes, labCheck) | holdTime: 5 days; restartTime: 6–12 hours post-op; notes: Factor Xa inhibitor. No reversal agent (protamine ineffective). Long half-life. ASRA: single-injection neuraxial generally safe; avoid epidural catheter.; labCheck: Anti-Xa | holdTime: Low dose (2.5 mg daily): 36 hours (young) to 42 hours (elderly); 58 hours if CrCl 30–50 mL/min; avoid neuraxial and deep blocks if CrCl < 30 mL/min. High dose (5–10 mg daily): 70 hours (young) or 105 hours (elderly); restartTime: Remove neuraxial catheters at least 6 hours before the first postoperative dose; notes: Factor Xa inhibitor, half-life 17–21 hours (longer in renal impairment). No reversal agent (protamine ineffective). If placing a needle earlier, anti-Xa calibrated to fondaparinux ≤ 0.1 IU/mL.; labCheck: Anti-Xa calibrated to fondaparinux | ASRA Pain Medicine antithrombotic guideline, 5th ed. (Kopp et al., Reg Anesth Pain Med 2026;51:1233–1261, doi 10.1136/rapm-2024-105766) | e5c3ad3 |
| Anticoagulation table: Heparin IV (unfractionated) (holdTime, restartTime, notes) | holdTime: 4–6 hours (check aPTT normalized); restartTime: 1 hour post-op (neuraxial removal); notes: Check aPTT before neuraxial. Reversal: protamine 1 mg per 100 units. Permit procedure when aPTT normal. | holdTime: 4–6 hours, with coagulation status checked and normal; restartTime: At least 1 hour after needle placement; remove neuraxial catheters 4–6 hours after the last dose, with coagulation checked; notes: Check aPTT before neuraxial. Reversal: protamine 1 mg per 100 units. Platelet count if on heparin > 4 days. | ASRA Pain Medicine antithrombotic guideline, 5th ed. (Kopp et al., Reg Anesth Pain Med 2026;51:1233–1261, doi 10.1136/rapm-2024-105766) | e5c3ad3 |
| Anticoagulation table: Heparin SQ (5000 units BID/TID) (holdTime, restartTime, notes, labCheck) | holdTime: 4–6 hours; restartTime: 1 hour post-op; notes: ASRA 2018: not a contraindication for neuraxial if ≤10,000 units/day. Document timing carefully. No routine monitoring.; labCheck: None required | holdTime: 4–6 hours, or coagulation status normal; restartTime: A catheter may stay; remove it at least 4–6 hours after a dose. The next dose may follow catheter removal immediately; notes: Higher subcutaneous doses: 7,500–10,000 units twice daily or ≤ 20,000 units/day, at least 12 hours; > 10,000 units per dose or > 20,000 units/day, at least 24 hours, each with normal coagulation. Platelet count if on heparin > 4 days.; labCheck: None routinely (coagulation status for higher doses) | ASRA Pain Medicine antithrombotic guideline, 5th ed. (Kopp et al., Reg Anesth Pain Med 2026;51:1233–1261, doi 10.1136/rapm-2024-105766) | e5c3ad3 |
| Anticoagulation table: NSAIDs (notes) | notes: NSAIDs alone are NOT a contraindication per ASRA 2018. Individual assessment for surgical bleeding risk warranted. | notes: NSAIDs alone are NOT a contraindication per ASRA (5th edition). Caution when combined with other drugs that affect hemostasis. | ASRA Pain Medicine antithrombotic guideline, 5th ed. (Kopp et al., Reg Anesth Pain Med 2026;51:1233–1261, doi 10.1136/rapm-2024-105766) | e5c3ad3 |
| Sources registry: ASRA antithrombotic guideline (`asra`) | "Fifth edition, October 2025"; rapm.bmj.com early-access URL | "Fifth edition: online 29 January 2025; Reg Anesth Pain Med 2026;51:1233–1261"; doi.org link | Title page of the guideline PDF (studio Drive, 30 Nov 2026) | e5c3ad3 |
| Case log: ACGME minimums (v1.0.0 store build → 2.0) | Total cases 600; cardiac/thoracic 30; pediatric <3 y 30 and 3–12 y 40; cesarean 30; neuroanesthesia 20; arterial lines 40; central lines 20; difficult intubations 20; chronic pain 20; ICU months 4 | The 15 Program Requirements minimums: <12 y 100 (of these <3 y 20, of these <3 mo 5); initial pain evaluations 20; vaginal delivery 40; cesarean 20; cardiac 20 (of these with CPB 10); major vessel 20; non-cardiac intrathoracic 20; intracerebral 20; epidural 40; life-threatening pathology 20; spinal 40; peripheral nerve blocks 40 | ACGME Program Requirements for GME in Anesthesiology, effective 1 July 2026, §4.4.b–c (identical in the 2027 interim revision); `ops/ACGME-RULES.md` §2 | 77bbd1b |
| Library: Cardiac biomarkers, reference range | "Exact assay, units and population-specific reference limits pending review." | "Assay-specific: use the reference limits, units and population limits your laboratory reports for its assay." | Fourth Universal Definition of Myocardial Infarction (ESC/ACC/AHA/WHF, 2018): the troponin decision limit is the assay-specific 99th-percentile upper reference limit. No number changed | 2f450c7 |
| Library: Anticoagulation restart section | "The old generic restart table was removed. A complete scenario-specific rule set needs independent clinical review before release." | "Hold and restart intervals for each agent are in the anticoagulation table in the library." | D-12 (the v1.0.0 table is carried in as `gas-anticoag-table`); no interval changed | 2f450c7 |
| Anticoagulation checklist notice and two panels | "Numeric timing remains unavailable pending exact-source reconciliation and independent clinical review." and "Pending review." prefixes | Pointer to the v1 table; prefixes removed, instructions unchanged | D-12; no interval changed | 2f450c7 |
| Pediatric workspace notice | "No pediatric dose or size recommendations are published." | Points to the v1 pediatric sizing and dose screen | D-12 (v1 pediatric outputs are visible); no value changed | 2f450c7 |
| v1 Calculators → PONV (`/appstore/calculators`): risk level | Low 0–1 factors, Moderate 2, High 3–4 | Low 0, Moderate 1–2, High 3–4 | Fifth PONV consensus (Gan et al., Anesth Analg 2026;143:497–513, doi 10.1213/ANE.0000000000007816), full report Guidelines 1–3 (studio Drive, D-38): "low", "medium" and "high" for 0, 1–2 and 3-plus factors | 711d9c3 |
| v1 Calculators → PONV: recommendation at 0–2 factors | 0–1: "No prophylaxis required. Consider ondansetron at end of case if desired."; 2: "1–2 antiemetics: Ondansetron 4 mg IV + Dexamethasone 4–8 mg IV at induction." | 0: "2 antiemetics recommended at any risk: Ondansetron 4 mg IV + Dexamethasone 4–8 mg IV."; 1–2: "2 antiemetics: Ondansetron 4 mg IV + Dexamethasone 4–8 mg IV at induction." (high-risk text unchanged) | Fifth PONV consensus (Gan et al., Anesth Analg 2026;143:497–513, doi 10.1213/ANE.0000000000007816), full report Guidelines 1–3 (studio Drive, D-38): Guideline 3, two interventions in adults at any risk; ondansetron 4 mg IV and dexamethasone 4–8 mg are its stated doses | 711d9c3 |
| OR → Tools → Apfel PONV risk (2.0 tool, G-27): prophylaxis | 0 factors: no rule; 1–2: "Two antiemetic agents"; 3–4: "Three to four antiemetic agents" (Barash 9e ch 23) | Category low/medium/high; two interventions at every level; at 3–4 also reduce baseline risk (TIVA, regional, opioid-sparing analgesia, avoid volatile and N₂O), a third or fourth agent "needs more research" | Fifth PONV consensus (Gan et al., Anesth Analg 2026;143:497–513, doi 10.1213/ANE.0000000000007816), full report Guidelines 1–3 (studio Drive, D-38): Guidelines 1–3 | 711d9c3 |

## Phase tables

### Phase A. Adopt the studio kit

| Item | Status | Evidence | Notes |
|---|---|---|---|
| Fill Part 1 of AGENTS.md | done | `AGENTS.md` Part 1 | Both baselines described; rules block synced from studio rules v1 |
| Record starting checks in ops/HANDOFF.md | done | `ops/HANDOFF.md` §3 | main: `npm ci` exit 1 (no package-lock), no `check` script, `bun install` ok, `tsc` 1 error, lint 1 error 3 warnings; refurb: `npm ci` ok, `npm run check` 33/33, `release:check` exit 1 (110 entries) |
| Move existing review notes into ops/ | done | `ops/HANDOFF.md` §8 | The refurbishment docs stay on `backup/pre-appstore-rollback` under `expo/docs/`; HANDOFF lists them; they move with the code once GAS2-01 is decided |
| Write ops/DECISIONS.md from what the owner has already decided | done | `ops/DECISIONS.md` D-01–D-10 | From the owner's Gas 2.0 prompt, 28 Nov 2026 |
| Write ops/OWNER-REVIEW.md from open questions | done | `ops/OWNER-REVIEW.md` GAS2-01–GAS2-19 and §E paid-features list | GAS-01–GAS-06 from studio-hq carried over |
| Write ops/PLAN.md and the first real phase table | done | `ops/PLAN.md`; every phase table below | All phases B–L populated before building (LEDGER-SPEC §4.1) |
| Add this repo's row to studio-hq/PORTFOLIO.md and its items to OWNER-QUEUE.md | done | studio-hq branch `claude/gas-2-0-plan-vpqc9l` | Gas row and Gas section updated |

### Phase 0. Plan (research and specification)

| Item | Status | Evidence | Notes |
|---|---|---|---|
| 0.1 Competitive parity matrix | done | `ops/PARITY.md` (16 sources opened 2026-11-28) | Capnolog read from 59 site pages, store listing, Chrome listing; ACGME Case Logs reviews; Anesto, Follie, Case Log Helper, Unira listings. Capnolog extension retired (help page) though its store listing still mentions it |
| 0.2 ACGME rules summary | done | `ops/ACGME-RULES.md` | Non-endorsement policy, Terms of Use (robot clause quoted), 2026 PR 4.4.b–c minimums, 2027 revision diffed (minimums identical), FAQ counting rules. ADS-specific terms not readable (apps.acgme.org not allowed): GAS2-03 |
| 0.3 Filing architecture ADR | done | `ops/adr/ADR-001-acgme-filing.md` | In-app web view, device fills, resident submits, read-back, filed-only-on-confirmation, versioned field map, on-device health check with daily signal, extension and own-agent paths specified |
| 0.4 Privacy ADR and threat model | done | `ops/adr/ADR-002-privacy-phi.md`; `ops/THREAT-MODEL.md` (16 entry points) | Safe Harbor de-identification on device with review; P0–P6 data classes; E2EE private log; analytics opt-in |
| 0.5 Backend and accounts ADR | done | `ops/adr/ADR-003-backend-accounts.md` | Supabase recommended; pricing pages opened 2026-11-28; lag-anesthesia-subi uses Durable Objects, not D1 (prompt said D1) |
| 0.6 Regulatory memo | done | `ops/REGULATORY.md` | FDA CDS guidance 29 Jan 2026 read; App Store 1.4.1, 1.4.2, 4.8, 5.1.1, 5.1.2, 5.1.3 read. Flags: weight-based dose suggestions (1.4.2), crisis-screen patient-specific doses (Criterion 4), shipped pediatric outputs |
| 0.7 Textbook feature mining | done | studio-hq `knowledge/anesthesia/FEATURE-MINING.md` (641 rows, 64-item catalog) | Every indexed chapter, event, section and sheet title mapped; no PDF opened (titles were enough to judge each row) |
| 0.8 Plan and ledger for every phase | done | `ops/PLAN.md`; this file | Stop after Phase 0 (no product code this session) |

### Phase B. Baseline, design system and UI/UX

| Item | Status | Evidence | Notes |
|---|---|---|---|
| B-01 Apply the baseline decision | done | commit 086a9d1 | D-11: app in `expo/` from `backup/pre-appstore-rollback` (f7e8916) |
| B-02 Carry the store identity onto the chosen tree | done | `expo/app.json` (commit 086a9d1) | Name "Gas: Anesthesia Companion", bundle ID `app.rork.anesthassist-medical-suite`, version 2.0.0, icons, privacy and support URLs; never change the bundle ID (it is the App Store record) |
| B-03 Remove Rork tooling; set up EAS build (repo side) | done | commit c9a8e36; expo/eas.json; tests/build-config.test.ts (4 tests); npm run check 41/41 | D-26: repo side only (ADR-004 §5): `expo/eas.json`, build-config test; owner steps are B-03a No Rork scripts remained; rork-app URL scheme kept for saved v1 links |
| B-03a Owner: link the EAS project, signing, first EAS build and TestFlight upload | blocked |  | In progress on the owner's side from 30 Nov 2026; he reports when done. D-26; needs the owner's Apple and Expo accounts: `ops/guides/BUILD-MIGRATION.md` steps 1–10 |
| B-03b Build and submit from CI on a release tag | blocked | needs B-03a | GitHub Actions with an `EXPO_TOKEN` secret the owner adds; non-interactive build with auto-submit Waits for the EAS project (B-03a) and an EXPO_TOKEN secret the owner adds in GitHub |
| B-03c Expo development client for on-device debugging | todo |  | `expo-dev-client` and a `development` profile, once native modules arrive (web view, SQLite, speech) |
| B-03d Move the app and accounts to the company | blocked |  | D-27: not now; only when the owner decides to form a company. Plan kept in ADR-004 §4: Apple organization enrolment, app transfer before Sign in with Apple launches, Expo and GitHub organizations (ADR-004 §4) |
| B-04 One package manager, committed lockfile, green `npm run check` | done | commit 086a9d1: npm ci exit 0; check: tsc clean, eslint 0 warnings, 33/33 tests, content valid | Before (main): npm ci exit 1, tsc 1 error, lint 1 error, 0 tests |
| B-05 CI workflow | done | GitHub Actions "Verify app" runs 5 and 6 on claude/gas-2-0-plan-vpqc9l: success (npm ci, npm run check, expo export --platform all) | Workflow updated in commit 086a9d1 (runs on claude/** and checks the ledger); first green run on GitHub not yet seen. Type-check, lint, unit tests, content check, `scripts/ledger.py check` on every push https://github.com/VParmar0312/Gas_Anesthesia_Assist_VP/actions/runs/46290974559 |
| B-06 Dependency remediation | done | commit 6ec80e8; npm audit 29 -> 19 (critical 1 -> 0, high 7 -> 4, moderate 21 -> 15); check 41/41; render check 9 routes 0 errors | GAS-03; refurb audit 26 Sep 2026: 17 findings (16 moderate, 1 high in Metro image-size); before/after counts Remaining 19 need Expo SDK majors (B-06a) or have no upstream fix |
| B-06a Expo SDK upgrade from 54 to the current SDK | todo |  | 22 of the 29 audit findings on 29 Nov 2026 resolve only through Expo major upgrades (expo, expo-router, expo-constants, expo-linking, expo-splash-screen); one SDK step per commit, full check and render check per step |
| B-06b Audit after the advisory change of 1 Dec 2026 | done | commit 83c392e; npm audit 12 -> 11 (critical 1 -> 0, high 4 -> 4, moderate 7 -> 7); npm ci, check, test:e2e 12/12, expo export --platform all pass | D-19: `npm audit` on 1 Dec 2026 read 12 (7 moderate, 4 high, 1 critical: cross-spawn 7.0.6 via eslint and @expo/cli, build-time only) with an unchanged lockfile; apply the non-breaking fix only Remaining 11 need Expo SDK majors (B-06a) |
| B-06c Non-breaking audit fix after the advisory change of 1 Dec 2026 (second) | done | commit 225632c; npm audit 13 -> 11 (7 moderate, 4 high); check 272/272, e2e 12/12, export 0 | D-19 (2026-12-01): npm audit rose from 11 to 13 (8 moderate, 5 high) with the lockfile unchanged since B-06b; image-size, ws, glob, terser newly flagged Lockfile-only patch bumps (ws, terser); rest needs B-06a |
| B-06d Non-breaking audit fix after the 2 Dec 2026 advisory change | done | npm audit fix 2026-12-02: "up to date", lockfile unchanged; npm ls: tar@7.5.24 via @expo/cli@54.0.28, image-size@1.2.1 via metro@0.83.3 | D-19 (2026-12-02, 24th): lockfile unchanged, audit 11 → 12 (5 high): new advisories for image-size (GHSA-5p2g-fcmc-qvqq) and tar (GHSA-25mm-r35j-6hgm), both with non-breaking fixes No non-breaking fix exists: tar is fixed only in 8.x and image-size only above 2.0.2, outside their parents ranges; both are build-time only (CLI templates, Metro asset sizes), not shipped in the app. Expected audit is now 12 (7 moderate, 5 high); the fix comes with the Expo SDK upgrade (B-06a) |
| B-07 Information architecture for a resident's day | done | commit 844f43b; ops/design/IA.md | `ops/design/IA.md`: Tonight (plan), In the OR (case, tools, crisis reference), After the case (log, file), Library, Progress Tabs Today, Plan, OR, Log, Library; route map for B-16 |
| B-08 Design tokens, light and dark | done | commit 3971bf2; tests/tokens.test.ts (4 tests); 82 pairs measured, min 5.42:1 before and after | Color, type, spacing, radius; contrast ≥ 4.5:1 for text pairs, tested Legacy v1 palette failures recorded on B-27 |
| B-09 Dynamic Type to the largest accessibility size | todo |  | Every screen usable at AX5; screenshots as evidence |
| B-10 VoiceOver labels, roles and states | todo |  | Every control; checked state, expanded state, values |
| B-11 One-handed reach and 48-point targets | todo |  | Primary actions in the bottom third. Partial (30 Nov 2026, with B-28): v1 tabs, toggles and chips now at least 48 pt (calculators tabs 34 -> 48 px); sliders are still 36 px tall when glove mode is off |
| B-12 Haptics on log, save and file | todo |  | expo-haptics; off when the system setting is off |
| B-13 Reduced motion everywhere | todo |  | Shared listener (refurb MotionStack) |
| B-14 Face ID app lock on by default | todo |  | Parity with Capnolog; 5-minute default; turning off needs authentication |
| B-15 Component library | todo |  | Buttons, rows, chips, steppers, numeric keypad, segmented control, cards, banners, sheets |
| B-16 Navigation shell per the IA | done | commit 399667e; tests/content.test.ts (B-16 redirects); 16 routes render, crisis 2 taps from 3 tabs | Stable deep links; legacy routes redirect Today screen content is B-17; Plan content arrives with Phase E |
| B-17 Today screen | todo |  | Tonight's prep, today's planned cases, unfiled count, pace hint |
| B-18 Onboarding | todo |  | Role, program, training year, rotation schedule; every step skippable |
| B-19 Settings | todo |  | Appearance, units, input style (keypad or slider), lock, data and privacy, sources and about |
| B-20 Empty, loading, error and offline states | todo |  | Every screen |
| B-21 Screenshot harness at three iPhone sizes | todo |  | iPhone SE (3rd gen) 375×667 pt, iPhone 15 393×852 pt, iPhone 15 Pro Max 430×932 pt; light and dark; synthetic data only |
| B-22 Screenshot review and fixes | todo |  | Before and after captures for each finding |
| B-23 Support and privacy pages current | todo |  | Guideline 1.5 (the earlier support-URL rejection): contact on the page; page live |
| B-24 Independence and judgment copy | todo |  | REGULATORY §3; ACGME-RULES §1.1 wording; no "needs review" text in the product |
| B-25 Accessibility baseline audit | todo |  | Automated pass on the web export plus a VoiceOver checklist; counts before Phase L |
| B-26 Carry every App Store v1.0.0 screen and monograph into 2.0 | done | commit 94588a6; tests/appstore-parity.test.ts (4 tests) | D-12: calculators, pediatric sizing and doses, 67 drugs, anticoagulation, airway, 13 crisis protocols under /appstore; library shows all 67 |
| B-27 Re-skin the v1 screens into the 2.0 design system | done | commits 33756e3, ab3a565, 063b4e5, 5764820, 4f4f2cb, 0af3505; tests/tokens.test.ts (legacy pairs, v1 colours, no fixed palette) | Same content and formulas; tokens, Dynamic Type, VoiceOver; one screen per commit. Before (29 Nov 2026): the v1 palette in `constants/colors.ts` (6 files) has `textTertiary` #5A5F72 at 2.65:1 on cards and 3.14:1 on the background, below 4.5:1; after: tokens tested in `tests/tokens.test.ts` Screen 1/6 calculators: rendered text under 4.5:1 9/32 (min 2.65) -> 0/32 (min 5.45 light, 7.71 dark). Left: pediatric, airway, references, crisis index, crisis protocol. Dynamic Type and VoiceOver are B-09 and B-10 Rendered text under 4.5:1, before -> after: calculators 9/32 -> 0, pediatric 8/32 -> 0, crisis list 0/42 -> 0, MH protocol 9/39 -> 0, airway 1/33 -> 0, references 59/239 + 63/127 + 6/43 -> 0; light mode now light; visible text identical on every screen. Dynamic Type and VoiceOver stay with B-09 and B-10 |
| B-28 Glove mode | done | commit a89713d; tests/stepper.test.ts (6); Playwright: smallest target 34 -> 64 px (glove on), +1 tap 70 -> 71 kg | Large edge-to-edge targets (≥ 60 pt), steppers and big numeric keypad instead of sliders, swipe and long-press alternatives, no small toggles; one setting, remembered Quick switch on the OR tab comes with B-16; swipe alternatives with B-11 |
| B-29 Voice control | todo |  | "Open pediatric sizing", "weight 24 kilos", "log same block again"; on-device speech; works hands-free |
| B-29a Siri and Shortcuts: design memo | done | commit 42a1009; ops/design/SIRI.md; rows B-29b–B-29j; OWNER-REVIEW GAS2-26; PLAN §5 and §6 | Owner request 2026-12-03 (33rd run): log cases and pull up information through Siri on iPhone. `ops/design/SIRI.md`: phrases, intents, parameters, data flow, privacy (D-07), the D-13 boundary, native build plan; promotes K-02 Plan only; Apple facts marked to verify (B-29b) |
| B-29b Siri: verify the Apple platform facts in the memo | in progress | ops/design/SIRI.md §6 | App Intents and App Shortcuts (iOS 16+), the per-app shortcut limit, phrase rules, App Groups, what Siri processes on device versus on Apple servers; developer.apple.com and Apple's Siri privacy page; record each fact with its URL 2026-12-03: iOS 16.0 availability confirmed for App Intents, AppShortcutsProvider, AppShortcut, IntentParameter, openAppWhenRun (URLs in SIRI.md §6); still open: shortcut limit, app-name phrase rule, string-value prompt, App Group, Siri server processing (www.apple.com refused by the proxy) |
| B-29c Siri: Expo native module and config plugin for App Intents | todo |  | Swift App Intents in a local Expo module (Expo Modules API) with a config plugin; App Group storage shared by the intent and the app; needs the development client (B-03c) and EAS (GAS2-15) |
| B-29d Siri: "Log a case in Gas" by free speech (D-39) | todo |  | The resident describes the case in their own words ("combined spinal-epidural on a 30-year-old woman for a C-section"); the intent saves the text on the device only (App Group, complete file protection) and confirms ("Saved for Gas"); Siri can also ask one follow-up if the text names no procedure; never files to ACGME by itself (D-13) |
| B-29e Siri: "Log the same as my last case" and "log the same block again" | todo |  | K-02 and B-29 phrase; copies the last case's ACGME fields into a new draft with today's date; spoken read-back |
| B-29f Siri: "Open … in Gas" for tools, drugs, case setups and blocks | todo |  | App entity query over the catalog using the on-device search (`expo/services/search.ts`); opens the expo-router route; optional spoken one-line summary from the entry, never a computed dose without the tool's inputs (D-14) |
| B-29g Siri: case-count questions | todo |  | "How many spinals have I logged?", "How far am I from my minimums?" answered from the local log and ACGME targets on the device |
| B-29h Siri: privacy guard and documents | todo |  | D-39 allows free text, so: Gas never sends the raw Siri text anywhere; on import it runs the de-identifier (E-02) first, keeps only the de-identified text and the parsed fields, and deletes the raw text (test); exact age becomes the ACGME age category (D-07); the help screen asks residents not to say names, MRNs or dates of birth; update `ops/THREAT-MODEL.md` (Apple processes Siri speech: B-29b), `docs/privacy-policy.html` and the App Store privacy answers |
| B-29i Siri: spoken-phrase golden set and device test | todo |  | ≥ 30 spoken phrases per intent on a real iPhone (TestFlight); measured recognition and completion rate per intent; time to log a case before and after |
| B-29j Siri: in-app "Use Gas with Siri" help and Shortcuts tips | todo |  | Lists the phrases; Siri tip views where iOS supports them; glove and voice use (D-18) |
| B-29k Siri inbox: import, de-identify and parse spoken cases | done | commit 4233467; expo/content/acgme/siriInbox.ts; expo/services/siriBridge.ts; siriInboxStore in expo/services/data.ts; tests/siri-inbox.test.ts (7) | On launch and on foreground, Gas reads new Siri entries, de-identifies them (E-02), parses them with the on-device extractor (E-06) into ACGME draft fields (anesthesia type, age category, procedure category, ASA, blocks/lines, emergency), marks each field found or missing, and deletes the raw text; works fully offline; built and tested in TypeScript before the native intent exists (a test hook feeds sample text) Raw text never stored (test); native source arrives with B-29c |
| B-29l Siri review queue: Yes, Yes, Yes | done | commit 6ca520f; expo/features/SiriInbox.tsx; Playwright on web export: banner 1, complete case logged in 1 tap, missing ASA blocked then logged, inbox empty, 0 page errors | On open: "3 cases from Siri" (Today banner and Log tab); one card per case with the parsed fields, every field changeable on the card; Yes saves the case to the Gas log; filing to ACGME stays Submit in Gas per case through batch filing (D-13, D-26), because ACGME's Submit needs the match card read from the live page; Discard; a missing required field blocks Yes with a message Edit is on the card itself (CaseList has no edit screen) |
| B-29m Spoken case golden set and field accuracy | done | commit 8f0d967; tests/fixtures/spoken-cases.json (55); tests/spoken-golden.test.ts; anesthesia 49->53/55, category 53->55/55, age/ASA/emergency 55/55 | ≥ 50 synthetic spoken descriptions (accents, shorthand: "CSE", "epi", "spinal-epi", "lab epidural", "ex-lap", ages in words) with expected ACGME fields; per-field accuracy measured on the E-06 parser (D-09); target per GAS2-07 thresholds Tuned on the same set: a held-out measure is still needed (B-29i on device); GAS2-07 thresholds not yet accepted |
| B-30 Global search across tools, drugs, cases, setups and blocks | todo |  | Typo-tolerant; voice search |
| B-30a Search: a typo-tolerant match in the title ranks above one in the summary | done | commit cc56efa; expo/services/search.ts; tests/content.test.ts 'search ranks exact aliases, handles a typo and filters content type' | D-19 (2026-12-03, 32nd run): the new open bariatric setup summary mentions propofol, so "propfol" ranked it above the Propofol drug page (both scored 30; alphabetical tie-break); found by tests/content.test.ts Before: 'propfol' → setup-open-bariatric first; after: drug-1 (Propofol) first |
| B-30b Search: a query found inside a title ranks above one found only in a summary | done | commit 450ad93; expo/services/search.ts; tests/content.test.ts 'B-30b: a query found in a title ranks above one found only in a summary' | D-19 (2026-12-03, 35th run): 'aneurysm' returned the cerebral embolectomy setup (summary mentions aneurysm clipping) before the aneurysm clipping setup (alphabetical tie-break at score 60) Before: 'aneurysm' → setup-cerebral-embolectomy first; after: setup-aneurysm-clipping first |
| B-31 Personal notes on any entry | todo |  | Vargo parity; on device, synced end-to-end encrypted |
| B-32 "Recently updated" badges and change view | todo |  | Colour badge on any entry changed in the last 30 days; tap to see old → new and the source (Phase N) |
| B-33 Remove the stray `expo/Untitled.swift` | done | commit 8526b0c | Empty Xcode template (header comment only, 22 Feb 2026); not part of the build |
| B-34 Remove review-status labels left in the refurbishment screens | done | commit 2f450c7; tests/product-copy.test.ts; check 42/42; 6 routes rendered, 0 errors | D-12 and studio rules §5: found 29 Nov 2026 (home "CLINICAL REVIEW BUILD" badge, pediatric "PENDING REVIEW" badge and "no sizes published" notice, crisis "Review build", anticoagulation and labs "pending review"); test `tests/product-copy.test.ts` keeps them out Corrections table: 4 rows |
| B-35 Merge the refurbishment screens that still withhold outputs with the v1 outputs | done | commits 6529201, 9c46a95; tests/pediatric-v1.test.ts (6), appstore-parity B-35 test; web build checks (60 mo/20 kg values, Enoxaparin rows) | D-12: the refurb pediatric workspace and anticoagulation checklist now point to the v1 screens; next, show the v1 values inside them (with B-27) Findings for an attending: GAS2-C2, GAS2-C3 |
| B-36 Remove review-status text from the sources panel and About | done | commit fdeaf64; tests/product-copy.test.ts 4 new patterns (found 2 more instances); render check /tool/blood /about /appstore/crisis/malignant-hyperthermia /or 0 page errors; visible-text scan of 6 routes: 0 hits | D-19 (2026-12-02): CitationPanel ("Sources & review status", "This build is for review", "Independent review and named clinical ownership are pending") and About show `reviewStatus` ("independent clinical review pending"); the product-copy test missed the word order Status text only; logged in Corrections |
| B-36a Remove "withheld" and "incomplete reference" notices from product text | done | commit b0fd5a9; tests/product-copy.test.ts (withheld, incomplete reference); content check valid | D-35 and D-19 (2026-12-01): found while reading the catalog: anticoagulation topic section "Timing table withheld" (the 22-row table is in the app), CBC and hepatic lab entries "intentionally withheld" / "remain withheld. This is an incomplete reference." Status text only; product-copy test extended 3 Corrections rows, status text only |

### Phase C. Accounts, sync and backend

| Item | Status | Evidence | Notes |
|---|---|---|---|
| C-01 Apply the backend decision | done | `ops/DECISIONS.md` D-15 | Supabase |
| C-02 Create dev and prod projects | blocked |  | Owner creates the accounts (2FA on); agents never create accounts (PRIVACY-SECURITY §3) |
| C-03 Schema migrations | todo |  | ADR-003 §4 tables |
| C-04 Row-level security and policy tests | todo |  | Every table; cross-program and cross-user denial tests |
| C-05 Sign in with Apple (native) | todo |  | App Store 4.8 |
| C-06 Email one-time code sign-in | todo |  | Personal address advised (hospital mail ends with training) |
| C-07 Google sign-in | todo |  | Only alongside Sign in with Apple |
| C-08 In-app account deletion, end to end | todo |  | App Store 5.1.1(v); server and device tested separately |
| C-09 Encrypted local store and migration | todo |  | Keychain key; migrate `anesthesia_case_logs`, `anesthesia_acgme_requirements` (main) and `gas:*` keys (refurb) with backup-before-write; closes GAS-05 |
| C-10 Sync engine | todo |  | Change log, push/pull, conflict rules; simulated offline tests |
| C-11 End-to-end encrypted vault for the private log | todo |  | Key wrap, recovery key, new-device restore; server holds ciphertext only (test) |
| C-12 De-identified copy sync, on by default | todo |  | D-04; one switch turns it off and purges the server copy (test) |
| C-13 Offline-first verification | todo |  | Airplane mode: every clinical feature works; LLM parts queue |
| C-14 LLM proxy | todo |  | Server-side de-identification recheck, size and rate limits, schema validation |
| C-15 Proxy never logs request bodies | todo |  | Evidence: platform log settings plus a test request |
| C-16 LLM provider and retention recorded | todo |  | D-16, D-21: models and ceilings recorded in ADR-005; retention setting waits on GAS2-20 (zero-data-retention request) |
| C-17 Field-map health signal and daily alert | todo |  | ADR-001 §5; structure hashes only |
| C-18 Analytics and crash reports, opt-in | todo |  | Enum events; scrubber; off by default |
| C-19 Privacy policy rewritten to match the code | todo |  | Retention and deletion stated; App Store privacy label matches |
| C-20 Backend security review | todo |  | PRIVACY-SECURITY §7 checklist |
| C-21 Separate environments and server backups | todo |  | Preview never uses production data |
| C-22 Per-user AI budget meter and enforcement | todo |  | D-21: tokens and dollars per user per month in the proxy; target under $5, hard ceiling $15; at the ceiling, on-device outputs continue and the screen says model features resume next month (ADR-005 §4) |
| C-23 Server-side model router | todo |  | ADR-005 §3: task → model and effort table on the server, changeable without an app release |
| C-24 Anthropic organization set-up: dev and prod workspaces, spend limits, zero-data-retention request | blocked |  | GAS2-20, in progress on the owner's side after GAS2-15: the owner's Anthropic Console account; keys go only in the backend's secret store |
| C-25 Prompt caching for the shared instructions and content context | todo |  | ADR-005 §5; cache hit rate measured from `usage.cache_read_input_tokens` before and after |
| C-26 Account identity independent of the Apple team | todo |  | D-27, ADR-004 §4a: users keyed by the backend's own user ID; Sign in with Apple, email and Google stored as linked identities; the Apple `sub` is never a primary or foreign key; a documented path for Apple's transfer identifiers if the app ever moves teams; test |

### Phase D. Case log and ACGME filing

| Item | Status | Evidence | Notes |
|---|---|---|---|
| D-01 ACGME rules data file | done | commit 71fff5b; expo/content/acgme/rules.v1.json; tests/acgme-rules.test.ts (6) | `content/acgme/rules.v1.json` from ACGME-RULES §2–3 with PR section and effective date per row; tests for nesting From ops/ACGME-RULES.md (read 28 Nov 2026); <3-month PR sub-item label to re-check when acgme.org is reachable |
| D-02 Case model matching the ACGME form | done | commit f9c28a3; expo/content/acgme/caseModel.ts; tests/acgme-case.test.ts (8) | ACGME-RULES §4 fields; Procedures and Pain bodies Field option lists for airway, access and monitoring wait for the field map (D-20); CSE counting to confirm (D-02a) |
| D-02a Confirm how the ACGME counts a combined spinal-epidural | todo |  | caseModel.ts counts CSE toward both spinal and epidural; confirm against the ACGME anesthesiology Case Log guidance (needs acgme.org, reachable only in the research environment) |
| D-03 Migrate existing case logs | done | commit 3178aaf; expo/content/acgme/migrate.ts; tests/migrate.test.ts (7); Playwright: progress unchanged by the move, confirm flow | Legacy facts become cases marked for reconciliation; old counters never trusted Non-destructive: old store kept; old counters not trusted (become notes) |
| D-04 Correct the minimums shown | done | commit 77bbd1b; tests/acgme-rules.test.ts (D-04/D-42 tests); Corrections table row | Corrections table: main shows non-ACGME rows (Total 600, difficult intubations, lines, ICU months) and wrong pediatric numbers; needs GAS2-02 for the shipped build 2.0 shows the 15 PR minimums from rules.v1; v1 rows not imported by any screen |
| D-05 Two-tap case entry | done | commit 4008f72; tests/quick-log.test.ts (7); Playwright: 2 taps, ~0.4 s, first case asks site/attending once | Template or last case → confirm Stored apart from CaseRecord until D-03 |
| D-06 Partial cases and the "will count" indicator | done | commit 834cd9b; asUnfinished (tests/quick-log.test.ts); confirm card lists counts toward; Playwright: unfinished case under To confirm | Shows which ACGME categories a case will count toward Part done (commit 4008f72): the confirm card lists the minimums a case counts toward; saving partial cases is left |
| D-07 Templates | done | commit 834cd9b; templateFromCase, isTemplates (tests/quick-log.test.ts); Playwright: own template reused in 2 taps | Create from a case; starter templates (OB epidural, cesarean, peds, cardiac CPB, regional, GI) Part done (commit 4008f72): 7 starter templates in content/acgme/quickLog.ts; creating a template from a case is left 7 starters plus the resident's own |
| D-08 Copy last case and same block again | done | commit 4008f72; draftFromCase (tests/quick-log.test.ts); Playwright: same as last case saved in 2 taps | Private note never copied; age band confirmed No private note field exists in the case model; age band is on the confirm card |
| D-09 Sites, attendings, surgeons and rooms lists | done | commit 1c73d0e; knownValues (tests/quick-log.test.ts); Playwright: recent attending picked in one tap | Attending carries the exact name the ACGME form expects Sites and attendings; surgeons and rooms are not ACGME form fields, moved to D-09a |
| D-09a Surgeon and room lists for the private log | todo |  | Not ACGME form fields; belong with the extended private log (E-13), de-identified (D-12) |
| D-10 Rotation schedule and calendar import | done | commit 069ff7d; expo/content/rotations.ts; tests/rotations.test.ts (5); Playwright: .ics paste imported 2 rotations | 13 blocks; ICS import Paste import; a file picker needs a native module (D-10a) |
| D-10a Open an .ics file directly (file picker) | todo |  | expo-document-picker is a native module: add with the development client (B-03c); paste import works today |
| D-11 Rotation-aware form and learned defaults | done | commit 069ff7d; usualCase, templatesForService (tests/rotations.test.ts); Playwright: rotation templates first, usual case after 3 | Rotation's techniques first; usual technique, site, attending after 3 cases |
| D-12 Private note with identifier check | done | commit 0498c6d; cleanPrivateFields (tests/quick-log.test.ts), migration cleaning (tests/migrate.test.ts); Playwright: raw identifiers absent from storage | ADR-002 §4 rules before save All save paths, including the older form and migration |
| D-13 Private complications and tags | done | commit 99e649e; tests/quick-log.test.ts (D-13); Playwright: tags stored, not copied, filter 1 of 2 | K48; M&M, research, case report, teaching; never sent to ACGME |
| D-14 Undo and 30-day trash | done | commit e3a080f; expo/content/acgme/trash.ts; tests/trash.test.ts (3); Playwright: purge, delete/undo, restore |  |
| D-15 End-of-shift reminders | todo |  | Off until turned on |
| D-16 Progress against minimums with pace and forecast | done | commit e3e88fd; expo/content/acgme/pace.ts; tests/pace.test.ts (4); Playwright: 5 cases, 1 year in -> behind by 8, forecast 15, 1.5/month | Residency and this year; deficits first; citation per row Residency start and length asked once in the progress section (onboarding B-18 can take it over) |
| D-17 National averages beside minimums | blocked |  | GAS2-13: the ACGME national Case Log report for anesthesiology (source and access) |
| D-18 Edited targets badged as differing | done | expo/content/acgme/targets.ts; features/TargetControl.tsx; tests/targets.test.ts (5); Playwright on /log: below-floor refused, 150 saved and badged, kept after reload, reset clears storage, 0 page errors | Floor is the ACGME minimum; exports and credentialing summary use ACGME minimums |
| D-19 Category explainer | done | commit 699ac98; expo/content/acgme/explain.ts; tests/explain.test.ts (2); rendered on /log | K64: which category a case type falls in, with the PR citation Derived from minimumsCountedBy; CSE counting pending D-02a |
| D-20 Field map v1 | done | expo/content/acgme/fieldmap.v1.json, fieldmap.ts; tests/fieldmap.test.ts (8 tests incl. 30 synthetic cases) | ADR-001 §4 from ACGME-RULES §4 18 fields located by visible label; verified:false until the live-form check (D-31); optional unrecorded fields (neuraxial site, block site) left empty |
| D-21 Mock ACGME pages for tests | done | expo/tests/mock-acgme/pages.ts, server.ts; tests/mock-acgme.test.ts (3 tests) | Built from the field map, never copied from ACGME HTML Generated from fieldmap.v1 only; no ACGME HTML used; 127.0.0.1 only; counts submits and sign-ins |
| D-22 Background ACGME tab | todo |  | D-13: sign in once; the tab stays alive off-screen with ACGME's own session; host allowlist `*.acgme.org`; brought forward only to sign in again |
| D-23 Fill script with URL allowlist | done | expo/content/acgme/fillScript.ts; tests/fill-policy.test.ts (5); tests/e2e/filing.e2e.ts (3, Chromium on the mock pages); CI step test:e2e | Never loaded on sign-in or account pages Fills by label, reads back, never submits; refuses non-entry paths and any page with a password field; live entryPaths empty until D-31 |
| D-24 Read-back and match card | done | expo/content/acgme/matchCard.ts; features/filing/MatchCardView.tsx; tests/match-card.test.ts (7); rendered on web at 393x852 from a temporary route, 0 page errors | "All N match", "K to set", "K to check", "Show me" "All N match" / "K to set" / "K to check" with Show me; Submit only when all match |
| D-25 Filed status from read-back only | done | expo/content/acgme/filingStatus.ts; tests/filing-status.test.ts (7, full transition table); tests/e2e/filing.e2e.ts "after Submit the list read finds the case" | State machine and tests (ADR-001 §6) filed only from a list read finding a submitted case; changed by fingerprint; list columns in the field map (unverified until D-31) |
| D-26 Batch filing | done | expo/content/acgme/batch.ts; tests/batch.test.ts (3) | "Filing 2 of 5", skip case Queue, Filing N of M, skip, unconfirmed and later confirmation; the batch screen goes with the ACGME tab (D-22) |
| D-27 Structure check and copy-fields fallback | done | expo/content/acgme/structure.ts, fillScript.ts buildStructureScript; features/filing/CopyFields.tsx; tests/structure.test.ts (6); tests/e2e/filing-safety.e2e.ts (2 structure tests); rendered on web, 0 page errors | ADR-001 §5, §7 No fill on any mismatch; copy list instead; hash for the daily signal (reporting needs C) |
| D-27a One-tap Copy buttons on the phone (expo-clipboard) | todo |  | D-19 (2026-12-01): the copy-fields list is selectable text on the phone and has Copy buttons on the web; expo-clipboard is a native module: add with the development client (B-03c) |
| D-28 Reconciliation import | done | expo/content/acgme/reconcile.ts; features/filing/ReconcileView.tsx; tests/reconcile.test.ts (4); filing-status "imported" rule | Already in your log / new from ACGME / needs resolution, with field diff Three groups with field diff; free-text ACGME Case IDs never imported (PHI risk); list columns unverified until D-31 |
| D-29 Training-year mismatch warnings | done | commit e55a1ab; yearMismatches, fixYears (tests/graduation.test.ts); Playwright: listed and fixed | "Fix my year" and "See the cases"; Gas never edits ACGME Counted from the resident's own start date; the ACGME FAQ maps Case Log years to CA years differently for 3- and 4-year programs, so the start date the resident sets is the reference |
| D-30 Filing safety tests | done | expo/tests/filing-safety.test.ts (5); tests/e2e/filing-safety.e2e.ts (3: 30-case coverage, submits = confirmed, no foreign requests); CI runs test:e2e | ADR-001 §10: no submit, no credential access, allowlists Covers every ADR-001 §10 row on the mock; the live-form half is D-31 |
| D-31 Live-form verification by a consenting resident | todo |  | D-17: after the first TestFlight build |
| D-32 Tonight's board: paste the OR board, one plan per case | done | expo/content/acgme/board.ts; app/board.tsx; boardStore; tests/board.test.ts (3); Playwright: 3 lines read, 1 ID and 1 name removed, no name/MRN/time/room in storage, 0 page errors | On-device parser; no patient fields kept (ADR-002) Paste never stored; resident ticks each line; category/technique suggested, confirmed by the resident |
| D-33 Log all ready | done | readyToLog in expo/content/acgme/board.ts; tests/board.test.ts; Playwright: Log all ready (1) logged only the complete case for today | Only complete cases dated today Planning note dropped on logging; never logs a case twice |
| D-32a Compact technique picker on planned cases | done | expo/features/TechniqueChips.tsx, used in app/board.tsx and features/QuickLog.tsx; Playwright 393x852: technique section 563 px -> 197 px; tapping Block stores the full type; 0 page errors | D-19 (2026-12-01): each planned case shows seven full-width technique checkboxes; use the QuickLog chip row instead Same chips in the QuickLog confirm card |
| D-32b Board name rule measured on the golden set | todo |  | D-19 (2026-12-01): `board.ts` drops capitalized words that open a line before the age, and "Last, First"; add board-shaped snippets to E-03 and report recall |
| D-34 Case-list import with de-identification | done | expo/content/acgme/caseImport.ts; features/CaseImport.tsx; tests/case-import.test.ts (4); Playwright: 2 added, 1 duplicate skipped, name and MRN columns dropped, nothing identifying in storage, 0 page errors | Paste, CSV or PDF; every row shown; duplicates skipped; nothing written until "Add N" Paste only; file and PDF import is D-34a |
| D-34a Case-list import from a file or PDF | todo |  | D-19 (2026-12-01): paste import works today; picking a CSV or PDF needs expo-document-picker and on-device PDF text extraction (development client, B-03c) |
| D-35 Export: CSV, JSON and credentialing PDF | done | commit ca12d06; expo/content/acgme/exportCases.ts; tests/export-cases.test.ts (4); Playwright downloads checked | CSV formula escaping kept from refurb PDF via printable HTML; native PDF is D-35a |
| D-35a Native PDF of the credentialing summary | todo |  | expo-print is a native module: add with the development client (B-03c); the printable HTML works today |
| D-36 Graduation export prompt | done | commit e55a1ab; graduationPrompt (tests/graduation.test.ts); Playwright: reminder at 60 days, cleared by export | ACGME logs become view-only after archival |
| D-37 Desktop extension specification | done | `ops/adr/ADR-001-acgme-filing.md` §8 | Build decision is row K-09 |
| D-38 Resident's own agent queue specification | done | `ops/adr/ADR-001-acgme-filing.md` §9 | Queue and result schemas specified |
| D-39 Submit-in-Gas proxy with read-back | done | expo/content/acgme/submitGate.ts; tests/submit-gate.test.ts (4); tests/e2e/filing.e2e.ts (confirmed case: 1 submit; page changed after review: 0 submits) | D-13: the resident taps Submit (or Submit all) in Gas after the match card; the tab submits; filed only after read-back Gate + submit script + filed-from-list-read (D-25). Wiring into the background ACGME tab is D-22 (react-native-webview needs the development client, B-03c) |
| D-40 Independence copy and banned-phrase check | done | expo/content/acgme/independence.ts; tests/acgme-copy.test.ts (3); render check /log 0 page errors | No "endorsed", "ensures compliance", "meets ACGME standards" anywhere (test) Scans app, components, features, content, services, utils, app.json and docs/; 0 claims found |
| D-41 End-to-end test: log, file, confirm, reconcile on the mock | done | expo/tests/e2e/end-to-end.e2e.ts (1 test, Chromium); CI test:e2e | Uses the app functions end to end; the native ACGME tab (D-22) and the live form (D-31) are not covered |
| D-42 Correct the v1 case-log minimums to the 2026 PR | done | commit 77bbd1b; tests/acgme-rules.test.ts (D-04/D-42 tests); Corrections table row | Replace `content/appstore/acgmeRequirements.v1.ts` rows in the UI with rules.v1; log in Corrections with PR 4.4.b–c 2.0 shows the 15 PR minimums from rules.v1; v1 rows not imported by any screen |

### Phase E. Paste-to-plan

| Item | Status | Evidence | Notes |
|---|---|---|---|
| E-00 AI features, model routing, budgets and evidence scale (ADR-005) | done | commit ed94ec5; ops/adr/ADR-005-ai-features-budget.md | D-21–D-23: feature list, router table, per-user cost estimate against $5–15, guideline-watch pipeline against $100 Estimates until E-26/E-31/N-10 measure |
| E-01 Paste-to-plan specification and output schema | todo |  | Six outputs; JSON schema; what is on-device vs model |
| E-02 De-identifier module | done | commit 02ed3f1; expo/utils/deidentify.ts; tests/deidentify.test.ts (8) | ADR-002 §4; pure TypeScript; unit tests per identifier type Golden-set recall is E-03; native person-name pass (NLTagger) later |
| E-03 De-identification golden set and recall report | todo |  | 200 synthetic snippets; thresholds per GAS2-07 |
| E-04 Review screen (original vs de-identified) | todo |  | Counts, highlights, restore, mark missed |
| E-05 Consent per AI feature | todo |  | App Store 5.1.2(i) |
| E-06 On-device rules extraction baseline | todo |  | Procedure, ASA, age band, weight, height, airway plan, technique, attending; works offline. Also the parser for spoken Siri cases (B-29k, D-39): anesthesia type synonyms (CSE, combined spinal-epidural, epidural, spinal, GA, MAC, blocks), age in words or numbers → ACGME age category, procedure words → ACGME category |
| E-06d Case-log subset of the parser: spoken or typed description → ACGME draft fields | done | commit 2c5aaff; expo/content/acgme/parseCaseText.ts; tests/parse-case-text.test.ts (14) | D-39, B-29k: anesthesia type (CSE absorbs separate spinal/epidural mentions), age words/numbers → ACGME band, ASA (digits, words, roman, E), emergency, procedure category (ambiguous words left out), difficult airway, airway/access/monitoring labels; de-identifies first; found/missing per field Measured accuracy waits on the spoken-case golden set (B-29m) |
| E-06a Dictated pre-charting | todo |  | Resident talks through PMH, PSH, social, prior anesthetics and the plan while reading the chart; on-device transcription; de-identified; Claude turns it into a structured plan (D-16, D-18) |
| E-06b Plan → ACGME pre-fill with one Submit | todo |  | D-13, D-18: the pasted or dictated plan becomes a ready ACGME case; after the case the resident only taps Submit |
| E-06c Heads-up from the institution | todo |  | Attending preferences and other residents' shared notes for the same attending and case type shown on the plan (D-18) |
| E-07 Golden set of ≥ 50 synthetic case plans | todo |  | Normal, boundary, invalid, out-of-scope; expected outputs; also the research-lab paper dataset |
| E-08 Clinician approval of the golden set | blocked |  | GAS2-14: named clinician reviewer (CLINICAL-CONTENT §9.1) |
| E-09 Evaluation harness with per-field accuracy | todo |  | Model and prompt version recorded; re-run on every change |
| E-10 Model extraction v1 through the proxy | todo |  | Schema-validated; pasted text as data, never as instructions |
| E-11 Refusal, out-of-scope and injection tests | todo |  |  |
| E-12 Output 1: ACGME log draft | todo |  | Mapped to rules.v1 categories |
| E-13 Output 2: extended private log | todo |  | Fields ACGME does not track |
| E-14 Output 3: case-specific to-do list | todo |  | Each item shows its trigger phrase and source |
| E-15 Attending preferences in the to-do list | todo |  | Needs Phase F |
| E-16 Output 4: calculators pre-filled | todo |  | Ideal, adjusted, lean body weight; ETT size and depth (adult); MABL; dilutions; infusion rate; dose arithmetic and LA maximums per GAS2-09 |
| E-17 Output 4: risk scores pre-filled | todo |  | RCRI, STOP-Bang, Apfel, ARISCAT; missing inputs shown, never assumed |
| E-18 Output 5: case-specific MS MAIDS checklist | todo |  | Machine, Suction, Monitors, Airway, IV, Drugs, Special |
| E-19 Procedure primer attached | todo |  | Needs J-K01 |
| E-20 Curated society guideline index | todo |  | Guideline, body, year, URL; link check test |
| E-21 Output 6: live literature (PubMed) through the proxy | todo |  | 2–5 items with real links; failure says so |
| E-22 Citation validity test | todo |  | Every PMID resolves; no invented citation (100%) |
| E-23 "About this result" sheet | todo |  | Model, prompt version, measured accuracy, date (REGULATORY §3) |
| E-24 Accuracy report and release threshold | blocked |  | GAS2-07: thresholds per field |
| E-25 Offline behavior | todo |  | Rules outputs offline; model and literature queue |
| E-26 Cost per plan measured | todo |  | Tokens and dollars per plan on the golden set; compare with the ADR-005 §4 estimate and the D-21 ceiling |
| E-27 Clarifying questions as multiple-choice options | todo |  | D-22: an ambiguous or missing field returns 2–5 options plus "Other"; one tap answers; an ACGME field is never guessed |
| E-28 Anesthetic plan note | todo |  | D-22: structured note from the confirmed plan (summary, plan, airway, lines, analgesia, PONV, disposition); the resident edits before copying; golden cases |
| E-29 Plan improvement suggestions, only when appropriate | todo |  | D-22: rule-gated (missing element, guideline conflict, attending preference); each cites its source; the golden set includes plans where the right output is no suggestion; false-suggestion rate measured |
| E-30 Preparation page | todo |  | D-22: one screen per case assembling the to-do (E-14), calculators (E-16), scores (E-17), checklist (E-18), values, tools and attending preferences (E-15) |
| E-31 Model tier per output | todo |  | ADR-005 §3: each output run on Haiku 5.5, Sonnet 5.5 and Opus 5.5 at low and medium effort; the cheapest that meets the GAS2-07 thresholds wins; cost recorded (E-26) |
| E-32 Grounding on the Gas content database | todo |  | D-22: Gas's own drugs, calculators, setups, guidelines and attending profiles retrieved into the request, so a smaller model maps rather than recalls |

### Phase F. Shared attending knowledge base

| Item | Status | Evidence | Notes |
|---|---|---|---|
| F-01 Knowledge base specification and moderation policy | todo |  |  |
| F-02 Institution-scoped schema and policies | todo |  | RLS isolation tests |
| F-03 Structured entry editor | todo |  | Induction, airway, lines, blocks, teaching style, room setup asks |
| F-04 PHI and professional-tone check with a golden set | todo |  | Refuse entries that read like a case |
| F-05 No contributor names on entries | todo |  | Credited to the program |
| F-06 Attending view and claim | todo |  | Verification method to choose (institution email code) |
| F-07 Attending correct and hide | todo |  |  |
| F-08 Report, block and moderation queue | todo |  | App Store 1.2 user-generated content |
| F-09 Surfaced when a plan names the attending | todo |  | With E-15 |
| F-09a Plans update attending profiles | todo |  | D-18: preferences found in a plan are proposed as profile updates for the institution group; the resident confirms; PHI and tone checks apply |
| F-10 Offline cache of the institution knowledge base | todo |  |  |
| F-11 Dictated notes on the device | todo |  | iOS Speech on-device |
| F-12 Share templates and room lists with the program | todo |  |  |
| F-13 Tenancy isolation tests | todo |  |  |

### Phase G. Calculators

| Item | Status | Evidence | Notes |
|---|---|---|---|
| G-01 Calculator framework | done | commit 2b23018; expo/tests/tool-framework.test.ts (3); content/validate.ts textbook-citation rule; Playwright /tool/blood 5525/35/30 -> 850 mL with Barash and M&M cited, /tool/hemodynamics and /tool/fluid cite M&M; 0 page errors | Registry, explicit units, formula and source shown, results clear on any change Registry, units, limits, formula, clear-on-change already existed (refurbishment); added kind and the citation rule; 1 correction (blood loss) |
| G-02 Keypad or slider input, choice remembered | done | commit a646bda; components/ui/AdaptiveSlider.tsx KeypadEntry; utils/stepper.ts parseEntry; services/data.ts sliderEntry; tests/slider-entry.test.ts (3); Chromium /appstore/calculators typed 85 -> BMI 29.4, 300 refused, keypad kept after reload, 0 page errors | Keypad (typed) or slider, remembered as a preference; glove mode keeps its steppers; out-of-range entries refused, never clamped. 2.0 tools already use typed fields |
| G-03 Body weights: IBW, PBW, adjusted, lean, BMI, BSA | todo |  | K29; Devine, ARDSNet, Janmahasatian, Mosteller; fixtures. 2026-12-02: BMI, PBW, LBW, BSA exist with sources (`/tool/body`). IBW (Devine) and adjusted weight need a source with the formula text: not in M&M 7e ch 35, Miller's Basics 8e ch 29 or Barash 9e ch 11; Pai & Paloucek 2000 (doi 10.1345/aph.19381) and Ingrande & Lemmens 2010 (doi 10.1093/bja/aeq312) have no PMC full text. Next: Stoelting's 6e ch 2, Jaffe 6e bariatric section, or the papers via the research environment. 2026-12-02: also not in Stoelting's 6e ch 1–3 or Barash 9e Appendix 1 (Formulas) |
| G-04 Adult ETT size and depth | done | commit 08ff1d7; /tool/adult-ett; tests/adult-ett.test.ts (2); render check 0 errors | Pediatric sizing withheld (D-05). 2026-12-02: size source found, M&M 7e ch 19 Table 19–5 (adult female 7.0–7.5 mm ID, male 7.5–9.0 mm; cut length 24 cm). Insertion depth at the teeth not in M&M 7e ch 19 or Miller's Basics 8e ch 16; next try Barash 9e ch 28 (`2282_` p13) Depth found in Barash 9e ch 28, file 2332_ p6 (not 2282_); size from Barash and M&M 7e Table 19-5; v1 bronchospasm depths agree |
| G-05 Estimated blood volume | done | commit 82095a0; expo/utils/blood.ts; tests/blood.test.ts; Playwright /tool/ebv 85 kg woman -> 5525 mL | Coefficient shown and chosen by the user M&M 7e Table 51-5; coefficient chosen by the user and shown with the result |
| G-06 Maximum allowable blood loss | done | commit 82095a0; tests/blood.test.ts (M&M example within 3% of 828 mL); /tool/blood (Barash 9e ch 17 formula, corrected in G-01) | EBV comes from /tool/ebv or the clinician |
| G-07 Maintenance fluids (4-2-1) | done | commit 82095a0; tests/blood.test.ts (Table 51-3: 25 kg 65 mL/h, 70 kg 110 mL/h); /tool/fluid | No automatic NPO replacement M&M 7e Table 51-3; no NPO replacement (refurbishment rule kept) |
| G-08 Expected rise per unit | done | commit 82095a0; tests/blood.test.ts; Playwright /tool/transfusion 2 units from Hb 7, Hct 21 -> 9 g/dL, 25-27% | M&M 7e ch 51 rules of thumb, adult |
| G-09 Dilution builder | done | commit 8c2b3d2; /tool/dilution (refurbishment); tests/infusion.test.ts G-09 (10 to 1 mg/mL in 50 mL: 5 + 45 mL) | Arithmetic; no source needed |
| G-10 Infusion rate from a user-entered dose | done | commit 8c2b3d2; expo/utils/calculations.ts rateFromDose/doseFromRate; tests/infusion.test.ts (round trip for 5 units); Playwright 1 mg/kg/h × 80 kg at 10 mg/mL -> 8 mL/h | Arithmetic; weight only for per-kg units |
| G-11 Dose to volume and percent to mg/mL | done | commit 8c2b3d2; /tool/dose-volume (new), /tool/percent; tests/infusion.test.ts; Playwright 50 mg at 10 mg/mL -> 5 mL | Arithmetic |
| G-12 Local anesthetic maximum by product with absolute caps | done | commit 6639081; expo/utils/localAnesthetic.ts; tests/local-anesthetic.test.ts (3); Playwright /tool/local-max 70 kg bupivacaine 0.25% -> 210 / 175 / 70 mL | D-14; apply the absolute mg ceiling as well as mg/kg (a published Regional Anesthesia Reference review found it missing there); show both M&M 7e Table 16-3 (mg/kg) and Barash 9e Table 22-9 (mg caps), both shown (D-14); DailyMed labels not reachable from this environment |
| G-13 Alveolar gas and A–a gradient | done | commit 3aee8b6; expo/utils/respiratory.ts; tests/respiratory.test.ts (4, M&M 7e ch 23 worked example); Playwright /tool/alveolar-gas, /oxygen, /shunt, /dead-space reproduce the book figures, 0 page errors | K10 Sources: M&M 7e ch 23; Barash 9e Appendix 1. P/F was already in /tool/ventilation |
| G-14 P/F ratio, dead space, shunt fraction | done | commit 3aee8b6; expo/utils/respiratory.ts; tests/respiratory.test.ts (4, M&M 7e ch 23 worked example); Playwright /tool/alveolar-gas, /oxygen, /shunt, /dead-space reproduce the book figures, 0 page errors | K10 Sources: M&M 7e ch 23; Barash 9e Appendix 1. P/F was already in /tool/ventilation |
| G-15 Oxygen content and delivery | done | commit 3aee8b6; expo/utils/respiratory.ts; tests/respiratory.test.ts (4, M&M 7e ch 23 worked example); Playwright /tool/alveolar-gas, /oxygen, /shunt, /dead-space reproduce the book figures, 0 page errors | K10 Sources: M&M 7e ch 23; Barash 9e Appendix 1. P/F was already in /tool/ventilation |
| G-16 Tidal volume by predicted weight and driving pressure | done | commit b17fa78; utils/respiratory.ts tidalVolumeForPbw/drivingPressure/staticCompliance; /tool/lung-protective; tests/lung-protective.test.ts (4); Chromium 160 cm F 6 mL/kg 25/10 -> 52.4 kg, 314 mL, 15 cm H2O, 21 mL/cm H2O | K10 K10. Sources ARDS Network NEJM 2000 (PMID 10793162), Amato NEJM 2015 (PMID 25693014, abstract via PubMed), M&M 7e ch 57-58; no driving-pressure threshold shown (the paper sets none) |
| G-17 MAP, SVR, PVR, cardiac index | done | commit c4b117a; tests/perfusion.test.ts hemodynamic fixture (MAP 93.33, CI 2.5, SVR 1413.3, PVR 112); /tool/hemodynamics in Playwright | Tool from the refurbishment; sources M&M 7e ch 5 and 20 (G-01); Barash 9e Appendix 1 gives the same equations |
| G-18 Coronary and cerebral perfusion pressure | done | commit c4b117a; expo/utils/perfusion.ts; tests/perfusion.test.ts (2); Playwright /tool/cerebral-perfusion 75 mmHg (CVP > ICP), /tool/coronary-perfusion 58 mmHg; 0 page errors | M&M 7e ch 26 and ch 20 |
| G-19 QTc | done | commit 3057254; expo/utils/qtc.ts; /tool/qtc; tests/qtc.test.ts (4); render check 0 errors | 2026-12-01: Barash 9e appendix files `5042_` and `5048_` (ECG atlas) give QT findings per rhythm but no correction formula in their text. Next: Barash 9e ch 40 or M&M 7e ch 21 for Bazett and Fridericia, or a cardiology guideline via PubMed Vandenberk et al., JAHA 2016 (PMC4937268) full text; textbooks searched have no formula (Stoelting 6e ch 21, Ehrenwerth ch 13, M&M 7e ch 5, Barash ECG atlas) |
| G-20 Corrected sodium and calcium | done | commit e583180; expo/utils/electrolytes.ts; tests/electrolytes.test.ts; Playwright 130/600/100 -> 138 mEq/L; 7.6/2/4 -> 9.2 to 9.6 mg/dL | M&M 7e ch 35 and ch 49; reference glucose and albumin entered by the user |
| G-21 Acid–base worksheet | done | commit 2572aac; expo/utils/acidBase.ts and features/AcidBase.tsx (refurbishment); tests/refurbishment.test.ts ABG tests (5, hand-calculated); sources acid-base, figge, mm7-ch50 | K23; refurb worksheet kept Kept as built; M&M 7e ch 50 confirms the albumin correction |
| G-22 Age-adjusted MAC | done | commit e583180; expo/utils/anesthesiaMachine.ts; tests/anesthesia-machine.test.ts; Playwright 2.0 at 40 -> 1.5615 at 80 | K34 M&M 7e ch 8 (6% per decade, compounded); reference age entered by the user |
| G-23 Oxygen cylinder time | done | commit e583180; expo/utils/anesthesiaMachine.ts; tests/anesthesia-machine.test.ts (M&M worked example 330 L, 110 min); Playwright same | K61 M&M 7e ch 2 and Table 2-1; capacity and full pressure from the label |
| G-24 Burn fluid arithmetic | done | commit 3a5b7f5; expo/utils/burns.ts; tests/burns.test.ts (3); Playwright 70 kg 40% Parkland -> 11200 mL, 5600 mL, adult urine target | Parkland and modified Brooke M&M 7e ch 39 |
| G-25 RCRI | done | commit 2d28c59; expo/utils/riskScores.ts; tests/risk-scores.test.ts; Playwright 2 factors -> 4% / 7% | K20 Lee et al., Circulation 1999 (doi 10.1161/01.cir.100.10.1043, PubMed abstract); M&M 7e ch 21 |
| G-26 STOP-Bang | done | commit b1087e7; /tool/stop-bang; tests/stop-bang.test.ts (3); Playwright: unanswered -> 'Select male sex.', then 3 of 8 high (STOP 2 + BMI) | K20; unanswered never counts as no (refurb rule) Source stop (Chung et al., Chest 2016, doi 10.1378/chest.15-0903, abstract read via PubMed); unanswered never counts as no |
| G-27 Apfel and PONV prophylaxis level | done | commit 2d28c59; expo/utils/riskScores.ts apfel; tests/risk-scores.test.ts; Playwright 3 factors -> about 60%, three to four agents | K25; Fifth consensus 2025 M&M 7e Fig 17-2; Barash 9e ch 23 (society guidelines). Fifth consensus re-check is G-27a |
| G-27a Re-check the PONV prophylaxis level against the Fifth consensus (2025) | done | commit 711d9c3; expo/utils/riskScores.ts apfel; tests/risk-scores.test.ts | D-19 (2026-12-03): G-27 uses Barash 9e ch 23 (2024), which cites the earlier society guidelines; the Fifth consensus is not in the studio library; read it in the research environment and log any change in Corrections 2026-12-01: blocked on network access (GAS2-24): www.cdc.gov, doi.org, journals.lww.com, NCBI E-utilities and PMC are refused here; the PubMed connector has no abstract for the Fifth consensus (Gan et al., Anesth Analg 2026;143:497–513, PMID 41237407, doi 10.1213/ANE.0000000000007816) 2026-12-01 (23rd): unblocked by D-37/D-38; Fifth consensus full report in the Drive Fifth consensus read (Drive PDF, D-38): category low/medium/high; two interventions at any risk; Corrections rows |
| G-28 ARISCAT | todo |  | K20. 2026-12-01 (23rd): point weights not in Barash 9e ch 23 or Miller's Basics 8e ch 13; the PubMed abstract (PMID 21045639) lists the seven factors without weights; journals.lww.com answers 403 and pubs.asahq.org is refused by this environment's proxy. Next: M&M 7e ch 18, or add pubs.asahq.org to the research environment |
| G-28b PERISCOPE postoperative respiratory failure score | done | commit 7f51b59; expo/utils/riskScores.ts periscope; /tool/periscope; tests/preop-scores.test.ts; Playwright 39 points -> high 18.8% | D-19 (2026-12-01, 23rd): Miller's Basics 8e Table 13.10 (Canet et al., Eur J Anaesthesiol 2015;32:458–470) gives the points and the three risk bands; the book presents it instead of ARISCAT Miller's Basics 8e Table 13.10 (rendered page checked) |
| G-29 Functional capacity (DASI to METs) | done | commit 7f51b59; expo/utils/riskScores.ts dasi; /tool/dasi; tests/preop-scores.test.ts; Playwright 42.7 -> above 34, at least 4 METs | K20; link to the planned METs app (K-07) Miller's Basics 8e Table 13.4; Barash 9e Table 23-8 for METs bands; VO2 equation (Hlatky) not shown, source text not in hand; K-07 METs app link still open |
| G-30 Fresh gas flow and carbon footprint | done | commit 0e45686; expo/utils/freshGas.ts; /tool/fresh-gas; tests/fresh-gas.test.ts (6); render check 0 errors; Playwright desflurane 2 L/min x 3 h -> 1134 miles, 454 kg CO2e | K60 Miller's Basics 8e ch 49 Table 49.2 (rendered page checked) and Box 49.1 |
| G-31 Shared calculator package with lag-anesthesia-subi | blocked |  | studio-hq HQ-02 (D2 shared clinical content) |
| G-32 v1 formulas as pure tested functions | done | commit 9a6c7f2; utils/calculatorsV1.ts, content/appstore/calculators.v1.ts; tests/calculators-v1.test.ts (10); web-build text of 113 v1 screen states identical before and after (md5 f516d90b4c2e5d469750d936e758bb79) | Every v1 calculator and pediatric formula moved to utils with hand-checked fixtures; screens call them Calculators, airway and MH dantrolene card; pediatric was B-35. Found while proving: v1 drip arithmetic errors for vasopressin and nicardipine (row G-32a) |
| G-32a Correct the v1 drip arithmetic for vasopressin (units) and nicardipine (not weight-based) | done | commit 47a0c59; utils/calculatorsV1.ts dripV1; tests/calculators-v1.test.ts 'drip tab corrections (G-32a)'; web-build text diff of 113 v1 states: only vasopressin and nicardipine lines differ | D-19 (2026-12-01): found while proving G-32. v1 showed 0.0 mL/hr for vasopressin 0.02 units/min (20 units in 250 mL; correct 15.0 mL/hr), labelled the mix "20 mg" and "80 mcg/mL", and showed nicardipine mg/hr × weight as "mcg/min (weight)". Arithmetic only; presets unchanged; logged in Corrections; TESTFLIGHT-REVIEW item 20 Arithmetic only; 2 Corrections rows; TESTFLIGHT-REVIEW item 20 |
| G-33 Pediatric ETT, depth, LMA, blade and doses as tested functions | done | commit c396b71; utils/pediatricV1.ts (B-35); tests/pediatric-v1.test.ts (regression) and tests/pediatric-textbook.test.ts (4, M&M 7e ch 42) | v1 formulas kept; fixtures from M&M 7e ch 42 / Barash 9e ch 43. Part done 30 Nov 2026 (B-35): `utils/pediatricV1.ts` with v1 regression fixtures (`tests/pediatric-v1.test.ts`); textbook fixtures still to add All within the book except LMA at 5-9 kg and blade at 1-2 y (documented; TestFlight item 3; v1 unchanged) |
| G-34 Opioid equianalgesic conversion | done | commit 6e4830c; expo/utils/opioids.ts; /tool/opioid-convert; tests/opioids.test.ts (11); render check 0 errors; Playwright 25 mcg/h patch -> 60 MME/day -> hydromorphone oral 12-16 mg/day, 6-8 after 50% | v1 data exists but was not rendered; build with incomplete cross-tolerance reduction shown. 2026-12-01: v1 factors now in `content/appstore/calculators.v1.ts` and `opioidV1` (G-32). Sources read: M&M 7e Table 47–12 (oral opioids) gives a "relative potency" column (codeine 20, oxycodone 3, methadone 1) that is not an equianalgesic ratio, so not usable; Barash 9e ch 55 gives the cross-tolerance rule (new opioid at less than 50% of the calculated equianalgesic dose) but no table. Next source: CDC Clinical Practice Guideline 2022 (MMWR Recomm Rep 71(3), PMID 36327391, PMC9639433, doi 10.15585/mmwr.rr7103a1) MME conversion table; cdc.gov and eutils.ncbi.nlm.nih.gov were refused by this environment's proxy, so read it in the research environment. v1 codeine (6.67 per 1 mg IV morphine) and tramadol (10) look high against commonly published factors; check them against that table before showing any conversion 2026-12-01: blocked on network access (GAS2-24): www.cdc.gov, doi.org, journals.lww.com, NCBI E-utilities and PMC are refused here; the PubMed connector has no abstract for the Fifth consensus (Gan et al., Anesth Analg 2026;143:497–513, PMID 41237407, doi 10.1213/ANE.0000000000007816) 2026-12-01 (23rd): unblocked by D-37; CDC 2022 Table read from PMC9639433 (www.cdc.gov answers 403 from Akamai) Barash 9e Table 55-12 found in file 4668_ p2 (an earlier run read only 4641_); CDC table read from PMC9639433. v1 factors (unrendered) differ from both for oxycodone, oral hydromorphone, hydrocodone, codeine, tramadol; left verbatim, not used |
| G-35 Dantrolene vials and reconstitution | done | commit 9233d51; utils/calculations.ts dantroleneBolus used in app/(tabs)/or/crisis/[protocolId].tsx; tests/calculations.test.ts (both formulations); sources mh, mm7-ch52 | Both formulations (20 mg/60 mL and 250 mg/5 mL) Both formulations: 20 mg/60 mL and 250 mg/5 mL (M&M 7e ch 52, Table 52-5; MHAUS) |
| G-36 Vasoactive drip builder upgrades | done | commit f63ce38; expo/utils/drip.ts; /tool/drip; tests/drip.test.ts (7, every preset round-trips); Chromium vasopressin 0.04 units/min in 20 units/100 mL -> 12 mL/h, 0 page errors | All v1 presets; concentration choice; mL/h both ways All 8 v1 presets; v1 standard mix or own bag; mL/h both ways; no limits (D-14) |
| G-37 Creatinine clearance (Cockcroft-Gault) | done | commit 37ad5a9; utils/electrolytes.ts cockcroftGault; tests/g37-g41.test.ts; Playwright 80 y, 60 kg, Cr 1.2 -> 41.67 mL/min | Weight basis shown M&M 7e ch 31; weight basis shown (lean body weight) |
| G-38 Pediatric maintenance and deficit fluids | done | commit 37ad5a9; utils/blood.ts maintenanceAnyWeight/fastingDeficit; tests/g37-g41.test.ts (M&M 880 mL example); Playwright 15 kg, 6 h -> 50 mL/h, 300 mL | M&M 7e ch 51; no staged replacement (G-07 rule) |
| G-39 Massive transfusion and TEG/ROTEM interpretation helper | done | commit e3ef748; expo/utils/transfusion.ts; /tool/mtp-tally; library massive-transfusion; tests/transfusion.test.ts (6); render check 0 errors | Vargo parity Barash 9e ch 17 and M&M 7e ch 51 read; numeric TEG/ROTEM interpretation split to G-39a (no thresholds in either book) |
| G-39a Numeric TEG/ROTEM interpretation by device and activator | todo |  | D-19 (2026-12-01, 23rd): Barash 9e ch 17 and M&M 7e ch 51 name the parameters and what they reflect but give no thresholds; thresholds depend on the device and activator (kaolin TEG, rapid TEG, EXTEM, INTEM, FIBTEM). Needs a published algorithm with numbers (for example a trauma or cardiac viscoelastic guideline) |
| G-40 Neuraxial dosing helpers (spinal by height, epidural test dose, labor epidural infusion) | done | commit 7dd66f1; utils/neuraxial.ts; /tool/labor-epidural, /tool/neuraxial-dose, library ob-neuraxial; tests/neuraxial.test.ts (5); render check 0 errors | Chestnut 6e, M&M 45 Chestnut 6e ch 23 and 26, M&M 7e ch 45. Spinal by height not built: Chestnut 6e ch 26 found height did not affect spread for 12-15 mg hyperbaric bupivacaine (stated in the topic instead) |
| G-41 Nerve block volume planner | done | commit 37ad5a9; utils/localAnesthetic.ts blockPlan; tests/g37-g41.test.ts; Playwright lidocaine 1% 20 mL + bupivacaine 0.25% 30 mL at 70 kg -> 66.7% + 42.9% = 109.5% | Total volume across blocks against the LA maximum M&M 7e ch 16 (additive); maxima from G-12 |

### Phase H. Regional anesthesia atlas

| Item | Status | Evidence | Notes |
|---|---|---|---|
| H-01 Block priority by CA-1/CA-2 frequency | todo |  | Rank from ACGME categories (PNB 40, epidural 40, spinal 40) and program block mix; cite |
| H-02 Image licence policy and credits page | done | commit d4c411f; ops/design/IMAGE-POLICY.md; expo/content/imageCredits.ts; tests/image-licences.test.ts (3); About screen Image credits section, render check 0 errors | CC BY, CC BY-SA, public domain or original only; no NYSORA, textbook or other copyrighted images No images shipped yet; every later H image must pass the test |
| H-03 Image sourcing and licence records | todo |  | One record per image: source URL, licence, author, changes |
| H-04 Labelled and unlabelled image toggle | todo |  | Slide or toggle; VoiceOver describes the structures |
| H-05 LA choice and volume with a weight-based maximum check | done | commit 0aad2cc; content/regional.ts BLOCK_SAFETY_LINKS; tests/regional.test.ts; Playwright /library/block-tap lists the planner and maximum | D-14; uses G-12 absolute caps; links to LAST Uses the G-41 planner and G-12 caps; no new arithmetic |
| H-06 LAST management card | done | commit 0aad2cc; every block links the v1 LAST crisis protocol (tests/regional.test.ts); Playwright shows it under Related resources | Reference only (REGULATORY: crisis screens give no patient-specific directive) The card is the v1 protocol, unchanged (D-12); its content is checked in V-crisis LAST |
| H-07 Interscalene | done | commit 47c3af8; expo/content/regional.ts; /library/block-interscalene; tests/regional.test.ts; render check 0 errors | Indications, anatomy, image, probe, position, needle, LA, complications, tips Text from M&M 7e ch 46; images to follow under H-02/H-31; Hadzic check is H-22 |
| H-08 Supraclavicular | done | commit 47c3af8; expo/content/regional.ts; /library/block-supraclavicular; tests/regional.test.ts; render check 0 errors | Text from M&M 7e ch 46; images to follow under H-02/H-31; Hadzic check is H-22 |
| H-09 Infraclavicular | done | commit 408b11e; /library/block-infraclavicular; tests/regional.test.ts; render check 0 errors | M&M 7e ch 46 |
| H-10 Axillary | done | commit 408b11e; /library/block-axillary; tests/regional.test.ts; render check 0 errors | M&M 7e ch 46 |
| H-11 Femoral | done | commit d273ce0; /library/block-femoral; tests/regional.test.ts; render check 0 errors | M&M 7e ch 46 (file 1640_) |
| H-12 Adductor canal | done | commit d273ce0; /library/block-adductor-canal; tests/regional.test.ts; render check 0 errors | M&M 7e ch 46 (file 1640_) |
| H-13 Popliteal sciatic | done | commit d273ce0; /library/block-popliteal-sciatic; tests/regional.test.ts; render check 0 errors | M&M 7e ch 46 (file 1640_) |
| H-14 Erector spinae plane | done | commit 51293f4; /library/block-erector-spinae; tests/regional.test.ts; render check 0 errors | M&M 7e ch 46 (file 1676_) |
| H-15 Transversus abdominis plane | done | commit 51293f4; /library/block-tap; tests/regional.test.ts; render check 0 errors | M&M 7e ch 46 (file 1676_) |
| H-16 Rectus sheath | done | commit 51293f4; /library/block-rectus-sheath; tests/regional.test.ts; render check 0 errors | M&M 7e ch 46 (file 1676_) |
| H-17 PECS and serratus anterior | done | commit 51293f4; /library/block-pecs-serratus; tests/regional.test.ts; render check 0 errors | M&M 7e ch 46 (file 1676_) |
| H-18 Quadratus lumborum | done | commit 51293f4; /library/block-quadratus-lumborum; tests/regional.test.ts; render check 0 errors | M&M 7e ch 46 (file 1676_) |
| H-19 iPACK | done | commit 6dcc5fc; /library/block-ipack; tests/regional.test.ts; render check 0 errors | D'Souza et al., Local Reg Anesth 2021 (PMC8126972); not in the studio books |
| H-20 Neuraxial: spinal, epidural, CSE anatomy and landmarks | done | commit 63235f8; /library/neuraxial-anatomy; tests/regional.test.ts; render check 0 errors | M&M 7e ch 45 (file 1513_) |
| H-21 Ultrasound physics primer | done | commit 172a679; /library/ultrasound-basics; tests/regional.test.ts; render check 0 errors | K63 M&M 7e ch 46; Barash 9e ch 36 |
| H-22 Content check against Hadzic per block | done | commit b5cacc0; ops/design/REGIONAL-CHECK-HADZIC.md; TESTFLIGHT-REVIEW item 40 | Check only; never reuse its questions 16 of 20 pages checked (paravertebral, ESP, PENG, iPACK not in the Hadzic files); 4 differences and 1 caution go to an attending; no page changed |
| H-23 Suprainguinal fascia iliaca | done | commit d273ce0; /library/block-fascia-iliaca; tests/regional.test.ts; render check 0 errors | Regional Anesthesia Reference block list M&M 7e ch 46 (file 1640_) |
| H-24 PENG | done | commit 6dcc5fc; /library/block-peng; tests/regional.test.ts; render check 0 errors | Missing from Regional Anesthesia Reference per its reviews. 2026-12-02 (25th): M&M 7e ch 46 describes it only as a concept (articular branches of femoral and obturator nerves, motor-sparing, case-series evidence) with no technique or volume; needs Barash 9e ch 36 or a trial paper via the PubMed connector Di Pietro et al., Anaesthesia 2025 (PMC12614414); not in the studio books |
| H-25 Paravertebral | done | commit 51293f4; /library/block-paravertebral; tests/regional.test.ts; render check 0 errors | M&M 7e ch 46 (file 1676_) |
| H-26 Ankle block | done | commit 72fca10; /library/block-ankle; tests/regional.test.ts; render check 0 errors | M&M 7e ch 46 (file 1676_) |
| H-27 Superficial cervical plexus | done | commit 72fca10; /library/block-cervical-plexus; tests/regional.test.ts; render check 0 errors | M&M 7e ch 46 (file 1676_); page covers superficial and deep |
| H-28 Innervation maps: cutaneous, motor and bone, combinable | todo |  | AnSo parity: combine and compare blocks to choose one |
| H-29 Left/right image flip | todo |  | AnSo parity |
| H-30 Ergonomics: patient, screen and operator positions | todo |  | Original illustrations |
| H-31 Several example images per block | todo |  | Anatomy varies; openly licensed or original only (D-10) |
| H-32 Perioperative ultrasound: airway, gastric antrum, vascular access, spine, lung, focused cardiac | todo |  | AnSo parity |
| H-33 Block selection by surgery | done | commit 75f1115; content/blockSelection.ts; /tool/block-by-surgery; tests/block-selection.test.ts (3); Playwright foot or ankle -> 3 blocks | Links Jaffe procedure (Phase M) to suitable blocks Restates sourced indications; Phase M will link Jaffe procedures to it |
| H-34 Block note and timeout checklist | done | commit 4405ce3; app/(tabs)/or/block-checklist.tsx; content/blockChecklist.ts; tests/block-checklist.test.ts (5); Playwright ropivacaine 0.5% 25 mL -> 125 mg, 2 of 13 confirmed | Side marking, consent, monitors, LA dose, LAST kit Barash 9e ch 36 and M&M 7e ch 46; no storage, no patient fields (D-07) |
| H-35 Original image production pipeline | todo |  | How Gas makes its own labelled ultrasound and positioning images (owner-supplied scans with consent, or commissioned illustration); licence record per image |

### Phase I. Program director side

| Item | Status | Evidence | Notes |
|---|---|---|---|
| I-01 Program director pain ranking | todo |  | Rank CCC/milestone prep, case-mix heatmaps, rotation balancing, education requests, assignment; evidence per item |
| I-02 Web dashboard stack | todo |  | Next.js on the chosen backend, or Expo web; decide in the row |
| I-03 Program staff sign-in and roles | todo |  | PD, APD, coordinator; second factor |
| I-04 Resident to program linking | todo |  | Program code; resident sees what the program sees |
| I-05 Class grid against minimums and pace | todo |  | From the de-identified copy (D-04) |
| I-06 Resident detail | todo |  |  |
| I-07 Gaps and suggested case types | todo |  |  |
| I-08 OR board photo to rooms and cases | todo |  | On-device OCR and de-identification (THREAT-MODEL T16); golden set of synthetic board photos |
| I-09 Constraint model | todo |  | Call, post-call, rotation, attending pairing |
| I-10 Placement proposal with reasons | todo |  | Closes minimum gaps; shows why each placement |
| I-11 PD approves and exports | todo |  | A person applies every change |
| I-12 CCC and milestone preparation packet | todo |  |  |
| I-13 Case-mix heatmaps | todo |  |  |
| I-14 Rotation balancing | todo |  |  |
| I-15 Education requests from residents | todo |  |  |
| I-16 Chase list and one-reminder rule | todo |  |  |
| I-17 Small-cell suppression tests | todo |  | Aggregates under 3 suppressed |
| I-18 Audit trail | todo |  |  |
| I-19 Assistant connection evaluation | todo |  | Propose-only tools, as Capnolog does; decide whether to build |
| I-20 Program onboarding guide | todo |  |  |

### Phase J. Knowledge features from textbook mining

| Item | Status | Evidence | Notes |
|---|---|---|---|
| J-K15 Malignant hyperthermia reference with dantrolene formulation arithmeti | todo |  | ICE 7.7; 2 chapter rows in FEATURE-MINING; reference only, no time-critical directive (GAS2-10) |
| J-K07 Daily machine checkout checklist | todo |  | ICE 7.0; 4 chapter rows in FEATURE-MINING |
| J-K30 Airway plan | todo |  | ICE 7.0; 9 chapter rows in FEATURE-MINING |
| J-K31 Positioning injury checklist by position | todo |  | ICE 7.0; 2 chapter rows in FEATURE-MINING |
| J-K32 OR fire risk assessment and prevention checklist | todo |  | ICE 7.0; 2 chapter rows in FEATURE-MINING |
| J-K33 Neuromuscular monitoring and reversal guide | todo |  | ICE 7.0; 7 chapter rows in FEATURE-MINING |
| J-K01 Procedure primer for each surgical procedure | todo |  | ICE 6.7; 72 chapter rows in FEATURE-MINING; Jaffe 6e, one primer per procedure group, original words |
| J-K02 Comorbidity card per disease | todo |  | ICE 6.7; 12 chapter rows in FEATURE-MINING |
| J-K05 Crisis card for this event | todo |  | ICE 6.7; 78 chapter rows in FEATURE-MINING; Stanford Emergency Manual linked, not reproduced; sub-I simulator scenarios linked |
| J-K08 Obstetric pathway | todo |  | ICE 6.7; 47 chapter rows in FEATURE-MINING |
| J-K11 Lung-protective and one-lung ventilation helper | todo |  | ICE 6.7; 4 chapter rows in FEATURE-MINING |
| J-K26 PACU card | todo |  | ICE 6.7; 3 chapter rows in FEATURE-MINING |
| J-K35 Drug library card | todo |  | ICE 6.7; 20 chapter rows in FEATURE-MINING |
| J-K37 Cardiac surgery pathway | todo |  | ICE 6.7; 6 chapter rows in FEATURE-MINING |
| J-K38 Thoracic pathway | todo |  | ICE 6.7; 3 chapter rows in FEATURE-MINING |
| J-K42 Trauma and burns | todo |  | ICE 6.7; 3 chapter rows in FEATURE-MINING |
| J-K43 Endocrine perioperative card | todo |  | ICE 6.7; 8 chapter rows in FEATURE-MINING |
| J-K04 Context-sensitive half-time explorer | todo |  | ICE 6.3; 6 chapter rows in FEATURE-MINING |
| J-K09 Neuroanesthesia pathway | todo |  | ICE 6.3; 21 chapter rows in FEATURE-MINING |
| J-K17 Monitoring waveform atlas | todo |  | ICE 6.3; 18 chapter rows in FEATURE-MINING |
| J-K24 Electrolyte disorder cards | todo |  | ICE 6.3; 2 chapter rows in FEATURE-MINING |
| J-K40 Non-operating-room anesthesia guide | todo |  | ICE 6.3; 9 chapter rows in FEATURE-MINING |
| J-K41 Ambulatory and office-based card | todo |  | ICE 6.3; 4 chapter rows in FEATURE-MINING |
| J-K51 Antibiotic prophylaxis by procedure | todo |  | ICE 6.3; 4 chapter rows in FEATURE-MINING |
| J-K52 Temperature management card | todo |  | ICE 6.3; 2 chapter rows in FEATURE-MINING |
| J-K54 Equipment fault finder | todo |  | ICE 6.3; 19 chapter rows in FEATURE-MINING |
| J-K60 Fresh gas flow and carbon footprint calculator | todo |  | ICE 6.3; 3 chapter rows in FEATURE-MINING |
| J-K06 ACLS / PALS / neonatal flow viewer | todo |  | ICE 6.0; 26 chapter rows in FEATURE-MINING; AHA figures need a licence |
| J-K28 Older-patient card | todo |  | ICE 6.0; 4 chapter rows in FEATURE-MINING |
| J-K44 Renal and hepatic disease cards with drug cautions | todo |  | ICE 6.0; 8 chapter rows in FEATURE-MINING |
| J-K53 Pediatric crisis cards | todo |  | ICE 6.0; 9 chapter rows in FEATURE-MINING; reference only, no time-critical directive (GAS2-10) |
| J-NEURAXIAL Neuraxial and antithrombotic timing guide | todo |  | Owner request 29 Nov 2026: comprehensive guide by agent (hold, restart, catheter removal, labs, renal adjustment, deep blocks) from ASRA 5th ed. (2025), with the v1 table kept; Chestnut 6e for obstetric context |
| J-FEEDBACK In-app feedback button | todo |  | Sends a note (no PHI) to ops/FEEDBACK.md triage via the backend; D-19 loop |

### Phase M. Case setup reference (Jaffe first)

| Item | Status | Evidence | Notes |
|---|---|---|---|
| M-01 Case setup reference: structure and template | done | commit 33ddcf9; expo/content/caseSetups.ts; /library/setup-lap-chole; tests/case-setups.test.ts (3); render check 0 errors | Per case: room setup, monitors, lines, airway, drugs drawn up, positioning, special equipment, anesthetic options, key concerns, postop; Jaffe 6e first, then M&M, Barash, Miller Basics, subspecialty books and current guidelines (D-18) Template proven on Jaffe 7.7 laparoscopic cholecystectomy |
| M-02 Room setup by case type (general, cardiac, neuro, OB, peds, thoracic, vascular, trauma, NORA) | todo |  | MS MAIDS per case type |
| M-03 Cheat sheets | todo |  | Vargo parity; one per topic, sourced |
| M-04 CABG and cardiac setup step by step | todo |  | Setup to separation from bypass (Vargo parity); Barash 9e ch 39, M&M ch 22 |
| M-05 Link setups to paste-to-plan, procedure primers and blocks | todo |  | E-19, H-33 |
| M-J1.1 Setups: Jaffe 1.1 Intracranial Neurosurgery | done | commits 1fc5a4e, 1f020ec, f9d2a05; expo/content/caseSetups.ts: 16 setups (aneurysm, giant aneurysm, embolectomy, AVM, EC-IC, tumor, awake, skull tumor, trauma, MVD, CSF leak, odontoid, transsphenoidal, shunt/ETV, Chiari, stereotactic); 3 M-J1.1 tests in tests/case-setups.test.ts; render-check errors 0 | One setup per procedure in the section; original words; cite Jaffe 6e section and guidelines 2026-12-03 (35th): aneurysm, giant aneurysm, embolectomy, AVM, EC-IC done; remaining: tumor and awake craniotomy, skull tumor, trauma, MVD, CSF leak, transoral odontoid, transsphenoidal, shunts, Chiari, stereotactic (files 1_ from line 3976 and 180_ to line 473) Misprinted doses left out (see TestFlight item 59) |
| M-J1.2 Setups: Jaffe 1.2 Functional Neurosurgery | done | commit 7ff3dd6; expo/content/caseSetups.ts (6 setups, jaffeSection "1.2"); test "M-J1.2 functional neurosurgery setups carry Jaffe's key facts" | One setup per procedure in the section; original words; cite Jaffe 6e section and guidelines DBS/MRgFUS/LITT, SCS/intrathecal pump/motor cortex, VNS, epilepsy, spasticity, trigeminal percutaneous; misprinted remifentanil 0.05-2 mcg/kg/min not copied (TestFlight item 60) |
| M-J1.3 Setups: Jaffe 1.3 Spinal Neurosurgery | done | commits ef4f8c4, e974903; expo/content/caseSetups.ts (11 setups, jaffeSection "1.3"); tests "M-J1.3 cervical spine setups…" and "M-J1.3 thoracic and lumbar spine setups…" | One setup per procedure in the section; original words; cite Jaffe 6e section and guidelines Cervical (odontoid screw, posterior C1-C2, ACDF, posterior cervical, cervicothoracic) from file 180_; thoracic and lumbar (6) from file 300_; jaffe6-1.3 widened; Jaffe internal conflicts (deliberate hypotension, dexamethasone in fusion) in TestFlight item 61 |
| M-J1.4 Setups: Jaffe 1.4 Carotid Endarterectomy | done | commit 4bfbb82; expo/content/caseSetups.ts (setup-carotid-endarterectomy); test "M-J1.4 carotid endarterectomy setup carries Jaffe's key facts" | One setup per procedure in the section; original words; cite Jaffe 6e section and guidelines One procedure in the section; heparin misprint (100 mg/kg) not copied (TestFlight item 62) |
| M-J2.0 Setups: Jaffe 2.0 Ophthalmic Surgery | todo |  | One setup per procedure in the section; original words; cite Jaffe 6e section and guidelines |
| M-J3.0 Setups: Jaffe 3.0 Otolaryngology — Head and Neck Surgery | todo |  | One setup per procedure in the section; original words; cite Jaffe 6e section and guidelines |
| M-J4.0 Setups: Jaffe 4.0 Dental Surgery | todo |  | One setup per procedure in the section; original words; cite Jaffe 6e section and guidelines |
| M-J5.0 Setups: Jaffe 5.0 Thoracic Surgery | todo |  | One setup per procedure in the section; original words; cite Jaffe 6e section and guidelines |
| M-J6.1 Setups: Jaffe 6.1 Cardiac Surgery | todo |  | One setup per procedure in the section; original words; cite Jaffe 6e section and guidelines |
| M-J6.2 Setups: Jaffe 6.2 Minimally Invasive Cardiac Surgery | todo |  | One setup per procedure in the section; original words; cite Jaffe 6e section and guidelines |
| M-J6.3 Setups: Jaffe 6.3 Vascular Surgery | todo |  | One setup per procedure in the section; original words; cite Jaffe 6e section and guidelines |
| M-J6.4 Setups: Jaffe 6.4 Heart/Lung Transplantation | todo |  | One setup per procedure in the section; original words; cite Jaffe 6e section and guidelines |
| M-J7.1 Setups: Jaffe 7.1 Esophageal Surgery | done | commit 826c1a8; expo/content/caseSetups.ts: 6 setups (setup-esophagostomy, setup-esophageal-diverticulum, setup-esophageal-perforation, setup-esophagomyotomy, setup-open-fundoplication, setup-esophagectomy); test "M-J7.1 esophageal setups carry Jaffe's key facts"; render-check 6 pages errors 0 | One setup per procedure in the section; original words; cite Jaffe 6e section and guidelines Three Jaffe summary tables are images (no time or EBL); TestFlight item 58 |
| M-J7.2 Setups: Jaffe 7.2 Stomach Surgery | done | commit c54b42d; expo/content/caseSetups.ts: 4 setups (setup-gastrectomy, setup-perforated-ulcer-open, setup-open-bariatric, setup-gastrostomy); test "M-J7.2 stomach setups carry Jaffe's key facts"; render-check 4 pages errors 0 | One setup per procedure in the section; original words; cite Jaffe 6e section and guidelines Gastrostomy also cites Jaffe 7.3 ostomy section; TestFlight item 55 |
| M-J7.3 Setups: Jaffe 7.3 Intestinal Surgery | done | commit 98b314e; expo/content/caseSetups.ts: 8 setups (setup-duodenotomy, setup-open-appendectomy, setup-meckel-diverticulum, setup-enterostomy, setup-continent-ileostomy, setup-small-bowel-resection, setup-enterolysis, setup-enteric-fistula); test "M-J7.3 intestinal setups carry Jaffe's key facts"; render-check 8 pages errors 0 | One setup per procedure in the section; original words; cite Jaffe 6e section and guidelines Duodenotomy also cites Jaffe 7.2; TestFlight item 54 |
| M-J7.4 Setups: Jaffe 7.4 Colorectal Surgery | done | commit 85c461e; expo/content/caseSetups.ts: 8 setups (setup-proctocolectomy, setup-colectomy, setup-stoma-closure, setup-rectal-prolapse, setup-transanal-excision, setup-anal-fistula, setup-hemorrhoidectomy, setup-fecal-incontinence); test "M-J7.4 colorectal setups carry Jaffe's key facts"; render-check 8 pages errors 0 | One setup per procedure in the section; original words; cite Jaffe 6e section and guidelines Laparoscopic colorectal physiology folded into setup-colectomy; TestFlight item 56 |
| M-J7.5 Setups: Jaffe 7.5 Hepatic Surgery | done | commit 4c6dc84; expo/content/caseSetups.ts setup-hepatic-resection, setup-hepatorrhaphy; test "M-J7.5 and M-J7.6 hepatic and biliary setups carry Jaffe's key facts"; render-check errors 0 | One setup per procedure in the section; original words; cite Jaffe 6e section and guidelines TestFlight item 57 |
| M-J7.6 Setups: Jaffe 7.6 Biliary Tract Surgery | done | commit 4c6dc84; expo/content/caseSetups.ts setup-open-cholecystectomy, setup-biliary-drainage, setup-bile-duct-tumor, setup-choledochal-cyst; test "M-J7.5 and M-J7.6 hepatic and biliary setups carry Jaffe's key facts"; render-check errors 0 | One setup per procedure in the section; original words; cite Jaffe 6e section and guidelines TestFlight item 57 |
| M-J7.7 Setups: Jaffe 7.7 Laparoscopic General Surgery | done | commit a89280b; expo/content/caseSetups.ts: 10 setups (lap chole, appendectomy, fundoplication, Heller, inguinal hernia, splenectomy, bowel resection, perforated ulcer, bariatric, adrenalectomy); tests/case-setups.test.ts (11); each rendered, 0 errors | One setup per procedure in the section; original words; cite Jaffe 6e section and guidelines 2026-12-02 (27th): laparoscopic cholecystectomy done as the M-01 example (setup-lap-chole) laparoscopic appendectomy, fundoplication, Heller myotomy (28th) and inguinal hernia repair (28th) done; splenectomy and bowel resection done (28th); perforated ulcer repair done (28th); remaining 7.7 procedures: adrenalectomy (p 96; its induction, maintenance and emergence refer to the open adrenalectomy and pheochromocytoma sections, read those first), bariatric surgery (p 120, continues in file 1258_) Every procedure in Jaffe 6e 7.7; adrenalectomy also cites 7.11 |
| M-J7.8 Setups: Jaffe 7.8 Pancreatic Surgery | done | commit 608490d; expo/content/caseSetups.ts setup-pancreatitis-drainage, setup-pseudocyst-drainage, setup-puestow, setup-pancreatectomy, setup-whipple; test "M-J7.8 pancreatic setups carry Jaffe's key facts"; render-check 5 pages errors 0 | One setup per procedure in the section; original words; cite Jaffe 6e section and guidelines Jaffe 7.8 misprints (urine output mL/kg/min, lidocaine mg/kg/min) not copied; TestFlight item 50 |
| M-J7.9 Setups: Jaffe 7.9 Peritoneal Surgery | done | commit 690d05b; expo/content/caseSetups.ts setup-laparotomy, setup-splenectomy, setup-retroperitoneal-tumor, setup-subphrenic-abscess, setup-inguinal-hernia, setup-femoral-hernia, setup-incisional-hernia, setup-dehiscence; test "M-J7.9 peritoneal and hernia setups carry Jaffe's key facts"; render-check 8 pages errors 0 | One setup per procedure in the section; original words; cite Jaffe 6e section and guidelines Uses Jaffe 7.3 shared intestinal/peritoneal section for tumor and abscess; TestFlight item 51 |
| M-J7.10 Setups: Jaffe 7.10 Breast Surgery | done | commit f856746; expo/content/caseSetups.ts: breast biopsy/lumpectomy, sentinel node and axillary surgery, mastectomy with or without reconstruction; tests/case-setups.test.ts (14); rendered, 0 errors | One setup per procedure in the section; original words; cite Jaffe 6e section and guidelines Every procedure in Jaffe 6e 7.10 |
| M-J7.11 Setups: Jaffe 7.11 Endocrine Surgery | done | commit 05bda8d; expo/content/caseSetups.ts: thyroglossal duct cyst, thyroidectomy, parathyroidectomy, open adrenalectomy (laparoscopic adrenalectomy under M-J7.7); tests/case-setups.test.ts (13); rendered, 0 errors | One setup per procedure in the section; original words; cite Jaffe 6e section and guidelines 2026-12-03 (29th): thyroidectomy done (setup-thyroidectomy); remaining: thyroglossal duct cyst (file 1258_ p 112), parathyroidectomy (p 129), open adrenalectomy (pp 139 to 1400_ p 18; laparoscopic adrenalectomy already in setup-lap-adrenalectomy) Every procedure in Jaffe 6e 7.11 |
| M-J7.12 Setups: Jaffe 7.12 Liver/Kidney/Pancreas Transplantation | done | commit 42e08a8; expo/content/caseSetups.ts setup-kidney-transplant, setup-kidney-pancreas-transplant, setup-donor-nephrectomy, setup-graft-nephrectomy, setup-liver-transplant, setup-donor-hepatectomy, setup-organ-procurement; test "M-J7.12 transplant setups carry Jaffe's key facts"; render-check 7 pages errors 0 | One setup per procedure in the section; original words; cite Jaffe 6e section and guidelines Liver donor also cites Jaffe 7.5; misprinted values left out; TestFlight item 52 |
| M-J7.13 Setups: Jaffe 7.13 Trauma Surgery | done | commit 8b72034; expo/content/caseSetups.ts: 11 setups (setup-trauma-airway, setup-chest-tube, setup-ed-thoracotomy, setup-neck-trauma, setup-cardiac-trauma, setup-great-vessel-injury, setup-tracheobronchial-injury, setup-damage-control-laparotomy, setup-liver-spleen-trauma, setup-abdominal-vascular-trauma, setup-pediatric-trauma-access); test "M-J7.13 trauma setups carry Jaffe's key facts"; render-check 11 pages errors 0 | One setup per procedure in the section; original words; cite Jaffe 6e section and guidelines Section spans files 1400_ and 1528_; TestFlight item 53 |
| M-J8.1 Setups: Jaffe 8.1 Gynecologic Oncology | todo |  | One setup per procedure in the section; original words; cite Jaffe 6e section and guidelines |
| M-J8.2 Setups: Jaffe 8.2 Gynecology/Infertility Surgery | todo |  | One setup per procedure in the section; original words; cite Jaffe 6e section and guidelines |
| M-J8.3 Setups: Jaffe 8.3 Obstetric Surgery | todo |  | One setup per procedure in the section; original words; cite Jaffe 6e section and guidelines |
| M-J8.4 Setups: Jaffe 8.4 Laparoscopic Gynecologic Procedures | todo |  | One setup per procedure in the section; original words; cite Jaffe 6e section and guidelines |
| M-J9.0 Setups: Jaffe 9.0 Urology | todo |  | One setup per procedure in the section; original words; cite Jaffe 6e section and guidelines |
| M-J10.1 Setups: Jaffe 10.1 Hand Surgery | todo |  | One setup per procedure in the section; original words; cite Jaffe 6e section and guidelines |
| M-J10.2 Setups: Jaffe 10.2 Shoulder/Arm Surgery | todo |  | One setup per procedure in the section; original words; cite Jaffe 6e section and guidelines |
| M-J10.3 Setups: Jaffe 10.3 Spine Surgery | todo |  | One setup per procedure in the section; original words; cite Jaffe 6e section and guidelines |
| M-J10.4 Setups: Jaffe 10.4 Hip, Pelvis and Upper Leg Surgery | todo |  | One setup per procedure in the section; original words; cite Jaffe 6e section and guidelines |
| M-J10.5 Setups: Jaffe 10.5 Knee Surgery | todo |  | One setup per procedure in the section; original words; cite Jaffe 6e section and guidelines |
| M-J10.6 Setups: Jaffe 10.6 Lower Leg, Ankle and Foot | todo |  | One setup per procedure in the section; original words; cite Jaffe 6e section and guidelines |
| M-J11.1 Setups: Jaffe 11.1 Facial Cosmetic Surgery | todo |  | One setup per procedure in the section; original words; cite Jaffe 6e section and guidelines |
| M-J11.2 Setups: Jaffe 11.2 Nonfacial Aesthetic Surgery | todo |  | One setup per procedure in the section; original words; cite Jaffe 6e section and guidelines |
| M-J11.3 Setups: Jaffe 11.3 Craniofacial Surgery | todo |  | One setup per procedure in the section; original words; cite Jaffe 6e section and guidelines |
| M-J11.4 Setups: Jaffe 11.4 Functional Restoration | todo |  | One setup per procedure in the section; original words; cite Jaffe 6e section and guidelines |
| M-J11.5 Setups: Jaffe 11.5 Burn Surgery | todo |  | One setup per procedure in the section; original words; cite Jaffe 6e section and guidelines |
| M-J12.1 Setups: Jaffe 12.1 Pediatric Neurosurgery | todo |  | One setup per procedure in the section; original words; cite Jaffe 6e section and guidelines |
| M-J12.2 Setups: Jaffe 12.2 Pediatric Ophthalmic Surgery | todo |  | One setup per procedure in the section; original words; cite Jaffe 6e section and guidelines |
| M-J12.3 Setups: Jaffe 12.3 Pediatric Otolaryngology | todo |  | One setup per procedure in the section; original words; cite Jaffe 6e section and guidelines |
| M-J12.4 Setups: Jaffe 12.4 Pediatric Cardiovascular Surgery | todo |  | One setup per procedure in the section; original words; cite Jaffe 6e section and guidelines |
| M-J12.5 Setups: Jaffe 12.5 Pediatric General Surgery | todo |  | One setup per procedure in the section; original words; cite Jaffe 6e section and guidelines |
| M-J12.6 Setups: Jaffe 12.6 Pediatric Urology | todo |  | One setup per procedure in the section; original words; cite Jaffe 6e section and guidelines |
| M-J12.7 Setups: Jaffe 12.7 Pediatric Orthopedic Surgery | todo |  | One setup per procedure in the section; original words; cite Jaffe 6e section and guidelines |
| M-J12.8 Setups: Jaffe 12.8 Craniofacial Malformations | todo |  | One setup per procedure in the section; original words; cite Jaffe 6e section and guidelines |
| M-J12.9 Setups: Jaffe 12.9 Pediatric Transplantation | todo |  | One setup per procedure in the section; original words; cite Jaffe 6e section and guidelines |
| M-J13.1 Setups: Jaffe 13.1 Non-OR Procedures: Adult | todo |  | One setup per procedure in the section; original words; cite Jaffe 6e section and guidelines |
| M-J13.2 Setups: Jaffe 13.2 Non-OR Procedures: Pediatric | todo |  | One setup per procedure in the section; original words; cite Jaffe 6e section and guidelines |
| M-J14.0 Setups: Jaffe 14.0 Office-Based Anesthesia | todo |  | One setup per procedure in the section; original words; cite Jaffe 6e section and guidelines |
| M-J15.0 Setups: Jaffe 15.0 Emergency Procedures | todo |  | One setup per procedure in the section; original words; cite Jaffe 6e section and guidelines |

### Phase N. Guideline watch and content updates

| Item | Status | Evidence | Notes |
|---|---|---|---|
| N-01 Guideline registry | todo |  | Every guideline Gas cites: body, title, version, date, URL, which entries use it |
| N-02 Guideline-watch agent (development side) | todo |  | D-23; budget $100/month (D-21); pipeline in ADR-005 §6. Scheduled cloud task: checks each registry source (society pages, PubMed) for new versions; opens a ledger row and a draft change with old → new and the source; a person approves |
| N-03 Content versioning and change log per entry | todo |  | Every content change carries date, old, new, source |
| N-04 Over-the-air content updates | todo |  | Signed content bundles from the backend; app works offline with the last bundle |
| N-05 In-app "recently updated" badge and change view | todo |  | B-32; tap shows what changed, where and why |
| N-06 Update notifications | todo |  | Opt-in push for changes in the user's favorites |
| N-07 Monthly guideline review report | todo |  | Summary of what the agent found and what changed |
| N-08 Evidence-strength scale | todo |  | D-23, ADR-005 §7: Guideline, High, Moderate, Low; word, icon and colour together (never colour alone); contrast tested in light and dark |
| N-09 Evidence level on every entry and change | todo |  | Content schema field with its source; shown beside the citation |
| N-10 Agent budget cap and run accounting | todo |  | D-21: $100/month hard cap; tokens and dollars per run in the monthly report (N-07); stops and reports when reached |
| N-11 Watch sources: society registry and PubMed queries | todo |  | ADR-005 §6: society guideline pages and PubMed E-utilities searches for new guidelines, RCTs and meta-analyses |
| N-12 Triage and analysis pipeline | todo |  | ADR-005 §6: hash diff (no model) → Haiku 5.5 triage on the Batch API → Opus 5.5 analysis → draft change with old → new, source and evidence level |
| N-13 Major-guideline fast lane with one-tap approval | todo |  | D-23 and the agent note in DECISIONS: major-society changes arrive marked "apply"; a person approves before users see them |
| N-14 Feedback and usage watch | todo |  | D-23: monthly summary of in-app feedback and opt-in usage events, each finding a ledger row (with Phase R) |

### Phase V. Verification of v1 content against the textbooks

| Item | Status | Evidence | Notes |
|---|---|---|---|
| V-drug Propofol | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Etomidate | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Ketamine | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Midazolam | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Dexmedetomidine | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Lorazepam | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Fentanyl | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Sufentanil | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Remifentanil | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Morphine | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Hydromorphone | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Alfentanil | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Methadone | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Meperidine | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Succinylcholine | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections The v1 pediatric weight rule is kept (D-30) pending a pediatric anesthesiologist (GAS2-C2); the rest of the monograph is still to check |
| V-drug Rocuronium | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Cisatracurium | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Vecuronium | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Pancuronium | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Epinephrine | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Phenylephrine | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Ephedrine | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Vasopressin | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Norepinephrine | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Dobutamine | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Milrinone | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Labetalol | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Esmolol | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Hydralazine | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Nicardipine | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Clevidipine | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Nitroglycerin | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Sodium Nitroprusside | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Amiodarone | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Lidocaine (IV) | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Adenosine | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Atropine | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Metoprolol (IV) | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Neostigmine | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Sugammadex | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Flumazenil | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Naloxone | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Idarucizumab | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Sevoflurane | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Desflurane | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Isoflurane | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Nitrous Oxide | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Ondansetron | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Dexamethasone | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Metoclopramide | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Droperidol | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Scopolamine | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Promethazine | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Tranexamic Acid | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Protamine | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Desmopressin | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Calcium Chloride | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Sodium Bicarbonate | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Magnesium Sulfate | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Dantrolene | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Intralipid 20% | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Ketorolac | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Acetaminophen IV | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Gabapentin | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Ketamine (analgesic) | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Albuterol | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-drug Ipratropium | todo |  | Cross-check v1 dose, pediatric dose, onset, duration, mechanism, cautions against M&M 7e, Stoelting 6e, Barash 9e (and the label); add the citation; log any change in Corrections |
| V-calc Body weights and BMI | todo |  | Cross-check against the textbook chapter and current guideline; cite; log any change in Corrections |
| V-calc Maintenance fluids and deficit | todo |  | Cross-check against the textbook chapter and current guideline; cite; log any change in Corrections |
| V-calc EBV and allowable blood loss | todo |  | Cross-check against the textbook chapter and current guideline; cite; log any change in Corrections |
| V-calc Local anesthetic maximums | todo |  | Cross-check against the textbook chapter and current guideline; cite; log any change in Corrections |
| V-calc MAC and age adjustment | todo |  | Cross-check against the textbook chapter and current guideline; cite; log any change in Corrections |
| V-calc Apfel PONV | done | commit 711d9c3; expo/utils/calculatorsV1.ts ponvV1; tests/calculators-v1.test.ts "PONV tab" | Cross-check against the textbook chapter and current guideline; cite; log any change in Corrections Risks 10–80% match; level cut-offs and 0–2 factor text corrected (Corrections); high-risk text kept |
| V-calc Vasoactive drips | todo |  | Cross-check against the textbook chapter and current guideline; cite; log any change in Corrections |
| V-calc Antibiotic prophylaxis | todo |  | Cross-check against the textbook chapter and current guideline; cite; log any change in Corrections |
| V-calc Dantrolene arithmetic | todo |  | Cross-check against the textbook chapter and current guideline; cite; log any change in Corrections |
| V-calc Pediatric ETT size and depth | todo |  | Cross-check against the textbook chapter and current guideline; cite; log any change in Corrections |
| V-calc Pediatric LMA and blade | todo |  | Cross-check against the textbook chapter and current guideline; cite; log any change in Corrections |
| V-calc Pediatric drug doses | todo |  | Cross-check against the textbook chapter and current guideline; cite; log any change in Corrections |
| V-calc Pediatric defibrillation and epinephrine | todo |  | Cross-check against the textbook chapter and current guideline; cite; log any change in Corrections |
| V-calc Pediatric vital signs | todo |  | Cross-check against the textbook chapter and current guideline; cite; log any change in Corrections |
| V-calc Airway scores (Mallampati, LEMON, STOP-Bang) | todo |  | Cross-check against the textbook chapter and current guideline; cite; log any change in Corrections. Finding (2026-12-03, G-26): the v1 airway screen grades STOP-Bang by score only (≥5 high, ≥3 intermediate) and starts every answer as no; Chung et al., Chest 2016 (doi 10.1378/chest.15-0903) also rates STOP ≥2 with BMI over 35 (and, in the paper, neck or male sex) as high. The new `/tool/stop-bang` applies it; changing the v1 screen is this row |
| V-calc Anticoagulant table vs ASRA 5th ed. (2025) | done | commit e5c3ad3; expo/content/anticoagulants.ts; tests/anticoagulants.test.ts (4); 14 agent rows + registry row in Corrections | Cross-check against the textbook chapter and current guideline; cite; log any change in Corrections. Priority: GAS2-C3 (enoxaparin prophylactic restart order) and the "ASRA 2018" citations in the v1 notes Guideline text not reachable on 30 Nov 2026: PubMed 39880411 has no abstract or PMC full text; rapm.bmj.com and doi.org refused by the network policy Read the 5th edition PDF (studio Drive). 14 of 15 rows changed; aspirin unchanged. GAS2-C3 confirmed and corrected |
| V-calc-a Anticoagulation table complete for attending review | done | commit 78ad779; tests/anticoagulants.test.ts (completeness, dose definitions); tests/appstore-parity.test.ts (all 22 rows reachable) | D-31: 7 agents and regimens added, DOAC dose definitions from Table 1; on the owner's review list (GAS2-C4) |
| V-crisis Malignant Hyperthermia | todo |  | Cross-check the v1 protocol against Gaba 3e, MHAUS, ASRA, AHA 2025; cite; log any change |
| V-crisis LAST | todo |  | Cross-check the v1 protocol against Gaba 3e, MHAUS, ASRA, AHA 2025; cite; log any change |
| V-crisis Anaphylaxis | todo |  | Cross-check the v1 protocol against Gaba 3e, MHAUS, ASRA, AHA 2025; cite; log any change |
| V-crisis Cardiac arrest | todo |  | Cross-check the v1 protocol against Gaba 3e, MHAUS, ASRA, AHA 2025; cite; log any change |
| V-crisis High spinal | todo |  | Cross-check the v1 protocol against Gaba 3e, MHAUS, ASRA, AHA 2025; cite; log any change |
| V-crisis Pulmonary embolism | todo |  | Cross-check the v1 protocol against Gaba 3e, MHAUS, ASRA, AHA 2025; cite; log any change |
| V-crisis OR fire | todo |  | Cross-check the v1 protocol against Gaba 3e, MHAUS, ASRA, AHA 2025; cite; log any change |
| V-crisis Venous air embolism | todo |  | Cross-check the v1 protocol against Gaba 3e, MHAUS, ASRA, AHA 2025; cite; log any change |
| V-crisis Bronchospasm | todo |  | Cross-check the v1 protocol against Gaba 3e, MHAUS, ASRA, AHA 2025; cite; log any change |
| V-crisis Laryngospasm | todo |  | Cross-check the v1 protocol against Gaba 3e, MHAUS, ASRA, AHA 2025; cite; log any change |
| V-crisis Hyperkalemia | todo |  | Cross-check the v1 protocol against Gaba 3e, MHAUS, ASRA, AHA 2025; cite; log any change |
| V-crisis Difficult airway | todo |  | Cross-check the v1 protocol against Gaba 3e, MHAUS, ASRA, AHA 2025; cite; log any change |
| V-crisis Massive hemorrhage | todo |  | Cross-check the v1 protocol against Gaba 3e, MHAUS, ASRA, AHA 2025; cite; log any change. 2026-12-01 (23rd): step mtp5 "CaCl 1 g IV per 4 units blood" to compare with M&M 7e ch 51 (calcium rarely needed without measured hypocalcemia) and Barash 9e ch 17 (hypocalcemia in 70–97%); TESTFLIGHT-REVIEW item 27 |
| V-protocol list check | todo |  | Confirm the 13 v1 protocol titles match the V-crisis rows; add rows for any that differ |

### Phase R. Continuous improvement loop

| Item | Status | Evidence | Notes |
|---|---|---|---|
| R-2026-12 Monthly loop: research, feedback and new ideas | todo |  | D-19: triage ops/FEEDBACK.md, re-read Capnolog changelog and competitor listings, guideline-watch report, textbook mining additions; each finding becomes rows |
| R-2027-01 Monthly loop | todo |  | As above |
| R-2027-02 Monthly loop | todo |  | As above |

### Phase K. Further ideation (evaluate and rank)

| Item | Status | Evidence | Notes |
|---|---|---|---|
| K-01 Home Screen widget for today's cases | todo |  | Evaluate and rank: memo with effort, privacy and ICE |
| K-02 Siri Shortcut "log my last case" | done | Owner decided to build (chat, 2026-12-03); rows B-29a–B-29j; ops/design/SIRI.md | Evaluate; 2026-12-03: owner asked for Siri integration, so this is now built as rows B-29a–B-29j Evaluation replaced by the owner request |
| K-03 Live Activity case timer | todo |  | Evaluate; a clock, not a drug timer |
| K-04 Attending mode | todo |  | Evaluate: credentialing log, supervision, teaching |
| K-05 CA-1 orientation path | todo |  | Evaluate with studio-hq backlog #3 |
| K-06 Board-prep spaced repetition with Anki export | todo |  | K46; original questions only |
| K-07 Preop METs-transfer app integration | todo |  | Studio backlog #1; evaluate an import format |
| K-08 Co-resident plan and case sharing | todo |  | End-to-end encrypted, keys verified in person (Capnolog has it in development) |
| K-09 Desktop extension build decision | todo |  | ADR-001 §8; only if residents ask |
| K-10 Fellowship minimum tables | todo |  | Cardiothoracic, pediatric, OB, critical care, regional, pain |
| K-11 Android release | todo |  | Evaluate; Expo builds both |
| K-12 Apple Watch quick log and timers | todo |  | Evaluate |
| K-13 iPad layout | todo |  | Evaluate (v1 is iPhone-only) |
| K-14 Case videos for blocks | todo |  | Evaluate licensing and production |
| K-15 Pricing and packaging memo | todo |  | D-24: $50 per seat, $200–1,000 institutional seat and data, freemium boundary; what stays free (D-03); nothing paywalled until the owner turns it on |

### Phase L. Hardening and release

| Item | Status | Evidence | Notes |
|---|---|---|---|
| L-01 End-to-end framework and first flow | todo |  | Maestro or Detox; decide in the row |
| L-02 End-to-end flows for every core task | todo |  | Log, file (mock), reconcile, paste-to-plan, calculators, atlas, settings, delete account |
| L-03 Accessibility audit on devices | todo |  | VoiceOver, largest Dynamic Type, contrast; before/after against B-25 |
| L-04 Performance budgets | todo |  | Cold start and time-to-log a case, before and after |
| L-05 Offline device test | todo |  | Signed build in airplane mode |
| L-06 Interruption, background and kill tests | todo |  | GAS-02 |
| L-07 Security and privacy release checklist | todo |  | PRIVACY-SECURITY §7 |
| L-08 Record named reviewers | blocked |  | D-12: not a display gate; D-25: the owner records the names before launch; blocked until the launch checklist |
| L-09 Copy check | todo |  | Banned endorsement phrases; judgment reminder; model-generated labels |
| L-10 App Store review notes | todo |  | Audience, sources, withheld outputs, no PHI, 1.4.1 and 1.4.2 |
| L-11 Re-read the App Review Guidelines at submission | todo |  |  |
| L-12 TestFlight beta with residents and faculty | blocked |  | D-17; needs EAS and Apple signing (GAS2-15) |
| L-13 Privacy label matches the code | todo |  |  |
| L-14 Support URL check | todo |  |  |
| L-15 LLM accuracy re-measured on the release model | todo |  |  |
| L-16 Release and rollback plan | todo |  |  |

