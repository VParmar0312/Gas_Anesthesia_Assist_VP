/**
 * S-626, S-631, S-670: whom a saved attending's surname on a typed line means. The line is read once, as cells: what each
 * person's cell, its neighbours or its column heading say of the person, then who the attending is. Every reader of a line
 * asks here, so no two of them can take one name for two people.
 */
import { baseLetters, DEGREE_AFTER, EPONYM, type Finding, findIdentifiers, isAged, isKnown, patientBefore, plainLetters, STAFF_DUTY, staffName, WORD_SURNAME } from "../../utils/deidentify";
import { everydayWords } from "../../utils/everydayWords";
import { gasWords } from "../../utils/gasWords";
import { givenNames, surnameWords } from "../../utils/givenNames";
import { keepLast } from "../../utils/keepLast";
import { isClinical } from "../../utils/clinicalWords";
import { isProcedureWord } from "../../utils/procedureWords";
import { commonName, mayBeName, OF_A_THING, takesLetter, unlisted } from "./laterNames";

/** Surnames that are words on an OR line and in none of Gas's lists: "ICG green angiography", "visual fields", "Black male". */
const ALSO_WORD = /^(?:black|brown|gr[ae]y|green|rose|hill|fields|banks|grant|marks|graves|swan|lance|waters)$/i;
const bare = baseLetters;
/** A name as whole words, not inside a longer or a hyphenated one. */
const whole = (name: string) =>
  new RegExp(`(?<![\\p{L}\\p{N}]|\\p{L}[’-])${bare(name).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:’s)?(?![\\p{L}\\p{N}]|[’-]\\p{L})`, "giu");

/** What the word before a person says of them. Whoever stands beside the patient, or works on another team, is no attending. */
const ATTENDING = String.raw`dr|doctor|attg|attn|att|attending|staff|anes|anesth\w*|anaesth\w*|supervis\w*|md|with|w\/`;
const CREW = String.raw`surgeons?|surg|crna|srna|caa|aa|residents?|fellow|nurse|rn|np|pa|scrub|circulator|student|intern|tech|consult\w*|assist\w*|pcp|hospitalist|(?!ana?esth)\p{L}+ologists?`;
/** S-705: another service, only with a colon after it: "Cardiology: Dr. Walsh", not "0730 Urology Dr. Walsh". */
const SERVICE = String.raw`(?!ana?esth)\p{L}+ology|cards?|pulm|ent|gi|ep|ir|icu|renal|neuro|onc|surgery|primary(?: care)?`;
/** S-705: a doctor of another day or another place: "Previous attending Dr. Walsh", "Referred by Dr. Walsh", "follows with". */
const ELSEWHERE = String.raw`previous|prior|former|outside|outgoing|referring|per|sees|follow(?:s|ed)?(?:[ -]?up)?|f\/u|(?:referred|seen|followed|cleared|evaluated|recommended|requested|ordered)\s+by`;
const TEAM = `${CREW}|(?:${SERVICE})(?=\\s*:)|${ELSEWHERE}`;
const PATIENT =
  "patients?|pt|name|(?:mother|father|mom|dad|parents?|guardian|wife|husband|spouse|partner|son|daughter|sister|brother|sibling|family|baby)(?: of)?|contact|mr|mrs|ms|miss|mx|" +
  "mrn|dob|fin|csn|ssn|acct|account";
/** S-705: the same said after the name: "Kim (surgeon)", "Dr. Walsh, surgeon", "Dr. Walsh is her cardiologist". A service only
 * in brackets: "Marsh, GI | EGD" is this case's. */
const TEAM_AFTER = new RegExp(`^\\s*(?:\\(\\s*(?:${CREW}|${SERVICE})|(?:[,–—-]\\s*|is\\s+)(?:(?:the|her|his|their)\\s+)?(?:${CREW}))(?=\\s*(?:[),.;|\\t\\n]|$))`, "iu");
/** The service alone, before a name or in brackets after it, or "Lee, consult". */
const SERVICE_BEFORE = new RegExp(`(?<!\\p{L})(?:${SERVICE})\\s*:\\W*$`, "iu");
const SERVICE_AFTER = new RegExp(`^(?:\\s*\\(\\s*(?:${SERVICE})\\s*\\)|,\\s*consult(?!\\p{L}))`, "iu");
const CREW_BEFORE = new RegExp(`(?<!\\p{L})(?:${CREW})\\W*$`, "iu");
const DOCTOR_BEFORE = /(?<!\p{L})(?:dr|doctor|prof|attg|attn|att|attending|staff)\W*$/iu;
/** S-705: who saw the patient or planned the case may be its attending, so the resident is asked: "plan per Dr. Lee". */
const SEEN_BY = String.raw`(?<!\p{L})(?:per|(?:seen|cleared|evaluated|recommended|requested|ordered)\s+by)\s+(?:the\s+)?`;
const MAY_BE_HIS = new RegExp(`${SEEN_BY}(?:(?:attending|staff|dr|doctor)\\W+)*$`, "iu");
const SEEN_BY_DOCTOR = new RegExp(`${SEEN_BY}(?:(?:attending|staff|dr|doctor)(?!\\p{L})\\W*)+(?:\\p{L}{2}|\\[NAME)`, "iu");
const LABEL = new RegExp(`(?<![\\p{L}\\p{N}’-])(?:(${PATIENT})|(${TEAM})|(${ATTENDING}))(?:(?<=\\/)|(?![\\p{L}\\p{N}]))([\\s.:=,/()–—-]*)$`, "iu");
/** A cell that is a label by itself, and says it of the next one: "Emergency contact | LEE, SUSAN". */
const LABEL_CELL = new RegExp(`^(?:(?:${PATIENT}|${TEAM}|${ATTENDING}|emergency|legal|next of kin)(?!\\p{L})[\\s.:=/-]*)+$`, "iu");
const FOR = /(?<![\p{L}\p{N}’-])(?:for|on|of|re|about):?\s+$/iu;
type Role = "patient" | "team" | "attending";
/** The labels right before a person, read back to the first word that is none: "Surgeon: Dr. Lee" is the surgeon. */
function roleBefore(cell: string, after: string, whole: boolean): Role | undefined {
  let role: Role | undefined;
  let sure = false;
  for (let rest = cell.slice(-60); ; ) {
    const m = LABEL.exec(rest);
    if (!m) return role;
    // "pt with Dr. Lee": the patient is with him. "pt w/ Lee 45F" may be the patient.
    if (/^(?:pt|patient|name)$/i.test(m[1] ?? "") && /^(?:with|w\/)\s*(?:dr|doctor)\b/i.test(cell.slice(-60).slice(m.index + m[0].length))) return role;
    if (/^(?:pt|patient)$/i.test(m[1] ?? "")) return patientBefore(rest, after) || (role && !/\bwith\s+(?:the\s+)?\w+\W*$/i.test(rest)) ? "patient" : role;
    // "consent by mom, Lee to start".
    if (m[1]) return role || whole || !m[4].includes(",") ? "patient" : undefined;
    // "Kim, surgeon. Attending: Lee": those are two people.
    if (m[2] && sure && (/[),]/.test(m[4]) || (m[4][0] === "." && m[2].length > 4))) return role;
    if (m[2]) role = "team";
    role ??= "attending";
    sure ||= rank(rest) === 0;
    rest = rest.slice(0, m.index);
  }
}
/** S-705: whether a name with a title, saved or not, is on another team or beside the patient. */
export const notThisAttending = (before: string, after: string): boolean => /team|patient/.test(roleBefore(`${before} Dr. `, "", true) ?? "") || (TEAM_AFTER.test(after) && rank(before) !== 0);
/** "Attending" is surer than "Dr.", and that than "with". */
const rank = (cell: string) => (/(?<!\p{L})(?:att|attg|attn|attending|staff|an(?:a?)es\w*|supervis\w*(?:\s+by)?)\W*(?:dr\W*)?$/iu.test(cell) ? 0 : /(?:\bwith|w\/)\s*$/i.test(cell) ? 2 : 1);
const headingRole = (cell: string): Role | undefined =>
  new RegExp(`(?<!\\p{L})(?:${CREW})(?!\\p{L})`, "iu").test(cell) ? "team"
  : /\b(?:patient|pt|name|mrn)\b/i.test(cell) ? "patient"
  : /\b(?:attendings?|att|staff|anes|anesth\w*|anaesth\w*|supervis\w*)\b/i.test(cell) ? "attending"
  : undefined;

