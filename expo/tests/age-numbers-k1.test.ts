/**
 * K1 (S-819, S-820, S-816, S-751 to S-758, S-809, S-428, S-696, S-654): whose an age or a weight is, and since when, on every way
 * into a case. All lines are invented. tests/fixtures/ages-weights-k1.json holds each row's own lines and the lines that must stay,
 * with the answers written by hand ("readers": lines two readers of this change wrote); `asked` marks the fields that stay empty, so that
 * the resident is asked.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "./helpers/assertGuard.cjs";
import { clearAge, planFromLines } from "../content/acgme/board";
import { ownAges, weightSaid } from "../content/acgme/parsePlan";
import { plannedForLog } from "../content/acgme/planToCase";
import { toInboxItems } from "../content/acgme/siriInbox";
import { caseMeasures } from "../content/caseSizing";
import { addPersonalItem, enrichFromPlan, fromPlanned, startFromPlan, startFromText, withTyped, type GasCase } from "../content/caseWorkspace";
import { firstDetailBuildText } from "../content/firstDetail";
import { readCapture, readOnto } from "../features/capture/readCapture";
import lines from "./fixtures/ages-weights-k1.json";

type Line = { door: string; on?: string; text: string; first?: string; truth: { kg?: number | null; months?: number | null; band?: string | null; tech?: string[] }; asked?: string[] };
const DAY = "2026-12-01", NOW = new Date(0);
const CTX = { today: DAY, yearInProgram: 1 as const, site: "Main OR", attending: "Usual" };
const none = () => undefined, same = (x: string) => x;
const START: Record<string, (text: string) => GasCase | null | undefined> = {
  typed(text) {
    const { parsed } = readCapture(text, []);
    const started = startFromText(parsed.clean, DAY, { yearInProgram: 1, site: "" }, [], "c", NOW, none, same, () => [], text);
    return started && withTyped(started.case, parsed.fields);
  },
  note(text) {
    const { parsed } = readCapture(text, [], { kind: "note" });
    const planned = plannedForLog(parsed, {}, CTX, DAY, new Set());
    return { ...fromPlanned(planned, NOW), ...startFromPlan(planned.draft, parsed, "plan", "c", NOW, none, same) } as GasCase;
  },
  board(text) {
    const [planned] = planFromLines(readCapture(text, [], { kind: "board" }).rows, DAY, { yearInProgram: 1, site: "" });
    return planned && fromPlanned(planned, NOW);
  },
};
const add = (c: GasCase, text: string) => enrichFromPlan(c, readOnto(c, readCapture(text, [], { kind: "note" }), text), "plan", NOW, none, same).case;

/** What the case page shows; `tech` where the way in reads it. */
function shown({ door, on = "typed", text, first = "" }: Pick<Line, "door" | "on" | "text" | "first">) {
  if (door === "siri" || door === "build") {
    const f = door === "siri" ? toInboxItems([{ id: "1", text, capturedAt: NOW.toISOString(), capturedOn: DAY }], new Set())[0]?.fields : firstDetailBuildText(text, [])?.parsed.fields;
    return { band: f?.ageBand ?? null, tech: f?.anesthesia ?? [] };
  }
  const page = START[START[door] ? door : on](START[door] ? text : first);
  if (!page) return { kg: null, months: null, band: null, tech: [] };
  const c = door === "add" ? add(page, text) : door === "own" ? addPersonalItem(page, text, [], NOW).case : door === "planform" ? { ...page, planForm: { notes: { patient: text } } as GasCase["planForm"] } : page;
  const m = caseMeasures(c), owed = (c.asks ?? []).some((a) => a.field === "ageBand");
  const tech = START[door] && door !== "board" ? readCapture(text, [], door === "note" ? { kind: "note" } : {}).parsed.fields.anesthesia : (c.draft as { anesthesia?: string[] }).anesthesia;
  return { kg: m.weightKg ?? null, months: m.ageMonths ?? null, band: owed ? null : (c.draft?.ageBand ?? null), tech: tech ?? [] };
}

