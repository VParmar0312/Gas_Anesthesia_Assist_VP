/**
 * M-12 (03 §5): the case-setup glance (content/setupGlance.ts) against hand labels written before the rule
 * (tests/fixtures/setup-glance-labels.json). The rule was written on `tune`; `heldout` and `heldout2` are scored and
 * never tuned on. The floors below are the first measured figures (run 145); a change may raise them, never lower them.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { caseSetups } from "../content/caseSetups";
import {
  glanceBloodLoss,
  glanceDuration,
  setupGlance,
  setupGlanceChips,
  SHOWN,
  type SetupGlance,
} from "../content/setupGlance";

type Label = { id: string } & Record<keyof SetupGlance, string | null>;
const fx = JSON.parse(
  fs.readFileSync(
    path.join(__dirname, "fixtures", "setup-glance-labels.json"),
    "utf8",
  ),
) as { tune: Label[]; heldout: Label[]; heldout2: Label[] };
const by = new Map(caseSetups.map((s) => [s.id, s]));
const fields: (keyof SetupGlance)[] = ["position", "duration", "bloodLoss"];

function score(set: Label[], f: keyof SetupGlance) {
  let shown = 0,
    right = 0,
    labelled = 0;
  for (const l of set) {
    const got = setupGlance(by.get(l.id)!)[f];
    const want = l[f];
    if (want) labelled++;
    if (got) {
      shown++;
      if (want && got.toLowerCase() === want.toLowerCase()) right++;
    }
  }
  return { shown, right, labelled };
}

// [right, shown, labelled] of the final rule. `heldout` was blind for the first rule only (position 21/22, duration
// 18/19, blood loss 19/19); its duration miss led to the own-text cut, after which it is no longer blind (duration
// 18/18, blood loss 19/20: blepharoplasty's own "under 5 mL" against a null label, left as labelled). `heldout2` was
// drawn, cleaned of every setup seen while writing the rule, labelled, then scored once with the final rule.
const FLOORS: Record<
  string,
  Record<keyof SetupGlance, [number, number, number]>
> = {
  tune: {
    position: [28, 28, 28],
    duration: [20, 20, 20],
    bloodLoss: [18, 18, 18],
  },
  heldout: {
    position: [21, 22, 25],
    duration: [18, 18, 19],
    bloodLoss: [19, 20, 21],
  },
  heldout2: {
    position: [14, 14, 14],
    duration: [13, 14, 14],
    bloodLoss: [14, 14, 14],
  },
};

test("M-12 glance: the sets are the labelled ones, disjoint", () => {
  assert.equal(fx.tune.length, 30);
  assert.equal(fx.heldout.length, 30);
  assert.equal(fx.heldout2.length, 18);
  const ids = [...fx.tune, ...fx.heldout, ...fx.heldout2].map((l) => l.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.ok(by.has(id), id);
});

for (const set of ["tune", "heldout", "heldout2"] as const)
  test(`M-12 glance: ${set} at or above its first measured figures`, () => {
    for (const f of fields) {
      const { shown, right, labelled } = score(fx[set], f);
      const [r0, s0, l0] = FLOORS[set][f];
      assert.equal(labelled, l0, `${set} ${f} labels changed`);
      assert.ok(right >= r0, `${set} ${f}: ${right} right, floor ${r0}`);
      assert.ok(
        shown - right <= s0 - r0,
        `${set} ${f}: ${shown - right} wrong, ceiling ${s0 - r0}`,
      );
    }
  });

test("M-12 glance: duration stays off the page (missed 95% precision on both held-out sets)", () => {
  assert.deepEqual([...SHOWN], ["position", "bloodLoss"]);
  for (const s of caseSetups)
    assert.ok(setupGlanceChips(s.id).every((c) => c.field !== "duration"));
  assert.deepEqual(setupGlanceChips("drug-1"), []);
});

test("M-12 glance: every chip is cut verbatim from the setup's own text", () => {
  let chips = 0;
  for (const s of caseSetups)
    for (const c of setupGlanceChips(s.id)) {
      chips++;
      if (c.value === "No") {
        assert.match(s.procedure, /\bno blood loss\b/i, s.id);
        continue;
      }
      const own = c.field === "position" ? s.positioning : s.procedure;
      assert.ok(own.includes(c.value), `${s.id}: ${c.value}`);
    }
  assert.ok(chips > 600, `${chips} chips`);
});

test("M-12 glance review: a decimal stays whole; split figures give nothing", () => {
  assert.equal(
    glanceBloodLoss("Open repair. 2–3 h; blood loss 1.5–2 L; ICU."),
    "1.5–2 L",
  );
  assert.equal(
    glanceDuration("Open repair. 2–3 h; blood loss 1.5–2 L; ICU."),
    "2–3 h",
  );
  assert.equal(
    glanceBloodLoss(
      "1–2 h; blood loss 100–300 mL (Salter), 200–600 mL (Steel).",
    ),
    undefined,
  );
  assert.equal(glanceDuration("Mandible 1–3 h; maxillary 1–6 h."), undefined);
  assert.equal(
    glanceDuration("1–6 h anterior, 3–6 h posterior; blood loss 1 L."),
    undefined,
  );
});
