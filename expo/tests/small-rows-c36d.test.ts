/**
 * T-C3.6d, the small rows of "One sheet": About this result (S-888, 79), what Done refuses in the first run (90, 91), a count of one
 * (93), and the close tests of S-161, S-255 and S-801. Synthetic data only.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { space, stack, typeScale } from "../constants/theme";
import type { AcgmeCase } from "../content/acgme/caseModel";
import { credentialingHtml } from "../content/acgme/exportCases";
import { graduationPrompt } from "../content/acgme/graduation";
import { parsePlanText } from "../content/acgme/parsePlan";
import { checklistFor } from "../content/caseChecklists";
import { deriveRequirements } from "../content/cases";
import { addChecklist, addMyChecklist, applyCaseBuild, applyPlanForm, enrichFromPlan, newCase, type GasCase } from "../content/caseWorkspace";
import type { MyChecklist } from "../content/myChecklists";
import { nearProcedure } from "../content/nearProcedure";
import { emptyPlanForm, type PlanForm } from "../content/planForm";
import * as logBatch from "../features/log/logBatch";
import { wrapUpFooter, wrapUpSaid } from "../features/log/wrapUpWords";
import { paceWords } from "../features/today/todayView";
import { counted } from "../utils/counted";
import { openFromRoot, staysOnCapture } from "../content/sheetOpener";
import { row } from "./helpers/cases";
import { common, phone } from "./helpers/keyboardPhone";
import { Disk } from "./helpers/iosStorage";
import { appStores, DRAWN, press, screen, textIn } from "./helpers/screen";
import { firstRun, kit } from "./helpers/sheetPages";
import { fileText, ROOT } from "./helpers/source";
import { until } from "./helpers/underReact";

const real = createRequire(__filename);
const data = {} as Parameters<typeof screen>[1];

test("S-888 (79): About this result is the app's one sheet, drawn over the case: Close, Crisis, and nothing to confirm", () => {
  const info = screen("components/ui/InfoSheet.tsx", data);
  const draw = () => info.draw("InfoSheet", { title: "About this result", children: "words" });
  assert.ok(!draw().some((n) => n.type === "CaseEditorSheet"));
  press(draw(), "About this result");
  const { children, onCancel, ...sheet } = draw().find((n) => n.type === "CaseEditorSheet")!.props;
  // The sheet's bar has Close and Crisis itself (CaseEditorSheet); no `actions` is no footer, and no `nativeSheet` is a drawn one.
  assert.deepEqual([children, sheet], ["words", { title: "About this result", dirty: false, closeLabel: "Close" }]);
  onCancel();
  assert.ok(!draw().some((n) => n.type === "CaseEditorSheet"));
});

test("T-C3.6: a sheet's sections stand 24 below what is above them and 8 above what they hold", () => {
  const rules = screen("features/ResultDetails.tsx", data).draw("ResultDetails", { builds: [{ at: "2026-12-12T12:00:00.000Z", rules: "x" }] });
  const heads = rules.filter((n) => n.type === "Section").map((n) => [n.props.label, n.props.within]);
  assert.deepEqual(heads, [["Results for this case", space.md]]);
  assert.ok(!rules.some((n) => n.type === "Heading"));
  assert.match(fileText("features/ResultDetails.tsx"), /<Section label="On-device checks" within=\{space\.md\}>/);
  assert.match(fileText("features/attending/MessageAttending.tsx"), /<Section label=\{`What \$\{[^}]+\} prefers`\} within=\{space\.md\}>/);
  // The gap of what holds them (CaseEditorSheet's body), and what a section adds to it.
  assert.match(fileText("features/CaseEditorSheet.tsx"), /padding: space\.lg,\s*gap: space\.md,/);
  const section = screen("components/ui/Section.tsx", data, { "components/ui/Txt": { useRoleStyle: () => ({}), useRoleProps: () => ({}) }, "components/ui/theme": { useTheme: () => ({}) } });
  const top = (props: object) => section.draw("Section", { label: "A", ...props })[0].props.style;
  assert.deepEqual([space.md + top({ within: space.md }).marginTop, top({ within: space.md }).gap], [stack.section, 8]);
  assert.equal(16 + top({}).marginTop, stack.section, "on a page as before");
});

/** The first-run sheet, open; `shown` counts what was asked to come into view. */
async function training(t: TestContext, { scale = 1, sheet = true } = {}) {
  const shown: unknown[] = [];
  const p = await firstRun(t, {
    scale, sheet,
    modules: {
      "features/TrainingSetup": DRAWN, "features/Refused": DRAWN, "features/case/undoDelete": { refusedText: (e: Error) => e.message },
      "components/ui": kit({ useRevealInScreen: () => (node: unknown) => void shown.push(node) }),
    },
  });
  await p.tap("Set up");
  const prefs = () => p.data.preferencesStore.snapshot().data;
  const fields = () => p.parts().filter((x) => x.type === "Field").map((x) => x.props.label as string);
  /** What is said, under which box (the last one over it), and how much of what stands over it comes with it. */
  const refusal = () => {
    const parts = p.parts(), at = parts.findIndex((x) => x.type === "Notice");
    if (at < 0) return null;
    const over = parts.slice(0, at).reverse().find((x) => x.type === "View" && x.props.style?.marginTop < 0);
    return {
      why: textIn(parts[at] as never), over: over?.props.style.paddingTop as number | undefined,
      box: parts.slice(0, at).filter((x) => x.type === "Field").at(-1)?.props.label as string | undefined,
    };
  };
  return { ...p, prefs, fields, refusal, shown };
}
const EXACT = "Enter the exact start date";

