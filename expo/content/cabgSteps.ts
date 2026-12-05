/**
 * M-04: CABG on bypass, step by step from room setup to ICU handoff (Vargo parity). Summarized in original words
 * from Morgan & Mikhail 7e ch 22 (adult cardiac surgery) and Barash 9e ch 39 (CABG: preparation, A–H separation
 * checklist, post-bypass). Each line names its book; where the books give different numbers, both are shown.
 * Not copied: Barash's list of post-bypass infusion ranges (its epinephrine 0.1–1 µg/kg/min as an inotrope range
 * looks misprinted); see ops/TESTFLIGHT-REVIEW.md item 106.
 */
import type { Entry } from "./catalog";

type Book = "M&M" | "Barash" | "both";
export type CabgPhase = { title: string; steps: [string, Book][] };

export const cabgPhases: CabgPhase[] = [
  {
    title: "1. Room before the patient arrives",
    steps: [
      ["Check the machine, monitors, infusion pumps and blood warmer.", "M&M"],
      [
        "Have one vasoconstrictor and one vasodilator infusion ready to run before the case starts.",
        "M&M",
      ],
      [
        "Draw up heparin before induction in case the patient must go onto bypass urgently.",
        "Barash",
      ],
      [
        "Drawn up: nitroglycerin or nicardipine, calcium chloride, phenylephrine or ephedrine, epinephrine. On pumps: nitroglycerin and an inotrope. Antibiotics ready.",
        "Barash",
      ],
      [
        "Pacemaker with a battery, defibrillator with external paddles, ultrasound for the central line, ACT machine, BIS, temperature probes, transducers zeroed.",
        "Barash",
      ],
      [
        "Compatible blood in the room; for a redo sternotomy, blood immediately available because the right ventricle or old grafts may be stuck to the sternum.",
        "both",
      ],
    ],
  },
  {
    title: "2. Holding area and lines",
    steps: [
      [
        "Most patients get no premedication before the surgical unit, then small IV doses of midazolam; long-acting drugs such as lorazepam are avoided to allow fast-tracking.",
        "M&M",
      ],
      [
        "Two or more large-bore IVs (16 G or larger), one of them in a central vein, usually the right internal jugular.",
        "M&M",
      ],
      [
        "Arterial line before induction (Barash; after induction is reasonable in stable, low-risk patients); M&M allows before or right after induction. Avoid a radial artery on the side of an old brachial cutdown or one being harvested as a graft.",
        "both",
      ],
      ["ECG leads II and V5 with ST analysis.", "M&M"],
      [
        "Central line and TEE probe after intubation; decide on a PA catheter in the team huddle (used mostly for poor LV function, pulmonary hypertension or transplant).",
        "both",
      ],
      [
        "Record baseline ABG, hematocrit, glucose and ACT. M&M: the baseline ACT (normal < 130 s) is best taken after skin incision.",
        "both",
      ],
    ],
  },
  {
    title: "3. Induction",
    steps: [
      [
        "Smooth, controlled induction with small increments in compromised patients; how the drugs are given matters more than which drugs.",
        "M&M",
      ],
      [
        "Example (mixed IV and volatile technique): midazolam 0.05 mg/kg, then propofol 0.5–1.5 mg/kg or etomidate 0.1–0.3 mg/kg; volatile 0.5–1.5 MAC with an opioid. For fast-tracking, total fentanyl usually ≤ 15 mcg/kg or sufentanil ≤ 5 mcg/kg.",
        "M&M",
      ],
      [
        "A fall in blood pressure of more than 20% generally calls for a vasopressor: phenylephrine 25–100 mcg, ephedrine 5–10 mg, or a phenylephrine or norepinephrine infusion. Large fluid volumes before bypass add to the hemodilution of the pump prime.",
        "M&M",
      ],
      [
        "Nitrous oxide is generally not used: it expands air bubbles between cannulation and decannulation.",
        "M&M",
      ],
      [
        "Then: urinary catheter, temperature probes (bladder or rectal plus esophageal or nasopharyngeal), full TEE examination.",
        "both",
      ],
    ],
  },
  {
    title: "4. Incision to bypass",
    steps: [
      [
        "Prepping and draping is a quiet period that often brings hypotension: lighten the anesthetic or give a vasoconstrictor.",
        "both",
      ],
      [
        "Skin incision, sternotomy, sternal spreading and opening the pericardium are intense stimuli: deepen the anesthetic beforehand; vasodilators or a short-acting β-blocker for hypertension and tachycardia.",
        "both",
      ],
      [
        "Sternal spreading or opening the pericardium can cause vagal bradycardia and hypotension, more often in patients on β-blockers.",
        "M&M",
      ],
      [
        "Internal mammary artery harvest may need low tidal volumes and ventilation holds.",
        "Barash",
      ],
      [
        "Watch for ischemia (new wall motion abnormality or mitral regurgitation on TEE, ST changes, rising LV filling pressure) and tell the surgeon.",
        "Barash",
      ],
      [
        "Antifibrinolytic before or after heparin: aminocaproic acid 50–75 mg/kg then 20–25 mg/kg/h (or 5–10 g then 1 g/h); tranexamic acid 10 mg/kg then 1 mg/kg/h (M&M adds that larger doses may hold blood levels better).",
        "M&M",
      ],
    ],
  },
  {
    title: "5. Heparin and cannulation",
    steps: [
      [
        "Heparin through a reliable central line: 300–400 units/kg (M&M) or 400 units/kg (Barash). Check the ACT 3–5 minutes later.",
        "both",
      ],
      [
        "Target ACT longer than 400–480 s. If under 400 s, give another 100 units/kg (M&M). Heparin resistance is often antithrombin deficiency: antithrombin or FFP.",
        "both",
      ],
      [
        "The aorta is cannulated first. Lower systolic pressure to 90–100 mm Hg for aortic cannulation (M&M); the surgeon palpates the aorta, and epiaortic scanning finds an atheroma-free site (Barash).",
        "both",
      ],
      [
        "Venous cannulation can cause hypotension and atrial arrhythmias. A sustained arrhythmia with instability: drugs, synchronized cardioversion, or going on bypass once anticoagulation is confirmed.",
        "both",
      ],
    ],
  },
  {
    title: "6. On bypass",
    steps: [
      [
        "Confirm venous drainage (reservoir level rising, CVP near zero without pulsation), arterial line pressure, gas exchange and anesthetic depth.",
        "both",
      ],
      [
        "Full flow 2–2.5 L/min/m² (M&M) or 2.2–2.4 L/min/m² (Barash), about 50–60 mL/kg/min.",
        "both",
      ],
      [
        "MAP of 30–40 mm Hg at the start is common (hemodilution). Target MAP 65–80 mm Hg (M&M) or 50–80 mm Hg (Barash, which says the best target is unknown). Persistent MAP < 30 mm Hg: look for aortic dissection. MAP > 100 mm Hg: lower flow, add volatile, or a vasodilator.",
        "both",
      ],
      [
        "Stop ventilating once the heart stops ejecting; then no gas flow or low oxygen flow with CPAP 5 cm H₂O.",
        "M&M",
      ],
      [
        "Pull a PA catheter back 2–3 cm (it migrates and can wedge on its own).",
        "M&M",
      ],
      [
        "ACT every 20–30 min; hematocrit not much below 20%; check glucose and potassium. Barash: insulin above 180 mg/dL (target 140–180) and ultrafiltration for K⁺ > 6.5 mEq/L.",
        "both",
      ],
      [
        "Arterial inflow line pressure stays under 300 mm Hg; higher suggests a clogged filter, a kinked line or dissection.",
        "M&M",
      ],
      [
        "Keep the patient anesthetized (volatile through the oxygenator, such as isoflurane 0.5–0.75%, or infusions); awareness risk is highest during rewarming. Barash: BIS 40–60 or at least 0.8 MAC while rewarming. Most CABG is done with mild hypothermia (above 28 °C).",
        "both",
      ],
    ],
  },
  {
    title: "7. Rewarming, de-airing, cross-clamp off",
    steps: [
      [
        "Rewarming limits: M&M: inflow blood no more than 2 °C above core temperature. Barash: perfusate-to-blood gradient no more than 4–6 °C, blood no warmer than 37 °C, no faster than 0.5 °C/min.",
        "both",
      ],
      [
        "Before the cross-clamp comes off: lidocaine 100 mg (Barash) or lidocaine 100–200 mg with magnesium sulfate 1–2 g (M&M) to reduce fibrillation.",
        "both",
      ],
      [
        "De-airing: recruit and ventilate the lungs, head down, and look for residual air on TEE.",
        "both",
      ],
      [
        "Ventricular fibrillation: internal defibrillation (5–10 J, M&M). Pace through epicardial wires at 80–90 beats/min if needed (Barash).",
        "both",
      ],
    ],
  },
  {
    title: "8. Ready to separate (checklist)",
    steps: [
      [
        "M&M: core temperature at least 37 °C; stable rhythm; heart rate 80–100 (pace if slow); treat pH < 7.20, low ionized calcium and K⁺ > 5.5 mEq/L; hematocrit ideally > 22%; ventilating with 100% oxygen; all monitors rechecked.",
        "M&M",
      ],
      [
        "Barash A–H: Anesthesia depth and audible alarms, transducers re-zeroed; Breathe (recruit, lung-protective ventilation); Circulation (heart rate 70–100, DDD pacing preferred); De-airing complete; Electrolytes (ionized calcium 1.09–1.3 mmol/L, K⁺ 4–5.5 mEq/L, pH > 7.3); Foster warmth (37 °C nasopharyngeal, 35.5 °C bladder, 35 °C rectal); Go over issues with the surgeon and perfusionist; Hemoglobin ≥ 7 g/dL.",
        "Barash",
      ],
    ],
  },
  {
    title: "9. Weaning from bypass",
    steps: [
      [
        "The perfusionist gradually clamps the venous line and lowers flow as the heart fills and ejects; flow stops when systolic pressure is adequate (above 80–90 mm Hg, M&M).",
        "both",
      ],
      [
        "Four usual pictures (M&M): good function (come off); hyperdynamic with low SVR (vasoconstrictor, diuresis, red cells); hypovolemic (volume through the aortic cannula); failing ventricle (inotrope such as epinephrine, dobutamine or dopamine, add milrinone, return to bypass if unstable, then IABP or a ventricular assist device).",
        "M&M",
      ],
      [
        "Barash grades separation as straightforward (none or one vasoactive drug), difficult (several) or very difficult (mechanical support). Coronary air (diffuse ST elevation, RV dysfunction): back on bypass, unload the LV, raise perfusion pressure.",
        "Barash",
      ],
      [
        "Low output after bypass: look on TEE for graft problems or spasm, valve dysfunction, shunt or RV failure.",
        "both",
      ],
    ],
  },
  {
    title: "10. After bypass",
    steps: [
      [
        "Protamine once bleeding is controlled and the patient is stable: 1–1.3 mg per 100 units of heparin or a fixed 3–4 mg/kg (M&M); 1 mg per 100 units after a 10 mg test dose (Barash). Give it slowly, over 5–10 min, before the aortic cannula comes out, with pump suction off. Recheck the ACT 3–5 min after.",
        "both",
      ],
      [
        "Fast protamine causes vasodilation (pump blood and a small vasoconstrictor dose); rarely, severe pulmonary hypertension and RV failure that may need bypass again.",
        "both",
      ],
      [
        "Venous cannula out before the aortic cannula, which stays for volume.",
        "both",
      ],
      [
        "Keep systolic pressure under 140 mm Hg to limit bleeding; a final hematocrit of 25% or more is desirable.",
        "M&M",
      ],
      [
        "Unwashed pump blood carries heparin (extra protamine 50–100 mg, M&M); cell-saver processing removes the heparin but also platelets and factors (Barash).",
        "both",
      ],
      [
        "Persistent bleeding: surgical sites, residual heparin, platelets, temperature below 35 °C, factors; cryoprecipitate for fibrinogen < 100 mg/dL; desmopressin 0.3 mcg/kg over 20 min is not for routine use; guide products by point-of-care tests.",
        "both",
      ],
      [
        "Frequent ventricular ectopy: amiodarone, and correct potassium and magnesium.",
        "M&M",
      ],
      [
        "Hypotension after chest closure: volume; if it persists, reopen to rule out tamponade or a kinked graft.",
        "Barash",
      ],
    ],
  },
  {
    title: "11. Transport and ICU handoff",
    steps: [
      [
        "Before closing: portable monitor (ECG, arterial pressure, pulse oximetry), infusion pumps, full oxygen cylinder and self-inflating bag; spare tube, laryngoscope, succinylcholine and emergency drugs travel with the patient.",
        "M&M",
      ],
      [
        "Analgesia and sedation for transfer: morphine 10 mg or hydromorphone 2 mg with propofol or dexmedetomidine.",
        "M&M",
      ],
      [
        "In the ICU: ventilator on, breath sounds checked, monitors and infusions moved one at a time, structured handoff (procedure, problems, drugs, expected difficulties).",
        "M&M",
      ],
      [
        "Early ICU: chest tube drainage over 250–300 mL/h (10 mL/kg/h) in the first 2 h without a coagulation defect may need re-exploration; over 100 mL/h later is worrying; watch for tamponade.",
        "M&M",
      ],
    ],
  },
];

