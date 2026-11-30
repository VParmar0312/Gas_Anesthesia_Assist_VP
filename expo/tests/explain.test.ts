/** D-19: the explainer covers every minimum and matches the counting the app does. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { howCasesCount } from "../content/acgme/explain";
import { rules } from "../content/acgme/rules";

test("every ACGME minimum has at least one form entry that counts toward it, with its PR section", () => {
  const e = howCasesCount();
  assert.equal(e.length, rules.minimums.length);
  for (const x of e) {
    assert.ok(x.countedBy.length > 0, x.ruleId);
    assert.match(x.pr, /^4\.4\.[bc]\./);
  }
});

test("examples read the way the counting works", () => {
  const by = Object.fromEntries(howCasesCount().map((x) => [x.ruleId, x]));
  assert.deepEqual(by["cardiac-cpb"].countedBy, [
    "Procedure category: Cardiac with CPB",
  ]);
  assert.equal(by["cardiac-cpb"].nestedIn, "Cardiac surgery");
  assert.deepEqual(by.cesarean.countedBy, [
    "Procedure category: Cesarean section",
    "Procedure category: High-risk cesarean section",
  ]);
  assert.deepEqual(by.spinal.countedBy, [
    "Anesthesia: Spinal",
    "Anesthesia: Combined spinal-epidural",
  ]);
  assert.deepEqual(by["peds-under-3mo"].countedBy, ["Patient age <3 months"]);
  assert.deepEqual(by["pain-initial-evaluation"].countedBy, [
    "Pain entry: New patient evaluation",
  ]);
});