test("S-888 (90): what Done refuses is said under its box and comes into view with it; at the accessibility sizes it says which", async (t) => {
  for (const sheet of [true, false])
    for (const [scale, over, named] of [[1, 92, false], [1.3, 120, false], [2, 2 * space.lg + 2 * typeScale.body.line, true]] as const) {
      const p = await training(t, { scale, sheet });
      const wrong = async (label: string, name: string, text: string, right: string, why: RegExp) => {
        await p.type(label, text);
        await p.tap("Done");
        const said = p.refusal()!, times = p.shown.length;
        assert.match(said.why, why);
        assert.equal(said.why.startsWith(`${name}: `), named, `${scale}: ${said.why}`);
        assert.deepEqual([said.box?.startsWith(label), said.over], [true, over], `${label} at ${scale}`);
        assert.ok(times > 0, "it comes into view");
        await p.tap("Done");
        assert.ok(p.shown.length > times, "and again for the same words");
        await p.type(label, right);
        assert.equal(p.refusal(), null, `${label}: put right, the reason is over`);
      };
      await wrong("Main site", "Main site", "MRN 12345678", "Main OR", /patient information/);
      await wrong("Usual attending", "Usual attending", "MRN 12345678", "Attending A", /patient information/);
      await p.tap(EXACT);
      await wrong("Residency start", "Residency start", "2026-13-40", "2024-08-15", /real date that has already passed/);
      assert.equal(p.prefs().trainingAsked, undefined);
      await p.close();
    }
});

test("S-888 (91): with the exact start open there is one Program length and one button to end with, and Done keeps the start", async (t) => {
  for (const sheet of [true, false]) {
    const p = await training(t, { sheet });
    const titles = () => p.parts().filter((x) => ["Button", "AsyncButton"].includes(x.type) && !x.props.subtle && !x.props.plain && !x.props.bar && x.props.title !== "Set up").map((x) => x.props.title);
    const lengths = () => p.parts().filter((x) => x.type === "Choice" && x.props.label === "Program length").length;
    const choose = (label: string, to: string) => p.step("tap", () => p.parts().find((x) => x.type === "Choice" && x.props.label === label)!.props.onChange(to), 20);
    // The Year sets the checklist depth, and the exact start moves it (S-010): Done writes both.
    await choose("Year", "CA-1");
    assert.equal(p.prefs().caseDepth, "full");
    const before = titles();
    await p.tap(EXACT);
    assert.deepEqual([lengths(), titles(), p.has(EXACT)], [1, before, false]);
    assert.deepEqual(before.filter((x: string) => x !== "Crisis"), ["Done"]);
    await choose("Program length", "4 years");
    assert.equal(p.prefs().caseDepth, "full");
    // Held as anything typed here: put away and opened again, it is there.
    await p.type("Residency start", "2024-08-15");
    await p.step("tap", () => p.parts().find((x) => x.props.onAccessibilityEscape)!.props.onAccessibilityEscape(), 20);
    assert.equal(p.has("Done"), false);
    await p.tap("Set up");
    assert.equal(p.field("Residency start")?.value, "2024-08-15");
    await p.tap("Done");
    await until(() => p.prefs().trainingAsked);
    const { residencyStart, residencyYears, trainingAsked, caseDepth, caseDepthFrom } = p.prefs();
    assert.deepEqual([residencyStart, residencyYears, trainingAsked, caseDepth, caseDepthFrom], ["2024-08-15", "4", true, "focused", "training"]);
    await p.settle();
    await p.close();
  }
});

