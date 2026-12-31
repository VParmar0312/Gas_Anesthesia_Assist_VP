/**
 * S-690, S-691, S-692, S-693, S-695, S-706, S-330: a weight or an age is the patient's of the case, or it is not given, and
 * the note, the board, the typed line and the case page say the same. Synthetic lines.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "./helpers/assertGuard.cjs";
import type { ProcedureCase } from "../content/acgme/caseModel";
import { ageBandFromMonths } from "../content/acgme/migrate";
import { isPlanned, parseBoardLine, planFromLines } from "../content/acgme/board";
import { findWeightKg, ownAges, parsePlanText } from "../content/acgme/parsePlan";
import { plannedForLog } from "../content/acgme/planToCase";
import { caseMeasures } from "../content/caseSizing";
import { addPlanText, enrichFromPlan, fromPlanned, isGasCases, startFromPlan, startFromText, withTyped, type GasCase } from "../content/caseWorkspace";
import { oneCopy } from "../content/oneSet";
import { readCapture } from "../features/capture/readCapture";

const CTX = { today: "2026-12-01", yearInProgram: 1 as const, site: "Main OR", attending: "Usual" };
const NOW = new Date(0);
const [BABY, TODDLER, CHILD, ADULT, OLD] = ["<3 months", "3 months to <3 years", "3 to <12 years", "12 to <65 years", "≥65 years"];

/** The log's draft and the case page of a pasted note, as the capture sheet makes them. */
function noted(text: string) {
  const { parsed } = readCapture(text, []);
  const planned = plannedForLog(parsed, {}, CTX, CTX.today, new Set());
  const page = caseMeasures(startFromPlan(planned.draft, parsed, "plan", "c", NOW, () => undefined, (i) => i));
  const asked = planned.unconfirmed?.includes("ageBand");
  return { kg: page.weightKg, months: page.ageMonths, band: asked ? undefined : planned.draft.ageBand, title: planned.draft.procedure };
}

/** The same of a few words typed on Start a case. */
function typed(text: string) {
  const { parsed } = readCapture(text, []);
  const made = startFromText(parsed.clean, CTX.today, { yearInProgram: 2, site: "" }, [], "c", NOW, () => undefined, (i) => i, () => [], text)!;
  const c = withTyped(made.case, parsed.fields), page = caseMeasures(c);
  const asked = c.asks?.some((a) => a.field === "ageBand");
  return { kg: page.weightKg, months: page.ageMonths, band: asked ? undefined : c.draft.ageBand, title: c.draft.procedure };
}

/** The same of a board's line. */
function boarded(text: string) {
  const [planned] = planFromLines([parseBoardLine(text, [])!], CTX.today, { yearInProgram: 1, site: "" });
  assert.ok(isPlanned(JSON.parse(JSON.stringify([planned]))));
  const asked = planned.unconfirmed?.includes("ageBand");
  return { kg: caseMeasures(fromPlanned(planned, NOW)).weightKg, band: asked ? undefined : planned.draft.ageBand, title: planned.draft.procedure, anesthesia: (planned.draft as ProcedureCase).anesthesia };
}

test("S-690: a mother's weight and age stay off the case page of her baby", () => {
  for (const text of ["hernia repair\nnewborn, mom 31F 82 kg at bedside", "hernia repair\nnewborn, mom 31F 82 kg", "hernia repair, mom 31F 82 kg"]) {
    const { kg, months } = noted(text);
    assert.deepEqual([kg, months], [undefined, undefined], text);
  }
});

test("S-691: a relative's weight is not the patient's, and a relative at the bedside does not hide it", () => {
  for (const [text, kg] of [
    ["70M TKA, wife, 82 kg", undefined],
    ["82 kg wife, 90 kg husband, lap chole 50M", undefined],
    ["70M 90 kg TKA wife at bedside", 90],
    ["Whipple 66M 74 kg, wife 61 kg in waiting room", 74],
    ["110 kg dad with 6 yo 22 kg T&A", 22],
  ] as const) {
    assert.equal(findWeightKg(text)?.[0], kg, text);
    assert.equal(noted(text).kg, kg, text);
    assert.equal(typed(text).kg, kg, text);
  }
});

