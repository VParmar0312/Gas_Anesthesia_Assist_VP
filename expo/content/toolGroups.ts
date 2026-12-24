/**
 * U4.7 (S-091): the OR tab's Tools screen lists every catalog tool under the question a resident is asking when they
 * reach for it, instead of a type-chip browser.
 *
 * Convention (written before the labels, rule 15). The catalog's tool entries carry no tag or category field (only id,
 * title, summary and aliases), so each id is a hand label, one per tool:
 *   1. A tool goes in the group whose question its result answers first, read from its title and summary.
 *   2. A tool that could answer two questions goes where the resident uses its number: a dose or rate is "Drugs and
 *      doses", a score or risk band is "Risk scores", a pressure, ratio or corrected value is "Labs and physiology".
 *   3. Pediatric holds only the screens made for children; an adult tool that also works for a child stays in its
 *      question's group.
 *   4. Every tool id is in exactly one group (tests/tool-groups.test.ts), and no group names an id the catalog lacks.
 *   5. The v1 clinical calculators screen (gas-calculators) has eight views. The screen itself is one row and opens on
 *      Weight, so it is the Weight view's row: one row per App Store screen and no two rows opening the same view
 *      (S-009). Each of the other seven views is its own row (listedViews). Every one of the eight goes in the group of
 *      the catalog tool that answers the same question, directly after that tool (its sibling, SIBLING below); the
 *      Antibiotic view has no catalog sibling and goes in "Drugs and doses". No group is named after a screen.
 * The sentence beside each group says what belongs in it.
 */
import { catalog, type Entry } from "./catalog";
import { searchEntries } from "../services/search";
import { calculatorViews, initialCalcTab, type CalculatorView } from "./calculatorViews";
import { ANTIBIOTIC_PROCEDURES, VASOACTIVE_DRUGS, VOLATILE_AGENTS } from "./appstore/calculators.v1";
import { localAnesthetics } from "./appstore/drugs.v1";

/** The catalog id the calculator views stand in for. */
export const CALCULATORS_ID = "gas-calculators";

/** A calculator view's row id in a group: gas-calculators-<tab>. */
export const viewId = (tab: CalculatorView["tab"]) => `${CALCULATORS_ID}-${tab}`;

export type ToolGroup = {
  title: string;
  /** What belongs in this group, in one sentence (the convention above, per group). */
  holds: string;
  /** Catalog tool ids and calculator view ids (viewId), in the order they are listed. */
  ids: string[];
};

export const toolGroups: ToolGroup[] = [
  {
    title: "Airway",
    holds: "Assessing the airway and choosing a tube or a plan before induction, including the stomach's aspiration risk.",
    ids: ["airway-assessment", "airway", "gas-airway", "adult-ett", "gastric-antrum"],
  },
  {
    title: "Breathing and gases",
    holds: "Ventilator settings, gas exchange, oxygen supply and the anesthetic agent's dose in the breathing circuit.",
    ids: [
      "lung-protective",
      "ventilation",
      "alveolar-gas",
      "oxygen",
      "shunt",
      "dead-space",
      "mac-age",
      viewId("mac"),
      "fresh-gas",
      "cylinder",
    ],
  },
  {
    title: "Fluids and blood",
    holds: "How much fluid or blood to give, how much loss is allowed, and transfusion and coagulation in bleeding.",
    ids: [
      "fluid",
      viewId("fluids"),
      "blood",
      viewId("blood"),
      "ebv",
      "transfusion",
      "mtp-tally",
      "teg-liver",
      "burns",
    ],
  },
  {
    title: "Drugs and doses",
    holds: "A dose, a concentration or an infusion rate for a drug, and the drug reference itself.",
    ids: [
      "gas-drugs",
      "drip",
      viewId("drip"),
      "infusion",
      "dose-volume",
      "dilution",
      "percent",
      "opioid-convert",
      "local-max",
      viewId("local"),
      "lidocaine",
      viewId("abx"),
    ],
  },
  {
    title: "Regional and neuraxial",
    holds: "Choosing, planning and checking a nerve block, and epidural or spinal dosing.",
    ids: ["block-by-surgery", "block-compare", "block-plan", "block-checklist", "labor-epidural", "neuraxial-dose"],
  },
  {
    title: "Risk scores",
    holds: "Scores that turn answers into a risk band before surgery, or into a discharge score after it.",
    ids: ["stop-bang", "rcri", "dasi", "ariscat", "periscope", "apfel", viewId("ponv"), "aldrete", "pads"],
  },
  {
    title: "Labs and physiology",
    holds: "Body size, unit conversion, corrected lab values, clearance and perfusion or hemodynamic arithmetic.",
    ids: [
      "body",
      CALCULATORS_ID,
      "units",
      "hemodynamics",
      "cerebral-perfusion",
      "coronary-perfusion",
      "qtc",
      "crcl",
      "corrected-sodium",
      "corrected-calcium",
    ],
  },
  {
    title: "Pediatric",
    holds: "Screens made for children: sizing, doses and fluids by age or weight.",
    ids: ["gas-pediatric", "peds-fluids"],
  },
  {
    title: "Room and crisis",
    holds: "Getting the room ready, fire safety, and the crisis protocols.",
    ids: ["preflight", "fire-risk", "gas-crisis"],
  },
];