for (const [row, own] of Object.entries(lines as unknown as Record<string, Line[]>))
  test(`${row}: its own lines and those that must stay give the patient's numbers, or ask`, () => {
    const off: string[] = [];
    for (const line of own) {
      const got = shown(line) as Record<string, unknown>;
      for (const [field, truth] of Object.entries(line.truth)) {
        const want = line.asked?.includes(field) ? null : truth, has = got[field];
        const right = typeof want === "number" && typeof has === "number" ? Math.abs(want - has) < 0.11 : JSON.stringify(has) === JSON.stringify(want);
        if (!right) off.push(`${line.door}: ${JSON.stringify([line.first, line.text])} ${field}: ${JSON.stringify(has)}, not ${JSON.stringify(want)}`);
      }
    }
    assert.deepEqual(off, []);
  });

/** The same line typed and as a note: weight, months, both undefined where the resident is asked. */
function reads(all: readonly (readonly [text: string, kg: number | null, months: number | null])[]) {
  const off: string[] = [];
  for (const [text, kg, months] of all)
    for (const door of ["typed", "note"]) {
      const got = shown({ door, text });
      if (got.kg !== kg || got.months !== months) off.push(`${door}: ${text}: ${got.kg}, ${got.months}`);
    }
  assert.deepEqual(off, []);
}

test("K1: how long, since when and at what age are no age of the patient now", () => {
  reads([
    ["smoker for 45 yrs, TKA 62M 90 kg", 90, 744], ["TKA 62M, knee pain x 2 yrs, 90 kg", 90, 744], ["45F lap chole 70 kg, menopause at 51 yo", 70, 540],
    ["6 yo dental, autism, dx at 3 yo, 22 kg", 22, 72], ["TKA 62M 90 kg, T&A at age 6", 90, 744], ["hernia repair ex 27 wk now 5 mo 5 kg", 5, 5],
    // Alone they may be the patient's own.
    ["TKA HTN DM 62 y 80 kg", 80, 744], ["OSA 8 y T&A 30 kg", 30, 96], ["CABG hx DM 71y 88 kg", 88, 852], ["TKA smoker 62 y 90 kg", 90, 744], ["colonoscopy at age 50, 80 kg", 80, 600],
  ]);
});

test("K1: one number pattern for every way an age is written", () => {
  reads([
    ["87yoM hip fx 60 kg", 60, 1044], ["24yoF lap chole 60 kg", 60, 288], ["4yoF T&A 17 kg", 17, 48], ["2.5yo M tubes 13.5 kg", 13.5, 30], ["craniotomy 5.5 yo 20 kg", 20, 66],
    ["3.5 mo hernia repair 6 kg", 6, 3], ["TKA 62.5 yo 90 kg", 90, 750], ["24m F ear tubes 12 kg", 12, 24], ["dental rehab 29 m/o F 12 kg", 12, 29], ["TEF repair 3 do 3 kg", 3, 0],
    // No age: a room, a weight, a lab.
    ["room 3 do first, TKA 60M 80 kg", 80, 720], ["CABG 64.5 kg 71M", 64.5, 852], ["BMI 31.5 45M TKA 90 kg", 90, 540],
  ]);
  // A spoken number is whole or not read.
  for (const text of ["callum cook thirty two year old man", "callum cook thirty two year old man for a knee"])
    for (const door of ["typed", "note", "siri", "build"]) assert.notEqual(shown({ door, text }).band, "3 months to <3 years", `${door}: ${text}`);
  assert.equal(shown({ door: "typed", text: "two year old boy tubes" }).band, "3 months to <3 years");
});

