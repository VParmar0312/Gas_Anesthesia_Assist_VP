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
    "crcl glidescope mcgrath airtraq c-mac shirodkar " +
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
