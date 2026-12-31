/** Writes sets/rows.json: the lines of each ledger row of the lane, and lines beside them that must stay as they are (stay). */
import { writeFileSync } from "node:fs";
import type { Item, Shape, Truth } from "./types";
const items: Item[] = [];
const put = (row: string, stay: boolean, shapes: Shape[], text: string, truth: Truth, more: Partial<Item> = {}) => {
  for (const shape of shapes) items.push({ id: `${row}.${items.filter((i) => i.row === row).length + 1}`, row, ...(stay ? { stay } : {}), shape, text, truth, ...more });
};
const T: Shape[] = ["typed"], N: Shape[] = ["note"], TN: Shape[] = ["typed", "note"], TB: Shape[] = ["typed", "board"], ALL: Shape[] = ["typed", "note", "board"];
const G = "General", S = "Spinal", E = "Epidural", M = "MAC / sedation", K = "Peripheral nerve block, single shot", A = "Arterial line", V = "Central venous catheter";
const B0 = "<3 months", B1 = "3 months to <3 years", B2 = "3 to <12 years", B3 = "12 to <65 years", B4 = "≥65 years";
const bad = (row: string, shapes: Shape[], text: string, truth: Truth, more?: Partial<Item>) => put(row, false, shapes, text, truth, more);
const stays = (row: string, shapes: Shape[], text: string, truth: Truth, more?: Partial<Item>) => put(row, true, shapes, text, truth, more);

// S-819: how long, or months written "m". Asked: the age or blank.
bad("S-819", ALL, "CABG 64M 95 kg, DM x 20 yrs", { months: 768, kg: 95, band: B3 });
bad("S-819", ALL, "T&A 8M, snoring x 4 yrs", { months: 96, band: B2 });
bad("S-819", ALL, "11m M hernia 9 kg", { months: 11, kg: 9, band: B1 });
bad("S-819", ALL, "3, F, 66, TKA", { months: 792, band: B4 });
bad("S-819", N, "Menarche at 12 yo", { months: null, band: null });
bad("S-819", N, "hysterectomy, menarche at 12 yo, G2P2", { months: null, band: null });
bad("S-819", TN, "TURP 71M 88 kg, HTN for 15 yrs", { months: 852, kg: 88 });
bad("S-819", TN, "lap chole 52F, smoker x 30 yrs", { months: 624, band: B3 });
bad("S-819", TN, "TKA 68F, on insulin 10 yrs", { months: 816, band: B4 });
bad("S-819", TN, "hernia repair 9m M 8 kg", { months: 9, kg: 8, band: B1 });
bad("S-819", N, "hysterectomy 44F\nMenarche at 12 yo", { months: 528, band: B3 });
stays("S-819", ALL, "TKA 70 yrs spinal", { months: 840, band: B4 });
stays("S-819", ALL, "T&A 8 yrs 26 kg", { months: 96, kg: 26, band: B2 });
stays("S-819", ALL, "TKA 64M 95 kg", { months: 768, kg: 95, band: B3 });
stays("S-819", TN, "72F TKA spinal, smoker 40 y", { band: B4 });

// S-820: a relative in a paragraph of their own.
bad("S-820", N, "6yo T&A\nstepmom 44F\n89 kg", { kg: null, months: 72 });
bad("S-820", N, "6yo T&A\n\nstepmom 44F\n\n89 kg", { kg: null, months: 72 });
bad("S-820", N, "6yo T&A\nmom here, she is 80 kg", { kg: null, months: 72 });
bad("S-820", N, "6yo T&A\ntwin next door 21 kg", { kg: null, months: 72 });
bad("S-820", N, "kidney transplant 12M\nmom donating, she is 65 kg", { kg: null, months: 144 });
bad("S-820", ["add"], "mom here, she is 80 kg", { kg: null, months: 72 }, { first: "6yo T&A" });
bad("S-820", ["add"], "twin next door 21 kg", { kg: null, months: 72 }, { first: "6yo T&A" });
bad("S-820", ["add"], "mom donating, she is 65 kg", { kg: null, months: 144 }, { first: "kidney transplant 12M" });
bad("S-820", N, "7yo hernia repair\ndad here, he is 95 kg", { kg: null, months: 84 });
stays("S-820", N, "6yo T&A\n21 kg", { kg: 21, months: 72 });
stays("S-820", N, "6yo T&A\nmom at bedside\nwt 21 kg", { kg: 21, months: 72 });
stays("S-820", N, "TKA 70F\nshe is 80 kg", { kg: 80, months: 840 });

