/**
 * Shared by the board name rule (D-32b, content/acgme/board.ts) and the de-identifier's shape rules (D-32c,
 * utils/deidentify.ts): a word in this list or with one of these suffixes is clinical, not part of a name.
 */
const CLINICAL_SUFFIX =
  /(ectomy|otomy|ostomy|plasty|scopy|scope|pexy|rrhaphy|lysis|desis|tripsy|graphy|centesis|oscopy|ectomies|plasties|plication|[a-z]{3}(?:tion|sion))$/;
const CLINICAL = new Set(
  (
    "lap laparoscopic robotic robot open elective add-on addon urgent emergent emergency stat right left bilateral " +
    "bilat rt lt revision redo primary total partial diagnostic repair hernia fracture fx removal exploration " +
    "excision biopsy washout debridement reduction fixation replacement closure placement insertion exchange " +
    "drainage pinning release reconstruction resection amputation transplant graft bypass block spinal epidural " +
    "general ga mac cse lma ett sedation chole appy whipple carotid tumor mass cyst abscess wound case pt patient " +
    "for of with and the to in on hip knee shoulder ankle wrist hand foot spine neck back breast eye ear nose " +
    "throat chest abdomen abdominal bowel colon liver kidney bladder prostate thyroid brain heart lung uterus " +
    "ovary cervix inguinal umbilical ventral femoral tka tha orif turp turbt egd ercp cabg avr mvr vats tavr " +
    "pci cath ir eus cysto hyst d&c t&a i&d c-section cesarean labor cerclage tonsil adenoid ex-lap " +
    "fistula av burr hole port vac change repeat cataract fusion stent shunt catheter line pump implant device " +
    "generator lead scope nissen os od ou " +
    // E-03e: clinical words with an inner capital, now that inner capitals count in name words.
    "crcl glidescope mcgrath airtraq c-mac shirodkar bougie lapchole lapappy " +
    // L-18: abbreviations residents type in capitals, now that capital words can be names ("Ed" and "Or" left out).
    "asa osa cpap bipap bmi pacu icu rn crna npo dlt foi geta gett iv hx htn dm cad chf copd ckd esrd afib ef ekg " +
    "ecg cxr ct mri tee cvc prbc ffp ponv gerd nkda dnr " +
    // L-19c: an eponymous repair named at a sentence start ("Extracardiac Fontan has replaced"); "Glenn" and "Norwood"
    // are left out because they are also personal names.
    "fontan extracardiac intracardiac " +
    // W-03g: vital-sign abbreviations at a line start ("Tmax 101 F" read as a name).
    "tmax tcurrent spo2 etco2 map hr rr bp"
  ).split(" "),
);
export const isClinical = (w: string) => {
  const k = w.toLowerCase().replace(/\.$/, "");
  return CLINICAL.has(k) || CLINICAL_SUFFIX.test(k);
};

/** Greek and Latin parts of operations, body parts and diseases ("ventriculopleural", "omphalitis"), checked against
 * 4,000 surnames and first names (22 Dec 2026): none of them holds one. */
const ROOTS = new RegExp(
  "^(?:costo|ilio|ileo|atrio|recto|sacro)[a-z]{4}|(?:" +
    "amygdal|aneurysm|angio|aort|arteri|arthr|athero|axill|brachi|bronch|bursit|calcane|carcin|cardia|cardio|" +
    "cephal|cerebr|cervic|cholang|cholec|choled|chondr|chorio|circumcis|cochle|colect|colpo|costoc|cranio|" +
    "cricoid|cutane|cysti|cysto|dermat|dermoid|diaphragm|diverticul|duoden|dysplas|embol|enceph|endom|endosc|" +
    "enter[oi]|epidid|epiphys|epithel|esophag|fibro|fistul|fract|gangli|gastr|gingiv|glosso|gnath|gravid|haemo|" +
    "hemat|hemorr|hepat|hydra|hydro|hymen|hyper|hypo[cgkpst]|hyster|iatric|infarct|inguin|intestin|ischem|" +
    "ischi|jejun|kerat|laparo|laryn|ligament|lingual|lith[oi]t|lithia|lumb[oa][rs]|lymph|mammar|mammo|mandib|" +
    "marsup|mastoid|maxill|mediast|melanom|mening|menis|mesent|metast|metatars|mucos|myelo|myoma|myxo|necro|" +
    "neonat|nephr|neuro|obstruct|occip|ocular|olecran|oment|omphal|oophor|ophthal|orbito|osseo|osteo|otomy|" +
    "ovari|palatal|palato|pancrea|papill|parenchym|pariet|patell|pelvi|pericard|perine|periosteal|periton|" +
    "phalang|pharm|pharyn|phleb|phren|physis|plasty|pleur|pneumo|popliteal|proctec|proctit|proctoc|proctop|" +
    "proctos|prostat|prosthe|pseudo|pulmon|pyelo|rectal|recto|renal|retin|rhino|sacro|salping|sarcom|scapul|" +
    "scler|scoli|septal|septic|sigmoid|spheno|spinal|splanch|splen|spondyl|stenos|sterno|stomal|sympath|" +
    "syndesm|synov|syring|tarsal|tendin|tendo|testic|thalam|thorac|thromb|thymo|thyro|tonsil|trache|traumat|" +
    "trochan|tubercul|tympan|ulcerat|umbilic|ureter|urethr|urolog|uterin|vagin|valvar|valvul|varic|vascul|" +
    "ventric|vertebr|vesical|vesico|vesicul|vestib|vitre|vulv|zygom" +
    ")",
);
/** Endings of diseases and drugs that isClinical leaves out, because the older rules must not know them. Not every
 * "-emic" and "-penic": Demic, Jeremic and Stepenic are surnames. */
const MORE_SUFFIX =
  /(?:itis|osis|(?:cyto|tro|uko|steo|rco|pho)penic|phasic|phagic|phonic|^(?:an|ur|vir|tox|acid|isch|lip)emic|[a-z]{3}(?:an|ur|ch|c|x|ol|al|atr|er|id|th|uk|ot|ss|in|on|os)emic|febrile|[a-z]{4}(?:cele|gram|graft)|[a-z]{3}plasia|[a-z]{4}[^r]eal|[a-z]{4}ular|emia|uria|pathy|algia|plegia|megaly|ectasis|lithiasis|phobic|handed|ictal|stomy|tomy|scopic|ectomized|[a-z]{4}oma|olol|pril|sartan|statin|azole|cillin|mycin|floxacin|gliptin|gliflozin|glutide|parin|xaban|curium|caine|fentanil|zepam|zolam|[a-z]{3}mab|tinib|triptan|setron|dipine|ator)s?$/;
/** A word with the parts or the ending of a clinical one. Read by the later rules only (S-338 in content/acgme/laterNames.ts,
 * S-572 in utils/deidentify.ts). */
export const clinicalShape = (w: string) => MORE_SUFFIX.test(w) || (w.length > 5 && ROOTS.test(w));
