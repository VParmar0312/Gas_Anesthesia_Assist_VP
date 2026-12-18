import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { source } from "./helpers/source";
import { checklistsForLabel } from "../content/boardChecklists";
import { checklistFor } from "../content/caseChecklists";
import { caseRoomChecklist } from "../content/caseRoom";
import {
  addRoomChecklist,
  isGasCases,
  startFromText,
  toggleCaseItem,
} from "../content/caseWorkspace";
import { caseView } from "../features/case/caseView";

const now = new Date("2026-12-10T12:00:00Z");
const profile = { acgme: true };
const start = startFromText(
  "Lap chole",
  "2026-12-10",
  { yearInProgram: 1, site: "Main OR" },
  [],
  "case-1",
  now,
  checklistFor,
  (id) => id,
  (l) => checklistsForLabel(l).map((k) => k.setupId),
)!.case;
const c = addRoomChecklist(start, caseRoomChecklist(start), now).case;
test("S-004: depth and stage leave every case item and open question intact", () => {
  const before = JSON.stringify(c);
  const prep = caseView(c, { stage: "prep", profile });
  const focus = caseView(c, { stage: "prep", depth: "focused", profile });
  const min = caseView(c, { stage: "prep", depth: "minimal", profile });
  const counts = [prep, focus, min].map(
    (v) => v.groups.flatMap((g) => g.items).length,
  );
  console.log("Lap chole items at each depth", counts);
  assert.ok(counts[0] > counts[1] && counts[1] > counts[2]);
  assert.equal(counts[0], c.checklist.length);
  assert.equal(prep.action, "Start case");
  assert.ok(prep.tools.row.length <= 4);
  assert.ok(prep.owedLine);
  assert.ok(!prep.header.includes(c.draft.ageBand));
  assert.ok(!prep.header.some((x) => x.startsWith("ASA ")));
  assert.equal(
    caseView(c, { stage: "log", profile: { acgme: false } }).owedLine,
    "",
  );
  assert.equal(JSON.stringify(c), before);
});
test("S-004: in-room actions keep stored indices, section progress and provenance", () => {
  const checked = toggleCaseItem(c, 0, now);
  const v = caseView(checked, { stage: "room", profile });
  const items = v.groups.flatMap((g) => g.items);
  assert.equal(v.action, "Case done · log it");
  assert.equal(v.progress.done, 1);
  assert.equal(items.length, c.checklist.length - 1);
  assert.ok(
    items.every(
      (i) => i.provenance && i.k !== 0 && c.checklist[i.k].text === i.text,
    ),
  );
  assert.equal(
    caseView(checked, { stage: "prep", profile }).groups.flatMap((g) => g.items)
      .length,
    c.checklist.length,
  );
});
test("S-004: old cases still load, malformed placement or tool metadata is rejected", () => {
  const withItem = (p: object) =>
    isGasCases([{ ...c, checklist: [{ ...c.checklist[0], ...p }] }]);
  assert.ok(isGasCases([c]));
  assert.ok(
    withItem({
      section: "room",
      kind: "do",
      tier: "specific",
      tools: ["body"],
      sourceIds: [],
    }),
  );
  for (const p of [
    { kind: 1 },
    { section: "new" },
    { tier: false },
    { tools: [1] },
    { tools: ["a", "b", "c"] },
    { evidence: [] },
    { sourceIds: "x" },
  ])
    assert.equal(withItem(p), false);
});
test("S-004: section labels speak progress, no section height animation, reduced motion shows content immediately", () => {
  const src = readFileSync("components/flow/ChecklistSection.tsx", "utf8");
  assert.match(
    src,
    /accessibilityLabel=\{sectionLabel\(title, done, total, know\)\}/,
  );
  assert.match(src, /accessibilityState=\{\{ expanded: open \}\}/);
  assert.doesNotMatch(src, /LayoutAnimation|Animated\.|height:/);
  assert.match(src, /<Appear/);
  assert.match(
    source("kit"),
    /if \(reduced\) \{\s*opacity\.setValue\(1\)/,
  );
});
