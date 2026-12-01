/** D-18: edited targets are badged and never fall below the ACGME minimum. */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  applyTargets,
  isTargets,
  targetBadge,
  targetProblem,
  Targets,
} from "../content/acgme/targets";
import { paceRows } from "../content/acgme/pace";

const row = (ruleId: string, minimum: number, completed: number) => ({
  id: ruleId,
  ruleId,
  title: ruleId,
  minimum,
  completed,
});

test("a target above the minimum is applied and badged with both numbers", () => {
  const [r] = applyTargets([row("epidural", 40, 12)], { epidural: 60 });
  assert.equal(r.minimum, 60);
  assert.equal(r.acgmeMinimum, 40);
  assert.equal(r.edited, true);
  assert.equal(targetBadge(r), "Your target 60 · ACGME minimum 40");
});

test("no target, a target equal to the minimum, or a stored target below it shows the ACGME minimum unbadged", () => {
  for (const targets of [
    {},
    { epidural: 40 },
    { epidural: 10 },
    { epidural: 5000 },
  ] as Targets[]) {
    const [r] = applyTargets([row("epidural", 40, 12)], targets);
    assert.equal(r.minimum, 40, JSON.stringify(targets));
    assert.equal(targetBadge(r), null);
  }
});

test("typed targets: whole numbers from the ACGME minimum to 1000", () => {
  assert.equal(targetProblem("epidural", "60"), null);
  assert.equal(targetProblem("epidural", " 40 "), null);
  assert.equal(
    targetProblem("epidural", "39"),
    "At least the ACGME minimum, 40",
  );
  assert.equal(targetProblem("epidural", "45.5"), "Enter a whole number");
  assert.equal(targetProblem("epidural", "1001"), "At most 1000");
  assert.equal(targetProblem("total-cases", "600"), "Not an ACGME minimum");
});

test("pace uses the target", () => {
  const residency = { start: "2026-07-01", years: 3 as const };
  const [plain] = paceRows(
    applyTargets([row("epidural", 40, 20)], {}),
    residency,
    "2027-07-01",
  );
  const [raised] = paceRows(
    applyTargets([row("epidural", 40, 20)], { epidural: 120 }),
    residency,
    "2027-07-01",
  );
  assert.ok(raised.expected > plain.expected);
});

test("stored targets are validated", () => {
  assert.ok(isTargets({ epidural: 60, spinal: 50 }));
  assert.equal(isTargets({ "total-cases": 600 }), false);
  assert.equal(isTargets({ epidural: 1.5 }), false);
  assert.equal(isTargets([]), false);
});
