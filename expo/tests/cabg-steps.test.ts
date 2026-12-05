import { test } from "node:test";
import assert from "node:assert/strict";
import { cabgPhases, cabgStepsEntry } from "../content/cabgSteps";
import { catalog } from "../content/catalog";
import { caseSetups } from "../content/caseSetups";

const all = cabgPhases.flatMap((p) => p.steps.map(([t]) => t)).join("\n");

test("M-04 covers room setup through ICU handoff in order", () => {
  assert.deepEqual(
    cabgPhases.map((p) => p.title.replace(/^\d+\. /, "")),
    [
      "Room before the patient arrives",
      "Holding area and lines",
      "Induction",
      "Incision to bypass",
      "Heparin and cannulation",
      "On bypass",
      "Rewarming, de-airing, cross-clamp off",
      "Ready to separate (checklist)",
      "Weaning from bypass",
      "After bypass",
      "Transport and ICU handoff",
    ],
  );
  assert.ok(catalog.some((e) => e.id === "cabg-step-by-step"));
  for (const id of ["setup-cabg", "setup-cpb"])
    assert.ok(
      caseSetups
        .find((s) => s.id === id)!
        .related.includes("cabg-step-by-step"),
      id,
    );
});

test("M-04 key numbers from M&M 7e ch 22 and Barash 9e ch 39, both shown where they differ", () => {
  assert.match(all, /300–400 units\/kg \(M&M\) or 400 units\/kg \(Barash\)/);
  assert.match(all, /longer than 400–480 s/);
  assert.match(all, /65–80 mm Hg \(M&M\) or 50–80 mm Hg \(Barash/);
  assert.match(all, /no more than 2 °C above core/);
  assert.match(
    all,
    /no more than 4–6 °C, blood no warmer than 37 °C, no faster than 0\.5 °C\/min/,
  );
  assert.match(
    all,
    /1–1\.3 mg per 100 units of heparin or a fixed 3–4 mg\/kg \(M&M\); 1 mg per 100 units after a 10 mg test dose \(Barash\)/,
  );
  assert.match(
    all,
    /ionized calcium 1\.09–1\.3 mmol\/L, K⁺ 4–5\.5 mEq\/L, pH > 7\.3/,
  );
  assert.match(all, /250–300 mL\/h \(10 mL\/kg\/h\)/);
  // Barash's post-bypass infusion list is not copied (epinephrine "0.1 to 1" µg/kg/min looks misprinted; TF item 106).
  assert.doesNotMatch(all, /epinephrine \(?0\.1 to 1/i);
  assert.doesNotMatch(all, /0\.1–1 (µ|mc)g\/kg\/min/);
});

test("M-04 entry cites both books and Jaffe", () => {
  assert.deepEqual(cabgStepsEntry.sources, [
    "mm7-ch22",
    "barash9-ch39",
    "jaffe6-6.1",
  ]);
  assert.equal(cabgStepsEntry.quick.length, 11);
});

test("M-04 a line that names its book is not tagged twice", () => {
  const body = cabgStepsEntry.quick.map((q) => q.body).join("\n");
  assert.doesNotMatch(body, /^• M&M:.*\(M&M\)$/m);
  assert.doesNotMatch(body, /^• Barash A–H:.*\(Barash\)$/m);
  assert.match(body, /\(Barash\)$/m);
});