test("K1: of two ages the one with its sex is the patient's, or the resident is asked", () => {
  reads([
    ["72F TKA spinal, smoker 40 y", null, 864], ["62M asa 3 TKA, 40 y ESRD", null, 744], ["EGD 45 yo M. Prior EGD at 40 yo", null, 540],
    ["TKA 62 yo, revision of 55 yo", null, null], ["24M asa 2 tubes, 2 y", null, null], ["45 yo M and 60 yo F", null, null],
  ]);
});

test("K1: a relative, a bystander or a rule gives no number, and takes none of the patient's away", () => {
  reads([
    ["45M 88 kg lap chole. father MI at 50 yo", 88, 540], ["TKA 70M, grandma died at 88 y", null, 840], ["lap chole 45F 80 kg. Sister had MH at 20.", 80, 540],
    ["T&A 6yo 20 kg. Mom Sarah. 82 kg", 20, 72], ["T&A 4yo\nmom at bedside, 17 kg", 17, 48], ["T&A 14yo\nmom at bedside\n52 kg", 52, 168],
    ["45M lap chole; brother with MH; 90 kg; ASA 2", 90, 540], ["lap chole 45F, med student 80 kg", null, 540], ["ICU nurse 45F lap chole 70 kg", 70, 540],
    ["lap chole 45F, attending Okafor 70 kg", 70, 540], ["47M hernia, works as a neonatal nurse, 90 kg", 90, 564], ["mother 78F TKA 60 kg", 60, 936],
    ["hysterectomy, mother 78F 60 kg", null, null], ["hysterectomy 52F mother of 3, 70 kg", 70, 624], ["mother 52F hysterectomy 70 kg", 70, 624],
    ["C/S 31F, mom, 66 kg, at bedside", null, 372], ["C/S 31F mom present for delivery 82 kg", 82, 372], ["C/S mom 31F 82 kg", 82, 372],
    // Nobody of 5 years weighs 70 kg; an obese child does weigh 48 kg.
    ["T&A 5yo 70 kg", null, 60], ["T&A 5yo 48 kg obese", 48, 60], ["appy 12yo 130 kg", 130, 144],
    ["ORIF elbow 4yo 20.3 kg, cefazolin 2 g if >80 kg", 20.3, 48], ["T&A 4yo 17 kg, IBW 60 kg", 17, 48], ["5yo dental, cefazolin 2 g if >80 kg", null, 60], ["TKA 70M 84 kg IBW 60 kg", null, 840],
    ["manikin 70 kg, sim day", null, null], ["TKA 60M 82 kg after sim lab", 82, 720], ["TKA 45M BG 110, 80 kg", 80, 540],
    ["pyloromyotomy 6 wk old, twin B 2.4 kg", null, 1], ["6 wk twin A 3.9 kg pyloromyotomy", 3.9, 1],
    ["strabismus repair 20 mo old 13.2 kg, mom 47F 82 kg", 13.2, 20], ["hernia repair 5 mo 7 kg, mom pregnant, 91 kg", 7, 5],
  ]);
  // Nor in a later note.
  const c = START.typed("T&A 4yo 17 kg")!;
  for (const note of ["grandma 85F hip fx, 50 kg", "mom 31F 82 kg", "resident 28M 80 kg", "father MI at 50 yo"]) {
    const m = caseMeasures(add(c, note));
    assert.deepEqual([m.weightKg, m.ageMonths], [17, 48], note);
  }
});

test("K1: a relative's age over 89 is masked however it is written, though it is no age of the patient", () => {
  for (const text of ["TKA 70M, father died at 92 yo", "TKA 70M\nmother stroke at 94 yo", "TKA 70M, father died at 92 y", "TKA 70M, grandma 94 yrs at bedside", "TKA 70M, nurse 92 y at bedside", "smoker x 92 yrs, TKA 70M"]) {
    assert.doesNotMatch(firstDetailBuildText(text, [])!.clean, /9[24]/, text);
    const { parsed } = readCapture(text, [], { kind: "note" });
    assert.doesNotMatch(parsed.clean, /9[24]/, text);
    assert.equal(parsed.fields.ageBand, "≥65 years", text);
  }
});

