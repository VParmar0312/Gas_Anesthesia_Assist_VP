/**
 * The words the generator draws from: one book for the open set, another for the held-out set. No operation, relative, name, duration
 * or hedge stands in both books; the plain anesthetics (GETA, spinal, MAC) and the ways to write an age do, as there is no other way
 * to write them. Everything is invented.
 */
export type Book = {
  /** Operations by who has them: [words, words a reader has to keep]. */
  adult: string[]; child: string[]; infant: string[]; mother: string[]; woman: string[];
  surnames: string[]; firsts: string[];
  /** {A} an adult age with sex, {W} a grown person's weight, {N} a first name. Beside a patient who is none of these. */
  other: string[]; otherAdultOnly: string[]; otherChildOnly: string[]; besideMother: string[];
  /** On a line of their own after the case, in a pasted note. */
  apart: string[]; apartAdult: string[];
  /** {Y} years, {C} small years. How long, or an age that is not the patient's. */
  long: string[]; longChild: string[]; kinIll: string[];
  /** Numbers of kg, g or lb that are nobody's weight. */
  load: string[]; loadInfant: string[]; loadAdult: string[];
  /** [words, what is given, lines]. */
  tech: [string, string[], string[]?][]; hedged: [string, string[], string[]?][];
  diagnosis: string[]; notStat: string[]; stat: string[]; asa: [string, number, boolean?][]; notAsa: string[];
  filler: string[]; spoken: string[];
};
const G = "General", S = "Spinal", E = "Epidural", C = "Combined spinal-epidural", M = "MAC / sedation", K = "Peripheral nerve block, single shot", A = "Arterial line", V = "Central venous catheter";

export const OPEN: Book = {
  adult: ["TKA", "lap chole", "ORIF ankle", "ex lap", "hip hemiarthroplasty", "CABG", "TURP", "EGD", "inguinal hernia repair", "AV fistula", "thyroidectomy", "L4-5 fusion", "rotator cuff tear", "colonoscopy"],
  child: ["T&A", "PE tubes", "dental rehab", "ORIF elbow", "orchiopexy", "strabismus repair", "lap appy", "adenoidectomy"],
  infant: ["pyloromyotomy", "TEF repair", "PDA ligation", "inguinal hernia repair", "cleft lip repair", "VP shunt"],
  mother: ["C/S", "repeat C/S", "D&E", "cerclage"], woman: ["hysterectomy", "BTL", "D&C"],
  surnames: ["Okonkwo", "Petrov", "Alvarez", "Hendricks", "Nakamura", "Lindqvist", "Farrow", "Whitlock", "Desai", "Moreau"], firsts: ["Ruth", "Linda", "Marcus", "Ilya", "Jane", "Omar"],
  other: ["mom {W}", "mom {A} {W}", "dad {W} at bedside", "nurse {N} {W}", "attending {W}", "med student {W}", "stepmom {A}, {W}", "sister {W} here", "CRNA {W}", "foster mom {W}"],
  otherAdultOnly: ["wife {W}", "husband {A} {W}", "son {A} at bedside", "wife {N}, {W}", "daughter, {W}, driving him"],
  otherChildOnly: ["father with MH {W}", "mom is {A}, {W}", "grandma {A} here", "mom pregnant, {W}"],
  besideMother: ["FOB {W}", "husband {W}", "her mom {W}", "doula {W}", "sister {A} {W}"],
  apart: ["mom here, she is {W}", "stepmom {A}\n{W}", "dad donating blood, he is {W}", "nurse weighs {W}"], apartAdult: ["wife here, she is {W}", "wife {A}\nshe is {W}", "brother {A}\n{W}", "nurse weighs {W}"],
  long: ["DM x {Y} yrs", "HTN for {Y} years", "smoker {Y}y", "ESRD on HD {C} yrs", "quit smoking {C} yrs ago", "back pain x {Y} yrs"], longChild: ["snoring x {C} yrs", "asthma for {C} years", "enuresis {C} yrs"],
  kinIll: ["father MI at {Y} yo", "FHx mother CAD {Y} yo", "brother died at {Y} yo", "sister with MH, {Y} yo"],
  load: ["IBW 60 kg", "ketamine 1 mg/kg", "cefazolin 2 g if >80 kg", "BG 95"], loadInfant: ["BW 2.1 kg", "born 1.9 kg", "twin B 2.4 kg"], loadAdult: ["lost 12 kg", "uterus 2 kg", "ovarian mass 9 kg", "usual wt 71 kg", "goal weight 65 kg"],
  tech: [["GETA", [G]], ["GA", [G]], ["GA LMA", [G]], ["spinal", [S]], ["MAC", [M]], ["GETA a-line", [G], [A]], ["GETA, a-line, CVL", [G], [A, V]], ["spinal + ACB", [S, K]], ["GA + interscalene block", [G, K]], ["CSE", [C]], ["epidural", [E]]],
  hedged: [["failed spinal, GETA", [G]], ["spinal attempted, GETA", [G]], ["converted to GETA from MAC", [G]], ["GETA, pt declined block", [G]], ["maybe spinal", []], ["spinal vs GETA", []], ["GA, possible a-line", [G], []], ["GETA, aline cancelled", [G], []], ["refused spinal, GETA", [G]], ["GA ? pop block", [G]], ["MAC, low threshold GETA", [M]], ["GETA, CVL in place", [G], []], ["spinal, GA backup", [S]], ["prior spinal, now GETA", [G]]],
  diagnosis: ["epidural hematoma evac", "spinal headache, blood patch", "epidural abscess washout", "spinal stenosis lami"], notStat: ["labs sent stat", "stat CXR done", "type and cross stat"], stat: ["stat", "emergent"],
  asa: [["asa 2", 2], ["ASA 3", 3], ["asa: 2", 2], ["ASA PS 3", 3], ["ASA III", 3], ["asa 4E", 4, true], ["ASA status 2", 2], ["asa class 3", 3]], notAsa: ["ASA 81 mg daily", "ASA held x 7 days"],
  filler: ["NPO since midnight", "2 PIVs", "NKDA", "K 4.2", "OSA on CPAP", "difficult IV", "GERD", "type and screen sent"],
  spoken: ["we have", "next up is", "this is", "so tomorrow I have"],
};

