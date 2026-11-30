/**
 * The anticoagulation table shown in Gas (v1 references screen, library entry, 2.0 checklist), corrected against the
 * ASRA Pain Medicine guideline, 5th edition (D-29, row V-calc Anticoagulant table). The App Store v1.0.0 rows stay
 * verbatim in content/appstore/drugs.v1.ts (`anticoagulants`) as history; every difference is in the ledger's
 * Corrections table. Same 16 agents, same names and fields as v1, so nothing in the v1 table is withheld (D-12).
 *
 * Source (read 30 Nov 2026 from the PDF in the studio Drive): Kopp SL, Vandermeulen E, McBane RD, Perlas A, Leffert L,
 * Horlocker T. Regional anesthesia in the patient receiving antithrombotic or thrombolytic therapy: American Society of
 * Regional Anesthesia and Pain Medicine Evidence-Based Guidelines (fifth edition). Reg Anesth Pain Med
 * 2026;51:1233–1261 (first published online 29 January 2025). doi:10.1136/rapm-2024-105766.
 * Wording is summarised in original words; "high dose" and "low dose" are the guideline's terms.
 */
export type AnticoagulantRow = {
  name: string;
  holdTime: string;
  restartTime: string;
  notes: string;
  labCheck: string;
  /** "asra5" when the row was checked against the 5th edition; "changed" lists the fields that differ from v1. */
  source: "asra5";
  changed: ("holdTime" | "restartTime" | "notes" | "labCheck")[];
  /** Agents and regimens the guideline covers that the v1 table did not (D-31); listed after the 15 v1 rows. */
  added?: true;
};

export const asra5Citation =
  "ASRA Pain Medicine antithrombotic guideline, 5th edition (Kopp et al., Reg Anesth Pain Med 2026;51:1233–1261)";

