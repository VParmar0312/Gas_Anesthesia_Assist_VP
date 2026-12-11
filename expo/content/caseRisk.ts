/**
 * E-17: risk scores pre-filled from the case, on the phone, by rules (no model). For STOP-Bang, Apfel and RCRI, each
 * question is answered only when the case's own text states it (the plan form's notes, the pasted or dictated plan and
 * the resident's checklist items, as for W-06's calculators), and every answer carries the words it was read from.
 * Anything not stated stays unanswered and is listed as "still to ask": a missing input is never taken as "no". The
 * score itself is only computed on the tool screen, after the resident answers the rest and taps Calculate.
 *
 * Reading rules, chosen to fail towards "not stated":
 * - A mention in a clause with a negation ("no", "denies", "without", "negative for", "never") answers "No".
 * - A mention in a clause with doubt or someone else's history ("possible", "?", "r/o", "family history", "mother")
 *   answers nothing.
 * - Two mentions that disagree answer nothing.
 * - Former smoking answers nothing: Apfel asks about nonsmoking status, and "former" does not say which.
 */
import type { GasCase } from "./caseWorkspace";
import { caseMeasures, caseTexts, type CaseMeasures } from "./caseSizing";
import { toolDefinitions } from "./tools";

export type RiskAnswer = {
  value: "Yes" | "No";
  evidence: string;
  /** The tool's question, e.g. "Snoring loudly". */
  label: string;
};
export type RiskToolId = "stop-bang" | "apfel" | "rcri";

export interface RiskPrefill {
  toolId: RiskToolId;
  title: string;
  /** Answers read from the case, keyed by the tool's choice id. */
  answers: Record<string, RiskAnswer>;
  /** Labels of the questions the case does not answer, in the tool's order. */
  missing: string[];
  /** Link parameters for the tool screen: choice id → "Yes" or "No". */
  params: Record<string, string>;
}

type Finding =
  | "female"
  | "male"
  | "htn"
  | "snoring"
  | "smoker"
  | "nonsmoker"
  | "ponv"
  | "ihd"
  | "chf"
  | "cvd"
  | "insulin";

/** Each finding with the words that state it; matched case-insensitively on word boundaries. */
const PATTERNS: Record<
  Exclude<Finding, "female" | "male" | "nonsmoker">,
  RegExp
> = {
  htn: /\b(?:htn|hypertension|hypertensive)\b/gi,
  snoring: /\b(?:snores|snoring|snorer)\b/gi,
  smoker:
    /\b(?:current smoker|active smoker|smoker|smokes|smoking|tobacco(?: use)?|\d+(?:\.\d+)?\s?ppd|pack[- ]years?|cigarettes?|vapes|vaping)\b/gi,
  ponv: /\b(?:(?:h\/o|hx|history of|hx of|prior|previous)\s+(?:severe\s+)?(?:ponv|post-?op(?:erative)? nausea)|motion sickness)\b/gi,
  ihd: /\b(?:cad|coronary artery disease|ischemic heart disease|ihd|nstemi|stemi|myocardial infarction|(?:prior|old|h\/o|hx of|history of) mi|angina|s\/p cabg|coronary stents?|(?:prior|h\/o|s\/p) pci)\b/gi,
  chf: /\b(?:chf|heart failure|hfref|hfpef|hfmref|congestive)\b/gi,
  cvd: /\b(?:cva|tia|cerebrovascular|stroke(?! volume))\b/gi,
  insulin:
    /\b(?:iddm|insulin[- ]dependent|on insulin|takes insulin|home insulin|insulin pump|lantus|glargine|humalog|lispro|novolog|aspart|detemir|degludec|tresiba|levemir|basaglar)\b/gi,
};
const NONSMOKER =
  /\b(?:non-?smoker|never smoker|never smoked|lifelong nonsmoker)\b/gi;
const FORMER_SMOKER =
  /\b(?:former|ex-?|quit|remote|prior|previous)\s*(?:smoker|smoking|tobacco)\b|\bquit smoking\b/i;
// "67F" counts only at the start of a line or with an age unit ("67 yo F"): "16F Foley" and "7F sheath" are sizes.
const AGE_UNIT = String.raw`\d{1,2}\s?(?:yo|y\/o|y\.o\.|yr|years?[- ]old)\s?`;
/** Sizes written like an age and sex: "16F Foley", "7F sheath". */
const NOT_A_SIZE = String.raw`(?!\s*(?:fr\b|french|foley|sheath|cath|catheter|introducer|cordis|tube|ett|ngt|ogt|ng\b|og\b|drain|stent|dilator|bougie))`;
const FEMALE = new RegExp(
  String.raw`\b(?:female|woman|lady|girl)\b|\b${AGE_UNIT}f\b|(?:^|\n)\s*\d{1,2}\s?f\b${NOT_A_SIZE}|\bg\d+p\d+`,
  "gi",
);
const MALE = new RegExp(
  String.raw`\b(?:male|man|gentleman|boy)\b|\b${AGE_UNIT}m\b|(?:^|\n)\s*\d{1,2}\s?m\b${NOT_A_SIZE}`,
  "gi",
);