test("K1: an age stays the patient's own beside anybody else's, however it is written", () => {
  reads([
    ["lap appy, 45 y.o. female 72 kg", 72, 540], ["45 y.o. F lap appy 72 kg", 72, 540], ["8 y.o. girl T&A 25 kg", 25, 96], ["hernia 45 y.o F 80 kg", 80, 540],
    ["umbilical hernia 12 m.o. F", null, 12], ["VSD repair 7 m.o. 7 kg", 7, 7], ["hernia repair 14moM 11 kg", 11, 14],
    ["lap chole 45y 80 kg, sister with MH, 31 yo", 80, 540], ["TKA 69y 82 kg, husband here, 71 yo", 82, 828], ["TKA 69y 82 kg, FHx father CAD 51 yo", 82, 828],
    ["TKA 69y 82 kg, wife 71 yo at bedside", 82, 828], ["TKA 45y 88 kg, roommate 42 yo", 88, 540],
    ["T&A 4 yr 6 mo 18 kg, mom 31 yo at bedside", 18, 48], ["circ 8 yr 2 mo 28 kg, uncle, 43 yo, 81 kg", 28, 96],
    ["mom with 4 yo girl ear tubes", null, 48], ["mom here with 6 yo boy for T&A 21 kg", 21, 72], ["mom at bedside 80 kg 4 y/o girl tonsils", null, 48],
    ["CABG 64M 90 kg father MI at 50 yo", 90, 768], ["CABG 64M 90 kg mother stroke at 70 yo", 90, 768], ["uncle died of MH at 51, 3 y.o. boy hernia repair", null, 36],
    ["100 kg father with MH and 6 yo 22 kg for T&A", 22, 72], ["cesarean hysterectomy, mom 34F 82 kg", 82, 408], ["uterine artery embolization PPH mom 34F 82 kg", 82, 408],
    // Where it is written so that no reader takes it, nobody else's is taken for it.
    ["dad 65 yo 105 kg, ankle ORIF F 57", null, null], ["wife 78 yo 63 kg, L TKA age 94", null, null], ["CABG 28/F, FHx uncle CAD 84 yo", null, null],
    ["CABG M 87, grandma had MH at 30 yo", null, null], ["sleeve 84/F, MI at age 12", null, null], ["TKA F 88, GERD 9 yrs", null, null], ["TKA F 88 70 kg, lupus 8 mo", 70, null],
    ["TKA age 55, CKD for the past 36 yrs", null, 660], ["TKA, father MI at 50 yo", null, null], ["tethered cord release 14moM, grandfather died of MH at 80 yo", null, 14],
  ]);
  const c = START.typed("lumbar lami L4-5, 25 y.o. male, 98.1 kg")!, m = caseMeasures({ ...c, planForm: { notes: { patient: "SRNA 42F 66 kg" } } as GasCase["planForm"] });
  assert.deepEqual([m.weightKg, m.ageMonths], [98.1, 300]);
});

test("K1: how long an illness lasted is no age, whatever the illness", () => {
  reads([
    ["28F lap chole 70 kg, diabetes 14 yrs", 70, 336], ["28F lap chole 70 kg, epilepsy 14 yrs", 70, 336], ["35F lap chole 70 kg, crohns 14 yrs", 70, 420],
    ["18 mo PE tubes 11 kg, infections 1 yr", 11, 18], ["30 mo T&A 13 kg, sleep apnea 1 yr", 13, 30], ["TKA 72 y 80 kg on eliquis 3 y", 80, 864], ["TKA 72 y 80 kg, 3 y on eliquis", 80, 864],
    ["CKD for the past 28 yrs, 73 y/o F 100 kg CABG", 100, 876], ["T&A 8 yrs 26 kg, snoring 6 mo", 26, 96],
    // Which of the two is the age, the words do not always tell; an operation beside one does.
    ["hysteroscopy D&C 28F GETA, drinker 14y", null, 336], ["crohns 20 yrs TKA 62 y 80 kg", 80, 744], ["TKA 45 yo 80 kg, 16F foley", 80, 540],
  ]);
});

