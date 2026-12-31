/**
 * E-06d: turns a spoken or typed case description ("combined spinal-epidural on a 30-year-old woman for a C-section,
 * ASA 2") into ACGME draft fields, on the device, with no network call. Used by the Siri inbox (B-29k, D-39) and later
 * by paste-to-plan (E-06).
 *
 * Order matters (D-07, ops/design/SIRI.md §3): the text is de-identified first and only the de-identified text is
 * parsed or returned. Every field is either found (with the words that matched, so the review card can show why) or
 * left out; nothing is guessed. Ambiguous words are left out on purpose ("infant" has no single ACGME age band; "AAA
 * repair" without "open" or "EVAR" has no single category; "difficult airway" without "anticipated" or
 * "unanticipated" is not classified).
 *
 * Airway, vascular-access and monitoring labels are Gas's own until the ACGME field map supplies the form's option
 * lists (caseModel.ts, D-20).
 */
import { Finding } from "../../utils/deidentify";
import { ownAges } from "./parsePlan";
import { cleanText } from "./savedName";
import {
  AgeBand,
  AnesthesiaType,
  DifficultAirway,
  ProcedureCategory,
} from "./caseModel";

export type ParsedFields = {
  anesthesia?: AnesthesiaType[];
  ageBand?: AgeBand;
  asa?: 1 | 2 | 3 | 4 | 5 | 6;
  emergency?: boolean;
  category?: ProcedureCategory;
  difficultAirway?: DifficultAirway;
  airwayTechniques?: string[];
  vascularAccess?: string[];
  monitoring?: string[];
};

export type ParsedCase = {
  /** The de-identified text; the only text the caller may keep. */
  clean: string;
  findings: Finding[];
  fields: ParsedFields;
  /** For each field found, the words that matched (shown on the review card). */
  evidence: Partial<Record<keyof ParsedFields, string>>;
  /** Required ACGME procedure fields the text did not give (caseProblems labels). */
  missing: ("Anesthesia type" | "Patient age band" | "ASA class")[];
};

const UNITS: Record<string, number> = {
  zero: 0,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
};
const TENS: Record<string, number> = {
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90,
};
const NUMBER_WORD = `(?:(?:${Object.keys(TENS).join("|")})(?:[- ](?:${Object.keys(
  UNITS,
)
  .filter((w) => UNITS[w] > 0 && UNITS[w] < 10)
  .join("|")}))?|${Object.keys(UNITS).join("|")}|a|an)`;
const NUMBER = `(\\d{1,3}(?:\\.\\d+)?|${NUMBER_WORD})`;

/** "30", "thirty", "thirty-five", "thirty five", "a" (= 1). */
export function wordsToNumber(raw: string): number | undefined {
  const w = raw.trim().toLowerCase();
  if (/^\d/.test(w)) return Number(w);
  if (w === "a" || w === "an") return 1;
  if (w in UNITS) return UNITS[w];
  const [t, u] = w.split(/[- ]/);
  if (t in TENS) return TENS[t] + (u ? (UNITS[u] ?? NaN) : 0);
  return undefined;
}

/**
 * S-063: an age over this many years is not read as an age (a typo, or not a patient); no band is guessed. The same
 * limit as the board reader (content/acgme/board.ts boardAge), so a pasted board and a typed note agree.
 */
export const MAX_AGE_YEARS = 120;

/** True when a stated age is past MAX_AGE_YEARS. */
export function implausibleAge(years: number): boolean {
  return years > MAX_AGE_YEARS;
}

/** ACGME age band from an age in years (fractions allowed). */
export function ageBandFromYears(years: number): AgeBand {
  if (years < 0.25) return "<3 months";
  if (years < 3) return "3 months to <3 years";
  if (years < 12) return "3 to <12 years";
  if (years < 65) return "12 to <65 years";
  return "≥65 years";
}

/** A whole number: "2.5 yo" is no 5, and "24 yoF" is 24. */
const AGE_NUMBER = `(?<!\\w|\\d\\.)${NUMBER}[- ]?`;
const AGE_END = "(?:\\s*(?:female|male|woman|man|[mf]))?(?![a-z])";
const AGE_PATTERNS: [RegExp, (n: number) => number][] = [
  [new RegExp(`${AGE_NUMBER}(?:(?:days?)[- ]?old|d\\/o|do(?=\\s*(?:$|[,;.|\\n]|[mf]\\b|\\d)))${AGE_END}`, "gi"), (n) => n / 365],
  [
    new RegExp(`${AGE_NUMBER}(?:weeks?|wks?)[- ]?old${AGE_END}`, "gi"),
    (n) => n / 52,
  ],
  [
    new RegExp(`${AGE_NUMBER}(?:(?:months?|mths?|mos?)[- ]?old|m\\/o|m\\.o\\.?)${AGE_END}`, "gi"),
    (n) => n / 12,
  ],
  [new RegExp(`${AGE_NUMBER}(?:years?|yrs?|y)[- ]?old${AGE_END}`, "gi"), (n) => n],
  [new RegExp(`(?<!\\w|\\d\\.)(\\d{1,3}(?:\\.\\d{1,2})?)\\s*(?:yo|y\\/o|y\\.o\\.?|yoa)${AGE_END}`, "gi"), (n) => n],
  // "90+ year old", "90 + yo": the age is at least the number given (E-06e).
  [/\b(\d{1,3})\s*\+\s*(?:years?|yrs?|y)?[- ]?(?:old|yo|y\/o)\b/gi, (n) => n],
];
/** S-818: last, and not beside "45F": it may be of the past ("45F lap chole, T&A age 6"). */
const AGED: (typeof AGE_PATTERNS)[number] = [/\b(?:aged?|age of)\s+(\d{1,3})\b/gi, (n) => n];

const ROMAN: Record<string, number> = {
  i: 1,
  ii: 2,
  iii: 3,
  iv: 4,
  v: 5,
  vi: 6,
};

type Rule<T> = [RegExp, T];

const CSE =
  /\b(?:cse|combined spinal(?:[- ]and)?[- ]epidural|spinal[- ]epidural|epidural[- ]spinal|(?:spinal and epidural|epidural and spinal|spinal epidural|epidural spinal)(?: combo| combination| combined)?)\b/gi;
// E-06g: a caudal ("caudal block", "GA with caudal") is logged as Epidural, the convention in ops/ACGME-RULES.md §4
// (an epidural injection through the sacral hiatus, Morgan & Mikhail 7e ch 45; ACGME names no caudal entry). The
// anatomical direction ("caudal to the incision", "caudally", "caudal regression") is not a technique.
export const EPIDURAL =
  /\b(?:(?:labou?r |lumbar |thoracic |caudal )?epidural|(?:labou?r|lab) epi|caudal(?! (?:to|of|regression|displacement|migration|retraction|end|aspect|portion|half|third|direction|edge|border|pole|extension|shift|deviation|sept\w*|esi)\b)(?: (?:block|an(?:a)?esthe(?:sia|tic)|injection|catheter)s?)?)\b/gi;
export const SPINAL = /\b(?:spinal|sab|subarachnoid block|intrathecal)\b/gi;
const GENERAL =
  /\b(?:general(?! surg)(?: an(?:a)?esthe(?:tic|sia))?|ga|geta|tiva|(?<!\b(?:h\/o|hx|hx of|history of|prior) difficult )intubat\w*|endotracheal|ett|lma|laryngeal mask|i-?gel|rapid[- ]sequence|rsi|(?<!\b(?:h\/o|hx|hx of|history of|prior|previous|had)(?: (?:an?|difficult))? )(?:mask|inhal\w*) induction|double[- ]lumen|dlt|bronchial blocker)\b/gi;
/** S-454: "R IJ MAC" is the introducer, except in a line case with no general anesthetic ("permacath 60F R IJ MAC"), where
 * it is sedation. */
const NOT_SEDATED = String.raw`\b(?:ga|geta|gett|general|ett|rsi|dlt|cabg|avr|mvr|bentall|cpb)\b`;
const LINE_CASE = String.raw`\b(?:perm-?a?-?cath|port(?:acath)?|vas-?cath|tdc|tunneled|hickman|broviac|mediport|dialysis cath\w*|(?:line|catheter) placement)\b`;
const IJ_MAC = String.raw`(?<=\b[rl]?ij )(?:(?<=${NOT_SEDATED}.*)mac|mac(?=.*${NOT_SEDATED}| (?:line|introducer|catheter|cordis)\b)|(?<!${LINE_CASE}.*)mac(?!.*${LINE_CASE}))`;
/** MAC as sedation. "MAC 3" is a blade, "MAC 1.2" a dose, "C-MAC" a laryngoscope and a "MAC line" a central line, but the
 * number in "MAC 75F" or "MAC 5 yo" is the patient's age (S-379). */
