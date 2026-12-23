/**
 * S-498, S-500 (D-07): dates of birth, hospital numbers and ages over 89 leave the saved case, the case builder's request
 * and the kept note alike, and the numbers of an ordinary plan stay. Synthetic text only.
 *
 * Both fixtures were written before the rules. Before them: 17 of 85 removed from the saved case and 36 from the kept
 * note; in the held-out set 2 and 11 of 28. The held-out set was scored once after them: 28 of 28 removed, 19 of 20 plans
 * whole ("epi 1:200000" was cut, as before the rules; mended since). The first fixture grew after a review: rooms, vitals,
 * "dec" for decreased, ventilator settings, and a date after a number; and after a second one: short ages ("18 mo", "45F"),
 * "dec" for Decadron, artery pressures, and dates with the year first.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { checklistFor } from "../content/caseChecklists";
import { plannedForLog } from "../content/acgme/planToCase";
import { maskUnknownWords } from "../content/acgme/maskNames";
import { defaultsFrom } from "../content/acgme/quickLog";
import { runCaseBuild } from "../content/ai/caseBuildCall";
import { startFromPlan } from "../content/caseWorkspace";
import { readCapture, removedShown } from "../features/capture/readCapture";
import { noteToKeep } from "../services/captureNote";
import { deidentify } from "../utils/deidentify";
import { appStores } from "./helpers/screen";
import { Disk } from "./helpers/iosStorage";

type Set = { removed: { text: string; secret: string }[]; stays: string[] };
const fixture = (name: string): Set => JSON.parse(readFileSync(join(__dirname, "fixtures", name + ".json"), "utf8"));
const sets = [fixture("identifiers-s498"), fixture("identifiers-s498-heldout")];
const removed = sets.flatMap((s) => s.removed);
const stays = sets.flatMap((s) => s.stays);
const kept = (text: string) => noteToKeep({ into: "", text, saving: false }, []);
const has = (text: string, secret: string) => text.toLowerCase().includes(secret.toLowerCase());
/** The numbers of a text, in order; a tag is one too, so a cut shows. */
const numbers = (text: string) => text.match(/\[(?:DATE|ID|AGE>89)\]|\d+(?:\.\d+)?/g) ?? [];

test("S-498, S-500: every form is out of what is read, counted for the review step, and out of the kept note", () => {
  assert.equal(removed.length, 153);
  for (const { text, secret } of removed) {
    assert.ok(has(text, secret), text);
    const r = readCapture(text, []);
    assert.ok(!has(r.parsed.clean, secret), `${text} -> ${r.parsed.clean}`);
    assert.ok(r.removed.length > 0 && removedShown(r, false).length > 0, text);
    // The Prep fields and the server's second reading call the de-identifier itself.
    assert.ok(!has(deidentify(text).clean, secret), text);
    assert.ok(kept(text) && !has(kept(text), secret), `${text} -> ${kept(text)}`);
  }
});

test("S-498: the saved record and the case builder's request hold none of them", async (t) => {
  const disk = new Disk();
  const { data } = appStores(t, disk);
  const now = new Date(2026, 11, 23, 9);
  for (const { text, secret } of removed) {
    const r = readCapture(text, []);
    const plan = plannedForLog(r.parsed, { attending: "" }, defaultsFrom([], "2026-12-24"), "2026-12-24", new Set());
    const c = startFromPlan(plan.draft, r.parsed, "plan", "case-1", now, checklistFor, (s) => s);
    await data.workspaceStore.update(() => [c]);
    const records = [...disk.files, ...Object.entries(disk.manifest)].filter(([k, v]) => v && /^gas:case:v1:\d{6}$/.test(k));
    const texts = records.map(([, v]) => String(JSON.parse(v as string).page.value.planText));
    assert.ok(texts.length > 0);
    // An age is a short number that ids and times hold too, so the case's own text is read.
    for (const planText of texts) assert.ok(!has(planText, secret), planText);
    let body: unknown;
    const send = async (b: unknown) => ((body = b), { status: 503, body: null });
    await runCaseBuild(send as never, { clean: r.parsed.clean, parsed: r.parsed, staff: [] }).catch(() => undefined);
    assert.ok(body, "a request was made");
    const sent = String((body as { clean: string }).clean);
    assert.equal(sent, r.parsed.clean);
    assert.ok(!has(sent, secret), text);
    if (secret.length > 3) assert.ok(!has(JSON.stringify(body), secret), text);
    // The server reads the text again and refuses it if anything is left.
    assert.deepEqual(deidentify(sent).findings, [], text);
  }
});