test("S-888 (91): an exact start left empty changes nothing, and a Year chosen after it counts", async (t) => {
  const p = await training(t);
  await p.tap(EXACT);
  await p.type("Residency start", "2024-08-15");
  await p.step("tap", () => p.parts().find((x) => x.type === "Choice" && x.props.label === "Year")!.props.onChange("CA-1"), 20);
  assert.deepEqual([p.has(EXACT), p.fields().some((x) => x.startsWith("Residency start"))], [true, false]);
  const start = p.prefs().residencyStart;
  assert.match(start!, /-07-01$/);
  await p.tap(EXACT);
  assert.equal(p.field("Residency start")!.value, "");
  await p.tap("Done");
  await until(() => p.prefs().trainingAsked);
  assert.equal(p.prefs().residencyStart, start);
  await p.settle();
  await p.close();
});

/** The sheet put away without an answer, `store` stored from elsewhere (Preferences, the Log tab, a restored backup), and Set up again. */
type Training = Awaited<ReturnType<typeof training>>;
const later = async (p: Training, store: object) => {
  await p.step("tap", () => p.parts().find((x) => x.props.onAccessibilityEscape)!.props.onAccessibilityEscape(), 20);
  assert.equal(p.has("Done"), false);
  await p.step("later", () => p.data.preferencesStore.update((v) => ({ ...v, ...store })), 20);
  await p.tap("Set up");
};
const pick = (p: Training, label: string, to: string) => p.step("tap", () => p.parts().find((x) => x.type === "Choice" && x.props.label === label)!.props.onChange(to), 20);
const typedStart = (p: Training) => p.field("Residency start")?.value;
const stored = (p: Training) => [p.prefs().residencyStart, p.prefs().residencyYears, p.prefs().homeSite];

test("S-888 (91): an exact start typed here is neither drawn nor stored over a start stored later from elsewhere", async (t) => {
  for (const sheet of [true, false]) {
    const p = await training(t, { sheet });
    await p.type("Main site", "Old site");
    await p.tap(EXACT);
    await p.type("Residency start", "2024-08-15");
    await later(p, { residencyStart: "2025-07-01", residencyYears: "3", homeSite: "New site" });
    assert.deepEqual([typedStart(p), p.field("Main site")!.value], ["", "New site"]);
    await p.tap("Done");
    await until(() => p.prefs().trainingAsked);
    assert.deepEqual(stored(p), ["2025-07-01", "3", "New site"]);
    await p.settle();
    await p.close();

    // A refused one takes its reason with it, and it does not come back when a choice made here stores again what it was typed over.
    const q = await training(t, { sheet });
    await pick(q, "Year", "CA-2");
    const [first] = stored(q);
    await q.tap(EXACT);
    await q.type("Residency start", "2026-13-40");
    await q.tap("Done");
    assert.ok(q.refusal());
    await later(q, { residencyStart: "2024-07-01", residencyYears: "4" });
    assert.deepEqual([typedStart(q), q.refusal()], ["", null]);
    await q.type("Residency start", "2");
    assert.equal(q.refusal(), null, "nor as the next one is typed");
    await q.type("Residency start", "2024-08-15");
    await later(q, { residencyStart: first, residencyYears: "3" });
    await pick(q, "Program length", "4 years");
    assert.deepEqual([stored(q).slice(0, 2), typedStart(q)], [["2024-07-01", "4"], ""], "what the second was typed over is stored again");
    await q.tap("Done");
    await until(() => q.prefs().trainingAsked);
    assert.deepEqual(stored(q).slice(0, 2), ["2024-07-01", "4"]);
    await q.settle();
    await q.close();
  }
});

