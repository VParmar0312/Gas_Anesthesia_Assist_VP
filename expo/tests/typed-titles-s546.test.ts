/**
 * S-546: a typed title gives the anesthetic and the ACGME category it states, and no other. The ledger row's titles go
 * through every reader of one (the log sheet's two buttons, a pasted board, a pasted case list, Siri), and two sets of
 * titles are scored: typed-titles.tsv guided the change, typed-titles-heldout.tsv was scored once after it. Synthetic only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { parseBoardLine, readBoard } from "../content/acgme/board";
import { readCaseList } from "../content/acgme/caseImport";
import { toInboxItems } from "../content/acgme/siriInbox";
import { startFromText } from "../content/caseWorkspace";
import { caseNamed } from "../scripts/minimumSetups";
import { fileText } from "./helpers/source";
import { readCapture } from "../features/capture/readCapture";
import { readers, score, titles } from "./typedTitles";
import { cpuMs } from "./helpers/speed";

const ctx = { today: "2026-12-23", yearInProgram: 1 as const, site: "", attending: "" };
type Said = { anesthesia: string[]; category?: string };
const said = (r: { anesthesia?: readonly string[]; category?: string } | null | undefined): Said => ({
  anesthesia: [...(r?.anesthesia ?? [])].sort(),
  category: r?.category,
});
/** Every reader of a title, each through the function its screen calls. */
function everywhere(title: string): Record<string, Said> {
  const started = startFromText(title, ctx.today, ctx, [], "c1", new Date(0), () => undefined, (id) => id, () => []);
  const [spoken] = toInboxItems([{ id: "s1", text: title, capturedAt: "2026-12-23T12:00:00Z", capturedOn: ctx.today }], new Set());
  return {
    ...Object.fromEntries(Object.entries(readers).map(([name, read]) => [name, said(read(title))])),
    "Start the case": said(started?.case.draft as Said | undefined),
    "pasted board": said(readBoard(title, []).lines[0]),
    Siri: said(spoken.fields),
  };
}
function gives(title: string, anesthesia: string[], category?: string) {
  for (const [reader, got] of Object.entries(everywhere(title)))
    assert.deepEqual(got, { anesthesia: [...anesthesia].sort(), category }, `${title} (${reader})`);
}
const BLOCK = "Peripheral nerve block, single shot";
const [CPB, CS, VD] = ["Cardiac with CPB", "Cesarean section", "Vaginal delivery"];

test("S-546: anatomy, a diagnosis, an operation or a device is no anesthetic and no category", () => {
  for (const title of [
    "Anterior spinal reconstruction", "Anterior spinal release", "Spinal accessory nerve graft", "Epidural hematoma",
    "Spinal epidural abscess washout", "L4-5 epidural steroid injection", "Epidural blood patch",
    "Adductor and psoas release or transfer", "Femoral nerve repair", "Popliteal cyst excision", "Rectus sheath hematoma",
    "Intrathecal pump", "LP with intrathecal chemotherapy", "Facet block", "Missed SAB, D&C", "PDA clipping", "PDA ligation, L thoracotomy",
    "TAVR", "Transcatheter aortic valve replacement", "MitraClip", "Coarctation repair, L thoracotomy",
    "L lobectomy + isthmusectomy, thyroid", "Perianal abscess, saddle block",
    "T6-9 fusion via thoracotomy", "Splenic artery aneurysm coiling", "Minimally invasive CABG",
  ])
    gives(title, []);
  gives("VATS lung biopsy, MAC infection", [], "Intrathoracic, non-cardiac");
  gives("Craniotomy for epidural hematoma", [], "Intracerebral, open nonvascular");
});

test("S-546: the same words still give the anesthetic and the category where they state it", () => {
  gives("TKA, spinal", ["Spinal"]);
  gives("Lumbar fusion under spinal", ["Spinal"]);
  gives("Spinal for cyst excision", ["Spinal"]);
  gives("Whipple, thoracic epidural, GETA", ["Epidural", "General"]);
  gives("Hematoma evacuation leg, epidural in place", ["Epidural"]);
  gives("Adductor canal block, TKA, spinal", ["Spinal", BLOCK]);
  gives("Interscalene block, rotator cuff repair", [BLOCK]);
  gives("Pyloromyotomy, GA 3 wk old", ["General"]);
  gives("Lung biopsy, MAC", ["MAC / sedation"]);
  gives("Minimally invasive mitral surgery (limited thoracotomy)", [], CPB);
  gives("AVR via mini-thoracotomy", [], CPB);
  gives("VATS wedge, prior CABG", [], "Intrathoracic, non-cardiac");
  gives("Aneurysm clipping", [], "Intracerebral, open vascular");
  gives("STA-MCA bypass", [], "Intracerebral, open vascular");
  gives("Craniotomy, PCOM aneurysm clip", [], "Intracerebral, open vascular");
  gives("Beating heart CABG", [], "Cardiac without CPB");
  gives("Aneurysm coiling", [], "Intracerebral, endovascular");
  gives("AVR, hx TAVR", [], CPB);
});

