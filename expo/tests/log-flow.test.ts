import { test } from "node:test";
import assert from "node:assert/strict";
import "./helpers/assertGuard.cjs";
import fs from "node:fs";
import path from "node:path";
import { chooseAnswer, onlyThisLabel } from "../components/flow/model";
import type { AcgmeCase, ProcedureCase } from "../content/acgme/caseModel";
import { newCase, suggestedFields, type GasCase } from "../content/caseWorkspace";
import {
  CHANGED_ON_ACGME,
  CHANGED_SINCE_FILING,
  confirmRows,
  confirmSummary,
  loggedMessage,
  logStep,
  logTitle,
} from "../content/logFlow";
import {
  answerLogQuestion,
  changeLogAnswer,
  reopenProblem,
  reopenQuestion,
  type LogField,
} from "../content/logQuestions";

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
  assert.deepEqual(sum.needs, ["site", "ASA class"]);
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

// U3.3 (S-005, S-102): every row of the entry reopens its question; "Log and file now" goes to the filing screen.
const painCase = () =>
  newCase(
    "case-2",
    {
      kind: "pain",
      caseId: "G-7K3Q9",
      date: "2026-12-12",
      yearInProgram: 2,
      ageBand: "12 to <65 years",
      site: "Main OR",
      attending: "Attending A",
      pain: "New patient evaluation",
    } as AcgmeCase,
    "manual",
    "x",
    now,
  );

test("U3.3: every confirmation row, procedure and pain, names its field and reopens its question; an answer changes that row", () => {
  const context = {
    attendings: ["Attending A", "Attending B"],
    sites: ["Main OR", "Site B"],
    today: "2026-12-13",
  };
  const proc = gas({ category: "Cesarean section" });
  for (const c of [proc, painCase()]) {
    const rows = confirmRows(c);
    assert.equal(
      new Set(rows.map((r) => r.field)).size,
      rows.length,
      "one field per row",
    );
    for (const row of rows) {
      assert.ok(row.field, `${row.label} names its field`);
      const q = reopenQuestion(c, row.field, context);
      assert.ok(q, `${row.label} reopens a question`);
      assert.equal(q.field, row.field);
      // None of these values is a suggestion, so nothing is marked (a suggested value is marked: the D-51 test below).
      assert.equal(row.suggested, undefined);
      assert.equal(q.suggested, undefined, "a value that is not a suggestion is not marked Suggested (D-60)");
      assert.equal(q.suggestedPicked, undefined);
      // An offered answer that differs from the case changes the row; the case's own value changes nothing.
      const pool = [...q.options, ...(q.allowed ?? [])];
      const value = pool.find(
        (v) => changeLogAnswer(c, row.field, [v], now) !== c,
      );
      assert.ok(value, `${row.label}: an offered answer changes the case`);
      const next = changeLogAnswer(c, row.field, [value], now);
      const after = confirmRows(next).find((r) => r.field === row.field);
      assert.ok(after, row.label);
      assert.notEqual(after.value, row.value, `${row.label} shows the answer`);
    }
  }
  // Fields the draft does not have are not reopened.
  assert.equal(reopenQuestion(proc, "pain"), undefined);
  assert.equal(reopenQuestion(painCase(), "asa"), undefined);
});

test("U3.3: a changed answer passes the same checks as an asked one; an unchanged one writes nothing", () => {
  const c = gas();
  for (const [field, value] of [
    ["ageBand", "adult"],
    ["asa", "7"],
    ["yearInProgram", "5"],
    ["date", "2026-02-30"],
    ["pain", "Pain procedure"],
    ["category", "Cardiac"],
    ["anesthesia", "Ketamine"],
    ["attending", "MRN 12345678"],
    ["site", "DOB 01/02/1960"],
    ["attending", "Attending A"],
  ] as const)
    assert.equal(changeLogAnswer(c, field, [value], now), c, `${field}: ${value}`);
  const pain = painCase();
  assert.equal(changeLogAnswer(pain, "asa", ["2"], now), pain, "a pain case has no ASA");
  const year = changeLogAnswer(c, "yearInProgram", ["2"], now);
  assert.equal(year.draft.yearInProgram, 2);
  assert.equal(year.updatedAt, now.toISOString());
  assert.deepEqual(
    (changeLogAnswer(c, "anesthesia", ["Spinal", "General"], now).draft as ProcedureCase).anesthesia,
    ["General", "Spinal"],
    "kept in the form's order",
  );
  assert.equal(changeLogAnswer(c, "date", ["2026-12-11"], now).draft.date, "2026-12-11");
  assert.equal(reopenProblem("date", "2026-12-11"), undefined);
  assert.ok(reopenProblem("date", "Dec 11"));
  assert.ok(reopenProblem("attending", "MRN 12345678"));
  // The ask flow is unchanged: answerLogQuestion still refuses a field that is not open.
  assert.equal(answerLogQuestion(c, "attending", ["Attending B"], now), c);
  // A question left open on the field closes when the field is changed.
  const asked: GasCase = {
    ...c,
    asks: [
      {
        field: "ageBand",
        question: "Patient age band?",
        options: ["12 to <65 years", "≥65 years"],
      },
    ],
  };
  const closed = changeLogAnswer(asked, "ageBand", ["12 to <65 years"], now);
  assert.equal(closed.asks, undefined);
  assert.equal(closed.draft.ageBand, "12 to <65 years");
});

