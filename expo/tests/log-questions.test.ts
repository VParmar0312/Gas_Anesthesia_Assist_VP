import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ageBands,
  anesthesiaTypes,
  caseProblems,
  minimumsCountedBy,
  procedureCategories,
  type AcgmeCase,
  type ProcedureCase,
} from "../content/acgme/caseModel";
import {
  confirmAsks,
  newCase,
  owed,
  type CaseAsk,
  type GasCase,
} from "../content/caseWorkspace";
import {
  FORM_AT,
  LOG_ORDER,
  MAX_SHOWN,
  answerLogQuestion,
  logMode,
  logQuestions,
  readyToLog,
  unaskable,
  type LogField,
} from "../content/logQuestions";
import { findIdentifiers } from "../utils/deidentify";

// Synthetic cases only (D-07). Packet 005, ops/v3/fable/05-CASE-FLOW-SPEC.md §6.3.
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
const gas = (patch: Partial<ProcedureCase> = {}, asks?: CaseAsk[]): GasCase => {
  const c = newCase(
    "case-1",
    { ...complete, ...patch } as AcgmeCase,
    "manual",
    "x",
    now,
  );
  return asks ? { ...c, asks } : c;
};
const blank = {
  ageBand: "" as never,
  site: "",
  attending: "",
  asa: 0 as never,
  anesthesia: [],
};
const fields = (c: GasCase, ctx = {}) =>
  logQuestions(c, ctx).map((q) => q.field);

test("Z-03 log questions: a complete case has no question and can be logged", () => {
  const c = gas();
  assert.deepEqual(logQuestions(c), []);
  assert.equal(logMode([]), "none");
  assert.equal(readyToLog(c), true);
});

test("Z-03 log questions, invariant 1: every owed field gets exactly one question, a filled field none", () => {
  const each: [Partial<ProcedureCase>, LogField][] = [
    [{ anesthesia: [] }, "anesthesia"],
    [{ ageBand: "" as never }, "ageBand"],
    [{ asa: 0 as never }, "asa"],
    [{ yearInProgram: 9 as never }, "yearInProgram"],
    [{ attending: " " }, "attending"],
    [{ site: "" }, "site"],
  ];
  for (const [patch, field] of each) {
    const c = gas(patch);
    assert.equal(owed(c).length, 1);
    assert.deepEqual(fields(c), [field]);
  }
  const all = gas(blank);
  assert.equal(logQuestions(all).length, owed(all).length);
  assert.equal(new Set(fields(all)).size, fields(all).length);
});

test("Z-03 log questions, invariant 1: an open question about a field that also is owed is asked once", () => {
  const c = gas({ asa: 0 as never }, confirmAsks(["asa", "ageBand"]));
  assert.deepEqual(fields(c), ["ageBand", "asa"]);
});

test("Z-03 log questions, invariant 2: options are values the ACGME form accepts, at most five shown, the rest behind Other", () => {
  const allowed: Partial<Record<LogField, readonly string[]>> = {
    anesthesia: anesthesiaTypes,
    ageBand: ageBands,
    asa: ["1", "2", "3", "4", "5", "6"],
    category: procedureCategories,
    yearInProgram: ["1", "2", "3", "4"],
  };
  const c = gas(blank, [
    {
      field: "category",
      question: "x",
      options: ["Cesarean section", "Made up"],
    },
  ]);
  for (const q of logQuestions(c)) {
    assert.ok(q.options.length <= MAX_SHOWN, q.field);
    const all = allowed[q.field];
    if (!all) {
      assert.equal(q.allowOther, true, "typed fields always take another name");
      assert.equal(q.allowed, undefined);
      continue;
    }
    assert.ok(q.options.length >= 1, q.field);
    for (const o of q.options) assert.ok(all.includes(o), `${q.field}: ${o}`);
    assert.deepEqual(q.allowed, [...all]);
    assert.equal(
      q.allowOther,
      all.some((v) => !q.options.includes(v)),
      q.field,
    );
  }
  const by = Object.fromEntries(logQuestions(c).map((q) => [q.field, q]));
  assert.deepEqual(by.category.options, ["Cesarean section"]);
  assert.equal(by.ageBand.allowOther, false, "all five bands are shown");
  assert.equal(by.asa.allowOther, true, "ASA 6 is behind Other");
  assert.equal(by.anesthesia.multi, true);
  assert.equal(by.asa.multi, false);
});

