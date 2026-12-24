/**
 * S-592 (D-07): what of the attending and site cells of a pasted list may not be kept. A cell with a record number, an age, a
 * date or a phone number is somebody's note on the patient, so none of it is kept. A person's name in the site column, by
 * itself or beside a room or a number, is refused too; in the attending column every name stays as it is written, for whose
 * it is Gas cannot tell. No I/O.
 */
import { describeFindings, type Finding, findIdentifiers, type IdentifierType, plainLetters } from "../../utils/deidentify";
import { givenNames } from "../../utils/givenNames";
import { boardAge } from "./board";
import { INITIAL, SUFFIX } from "./laterNames";
import { namedPlace } from "./namedPlaces";

/** One thing taken out of a cell, by its kind: never the text. */
export type Removed = { type: IdentifierType | "AGE" };

/** The other ways an age is written in a cell of its own: "M 71", "34/F", "age 67", "72 male". */
const AGE = /(?<![\w/-])(?:[MF]\s?[/-]?\s?\d{1,3}(?![\w/-])|\d{1,3}\s?[/-]\s?[MF]\b|(?:age|aged)\s*[:=]?\s*\d{1,3}\b|\d{1,3}\s?(?:fe)?male\b)/i;
/** Joined to the sex or to the word before it, or said in words: "67yoF", "67 woman", "sixty-seven year old", "Main-67F". */
const SAID_AGE =
  /\d\s*y[\s./]{0,2}o(?:[\s./]{0,2}(?:[a-z]{0,2}[mf]|a|ld))?(?![a-z])|\d\s*(?:woman|man|lady|gentleman|girl|boy)\b|\b(?:(?:fe)?male|woman|man|lady|gentleman|girl|boy)\W{1,3}\d{1,3}\b|(?:\b(?:year|yr|month|mo|week|wk|day)s?|\dm)\s+old\b|(?<=[a-z]-)[1-9]\d\s?[MF]\b/i;
