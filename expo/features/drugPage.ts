/**
 * U2.8c (S-080): what a drug page shows, as data, for the 28 refurbished pages (drug-N) and the 41 v1.0.0 monograph
 * pages (rx-…), which share one layout (features/DrugDetail.tsx). Pure, so tests/drug-page.test.ts can check every page
 * in both views: no dose, maximum or caution line sits behind a fold, a tap or the View choice (rule 14), and every dose
 * keeps its one true source line (D-86). Nothing here rewords or computes a clinical string; a v1 dose line is only cut
 * into rows at its own semicolons (S-361, features/doseRows.ts).
 *
 * The rule is structural, not a word list: every section is an open panel in both views, Mechanism included (U2.8c
 * fix: every Mechanism body on the 69 pages is one line, so a fold to its first line hid nothing). The page's only fold
 * is Sources (CitationPanel). An rx page's Contraindications sits under its dose (`contraindications`), as a drug-N page's
 * standing caution does. In-depth adds only the label metadata lines (drug-1's formulation line and each reconciled
 * fact's label section), so a page without them has no View choice.
 */
import type { Tone } from "../constants/theme";
import type { SymbolName } from "../components/ui/clinical";
import type { DrugReference } from "../content/drugs";
import type { Entry } from "../content/catalog";
import type { Drug } from "../content/appstore/types";
import {
  drugDetails,
  propofolDoses,
  type ClinicalFact,
  type DoseFact,
  type DrugSection,
} from "../content/drugDetails";
import { checkedDrugs, drugCheckFor, type DrugCheck } from "../content/drugChecks";
import { agentKey } from "../content/appstore/library";
import { citeNames, doseCiteLine, fieldCiteLine, pediatricCiteLine } from "../content/citeLabel";
import { doseChip, doseChipSpan, highlightParts, leadAndValue, type DoseChip } from "../utils/highlight";
import { doseRows } from "./doseRows";

export const sections: {
  id: DrugSection;
  title: string;
  tone: Tone;
  icon: SymbolName;
}[] = [
  // U2.3b (S-077, D-60): every drug section is slate and told apart by its icon; only Contraindications is amber.
  { id: "mechanism", title: "Mechanism", tone: "slate", icon: "mechanism" },
  { id: "onset", title: "Onset", tone: "slate", icon: "clock" },
  { id: "duration", title: "Duration & recovery", tone: "slate", icon: "clock" },
  {
    id: "contraindications",
    title: "Contraindications",
    // U2.3 (S-077, D-60): a caution, not a crisis; rose is only crisis or destructive.
    tone: "amber",
    icon: "caution",
  },
  {
    id: "interactions",
    title: "Key interactions",
    // U2.3 fix 2 (D-60): on a drug page amber is only a caution (Contraindications and the standing notice).
    tone: "slate",
    icon: "layers",
  },
  {
    id: "effects",
    title: "Hemodynamic & respiratory effects",
    tone: "slate",
    icon: "heart",
  },
  { id: "pediatrics", title: "Pediatric context", tone: "slate", icon: "baby" },
  {
    id: "preparation",
    title: "Preparation & administration",
    tone: "slate",
    icon: "check",
  },
  { id: "monitoring", title: "Monitoring", tone: "slate", icon: "activity" },
  {
    id: "specialPopulations",
    title: "Pregnancy, lactation & organ function",
    tone: "slate",
    // U2.3b (D-60): the folds are told apart by icon, not colour, so each has its own; pearls keep the book.
    icon: "person",
  },
  { id: "pearls", title: "Clinical pearls", tone: "slate", icon: "book" },
];

/** A v1.0.0 monograph section (content/appstore/library.ts drugSections) drawn in the style of the drug section it is. */
const RX_STYLE: Record<string, DrugSection> = {
  "Pediatric dose": "pediatrics",
  "Onset and duration": "onset",
  Mechanism: "mechanism",
  Contraindications: "contraindications",
  Interactions: "interactions",
  "Clinical notes": "pearls",
};
/** The monograph sections the dose block draws itself: the dose and the maximum. */
const RX_IN_DOSE_BLOCK = ["Dose", "Maximum dose"];

