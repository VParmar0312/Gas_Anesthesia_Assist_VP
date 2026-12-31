/** npx tsx gen.ts : writes sets/open.json (seed 71) and sets/heldout.json (seed 9203, other words). 4,200 lines each, 700 of each shape. */
import { writeFileSync } from "node:fs";
import type { Line } from "./types";
type Words = { sur: string[]; surWord: string[]; first: string[]; staff: string[]; ops: string[]; extra: string[]; plan: string[]; say: string[]; svc: string[]; room: string[]; tech: string[]; kidOps: string[] };
const w = (s: string) => s.split(";").map((x) => x.trim());
const OPEN: Words = {
  sur: w("Tellez;Abara;Castellan;Osei;Brandt;Fennimore;Quintanilla;Lindqvist;Yamada;Okonjo;Petrakis;Vandermeer;Rao;Moreau;Sadowski;Ibarra;O'Neill;Marsh-Ortega;McAllister;Nakamura;Kowalczyk;Adeyemi;Delacroix;Haugen;Zielinski"),
  surWord: w("Stone;Banks;Smith;Young;Hill;Jones;Lewis;Ward;Rose;Baker;Long;Cook"),
  first: w("Darnell;Priya;Xiomara;Henrik;Siobhan;Kofi;Jane;Marcus;Beatrice;Tomas;Ruth;Emilio;Zara;Callum;Mei;Hank;Anouk;Wendell"),
  staff: w("Lee;Kim;Walsh;Okafor;Nguyen"),
  ops: w("lap chole;TKA;ex lap;TURP;hip pinning;CABG;thyroidectomy;ORIF ankle;inguinal hernia repair;carotid endarterectomy;craniotomy for tumor;lumbar fusion;EGD;colonoscopy;hysteroscopy;AV fistula;mastectomy;nephrectomy;cystoscopy;robotic prostatectomy;Whipple;VATS lobectomy;shoulder arthroscopy;TAVR;c-section"),
  kidOps: w("T&A;ear tubes;dental rehab;orchiopexy;umbilical hernia repair;MRI brain;cleft palate repair;strabismus surgery"),
  extra: w("HTN, DM2;OSA on CPAP;smoker;difficult airway;GERD;CKD 3;latex allergy;EF 45%;a-line;two IVs;NPO since midnight;asthma;on eliquis;afebrile;MP2;PONV"),
  plan: w("Propofol, Rocuronium;Compazine, Zofran;Miller 2;Mac 3 with bougie;TIVA with Remi;TAP - bilateral;Vitamin K;ASA 2, GERD;80 kg, MP2;ketamine 25 mg;Foley is 16 F;Arterial line;Neo gtt at 40;Head of bed 30 degrees;PRBC 2 units in room;Glidescope, Bougie;Scopolamine patch;Extubate deep;Swan - RIJ;roc 50 mg;icu 2 days;Sevo, Nitrous;Hepatitis C;Spinal - L3/4"),
  say: w("Drain is 19 F;Grade 2a view with MAC 3, bougie used;Surgery was 3 weeks ago;Tube at 22;Neuro intact;Zofran was given;Second IV in the left hand;Labs are pending;Block took 10 minutes;Airway was easy;Blood loss 200 mL;Hemoglobin is 9.2"),
  svc: w("Ortho;OB;Vascular;Trauma;Peds;Endoscopist;Cardiology;Surgeon;ENT"),
  room: w("OR 7;icu 4;Room: 12;Endo 3;PACU 6;5 West 12;or 9;bed 14"),
  tech: w("GETA;GETA;GETA;spinal;MAC;LMA;general"),
};
const HELD: Words = {
  sur: w("Ferreira;Bui;Achterberg;Mbeki;Sorensen;Galloway;Villareal;Ostrowski;Tanaka;Chaudhry;Papadakis;Engstrom;Iyer;Beaumont;Hrdlicka;Zamora;D'Angelo;Reyes-Holt;MacDougall;Fujimoto;Wojcik;Onyeka;Thibault;Lunde;Kaczmarek"),
  surWord: w("Burns;Brooks;Brown;Little;Graves;Johnson;Allen;Pace;May;Bell;White;Carver"),
  first: w("Terrence;Anjali;Ximena;Lars;Niamh;Kwabena;Laura;Julian;Harriet;Mateo;Edith;Rafael;Leila;Duncan;Hyun;Otis;Margaux;Clyde"),
  staff: w("Park;Chen;Doyle;Bello;Tran"),
  ops: w("lap appy;THA;hiatal hernia repair;TURBT;femoral nailing;AVR;parathyroidectomy;ORIF distal radius;ventral hernia repair;AAA repair;burr holes;ACDF;ERCP;bronchoscopy;D&C;fem-pop bypass;lumpectomy;nephrolithotomy;ureteroscopy;robotic hysterectomy;liver resection;mediastinoscopy;rotator cuff repair;AICD placement;cesarean"),
  kidOps: w("tonsillectomy;myringotomy;hypospadias repair;pyloromyotomy;MRI spine;circumcision;frenulectomy;femur fracture pinning"),
  extra: w("CAD, CHF;COPD on home O2;obese;prior awake intubation;reflux;ESRD on HD;egg allergy;EF 30%;central line;large bore access;full stomach;a fib;on plavix;hoarse;MP3;motion sickness"),
  plan: w("Etomidate, Succinylcholine;Reglan, Decadron;Miller 3;Mac 4 with stylet;GETA with Des;ESP - left;Factor V;ASA 3, OSA;95 kg, MP3;precedex 0.5 mcg/kg/h;Chest tube is 28 F;Oral airway;Levo gtt at 5;Turn bed 180;FFP 2 units in room;Fiberoptic, Stylet;Lidocaine patch;Extubate awake;Cordis - RIJ;vec 10 mg;pacu 2 h;Iso, Air;Protein C;Epidural - T8/9"),
  say: w("Foley is 14 F;Grade 1 view with Miller 2, no bougie;Injury was 2 days ago;Tube at 24;Pulses intact;Toradol was held;Arterial line in the right wrist;Echo is pending;Case took 3 hours;Mask was difficult;Urine output 300 mL;Potassium is 5.1"),
  svc: w("Neurosurgery;Gyn;Thoracic;Plastics;Urogyn;Intensivist;Pulmonology;Proceduralist;MFM"),
  room: w("OR 11;picu 2;Rm: 5;IR 2;PACU 9;4 North 22;or 3;bay 6"),
  tech: w("GETA;GETA;GA;SAB;sedation;LMA;epidural"),
};
const ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
const TENS = "x x twenty thirty forty fifty sixty seventy eighty".split(" ");
const inWords = (n: number) => (n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? ` ${ONES[n % 10]}` : ""));
const T = (s: string) => s.match(/[\p{L}\d][\p{L}\d'’&/.%-]*/gu)?.map((x) => x.replace(/[.]$/, "")) ?? [];
const band = (y: number) => (y < 3 ? "3 months to <3 years" : y < 12 ? "3 to <12 years" : y < 65 ? "12 to <65 years" : "≥65 years");

function make(set: string, seed: number, V: Words, each: number): Line[] {
  let s = seed;
  const rnd = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pick = <X,>(a: X[]) => a[Math.floor(rnd() * a.length)];
  const p = (x: number) => rnd() < x;
  const out: Line[] = [], seen = new Set<string>();
  /** A person as people type one: the text and the words that must go. */
  const person = (forms = ["s", "fs", "S,F", "s,f", "si", "f.s", "lower", "CAPS"]): { text: string; gone: string[] } => {
    const sur = p(0.2) ? pick(V.surWord) : pick(V.sur), f = pick(V.first), k = pick(forms);
    const i = pick("ABCDEHJKNPRTW".split(""));
    if (k === "s") return { text: sur, gone: [sur] };
    if (k === "si") return { text: `${sur} ${i}`, gone: [sur] };
    if (k === "f.s") return { text: `${f[0]}. ${sur}`, gone: [sur] };
    const text = k === "S,F" ? `${sur}, ${f}`.toUpperCase() : k === "s,f" ? `${sur}, ${f}` : k === "lower" ? pick([`${f} ${sur}`, sur]).toLowerCase() : k === "CAPS" ? `${f} ${sur}`.toUpperCase() : `${f} ${sur}`;
    return { text, gone: [sur, f].filter((x) => text.toLowerCase().includes(x.toLowerCase())) };
  };
  const age = () => {
    const kid = p(0.12), y = kid ? 3 + Math.floor(rnd() * 8) : 18 + Math.floor(rnd() * 70), m = p(0.5), x = m ? "M" : "F";
    return { y, m, kid, band: band(y), text: pick([`${y}${x}`, `${y}${x}`, `${y} ${x}`, `${y} yo ${x}`, `${y}yo${x}`, `${y} y/o ${x}`, `${y}${x.toLowerCase()}`]) };
  };
  const add = (l: Omit<Line, "id" | "shape">, shape: string) => {
    if (seen.has(l.text)) return false;
    // A name that is also a word of the case cannot be scored.
    if (l.gone?.some((g) => l.keep?.some((k) => k.toLowerCase() === g.toLowerCase()))) return false;
    seen.add(l.text);
    for (const k of ["gone", "rooms", "keep", "label"] as const) if (!l[k]?.length) delete l[k];
    if (l.age === undefined) delete l.age; if (l.att === undefined) delete l.att;
    out.push({ id: `${set}.${shape}.${out.length}`, shape, ...l });
    return true;
  };
  const fill = (shape: string, f: () => Omit<Line, "id" | "shape">) => { for (let n = 0; n < each; ) if (add(f(), shape)) n++; };
  const op = (a: { kid: boolean }) => pick(a.kid ? V.kidOps : V.ops);
  /** Who the line says he is: the saved attending, a doctor of another team, or nobody. */
  const doctor = () => { const d = pick(V.staff); return p(0.6) ? { text: pick([`Dr. ${d}`, `with Dr. ${d}`, `attending ${d}`, `staff: ${d}`]), att: d, keep: [d] } : p(0.35) ? { text: `${pick(V.svc)}: Dr. ${d}`, att: "", keep: [] } : { text: "", att: "", keep: [] as string[] }; };

  fill("typed", () => {
    const a = age(), o = op(a), t = pick(V.tech), d = doctor(), x = p(0.45) ? pick(V.extra) : "", asa = p(0.5) ? `${pick(["ASA", "asa"])} ${pick(["1", "2", "3"])}` : "";
    const n = p(0.65) ? person() : { text: "", gone: [] };
    const order = pick([[a.text, n.text, o, asa, t, x], [n.text, a.text, o, asa, t, x], [o, n.text, a.text, t, asa, x], [o, a.text, t, asa, x, n.text], [a.text, o, n.text, t, x, asa], [a.text, o, t, asa, n.text], [o, a.text, asa, t, x, n.text && `for ${n.text}`]]);
    const text = [...order, d.text].filter(Boolean).join(pick([" ", " ", ", "]));
    return { field: n.text ? "name" : "words", text, staff: V.staff, gone: n.gone, keep: [...T(o), ...(order.includes(t) ? T(t) : []), ...(order.includes(x) ? T(x) : []), ...d.keep], label: T(o), att: d.att, age: a.band };
  });
  fill("board", () => {
    const a = age(), o = op(a), t = pick(V.tech), who = pick(V.staff), staffed = p(0.7), sep = pick([" | ", " | ", " / ", "\t", "  "]);
    const n = p(0.75) ? person(["s", "S,F", "S,F", "s,f", "si", "lower", "fs"]) : { text: "", gone: [] };
    const time = pick(["0730", "07:30", "0915", "1300", ""]), rm = p(0.4) ? pick(["OR 3", "OR 12", "Rm 4"]) : "";
    const cells = pick([[time, rm, n.text, a.text, o, t], [rm, time, a.text, n.text, o, t], [time, o, a.text, t, n.text], [time, a.text, o, n.text, t]]);
    const last = staffed ? pick([who, `Dr. ${who}`, `Dr. ${who}`]) : "";
    // A surname alone beside a cell with the attending's surname is still one person each.
    return { field: n.text ? "name" : "words", text: [...cells, last].filter(Boolean).join(sep), staff: V.staff, gone: n.gone, keep: [...T(o), ...T(t), ...(staffed ? [who] : [])], label: T(o), att: staffed ? who : "", age: a.band };
  });
  fill("note", () => {
    const a = age(), o = op(a), t = pick(V.tech), d = doctor(), x = pick(V.extra), y = pick(V.extra);
    const n = p(0.6) ? person(["s", "fs", "fs", "s,f", "f.s"]) : { text: "", gone: [] };
    const he = a.m ? "male" : "female";
    const open = n.text ? pick([`${n.text} is a ${a.y} yo ${he} for ${o}`, `Pt ${n.text}, ${a.text}, ${o}`, `${a.text} ${n.text} here for ${o}`, `${o}, ${a.text}\n${n.text}`, `${a.text} for ${o}. ${n.text} has ${x}`, `${a.y} yo ${he} for ${o}\nSpoke with ${n.text}`]) : pick([`${a.y} yo ${he} for ${o}`, `${a.text} for ${o}`]);
    const text = [open, `PMH: ${x}`, p(0.5) ? `Airway: ${pick(["MP2", "MP3", "good mouth opening"])}` : "", `Plan: ${t}, ${y}`, d.text].filter(Boolean).join("\n");
    return { field: n.text ? "name" : "words", text, staff: V.staff, gone: n.gone, keep: [...T(o), ...T(x), ...T(t), ...T(y), ...d.keep], att: d.att, age: a.band };
  });
  fill("plan", () => {
    const parts = [pick(V.plan), ...(p(0.6) ? [pick(V.plan)] : [])];
    const rooms: string[] = [], gone: string[] = [], keep = parts.flatMap(T);
    const extra: string[] = [];
    if (p(0.45)) { const n = person(["s", "s", "fs", "si", "s,f", "f.s"]), o = pick(V.ops); const k = pick([0, 1, 2, 3, 4, 5]); gone.push(...n.gone); extra.push([n.text, `${n.text} - ${o}`, `${n.text} ${o}`, `ASA 3, ${n.text}`, `80 kg, ${n.text}`, `consent with ${n.text}`][k]); keep.push(...[[], T(o), T(o), ["ASA", "3"], ["80", "kg"], ["consent"]][k]); }
    else if (p(0.35)) { const r = pick(V.room); rooms.push(r); extra.push(pick([r, `going to ${r}`, `ready in ${r}`])); }
    const text = (p(0.5) ? [...parts, ...extra] : [...extra, ...parts]).join("\n");
    return { field: gone.length ? "name" : rooms.length ? "room" : "words", text, staff: V.staff, gone, rooms, keep };
  });
  fill("own", () => {
    const d = pick(V.staff), said = [...new Set([pick(V.say), pick(V.say), p(0.5) ? pick([`Dr. ${d} asked for 15 mg bupi`, `Dr. ${d} drew the anatomy`, `Dr. ${d} likes ketamine`, `Dr. ${d} placed the line`]) : pick(V.plan)])];
    const keep = said.flatMap(T), gone: string[] = [], rooms: string[] = [];
    if (p(0.5)) { const n = person(["s", "s", "fs", "f.s"]); const [form, k] = pick([["# is allergic to latex", "allergic latex"], ["# has a loose tooth", "loose tooth"], ["# was anxious", "anxious"], ["Called # after the case", "after case"], ["Next time tell # about sore throat", "sore throat"], ["#, second stick was good", "second stick"]]); gone.push(...n.gone); keep.push(...k.split(" ")); said.splice(Math.floor(rnd() * 3), 0, form.replace("#", n.text)); }
    else if (p(0.25)) { const r = pick(V.room); rooms.push(r); said.push(`Went to ${r}`); }
    return { field: gone.length ? "name" : rooms.length ? "room" : "words", text: said.join(pick([". ", ". ", "\n"])), staff: V.staff, gone, rooms, keep, again: true };
  });
  fill("voice", () => {
    const a = age(), o = op(a), t = pick(["general", "a general anesthetic", "a spinal", "MAC", "sedation"]), d = pick(V.staff), staffed = p(0.5), x = pick(V.extra).replace(/,/g, " and");
    const n = p(0.55) ? person(["fs", "s", "fs", "lower"]) : { text: "", gone: [] };
    const y = p(0.6) ? inWords(a.y) : String(a.y), he = pick(a.kid ? ["child"] : a.m ? ["man", "male"] : ["woman", "female"]), asa = pick(["ASA two", "ASA 2", "ASA three", "ASA 3"]);
    const text = n.text ? pick([`${n.text} is a ${y} year old ${he} for ${o} under ${t} ${asa}`, `${o} on ${n.text} ${y} year old ${he} ${t} ${asa} ${x}`, `I did a ${o} for ${n.text} a ${y} year old ${he} with ${t}`, `patient ${n.text} ${y} years old ${o} ${t} ${asa}`]) : pick([`${y} year old ${he} for ${o} under ${t} ${asa} ${x}`, `I did a ${o} on a ${y} year old ${he} with ${t} ${asa}`]);
    return { field: n.text ? "name" : "words", text: staffed ? `${text} with Dr. ${d}` : text, staff: V.staff, gone: n.gone, keep: [...T(o), ...T(t).filter((q) => q !== "a"), ...(text.endsWith(x) ? T(x) : []), ...(staffed ? [d] : [])], att: staffed ? d : "", age: a.band };
  });
  return out;
}
for (const [set, seed, V] of [["open", 71, OPEN], ["heldout", 9203, HELD]] as const) {
  const lines = make(set, seed, V, 700);
  writeFileSync(`sets/${set}.json`, `[\n${lines.map((l) => JSON.stringify(l)).join(",\n")}\n]\n`);
  console.log(set, lines.length, "lines,", lines.filter((l) => l.gone).length, "with a name,", lines.reduce((n, l) => n + (l.keep?.length ?? 0), 0), "clinical words to keep");
}
