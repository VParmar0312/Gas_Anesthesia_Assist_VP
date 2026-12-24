/** New clinical fields carry provenance; a reconciled fact is never clinical approval. */
export type FactStatus = "pending" | "source-reconciled";
export type DrugSection =
  | "mechanism"
  | "onset"
  | "duration"
  | "pediatrics"
  | "contraindications"
  | "interactions"
  | "effects"
  | "preparation"
  | "monitoring"
  | "specialPopulations"
  | "pearls";
export interface ClinicalFact {
  text: string;
  status: FactStatus;
  sourceId: string;
  sourceSection: string;
  population: string;
  route: string;
  formulation: string;
  context: string;
  checked: string;
}
export interface DoseFact extends ClinicalFact {
  indication: string;
  unit: "mg/kg" | "mcg/kg/min" | "mg" | "mcg" | "units";
  weightBasis: string;
  titration: string;
  amount: string;
}
const propofol = (
  text: string,
  sourceSection: string,
  context: string,
): ClinicalFact => ({
  text,
  sourceSection,
  context,
  status: "source-reconciled",
  sourceId: "label-propofol",
  population: "Selected US label; population depends on indication",
  route: "IV",
  formulation: "Avet propofol injectable emulsion 10 mg/mL with EDTA",
  checked: "2026-09-26",
});
/** S-679: the current label; every section here is from it, and the books' notes are in content/drugs.ts. */
const glycopyrrolate = (
  text: string,
  sourceSection: string,
  context: string,
  route = "IV or IM",
): ClinicalFact => ({
  text,
  sourceSection,
  context,
  route,
  status: "source-reconciled",
  sourceId: "label-glycopyrrolate",
  population: "Selected US label; adults and children",
  formulation: "Hikma glycopyrrolate injection 0.2 mg/mL with benzyl alcohol",
  checked: "2026-12-24",
});
export const propofolDoses: DoseFact[] = [
  {
    ...propofol(
      "Healthy adults younger than 65, ASA I–II",
      "2.2",
      "Adult induction only",
    ),
    population: "Adults under 65; ASA I–II",
    indication: "Induction of general anesthesia",
    amount: "2–2.5",
    unit: "mg/kg",
    weightBasis:
      "kg of patient weight; no alternative scalar specified in this label excerpt",
    titration:
      "Individualize and titrate to clinical response; premedication changes requirements.",
  },
  {
    ...propofol(
      "Elderly, debilitated or ASA III–IV",
      "2.2",
      "Adult induction only",
    ),
    population: "Elderly, debilitated or ASA III–IV adults",
    indication: "Induction of general anesthesia",
    amount: "approximately 1–1.5",
    unit: "mg/kg",
    weightBasis:
      "kg of patient weight; no alternative scalar specified in this label excerpt",
    titration:
      "Titrate to response; rapid bolus increases cardiorespiratory depression risk.",
  },
];
export const drugDetails: Record<
  string,
  Partial<Record<DrugSection, ClinicalFact>>
