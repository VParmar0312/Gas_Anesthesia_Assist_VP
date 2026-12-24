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
import { mayBeName } from "./laterNames";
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
const RELATIVE = String.raw`(?:(?:step-?)?(?:father|dad)|sister|brother|sibling|sibs?|bro|sis|wife|husband|spouse|partner|(?<!\b(?:(?:\d|1[0-7])[ -]?(?:yo|y\/o|(?:years?|yrs?)(?:[ -]old)?)|(?:mo|m\/o|mths?|months?)(?:[ -]old)?|newborn|infant)[ \t]+)(?:son|daughter)|(?<!\b(?:old|yo|y\/o|mo|m\/o|newborn|infant)[ \t]+)grand(?:son|daughter)|dtr|cousin|aunt|uncle|niece|nephew|(?:girl|boy)?friend|fianc[eé]e?|roommate|caregiver)(?:['’]s)?`;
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
/** The ages of a child as they are spoken. */
const SPOKEN = "(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|(?:thir|four|fif|six|seven)teen)";
/** A child or teenager, by age or word. */
const KID = new RegExp(String.raw`(?<!ty[ -])\b${SPOKEN}[ -]years?[ -]old|\b(?:\d|1[0-7])[ -]?(?:yo|y\/o|y\.o\.?|yrs?|years?|y)(?:[ -]?old)? ?[mf]?(?!\w)(?![ \t]+(?:ago|after|post))|\b(?:\d|1[0-7])[mf]\b|\b(?:toddler|child|(?<!\b(?:baby|newborn|neonate|infant|preemie|twin) )(?:boy|girl))\b`, "i");
const HIS = String.raw`(?:(?:his|her|the|(?:pt|patient)['’]?s|legal|foster|bio(?:logical)?|birth|adoptive|step)[ \t]+)*`;
/** A child's line: the number in a parent's words, up to the comma or the child's own age ("110 kg dad with 6 yo 22 kg"). */
const STATES = "bedside|present|consent|says|states|reports";
const THEIRS = new RegExp(
  String.raw`(?<!\w)(?<!\b(?:per|from)[ \t]+)(?:(?!step|father|dad)${RELATIVE}(?!\w)(?:(?!${STATES})[^,;.\n])*|(?:(?:step-?)?(?:father|dad)|${PARENT})(?!\w)(?:(?!${STATES}|${KID.source})[^,;.\n])*)$`,
  "i",
);
/** A grown relative right before a number, their age between or not ("mom 31F, 82 kg", "dad 40M (110 kg"). */
const KIN = String.raw`(?<!\w)(?<!\b(?:per|from)[ \t]+)(?!recipient)(?:${RELATIVE}|${PARENT})(?!\w)[ \t,:=(]*(?:(?:is|aged?|an?)[ \t:]+)*(?:(?<=\b(?:is|aged?)[ \t]+)\d\d[ \t,]+)?`;
const TENS = "(?:twenty|thirty|forty|fifty|sixty|seventy|eighty)(?:[ -](?:one|two|three|four|five|six|seven|eight|nine))?";
const AGE = String.raw`(?:1[89]|[2-9]\d|${TENS})[ -]?(?:(?:yo|y\/o|y\.o\.?|yrs?|years?|y)(?:[ -]old)?[ ]?(?:female|male|woman|man|lady|[mf])?|[mf])(?!\w)`;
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
const KIN_ILL = new RegExp(String.raw`${KIN}(?:${GROWN_AGE})?(?:obese|heavy|diabetic|smoker|(?:with|w\/|has)(?!\w)[^,;.\d\n]*)[ \t,(]*(?:(?:is|wt|weight|weighs)[ \t:]+)*$`, "i");
/** S-760: of these a relative who is no parent is never the patient, whatever the line is about: "C/S, sister obese, 82 kg". */
const RELATIVE_ILL = new RegExp(String.raw`${KIN.replace(`|${PARENT}`, "")}(?:${GROWN_AGE})?(?:obese|heavy|diabetic|smoker)[ \t,(]*(?:(?:is|wt|weight|weighs)[ \t:]+)*$`, "i");
/** "wife Linda, 82 kg": the relative's name. */
const KIN_NAME = new RegExp(String.raw`(?<!\w)((?:${RELATIVE}|${PARENT})[ \t]+)((?:\(?\p{L}[\p{L}'’-]+\)?[ \t]*){1,2})`, "giu");
const unnamed = (text: string) =>
  text.replace(KIN_NAME, (_, who: string, next: string) => {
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
    String.raw`(?<=(?<!\w)(?!recipient)(?:${who})(?!\w)[ \t:=(${gap}]*(?:(?:is|aged?|an?)[ \t:]+)*${theirWeight(gap)})(?:${AGE}|\[AGE>89\])|\b${AGE}(?=[ \t(]+${THEIR_WEIGHT}${HIS}(?!recipient)(?:${who})(?!\w)(?!${ONLY_THERE}|[ \t,(]*${AGE}|${SMALL_ONE}))`,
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
    // "acetaminophen 1 g over 50 kg".
    String.raw`\d ?(?:g|mg|mcg|units?)[ \t]+(?:over|under)`,
  ].map((x) => `(?:${x})[ \\t]*$`).join("|"),
  "i",
);
/** "for 120 kg or more", "when 120 kg or greater". */
const RULE_TAIL = /^[ \t]*(?:dummy|manikin|mannequin)\b|^[ \t]*(?:or|and)[ \t]+(?:more|greater|over|above|less|under|below|heavier|lighter)\b|^[ \t]*(?:or|and)[ \t]+up(?=[ \t]*(?:$|[,;:.)\n]|(?:gets?|gives?|needs?|takes?|use)\b))/i;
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
const ADULT = new RegExp(String.raw`\b(?:1[89]|[2-9]\d|${TENS})[ -]?(?:(?:yo|y\/o|y\.o\.?|yrs?|years?) ?[mf]?|[mf])(?!\w)`, "i");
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
const CHILD = /\b(?:\d|1[0-7])[ -]?(?:yo|y\/o|y\.o\.?|yrs?|years?|y) ?[mf]?(?!\w)|\b\d{1,3}[ -]?(?:mo|mos|m\/o|mths?|months?|wks?|weeks?|days?)[ -]?(?:old)?\b|\b(?:neonate|newborn|infant|toddler|child|boy|girl)\b/i;

