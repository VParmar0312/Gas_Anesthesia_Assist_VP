/** D-28: reconciliation with the ACGME list. Synthetic data only. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { importRow, listDate, reconcile } from "../content/acgme/reconcile";
import { nextFiling } from "../content/acgme/filingStatus";
import { fieldMap } from "../content/acgme/fieldmap";
import { AcgmeCase, caseProblems } from "../content/acgme/caseModel";

const pain = (
  caseId: string,
  date: string,
  ageBand: AcgmeCase["ageBand"] = "12 to <65 years",
): AcgmeCase => ({
  caseId,
  date,
  yearInProgram: 2,
  ageBand,
  site: "Main OR",
  attending: "Attending A",
  kind: "pain",
  pain: "New patient evaluation",
});
const row = (
  caseNumber: string,
  id: string,
  date: string,
  age = "12 to <65 years",
  body = "Pain",
) => ({
  caseNumber,
  cells: {
    "Case Number": caseNumber,
    "Case ID": id,
    "Case Date": date,
    "Patient Age": age,
    Body: body,
  },
});

test("list dates: ISO and US forms, anything else not compared", () => {
  assert.equal(listDate("2027-03-04"), "2027-03-04");
  assert.equal(listDate("3/4/2027"), "2027-03-04");
  assert.equal(listDate("4 Mar 2027"), null);
});

test("three groups: in your log, new from ACGME, needs resolution with the differences", () => {
  const cases = [
    pain("G-AAAA2", "2027-03-02"),
    pain("G-AAAA3", "2027-03-03"),
    pain("G-AAAA4", "2027-03-04"),
  ];
  const r = reconcile(
    cases,
    [
      row("M-1", "G-AAAA2", "2027-03-02"),
      row("M-2", "G-AAAA3", "03/03/2027", "≥65 years"),
      row("M-3", "case 7", "2027-03-04"),
      row("M-4", "anything", "2027-02-01", "3 to <12 years", "Procedures"),
    ],
    fieldMap,
  );
  assert.deepEqual(r.inLog, [{ caseId: "G-AAAA2", caseNumber: "M-1" }]);
  assert.deepEqual(r.needsResolution, [
    {
      caseId: "G-AAAA3",
      caseNumber: "M-2",
      differences: [
        { label: "Patient Age", gas: "12 to <65 years", acgme: "≥65 years" },
      ],
    },
    {
      caseId: "G-AAAA4",
      caseNumber: "M-3",
      differences: [
        { label: "Case ID", gas: "G-AAAA4", acgme: "a different label" },
      ],
    },
  ]);
  assert.deepEqual(
    r.newFromAcgme.map((x) => x.caseNumber),
    ["M-4"],
  );
});

test("an imported row never brings ACGME's free-text Case ID, and is filed with its case number", () => {
  const got = importRow(
    row("M-4", "MRN 0000000", "2027-02-01", "3 to <12 years", "Procedures"),
    fieldMap,
    new Set(),
    "2027-03-05T00:00:00.000Z",
    () => 0.5,
  )!;
  assert.match(got.case.caseId, /^G-[2-9A-HJ-NP-Z]{5}$/);
  assert.ok(!JSON.stringify(got.case).includes("MRN"));
  assert.equal(got.case.date, "2027-02-01");
  assert.equal(got.case.ageBand, "3 to <12 years");
  assert.equal(got.case.kind, "procedure");
  assert.ok(caseProblems(got.case).length > 0, "the resident completes it");
  assert.match(
    got.case.reconcile![0],
    /^Imported from your ACGME list \(case M-4\)/,
  );
  assert.deepEqual(got.state, {
    status: "filed",
    acgmeCaseNumber: "M-4",
    filedAt: "2027-03-05T00:00:00.000Z",
    mapVersion: 1,
    fingerprint: "imported",
  });
  // A Gas label on the list is kept when unused, replaced when taken.
  assert.equal(
    importRow(row("M-5", "G-BBBB2", "2027-02-01"), fieldMap, new Set(), "t")!
      .case.caseId,
    "G-BBBB2",
  );
  assert.notEqual(
    importRow(
      row("M-5", "G-BBBB2", "2027-02-01"),
      fieldMap,
      new Set(["G-BBBB2"]),
      "t",
    )!.case.caseId,
    "G-BBBB2",
  );
  assert.equal(
    importRow(row("M-6", "x", "someday"), fieldMap, new Set(), "t"),
    null,
  );
});

test("an imported case records its values at the first complete save, then edits mark it changed", () => {
  const { state } = importRow(
    row("M-4", "x", "2027-02-01"),
    fieldMap,
    new Set(),
    "t",
  )!;
  const incomplete = nextFiling(state, {
    type: "saved",
    complete: false,
    fingerprint: "1111",
  });
  assert.deepEqual(incomplete, state);
  const done = nextFiling(state, {
    type: "saved",
    complete: true,
    fingerprint: "2222",
  });
  assert.equal(done.status, "filed");
  assert.equal(
    nextFiling(done, { type: "saved", complete: true, fingerprint: "3333" })
      .status,
    "changed",
  );
});

test("D-31b: impossible dates cannot be imported or silently reconciled", () => {
  assert.equal(listDate("2028-02-29"), "2028-02-29");
  for (const date of ["2027-02-29", "02/29/2027", "13/01/2027", "2027-04-31"]) {
    assert.equal(listDate(date), null, date);
    const sample = row("M-1", "G-AAAA2", date);
    assert.equal(importRow(sample, fieldMap, new Set(), "2027-03-10"), null);
    const result = reconcile(
      [pain("G-AAAA2", "2027-03-04")],
      [sample],
      fieldMap,
    );
    assert.equal(result.needsResolution.length, 1);
    assert.deepEqual(result.inLog, []);
  }
});
