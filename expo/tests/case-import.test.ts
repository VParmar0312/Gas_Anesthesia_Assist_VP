/** D-34: case-list import. Every list below is synthetic; names and numbers are invented placeholders. */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  classifyHeader,
  readCaseList,
  splitRows,
} from "../content/acgme/caseImport";
import { AcgmeCase } from "../content/acgme/caseModel";

test("identifier headers are dropped before anything else, including 'Patient age'", () => {
  for (const h of [
    "Patient name",
    "MRN",
    "DOB",
    "Patient age",
    "Acct #",
    "Room",
    "Email",
  ])
    assert.equal(classifyHeader(h), "dropped", h);
  assert.equal(classifyHeader("Date of service"), "date");
  assert.equal(classifyHeader("Age"), "age");
  assert.equal(classifyHeader("Anesthesia type"), "anesthesia");
  assert.equal(classifyHeader("Procedure"), "procedure");
  assert.equal(classifyHeader("Attending"), "attending");
  assert.equal(classifyHeader("Notes"), "ignored");
});

test("CSV with quotes and tab-separated text both split", () => {
  assert.deepEqual(splitRows('a,"b, c","d ""e"""\n1,2,3'), [
    ["a", "b, c", 'd "e"'],
    ["1", "2", "3"],
  ]);
  assert.deepEqual(splitRows("a\tb\n1\t2"), [
    ["a", "b"],
    ["1", "2"],
  ]);
});

const csv = `Date,Patient name,MRN,Age,Procedure,Anesthesia,ASA,Attending,Notes
2027-01-10,Jane Placeholder,00123456,6,Tonsillectomy,General,1,Attending A,call 555-010-0000
01/11/2027,John Placeholder,00999999,72,"EVAR, endovascular",General,3E,Attending B,
2027-01-10,Jane Placeholder,00123456,6,Tonsillectomy,General,1,Attending A,
,Nobody,1,40,Lap chole,GA,2,Attending A,
2027-01-12,X Placeholder,2,34,Cesarean section - spinal,Spinal,2,Attending A,`;

test("rows become cases with no identifier, duplicates and undated rows are skipped", () => {
  const existing: AcgmeCase[] = [];
  const { columns, rows } = readCaseList(
    csv,
    existing,
    { yearInProgram: 2, site: "Main OR", attending: "" },
    () => 0.42,
  );
  assert.deepEqual(
    columns.map((c) => c.as),
    [
      "date",
      "dropped",
      "dropped",
      "age",
      "procedure",
      "anesthesia",
      "asa",
      "attending",
      "ignored",
    ],
  );
  const text = JSON.stringify(rows);
  for (const gone of [
    "Placeholder",
    "Jane",
    "John",
    "00123456",
    "00999999",
    "555-010",
  ])
    assert.ok(!text.includes(gone), gone);
  assert.deepEqual(
    rows.map((r) => r.skip ?? null),
    [null, null, "duplicate", "no date", null],
  );
  const [a, b, , , c] = rows.map((r) => r.draft);
  assert.deepEqual(
    [
      a.date,
      a.ageBand,
      a.kind === "procedure" && a.anesthesia,
      a.kind === "procedure" && a.asa,
    ],
    ["2027-01-10", "3 to <12 years", ["General"], 1],
  );
  assert.deepEqual(
    [
      b.date,
      b.ageBand,
      b.kind === "procedure" && b.emergency,
      b.kind === "procedure" && b.category,
    ],
    ["2027-01-11", "≥65 years", true, "Major vessel, endovascular"],
  );
  assert.deepEqual(
    [
      c.kind === "procedure" && c.category,
      c.kind === "procedure" && c.anesthesia,
    ],
    ["Cesarean section", ["Spinal"]],
  );
  assert.equal(new Set(rows.map((r) => r.draft.caseId)).size, rows.length);
});

test("a row already in the log is a duplicate", () => {
  const first = readCaseList(
    csv,
    [],
    { yearInProgram: 2, site: "Main OR", attending: "" },
    () => 0.42,
  ).rows[0].draft;
  const again = readCaseList(
    csv,
    [first],
    { yearInProgram: 2, site: "Main OR", attending: "" },
    () => 0.77,
  ).rows;
  assert.equal(again[0].skip, "duplicate");
});

test("S-369: a patient's number under a hospital's name, or an identifier written as one word, is dropped", () => {
  for (const h of ["Hospital number", "Hospital No", "Hospital No.", "Hospital #", "hospital_id", "HospitalNumber", "Site ID", "Facility number", "Chart no", "Visit number", "CaseMRN", "casemrn", "PatientName", "patientname", "LastName", "surname", "DateOfBirth", "PatientID", "Initials"])
    assert.equal(classifyHeader(h), "dropped", h);
  for (const [h, as] of [["Hospital", "site"], ["hospital_name", "site"], ["Site", "site"], ["Location", "site"], ["ProcedureName", "procedure"], ["AttendingName", "attending"], ["AnesthesiaType", "anesthesia"], ["CaseID", "ignored"], ["Case number", "ignored"], ["Case notes", "procedure"], ["CaseDate", "date"], ["Year", "year"]] as const)
    assert.equal(classifyHeader(h), as, h);
  const { rows } = readCaseList("Date,Procedure,Hospital number,Hospital\n2026-12-01,Lap chole,H123456,Main", [], { yearInProgram: 2, site: "", attending: "" });
  assert.equal(rows.length, 1);
  assert.doesNotMatch(JSON.stringify(rows), /H123456/);
});
