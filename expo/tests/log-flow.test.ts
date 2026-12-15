import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { chooseAnswer, onlyThisLabel } from "../components/flow/model";
import type { AcgmeCase, ProcedureCase } from "../content/acgme/caseModel";
import { newCase, type GasCase } from "../content/caseWorkspace";
import {
  confirmRows,
  confirmSummary,
  logStep,
  logTitle,
} from "../content/logFlow";
import { answerLogQuestion, type LogField } from "../content/logQuestions";

// Synthetic cases only. S-005: ops/v3/fable/05-CASE-FLOW-SPEC.md §6.4.
const now = new Date("2026-12-13T12:00:00Z");
const complete: ProcedureCase = {
  kind: "procedure",
  caseId: "G-7K3Q9",
  date: "2026-12-12",
  yearInProgram: 1,
  ageBand: "12 to <65 years",
  site: "Main OR",
  attending: "Attending A",
  asa: 2,
  emergency: false,
  anesthesia: ["General"],
  lifeThreatening: "None",
  difficultAirway: "None",
  airwayTechniques: [],
  vascularAccess: [],
  monitoring: [],
};
const gas = (patch: Partial<ProcedureCase> = {}): GasCase =>
  newCase("case-1", { ...complete, ...patch } as AcgmeCase, "manual", "x", now);
const bare = {
  ageBand: "" as never,
  site: "",
  attending: "",
  asa: 0 as never,
  anesthesia: [],
};

test("S-005: a complete case goes straight to the confirmation card", () => {
  const s = logStep(gas(), {}, []);
  assert.equal(s.stage, "confirm");
  assert.equal(logTitle(s, false), "Ready to log");
  const sum = confirmSummary(gas());
  assert.equal(sum.action, "Log case");
  assert.deepEqual(sum.needs, []);
  assert.equal(
    sum.counts,
    undefined,
    "a general anesthetic in an adult counts toward no specific minimum",
  );
  assert.match(
    confirmSummary(gas({ anesthesia: ["Epidural"] })).counts ?? "",
    /^Counts toward: .*Epidural/i,
  );
});

test("S-005: up to three questions are asked one card at a time, in order, and each answer advances", () => {
  let c = gas({ ageBand: "" as never, asa: 0 as never, site: "" });
  const seen: LogField[] = [];
  let taps = 0;
  const answers: Partial<Record<LogField, string>> = {
    ageBand: "≥65 years",
    asa: "3",
    site: "Main OR",
  };
  for (let s = logStep(c, {}, []); s.stage === "ask"; s = logStep(c, {}, [])) {
    assert.equal(s.mode, "cards");
    assert.equal(s.shown.length, 1);
    const f = s.shown[0].field;
    seen.push(f);
    c = answerLogQuestion(c, f, [answers[f]!], now);
    taps++;
  }
  assert.deepEqual(seen, ["ageBand", "asa", "site"]);
  assert.equal(taps, 3, "one tap per question");
  assert.equal(confirmSummary(c).action, "Log case");
  assert.ok(confirmRows(c).every((r) => !r.missing));
});

test("S-005: four or more questions are shown together as a form", () => {
  const s = logStep(gas(bare), {}, []);
  assert.equal(s.mode, "form");
  assert.equal(s.shown.length, 5);
  assert.equal(logTitle(s, false), "5 quick questions");
  assert.equal(
    logTitle(logStep(gas({ site: "" }), {}, []), false),
    "1 quick question",
  );
});

test("S-005: a skipped question is not asked again in this sheet, and the case can still be logged to finish later", () => {
  const c = gas({ asa: 0 as never, site: "" });
  const first = logStep(c, {}, []);
  assert.deepEqual(
    first.shown.map((q) => q.field),
    ["asa"],
  );
  assert.equal(first.index, 0);
  const second = logStep(c, {}, ["asa"]);
  assert.deepEqual(
    second.shown.map((q) => q.field),
    ["site"],
  );
  assert.equal(second.index, 1);
  assert.equal(second.total, 2);
  const done = logStep(c, {}, ["asa", "site"]);
  assert.equal(done.stage, "confirm");
  const sum = confirmSummary(c);
  assert.equal(sum.action, "Log it · finish later");
  assert.deepEqual(sum.needs, ["site", "asa class"]);
});