test("S-888 (91): the length chosen here moves the stored start and never drops the exact one typed", async (t) => {
  for (const sheet of [true, false])
    for (const refused of [false, true]) {
      const p = await training(t, { sheet });
      await pick(p, "Year", "CA-2");
      assert.deepEqual(stored(p).slice(0, 2), ["2025-07-01", "3"]);
      await p.tap(EXACT);
      await p.type("Residency start", "2024-08-15");
      // Every drawing on the way has it too: gone for one, the words in the field would jump.
      const seen = new Set<string | undefined>();
      const stop = p.data.preferencesStore.subscribe(() => void (async () => {
        for (let i = 0; i < 40; i++) await Promise.resolve(seen.add(typedStart(p)));
      })());
      p.raw.refuse = () => refused;
      await pick(p, "Program length", "4 years");
      stop();
      assert.deepEqual([...seen], ["2024-08-15"]);
      assert.deepEqual([stored(p).slice(0, 2), typedStart(p)], [refused ? ["2025-07-01", "3"] : ["2024-07-01", "4"], "2024-08-15"]);
      p.raw.refuse = () => false;
      // Twice as fast as the phone stores, and once more after the sheet was put away and nothing else was stored.
      await p.step("tap", () => {
        const { onChange } = p.parts().find((x) => x.type === "Choice" && x.props.label === "Program length")!.props;
        onChange("3 years");
        onChange("4 years");
      }, 40);
      await later(p, {});
      assert.deepEqual([stored(p).slice(0, 2), typedStart(p)], [["2024-07-01", "4"], "2024-08-15"]);
      await pick(p, "Program length", "3 years");
      assert.equal(typedStart(p), "2024-08-15");
      await p.tap("Done");
      await until(() => p.prefs().trainingAsked);
      assert.deepEqual(stored(p).slice(0, 2), ["2024-08-15", "3"]);
      await p.settle();
      await p.close();

      // After the length was chosen here, a start stored from elsewhere still counts over the one typed; what was stored first too.
      for (const [start, years] of [["2023-07-01", "3"], ["2025-07-01", "3"]]) {
        const q = await training(t, { sheet });
        await pick(q, "Year", "CA-2");
        await q.tap(EXACT);
        await q.type("Residency start", "2024-08-15");
        await pick(q, "Program length", "4 years");
        await later(q, { residencyStart: start, residencyYears: years });
        assert.equal(typedStart(q), "");
        await q.tap("Done");
        await until(() => q.prefs().trainingAsked);
        assert.deepEqual(stored(q).slice(0, 2), [start, years]);
        await q.settle();
        await q.close();
      }
    }
});

test("S-888 (93): one is said as one wherever Gas counts", () => {
  assert.deepEqual([0, 1, 2].map((n) => counted(n, "case")), ["0 cases", "1 case", "2 cases"]);
  assert.equal(counted(2, "This case", "These cases"), "2 These cases");
  assert.deepEqual([1, 2].map((n) => wrapUpSaid(n, 0)), ["Logged 1. File it from Ready to file.", "Logged 2. File them from Ready to file."]);
  assert.deepEqual([1, 2].map((n) => wrapUpSaid(n, 0, n)), ["Logged 1. Check it on your ACGME list first.", "Logged 2. Check them on your ACGME list first."]);
  assert.deepEqual([1, 2].map((n) => wrapUpFooter(0, 0, 0, 0, n).note), ["This case needs a detail typed in on its case page.", "These cases need a detail typed in on their case page."]);
  const [one, two] = [row("G-7K3Q1", "2026-12-15"), row("G-7K3Q2", "2026-12-15")];
  const html = (cases: (typeof one)[]) => credentialingHtml(cases, deriveRequirements([], cases), new Date("2026-12-16T12:00:00Z"));
  assert.match(html([one]), /<p>1 case logged in Gas/);
  assert.match(html([one, two]), /<p>2 cases logged in Gas/);
  assert.match(graduationPrompt({ start: "2024-07-01", years: 3 }, "2027-06-30")!, /ends in 1 day \(2027-07-01\)/);
  assert.match(graduationPrompt({ start: "2024-07-01", years: 3 }, "2027-06-29")!, /ends in 2 days \(2027-07-01\)/);
  assert.deepEqual([1, 2].map((total) => paceWords({ total, unsure: 3 })), ["of 1 minimum on pace", "of 2 minimums on pace"]);
  // Nowhere a number stands beside a word that is always many: `counted`, or a choice of its own, says which.
  for (const file of COUNTS) assert.doesNotMatch(fileText(file), ALWAYS_MANY, file);
});
const ALWAYS_MANY = /\$\{[^{}]*\} (?!of )(?:[a-z]+ ){0,3}(?:cases|items|points|days|months|lines|numbers|questions|fields|sentences|minimums)\b/;
const COUNTS = [
  "app/(tabs)/today/pediatric-setup.tsx", "app/case-plan.tsx", "content/acgme/exportCases.ts", "content/acgme/graduation.ts", "content/caseWorkspace.ts",
  "features/CaseChecklist.tsx", "features/CaseList.tsx", "features/ExportCases.tsx", "features/case/AddToThisCase.tsx", "features/case/CasePage.tsx",
  "features/case/DidYouMean.tsx", "features/filing/MatchCardView.tsx", "features/log/LogTodayButton.tsx", "features/log/WrapUp.tsx", "features/today/todayView.ts",
];

