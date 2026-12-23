/** D-36 graduation export prompt; D-29 training-year mismatches. */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  expectedYear,
  fixYears,
  graduationPrompt,
  yearMismatches,
} from "../content/acgme/graduation";
import { draftFromTemplate } from "../content/acgme/quickLog";
import { answeredStarters as starterTemplates } from "./fixtures/starters";

const res = { start: "2027-07-01", years: 3 as const };

test("graduation prompt appears 90 days before the end and stops after a backup in that window", () => {
  assert.equal(graduationPrompt(res, "2030-03-01"), null); // 122 days left
  assert.match(
    graduationPrompt(res, "2030-04-15") ?? "",
    /ends in 77 days \(2030-07-01\)/,
  );
  assert.equal(
    graduationPrompt(res, "2030-04-15", "2030-04-10T09:00:00Z"),
    null,
  );
  assert.match(
    graduationPrompt(res, "2030-04-15", "2029-12-01T09:00:00Z") ?? "",
    /export a backup/,
  );
  assert.match(
    graduationPrompt(res, "2030-08-01") ?? "",
    /ended on 2030-07-01/,
  );
});

test("expected year counts whole years from the start, capped at the program length", () => {
  assert.deepEqual(
    ["2027-07-01", "2028-06-30", "2028-07-01", "2029-12-01", "2031-01-01"].map(
      (d) => expectedYear(res, d),
    ),
    [1, 1, 2, 3, 3],
  );
  assert.equal(
    expectedYear({ start: "2026-07-01", years: 4 }, "2029-07-01"),
    4,
  );
});

test("mismatches are found and fixed on the resident's copy only", () => {
  const ctx = {
    today: "2028-08-01",
    yearInProgram: 1 as const,
    site: "x",
    attending: "y",
  };
  const wrong = {
    ...draftFromTemplate(starterTemplates[0], ctx),
    caseId: "G-AAAA2",
  }; // year 1 on a year-2 date
  const right = {
    ...draftFromTemplate(starterTemplates[0], { ...ctx, yearInProgram: 2 }),
    caseId: "G-AAAA3",
  };
  const early = {
    ...draftFromTemplate(starterTemplates[0], { ...ctx, today: "2027-06-01" }),
    caseId: "G-AAAA4",
  };
  assert.deepEqual(
    yearMismatches([wrong, right, early], res).map((c) => c.caseId),
    ["G-AAAA2"],
  );
  const fixed = fixYears([wrong, right, early], res);
  assert.deepEqual(
    fixed.map((c) => c.yearInProgram),
    [2, 2, 1],
  );
  assert.equal(wrong.yearInProgram, 1); // the input is not mutated
});
