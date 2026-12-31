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
import { isCase, mayBeName } from "./laterNames";
import { namesAttending, readPeople } from "./savedName";

export type PlanFields = {
  weightKg?: number;
  heightCm?: number;
  procedure?: { text: string; setupIds: string[] };
  attending?: string;
};

export type ParsedPlan = ParsedCase & {
  plan: PlanFields;
  planEvidence: Partial<Record<keyof PlanFields, string>>;
  /** S-479: the text as typed names an attending, so where `plan` has none he is asked, never the usual one. */
  asked?: boolean;
  /** S-690: the age and the weight in the words as typed ("4 yo, 17 kg"), "" for neither: for GasCase.planRead. */
  read?: string;
  /** S-760: the same of the case this text is added to, read together with it (planRead.ts). */
  joint?: string;
};

export const LB_TO_KG = 0.45359237;
export const IN_TO_CM = 2.54;

const round1 = (n: number) => Math.round(n * 10) / 10;

/** S-477: what a number of kg can be besides the patient's weight now. */
const OF_BABY = String.raw`EFW|f(?:o)?etal|f(?:o)?etus|born|birth ?(?:weight|wt)?`;
const BASIS = String.raw`(?:IBW|LBW|LBM|ABW|PBW|FFM|EDW|adj(?:usted|\.)?|adjBW|ideal|lean|predicted|fat[- ]?free|dry|dosing|goal|target|pre[- ]?preg(?:nancy|nant)?|pregravid|(?<!(?:living|related|unrelated|kidney|liver|LRD) )donor|${OF_BABY})`;
const EARLIER = String.raw`(?:last(?=[ \t]+(?:documented|recorded|charted|listed|known)\b)|last[ \t]+(?:clinic[ \t]+|office[ \t]+)?(?:visit|year|month|week)|on file|(?<=\b(?:weight|wt|file|records?)\b[^,;.\n\d]{0,20})(?:from|in)[ \t]+20\d\d|records?(?=[ \t]+(?:list|show|say|weight|wt)s?\b)|previous(?:ly)?|prev|prior|former(?:ly)?|usual(?:ly)?|highest|peak|max(?:imum)?|(?<!(?:years?|yrs?|y\/?o?|months?|mos?|weeks?|wks?|days?)\.?[ \t-]+)old(?=[ \t]+(?:weight|wt))|initial|original|starting|historical|booking|non-?pregnant|scaling|used to(?: be| weigh)?|was(?! weighed))`;
const CHANGED = String.raw`(?:lost|losing|gain(?:ed)?|(?<!(?:fall|fell|face|take|taken|knock|knocked)[ -])down|(?:weight|wt) (?:loss|gain)|traction|lifts|lifting|(?<=\b(?:to|not|can|cannot|can['’]t|may|no|never)[ \t]+)lift|carr(?:y|ies|ying)|limit|restriction|(?<!(?:functional|exercise|vital|lung) )capacity|rated|UF)`;
const THING = String.raw`(?:tumou?r|mass|fibroids?|uterus|uterine|placenta(?:l)?|spleen|splenic|cyst|specimen|graft|pannus|lipoma)(?:['’]s)?`;
/** S-485: an organ's weight where it stands before the number; after it ("71 kg liver resection") it is the operation. */
const ORGAN = String.raw`(?:${THING}|(?:liver|kidney|ascites)(?:['’]s)?)`;
/** S-485: never the patient, whoever the line is about. */
const RELATIVE = String.raw`(?:(?:step-?)?(?:father|dad)|sister|brother|sibling|sibs?|bro|sis|wife|husband|spouse|partner|(?<!\b(?:(?:\d|1[0-7])[ -]?(?:yo|y\/o|(?:years?|yrs?)(?:[ -]old)?)|(?:mo|m\/o|mths?|months?)(?:[ -]old)?|newborn|infant)[ \t]+)(?:step-?)?(?:son|daughter)|(?<!\b(?:old|yo|y\/o|mo|m\/o|newborn|infant)[ \t]+)grand(?:son|daughter)|dtr|cousin|aunt|uncle|niece|nephew|(?:girl|boy)?friend|fianc[eé]e?|roommate|caregiver)(?:['’]s)?`;
/** Someone else on the line, unless the line is about them: a child's mother, a mother's newborn. */
const PARENT = String.raw`(?:(?:step-?)?(?:mom|mum|mother)|maternal|parents?|guardian|nana|grand(?:mother|father|ma|pa)|MOC|FOC|recipient)(?:['’]s)?`;
const NEWBORN = String.raw`(?:baby|newborn|neonate|infant|twin(?: [ab])?)(?:['’]s)?`;
/** The only words that may stand between one of these and its number, on one line. */
const link = (more = "") =>
  String.raw`(?:[ \t:=~≈<>(-]|\b(?:wt|approx|est|calc)\.|\b(?:from|body|weight|wt|bw|is|was|of|at|a|total|about|approx(?:imately)?|around|over|up|to|est(?:imated)?|calc(?:ulated)?|weigh(?:s|ing|ed)?${more})\b)*(?:\d+(?:\.\d+)?[ \t]*[-–][ \t]*)?`;
