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
      | "maxDose"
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
  /**
   * D-86: the sources behind the dose shown, named in a short line under it (content/citeLabel.ts). Set when a dose was
   * corrected or confirmed against a named source; otherwise the line says which books the page was checked against.
   */
  doseSources?: string[];
  /**
   * S-155: the sources that hold the doses in one other field, where they are not the adult dose's own: the notes, the
   * contraindications, or a pediatric dose. Each source named here gives every amount it is named for.
   */
  fieldSources?: Partial<Record<"pediatricDose" | "notes" | "contraindications", string[]>>;
};

const ch9 = ["mm7-ch9", "barash9-ch19"];
const ON = "2026-12-05";

export const drugChecks: DrugCheck[] = [
  {
    name: "Propofol",
    checkedOn: ON,
    sources: [...ch9, "lit-hannallah1991", "lit-aun1992", "label-diprivan"],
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
      {
        title: "Gas follows: children 2.5–3.5 mg/kg, as the label",
        body: "The US label: most healthy children 3–16 years need 2.5–3.5 mg/kg for induction, younger children toward the top; this is the app's pediatric dose, kept. Neither M&M nor Barash gives a pediatric number. Two dose-finding trials sit inside the range: at 3–12 years the ED95 was 2.3 mg/kg with 2.5–3 mg/kg advised (Hannallah 1991), and the ED95 was 2.88 mg/kg under 2 years, 2.53 at 2–5 and 2.20 at 6–12 (Aun 1992). Titrate to effect and give less after premedication.",
      },
    ],
    corrections: {
      dose: "1.5–2.5 mg/kg IV (induction); 100–200 mcg/kg/min (maintenance of general anesthesia, TIVA); 25–75 mcg/kg/min (sedation)",
    },
    notVerified: [
      "Onset and duration figures",
      '"Antioxidant" in the notes',
    ],
    doseSources: ["mm7-ch9", "barash9-ch19", "label-diprivan"],
  },
  {
    name: "Etomidate",
    checkedOn: ON,
    sources: [...ch9, "lit-bruder2015", "lit-cherfan2012", "label-amidate"],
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
        title: "Gas follows: one dose can suppress cortisol for 12 h or more",
        body: "The US label gives about 6–8 h after 0.3 mg/kg, the figure the app showed before. In a Cochrane review of randomized trials in critically ill adults (Bruder 2015), one induction dose was linked to a failed ACTH stimulation test, most strongly at 4–6 h (odds ratio about 20) and still after 12 h (odds ratio 2.4); a review gives up to 72 h (Cherfan 2012). M&M and Barash call it transient. The Cochrane review found no clear effect on mortality.",
      },
      {
        title: "Other effects",
        body: "Little effect on blood pressure, cardiac output or ventilation when given alone, but light anesthesia for laryngoscopy, so heart rate and blood pressure can rise at intubation (M&M). Myoclonus in 30–60%, reduced by opioids; pain on injection from the propylene glycol vehicle; more nausea and vomiting than propofol; no analgesia (M&M). Lowers the seizure threshold and is used for ECT (Barash).",
      },
      {
        title: "Gas follows: the label does not recommend etomidate under 10 years",
        body: "The Amidate label says the data are too few to recommend an induction dose below the age of ten, so the 0.2–0.3 mg/kg this page carried for children is used outside the label there; from ten years the adult dose applies. M&M 7e ch 9 and Barash 9e ch 19 give no separate pediatric dose. The label times it as most sources do: anesthesia usually begins within one minute and, after an average dose of 0.3 mg/kg, usually lasts three to five minutes, longer with larger doses, which sits inside this page's 15–45 s onset and 3–12 min duration.",
      },
    ],
    // D-86 (item 351): '~8h' is the label's healthy-patient figure; trials in the critically ill show 12 h or more.
    // D-86 (V-D52f1, run 144): the label does not recommend an induction dose under 10 years.
    corrections: {
      pediatricDose:
        "Not recommended under 10 years (label: too few data); the 0.2–0.3 mg/kg used in younger children is off-label. From 10 years: as an adult",
      notes:
        "Hemodynamically stable. One dose suppresses cortisol synthesis: about 6–8 h by the label, 12 h or more (up to 72 h) in critically ill patients; avoid repeat doses and infusions. Myoclonus common.",
      interactions:
        "Fentanyl raises etomidate plasma levels and prolongs its elimination half-life; opioids reduce etomidate myoclonus. Etomidate itself inhibits adrenal 11-β-hydroxylase (CYP11B1) and CYP11B2, the cause of its adrenal suppression.",
    },
    notVerified: [],
    doseSources: ["mm7-ch9", "barash9-ch19", "label-amidate"],
  },
  {
    name: "Ketamine",
    checkedOn: ON,
    sources: [...ch9, "lit-green2009", "label-ketalar"],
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
      {
        title: "Gas follows: 4–6 mg/kg IM",
        body: "Barash 9e ch 19 gives 4–6 mg/kg IM, the dose on this page; M&M 7e Table 9–3's 3–5 mg/kg overlaps it. In 8,282 children sedated with ketamine in emergency departments (Green 2009), IM doses under 3 mg/kg were linked to more recovery agitation, and the IM route to more vomiting than IV. The US label, on Gas's own Ketamine card, gives a higher IM range for induction of general anesthesia, 6.5–13 mg/kg.",
      },
      {
        title: "Gas follows: the label reads the IM dose as a general anesthetic",
        body: "FDA label (Ketalar): intravenous induction 1–4.5 mg/kg given slowly over 60 seconds, 2 mg/kg being the average for 5–10 min of surgical anesthesia with onset within 30 seconds, which contains this page's 1–2 mg/kg; intramuscular induction 6.5–13 mg/kg, where 9–13 mg/kg gives surgical anesthesia in 3–4 min lasting 12–25 min. That intramuscular range is for a full general anesthetic, so this page keeps the lower figure Barash 9e ch 19 and the emergency-department series give for sedation and induction in a child. Three label points the chapters leave out: give an antisialagogue before induction; purposeless and tonic-clonic movements during ketamine anesthesia do not mean the plane is light and are not a reason for more drug; and the label does not recommend ketamine where nil per os guidance has not been followed, even though laryngeal reflexes are partly kept. Safety and effectiveness below 16 years of age are not established, so this page's pediatric dose rests on M&M 7e and on practice, not on the label. The label's only contraindications are a patient for whom a significant rise in blood pressure would be a serious hazard, and known hypersensitivity: schizophrenia, which this page lists, is not among them, and is a contraindication in the 2018 ASRA consensus for low-dose analgesic ketamine rather than in the label.",
      },
    ],
    corrections: {},
    doseSources: ["label-ketalar", "mm7-ch9", "barash9-ch19"],
    notVerified: [
      "Analgesic bolus 0.1–0.5 mg/kg IV (M&M gives infusion rates only; the label has no analgesic indication)",
      "MAOI interaction",
    ],
  },
  {
    name: "Midazolam",
    checkedOn: ON,
    sources: [...ch9, "label-midazolam-inj"],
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
      {
        title: "Gas follows: premedication 0.02–0.04 mg/kg IV, titrated",
        body: "Barash 9e Table 19-10's IV premedication dose, 0.02–0.04 mg/kg, lies within this page's 0.01–0.05 mg/kg; M&M 7e ch 9's 0.05–0.1 mg/kg is for anxiolysis just before anesthesia. M&M stresses its steep dose–response: titrate and watch ventilation.",
      },
      {
        title: "Gas follows: the label caps the sedation dose in milligrams, not per kilogram",
        body: "FDA label: for sedation a healthy adult under 60 may respond to as little as 1 mg, no more than 2.5 mg should be given over at least 2 min, and a total above 5 mg is usually unnecessary; at 60 or older, or debilitated or chronically ill, the figures are 1.5 mg over no less than 2 min, then no more than 1 mg per 2 min, with a total above 3.5 mg usually unnecessary; opioid premedication cuts the requirement by about 30%, and maintenance increments are 25% of the dose that first reached the endpoint. A weight-based sedation range of up to 0.1 mg/kg, which this page carried, works out at 7 mg in a 70 kg adult, so the label's ceiling now stands on the dose line beside the label's induction figures of 0.3–0.35 mg/kg unpremedicated and 0.15–0.35 mg/kg premedicated. M&M 7e Table 9–2's induction range of 0.1–0.4 mg/kg spans both. Children: 0.05–0.1 mg/kg from 6 months to 5 years to a total usually under 6 mg, 0.025–0.05 mg/kg from 6 to 12 years to a total usually under 10 mg, and adult dosing from 12 to 16 years.",
      },
      {
        title: "Gas follows: the boxed warning is about where you give it, not only how much",
        body: "FDA label, boxed warning: intravenous midazolam has caused respiratory depression and respiratory arrest, above all in sedation outside critical care, and where that was not recognised and treated promptly it has ended in death or hypoxic encephalopathy; it is for settings with continuous respiratory and cardiac monitoring such as pulse oximetry, with resuscitation drugs and age- and size-appropriate bag-valve-mask and intubation equipment to hand and someone skilled in airway management present; a deeply sedated child needs a dedicated person, other than the one doing the procedure, watching throughout; and with an opioid it can cause profound sedation, respiratory depression, coma and death. M&M 7e ch 9 makes the same point about titration and monitoring in milder words. The label also contraindicates acute narrow-angle glaucoma, which this page listed and the chapters do not address, and allows open-angle glaucoma only under treatment.",
      },
    ],
    corrections: {
      dose: "Sedation: 1 mg increments titrated, no more than 2.5 mg over ≥ 2 min (1.5 mg at 60+, debilitated or chronically ill); total above 5 mg (3.5 mg at 60+) usually unnecessary; Induction: 0.3–0.35 mg/kg IV, or 0.15–0.35 mg/kg if premedicated",
      pediatricDose:
        "6 months–5 years: 0.05–0.1 mg/kg IV, total usually < 6 mg; 6–12 years: 0.025–0.05 mg/kg IV, total usually < 10 mg; 12–16 years: as an adult; 0.3–0.5 mg/kg PO (premedication)",
      contraindications:
        "Known hypersensitivity, acute narrow-angle glaucoma (open-angle only under treatment), severe respiratory depression",
      notes:
        "Anxiolysis, amnesia, anticonvulsant. Boxed warning: respiratory depression and arrest, above all in sedation outside critical care; give only where respiratory and cardiac function are continuously monitored, with resuscitation drugs, age- and size-appropriate airway equipment and airway skills present, and a dedicated observer for a deeply sedated child; profound sedation, respiratory depression, coma and death with opioids. Reversal: Flumazenil.",
    },
    doseSources: ["label-midazolam-inj", "mm7-ch9", "barash9-ch19"],
    notVerified: ["Duration 15–80 min"],
  },
  {
    name: "Dexmedetomidine",
    checkedOn: ON,
    sources: [...ch9, "label-dexmedetomidine"],
    textbook: [
      {
        title: "Doses",
        body: "M&M 7e: sedation in awake adults 1 mcg/kg over 5–10 min, then 0.2–1.4 mcg/kg/h; children's premedication 1–2 mcg/kg nasally or 2.5–4 mcg/kg orally. Barash 9e ch 19: for monitored anesthesia care, 0.5–1 mcg/kg over 15 min, then 0.3–0.7 mcg/kg/h; intranasal 1 mcg/kg in children takes about 25 min to act.",
      },
      {
        title: "Effects",
        body: "A loading dose can raise blood pressure briefly with reflex bradycardia; infusions lower blood pressure and heart rate; avoid rapid boluses (M&M). Exaggerated bradycardia with β-blockers (M&M). No respiratory depression; used for awake fiberoptic intubation and awake craniotomy (M&M, Barash). Hepatic metabolism: caution in severe liver disease (M&M).",
      },
      {
        title: "Gas follows: a child needs more than an adult, and the label says how much",
        body: "FDA label, Table 2: for sedation during a non-invasive procedure a child of 1 month to under 2 years is loaded with 1.5 mcg/kg over 10 min and a child of 2 to under 18 years with 2 mcg/kg over 10 min, then the maintenance infusion starts at 1.5 mcg/kg/h and is titrated between 0.5 and 1.5 mcg/kg/h. This page carried an adult-sized pediatric dose, 0.5–1 mcg/kg loaded and 0.2–0.5 mcg/kg/h, which is between a half and a third of the label's figures, and M&M 7e ch 9 gives only the intranasal and oral premedication doses, so there was nothing on the page to correct it. Safety and effectiveness are not established under 1 month of age, nor for intensive care sedation in children at any age: those trials did not meet their primary endpoint, so the pediatric figures hold for procedures, not for the unit.",
      },
      {
        title: "Gas follows: the label lists no contraindication at all",
        body: "FDA label, section 4: \"None.\" Severe bradycardia, heart block and hypovolemia, which this page listed as contraindications, are warnings instead: clinically significant bradycardia and sinus arrest have been reported in young healthy volunteers with high vagal tone and after rapid or bolus administration; hypotension and bradycardia may be more pronounced in hypovolemia, diabetes, chronic hypertension and the elderly; and caution is asked for in advanced heart block or severe ventricular dysfunction. M&M 7e ch 9 makes the same points as cautions rather than bars. The adult dose line also moves: for procedural sedation the label loads 1 mcg/kg over 10 min (0.5 mcg/kg for a less invasive procedure such as ophthalmic surgery, and 0.5 mcg/kg over 65 years), then starts maintenance at 0.6 mcg/kg/h and titrates between 0.2 and 1 mcg/kg/h, where 0.2–0.7 mcg/kg/h, the figure this page showed, is its intensive care range.",
      },
    ],
    corrections: {
      dose: "Procedural sedation — Loading: 1 mcg/kg IV over 10 min (0.5 mcg/kg if less invasive or over 65 years); Infusion: start 0.6, range 0.2–1 mcg/kg/hr. ICU sedation: 1 mcg/kg over 10 min, then 0.2–0.7 mcg/kg/hr",
      pediatricDose:
        "Non-invasive procedures — 1 month to <2 years: 1.5 mcg/kg over 10 min; 2 to <18 years: 2 mcg/kg over 10 min; then 0.5–1.5 mcg/kg/hr (start 1.5). Not established under 1 month, or for ICU sedation at any age",
      contraindications:
        "None in the label. Cautions: bradycardia and sinus arrest (high vagal tone, rapid or bolus dosing), advanced heart block, severe ventricular dysfunction; hypotension and bradycardia worse in hypovolemia, diabetes, chronic hypertension and the elderly",
    },
    doseSources: ["label-dexmedetomidine", "mm7-ch9", "barash9-ch19"],
    notVerified: ["Potentiation of neuromuscular blockers"],
  },
  {
    name: "Lorazepam",
    checkedOn: ON,
    sources: [...ch9, "label-lorazepam-inj"],
    textbook: [
      {
        title: "Doses and kinetics",
        body: "M&M 7e Table 9–2: premedication 0.05 mg/kg orally. Well absorbed IM, peak at about 90 min; slower brain uptake and onset than midazolam; elimination half-life about 15 h with a clinical effect that often lasts longer (M&M). Long duration with inactive metabolites (Barash Table 19-8).",
      },
      {
        title: "Practical points",
        body: "Propylene glycol vehicle: pain and vein irritation on injection (M&M, Barash). Long-acting agents such as lorazepam are a poor choice for premedication before outpatient surgery (M&M).",
      },
      {
        title: "Gas follows: 2 mg, or 0.044 mg/kg, whichever is smaller",
        body: "FDA label: for sedation and relief of anxiety before anesthesia the usual intravenous dose is 2 mg in total, or 0.044 mg/kg, whichever is the smaller, which suffices for most adults and ordinarily should not be exceeded over 50 years of age; where more amnesia would help, up to 0.05 mg/kg to a total of 4 mg may be given, 15–20 min before the procedure. By the intramuscular route it is 0.05 mg/kg up to a maximum of 4 mg, deep in muscle, at least 2 h before. The single range this page carried, 0.02–0.04 mg/kg to a 4 mg maximum, read as one figure for both routes and let a 100 kg adult have 4 mg intravenously, which the label's smaller-of-the-two rule holds to 2 mg. M&M 7e Table 9–2 gives the oral premedication dose, 0.05 mg/kg, and no parenteral figure, so nothing on the page settled this. Before intravenous use the solution must be diluted with an equal volume of a compatible fluid and given no faster than 2 mg/min, with airway equipment to hand; the vehicle is polyethylene glycol 400 in propylene glycol with 2% benzyl alcohol, which is why premature infants are a contraindication.",
      },
      {
        title: "Gas follows: not recommended under 18, and hepatic disease needs no adjustment",
        body: "FDA label: there are insufficient data to support efficacy or to recommend a dose of injectable lorazepam under 18 years of age by either route, so such use is not recommended, and safety in children is not established; this page gave a pediatric dose of 0.05 mg/kg intravenously, which no source behind it supports. The label also contradicts the page's contraindication list in one place and extends it in two: no dose adjustment is needed in hepatic disease or in the elderly, so severe hepatic impairment is not a bar; severe respiratory insufficiency is one, except where a ventilated patient needs relief of anxiety; and premature infants are, because of the benzyl alcohol. Sleep apnea syndrome and acute narrow-angle glaucoma, which the page already listed, are both in the label. Its statement that the intended effects of the recommended adult dose usually last 6–8 h confirms the duration this page shows, and M&M 7e ch 9's elimination half-life of about 15 h with a longer clinical effect sits behind it.",
      },
    ],
    corrections: {
      dose: "IV: 2 mg total or 0.044 mg/kg, whichever is smaller (up to 0.05 mg/kg, max 4 mg, for more amnesia), 15–20 min before; IM: 0.05 mg/kg up to 4 mg, at least 2 h before",
      pediatricDose:
        "Not recommended under 18 years by either route (insufficient data); contraindicated in premature infants (benzyl alcohol)",
      contraindications:
        "Sensitivity to benzodiazepines or to the vehicle (polyethylene glycol, propylene glycol, benzyl alcohol), acute angle-closure glaucoma, sleep apnea syndrome, severe respiratory insufficiency (except for anxiety relief in a ventilated patient), premature infants",
      notes:
        "Longer acting than midazolam. ICU sedation. Status epilepticus: 4 mg IV at 2 mg/min at 18 years or older, repeated once after 10–15 min if seizures continue. Dilute 1:1 before IV use and give no faster than 2 mg/min. Propylene glycol toxicity with prolonged infusion; no dose adjustment needed in hepatic disease or the elderly, but halve it with probenecid or valproate.",
    },
    doseSources: ["label-lorazepam-inj", "mm7-ch9"],
    fieldSources: { notes: ["label-lorazepam-inj"] },
    notVerified: ["Onset 1–5 min IV"],
  },
];

const ch10 = ["mm7-ch10", "barash9-ch20"];
const OPIOID_SHARED =
  "All opioids depress ventilation, mainly the rate: watch respiratory rate and end-tidal CO2 rather than saturation; synergistic with propofol, benzodiazepines, barbiturates and volatile agents (M&M 7e ch 10).";

