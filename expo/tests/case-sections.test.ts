/** S-004: where a to-do item sits on the case page (content/caseSections.ts). Synthetic cases only. */
import { test } from "node:test";
import assert from "node:assert/strict";
import "./helpers/assertGuard.cjs";
import fs from "node:fs";
import path from "node:path";
import {
  atDepth,
  checklistProgress,
  defaultDepth,
  DEPTHS,
  depthNote,
  hasCheckbox,
  groupBySection,
  kindFor,
  SECTION_ORDER,
  SECTION_TITLE,
  sectionFor,
  tierFor,
  type TodoKind,
  type TodoSection,
} from "../content/caseSections";
import { curatedChecklists } from "../content/caseChecklists";
import { ROOM_SOURCE } from "../content/caseRoom";

interface Labelled {
  setup: string;
  phase: string;
  text: string;
  section: TodoSection;
  kind: TodoKind;
}
const fixture = JSON.parse(
  fs.readFileSync(path.join(__dirname, "fixtures/todo-labels.json"), "utf8"),
) as { items: Labelled[]; heldOut: { items: Labelled[] } };

// S-028: the curated items carry their own section and kind; `rulesOnly` leaves them off to measure the word rules,
// which still place every item that has no label (generated checklists, the resident's own items).
const labelOf = new Map(
  curatedChecklists.flatMap((l) =>
    l.phases.flatMap((p) => p.items.map((i) => [`${l.setupId}|${i.text}`, i])),
  ),
);
const agreement = (items: Labelled[], rulesOnly = false) => {
  let section = 0;
  let kind = 0;
  for (const f of items) {
    const own = labelOf.get(`${f.setup}|${f.text}`);
    assert.ok(own, f.text.slice(0, 40));
    const it = {
      text: f.text,
      phase: f.phase,
      from: "setup",
      source: f.setup,
      ...(rulesOnly ? {} : { section: own.section, kind: own.kind }),
    };
    if (sectionFor(it) === f.section) section++;
    if (kindFor(it) === f.kind) kind++;
  }
  return { section: section / items.length, kind: kind / items.length };
};

const curated = () =>
  Object.values(curatedChecklists).flatMap((l) =>
    l.phases.flatMap((p) =>
      p.items.map((i) => ({
        text: i.text,
        phase: p.phase,
        from: "setup" as const,
        source: l.setupId,
        done: false,
      })),
    ),
  );

test("S-004: the labelled sample is 200 items from the curated checklists, word for word", () => {
  assert.equal(fixture.items.length, 200);
  assert.equal(fixture.heldOut.items.length, 50);
  const texts = new Set(curated().map((i) => i.text));
  for (const f of [...fixture.items, ...fixture.heldOut.items]) {
    assert.ok(texts.has(f.text), f.text.slice(0, 40));
    assert.ok(SECTION_ORDER.includes(f.section));
  }
  const seen = new Set(fixture.items.map((i) => i.text));
  for (const f of fixture.heldOut.items)
    assert.ok(!seen.has(f.text), "held-out items are not in the tuning sample");
});

test("S-004: the word rules agree with the hand labels on the sample they were tuned on (run 133: 92.5% and 96.5%)", () => {
  const a = agreement(fixture.items, true);
  console.log("Placement development, word rules", a);
  assert.ok(a.section >= 0.9, `section ${a.section}`);
  assert.ok(a.kind >= 0.9, `kind ${a.kind}`);
});

test("S-004: on the held-out items the word rules alone do not fall below what run 133 measured (80% and 86%)", () => {
  // A floor against regressions in the rules, which still place every item without a curated label.
  const a = agreement(fixture.heldOut.items, true);
  console.log("Placement held out, word rules", a);
  assert.ok(a.section >= 0.8, `section ${a.section}`);
  assert.ok(a.kind >= 0.86, `kind ${a.kind}`);
});

test("S-004, S-028: with the curated labels, placement agrees with the hand labels on the tuning sample (S-028: 93.5% and 97%)", () => {
  const a = agreement(fixture.items);
  console.log("Placement development, curated", a);
  assert.ok(a.section >= 0.93, `section ${a.section}`);
  assert.ok(a.kind >= 0.97, `kind ${a.kind}`);
});

test("S-004, S-028: on the held-out items placement meets the 90% target (S-028 measured 94% and 92%)", () => {
  // The labels on the curated items were set list by list without opening this fixture; the floor is the measured
  // value rounded down, so a label change that loses agreement fails here.
  const a = agreement(fixture.heldOut.items);
  console.log("Placement held out, curated", a);
  assert.ok(a.section >= 0.94, `section ${a.section}`);
  assert.ok(a.kind >= 0.92, `kind ${a.kind}`);
});

test("S-004: every curated item lands in a named section, and none in Other", () => {
  const all = curated();
  assert.ok(all.length > 900);
  const counts: Partial<Record<TodoSection, number>> = {};
  for (const i of all) {
    const s = sectionFor(i);
    assert.ok(SECTION_TITLE[s]);
    counts[s] = (counts[s] ?? 0) + 1;
  }
  assert.equal(counts.other, undefined);
  for (const s of [
    "preop",
    "room",
    "airway",
    "drugs",
    "lines",
    "blocks",
    "conduct",
    "watch",
    "postop",
  ] as const)
    assert.ok((counts[s] ?? 0) > 10, `${s} ${counts[s]}`);
});