export const MAC_TECHNIQUE = String.raw`(?!${IJ_MAC})(?<!\bc-)mac(?! (?:blade|line|introducer|catheter|cordis)\b)(?![- ]?(?:\d\b|\d?\.\d)(?!\s?(?:yo|y|yrs?|y\/o|mos?|m|f)\b))`;
const MAC = new RegExp(
  `\\b(?:${MAC_TECHNIQUE}|monitored an(?:a)?esthesia care|sedation|sedated)\\b`,
  "gi",
);
// E-06l: anatomic words that also name a block (femoral neck fracture, saphenous vein harvest, axillary node dissection,
// popliteal bypass) count only when "block" or "catheter" follows within three words; the rest are block names only.
const BLOCK =
  /\b(?:interscalene|adductor canal|fascia iliaca|peng|ipack|erector spinae|esp blocks?|pecs|ql blocks?|tap blocks?|transversus abdominis(?: plane)?|rectus sheath|ankle blocks?|(?:peripheral )?nerve blocks?|regional blocks?|(?:supraclavicular|infraclavicular|axillary|femoral|saphenous|sciatic|popliteal|paravertebral|serratus|quadratus lumborum|cervical plexus)(?:(?:[\s,]+(?:and|or|\+|[a-z-]+)){0,3}?[\s,]+(?:blocks?|catheters?)\b))\b/gi;

const LESION = String.raw`abscess(?:es)?|h(?:a)?ematomas?|infections?|empyema|phlegmon|metasta\w*|mets|tumou?rs?|mass(?:es)?|lesions?|cysts?|aneurysms?|\w*sarcomas?|\w*lipomas?|schwannomas?|neuromas?|injur(?:y|ies)`;
const SURGERY = String.raw`fusion|decompression|surgery|instrumentation|release|reconstruction|osteotom(?:y|ies)|correction|arthrodesis|stabili[sz]ation`;
const CUT = String.raw`release|repair|reconstruction|tenotom(?:y|ies)|transfer|transposition|lengthening|grafts?|decompression|neurolysis|neurectomy|exploration|excision|resection|biops(?:y|ies)|bx|dissection|laceration|entrapment|contractures?|palsy|flaps?|arter(?:y|ies)|veins?|lymph\w*|nodes?|lns?`;
/**
 * S-546: an anesthetic's word inside another name is no anesthetic: the anatomy or the surgery ("spinal release",
 * "femoral nerve repair"), a diagnosis ("epidural hematoma", "MAC infection", "GA 32 wks"), a device ("intrathecal pump"),
 * or an injection that is itself the treatment of a pain ("epidural steroid", "facet block").
 */
const NAMESAKE = new RegExp(
  String.raw`\b(?:${[
    String.raw`spinal[- ](?:(?:(?:anterior|posterior) )?(?:${SURGERY})|${LESION}|cord|column|canal|stenosis|deformit(?:y|ies)|accessory|nerves?|roots?|muscular|dysraphism|scoliosis|fractures?|avm|shock|headache|hardware|implants?|rods?|stimulator|drain)`,
    String.raw`(?:spinal[- ])?epidural[- ](?:${LESION}|steroids?|injections?|(?:blood )?patch|lipomatosis|collection|bleed|adhesiolysis|electrodes?|grids?|leads?|catheter (?:tip |fragment )?(?:removal|fragment|remnant))`,
    String.raw`(?:remov(?:al|e)|retained)(?: of)?(?: (?:an?|the|retained|broken))* epidural(?: catheter)?`,
    String.raw`intrathecal (?:\w+ )?(?:pump|chemo\w*|methotrexate|mtx|drug delivery)`,
    String.raw`(?:interscalene|(?:supra|infra)clavicular|axillary|adductors?|femoral|popliteal|sciatic|saphenous|paravertebral|serratus anterior|erector spinae|transversus abdominis|rectus sheath|quadratus lumborum)(?:[ /-]+(?:canal|nerve|muscles?|tendons?|sheath|longus|magnus|psoas|fossa|and))*[ -](?!(?<=\b(?:interscalene|(?:supra|infra)clavicular|canal)[ -])(?:repair|reconstruction))(?:${CUT}|${LESION})`,
    String.raw`(?:medial branch|facet|stellate(?: ganglion)?|celiac(?: plexus)?|sympathetic|hypogastric(?: plexus)?|ganglion impar|splanchnic|trigeminal|(?:bi|tri)?fascicular) (?:nerve )?blocks?`,
    String.raw`mac (?:infection|(?:lung |pulmonary )?disease)`,
    String.raw`general (?:hospital|principles)`,
    // A gestational age, in weeks; "GA 3 wk old" and "GA 38 wk PCA" are a general anesthetic.
    String.raw`ga:? (?:2\d|3\d|4[0-2])(?: ?\+ ?\d| \d\/7)? ?(?:w|wks?|weeks?)(?![- ]?(?:old|pca|pma|post\w*|corrected|infant|baby|neonate|pree?mie|ex-?prem\w*))`,
    // A miscarriage.
    String.raw`(?:missed|incomplete|inevitable|threatened|septic) sab|sab(?=[^.;\n]*\bd ?& ?[ce]\b)|d ?& ?[ce] (?:for )?sab`,
  ].join("|")})\b`,
  "gi",
);
/** S-546: "Labor epidural (epidural, CSE, DPE)" lists the choices after the name; the name is what is stated. */
const CHOICES =
  /(?<=\b(?:epidural|spinal|neuraxial|analgesia)\s*)\([^()]*\b(?:(?:epidural|spinal), ?cse|cse, ?(?:epidural|spinal|dpe))\b[^()]*\)/gi;

/** A man's age ("67M"): no cesarean is his. */
const YEARS = String.raw`(?:[ -]?(?:yo?|y\/o|y\.o\.|yrs?|years?)(?:[ -]old)?)`;
/** Not the man beside her ("partner 34M"), a length ("1.6 m", "60 M/s") or a birth time ("male, 12:30"). */
const MAN = String.raw`(?<![\d.])\b(?<!\b(?:husband|partner|spouse|fob|father|dad)(?: of baby)?[ ,:]+)(?:\d{1,3}${YEARS}?[ -]?(?:m(?!\/)|male|man|gentleman)|(?:m|male|man)[ ,]{0,2}[1-9]\d(?![ .:]?\d|[ .]?(?:w|wks?|weeks?|g|kg|lbs?|cm)\b))\b`;
/** Nor a woman's past 55, nor a small girl's, nor those years with no sex beside them. */
const NOT_HERS = String.raw`(?<![\d.])(?<!\b(?:mother|grandma|donor|husband|partner|fob|father)[ ,:]+)(?:(?:5[6-9]|[6-9]\d|1[01]\d|\d|1[01])${YEARS}? ?(?:f|female|woman|girl)|(?:6[5-9]|[7-9]\d|1[01]\d|\d|1[01])${YEARS}|(?:f|female|woman|lady|girl)[ ,]{0,2}(?:5[6-9]|[6-9]\d)(?![ .:]?\d|[ .]?(?:w|wks?|weeks?|g|kg|lbs?|cm)\b))\b`;
const NOT_HIS = String.raw`(?!.*(?:${MAN}|${NOT_HERS}))(?<!(?:${MAN}|${NOT_HERS}).*)`;
const GIVEN = String.raw`(?:spinal|sab|epidural|cse|ga|geta)`;
const TIMING = String.raw`(?:elective|scheduled|planned|stat|urgent|emergent|emergency|cat(?:egory)? ?[1-4])`;
const AGAIN = String.raw`(?:repeat|rpt|primary|crash|classical|g\d+ ?p\d+)`;
/** What may follow a bare "CS": an anesthetic, or why and how a cesarean is done. No two words may match the same text, or
 * a long line takes forever. */
const ABOUT_CESAREAN = String.raw`(?:[\s,;|+/&().-]|#(?:\d|(?!\d))|\[name\]|\b(?:dr\.? [\w'’-]+|${GIVEN}|${TIMING}|${AGAIN}|labou?r|general|an(?:a)?esthe(?:sia|tic)|under|with|w(?=\/)|for|and|in|at|or|of|to|top|up|bolus\w*|duramorph|a-?lines?|p?ivs?|tap|blocks?|twins?|triplets|breech|btl|tubal(?: ligation)?|ftp|nrfht|arrest|descent|dilation|previa|accreta|(?:pre-?)?eclampsia|hellp|abruption|(?:cord )?prolapse|fetal (?:distress|brady\w*|intolerance)|decels|malpresentation|transverse|cpd|macrosomia|failed|iol|induction|tolac|iugr|(?:pre)?term|maternal request|ob|obstetrics?|g?htn|g?dm\d?|obes\w+|asthma|anemia|hx|asa ?\d(?: ?e)?|npo|hyst(?:erectomy)?|uterine|rupture|ett|lma|rsi|bmi|rm|room|\d+ ?(?:wks?|weeks?|w(?!\/)|mg|mcg|ml|yo|y\/o|yrs?)|\d{1,3}(?: ?(?:yo?|y\/o|yrs?))? ?f|\d+)\b)*`;

/**
 * S-546: a cesarean's short forms, for every reader. "C/S" is also a culture: not after an infection, a washing or a sample.
 * "CS" is also conscious sedation, a cell saver, a C-spine and a pair of initials. It is read after "repeat" and the like;
 * where it opens the line or follows "stat", only if nothing else but an anesthetic or an obstetric word follows, and
 * beside an age only after such a word. "c/s x2" counts the past ones.
 */
