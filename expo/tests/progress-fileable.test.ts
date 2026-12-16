/**
 * D-88 (GAS2-R12-1 (a), R-2026-12a): Progress counts a case only once it could be filed (site and attending present,
 * every ACGME field valid), so the count matches what ACGME shows after filing. Copies carried over from the older log
 * keep counting. Synthetic cases only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { ProcedureCase } from "../content/acgme/caseModel";
import {
  countsTowardProgress,
  deriveRequirements,
  notCountedLine,
  notCountedYet,
} from "../content/cases";

const spinal: ProcedureCase = {
  kind: "procedure",
  caseId: "G-7K3Q9",
  date: "2027-08-14",
  yearInProgram: 2,
  ageBand: "12 to <65 years",
  site: "Main OR",
  attending: "Attending A",
  asa: 2,
  emergency: false,
  anesthesia: ["Spinal"],
  lifeThreatening: "None",
  difficultAirway: "None",
  airwayTechniques: [],
  vascularAccess: [],
  monitoring: [],
};
const spinalCount = (list: ProcedureCase[]) =>
  deriveRequirements([], list).find((r) => r.ruleId === "spinal")?.completed;

test("D-88: a finished case counts; one without a site or an attending does not", () => {
  assert.equal(spinalCount([spinal]), 1);
  const noSite = { ...spinal, caseId: "G-7K3QA", site: "" };
  const noAttending = { ...spinal, caseId: "G-7K3QB", attending: " " };
  assert.equal(countsTowardProgress(noSite), false);
  assert.equal(countsTowardProgress(noAttending), false);
  assert.equal(spinalCount([spinal, noSite, noAttending]), 1);
});

test("D-88: finishing the case brings it into the count", () => {
  const draft = { ...spinal, site: "" };
  assert.equal(spinalCount([draft]), 0);
  assert.equal(spinalCount([{ ...draft, site: "Main OR" }]), 1);
});

test("D-88: a copy carried over from the older log keeps counting until it is confirmed", () => {
  const carried = {
    ...spinal,
    site: "",
    attending: "",
    legacyId: "old-1",
    reconcile: ["Site", "Attending"],
  };
  assert.equal(countsTowardProgress(carried), true);
  assert.equal(spinalCount([carried]), 1);
  assert.equal(notCountedYet([carried]).count, 0);
});

test("D-88: the Progress line names what the left-out cases owe", () => {
  const noSite = { ...spinal, site: "" };
  const noAttending = { ...spinal, caseId: "G-7K3QB", attending: "" };
  assert.equal(notCountedLine(notCountedYet([spinal])), "");
  assert.equal(
    notCountedLine(notCountedYet([noSite])),
    "1 saved case doesn't count yet: it needs a site. Finish it under To finish.",
  );
  assert.equal(
    notCountedLine(notCountedYet([noSite, noAttending])),
    "2 saved cases don't count yet: they need a site or an attending. Finish them under To finish.",
  );
  const noAsa = { ...spinal, caseId: "G-7K3QC", asa: 0 as unknown as 1 };
  assert.match(
    notCountedLine(notCountedYet([noAsa])),
    /details the ACGME form requires/,
  );
});

test("D-88: the Log tab shows the line and the save toast says when a case does not count yet", () => {
  const log = readFileSync(
    join(__dirname, "..", "app", "(tabs)", "log", "index.tsx"),
    "utf8",
  );
  assert.ok(log.includes("notCountedLine(notCountedYet(acgmeCases))"));
  const quick = readFileSync(
    join(__dirname, "..", "features", "QuickLog.tsx"),
    "utf8",
  );
  assert.ok(quick.includes("Counts toward Progress once it is finished."));
});
