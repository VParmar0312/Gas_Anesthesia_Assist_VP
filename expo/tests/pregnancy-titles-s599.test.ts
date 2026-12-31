/**
 * S-599 to S-601: a typed title of a pregnancy. The patient's name before the weeks is taken out however the weeks are
 * written; months of a pregnancy are no age; and a "C/S" that may be a cesarean is asked about once, never guessed. Each is
 * driven through the readers, stores and screens a title goes through. Synthetic titles and names only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { isPlanned, parseBoardLine, planFromLines, readyToLog as boardReady, unconfirmedLabels, type PlannedCase } from "../content/acgme/board";
import { plannedForLog, plannedFromPlan } from "../content/acgme/planToCase";
import { parsePlanText } from "../content/acgme/parsePlan";
import { logCases } from "../content/caseNow";
import {
  answerAsk,
  confirmAsks,
  enrichFromPlan,
  fromPlanned,
  isGasCases,
  owed,
  pageAsRow,
  startFromText,
  withBuild,
  type GasCase,
} from "../content/caseWorkspace";
import { owedLine } from "../content/logFlow";
import { answerLogQuestion, changeLogAnswer, logQuestions, readyToLog, reopenQuestion } from "../content/logQuestions";
import { batchSplit } from "../features/log/logBatch";
import { wrapUpCards, wrapUpPlan } from "../features/log/wrapUpModel";
import { readCapture } from "../features/capture/readCapture";
import { launch, NOW, row } from "./helpers/cases";
import { Disk } from "./helpers/iosStorage";
import { fileText } from "./helpers/source";
import { appStores, DRAWN, nodes, screen, textIn } from "./helpers/screen";
import { cpuMs } from "./helpers/speed";

const TODAY = "2026-12-22";
const ctx = { today: TODAY, yearInProgram: 2 as const, site: "Main OR", attending: "Attending A" };
/** What Gas keeps of a title: the board's label, the capture sheet's text, and the case's own name. */
const kept = (title: string, staff: string[] = []) => {
  const started = startFromText(title, TODAY, ctx, staff, "c1", NOW, () => undefined, (id) => id, () => []);
  return [parseBoardLine(title, staff)?.label ?? "", readCapture(title, staff).parsed.clean, started?.case.draft.procedure ?? ""].join(" | ");
};
const band = (title: string) => [parseBoardLine(title, [])?.ageBand, readCapture(title, []).parsed.fields.ageBand];

test("S-599: the name before a pregnancy's weeks goes, however the weeks and the operation are written", () => {
  for (const title of [
    "C/S Ormond 38w5d spinal",
    "RLTCS Ormond 39wks CSE",
    "C/S Ormond 38 5/7 spinal",
    "C/S Ormond 38+5 spinal",
    "C/S Ormond 38-5/7 spinal",
    "C/S Ormond 38 wks 5 days spinal",
    "C/S Ormond 38.5 wks spinal",
    "C/S Ormond G2P1 38w5d spinal",
    "C/S Ormond EGA 38w5d spinal",
    "C/S Ormond @ 38w5d spinal",
    "C/S ORMOND 38w5d spinal",
    "RLTCS TIKVA ORMOND 39wks CSE",
    "NSVD Ormond 40 5/7 epidural",
    "Ormond 38w5d C/S spinal",
    "Ormond 34F G2P1 38w5d RLTCS spinal",
    "RLTCS Ormond 34F CSE",
    "Lap appy Ormond 8 mo pregnant GETA",
  ])
    assert.doesNotMatch(kept(title), /ormond|tikva/i, title);
  assert.doesNotMatch(kept("TOLAC Quillon 39 wks epidural"), /quillon/i);
  assert.doesNotMatch(kept("C/S Stone 39w0d spinal"), /stone/i);
});

test("S-599: a small-letter word of the case before the name ends it, and stays", () => {
  for (const [title, words] of [
    ["C/S twins Ormond 36w spinal", "twins"],
    ["C/S breech ORMOND 38w spinal", "breech"],
    ["MCDA twins Kiri Ormond 36w0d C/S CSE", "MCDA twins"],
    ["Fetal distress Ormond 39w4d C/S GETA", "Fetal distress"],
    ["Arrest of descent Ormond 41w2d C/S epidural", "Arrest of descent"],
    ["Kidney stone Ormond 28w ureteroscopy spinal", "Kidney stone"],
    ["Ex lap ectopic Ormond 8w2d GETA", "Ex lap ectopic"],
  ]) {
    assert.doesNotMatch(kept(title), /ormond|kiri/i, title);
    assert.ok(parseBoardLine(title, [])!.label.includes(words), title);
  }
});

