// S-052 (owner, run 137): every item on the case to-do can be edited, deleted and restored. Synthetic cases only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  addPersonalItem,
  editCaseItem,
  isGasCases,
  newCase,
  removeCaseItem,
  restoreCaseItem,
  toggleCaseItem,
  type CaseItem,
  type GasCase,
} from "../content/caseWorkspace";
import { draftFromTemplate } from "../content/acgme/quickLog";
import { answeredStarters as starterTemplates } from "./fixtures/starters";
import { provenanceOf } from "../components/flow/model";
import { itemBasis } from "../content/caseBasis";

const now = new Date("2027-01-10T12:00:00Z");
const draft = draftFromTemplate(
  starterTemplates.find((t) => t.id === "gi-mac")!,
  {
    today: "2027-01-10",
    yearInProgram: 2,
    site: "Synthetic General",
    attending: "Dr Test",
  },
);
const item = (text: string, extra: Partial<CaseItem> = {}): CaseItem => ({
  text,
  done: false,
  from: "setup",
  phase: "Before",
  source: "synthetic-setup",
  ...extra,
});
const base = (): GasCase => ({
  ...newCase("case-e", draft, "name", "synthetic", now),
  checklist: [
    item("Check suction"),
    item("Bite block ready", { done: true }),
    item("Suggested thing", { suggested: true }),
  ],
});

test("S-052: a ticked library item can be rewritten; it stays ticked and is shown as the resident's words", () => {
  const r = editCaseItem(
    base(),
    1,
    "Bite block and spare in the room",
    [],
    now,
  );
  assert.ok(r.changed);
  const it = r.case.checklist[1];
  assert.equal(it.text, "Bite block and spare in the room");
  assert.equal(it.done, true);
  assert.equal(it.edited, true);
  assert.equal(it.from, "setup");
  assert.equal(provenanceOf(it), "you");
  assert.match(itemBasis(r.case, it), /^Edited by you · first from /);
  assert.ok(isGasCases([r.case]));
});

test("S-052: an edit is de-identified on the phone before it is kept (D-07)", () => {
  const r = editCaseItem(base(), 0, "Check suction for MRN 12345678", [], now);
  assert.ok(r.removed.length > 0);
  assert.doesNotMatch(r.case.checklist[0].text, /12345678/);
});

test("S-052: an empty, unchanged or duplicate text, or a suggestion not yet accepted, changes nothing", () => {
  const c = base();
  for (const [i, t] of [
    [0, "   "],
    [0, "Check suction"],
    [0, "bite block ready"],
    [2, "Edited suggestion"],
  ] as const)
    assert.equal(editCaseItem(c, i, t, [], now).changed, false, `${i} ${t}`);
});

test("S-052: any item, ticked or from a setup, can be deleted, and Undo puts it back where it was", () => {
  const c = toggleCaseItem(base(), 0, now);
  const gone = removeCaseItem(c, 0, now);
  assert.equal(gone.checklist.length, 2);
  const back = restoreCaseItem(gone, c.checklist[0], 0, now);
  assert.deepEqual(back.checklist, c.checklist);
  // Undo never makes a duplicate if the same text was added again meanwhile.
  const again = addPersonalItem(gone, "Check suction", [], now).case;
  assert.equal(restoreCaseItem(again, c.checklist[0], 0, now), again);
});

test("S-052: every edit and delete is reachable by a tap; holding is only a shortcut (B-10)", () => {
  const src = readFileSync(
    join(__dirname, "..", "features", "CaseSections.tsx"),
    "utf8",
  );
  // C2.7 (T-C2.7, S-126 item 1), table procedure: was `"Edit list"`. The section's button is drawn as Edit, which pays for
  // the first section's live count; its spoken name keeps "Edit list: <section>" (the next test).
  assert.match(src, /title=\{editingList === g\.section \? "Done editing" : "Edit"\}/);
  assert.match(src, /title="Edit"/);
  assert.match(src, /title="Delete"/);
  assert.match(src, /title="Undo delete"/);
  assert.match(src, /onLongPress=\{/);
  const item = readFileSync(
    join(__dirname, "..", "components", "flow", "TodoItem.tsx"),
    "utf8",
  );
  assert.match(item, /onLongPress=\{onLongPress\}/);
});

test("S-052 fix: the Edit list button's spoken name starts with its visible words (WCAG 2.5.3)", () => {
  const src = readFileSync(join(__dirname, "..", "features", "CaseSections.tsx"), "utf8");
  assert.match(src, /`Edit list: \$\{g\.title\}`/);
  assert.match(src, /`Done editing: \$\{g\.title\}`/);
  assert.doesNotMatch(src, /Edit or delete items in/);
});