test("S-005: the confirmation card lists every ACGME field in the form's order and hides none", () => {
  const rows = confirmRows(
    gas({ site: "", emergency: true, category: "Cesarean section" }),
  );
  assert.deepEqual(
    rows.map((r) => r.label),
    [
      "Date",
      "Year in program",
      "Age band",
      "ASA",
      "Anesthesia",
      "Category",
      "Site",
      "Attending",
    ],
  );
  const by = Object.fromEntries(rows.map((r) => [r.label, r]));
  assert.equal(by.ASA.value, "2E");
  assert.equal(by.Site.value, "Not set");
  assert.equal(by.Site.missing, true);
  assert.equal(by.Attending.value, "Attending A");
  assert.ok(
    !/^\d{4}-\d{2}-\d{2}$/.test(by.Date.value),
    "the date is not shown as an ISO string",
  );
  const pain = {
    kind: "pain",
    caseId: "G-7K3Q9",
    date: "2026-12-12",
    yearInProgram: 2,
    ageBand: "12 to <65 years",
    site: "Main OR",
    attending: "Attending A",
    pain: "New patient evaluation",
  } as AcgmeCase;
  assert.deepEqual(
    confirmRows(newCase("case-2", pain, "manual", "x", now)).map(
      (r) => r.label,
    ),
    ["Date", "Year in program", "Age band", "Pain entry", "Site", "Attending"],
  );
});

test("S-005: a logged case says Done, and a malformed label is a fault, not something to ask", () => {
  const logged = { ...gas(), loggedAt: now.toISOString() };
  assert.equal(confirmSummary(logged).action, "Done");
  assert.equal(logTitle(logStep(logged, {}, []), true), "Your log entry");
  const bad = confirmSummary(gas({ caseId: "12345" }));
  assert.equal(bad.faults.length, 1);
  assert.equal(bad.action, "Log it · finish later");
});

test("S-005: the layout the sheet opened with is kept while answers come in", () => {
  const open = logStep(gas(bare), {}, []);
  assert.equal(open.mode, "form");
  let c = gas(bare);
  for (const q of open.shown.slice(0, open.shown.length - 2))
    c = answerLogQuestion(
      c,
      q.field,
      [q.options[0] ?? "Attending A"],
      new Date(),
    );
  const later = logStep(c, {}, [], "form");
  assert.equal(later.stage, "ask");
  assert.equal(later.mode, "form");
  assert.equal(later.shown.length, 2, "both remaining questions stay in view");
  assert.equal(
    logStep(c, {}, []).mode,
    "cards",
    "a sheet opened now would use cards",
  );
});

test("S-005: the count line names exactly the minimums the draft counts toward, for ten synthetic cases", async () => {
  const { minimumsCountedBy } = await import("../content/acgme/caseModel");
  const { rules } = await import("../content/acgme/rules");
  const cases: Partial<ProcedureCase>[] = [
    {},
    { anesthesia: ["Epidural"] },
    { anesthesia: ["Spinal"], category: "Cesarean section" },
    { anesthesia: ["Combined spinal-epidural"], category: "Vaginal delivery" },
    { anesthesia: ["General", "Peripheral nerve block, single shot"] },
    { ageBand: "<3 months" },
    { ageBand: "3 to <12 years", anesthesia: ["MAC / sedation"] },
    { category: "Cardiac with CPB" },
    { category: "Intrathoracic, non-cardiac", ageBand: "≥65 years" },
    { category: "Major vessel, open", anesthesia: ["General", "Epidural"] },
  ];
  let withLine = 0;
  for (const patch of cases) {
    const c = gas(patch);
    const ids = minimumsCountedBy(c.draft);
    const labels = rules.minimums
      .filter((m) => ids.includes(m.id))
      .map((m) => m.label);
    const { counts } = confirmSummary(c);
    if (!labels.length) assert.equal(counts, undefined);
    else {
      withLine++;
      assert.equal(counts, `Counts toward: ${labels.join(" · ")}`);
    }
  }
  assert.ok(withLine >= 8, "most of the ten cases count toward a minimum");
});

// S-039 (D-76): the one-technique shortcut. A tap is replayed through chooseAnswer, the logic QuestionCard runs for
// both of its controls, so the count is the card's own: "toggle" is the answer row, "only" the "Only this" button,
// and "done" the multi-answer Done button.
type Tap = ["toggle" | "only", string] | ["done"];
function answerByTaps(
  q: { multi: boolean },
  taps: readonly Tap[],
): { values?: string[]; taps: number } {
  let picked: string[] = [];
  let n = 0;
  for (const t of taps) {
    n++;
    if (t[0] === "done") {
      assert.ok(q.multi, "Done exists only on a multi-answer question");
      assert.ok(picked.length, "Done is disabled until something is picked");
      return { values: picked, taps: n };
    }
    const r = chooseAnswer(q, picked, t[1], t[0]);
    picked = r.picked;
    if (r.answer) return { values: r.answer, taps: n };
  }
  return { taps: n };
}

