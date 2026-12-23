/**
 * S-346 (D-07): tells a list of cases from one patient's note, for the text kept with nobody having read it
 * (services/captureNote.ts). It errs towards a list: a note taken for one is only not kept. No I/O.
 */
import { boardAge, namedCase, sexedAges } from "./board";
import { isClinical } from "../../utils/clinicalWords";
import { isProcedureWord } from "../../utils/procedureWords";

/** A clock time as a board writes it: "0730", "7:30a", "7 am", "12p"; not "2019" and not "1000 ml". */
const CLOCK =
  String.raw`(?:(?:[01]?\d|2[0-3]):[0-5]\d|(?!20[0-2]\d)(?:[01]\d|2[0-3])[0-5]\d(?!\s*(?:ml|mg|mcg|units?|cc)\b))(?:\s*[ap]\.?(?:m\.?)?)?(?![a-z\d])` +
  String.raw`|(?:1[0-2]|0?[1-9])(?:[0-5]\d)?\s*[ap]\.?(?:m\.?)?(?![a-z\d-])`;
/** What opens one case of a board: a time, a room, a number in a list, a day, "to follow". */
const OPENER = String.raw`(?:${CLOCK}|(?:or|rm|room|suite|case)\s*#?\s*\d+\b|#\s*\d+\b|\(?\d{1,2}(?:\)|[.:-](?=\s))|(?:tf|to follow|(?:first|second|third|mon|tues?|wed|thu(?:rs)?|fri|[a-h])(?=:))(?![a-z]))`;
/** Where one case of a board ends: a line, a semicolon, a bar, a bullet, or the next opener. */
const CASE_ENDS = new RegExp(String.raw`[\n;|•]|(?<![\w:.#(-]|\b(?:or|rm|room|suite|case) )(?=${OPENER})`, "i");
const OPENS_CASE = new RegExp(String.raw`^[\s(]*${OPENER}`, "i");
/** The same inside a line, where a surname has to stand beside the operation too: "Stone TKA / Power knee scope". */
const JOIN = String.raw`(?<!\b(?:\p{L}|mc?g|kg|ml|units?))[/+&>→⇒](?!\p{L}\b)`;
const JOINS_CASES = ["", String.raw`|\.\s|\b(?:then|and)\b`, String.raw`|\.\s|\s[-–—]+\s|\b(?:then|and)\b`].map(
  (more) => new RegExp(JOIN + more, "iu"),
);
/** Operations and body parts that isProcedureWord and isClinical leave out or mix with words of the anesthetic. */
const OPERATION =
  /^(?:[lr]?(?:tka|tha|tsa|tkr|thr|bka|aka|tma|uka|acl)|c\/s|i&d|t&a|d&c|[tpax]lif|acdf|[lr]hc|lami|kypho|crani|bronch|scope|cysto|hyst|amp|port|hernia|cath|pacer|pacemaker|icd|ablation|watchman|bx|mri|back|neck|spine|hip|knee|shoulder|ankle|wrist|hand|foot|breast|eye|ear|nose|throat|chest|colon|liver|kidney|bladder|prostate|thyroid|brain|heart|fistula|cataract|wound|vac|abscess|abdomen|bowel|lung|uterus|cervix|carotid|tumou?r|mass|cyst|hole|stent|shunt|generator|graft|bypass|transplant|amputation|repair|fracture|fx|removal|excision|biopsy|washout|debridement|drainage|closure|reconstruction|resection|release|fusion|pinning|tonsil|adenoid|cerclage|c-?section|tubes|orif|t[au]vr|[am]vr|cabg|egd|ercp|evar|vats|turp|turbt|appy|chole|nissen|sleeve)s?$/i;
/** Parts of one patient's note that name a body part or an earlier operation: "adductor canal block", "hx appendectomy". */
const NOT_THE_CASE =
  /\b(?:hx|history|prior|previous(?:ly)?|status post|s\/p)\b[^,]*|\b(?:hip|neck|spine|back|shoulder)\s+(?:precautions|pain|roll|collar|neutral)\b|\b(?:\p{L}+\s+){0,2}(?:blocks?|epidurals?|catheters?)\b|\b(?:arterial|airway|pregnan\w*|postpartum|cardiac|pulmonary|(?:nasal|feeding|NIM|chest|nasogastric|endotracheal) tubes?|tube|access|trauma|rupture|balloon)\b/giu;