drugChecks.push(
  {
    name: "Fentanyl",
    checkedOn: ON,
    sources: [...ch10, "label-fentanyl-inj"],
    textbook: [
      {
        title: "Doses",
        body: "M&M 7e Table 10–3: intraoperative 2–50 mcg/kg IV (the range spans light to high-dose techniques); postoperative analgesia 0.5–1.5 mcg/kg IV. The chapter text (Pharmacokinetics, Absorption) gives 10–25 mcg intrathecal with local anesthetic. Barash 9e ch 20: 1.5–3 mcg/kg IV roughly halves volatile or propofol requirements; give 5–10 min before laryngoscopy or incision; infusions accumulate because the context-sensitive half-time rises with duration. Dose by ideal or lean body weight in obesity (M&M).",
      },
      {
        title: "Effects",
        body: `About 100 times as potent as morphine (Barash). Rapid large doses can cause chest wall rigidity severe enough to prevent mask ventilation; neuromuscular blockers treat it (M&M). Vagal bradycardia with larger doses (M&M). ${OPIOID_SHARED}`,
      },
      {
        title: "Gas follows: the label's bands are totals for the case, not increments",
        body: "The label doses fentanyl by the size of the operation, as a total for the whole case: 2 mcg/kg for minor but painful surgery, 2–20 mcg/kg for major surgery with ventilation expected, 20–50 mcg/kg for open heart and the longer neurosurgical and orthopedic work, and 50–100 mcg/kg, exceptionally up to 150 mcg/kg, with oxygen and a relaxant as a technique to blunt the stress response. The 1–3 mcg/kg on this page is the increment actually given, and repeated increments add up inside those bands, so the two do not disagree; M&M 7e Table 10–3's 2–50 mcg/kg is the same span read as a total. Maintenance in the label is 25–100 mcg, or up to half the loading dose, when vital signs show lightening. The label gives no infusion rate and no numeric onset, so both stay on the chapters, and for a child of 2–12 years it asks only for a reduced dose, as low as 2–3 mcg/kg, with nothing below 2 years.",
      },
    ],
    corrections: {},
    doseSources: ["label-fentanyl-inj", "mm7-ch10", "barash9-ch20"],
    notVerified: [
      "Infusion 0.5–5 mcg/kg/h (the label gives no infusion rate)",
      "Pediatric doses (the label gives only a reduced 2–3 mcg/kg from 2 to 12 years)",
      "MAOI interaction (M&M names meperidine for this)",
    ],
  },
  {
    name: "Sufentanil",
    checkedOn: ON,
    sources: [...ch10, "label-sufentanil"],
    textbook: [
      {
        title: "Doses and potency",
        body: "M&M 7e Table 10–3: intraoperative 0.25–20 mcg/kg IV; relative potency of fentanyl, sufentanil and alfentanil about 1 : 9 : 1/7. Barash 9e ch 20: about 10 times as potent as fentanyl and twice as lipophilic; stable hemodynamics and cardiac output; high therapeutic index; hepatic metabolism.",
      },
      {
        title: "Effects",
        body: `Chest wall rigidity with rapid large doses; vagal bradycardia (M&M). ${OPIOID_SHARED}`,
      },
      {
        title: "Gas follows: the ceiling is 1 mcg/kg for each hour of operating",
        body: "The label bands sufentanil by the job it is doing: 1–2 mcg/kg to begin as an analgesic adjunct in an intubated, ventilated patient, with 10–25 mcg increments as vital signs demand; 2–8 mcg/kg where more of the stress response is to be obtunded; and 8–30 mcg/kg as the primary anesthetic with 100% oxygen and a relaxant. In the adjunct bands it asks that the total not exceed 1 mcg/kg for each hour of expected surgical time, which is the useful ceiling and which this page's 0.5–1 mcg/kg/hr infusion already respects; the 0.1–0.5 mcg/kg bolus here is an increment inside those totals, as M&M 7e Table 10–3's 0.25–20 mcg/kg is the whole span. For a child under 12 the label gives one dose only, 10–25 mcg/kg with 100% oxygen for cardiovascular surgery, so this page's 0.1–0.3 mcg/kg rests on the chapters. It also carries an epidural dose this page has never had: 10–15 mcg with 10 mL of bupivacaine 0.125%, mixed before injection, repeatable twice at intervals of at least an hour until delivery.",
      },
    ],
    corrections: {},
    doseSources: ["label-sufentanil", "mm7-ch10", "barash9-ch20"],
    notVerified: [
      "Infusion 0.5–1 mcg/kg/h (the label gives a 1 mcg/kg/hr total ceiling, not a rate)",
      "Pediatric 0.1–0.3 mcg/kg (the label's only pediatric dose is 10–25 mcg/kg for cardiac surgery)",
      "“Highest mu-selectivity”",
    ],
  },
  {
    name: "Remifentanil",
    checkedOn: ON,
    sources: [...ch10, "label-ultiva"],
    textbook: [
      {
        title: "Doses",
        body: "M&M 7e Table 10–3: loading 1 mcg/kg IV; maintenance infusion 0.05–2 mcg/kg/min; postoperative analgesia or sedation 0.05–0.3 mcg/kg/min. Barash 9e ch 20: a bolus is often unnecessary; if needed, 0.5–1 mcg/kg over 1–2 min; spontaneous breathing is feasible below about 0.1–0.2 mcg/kg/min only with close monitoring; blood pressure and heart rate often fall 30–40% between intubation and incision unless the rate is reduced.",
      },
      {
        title: "Kinetics",
        body: "Hydrolysed by nonspecific esterases in red cells and tissue; half-time about 3 min whatever the infusion length (M&M), context-sensitive half-time about 2 min (Barash); no dose change for liver failure or pseudocholinesterase deficiency (M&M). Large infusions can cause acute tolerance and more postoperative pain; give longer-acting analgesia (for example morphine 30–45 min before the end) (M&M, Barash).",
      },
      {
        title: "Gas follows: 0.5–1 mcg/kg/min is a rate, and children need more",
        body: "The label's 0.5–1 mcg/kg/min is the induction infusion rate, not a bolus; its only bolus is 1 mcg/kg over 30–60 s, and then only when intubation is to follow within 8 min of the infusion starting. Barash 9e ch 20 agrees that a bolus is often unnecessary and gives 0.5–1 mcg/kg when one is used, so this page's bolus stands. The label's pediatric rates are higher than this page's: 0.25 mcg/kg/min (range 0.05–1.3) from 1 to 12 years and 0.4 mcg/kg/min (range 0.4–1.0) from birth to 2 months. It also confirms the glycine vehicle and the epidural and intrathecal contraindication.",
      },
    ],
    corrections: {},
    doseSources: ["mm7-ch10", "label-ultiva"],
    notVerified: [
      "Pediatric infusion 0.05–0.25 mcg/kg/min (the label gives 0.05–1.3 mcg/kg/min from 1 to 12 years)",
    ],
  },
  {
    name: "Morphine",
    checkedOn: ON,
    sources: [...ch10, "label-morphine-inj", "label-duramorph"],
    textbook: [
      {
        title: "Doses",
        body: "M&M 7e Table 10–3: postoperative analgesia 0.03–0.15 mg/kg IV or 0.05–0.2 mg/kg IM. The chapter text (Pharmacokinetics, Absorption) gives 0.1–0.5 mg intrathecal for 12–18 h of analgesia. Barash 9e ch 20: peak analgesia lags peak plasma level by 1–2 h, so give 0.15–0.2 mg/kg at least 60 min before the end of surgery, then 2 mg every 5–10 min in recovery; a PCA of 1 mg with a 5-min lockout and at most 24 mg per 4 h.",
      },
      {
        title: "Kidneys and histamine",
        body: "Metabolized to morphine-3- and morphine-6-glucuronide; M6G is a full mu agonist that accumulates in renal failure, causing sedation and respiratory depression (M&M, Barash). Bolus doses release histamine, which can lower vascular resistance and blood pressure and cause bronchospasm in susceptible patients; slow injection reduces it (M&M).",
      },
      {
        title: "Gas follows: intrathecal morphine is 0.2–1 mg, and given once",
        body: "The DURAMORPH label gives a single intrathecal injection of 0.2–1 mg, about a tenth of the epidural dose, for up to 24 hours of relief, and does not recommend repeating it; this page carried 0.1–0.3 mg, whose top is well below the label's, while the text of M&M 7e ch 10 gives 0.1–0.5 mg. Epidurally the label starts at 5 mg in the lumbar region, adds 1–2 mg if an hour brings no relief, and stops at 10 mg in 24 hours. Neuraxial use is kept to the lumbar area, the epidural route is preferred to the intrathecal one, and the patient is watched in a fully equipped and staffed place for at least 24 hours, because a single neuraxial dose can depress breathing a day later; naloxone 0.6 mg/hr for 24 hours may soften intrathecal side effects. Intravenously the two labels differ: the preservative-free vial starts at 0.1–0.2 mg/kg every 4 hours, DURAMORPH at 2–10 mg per 70 kg, which contains this page's 0.05–0.1 mg/kg.",
      },
      {
        title: "Gas follows: the label bars morphine in ileus, not in renal failure",
        body: "The label's contraindications are significant respiratory depression; acute or severe asthma in an unmonitored setting or without resuscitative equipment; an MAOI now or in the last 14 days; known or suspected gastrointestinal obstruction, paralytic ileus included; and hypersensitivity. Renal failure, which this page listed as a contraindication, is not one of them, although M&M 7e ch 10 and Barash 9e ch 20 both describe morphine-6-glucuronide accumulating there, so it stays as the first caution. The asthma line is narrower than it looks: the bar is on giving morphine without monitoring or resuscitation to hand, not on asthma itself. The label also asks for slow injection, since a rapid one can cause chest wall rigidity.",
      },
    ],
    // D-86 (V-D52v, V-D52w): the DURAMORPH intrathecal range replaces v1's 0.1-0.3 mg, and the label's contraindications
    // replace a list that had renal failure as a bar; both from a direct read of the labels in the main tree.
    corrections: {
      contraindications:
        "Significant respiratory depression; acute or severe asthma without monitoring and resuscitation to hand; an MAOI now or within 14 days; gastrointestinal obstruction or paralytic ileus; hypersensitivity. Cautions: renal failure (M6G accumulates)",
      notes:
        "Histamine release → hypotension/bronchospasm. Active metabolite (M6G) accumulates in renal failure. Intrathecal: a single 0.2–1 mg injection (M&M gives 0.1–0.5 mg), not repeated; epidural 5 mg lumbar, then 1–2 mg, up to 10 mg a day.",
    },
    doseSources: ["label-duramorph", "label-morphine-inj", "mm7-ch10", "barash9-ch20"],
    fieldSources: { notes: ["label-duramorph", "mm7-ch10"] },
    notVerified: [
      "PCA 1–2 mg every 8–10 min (Barash gives 1 mg, 5-min lockout; no label read has a PCA regimen)",
      "Pediatric 0.05–0.1 mg/kg every 2–4 h (neither label gives a pediatric dose)",
      "“Mu > kappa”",
    ],
  },
  {
    name: "Hydromorphone",
    checkedOn: ON,
    sources: [...ch10, "lit-dinges2022", "lit-quigley2002", "label-dilaudid-inj"],
    textbook: [
      {
        title: "Doses",
        body: "M&M 7e Table 10–3: postoperative analgesia 0.01–0.02 mg/kg IV or 0.02–0.04 mg/kg IM. The chapter text (Pharmacokinetics, Absorption) gives 0.05–0.2 mg intrathecal for 12–18 h of analgesia.",
      },
      {
        title: "Effects",
        body: `Conjugated in the liver to hydromorphone-3-glucuronide (M&M). Bolus doses can release histamine and lower blood pressure (M&M). ${OPIOID_SHARED}`,
      },
      {
        title: "Gas follows: about 6 times morphine IV",
        body: "The M&M and Barash chapters checked here give no ratio. A network meta-analysis of 52 randomized trials of IV patient-controlled analgesia found hydromorphone about 6 times as potent as morphine (95% CI 5.0–8.4) by total use (Dinges 2022), which fits this page's 5–7 times. An earlier Cochrane review found the ratio unsettled (Quigley 2002), so convert with care.",
      },
      {
        title: "Gas follows: start lower in the elderly and in renal or hepatic impairment",
        body: "The M&M chapter gives no dose reduction for impaired organs. The US label does: start an opioid-naive adult at 0.2–1 mg IV every 2–3 h, given slowly over at least 2–3 min, lower the first dose in the elderly or debilitated (which may mean 0.2 mg), and start at a quarter to a half of that dose in hepatic or renal impairment, titrating under close watch. This page's 0.2–1 mg every 3–4 h sits inside the label's amount and is given less often. The label says safety and effectiveness in children have not been established, so this page's pediatric line rests on the textbooks, not on it.",
      },
    ],
    corrections: {},
    doseSources: ["mm7-ch10", "label-dilaudid-inj"],
    notVerified: [
      "Neuroexcitatory metabolite in renal failure",
      "PCA settings",
      "“Less histamine release than morphine” (M&M lists hydromorphone among histamine releasers without comparing)",
    ],
  },
  {
    name: "Alfentanil",
    checkedOn: ON,
    sources: [...ch10, "label-alfenta"],
    textbook: [
      {
        title: "Doses",
        body: "M&M 7e Table 10–3: intraoperative 8–100 mcg/kg IV; maintenance infusion 0.5–3 mcg/kg/min.",
      },
      {
        title: "Kinetics and interactions",
        body: "Faster onset and shorter action than fentanyl after a bolus despite lower lipid solubility, because of its large non-ionized fraction and small volume of distribution (M&M). Metabolized by CYP3A4 and 3A5; variable clearance (Barash). Erythromycin impairs its clearance and prolongs its half-life (M&M).",
      },
      {
        title: "Gas follows: the label has no dose for a child",
        body: "The label's adult doses match this page exactly: induction of analgesia 8–20 mcg/kg, total 8–40 mcg/kg for procedures lasting up to 30 min, infusion 0.5–3 mcg/kg/min with nitrous oxide and oxygen. For children it says only that clinical data to support its use under 12 years of age are not available, so this page's 10–20 mcg/kg pediatric bolus rests on the M&M chapter and on practice, not on the label. The label is also old — it is the only injectable alfentanil label on DailyMed and its text was last revised in 2005.",
      },
    ],
    corrections: {},
    doseSources: ["mm7-ch10", "label-alfenta"],
    notVerified: [
      "Context-sensitive half-time “10 times shorter” than fentanyl",
      "Pediatric 10–20 mcg/kg (the label gives no dose under 12 years)",
    ],
  },
  {
    name: "Methadone",
    checkedOn: ON,
    sources: [...ch10, "lit-eap2002", "label-methadone-inj"],
    textbook: [
      {
        title: "What the chapters say",
        body: "Effective orally (M&M). Metabolized to an inactive form mainly by CYP2B6, which varies between people; oral bioavailability 60–95%, high potency, long and variable duration; useful IV in a monitored perioperative setting, but many deaths have followed oral use for chronic pain because of its long, unpredictable action (Barash 9e ch 20).",
      },
      {
        title: "Gas follows: half-life about a day, ranging 5–130 h",
        body: "Barash calls its duration long and variable without a number. The US injection label gives a terminal half-life of 8–59 h after one IV dose and notes that methadone held in the liver and tissues can prolong its action; a pharmacokinetic review gives a mean of about 22 h with a range of 5–130 h, about 40 h for the active R-form (Eap 2002). The app's earlier 24–60 h did not show how short or long it can be; accumulation over days is the risk.",
      },
      {
        title: "Gas follows: one dose relieves pain for 4–8 h; it is the half-life that runs for days",
        body: "The injection label separates the two clocks this page ran together: a single dose relieves pain for 4–8 hours, while the plasma half-life is 8–59 hours, so with repeated doses methadone accumulates, its potency rises, and full effect takes 3–5 days to reach. Its one parenteral regimen is for opioid-naive adults, 2.5–10 mg IV every 8–12 hours titrated slowly, with oral doses converted to IV at 2:1; the single 0.1–0.2 mg/kg intraoperative dose on this page is not in the label and rests on trials, not on the chapters (Barash 9e ch 20 calls it useful IV in a monitored setting without a dose). The label's contraindications are significant respiratory depression, unmonitored or unequipped acute asthma, gastrointestinal obstruction including ileus, and hypersensitivity; QT prolongation and torsades are its boxed warning, not a contraindication, and safety under 18 years is not established.",
      },
      {
        title: "Gas follows: five liver enzymes clear it, and its NMDA action is uncertain",
        body: "The label names five cytochrome P450 enzymes that clear methadone, CYP3A4, CYP2B6, CYP2C19, CYP2C9 and CYP2D6, so this page's CYP3A4 and 2D6 are two of them and Barash 9e ch 20's CYP2B6 is a third; an inhibitor of any of the five can raise levels and deepen respiratory depression, most dangerously when it is added after the dose is set. It says only that some data show methadone blocks the NMDA receptor and that the contribution of that to pain relief is unknown, and its QT warning is the boxed one. The serotonin and noradrenaline reuptake inhibition this page lists is not in the label.",
      },
    ],
    // D-86 (item 353): the half-life range follows the label and Eap 2002, wider than v1's 24–60 h.
    // D-86 (V-D52u, run 144): duration, contraindications and the pediatric line follow the injection label.
    corrections: {
      duration:
        "Analgesia 4–8 h after a single dose (label); repeated doses accumulate (half-life 8–59 h)",
      contraindications:
        "Significant respiratory depression; acute or severe asthma without monitoring or resuscitation to hand; gastrointestinal obstruction or ileus; hypersensitivity. Cautions (boxed warning): QTc above 500 ms or other QT-prolonging drugs",
      pediatricDose: "Not established under 18 years (label)",
      notes:
        "Long, variable half-life (8–59 h after one IV dose by the label; 5–130 h in reviews, mean about 22 h) risks accumulation over days. QTc prolongation. Excellent for opioid-tolerant patients intraop. Non-linear equianalgesic conversion.",
    },
    doseSources: ["label-methadone-inj", "barash9-ch20"],
    notVerified: [
      "IV dose 0.1–0.2 mg/kg (not in the label; intraoperative trials)",
      "Serotonin and noradrenaline reuptake inhibition (not in the label)",
    ],
  },
  {
    name: "Meperidine (Demerol)",
    checkedOn: ON,
    sources: [...ch10, "lit-kranke2002", "ehrenwerth2-ch14", "label-demerol"],
    textbook: [
      {
        title: "Shivering",
        body: "Meperidine 10–25 mg IV is more effective than morphine or fentanyl for postoperative shivering and appears to be the best agent for it (M&M 7e ch 10).",
      },
      {
        title: "Gas follows: 12.5–25 mg IV for shivering",
        body: "In a systematic review of 20 placebo-controlled trials (Kranke 2002), meperidine 25 mg IV stopped postoperative shivering within 5 min with a number needed to treat of 1.3, level with clonidine 150 mcg as the best result; the review reports its meperidine results for 25 mg. M&M 7e ch 10 gives 10–25 mg and Ehrenwerth 2e ch 14 gives 12.5–25 mg. The app's earlier 25–50 mg reached twice the studied dose in a drug whose metabolite causes seizures.",
      },
      {
        title: "Cautions",
        body: "With monoamine oxidase inhibitors it can cause hemodynamic instability, hyperpyrexia, coma, respiratory arrest or death. Its metabolite normeperidine can cause seizures, which naloxone does not reverse, more likely with renal dysfunction. It tends to raise heart rate (atropine-like structure), releases histamine and can cause bronchospasm (M&M).",
      },
      {
        title: "Gas follows: the label doses children, and names SSRIs",
        body: "The Demerol label gives children a dose, 0.5–0.8 mg/lb (about 1.1–1.8 mg/kg) intramuscularly or subcutaneously up to the adult dose every 3–4 hours, where this page said only that it is not recommended; the normeperidine seizures M&M 7e ch 10 describes, worse in renal failure, are the reason for caution with repeated doses at any age. For adults the label gives 50–150 mg intramuscularly or subcutaneously every 3–4 hours, and intravenously repeated slow small doses or a dilute infusion, titrated; this page's 0.5–1 mg/kg (35–70 mg at 70 kg) sits at the bottom of that range. It contraindicates meperidine with a current or recent MAO inhibitor and warns of serotonin syndrome with serotonergic drugs, naming SSRIs and SNRIs, which settles the SSRI interaction this page lists.",
      },
    ],
    // D-86 (item 344): shivering dose follows M&M 7e ch 10 and Kranke 2002 (25 mg); 50 mg is twice the studied dose.
    // D-86 (V-D52f1, run 144): the label gives a pediatric dose, so "Not recommended" becomes the label's.
    corrections: {
      dose:
        "Shivering: 12.5–25 mg IV (25 mg is the studied dose); Analgesic: 0.5–1 mg/kg IM/IV",
      pediatricDose:
        "Label: 0.5–0.8 mg/lb (about 1.1–1.8 mg/kg) IM or SC every 3–4 h, up to the adult dose; normeperidine seizures limit repeated doses (M&M)",
    },
    notVerified: [
      "Analgesic 0.5–1 mg/kg (the label doses adults 50–150 mg, not per kilogram)",
      "Onset and duration (not in the label)",
    ],
    doseSources: ["mm7-ch10", "lit-kranke2002", "ehrenwerth2-ch14", "label-demerol"],
    fieldSources: { pediatricDose: ["label-demerol", "mm7-ch10"] },
  },
);

const nmb = ["mm7-ch11", "mm7-ch12", "barash9-ch21"];
const nmbSugammadex = [...nmb, "lit-abrishami2009", "lit-hristovska2017"];
const NMB_SHARED =
  "Volatile agents lower nondepolarizer requirements by at least 15% (desflurane > sevoflurane > isoflurane); aminoglycosides, magnesium, hypothermia, hypokalemia, hypocalcemia and respiratory acidosis deepen or prolong block (M&M 7e ch 11–12). Residual paralysis is common: clinical tests are insensitive, and only quantitative monitoring confirms a train-of-four ratio ≥ 0.9 (Barash 9e ch 21).";

