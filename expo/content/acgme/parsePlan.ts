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
import { savedName } from "./savedName";

export type PlanFields = {
  weightKg?: number;
  heightCm?: number;
  procedure?: { text: string; setupIds: string[] };
  attending?: string;
};

export type ParsedPlan = ParsedCase & {
  plan: PlanFields;
  planEvidence: Partial<Record<keyof PlanFields, string>>;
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
const RELATIVE = String.raw`(?:(?:step-?)?(?:father|dad)|sister|brother|sibling|wife|husband|spouse|partner|(?<!(?:yo|y\/o|old|mo|months?|years?|yrs?)[ \t]+)(?:son|daughter)|cousin|aunt|uncle|niece|nephew|friend)(?:['’]s)?`;
/** Someone else on the line, unless the line is about them: a child's mother, a mother's newborn. */
const PARENT = String.raw`(?:(?:step-?)?(?:mom|mum|mother)|maternal|parent|guardian|grand(?:mother|father|ma|pa)|MOC|FOC|recipient)(?:['’]s)?`;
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
/** A child or teenager, by age or word. */
const KID = /\b(?:\d|1[0-7])[ -]?(?:yo|y\/o|y\.o\.?|yrs?|years?|y)(?:[ -]?old)? ?[mf]?(?!\w)(?![ \t]+(?:ago|after|post))|\b(?:\d|1[0-7])[mf]\b|\b(?:toddler|child|(?<!baby )(?:boy|girl))\b/i;
/** A child's line: the number in a parent's words, up to the comma or the child's own age ("110 kg dad with 6 yo 22 kg"). */
const STATES = "bedside|present|consent|says|states|reports";
const THEIRS = new RegExp(
  String.raw`(?<!\w)(?<!\b(?:per|from)[ \t]+)(?:(?!step|father|dad)${RELATIVE}(?!\w)(?:(?!${STATES})[^,;.\n])*|(?:(?:step-?)?(?:father|dad)|${PARENT})(?!\w)(?:(?!${STATES}|${KID.source})[^,;.\n])*)$`,
  "i",
);
/** A grown relative right before a number, their age between or not ("mom 31F, 82 kg", "dad 40M (110 kg"). */
const KIN = String.raw`(?<!\w)(?<!\b(?:per|from)[ \t]+)(?!recipient)(?:${RELATIVE}|${PARENT})(?!\w)[ \t,(]*`;
const GROWN_AGE = String.raw`(?:1[89]|[2-9]\d)[ -]?(?:(?:yo|y\/o|y\.o\.?|yrs?|years?|y)(?:[ -]old)?[ ]?[mf]?|[mf])(?!\w)[ \t,)(]*(?:G\d+ ?P\d+[ \t,(]*)?`;
const KIN_BY = new RegExp(String.raw`${KIN}(?:${GROWN_AGE})?(?:(?:is|wt|weight|weighs)[ \t:]+)*$`, "i");
/** On a line with two grown ages, a relative's own: "70M TKA, wife 68F 82 kg". */
const KIN_AGED = new RegExp(String.raw`${KIN.replace(`|${PARENT}`, "")}${GROWN_AGE}(?:(?:is|wt|weight|weighs)[ \t:]+)*$`, "i");
/** "82 kg mom", not "62 kg, mom at bedside" or "62 kg mom 82 kg". */
const KIN_AFTER = new RegExp(
  String.raw`^[ \t]*(?:(?:his|her|the)[ \t]+)?(?!recipient)(?:${RELATIVE}|${PARENT})(?!\w)(?![ \t]+(?:at bedside|here|present|in room|says?|states?|reports?|asks?|wants?|refuses|anxious|worried|aware|holding|consent\w*|signed|guardian|hx|history)\b|[ \t,(]*(?:${GROWN_AGE})?(?:(?:is|wt|weight|weighs)[ \t:]+)*(?:[4-9]\d|\d{3})(?:\.\d+)? ?(?:kg|lb|kilo|pound))`,
  "i",
);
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
const ADULT = /\b(?:1[89]|[2-9]\d)[ -]?(?:(?:yo|y\/o|y\.o\.?|yrs?|years?) ?[mf]?|[mf])(?!\w)/i;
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
const CHILD = /\b(?:\d|1[0-7])[ -]?(?:yo|y\/o|y\.o\.?|yrs?|years?|y) ?[mf]?(?!\w)|\b\d{1,3}[ -]?(?:mo|mos|months?|wks?|weeks?|days?)[ -]?(?:old)?\b|\b(?:neonate|newborn|infant|toddler|child|boy|girl)\b/i;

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
const NEWBORN_WORD = /\b(?:newborn|neonat(?:e|al)|infant|pree?m(?:ie|ature)?|preterm|DOL ?#?\d+|ex-? ?\d\d ?-?w(?:ee)?ks?|\d\d ?-?weekers?)\b(?!['’]s?\b|[- ](?:size|team|resus\w*|warmer))/i;
const BABY_AGE = /\b(?:\d{1,2}[ -]?(?:days?|do|d\/o)|1?\d[ -]?(?:wks?|weeks?|wo)|[12]?\d[ -]?(?:mos?|months?))(?:[ -]?(?:old|o))?\b(?![ \t]+(?:ago|post|after|s\/p|pregnan|labou?r|of\b))/i;
/** "BG", "NB" and "twin A" of a nursery's list; not "BG 95", a glucose. */
const CHART_BABY = /\b(?:bg(?![ :]*\d{2,3}\b(?! ?(?:k?gs?|lbs?|gms?|grams?)\b))|nb|twin [ab])\b/i;
const BABY_WORD = /\b(?:baby ?(?:boy|girl)?|bb|bg|nb|twins?(?: [ab])?)\b/i;
const PARENT_WORD = /\b(?:(?:step-?)?(?:mom|mum|mother|dad|father)|maternal|parents?|grand(?:mother|father|ma|pa)|guardian|MOC|FOC)\b/i;
const FATHER = /\b(?:(?:step-?)?(?:dad|father)|foc|grand(?:father|pa))\b/i;
/** A baby only spoken of ("breastfeeding", "newborn at home", "baby aspirin"), and how a baby came to be born. */
const ONLY_SAID =
  /\b(?:breast-?(?:feeding|fed)|nursing)(?:[ \t]+(?:(?:an?|her|the)[ \t]+)?(?:infant|baby|newborn))?\b|\bha[sd][ \t]+(?:an?[ \t]+)?(?:baby|newborn|infant)\b|\b(?:infant|baby|newborn)[ \t]+(?:at home|doing well|aspirin)\b|\b(?:born|delivered)[ \t]+(?:by|via|vaginally|to(?=[ \t]+(?:an?[ \t]+)?(?:\d\d|g\d|mom|mother)))[^,;.\n]*|\b(?:mom|mother|dad|father)[ \t]+(?:had|hx|history)\b|\bas (?:an? )?(?:newborn|neonate|infant|baby|preemie)\b|\b(?:hx|h\/o|history)(?: of)?[ \t]+(?:preterm|prematur\w*|neonatal|pree?mie)\b/gi;
/** "8 yo ex-preemie": the patient's own history. */
const EX_PREEMIE = /\b(?:ex|former)[- ]?(?:pree?m\w*|\d\d ?-?w\w*)/gi;
/** Words that name no operation: people, a birth and why or how it went, the anesthetic, small words. Anything else left on a line may name one. */
const NO_OPERATION =
  /\b(?:failure to progress|arrest of \w+|nuchal cord|(?:delayed )?cord (?:gas(?:es)?|clamping)|skin[- ]to[- ]skin|pre-?eclampsia|pre-?e|eclampsia|hellp|nr?fht|nrfhr|ftp|cpd|fetal distress|decels?|abruption|previa|macrosomia|category|methergine|hemabate|pitocin|oxytocin|txa|ebl|qbl|npo|retained|products|ml|units?|given|fine|stable|doing|vtx|\d[\w.:/]*|g\d+ ?p\d+|kgs?|kilo\w*|lbs?|pounds?|oz|gms?|g|grams?|wks?|weeks?|weekers?|mos?|months?|days?|years?|old|yo|y\/o|[mfab]|male|female|boy|girl|baby(?:boy|girl)?|bb|bg|nb|twins?|triplets?|newborn|neonat(?:e|al)|infant|child|toddler|pree?m(?:ie|ature)?|preterm|term|ex|dol|mom|mum|mother|maternal|parents?|dad|father|grand(?:mother|father|ma|pa)|guardian|moc|foc|wt|weigh\w*|vigorous|viable|healthy|well|crying|just|recently|born|deliver\w*|birth|out|apgars?|nicu|nursery|breech|vertex|transverse|iugr|sga|lga|bedside|home|here|present|holding|with|and|for|after|s\/p|of|on|in|at|to|the|her|his|an?|is|now|today|yesterday|prior|previous|expected|est(?:imated)?|efw|pt|patient|repair|repeat|manual|removal|placement|actual|emergen\w*|urgent|stat|crash|primary|bleeding|asa|under|spinal|epidural|cse|geta?|ga|general|mac|lma|rsi|post-?partum|ppd\d*|pregnant|or|rm|room)(?!\w)/gi;
const MOTHER_OPS = new RegExp(MOTHER_OP.source, "gi");
const namesMore = (part: string) => /[a-z]{2,}|\bi ?& ?d\b/i.test(part.replace(MOTHER_OPS, " ").replace(NO_OPERATION, " "));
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
  const baby = NEWBORN_WORD.test(text) || /\bbaby/i.test(text) || (its >= 0 && (parent || charted || CHART_BABY.test(text))) || (parent && !kid && (BABY_AGE.test(text) || CHART_BABY.test(text))) || (small && (its >= 0 || charted || BABY_WORD.test(text)));
  // One weight, and nobody else spoken of who could have it, or it follows the patient the line opens with.
  if (!small && !parent && !(its >= 0 && hers < 0 && baby) && (opensWith(ADULT, text) || opensWith(KID, text))) return undefined;
  if (!(small && big) && !(baby && (big || adult || at >= 0)) && !(small && adult && kid)) return small && baby ? "young" : undefined;
  // The baby's operation, unless the mother's comes first. "Baby" and "31F" without "mom" may be two patients.
  if (its >= 0 && baby) return !big || ((hers < 0 || its < hers) && (charted || parent)) ? "young" : "unsaid";
  // The parent is only named beside a baby or child whose line it is.
  if (hers < 0 && parent && small) {
    const own = upTo(PARENT_WORD, text), theirs = onFrom(PARENT_WORD, text);
    if (charted && (opensWith(NEWBORN_WORD, text) || opensWith(BABY_AGE, text)) && !namesMore(theirs) && (at < 0 || namesMore(own))) return "young";
    if ((kid || (charted && FATHER.test(text) && !/\bmo(?:m|ther)\b/i.test(text))) && !namesMore(theirs.split(/[,;.\n]/)[0])) return "young";
  }
  // The mother's operation or state, with no other operation named that could be the baby's.
  if (at >= 0 && !kid) {
    const clear = !BABY_TO_OR.test(text) && !namesMore(small || parent ? text : upTo(at === hers ? MOTHER_OP : MOTHER_STATE, text));
    if (clear) return big ? "grown" : "unsaid";
    return big || adult || hers < 0 ? "unsaid" : undefined;
  }
  // "31F lap appy 77 kg, baby 3.4 kg": the patient opens the line with an operation, and none is named after the baby.
  if (big && baby && !parent && (opensWith(ADULT, text) || opensWith(KID, text))) {
    const baby = new RegExp(`${NEWBORN_WORD.source}|${BABY_WORD.source}|${BABY_AGE.source}`, "i");
    if (namesMore(upTo(baby, text)) && !namesMore(onFrom(baby, text))) return "grown";
  }
  return "unsaid";
}

/** S-641: the age is a relative's ("gastroschisis, mom 31F 82 kg"), and it is not her own case. */
export const relativesAge = (text: string, age: string): boolean => {
  const at = text.indexOf(age);
  return at >= 0 && new RegExp(`${KIN}$`, "i").test(text.slice(0, at)) && whoseCase(text, true, true) !== "grown";
};

/** Within this, two numbers are one weight written twice ("82 kg (180 lb)"). */
const SAME = 0.08;
/** S-485: in one unit they are two weights ("wt 86 kg (stated 80 kg)") unless rounding explains it. */
const SAME_UNIT = 0.02;

/**
 * Weight with a unit: "82 kg", "4.2kg", "180 lbs", "154 pounds". Every one in the text is read with the words beside it:
 * an ideal, lean, adjusted, prepregnancy, earlier or fetal weight, an amount lost and a tumor's weight are left out
 * (S-477). A weight said to be the one now is taken first, then the only one left. When two that differ are left, none is
 * taken: an empty box is safer than the wrong weight under a dose.
 */
export function findWeightKg(text: string): [number, string] | undefined {
  type Kind = "now" | "plain" | "thing" | "parent" | "relative" | "newborn" | "unsure" | "weak" | "change" | "other";
  const found: { kg: number; metric: boolean; words: string; kind: Kind; bw?: boolean; donor?: boolean; its?: boolean }[] = [];
  if (UNKNOWN.test(text) || PAIR_TAIL.test(text)) return undefined;
  let from = 0;
  const kid = KID.test(text), baby = [NEWBORN_WORD, BABY_OP, BABY_AGE, CHART_BABY, /\bbaby/i].some((x) => x.test(text));
  const two = (text.match(new RegExp(ADULT.source, "gi")) ?? []).length > 1;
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
    else if (PARENT_LEAD.test(before)) kind = /recipient\W[^,;.\n]*$/i.test(before) && !/donor/i.test(text) ? "plain" : kid ? "relative" : "parent";
    else if (said(ACTUAL_TAIL)) kind = "now";
    else if (BASIS_LEAD.test(before) || PAST_TIME.test(after)) kind = "other";
    else if (THING_LEAD.test(before)) kind = "thing";
    else if (NEWBORN_LEAD.test(before)) kind = "newborn";
    else if (NOW_LEAD.test(before) || said(NOW_TAIL)) kind = "now";
    else if (down) kind = down;
    // "6 yo T&A, father with MH 100 kg", "5 yo T&A, mom 31F 82 kg".
    else if (kid && THEIRS.test(before)) kind = "relative";
    // "6 yo T&A, mom 31F, 82 kg", "6 yo T&A, 82 kg mom": so heavy, it is not the child's.
    else if (kid ? kg >= 50 && (KIN_BY.test(before) || KIN_AFTER.test(after)) : two && kg >= 20 && KIN_AGED.test(before)) kind = "relative";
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
  const theirs = found.filter((f) => !["change", "other", "thing", "relative"].includes(f.kind));
  const whose = whoseCase(text, theirs.some((f) => f.kg < 20), theirs.some((f) => f.kg >= 20));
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
    // Far under a weight of the same patient, it is a change or a load ("dry weight 70 kg, came in 3 kg over").
    if (found.some((f) => f.kind !== "parent" && f.kind !== "relative" && kg < 0.4 * f.kg)) return undefined;
    if (left.some((f) => f.kind === "unsure" || Math.abs(f.kg - kg) > (f.metric === metric ? SAME_UNIT * kg : Math.max(SAME * kg, 0.25)))) return undefined;
    return kg >= 0.3 && kg <= 400 ? [round1(kg), words] : undefined;
  }
  return undefined;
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

/** The attending: one of the resident's own staff names that appears in the text, preferring one after a cue word. S-460:
 * whichever apostrophe either was typed with, as the de-identifier keeps it; the name comes back as saved. */
export function findAttending(
  clean: string,
  keepNames: string[],
): [string, string] | undefined {
  const found = keepNames
    .map((n) => n.trim())
    .filter(Boolean)
    .map((name) => {
      const [m] = savedName(clean, name, keepNames);
      if (!m) return undefined;
      const before = clean.slice(Math.max(0, m.index - 24), m.index);
      const cued =
        /\b(?:attending|staff|supervis\w*|with|dr\.?)\s*:?\s*(?:dr\.?\s*)?$/i.test(
          before,
        );
      return {
        name,
        cued,
        words: `${before.match(/\S+\s*$/)?.[0] ?? ""}${clean.slice(m.index, m.index + m[0].length)}`.trim(),
      };
    })
    .filter((x): x is { name: string; cued: boolean; words: string } => !!x);
  const pick = found.find((f) => f.cued) ?? found[0];
  return pick ? [pick.name, pick.words] : undefined;
}

export function parsePlanText(
  text: string,
  keepNames: string[] = [],
  /** The words before any name was taken out, where `text` has lost some. Only the weight is read from them. */
  typed = text,
): ParsedPlan {
  const parsed = parseCaseText(text, keepNames);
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
  return { ...parsed, plan, planEvidence };
}