test("S-692: a note of one line gives its weight to the case page; a label's number on its own line does not", () => {
  assert.equal(noted("60M CABG 80 kg, frequent premature beats on tele").kg, 80);
  assert.equal(noted("4 yo 17 kg tonsillectomy GETA ASA 1 with premed versed 8 mg").kg, 17);
  assert.equal(noted("ESRD 62M AVF\nEDW\n70 kg").kg, undefined);
});

test("S-693, S-706: the age band is the patient's or is asked, the same on a note, a typed line and a board", () => {
  for (const [text, band] of [
    ["TEF repair, mom 31F 82 kg", undefined],
    ["gastroschisis, mom 31F 82 kg", undefined],
    ["dad 40M", undefined],
    ["stat section 31F 82 kg, newborn in NICU", ADULT],
    ["C/S, mom 31F 82 kg", ADULT],
    ["BTL, 35F 71 kg, newborn 3.1 kg", ADULT],
    ["2 mo old, 28F mom, pyloric stenosis RSI", BABY],
    ["2 mo old, grandma 60F, hernia", BABY],
    ["two month old pyloric stenosis, mom thirty one years old", BABY],
    ["5 mo hernia, mom pregnant", TODDLER],
    ["4 yo T&A, mom 31F", CHILD],
    ["60M hip fx, 3 week old wound", ADULT],
    ["82M hip fx, wife 60F", OLD],
    ["mother 31F, epidural", ADULT],
  ] as const) {
    assert.equal(noted(text).band, band, `note: ${text}`);
    assert.equal(typed(text).band, band, `typed: ${text}`);
    assert.equal(boarded(text).band ?? band, band, `board: ${text}`);
  }
  // A maternal and fetal case with only the newborn's facts keeps none of them.
  assert.equal(noted("C-section, neonate expected 3 kg, mom 95 kg").band, undefined);
  // The board's own line of S-706.
  assert.equal(boarded("2 mo old, 28F mom, pyloric stenosis RSI").band, BABY);
  assert.equal(boarded("2 mo old, grandma 60F, hernia").band, BABY);
  assert.equal(boarded("TEF repair, mom 31F 82 kg").band, undefined);
  assert.equal(boarded("C/S, mom 31F 82 kg").band, ADULT);
});

test("S-693: every order of a baby or a grown patient beside another person gives the patient's band and weight, or none", () => {
  const people: [string, string[], string, number][] = [
    ["hernia repair", ["2 mo old 5 kg", "5 kg 2 mo old", "8 wk old 5 kg"], BABY, 5],
    ["tonsillectomy", ["4 yo 17 kg", "17 kg 4 yo F", "4F 17 kg"], CHILD, 17],
    ["lap chole", ["54M 90 kg", "90 kg 54 yo M", "54-year-old 90 kg"], ADULT, 90],
  ];
  const wrong: string[] = [];
  let given = 0, lines = 0;
  for (const [op, facts, band, kg] of people)
    for (const own of facts)
      for (const who of band === ADULT ? ["wife", "his sister"] : ["mom", "dad", "grandma"])
        for (const theirs of [`${who} 71F 66 kg`, `${who}, 71 yo, 66 kg`, `${who} 66 kg`, `71F 66 kg ${who}`, `${who} at bedside`])
          for (const text of [`${op} ${own}, ${theirs}`, `${own} ${op}, ${theirs}`, `${theirs}, ${own} ${op}`]) {
            lines++;
            const p = parsePlanText(text), b = parseBoardLine(text, [])!;
            const page = caseMeasures({ checklist: [], planText: text } as unknown as Parameters<typeof caseMeasures>[0]);
            const bands = [p.fields.ageBand, b.ageBand, page.ageMonths === undefined ? undefined : ageBandFromMonths(page.ageMonths)];
            if (bands.some((x) => x !== undefined && x !== band)) wrong.push(`${text}: ${bands}`);
            if ([p.plan.weightKg, b.weight?.[0], page.weightKg].some((x) => x !== undefined && x !== kg)) wrong.push(`${text}: ${p.plan.weightKg} kg`);
            if (page.ageMonths !== undefined) given++;
          }
  assert.deepEqual(wrong, []);
  // Asked where it is not said, as "2 mo old 5 kg hernia repair, mom 66 kg"; most lines do say it.
  assert.ok(given >= 0.75 * lines, `${given} of ${lines}`);
});