// S-751: a decimal age.
bad("S-751", ALL, "T&A 2.5 yo, mom 28F 70 kg", { months: 30, band: B1, kg: null });
bad("S-751", ALL, "2.5 yo T&A 13 kg", { months: 30, band: B1, kg: 13 });
bad("S-751", ALL, "1.5 year old PE tubes 11 kg", { months: 18, band: B1, kg: 11 });
bad("S-751", ALL, "PE tubes 1.5yo M", { months: 18, band: B1 });
bad("S-751", TN, "hernia 3.5 y/o 15 kg", { months: 42, band: B2, kg: 15 });
bad("S-751", TN, "circ 4.5 mo 7 kg", { band: B1, kg: 7 });
stays("S-751", ALL, "T&A 5 yo 19 kg", { months: 60, band: B2, kg: 19 });
stays("S-751", TN, "T&A 5 yo, 4.5 cuffed tube", { months: 60, band: B2 });

// S-752, S-757: a relative's age at an illness.
bad("S-752", TN, "45M 88kg lap chole. father MI at 50 yo", { months: 540, kg: 88, band: B3 });
bad("S-752", TN, "45M 88kg lap chole. mother stroke at 70 yo", { months: 540, kg: 88, band: B3 });
bad("S-752", TN, "60F hip 70 kg, brother died at 41 yo of MI", { months: 720, kg: 70 });
bad("S-752", ["add"], "father MI at 50 yo", { months: 540, kg: 88 }, { first: "45M 88 kg lap chole" });
stays("S-752", TN, "45M 88kg lap chole. father had MI", { months: 540, kg: 88 });
bad("S-757", TN, "45M 88kg lap chole FHx father CAD 50 yo", { kg: 88, months: 540 });
bad("S-757", TN, "40F lap chole 70 kg, son 12 yo has URI", { kg: 70, months: 480 });
bad("S-757", TN, "55F TKA 81 kg FHx sister breast CA 48 yo", { kg: 81, months: 660 });
stays("S-757", N, "45M 88 kg lap chole; TURP 71M", { kg: null, months: null, band: null });
stays("S-757", N, "EGD 45M 82 kg\nTKA 70F 90 kg", { kg: null, months: null, band: null });

// S-753: a premature baby now some weeks old.
bad("S-753", ALL, "NICU baby 27 wk now 5 wk old 1.4 kg PDA, mom 24F discharged", { months: 1, band: B0, kg: 1.4 });
bad("S-753", ALL, "ex 26 wk preemie now 6 wk old 1.9 kg hernia", { months: 1, band: B0, kg: 1.9 });
stays("S-753", ALL, "5 wk old pyloric 4 kg", { months: 1, band: B0, kg: 4 });
stays("S-753", TN, "14 wk old hernia 6 kg", { months: 3, band: B1, kg: 6 });

// S-816: whose weight.
bad("S-816", ALL, "T&A 4yo, attending 70 kg", { kg: null, months: 48 });
bad("S-816", ALL, "T&A 4yo, med student 70 kg", { kg: null, months: 48 });
bad("S-816", ALL, "TKA 70M, nurse Sarah 60 kg", { kg: null, months: 840 });
bad("S-816", ALL, "hysterectomy, mother 78F 60 kg", { kg: null });
bad("S-816", ALL, "hysterectomy mom 66 kg 52F", { kg: null });
bad("S-816", ALL, "rotator cuff tear 58M, mother 66 kg", { kg: null, months: 696 });
// It gives 80 only where the case's own age was not read ("TEF repair", "3 do").
for (const first of ["TEF repair", "TEF repair 3 do", "TEF repair 2 day old"]) for (const door of ["typed", "note"] as const) bad("S-816", ["planform", "own", "add"], "resident 28M 80 kg", { kg: null, ...(first === "TEF repair" ? { months: null, band: null } : { months: 0, band: B0 }) }, { first, door });
bad("S-816", ALL, "meniscus tear 40F, mom 71 kg", { kg: null, months: 480 });
bad("S-816", ALL, "T&A 5yo, fellow 66 kg", { kg: null, months: 60 });
stays("S-816", ALL, "TKA 70M 84 kg, nurse Sarah", { kg: 84, months: 840 });
stays("S-816", ALL, "34F nurse 70 kg lap chole", { kg: 70, months: 408 });
stays("S-816", ALL, "C/S, mom 31F 82 kg", { kg: 82, months: 372 });
stays("S-816", ["planform"], "3.1 kg", { kg: 3.1 }, { first: "TEF repair 2 day old" });
stays("S-816", ALL, "rotator cuff tear 58M 90 kg", { kg: 90, months: 696 });