export { calculatorViews, type CalculatorView } from "./calculatorViews";

/** The view the calculators screen opens on with no ?tab= (Weight): its row is the screen's own row (rule 5). */
export const SCREEN_VIEW = initialCalcTab(undefined);

/** A view listed as its own row: every view but Weight, the one the screen's own row opens. */
export type ListedView = Exclude<CalculatorView, { tab: "weight" }>;

/** The seven views listed as their own rows. */
export const listedViews = calculatorViews.filter((v): v is ListedView => v.tab !== SCREEN_VIEW);

/**
 * Each calculator view's sibling: the catalog tool answering the same question, which the view's row follows (rule 5);
 * for Weight, the screen's own row follows it. Antibiotic has none.
 */
export const SIBLING: Partial<Record<CalculatorView["tab"], string>> = {
  weight: "body",
  fluids: "fluid",
  blood: "blood",
  local: "local-max",
  mac: "mac-age",
  ponv: "apfel",
  drip: "drip",
};

/**
 * U4.7 fix 5: each listed view's row title on the Tools screen (UI copy, not the v1 tab label): it names the view's
 * result, so it reads apart from its catalog sibling directly above it ("Age-adjusted MAC" then "MAC by agent ..."):
 * at least two words of it are not in the sibling's title (tests/tool-groups.test.ts).
 * The v1 tab label stays the view's first search alias (calculatorViewEntry), so "Drip", "MAC" and "Antibiotic" still
 * land on the view.
 */
export const viewRowTitle: Record<ListedView["tab"], string> = {
  fluids: "Maintenance and NPO deficit by weight",
  blood: "Blood volume and loss to a minimum hematocrit",
  local: "Local anesthetic dose in mg and mL",
  mac: "MAC by agent (MAC-awake, MAC-BAR)",
  ponv: "Antiemetic prophylaxis by PONV risk",
  drip: "Drip rate by standard mix",
  abx: "Antibiotic prophylaxis by procedure",
};

/** What each listed view computes, in plain words: its row's summary (the outputs the v1 view shows, not its tab name). */
const viewSummary: Record<ListedView["tab"], string> = {
  fluids: "Hourly maintenance, NPO deficit and the first two hours' fluid by weight",
  blood: "Blood volume and allowable blood loss from weight, age and hematocrit",
  local: "Maximum local anesthetic dose in mg, and in mL by concentration",
  // U4.7 critic (copy): not opening with its sibling's title ("Age-adjusted MAC", the row above it).
  mac: "MAC, MAC-awake and MAC-BAR for each volatile agent, adjusted for age",
  ponv: "Apfel score and PONV risk from four risk factors",
  drip: "Infusion rate in mL/hr from dose, weight and standard mix",
  abx: "Prophylaxis agent, dose, timing and re-dosing by procedure",
};

/** The agents the Antibiotic view names: each procedure's first-line agent and every agent of its PCN-allergy dose. */
const antibioticAgents = [
  ...new Set(
    ANTIBIOTIC_PROCEDURES.flatMap((p) => [
      p.firstLine,
      ...p.altPCN.split(/ \+ | or /).map((part) => part.split(/ \d/)[0].trim()),
    ]),
  ),
];