function preparedFourQuestionCase(anesthesia: readonly Tap[]): {
  c: GasCase;
  taps: number;
} {
  // A prepared case owes anesthesia type, age band, ASA and attending; the site is known from the resident's history.
  let c = gas({ ...bare, site: "" });
  const context = { attendings: ["Attending A"], sites: ["Main OR"] };
  c = answerLogQuestion(c, "site", ["Main OR"], now);
  const plan: Partial<Record<LogField, readonly Tap[]>> = {
    anesthesia,
    ageBand: [["toggle", "12 to <65 years"]],
    asa: [["toggle", "2"]],
    attending: [["toggle", "Attending A"]],
  };
  let taps = 1; // open the log sheet
  const first = logStep(c, context, []);
  assert.equal(first.mode, "form");
  assert.deepEqual(
    first.shown.map((q) => q.field),
    ["anesthesia", "ageBand", "asa", "attending"],
  );
  for (const q of first.shown) {
    const r = answerByTaps(q, plan[q.field]!);
    assert.ok(r.values, `${q.field} answered`);
    c = answerLogQuestion(c, q.field, r.values!, now);
    taps += r.taps;
  }
  assert.equal(logStep(c, context, [], "form").stage, "confirm");
  assert.equal(confirmSummary(c).action, "Log case");
  return { c, taps: taps + 1 }; // Log case
}

test("S-039: a prepared four-question case with one technique is logged in 6 taps with Only this (was 7 with Done)", () => {
  const before = preparedFourQuestionCase([["toggle", "General"], ["done"]]);
  assert.equal(
    before.taps,
    7,
    "the multi-select path still works and still costs Done",
  );
  const after = preparedFourQuestionCase([["only", "General"]]);
  assert.equal(after.taps, 6, "packet 005 target: 2 + 1 per question");
  assert.deepEqual((after.c.draft as ProcedureCase).anesthesia, ["General"]);
  // The ACGME value written is the same either way (D-09: exact form values).
  assert.deepEqual(after.c.draft, before.c.draft);
});

test("S-039: several techniques still use multi-select and Done, kept in the form's order", () => {
  const two = preparedFourQuestionCase([
    ["toggle", "Epidural"],
    ["toggle", "General"],
    ["done"],
  ]);
  assert.equal(two.taps, 8);
  assert.deepEqual((two.c.draft as ProcedureCase).anesthesia, [
    "General",
    "Epidural",
  ]);
  // Untoggling removes a pick; Only this replaces whatever was picked with the one value and answers at once.
  assert.deepEqual(
    chooseAnswer({ multi: true }, ["General"], "General", "toggle"),
    {
      picked: [],
    },
  );
  assert.deepEqual(
    chooseAnswer({ multi: true }, ["General", "Epidural"], "Spinal", "only"),
    { picked: ["Spinal"], answer: ["Spinal"] },
  );
  // A single-answer question answers on the row itself, as before.
  assert.deepEqual(chooseAnswer({ multi: false }, [], "2", "toggle"), {
    picked: ["2"],
    answer: ["2"],
  });
});

test("S-039: Only this is a visible, named button beside each answer of the multi-answer question only", () => {
  const label = onlyThisLabel("Anesthesia type?", "General");
  assert.ok(
    label.startsWith("Only this"),
    "spoken name starts with the visible words (WCAG 2.5.3)",
  );
  assert.match(label, /General/);
  const card = fs.readFileSync(
    path.join(__dirname, "..", "components/flow/QuestionCard.tsx"),
    "utf8",
  );
  assert.match(card, /if \(!q\.multi\) return row;/);
  assert.match(card, />\s*Only this\s*</);
  assert.match(card, /accessibilityLabel=\{onlyThisLabel\(q\.question, v\)\}/);
  assert.match(card, /choose\(v, "only"\)/);
  assert.match(card, /title="Done"/, "Done stays for several techniques");
  // Only anesthesia type is a multi-answer question, so no other question gains the button.
  assert.deepEqual(
    logStep(gas(bare), {}, [])
      .shown.filter((q) => q.multi)
      .map((q) => q.field),
    ["anesthesia"],
  );
});
