/**
 * G-19: QTc (utils/qtc.ts; /tool/qtc). Formulae from Vandenberk et al., J Am Heart Assoc 2016. Expected values
 * hand-computed beside each case.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { qtc } from "../utils/qtc";
import { calculateTool, toolDefinitions } from "../content/tools";

const r0 = (x: number) => Math.round(x);

test("at 60 bpm (RR 1 s) every formula returns QT; Rautaharju adds 6 ms for men", () => {
  const m = qtc(400, 60, "Male");
  assert.deepEqual(
    [m.bazett, m.fridericia, m.framingham, m.hodges].map(r0),
    [400, 400, 400, 400],
  );
  assert.equal(r0(m.rautaharju), 406);
  assert.equal(r0(qtc(400, 60, "Female").rautaharju), 400);
});

test("QT 400 ms at 90 bpm (RR 0.667 s)", () => {
  // Bazett 400/√0.6667 = 489.9; Fridericia 400/0.6667^(1/3) = 457.9; Framingham 400 + 154 × 0.3333 = 451.3;
  // Hodges 400 + 1.75 × 30 = 452.5; Rautaharju (female) 400 + 185 × 0.3333 = 461.7
  const f = qtc(400, 90, "Female");
  assert.equal(r0(f.bazett), 490);
  assert.equal(r0(f.fridericia), 458);
  assert.equal(r0(f.framingham), 451);
  assert.equal(Math.round(f.hodges * 10) / 10, 452.5);
  assert.equal(r0(f.rautaharju), 462);
  assert.equal(f.limit, 470);
});

test("Bazett overcorrects above 60 bpm and undercorrects below it, relative to Fridericia", () => {
  const fast = qtc(380, 100, "Male");
  assert.ok(fast.bazett > fast.fridericia);
  const slow = qtc(440, 45, "Male");
  assert.ok(slow.bazett < slow.fridericia);
});

test("tool: limits by sex and the above / at-or-below wording", () => {
  const out = Object.fromEntries(
    calculateTool(
      toolDefinitions.find((t) => t.id === "qtc")!,
      { qt: "400", hr: "90", sex: "Male" },
      false,
    ).map((r) => [r.label, r.value]),
  );
  assert.equal(out.Bazett, "490 ms (above 450)");
  assert.equal(out.Fridericia, "458 ms (above 450)");
  assert.equal(out["RR interval"], "667 ms");
  assert.throws(() =>
    calculateTool(
      toolDefinitions.find((t) => t.id === "qtc")!,
      { qt: "400", hr: "90" },
      false,
    ),
  );
});
