/** G-26: STOP-Bang (Chung et al., Chest 2016). Unanswered never counts as no. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { stopBang } from "../utils/calculations";
import { calculateTool, toolDefinitions } from "../content/tools";

const Y = true,
  N = false;

test("score bands: 0–2 low, 3–4 intermediate, 5–8 high", () => {
  assert.equal(stopBang([Y, Y, N, N, N, N, N, N])?.risk, "Low screening risk");
  assert.equal(
    stopBang([N, N, Y, N, N, Y, N, N].map((x, i) => (i === 0 ? Y : x)))?.risk,
    "Intermediate screening risk",
  );
  assert.equal(stopBang([Y, Y, Y, Y, Y, N, N, N])?.risk, "High screening risk");
});

test("STOP ≥ 2 with BMI > 35, neck > 40 cm or male sex is high even at a score of 3", () => {
  assert.deepEqual(stopBang([Y, Y, N, N, Y, N, N, N]), {
    score: 3,
    risk: "High screening risk",
  });
  assert.deepEqual(stopBang([Y, N, N, N, Y, Y, N, N]), {
    score: 3,
    risk: "Intermediate screening risk",
  });
});

test("the tool refuses to score while any question is unanswered", () => {
  const tool = toolDefinitions.find((t) => t.id === "stop-bang")!;
  const all = Object.fromEntries(tool.choices!.map((c) => [c.id, "No"]));
  assert.deepEqual(calculateTool(tool, all, false)[0], {
    label: "Score",
    value: "0 of 8",
  });
  const missing = { ...all };
  delete missing.neck;
  assert.throws(() => calculateTool(tool, missing, false));
});
