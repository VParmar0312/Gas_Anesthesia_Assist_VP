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
  /** "Yes" or "No"; a class for a multiple-choice question (airway assessment: Mallampati "I"–"IV"). */
  value: string;
  evidence: string;
  /** The tool's question, e.g. "Snoring loudly". */
  label: string;
};
export type RiskToolId = "stop-bang" | "apfel" | "rcri" | "airway-assessment";

export interface RiskPrefill {
  toolId: RiskToolId;
  title: string;
  /** Answers read from the case, keyed by the tool's choice id. */
  answers: Record<string, RiskAnswer>;
  /** Labels of the questions the case does not answer, in the tool's order. */
  missing: string[];
  /** Link parameters for the tool screen: choice id → "Yes", "No" or a class. */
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

/** E-16: the creatinine in mg/dL, only when every mention in the case gives the same number. */
export function creatinineMgDl(texts: string[]): Hit | undefined {
  const nums: { v: number; evidence: string }[] = [];
  for (const t of texts)
    for (const m of t.matchAll(
      /\b(?:cr|creat|creatinine)\s*(?:of|:|=|is|was)?\s*(\d{1,2}(?:\.\d{1,2})?)\b/gi,
    )) {
      const v = Number(m[1]);
      if (v >= 0.2 && v <= 15) nums.push({ v, evidence: m[0] });
    }
  if (!nums.length || nums.some((n) => n.v !== nums[0].v)) return undefined;
  return { value: "Yes", evidence: nums[0].evidence };
}

export interface ToolExtra {
  /** Link parameters: field values and choices, as the tool's own ids and values. */
  params: Record<string, string>;
  /** The words each value was read from. */
  evidence: string[];
}

/** One lab value only when every mention in the case gives the same number, inside a plausible range. */
function agreeingNumber(
  texts: string[],
  re: RegExp,
  lo: number,
  hi: number,
  more: { v: number; evidence: string }[] = [],
): { v: string; evidence: string } | undefined {
  const nums = more.filter((n) => n.v >= lo && n.v <= hi);
  for (const t of texts)
    for (const m of t.matchAll(re)) {
      const v = Number(m[1]);
      if (v >= lo && v <= hi) nums.push({ v, evidence: m[0] });
    }
  if (!nums.length || nums.some((n) => n.v !== nums[0].v)) return undefined;
  return { v: String(nums[0].v), evidence: nums[0].evidence };
}

/** E-16: hemoglobin (g/dL) and hematocrit (%) stated in the case: "Hgb 12.1", "Hct 36", "H/H 12.1/36". */
export function caseLabs(texts: string[]): {
  hb?: { v: string; evidence: string };
  hct?: { v: string; evidence: string };
} {
  // "H/H 12.1/36" is read as its two parts; the evidence stays the plan's own words.
  const HH =
    /\bH\/H\s*:?\s*(\d{1,2}(?:\.\d)?)\s*\/\s*(\d{2}(?:\.\d)?)(?!\.?\d)/gi;
  const pairs = texts.flatMap((t) => [...t.matchAll(HH)]);
  const rest = texts.map((t) => t.replace(HH, " "));
  const hb = agreeingNumber(
    rest,
    /\b(?:hgb|hb|hemoglobin|haemoglobin)\s*(?:of|:|=|is|was)?\s*(\d{1,2}(?:\.\d)?)(?!\.?\d)(?!\s*(?:%|g\/L|mmol))/gi,
    3,
    25,
    pairs.map((m) => ({ v: Number(m[1]), evidence: m[0] })),
  );
  const hct = agreeingNumber(
    rest,
    /\b(?:hct|hematocrit|haematocrit)\s*(?:of|:|=|is|was)?\s*(\d{2}(?:\.\d)?)(?!\.?\d)/gi,
    10,
    70,
    pairs.map((m) => ({ v: Number(m[2]), evidence: m[0] })),
  );
  return { ...(hb && { hb }), ...(hct && { hct }) };
}

export type ExtraToolId =
  | "adult-ett"
  | "crcl"
  | "blood"
  | "transfusion"
  | "body";

/**
 * E-16: what the case states beyond weight, height and age, for the tools that take it: the patient's sex (when only
 * one sex is stated) for the adult tube tool, creatinine clearance and body size (S-004: its ideal and lean weights
 * use the sex coefficient; spec 05 §5 pre-fills "sex if stated"); the creatinine (when every mention agrees) for
 * creatinine clearance; the hematocrit for the allowable blood loss model (any age; its blood volume stays the
 * clinician's estimate); hemoglobin and hematocrit for the expected rise after red cells (adults, as its scope says).
 */
export function caseToolExtras(
  c: GasCase,
): Partial<Record<ExtraToolId, ToolExtra>> {
  const texts = caseTexts(c);
  const m = caseMeasures(c);
  const out: Partial<Record<ExtraToolId, ToolExtra>> = {};
  const labs = caseLabs(texts);
  if (labs.hct)
    out.blood = {
      params: { initial: labs.hct.v },
      evidence: [labs.hct.evidence],
    };
  if (m.ageMonths !== undefined && m.ageMonths < ADULT_MONTHS) return out;
  if (labs.hb || labs.hct) {
    const t: ToolExtra = { params: {}, evidence: [] };
    for (const [k, lab] of [
      ["hb", labs.hb],
      ["hct", labs.hct],
    ] as const)
      if (lab) {
        t.params[k] = lab.v;
        t.evidence.push(lab.evidence);
      }
    out.transfusion = t;
  }
  const f = readFindings(texts);
  const sex = f.female
    ? { word: "female", evidence: f.female.evidence }
    : f.male
      ? { word: "male", evidence: f.male.evidence }
      : undefined;
  const cr = creatinineMgDl(texts);
  if (sex) {
    out["adult-ett"] = {
      params: { sex: sex.word === "female" ? "Female" : "Male" },
      evidence: [sex.evidence],
    };
    out.body = { params: { sex: sex.word }, evidence: [sex.evidence] };
  }
  const crcl: ToolExtra = { params: {}, evidence: [] };
  if (sex) {
    crcl.params.sex = sex.word;
    crcl.evidence.push(sex.evidence);
  }
  if (cr) {
    crcl.params.cr = cr.evidence.match(/\d{1,2}(?:\.\d{1,2})?$/)![0];
    crcl.evidence.push(cr.evidence);
  }
  if (Object.keys(crcl.params).length) out.crcl = crcl;
  return out;
}

/**
 * S-030b: words that place the BMI at 40 kg/m² or more. Barash 9e ch 45, Table 45-1: morbid obesity (class III) is a
 * BMI of 40 or more, super obesity 50 or more. Read only as "Yes" for a threshold under 40; a negated or doubted
 * mention answers nothing ("not morbidly obese" says the BMI is under 40, not under 35), and so does a past one
 * ("h/o morbid obesity, s/p sleeve": the BMI may now be under 35; stranger review run 141, F4).
 */
const MORBID_OBESITY =
  /(?<!\b(?:h\/o|hx(?: of)?|history of|prior|previous(?:ly)?|former(?:ly)?|past)\s+)\b(?:morbid(?:ly)?[- ]obes(?:e|ity)|super[- ]?obes(?:e|ity)|class (?:iii|3) obesity)\b/gi;

/**
 * BMI over a threshold, from an explicit "BMI 42", from the case's weight and height, or (thresholds under 40) from
 * the words for morbid obesity.
 */
function bmiOver(
  texts: string[],
  m: CaseMeasures,
  limit: number,
): Hit | undefined {
  for (const t of texts) {
    const b = /\bbmi\s*(?:of|:|=|is)?\s*(\d{2}(?:\.\d)?)\b/i.exec(t);
    if (b) {
      const v = Number(b[1]);
      if (v >= 12 && v <= 90)
        return { value: v > limit ? "Yes" : "No", evidence: b[0] };
    }
  }
  if (m.weightKg && m.heightCm) {
    const v = m.weightKg / (m.heightCm / 100) ** 2;
    return {
      value: v > limit ? "Yes" : "No",
      evidence: `BMI ${v.toFixed(1)} from ${m.evidence.filter((e) => /kg|lb|cm|in\b|'|"/i.test(e)).join(", ")}`,
    };
  }
  if (limit < 40) {
    const h = agree(hits(texts.join("\n"), MORBID_OBESITY));
    if (h?.value === "Yes") return h;
  }
  return undefined;
}

const ADULT_MONTHS = 18 * 12;

/**
 * J-K30b: airway findings for the airway assessment tool (Barash 9e ch 28). Same reading rules as the scores above.
 * Teeth present is never read: a plan that does not mention teeth says nothing about them.
 */
const AIRWAY_PATTERNS = {
  beard: /\b(?:beard|bearded)\b/gi,
  edentulous: /\b(?:edentulous|no teeth)\b/gi,
  priorDifficult:
    /\b(?:(?:h\/o|hx of|history of|prior|previous|known)\s+difficult (?:intubation|airway|laryngoscopy)|difficult airway (?:letter|history))\b/gi,
  neck: /\b(?:(?:neck|head and neck)\s+(?:radiation|xrt|irradiation)|(?:radiation|xrt)\s+to\s+(?:the\s+)?neck|neck mass|goiter)\b/gi,
  movement:
    /\b(?:limited (?:neck|cervical) (?:rom|range of motion|extension|mobility|movement)|(?:c-?spine|cervical) (?:fusion|collar))\b/gi,
} as const;

const ROMAN: Record<string, string> = {
  "1": "I",
  "2": "II",
  "3": "III",
  "4": "IV",
  i: "I",
  ii: "II",
  iii: "III",
  iv: "IV",
};

/** "Mallampati 3", "MP III", "Mallampati class 2": one class when every mention agrees. */
function readMallampati(
  text: string,
): { value: string; evidence: string } | undefined {
  const re =
    /\b(?:mallampati|mp)\s*(?:class|score|grade)?\s*(?:of|:|=|is)?\s*(iv|i{1,3}|[1-4])\b/gi;
  const found = [...text.matchAll(re)].map((m) => ({
    value: ROMAN[m[1].toLowerCase()],
    evidence: m[0],
  }));
  if (!found.length) return undefined;
  return found.every((f) => f.value === found[0].value)
    ? { value: found[0].value, evidence: found[0].evidence }
    : undefined;
}

/** A measurement in cm after one of the given names ("TMD 5 cm", "mouth opening 3.5 cm"), compared to a limit. */
function readCmUnder(
  text: string,
  names: string,
  limit: number,
): Hit | undefined {
  const re = new RegExp(
    String.raw`\b(?:${names})\s*(?:of|:|=|is)?\s*(\d(?:\.\d)?)\s*cm\b`,
    "gi",
  );
  // A later measurement can contradict the first, including under a different name.
  const readings = [...text.matchAll(re)].filter((m) => {
    const start = m.index ?? 0;
    const context = clause(text, start, start + m[0].length);
    return !DOUBT.test(context.whole) && !NEGATION.test(context.before);
  });
  const first = readings[0];
  if (!first || readings.some((m) => Number(m[1]) !== Number(first[1])))
    return undefined;
  return { value: Number(first[1]) < limit ? "Yes" : "No", evidence: first[0] };
}

function caseAirway(
  texts: string[],
  m: CaseMeasures,
  snoring: Hit | undefined,
): Record<string, Answer | undefined> | undefined {
  const text = texts.join("\n");
  const read = (re: RegExp) => agree(hits(text, re));
  const specific: Record<string, Answer | undefined> = {
    mallampati: readMallampati(text),
    priorDifficult: read(AIRWAY_PATTERNS.priorDifficult),
    mouth: readCmUnder(text, "mouth opening|interincisor distance", 4),
    beard: read(AIRWAY_PATTERNS.beard),
    edentulous: read(AIRWAY_PATTERNS.edentulous),
    tmd: readCmUnder(text, "tmd|thyromental distance", 6),
    neck: read(AIRWAY_PATTERNS.neck),
    movement: read(AIRWAY_PATTERNS.movement),
  };
  // Shown only when the plan says something about the airway itself; snoring, age and BMI alone do not open it.
  if (!Object.values(specific).some(Boolean)) return undefined;
  const age =
    m.ageMonths === undefined
      ? undefined
      : ({
          value: m.ageMonths / 12 > 55 ? "Yes" : "No",
          evidence:
            m.evidence.find((e) => /\d/.test(e) && !/kg|lb|cm|in\b/i.test(e)) ??
            "age",
        } as Hit);
  return { ...specific, bmi: bmiOver(texts, m, 26), age, snoring };
}

/** An answer read from the case: "Yes"/"No" (a Hit) or a class. */
type Answer = { value: string; evidence: string };

function prefill(
  toolId: RiskToolId,
  answers: Record<string, Answer | undefined>,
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
 * question, and not for a case whose age is under 18 (all three were derived in adults). The airway assessment
 * (J-K30b) appears only when the plan states an airway finding, with the same adult rule. */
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
      bmi: bmiOver(texts, m, 35),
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
    ...(() => {
      const airway = caseAirway(texts, m, f.snoring);
      return airway ? [prefill("airway-assessment", airway)] : [];
    })(),
  ].filter((x): x is RiskPrefill => !!x);
}