test("U3.3: the date question offers the last days by name, and a typed date is checked", () => {
  const q = reopenQuestion(gas(), "date", { today: "2026-12-13" });
  assert.ok(q);
  assert.deepEqual(q.options.slice(0, 2), ["2026-12-13", "2026-12-12"]);
  assert.equal(q.labels?.["2026-12-13"], "Today");
  assert.equal(q.labels?.["2026-12-12"], "Yesterday");
  assert.equal(q.allowOther, true);
  assert.equal(q.allowed, undefined, "Other opens a typed date");
  assert.match(q.hint ?? "", /^Now: /);
});

test("U3.3: Log and file now is a plain button; the case is saved once and the filing screen opens only if it can still be filed", () => {
  const flow = fs.readFileSync(
    path.join(__dirname, "..", "features", "LogFlow.tsx"),
    "utf8",
  );
  assert.match(flow, /<Button\s+title="Log and file now"\s+plain\s+disabled=\{busy\}\s+onPress=\{logAndFile\}/);
  // Fix (hierarchy, then density): it sits in the pinned footer beside the one filled primary, half width each, as a
  // borderless text button, never in the scroll body; the two stack only at accessibility text sizes.
  const actions = flow.slice(flow.indexOf("actions={"), flow.indexOf("\n    >\n"));
  assert.match(
    actions,
    /fileable \? \(\s*<View\s+style=\{\{\s*flexDirection: stacked \? "column" : "row",[\s\S]*?<View style=\{stacked \? undefined : rowFill\}>\{logButton\}<\/View>\s*<View style=\{stacked \? undefined : rowFill\}>\s*<Button\s+title="Log and file now"\s+plain/,
    "side by side, half width each",
  );
  assert.match(actions, /\) : \(\s*logButton\s*\)/, "alone, the primary keeps the full width");
  assert.match(flow, /const stacked = fontScale >= ACCESSIBILITY_SCALE;/);
  assert.equal((flow.match(/title="Log and file now"/g) ?? []).length, 1, "offered once, in the footer");
  const button = fs.readFileSync(path.join(__dirname, "..", "components", "ui", "Button.tsx"), "utf8");
  assert.match(button, /const ground = plain\s*\?\s*"transparent"/);
  assert.match(button, /backgroundColor: inset \? "transparent" : ground,/);
  assert.match(button, /: plain\s*\?\s*"transparent"\s*: subtle/, "no border");
  // C2.2 (round 3 read), table procedure: was t.accent alone; inside the OR tab's case, where no button is filled, it is the
  // text colour, so a second action never leads over the outlined button beside it (S-108).
  assert.match(button, /color: plain\s*\? filled\s*\? t\.accent\s*: t\.text\s*: ring/, "the action colour (D-60)");
  assert.match(flow, /canFileNow\(c\.draft, filings\.data, reviews\)/);
  const save = flow.indexOf("saveToLog(");
  const recheck = flow.indexOf("go = canFileNow(");
  assert.ok(save > 0 && recheck > save, "the second check reads what the save wrote");
  assert.ok(flow.indexOf("if (go) router.push(`/file/${caseId}`)") > recheck);
  assert.match(flow, /onEdit=\{setEditing\}/);
  const finish = fs.readFileSync(
    path.join(__dirname, "..", "features", "case", "FinishCase.tsx"),
    "utf8",
  );
  // U3.3 third fix pass (copy): the row names what it edits (this case's answers), apart from the footer's case log.
  assert.match(finish, /title: "Edit this case's answers",\s*detail: sent \? "Changes Gas's copy, not your ACGME entry" : undefined,/);
  // Filed, submitted and changed cases can be edited; so can a logged case with nothing owed (U3.3 fix: list rows).
  // S-175 fix 2: any other case has no row, except one deleted from the log whose entry is still in Trash
  // (Restore from Trash; tests/log-integrity-s4x2.test.ts).
  assert.match(finish, /actions=\{sent \|\| \(c\.loggedAt && !missing\.length\) \? \[edit\] : restore \? \[restore\] : \[\]\}/);
  assert.ok(!/\/file\//.test(finish), "the case page never offers filing for a filed or changed case");
});

test("U3.3 fix (native feel): the entry is an inset grouped list, fill only, with no separator after the last row", () => {
  const card = fs
    .readFileSync(path.join(__dirname, "..", "components", "flow", "LogConfirmCard.tsx"), "utf8")
    .replace(/\/\/.*$/gm, "");
  const outer = card.slice(card.indexOf("  return (\n    <View"), card.indexOf("accessibilityRole=\"header\""));
  assert.match(outer, /backgroundColor: t\.surface/, "the group keeps its fill");
  assert.doesNotMatch(outer, /borderWidth|borderColor/, "no outline as well as the fill");
  assert.doesNotMatch(card, /borderBottomWidth/, "no separator under the last row");
  assert.equal(
    (card.match(/borderTopWidth: StyleSheet\.hairlineWidth/g) ?? []).length,
    1,
    "a hairline above each field row",
  );
  // C2.2 (T-C2.2), table procedure: was a count of 2 in this file; the Emergency row's hairline moved with the row into SwitchRow.
  // C3.2 (T-C3.2), table procedure, here and in the next test: the row also says how far a held one's ground goes.
  assert.match(card, /<SwitchRow label="Emergency" on=\{on\} onChange=\{onChange\} separator bleed=\{PADDING\} \/>/);
  const row = fs.readFileSync(path.join(__dirname, "..", "components", "ui", "SwitchRow.tsx"), "utf8");
  assert.match(row, /separator && \{ borderTopWidth: StyleSheet\.hairlineWidth, borderColor: t\.separator \}/, "and above the Emergency row");
});

test("U3.3 fix (native feel): Emergency is the grouped list's last row, a switch, not a drawn checkbox in its own box", () => {
  const card = fs.readFileSync(path.join(__dirname, "..", "components", "flow", "LogConfirmCard.tsx"), "utf8");
  const flow = fs.readFileSync(path.join(__dirname, "..", "features", "LogFlow.tsx"), "utf8");
  assert.doesNotMatch(flow, /<Check\b/, "no drawn checkbox under the list");
  assert.match(flow, /emergency=\{\s*c\.draft\.kind === "procedure"\s*\?\s*\{ on: c\.draft\.emergency, onChange: setEmergency \}/);
  // The Emergency row comes after the field rows, inside the same list.
  const rowsAt = card.indexOf("{rows.map(");
  const emergencyAt = card.indexOf("{emergency ? <EmergencyRow {...emergency} /> : null}");
  assert.ok(rowsAt > 0 && emergencyAt > rowsAt, "after every field row");
  // C2.2 (T-C2.2), table procedure: `row` was cut from this card; the row is the kit's SwitchRow now, held to the same lines.
  assert.match(card.slice(card.indexOf("function EmergencyRow")), /return <SwitchRow label="Emergency" on=\{on\} onChange=\{onChange\} separator bleed=\{PADDING\} \/>;/);
  const row = fs.readFileSync(path.join(__dirname, "..", "components", "ui", "SwitchRow.tsx"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  assert.match(row, /accessibilityRole="switch"/);
  assert.match(row, /accessibilityState=\{\{ checked: on \}\}/);
  assert.match(row, /onPress=\{\(\) => onChange\(!on\)\}/);
  assert.match(row, /Platform\.OS === "ios" \? \(\s*<Switch/, "the system switch on iOS, a drawn one on the web (rule 7)");
  assert.match(row, /minHeight: 48/);
  assert.doesNotMatch(row, /danger|rose/, "red is kept for crisis and destructive (D-60)");
});

test("U3.3 fix (rule 8): the confirmation card writes the date as Today's title does, day before month, no comma", () => {
  const rows = confirmRows(gas());
  const date = rows.find((r) => r.field === "date");
  assert.equal(date?.value, "Sat 12 Dec");
});

// U3.3 review fixes (rebuild after a failed review, GAS2-S2-4 default a). Synthetic cases only.
test("U3.3 review fix: reopening Anesthesia starts with the case's techniques chosen; adding Spinal keeps General", () => {
  const c = gas();
  const q = reopenQuestion(c, "anesthesia");
  assert.ok(q);
  assert.equal(q.multi, true);
  assert.deepEqual(q.picked, ["General"], "the case's own value is chosen when the card opens");
  assert.equal(q.suggested, undefined, "a chosen value is the resident's, never marked Suggested (D-51, D-60)");
  // The resident taps Spinal, then Done: QuestionCard starts its picks from q.picked and Done answers with them all.
  const tapped = chooseAnswer(q, q.picked ?? [], "Spinal", "toggle");
  assert.equal(tapped.answer, undefined, "a toggle on a multi question waits for Done");
  const next = changeLogAnswer(c, "anesthesia", tapped.picked, now);
  assert.deepEqual((next.draft as ProcedureCase).anesthesia, ["General", "Spinal"]);
  // Done with nothing changed writes nothing; "Only this" still answers with one technique (D-76).
  assert.equal(changeLogAnswer(c, "anesthesia", q.picked ?? [], now), c);
  assert.deepEqual(chooseAnswer(q, q.picked ?? [], "Spinal", "only").answer, ["Spinal"]);
  // A technique on the case beyond the first answers shown is still on screen, chosen.
  const last = "Peripheral nerve block, continuous";
  const late = reopenQuestion(gas({ anesthesia: ["General", last] }), "anesthesia");
  assert.ok(late?.options.includes(last), "the seventh technique is shown");
  assert.deepEqual(late?.picked, ["General", last], "and chosen");
  const card = fs.readFileSync(path.join(__dirname, "..", "components", "flow", "QuestionCard.tsx"), "utf8");
  // C3.6a (T-C3.6), table procedure: was `[...(q.picked ?? [])]`. What was half chosen before the lock or Crisis comes first (S-866).
  assert.match(card, /const \[picked, setPicked\] = useState<string\[\]>\(\(\) => \[\.\.\.\(half\?\.picked \?\? q\.picked \?\? \[\]\)\]\);/);
  // An asked question (logQuestions) never sets picked: nothing is pre-selected there.
  const asked = logStep(gas({ anesthesia: [] }), {}, []);
  assert.equal(asked.stage, "ask");
  if (asked.stage === "ask") for (const x of asked.shown) assert.equal((x as { picked?: unknown }).picked, undefined);
});

test("U3.3 review fix (copy): the message after logging says what happened and names no button that is not on screen", () => {
  const ready = { needs: [], faults: [] };
  assert.equal(loggedMessage(ready, true), "Logged · ready to file.");
  assert.equal(loggedMessage(ready, true, true), "Logged.", "after Log and file now the filing screen is already open");
  assert.equal(loggedMessage({ needs: ["attending"], faults: [] }, true), "Logged. Still needs: attending.");
  assert.equal(loggedMessage(ready, false), "Logged.");
  for (const m of [loggedMessage(ready, true), loggedMessage(ready, true, true)])
    assert.doesNotMatch(m, /File all ready/);
  const flow = fs.readFileSync(path.join(__dirname, "..", "features", "LogFlow.tsx"), "utf8");
  // S-187: the call also says whether the filing state is known yet (loaded without an error); "Logged." until it is.
  assert.match(flow, /onClose\(withCount\(loggedMessage\(summary, acgme, go, from, known\), line\)\);/);
  assert.ok(!flow.includes("File all ready."), "the old message is gone");
});

test("U3.3 review fix (states, ADR-001): an edited filed case says Changed since filing first in the entry, and the same line on how to edit it on ACGME on the case page and in the sheet", () => {
  assert.equal(CHANGED_SINCE_FILING, "Changed since filing");
  // U3.3 third fix pass (copy): one sentence, the same words on the case page and in the sheet.
  assert.equal(CHANGED_ON_ACGME, "Gas has not changed your ACGME entry; edit it in ACGME Case Logs to match.");
  const flow = fs.readFileSync(path.join(__dirname, "..", "features", "LogFlow.tsx"), "utf8");
  assert.match(flow, /status=\{[\s\S]*?changed\s*\?\s*\{ title: CHANGED_SINCE_FILING, detail: CHANGED_ON_ACGME \}\s*: undefined\s*\}/);
  assert.equal((flow.match(/detail: CHANGED_/g) ?? []).length, 1, "one statement in the entry, not both lines");
  assert.match(flow, /const changed = sent && filingStatus === "changed";/);
  assert.match(flow, /`\$\{CHANGED_SINCE_FILING\}\. \$\{CHANGED_ON_ACGME\}`/, "the message on closing the sheet");
  assert.ok(!flow.includes("Review the existing entry"), "the old line is gone from the sheet");
  const card = fs.readFileSync(path.join(__dirname, "..", "components", "flow", "LogConfirmCard.tsx"), "utf8");
  const statusAt = card.indexOf("{status ? <StatusRow {...status} /> : null}");
  const countsAt = card.indexOf("{counts ? <Rise key={counts}>");
  assert.ok(statusAt > 0 && countsAt > statusAt, "the state and what to do come before Counts toward");
  const row = card.slice(card.indexOf("export function StatusRow("));
  assert.ok(row.indexOf("{title}") > 0 && row.indexOf("{detail}") > row.indexOf("{title}"), "the label, then the line");
  const finish = fs.readFileSync(path.join(__dirname, "..", "features", "case", "FinishCase.tsx"), "utf8");
  assert.match(finish, /detail=\{acgme && status === "changed" \? CHANGED_ON_ACGME : undefined\}/, "the same line on the case page");
  assert.ok(!finish.includes("Review the existing entry"));
});

test("U3.3 fix (hierarchy): the case page's Log area opens with the log sheet's status row; no loose note, no button that repeats the footer", () => {
  const finish = fs.readFileSync(path.join(__dirname, "..", "features", "case", "FinishCase.tsx"), "utf8");
  assert.match(finish, /const sent = isSent\(\{ status \}\);/);
  // One status row, the same component as the log sheet's entry (icon, label, one line on what to do). U3.3 third fix
  // pass (hierarchy): it is FiledStatus, drawn at the top of the case page (the next test), not in the Log area.
  const status = finish.slice(finish.indexOf("export function FiledStatus("), finish.indexOf("export function FinishCase("));
  assert.match(
    status,
    /if \(!sent\) return null;\s*return \(\s*<StatusRow\s+title=\{CASE_STATUS\[status\]\}\s+detail=\{acgme && status === "changed" \? CHANGED_ON_ACGME : undefined\}\s+done=\{status === "filed"\}\s*\/>\s*\);/,
  );
  // The ACGME line is no longer a loose paragraph of its own.
  assert.doesNotMatch(finish, /<Txt[^>]*>\s*\{CHANGED_ON_ACGME\}/);
  // The pinned footer ("Open the case log") is the one way to the case log: nothing here repeats it.
  assert.doesNotMatch(finish, /Open the case log/);
  assert.doesNotMatch(finish, /router\.push/);
  const card = fs.readFileSync(path.join(__dirname, "..", "components", "flow", "LogConfirmCard.tsx"), "utf8");
  assert.match(card, /\{status \? <StatusRow \{\.\.\.status\} \/> : null\}/, "the log sheet draws the same row");
  const row = card.slice(card.indexOf("export function StatusRow("));
  assert.match(row, /const ink = done \? r\.success\.ink : r\.caution\.ink;/, "amber unless filed (D-60: never red or purple)");
  // C2.1 (T-C2.1), table procedure: was `const Icon = done ? CheckCircle2 : AlertCircle;`; the same two through the icon map.
  assert.match(row, /<Icon name=\{done \? "done" : "caution"\} color=\{ink\} weight="medium" \/>/, "the caution icon with the caution colour");
  assert.doesNotMatch(row, /danger|rose|purple|violet/);
});

test("U3.3 fix (density): the Log area's actions are one grouped list of rows, not a stack of outlined buttons", () => {
  const finish = fs.readFileSync(path.join(__dirname, "..", "features", "case", "FinishCase.tsx"), "utf8");
  assert.doesNotMatch(finish, /<Button\s+subtle/, "no outlined button in the Log area");
  // U3.3 third fix pass: one list for every state of the Log area, at one place (the stability test below).
  assert.equal((finish.match(/<ActionList\b/g) ?? []).length, 1, "one list, the same in every state of the Log area");
  const details = fs.readFileSync(path.join(__dirname, "..", "features", "case", "Details.tsx"), "utf8");
  const list = details.slice(details.indexOf("export function ActionList("));
  assert.match(list, /<Row key=\{a\.title\} title=\{a\.title\} detail=\{a\.detail\} onPress=\{a\.onPress\} \/>[\s\S]*<Row\s+key=\{f\.title\}\s+title=\{f\.title\}\s+expanded=\{!!opened\[f\.title\]\}/);
  // S-420: the rows share one surface, which parts only at an open row (tests/large-text-s9r.test.ts draws it).
  assert.match(list, /<RowGroup key=\{`rows-\$\{n\+\+\}`\}>\{surface\}<\/RowGroup>/);
  // A fold stays mounted once opened, as Details keeps a draft.
  assert.match(list, /f\.title in opened \?[\s\S]*display: opened\[f\.title\] \? "flex" : "none"/);
  const page = fs.readFileSync(path.join(__dirname, "..", "features", "case", "CasePage.tsx"), "utf8");
  assert.doesNotMatch(page, /<Details title="Add to this case">|<Details title="History and delete">/);
  const call = page.slice(page.indexOf("<FinishCase"), page.indexOf("</>\n  );\n}"));
  assert.match(call, /folds=\{\[\s*\{\s*title: "Add to this case",\s*content: \(\s*<AddToThisCase c=\{c\} save=\{save\} staff=\{staff\} setNote=\{setNote\} \/>/);
  assert.match(call, /title: "History and delete",\s*content: \(\s*<CaseHistory\s+c=\{c\}\s+save=\{save\}\s+onDeleted=\{deleted\}\s+mayGoBack=\{mayGoBack\}/);
});

test("U3.3 third fix pass (review): a status change never remounts the Log area's list, its open folds or the sheet", () => {
  // React keeps a child's state only while the child keeps its place (type, position and key) among its siblings. The
  // second rebuild returned [StatusRow, ActionList, sheet] for a submitted, filed or changed case and [Heading, note,
  // ActionList, sheet] otherwise, so a case filed while its page was open remounted the list (an open "Add to this
  // case" with a typed item closed and lost it) and the sheet. Now there is one return: the status part is one child
  // that switches, and the list and the sheet follow it with their own keys in every state.
  const finish = fs
    .readFileSync(path.join(__dirname, "..", "features", "case", "FinishCase.tsx"), "utf8")
    .replace(/\/\/.*$/gm, "");
  const fn = finish.slice(finish.indexOf("export function FinishCase("));
  assert.equal((fn.match(/\breturn \(/g) ?? []).length, 1, "one return, no early return for the sent states");
  assert.equal((fn.match(/<ActionList\b/g) ?? []).length, 1, "the list is drawn once");
  assert.equal((fn.match(/<LogFlow\b/g) ?? []).length, 1, "the sheet is drawn once");
  assert.equal((fn.match(/\{sheet\}/g) ?? []).length, 1, "and placed once");
  assert.match(fn, /<ActionList\s+key="log-actions"/, "the list has its own key");
  assert.match(fn, /<LogFlow\s+key="log-sheet"/, "the sheet has its own key");
  // The list and the sheet are the last two children of the one fragment, after the one status child.
  const body = fn.slice(fn.indexOf("  return (\n"));
  // U3.3 third fix pass: the heading, then the status part as one child (the status row itself is at the page's top).
  assert.match(
    body,
    /^  return \(\s*<>\s*(?:\{\/\*[^]*?\*\/\}\s*)?<Heading>\{c\.loggedAt && !sent \? "Logged" : "This case"\}<\/Heading>\s*\{sent \? null : \(/,
    "the heading, then the status part as one child",
  );
  const tail = body.slice(body.indexOf("<ActionList"));
  assert.match(tail, /^<ActionList\s+key="log-actions"\s+actions=\{[^\n]*\}\s+folds=\{folds\}\s*\/>\s*\{sheet\}\s*<\/>\s*\);\s*\}\s*$/);
  // Inside the switch, neither branch holds the list or the sheet.
  const status = body.slice(0, body.indexOf("<ActionList"));
  assert.doesNotMatch(status, /<ActionList|\{sheet\}|<LogFlow/);
  assert.match(status, /<React\.Fragment key="finish">/, "the other branch is one keyed child too");
});

test("U3.3 third fix pass (hierarchy): the room setup, Setup, tools and reading, and Plan and notes are one grouped list", () => {
  const page = fs.readFileSync(path.join(__dirname, "..", "features", "case", "CasePage.tsx"), "utf8");
  const list = fs.readFileSync(path.join(__dirname, "..", "features", "case", "CaseSetupList.tsx"), "utf8");
  const prep = fs.readFileSync(path.join(__dirname, "..", "features", "case", "CasePrep.tsx"), "utf8");
  // No outlined button or Details fold of their own: one ActionList (RowGroup rows), as the Log area's list.
  assert.doesNotMatch(page + prep + list, /<Details\b/, "no fold drawn as an outlined button");
  assert.doesNotMatch(page + prep, /<AsyncButton subtle title="Add the room setup"/);
  // On the page: the setup list, then the Log area.
  const end = page.slice(page.indexOf("<CaseSuggestions c={c} />"));
  assert.match(end, /^<CaseSuggestions c=\{c\} \/>\s*\{\/\*[^]*?\*\/\}\s*<CaseSetupList c=\{c\} staff=\{staff\} rest=\{view\.rest\} addRoom=\{addRoom\} setNote=\{setNote\} \/>\s*\{\/\*[^]*?\*\/\}\s*<FinishCase/);
  const group = list.slice(list.indexOf("<ActionList"));
  assert.match(group, /: \[\{ title: addingRoom \? "Adding…" : "Add the room setup", onPress: addRoomOnce \}\]/);
  assert.match(group, /c\.checklist\.length\s*\?\s*\[\]/, "offered only while the checklist is empty, as before");
  const setupAt = group.indexOf('title: "Setup, tools and reading"');
  const notesAt = group.indexOf('title: "Plan and notes"');
  assert.ok(setupAt > 0 && notesAt > setupAt, "both folds, in their old order");
  assert.match(group.slice(setupAt, notesAt), /<CaseDrugsAndReading c=\{c\} \/>\s*<CaseCalculators c=\{c\} \/>\s*<CaseRiskScores c=\{c\} \/>/);
  assert.match(group.slice(notesAt), /<CasePlanNote key=\{`plannote-\$\{c\.id\}`\} c=\{c\} \/>\s*<CaseNotes key=\{`notes-\$\{c\.id\}`\} c=\{c\} staff=\{staff\} \/>/);
  // One save at a time; a failed save is said, as the AsyncButton did.
  assert.match(list, /if \(addingRoom\) return;/);
  // C2.4 (T-C2.4), table procedure: was `setNote("…Try again.")`; the failure now also stays until it is closed.
  assert.match(list, /\.catch\(\(\) => setNote\("Could not add the room setup\. Try again\.", undefined, false, true\)\)/);
  // D-75: the case's tools keep their own row near the top, before the checklist, never inside a fold.
  assert.ok(page.indexOf("<CaseTools tools={view.tools} caseId={c.id} />") >= 0);
  // C2.7 (T-C2.7), table procedure: was `<Heading>{`Checklist`; the checklist's head is its own component, with its FlowBar.
  assert.ok(page.indexOf("<CaseTools tools={view.tools} caseId={c.id} />") < page.indexOf("<ChecklistHeading progress={progress} segments={view.segments} filed={view.filed} />"));
  assert.ok(page.indexOf("<CaseTools") < page.indexOf("<CaseSetupList"));
  // Copy: the Log area's edit row says it edits this case's answers; the footer (the Log tab) keeps its words.
  const finish = fs.readFileSync(path.join(__dirname, "..", "features", "case", "FinishCase.tsx"), "utf8");
  assert.match(finish, /title: "Edit this case's answers"/);
});

test("U3.3 fix (native feel): on the web a button's focus ring is the theme's focus colour, not the browser's blue", () => {
  const button = fs.readFileSync(path.join(__dirname, "..", "components", "ui", "Button.tsx"), "utf8");
  assert.match(button, /Platform\.OS === "web" && \{ outlineColor: t\.accent \},/);
  const field = fs.readFileSync(path.join(__dirname, "..", "components", "ui", "Field.tsx"), "utf8");
  // C2.2 (T-C2.2), table procedure: at rest it was `t\.line` (1.5:1); a field's edge is a control's line (3:1).
  // C3.7 (S-888 item 74), table procedure: was without the first part; a box whose value was refused has the error's edge.
  assert.match(field, /borderColor: wrong \? t\.tones\.rose\.ink : focused \? t\.accent : t\.controlLine/, "the same colour as the focused field's ring");
});

// U3.3 fix (D-51, rule 10): a value still suggested keeps its Suggested mark when its row reopens the question.
const suggestedCase = (
  draft: Partial<ProcedureCase>,
  fields: ("anesthesia" | "attending" | "category")[],
): GasCase => {
  const c = gas(draft);
  const d = c.draft as unknown as Record<string, unknown>;
  return {
    ...c,
    history: [
      ...c.history,
      {
        at: now.toISOString(),
        input: "plan",
        added: "fields set",
        fields: fields.map((field) => ({ field, before: "", after: d[field], suggested: true })),
      },
    ],
  };
};

test("U3.3 fix (D-51): a reopened question marks a value that is still a suggestion, as its row does", () => {
  const context = { attendings: ["Attending A", "Attending C"], sites: ["Main OR"], today: "2026-12-13" };
  // One suggested technique: chosen when the card opens, and marked.
  const one = suggestedCase({ anesthesia: ["General"], attending: "Attending B", category: "Cesarean section" }, [
    "anesthesia",
    "attending",
    "category",
  ]);
  assert.deepEqual(suggestedFields(one).sort(), ["anesthesia", "attending", "category"]);
  const anesthesia = reopenQuestion(one, "anesthesia", context);
  assert.ok(anesthesia);
  assert.deepEqual(anesthesia.picked, ["General"]);
  assert.equal(anesthesia.suggested, "General", "the chosen suggested technique is marked Suggested");
  // A suggested attending that is not among the names used before is still shown, marked.
  const attending = reopenQuestion(one, "attending", context);
  assert.equal(attending?.suggested, "Attending B");
  assert.ok(attending?.options.includes("Attending B"));
  assert.ok((attending?.options.length ?? 0) <= 4, "Other stays the fifth answer");
  assert.equal(reopenQuestion(one, "category", context)?.suggested, "Cesarean section");
  // Two or more suggested techniques: each chosen one is marked.
  const two = suggestedCase({ anesthesia: ["General", "Spinal"] }, ["anesthesia"]);
  const both = reopenQuestion(two, "anesthesia", context);
  assert.deepEqual(both?.picked, ["General", "Spinal"]);
  assert.deepEqual(both?.suggestedPicked, ["General", "Spinal"]);
  // Row and question agree for every field: marked on the card exactly when the row says suggested.
  for (const c of [one, two, gas()])
    for (const row of confirmRows(c)) {
      const q = reopenQuestion(c, row.field, context);
      assert.ok(q, row.label);
      const marks = [...(q.suggested ? [q.suggested] : []), ...(q.suggestedPicked ?? [])];
      if (row.suggested) {
        assert.ok(marks.length, `${row.label}: the reopened card marks the suggested value`);
        for (const v of marks) assert.ok(q.options.includes(v), `${row.label}: the marked value is on screen`);
      } else assert.deepEqual(marks, [], `${row.label}: nothing marked`);
    }
  // Once the resident changes the field, it is theirs: the row and the card stop marking it.
  const added = changeLogAnswer(one, "anesthesia", ["General", "Spinal"], now);
  assert.ok(!suggestedFields(added).includes("anesthesia"));
  assert.equal(confirmRows(added).find((r) => r.field === "anesthesia")?.suggested, undefined);
  const again = reopenQuestion(added, "anesthesia", context);
  assert.equal(again?.suggested, undefined);
  assert.equal(again?.suggestedPicked, undefined);
  // The card draws the mark for both kinds (QuestionCard), and says it to the screen reader.
  const card = fs.readFileSync(path.join(__dirname, "..", "components", "flow", "QuestionCard.tsx"), "utf8");
  assert.match(card, /const isSuggested = \(v: string\) =>\s*v === q\.suggested \|\| !!q\.suggestedPicked\?\.includes\(v\);/);
  assert.match(card, /\{isSuggested\(v\) \? <ProvenanceTag from="suggested" \/> : null\}/);
  assert.match(card, /\$\{isSuggested\(v\) \? ", suggested" : ""\}/);
});

// U3.3 third fix pass, review round 3 (hierarchy, density, states, copy). Source checks, as the tests above.
const read3 = (...p: string[]) => fs.readFileSync(path.join(__dirname, "..", ...p), "utf8");

test("U3.3 third fix pass (hierarchy, states): a case on ACGME shows its status row under the header, opens on Log and has no prep nudge", () => {
  const page = read3("features", "case", "CasePage.tsx");
  const finish = read3("features", "case", "FinishCase.tsx");
  // The status row sits after the header lines and before the stage control, once, and not in the Log area.
  // C2.R (S-863 item 2), table procedure: was `{view.header.join(" · ")}`; the same line, now drawn by FactLine.
  const header = page.indexOf('<FactLine facts={view.header} />');
  const status = page.indexOf("<FiledStatus c={c} />");
  const stage = page.indexOf('{place === "or" ? null : stageRow}');
  assert.ok(header > 0 && status > header && stage > status, "header, status row, stage control");
  assert.equal(((page + read3("features", "case", "CasePrep.tsx")).match(/<FiledStatus\b/g) ?? []).length, 1);
  const fn = finish.slice(finish.indexOf("export function FinishCase("));
  assert.doesNotMatch(fn, /<StatusRow\b/, "the Log area no longer draws the status row");
  // Until a stage is picked, a submitted, filed or changed case opens on Log.
  assert.match(page, /const \[stage, setStage\] = useState<Exclude<Stage, "log"> \| null>\(null\);/);
  assert.match(page, /stage: logging \? "log" : \(stage \?\? \(sent \? "log" : initialStage\)\),/);
  assert.match(finish, /const sent = isSent\(\{ status \}\);/);
  // The preparation line (and its "N prep steps left") is not drawn for such a case.
  assert.match(page, /\{sent \? null : \(\s*<CasePrep\b/);
});

test("U3.3 third fix pass (density): Checklist depth and Save as mine are rows of the setup list; checklist sections draw a fill and no border", () => {
  const sections = read3("features", "CaseSections.tsx");
  const list = read3("features", "case", "CaseSetupList.tsx");
  const save = read3("features", "case", "SaveAsMine.tsx");
  // No outlined button and loose note for the depth: a Row with the depth on the right and the note as its subtitle.
  assert.doesNotMatch(sections, /title=\{`Checklist depth · /);
  const depthRow = sections.slice(sections.indexOf("export function DepthRow("), sections.indexOf("export function DepthChoice("));
  assert.match(depthRow, /<Row\s+title="Checklist depth"\s+detail=\{depthNote\(depth, rest\.length\)\}\s+value=\{DEPTH_LABEL\[depth\]\}\s+expanded=\{open\}/);
  // C1.4 (T-C1.4), table procedure: the Txt here was written `size=\{13\}`; re-aimed so it still guards after the sweep: the line must not come back as a size or as a role.
  assert.doesNotMatch(sections, /<Txt muted (?:role="\w+"|size=\{13\})>\s*\{depthNote/);
  // Save as mine: a Row, not an outlined button.
  assert.doesNotMatch(save, /<Button\s+subtle\s+title="Save as mine"/);
  assert.match(save, /<Row\s+title="Save as mine"\s+label="Save as mine: this case's checklist"\s+expanded=\{open\}/);
  // Both end the setup list's one surface (ActionList rows), while the case has items; each opens under its own row (S-420).
  const group = list.slice(list.indexOf("<ActionList"), list.indexOf("<SaveAsMine c="));
  const foldsEnd = group.lastIndexOf('title: "Plan and notes"');
  const depthAt = group.indexOf("<DepthRow");
  const saveAt = group.indexOf("<SaveAsMineRow");
  assert.ok(foldsEnd > 0 && depthAt > foldsEnd && saveAt > depthAt, "after the folds, depth then Save as mine");
  assert.match(group, /rows=\{\s*c\.checklist\.length\s*\?\s*\[\s*\{\s*row: \(\s*<DepthRow/);
  const details = read3("features", "case", "Details.tsx");
  assert.match(details, /\.\.\.folds\.map\([\s\S]*\.\.\.rows,\s*\];/, "caller rows end the same list, after the folds");
  // The checklist section card: fill only (04 §2.5), and its Edit list is a text button, not a box in the card.
  const section = read3("components", "flow", "ChecklistSection.tsx");
  const box = section.slice(section.indexOf("  return (\n    <View"), section.indexOf("<Rail "));
  assert.match(box, /backgroundColor: t\.surface/);
  // C2.3 (S-859 item 1), table procedure: was no borderWidth or borderColor at all; the one line is the palette's edge, 0 in
  // light and dark, so the card is still a fill and no border there.
  assert.deepEqual([...box.matchAll(/border\w*(?:Width|Color): [^,]+/g)].map((m) => m[0]), ["borderWidth: t.containerEdge", "borderColor: t.line"]);
  // C2.7 (T-C2.7), table procedure: was "Edit list"; drawn as Edit, spoken as "Edit list: <section>" (case-item-edit.test.ts).
  assert.match(sections, /<Button\s+plain\s+title=\{editingList === g\.section \? "Done editing" : "Edit"\}/);
});

test("U3.3 third fix pass (copy): no 'Done with this case?' heading, one changed-since-filing sentence, an edit row apart from the footer", () => {
  const finish = read3("features", "case", "FinishCase.tsx");
  const flow = read3("features", "LogFlow.tsx");
  const logFlowSrc = read3("content", "logFlow.ts");
  assert.ok(!finish.includes("Done with this case?"));
  assert.match(finish, /<Heading>\{c\.loggedAt && !sent \? "Logged" : "This case"\}<\/Heading>/);
  // One sentence: one full stop, at the end; the sheet's second wording is gone.
  assert.equal((CHANGED_ON_ACGME.match(/\./g) ?? []).length, 1);
  assert.ok(CHANGED_ON_ACGME.endsWith("."));
  assert.doesNotMatch(logFlowSrc, /CHANGED_EDIT_ON_ACGME|Edit it on ACGME to match/);
  assert.doesNotMatch(flow, /CHANGED_EDIT_ON_ACGME/);
  // The edit row does not read as the footer's "Open the case log".
  const edit = finish.slice(finish.indexOf("const edit = {"), finish.indexOf("};", finish.indexOf("const edit = {")));
  assert.doesNotMatch(edit, /log entry|case log/i);
});

// S-163 (owner item GAS2-S3-2): "Log and file now" is not offered for a case dated tomorrow. LogFlow's `fileable` makes
// this exact call, with no day, so it reads the phone's clock (content/acgme/batch.ts readyToFile).
test("S-163: Log and file now is not offered for a complete case dated tomorrow; dated today it is", async () => {
  const { canFileNow } = await import("../content/acgme/batch");
  const { addDays, localDate } = await import("../content/serviceDay");
  const flow = fs.readFileSync(path.join(__dirname, "..", "features", "LogFlow.tsx"), "utf8");
  const fileable = flow.slice(flow.indexOf("const fileable ="), flow.indexOf("const finish = async"));
  assert.match(fileable, /canFileNow\(c\.draft, filings\.data, reviews\);/, "the screen's own call");
  const today = localDate();
  for (const [date, offered] of [
    [addDays(today, 1), false],
    [today, true],
  ] as const) {
    const c = gas({ date });
    assert.deepEqual(confirmSummary(c).needs, [], "complete either way");
    assert.equal(canFileNow(c.draft, {}, new Map()), offered, date);
  }
});