export const anticoagulantTable: AnticoagulantRow[] = [
  {
    name: "Warfarin (Coumadin)",
    holdTime: "5 days, and INR normal (local laboratory range) before needle placement",
    restartTime:
      "May be started with a neuraxial catheter in place: check the INR daily and remove the catheter when the INR is < 1.5",
    notes:
      "If the first dose was given > 24 hours before, or a second dose has been given, check the INR before needle placement. INR > 3 with a catheter in place: hold or reduce the dose. Neurological checks for at least 48 hours after catheter removal. Bridging with LMWH if high VTE/stroke risk.",
    labCheck: "INR (normal before needle placement; < 1.5 for catheter removal)",
    source: "asra5",
    changed: ["holdTime", "restartTime", "notes", "labCheck"],
  },
  {
    name: "Clopidogrel (Plavix)",
    holdTime: "5–7 days",
    restartTime:
      "After needle placement or catheter removal if no loading dose; with a loading dose, 6 hours after catheter removal. A catheter may stay 1–2 days after restarting without a loading dose",
    notes: "Irreversible P2Y12 inhibitor. No platelet transfusion benefit until drug cleared.",
    labCheck: "Platelet function",
    source: "asra5",
    changed: ["restartTime"],
  },
  {
    name: "Prasugrel (Effient)",
    holdTime: "7–10 days",
    restartTime:
      "After needle placement or catheter removal if no loading dose; with a loading dose, 6 hours after catheter removal. Do not keep a neuraxial or deep catheter in place once it is restarted",
    notes: "More potent and longer-acting than clopidogrel. High bleeding risk.",
    labCheck: "Platelet function",
    source: "asra5",
    changed: ["restartTime"],
  },
  {
    name: "Ticagrelor (Brilinta)",
    holdTime: "5 days",
    restartTime:
      "After catheter removal (no loading dose); with a loading dose, 6 hours after catheter removal. Do not keep a neuraxial or deep catheter in place once it is restarted",
    notes:
      "Reversible P2Y12 inhibitor with a rapid onset. The 5th edition shortened the interval from 5–7 days to 5 days.",
    labCheck: "Platelet function",
    source: "asra5",
    changed: ["holdTime", "restartTime", "notes"],
  },
  {
    name: "Apixaban (Eliquis)",
    holdTime: "High dose: at least 72 hours. Low dose: at least 36 hours",
    restartTime:
      "First dose at least 24 hours (high dose) or 6 hours (low dose) after needle placement or catheter removal",
    notes:
      "High dose = stroke prevention in atrial fibrillation (5 mg twice daily, or 2.5 mg twice daily when dose-reduced) and DVT/PE treatment (10 mg then 5 mg twice daily). Low dose = 2.5 mg twice daily for DVT prophylaxis after hip or knee replacement or after initial DVT/PE treatment. Factor Xa inhibitor. If the interval is shorter, an apixaban level < 30 ng/mL or anti-Xa ≤ 0.1 IU/mL is acceptable. Reversal agents (andexanet alfa, PCC) are not advised just to allow a neuraxial procedure. Dose given unexpectedly with a catheter in place: withhold 72 hours (high dose) or 36 hours (low dose), or check a level, before removal.",
    labCheck: "Apixaban level or anti-Xa if < 72 h (high dose) or < 36 h (low dose)",
    source: "asra5",
    changed: ["holdTime", "restartTime", "notes", "labCheck"],
  },
  {
    name: "Rivaroxaban (Xarelto)",
    holdTime: "High dose: at least 72 hours. Low dose: at least 24 hours (30 hours if CrCl < 30 mL/min)",
    restartTime:
      "First dose at least 24 hours (high dose) or 6 hours (low dose) after needle placement or catheter removal",
    notes:
      "High dose = atrial fibrillation (20 mg daily; 15 mg if CrCl 15–50 mL/min) and DVT/PE treatment (15 mg twice daily for 21 days, then 20 mg daily). Low dose = 10 mg daily (DVT/PE prophylaxis, extended DVT/PE treatment, medically ill patients) or 2.5 mg twice daily with aspirin (coronary or peripheral artery disease). Factor Xa inhibitor. If the interval is shorter, a rivaroxaban level < 30 ng/mL or anti-Xa ≤ 0.1 IU/mL is acceptable. Reversal agents are not advised just to allow a neuraxial procedure.",
    labCheck: "Rivaroxaban level or anti-Xa if < 72 h (high dose) or < 24 h (low dose)",
    source: "asra5",
    changed: ["holdTime", "restartTime", "notes", "labCheck"],
  },
  {
    name: "Edoxaban (Savaysa)",
    holdTime: "At least 72 hours (every edoxaban regimen is a high dose)",
    restartTime: "First dose at least 24 hours after needle placement or catheter removal",
    notes:
      "Regimens: atrial fibrillation or DVT/PE treatment, 60 mg daily (30 mg with CrCl 15–50 mL/min, weight ≤ 60 kg or P-gp inhibitors); there is no low-dose regimen. Factor Xa inhibitor. If the interval is shorter, an edoxaban level < 30 ng/mL or anti-Xa ≤ 0.1 IU/mL is acceptable. Less published neuraxial data than other DOACs.",
    labCheck: "Edoxaban level or anti-Xa if < 72 h",
    source: "asra5",
    changed: ["holdTime", "restartTime", "notes", "labCheck"],
  },
  {
    name: "Dabigatran (Pradaxa)",
    holdTime:
      "High dose: at least 72 hours if CrCl ≥ 50 mL/min; 120 hours if CrCl 30–49 mL/min; avoid neuraxial and deep blocks if CrCl < 30 mL/min unless a dabigatran level is < 30 ng/mL. Low dose: at least 48 hours",
    restartTime:
      "First dose at least 24 hours (high dose) or 6 hours (low dose) after needle placement or catheter removal",
    notes:
      "High dose = 150 mg twice daily (atrial fibrillation, DVT/PE treatment; 75 mg twice daily if CrCl 15–30 mL/min in atrial fibrillation). Low dose = 110 mg then 220 mg daily after hip replacement. Direct thrombin inhibitor, renally cleared. A residual dabigatran level < 30 ng/mL is acceptable before a block. Idarucizumab is not advised just to allow a neuraxial procedure.",
    labCheck: "Dabigatran level if < 72 h (high dose; < 120 h if CrCl 30–49) or < 48 h (low dose)",
    source: "asra5",
    changed: ["holdTime", "restartTime", "notes", "labCheck"],
  },
  {
    name: "Enoxaparin — Prophylactic (40 mg daily)",
    holdTime: "12 hours",
    restartTime:
      "First postoperative dose at least 12 hours after needle or catheter placement; second dose at least 24 hours after the first. A catheter may stay: remove it 12 hours after the last dose, and give the next dose at least 4 hours after removal",
    notes:
      "Once-daily prophylactic dose. No other drug that affects hemostasis while a neuraxial catheter is in place. Platelet count before the block if LMWH has been given > 4 days.",
    labCheck: "Anti-Xa if < 12 h since the last dose (≤ 0.1 IU/mL acceptable)",
    source: "asra5",
    changed: ["restartTime", "notes", "labCheck"],
  },
  {
    name: "Enoxaparin — Therapeutic (1 mg/kg BID)",
    holdTime: "24 hours",
    restartTime:
      "First postoperative dose at least 24 hours after needle or catheter placement, and catheters removed at least 4 hours before it (whichever is later); resume 24 hours after surgery with low bleeding risk, 48–72 hours after high bleeding risk",
    notes:
      "Therapeutic dosing carries higher bleeding risk. Halve the last preoperative dose if CrCl < 50 mL/min. Neuraxial contraindicated if <24h hold.",
    labCheck: "Anti-Xa if < 24 h, especially age > 75 or CrCl ≤ 30 (≤ 0.1 IU/mL acceptable)",
    source: "asra5",
    changed: ["restartTime", "notes", "labCheck"],
  },
  {
    name: "Fondaparinux (Arixtra)",
    holdTime:
      "Low dose (2.5 mg daily): 36 hours (young) to 42 hours (elderly); 58 hours if CrCl 30–50 mL/min; avoid neuraxial and deep blocks if CrCl < 30 mL/min. High dose (5–10 mg daily): 70 hours (young) or 105 hours (elderly)",
    restartTime: "Remove neuraxial catheters at least 6 hours before the first postoperative dose",
    notes:
      "Factor Xa inhibitor, half-life 17–21 hours (longer in renal impairment). No reversal agent (protamine ineffective). If placing a needle earlier, anti-Xa calibrated to fondaparinux ≤ 0.1 IU/mL.",
    labCheck: "Anti-Xa calibrated to fondaparinux",
    source: "asra5",
    changed: ["holdTime", "restartTime", "notes", "labCheck"],
  },
  {
    name: "Heparin IV (unfractionated)",
    holdTime: "4–6 hours, with coagulation status checked and normal",
    restartTime:
      "At least 1 hour after needle placement; remove neuraxial catheters 4–6 hours after the last dose, with coagulation checked",
    notes:
      "Check aPTT before neuraxial. Reversal: protamine 1 mg per 100 units. Platelet count if on heparin > 4 days.",
    labCheck: "aPTT",
    source: "asra5",
    changed: ["holdTime", "restartTime", "notes"],
  },
  {
    name: "Heparin SQ (5000 units BID/TID)",
    holdTime: "4–6 hours, or coagulation status normal",
    restartTime:
      "A catheter may stay; remove it at least 4–6 hours after a dose. The next dose may follow catheter removal immediately",
    notes:
      "Higher subcutaneous doses: 7,500–10,000 units twice daily or ≤ 20,000 units/day, at least 12 hours; > 10,000 units per dose or > 20,000 units/day, at least 24 hours, each with normal coagulation. Platelet count if on heparin > 4 days.",
    labCheck: "None routinely (coagulation status for higher doses)",
    source: "asra5",
    changed: ["holdTime", "restartTime", "notes", "labCheck"],
  },
  {
    name: "Aspirin",
    holdTime: "No hold required for neuraxial",
    restartTime: "N/A",
    notes:
      "ASRA: aspirin alone is NOT a contraindication for neuraxial anesthesia. Used with P2Y12 inhibitors — assess dual antiplatelet risk.",
    labCheck: "None",
    source: "asra5",
    changed: [],
  },
  {
    name: "NSAIDs",
    holdTime: "No hold required for neuraxial",
    restartTime: "N/A",
    notes:
      "NSAIDs alone are NOT a contraindication per ASRA (5th edition). Caution when combined with other drugs that affect hemostasis.",
    labCheck: "None",
    source: "asra5",
    changed: ["notes"],
  },
  {
    name: "Enoxaparin — Prophylactic twice daily (30 mg BID)",
    holdTime: "12 hours",
    restartTime:
      "First dose the following day and at least 12 hours after needle or catheter placement. Remove neuraxial catheters before twice-daily LMWH starts; first dose at least 4 hours after removal",
    notes:
      "Twice-daily prophylactic regimen. No other drug that affects hemostasis while a neuraxial catheter is in place. Platelet count before the block if LMWH has been given > 4 days.",
    labCheck: "Anti-Xa if < 12 h since the last dose (≤ 0.1 IU/mL acceptable)",
    source: "asra5",
    changed: [],
    added: true,
  },
  {
    name: "Cilostazol (Pletal)",
    holdTime: "2 days",
    restartTime:
      "Remove neuraxial and deep catheters before restarting; first dose 6 hours after catheter removal",
    notes: "Phosphodiesterase III inhibitor (antiplatelet). The bleeding risk with residual effect is unknown.",
    labCheck: "None",
    source: "asra5",
    changed: [],
    added: true,
  },
  {
    name: "Cangrelor (Kengreal)",
    holdTime: "3 hours",
    restartTime:
      "Remove neuraxial and deep catheters before restarting; first dose 8 hours after catheter removal",
    notes: "Intravenous P2Y12 inhibitor with a short half-life. The bleeding risk with residual effect is unknown.",
    labCheck: "None",
    source: "asra5",
    changed: [],
    added: true,
  },
  {
    name: "GP IIb/IIIa inhibitors (abciximab, eptifibatide, tirofiban)",
    holdTime:
      "Until platelet function has recovered: 24–48 hours after abciximab, 4–8 hours after eptifibatide or tirofiban",
    restartTime:
      "Contraindicated within 4 weeks of surgery. If one is given urgently after a neuraxial or deep block, keep the infusion to drugs that minimise sensory and motor block and monitor neurological function closely",
    notes: "Profound effect on platelet aggregation. Caution if an NSAID effect may remain.",
    labCheck: "Platelet function",
    source: "asra5",
    changed: [],
    added: true,
  },
  {
    name: "Parenteral thrombin inhibitors (argatroban, bivalirudin, desirudin)",
    holdTime: "Neuraxial techniques are not advised while these are used",
    restartTime: "N/A",
    notes: "ASRA suggests against neuraxial techniques in patients receiving these drugs.",
    labCheck: "aPTT or ACT, per local practice",
    source: "asra5",
    changed: [],
    added: true,
  },
  {
    name: "Thrombolytics / fibrinolytics (alteplase, tenecteplase and others)",
    holdTime:
      "No needle placement for at least 48 hours, with clotting studies (including fibrinogen) documented as normal",
    restartTime:
      "Thrombolytics are avoided for 10 days after puncture of a non-compressible vessel. Given with a catheter in place: no set removal time; use the fibrinogen level to judge residual effect",
    notes:
      "Before thrombolysis, ask about and check the record for a recent lumbar puncture, spinal, epidural or epidural steroid injection. After a block near the time of thrombolysis: neurological checks about every 2 hours for at least 48 hours, and an epidural infusion that minimises sensory and motor block.",
    labCheck: "Fibrinogen and clotting studies",
    source: "asra5",
    changed: [],
    added: true,
  },
  {
    name: "Herbal medicines (garlic, ginkgo, ginseng)",
    holdTime: "No hold required; do not cancel or avoid a block because they were not stopped",
    restartTime: "N/A",
    notes:
      "Risk rises when combined with other drugs that affect clotting. Time to normal hemostasis after stopping: garlic 7 days, ginkgo 36 hours, ginseng 24 hours (not needed before a block).",
    labCheck: "None",
    source: "asra5",
    changed: [],
    added: true,
  },
];