test("S-693: with the names taken out, the typed words still say whose each age is", () => {
  const line = "2 mo old, 28F mom, pyloric stenosis";
  assert.equal(ownAges(line), line.replace("28F", "   "));
  assert.equal(ownAges("[NAME] 2 mo old, 28F mom", "Baby Vos 2 mo old, 28F mom"), "[NAME] 2 mo old,     mom");
  assert.equal(ownAges("lap chole 45M"), "lap chole 45M");
});

test("S-695: a board's case is named without the weight, which goes to the case page", () => {
  const c = boarded("TKA 70F 82 kg spinal");
  assert.deepEqual([c.title, c.kg, c.band], ["TKA spinal", 82, OLD]);
  assert.equal(boarded("lap chole 54M wt 81.6 kg (180 lb)").title, "lap chole");
  // The father's weight is no age and no time, and the child's is out of the name.
  assert.deepEqual([boarded("110 kg dad with 6 yo 22 kg T&A").title, boarded("110 kg dad with 6 yo 22 kg T&A").kg], ["110 kg dad with T&A", 22]);
  assert.equal(parseBoardLine("preemie 900 g PDA ligation", [])!.weight?.[0], 0.9);
  // Times are still times.
  assert.equal(parseBoardLine("0900 G tube 4 yo", [])!.label, "G tube");
  assert.equal(parseBoardLine("9:00a TKA 70F", [])!.label, "TKA");
});

test("S-695: a block only thought of in the PACU is no anesthetic", () => {
  assert.deepEqual(boarded("low threshold for pacu block 60M TKA").anesthesia, []);
  assert.deepEqual(boarded("TKA spinal, low threshold for pacu block 60M").anesthesia, ["Spinal"]);
});

test("S-330: words Gas does not know stay as the case's name", () => {
  assert.equal(typed("hip hemi 82F asa 4E spinal").title, "hip hemi spinal");
  assert.match(noted("hip hemi 82F asa 4E spinal").title ?? "", /^hip hemi\b/);
});

/** A board's line as the capture sheet reads it, with the names taken out first. */
function pasted(text: string) {
  const [row] = readCapture(text.replace(/\n/g, ", "), [], { kind: "board" }).rows;
  const [planned] = planFromLines([row], CTX.today, { yearInProgram: 1, site: "" });
  return { kg: caseMeasures(fromPlanned(planned, NOW)).weightKg, band: planned.unconfirmed?.includes("ageBand") ? undefined : planned.draft.ageBand };
}
type Said = readonly [text: string, kg: number | undefined, months: number | undefined, band: string | undefined];
/** The weight and the age on a note and a typed line, and the weight and the band on a board. */
function same(lines: readonly Said[]) {
  const off: string[] = [];
  for (const [text, kg, months, band] of lines) {
    const [note, line, board] = [noted(text), typed(text), pasted(text)];
    const want = JSON.stringify([kg, months, band]);
    if (JSON.stringify([note.kg, note.months, note.band]) !== want) off.push(`note: ${text}: ${note.kg}, ${note.months}, ${note.band}`);
    if (JSON.stringify([line.kg, line.months, line.band]) !== want) off.push(`typed: ${text}: ${line.kg}, ${line.months}, ${line.band}`);
    if (board.kg !== kg || board.band !== band) off.push(`board: ${text}: ${board.kg}, ${board.band}`);
  }
  assert.deepEqual(off, []);
}