test("K1: the weight of who is only there, or works there, is not the patient's; the patient's stays", () => {
  reads([
    ["T&A 4yo, SRNA 60 kg", null, 48], ["TKA 59F, SRNA 67 kg", null, 708], ["TKA 59F, rep 67 kg", null, 708], ["EVAR 68M, wife at bedside 59 kg", null, 816],
    ["EVAR 68M, sister here 100 kg", null, 816], ["wife here, 58 kg. ACDF 25M", null, 300], ["T&A 9yo, mom at bedside 60 kg", null, 108],
    ["TEF repair, 24 day old, SRNA 54 kg", null, 0], ["PDA ligation 10 day old, dad here 65 kg", null, 0], ["pyloromyotomy 24 day old, mom at bedside 58 kg", null, 0],
    ["cleft lip repair 6 yo, mom at bedside 48 kg", null, 72], ["cleft lip repair, 11 yo, father at bedside 70 kg", null, 132],
    ["C/S 31F, mom at bedside 66 kg", null, 372], ["C/S 31F, father of baby 100 kg", null, 372], ["perineal lac repair 27F, father of baby 101 kg", null, 324],
    ["SRNA 71 kg, 9 y.o. girl, T&A", null, 108], ["sleeve gastrectomy 83 yo F, rep 65F 94 kg", null, 996],
    // The patient's own: a room's number, a teenager, an age right after a staff word where it is the only one.
    ["C/S mom 82 kg in room 4", 82, null], ["labor epidural mom 31F 82 kg in room 12", 82, 372], ["T&A 4yo, mom at bedside 17 kg", 17, 48], ["15 yo PSF, mom at bedside, 62 kg", 62, 180],
    ["Smith attending 45F lap chole 70 kg", 70, 540], ["lap chole w/ Smith attending 45F 70 kg", 70, 540], ["lap chole with resident 45F 70 kg", 70, 540], ["w/ CRNA 45M CABG 90 kg", 90, 540],
    ["TKA surgeon 66F 80 kg", 80, 792], ["lap appy college student 21M 80 kg", 80, 252], ["ACL repair, nurse 34F 70 kg", 70, 408], ["TKA with fellow 66 yo F 80 kg", 80, 792],
  ]);
});

test("K1: a spoken age is whole on every way in, or it is asked", () => {
  for (const door of ["typed", "note", "siri", "build"]) {
    for (const text of ["liver resection ninety one year old man", "hip pinning on a ninety three year old woman"]) assert.ok([null, "≥65 years"].includes(shown({ door, text }).band as string | null), `${door}: ${text}`);
    for (const [text, band] of [["yuki whitfield thirty two yr old woman ex lap", "12 to <65 years"], ["ex lap for eighty five yr old woman", "≥65 years"], ["CABG FOR TWENTY SIX YEAR OLD MAN", "12 to <65 years"]] as const)
      assert.ok([null, band].includes(shown({ door, text }).band as typeof band | null), `${door}: ${text}: ${shown({ door, text }).band}`);
  }
  for (const door of ["siri", "build"]) assert.equal(shown({ door, text: "liver resection ninety one year old man" }).band, "≥65 years", door);
});

