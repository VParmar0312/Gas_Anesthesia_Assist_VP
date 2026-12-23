/** S-048 (packet 029 §3): edit a checklist on the case: this case only, or also update my list. Synthetic data only. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  alsoUpdateLabel,
  applyCaseEdit,
  caseLists,
  listIdOf,
  ONLY_THIS_CASE,
  setAlsoUpdate,
  updatesList,
} from "../content/caseListEdits";
import {
  addMyChecklist,
  addPersonalItem,
  isGasCases,
  newCase,
  toggleCaseItem,
  type GasCase,
} from "../content/caseWorkspace";
import { MyChecklist, newChecklist } from "../content/myChecklists";
import { draftFromTemplate } from "../content/acgme/quickLog";
import { answeredStarters as starterTemplates } from "./fixtures/starters";
import { readBackup, workspaceJson } from "../content/workspaceBackup";

const now = new Date("2026-12-15T12:00:00Z");
const later = new Date("2026-12-15T13:00:00Z");
const texts = (l: MyChecklist) =>
  l.phases.map((p) => [p.phase, ...p.items.map((i) => i.text)]);

const listA = () =>
  newChecklist(
    "Lap chole",
    "Before:\nSuction on\nWarmer\nInduction:\nVL ready",
    "my-a",
    now,
  ).list;
const listB = () =>
  newChecklist("Ortho", "Tourniquet checked", "my-b", now).list;

function setup(): { c: GasCase; lists: MyChecklist[] } {
  const draft = draftFromTemplate(
    starterTemplates.find((t) => t.id === "gi-mac")!,
    {
      today: "2026-12-15",
      yearInProgram: 2,
      site: "Synthetic General",
      attending: "Dr Test",
    },
  );
  let c = newCase("case-e", draft, "name", "synthetic", now);
  const lists = [listA(), listB()];
  c = addMyChecklist(c, lists[0], now).case;
  c = addMyChecklist(c, lists[1], now).case;
  c = addPersonalItem(c, "Synthetic own line", ["Dr Test"], now).case;
  return { c, lists };
}
const at = (c: GasCase, text: string) =>
  c.checklist.findIndex((i) => i.text === text);

test("the choice defaults to Only this case and is remembered on the case, per list", () => {
  const { c, lists } = setup();
  assert.equal(updatesList(c, "my-a"), false);
  assert.deepEqual(caseLists(c, lists), [
    { id: "my-a", title: "Lap chole" },
    { id: "my-b", title: "Ortho" },
  ]);
  assert.equal(ONLY_THIS_CASE, "Only this case");
  assert.equal(alsoUpdateLabel("Lap chole"), "Also update Lap chole");
  const on = setAlsoUpdate(c, "my-a", true, later);
  assert.equal(updatesList(on, "my-a"), true);
  assert.equal(updatesList(on, "my-b"), false);
  assert.ok(isGasCases([on]));
  const off = setAlsoUpdate(on, "my-a", false, later);
  assert.equal(off.alsoUpdate, undefined);
  assert.ok(!isGasCases([{ ...on, alsoUpdate: [3] }]));
  assert.ok(!isGasCases([{ ...on, alsoUpdate: "my-a" }]));
  assert.equal(listIdOf(c.checklist[0]), "my-a");
  assert.equal(listIdOf(c.checklist[at(c, "Synthetic own line")]), undefined);
});

test("Only this case: edit, add, remove and move change the case and leave every list byte-identical", () => {
  const { c, lists } = setup();
  const before = JSON.stringify(lists);
  let x = c;
  const edits: ((x: GasCase) => Parameters<typeof applyCaseEdit>[2])[] = [
    (x) => ({
      kind: "edit",
      index: at(x, "Warmer"),
      text: "Forced-air warmer on",
    }),
    (x) => ({
      kind: "add",
      after: at(x, "Suction on"),
      text: "Synthetic added line",
    }),
    (x) => ({
      kind: "move",
      index: at(x, "Suction on"),
      with: at(x, "Suction on") + 1,
    }),
    (x) => ({ kind: "remove", index: at(x, "VL ready") }),
  ];
  for (const make of edits) {
    const edit = make(x);
    const r = applyCaseEdit(x, lists, edit, ["Dr Test"], later);
    assert.equal(r.changed, true, edit.kind);
    assert.equal(r.lists, lists, `${edit.kind}: the same lists array`);
    assert.equal(r.listUpdated, undefined);
    x = r.case;
  }
  assert.equal(JSON.stringify(lists), before);
  assert.ok(x.checklist.some((i) => i.text === "Forced-air warmer on"));
  assert.ok(!x.checklist.some((i) => i.text === "VL ready"));
  const added = x.checklist.find((i) => i.text === "Synthetic added line")!;
  assert.equal(
    added.source,
    "mine",
    "a line added for this case only is the case's own",
  );
  assert.equal(added.phase, "Before");
});

test("Also update: each edit changes only that list, in the same place", () => {
  const { c, lists } = setup();
  const b = JSON.stringify(lists[1]);
  let x = setAlsoUpdate(c, "my-a", true, now);
  let ls = lists;
  const run = (edit: Parameters<typeof applyCaseEdit>[2]) => {
    const r = applyCaseEdit(x, ls, edit, ["Dr Test"], later);
    assert.equal(r.listUpdated, "Lap chole", edit.kind);
    x = r.case;
    ls = r.lists;
  };
  run({ kind: "edit", index: at(x, "Warmer"), text: "Forced-air warmer on" });
  assert.deepEqual(texts(ls[0])[0], [
    "Before",
    "Suction on",
    "Forced-air warmer on",
  ]);
  run({
    kind: "add",
    after: at(x, "Suction on"),
    text: "Synthetic added line",
  });
  assert.deepEqual(texts(ls[0])[0], [
    "Before",
    "Suction on",
    "Synthetic added line",
    "Forced-air warmer on",
  ]);
  assert.equal(x.checklist[at(x, "Synthetic added line")].source, "my:my-a");
  run({
    kind: "move",
    index: at(x, "Suction on"),
    with: at(x, "Synthetic added line"),
  });
  assert.deepEqual(texts(ls[0])[0], [
    "Before",
    "Synthetic added line",
    "Suction on",
    "Forced-air warmer on",
  ]);
  run({ kind: "remove", index: at(x, "VL ready") });
  assert.deepEqual(texts(ls[0]), [
    ["Before", "Synthetic added line", "Suction on", "Forced-air warmer on"],
  ]);
  assert.equal(JSON.stringify(ls[1]), b, "the other list is untouched");
  assert.equal(ls[0].updatedAt, later.toISOString());
});

test("ticks belong to the case: ticking never changes a list, with either choice", () => {
  const { c, lists } = setup();
  const before = JSON.stringify(lists);
  const on = setAlsoUpdate(c, "my-a", true, now);
  const ticked = toggleCaseItem(on, 0, later);
  assert.equal(ticked.checklist[0].done, true);
  assert.equal(JSON.stringify(lists), before);
  // An edit of a ticked line keeps the case's tick and writes no tick into the list.
  const r = applyCaseEdit(
    ticked,
    lists,
    { kind: "edit", index: 0, text: "Suction on, checked" },
    [],
    later,
  );
  assert.equal(r.case.checklist[0].done, true);
  assert.ok(r.lists[0].phases.every((p) => p.items.every((i) => !i.done)));
});

test("typed text on the case is de-identified before it reaches the case or the list (D-07)", () => {
  const { c, lists } = setup();
  const on = setAlsoUpdate(c, "my-a", true, now);
  const r = applyCaseEdit(
    on,
    lists,
    { kind: "add", after: 0, text: "Call Ms. Quill MRN 4482913" },
    ["Dr Test"],
    later,
  );
  assert.ok(r.removed.length > 0);
  assert.doesNotMatch(JSON.stringify([r.case, r.lists]), /4482913|Quill/);
  const e = applyCaseEdit(
    on,
    lists,
    { kind: "edit", index: 0, text: "Page Mr. Okafor 9083341" },
    [],
    later,
  );
  assert.doesNotMatch(JSON.stringify([e.case, e.lists]), /9083341|Okafor/);
});

test("lines from other sources never touch a list; a list that no longer holds the words is reported, not forced", () => {
  const { c, lists } = setup();
  const on = setAlsoUpdate(c, "my-a", true, now);
  const own = applyCaseEdit(
    on,
    lists,
    {
      kind: "edit",
      index: at(on, "Synthetic own line"),
      text: "Own line, rewritten",
    },
    [],
    later,
  );
  assert.equal(own.lists, lists);
  // The list was edited elsewhere since the case took the line.
  const changedList = lists.map((l) =>
    l.id === "my-a"
      ? {
          ...l,
          phases: l.phases.map((p) => ({
            ...p,
            items: p.items.map((i) => ({ ...i, text: `${i.text}!` })),
          })),
        }
      : l,
  );
  const miss = applyCaseEdit(
    on,
    changedList,
    { kind: "remove", index: 0 },
    [],
    later,
  );
  assert.equal(miss.changed, true);
  assert.equal(miss.lists, changedList);
  assert.equal(miss.listMissed, "Lap chole");
  // Moving a list line past a line from elsewhere changes the case only.
  const mixed = applyCaseEdit(
    on,
    lists,
    {
      kind: "move",
      index: at(on, "VL ready"),
      with: at(on, "Tourniquet checked"),
    },
    [],
    later,
  );
  assert.equal(mixed.lists, lists);
  // Empty, duplicate or missing: nothing changes.
  assert.equal(
    applyCaseEdit(on, lists, { kind: "add", after: 0, text: "  " }, [], later)
      .changed,
    false,
  );
  assert.equal(
    applyCaseEdit(
      on,
      lists,
      { kind: "add", after: 0, text: "warmer" },
      [],
      later,
    ).changed,
    false,
  );
  assert.equal(
    applyCaseEdit(on, lists, { kind: "remove", index: 99 }, [], later).changed,
    false,
  );
  assert.equal(
    applyCaseEdit(on, lists, { kind: "move", index: 0, with: 0 }, [], later)
      .changed,
    false,
  );
});

test("backup and restore keep the case's choice", () => {
  const { c, lists } = setup();
  const on = setAlsoUpdate(c, "my-a", true, now);
  const back = readBackup(workspaceJson([on], lists, [], now));
  assert.equal(back.kind, "workspace");
  if (back.kind === "workspace")
    assert.deepEqual(back.cases[0].alsoUpdate, ["my-a"]);
});

test("screen: the one-line choice, Move up / Move down and Add a line on the case, labelled from their visible words", () => {
  const src = readFileSync(
    join(__dirname, "..", "features", "CaseSections.tsx"),
    "utf8",
  );
  assert.match(
    src,
    /options=\{\[ONLY_THIS_CASE, alsoUpdateLabel\(l\.title\)\]\}/,
  );
  assert.match(src, /setAlsoUpdate\(/);
  assert.match(src, /applyCaseEdit\(/);
  assert.match(src, /title="Move up"\s+label=\{`Move up: /);
  assert.match(src, /title="Move down"\s+label=\{`Move down: /);
  assert.match(src, /title="Add line"\s+label=\{`Add line: /);
  assert.match(src, /myChecklistStore\.update/);
  // Ticks only ever save the case.
  assert.match(
    src,
    /onToggle=\{\(\) =>\s+tapLine\(it, view\.stage === "room", \(x\) => toggleCaseItem\(x, it\.k, new Date\(\)\)\)/,
  );
  // S-315: tapLine drops the second tap of a double tap and otherwise saves the case, and nothing else.
  assert.match(
    src,
    /const tapLine = \([^)]*change: \(x: GasCase\) => GasCase\) => \{\s*if \(mayTap\(it\.text, leaves\)\) void save\(change\);\s*\};/,
  );
});

test("S-371: a line skipped for no date shows its number, none of its text", () => {
  const src = readFileSync(join(__dirname, "../features/CaseImport.tsx"), "utf8");
  const card = /if \(r\.skip === "no date"\)[\s\S]*?<\/Card>/.exec(src)?.[0] ?? "";
  assert.match(card, /line \$\{r\.line\}/);
  assert.doesNotMatch(card, /\bc\.|draft|procedure/);
});

test("S-331: a checklist line that ends in a full stop is spoken with one", () => {
  const src = readFileSync(join(__dirname, "../components/flow/TodoItem.tsx"), "utf8");
  assert.match(src, /const spoken = `\$\{text\.replace\(\/\\\.\\s\*\$\/, ""\)\}\. /);
});