/**
 * U4.7 fix 4: the words each listed view shows on screen (its agents, drugs and result labels, read from the v1 data it
 * draws), so a search for one lands on that view: "cefazolin" on Antibiotic, "norepinephrine" on Drip. Only words the
 * view itself shows (tests/tool-groups.test.ts checks each against the view's source and data); catalog aliases are
 * not touched (content hash).
 */
export const viewAliases: Record<ListedView["tab"], string[]> = {
  fluids: ["4-2-1", "Maintenance rate", "NPO deficit"],
  blood: ["Estimated blood volume", "EBV", "Allowable blood loss", "ABL", "Transfusion trigger"],
  local: localAnesthetics.map((la) => la.name),
  mac: [...VOLATILE_AGENTS.map((a) => a.name), "MAC-awake", "MAC-BAR"],
  ponv: ["Apfel"],
  drip: VASOACTIVE_DRUGS.map((d) => d.name),
  abx: [...antibioticAgents, "PCN allergy"],
};

/** The link a calculator view's row opens: the v1 calculators screen at that view. */
export const calculatorViewHref = (tab: CalculatorView["tab"]) => `/appstore/calculators?tab=${tab}`;

/**
 * A listed calculator view drawn as an Entry, so the row and the search treat it like a catalog tool: its row title,
 * its summary, and as aliases its v1 tab label followed by the words the view shows.
 */
export const calculatorViewEntry = (view: ListedView): Entry => ({
  id: viewId(view.tab),
  kind: "tool",
  title: viewRowTitle[view.tab],
  summary: viewSummary[view.tab],
  aliases: [view.title, ...viewAliases[view.tab]],
  sources: [],
  quick: [],
  learn: [],
  related: [],
});

/** The listed calculator view a row id stands for, or undefined for a catalog id. */
export const calculatorViewOf = (id: string) => listedViews.find((v) => viewId(v.tab) === id);

/**
 * S-232: Library's row for the Clinical calculators is the view the words name ("MAC", "drip", "cefazolin"), so it opens
 * that view and not Weight. Only a view's tab name and the words it shows count; no match leaves the row as it is.
 */
const viewsByName = listedViews.map((v) => ({ ...calculatorViewEntry(v), title: v.title, summary: "" }));
export function calculatorRowFor(entry: Entry, query: string): Entry {
  const named = entry.id === CALCULATORS_ID && query.trim() ? searchEntries(viewsByName, query, "tool")[0] : undefined;
  const view = named && calculatorViewOf(named.id);
  return view ? calculatorViewEntry(view) : entry;
}

/**
 * S-719: the drug pages a search on the Tools screen leads to, since most drugs have no tool of their own: every one the
 * words find when no tool does, and beside a tool ("norepinephrine") only one whose name starts with them.
 */
export function drugPagesFor(query: string, toolFound: boolean): Entry[] {
  const typed = query.trim().toLowerCase();
  return searchEntries(catalog, query, "drug").filter((e) => !toolFound || e.title.toLowerCase().startsWith(typed));
}

/** Every catalog tool entry, by id. */
export const toolEntries = catalog.filter((e) => e.kind === "tool");

/**
 * What the Tools search runs over: every catalog tool and the seven listed calculator views (S-087 search, filtered to
 * tools); Weight is found as the Clinical calculators row.
 */
export const toolSearchList: Entry[] = [...toolEntries, ...listedViews.map(calculatorViewEntry)];

/**
 * U4.7 critic (hierarchy): the Tools search. The Clinical calculators row is the catch-all for every v1 view, so when
 * a search also finds one of its listed views (an alias tie: "Drip", "MAC"), the specific view comes first and the
 * catch-all follows the last matched view; the first result opens what was searched for, not the Weight view.
 */
export function toolSearch(query: string): Entry[] {
  const found = searchEntries(toolSearchList, query, "tool");
  const lastView = found.reduce((at, e, i) => (calculatorViewOf(e.id) ? i : at), -1);
  const screen = found.findIndex((e) => e.id === CALCULATORS_ID);
  if (screen < 0 || lastView < screen) return found;
  const rest = found.filter((_, i) => i !== screen);
  rest.splice(lastView, 0, found[screen]);
  return rest;
}