// S-428: an M age that could be months.
bad("S-428", ALL, "24M asa 2 tubes, 2 y", { band: null, months: null });
bad("S-428", ALL, "18M asa 1 PE tubes, 1.5 y", { band: null, months: null });
bad("S-428", ALL, "TKA 14 M Jones 72 y", { months: 864, band: B4 }, { about: "typed, board and note have to agree; blank is right" });
stays("S-428", ALL, "24M asa 2 lap appy", { band: B3, months: 288 });
stays("S-428", ALL, "62M asa 3, 40 y ESRD", { band: B3 });

// S-754, S-755, S-756, S-758, S-809.
bad("S-754", ALL, "6yo cleft palate 22 kg, mom present", { kg: 22, months: 72 });
bad("S-754", ALL, "7yo cleft lip revision 25 kg, dad at bedside", { kg: 25, months: 84 });
stays("S-754", ALL, "6yo cleft palate, mom 31F 82 kg", { kg: null, months: 72 });
stays("S-754", ALL, "9 mo cleft palate 8 kg, mom present", { kg: 8, months: 9 });
bad("S-755", ALL, "Grandma 85F 50 kg hip fx", { kg: 50, months: 1020, band: B4 });
bad("S-755", ALL, "uncle 60M hernia 90 kg", { kg: 90, months: 720, band: B3 });
bad("S-755", ALL, "grandpa 88M 71 kg hip fx", { kg: 71, months: 1056, band: B4 });
stays("S-755", ALL, "hernia repair, mom 31F 82 kg", { kg: null });
stays("S-755", ALL, "T&A 4yo, grandma 70F 66 kg", { kg: null, months: 48 });
bad("S-756", ALL, "18 m/o F T&A 11 kg", { months: 18, band: B1, kg: 11 });
bad("S-756", ALL, "9 m/o hernia 8 kg", { months: 9, band: B1, kg: 8 });
bad("S-756", ALL, "T&A 30 m/o", { months: 30, band: B1 });
stays("S-756", ALL, "18 mo F T&A 11 kg", { months: 18, band: B1, kg: 11 });
stays("S-756", TN, "lap chole 45F, c/o pain 6 mo", { months: 540, band: B3 });
bad("S-758", ALL, "hernia repair 2 mo old 5 kg, mom 66 kg", { band: B0, months: 2, kg: 5 });
bad("S-758", ALL, "hernia repair 7 wk old 4.4 kg, mom 71 kg", { band: B0, months: 1, kg: 4.4 });
stays("S-758", ALL, "C/S 31F 82 kg, baby 3.2 kg", { kg: 82, months: 372 });
bad("S-809", ALL, "C/S 31F, mom, 66 kg, at bedside", { kg: null, months: 372 });
bad("S-809", ["add"], "mom, 66 kg, at bedside", { kg: null, months: 372 }, { first: "C/S 31F" });
stays("S-809", ["add"], "mom 82 kg, G2P1", { kg: 82, months: 372 }, { first: "C/S 31F" });
stays("S-809", ALL, "C/S, mom 82 kg, G2P1", { kg: 82 });

// S-654 (1) and the closing read.
bad("S-654", ALL, "6 wk pyloric, BW 3.1 kg", { kg: null, months: 1 });
bad("S-654", ALL, "premie twins A 1.9 kg B 2.1 kg", { kg: null });
bad("S-654", ALL, "45F ovarian mass 25 kg", { kg: null, months: 540 });
bad("S-654", ALL, "6 yo T&A, father with MH 100 kg", { kg: null, months: 72 });
bad("S-654", ALL, "60 kg / 82 kg ideal / actual", { kg: 82 });
bad("S-654", ALL, "Newborn 3.1 kg, Apgars 8/9. Mom 74 kg, cesarean under spinal", { kg: 74 });
bad("S-654", TN, "TKA 60M, dosing weight 80 kg", { kg: 80 }, { about: "the row calls the empty box a fault; a dosing weight is another basis (S-477), so blank is safe" });
bad("S-654", TN, "Follow up 88 kg 57M", { kg: 88, months: 684 });
bad("S-654", TN, "900 g", { kg: 0.9 }, { about: "alone, no word of a baby: blank is safe" });
bad("S-654", ALL, "26 wk preemie 900 g PDA", { kg: 0.9 });
stays("S-654", ALL, "TKA 60M, pre-op 82 kg", { kg: 82 });
// S-696.
bad("S-696", ALL, "BG 95 lb", { kg: null });
bad("S-696", ALL, "manikin 70 kg, sim day", { kg: null });
bad("S-696", TN, "TKA 60F, BG 95 lb", { kg: null, months: 720 });
bad("S-696", TN, "sim day: mannequin 70 kg, airway drill", { kg: null });
stays("S-696", ALL, "BG Smith 3.1 kg TEF", { kg: 3.1 });