/** Where one cell ends: a column mark; on a line with none, a spaced slash or dash or a semicolon too. */
const MARK = /\s*[|·\t]\s*| {2,}/g;
const SOFT_MARK = /\s*[|·\t;]\s*| {2,}|\s+[/–—-]\s+/g;
type Cell = { start: number; end: number; text: string };
function cellsOf(line: string, mark: RegExp): Cell[] {
  const cells: Cell[] = [];
  let start = 0;
  for (const m of [...line.matchAll(mark), { index: line.length, 0: "" }]) {
    cells.push({ start, end: m.index, text: line.slice(start, m.index) });
    start = m.index + m[0].length;
  }
  return cells;
}

/** S-707: the column of `heading` that stands over `start`, where the line has as many cells. A row with slashes has slashes too. */
function columnOf(line: string, heading: string, start: number): string | undefined {
  const mark = cellsOf(heading, MARK).length > 2 ? MARK : SOFT_MARK;
  const [columns, cells] = [cellsOf(heading, mark), cellsOf(line, mark)];
  return columns.length > 2 && columns.length === cells.length ? columns[cells.findLastIndex((c) => c.start <= start)].text : undefined;
}
/** S-707: a row of column names: three short cells or more with no number, one that says who stands under it and one that
 * every board has. */