test("S-546: C/S and CS are a cesarean where they can be nothing else", () => {
  for (const title of ["C/S", "CS", "Repeat C/S", "Repeat CS", "Primary CS for breech", "rLTCS + BTL"]) gives(title, [], CS);
  gives("Spinal for CS", ["Spinal"], CS);
  for (const title of ["CS leak repair", "Colonoscopy, CS", "TKA, CS", "Hysterectomy, prior C/S x2", "Wound C/S sent, foot washout"])
    gives(title, []);
  // Beside an age, two letters may be a patient's initials: nothing is read and nothing is kept.
  assert.equal(parseBoardLine("CS 34F", []), null);
  const list = readCaseList("date,procedure\n2026-12-01,C/S\n2026-12-02,CS\n2026-12-03,Spinal release\n2026-12-04,TAVR", [], ctx);
  assert.deepEqual(list.rows.map((r) => (r.draft.kind === "procedure" ? r.draft.category : "pain")), [CS, CS, undefined, undefined]);
});

test("S-546: a labor epidural is an epidural, a CSE is one technique, and a delivery alone names no anesthetic", () => {
  gives("Labor epidural", ["Epidural"], VD);
  gives("Labor epidural (neuraxial labor analgesia: epidural, CSE, DPE)", ["Epidural"], VD);
  gives("Combined spinal-epidural for labor", ["Combined spinal-epidural"], VD);
  gives("C-section (CSE, a-line)", ["Combined spinal-epidural"], CS);
  gives("Vaginal delivery", [], VD);
  gives("NSVD, epidural declined", [], VD);
  gives("Postpartum tubal ligation, labor epidural", ["Epidural"]);
  gives("Epidural vs c/s", []);
});

test("S-546: no setup on the spine, the nerves or the great vessels starts a case with an anesthetic its name does not give", () => {
  const started = (title: string) => said(caseNamed(title) as Said | undefined);
  for (const title of [
    "Anterior thoracic and thoracolumbar spinal reconstruction (cervicothoracic, transthoracic, transdiaphragmatic; scoliosis)",
    "Anterior spinal release or instrumented fusion for scoliosis (thoracoabdominal approach)",
    "Spinal cord stimulator, intrathecal pump and motor cortex stimulator",
    "Patent ductus arteriosus ligation (thoracotomy, VATS or NICU bedside)",
    "Coarctation of the aorta repair (infant and child, left thoracotomy)",
    "Office dental rehabilitation under GA or deep sedation (children and special-needs patients)",
  ])
    assert.deepEqual(started(title), { anesthesia: [], category: undefined }, title);
});

test("S-546: a patient's initials CS are no cesarean", () => {
  for (const title of [
    "OR 3 0730 CS 67M TKA spinal", "67M CS TKA spinal", "CS TKA spinal", "CS 67M spinal", "CS spinal 67M", "CS, 34F, TKA, spinal",
    "CS spinal, TKA", "TKA, spinal for CS", "Urgent CS hip pinning, spinal", "Stat CS 67M hip pinning, spinal",
  ])
    gives(title, ["Spinal"]);
  for (const title of ["0730 CS 34F lap chole GETA", "Lap chole, GETA for CS", "CS GETA, lap chole", "Urgent CS 34F lap appy GETA"])
    gives(title, ["General"]);
  gives("CS cataract MAC", ["MAC / sedation"]);
  for (const title of ["CS stenosis laminectomy", "CS cardioversion", "Lap chole for CS", "Colonoscopy, propofol for CS", "CS hernia"]) gives(title, []);
  const board = readBoard("OR 3 0730 CS 67M TKA spinal\nOR 4 0800 MB 45F lap chole GETA\nOR 5 0900 repeat C/S 31F spinal", []).lines;
  assert.deepEqual(board.map((l) => l.category), [undefined, undefined, CS]);
  for (const title of [
    "CS twins, spinal", "CS under spinal 30F G2P1", "Repeat CS 32F spinal", "Stat CS 32F spinal", "CS (repeat), spinal", "CS twins, spinal, 32F ASA 2, HTN",
    "Urgent CS for NRFHT, spinal", "Elective CS, spinal",
  ])
    gives(title, ["Spinal"], CS);
  assert.equal(parseBoardLine("0730 CS spinal 32F", [])?.category, CS);
  gives("CS w/ CSE", ["Combined spinal-epidural"], CS);
  gives("CS + BTL, epidural", ["Epidural"], CS);
  gives("Cat 1 CS GETA", ["General"], CS);
  assert.equal(readers.note("Urgent CS for NRFHT, epidural bolus. Two PIVs, PACU after.")?.category, CS);
});