test("S-004: who an item came from and what curation set win over the words", () => {
  const base = {
    text: "Cefazolin 2 g IV before incision",
    phase: "Room and drugs",
    done: false,
  };
  assert.equal(sectionFor({ ...base, from: "setup" }), "drugs");
  assert.equal(sectionFor({ ...base, from: "attending" }), "attending");
  assert.equal(sectionFor({ ...base, from: "setup", section: "room" }), "room");
  assert.equal(kindFor({ ...base, from: "setup", kind: "know" }), "know");
  assert.equal(
    sectionFor({
      text: "2 g IV then PO",
      phase: "Room and drugs",
      from: "setup",
    }),
    "drugs",
    "a route is not a line",
  );
  assert.equal(
    sectionFor({
      text: "Two 16 G IVs",
      phase: "Room and drugs",
      from: "setup",
    }),
    "lines",
  );
  assert.equal(
    sectionFor({
      text: "Call the blood bank",
      phase: "Your plan",
      from: "plan",
    }),
    "other",
  );
  assert.equal(
    kindFor({
      text: "Blood loss is usually small",
      phase: "Your plan",
      from: "plan",
    }),
    "do",
    "the resident's own words are always to tick",
  );
});

test("S-004: room set-up keeps its letters and is the standard tier; everything else is specific", () => {
  const room = (phase: string) => ({
    text: "x",
    phase,
    from: "setup",
    source: ROOM_SOURCE,
  });
  assert.equal(sectionFor(room("Airway (MS MAIDS)")), "airway");
  assert.equal(sectionFor(room("IV (MS MAIDS)")), "lines");
  assert.equal(sectionFor(room("Drugs (MS MAIDS)")), "drugs");
  assert.equal(sectionFor(room("Machine (MS MAIDS)")), "room");
  assert.equal(tierFor(room("Machine (MS MAIDS)")), "standard");
  assert.equal(
    tierFor({
      text: "x",
      phase: "Induction",
      from: "setup",
      source: "setup-lap-chole",
    }),
    "specific",
  );
  assert.equal(
    tierFor({ text: "x", phase: "Your plan", from: "plan", tier: "core" }),
    "core",
  );
});

test("S-004: sections come in the fixed order; progress counts only items to tick; an empty section is not returned", () => {
  const items = [
    {
      text: "Usually home the same day.",
      phase: "After the case",
      from: "setup",
      done: false,
    },
    {
      text: "Sudden hypotension: tell the surgeon.",
      phase: "Watch for",
      from: "setup",
      done: false,
    },
    {
      text: "Cefazolin 2 g IV before incision",
      phase: "Room and drugs",
      from: "setup",
      done: true,
    },
    {
      text: "Ondansetron 4 mg IV",
      phase: "Room and drugs",
      from: "setup",
      done: false,
    },
    {
      text: "CBC; type and screen",
      phase: "Before you go in",
      from: "setup",
      done: false,
    },
  ];
  const groups = groupBySection(items);
  assert.deepEqual(
    groups.map((g) => g.section),
    ["preop", "drugs", "watch", "postop"],
  );
  const drugs = groups[1];
  assert.deepEqual(
    [drugs.done, drugs.total, drugs.next],
    [1, 2, "Ondansetron 4 mg IV"],
  );
  const watch = groups[2];
  assert.deepEqual([watch.done, watch.total, watch.next], [0, 0, undefined]);
  assert.equal(
    groups.reduce((n, g) => n + g.items.length, 0),
    items.length,
    "no item is dropped",
  );
});

test("S-004: depth only filters the view; shown and rest together are every item, at every depth", () => {
  const items = [
    {
      text: "Suction on",
      phase: "Suction (MS MAIDS)",
      from: "setup",
      source: ROOM_SOURCE,
      done: false,
    },
    {
      text: "Cefazolin 2 g IV before incision",
      phase: "Room and drugs",
      from: "setup",
      source: "setup-lap-chole",
      done: false,
    },
    {
      text: "Sudden hypotension: tell the surgeon.",
      phase: "Watch for",
      from: "setup",
      source: "setup-lap-chole",
      done: false,
    },
    {
      text: "A suggested item",
      phase: "Room and drugs",
      from: "setup",
      source: "setup-lap-chole",
      suggested: true,
      done: false,
    },
    {
      text: "CPAP machine for PACU",
      phase: "Your plan",
      from: "plan",
      done: false,
    },
    {
      text: "Likes a second IV",
      phase: "Attending preferences",
      from: "attending",
      done: false,
    },
    { text: "My own item", phase: "My items", from: "mine", done: false },
  ];
  const n = (d: "full" | "focused" | "minimal") => atDepth(items, d);
  assert.equal(n("full").shown.length, 7);
  assert.equal(n("focused").shown.length, 6);
  assert.deepEqual(
    n("focused").rest.map((i) => i.text),
    ["Suction on"],
  );
  assert.deepEqual(
    n("minimal").shown.map((i) => i.text),
    [
      "Sudden hypotension: tell the surgeon.",
      "A suggested item",
      "CPAP machine for PACU",
      "Likes a second IV",
      "My own item",
    ],
  );
  for (const d of ["full", "focused", "minimal"] as const)
    assert.equal(n(d).shown.length + n(d).rest.length, items.length);
  assert.deepEqual(
    [
      defaultDepth(undefined),
      defaultDepth(1),
      defaultDepth(2),
      defaultDepth(3),
      defaultDepth(4),
    ],
    ["full", "full", "focused", "minimal", "minimal"],
  );
});