export const opcabNotes: [string, Book][] = [
  ["Full heparin dose; bypass machine ready.", "M&M"],
  [
    "Fluids and a vasopressor while the distal anastomoses are sewn; systolic pressure 90–100 mm Hg (vasodilator) during partial aortic clamping for the proximal anastomoses; nitroglycerin for ischemia.",
    "M&M",
  ],
];

// A line that already opens with its book's name ("M&M:", "Barash A–H:") is not tagged again.
const line = ([text, book]: [string, Book]) =>
  `• ${text}${book === "both" || text.startsWith(book) ? "" : ` (${book})`}`;

export const cabgStepsEntry: Entry = {
  id: "cabg-step-by-step",
  kind: "procedure",
  title: "CABG on bypass, step by step",
  summary: "Room setup to ICU handoff, with the separation checklist",
  aliases: [
    "CABG walkthrough",
    "cardiac setup",
    "coming off bypass",
    "separation from bypass",
    "heparin protamine",
    "pump case",
  ],
  sources: ["mm7-ch22", "barash9-ch39", "jaffe6-6.1"],
  quick: cabgPhases.map((p) => ({
    title: p.title,
    body: p.steps.map(line).join("\n"),
  })),
  learn: [
    {
      title: "Off-pump CABG differences",
      body: opcabNotes.map(line).join("\n"),
    },
    {
      title: "How this page is built",
      body: "Summarized from Morgan & Mikhail 7e ch 22 and Barash 9e ch 39. Lines without a book name are in both. Where the books give different numbers (heparin dose, bypass flow and MAP, rewarming limits, separation targets, protamine), both are shown with their book. Follow your institution's protocol and your attending.",
    },
  ],
  related: ["setup-cabg", "setup-cpb", "setup-opcab", "cheat-vasopressors"],
};