drugChecks.push(
  {
    name: "Succinylcholine",
    checkedOn: ON,
    sources: [...nmb, "label-quelicin"],
    textbook: [
      {
        title: "Doses",
        body: "M&M 7e Table 11–6: intubating dose 1.0 mg/kg, onset 0.5 min, duration 5–10 min. Barash 9e ch 21: 1.0–1.5 mg/kg; children 1.5–2 mg/kg, up to 3 mg/kg in infants; use actual body weight in obesity; raise to up to 2 mg/kg after a defasciculating dose. Intramuscular use is for when IV access is lacking; onset is delayed, and in children 4–5 mg/kg IM does not always give complete paralysis (M&M).",
      },
      {
        title: "Potassium and other risks",
        body: "Raises potassium by about 0.5 mEq/L normally; life-threatening rises after burns, denervation, prolonged immobilization, severe trauma and myopathies, with risk minimal in the first 2 days after burn or spinal cord injury and peaking at 7–10 days (M&M); Barash places the burn risk from more than 24 h. Pretreatment does not prevent it (M&M, Barash). FDA boxed warning against routine pediatric use (undiagnosed myopathy). Malignant hyperthermia trigger; bradycardia and asystole, more in children and with repeat doses; anaphylaxis about 1 in 10,000 (Barash). Atypical pseudocholinesterase prolongs block (dibucaine number); neostigmine also inhibits pseudocholinesterase and prolongs succinylcholine (Barash).",
      },
      {
        title: "Gas follows: IM up to 3–4 mg/kg, no more than 150 mg",
        body: "The US label allows up to 3–4 mg/kg IM in infants, children or adults when no vein is available, no more than 150 mg in all, with onset in about 2–3 min. M&M notes that in children 4–5 mg/kg IM does not always give complete paralysis.",
      },
    ],
    // D-86 (V-D52f2): the label caps an IM dose at 150 mg in all.
    corrections: {
      dose:
        "1–1.5 mg/kg IV (RSI); IM when no vein: 3–4 mg/kg, max 150 mg total (onset 2–3 min)",
    },
    notVerified: [
      "The pediatric rule stays as decided in D-30",
    ],
    doseSources: ["barash9-ch21", "label-quelicin"],
  },
  {
    name: "Rocuronium",
    checkedOn: ON,
    sources: [...nmb, "label-rocuronium"],
    textbook: [
      {
        title: "Doses",
        body: "M&M 7e: intubation 0.45–0.9 mg/kg (Table 11–6: 0.8 mg/kg, onset 1.5 min, duration 35–75 min); rapid sequence 0.9–1.2 mg/kg with onset near succinylcholine (60–90 s); maintenance boluses 0.15 mg/kg; infusion 5–12 mcg/kg/min; IM 1 mg/kg in infants or 2 mg/kg in children works in 3–6 min. Barash 9e: 1.2 mg/kg for rapid sequence; sugammadex 16 mg/kg 3 min later can end the block.",
      },
      {
        title: "Clearance",
        body: `Not metabolized; mostly biliary, slightly renal: little change in renal failure, modestly longer with severe liver failure, pregnancy and old age; women about 30% more sensitive to steroidal relaxants (M&M). Slight vagolytic tendency (M&M). ${NMB_SHARED}`,
      },
      {
        title: "Gas follows: the label gives an infusion rate, this page does not",
        body: "The label's initial dose is 0.6 mg/kg for any anesthetic and 0.6–1.2 mg/kg for rapid sequence, so this page's range matches it. Two things the page leaves out: maintenance may be 0.1, 0.15 or 0.2 mg/kg at 25% recovery of T1 (three twitches), giving a median 12, 17 or 24 min more block; and a continuous infusion runs from 12 mcg/kg/min at 10% recovery, with trial rates of 4–16 mcg/kg/min, close to M&M 7e's 5–12 mcg/kg/min. In the ICU, 8 mcg/kg/min held relaxation for 6–12 h.",
      },
    ],
    corrections: {},
    doseSources: ["mm7-ch11", "label-rocuronium"],
    fieldSources: { notes: ["label-rocuronium", "mm7-ch11"] },
    notVerified: ["Pediatric 0.6 mg/kg IV"],
  },
  {
    name: "Cisatracurium",
    checkedOn: ON,
    sources: [...nmb, "label-cisatracurium"],
    textbook: [
      {
        title: "Doses",
        body: "M&M 7e: intubation 0.1–0.15 mg/kg within 2 min (Table 11–6: 0.2 mg/kg, onset 2–3 min, duration 40–75 min); maintenance boluses 0.02 mg/kg; infusion 1–2 mcg/kg/min. Refrigerate; use within 21 days at room temperature (M&M).",
      },
      {
        title: "Clearance and effects",
        body: `Hofmann elimination in plasma, independent of kidney and liver failure; less laudanosine than atracurium for the same block; no consistent histamine release and no heart rate or blood pressure change even at 8 times ED95 (M&M). Not reversed by sugammadex (M&M, Barash). ${NMB_SHARED}`,
      },
      {
        title: "Gas follows: 0.02 mg/kg is the ceiling in neuromuscular disease",
        body: "The label's intubating dose, 0.15–0.2 mg/kg with a propofol or thiopental induction, matches this page, and doses up to 0.4 mg/kg have been given safely, including in serious cardiovascular disease. Two cautions neither this page nor the M&M table carries: in neuromuscular disease (myasthenia gravis, myasthenic syndrome, carcinomatosis) the maximum initial bolus is 0.02 mg/kg, a tenth of the usual dose; and in the elderly or in end-stage renal disease maximum block comes about a minute later, so wait at least a minute longer before intubating. An infusion starts at 3 mcg/kg/min and is then cut to this page's 1–2 mcg/kg/min.",
      },
    ],
    corrections: {},
    doseSources: ["mm7-ch11", "label-cisatracurium"],
    notVerified: ["Pediatric 0.1–0.15 mg/kg"],
  },
  {
    name: "Vecuronium",
    checkedOn: ON,
    sources: [...nmb, "label-vecuronium"],
    textbook: [
      {
        title: "Doses",
        body: "M&M 7e: intubation 0.08–0.12 mg/kg (Table 11–6: 0.12 mg/kg, onset 2–3 min, duration 45–90 min); 0.04 mg/kg then 0.01 mg/kg every 15–20 min, or 1–2 mcg/kg/min, for maintenance.",
      },
      {
        title: "Clearance and effects",
        body: `Mostly biliary, 25% renal: moderately prolonged in kidney failure; liver failure prolongs block, though usually not much unless more than 0.15 mg/kg is given; women and postpartum patients more sensitive (M&M). No cardiovascular effects even at 0.28 mg/kg, but can deepen opioid bradycardia. Long ICU use can leave prolonged weakness from the active 3-hydroxy metabolite (M&M). Sugammadex reverses it, less tightly than rocuronium (Barash). ${NMB_SHARED}`,
      },
      {
        title: "Gas follows: about 25–50 min after 0.1 mg/kg",
        body: "Barash 9e Table 21-1 gives a clinical duration of 25–50 min after the 0.1 mg/kg intubating dose, with a recovery index (25% to 75%) of 10–25 min. This page's 25–40 min lies inside that range; M&M's 45–90 min follows a larger dose, 0.12 mg/kg. Duration varies even in healthy patients and lengthens with liver disease and repeat doses, so the monitor decides.",
      },
      {
        title: "Gas follows: the label matches this page",
        body: "The label gives 0.08–0.1 mg/kg for intubation (1.4–1.75 times the ED90), good or excellent non-emergency intubating conditions in 2.5–3 min, and a first maintenance dose of 0.01–0.015 mg/kg generally needed 25–40 min later under balanced anesthesia — the same numbers as this page, including its duration. M&M 7e's longer figures follow its larger 0.12 mg/kg dose.",
      },
    ],
    corrections: {},
    doseSources: ["mm7-ch11", "label-vecuronium"],
    notVerified: [
      "Pediatric 0.1 mg/kg",
    ],
  },
  {
    name: "Pancuronium",
    checkedOn: ON,
    sources: nmb,
    textbook: [
      {
        title: "Doses",
        body: "M&M 7e: intubation 0.08–0.12 mg/kg in 2–3 min (Table 11–6: duration 60–120 min); 0.04 mg/kg then 0.01 mg/kg every 20–40 min for maintenance; children may need more.",
      },
      {
        title: "Effects",
        body: `Mainly renal (40%), so kidney failure prolongs block; cirrhosis needs a larger first dose but less maintenance (M&M). Vagal block and sympathetic stimulation raise heart rate and blood pressure: caution in coronary disease, hypertrophic cardiomyopathy and aortic stenosis; arrhythmias with tricyclics (M&M). ${NMB_SHARED}`,
      },
      {
        title: "Gas follows: no current US label to check it against",
        body: "A DailyMed search for pancuronium and for pancuronium bromide, made when this page was checked, returned no label at all: the drug is no longer marketed in the United States, which is why this page calls its cardiac use historical. Its doses therefore rest on the M&M chapter alone, not on a label, and a resident is unlikely to find a vial.",
      },
    ],
    corrections: {},
    notVerified: ["Bradycardia as a contraindication", "Pediatric 0.1 mg/kg"],
  },
  {
    name: "Neostigmine",
    checkedOn: ON,
    sources: [...nmb, "lit-schaller2010", "lit-fuchsbuder2023", "label-bloxiverz"],
    textbook: [
      {
        title: "Doses",
        body: "M&M 7e Table 12–3: 0.04–0.08 mg/kg, maximum 0.08 mg/kg or 5 mg; effect in 5 min, peak at 10 min, lasting over 1 h; glycopyrrolate 0.2 mg (or atropine 0.4 mg) per mg. Barash 9e ch 21: shallow block (count 4, ratio < 0.4) 40–50 mcg/kg; minimal block (count 4 without fade, ratio ≥ 0.4) 15–30 mcg/kg; ratio above 0.6, 10–20 mcg/kg; more than 50 mcg/kg is not recommended at any depth.",
      },
      {
        title: "Gas follows: no more than 50 mcg/kg, dosed by depth",
        body: "Gas follows Barash 9e ch 21: 40–50 mcg/kg from a shallow block, 15–30 mcg/kg from minimal block, 10–20 mcg/kg above a ratio of 0.6; larger doses add nothing. In a randomized dose-finding trial, 34 mcg/kg brought a ratio of 0.5 to 0.9 or more within 5 min (Schaller 2010). The ESAIC 2023 guideline advises starting neostigmine only above a ratio of 0.2 and monitoring until it passes 0.9. The US label allows 0.03–0.07 mg/kg (0.07 for deeper block or vecuronium), maximum 0.07 mg/kg or 5 mg; the app's earlier 0.03–0.07 mg/kg followed the label. M&M's maximum is 0.08 mg/kg.",
      },
      {
        title: "When it works",
        body: "Neostigmine has a ceiling effect: it cannot reliably bring a moderate block (count 1–3) to a ratio ≥ 0.9, and even from a shallow block no dose guarantees it within 10 min; it is highly effective only from minimal block. If the ratio is not ≥ 0.9 about 10 min after it, the block was too deep (Barash 9e ch 21).",
      },
    ],
    // D-86 (item 350): the dose follows Barash 9e ch 21 by depth; the label's 0.07 mg/kg or 5 mg stays named as its ceiling.
    corrections: {
      dose: "By depth, always with an anticholinergic: minimal block (TOF 4 without fade, ratio ≥ 0.4) 0.015–0.03 mg/kg IV; shallow block (TOF 4, ratio < 0.4) 0.04–0.05 mg/kg IV; little gain above 0.05 mg/kg (label maximum 0.07 mg/kg or 5 mg, whichever is less)",
      notes:
        "Give with glycopyrrolate (0.2 mg per 1 mg neostigmine) to block muscarinic side effects. Max 5 mg. Reliable only from minimal block (train-of-four count 4 without fade, or ratio ≥ 0.4); from deeper block, including a count of 2–3, it often does not reach a ratio ≥ 0.9, so confirm recovery with quantitative monitoring before extubation (sugammadex reverses deeper rocuronium or vecuronium block). PONV risk.",
    },
    notVerified: [
      "Pediatric 0.04–0.08 mg/kg with atropine 0.02 mg/kg",
      "Asthma as a relative contraindication",
    ],
    doseSources: ["barash9-ch21", "lit-fuchsbuder2023", "label-bloxiverz"],
    fieldSources: { notes: ["label-bloxiverz", "mm7-ch12"] },
  },
  {
    name: "Sugammadex",
    checkedOn: ON,
    sources: nmbSugammadex,
    textbook: [
      {
        title: "Doses by depth of block",
        body: "Barash 9e ch 21: train-of-four count 2 or more, 2 mg/kg (ratio ≥ 0.9 in 2–4 min for most adults and children; longer in some older patients); count 1 to posttetanic count 1, 4 mg/kg; immediate reversal of a rapid-sequence dose (rocuronium up to 1.2 mg/kg), 16 mg/kg. Dose by actual body weight in obesity. M&M 7e ch 12: 8 mg/kg 3 min after rocuronium 0.6 mg/kg restored a ratio of 0.9 within 2 min.",
      },
      {
        title: "Cautions",
        body: "Binds rocuronium > vecuronium >> pancuronium; no effect on cisatracurium or other benzylisoquinolines; a later steroidal relaxant may be less effective (M&M, Barash). Renally cleared: not recommended with creatinine clearance < 30 mL/min (M&M); high-flux dialysis removes it (Barash). Hormonal contraceptives: use a non-hormonal method for 7 days (M&M). Toremifene, flucloxacillin and fusidic acid bind it; aPTT rises briefly; anaphylaxis usually within 4 min (Barash). Reversal is not always complete: monitor objectively (Barash).",
      },
      {
        title: "Gas follows: the dose matches the depth of block",
        body: "Changed from the app's earlier “2–4 mg/kg for TOF ≥ 2”. Two Cochrane reviews tested 2 mg/kg at reappearance of the second twitch, 4 mg/kg at a post-tetanic count of 1–5, and 16 mg/kg 3–5 min after rocuronium (Abrishami 2009; Hristovska 2017), the same steps Barash 9e ch 21 gives. 4 mg/kg belongs to deep block, not to a count of 2 or more.",
      },
    ],
    // V-D52f2 (D-52): v1 put 4 mg/kg in the TOF ≥ 2 band; Barash 9e ch 21 and the Cochrane reviews dose by depth.
    corrections: {
      dose: "Moderate block (TOF count ≥ 2): 2 mg/kg IV; deep block (count 0–1, post-tetanic count ≥ 1): 4 mg/kg IV; immediate reversal: 16 mg/kg IV",
    },
    notVerified: ["Pediatric dosing “same as adult”"],
    doseSources: ["barash9-ch21", "lit-hristovska2017", "lit-abrishami2009"],
  },
);

const vaso = ["mm7-ch14", "barash9-ch13"];

