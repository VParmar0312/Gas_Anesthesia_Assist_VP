/**
 * S-760: whose age and weight a case gives its calculators once a note is added to it, undone or corrected, and on a page
 * from an older Gas. A blank is safer than somebody else's number; the case's own number stays. Synthetic lines.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { measuresRead, planFromLines } from "../content/acgme/board";
import { parsePlanText } from "../content/acgme/parsePlan";
import { plannedForLog } from "../content/acgme/planToCase";
import { caseMeasures, caseToolLinks } from "../content/caseSizing";
import { addPlanText, editCaseItem, enrichFromPlan, fromPlanned, isGasCases, redoEvent, removeCaseItem, startFromPlan, startFromText, undoable, undoEvent, withTyped, type GasCase } from "../content/caseWorkspace";
import { oneCopy } from "../content/oneSet";
import { withNote } from "../content/planRead";
import { holdsSeveral, readCapture, readOnto } from "../features/capture/readCapture";
import { applyReview, noChoices } from "../utils/deidReview";
import { deidentify } from "../utils/deidentify";
import { fileText } from "./helpers/source";

const CTX = { today: "2026-12-01", yearInProgram: 1 as const, site: "Main OR", attending: "Usual" };
const NOW = new Date(0);
const none = () => undefined;
const id = (x: string) => x;

/** The ways a case starts: a pasted note, a few words typed on Start a case, a line of a board, and one from before S-808, which
 * kept the age band and no age. */
const START: Record<"pasted" | "typed" | "board" | "older board", (text: string) => GasCase> = {
  pasted(text) {
    const { parsed } = readCapture(text, [], { kind: "note" });
    const p = plannedForLog(parsed, {}, CTX, CTX.today, new Set());
    return { ...fromPlanned(p, NOW), ...startFromPlan(p.draft, parsed, "plan", "c", NOW, none, id) };
  },
  typed(text) {
    const { parsed } = readCapture(text, []);
    return withTyped(startFromText(parsed.clean, CTX.today, { yearInProgram: 1, site: "" }, [], "c", NOW, none, id, () => [], text)!.case, parsed.fields);
  },
  board(text) {
    return fromPlanned(planFromLines(readCapture(text, [], { kind: "board" }).rows, CTX.today, { yearInProgram: 1, site: "" })[0], NOW);
  },
  "older board"(text) {
    const { typed, ...c } = START.board(text), kg = typed?.replace(/^.*?(?=[\d.]+ kg$)/, "");
    return kg && / kg$/.test(kg) ? { ...c, typed: kg } : c;
  },
};
const starts = Object.entries(START);
/** The note on the case, by the capture sheet and by Paste a plan, which have to agree. */
function add(c: GasCase, text: string): GasCase {
  const parsed = readOnto(c, readCapture(text, [], { kind: "note" }), text);
  const clean = deidentify(text, []).clean;
  assert.equal(withNote(c, clean, text, holdsSeveral(clean, text, [])), parsed.joint, text);
  const next = enrichFromPlan(c, parsed, "plan", NOW, none, id).case;
  assert.ok(isGasCases(JSON.parse(JSON.stringify([next]))));
  return JSON.parse(JSON.stringify(next));
}
const said = (c: GasCase) => [caseMeasures(c).weightKg, caseMeasures(c).ageMonths];
const undoPlan = (c: GasCase, back = 0) => {
  const k = undoable(c).filter((x) => /^plan-/.test(c.history[x].source ?? ""))[back];
  return { k, page: undoEvent(c, k, NOW) };
};

