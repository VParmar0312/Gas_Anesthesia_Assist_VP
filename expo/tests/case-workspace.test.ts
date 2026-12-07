/** W-02: the case record (synthetic data only). */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addChecklist,
  deriveStatus,
  fromPlanned,
  isGasCases,
  migratePlanned,
  newCase,
  owed,
  removeSource,
  startFromText,
  toggleCaseItem,
} from "../content/caseWorkspace";
import { planFromLines, parseBoard } from "../content/acgme/board";
import { checklistFor } from "../content/caseChecklists";
import { checklistsForLabel } from "../content/boardChecklists";

const now = new Date("2026-12-07T18:00:00Z");
const planned = planFromLines(
  parseBoard(
    "0730 Lap chole 45 yo F GA\n0930 Repeat C-section 32 yo F spinal",
    [],
  ),
  "2026-12-08",
  {
    yearInProgram: 1,
    site: "Main OR",
  },
);

test("board cases migrate once, keeping the draft and its random caseId", () => {
  const first = migratePlanned(planned, [], now);
  assert.equal(first.length, 2);
  assert.equal(first[0].draft.caseId, planned[0].draft.caseId);
  assert.equal(first[0].status, "planned");
  assert.equal(first[0].history[0].input, "board");
  assert.deepEqual(
    migratePlanned(planned, first, now),
    [],
    "a second run adds nothing",
  );
  assert.ok(isGasCases(first));
});

test("adding a setup checklist merges without duplicates and records what it added", () => {
  let c = fromPlanned(planned[1], now);
  const list = checklistFor("setup-cesarean")!;
  const r = addChecklist(c, list, "Cesarean section", now);
  assert.equal(r.added, 30);
  c = r.case;
  assert.deepEqual(c.setupIds, ["setup-cesarean"]);
  assert.match(c.history.at(-1)!.added, /\+30 items from Cesarean section/);
  assert.equal(
    addChecklist(c, list, "Cesarean section", now).added,
    0,
    "no duplicates",
  );
  assert.equal(deriveStatus(c), "prepared");
});

test("undo removes an input's unticked items but keeps what the resident ticked", () => {
  let c = addChecklist(
    fromPlanned(planned[0], now),
    checklistFor("setup-lap-chole")!,
    "Lap chole",
    now,
  ).case;
  c = toggleCaseItem(c, 2, now);
  const ticked = c.checklist[2].text;
  c = removeSource(c, "setup-lap-chole", now);
  assert.deepEqual(
    c.checklist.map((i) => i.text),
    [ticked],
  );
  assert.deepEqual(c.setupIds, []);
});

test("status follows the record: planned, prepared, done with owed fields, ready, filed", () => {
  let c = newCase("case-x", planned[0].draft, "name", "from a case name", now);
  assert.equal(deriveStatus(c), "planned");
  c = { ...c, loggedAt: now.toISOString() };
  assert.ok(
    owed(c).length > 0,
    "board drafts owe fields (attending, at least)",
  );
  assert.equal(deriveStatus(c), "done");
  c = {
    ...c,
    draft: {
      ...c.draft,
      attending: "Dr. Example",
      site: "Main OR",
    } as typeof c.draft,
    filedAt: now.toISOString(),
  };
  assert.equal(deriveStatus(c), "filed");
});

test("the validator rejects damaged records", () => {
  const c = fromPlanned(planned[0], now);
  assert.ok(!isGasCases([{ ...c, status: "lost" }]));
  assert.ok(
    !isGasCases([
      {
        ...c,
        checklist: [{ text: "x", done: "no", phase: "p", from: "setup" }],
      },
    ]),
  );
});

test("W-03: a case name, a board line or an attending starts a case with its checklists; identifiers are dropped", () => {
  const deps = [
    (id: string) => checklistFor(id),
    (id: string) => id.replace("setup-", ""),
    (label: string) => checklistsForLabel(label).map((k) => k.setupId),
  ] as const;
  const d = { yearInProgram: 1 as const, site: "Main OR" };
  const a = startFromText(
    "Repeat C-section",
    "2026-12-08",
    d,
    [],
    "case-1",
    now,
    ...deps,
  )!;
  assert.deepEqual(a.case.setupIds, ["setup-cesarean"]);
  assert.equal(a.case.checklist.length, 30);
  assert.equal(a.case.status, "prepared");
  const b = startFromText(
    "0730 Jane Doe 67 yo F TKA spinal Okafor",
    "2026-12-08",
    d,
    ["Okafor"],
    "case-2",
    now,
    ...deps,
  )!;
  assert.equal(b.case.draft.attending, "Okafor");
  assert.equal(b.case.history[0].input, "attending");
  assert.ok(b.removed >= 1);
  assert.ok(!JSON.stringify(b.case).includes("Jane"));
  assert.ok(b.case.setupIds.includes("setup-total-knee-arthroplasty"));
  assert.equal(
    startFromText("   ", "2026-12-08", d, [], "case-3", now, ...deps),
    null,
  );
});
