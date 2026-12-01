# Content review list for the TestFlight build

**Why this file exists:** D-32 (30 November 2026). The owner reviews clinical content with attendings once the
TestFlight build is complete, not row by row during the build. Every session adds to this list whenever it changes,
adds or questions clinical content; nothing here blocks building. Each item says where it is in the app, what to look
at, the source used and where the change is logged.

**How to use it in TestFlight:** open each route in the app (Library search finds every entry by name), compare with
the source, and write the result in the last column. Answers move to `ops/DECISIONS.md` like any owner decision.

**Status on 2 December 2026:** 14 items. Phase V (verification of every v1 drug, calculator and protocol against the
textbooks, 98 ledger rows) adds items here as each row is done.

| # | Area and where in the app | What to check | Source used | Logged in | Attending result |
|---|---|---|---|---|---|
| 1 | **Anticoagulation table, 22 agents.** OR → Tools → Drug reference → Anticoag tab; Library → "Anticoagulants and neuraxial timing"; Library → Anticoagulation checklist (choose an agent) | Hold, restart, catheter rules and lab checks for each agent; the 15 v1 agents were corrected and 7 added; DOAC high/low dose defined by indication | ASRA Pain Medicine antithrombotic guideline, 5th ed. (Kopp et al., Reg Anesth Pain Med 2026;51:1233–1261), PDF in the studio Drive | Ledger Corrections (17 rows); GAS2-C4; D-29, D-31 | |
| 2 | **Pediatric succinylcholine.** OR → Pediatric sizing → Drug Doses; Today → Pediatric workspace → Sizes and doses | The v1 rule is kept: 2 mg/kg only when weight < 2 kg, otherwise 1.5 mg/kg. M&M 7e ch 42 gives infants 2–3 mg/kg and children 1–1.5 mg/kg | Morgan & Mikhail 7e ch 42 (for comparison) | GAS2-C2; D-28, D-30; Corrections (4 rows, change and reversal) | (pediatric anesthesiologist) |
| 3 | **Pediatric sizes and doses, all outputs.** Same screens as item 2 | ETT size and depth, blade, LMA, circuit, 4-2-1 fluids, APLS weight, atropine (minimum 0.1 mg, shown cap 0.5 mg), propofol, ketamine, fentanyl, rocuronium, morphine, defibrillation, boluses, epinephrine; each formula is shown under its value | v1.0.0 formulas, unchanged (`expo/utils/pediatricV1.ts`) | G-33 (textbook fixtures still to add) | |
| 4 | **ACGME case minimums.** Log tab → Experience progress & requirements | The 15 minimums and their nesting replaced the v1 rows (Total 600, lines, ICU months were not ACGME requirements) | ACGME Program Requirements for Anesthesiology, effective 1 July 2026, §4.4.b–c | Corrections; D-04, D-42 | (factual; any attending or the owner) |
| 5 | **Cardiac biomarkers reference range.** Library → Cardiac biomarkers | Range text now says limits are assay-specific (no number changed) | Fourth Universal Definition of MI (2018) | Corrections (B-34) | |
| 6 | **Anticoagulation checklist wording.** Library → Anticoagulation checklist | "Pending review" prefixes removed; instructions unchanged | — (status text, no clinical change) | Corrections (B-34) | |
| 7 | **Crisis protocols (13, v1).** OR tab → Crisis protocols (v1); OR tab list | Steps and doses as shipped in v1.0.0; not yet verified against Gaba 3e, MHAUS, ASRA, AHA 2025 | v1.0.0 content | Phase V rows "V-crisis …" | |
| 8 | **Drug monographs (67, v1).** OR → Tools → Drug reference; Library | Doses, onset, duration, cautions as shipped in v1.0.0; not yet verified | v1.0.0 content | Phase V rows "V-drug …" | |
| 9 | **Calculators (v1).** OR → Tools → Calculators | Formulas shown with each result (D-14); not yet verified against textbooks | v1.0.0 content | Phase V rows "V-calc …" | |
| 10 | **How cases count.** Log tab → How cases count; Log tab → Experience progress | Which form entries count toward each minimum, the nesting, the FAQ counting rules, and pace and forecast wording. A combined spinal-epidural is counted as both spinal and epidural; not yet confirmed against the ACGME's own guidance (D-02a) | ACGME Program Requirements 2026 §4.4.b–c and FAQ (`ops/ACGME-RULES.md`) | D-16, D-19, D-02a | (factual; any attending, the program director or the owner) |
| 11 | **Allowable blood loss formula.** OR → Tools → Calculators → Allowable blood loss model | Denominator changed from the initial hematocrit to the average of initial and target (Barash); M&M's red-cell method gives a similar figure; also the new textbook citations on Hemodynamic arithmetic (MAP estimate, SVR, PVR) and 4–2–1 | Barash 9e ch 17; Morgan & Mikhail 7e ch 5, 20, 51 | Ledger Corrections (2b23018); G-01 | |
| 12 | **New calculators (6).** OR → Tools: Alveolar gas and A–a gradient; Oxygen content and delivery; Shunt fraction; Dead space fraction; Cerebral perfusion pressure; Coronary perfusion pressure | Equations, constants (1.31/0.003 vs 1.34/0.0031 offered as a choice), RQ entered by the user, scope text and normal values quoted | Morgan & Mikhail 7e ch 20, 23, 26; Barash 9e Appendix 1 | G-13, G-14, G-15, G-18 | |
| 13 | **Blood and fluid calculators.** OR → Tools: Estimated blood volume; Expected rise after red cells; 4–2–1; Allowable blood loss | Table 51–5 coefficients chosen by the user; adult rules of thumb for transfusion; 4–2–1 and blood-loss fixtures | Morgan & Mikhail 7e ch 51 (Tables 51–3, 51–5); Barash 9e ch 17 | G-05 to G-08 | |
| 14 | **Local anesthetic maximum by product.** OR → Tools → Local anesthetic maximum by product | mg/kg and absolute mg caps for 10 product lines, the lower used, volume at the concentration; ropivacaine cap differs by use (200 vs 250 mg) | Morgan & Mikhail 7e Table 16–3; Barash 9e Table 22–9 | G-12 | |