test("K1: words taken out of a text move nothing, and a long line is read at once", () => {
  for (const text of ["CABG 64M 95 kg, DM x 20 yrs", `T&A 4yo${" ".repeat(300)}mom 31F${"\t".repeat(40)}17 kg`, "45M. father MI at 50 yo; nurse 28F 60 kg", ""]) assert.equal(ownAges(text).length, text.length);
  const long = `T&A 4yo${" ".repeat(300)}17 kg`;
  assert.deepEqual([clearAge(long)?.months, weightSaid(long)], [48, "17 kg"]);
  const slow: string[] = [];
  for (const text of [`a${" ".repeat(2000)}45M 82 kg`, `mom${" ".repeat(2000)}45M`, `${"x".repeat(10000)} 45M 82 kg`, "sister had, ".repeat(800) + "45M", "thirty ".repeat(1400) + "two year old", "nurse 28F 80 kg ".repeat(600), "mom at bedside 58 kg ".repeat(450), "father died ".repeat(800), "epilepsy 8 yrs, ".repeat(600), "17 kg ".repeat(1650)])
    for (const read of [weightSaid, ownAges]) {
      const best = Math.min(...[0, 1, 2].map(() => { const at = performance.now(); read(text); return performance.now() - at; }));
      if (best > 100) slow.push(`${read.name} ${text.slice(0, 12)}: ${Math.round(best)} ms`);
    }
  assert.deepEqual(slow, []);
});

test("K1: a text of many short parts is read as fast as one long one", () => {
  const slow: string[] = [];
  for (const part of ["mom\n", "Mom here. ", "dad 80 kg\n", "wife. ", "stent 2 yrs, ", "4y, ", "sister 31 yo, ", "SRNA, 60 kg, ", "father with MH - ", "3 g ancef over ", "- ", "| "])
    for (const text of [part, `TKA 58M 80 kg, ${part}`].map((x, i) => (i ? x : "") + part.repeat(Math.ceil(10000 / part.length))))
      for (const read of [weightSaid, ownAges]) {
        const best = Math.min(...[0, 1, 2].map(() => { const at = performance.now(); read(text); return performance.now() - at; }));
        if (best > 100) slow.push(`${read.name} ${text.slice(0, 24)}: ${Math.round(best)} ms`);
      }
  assert.deepEqual(slow, []);
});

test("K1: two or three spaces inside an age are one", () => {
  for (const [text, kg, months] of [["45 yo M TKA 80 kg, HTN 10 yrs", 80, 540], ["6 yo M T&A 21 kg, OSA 2 yrs", 21, 72], ["18 mo PE tubes 11 kg, OM 2 mo", 11, 18]] as const)
    for (const wide of [text, text.replace(" ", "  "), text.replace(" ", "   "), text.replace(/ /g, "  ")]) {
      for (const door of ["typed", "note", "board"]) {
        const got = shown({ door, text: wide });
        assert.deepEqual([got.kg, got.months], [kg, months], `${door}: ${wide}`);
      }
      for (const door of ["siri", "build"]) assert.equal(shown({ door, text: wide }).band, shown({ door, text }).band, `${door}: ${wide}`);
    }
});

test("K1: two patients on one text are still two, each beside an operation, and an illness's time makes no second", () => {
  for (const text of ["cleft palate 8mo GA; tonsillectomy 5y GA", "tubes 14 mo GA\nTKA 71y spinal", "tubes 14mo GA; TKA 71y spinal", "T&A 5y; TKA 71y", "T&A 5y, TKA 71y", "T&A 5y GA and tubes 18 mo GA", "TKA 62y\nlap chole 45y", "TKA 62 y 80 kg; lap chole 45 y 70 kg", "T&A 6 yo and tubes 2 yo", "T&A 5y; TKA 71y 80 kg", "71 yo M TURP 80 kg, mom here and TKA 58F asa 3", "5y T&A, mom here, 58F TKA"])
    for (const kind of [{ kind: "note" as const }, {}]) {
      const read = readCapture(text, [], kind);
      assert.deepEqual([read.several, read.parsed.read, read.parsed.fields.ageBand], [true, "", undefined], text);
    }
  for (const text of ["TKA 71y spinal, hernia 2 yrs", "T&A 5y GA 18 kg, snoring 2 yrs", "60y TKA 80 kg, stent 2 yrs", "TKA 60y 80 kg s/p CABG 5y", "TKA 62 yo 80 kg, smoker 20 yrs"])
    assert.equal(readCapture(text, [], { kind: "note" }).several, false, text);
});