test("S-760 (1): a note about a parent or a newborn gives the case neither weight nor age, and takes none away", () => {
  for (const [first, note, kg, months] of [
    ["TEF repair 2 day old", "mom G2P1 82 kg, C/S yesterday", undefined, 0],
    ["T&A 4yo", "mom 31F 82 kg, consented", undefined, 48],
    ["T&A 4yo 17 kg", "mom 31F 82 kg, consented", 17, 48],
    ["C/S 31F 82 kg spinal", "newborn 3.2 kg to NICU", 82, 372],
    ["T&A 4yo", "newborn 3.2 kg to NICU", undefined, 48],
    ["lap chole 45M", "mom G2P1 82 kg, C/S yesterday", undefined, 540],
    // A dose rule, and another person's age, are no weight of his.
    ["T&A 4yo 17 kg", "cefazolin 2 g if >80 kg", 17, 48],
    ["hernia repair 2 mo old 5 kg", "NPO, 4 yo sibling sick", 5, 2],
    ["hernia repair 2 mo old", "45M 88 kg", undefined, 2],
    ["T&A 4yo 17 kg", "IBW 60 kg", 17, 48],
    // Another weight of the patient, not said to be the one now: neither is taken, also where the operation's name holds the old one.
    ["hernia repair 2 mo old 5 kg", "wt 6.5 kg", undefined, 2],
    // Her words beside his new weight.
    ["T&A 4yo 17 kg", "wt 17.5 kg today, mom at bedside, NPO", 17.5, 48],
    ["T&A 4yo 17 kg", "NPO since midnight", 17, 48],
    // A note of two patients says nothing of this one.
    ["T&A 4yo 17 kg", "EGD 45M 82 kg\nTKA 70F 90 kg", 17, 48],
  ] as const)
    for (const [way, start] of starts)
      // An older board kept its age band, never the age.
      assert.deepEqual(said(add(start(first), note)), [kg, way === "older board" ? undefined : months], `${way}: ${first} + ${note}`);
  const links = caseToolLinks(caseMeasures(add(START.pasted("TEF repair 2 day old"), "mom G2P1 82 kg, C/S yesterday")));
  assert.deepEqual(links.find((l) => l.toolId === "pediatric-setup")?.params, { age: "0" });
  // A case with no name yet, and a mother: she is not taken for the patient.
  const c = START.typed("T&A 4yo");
  const unnamed = { ...c, typed: undefined, asks: [{ field: "ageBand" as const, question: "", options: [] }], draft: { ...c.draft, procedure: "" } };
  assert.deepEqual(said(add(unnamed, "mom 31F 82 kg, consented")), [undefined, undefined]);
  assert.deepEqual(said(add(unnamed, "C/S, mom 31F 82 kg")), [82, 372]);
});

test("S-760 (1): on a woman's own operation, her parent or guardian gives her neither weight nor age", () => {
  for (const [first, months] of [["hysterectomy 52F", 624], ["D&C 28F", 336], ["BTL 35F", 420], ["tubal ligation 35F", 420], ["C/S 31F", 372], ["C/S 16F", 192]] as const)
    for (const [way, start] of starts)
      for (const kg of [undefined, 74]) {
        const page = start(kg ? `${first} ${kg} kg` : first);
        for (const note of [
          "her mom is 66 kg", "mother 78F 60 kg lives with her", "grandma 66 kg watching the kids", "guardian 66 kg signed consent", "stepmom is 44 yo",
          "foster mom 89 kg", "pt's mother 66 kg", "parent 66 kg at bedside", "aunt, 66 kg, here", "66 kg grandmother", "mother-in-law, 66 kg, at bedside", "her mom now 66 kg", "66 kg legal guardian", "her mom obese, 66 kg",
          ...(first.startsWith("C/S") ? [] : ["mom 66 kg", "mom, 66 kg, at bedside", "NPO. mother is 66 kg"]),
        ]) {
          const got = said(add(page, note));
          assert.equal(got[0], kg, `${way}: ${first} ${kg} + ${note}`);
          // An older board knows a band alone, and a mother's age in the same band stays unsaid here.
          if (way !== "older board") assert.equal(got[1], months, `${way}: ${first} ${kg} + ${note}`);
        }
      }
  // Of any other case too: a relative by marriage, one who is ill, and whose the mother is.
  for (const first of ["T&A 4yo 17 kg", "EGD 55M", "hernia repair 2 mo old 5 kg"])
    for (const [way, start] of starts)
      for (const note of ["mother-in-law, 66 kg, at bedside", "mother-in-law is 66 kg", "sister obese, 66 kg", "66 kg pt's mother", "66 kg legal guardian"])
        assert.deepEqual(said(add(start(first), note)), said(start(first)), `${way}: ${first} + ${note}`);
  // The mother of a birth is the patient herself, and a sister in the note leaves her own words alone.
  for (const [first, note, kg] of [["C/S 31F", "mom 82 kg, G2P1", 82], ["C/S 31F", "mom 31F 82 kg", 82], ["hysterectomy 52F", "wt 70 kg, her mom at bedside", 70], ["C/S 31F 82 kg", "wt 84 kg today, dad 90 kg here", 84]] as const)
    for (const [way, start] of starts) assert.equal(said(add(start(first), note))[0], kg, `${way}: ${first} + ${note}`);
});