test("S-690, S-692: a name taken out with a family word changes no weight and no age", () => {
  same([
    ["6yo T&A, foster mom 44F 89 kg", undefined, 72, CHILD],
    ["11mo tubes, foster mom 32F 78 kg", undefined, 11, TODDLER],
    ["6yo T&A, stepmom 44F 89 kg", undefined, 72, CHILD],
    ["6yo T&A, bio mom 44F 89 kg", undefined, 72, CHILD],
    ["6yo T&A, mom 44 yo, weighs 89 kg", undefined, 72, CHILD],
    // S-817: until then the age went with the grandmother.
    ["T&A 6yo, nana 60F 82 kg", undefined, 72, CHILD],
    ["80 Kg 70M CABG", 80, 840, OLD],
    ["80 kilos 70M CABG", 80, 840, OLD],
  ]);
});

test("S-690: a parent's age on a line of its own is not on the note's case page", () => {
  for (const [text, kg, months] of [
    ["Mom Sarah 31F 82 kg\nT&A 6yo 20 kg", 20, 72],
    ["hernia repair\nbaby girl Smith\nmother Jane Smith 31F 82 kg", undefined, undefined],
    ["infant hernia 5 kg, consent from mom\nmom 31F", 5, undefined],
    // S-757: her mother's age at an illness.
    ["38F mastectomy 61 kg, mother breast ca 45yo", 61, 456],
    // Two ages: which of them is the patient's is not known.
    ["lap chole 45M GA, cleft palate 8mo GA", undefined, undefined],
  ] as const) {
    const page = noted(text);
    assert.deepEqual([page.kg, page.months], [kg, months], text);
  }
});

test("S-690, S-693: a T&A is a child's operation like any other", () => {
  same([
    ["T&A, mom 31F 82 kg", undefined, undefined, undefined],
    ["T+A, mom 31F 82 kg", undefined, undefined, undefined],
    ["D&C, mom 31F 82 kg", 82, 372, ADULT],
  ]);
});

test("S-695: a time before a G tube is no weight in grams", () => {
  same([
    ["1100 G tube 5 mo old", undefined, 5, TODDLER],
    ["OR 4 0900 G tube 5 mo M", undefined, 5, TODDLER],
    ["1300 G-tube 5 mo M", undefined, 5, TODDLER],
    ["1000 G-J tube exchange 5 mo M", undefined, 5, TODDLER],
  ]);
  assert.equal(pasted("0730 G tube newborn").kg, undefined);
  assert.equal(noted("1500 g preemie PDA ligation").kg, 1.5);
  assert.equal(pasted("1500 g preemie PDA ligation").kg, 1.5);
});

test("S-691: a grown patient's wife, mother or friend keeps her own weight, however her age is written", () => {
  same([
    ["45M lap chole, mother 70F 60 kg", undefined, 540, ADULT],
    ["28M dental rehab, mom 55F 70 kg", undefined, 336, ADULT],
    ["28M dental rehab, mom 70 kg", undefined, 336, ADULT],
    ["70M TKA, wife is 68F 82 kg", undefined, 840, OLD],
    ["70M TKA, wife 68 yo female, 82 kg", undefined, 840, OLD],
    ["70M TKA, wife Linda, 82 kg", undefined, 840, OLD],
    ["TKA 70M, girlfriend 60 kg", undefined, 840, OLD],
    ["TKA 70M, fiance 60 kg", undefined, 840, OLD],
    ["82F hip fx, dtr 60 kg", undefined, 984, OLD],
    ["82F hip fx, grandson 80 kg", undefined, 984, OLD],
    ["28M dental rehab, caregiver 80 kg", undefined, 336, ADULT],
    ["70M TKA, wife diabetic 82 kg", undefined, 840, OLD],
    ["70M TKA, 82 kg wife here", undefined, 840, OLD],
    // S-757: a grandchild's age beside his own.
    ["TKA 77M, granddaughter 8 yo, 26 kg", undefined, 924, OLD],
    ["103 kg 27F lap chole, partner 118 kg, 88 year old man", 103, 324, ADULT],
    // The patient's own, beside them.
    ["70M TKA 90 kg, wife Linda 68F 82 kg", 90, 840, OLD],
    ["28M dental rehab 90 kg, mom 55F 70 kg", 90, 336, ADULT],
    ["mother 31F C/S 82 kg", 82, 372, ADULT],
  ]);
});