drugChecks.push(
  {
    name: "Epinephrine",
    checkedOn: ON,
    sources: [...vaso, "lit-cardona2020", "lit-holden2018", "aha2025-acls", "aha2025-pals", "label-epinephrine"],
    textbook: [
      {
        title: "Doses",
        body: "M&M 7e ch 14: cardiac arrest or shock 0.5–1 mg IV; major anaphylaxis 100–500 mcg IV, repeated, then an infusion; infusion 2–20 mcg/min (about 0.03–0.3 mcg/kg/min), for example 1 mg in 250 mL (4 mcg/mL). Concentrations: 1 mg/mL (1:1000), 0.1 mg/mL (1:10,000), 10 mcg/mL (1:100,000) for children.",
      },
      {
        title: "Effects",
        body: "β1: contractility, rate and oxygen demand rise; α1: higher aortic diastolic and coronary perfusion pressure, lower splanchnic and renal flow; β2: bronchodilation, and low-dose infusions can lower diastolic pressure. Risks: myocardial ischemia, ventricular arrhythmias (worse with volatile agents), cerebral hemorrhage (M&M). No tachyphylaxis because it acts directly; with α1 blockade it causes tachycardia and hypotension (Barash 9e ch 13).",
      },
      {
        title: "Gas follows: anaphylaxis IM 0.01 mg/kg, up to 0.5 mg",
        body: "World Allergy Organization guidance (Cardona 2020): 0.01 mg/kg of 1 mg/mL (1:1000) epinephrine IM into the anterolateral thigh, up to 0.5 mg, repeated every 5–15 min if symptoms persist; simplified, 0.01 mg/kg under 10 kg, 0.15 mg at 1–5 years, 0.3 mg at 6–12 years and 0.5 mg for teenagers and adults. This page's 0.3–0.5 mg IM fits older children and adults. IV boluses can cause fatal arrhythmias; the guidance reserves IV epinephrine for monitored patients and experienced staff, preferably as an infusion, which is the anesthetized patient's case (M&M 7e ch 14: 100–500 mcg IV for major anaphylaxis). No source read gives a dose for the 10–20 mcg vasopressor bolus, so it stays as this page has it: the AHA 2025 Part 9 text says push-dose epinephrine is used for peri-arrest hypotension and gives no dose, while warning that it needs careful attention to correct dosing because medication errors and adverse hemodynamic effects have been reported; bolus-dose vasopressors have no outcome data over infusions, and preparation errors are their main risk (Holden 2018).",
      },
      {
        title: "Gas follows: under 30 kg the IM dose stops at 0.3 mg",
        body: "The label gives 0.3–0.5 mg intramuscularly or subcutaneously into the anterolateral thigh for anaphylaxis in adults and children of 30 kg or more, repeated every 5–10 min, with no more than 0.5 mg in any one injection, and 0.01 mg/kg up to 0.3 mg below 30 kg; the deltoid is not recommended. This page carried 0.01 mg/kg with a 0.5 mg cap for every child, which is the adult ceiling, and the label and the World Allergy Organization (Cardona 2020) agree on 0.3 mg for the small child. For the low blood pressure of septic shock the label infuses 0.05–2 mcg/kg/min, adjusted every 10–15 min in steps of 0.05–0.2, from 1 mg diluted in 1,000 mL of 5% dextrose, and asks that saline alone not be the diluent; its ceiling is far above this page's 0.3 mcg/kg/min and M&M 7e ch 14's 2–20 mcg/min.",
      },
    ],
    // D-86 (V-D52u): the label caps the weight-based IM dose at 0.3 mg under 30 kg, not at the adult 0.5 mg.
    corrections: {
      pediatricDose:
        "ACLS: 0.01 mg/kg IV; Anaphylaxis: 0.01 mg/kg IM up to 0.3 mg under 30 kg, then 0.3–0.5 mg IM, no more than 0.5 mg per injection",
    },
    doseSources: ["label-epinephrine", "mm7-ch14", "lit-cardona2020", "aha2025-acls"],
    // S-150: the 0.01 mg/kg IV arrest dose is the 2025 AHA/AAP one; the label gives no arrest dose.
    fieldSources: { pediatricDose: ["label-epinephrine", "aha2025-pals", "mm7-ch14"] },
    notVerified: ["Vasopressor bolus 10–20 mcg"],
  },
  {
    name: "Phenylephrine",
    checkedOn: ON,
    sources: [...vaso, "label-phenylephrine-inj"],
    textbook: [
      {
        title: "Doses",
        body: "M&M 7e ch 14: 50–100 mcg IV boluses (0.5–1 mcg/kg) reverse vasodilation such as after spinal anesthesia; a single dose lasts about 15 min; infusions can show tachyphylaxis; dilute the 10 mg/mL ampule to 100 mcg/mL.",
      },
      {
        title: "Effects",
        body: "Almost pure α1: raises preload, afterload and blood pressure with baroreflex slowing of heart rate; cardiac output is usually unchanged with normal LV function but can fall with reduced ejection fraction; raises pulmonary artery pressure; not arrhythmogenic; used for hypotension with a normal or fast heart rate (Barash 9e ch 13). Widely used for neuraxial hypotension in obstetrics (M&M).",
      },
      {
        title: "Gas follows: the label's infusion starts where this page's ends",
        body: "The label gives a 50–250 mcg bolus, with 50 or 100 mcg the usual first dose, which covers this page's 50–200 mcg and M&M 7e ch 14's 50–100 mcg. Its infusion, though, is 0.5–1.4 mcg/kg/min and not above 200 mcg/min, where this page gives 0.1–0.5 mcg/kg/min: the two ranges meet only at 0.5. Read this page's rate as a starting point and the label's 200 mcg/min as the ceiling, and let the blood pressure decide the rest.",
      },
    ],
    corrections: {},
    doseSources: ["mm7-ch14", "label-phenylephrine-inj"],
    notVerified: ["Pediatric 1–5 mcg/kg"],
  },
  {
    name: "Ephedrine",
    checkedOn: ON,
    sources: [...vaso, "label-ephedrine-inj"],
    textbook: [
      {
        title: "Doses",
        body: "M&M 7e ch 14: adults 2.5–10 mg IV; children 0.1 mg/kg; later doses rise because of tachyphylaxis (norepinephrine stores deplete).",
      },
      {
        title: "Effects and obstetrics",
        body: "Mostly indirect (releases norepinephrine) with some direct action: raises heart rate, contractility, cardiac output and blood pressure; longer-acting and less potent than epinephrine; bronchodilator; raises MAC; blunted by cocaine or reserpine (M&M, Barash). Most used for low blood pressure with bradycardia (Barash 9e ch 13). Once the preferred obstetric vasopressor because it did not reduce uterine blood flow in sheep; phenylephrine is now widely used for neuraxial hypotension in obstetrics because of faster onset, shorter action, easier titration and no adverse effect on fetal pH relative to ephedrine (M&M).",
      },
      {
        title: "Gas follows: stop at 50 mg in all",
        body: "The label gives an initial 5–10 mg IV bolus, the same as this page and M&M 7e ch 14, with further boluses titrated to the blood pressure goal but not above a total of 50 mg. Neither this page nor the chapter carries that total, and it fits the tachyphylaxis this page warns about: once about 50 mg has gone in without a lasting rise, change drug rather than repeat. The label also dilutes the 50 mg/mL ampule to 5 mg/mL for bolus use.",
      },
    ],
    corrections: {
      notes:
        "Mixed alpha/beta. Increases HR and BP. Tachyphylaxis occurs. Good for spinal hypotension (increases CO + SVR), especially with bradycardia. Crosses the placenta. Once the preferred obstetric vasopressor; phenylephrine is now widely used for neuraxial hypotension in obstetrics (faster onset, easier titration, no adverse effect on fetal pH relative to ephedrine).",
    },
    doseSources: ["mm7-ch14", "label-ephedrine-inj"],
    notVerified: [
      "Hyperthyroidism as a contraindication",
      "Onset 1–2 min, duration 10–15 min",
    ],
  },
  {
    name: "Vasopressin",
    checkedOn: ON,
    sources: [
      ...vaso,
      "barash9-ch39",
      "lit-mentzelopoulos2012",
      "lit-holmberg2022",
      "lit-wenzel2004",
      "aha2025-acls",
      "label-vasopressin",
    ],
    textbook: [
      {
        title: "Use",
        body: "V1-receptor vasoconstriction independent of catecholamines: supports arterial pressure when vasopressin is relatively deficient, as in catecholamine-refractory hypotension (notably with ACE inhibitors or ARBs), vasodilatory and septic shock, anaphylaxis and vasoplegia after bypass; part of the AHA cardiac arrest algorithm (Barash 9e ch 13). Infusion 0.01–0.05 units/min after bypass (Barash 9e ch 39).",
      },
      {
        title: "Cautions",
        body: "Higher sustained doses can cause mesenteric ischemia, peripheral vascular insufficiency and cardiac arrest from intense cutaneous, splanchnic and coronary vasoconstriction; combining it with other vasopressors lowers the dose needed (Barash 9e ch 13).",
      },
      {
        title: "Gas follows: in cardiac arrest, no overall gain over epinephrine",
        body: "The AHA 2025 adult cardiac arrest algorithm lists epinephrine 1 mg every 3–5 min and no vasopressin, and the Part 9 text says that although vasopressin improves return of circulation against placebo, no vasopressin regimen, alone or with epinephrine, improved survival over epinephrine alone. In 6 trials with 4,475 adults (Mentzelopoulos 2012) a vasopressin regimen did not improve sustained return of circulation, long-term survival or neurological outcome over epinephrine alone; a benefit appeared only in asystole subgroups. In 3 trials of in-hospital arrest (869 patients; Holmberg 2022), vasopressin with glucocorticoids raised return of circulation (odds ratio 2.09, moderate certainty), while survival and neurological outcome stayed uncertain. Barash 9e ch 13 still places vasopressin in the arrest algorithm, an older version.",
      },
      {
        title: "Gas follows: the label runs to 0.07 units/min in septic shock",
        body: "Vasostrict doses by indication: 0.01–0.07 units/min for septic shock and 0.03–0.1 units/min after cardiotomy, each started at the bottom of its range, titrated up by 0.005 units/min every 10–15 min to the blood pressure target and tapered by 0.005 units/min an hour once the target has held for 8 hours without catecholamines; it is diluted to 0.1 or 1 unit/mL, and data above 0.1 and 0.07 units/min are limited. The ceiling of 0.04 units/min this page carried sits below both, as does Barash 9e ch 39's 0.01–0.05 units/min after bypass. The label gives no bolus at all and no pediatric dose: safety and effectiveness in children with vasodilatory shock are not established. Its only contraindication is allergy to vasopressin or, in the 10 mL multiple-dose vial, to chlorobutanol.",
      },
    ],
    // D-86 (V-D52f3): v1's ACLS note read as if 40 units were in use; the AHA 2025 arrest algorithm lists epinephrine only.
    // D-86 (V-D52u): the label's infusion ranges reach above the ceiling this page carried, and it has no pediatric dose.
    corrections: {
      dose:
        "Infusion: 0.01–0.07 units/min (septic shock), 0.03–0.1 units/min (after cardiotomy); the 1–4 unit bolus is not in the label",
      pediatricDose:
        "Not established in children with vasodilatory shock (label); the 0.0003–0.002 units/kg/min this page carried is off-label",
      notes:
        "No tachycardia. Effective in catecholamine-resistant shock (ACE inhibitor or ARB hypotension, vasoplegia). Adjunct in septic shock. Cardiac arrest: not on the AHA 2025 algorithm (epinephrine 1 mg every 3–5 min is the vasopressor); 40 units added no overall benefit in trials.",
    },
    doseSources: ["label-vasopressin", "barash9-ch13", "barash9-ch39"],
    fieldSources: { notes: ["aha2025-acls", "lit-wenzel2004", "lit-mentzelopoulos2012"] },
    notVerified: ["Bolus 1–4 units (no source read gives one)"],
  },
  {
    name: "Norepinephrine",
    checkedOn: ON,
    sources: [...vaso, "lit-onwochei2017", "lit-holden2018", "label-norepinephrine"],
    textbook: [
      {
        title: "Doses",
        body: "M&M 7e ch 14: usually an infusion because of its short half-life, 2–20 mcg/min (about 0.03–0.3 mcg/kg/min); 4 mg in 4 mL ampules. In many centers it has replaced phenylephrine as the main intraoperative vasoconstrictor.",
      },
      {
        title: "Effects",
        body: "Strong α1 with β1 effects: systolic and diastolic pressure rise, while higher afterload and reflex slowing can keep cardiac output flat; lowers renal and splanchnic flow and raises myocardial oxygen demand; agent of choice for refractory, especially septic, shock; extravasation causes tissue necrosis (M&M).",
      },
      {
        title: "Gas follows: small boluses of about 6 mcg",
        body: "In a dose-finding study of spinal anesthesia for cesarean delivery (Onwochei 2017), the norepinephrine bolus that prevented hypotension in 90% of women was about 6 mcg, given each time systolic pressure fell below baseline; this lies within this page's 4–12 mcg. M&M 7e ch 14 describes infusion only. Bolus-dose vasopressors have no outcome data over infusions, and preparation errors are their main risk (Holden 2018).",
      },
      {
        title: "Gas follows: the label counts mcg per minute, not per kilogram",
        body: "The label doses norepinephrine in mcg per minute, not per kilogram: 8–12 mcg/min to start, 2–4 mcg/min to maintain, with the blood pressure read every 2 min until the target and every 5 min after. This page's 0.02–0.3 mcg/kg/min is about 1.4–21 mcg/min at 70 kg, so it reaches well above the label's maintenance rate, as M&M 7e ch 14's 2–20 mcg/min does. The label gives no bolus at all, so the small boluses above rest on the trials cited, not on it. Its own cautions: correct hypovolemia first and suspect occult hypovolemia if there is no response; infuse into a large vein, not a leg vein in the elderly or in occlusive leg disease; and avoid a catheter-tie-in technique.",
      },
    ],
    corrections: {},
    doseSources: ["mm7-ch14", "label-norepinephrine"],
    notVerified: ["Bolus 4–12 mcg", "Pediatric infusion 0.05–0.3 mcg/kg/min"],
  },
  {
    name: "Dobutamine",
    checkedOn: ON,
    sources: [...vaso, "label-dobutamine"],
    textbook: [
      {
        title: "Doses and effects",
        body: "M&M 7e ch 14: infusion 2–20 mcg/kg/min. β1 > β2: raises contractility and cardiac output; β2 vasodilation usually stops much rise in blood pressure; lowers LV filling pressure and raises coronary flow; raises myocardial oxygen use, so not for routine use in coming off bypass without a specific reason.",
      },
      {
        title: "Gas follows: rapid atrial fibrillation is a caution, not a bar",
        body: "The label contraindicates dobutamine in idiopathic hypertrophic subaortic stenosis and in hypersensitivity to it or any component — the premixed bag carries sodium metabisulfite, which can set off asthma or anaphylaxis — and in nothing else. Atrial fibrillation and hypovolemia, which this page listed as contraindications, are precautions there: because dobutamine slightly speeds atrioventricular conduction, a digitalis preparation should be given first in atrial fibrillation, and hypovolemia should be corrected with volume expanders before the infusion starts. The label's rates run wider than M&M 7e ch 14's 2–20 mcg/kg/min, from 0.5–1 mcg/kg/min at the start to 40 rarely, and its plasma half-life is 2 minutes. It gives no pediatric rate: the drug works at every age but is less effective than dopamine in premature neonates, and the premixed bag may carry too much fluid for a child under 30 kg.",
      },
    ],
    // D-86 (V-D52u): the label's only contraindications are idiopathic hypertrophic subaortic stenosis and hypersensitivity.
    corrections: {
      contraindications:
        "Idiopathic hypertrophic subaortic stenosis (HOCM); hypersensitivity, including to the sulfite in premixed bags. Cautions: correct hypovolemia first; in atrial fibrillation give digitalis before it (dobutamine speeds AV conduction)",
    },
    doseSources: ["label-dobutamine", "mm7-ch14"],
    notVerified: ["Pediatric range (the label gives none)"],
  },
  {
    name: "Milrinone",
    checkedOn: ON,
    sources: [...vaso, "mm7-ch22", "barash9-ch39", "label-milrinone"],
    textbook: [
      {
        title: "Doses",
        body: "Barash 9e ch 13: loading 25 or 50 mcg/kg, then 0.375–0.75 mcg/kg/min during and after cardiac surgery; ch 39: 0.3–0.7 mcg/kg/min after 25–50 mcg/kg over minutes.",
      },
      {
        title: "Effects",
        body: "Phosphodiesterase III inhibitor: more cAMP, so stronger contraction with arterial and venous dilation; with a β1 agonist the inotropic effects are at least additive; used first in patients with poor ventricular function before separation from bypass; added when one catecholamine is not enough (M&M 7e ch 14 and ch 22; Barash ch 13). Little rise in myocardial oxygen use compared with other inotropes (M&M ch 22).",
      },
      {
        title: "Gas follows: allergy is the only contraindication in the label",
        body: "The label contraindicates milrinone in hypersensitivity alone. The severe aortic or pulmonic stenosis this page listed is a precaution there: milrinone must not stand in for surgical relief of the obstruction, and like other inotropes it can worsen outflow obstruction in hypertrophic subaortic stenosis. It also shortens atrioventricular conduction slightly, so atrial flutter or fibrillation should be rate-controlled with digitalis first. Its terminal elimination half-life is 2.3 hours, which confirms the 2–3 hours this page gives, and severe renal impairment lengthens it: the label tabulates reduced rates from 0.20 mcg/kg/min at a creatinine clearance of 5 mL/min to 0.43 at 50. Safety and effectiveness in children are not established, so the pediatric rate this page carried is off-label. On the adult dose the label and Barash 9e ch 13 agree: 50 mcg/kg over 10 minutes, then 0.375–0.75 mcg/kg/min.",
      },
    ],
    // D-86 (V-D52u): the label lists hypersensitivity alone, and gives no pediatric dose.
    corrections: {
      contraindications:
        "Hypersensitivity (the label's only one). Cautions: hypotension; severe obstructive aortic or pulmonic valvular disease, where milrinone must not replace surgery; hypertrophic subaortic stenosis; atrial flutter or fibrillation not rate-controlled",
      pediatricDose:
        "Not established in children (label); the 0.25–0.75 mcg/kg/min used after pediatric cardiac surgery, with or without a load, is off-label",
    },
    doseSources: ["label-milrinone", "barash9-ch13", "barash9-ch39"],
    notVerified: [],
  },
);

const htn = ["mm7-ch14", "mm7-ch15", "barash9-ch13"];

drugChecks.push(
  {
    name: "Labetalol",
    checkedOn: ON,
    sources: [...htn, "label-labetalol-inj"],
    textbook: [
      {
        title: "Doses and effects",
        body: "M&M 7e ch 14: start 2.5–10 mg IV over 2 min, then 5–20 mg every 10 min to effect; peak effect within 5 min. Blocks α1, β1 and β2 (about 1:7 α:β after IV): lowers vascular resistance and blood pressure with heart rate and output slightly lower or unchanged, so no reflex tachycardia. LV failure, paradoxical hypertension and bronchospasm reported (M&M). Useful in hypertensive emergencies and acute aortic dissection (Barash 9e ch 13).",
      },
      {
        title: "Gas follows: the label escalates 20, 40, 80 mg",
        body: "This page and M&M 7e ch 14 titrate in 5–20 mg steps; the label starts at 20 mg (0.25 mg/kg for an 80 kg patient) by slow IV injection over 2 min and then doubles, 40 mg then 80 mg every 10 min, to effect or to a cumulative 300 mg, with maximum effect within 5 min of each injection. The 300 mg ceiling and the 2 mg/min infusion this page prints are the label's own, so both are now verified.",
      },
    ],
    corrections: {},
    doseSources: ["mm7-ch14", "label-labetalol-inj"],
    notVerified: [
      "Duration 3–6 h",
      "Pediatric 0.2–1 mg/kg",
    ],
  },
  {
    name: "Esmolol",
    checkedOn: ON,
    sources: [...htn, "label-brevibloc"],
    textbook: [
      {
        title: "Doses",
        body: "M&M 7e ch 14: bolus 0.2–0.5 mg/kg for laryngoscopy and intubation; for longer control, 0.5 mg/kg over 1 min then 50 mcg/kg/min, repeating the load and raising by 50 mcg/kg/min every 5 min to a maximum of 200 mcg/kg/min; 0.5–1 mg/kg blunts the response to ECT without shortening the seizure.",
      },
      {
        title: "Effects",
        body: "Ultrashort β1-selective blocker: distribution half-life 2 min, red-cell esterase hydrolysis with elimination half-life about 9 min, so effects end within minutes of stopping; β2 effects at higher doses. Avoid with sinus bradycardia, heart block beyond first degree, cardiogenic shock or decompensated low-ejection heart failure; controls ventricular rate in atrial fibrillation or flutter (M&M, Barash).",
      },
      {
        title: "Gas follows: 200 mcg/kg/min for rate, 300 for pressure",
        body: "The US label: above 200 mcg/kg/min adds little heart-rate effect and more adverse reactions, so it is not recommended for tachycardia; hypertension may need 250–300 mcg/kg/min. For tachycardia or hypertension at intubation or emergence it gives immediate control (1 mg/kg over 30 s, then 150 mcg/kg/min) or gradual control (500 mcg/kg over 1 min, then 50 mcg/kg/min). M&M's 200 mcg/kg/min maximum is the rate-control limit.",
      },
    ],
    // D-86 (V-D52f4): the label stops rate control at 200 mcg/kg/min; 250–300 only for hypertension.
    corrections: {
      dose:
        "Load 500 mcg/kg IV over 1 min (or 1 mg/kg over 30 s for immediate control); infusion 50–200 mcg/kg/min for heart rate, up to 250–300 mcg/kg/min for hypertension",
    },
    notVerified: [
      "Pediatric doses",
    ],
    doseSources: ["label-brevibloc", "mm7-ch14"],
  },
  {
    name: "Hydralazine",
    checkedOn: ON,
    sources: [...htn, "label-hydralazine-inj"],
    textbook: [
      {
        title: "Doses and effects",
        body: "M&M 7e ch 15: 5–20 mg IV; onset within 15 min, effect usually 2–4 h; the slow onset and long action make it less attractive than other agents perioperatively; used for pregnancy-induced hypertension. Arteriolar dilator: reflex rises in heart rate, contractility and output can harm patients with coronary disease (a β-blocker blunts them) but help those with heart failure; cerebral vasodilator that can raise intracranial pressure; renal flow kept or raised (M&M).",
      },
      {
        title: "Gas follows: the label's usual dose starts where this page's ends",
        body: "The label calls 20–40 mg, repeated as necessary, the usual parenteral dose, and reserves the injection for severe hypertension when hydralazine cannot be given by mouth, moving the patient to tablets as soon as possible. M&M 7e ch 15 gives 5–20 mg IV, which is the perioperative habit, so read the 40 mg this page called an acute maximum as the top of the label's usual single dose rather than a ceiling, and start low under anesthesia. The label's contraindications are hypersensitivity, coronary artery disease and mitral valvular rheumatic heart disease, confirming two of the three this page lists; aortic dissection is not among them, and no source read gives the digoxin interaction. For children it gives 1.7–3.5 mg/kg daily in four to six divided doses, about 0.3–0.9 mg/kg a dose, while saying controlled trials have not established pediatric safety.",
      },
    ],
    // D-86 (V-D52u): the label's usual parenteral dose is 20-40 mg repeated, so 40 mg is not an acute maximum; its
    // pediatric dose is a daily divided dose well above the per-dose figure this page carried.
    corrections: {
      dose:
        "5–20 mg IV every 20 min (M&M 7e ch 15); the label's usual parenteral dose is higher, 20–40 mg repeated as necessary, so 40 mg is not an acute ceiling",
      pediatricDose:
        "1.7–3.5 mg/kg daily in four to six divided doses, about 0.3–0.9 mg/kg a dose (label; pediatric safety not established in controlled trials)",
    },
    doseSources: ["label-hydralazine-inj", "mm7-ch15"],
    notVerified: [
      "Aortic dissection as a contraindication (not in the label)",
      "Digoxin interaction",
    ],
  },
  {
    name: "Nicardipine",
    checkedOn: ON,
    sources: [...htn, "label-nicardipine"],
    textbook: [
      {
        title: "Doses and effects",
        body: "M&M 7e ch 15: infusion titrated to effect, 5–15 mg/h. Dihydropyridines (nicardipine, clevidipine) are arterial-selective, with little effect on conduction or contractility; preload is kept, so cardiac output often rises as tone falls; routine for blood pressure control in cardiothoracic surgery.",
      },
      {
        title: "Gas follows: 5 mg/hr, then 2.5 mg/hr steps, then cut the rate",
        body: "This page's 5–15 mg/hr matches the label and M&M 7e ch 15, but not how to move inside it: start at 5 mg/hr, raise by 2.5 mg/hr every 15 min, or every 5 min when the pressure must come down fast, to a maximum of 15 mg/hr, and once the target is reached cut the rate, for example to 3 mg/hr. In the label's trials the average maintenance rate was 3 mg/hr, and 8 mg/hr in severe hypertension.",
      },
    ],
    corrections: {},
    doseSources: ["mm7-ch15", "label-nicardipine"],
    notVerified: [
      "Onset 5–10 min and offset 30–60 min",
      "Advanced aortic stenosis as a contraindication",
      "Pediatric 0.5–4 mcg/kg/min",
    ],
  },
  {
    name: "Clevidipine",
    checkedOn: ON,
    sources: [...htn, "label-cleviprex"],
    textbook: [
      {
        title: "Doses and effects",
        body: "M&M 7e ch 15: start 1–2 mg/h and double to effect, up to 16 mg/h; short half-life from blood esterase metabolism allows quick titration; lipid emulsion, so contraindicated with soy or egg allergy and impaired lipid metabolism; arterial-selective with little effect on conduction or contractility.",
      },
      {
        title: "Gas follows: most need 16 mg/h or less",
        body: "The US label: most patients received 16 mg/h or less, experience up to 32 mg/h is limited and short-term, and because of the lipid load no more than 1000 mL (an average of 21 mg/h) should run in 24 h; there is little experience beyond 72 h. M&M's 16 mg/h is the usual top; the app's earlier 'max 32 mg/hr' is the label's short-term ceiling.",
      },
    ],
    // D-86 (V-D52f4): 32 mg/h is the label's short-term limit; most need 16 mg/h or less; lipid load caps the day.
    corrections: {
      dose:
        "Start 1–2 mg/h; double every 90 s, then smaller steps; usual 4–6 mg/h; most need ≤ 16 mg/h; up to 32 mg/h short term; ≤ 1000 mL (average 21 mg/h) per 24 h for the lipid load",
    },
    notVerified: [
      "Severe aortic stenosis as a contraindication",
      "Triglyceride monitoring after 3 days",
    ],
    doseSources: ["label-cleviprex", "mm7-ch15"],
  },
  {
    name: "Nitroglycerin",
    checkedOn: ON,
    sources: [...htn, "label-nitroglycerin"],
    textbook: [
      {
        title: "Doses",
        body: "M&M 7e ch 15: infusion 0.5–5 mcg/kg/min, usually from 100 mcg/mL; sublingual peak in 4 min; transdermal over 24 h; 50–100 mcg IV boluses relax the uterus briefly (retained placenta, uterine inversion, breech or second-twin extraction).",
      },
      {
        title: "Effects",
        body: "Venodilation more than arterial: lower preload and end-diastolic pressure, better subendocardial flow, relief of coronary spasm; no coronary steal (unlike nitroprusside); heart rate unchanged or slightly up; less rebound than nitroprusside; headache common; raises intracranial pressure like nitroprusside; relaxes bronchi; methemoglobinemia is rare (methylene blue 1–2 mg/kg). Prophylactic low-dose nitroglycerin has no proven benefit (M&M).",
      },
      {
        title: "Gas follows: tolerance is in the label, severe aortic stenosis is not",
        body: "The label's contraindications are allergy to nitroglycerin, a PDE-5 inhibitor (sildenafil, tadalafil, vardenafil) or riociguat on board, raised intracranial pressure, and the states in which cardiac output depends on venous return: pericardial tamponade, restrictive cardiomyopathy and constrictive pericarditis. Severe aortic stenosis, which this page listed, is not among them, although the same preload argument applies to it. Tolerance and cross-tolerance to other nitrates are reported, and drug-free intervals of 10–12 hours are known to be enough to avoid them, which settles the tachyphylaxis M&M 7e ch 15 mentions without quantifying. Adults start at 5 mcg/min through non-absorptive tubing, in 5 mcg/min steps every 3–5 min and 10–20 mcg/min steps above 20, with no fixed maximum: some respond at 5 mcg/min, others need one or two orders of magnitude more, which covers the range this page gives. Pediatric safety is not established, but the label cites literature doses of 0.5–5 mcg/kg/min, which contains this page's 0.5–3.",
      },
    ],
    // D-86 (V-D52u): the label's contraindications add tamponade, restrictive cardiomyopathy, constrictive pericarditis,
    // riociguat and raised intracranial pressure, and do not include severe aortic stenosis.
    corrections: {
      contraindications:
        "PDE-5 inhibitors (sildenafil and others) or riociguat; allergy to nitrates; raised intracranial pressure; pericardial tamponade, restrictive cardiomyopathy or constrictive pericarditis. Cautions: hypovolemia, severe aortic stenosis",
    },
    doseSources: ["label-nitroglycerin", "mm7-ch15"],
    notVerified: [],
  },
  {
    name: "Sodium Nitroprusside",
    checkedOn: ON,
    sources: [...htn, "label-nipride"],
    textbook: [
      {
        title: "Doses",
        body: "M&M 7e ch 15: usually 100 mcg/mL, infused at 0.25–5 mcg/kg/min; onset 1–2 min with a fleeting effect; needs frequent (preferably arterial) pressure measurement and a pump; protect from light. Largely replaced by other agents for perioperative hypertension.",
      },
      {
        title: "Cyanide and thiocyanate",
        body: "Each molecule releases five cyanide ions. Toxicity (metabolic acidosis, arrhythmias, high venous oxygen, and early resistance to the drug) is more likely above 500 mcg/kg in a day or above 2 mcg/kg/min for more than a few hours. Treat with 100% oxygen, sodium thiosulfate 150 mg/kg over 15 min, 3% sodium nitrite 5 mg/kg over 5 min (aim methemoglobin 10–20%; caution with carbon monoxide) or hydroxocobalamin. Thiocyanate builds up in kidney failure (thyroid dysfunction, weakness, psychosis), but kidney failure does not raise cyanide risk (M&M).",
      },
      {
        title: "Other effects",
        body: "Arterial and venous dilation with reflex tachycardia; coronary steal; abolishes cerebral autoregulation and can raise intracranial pressure; blunts hypoxic pulmonary vasoconstriction (M&M).",
      },
      {
        title: "Gas follows: the label's 10 mcg/kg/min maximum, briefly",
        body: "The US label starts at 0.3 mcg/kg/min and titrates every few minutes to effect or to the maximum of 10 mcg/kg/min, the range on this page; at the maximum rate a patient's capacity to buffer cyanide is exceeded in under an hour, so the time at high rates must be as short as possible. M&M 7e ch 15 gives the usual range as 0.25–5 mcg/kg/min.",
      },
    ],
    corrections: {},
    notVerified: [
      "Upper rate 10 mcg/kg/min (M&M gives up to 5)",
      "Cimetidine and yohimbine interactions",
      "Leber optic atrophy as a contraindication",
    ],
    doseSources: ["label-nipride", "mm7-ch15"],
    fieldSources: { notes: ["label-nipride", "mm7-ch15"] },
  },
);

