/**
 * S-700, S-703, S-705, S-707, S-708, S-709: what the names readers take out of a line and whom they take for the attending.
 * Drug names stay, a second check finds nothing new, a doctor of another team is not the attending, and Siri and the case's
 * own note are read as the capture sheet is. Synthetic lines and names only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "./helpers/assertGuard.cjs";
import { readBoard } from "../content/acgme/board";
import type { AcgmeCase } from "../content/acgme/caseModel";
import { parsePlanText } from "../content/acgme/parsePlan";
import { cleanPrivateFields } from "../content/acgme/quickLog";
import { toInboxItems } from "../content/acgme/siriInbox";
import { catalog } from "../content/catalog";
import { readCapture } from "../features/capture/readCapture";
import { noteToKeep } from "../services/captureNote";
import { deidentify } from "../utils/deidentify";
import { givenNames, surnameWords } from "../utils/givenNames";

const STAFF = ["Lee", "Kim", "Walsh", "Okafor", "Nguyen"];
const clean = (text: string) => deidentify(text, STAFF).clean;
const siri = (text: string) => toInboxItems([{ id: "a", text, capturedAt: "2026-12-24T12:00:00Z", capturedOn: "2026-12-24" }], new Set(), STAFF)[0];
const own = (note: string) => cleanPrivateFields({ note } as AcgmeCase, STAFF);
const kept = (text: string) => noteToKeep({ into: "", text, saving: false }, STAFF);
/** Whom the capture sheet, its rows and a typed plan take for the attending. */
const attendings = (text: string) => {
  const read = readCapture(text, STAFF);
  return [read.parsed.plan.attending, ...read.rows.map((r) => r.attending), parsePlanText(text, STAFF).plan.attending].map((a) => a || undefined);
};

test("S-700: the name of every drug in the Library stays after \"with\" and in a list", () => {
  const drugs = [...new Set(catalog.filter((e) => e.kind === "drug").flatMap((e) => [e.title, ...(e.aliases ?? [])]))].map((d) => d[0].toUpperCase() + d.slice(1));
  assert.ok(drugs.length > 100);
  for (const drug of [...drugs, "Ropivacaine", "Bupivacaine", "Lidocaine", "Dexmedetomidine", "Bougie"])
    for (const text of [`TIVA with ${drug}`, `Ondansetron, ${drug}`, `${drug}, Ondansetron`, `Propofol 2 mg/kg, ${drug}, Rocuronium`]) assert.equal(clean(text), text);
  for (const text of ["Adductor canal block with Ropivacaine", "Mac 4 with Bougie", "Rocuronium, Ondansetron"]) {
    assert.equal(clean(text), text);
    assert.equal(readCapture(text, STAFF).parsed.clean, text);
    assert.equal(kept(text), text);
  }
});

test("S-700: a person beside a drug still goes, and no drug word is a listed name", async () => {
  for (const [text, want] of [
    ["with Dr Smith", "with [NAME]"],
    ["Smith, John", "[NAME]"],
    ["with Henrik Ropivacaine", "with [NAME] Ropivacaine"],
    ["TIVA with Maria Fentanyl", "TIVA with [NAME] Fentanyl"],
    ["Fentanyl, Hollis", "Fentanyl, [NAME]"],
    ["Pt Maria Fentanyl 50", "[NAME] Fentanyl 50"],
    ["Pt Fentanyl Maria Gomez", "Pt Fentanyl [NAME]"],
  ])
    assert.equal(clean(text), want);
  // The first name of a saved attending is not enough to keep it beside a drug.
  assert.equal(deidentify("with Priya, Propofol", ["Priya Raman"]).clean, "with [NAME], Propofol");
  const { drugWords } = await import("../utils/setupWords");
  assert.deepEqual([...drugWords].filter((w) => givenNames.has(w) || surnameWords.has(w)), []);
});