test("S-760 (1): of every case and every later note about somebody else, the case keeps its own weight and age", () => {
  const cases: [string, string[], number | undefined, number | undefined][] = [
    ["T&A", ["4yo"], undefined, 48],
    ["T&A", ["4yo 17 kg", "4F 17 kg"], 17, 48],
    ["hernia repair", ["2 mo old"], undefined, 2],
    ["hernia repair", ["2 mo old 5 kg"], 5, 2],
    ["TEF repair", ["2 day old"], undefined, 0],
    ["TEF repair", ["2 day old 3 kg"], 3, 0],
    ["lap appy", ["15F 52 kg"], 52, 180],
    ["C/S", ["31F 82 kg", "31F 82 kg spinal"], 82, 372],
    ["C/S", ["31F"], undefined, 372],
    ["hysterectomy", ["52F"], undefined, 624],
    ["D&C", ["28F 74 kg"], 74, 336],
    ["lap chole", ["45M 88 kg"], 88, 540],
    ["TKA", ["70M", "70M spinal"], undefined, 840],
  ];
  const people = ["mom", "foster mom", "stepmom", "dad", "grandma Ruth", "parent", "sister"];
  const notes = (kg: number, who = people) => who.flatMap((who) => [`${who} 31F ${kg} kg, consented`, `${who} ${kg} kg`, `${who}, ${kg} kg, at bedside`, `NPO. ${who} is 31F, ${kg} kg`, `${who} at bedside`]);
  // The mother of a cesarean is the patient herself.
  const born = ["newborn 3.2 kg to NICU", "baby 3.2 kg, apgars 8 and 9", "newborn girl 3.2 kg"];
  const off: string[] = [];
  let pairs = 0;
  // Each note is read once: only the reading together is new for each case.
  const read = new Map<string, ReturnType<typeof readCapture>>();
  const noted = (c: GasCase, note: string) => {
    if (!read.has(note)) read.set(note, readCapture(note, [], { kind: "note" }));
    return enrichFromPlan(c, readOnto(c, read.get(note)!, note), "plan", NOW, none, id).case;
  };
  for (const [op, facts, kg, months] of cases)
    for (const fact of facts)
      for (const [way, start] of starts) {
        const page = start(`${op} ${fact}`);
        for (const note of (op === "C/S" ? [...born, ...notes(66, ["dad", "sister", "her mom", "stepmom", "foster mom", "grandma Ruth", "parent", "guardian"])] : [...notes(op === "T&A" ? 82 : 66), ...(op === "lap chole" ? born : [])])) {
          pairs++;
          const got = said(noted(page, note));
          const want = [kg, way === "older board" ? undefined : months];
          if (JSON.stringify(got) !== JSON.stringify(want)) off.push(`${way}: ${op} ${fact} + ${note}: ${got}`);
        }
      }
  assert.deepEqual(off, []);
  assert.ok(pairs > 1000, `${pairs}`);
});

/** The same page as a Gas from before planRead kept it: only the text without its names. */
function older(c: GasCase): GasCase {
  const { planRead: _, ...page } = c;
  return { ...page, history: c.history.map(({ plan: __, ...e }) => e) };
}

