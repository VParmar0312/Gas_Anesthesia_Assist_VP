/**
 * S-338 (D-07): a patient's name written after the age ("62M Example lap chole", "62M EXAMPLE, JANE TKA"), after "for"
 * ("lap chole for jane example"), as two or more name words in a row, alone on a line, or opening a line before its case
 * ("Example lap chole 67M"). The older rules look only right before the age. This pass runs beside them and only ever
 * takes more away.
 *
 * A word is taken when none of Gas's own lists knows it, and the shape of the line decides the rest:
 * - a letter joined to "/", "&" or "-", or before a word it makes a case with ("C section", "K wire"), is no initial;
 * - a title-case name ends at a word in capitals, listed or not ("Okonkwo LAR");
 * - a surname that opens a line goes when a case follows it, whether or not a setup lists it ("Example crani for tumor
 *   62M"), unless a word of a sentence comes first ("Example was seen, TKA 62M" stays);
 * - a listed first name right before another name word is a person ("62M Austin Miller GETA"), and so is "ROSS, DAVID".
 *
 * S-455: a letter with an accent is a letter, however the keyboard wrote it, and a word with one that no list knows is a
 * name wherever it stands (in lower case only after the age or "for", or opening the line). "de la", "St." and a middle
 * initial go with the name they stand in, in any case of letters. After a listed first name, or on a word with an accent, a
 * possessive goes too ("Jane Example's hernia").
 *
 * Since the unit of S-771, S-769, S-779, S-780, S-426 and S-460:
 * - the ASA class, a weight and the sex as a word open a name as the age does ("ASA 2 Zebra TKA");
 * - a surname that opens the line before its operation, and one with a last initial in its own cell, go with no age on the
 *   line ("Smith TKA", "TKA | GETA | Nguyen Y");
 * - a word no list knows that ends its part goes after a case with no age too ("hip pinning tanaka");
 * - a common surname goes in any letters right after the age and before the operation ("62M johnson lap chole"), and in its own
 *   part of a line that gives no age ("TKA, Smith", "TKA / Smith / GETA");
 * - a surname that opens the line goes also with a disease between it and the operation ("Smith IDDM TKA");
 * - a listed first name and a word no list knows are one person in any letters ("Priya kowalczyk"), and so is a common surname
 *   in small letters right before the age ("Mary fowler 62F").
 *
 * Both a surname and an operation or device. Right after the age, with no other case on the line, the operation is kept,
 * so a patient of that name is kept too ("62F Braun GETA"); not so Austin, Graves, Hill,
 * Jones, Lewis and Ward (S-426), which are the patient there ("62M Jones GETA"), nor Pena, Ray, Warren, Wells and
 * Winter under an epidural or in labor ("31F Pena epidural"). Beside another case ("62F Austin ex lap") or after a listed
 * first name ("62F Jane Austin GETA") it goes as a name. Blocks, lines, monitors, history and what the operation is for
 * ("Austin for tumor") are no other case. The words are:
 * - RARE_SURNAME below (Alfieri to Whitehead), which also stays after an unlisted surname ("Okonkwo Strayer GETA"), as
 *   the first name of "OKONKWO, AUSTIN GETA", and before two more names ("Austin James Example GETA" keeps Austin);
 * - Ahmed, Cam, Conn, Crawford, David, Graves, Hill, Jones, Lam, Lewis, O'Leary, Pena, Pounds, Ray, Warren, Wells, Winter:
 *   right after another surname these are read as the rest of the name, so there the operation is lost; Jones, Hill, Lewis,
 *   Ray and Cam stay as the operation before an anesthetic alone ("62M Quillen Jones GETA", S-426);
 * - Ross, Glenn, Norwood, Hickman: with no other case they stay beside a first name too ("62M David Ross GETA").
 * - the other words of ALSO_A_NAME that COMMON_SURNAME leaves out (Mark, Tommy and more).
 *   They stay in the same places, after "for" and opening the line too ("Mark epidural 31F");
 * - Whipple, Nissen, Bentall and the rest of NAMED_OPERATION: a name only in title case or capitals, with a listed first
 *   name and beside another case ("62F Jane Whipple TKA"), after a pointed initial, or as "Jane Whipple" alone on a line;
 * - "Jones ORIF" and "Jones Fx" with no body part after them are the fracture, so a patient named Jones stays there;
 * - Little, Long, May, West, White, Young, which are also everyday words: they go only right before an anesthetic
 *   ("Young epidural" goes, "62M Young, MRI" stays).
 * In capitals an operation, a comma and a whole name ("HARTMANN, JANE OKONKWO") keeps the operation, so "ROSS, DAVID HILL"
 * keeps Ross. In title case the older LAST, FIRST rule takes "Hartmann, Jane Example" whole, and the operation with it.
 * "Rosa TKA" (the robot) and "Miller" alone are taken as names. Alone on a line of a note Ross, Glenn, Norwood and Hickman
 * stay, whatever the other lines say, and the rest go. A phrase in PHRASES stays whole, so a person of that name does
 * too ("Austin Moore crani", "tom jones tendon transfer").
 *
 * Names still kept, as far as tests/names-after-age.test.ts shows (an open D-07 miss, not a closed form, and no list of
 * names is complete):
 * - one lower-case surname that a list holds, as "example" is ("62M example lap chole", "example lap chole 62m"), unless it
 *   is a listed first name, has an accent, or has the shape "mcallister", "o'neill" or "de la cruz". Since S-627 one that no
 *   list knows goes right after the age, and right before the age or the weeks of a pregnancy ("tka ormond 71m");
 * - one word in capitals of four letters or fewer ("62M XYZ GETA"; before the age, of three or fewer, "TKA DOE 62M"), but not
 *   right before an operation ("62M DOE TKA", S-426);
 * - one capitalised word that follows no age and no "for" and does not open the line ("lap chole Example GETA");
 * - one with a possessive or before "procedure" ("62M Example's hernia"), with no first name and no accent, and a
 *   possessive that is also a word after a first name ("62F Jane Child's TKA");
 * - a surname that Gas knows as a word with no first name beside it ("62M Stone lap chole"), or before the
 *   word that makes it one ("62M Barton fracture"); some words stay beside a first name too ("Jane Fall"), after the
 *   initial L or R too ("62F Jane R Cross TKA"), and in lower case some do ("stone, jane tka 62f");
 * - such a surname after a first name givenNames.ts does not list, where the case could use the word ("Zorba Stone
 *   ureteroscopy"), the word is an operation ("62F Kit Whipple TKA") or the line names no case;
 * - a full name whose first name Gas knows as a word and givenNames.ts does not list ("62M Case Quillen TKA",
 *   "QUILLEN, CASE"), and "MAC", "URS", "LAR", "FAI" and "NOE" in capitals, which are cases
 *   ("62F Hartmann, MAC" is one whole);
 * - a lower-case full name with no listed first name that is neither after the age or "for", right before the age, nor
 *   opening the line ("cabg, zorba quillen, cvc 66m").
 */
import { caseSetupIndex } from "../caseSetupIndex";
import { clinicalShape, isClinical } from "../../utils/clinicalWords";
import { baseLetters, type Finding, isCaseWord, isKnown, isSurnameToo, NOT_A_PATIENT, oneSpelling, plainLetters, STAFF_DUTY } from "../../utils/deidentify";
import { caseForms, diseaseWords, gasWords, signWords } from "../../utils/gasWords";
import { givenNames, givenWords, surnameWords } from "../../utils/givenNames";
import { isProcedureWord } from "../../utils/procedureWords";
import { findProcedure } from "./parsePlan";

