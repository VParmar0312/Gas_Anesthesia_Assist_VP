import { test } from "node:test";
import assert from "node:assert/strict";
import { blendedOxygen, firePrevention, fireRisk } from "../utils/fireRisk";
import { toolDefinitions } from "../content/tools";
import { catalog } from "../content/catalog";
import { searchEntries } from "../services/search";

const all = (v: string) => ({
  aboveXiphoid: v,
  alcoholPrep: v,
  openOxidizer: v,
  ignition: v,
});

test("J-K32: Table 5-5 score, high risk at 3 or more", () => {
  assert.deepEqual(fireRisk(all("No")), { score: 0, high: false });
  assert.deepEqual(fireRisk(all("Yes")), { score: 4, high: true });
  assert.deepEqual(
    fireRisk({ ...all("Yes"), alcoholPrep: "No" }),
    { score: 3, high: true },
  );
  assert.deepEqual(
    fireRisk({ ...all("No"), aboveXiphoid: "Yes", ignition: "Yes" }),
    { score: 2, high: false },
  );
  assert.equal(fireRisk({ ...all("Yes"), ignition: undefined }), null);
});

test("J-K32: delivered oxygen matches Barash 9e Table 5-6 and the worked examples", () => {
  // Table 5-6 prints whole percents (oxygen 1 : air N); its rounding is not uniform, so within 1 of the arithmetic.
  const table: [number, number][] = [
    [1, 60], [2, 47], [3, 40], [4, 36], [5, 34], [6, 32], [7, 30], [8, 29],
    [9, 28], [10, 28], [11, 27], [12, 27], [13, 26], [14, 26], [15, 26],
  ];
  for (const [air, pct] of table)
    assert.ok(Math.abs(blendedOxygen(1, air) - pct) < 1, `1:${air}`);
  // Text: 200 mL/min O2 with 1.8 L/min air gives 29%; 0.5 with 3.5 gives 30%; 0.25 with 3.5 gives 26%.
  assert.equal(Math.round(blendedOxygen(0.2, 1.8)), 29);
  assert.equal(Math.floor(blendedOxygen(0.5, 3.5)), 30);
  assert.equal(Math.round(blendedOxygen(0.25, 3.5)), 26);
  assert.equal(blendedOxygen(2, 0), 100);
  assert.throws(() => blendedOxygen(0, 0));
});

test("J-K32: prevention steps follow the answers", () => {
  const low = firePrevention(all("No"), false);
  assert.equal(low.length, 0);
  const high = firePrevention(all("Yes"), true);
  assert.ok(high.some((s) => /at least 3 minutes/.test(s)));
  assert.ok(high.some((s) => /30% or less/.test(s)));
  assert.ok(high.some((s) => /secure the airway/.test(s)));
  assert.ok(high.some((s) => /moist sponges/.test(s)));
});

test("J-K32: the tool shows score, delivered oxygen and steps; findable", () => {
  const tool = toolDefinitions.find((t) => t.id === "fire-risk")!;
  const out = tool.calculate({ ...all("Yes"), o2: "0.5", air: "3.5" });
  const get = (l: string) => out.find((r) => r.label === l)?.value;
  assert.equal(get("Score"), "4 of 4");
  assert.equal(get("Fire risk"), "High (3 or more)");
  assert.equal(get("Delivered oxygen"), "30.9%: above 30%");
  assert.equal(
    tool.calculate({ ...all("No"), o2: "0.25", air: "3.5" }).find(
      (r) => r.label === "Delivered oxygen",
    )?.value,
    "26.3%",
  );
  assert.throws(() => tool.calculate({ aboveXiphoid: "Yes" }));
  for (const q of ["fire risk", "OR fire"])
    assert.ok(
      searchEntries(catalog, q, "all")
        .slice(0, 3)
        .some((e) => e.id === "fire-risk"),
      q,
    );
});
