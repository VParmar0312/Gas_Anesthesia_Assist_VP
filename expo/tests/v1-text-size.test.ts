import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

// Y-02b: v1 screens use at least 12 px text, as Gas 2.0 screens do; the one exception is the calculator tab row
// (11 px, Apple's minimum), where four tabs across leave no room on iPhone SE.
test("Y-02b: no text under 12 px on the v1 screens except the calculator tabs", () => {
  const dir = path.join(__dirname, "..", "app", "appstore");
  const files = ["airway.tsx", "references.tsx", "calculators.tsx", "pediatric.tsx", "crisis/[protocolId].tsx", "crisis/index.tsx"];
  const small: string[] = [];
  for (const f of files) {
    const src = fs.readFileSync(path.join(dir, f), "utf8");
    for (const m of src.matchAll(/^\s*(\w+)?:?.*fontSize: (\d+)/gm))
      if (Number(m[2]) < 12) small.push(`${f}: ${m[0].trim().slice(0, 60)}`);
  }
  assert.deepEqual(small.map((s) => s.split(":")[0] + ":" + s.split(":")[1].trim()), ["calculators.tsx:tabBtnText"]);
});
