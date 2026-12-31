/**
 * Small ends of the case, the plan and Today: S-251 the choice just answered stays above a calculator's tray, S-442 the
 * OR tab says what was logged, S-465 a count of what could not be read is no 0, S-635 nothing is added to a case being
 * deleted, S-701 and S-702 the plan note, S-704 a step that holds only on a condition is not the next one. Synthetic only.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { cleanNote } from "../content/attendingMessage";
import { checklistFor, curatedChecklists } from "../content/caseChecklists";
import { checklistProgress, nextAction } from "../content/caseSections";
import { addChecklist, applyPlanForm, newCase, type EnrichField, type GasCase } from "../content/caseWorkspace";
import { emptyPlanForm } from "../content/planForm";
import { planNote } from "../content/planNote";
import { localDate } from "../content/serviceDay";
import { MARKER } from "../content/storedCase";
import { createUndoDelete } from "../features/case/undoDelete";
import { row } from "./helpers/cases";
import { Disk } from "./helpers/iosStorage";
import { appStores, press, screen, textIn } from "./helpers/screen";

const real = createRequire(__filename);
const NOW = new Date(2026, 11, 24, 12);
const TODAY = "2026-12-24", TOMORROW = "2026-12-25";
const mk = (id: string, more: object = {}, date = TODAY): GasCase => newCase(id, row(`G-7K3Q${id}`, date, { procedure: "Lap chole", ...more }), "name", "synthetic", NOW);
async function stores(t: TestContext, cases: GasCase[] = [], d = new Disk()) {
  const { data } = appStores(t, d);
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  if (cases.length) await data.workspaceStore.update(() => cases);
  return data;
}
const titles = (tree: { props: Record<string, any> }[]) => tree.map((n) => n.props.title).filter(Boolean);

// ---- S-704 ----

const setup = (text: string, phase = "Before you go in") => ({ text, phase, from: "setup" as const, done: false });
const AFTER = setup("Set the room to 21 °C.");
const nextOf = (text: string, anesthesia: string[] = []) => nextAction([setup(text), AFTER], anesthesia)?.text;

test("S-704: a lap chole's next step is the first that holds for every patient", () => {
  const c = addChecklist(mk("1"), checklistFor("setup-lap-chole")!, "Lap chole", NOW).case;
  assert.match(c.checklist[0].text, /^Acute cholecystitis: if septic/);
  assert.match(nextAction(c.checklist)!.text, /^CBC; type and screen/);
  assert.equal(checklistProgress(c.checklist).next, nextAction(c.checklist));
});

test("S-704: held back: a condition at the start, right after the heading, or on the heading's one step", () => {
  for (const text of [
    "Acute cholecystitis: if septic (fever, tachycardia, low BP), resuscitate first; expect basal atelectasis.",
    "Severe heart or lung disease (COPD) or uncorrectable coagulopathy: agree with the surgeon if open is safer.",
    "If blue dye is injected for sentinel nodes: diphenhydramine and epinephrine at hand.",
    "Obese or COPD patients clear CO₂ slowly: keep ventilating if hypercarbia persists.",
  ])
    assert.equal(nextOf(text), AFTER.text, text);
  // The recorded anesthesia type answers this one.
  assert.equal(nextOf("If general, consider rapid-sequence induction", ["Spinal"]), AFTER.text);
  assert.match(nextOf("If general, consider rapid-sequence induction", ["General"])!, /^If general/);
});

test("S-704: a step that also holds for every patient stays next, and the resident's own line does", () => {
  for (const text of [
    "Premedication: midazolam 1–2 mg IV if anxious; sodium citrate 30 mL for aspiration risk; avoid morphine.",
    "Cautery: bipolar if possible, grounding pad on the leg, low output, short bursts",
    "General anesthesia with tracheal intubation: standard induction, or rapid-sequence induction if at risk of aspiration",
    "General anesthesia with rapid-sequence induction: succinylcholine 1 mg/kg if K⁺ is under 5.5 mEq/L, otherwise rocuronium",
    "Arterial line (before induction if symptomatic), transducer at the tragus.",
    // The first of two steps is for everyone; a negative test dose is the expected result.
    "Neuraxial planned: examine the back and check coagulation if indicated.",
    "If negative, give 5–15 mL in 5 mL increments, aspirating before each",
  ])
    assert.equal(nextOf(text), text);
  const mine = { ...setup("Ask Dr Quill: spinal if platelets are 90?"), from: "mine" as const };
  assert.equal(nextAction([mine, AFTER]), mine);
});

test("S-704: ticked from the top, a labor epidural's loading dose and a hernia's look at the back each come up as next", () => {
  for (const [id, step] of [["setup-labor-epidural", /^If negative, give 5–15 mL/], ["setup-inguinal-hernia", /^Neuraxial planned: examine the back/]] as const) {
    let { checklist } = addChecklist(mk("1", { anesthesia: ["Epidural"] }), checklistFor(id)!, "Labor epidural", NOW).case;
    const came: string[] = [];
    for (let next = nextAction(checklist, ["Epidural"]); next; next = nextAction(checklist, ["Epidural"])) {
      came.push(next.text);
      checklist = checklist.map((i) => (i === next ? { ...i, done: true } : i));
    }
    assert.equal(came.filter((t) => step.test(t)).length, 1, id);
  }
});

test("S-704: of Gas's curated checklists only these lines are held back by their own words", () => {
  const held = curatedChecklists.flatMap((l) =>
    l.phases.flatMap((p) => p.items.filter((i) => !/^if\b/i.test(p.phase) && !nextAction([{ ...i, phase: p.phase, from: "setup" as const, done: false, kind: "do" as const }]))),
  );
  assert.deepEqual(held.map((i) => i.text.slice(0, 32)).sort(), [
    "Acute cholecystitis: if septic (",
    "If asked to lower BP, keep cereb",
    "If blue dye is injected for sent",
    "Obese or COPD patients clear CO₂",
    "Severe heart or lung disease (CO",
    "Urinary retention is common afte",
  ]);
});

// ---- S-701, S-702 ----

const FIELDS: [EnrichField, unknown, unknown][] = [
  ["procedure", "", "Guessed operation"],
  ["anesthesia", [], ["Spinal"]],
  ["airwayTechniques", [], ["Oral ETT"]],
  ["vascularAccess", [], ["Pulmonary artery catheter"]],
  ["monitoring", [], ["TEE"]],
];
const guessed = (suggested: boolean): GasCase => {
  const c = mk("1", Object.fromEntries(FIELDS.map(([f, , after]) => [f, after])));
  const fields = FIELDS.map(([field, before, after]) => ({ field, before, after, suggested }));
  return { ...c, history: [...c.history, { at: NOW.toISOString(), input: "plan", added: "suggestions", fields }] } as GasCase;
};

test("S-701: the plan note leaves out every value still marked Suggested, and has it once it is the resident's", () => {
  assert.equal(planNote(guessed(true)), "Summary: 12 to <65 years; ASA 2");
  assert.equal(
    planNote(guessed(false)),
    "Summary: Guessed operation; 12 to <65 years; ASA 2\nPlan: Spinal\nAirway: Oral ETT\nLines and monitoring: Pulmonary artery catheter; TEE",
  );
});

const planned = () =>
  applyPlanForm(mk("1", { attending: "Dr Quill" }), { ...emptyPlanForm(NOW), chips: { induction: ["Propofol", "Rocuronium"], ponv: ["Dexamethasone", "Ondansetron"] }, notes: { pain: "TAP blocks" } }, NOW).case;

async function noteOf(t: TestContext, c: GasCase) {
  const data = await stores(t, [c]);
  const copied: string[] = [];
  const s = screen("features/case/CasePlanNote.tsx", data, { "expo-clipboard": { setStringAsync: async (x: string) => void copied.push(x) } });
  const shown = { c };
  const draw = () => s.draw("CasePlanNote", shown);
  return { copied, shown, draw, field: () => draw().find((n) => n.type === "Field")!.props, said: () => draw().filter((n) => n.type === "Notice").map(textIn) };
}

test("S-702: a name and a record number typed into the plan note are taken out, and said, before anything is copied", async (t) => {
  const s = await noteOf(t, planned());
  const built = planNote(planned());
  await press(s.draw(), "Copy note");
  assert.deepEqual([s.copied, s.said()], [[built], []], "as built, on the first tap");

  s.field().onChange(`${built}\nJohn Zebra, MRN 12345678, seen by Dr Quill`);
  await press(s.draw(), "Copy note");
  assert.equal(s.copied.length, 1, "nothing copied yet");
  assert.deepEqual(s.said(), ["Taken out: 1 name, 1 record or ID number. Read it again, then tap once more."]);
  assert.equal(s.field().value, `${built}\n[NAME], [ID], seen by Dr Quill`);
  await press(s.draw(), "Copy note");
  assert.deepEqual([s.copied[1], s.said()], [s.field().value, []]);
  assert.ok(titles(s.draw()).includes("Copied"));
});

test("S-702: an edit beside the plan's drugs loses none of them", () => {
  const built = planNote(planned());
  for (const [from, to] of [
    ["Rocuronium", "Succinylcholine"],
    ["Propofol, ", "Ketamine, Propofol, "],
    ["TAP blocks", "TAP blocks; PCA"],
    ["ASA 2", "ASA 3, 62 yo"],
  ]) {
    const text = built.replace(from, to);
    assert.notEqual(text, built);
    assert.deepEqual(cleanNote(text, built, []), { text, taken: "" }, to);
  }
  // A name is found wherever in the note it is typed.
  for (const line of built.split("\n")) {
    const { text } = cleanNote(built.replace(line, `${line}, Jane Doe`), built, []);
    assert.doesNotMatch(text, /Jane|Doe/, line);
  }
  assert.equal(cleanNote(`${built}\nThen ICU 4`, built, []).taken, "the room");
});

test("S-702: what the check takes out moves no other word of the note", () => {
  const c = planned();
  const built = planNote(applyPlanForm(c, { ...c.planForm!, chips: { ...c.planForm!.chips, emergence: ["Sugammadex"], destination: ["PACU"] } }, NOW).case);
  assert.match(built, /\nDisposition: PACU$/);
  const clean = (text: string) => cleanNote(text, built, []);
  // A label with only a room behind it goes with the room.
  assert.deepEqual(clean(`${built.replace("Disposition: PACU", "Disposition: ICU 4")}\nBackup: Ketamine, then Rocuronium at 50 mg`), {
    text: `${built.replace("\nDisposition: PACU", "")}\nBackup: Ketamine, then Rocuronium at 50 mg`,
    taken: "the room",
  });
  assert.deepEqual(clean(built.replace("Emergence: Sugammadex", "Emergence: in PACU 3")), { text: built.replace("\nEmergence: Sugammadex", ""), taken: "the room" });
  // Typed hard against a drug, the date takes that drug along and no other.
  assert.equal(clean(built.replace("Propofol,", "DOB 3/4/1961)Propofol,")).text, built.replace("Propofol,", "[DATE],"));
  assert.equal(clean(built.replace("Sugammadex", "OR 7, Sugammadex")).text, built);
});

test("S-701: until it is edited the note follows the case, so a value confirmed while it is open is in it", async (t) => {
  const s = await noteOf(t, guessed(true));
  assert.doesNotMatch(s.field().value, /TEE/);
  s.shown.c = guessed(false);
  assert.match(s.field().value, /TEE/);
  assert.deepEqual(titles(s.draw()), ["Copy note"], "nothing to start over");
});

// ---- S-635 ----

test("S-635: while a case is being deleted a page opened from it adds nothing to it; after Undo it does again", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: NOW });
  const data = await stores(t, [mk("a", {}, localDate(NOW)), mk("b", { procedure: "TKA" }, localDate(NOW))]);
  const caseDeletes = createUndoDelete({ setTimer: () => () => {}, locked: () => false, onBackground: () => () => {} });
  const part = (file: string, caseId?: string) =>
    screen(file, data, {
      "features/AppLock": { Private: ({ children }: { children: unknown }) => children },
      "features/case/CaseHistory": { caseDeletes },
      "expo-router": { useRouter: () => ({ push: () => {} }), useLocalSearchParams: () => (caseId ? { caseId } : {}) },
    });
  const list = curatedChecklists[0];
  const offers = (caseId?: string) => {
    const [add, notes] = [part("features/case/AddToCase.tsx", caseId), part("features/case/DoseToNotes.tsx", caseId)];
    const trees = [
      add.draw("AddToCase", { entry: { id: "drug-2", title: "Fentanyl", kind: "drug" } }),
      add.draw("AddPartToCase", { list, keys: [`${list.phases[0].phase}|0`], label: "Setup" }),
      notes.draw("DoseToNotes", { drug: { name: "Fentanyl", dose: "1 mcg/kg" } }),
    ];
    assert.ok(!trees.flat().some((n) => /no longer on this phone/.test(textIn(n))), "it can still come back");
    return trees.flatMap(titles);
  };
  const all = ["Add to case · Lap chole", "Add the 1 ticked to case · Lap chole", "Dose to case notes · Lap chole"];
  assert.deepEqual(offers("a"), all);
  caseDeletes.start("a", () => {});
  assert.deepEqual(offers("a"), []);
  assert.deepEqual(offers(), all.map((x) => x.replace("Lap chole", "TKA")), "a page opened from no case has the next one");
  caseDeletes.undo("a");
  assert.deepEqual(offers("a"), all);
});

// ---- S-442 ----

test("S-442: with another case left, the OR tab says under the Crisis chip what was logged today", async (t) => {
  const { loggedLine } = await import("../features/case/orCaseCards");
  const at = (h: number) => new Date(2026, 11, 24, h).toISOString();
  const cases = [mk("1", {}, TOMORROW), mk("2", { procedure: "TKA" }, TOMORROW)];
  const data = await stores(t, cases);
  const lock = { locked: false };
  const tab = screen("app/(tabs)/or/index.tsx", data, {
    "services/useServiceDay": { useLocalDay: () => TODAY },
    "features/AppLock": { useLock: () => lock, UnlockCard: "UnlockCard" },
    "features/case/orCaseCards": real("../features/case/orCaseCards"),
    "features/case/caseStatus": real("../features/case/caseStatus"),
    "features/case/CaseHistory": { caseDeletes: { subscribe: () => () => {}, snapshot: () => null, isPending: () => false } },
    "services/shell": { useNativeShellPossible: () => false },
  });
  const said = (tree = tab.draw()) => tree.filter((n) => n.type === "Txt").map(textIn).filter((x) => /^Logged today:/.test(x));
  assert.deepEqual(said(), []);
  await data.workspaceStore.update((v) => v.map((c) => (c.id === "1" ? { ...c, loggedAt: at(20) } : c)));
  const tree = tab.draw();
  assert.deepEqual(said(tree), ["Logged today: Lap chole (tomorrow)"]);
  const place = (what: (n: (typeof tree)[number]) => boolean) => tree.findIndex(what);
  assert.ok(place((n) => n.type === "CrisisChip") < place((n) => /^Logged today:/.test(textIn(n)) && n.type === "Txt"));
  assert.ok(place((n) => /^Logged today:/.test(textIn(n)) && n.type === "Txt") < place((n) => n.type === "CasePage"));
  lock.locked = true;
  assert.deepEqual(said(), [], "no case detail under the lock");
  assert.equal(loggedLine([mk("3", { procedure: "TKA" }), mk("1"), mk("2")], TODAY), "Logged today: TKA and 2 more");
});

// ---- S-465 ----

/** Today with every part drawn, and its two stat cards' words. */
const statCards = (data: Awaited<ReturnType<typeof stores>>) => {
  const today = screen("app/(tabs)/today/index.tsx", data, {
    "services/useServiceDay": { useLocalDay: () => TODAY },
    "features/AppLock": { Private: ({ children }: { children: unknown }) => children, useLock: () => ({ locked: false }) },
    "features/today/todayView": real("../features/today/todayView"),
    "features/dev/crashProbe": { crashProbe: () => {} },
  });
  const tree = today.draw();
  const words = tree.filter((n) => n.type === "Txt").map(textIn);
  const after = (title: string) => words[words.indexOf(title) + 1];
  return { pace: after("Pace"), week: after("This week"), charts: tree.filter((n) => n.type === "PaceRing" || n.type === "WeekBars").length };
};