test("S-498, S-500: no number of an ordinary plan is removed", () => {
  const more = [
    "TKA 45M, PEEP 5 dec to 3",
    "vent 15/5/40, 45M ex lap",
    "wt 110 male TKA spinal",
    "cefazolin 100 male TKA spinal",
    "45M TKA, epi 1:200000",
    "dopamine 100 woman CABG",
  ];
  assert.equal(stays.length, 248);
  for (const text of stays.slice(stays.findIndex((x) => /do b\/l TAP/.test(x)), stays.findIndex((x) => x === "110 male TKA spinal") + 1)) assert.equal(deidentify(text).clean, text);
  for (const text of [...stays, ...more]) {
    assert.deepEqual(numbers(deidentify(text).clean), numbers(text), text);
    const { clean, fields } = readCapture(text, []).parsed;
    assert.deepEqual(numbers(clean), numbers(text), text);
    if (!/\b(?:6[5-9]|[78]\d) ?(?:yo|[MF]\b|(?:fe)?male|(?:wo)?man)/.test(text)) assert.doesNotMatch(fields.ageBand ?? "", /≥65/, text);
    // A text of two cases is not kept. In the kept note only, five digits with no unit go, and "may first" is a date.
    if (kept(text) && !/\b47562\b/.test(text) && !/^may first/.test(text)) assert.deepEqual(numbers(kept(text)), numbers(text), text);
  }
});

test("S-500: a room, a gas or a weight beside the sex leaves the typed age to set the band", () => {
  for (const [text, band] of [
    ["OR 101 male 8 yo tonsillectomy GETA", "3 to <12 years"],
    ["room 101 female 45 yo D&C GETA asa 2", "12 to <65 years"],
    ["PaO2 94 female 45 yo ex lap GETA", "12 to <65 years"],
    ["lap chole GETA, LR 100\nfemale 45 yo asa 2", "12 to <65 years"],
    ["female 110 kilograms 45 yo sleeve GETA", "12 to <65 years"],
    ["101 male 18 mo BMT mask GA", "3 months to <3 years"],
    ["101 male 6 wk pyloromyotomy GETA", "<3 months"],
    ["101 male 8y tonsillectomy GETA", "3 to <12 years"],
    ["101 female 45F lap chole GETA", "12 to <65 years"],
    ["45F sleeve GETA, 120 female", "12 to <65 years"],
    ["lap chole GETA, 95 male, 45 yo", "12 to <65 years"],
    ["OR 5 95 male 45 yo TKA spinal", "12 to <65 years"],
    ["OR 5, 101 male 8y with OSA T&A GETA", "3 to <12 years"],
    ["101 male 6 mo with hernia, hernia repair GETA", "3 months to <3 years"],
    ["112 female 45 years of age sleeve GETA", "12 to <65 years"],
    ["95 male, 45 years of age, TKA spinal", "12 to <65 years"],
    ["101 male 45 y s/p fall TKA GETA", "12 to <65 years"],
    ["101 male 8 y on albuterol tonsillectomy", "3 to <12 years"],
    ["101 male 8 yr hx asthma T&A GETA", "3 to <12 years"],
    ["101 male, about 45 y, TKA GETA", "12 to <65 years"],
    ["94 female, dementia, spinal, 3 years ago THA", "≥65 years"],
    ["94 female, 5 years s/p CABG, TKA spinal", "≥65 years"],
    ["94 female 3 mo s/p THA, hip fracture spinal", "≥65 years"],
    ["94 female hip fracture spinal", "≥65 years"],
    ["94 female hip fracture spinal, THA 3 mo ago", "≥65 years"],
  ])
    assert.equal(readCapture(text, []).parsed.fields.ageBand, band, text);
});

test("S-500: a day before a time, a pressure or an age leaves them whole", () => {
  for (const [text, clean] of [
    ["TKA march 4 12:30", "TKA [DATE] 12:30"],
    ["45M TKA 4 jan 07:30 start", "45M TKA [DATE] 07:30 start"],
    ["march 4 90/60 on arrival", "[DATE] 90/60 on arrival"],
    ["march 4 45 male TKA", "[DATE] 45 male TKA"],
    ["march 4 1962 F TKA", "[DATE] F TKA"],
    ["MRN 482 45 male TKA", "[ID] 45 male TKA"],
    ["MRN 4821 94 female TKA", "[ID] [AGE>89] TKA"],
    ["dec 8, 4 dec, 94 female TKA", "[DATE], [DATE], [AGE>89] TKA"],
    ["lumbar spine 94 female", "lumbar spine [AGE>89]"],
    ["dob is march 4 1962", "[DATE]"],
  ]) {
    assert.equal(deidentify(text).clean, clean, text);
    // The server refuses a request in which its own reading still finds one.
    assert.deepEqual(deidentify(clean).findings, [], clean);
  }
});

test("S-500: the kept note loses a long number with no unit; the saved case keeps it", () => {
  assert.equal(kept("45M lap chole 48213 GETA"), "45M lap chole [ID] GETA");
  assert.equal(kept("CPT 47562 lap chole 45M").includes("47562"), false);
  assert.equal(readCapture("CPT 47562 lap chole 45M", []).parsed.clean, "CPT 47562 lap chole 45M");
  for (const same of ["heparin 25000 units, 62M CABG", "TKA 62M, epi 1:200000"]) assert.equal(kept(same), same);
});