test("Z-03 log questions, invariant 3: what decides the counts is asked first", () => {
  const c = gas(blank, [
    { field: "category", question: "x", options: ["Cesarean section"] },
  ]);
  const got = fields(c);
  assert.deepEqual(
    got,
    LOG_ORDER.filter((f) => got.includes(f)),
  );
  assert.deepEqual(got.slice(0, 3), ["anesthesia", "ageBand", "category"]);
  assert.deepEqual(got.slice(-2), ["attending", "site"]);
});

test("Z-03 log questions, invariant 4: nothing is suggested without a vouched value or history, and never a value the form refuses", () => {
  const c = gas(blank);
  for (const q of logQuestions(c))
    assert.equal(q.suggested, undefined, q.field);
  const ctx = {
    attendings: ["Attending B", "Attending A"],
    sites: ["Main OR", "Ambulatory"],
    suggested: { asa: "9", ageBand: "≥65 years", anesthesia: "Epidural" },
  };
  const by = Object.fromEntries(logQuestions(c, ctx).map((q) => [q.field, q]));
  assert.equal(by.asa.suggested, undefined, "9 is not an ASA class");
  assert.equal(by.ageBand.suggested, "≥65 years");
  assert.equal(by.anesthesia.suggested, "Epidural");
  assert.ok(by.anesthesia.options.includes("Epidural"));
  assert.equal(
    by.site.suggested,
    "Main OR",
    "the most recent site is the default",
  );
  assert.deepEqual(by.site.options, ["Main OR", "Ambulatory"]);
  assert.equal(
    by.attending.suggested,
    undefined,
    "an attending is never assumed",
  );
  assert.deepEqual(by.attending.options, ["Attending B", "Attending A"]);
  // A vouched value outside the first five is shown, not hidden.
  const late = logQuestions(gas({ anesthesia: [] }), {
    suggested: { anesthesia: "Peripheral nerve block, continuous" },
  })[0];
  assert.ok(late.options.includes("Peripheral nerve block, continuous"));
  assert.equal(late.options.length, MAX_SHOWN);
});

test("Z-03 log questions, invariant 5: no question or hint holds an identifier", () => {
  const c = gas(blank, [
    { field: "category", question: "x", options: ["Cesarean section"] },
  ]);
  for (const q of logQuestions(c)) {
    assert.deepEqual(findIdentifiers(`${q.question} ${q.hint ?? ""}`), []);
    assert.ok(q.question.length <= 24, "short enough to read at a glance");
    assert.ok(q.question.endsWith("?"));
  }
});

test("Z-03 log questions: one to three questions are cards, four or more the chip form", () => {
  assert.equal(logMode(logQuestions(gas({ site: "" }))), "cards");
  assert.equal(
    logMode(logQuestions(gas({ site: "", attending: "", asa: 0 as never }))),
    "cards",
  );
  const many = logQuestions(gas(blank));
  assert.ok(many.length >= FORM_AT);
  assert.equal(logMode(many), "form");
});