test("S-465: with no case readable, Pace and This week say they cannot be counted and draw no 0", async (t) => {
  const start = { residencyStart: "2024-07-01", residencyYears: "3" as const };
  const well = await stores(t);
  await well.preferencesStore.update((p) => ({ ...p, ...start }));
  assert.deepEqual(statCards(well), { pace: "of minimums on pace", week: "0 logged · 0 filed", charts: 2 });

  const d = new Disk();
  d.manifest[MARKER] = "{not json";
  const data = await stores(t, [], d);
  await data.preferencesStore.update((p) => ({ ...p, ...start }));
  assert.ok(data.acgmeCaseStore.snapshot().error);
  assert.deepEqual(statCards(data), { pace: "Cannot be counted", week: "Cannot be counted", charts: 0 });
});

// ---- S-251 ----

test("S-251: a calculator page keeps the choice just answered in view as its tray grows; a tall set and the case sheet stay put", async (t) => {
  const data = await stores(t);
  const told: any[] = [];
  let tall = 100;
  const colours: any = new Proxy({}, { get: () => colours });
  const kit = { useRevealInScreen: () => (node: unknown) => told.push(node), useScreenPlace: () => ({ toTop: () => {} }), useTheme: () => colours, useRoleStyle: () => ({}) };
  const s = screen("features/ToolPanel.tsx", data, {
    "components/ui": new Proxy(kit, { get: (o: any, k) => o[k] ?? k }),
    "features/KeyboardDone": { useKeyboardHeight: () => 0 },
  });
  const props = { id: "apfel", prefill: {}, answered: {}, pin: true };
  const draw = (more: object = {}) => s.draw("ToolPanel", { ...props, ...more });
  const tree = draw();
  // As React does: the box round each choice is put in its ref.
  const boxes = tree.filter((n) => n.type === "View" && n.props.children?.props?.fold !== undefined);
  assert.equal(boxes.length, 4);
  boxes.forEach((n, i) => n.props.ref({ measureInWindow: (at: (...box: number[]) => void) => at(20, 100 * i, 335, tall) }));
  const spots: number[] = [];
  const measure = () => told.at(-1)?.measureInWindow((_x: number, y: number) => spots.push(y));
  boxes[3].props.children.props.onChange("Yes");
  measure();
  assert.deepEqual(spots, [300], "the fourth factor, not the first");
  tall = 400;
  measure();
  assert.deepEqual(spots, [300], "taller than the room above the tray");
  press(draw(), "Reset inputs");
  assert.equal(told.at(-1), null, "and no longer kept after a reset");
  told.length = 0;
  draw({ pin: false }).find((n) => n.type === "Choice")!.props.onChange("Yes");
  assert.deepEqual(told, []);
});