test("S-703: a second pass over a cleaned text changes nothing", () => {
  for (const [text, want] of [
    ["from Boston 12/3/26", "from [PLACE] [DATE]"],
    ["Mr. Hollis Dec 4 TKA", "[NAME] [DATE] TKA"],
    ["from   Boston     12/3/26", "from   [PLACE]     [DATE]"],
    ["BP 3/4/1960 120 80 72", "BP [DATE] 120 80 72"],
  ])
    assert.equal(clean(text), want);
  // Every pair and triple of these parts.
  const parts = ["from Boston", "in Elkton", "Harlan County", "12/3/26", "Dec 4", "MRN 1234567", "555-123-4567", "94F", "Mr. Hollis", "with Henrik", "Pt Maria Gomez", "lap chole", "Hollis, John"];
  for (const a of parts)
    for (const b of parts)
      for (const c of ["", ...parts]) {
        const once = deidentify(`${a} ${b} ${c}`.trim()).clean;
        assert.equal(deidentify(once).clean, once, `${a} ${b} ${c}`);
      }
});

test("S-703: each thing found keeps its own place in the typed text", () => {
  const text = "from   Boston     12/3/26   Mr. Hollis   Dec 4";
  const { findings } = deidentify(text);
  assert.deepEqual(findings.map((f) => f.text), ["Boston", "12/3/26", "Mr. Hollis", "Dec 4"]);
  for (const f of findings) assert.equal(text.slice(f.start, f.end), f.text);
});

test("S-705: a doctor of another team, another day or the patient's family is not the attending", () => {
  for (const text of [
    "Cardiology: Dr. Walsh. 60M ex lap GETA",
    "Pulm: Dr. Walsh. 60M ex lap GETA",
    "Referred by Dr. Walsh, 60M ex lap GETA",
    "60M ex lap GETA. Follows with Dr. Walsh",
    "60M ex lap GETA. Per Dr. Walsh hold the ACEi",
    "Previous attending Dr. Walsh, 60M ex lap GETA",
    "CABG 60M GETA Kim (surgeon)",
    "CABG 60M GETA, Dr. Kim (cardiology)",
    "33F D&C MAC, daughter of Dr. Lee",
  ])
    for (const who of attendings(text)) assert.equal(who, undefined, text);
  assert.doesNotMatch(readCapture("pt w/ Lee 45F TKA", STAFF).parsed.clean, /Lee/);
  assert.equal(readCapture("33F D&C MAC, daughter of Dr. Lee", STAFF).parsed.clean, "33F D&C MAC, daughter of Dr. [NAME]");
  // None of the saved ones either: the board offers no name it was not given.
  for (const text of ["Cardiology: Dr. Novak. 60M ex lap GETA", "Surgeon: Dr. Novak 60M ex lap GETA"]) assert.ok(!readBoard(text, STAFF).lines[0].attending, text);
});

test("S-705: this case's attending is still read beside them", () => {
  for (const [text, who] of [
    ["CABG 60M GETA Kim (surgeon), staff Dr. Lee", "Lee"],
    ["45F TKA spinal. Kim, surgeon. Attending: Lee", "Lee"],
    ["Previous attending Dr. Kim. Attending Dr. Walsh. 60M CABG GA", "Walsh"],
    ["Cardiology: Dr. Walsh. 60M ex lap GETA with Dr. Lee", "Lee"],
    ["Discussed with Dr. Lee. 60M ex lap GETA", "Lee"],
    ["Supervised by Dr. Lee. 60M ex lap GETA", "Lee"],
    ["Anesthesiology: Dr. Lee. 60M ex lap GETA", "Lee"],
    ["EGD MAC 60M Kim, GI", "Kim"],
    ["45F TKA spinal pt with Dr. Lee", "Lee"],
  ])
    for (const got of attendings(text)) assert.equal(got, who, text);
});

test("S-707: Siri and the case's own note lose the names the capture sheet does", () => {
  for (const [text, want] of [
    ["0715 / TANAKA, ERIC / 58M / lap chole", "0715 / [NAME] / 58M / lap chole"],
    ["lap chole vandermeer 45f", "lap chole [NAME] 45f"],
    ["45F TKA spinal Dr. Lee, HOLLIS JUNE", "45F TKA spinal Dr. Lee, [NAME]"],
  ]) {
    const [spoken, note] = [siri(text), own(text)];
    assert.deepEqual([spoken.clean, spoken.removed], [want, "1 name"]);
    assert.deepEqual([note.case.note, note.findings], [want, [{ type: "NAME" }]]);
  }
});