/** What makes a "C/S" hers: the pregnancy, the birth or the baby. */
export const HERS = String.raw`\b(?:g\d+(?: ?p\d+)?|chorio\w*|tolac|vbac|nrfht|non-?reassuring|cat(?:egory)? (?:ii|2|iii|3)|fht|ftp|breech|footling|(?:transverse|oblique) lie|labou?r|twins?|triplets|previa|[aip][nc]?creta|percreta|abruption|(?:pre-?)?eclampsia|pre-?e|hellp|fet(?:al|us)|decels|macrosomia|cpd|iugr|iup|p?prom|srom|iol|btl|tubal|salpingectomy|hyst(?:erectomy)?|gdm|ghtn|maternal|mom|pregnan\w*|surrogate|ivf|post-?dates|gestation\w*|cord prolapse|uterine|delivery|viable|duramorph|\d\d ?w(?:ks?|eeks?)?(?: ?\d ?d?)?|\d\d ?\+ ?\d)\b`;
const NEURAXIAL = String.raw`\b(?:spinal(?! (?:stenosis|fusion|cord|decompression|instrumentation|stim\w*|drain))|sab|epidural(?! (?:steroids?|abscess|h(?:a)?ematoma|injections?|(?:blood )?patch))|cse)\b`;
/** Another operation that is done under a spinal too, so the anesthetic does not make its "c/s" a birth. */
const ELSEWHERE = String.raw`\b(?:hips?|knees?|femurs?|fem|ankles?|tibia|foot|feet|toes?|legs?|ribs?|fx|orif|t[hk][ar]|[ab]ka|tur(?:p|bt)|cysto\w*|hernias?)\b`;
/** The neck looked after, another part of the spine beside it, or a service that was asked ("cards c/s", "c/s neuro:"). */
const NECK_CARE = String.raw`\s+(?:(?:is |was )?(?:not |un)?clear(?:ed|ance)?\b(?! (?:liquids?|fluids?))|collar|precautions?|immobili\w*|injury|films?|x-?rays?|mri|ct(?! dis\w*)|and (?:brain|head|spine))\b|\s*\/?\s*[tl]\/s\b`;
const NECK_OPERATION = String.raw`[\s,:;(-]*(?:(?:post(?:erior)?|ant(?:erior)?|a\/p) )?(?:fusion|acdf|psi?f|pcd?f|decompression|lami\w*|foraminotomy|corpectomy|disc\w*|spine|hardware|c[1-7]|wound|scar|of|i ?& ?d)\b`;
const NECK_BEFORE = String.raw`(?:(?:mri|ct|x-?rays?|films?|acdf|posterior|anterior|ant|spine)(?: of)?[\s,]+(?:(?:brain|head|spine),? (?:and |& )?)?)`;
const SERVICE = String.raw`(?:neuro(?:surgery|surg|logy)?|nsgy|cards?|cardiology|pulm|pulmonology|renal|nephro\w*|gi|ent|ortho|psych|endo|endocrine|heme|hematology|rheum\w*|vascular|onc|id|palliative)`;
const CONSULT_BEFORE = String.raw`(?:${SERVICE}|pain|icu|medicine|surgery) `;
const CONSULT_AFTER = String.raw`\s+(?:(?:to|placed|called) |${SERVICE}\s*(?:$|\n|[,;.:)]|for\b|re\b|pre-?op\b|consult)|for (?:an? )?(?:labou?r )?epidural\b)`;
const CULTURE_AFTER = String.raw`\s*(?:pending|swab|sent|neg(?:ative)?(?! hx| hiv)|pos(?:itive)?(?! covid)|(?:and|&|\+|,) ?gram(?! neg| pos))\b`;
const SAMPLED = String.raw`\b(?:bal|uti|wound|abscess|cellulitis|paronychia|empyema|septic|osteomyelitis|ulcer|gram stain|i ?(?:&|and) ?d|washout|debridement|drainage|aspirat\w*|swab|biops\w*|lp)\b`;
/** S-601: words that make the line about a neck, a consult or a culture, wherever they stand. */
export const NO_BIRTH = new RegExp(
  String.raw`\b(?:${[
    SAMPLED,
    String.raw`neck|(?<!\b(?:hx|h\/o) )spine|c ?\d|[tl]\/s|cord|dis[ck]s?|spondy\w*|\w*myelopathy|radiculopathy|opll|hnp|halo|collar|precautions?|levels?|lateral|anterior|posterior|revision|unstable|dislocat\w*|subluxat\w*|fractures?|fx|injury|mvc|mva|trauma|mets|osteo\w*|mri|ct|films?|x-?rays?|neuromonitoring|ionm|sseps?`,
    String.raw`${SERVICE}|gyn|urology|omfs|plastics?|podiatry|surg(?:ery)?|medicine|\w?s?icu|ed|ir|aps|pain|eval\w*|note|called|placed|from`,
    String.raw`cultures?|fluid|csf|sent|pending|drawn|exudate|abx`,
    String.raw`c\/s for|trach\w*|acdf|(?<!difficult )airway|(?<!a-)lines?|code|intubat\w*|branch|manip\w*`,
  ].join("|")})\b`,
  "i",
);
/** S-630: "C/S x2 prior, now repeat, CSE": the count is of the past ones, and one more is done now. */
const THEN_REPEAT = String.raw`(?: prior)?[\s,;-]+(?:(?:here for|now|today|for)[\s,]+)*(?:repeat|rpt)(?=[\s,;]*(?:$|\n|c\/s|now|today|under|${GIVEN}\b))`;
/** "C/S" with no word beside it that makes it a culture, a neck or a consult. */
const SLASH = [
  String.raw`c\/s(?!\s*x\s*\d(?!${THEN_REPEAT})|${CULTURE_AFTER}|${NECK_CARE}|${CONSULT_AFTER})`,
  String.raw`(?<!\b(?:urine|blood|sputum|csf|fluid|tissue|culture|pus|bone|send|sent|sent for|${NECK_BEFORE}|${CONSULT_BEFORE}|(?:born|delivered) (?:via|by) )\s?c\/s)`,
  String.raw`(?<!\b(?<!\b(?:general|under|regional|neuraxial|spinal|epidural) )anesthesia c\/s(?!\s*[,;-]?\s*${GIVEN}\b))`,
].join("");
/**
 * S-546: "C/S" is also a C-spine, a consult and a culture, and no list of those is ever whole. So it is a cesarean only
 * where the line shows one: a word of the birth, a neuraxial with no other operation beside it, "repeat" before it, or
 * nothing on the line but an anesthetic and an age. Anywhere else the category is left to the resident.
 */
