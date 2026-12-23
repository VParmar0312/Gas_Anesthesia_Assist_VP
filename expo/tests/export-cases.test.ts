/** D-35: CSV, JSON and printable summary for ACGME-shaped cases. Synthetic data only. */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  acgmeCasesCsv,
  acgmeCasesJson,
  credentialingHtml,
  csvCell,
} from "../content/acgme/exportCases";
import {
  draftFromTemplate,
  isAcgmeCases,
} from "../content/acgme/quickLog";
import { answeredStarters as starterTemplates } from "./fixtures/starters";
import { deriveRequirements } from "../content/cases";

const ctx = {
  today: "2027-08-14",
  yearInProgram: 2 as const,
  site: "L&D",
  attending: "Attending A",
};
const c1 = {
  ...draftFromTemplate(starterTemplates[1], ctx),
  caseId: "G-AAAA2",
  procedure: "repeat C/S",
  note: "private",
  tags: ["Teaching" as const],
};
const c2 = {
  ...draftFromTemplate(starterTemplates[0], ctx),
  caseId: "G-AAAA3",
  date: "2027-08-10",
  site: '=HYPERLINK("x")',
  attending: "<script>alert(1)</script>",
};

test("CSV cells neutralise spreadsheet formulas and double quotes", () => {
  assert.equal(csvCell("=SUM(A1)"), `"'=SUM(A1)"`);
  assert.equal(csvCell("-1+1"), `"'-1+1"`);
  assert.equal(csvCell('say "hi"'), `"say ""hi"""`);
  assert.equal(csvCell(undefined), `""`);
});

test("CSV leaves private fields out unless asked, sorts by date and lists counts toward", () => {
  const plain = acgmeCasesCsv([c1, c2]).split("\r\n");
  assert.equal(plain.length, 3);
  assert.ok(!plain[0].includes("private_note"));
  assert.ok(plain[1].startsWith(`"G-AAAA3","2027-08-10"`));
  assert.ok(plain[1].includes(`"'=HYPERLINK(""x"")"`));
  assert.ok(
    plain[2].includes(
      "Cesarean section; Surgical procedures (including cesarean) with spinal anesthetics",
    ),
  );
  const full = acgmeCasesCsv([c1], true);
  assert.ok(
    full.includes(`"private_note"`) &&
      full.includes(`"private"`) &&
      full.includes(`"Teaching"`),
  );
});

test("JSON backup round-trips through the stored-list validator", () => {
  const parsed = JSON.parse(
    acgmeCasesJson([c1, c2], new Date("2027-08-15T00:00:00Z")),
  );
  assert.equal(parsed.format, "gas-acgme-cases");
  assert.ok(isAcgmeCases(parsed.cases));
  assert.equal(parsed.cases[0].note, "private");
});

test("printable summary escapes every value and never includes private fields", () => {
  const html = credentialingHtml(
    [c1, c2],
    deriveRequirements([], [c1, c2]),
    new Date("2027-08-15T00:00:00Z"),
  );
  assert.ok(!html.includes("<script>alert"));
  assert.ok(html.includes("&lt;script&gt;"));
  assert.ok(
    !html.includes("repeat C/S") &&
      !html.includes("private") &&
      !html.includes("Teaching"),
  );
  assert.ok(
    html.includes(
      '<td>4.4.c.2.a</td><td class="n">1</td><td class="n">20</td>',
    ),
  );
  assert.ok(html.includes("system of record"));
});
