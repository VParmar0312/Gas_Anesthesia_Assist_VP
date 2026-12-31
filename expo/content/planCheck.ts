/**
 * The identifier check of a plan's own words (D-07): the plan form before it is kept, the plan note before it is copied
 * and the message to the attending before it is shown or leaves. It reads what utils/deidentify.ts reads, and also "John
 * Smith", "Smith 62M", a room and, where the case keeps an age band, the exact age. No I/O.
 */
import { boardPatientNames, sexedAges } from "./acgme/board";
import { mayBeSurname } from "./acgme/laterNames";
import { ageOf } from "./acgme/maskNames";
import { ageBandFromMonths } from "./acgme/migrate";
import { describeFindings, type Finding, findIdentifiers, type IdentifierType, isReading } from "../utils/deidentify";

/** What the check took out, one for each. */
export type Taken = { type: IdentifierType | "ROOM" | "AGE" };

/** "1 name, the room", for the resident. */
export function describeTaken(taken: readonly Taken[]): string {
  const has = (type: Taken["type"]) => taken.some((t) => t.type === type);
  const found = taken.filter((t): t is Pick<Finding, "type"> => t.type !== "ROOM" && t.type !== "AGE");
  return [describeFindings(found), has("ROOM") && "the room", has("AGE") && "the exact age"].filter(Boolean).join(", ");
}

/** What stands between a room's word and its number: "ICU 4", "ICU-4", "PACU #4", "ICU no. 12". */
const JOINS = String.raw`\s*(?:[#-]|(?:number|no\.?)(?=\s*\d))?\s*`;
/** With the word before it, so "in OR 7" does not leave "in". */
const ROOM = new RegExp(
  String.raw`(?:\b(?:in|at|for)\s+)?(?:\b(?:(?:[Oo]perating )?[Rr]oom|ROOM|OR|[Rr][Mm]\.?|[Ss]uite|SUITE|[Bb]ed|BED|[Bb]ay|BAY|[A-Z]{0,2}ICU|PACU|L&D|LDR|[Tt]heat(?:re|er)|[Cc]ath lab)|(?<=\bin )(?:or|IR))${JOINS}\d{1,4}(?:[A-Za-z]|[-/][\dA-Za-z]{1,3})?\b`,
  "g",
);
/** What makes the number after "OR" or "room" no room: "OR 2 units", "OR 1.5 mg", "OR 1:1", "bed 30 degrees", "room 72 F". */
const AMOUNT =
  /^(?:\d+[.:]\d|\d{1,3},\d{3}\b|\d+(?:\s*(?:[-–/]|to|or)\s*\d+)?\s*(?:%|°|(?:degrees?|deg|mg|mcg|g|kg|m[lL]|cc|mEq|units?|mm|cm|[Ff]r|gauge|hours?|hrs?|h|min(?:s|utes?)?|days?|nights?|weeks?|wks?|P?IVs?|doses?|amps?|puffs?|tabs?)\b)|(?:1[5-9]|2\d|30)\s?C\b|(?:6\d|7\d|8[0-5])\s?F\b)/;
/** "PACU 2 L NC" and "ICU 2d", but not "OR 7 L knee". */
const STAY = /^\d+(?:\s*[-–]\s*\d+)?(?:\s*d\b|\s+L\b(?=\s*(?:$|[,;.]))|\s*L\b(?=\s*(?:NC|O2|FM|NRB|nasal|via|by|face|mask)\b))/;
/** "18G OR 20G", "1 L OR 2 L", "1 g PO OR 650 PR", "MAC 3 OR 4": the OR stands between two amounts of a kind. "Versed 2 mg OR 7" names a room. */
const TWO_DOSES = /^(?:\d\s*G \d+\s*G|\d\s*m?L \d+\s*L|(?:PO|PR|IV|IM|SL) \d+\s*(?:PO|PR|IV|IM|SL))\b/;
const DOSE_BEFORE = /(?:\d\s*(?:G|m?L)|(?<=\d\s*(?:g|mg|mcg|units?)?\s+)(?:PO|PR|IV|IM|SL))\s*$/;
const SIZE_BEFORE = /\b(?:MAC|Mac|Miller|LMA|ETT|DLT)\s+(\d+)(?:\.5)?\s*$/;
const between = (left: string, from: string) =>
  TWO_DOSES.test(`${DOSE_BEFORE.exec(left)?.[0].trim()} ${from}`) || Math.abs(parseInt(from, 10) - Number(SIZE_BEFORE.exec(left)?.[1])) <= 2;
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
    return AMOUNT.test(from) || (/^OR\s+\d/.test(m) && between(left, from)) || (/(?:ICU|PACU)\s+\d/.test(m) && STAY.test(from)) || (/^bed/i.test(m) && (BED_BEFORE.test(left) || BED_TURN.test(from)));
  });
  let text = band ? withoutAge(placeless, band) : placeless;
  const label = /^[^:]+:/.exec(line)?.[0];
  const [room, age] = [placeless !== line, text !== placeless];
  // A line that lost nothing stays as typed; a label left alone goes too.
  if (text !== line && text.trim() === label) text = "";
  else if (room || age) text = text.replace(/ {2,}/g, " ").replace(/(?: *,)+(?= *,)/g, "").replace(/ +([,;.?])/g, "$1").replace(/:[,;]+/g, ":").replace(/^[\s,;:.]+|[\s,;:]+$/g, "");
  return { text, room, age };
}

