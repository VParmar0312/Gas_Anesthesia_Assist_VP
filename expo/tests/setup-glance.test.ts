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
) as {
  tune: Label[];
  heldout: Label[];
  heldout2: Label[];
  heldout3: Label[];
  heldout4: Label[];
};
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

// [right, shown, labelled] of the current rules. Position was relabelled under D-90 (owner, run 145) before its rule
// changed; tune and held-out 1-3 were all seen by then, so held-out 4 (position only) is its blind set, scored once.
// Duration and blood loss: held-out 3 was blind for them (16/17, 14/15); held-out 1 lost blindness after its first
// score (duration 18/19, blood loss 19/19 then).
const FLOORS: Record<
  string,
  Partial<Record<keyof SetupGlance, [number, number, number]>>
> = {
  tune: {
    position: [21, 21, 21],
    duration: [20, 20, 20],
    bloodLoss: [18, 18, 18],
  },
  heldout: {
    position: [17, 17, 17],
    duration: [18, 18, 19],
    bloodLoss: [19, 20, 21],
  },
  heldout2: {
    position: [12, 12, 12],
    duration: [14, 14, 14],
    bloodLoss: [14, 14, 14],
  },
  heldout3: {
    position: [14, 14, 14],
    duration: [16, 17, 17],
    bloodLoss: [14, 15, 17],
  },
  heldout4: { position: [23, 23, 27] },
};

test("M-12 glance: the sets are the labelled ones, disjoint", () => {
  assert.equal(fx.tune.length, 30);
  assert.equal(fx.heldout.length, 30);
  assert.equal(fx.heldout2.length, 18);
  assert.equal(fx.heldout3.length, 25);
  assert.equal(fx.heldout4.length, 40);
  const ids = [
    ...fx.tune,
    ...fx.heldout,
    ...fx.heldout2,
    ...fx.heldout3,
    ...fx.heldout4,
  ].map((l) => l.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.ok(by.has(id), id);
});

for (const set of [
  "tune",
  "heldout",
  "heldout2",
  "heldout3",
  "heldout4",
] as const)
  test(`M-12 glance: ${set} at or above its first measured figures`, () => {
    for (const f of fields) {
      const floor = FLOORS[set][f];
      if (!floor) continue; // held-out 4 labels position only
      const { shown, right, labelled } = score(fx[set], f);
      const [r0, s0, l0] = floor;
      assert.equal(labelled, l0, `${set} ${f} labels changed`);
      assert.ok(right >= r0, `${set} ${f}: ${right} right, floor ${r0}`);
      assert.ok(
        shown - right <= s0 - r0,
        `${set} ${f}: ${shown - right} wrong, ceiling ${s0 - r0}`,
      );
    }
  });

test("M-12 glance: only position is shown (D-90; met 95% on its blind set); never on a page that is not a setup", () => {
  assert.deepEqual([...SHOWN], ["position"]);
  let shown = 0;
  for (const s of caseSetups) {
    const chips = setupGlanceChips(s.id);
    assert.ok(
      chips.every((c) => c.field === "position"),
      s.id,
    );
    shown += chips.length;
  }
  assert.ok(shown > 250, `${shown} position chips`);
  assert.deepEqual(setupGlanceChips("drug-1"), []);
});

test("M-12 glance, D-90: no position when another approach, stage or side uses another one", () => {
  const pos = (positioning: string) =>
    setupGlance({ positioning, procedure: "" } as never).position;
  assert.equal(pos("Supine; pad pressure points."), "Supine");
  assert.equal(pos("Supine for most work (lateral for calcaneus)."), undefined);
  assert.equal(pos("Supine or lithotomy, Trendelenburg."), undefined);
  assert.equal(
    pos("Right lateral decubitus (left lateral for a right-sided ductus)."),
    undefined,
  );
  assert.equal(
    pos("Supine for the repair. For a spinal, sitting or lateral decubitus."),
    "Supine",
  );
  assert.equal(
    pos("Supine low lithotomy, then reverse Trendelenburg."),
    "Supine low lithotomy",
  );
  assert.equal(
    pos("Dorsal lithotomy: pad the lateral knee (peroneal nerve)."),
    "Dorsal lithotomy",
  );
});

test("M-12 glance: every extracted value is cut verbatim from the setup's own text", () => {
  let values = 0;
  for (const s of caseSetups) {
    const g = setupGlance(s);
    if (g.position) {
      values++;
      assert.ok(s.positioning.includes(g.position), `${s.id}: ${g.position}`);
    }
    if (g.duration) {
      values++;
      assert.ok(s.procedure.includes(g.duration), `${s.id}: ${g.duration}`);
    }
    if (g.bloodLoss) {
      values++;
      if (g.bloodLoss === "none")
        assert.match(s.procedure, /\bno blood loss\b/i, s.id);
      else
        assert.ok(s.procedure.includes(g.bloodLoss), `${s.id}: ${g.bloodLoss}`);
    }
  }
  // D-90 drops the position of about 100 multi-approach setups (379 -> 277), so 887 values from 989 (379 + 301 + 309); every one is
  // still checked verbatim above.
  assert.ok(values > 850, `${values} values`);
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