test("S-742: of a set of options taller than 40% of the window the tapped one is brought into view; the chips give their boxes", async (t) => {
  const data = await stores(t);
  const told: any[] = [];
  const colours: any = new Proxy({}, { get: () => colours });
  const kit = { useRevealInScreen: () => (node: unknown) => told.push(node), useScreenPlace: () => ({ toTop: () => {} }), useTheme: () => colours, useRoleStyle: () => ({}) };
  const s = screen("features/ToolPanel.tsx", data, {
    "components/ui": new Proxy(kit, { get: (o: any, k) => o[k] ?? k }),
    "features/KeyboardDone": { useKeyboardHeight: () => 0 },
  });
  const at = (y: number, h: number) => ({ measureInWindow: (say: (...box: number[]) => void) => say(20, y, 280, h) });
  let tall = 400;
  const tree = s.draw("ToolPanel", { id: "infusion", prefill: {}, answered: {}, pin: true });
  const box = tree.find((n) => n.type === "View" && n.props.children?.props?.fold !== undefined)!;
  box.props.ref({ measureInWindow: (say: (...b: number[]) => void) => say(20, 100, 280, tall) });
  const choice = box.props.children.props;
  choice.options.forEach((o: string, i: number) => choice.optionBox(o, at(300 + 56 * i, 48)));
  const shown = () => {
    let where: number[] = [];
    told.at(-1)?.measureInWindow((...b: number[]) => (where = b));
    return where;
  };
  for (const i of [choice.options.length - 1, 0]) {
    choice.onChange(choice.options[i]);
    assert.deepEqual(shown(), [20, 300 + 56 * i, 280, 48], choice.options[i]);
  }
  tall = 200;
  assert.deepEqual(shown(), [20, 100, 280, 200], "a set that fits is brought in whole");

  const boxes: Record<string, unknown> = {};
  const kitChoice = screen("components/ui/Choice.tsx", data);
  const draw = (more: object) => kitChoice.draw("Choice", { label: "Mix", options: ["Standard mix", "Double"], value: "Double", onChange() {}, ...more });
  const chips = draw({ optionBox: (o: string, b: unknown) => (boxes[o] = b) }).filter((n) => n.type === "View" && n.props.ref);
  chips.forEach((n, i) => n.props.ref(`box ${i}`));
  assert.deepEqual(boxes, { "Standard mix": "box 0", Double: "box 1" });
  assert.equal(draw({}).filter((n) => n.type === "View" && n.props.ref).length, 0, "no box where no page asks for one");
});