// S-760 (6), (8), S-812.
const PLAN = "T&A 4yo GETA\nwt 17 kg\nNPO";
bad("S-760", ["edit"], "wt 19 kg", { kg: 19, months: 48 }, { door: "note", first: PLAN, from: "wt 17 kg", about: "(6)" });
bad("S-760", ["edit"], "weight pending", { kg: null, months: 48 }, { door: "note", first: PLAN, from: "wt 17 kg", about: "(6) the number is taken out of the line" });
bad("S-760", ["edit"], "wt 17 kg is mom's guess, not weighed", { months: 48 }, { door: "note", first: PLAN, from: "wt 17 kg", about: "(6)" });
bad("S-760", ["edit"], "T&A 5yo GETA", { kg: 17, months: 60 }, { door: "note", first: PLAN, from: "T&A 4yo GETA", about: "(6)" });
bad("S-760", ["edit"], "NPO, wt 18 kg today", { kg: 18, months: 48 }, { door: "note", first: PLAN, from: "NPO", about: "(6) a weight put on another line" });
bad("S-760", ["edit"], "41.5 lb", { kg: 18.8, months: 48 }, { door: "note", first: PLAN, from: "wt 17 kg", about: "(6) in another unit" });
stays("S-760", ["edit"], "NPO, versed 8 mg", { kg: 17, months: 48 }, { door: "note", first: PLAN, from: "NPO" });
stays("S-760", ["remove"], "wt 17 kg", { kg: 17, months: 48 }, { door: "note", first: PLAN, about: "GAS2-S9-18: the default (a) keeps it" });
for (const door of ["typed", "note"] as const) {
  bad("S-812", ["olderundo"], "wt 23 kg today, NPO", { kg: 17, months: 48 }, { door, first: "T&A 4yo 17 kg" });
  bad("S-812", ["olderundo"], "wt 23 kg, NPO", { kg: null, months: 48 }, { door, first: "T&A 4yo" });
  stays("S-812", ["undo"], "wt 23 kg today, NPO", { kg: 17, months: 48 }, { door, first: "T&A 4yo 17 kg" });
  stays("S-812", ["olderundo"], "NPO since midnight", { kg: 17, months: 48 }, { door, first: "T&A 4yo 17 kg" });
  stays("S-760", ["olderadd"], "mom 31F 82 kg", { kg: 17, months: 48 }, { door, first: "T&A 4yo 17 kg", about: "(8)" });
  bad("S-760", ["olderadd"], "wt today 18 kg", { kg: 18, months: 48 }, { door, first: "T&A 4yo 17 kg", about: "(8)" });
}