const NOW_WORDS = "now|currently|current|actual|measured|today|TBW";
const leads = (words: string, more?: string) => new RegExp(String.raw`(?<!\w)${words}(?!\w)${link(more)}$`, "i");
const BASIS_LEAD = leads(BASIS, "|mass|now|currently|current|today|measured");
const THING_LEAD = leads(ORGAN, "|now|currently|current|today|measured");
const PARENT_LEAD = leads(PARENT, `|${NOW_WORDS}`);
const RELATIVE_LEAD = leads(String.raw`(?<!\b(?:per|(?:weight|wt) from)[ \t]+)${RELATIVE}`, `|donat(?:es|ed|ing)|donor|kidney|liver|${NOW_WORDS}`);
const NEWBORN_LEAD = leads(NEWBORN, `|${NOW_WORDS}`);
const PAST_LEAD = leads(`(?:${EARLIER}|${CHANGED})`, "|documented|recorded|charted|listed|known|reported|noted|as|lists?|shows?|says?|more|than|for");
/** S-485: "88 kg last year", "84 kg in clinic 6 months ago". */
const PAST_TIME = /^[ \t]*\(?(?:(?:in|at|per)[ \t]+(?:the[ \t]+)?(?:clinic|office|PCP|visit|hospital)[ \t]+)?(?:last[ \t]+(?:year|month|spring|summer|fall|winter)|(?:an?|one|two|three|few|\d{1,2})[ \t]+(?:weeks?|wks?|months?|mos?|years?|yrs?)[ \t]+(?:ago|prior|earlier)|(?:in|from)[ \t]+(?:19|20)\d\d)\b/i;
/** S-485: "ideal vs actual 60 kg vs 82 kg": which number is which is not said for sure. */
const PAIR_LEAD = leads(`(?:${BASIS}(?: (?:body )?(?:weight|wt))?[ \\t]*(?:vs\\.?|versus|/|and|&)[ \\t]*(?:${NOW_WORDS})|(?:${NOW_WORDS})(?: (?:body )?(?:weight|wt))?[ \\t]*(?:vs\\.?|versus|/|and|&)[ \\t]*${BASIS})`);
/** S-485: "now down to 90 kg" is the weight now; "wants to get down to 90 kg" and ", down to 90 kg by summer" are not. */
const DOWN_TO = /\bdown to[ \t]*(?:about[ \t]+|~)?$/i;
/** "now down to 70 kg goal". */
const AIM_AFTER = /^[ \t]*(?:goal|target)\b/i;
const FROM_NUMBER = /^[ \t]*from[ \t]+(?:about[ \t]+|~)?\d/i;
/** An aim, or someone else's or another kind of weight, earlier in the sentence. */
const NOT_MINE = new RegExp(String.raw`(?<!\w)(?:${BASIS}|${ORGAN}|${RELATIVE}|${PARENT}|${NEWBORN}|traction|limit|plan(?:s|ned)?|aim(?:s|ing)?|hop(?:es?|ing)|wants?)(?!\w)(?:(?![;\n]|\.\s)[^])*$`, "i");
const DONOR_LEAD = leads("donor");
/** S-751: a number opens an age only where it is whole ("2.5 yo" is no 5), and may have a decimal. */
const WHOLE = String.raw`(?<!\w|\d\.)`;
const DECIMAL = String.raw`(?:\.\d{1,2})?`;
/** S-756: the one list of month words. "m/o" says old by itself. */
const MONTH_WORDS = String.raw`m\/o|m\.o\.?|mths?|mos?|months?`;
/** What may not follow "45M": "18 m/o", "12 m.o." and "11m M" are months. */
const NO_MONTHS = String.raw`(?!\w|[/.]o\b|[ ]+[mf]\b)`;
/** The ages of a child as they are spoken. */
const SPOKEN = "(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|(?:thir|four|fif|six|seven)teen)";
/** A child or teenager, by age or word. */
const KID = new RegExp(String.raw`(?<!ty[ -])\b${SPOKEN}[ -](?:(?:years?|yrs?)[ -]old\b|yo\b|y\/o\b)|${WHOLE}(?:\d|1[0-7])${DECIMAL}[ -]?(?:yo|y\/o|y\.o\.?|yrs?|years?|y)(?:[ -]?old)?(?: ?[mf](?![/&]))?(?!\w)(?![ \t]+(?:ago|after|post))|${WHOLE}(?:\d|1[0-7])[mf]${NO_MONTHS}|\b(?:toddler|child|(?<!\b(?:baby|newborn|neonate|infant|preemie|twin) )(?:boy|girl))\b`, "i");
const KG = String.raw`(?<![\d.])\d{1,3}(?:\.\d+)?[ \t]?(?:kg|kilos?|lbs?|pounds?)\b`;
const HIS = String.raw`(?:(?:his|her|the|(?:pt|patient)['’]?s|legal|foster|bio(?:logical)?|birth|adoptive|step)[ \t]+)*`;
/** A child's line: the number in a parent's words, up to the comma or the child's own age ("110 kg dad with 6 yo 22 kg"). */
const STATES = "bedside|present|consent|says|states|reports";
const THEIRS = new RegExp(
  String.raw`(?<!\w)(?<!\b(?:per|from)[ \t]+)(?:(?!step|father|dad)${RELATIVE}(?!\w)(?:(?!${STATES})[^,;.\n])*|(?:(?:step-?)?(?:father|dad)|${PARENT})(?!\w)(?:(?!${STATES}|${KID.source})[^,;.\n])*)$`,
  "i",
);
/** A grown relative right before a number, their age between or not ("mom 31F, 82 kg", "dad 40M (110 kg"). */
const KIN = String.raw`(?<!\w)(?<!\b(?:per|from)[ \t]+)(?!recipient)(?:${RELATIVE}|${PARENT})(?!\w)[ \t,:=(]*(?:(?:is|aged?|an?)[ \t:]+)*(?:(?<=\b(?:is|aged?)[ \t]+)\d\d[ \t,]+)?`;
const TENS = "(?:eighteen|nineteen|(?:twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)(?:[ -](?:one|two|three|four|five|six|seven|eight|nine))?)";
const AGE = String.raw`(?:(?:1[89]|[2-9]\d)${DECIMAL}|${TENS})[ -]?(?:(?:yo|y\/o|y\.o\.?|yrs?|years?|y)(?:[ -]old)?[ ]?(?:female|male|woman|man|lady|[mf])?(?!\w)|[mf]${NO_MONTHS})`;
const GROWN_AGE = String.raw`${AGE}[ \t,)(]*(?:G\d+ ?P\d+[ \t,(]*)?`;
const KIN_BY = new RegExp(String.raw`${KIN}(?:${GROWN_AGE})?(?:(?:is|wt|weight|weighs)[ \t:]+)*$`, "i");
/** A relative who is no parent of the patient's child, their age between or not: "70M TKA, wife 68F 82 kg", "wife, 82 kg". */
const RELATIVE_BY = new RegExp(String.raw`${KIN.replace(`|${PARENT}`, "")}(?:${GROWN_AGE})?(?:(?:is|wt|weight|weighs)[ \t:]+)*$`, "i");
/** What says that a relative is only there, or whose words these are. */
const ONLY_THERE = String.raw`[ \t]+(?:at bedside|here|present|in room|says?|states?|reports?|asks?|wants?|refuses|anxious|worried|aware|holding|consent\w*|signed|guardian|hx|history|dx|died|waiting|driving)\b`;
/** "82 kg mom", not "62 kg, mom at bedside" or "62 kg mom 82 kg". */
const KIN_AFTER = new RegExp(
  String.raw`^[ \t]*(?:${AGE}[ \t]+)?${HIS}(?!recipient)(?:${RELATIVE}|${PARENT})(?!\w)(?!${ONLY_THERE}|[ \t,(]*(?:${GROWN_AGE})?(?:(?:is|wt|weight|weighs)[ \t:]+)*(?:[4-9]\d|\d{3})(?:\.\d+)? ?(?:kg|lb|kilo|pound))`,
  "i",
);
/** S-691: "82 kg wife, 90 kg husband". Of "62 kg wife 82 kg" neither is sure. */
const RELATIVE_AFTER = new RegExp(String.raw`^[ \t]*(?:${AGE}[ \t]+)?${HIS}${RELATIVE}(?!\w)(?!${ONLY_THERE})`, "i");
/** So "70M TKA 82 kg husband RN" keeps his: a number is the relative's when it opens its part of the line, or they close it. */
const OPENS = /(?:^|[,;.\n(]|\b(?:with|by))[ \t]*$/i;
/** The same with their age before it, on a line that has another age. */
const OPENS_AGED = new RegExp(String.raw`(?:^|[,;.\n(]|\s-|\b(?:with|by))[ \t]*${AGE}[ \t,]*$`, "i");
const CLOSES = new RegExp(String.raw`^[ \t]*(?:${AGE}[ \t]+)?${HIS}(?:${RELATIVE}|${PARENT})[ \t]*(?:$|[,;.)\n])`, "i");
/** ", 82 kg wife here": either of them. */
const EITHERS = new RegExp(String.raw`^[ \t]+${HIS}(?:${RELATIVE}|${PARENT})(?!\w)${ONLY_THERE}`, "i");
/** "mom obese, 120 kg", "wife diabetic 82 kg", "mom with OSA, 120 kg". */
const KIN_ILL = new RegExp(String.raw`${KIN}(?:${GROWN_AGE})?(?:obese|heavy|diabetic|smoker|pregnant|(?:with|w\/|has)(?!\w)[^,;.\d\n]*)[ \t,(]*(?:(?:is|wt|weight|weighs)[ \t:]+)*$`, "i");
/** S-760: of these a relative who is no parent is never the patient, whatever the line is about: "C/S, sister obese, 82 kg". */
const RELATIVE_ILL = new RegExp(String.raw`${KIN.replace(`|${PARENT}`, "")}(?:${GROWN_AGE})?(?:obese|heavy|diabetic|smoker|pregnant)[ \t,(]*(?:(?:is|wt|weight|weighs)[ \t:]+)*$`, "i");
/** S-809: "C/S 41F, dad with OSA 130 kg"; after a comma ("husband with her, 82 kg") it is hers. */
const RELATIVE_WITH = new RegExp(String.raw`${KIN.replace(`|${PARENT}`, "")}(?:${GROWN_AGE})?(?:with|w\/|has)(?!\w)(?![ \t]+(?:her|him|pt|patient)\b)[^,;.\d\n]*[ \t(]*(?:(?:is|wt|weight|weighs)[ \t:]+)*$`, "i");
/** "wife Linda, 82 kg": the relative's name. */
const KIN_NAME = new RegExp(String.raw`(?<!\w)((?:${RELATIVE}|${PARENT})[ \t]+)(\[NAME\][ \t]*|(?:\(?\p{L}[\p{L}'’-]+\)?[ \t]*){1,2})`, "giu");
const unnamed = (text: string) =>
  text.replace(KIN_NAME, (_, who: string, next: string) => {
    if (/^\[/.test(next)) return who + " ".repeat(next.length);
    let name = true;
    return who + next.replace(/\S+/g, (w) => ((name &&= /^\(?\p{Lu}\p{Ll}/u.test(w) && mayBeName(w.replace(/[()]/g, ""))) ? " ".repeat(w.length) : w));
  });
const theirWeight = (gap = "") => String.raw`(?:(?:(?:wt|weight|weighs)[ \t:]+)?[\d.]+ ?(?:kgs?|kilos?|lbs?|pounds?)[ \t${gap}]+)?`;
const THEIR_WEIGHT = theirWeight();
/** "77M granddaughter 8 yo": the first age is the patient's. */
const SMALL_ONE = String.raw`(?<=son|daughter|dtr|niece|nephew)[ \t,(]*(?:is[ \t]+)?\d{1,2}[ -]?[ymwd]`;
/** S-662, S-706: a relative's own age: "mom 28F", "wife is 68 yo", "28F mom", "31F 82 kg mom". With a comma it may be the patient's. */
const agesOf = (who: string, gap: string) =>
  new RegExp(
    // S-817: "stepson 40M" is that person's age.
    String.raw`(?=[\d[tfse])(?<=(?<!\w)(?!recipient)(?:${who})(?!\w)[ \t:=(${gap}]*(?:(?:is|aged?|an?)[ \t:]+)*${theirWeight(gap)})(?:${AGE}|\[AGE>89\])|\b${AGE}(?=[ \t(]+${THEIR_WEIGHT}${HIS}(?!recipient)(?:${who})(?!\w)(?!${ONLY_THERE}|[ \t,(]*${AGE}|${SMALL_ONE}))`,
    "gi",
  );
const [RELATIVES_AGE, KIN_AGES] = [agesOf(RELATIVE, ""), agesOf(`${RELATIVE}|${PARENT}`, ",")];
/** "71F wife, 54M lap chole": her age may stand on either side of her. */
const EITHER_AGE = new RegExp(String.raw`\b${AGE}[ \t(]+${THEIR_WEIGHT}${HIS}${RELATIVE}[ \t]*,[ \t]*${AGE}`, "i");
/** S-485: a child's transplant line that names a donor: the number in the donor's words is not the child's. */
const DONOR_BY = new RegExp(
  // "living donor kidney transplant 18 kg", "donor site thigh, 21 kg" name the child's own operation, unless a relative follows.
  String.raw`\bdon(?:ors?(?![ \t]+(?:sites?|(?:[a-z]+[ \t]+){0,3}(?:transplant\w*|tx|txp))\b(?![^;\n]*\b(?:${RELATIVE}|${PARENT})(?!\w)))|at(?:es|ed|ing))\b[^;\n]*$`,
  "i",
);
/** "living donor kidney transplant, 90 kg dad". */
const DONOR_KIN = new RegExp(String.raw`^[ \t]*(?:${RELATIVE}|${PARENT})(?!\w)`, "i");
const DONOR_AFTER = /^[^\d,;\n]*\bdonor\b(?![ \t]+sites?\b)/i;
/** "donor (father) 90 kg", "donor is dad, 90 kg": the donor's, whoever the line is about. */
const DONOR_IS = new RegExp(String.raw`\bdonor\b[^\d;\n]{0,20}(?<!\w)(?:${RELATIVE}|${PARENT})\)?[ \t,:]*$`, "i");
const YOUNG = /\b(?:pediatric|peds|paeds|paediatric)\b/i;
/** S-485: "cefazolin 3 g if >120 kg", "weight limit of the bed 300 kg": a rule or a load, nobody's weight. */
const RULE_LEAD = new RegExp(
  [
    String.raw`(?<![-=])[<>≥≤]=?`,
    String.raw`\blimit\b[^\d,;\n]{0,25}`,
    // "if under 50 kg", "for weight over 120 kg", "LMA 4 above 50 kg".
    String.raw`\b(?:if|when|unless|for|patients?|pts)\b[^\d,;\n]{0,25}\b(?:under|over)`,
    String.raw`\b(?:above|below|(?:less|more|greater|heavier|lighter) than|at least)`,
    // "doses assume 70 kg", "max dose for 70 kg adult", "dose cap at 70 kg", "minimum weight 40 kg for this device".
    String.raw`\b(?:assum(?:e|es|ing)|max(?:imum)? dose (?:for|at)|cap(?:ped|s)? at|(?<!(?:weight|wt|now|currently|today|went|gone|is|['’]s|back|crept|creeping|increased|risen|rose|climbed|gained|weighs)[ \t]+)up to(?!.*\bfrom\b)|min(?:imum)? (?:weight|wt)|(?:weight|wt) (?:over|under|above|below))(?:[ \t]+(?:an?|of|is))?`,
    // "use 70 kg for dosing".
    String.raw`\b(?:use|using)(?:[ \t]+(?:an?|(?:weight|wt)(?:[ \t]+of)?))?`,
    // "acetaminophen 1 g over 50 kg", "3 g ancef over 120 kg".
    String.raw`\d ?(?:g|gm|grams?|mg|mcg|units?)[ \t]+(?:(?!(?:now|wt|weight|weighs|is|pt|patient)\b)[a-z][a-z/-]*[ \t]+){0,2}(?:over|under)`,
  ].map((x) => `(?:${x})[ \\t]*$`).join("|"),
  "i",
);
/** "for 120 kg or more", "when 120 kg or greater". */
const RULE_TAIL = /^[ \t]*(?:dummy|manikin|mannequin)\b|^[ \t]*(?:or|and)[ \t]+(?:more|greater|over|above|less|under|below|heavier|lighter)\b|^[ \t]*(?:or|and)[ \t]+up(?=[ \t]*(?:$|[,;:.)\n]|(?:gets?|gives?|needs?|takes?|use)\b))/i;
/** S-696: "manikin 70 kg, sim day", and a glucose ("BG 95 lb"); "BG Smith 3.1 kg" and "BG 3.1 kg" are a baby girl. */
const MANIKIN = /\b(?:man+[ei]kin|mannequin|dummy|sim(?:ulator|ulation)?(?:[ \t]+(?:day|lab|case|man))?)\b[^\d,;.\n]*$/i;
const GLUCOSE = /\bbg[ \t:]*$/i;
/** "standard 70 kg adult": anybody's. "TKA spinal standard 82 kg" is the patient's. */
const ANYBODY_LEAD = /\bstandard[ \t]*(?:of[ \t]+)?$/i;
/** "dose for standard 70 kg", "propofol 140 mg (average 70 kg)": anybody's; "clinic weights average 82 kg" is the patient's. */
const ANYBODY = /\b(?:for|per)[ \t]+(?:an?[ \t]+|the[ \t]+)?standard[ \t]*(?:of[ \t]+)?$|(?<!\b(?:weights?|wt|scale)\b[^,;.\n]*)\b(?:average|typical)[ \t]*(?:of[ \t]+)?$/i;
const ANYBODY_TAIL = /^[ \t]*(?:adults?|m[ae]n|wom[ae]n|males?|females?|persons?|patients?|pts?|dos(?:e|es|ing))\b/i;
/** "up to 120 kg now", "up to 120 kg on admission": the patient's, not a rule. */
const UP_TO_NOW = /^[ \t]*(?:now|today|currently|this morning|on admission)\b/i;
/** "50-70 kg", "80 to 85 kg": which of them it is, is not said. */
const RANGE_LEAD = /\d(?:[-–]|[ \t]+(?:to|or)[ \t]+)$|\bbetween[ \t]+\d[\d.]*[ \t]+and[ \t]+$/i;
/** The line says itself that the weight is not known. */
const UNKNOWN = /\b(?:weight|wt)[ \t:]*(?:is[ \t]+)?(?:unknown|unclear|not known|unavailable)\b|\bunknown (?:weight|wt)\b|\bno (?:weight|wt)(?=[ \t]*(?:$|[,;.\n]|(?:yet|available|on file|recorded)\b))/i;
/** "60 kg / 82 kg ideal / actual": which number is which is not said for sure. */
const PAIR = `(?:${BASIS}|${NOW_WORDS})`;
const PAIR_TAIL = new RegExp(String.raw`\d ?(?:kg|lbs?)[ \t]*(?:vs\.?|/|and|&)[ \t]*[\d.]+ ?(?:kg|lbs?)[ \t]*\(?${PAIR}[ \t]*(?:vs\.?|/|and|&)[ \t]*${PAIR}(?!\w)`, "i");
const NOW_LEAD = leads(`(?:${NOW_WORDS})`);
const WEAK_LEAD = leads("(?:admission|admit|(?:pre|post)[- ]?op|last(?=[ \\t]+(?:weight|wt)))");
/** A change beside the patient's weight: "3 kg over dry weight", "2 kg off", "up 4 kg", "30 lb weight loss". */
const CHANGE_TAIL = /^[ \t]*(?:removed\b|(?:over|above|below|under)[ \t]+(?:(?:his|her|their|the|est(?:imated)?)[ \t]+)?(?:EDW|dry|IBW|baseline|target|goal|last|usual)\b|(?:off|up|over|removed|pulled|heavier|lighter|fluid|UF|(?:(?:weight|wt|lift|lifting)[ \t]+)?(?:restriction|limit))(?=[ \t]*(?:$|[,;.)\n]|(?:from|since|with|on|at|by|today|yesterday|removed|removal)\b))|(?:of[ \t]+)?(?:skin |skeletal )?traction\b|(?:(?!(?:for|with|after|has)\b)[a-z]+ ){0,2}(?:weight|wt)[ \t]+(?:loss|gain)\b(?! (?:surgery|clinic)))/i;
const CHANGE_LEAD = /(?:\b(?:(?<!follow[- ]?)up|net|by|removed|pulled|took off)|\+)[ \t]*(?:about |~)?$/i;
/** "wt 82 kg"; asked only after the leads above, so never "prev wt" or "dry weight". */
const WEIGHT_LEAD = leads("(?:weight|wt|weighs)");
/** A label after the number ends its phrase ("60 kg IBW"), or goes on to a number that may be its own. */
const tails = (words: string) =>
  new RegExp(String.raw`^[ \t]*\(?[ \t]*(?:(?:body )?(?:weight|wt) )?${words}(?!\w)[ \t]*(?:(?:body )?(?:weight|wt|bw)\b)?[ \t]*(?=$|[,;)\n|/]|\.(?:\s|$)(?! ?c\/s)|\d|[(=]|[-–][ \t]*(?:(?:body )?(?:weight|wt)\b|TBW\b|\d+(?:\.\d+)? ?(?:kg|lb))|(?:since|over|in|on|with|after|from|and)\b)`, "i");
const NOW_TAIL = tails(`(?:${NOW_WORDS}|this morning)`);
const ACTUAL_TAIL = tails("(?:TBW|actual)");
const BASIS_TAIL = tails(BASIS);
/** These mean nothing else, whatever follows: "60 kg IBW GETA", "70 kg dry weight for HD". */
const LABEL_TAIL = new RegExp(
  String.raw`^[ \t]*\(?[ \t]*(?:(?:IBW|LBW|LBM|PBW|FFM|EDW|adjBW)|${BASIS}[ \t]+(?:body[ \t]+)?(?:weight|wt|bw|mass)|${EARLIER}[ \t]+(?:weight|wt))(?!\w)[ \t]*`,
  "i",
);
/** "130 kg lost 20 kg": the number after the verb is the change. */
const VERB_TAIL = /^[ \t]*(?:lost|gained|gain|down|used to)\b/i;
const PAST_TAIL = tails(`(?:${EARLIER}|lost|gain(?:ed)?|loss)`);
const BORN_ON = /^[ \t]*born[ \t]+(?:in|on|at)\b/i;
const BABY_TAIL = tails(`(?:${OF_BABY})`);
const THING_TAIL = new RegExp(String.raw`^[ \t]*(?:(?!(?:with|for|has|and)\b)[a-z]+ ){0,2}(?:${THING}(?!\w)|(?:kidney|liver|ascites|fluid) (?:removed|drained|off)\b)`, "i");
/** The label after this number has a number of its own: with a unit it could belong to either, without one it is the label's. */
const OWN_NUMBER = /^[ \t:=~≈(]*\d{1,3}(?:\.\d{1,2})?(?![\d.]|[ \t]*(?:cm|m|mL|cc|L|%|yo|y\/o)(?!\w))(?:[ \t]*(kg|kgs|kilograms?|lbs?|pounds?)\b)?/i;
const ANY_NUMBER = /^[ \t:=~≈<>(]*\d(?!\d{3})()/;
const ADULT = new RegExp(String.raw`${WHOLE}(?:(?:1[89]|[2-9]\d)${DECIMAL}|${TENS})[ -]?(?:(?:yo|y\/o|y\.o\.?|yrs?|years?)(?: ?[mf](?![/&]))?(?!\w)|y[ ]?[mf](?!\w)|[mf]${NO_MONTHS})`, "i");
const LABEL_ONLY = new RegExp(String.raw`^(?:${BASIS}|${EARLIER}|${ORGAN}|${RELATIVE}|${PARENT}|${NOW_WORDS})?(?: ?(?:body )?(?:weight|wt))?:?$`, "i");
/** A label alone on its line leads the number on the next one, blank lines between or not. */
function labelled(text: string, from: number, at: number): string {
  const start = Math.max(from, at - 60);
  const before = text.slice(start, at);
  const lines = before.split("\n");
  if (lines.length < 2 || lines.at(-1)!.trim()) return before;
  let i = lines.length - 2;
  while (i > 0 && !lines[i].trim()) i--;
  const whole = i > 0 || start === 0 || text[start - 1] === "\n";
  const label = lines[i].trim().replace(/\s+/g, " ");
  return whole && label && LABEL_ONLY.test(label) ? `\n${label} ` : before;
}
const CHILD = /(?<!\w|\d\.)(?:\d|1[0-7])(?:\.\d{1,2})?[ -]?(?:yo|y\/o|y\.o\.?|yrs?|years?|y)(?: ?[mf](?![/&]))?(?!\w)|\b\d{1,3}[ -]?(?:mo|mos|m\/o|mths?|months?|wks?|weeks?|days?)[ -]?(?:old)?\b|\b(?:neonate|newborn|infant|toddler|child|boy|girl)\b/i;

/**
 * S-669: whose case a line is that speaks of a baby or child and of a grown person. Decided once for the whole line, from
 * short closed lists: the wrong person's weight is a dose twenty times too large, an empty box is safe.
 */
/** Operations only a newborn or an infant has. */
const BABY_OP =
  /\b(?:TEF|(?:tracheo-?o?esophageal|TE) fistula|[a-z]+ atresia|gastroschisis|omphalocele|PDA|NEC|CDH|diaphragmatic hernia|pylor(?:ic|omyotomy)|(?:myelo)?meningocele|spina bifida|imperforate an(?:us|al)|anoplasty|PUV|norwood|glenn|arterial switch|TGA|HLHS|cleft (?:lip|palate)|kasai|hirschsprung\w*|meconium ileus|craniosynostosis|frenotomy|tongue[- ]tie|ROP laser|laser (?:for )?ROP)\b/i;
/** A mother's operation or a birth's trouble. A bare "laceration", "hematoma" or "uterine inversion" may be somebody else's. */
const MOTHER_OP =
  /\b(?:c\/s|c-?section|(?<!\b(?:frozen|cross)[- ])section|(?:c-?|post-?)?cesarean|caesarean|labou?r|pph|post-?partum h(?:a)?emorrhage|(?:uterine )?(?:atony|rupture)|bakri(?: balloon)?|b-?lynch|p?p?tl|btl|tubal|d ?(?:&|\+|and) ?[ce]|(?:retained )?(?:poc|placenta\w*)|hysterectomy|uterine artery emboli[sz]ation|episiotomy(?: hematoma)?|(?:perineal|vaginal|labial|cervical|sulcal|degree)[ \t]+tears?|(?:perineal|vaginal|vag|labial|cervical|sulcal|degree)[ \t]+(?:lac\w*|repair|hematoma)|cerclage|n?svd|tolac|vbac|(?:forceps|vacuum|vaginal)[ \t]+(?:assisted[ \t]+)?(?:deliver\w*|extraction|birth)|exit procedure|fetoscopic|(?:epidural )?blood patch|pdph|(?:i ?& ?d[ \t]+)?(?:mastitis|breast abscess)(?:[ \t]+i ?& ?d)?)(?!\w)/i;
const MOTHER_STATE = /\bg\d+ ?p\d|\b(?:post-?partum|ppd ?#?\d*|pregnan\w*|gravid|parturient|iup|l&d|uterine inversion|macrosomia)\b/i;
/** A chart's words for a newborn or an infant. "Baby" alone is also a family's word, and "twin" or "BB" may be neither. */
const NEWBORN_WORD = /\b(?:newborn|neonat(?:e|al)|infant|pree?m(?:ie|ature)?|preterm|DOL ?#?\d+|ex-? ?\d\d ?-?w(?:ee)?ks?|\d\d ?-?weekers?)\b(?!['’]s?\b|[- ](?:size|team|resus\w*|warmer|beats?|atrial|ventricular|contractions?|complex\w*|menopause))/i;
const BABY_AGE = new RegExp(String.raw`${WHOLE}(?:\d{1,2}[ -]?(?:days?|do|d\/o)|1?\d${DECIMAL}[ -]?(?:wks?|weeks?|wo|w\/o(?=[ \t]*(?:old|[mf]\b|,)))|[1-3]?\d${DECIMAL}[ -]?(?:${MONTH_WORDS}|m(?=[ ]+[mf]\b)|(?<=\d)mo[mf])|(?<!ty[ -])${SPOKEN}[ -](?:day|week|month)s?(?=[ -]old))(?:[ -]?(?:old|o))?\b(?![ \t]+(?:ago|post|after|s\/p|pregnan|labou?r|of\b))`, "i");
/** "BG", "NB" and "twin A" of a nursery's list; not "BG 95", a glucose. */
const CHART_BABY = /\b(?:bg(?![ :]*\d{2,3}\b(?! ?(?:k?gs?|lbs?|gms?|grams?)\b))|nb|twin [ab])\b/i;
const BABY_WORD = /\b(?:baby ?(?:boy|girl)?|bb|bg|nb|twins?(?: [ab])?)\b/i;
const PARENT_WORD = /\b(?:(?:step-?)?(?:mom|mum|mother|dad|father)|maternal|parents?|nana|aunt|uncle|grand(?:mother|father|ma|pa)|guardian|MOC|FOC)\b/i;
const FATHER = /\b(?:(?:step-?)?(?:dad|father)|foc|grand(?:father|pa))\b/i;
/** A baby only spoken of ("breastfeeding", "newborn at home", "baby aspirin"), and how a baby came to be born. */
const ONLY_SAID =
  /\b(?:breast-?(?:feeding|fed)|nursing)(?:[ \t]+(?:(?:an?|her|the)[ \t]+)?(?:infant|baby|newborn))?\b|\bha[sd][ \t]+(?:an?[ \t]+)?(?:baby|newborn|infant)\b|\b(?:infant|baby|newborn)[ \t]+(?:at home|doing well|aspirin)\b|\b(?:born|delivered)[ \t]+(?:by|via|vaginally|to(?=[ \t]+(?:an?[ \t]+)?(?:\d\d|g\d|mom|mother)))[^,;.\n]*|\b(?:mom|mother|dad|father)[ \t]+(?:had|hx|history)\b|\bas (?:an? )?(?:newborn|neonate|infant|baby|preemie)\b|\b(?:hx|h\/o|history)(?: of)?[ \t]+(?:preterm|prematur\w*|neonatal|pree?mie)\b/gi;
/** "8 yo ex-preemie": the patient's own history. */
const EX_PREEMIE = /\b(?:ex|former)[- ]?(?:pree?m\w*|\d\d ?-?w\w*)/gi;
/** Words that name no operation: people, a birth and why or how it went, the anesthetic, small words. Anything else left on a line may name one. */
const NO_OPERATION =
  /\b(?:failure to progress|arrest of \w+|nuchal cord|(?:delayed )?cord (?:gas(?:es)?|clamping)|skin[- ]to[- ]skin|pre-?eclampsia|pre-?e|eclampsia|hellp|nr?fht|nrfhr|ftp|cpd|fetal distress|decels?|abruption|previa|macrosomia|category|methergine|hemabate|pitocin|oxytocin|txa|ebl|qbl|npo|retained|products|ml|units?|given|fine|stable|doing|vtx|\d[\w.:/]*|g\d+ ?p\d+|kgs?|kilo\w*|lbs?|pounds?|oz|gms?|g|grams?|wks?|weeks?|weekers?|mos?|months?|days?|years?|old|yo|y\/o|[mfab]|male|female|wom[ae]n|m[ae]n|lady|do|d\/o|boy|girl|baby(?:boy|girl)?|bb|bg|nb|twins?|triplets?|newborn|neonat(?:e|al)|infant|child|toddler|pree?m(?:ie|ature)?|preterm|term|ex|dol|(?:step-?)?(?:mom|mum|mother|dad|father)|maternal|parents?|nana|aunt|uncle|grand(?:mother|father|ma|pa)|guardian|moc|foc|wt|weigh\w*|vigorous|viable|healthy|well|crying|just|recently|born|deliver\w*|birth|out|apgars?|nicu|nursery|breech|vertex|transverse|iugr|sga|lga|bedside|home|here|present|anxious|worried|aware|consent\w*|signed|mh|susceptible|holding|with|and|for|after|s\/p|of|on|in|at|to|the|her|his|an?|is|now|today|yesterday|prior|previous|expected|est(?:imated)?|efw|pt|patient|repair|repeat|manual|removal|placement|actual|emergen\w*|urgent|stat|crash|primary|bleeding|asa|under|spinal|epidural|cse|geta?|ga|general|mac|lma|rsi|post-?partum|ppd\d*|pregnant|or|rm|room)(?!\w)/gi;
const [MOTHER_OPS, MOTHER_STATES] = [MOTHER_OP, MOTHER_STATE].map((x) => new RegExp(x.source, "gi"));
const CLAUSE = /[,;.\n]|\s[-/|]\s/;
/** "T&A", "I+D", looked for before NO_OPERATION takes the single letter A. */
const TWO_LETTERS = /\b(?:(?!l ?& ?d)[a-z] ?[&+] ?[a-z]|t and a)\b/i;
const namesMore = (part: string) => {
  const left = part.replace(MOTHER_OPS, " ");
  return TWO_LETTERS.test(left) || /[a-z]{2,}/i.test(left.replace(NO_OPERATION, " "));
};
const TEEN_GIRL = /\b1[2-7][ -]?(?:yo|y\/o|year old)?[ ]?f\b/i;
/** The line's first person, after a time or a room. */
const opensWith = (words: RegExp, text: string) => new RegExp(String.raw`^\W*(?:(?:OR|Rm|Room)[ \t]*#?\d+\W+|\d{3,4}[ \t]+)?(?:${words.source})`, "i").test(text);
/** "baby 3.4 kg to OR", "to OR: baby 3 kg". */
const BABY_TO_OR = /\b(?:baby|newborn|neonate|infant|twin|preemie)\b(?:[^,;.\n]|\.\d)*,? to (?:the )?OR\b|\bto (?:the )?OR\W+(?:[\d.]+ ?k?g )?(?:baby|newborn|neonate|infant|twin|preemie)\b/i;
const upTo = (words: RegExp, text: string) => text.slice(0, Math.max(0, text.search(words)));
const onFrom = (words: RegExp, text: string) => text.slice(Math.max(0, text.search(words)));

/**
 * "young", "grown", "unsaid" (two people and nothing that says whose case it is), or undefined: one person. `small` and
 * `big`: the line has a weight under 20 kg, or of 20 kg and more, that could be a patient's.
 */
function whoseCase(typed: string, small: boolean, big: boolean): "young" | "grown" | "unsaid" | undefined {
  let text = typed.replace(ONLY_SAID, " ");
  const parent = PARENT_WORD.test(text), adult = ADULT.test(text);
  // "16F C/S": the mother herself.
  const kid = KID.test(text) && !(!parent && TEEN_GIRL.test(text) && MOTHER_OP.test(text));
  if (kid || (adult && !small && !parent && !BABY_OP.test(text))) text = text.replace(EX_PREEMIE, " ");
  const its = text.search(BABY_OP), hers = text.search(MOTHER_OP), at = hers >= 0 ? hers : text.search(MOTHER_STATE);
  const charted = NEWBORN_WORD.test(text) || BABY_AGE.test(text);
  // S-690: the only age is a parent's ("hernia repair, mom 31F 82 kg"), and the operation is not hers.
  const child = parent && !kid && at < 0 && adult && !ADULT.test(text.replace(KIN_AGES, " ")) && namesMore(text);
  const baby = child || NEWBORN_WORD.test(text) || /\bbaby/i.test(text) || (its >= 0 && (parent || charted || CHART_BABY.test(text))) || (parent && !kid && (BABY_AGE.test(text) || CHART_BABY.test(text))) || (small && (its >= 0 || charted || BABY_WORD.test(text)));
  // One weight, and nobody else spoken of who could have it, or it follows the patient the line opens with.
  if (!small && !parent && !(its >= 0 && hers < 0 && baby) && (opensWith(ADULT, text) || opensWith(KID, text))) return undefined;
  if (!(small && big) && !(baby && (big || adult || at >= 0)) && !(small && adult && kid)) return small && baby ? "young" : undefined;
  // The baby's operation, unless the mother's comes first. "Baby" and "31F" without "mom" may be two patients.
  if (its >= 0 && baby) return !big || ((hers < 0 || its < hers) && (charted || parent)) ? "young" : "unsaid";
  // The parent is only named beside a baby or child whose line it is.
  if (hers < 0 && parent) {
    const own = upTo(PARENT_WORD, text), theirs = onFrom(PARENT_WORD, text);
    if (charted && (opensWith(NEWBORN_WORD, text) || opensWith(BABY_AGE, text)) && !namesMore(theirs) && (at < 0 || namesMore(own))) return "young";
    if ((kid || (charted && FATHER.test(text) && !/\bmo(?:m|ther)\b/i.test(text))) && !namesMore(theirs.split(CLAUSE)[0])) return "young";
  }
  // A baby whose age is written, and a parent of whom only facts are ("2 mo old VP shunt, mom 31F 82 kg"). Two weights are
  // too much to tell apart by that.
  if (at < 0 && parent && !(small && big) && BABY_AGE.test(text) && !namesMore(onFrom(PARENT_WORD, text).split(CLAUSE)[0])) return "young";
  // The mother's operation or state, with no other operation named that could be the baby's.
  if (at >= 0 && !kid) {
    const clear = !BABY_TO_OR.test(text) && !namesMore(small || parent ? text : upTo(at === hers ? MOTHER_OP : MOTHER_STATE, text));
    if (clear) return big || adult || TEEN_GIRL.test(text) ? "grown" : "unsaid";
    // "C/S, neonate 2 do 4.4 kg": her operation, and only the newborn's facts.
    const born = new RegExp(`${NEWBORN_WORD.source}|\\bbaby|${BABY_AGE.source}`, "i");
    return big || adult || hers < 0 || (small && baby && hers < text.search(born)) ? "unsaid" : undefined;
  }
  // "31F lap appy 77 kg, baby 3.4 kg": the patient opens the line with an operation, and none is named after the baby.
  if ((big || adult) && baby && !parent && (opensWith(ADULT, text) || opensWith(KID, text))) {
    const baby = new RegExp(`${NEWBORN_WORD.source}|${BABY_WORD.source}|${BABY_AGE.source}`, "i");
    if (namesMore(upTo(baby, text)) && !namesMore(onFrom(baby, text))) return "grown";
  }
  return "unsaid";
}

/** Within this, two numbers are one weight written twice ("82 kg (180 lb)"). */
const SAME = 0.08;
/** S-485: in one unit they are two weights ("wt 86 kg (stated 80 kg)") unless rounding explains it. */
const SAME_UNIT = 0.02;

type Kind = "now" | "plain" | "thing" | "parent" | "relative" | "newborn" | "unsure" | "weak" | "change" | "rule" | "other";
type Weighed = { kg: number; metric: boolean; words: string; kind: Kind; bw?: boolean; donor?: boolean; its?: boolean; mothers?: boolean };
/** Those that could be a patient's, and so tell a baby from a grown person. */
const couldBeTheirs = (found: Weighed[]) => found.filter((f) => !["change", "rule", "other", "thing", "relative"].includes(f.kind));
const ANOTHER = [PARENT_WORD, NEWBORN_WORD, BABY_WORD, ADULT];
function caseOf(text: string, weighed: Weighed[]) {
  // S-758: "hernia repair 2 mo old, mom 66 kg": beside a child whose age is written, a parent's own weight does not make two patients.
  const theirs = childsAge(text) ? weighed.filter((f) => f.kind !== "parent" && !f.mothers) : weighed;
  const all = theirs.map((f) => f.kg), [least, most] = [Math.min(...all), Math.max(...all)];
  // "4yo 17 kg, wt today 21 kg": a child who grew past 20 kg, not a baby and a grown person.
  if (least < 20 && most >= 20 && most <= 1.5 * least && KID.test(text) && !ANOTHER.some((x) => x.test(text))) return undefined;
  return whoseCase(text, least < 20, most >= 20);
}

const CHILD_YEARS = new RegExp(String.raw`${WHOLE}(?:\d|1[01])${DECIMAL}[ -]?(?:yo|y\/o|y\.o\.?|yrs?|years?|y)(?:[ -]?old)?(?: ?[mf](?![/&]))?(?!\w)|${WHOLE}(?:\d|1[01])[mf]${NO_MONTHS}`, "gi");
const CHILD_OLD = /(?<!\w|\d\.)(?:\d|1[0-7])(?:\.\d{1,2})?[ -]?(?:yo|y\/o|(?:years?|yrs?)[ -]old)\b/i;
/** Whoever has an age in years is no newborn. */
const YEARS = new RegExp(String.raw`${ADULT.source}|${WHOLE}1?\d${DECIMAL}[ -]?(?:yo|y\/o|y\.o\.?|yrs?|years?)(?!\w)`, "i");
const ANY_AGE = new RegExp(String.raw`\[AGE>89\]|${[ADULT, KID, CHILD_YEARS, NEWBORN_WORD, BABY_AGE].map((x) => x.source).join("|")}|${WHOLE}[1-9]\d ?y(?!\w)|\baged?:?[ \t]*\d{1,3}(?!\w)`, "gi");
const over = (from: string, ...ages: RegExp[]) => ages.reduce((t, re) => t.replace(re, (m) => " ".repeat(m.length)), from);
const GROWN_AGES = new RegExp(String.raw`${ADULT.source}|\[AGE>89\]`, "gi");
const [NEWBORN_WORDS, BABY_AGES] = [NEWBORN_WORD, BABY_AGE].map((x) => new RegExp(x.source, "gi"));
/** Without one of these a line speaks of one person. */
const SECOND_PERSON = [PARENT_WORD, NEWBORN_WORD, BABY_WORD, BABY_AGE, BABY_OP, KID];

/** A run of spaces says nothing ("45  yo F"), and a long one is slow to read. */
const LONG_RUN = / {2,}|[ \t]{9,}/g;
const short = (text: string) => text.replace(LONG_RUN, " ");
/** `read` of the text without its long runs, which are put back: every place in the answer is the same as in `text`. */
function onShort(text: string, read: (text: string) => string): string {
  let out = "", at = 0, from = 0;
  const own = read(short(text));
  for (const m of text.matchAll(LONG_RUN)) {
    out += own.slice(at, at + m.index - from) + m[0];
    at += m.index - from + 1;
    from = m.index + m[0].length;
  }
  return out + own.slice(at);
}

/**
 * S-693, S-706: `text` with spaces over every age that is not the patient's, a newborn's word too, from the same answer as
 * the weight. Every reader of an age reads this.
 */
const agesOn = (said: string) => onShort(said, agesOnShort);
function agesOnShort(said: string): string {
  const text = notTheirs(said);
  const two = SECOND_PERSON.some((x) => x.test(text)), theirs = two ? couldBeTheirs(weightsOn(text)) : [];
  const whose = two ? caseOf(text, theirs) : undefined;
  // "5 mo hernia, mom pregnant" has no number that could be hers.
  if (whose === "unsaid" && (ADULT.test(text) || MOTHER_OP.test(text) || theirs.some((f) => f.kg >= 20))) return " ".repeat(text.length);
  // A child's brother or sister too, unless that is the only age on the line ("4 yo sister at bedside").
  const kin = over(text, RELATIVES_AGE), kids = withoutKids(kin);
  const own = [ADULT, KID, BABY_AGE].some((x) => x.test(kids)) ? kids : kin;
  if (whose === "young") return over(own, GROWN_AGES);
  if (whose === "grown") return over(own, NEWBORN_WORDS, BABY_AGES, CHILD_YEARS);
  // A mother alone on the line is the patient ("mother 31F, epidural").
  const alone = over(own, KIN_AGES);
  // "trauma 30M 90 kg, son 6 yo": two patients, or one.
  if (EITHER_AGE.test(text) || (ADULT.test(alone) && CHILD_OLD.test(alone))) return " ".repeat(text.length);
  // S-816: "hysterectomy, mother 78F": she is not the one who has it.
  const never = noBirth(text) && MOTHERS_AGE.test(text) && !opensWith(HER_MOTHER, text);
  const one = never || [ADULT, KID, BABY_AGE].some((x) => x.test(alone)) ? alone : own;
  // "60M hip fx, 3 week old wound": who has years is no newborn.
  return YEARS.test(one) ? over(one, NEWBORN_WORDS, BABY_AGES) : one;
}

/** S-690: a line without the ages of the patient's family, for who looks for a second patient on it. */
export function withoutKin(typed: string): string {
  // Two ages of which neither is told to be the patient's stay: they may be two patients'.
  const text = notTheirs(typed, false, true), own = over(text, KIN_AGES);
  return [ADULT, KID, BABY_AGE].some((x) => x.test(own)) ? own : text;
}

/** The same for a text that names were taken out of: `typed`, the words before that, says whose each age is. */
export function ownAges(text: string, typed = text): string {
  const own = agesOn(typed);
  if (text === typed) return own;
  if (!own.trim()) return " ".repeat(text.length);
  // Whole: the "two year old" of "thirty two year old" is none (S-751).
  const kept = (age: string) => new RegExp(String.raw`(?<!\w|\d\.${/^\d/.test(age) ? "" : "|ty[ -]"})${escape(age.trim())}(?!\w)`, "i").test(own) || (age === "[AGE>89]" && /\b(?:9\d|1[0-4]\d|ninety)/i.test(own));
  return onShort(text, (t) => over(t, THEN, AGO, COLUMNS)).replace(ANY_AGE, (m) => (kept(m) ? m : " ".repeat(m.length)));
}

/**
 * Weight with a unit: "82 kg", "4.2kg", "180 lbs", "154 pounds". Every one in the text is read with the words beside it:
 * an ideal, lean, adjusted, prepregnancy, earlier or fetal weight, an amount lost and a tumor's weight are left out
 * (S-477). A weight said to be the one now is taken first, then the only one left. When two that differ are left, none is
 * taken: an empty box is safer than the wrong weight under a dose.
 */
const DAD = "(?:step-?)?(?:father|dad)";
/** "mom 47F 82 kg", "mom, 82 kg". */
const AGED_PARENT = new RegExp(String.raw`(?<!\w)(?:${DAD}|${PARENT})(?!\w)[ \t,]*(?:(?:is[ \t]+)?${AGE}[ \t,]*)?(?:(?:(?:is|at)[ \t]+)*(?:bedside|here|present)[ \t,]*)?(?:(?:is|wt|weight|weighs)[ \t:]+)*$`, "i");
function weightsOn(text: string): Weighed[] {
  const found: Weighed[] = [];
  let from = 0;
  // A grown patient whose own age is written: a mother or father on the line is somebody else.
  const adults = ADULT.test(text.replace(KIN_AGES, " ")) && !MOTHER_OP.test(text) && !MOTHER_STATE.test(text);
  const childs = !ADULT.test(text) && (CHILD.test(text) || YOUNG.test(text));
  const twoAges = (text.match(new RegExp(ADULT.source, "gi")) ?? []).length > 1;
  const kid = KID.test(text), young = kid || !!childsAge(text), baby = [NEWBORN_WORD, BABY_OP, BABY_AGE, CHART_BABY, /\bbaby/i].some((x) => x.test(text));
  for (const m of text.matchAll(
    /(?<![\w/.]|\d,)(\d{1,3}(?:\.\d{1,2})?|\d{4}(?=\s*g))\s*(kg|kgs|kilograms?|kilos?|lbs?|pounds?|g|gms?|grams?)\b(?!\s*\/(?!\s{2}|\s*(?:\d|[A-Z]BW\b|(?<=\s)(?!(?:min|h(?!\/o)r?|hours?|days?|doses?)\b)[a-z])))/gi,
  )) {
    const n = Number(m[1]);
    const metric = !/^[lp]/i.test(m[2]);
    // "7 lb 4 oz".
    const ounces = /^l/i.test(m[2]) ? Number(/^[ \t]*(\d{1,2})[ \t]*oz\b/i.exec(text.slice(m.index + m[0].length))?.[1] ?? 0) : 0;
    const kg = /^g/i.test(m[2]) ? n / 1000 : metric ? n : (n + ounces / 16) * LB_TO_KG;
    // Grams are a weight only on a baby's line: "preemie 900 g", never "cefazolin 2 g".
    // "born 27 wk 950 g, now 5 kg" is a birth weight.
    if (/^g/i.test(m[2]) && !(baby && n >= 300 && n <= 6500 && !/\bborn\b[^,;\n]*$/i.test(text.slice(0, m.index)))) continue;
    const end = m.index + m[0].length;
    // "1100 G tube", "0900 G-J tube": a time and an operation.
    if (/^g$/i.test(m[2]) && (/^0\d/.test(m[1]) || /^[-/ ]?(?:J[- ]?)?(?:tubes?|button|poem)\b/i.test(text.slice(end)))) continue;
    // A label alone on its line leads the number on the next one, as in a pasted chart column.
    let before = labelled(text, from, m.index);
    // "135 kg today - was 160 kg", "23 kg today - BW 0.9 kg": the word belongs to the number before it.
    const mine = from ? /^[ \t]*(?:now|current|actual|measured|today|TBW)[ \t]*(?:[-–/][ \t]*)?(?=(?:was|BW|last|used)\b)/i.exec(before) : null;
    if (mine) before = before.slice(mine[0].length);
    const after = text.slice(end, end + 60);
    from = end;
    const last = found.at(-1);
    let kind: Kind = "plain";
    /** The label after the number, unless it goes on to a number of its own. */
    const said = (re: RegExp) => {
      const t = re.exec(after);
      return !!t && !OWN_NUMBER.test(after.slice(t[0].length));
    };
    const tail = BORN_ON.test(after) ? null : LABEL_TAIL.exec(after) ?? BASIS_TAIL.exec(after) ?? PAST_TAIL.exec(after);
    const own = tail && (OWN_NUMBER.exec(after.slice(tail[0].length)) ?? (LABEL_TAIL.test(after) ? null : ANY_NUMBER.exec(after.slice(tail[0].length))));
    let down: Kind | undefined;
    const to = tail && !own ? null : DOWN_TO.exec(before);
    if (to) {
      const lead = before.slice(0, to.index);
      const aim = NOT_MINE.test(text.slice(0, m.index)) || AIM_AFTER.test(after);
      // "120 kg down to 90 kg", "120 kg today down to 90 kg": reached or hoped for.
      const follows = !!last && /^[ \t)]*(?:today[ \t]+)?$/i.test(lead);
      if (/\b(?:now|currently|today)[ \t]+$/i.test(lead) && !follows) down = aim ? "unsure" : "now";
      else if (!last && !lead.trim() && FROM_NUMBER.test(after)) down = "now";
      else if (!aim && (follows || /\bis[ \t]+$/i.test(lead) || FROM_NUMBER.test(after))) down = "unsure";
    }
    if (last && /^\s*[(/=]\s*$/.test(before) && Math.abs(kg - last.kg) <= Math.max(SAME * last.kg, 0.25)) kind = last.kind;
    else if ((CHANGE_TAIL.test(after) && !(kg > 20 && /^[ 	]*(?:of )?(?:skin |skeletal )?traction/i.test(after))) || CHANGE_LEAD.test(before)) kind = "change";
    // "110 kg > 95 kg": from one weight to another, not a rule.
    else if ((RULE_LEAD.test(before) && !(last && /^[ \t]*>+[ \t]*$/.test(before)) && !(/\bup to[ \t]*$/i.test(before) && UP_TO_NOW.test(after))) || RULE_TAIL.test(after) || ANYBODY.test(before) || (ANYBODY_LEAD.test(before) && ANYBODY_TAIL.test(after)) || MANIKIN.test(before) || (kg >= 20 && GLUCOSE.test(before))) kind = "rule";
    else if (RELATIVE_LEAD.test(before) || DONOR_IS.test(before) || (childs && (DONOR_BY.test(before) || DONOR_AFTER.test(after) || (/\bdonor\b/i.test(text) && DONOR_KIN.test(after))))) kind = "relative";
    else if (PAIR_LEAD.test(before)) kind = "unsure";
    else if (/\brecipient(?:\W+is)?[\w ]*,[ \t]*$/i.test(before)) kind = "parent";
    else if (PARENT_LEAD.test(before)) kind = /recipient\W[^,;.\n]*$/i.test(before) && !/donor/i.test(text) ? "plain" : kid || (adults && !/recipient/i.test(text)) ? "relative" : "parent";
    else if (said(ACTUAL_TAIL)) kind = "now";
    else if (BASIS_LEAD.test(before) || PAST_TIME.test(after)) kind = "other";
    else if (THING_LEAD.test(before)) kind = "thing";
    else if (NEWBORN_LEAD.test(before)) kind = "newborn";
    else if (NOW_LEAD.test(before) || said(NOW_TAIL)) kind = "now";
    else if (down) kind = down;
    // "6 yo T&A, father with MH 100 kg", "5 yo T&A, mom 31F 82 kg".
    else if ((kid || (young && kg >= 35)) && THEIRS.test(before)) kind = "relative";
    // "6 yo T&A, mom 31F, 82 kg", "6 yo T&A, 82 kg mom": so heavy, it is not the child's.
    else if (young && kg >= 50 && (KIN_BY.test(before) || KIN_ILL.test(before) || KIN_AFTER.test(after))) kind = "relative";
    else if (!kid && kg >= 20 && (RELATIVE_BY.test(before) || RELATIVE_ILL.test(before) || RELATIVE_WITH.test(before) || (adults && (KIN_BY.test(before) || KIN_ILL.test(before))))) kind = "relative";
    else if (!kid && kg >= 20 && (OPENS.test(before) || CLOSES.test(after) || (twoAges && OPENS_AGED.test(before))) && (RELATIVE_AFTER.test(after) || (adults && KIN_AFTER.test(after)))) kind = "relative";
    else if (adults && !kid && kg >= 20 && OPENS.test(before) && EITHERS.test(after)) kind = "unsure";
    else if (PAST_LEAD.test(before)) kind = "other";
    else if (RANGE_LEAD.test(before)) kind = "unsure";
    else if (WEAK_LEAD.test(before)) kind = "weak";
    else if (WEIGHT_LEAD.test(before)) kind = "plain";
    else if (tail && !own) kind = "other";
    // "110 kg IBW 60 kg" and "60 kg IBW 110 kg" read alike; in brackets, or a baby's beside an adult's, the label is the next one's.
    else if (own?.[1] && !/^[ \t]*\(/.test(after) && !VERB_TAIL.test(after) && !(kg > 8 && BABY_TAIL.test(after))) kind = "unsure";
    else if (THING_TAIL.test(after)) kind = "thing";
    found.push({ kg, metric, words: m[0], kind, bw: /\bBW[ :]*$/i.test(before), donor: DONOR_LEAD.test(before), its: kind === "thing" && THING_TAIL.test(after), mothers: kg >= 35 && AGED_PARENT.test(before) });
  }
  return found;
}

/** Of the mother's operations, those that are no birth: there "mom" in a later note is the patient's own mother. */
const NO_BIRTH = /\b(?:hysterectomy|d ?(?:&|\+|and) ?[ce]|b?tl|tubal|uterine artery emboli[sz]ation|mastitis|breast abscess)(?!\w)/gi;
/** The family of a woman who gives birth herself: "her mom", not "mom" alone. */
const HER_FAMILY = /\b(?:(?:(?:her|his|foster|adoptive|(?:pt|patient)['’]?s)[ \t]+)+(?:mom|mum|mother)|step-?(?:mom|mum|mother|dad|father)|parents?|dad|father|nana|aunt|uncle|grand(?:mother|father|ma|pa)|guardian|fo[cb])\b(?:[ \t]+of[ \t]+(?:the[ \t]+)?baby\b)?/gi;
const IN_LAW = /\b(?:mom|mum|mother|dad|father)[- ]in[- ]law\b/gi;
const NO_MOTHERS_OP = /\b(?:hysterectomy|uterine artery emboli[sz]ation)\b/i;
/** "cesarean hysterectomy, mom 34F" is a birth too. */
const noBirth = (text: string) => NO_MOTHERS_OP.test(text) && !MOTHER_OP.test(text.replace(NO_BIRTH, " "));
const MOTHERS_AGE = new RegExp(String.raw`\b(?:mom|mum|mother)[ \t,:(]*(?:is[ \t]+)?${AGE}`, "i");
/** Who is only there: "at bedside", "here", "present", "in room 75 kg"; not "in room 12". */
const THERE = String.raw`(?:(?:is|at|the)[ \t]+)*(?:bedside|here(?![ \t]+for\b)|present|in[ \t]+(?:the[ \t]+)?(?:(?:waiting|family|pre-?op)[ \t]+)?room(?![ \t]*#?\d{1,3}(?!\d|\.\d| ?(?:kg|lb|kilo|pound))))\b`;
/** S-809: "mom, 66 kg, at bedside" is there, and not the one who gives birth. */
const VISITOR = new RegExp(String.raw`\b(?:mom|mum|mother)(?=(?:[ \t,]+${AGE})?(?:[ \t,]+${KG})?[ \t,]+${THERE})`, "gi");
const HER_MOTHER = /\b(?:mom|mum|mother|maternal|moc)\b/gi;
const STAFF = String.raw`(?:nurse|rn|s?rna|crna|caa|perfusionist|(?:device[ \t]+)?rep|observer|chaperone|interpreter|visitor|tech|scrub|circulator|doula|midwife|surgeon|resident|anesthesiologist|attending|fellow|student|intern)`;
/** "SNF resident", "retired nurse", "34F nurse": the patient. */
const NO_WORK = String.raw`(?<!\b(?:an?|as|retired|former|works?|per|by|from|home|snf|nh|alf|ltc|living|care|facility)[ \t]+)`;
const NOT_AGED = String.raw`(?<!\b${AGE}[ \t]+(?:[a-z&]+[ \t]+)?)`;
const NOT_STAFF = NO_WORK + NOT_AGED;
const SIBLING = String.raw`(?:(?:his|her|the|(?:pt|patient)['’]?s|twin|older|younger|big|little)[ \t]+)*(?:sister|brother|sibling)`;
/**
 * S-805, S-806: a bystander's weight: "nurse 70 kg", and after a comma "70 kg nurse". Not "84 kg nurse at bedside", where the
 * nurse is only there, "per RN 22 kg", "SNF resident 60 kg" or a patient who is a nurse ("34F nurse 70 kg").
 */
const BYSTANDER = new RegExp(String.raw`(?=[a-z\d])(?<=\S\s{0,3})${NOT_STAFF}\b${STAFF}[ \t]+(?:(?:is|wt|weight|weighs)[ \t:]+)*${KG}|(?<=[,;.][ \t]*)${KG}[ \t]+(?:${STAFF}|${SIBLING})(?=[ \t]*(?:[,.;)\n]|$|(?:at|in|here|present)\b))`, "gi");
/** Without a comma it may be either's, so it goes only where no other weight stands: taken out, the next number would be read. */
const ONLY_THEIRS = new RegExp(String.raw`${KG}[ \t]+(?:${STAFF}|${SIBLING})(?=[ \t]*(?:[,.;)\n]|$))|(?<=\n[ \t]*)${KG}[ \t]+(?:${STAFF}|${SIBLING})(?=[ \t]*(?:at|in|here|present)\b)`, "gi");
/** "lives with parents", "31F first-time parent", "38F new mom": the patient. */
const OWN_PARENT = new RegExp(String.raw`\b(?:lives with|single|first[- ]time)[ \t]+(?:(?:his|her)[ \t]+)?parents?\b|(?<=\b${AGE}[ \t]+(?:(?:new|post-?partum)[ \t]+)?)(?:mom|mum|mother)\b`, "gi");
/**
 * S-803: the first line of a woman's own operation, with her family called a sister, who never is the patient: "hysterectomy
 * 52F, her mom is 66 kg", "C/S 31F, guardian 66 kg". Where it is no birth and her age stands first, "mother 78F 60 kg" too.
 */
function asideOf(text: string): string {
  // After a comma it is theirs where the patient's stands before it, or where it is the only one: "34F, 70 kg nurse at bedside,
  // preop weight 75 kg" has hers first.
  const some = text.replace(BYSTANDER, (m, ...at) => {
    const from = at.find((x) => typeof x === "number") as number;
    return /^\d/.test(m) && weightsOn(text).length > 1 && !weightsOn(text.slice(0, from)).length ? m : " ".repeat(m.length);
  });
  const own = weightsOn(some).length === 1 ? over(some, ONLY_THEIRS) : some;
  if (!MOTHER_OP.test(own) || !(PARENT_WORD.test(own) || /\bfo[cb]\b/i.test(own))) return own;
  const family = own.replace(OWN_PARENT, " ").replace(VISITOR, "sister").replace(IN_LAW, "sister").replace(HER_FAMILY, "sister");
  const mother = family.search(HER_MOTHER), grown = family.search(ADULT);
  // Who has a hysterectomy is not called "mother" beside it, unless she opens the line.
  const never = noBirth(family) && !opensWith(HER_MOTHER, text);
  return ((grown >= 0 && grown < mother) || never) && !MOTHER_OP.test(family.replace(NO_BIRTH, " ")) ? family.replace(HER_MOTHER, "sister") : family;
}

function ownWeight(said: string): { kg: number; words: string; kind: Kind } | undefined {
  const text = asideOf(notTheirs(short(said), true));
  if (UNKNOWN.test(text) || PAIR_TAIL.test(text)) return undefined;
  const found = weightsOn(text), theirs = couldBeTheirs(found);
  const kid = KID.test(text), whose = caseOf(text, theirs), age = childsAge(text);
  if (whose === "unsaid") return undefined;
  // The other person's weight goes; what is left is the patient's, whatever word of family stands beside it.
  if (whose) for (const f of theirs) f.kind = (whose === "young" ? f.kg < 20 || (!!age && f.kg <= heaviest(age)) : f.kg >= 20) ? (f.kind === "parent" ? "plain" : f.kind) : "relative";
  // S-820: nobody of the age that is written weighs so much.
  const nobodys = age ? theirs.filter((f) => f.kg > (f.mothers ? 1 : heaviest(age) < 70 ? 1.5 : 2.5) * heaviest(age)) : [];
  // "4yo 17 kg, now 82 kg": one of the two is a slip.
  if (nobodys.some((f) => f.kind === "now")) return undefined;
  for (const f of nobodys) f.kind = "relative";
  const grown = text.search(ADULT), child = text.search(CHILD);
  const adult = whose === "grown" || (whose !== "young" && grown >= 0 && (child < 0 || grown < child));
  // No adult weighs under 20 kg: what is left under that is a change or a load.
  if (adult) for (const f of found) if (f.kind === "thing" && f.kg >= 40) f.kind = "plain";
    else if (f.kg < 20 && f.kind !== "thing" && f.kind !== "relative") f.kind = "change";
  const has = (k: Kind) => found.some((f) => f.kind === k);
  for (const kinds of [["now"], ["plain", "unsure"], ["weak"], ["newborn"], ["parent"], ["thing"]]) {
    const left = found.filter((f) => kinds.includes(f.kind));
    if (!left.length) continue;
    const { kg, words, kind, metric } = left[0];
    // A donor's own operation: "dad 90 kg donating kidney to 20 kg son, donor nephrectomy" is not the child's.
    // An adult donor's own weight beside a rule or the recipient's, and a child's own transplant, stay.
    if (kg < 40 && /\bdonor (?:nephrectomy|hepatectomy|lobectomy)/i.test(text) && !ADULT.test(text) && !/\btransplant/i.test(text) && found.some((f) => f.kind !== "change" && f.kg > 2 * kg)) return undefined;
    // "6 wk pyloric, BW 3.1 kg": so small, BW is a birth weight.
    if (left[0].bw && kg < 6) return undefined;
    // "6 week old, twin B 2.4 kg": the patient's, or the other twin's.
    if (age && new RegExp(String.raw`${escape(age)}(?![ \t]*(?:old)?[ \t]*(?:[mf]\b)?[ \t]*twin)[^]*\btwin[ \t]+[ab][ \t]+${escape(words)}`, "i").test(text)) return undefined;
    // S-485: "living donor 70 kg, recipient 82 kg": the patient may be either.
    if (left[0].donor && has("parent") && grown < 0) return undefined;
    if (kind === "parent" && !adult && (kid || !(MOTHER_OP.test(text) || MOTHER_STATE.test(text)))) return undefined;
    // A child's weight is often written beside the tumor ("Wilms tumor 12 kg"); an adult's is never that small, and "10 kg
    // spleen" is the spleen's (S-485).
    if (kind === "thing" && kg < 20 && !CHILD.test(text) && (kg < 8 || left[0].its || ADULT.test(text))) return undefined;
    // Left over beside a weight that was set aside, a tumor's or a parent's number is not the patient's.
    if (kind === "thing" && (has("other") || ADULT.test(text)) && kg < 40) return undefined;
    // "TKA 77M, granddaughter 8 yo, 26 kg": it may be the child's.
    if (!whose && kg < 40 && CHILD_OLD.test(text) && ADULT.test(text.replace(KIN_AGES, " "))) return undefined;
    // Far under a weight of the same patient, it is a change or a load ("dry weight 70 kg, came in 3 kg over").
    if (found.some((f) => !["parent", "relative", "rule"].includes(f.kind) && !(age && f.kg > heaviest(age)) && kg < 0.4 * f.kg)) return undefined;
    if (left.some((f) => f.kind === "unsure" || Math.abs(f.kg - kg) > (f.metric === metric ? SAME_UNIT * kg : Math.max(SAME * kg, 0.25)))) return undefined;
    return kg >= 0.3 && kg <= 400 ? { kg: round1(kg), words, kind } : undefined;
  }
  return undefined;
}

export function findWeightKg(text: string): [number, string] | undefined {
  const w = ownWeight(text);
  return w && [w.kg, w.words];
}

/** S-690: "82 kg", or "now 82 kg" where the words say that it is the weight now, so that it stands against an earlier one. */
export function weightSaid(text: string): string | undefined {
  const w = ownWeight(text);
  return w && `${w.kind === "now" ? "now " : ""}${w.kg} kg`;
}

/** S-808: a child's age beside a relative, and the weight after it: "brother is 5 yo, 19 kg", "5 yo sibling sick"; not "6yo brother of 9yo". */
const SMALL_AGE = String.raw`(?<![\w.])(?:\d|1[0-7])${DECIMAL}[ -]?(?:(?:yo|y\/o|y\.o\.?|yrs?|years?|y|${MONTH_WORDS}|wks?|weeks?)(?:[ -]?old)?(?:[ ]?[mf](?![/&]))?(?!\w)|[mf]${NO_MONTHS})`;
const AFTER_KIN = String.raw`(?=\d)(?<=(?<!\w)${RELATIVE}[ \t,:=(]*(?:(?:is|aged?|an?)[ \t:]+)*)${SMALL_AGE}`;
const KIDS_KIN = new RegExp(String.raw`${AFTER_KIN}(?:[ \t,(]*(?:(?:is|wt|weight|weighs)[ \t:]+)*${KG})?|(?:${KG}[ \t,]+)?${SMALL_AGE}(?=[ \t(]+${HIS}(?:(?:twin|older|younger|big|little)[ \t]+)*${RELATIVE}(?!\w|[ \t]+of\b))`, "gi");
const KIDS_LATER = new RegExp(String.raw`(${AFTER_KIN})([^;.\n]*?[ \t,(])(${KG})`, "gi");
export const A_KG = new RegExp(KG, "i");
const A_CHILD = new RegExp(SMALL_AGE, "i");
const kgIn = (words: string) => parseFloat(words) * (/[lp]/i.test(words) ? LB_TO_KG : 1);
/** No child of that age weighs so much: "28F lap appy, son 3 mo, 70 kg". */
const heaviest = (age: string) => 20 + 5 * (/\d[ -]?(?:y|[mf]$)|[a-z][ -]y/i.test(age) ? parseInt(age, 10) : 0);
const tooHeavy = (age: string, weight: string) => kgIn(weight) > heaviest(age);
/** The written age of a child whose line it is; none where a grown person's age stands on it too. */
function childsAge(text: string): string | undefined {
  const own = over(text, KIN_AGES, AGO), age = (KID.exec(own) ?? BABY_AGE.exec(own))?.[0];
  return ofBirth(own) || ADULT.test(own) || !/\d/.test(age ?? "") ? undefined : age;
}
/** A text without the ages of a child's brothers and sisters, and their weights. */
const withoutKids = (text: string) =>
  text.replace(KIDS_KIN, (all: string) => {
    const [weight, age] = [A_KG.exec(all)?.[0], A_CHILD.exec(all)![0]];
    // The ";" parts the patient's weight from the relative's words.
    return weight && tooHeavy(age, weight) ? all.replace(age, ";".padEnd(age.length)) : " ".repeat(all.length);
  });
/** The same for a note, and "brother 9yo going next, 30 kg" where no other age says whose the weight is; "wt 20 kg" stays. */
function withoutKidsNote(note: string): string {
  const left = withoutKids(note);
  if (left === note || new RegExp(ANY_OTHER_AGE.source, "i").test(left)) return left;
  return withoutKids(note.replace(KIDS_LATER, (all: string, age: string, between: string, weight: string) =>
    /\b(?:wt|weight|weighs|now|today|pt|patient)[ \t:]*$/i.test(between) || tooHeavy(age, weight) ? all : all.slice(0, -weight.length) + " ".repeat(weight.length)));
}

const SIZE = String.raw`(?:(?:is|small(?:er)?|thin|petite|short|tall|big(?:ger)?|larger?|only|about|(?:ab|a|b|o)(?:[+-]|[ \t](?:pos|neg))?|wt|weight|weighs)[ \t,:]+)*`;
/*
 * K1: what is no age of the patient now is taken out in one place, before any reader of an age or a weight looks (notTheirs).
 */
const UNIT = String.raw`(?:yo|y\/o|y\.o\.?|yrs?|years?|y|${MONTH_WORDS}|wks?|weeks?|days?)`;
const LAST_WORD = String.raw`(?![\w/]|\.o\b|[ -]?(?:old|[mf]\b|male|female|man|woman|boy|girl))`;
const LASTED = String.raw`${WHOLE}\d{1,2}${DECIMAL}[ -]?(?:yrs?|years?|y|mos?|mths?|months?|wks?|weeks?|days?)${LAST_WORD}`;
const ILLNESS = String.raw`(?:smok\w*|htn|dm[12]?|hd|esrd|ckd|etoh|osa|asthma|copd|icd|cva|gerd|pain|snor\w*|enuresis|reflux|cough|afib|chf|cad|crohn['’]?s|gout|eczema|seizures?|epilepsy|constipation|fever|uri|chemo|dialysis|stents?|pacemaker|ppm|aicd|bad[ \t]\w{2,12}|(?:hx|h\/o|history)(?:[ \t]+of)?)`;
const EVENT = String.raw`(?:(?:menarche|menopause|coitarche|diagnosed|dx['’]?d?)[ \t]{0,3}(?:(?:at|since|until)[ \t]{0,3})?|(?:since|until)[ \t]{1,3})`;
/** "at 6 yo", "at age 6": when something was done, or else the patient's own ("colonoscopy at age 50"). */
const AT_AN_AGE = String.raw`(?=\d)(?<=\bat[ \t]{1,3}(?:(?:the[ \t]+)?(?:aged?|age[ \t]+of)[ \t]+)?)${WHOLE}\d{1,3}${DECIMAL}[ -]?${UNIT}(?:[ -]?old)?(?!\w)|(?<=\bat[ \t]{1,3})(?:aged?|age[ \t]+of)[ \t]+\d{1,2}(?!\w)`;
/** S-819: how long something lasted ("DM x 20 yrs", "enuresis 4 yrs", "2 yrs ago"), and an age at an event ("menarche at 12 yo", "T&A at age 6"). */
const THEN = new RegExp(
  [
    String.raw`(?=\d)(?<=\b(?:the|for|over|in)[ \t]+(?:past|last)[ \t]+)${LASTED}`,
    String.raw`(?=\d)(?<=\b(?:x|since|quit|sober|${ILLNESS}[ \t]{0,3}(?:x|for))[ \t]{0,3}(?:(?:about|~)[ \t]{0,3})?)${LASTED}`,
    String.raw`(?=\d)(?<=\b${EVENT}(?:(?:the[ \t]+)?(?:aged?|age[ \t]+of)[ \t]+)?)${WHOLE}\d{1,3}${DECIMAL}[ -]?${UNIT}(?:[ -]?old)?(?!\w)`,
    String.raw`(?<=\b${EVENT})(?:aged?|age[ \t]+of)[ \t]+\d{1,2}(?!\w)`,
  ].join("|"),
  "gi",
);
/** The same words where they may also open the patient's own age ("for 45 yrs", "72 y smoker"): only beside another age. */
const MAY_LAST = new RegExp(String.raw`(?=\d)(?<=\b(?:for|${ILLNESS})[ \t(]{1,3})${LASTED}|${AT_AN_AGE}`, "gi");
/** "3, F, 66, TKA": a room, or a small child's 66 of something. */
const COLUMNS = /(?<![\w.])(?:\d|1[0-7])(?=[ \t]*[|,\t][ \t]*[MF][ \t]*[|,\t][ \t]*(?:1[89]|[2-9]\d|1[01]\d)[ \t]*(?:[|,\t\n]|$))/g;
/** S-753: of a premature baby's weeks, those it was born at stand before those it is old now ("27 wk now 5 wk old"). */
const WEEKS_NOW = new RegExp(String.raw`\bnow[ \t]+(?:about[ \t]+)?\d{1,2}${DECIMAL}[ -]?(?:wks?|weeks?|${MONTH_WORDS})\b|${WHOLE}\d{1,2}${DECIMAL}[ -]?(?:wks?|weeks?)[ -]?old\b`, "i");
const WEEKS_THEN = new RegExp(String.raw`(?<!\bnow[ \t]+(?:about[ \t]+)?)${WHOLE}[23]\d(?:[ ]?\+[ ]?\d)?[ -]?(?:wks?|weeks?)\b(?![ -]?old)`, "gi");
/** "2 yrs ago" stays for who reads a weight, which it dates. */
const AGO = new RegExp(String.raw`${LASTED}(?=[ \t]+(?:ago|prior|earlier|later)\b)`, "gi");
/** "28/F", "F 57": an age that no reader takes, so that no other number is taken for it. */
const LED = [
  String.raw`${WHOLE}\d{1,3}[ ]?\/[ ]?[mf]\b(?![/&])`,
  String.raw`(?<![\w./'’-]|\d[ ])[mf][ ]?[1-9]\d?(?![\w%]|[./:-]\d|[ -]?(?:yo|y|yrs?|years?|old|${MONTH_WORDS}|wks?|weeks?|days?|kgs?|kilos?|lbs?|fr|french|cm|mm|mg|mcg|g|ml|min|h|hrs?)\b)`,
];
/** Every way a person's age is written, a bare "50 y", "F 57", "28/F" and "age 66" too. */
const PERSONS_AGE = new RegExp(
  [
    String.raw`(?:${ADULT.source})(?:[ -]?old\b)?`, SMALL_AGE, BABY_AGE.source, String.raw`\[AGE>89\]|${WHOLE}[1-9]\d ?y(?!\w)`, String.raw`(?<!ty[ -])\b${SPOKEN}[ -](?:years?|yrs?)[ -]old\b`,
    ...LED,
    String.raw`\b(?:aged?:?|age[ \t]+of)[ \t]*\d{1,3}(?![\w./-]\d|[ \t]*(?:to|kg|min)\b)`,
  ].join("|"),
  "gi",
);
const ONE_AGE = new RegExp(PERSONS_AGE.source, "i");
/** An age in numbers, or a word that stands for one; "girl" does not. */
const hasAge = (text: string) => ONE_AGE.test(text) || /\btoddler\b/i.test(text);

/** The months of "4 yr 6 mo": the years alone are read. Of a grown person nobody counts them: "SRNA, 47 yo 9 mo F" are two. */
const AND_MONTHS = new RegExp(String.raw`(?<=${WHOLE}1?\d[ -]?(?:yo|y\/o|yrs?|years?|y)[ ]{0,2}(?:and[ ]|&[ ])?)(?:\d|1[01])[ -]?(?:${MONTH_WORDS}|m)(?:[ -]?old)?(?!\w)`, "gi");
/** No text without one of these has how long, or since when. */
const A_TIME = /\d[ -]?(?:y|mo|mt|m[/.]|w|d)|\bage/i;

/** Whether words name an operation: a word of one, or up to five that a setup is called by. */
export function ofCase(said: string): boolean {
  const words = said.toLowerCase().replace(/-/g, " ").match(/[\p{L}\d&/]+/gu) ?? [];
  if (words.some(isCase)) return true;
  terms ??= new Set(procedureIndex().map((t) => t.term));
  return words.some((_, i) => [1, 2, 3, 4, 5].some((n) => i + n <= words.length && terms!.has(words.slice(i, i + n).join(" "))));
}
let terms: Set<string> | undefined;

/** Where a person's words, or what is said of an illness, end: a dash, a slash or a bar between spaces does as a comma does. */
const CUTS = /[,;.\n|]|[ \t](?:--?|[–—/])(?=[ \t])/;
const IN_CLAUSE = String.raw`(?:(?![ \t](?:--?|[–—/])[ \t])[^,;.\n|]|\.\d)`;
/** Whose an age is: the patient's; a relative's or staff's after a comma, so that it may be either's; in their words; right beside them. */
type Whose = 0 | 1 | 2 | 3;
/** How an age is written. "short": "24M" and "16F" may be months or a tube; "said": "age 9"; "led": "F 57", which no reader takes. */
type Form = "sexed" | "told" | "short" | "said" | "led" | "bare";
/** `lasts`: 2 where the words say how long or at what age something was, 1 where they are of no operation. */
type Aged = { at: number; words: string; years: number; form: Form; lasts: 0 | 1 | 2; whose: Whose; tube?: boolean; leads?: boolean; light?: boolean; staffs?: boolean; heavy?: boolean };

const EVERY_AGE = new RegExp(String.raw`(?:${PERSONS_AGE.source})(?:[ ]?(?:female|male|woman|man|lady|boy|girl|[mf])(?![\w&/]))?`, "gi");
const NUMBER_WORDS = "one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
const spokenNumber = (words: string) => (words.toLowerCase().match(/[a-z]+/g) ?? []).reduce((n, w) => { const i = NUMBER_WORDS.indexOf(w); return i < 0 ? n : n + (i < 20 ? i + 1 : (i - 17) * 10); }, 0);
const YEARS_OF: Record<string, number> = { y: 1, m: 1 / 12, w: 7 / 365, d: 1 / 365 };
/** What stands after a time and makes it no age: "20 yrs of smoking", "6 mo f/u"; "72 y smoker" and "72 y on HD" are 72. */
const LASTS_AFTER = /^[ \t]*(?:of(?![ \t]+age\b)|surveillance|f\/u|follow|out\b)/i;
/** The same after "yrs" or "months". */
const LASTS_THEN = /^[ \t]*(?:hx|h\/o|history|smoking|on[ \t]+[a-z]{2,})/i;
/** "s/p CABG 5y", "last OM 2 mo", "prior stent 2 yrs". */
const BEFORE_NOW = /(?:\bs\/p|\bstatus post|\bprior|\bprevious|\blast|\bhx|\bh\/o|\bhistory)\b/i;

const ILL_WORD = new RegExp(String.raw`\b${ILLNESS}\b`, "i");
const TUBE = /\b(?:foley|cath\w*|chest tube|sheath|pigtail|dilator)[ \t]*$/i;

/** Every age and time on a text; `whose` is told after. */
function agesFound(text: string): Aged[] {
  const may = over(text, MAY_LAST), kgs = [...text.matchAll(PATIENTS_KG)].filter((m) => !PEOPLE.test(text.slice(Math.max(0, m.index - 40), m.index) + text.slice(m.index, m.index + m[0].length + 12).split(CUTS)[0])).map((m) => kgIn(m[0])), [least, most] = [Math.min(...kgs), Math.max(...kgs)];
  return [...text.matchAll(EVERY_AGE)].slice(0, 40).filter((m) => !/\b(?:asa|asa[ \t]*class|temp\w*|airway)[ \t:#]*$/i.test(text.slice(Math.max(0, m.index - 16), m.index))).map((m, i, all) => {
    const words = m[0], n = /\d/.test(words) ? parseFloat(/\d[\d.]*/.exec(words)![0]) : spokenNumber(words);
    const unit = /\d[ -]?(y|m(?=o|t|[/.]o|[ ]+[mf]$)|w|d)/i.exec(words)?.[1] ?? /[a-z][ -](y|month|week|day)/i.exec(words)?.[1][0] ?? "";
    const sex = /(?:male|man|lady|boy|girl|(?<!\w)[mf]|(?<=\d|[^a-z]yo|\do|\d ?y)[mf])$/i.test(words);
    const form: Form = /^[mf][ ]?\d|\/[ ]?[mf]$/i.test(words) ? "led" : /^age/i.test(words) ? "said"
      : sex ? (unit ? "sexed" : "short")
      : /^\[|old\b|[ywmd]\/?\.?o\b(?!s)/i.test(words) && !/\bmo$|\dmo$/i.test(words) ? "told" : "bare";
    const last = i ? all[i - 1].index + all[i - 1][0].length : 0, after = text.slice(m.index, m.index + words.length + 24);
    // "72yo thyroidectomy".
    const then = text.slice(m.index + words.length, Math.min(m.index + words.length + 60, all[i + 1]?.index ?? text.length)).replace(new RegExp(KG, "i"), " ").split(CUTS)[0], first = then.trim().split(/\s+/).slice(0, 2).join(" "), leads = ofCase(first) && !ILL_WORD.test(first);
    let lasts: Aged["lasts"] = 0;
    if (form !== "sexed" && form !== "short" && form !== "led" && !may.slice(m.index, m.index + words.length).trim()) lasts = 2;
    const before = text.slice(Math.max(0, m.index - 80, last), m.index).split(CUTS).at(-1)!.replace(new RegExp(KG, "gi"), " ");
    // "appy age 5" may be of then, "TKA age 45" of now.
    if (form === "said" && !lasts && ofCase(before)) lasts = 1;
    if (form === "bare") {
      if (LASTS_AFTER.test(after.slice(words.length)) || (/[a-z]{2}$/i.test(words) && LASTS_THEN.test(after.slice(words.length))) || (/^w/i.test(unit) && n > 12) || BEFORE_NOW.test(before)) lasts = 2;
      else if (!lasts && ((/[a-z]{2}/i.test(before) && !ofCase(before)) || /^[wd]/i.test(unit) || /^[ \t]+(?:smok|hx|history|on[ \t]+[a-z]{2})/i.test(after.slice(words.length)))) lasts = 1;
    }
    // "5y" beside 80 kg.
    const heavy = form === "bare" && lasts < 2 && kgs.length > 0 && least > 1.5 * heaviest(`${n * (YEARS_OF[unit.toLowerCase()] ?? 1)} y`);
    if (heavy) lasts = 2;
    return { at: m.index, words, heavy, years: n * (YEARS_OF[unit.toLowerCase()] ?? 1), form, lasts, whose: 0 as Whose, leads, light: kgs.length > 0 && most < 20 && n * (YEARS_OF[unit.toLowerCase()] ?? 1) >= 14, tube: form === "short" && TUBE.test(text.slice(Math.max(0, m.index - 16), m.index)) };
  });
}
/** A weight on the text that no rule names. */
const PATIENTS_KG = new RegExp(String.raw`(?<!(?:[<>≥≤]=?|\b(?:if|over|under|above|below))[ \t]*)${KG}`, "gi");

/**
 * S-819, S-752: which of some ages are none of the patient's now. An age with its sex, or said to be one, stands before a bare number
 * of years, months or weeks. Of bare ones the longest is the age: nobody has had something for longer than they live. Where the longest
 * is itself a time ("DM 20 yrs, TKA 5y"), none is. `unsure`: they are left because neither can be told to be it.
 */
function notTheAge(ages: Aged[]): { out: Aged[]; unsure: boolean } {
  if (ages.length < 2) return { out: [], unsure: false };
  // "foley 16F" says nothing of "24mo".
  const others = ages.filter((a) => !a.tube);
  if (others.length < ages.length && others.some((a) => a.lasts < 2)) {
    const { out, unsure } = notTheAge(others);
    return { out: [...out, ...ages.filter((a) => a.tube)], unsure };
  }
  const longest = (of: Aged[]) => of.reduce((a, b) => (b.years > a.years ? b : a));
  const sure = ages.filter((a) => (a.form === "sexed" || a.form === "told") && a.lasts < 2), short = ages.filter((a) => a.form === "short");
  // "F16" and "M4" beside a plain "74y" are a tube and a student.
  const led = (a: Aged) => a.form === "led" && a.years < 18;
  const rest = ages.filter((a) => !sure.includes(a) && !short.includes(a) && !led(a));
  if (sure.length) {
    const top = longest(sure).years, sexed = sure.some((a) => a.form === "sexed");
    const left = rest.filter((a) => a.form === "bare" && !sexed && !a.lasts && a.years > top && a.at < sure[0].at);
    return { out: rest.filter((a) => !left.includes(a)), unsure: left.length > 0 };
  }
  // Beside "82F" a bare number of no operation's words is a time; the board's reader tells the rest ("16F" may be a tube, "24M" months).
  if (short.length) return { out: rest.filter((a) => a.form !== "bare" || (a.lasts > 0 && a.years < longest(short).years)), unsure: false };
  const own = rest.filter((a) => a.lasts < 2);
  if (!own.length) return { out: [], unsure: true };
  // The weeks a baby was born at are no age.
  const age = longest(rest.filter((a) => a.lasts < 2 || !/w/i.test(a.words)));
  return age.lasts === 2 ? { out: [], unsure: true } : { out: rest.filter((a) => a !== age && a.years !== age.years), unsure: false };
}

/** S-752: a relative who is there or was ill, what is said of them up to the end of their words, and an age after the next comma. */
const THEIR_WORDS = (who: string) =>
  new RegExp(
    String.raw`(?<!\w)(?<!\b(?:per|from)[ \t]+)(?!recipient|maternal)(${who})(?!\w)(?![ \t]+of\b)((?:(?!\b(?:pt|patient|child|boy|girl|baby|infant|newborn|says?|states?|reports?)\b|(?<=\b(?:here|present|bedside)[ \t]+)and\b)${IN_CLAUSE})*)([ \t]*[,|/–—-]{1,2}[ \t]*(?=${EVERY_AGE.source}))?`,
    "gi",
  );
const [KIN_WORDS, NO_PARENTS_WORDS] = [THEIR_WORDS(`${RELATIVE}|${PARENT}`), THEIR_WORDS(String.raw`${RELATIVE}|nana|grand(?:mother|father|ma|pa)`)];
/** "mom with 4 yo", "mom here, 4 yo girl" have the child's. */
const [HAS_ONE, IS_ONE] = [/\b(?:with|for|of|and)[ \t]+(?:(?:an?|her|his|their|the)[ \t]+)?$/i, /^[ \t]+(?:boy|girl|child|baby|infant|newborn)\b/i];
const AN_AGE_THEN = new RegExp(String.raw`${PERSONS_AGE.source}|\bat[ \t]+\d{1,3}(?![\w/])`, "i");
/** Up to the age at which they were ill: never the patient's, also where it is the only one. */
const THEN_ILL = new RegExp(String.raw`^(?:(?!${WHOLE}\d{1,3}[ -]?${UNIT}(?!\w))[^])*?(?:\bat[ \t]+(?:(?:the[ \t]+)?age(?:[ \t]+of)?[ \t]+)?\d{1,3}(?![\w/])(?:[ -]?${UNIT}(?![\w/]))?|\bat[ \t]+\d{1,3}${UNIT}(?![\w/])|\b(?:died|dx|diagnosed|mi|cad|chf|stroke|cva|cancer|ca|aneurysm|dvt|pe|scd)\b(?:(?!\bat[ \t]+(?:age[ \t]+)?\d)[^]){0,60}?${AGE})`, "i");
/** "FHx mother CAD 23 yo", on her own birth too. */
const FAMILY_HISTORY = new RegExp(String.raw`\b(?:fhx?|fam(?:ily)?[ \t]+(?:hx|history))\b(?:(?![ \t](?:--?|[–—/])[ \t])[^;.\n|])*`, "gi");
/** "hernia repair 5 mo, mom pregnant": the child's line. */
const HER_STATE = /(?<=\b(?:mom|mum|mother)[ \t]+(?:is[ \t]+)?)pregnant\b/gi;
const ofBirth = (text: string) => MOTHER_OP.test(text) || MOTHER_STATE.test(text);
const spaces = (words: string) => " ".repeat(words.length);
const A_RELATIVE = new RegExp(String.raw`(?<!\w)(?:${RELATIVE}|${PARENT})(?!\w)`, "i");
/** Who has a grown patient or a child of their own is no child: "mom at bedside, 4yo". */
const NO_CHILD = new RegExp(String.raw`(?<!\w)(?:${PARENT}|(?:step-?)?(?:father|dad)|wife|husband|spouse|partner|aunt|uncle|fianc[eé]e?)(?!\w)`, "i");
/** An age that cannot be theirs, by its sex or because they are grown. */
const notOf = (who: string, a: Aged) =>
  ((a.form !== "bare" || a.leads) && a.years < 14 && NO_CHILD.test(who)) || (/(?<!fe)male$|\bman$|(?<![a-z])m$|yom$/i.test(a.words) ? WOMEN.test(who) : /female$|woman$|lady$|(?<![a-z])f$|yof$/i.test(a.words) && MEN.test(who));

const WEIGHT_BY = new RegExp(String.raw`(?<!\w)(?:${RELATIVE}|${PARENT})[ \t:=(,]*${KG}[ \t]*,[ \t]*$`, "i");
const NEAR_KIN = new RegExp(String.raw`(?<!\w)(${RELATIVE}|${PARENT})[ \t:=(,]*(?:${KG}[ \t,]*)?$`, "i");
const RIGHT_BY = new RegExp(String.raw`(?<!\w)(?:${RELATIVE}|${PARENT})[ \t:=(]*(?:(?:is|aged?|an?)[ \t:]+)*$`, "i");
const CLOSE_BY = new RegExp(String.raw`(?<!\w)(?:${RELATIVE}|${PARENT})[ \t]*,[ \t]*$`, "i");

/** S-816: "SRNA, 29 yo": after a comma it may be the patient's. */
const STAFFS_NEXT = new RegExp(String.raw`(?=[a-z])${NO_WORK}\b${STAFF}(?:[ \t]+(\[NAME\]|\p{L}[\p{L}'’-]+))?[ \t]*(?:,|[ \t](?:--?|[–—/]))[ \t]*(?=${EVERY_AGE.source})`, "giu");

/** The ages of a text and whose each is, of `who`'s words; the text without an age at which a relative was ill. */
function whoseAges(said: string, who?: RegExp): { text: string; ages: Aged[] } {
  let text = said;
  if (who) {
    text = said.replace(FAMILY_HISTORY, (words) => words.replace(KIN_WORDS, (their: string) => (ONE_AGE.test(their) ? spaces(their) : their)));
    text = text.replace(who, (all: string, name: string, words: string) => {
      const ill = /\d|ty\b/i.test(words) ? (name + words).replace(THEN_ILL, spaces) : name + words;
      return ill + all.slice(ill.length);
    });
  }
  if (WEEKS_NOW.test(text)) text = over(text, WEEKS_THEN);
  text = over(text, AND_MONTHS);
  const ages = agesFound(text);
  if (!who || !ages.length || ages.length >= 40) return { text, ages };
  const inside = (from: number, to: number) => ages.filter((a) => a.at >= from && a.at < to);
  for (const m of text.matchAll(who)) {
    const from = m.index + m[1].length, to = from + m[2].length;
    // The first age in their words is theirs, and what lasted: "brother 45M here CABG 94 kg 52 y".
    let one = false;
    for (const a of inside(from, to)) {
      if (notOf(m[1], a) || (a.leads && a.lasts < 2) || HAS_ONE.test(text.slice(from, a.at)) || IS_ONE.test(text.slice(a.at + a.words.length)) || (one && a.lasts < 2)) continue;
      a.whose = 2;
      one ||= a.lasts < 2;
    }
    // "sister with MH, 31 yo": theirs where they have none yet.
    if (m[3] && !AN_AGE_THEN.test(m[1] + m[2])) for (const a of inside(to, to + m[3].length + 1)) if (!notOf(m[1], a)) a.whose = 1;
  }
  for (const m of text.matchAll(KIN_AGES)) {
    const [a] = inside(m.index, m.index + m[0].length);
    if (!a || a.whose === 1) continue;
    if (!a.whose && RIGHT_BY.test(text.slice(Math.max(0, a.at - 40), a.at))) { a.whose = 3; continue; }
    // "uncle 60 kg, 45 yo".
    if (!a.whose && WEIGHT_BY.test(text.slice(Math.max(0, a.at - 60), a.at))) { a.whose = 1; continue; }
    if (a.whose === 2) { a.whose = 3; continue; }
    // "34 yo F her mom MH 66yo", "58M 80 kg wife is POA": the age before them is the patient's where they have one, or are of the other sex.
    const next = A_RELATIVE.exec(text.slice(a.at + a.words.length, a.at + a.words.length + 60)), last = text.slice(m.index - 40 < 0 ? 0 : m.index - 40, a.at).match(new RegExp(A_RELATIVE.source, "gi"))?.at(-1);
    if (last && notOf(last, a) && !EITHER_AGE.test(text) && CLOSE_BY.test(text.slice(Math.max(0, a.at - 60), a.at))) {
      // "lives with brother, 63F, 88 kg": he is not she.
      const at = text.lastIndexOf(last, a.at);
      text = text.slice(0, at) + spaces(last) + text.slice(at + last.length);
      continue;
    }
    if (!next) continue;
    const at = a.at + a.words.length + next.index, theirs = text.slice(at + next[0].length).split(CUTS)[0];
    if (next.index > 40 || (!(notOf(next[0], a) && /[a-z]/i.test(theirs) && !ages.some((b) => b !== a && !b.whose && !b.lasts)) && (EITHER_AGE.test(text) || !inside(at, at + next[0].length + theirs.length + 5).some((b) => b.form !== "bare" && b.lasts < 2)))) a.whose = 3;
    else text = text.slice(0, at) + spaces(next[0]) + text.slice(at + next[0].length);
  }
  return { text, ages };
}

/**
 * K1: a text with spaces over every age and time that is not the patient's now, decided once for the whole of it: first whose each is,
 * then which of the patient's is the age. A relative's or staff's number is the patient's where the patient has no other, or only a time.
 * `both`: ages of which neither can be told to be it stay, for who asks how many patients there are and whose a weight is. `timesOnly`:
 * a relative's stay too, for who reads the words around them.
 */
function patientsAges(said: string, people: boolean, ofWeight: boolean, both: boolean, timesOnly = false): string {
  if (!A_TIME.test(said) && !ONE_AGE.test(said)) return said;
  const kin = people && A_RELATIVE.test(said);
  let { text, ages } = whoseAges(said, kin ? KIN_WORDS : undefined);
  // On a birth "mom" is the patient, unless a grown age is left without hers.
  if (kin && ofBirth(said) && !ages.some((a) => !a.whose && a.lasts < 2 && a.years >= 14)) ({ text, ages } = whoseAges(said, NO_PARENTS_WORDS));
  if (!ages.length || ages.length >= 40) return text;
  const inside = (from: number, to: number) => ages.filter((a) => a.at >= from && a.at < to);
  if (people) for (const m of text.matchAll(STAFFS_NEXT)) if (!m[1] || /^[[\p{Lu}]/u.test(m[1])) for (const a of inside(m.index + m[0].length, m.index + m[0].length + 1)) [a.whose, a.staffs] = [1, true];
  // "appy age 5" may be of then beside an older age; who has reached 94 is not the one of 78.
  const clear = (a: Aged, l = 1) => a.lasts <= (a.form === "said" && ages.some((b) => b.whose && b.years > a.years) ? 0 : l) && !a.tube && !a.light && !(a.form === "led" && a.years < 18);
  const own = ages.filter((a) => !a.whose);
  let pool = own, out: Aged[] = [], unsure = false;
  if (own.length < ages.length) {
    // The staff's comes last.
    const some = ([1, 2, 3, 0] as const).map((w) => ages.filter((a) => (w ? a.whose === w && !a.staffs : a.staffs))).find((some) => some.some((a) => clear(a))) ?? ages.filter((a) => a.whose);
    // Of a relative's and a nurse's, the one right before the operation is the patient's.
    const next = some.some((a) => a.leads && clear(a)) && some[0].whose === 1 ? some.filter((a) => a.leads) : some;
    if (!own.some((a) => clear(a))) pool = [...own, ...next];
    // "Sam 4y ..., mom with MH, 35 yo": a time or the age, and hers or the patient's.
    else if (next[0].whose === 1 && !own.some((a) => clear(a, 0))) [pool, unsure] = [[...own, ...next], !next[0].leads];
    // Those right beside them are read later, with the words.
    out = ages.filter((a) => !pool.includes(a) && a.whose < 3);
    if (pool === own && !EITHER_AGE.test(text) && own.some((a) => a.lasts < 2 && (!ofWeight || ((a.form === "bare" || a.form === "led") && a.years >= 18)))) out = ages.filter((a) => !pool.includes(a));
  }
  if (!unsure) {
    const read = notTheAge(pool);
    out.push(...read.out);
    unsure = read.unsure;
  }
  // "mother had reflux 6 months": hers, and how long.
  out.push(...pool.filter((a) => a.whose === 2 && a.form === "bare" && a.lasts));
  if (unsure && !both) out.push(...pool.filter((a) => a.form !== "short" || a.tube));
  // "T&A 5y, TKA 71y": who counts patients weighs both, and tells an operation's age from a time (mixesPatients).
  if (both && !ofWeight) out = out.filter((a) => a.whose > 1 || (a.whose && !a.leads) || (a.lasts === 2 && !a.heavy));
  let now = timesOnly ? said : text;
  for (const a of timesOnly ? out.filter((x) => !x.whose) : out) now = now.slice(0, a.at) + spaces(a.words) + now.slice(a.at + a.words.length);
  // "56y" is said to be the age to who asks whose a weight is.
  const [one, two] = pool.filter((a) => !out.includes(a));
  if (ofWeight && !timesOnly && one?.form === "bare" && !two && !one.whose && one.lasts < 2 && /\d ?y$/i.test(one.words)) now = now.slice(0, one.at) + one.words.replace(/ ?y$/i, " yo") + now.slice(one.at + one.words.length);
  // "87 kg brother 48 yo": without his age the patient's would be read as his.
  if (!ofWeight && !EITHER_AGE.test(text)) for (const m of now.matchAll(KIN_AGES)) {
    if (!ages.some((x) => x.at === m.index && !x.whose && !out.includes(x))) continue;
    // "mom 75 yo 65 kg, 27 y/o" and before them.
    const from = Math.max(0, m.index - 60), last = NEAR_KIN.exec(now.slice(from, m.index)), next = last ?? A_RELATIVE.exec(now.slice(m.index + m[0].length, m.index + m[0].length + 60));
    if (next) { const at = (last ? from : m.index + m[0].length) + next.index, who = last ? last[1] : next[0]; now = now.slice(0, at) + spaces(who) + now.slice(at + who.length); }
  }
  return now;
}

/** S-816: people of the operating room. Of these a first name may follow ("nurse Sarah 60 kg"); after "attending Okafor" the number is the patient's. */
const NAMED_STAFF = String.raw`(?:nurse|rn|tech|scrub|circulator|doula|midwife|(?:med(?:ical)?[ \t]+)?student|ms[34]|intern)`;
const OF_STAFF = new RegExp(
  String.raw`(?=[a-z])${NO_WORK}(?:${NOT_AGED}|(?=[^\d\n]{2,40}${AGE}))(?:\b${NAMED_STAFF}(?:[ \t]+(?:\[NAME\]|(?!(?:is|wt|weigh\w*|here|present|at|sa(?:ys|id)|report\w*|stat\w*|got|measured|confirmed|notes?|noted|with|and)\b)\p{L}[\p{L}'’-]+))?|\b${STAFF})[ \t:(]*(?:(?:is|wt|weight|weighs)[ \t:]+)*(?:${AGE}(?:[ \t,(]*(?:(?:is|wt|weight|weighs)[ \t:]+)*${KG})?|${KG})`,
  "giu",
);

/** "ICU nurse 45F lap chole": the line opens with the patient. */
const A_NURSES_WORK = /^\W*(?:icu|er|ed|or|pacu|floor|night|charge|school|travel|college|medical|law)[ \t]+$/i;

/**
 * S-816: a text without a staff member's weight, nor their age where somebody else's is on the text, or nothing else on their line:
 * "TKA surgeon 66F 80 kg" and "lap chole, ICU nurse 45F 70 kg" are the patient's.
 */
function withoutStaff(text: string): string {
  if (!A_STAFF.test(text)) return text;
  const others = over(text, OF_STAFF, KIN_AGES), more = hasAge(others) || NEWBORN_WORD.test(others);
  return text.replace(OF_STAFF, (m: string, at: number) => {
    const weight = A_KG.exec(m);
    // Nobody on staff weighs under 35 kg.
    if (A_NURSES_WORK.test(text.slice(Math.max(0, at - 40), at)) || (weight && kgIn(weight[0]) < 35)) return m;
    if (more) return spaces(m);
    // "nurse 45F lap chole": who opens the text may be the patient.
    if (!text.slice(Math.max(0, at - 200), at).trim()) return m;
    if (!ONE_AGE.test(m)) return spaces(m);
    const from = text.lastIndexOf("\n", at) + 1, to = text.indexOf("\n", at + m.length);
    return /[a-z]{2}/i.test(text.slice(from, at) + text.slice(at + m.length, to < 0 ? undefined : to)) ? m : spaces(m);
  });
}
const A_STAFF = new RegExp(String.raw`\b${STAFF}\b`, "i");

/** S-816: "T&A 6yo 21 kg, nurse, 60 kg": right after staff who are not named it is not said to be the patient's. */
const STAFFS_KG = new RegExp(String.raw`(?<=(?:^|[,;.\n|]|[ \t][-–/])[ \t]*${NO_WORK}\b${STAFF}[ \t]*,[ \t]*)${KG}(?![ \t]*(?:now|today)\b)`, "gi");
const withoutStaffsKg = (text: string) => (A_STAFF.test(text) ? text.replace(STAFFS_KG, (m) => (kgIn(m) < 35 ? m : spaces(m))) : text);

/** S-816: without a comma, or where they open the text, the weight after somebody who is only there is theirs: "mom at bedside 58 kg", "wife here, 58 kg. ACDF 25M". */
const THERE_KG = new RegExp(
  String.raw`(?=[a-z])(?<!\w)(?<!\b(?:per|from)[ \t]+)(${RELATIVE}|${PARENT}|${STAFF})(?!\w)(?:[ \t]+${AGE})?[ \t]+${THERE}(?:[ \t:(][ \t]*(?:(?:wt|weight|weighs|is)[ \t:]+)*${KG}|(?<=^\W*(?:${HIS})(?:${RELATIVE}|${PARENT}|${STAFF})[ \t]+${THERE}[ \t]*),[ \t]*(?:(?:wt|weight|weighs|is)[ \t:]+)*${KG}(?=[ \t]*(?:[.;\n]|$)))`,
  "gi",
);
/** No parent weighs under 35 kg: "mom at bedside 17 kg" is the child's. */
const withoutThere = (text: string) => text.replace(THERE_KG, (m: string, who: string) => withoutKg(m, PARENTS_WORD.test(who) ? 35 : 0));

/** S-820: a part of a text that opens with a relative or a twin. */
const KIN_OPENS = new RegExp(String.raw`^\s*(?:[-•*]\s*)?${HIS}(?:(?:twin|older|younger|big|little)[ \t]+)*(?!recipient|maternal)(?:${RELATIVE}|${PARENT}|twin)(?!\w)(?![ \t]+(?:of|[ab])\b)`, "i");
/** Who is spoken of again there: the patient, or a baby. */
const PATIENT_AGAIN = /\b(?:pt|patient|child|boy|girl|baby|infant|newborn|says?|states?|reports?)\b/i;
/** "She is 80 kg", "89 kg" at the start of the next part. */
const THEIRS_TOO = new RegExp(String.raw`^\s*(?:(she|he)(?:['’]s|[ \t]+(?:is|weighs))?[ \t]+)?(?:about[ \t]+)?${KG}`, "i");
const SHE_IS = new RegExp(String.raw`(?=\d)(?<=(?<!\w)(${RELATIVE}|${PARENT})(?!\w)(?:(?!\b(?:pt|patient|child|boy|girl|baby|infant|newborn|says?|states?|reports?)\b)[^;.\n]){0,40}\b(she|he)(?:['’]s|[ \t]+(?:is|weighs))[ \t]+(?:about[ \t]+)?)${KG}`, "gi");
const [MEN, WOMEN] = [/father|dad|bro|husband|uncle|grandpa|nephew|\b(?:grand)?son|boyfriend|foc/i, /mom|mum|mother|sis|wife|aunt|nana|grandma|niece|daughter|dtr|girlfriend|moc/i];
const agrees = (who: string, pronoun?: string) => !pronoun || !(/^s/i.test(pronoun) ? MEN : WOMEN).test(who);

/** S-820: a text without the numbers of the parts that are about somebody else, the first part never. */
function withoutTheirParts(text: string): string {
  const parts = text.split(/(\n|;|(?<!\d ?[ym]\.o)\.(?=\s))/i);
  let who = "", bare = false;
  // Whether another part has one is asked for each part, so they are counted once: a list of 2,500 lines takes no longer for it.
  const [aged, babies, babyOps] = [hasAge, (t: string) => A_BABY.test(t), (t: string) => BABY_OP.test(t)].map((has) => {
    const on = parts.map(has);
    let count = on.filter(Boolean).length;
    return { others: (i: number) => count > (on[i] ? 1 : 0), left: (i: number) => { const now = has(parts[i]); count += Number(now) - Number(on[i]); on[i] = now; } };
  });
  const birth = ofBirth(text);
  for (let i = 0, seen = false; i < parts.length; i += 2) {
    const part = parts[i];
    if (!part.trim()) continue;
    const first = !seen, kin = KIN_OPENS.exec(part)?.[0] ?? "";
    seen = true;
    if (first && (!kin || namesMore(part.slice(kin.length)))) continue;
    // "wife here, 58 kg. ACDF 25M": the patient comes after.
    if (first && !aged.others(i)) continue;
    const parent = PARENTS_WORD.test(kin);
    // On a birth the mother is the patient, and beside a baby of no written age either of them may be.
    const either = (HER_MOTHER_WORD.test(kin) && birth && !babyOps.others(i)) || (parent && babies.others(i) && !aged.others(i));
    if (kin && !either && !PATIENT_AGAIN.test(part.slice(kin.length))) {
      const own = /,[ \t]*(?:wt|weight)\b/i.test(part);
      const pronoun = /\b(she|he)\b/i.exec(part)?.[1];
      if (agrees(kin, pronoun) && !own) parts[i] = withoutKg(aged.others(i) ? over(part, PERSONS_AGE) : part, parent ? 35 : 0);
      aged.left(i);
      who = kin;
      bare = !over(part.slice(kin.length), PERSONS_AGE).replace(/\p{Lu}\p{Ll}+|\[NAME\]|\bis\b/gu, "").replace(/[\s,:()]/g, "");
      continue;
    }
    const theirs = who ? THEIRS_TOO.exec(part) : null;
    if (theirs && (theirs[1] ? agrees(who, theirs[1]) : bare)) parts[i] = " ".repeat(theirs[0].length) + part.slice(theirs[0].length);
    who = "";
  }
  return parts.join("");
}
/** No parent weighs under 35 kg: "mom, 20 kg" of a child is the child's (S-808). */
const withoutKg = (text: string, from: number) => text.replace(new RegExp(KG, "gi"), (m) => (kgIn(m) < from ? m : " ".repeat(m.length)));
const PARENTS_WORD = new RegExp(String.raw`(?<!\w)(?:${DAD}|${PARENT})(?!\w)`, "i");
const A_BABY = new RegExp(`${NEWBORN_WORD.source}|${BABY_WORD.source}`, "i");
const HER_MOTHER_WORD = /\b(?:mom|mum|mother|moc)\b/i;

/** S-755: a relative who opens the line right before a grown age, with an operation and no other person or age, is the patient. */
const KIN_FIRST = new RegExp(String.raw`^(\W*)((?:${RELATIVE}|${PARENT}))(?=[ \t]*[,:(]?[ \t]*${AGE})`, "i");
function patientFirst(text: string): string {
  const own = text.replace(KIN_FIRST, (_, before: string, who: string) => before + " ".repeat(who.length));
  if (own === text) return text;
  const rest = over(own.replace(new RegExp(AGE, "i"), (m) => " ".repeat(m.length)), new RegExp(KG, "gi")), [first] = agesFound(own);
  // "HTN 20 yrs" of "Grandma 84F" is no other age.
  const alone = agesFound(rest).every((a) => a.form === "bare" && a.lasts && a.years < first.years) && !/\btoddler\b/i.test(rest) && !PEOPLE.test(rest) && !new RegExp(ONLY_THERE, "i").test(rest);
  return alone && namesMore(rest) ? own : text;
}
const PEOPLE = new RegExp(String.raw`(?<!\w)(?:${RELATIVE}|${PARENT}|${NEWBORN}|pt|patient|child|boy|girl|donor|${STAFF})(?!\w)`, "i");

const besideChild = (said: string) => (HER_STATE.test(said) && !MOTHER_OP.test(said) && childsAge(over(said, HER_STATE)) ? over(said, HER_STATE) : said);

/** Between spaces; not of "60 - 70 kg" or "wife - 80 kg". */
const DASHED = new RegExp(String.raw`(?<=[ \t])(?:--|[-–—/|])(?=[ \t]+(?:[a-z]|\d[\d.]*[ -]?(?:[ymwd]|f\b))|(?<!(?<!\bat[ \t]+)\b\d+[ \t]+-+)(?<!(?<!\w)(?:${RELATIVE}|${PARENT}|${STAFF})[ \t]+(?:--|[-–—/|]))[ \t]+\d[\d.]* ?(?:kg|kilo|lb|pound))`, "gi");
/** A text with spaces over every number that is somebody else's, or the patient's of another time. Every reader starts here. */
function notTheirs(said: string, ofWeight = false, both = ofWeight): string {
  // "107 kg / son here": of a weight's words a dash or slash ends a person's as a comma does.
  const people = ANYBODY_ELSE.test(said), text = people ? withoutTheirParts(unnamed(patientFirst(besideChild(ofWeight ? said.replace(DASHED, (m) => ",".padEnd(m.length)) : said)))) : said;
  const now = !A_TIME.test(text) && !text.includes("|") && !/[,\t]/.test(text) ? text : ofWeight ? over(text, THEN, COLUMNS) : over(text, THEN, AGO, COLUMNS);
  if (!people) return patientsAges(now, false, ofWeight, both);
  return patientsAges(withoutThere(withoutStaff(withoutStaffsKg(now))), true, ofWeight, both).replace(SHE_IS, (m: string, who: string, pronoun: string) => (agrees(who, pronoun) ? spaces(m) : m));
}
const ANYBODY_ELSE = new RegExp(String.raw`(?<!\w)(?:${RELATIVE}|${PARENT}|${STAFF}|twin)(?!\w)`, "i");

/** S-808: in a later note, the weight right after a relative: "foster mom, 45 kg", "stepmom small, 45 kg"; not "mom at bedside, 17 kg". */
const kgOf = (who: string) =>
  new RegExp(String.raw`(?=\d)(?<=(?<!\w)(?<!\b(?:per|from|in|as|contact|sick)[ \t]+)(?!recipient)(?:${who})(?!\w)[ \t,:=(]*(?:(?:is|small|thin|petite|short|tall|big|large|only|about|wt|weight|weighs)[ \t,:]+)*)${KG}(?![ \t]*(?:now|today)\b)`, "gi");
const [RELATIVES_KG, DADS_KG, PARENTS_KG] = [`(?!step|father|dad)${RELATIVE}`, DAD, `${DAD}|${PARENT}`].map(kgOf);

const ANY_OTHER_AGE = new RegExp(`${ADULT.source}|${SMALL_AGE}`, "gi");
const SAID = String.raw`((?:[^;.\n]|\.\d)*)`;
const beside = (rest: string, comma: boolean) => new RegExp(String.raw`^[ \t:(${comma ? "," : ""}]*${SIZE}${KG}`, "i").test(rest);

/**
 * `rest`, the words after a donor or the next patient, without those up to where the case's own patient is spoken of again; `first`
 * up to the comma only. Never a long run of spaces, which is slow to read.
 */
function theirsOut(rest: string, first: boolean, back: string): string {
  const theirs = theirPart(rest, back), cut = (first ? theirs.split(",")[0] : theirs).length;
  return " ".repeat(Math.min(cut, 8)) + rest.slice(cut);
}
function theirPart(rest: string, back: string): string {
  const own = rest.search(new RegExp(String.raw`[,(][ \t]*(?:(?:the|this|our|my)[ \t]+)?(?:pt|patient|${back})\b`, "i"));
  return own < 0 ? rest : rest.slice(0, own);
}
type Hers = (age: string) => boolean;
/** "6 wks XRT", "2 yrs ago": how long, not how old. */
const SPAN = /\b\d{1,2}[ -]?(?:wks?|weeks?|mos?|months?|yrs?|years?|y)(?=[ \t]+(?:ago|of|later|prior|xrt|post)\b)/gi;
const foreign = (words: string, hers: Hers) => (words.replace(SPAN, " ").match(ANY_OTHER_AGE) ?? []).some((age) => !hers(age));

const NEXT = new RegExp(String.raw`\b(next|other|another|following|second|2nd|third|3rd|last)[ \t]+(pt|patient|case)\b${SAID}`, "gi");
/** "TKA 70M; next 58F lap chole 84 kg", "f/b 58F". */
const NEXT_AGE = new RegExp(String.raw`\b(?:next|f\/b|followed by|to follow|then)\b[: \t]+${SAID}`, "gi");
/** The other case or patient is not there, so the words after the comma are this patient's. */
const NOT_COMING = /^[ \t]*(?:(?:is|was|got|has been)[ \t]+)?(?:cancel\w*|bump\w*|ran|late|no[ -]?show\w*)\b/i;
const CASE_ONLY = /^[ \t]*(?:(?:is|was|got|has been)[ \t]+)?(?:delay\w*|mov(?:ed|ing)|push\w*|on hold|plan|of|today)\b/i;

/** S-808: a note without what it says of another patient. "2nd case" is this patient's own place in the day. */
const withoutNext = (note: string, hers: Hers, firstLine: boolean) =>
  note
    .replace(NEXT, (all: string, which: string, who: string, rest: string, at: number) => {
      const isCase = /^case$/i.test(who), other = foreign(theirPart(rest, "patient"), hers);
      const place = /^(?:second|2nd|third|3rd|last)$/i.test(which) && (isCase || /^[ \t]*(?:of|today)\b/i.test(rest));
      if ((place && !other) || /\b(?:of|after|before|between)[ \t]+(?:the[ \t]+)?$/i.test(note.slice(0, at))) return all;
      // A case may begin so: "next case 70M TKA 92 kg".
      const before = note.slice(0, at);
      if (firstLine && !other && !(new RegExp(ANY_OTHER_AGE.source, "i").test(before) && (beside(rest, false) || /[.;\n]\s*$/.test(before)))) return all;
      const only = NOT_COMING.test(rest) || (isCase && (CASE_ONLY.test(rest) || /,[ \t]*(?:wt|weight)\b/i.test(rest)));
      return " ".repeat(Math.min(8, all.length - rest.length)) + theirsOut(rest, only && !other, "patient");
    })
    .replace(NEXT_AGE, (all: string, rest: string) => (foreign(theirPart(rest, "patient"), hers) ? theirsOut(all, false, "patient") : all));

/** What stands beside "donor" and is no person, or one not there yet: "donor kidney", "donor-site", "donor CMV neg", "donor OR time". */
const DONORS_THING = /^[ \t:-]+(?:[LR][ \t]+)?(?:kidneys?|livers?|hearts?|lungs?|pancreas|organs?|sites?|grafts?|marrow|blood|milk|lobes?|bones?|tendons?|hamstring|skin|thigh|leg|arm|vein|fibula|eggs?|sperm|corneas?|tissue|cmv|ebv|hcv|hbv|hep [bc]|kdpi|or time|eta|after|pending|accepted|call|run|team|cross[ -]?clamp|ischemic|specific|allograft|not here|on site|neph\w*|side|bronch\w*|on pump)\b/i;
/** Before "donor": the past, a donation, or nobody yet. */
const NO_PERSON = /\b(?:s\/p|prior|previous|hx|history|regular|blood|plasma|sperm|egg|cadaver\w*|allograft)\b[^,;.\n]*$/i;
const NOBODY_YET = /\b(?:deceased|awaiting|waiting (?:on|for)|no|matched|related|unrelated|kdpi \d+%?)[ \t]*$/i;
const DONORS_OP = /\bdonor\b[^,;.\n]*(?:ectomy|procurement|harvest|donation|\bneph\b)/i;
const TRANSPLANT = /\b(?:transplant\w*|tx|txp|[dl][dr]?[kl]t|lrkt|b?olt|bmt|h?sct)\b/i;
/** "living donor kidney transplant 45M": the operation's name. */
const DONOR_OP = /^[ \t-]+(?:\w+[ \t-]+){0,2}(?:transplant\w*|tx|txp)\b/i;
const FAMILY = new RegExp(String.raw`\badult\b|(?<!\w)(?:${RELATIVE}|(?!recipient)${PARENT})(?!\w)`, "i");
/**
 * S-808: the other end of a transplant is a sister, who never is the patient. "Donor nephrectomy" is the donor's own case. Another
 * person's age, a relative or a weight right beside says that the donor's numbers follow; on a transplant, a note about the donor
 * does too, unless it is of an organ or of nobody yet.
 */
function withoutOtherEnd(operation: string, note: string, hers: Hers, firstLine: boolean): string {
  const transplant = TRANSPLANT.test(operation.replace(/\b(?:s\/p|hx|prior|previous)\b[^,;.\n]*/gi, " "));
  const [own, other] = /\bdonor\b/i.test(operation) && (!transplant || DONORS_OP.test(operation)) ? ["donor", "recipient"] : ["recipient", "donor"];
  const theirCase = transplant || own === "donor";
  const left = note.replace(new RegExp(String.raw`\b${other}\b${SAID}`, "gi"), (all: string, rest: string, at: number) => {
    const before = note.slice(0, at), theirs = theirPart(rest, own);
    if (other === "donor" && (NO_PERSON.test(before) || DONOR_OP.test(rest))) return all;
    const person = foreign(theirs, hers) || (theirCase && FAMILY.test(theirs));
    if (!person && NOBODY_YET.test(before) && !beside(rest, false)) return all;
    const surely = person || beside(rest, theirCase);
    if (!surely && (firstLine || !theirCase)) return all;
    const thing = !surely && other === "donor" && DONORS_THING.test(rest);
    return (thing ? "" : "sister").padEnd(8) + theirsOut(rest, thing, own);
  });
  return theirCase ? left.replace(new RegExp(String.raw`\b${own}\b`, "gi"), "pt") : left;
}

const KG_THEN_KIN = new RegExp(String.raw`${KG}[ \t]+(?=${RELATIVE}[ \t:]+(?:(?:is|wt|weight|weighs)[ \t:]+)*${KG})`, "gi");
/** The weight right after a relative. No parent weighs under 35 kg: "mom, 20 kg" of a child is the child's; "here w/ mom, 48 kg" a teenager's. */
function withoutTheirKg(operation: string, text: string, hers: Hers): string {
  // "116 kg husband 113 kg": without his, hers must not become his.
  const note = over(text.replace(KG_THEN_KIN, (m: string) => `${m.trimEnd()};`.padEnd(m.length)), RELATIVES_KG);
  if (MOTHER_OP.test(operation)) return over(note, DADS_KG);
  const teen = !hers("40 yo") && ["12 yo", "14 yo", "16 yo", "17 yo"].some(hers);
  return note.replace(PARENTS_KG, (m: string, at: number) =>
    kgIn(m) < 35 || (teen && /(?:\b(?:with|by|for|no|consent)|\bw\/)[ \t]*(?:[\w-]+[ \t]*(?:[+&]|and)[ \t]*)?[\w-]+[ \t,]*$/i.test(note.slice(0, at))) ? m : " ".repeat(m.length));
}
/** The first age on a line, for a line of two. */
export const firstAge = (text: string) => new RegExp(ANY_OTHER_AGE.source, "i").exec(text)?.[0];
/** S-818: the same for the first line of a case, which names its own operation: "kidney transplant 45M, donor 40F 60 kg". */
export function firstLine(said: string, hers: Hers): string {
  const text = withoutStaff(over(short(said), THEN, COLUMNS)), typed = patientsAges(text, ANYBODY_ELSE.test(text), true, true, true);
  // "hernia 2 mo old, donor 45 kg": the word alone does not make it a donor's operation.
  const operation = DONORS_OP.test(typed) ? typed : typed.replace(/\bdonor\b/gi, " ");
  return withoutTheirKg(typed, withoutOtherEnd(operation, withoutKids(withoutNext(typed, hers, true)), hers, true), hers);
}

/**
 * S-760: a note for a case that has its operation already, so that each word of family is read for who it is. For another
 * operation than a mother's, hers is left out ("mom G2P1 82 kg, C/S yesterday"). On a mother's own, a parent's word is read as
 * the patient, so her family is called a sister, who never is ("hysterectomy 52F", then "her mom is 66 kg"). `hers`: an age
 * could be the patient's.
 */
export function familyAside(operation: string, typed: string, hers: (age: string) => boolean): string {
  return withoutTheirKg(operation, unnamed(familyOf(operation, typed, hers)), hers);
}

function familyOf(operation: string, typed: string, hers: (age: string) => boolean): string {
  const note = withoutOtherEnd(operation, withoutKidsNote(withoutNext(typed.replace(IN_LAW, "sister"), hers, false)), hers, false);
  if (!operation || !PARENT_WORD.test(note)) return note;
  if (!MOTHER_OP.test(operation)) return over(note, MOTHER_OPS, MOTHER_STATES);
  const family = note.replace(HER_FAMILY, "sister");
  const another = (family.match(KIN_AGES) ?? []).some((age) => !hers(age));
  return another || !MOTHER_OP.test(operation.replace(NO_BIRTH, " ")) ? family.replace(HER_MOTHER, "sister") : family;
}

const MASKED_WEIGHT = /(?<![\d.])(\d{1,3}(?:\.\d+)?) ?(kg|kilo|lb|pound)\w*/gi;
/** S-760: a text without each weight that follows a name on its line, unless it is said to be a weight or today's. */
export const withoutNamed = (text: string) =>
  text.replace(/(?<=\[NAME\][^\n]*)(?<!\b(?:wt|weight|weighs|now|today)[ \t:]*)(?<![\d.])\d{1,3}(?:\.\d+)? ?(?:kg|kilo|lb|pound)\w*(?![ \t]*(?:now|today)\b)/gi, (m) => " ".repeat(m.length));
/** S-760: an operation's name as kept may hold the numbers of its line ("hernia repair 5 kg 2 mo old"), true of that day only. */
export const withoutNumbers = (operation: string) => over(operation, MASKED_WEIGHT, GROWN_AGES, CHILD_YEARS, BABY_AGES).trim();
const SMALL_AGES = new RegExp(SMALL_AGE, "gi");
/** Words said of a person, or a name: "Ruth, wt", "small,"; not "spinal,", "GETA, ASA 3,". For a grown patient at least one. */
const WHO_THEN = /^[\s,:(]*((?:(?:small|thin|petite|short|tall|big|large|obese|only|here|present|also|is|\p{Lu}\p{Ll}[\p{Ll}'’-]*)[\s,:(]+){0,2})(?:(?:wt|weight|weighs)[\s:]*)?$/u;
const STAFF_BEFORE = /\b(?:dr|doctor|surgeon|attending|anesthesiologist|crna|ob|cards|cardiologist|pcp|per|by|d\/w|spoke with)\b[.\s:]*$/i;
const CUT_AGE = new RegExp(String.raw`(?<![\w.:/#-]|\b(?:asa|ps|mp|mallampati|mac|or|rm|room|bed|bay|case|pod|grade|stage|endo|cath|l&d|ir|mri|gi|ep|pacu)[ #]*)\d{1,2} ?\[NAME\][ \t,(]*(?:${ADULT.source}|${SMALL_AGE})`, "i");
const maskedAge = (age: string) => new RegExp(String.raw`(\[NAME\][ \t,:(]*(?:is[ \t]+)?)${age}`, "gi");
const [MASKED_AGE, MASKED_SMALL_AGE] = [ADULT.source, SMALL_AGE].map(maskedAge);
const PATIENTS_AGE = [ADULT, KID, BABY_AGE, NEWBORN_WORD];
/**
 * S-760: a text that names were taken out of, where nothing else is left of it, without a weight that may be a relative's:
 * "stepmom 89 kg" became "[NAME] 89 kg". The patient's own name stands before the patient's age.
 */
export function withoutMasked(text: string): string {
  if (!text.includes("[NAME]")) return text;
  // S-807: the end of the patient's age went with a name ("T&A 6[NAME] 44F 89 kg"): what follows is somebody else's.
  if (CUT_AGE.test(text)) return over(text, MASKED_WEIGHT, GROWN_AGES, SMALL_AGES);
  const child = [KID, BABY_AGE, NEWBORN_WORD].some((x) => x.test(text));
  const own = text.replace(MASKED_WEIGHT, (words, n: string, unit: string, at: number) => {
    const line = text.slice(text.lastIndexOf("\n", at) + 1, at), name = line.lastIndexOf("[NAME]");
    const between = name < 0 ? "" : line.slice(name + 6);
    const gone = " ".repeat(words.length);
    // "6yo T&A, [NAME] 44F, 89 kg", "45M TKA [NAME] 82 kg". In "45M TKA [NAME], 82 kg" the name is the surgeon's.
    const beside = name >= 0 && (child ? /^[\s,:(]*$/ : /^[\s:(]*$/).test(between.replace(ADULT, "").replace(/\b(?:is|wt|weight|weighs)\b/gi, ""));
    const aged = PATIENTS_AGE.some((x) => x.test(text.slice(0, at - between.length)));
    if (beside && aged) return gone;
    // S-807: "T&A 6yo, [NAME] small, 45 kg", "TKA 70M, [NAME] Ruth, 89 kg", "T&A 6yo\n[NAME] 9yo 30 kg": after the patient's age it may
    // be a relative who lost the word for it. Said to be a weight or today's, and not theirs by their name, it stays.
    const said = /\b(?:now|today)[ \t:]*$/i.test(between) || /^[ \t]*(?:now|today)\b/i.test(text.slice(at + words.length));
    const others = over(between, GROWN_AGES, SMALL_AGES), who = WHO_THEN.exec(others);
    if (name >= 0 && aged && !said && who && (child || who[1] || others !== between) && !STAFF_BEFORE.test(line.slice(0, name))) return gone;
    // So heavy, and beside a name without the child's own age, it is not the child's: "[NAME] obese 120 kg", "89 kg [NAME]".
    const heavy = Number(n) * (/^[lp]/i.test(unit) ? LB_TO_KG : 1) >= 50;
    const named = (name >= 0 && !KID.test(between)) || /^[ \t]*\[NAME\]/.test(text.slice(at + words.length));
    return child && heavy && named ? gone : words;
  });
  // A grown person's age beside a name, after the child's own: "6yo T&A, [NAME] 44F".
  const grown = own.replace(MASKED_AGE, (words, name: string, at: number) =>
    [KID, BABY_AGE, NEWBORN_WORD].some((x) => x.test(own.slice(own.lastIndexOf("\n", at) + 1, at))) ? name + " ".repeat(words.length - name.length) : words);
  // S-807: a child's too, after any age: "hernia 2 mo old, [NAME] 9yo".
  return grown.replace(MASKED_SMALL_AGE, (words, name: string, at: number) => (PATIENTS_AGE.some((x) => x.test(grown.slice(0, at))) ? name + " ".repeat(words.length - name.length) : words));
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

/** S-469: in a note, "shoulder scope" is a shoulder arthroscopy. The board keeps its own short list (boardChecklists.ts). */
export function noteProcedure(text: string, child?: boolean): ReturnType<typeof findProcedure> {
  const hit = findProcedure(text, child);
  const scope = hit || child ? null : /\bshoulder scope\b(?!\s+revision)/i.exec(text);
  const found = scope && findProcedure("shoulder arthroscopy", child);
  return found ? { ...found, text: scope[0] } : hit;
}

const isOpenTitle = (id: string) =>
  /^open\b/i.test(caseSetups.find((x) => x.id === id)?.title ?? "");

/** The attending among the resident's own staff names, as saved, and the words that name him (S-460, S-670). */
export function findAttending(
  clean: string,
  keepNames: string[],
): [string, string] | undefined {
  const { attending } = readPeople(clean, keepNames);
  if (!attending) return undefined;
  const before = clean.slice(Math.max(0, attending.from - 24), attending.from);
  return [keepNames[attending.i].trim(), `${before.match(/\S+\s*$/)?.[0] ?? ""}${clean.slice(attending.from, attending.to)}`.trim()];
}

export function parsePlanText(
  text: string,
  keepNames: string[] = [],
  /** The words before any name was taken out, where `text` has lost some. The weight is read from them, and whose case it is. */
  typed = text,
): ParsedPlan {
  const parsed = parseCaseText(text, keepNames, typed);
  const plan: PlanFields = {};
  const planEvidence: ParsedPlan["planEvidence"] = {};
  // Read as typed: the de-identifier takes "newborn, mom" for a name, and the baby's word with it (S-669).
  const weight = findWeightKg(typed);
  if (weight) [plan.weightKg, planEvidence.weightKg] = weight;
  const height = findHeightCm(parsed.clean);
  if (height) [plan.heightCm, planEvidence.heightCm] = height;
  const procedure = noteProcedure(
    parsed.clean,
    childFromBand(parsed.fields.ageBand),
  );
  if (procedure) {
    plan.procedure = procedure;
    planEvidence.procedure = procedure.text;
  }
  const attending = findAttending(parsed.clean, keepNames);
  if (attending) [plan.attending, planEvidence.attending] = attending;
  return { ...parsed, plan, planEvidence, asked: namesAttending(text, keepNames) };
}
