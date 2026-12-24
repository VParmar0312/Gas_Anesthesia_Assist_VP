/**
 * W-07: reads a de-identified plan text (pasted or dictated, already through the on-device de-identifier, D-07) and
 * proposes plan-form chips: the library drugs it names, in the section the text puts them, and the destination. On
 * device, rules only; nothing is sent anywhere. The resident sees what was filled and saves the form themselves.
 *
 * Rules (golden set tests/fixtures/plan-form.json, answers written first):
 * - The text is split into clauses at sentence ends (. ? !), semicolons, line breaks and "then".
 * - A section word ("induction", "RSI", "maintenance", "TIVA", "reverse", "pain", "PONV" …) places the drugs of its
 *   clause: each drug takes the nearest section word before it, else the first one after it. A heading on its own line
 *   ("Induction:") places the bullet lines under it. Otherwise each drug goes by the library's own category: induction agents, sedatives and blockers to
 *   induction, volatiles, nitrous and pressors to maintenance, reversal agents to emergence; a drug written as an
 *   infusion or drip goes to maintenance; an opioid goes with the nearest other drug in its clause, or nowhere; glycopyrrolate the same, or as besideNeostigmine says (S-722).
 * - A negated mention ("no sux", "avoid nitrous", "fentanyl declined") fills nothing (the E-06o negation rule);
 *   "no paralytic" or "no NMB" rules out every blocker in its clause.
 */
import { drugReferences } from "./drugs";
import { negated } from "./acgme/parseCaseText";
import { MAX_CHIPS, PlanForm, PlanSectionId } from "./planForm";

export const FILL_RULES_VERSION = "planform-2026-12-24";

type DrugSection = "induction" | "maintenance" | "emergence" | "pain" | "ponv";

/** Short forms residents write, beside each library entry's name and aliases. */
const SHORT: Record<string, string[]> = {
  Propofol: ["prop"],
  Rocuronium: ["roc", "rocc"],
  Succinylcholine: ["succ", "succs"],
  Sevoflurane: ["sevo"],
  Desflurane: ["des"],
  Isoflurane: ["iso"],
  Fentanyl: ["fent"],
  Remifentanil: ["remi"],
  Sufentanil: ["sufent"],
  Midazolam: ["midaz", "versed"],
  "Nitrous oxide": ["nitrous"],
  Phenylephrine: ["neo", "phenyl"],
  "Ephedrine sulfate": ["ephed"],
  Norepinephrine: ["norepi"],
  Neostigmine: ["neostig"],
  Sugammadex: ["sugam"],
  Cisatracurium: ["cis", "cisatra"],
  Vasopressin: ["vaso"],
  Glycopyrrolate: ["glyco"],
};

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const DRUGS = drugReferences.map((d) => {
  const words = [d.name, ...d.aliases, ...(SHORT[d.name] ?? [])];
  return {
    name: d.name,
    category: d.category,
    re: new RegExp(
      `(?<![\\w-])(?:${words.map(esc).join("|")})(?![\\w-])`,
      "gi",
    ),
  };
});

const SECTION_WORDS: [DrugSection, RegExp][] = [
  ["induction", /\binduc\w*|\bRSI\b|\bintubat\w*|\bfiberoptic\b/i],
  ["maintenance", /\bmaint\w*|\bTIVA\b|\bkeep\s+(?:\w+\s+)?on\b/i],
  ["emergence", /\bemergen\w*|\brevers\w*|\bextubat\w*/i],
  ["pain", /\bpain\b|\banalges\w*/i],
  ["ponv", /\bPONV\b|\bantiemetic\w*/i],
];

const byCategory = (category: string): DrugSection | undefined => {
  if (/^(Induction|Sedation|Neuromuscular)/.test(category)) return "induction";
  if (/^(Inhaled|Vasopressor)/.test(category)) return "maintenance";
  if (/^Reversal$/.test(category)) return "emergence";
  return undefined; // opioids and glycopyrrolate: placed by their neighbours
};

const DESTINATIONS: [string, RegExp][] = [
  ["PACU", /\bPACU\b/gi],
  ["ICU", /\b(?:S|M|CT|CV|N|P|NI|CS|T)?ICU\b/g],
  ["Step-down", /\bstep[- ]?down\b/gi],
  ["Floor", /(?<!pelvic )\bfloor\b(?! of)/gi],
  [
    "Home same day",
    /(?<!nursing )\bhome\b(?!\s+(?:meds?|medications?|O2|oxygen|CPAP|BiPAP|dose))|\bsame[- ]day\b/gi,
  ],
];

export interface FormFill {
  chips: Partial<Record<PlanSectionId, string[]>>;
}