test("S-707: a note with nothing to take out stays as it was typed, and a tag in it is no new finding", () => {
  for (const text of [
    "ORIF Distal Radius 45F",
    "Dr. Lee asked for 15 mg bupi;  second   stick good",
    "Dr. Lee prefers LMA. Hypotensive after induction, responded to phenylephrine",
    "TKA. Dr. Lee gave bupi",
    "[NAME] for TKA with Dr. Lee",
  ])
    assert.deepEqual([own(text).case.note, own(text).findings], [text, []]);
  assert.deepEqual(own("[NAME], lap chole vandermeer 45f").findings, [{ type: "NAME" }]);
});

test("S-707: a board's heading row is read there and in a typed plan", () => {
  for (const [gap, first] of [[" / ", "Time"], [" | ", "Time"], ["\t", "Room"]]) {
    const board = (who: string) => [[first, who, "Age", "Procedure"], ["0730", "KIM", "33F", "D&C"]].map((row) => row.join(gap)).join("\n");
    for (const who of attendings(board("Surgeon"))) assert.equal(who, undefined, board("Surgeon"));
    assert.equal(parsePlanText(board("Attending"), STAFF).plan.attending, "Kim");
    // Under "Patient" he is the patient, so his name goes.
    for (const text of [siri(board("Patient")).clean, own(board("Patient")).case.note, parsePlanText(board("Patient"), STAFF).clean]) assert.doesNotMatch(text!, /KIM/);
    assert.doesNotMatch(own(board("Patient").replace("KIM", "HOLT, J")).case.note!, /HOLT|J\b/);
  }
});

test("S-708: the patient before \"is a 42 yo\", an attending nobody saved and a patient's cell are out of the label and the note", () => {
  for (const [text, name] of [
    ["Priya is a 42 yo F for lap chole", /priya/i],
    ["Priya was a 42 y/o F for lap chole", /priya/i],
    ["Priya is 34M for ex lap", /priya/i],
    ["Lee is 45F for ex lap", /\blee\b/i],
    ["35M tka petrov with Dr. Nguyen", /petrov/i],
    ["1300 - Ormond, R - lap chole - GA", /ormond|, r\b/i],
    ["33F / lindqvist, m / ORIF ankle", /lindqvist|, m\b/i],
    ["lee, x 71 y/o m cabg", /\blee\b|\bx\b/i],
    ["PRIYA MARSH\t45F\tTKA\tGETA", /priya|marsh/i],
    ["45F TKA spinal Staff: Novak", /novak/i],
    ["45f tka spinal staff: novak", /novak/i],
    ["45F TKA spinal Novak, M.D.", /novak/i],
    ["0730  ROSS HOLT-REYES  LAP CHOLE  GETA", /ross|holt|reyes/i],
    ["attending: lee\ttanaka, g\tTKA", /tanaka|, g\b/i],
    ["Baby girl Lee 3 day old TEF repair", /\blee\b/i],
  ] as const) {
    const read = readCapture(text, STAFF);
    for (const out of [read.parsed.clean, ...read.rows.map((r) => r.label), ...readBoard(text, STAFF).lines.map((l) => l.label), kept(text), siri(text).clean, own(text).case.note!]) assert.doesNotMatch(out, name, `${text} -> ${out}`);
  }
  assert.deepEqual(attendings("attending: lee\ttanaka, g\tTKA"), ["Lee", "Lee", "Lee"]);
  assert.equal(clean("Next is a 42 yo F for lap chole"), "Next is a 42 yo F for lap chole");
  assert.equal(readCapture("45F TKA spinal Staff: Novak", STAFF).parsed.asked, true);
  assert.equal(kept("Baby girl Lee 3 day old TEF repair"), "Baby [NAME] 3 day old TEF repair");
});

