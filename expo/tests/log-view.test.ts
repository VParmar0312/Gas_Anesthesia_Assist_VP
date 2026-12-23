// S-007, F02: the count line after saving (packet 007). Synthetic cases only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { countLine, countMoves, moveLine, newEntries } from "../features/log/logView";
import { withCount } from "../features/log/useCountLine";
import { draftFromTemplate } from "../content/acgme/quickLog";
import { answeredStarters as starterTemplates } from "./fixtures/starters";
import type { AcgmeCase } from "../content/acgme/caseModel";

const ctx = {
  today: "2027-01-10",
  yearInProgram: 2,
  // D-88: Progress counts finished cases only, so these saves carry a site and an attending (synthetic).
  site: "Main OR",
  attending: "Attending A",
} as Parameters<typeof draftFromTemplate>[1];
let n = 0;
const make = (id: string, patch: Partial<AcgmeCase> = {}): AcgmeCase =>
  ({
    ...draftFromTemplate(
      starterTemplates.find((t) => t.id === id)!,
      ctx,
      () => (++n % 97) / 97,
    ),
    ...patch,
  }) as AcgmeCase;

test("S-007 F02: a labor epidural moves the epidural count by one and names the minimum", () => {
  const before = [
    make("labor-epidural"),
    make("labor-epidural"),
    make("gi-mac"),
  ];
  const saved = make("labor-epidural");
  const moves = countMoves([], [...before, saved], [saved], {});
  const epi = moves.find((m) => /epidural/i.test(m.title));
  assert.ok(epi, JSON.stringify(moves));
  assert.equal(epi.to - epi.from, 1);
  assert.equal(epi.from, 2);
  assert.ok(epi.of > 0);
  assert.equal(epi.toConfirm, false);
  assert.match(moveLine(epi), /^Epidural.* 2 → 3 of \d+$/);
});

test("S-007 F02: a combined spinal-epidural moves both counts and marks them to confirm (D-02a)", () => {
  const saved = make("labor-epidural", {
    anesthesia: ["Combined spinal-epidural"],
  } as Partial<AcgmeCase>);
  const moves = countMoves([], [saved], [saved], {});
  const marked = moves.filter((m) => m.toConfirm).map((m) => m.title);
  assert.equal(marked.length, 2, JSON.stringify(moves));
  assert.match(
    moveLine(moves.find((m) => m.toConfirm)!),
    /\(CSE: to confirm\)$/,
  );
});

test("S-007 F02: a tally batch of three moves by three, and the resident's own target is the 'of' number (D-18)", () => {
  const batch = [make("peds-ga"), make("peds-ga"), make("peds-ga")];
  const [plain] = countMoves([], batch, batch, {});
  assert.equal(moveLine(plain), "Children under 12 years 0 → 3 of 100");
  const [mine] = countMoves([], batch, batch, { "peds-under-12y": 150 });
  assert.equal(moveLine(mine), "Children under 12 years 0 → 3 of 150");
});

test("S-007 F02: each starter template moves exactly the minimums it counts toward, one at a time", () => {
  const expected: Record<string, string[]> = {
    "labor-epidural": ["Vaginal deliveries", "Epidural anesthesia"],
    "cesarean-spinal": ["Cesarean deliveries", "Spinal anesthesia"],
    "peds-ga": ["Children under 12 years"],
    "cardiac-cpb": ["Cardiac surgery", "Cardiopulmonary bypass"],
    "ga-block": ["Peripheral nerve blocks"],
    // A GI case under MAC counts toward no ACGME minimum, so the toast has no count line for it.
    "gi-mac": [],
    "pain-new": ["Initial pain evaluations"],
  };
  const log: AcgmeCase[] = [];
  for (const [id, titles] of Object.entries(expected)) {
    const c = make(id);
    log.push(c);
    const moves = countMoves([], log, [c], {});
    assert.deepEqual(
      moves.map((m) => m.title),
      titles,
      id,
    );
    for (const m of moves)
      assert.equal(m.to, m.from + 1, `${id}: ${moveLine(m)}`);
  }
});

test("S-007 F02: an unchanged log moves nothing", () => {
  const c = make("gi-mac");
  assert.deepEqual(countMoves([], [c], [], {}), []);
});

test("D-88: a save still owing a site or an attending moves no count", () => {
  const c = make("labor-epidural", { site: "" } as Partial<AcgmeCase>);
  assert.deepEqual(countMoves([], [c], [c], {}), []);
});

test("S-007 F02: the count line other log paths use names what a save added, and nothing for a re-save", () => {
  const before = [make("labor-epidural"), make("labor-epidural")];
  const added = make("labor-epidural");
  const after = [...before, added];
  assert.deepEqual(newEntries(before, after).map((c) => c.caseId), [added.caseId]);
  const line = countLine([], before, after, {});
  assert.match(line ?? "", /^In your Gas log: /);
  assert.match(line ?? "", /Epidural anesthesia 2 → 3 of \d+/);
  // Re-saving an entry already in the log (a case finished later) moved its count earlier: no line now.
  assert.equal(countLine([], after, after, {}), null);
  // A case still owing its site does not count yet (D-88), so no line.
  const owing = make("labor-epidural", { site: "" } as Partial<AcgmeCase>);
  assert.equal(countLine([], before, [...before, owing], {}), null);
  assert.equal(withCount("Logged 1.", null), "Logged 1.");
  assert.equal(withCount("Logged 1.", line), `Logged 1. ${line}.`);
});