test("S-760 (2): a page of an older Gas does not give a relative's weight where the name was taken out", () => {
  for (const text of [
    "T&A 6yo, stepmom 89 kg", "T&A 6yo, foster dad 100 kg", "6yo T&A foster mom 89 kg", "6yo T&A, foster mom 44F 89 kg", "6yo T&A, foster mom 44F, 89 kg",
    "6yo T&A, foster mom, 89 kg", "6yo T&A, foster mom Ruth, 89 kg", "6yo T&A, foster mom is 89 kg", "foster mom 89 kg, 6yo T&A", "6yo T&A, 89 kg foster mom",
    "6yo T&A, foster mom obese 120 kg", "6yo T&A, foster mom 196 lb",
  ]) {
    const page = older(START.pasted(text));
    assert.match(page.planText!, /\[NAME\]/, text);
    assert.deepEqual(said(page), [undefined, 72], text);
    for (const next of [add(page, "NPO since midnight"), addPlanText(page, "NPO since midnight", "plan", NOW).case, oneCopy(page, START.pasted("T&A 6yo"), NOW)])
      assert.deepEqual(said(next), [undefined, 72], text);
  }
  for (const [text, kg, months] of [
    ["60M CABG 80 kg, frequent premature beats on tele", 80, 720],
    ["Smith 60M CABG 80 kg", 80, 720],
    ["Smith 6yo T&A 20 kg", 20, 72],
    ["T&A 6yo 20 kg, foster mom 89 kg", 20, 72],
  ] as const) {
    assert.deepEqual(said(older(START.pasted(text))), [kg, months], text);
    assert.deepEqual(said(add(older(START.pasted(text)), "NPO since midnight")), [kg, months], text);
  }
});

/** `note` added on a Gas from before planRead: it kept `typed`, and of the note only the text without its names. */
function addedThere(c: GasCase, note: string): GasCase {
  return { ...older(addPlanText(c, readCapture(note, [], { kind: "note" }).parsed.clean, "plan", NOW, "").case), typed: c.typed };
}

test("S-760 (2), (8): a note that an older Gas added to a typed or a board case is read with that case", () => {
  for (const [first, note, kg, months] of [
    ["T&A 4yo 17 kg", "mom 31F 82 kg", 17, 48],
    ["T&A 4yo 17 kg", "foster mom 89 kg", 17, 48],
    ["T&A 6yo", "foster mom 89 kg", undefined, 72],
    ["T&A 6yo", "stepmom 44F 89 kg", undefined, 72],
    ["hernia repair 2 mo old 5 kg", "foster mom 60 kg", 5, 2],
    ["hysterectomy 52F", "her mom is 66 kg", undefined, 624],
    ["TKA 70M", "foster mom Ruth, 89 kg", undefined, 840],
    ["T&A 4yo", "foster mom small, 45 kg", undefined, 48],
    ["T&A 4yo", "Smith, wt 18 kg today", 18, 48],
    ["T&A 4yo 17 kg", "wt 18 kg today", 18, 48],
    ["T&A 4yo", "wt 18 kg, NPO", 18, 48],
    ["T&A 4yo 17 kg", "NPO since midnight", 17, 48],
  ] as const)
    for (const [way, start] of starts.slice(1)) {
      const page = addedThere(start(first), note), want = [kg, way === "older board" ? undefined : months];
      assert.equal(page.planRead, undefined);
      assert.deepEqual(said(page), want, `${way}: ${first} + ${note}`);
      assert.deepEqual(said(add(page, "NPO since midnight")), want, `${way}: ${first} + ${note} + NPO`);
      assert.deepEqual(said(addedThere(page, "2 PIVs")), want, `${way}: ${first} + ${note} + 2 PIVs`);
    }
});

test("S-760 (3): a board line of two patients gives the child no weight of a foster or step parent", () => {
  const rows = (text: string) =>
    planFromLines(readCapture(text, [], { kind: "board" }).rows, CTX.today, { yearInProgram: 1, site: "" }).map((p) => caseMeasures(fromPlanned(p, NOW)).weightKg);
  for (const text of ["0730 T&A 6yo, foster mom 89 kg GETA; TURP 71M GETA", "T&A 6yo, foster mom Ruth 89 kg; TURP 71M", "T&A 6yo, stepmom 89 kg; TURP 71M"])
    assert.deepEqual(rows(text), [undefined, undefined], text);
  assert.deepEqual(rows("T&A 6yo GETA 20 kg; TURP 71M 80 kg"), [20, 80]);
  assert.deepEqual(rows("Smith T&A 6yo 20 kg; Jones TURP 71M 80 kg"), [20, 80]);
});