test("S-709: the last word of a title stays when it says how the patient is", () => {
  const words =
    "afebrile aphasic delirious hoarse messy pancytopenic parkinsonian shortstay tricky vaper veneers contactlenses hearingaids squeezable leukopenic dysphasic " +
    "dysphagic paretic ataxic apraxic lethargic somnolent underweight diaphoretic toothless hearingaid piercings tattoos braids wig daycase wheezy croupy runny " +
    "stridorous parous syncopal aphonic dysphonic anosmic aneuploid febrile septic hypoxic anemic comatose confused demented smoker dentures bridge redo prone";
  for (const w of words.split(" "))
    for (const text of [`lap chole ${w} 62f`, `Hernia repair ${w}, 45M`]) {
      const read = readCapture(text, STAFF);
      assert.ok(read.parsed.clean.includes(w) && read.rows[0].label.includes(w), text);
    }
});

test("S-709: the operation at the start of a line stays, and a patient there still goes", () => {
  for (const [text, want, label] of [
    ["Lapchole Lee 45F GETA", "Lapchole Lee 45F GETA", "Lapchole GETA"],
    ["Lapchole Hollis 45F GETA", "Lapchole [NAME] 45F GETA", "Lapchole GETA"],
    ["Norwood 5 day old GETA", "Norwood 5 day old GETA", "Norwood GETA"],
    ["Norwood 5 day old TEF repair", "[NAME] 5 day old TEF repair", "TEF repair"],
    ["Norwood 45F GETA", "[NAME] 45F GETA", "GETA"],
    ["long arm cast 6M", "long arm cast 6M", "long arm cast"],
    ["TKA Long 45M", "TKA [NAME] 45M", "TKA"],
  ]) {
    const read = readCapture(text, STAFF);
    assert.deepEqual([read.parsed.clean, read.rows[0]?.label], [want, label], text);
  }
});

/** Every text Gas keeps or shows of a line. */
const outputs = (text: string) => {
  const read = readCapture(text, STAFF);
  return { sheet: read.parsed.clean, labels: [...read.rows.map((r) => r.label), ...readBoard(text, STAFF).lines.map((l) => l.label)].join("\n"), kept: kept(text), siri: siri(text).clean, own: own(text).case.note! };
};
const gone = (text: string, name: RegExp) => {
  for (const [where, out] of Object.entries(outputs(text))) assert.doesNotMatch(out, name, `${where}: ${text} -> ${out}`);
};

test("S-700: a patient whose surname is a word of a drug's name still goes", () => {
  for (const text of [
    "Mrs. Blocker 64F TKA spinal",
    "Pt Blocker 64M TKA spinal",
    "TKA spinal for Mr. Blocker",
    "Mr. Blocker refused the block",
    "son of Mrs. Blocker, 6M T&A",
    "Saw Mrs. Patch in preop",
    "patient name: Dan Blocker",
    "Seen with Helen Patch today",
    "Mrs. Patch 64F TKA spinal",
    "Blocker, Dan 64M TKA spinal",
    "PATCH, HELEN 64F TKA",
    "Mr. Gas 45M EGD",
    "Mrs. Albumin 64F TKA spinal",
    "Name: Patch, Helen",
    "with Helen Patch, Propofol 100",
  ]) {
    gone(text, /blocker|patch|\bgas\b|albumin|\bdan\b|helen/i);
    assert.doesNotMatch(clean(text), /blocker|patch|\bgas\b|albumin|\bdan\b|helen/i, text);
  }
  // Beside its drug the same word is the drug's, and a drug after a titled name is none of it.
  for (const text of ["TIVA with Tranexamic Acid", "Induced with Laughing Gas"]) assert.equal(clean(text), text);
  assert.equal(clean("Mr. Dan Blocker Fentanyl 50"), "[NAME] Fentanyl 50");
});