test("S-599: a surname that is also a known word still goes before an ordinary age, whatever short form opens the line", () => {
  for (const [title, name] of [
    ["TKA Burns 71M spinal", /burns/i],
    ["CABG Short 66M GETA", /short/i],
    ["ORIF Pemberton 45F GETA", /pemberton/i],
    ["CYSTO Stone 58M GETA", /stone/i],
  ] as const)
    assert.doesNotMatch(parseBoardLine(title, [])!.label, name, title);
});

test("S-599: the words of a diagnosis before the weeks stay; a name between them goes", () => {
  for (const [title, words] of [
    ["Fetal Demise 24w3d IOL epidural", "Fetal Demise"],
    ["FETAL DEMISE 24w3d IOL epidural", "FETAL DEMISE"],
    ["Von Willebrand 38w C/S GETA", "Von Willebrand"],
    ["C/S Factor V Leiden 38w5d GETA", "Factor V Leiden"],
    ["C/S Bell Palsy 36w CSE", "Bell Palsy"],
    ["C/S Mirror Syndrome 30w GETA", "Mirror Syndrome"],
    ["C/S Harrington Rods 38w GETA", "Harrington Rods"],
    ["C/S for Pre E 34w spinal", "Pre E"],
    ["Von Willebrand Ormond 38w C/S GETA", "Von Willebrand"],
  ]) {
    assert.ok(parseBoardLine(title, [])!.label.includes(words), title);
    assert.doesNotMatch(kept(title), /ormond/i, title);
  }
});

test("S-599: the operation, the short forms, the weeks and the staff stay", () => {
  for (const [title, words] of [
    ["TOLAC QUILLON 39 wks epidural", ["TOLAC", "39 wks", "epidural"]],
    ["RLTCS TIKVA ORMOND 39wks CSE", ["RLTCS", "39wks", "CSE"]],
    ["C/S Placenta Previa 36w2d GETA", ["Placenta Previa", "36w2d"]],
    ["RLTCS Bilateral Salpingectomy 39w0d spinal", ["Bilateral Salpingectomy"]],
    ["C/S Fetal Distress 39w0d GETA", ["Fetal Distress"]],
    ["C/S SEVERE PREECLAMPSIA 34w1d GETA", ["SEVERE PREECLAMPSIA"]],
    ["URS Kidney Stone 24 wks pregnant GETA", ["Kidney Stone"]],
    ["TAP Block 39 wks C/S", ["TAP Block"]],
    ["Lap Chole 20+4 GETA", ["Lap Chole"]],
    ["AV Fistula 62F MAC", ["AV Fistula"]],
    ["ACDF C5 6/7 GETA", ["ACDF C5 6/7"]],
  ] as const)
    for (const w of words) assert.ok(parseBoardLine(title, [])!.label.includes(w), `${title}: ${w}`);
  for (const title of ["C/S Okafor 39w1d spinal", "RLTCS Dr. Okafor 39wks spinal"]) {
    const line = parseBoardLine(title, ["Okafor"])!;
    assert.equal(line.attending, "Okafor", title);
    assert.deepEqual(line.findings, [], title);
  }
});

test("S-600: months of a pregnancy, or since a birth, are no age; a child's months are", () => {
  for (const title of [
    "8 months pregnant, ORIF ankle spinal",
    "IUP 8 mo lap appy GETA",
    "G1P0 7 mo knee scope spinal",
    "gestation 5 mo cerclage spinal",
    "8 mo postpartum tubal GETA",
    "3 mo post partum lap chole GETA",
  ]) {
    assert.deepEqual(band(title), [undefined, undefined], title);
    assert.match(kept(title), /\d mo/, title);
  }
  for (const title of ["8 mo M hernia GETA", "infant 8 mo hernia GETA", "8 mo old hernia GETA"])
    assert.deepEqual(band(title), ["3 months to <3 years", "3 months to <3 years"], title);
  assert.deepEqual(band("28F 8 months pregnant ORIF ankle spinal"), ["12 to <65 years", "12 to <65 years"]);
});

