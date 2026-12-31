/**
 * S-737: a name or a room typed in the plan form, or added there as a chip, is not kept and never reaches the clipboard,
 * also from a form an older Gas kept. S-741: two brand names on a line are no "Last, First". Synthetic only.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { applyPlanForm, newCase, type GasCase } from "../content/caseWorkspace";
import { cleanMessage, cleanNote } from "../content/attendingMessage";
import { addCustomChip, applyDrugSet, cleanForm, emptyPlanForm, PLAN_SECTIONS, type PlanForm, type PlanSectionId, saveDrugSet, savePhrase, savePlanTemplate, setNote } from "../content/planForm";
import { cleanPlan, planNote } from "../content/planNote";
import { findIdentifiers } from "../utils/deidentify";
import { row } from "./helpers/cases";
import { Disk } from "./helpers/iosStorage";
import { appStores, press, screen, textIn } from "./helpers/screen";

const NOW = new Date(2026, 11, 24, 12), WHO = "Dr Quill";
const mk = (more: object = {}): GasCase => newCase("c1", row("G-7K3Q1", "2026-12-25", { procedure: "Lap chole", attending: WHO, ...more }), "name", "synthetic", NOW);
const form = (chips: PlanForm["chips"], notes: PlanForm["notes"] = {}): PlanForm => ({ ...emptyPlanForm(NOW), chips, notes });
/** The sections the plan note is made of. */
const IN_NOTE: PlanSectionId[] = ["patient", "induction", "maintenance", "emergence", "pain", "ponv", "destination"];
const WHOSE: [string, string][] = [["John Zebra", "1 name"], ["62M Zebra", "1 name"], ["Zebra, John", "1 name"], ["OR 7", "the room"], ["ICU 4", "the room"], ["91M Zebra", "1 name, 1 age over 89"], ["92 y, frail", "1 age over 89"]];
/** What is left of a chip that said more. */
const CHIP: Record<string, string[]> = { "62M Zebra": ["62M [NAME]"], "92 y, frail": ["[AGE>89], frail"] };
const TELLS = /Zebra|John|OR 7|ICU 4|9[12]/;

async function stores(t: TestContext, cases: GasCase[]) {
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  await data.workspaceStore.update(() => cases);
  return data;
}
async function noteOf(t: TestContext, c: GasCase) {
  const data = await stores(t, [c]);
  const copied: string[] = [];
  const s = screen("features/case/CasePlanNote.tsx", data, { "expo-clipboard": { setStringAsync: async (x: string) => void copied.push(x) } });
  const draw = () => s.draw("CasePlanNote", { c });
  return { copied, draw, field: () => draw().find((n) => n.type === "Field")!.props, said: () => draw().filter((n) => n.type === "Notice").map(textIn) };
}
async function formPage(t: TestContext, c: GasCase) {
  const data = await stores(t, [c]);
  const sent: { clean: string }[] = [];
  const s = screen("app/case-plan.tsx", data, {
    "expo-router": { useRouter: () => ({ replace: () => {} }), useLocalSearchParams: () => ({ id: c.id }) },
    "services/caseBuild": { buildInBackground: (_id: string, _input: string, plan: { clean: string }) => void sent.push(plan), setupTitleOf: (x: string) => x },
  });
  const draw = () => s.draw();
  const type = (label: string, words: string) => draw().find((n) => n.type === "Field" && n.props.label === label)!.props.onChange(words);
  const tap = (label: string) => draw().find((n) => n.props.label === label)!.props.onPress();
  return { data, sent, draw, type, tap, kept: () => data.workspaceStore.snapshot().data[0], said: () => draw().filter((n) => n.type === "Notice").map(textIn) };
}

test("S-737: the form keeps no name and no room, typed as a note or added as a chip, and the rest of the line stays", () => {
  for (const id of IN_NOTE)
    for (const [who] of WHOSE) {
      const note = setNote(emptyPlanForm(NOW), id, `${who}\nKetamine 0.5 mg/kg, warm`, [], NOW);
      assert.doesNotMatch(JSON.stringify(note.form.notes), TELLS, `${id}: ${who}`);
      assert.match(note.form.notes[id]!, /Ketamine 0\.5 mg\/kg, warm$/);
      assert.ok(note.removed.length);
      const chip = addCustomChip(form({ [id]: ["Propofol"] }), id, who, [], NOW);
      assert.deepEqual(chip.form.chips[id], ["Propofol", ...(CHIP[who] ?? [])], `${id}: ${who}`);
      assert.ok(chip.removed.length);
    }
});