export type PageSection = {
  key: string;
  title: string;
  tone: Tone;
  icon: SymbolName;
  /** The body as written; the page draws it as its lines (content/bodyLines.ts), open in both views. */
  text: string;
  /**
   * D-86: the one source line under a dose this section holds (a v1 pediatric dose; S-155: a dose in the notes or the
   * contraindications), or null. Always "Checked against:": a corrected pediatric dose names its correcting label or
   * guideline first, then textbook chapters; an uncorrected one names the textbook chapters the drug was checked
   * against (content/citeLabel.ts).
   */
  cite: string | null;
  /** A reconciled label fact (drug-1): its label section shows in In-depth. */
  fact?: ClinicalFact;
};

export type DrugPage = {
  id: string;
  name: string;
  subtitle: string;
  category: string;
  scope?: string;
  /**
   * drug-1: the label's induction rows, each amount and unit as given (never computed); `value` is the amount's number
   * and `lead` any words before it ("approximately"), shown as plain text beside the chip.
   */
  labelRows: (DoseFact & { lead: string; value: string })[];
  /** The label or guideline dose text of a refurbished page (not on drug-1, whose rows are labelRows). */
  labelDose?: string;
  /** D-86: the source line for labelRows or labelDose, from the page's own recorded source. */
  labelCite: string | null;
  /** The v1.0.0 monograph and the source line of its dose and maximum. */
  v1?: Drug;
  v1Cite: string | null;
  /** S-361: the v1 dose line as one row per use, or null when the page keeps its sentence. */
  rows: string[] | null;
  /**
   * The chip of a dose line (utils/highlight.ts doseChip: its first dose, with the route right after it), drawn in place
   * inside the line: on the v1 line, or on the label line of a page with no v1 monograph; drug-1's are its label rows.
   */
  chip: DoseChip | null;
  chipOn: "v1" | "label" | null;
  sections: PageSection[];
  /**
   * U2.8c fix (critic, hierarchy): an rx page's Contraindications, its page's only caution, drawn right under the dose
   * block, where a drug-N page draws its standing caution, in its v1.0.0 words (D-12); null on drug-N pages, whose
   * Contraindications stays among the sections under their standing caution. Only its place changes.
   */
  contraindications: PageSection | null;
  textbooks: { title: string; body: string }[];
  /** "Why the context matters" (drug-N), open in both views. */
  context?: string;
  /** In-depth adds something on this page, so it offers the View choice. */
  depth: boolean;
  related: string[];
  sources: string[];
  /** What "Add dose to notes" copies (S-054): the name and the dose line, word for word. */
  dose: { name: string; dose: string; warning?: string };
};

/** The v1.0.0 monograph a refurbished page shows beside its label text (D-12: shown wherever no reconciled fact exists). */
export function v1For(ref: DrugReference): Drug | undefined {
  return checkedDrugs.find(
    (d) =>
      agentKey(d.name) === agentKey(ref.name) &&
      d.category !== "Analgesic" &&
      !d.name.includes("(IV)"),
  );
}

/**
 * S-150: drug-11's label text gives no dose; it sends the reader to three crisis references, and its one recorded source
 * covers only the first (anaphylaxis), so its line names all three.
 */
const LABEL_SOURCES: Record<string, string[]> = { "11": ["rcuk", "aha2025-acls", "last"] };

/** D-86: the source line of the section that shows this v1 field, where it holds a dose. */
const sectionCite = (id: DrugSection | undefined, check: DrugCheck | undefined) =>
  id === "pediatrics"
    ? pediatricCiteLine(check)
    : id === "pearls"
      ? fieldCiteLine(check, "notes")
      : id === "contraindications"
        ? fieldCiteLine(check, "contraindications")
        : null;

const factCite = (fact: ClinicalFact) =>
  highlightParts(fact.text).some((p) => p.amount) ? `Source: ${citeNames([fact.sourceId])}` : null;

const styleOf = (id: DrugSection) => sections.find((s) => s.id === id)!;