test("S-760 (4): undo takes the wrong plan's age and weight off with it, and redo brings them back", () => {
  const wrong = "9 yo 34 kg, tonsil redo, versed";
  for (const start of [START.typed, START.pasted]) {
    const own = start("T&A 4yo 17 kg"), added = add(own, wrong);
    // Two ages and two weights: before the undo none of the weights is sure.
    assert.deepEqual(said(added), [undefined, 48]);
    const { k, page } = undoPlan(added);
    assert.deepEqual(said(page), [17, 48]);
    assert.doesNotMatch(JSON.stringify(page.history), /34 kg/);
    assert.doesNotMatch(page.planText ?? "", /34 kg/);
    const again = redoEvent(page, added, k, NOW);
    assert.deepEqual([said(again), again.planText, again.planRead], [said(added), added.planText, added.planRead]);
    assert.deepEqual(said(undoPlan(again).page), [17, 48]);
    // A later note in between stays, and what it said nothing of comes back.
    const { page: later } = undoPlan(add(added, "NPO since midnight"), 1);
    assert.deepEqual(said(later), [17, 48]);
    assert.match(later.planText!, /NPO since midnight$/);
    assert.deepEqual(said(undoPlan(later).page), [17, 48]);
  }
  for (const start of [START.typed, START.pasted]) {
    const added = add(start("T&A 4yo GETA"), "wt 30 kg, NPO since midnight");
    assert.deepEqual([said(added), said(undoPlan(added).page)], [[30, 48], [undefined, 48]]);
    // The case started from the plan itself, undone: its text and its numbers go.
    const { page } = undoPlan(START.pasted("T&A 4yo 17 kg"));
    assert.deepEqual([page.planText, said(page)], [undefined, [undefined, undefined]]);
    // A line of it that was ticked stays on the list, and gives no weight.
    const ticked = { ...added, checklist: added.checklist.map((i) => ({ ...i, done: true })) };
    assert.deepEqual(said(undoPlan(ticked).page), [undefined, 48]);
  }
  // Changed in between: neither weight is known to be his.
  const both = add(add(START.typed("T&A 4yo 17 kg"), "wt today 19 kg"), "wt today 34 kg");
  assert.deepEqual(said(undoPlan(both, 1).page), [undefined, 48]);
  // A plan that an older Gas added kept no text of its own to take out.
  const old = older(add(START.typed("T&A 4yo"), wrong));
  assert.equal(said(undoPlan({ ...old, typed: "4yo" }).page)[0], undefined);
});

