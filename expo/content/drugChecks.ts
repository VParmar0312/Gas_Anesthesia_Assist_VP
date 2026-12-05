/**
 * Phase V (V-drug rows): v1.0.0 drug monographs checked against the textbooks. The App Store text stays verbatim in
 * content/appstore/drugs.v1.ts as history; `checkedDrug` applies only the corrections listed here, each of which is in
 * the ledger's Corrections table with its source. What the books say is added beside the v1 text (additive, D-12), and
 * fields the books do not address are listed as not verified rather than changed.
 *
 * Read on 5 December 2026: Morgan & Mikhail 7e ch 9 (text and Tables 9–2, 9–3) and Barash 9e ch 19 (text and
 * Tables 19-2 to 19-10). Summaries are in original words.
 */
import { allDrugs } from "./appstore/drugs.v1";
import type { Drug } from "./appstore/types";

export type DrugCheck = {
  /** The v1 monograph name, exactly. */
  name: string;
  checkedOn: string;
  sources: string[];
  /** What the books say, by topic, in original words with the book named in each line. */
  textbook: { title: string; body: string }[];
  /** v1 fields replaced because the books contradict them (logged in Corrections). */
  corrections: Partial<
    Pick<
      Drug,
      | "dose"
      | "pediatricDose"
      | "onset"
      | "duration"
      | "mechanism"
      | "contraindications"
      | "interactions"
      | "notes"
    >
  >;
  /** v1 statements neither book addresses; kept as they are. */
  notVerified: string[];
};

const ch9 = ["mm7-ch9", "barash9-ch19"];
const ON = "2026-12-05";