test("Z-03 log questions: answering every question leaves nothing owed, and the counts follow the answers", () => {
  let c = gas(blank, confirmAsks(["asa"]));
  assert.equal(readyToLog(c), false);
  const answers: Partial<Record<LogField, string[]>> = {
    anesthesia: ["Epidural", "General"],
    ageBand: ["≥65 years"],
    asa: ["3"],
    attending: ["Attending B"],
    site: ["Main OR"],
  };
  let taps = 0;
  for (const q of logQuestions(c)) {
    c = answerLogQuestion(c, q.field, answers[q.field]!, now);
    taps += answers[q.field]!.length;
  }
  assert.deepEqual(owed(c), []);
  assert.deepEqual(caseProblems(c.draft), []);
  assert.equal(c.asks, undefined);
  assert.equal(readyToLog(c), true);
  assert.equal(taps, 6, "one tap per answer, two for two techniques");
  const d = c.draft as ProcedureCase;
  assert.deepEqual(
    d.anesthesia,
    ["General", "Epidural"],
    "kept in the form's order",
  );
  assert.equal(d.asa, 3);
  assert.deepEqual(minimumsCountedBy(c.draft), minimumsCountedBy({ ...d }));
  assert.ok(minimumsCountedBy(c.draft).length > 0);
});

test("Z-03 log questions: an answer the form refuses, or for a field that is not open, changes nothing", () => {
  const c = gas({ asa: 0 as never, anesthesia: [], attending: "", site: "" });
  assert.equal(answerLogQuestion(c, "asa", ["7"], now), c);
  assert.equal(answerLogQuestion(c, "asa", ["2", "3"], now), c);
  assert.equal(
    answerLogQuestion(c, "anesthesia", ["General", "Nitrous"], now),
    c,
  );
  assert.equal(
    answerLogQuestion(c, "ageBand", ["≥65 years"], now),
    c,
    "not open",
  );
  assert.equal(answerLogQuestion(c, "attending", ["x".repeat(61)], now), c);
  assert.equal(answerLogQuestion(c, "attending", [" "], now), c);
  assert.equal(answerLogQuestion(c, "asa", [], now), c);
});

test("Z-03 log questions (D-07): a typed answer that holds an identifier is refused, not kept", () => {
  const c = gas({ attending: "", site: "" });
  for (const bad of ["MRN 12345678", "DOB 01/02/1960", "555-201-3344"]) {
    assert.equal(answerLogQuestion(c, "attending", [bad], now), c, bad);
    assert.equal(answerLogQuestion(c, "site", [bad], now), c, bad);
  }
  const asked = gas({ attending: "" }, [
    { field: "attending", question: "Attending?", options: ["Attending A"] },
  ]);
  assert.equal(
    answerLogQuestion(asked, "attending", ["MRN 12345678"], now),
    asked,
  );
  assert.equal(
    answerLogQuestion(asked, "attending", ["Attending B"], now).draft.attending,
    "Attending B",
  );
  assert.equal(
    answerLogQuestion(c, "site", ["Main OR"], now).draft.site,
    "Main OR",
  );
});

test("Z-03 log questions: a pain case is never asked for ASA, anesthesia type or category", () => {
  const pain: AcgmeCase = {
    kind: "pain",
    caseId: "G-7K3Q9",
    date: "2026-12-12",
    yearInProgram: 2,
    ageBand: "12 to <65 years",
    site: "",
    attending: "Attending A",
    pain: "New patient evaluation",
  } as AcgmeCase;
  const c: GasCase = {
    ...newCase("case-2", pain, "manual", "x", now),
    asks: [
      { field: "asa", question: "ASA class?", options: ["2", "3"] },
      { field: "category", question: "x", options: ["Cesarean section"] },
    ],
  };
  assert.deepEqual(fields(c), ["site"]);
});

test("Z-03 log questions: a malformed label or date is a fault to show, not a question", () => {
  const c = gas({ caseId: "12345", date: "tomorrow" });
  assert.deepEqual(logQuestions(c), []);
  assert.equal(unaskable(c).length, 2);
  assert.equal(readyToLog(c), false);
});

test("S-025: a hospital name is a site, not an identifier; patient wording is refused", () => {
  const c = gas({ attending: "", site: "" });
  assert.equal(
    answerLogQuestion(c, "site", ["St. Mary's Hospital"], now).draft.site,
    "St. Mary's Hospital",
  );
  assert.equal(answerLogQuestion(c, "attending", ["John Doe 45M"], now), c);
  assert.equal(
    answerLogQuestion(c, "attending", ["Dr Smith"], now).draft.attending,
    "Dr Smith",
  );
});