const SLASHED = [
  SLASH,
  `(?:${[
    `(?=.*${HERS})`,
    `(?<=${HERS}.*)`,
    String.raw`(?:(?=.*${NEURAXIAL})|(?<=${NEURAXIAL}.*))(?!.*${ELSEWHERE})(?<!${ELSEWHERE}.*)(?:(?<=\b(?:${AGAIN}|${TIMING}) c\/s)|(?<!(?<!\b(?:hx|hx of|h\/o|history of|s\/p|prior|prev(?:ious)?|recent|recurrent) (?:[\w-]+ ){0,2})${SAMPLED}.*c\/s))`,
    String.raw`(?<=\b(?:repeat|rpt|primary|classical) c\/s)(?!${NECK_OPERATION})`,
    String.raw`(?<=^(?:[\s,;:|.#-]|\[name\]|\b(?:dr\.? [\w'’-]+|${GIVEN}|${TIMING}|${AGAIN}|x|general|regional|neuraxial|an(?:a)?esthe(?:sia|tic)|under|for|declined|refused|not|npo|asa ?\d(?: ?e)?|possibly|ob|obstetrics?|l ?& ?d|ldor?\d*|or|rm|room|(?:1st|2nd|3rd|first|second) case|\d{1,3}(?:${YEARS}? ?f|${YEARS})|\d+)\b)*c\/s)(?=${ABOUT_CESAREAN}(?:$|\n|\. ))`,
  ].join("|")})`,
].join("");
const SHORT_CESAREAN = [
  String.raw`csxn|[rp]?(?:ltcs|lstcs|lscs)`,
  SLASHED + NOT_HIS,
  String.raw`(?:${AGAIN} cs|${TIMING} cs(?=${ABOUT_CESAREAN}(?:$|\n|\. ))|(?<=^[\s|]*(?:x |ob:? )?(?:${GIVEN}(?: top[- ]?up| bolus)? for )?)cs(?![\s|,(]*\d{1,3} ?(?:yo?|y\/o|yrs?|[mf])\b)(?=${ABOUT_CESAREAN}(?:$|\n)))(?!\s*(?:leak|fluid|spine|fusion|c\d|.*\b(?:colonoscop\w*|egd|ercp|endoscop\w*|bronch\w*)\b))${NOT_HIS}`,
].join("|");
/**
 * S-601: a short form that may be a cesarean though nothing on the line shows one, so the resident is asked: a "C/S" as
 * above, and a "CS" that opens the line, follows "OB", "stat", "repeat" and the like, or stands on a line with a word of
 * the birth. None on a man's line.
 */
export const MAY_BE_CESAREAN = new RegExp(
  String.raw`\b(?:${SLASH}|(?=cs\b)(?:(?<=\b(?:ob|${AGAIN}|${TIMING}) )|(?<=^[\s\d:|,;.-]*)|(?=.*${HERS})|(?<=${HERS}.*))cs)\b${NOT_HIS}`,
  "i",
);
const DELIVERY = String.raw`labou?r (?:epidural|epi|analgesia|cse|combined spinal)|lab epi|vaginal delivery|n?svd|vbac|(?:forceps|vacuum)(?:[- ]assisted)? delivery|in labou?r|for labou?r`;
/** For the board reader, which adds its own words to them. */
export const [CESAREAN, LABOR] = [SHORT_CESAREAN, DELIVERY].map((x) => new RegExp(String.raw`\b(?:${x})\b`, "i"));

// E-06j: a delivery or cesarean named only as history ("PPH after vaginal delivery", "s/p cesarean") is not the case's
// category; the obstetric rules skip a match preceded by after, following, s/p, status post or post.
const ON_PUMP = String.raw`(?<!\bnot )\bon[- ](?:pump|cpb|bypass)`;
const NOT_OFF_PUMP = String.raw`(?:${ON_PUMP}|\b(?:[amt]vr|valve (?:repair|replacement|surgery)|mitral (?:repair|replacement)|[av]sd (?:repair|closure)|maze|transplant|donors?|donation|procurement))\b`;
/** S-546: a heart left beating is off bypass, unless the line says "on pump", names surgery inside the heart, or means a donor. */
export const OFF_PUMP = String.raw`off[- ]pump(?: cabg)?|opcab|(?<!${NOT_OFF_PUMP}.*)beating[- ]heart(?!.*${NOT_OFF_PUMP})`;
/** S-546: opened for a vessel lesion ("crani for ruptured MCA aneurysm"), not a plate after one, or a tumor near one. */
export const CRANI_FOR_VESSEL = String.raw`crani(?:otomy|ectomy)? for (?:(?!(?:near|after|with|and|hx|prior|old|no)\b)[\w-]+ ){0,2}(?:avm|aneurysm)`;
const CATEGORY: Rule<ProcedureCategory>[] = [
  [
    /\bhigh[- ]risk\s+(?:c[- ]?section|cesarean|caesarean)/i,
    "High-risk cesarean section",
  ],
  [
    /\b(?<!\b(?:after|following|s\/p|status post|post)\s+(?:(?:a|an|her|the|recent|prior|uncomplicated|spontaneous)\s+){0,2})(?:c[- ]?section|cesarean|caesarean)\b/i,
    "Cesarean section",
  ],
  [CESAREAN, "Cesarean section"],
  [
    /\bhigh[- ]risk\s+(?:vaginal|labou?r|delivery)/i,
    "High-risk vaginal delivery",
  ],
  [
    new RegExp(
      String.raw`\b(?<!\b(?:after|following|s\/p|status post|post)\s+(?:(?:a|an|her|the|recent|prior|uncomplicated|spontaneous)\s+){0,2})(?:${DELIVERY})\b`,
      "i",
    ),
    "Vaginal delivery",
  ],
  [new RegExp(String.raw`\b(?:${OFF_PUMP})\b`, "i"), "Cardiac without CPB"],
  [
    /\b(?:cpb|cardiopulmonary bypass|on[- ]pump(?: cabg)?|cabg|avr|mvr|bentall|(?:aortic|mitral|tricuspid) valve (?:replacement|repair)|mitral (?:repair|replacement|surgery)|minimally invasive mitral)\b/i,
    "Cardiac with CPB",
  ],
  [
    /\b(?:aneurysm coil\w*|coiling|(?:stroke|cerebral|intracranial) thrombectomy|neuro ?interventional)\b/i,
    "Intracerebral, endovascular",
  ],
  [
    new RegExp(String.raw`\b(?:aneurysm clip\w*|clipping|avm resection|(?:ec-?ic|sta-?mca) bypass|${CRANI_FOR_VESSEL})\b`, "i"),
    "Intracerebral, open vascular",
  ],
  [/\b(?:crani|craniotomy|hemicraniectomy|decompressive craniectomy)\b/i, "Intracerebral, open nonvascular"],
  [
    /\b(?:evar|tevar|endovascular (?:aortic|aneurysm) repair)\b/i,
    "Major vessel, endovascular",
  ],
  [
    /\b(?:open (?:aaa|aortic|abdominal aortic)\w*(?: aneurysm)?(?: repair)?|aortobifem\w*|aorto-bifem\w*|thoracoabdominal aneurysm|carotid endarterectomy|cea)\b/i,
    "Major vessel, open",
  ],
  [
    /\b(?:thoracotomy|vats|thoracoscop\w*|pneumonectomy|lung (?:lobectomy|resection|wedge)|ivor lewis|mckeown|three-field esophagectomy|(?:r[uml]l|l[ul]l) lobectomy)\b/i,
    "Intrathoracic, non-cardiac",
  ],
];

/** S-546: valves and closures done through a catheter: the ACGME requirements name no category for them (ops/ACGME-RULES.md). */
const BY_CATHETER = /\b(?:tavr|tavi|tmvr|teer|transcatheter|mitra-?clip|percutaneous (?:[\w-]+ ){0,2}valve|valve[- ]in[- ]valve)\b/i;
/** Such a device that failed is why the valve is replaced now, not today's operation. */
const DEVICE = String.raw`(?:tavr|tavi|tmvr|teer|mitra-?clip)`;
const FAILED_DEVICE = new RegExp(
  String.raw`\b(?:(?:failed|failing|degenerated|infected|thrombosed)|(?:explant\w*|removal)(?: of)?(?: the)?) ${DEVICE}\b|\b${DEVICE} (?:valve )?(?:explant\w*|removal|endocarditis|failure|failed|converted|aborted)\b`,
  "gi",
);
/** A brain vessel. An aneurysm or AVM counts unless its place in the body is named. */
const BRAIN = String.raw`stroke|cerebral|intracranial|m1|m2|mca|ica|[ap]-?comm?a?|[ap]ica|aca|sca|vertebral artery|sah|subarachnoid h\w*|hunt|basilar|galen|sinus|dural|neuro|brain|ec-?ic|crani\w*|(?<!\b(?:splenic|hepatic|renal|gda|visceral|iliac|femoral|popliteal|pulmonary|aortic|uterine|pelvic|spinal|leg|arm|hand|foot|thigh)(?: artery| cord)? (?:pseudo)?)(?:avm|aneurysm)`;
/** The heart, a great vessel or the spine: a chest opened for one of these is no "non-cardiac" chest surgery by itself. */
const NOT_LUNG = String.raw`(?<!\b(?:h\/o|hx|hx of|history of|s\/p|prior|prev(?:ious)?|old|known) (?:\w+ ){0,2})(?:pda|(?:patent )?ductus|coarct\w*|coa repair|mitral(?! (?:regurg\w*|stenosis|prolapse|disease))|valve (?:repair|replacement|surgery)|cabg|[am]vr|maze|laa\w*|atrial appendage|asd|vsd|pericardi\w*|epicardial|(?:lv|icd|pacing|pacer|pacemaker) leads?|lvad|corpectomy|vertebrectomy|discectomy|fusion|tethering|(?<=\b(?:for|anterior|t\d+) (?:[\w-]+ )?)(?:scoliosis|spine)|(?:scoliosis|spine) (?:\w+ )?(?:tumou?r|mets|metasta\w*|biopsy|surgery|exposure|access|release|correction|repair|resection|decompression|stabili[sz]ation|instrumentation|reconstruction))`;
const LUNG = String.raw`lungs?|lobectomy|wedge|pneumonectomy|segmentectomy|decort\w*|pleur\w*|empyema|bleb\w*|bull(?:a|ae|ectomy)|thym\w*|mediastin\w*|esophag\w*|sympathectomy|(?:ha?emo|pneumo|chylo)+thorax|thoracic duct|diaphragm\w* (?:plication|hernia)|rib (?:fixation|plating)`;
/** S-379, S-546: other operations a category's words also name ("thyroid lobectomy", "AV graft thrombectomy", "Ahmed
 * valve", "PDA clipping", "fusion via thoracotomy"), read a line at a time. */
const OTHER_OPERATION: Partial<Record<ProcedureCategory, RegExp>> = {
  // E-06l: a postpartum procedure (retained placenta, PPH, tubal ligation, uterine inversion, laceration repair) is
  // its own case, not the delivery, even when the labor epidural is mentioned or reused: anywhere in the text.
  "Vaginal delivery":
    /^[^]*(?<!\b(?:hx|hx of|h\/o|history of|prior|prev(?:ious)?|last|risk (?:of|for)) (?:[\w-]+ )?)\b(?:retained (?:placenta|products)|postpartum|pph|tubal ligation|uterine inversion|lacerations? repair|repair of (?:a |the )?\w*\s*laceration)\b[^]*$/gi,
  // A small chest incision does not say whether the bypass machine is used, and a lung transplant on it is no heart's.
  "Cardiac with CPB":
    /\b(?:ahmed|baerveldt|glaucoma|urethral|ureteral|venous) valve\b|\b(?<!\bon[- ]pump )(?:minimally invasive|small thoracotomy) (?:direct )?cabg\b(?!.*\bon[- ]pump\b)|^(?!.*\b(?:heart|cabg|valve)\b).*\blung transplant.*$/gim,
  "Intracerebral, endovascular": new RegExp(
    String.raw`^(?!.*\b(?:${BRAIN})\b).*\b(?:(?<!\bcoiling\b.*\bon )dialysis|graft|fistula|avf|avg|venous|dvt|pulmonary|pe|ilio\w*|iliac|femoral|popliteal|arterial|leg|arm|limb|uterine|fibroids?|prostat\w*|splenic|hepatic|liver|renal|portal|pelvic|genicular|troph\w*|varic\w*|gi|gda)\b.*$`,
    "gim",
  ),
  "Intracerebral, open vascular": new RegExp(
    String.raw`^(?!.*\b(?:${BRAIN})\b).*$|\b(?:btl|tubal|fallopian|pda|ductus|vas|sphenopalatine|cystic (?:duct|artery)|splenic|hepatic|renal)(?: artery)?(?: aneurysm)? clip\w*`,
    "gim",
  ),
  "Intrathoracic, non-cardiac": new RegExp(
    String.raw`\b(?:(?:hemi)?thyroid|liver|hepatic|temporal|frontal|occipital|gastric|ovarian|toe\w*)\s(?:left |right )?(?:lobectomy|wedge resection)\b|(?<!\b(?:upper|middle|lower|r[uml]l|l[ul]l|lung|robotic|sleeve) )\blobectomy\b(?=[^.;\n]*\b(?:thyroid|isthmusectomy|liver)\b)|^(?!.*\b(?:${LUNG})\b).*\b${NOT_LUNG}\b.*$`,
    "gim",
  ),
};

/** The category an operation's words state, and those words. Order matters: the first match wins. */
export function categoryIn(rules: Rule<ProcedureCategory>[], text: string): [ProcedureCategory, string] | undefined {
  // It leaves open what is done to the heart, not a carotid or a skull named beside it ("CEA, TAVR next month").
  const byCatheter = BY_CATHETER.test(text.replace(FAILED_DEVICE, " "));
  for (const [re, category] of rules) {
    if (byCatheter && /^(?:Cardiac|Intrathoracic)/.test(category)) continue;
    const other = OTHER_OPERATION[category];
    const m = re.exec(other ? blank(text, other) : text);
    if (m) return [category, m[0]];
  }
  return undefined;
}

const AIRWAY: Rule<string>[] = [
  [
    // S-380: "VL" is also a viral load, so it is read only beside an airway word.
    /\b(?:video ?laryngoscop\w*|glidescope|glide(?![- ]?(?:wire|path|cath))|c-?mac|mcgrath|(?<=\b(?:geta|ga|ett|rsi|dlt|tube|airway|intubat\w*)[\s,/+]+(?:with |w\/ ?|via |by )?)vl(?!\s*(?:[<>]|\d{2}|undetect))|vl(?=\s+(?:intubat\w*|rsi|ett|geta|grade|x ?\d)))\b/i,
    "Video laryngoscope",
  ],
  [/\b(?:fib(?:er|re) ?optic|fob|a?foi|awake fib\w*)\b/i, "Fiberoptic intubation"],
  [/\b(?:double[- ]lumen|dlt)\b/i, "Double-lumen tube"],
  [/\bbronchial blocker\b/i, "Bronchial blocker"],
  [/\b(?:lma|laryngeal mask|supraglottic|i-?gel)\b/i, "Supraglottic airway"],
];
const VEIN = String.raw`(?:[rl]?ij|(?:internal )?jugular|sc|subclavian|subclav|femoral|fem)`;
const ACCESS: Rule<string>[] = [
  [/\b(?:a-?lines?|a line|art(?:erial)?[- ]?lines?)\b/i, "Arterial line"],
  [
    // S-380: "TLC" is also a lung capacity and an "introducer" also a bougie, so both are read only beside a site.
    new RegExp(
      `\\b(?:central (?:venous )?lines?|cvc|cvl|central venous catheter|cordis|triple[- ]lumen(?! picc)|${IJ_MAC}|(?<=\\b${VEIN}[\\s,]+)(?:tlc|introducer)|(?:tlc|introducer)(?=[\\s,]+(?:(?:in|to|via|at|the|right|left|r|l)\\s+){0,3}${VEIN}\\b)|tlc(?= line\\b))\\b`,
      "i",
    ),
    "Central venous catheter",
  ],
  [
    // "PAC" is also an extra beat, so it is read only beside another line.
    /\b(?:pa catheter|pulmonary artery catheter|swan(?:[- ]ganz)?|(?<=\b(?:a[- ]?line|art line|central line|cvl|cvc|cordis|introducer|tlc|tee)[\s,/+&]+(?:and )?)pac|pac(?=[\s,/+&]+(?:and )?(?:a[- ]?line|art line|central line|cvl|cvc|cordis|introducer|tee)\b))\b/i,
    "PA catheter",
  ],
];
const MONITORING: Rule<string>[] = [
  [/\b(?:tee|transesophageal echo\w*)\b/i, "TEE"],
  [
    /\b(?:neuromonitoring|ssep|meps?|evoked potentials?)\b/i,
    "Evoked potentials",
  ],
  [/\beeg\b/i, "EEG"],
];
/** S-523: the words Gas writes for each, which are also the choices when the resident changes one. */
export const GAS_WORDS = {
  airwayTechniques: AIRWAY.map(([, word]) => word),
  vascularAccess: ACCESS.map(([, word]) => word),
  monitoring: MONITORING.map(([, word]) => word),
};

/**
 * E-06o: a mention the text rules out does not fill a field ("no a-line", "A-line not needed", "without an arterial
 * line", "declined a femoral nerve block", "patient refused epidural"). The negating word must stand in the same clause,
 * at most two words before the mention, or a "not needed / not placed / declined" must follow it. A missing field is
 * asked for on the screen; a false one reaches the ACGME form, so this errs toward leaving a field out.
 */
const negBefore = (gap: string) =>
  new RegExp(
    String.raw`\b(?:no|not|(?:cannot|\w+n['’]t)(?=\s+(?:do|get|have|need|want|use|place|an?|tolerate\s*$|(?:\S+\s+){0,4}(?:for|under)\s)|\s*$)|without|w\/o|(?<!\b(?:a-?line|line|cv[lc]|cordis|premed\w*|blood|products|neuraxial|regional) )(?:declin(?:e[ds]?|ing)|refus(?:e[ds]?|ing))|avoid(?:ing)?|no need for|\w+(?:n['’]t| not) need|skip(?:ping)?|hold(?:ing)? off on|forgo(?:ing)?|omit(?:ting)?)\s+(?:[\w/+&-]+\s+){0,2}${gap}$`,
    "i",
  );
/** S-454: farther only through a "for" or "with": "not a good candidate for GA", but "no BP left arm GETA" is GETA. */
const [NEG_BEFORE, NEG_BEFORE_NEAR] = [negBefore(""), negBefore(String.raw`(?:[\w/+&-]+\s+(?:for|with|w\/?|to|under)\s+(?:(?:an?|[rl]?ij|[rl]|right|left)\s+){0,2})?`)];

/** S-454: a "no", a "possible" or an "if" reaches over any words to the next technique, block, line or emergency, unless
 * one of these stands between and is what it speaks of: "no allergies GETA", "no a-line GETA", "GA ISB if time". Two lines
 * in a row may both be meant ("consider a-line TEE"), so there it reaches the second. */
const THING = String.raw`allerg\w*|nkd?a|meds?|medications?|drugs?|premed\w*|(?:p[ms])?hx?|h\/o|history|(?:issues?|problems?|complications?|concerns?)(?!\s+w)|airway|blood|products?|transfusions?|t&s|open|anticoag\w*|thinners?|dn[ri]|npo|labs?|surger(?:y|ies)|consent|family|icu|beta|drips?|stairs|latex|foley|fevers?|cough|stents?|pacemaker|glidescope|c-?mac|bougie|copd|cad|chf|osa|htn|afib|ponv|gerd|perf\w*|asa\d?|(?:pt|patient)(?=\s+ready)|\w*(?:ectomy|otomy|ostomy|plasty|scopy)|t[khs]a|cabg|[am]vr|t?evar|cea|vats|c\/s|csxn|c-?section|crani|appy|chole|lap|hernia|orif|burr|egd|aaa|fx|fusion|repair|resection`;
const GENERAL_WORD = "ga|geta|gett|general|ett|lma|mac";
const TECHNIQUE = `${GENERAL_WORD}|sedation|spinal|sab|epidural|cse|neuraxial|regional|blocks?|isb|acb|scb|tap|esp|peng`;
const LINE_NAME = String.raw`a-?lines?|lines?|cv[lc]|cordis|pac|swan|tee`;
const LINE_WORD = /(?:^|\s)(?:a-?line|a line|art|cent|cv|cordis|triple|tlc|intro|pa|swan|tee|trans)/i;
const [BEFORE, AFTER, BEFORE_LINE, AFTER_LINE] = [`${TECHNIQUE}|${LINE_NAME}`, TECHNIQUE].flatMap((own) => [
  // "no a-line or CVL" is both; an age or a class ends it ("ISB declined 60M GETA"), and so does a slash column.
  new RegExp(String.raw`\b(?:${THING}|(?<!-)\d{1,3}\s*(?:yo|y\/o|y|yrs?|years?|mos?|wks?|[mf])|(?<=\b(?:not|longer)\s.*)(?:emergen\w*|stat|urgent|needed|required|indicated|started|working)(?!\s+or\b)|(?:${own})(?!\s+(?:or|and|nor|with|w\/?|plus|then|\/|\+|&)\s))(?![\w-])|(?<!\b(?:${TECHNIQUE}|${LINE_NAME})\s+)(?<=\s)\/\s`, "i"),
  // "a-line in ICU if unstable" is the a-line.
  new RegExp(String.raw`(?<!\b(?:in|for|to|at|on|by|after|before|post|or|and)\s+)\b(?:${THING}|${own})(?![\w-])`, "i"),
]);
/** True when `word` matches `text` and nothing in the match is what it speaks of instead ("no hx issues with GA" is the GA). */
function reaches(word: RegExp, text: string, other: RegExp): boolean {
  const m = word.exec(text);
  if (!m) return false;
  if (!other.test(m[0]) || /\b(?:(?:issues?|problems?|complications?|concerns?)\s+w\S*|of|to|for|under)\s+$/i.test(m[0])) return true;
  // "not NPO no spinal": a second "no" may stand nearer.
  return !word.source.startsWith("^") && reaches(word, text.slice(m.index + 1), other);
}
const NEG_AFTER = new RegExp(
  String.raw`^\s*(?:(?:is|was|were|are)\s+)?(?:not\s+(?:needed|required|indicated|planned|necessary|placed|used|available|done|working)|last time|patchy|attempt(?:s|ed)?\s+(?:x\s?\d\s+)?(?:failed|aborted)|cancell?ed|contraindicated|(?:declined|refused)(?!\s+(?:[a-z]+\s+){0,2}(?:spinal|epidural|cse|sab|neuraxial|regional|blocks?|tap|isb|acb|blood|transfusion|premed\w*|${LINE_NAME})\b)|unavailable|deferred)\b`,
  "i",
);
/** "ISB refused spinal" may refuse either. */
const DECLINED = new RegExp(String.raw`\b(?:declined|refused|(?<!\b(?:${TECHNIQUE}|${LINE_NAME})\s+)cancell?ed)\s+$`, "i");
/** The part of a line a word speaks in: up to a full stop, a comma, a bracket or a new cell. */
const before = (text: string, start: number) =>
  text.slice(0, start).replace(new RegExp(`\\basa\\s*\\S+\\s+${HEDGE_WORD}\\s+\\d\\b`, "gi"), "asa").split(/[.;:,\n!?(|\t]/).pop() ?? "";
const after = (text: string, end: number) => text.slice(end).split(/[.;:,\n!?)|\t]/)[0];

/** `near`: a word may stand between that the "no" speaks of. The plan form leaves it off: "avoid high dose fentanyl" is no
 * fentanyl. */
export function negated(text: string, start: number, end: number, near = false): boolean {
  const line = LINE_WORD.test(text.slice(start, end));
  if (near ? reaches(NEG_BEFORE_NEAR, before(text, start), line ? BEFORE_LINE : BEFORE) : NEG_BEFORE.test(before(text, start)))
    return true;
  if (NEG_AFTER.test(after(text, end))) return true;
  const block = /block|\b(?:isb|acb|scb|interscalene|adductor|fascia|peng)\b/i.test(text.slice(start, end));
  // "a-line declined GETA": the line was. "a-line declined spinal": so may the spinal be.
  return near && (((line || block) && /^\s*(?:declined|refused)\b(?!\s+(?:blood(?!\s+avail)|transfusion|premed))/i.test(after(text, end))) ||
    ((block || /\b(?:spinal|sab|epidural)\b/i.test(text.slice(start, end))) && DECLINED.test(text.slice(0, start))));
}

/** "spinal backup GA": the backup is the GA. */
const ANOTHER = String.raw`\s+(?:plan|ga|geta|general|ett|lma|mac|spinal|epidural)\b`;
/**
 * E-06p: a conditional or standby mention ("LMA if needed", "a-line only if hypotensive", "TEE on standby", "video
 * laryngoscope prn", "convert to GA if the block fails", "consider an a-line") does not fill an ACGME field: it usually
 * does not happen, and a false entry reaches the form (ops/OWNER-REVIEW.md GAS2-31). Read in the mention's own clause:
 * the condition follows within two words, or a hedge stands at most three words before. S-027 adds the hedges "ask
 * about", "discuss", "offer" and "question of", and a question mark that closes the clause. Only the ACGME fields use
 * this; the plan form keeps "phenylephrine prn" as part of the plan.
 */
const COND_AFTER = new RegExp(
  String.raw`^\s*(?:(?:(?:was|is|has been)\s+)?(?:held|aborted|abandoned|fail\w*|vs|versus|set-?up|back-?up(?!${ANOTHER}))\b|(?:[\w/-]+\s+){0,2}?(?:(?:only\s+)?(?:if|unless|when needed)\b|as (?:a )?back-?up\b|as needed\b|prn\b|on standby\b|(?<!\b(?:\w?icu|perfusion|ecmo|cpb|blood) )standby\b(?!${ANOTHER})|in reserve\b|available\b|ready\b|(?:maybe|possibl[ey]|tbd)\s*$))`,
  "i",
);
const COND_BEFORE =
  /\b(?:consider(?:ing)?|poss|possibl[ey]|maybe|perhaps|prob(?:ably)?|likely|potential(?:ly)?|may need|might|(?<!\b(?:glidescope|c-?mac|mcgrath|vl|bougie|fob) )back-?up|(?<!\b(?:\w?icu|perfusion|ecmo|cpb|blood) )standby|convert(?:ing)? to|conversion to|ask(?:ed|ing)?\s+(?:[\w/+-]+\s+)?(?:about|re|regarding)|discuss(?:ed|ing)?|offer(?:ed|ing)?|question of)\s+(?:[\w/+&-]+\s+){0,3}$/i;
/**
 * S-027: a question mark at most two words after the mention ("TAP block?", "a-line? check with attending"). Farther
 * away it usually questions something else ("GA ETT, extubate deep?"), as it does in "GA emergent?" and "GA ?asa 3".
 */
const COND_QUESTION = /^(?:\s+(?!emergen)[\w/+-]+){0,2}(?!\s+\?\s*asa\b)\s*\?(?!\w)/i;

const ONE_TECHNIQUE = new RegExp(String.raw`\b(?:${TECHNIQUE})\b`, "i");
export function conditional(text: string, start: number, end: number): boolean {
  const [own, ownAfter] = LINE_WORD.test(text.slice(start, end)) ? [BEFORE_LINE, AFTER_LINE] : [BEFORE, AFTER];
  // S-454: "TKA 70F Spinal Ready": the only technique there is, so the patient or the room is ready.
  const only = !/block|epidural|\b(?:isb|acb|scb|tap|esp|peng)\b/i.test(text.slice(start, end)) && ONE_TECHNIQUE.test(text.slice(start, end)) && !ONE_TECHNIQUE.test(text.slice(0, start)) && !ONE_TECHNIQUE.test(text.slice(end));
  const rest = only ? text.slice(end).replace(/^\s+(?:(?:pt|patient)\s+)?(?:ready|available)\b/i, "") : text.slice(end);
  return (
    reaches(COND_BEFORE, before(text, start), own) ||
    reaches(COND_QUESTION, rest, ownAfter) ||
    reaches(COND_AFTER, after(rest, 0), ownAfter)
  );
}

/** S-379: "ASA" is aspirin too: a dose or a time after it ("ASA 325", "asa 3 d ago"), or a word for a drug before it, or
 * "asa in the am", is no class. A class left open ("asa 3 or 4", "asa 2-3", "asa 3?") or ruled out ("not ASA 3") is none
 * either, so the resident is asked; the 5 in "asa 2 - 5 yo" is an age. S-454: nor is one that is hedged or past ("maybe
 * asa 3", "prior asa 3", "asa 2, maybe 3", "asa 2 (3?)"). */
const ASA_START = String.raw`(?<!\b(?:not(?: an?)?|hold|holds|held|holding|(?<!add[- ])on|last|took|takes|taking|stop|stopped|continue|aspirin|maybe|perhaps|possible|possibly|prob|probable|probably|likely|prior|previous|was)\s+|(?:^|[\s(])\?\s*)`;
const CLASS = String.raw`(?:asa\s*)?(?:(?:[1-6]|iv|vi?|i{1,3})e?|one|two|three|four|five|six)\b`;
const NEXT_CLASS = String.raw`${CLASS}(?!\s?(?:yo|y|yrs?|y\/o|years?|mos?|months?|hrs?|hours?|[mf](?!\s*\d+(?!\d|\s*kg))|pivs?|ivs|large|big|a-?lines|lines?|u|units?|g|gm|grams?)\b)`;
const HEDGE_WORD = String.raw`(?:maybe|perhaps|poss|possibly|prob|probably|likely)`;
const ASA_OPEN = String.raw`(?:\s*-?\s*e)?(?:\s*\?|\s*(?:[-–/]|\+\s?\/\s?-|±)\s*${NEXT_CLASS}|,${NEXT_CLASS}|[\s,(]*\b(?:or|vs\.?|versus)\s+(?:${HEDGE_WORD}\s+)?${CLASS}|[\s,(]*(?:\b(?:to|and(?!\s*\d\s+\d+\s?g)|${HEDGE_WORD})\b|&|~|->|→)\s*${NEXT_CLASS}|\s*\(\s*(?:${NEXT_CLASS}\s*)?\?|[\s,(]*\b${HEDGE_WORD}\s*(?:$|[,;.)]))`;
const ASA_END = String.raw`(?!${ASA_OPEN}|\d|[./]\d|\s*(?:mg|d(?!&|\/t)|days?(?! ?(?:surgery|case))|wks?|weeks?|mos?|months?|hrs?|hours?)\b)(?<![ivx](?=[a-z]))`;

/** S-454: "hx" belongs to the condition before it ("COPD hx GETA", "EF 20% hx GETA") unless that word is a technique or an
 * operation. */
export const HX = String.raw`(?<!\b(?:(?:bmi|ef) \d+%?|(?!(?:ga|geta|gett|general|ett|lma|mac|sedation|spinal|epidural|cse|t[hks]a|scope|repair|orif|fx)\b)[a-z][\w-]*)\s)hx`;
/** The rest of a name before or after the matched word: "declined regional block", "h/o R femoral CVL", "adductor canal block". */
const SITES = String.raw`(?:isb|acb|scb|fi|pop|interscalene|supraclav\w*|infraclav\w*|axillary|femoral|adductor|canal|fascia|iliaca|popliteal|sciatic|saphenous|ankle|peripheral|nerve|regional|plane|tap|peng|ipack|erector|spinae|esp|pecs|ql|pacu|pre-?op|post-?op|right|left|[rl]|[rl]?ij|radial|brachial|subclavian)`;
const [SITE, SITE_BLOCK] = [new RegExp(String.raw`(?:\b${SITES}\s+)+$`, "i"), new RegExp(String.raw`^(?:${SITES}\s+)+(?:blocks?|catheters?)(?:\s+blocks?)?\b`, "i")];
/** S-461: right before the mention, the one that failed, was refused or was left for another ("failed spinal GETA"). */
const GIVEN_UP = String.raw`(?:failed|attempted|unable to (?:get|place|do)|(?:instead|in lieu) of|rather than|against|threshold(?: for)?|eval(?:uat\w+)?(?: for)?|asked for|(?:downgraded|converted|changed) from)`;
/** S-454: a past or open word right before the mention. */
const PAST = new RegExp(String.raw`(?:\b(?:h\/o|s\/p|${HX}|hx of|history of|prior|prev(?:ious)?|if|unless|hold|(?<!\d )held|defer|vs\.?|versus|${GIVEN_UP})\s+(?:(?:an?|the)\s+)?|(?:^|\s)\?\s*|\+\s*\/\s*-\s*|±\s*)$`, "i");

const SUPPLIES = String.raw`\s+(?:drugs?|meds?|airway|equipment|supplies|blood|labs?|contact)\b`;
/** S-454: an emergency; `live` takes it back only for a word about the emergency itself. */
const URGENT = new RegExp(
  String.raw`(?<!\b(?:non|never|if|s\/p|(?:is|was)n['’]?t|labs?|abg|cbc|bmp|coags|t&s|cxr|ekg|ecg)[-/ ]+|(?:^|\s)\?\s*)\b(?:(?:urgent|stat)\/)?(?:emergenc(?:y|ies)|emergent|stat|crash(?! cart))\b(?!${SUPPLIES})`,
  "i",
);

/** The first match of `re` in `text` that the text does not rule out (E-06o) or make conditional (E-06p). */
export function live(re: RegExp, text: string): RegExpExecArray | null {
  const g = new RegExp(
    re.source,
    re.flags.includes("g") ? re.flags : `${re.flags}g`,
  );
  for (let m = g.exec(text); m; m = g.exec(text)) {
    const end = m.index + (SITE_BLOCK.exec(text.slice(m.index)) ?? m)[0].length;
    const site = /block|cath|line|cv/i.test(m[0]) ? (SITE.exec(text.slice(0, m.index))?.index ?? m.index) : m.index;
    if (!PAST.test(text.slice(0, site)) && !negated(text, site, end, true) && !conditional(text, site, end))
      return m;
    if (m[0] === "") g.lastIndex++;
  }
  return null;
}

/** S-454: an operation the text puts in the past ("h/o CABG", "s/p L crani", "AVR 2015", "c/s 2y ago", "crani POD 2") or
 * that is part of another one's name ("crani pt", "c/s wound") is not this case's. The past reaches that one operation,
 * and one joined to it ("s/p CABG/AVR"): "s/p EVAR CABG" is a CABG. "possible" or "cancelled" right before it does the
 * same. */
const PAST_BEFORE =
  /(?:\b(?:h\/o|(?<!\b(?:no|neg|negative|sig|significant|unknown|known|unremarkable|minimal|without|w\/o) )(?:hx|pmhx?|pshx?)|hx of|history of|s\/p|status post|prior|prev(?:ious)?|remote|pod\s*#?\s*\d+|known(?!\s+aaa)|after|following|post|(?<!(?:\d\s*|\b)(?:d|days?|weeks?|wks?|months?|mos?|years?|yrs?|y)[\s-]*)old)[\s:-]+(?:(?:an?|the|recent|remote|childhood|prior|previous|failed|o(?:n|ff)[- ]pump|open|lap|robotic|awake|emergent|emergency|stat|crash|urgent|elective|redo|repeat|left|right|bilat\w*|[lr][uml]?l?|\d+v?)\s+){0,2}(?:[\w-]+\/)*|\b(?:no|not|possibl[ey]|poss|maybe|was(?:\s+(?:planned|scheduled|for))*|(?<!\d )held|vs\.?|versus|send|(?<!\b(?:isb|acb|scb|tap|blocks?|spinal|epidural|a-?line|line|cv[lc]|cordis|neuraxial|regional|premed\w*|blood|products|tee|case)\s+)(?:cancell?ed|declined|refused))\s+(?:an?\s+)?|#(?:\s*x\s*\d)?\s*(?:[/&+]|and\b)\s*)$/i;
const PAST_AFTER =
  /^(?:\s*x\s*\d)?\s*[-,(]?\s*(?:(?:in\s+)?(?:\d{1,2}\/)?(?:19[5-9]\d|20[0-2]\d)\b(?!-\d)|'\d\d\b|pod\s*#?\d|in\s+\[ID\]|\[ID\]\s*(?:y\/o|yo?|yrs?|years?|mos?|[mf])\b|\d+\s*(?:y|yrs?|years?|mos?|mths?|months?|w|wks?|weeks?|d|days?)\s+(?:ago\b|prior\s*(?:$|[,;.)]))|(?:last(?!\s+case)|yesterday|(?:patient|pts?)(?![\s,]*(?:on\b|(?:w\/|with\b)(?!\s*(?:(?:an?|the|post-?op\w*|late|delayed)\s+)?(?:wound|infect\w*|retained|hematoma|dehisc\w*|ha?emorrhage|pph|pdph|bleed\w*|fever|sepsis|abscess|seroma|ileus|sbo|bowel)\b(?!.*\b(?:chorio\w*|previa|abruption|labou?r|fetal)\b))|has\b|is\b|ready\b|asa\b|ga\b|geta\b|spinal\b|g\d|[mf]\b|\d))|wound|scar|site|incision|infection|plate|flap|hematoma(?!\s+evac)|dehiscence|niche|defect|complication|leak|stricture)\b)/i;

/** `text` with "#" over each past operation that `rules` name, its date and the word that puts it in the past. */
export function withoutPast(rules: Rule<unknown>[], text: string): string {
  let own = text;
  const named = [...rules.map(([re]) => re.source), BY_CATHETER.source].join("|");
  // "CABG/AVR 2015": the date is both operations'.
  const past = new RegExp(`^(?:\\s*(?:[/&+]|and\\b)\\s*(?:${named}))?${PAST_AFTER.source.slice(1)}`, "i");
  for (const m of text.matchAll(new RegExp(named, "gi"))) {
    const end = m.index + m[0].length;
    const before = PAST_BEFORE.exec(own.slice(0, m.index));
    // "c/s pending" is a culture; a "Pending" column is not.
    const after = past.exec(own.slice(end)) ?? (/^c\/s$/i.test(m[0]) ? /^ pending\b/.exec(own.slice(end)) : null);
    if (!before && !after) continue;
    // "epidural vs c/s": the "vs" stays, for it leaves the epidural open too.
    const from = before && !/^v/i.test(before[0]) ? before.index : m.index;
    const to = end + (after?.[0].length ?? 0);
    own = own.slice(0, from) + "#".repeat(to - from) + own.slice(to);
  }
  return own;
}

/** S-454: "spinal vs GA" and "GA or ISB" are two readings, so neither is taken; one named again elsewhere is. The name
 * remover may have taken the second ("LMA or [NAME]"). "#" stands in their place: "refused spinal or epidural GETA" is GETA. */
const EITHER = (() => {
  const kinds = [
    "(?:(?:rsi|ga|general) )?(?:ga|geta|gett|general(?: an(?:a)?esthesia)?|ett|lma|tiva|rsi)",
    "(?:mac|(?:deep )?sedation|local)",
    "(?:spinal|sab)",
    "(?:epidural|cse)",
    "(?:(?:[a-z]+ ){0,3}?blocks?|isb|acb|scb)",
  ];
  const pairs = kinds.map((k) => `${k}\\s+(?:or|vs\\.?|versus)\\s+(?!${k}\\b)(?:(?:${kinds.join("|")})\\b|\\[name\\])`);
  return new RegExp(`\\b(?:${pairs.join("|")})`, "gi");
})();
/** `text` with "#" over the words that state no technique: another thing's name (S-546) and two joined by "or" (S-454). */
export const statedWords = (text: string) => blank(blank(blank(text, CHOICES), NAMESAKE), EITHER);

function allMatches(rules: Rule<string>[], text: string): [string[], string[]] {
  const values: string[] = [];
  const words: string[] = [];
  for (const [re, value] of rules) {
    const m = live(re, text);
    if (m && !values.includes(value)) {
      values.push(value);
      words.push(m[0]);
    }
  }
  return [values, words];
}

/** Blanks out matched spans so a later, broader pattern cannot match the same words again. */
const blank = (text: string, re: RegExp) =>
  text.replace(re, (m) => "#".repeat(m.length));

export function parseCaseText(
  text: string,
  keepNames: string[] = [],
  typed = text,
): ParsedCase {
  const { clean, findings } = cleanText(text, keepNames);
  const fields: ParsedFields = {};
  const evidence: ParsedCase["evidence"] = {};

  // Anesthesia type. A combined spinal-epidural absorbs any separate "spinal" or "epidural" in the same description:
  // the resident is naming one technique, often correcting themselves ("an epidural … an epidural-spinal combination").
  const own = withoutPast(CATEGORY, clean);
  const stated = statedWords(own);
  let rest = stated;
  const anesthesia: AnesthesiaType[] = [];
  const words: string[] = [];
  const cse = live(CSE, stated);
  if (cse) {
    anesthesia.push("Combined spinal-epidural");
    words.push(cse[0]);
    rest = blank(blank(blank(rest, CSE), EPIDURAL), SPINAL);
  }
  const epidural = live(EPIDURAL, rest);
  if (epidural) {
    anesthesia.push("Epidural");
    words.push(epidural[0]);
  }
  const spinal = live(SPINAL, rest);
  if (spinal) {
    anesthesia.push("Spinal");
    words.push(spinal[0]);
  }
  const general = live(GENERAL, rest);
  if (general) {
    anesthesia.push("General");
    words.push(general[0]);
  }
  const mac = live(MAC, rest);
  if (mac) {
    anesthesia.push("MAC / sedation");
    words.push(mac[0]);
  }
  const block = live(BLOCK, rest);
  if (block) {
    const after = rest.slice(block.index, block.index + block[0].length + 40);
    const before = rest.slice(Math.max(0, block.index - 25), block.index);
    const continuous =
      /\b(?:catheter|infusion)\b/i.test(after) ||
      /\bcontinuous\b/i.test(before);
    anesthesia.push(
      continuous
        ? "Peripheral nerve block, continuous"
        : "Peripheral nerve block, single shot",
    );
    words.push(block[0]);
  }
  if (anesthesia.length) {
    fields.anesthesia = anesthesia;
    evidence.anesthesia = words.join(", ");
  }

  // Age band. An age over 89 has already become "[AGE>89]" (Safe Harbor), which is still ≥65.
  // Review (run 139): an age of 121 to 149 is de-identified as over 89 before it is read, so the finding's own number is
  // checked against the same limit; past it, no band.
  const aged = ownAges(clean, typed);
  const over89 = findings.filter((f) => f.type === "AGE>89");
  const tooOld = over89.some((f) =>
    implausibleAge(Number(f.text.match(/\d{2,3}/)?.[0] ?? 0)),
  );
  if (tooOld) {
    // No age band.
  } else if (/\[AGE>89\]/.test(aged)) {
    fields.ageBand = "≥65 years";
    evidence.ageBand = "age over 89";
  } else if (/\b(?:newborn|neonate|neonatal)\b/i.test(aged)) {
    fields.ageBand = "<3 months";
    evidence.ageBand = aged.match(/\b(?:newborn|neonate|neonatal)\b/i)![0];
  } else {
    // K1: every age that is written. Of two that differ, the one with its sex is the patient's; else the resident is asked.
    const said = (/\b\d{1,3} ?[MF]\b/.test(aged) ? AGE_PATTERNS : [...AGE_PATTERNS, AGED]).flatMap(([re, toYears]) =>
      [...aged.matchAll(re)].flatMap((m) => {
        const n = wordsToNumber(m[1]);
        return n === undefined || Number.isNaN(n) ? [] : [{ years: toYears(n), words: m[0].trim() }];
      }));
    const differ = said.some((a) => Math.abs(a.years - said[0].years) >= 1);
    const sexed = said.filter((a) => /(?:[mf]|male|man|woman)$/i.test(a.words));
    const one = !differ ? said[0] : sexed.length === 1 ? sexed[0] : undefined;
    // S-063: an age past MAX_AGE_YEARS is a typo or not a patient; no band is guessed, the same way an ASA of 7 or
    // a weight of 900 kg is refused.
    if (one && !implausibleAge(one.years)) {
      fields.ageBand = ageBandFromYears(one.years);
      evidence.ageBand = one.words;
    }
  }

  // ASA, with "E" or the word emergency for an emergency case.
  const asa = new RegExp(
    `${ASA_START}\\basa\\s*(?:(?:class|ps|is)\\b\\s*|[:=]\\s*)*(${Object.keys(ROMAN).reverse().join("|")}|[1-6]|${Object.keys(
      UNITS,
    )
      .filter((w) => UNITS[w] >= 1 && UNITS[w] <= 6)
      .join("|")})(?:\\s*-?\\s*(e|emergency(?!${SUPPLIES}))\\b)?${ASA_END}`,
    "i",
    // "asa 3, OR 4" names the room.
  ).exec(clean.replace(/,\s*OR(?=\s*\d)/g, ";"));
  if (asa) {
    const raw = asa[1].toLowerCase();
    const n = ROMAN[raw] ?? wordsToNumber(raw);
    if (n && n >= 1 && n <= 6) {
      fields.asa = n as ParsedFields["asa"];
      evidence.asa = asa[0];
    }
    if (asa[2]) {
      fields.emergency = true;
      evidence.emergency = asa[0];
    }
  }
  const urgent = live(URGENT, clean);
  if (urgent && !fields.emergency) {
    fields.emergency = true;
    evidence.emergency = urgent[0];
  }

  // Procedure category; TAVR is left out on purpose (transcatheter, no single ACGME category here).
  const cat = categoryIn(CATEGORY, own);
  if (cat) {
    fields.category = cat[0];
    evidence.category = cat[1];
    // "High risk" said anywhere in an obstetric description ("vaginal delivery …, high risk, preeclampsia") makes it
    // the high-risk category; "high risk of …" does not.
    const highRisk = /\bhigh[- ]risk\b(?! of)/i.exec(clean);
    if (highRisk && cat[0] === "Cesarean section") {
      fields.category = "High-risk cesarean section";
      evidence.category = `${cat[1]}, ${highRisk[0]}`;
    } else if (highRisk && cat[0] === "Vaginal delivery") {
      fields.category = "High-risk vaginal delivery";
      evidence.category = `${cat[1]}, ${highRisk[0]}`;
    }
  }

  const unanticipated =
    /\b(?:unanticipated|unexpected|unplanned) difficult (?:airway|intubation)\b/i.exec(
      clean,
    );
  const anticipated =
    /\b(?:anticipated|known|expected|predicted) difficult (?:airway|intubation)\b/i.exec(
      clean,
    );
  if (unanticipated) {
    fields.difficultAirway = "Unanticipated";
    evidence.difficultAirway = unanticipated[0];
  } else if (anticipated) {
    fields.difficultAirway = "Anticipated";
    evidence.difficultAirway = anticipated[0];
  }

  for (const [key, rules] of [
    ["airwayTechniques", AIRWAY],
    ["vascularAccess", ACCESS],
    ["monitoring", MONITORING],
  ] as const) {
    const [values, matched] = allMatches(rules, own);
    if (values.length) {
      fields[key] = values;
      evidence[key] = matched.join(", ");
    }
  }

  const missing: ParsedCase["missing"] = [];
  if (!fields.anesthesia) missing.push("Anesthesia type");
  if (!fields.ageBand) missing.push("Patient age band");
  if (!fields.asa) missing.push("ASA class");
  return { clean, findings, fields, evidence, missing };
}
