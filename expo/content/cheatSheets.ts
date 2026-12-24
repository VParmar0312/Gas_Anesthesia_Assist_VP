/**
 * M-03: cheat sheets (Vargo parity). Each sheet is a one-screen view of values Gas already cites elsewhere: the
 * reconciled drug cards, the local anesthetic limits of the G-12 tool, the ASRA 5th edition timing table, the lab
 * reference groups and the crisis guides. Rows are built from those data, never retyped, so a correction made at the
 * source shows here too and no sheet adds a clinical claim of its own. Each row links to the full page.
 */
import type { Entry } from "./catalog";
import { drugReferences } from "./drugs";
import { localProducts } from "../utils/localAnesthetic";
import { anticoagulantTable } from "./anticoagulants";
import { labGroups } from "./labs";
import { crises } from "./crises";
import { prophylaxisAgents } from "./antibioticProphylaxis";
import { pediatricAirwayBands } from "./pediatricAirway";
import { adultAirwayItems } from "./adultAirway";

export type CheatRow = { label: string; value: string; link?: string };
export type CheatSheet = {
  id: string;
  title: string;
  summary: string;
  aliases: string[];
  sources: string[];
  note: string;
  rows: CheatRow[];
};

const unique = (xs: string[]) => [...new Set(xs.filter(Boolean))];

function drugSheet(
  id: string,
  title: string,
  aliases: string[],
  match: (category: string) => boolean,
): CheatSheet {
  const drugs = drugReferences.filter((d) => match(d.category));
  return {
    id,
    title,
    summary: `${drugs.length} drugs: label dose and scope at a glance`,
    aliases,
    sources: unique(drugs.map((d) => d.source)),
    note: "Doses are the reconciled label values from each drug card, with the population the label covers. Open the card for warnings, the full label and what the dose does not cover.",
    rows: drugs.map((d) => ({
      label: `${d.name} (${d.category})`,
      value: `${d.dose} Scope: ${d.scope}`,
      link: `drug-${d.id}`,
    })),
  };
}

type CrisisTitle = { id: string; title: string; sources: string[] };