test("S-498: a list with one drug on a line, a surgeon's degree before a side, and a ventilator setting after \"on\" stay", () => {
  for (const text of [
    "45M lap chole GETA\nprop 200\nroc 50\ndec 8\nzofran 4",
    "45M lap chole GETA\nPONV ppx:\ndec 8\nzofran 4\nscop patch",
    "adductor canal 20 mL 0.5% ropi\ndec 4",
    "8yo T&A\n25 kg\nfent 25\ndec 4\nmorphine 1",
    "45M lap chole\n1. prop 200\n2. roc 50\n3. dec 8",
    "62M surgeon Jones D.O. B/L inguinal hernia GETA",
    "62F spinal, D.O. b/l TKA",
    "45M ex lap on 15/5/40 vent",
    "70M ex lap, intubated, vent on 15/5/40",
    "70M ex lap, bipap on 14/6/30 overnight",
    "70M ex lap from ICU, intubated on 14/8/50",
    "30F labor epidural, PCEA 14/7/20",
    "71M GETA ASA 3\nSurgery: APR, 2 PIVs, a-line",
    "71M GETA ASA 3\nSurgery: APR 2 PIV",
    "71M GETA. PONV scheduled: dec 4 q6h, zofran 4",
  ])
    assert.equal(deidentify(text).clean, text);
});

test("S-498: what looks like those and is a date still goes", () => {
  for (const [text, gone] of [
    ["45M lap chole\nDOB:\ndec 8\nroc 50", "dec 8"],
    ["62F TKA spinal\nancef 2000\n8 dec 26", "dec"],
    ["45M lap chole GETA\nroc 50\n8 dec", "8 dec"],
    ["6yo T&A GETA\nfent 25\ndec 8 12", "dec 8"],
    ["62F TKA spinal\nallergies:\npenicillin\ndec 8", "dec 8"],
    ["5yo adenoidectomy mask\nallergy:\nmorphine\ndec 8", "dec 8"],
    ["scopes\ndec 8\n62F EGD MAC", "dec 8"],
    ["roc 50\n\ndec 8\nfollow up call", "dec 8"],
    ["DOS: dec 8\n62F TKA spinal", "dec 8"],
    ["62F TKA spinal\nsurgery date: dec 8", "dec 8"],
    ["62F TKA spinal\nsurgery: dec 8", "dec 8"],
    ["71M GETA\nSurgery: dec 8 lap chole", "dec 8"],
    ["71M GETA\nSurgery: apr 8 lap chole", "apr 8"],
    ["71M GETA\nScheduled: 8 apr lap chole", "8 apr"],
    ["71M GETA\nDOS: apr, 8", "apr, 8"],
    ["58M hemicolectomy GETA, b. on 15/5/40 vent", "15/5/40"],
    ["70M trach change, polio on 14/2/50 vent dependent since", "14/2/50"],
    ["dec 8\n62F TKA, spinal, propofol gtt", "dec 8"],
    ["dec 8\n70M CABG GETA, heparin 30000, protamine 300", "dec 8"],
    ["62F TKA spinal, adductor canal block\ndec 12", "dec 12"],
    ["allergies: cefazolin\ndec 8\n62M TKA spinal", "dec 8"],
    ["last dose heparin\ndec 8\n62M CABG", "dec 8"],
    ["preop call\n8 dec\npt on insulin 20\n62F TKA spinal", "8 dec"],
    ["81M trach change, D.O.B. on 15/5/45 vent dependent", "15/5/45"],
    ["81M trach change, date of birth is on 15/5/45 vent dependent", "15/5/45"],
    ["intubated pt born in India on 15/5/40, ex lap", "15/5/40"],
    ["birthdate on 25/10/45 intubated", "25/10/45"],
    ["vent pt with birthday on 15/5/45, trach change", "15/5/45"],
    ["D.O.B/25/10/1945 62F TKA", "1945"],
    ["D.O.B/3.4.62 62F TKA", "3.4.62"],
    ["62F TKA spinal, D.O.B/8 dec 45", "dec 45"],
    ["D.O.B/4mar62 TKA", "4mar62"],
    ["45M lap chole\ndec 8\nfollow up in clinic", "dec 8"],
    ["45M TKA, D.O.B. 3/4/62", "3/4/62"],
    ["45M intubated on 12/5/25", "12/5/25"],
    ["vented pt born on 15/5/40", "15/5/40"],
    ["seen on 3/4/62 for vent", "3/4/62"],
  ])
    assert.ok(!deidentify(text).clean.includes(gone), text);
});

test("S-500: the kept note keeps thousands beside heparin or a count, and no other number of five digits", () => {
  for (const text of ["62M CABG, heparin 30000, protamine 300", "45F c-section, platelets 85000, spinal", "45M ex lap, WBC 15000"])
    assert.equal(maskUnknownWords(text, []), text);
  for (const text of ["45M ex lap 48213", "45M CABG heparin 48213", "45M ex lap 85000"]) assert.match(maskUnknownWords(text, []), /\[ID\]/, text);
});