const AT = new Date(2026, 11, 22, 12);
const items = (n: number, title = "Mine") => ({ id: "my-1", title, phases: [{ phase: "Room", items: ["Suction on", "Warmer on"].slice(0, n).map((text) => ({ text, done: false })) }], updatedAt: AT.toISOString() });
const aCase = (more: Partial<AcgmeCase> = {}): GasCase => newCase("c1", row("G-7K3Q1", "2026-12-22", { procedure: "Lap chole", ...more } as never), "name", "synthetic", AT);

test("S-888 (93): What was added counts one as one, for every way an item comes to a case or leaves it", () => {
  const last = (c: GasCase) => c.history.at(-1)!.added;
  const setup = checklistFor("setup-lap-chole")!;
  /** That setup's checklist with its first `n` items. */
  const list = (n: number) => ({ ...setup, phases: [{ ...setup.phases[0], items: setup.phases.flatMap((p) => p.items).slice(0, n) }] });
  const name = () => "Lap chole";
  const said = (n: number) => {
    const plan = enrichFromPlan(aCase(), parsePlanText("Lap chole", []), "plan", AT, () => list(n), name);
    const build = { fields: {}, setupIds: [setup.setupId], suggestedSetupIds: [], prepare: [], calculators: [], attendingPrefs: [], questions: [], conflicts: [] };
    const built = applyCaseBuild(aCase(), build, "plan", AT, () => list(n), name);
    return [last(addChecklist(aCase(), list(n), "Lap chole", AT).case), last(addMyChecklist(aCase(), items(n), AT).case), plan.added.at(-1), built.added.at(-1)];
  };
  assert.deepEqual(said(1), ["+1 item from Lap chole", "+1 item from “Mine”", "+1 item from Lap chole", "+1 item from Lap chole"]);
  assert.deepEqual(said(2), ["+2 items from Lap chole", "+2 items from “Mine”", "+2 items from Lap chole", "+2 items from Lap chole"]);
  // The plan form: what came and what went are counted together.
  const saved = (c: GasCase, chips: PlanForm["chips"]) => applyPlanForm(c, { ...emptyPlanForm(AT), chips }, AT).case;
  const one = saved(aCase(), { induction: ["Propofol"] }), two = saved(one, { induction: ["Propofol"], destination: ["PACU"] });
  const [three, none] = [saved(aCase(), { induction: ["Propofol"], destination: ["PACU"] }), saved(one, {})];
  assert.deepEqual([one, two, three, none, saved(one, { induction: ["Etomidate"] })].map(last), [
    "plan form saved (+1 item)", "plan form saved (+1 item)", "plan form saved (+2 items)", "plan form saved (−1 item)", "plan form saved (+1 −1 items)",
  ]);
});

/** The stores of a launch with `pages`, and the lists of My checklists. */
async function stores(t: TestContext, pages: GasCase[], lists: MyChecklist[] = []) {
  const { data: d } = appStores(t, new Disk());
  await Promise.all(d.allStores.map(({ store }) => store.load()));
  await d.workspaceStore.update(() => pages);
  await d.myChecklistStore.update(() => lists);
  const kept = () => d.workspaceStore.snapshot().data[0];
  return { d, kept, save: (f: (c: GasCase) => GasCase) => d.workspaceStore.update((v) => v.map(f)) };
}

