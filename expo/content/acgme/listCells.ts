/**
 * S-592 (D-07): what of the attending and site cells of a pasted list may not be kept. A cell with a record number, an age, a
 * date or a phone number is somebody's note on the patient, so none of it is kept. A person's name in the site column, by
 * itself or beside a room, a number or a place (S-620), is refused too; in the attending column every name stays as it is
 * written, for whose it is Gas cannot tell, unless the cell says that a second one is the patient's: "Okafor for John Smith",
 * "Okafor, Mr. Smith". No I/O.
 */
import { describeFindings, type Finding, findIdentifiers, type IdentifierType, plainLetters } from "../../utils/deidentify";
import { givenNames } from "../../utils/givenNames";
import { namedPlace, placeWord } from "../../utils/namedPlaces";
import { boardAge } from "./board";
import { INITIAL, mayBeName, SUFFIX } from "./laterNames";

/** One thing taken out of a cell, by its kind: never the text. */
export type Removed = { type: IdentifierType | "AGE" };

/** The other ways an age is written in a cell of its own: "M 71", "34/F", "age 67", "72 male". */
const AGE = /(?<![\w/-])(?:[MF]\s?[/-]?\s?\d{1,3}(?![\w/-])|\d{1,3}\s?[/-]\s?[MF]\b|(?:age|aged)\s*[:=]?\s*\d{1,3}\b|\d{1,3}\s?(?:fe)?male\b)/i;
/** Joined to the sex or to the word before it, or said in words: "67yoF", "67 woman", "sixty-seven year old", "Main-67F". */
const SAID_AGE =
  /\d\s*y[\s./]{0,2}o(?:[\s./]{0,2}(?:[a-z]{0,2}[mf]|a|ld))?(?![a-z])|\d\s*(?:woman|man|lady|gentleman|girl|boy)\b|\b(?:(?:fe)?male|woman|man|lady|gentleman|girl|boy)\W{1,3}\d{1,3}\b|(?:\b(?:year|yr|month|mo|week|wk|day)s?|\dm)\s+old\b|(?<=[a-z]-)[1-9]\d\s?[MF]\b/i;
