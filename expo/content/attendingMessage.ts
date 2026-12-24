/**
 * K-21: the plan as a text message to the attending. Every line is what the resident recorded or confirmed on the case:
 * a suggested value, a question still open and anything Gas or a checklist added are left out. Gas writes it on the
 * phone and never sends it; the resident copies or shares it. No name, room or record number, and the age as its band.
 */
import { boardPatientNames, sexedAges } from "./acgme/board";
import { ageBandFromMonths } from "./acgme/migrate";
import { sectionFor, type TodoSection } from "./caseSections";
import { knownFacts, PLAN_FORM_SOURCE, suggestedFields, type GasCase } from "./caseWorkspace";
import { sentenceRedundant } from "./planFormFill";
import { PLAN_SECTIONS, type PlanSectionId } from "./planForm";
import { planSection } from "./planNote";
import { isSample } from "./sample";
import { deidentify, describeFindings } from "../utils/deidentify";

/** With the word before it, so "in OR 7" does not leave "in". */
const ROOM =
  /(?:\b(?:in|at|for)\s+)?(?:\b(?:(?:[Oo]perating )?[Rr]oom|ROOM|OR|[Rr][Mm]\.?|[Ss]uite|SUITE|[Bb]ed|BED|[Bb]ay|BAY|[A-Z]{0,2}ICU|PACU|L&D|LDR|[Tt]heat(?:re|er)|[Cc]ath lab)|(?<=\bin )(?:or|IR))\s*(?:[#-]|(?:number|no\.?)(?=\s*\d))?\s*\d{1,4}(?:[A-Za-z]|[-/][\dA-Za-z]{1,3})?\b/g;
/** What makes the number after "OR" or "room" no room: "OR 2 units", "OR 1.5 mg", "OR 1:1", "bed 30 degrees", "room 72 F". */
const AMOUNT =
  /^(?:\d+[.:]\d|\d{1,3},\d{3}\b|\d+(?:\s*(?:[-–/]|to|or)\s*\d+)?\s*(?:%|°|(?:degrees?|deg|mg|mcg|g|kg|m[lL]|cc|mEq|units?|mm|cm|[Ff]r|gauge|hours?|hrs?|h|min(?:s|utes?)?|days?|nights?|weeks?|P?IVs?|doses?)\b)|(?:1[5-9]|2\d|30)\s?C\b|(?:6\d|7\d|8[0-5])\s?F\b)/;
/** "Turn bed 180", "head of bed 30": how the bed stands. */
const [BED_BEFORE, BED_TURN] = [/\b(?:head (?:of|up|down),?(?: the)?|turn(?:ed|ing)?(?: the)?|table)\s*$/i, /^(?:90|180)\b/];

/** "62 yo F", "62-year-old", "62 y.o.", "9 mo old", "age 62", "62 y M". */
const AGED =
  /(?:\baged?\s*(?:is\s*|[:=]\s*)?\d{1,3}(?:\s*(?:mos?|months?|wks?|weeks?|days?)(?:\s*old)?)?\b(?!\s?[–-]\s?\d)|(?<![\w./–-])\d{1,3}\s*-?\s*(?:y\/?o(?:\s?[MF])?\b|y\.\s?o\.|(?:y(?:ea)?rs?|y|mos?|months?|wks?|weeks?|days?|d)(?:[\s-]*old\b|(?=\s*[MF]\b))))(?:\s*[MF]\b)?/gi;
/** "SVT at age 5" and "PRBC 14 days old" are kept where they cannot be this patient's age. */
const AT_AGE = /\b(?:at|since|from|until|before|after|by)\s+$/i;
const [THING_BEFORE, THING_AFTER] = [/\b(?:PRBCs?|blood|fracture|fx|graft)\s*$/i, /^\s*(?:PRBCs?|blood|fracture|fx|graft)\b/i];
/** A number beside the sex, without a unit. */
const SEX_WORD = /(?<![\w./-]|\b(?:asa|bmi|hr|ef)\s)\d{2,3}\s*-?\s*(?=(?:(?:fe)?male|(?:wo)?man)\b)|(?<=\b(?:(?:fe)?male|(?:wo)?man),?\s)\d{2}\b(?![.%/:]|\s*(?:kg|lbs?|cm)\b)/gi;
const SEX_LETTER = /(?<![\w./&-]|(?<!\b[Aa][Ss][Aa] )\d\s)[MF]\s?\/?\s?\d{2}\b(?![.%/:]|\s*(?:kg|lbs?|cm|min|mg|g)\b)|(?<![\w./-])\d{2}\s?\/\s?[MF]\b/g;
/** "62 y" may be an age or how long: "DM 10 y". It is the age where one stands, or from 45 on without a word of time. */
const SPAN = /(?<![\w./–-]|[<>≤≥]\s?)\d{1,3}\s*(?:y(?:ea)?rs?|y|mos?|months?|wks?|weeks?)\b/gi;
const AGE_PLACE = /(?:^|[,;:(]\s*|\[NAME\],?\s*|\b(?:pt|patient|is|turning)\s+|\b(?:fe)?male\s+)$/i;
const SPAN_AFTER = /^\s*(?:ago|hx|history|post|prior|pack|pk|since|of|out|later|before|after|smok\w*|s\/p)\b/i;
const SPAN_BEFORE = /\b(?:x|for|past|last|over|since|about|smok\w*|hx|history|DM|HTN)\s*$/i;

/** "14 F foley" and "39 F left DLT" are a size; from 43 on it is an age, and from 29 on for the thinner ones. */
const SIDE = String.raw`(?:(?:left|right|[LR]|chest|ureteral)(?:[ -]sided)?\s+){0,2}`;
const WIDE = String.raw`(?:foley|sheath|cordis|introducer|catheter|tube|suction|bougie|DLT\b|(?:double|triple)[ -]lumen)`;
const THIN = String.raw`(?:PEG|pigtail|stent|[NO]GT?|TLC|CVC|MAC(?= (?:in (?:the )?(?:[RL] ?)?(?:IJ|SC|subclavian|femoral)|line|introducer|catheter)\b))\b`;
const sized = (device: string) => [new RegExp(`\\b${device}\\s*$`, "i"), new RegExp(`^\\s*${SIDE}${device}`, "i")];
const [WIDE_SIZE, THIN_SIZE] = [sized(WIDE), sized(THIN)];
const WARMTH = /\b(?:[Rr]oom|OR|[Tt]emp\w*)(?:\s+(?:to|at|of))?\s*$/;
/** A number and M or F that is a catheter's size or a temperature. */
function measures(text: string, years: number, left: string, right: string): boolean {
  const beside = ([before, after]: RegExp[]) => before.test(left) || after.test(right);
  return (years <= 42 && beside(WIDE_SIZE)) || (years <= 28 && beside(THIN_SIZE)) || (/F$/.test(text) && years >= 60 && years <= 85 && WARMTH.test(left));
}
/** Stands for the age band while exact ages are taken out: "12 to <65 years" is not one. */
const BAND = "\u0001";

/** `text` without each match, but for those that `keep` says are something else. */
const without = (text: string, what: RegExp, keep: (found: string, left: string, right: string) => boolean) =>
  text.replace(what, (found: string, ...rest) => {
    const at = rest.find((x): x is number => typeof x === "number")!;
    return keep(found, text.slice(0, at), text.slice(at + found.length)) ? found : "";
  });

/** "9 mo", "3 wk", "62 y" or a bare "62", in months. */
function monthsOf(age: string): number {
  const n = parseInt(/\d+/.exec(age)![0], 10);
  const unit = /\d\s*-?\s*([mwd])/i.exec(age)?.[1].toLowerCase();
  return unit === "m" ? n : unit ? (n * (unit === "w" ? 7 : 1)) / 30.44 : n * 12;
}

function withoutAge(line: string, band: string): string {
  let text = line.split(band).join(BAND);
  const theirs = (age: string) => ageBandFromMonths(monthsOf(age)) === band;
  text = without(text, AGED, (m, left, right) => !theirs(m) && (AT_AGE.test(left) || (/\d\s*-?\s*[mwd]/i.test(m) && (THING_BEFORE.test(left) || THING_AFTER.test(right)))));
  text = without(text, SPAN, (m, left, right) => {
    const n = parseInt(m, 10);
    if (SPAN_AFTER.test(right) || (n < 45 && /^\s*on\b/i.test(right))) return true;
    const placed = AGE_PLACE.test(left) || /^,?\s*(?:(?:fe)?male|(?:wo)?man)\b/i.test(right);
    // Months and weeks only where they are this patient's age.
    return /y/i.test(m) ? !placed && (n < 45 || SPAN_BEFORE.test(left)) : !placed || monthsOf(m) >= 36 || !theirs(m);
  });
  for (const s of sexedAges(text).reverse()) {
    const [left, right] = [text.slice(0, s.index), text.slice(s.index + s.text.length)];
    if (!measures(s.text, s.months / 12, left, right)) text = left + right;
  }
  text = without(text, SEX_WORD, () => false);
  text = without(text, SEX_LETTER, (m, left, right) => measures(m, Number(/\d+/.exec(m)![0]), left, right));
  return text.split(BAND).join(band);
}

/** A line without the room and, where the case keeps an age band, without the patient's exact age. */
function withoutPlace(line: string, band: string): { text: string; room: boolean; age: boolean } {
  const placeless = without(line, ROOM, (m, left, right) => {
    const from = m.slice(m.search(/\d/)) + right;
    return AMOUNT.test(from) || (/^bed/i.test(m) && (BED_BEFORE.test(left) || BED_TURN.test(from)));
  });
  let text = band ? withoutAge(placeless, band) : placeless;
  const label = /^[^:]+:/.exec(line)?.[0];
  const [room, age] = [placeless !== line, text !== placeless];
  // A line that lost nothing stays as typed; a label left alone goes too.
  if (text !== line && text.trim() === label) text = "";
  else if (room || age) text = text.replace(/ {2,}/g, " ").replace(/(?: *,)+(?= *,)/g, "").replace(/ +([,;.?])/g, "$1").replace(/:[,;]+/g, ":").replace(/^[\s,;:.]+|[\s,;:]+$/g, "");
  return { text, room, age };
}

/**
 * The whole message through the identifier check, as the last step before it is shown and again before it is copied or
 * shared. `taken` says what went, for the resident.
 */
export function cleanMessage(text: string, band: string, staff: string[]): { text: string; taken: string } {
  let [room, age] = [false, false];
  const names: { type: "NAME" }[] = [];
  const lines = text.split("\n").flatMap((line) => {
    // The board's reader knows "John Smith" and "Smith 62M", which the check below leaves. It reads the line first: the
    // age or the room beside a name is what tells it.
    const named = boardPatientNames(line, staff).reduce((t, name) => {
      if (!t.includes(name)) return t;
      names.push({ type: "NAME" });
      return t.split(name).join("[NAME]");
    }, line);
    const r = withoutPlace(named, band);
    [room, age] = [room || r.room, age || r.age];
    return r.text || !(r.room || r.age) ? [r.text] : [];
  });
  const first = deidentify(lines.join("\n"), staff);
  // Twice: "Boston [DATE]" reads as a town and its ZIP, which the next tap would find.
  const { clean, findings } = first.findings.length ? deidentify(first.clean, staff) : first;
  const taken = [describeFindings([...names, ...first.findings, ...findings]), room && "the room", age && "the exact age"].filter(Boolean).join(", ");
  return { text: clean.trim(), taken };
}

/** The first of the letters (of Unicode's private area, not deidentify's own \uE000) that stand for the plan's words, one
 * for each word, while an edited plan note is checked: what the check takes out moves no other word. */
const OWN = 0xe100;

/**
 * S-702: an edited plan note through the same check before it is copied. The words Gas put in it and the plan form's own
 * drugs stay: "Propofol, Rocuronium" reads as "Last, First". An age stays too, as in the case notes.
 */
export function cleanNote(text: string, built: string, staff: string[]): { text: string; taken: string } {
  const own = [...built.split(/\n|: |; |, | \+ /), ...PLAN_SECTIONS.filter((s) => s.drugs).flatMap((s) => s.chips)]
    .filter((w) => /\p{L}{2}/u.test(w))
    .sort((a, b) => b.length - a.length);
  const words = own.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  // Not before a number: "ICU 4" is a room.
  const hidden = text.replace(new RegExp(`(?<![\\p{L}\\d])(?:${words.join("|")})(?![\\p{L}\\d]|\\s*\\d)`, "gu"), (w) =>
    String.fromCharCode(OWN + own.indexOf(w)),
  );
  const r = cleanMessage(hidden, "", staff);
  return { text: r.text.replace(/[\uE100-\uF8FF]/g, (m) => own[m.charCodeAt(0) - OWN] ?? m), taken: r.taken };
}

/** The attending the case shows as settled: neither suggested nor still asked. Gas may have filled in the last one used. */
export function messageTo(c: GasCase): string {
  const open = c.asks?.some((a) => a.field === "attending") || suggestedFields(c).includes("attending");
  return open ? "" : c.draft.attending.trim();
}

/** "Smith, John", "smith" and "Smith" are greeted as "Dr Smith". The check is told this form too, as it is no patient. */
export function greeting(name: string): string {
  const [, title, own] = /^(dr\b\.?|prof(?:essor)?\b\.?)?\s*(.*)$/i.exec(name.split(",")[0].trim())!;
  // A name typed without any capital; "van der Berg" stays.
  const upper = (t: string) => t.replace(/(?<![\p{L}'’])\p{Ll}/gu, (x) => x.toUpperCase());
  return own ? `${upper(title ?? "Dr")} ${/\p{Lu}/u.test(own) ? own : upper(own)}` : "";
}

type Line = { label: string; text: string; about: readonly TodoSection[]; words?: RegExp };
const said = (...parts: (string | undefined | false)[]) => parts.filter((x): x is string => !!x && !!x.trim()).join("; ");
const ask = (t: string) => /\?\s*$/.test(t);

/**
 * The message, or "" when the case holds no plan of the resident's own beyond the operation, and what the check took out
 * of it. `prefers`: the attending's saved preferences in their order. What they mention first comes first; the
 * preferences themselves are never in it.
 */
export function attendingMessage(c: GasCase, prefers: readonly string[] = [], staff: string[] = []): { text: string; taken: string } {
  const none = { text: "", taken: "" };
  if (isSample(c.draft)) return none;
  const suggested = new Set<string>(suggestedFields(c));
  const d = c.draft;
  const p = d.kind === "procedure" ? d : undefined;
  const list = (field: "anesthesia" | "airwayTechniques" | "vascularAccess" | "monitoring") =>
    // "+", as a list with commas reads as "Last, First" to the identifier check.
    p && !suggested.has(field) ? p[field].join(" + ") : "";
  const { asa, ageBand } = knownFacts(d, c.asks);
  const own = (id: PlanSectionId, name = "") => {
    const { chips, lines } = planSection(c, id);
    const text = said(chips.join(" + "), ...lines.filter((l) => !ask(l)));
    return text && name ? `${name} ${text}` : text;
  };
  const form = c.planForm;
  // A pasted or dictated plan, in the resident's words, unless the form already says it.
  const written = c.checklist.filter((i) => i.from === "plan" && !i.suggested && i.source !== PLAN_FORM_SOURCE).map((i) => i.text);

  const lines: Line[] = [
    { label: "History", text: own("history"), about: ["preop"] },
    { label: "Anesthetic", text: said(list("anesthesia"), own("induction", "induction"), own("maintenance", "maintenance")), about: ["drugs"] },
    { label: "Airway", text: said(list("airwayTechniques"), p?.difficultAirway === "Anticipated" && "difficult airway anticipated"), about: ["airway"] },
    { label: "Access and monitors", text: said(list("vascularAccess"), list("monitoring")), about: ["lines"] },
    { label: "Pain", text: own("pain"), about: ["blocks"], words: /\b(?:pain|analges\w*|opioids?|narcotics?)\b/i },
    { label: "PONV", text: own("ponv"), about: [], words: /\b(?:ponv|nausea|antiemetics?)\b/i },
    { label: "Emergence", text: own("emergence"), about: [], words: /\b(?:emergence|wake-?up|reversal|extubat\w*)\b/i },
    { label: "After", text: own("destination"), about: ["postop"], words: /\b(?:pacu|icu)\b/i },
    { label: "Also", text: said(...written.filter((t) => !ask(t) && !(form && sentenceRedundant(t, form))), own("notes")), about: [] },
  ];
  // The questions the resident wrote down, on the plan or among their own items.
  const questions = [
    ...(["intro", "patient", "history", "induction", "maintenance", "emergence", "pain", "ponv", "destination", "notes"] as const).flatMap(
      (id) => planSection(c, id).lines,
    ),
    ...written,
    ...c.checklist.filter((i) => i.from === "mine").map((i) => i.text),
  ].filter((t, i, all) => ask(t) && all.indexOf(t) === i);
  const plan = lines.filter((l) => l.text);
  if (!plan.length && !questions.length) return none;

  const first = (l: Line) => {
    const at = prefers.findIndex((t) => {
      const named = lines.find((x) => x.words?.test(t));
      return named ? named === l : l.about.includes(sectionFor({ text: t, from: "mine", phase: "" }));
    });
    return at < 0 ? prefers.length : at;
  };
  const name = greeting(messageTo(c));
  const text = [
    `Hi${name ? ` ${name}` : ""}, my plan for this case:`,
    [!suggested.has("procedure") && d.procedure, ageBand && `age ${ageBand}`, asa, own("intro"), own("patient")].filter(Boolean).join(", "),
    ...plan.sort((a, b) => first(a) - first(b)).map((l) => `${l.label}: ${l.text}`),
    ...questions.map((q, i) => (i ? q : `${questions.length > 1 ? "Questions" : "Question"}: ${q}`)),
  ].filter(Boolean);
  return cleanMessage(text.join("\n"), ageBand, [...staff, name, c.draft.attending].filter(Boolean));
}

const SMALL_WORDS = new Set("the and for with not before after until from use has have wants likes prefers always never only every per".split(" "));
const wordsOf = (t: string) => t.toLowerCase().match(/[\p{L}\d]{3,}/gu) ?? [];

/** The saved preferences the message does not repeat word for word: for the resident, beside the message. */
export function unsaid(prefers: readonly string[], message: string): string[] {
  const has = new Set(wordsOf(message));
  return prefers.filter((t) => {
    const words = wordsOf(t).filter((w) => !SMALL_WORDS.has(w));
    return !words.length || words.some((w) => !has.has(w));
  });
}
