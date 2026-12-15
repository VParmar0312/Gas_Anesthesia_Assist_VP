/** D-83 quality pass on "Checklists you own" (S-046, S-047). Synthetic data only; no patient identifiers. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  isMyChecklists,
  MAX_ITEMS,
  newChecklist,
  parseChecklistText,
  progressText,
  removeItem,
  removePhase,
  renamePhase,
  resetTicks,
  skippedText,
  toggleItem,
  undoEdit,
  withUndo,
} from "../content/myChecklists";

const now = new Date("2026-12-15T12:00:00Z");
const later = new Date("2026-12-15T12:00:05Z");
const evenLater = new Date("2026-12-15T12:00:09Z");
const base = () =>
  newChecklist(
    "Synthetic list",
    "Before:\nSuction on\nWarmer on\nInduction:\nVL ready",
    "my-q",
    now,
  ).list;
const read = (f: string) => readFileSync(join(__dirname, "..", f), "utf8");

test("renamePhase renames one phase, de-identifies, and refuses an empty name", () => {
  const l = base();
  const r = renamePhase(l, 1, "  Airway  ", later);
  assert.deepEqual(
    r.list.phases.map((p) => p.phase),
    ["Before", "Airway"],
  );
  assert.equal(r.list.phases[1].items[0].text, "VL ready", "items kept");
  assert.equal(r.list.updatedAt, later.toISOString());
  assert.equal(renamePhase(l, 1, "   ", later).list, l, "empty: unchanged");
  assert.equal(renamePhase(l, 9, "X", later).list, l, "no such phase");
  const id = renamePhase(l, 0, "Prep for MRN 12345678", later);
  assert.doesNotMatch(id.list.phases[0].phase, /12345678/);
  assert.ok(id.removed.length > 0, "says what it removed");
  assert.ok(isMyChecklists([r.list]));
});

test("removePhase deletes a phase with its items, including an empty phase that removeItem can never drop", () => {
  const l = base();
  const r = removePhase(l, 0, later);
  assert.deepEqual(
    r.phases.map((p) => p.phase),
    ["Induction"],
  );
  assert.equal(removePhase(l, 5, later), l, "no such phase: unchanged");
  const withEmpty = {
    ...l,
    phases: [...l.phases, { phase: "After", items: [] }],
  };
  assert.deepEqual(
    removePhase(withEmpty, 2, later).phases.map((p) => p.phase),
    ["Before", "Induction"],
  );
});

test("Undo puts back a removed item, a deleted phase and wiped ticks, exactly", () => {
  const ticked = toggleItem(base(), 0, 1, now);
  for (const f of [
    (l: typeof ticked) => removeItem(l, 0, 1, later),
    (l: typeof ticked) => removePhase(l, 0, later),
    (l: typeof ticked) => resetTicks(l, later),
  ]) {
    const { list, undo } = withUndo(ticked, f, "x");
    assert.ok(undo);
    const lists = [list, { ...base(), id: "my-other" }];
    const back = undoEdit(lists, undo);
    assert.deepEqual(back[0], ticked);
    assert.equal(back[1], lists[1], "other lists untouched");
  }
});

test("Undo never throws away a later edit, and an edit that changed nothing offers no Undo", () => {
  const l = base();
  const { list, undo } = withUndo(l, (x) => removeItem(x, 0, 0, later), "x");
  const after = toggleItem(list, 0, 0, evenLater);
  const lists = [after];
  assert.equal(
    undoEdit(lists, undo!),
    lists,
    "list changed since: unchanged, same array",
  );
  assert.deepEqual(undoEdit([], undo!), [], "deleted list: nothing restored");
  assert.equal(withUndo(l, (x) => removePhase(x, 9, later), "x").undo, null);
});

test("an import or new list past 200 items says how many lines were left out", () => {
  const text = Array.from(
    { length: MAX_ITEMS + 3 },
    (_, i) => `Step ${i}`,
  ).join("\n");
  const r = parseChecklistText(text, "Long", "my-l", now);
  assert.equal(r.list.phases[0].items.length, MAX_ITEMS);
  assert.equal(r.skipped, 3);
  assert.equal(
    skippedText(3),
    " Only the first 200 items were kept; 3 more lines were left out.",
  );
  assert.equal(
    skippedText(1),
    " Only the first 200 items were kept; 1 more line was left out.",
  );
  assert.equal(skippedText(0), "");
  assert.equal(newChecklist("t", "a\nb", "my-n", now).skipped, 0);
});

test("list rows say items before any tick, done once ticked, and empty for no items", () => {
  assert.equal(progressText(0, 0), "empty");
  assert.equal(progressText(0, 1), "1 item");
  assert.equal(progressText(0, 12), "12 items");
  assert.equal(progressText(3, 12), "3 of 12 done");
  const index = read("app/my-checklists/index.tsx");
  assert.match(index, /progressText\(d, n\)/);
  assert.match(index, /skippedText\(skipped\)/g);
});

test("screen: phase rename and delete, Undo pinned at the bottom, labelled from the visible words", () => {
  const one = read("app/my-checklists/[id].tsx");
  for (const [title, label] of [
    ["Rename phase", "Rename phase: "],
    ["Delete phase", "Delete phase: "],
    ["Untick everything", "Untick everything: "],
    ["Undo", "Undo: "],
    ["Add item", "Add item to "],
  ])
    assert.match(
      one,
      new RegExp(`title="${title}"\\s+label=\\{\`${label}`),
      title,
    );
  assert.match(one, /title="Save phase name"/);
  assert.match(
    one,
    /<ScreenFooter>/,
    "Undo stays in reach at the bottom of a long list",
  );
  assert.match(one, /undoEdit\(v, u\)/);
  // Each edit that can lose work goes through the Undo path.
  for (const f of ["removeItem", "removePhase", "resetTicks"])
    assert.match(one, new RegExp(`undoable\\(\\s*\\(l\\) => ${f}\\(`), f);
  // Untick everything is offered only when something is ticked, and is not the screen's main button.
  assert.match(
    one,
    /\{d > 0 \? \(\s*<Button\s+subtle\s+title="Untick everything"/,
  );
  // Move phase buttons only when there is more than one phase.
  assert.match(one, /\{several \? \(/);
  // The colour key is drawn only when there are phases (axe: aria-label on an empty div).
  assert.match(one, /list\.phases\.length \? \(\s*<Legend/);
  // Empty or over-limit typing says why instead of doing nothing.
  assert.match(one, /Type the item first\./);
  assert.match(one, /A list holds up to \$\{MAX_ITEMS\} items\./);
  assert.match(one, /An item needs words\. To delete it, tap Remove\./);
  assert.match(one, /Type a name first\./);
  // Return in an add field adds the item.
  assert.match(one, /onSubmit=\{\(\) => \{\s*if \(draft\.trim\(\)\)/);
  // A new list's de-identifier note arrives with it.
  assert.match(one, /useState\(arrived \?\? ""\)/);
  assert.match(
    read("app/my-checklists/index.tsx"),
    /params: said \? \{ id: list\.id, note: said \}/,
  );
});

test("performance: phases and items are memoised rows with stable callbacks, so a tick re-renders one row", () => {
  const one = read("app/my-checklists/[id].tsx");
  assert.match(one, /const ItemRow = React\.memo\(/);
  assert.match(one, /const PhaseBlock = React\.memo\(/);
  for (const f of ["save", "saveTyped", "undoable", "addTo"])
    assert.match(one, new RegExp(`const ${f} = useCallback`), f);
  // Only the row being edited gets the editor's text; every other row gets null and is not re-rendered by typing.
  assert.match(
    one,
    /editorText=\{editor && editor\.i === ii \? editor\.text : null\}/,
  );
  assert.match(one, /editor=\{item && item\.p === pi \? item : null\}/);
});

test("a version whose main list was deleted says so instead of naming itself as its own list", () => {
  const src = read("features/ChecklistVersions.tsx");
  assert.match(src, /list\.versionOf && root\.id === list\.id/);
  assert.match(src, /The list it came from was deleted\./);
  assert.match(
    read("app/my-checklists/[id].tsx"),
    /version\$\{k === 1 \? " stays" : "s stay"\} in My checklists\./,
  );
});