/** It says that it is about the patient. "Lee, PT" does not. */
const PATIENT = /(?<![\w-])(?:(?:patient|pt)\b\s*[:.#-]?\s*\p{L}|baby (?:boy|girl)\b)/iu;

/** Words of a place. A name before one of them is the place's own when it is one word: "Jackson Memorial", "Austin North". */
const PLACE = new RegExp(
  "^(?:(?:north|south)(?:east|west)?|east|west|central|main|upper|lower|campus|hosp(?:ital)?s?|medical|med|cent(?:er|re)|ctr|clinics?|memorial|general|regional|university|univ|college|" +
    "health(?:care)?|system|institute|surgery|surgical|surgicenter|outpatient|inpatient|ambulatory|day|asc|or|ors|ob|gi|ir|ep|er|ed|icu|picu|nicu|sicu|pacu|cath|endo(?:scopy)?|lab|labor|" +
    "suites?|rooms?|rm|bed|unit|floor|wing|tower|pavilion|building|bldg|block|pod|annex|office|theat(?:er|re)|heart|cancer|eye|spine|women'?s?|children'?s?|kids|pediatrics?|veterans|va|" +
    "saints?|st|ste|san|santa|santo|mount|mt|fort|ft|methodist|baptist|presbyterian|lutheran|adventist|catholic|jewish|deaconess|providence|mercy|trinity|sacred|holy|good|" +
    "park|hills?|valley|river|lakes?|beach|arbor|county|city|town|village|springs?|heights|view|ridge|grove|point|bay|port|island|falls|creek|woods|square|plaza|shores?|coast|street|avenue|road|" +
    "texas|kansas|florida|ohio|michigan)$",
);
/** Of those, surnames too: "Linda Park" is a person, and with a city before it "Lincoln Park" is a place. */
const SURNAME = /^(?:day|hill|park|woods)$/;
const CITY = /^(?:austin|charlotte|chester|dallas|denver|florence|houston|jackson|lincoln|madison|orlando|paris|phoenix|savannah|troy|tyler)$/;
/** What stands between two things in a cell: a number with "#" or not, a bracket, a slash, a dash with a space beside it. */
const BETWEEN = /#?\d+(?:st|nd|rd|th|\p{L})?(?!\p{L})|#?\d+|[/()[\]:;|@]|\s[-–—]|[-–—]\s/u;
const plain = (w: string) => w.toLowerCase().replace(/’/g, "'").replace(/\.$/, "");
const isPlace = (w: string) => PLACE.test(plain(w));
const isGiven = (w = "") => givenNames.has(plain(w));
const given = (w = "") => isGiven(w) || INITIAL.test(w);
/** The words up to the first one of a place. "Park" and the like are a surname beside a given name that is no city. */
function beforePlace(words: string[]): string[] {
  const surname = (w: string, beside = "") => SURNAME.test(plain(w)) && given(beside) && !CITY.test(plain(beside));
  const at = words.findIndex((w, i) => isPlace(w) && !(i < 2 && surname(w, words[1 - i])));
  return at < 0 ? words : words.slice(0, at);
}

/** "Maria Delgado", "J. Delgado", "Delgado Maria A". Only a given name Gas has in its list is known. */
function isName(words: string[]): boolean {
  if (words.length < 2 || words.length > 4 || !words.some((w) => w.length > 2 && !INITIAL.test(w))) return false;
  if (given(words[0])) return true;
  const last = words.filter((w) => plain(w).length > 1).pop()!;
  return words[0] !== last && isGiven(last) && !CITY.test(plain(last));
}

/** A person's name that a site cell holds by itself or beside a room, a number or a place: in either order, with a comma or not. */
const personsName = (cell: string): boolean =>
  cell.split(BETWEEN).some((part) => {
    if (part.includes("&")) return false;
    const all = part.split(",").map((x) => (plainLetters(x).match(/[\p{L}'’-]+\.?/gu) ?? []).filter((w) => !SUFFIX.test(w)));
    if (namedPlace(all.flat().map(plain))) return false;
    return all.some((words, i) => {
      const next = beforePlace(all[i + 1] ?? []);
      return isName(beforePlace(words)) || (words.length > 0 && words.length < 3 && !words.some(isPlace) && next.length < 3 && given(next[0]));
    });
  });

/** "OR 4F", "Tower M 3": a room or a floor by its letter, not an age. */
const ROOM = /\b(?:ors?|rooms?|rm|floor|fl|tower|suite|unit|bldg|building|pod|wing|level)\s+(?:[MF](?:-?[1-3]?\d|\s\d)|\d[MF])\b/gi;
/** The age of a person, in any way it is written. "Okafor/67F" is read as "Okafor 67F" is. */
function hasAge(cell: string): boolean {
  const apart = cell.replace(/(?<=\p{L}{2})\//gu, "/ ");
  const words = plainLetters(apart).replace(/[-‐-―]+(?=\p{L})/gu, " ");
  return !!boardAge(words) || AGE.test(apart) || SAID_AGE.test(words);
}

/**
 * What a cell holds that Gas may not keep; the cell stays as it is written when that is nothing. `own`: the site is one the
 * resident has in Gas already, so its name is theirs (S-566), but no number or age beside it is.
 */
export function notKept(field: "site" | "attending", cell: string, own = false): Removed[] {
  const text = field === "site" ? cell.replace(ROOM, " ") : cell;
  const found = findIdentifiers(text);
  const isAge = hasAge(text);
  const isPatient = PATIENT.test(cell) || (field === "site" && !own && personsName(cell));
  // "Dr. Okafor" is an attending, and "Smith (Memorial Hospital)" too. A street with its number is no name.
  const named = (f: Finding) => f.type === "NAME" || (f.type === "PLACE" && (own || !/\d/.test(f.text)));
  if (!isAge && !isPatient && found.every((f) => named(f) && (own || field === "attending"))) return [];
  const all: Removed[] = found.map(({ type }) => ({ type }));
  if (isPatient && !all.some((f) => f.type === "NAME")) all.push({ type: "NAME" });
  if (isAge && !all.some((f) => f.type === "AGE>89")) all.push({ type: "AGE" });
  return all;
}

/** "2 names, 1 age": what was taken out of the list's cells. */
export function describeRemoved(all: readonly Removed[]): string {
  const known = all.filter((f): f is { type: IdentifierType } => f.type !== "AGE");
  const ages = all.length - known.length;
  return [describeFindings(known), ages ? `${ages} age${ages === 1 ? "" : "s"}` : ""].filter(Boolean).join(", ");
}
