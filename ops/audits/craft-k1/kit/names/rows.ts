/** Writes sets/rows.json: every example of every row of the lane, what must stay, and lines like them (id ends in "~"). All names invented. */
import { writeFileSync } from "node:fs";
import type { Line } from "./types";
const SAVED = ["Lee", "Kim", "Walsh", "Okafor", "Nguyen"];
const TEST: Record<string, string> = {
  "S-771": "the name goes; ASA 2, GERD and 80 kg, MP2 stay",
  "S-769": "typed in a section it is not in the store or on the clipboard; Miller 2, Vitamin K, TAP - bilateral stay",
  "S-779": "the name in the cell goes; shoulder l stays",
  "S-780": "the name goes from label and notes; 45F thyroidectomy goiter keeps every word",
  "S-613": "each of the four as the row says; eval:deid 252/252",
  "S-426": "the names kept go, the words lost stay; measured before and after",
  "S-427": "the operation stays (so the case has a title); eval:deid unchanged or better",
  "S-460": "the name goes; no more than 1.0 more clinical word lost per 1,000",
  "S-817": "70 years and 6 years are read, and the relative is still removed",
  "S-777": "no attending, and the name is out of the label and both notes",
  "S-778": "the name goes from label, note, Siri and own note; Foley is 16 F and Surgery was 3 weeks ago stay",
  "S-783": "a second pass finds nothing (joins.ts: 0 of 6,000)",
  "S-776": "no attending, or he is asked; attending: Lee (OB) and 0730 Urology Dr. Walsh still give him",
  "S-781": "no attending, or he is asked",
  "S-784": "every word stays in the sheet and the own note; Dr. Lee Drew Hollis 45M still loses Drew Hollis",
  "S-770": "the room goes from the plan form, the case notes and the message; roc 50 or 7 mg and icu 2 days stay",
  "S-782": "each stays; with Henrik goes",
  "S-775": "Compazine, Zofran and Foley, Fiberoptic intubation stay whole; Cushing, Rod goes; ketamine 25 OR 50 keeps its end; an older ticked item loses the name (oldform.ts)",
  "S-709": "the 197 words are not on disk; here the 14 of the row and other everyday words stay",
  "S-711": "the first six come in or the card says why each is asked; OR 3 Pemberley is asked",
  "S-785": "Patient<tab>Procedure stays; the label holds ex lap",
};
const lines: Line[] = [];
const count = new Map<string, number>();
const T = (s: string) => (s.match(/[\p{L}\d][\p{L}\d'’&/.-]*/gu) ?? []).map((w) => w.replace(/[.-]+$/, ""));
function R(row: string, field: string, text: string, truth: Partial<Line> & { like?: boolean } = {}) {
  const n = (count.get(row) ?? 0) + 1; count.set(row, n);
  const { like, ...rest } = truth;
  lines.push({ id: `${row}.${n}${like ? "~" : ""}`, row, shape: "row", field, text, staff: [], test: TEST[row], ...rest });
}
/** All its words stay, in each reader. */
const stay = (row: string, text: string, o: Partial<Line> & { like?: boolean } = {}) => R(row, "words", text, { keep: T(text), ...o });
const like = true, A = "12 to <65 years", OLD = "≥65 years", KID = "3 to <12 years";
const SUR = ["Fennimore", "Tellez", "Abara", "Castellan", "Osei", "Brandt", "Smith", "Rao"];

// K1.2
R("S-771", "name", "ASA 2, Smith", { gone: ["Smith"], keep: ["ASA", "2"] }); R("S-771", "name", "80 kg, Smith", { gone: ["Smith"], keep: ["80", "kg"] });
R("S-771", "name", "male Smith", { gone: ["Smith"], keep: ["male"] }); R("S-771", "name", "62MAli TKA", { gone: ["Ali"], keep: ["TKA"], age: A });
stay("S-771", "ASA 2, GERD"); stay("S-771", "80 kg, MP2");
for (const s of SUR) { R("S-771", "name", `ASA 3, ${s}`, { like, gone: [s], keep: ["ASA", "3"] }); R("S-771", "name", `72 kg, ${s}`, { like, gone: [s], keep: ["72", "kg"] }); R("S-771", "name", `female ${s}`, { like, gone: [s], keep: ["female"] }); R("S-771", "name", `54F${s} lap chole`, { like, gone: [s], keep: ["lap", "chole"], age: A }); R("S-771", "name", `TKA, ASA 3, ${s}`, { like, gone: [s], keep: ["TKA", "ASA", "3"] }); }
for (const w of ["OSA", "Smoker", "Difficult airway", "Obese", "Reflux", "Latex allergy", "DM2", "Spinal", "Afebrile", "Dialysis"]) { stay("S-771", `ASA 3, ${w}`, { like }); stay("S-771", `72 kg, ${w}`, { like }); }
stay("S-771", "male, smoker", { like }); stay("S-771", "female pelvic surgery", { like });

R("S-769", "name", "Nguyen Y", { gone: ["Nguyen"] }); R("S-769", "name", "Quintanilla - lap chole", { gone: ["Quintanilla"], keep: ["lap", "chole"] }); R("S-769", "name", "Smith TKA", { gone: ["Smith"], keep: ["TKA"] });
stay("S-769", "Miller 2"); stay("S-769", "Vitamin K"); stay("S-769", "TAP - bilateral");
for (const s of SUR) { R("S-769", "name", `${s} J`, { like, gone: [s] }); R("S-769", "name", `${s} - ex lap`, { like, gone: [s], keep: ["ex", "lap"] }); R("S-769", "name", `${s} TURP`, { like, gone: [s], keep: ["TURP"] }); }
for (const w of ["Hepatitis B", "Factor V", "Swan - RIJ", "Protein C", "Mallampati 3", "Bougie - first pass", "Precedex - low dose", "Mac 3", "Spinal - L3/4", "Ross procedure", "Whipple - open", "Foley TKA", "Type A", "Influenza A"]) stay("S-769", w, { like });

R("S-779", "name", "33F / lindqvist m / ORIF ankle", { gone: ["lindqvist"], keep: ["ORIF", "ankle"], label: ["ORIF", "ankle"], age: A });
R("S-779", "name", "0800 | TKA | GETA | Hollis J | Walsh", { staff: SAVED, gone: ["Hollis"], keep: ["TKA", "GETA", "Walsh"], label: ["TKA"], att: "Walsh" });
stay("S-779", "33F / shoulder l / GETA", { label: ["shoulder"], age: A });
for (const s of ["tellez", "abara", "castellan", "Osei", "Brandt", "Fennimore"]) { R("S-779", "name", `61M / ${s} r / lap appy`, { like, gone: [s], keep: ["lap", "appy"], label: ["lap", "appy"], age: A }); R("S-779", "name", `0915 | CABG | GETA | ${s[0].toUpperCase()}${s.slice(1)} P | Walsh`, { like, staff: SAVED, gone: [s], keep: ["CABG", "GETA", "Walsh"], label: ["CABG"], att: "Walsh" }); }
for (const w of ["hip r", "knee l", "carotid r", "inguinal hernia l", "breast bx r"]) stay("S-779", `61M / ${w} / GETA`, { like, label: [w.split(" ")[0]], age: A });

R("S-780", "name", "38F hip pinning tanaka", { gone: ["tanaka"], keep: ["hip", "pinning"], label: ["hip", "pinning"], age: A });
for (const staff of [SAVED, ["Kim"]]) R("S-780", "name", "1300 / xiuying okafor / tka / geta / dr. kim", { staff, gone: ["xiuying", "okafor"], keep: ["tka", "geta", "kim"], label: ["tka"], att: "Kim" });
stay("S-780", "45F thyroidectomy goiter", { label: ["thyroidectomy", "goiter"], age: A });
for (const s of ["tellez", "abara", "castellan", "brandt", "fennimore", "yamada"]) { R("S-780", "name", `45F lap chole ${s}`, { like, gone: [s], keep: ["lap", "chole"], label: ["lap", "chole"], age: A }); R("S-780", "name", `0730 / jin ${s} / turp / spinal / dr. kim`, { like, staff: SAVED, gone: [s, "jin"], keep: ["turp", "spinal", "kim"], label: ["turp"], att: "Kim" }); R("S-780", "name", `ex lap ${s}`, { like, gone: [s], keep: ["ex", "lap"], label: ["ex", "lap"] }); }
for (const t of ["52M nephrectomy tumor", "38F hip pinning fracture", "45F lap chole cholecystitis", "61M craniotomy glioma", "29F thyroidectomy graves", "70M TURP hematuria", "33F hysteroscopy polyp", "58M ex lap obstruction"]) stay("S-780", t, { like, label: T(t).slice(1), age: /70M/.test(t) ? OLD : A });

R("S-613", "name", "Dr. Penaloza 555-123-4567", { staff: ["Joaquín Peñaloza"], keep: ["Dr", "Penaloza"], att: "Joaquín Peñaloza" });
R("S-613", "name", "MRN 1234567 Иван Петров", { gone: ["Иван", "Петров"] }); R("S-613", "name", "김민준 MRN 1234567", { gone: ["김민준"] }); R("S-613", "name", "555-123-4567 王小明", { gone: ["王小明"] });
R("S-613", "name", "MRN 1234567 M. Okafor", { staff: ["Ada M. Okafor"], gone: ["Okafor"] }); R("S-613", "name", "MRN 1234567 Ada M. Okafor", { staff: ["Ada M. Okafor"], keep: ["Ada", "Okafor"] });
R("S-613", "words", "555-123-4567 Cook Pt 66M", { gone: ["Cook"], again: true, age: OLD });
R("S-613", "words", "555-123-4567 Baker Pt 71F TKA", { like, gone: ["Baker"], keep: ["TKA"], again: true, age: OLD });
R("S-613", "name", "Dr. Nunez 555-123-4567", { like, staff: ["Inés Núñez"], keep: ["Dr", "Nunez"], att: "Inés Núñez" });

for (const s of ["Jones", "Lewis", "Hill", "Ward", "Graves", "Austin"]) R("S-426", "name", `62M ${s} GETA`, { gone: [s], keep: ["GETA"], age: A });
for (const s of ["Hand", "Foot", "Post", "Pace", "Block", "Case", "Field"]) R("S-426", "name", `62F Jane ${s} TKA`, { gone: ["Jane", s], keep: ["TKA"], label: ["TKA"], age: A });
R("S-426", "name", "62F Peg Quillen TKA", { gone: ["Peg", "Quillen"], keep: ["TKA"], age: A }); R("S-426", "name", "62M Rod Stone TKA", { gone: ["Rod", "Stone"], keep: ["TKA"], age: A });
for (const s of ["DOE", "VOSS", "OSEI", "RAO"]) R("S-426", "name", `62M ${s} TKA`, { gone: [s], keep: ["TKA"], label: ["TKA"], age: A });
R("S-426", "name", "62M example lap chole", { gone: ["example"], keep: ["lap", "chole"], age: A }); R("S-426", "name", "62M marsh lap chole", { gone: ["marsh"], keep: ["lap", "chole"], age: A });
for (const w of ["Colon", "Block", "Hartmann", "Stone", "Burns"]) R("S-426", "words", `62F Taylor ${w} GETA`, { gone: ["Taylor"], keep: [w, "GETA"], age: A });
R("S-426", "words", "62M Jane Quillen Head CT", { gone: ["Jane", "Quillen"], keep: ["Head", "CT"], age: A }); R("S-426", "words", "62M Neil Quillen Pace Maker", { gone: ["Neil", "Quillen"], keep: ["Pace", "Maker"], age: A });
R("S-426", "words", "Quillen Mri 62M", { gone: ["Quillen"], keep: ["Mri"], age: A });
for (const w of ["Jones", "Hill", "Lewis", "Ray", "Cam"]) R("S-426", "words", `62M Quillen ${w} GETA`, { gone: ["Quillen"], keep: [w, "GETA"], age: A });

R("S-427", "words", "Smith Sigmoid 62M", { gone: ["Smith"], keep: ["Sigmoid"], label: ["Sigmoid"], age: A }); R("S-427", "words", "Bronch 62M GETA", { keep: ["Bronch", "GETA"], label: ["Bronch"], age: A }); R("S-427", "words", "Osborne, Ex Lap", { gone: ["Osborne"], keep: ["Ex", "Lap"], label: ["Ex", "Lap"] });
for (const [s, p] of [["Tellez", "Lap Chole"], ["Brandt", "Hip Pinning"], ["Fennimore", "Colectomy"], ["Osei", "Carotid"], ["Castellan", "Thyroid"], ["Rao", "Cysto"]]) { R("S-427", "words", `${s} ${p} 58F`, { like, gone: [s], keep: T(p), label: T(p), age: A }); R("S-427", "words", `${p} 58F GETA`, { like, keep: [...T(p), "GETA"], label: T(p), age: A }); R("S-427", "words", `${s}, ${p}`, { like, gone: [s], keep: T(p), label: T(p) }); }

R("S-460", "name", "Priya kowalczyk 45F TKA", { gone: ["Priya", "kowalczyk"], keep: ["TKA"], age: A }); R("S-460", "name", "owen J Tellez 45M TKA", { gone: ["owen", "Tellez"], keep: ["TKA"], age: A }); R("S-460", "name", "L THA for marsh", { gone: ["marsh"], keep: ["THA"], label: ["THA"] });
R("S-460", "name", "FENN-62M-TKA", { gone: ["FENN"], keep: ["TKA"], label: ["TKA"], age: A }); R("S-460", "name", "62M STONE INCARC HERNIA", { gone: ["STONE"], keep: ["INCARC", "HERNIA"], label: ["HERNIA"], age: A }); R("S-460", "name", "62M STONE Rpt C/S", { gone: ["STONE"], keep: ["Rpt", "C/S"], age: A }); R("S-460", "name", "62M STONE Abd washout", { gone: ["STONE"], keep: ["Abd", "washout"], age: A });
R("S-460", "name", "OR 10 0730 45 yo M Smith", { gone: ["Smith"], age: A }); R("S-460", "attending", "TKA 45F attending de la Peña", { staff: ["de la Peña"], keep: ["TKA"], att: "de la Peña", age: A }); R("S-460", "attending", "TKA 45F attending van Dijk", { staff: ["van Dijk"], keep: ["TKA"], att: "van Dijk", age: A });
stay("S-460", "pt declined regional"); R("S-460", "words", "0730 | GETA RIJ CVL 41 F | CABG", { keep: ["GETA", "RIJ", "CVL", "CABG"], label: ["CABG"], age: A });
for (const [t, g] of [["45F TKA Priya kowalczyk", ["Priya", "kowalczyk"]], ["TKA 45F priya Kowalczyk", ["priya", "Kowalczyk"]], ["owen J Tellez, TKA", ["owen", "Tellez"]], ["TKA for owen J Tellez", ["owen", "Tellez"]], ["R TKA for tellez", ["tellez"]], ["L THA for abara", ["abara"]], ["TELLEZ-71F-CABG", ["TELLEZ"]], ["Tellez-45F-lap chole", ["Tellez"]], ["71F BANKS INCARC HERNIA", ["BANKS"]], ["OR 4 0915 58 yo F Tellez", ["Tellez"]], ["Rm 2 1300 33 yo M Osei TKA", ["Osei"]]] as const) R("S-460", "name", t, { like, gone: [...g], keep: T(t).filter((w) => /^(?:TKA|THA|CABG|lap|chole|HERNIA)$/.test(w)) });
R("S-460", "attending", "TKA 45F Dr. O’Rourke", { staff: ["O'Rourke"], keep: ["TKA"], att: "O'Rourke", age: A });

R("S-817", "age", "TKA 70yo, stepson 40M", { keep: ["TKA"], label: ["TKA"], age: OLD }); R("S-817", "age", "T&A 6yo, stepmom 44F 89 kg", { keep: ["T&A"], label: ["T&A"], age: KID });
for (const k of ["stepdaughter 38F", "aunt 60F", "nephew 30M", "grandson 22M", "son 40M"]) R("S-817", "age", `TKA 70yo, ${k}`, { like, keep: ["TKA"], label: ["TKA"], age: OLD });
R("S-817", "age", "TKA 70yo, stepson Darnell 40M", { like, gone: ["Darnell"], keep: ["TKA"], age: OLD });

// K1.3
for (const [t, g, keep, age] of [["Kim is a pleasant 34M", "Kim", ["pleasant"], A], ["Kim: 34M for ex lap", "Kim", ["ex", "lap"], A], ["Lee seen by cardiology, 66M CABG", "Lee", ["seen", "by", "cardiology", "CABG"], OLD], ["Baby boy Kim 5 day old Norwood", "Kim", ["Norwood"], "<3 months"], ["Per PCP Lee 66M CABG", "Lee", ["PCP", "CABG"], OLD], ["Seen with Ross Marsh", "Marsh", ["Seen"], undefined]] as const)
  R("S-777", "attending", t, { staff: [...SAVED, "Marsh"], gone: [g], keep: [...keep], att: "", age });
for (const s of ["Walsh", "Okafor"]) for (const [t, keep] of [["# is a 34M for ex lap", ["ex", "lap"]], ["#: 58F for TKA", ["TKA"]], ["# seen by pulmonology, 58F lap chole", ["pulmonology", "lap", "chole"]], ["Baby girl # 5 day old TEF repair", ["TEF", "repair"]], ["Per PCP # 58F TKA", ["TKA"]]] as const) R("S-777", "attending", t.replace("#", s), { like, staff: SAVED, gone: [s], keep: [...keep], att: "" });

for (const [t, g, keep, age] of [["PRIYA is a 42 yo F", "PRIYA", [], A], ["Priya is 42 for lap chole", "Priya", ["lap", "chole"], undefined], ["Hollis is a pleasant 34M", "Hollis", ["pleasant"], A], ["Hollis is allergic to latex", "Hollis", ["allergic", "to", "latex"], undefined]] as const) R("S-778", "name", t, { gone: [g], keep: [...keep], age });
stay("S-778", "Foley is 16 F"); stay("S-778", "Surgery was 3 weeks ago");
for (const s of ["Tellez", "Darnell", "Abara", "Smith"]) for (const [t, keep] of [["# has a difficult airway", ["difficult", "airway"]], ["# is 58 for TKA", ["TKA"]], ["# was NPO at midnight", ["NPO", "midnight"]], ["# takes metoprolol", ["metoprolol"]]] as const) R("S-778", "name", t.replace("#", s), { like, gone: [s], keep: [...keep] });
for (const t of ["Propofol is in the room", "Bougie was used", "Airway is class 3", "Echo has EF 55", "Spinal was easy", "Hemoglobin is 9.2", "Neuro is intact", "Zofran was given", "Hickman is accessed", "Regional is declined", "Mask is easy"]) stay("S-778", t, { like });

// K1.4
const CASE = "60M ex lap GETA";
for (const s of ["OB", "Ortho", "Vascular", "Peds", "Trauma", "Pain", "Obstetrician", "CA-1", "Endoscopist"]) R("S-776", "attending", `${s}: Dr. Lee. ${CASE}`, { staff: SAVED, keep: ["ex", "lap", "GETA"], att: "", age: A });
R("S-776", "attending", `ENT Dr. Okafor. ${CASE}`, { staff: SAVED, keep: ["ex", "lap", "GETA"], att: "", age: A }); R("S-776", "attending", "OB: Dr. Lee", { staff: SAVED, att: "" });
R("S-776", "attending", `${CASE}, attending: Lee (OB)`, { staff: SAVED, keep: ["ex", "lap", "GETA"], att: "Lee", age: A }); R("S-776", "attending", `0730 Urology Dr. Walsh ${CASE}`, { staff: SAVED, keep: ["Urology", "ex", "lap"], att: "Walsh", age: A });
for (const s of ["Plastics", "Neurosurgery", "Thoracic", "CT surgery", "Urogyn", "Podiatry", "Transplant", "Intensivist", "Perfusionist", "Midwife", "MFM", "Heme/onc", "ID"]) R("S-776", "attending", `${s}: Dr. Walsh. ${CASE}`, { like, staff: SAVED, keep: ["ex", "lap", "GETA"], att: "", age: A });
for (const s of ["Ortho", "Vascular", "OB", "GI"]) R("S-776", "attending", `${s} Dr. Walsh. ${CASE}`, { like, staff: SAVED, keep: ["ex", "lap", "GETA"], att: "", age: A });
for (const s of ["Staff", "Anesthesia", "Anesthesiologist", "Att", "Attending", "Supervising"]) R("S-776", "attending", `${s}: Dr. Walsh. ${CASE}`, { like, staff: SAVED, keep: ["ex", "lap", "GETA"], att: "Walsh", age: A });

R("S-781", "attending", "60M ex lap GETA, father is Dr. Lee", { staff: SAVED, keep: ["ex", "lap", "GETA"], att: "", age: A }); R("S-781", "attending", "60M ex lap GETA, patient of Dr. Walsh", { staff: SAVED, keep: ["ex", "lap", "GETA"], att: "", age: A }); R("S-781", "attending", "patient of Dr. Walsh", { staff: SAVED, att: "" });
for (const p of ["wife is Dr. Lee", "her husband is Dr. Walsh", "son of Dr. Kim", "mother-in-law of Dr. Lee", "uncle is Dr. Walsh", "stepfather is Dr. Kim", "daughter, Dr. Lee, at bedside", "is a colleague of Dr. Walsh"]) R("S-781", "attending", `${CASE}, ${p}`, { like, staff: SAVED, keep: ["ex", "lap", "GETA"], att: "", age: A });

// K1.5
for (const t of ["Dr. Lee drew the anatomy", "Drain is 19 F Blake.", "stone, l", "Cards: Dr. Walsh cleared him", "Cards: Dr. Novak cleared him", "Cards: Dr. Lee"]) stay("S-784", t, { staff: SAVED, ...(t.includes("Novak") ? { keep: ["Cards", "cleared", "him"] } : {}) });
R("S-784", "name", "Dr. Lee Drew Hollis 45M", { staff: SAVED, gone: ["Drew", "Hollis"], keep: ["Lee"], age: A });
for (const t of ["Dr. Lee placed the line", "Dr. Kim ran the code", "Dr. Walsh blocked the femoral", "hernia, r", "Chest tube is 28 F.", "Pulm: Dr. Walsh cleared her", "Dr. Lee taught me the block", "Dr. Kim will be late"]) stay("S-784", t, { like, staff: SAVED });

for (const t of ["icu 4", "or 7", "Room: 12", "Endo 3", "5 West 12"]) { R("S-770", "room", t, { rooms: [t] }); R("S-770", "room", `lap chole ${t}`, { like, rooms: [t], keep: ["lap", "chole"] }); }
for (const t of ["pacu 6", "bed: 14", "rm: 3", "IR 2", "Cath 4", "4 North 22", "going to icu 4", "in or 7", "OR: 9", "nicu 11"]) R("S-770", "room", t, { like, rooms: [t.replace(/^(?:going to|in) /, "")] });
for (const t of ["roc 50 or 7 mg", "icu 2 days"]) stay("S-770", t);
for (const t of ["propofol 150 or 200 mg", "zofran 4 or 8", "20g or 18g iv", "icu 3 nights", "ett 7 or 7.5", "endo in 2015", "mac 3 or 4", "1 or 2 units prbc", "pacu 2 h", "icu stay 5 d", "phenylephrine 100 or 200 mcg"]) stay("S-770", t, { like });

for (const w of ["Sevo", "Roc", "Ketofol", "Plavix", "Nasal trumpet", "Arterial line"]) stay("S-782", `TIVA with ${w}`);
R("S-782", "name", "TIVA with Henrik", { gone: ["Henrik"], keep: ["TIVA"] });
for (const w of ["Des", "Iso", "Vec", "Sux", "Remi", "Precedex", "Eliquis", "Xarelto", "Coumadin", "Ozempic", "Glidescope", "Bair Hugger", "Oral airway", "Foley", "Swan", "Bite block", "Cell Saver", "Nitrous", "Exparel", "Tylenol", "Toradol", "Neo", "Levo", "Vaso", "Shoulder roll"]) stay("S-782", `GETA with ${w}`, { like });
for (const s of ["Darnell", "Xiomara", "Tellez", "Priya Abara"]) R("S-782", "name", `Consent with ${s}`, { like, gone: T(s), keep: ["Consent"] });

stay("S-775", "Compazine, Zofran"); stay("S-775", "Foley, Fiberoptic intubation"); R("S-775", "name", "Cushing, Rod", { gone: ["Cushing", "Rod"] }); stay("S-775", "ketamine 25 OR 50");
for (const t of ["Reglan, Decadron", "Pepcid, Bicitra", "Bougie, Glidescope", "Swan, Nasal intubation", "fentanyl 50 OR 100", "Versed 1 OR 2", "Emend, Scopolamine"]) stay("S-775", t, { like });
for (const [a, b] of [["Bell", "Grace"], ["Stone", "Rod"], ["Foley", "Art"], ["Cook", "Jack"]]) R("S-775", "name", `${a}, ${b}`, { like, gone: [a, b] });

for (const w of "afebrile aphasic delirious hoarse messy pancytopenic parkinsonian shortstay tricky vaper veneers contactlenses hearingaids squeezable".split(" ")) stay("S-709", `lap chole ${w} 45f`, { label: ["lap", "chole", w], age: A });
R("S-709", "words", "Lapchole Lee 45F GETA", { gone: ["Lee"], keep: ["Lapchole", "GETA"], label: ["Lapchole"], age: A }); stay("S-709", "Norwood 5 day old GETA", { label: ["Norwood"], age: "<3 months" }); stay("S-709", "long arm cast 6M", { label: ["long", "arm", "cast"], age: KID });
for (const w of "wheezy sleepy cachectic combative toothless blind deaf bearded obtunded wheelchair postictal jaundiced febrile tearful intoxicated homeless vegan ticklish lefthanded needlephobic".split(" ")) { stay("S-709", `lap chole ${w} 45f`, { like, label: ["lap", "chole", w], age: A }); stay("S-709", `lap chole ${w[0].toUpperCase()}${w.slice(1)} 45F`, { like, label: ["lap", "chole", w], age: A }); }

for (const [cell, t] of [["site", "Main OR Bulfinch"], ["site", "Main OR Mezzanine"], ["site", "OR Westchester"], ["site", "Main OR Phillips"], ["attending", "Okafor precepting Grace Lee"], ["attending", "BB King MD"]] as const) R("S-711", "import", t, { cell, whole: true });
R("S-711", "import", "OR 3 Pemberley", { cell: "site", asked: true });
for (const [cell, t] of [["site", "Main OR Annex"], ["site", "North Tower OR"], ["site", "Main OR Whitcombe"], ["site", "OR Eastbrook"], ["attending", "TJ Marsh MD"], ["attending", "Lee supervising Ada Kim"], ["attending", "Dr. AJ Brandt"]] as const) R("S-711", "import", t, { like, cell, whole: true });
for (const [cell, t] of [["site", "OR 5 Tellez"], ["site", "Rm 2 Darnell Abara"], ["attending", "pt Tellez 45F"]] as const) R("S-711", "import", t, { like, cell, asked: true });

stay("S-785", "Patient\tProcedure"); R("S-785", "words", "Patient\tProcedure\nTellez\tTKA", { like, gone: ["Tellez"], keep: ["Patient", "Procedure", "TKA"] });
stay("S-785", "Patient | Procedure | Attending", { like }); stay("S-785", "Time\tPatient\tProcedure\tAge", { like });
R("S-785", "words", "Dr. Walsh ex lap GA 71 y/o M", { staff: SAVED, keep: ["Walsh", "ex", "lap", "GA"], label: ["ex", "lap"], att: "Walsh", age: OLD });
R("S-785", "words", "Dr. Kim ex lap GETA 45F", { like, staff: SAVED, keep: ["Kim", "ex", "lap", "GETA"], label: ["ex", "lap"], att: "Kim", age: A });
for (const t of ["Hollis, John. Dr. Lee drew the anatomy", "555-123-4567 Cook Pt 66M"]) R("S-783", "name", t, { staff: SAVED, gone: [t.includes("Hollis") ? "Hollis" : "Cook"], again: true });
for (const l of lines) for (const k of ["gone", "rooms", "keep", "label"] as const) if (l[k]?.length === 0) delete l[k];
for (const l of lines) for (const k of ["age"] as const) if (l[k] === undefined) delete l[k];
writeFileSync(new URL("sets/rows.json", `file://${process.cwd()}/`), `[\n${lines.map((l) => JSON.stringify(l)).join(",\n")}\n]\n`);
console.log(lines.length, "lines", Object.fromEntries(count));
