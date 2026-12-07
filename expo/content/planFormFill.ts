/**
 * W-07: reads a de-identified plan text (pasted or dictated, already through the on-device de-identifier, D-07) and
 * proposes plan-form chips: the library drugs it names, in the section the text puts them, and the destination. On
 * device, rules only; nothing is sent anywhere. The resident sees what was filled and saves the form themselves.
 *
 * Rules (golden set tests/fixtures/plan-form.json, answers written first):
 * - The text is split into clauses at sentence ends (. ? !), semicolons, line breaks and "then".
 * - A clause that names a section ("induction", "RSI", "maintenance", "TIVA", "reverse", "pain", "PONV" …) puts its
 *   drugs there. Otherwise each drug goes by the library's own category: induction agents, sedatives and blockers to
 *   induction, volatiles, nitrous and pressors to maintenance, reversal agents to emergence; a drug written as an
 *   infusion or drip goes to maintenance; an opioid goes with the nearest other drug in its clause, or nowhere.
 * - A negated mention ("no sux", "avoid nitrous", "fentanyl declined") fills nothing (the E-06o negation rule).
 */
import { drugReferences } from "./drugs";
import { negated } from "./acgme/parseCaseText";
import { MAX_CHIPS, PlanForm, PlanSectionId } from "./planForm";

export const FILL_RULES_VERSION = "planform-2026-12-07";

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
  ["maintenance", /\bmaint\w*|\bTIVA\b/i],
  ["emergence", /\bemergen\w*|\brevers\w*|\bextubat\w*/i],
  ["pain", /\bpain\b|\banalges\w*/i],
  ["ponv", /\bPONV\b|\bantiemetic\w*/i],
];

const byCategory = (category: string): DrugSection | undefined => {
  if (/^(Induction|Sedation|Neuromuscular)/.test(category)) return "induction";
  if (/^(Inhaled|Vasopressor)/.test(category)) return "maintenance";
  if (/^Reversal/.test(category)) return "emergence";
  return undefined; // opioids: placed by their neighbours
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

/** Chips the text supports; sections are filled in the order the drugs appear. */
export function fillFromPlanText(clean: string): FormFill {
  const chips: Partial<Record<PlanSectionId, string[]>> = {};
  const put = (s: PlanSectionId, chip: string) => {
    const have = (chips[s] ??= []);
    if (!have.includes(chip)) have.push(chip);
  };
  for (const c of clauses(clean)) {
    const named = SECTION_WORDS.map(([s, re]) => ({ s, i: c.text.search(re) }))
      .filter((x) => x.i >= 0)
      .sort((a, b) => a.i - b.i)[0]?.s;
    const found: { name: string; category: string; at: number; end: number }[] =
      [];
    for (const d of DRUGS) {
      d.re.lastIndex = 0;
      for (const m of c.text.matchAll(d.re)) {
        const at = c.start + m.index;
        if (negated(clean, at, at + m[0].length)) continue;
        found.push({
          name: d.name,
          category: d.category,
          at: m.index,
          end: m.index + m[0].length,
        });
        break;
      }
    }
    found.sort((a, b) => a.at - b.at);
    const placed = found.map((f) => {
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
        s = near ? placed[near.j] : undefined;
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