export function drugPage(
  input: { drug: DrugReference } | { entry: Entry; v1: Drug },
): DrugPage {
  if ("drug" in input) {
    const ref = input.drug;
    const v1 = v1For(ref);
    const check = v1 ? drugCheckFor(v1.name) : undefined;
    const facts = drugDetails[ref.id] ?? {};
    const labelSources = LABEL_SOURCES[ref.id] ?? [ref.source];
    const labelRows = (ref.id === "1" ? propofolDoses : []).map((d) => ({
      ...d,
      ...leadAndValue(d.amount),
    }));
    const v1Text: Partial<Record<DrugSection, string>> = {
      mechanism: v1?.mechanism,
      onset: v1?.onset,
      duration: v1?.duration,
      contraindications: v1?.contraindications,
      interactions: v1?.interactions,
      pediatrics: v1?.pediatricDose,
      pearls: v1?.notes,
    };
    // drug-1's chips are its label rows, so its v1 line (a second induction range) draws none of its own.
    const v1Chip = v1 && !labelRows.length ? doseChip(v1.dose) : null;
    const labelChip = v1 ? null : doseChip(ref.dose);
    return {
      id: `drug-${ref.id}`,
      name: ref.name,
      subtitle: [...ref.aliases, ref.category].join(" · "),
      category: ref.category,
      scope: ref.scope,
      labelRows,
      labelDose: labelRows.length ? undefined : ref.dose,
      labelCite: `Source: ${citeNames(labelSources)}`,
      v1,
      v1Cite: v1 ? doseCiteLine(check) : null,
      rows: v1 ? doseRows(`drug-${ref.id}`, v1.dose) : null,
      chip: v1Chip ?? labelChip,
      chipOn: v1Chip ? "v1" : labelChip ? "label" : null,
      sections: sections.flatMap((s) => {
        const fact = facts[s.id];
        const text = fact?.text ?? v1Text[s.id];
        if (!text) return [];
        return [
          {
            key: s.id,
            title: s.title,
            tone: s.tone,
            icon: s.icon,
            text,
            // D-86: every dose here says what it was checked against (content/citeLabel.ts); S-679: one in a label fact
            // names its label in both views.
            cite: fact ? factCite(fact) : sectionCite(s.id, check),
            fact,
          },
        ];
      }),
      contraindications: null,
      textbooks: check?.textbook ?? ref.books?.notes ?? [],
      context: ref.learn,
      depth: labelRows.length > 0 || Object.keys(facts).length > 0,
      related: ref.related,
      sources: [...new Set([...labelSources, ...(check?.sources ?? ref.books?.sources ?? [])])],
      dose: ref,
    };
  }
  const { entry, v1 } = input;
  const check = drugCheckFor(v1.name);
  const v1Chip = doseChip(v1.dose);
  const rxSections: PageSection[] = [...entry.quick, ...entry.learn]
    .filter((s) => !RX_IN_DOSE_BLOCK.includes(s.title) && !s.title.startsWith("Textbook:"))
    .map((s) => {
      const id = RX_STYLE[s.title];
      const style = id ? styleOf(id) : { tone: "slate" as Tone, icon: "book" as SymbolName };
      return {
        key: s.title,
        title: s.title,
        tone: style.tone,
        icon: style.icon,
        text: s.body,
        cite: sectionCite(id, check),
      };
    });
  // U2.8c fix (critic, hierarchy): Contraindications leaves the v1 order for the place under the dose; the other
  // sections keep their v1 order.
  const contraindications = rxSections.find((s) => RX_STYLE[s.key] === "contraindications") ?? null;
  return {
    id: entry.id,
    name: entry.title,
    subtitle: entry.summary,
    category: v1.category,
    labelRows: [],
    labelCite: null,
    v1,
    v1Cite: doseCiteLine(check),
    rows: doseRows(entry.id, v1.dose),
    chip: v1Chip,
    chipOn: v1Chip ? "v1" : null,
    sections: rxSections.filter((s) => s !== contraindications),
    contraindications,
    // The monograph's "Textbook: …" sections are this check's textbook lines (drugSections), shown as on drug-N pages.
    textbooks: check?.textbook ?? [],
    depth: false,
    related: entry.related,
    sources: [...new Set(entry.sources)],
    dose: { name: entry.title, dose: v1.dose },
  };
}

/**
 * U2.8c (S-080): which of a body's lines (content/bodyLines.ts) holds the span a page's chip was cut from, so the page
 * draws the chip there, in place of that span; -1 when none does (the chip is then not drawn).
 */
export function chipLineIn(lines: string[], chip: DoseChip): number {
  return lines.findIndex((l) => {
    const c = doseChipSpan(l)?.chip;
    return !!c && c.value === chip.value && c.unit === chip.unit && c.route === chip.route;
  });
}