test("S-691, S-693, S-706: a parent's weight is not the child's, however either age is written", () => {
  same([
    // S-756: "m/o" is read.
    ["18 m/o F T&A, mom 26F 88 kg", undefined, 18, TODDLER],
    ["T&A 30 month old, mom 28F 70 kg", undefined, 30, TODDLER],
    ["6yo T&A, mom is 44F, 89 kg", undefined, 72, CHILD],
    ["6yo T&A, mom 31 yo female, 82 kg", undefined, 72, CHILD],
    ["6yo T&A parents 90 kg", undefined, 72, CHILD],
    ["6yo T&A; mom obese, 120 kg", undefined, 72, CHILD],
    ["6yo T&A, mom with OSA, 120 kg", undefined, 72, CHILD],
    ["18 m/o F T&A 11 kg, mom 26F 88 kg", 11, 18, TODDLER],
  ]);
});

test("S-693: a mother's case with only the newborn's facts keeps none of them", () => {
  same([
    ["C/S, neonate 2 do 4.4 kg", undefined, undefined, undefined],
    ["labor epidural, baby is 2 do 4.3 kg", undefined, undefined, undefined],
  ]);
});

test("S-693: a mother keeps her age and weight beside a newborn boy, and as a woman", () => {
  same([
    ["31F C/S, newborn boy 3 kg", undefined, 372, ADULT],
    ["C/S 31F 82 kg, infant boy 3.2 kg to NICU", 82, 372, ADULT],
    ["C/S 31F 82 kg, neonate girl 3.2 kg", 82, 372, ADULT],
    ["31 yo woman C/S 82 kg, baby 3 kg", 82, 372, ADULT],
  ]);
});

test("S-691: a relative named after the patient's own weight does not take it away", () => {
  same([
    ["70M TKA 82 kg husband RN", 82, 840, OLD],
    ["45M lap chole 90 kg father MH", 90, 540, ADULT],
    ["70M TKA 82 kg sister PONV", 82, 840, OLD],
    ["82F hip fx 48 kg daughter HCP", 48, 984, OLD],
    ["70M TKA 82 kg brother has MH", 82, 840, OLD],
    ["70M TKA 82 kg son is POA", 82, 840, OLD],
    ["82 kg wife, 90 kg husband, lap chole 50M", undefined, 600, ADULT],
  ]);
});

/** A case started from a pasted note. */
function noteCase(text: string): GasCase {
  const { parsed } = readCapture(text, []);
  return startFromPlan(plannedForLog(parsed, {}, CTX, CTX.today, new Set()).draft, parsed, "plan", "c", NOW, () => undefined, (i) => i);
}

test("S-690: what a note said of age and weight stays with the case, through a second note and a copy of it", () => {
  const add = (c: GasCase, text: string) => enrichFromPlan(c, readCapture(text, []).parsed, "plan", NOW, () => undefined, (i) => i).case;
  const kg = (c: GasCase) => caseMeasures(c).weightKg;
  const none = noteCase("6yo T&A, foster mom 44F 89 kg");
  assert.ok(isGasCases(JSON.parse(JSON.stringify([none]))));
  assert.equal(noteCase("lap chole, NPO").planRead, "");
  // The second note gives it, and does not bring the first one's back.
  assert.deepEqual([kg(add(none, "NPO since midnight")), kg(add(none, "weight 22 kg today"))], [undefined, 22]);
  // The weight now stands against the earlier one; two that differ do not say.
  const grown = noteCase("lap chole 45M 88 kg GETA");
  assert.deepEqual([kg(add(grown, "wt today 84 kg")), kg(add(grown, "wt 84 kg"))], [84, undefined]);
  // Two copies of one page, and a page from before planRead was kept.
  const old: GasCase = { ...none, planRead: undefined, planText: "T&A, 22 kg" };
  assert.deepEqual([kg(oneCopy(none, none, NOW)), kg(oneCopy(none, old, NOW))], [undefined, 22]);
  assert.equal(caseMeasures(oneCopy({ ...grown, planRead: undefined }, { ...grown, planRead: undefined }, NOW)).weightKg, 88);
  assert.equal(kg(addPlanText({ ...grown, planRead: undefined }, "wt 88 kg", "plan", NOW).case), 88);
});