/** It says that it is about the patient, before the name or after it: "John Smith (patient)". "Lee, PT" does not. */
const PATIENT = /(?<![\w-])(?:patient\b|pt\b\s*[:.#-]?\s*\p{L}|baby (?:boy|girl)\b)/iu;
/** "Okafor / John Smith, pt": of a second person. */
const PT = /[/(;].*(?<![\w-])[Pp]t\b/;
/** S-620: a newborn, who is written by a parent's name. "Newborn nursery" and "Twin Cities" are places. */
const NEWBORN = /(?<!\b(?:dr\.?|mother|mom|well)[\s&/-]+(?:and )?)\b(?:newborn|neonate|infant|baby)\b(?!['’]s)\W*([a-z]*)|\b(?:twin|triplet)s?(?=\W*(?:$|(?:[a-d]|[1-4]|boy|girl|of)\b))/giu;
const BABY_BOY = /(?<![\p{L}.])(?:BB|BG|NB)\s+(\p{L}[\p{L}'’-]+)/gu;
const FOR_NEWBORNS = /^(?:nursery|intensive|special|care|services?|medicine|friendly|procedures?)$/i;

/** Words of a place. A name before one of them is the place's own when it is one word: "Jackson Memorial", "Austin North". */
const PLACE = new RegExp(
  "^(?:(?:north|south)(?:east|west)?|east|west|central|main|upper|lower|campus|hosp(?:ital)?s?|medical|med|cent(?:er|re)|ctr|clinics?|memorial|general|regional|university|univ|college|" +
    "health(?:care)?|system|institute|surgery|surgical|surgicenter|outpatient|inpatient|ambulatory|day|asc|acc|or|ors|ob|gi|ir|ep|er|ed|icu|picu|nicu|sicu|pacu|cath|endo(?:scopy)?|lab|labor|" +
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
/** Where an operation is done, and what has a letter for its name: "Tower B Harkness". */
const ROOMS = /^(?:ors?|pacu|[psn]?icu|lab|suite|room|rm|endo|cath|ir|ep|gi)$/;
const LETTERED = /^(?:tower|building|bldg|wing|pod|floor|fl|level|unit|ward|suite|rooms?|rm|block|bay|pavilion|trauma|campus)$/;
const plain = (w: string) => w.toLowerCase().replace(/’/g, "'").replace(/\.$/, "");
const isPlace = (w: string) => PLACE.test(plain(w));
/**
 * S-621: common surnames that no hospital Gas knows of goes by alone. "Davis", "Martinez" and "Anderson" are left out. Written
 * from general knowledge, not from a source, so a surname that is not here is still kept.
 */
const COMMON = new RegExp(
  "^(?:smith|johnson|williams|jones|garcia|miller|rodriguez|hernandez|lopez|gonzale[sz]|perez|thompson|sanchez|ramirez|torres|flores|rivera|gomez|diaz|reyes|morales|gutierrez|ortiz|ramos|chavez|mendoza|ruiz|" +
    "alvarez|castillo|romero|v[ae]squez|fernandez|jimenez|herrera|vargas|castro|guzman|munoz|mendez|salazar|soto|delgado|pena|rios|silva|santos|nguyen|tran|pham|hoang|huynh|dang|bui|ngo|ng|kim|choi|patel|" +
    "chen|chan|wang|zhang|liu|yang|huang|wu|xu|zhu|singh|kaur|khan|ahmed|hussain|mohammed|ali|shah|sharma|gupta|kumar|reddy|rao|schmidt|kowalski|wojcik|nowak|ivanov|okafor|okonkwo|adeyemi)$",
);
/** Common ones that are hospitals or towns too: a surname only right before a given name that is a city ("Davis Tyler"). */
const ALSO_PLACE = /^(?:davis|taylor|wilson|moore|robinson|walker|wright|adams|campbell|mitchell|carter|roberts|brown|evans|turner)$/;
/** With the word after it one place: "Santa Barbara", "St. Thomas", "Fort Smith". */
const OPENS_PLACE = /^(?:san|santa|santo|saint|st|ste|mount|mt|fort|ft|port|los|las|new|el|royal)$/;
const JOINS = /^(?:and|or|of|at|for|the|in|by|del|de|la)$/;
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

/**
 * S-620, S-621: a name that the words of a place stand before ("Parkland John Smith"), or one that only its surname tells: "Qi
 * Ng", "Smith Austin", "Smith J", "Smith".
 */
function nameInPlace(all: string[]): boolean {
  const words = all.filter((w, i) => !OPENS_PLACE.test(plain(w)) && !(i && OPENS_PLACE.test(plain(all[i - 1]))));
  const cut = words.length < all.length;
  const here = (w: string) => isPlace(w) || placeWord(plain(w));
  const other = (w = "") => plain(w).length > 1 && !here(w) && !JOINS.test(plain(w));
  const common = (w = "") => COMMON.test(plain(w));
  if (words.some((w, i) => common(w) && (other(words[i - 1]) || other(words[i + 1]) || INITIAL.test(words[i - 1] ?? "")))) return true;
  if (words.length === 2 && ALSO_PLACE.test(plain(words[0])) && CITY.test(plain(words[1]))) return true;
  // "Main OR Linda Park", "PACU Linda Jackson": after a given name these are surnames.
  const surname = (w = "") => other(w) || SURNAME.test(plain(w)) || (placeWord(plain(w)) && !isPlace(w));
  const beside = (w: string, i: number) => isGiven(w) && other(w) && !CITY.test(plain(w)) && surname(words[INITIAL.test(words[i + 1] ?? "") ? i + 2 : i + 1]);
  // "MGH J. Whitlock"; "Univ. of N. Carolina" is a place, and in "Tower B Harkness" the letter can be the tower's.
  const initialed = (w: string, i: number) => /^\p{Lu}\.$/u.test(w) && !/[NSEW]/.test(w) && surname(words[i + 1]) && mayBeName(words[i + 1]);
  if (words.some((w, i) => (i > 0 || cut) && (beside(w, i) || initialed(w, i)))) return true;
  // S-637: right after a room, which no place's name follows, also "Main OR Kowalczyk", "PACU Austin Hill"; and "MGH J Whitlock".
  const last = words.at(-1)!;
  const [room, city] = [words.at(-2) ?? "", words.at(-3) ?? ""];
  if (ROOMS.test(plain(room)) && /^\p{Lu}\p{L}{4}/u.test(last) && other(last) && mayBeName(last)) return true;
  if (ROOMS.test(plain(city)) && CITY.test(plain(room)) && isGiven(room) && SURNAME.test(plain(last))) return true;
  if (words.some((w, i) => i > 0 && /^[B-MO-RT-VX-Z]$/.test(w) && !LETTERED.test(plain(words[i - 1])) && other(words[i + 1]) && mayBeName(words[i + 1]))) return true;
  const from = words.findIndex((w) => !here(w));
  const [name, initial, ...more] = from < 0 ? [] : words.slice(from);
  if (!name || more.length || plain(name).length < 3 || CITY.test(plain(name))) return false;
  return initial ? INITIAL.test(initial) && (common(name) || mayBeName(name)) : common(name);
}

/** A person's name that a site cell holds by itself or beside a room, a number or a place: in either order, with a comma or not. */
const personsName = (cell: string): boolean =>
  // "L&D", "Brigham & Women's", "Scott & White" are one word of a place, and what stands beside them is read: "OB & Linda Park" too.
  cell.replace(/[\p{L}'’.-]+\s?&\s?([\p{L}'’.-]+)/gu, (_, last: string) => ` hospital ${isGiven(last) || COMMON.test(plain(last)) ? last : ""} `).split(BETWEEN).some((part) => {
    const all = part.split(",").map((x) => (plainLetters(x).match(/[\p{L}'’-]+\.?/gu) ?? []).filter((w) => !SUFFIX.test(w)));
    if (namedPlace(all.flat().map(plain))) return false;
    return all.some((words, i) => {
      const next = beforePlace(all[i + 1] ?? []);
      return isName(beforePlace(words)) || nameInPlace(words) || (words.length > 0 && words.length < 3 && !words.some(isPlace) && next.length < 3 && given(next[0]));
    });
  });

/** "OR 4F", "Tower M 3": a room or a floor by its letter, not an age. */
const ROOM = /\b(?:ors?|rooms?|rm|floor|fl|tower|suite|unit|bldg|building|pod|wing|level|ward|pavilion)\s+(?:[MF](?:-?[1-3]?\d|\s\d)|\d-?[MF])\b|^[MF]\d$/gi;
/** The age of a person, in any way it is written. "Okafor/67F" is read as "Okafor 67F" is. */
function hasAge(cell: string): boolean {
  const apart = cell.replace(/(?<=\p{L}{2})\//gu, "/ ");
  const words = plainLetters(apart).replace(/[-‐-―]+(?=\p{L})/gu, " ");
  return !!boardAge(words) || AGE.test(apart) || SAID_AGE.test(words);
}

/** S-620: a newborn that the cell is about, in either column. "BB Tran" is one in the attending's too (S-637), "Dr. BB King" not. */
function hasNewborn(field: "site" | "attending", cell: string): boolean {
  const place = (w = "") => isPlace(w) || FOR_NEWBORNS.test(w);
  return (
    [...cell.matchAll(NEWBORN)].some((m) => !m[1] || !place(m[1])) ||
    [...cell.matchAll(BABY_BOY)].some((m) => !place(m[1]) && (field === "site" || !/^\W*(?:dr|prof)\.?\s*$/i.test(cell.slice(0, m.index))))
  );
}

/** A clinician by the title before the name or the degree after it. */
const CLINICIAN = /^\W*(?:dr|prof)\b|\b(?:md|do|mbbs|frca|crna|caa|rn|np|pa)\b/i;
const COVERS = /\b(?:cover\w*|relie\w*|sub\w*|fill\w*|stand\w*|in)\s*$/i;
const SECOND = /(\(|(?<!\p{L})\p{Ll}{2,}\s)\s*(\p{Lu}[\p{L}'’-]+),?\s+(\p{Lu}[\p{L}'’-]+)/gu;
const TOGETHER = /^(?:with|and|or|plus|then|to|from|by|until|dr|cover\w*|reliev\w*|supervis\w*|teach\w*|resident|fellow|student|staff|attending|also|per|van|von|de|del|la|der)\s/;
/** S-620: after the attending a second person that the cell says is the patient: "for John Smith", "Mr. Smith", "female". */
function saysPatient(cell: string): boolean {
  const after = (re: RegExp) => [...cell.matchAll(re)].filter((m) => /\p{L}/u.test(cell.slice(0, m.index))).map((m) => ({ before: cell.slice(0, m.index), name: m[1].split(/[,;/|()]/)[0].trim(), of: m[0] }));
  if (after(/(?<!\p{L})(?:mr|mrs|ms|miss)\b\.?\s*(\p{L}.*)/giu).some(({ name }) => !CLINICIAN.test(name))) return true;
  // S-637: a whole name in brackets, or after a word that brings in no second clinician: "Okafor doing Maria Gomez".
  if ([...cell.matchAll(SECOND)].some((m) => /\p{L}/u.test(cell.slice(0, m.index)) && !TOGETHER.test(m[1]) && isName([m[2], m[3]]) && [m[2], m[3]].every(mayBeName) && !CLINICIAN.test(cell.slice(m.index)))) return true;
  if (/\p{L}.*\b(?:fe)?male\b(?!\s+ward)/iu.test(cell.replace(/^\W*dr\.?\s+\p{L}+/iu, ""))) return true;
  return after(/\b(?:for|re|regarding|about|on)\b[:.]?\s+(\p{L}.*)/giu).some(({ before, name, of }) => {
    const [first, second] = name.split(/\s+/);
    if (COVERS.test(before) || CLINICIAN.test(name) || isPlace(first) || placeWord(plain(first))) return false;
    return /^on/i.test(of) ? isGiven(first) && !!second && mayBeName(second) : mayBeName(first);
  });
}

/** What a number beside a name counts, so that it is no age or extension: "OR 12", "CA-3", "Attending 31", "until 1500". */
const COUNTED =
  /\b(?:attending|staff|faculty|supervisor|provider|consultant|team|pod|call|ors?|rooms?|rm|suite|unit|floor|fl|level|bed|bay|tower|bldg|building|ward|wing|theat(?:er|re)|lab|endo|ob|main|ca|cby|pgy|ct|mri|ir|cases?|class(?: of)?)\s*[-#:.]?\s*\d+\p{L}?\b(?:\s*(?:[-&,/+]|and)\s*\d+\p{L}?\b)*|\b(?:from|until|till?|after|at)\s+\d{3,4}\b/giu;
const EXTENSION = /\b(?:x\s?\d{3,6}|(?:ext(?:n|ension)?|pager|pgr|beeper|phone|cell|tel)\b[.:]?\s*#?\s*\d{2,})\b/i;
/** "3/14", "7-14"; "7-3" and "7-19" are the hours of a shift. */
const SHORT_DATE = /(?<![\w./:-])(\d{1,2})([/-])(\d{1,2})(?![\w:%]|[./-]\d)/g;
const SHIFT = /^0?(?:[678]|18|19)-0?(?:[3-8]|15|16|17|18|19)$/;
const isShortDate = ([all, a, , b]: RegExpExecArray) => all !== "24/7" && !SHIFT.test(all) && Math.min(+a, +b) > 0 && Math.min(+a, +b) < 13 && Math.max(+a, +b) < 32;
/** Two figures or more that nothing names. One alone tells two attendings apart ("Patel 2"). */
const NUMBER = /(?<![\w.]|\d[/:-])\d{2,}(?![\w:%]|[./-]\d|\s*(?:[ap]\.?m|h|hrs?|hours?|min|%))/gi;
/** S-621: the date, extension, age or number that stands beside an attending's name. */
function besideName(cell: string): Removed[] {
  const rest = cell.replace(COUNTED, " ");
  if ([...rest.matchAll(SHORT_DATE)].some(isShortDate)) return [{ type: "DATE" }];
  return [...rest.matchAll(NUMBER)].map(([n]) => ({ type: Number(n) <= 120 ? "AGE" : "ID" }));
}

/**
 * What a cell holds that Gas may not keep; the cell stays as it is written when that is nothing. `own`: the site is one the
 * resident has in Gas already, so its name is theirs (S-566), but no number or age beside it is.
 */
export function notKept(field: "site" | "attending", written: string, own = false): Removed[] {
  const cell = written.replace(/\b(out|in)[ -](?=patient\b)/gi, "$1");
  const text = cell.replace(ROOM, " ");
  const found = findIdentifiers(text);
  const isAge = hasAge(text);
  const isPatient = PATIENT.test(cell) || PT.test(cell) || hasNewborn(field, cell) || (field === "site" ? !own && personsName(cell) : saysPatient(cell));
  // "Dr. Okafor" is an attending, and "Smith (Memorial Hospital)" too. A street with its number is no name.
  const named = (f: Finding) => f.type === "NAME" || (f.type === "PLACE" && (own || !/\d/.test(f.text)));
  const all: Removed[] = isAge || isPatient || !found.every((f) => named(f) && (own || field === "attending")) ? found.map(({ type }) => ({ type })) : [];
  const add = (type: Removed["type"], unless = type) => !all.some((f) => f.type === type || f.type === unless) && all.push({ type });
  if (isPatient) add("NAME");
  if (isAge) add("AGE", "AGE>89");
  if (EXTENSION.test(cell)) add("CONTACT");
  else if (field === "attending" && !all.length) all.push(...besideName(cell));
  return all;
}

const usable = new Map<string, boolean>();
/**
 * S-636: whether a site or attending from the log may start a new case, or shield a name in a note: not one that an older
 * version kept with a patient's age, date or number in it. A hospital's name is the resident's own.
 */
export function mayReuse(field: "site" | "attending", value: string): boolean {
  const key = `${field}:${value}`;
  let is = usable.get(key);
  if (is === undefined) {
    if (usable.size > 2000) usable.clear();
    // S-665: a pager is the attending's own number, and "Hospital 5F" a floor.
    const own = field === "attending" ? value.replace(EXTENSION, " ") : value.replace(/(?<=\b(?:hospital|center|centre|clinic) )1?\dF$/i, "");
    usable.set(key, (is = !notKept(field, own, field === "site").length));
  }
  return is;
}

/** "2 names, 1 age": what was taken out of the list's cells. */
export function describeRemoved(all: readonly Removed[]): string {
  const known = all.filter((f): f is { type: IdentifierType } => f.type !== "AGE");
  const ages = all.length - known.length;
  return [describeFindings(known), ages ? `${ages} age${ages === 1 ? "" : "s"}` : ""].filter(Boolean).join(", ");
}