test("S-737: typed on the form's page, it is said and is neither in the store nor in what is sent; two drugs on a line are", async (t) => {
  const p = await formPage(t, mk());
  p.type("Add a drug to Induction", "John Zebra");
  p.tap("Add to Induction");
  assert.deepEqual(p.said(), ["Removed on this phone: 1 name."]);
  p.type("Add a drug to PONV", "Compazine");
  p.tap("Add to PONV");
  p.type("Destination note", "ICU 4, then floor");
  p.type("Your notes", "62M Zebra\nPrecedex, Toradol");
  await press(p.draw(), "Save the plan");
  assert.deepEqual(p.kept().planForm!.chips, { ponv: ["Compazine"] });
  assert.deepEqual(p.kept().planForm!.notes, { destination: "then floor", notes: "62M [NAME]\nPrecedex, Toradol" });
  // Without the times: ".912Z" is no age.
  assert.doesNotMatch(JSON.stringify(p.kept()).replace(/T[\d:.]+Z/g, ""), TELLS);
  assert.match(p.said()[0], /Removed on this phone: 1 name, the room\.$/);
  // The server refuses a text in which this check finds anything.
  assert.equal(p.sent.length, 1);
  assert.deepEqual([findIdentifiers(p.sent[0].clean, []), TELLS.test(p.sent[0].clean)], [[], false]);
});

test("S-737: a form an older Gas kept is clean once it is saved again, its own chips and staff as they were", async (t) => {
  const p = await formPage(t, { ...mk(), planForm: form({ induction: ["Propofol", "John Zebra", "Ask Dr Quill"], destination: ["ICU"] }, { pain: "TAP block\nOR 7" }) });
  await press(p.draw(), "Save the plan");
  assert.deepEqual(p.kept().planForm!.chips, { induction: ["Propofol", "Ask Dr Quill"], destination: ["ICU"] });
  assert.deepEqual(p.kept().planForm!.notes, { pain: "TAP block" });
  assert.match(p.said()[0], /Removed on this phone: 1 name, the room\.$/);
});

test("S-737: what an older Gas kept in any section is on no clipboard, edited or not, and what went is said", async (t) => {
  for (const [who, taken] of WHOSE)
    for (const id of IN_NOTE)
      for (const old of [form({ [id]: ["Propofol", who] }), form({ [id]: ["Propofol"] }, { [id]: who })]) {
        const s = await noteOf(t, { ...mk(), planForm: old });
        assert.deepEqual(s.said(), [`Taken out: ${taken}. Read the note before you copy it.`], `${id}: ${who}`);
        await press(s.draw(), "Copy note");
        assert.deepEqual(s.copied, [s.field().value], "the first tap copies what is shown");
        s.field().onChange(`${s.field().value}\nWarm the room`);
        await press(s.draw(), "Copy note");
        assert.equal(s.copied.length, 2);
        for (const x of s.copied) {
          assert.doesNotMatch(x, TELLS, `${id}: ${who}`);
          assert.match(x, /Propofol/);
        }
      }
});

test("S-737: nor is a name in the operation or in a pasted plan's own lines", async (t) => {
  const c = mk({ procedure: "Lap chole John Zebra" });
  const s = await noteOf(t, { ...c, checklist: [{ text: "TAP blocks, OR 7", done: false, from: "plan", phase: "Your plan" }] });
  await press(s.draw(), "Copy note");
  assert.equal(s.copied[0], "Summary: Lap chole [NAME]; 12 to <65 years; ASA 2\nPlan: General\nAs written: TAP blocks");
});

test("S-737: a clean plan is copied on the first tap as it was, with nothing said", async (t) => {
  const c = applyPlanForm(mk(), form({ induction: ["Propofol", "Rocuronium"], ponv: ["Compazine", "Zofran"], destination: ["PACU", "ICU"] }, { patient: "62 yo, 80 kg, MP2", pain: "TAP blocks\nAsk Dr Quill" }), NOW).case;
  const s = await noteOf(t, c);
  await press(s.draw(), "Copy note");
  assert.deepEqual([s.copied, s.said()], [[planNote(c)], []]);
  for (const words of ["Propofol, Rocuronium", "Compazine, Zofran", "PACU, ICU", "62 yo, 80 kg, MP2", "Ask Dr Quill"]) assert.ok(s.copied[0].includes(words), words);
});