const PLAIN_WORD = /^(?:left|right|bilateral|with|for|from|after|before|maybe|possible|versus|via|both|this|that|her|his|has|needs|wants|plan|start|first|mask|only|geta|sedation|asleep|awake)$/i;
const wordsIn = (part: string) => part.match(/\p{L}[\p{L}&/'’]*/gu) ?? [];
const isOperation = (w: string) => OPERATION.test(w) || isProcedureWord(w) || /(?:ectomy|otomy|ostomy|plasty|scopy|pexy|rrhaphy)$/i.test(w);
const holdsCase = (part: string) => !!namedCase(part) || wordsIn(part.replace(NOT_THE_CASE, " ")).some(isOperation);
/** A word of three letters or more that is no part of an operation, so it may be a surname ("Stone"). */
const holdsOther = (part: string) =>
  wordsIn(part.replace(NOT_THE_CASE, " ")).some((w) => w.length > 2 && !isOperation(w) && !isClinical(w) && !PLAIN_WORD.test(w));
/** The words that open a line about the anesthetic or the patient and not a case of its own. */
const NOTE_WORD =
  /^(?:ga|geta|gett|general|lma|ett|dlt|mac|tiva|rsi|cse|spinal|epidural|caudal|regional|sedation|awake|asleep|induction|a-?lines?|arterial|cv[cp]|swan|pivs?|ivs?|blocks?|isb|acb|tap|ql|pecs|fnb|adductor|interscalene|supraclavicular|popliteal|sciatic|thoracic|lumbar|asa|bmi|ef|mp|osa|gerd|copd|chf|cad|esrd|dm|htn|ponv|npo|nkda|allerg\w*|airway|glide\w*|video|difficult|easy|hx|history|prior|pt|patient|plan|preop|postop|no|not|avoid|keep|needs?|wants?|has|on|watch|check|ask|read|prone|supine|lateral|beach|steep|position\w*|warm|big|large|two|extubat\w*|intubat\w*|blood|type|cell|plts?|platelets|hgb|units?|prop|propofol|roc\w*|sux|fent\w*|ketamine|remi\w*|precedex|dex|zofran|ondansetron|decadron|lido\w*|bupi\w*|ropi\w*|txa|ancef|heparin|pressors?|neo|norepi\w*|phenyl\w*|mannitol|insulin|ketorolac|toradol|tylenol|morphine|dilaudid|midaz\w*|versed|sugammadex|albumin)$/i;
const opensNote = (part: string) => NOTE_WORD.test(/\p{L}[\p{L}'’-]*/u.exec(part)?.[0] ?? "a-line");
/** A list of cases that readCapture takes for a note because it gives no ages. Two of any of these are one: lines or
 * parts that open with a time, a room or a number; parts that name a case; parts that hold an operation and another word;
 * ages with a sex. No list of operations is whole, so two lines that do not open as a note does are enough too: any two
 * without an age, and with one, two that hold another word when the line with the age is one of them. */
export function listsCases(text: string, oneAge: boolean): boolean {
  const worded = (ps: string[]) => ps.filter((p) => /\p{L}{2}/u.test(p));
  const lines = worded(text.split(/[\n;|•]/));
  const parts = worded(text.split(CASE_ENDS));
  const inLine = JOINS_CASES.map((re) => worded(parts.flatMap((p) => p.split(re))));
  // With an age, a comma parts no cases: "33F tubal ligation, vaginal delivery yesterday".
  if (!oneAge) inLine.push(worded(inLine[2].flatMap((p) => p.split(","))));
  const other = (p: string) => !opensNote(p) && holdsOther(p);
  // Looking up a setup is slow, so each part is looked up once, the cheap tests go first and the second case ends it.
  const seen = new Map<string, boolean>();
  const isCase = (p: string) => seen.get(p) ?? (seen.set(p, holdsCase(p)), seen.get(p)!);
  const two = (ps: string[], is: (p: string) => boolean) => {
    let n = 0;
    return ps.some((p) => is(p) && ++n > 1);
  };
  return (
    text.split(/[\n;|•]/).filter((p) => OPENS_CASE.test(p)).length > 1 ||
    two(parts, (p) => OPENS_CASE.test(p) && /\p{L}{3}/u.test(p.replace(OPENS_CASE, ""))) ||
    sexedAges(text).length > 1 ||
    (oneAge
      ? lines.some((p) => other(p) && boardAge(p)) && two(lines, other)
      : two(lines, (p) => !opensNote(p) || isCase(p)) || two(inLine[0], other)) ||
    [parts, ...inLine].some((ps) => two(ps, (p) => holdsOther(p) && isCase(p))) ||
    // ORIF alone is no setup, so it stands for one here.
    two(parts, (p) => isCase(p) && !!namedCase(p.replace(/\borif\b/gi, "ORIF hip fracture")))
  );
}
