import { test } from "node:test";
import assert from "node:assert/strict";
import {
  answerAsk,
  askAllowed,
  askHasOther,
  confirmAsks,
  newCase,
  type CaseAsk,
  type GasCase,
} from "../content/caseWorkspace";
import { parseBoard, planFromLines } from "../content/acgme/board";

const now = new Date("2026-12-11T12:00:00Z");
const withAsks = (asks: CaseAsk[]): GasCase => {
  const [p] = planFromLines(parseBoard("0730 Lap chole GA", []), "2026-12-12", {
    yearInProgram: 1,
    site: "Main OR",
  });
  return { ...newCase("case-1", p.draft, "board", "x", now), asks };
};

test("E-27: a case-builder question offering some values gets 'Other', which takes any value the form accepts", () => {
  const ask: CaseAsk = {
    field: "asa",
    question: "ASA class?",
    options: ["2", "3"],
  };
  assert.equal(askHasOther(ask), true);
  const c = withAsks([ask]);
  assert.equal(
    answerAsk(c, "asa", "4", now),
    c,
    "not offered and not through Other",
  );
  const r = answerAsk(c, "asa", "4", now, true);
  assert.equal((r.draft as { asa?: number }).asa, 4);
  assert.equal(r.asks, undefined, "the question is answered");
  assert.equal(
    answerAsk(c, "asa", "7", now, true),
    c,
    "Other never takes a value the form refuses",
  );
});

test("E-27: a question that already lists every value has no 'Other'; the attending is typed", () => {
  for (const a of confirmAsks(["asa", "ageBand"]))
    assert.equal(askHasOther(a), false);
  const att: CaseAsk = {
    field: "attending",
    question: "Attending?",
    options: ["Attending A"],
  };
  assert.equal(askAllowed("attending"), undefined);
  assert.equal(askHasOther(att), true);
  const r = answerAsk(withAsks([att]), "attending", "Attending B", now, true);
  assert.equal(r.draft.attending, "Attending B");
  assert.equal(
    answerAsk(withAsks([att]), "attending", "x".repeat(61), now, true).draft
      .attending,
    withAsks([att]).draft.attending,
  );
});