const arr = ["stoelting6-ch21", "barash9-ch13"];

drugChecks.push(
  {
    name: "Amiodarone",
    checkedOn: ON,
    sources: [...arr, "lit-latini1984", "lit-gillis1984", "lit-somani1989", "label-nexterone", "label-pacerone", "aha2025-acls"],
    textbook: [
      {
        title: "Doses and use",
        body: "Stoelting 6e ch 21: 300 mg IV for ventricular tachycardia or fibrillation resistant to defibrillation; 5 mg/kg IV over 2–5 min acts promptly for up to 4 h; oral maintenance about 400 mg daily (ventricular) or 200 mg daily (supraventricular); preoperative oral amiodarone lowers atrial fibrillation after cardiac surgery; also suppresses tachyarrhythmias in Wolff-Parkinson-White syndrome.",
      },
      {
        title: "Pharmacology",
        body: "Class III (potassium-channel block) with noncompetitive α and β blockade and coronary and systemic vasodilation; prolongs refractoriness in all cardiac tissue; 37% iodine and structurally like thyroxine; elimination half-time about 29 days (range 8–107 days), active metabolite desethylamiodarone, not removed by dialysis; side effects common above 400 mg daily (Stoelting).",
      },
      {
        title: "Gas follows: half-life of weeks, longest after long-term use",
        body: "The labels: after one IV dose (5 mg/kg) in healthy subjects the terminal half-life was 9–36 days (Nexterone), after stopping long-term oral therapy 26–107 days, mean about 53 days, most patients 40–55 days (Pacerone). Plasma levels fall much faster at first, so the effect of a single dose wanes over hours to days (3.2–79.7 h, Latini 1984), while elimination takes weeks. Reviews agree: about 53 days (Gillis 1984), 14–120 days (Somani 1989); Stoelting's 29 days lies inside. The ACLS doses on this page match the AHA 2025 algorithms (300 mg then 150 mg in arrest; 150 mg over 10 min, then 1 mg/min for 6 h, in stable VT).",
      },
    ],
    // D-86 (item 349): the half-life names long-term use (Pacerone label); the IV label's single-dose figure is added.
    corrections: {
      duration:
        "Days–weeks: t½ 9–36 days after one IV dose; about 53 days (most 40–55 days) after long-term oral use",
    },
    notVerified: [
      "The 0.5 mg/min after 6 h (the AHA sheet gives 1 mg/min for the first 6 h only)",
      "Pediatric 5 mg/kg and 5 mcg/kg/min",
    ],
    doseSources: ["aha2025-acls", "stoelting6-ch21"],
  },
  {
    name: "Lidocaine (IV)",
    checkedOn: ON,
    sources: [...arr, "aha2025-acls", "barash9-ch55"],
    textbook: [
      {
        title: "Doses",
        body: "Stoelting 6e ch 21: 2 mg/kg IV then 1–4 mg/min gives plasma levels of 1–5 mcg/mL; low cardiac output or hepatic flow (anesthesia, infarction, heart failure) can halve the dose needed; 4–5 mg/kg IM reaches therapeutic levels in about 15 min for about 90 min. Use the preservative-free IV preparation.",
      },
      {
        title: "Use and toxicity",
        body: "For ventricular arrhythmias (reentry, PVCs, VT); little effect on supraventricular arrhythmias; prophylaxis after myocardial infarction is no longer recommended. Little effect on the ECG or circulation below 5 mcg/mL; above 5 mcg/mL CNS stimulation, seizures at 5–10 mcg/mL, CNS depression, apnea and cardiac arrest above 10 mcg/mL; hypoxemia, hyperkalemia and acidosis lower the seizure threshold. Propranolol and cimetidine reduce its clearance (Stoelting).",
      },
    ],
    corrections: {},
    notVerified: [
      "Giving the analgesic bolus before incision (Barash 9e ch 55 gives 0.5–1.5 mg/kg during surgery, then an infusion)",
      "Pediatric doses",
    ],
    doseSources: ["aha2025-acls", "stoelting6-ch21"],
    fieldSources: { pediatricDose: ["stoelting6-ch21", "barash9-ch13"], notes: ["barash9-ch55"] },
  },
  {
    name: "Adenosine",
    checkedOn: ON,
    sources: [...arr, "aha2025-acls"],
    textbook: [
      {
        title: "Doses and use",
        body: "Stoelting 6e ch 21: 6 mg IV, then 6–12 mg about 3 min later if needed; for paroxysmal supraventricular tachycardia, including accessory-pathway conduction in Wolff-Parkinson-White syndrome; not effective for atrial fibrillation, atrial flutter or ventricular tachycardia.",
      },
      {
        title: "Pharmacology",
        body: "A1-receptor stimulation slows AV-node conduction like verapamil; elimination half-time about 10 s. Methylxanthines (theophylline, caffeine) block it; dipyridamole and a transplanted (denervated) heart increase its effect. Flushing, headache, dyspnea, chest discomfort and nausea after rapid injection (Stoelting).",
      },
      {
        title: "Gas follows: 6 mg, then 12 mg once",
        body: "The AHA 2025 adult tachycardia algorithm: 6 mg rapid IV push followed by a saline flush, then 12 mg if required, for regular narrow-complex tachycardia (and regular monomorphic wide-complex tachycardia). Stoelting gives 6–12 mg as the second dose. The app's earlier 'may repeat 12 mg ×2' added a third dose the algorithm does not list.",
      },
    ],
    // D-86 (V-D52f5): AHA 2025 tachycardia algorithm: 6 mg, then 12 mg once.
    corrections: {
      dose:
        "6 mg rapid IV push into a large vein with a saline flush; 12 mg once if needed",
    },
    notVerified: [
      "Pediatric 0.1 then 0.2 mg/kg",
      "Asthma and sick sinus syndrome as contraindications",
    ],
    doseSources: ["aha2025-acls", "stoelting6-ch21"],
  },
  {
    name: "Atropine",
    checkedOn: ON,
    sources: ["mm7-ch13", "mm7-ch12", "barash9-ch13", "aha2025-acls", "aha2025-pals"],
    textbook: [
      {
        title: "Doses",
        body: "M&M 7e ch 13: premedication 0.01–0.02 mg/kg IV or IM, usual adult 0.4–0.6 mg; up to 2 mg IV may be needed to block cardiac vagal tone fully in severe bradycardia; 0.01–0.02 mg/kg IM is a reliable antisialagogue. With neostigmine: 0.4 mg atropine per 1 mg neostigmine, or glycopyrrolate 0.2 mg per mg, which gives less tachycardia (M&M 7e ch 12).",
      },
      {
        title: "Effects and cautions",
        body: "The most effective anticholinergic for bradyarrhythmias; small doses can slow the heart briefly (M&M: under 0.4 mg; Barash: under 0.1 mg). Caution where tachycardia harms (coronary disease, aortic stenosis, hypertrophic cardiomyopathy, pheochromocytoma, thyroid storm) and with narrow-angle glaucoma, prostatic hypertrophy or bladder-neck obstruction; doses above 2 mg often cause restlessness, hallucinations or delirium; glycopyrrolate does not cross the blood–brain barrier (M&M, Barash 9e ch 13).",
      },
      {
        title: "Gas follows: 1 mg for bradycardia",
        body: "The AHA 2025 adult bradycardia algorithm gives atropine 1 mg IV, repeated every 3–5 min to a total of 3 mg; if it fails, an epinephrine infusion of 2–10 mcg/min, dopamine 5–20 mcg/kg/min, or pacing. The app's earlier 0.5–1 mg dated from the guidelines before 2020. M&M 7e ch 13: up to 2 mg IV may be needed to block cardiac vagal tone fully.",
      },
    ],
    corrections: {
      // D-86 (V-D52f5): AHA 2025 bradycardia algorithm: 1 mg first dose (0.5 mg was the pre-2020 dose).
      dose: "Bradycardia: 1 mg IV, repeat every 3–5 min, max 3 mg (if it fails: epinephrine 2–10 mcg/min or dopamine 5–20 mcg/kg/min); Reversal: 0.4 mg per 1 mg neostigmine (glycopyrrolate 0.2 mg per 1 mg is usually preferred)",
    },
    notVerified: [
      "Myasthenia gravis as a contraindication",
    ],
    // The reversal doses per mg of neostigmine are in ch 12.
    doseSources: ["aha2025-acls", "mm7-ch12", "mm7-ch13"],
    fieldSources: { pediatricDose: ["aha2025-pals", "mm7-ch13"], notes: ["aha2025-pals"] },
  },
  {
    name: "Metoprolol (IV)",
    checkedOn: ON,
    sources: ["stoelting6-ch21", "mm7-ch14", "label-metoprolol-inj"],
    textbook: [
      {
        title: "Doses and use",
        body: "M&M 7e ch 14: selective β1 blocker without intrinsic sympathomimetic activity; IV 1–5 mg every 2–5 min titrated to blood pressure and heart rate. Stoelting 6e ch 21: 5–15 mg IV over 20 min, lasting 5–7 h, has antiarrhythmic effects like propranolol; controls ventricular rate in atrial fibrillation or flutter; abrupt withdrawal after long use can cause supraventricular tachycardia, so taper.",
      },
      {
        title: "Gas follows: the label's only dose is 5 mg three times over",
        body: "The injection is labelled for the early treatment of myocardial infarction alone: three 5 mg boluses about 2 minutes apart, begun in a coronary care or similar unit once the patient is hemodynamically stable, with blood pressure, heart rate and electrocardiogram watched through each, then a change to oral metoprolol. Rate control in atrial fibrillation, which is what the drug is mostly used for in theatre, is off-label; M&M 7e ch 14's 1–5 mg every 2–5 min and this page's 2.5–5 mg every 5 min to 15 mg in all reach the label's total by smaller steps. The label's contraindications put numbers on this page's list: a heart rate below 45, a systolic pressure below 100 mmHg, a P-R interval of 0.24 sec or more, sick sinus syndrome without a pacemaker, and hypersensitivity to any beta blocker. Its plasma half-life of 3–7 hours brackets both the 3–6 hours this page gives and Stoelting 6e ch 21's 5–7 hours, and safety in children is not established.",
      },
    ],
    // D-86 (V-D52u): the label adds thresholds to the contraindications and gives no pediatric dose.
    corrections: {
      contraindications:
        "Heart rate below 45, systolic pressure below 100 mmHg, P-R interval 0.24 sec or more, second- or third-degree block or sick sinus syndrome without a pacemaker, decompensated heart failure, cardiogenic shock, hypersensitivity to any beta blocker",
      pediatricDose:
        "Not established in children (label); the 0.1 mg/kg up to 5 mg this page carried is off-label",
    },
    doseSources: ["label-metoprolol-inj", "mm7-ch14", "stoelting6-ch21"],
    notVerified: [],
  },
);

const inh = ["mm7-ch8"];
const MAC_SHARED =
  "MAC values are for 30–55-year-olds and fall about 6% per decade of age; MACs of agents given together roughly add; about 1.3 MAC prevents movement in 95% of patients; 0.3–0.4 MAC is MAC-awake (M&M 7e ch 8, Table 8–3).";

drugChecks.push(
  {
    name: "Sevoflurane",
    checkedOn: ON,
    sources: [...inh, "barash9-ch18", "label-sevoflurane"],
    textbook: [
      {
        title: "Properties",
        body: `M&M 7e ch 8: MAC 2.0%; blood:gas 0.65; vapor pressure 160 mm Hg at 20 °C. Nonpungent: inhalation induction with 4–8% in 50% nitrous oxide can take under 1 min. ${MAC_SHARED}`,
      },
      {
        title: "Effects and cautions",
        body: "Mild myocardial depression with little rise in heart rate; may prolong the QT interval (seen up to 60 min after emergence in infants); bronchodilator. Soda lime or barium hydroxide (not calcium hydroxide) forms compound A, more with warm gas, low flows, dry absorbent, high concentrations and long cases; no known harm in humans, though some advise fresh gas of at least 2 L/min for cases over a few hours; fires reported with desiccated absorbent (M&M).",
      },
      {
        title: "Gas follows: low flows are safe for the kidneys",
        body: "Barash 9e ch 18: compound A is a dose-dependent nephrotoxin in rats, but randomized and prospective studies found no renal harm from low-flow (0.5–1 L/min) or closed-circuit sevoflurane, including long cases in patients with kidney disease, and most countries set no fresh gas flow limit; low flows also cut atmospheric pollution. Calcium hydroxide absorbents form no compound A. The real absorbent hazard is drying out: desiccated absorbent can form carbon monoxide and, with sevoflurane, enough heat to cause fires. M&M's note that some advise at least 2 L/min for long cases is the more cautious view, and the US product label sets its own fresh gas flow conditions.",
      },
      {
        title: "Gas follows: the label's MAC is a table, not one number",
        body: "FDA label, Table 9: MAC in oxygen is 3.3% at 0–1 month, 3.0% at 1 to under 6 months, 2.8% at 6 months to under 3 years, 2.5% at 3–12 years, then 2.6% at 25, 2.1% at 40, 1.7% at 60 and 1.4% at 80 years; in 65% nitrous oxide the adult figures fall to 1.4%, 1.1%, 0.9% and 0.7%. MAC in premature infants has not been determined. Fifty per cent nitrous oxide cuts the requirement by about half in adults but only about a quarter in children, so a child on a nitrous mixture still needs more agent than the adult rule of thumb suggests. M&M 7e ch 8's single adult figure of 2.0% sits between the label's 25-year and 40-year values; this page's pediatric line now carries the label's bands in place of the single neonatal figure of 3.2% it showed before.",
      },
      {
        title: "Gas follows: the label's compound A rule starts at 2 L/min, not 1",
        body: "FDA label: sevoflurane given for more than 2 MAC-hours at fresh gas flows below 2 L/min may be associated with proteinuria and glycosuria; exposure should not exceed 2 MAC-hours at flows of 1 to under 2 L/min; and flows under 1 L/min are not recommended. This page's note put the threshold at under 1 L/min, which is one step lower than the label asks for, so it now states the label's rule. Barash's evidence that low flows do no renal harm stands beside it as the literature's view; the label is what a US vaporizer is licensed against.",
      },
    ],
    corrections: {
      pediatricDose:
        "MAC in oxygen by age (label Table 9): 3.3% at 0–1 month, 3.0% at 1 to <6 months, 2.8% at 6 months to <3 years, 2.5% at 3–12 years; premature infants not determined. Good for mask induction",
      notes:
        "Non-pungent — ideal for inhalational induction. Compound A with soda lime: the label asks that exposure not exceed 2 MAC-hours at fresh gas flows of 1 to <2 L/min, and does not recommend flows <1 L/min. Blood:gas coefficient 0.65 (relatively fast). MAC-awake: 0.6%.",
    },
    doseSources: ["label-sevoflurane", "mm7-ch8"],
    notVerified: ["Emergence 8–15 min"],
  },
  {
    name: "Desflurane",
    checkedOn: ON,
    sources: [...inh, "label-desflurane"],
    textbook: [
      {
        title: "Properties",
        body: `M&M 7e ch 8: MAC 6.0%; blood:gas 0.42; vapor pressure 681 mm Hg at 20 °C, so it needs a special heated vaporizer; very rapid induction and emergence. ${MAC_SHARED}`,
      },
      {
        title: "Effects and cautions",
        body: "Rapid increases in concentration cause transient rises in heart rate, blood pressure and catecholamines. Pungent: salivation, breath-holding, coughing and laryngospasm make it a poor choice for inhalation induction. Degraded by desiccated CO2 absorbent more than other agents into carbon monoxide; the most ozone-depleting inhaled agent. Contraindicated with severe hypovolemia, malignant hyperthermia susceptibility and intracranial hypertension; epinephrine up to 4.5 mcg/kg is safe (M&M).",
      },
      {
        title: "Gas follows: the label forbids desflurane for induction in a child",
        body: "FDA label: induction of anesthesia in pediatric patients is a contraindication, alongside malignant hyperthermia susceptibility, known sensitivity to halogenated agents, any case where general anesthesia itself is contraindicated, and unexplained moderate to severe hepatic dysfunction after a halogenated agent. This page named malignant hyperthermia and airway irritability but gave the pediatric point only as advice under the pediatric heading, so it now carries the label's list. The label does not contraindicate desflurane in raised intracranial pressure, as this page once did and as M&M 7e ch 8 implies: it asks for 0.8 MAC or less with a barbiturate induction and hyperventilation until decompression, which is a dose limit rather than a bar.",
      },
      {
        title: "Gas follows: maintenance is 2.5–8.5% in an adult, 5.2–10% in a child",
        body: "FDA label: surgical levels of anesthesia are held with 2.5–8.5% in adults and 5.2–10% in children, with or without nitrous oxide; after an intravenous induction desflurane can be started at about 0.5–1 MAC. The single range of 4–9% this page carried before was narrower at the bottom and higher at the top than the label's adult range, and gave a resident no pediatric figure at all. M&M 7e ch 8's MAC of 6.0% matches the label's 45-year value. MAC by age (label Table 1): 9.2% at 2 weeks, 9.4% at 10 weeks, 10.0% at 9 months, 9.1% at 2 years, 8.6% at 4 years, 8.1% at 7 years, 7.3% at 25, 6.0% at 45 and 5.2% at 70 years.",
      },
    ],
    corrections: {
      dose: "MAC: 6.0% (45 years; label Table 1 gives 7.3% at 25 and 5.2% at 70); Maintenance: 2.5–8.5% (adult), 5.2–10% (child)",
      contraindications:
        "Induction of anesthesia in pediatric patients, MH susceptibility, known sensitivity to halogenated agents, any case where general anesthesia is contraindicated, unexplained moderate to severe hepatic dysfunction after a halogenated agent",
      pediatricDose:
        "Not for pediatric induction (a label contraindication); maintenance after another induction agent: 5.2–10%",
    },
    doseSources: ["label-desflurane", "mm7-ch8"],
    notVerified: ["Emergence 5–10 min"],
  },
  {
    name: "Isoflurane",
    checkedOn: ON,
    sources: [...inh, "label-isoflurane"],
    textbook: [
      {
        title: "Properties",
        body: `M&M 7e ch 8: MAC 1.2%; blood:gas 1.4; pungent ethereal odor. ${MAC_SHARED}`,
      },
      {
        title: "Effects and cautions",
        body: "Minimal LV depression; output kept by a rise in heart rate; lowers vascular resistance; coronary dilation once raised concern about coronary steal, a concern now largely set aside. Good bronchodilator; above 1 MAC raises cerebral blood flow and intracranial pressure (reversed by hyperventilation); electrically silent EEG at 2 MAC; relaxes skeletal muscle and potentiates nondepolarizers; can trigger malignant hyperthermia; epinephrine up to 4.5 mcg/kg is safe (M&M).",
      },
      {
        title: "Gas follows: infant MAC peaks at 1.87%, not 1.6%",
        body: "FDA label, Table 1: MAC in 100% oxygen is 1.28% in a preterm neonate under 32 weeks, 1.41% at 32–37 weeks, 1.60% at 0–1 month, 1.87% at 1–6 months, 1.80% at 6–12 months, 1.60% at 1–5 years, 1.45% at 6–10 years, 1.38% at 11–18 years, 1.28% at 19–30, 1.15% at 31–55 and 1.05% at 55–83 years. Isoflurane is the one volatile whose MAC does not simply fall with age from birth: it rises through the first half-year and only then declines, so the single figure of 1.6% this page carried for all infants understated the 1–6-month peak by about a sixth. M&M 7e ch 8 gives 1.2% for the adult, a rounding of the label's 1.15%. In 70% nitrous oxide the adult values are 0.56%, 0.50% and 0.37% for the same three adult bands.",
      },
      {
        title: "Gas follows: the label asks for more isoflurane than this page did",
        body: "FDA label: surgical levels are held with 1–2.5% isoflurane alongside nitrous oxide, with a further 0.5–1% needed when oxygen is the only carrier gas, so 1.5–3.5% on oxygen alone; inspired 1.5–3% usually reaches surgical anesthesia in 7–10 min, at the cost of coughing, breath holding, laryngospasm and bronchospasm. The 0.5–2% this page carried before was lower at both ends. The label's contraindications are a case where general anesthesia itself is contraindicated, known sensitivity to halogenated agents, malignant hyperthermia susceptibility, and confirmed hepatitis or unexplained moderate to severe hepatic dysfunction after a halogenated inhalational anesthetic; coronary steal, which this page listed, is not among them, and M&M 7e ch 8 calls that concern largely set aside.",
      },
    ],
    corrections: {
      dose: "MAC: 1.15% (31–55 years; label Table 1 gives 1.28% at 19–30 and 1.05% at 55–83); Maintenance: 1–2.5% with nitrous oxide, 1.5–3.5% on oxygen alone",
      pediatricDose:
        "MAC in oxygen by age (label Table 1): 1.60% at 0–1 month, 1.87% at 1–6 months, 1.80% at 6–12 months, 1.60% at 1–5 years, 1.45% at 6–10 years, 1.38% at 11–18 years; pungent — rarely used for induction",
      contraindications:
        "MH susceptibility, known sensitivity to halogenated agents, any case where general anesthesia is contraindicated, confirmed hepatitis or unexplained moderate to severe hepatic dysfunction after a halogenated inhalational anesthetic",
    },
    doseSources: ["label-isoflurane", "mm7-ch8"],
    notVerified: ["Emergence 10–20 min"],
  },
  {
    name: "Nitrous Oxide",
    checkedOn: ON,
    sources: inh,
    textbook: [
      {
        title: "Properties",
        body: `M&M 7e ch 8: MAC 105% (needs hyperbaric conditions to reach 1 MAC); blood:gas 0.47; stimulates the sympathetic system, so blood pressure, output and heart rate stay level or rise slightly despite direct myocardial depression; does not trigger malignant hyperthermia. ${MAC_SHARED}`,
      },
      {
        title: "Cautions",
        body: "35 times more soluble than nitrogen in blood, so it enters air spaces faster than nitrogen leaves: hazardous with air embolism, pneumothorax, bowel obstruction with distension, intracranial air, lung cysts, intraocular gas bubbles and tympanic graft surgery; it also enters tube cuffs. Oxidizes vitamin B12, inhibiting methionine synthetase and thymidylate synthetase; prolonged exposure can cause megaloblastic anemia and neuropathy; often avoided in pregnancy before the third trimester; an ozone-depleting greenhouse gas (M&M).",
      },
      {
        title: "Gas follows: there is no clinical US label to check this page against",
        body: "A DailyMed search for nitrous oxide, made when this page was checked, returned only compressed-gas container labels from welding and medical gas suppliers. They carry the USP name, the UN number, the prescription-only statement, handling and fire warnings and a California reproductive-harm notice; they give no MAC, no concentration, no contraindication and no clinical section of any kind. Nitrous oxide is the one agent of the four whose figures rest on M&M 7e ch 8 alone, not on a label. The three other volatiles each have a current FDA label, and their pages now carry it.",
      },
    ],
    corrections: {},
    notVerified: [
      "Emergence 3–5 min",
      "Diffusion hypoxia and the second-gas effect (not in the sections read)",
    ],
  },
);

