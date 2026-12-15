/** S-046 (packet 029 §1): checklists the resident owns. Synthetic data only; no patient identifiers. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { checklistFor, curatedChecklists } from "../content/caseChecklists";
import {
  addItem,
  addPhase,
  deleteList,
  duplicateList,
  editItem,
  fromCaseChecklist,
  isMyChecklists,
  itemCount,
  listUsage,
  moveItem,
  movePhase,
  MyChecklist,
  newChecklist,
  removeItem,
  renameList,
  restoreList,
  setAllCollapsed,
  setPhaseCollapsed,
  toggleItem,
  usageLine,
} from "../content/myChecklists";
import { readBackup, workspaceJson } from "../content/workspaceBackup";
import { Store } from "../services/store";

const now = new Date("2026-12-15T12:00:00Z");
const later = new Date("2026-12-15T13:00:00Z");
const texts = (l: MyChecklist) =>
  l.phases.map((p) => [p.phase, ...p.items.map((i) => i.text)]);

const sample = (): MyChecklist =>
  newChecklist(
    "Lap chole",
    "Before:\nSuction on\nWarmer\nInduction:\nVideo laryngoscope ready\nOGT after intubation",
    "my-1",
    now,
  ).list;

test("new checklist: blank list from a name alone, then the first item makes a phase", () => {
  const { list, removed } = newChecklist("My ortho list", "", "my-blank", now);
  assert.equal(list.title, "My ortho list");
  assert.deepEqual(list.phases, []);
  assert.deepEqual(removed, []);
  assert.ok(isMyChecklists([list]), "a blank list is a valid saved list");
  const r = addItem(list, 0, "Tourniquet time noted", later);
  assert.deepEqual(texts(r.list), [["Checklist", "Tourniquet time noted"]]);
  assert.equal(r.list.updatedAt, later.toISOString());
  const ticked = toggleItem(r.list, 0, 0, later);
  assert.equal(ticked.phases[0].items[0].done, true);
});

test("new checklist: no name gives 'New checklist'; typed lines make phases and items", () => {
  assert.equal(newChecklist("  ", "", "my-x", now).list.title, "New checklist");
  assert.deepEqual(texts(sample()), [
    ["Before", "Suction on", "Warmer"],
    ["Induction", "Video laryngoscope ready", "OGT after intubation"],
  ]);
});

test("typed text with a synthetic MRN or name is cleaned before it is kept (D-07)", () => {
  const created = newChecklist(
    "List for MRN 7731044",
    "Call Ms. Quill MRN 4482913",
    "my-p",
    now,
  );
  assert.ok(created.removed.length > 0);
  assert.doesNotMatch(JSON.stringify(created.list), /7731044|4482913|Quill/);
  const renamed = renameList(sample(), "Dr list MRN 5512378", later);
  assert.ok(renamed.removed.length > 0);
  assert.doesNotMatch(renamed.list.title, /5512378/);
  const edited = editItem(
    sample(),
    0,
    0,
    "Page Mr. Okafor, MRN 9083341",
    later,
  );
  assert.ok(edited.removed.length > 0);
  assert.doesNotMatch(JSON.stringify(edited.list), /9083341|Okafor/);
  const phase = addPhase(sample(), "MRN 6620417", later);
  assert.doesNotMatch(JSON.stringify(phase.list), /6620417/);
});

test("rename: new title saved; an empty name changes nothing", () => {
  const l = sample();
  const r = renameList(l, "Lap chole, Main OR", later);
  assert.equal(r.list.title, "Lap chole, Main OR");
  assert.equal(r.list.updatedAt, later.toISOString());
  assert.equal(renameList(l, "   ", later).list, l);
  assert.equal(renameList(l, "x".repeat(400), later).list.title.length, 120);
});

test("edit an item: text changes, tick kept; empty text or a missing item changes nothing", () => {
  const l = toggleItem(sample(), 0, 1, now);
  const r = editItem(l, 0, 1, "Forced-air warmer on", later);
  assert.deepEqual(r.list.phases[0].items[1], {
    text: "Forced-air warmer on",
    done: true,
  });
  assert.equal(editItem(l, 0, 1, "  ", later).list, l);
  assert.equal(editItem(l, 5, 0, "x", later).list, l);
});

test("add a phase, add to it, remove items", () => {
  const p = addPhase(sample(), "After", later).list;
  assert.deepEqual(p.phases[2], { phase: "After", items: [] });
  assert.ok(isMyChecklists([p]));
  const withItem = addItem(p, 2, "PONV plan", later).list;
  assert.deepEqual(texts(withItem)[2], ["After", "PONV plan"]);
  assert.equal(addPhase(sample(), " ", later).list.phases.length, 2);
  const less = removeItem(withItem, 0, 0, later);
  assert.equal(itemCount(less), itemCount(withItem) - 1);
});

test("reorder items within a phase: up and down; ends are no-ops", () => {
  const l = sample();
  const down = moveItem(l, 0, 0, 1, later);
  assert.deepEqual(texts(down)[0], ["Before", "Warmer", "Suction on"]);
  const up = moveItem(down, 0, 1, -1, later);
  assert.deepEqual(texts(up), texts(l));
  assert.equal(moveItem(l, 0, 0, -1, later), l);
  assert.equal(moveItem(l, 0, 1, 1, later), l);
  assert.equal(moveItem(l, 9, 0, 1, later), l);
  assert.deepEqual(
    texts(l)[0],
    ["Before", "Suction on", "Warmer"],
    "input not mutated",
  );
});

test("reorder phases: up and down; ends are no-ops", () => {
  const l = sample();
  const moved = movePhase(l, 1, -1, later);
  assert.deepEqual(
    moved.phases.map((p) => p.phase),
    ["Induction", "Before"],
  );
  assert.equal(movePhase(l, 0, -1, later), l);
  assert.equal(movePhase(l, 1, 1, later), l);
});

test("collapse: per phase and all at once; kept by the store guard and in a backup; updatedAt unchanged", () => {
  const l = sample();
  const one = setPhaseCollapsed(l, 1, true);
  assert.deepEqual(
    one.phases.map((p) => p.collapsed),
    [undefined, true],
  );
  assert.equal(one.updatedAt, l.updatedAt);
  const all = setAllCollapsed(one, true);
  assert.ok(all.phases.every((p) => p.collapsed));
  assert.ok(setAllCollapsed(all, false).phases.every((p) => !p.collapsed));
  assert.ok(isMyChecklists([all]));
  // Collapse moves with its phase when phases are reordered.
  assert.equal(movePhase(one, 1, -1, later).phases[0].collapsed, true);
  const back = readBackup(workspaceJson([], [one], [], now));
  assert.equal(back.kind, "workspace");
  if (back.kind === "workspace")
    assert.deepEqual(back.checklists[0].phases[1].collapsed, true);
});

test("duplicate an owned list: new id, 'Copy of' title, no ticks, original unchanged", () => {
  const l = toggleItem(setPhaseCollapsed(sample(), 0, true), 0, 0, now);
  const before = JSON.stringify(l);
  const c = duplicateList(l, "my-2", later);
  assert.equal(c.id, "my-2");
  assert.equal(c.title, "Copy of Lap chole");
  assert.deepEqual(texts(c), texts(l));
  assert.ok(c.phases.every((p) => p.items.every((i) => !i.done)));
  assert.equal(c.phases[0].collapsed, true);
  assert.equal(JSON.stringify(l), before);
  c.phases[0].items[0].text = "changed";
  assert.equal(
    JSON.stringify(l),
    before,
    "the copy shares no arrays with the original",
  );
});

test("duplicate a curated Gas list into an owned copy; the curated original is untouched (D-44)", () => {
  const setupId = curatedChecklists[0].setupId;
  const curated = checklistFor(setupId)!;
  const before = JSON.stringify(curated);
  const mine = fromCaseChecklist(curated, "My copy", "my-3", now);
  const edited = editItem(
    addItem(mine, 0, "My own line", later).list,
    0,
    0,
    "Rewritten",
    later,
  ).list;
  moveItem(edited, 0, 0, 1, later);
  assert.equal(edited.from, setupId);
  assert.equal(JSON.stringify(curated), before);
  assert.equal(JSON.stringify(checklistFor(setupId)), before);
});

test("delete with Undo: removed, then restored at the same place once", () => {
  const a = { ...sample(), id: "a" };
  const b = { ...sample(), id: "b", title: "B" };
  const c = { ...sample(), id: "c", title: "C" };
  const r = deleteList([a, b, c], "b");
  assert.deepEqual(
    r.lists.map((l) => l.id),
    ["a", "c"],
  );
  assert.deepEqual(r.deleted, { list: b, index: 1 });
  const back = restoreList(r.lists, r.deleted!);
  assert.deepEqual(
    back.map((l) => l.id),
    ["a", "b", "c"],
  );
  assert.equal(
    restoreList(back, r.deleted!),
    back,
    "a second Undo adds nothing",
  );
  assert.deepEqual(deleteList([a], "zz"), { lists: [a], deleted: null });
  // A list deleted from the end of a list that has since shrunk goes to the end.
  assert.deepEqual(
    restoreList([], { list: c, index: 5 }).map((l) => l.id),
    ["c"],
  );
});

test("owned lists persist across a reload of the store; malformed saved data is refused", async () => {
  const disk = new Map<string, string>();
  const kv = {
    async getItem(k: string) {
      return disk.get(k) ?? null;
    },
    async setItem(k: string, v: string) {
      disk.set(k, v);
    },
  };
  const first = new Store<MyChecklist[]>(kv, "lists", [], isMyChecklists);
  const l = setPhaseCollapsed(movePhase(sample(), 1, -1, now), 0, true);
  await first.update((v) => [l, ...v]);
  const second = new Store<MyChecklist[]>(kv, "lists", [], isMyChecklists);
  await second.load();
  assert.deepEqual(second.snapshot().data, [l]);
  assert.equal(second.snapshot().error, null);
  const bad = (phases: unknown) => [{ ...l, phases }];
  assert.ok(
    !isMyChecklists(bad([{ phase: "x", items: [], collapsed: "yes" }])),
  );
  assert.ok(!isMyChecklists(bad([{ phase: 3, items: [] }])));
  assert.ok(!isMyChecklists(bad([{ phase: "x", items: [{ text: "a" }] }])));
  assert.ok(!isMyChecklists([{ ...l, title: 1 }]));
  assert.ok(!isMyChecklists([{ ...l, from: 7 }]));
  assert.ok(!isMyChecklists([null]));
  disk.set(
    "lists",
    JSON.stringify({
      version: 1,
      data: bad([{ phase: "x", items: [], collapsed: 1 }]),
    }),
  );
  const third = new Store<MyChecklist[]>(kv, "lists", [], isMyChecklists);
  await third.load();
  assert.ok(third.snapshot().error);
  await assert.rejects(third.update((v) => v));
});

test("usage: count and last date of the cases that used a list", () => {
  const cases = [
    {
      createdAt: "2026-12-01T08:00:00Z",
      draft: { date: "2026-12-01" },
      checklist: [{ source: "my:my-1" }],
    },
    {
      createdAt: "2026-12-09T08:00:00Z",
      checklist: [{ source: "my:my-1" }, { source: "lap-chole" }],
    },
    { createdAt: "2026-12-12T08:00:00Z", checklist: [{ source: "my:my-2" }] },
  ];
  assert.deepEqual(listUsage("my-1", cases), { count: 2, last: "2026-12-09" });
  assert.equal(
    usageLine(listUsage("my-1", cases)),
    "Last used on a case 2026-12-09 · 2 cases",
  );
  assert.equal(usageLine(listUsage("my-9", cases)), "Not used on a case yet");
  assert.equal(
    usageLine(listUsage("my-2", cases)),
    "Last used on a case 2026-12-12 · 1 case",
  );
});

test("screens: new list, rename, edit, reorder, collapse, duplicate and delete with Undo, each labelled from its visible words", () => {
  const read = (f: string) =>
    readFileSync(join(__dirname, "..", "app", "my-checklists", f), "utf8");
  const index = read("index.tsx");
  assert.match(index, /title="New checklist"/);
  assert.match(index, /expanded=\{creating\}/);
  assert.match(index, /title="Create checklist"/);
  assert.match(index, /newChecklist\(/);
  assert.match(index, /usageLine\(u\)/);
  const one = read("[id].tsx");
  for (const t of [
    "Save name",
    "Save item",
    "Add phase",
    "Duplicate this checklist",
    "Delete this checklist",
    "Undo delete",
    "Untick everything",
  ])
    assert.match(one, new RegExp(`title="${t}"`), t);
  // WCAG 2.5.3: a spoken label begins with the visible words.
  for (const [title, label] of [
    ["Edit", "Edit: "],
    ["Move up", "Move up: "],
    ["Move down", "Move down: "],
    ["Remove", "Remove: "],
    ["Move phase up", "Move phase up: "],
    ["Move phase down", "Move phase down: "],
    ["Undo delete", "Undo delete: "],
  ])
    assert.match(
      one,
      new RegExp(`title="${title}"\\s+label=\\{\`${label}`),
      title,
    );
  assert.match(one, /title="Cancel"\s+label="Cancel editing this item"/);
  assert.match(one, /collapsible\s/);
  assert.match(one, /setPhaseCollapsed\(l, pi, !open\)/);
  assert.match(one, /setAllCollapsed\(l, !allCollapsed\)/);
  assert.match(one, /restoreList\(v, d\)/);
  assert.match(one, /deleteList\(v, list\.id\)/);
  assert.match(one, /duplicateList\(list,/);
  // Every typed edit goes through a de-identifying function and says what it removed.
  assert.match(one, /removedNote\(removed\)/);
});