/** Clauses with their offset in the text (so negation reads the original text around each mention). */
function clauses(text: string): { start: number; text: string }[] {
  const out: { start: number; text: string }[] = [];
  const re = /[^.;?!\n]+|[.;?!\n]+/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (/^[.;?!\n]+$/.test(m[0])) continue;
    // "then" starts a new clause: "RSI with etomidate and sux, then sevo/fent".
    let from = 0;
    for (const t of m[0].matchAll(/\bthen\b/gi)) {
      out.push({ start: m.index + from, text: m[0].slice(from, t.index) });
      from = t.index;
    }
    out.push({ start: m.index + from, text: m[0].slice(from) });
  }
  return out;
}

/** What says that the plan itself goes on: "Allergies: latex, induce with propofol". */
const PLAN_AGAIN = String.raw`(?:use|using|so|then|but|plan|will|avoid|give|start|rsi|tiva|geta|ga|mac|spinal|induc\w*|maint\w*|emergence|revers\w*)\b`;
const TO_COMMA = String.raw`(?:(?!\b${PLAN_AGAIN})[^,.;\n])*`;
/**
 * S-793: the words of an allergy or of a home medicine, which are no plan: "Allergic to propofol.", "Allergies: propofol, sux",
 * "sux allergy", "Home meds: midazolam 1 mg po". After a colon the list goes on over its commas, to a new sentence or to the
 * words of a plan; otherwise it ends at the comma.
 */
const NO_PLAN = new RegExp(
  [
    String.raw`\b(?:allerg(?:y|ies|ic)|anaphyla(?:xis|ctic)|intoleran(?:ce|t)|(?:home|outpatient|current)\s+(?:meds?|medications?|drugs?))\b[^:.;,\n]{0,12}:(?:${TO_COMMA},)*${TO_COMMA}`,
    String.raw`\b(?:allerg(?:y|ies|ic)|anaphyla(?:xis|ctic)|intoleran(?:ce|t)|adverse reaction|takes|(?:home|outpatient)\s+(?:meds?|medications?))\b${TO_COMMA}`,
    String.raw`\b[\w-]+\s+(?=(?:allergy|anaphylaxis|intolerance)\b)`,
  ].join("|"),
  "gi",
);

/** Chips the text supports; sections are filled in the order the drugs appear. */
export function fillFromPlanText(words: string): FormFill {
  const clean = words.replace(NO_PLAN, (m) => " ".repeat(m.length));
  const chips: Partial<Record<PlanSectionId, string[]>> = {};
  const put = (s: PlanSectionId, chip: string) => {
    const have = (chips[s] ??= []);
    if (!have.includes(chip)) have.push(chip);
  };
  // W-07b: a heading on its own line ("Induction:") carries to the bullet lines under it.
  let heading: DrugSection | undefined;
  const all = clauses(clean);
  /** Where a clause first names a drug without ruling it out. */
  const mention = (re: RegExp, c: { start: number; text: string }) =>
    [...c.text.matchAll(re)].find((m) => !negated(clean, c.start + m.index, c.start + m.index + m[0].length));
  const neostigmine = DRUGS.find((d) => d.name === "Neostigmine")!.re;
  /**
   * S-722: whether glycopyrrolate alone in clause n is a reversal's: neostigmine is named earlier, or in the next clause
   * that names a drug if that has no section word. Otherwise, and where it is called premedication, it goes to induction.
   */
  const besideNeostigmine = (n: number) => {
    const next = all.slice(n + 1).find((c) => DRUGS.some((d) => mention(d.re, c)));
    return (
      all.slice(0, n).some((c) => mention(neostigmine, c)) ||
      (!!next && !!mention(neostigmine, next) && !SECTION_WORDS.some(([, re]) => re.test(next.text)))
    );
  };
  for (const [n, c] of all.entries()) {
    const marks = SECTION_WORDS.flatMap(([s, re]) =>
      [...c.text.matchAll(new RegExp(re.source, "gi"))].map((m) => ({
        s,
        i: m.index,
      })),
    ).sort((a, b) => a.i - b.i);
    if (marks.length && /^\s*[\w /-]{0,30}:\s*$/.test(c.text)) {
      heading = marks[0].s;
      continue;
    }
    if (!/^\s*(?:[-*•▪]|\d+[.)])\s/.test(c.text)) heading = undefined;
    // W-07b: each drug takes the nearest section word before it in the clause, else the first one after it
    // ("induce with propofol and sux, keep them on sevo, reverse with neostigmine"; "propofol, roc to induce").
    const sectionAt = (at: number): DrugSection | undefined =>
      [...marks].reverse().find((m) => m.i < at)?.s ??
      marks.find((m) => m.i > at)?.s ??
      heading;
    const found: { name: string; category: string; at: number; end: number }[] =
      [];
    // "No paralytic" (neuromonitoring) rules out every blocker in the clause, however it is named.
    const noBlocker =
      /\bno\s+(?:paralytics?|paralysis|NMBDs?|NMBs?|(?:muscle\s+)?relaxants?)\b/i.test(
        c.text,
      );
    for (const d of DRUGS) {
      if (noBlocker && /^Neuromuscular/.test(d.category)) continue;
      const m = mention(d.re, c);
      if (m)
        found.push({
          name: d.name,
          category: d.category,
          at: m.index,
          end: m.index + m[0].length,
        });
    }
    found.sort((a, b) => a.at - b.at);
    const placed = found.map((f) => {
      const named = sectionAt(f.at);
      if (named) return named;
      if (/^\s*(?:infusions?|drips?|gtts?)\b/i.test(c.text.slice(f.end)))
        return "maintenance";
      return byCategory(f.category);
    });
    found.forEach((f, k) => {
      let s = placed[k];
      if (!s) {
        // An opioid with no section word goes with the nearest drug that has one.
        const near = found
          .map((g, j) => ({ j, d: Math.abs(g.at - f.at) }))
          .filter(({ j }) => j !== k && placed[j])
          .sort((a, b) => a.d - b.d)[0];
        if (near) s = placed[near.j];
        else if (f.name === "Glycopyrrolate")
          s = !/\bpre-?(?:med|treat|op)/i.test(c.text) && besideNeostigmine(n) ? "emergence" : "induction";
      }
      if (s) put(s, f.name);
    });
  }
  for (const [chip, re] of DESTINATIONS) {
    re.lastIndex = 0;
    for (const m of clean.matchAll(re)) {
      if (negated(clean, m.index, m.index + m[0].length)) continue;
      put("destination", chip);
      break;
    }
  }
  return { chips };
}