// V-drug, antiemetics and two reversal agents (read 5 December 2026): M&M 7e ch 17 and the Fifth PONV consensus.
const ponv = ["mm7-ch17", "ponv5"];
const rev = ["mm7-ch17"];
drugChecks.push(
  {
    name: "Ondansetron",
    checkedOn: ON,
    sources: [...ponv, "label-ondansetron-inj"],
    textbook: [
      {
        title: "Use and dose",
        body: "M&M 7e ch 17: 5-HT3 antagonists are generally given at the end of surgery. Fifth PONV consensus (2026): the FDA-approved dose is 4 mg by slow IV injection (or 16 mg orally 1 h before induction); elimination half-life 3.1–5.8 h; CYP2D6 ultrarapid metabolizers more often have PONV despite it.",
      },
      {
        title: "Side effects and cautions",
        body: "M&M: essentially devoid of serious side effects; no sedation, extrapyramidal signs or respiratory depression; headache is the commonest effect; slight QT prolongation, so use cautiously with antiarrhythmics or a prolonged QT. Cleared by hepatic metabolism: liver failure impairs clearance several-fold and the dose should be reduced. The consensus found no torsades deaths after a 4 mg prophylactic dose in a large series.",
      },
      {
        title: "Gas follows: one 4 mg dose, and a second one does not help",
        body: "The label's PONV dose is a single 4 mg, undiluted, over at least 30 s and preferably 2–5 min, or 4 mg IM; for children of 1 month to 12 years it is 4 mg above 40 kg and 0.1 mg/kg at 40 kg or less, which is what this page prints. Two things to know beside it: the label times the dose immediately before induction, where M&M 7e ch 17 and the consensus give 5-HT3 antagonists at the end of surgery, as this page does; and a second 4 mg dose after surgery, when 4 mg was already given for prophylaxis, brings no further control of nausea or vomiting, so reach for a drug of another class instead.",
      },
    ],
    corrections: {},
    doseSources: ["label-ondansetron-inj", "ponv5", "mm7-ch17"],
    notVerified: [
      "Onset 5–10 min; duration 4–8 hr",
      "Apomorphine and tramadol interactions; serotonin syndrome",
      "Liver-failure dose reduction is in M&M but not in the v1 text",
    ],
  },
  {
    name: "Dexamethasone",
    checkedOn: ON,
    sources: [...ponv, "label-dexamethasone-inj", "label-desmopressin-inj"],
    textbook: [
      {
        title: "Use and dose",
        body: "M&M 7e ch 17: doses as small as 4 mg are as effective as ondansetron; give at induction rather than at the end of surgery; mechanism unclear; may give analgesic and mild euphoric effects. Fifth PONV consensus (2026): recommended dose 4–8 mg, with 8 mg seeming optimal for antiemetic and analgesic effect.",
      },
      {
        title: "Glucose and infection",
        body: "M&M: raises postoperative glucose; most studies show no increase in wound infection or cancer recurrence. Consensus: a single dose did not raise infection risk (2018 Cochrane review; PADDI trial 8 mg noninferior for 30-day surgical-site infection, including in diabetes); in diabetes peak glucose rose about 2 mmol/L (36 mg/dL) within 24 h without effect on wound healing.",
      },
      {
        title: "Gas follows: the label bars systemic fungal infection, not diabetes",
        body: "PONV is not a labelled use, so the dose on this page rests on M&M 7e ch 17 and the fifth PONV consensus. The injection label's contraindications are systemic fungal infection and hypersensitivity, with live vaccines barred during immunosuppressive doses. Uncontrolled diabetes and immunocompromise, which this page listed, are cautions there: corticosteroids raise glucose and the risk of infection with any pathogen, although a single antiemetic dose did not raise wound infection in the trials the consensus cites. One interaction reaches the operating room from the other side: the desmopressin label contraindicates desmopressin with a systemic glucocorticoid, because together they raise the risk of hyponatremia.",
      },
    ],
    // D-86 (V-D52u, run 144): the label's contraindications replace v1's, which become cautions.
    corrections: {
      contraindications:
        "Systemic fungal infection; hypersensitivity (label). Cautions: uncontrolled diabetes (raises glucose), immunocompromise; desmopressin is contraindicated with it",
    },
    doseSources: ["ponv5", "mm7-ch17"],
    notVerified: [
      "Onset 30–60 min; duration 24 hr",
      "Pediatric 0.15 mg/kg IV (max 8 mg)",
    ],
  },
  {
    name: "Metoclopramide",
    checkedOn: ON,
    sources: [...ponv, "label-metoclopramide"],
    textbook: [
      {
        title: "Dose",
        body: "M&M 7e ch 17: adult 10–15 mg (0.25 mg/kg) orally, IM or IV, IV injected over 5 min (this page: 10–20 mg over 2–3 min). Fifth PONV consensus (2026): 10 mg has prophylactic efficacy alone but adds nothing to dexamethasone; 25 or 50 mg with dexamethasone worked, with slightly more extrapyramidal effects; 10 mg is significantly less effective than ondansetron or droperidol.",
      },
      {
        title: "Cautions",
        body: "M&M: avoid with intestinal obstruction and pheochromocytoma (can provoke a hypertensive crisis) and in Parkinson disease; extrapyramidal reactions; tardive dyskinesia with prolonged use; reduce the dose in renal dysfunction.",
      },
      {
        title: "Gas follows: 10 mg, given slowly",
        body: "For PONV, 10 mg is the usual dose; it is weaker than ondansetron or droperidol, and 25–50 mg doses that worked better with dexamethasone brought more extrapyramidal effects (Fifth PONV consensus, 2026). The US label: undiluted IV doses slowly, at least 1–2 min for 10 mg, because fast injection causes intense anxiety and restlessness; 10 mg IM near the end of surgery for PONV, 20 mg allowed. This page's 2–3 min fits the label; M&M 7e ch 17 advises 5 min.",
      },
    ],
    corrections: {},
    notVerified: [
      "Onset 1–3 min; duration 1–2 hr",
      "Pediatric 0.1–0.15 mg/kg IV",
      "Cyclosporine interaction",
    ],
    doseSources: ["ponv5", "label-metoclopramide"],
    fieldSources: { notes: ["label-metoclopramide", "mm7-ch17"] },
  },
  {
    name: "Droperidol",
    checkedOn: ON,
    sources: [...ponv, "label-droperidol"],
    textbook: [
      {
        title: "Dose and timing",
        body: "M&M 7e ch 17: 0.625–1.25 mg given at the end of the procedure. Fifth PONV consensus (2026): recommended dose 0.625–1.25 mg with optimal timing at the end of surgery; the panel recommended 0.625 mg; doses under 1 mg are effective; sedation in about 25% after 1–1.25 mg.",
      },
      {
        title: "The FDA warning",
        body: "M&M: the 2001 black box warning concerns the doses used for neurolept anesthesia (5–15 mg), not PONV doses; cardiac monitoring is warranted with large doses; no evidence of more sudden cardiac death at PONV doses; consider carefully in Parkinson disease and other extrapyramidal states. Consensus: at PONV doses its QT effect is similar to ondansetron, and the two together are no worse than either alone.",
      },
      {
        title: "Gas follows: the label asks for an ECG before every dose",
        body: "M&M 7e ch 17 reads the 2001 warning as being about neurolept doses of 5–15 mg, and the fifth PONV consensus finds the QT effect at PONV doses no worse than ondansetron's. The label itself is stricter and is what this page now prints: torsade de pointes has been reported at or below recommended doses, some cases in patients with no known risk factors and some fatal, so all patients should have a 12-lead ECG before administration, droperidol should not be given if the QTc is over 440 ms in a man or 450 ms in a woman, and it is reserved for patients who fail other treatments, with ECG monitoring for 2–3 h after. Its adult dose is 2.5 mg IM or slow IV, further 1.25 mg doses only with caution — four times the 0.625–1.25 mg this page and both the chapter and the consensus use for PONV.",
      },
    ],
    corrections: {
      notes:
        "FDA boxed warning: QT prolongation and torsade de pointes have been reported at or below the recommended doses, some in patients with no known risk factors and some fatal. The label asks for a 12-lead ECG in every patient before the dose, says not to give droperidol if the QTc is over 440 ms in a man or 450 ms in a woman, reserves it for patients who have not responded to other antiemetics, and asks for ECG monitoring for 2–3 h afterwards. Very effective low-dose PONV agent. Sedating. Oculogyric crisis possible.",
    },
    doseSources: ["label-droperidol", "ponv5", "mm7-ch17"],
    notVerified: [
      "Onset 3–10 min; duration 3–6 hr",
      "Pediatric 0.05–0.075 mg/kg IV (max 1.25 mg)",
      "Hypokalemia and hypomagnesemia as contraindications",
    ],
  },
  {
    name: "Scopolamine (Patch)",
    checkedOn: ON,
    sources: [...ponv, "label-transderm-scop"],
    textbook: [
      {
        title: "Use",
        body: "M&M 7e ch 17: transdermal scopolamine is effective for PONV but can cause anticholinergic effects (confusion, blurred vision, dry mouth, urinary retention). Fifth PONV consensus (2026): reduces PONV in the PACU and for 24 h; onset 2–4 h after application and 72 h duration, so it can go on the day of surgery or the night before; commonest effects are visual disturbance, dry mouth and dizziness; may raise urinary retention after urogynecologic surgery.",
      },
      {
        title: "Gas follows: the patch delivers 1 mg, and goes on the evening before",
        body: "The label describes the patch by what it delivers, about 1 mg of scopolamine over 3 days, and for PONV puts it behind one ear the evening before surgery and takes it off 24 hours after; it is not labelled for cesarean delivery. The fifth PONV consensus, which M&M 7e ch 17 agrees with on effect, allows the same morning because onset is 2–4 hours. The label's contraindications are angle-closure glaucoma and hypersensitivity to belladonna alkaloids; urinary retention and confusion in the elderly, which this page listed, are warnings, along with hyperthermia, which has been fatal. Safety in children is not established, and they are especially prone to its anticholinergic effects.",
      },
    ],
    // D-86 (V-D52u, run 144): dose, contraindications and the pediatric line follow the Transderm Scop label.
    corrections: {
      dose: "Patch delivers 1 mg over 3 days: apply behind one ear the evening before surgery (label; the PONV consensus allows the same morning), remove 24 h after; not for cesarean delivery",
      contraindications:
        "Angle-closure glaucoma; hypersensitivity to belladonna alkaloids (label). Cautions: urinary retention, confusion in the elderly, hyperthermia",
      pediatricDose: "Not established in children, who are especially prone to its anticholinergic effects (label)",
    },
    doseSources: ["label-transderm-scop", "ponv5"],
    notVerified: [],
  },
  {
    name: "Promethazine",
    checkedOn: ON,
    sources: [...ponv, "label-promethazine-inj"],
    textbook: [
      {
        title: "Use and cautions",
        body: "M&M 7e ch 17: a phenothiazine that works mainly as an anticholinergic and antihistamine; can treat PONV; sedation, delirium, confusion and vision changes can complicate recovery. Fifth PONV consensus (2026): 6.25 mg treats established PONV as well as higher doses with less sedation, and works after failed ondansetron prophylaxis; 12.5–50 mg sedates and delays mobilization; IV extravasation can cause skin necrosis, especially at high concentration.",
      },
      {
        title: "Gas follows: gangrene whatever the route, and never under 2 years",
        body: "The label confirms this page's boxed warning and adds what it leaves out: promethazine is contraindicated under 2 years of age because of potentially fatal respiratory depression and is to be used with caution at 2 years and older; it should be avoided in compromised respiratory function or where respiratory failure threatens (COPD, sleep apnea); and it can cause severe chemical irritation and tissue damage, including gangrene, regardless of the route of parenteral administration, not only intravenously — intra-arterial use is contraindicated, deep intramuscular injection is the preferred route, and an infusion should be stopped at once if pain or burning begins so that arterial injection or extravasation can be looked for. Its PONV dose is 12.5–25 mg, no more often than every 4 h; M&M 7e ch 17 and the consensus prefer 6.25 mg for less sedation.",
      },
    ],
    corrections: {},
    doseSources: ["label-promethazine-inj", "ponv5", "mm7-ch17"],
    notVerified: [
      "Onset and duration",
      "MAOI and QT interactions",
    ],
  },
  {
    name: "Flumazenil",
    checkedOn: ON,
    sources: [...rev, "lit-brogden1988", "lit-sage1988", "label-flumazenil"],
    textbook: [
      {
        title: "Dose",
        body: "M&M 7e ch 17: titrate 0.2 mg/min IV to the desired reversal; usual total 0.6–1.0 mg; rapid hepatic clearance means repeat doses may be needed after 1–2 h to avoid re-sedation; liver failure prolongs clearance of flumazenil and benzodiazepines.",
      },
      {
        title: "Cautions",
        body: "M&M: rapid injection can cause anxiety in sedated patients and withdrawal in benzodiazepine-dependent patients; raises intracranial pressure in head injury with poor compliance; can provoke seizures after benzodiazepine dependence or with tricyclic overdose; does not change the MAC of inhaled agents.",
      },
      {
        title: "Gas follows: 0.2 mg steps to 1 mg; 3–5 mg only in overdose",
        body: "The US label: to reverse sedation or anesthesia, 0.2 mg IV over 15 s, then 0.2 mg every 60 s up to 4 more doses, 1 mg in all; most patients respond to 0.6–1 mg. If sedation returns, repeat every 20 min, no more than 1 mg at a time and 3 mg in an hour. In benzodiazepine overdose most respond to 1–3 mg, and rarely up to 5 mg helps. The app's earlier 'max 3–5 mg total' was the overdose ceiling, not the dose after anesthesia. Up to 1 mg holds consciousness for about 2 h although the half-life is about 1 h (Brogden 1988); titrated doses avoid the anxiety of large boluses (Sage 1988). M&M 7e ch 17 gives a usual total of 0.6–1.0 mg.",
      },
    ],
    // D-86: v1's 'max 3–5 mg total' is the label's overdose ceiling; reversal after anesthesia stops at 1 mg per course.
    corrections: {
      dose:
        "0.2 mg IV over 15 s, then 0.2 mg every 60 s to effect; max 1 mg per course (most need 0.6–1 mg). Resedation: repeat every 20 min, ≤ 1 mg at a time, ≤ 3 mg per hour. Benzodiazepine overdose: usually 1–3 mg, rarely up to 5 mg",
    },
    notVerified: [
      "Onset 1–2 min; duration 45–90 min",
      "Pediatric 0.01 mg/kg IV (max 0.2 mg)",
    ],
    doseSources: ["label-flumazenil", "mm7-ch17"],
  },
  {
    name: "Naloxone",
    checkedOn: ON,
    sources: [...rev, "lit-saari2024", "lit-isoardi2024", "label-naloxone"],
    textbook: [
      {
        title: "Dose",
        body: "M&M 7e ch 17: for postoperative opioid respiratory depression, dilute the 0.4 mg/mL vial in 9 mL saline (0.04 mg/mL) and titrate 40–80 mcg IV every 3–5 min to adequate ventilation and alertness; more than 200 mcg is rarely needed. IV duration is 30–45 min (rapid redistribution), so for longer-acting opioids give IM naloxone (twice the IV dose) or an infusion.",
      },
      {
        title: "Cautions",
        body: "M&M: abrupt complete reversal can cause a sympathetic surge (tachycardia, ventricular irritability, hypertension, pulmonary edema) and acute withdrawal in opioid-dependent patients; can precipitate withdrawal in infants of opioid-exposed mothers; no meaningful effect on nitrous oxide or clonidine.",
      },
      {
        title: "Gas follows: expect the effect to fade before a long-acting opioid's",
        body: "Naloxone's half-life is 60–120 min because it is cleared quickly; intramuscular naloxone acts longer than IV (Saari 2024 review). In opioid poisoning, adding 1.6 mg IM to titrated IV naloxone cut recurrence of respiratory depression within 4 h from 72% to 41% (Isoardi 2024 trial). As M&M 7e ch 17 advises, titrate 40–80 mcg IV and, for longer-acting opioids, add IM naloxone or an infusion and keep watching.",
      },
      {
        title: "Gas follows: a neonate starts at 0.01 mg/kg, not 0.1",
        body: "The US label gives children in known or suspected opioid overdose 0.01 mg/kg IV first and 0.1 mg/kg only if that does not improve them, and starts a neonate with opioid-induced depression at 0.01 mg/kg IV, IM or SC. This page's pediatric line has been corrected to match it. For postoperative depression the label titrates 0.1–0.2 mg in adults and 0.005–0.01 mg in children every 2–3 min; Gas keeps M&M 7e ch 17's smaller 40–80 mcg adult steps, which stay inside the label's ceiling and leave the patient's analgesia. The label also notes that naloxone given to the mother shortly before delivery lasts only the first 2 h of neonatal life, and that it has no apparent benefit in a newly born infant whose asphyxia is not opioid-related.",
      },
    ],
    // V-D52t (D-86): the label starts a neonate at 0.01 mg/kg; 0.1 mg/kg is its second dose in a child who does not
    // improve, so v1's "neonates: 0.1 mg/kg" is ten times the label's first neonatal dose. The adult 40–80 mcg
    // titration stands: M&M 7e ch 17 gives it for postoperative depression, below the label's 0.1–0.2 mg increments.
    corrections: {
      pediatricDose:
        "Overdose: 0.01 mg/kg IV, then 0.1 mg/kg if no improvement; postoperative depression: 0.005–0.01 mg steps IV q2–3min. Neonates: 0.01 mg/kg IV/IM/SC",
    },
    notVerified: [
      "Overdose dose 0.4–2 mg IV/IM (overdose dosing is outside the chapter)",
      "Duration 30–90 min (M&M gives 30–45 min IV; the upper figure is not contradicted for IM use)",
    ],
    doseSources: ["mm7-ch17", "label-naloxone"],
  },
);