export const HELD: Book = {
  adult: ["THA", "lap sigmoid colectomy", "ORIF wrist", "open AAA repair", "femur IMN", "AVR", "cystoscopy", "ERCP", "ventral hernia repair", "carotid endarterectomy", "parathyroidectomy", "ACDF C5-6", "meniscus tear", "VATS wedge"],
  child: ["tonsillectomy", "myringotomy tubes", "dental extractions", "supracondylar pinning", "circumcision", "MRI brain", "appendectomy", "branchial cleft cyst excision"],
  infant: ["gastroschisis closure", "NEC ex lap", "duodenal atresia repair", "umbilical hernia repair", "cleft palate repair", "myelomeningocele closure"],
  mother: ["cesarean", "RLTCS", "perineal lac repair", "retained placenta"], woman: ["TLH", "tubal ligation", "hysteroscopy D&C"],
  surnames: ["Abernathy", "Kowalczyk", "Obasanjo", "Villanueva", "Thorsen", "Castellano", "Birch", "Haddad", "Yamaguchi", "Pruitt"], firsts: ["Greta", "Samuel", "Priya", "Tomas", "Helen", "Yusuf"],
  other: ["mother {W}", "mother {A} {W}", "father {W} in waiting room", "RN {N} {W}", "resident {W}", "scrub tech {W}", "stepdad {A}, {W}", "brother {W} present", "anesthesiologist {W}", "adoptive mom {W}"],
  otherAdultOnly: ["spouse {W}", "partner {A} {W}", "daughter {A} in room", "husband {N}, {W}", "son, {W}, visiting"],
  otherChildOnly: ["dad with asthma {W}", "mother is {A}, {W}", "grandpa {A} present", "mom postpartum, {W}"],
  besideMother: ["father of baby {W}", "partner {W}", "her mother {W}", "midwife {W}", "aunt {A} {W}"],
  apart: ["father here, he is {W}", "stepdad {A}\n{W}", "mother signed consent, she is {W}", "tech weighs {W}"], apartAdult: ["husband here, he is {W}", "partner {A}\nhe is {W}", "sister {A}\n{W}", "tech weighs {W}"],
  long: ["CKD x {Y} yrs", "COPD for {Y} years", "drinker {Y}y", "on warfarin {C} yrs", "sober {C} yrs", "knee pain x {Y} yrs"], longChild: ["mouth breathing x {C} yrs", "seizures for {C} years", "eczema {C} yrs"],
  kinIll: ["mother stroke at {Y} yo", "FHx father aneurysm {Y} yo", "sister died at {Y} yo", "brother with DVT, {Y} yo"],
  load: ["ideal 58 kg", "fentanyl 2 mcg/kg", "vanc 1.5 g if >90 kg", "BG 142"], loadInfant: ["birth weight 2.3 kg", "born at 1.7 kg", "twin A 2.2 kg"], loadAdult: ["gained 9 kg", "spleen 3 kg", "retroperitoneal mass 8 kg", "last year 74 kg", "target weight 68 kg"],
  tech: [["general", [G]], ["GETA", [G]], ["ETT", [G]], ["SAB", [S]], ["sedation", [M]], ["general, art line", [G], [A]], ["GETA, arterial line, central line", [G], [A, V]], ["spinal + femoral block", [S, K]], ["general + TAP block", [G, K]], ["combined spinal-epidural", [C]], ["labor epidural", [E]]],
  hedged: [["spinal failed x2, general", [G]], ["unable to place spinal, GETA", [G]], ["changed from sedation to general", [G]], ["general, no block per surgeon", [G]], ["possible epidural", []], ["GA or spinal", []], ["general, consider art line", [G], []], ["general, art line aborted", [G], []], ["did not want spinal, GETA", [G]], ["general ?TAP block", [G]], ["sedation, convert to general if needed", [M]], ["general, central line from ICU", [G], []], ["SAB, general as backup", [S]], ["last time spinal, today GETA", [G]]],
  diagnosis: ["epidural lipomatosis decompression", "spinal cord tumor resection", "epidural empyema drainage", "spinal epidural hematoma evacuation"], notStat: ["ABG stat pending", "EKG stat", "cultures sent stat"], stat: ["urgent stat", "emergency"],
  asa: [["ASA 2", 2], ["asa 3", 3], ["ASA=2", 2], ["ASA class III", 3], ["asa ii", 2], ["ASA 4E", 4, true], ["ASA physical status 3", 3], ["asa is 2", 2]], notAsa: ["aspirin 81 mg", "ASA stopped last week"],
  filler: ["last ate 2200", "20g x2", "PCN allergy", "Hgb 11.4", "uses albuterol", "anxious", "reflux", "consent signed"],
  spoken: ["I've got", "first case is", "there's", "okay so we're doing"],
};
