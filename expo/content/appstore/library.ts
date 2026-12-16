/**
 * Gas v1.0.0 (App Store) content as library entries (owner decision D-12: everything visible).
 *
 * The App Store data is kept verbatim in `drugs.v1.ts` and `crisisProtocols.v1.ts`. This module only reshapes it into
 * catalog entries so search, favorites and the library show every monograph. Textbook cross-checks add citations in
 * later ledger rows; any change to a value is logged in ops/LEDGER.md (Corrections).
 */
import type { Entry } from "../catalog";
import { localAnesthetics } from "./drugs.v1";
import { checkedDrugs as allDrugs, drugCheckFor } from "../drugChecks";
import { anticoagulantTable as anticoagulants, AnticoagulantRow, asra5Citation } from "../anticoagulants";
import type { Drug } from "./types";

export const APPSTORE_SOURCE = "gas-v1";

export const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** Words that name the same agent in the refurbished references (for example "Ephedrine sulfate"). */
export const agentKey = (name: string) =>
  slug(name.replace(/\(.*?\)/g, "")).split("-")[0];

/**
 * V-D52p: "Textbook: " plus the check's own title with only its first letter lowered, so units, acronyms and the app's
 * name keep their case (the whole-title lowercase showed "ml/kg", "mh" and "gas follows").
 */
export function textbookSectionTitle(title: string): string {
  const head = title.startsWith("Gas ") ? title : title.charAt(0).toLowerCase() + title.slice(1);
  return `Textbook: ${head}`;
}

export function drugSections(d: Drug): { quick: Entry["quick"]; learn: Entry["learn"] } {
  const quick = [
    { title: "Dose", body: d.dose },
    ...(d.pediatricDose ? [{ title: "Pediatric dose", body: d.pediatricDose }] : []),
    ...(d.maxDose ? [{ title: "Maximum dose", body: d.maxDose }] : []),
    { title: "Onset and duration", body: `Onset: ${d.onset}. Duration: ${d.duration}.` },
  ];
  const learn = [
    ...(d.mechanism ? [{ title: "Mechanism", body: d.mechanism }] : []),
    ...(d.contraindications ? [{ title: "Contraindications", body: d.contraindications }] : []),
    ...(d.interactions ? [{ title: "Interactions", body: d.interactions }] : []),
    { title: "Clinical notes", body: d.notes },
    // Phase V: what the textbooks say, beside the v1 text (content/drugChecks.ts).
    ...(drugCheckFor(d.name)?.textbook.map((t) => ({ title: textbookSectionTitle(t.title), body: t.body })) ?? []),
  ];
  return { quick, learn };
}

export function appstoreDrugEntries(existingAgentKeys: Set<string>): Entry[] {
  return allDrugs
    .filter((d) => !existingAgentKeys.has(agentKey(d.name)) || d.category === "Analgesic" || d.name.includes("(IV)"))
    .map((d) => {
      const { quick, learn } = drugSections(d);
      return {
        id: `rx-${slug(d.name)}`,
        kind: "drug" as const,
        title: d.name,
        summary: d.category,
        aliases: [d.category.toLowerCase()],
        sources: [APPSTORE_SOURCE, ...(drugCheckFor(d.name)?.sources ?? [])],
        quick,
        learn,
        related: [],
      };
    });
}

/** App Store sections appended to a refurbished drug entry with the same agent. */
export function appstoreSectionsFor(name: string): { quick: Entry["quick"]; learn: Entry["learn"] } | null {
  const d = allDrugs.find((x) => agentKey(x.name) === agentKey(name) && x.category !== "Analgesic" && !x.name.includes("(IV)"));
  return d ? drugSections(d) : null;
}

export const localAnestheticEntry: Entry = {
  id: "local-products",
  kind: "topic",
  title: "Local anesthetic maximum doses",
  summary: "Seven agents, with and without epinephrine",
  aliases: ["bupivacaine", "ropivacaine", "mepivacaine", "chloroprocaine", "tetracaine", "prilocaine", "LA max"],
  sources: [APPSTORE_SOURCE],
  quick: localAnesthetics.map((la) => ({
    title: la.name,
    body: `${la.maxDoseWithout} mg/kg plain; ${la.maxDoseWith} mg/kg with epinephrine. Concentrations: ${la.concentration.join(", ")}.`,
  })),
  learn: [
    {
      title: "How to use",
      body: "Maximum dose (mg) = mg/kg × weight (kg). Volume (mL) = dose (mg) ÷ concentration (mg/mL); 1% = 10 mg/mL. The local anesthetic calculator applies these to the weight you enter.",
    },
  ],
  related: ["gas-calculators", "last"],
};

export const anticoagulantEntry: Entry = {
  id: "gas-anticoag-table",
  kind: "topic",
  title: "Anticoagulants and neuraxial timing",
  summary: `${anticoagulants.length} agents: hold, restart and labs. ${asra5Citation}`,
  aliases: ["neuraxial", "ASRA", "DOAC", "heparin", "enoxaparin", "warfarin", "clopidogrel"],
  sources: [APPSTORE_SOURCE, "asra"],
  quick: anticoagulants.map((a) => ({
    title: a.name,
    body: `Hold: ${a.holdTime}. Restart: ${a.restartTime}. Lab: ${a.labCheck}. ${a.notes}`,
  })),
  learn: [],
  related: ["anticoag"],
};

export const appstoreToolEntries: Entry[] = [
  ["gas-calculators", "Clinical calculators", "Weight, fluids, blood, local anesthetic, MAC, PONV, drips, antibiotics", ["IBW", "LBW", "ABL", "EBV", "drip", "Apfel", "MAC", "antibiotic", "cefazolin"]],
  ["gas-pediatric", "Pediatric sizing and doses", "ETT, LMA, blade, drug doses, defibrillation, vitals", ["ETT", "LMA", "blade", "peds", "pediatric", "Broselow"]],
  ["gas-drugs", "Drug reference (67) and anticoagulation", "Doses, onset, duration, mechanism, interactions", ["drugs", "doses", "anticoagulation"]],
  ["gas-airway", "Airway assessment", "Mallampati, LEMON, STOP-Bang and backup plan", ["Mallampati", "LEMON", "STOP-Bang", "difficult airway"]],
  ["gas-crisis", "Crisis protocols (13)", "MH, LAST, anaphylaxis, arrest, fire, VAE and more", ["emergency", "crisis", "protocol"]],
].map(([id, title, summary, aliases]) => ({
  id: id as string,
  kind: "tool" as const,
  title: title as string,
  summary: summary as string,
  aliases: aliases as string[],
  sources: [APPSTORE_SOURCE],
  quick: [],
  learn: [],
  related: [],
}));

export const appstoreRoutes: Record<string, string> = {
  "gas-calculators": "/appstore/calculators",
  "gas-pediatric": "/appstore/pediatric",
  "gas-drugs": "/appstore/references",
  "gas-airway": "/appstore/airway",
  "gas-crisis": "/appstore/crisis",
};

/**
 * B-35: the v1.0.0 anticoagulation table rows for an agent chosen in the 2.0 checklist (features/Anticoagulation).
 * Matches on the first word of the name, so "Enoxaparin" returns both v1 enoxaparin rows (prophylactic and
 * therapeutic) and "NSAID" finds "NSAIDs". Rows are returned verbatim (D-12).
 */
export function v1AnticoagRowsFor(name: string): AnticoagulantRow[] {
  const key = agentKey(name);
  return key ? anticoagulants.filter((a) => agentKey(a.name).startsWith(key)) : [];
}