/** Title-case name word: "Doe", "O'Neill", "Marsh-Ortega", "McDonald", "Mr.", "José" (D-32d; any letter, D-32g). */
export const TITLE =
  /^\p{Lu}\p{Ll}*(?:['’-]?\p{Lu}\p{Ll}+|-\p{Lu}(?=['’])|-Ó$|['’](?![stdm](?!\p{L}))\p{Ll}+)*(?:-\p{Ll}+)?\.?$/u;
export const CAPS = /^\p{Lu}{2,}(?:[-'’]\p{Lu}+)*$/u;
export const INITIAL = /^\p{Lu}\.?$/u;
export const LOWER = /^\p{Ll}[\p{Ll}'’-]+$/u;
/** A generational suffix just before the age belongs to the name ("Ezekiel Moore III 59 M", D-32g). */
export const SUFFIX = /^(?:Jr\.?|Sr\.?|II|III|IV)$/;
/** Surname particles inside a Title-case name ("Anouk de Vries", D-32d); never the first or last word. */
export const PARTICLE =
  /^(?:de|da|del|della|di|du|dos|das|van|von|der|den|la|le|bin|ibn|al|el|ter|ten)$/;

/** Surnames and first names that a setup or a device also carries ("Ross procedure", "Lewis" in "Ivor Lewis"). */
export const ALSO_A_NAME = new Set(
  (
    "ahmed alfieri allen anderson april arnold art august bailey barnett barrett batista becker bianchi brady " +
    "brooke brooks burnett caldwell cantrell carroll chambers cohen collins conn craig crawford crile day " +
    "duckett dunn ed edwards ferguson fowler freeman gilliam glenn graham graves guy halsted hancock hartman " +
    "hess hickman hill holt hunt jan johnson johnston jones june kawashima kelly kimura konno kramer ladd lam " +
    "larsen le lewis little long longmire longo luc lynch malone marie mark marshall mason mathieu max may " +
    "mcbride mccoy mcdonald medina merritt nancy nesbit ng nora norwood palomo parks pena pierre pratt ray robin " +
    "ross sam snodgrass stevens stokes strayer swanson syed takeuchi tal tom tommy traverso uchida wagner ward " +
    "warden warren weber west white wise young " +
    // Also an operation, a device or a short form: kept where the line names no other case.
    "appleby austin bancroft berlin blount bolt bosworth braun cam david finney harrington herbert hoke jada mace mccall milligan minerva " +
    "o'leary starr turnbull wells whitehead winter"
  ).split(" "),
);
/** Of those, common surnames that name nothing without a second word ("Allen test"): alone they are the patient, whatever
 * else is on the line ("31F Johnson epidural"). */
const COMMON_SURNAME =
  /^(?:allen|anderson|arnold|bailey|barnett|becker|bianchi|brady|brooke|brooks|burnett|cantrell|carroll|chambers|cohen|collins|craig|dunn|edwards|ferguson|fowler|freeman|gilliam|graham|hancock|hess|holt|hunt|johnson|johnston|kelly|kramer|larsen|lynch|marie|marshall|mason|mccoy|mcdonald|medina|merritt|nancy|parks|pierre|pratt|stevens|stokes|swanson|syed|uchida|wagner|weber|wise)$/;
/** The same for a surname that is an everyday word, only right before an anesthetic: "Young epidural", not "white count". */
const EVERYDAY_SURNAME = /^(?:little|long|may|west|white|young)$/;
const ANESTHETIC = /^\s+(?:labou?r|epidural|spinal|cse|geta|gett|general|ga|lma|mac|sedation)(?!\p{L})/iu;
/** S-426: surnames far more common than the operation, fracture or disease that carries them. */
const LONE_SURNAME = /^(?:austin|graves|hill|jones|lewis|ward)$/;
/** The age, the sex, the ASA class, an anesthetic and tags: a line that says nothing of the case. */
const JUST_ASLEEP = /^(?:[^\p{L}]|(?<!\p{L})(?:asa|[mf]|yo|yrs?|years?|old|male|female|pt|patient|geta|gett|general|ga|lma|mac|sedation|epidural|spinal|cse|labou?r|for|e|or|name|case)(?!\p{L}))*$/iu;
/** S-426: words that are an operation, a device or a disease as well as a surname, right after a name. */
const AFTER_NAME = /^(?:jones|hill|lewis|ray|cam|colon|block|hartmann|stone|burns)$/;
/** Of those, the ones that stay after a first name that is a surname as well: "Taylor Jones" is far more often one person. */
const AFTER_FIRST = /^(?:colon|block|hartmann|stone|burns)$/;
/** An operation of AFTER_NAME is done under one of these. "Taylor Hill epidural" is a woman in labor. */
const ASLEEP = /^\s+(?:geta|gett|general|ga|lma|mac|sedation)(?!\p{L})/iu;
/** First names that are a surname at least as often. */
const SURNAME_FIRST = /^(?:taylor|parker|carter|cooper|nelson|mitchell|campbell|harrison|anderson)$/;
/** Of those, the ones written alone for the whole operation or device ("8 mo Glenn shunt GETA"). */
const WHOLE_OPERATION = /^(?:ross|glenn|norwood|hickman)$/;
/** Operations whose surname is rare enough to be the case after an unlisted name too ("62F Okonkwo Strayer GETA"). */
const RARE_SURNAME =
  /^(?:alfieri|appleby|austin|bancroft|batista|berlin|blount|bolt|bosworth|braun|burch|caldwell|cotton|finney|fournier|harrington|hartmann|herbert|hoke|jada|konno|ladd|mace|mcbride|mccall|milligan|minerva|morrow|pemberton|roux|starr|strayer|tal|traverso|turnbull|whitehead)$/;
/** The operations of the heart and the catheter among them, and the words that go with those: they name no other case. */
const OF_THE_HEART = /^(?:ross|glenn|norwood|hickman|alfieri|batista|berlin|konno|morrow|starr)$/;
const ITS_WORDS =
  /^(?:shunt|ecmo|iabp|dhca|sano|bicuspid|bidirectional|hlhs|homograft|autograft|root|valves?|aortic|aorta|mitral|pulmonary|sternal|cardiac|coronary|artery|arterial|vein|venous|access|vsd|asd|atresia|stenosis|tetralogy|ventricle|heart|closure|stent|catheter|port|placement|insertion|removal|exchange)$/;
/** Setups that are a step or a monitor of a bigger operation, so they name no other case ("2 mo Norwood CPB"). */
const STEP = new Set(["setup-cpb", "setup-laparotomy"]);
/** Operations and devices no setup lists whose first word is a common surname, so only the whole phrase is known. */
const PHRASES =
  "smith fracture | bennett fracture | austin bunionectomy | keller bunionectomy | keller arthroplasty | boyd amputation | " +
  "taylor spatial | montgomery t-tube | malone ace | malone antegrade | harrington rod | harrington rods | koch pouch | " +
  "indiana pouch | denver shunt | mccall culdoplasty | manchester repair | petit hernia | nesbit plication | " +
  "osborne ligament | jones fracture | jones tendon | jones tube | tommy john | edwards valve | edwards tavr | " +
  "ferguson hemorrhoidectomy | art line | art lines | day surgery | frank hematuria | de novo | " +
  // Common surnames that go with a device, a position or an operation.
  "austin moore | moore hemiarthroplasty | moore hemi | thompson hemi | thompson hemiarthroplasty | cox maze | " +
  "damus kaye | kaye stansel | watson jones | smith petersen | smith robinson | evans osteotomy | cotton osteotomy | " +
  "silver bunionectomy | mitchell bunionectomy | mitchell osteotomy | gilliam suspension | wells rectopexy | " +
  "milligan morgan | rives stoppa | bishop koop | hughes flap | blom singer | hill sachs | putti platt | " +
  "magnuson stack | weaver dunn | van nes | gritti stokes | grosse kempf | essex lopresti | garden screws | " +
  "knowles pins | richards screw | rush rod | rush rods | hunter rod | hunter rods | taylor frame | herbert screw | " +
  "matti russe | jones metroplasty | joel cohen | simpson forceps | winter shunt | al ghorab | fowler stephens | " +
  "van lint | harada ito | hero graft | potts shunt | warden procedure | berlin heart | starr edwards | bjork shiley | " +
  "st jude | bain circuit | jackson rees | king lt | king vision | gertie marx | crawford needle | murphy eye | " +
  "parker tip | hudson mask | cook catheter | cook balloon | blake drain | jackson pratt | gardner wells | " +
  "williams airway | berman airway | bullard laryngoscope | bullard intubation | sanders jet | lloyd davies | rutherford morison | " +
  "mercedes incision | sugita frame | wilson frame | jackson table | andrews table | andrews frame | allen stirrups | " +
  "relton hall | babcock clamp | frazier suction | wolfe graft | lane plate | balfour retractor | thompson retractor | may thurner | " +
  // Added after the review: a common surname with the word that makes it an operation.
  "concha bullosa | swan neck | morton neuroma | mortons neuroma | ewing sarcoma | ewings sarcoma | " +
  "barton fracture | bartons fracture | miller banding | evans calcaneal | baker cyst | bakers cyst | " +
  "mcbride bunionectomy | strayer recession | baumann recession | hoke lengthening | cutler beard | gillies lift | " +
  "gillies fan | abbe flap | piper forceps | woods screw | young dees | crowe davis | boyle davis | brown davis | " +
  "mcivor gag | joseph osteotomy | eden lange | dunn osteotomy | modified dunn | harris nail | braun anastomosis | " +
  "whitehead hemorrhoidectomy | parks pouch | orr loygue | mayo repair | leonard bar | rush nail | rush pin | " +
  "cole osteotomy | brostrom gould | lemaire tenodesis | cooper ligament | bell palsy | bells palsy | " +
  "parkinson dbs | ray amp | ray amputation | ray resection | elephant trunk | cam lesion | cam resection | " +
  "cam decompression | iris repair | iris cyst | iris prolapse | iris suture | iris implant | gen change | " +
  "pascal valve | pascal device | bard port | mesa pesa | moynihan ulcer | allen test | allis clamp | " +
  "rolando fracture | hill rom | richter hernia | petersen hernia | petersens hernia | charcot foot | " +
  "charcot recon | charcot ankle | nelson scissors | phillips screw | lynch incision | ho yag | port wine | " +
  "gore tex | ebb balloon | jada device | king tube | combi tube | taylor sling | elliot flap | mcguire flap | " +
  "parks fistulotomy | gant miwa | childs phillips | denis browne | denis brown | ponte osteotomy | " +
  "burr hole | lead ext | lead extraction | mac hole | icp bolt | b lynch | o'leary stitch | o'leary suture | blount osteotomy | " +
  "blount disease | minerva ablation | minerva endometrial | rosa robot | rosa knee | rosa assisted | cross leg | moya moya | " +
  "major hemorrhage | major vessel | major burn | major trauma | laser hair | dandy walker | of galen | stanford a | stanford b | swenson pullthrough | swenson pull | sims position | sims retractor | david root | david v | finney pyloroplasty | " +
  "herbert screws | starr hemorrhoidopexy | starr resection | milligan hemorrhoidectomy | weber ferguson | treacher collins | " +
  "parkinson white | pierre robin | long qt | jehovah witness | blue light | arch bars | arch bar | " +
  "schwab osteotomy | harrington hook | barrett ablation | barrett esophagus | barretts esophagus | melody valve | " +
  "dwyer osteotomy | bravo probe | bravo ph | caldwell luc | pentalogy cantrell | becker nevus | becker muscular | " +
  // Two operations that go together, or an operation and the part it is done on.
  "ross konno | norwood sano | norwood glenn | glenn kawashima | austin akin | mcbride akin | strayer tal | hoke tal | " +
  "austin bunion | austin hallux | mcbride bunion | herbert scaphoid | strayer gastroc | starr hemorrhoid | starr pph | " +
  "cohen blocker | cohen reimplant | cohen reimplantation | weber fracture | weber ankle | weber a | weber b | weber c | mason fracture | " +
  "swanson implant | swanson arthroplasty | kelly plication | kelly clamp | craig needle | brooke ileostomy | lynch syndrome | " +
  // S-455.
  "rolando fx | mommy makeover | tirone david | prader willi | zollinger ellison | abd washout | abd wound | abd wall | " +
  "abd hyst | abd mass | abd closure | abd pain | sig colectomy | sig resection | full beard | guillain barré | " +
  "sauvé kapandji | " +
  "becker dystrophy | hunt hess | stokes adams | stevens johnson | holt oram | wagner ulcer | freeman sheldon | " +
  // S-627: a device or a body part that is a surname too, in its operation.
  "tibial nail | tibia nail | gamma nail | femur nail | hip nail | humeral nail | humerus nail | retrograde nail | antegrade nail | " +
  "trochanteric nail | heel cord | serial cast | leg cast | arm cast | long arm | short arm | long leg | short leg | body cast | halo brace | dental crown | dental bridge | " +
  "mallet finger | mallet toe | buccal cheek | closed reduction pin | " +
  "cerclage mcdonald | graham patch | word catheter | lead revision | lead placement | mayo stand | rock wood | star ankle";
/** Clinical words that name no operation, so an eponym beside them is still the case ("62M Hill repair GETA"). */
const NO_CASE = new Set(
  (
    "redo revision primary right left bilateral bilat rt lt open elective urgent emergent emergency stat add-on addon " +
    "spinal epidural general ga geta gett mac cse lma ett sedation asa case pt patient for of with and the to in on " +
    "repair procedure approach surgery line robotic laparoscopic lap block airway icu pacu tube osa htn dm cad copd " +
    "asa i ii iii iv v vi cpap bipap bmi icu rn crna npo dlt foi hx chf ckd esrd afib ef ekg ecg cxr ct mri tee cvc " +
    "prbc ffp ponv gerd nkda dnr crcl glidescope mcgrath airtraq c-mac tmax tcurrent spo2 etco2 map hr rr bp pump tube " +
    "tubes change repeat difficult trauma postpartum pregnancy or"
  ).split(" "),
);
/** Words that show no second case beside an operation's surname: blocks, history and the words of a schedule. */
const NO_OTHER_CASE = new Set(
  (
    "tumor tumors tumour cancer mass ulcer rupture deformity palsy acb isb tap esp peng scb icb pvb ql pecs fnb ipack diff ion hellp sickler hemophiliac hemophilic neutropenic neutropenia " +
    "hyperthyroid cachexia ischemia comatose deafness inmate prisoner supervised performed assigned canceled cancelled postponed " +
    "aborted abandoned presumed palliative curative breakfast coffee conference lecture lunch dinner podcast rounds learned " +
    "learning educated counseled counselled received staff husband wife spouse brother sister daughter nephew niece grandson granddaughter"
  ).split(" "),
);
/** A prefix on a word Gas knows ("redebride", "subpectoral"). */
const PREFIX = /^(?:intra|extra|peri|para|retro|supra|infra|sub|trans|inter|endo|hemi|micro|multi|pseudo|re)-?(?=[a-z]{6})/;
/** "Example procedure": an operation or a disease named after someone, not the patient. */
const EPONYM_NOUN =
  /^\s+(?:procedure|operation|technique|maneuver|approach|blade|disease|syndrome|frame|table|retractor|stirrups|tongs|clamp|forceps|laryngoscope|headrest|traction|saw|brace|position|incision(?!\s+(?:and|&))|classification|score|sign)\b/i;
/** The same after two words, where "procedure" may follow a patient. */
const NAMED_AFTER = /^\s+(?:disease|syndrome|leads|sign|classification|criteria)\b/i;
/** "Violet Pavilion", "Green Room": a place, when one word stands before it. */
const PLACE =
  /^\s+(?:pavilion|tower|room|building|bldg|wing|campus|hospital|memorial|cent(?:er|re)|clinic|institute|annex)\b/i;
/** "De la Cruz", "Van Dyke": a particle that opens a name. */
const TITLE_PARTICLE = /^(?:De|Del|Della|Des|Di|Du|Dos|Das|Mc|Van|Von|Der|Den|La|Bin|Ibn|Al|El|Ter)$/;
/** S-455: the same in capitals; "LA" is a particle only after "DE", since it is also an artery, "St." opens "St. Clair",
 * and "ó" stands alone in "Ó Briain". */
const CAPS_PARTICLE = /^(?:DE|DEL|VON|DER|DEN|DOS)$/;
const isParticle = (w: string, before: string) =>
  PARTICLE.test(w) || TITLE_PARTICLE.test(w) || CAPS_PARTICLE.test(w) || SAINTS.test(w) || /^ó$/i.test(w) || (w === "ben" && /\p{Lu}[\p{L}'’-]+\s+$/u.test(before)) || (/^(?:la|los|las)$/i.test(w) && /\bde\s+$/i.test(before));
/** The lower-case ones that are no short form of their own ("la" is also an artery, "al" a side). */
const OPENS_NAME = /^(?:de|del|van|von|st\.?)$/i;
/** "Miller 2", a laryngoscope blade and its size, and "Crawford 2", the extent of an aneurysm. */
const BLADE = /^(?:crawford|miller|mac|macintosh|phillips|wisconsin)$/;
/** Lower-case words that can only be a surname ("mcallister", "o'neill"). */
const NAME_SHAPE = /^(?:mc\p{Ll}{4,}|o['’]\p{Ll}{3,})$/u;
/** Operations where "Swan" is the pulmonary artery catheter and not the patient. */
const SWAN_CASE = /\b(?:cabg|opcab|[amt]vr|valve|cardiac|heart|cpb|lvad|transplant|aort\w*|pulmonary|line|catheter|ganz|tee|ladd|ross|norwood|glenn|maze|bentall|liver|swan\s+(?:placement|insertion|(?:and|&)\s+a[- ]?line))\b/i;
/** The start of a case after a surname word: "Neil Stone Removal" keeps its stone. */
const SURGERY =
  /^\s+(?:surgery|resection|removal|extraction|repair|biopsy|excision|mass|tumou?r|cancer|ca|cyst|fractures?|fx|fusion|replacement|revision|exploration|lac|laceration|wound|debridement|washout|reversal|partum|op|graft|plate|wire|toes?|marrow|spurs?|lesion|scan)\b/i;

/** Words that join: two of them side by side in a setup's text are no phrase ("Check for SAM after repair"). */
const JOINS = /^(?:a|after|an|and|as|at|before|by|during|for|from|if|in|is|of|on|or|than|the|then|to|until|when|while|with|without)$/;

/** Every two words that stand side by side in a setup title, alias or summary or in PHRASES, and the setups whose title or
 * alias holds each word (none for a word only a summary has). */
let setups: { pairs: Set<string>; ids: Map<string, Set<string>> } | undefined;
function setupWords() {
  if (setups) return setups;
  const ids = new Map<string, Set<string>>();
  const text: string[] = [];
  for (const s of caseSetupIndex) {
    const names = [s.title, ...s.aliases].join(" | ").toLowerCase();
    const summary = s.summary.toLowerCase();
    text.push(names, summary);
    for (const from of [names, summary])
      for (const word of from.match(/\p{L}[\p{L}'’&-]*/gu) ?? [])
        for (const w of [word, ...word.split("-")]) {
          const at = ids.get(w) ?? new Set();
          ids.set(w, from === names ? at.add(s.id) : at);
        }
  }
  const all = [...text.map((t) => t.replace(/\p{L}+/gu, (w) => (JOINS.test(w) ? "|" : w))), PHRASES].join(" | ").replace(/[ -]+/g, " ").replace(/[^\p{L}'’& ]/gu, "|").split(" ");
  return (setups = { pairs: new Set(all.map((w, i) => pair(w, all[i + 1] ?? ""))), ids });
}

/** In capitals, "O'NEILL" and "McALLISTER" too. */
const inCaps = (w: string) => CAPS.test(w.replace(/^(?:\p{Lu}['’]|Ma?c)(?=\p{Lu})/u, ""));

/** "Holes" as "hole", so a phrase is known in both numbers. */
const single = (w: string) => w.replace(/(?<=[a-z]{2}[^s])s$/, "");
const pair = (a: string, b: string) => `${single(a)} ${single(b)}`;

const plain = (w: string) =>
  w
    .toLowerCase()
    .replace(/’/g, "'")
    .replace(/\.$|'s$/, "");
/** S-627: short forms and words of a typed title that no other list holds. No surname or first name belongs here. */
const TITLE_WORDS = new Set(
  (
    "srom iufd nrfht nrfhr nrfhts pree gdm gdma ghtn primip multip svd avd vavd favd pcs dcda mcda mcma postdates perimortem preg ega cga pma " +
    "lsc ant pos neg id'd ohd sect aca acom acomm pcom pcomm sfa pdph ionm hemoclip retrosig ex prem prems preemies weeker weekers " +
    "bicep blepharo bur chorda collarbone conjunctivo crossbite dacro detach endovein idh ivcf jpouch lasso onco plastibell nuchal ama " +
    "succenturiate velamentous funic vertex eclamptic preeclamptic nulliparous grandmultip vbacs surrogacy lapa colons malrot imperf " +
    "orchio circumc vur quint apld rima asif tems cavc rirs infix tagt laac mics vaaft sems gjet avgg hagl evds cvads hick avms sics " +
    "odynophagia canaliculus colono voc acs spml drooling vitx pituit acous subocc tofr asds pemf " +
    "dequervain dequervains didelphys dogbite foetal"
  ).split(" "),
);
const inLists = (w: string) =>
  gasWords.has(w) ||
  TITLE_WORDS.has(w) ||
  isClinical(w) ||
  isProcedureWord(w) ||
  clinicalShape(w) ||
  setupWords().ids.has(w);
/** S-629: a word one of the lists holds as it is typed: "Marchetto" is one letter from an operation's name, and a patient. */
export const inListsAsTyped = (word: string) => inLists(plain(word));
/** S-710: the operation in a text. One line asks this of the same words many times over, so up to
 * 300 pieces of the last lines are held in memory, and never written anywhere. */
const operations = new Map<string, ReturnType<typeof findProcedure>>();
function procedureIn(text: string): ReturnType<typeof findProcedure> {
  if (!operations.has(text)) {
    if (operations.size > 300) operations.clear();
    operations.set(text, findProcedure(text));
  }
  return operations.get(text);
}
/** One slip of the finger away from a clinical word ("cholecystectmy", "hernai"): a typed procedure, not a name. */
function misspelt(w: string): boolean {
  // No clinical word has more than 40 letters, and a long run of them is slow to read.
  if (w.length < 6 || w.length > 40) return false;
  const near = (x: string) => setupWords().ids.has(x) && !ALSO_A_NAME.has(x);
  const letters = "abcdefghijklmnopqrstuvwxyz";
  for (let i = 0; i <= w.length; i++) {
    const [a, b] = [w.slice(0, i), w.slice(i)];
    if (b[1] && near(a + b[1] + b[0] + b.slice(2))) return true;
    if (w.length < 7) continue;
    if (near(a + b.slice(1))) return true;
    for (const c of letters)
      if (near(a + c + b) || near(a + c + b.slice(1)))
        return true;
  }
  return false;
}
const known = (word: string) => {
  const w = plain(word);
  return (
    inLists(w) ||
    w.split("-").every(inLists) ||
    (w.includes("-") && setupWords().pairs.has(pair(...(w.split("-") as [string, string])))) ||
    (PREFIX.test(w) && inLists(w.replace(PREFIX, ""))) ||
    misspelt(w)
  );
};
/** A word that may be a person's name: no list knows it, or it is a listed first name or a common surname. */
export const mayBeName = (word: string) =>
  ALSO_A_NAME.has(plain(word)) || givenNames.has(plain(word)) || !known(word);
/** S-346: the same lists for the kept note's mask (maskUnknownWords): a word Gas knows, and two words that stand side by
 * side in a setup's own text ("Ivor Lewis", "Ross procedure"), as inPhrase reads them. */
export const knownWord = known;
/** S-627: a word in none of Gas's lists, the everyday ones too. In a name's place it is the patient's surname, in small
 * letters as well. One or two letters, or no vowel, is a short form. */
export const unlisted = (word: string) => word.length > 2 && /[aeiouy]/i.test(plainLetters(word)) && !known(word) && !isKnown(word);
/** S-627: a word right before the age or the weeks, in any letters, that is the patient's surname: unlisted, or a common
 * surname that Gas knows from an operation ("tka johnson 71m"), but not in that operation ("ivor lewis 60m", "orif jones"). */
export function surnameBeforeAge(word: string, before: string): boolean {
  const last = /(\p{L}[\p{L}'’-]*)\s+$/u.exec(before)?.[1] ?? "";
  if (last && (setupPhrase(last, word) || setupPhrase(word, last))) return false;
  const w = plain(word);
  // "Okonkwo STARR 62F" is a patient and her operation; "tka austin 62f" names another case.
  if (isOperation(word) && !before.split(/[^\p{L}'’&-]+/u).some((x) => x && isCase(plain(x)))) return false;
  if (unlisted(word)) return true;
  if (w === "jones" && /\b(?:orif|fx|fracture|crpp|foot|toe|5th|met\w*)\b/i.test(before)) return false;
  // Beside another case "Pemberton" is a patient too (S-661).
  return w.length > 3 && (isOperation(w) || (ALSO_A_NAME.has(w) && !isKnown(w)));
}
/** S-599: a word that is, or can also be, a surname: before a pregnancy's weeks "Stone" is the patient and "Distress" is not. */
export const mayBeSurname = (word: string) => mayBeName(word) || surnameWords.has(plain(word));
/** S-709: three words or more, each beside the next in a phrase Gas knows: "long arm cast". */
export const wholePhrase = (words: string[]): boolean => words.length > 2 && words.every((w, i) => !i || setupPhrase(words[i - 1], w));
/** The attending: "with Dr. Novak", "staff". A saved one's name is gone from the text by then. */
const WITH_DOCTOR = /(?:(?:[Ww]ith|w\/) *)?(?:\b(?:[Dd]r|[Ss]taff|[Aa]ttending)\b[.:]* ?)+(?:\p{Lu}\p{Ll}[\p{L}'’-]*)?/gu;
/** The sex, the weight and the anesthetic, and nothing else. */
const NO_MORE = /^\W*(?:old\W+)?(?:(?:[mf]|male|female|geta|gett|ga|general|\d+(?:\.\d+)?\s*kg)(?![\p{L}\d])\W*)*$/iu;
/** S-709: "Norwood 5 day old GETA" is the operation of a newborn, where the line says no more: `before` and `after` the age. */
export const newbornsOperation = (before: string, age: string, after: string): boolean =>
  /^\W*norwood\W*$/i.test(before) && /\d\s*-?\s*(?:d|days?|do|w|wks?|weeks?)\b/i.test(age) && NO_MORE.test(after.replace(WITH_DOCTOR, " "));
export const setupPhrase = (a: string, b: string) =>
  setupWords().pairs.has(pair(plain(a).split("-").at(-1)!, plain(b).split("-")[0]));

/** A letter or a short form that belongs to the case, by its shape: the letters of "C/S", "T & A" and "I and D", a word that
 * one letter and a hyphen open ("A-fib", "C-spine"), and capitals joined by a slash ("TAH/BSO"). */
function joined(w: string, before: string, after: string): boolean {
  if (/^\p{L}$/u.test(w))
    return (
      /(?:[&+]\s*|[/-]|(?<!\p{L})[A-VX-Z]\s?\/\s?|(?<!\p{L})\p{Lu}\s+(?:and|n)\s+)$/u.test(before) ||
      /^(?:\s*[&+]|[/-]|\s\/\s?\p{Lu}(?!\p{L})|\s+(?:and|n)\s+\p{Lu}(?!\p{L}))/u.test(after)
    );
  if (/^\p{L}-/u.test(w)) return !/^O-\p{Lu}/u.test(w);
  const beside = /(\p{Lu}+)\/$/u.exec(before)?.[1] ?? /^\/(\p{Lu}+)/u.exec(after)?.[1];
  return !!beside && inCaps(w) && w.length < 7 && ![w, beside].some((x) => givenNames.has(plain(x)));
}
/** Words that take a letter before them ("C section", "G tube", "A fib", "K wire"), or a number ("C 5-6"). */
const LETTER_CASE =
  /^\.?\s+(?:\p{L}\s+(?:plast\w*|flap|advancement|graft)|(?:sect\w*|line|tubes?|fib|flutter|tach|spine|wires?|pouch|hyst\w*|arm|stents?|peg|bands?|grafts?|plasty|plates?|fix\w*|stop|diff|cuff|sling|stitch|loop|cath\w*|cell|coli)(?!\p{L})|\d{1,2}\s*[-/]\s*\d|(?:[1-9]|1[0-2])(?![\d/.-]|\s*(?:[MF]\b|y|mo|w|d)))/iu;
/** Words with a letter after them ("Hep C", "Factor V", "Type A"): that letter opens no name. */
const LETTERED = /\b(?:hep|hepatitis|vit|vitamin|factor|protein|type|grade|class|stage|group|childs?|billroth|le\s?fort|flu|influenza|hemoglobin|hgb|asa|pecs|plan|en)\s+$/i;
/** S-779: "vit k", "childs b": the letter is a grade or a kind, not somebody's initial. */
export const takesLetter = (w: string) => LETTERED.test(`${w} `);
/** True when a single letter is part of the case and not somebody's initial. */
function caseLetter(text: string, x: Word, next?: Word): boolean {
  return (
    LETTER_CASE.test(text.slice(x.end)) ||
    LETTERED.test(text.slice(Math.max(0, x.start - 40), x.start)) ||
    (/^[DEX]$/.test(x.w) && /^\s+lap\b(?!\s+(?:chole|appy))/i.test(text.slice(x.end))) ||
    (!!next && /^\s+$/.test(text.slice(x.end, next.start)) && setupWords().pairs.has(pair(plain(x.w), plain(next.w))))
  );
}

/** S-455: "José" as "Jose" where that is a listed first name and no word Gas knows, so both spellings are one name. */
function listed(w: string): string {
  if (!/[^\x00-\x7f]/.test(w)) return w;
  const base = w.normalize("NFD").replace(/\p{M}/gu, "").replace(/[ØøŁłĐđı]/g, (c) => "OoLlDdi"["ØøŁłĐđı".indexOf(c)]);
  return givenNames.has(plain(base)) && !ALSO_A_NAME.has(plain(base)) && !known(base) ? base : w;
}

type Word = { w: string; start: number; end: number; kind: "name" | "maybe" | "surname" | "initial" | "particle" | "known"; accent: boolean; staff: boolean };

/** S-455: a word with an accent is no short form and no eponym of Gas's lists. */
const hasAccent = (w: string) => /[^\x00-\x7f’]/.test(w);
/** S-455: "Berg-St. John" and "Fish-De la Peña": a hyphen before a particle joins two surnames. */
const JOINS_NAMES = /^(?!(?:non|pre|post)-st)\p{L}{2,}-(?:de|del|da|di|dos|van|von|st|las)\.?$/iu;
/** S-455: "GARCÍA-Lopez", "Laurent-d'Étienne": two surnames, each in its own letters, and neither a word Gas knows. */
const twoSurnames = (w: string) =>
  !TITLE.test(w) && !inCaps(w) && /^\p{Lu}[^-]{2,}(?:-[^-]{3,})+$/u.test(w) &&
  w.split("-").every((p) => (inCaps(p) || TITLE.test(p.replace(/^d['’]/, ""))) && !known(p));
/** S-455: a first name no list has, by its spelling: "Jiří", "Ka'ana". */
const foreign = (w: string) => hasAccent(w) || /^\p{Lu}\p{Ll}+['’]\p{Ll}{2}/u.test(w);
const SAINTS = /^(?:st|ste)\.?$/i;
/** "St. Luke's", "St. Mary Hospital", "Mt. Sinai", "St. Joseph OR 3": a place. "St. John lap chole" is a patient. */
const SAINT = /(?<![\p{L}-])(?:(?:(?:St|Saint)\.?\s+|St\.)\p{L}+(?:['’]s(?!\p{L})|(?=\s+(?:OR|Rm|Room|Suite|Hospital|Medical|Pavilion|Tower|Campus|Clinic|Cent(?:er|re))(?!\p{L})))|(?:Mt|Mount)\.?\s+\p{L}+)/giu;

/** S-455: surnames that are the case only before their own noun: "de Lange syndrome", "Prim CS", "Bryan disc". */
const OWN_NOUN = new RegExp(
  "\\b(?:" +
    [
      /mallory[- ]weiss(?=\s+(?:tear|bleed|syndrome|clip|lac\w*|lesion)\b)/,
      /prim(?=\s+(?:c\/?s|c-?sect\w*|csxn|cesarean|ltcs)\b)/,
      /david(?=\s+valve[- ]sparing\b)/,
      /bryan(?=\s+(?:disc|cervical)\b)/,
      /bennett(?=\s+fx\b)/,
      /strang(?=\s+(?:hernia|bowel|sbo)\b)/,
      /beard(?=\s+trim\b)/,
      /vega(?=\s+annuloplasty\b)/,
      /van (?:ness|nes)(?=\s+rotationplasty\b)/,
      /van buren(?=\s+sounds\b)/,
      /von hippel[\s-]+lindau\b/,
      /von willebrand(?:['’]s)?(?!\p{L})/u,
      /von (?:recklinghausen|gierke)(?=\s+(?:disease|neurofibroma\w*)\b)/,
      /del nido(?=\s+cardioplegia\b)/,
      /de bakey(?=\s+(?:clamp|type)\b)/,
      /van praagh(?=\s+(?:type|class\w*)\b)/,
      /(?:de lange|van der woude)(?=\s+syndrome\b)/,
    ]
      .map((x) => x.source)
      .join("|") +
    ")",
  "gi",
);

function wordsOf(text: string, line: string, staff: string[]): Word[] {
  // S-480: the saved "Muñoz" is a typed "Munoz" too.
  const base = baseLetters(line).toLowerCase();
  const kept = staff.flatMap((name) => {
    const n = baseLetters(oneSpelling(name.trim())).toLowerCase();
    return n ? [...base.matchAll(new RegExp(`(?<!\\p{L})${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?!\\p{L})`, "gu"))] : [];
  });
  // S-455: "Jane St. John's hernia" is no place, and "Jane Prim C/S" no primary section.
  kept.push(...[...line.matchAll(SAINT), ...line.matchAll(OWN_NOUN)].filter((m) => {
    const before = /\p{L}[\p{L}'’-]*(?=\s+$)/u.exec(line.slice(0, m.index))?.[0] ?? "";
    return !givenNames.has(plain(before)) && !(foreign(before) && !known(before));
  }));
  if (SWAN_CASE.test(line)) kept.push(...line.matchAll(/\bswan\b/gi));
  const held = (start: number, end: number) => kept.some((k) => start < k.index + k[0].length && end > k.index);
  // S-455: a word never ends in a hyphen ("Jane Example-62M-TKA").
  const words = [...text.matchAll(/\p{L}(?:[\p{L}'’&-]*[\p{L}'’&])?\.?/gu)].map((m) => {
    const start = m.index;
    const end = start + m[0].length;
    const w = listed(line.slice(start, end)).replace(/(?<=-st)\.$/, "");
    const digit = /\d/.test(text[start - 1] ?? "") || /\d/.test(text[end] ?? "");
    const tag = text[start - 1] === "[" && /[\]>]/.test(text[end] ?? "");
    const isStaff = held(start, end);
    const kind =
      digit || tag || isStaff || PLACE.test(` ${w}`) || joined(w, text.slice(Math.max(0, start - 60), start), text.slice(end, end + 60))
        ? "known"
        : isParticle(w, text.slice(0, start))
          ? "particle"
          : JOINS_NAMES.test(w) || twoSurnames(w)
            ? "name"
          : INITIAL.test(w)
            ? "initial"
            : !(TITLE.test(w) || inCaps(w) || LOWER.test(w)) || (inCaps(w) && !/[AEIOUY]/.test(m[0]))
              ? w === "NG"
                ? "surname"
                : "known"
              : BLADE.test(plain(w)) && /^\s*\d(?:\.5)?(?!\d|\s*(?:[ymwd]|x)\b)/i.test(text.slice(end))
                ? "known"
                : ALSO_A_NAME.has(plain(w)) && (!inCaps(w) || w.length > 2)
                  ? "maybe"
                  : !known(w) || (givenNames.has(plain(w)) && !LOWER.test(w))
                    ? "name"
                    : givenNames.has(plain(w))
                      ? "maybe"
                      : surnameWords.has(plain(w)) || (w.includes("-") && plain(w).split("-").every((p) => surnameWords.has(p) || ALSO_A_NAME.has(p) || givenNames.has(p)))
                        ? "surname"
                        : "known";
    return { w, start, end, kind, accent: hasAccent(line.slice(start, end)), staff: isStaff } as Word;
  });
  // S-455: "SIÂN J BENTALL" with nothing else on the line.
  const wholeName = words.length > 1 && !/\d/.test(text) && words.every((x) => x.kind !== "known") && (givenNames.has(plain(words[0].w)) || (words[0].kind === "name" && foreign(words[0].w)));
  words.forEach((x, i) => {
    const [last, next] = [words[i - 1], words[i + 1]];
    const beside = next && /^\s+$/.test(text.slice(x.end, next.start));
    // S-455: "LE BLANC" and "DI MARCO": these are short forms too ("LE BYPASS"), so only before a word no list knows. "Le
    // Roux" is a surname, "Roux" the operation.
    if (beside && (/^le roux$/i.test(`${x.w} ${next.w}`) || `${x.w} ${next.w}` === "La Rue")) [x.kind, next.kind] = ["particle", "name"];
    if (/^(?:LE|LA|LAS|LOS|DI|DA|DU|EL|AL|TER|TEN|BIN|DES|DAS|MC)$/.test(x.w) && beside && next.kind === "name" && inCaps(next.w)) x.kind = "particle";
    // "VAN DYKE", but "NGUYEN, VAN" is a first name and "JANE VAN" a last one.
    if (x.w === "VAN" && beside && /^(?:name|particle)$/.test(next.kind) && inCaps(next.w)) x.kind = "particle";
    if (NAMED_OPERATION.test(plain(x.w)) && x.kind === "surname" && !wholeName && !/^\p{Lu}\.$/u.test(last?.w ?? "") && !besideAnotherCase(text, words, i)) x.kind = "known";
    // S-455: "Mary Example's hernia": after a listed first name, or with an accent, the possessive is the patient's and
    // not an eponym's.
    const w = x.w.replace(/(?<=\p{L}{2})['’]s$/u, "");
    const first = words.slice(0, i).filter((y) => !/initial|particle/.test(y.kind)).at(-1);
    const gap = last ? text.slice(last.end, x.start) : "";
    // S-426: "Jane Hand TKA": a body part after a first name, before an operation done elsewhere.
    if (/^(?:hand|foot)$/.test(plain(x.w)) && !LOWER.test(x.w) && last && givenNames.has(plain(last.w)) && !isKnown(last.w) && /^\s+$/.test(gap) && besideOwnCase(text, words, i)) x.kind = "surname";
    const small = !!last && (last.kind === "particle" || JOINS_NAMES.test(last.w)) && /^\s+$/.test(gap);
    if (w === x.w || (known(w) && !small) || held(x.start, x.end)) return;
    const after = small || (/^\s*,\s*$/.test(gap) ? givenNames.has(plain(w)) && /name|maybe/.test(last.kind) : !!first && /^\s*$/.test(gap) && (first.accent || givenNames.has(plain(first.w))));
    if (x.accent || (after && (TITLE.test(w) || inCaps(w) || first?.accent))) words[i] = { ...x, w: listed(w), kind: "name" };
  });
  return words;
}

/** True when the word stands beside a word that a setup's name, or PHRASES, has beside it ("Ivor Lewis"). */
function inPhrase(words: Word[], i: number): boolean {
  const near = (a?: Word, b?: Word) =>
    !!a && !!b && !(b.kind === "known" && INITIAL.test(b.w)) && setupWords().pairs.has(pair(plain(a.w).split("-").at(-1)!, plain(b.w).split("-")[0]));
  return near(words[i - 1], words[i]) || near(words[i], words[i + 1]);
}
/** True when a listed first name goes with this surname: "Jane Austin", "Austin, Jane". In "OKONKWO, JANE STARR" the first
 * name has its surname, and in "Starr Jane Okonkwo" it has another. */
function hasGiven(text: string, words: Word[], i: number): boolean {
  const gap = (a: number) => text.slice(words[a].end, words[a + 1].start);
  const given = (a: number) => !!words[a] && givenNames.has(plain(words[a].w)) && !RARE_SURNAME.test(plain(words[a].w));
  const before = given(i - 1) && /^\s+$/.test(gap(i - 1));
  if (before && !(i > 1 && /name|maybe|surname/.test(words[i - 2].kind) && /^\s*,\s*$/.test(gap(i - 2)))) return true;
  return given(i + 1) && /^\s*,\s*$/.test(gap(i)) && !caseThenName(text, words, i);
}

const isOperation = (w: string) => WHOLE_OPERATION.test(plain(w)) || RARE_SURNAME.test(plain(w));
/** A word that shows a case by itself. */
export const isCase = (w: string) =>
  !NO_CASE.has(w) && !NO_OTHER_CASE.has(w) && (isClinical(w) || isProcedureWord(w) || w.split("-").some((x) => caseForms.has(x) && !NO_CASE.has(x)));
/** "T & A", "C/S", "D and C", and not "S/P" or "H/O". */
const LETTERS_CASE = /(?<![\p{L}/])(?![HRS]\/[OP]|W\/O|N\/V)(?:\p{L}\s?&\s?\p{L}|\p{Lu}\s?\/\s?\p{Lu}|\p{Lu}\s+and\s+\p{Lu})(?![\p{L}/])/u;

/** "Hartmann, Kofi Castellano": an operation, a comma and a whole name. */
function caseThenName(text: string, words: Word[], i: number): boolean {
  const [first, last] = [words[i + 1], words[i + 2]];
  return (
    isOperation(words[i].w) &&
    !!last &&
    /^(?:name|maybe)$/.test(last.kind) &&
    !isOperation(last.w) &&
    !inPhrase(words, i + 2) &&
    !givenNames.has(plain(last.w)) &&
    /^\s+$/.test(text.slice(first.end, last.start))
  );
}

/** True when an operation's word is a person's first name here: a surname stands right after it ("Austin Miller"), or it
 * is one half of "ROSS, AUSTIN". "Austin Jane Okonkwo" may be an operation and a whole name, and "Glenn TIVU" an
 * operation and a short form, so there the word stays. */
function firstOfName(text: string, words: Word[], i: number): boolean {
  const [last, x, next, third] = [words[i - 1], words[i], words[i + 1], words[i + 2]];
  if (!givenNames.has(plain(x.w))) return false;
  // A short surname in capitals would stay with it.
  const surname = last && (/^(?:maybe|surname)$/.test(last.kind) || (last.kind === "name" && inCaps(last.w) && last.w.length < 5));
  if (surname && /^\s*,\s*$/.test(text.slice(last.end, x.start)) && !caseThenName(text, words, i - 1)) return true;
  if (!next || !/^\s+$/.test(text.slice(x.end, next.start)) || LOWER.test(x.w) !== LOWER.test(next.w)) return false;
  if (inCaps(next.w) && !inCaps(x.w) && next.w.length < 7) return false;
  if (!/^(?:name|maybe)$/.test(next.kind) && !(next.kind === "surname" && surnameHere(text, words, i + 1, [x]))) return false;
  const named = third && /^(?:name|maybe)$/.test(third.kind) && /^\s+$/.test(text.slice(next.end, third.start));
  return !(named && givenNames.has(plain(next.w)));
}

/** True when a setup word that is also a surname stands for the setup here: the same setup is named again, or the rest
 * of the line names no other case ("8 mo Ross GETA"). Beside another name word, or alone on a line, it is a name; only a
 * whole operation's name keeps its place there. */
function namesTheCase(text: string, words: Word[], i: number, besideName: boolean): boolean {
  const w = plain(words[i].w);
  // "ROSS, DAVID" and "Austin Miller" are people, whatever else is on the line.
  const first = words[i + 1] && plain(words[i + 1].w);
  const lastFirst = first && (givenNames.has(first) || givenWords.get(first) === "any" || words[i + 1].accent) && /^\s*,\s*$/.test(text.slice(words[i].end, words[i + 1].start));
  if ((lastFirst && !caseThenName(text, words, i)) || firstOfName(text, words, i)) return false;
  // S-455: "Jones ORIF GETA" is the fracture; "Jones ORIF ankle" is a patient.
  const [, own] = /^\s+(?:orif|fx(?:\s+orif)?)(?!\p{L})(.*)/isu.exec(text.slice(words[i].end)) ?? [];
  if (w === "jones" && own !== undefined && !hasGiven(text, words, i) && (!/^\s*\p{L}/u.test(own) || ANESTHETIC.test(own) || /^\s*(?:asa|for|pt|with|w\/)\s*/i.test(own))) return true;
  // After an age, "Okonkwo Strayer" is a patient and an operation, where no first name says that it is one person.
  const whole = WHOLE_OPERATION.test(w) || (RARE_SURNAME.test(w) && !hasGiven(text, words, i) && new RegExp(AGE.source, "i").test(text));
  const other = procedureIn(
    text.slice(0, words[i].start) + " " + text.slice(words[i].end),
  )?.setupIds.filter((id) => !STEP.has(id));
  const named = i > 0 && givenNames.has(plain(words[i - 1].w)) && hasGiven(text, words, i);
  if (other?.length) return !named && other.some((id) => setupWords().ids.get(w)?.has(id));
  if (besideName && !whole) return false;
  if (!/\d/.test(text) && words.every((x) => !/known|surname/.test(x.kind))) return whole && !besideName;
  if (COMMON_SURNAME.test(w) || (EVERYDAY_SURNAME.test(w) && !LOWER.test(words[i].w) && ANESTHETIC.test(text.slice(words[i].end)))) return false;
  // S-426: with no operation on the line, "62M Jones GETA" is a patient, unless a name was found already ("Quillen Jones GETA").
  // "[NAME] Jones GETA" was read before.
  const [ahead, behind] = [text.slice(0, words[i].start), text.slice(words[i].end)];
  // Graves is the disease wherever the line says more than the anesthetic, and Austin the bunion after a side.
  const said = (w === "graves" && (/\bfor\s+$/i.test(ahead) || !JUST_ASLEEP.test(ahead) || !JUST_ASLEEP.test(behind))) || (w === "austin" && /(?<!\p{L})(?:l|r|left|right|bilat\w*)\s+$/iu.test(ahead));
  if (LONE_SURNAME.test(w) && !said && !besideName && !/\[NAME\][\s,]+$/.test(ahead) && !(i > 0 && /name|maybe/.test(words[i - 1].kind) && /^[\s,]+$/.test(text.slice(words[i - 1].end, words[i].start)))) return false;
  if (LETTERS_CASE.test(text) || /(?<!\p{L})[DEX]\s+lap(?!\p{L})/iu.test(text)) return false;
  // "62F Austin STARR": beside a title-case name an operation in capitals is another case.
  const another = (x: Word, j: number) =>
    isCase(plain(x.w)) ||
    (j > i && isOperation(x.w) && inCaps(x.w) && !inCaps(words[i].w)) ||
    (/^[^MFLR]$/.test(x.w) && LETTER_CASE.test(text.slice(x.end)));
  return !words.some((x, j) => j !== i && another(x, j) && !(OF_THE_HEART.test(w) && !hasGiven(text, words, i) && ITS_WORDS.test(plain(x.w))));
}

/** True when the first word of `after` is a case. */
function startsCase(after: string): boolean {
  const next = /^\s*[,:-]?\s+(\p{L}[\p{L}&'’-]*)/u.exec(after)?.[1] ?? "";
  if (next.length === 1 && LETTERS_CASE.exec(after.trimStart())?.index === 0) return true;
  return !!next && (isClinical(next) || isProcedureWord(next) || caseForms.has(plain(next)) || !!procedureIn(next)?.setupIds.length);
}

/** A surname that is also a word, before a case that has no use for the word: "62M Lukas Burns lap chole". Only words that
 * open few operations are here, so "Block TKA", "Head CT" and "Low anterior resection" keep theirs. */
const PLAIN_SURNAME =
  /^(?:bang|beach|branch|burns|case|field|flood|fort|key|keys|lock|marrow|means|pace|palm|person|pool|poor|quick|salt|sharp|stone|street|sun|tower|tree|wall|ward|week|wheel|wood|hand|foot)$/;
function besideOwnCase(text: string, words: Word[], j: number): boolean {
  const x = words[j];
  const w = plain(x.w);
  const [before, after] = [text.slice(0, x.start), text.slice(x.end)];
  if (!PLAIN_SURNAME.test(w) || inPhrase(words, j) || SURGERY.test(after)) return false;
  const ends = !/[\p{L}\d]/u.test(after);
  if (!ends && !startsCase(after)) return false;
  const ids = procedureIn(ends ? before : after)?.setupIds ?? [];
  return ids.length > 0 && !ids.some((id) => setupWords().ids.get(w)?.has(id));
}

/** A surname that is also a particle: "Joanne Le TKA", "LE, JOANNE". Before another name word it is a particle ("Ana de la
 * Cruz"), and "Jane LE bypass" is a leg. */
const PARTICLE_SURNAME = /^(?:le|du|das|van|di|la)$/i;
const LEG =
  /^\s+(?:angio\w*|bypass|wounds?|ulcers?|dvt|edema|swelling|cellulitis|ischemia|fasciotom\w*|i&d|fem\w*|amp\w*|stent\w*|thromb\w*|washout|debridement|stsg|graft|flap|fx|fractures?|veins?|venous|arterial|revasc\w*|weakness|duplex|doppler|exam|run-?off|block|nerve)\b/i;
function particleSurname(text: string, words: Word[], j: number, picked: Word[]): boolean {
  const [x, next, last] = [words[j], words[j + 1], picked.at(-1)];
  if (!last || !PARTICLE_SURNAME.test(x.w) || !givenNames.has(plain(last.w))) return false;
  if (LOWER.test(x.w) !== LOWER.test(last.w) || inCaps(x.w) !== inCaps(last.w)) return false;
  // In lower case or capitals "la" and "di" are short forms, and "van" is a word.
  if (!/^\p{Lu}\p{Ll}/u.test(x.w) && !/^(?:le|du|das)$/i.test(x.w)) return false;
  const joined = next && /^\s+$/.test(text.slice(x.end, next.start));
  return !(joined && /name|maybe|particle/.test(next.kind)) && !inPhrase(words, j) && !LEG.test(text.slice(x.end));
}

/** A first name that is also a word Gas knows ("Pia Larson", "Rod Franklin", "LARSON, PIA"): only beside a surname. */
function givenHere(text: string, words: Word[], j: number, picked: Word[], comma: boolean): boolean {
  const x = words[j];
  const w = plain(x.w);
  const how = givenWords.get(w) ?? (givenNames.has(w) && x.kind === "known" ? "shown" : undefined);
  // "MAC" in capitals is the anesthetic, and "URS" ureteroscopy.
  if (/^(?:mac|urs|fai|noe|lar|tuna)$/.test(w) && inCaps(x.w)) return false;
  // S-426: "Peg Quillen TKA", not "Quillen, Peg" nor "PEG".
  if (w === "peg" && (picked.length > 0 || inCaps(x.w))) return false;
  if (!how || x.kind === "name" || x.kind === "maybe" || inPhrase(words, j)) return false;
  if (picked.length) {
    return (
      comma &&
      picked.length === 1 &&
      (!LOWER.test(x.w) || picked[0].accent) &&
      inCaps(x.w) === inCaps(picked[0].w) &&
      !SURGERY.test(text.slice(x.end))
    );
  }
  // S-455: "Rod St. Clair" and "Kit de la Rosa" too.
  const n = words.findIndex((y, k) => k > j && y.kind !== "particle" && !(k === j + 1 && y.kind === "initial"));
  const next = words[n];
  // "Rod Cross TKA": both are words, so the case has to follow.
  const both =
    how === "any" && next?.kind === "surname" && (surnameWords.get(plain(next.w)) === "any" || besideOwnCase(text, words, n)) && (startsCase(text.slice(next.end)) || !/[\p{L}\d]/u.test(text.slice(next.end)));
  return (
    !!next &&
    (next.kind === "name" || next.kind === "maybe" || both) &&
    /^[\s.\p{L}]+$/u.test(text.slice(x.end, next.start)) &&
    !inPhrase(words, n) &&
    LOWER.test(x.w) === LOWER.test(next.w) &&
    (x.w.length > 2 || !inCaps(x.w) || inCaps(next.w)) &&
    (how === "any" || !LOWER.test(x.w))
  );
}

/** S-455: operations whose surname is a person's only after a listed first name, or before one and a comma, and beside
 * another case ("Faith Whipple TKA", "WHIPPLE, FAITH TKA"); "62F Faith Whipple GETA" is Faith and her operation. */
const NAMED_OPERATION = /^(?:whipple|nissen|bentall|heller|kocher|fontan|kasai|ladd|mustard|nuss|swenson|duhamel|ravitch|keller|behçet|möbius|waldenström|schönlein|hürthle|sézary|sjögren)$/;
function besideAnotherCase(text: string, words: Word[], j: number): boolean {
  const rest = text.slice(0, words[j].start) + " | " + text.slice(words[j].end);
  const own = setupWords().ids.get(plain(words[j].w));
  const ids = procedureIn(rest)?.setupIds.filter((id) => !STEP.has(id)) ?? [];
  return ids.length ? !ids.some((id) => own?.has(id)) : words.some((x, i) => i !== j && isCase(plain(x.w)) && !NAMED_OPERATION.test(plain(x.w)));
}
/** S-455: what may stand between two words of one name: spaces, and up to two middle initials ("John A. Stone"). A bare L
 * or R is a side. */
const NAME_GAP = /^\s+(?:(?:[A-KM-QS-Z]|[A-Z]\.|[a-km-qs-z]\.?|[Ss][Tt])\s+|[Ss][Tt]\.\s*){0,2}$/;

/** S-455: operations written alone before their anesthetic ("Colon, MAC", "Caldwell-Luc, MAC"). "Burns, MAC" is a patient. */
const ALONE = /^(?:hashimoto|block|colon|lothrop|orringer|rives|root|strasberg|child|drain|fish|hook|daily|hammer|holder|post|point|bone)$/;
const aloneBeforeMac = (w: string) =>
  isOperation(w) || NAMED_OPERATION.test(plain(w)) || ALONE.test(plain(w)) || (w.includes("-") && setupWords().pairs.has(pair(...(plain(w).split("-") as [string, string]))));

/** "STONE, JANE" or "Neil Stone": a surname that is also an ordinary word, beside a first name. */
function surnameHere(text: string, words: Word[], j: number, picked: Word[]): boolean {
  const [x, next, last] = [words[j], words[j + 1], picked.at(-1)];
  const after = text.slice(x.end);
  if (last) {
    // S-455: right before the age, or alone on a line, "Jiří Drain" is a person too.
    const given = givenNames.has(plain(last.w));
    const alone = !/[\p{L}\d]/u.test(text.slice(0, picked[0].start) + after);
    const person = ((foreign(last.w) && last.kind === "name") || given) && (alone || new RegExp(`^[\\s,]*(?:${AGE.source})`, "i").test(after));
    if (person) return /^\s+(?:(?:\p{L}\.?|[Ss][Tt])\s+|[Ss][Tt]\.\s*){0,2}$/u.test(text.slice(last.end, x.start));
    if (PARTICLE_SURNAME.test(x.w)) return false;
    const ordinary = surnameWords.get(plain(x.w)) === "any";
    // "Jane GU TURBT" and "Jane No allergies" name a service and a history.
    if (x.w.length < 5 && inCaps(x.w) !== inCaps(last.w)) return false;
    // "Osborne STAR" and "David Ross Hartmann" are a whole name and an operation.
    if (!given && inCaps(x.w) && x.w.length < 5 && caseForms.has(plain(x.w))) return false;
    if (picked.length > 1 && givenNames.has(plain(picked[0].w)) && ALSO_A_NAME.has(plain(last.w)) && (isOperation(x.w) || isCase(plain(x.w)))) return false;
    // "OKONKWO PENG" is a surname and a nerve block, "MARA PENG" a name.
    if (!given && inCaps(x.w) && /^(?:pak|peng)$/i.test(x.w)) return false;
    if (/^no$/i.test(x.w) && !/^\s*(?:$|[,;.|)])/.test(after) && !startsCase(after)) return false;
    // In lower case nothing tells "jane stone ureteroscopy" from "jane head ct", so there the word must end its part.
    const shown = LOWER.test(x.w)
      ? given && (ordinary || /^\s*(?:$|[,;.|)])/.test(after) || besideOwnCase(text, words, j))
      : given || ordinary || besideOwnCase(text, words, j);
    if (!given && RARE_SURNAME.test(plain(x.w)) && namesTheCase(text, words, j, true)) return false;
    return shown && NAME_GAP.test(text.slice(last.end, x.start)) && !SURGERY.test(after);
  }
  return (
    !LOWER.test(x.w) &&
    !!next &&
    // S-455: "Hartmann, MAC" is an operation and its anesthetic; "STONE, MAC TKA" names another case, and "Buckley, MAC" a
    // patient.
    !(aloneBeforeMac(x.w) && /^(?:MAC|Mac|URS|FAI|NOE|LAR|TUNA)$/.test(next.w) && !(/^mac$/i.test(next.w) && besideAnotherCase(text, words, j))) &&
    !LOWER.test(next.w) &&
    (next.kind === "name" || givenNames.has(plain(next.w)) || givenWords.has(plain(next.w))) &&
    /^\s*,\s*$/.test(text.slice(x.end, next.start)) &&
    !inPhrase(words, j + 1) &&
    !caseThenName(text, words, j)
  );
}

/** True when a word in capitals is a short form beside a name and not a part of it, whatever the lists know: after a
 * title-case surname ("Okonkwo LAR"), after "LAST, FIRST" ("OKONKWO, JOHN LAR") and before a title-case full name
 * ("EVD Jane Okonkwo"). A listed first name keeps the word after it ("Jane DOE"), and seven letters are a surname. */
function capsEndRun(words: Word[], j: number, picked: Word[], comma: boolean, whole: boolean): boolean {
  const x = words[j];
  const isGiven = (a: Word) => givenNames.has(plain(a.w));
  // S-455: after a pointed initial a word in capitals is a surname ("Máire V. USMAN").
  if (!inCaps(x.w) || x.accent || (picked.length && /^\p{Lu}\.$/u.test(words[j - 1].w))) return false;
  if (!picked.length) {
    const [a, b] = [words[j + 1], words[j + 2]];
    const title = (y?: Word) => !!y && TITLE.test(y.w) && /^(?:name|maybe)$/.test(y.kind);
    return x.w.length < 7 && !isGiven(x) && a?.start === x.end + 1 && title(a) && title(b);
  }
  if (inCaps(picked[0].w)) return whole && comma && x.w.length < 7 && !isGiven(x);
  // S-455: "José GARCIA LOPEZ" is one name: after a word in capitals, a longer one is no short form.
  if (picked.length > 1) return x.w.length < 7 && !(inCaps(picked.at(-1)!.w) && (x.w.length > 3 || isGiven(x)));
  return x.w.length < 7 && !isGiven(picked[0]) && !(foreign(picked[0].w) && x.w.length > 3) && !(comma && x.kind === "name" && isGiven(x));
}

/** S-455: short forms of a schedule. Before one, a surname in four capitals or one that is also a word is the
 * patient's ("62M GRAY Incarc hernia", "31F York Rpt C/S"). */
const SCHEDULED = /^[\s,]+(?:rpt|sched|emerg|elec|urg|incarc|recur|hdwr|hware|abd)(?!\p{L})/iu;

/** What ends a part of a line: a mark, or who the case is with. */
const ENDS_PART = /^\s*(?:$|[|;,])|^\s+(?:with|w\/|[/–—-])\s/i;
/** The operation, and no more than its anesthetic or its body part after it: "tka", "tka GETA", "orif ankle", not "thyroidectomy goiter". */
function afterCase(text: string): boolean {
  const { text: operation } = procedureIn(text) ?? {};
  if (!operation) return isCase(plain(/(\p{L}[\p{L}'’&-]*)\s*$/u.exec(text)?.[1] ?? ""));
  const rest = text.slice(text.toLowerCase().lastIndexOf(operation.toLowerCase()) + operation.length);
  return !rest.trim() || (/^\s+\S+\s*$/.test(rest) && (ANESTHETIC.test(rest) || isProcedureWord(rest.trim()) || isClinical(rest.trim())));
}

/** The run of name words that starts at word `i`, or null. `placed`: right after the age or "for", or opening the line,
 * where one lower-case word may be a name by its shape. */
function runFrom(text: string, words: Word[], i: number, placed: boolean): { from: number; to: number; count: number; upper: boolean; sure: boolean; plainNames: boolean; led: boolean; scheduled: boolean } | null {
  let to = i;
  let comma = false;
  const picked: Word[] = [];
  const lower = (x: Word) => LOWER.test(x.w);
  const isGiven = (x: Word) => givenNames.has(plain(x.w));
  let scheduled = false;
  // The number of words taken after the comma: one makes "LAST, FIRST" a whole name.
  let afterComma = 0;
  // A pointed initial opens the run ("J. Burns").
  let initialled = false;
  for (let j = i; j < words.length && picked.length < 5; j++) {
    const x = words[j];
    if (j > i) {
      const gap = text.slice(words[j - 1].end, x.start);
      if (gap.includes(",") && !comma && /^\s*,\s*$/.test(gap)) comma = true;
      else if (!/^[\s"“”(]+$/.test(gap) && !(gap === "" && SAINTS.test(words[j - 1].w))) break;
    }
    const first = picked[0];
    const whole = afterComma > 0 || (picked.length > 1 && isGiven(first));
    if (/^(?:name|maybe|surname)$/.test(x.kind) && capsEndRun(words, j, picked, comma, whole)) {
      if (!first) return null;
      break;
    }
    if (givenHere(text, words, j, picked, comma) || particleSurname(text, words, j, picked)) {
      picked.push(x);
      to = j + 1;
      if (picked.length > 1) break;
      continue;
    }
    // S-455: "priya j rosenthal".
    if (/^[a-z]\.?$/.test(x.w) && (!/[lr]/.test(x.w) || /name|particle/.test(words[j + 1]?.kind)) && picked.length === 1 && lower(first) && !caseLetter(text, x, words[j + 1]) && /^(?:name|maybe|surname|particle)$/.test(words[j + 1]?.kind)) continue;
    if (x.kind === "known") {
      // "Quillen III", but not "Okonkwo IV sedation".
      if (picked.length && SUFFIX.test(x.w) && !/^(?:\/|\s+(?:sedation|access|start|line|contrast|iron|fluids?|antibiotics?)\b)/i.test(text.slice(x.end)))
        to = j + 1;
      break;
    }
    if (x.kind === "initial") {
      // "L" and "R" are sides, and the C of "C section" is no initial.
      if (caseLetter(text, x, words[j + 1])) break;
      const pointed = x.w.endsWith(".") || text[x.end] === ".";
      // S-455: "T. Del Rio" and "J VAN DER BERG" too.
      const last = words.findIndex((y, k) => k > j && y.kind !== "particle");
      const next = words[last];
      // "J. Burns" is a name; "J Burns" may be a joint.
      const kinds = pointed && !/[LR]/.test(x.w) ? /^(?:name|maybe|surname)$/ : /^(?:name|maybe)$/;
      const middle = next?.kind === "surname" && picked.length === 1 && surnameHere(text, words, last, picked);
      const named = next && (kinds.test(next.kind) || middle) && !lower(next) && /^[\s.]+$/.test(text.slice(x.end, words[j + 1].start) + text.slice(words[last - 1].end, next.start));
      initialled ||= !!named && pointed && (next.kind === "name" || !/[LR]/.test(x.w));
      // S-455: "Jane L Quillen": between a listed first name and a word no list knows, a side is an initial.
      const between = picked.length === 1 && (isGiven(first) || foreign(first.w)) && (next?.kind === "name" || middle || (first.accent && next?.kind === "maybe" && !/[\p{L}\d]/u.test(text.slice(next.end))));
      if (!pointed && ((/[LR]/.test(x.w) && !between) || !(named || (comma && picked.length === 1)))) break;
      if (!picked.length && !named) break;
      if (picked.length) to = j + 1;
      continue;
    }
    if (x.kind === "particle") continue;
    if (inPhrase(words, j)) break;
    // "OSBORNE HARTMAN'S": a surname has no possessive after another.
    if (first && (whole || !isGiven(first)) && /['’]s$/i.test(x.w)) break;
    // "Okonkwo David procedure": a patient and an operation.
    if (first && x.kind !== "name" && (whole || !isGiven(first)) && EPONYM_NOUN.test(text.slice(x.end))) break;
    // After a whole name such a word is the case ("OKONKWO, JANE STONE REMOVAL").
    const next = words[j + 1];
    const lastFirst = next?.kind === "name" && (isGiven(next) || next.accent) && surnameHere(text, words, j, []);
    // S-455: "Zorba T. Stone" too: a pointed initial makes the word after it a surname.
    const pointed = initialled && words[j - 1]?.kind === "initial";
    scheduled ||= !first && placed && (/^(?:name|maybe)$/.test(x.kind) || (!lower(x) && (surnameWords.get(plain(x.w)) === "any" || /^(?:stone|burns|fort|flood)$/.test(plain(x.w))))) && !isOperation(x.w) && SCHEDULED.test(text.slice(x.end));
    const surname = scheduled || (!first && initialled) || pointed || lastFirst || ((!!first || placed) && surnameHere(text, words, j, picked));
    // S-460: "Mary fowler 62F": also a common surname or one that is a word, right before the age.
    const smallSurname = picked.length === 1 && !comma && isGiven(first) && !lower(first) && lower(x) && (commonName(x.w) || WORD_NAMES.test(plain(x.w)) || (isSurnameToo(x.w) && surnameWords.get(plain(x.w)) !== "given")) && AGE_NEXT.test(text.slice(x.end));
    if (x.kind === "surname" && !smallSurname && (afterComma > 0 || !surname)) break;
    const beside =
      scheduled ||
      (picked.length > 0 && !whole) ||
      (/^(?:name|maybe|particle)$/.test(next?.kind) && !inPhrase(words, j + 1)) ||
      (next?.kind === "surname" && surnameHere(text, words, j + 1, [x]));
    // S-426: the name is found already, and no other operation is on the line: "Quillen Jones GETA" keeps Jones.
    if (picked.length === 1 && !comma && !initialled && (!isGiven(first) || SURNAME_FIRST.test(plain(first.w))) && (isGiven(first) ? AFTER_FIRST : AFTER_NAME).test(plain(x.w)) && !lower(x) && ASLEEP.test(text.slice(x.end)) && !besideAnotherCase(text, words, j)) break;
    if (x.kind === "maybe" && !SAINTS.test(words[j - 1]?.w ?? "") && namesTheCase(text, words, j, beside)) break;
    // S-460: "Priya kowalczyk", "priya Kowalczyk": a listed first name and a word no list knows are one person in any letters.
    if (first && lower(picked.at(-1)!) !== lower(x) && !(picked.length === 1 && !comma && isGiven(first) && !isKnown(first.w) && ((x.kind === "name" && unlisted(x.w) && x.w.length > 3) || smallSurname))) break;
    picked.push(x);
    if (comma) afterComma++;
    to = j + 1;
  }
  const [only] = picked;
  // S-455: "DEL RIO" and "St. Clair" are two words of one name.
  const led = words[i].kind === "particle";
  if (!only || (picked.length === 1 && !initialled && !scheduled && !/name|maybe/.test(only.kind))) return null;
  // One capitalised word before "procedure", or with a possessive, names an operation or a disease.
  if (picked.length === 1) {
    const given = only.kind === "name" && only.w.length > 3 && givenNames.has(plain(only.w));
    const shaped = given || NAME_SHAPE.test(only.w) || OPENS_NAME.test(words[i].w) || only.accent || unlisted(only.w);
    if (lower(only) && !scheduled && !((placed || led) && (only.kind === "name" || (SAINTS.test(words[i].w) && isGiven(only))) && shaped)) return null;
    // S-426: "62M DOE TKA": three or four capitals no list knows, where the operation comes next. ALI and IDA in capitals are
    // a limb's ischemia and an anemia.
    const beforeCase = placed && (LONE_SURNAME.test(plain(only.w)) || (unlisted(only.w) && !/^(?:ALI|IDA)$/.test(only.w) && opensOperation(text.slice(only.end))));
    if (inCaps(only.w) && only.w.length < 5 && !only.accent && !(placed && given) && !initialled && !scheduled && !led && !beforeCase) return null;
    const after = text.slice(only.end);
    if (/['’]s$/.test(only.w) || EPONYM_NOUN.test(after) || PLACE.test(after)) return null;
  } else if (!comma && picked.every((x) => inCaps(x.w) && x.w.length < 4 && !x.accent && !(placed && (givenNames.has(plain(picked[0].w)) || givenWords.get(plain(picked[0].w)) === "any")))) return null;
  // Four lower-case words the lists do not know are prose, not a name; one of them at least must be unknown.
  if (lower(only) && (picked.length > 3 || !(picked.some((x) => x.kind === "name") || (placed && (givenNames.has(plain(only.w)) || givenWords.get(plain(only.w)) === "any"))))) return null;
  // "maria example": a listed first name no other list knows, beside a word none knows.
  const plainNames =
    picked.length > 1 && picked.every((x) => /^(?:name|maybe)$/.test(x.kind)) && picked.some((x) => x.kind === "name");
  const sure = plainNames && picked.some((x) => x.kind === "name" && givenNames.has(plain(x.w)));
  return { from: words[i].start, to: words[to - 1].end, count: picked.length + Number(initialled || led), upper: !lower(only), sure, plainNames, led, scheduled };
}

/** "Example lap chole 67M", "Example L TKA 62M", "Example | EUA | 62F": a surname that opens a line, with the case
 * after it and the age later on. The whole rest of the line is read, not its first word. */
const PRODUCT = /^\s+(?:valve|mesh|graft|plate|nail|implant|prosthesis|cage|laser|balloon|filter|stent|catheter|system|robot)s?(?=\s*(?:$|[,;|(\d]))/i;
/** Separators, a side and an ASA class that may stand before the case. */
const BEFORE_CASE = /^(?:[\s|;:,.()–—-]|\/(?=\s)|(?:[LRB]|for|left|right|bilat\w*|asa\s*(?:[1-6]|iv|vi?|i{1,3})\s*e?)(?![\p{L}\d/&-]))+/iu;
/** Words of a sentence: "Discussed the TKA, 62F" opens with no name. */
const SENTENCE =
  /^(?:a|about|after|all|also|an|and|any|are|as|at|be|been|before|but|by|can|did|do|does|during|for|from|had|has|have|he|her|his|if|in|into|is|it|its|may|more|my|no|not|of|on|or|our|out|over|she|so|some|than|that|the|their|then|they|this|to|until|very|was|we|well|were|when|while|will|with|without)$/;
/** Of those, the ones a case is written with too ("crani for tumor"). */
const LINKS = /^(?:after|and|at|for|from|in|of|on|or|to|with|without)$/;
function opensCase(rest: string, accent: boolean): boolean {
  if (PRODUCT.test(rest) || (rest.search(AGE) < 1 && !accent)) return false;
  const body = rest.replace(AGE, " ").replace(BEFORE_CASE, "");
  if (/^\p{L}(?:\s?[&/+]\s?|\s+and\s+)\p{L}(?!\p{L})/u.test(body) || (/^\p{L}\s/u.test(body) && LETTER_CASE.test(body.slice(1)))) return true;
  const all: string[] = body.match(/\p{L}[\p{L}'’&-]*/gu) ?? [];
  const [next] = all;
  if (!next || SENTENCE.test(next)) return false;
  if (all[1] && setupWords().pairs.has(pair(plain(next), plain(all[1])))) return true;
  if (startsCase(` ${body}`) || procedureIn(body)?.setupIds.length) return true;
  // A case no setup lists: a short form in capitals, or words that Gas knows, none of them a sentence's.
  if (/^[DEX]$/i.test(next)) return /^\s*lap$/i.test(all[1] ?? "");
  return (known(next) || ALSO_A_NAME.has(plain(next))) && !NO_CASE.has(plain(next)) && (!LOWER.test(next) || !all.some((w) => SENTENCE.test(w) && !LINKS.test(w)));
}

/** S-769: an operation comes at once: "Smith TKA", "Quintanilla - lap chole", "Delacroix J nephrectomy". */
function opensOperation(rest: string): boolean {
  if (PRODUCT.test(rest)) return false;
  // Only what stands near, so a long text costs no more for each word.
  let body = rest.slice(0, 120).replace(/^,?\s+\p{L}\.?(?=\s)/u, "").replace(BEFORE_CASE, "").toLowerCase();
  // "SMITH IDDM TKA", "Moore OCD lap chole": up to four words of the history stand between.
  for (let n = 0; n < 5; n++) {
    const operation = procedureIn(body);
    if (operation?.setupIds.length && body.startsWith(operation.text.toLowerCase())) return true;
    const [word, w] = /^(\p{L}[\p{L}\d'’&-]*)[\s,;]+/u.exec(body) ?? [];
    if (!word || !signWords.has(w)) return false;
    body = body.slice(word.length);
  }
  return false;
}
/** S-771: what stands before a name as the age does: the ASA class, the weight, the sex as a word. */
const FACT = /(?<![\p{L}\d./-])(?:asa\s*(?:class\s*)?(?:[1-6]|iv|vi?|i{1,3})\s*e?|\d{1,3}(?:\.\d)?\s*(?:kgs?|kilos?|lbs?|pounds?)|male|female)(?![\p{L}\d/-])[\s,;:|–—-]*/giu;
/** S-771: a word that is nobody's in none of Gas's lists: not known, or known as a surname or a first name as well. */
const person = (w: string) => ALSO_A_NAME.has(plain(w)) || (!isKnown(w) && mayBeName(w) && (givenNames.has(plain(w)) || !/\p{L}{4}ed$/iu.test(w)));
/** S-771: after the ASA class or the weight these are the disease or the catheter, though each is a surname too. */
const NAMED_DISEASE =
  /^(?:addison|alport|angelman|barlow|bartter|becker|behcet|buerger|castleman|charcot|conn|crohn|cushing|down|dravet|duchenne|ebstein|ehlers|eisenmenger|fabry|fahr|friedreich|gaucher|gilbert|gitelman|goodpasture|graves|hashimoto|hodgkin|hunter|huntington|hurler|kabuki|kartagener|kawasaki|kennedy|lewy|lynch|marfan|mcardle|morquio|noonan|paget|parkinson|pompe|raynaud|rett|sheehan|sjogren|steinert|still|sturge|takayasu|tourette|turner|wegener|wilson|swan|hickman|shiley|argyle|walker|burns|stone|cross)$/;
/** "Parker tube", "Rose allergy", "Quillen 20 mg": the word before is a thing's, a disease's or a drug's. */
export const OF_A_THING =
  /^\s+(?:tubes?|drains?|blades?|catheters?|masks?|lines?|airways?|arm\s*boards?|lungs?|bod(?:y|ies)|frames?|tables?|\d(?:\.\d)?(?=\s*(?:$|[,;|]))|disease|syndrome|palsy|crisis|storm|lift|sling|bed|allerg\w*|intoleran\w*|\d+(?:\.\d+)?\s*(?:mg|mcg|g|ml|units?|meq|fr)\b)/i;
/** S-780: surnames so common that they are the person in any letters, where the line has its operation beside them: those of
 * COMMON_SURNAME and these, which name an operation only with a second word. */
const MORE_SURNAMES = /^(?:crawford|gupta|johnson|jones|lewis|ma|mason|pena|thompson|warren|washington|wells|williams|wilson|woods|wu|xu|yu)$/;
/** The same for words of every day, only with a capital: "lap chole Young", not "ASA 2, young". */
const WORD_NAMES =
  /^(?:bird|bishop|black|bond|brown|burns|cash|church|cross|day|flowers|fox|french|gay|good|gray|green|hill|ho|hope|hunt|king|lamb|land|le|li|little|long|love|marsh|may|moon|ng|noble|page|park|parks|pope|power|powers|price|ray|reader|rich|rose|sharp|sharpe|short|snow|spring|strong|summers|swan|sweet|van|vo|walker|ward|waters|way|west|white|wild|winter|winters|wise|wolf|wood|worth|young)$/;
/** One of the last two, by itself. */
export const commonName = (w: string) => MORE_SURNAMES.test(plain(w)) || COMMON_SURNAME.test(plain(w)) || (!LOWER.test(w) && WORD_NAMES.test(plain(w)));
/** S-769: robots and an adjective that open an operation: "Rosa TKA", "Long lap chole". */
const NOT_OPENER = /^(?:rosa|cori|mako|long)$/;
/** S-460: the age after "KIM - 62M TKA". */
const JOINED = /^ - (?=\d{1,3} ?(?:[MF]|y\/?o ?[MF]?)(?![\p{L}\d]))/iu;
/** The age and the sex at once after a word. */
const AGE_NEXT = /^\s+\d{1,3}\s*(?:[mf]|y\/?o|yrs?|years?|mos?|months?)(?!\p{L})/iu;
const JOINED_AGE = /^ - \d{1,3} ?(?:[MF]|y\/?o ?[MF]?)(?![\p{L}\d])/iu;
/** S-769, S-779: an initial that ends the name's part of the line: "Nguyen Y", "lindqvist m /". */
const LAST_INITIAL = /^,?\s+[b-z]\.?(?=\s*(?:$|[|;,\t]|\s[/–—-]\s))/iu;
/** The same before the age: "Osei A 85m". */
const INITIAL_THEN_AGE = /^,?\s+[a-z]\.?(?=[\s,]+\d{1,3}\s*(?:[mf]|y\/?o|yrs?|years?|mo|months?)(?!\p{L}))/iu;
/** "PatientAge", a heading: two words Gas knows, not "McCoy". */
const twoWords = (w: string) => /\p{Ll}\p{Lu}/u.test(w) && w.split(/(?<=\p{Ll})(?=\p{Lu})/u).every(isKnown);
/** "Bad IBS", "HIGH RSI": of the disease, though a surname too. */
const HOW_BAD = /^(?:bad|full|hard|high|light|low|major|mild|minor|new|old|poor)$/;
const DISEASE_NEXT = /^\s+\p{Lu}{3,}(?!\p{L})/u;
/** An operation by itself too: "62M Warren GETA" keeps it, "31F Pena epidural" is the patient. */
const NAMED_CASE = /^(?:pena|ray|warren|wells|winter)$/;
const LABOR = /^\s+(?:labou?r|epidural|cse)\b/i;
const INITIAL_THEN_CASE = /^,?\s+[a-z]\.?(?=\s+\p{L}{2})/iu;
/** Marks that part a line. */
const MARK = /(?:[|;\t]|\s[/–—-]\s| {2})\s*$/;

/**
 * S-599: how far a pregnancy is, as a board writes it, with what may stand before it: "38w5d", "38 5/7", "38+5", "39wks",
 * "G2P1 38 wks 5 days", "EGA 39w0d". Only for the name beside it; a baby's "3w5d" has one there too.
 */
export const WEEKS_ALONG =
  /(?<![\w./+-])(?:(?:e?ga|at|@|iup|g\d+(?: ?p\d+)?)[\s:,]*)*(?:\d{1,2}(?:\.\d)? ?(?:w|wks?|weeks?)(?:[ ,]*(?:and )?\d ?(?:d|days?|\/7))?|[1-4]\d(?:[ -]| ?\+ ?)[0-6]\/7|[1-4]\d ?\+ ?[0-6])(?![\w/])/i;
const AGE =
  /(?<![\w./-])(?:\d{1,3}[\s-]*(?:(?:y\.o\.|y\/o|yoa?|yrs?|years?|y|mos?|months?|m\/o|wks?|weeks?|days?|d)(?:[MF]\b|(?![a-z]))(?:[\s-]*old\b)?|[|,]?\s*[MF]\b(?![&/]))|age\s*:?\s*\d{1,3}\b)|\[AGE>89\]/gi;
/** What may stand between the age and the name: separators, the sex, the ASA class and a side ("62M L Example TKA"). */
const AFTER_AGE =
  /^(?:[\s|,;:.()\[\]–—-]|(?:[MFLR](?!['’])|male|female|man|woman|boy|girl|baby(?:\s+of)?|bb|bg|newborn|neonate|infant|twin(?:\s*[ab12])?|pt|patient|named?|g\d+(?: ?p\d+)?)(?![\p{L}\d])|asa\s*(?:class\s*)?(?:[1-6]|iv|vi?|i{1,3})?\s*e?(?!\p{L}))*/iu;

/**
 * The names this pass finds in one line. `masked` is the line with rooms, times and labelled identifiers blanked, each
 * character still in its place. `inNote`: the line is one of several, so one capitalised word alone on it is a name too.
 */
export function laterNames(
  line: string,
  masked: string,
  staff: string[],
  inNote = false,
): Finding[] {
  // S-455: the rules around a word read plain letters, the word lists the word as typed.
  masked = plainLetters(masked);
  const words = wordsOf(masked, line, staff);
  if (!words.some((x) => /^(?:name|maybe|surname)$/.test(x.kind) || commonName(x.w) || isSurnameToo(x.w))) return [];
  const starts = new Set<number>();
  // The sex and the ASA class are never the first word of a name ("62 yo M Jane Example" keeps its M).
  const between: [number, number][] = [];
  // S-627: after a pregnancy's weeks too ("38w5d Ormond C/S").
  for (const m of [...masked.matchAll(AGE), ...masked.matchAll(new RegExp(WEEKS_ALONG, "gi"))]) {
    const end = m.index + m[0].length;
    const start = end + AFTER_AGE.exec(masked.slice(end))![0].length;
    starts.add(start);
    between.push([m.index, start]);
  }
  const facts = new Set([...masked.matchAll(FACT)].map((m) => m.index + m[0].length));
  for (const m of masked.matchAll(/\b(?:for|baby(?:\s+(?:boy|girl|of))?|BB|BG)\s+/gi)) starts.add(m.index + m[0].length);
  const found: Finding[] = [];
  let done = 0;
  words.forEach((x, i) => {
    if (x.start < done || between.some(([a, b]) => x.start >= a && x.start < b)) return;
    const opens = !/[\p{L}\d]/u.test(masked.slice(0, x.start));
    const after = masked.slice(x.end);
    const cell = opens || MARK.test(masked.slice(Math.max(0, x.start - 200), x.start));
    // S-780: also with no age, and "38F hip pinning tanaka", where the lists hold the operation and no setup does. A line that
    // the age opens is read from there ("52F lap chole GETA, Example"), and any line from the mark before.
    const [age] = between;
    const before = () => {
      const back = masked.slice(Math.max(0, x.start - 120, age && age[1] <= x.start ? age[1] : 0), x.start);
      const part = back.replace(/^.*(?:[|;,\t]|\s[/–—-]\s)/, "");
      // S-780: with no age on the line too: "TKA, Smith", "TKA / Smith / GETA".
      const whole = !age || (age[1] <= x.start && !/[\p{L}\d]/u.test(masked.slice(0, age[0])));
      // "Second IV in the left hand. Swan - RIJ" is prose: what is before the sentence is no case.
      const sentence = !age && /^(?:\S+\s+){5}/u.test(back.trimStart()) && /[.!?]\s+$/.test(back);
      return [part, whole && !sentence ? back.replace(/(?:[\s,;.|]|\s[/–—-](?=\s))+$/, " ") : ""].filter((t) => /\p{L}[\s,]*$/u.test(t));
    };
    const endsCase = () => ENDS_PART.test(after) && !/\([^)]*$/.test(masked.slice(Math.max(0, x.start - 120), x.start)) && before().some(afterCase);
    // S-460: "KIM - 62M TKA", as oneSpelling writes "KIM-62M-TKA": a surname, its age and its operation.
    const joinedName =
      opens && JOINED.test(after) && !x.staff && !isCaseWord(x.w) && !isClinical(x.w) &&
      (!known(x.w) || isSurnameToo(x.w) || ALSO_A_NAME.has(plain(x.w)) || givenNames.has(plain(x.w))) &&
      !(isOperation(x.w) && !opensOperation(after.replace(JOINED_AGE, "")));
    // "GLASS IDDM TKA": before a disease in capitals and an operation a word is the patient, unless it is an operation or a drug.
    const beforeDisease =
      opens && !x.staff && !LOWER.test(x.w) && !HOW_BAD.test(plain(x.w)) && (mayBeSurname(x.w) || isSurnameToo(x.w)) && !isOperation(x.w) && !isCaseWord(x.w) &&
      DISEASE_NEXT.test(after) && diseaseWords.has(/\p{L}+/u.exec(after)![0].toLowerCase()) && opensOperation(after);
    // S-769, S-771, S-780: a common surname that Gas knows as a word, before the operation, after a fact or after the case.
    const common =
      commonName(x.w) && !x.staff && !inPhrase(words, i) && !OF_A_THING.test(after) && !SURGERY.test(after) && !EPONYM_NOUN.test(after) &&
      !LEG.test(after) && !NAMED_DISEASE.test(plain(words[i - 1]?.w ?? "")) &&
      ((facts.has(x.start) && !NAMED_DISEASE.test(plain(x.w)) && (ENDS_PART.test(after) || opensOperation(after))) ||
        // S-426: "62M johnson lap chole", "62M XU TKA", "31F Le epidural".
        (starts.has(x.start) &&
          // Read again, "[NAME] Jones GETA" keeps the operation.
          !/\[NAME\][\s,]*$/.test(line.slice(Math.max(0, x.start - 40), x.start)) &&
          (opensOperation(after) || (ANESTHETIC.test(after) && !LOWER.test(x.w) && !isOperation(x.w) && (!NAMED_CASE.test(plain(x.w)) || LABOR.test(after))))) ||
        (opens && !NOT_OPENER.test(plain(x.w)) && opensOperation(after)) ||
        endsCase());
    const next = words[i + 1];
    // The ending of "xiuying" looks clinical, so it is no unlisted word.
    const filled = cell && x.kind === "name" && x.w.length > 3 && !isClinical(x.w) && !!next && commonName(next.w) && !next.staff && /^\s+$/.test(masked.slice(x.end, next.start)) && /^\s*(?:$|[|;\t]|[/–—-]\s)/.test(masked.slice(next.end));
    if (filled) {
      done = next.end;
      found.push({ type: "NAME", text: line.slice(x.start, next.end), start: x.start, end: next.end });
      return;
    }
    // "JONES, MARCUS" goes whole, below.
    const more = () => (runFrom(masked, words, i, true)?.count ?? 0) > 1;
    if ((joinedName || ((common || beforeDisease) && !more())) && !STAFF_DUTY.test(masked.slice(0, x.start)) && !/\b(?:dr\.?|attending:?)\s+$/i.test(masked.slice(0, x.start))) {
      // The dash that oneSpelling wrote goes with it.
      // "62F lewis m TKA": the initial too.
      done = x.end + (joinedName ? 2 : starts.has(x.start) ? (INITIAL_THEN_CASE.exec(after)?.[0].length ?? 0) : 0);
      found.push({ type: "NAME", text: line.slice(x.start, done), start: x.start, end: done });
      return;
    }
    const fact = facts.has(x.start) && person(x.w) && !NAMED_DISEASE.test(plain(x.w)) && !OF_A_THING.test(after);
    const run = runFrom(masked, words, i, starts.has(x.start) || opens || fact || (cell && unlisted(x.w)) || (unlisted(x.w) && ENDS_PART.test(masked.slice(x.end))));
    if (!run) return;
    const alone =
      (inNote || run.count > 1) &&
      !/[\p{L}\d:]/u.test(masked.slice(0, run.from) + masked.slice(run.to));
    // Two unknown lower-case words in a row, right before the age, or opening the line before its case.
    const rest = masked.slice(run.to);
    const beforeAge = (run.plainNames || run.led || run.count > 1) && new RegExp(`^(?:${AGE.source})`, "i").test(rest.replace(/^[\s,/|-]+/, ""));
    const first = beforeAge || (opens && run.scheduled) || (opens && (run.upper || run.plainNames || run.count === 1) && opensCase(rest, hasAccent(line.slice(run.from, run.to))));
    // S-455: a word with an accent that no list knows, and "de la Cruz", are names wherever they stand.
    const accent = (run.plainNames || run.count === 1 || run.led) && /[^\x00-\x7f’]|^(?:de|del|van|von)\s/i.test(line.slice(run.from, run.to));
    // S-661: "71F tka ormond": on a line the age opens, a word no list knows that ends its part after a case.
    const last = () => run.count === 1 && unlisted(x.w) && !twoWords(x.w) && !AFTER_NAME.test(plain(x.w)) && ENDS_PART.test(rest) && before().some(afterCase);
    // S-769: "Smith TKA", "Nguyen Y": the surname opens the line, and its operation or one initial follows.
    const only = run.count === 1 && person(x.w) && !WHOLE_OPERATION.test(plain(x.w));
    const initial = only && cell && !inPhrase(words, i) && !takesLetter(x.w) ? (LAST_INITIAL.exec(masked.slice(run.to))?.[0].length ?? 0) : 0;
    const opener = only && opens && !NOT_OPENER.test(plain(x.w)) && opensOperation(rest);
    // S-780: "/ xiuying okafor /": two words that no list knows and that fill their cell; of "xiuying johnson" above, one.
    const pair = run.plainNames && run.count === 2 && cell && /^\s*(?:$|[|;\t]|[/–—-]\s)/.test(rest) && masked.slice(run.from, run.to).split(/[\s,]+/).some(unlisted);
    if (!starts.has(x.start) && !alone && !first && !run.sure && !accent && !(run.upper && run.count > 1) && !fact && !initial && !opener && !pair && !last()) return;
    // S-664: "Mason Likar leads", "Christian Weber disease", "break for Alice Kim".
    if ((run.count > 1 && NAMED_AFTER.test(rest)) || NOT_A_PATIENT.test(masked.slice(run.from, run.from + 40).replace(/[ \t-]+/g, " "))) return;
    if (STAFF_DUTY.test(masked.slice(0, run.from))) return;
    done = run.to;
    // "Dr. Ada Example" is staff; the older rules read titled names.
    if (/\b(?:dr\.?|attending:?)\s+$/i.test(masked.slice(0, run.from))) return;
    const to = run.to + (run.count === 1 ? ((LAST_INITIAL.exec(masked.slice(run.to)) ?? INITIAL_THEN_AGE.exec(masked.slice(run.to)))?.[0].length ?? 0) : 0);
    found.push({ type: "NAME", text: line.slice(run.from, to), start: run.from, end: to });
  });
  return found;
}
