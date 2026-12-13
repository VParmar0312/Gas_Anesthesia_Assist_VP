import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  owedAfter,
  typedPatch,
  typedValue,
  TYPED_MAX,
} from "../content/typedFields";
import { caseProblems, type AcgmeCase } from "../content/acgme/caseModel";
import { newCase, owed } from "../content/caseWorkspace";

// Synthetic data only. Z-02b: a typed attending or site is not lost when the resident logs without tapping Save.
const now = new Date("2026-12-13T12:00:00Z");
const draft: AcgmeCase = {
  kind: "procedure",
  caseId: "G-7K3Q9",
  date: "2026-12-12",
  yearInProgram: 1,
  ageBand: "12 to <65 years",
  site: "",
  attending: "",
  asa: 2,
  emergency: false,
  anesthesia: ["General"],
  lifeThreatening: "None",
  difficultAirway: "None",
  airwayTechniques: [],
  vascularAccess: [],
  monitoring: [],
};

test("Z-02b: text still in the attending and site fields becomes a patch; empty fields are left out", () => {
  assert.deepEqual(
    typedPatch({ attending: "  Attending A ", site: "Main OR" }),
    {
      attending: "Attending A",
      site: "Main OR",
    },
  );
  assert.deepEqual(typedPatch({ attending: "   ", site: undefined }), {});
  assert.deepEqual(typedPatch({ site: "Main OR" }), { site: "Main OR" });
  assert.equal(typedValue("x".repeat(200))!.length, TYPED_MAX);
  assert.equal(typedValue(""), undefined);
});

test("Z-02b: logging with both fields typed and no Save tap leaves neither owed (was: both owed)", () => {
  const c = newCase("case-1", draft, "manual", "x", now);
  const missing = owed(c);
  assert.deepEqual(missing, ["Site", "Attending"]);
  const patch = typedPatch({ attending: "Attending A", site: "Main OR" });
  const saved = { ...c, draft: { ...c.draft, ...patch } as AcgmeCase };
  assert.deepEqual(owed(saved), []);
  assert.deepEqual(caseProblems(saved.draft), []);
  assert.deepEqual(owedAfter(missing, patch), owed(saved));
  // Only one typed: the other is still owed, and other owed words are untouched.
  assert.deepEqual(
    owedAfter(["ASA class", "Site", "Attending"], { site: "Main OR" }),
    ["ASA class", "Attending"],
  );
});

test("Z-02b, S-005: a typed answer has no Save button; it saves on blur and on Return, and the case cannot be logged past it", () => {
  const read = (f: string) =>
    fs.readFileSync(path.join(__dirname, "..", f), "utf8");
  const card = read("components/flow/QuestionCard.tsx");
  assert.ok(!/title="Save"/.test(card), "no Save button in QuestionCard");
  assert.match(card, /onBlur=\{commitTyped\}/);
  assert.match(card, /onSubmit=\{commitTyped\}/);
  // Skipping is not offered while text is typed, so a typed name is either kept or visibly refused.
  assert.match(card, /onSkip && !text/);
  const flow = read("features/LogFlow.tsx");
  // The log button exists only at the confirm stage, which logStep reaches only when no question is on screen
  // (tests/log-flow.test.ts), so a half-typed answer can never be on screen when the case is logged.
  const buttons = flow.match(/<AsyncButton/g) ?? [];
  assert.equal(buttons.length, 1);
  assert.match(
    flow,
    /step\.stage === "confirm"\s*\?\s*\(?\s*<AsyncButton title=\{summary\.action\} action=\{finish\}/,
  );
  assert.ok(
    flow.indexOf("saveToLog(") > flow.indexOf("const finish"),
    "the only saveToLog call is inside finish",
  );
  assert.equal((flow.match(/saveToLog\(/g) ?? []).length, 1);
  const page = read("features/CaseWorkspace.tsx");
  const finish = page.slice(page.indexOf("function FinishCase("));
  const body = finish.slice(0, finish.indexOf("\n}\n"));
  assert.ok(
    !/saveToLog\(/.test(body),
    "the case page logs only through LogFlow",
  );
  assert.match(body, /<LogFlow/);
});

test("S-025 (D-07): a typed attending or site that holds patient information is refused and stays owed", async () => {
  const { typedProblem } = await import("../content/typedFields");
  for (const ok of [
    "Attending A",
    "Dr Smith",
    "J. Smith MD",
    "Dr. Maria Lopez-Garcia",
    "Main OR",
    "St. Mary's Hospital",
    "County Hospital - North",
    "VA West LA",
  ])
    assert.equal(typedProblem(ok), undefined, ok);
  for (const bad of [
    "MRN 12345678",
    "DOB 01/02/1960",
    "555-201-3344",
    "jane@example.com",
    "Attending A, pt John Doe",
    "John Doe 45M",
    "Dr Smith 67 yo",
    "Mrs Jones",
  ])
    assert.ok(typedProblem(bad), bad);
  assert.deepEqual(typedPatch({ attending: "MRN 12345678", site: "Main OR" }), {
    site: "Main OR",
  });
  assert.deepEqual(
    owedAfter(
      ["Site", "Attending"],
      typedPatch({ attending: "John Doe 45M", site: "Main OR" }),
    ),
    ["Attending"],
  );
});

test("S-024: an open ASA question on a pain case does not keep it owed; on a procedure case it still does", async () => {
  const { confirmAsks } = await import("../content/caseWorkspace");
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
  const c = {
    ...newCase("case-2", pain, "manual", "x", now),
    asks: confirmAsks(["asa"]),
  };
  assert.deepEqual(owed(c), []);
  const proc = {
    ...newCase(
      "case-3",
      { ...draft, site: "Main OR", attending: "Attending A" },
      "manual",
      "x",
      now,
    ),
    asks: confirmAsks(["asa", "ageBand"]),
  };
  assert.deepEqual(owed(proc), ["ASA class", "Patient age band"]);
  const painAge = { ...c, asks: confirmAsks(["ageBand"]) };
  assert.deepEqual(
    owed(painAge),
    ["Patient age band"],
    "an age-band question still applies to a pain case",
  );
});