test("S-546: a long line after CS is read at once", () => {
  // Two ways to match one word once made this take longer than a person would wait.
  const took = cpuMs(() => parseBoardLine(`CS ${"spinal, fetal distress 32 F 39 wks G2P1 ".repeat(100)}x`, []));
  assert.ok(took < 5000, `${took} ms`);
});

test("S-546: C/S after an infection, a washing or a sample is a culture", () => {
  for (const title of [
    "Abscess I&D, C/S", "I&D abscess, C/S and gram stain", "UTI c/s", "Foot debridement, C/S", "Knee aspiration, c/s", "67M foot ulcer, C/S", "Septic joint R knee, C/S",
  ])
    gives(title, []);
  gives("Bronchoscopy, BAL c/s, MAC", ["MAC / sedation"]);
  gives("Prior abscess, repeat C/S, spinal", ["Spinal"], CS);
  gives("Failed TOLAC, C/S, epidural", ["Epidural"], CS);
});

test("S-546: an anesthetic in parentheses, or set off from the operation by a dash or slash, is still stated", () => {
  gives("TKA (CSE, spinal 12 mg)", ["Combined spinal-epidural"]);
  gives("C/S (CSE, epidural backup)", ["Combined spinal-epidural"], CS);
  for (const title of ["Interscalene - repair rotator cuff tear", "Interscalene / excision distal clavicle", "Adductor canal - repair patellar tendon", "Interscalene repair rotator cuff"])
    gives(title, [BLOCK]);
  for (const title of ["GA/interscalene/repair rotator cuff", "Adductor canal / reconstruction ACL, GA"]) gives(title, ["General", BLOCK]);
  for (const title of ["Interscalene mass excision", "Femoral nerve repair L", "Spinal anterior release and fusion"]) gives(title, []);
  gives("Hernia GA 38 wk PCA infant", ["General"]);
});

test("S-546: chest surgery keeps its category beside a spine or heart problem", () => {
  for (const title of [
    "VATS for recurrent pneumothorax, Marfan, scoliosis", "R VATS hemothorax washout, T spine fracture", "VATS rib fixation, spine precautions",
    "VATS diaphragm plication, known ASD", "Thoracotomy, hemothorax, VSD", "VATS for chylothorax, thoracic duct ligation after VSD repair",
    "R VATS biopsy, severe scoliosis", "R thoracotomy, spine precautions", "Thoracotomy for GSW chest, spine injury",
  ])
    gives(title, [], "Intrathoracic, non-cardiac");
  for (const title of [
    "Thoracotomy for T8 corpectomy", "Thoracotomy, rib resection, T8 corpectomy", "Thoracotomy for spine exposure", "VATS anterior release for scoliosis",
    "Scoliosis correction via thoracotomy", "Thoracotomy, anterior spine", "Thoracotomy, spine tumor resection", "ASD closure via R thoracotomy",
  ])
    gives(title, []);
});

test("S-546: an open valve for a failed catheter device is on bypass, and a beating heart is off it only where the title leaves it so", () => {
  for (const title of [
    "MVR for failed MitraClip", "MVR, MitraClip explant", "Redo MVR, failed TEER", "Redo AVR for failed TAVR", "AVR for TAVR endocarditis", "Degenerated TAVR, redo AVR",
    "MVR + TAVR explant", "Failed TAVR, open AVR", "TAVR converted to open AVR on CPB", "On pump beating heart CABG", "Beating heart CABG on pump",
    "Beating heart MVR", "Minimally invasive CABG on pump", "On pump minimally invasive CABG",
  ])
    gives(title, [], CPB);
  for (const title of ["Valve in valve TAVR for failed TAVR", "Valve-in-valve for failed TAVR", "TAVR, prior CABG", "Failed MitraClip, redo MitraClip"]) gives(title, []);
  gives("Organ harvest, beating heart donor, GETA", ["General"]);
  gives("Beating heart ASD closure", []);
  for (const title of ["Beating heart CABG, no CPB", "Beating heart CABG, CPB standby", "CABG x3, beating heart"]) gives(title, [], "Cardiac without CPB");
});

