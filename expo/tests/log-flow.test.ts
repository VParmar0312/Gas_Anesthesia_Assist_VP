import { test } from "node:test";
import assert from "node:assert/strict";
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