/** Switches the filled chips on in the form (chips already on stay on); returns what was added, by section. */
export function applyFill(
  form: PlanForm,
  fill: FormFill,
  now: Date,
): { form: PlanForm; added: Partial<Record<PlanSectionId, string[]>> } {
  const chips = { ...form.chips };
  const added: Partial<Record<PlanSectionId, string[]>> = {};
  for (const [k, list] of Object.entries(fill.chips)) {
    const id = k as PlanSectionId;
    const have = chips[id] ?? [];
    const lower = new Set(have.map((c) => c.toLowerCase()));
    const fresh = (list ?? []).filter((c) => !lower.has(c.toLowerCase()));
    if (!fresh.length) continue;
    chips[id] = [...have, ...fresh].slice(0, MAX_CHIPS);
    added[id] = fresh;
  }
  return {
    form: { ...form, chips, updatedAt: now.toISOString() },
    added,
  };
}

const FILLER =
  /\b(?:with|w|and|then|to|for|on|of|the|a|an|plan|dispo|disposition|induce|induced|prn|as|needed|infusions?|drips?|gtts?|post-?op|after|via|iv|bolus|start|use|give|keep|them|him|her|patient|pt)\b/gi;
const AMOUNT =
  /\b\d+(?:\.\d+)?\s*(?:mg\/kg|mcg\/kg(?:\/min)?|mg|mcg|g|ml|units?|%|mac)?(?![\w])/gi;

/**
 * W-07c: whether one of the plan's own sentences says nothing the plan form does not already hold, so the resident
 * can drop it in favour of the form's line. A sentence is redundant only when it names at least one library drug or
 * destination, every one of them is on in the form, none is negated (a "No sux" sentence carries what the form cannot
 * show), and nothing else of substance is left once drug words, section words, destinations, doses and filler words
 * are taken out ("GA ETT", "History: OSA" are kept).
 */
export function sentenceRedundant(text: string, form: PlanForm): boolean {
  const filled = fillFromPlanText(text).chips;
  const named = Object.values(filled).flat();
  if (!named.length) return false;
  for (const [k, list] of Object.entries(filled)) {
    const on = new Set(
      (form.chips[k as PlanSectionId] ?? []).map((c) => c.toLowerCase()),
    );
    if ((list ?? []).some((c) => !on.has(c.toLowerCase()))) return false;
  }
  let rest = text;
  let mentions = 0;
  for (const d of DRUGS)
    rest = rest.replace(new RegExp(d.re.source, "gi"), () => {
      mentions++;
      return " ";
    });
  for (const [, re] of DESTINATIONS)
    rest = rest.replace(new RegExp(re.source, re.flags), () => {
      mentions++;
      return " ";
    });
  // A mention the fill dropped was negated or ruled out: keep the sentence.
  if (mentions > named.length) return false;
  for (const [, re] of SECTION_WORDS)
    rest = rest.replace(new RegExp(re.source, "gi"), " ");
  rest = rest.replace(AMOUNT, " ").replace(FILLER, " ");
  return !/[a-z0-9]{2,}/i.test(rest);
}
