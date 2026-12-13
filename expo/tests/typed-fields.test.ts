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

test("Z-02b: the case page has no per-field Save button; the field saves on blur, on Return and before logging", () => {
  const src = fs.readFileSync(
    path.join(__dirname, "../features/CaseWorkspace.tsx"),
    "utf8",
  );
  const typed = src.slice(src.indexOf("function TypedField("));
  const body = typed.slice(0, typed.indexOf("\n}\n"));
  assert.ok(!/title="Save"/.test(body), "no Save button in TypedField");
  assert.match(body, /onBlur=/);
  assert.match(body, /onSubmit=/);
  const finish = src.slice(
    src.indexOf("function FinishCase("),
    src.indexOf("function TypedField("),
  );
  assert.ok(
    finish.indexOf("typedPatch(") > 0 &&
      finish.indexOf("typedPatch(") < finish.lastIndexOf("saveToLog("),
    "pending typed values are saved before the case is logged",
  );
});