test("S-708: a thing or an event before \"is\" and a number is no person", () => {
  for (const text of [
    "Surgery was 3 weeks ago, port still in place.",
    "Covid was 3 weeks ago, mild cough.",
    "Stroke was 3 months ago, residual left weakness.",
    "Delivery was 5 days ago, blood patch today.",
    "Last dose of Eliquis was 2 days ago.",
    "Plavix was 5 days ago",
    "Foley is 16 F, urine clear.",
    "Foley is 16F, urine clear.",
    "Foley is a 16 F",
    "Tube was a 28 F",
    "Sheath is 9 F in the right IJ.",
    "Swan is 7 F",
    "Headache is 3 days old",
    "Pacemaker is 4 years old",
    "Emergence was 5 m, smooth",
    "Room was 68 F",
    "Symptoms were 2 weeks, improving.",
    "Lee was 5 days ago",
  ]) {
    assert.equal(clean(text), text);
    assert.deepEqual([own(text).case.note, own(text).findings], [text, []]);
  }
  for (const [text, name] of [
    ["Quill is 39f for D&C", /quill/i],
    ["Grace is 24 F for TKA", /grace/i],
    ["Priya was 3 days old", /priya/i],
    ["Hollis is 45 years old, lap chole", /hollis/i],
    ["Stone is 45F for TKA", /stone/i],
    ["Swan is 61F for TKA", /swan/i],
    ["Lee is 34 F for ex lap", /\blee\b/i],
  ] as const)
    gone(text, name);
});

test("S-705: a line that labels him the attending is believed, whatever stands after his name", () => {
  for (const [text, who] of [
    ["CABG 60M GETA attending: Lee (cards)", "Lee"],
    ["Crani 60M GETA attending Dr. Kim (neuro)", "Kim"],
    ["45F TKA spinal staff: Lee (cards)", "Lee"],
    ["Attending Dr. Lee, CRNA. 45F TKA", "Lee"],
    ["45F TKA attending Lee, student", "Lee"],
  ])
    for (const got of attendings(text)) assert.equal(got, who, text);
  // One nobody saved: his name is out of the label, and the board offers it.
  assert.doesNotMatch(outputs("CABG 60M GETA attending: Novak (cards)").labels, /novak/i);
  assert.equal(readBoard("CABG 60M GETA attending Dr. Novak (neuro)", STAFF).lines[0].attending, "Novak");
});

test("S-705: \"per\" and \"seen by\" may name this case's attending, so the resident is asked", () => {
  for (const text of [
    "45F TKA spinal per Dr. Lee",
    "45F TKA, plan per Dr. Lee: spinal",
    "45F TKA GETA per staff Lee",
    "45F TKA. Seen by Dr. Lee in preop. Spinal",
    "45F TKA. Evaluated by attending Dr. Lee",
    "45F TKA, seen by Kim",
    "45F TKA spinal per Dr. Novak",
  ]) {
    for (const who of attendings(text)) assert.equal(who, undefined, text);
    assert.equal(readCapture(text, STAFF).parsed.asked, true, text);
  }
  assert.equal(readCapture("45F TKA. Referred by Dr. Lee", STAFF).parsed.asked, false);
  for (const got of attendings("45F TKA, seen by Kim, attending Lee")) assert.equal(got, "Lee");
});

test("S-705: a patient with a saved surname beside a service is out of every text", () => {
  for (const text of [
    "ENT: Lee 45F T&A GETA",
    "0730 ENT: LEE 45F T&A GETA",
    "GI: Lee, 60M colonoscopy MAC",
    "Lee (GI) 60M EGD",
    "Lee (ENT) 45F T&A GETA",
    "Follow up: Lee 45F PDPH",
    "Requested by Lee 45F epidural",
    "Lee, consult, 45F epidural",
    "0730 GI: Lee | EGD | 45F | Kim",
    "Lee (GI) | EGD | 45F | Kim",
    "GI: Lee | 45F | EGD | MAC",
  ])
    gone(text, /\blee\b/i);
  for (const got of attendings("0730 GI: Lee | EGD | 45F | Kim")) assert.equal(got, "Kim");
  // A doctor by his title, and the surgeon, are staff and stay.
  for (const text of ["Requested by Dr. Kim 45F epidural", "Kim (surgeon) 60M CABG GETA"]) assert.match(own(text).case.note!, /Kim/);
});