// V-drug, hemostatics, electrolytes and emergency drugs (read 5 December 2026): M&M 7e ch 16, 22, 49–52; Barash 9e ch 16, 17, 22.
const hem = ["mm7-ch22", "mm7-ch51", "barash9-ch17"];
const lytes = ["mm7-ch49", "mm7-ch50", "barash9-ch16"];
drugChecks.push(
  {
    name: "Idarucizumab (Praxbind)",
    checkedOn: ON,
    sources: ["barash9-ch17", "lit-pollack2017", "label-praxbind"],
    textbook: [
      {
        title: "Use",
        body: "Barash 9e ch 17: a monoclonal antibody FDA-approved to reverse dabigatran (RE-VERSE AD); SCCM and Neurocritical Care Society guidance recommends idarucizumab for dabigatran and prothrombin complex concentrate for the factor Xa inhibitors; dabigatran can also be removed by dialysis. The chapter gives no dose.",
      },
      {
        title: "Dose in the trial",
        body: "RE-VERSE AD (Pollack, NEJM 2017; 503 patients with major bleeding or an urgent procedure) gave 5 g IV, the dose on this page (Barash 9e names the trial but gives no dose): median reversal of dabigatran 100% within 4 h, median time to the end of bleeding 2.5 h and to the procedure 1.6 h; thrombosis by 90 days in 6–7%.",
      },
      {
        title: "Gas follows: the label has no contraindication; fructose intolerance is a warning",
        body: "The label gives 5 g IV as its two 2.5 g vials back to back, either as two consecutive infusions or as two consecutive syringe injections, which is what this page means by giving them together; limited data support a second 5 g, and dabigatran can be restarted 24 hours later. It lists no contraindications at all. Hereditary fructose intolerance, which this page listed as one, is a warning: the dose carries 4 g of sorbitol. Its other warnings bear on the hours after reversal: the patient is back at the thrombotic risk of the disease that needed anticoagulation, so anticoagulation should resume as soon as it is safe, and in a few patients clotting times rose again 12–24 hours later. Barash 9e ch 17 names the drug and the trial but gives no dose.",
      },
    ],
    // D-86 (V-D52u, run 144): the label lists no contraindication; the sorbitol load is a warning.
    corrections: {
      contraindications:
        "None in the label. Caution: hereditary fructose intolerance (the 5 g dose holds 4 g of sorbitol)",
    },
    doseSources: ["label-praxbind", "lit-pollack2017"],
    fieldSources: { contraindications: ["label-praxbind"] },
    notVerified: ["Onset and 24 h duration"],
  },
  {
    name: "Tranexamic Acid (TXA)",
    checkedOn: ON,
    sources: [...hem, "lit-crash2-2010", "lit-crash2-2011"],
    textbook: [
      {
        title: "Trauma regimen",
        body: "CRASH-2 (Lancet 2010; 20,211 bleeding trauma patients): 1 g over 10 min, then 1 g over 8 h, lowered all-cause death (14.5% vs 16.0%). Its timing analysis (Lancet 2011): given within 1 h or at 1–3 h it reduced death from bleeding; after 3 h it seemed to raise it. Barash 9e ch 17 cites CRASH-2 without the regimen. Gas adds the 8 h infusion to the app's earlier trauma dose.",
      },
      {
        title: "Dose and use",
        body: "M&M 7e ch 22: in cardiac surgery often 10 mg/kg then 1 mg/kg/h, though pharmacokinetic studies suggest larger doses keep effective levels more reliably; does not affect the ACT; allergic reactions rare. M&M ch 51: given prophylactically in cardiac and orthopedic surgery and in trauma resuscitation. Barash 9e ch 17: a lysine analog that blocks plasminogen's lysine binding site; renally excreted; reduces blood loss in cardiac, liver transplant, orthopedic and spine surgery and improves survival after trauma (CRASH-2), traumatic brain injury (CRASH-3) and postpartum hemorrhage (WOMAN) when given early.",
      },
      {
        title: "Safety",
        body: "Barash: no reported increase in thrombosis or renal failure; the only documented adverse effect is seizures at high doses.",
      },
    ],
    corrections: {
      dose: "Trauma/MTP: 1 g IV over 10 min (within 3hr), then 1 g over 8 hr; Cardiac surgery: 10–100 mg/kg; Orthopedic: 1–2 g IV",
    },
    notVerified: [
      "Cardiac range 10–100 mg/kg and orthopedic 1–2 g",
      "Pediatric 10–15 mg/kg",
      "Subarachnoid hemorrhage as a relative contraindication; renal dose reduction (Barash states renal excretion only)",
    ],
    doseSources: ["lit-crash2-2010", "mm7-ch51"],
  },
  {
    name: "Protamine",
    checkedOn: ON,
    sources: [...hem, "label-protamine"],
    textbook: [
      {
        title: "Dose",
        body: "M&M 7e ch 22: 1–1.3 mg per 100 units of the heparin needed to reach the target ACT, or a fixed adult dose of 3–4 mg/kg, or a dose from the heparin dose–response curve or a heparin–protamine titration assay; recheck the ACT 3–5 min after the infusion ends; 25–50 mg more if the ACT stays up, and 50–100 mg after unwashed pump blood is returned. Excess protamine has never been shown to anticoagulate in humans. This page's “max 50 mg slow IV over 10 min” is not a total dose limit in M&M, whose cardiac-surgery doses are far larger.",
      },
      {
        title: "Reactions",
        body: "M&M: given over 5–10 min it usually has few effects; faster injection causes vasodilation; rare catastrophic reactions bring myocardial depression and severe pulmonary hypertension; diabetics previously on protamine-containing insulin (NPH) may be at higher risk. Barash 9e ch 17: fully reverses unfractionated heparin; reversal of LMWH is unpredictable; fondaparinux has no antidote.",
      },
      {
        title: "Gas follows: no more than 50 mg in each 10 min",
        body: "The US label: very slow IV injection over 10 min in doses not over 50 mg, and, because protamine itself anticoagulates, more than 50 mg over a short period only if clearly needed. The 50 mg is a limit per slow injection, not a total: M&M's cardiac doses of 3–4 mg/kg are given as several such injections, guided by the ACT.",
      },
    ],
    // D-86 (V-D52j): 'max 50 mg' read as a total; the label limits each slow injection to 50 mg over 10 min.
    corrections: {
      dose:
        "1 mg per 100 units heparin still active; inject very slowly, no more than 50 mg over 10 min; more than 50 mg over a short period only if clearly needed",
    },
    notVerified: [
      "Fish allergy and vasectomy as risk factors",
      "Onset 5 min; duration 2 hr",
      "Pediatric dosing",
    ],
    doseSources: ["label-protamine", "mm7-ch22"],
  },
  {
    name: "Desmopressin (DDAVP)",
    checkedOn: ON,
    sources: [...hem, "label-desmopressin-inj"],
    textbook: [
      {
        title: "Dose and use",
        body: "Barash 9e ch 17: 0.3 mcg/kg IV over 20–30 min, effect about 6–8 h; releases factor VIII and von Willebrand factor from endothelium; a drug of choice for mild von Willebrand disease and mild hemophilia A; the only consistent benefit is a shorter bleeding time in platelet dysfunction from bypass, renal failure or aspirin; avoid in type 2B (thrombocytopenia). M&M 7e ch 22: 0.3 mcg/kg IV over 20 min after bypass.",
      },
      {
        title: "Side effects",
        body: "Barash: hypotension is the commonest side effect (vasodilation; slower infusion helps); hyponatremia and water retention are rare, reported in children; avoid in patients at high thromboembolic risk.",
      },
      {
        title: "Gas follows: the ceiling is 20 mcg, and glucocorticoids are a bar",
        body: "The label gives 0.3 mcg/kg of actual body weight to a maximum of 20 mcg, by IV infusion over 15–30 minutes and 30 minutes before a procedure, repeated after 8–12 hours and then daily if needed; given more often than every 48 hours it loses effect. That settles this page's 20–24 mcg at 20, and Barash 9e ch 17's 20–30 minutes sits inside the label's time. Its boxed warning is hyponatremia, which can kill: sodium should be normal before a dose. It contraindicates desmopressin in a creatinine clearance below 50 mL/min, hyponatremia or a history of it, SIADH, polydipsia, and with a loop diuretic or a systemic or inhaled glucocorticoid, which reaches into the operating room, where dexamethasone for nausea is routine. Type 2B von Willebrand disease is not in the label's list; the label instead says it is not indicated in severe type I disease or with an abnormal form of factor VIII, so Barash's type 2B warning stays as a caution. Children are covered from 3 months of age.",
      },
    ],
    // D-86 (V-D52u, run 144): the label caps the dose at 20 mcg and lists the hyponatremia contraindications.
    corrections: {
      dose: "0.3 mcg/kg IV (actual body weight) over 15–30 min, max 20 mcg; give 30 min before the procedure",
      contraindications:
        "Creatinine clearance below 50 mL/min; hyponatremia or a history of it; SIADH; polydipsia; loop diuretics; systemic or inhaled glucocorticoids; hypersensitivity. Cautions: type 2B von Willebrand disease (thrombocytopenia)",
    },
    doseSources: ["label-desmopressin-inj", "barash9-ch17"],
    notVerified: [
      "Duration 6–12 hr (Barash about 6–8 h)",
      "Indomethacin and chlorpropamide interactions",
    ],
  },
  {
    name: "Calcium Chloride",
    checkedOn: ON,
    sources: [...lytes, "mm7-ch52", "lit-rosenberg2015", "mh", "label-calcium-chloride", "aha2025-acls"],
    textbook: [
      {
        title: "Dose",
        body: "M&M 7e ch 49: symptomatic hypocalcemia, 3–5 mL of 10% calcium chloride (or 10–20 mL of 10% gluconate), then repeat boluses or 1–2 mg/kg/h of Ca²⁺ with serial ionized calcium; hyperkalemia with marked cardiac effects, 3–5 mL of 10% chloride, rapid but short-lived. 10 mL of 10% chloride has 272 mg Ca²⁺ and 10 mL of 10% gluconate 93 mg. Do not give with bicarbonate- or phosphate-containing solutions (precipitation); calcium potentiates digoxin toxicity. Barash 9e ch 16: chloride scleroses veins, so use a central line if possible; boluses raise ionized calcium only briefly.",
      },
      {
        title: "Malignant hyperthermia",
        body: "M&M 7e ch 52 says IV calcium salts have no useful role in treating MH; this page lists MH hyperkalemia as a use, as does the app's MH crisis card (calcium chloride 10 mg/kg, the MHAUS protocol).",
      },
      {
        title: "Gas follows: calcium for MH hyperkalemia",
        body: "Kept. Rosenberg's MH review (Orphanet J Rare Dis 2015) says hyperkalemia in MH is treated in the standard way, naming calcium with bicarbonate, glucose and insulin, and hyperventilation; MHAUS and Gaba 3e also list calcium chloride. M&M's view that calcium has no role concerns MH itself, not the hyperkalemia that threatens the heart.",
      },
      {
        title: "Gas follows: the label is written for hypocalcemia, and it bars calcium in arrest",
        body: "The US label indicates calcium chloride only for acute symptomatic hypocalcemia: 200–1,000 mg in an adult and 2.7–5 mg/kg in a child, by slow infusion into a central or deep vein, never as a bolus, and no faster than 1 mL (100 mg) a minute; faster than that it can cause hypotension, bradycardia, arrhythmia and syncope. It contraindicates calcium in ventricular fibrillation, asystole and electromechanical dissociation, and the AHA 2025 Part 9 text found that routine calcium in arrest, refractory asystole and PEA included, did not improve survival, with a trend toward harm. The label says nothing about hyperkalemia; M&M 7e ch 49 gives 3–5 mL of 10% chloride, quickly, for hyperkalemia with cardiac effects. This page's \"Cardiac arrest: 1 g IV\" and its 20 mg/kg pediatric dose come from resuscitation practice for hyperkalemia and hypocalcemia, not from the label or the 2025 guideline, so use them for those causes and not routinely. The label also asks that calcium be avoided with digoxin, and it lists 1 mL of 10% as 1.4 mEq (27 mg) of calcium.",
      },
    ],
    corrections: {},
    doseSources: ["label-calcium-chloride", "mm7-ch49", "aha2025-acls"],
    notVerified: [
      "Hyperkalemia dose 500–1000 mg (5–10 mL of 10%) where M&M gives 3–5 mL",
      "Cardiac arrest 1 g (the label contraindicates calcium in VF, asystole and PEA; AHA 2025 found no benefit from routine use; V-D52y)",
      "Pediatric 20 mg/kg (max 1 g) (the label gives 2.7–5 mg/kg for hypocalcemia; V-D52y)",
      "One dose per 4 units of red cells in massive transfusion",
    ],
  },
  {
    name: "Sodium Bicarbonate",
    checkedOn: ON,
    sources: [...lytes, "mm7-ch52", "label-sodium-bicarbonate", "aha2025-acls"],
    textbook: [
      {
        title: "Dose",
        body: "M&M 7e ch 50: if pH stays below 7.20 after correcting any respiratory component, give NaHCO₃ as a fixed 1 mEq/kg or from the base deficit (deficit × 30% × weight in kg); serial blood gases are mandatory; a pH above 7.25 is usually enough. In respiratory acidosis it is rarely needed unless pH < 7.10 and HCO₃⁻ < 15 mEq/L.",
      },
      {
        title: "Cautions",
        body: "M&M: transiently raises PaCO₂, so ventilation must be controlled; routine large doses in cardiac arrest and low-flow states are not recommended (paradoxical intracellular acidosis); risks overshoot alkalosis and sodium overload. M&M ch 52: persisting MH acidosis is treated with bicarbonate, which worsens hypercarbia. M&M ch 49: precipitates with calcium.",
      },
      {
        title: "Gas follows: this page's 1 mEq/kg is inside the label's arrest dose",
        body: "The US label indicates sodium bicarbonate in metabolic acidosis including cardiac arrest and gives one to two 50 mL vials (44.6–100 mEq) rapidly, then 50 mL every 5–10 min if needed, guided by arterial pH and blood gases; 1 mEq/kg is about 70 mEq for an adult, inside that range, so this page's dose is unchanged. For children under 2 years the label limits hypertonic solution to 10 mL/min and 8 mEq/kg/day because of hypernatremia and intracranial hemorrhage, weighed against death from acidosis in an arrest. Whether to give it at all in arrest is a separate question: M&M 7e ch 50 advises against routine large doses, and the AHA 2025 Part 9 text groups bicarbonate with the arrest drugs that have not definitively improved survival, though some may help selected patients. The numbered AHA recommendation on bicarbonate could not be read (the copy available carries no recommendation tables), so it is listed as not verified.",
      },
    ],
    corrections: {},
    doseSources: ["label-sodium-bicarbonate", "mm7-ch50"],
    notVerified: [
      "Whether the AHA still recommends bicarbonate in arrest: the numbered recommendations are not in the copy read",
      "Catecholamine inactivation when mixed",
    ],
  },
  {
    name: "Magnesium Sulfate",
    checkedOn: ON,
    sources: [...lytes, "label-magnesium-sulfate", "gaba3e", "chestnut6-ch35"],
    textbook: [
      {
        title: "Doses (Barash 9e Table 16-27)",
        body: "Barash 9e ch 16: torsades 1–2 g IV over 5–20 min if pulseless, over 5–60 min with a pulse; preeclampsia and eclampsia 4–6 g IV load then 1–2 g/h (or 4–5 g IM every 4 h); tocolysis 6 g then 2 g/h; asthma or COPD 2 g IV over 30–60 min; pheochromocytoma 40–60 mg/kg before intubation then 1–2 g/h; analgesia 30–50 mg/kg then 6–20 mg/kg/h; 1 g ≈ 4 mmol, 8 mEq. M&M 7e ch 49: seizures from hypomagnesemia, 1–2 g over 10–60 min.",
      },
      {
        title: "Toxicity",
        body: "Barash: check deep tendon reflexes during repletion (their loss suggests hypermagnesemia); toxicity runs from lethargy and reduced reflexes to heart block, apnea and arrest; give IV calcium 5–10 mEq to antagonize it and stop all magnesium. M&M: hypermagnesemia potentiates anesthetic vasodilation and myocardial depression; reduce nondepolarizing relaxant doses.",
      },
      {
        title: "Calcium for magnesium toxicity: the sources differ on how fast",
        body: "Gaba 3e Event 88 (magnesium toxicity): calcium gluconate 1 g IV over 3 min, repeated as needed, or 5 mL of 10% calcium chloride (500 mg). Chestnut 6e ch 35: calcium gluconate 1 g over 10 min. The label gives 10–20 mL of a 5% calcium solution and names no salt; Barash 9e ch 16 gives calcium 5–10 mEq.",
      },
      {
        title: "Gas follows: the label caps a day at 30–40 g and the push at 150 mg a minute",
        body: "The US label covers one indication, seizures in preeclampsia and eclampsia: a total initial dose of 10–14 g, 4 g of it IV at no more than 150 mg a minute except in severe eclampsia with seizures, with 4–5 g IM into each buttock or, after the IV dose, 1–2 g an hour by infusion, and never more than 30–40 g in 24 hours. That matches this page's 4–6 g load and Barash 9e ch 16's 1–2 g an hour. Reflexes fade above about 4 mEq/L and vanish near 10 mEq/L, where breathing can stop and heart block can follow; it leaves the body only through the kidneys, and beyond 5–7 days of continuous use in pregnancy it can harm the fetal skeleton. The label still prints an old contraindication, no IV magnesium in the 2 hours before delivery in toxemia, which Barash's preeclampsia regimen does not carry; the torsades, asthma and analgesic uses on this page are outside the label and rest on Barash.",
      },
    ],
    corrections: {},
    doseSources: ["label-magnesium-sulfate", "barash9-ch16"],
    fieldSources: { pediatricDose: lytes, notes: ["gaba3e", "chestnut6-ch35"] },
    notVerified: [
      "Bronchospasm 2 g IV with no infusion time (Barash: over 30–60 min)",
      "Myasthenia gravis contraindication",
      "Pediatric 25–50 mg/kg (max 2 g)",
    ],
  },
  {
    name: "Dantrolene",
    checkedOn: ON,
    sources: ["mm7-ch52", "label-dantrium-iv", "label-ryanodex", "mh", "lit-rosenberg2015", "lit-jsa-mh2025"],
    textbook: [
      {
        title: "Dose",
        body: "M&M 7e ch 52: 2.5 mg/kg IV every 5 min until the episode ends (upper limit 10 mg/kg), then 1 mg/kg every 6 h for 24–48 h because MH can recur within 24 h; effective half-life about 6 h. The conventional vial is 20 mg in 60 mL sterile water; a newer formulation reconstitutes 250 mg in 5 mL.",
      },
      {
        title: "Cautions",
        body: "M&M: binds the RyR1 channel and blocks calcium release from the sarcoplasmic reticulum; can cause generalized weakness (respiratory insufficiency, aspiration), phlebitis (central line if available) and, with chronic use, liver dysfunction; calcium channel blockers with dantrolene promote hyperkalemia; each 20 mg vial holds 3 g mannitol, so use furosemide rather than mannitol for diuresis.",
      },
      {
        title: "Gas follows: the labels set a floor of 1 mg/kg, and the ceiling is not a wall",
        body: "Both US labels give dantrolene for a crisis as a rapid IV push of at least 1 mg/kg, continued until the signs subside or a cumulative 10 mg/kg is reached, and the same again if they return; children take the adult dose. The 2.5 mg/kg on this page and in M&M 7e ch 52 is above that floor and is the usual first dose, and the label's 2.5 mg/kg is its prophylactic dose, so the two do not conflict; the labels' 10 mg/kg is the cumulative maximum for one run, and they allow the whole regimen again if the signs return. MHAUS says 10 mg/kg is not a hard maximum, and a 2015 review (Rosenberg) and the Japanese 2025 guideline give no upper limit, so this page follows them: keep giving dantrolene while the signs persist, and also reassess the diagnosis with expert help. After a crisis the label gives oral dantrolene 4–8 mg/kg/day in four doses for 1–3 days, while M&M gives 1 mg/kg IV every 6 hours for 24–48 hours. The two products mix differently: each 20 mg Dantrium or Revonto vial takes 60 mL of sterile water and holds 3 g of mannitol; a 250 mg Ryanodex vial takes 5 mL. Neither label lists a contraindication, and both forbid dextrose or saline as the diluent.",
      },
    ],
    // S-366 (owner, D-120): the crisis pages' sentence in place of "max 10 mg/kg"; the rest of the line is v1's.
    corrections: {
      dose: "MH treatment: 2.5 mg/kg IV bolus; repeat q5–10min until signs resolve. A total of 10 mg/kg is not a hard limit: keep giving it while signs persist, and also reassess the diagnosis with expert help. Maintenance: 1 mg/kg q4–6h x24–48h",
    },
    // The two labels give another dose (from 1 mg/kg, 10 mg/kg at most), so they are named in the note, not here.
    doseSources: ["mh", "lit-rosenberg2015", "mm7-ch52", "lit-jsa-mh2025"],
    fieldSources: { notes: ["label-dantrium-iv"] },
    notVerified: [
      "Repeat every 5–10 min (M&M every 5 min; the labels say continuous push)",
      "Maintenance every 4–6 h (M&M every 6 h; the labels give oral dosing after a crisis)",
      "Stocking “>36 vials”",
    ],
  },
  {
    name: "Intralipid 20%",
    checkedOn: ON,
    sources: ["mm7-ch16", "barash9-ch22", "lit-leesohn2023", "last"],
    textbook: [
      {
        title: "Gas follows: bolus over 2–3 min, up to about 12 mL/kg",
        body: "The ASRA regimen, as restated in a 2023 Korean J Anesthesiol review and in Barash 9e Table 22-13: 20% lipid 1.5 mL/kg over 2–3 min, then 0.25 mL/kg/min, raised to 0.5 mL/kg/min if unstable; initial upper limit about 12 mL/kg. The app's earlier 1 min bolus is changed to 2–3 min; its 12 mL/kg maximum is kept (M&M and Gaba give 10 mL/kg).",
      },
      {
        title: "Dose",
        body: "M&M 7e ch 16: 20% lipid emulsion 1.5 mL/kg bolus, then 0.25 mL/kg/min; more can be given up to 10 mL/kg if cardiac function does not return; use epinephrine in 1 mcg/kg increments. Barash 9e ch 22 (Table 22-13, the ASRA advisory): bolus over 2–3 min (100 mL above 70 kg), infusion 200–250 mL over 15–20 min above 70 kg or 0.25 mL/kg/min below 70 kg; repeat the bolus and raise the infusion to 0.5 mL/kg/min if instability persists; continue at least 10 min after stability; upper limit about 12 mL/kg for initial dosing; start at the first sign of dysrhythmia. The table's printed bolus for patients under 70 kg reads 12 mL/kg, which equals its own upper limit; M&M gives 1.5 mL/kg.",
      },
    ],
    corrections: {
      dose: "LAST: 1.5 mL/kg IV bolus over 2–3 min; then 0.25 mL/kg/min; repeat bolus x2 if unstable; max 12 mL/kg",
    },
    notVerified: ["Egg or soy allergy; interference with ECMO"],
    doseSources: ["last", "lit-leesohn2023", "barash9-ch22"],
  },
);

