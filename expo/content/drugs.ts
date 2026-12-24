/** Concise source reconciliations, not complete prescribing information. */
export interface DrugReference {
  id: string;
  name: string;
  category: string;
  aliases: string[];
  source: string;
  url?: string;
  scope: string;
  dose: string;
  warning: string;
  learn: string;
  related: string[];
  /** A page with no v1.0.0 monograph: its textbook notes and the sources they name (content/drugChecks.ts has the others'). */
  books?: { sources: string[]; notes: { title: string; body: string }[] };
}
const dm = (id: string) =>
  `https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${id}`;
export const drugReferences: DrugReference[] = [
  {
    id: "1",
    name: "Propofol",
    category: "Induction / sedation",
    aliases: ["Diprivan"],
    source: "label-propofol",
    url: dm("10272dc1-657d-4798-a34a-b6341b92e560"),
    scope: "Selected US label; adult IV induction of general anesthesia.",
    dose: "Healthy adults under 65, ASA I–II: 2–2.5 mg/kg titrated to response. Elderly, debilitated or ASA III–IV patients: approximately 1–1.5 mg/kg with slower titration. These are induction contexts, not interchangeable sedation regimens.",
    warning:
      "Apnea and cardiovascular depression require monitoring and immediate ventilatory support capability. Maintain strict aseptic handling. Check the exact formulation and its contraindications, including the label’s component/hypersensitivity restrictions.",
    learn:
      "The old single range concealed population and indication differences. Do not extrapolate induction values to ICU or procedural sedation.",
    related: ["infusion", "dilution"],
  },
  {
    id: "2",
    name: "Etomidate",
    category: "Induction",
    aliases: ["Amidate"],
    source: "label-etomidate",
    url: "https://www.dailymed.nlm.nih.gov/dailymed/getFile.cfm?setid=4312e3c3-34de-4cb3-8abd-c24d24a4bea1&type=pdf",
    scope: "US label; IV induction in adults and children over 10 years.",
    dose: "Usual induction dose in the label: 0.3 mg/kg IV over 30–60 seconds, individualized to response. See the full label for the permitted range and population limits.",
    warning:
      "Review adrenal effects and the complete product warnings. A hemodynamically favorable profile is not a guarantee of stability.",
    learn:
      "Dose, injection rate, co-administered agents and patient physiology all need explicit review.",
    related: ["infusion"],
  },
  {
    id: "3",
    name: "Ketamine",
    category: "Induction",
    aliases: ["Ketalar"],
    source: "label-ketamine",
    url: dm("bb912318-2e22-4469-b0a2-774803ee1bb8"),
    scope: "Selected US label; induction of general anesthesia.",
    dose: "IV induction label range: 1–4.5 mg/kg slowly over 60 seconds; an alternative label regimen is 1–2 mg/kg at 0.5 mg/kg/min. The IM induction range is 6.5–13 mg/kg. These are not analgesia or procedural-sedation instructions.",
    warning:
      "Do not give the 100 mg/mL product IV without appropriate dilution. Contraindicated when a substantial blood-pressure rise would be hazardous. Respiratory depression and emergence reactions can occur.",
    learn:
      "Route and indication materially change the regimen. Confirm the exact product, monitoring and rescue resources.",
    related: ["dilution", "infusion"],
  },
  {
    id: "4",
    name: "Midazolam",
    category: "Sedation",
    aliases: ["Versed"],
    source: "label-midazolam",
    url: dm("5e85e477-d483-4345-8d7b-d7dcdc3e0652"),
    scope: "Selected US injection label; adult sedation.",
    dose: "The initial adult IV sedation dose may be as low as 1 mg and should not exceed 2.5 mg in a normal healthy adult. Titrate slowly, allowing time to assess effect; use the full label for injection timing, increments and age/comorbidity adjustments.",
    warning:
      "Respiratory depression and arrest are possible, particularly with other depressants. Monitoring and immediate airway/resuscitation capability are required.",
    learn:
      "A universal mg/kg dose is insufficient for sedation. Review concurrent opioids, age, health status and cumulative dosing.",
    related: ["drug-18"],
  },
  {
    id: "5",
    name: "Fentanyl",
    category: "Opioid",
    aliases: ["Sublimaze"],
    source: "label-fentanyl",
    url: dm("aacf276b-e133-4199-ad3f-67b894744c04"),
    scope: "Selected US injectable product label.",
    dose: "Choose the indication-specific regimen from the full label or local formulary. The former universal 1–3 mcg/kg range is not presented as a complete dosing rule.",
    warning:
      "Titrate and monitor for respiratory depression, cardiovascular depression and skeletal-muscle rigidity. Co-administered depressants and interacting drugs can change risk.",
    learn:
      "Plan ventilation, monitoring and postoperative analgesia; onset and duration are not fixed guarantees.",
    related: ["drug-19", "infusion"],
  },
  {
    id: "6",
    name: "Sufentanil",
    category: "Opioid",
    aliases: ["Sufenta"],
    source: "label-sufentanil",
    url: dm("20293943-46ff-4345-1aa4-929b4e017a25"),
    scope:
      "US label; intravenous and epidural routes have different indications.",
    dose: "Use the route- and indication-specific label regimen. No generic bolus is calculated here.",
    warning:
      "Only personnel trained in potent-opioid respiratory effects should administer it. Check CYP3A4 interactions. An epidural preparation or dose must not be treated as an intrathecal regimen.",
    learn:
      "Confirm route, exact preparation, intended anesthetic role and postoperative monitoring. Potency comparisons are not dose-conversion instructions.",
    related: ["drug-19", "anticoag"],
  },
  {
    id: "7",
    name: "Remifentanil",
    category: "Opioid",
    aliases: ["Ultiva"],
    source: "label-remifentanil",
    url: "https://dailymed.nlm.nih.gov/dailymed/getFile.cfm?setid=9d289052-1eb6-4ba2-a3ca-d2e542a052ae",
    scope: "US IV product label; regimen depends on anesthetic setting.",
    dose: "Use the appropriate label infusion table with the co-administered anesthetic and patient population. This card does not prescribe a universal bolus or infusion.",
    warning:
      "Monitor for respiratory depression. Analgesic effect subsides rapidly after stopping; the label describes loss of analgesia within approximately 5–10 minutes.",
    learn:
      "Plan an appropriate transition to postoperative analgesia before discontinuation. Verify preparation and pump concentration.",
    related: ["infusion", "dilution"],
  },
  {
    id: "8",
    name: "Succinylcholine",
    category: "Neuromuscular blocker",
    aliases: ["sux", "suxamethonium", "Anectine"],
    source: "label-succinylcholine",
    url: dm("690a0231-dbba-4695-a843-842a14c6587c"),
    scope: "US label revised June 2026; IV adult intubation context.",
    dose: "Label average for adult IV intubation is 0.6 mg/kg, with an individualized range of 0.3–1.1 mg/kg. This card does not substitute for a reviewed rapid-sequence protocol.",
    warning:
      "Boxed warning: pediatric hyperkalemic rhabdomyolysis, dysrhythmia, arrest and death. Pediatric use is reserved for emergency airway indications specified by the label. Review contraindications and MH susceptibility before use.",
    learn:
      "Paralysis does not provide anesthesia. Confirm ventilation capability, exact formulation and dilution instructions; pediatric and IM doses are not inferred from the adult regimen.",
    related: ["mh", "failed-airway"],
  },
  {
    id: "9",
    name: "Rocuronium",
    category: "Neuromuscular blocker",
    aliases: ["Zemuron"],
    source: "label-rocuronium",
    url: dm("309aeb1b-8022-4df7-8194-ae6529e3395c"),
    scope: "US injection label; adult IV tracheal intubation.",
    dose: "Label initial routine-intubation dose: 0.6 mg/kg IV. Rapid-sequence label range: 0.6–1.2 mg/kg. Individualize and assess neuromuscular response.",
    warning:
      "Medication-selection errors with neuromuscular blockers can be fatal. Ensure anesthesia, ventilation and monitoring. Additional dosing and recovery assessment require neuromuscular monitoring.",
    learn:
      "Recovery time varies with patient factors and anesthetic technique. Reversal depends on measured depth, agent and renal context.",
    related: ["reversal", "drug-17"],
  },
  {
    id: "10",
    name: "Cisatracurium",
    category: "Neuromuscular blocker",
    aliases: ["Nimbex"],
    source: "label-cisatracurium",
    url: dm("1c6a8b98-deac-4e25-b4a0-5d0af5090281"),
    scope:
      "US label; adult IV intubation under specified anesthetic techniques.",
    dose: "Adult label initial bolus: 0.15–0.2 mg/kg IV with the anesthetic techniques described in the label. Pediatric regimens are separate.",
    warning:
      "Not recommended for rapid-sequence intubation because of onset time. Ensure anesthesia, ventilation and neuromuscular monitoring.",
    learn:
      "An elimination mechanism does not eliminate the need to monitor block depth and recovery.",
    related: ["reversal"],
  },
  {
    id: "11",
    name: "Epinephrine",
    category: "Vasopressor / resuscitation",
    aliases: ["adrenaline"],
    source: "rcuk",
    scope:
      "Indication-specific references; UK perioperative anaphylaxis and AHA adult arrest are separate algorithms.",
    dose: "Open the relevant crisis reference. Anaphylaxis, adult arrest and LAST use different routes, preparations and dosing contexts; no universal “push-dose” value is shown.",
    warning:
      "Verify concentration and units at every step. Do not interchange mg and mcg or copy an arrest dose into another indication.",
    learn:
      "Use the locally adopted algorithm and exact product preparation. LAST can require modified resuscitation.",
    related: ["anaphylaxis", "arrest", "last", "dilution"],
  },
  {
    id: "12",
    name: "Phenylephrine",
    category: "Vasopressor",
    aliases: ["Neo-Synephrine"],
    source: "label-phenylephrine",
    url: dm("5788f8c6-f868-4b83-81dc-dc485d8716c0"),
    scope:
      "Selected US concentrate label; vasodilatory hypotension during anesthesia.",
    dose: "This label uses an initial IV bolus of 40–100 mcg, repeated every 1–2 minutes as needed, with a total bolus limit of 200 mcg before moving to its infusion pathway. Do not generalize these instructions to every product.",
    warning:
      "The cited concentrate requires dilution. Correct volume depletion and assess response. Check the available product rather than assuming a syringe concentration.",
    learn:
      "Product labels can differ. Match the source to the vial or premixed product and local protocol.",
    related: ["dilution", "infusion"],
  },
  {
    id: "13",
    name: "Ephedrine sulfate",
    category: "Vasopressor",
    aliases: ["Akovaz", "ephedrine"],
    source: "label-ephedrine",
    url: dm("552c341b-4892-4dc7-8b9f-cb6be914b0d1"),
    scope:
      "Selected US concentrate label; clinically important hypotension during anesthesia.",
    dose: "Initial IV bolus 5–10 mg ephedrine sulfate, with further boluses as needed up to a total of 50 mg according to the label.",
    warning:
      "The 50 mg/mL concentrate requires dilution. Ready-to-use preparations differ; verify the product and whether the stated amount is sulfate or base.",
    learn:
      "Titrate to the intended hemodynamic response and review the full label for precautions and interactions.",
    related: ["dilution"],
  },
  {
    id: "14",
    name: "Vasopressin",
    category: "Vasopressor",
    aliases: ["Vasostrict"],
    source: "label-vasopressin",
    url: dm("b1147beb-743e-4c62-8927-91192447f8b8"),
    scope: "Selected US label; adult vasodilatory shock.",
    dose: "Label IV infusion ranges differ by context: post-cardiotomy shock 0.03–0.1 units/min; septic shock 0.01–0.07 units/min. Consult the label for initiation, titration and tapering.",
    warning:
      "Verify dilution and units/min. The former generic 1–4 unit IV bolus is not presented as a labeled universal regimen.",
    learn:
      "Match the indication and product; these ranges do not replace a local shock pathway.",
    related: ["hemodynamics"],
  },
  {
    id: "15",
    name: "Norepinephrine",
    category: "Vasopressor",
    aliases: ["noradrenaline", "Levophed"],
    source: "label-norepinephrine",
    url: "https://www.dailymed.nlm.nih.gov/dailymed/getFile.cfm?setid=cc9ecec5-3bd7-4132-9745-7666bac8ceac&type=pdf",
    scope: "Selected US concentrate label; IV infusion.",
    dose: "The cited label starts at 8–12 mcg/min IV infusion and adjusts to the hemodynamic response. This is not the same unit as mcg/kg/min.",
    warning:
      "Verify the exact product, dilution, line and monitoring requirements in the full label. The former generic IV bolus has been removed.",
    learn:
      "Record final concentration before converting a prescribed dose to a pump rate. Weight-normalized protocols require a separate explicit weight.",
    related: ["infusion", "dilution"],
  },
  {
    id: "16",
    name: "Neostigmine",
    category: "Reversal",
    aliases: ["Bloxiverz"],
    source: "label-neostigmine",
    url: dm("088f96eb-20b8-48f8-ac83-329f75a44ce1"),
    scope: "US label; IV reversal of nondepolarizing block.",
    dose: "Label range 0.03–0.07 mg/kg IV according to block and agent context; maximum is the lower of 0.07 mg/kg and 5 mg. Administer the indicated anticholinergic before or with it.",
    warning:
      "Use quantitative neuromuscular assessment and the locally adopted reversal guideline. “More than two twitches” alone does not establish appropriate use or adequate recovery.",
    learn:
      "Label dose ranges and professional guidance on when to select a reversal strategy answer different questions.",
    related: ["reversal", "drug-28"],
  },
  {
    id: "17",
    name: "Sugammadex",
    category: "Reversal",
    aliases: ["Bridion"],
    source: "bridion",
    scope: "Merck US prescribing information, March 2026.",
    dose: "See the linked reversal reference for agent- and depth-specific 2, 4 and 16 mg/kg contexts. Use actual body weight as specified by the label.",
    warning:
      "Do not apply immediate rocuronium reversal instructions to every agent, population or block depth. Review renal function and contraindications.",
    learn:
      "Document quantitative recovery; reversal drug administration is not proof of readiness for extubation.",
    related: ["reversal"],
  },
  {
    id: "18",
    name: "Flumazenil",
    category: "Reversal",
    aliases: ["Romazicon"],
    source: "label-flumazenil",
    url: dm("53d9144a-b7ee-b52a-e063-6294a90a09c5"),
    scope: "Selected US label; benzodiazepine sedation reversal in adults.",
    dose: "Initial label dose for conscious-sedation reversal: 0.2 mg IV over 15 seconds. Use the complete indication-specific titration instructions; overdose and sedation-reversal regimens differ.",
    warning:
      "Seizures and resedation are important risks. Assess dependence, withdrawal, seizure history and possible mixed overdose before use.",
    learn:
      "A generic 3–5 mg maximum obscures indication differences and has been removed. Continue monitoring after initial improvement.",
    related: ["drug-4"],
  },
  {
    id: "19",
    name: "Naloxone",
    category: "Reversal",
    aliases: ["Narcan"],
    source: "label-naloxone",
    url: dm("21d20dff-6efe-481e-a5a0-9c80ded73ca9"),
    scope:
      "Selected US injectable label; postoperative adult opioid respiratory depression.",
    dose: "Label postoperative IV titration uses 0.1–0.2 mg increments every 2–3 minutes to adequate ventilation and alertness without excessive pain. Community overdose products and regimens differ.",
    warning:
      "Recurrent depression, abrupt withdrawal and cardiovascular/pulmonary adverse effects require monitoring and an ongoing airway/ventilation plan.",
    learn:
      "The opioid can outlast the antagonist. A single response does not establish durable recovery.",
    related: ["drug-5"],
  },
  {
    id: "20",
    name: "Sevoflurane",
    category: "Inhaled anesthetic",
    aliases: ["Ultane"],
    source: "label-sevoflurane",
    url: dm("22700993-851a-48aa-941e-1d2b6b04081f"),
    scope: "US inhaled product labeling.",
    dose: "Use the age-specific MAC table and the exact product’s administration instructions. A single adult MAC or emergence-time estimate is not universal.",
    warning:
      "Review fresh-gas flow, absorbent compatibility, contraindications and MH susceptibility using the complete product label.",
    learn:
      "MAC changes with age and co-administered agents. End-tidal concentration is not a guaranteed individual response.",
    related: ["mh", "ventilation"],
  },
  {
    id: "21",
    name: "Desflurane",
    category: "Inhaled anesthetic",
    aliases: ["Suprane"],
    source: "label-desflurane",
    url: "https://dailymed.nlm.nih.gov/dailymed/fda/fdaDrugXsl.cfm?setid=21ba0e18-3dbc-4feb-a3a4-f6470c00910a&type=display",
    scope: "Selected US inhaled product label.",
    dose: "Use age- and context-specific label concentrations with the required delivery equipment; no fixed emergence time is asserted.",
    warning:
      "Contraindicated for inhalational induction in pediatric patients because of upper-airway adverse events. Pediatric maintenance has separate conditions, including prior induction with another agent and intubation.",
    learn:
      "Review airway reactivity, patient suitability and the complete contraindications before choosing an inhaled agent.",
    related: ["mh", "ventilation"],
  },
  {
    id: "22",
    name: "Isoflurane",
    category: "Inhaled anesthetic",
    aliases: ["Forane"],
    source: "label-isoflurane",
    url: "https://dailymed.nlm.nih.gov/dailymed/fda/fdaDrugXsl.cfm?setid=525a2467-548d-4b10-b181-91b90e99ae1b&type=display",
    scope: "US inhaled product label.",
    dose: "Use the age- and anesthetic-context-specific label table. No universal MAC value or emergence time is shown.",
    warning:
      "Contraindications include known or suspected genetic MH susceptibility and specified prior hepatic reactions to halogenated anesthetics. Review the complete label.",
    learn:
      "Assess patient factors, co-administered drugs and monitoring rather than relying on a fixed duration.",
    related: ["mh", "ventilation"],
  },
  {
    id: "23",
    name: "Nitrous oxide",
    category: "Inhaled anesthetic adjunct",
    aliases: ["N2O", "laughing gas"],
    source: "nitrous",
    url: "https://www.gov.uk/drug-safety-update/nitrous-oxide-neurological-and-haematological-toxic-effects",
    scope: "MHRA safety communication; not a complete product monograph.",
    dose: "No dosing or MAC recommendation is supplied by this safety reference. Consult the exact medical-gas product information and local practice.",
    warning:
      "Nitrous oxide can inactivate vitamin B12 and cause neurological or hematological toxicity; consider susceptibility and exposure history.",
    learn:
      "This entry is a safety reference. The current local medical-gas monograph must supply additional contraindications, administration and occupational precautions.",
    related: ["ventilation"],
  },
  // J-K35a: antiemetics for the plan form's PONV section (W-07 found the library had none). Dosing reconciled from the
  // 4th consensus PONV guideline (Gan 2020), not complete prescribing information; each cites ponv-2020.
  {
    id: "24",
    name: "Ondansetron",
    category: "Antiemetic",
    aliases: ["Zofran", "5-HT3 antagonist"],
    source: "ponv-2020",
    scope: "Adult PONV prophylaxis and rescue; a first-generation 5-HT3 receptor antagonist.",
    dose: "4th consensus guidelines (2020): 4 mg IV for prophylaxis, given near the end of surgery; 4 mg IV is also a rescue dose if none was given. Oral 8 mg is an alternative for prophylaxis.",
    warning:
      "Dose-dependent QT prolongation; the single IV dose should not exceed 16 mg. Use caution with other QT-prolonging drugs and in congenital long-QT syndrome.",
    learn:
      "Antiemetics are chosen by baseline risk and combined across drug classes; a 5-HT3 antagonist, dexamethasone and a third agent are common partners. This card does not set the regimen.",
    related: [],
  },
  {
    id: "25",
    name: "Dexamethasone",
    category: "Antiemetic",
    aliases: ["Decadron", "corticosteroid antiemetic"],
    source: "ponv-2020",
    scope: "Adult PONV prophylaxis; a corticosteroid used for its antiemetic effect.",
    dose: "4th consensus guidelines (2020): 4–8 mg IV for prophylaxis, given after induction rather than at the end of surgery so the onset matches emergence.",
    warning:
      "A single dose transiently raises blood glucose; weigh this in diabetes. Perioperative single-dose use has not been shown to raise wound-infection rates in the guideline review, but confirm local policy.",
    learn:
      "Given early because its antiemetic onset is slow. It pairs well with a 5-HT3 antagonist; the combination outperforms either alone. This card does not set the regimen.",
    related: [],
  },
  {
    id: "26",
    name: "Droperidol",
    category: "Antiemetic",
    aliases: ["Inapsine", "butyrophenone"],
    source: "ponv-2020",
    scope: "Adult PONV prophylaxis and rescue; a butyrophenone dopamine (D2) antagonist.",
    dose: "4th consensus guidelines (2020): 0.625–1.25 mg IV for prophylaxis, usually near the end of surgery.",
    warning:
      "FDA boxed warning for QT prolongation and torsades de pointes; the guideline notes the warning is debated at antiemetic doses. Review the ECG and other QT-prolonging drugs; haloperidol is an alternative.",
    learn:
      "A dopamine antagonist, effective at low antiemetic doses and additive with agents of other classes. This card does not set the regimen.",
    related: [],
  },
  {
    id: "27",
    name: "Aprepitant",
    category: "Antiemetic",
    aliases: ["Emend", "NK1 antagonist"],
    source: "ponv-2020",
    scope: "Adult PONV prophylaxis, especially higher-risk or longer cases; a neurokinin-1 (NK1) receptor antagonist.",
    dose: "4th consensus guidelines (2020): 40 mg orally within about 3 hours before induction. Its long action helps cover vomiting over the first 24–48 hours.",
    warning:
      "A CYP3A4 substrate and moderate inhibitor; check interactions (for example with some chemotherapy and dexamethasone exposure). It is more effective against vomiting than nausea.",
    learn:
      "An NK1 antagonist added to a 5-HT3 antagonist and dexamethasone for multimodal prophylaxis in high-risk patients. This card does not set the regimen.",
    related: [],
  },
  // S-679: Robinul is the brand of the injection (Drugs@FDA, NDA 017558). Its sections are in content/drugDetails.ts.
  {
    id: "28",
    name: "Glycopyrrolate",
    category: "Reversal / anticholinergic",
    aliases: ["Robinul"],
    source: "label-glycopyrrolate",
    scope:
      "US label; anesthesia uses in adults: given with neostigmine or pyridostigmine, for vagal bradycardia, and to dry secretions. The label's peptic ulcer dose is not shown.",
    dose: "Reversal: 0.2 mg IV for each 1 mg of neostigmine or 5 mg of pyridostigmine; the two may be given together. Bradycardia from a vagal reflex or a drug: 0.1 mg IV, repeated every 2–3 min as needed. To dry secretions before induction: 0.004 mg/kg IM, 30–60 min before.",
    warning:
      "Raises heart rate: look for the cause of a tachycardia first, and take care with coronary disease, heart failure, arrhythmia, hypertension or hyperthyroidism. Can raise eye pressure in glaucoma. Some vials contain benzyl alcohol: for a newborn, through 44 weeks postmenstrual age, use one without it.",
    learn:
      "It blocks the slow heart rate and secretions that neostigmine causes; it does not reverse the neuromuscular block itself. The dose depends on the use, so match the row to the reason for giving it.",
    related: ["reversal", "drug-16"],
    books: {
      sources: ["mm7-ch12", "mm7-ch13", "barash9-ch21", "gaba3e", "aha2025-acls"],
      notes: [
        {
          title: "Doses",
          body: "M&M 7e ch 13: the usual dose is half that of atropine; as premedication 0.005–0.01 mg/kg, up to 0.2–0.3 mg in adults. With neostigmine, M&M 7e ch 12 and Barash 9e ch 21 give the label's 0.2 mg per 1 mg. With pyridostigmine, M&M gives 0.05 mg per 1 mg, or 0.25 mg for 5 mg, where the label gives 0.2 mg.",
        },
        {
          title: "Compared with atropine",
          body: "Its onset matches neostigmine's, with less tachycardia than atropine (M&M 7e ch 12). It lasts 2–4 h after an IV dose, against 30 min for atropine, and hardly enters the brain or the eye; heart rate usually rises after an IV dose but not after an IM one (M&M 7e ch 13).",
        },
        {
          title: "Bradycardia during anesthesia: books and label differ",
          body: "Gaba 3e gives more than the label: 0.2 mg IV, repeated as needed, for mild to moderate symptoms in an adult (Event 22), and 10–20 mcg/kg IV, up to 0.4 mg, for a child who is stable (Event 95). In an unstable patient it gives atropine and epinephrine instead. The AHA 2025 adult bradycardia algorithm also gives atropine, 1 mg IV. M&M 7e ch 13 gives no dose for bradycardia.",
        },
      ],
    },
  },
];
