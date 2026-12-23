/**
 * E-06: on-device rules extraction from a pasted or dictated anesthetic plan, with no network call. Builds on the
 * case-log parser (E-06d: anesthesia type, age band, ASA, emergency, ACGME category, airway, access, monitoring) and
 * adds weight, height, the procedure (matched to a Gas case setup, which also gives the setup page) and the attending.
 *
 * Same rules as E-06d: the text is de-identified first and only the clean text is read; a field is either found, with
 * the words that matched, or left out. Never guessed:
 * - weight and height only with a unit, and only inside plausible ranges (0.3–400 kg, 30–250 cm);
 * - the attending only from the resident's own list of staff names (`keepNames`, which de-identification keeps);
 *   any other name has already become [NAME];
 * - a procedure term shared by several setups returns every candidate, not one of them.
 */
import { caseSetupIndex as caseSetups } from "../caseSetupIndex";
import { parseCaseText, ParsedCase } from "./parseCaseText";
import { oneApostrophe } from "../../utils/deidentify";

export type PlanFields = {
  weightKg?: number;
  heightCm?: number;
  procedure?: { text: string; setupIds: string[] };
  attending?: string;
};

export type ParsedPlan = ParsedCase & {
  plan: PlanFields;
  planEvidence: Partial<Record<keyof PlanFields, string>>;
};

export const LB_TO_KG = 0.45359237;
export const IN_TO_CM = 2.54;

const round1 = (n: number) => Math.round(n * 10) / 10;

/** Weight with a unit: "82 kg", "4.2kg", "180 lbs", "154 pounds". */
export function findWeightKg(text: string): [number, string] | undefined {
  const m =
    /(?<![\w/.])(\d{1,3}(?:\.\d{1,2})?)\s*(kg|kgs|kilograms?|lbs?|pounds?)\b(?!\s*\/)/i.exec(
      text,
    );
  if (!m) return undefined;
  const n = Number(m[1]);
  const kg = /^k/i.test(m[2]) ? n : n * LB_TO_KG;
  return kg >= 0.3 && kg <= 400 ? [round1(kg), m[0]] : undefined;
}

/** Height with a unit: "175 cm", "1.75 m", "5'10\"", "5 ft 10 in", "68 inches". */
export function findHeightCm(text: string): [number, string] | undefined {
  const ok = (cm: number) => cm >= 30 && cm <= 250;
  const feet =
    /(?<![\d.])([3-7])\s*(?:'|’|ft|feet|foot)\s*(?:(\d{1,2}(?:\.\d)?)\s*(?:"|”|''|in(?:ches)?\b)?)?/i.exec(
      text,
    );
  if (feet) {
    const cm = round1((Number(feet[1]) * 12 + Number(feet[2] ?? 0)) * IN_TO_CM);
    if (ok(cm) && Number(feet[2] ?? 0) < 12) return [cm, feet[0].trim()];
  }
  const cm = /(?<![\w.])(\d{2,3}(?:\.\d)?)\s*cm\b/i.exec(text);
  if (cm && ok(Number(cm[1]))) return [round1(Number(cm[1])), cm[0]];
  const m = /(?<![\w.])([12]\.\d{1,2})\s*m\b/i.exec(text);
  if (m && ok(Number(m[1]) * 100)) return [round1(Number(m[1]) * 100), m[0]];
  const inches = /(?<![\w.])(\d{2}(?:\.\d)?)\s*(?:in|inches)\b/i.exec(text);
  if (inches) {
    const c = round1(Number(inches[1]) * IN_TO_CM);
    if (ok(c)) return [c, inches[0]];
  }
  return undefined;
}

type Term = { term: string; ids: string[] };
let index: Term[] | undefined;