// V-drug, nonopioid analgesics (read 5 December 2026): M&M 7e ch 9–10; Barash 9e ch 55 (text, Tables 55-6 and 55-8).
const pain = ["mm7-ch10", "barash9-ch55"];
drugChecks.push(
  {
    name: "Ketorolac",
    checkedOn: ON,
    sources: [...pain, "label-ketorolac", "lit-spindler1990"],
    textbook: [
      {
        title: "Dose",
        body: "Barash 9e ch 55: the optimal postoperative dose is 15–30 mg IV every 6–8 h, for no more than 5 days, reduced in renal failure; the inpatient table gives 15 mg IV every 6 h for 24 h. NSAIDs have a ceiling effect and are opioid-sparing, lowering nausea, vomiting and sedation.",
      },
      {
        title: "Cautions",
        body: "M&M 7e ch 10: an acetic acid NSAID available IV; COX-1 inhibition causes gastric upset and, at worst, upper GI bleeding with impaired platelet aggregation; avoid in reduced creatinine clearance and in patients who depend on renal prostaglandins (hypovolemia, heart failure, cirrhosis, diabetic nephropathy, hypercalcemia); all NSAIDs except low-dose aspirin raise stroke and MI risk.",
      },
      {
        title: "Gas follows: 120 mg a day, 60 mg in older or smaller patients",
        body: "The US label: one dose of 30 mg IV or 60 mg IM, or 30 mg every 6 h to 120 mg a day; at 65 years or older, under 50 kg or with raised creatinine, half of each (15 mg IV, 30 mg IM, 60 mg a day); no more than 5 days of injection and tablets together. The label does not include children. Barash's 15–30 mg every 6–8 h fits inside.",
      },
    ],
    // D-86 (V-D52f8): daily maximums and the reduced dose for older, small or renally impaired patients from the label.
    corrections: {
      dose:
        "Single dose 30 mg IV or 60 mg IM; repeated 15–30 mg IV/IM q6h; ≥ 65 y, < 50 kg or renal impairment: half doses (15 mg IV, 30 mg IM)",
      maxDose:
        "120 mg/day (60 mg/day if ≥ 65 y, < 50 kg or renal impairment); no more than 5 days in all",
    },
    notVerified: [
      "Pediatric 0.5 mg/kg (max 30 mg) (the US label does not include children)",
      "Neuraxial hematoma and age over 65 cautions",
    ],
    doseSources: ["label-ketorolac", "barash9-ch55"],
    fieldSources: { notes: ["lit-spindler1990"] },
  },
  {
    name: "Acetaminophen IV (Ofirmev)",
    checkedOn: ON,
    sources: [...pain, "label-ofirmev"],
    textbook: [
      {
        title: "Dose",
        body: "Barash 9e ch 55: above 50 kg, 1000 mg IV every 6 h; the 1 g/100 mL bag runs over 15 min through a peripheral line; the first dose can be given just before surgery; oral dosing is as effective and cheaper when the patient can take it (postoperative table: 650 mg orally every 4 h awake or 975 mg every 6 h). Acetaminophen with an NSAID is better than either alone.",
      },
      {
        title: "Cautions",
        body: "M&M 7e ch 10: acts on COX in the brain with no major effect elsewhere, so no anti-inflammatory or platelet effect; high doses produce enough N-acetyl-p-benzoquinone imine to cause hepatic failure, and acetaminophen is now the commonest cause of acute liver failure in western countries. Barash: avoid in acute decompensated liver failure.",
      },
      {
        title: "Gas follows: the label's weight and age limits",
        body: "The US label: 50 kg and over, 1000 mg every 6 h or 650 mg every 4 h to 4000 mg a day; under 50 kg and children 2–12 years, 15 mg/kg every 6 h or 12.5 mg/kg every 4 h to 75 mg/kg a day; infants 29 days to 2 years, 15 mg/kg every 6 h to 60 mg/kg a day; neonates, 12.5 mg/kg every 6 h to 50 mg/kg a day. Each dose runs over 15 min, at least 4 h apart (6 h under 2 years); Barash 9e ch 55 gives the same adult dose. Count every acetaminophen source in the day.",
      },
    ],
    // D-86 (V-D52f8): v1 applied 4 g/day to everyone; the label caps under 50 kg at 75 mg/kg/day and gives infant and neonate doses.
    corrections: {
      dose:
        "≥ 50 kg: 1000 mg IV q6h (or 650 mg q4h), max 4 g/day; < 50 kg: 15 mg/kg q6h (or 12.5 mg/kg q4h), max 75 mg/kg/day; 15-min infusion, at least 4 h apart",
      pediatricDose:
        "2–12 y: 15 mg/kg IV q6h (max 75 mg/kg/day); 29 days–2 y: 15 mg/kg q6h (max 60 mg/kg/day); neonates ≥ 32 wk: 12.5 mg/kg q6h (max 50 mg/kg/day)",
    },
    notVerified: [
      "Warfarin interaction",
    ],
    doseSources: ["label-ofirmev", "barash9-ch55"],
  },
  {
    name: "Gabapentin",
    checkedOn: ON,
    sources: [...pain, "lit-verret2020"],
    textbook: [
      {
        title: "Dose",
        body: "Barash 9e ch 55: in the opioid-naive patient the preoperative dose should rarely exceed 300 mg orally (Table 55-6: 300 mg under 65 years, 100–300 mg over 65), and a gabapentinoid should not be combined with a preoperative sustained-release opioid: more than 300 mg with sustained-release oxycodone was linked to postoperative respiratory depression after hip and knee arthroplasty. Higher doses only in rare cases, such as opioid-dependent patients or those at high risk of chronic postsurgical pain (eg, thoracotomy). Fully renally cleared: adjust in renal failure.",
      },
      {
        title: "Evidence and effects",
        body: "Barash: absorption is saturable (duodenum only), so higher doses add less; antacids impair absorption; side effects are sedation, headache, dizziness and visual disturbance; a meta-analysis of 281 trials found lower pain at 6 h but not by a clinically significant margin, so its routine role is inconclusive. M&M 7e ch 10: included in many multimodal protocols, especially after joint arthroplasty; mechanism uncertain and unrelated to GABA receptors.",
      },
      {
        title: "Gas follows: not routinely for postoperative pain",
        body: "Verret 2020 (281 trials, 24,682 adults; Barash 9e ch 55 reports the same 281-trial result) found pain lower at 6–48 h but always by less than the minimally important difference of 10 points out of 100, no effect at 72 h or on chronic postsurgical pain, less nausea and vomiting, and more dizziness and visual disturbance; it does not support routine gabapentin or pregabalin for postoperative pain. Where a gabapentinoid is used, the dose on this page applies.",
      },
    ],
    corrections: {
      notes:
        "Pain scores fall slightly but by less than a clinically important difference; no effect on chronic postsurgical pain; not recommended routinely (Verret 2020). Less PONV; more dizziness, sedation and visual disturbance; respiratory depression with opioids. Reduce the dose in renal impairment.",
      dose: "Periop premedication: no more than 300 mg PO in most opioid-naive patients (100–300 mg over 65 years); higher doses only for opioid-dependent patients or high risk of chronic postsurgical pain; avoid with a preoperative sustained-release opioid",
    },
    notVerified: [
      "Onset 1–2 hr; duration 6–8 hr",
    ],
    doseSources: ["barash9-ch55", "lit-verret2020"],
  },
  {
    name: "Ketamine (analgesic)",
    checkedOn: ON,
    sources: ["mm7-ch9", "barash9-ch55", "lit-schwenk2018"],
    textbook: [
      {
        title: "Dose",
        body: "Barash 9e ch 55: low-dose ketamine is, by the 2018 ASRA consensus, a bolus of 0.35 mg/kg or less or an infusion of 1 mg/kg/h or less; for the opioid-tolerant patient, 0.5 mg/kg at the start of the case then 10 mcg/kg/min for its duration, continued up to 48 h after surgery without serious complications; perioperative use for up to 48 h can cut opioid use by up to about 40%. Not recommended as the only drug in an IV PCA.",
      },
      {
        title: "Indications and contraindications",
        body: "Barash: ASRA supports subanesthetic ketamine for painful surgery, opioid-tolerant patients, sickle cell crisis with opioid tolerance and obstructive sleep apnea; contraindications are poorly controlled cardiovascular disease, pregnancy, active psychosis and severe liver disease. M&M 7e ch 9: small infusions supplement anesthesia and reduce opioid needs; even subanesthetic doses can cause hallucinations, usually prevented by a small midazolam dose.",
      },
      {
        title: "Gas follows: bolus up to 0.35 mg/kg, infusion up to 1 mg/kg/h",
        body: "The 2018 ASRA, AAPM and ASA consensus on intravenous ketamine for acute pain (Schwenk 2018) sets these as the usual ceilings without intensive monitoring, as Barash 9e ch 55 also reports; the panel allows doses outside the range for individual reasons, such as opioid tolerance. Barash's 0.5 mg/kg start-of-case bolus is that opioid-tolerant case. The card's 0.1–0.5 mg/kg range above is unchanged.",
      },
    ],
    corrections: {},
    notVerified: [
      "Bolus up to 0.5 mg/kg (ASRA low-dose ceiling 0.35 mg/kg; Barash uses 0.5 mg/kg for opioid-tolerant patients)",
      "Duration 15–30 min",
      "Pediatric 0.1–0.3 mg/kg",
    ],
  },
);

// V-drug, bronchodilators (read 5 December 2026): Stoelting 6e ch 25; Barash 9e ch 13; M&M 7e ch 13.
drugChecks.push(
  {
    name: "Albuterol (Salbutamol)",
    checkedOn: ON,
    sources: ["stoelting6-ch25", "barash9-ch13", "gina2026", "gaba3e"],
    textbook: [
      {
        title: "Use and effects",
        body: "Stoelting 6e ch 25: inhaled short-acting β2 agonists are the mainstay for bronchospasm, wheeze and airflow obstruction, acting within minutes and lasting up to 4–6 h; albuterol can also be given IV, but IV and inhaled β2 agonists bronchodilate equally and IV routes cause more side effects, so inhaled therapy is first line. Systemic absorption causes tremor and tachycardia, hyperglycemia, hypokalemia and hypomagnesemia; in severe asthma PaO₂ may fall 5 mm Hg or more from vasodilation in poorly ventilated lung; tolerance shortens the effect with regular use. Barash 9e ch 13: β2 selectivity is lost at larger doses, bringing β1 effects (tachycardia, arrhythmias).",
      },
      {
        title: "Gas follows: 4–6 puffs at a time, up to 3 times",
        body: "GINA 2026: inhaled salbutamol by pMDI and spacer is the usual bronchodilator, for example 4 puffs taken one at a time and repeated during the first hour, more for a severe attack; 2.5 mg by nebulizer where a spacer cannot be used. From 6 years up: 4–6 puffs or 2.5 mg nebulized in a moderate attack, 6–10 puffs or 5 mg in a severe one, 20–30 min apart, up to 3 times; in a mild one 4 puffs, repeated once after 30–60 min if needed. Intravenous β2 agonists are not supported for most severe exacerbations. Children 5 years and under: 4 or more puffs (100 mcg) by spacer with a face mask if needed, or 2.5 mg nebulized, every 20 min up to 3 times. High doses bring tachycardia, hypokalemia and lactic acidosis. Stoelting 6e ch 25: inhaled and IV β2 agonists bronchodilate equally, and IV routes cause more side effects.",
      },
      {
        title: "Under anesthesia: 4–8 puffs into the circuit",
        body: "The 4–6 puffs above are GINA's, for an asthma attack outside anesthesia. For bronchospasm under anesthesia the crisis page follows Gaba 3e Event 29: 4–8 puffs (90 mcg each) into the breathing circuit, again after 10 min if there is no response and no tachycardia, then 4–8 puffs or 2.5 mg nebulized every 20 min. A larger dose may be needed through a tracheal tube. Inhaled treatment comes first here too (Stoelting 6e ch 25).",
      },
    ],
    // S-672: the crisis page's dose, with its own source and setting; the dose above it is for an asthma attack.
    // D-86 (V-D52f9, V-D52z): exacerbation doses from GINA 2026 (Boxes 9-4 and 9-6 from 6 years, 12-4 below); it does not
    // support routine IV β2 agonists and gives no IV dose, and neither does Stoelting.
    corrections: {
      dose:
        "MDI with spacer: 4–6 puffs (100 mcg each), one at a time, q20–30min ×3 (severe: 6–10 puffs); Neb: 2.5 mg q20–30min ×3 (severe: 5 mg); IV not routinely recommended (0.25–0.5 mg over 15 min is not in GINA or Stoelting)",
      pediatricDose:
        "≤ 5 y: 4 or more puffs (100 mcg) by spacer, or 2.5 mg nebulized, every 20 min up to 3 times, then reassess; ≥ 6 y: 4–6 puffs, or 2.5 mg nebulized, q20–30min ×3 (severe: 6–10 puffs, or 5 mg)",
    },
    notVerified: [
      "IV 0.25–0.5 mg over 15 min (no source read gives an IV dose)",
      "MAOI and tricyclic interactions",
    ],
    doseSources: ["gina2026", "stoelting6-ch25"],
    fieldSources: { pediatricDose: ["gina2026"] },
  },
  {
    name: "Ipratropium",
    checkedOn: ON,
    sources: ["stoelting6-ch25", "barash9-ch13", "mm7-ch13", "gina2026", "gaba3e"],
    textbook: [
      {
        title: "Use and effects",
        body: "M&M 7e ch 13: ipratropium solution 0.5 mg in 2.5 mL is effective for acute bronchospasm in COPD, particularly with a β agonist such as albuterol; its quaternary structure limits systemic absorption. Barash 9e ch 13: bronchodilation is less than with β2 agonists; more effective in COPD than in asthma; no anticholinergic side effects other than dry mouth. Stoelting 6e ch 25: short-acting; rescue therapy in COPD and asthma exacerbations but not for routine asthma management; side effects are dry mouth, urinary retention, and pupil dilation and blurred vision if it reaches the eyes.",
      },
      {
        title: "Gas follows: add it to albuterol in moderate or severe attacks",
        body: "GINA 2026: in the emergency department, salbutamol with ipratropium lowered hospital admission compared with salbutamol alone in adults and children with moderate or severe exacerbations, with less nausea and tremor; it added nothing for children already admitted. Children 5 years and under: 4 puffs of 20 mcg by spacer, or 0.25 mg nebulized, with each salbutamol dose, up to 3 times; from 6 years up, the same doses. M&M gives 0.5 mg nebulized for acute bronchospasm in COPD, twice the GINA dose.",
      },
      {
        title: "The bronchospasm crisis page: 0.5 mg nebulized",
        body: "GINA's doses are for an asthma attack outside anesthesia. The bronchospasm crisis page gives 0.5 mg nebulized, M&M 7e ch 13's dose for acute bronchospasm in COPD, not for bronchospasm under anesthesia. For that, Gaba 3e Event 29 gives ipratropium combined with albuterol by inhaler, 8 puffs to start.",
      },
    ],
    // D-86 (V-D52f9, V-D52z): doses from GINA 2026 (4 puffs of 20 mcg, or 0.25 mg nebulized, with each SABA dose, at any
    // age); the 0.5 mg nebulized is M&M's, for COPD.
    corrections: {
      dose:
        "MDI with spacer: 4 puffs every 20–30 min up to 3 times (2–4 puffs is not in GINA); Neb: 0.5 mg (GINA: 0.25 mg) every 20–30 min up to 3 times, with albuterol",
      pediatricDose:
        "≤ 5 y: 4 puffs (20 mcg each) by spacer, or 0.25 mg nebulized, with each albuterol dose, up to 3 times; ≥ 6 y: the same, in a moderate or severe attack",
    },
    notVerified: [
      "Onset 15–30 min; duration 4–6 hr",
      "Adult MDI 2–4 puffs (GINA gives 4; the HFA label's COPD maximum is 12 inhalations a day)",
    ],
    doseSources: ["gina2026", "mm7-ch13"],
    fieldSources: { pediatricDose: ["gina2026"] },
  },
);

export const drugCheckFor = (name: string) =>
  drugChecks.find((c) => c.name === name);

/** A v1 monograph with its checked corrections applied; unchanged when it has none. */
export function checkedDrug(d: Drug): Drug {
  const c = drugCheckFor(d.name);
  return c ? { ...d, ...c.corrections } : d;
}

export const checkedDrugs: Drug[] = allDrugs.map(checkedDrug);