test("S-760 (4): after an undo, a number that another note on the page says itself stays", () => {
  const taken = (c: GasCase, note: string) => undoEvent(c, c.history.findIndex((e) => !e.undone && e.plan?.text === note), NOW);
  for (const [way, start] of starts)
    for (const [first, second, both] of [
      ["wt 23 kg today, NPO", "rechecked wt 23 kg today", 23],
      ["wt 18 kg today", "wt 18 kg today", 18],
      ["wt 18 kg today", "NPO, 18 kg today on the ward scale", 18],
    ] as const) {
      const own = start("T&A 4yo 17 kg"), page = add(add(own, first), second), age = said(own)[1];
      assert.deepEqual(said(page), [both, age]);
      for (const [one, other] of [[first, second], [second, first]]) {
        const once = taken(page, one);
        assert.deepEqual(said(once), [both, age], `${way}: ${first} + ${second} - ${one}`);
        const none = taken(once, other);
        assert.deepEqual(said(none), [17, age], `${way}: ${first} + ${second}, both undone`);
        // Redo of each, in the order of the undo's own bar.
        const k = page.history.findIndex((e) => e.plan?.text === one), again = redoEvent(once, page, k, NOW);
        assert.deepEqual([said(again), again.planRead, again.history], [said(page), page.planRead, page.history]);
      }
    }
  // A weight said first without "today", and again with it.
  const page = add(add(START.typed("T&A 4yo"), "wt 18 kg"), "wt 18 kg today");
  assert.deepEqual(said(taken(page, "wt 18 kg")), [18, 48]);
  // Two notes that stay and disagree, once today's weight is undone: none, whatever a third repeats.
  const four = add(add(add(START.typed("T&A 4yo"), "wt 18 kg today"), "wt 23 kg"), "wt 18 kg");
  assert.deepEqual(said(taken(four, "wt 18 kg today")), [undefined, 48]);
  // A later note that says nothing of the weight does not hold it, and three notes undone leave the case's own.
  const three = add(add(add(START.typed("T&A 4yo 17 kg"), "wt 23 kg today"), "NPO"), "wt 23 kg today, versed");
  assert.deepEqual(said(taken(three, "wt 23 kg today")), [23, 48]);
  assert.deepEqual(said(taken(taken(three, "wt 23 kg today"), "wt 23 kg today, versed")), [17, 48]);
  assert.deepEqual(said(taken(taken(taken(three, "NPO"), "wt 23 kg today, versed"), "wt 23 kg today")), [17, 48]);
});