const ASKED = ["stat C/S GA 30F bradycardia", "elective CS spinal morphine", "28F CS 34 wks PPROM spinal", "C/S sentinel event, GA"];
test("S-601: a C/S that may be a cesarean is asked about; a read one, a neck, a consult, a culture or a past one is not", () => {
  for (const title of ASKED) {
    const line = parseBoardLine(title, [])!;
    assert.deepEqual([line.category, line.askCategory], [undefined, true], title);
  }
  for (const title of [
    "C/S Ormond 38w5d spinal",
    "RLTCS 39wks CSE",
    "C/S fusion C4-6 GETA",
    "C/S stenosis, PCF, GETA",
    "MRI C/S w/wo, MAC",
    "cards c/s, TAVR MAC",
    "c/s for lines",
    "stat c/s airway",
    "wound C/S and washout, MAC",
    "bronch BAL C/S, MAC",
    "C/S trach GETA",
    "TAH, 3 prior C/S, GETA",
    "C/S scar ectopic, lsc, GETA",
    "C/S 62M GETA",
    "CS 67M CABG",
    "CS lead extraction GETA",
    "EGD under CS",
    "Lap chole GETA",
  ])
    assert.equal(parseBoardLine(title, [])?.askCategory, undefined, title);
  const long = `CS ${"cs c/s spinal case ".repeat(400)}`;
  const took = cpuMs(() => parseBoardLine(long, []));
  assert.ok(took < 4000, `${took} ms`);
});

/** A title as the board keeps it, its ASA class and age band answered. */
const planned = (title: string, id = "G-22224"): PlannedCase => {
  const [p] = planFromLines([parseBoardLine(title, [])!], TODAY, ctx);
  p.draft = { ...p.draft, caseId: id, attending: "Attending A" };
  return p;
};
const asked = (title = ASKED[0], id?: string): GasCase => {
  const c = fromPlanned(planned(title, id), NOW);
  return answerAsk(answerAsk(c, "asa", "2", NOW), "ageBand", "12 to <65 years", NOW);
};
const category = (c: GasCase) => (c.draft.kind === "procedure" ? c.draft.category : "pain");

test("S-601: the question goes with the case from every way in, and it holds no guess", () => {
  const p = planned(ASKED[0]);
  assert.deepEqual(p.unconfirmed, ["asa", "category"]);
  assert.deepEqual(unconfirmedLabels(p), ["ASA class", "Procedure category"]);
  assert.ok(isPlanned([p]));
  assert.ok(!isPlanned([{ ...p, unconfirmed: ["toString"] }]));
  assert.equal(boardReady([{ ...p, unconfirmed: ["category"] }], TODAY).length, 0);
  const parsed = parsePlanText(ASKED[0], []);
  assert.ok(plannedForLog(parsed, {}, ctx, TODAY, new Set()).unconfirmed?.includes("category"));
  const plan = plannedFromPlan(parsed, { asa: 2, ageBand: "12 to <65 years" }, ctx, TODAY, new Set());
  assert.deepEqual("planned" in plan && plan.planned.unconfirmed, ["category"]);
  const started = startFromText(ASKED[0], TODAY, ctx, [], "c1", NOW, () => undefined, (id) => id, () => [])!.case;
  for (const c of [started, asked()]) {
    assert.equal(c.asks!.filter((a) => a.field === "category").length, 1);
    assert.equal(category(c), undefined);
    assert.ok(isGasCases([c]));
  }
});

test("S-601: each answer closes the question, No listed category too, and the case is not held up as unfinished", () => {
  const c = asked();
  assert.ok(!owed(c).includes("Procedure category"));
  assert.equal(owedLine(c), "When you log it, Gas will ask for: procedure category.");
  const [q, ...more] = logQuestions(c);
  assert.deepEqual(more, []);
  assert.deepEqual(
    [q.question, q.options, q.suggested, q.allowOther],
    ["Procedure category?", ["Cesarean section", "High-risk cesarean section", "No listed category"], undefined, true],
  );
  for (const [answer, want] of [["Cesarean section", "Cesarean section"], ["No listed category", undefined], ["Vaginal delivery", "Vaginal delivery"]] as const)
    for (const next of [answerLogQuestion(c, "category", [answer], NOW), answerAsk(c, "category", answer, NOW, true), changeLogAnswer(c, "category", [answer], NOW)]) {
      assert.equal(category(next), want, answer);
      assert.equal(next.asks, undefined, answer);
      assert.ok(readyToLog(next), answer);
    }
  assert.equal(answerAsk(c, "category", "Neck", NOW, true), c);
  assert.ok(reopenQuestion(c, "category")!.options.includes("No listed category"));
  // Where the question does not offer it, it is no category.
  const other = { ...c, asks: [{ field: "category" as const, question: "Which?", options: ["Cesarean section", "Vaginal delivery"] }] };
  assert.equal(answerAsk(other, "category", "No listed category", NOW, true), other);
});