test("S-546: a skull plate after an aneurysm is no aneurysm surgery", () => {
  gives("Cranioplasty for prior aneurysm", []);
  gives("Crani for ruptured MCA aneurysm", [], "Intracerebral, open vascular");
  gives("Crani for tumor near aneurysm", [], "Intracerebral, open nonvascular");
});

/** At least these many right, and no more than these wrong answers (a blank is asked, a wrong answer reaches the form). */
function holds(file: string, want: Record<string, { anesthesia: number; category: number; guesses: number }>) {
  const rows = titles(file);
  for (const [name, read] of Object.entries(readers)) {
    const got = score(rows, read);
    const least = want[name];
    const report = `${file} ${name} ${JSON.stringify({ ...got, wrong: undefined })}\n${got.wrong.join("\n")}`;
    assert.ok(got.anesthesia >= least.anesthesia && got.category >= least.category && got.guesses <= least.guesses, report);
  }
}

test("S-546: the tuning set of 153 titles (before: anesthetic 135, 135, 136; category 119, 132, 129; wrong answers 23, 20, 23)", () => {
  // The one wrong answer left is "CABG x4" as on bypass, which plan-heldout4.json labels so.
  holds("typed-titles.tsv", {
    note: { anesthesia: 151, category: 141, guesses: 1 },
    board: { anesthesia: 153, category: 144, guesses: 1 },
    "typed line": { anesthesia: 152, category: 142, guesses: 1 },
  });
});

test("S-546: the held-out set of 105 titles, written and hashed before the rules were opened", () => {
  // Scored once on the frozen change: anesthetic 101, 102, 103; category 90, 91, 92; wrong answers 2, 5, 2 (the old code:
  // 93, 89, 95; 76, 80, 83; 14, 21, 14). Four of those wrong answers were then mended, so it is no longer held out.
  assert.equal(
    createHash("sha256").update(fileText("tests/fixtures/typed-titles-heldout.tsv")).digest("hex"),
    "33a360f0fd086ec7812e1d9f0fad1e826209ea5e0fe3759dfdfda1e813dc8658",
  );
  holds("typed-titles-heldout.tsv", {
    note: { anesthesia: 101, category: 91, guesses: 1 },
    board: { anesthesia: 102, category: 94, guesses: 1 },
    "typed line": { anesthesia: 103, category: 93, guesses: 1 },
  });
});

test("S-546: C/S is no cesarean where it is a C-spine, a consult, or beside an age no mother has", () => {
  for (const title of [
    "C/S fusion C5-6, GETA", "Posterior C/S fusion C3-T1, GETA", "ACDF, c/s myelopathy, GETA", "MRI C/S T/S L/S, GETA", "ORIF femur, c/s not cleared, GETA",
    "Facial fx ORIF, c/s precautions, GETA", "Trauma ex lap, C/S collar, GETA", "C/S disc replacement, GETA", "Cardiology c/s, lap chole GETA",
    "Hip ORIF, cards c/s, GETA", "81F C/S, GETA", "67 year old male C/S, GETA", "M67 C/S, GETA", "67yo gentleman, C/S, GETA",
  ])
    gives(title, ["General"]);
  for (const note of ["55F R hip fx ORIF\nPMH HTN, CAD\nCards c/s: low risk, proceed\nPlan GETA", "48F MVC, femur IMN\nC/S not cleared, collar on\nPlan GETA"])
    assert.equal(readers.note(note)?.category, undefined, note);
});

test("S-546: a cesarean stays one beside a past infection or sample, a spine history or a consult of its own", () => {
  for (const title of [
    "Hx UTI, C/S, spinal", "Prior wound infection, C/S, spinal", "Hx breast biopsy, C/S, spinal", "Septic chorio, C/S, spinal", "Abscess drained, urgent C/S, spinal",
    "C/S, scoliosis s/p fusion, spinal", "C/S, prior ACDF, spinal", "C/S spinal, cardiology aware", "C/S spinal, MRI c/s normal", "General surgery standby, C/S, spinal",
  ])
    gives(title, ["Spinal"], CS);
  gives("General anesthesia C/S", ["General"], CS);
});