const escaped = (words: string) => words.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const WORD = /\p{L}[\p{L}'’-]*/gu;
/** S-741: "Precedex, Toradol" reads as "Last, First", but Gas knows both words and neither is anyone's name. */
const twoThings = (found: string) => /^[^,]+,[^,]+$/.test(found) && !(found.match(WORD) ?? []).some(mayBeSurname);

/** "Anxious patient" and the next line's "Ketamine": a word Gas knows is no name there. */
const nextLine = (found: string) => /^\p{L}+\s*\n/u.test(found) && !(found.split("\n").slice(1).join(" ").match(WORD) ?? []).some(mayBeSurname);

/** What follows "Propofol, " or "Prone, " and is no patient: a blade with its size, a table, a frame. */
const EQUIPMENT =
  /^(?:Miller\s+[0-4](?:\.5)?(?![\d.:/]|\s?-?\s?(?:[MF]|y|y\/?o|y(?:ea)?rs?|mos?|months?|w|wks?|weeks?|d|days?|kg|lbs?|[ap]m)\b)|Mayfield\s+(?:pins|tongs|head)|Swan\s+catheter|Hudson\s+mask|\p{L}+\s+(?:(?:spine|spinal)\s+)?(?:table|frame|stirrups|chair|bag|bench)\b(?!\s*#?\d))/iu;
/** `after`: the line from the end of what was found; `before`: to its start, for "Prone, " that is no part of the name (S-427). */
const ofTheRoom = (found: string, after: string, before: string) => {
  const [first, second, ...more] = ((found.includes(",") ? "" : (/\p{L}+,\s*$/u.exec(before)?.[0] ?? "")) + found).split(/,\s*/);
  return !!second && !more.length && !(first.match(WORD) ?? []).some(mayBeSurname) && EQUIPMENT.test(second + after);
};

const INITIAL_BETWEEN = /^,?\s+\p{L}\.?,?\s+$/u;

/** The text with each identifier as its tag, as deidentify gives it, but for such words. */
function tagged(text: string, staff: string[]): { clean: string; findings: Finding[] } {
  const findings = findIdentifiers(text, staff).filter((f) => f.type !== "NAME" || !(twoThings(f.text) || nextLine(f.text)));
  const clean = findings.reduceRight((t, f) => `${t.slice(0, f.start)}[${f.type}]${t.slice(f.end)}`, text);
  return { clean, findings };
}

/** `text` without its identifiers, and what was taken. `band`: the case's age band, or "" to leave an age of 89 or less. */
export function cleanText(text: string, staff: string[], band = ""): { text: string; taken: Taken[] } {
  const taken: Taken[] = [];
  const lines = text.split("\n").flatMap((line) => {
    // The board's reader knows "John Smith" and "Smith 62M", which the check below leaves. It reads the line first: the
    // age or the room beside a name is what tells it.
    // The check itself reads the line too, as it stands: "Meek is a 45 yo" tells the name only while the age is there.
    const names = new Set([...boardPatientNames(line, staff), ...findIdentifiers(line, staff).filter((f) => f.type === "NAME").map((f) => f.text)]);
    const spans = [...names].flatMap((name): [number, number][] => {
      // "Obstruction is commoner under 2 years": the board's reader takes small letters before an age for a name.
      if (twoThings(name) || /^(?:is|are|was|were) \p{Ll}/u.test(name)) return [];
      // Whole words where it stands as one: "Cho" is not part of "Chole", but it is in "62MCho".
      const whole = new RegExp(`(?<!\\p{L})${escaped(name)}(?!\\p{L})`, "gu");
      return [...line.matchAll(line.search(whole) < 0 ? new RegExp(escaped(name), "gu") : whole)]
        .map((m): [number, number] => [m.index, m.index + m[0].length])
        .filter(([start, end]) => !ofTheRoom(line.slice(start, end), line.slice(end), line.slice(0, start)));
    });
    // By place: "Patient: John" and "John K Kaur" overlap and are one name, and so are two with only an initial between them.
    const joined: [number, number][] = [];
    for (const [start, end] of spans.sort((a, b) => a[0] - b[0])) {
      const last = joined.at(-1);
      if (last && (start <= last[1] || INITIAL_BETWEEN.test(line.slice(last[1], start)))) last[1] = Math.max(last[1], end);
      else joined.push([start, end]);
    }
    const named = joined.reduceRight((t, [start, end]) => `${t.slice(0, start)}[NAME]${t.slice(end)}`, line);
    for (let n = joined.length; n; n--) taken.push({ type: "NAME" });
    const r = withoutPlace(named, band);
    if (r.room) taken.push({ type: "ROOM" });
    if (r.age) taken.push({ type: "AGE" });
    // "92 y" with no other word of age beside it, which the check below leaves.
    const age = band ? null : ageOf(r.text);
    const at = age ? r.text.indexOf(age.text) : -1;
    if (age && age.months >= 90 * 12 && !isReading(r.text, at, at + age.text.trimEnd().length)) {
      taken.push({ type: "AGE>89" });
      r.text = r.text.replace(age.text, "[AGE>89]");
    }
    return r.text || !(r.room || r.age) ? [r.text] : [];
  });
  const first = tagged(lines.join("\n"), staff);
  // Twice: "Boston [DATE]" reads as a town and its ZIP, which the next tap would find.
  const { clean, findings } = first.findings.length ? tagged(first.clean, staff) : first;
  return { text: clean.trim(), taken: [...taken, ...first.findings, ...findings] };
}

/**
 * The whole message through the check, as the last step before it is shown and again before it is copied or shared.
 * `taken` says what went, for the resident.
 */
export function cleanMessage(text: string, band: string, staff: string[]): { text: string; taken: string } {
  const r = cleanText(text, staff, band);
  return { text: r.text, taken: describeTaken(r.taken) };
}

/** The first of the letters (of Unicode's private area, not deidentify's own \uE000) that stand for the plan's words, one
 * for each word, while an edited plan note is checked: what the check takes out moves no other word. */
const OWN = 0xe100;

/** S-761: words that tell a name beside them ("12 to <65 years, Smith") are read as they stand. */
const CLUE = /(?<!\p{L})(?:patient|pt|years?|months?|yrs?|mos?|yo|(?:fe)?male|(?:wo)?man)(?!\p{L})|^ASA \d/iu;

/**
 * S-702: an edited plan note through the same check before it is copied. The words of the note Gas built stay: they were
 * checked one by one (cleanPlan), and in a list "Compazine, Zofran" reads as "Last, First". An age stays too, as in the
 * case notes.
 */
export function cleanNote(text: string, built: string, staff: string[]): { text: string; taken: string } {
  const own = built
    .split(/\n|: |; |, | \+ /)
    .filter((w) => /\p{L}{2}/u.test(w) && !CLUE.test(w))
    .sort((a, b) => b.length - a.length);
  if (!own.length) return cleanMessage(text, "", staff);
  // Not before a number: "ICU 4" is a room.
  const hidden = text.replace(new RegExp(`(?<![\\p{L}\\d])(?:${own.map(escaped).join("|")})(?![\\p{L}\\d]|${JOINS}\\d)`, "gu"), (w) =>
    String.fromCharCode(OWN + own.indexOf(w)),
  );
  const r = cleanMessage(hidden, "", staff);
  return { text: r.text.replace(/[\uE100-\uF8FF]/g, (m) => own[m.charCodeAt(0) - OWN] ?? m), taken: r.taken };
}