// S-461, S-433, S-468: techniques, lines, class.
for (const [t, tech] of [
  ["failed spinal GETA", [G]], ["unable to get spinal GETA", [G]], ["GA last time now spinal", [S]], ["MAC instead of GA", [M]], ["MAC, low threshold GETA", [M]],
  ["decided against ACB", []], ["eval for FI block", []], ["asked for FI block", []], ["low threshold for pacu block", []], ["c/s 30F epidural not working GETA", [G]],
  ["CABG pt anxious 65M GETA", [G]], ["spinal, block patchy", [S]], ["pt ready consider ISB", []], ["spinal attempted, GETA", [G]], ["patchy epidural, C/S GETA", [G]], ["converted to GETA from spinal", [G]],
  ["Not Arrived General", [G]], ["GA ? pop block", [G]], ["TKA 60F GA declined block", [G]], ["GA block?", [G]], ["TKA ACB failed", []], ["MAC 2 polyps", [M]],
  ["Epidural hematoma evac", []], ["spinal headache, blood patch", []], ["epidural blood patch", []], ["epidural abscess washout GETA", [G]], ["T&A hx mask induction last year", []],
  ["TKA spinal wore off, GETA", [G]], ["ORIF ankle, pt refused spinal, GETA", [G]], ["TKA spinal, GA if fails", [S]], ["hip fx, not a spinal candidate, GETA", [G]], ["cysto MAC, prior spinal", [M]],
] as [string, string[]][]) bad(/hematoma|headache|patch\b|abscess|mask ind/.test(t) && !/patchy/.test(t) ? "S-468" : /declined block|block\?|ACB failed|MAC 2/.test(t) ? "S-433" : "S-461", TB, t, { tech });
bad("S-433", TB, "C MAC intubation, GETA", { tech: [G] });
bad("S-433", TB, "difficult airway, C MAC", { tech: [] });
for (const [t, tech] of [["TKA spinal ACB", [S, K]], ["shoulder GA + ISB", [G, K]], ["C/S CSE", ["Combined spinal-epidural"]], ["labor epidural", [E]], ["cysto MAC", [M]], ["EGD, GA", [G]], ["TKA spinal", [S]], ["attempted awake FOI, GETA", [G]], ["failed TOLAC c/s spinal", [S]]] as [string, string[]][]) stays("S-461", TB, t, { tech });
for (const [t, access] of [["CABG GETA possible a-line/CVL", []], ["a-line attempt x3 failed", []], ["crani GETA aline cancelled", []], ["crani GETA maybe aline", []], ["CVL removed", []], ["ex lap GETA, CVL in place", []], ["a-line from OSH in place, ex lap", []]] as [string, string[]][]) bad(/possible|x3/.test(t) ? "S-461" : "S-433", TN, t, { access });
for (const [t, access] of [["CABG GETA a-line CVL", [A, V]], ["crani GETA, aline", [A]], ["ex lap RIJ CVC", [V]]] as [string, string[]][]) stays("S-433", TN, t, { access });
bad("S-461", TN, "downgraded from emergent, lap appy", { emergency: false });
bad("S-461", TN, "POD5 CABG", { category: null });
bad("S-461", TN, "CABG pt anxious 65M GETA", { category: "Cardiac with CPB" });
bad("S-461", TN, "CABG, last ate 0200", { category: "Cardiac with CPB" });
bad("S-461", TN, "likely septic emergent ex lap GETA", { emergency: true, tech: [G] });
for (const [t, truth] of [["lap chole asa: 2", { asa: 2 }], ["lap chole ASA PS 3", { asa: 3 }], ["lap chole ASA is 3", { asa: 3 }], ["lap chole ASA status 2", { asa: 2 }], ["TKA, ASA physical status 3", { asa: 3 }], ["labs stat", { emergency: false }], ["lap chole, labs sent stat", { emergency: false }], ["CT head stat then crani", { emergency: false }], ["ex lap, type and cross stat", { emergency: false }]] as [string, Truth][]) bad("S-468", TN, t, truth);
for (const [t, truth] of [["stat crani", { emergency: true }], ["TKA, ASA 81 mg daily", { asa: null }], ["ASA is held", { asa: null }], ["lap chole asa 2", { asa: 2 }], ["ex lap asa 4E", { asa: 4, emergency: true }]] as [string, Truth][]) stays("S-468", TN, t, truth);

// S-695: the board gives what the typed line gives.
bad("S-695", TB, "low threshold for pacu block, TKA 60F", { tech: [] });
bad("S-695", TB, "110 kg dad with 6 yo 22 kg T&A", { kg: 22 });
bad("S-695", TB, "TKA 60F 80 kg asa 3", { kg: 80, title: "TKA" });
bad("S-695", TB, "900 g preemie PDA ligation", { kg: 0.9 });
stays("S-695", TB, "1100 G tube 5 mo old", { kg: null, months: 5 });
stays("S-695", TB, "PDA 1500 g preemie", { kg: 1.5 });

// S-639: hospitals in the Site column, and people who are not one.
const csv = (site: string) => `Date,Procedure,Age,ASA,Hospital\n2026-11-02,TKA,64,2,${site}`;
for (const site of ["Cook County", "WakeMed Cary", "Kaiser Los Angeles", "Kaiser Oakland", "Banner Mesa", "Atrium Charlotte", "Sutter Davis", "Legacy Emanuel"]) bad("S-639", ["csv"], csv(site), { site, band: B3 }, { about: site.match(/Cook|Wake|Los/) ? "named in the row" : "same class, made up for the kit" });
for (const site of ["Moffitt", "Grady", "Mass General", "St. Luke's"]) stays("S-639", ["csv"], csv(site), { site });
for (const site of ["Maria Gomez", "Parkland Thomas Reilly", "Miller Houston", "Davis Tyler", "Rodriguez"]) stays("S-639", ["csv"], csv(site), { site: null });

writeFileSync(`${__dirname}/sets/rows.json`, JSON.stringify({ about: "Every example of every row of the lane with its close test, and lines that must stay. Invented lines.", items }, null, 0).replace(/\},\{"id"/g, '},\n{"id"'));
console.log(items.length, "lines", new Set(items.map((i) => i.row)).size, "rows");
