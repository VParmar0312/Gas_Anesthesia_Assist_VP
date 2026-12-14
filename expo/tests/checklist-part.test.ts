// S-054: copy a procedure checklist in part (the items ticked on the setup page) to my checklists.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { curatedChecklists } from "../content/caseChecklists";
import { fromCaseChecklist, partOfCaseChecklist } from "../content/myChecklists";

const now = new Date("2027-01-10T12:00:00Z");
const c = curatedChecklists[0];

test("S-054: only the ticked items are kept, in order, with their text and sources unchanged", () => {
  const [p0, p1] = c.phases;
  const keys = [`${p0.phase}|0`, `${p1.phase}|${p1.items.length - 1}`, `${p0.phase}|1`];
  const part = partOfCaseChecklist(c, keys);
  assert.equal(part.setupId, c.setupId);
  assert.deepEqual(part.phases.map((p) => p.phase), [p0.phase, p1.phase]);
  assert.deepEqual(part.phases[0].items, [p0.items[0], p0.items[1]]);
  assert.deepEqual(part.phases[1].items, [p1.items[p1.items.length - 1]]);
  const mine = fromCaseChecklist(part, "Cesarean section (part)", "my-part", now);
  assert.equal(mine.phases.reduce((n, p) => n + p.items.length, 0), 3);
  assert.ok(mine.phases.every((p) => p.items.every((i) => !i.done)));
  assert.equal(mine.from, c.setupId);
});

test("S-054: phases with nothing ticked are dropped; no keys gives an empty list", () => {
  assert.equal(partOfCaseChecklist(c, []).phases.length, 0);
  assert.equal(partOfCaseChecklist(c, ["no such|0"]).phases.length, 0);
});

test("S-054: the setup page offers the partial copy only while some, not all, items are ticked", () => {
  const view = readFileSync(join(__dirname, "..", "features", "CaseChecklist.tsx"), "utf8").replace(/\s+/g, " ");
  assert.match(view, /done\.length > 0 && done\.length < total \?/);
  assert.match(view, /title=\{`Copy the \$\{done\.length\} ticked to my checklists`\}/);
  assert.match(view, /partOfCaseChecklist\(list, done\)/);
});
