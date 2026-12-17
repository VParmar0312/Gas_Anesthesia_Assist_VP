/**
 * S-004 (spec 05 §5 (b)): tool chips on single to-do items (content/itemTools.ts). The links are authored, so the
 * tests check that they still match the hand labels, that each key is a line some setup still has, and the rules
 * for which items may carry a chip. Synthetic cases only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { checklistsForLabel } from "../content/boardChecklists";
import { checklistFor } from "../content/caseChecklists";
import { catalog } from "../content/catalog";
import { startFromText, type GasCase } from "../content/caseWorkspace";
import {
  caseItemTools,
  ITEM_TOOLS,
  ITEM_TOOLS_MAX,
  itemToolIds,
} from "../content/itemTools";
import { toolDefinitions } from "../content/tools";

const fixture = JSON.parse(
  fs.readFileSync(
    path.join(__dirname, "fixtures", "item-tool-labels.json"),
    "utf8",
  ),
) as {
  items: { setup: string; phase: string; text: string; tool: string | null }[];
};
const now = new Date("2026-12-11T12:00:00Z");
const mk = (board: string, plan = ""): GasCase => {
  const c = startFromText(
    board,
    "2026-12-12",
    { yearInProgram: 1, site: "Main OR" },
    [],
    "case-1",
    now,
    checklistFor,
    (s) => s,
    (l) => checklistsForLabel(l).map((k) => k.setupId),
  )!.case;
  c.planText = plan;
  return c;
};
const setupItem = (text: string) =>
  ({
    text,
    done: false,
    from: "setup",
    phase: "x",
    source: "setup-x",
  }) as const;

test("S-004 item chips: the links agree with every hand label (92 linked, 31 left out)", () => {
  assert.equal(fixture.items.length, 123);
  let linked = 0;
  for (const l of fixture.items) {
    const got = itemToolIds(setupItem(l.text));
    assert.deepEqual(got, l.tool ? [l.tool] : [], `${l.setup} · ${l.text}`);
    if (l.tool) linked++;
  }
  assert.equal(linked, 92);
});

test("S-004 item chips: every key is a line a setup checklist still holds, and every tool opens in place", () => {
  const lines = new Set<string>();
  for (const e of catalog.filter((x) => x.id.startsWith("setup-")))
    for (const ph of checklistFor(e.id)?.phases ?? [])
      for (const it of ph.items) lines.add(it.text);
  for (const [text, ids] of ITEM_TOOLS) {
    assert.ok(lines.has(text), `no setup holds: ${text}`);
    assert.ok(ids.length >= 1 && ids.length <= ITEM_TOOLS_MAX, text);
    for (const id of ids)
      assert.ok(
        toolDefinitions.some((d) => d.id === id),
        `${id} is not a calculator`,
      );
  }
  assert.equal(ITEM_TOOLS_MAX, 2);
});

test("S-004 item chips: only a setup's own line as written; never an edit, a suggestion or the resident's own", () => {
  const text = "Massive transfusion protocol if uncontrolled";
  assert.deepEqual(itemToolIds(setupItem(text)), ["mtp-tally"]);
  assert.deepEqual(itemToolIds({ ...setupItem(text), edited: true }), []);
  assert.deepEqual(itemToolIds({ ...setupItem(text), suggested: true }), []);
  assert.deepEqual(itemToolIds({ ...setupItem(text), from: "mine" }), []);
  assert.deepEqual(itemToolIds(setupItem(`${text}.`)), []);
});

test("S-004 item chips: keyed by the item, so the resident's own line with the same words gets none", () => {
  const c = mk("0900 Cataract MAC", "78 yo M");
  const k = c.checklist.findIndex((i) => ITEM_TOOLS.has(i.text));
  assert.ok(k >= 0);
  const mine = {
    ...c,
    checklist: [
      ...c.checklist,
      { ...c.checklist[k], from: "mine" as const, source: "mine" },
    ],
  };
  const m = caseItemTools(mine);
  assert.ok(m.has(k));
  assert.equal(m.has(mine.checklist.length - 1), false);
  const edited = {
    ...c,
    checklist: c.checklist.map((i, n) =>
      n === k ? { ...i, edited: true } : i,
    ),
  };
  assert.equal(caseItemTools(edited).has(k), false);
});

test("S-004 item chips: a bariatric case shows Airway, STOP-Bang and Lung-protective on their own lines", () => {
  const c = mk(
    "0730 Lap sleeve gastrectomy GA",
    "45 yo F, 140 kg, 165 cm. Snores.",
  );
  const m = caseItemTools(c);
  const byTool = [...m.values()].flat().map((t) => t.id);
  assert.deepEqual(byTool.sort(), [
    "airway-assessment",
    "lung-protective",
    "stop-bang",
  ]);
  for (const ts of m.values())
    for (const t of ts) {
      assert.equal(t.reason, "item");
      assert.ok(t.name.length <= 16, t.name);
    }
});

test("S-004 item chips: a child's case gets the pediatric fluid tool with its weight, and no adult-only tool", () => {
  const child = mk("0800 Hypospadias repair GA", "4 yo M, 18 kg. Healthy.");
  const [fluids] = [...caseItemTools(child).values()].flat();
  assert.equal(fluids.id, "peds-fluids");
  assert.equal(fluids.detail, "18 kg");
  // Open gastric bypass lists lean-body-weight dosing (Body size, an adult tool): on a child's case, no chip.
  const adult = mk("1100 Open gastric bypass GA", "45 yo M 160 kg 175 cm");
  const kid = mk("1100 Open gastric bypass GA", "8 yo M 60 kg");
  const ids = (c: GasCase) =>
    [...caseItemTools(c).values()].flat().map((t) => t.id);
  assert.ok(ids(adult).includes("body"));
  assert.deepEqual(ids(kid), []);
});