const NEGATION =
  /\b(?:no|not|denies|denied|without|negative for|neg for|never|none)\b/i;
const DOUBT =
  /\?|\b(?:possible|possibly|probable|suspected|questionable|r\/o|rule out|fhx|family history|mother|father|sister|brother|parent)\b/i;

/** The clause around a match (from the last , ; . or line break to the next one) and the sentence text before it. */
function clause(
  text: string,
  start: number,
  end: number,
): { before: string; whole: string; sentenceBefore: string; sentence: string } {
  const last = (chars: string[]) =>
    Math.max(...chars.map((ch) => text.lastIndexOf(ch, start - 1)));
  const left = last([",", ";", ".", "\n"]);
  const sentence = last([";", ".", "\n"]);
  const rights = [",", ";", ".", "\n"]
    .map((ch) => text.indexOf(ch, end))
    .filter((i) => i >= 0);
  const right = rights.length ? Math.min(...rights) : text.length;
  const ends = [";", ".", "\n"]
    .map((ch) => text.indexOf(ch, end))
    .filter((i) => i >= 0);
  const sentenceEnd = ends.length ? Math.min(...ends) : text.length;
  return {
    sentence: text.slice(sentence + 1, sentenceEnd),
    before: text.slice(left + 1, start),
    whole: text.slice(left + 1, right),
    sentenceBefore: text.slice(sentence + 1, start),
  };
}

type Hit = { value: "Yes" | "No"; evidence: string };

function hits(text: string, re: RegExp, negatable = true): Hit[] {
  const out: Hit[] = [];
  for (const m of text.matchAll(re)) {
    const start = m.index ?? 0;
    const c = clause(text, start, start + m[0].length);
    if (DOUBT.test(c.whole)) continue;
    // "No history besides HTN" states HTN: an exception word after the negation cancels it.
    const exception =
      /\b(?:besides|except|other than|apart from|but|however)\b/i;
    // "No" negates its own comma clause; "denies" and "negative for" carry across a list ("Denies CAD, CHF or
    // stroke"). A "no" earlier in the sentence leaves a later item unclear ("no DM, CHF"), so it answers nothing.
    let value: "Yes" | "No" | undefined = "Yes";
    let evidence = c.whole.trim();
    if (negatable && NEGATION.test(c.before) && !exception.test(c.before))
      value = "No";
    else if (negatable && !exception.test(c.sentenceBefore)) {
      // Carried only through an "or" list: "denies smoking, drinks socially, HTN" does not deny HTN.
      if (
        /\b(?:denies|denied|negative for|neg for)\b/i.test(c.sentenceBefore)
      ) {
        value = /\b(?:or|nor)\b/i.test(c.sentence) ? "No" : undefined;
        // The clause alone ("CHF or stroke") hides the denial; show the sentence.
        evidence = c.sentence.trim();
      } else if (/\b(?:no|without)\b/i.test(c.sentenceBefore))
        value = undefined;
    }
    if (value) out.push({ value, evidence });
  }
  return out;
}

/** One answer when every mention agrees; none when there is no mention or they disagree. */
function agree(list: Hit[]): Hit | undefined {
  if (!list.length) return undefined;
  return list.every((h) => h.value === list[0].value) ? list[0] : undefined;
}

/** Findings stated in the case's texts. Exported for the golden tests. */
export function readFindings(texts: string[]): Partial<Record<Finding, Hit>> {
  const text = texts.join("\n");
  const out: Partial<Record<Finding, Hit>> = {};
  for (const [k, re] of Object.entries(PATTERNS) as [
    keyof typeof PATTERNS,
    RegExp,
  ][]) {
    if (k === "smoker") continue;
    const h = agree(hits(text, re));
    if (h) out[k] = h;
  }
  // Sex: words are not negated ("no man" is not a phrase plans use); both sexes stated answers nothing.
  const female = hits(text, FEMALE, false);
  const male = hits(text, MALE, false);
  if (female.length && !male.length) out.female = female[0];
  if (male.length && !female.length) out.male = male[0];
  // Smoking: "nonsmoker" or a negated smoking mention means nonsmoker; a current mention means smoker; former, nothing.
  if (!FORMER_SMOKER.test(text)) {
    const non = hits(text, NONSMOKER, false);
    const smoke = hits(text, PATTERNS.smoker).filter(
      (h) => !/non-?smoker|never smok/i.test(h.evidence),
    );
    const saysNon = non.length > 0 || smoke.some((h) => h.value === "No");
    const saysSmoker = smoke.some((h) => h.value === "Yes");
    if (saysNon && !saysSmoker)
      out.nonsmoker = non[0] ?? smoke.find((h) => h.value === "No");
    if (saysSmoker && !saysNon)
      out.smoker = smoke.find((h) => h.value === "Yes");
  }
  return out;
}