test("S-888 (93): the case, its plan form, the match card, Log today's cases and the pediatric page say one as one", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: AT });
  for (const n of [1, 2]) {
    const s = n === 1 ? "" : "s", notes: string[] = [];
    const setNote = (x: string) => void notes.push(x);
    const a = await stores(t, [aCase()], [items(n)]);
    const add = screen("features/case/AddToThisCase.tsx", a.d);
    const adding = () => add.draw("AddToThisCase", { c: a.kept(), save: a.save, staff: [], setNote });
    press(adding(), "Use one of mine");
    await press(adding(), "Mine");

    // One letter off, with all but the last `n` of its checklist on the case.
    const slip = aCase({ procedure: "apendectomy" } as never), near = nearProcedure("apendectomy")!;
    const whole = near.setups.reduce((c, x) => addChecklist(c, checklistFor(x.setupId)!, x.title, AT).case, slip).checklist;
    const b = await stores(t, [{ ...slip, checklist: whole.slice(0, -n) }]);
    await press(screen("features/case/DidYouMean.tsx", b.d).draw("DidYouMean", { c: b.kept(), save: b.save, setNote }), `Did you mean ${near.meant}? Add its checklist`);
    assert.deepEqual(notes, [`Added ${n} item${s} from “Mine”.`, `Added ${n} item${s} from ${near.setups.map((x) => x.title).join(" and ")}.`]);

    // The plan form's page: a checklist by its short name in a note, and the plan's sentences that the form says too.
    const form = { ...emptyPlanForm(AT), chips: { induction: ["Propofol"], destination: ["PACU"] } };
    const says = ["Propofol 2 mg/kg", "PACU"].slice(0, n).map((text) => ({ text, done: false, from: "plan" as const, phase: "Your plan", source: "plan" }));
    const p = await stores(t, [{ ...aCase(), planForm: form, checklist: says }], [items(n)]);
    const plan = screen("app/case-plan.tsx", p.d, {
      "expo-router": { useRouter: () => ({ replace() {} }), useLocalSearchParams: () => ({ id: "c1" }) },
      "services/caseBuild": { buildInBackground() {}, setupTitleOf: (x: string) => x },
    });
    const heads = plan.draw().filter((x) => x.type === "Heading").map(textIn);
    assert.ok(heads.includes(n === 1 ? "1 of your plan's sentences repeats the form" : "2 of your plan's sentences repeat the form"), heads.join(" | "));
    await press(plan.draw(), "Keep only the form's lines");
    assert.equal(p.kept().history.at(-1)!.added, `removed ${n} plan sentence${s} the form covers`);
    plan.draw().find((x) => x.type === "Field" && x.props.label === "Your notes")!.props.onChange(".mine");
    await press(plan.draw(), "Add my checklist “Mine”");
    assert.ok(plan.draw().some((x) => x.type === "Notice" && textIn(x) === `Added ${n} item${s} from “Mine” to the case.`));

    const line = { id: "site", label: "Site", intended: "Main OR", onPage: "Main OR", status: "match" };
    const card = { rows: [line, { ...line, id: "attending" }].slice(0, n), ready: false, reviewed: [], mapVersion: 1, matched: n, toSet: 0, toCheck: 0, summary: "" };
    const match = screen("features/filing/MatchCardView.tsx", data).draw("default", { card, caseId: "G-7K3Q1", onReadAgain() {}, onSubmit() {} });
    assert.equal(match.find((x) => x.type === "Accordion")!.props.title, `${n} matching field${s}`);

    // Logged to finish later: each has no attending yet.
    const owing = ["a", "b"].slice(0, n).map((id) => ({ ...aCase({ attending: "", caseId: `G-7K3${id}1` }), id }));
    const l = await stores(t, owing);
    const today = screen("features/log/LogTodayButton.tsx", l.d, {
      "features/case/CaseHistory": { caseDeletes: { subscribe: () => () => {}, snapshot: () => 0, isPending: () => false } },
      "features/log/logBatch": logBatch,
      "features/log/useCountLine": { useCountLine: () => () => null, withCount: (x: string) => x },
      "services/useServiceDay": { useLocalDay: () => "2026-12-22" },
    });
    await today.draw("LogTodayButton").find((x) => x.type === "AsyncButton")!.props.action();
    assert.match(textIn(today.draw("LogTodayButton").find((x) => x.type === "Notice")), n === 1 ? / 1 still needs details\. / : / 2 still need details\. /);
  }
  const { d } = await stores(t, []);
  const child = screen("app/(tabs)/today/pediatric-setup.tsx", d);
  const panel = () => child.draw().find((x) => x.type === "Panel" && x.props.title === "Sizes and doses")!.props.subtitle;
  const type = (label: string, value: string) => child.draw().find((x) => x.type === "Field" && x.props.label === label)!.props.onChange(value);
  type("Confirmed measured weight", "4");
  const ages = ["0", "1", "1.0", "2"].map((age) => (type("Age", age), panel()));
  assert.deepEqual(ages, ["For 0 months and 4 kg", "For 1 month and 4 kg", "For 1.0 month and 4 kg", "For 2 months and 4 kg"]);
});