export function buildCheatSheets(crisisTitles: CrisisTitle[]): CheatSheet[] {
  const crisisSources = unique(
    crises.flatMap(
      (c) => crisisTitles.find((t) => t.id === c.id)?.sources ?? [],
    ),
  );
  return [
    drugSheet(
      "cheat-induction",
      "Cheat sheet: induction and sedation",
      ["induction doses", "propofol", "etomidate", "ketamine"],
      (c) => /induction|sedation/i.test(c),
    ),
    drugSheet(
      "cheat-opioids",
      "Cheat sheet: opioids",
      ["opioid doses", "fentanyl", "morphine"],
      (c) => c === "Opioid",
    ),
    drugSheet(
      "cheat-nmb-reversal",
      "Cheat sheet: neuromuscular blockers and reversal",
      ["paralytics", "rocuronium", "sugammadex", "neostigmine"],
      (c) => c === "Neuromuscular blocker" || c.startsWith("Reversal"),
    ),
    drugSheet(
      "cheat-vasopressors",
      "Cheat sheet: vasopressors",
      ["pressors", "phenylephrine", "epinephrine", "vasopressin"],
      (c) => c.startsWith("Vasopressor"),
    ),
    drugSheet(
      "cheat-inhaled",
      "Cheat sheet: inhaled anesthetics",
      ["volatiles", "sevoflurane", "desflurane", "MAC"],
      (c) => c.startsWith("Inhaled"),
    ),
    drugSheet(
      "cheat-antiemetics",
      "Cheat sheet: antiemetics (PONV)",
      ["PONV", "antiemetics", "ondansetron", "dexamethasone", "droperidol"],
      (c) => c === "Antiemetic",
    ),
    {
      id: "cheat-local-max",
      title: "Cheat sheet: local anesthetic maximum doses",
      summary: `${Object.keys(localProducts).length} products: mg/kg limit and mg cap`,
      aliases: [
        "LA max dose",
        "lidocaine max",
        "bupivacaine max",
        "toxic dose",
      ],
      sources: ["mm7-ch16", "barash9-ch22"],
      note: "Two published limits per product: mg/kg (Morgan & Mikhail 7e Table 16–3) and the recommended maximum single dose (Barash 9e Table 22–9); use the lower. Both books say the safe dose depends on the patient, block site and injection rate, and doses of different local anesthetics add up. The calculator applies this to a weight and concentration.",
      rows: Object.entries(localProducts).map(([name, p]) => ({
        label: name,
        value: `${p.mgPerKg} mg/kg; maximum single dose ${p.capMg} mg`,
        link: "local-max",
      })),
    },
    {
      id: "cheat-antibiotics",
      title: "Cheat sheet: antibiotic prophylaxis doses",
      summary: `${prophylaxisAgents.length} agents: adult and pediatric dose, redosing interval (ASHP 2013)`,
      aliases: [
        "antibiotic doses",
        "cefazolin",
        "redosing",
        "surgical prophylaxis",
      ],
      sources: ["stoelting6-ch41"],
      note: "Doses and redosing intervals from the 2013 ASHP/IDSA/SIS/SHEA guideline as reproduced in Stoelting 6e Table 41.1. Children never get more than the adult dose. Count the interval from the start of the first dose; redose after 1,500 mL blood loss. The full page gives timing, allergy alternatives and the agent for each operation.",
      rows: prophylaxisAgents.map((a) => ({
        label: a.agent,
        value: `Adult ${a.adult}. Child ${a.child}. Redose: ${a.redoseHours ? `every ${a.redoseHours} h` : "none in a usual case"}.`,
        link: "antibiotic-prophylaxis",
      })),
    },
    {
      id: "cheat-pediatric-airway",
      title: "Cheat sheet: pediatric airway sizes",
      summary: `${pediatricAirwayBands.length} age groups: tube, depth, blade, mask, oral airway, LMA, suction`,
      aliases: [
        "pediatric sizing",
        "pediatric tube size",
        "pediatric LMA",
        "pediatric blade",
      ],
      sources: ["mm7-ch42"],
      note: "Equipment by age group from Morgan & Mikhail 7e Table 42-6. Sizes are starting points: have the next size up and down, and confirm a tube by easy passage, a leak at 15-25 cm H2O and equal breath sounds. The full page gives the tube formulas.",
      rows: pediatricAirwayBands.map((b) => ({
        label: `${b.group} (${b.age}, ${b.weightKg} kg)`,
        value: `Tube ${b.tubeMm} mm, ${b.depthCm} cm at the lips. Blade ${b.blade}. Mask ${b.mask}. Oral airway ${b.oralAirway}. LMA ${b.lma}. Suction ${b.suctionF} F.`,
        link: "pediatric-airway",
      })),
    },
    {
      id: "cheat-adult-airway",
      title: "Cheat sheet: adult airway equipment",
      summary: `${adultAirwayItems.length} items: tube size and depth, laryngeal mask, oral and nasal airway`,
      aliases: ["adult airway sizes", "adult LMA", "adult tube size", "Guedel"],
      sources: ["mm7-ch19", "barash9-ch28"],
      note: "Sizes from Morgan & Mikhail 7e Tables 19-3 and 19-5 and ch 19 text; tube depth from Barash 9e ch 28. Sizes are starting points: have the next size up and down, and confirm a tube by capnography and breath sounds. The full page lists the routine airway equipment.",
      rows: adultAirwayItems.map((i) => ({
        label: i.device,
        value: `${i.size}. ${i.detail}.`,
        link: "adult-airway",
      })),
    },
    {
      id: "cheat-neuraxial-anticoag",
      title: "Cheat sheet: anticoagulants and neuraxial timing",
      summary: `${anticoagulantTable.length} agents: hold before and restart after (ASRA 5th edition)`,
      aliases: [
        "ASRA timing",
        "hold times",
        "DOAC neuraxial",
        "LMWH neuraxial",
      ],
      sources: ["asra"],
      note: "Hold and restart times from the ASRA Pain Medicine antithrombotic guideline, 5th edition, as in Gas's anticoagulation table. The full table adds catheter rules, notes and lab checks; the scenario checker matches the exact situation.",
      rows: anticoagulantTable.map((a) => ({
        label: a.name,
        value: `Hold: ${a.holdTime}. Restart: ${a.restartTime}.`,
        link: "gas-anticoag-table",
      })),
    },
    {
      id: "cheat-labs",
      title: "Cheat sheet: laboratory reference ranges",
      summary: `${labGroups.length} groups: example adult reference intervals`,
      aliases: ["normal labs", "lab ranges", "reference intervals"],
      sources: unique(labGroups.flatMap((g) => g.sourceIds)),
      note: "Example adult intervals from the cited references. Use the reporting laboratory's own interval; the labs page gives interpretation and limits.",
      rows: labGroups.map((g) => ({
        label: g.title,
        value: g.range,
        link: "labs",
      })),
    },
    {
      id: "cheat-crisis",
      title: "Cheat sheet: crisis first steps",
      summary: `${crises.length} crises: the first actions in order`,
      aliases: ["emergency first steps", "crisis summary"],
      sources: crisisSources,
      note: "The first three actions of each crisis guide in Gas, in order. Open the guide for every step, doses and cautions, and activate local resources.",
      rows: crises.map((c) => ({
        label: crisisTitles.find((t) => t.id === c.id)?.title ?? c.id,
        value: c.actions
          .slice(0, 3)
          .map((a, i) => `${i + 1}. ${a.title}`)
          .join("  "),
        link: c.id,
      })),
    },
  ];
}

export function cheatSheetEntry(sheet: CheatSheet): Entry {
  return {
    id: sheet.id,
    kind: "topic",
    title: sheet.title,
    summary: sheet.summary,
    aliases: ["cheat sheet", ...sheet.aliases],
    sources: sheet.sources,
    quick: sheet.rows.map((r) => ({ title: r.label, body: r.value })),
    learn: [{ title: "How this sheet is built", body: sheet.note }],
    related: unique(sheet.rows.map((r) => r.link ?? "")),
  };
}