/** Every setup title (without the ": case setup" tail or parentheses) and alias, longest first. */
export function procedureIndex(): Term[] {
  if (index) return index;
  const map = new Map<string, Set<string>>();
  for (const s of caseSetups) {
    const title = s.title
      .replace(/:.*$/, "")
      .replace(/\s*\([^)]*\)/g, "")
      .trim();
    // S-064: a title that names its approach ("Open inguinal hernia repair", "Laparoscopic …") also indexes the rest
    // of the title, so a note that names no approach finds every approach's page and the resident chooses.
    // Review of 57cac9f: stacked prefixes are all stripped ("Robotic-assisted laparoscopic radical prostatectomy"),
    // "Open reduction" is a procedure name, not an approach, and a remainder that starts with "or"/"and" ("Laparoscopic
    // or robotic bowel resection") is not a procedure name.
    const bare = title.replace(
      /^(?:(?:open(?!\s+reduction)|laparoscopic|robotic(?:[- ]assisted)?)\s+)+/i,
      "",
    );
    const extra = bare !== title && !/^(?:or|and)\b/i.test(bare) ? [bare] : [];
    for (const t of [title, ...extra, ...s.aliases]) {
      const term = t.trim().toLowerCase().replace(/-/g, " ");
      if (term.length < 3) continue;
      if (!map.has(term)) map.set(term, new Set());
      map.get(term)!.add(s.id);
    }
  }
  index = [...map]
    .map(([term, ids]) => ({ term, ids: [...ids] }))
    .sort((a, b) => b.term.length - a.term.length);
  return index;
}

const escape = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Pediatric setups are Jaffe 12.x (pediatric surgery) and 13.2 (pediatric procedures outside the OR). */
const PEDIATRIC = new Set(
  caseSetups
    .filter(
      (s) => s.jaffeSection.startsWith("12.") || s.jaffeSection === "13.2",
    )
    .map((s) => s.id),
);

/**
 * E-06e: when a term names both adult and pediatric setups, the age decides: a child under 12 keeps the pediatric
 * pages, anyone 12 or older the adult ones. With no age, or only one kind, every candidate stays.
 */
function byAge(ids: string[], child: boolean | undefined): string[] {
  if (child === undefined) return ids;
  const kept = ids.filter((id) => PEDIATRIC.has(id) === child);
  return kept.length ? kept : ids;
}

/** Approach words: when the plan names one, setups reached through that word are preferred (VATS lobectomy). */
/** Pages about a general operation or process, used only when nothing more specific matched. */
const GENERIC = new Set(["setup-laparotomy", "setup-cpb"]);
const approachText = new Map<string, string>();
const approachWords = (id: string) => {
  if (!approachText.has(id)) {
    const s = caseSetups.find((x) => x.id === id);
    approachText.set(
      id,
      s ? [s.title, ...s.aliases].join(" ").toLowerCase() : "",
    );
  }
  return approachText.get(id)!;
};
const APPROACHES = [
  "vats",
  "thoracoscopic",
  "laparoscopic",
  "robotic",
  // E-06j: "open" and "awake" pick between a laparoscopic and an open page, or an awake and an asleep one.
  "open",
  "awake",
];

/**
 * E-06e (rules-2026-12-06; approach scoring rules-2026-12-07): every setup term in the text is a candidate, not only the longest. The age keeps adult or
 * pediatric pages (byAge); an approach word keeps the setups it names; then the longest term wins, and a tie goes to
 * the term mentioned first ("AVR on CPB" is an AVR).
 */
/** A child for setup choice: any band under 12 years; unknown when the plan gives no age. */
export function childFromBand(band: string | undefined): boolean | undefined {
  return band === undefined
    ? undefined
    : band !== "12 to <65 years" && band !== "≥65 years";
}

