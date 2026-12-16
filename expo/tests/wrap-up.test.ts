// S-007, F09: the day wrap-up (packet 007). Synthetic cases only (D-07).
import { test } from "node:test";
import assert from "node:assert/strict";
import type { AcgmeCase, ProcedureCase } from "../content/acgme/caseModel";
import { newCase, type GasCase } from "../content/caseWorkspace";
import { logCases } from "../content/caseNow";
import {
  wrapUpCards,
  wrapUpCases,
  wrapUpPlan,
  type WrapAnswer,
} from "../features/log/wrapUpModel";

const now = new Date("2027-01-10T22:00:00Z");
const today = "2027-01-10";
const complete: ProcedureCase = {
  kind: "procedure",
  caseId: "G-22222",
  date: today,
  yearInProgram: 2,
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
let n = 0;
const gas = (patch: Partial<ProcedureCase>, at = now): GasCase => {
  n += 1;
  return newCase(
    `case-${n}`,
    { ...complete, caseId: `G-2222${n + 2}`, ...patch } as AcgmeCase,
    "manual",
    "x",
    new Date(at.getTime() + n * 1000),
  );
};
const context = { attendings: ["Attending A", "Attending B"] };

test("S-007 F09: three cases with one question each are all logged in 3 answers + Log all (4 taps ≤ 5)", () => {
  const day = [
    gas({ ageBand: "" as never }),
    gas({ asa: 0 as never }),
    gas({ attending: "" }),
  ];
  const cases = wrapUpCases(day, today);
  const cards = wrapUpCards(cases, context);
  assert.equal(cards.length, 3);
  assert.ok(cards.every((c) => c.open === 1 && c.question));
  // One tap per card: the first offered choice (Gas suggests nothing it was not given).
  const answers: Record<string, WrapAnswer> = {};
  let taps = 0;
  for (const card of cards) {
    answers[card.id] = {
      field: card.question!.field,
      values: [card.question!.options[0]],
    };
    taps += 1;
  }
  const plan = wrapUpPlan(cases, answers, now);
  taps += 1; // Log all (3)
  assert.deepEqual(
    plan.ready,
    cases.map((c) => c.id),
  );
  assert.deepEqual(plan.skipped, []);
  assert.ok(taps <= 5, `${taps} taps`);
  const logged = logCases(plan.cases, [], plan.ready, now);
  assert.equal(logged.log.length, 3);
  assert.deepEqual(logged.owed, []);
});

test("S-007 F09: a case with two questions, or an unanswered one, is skipped and named, never guessed", () => {
  const two = gas({ ageBand: "" as never, asa: 0 as never });
  const unanswered = gas({ attending: "" });
  const fine = gas({});
  const cards = wrapUpCards([two, unanswered, fine], context);
  assert.equal(cards[0].open, 2);
  assert.equal(cards[2].question, undefined);
  const plan = wrapUpPlan(
    [two, unanswered, fine],
    { [two.id]: { field: "ageBand", values: ["12 to <65 years"] } },
    now,
  );
  assert.deepEqual(plan.ready, [fine.id]);
  assert.deepEqual(plan.skipped, [two.id, unanswered.id]);
});

test("S-007 F09: only today's cases not yet logged or filed are in the wrap-up, in the order they were done", () => {
  const a = gas({});
  const yesterday = gas({ date: "2027-01-09" });
  const logged = { ...gas({}), loggedAt: now.toISOString() };
  const filed = { ...gas({}), filedAt: now.toISOString() };
  const b = gas({});
  assert.deepEqual(
    wrapUpCases([b, filed, logged, yesterday, a], today).map((c) => c.id),
    [a.id, b.id],
  );
});

test("S-007 F09: a value the ACGME form refuses leaves the case to finish", () => {
  const c = gas({ asa: 0 as never });
  const plan = wrapUpPlan(
    [c],
    { [c.id]: { field: "asa", values: ["9"] } },
    now,
  );
  assert.deepEqual(plan.ready, []);
  assert.deepEqual(plan.skipped, [c.id]);
});