test("S-546: a past obstetric problem does not take the delivery, nor a planned TAVR the carotid, nor a short artery name the aneurysm", () => {
  for (const title of ["Hx PPH, labor epidural", "Prior postpartum depression, labor epidural", "G3P2 hx retained placenta, labor epidural"]) gives(title, ["Epidural"], VD);
  gives("PPH, labor epidural", ["Epidural"]);
  gives("CEA, TAVR next month, GETA", ["General"], "Major vessel, open");
  for (const title of ["AComA clipping, GETA", "PICA clipping, GETA", "SAH clipping, GETA", "A-comm clipping, GETA"]) gives(title, ["General"], "Intracerebral, open vascular");
  gives("PDA clipping, GETA", ["General"]);
});

test("S-546: weeks of a pregnancy are no anesthetic and no patient's age", () => {
  for (const title of ["C/S GA 32 wks, spinal", "C/S GA 28+3 weeks, spinal", "C/S 39 wks, spinal"]) {
    gives(title, ["Spinal"], CS);
    assert.equal(parseBoardLine(title, [])?.ageBand, undefined, title);
    assert.equal(readCapture(title, []).parsed.fields.ageBand, undefined, title);
  }
  gives("Lap appy, GA 24 wks", []);
  assert.equal(parseBoardLine("32F C/S 39 wks, spinal", [])?.ageBand, "12 to <65 years");
  assert.equal(parseBoardLine("Pyloromyotomy 5 wk GETA", [])?.ageBand, "<3 months");
  assert.equal(parseBoardLine("Hernia 20 wks old GETA", [])?.ageBand, "3 months to <3 years");
});

test("S-546: a mother's name before the weeks of her pregnancy is removed, as before an age (D-07)", () => {
  // Invented names.
  for (const title of ["C/S Ormond 39 wks spinal", "0730 C/S, Quillon, 38 weeks, spinal", "Labor epidural Tikva Ormond 39 wks", "Cerclage Fenwick 14 wks spinal", "Lap appy Ormond 24 wks pregnant GETA"]) {
    const kept = [parseBoardLine(title, [])?.label, readCapture(title, []).parsed.clean, ...readCapture(title, []).rows.map((r) => r.label)].join(" | ");
    assert.doesNotMatch(kept, /Ormond|Quillon|Tikva|Fenwick/, title);
  }
  assert.equal(parseBoardLine("C/S Ormond 39 wks spinal", [])?.category, CS);
});

test("S-546: C/S is a cesarean only where the line shows one; anywhere else the category is left open", () => {
  for (const title of [
    "C/S PSIF, GETA", "C/S A/P fusion, GETA", "Laminectomy C/S, GETA", "C/S trach, GETA", "C/S neck dissection, GETA", "C/S I&D epidural abscess, GETA",
    "Trauma c/s, ex lap GETA", "Lap chole GETA, c/s called", "C/S 9 yo, GETA", "C/S F 72, GETA", "C/S 72 yo, GETA", "26F MVC C/S, GETA", "C/S surgery GETA",
  ])
    gives(title, ["General"]);
  for (const title of [
    "C/S renal failure pt, spinal", "C/S psych hx, spinal", "C/S cards following, spinal", "OB anesthesia C/S, spinal", "C/S positive COVID, spinal",
    "C/S for breech 1.60 m, spinal", "C/S spinal, male, 12:30",
  ])
    gives(title, ["Spinal"], CS);
  for (const title of ["0730 C/S 30F GETA", "C/S Dr. Patel 30F GETA", "C/S under GA, 33F", "Repeat C/S pulm HTN, GETA"]) gives(title, ["General"], CS);
});

test("S-546: weeks since an event, of a lost pregnancy or at a baby's birth are no age, so the resident is asked", () => {
  for (const title of ["D&C 9 wks, MAC", "Ectopic 7 wks, GETA", "6 wks postop, knee MUA, MAC", "PDA ligation 25 wk preemie, GETA", "Labor epidural, IOL 39 wks", "PPROM 30 wks, epidural"]) {
    assert.equal(parseBoardLine(title, [])?.ageBand, undefined, title);
    assert.equal(readCapture(title, []).parsed.fields.ageBand, undefined, title);
  }
  assert.equal(parseBoardLine("8 wk M hernia, spinal", [])?.ageBand, "<3 months");
  assert.equal(parseBoardLine("20 wk infant cranio, GETA", [])?.ageBand, "3 months to <3 years");
  assert.equal(parseBoardLine("16 week old VSD repair, GETA", [])?.ageBand, "3 months to <3 years");
});

test("S-546: a clip on a tube or a duct is no brain vessel's, whatever the patient had before", () => {
  for (const title of ["Hx SAH, tubal clipping, GETA", "Renal artery aneurysm clipping, GETA", "Unruptured renal aneurysm clipping, GETA"]) gives(title, ["General"]);
});