test("S-004 (D-51): accepting a suggested item removes only the marker; it is not ticked, and other items are untouched", async () => {
  const { acceptCaseItem, newCase } = await import("../content/caseWorkspace");
  const now = new Date("2026-12-13T12:00:00Z");
  const base = newCase(
    "case-1",
    {
      kind: "procedure",
      caseId: "G-7K3Q9",
      date: "2026-12-12",
      yearInProgram: 1,
      ageBand: "12 to <65 years",
      site: "Main OR",
      attending: "Attending A",
      asa: 2,
      emergency: false,
      anesthesia: ["General"],
      lifeThreatening: "None",
      difficultAirway: "None",
      airwayTechniques: [],
      vascularAccess: [],
      monitoring: [],
    },
    "manual",
    "x",
    now,
  );
  const c = {
    ...base,
    checklist: [
      {
        text: "Second IV",
        done: false,
        from: "plan" as const,
        phase: "Your plan",
        suggested: true,
      },
      {
        text: "Cefazolin 2 g IV",
        done: false,
        from: "setup" as const,
        phase: "Room and drugs",
      },
    ],
  };
  const after = acceptCaseItem(c, 0, now);
  assert.deepEqual(after.checklist[0], {
    text: "Second IV",
    done: false,
    from: "plan",
    phase: "Your plan",
  });
  assert.deepEqual(after.checklist[1], c.checklist[1]);
  assert.equal(
    acceptCaseItem(c, 1, now),
    c,
    "an item that is not suggested is left alone",
  );
  assert.equal(acceptCaseItem(c, 9, now), c);
});

test("S-004: only an item authored under Watch for, or marked by curation, goes without a checkbox", () => {
  const setup = (text: string, phase: string) => ({
    text,
    phase,
    from: "setup",
    done: false,
  });
  assert.equal(
    hasCheckbox(setup("Sudden hypotension: tell the surgeon.", "Watch for")),
    false,
  );
  // Read as "know" from its words, but the words are right only 86% of the time, so it keeps its checkbox.
  const stated = setup(
    "Usually home from PACU or within 24 h.",
    "After the case",
  );
  assert.equal(kindFor(stated), "know");
  assert.equal(hasCheckbox(stated), true);
  assert.equal(hasCheckbox({ ...stated, kind: "know" }), false);
  assert.equal(
    hasCheckbox({ text: "Watch the neck", phase: "Watch for", from: "mine" }),
    true,
    "the resident's own item is always tickable",
  );
  const all = [
    setup("Sudden hypotension: tell the surgeon.", "Watch for"),
    stated,
    { ...setup("Cefazolin 2 g IV", "Room and drugs"), done: true },
  ];
  const p = checklistProgress(all);
  assert.deepEqual([p.done, p.total, p.next?.text], [1, 2, stated.text]);
  const every = curated();
  const boxes = every.filter(hasCheckbox).length;
  assert.equal(
    every.length - boxes,
    every.filter((i) => /^watch for|^hypox/i.test(i.phase)).length,
  );
});

test("S-004: the depth note says what is left out and that it stays on the case; the page draws the control and the count of all items", () => {
  assert.deepEqual([...DEPTHS], ["full", "focused", "minimal"]);
  assert.equal(depthNote("full", 0), "Every item is shown.");
  assert.equal(
    depthNote("focused", 14),
    "Room set-up is left out. 14 items are not shown and stay on the case.",
  );
  assert.match(
    depthNote("minimal", 1),
    /1 item is not shown and stays on the case\.$/,
  );
  assert.match(depthNote("focused", 0), /Nothing on this case is left out\.$/);
  const page = fs.readFileSync(
    path.join(__dirname, "../features/CaseSections.tsx"),
    "utf8",
  );
  // An unset preference shows everything: no training year decides what a resident sees.
  assert.match(page, /prefs\.caseDepth \?\? "full"/);
  assert.match(page, /depthNote\(depth, rest\.length\)/);
  assert.doesNotMatch(page, /defaultDepth/);
  // The heading above the sections counts every item, whatever the depth.
  assert.match(
    fs.readFileSync(
      path.join(__dirname, "../features/case/caseView.ts"),
      "utf8",
    ),
    /checklistProgress\(c\.checklist, plannedAnesthesia\(c\)\)/,
  );
});