/**
 * S-669: whose case a line is that speaks of a baby or child and of a grown person. Decided once for the whole line, from
 * short closed lists: the wrong person's weight is a dose twenty times too large, an empty box is safe.
 */
/** Operations only a newborn or an infant has. */
const BABY_OP =
  /\b(?:TEF|(?:tracheo-?o?esophageal|TE) fistula|[a-z]+ atresia|gastroschisis|omphalocele|PDA|NEC|CDH|diaphragmatic hernia|pylor(?:ic|omyotomy)|(?:myelo)?meningocele|spina bifida|imperforate an(?:us|al)|anoplasty|PUV|norwood|glenn|arterial switch|TGA|HLHS|cleft (?:lip|palate)|kasai|hirschsprung\w*|meconium ileus|craniosynostosis|frenotomy|tongue[- ]tie|ROP laser|laser (?:for )?ROP)\b/i;
/** A mother's operation or a birth's trouble. A bare "laceration", "hematoma" or "uterine inversion" may be somebody else's. */
const MOTHER_OP =
  /\b(?:c\/s|c-?section|(?<!\b(?:frozen|cross)[- ])section|(?:c-?|post-?)?cesarean|caesarean|labou?r|pph|post-?partum h(?:a)?emorrhage|(?:uterine )?(?:atony|rupture)|bakri(?: balloon)?|b-?lynch|p?p?tl|btl|tubal|d ?(?:&|\+|and) ?[ce]|(?:retained )?(?:poc|placenta\w*)|hysterectomy|uterine artery emboli[sz]ation|episiotomy(?: hematoma)?|(?:(?:perineal|vaginal|labial|cervical|sulcal|degree)[ \t]+)?tears?|(?:perineal|vaginal|vag|labial|cervical|sulcal|degree)[ \t]+(?:lac\w*|repair|hematoma)|cerclage|n?svd|tolac|vbac|(?:forceps|vacuum|vaginal)[ \t]+(?:assisted[ \t]+)?(?:deliver\w*|extraction|birth)|exit procedure|fetoscopic|(?:epidural )?blood patch|pdph|(?:i ?& ?d[ \t]+)?(?:mastitis|breast abscess)(?:[ \t]+i ?& ?d)?)(?!\w)/i;