const BOARD_COLUMN = /^\W*(?:(?:start )?time|start|room|or|age|sex|asa|mrn|dob|case|procedures?|proc|operation|surgery)\W*$/i;
function isColumns(line: string): boolean {
  if (/[\d[]/.test(line)) return false;
  const cells = cellsOf(line, SOFT_MARK).map((c) => c.text);
  return cells.length > 2 && cells.some((c) => BOARD_COLUMN.test(c)) && cells.some(headingRole) && cells.every((c) => c.split(/\s+/).length < 4 && (headingRole(c) || !isPersonCell(c)));
}

/** The patient's age and sex or a record number, with the class and weight after it: whoever stands beside one is the patient. */
const FACT =
  /(?<![\w./-])(?:\d{1,3}\s*-?\s*(?:y\.?\s?o\.?|y\/o|years?|yrs?|y|mos?|months?|wks?|weeks?|days?|d)(?:[\s-]*old)?(?:\s*(?:[MF]|male|female))?(?![\p{L}\d])|\d{1,3}\s*[|,]?\s*(?:[MF]|male|female)(?![\p{L}\d&/])|(?:mrn|dob|fin|csn|ssn|acct|account)\b[\s:#]*[\d/-]+|\d{6,}(?!\d))|\[(?:ID|DATE|AGE>89)\]/giu;
const NUMBER = /^(?:mrn|dob|fin|csn|ssn|acct|account|\d{6}|\[(?:ID|DATE))/i;
const GOES_ON = /^(?:[\s|·,;:/()–—-]*(?:asa\s*(?:class\s*)?(?:[1-6]|iv|vi?|i{1,3})\s*e?(?![\p{L}\d])|\d{2,3}(?:\.\d)?\s*(?:kg|lbs?|cm)(?!\p{L})|(?:[MF]|male|female)(?!\p{L})))+/iu;
const NOTHING = /^[\s|·,;:/()–—-]*$/;
/** Nothing stands before, but a room and a time. */
const OPENS = /^(?:[\s|·,;:/–—-]*(?:(?:or|rm|room|suite)\s*(?:#\s*)?\d+|\d{1,2}:?\d\d)(?![\p{L}\d]))*[\s|·,;:/–—-]*$/iu;

/** Operations and diseases Gas lists by a surname alone that is hardly a first name, and a first name that is the first word of
 * an operation: "LEE, RUSSELL TRACTION". */
const OPERATION =
  /^(?:(?:conn|graves|norwood)(?![\p{L}’-])|\p{L}+\s+(?:traction|osteotomy|bunionectomy|procedure|operation|repair|patch|shunt|flap|fracture|approach|table|frame)(?!\p{L}))/iu;
/** "Min-Jun": a first name whose halves are short forms Gas knows (minute, June). */
const TWO_SYLLABLES = /^(?:min|jun|sun|won|sung|young)-(?:min|jun|sun|won|sung|young|ho|hee|ji|ah|woo|seo|soo|su|jae|hyun)$/i;
/** A word that may be a part of a person's name: a listed first name, or in none of Gas's lists. Not "Pre-op", "Re-do". */
const nameWord = (w: string) =>
  w.length > 2 &&
  !/^(?:pre|post|re|co|hi|non|mid|sub)-/i.test(w) &&
  (givenNames.has(w.toLowerCase()) || TWO_SYLLABLES.test(w) || (!isKnown(w) && unlisted(w)));
const ofCase = (w: string) => isClinical(w) || isProcedureWord(w);
/** The same, or a surname that is a word too and none of the case's: "Smith", "Holt-Reyes". */
const surnameLike = (w: string) =>
  nameWord(w) || w.split("-").every((x) => nameWord(x) || (!ofCase(x) && (surnameWords.has(x.toLowerCase()) || WORD_SURNAME.has(x.toLowerCase()))));
/** A cell or the end of a text that is a person with no saved surname, or was one: "SMITH, JOHN", "Novak", "[NAME]". */
const ENDS_IN_PERSON = /(?:(\p{L}[\p{L}’-]+)(,\s*|\s+))?(\p{L}[\p{L}’-]+)(?:\s+\p{Lu}\.?)?[\s|·,;:(–—-]*$/u;
const endsInPerson = (text: string): boolean => {
  if (/\[NAME\][\s|·,;:(–—-]*$/.test(text)) return true;
  const [, first, , last] = ENDS_IN_PERSON.exec(text) ?? [];
  return !!last && (nameWord(last) ? !first || nameWord(first) || /^\p{Lu}/u.test(last) : !!first && nameWord(first) && surnameWords.has(last.toLowerCase()));
};
const isPersonCell = (text: string): boolean => {
  const words = text.match(/\p{L}[\p{L}’-]*/gu) ?? [];
  return /^\s*\[NAME\]\s*$/.test(text) || (words.length > 0 && words.length < 4 && !/\d/.test(text) && /^\s*\p{Lu}/u.test(text) && words.every((w) => w.length < 2 || nameWord(w) || surnameWords.has(w.toLowerCase())) && words.some(nameWord));
};

/** One person with a saved surname. `start`, `end`: the surname; `from`, `to`: with the first name beside it, which ends at
 * `first` or begins at `last`. */
export type Person = { i: number; start: number; end: number; from: number; to: number; first: number; last: number; is: "attending" | "kept" | "gone" };
/** `asked`: the line names an attending who is none of the saved ones or could be two of them, so the resident is asked. */
export type Reading = { people: Person[]; attending?: Person; asked: boolean };
type Found = Person & { role?: Role; rank: number; own: boolean };

const plainName = (name: string) => staffName(name).replace(/(?:,\s*(?:m\.?d|d\.?o|mbbs|frca|facs)|\s+(?:m\.d|d\.o|md|mbbs|frca|facs))\.?(?!\p{L}).*$/u, "").trim();
/** Somebody whose name is none of the saved ones, and may not stay. */
const stranger = (start: number, end: number): Person => ({ i: -1, start, end, from: start, to: end, first: start, last: end, is: "gone" });
/** S-708: "tanaka, g", "holt-reyes ross", "walsh, yevgenia j": a surname with an initial or a first name that fill a cell, in small
 * letters too. */
const CELL_NAME = /^\s*(\p{L}[\p{L}’-]+)(,\s*|\s+(?:\p{L}\.?\s+)?)(\p{L}[\p{L}’-]*)\.?(?:\s+\p{L}\.?)?\s*$/u;
function patientsCell(text: string): boolean {
  const [, a, gap, b] = CELL_NAME.exec(text) ?? [];
  if (!a || OF_A_THING.test(text.slice(text.indexOf(a) + a.length))) return false;
  // S-779: "lindqvist m" too, where the first word is nobody's in Gas's lists: "hip r" is a side.
  if (b.length < 2) return gap.includes(",") ? surnameLike(a) : (nameWord(a) || commonName(a)) && !takesLetter(a);
  return surnameLike(a) && surnameLike(b) && [a, b].some((w) => givenNames.has(w.toLowerCase())) && [a, b].some(nameWord);
}
const PATIENT_COLUMN = /^\W*(?:(?:patient|pt)(?:['’]?s)?(?:\s+name)?|name|last,?\s+first)\W*$/i;
/** S-479: "Okafor" of the saved "Ada Okafor" or "Okafor, Ada MD". Not of two people saved as one. */
const surnameOf = (name: string) => {
  const plain = plainName(name);
  return /[/&(+]/.test(plain) ? "" : plain.includes(",") ? plain.split(",")[0].trim() : (plain.split(/\s+/).at(-1) ?? "");
};
const firstOf = (name: string) => plainName(name).replace(/^[^,]+,\s*/, "").split(/\s+/)[0].toLowerCase();

const memo = new Map<string, { whole: RegExp; surname: RegExp | null }>();
/** What to look for on a line for one saved name; made once for each. */
function wanted(name: string) {
  let w = memo.get(name);
  if (!w) {
    if (memo.size > 500) memo.clear();
    const surname = surnameOf(name);
    memo.set(name, (w = { whole: whole(name), surname: surname.length > 1 && surname !== bare(name).toLowerCase() ? whole(surname) : null }));
  }
  return w;
}

/** S-599, S-629: the last word of a diagnosis Gas lists nowhere ("Fetal Demise 24w3d", "Von Willebrand 38w"): no name either,
 * and the surname after it is the patient's ("CEREBRAL PALSY LEE 9F"). */
export const DIAGNOSIS_END = /\b(?:demise|von willebrand|factor (?:v|5|five) leiden|palsy|syndrome|disease|trait|sequence|rods|nuchal cord|pre[- ]e|long qt|guillain[- ]barr[eé]|parkinson[- ]white|marie[- ]tooth)(?:['’]s)?$/i;
const AGE_NEXT = new RegExp(`^(?:\\s+\\p{L}\\.?(?!\\p{L}))?[\\s,|/;–—-]*(?:${FACT.source})`, "iu");
const AGE_BEFORE = new RegExp(`(?:${FACT.source})[\\s,|/;–—-]*$`, "iu");
const SUFFIX = /^,?\s+(?:jr|sr|i{2,3})\.?(?=[\s,|;/]|$)/i;

/** "tka / staffing okafor": what the attending does, not his first name. */
const STAFFED = /^(?:staff\w*|attending\w*|cover(?:ed|ing|s)?|supervis\w*|precept\w*|pair(?:ed|ing)|faculty|mda|md|do|crna|srna|caa|docs?|profs?|professor|oncall|pager|locums?|float|backup)$/i;
/** The letters before and after a surname that are the same person's: "Bruce Lee", "LEE JR, BRUCE J.", "Ross, D |". `other`:
 * the saved word may be the first name of somebody else ("HOLLIS, KIM", "Kim Smith 41F"), so he is not the attending. */
function firstName(line: string, start: number, end: number, cell: string, saved: (w: string) => boolean): [back: number, on: number, other?: boolean] {
  const suffix = SUFFIX.exec(line.slice(end))?.[0].length ?? 0;
  const after = line.slice(end + suffix);
  const ends = (text: string) => /^\s*(?:$|[|·\t\n;])|^ {2}|^\s+[/–—-]\s/.test(text) || new RegExp(`^[\\s,]*(?:${FACT.source})`, "iu").test(text);
  // Nothing of the case stands between the person and the start of the cell, a label, "for", or the age.
  const bound = (text: string) => NOTHING.test(text) || /(?:;|\s[/–—-])\s+$/.test(text) || OPENS.test(text) || FOR.test(text) || /\[[A-Z>0-9]+\]\W*$/.test(text) || AGE_BEFORE.test(text);
  const starts = LABEL.test(cell) || bound(cell);
  // "Mark" and "May" are words too, so with one of those the name has to end its cell.
  const given = (w: string, ended: boolean) => givenNames.has(w.toLowerCase()) && (ended || !isKnown(w)) && !saved(w);
  // Two words that fill their cell or stand beside the age are one person, whichever of them is saved.
  const person = (w: string) => !saved(w) && !LABEL.test(w) && !STAFFED.test(w) && surnameLike(w);
  // Both are written alike: "Lee Xiuying", "LEE XIUYING", not "Lee lapchole", "Lee ESWL".
  const written = (w: string) => (/^\p{Ll}/u.test(w) ? 0 : /\p{Ll}/u.test(w) ? 1 : 2);
  const beside = (w: string, from: string, to: string) =>
    (person(w) && ((bound(from) && (ends(to) || /^,/.test(to))) || AGE_BEFORE.test(from) || (AGE_NEXT.test(to) && /^\p{Lu}/u.test(w)))) ||
    (w.length > 3 && bound(from) && AGE_NEXT.test(to) && !saved(w) && !LABEL.test(w) && !ofCase(w));
  const [listed, surname] = /(?<![\p{L}\p{N}’-])(\p{L}[\p{L}’-]+),\s*$/u.exec(cell) ?? [];
  if (listed && person(surname) && (bound(cell.slice(0, -listed.length).replace(LABEL, "")) || AGE_NEXT.test(after))) return [listed.length, suffix, true];
  // "Dr. [NAME] Kim" was "Dr. Karl Kim".
  const [tag] = /\[NAME\]\s+$/.exec(cell) ?? [];
  if (tag && LABEL.test(cell.slice(0, -tag.length))) return [tag.length, suffix];
  const [led, first] = /(?<![\p{L}\p{N}’-])(\p{L}[\p{L}’-]+)\s+(?:\p{L}\.?\s+)?$/u.exec(cell) ?? [];
  const named = cell.slice(0, cell.length - (led?.length ?? 0));
  const from = named.slice(0, -80) + named.slice(-80).replace(LABEL, "");
  // "Dr. Xiuying Lee": after a title any name is his first name.
  const titled = roleBefore(named, "", true) === "attending" && rank(named) < 2;
  // S-780: "/ xiuying okafor /": two words that fill their cell, the first in none of Gas's lists.
  if (led && led.trim() === first && first.length > 3 && !NOTHING.test(line.slice(0, start - led.length)) && (NOTHING.test(named) || OPENS.test(named) || /\s[/–—-]\s+$/.test(named)) && ends(after) && mayBeName(first) && !everydayWords.has(first.toLowerCase()) && !gasWords.has(first.toLowerCase()) && !STAFFED.test(first) && !ofCase(first) && !saved(first) && !LABEL.test(first)) return [led.length, suffix];
  if (led && (given(first, titled || (ends(after) && bound(from))) || (titled && led.trim() === first && person(first) && !after.startsWith(",")))) return [led.length, suffix];
  // Not "POA LEE, GRACE".
  const listing = nameWord(/^, *(\p{L}[\p{L}’-]+)/u.exec(after)?.[1] ?? "");
  if (led && !listing && beside(first, from, after)) return [led.length, suffix, true];
  const [initials] = /(?<![\p{L}\p{N}’.-])(?:\p{Lu}\.\s*){1,2}$/u.exec(cell) ?? [];
  if (initials && !NOTHING.test(initials)) return [initials.length, suffix];
  // "Ross, D | TKA", "Marsh H |", "marsh, m / 45f".
  const [initial] = /^(?:,\s*\p{L}|\s+\p{Lu})\.?(?![\p{L}\p{N}’.&/-])/u.exec(after) ?? [];
  // "with Lee, a 45F" is no initial, and "Lee, a 45F" is the patient.
  const article = /^,\s+a$/.test(initial ?? "") && /^\s+\d/.test(after.slice(initial?.length)) && roleBefore(cell, "", true) === "attending";
  if (initial && !article && starts && ends(after.slice(initial.length))) return [0, suffix + initial.length];
  const [all, comma, next] = /^(?:(,) *| )(\p{L}[\p{L}’-]+)/u.exec(after) ?? [];
  if (!all) return [0, suffix];
  const words = after.slice(all.length - next.length);
  const rest = after.slice(all.length);
  if (EPONYM.test(words) || OPERATION.test(words)) return [0, suffix];
  // "Marsh, Lewis, Grace |": the attending, then the patient.
  const third = comma && /^,\s*(\p{L}[\p{L}’-]+)/u.exec(rest);
  if (third && given(third[1], ends(rest.slice(third[0].length)))) return [0, suffix];
  const ended = ends(rest) || DEGREE_AFTER.test(rest);
  const theirs = comma ? given(next, ended) || (ended && starts && !/^\p{L}-/u.test(next) && nameWord(next) && !saved(next)) : (ended || /^,/.test(rest)) && starts && given(next, true);
  // Last on the line too: "lap chole GETA lee yevgenia".
  const alike = comma || givenNames.has(next.toLowerCase()) || written(next) === written(line.slice(start, end));
  const other = !theirs && ((alike && beside(next, cell.replace(LABEL, ""), rest) && (!comma || AGE_NEXT.test(rest))) || (nameWord(next) && !saved(next) && !rest.trim()));
  if (!theirs && !other) return [0, suffix];
  const middle = /^\s+\p{Lu}\.?(?![\p{L}\p{N}’&/-])/u.exec(rest)?.[0] ?? "";
  return [0, suffix + all.length + (middle && (ends(rest.slice(middle.length)) || middle.endsWith(".")) ? middle.length : 0), other];
}

/** Whether a saved name with no first name and no title stands for a person here: one that is a word too ("Stone", "Long")
 * needs "with", a capital at the end of its cell, or a cell of its own: "kidney stone removal", but "TKA | BURNS | spinal". */
function standsAlone(line: string, start: number, end: number, name: string): boolean {
  const [before, typed, after] = [line.slice(0, start), line.slice(start, end), line.slice(end)];
  // "Miller 2", "Graves disease", "Hill-Sachs".
  if (EPONYM.test(line.slice(start, start + 40))) return false;
  if (!isKnown(name) && !ALSO_WORD.test(name)) return true;
  // "with Long GETA", not "with stone extraction", "with NG tube", "With Long Stem".
  if (/(?:\bwith|w\/)\s*$/i.test(before)) return /^\p{Lu}\p{Ll}/u.test(typed) ? !/^\s+\p{L}*\p{Ll}/u.test(after) : !/^\p{Lu}/u.test(typed) && !after.trim();
  // A cell of its own: a board in capitals, or one pasted with tabs or double spaces.
  if (/^\p{Lu}/u.test(typed) && typed.length > 2 && /(?:[|\t·]\s*| {2,})$/.test(before) && /^\s*(?:$|[|·])|^ *\t| {2,}/.test(after.slice(0, 1 + after.search(/\S|$/)))) return true;
  // First on the line it needs a column mark after it: "White | CABG", not "Burns, 30% TBSA".
  return /^\p{Lu}\p{Ll}/u.test(typed) && (before.trim() ? /[^\s\p{L}\p{N}]\s*$/u.test(before) && /^\s*(?:$|[^\s\p{L}])/u.test(after) : /^\s*[|/\t·]/u.test(after));
}

/** Every person on the line with a saved surname, and what is said of each. */
function findPeople(line: string, staff: string[], heading: string): { found: Found[]; asked: boolean; cells: Cell[] } {
  // The first name of one attending may be a patient's: "PRIYA MARSH", with Marsh and Priya Raman saved.
  const words = new Set(staff.flatMap((s) => (surnameOf(s) || bare(s)).toLowerCase().split(/[\s,]+/)));
  const cells = cellsOf(line, MARK);
  const found: Found[] = [];
  let asked = false;
  const at = (start: number) => cells.findLastIndex((c) => c.start <= start);
  const hits = new Map<number, { start: number; end: number; typed: string; who: number[]; exact: boolean }>();
  const over = (start: number, end: number) => [...hits.values()].some((h) => start < h.end && end > h.start);
  const order = staff.map((s, i) => ({ i, name: s.trim() })).filter(({ name }) => /\p{L}/u.test(name)).sort((a, b) => b.name.length - a.name.length);
  for (const { i, name } of order)
    for (const m of line.matchAll(wanted(name).whole))
      if (!over(m.index, m.index + m[0].length)) hits.set(m.index, { start: m.index, end: m.index + m[0].length, typed: name, who: [i], exact: true });
  for (const { i, name } of order)
    for (const m of wanted(name).surname ? line.matchAll(wanted(name).surname!) : []) {
      const same = hits.get(m.index);
      if (same && !same.exact) same.who.push(i);
      else if (!over(m.index, m.index + m[0].length)) hits.set(m.index, { start: m.index, end: m.index + m[0].length, typed: name, who: [i], exact: false });
    }
  for (const { start, end, typed, who, exact } of [...hits.values()].sort((a, b) => a.start - b.start)) {
    const n = at(start);
    const cell = line.slice(cells[n].start, start);
    const several = /\s/.test(typed) && exact;
    // A tag stands where the first name of the attending was: a patient's goes whole.
    const tagged = /^,\s*\[NAME\]/.test(line.slice(end));
    const [back, on, other] = several ? [0, 0] : firstName(line, start, end, cell, (w) => words.has(w.toLowerCase()) && (exact || firstOf(typed) !== w.toLowerCase()));
    const after = line.slice(end + on);
    const led = cell.slice(0, cell.length - back);
    const duty = STAFF_DUTY.test(led);
    const column = heading && columnOf(line, heading, start);
    const own = column ? /(?:^|[|·\t;]| {2}|\s[/–—-])\s*$/.test(led) && /^\s*(?:$|[|·\t;])|^ {2}|^\s+[/–—-]\s/.test(after) : NOTHING.test(led) && /^\s*(?:$|[|·\t;])|^ {2}/.test(after);
    let role = roleBefore(led, after, back + on > 0);
    const degree = DEGREE_AFTER.exec(after)?.[0];
    // The name may be saved with its title: "Dr Quill".
    const saysDr = /^(?:dr|prof)\b/i.test(line.slice(start, end));
    if (!role && (degree || /^\s*\(\s*(?:att|attending|staff)\b/i.test(after))) role = degree && !/M\.?B?B?\.?D|D\.?O|MBBS/i.test(degree) ? "team" : "attending";
    if (/^\s*\(\s*(?:pt|patient)\b/i.test(after) || isAged(line.slice(start - back, end + on), after)) role = "patient";
    // "attending: Lee (cards)" says what he is before it says where he works.
    else if (role !== "patient" && TEAM_AFTER.test(after) && rank(led) !== 0) role = "team";
    if (role === "team" && !degree && !saysDr && !DOCTOR_BEFORE.test(led)) {
      // "ENT: Lee 45F", "Lee (GI) | EGD", "Requested by Lee 45F": a service, or who asked for the case, beside a bare surname.
      const [service] = SERVICE_AFTER.exec(after) ?? [""];
      const aged = AGE_NEXT.test(after.slice(service.length));
      if (SERVICE_BEFORE.test(led) || (service && (aged || OPENS.test(line.slice(0, start - back)))) || (aged && !service && !CREW_BEFORE.test(led) && !TEAM_AFTER.test(after))) role = "patient";
    }
    if (role === "team" && MAY_BE_HIS.test(led)) asked = true;
    if (!role && (tagged || saysDr)) role = "attending";
    if (!role && n > 0 && LABEL_CELL.test(cells[n - 1].text) && NOTHING.test(led)) role = roleBefore(`${cells[n - 1].text} `, after, true);
    if (!role && column) role = headingRole(column);
    if (!role && DIAGNOSIS_END.test(line.slice(0, start - back).replace(/[\s|]+$/, "")) && AGE_NEXT.test(after)) role = "patient";
    if (other && role === "attending") {
      asked = true;
      continue;
    }
    if (other) role ??= "patient";
    // "relief for David Lee" is staff, and not this case's.
    if (duty) role = "team";
    else if (!role && back + on > 0 && FOR.test(led)) role = "patient";
    const first = back ? line.slice(start - back, start) : line.slice(end, end + on);
    let i = who[0];
    if (!exact) {
      // Of the saved "Ada Okafor" a typed "Dr. Okafor" or "Dr. A. Okafor" is enough, not "Dr. John Okafor".
      if (role !== "attending") continue;
      const typedFirst = /\p{L}+/u.exec(first)?.[0].toLowerCase() ?? "";
      const those = who.filter((x) => !typedFirst || firstOf(staff[x]) === typedFirst || (typedFirst.length === 1 && firstOf(staff[x])[0] === typedFirst));
      if (those.length !== 1) {
        asked = true;
        continue;
      }
      i = those[0];
    } else if (!several && !back && !on) {
      // "Dr. Lee Park" is another person than Dr. Lee.
      const more = /^ (\p{Lu}[\p{L}’-]+)(?!\p{L})/u.exec(after)?.[1];
      const upper = (w: string) => w === w.toUpperCase();
      if (role === "attending" && more && !words.has(more.toLowerCase()) && upper(more) === upper(line.slice(start, end)) && !EPONYM.test(after.trimStart()) && (nameWord(more) || surnameWords.has(more.toLowerCase()) || WORD_SURNAME.has(more.toLowerCase())) && /^\s*(?:$|[|·\t;,.)])|^ {2}/.test(after.slice(after.indexOf(more) + more.length))) {
        asked = true;
        continue;
      }
      if ((!role || /(?:\bwith|w\/)\s*$/i.test(cell)) && !standsAlone(line, start, end, bare(typed))) continue;
    }
    const [from, to] = duty ? [start, end] : [start - back, end + on];
    const last = to > end ? end + line.slice(end, to).search(/\p{L}/u) : to;
    found.push({ i, start, end, from, to, first: from + line.slice(from, start).trimEnd().length, last, role, rank: role === "attending" ? (degree || saysDr ? Math.min(1, rank(led)) : rank(led)) : 3, own, is: "kept" });
  }
  return { found, asked, cells };
}

/** S-034e: the separators allowed after a cue word, on the safe side: spaces and any punctuation a board puts there
 * ("Pt, attending", "pt (Att)", "pt / Att:", "pt Att.:"). */
export const CUE_SEP = String.raw`[\s,;:=/().-]*`;
export const PATIENT_CUE = new RegExp(
  String.raw`\b(?:patient|pt|name)${CUE_SEP}$`,
  "i",
);
/** S-034d: words that may sit between a patient cue and a titled name: staff words ("pt Att: Dr. Example", "patient:
 * Anesthesiologist Dr. Example") and a linking verb ("Patient is Dr. Example", "pt name is Dr Example"). */
const BETWEEN_CUE_AND_TITLE = new RegExp(
  String.raw`\b(?:attending|att|anesthesia|anesthesiologist|staff|is|was|named|called)${CUE_SEP}$`,
  "i",
);
/** S-034e: only the text this close to the title is searched for a cue, so a long prefix costs linear time. */
const CUE_WINDOW = 200;

/** S-034a: true when the text right before a titled name is a patient cue ("pt", "patient:", "name ="). Shared by the
 * board reader and the single-case review strip, so both read "pt Dr. Example" as the patient. S-034d: the cue is seen
 * through any staff words or linking verb between it and the title ("pt Staff: Dr. Example", "Patient is Dr. Example"),
 * so neither reader takes such a name as the attending (D-07). S-034e: any punctuation may separate the words
 * ("Pt, attending Dr. Example", "pt (Att) Dr. Example"), and only the last CUE_WINDOW characters are read (a word cut
 * at the window's start is dropped, so "accept" never reads as "pt"). */
export function patientCueBefore(before: string): boolean {
  let rest = plainLetters(before);
  if (rest.length > CUE_WINDOW) {
    const cutInWord = /\w/.test(rest[rest.length - CUE_WINDOW - 1]);
    rest = rest.slice(-CUE_WINDOW);
    if (cutInWord) rest = rest.replace(/^\w+/, "");
  }
  for (
    let m = BETWEEN_CUE_AND_TITLE.exec(rest);
    m;
    m = BETWEEN_CUE_AND_TITLE.exec(rest)
  ) {
    if (PATIENT_CUE.test(rest)) return true;
    rest = rest.slice(0, m.index);
  }
  return PATIENT_CUE.test(rest);
}

/** Another person the line calls the attending: "Staff: Novak", "staff: novak", "Novak, M.D.", "with [NAME]". Gives how sure that
 * is, and puts among the people the names that no title rule knows (S-708). */
const SAID = new RegExp(`(?<![\\p{L}\\p{N}’-])(?:${ATTENDING})(?:(?<=\\/)|(?![\\p{L}\\p{N}]))[\\s.:=–—-]*(?=(\\p{L}[\\p{L}’-]+|\\[NAME\\]))`, "giu");
const DOCTOR = /(?<![\p{L}’-])(\p{Lu}[\p{L}’-]+|\[NAME\]),?\s+(?:M\.?\s?D|D\.?\s?O)\b(?!\s+\p{L})/gu;
const BEFORE_FACT = new RegExp(`^(?:\\[NAME\\]|[\\p{L}’-]+(?:\\s+[\\p{L}’-]+)?),?\\s+(?:${FACT.source})`, "iu");
function anotherSaid(line: string, cells: Cell[], found: Found[], heading: string, unsaved: Person[]): number {
  const free = (at: number) => !found.some((p) => at >= p.from && at < p.to);
  // After "Dr." a name may be a word too: "Dr. Stone", "dr long", not "dr to see".
  const person = (w: string, titled = false, labelled = false) => w === "[NAME]" || (titled ? surnameLike(w) || (/^\p{Lu}\p{Ll}/u.test(w) && !ofCase(w)) : (labelled || /^\p{Lu}/u.test(w)) && nameWord(w));
  const team = (at: number) => roleBefore(line.slice(cells.findLast((c) => c.start <= at)?.start ?? 0, at), "", true) !== "attending";
  // "pt name is Dr. Smith", "Dr. Smith 54M" are the patient.
  const patient = (from: number, at: number) => patientCueBefore(line.slice(0, from)) || BEFORE_FACT.test(line.slice(at));
  const said = [...line.matchAll(SAID)].filter((m) => person(m[1], /^(?:dr|doctor)/i.test(m[0]), m[0].includes(":")) && free(m.index + m[0].length) && !team(m.index + m[0].length) && !patient(m.index, m.index + m[0].length));
  const doctors = [...line.matchAll(DOCTOR)].filter((m) => person(m[1]) && free(m.index) && !roleBefore(line.slice(0, m.index), "", true));
  const ranks = said.map((m) => rank(line.slice(0, m.index + m[0].length)));
  if (doctors.length) ranks.push(1);
  // "Dr. Novak" and "attending: Novak" are left to the rules for a title, which offer him as the attending.
  for (const m of [...said.filter((x) => !/^(?:dr|doctor|attending|with|w\/)/i.test(x[0])).map((x) => ({ at: x.index + x[0].length, name: x[1] })), ...doctors.map((x) => ({ at: x.index, name: x[1] }))])
    if (m.name !== "[NAME]") unsaved.push(stranger(m.at, m.at + m.name.length));
  if (heading && cellsOf(line, SOFT_MARK).some((c) => isPersonCell(c.text) && free(c.start) && headingRole(columnOf(line, heading, c.start) ?? "") === "attending")) ranks.push(0);
  return Math.min(3, ...ranks);
}

function readLine(typed: string, staff: string[], heading: string): Reading {
  const line = bare(typed);
  const { found, asked, cells } = findPeople(line, staff, heading);
  const unsettled = asked || SEEN_BY_DOCTOR.test(line);
  const unsaved: Person[] = [];
  const other = anotherSaid(line, cells, found, heading, unsaved);
  const parts = cellsOf(line, SOFT_MARK);
  for (const [n, c] of parts.entries()) {
    if (parts.length < 2 || found.some((p) => p.start < c.end && p.end > c.start)) continue;
    const column = PATIENT_COLUMN.test(columnOf(line, heading, c.start) ?? "") && /\p{L}{2}/u.test(c.text) && !/[\d[]/.test(c.text);
    if (column || (patientsCell(c.text) && !LABEL_CELL.test(parts[n - 1]?.text ?? ""))) unsaved.push(stranger(c.start, c.end));
  }
  let candidates: Found[] = [];
  const read = (attending?: Found): Reading => {
    for (const p of found) if (attending && p.is === "kept" && p.i === attending.i && p.role !== "patient" && p.role !== "team") p.is = "attending";
    return { people: [...found, ...unsaved].sort((a, b) => a.from - b.from), attending, asked: !attending && (unsettled || other < 3 || candidates.length > 1) };
  };
  if (!found.length) return read();
  const full = (p: Found) => p.to > p.end || p.from < p.start;
  for (const p of found) if (p.role === "patient" || (p.role === "team" && (full(p) || p.own))) p.is = "gone";
  const [said, second] = found.filter((p) => p.role === "attending").sort((a, b) => a.rank - b.rank).filter((p, n, all) => !n || p.i !== all[0].i);
  const loose = found.filter((p) => !p.role);
  // "with Dr. Kim and Dr. Lee": two are the attending, so he is asked.
  if (said && second?.rank === said.rank) {
    candidates = [said, second];
    for (const p of loose) p.is = "gone";
    return read();
  }
  if (said && said.rank <= other) {
    for (const p of loose) if (full(p) || p.i !== said.i) p.is = "gone";
    return read(said);
  }
  // Who stands beside the age or a record number is the patient, before it sooner than after it; else who opens the line.
  const facts: { start: number; end: number; age: boolean }[] = [];
  for (const m of line.matchAll(FACT)) {
    const end = m.index + m[0].length + (GOES_ON.exec(line.slice(m.index + m[0].length))?.[0].length ?? 0);
    const last = facts.at(-1);
    if (last && NOTHING.test(line.slice(last.end, m.index))) [last.end, last.age] = [Math.max(end, last.end), last.age || !NUMBER.test(m[0])];
    else if (!last || m.index >= last.end) facts.push({ start: m.index, end, age: !NUMBER.test(m[0]) });
  }
  const theirs = new Set<Found>();
  let named = false;
  for (const f of facts) {
    const before = found.find((p) => p.to <= f.start && NOTHING.test(line.slice(p.to, f.start)));
    const stranger = !before && endsInPerson(line.slice(0, f.start));
    const p = before ?? (stranger ? undefined : found.find((x) => x.from >= f.end && NOTHING.test(line.slice(f.end, x.from))));
    if (p) theirs.add(p);
    named ||= stranger || !!p;
  }
  const soft = cells.length > 1 ? cells : parts;
  const strangers = soft.filter((c) => isPersonCell(c.text) && !found.some((p) => p.start >= c.start && p.start < c.end));
  // S-779: "TKA | GETA | Hollis J | Walsh": a surname with one initial is how a board writes the patient.
  const initialed = strangers.filter((c) => /^\s*\p{L}[\p{L}’-]+,?\s+\p{L}\.?\s*$/u.test(c.text));
  const opener = !named && (strangers.find((c) => OPENS.test(line.slice(0, c.start))) ?? (initialed.length === 1 ? initialed[0] : undefined));
  if (!named && !opener) for (const p of loose) if (OPENS.test(line.slice(0, p.from))) theirs.add(p);
  // A person of whom nothing is said may be the attending too, unless he is the patient or on the surgeon's side.
  const besideFact = (c: Cell) => facts.some((f) => (c.end <= f.start ? NOTHING.test(line.slice(c.end, f.start)) : c.start >= f.end && NOTHING.test(line.slice(f.end, c.start))));
  const others = strangers.filter((c) => c !== opener && !besideFact(c) && !LABEL_CELL.test(soft[soft.indexOf(c) - 1]?.text ?? ""));
  const alone = loose.filter((p) => !full(p));
  for (const p of loose) if (full(p) || other === 0) p.is = "gone";
  if (other === 0) return read();
  if (alone.length) {
    // "Lee 63F TKA" has always been Dr. Lee's case. Where another person could be the attending, a surname beside the age may
    // be the patient's, and so may one of two with nothing said of either: he is asked.
    const by = alone.filter((p) => theirs.has(p));
    const own = by.some((p) => p.own);
    const two = alone.some((p) => p.i !== alone[0].i) || (own && alone.length > by.length) || other < (own ? 3 : 2);
    // On a line with no columns only a surname before the age is the patient's: "TKA 63F Marsh GETA LEE, ROBERT".
    const columned = soft.length > 1 || by.some((p) => !AGE_BEFORE.test(line.slice(0, p.from)));
    const another = columned && loose.some((p) => full(p) && !theirs.has(p) && (by.length || p.i !== alone[0].i));
    if (!two && !others.length && !another) return read(alone[0]);
    // "lap chole 45F Lee; TURP 71M Kim" is two cases, each with its attending: read by part, both stay.
    if (by.length || facts.filter((f) => f.age).length < 2) for (const p of alone) p.is = "gone";
    return { ...read(), asked: true };
  }
  candidates = loose.filter((p) => !theirs.has(p));
  const [one] = candidates;
  const told = facts.some((f) => f.age) || !!opener;
  // On a line with no columns he stands last: "63M lap chole MARSH, HELEN".
  const last = one && (soft.length > 1 || /^\W*$/.test(line.slice(one.to)));
  if (candidates.length !== 1 || other < 3 || others.length || !told || !last) return read();
  // Behind any word that is none of the case's he is somebody else: "grandmother LEE, GRACE", "to follow: LEE, GRACE".
  const [, led] = /(\p{L}[\p{L}/&’-]*)\W*$/u.exec(line.slice(soft.findLast((c) => c.start <= one.from)!.start, one.from).replace(FACT, "|")) ?? [];
  if (led && !ofCase(led)) return read();
  one.is = "kept";
  return read(one);
}

/** Who the people with a saved surname are, line by line, each at its place in `text`. `heading`: the row of column names
 * above it, where the text itself has none. */
export const readPeople = (text: string, staff: string[], heading = ""): Reading => lastPeople(text, staff, heading);
const lastPeople = keepLast((text: string, staff: string[], heading: string): Reading => {
  const all: Reading = { people: [], asked: false };
  let columns = bare(heading);
  let offset = 0;
  let surest = 9;
  for (const line of text.split("\n")) {
    const { people, attending, asked } = readLine(line, staff, columns);
    if (!people.length && isColumns(line)) columns = bare(line);
    else {
      const move = (p: Person) => {
        for (const k of ["start", "end", "from", "to", "first", "last"] as const) p[k] += offset;
      };
      people.forEach(move);
      all.people.push(...people);
      all.asked ||= asked;
      const sure = (attending as Found | undefined)?.rank ?? 9;
      if (attending && (!all.attending || sure < surest)) [all.attending, surest] = [attending, sure];
    }
    offset += line.length + 1;
  }
  return all;
});
/** The de-identifier's findings, which the readers here ask for again and again on one line. */
export const identifiersIn = keepLast((text: string, staff: string[]): Finding[] => findIdentifiers(text, staff));

/** S-479: whether the text names an attending at all; where Gas cannot tell which, the resident is asked. */
export const namesAttending = (text: string, staff: string[]): boolean => {
  const { attending, asked } = readPeople(text, staff);
  return asked || !!attending;
};

/** The parts of a reading that may not stay: a patient's whole name, and the first name beside the attending's surname. */
export const notStaff = (people: Person[]): { start: number; end: number }[] =>
  people.flatMap((p) =>
    p.is === "gone" ? [{ start: p.from, end: p.to }]
    : p.is === "attending" ? [{ start: p.from, end: p.first }, { start: p.last, end: p.to }].filter((s) => s.end > s.start)
    : [],
  );

/** What every reader of a text took, with the people above, in text order and joined where they overlap. Masking a fragment
 * first can otherwise expose the rest of a longer finding. */
export function joinNames(text: string, found: Finding[], people: Person[]): Finding[] {
  const merged: Finding[] = [];
  const add = (start: number, end: number, f: Finding) => merged.push({ ...f, start, end, text: text.slice(start, end) });
  for (const f of [...found, ...notStaff(people).map((s) => ({ ...s, type: "NAME" as const, text: "" }))].sort((a, b) => a.start - b.start)) {
    const prev = merged.at(-1);
    if (!prev || prev.end <= f.start) add(f.start, f.end, f);
    else if (f.end > prev.end) add(prev.start, f.end, merged.pop()!);
  }
  // Whatever a rule took, the attending's own surname stays, and the first name beside it does not.
  for (const p of people) {
    const n = p.is === "attending" ? merged.findIndex((f) => f.type === "NAME" && f.start < p.end && f.end > p.start) : -1;
    if (n < 0) continue;
    const [f] = merged.splice(n, 1);
    const after = merged.splice(n);
    for (const [a, b] of [[f.start, p.start], [p.end, f.end]]) {
      const part = text.slice(a, b);
      // The title stays, or the next reader sees a bare "Kim" of "Dr. Karl Kim".
      const from = /^(?:[\s,.:]|(?:dr|doctor|attending|att|staff)\b)*/i.exec(part)![0].length;
      if (/\p{L}/u.test(part.slice(from))) add(a + from, a + part.trimEnd().length, f);
    }
    merged.push(...after);
  }
  return merged;
}

/** S-664: the de-identifier's reading and this one, for a text that is kept or sent. */
export function cleanText(text: string, staff: string[]): { clean: string; findings: Finding[] } {
  const findings = joinNames(text, identifiersIn(text, staff), readPeople(text, staff).people);
  let clean = text;
  for (const f of [...findings].reverse()) clean = `${clean.slice(0, f.start)}[${f.type}]${clean.slice(f.end)}`;
  return { clean, findings };
}

/** S-626: where a saved attending's name stands by itself in a typed line or note, and is not a patient's. */
export const savedName = (text: string, saved: string, staff: string[]): Person[] => {
  const i = staff.indexOf(saved);
  return readPeople(text, staff).people.filter((p) => p.i === i && p.is !== "gone");
};

/**
 * The saved names a line may keep. One that is a word too and stands nowhere on it as an attending's is not kept: the
 * line may hold a patient with that surname ("Emma Stone 45F lap chole"), who is taken out as if it were not saved.
 */
export const keptOf = ({ people }: Reading, text: string, saved: string[]): string[] =>
  saved.filter((name, i) => people.some((p) => p.i === i && p.is !== "gone") || bare(text).search(wanted(name.trim()).whole) < 0);

/** True when saved names are all the words of `run`: "Lee", "Dr. Lee", not "Bruce Lee", nor "Handley" with An saved. */
export function onlySaved(run: string, saved: string[]): boolean {
  const was = bare(run);
  const left = saved.map((n) => n.trim()).filter(Boolean).reduce((t, n) => t.replace(whole(n), " "), was);
  return left !== was && !/\p{L}{2}/u.test(left.replace(/\b(?:dr|md)\b/gi, " "));
}
