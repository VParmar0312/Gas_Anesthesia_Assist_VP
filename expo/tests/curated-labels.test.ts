/** S-028: section and kind set by hand on the curated checklist items. Presentation only (D-44); synthetic case. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { curatedChecklists } from "../content/caseChecklists";
import {
  hasCheckbox,
  kindFor,
  SECTION_ORDER,
  sectionFor,
} from "../content/caseSections";
import { addChecklist, newCase } from "../content/caseWorkspace";
import { draftFromTemplate } from "../content/acgme/quickLog";
import { answeredStarters as starterTemplates } from "./fixtures/starters";

const items = () =>
  curatedChecklists.flatMap((l) =>
    l.phases.flatMap((p) => p.items.map((i) => ({ list: l, phase: p, i }))),
  );

test("S-028: labelling changed no curated item: still 915 items in 34 lists, text, sources, phase and order as before", () => {
  assert.equal(curatedChecklists.length, 34);
  assert.equal(items().length, 915);
  // sha256 of every item's list id, phase, text and sources in order, taken from the file before S-028 set any label.
  // Y-05b batch 1 (run 146, D-91): nine setup-lap-chole texts reworded with Corrections rows; count, phases, sources
  // and order unchanged (was 5f157610e5508572e696526c08621e903bbf94e208906fb95e1396e08d83843a).
  const h = createHash("sha256");
  for (const { list, phase, i } of items())
    h.update(
      `${list.setupId}\u0000${phase.phase}\u0000${i.text}\u0000${i.sources.join(",")}\n`,
    );
  assert.equal(
    h.digest("hex"),
    "10ac732fe8355347c4c3fff932927da8ffe3ea729df39f68ee3fa86c7a56cc51",
  );
});

test("S-028: every curated item carries a section and a kind, and placement follows them", () => {
  for (const { list, phase, i } of items()) {
    assert.ok(i.section && SECTION_ORDER.includes(i.section), i.text);
    assert.ok(i.section !== "other" && i.section !== "attending", i.text);
    assert.ok(i.kind === "do" || i.kind === "know", i.text);
    const placed = {
      text: i.text,
      phase: phase.phase,
      from: "setup" as const,
      source: list.setupId,
      section: i.section,
      kind: i.kind,
    };
    assert.equal(sectionFor(placed), i.section);
    assert.equal(kindFor(placed), i.kind);
    assert.equal(hasCheckbox(placed), i.kind === "do");
  }
});

test("S-028: a curated list added to a case brings each item's section and kind with it", () => {
  const draft = draftFromTemplate(
    starterTemplates.find((t) => t.id === "gi-mac")!,
    {
      today: "2027-01-10",
      yearInProgram: 2,
      site: "Synthetic General",
      attending: "Dr Test",
    },
  );
  const now = new Date("2027-01-10T12:00:00Z");
  const list = curatedChecklists[0];
  const c = addChecklist(
    newCase("case-s028", draft, "name", "synthetic", now),
    list,
    "Synthetic",
    now,
  ).case;
  const want = list.phases.flatMap((p) => p.items);
  assert.equal(c.checklist.length, want.length);
  c.checklist.forEach((ci, k) => {
    assert.equal(ci.text, want[k].text);
    assert.equal(ci.section, want[k].section);
    assert.equal(ci.kind, want[k].kind);
  });
});
