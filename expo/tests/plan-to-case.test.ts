/** E-06b: a reviewed plan becomes a planned case only with every required field from the plan or the resident. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { plannedForLog, plannedFromPlan } from "../content/acgme/planToCase";
import { parsePlanText } from "../content/acgme/parsePlan";
import { readyToLog } from "../content/acgme/board";

const ctx = {
  today: "2026-12-06",
  yearInProgram: 2 as const,
  site: "University Hospital",
  attending: "Okafor",
};

test("a complete plan becomes a planned case that Log all ready can take, with the plan's own values", () => {
  const p = parsePlanText(
    "67 yo M for lap chole with Dr. Patel, ASA 3, GETA, a-line",
    ["Patel", "Okafor"],
  );
  const r = plannedFromPlan(p, {}, ctx, "2026-12-06", new Set());
  assert.ok("planned" in r);
  const d = r.planned.draft;
  assert.equal(
    d.attending,
    "Patel",
    "the plan's attending wins over the usual one",
  );
  assert.equal(d.kind === "procedure" && d.asa, 3);
  assert.deepEqual(d.kind === "procedure" && d.anesthesia, ["General"]);
  assert.equal(d.ageBand, "≥65 years");
  assert.equal(d.procedure, "lap chole");
  assert.deepEqual(d.kind === "procedure" && d.vascularAccess, [
    "Arterial line",
  ]);
  assert.equal(readyToLog([r.planned], "2026-12-06").length, 1);
});

test("missing ASA, age band or technique is never defaulted: the resident must answer", () => {
  const p = parsePlanText("for TKA, adductor canal catheter", []);
  const r = plannedFromPlan(p, {}, ctx, "2026-12-07", new Set());
  assert.deepEqual("problems" in r && r.problems, [
    "Patient age band",
    "ASA class",
  ]);
  const ok = plannedFromPlan(
    p,
    {
      ageBand: "≥65 years",
      asa: 2,
      anesthesia: ["Spinal", "Peripheral nerve block, continuous"],
    },
    ctx,
    "2026-12-07",
    new Set(),
  );
  assert.ok("planned" in ok);
  assert.deepEqual(
    ok.planned.draft.kind === "procedure" && ok.planned.draft.anesthesia,
    ["Spinal", "Peripheral nerve block, continuous"],
  );
  assert.equal(
    ok.planned.draft.attending,
    "Okafor",
    "usual attending when the plan names none",
  );
});

test("the note keeps only de-identified text, cut to the note limit", () => {
  const p = parsePlanText(
    "MRN 1234567 Pt Maria Alvarez 45 y/o for lap chole, ASA 2, GETA " +
      "x".repeat(400),
    [],
  );
  const r = plannedFromPlan(p, {}, ctx, "2026-12-06", new Set());
  assert.ok("planned" in r);
  assert.doesNotMatch(r.planned.draft.note ?? "", /1234567|Alvarez/);
  assert.ok((r.planned.draft.note ?? "").length <= 280);
});

test("a first-time user with no earlier case types the site and attending", () => {
  const p = parsePlanText("45 yo F for lap chole, ASA 2, GETA", []);
  const empty = {
    today: "2026-12-06",
    yearInProgram: 1 as const,
    site: "",
    attending: "",
  };
  const r = plannedFromPlan(p, {}, empty, "2026-12-06", new Set());
  assert.deepEqual("problems" in r && r.problems, ["Site", "Attending"]);
  const ok = plannedFromPlan(
    p,
    { site: " University Hospital ", attending: "Menon" },
    empty,
    "2026-12-06",
    new Set(),
  );
  assert.ok("planned" in ok);
  assert.equal(ok.planned.draft.site, "University Hospital");
  assert.equal(ok.planned.draft.attending, "Menon");
});

test("S-005: Just log it makes the case from an incomplete note; what the note lacks stays owed, never guessed", async () => {
  const { confirmAsks, newCase, owed } =
    await import("../content/caseWorkspace");
  const { logQuestions } = await import("../content/logQuestions");
  const none = {
    today: "2026-12-07",
    yearInProgram: 2 as const,
    site: "",
    attending: "",
  };
  const p = parsePlanText("for TKA", []);
  const r = plannedForLog(p, {}, none, "2026-12-07", new Set());
  assert.deepEqual(r.unconfirmed, ["asa", "ageBand"]);
  assert.deepEqual(r.draft.kind === "procedure" && r.draft.anesthesia, []);
  let c = newCase(
    "case-1",
    r.draft,
    "plan",
    "x",
    new Date("2026-12-07T12:00:00Z"),
  );
  c = { ...c, asks: confirmAsks(r.unconfirmed) };
  assert.deepEqual(
    [...owed(c)].sort(),
    [
      "ASA class",
      "Anesthesia type",
      "Attending",
      "Patient age band",
      "Site",
    ].sort(),
  );
  assert.deepEqual(
    logQuestions(c, {})
      .map((q) => q.field)
      .sort(),
    ["ageBand", "anesthesia", "asa", "attending", "site"],
  );
  // A complete note owes nothing and gives the same draft as the planned path.
  const full = parsePlanText(
    "67 yo M for lap chole with Dr. Patel, ASA 3, GETA",
    ["Patel"],
  );
  const a = plannedForLog(full, {}, ctx, "2026-12-06", new Set(), () => 0.5);
  const b = plannedFromPlan(full, {}, ctx, "2026-12-06", new Set(), () => 0.5);
  assert.equal(a.unconfirmed, undefined);
  assert.ok("planned" in b);
  assert.deepEqual(a.draft, b.planned.draft);
});