export const drugChecks: DrugCheck[] = [
  {
    name: "Propofol",
    checkedOn: ON,
    sources: ch9,
    textbook: [
      {
        title: "Doses",
        body: "M&M 7e Table 9–3: induction 1–2.5 mg/kg IV; maintenance infusion 50–200 mcg/kg/min; sedation infusion 25–100 mcg/kg/min. Barash 9e ch 19: induction about 1–2.5 mg/kg in a healthy adult; maintenance of general anesthesia commonly 100–200 mcg/kg/min; sedation 25–75 mcg/kg/min. Smaller doses in older adults; children need more per kilogram (Barash); use lean body weight in morbid obesity (Barash).",
      },
      {
        title: "Formulation and handling",
        body: "1% oil-in-water emulsion with soybean oil, glycerol and egg lecithin. A history of egg allergy does not necessarily rule propofol out: the lecithin comes from egg yolk, while most egg allergy is to egg white (M&M). It supports bacterial growth: sterile technique, and give within 6 h of opening (M&M).",
      },
      {
        title: "Effects",
        body: "Falls in blood pressure from lower vascular resistance, preload and contractility, worse with large or rapid doses and in older adults; usually apnea after an induction dose; antiemetic, antipruritic and anticonvulsant (M&M). Long infusions for sedation have been linked to propofol infusion syndrome (lipemia, metabolic acidosis, death) (M&M). Not a malignant hyperthermia trigger (Barash).",
      },
    ],
    corrections: {
      dose: "1.5–2.5 mg/kg IV (induction); 100–200 mcg/kg/min (maintenance of general anesthesia, TIVA); 25–75 mcg/kg/min (sedation)",
    },
    notVerified: [
      "Pediatric dose 2.5–3.5 mg/kg (neither chapter gives a number)",
      "Onset and duration figures",
      '"Antioxidant" in the notes',
    ],
  },
  {
    name: "Etomidate",
    checkedOn: ON,
    sources: ch9,
    textbook: [
      {
        title: "Dose",
        body: "M&M 7e Table 9–3: induction 0.2–0.5 mg/kg IV. Barash 9e Table 19-4: induction 0.2–0.3 mg/kg; elimination half-life 2.9–5.3 h.",
      },
      {
        title: "Adrenal suppression",
        body: "Inhibits adrenal 11-β-hydroxylase (CYP11B1) and CYP11B2; one induction dose suppresses cortisol synthesis transiently (M&M, Barash). ICU sedation infusions produced adrenal suppression and higher mortality in critically ill, especially septic, patients (M&M); most clinicians avoid repeat doses and infusions (Barash).",
      },
      {
        title: "Other effects",
        body: "Little effect on blood pressure, cardiac output or ventilation when given alone, but light anesthesia for laryngoscopy, so heart rate and blood pressure can rise at intubation (M&M). Myoclonus in 30–60%, reduced by opioids; pain on injection from the propylene glycol vehicle; more nausea and vomiting than propofol; no analgesia (M&M). Lowers the seizure threshold and is used for ECT (Barash).",
      },
    ],
    corrections: {
      interactions:
        "Fentanyl raises etomidate plasma levels and prolongs its elimination half-life; opioids reduce etomidate myoclonus. Etomidate itself inhibits adrenal 11-β-hydroxylase (CYP11B1) and CYP11B2, the cause of its adrenal suppression.",
    },
    notVerified: [
      "Pediatric dose",
      "Onset 15–45 s and duration 3–12 min",
      "Adrenal suppression lasting about 8 h",
    ],
  },
  {
    name: "Ketamine",
    checkedOn: ON,
    sources: ch9,
    textbook: [
      {
        title: "Doses",
        body: "M&M 7e Table 9–3: induction 1–2 mg/kg IV or 3–5 mg/kg IM; maintenance 10–20 mcg/kg/min; analgesia or sedation 2.5–15 mcg/kg/min. Barash 9e ch 19: induction 0.5–2 mg/kg IV or 4–6 mg/kg IM; onset 30–60 s and duration 10–15 min after IV; IM bioavailability 93%.",
      },
      {
        title: "Cardiovascular and airway",
        body: "Raises blood pressure, heart rate, cardiac output and pulmonary artery pressure through sympathetic stimulation: give carefully with coronary disease, uncontrolled hypertension, heart failure or aneurysm; direct myocardial depression shows when catecholamines are exhausted or sympathetic tone is blocked (M&M). Higher pulmonary vascular resistance may make it unsuitable with severe right heart dysfunction (Barash). Bronchodilator; upper airway reflexes stay largely intact, but partial obstruction can occur and a patient with a full stomach should still be intubated; glycopyrrolate reduces salivation (M&M).",
      },
      {
        title: "Brain",
        body: "Long taught to raise intracranial pressure; given with a benzodiazepine (or similar agent) and controlled ventilation, without nitrous oxide, it has not been associated with a rise (M&M). Emergence reactions are less common in children, after benzodiazepine premedication, or with propofol in TIVA (M&M).",
      },
    ],
    corrections: {},
    notVerified: [
      "Analgesic bolus 0.1–0.5 mg/kg IV (M&M gives infusion rates only)",
      "MAOI interaction",
      "Schizophrenia as a contraindication",
    ],
  },
  {
    name: "Midazolam",
    checkedOn: ON,
    sources: ch9,
    textbook: [
      {
        title: "Doses",
        body: "M&M 7e Table 9–2: premedication 0.07–0.15 mg/kg IM; sedation 0.01–0.1 mg/kg IV; induction 0.1–0.4 mg/kg IV; IV anxiolysis before anesthesia 0.05–0.1 mg/kg (text). Children: oral 0.25–1 mg/kg, intranasal 0.2–0.3 mg/kg, buccal 0.07 mg/kg, sublingual 0.1 mg/kg (M&M). Barash 9e Table 19-10: premedication 0.02–0.04 mg/kg IV or IM, 0.4–0.8 mg/kg orally; induction 0.1–0.2 mg/kg IV; infusion with a volatile 0.25–1 mcg/kg/min.",
      },
      {
        title: "Kinetics and effects",
        body: "Peak effect within 2–3 min IV (Barash); elimination half-life about 2 h (M&M; 1.8–2.6 h, Barash); the active metabolite accumulates with infusions (Barash). Steep dose–response and slower onset than propofol: titrate, monitor ventilation (end-tidal CO2), and have airway skills present (M&M). No analgesia (M&M).",
      },
      {
        title: "Interactions",
        body: "Erythromycin inhibits its metabolism, prolonging and intensifying the effect two- to threefold; with opioids, marked falls in blood pressure and vascular resistance; benzodiazepines lower volatile MAC by up to 30% (M&M). Cytochrome P450 inhibitors prolong benzodiazepine effect (Barash). Reversed by flumazenil.",
      },
    ],
    corrections: {},
    notVerified: [
      "Narrow-angle glaucoma as a contraindication",
      "Duration 15–80 min",
    ],
  },
  {
    name: "Dexmedetomidine",
    checkedOn: ON,
    sources: ch9,
    textbook: [
      {
        title: "Doses",
        body: "M&M 7e: sedation in awake adults 1 mcg/kg over 5–10 min, then 0.2–1.4 mcg/kg/h; children's premedication 1–2 mcg/kg nasally or 2.5–4 mcg/kg orally. Barash 9e ch 19: for monitored anesthesia care, 0.5–1 mcg/kg over 15 min, then 0.3–0.7 mcg/kg/h; intranasal 1 mcg/kg in children takes about 25 min to act.",
      },
      {
        title: "Effects",
        body: "A loading dose can raise blood pressure briefly with reflex bradycardia; infusions lower blood pressure and heart rate; avoid rapid boluses (M&M). Exaggerated bradycardia with β-blockers (M&M). No respiratory depression; used for awake fiberoptic intubation and awake craniotomy (M&M, Barash). Hepatic metabolism: caution in severe liver disease (M&M).",
      },
    ],
    corrections: {},
    notVerified: [
      "Potentiation of neuromuscular blockers",
      "Pediatric infusion 0.2–0.5 mcg/kg/h",
    ],
  },
  {
    name: "Lorazepam",
    checkedOn: ON,
    sources: ch9,
    textbook: [
      {
        title: "Doses and kinetics",
        body: "M&M 7e Table 9–2: premedication 0.05 mg/kg orally. Well absorbed IM, peak at about 90 min; slower brain uptake and onset than midazolam; elimination half-life about 15 h with a clinical effect that often lasts longer (M&M). Long duration with inactive metabolites (Barash Table 19-8).",
      },
      {
        title: "Practical points",
        body: "Propylene glycol vehicle: pain and vein irritation on injection (M&M, Barash). Long-acting agents such as lorazepam are a poor choice for premedication before outpatient surgery (M&M).",
      },
    ],
    corrections: {},
    notVerified: [
      "IV/IM dose 0.02–0.04 mg/kg and the 4 mg maximum",
      "Pediatric 0.05 mg/kg IV",
      "Onset 1–5 min and duration 6–8 h",
    ],
  },
];

export const drugCheckFor = (name: string) =>
  drugChecks.find((c) => c.name === name);

/** A v1 monograph with its checked corrections applied; unchanged when it has none. */
export function checkedDrug(d: Drug): Drug {
  const c = drugCheckFor(d.name);
  return c ? { ...d, ...c.corrections } : d;
}

export const checkedDrugs: Drug[] = allDrugs.map(checkedDrug);