test("S-737: every chip Gas offers passes the check unchanged", () => {
  const chips = Object.fromEntries(PLAN_SECTIONS.filter((s) => s.chips.length).map((s) => [s.id, s.chips]));
  assert.deepEqual(cleanForm(form(chips), [], NOW), { form: form(chips), removed: [] });
});

test("S-737: a saved set, template or phrase keeps no name either", () => {
  const { all: sets } = saveDrugSet([], "RSI John Zebra", "induction", ["Propofol", "John Zebra"], [], "s1", NOW);
  assert.deepEqual([sets[0].name, sets[0].chips], ["RSI [NAME]", ["Propofol"]]);
  assert.equal(saveDrugSet([], "RSI", "induction", ["OR 7"], [], "s1", NOW).saved, false);
  assert.equal(savePlanTemplate([], "Lap chole 62M Zebra", form({ induction: ["Propofol"] }), [], "t1", NOW).all[0].name, "Lap chole 62M [NAME]");
  assert.equal(savePhrase([], "rsi", "Suction on\nJohn Zebra", [], "p1", NOW).all[0].text, "Suction on\n[NAME]");
  // A set an older Gas saved is cleaned with the form.
  const old = applyDrugSet(emptyPlanForm(NOW), { ...sets[0], chips: ["Ketamine", "John Zebra"] }, NOW);
  assert.deepEqual(cleanForm(old, [], NOW).form.chips, { induction: ["Ketamine"] });
});

test("S-741: a line of two drug names stays as typed; a name in that form still goes", () => {
  for (const pair of ["Precedex, Toradol", "Decadron, Zofran", "Propofol, Rocuronium", "Tylenol, Celebrex", "Neo, Glyco"]) {
    assert.deepEqual(cleanMessage(pair, "", []), { text: pair, taken: "" });
    assert.deepEqual(cleanNote(`Pain: TAP\n${pair}`, "Pain: TAP", []), { text: `Pain: TAP\n${pair}`, taken: "" });
    assert.equal(setNote(emptyPlanForm(NOW), "notes", pair, [], NOW).form.notes.notes, pair);
  }
  // "Stone" and "Young" are words Gas knows, and surnames.
  for (const [who, left] of [["Zebra, John", ""], ["ZEBRA, JOHN", ""], ["Young, Rose", ""], ["Stone, Zofran", ", Zofran"], ["Zebra, Toradol", ", Toradol"]])
    // S-427: the drug beside the name stays.
    assert.deepEqual(cleanMessage(`Pain: TAP\n${who}`, "", []), { text: `Pain: TAP\n[NAME]${left}`, taken: "1 name" }, who);
  // A surname that is also the start of another word takes only itself along.
  assert.equal(cleanMessage("Cho 62M, Chole", "", []).text, "[NAME] 62M, Chole");
});

const kept = (words: string) => setNote(emptyPlanForm(NOW), "notes", words, [], NOW).form.notes.notes;

