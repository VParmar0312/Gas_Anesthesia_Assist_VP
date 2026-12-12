import type { Entry } from "./catalog";

// J-K24: electrolyte disorder card. Gas's own summary of Morgan & Mikhail 7e ch 49 (sodium, potassium, calcium and
// magnesium disorders: thresholds for elective surgery, treatment and anesthetic considerations), with the calcium and
// magnesium preparations Barash 9e ch 16 tabulates (Tables 16-24 and 16-27, already cited by the drug pages). The lab
// page "Electrolytes" keeps the reference intervals; the drug pages keep the full dosing.
export const electrolyteDisordersEntry: Entry = {
  id: "electrolyte-disorders",
  kind: "topic",
  title: "Electrolyte disorders before and during anesthesia",
  summary:
    "Sodium, potassium, calcium and magnesium: the levels at which elective surgery usually waits, what each disorder does under anesthesia, and how it is corrected.",
  aliases: [
    "hyponatremia",
    "hypernatremia",
    "hypokalemia",
    "hyperkalemia",
    "hypocalcemia",
    "hypercalcemia",
    "hypomagnesemia",
    "hypermagnesemia",
    "electrolyte abnormality",
    "potassium before surgery",
    "sodium before surgery",
    "peaked T waves",
  ],
  sources: ["mm7-ch49", "barash9-ch16"],
  quick: [
    {
      title: "Sodium",
      body: [
        "• Elective cases: sodium over 130 mEq/L is usually considered safe; correct below that even without symptoms.",
        "• Low sodium can lower anesthetic requirement and cause agitation or somnolence after; serious signs usually under 120 mEq/L.",
        "• High sodium: postpone elective cases over 150 mEq/L until the cause is known; the risk is mostly the volume deficit (hypotension at induction).",
        "• TURP irrigation can be absorbed fast (up to 20 mL/min) and drop sodium acutely.",
      ].join("\n"),
    },
    {
      title: "Potassium",
      body: [
        "• Low: elective surgery usually goes ahead at 3 mEq/L or more; chronic 3–3.5 without ECG changes adds little risk.",
        "• On digoxin, aim above 4 mEq/L.",
        "• Under anesthesia when low: watch the ECG, avoid glucose-containing fluids and hyperventilation; relaxants may last longer.",
        "• High (over 5.5): no elective surgery when significant. No succinylcholine, no potassium-containing fluids, avoid acidosis, control ventilation (mild hyperventilation helps), monitor the block.",
      ].join("\n"),
    },
    {
      title: "Calcium",
      body: [
        "• Judge by ionized calcium; correct a total value for low albumin (the calculator is in Tools).",
        "• Low: correct before elective surgery; expect more myocardial depression from anesthetics, laryngospasm, and calcium needs after fast citrated transfusion; avoid alkalosis.",
        "• High: correct before elective surgery; saline diuresis continues during the case, with potassium and magnesium checked; avoid acidosis.",
        "• Relaxant responses are unpredictable in both: use a nerve stimulator.",
      ].join("\n"),
    },
    {
      title: "Magnesium",
      body: [
        "• Low: common after bypass, in intensive care (over 50%) and with diuretics or alcohol; correct before elective surgery (arrhythmia risk) along with low potassium, calcium and phosphate.",
        "• High: mostly from magnesium therapy or kidney failure; expect more vasodilation and myocardial depression.",
        "• Reduce nondepolarizing relaxant doses when magnesium is high, and monitor the block.",
      ].join("\n"),
    },
  ],
  learn: [
    {
      title: "Hyperkalemia: ECG and treatment",
      body: [
        "• ECG changes, consistent over 7 mEq/L: peaked T, wide QRS, long PR, lost P, smaller R, then a sine wave, ventricular fibrillation or asystole.",
        "• Treat any potassium over 6 mEq/L. Calcium protects the heart briefly (Morgan & Mikhail: 10% gluconate 5–10 mL or 10% chloride 3–5 mL; the calcium chloride page lists 5–10 mL); care with digoxin.",
        "• Shift: glucose 30–50 g with insulin 10 units (peak up to 1 hour); bicarbonate if acidotic; beta-agonists or low-dose epinephrine.",
        "• Remove: loop diuretic with working kidneys, otherwise dialysis. Resins act over hours: not for emergencies.",
        "• Succinylcholine raises potassium about 0.5 mEq/L, far more after burns, crush injury or denervation.",
      ].join("\n"),
    },
    {
      title: "Correcting potassium and sodium",
      body: [
        "• Potassium: by mouth over days is safest (60–80 mEq/day). IV only for cardiac signs or severe weakness: up to 8 mEq/h peripherally, 10–20 mEq/h centrally with ECG, generally not over 240 mEq/day.",
        "• Low sodium: correct no faster than the symptoms demand (Morgan & Mikhail: 0.5, 1 or 1.5 mEq/L per hour for mild, moderate or severe); faster risks osmotic demyelination.",
        "• Daily cap (Barash, after the 2014 European guideline): raise sodium 4–8 mEq/L per day, at most 8–10; 10–12 only when acute or severely symptomatic.",
        "• Severe symptoms (Barash): 3% saline 100 mL over 10 minutes, up to 3 doses; a 4–6 mEq/L rise usually stops seizures. Check sodium every 4–6 hours the first day.",
        "• Overcorrected: stop hypertonic saline and give hypotonic fluid; Barash adds desmopressin 2–4 mcg IV every 6–8 hours. Highest risk: sodium under 105, malnutrition, alcohol use, liver disease, low potassium.",
        "• Sodium deficit = total body water × (desired − present sodium); total body water about 60% of weight in men, 50% in women.",
        "• High sodium: correct water deficits over about 48 hours, sodium falling no faster than 0.5 mEq/L per hour.",
        "• Barash: lower high sodium by less than 10 mEq/L in 24 hours, unless it rose within the last 48 hours.",
      ].join("\n"),
    },
    {
      title: "Calcium and magnesium doses",
      body: [
        "• Symptomatic low calcium (Morgan & Mikhail): 10% calcium chloride 3–5 mL or 10% calcium gluconate 10–20 mL IV, then serial ionized calcium.",
        "• 10 mL of 10% chloride holds 272 mg of calcium; 10 mL of 10% gluconate holds 93 mg.",
        "• Never mix calcium with bicarbonate or phosphate solutions; check magnesium.",
        "• Seizures from low magnesium: magnesium sulfate 1–2 g IV over 10–60 minutes. Calcium IV briefly reverses magnesium toxicity.",
      ].join("\n"),
    },
  ],
  related: [
    "electrolytes",
    "corrected-calcium",
    "corrected-sodium",
    "rx-calcium-chloride",
    "rx-magnesium-sulfate",
  ],
};