test("S-601: the one-tap batch leaves such a case to Wrap up, which asks; a logged case is never asked", () => {
  const c = asked();
  const plain = asked("RLTCS 39wks CSE", "G-22222");
  assert.deepEqual(batchSplit([c, plain]), { log: [plain], check: [c] });
  const [card] = wrapUpCards([c], {}, [c], TODAY);
  assert.deepEqual(card.questions.map((q) => q.field), ["category"]);
  assert.ok(card.questions[0].options.includes("No listed category") && card.questions[0].options.includes("Vaginal delivery"));
  // The answers are long, so at large text they wrap instead of running off the sheet.
  assert.match(fileText("features/log/WrapUpRow.tsx").replace(/\s+/g, " "), /title=\{o\} subtle wrap /);
  assert.deepEqual(wrapUpPlan([c], {}, NOW).log, []);
  const done = wrapUpPlan([c], { [c.id]: [{ field: "category", values: ["No listed category"] }] }, NOW);
  assert.deepEqual([done.log, category(done.cases[0])], [[c.id], undefined]);
  assert.equal(logCases([c], [], [c.id], NOW).cases[0].asks, undefined);
  assert.equal(fromPlanned({ ...planned(ASKED[0]), unconfirmed: ["category"], loggedAt: NOW.toISOString() }, NOW).asks, undefined);
  assert.equal(pageAsRow(c, row("G-22224", TODAY)).asks, undefined);
});

test("S-601: a plan that states the category answers the question; a suggestion neither fills it nor asks twice", () => {
  const c = asked();
  const told = enrichFromPlan(c, parsePlanText("Repeat cesarean section, spinal", []), "plan", NOW, () => undefined, (id) => id).case;
  assert.deepEqual([category(told), told.asks], ["Cesarean section", undefined]);
  const merged = {
    fields: { category: { value: "Cesarean section", from: "suggested", evidence: "" } },
    prepare: [], setupIds: [], attendingPrefs: [], calculators: [],
    questions: [{ field: "category", question: "Which?", options: ["Cesarean section", "Vaginal delivery"] }],
  };
  const built = withBuild(c, { kind: "model", merged, source: {} } as never, "plan", NOW, () => undefined, (id) => id);
  assert.equal(category(built), undefined);
  assert.deepEqual(built.asks, confirmAsks(["category"]));
});

test("S-601: tonight's board and the case page ask it, and the answer is kept", async (t) => {
  await launch(new Disk());
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  await data.boardStore.update(() => [{ ...planned(ASKED[0]), unconfirmed: ["category"] }]);
  const router = { useLocalSearchParams: () => ({ manage: "1" }), useRouter: () => ({ push: () => {} }), Redirect: "Redirect" };
  const board = screen("app/board.tsx", data, {
    "expo-router": router,
    "services/useServiceDay": { useServiceDay: () => ({ today: TODAY, date: TODAY, choice: { options: ["Today", "Tomorrow"], value: "Today" }, retain: () => {}, reset: () => {} }) },
    "features/log/useKnownNames": { useKnownNames: () => ({ attendings: [], sites: [] }) },
  });
  const find = (tree: ReturnType<typeof nodes>, label: string) => tree.find((n) => n.type === "Choice" && n.props.label === label);
  let tree = board.draw();
  assert.match(textIn(tree.filter((n) => n.type === "Txt")), /To set: Procedure category/);
  const choice = find(tree, "Procedure category")!;
  assert.deepEqual([choice.props.value, choice.props.options], ["", ["Cesarean section", "High-risk cesarean section", "No listed category", "Other"]]);
  choice.props.onChange("Other");
  assert.ok(find(board.draw(), "Procedure category")!.props.options.includes("Vaginal delivery"));
  choice.props.onChange("No listed category");
  for (let i = 0; i < 20; i++) await new Promise<void>((r) => setImmediate(r));
  assert.equal(data.boardStore.snapshot().data[0].unconfirmed, undefined);
  tree = board.draw();
  assert.equal(find(tree, "Procedure category"), undefined);
  // The preview of a pasted board says so before anything is kept.
  tree.find((n) => n.props.label === "OR board")!.props.onChange(ASKED[0]);
  board.draw().find((n) => n.props.title === "Read the board")!.props.onPress();
  assert.match(textIn(board.draw().filter((n) => n.type === "Txt")), /category to set/);

  const c = asked(ASKED[0], "G-22229");
  await data.workspaceStore.update(() => [c]);
  const page = screen("features/case/BoardAsks.tsx", data, { "features/case/AskChoice": DRAWN, "features/case/Details": { Details: "Details" } });
  const drawn = page.draw("BoardAsks", { c });
  const ask = find(drawn, "Procedure category?")!;
  assert.deepEqual(ask.props.options, ["Cesarean section", "High-risk cesarean section", "No listed category", "Other"]);
  ask.props.onChange("No listed category");
  for (let i = 0; i < 40; i++) await new Promise<void>((r) => setImmediate(r));
  assert.equal(data.workspaceStore.snapshot().data.find((x) => x.id === c.id)?.asks, undefined);
});
