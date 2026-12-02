/**
 * G-04: adult tracheal tube size and depth (/tool/adult-ett). Values from Barash 9e ch 28 and M&M 7e Table 19–5; the
 * v1 bronchospasm protocol's "23 cm (men) or 21 cm (women)" agrees with them.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { calculateTool, toolDefinitions } from "../content/tools";
import { crisisProtocols } from "../content/appstore/crisisProtocols.v1";

const run = (sex: string) =>
  Object.fromEntries(
    calculateTool(
      toolDefinitions.find((t) => t.id === "adult-ett")!,
      { sex },
      false,
    ).map((r) => [r.label, r.value]),
  );

test("depth and size by sex", () => {
  assert.equal(run("Male")["Depth at the teeth"], "About 23 cm");
  assert.equal(run("Female")["Depth at the teeth"], "About 21 cm");
  assert.match(run("Male")["Internal diameter"], /^7\.5–8 mm/);
  assert.match(run("Female")["Internal diameter"], /^7–7\.5 mm/);
  assert.throws(() => run(""));
});

test("agrees with the v1 bronchospasm step on depth", () => {
  const steps = JSON.stringify(crisisProtocols);
  assert.match(steps, /23 cm \(men\) or 21 cm \(women\)/);
});
