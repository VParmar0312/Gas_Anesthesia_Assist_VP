/** D-34: case-list import. Every list below is synthetic; names and numbers are invented placeholders. */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  classifyHeader,
  readCaseList,
  splitRows,
} from "../content/acgme/caseImport";
import { AcgmeCase } from "../content/acgme/caseModel";
import { acgmeCasesCsv } from "../content/acgme/exportCases";
import { residencyLastDay } from "../content/acgme/pace";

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
    [],
    undefined,
    [],
    // S-568: nothing in this list says what 01/11/2027 is, so the resident does.
    "month",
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

test("S-370: a comma after every row that the header lacks is no column; one row's own extra comma still is", () => {
  const read = (body: string) => readCaseList(`Date,Procedure,Site,Notes\n${body}`, [], { yearInProgram: 2, site: "", attending: "" }).rows;
  const all = read("2026-12-01,Lap chole,Main OR,x,\n2026-12-02,Hernia repair,Main OR,,");
  assert.deepEqual(all.map((r) => [r.skip, r.draft.procedure, r.draft.site]), [[undefined, "Lap chole", "Main OR"], [undefined, "Hernia repair", "Main OR"]]);
  // A filled extra cell, or the comma on one row only, may be a name split in two (S-299): refused as before.
  assert.deepEqual(read("2026-12-01,Lap chole,Testname, Jane,x").map((r) => r.skip), ["not read"]);
  assert.deepEqual(read("2026-12-01,Lap chole,Main OR,x,\n2026-12-02,Hernia repair,Main OR,x").map((r) => r.skip), ["not read", undefined]);
});

test("S-370: a blank attending or site in Gas's own export stays blank, not the last one used", () => {
  const c = { caseId: "G-AAAAA", kind: "procedure", date: "2026-12-01", yearInProgram: 2, ageBand: "12 to <65 years", site: "", attending: "", asa: 2, emergency: false, anesthesia: ["General"], lifeThreatening: "None", difficultAirway: "None", airwayTechniques: [], vascularAccess: [], monitoring: [], reconcile: [] } as unknown as AcgmeCase;
  const [row] = readCaseList(acgmeCasesCsv([c], true), [], { yearInProgram: 2, site: "Last site", attending: "Last attending" }).rows;
  assert.deepEqual([row.draft.site, row.draft.attending], ["", ""]);
});

test("S-370: a residency from 1 July ends on 30 June", () => {
  assert.equal(residencyLastDay({ start: "2025-07-01", years: 3 }), "2028-06-30");
  assert.equal(residencyLastDay({ start: "2024-03-01", years: 4 }), "2028-02-29");
  assert.equal(residencyLastDay({ start: "2024-02-29", years: 3 }), "2027-02-28");
});

test("S-458: a name in the procedure cell goes as it does from a typed line, and the operation stays", () => {
  const cells: [string, string][] = [
    ["62F Jane Example TKA", "62F TKA"],
    ["62F EXAMPLE, VAN TKA", "62F TKA"],
    ["José DE LEON 62M TKA", "62M TKA"],
    ["TKA for Mara Quillen", "TKA"],
    ["Hartmann, MAC", "Hartmann, MAC"],
    ["Laparoscopic Whipple", "Laparoscopic Whipple"],
    ["TKA with Okafor", "TKA with Okafor"],
  ];
  const list = readCaseList(
    "Date,Procedure,Attending\n" + cells.map(([typed]) => `12/20/2026,"${typed}",Okafor`).join("\n"),
    [], { yearInProgram: 2, site: "Main Hosp", attending: "" },
  );
  assert.deepEqual(list.rows.map((r) => (r.draft as { procedure?: string }).procedure), cells.map(([, want]) => want));
  // The screen says a name was removed, and only where one was.
  assert.deepEqual(list.rows.map((r) => r.findings.some((f) => f.type === "NAME")), [true, true, true, true, false, false, false]);
});