test("S-737: a blade, a frame, a dose or a length of stay stays in what the form keeps", () => {
  for (const words of [
    "Propofol, Miller 2", "Sux, Miller 2", "RSI: Roc, Miller 1.5 blade", "Prone, Jackson table", "Prone, Wilson frame", "Prone, Mayfield pins", "Lateral, Bean bag", "Interscalene, Beach chair", "Propofol, Hudson mask",
    "PACU 2 L NC, then home", "PACU 2L NC", "PACU 3 L", "Home from PACU 2 L nasal", "for ICU 2d", "ICU 2d then floor", "ICU 1-2 d", "PIV 18G OR 20G", "LR 1 L OR 2 L", "Tylenol 1 g PO OR 650 PR", "Albuterol 2 puffs OR 4 puffs", "Bicarb 1 amp OR 2 amps",
    "MAC 3 OR 4", "Anxious patient\nKetamine 20 mg",
  ])
    assert.equal(kept(words), words);
  // A name in the same place goes, the drug or position before it stays (S-427), and so does a room beside a letter.
  for (const [words, clean] of [
    ["Prone, Jackson", "Prone, [NAME]"], ["Toradol, Zebra", "Toradol, [NAME]"], ["Propofol, Zebra 2", "Propofol, [NAME] 2"], ["Propofol, Miller 62M", "Propofol, [NAME] 62M"], ["Propofol, Miller 2 yo", "Propofol, [NAME] 2 yo"], ["Zebra, Miller 2", "[NAME] 2"], ["Zofran, Zebra chair 4", "Zofran, [NAME] chair 4"],
    ["Toradol, Zebra stay overnight", "Toradol, [NAME] stay overnight"], ["Propofol, Miller 2; Toradol, Zebra", "Propofol, Miller 2; Toradol, [NAME]"],
    ["TAP, OR 7 L knee", "TAP, L knee"], ["TAP, OR 7 PO midaz", "TAP, PO midaz"], ["TAP, OR 7G", "TAP"], ["TAP, ICU 12G", "TAP"], ["TAP, ICU 4L", "TAP"], ["TAP, ICU #7 L", "TAP, L"], ["Versed 2 mg OR 4L TKA", "Versed 2 mg TKA"], ["62M OR 7", "62M"], ["Versed 2 mg OR 7", "Versed 2 mg"], ["MAC 3 OR 12", "MAC 3"],
    ["Anxious patient\nZebra", "Anxious [NAME]"],
  ])
    assert.equal(kept(words), clean, words);
});

test("S-737: a long note and a chip that a tag made longer are kept whole", () => {
  const long = Array.from({ length: 30 }, (_, i) => `Step ${i + 1}: warm the room`).join("\n") + "\nCall the ward";
  const plan = { ...mk(), planForm: form({ pain: ["92 y, TAP block both sides and ketamine 20"] }, { destination: long }) };
  const once = cleanPlan(plan, []).c, twice = cleanPlan(once, []);
  assert.ok(long.length > 600 && planNote(once).endsWith("Call the ward"));
  assert.deepEqual(once.planForm!.chips.pain, ["[AGE>89], TAP block both sides and ketamine 20"]);
  assert.deepEqual([twice.c.planForm, twice.taken], [once.planForm, []]);
  // A damaged backup may have any words for a date.
  assert.equal(cleanPlan({ ...plan, planForm: { ...plan.planForm, updatedAt: "x" } }, []).c.planForm!.updatedAt, "x");
});

test("S-761: a room, or a name after the age, the ASA class or a line about the patient, goes from an edited note", () => {
  const built = "Summary: TKA; 12 to <65 years; ASA 2; 62 yo, 80 kg; Anxious patient\nPlan: General; induction: Ondansetron, Compazine, Zofran\nDisposition: PACU, ICU, Floor bed";
  assert.deepEqual(cleanNote(built, built, []), { text: built, taken: "" });
  const added = (words: string) => {
    const r = cleanNote(`${built}\n${words}`, built, []);
    assert.ok(r.text.startsWith(built), r.text);
    return [r.text.slice(built.length + 1), r.taken];
  };
  for (const room of ["ICU 4", "ICU-4", "PACU #4", "ICU no. 12", "ICU number 4", "ICU - 4"]) assert.deepEqual(added(`Warm, ${room}`), ["Warm", "the room"], room);
  assert.deepEqual(added("Floor bed #12"), ["Floor", "the room"]);
  for (const words of ["Ondansetron - 4 mg", "PACU 2 h", "PACU 2 L NC", "PACU, ICU"]) assert.deepEqual(added(words), [words, ""]);
  for (const [words, clean] of [["12 to <65 years, Zebra", "12 to <65 years, [NAME]"], ["Anxious patient Zebra", "Anxious [NAME]"], ["62 yo Zebra", "62 yo [NAME]"]])
    assert.deepEqual(added(words), [clean, "1 name"], words);
  // Typed in the line itself, right after the class.
  assert.deepEqual(cleanNote(built.replace("ASA 2", "ASA 2, Zebra"), built, []), { text: built.replace("ASA 2", "ASA 2, [NAME]"), taken: "1 name" });
  // A line about the patient takes nothing from the next one.
  const last = "Pain: TAP; Anxious patient";
  assert.deepEqual(cleanNote(`${last}\nWarm the room`, last, []), { text: `${last}\nWarm the room`, taken: "" });
});

test("S-761: a note of no more than the age is checked as it stands", () => {
  assert.deepEqual(cleanNote("62 yo F, ready", "62 yo F", []), { text: "62 yo F, ready", taken: "" });
});