const MOTHER_STATE = /\bg\d+ ?p\d|\b(?:post-?partum|ppd ?#?\d*|pregnan\w*|gravid|parturient|iup|l&d|uterine inversion|macrosomia)\b/i;
/** A chart's words for a newborn or an infant. "Baby" alone is also a family's word, and "twin" or "BB" may be neither. */
const NEWBORN_WORD = /\b(?:newborn|neonat(?:e|al)|infant|pree?m(?:ie|ature)?|preterm|DOL ?#?\d+|ex-? ?\d\d ?-?w(?:ee)?ks?|\d\d ?-?weekers?)\b(?!['’]s?\b|[- ](?:size|team|resus\w*|warmer|beats?|atrial|ventricular|contractions?|complex\w*|menopause))/i;
const BABY_AGE = new RegExp(String.raw`\b(?:\d{1,2}[ -]?(?:days?|do|d\/o)|1?\d[ -]?(?:wks?|weeks?|wo|w\/o(?=[ \t]*(?:old|[mf]\b|,)))|[1-3]?\d[ -]?(?:m\/o|mths?|mos?|months?)|(?<!ty[ -])${SPOKEN}[ -](?:day|week|month)s?(?=[ -]old))(?:[ -]?(?:old|o))?\b(?![ \t]+(?:ago|post|after|s\/p|pregnan|labou?r|of\b))`, "i");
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

type Kind = "now" | "plain" | "thing" | "parent" | "relative" | "newborn" | "unsure" | "weak" | "change" | "other";
type Weighed = { kg: number; metric: boolean; words: string; kind: Kind; bw?: boolean; donor?: boolean; its?: boolean };
/** Those that could be a patient's, and so tell a baby from a grown person. */
const couldBeTheirs = (found: Weighed[]) => found.filter((f) => !["change", "other", "thing", "relative"].includes(f.kind));
const ANOTHER = [PARENT_WORD, NEWBORN_WORD, BABY_WORD, ADULT];
function caseOf(text: string, theirs: Weighed[]) {
  const all = theirs.map((f) => f.kg), [least, most] = [Math.min(...all), Math.max(...all)];
  // "4yo 17 kg, wt today 21 kg": a child who grew past 20 kg, not a baby and a grown person.
  if (least < 20 && most >= 20 && most <= 1.5 * least && KID.test(text) && !ANOTHER.some((x) => x.test(text))) return undefined;
  return whoseCase(text, least < 20, most >= 20);
}

const CHILD_YEARS = /\b(?:\d|1[01])[ -]?(?:yo|y\/o|y\.o\.?|yrs?|years?|y)(?:[ -]?old)? ?[mf]?(?!\w)|\b(?:\d|1[01])[mf]\b/gi;
const CHILD_OLD = /\b(?:\d|1[0-7])[ -]?(?:yo|y\/o|(?:years?|yrs?)[ -]old)\b/i;
/** Whoever has an age in years is no newborn. */
const YEARS = new RegExp(String.raw`${ADULT.source}|\b1?\d[ -]?(?:yo|y\/o|y\.o\.?|yrs?|years?)(?!\w)`, "i");
const ANY_AGE = new RegExp(String.raw`\[AGE>89\]|${[ADULT, KID, CHILD_YEARS, NEWBORN_WORD, BABY_AGE].map((x) => x.source).join("|")}`, "gi");
const over = (from: string, ...ages: RegExp[]) => ages.reduce((t, re) => t.replace(re, (m) => " ".repeat(m.length)), from);
const GROWN_AGES = new RegExp(String.raw`${ADULT.source}|\[AGE>89\]`, "gi");
const [NEWBORN_WORDS, BABY_AGES] = [NEWBORN_WORD, BABY_AGE].map((x) => new RegExp(x.source, "gi"));
/** Without one of these a line speaks of one person. */
const SECOND_PERSON = [PARENT_WORD, NEWBORN_WORD, BABY_WORD, BABY_AGE, BABY_OP, KID];

/**
 * S-693, S-706: `text` with spaces over every age that is not the patient's, a newborn's word too, from the same answer as
 * the weight. Every reader of an age reads this.
 */
function agesOn(said: string): string {
  const text = unnamed(said);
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
  const one = [ADULT, KID, BABY_AGE].some((x) => x.test(alone)) ? alone : own;
  // "60M hip fx, 3 week old wound": who has years is no newborn.
  return YEARS.test(one) ? over(one, NEWBORN_WORDS, BABY_AGES) : one;
}

/** S-690: a line without the ages of the patient's family, for who looks for a second patient on it. */
export function withoutKin(typed: string): string {
  const text = unnamed(typed), own = over(text, KIN_AGES);
  return [ADULT, KID, BABY_AGE].some((x) => x.test(own)) ? own : text;
}

/** The same for a text that names were taken out of: `typed`, the words before that, says whose each age is. */
export function ownAges(text: string, typed = text): string {
  const own = agesOn(typed);
  if (text === typed) return own;
  if (!own.trim()) return " ".repeat(text.length);
  const kept = (age: string) => own.includes(age) || (age === "[AGE>89]" && /\b(?:9\d|1[0-4]\d)/.test(own));
  return text.replace(ANY_AGE, (m) => (kept(m) ? m : " ".repeat(m.length)));
}

/**
 * Weight with a unit: "82 kg", "4.2kg", "180 lbs", "154 pounds". Every one in the text is read with the words beside it:
 * an ideal, lean, adjusted, prepregnancy, earlier or fetal weight, an amount lost and a tumor's weight are left out
 * (S-477). A weight said to be the one now is taken first, then the only one left. When two that differ are left, none is
 * taken: an empty box is safer than the wrong weight under a dose.
 */
function weightsOn(text: string): Weighed[] {
  const found: Weighed[] = [];
  let from = 0;
  // A grown patient whose own age is written: a mother or father on the line is somebody else.
  const adults = ADULT.test(text.replace(KIN_AGES, " ")) && !MOTHER_OP.test(text) && !MOTHER_STATE.test(text);
  const twoAges = (text.match(new RegExp(ADULT.source, "gi")) ?? []).length > 1;
  const kid = KID.test(text), baby = [NEWBORN_WORD, BABY_OP, BABY_AGE, CHART_BABY, /\bbaby/i].some((x) => x.test(text));
  for (const m of text.matchAll(
    /(?<![\w/.]|\d,)(\d{1,3}(?:\.\d{1,2})?|\d{4}(?=\s*g))\s*(kg|kgs|kilograms?|kilos?|lbs?|pounds?|g|gms?|grams?)\b(?!\s*\/(?!\s*(?:\d|[A-Z]BW\b|(?<=\s)(?!(?:min|hr?|hours?|days?|doses?)\b)[a-z])))/gi,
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
    else if ((RULE_LEAD.test(before) && !(last && /^[ \t]*>+[ \t]*$/.test(before)) && !(/\bup to[ \t]*$/i.test(before) && UP_TO_NOW.test(after))) || RULE_TAIL.test(after) || ANYBODY.test(before) || (ANYBODY_LEAD.test(before) && ANYBODY_TAIL.test(after))) kind = "change";
    else if (RELATIVE_LEAD.test(before) || DONOR_IS.test(before) || (!ADULT.test(text) && (CHILD.test(text) || YOUNG.test(text)) && (DONOR_BY.test(before) || DONOR_AFTER.test(after) || (/\bdonor\b/i.test(text) && DONOR_KIN.test(after))))) kind = "relative";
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
    else if (kid && THEIRS.test(before)) kind = "relative";
    // "6 yo T&A, mom 31F, 82 kg", "6 yo T&A, 82 kg mom": so heavy, it is not the child's.
    else if (kid && kg >= 50 && (KIN_BY.test(before) || KIN_ILL.test(before) || KIN_AFTER.test(after))) kind = "relative";
    else if (!kid && kg >= 20 && (RELATIVE_BY.test(before) || RELATIVE_ILL.test(before) || (adults && (KIN_BY.test(before) || KIN_ILL.test(before))))) kind = "relative";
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
    found.push({ kg, metric, words: m[0], kind, bw: /\bBW[ :]*$/i.test(before), donor: DONOR_LEAD.test(before), its: kind === "thing" && THING_TAIL.test(after) });
  }
  return found;
}

/** Of the mother's operations, those that are no birth: there "mom" in a later note is the patient's own mother. */
const NO_BIRTH = /\b(?:hysterectomy|d ?(?:&|\+|and) ?[ce]|b?tl|tubal|uterine artery emboli[sz]ation|mastitis|breast abscess)(?!\w)/gi;
/** The family of a woman who gives birth herself: "her mom", not "mom" alone. */
const HER_FAMILY = /\b(?:(?:(?:her|his|foster|adoptive|(?:pt|patient)['’]?s)[ \t]+)+(?:mom|mum|mother)|step-?(?:mom|mum|mother|dad|father)|parents?|dad|father|nana|aunt|uncle|grand(?:mother|father|ma|pa)|guardian|fo[cb])\b/gi;
const IN_LAW = /\b(?:mom|mum|mother|dad|father)[- ]in[- ]law\b/gi;
const HER_MOTHER = /\b(?:mom|mum|mother|maternal|moc)\b/gi;
const STAFF = String.raw`(?:nurse|rn|crna|tech|scrub|circulator|doula|midwife|surgeon|resident|anesthesiologist)`;
const SIBLING = String.raw`(?:(?:his|her|the|(?:pt|patient)['’]?s|twin|older|younger|big|little)[ \t]+)*(?:sister|brother|sibling)`;
const KG = String.raw`(?<![\d.])\d{1,3}(?:\.\d+)?[ \t]?(?:kg|kilos?|lbs?|pounds?)\b`;
/**
 * S-805, S-806: a bystander's weight: "nurse 70 kg", and after a comma "70 kg nurse". Not "84 kg nurse at bedside", where the
 * nurse is only there, "per RN 22 kg", "SNF resident 60 kg" or a patient who is a nurse ("34F nurse 70 kg").
 */
const BYSTANDER = new RegExp(String.raw`(?<=\S\s{0,3})(?<!\b(?:an?|as|retired|former|works?|per|by|from|home|snf|nh|alf|ltc|living|care|facility)[ \t]+)(?<!\b${AGE}[ \t]+(?:[a-z&]+[ \t]+)?)\b${STAFF}[ \t]+(?:(?:is|wt|weight|weighs)[ \t:]+)*${KG}|(?<=[,;.][ \t]*)${KG}[ \t]+(?:${STAFF}|${SIBLING})(?=[ \t]*(?:[,.;)\n]|$|(?:at|in|here|present)\b))`, "gi");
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
  const family = own.replace(OWN_PARENT, " ").replace(IN_LAW, "sister").replace(HER_FAMILY, "sister");
  const mother = family.search(HER_MOTHER), grown = family.search(ADULT);
  return grown >= 0 && grown < mother && !MOTHER_OP.test(family.replace(NO_BIRTH, " ")) ? family.replace(HER_MOTHER, "sister") : family;
}

function ownWeight(said: string): { kg: number; words: string; kind: Kind } | undefined {
  const text = unnamed(asideOf(said));
  if (UNKNOWN.test(text) || PAIR_TAIL.test(text)) return undefined;
  const found = weightsOn(text), theirs = couldBeTheirs(found);
  const kid = KID.test(text), whose = caseOf(text, theirs);
  if (whose === "unsaid") return undefined;
  // The other person's weight goes; what is left is the patient's, whatever word of family stands beside it.
  if (whose) for (const f of theirs) f.kind = whose === "young" === f.kg < 20 ? (f.kind === "parent" ? "plain" : f.kind) : "relative";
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
    if (found.some((f) => f.kind !== "parent" && f.kind !== "relative" && kg < 0.4 * f.kg)) return undefined;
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
const SMALL_AGE = String.raw`(?<![\w.])(?:\d|1[0-7])[ -]?(?:(?:yo|y\/o|y\.o\.?|yrs?|years?|y|mos?|m\/o|mths?|months?|wks?|weeks?)(?:[ -]?old)?[ ]?[mf]?|[mf])(?!\w)`;
const AFTER_KIN = String.raw`(?<=(?<!\w)${RELATIVE}[ \t,:=(]*(?:(?:is|aged?|an?)[ \t:]+)*)${SMALL_AGE}`;
const KIDS_KIN = new RegExp(String.raw`${AFTER_KIN}(?:[ \t,(]*(?:(?:is|wt|weight|weighs)[ \t:]+)*${KG})?|(?:${KG}[ \t,]+)?${SMALL_AGE}(?=[ \t(]+${HIS}(?:(?:twin|older|younger|big|little)[ \t]+)*${RELATIVE}(?!\w|[ \t]+of\b))`, "gi");
const KIDS_LATER = new RegExp(String.raw`(${AFTER_KIN})([^;.\n]*?[ \t,(])(${KG})`, "gi");
const [A_KG, A_CHILD] = [new RegExp(KG, "i"), new RegExp(SMALL_AGE, "i")];
const kgIn = (words: string) => parseFloat(words) * (/[lp]/i.test(words) ? LB_TO_KG : 1);
/** No child of that age weighs so much: "28F lap appy, son 3 mo, 70 kg". */
const tooHeavy = (age: string, weight: string) => kgIn(weight) > 20 + 5 * (/y|\d[ -]?[mf]$/i.test(age) ? parseInt(age, 10) : 0);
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
/** S-808: in a later note, the weight right after a relative: "foster mom, 45 kg", "stepmom small, 45 kg"; not "mom at bedside, 17 kg". */
const kgOf = (who: string) =>
  new RegExp(String.raw`(?<=(?<!\w)(?<!\b(?:per|from|in|as|contact|sick)[ \t]+)(?!recipient)(?:${who})(?!\w)[ \t,:=(]*(?:(?:is|small|thin|petite|short|tall|big|large|only|about|wt|weight|weighs)[ \t,:]+)*)${KG}(?![ \t]*(?:now|today)\b)`, "gi");
const DAD = "(?:step-?)?(?:father|dad)";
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

/** The weight right after a relative. No parent weighs under 35 kg: "mom, 20 kg" of a child is the child's; "here w/ mom, 48 kg" a teenager's. */
function withoutTheirKg(operation: string, text: string, hers: Hers): string {
  const note = over(text, RELATIVES_KG);
  if (MOTHER_OP.test(operation)) return over(note, DADS_KG);
  const teen = !hers("40 yo") && ["12 yo", "14 yo", "16 yo", "17 yo"].some(hers);
  return note.replace(PARENTS_KG, (m: string, at: number) =>
    kgIn(m) < 35 || (teen && /(?:\b(?:with|by|for|no|consent)|\bw\/)[ \t]*(?:[\w-]+[ \t]*(?:[+&]|and)[ \t]*)?[\w-]+[ \t,]*$/i.test(note.slice(0, at))) ? m : " ".repeat(m.length));
}
/** The first age on a line, for a line of two. */
export const firstAge = (text: string) => new RegExp(ANY_OTHER_AGE.source, "i").exec(text)?.[0];
/** S-818: the same for the first line of a case, which names its own operation: "kidney transplant 45M, donor 40F 60 kg". */
export function firstLine(typed: string, hers: Hers): string {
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