test("S-760 (5), (9): Paste a plan reads two patients and a hidden number as the capture sheet does", () => {
  for (const text of ["T&A 4yo GETA\nEGD MAC 82 kg", "T&A 4yo 17 kg GETA\nTKA spinal"]) {
    assert.ok(holdsSeveral(deidentify(text, []).clean, text, []), text);
    assert.equal(readCapture(text, []).parsed.read, "", text);
  }
  assert.ok(!holdsSeveral("T&A 4yo 17 kg GETA\nNPO", "T&A 4yo 17 kg GETA\nNPO", []));
  const screen = fileText("app/paste-plan.tsx");
  assert.match(screen, /holdsSeveral\(clean, typed, staff\)/);
  assert.match(screen, /several \? "" : measuresRead\(/);
  assert.match(screen, /joint: withNote\(c, parsed!\.clean, typed, several\)/);
  assert.match(fileText("features/DeidReview.tsx"), /onAccept\(review\.clean, review\.typed\)/);
  assert.match(fileText("features/capture/CaptureSheet.tsx"), /const onto = readOnto\(c, r, text\);/);
  const text = "lap chole 88M 60 kg GETA";
  const hide = (...words: string[]) => applyReview(text, [], { ...noChoices, extra: words.map((w) => ({ text: w, type: "NAME" as const })) });
  const read = ({ clean, typed }: ReturnType<typeof hide>) => { const p = parsePlanText(clean, [], typed); return [measuresRead(p.clean, typed, p.fields.ageBand), p.plan.weightKg]; };
  assert.deepEqual(read(hide()), ["60 kg", 60]);
  assert.deepEqual(read(hide("60 kg")), ["", undefined]);
  assert.deepEqual(read(hide("60")), ["", undefined]);
  assert.deepEqual(read(hide("88M")), ["60 kg", 60]);
  const { clean, typed } = hide("60 kg");
  assert.equal(withNote(START.typed("lap chole 88M"), clean, typed), "88M");
  // A hidden "mom" still says whose the weight is.
  const hers = "T&A 4yo, mom 31F 82 kg", hid = applyReview(hers, [], { ...noChoices, extra: [{ text: "mom", type: "NAME" }] });
  assert.deepEqual([hid.typed, parsePlanText(hid.clean, [], hid.typed).plan.weightKg], [hers, undefined]);
});

test("S-760 (6): a weight or an age put right on the plan's own line reaches the calculators", () => {
  const c = START.pasted("T&A 4yo GETA\nwt 17 kg\nNPO");
  const edit = (from: string, to: string, page = c) => editCaseItem(page, page.checklist.findIndex((i) => i.text === from), to, [], NOW).case;
  assert.deepEqual(said(edit("wt 17 kg", "wt 19 kg")), [19, 48]);
  assert.deepEqual(said(edit("T&A 4yo GETA", "T&A 5yo GETA")), [17, 60]);
  assert.deepEqual(said(edit("NPO", "NPO, versed 8 mg")), [17, 48]);
  // Another basis stays another basis (S-477), and somebody else's number is not his.
  const ibw = START.pasted("TKA 60M\nIBW\n60 kg\nwt 82 kg");
  assert.equal(said(edit("60 kg", "62 kg", ibw))[0], 82);
  assert.deepEqual(said(edit("wt 17 kg", "wt 17 kg, foster mom 89 kg")), [17, 48]);
  // A line taken off the list says nothing of the weight.
  assert.deepEqual(said(removeCaseItem(c, c.checklist.findIndex((i) => i.text === "wt 17 kg"), NOW)), [17, 48]);
});

test("S-760 (7): a child who grew past 20 kg keeps the age, and has today's weight", () => {
  for (const [way, start] of starts.slice(0, 2))
    for (const [first, note, kg] of [
      ["T&A 4yo 17 kg", "wt today 21 kg", 21],
      ["T&A 4yo 19 kg", "wt today 20.5 kg", 20.5],
      // Without "today" two weights do not say which one it is (S-690).
      ["T&A 4yo 19.5 kg", "20 kg", undefined],
      ["T&A 4yo 17 kg", "now 82 kg", undefined],
    ] as const)
      assert.deepEqual(said(add(start(first), note)), [kg, 48], `${way}: ${first} + ${note}`);
  assert.deepEqual(said(START.pasted("T&A 4yo 17 kg, wt today 21 kg")), [21, 48]);
  assert.deepEqual(said(START.pasted("BTL, 35F 71 kg, newborn 3.1 kg")), [71, 420]);
  // Tomorrow's "today" stands against yesterday's.
  assert.deepEqual(said(add(add(START.typed("T&A 4yo 17 kg"), "wt today 18 kg"), "wt today 18.5 kg")), [18.5, 48]);
});

test("S-760 (8): a plan that an older Gas added meanwhile is read here", () => {
  const page = START.pasted("T&A 4yo 17 kg GETA");
  const there = (text: string): GasCase => ({
    ...page,
    planText: `${page.planText}\n\n${text}`,
    history: [...page.history, { at: NOW.toISOString(), input: "plan", added: "+1 plan item from the pasted plan", source: `plan-${page.history.length}` }],
  });
  assert.deepEqual(said(there("wt today 21 kg")), [21, 48]);
  assert.deepEqual(said(add(there("wt today 21 kg"), "NPO since midnight")), [21, 48]);
  assert.deepEqual(said(there("[NAME] 31F 82 kg, consented")), [17, 48]);
  // A case without a weight takes none that a relative may have had, on a page made here too.
  for (const first of ["TKA 70M", "T&A 4yo"]) {
    const c = START.pasted(first), back = addPlanText(c, readCapture("foster mom small, 45 kg", [], { kind: "note" }).parsed.clean, "plan", NOW).case;
    const { plan: _, ...e } = back.history.at(-1)!;
    assert.equal(said({ ...back, planRead: c.planRead, history: [...c.history, e] })[0], undefined, first);
  }
});

test("S-760: a case page holds one age and one weight of its plan, and no other word of the note", () => {
  const c = add(add(START.typed("T&A 4yo 17 kg"), "stepmom Ruth 44F 89 kg, wt today 18 kg"), "weighed again: 18.4 kg today, asa 2");
  assert.equal(c.planRead, "4yo, now 18.4 kg");
  assert.equal(c.typed, undefined);
  assert.doesNotMatch(JSON.stringify(c), /Ruth/);
  // Weeks read again as an age.
  assert.deepEqual(said(START.pasted("14 wk infant hernia 6 kg")), [6, 3]);
  assert.ok(!isGasCases([{ ...c, history: [{ ...c.history[0], plan: { text: 1 } }] }]));
});