> = {
  "1": {
    mechanism: propofol(
      "Thought to enhance inhibitory GABA-A receptor activity. The full anesthetic mechanism remains incompletely understood.",
      "12.1",
      "Mechanism",
    ),
    onset: propofol(
      "Usually within 40 seconds after starting an IV therapeutic induction injection; not a guaranteed individual onset.",
      "12",
      "IV induction",
    ),
    duration: propofol(
      "Recovery depends on dose and infusion duration. Tissue accumulation after prolonged infusion can delay awakening; no universal duration is asserted.",
      "12.3",
      "Bolus versus infusion",
    ),
    pediatrics: propofol(
      "Label indications distinguish induction from age 3 years and maintenance from age 2 months. Pediatric MAC and ICU sedation are not indicated.",
      "1; 8.4",
      "Age- and indication-specific use; not a pediatric regimen",
    ),
    contraindications: propofol(
      "This product’s label contraindicates hypersensitivity to propofol/components and a history of anaphylaxis to eggs/egg products or soybeans/soy products. Verify the exact formulation and full label.",
      "4",
      "Product-specific contraindications",
    ),
    interactions: propofol(
      "Opioids, sedatives and inhaled agents can amplify sedation and cardiorespiratory effects. Valproate can increase propofol exposure. Concomitant fentanyl in children has a serious bradycardia warning.",
      "7",
      "Selected interactions; incomplete list",
    ),
    effects: propofol(
      "Hypotension, depressed cardiac output, apnea and airway obstruction require continuous assessment. Rapid boluses and susceptible patients can have more pronounced effects.",
      "2.1; 12.2",
      "Hemodynamic and respiratory effects",
    ),
    preparation: propofol(
      "Use strict asepsis, single-patient handling and product-specific discard instructions. Inspect the emulsion. Consult the exact label before dilution, mixing, filter use or coadministration.",
      "2.1; 5.2",
      "Administration; no mixing recipe provided",
    ),
    monitoring: propofol(
      "For anesthesia/MAC, an appropriately trained practitioner separate from the procedure must administer it; continuously monitor and have airway, ventilation and cardiovascular rescue equipment immediately available.",
      "2.1",
      "Anesthesia / adult MAC",
    ),
    specialPopulations: propofol(
      "Acute renal or hepatic failure pharmacokinetics were not studied in this label. Review the complete pregnancy/lactation sections and patient-specific risk with the responsible team; no automatic adjustment is supplied.",
      "8.1; 8.2; 12.3",
      "Special populations; no dose recommendation",
    ),
    pearls: propofol(
      "Induction, maintenance, MAC and adult ventilated ICU sedation are different contexts. The selected induction rows do not supply a sedation protocol.",
      "1; 2",
      "Scope separation",
    ),
  },
  "28": {
    mechanism: glycopyrrolate(
      "Blocks acetylcholine at muscarinic receptors in the glands, smooth muscle, and the sinus and AV nodes. It is a charged (quaternary) molecule, so little of it enters the brain.",
      "12.1; 12.2",
      "Mechanism",
    ),
    onset: glycopyrrolate(
      "IV: within 1 min. IM: 15–30 min, with the peak at about 30–45 min.",
      "12.2",
      "Onset by route",
    ),
    duration: glycopyrrolate(
      "The vagal block lasts 2–3 h and the dry mouth up to 7 h, both longer than with atropine.",
      "12.2",
      "Duration of effect",
    ),
    contraindications: glycopyrrolate(
      "Hypersensitivity to glycopyrrolate or any ingredient. Diarrhea with an ileostomy or colostomy, which can be an early sign of bowel obstruction. When it is given for a peptic ulcer, the label also bars it in glaucoma, obstructive uropathy, gastrointestinal obstruction, paralytic ileus, intestinal atony in an older or debilitated patient, unstable circulation in acute hemorrhage, severe ulcerative colitis, toxic megacolon and myasthenia gravis.",
      "4; 5.5",
      "Contraindications",
    ),
    interactions: glycopyrrolate(
      "Heart block and a long QTc have been reported when it is given with an anticholinesterase such as neostigmine. Other anticholinergics, phenothiazines, antiparkinson drugs and tricyclic antidepressants add to its effects. With wax-matrix potassium chloride, gut injury can be worse.",
      "6; 7",
      "Selected interactions",
    ),
    effects: glycopyrrolate(
      "Tachycardia, and sometimes bradycardia or other arrhythmias; dry mouth; wide pupils and blurred vision; urinary retention. Less sweating, so a febrile patient can overheat, above all a child or an older adult.",
      "5.2–5.4; 6",
      "Adverse effects",
    ),
    pediatrics: glycopyrrolate(
      "Reversal: 0.2 mg IV for each 1 mg of neostigmine or 5 mg of pyridostigmine, as in adults. Bradycardia during surgery: 0.004 mg/kg IV, no more than 0.1 mg in a single dose, every 2–3 min. Before induction: 0.004 mg/kg IM, 30–60 min before; under 2 years, up to 0.009 mg/kg. Infants, and children with Down syndrome, spastic paralysis or brain damage, can respond more strongly.",
      "2.2–2.4; 8.4",
      "Pediatric doses by use",
    ),
    preparation: glycopyrrolate(
      "Supplied as 0.2 mg/mL. Do not dilute it for an IV push, and do not use it on a sterile field. Lactated Ringer's is not a compatible diluent. Do not mix it in a syringe with drugs that raise its pH, such as sodium bicarbonate, dexamethasone, diazepam, methohexital or thiopental.",
      "2.1; 2.6; 3",
      "Preparation",
    ),
    specialPopulations: glycopyrrolate(
      "Renal failure: it is cleared more slowly and a lower dose may be needed. Trials during cesarean delivery found no harm to mother or infant; it may reduce breast milk. Older adults, and patients with autonomic neuropathy, liver disease, an enlarged prostate, ulcerative colitis or a hiatal hernia: consider a lower dose and watch closely.",
      "5.7; 5.8; 8.1; 8.2; 8.5; 8.6; 12.3",
      "Special populations",
    ),
  },
};
export function factProblems(fact: ClinicalFact, dose = false): string[] {
  const required = [
    "text",
    "sourceId",
    "sourceSection",
    "population",
    "route",
    "formulation",
    "context",
    "checked",
  ] as const;
  const problems = required
    .filter((k) => !fact[k]?.trim())
    .map((k) => `Missing ${k}`);
  if (!["pending", "source-reconciled"].includes(fact.status))
    problems.push("Invalid status");
  if (!Number.isFinite(Date.parse(fact.checked)))
    problems.push("Invalid checked date");
  if (dose) {
    const d = fact as DoseFact;
    for (const k of [
      "indication",
      "weightBasis",
      "titration",
      "amount",
    ] as const)
      if (!d[k]?.trim()) problems.push(`Missing ${k}`);
    if (!["mg/kg", "mcg/kg/min", "mg", "mcg", "units"].includes(d.unit))
      problems.push("Invalid dose unit");
  }
  return problems;
}