/** Ends of what `node` draws on the phone. */
const ends = (node: { getBoundingClientRect: () => { top: number; bottom: number } }) => {
  const { top, bottom } = node.getBoundingClientRect();
  return [top, bottom];
};

test("S-801: at the largest text the first answer of Did you mean is whole over the keyboard, and the second can be reached", (t) => {
  // An iPhone SE: the two answers are 294 tall there, the first 94, from 220 down the form.
  const AT = 220, WHOLE = 294, FIRST = 94;
  for (const foot of [407, 337]) {
    // The sheet Gas draws, under its bar of 66.
    const p = phone(t, { height: foot });
    Object.assign(p.view, { top: 66, foot });
    p.ios.height = foot - 66;
    p.ios.content = AT + WHOLE + 40;
    const { module } = screen("features/useFieldInView.ts", data, { ...common(), "react-native": p.native });
    const answers = p.inPage({ top: AT, height: WHOLE }), first = p.inPage({ top: AT, height: FIRST }), second = p.inPage({ top: AT + FIRST + 12, height: WHOLE - FIRST - 12 });
    module.useShowIn({ current: p.scroll })(answers);
    p.flush();
    const [top, bottom] = ends(first);
    assert.ok(top >= 66 && bottom <= foot, `drawn, ${foot}: the first is at ${top} to ${bottom}`);
    p.view.offset = p.ios.content - p.ios.height;
    assert.ok(ends(second)[1] <= foot && ends(second)[0] >= 66, `drawn, ${foot}: the end of the form shows the second, ${ends(second)}`);
  }
  // The iPhone's own sheet, by its reveal: the keyboard with its bar of words over its lower part, so that the two do not fit.
  const p = phone(t, {});
  const FOOT = 667, KEYS = 304, bar = 89, room = FOOT - KEYS - bar;
  Object.assign(p.view, { top: bar, foot: FOOT - KEYS });
  const sheet = screen("features/useKeyboardReveal.ts", data, { ...common(), "react-native": p.native }, () => {});
  let area: any;
  sheet.module.Probe = function Probe() {
    area = sheet.module.useKeyboardReveal({ enabled: true, reduced: true, sheetTop: 0 });
    return null;
  };
  sheet.draw("Probe");
  area.ref.current = p.scroll;
  p.setKeyboard(KEYS);
  area.onLayout({ nativeEvent: { layout: { y: bar, height: room } } });
  p.ios.height = room;
  p.ios.content = AT + WHOLE + 40;
  area.onContentSizeChange(335, p.ios.content);
  p.flush();
  area.show(p.inPage({ top: AT, height: WHOLE }));
  p.flush();
  const [top, bottom] = ends(p.inPage({ top: AT, height: FIRST }));
  assert.ok(top >= bar && bottom <= FOOT - KEYS, `the iPhone's sheet: the first is at ${top} to ${bottom}`);
});