/** Creatinine in mg/dL from "Cr 2.4", "creatinine: 1.1"; values outside 0.2–15 are not read as mg/dL. */
export function readCreatinine(texts: string[]): Hit | undefined {
  const list: Hit[] = [];
  for (const t of texts)
    for (const m of t.matchAll(
      /\b(?:cr|creat|creatinine)\s*(?:of|:|=|is|was)?\s*(\d{1,2}(?:\.\d{1,2})?)\b/gi,
    )) {
      const v = Number(m[1]);
      if (v < 0.2 || v > 15) continue;
      list.push({ value: v > 2 ? "Yes" : "No", evidence: m[0] });
    }
  return agree(list);
}

/** BMI from an explicit "BMI 42" or from the case's weight and height. */
function bmiOver35(texts: string[], m: CaseMeasures): Hit | undefined {
  for (const t of texts) {
    const b = /\bbmi\s*(?:of|:|=|is)?\s*(\d{2}(?:\.\d)?)\b/i.exec(t);
    if (b) {
      const v = Number(b[1]);
      if (v >= 12 && v <= 90)
        return { value: v > 35 ? "Yes" : "No", evidence: b[0] };
    }
  }
  if (m.weightKg && m.heightCm) {
    const v = m.weightKg / (m.heightCm / 100) ** 2;
    return {
      value: v > 35 ? "Yes" : "No",
      evidence: `BMI ${v.toFixed(1)} from ${m.evidence.filter((e) => /kg|lb|cm|in\b|'|"/i.test(e)).join(", ")}`,
    };
  }
  return undefined;
}

const ADULT_MONTHS = 18 * 12;

function prefill(
  toolId: RiskToolId,
  answers: Record<string, Hit | undefined>,
): RiskPrefill | undefined {
  const tool = toolDefinitions.find((t) => t.id === toolId);
  if (!tool?.choices) return undefined;
  const out: RiskPrefill = {
    toolId,
    title: tool.title,
    answers: {},
    missing: [],
    params: {},
  };
  for (const c of tool.choices) {
    const a = answers[c.id];
    if (a) {
      out.answers[c.id] = { ...a, label: c.label };
      out.params[c.id] = a.value;
    } else out.missing.push(c.label);
  }
  return Object.keys(out.answers).length ? out : undefined;
}

/** STOP-Bang, Apfel and RCRI with what the case states; a score appears only when the case answers at least one
 * question, and not for a case whose age is under 18 (all three were derived in adults). */
export function caseRiskScores(c: GasCase): RiskPrefill[] {
  const texts = caseTexts(c);
  const m = caseMeasures(c);
  if (m.ageMonths !== undefined && m.ageMonths < ADULT_MONTHS) return [];
  const f = readFindings(texts);
  const sex = (want: "female" | "male"): Hit | undefined => {
    const other = want === "female" ? "male" : "female";
    if (f[want]) return { value: "Yes", evidence: f[want]!.evidence };
    if (f[other]) return { value: "No", evidence: f[other]!.evidence };
    return undefined;
  };
  const age =
    m.ageMonths === undefined
      ? undefined
      : ({
          value: m.ageMonths / 12 > 50 ? "Yes" : "No",
          evidence:
            m.evidence.find((e) => /\d/.test(e) && !/kg|lb|cm|in\b/i.test(e)) ??
            "age",
        } as Hit);
  const nonsmoker = f.nonsmoker
    ? ({ value: "Yes", evidence: f.nonsmoker.evidence } as Hit)
    : f.smoker
      ? ({ value: "No", evidence: f.smoker.evidence } as Hit)
      : undefined;
  return [
    prefill("stop-bang", {
      snoring: f.snoring,
      pressure: f.htn,
      bmi: bmiOver35(texts, m),
      age,
      male: sex("male"),
    }),
    prefill("apfel", { female: sex("female"), history: f.ponv, nonsmoker }),
    prefill("rcri", {
      ihd: f.ihd,
      chf: f.chf,
      cvd: f.cvd,
      insulin: f.insulin,
      creatinine: readCreatinine(texts),
    }),
  ].filter((x): x is RiskPrefill => !!x);
}