test("S-709: a surname that ends like a clinical word goes", () => {
  for (const [name, line] of [
    ["Demic", "hernia repair Demic 45M"],
    ["Demic", "45M TKA Demic"],
    ["Demic", "lap chole demic 45m"],
    ["Demic", "Baby girl Demic 5 day old TEF repair"],
    ["Demic", "0730 | EGD | Demic | 34F | GA | staff Lee"],
    ["Stepenic", "lap chole Stepenic 45F"],
    ["Muharemic", "45M TKA Muharemic"],
    ["Selemic", "hernia repair Selemic 45M"],
  ])
    gone(line, new RegExp(name, "i"));
  for (const w of "neutropenic thrombocytopenic osteopenic bacteremic acidemic ischemic hyperkalemic hypovolemic septicemic hyponatremic leukemic thalassemic viremic uremic polycythemic hyperlipidemic hypoxemic azotemic hypoglycemic".split(" "))
    assert.ok(readCapture(`ex lap ${w} 62f`, STAFF).rows[0].label.includes(w), w);
});

test("S-709: a newborn named Norwood goes where the line says more than the anesthetic", () => {
  for (const after of ["MRI", "central line", "echo", "ECMO", "ABR", "consult", "add on", "GETA MRI", "with echo", "GETA Dr. Lee echo", "GETA NICU", "GETA Dr. Novak echo"])
    for (const age of ["5 day old", "3 wk old"]) {
      const { sheet, labels } = outputs(`Norwood ${age} ${after}`);
      assert.doesNotMatch(`${sheet}\n${labels}`, /norwood/i, after);
    }
  for (const after of ["GETA", "M GETA", "3.2 kg GETA", "GETA with Dr. Lee", "GETA staff Lee"]) assert.match(readCapture(`Norwood 5 day old ${after}`, STAFF).rows[0].label, /^Norwood/, after);
});

test("S-707: what the attending does is no name, and a small-letter surname after him is", () => {
  for (const verb of ["likes ketamine 20 mg up front.", "likes ketamine 4 before induction", "loves LMA", "hates nitrous", "insists on two IVs", "thinks we should wait", "likes spinals for TKA", "really hates succinylcholine", "came in for emergence", "began with ketamine"]) {
    const text = `Dr. Lee ${verb}`;
    assert.deepEqual([own(text).case.note, siri(text).clean], [text, text]);
  }
  for (const text of ["dr. lee petrakis tka 45m", "dr. lee petrakis 45m tka", "dr. lee petrakis tka", "0730 dr. lee petrakis redo hernia repair geta", "dr. lee petrakis for tka", "staff: lee\tpetrakis\t53 y/o M"]) gone(text, /petrakis/i);
});

test("S-707: a word of the case after the attending, the patient and the age stays, and \"a\" is no initial", () => {
  for (const [text, want] of [
    ["0730\twith Dr. Lee\tNovak, P\t21 M\tex lap", "0730\twith Dr. Lee\t[NAME]\t21 M\tex lap"],
    ["07:15  Dr. Lee  Hernandez, E  67yo M  ex lap", "07:15  Dr. Lee  [NAME]  67yo M  ex lap"],
    ["Case with Lee, a 45F TKA", "Case with Lee, a 45F TKA"],
  ])
    assert.deepEqual([readCapture(text, STAFF).parsed.clean, own(text).case.note], [want, want]);
  gone("Lee, a 45F for TKA", /\blee\b/i);
});

test("S-700: Blocker or Patch alone between the operation and the age is the patient", () => {
  for (const text of ["EGD Blocker 59F", "thyroidectomy Blocker 47F", "hernia repair Blocker 66F", "hernia repair Patch 66F"])
    for (const kept of [own(text).case.note!, readCapture(text, STAFF).parsed.clean]) assert.doesNotMatch(kept, /blocker|patch/i, text);
  assert.match(own("VATS Bronchial Blocker 45M").case.note!, /Bronchial Blocker/);
});