test("S-161: a link that arrives while a case is being saved opens its page, and the save never puts another in its place", async (t) => {
  const TODAY = "2026-12-22";
  for (const [link, opens] of [["/or/crisis/mh", ["leave /or/crisis/mh"]], ["/log", ["leave /log"]], ["/capture?mode=log", ["leave /capture?mode=log", "replace"]]] as const) {
    const { data: stores } = appStores(t, new Disk());
    await Promise.all(stores.allStores.map(({ store }) => store.load()));
    const went: string[] = [];
    const router = { push: () => void went.push("push"), back() {}, canGoBack: () => true, replace: () => void went.push("replace"), dismissTo: (to: string) => void went.push(`leave ${to}`) };
    const shell = { "content/shell": { NATIVE_SHEET: true, nativeSheetOn: () => true } };
    const page = screen("features/capture/CaptureSheet.tsx", stores, {
      ...shell,
      "expo-router": { useLocalSearchParams: () => ({ mode: "log" }), useRouter: () => router, useIsFocused: () => true },
      "services/useServiceDay": { useServiceDay: () => ({ today: TODAY, date: TODAY, choice: "today", choose() {}, retain() {}, reset() {}, pick() {} }) },
      "services/caseBuild": { buildInBackground() {} },
      "features/capture/readCapture": real("../features/capture/readCapture"),
      "features/capture/boardStaff": real("../features/capture/boardStaff"),
    }, true);
    page.draw().find((n) => n.type === "Field")!.props.onChange("lap chole");
    const given = page.draw().find((n) => n.type === "CaseEditorSheet")!.props;
    // The page's own sheet, which gives the app the way out for a link while it is up.
    const sheet = screen("features/CaseEditorSheet.tsx", stores, {
      ...shell, ...common(), "expo-router": { useRouter: () => router, useIsFocused: () => true, usePreventRemove: () => () => {}, useNavigation: () => ({ setOptions() {}, addListener: () => () => {} }) },
    }, true);
    sheet.draw("CaseEditorSheet", { ...given, children: null, actions: null });
    const parts = (x: any): any[] => [x].flat(9).filter((n) => n?.props).flatMap((n) => [n, ...parts(n.props.children)]);
    const saving = parts(given.actions).find((n) => n.type === "AsyncButton")!.props.action();
    openFromRoot(router, link);
    await saving;
    page.draw();
    page.draw();
    assert.equal(stores.workspaceStore.snapshot().data.length, 1, "the case is saved");
    // A link to this very page leaves it up, so the save ends as always.
    assert.equal(staysOnCapture(link, undefined), opens.length > 1);
    assert.deepEqual(went, opens);
    sheet.close();
    page.close();
  }
});

test("S-255: where a page stands is read by the router's hooks as it is drawn, never by getState() or canGoBack()", () => {
  const at = (stack: object | undefined, root?: object, back = true) => screen("components/ui/StackPlace.ts", data, {
    "expo-router": { useRoute: () => ({ key: "v1" }), useRootNavigationState: () => root, useCanGoBack: () => back },
    "expo-router/react-navigation": { useNavigationState: (pick: (s: unknown) => unknown) => pick(stack) },
  }).module;
  const stack = { routes: [{ key: "first" }, { key: "second" }] };
  assert.deepEqual(["first", "second", "gone"].map((key) => at(stack).useAnotherUnder(key)), [false, true, false]);
  // The first page of the stack that the layout "v1" draws, however deep that stands; none before the stack has one.
  const inTabs = { routes: [{ key: "tabs", state: { routes: [{ key: "a" }, { key: "v1", state: stack }] } }] };
  assert.deepEqual([inTabs, { routes: [{ key: "v1" }] }, undefined].map((root) => at(undefined, root).useFirstPage()), ["first", undefined, undefined]);
  assert.deepEqual([true, false].map((back) => at(undefined, undefined, back).useFirstInApp()), [false, true]);
  // Who still asks them: presses, effects and a listener, after the drawing (each read on 30 Dec 2026).
  const asks: string[] = [];
  const read = (dir: string) => {
    for (const e of readdirSync(join(ROOT, dir), { withFileTypes: true })) {
      const file = `${dir}/${e.name}`;
      if (e.isDirectory()) read(file);
      else if (/\.tsx?$/.test(file)) for (const m of fileText(file).replace(/^\s*(?:\/\/|\*|\/\*).*$/gm, "").matchAll(/(\w+)\??\.(getState|canGoBack)\(\)/g)) asks.push(`${file} ${m[1]}.${m[2]}`);
    }
  };
  ["app", "components", "features"].forEach(read);
  assert.deepEqual([...new Set(asks)].sort(), [
    "app/(tabs)/or/_layout.tsx navigation.getState",
    "app/appstore/_layout.tsx router.canGoBack",
    "app/case/[id].tsx router.canGoBack",
    "components/ui/index.tsx copy.getState",
    "components/ui/index.tsx router.canGoBack",
    "components/ui/index.tsx tabs.getState",
    "features/capture/CaptureSheet.tsx router.canGoBack",
    "features/useSheetRoute.ts navigation.getState",
    "features/useSheetRoute.ts router.canGoBack",
  ]);
});