export function findProcedure(
  text: string,
  child?: boolean,
): { text: string; setupIds: string[] } | undefined {
  // E-06j: hyphens count as spaces on both sides ("below knee amputation" finds "Below-knee amputation").
  const low = text.toLowerCase().replace(/-/g, " ");
  const joined = text.toLowerCase().replace(/-/g, "");
  const hits: { term: string; ids: string[]; at: number; start: number }[] = [];
  for (const { term, ids } of procedureIndex()) {
    // E-06n: an optional plural ending ("bilateral cochlear implants"); the evidence keeps the term's own length.
    const re = new RegExp(
      `(?:^|[^a-z0-9])(${escape(term)})(e?s)?(?=$|[^a-z0-9])`,
    );
    // Hyphens either way: "below knee" and "trans-metatarsal" both find their terms.
    const spaced = re.exec(low);
    const m = spaced ?? re.exec(joined);
    if (m) {
      const start = m.index + m[0].length - m[1].length - (m[2]?.length ?? 0);
      // A match in the hyphen-joined text has no offset in the original; its evidence is the term itself.
      hits.push({ term, ids, at: start, start: spaced ? start : -1 });
    }
  }
  if (!hits.length) return undefined;
  let keep = new Set(byAge([...new Set(hits.flatMap((h) => h.ids))], child));
  const named = APPROACHES.filter((a) =>
    new RegExp(`(?:^|[^a-z0-9])${a}(?=$|[^a-z0-9])`).test(low),
  );
  if (named.length) {
    // E-06h: score each candidate by how many of the named approaches its own title and aliases mention, so
    // "robotic-assisted laparoscopic hysterectomy" prefers the page that covers both approaches.
    // E-06l: robotic surgery is laparoscopic; an approach the plan did not name but that contradicts one it did
    // ("open" against laparoscopic) counts against a page that covers both.
    if (named.includes("robotic") && !named.includes("laparoscopic"))
      named.push("laparoscopic");
    const minimal = ["laparoscopic", "robotic", "vats", "thoracoscopic"];
    const conflicts = named.some((a) => minimal.includes(a))
      ? ["open"]
      : named.includes("open")
        ? minimal
        : [];
    const score = (id: string) => {
      const words = approachWords(id);
      const has = (a: string) =>
        new RegExp(`(?:^|[^a-z0-9])${a}(?=$|[^a-z0-9])`).test(words);
      return named.filter(has).length - conflicts.filter(has).length;
    };
    const scores = [...keep].map(score);
    const top = Math.max(...scores);
    if (top > Math.min(...scores) || top > 0)
      keep = new Set([...keep].filter((id) => score(id) === top));
  }
  // E-06l: generic pages yield to a specific one that also matched ("PPH ... exploratory laparotomy").
  const specific = [...keep].filter((id) => !GENERIC.has(id));
  if (specific.length) keep = new Set(specific);
  const best = hits
    .map((h) => ({ ...h, ids: h.ids.filter((id) => keep.has(id)) }))
    .filter((h) => h.ids.length)
    .sort((a, b) => b.term.length - a.term.length || a.at - b.at)[0];
  return {
    text:
      best.start >= 0
        ? text.slice(best.start, best.start + best.term.length)
        : best.term,
    // S-064: with no approach in the note, every approach's page is offered for the resident to choose; the open one
    // is listed first because the note names no minimal-access approach.
    setupIds: named.length
      ? best.ids
      : [...best.ids].sort(
          (a, b) => Number(isOpenTitle(b)) - Number(isOpenTitle(a)),
        ),
  };
}

const isOpenTitle = (id: string) =>
  /^open\b/i.test(caseSetups.find((x) => x.id === id)?.title ?? "");

/** The attending: one of the resident's own staff names that appears in the text, preferring one after a cue word. S-460:
 * whichever apostrophe either was typed with, as the de-identifier keeps it; the name comes back as saved. */
export function findAttending(
  clean: string,
  keepNames: string[],
): [string, string] | undefined {
  const text = oneApostrophe(clean);
  const found = keepNames
    .map((n) => n.trim())
    .filter(Boolean)
    .map((name) => {
      const m = new RegExp(`\\b${escape(oneApostrophe(name))}\\b`, "i").exec(text);
      if (!m) return undefined;
      const before = clean.slice(Math.max(0, m.index - 24), m.index);
      const cued =
        /\b(?:attending|staff|supervis\w*|with|dr\.?)\s*:?\s*(?:dr\.?\s*)?$/i.test(
          before,
        );
      return {
        name,
        cued,
        words: `${before.match(/\S+\s*$/)?.[0] ?? ""}${clean.slice(m.index, m.index + m[0].length)}`.trim(),
      };
    })
    .filter((x): x is { name: string; cued: boolean; words: string } => !!x);
  const pick = found.find((f) => f.cued) ?? found[0];
  return pick ? [pick.name, pick.words] : undefined;
}

export function parsePlanText(
  text: string,
  keepNames: string[] = [],
): ParsedPlan {
  const parsed = parseCaseText(text, keepNames);
  const plan: PlanFields = {};
  const planEvidence: ParsedPlan["planEvidence"] = {};
  const weight = findWeightKg(parsed.clean);
  if (weight) [plan.weightKg, planEvidence.weightKg] = weight;
  const height = findHeightCm(parsed.clean);
  if (height) [plan.heightCm, planEvidence.heightCm] = height;
  const procedure = findProcedure(
    parsed.clean,
    childFromBand(parsed.fields.ageBand),
  );
  if (procedure) {
    plan.procedure = procedure;
    planEvidence.procedure = procedure.text;
  }
  const attending = findAttending(parsed.clean, keepNames);
  if (attending) [plan.attending, planEvidence.attending] = attending;
  return { ...parsed, plan, planEvidence };
}
