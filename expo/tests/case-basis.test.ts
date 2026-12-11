import { test } from "node:test";
import assert from "node:assert/strict";
import {
  newCase,
  addChecklist,
  addRoomChecklist,
  isGasCases,
  undoEvent,
  undoable,
  type GasCase,
} from "../content/caseWorkspace";
import type { AcgmeCase } from "../content/acgme/caseModel";
import { parseBoard, planFromLines } from "../content/acgme/board";
import { checklistFor } from "../content/caseChecklists";
import { caseRoomChecklist } from "../content/caseRoom";
import { itemBasis } from "../content/caseBasis";

const now = new Date("2026-12-11T12:00:00Z");
const base = (): GasCase => {
  const c = newCase("case-1", {} as AcgmeCase, "name", "Case", now);
  return { ...c, draft: { ...c.draft, attending: "Attending A" } };
};

test("E-14: a setup item says which words brought it in and its source", () => {
  const list = checklistFor("setup-cabg")!;
  const c = addChecklist(base(), list, "CABG", now, "CABG x3").case;
  assert.ok(c.checklist.length > 0);
  const b = itemBasis(c, c.checklist[0]);
  assert.match(b, /^From “CABG x3” → .+ setup · .*Jaffe 6e/);
  // A stored case with a trigger still loads; a trigger that is not text does not.
  const [p] = planFromLines(
    parseBoard("0730 CABG x3 62 yo M GA", []),
    "2026-12-12",
    {
      yearInProgram: 1,
      site: "Main OR",
    },
  );
  const real = addChecklist(
    newCase("case-2", p.draft, "board", "x", now),
    list,
    "CABG",
    now,
    "CABG x3",
  ).case;
  assert.ok(isGasCases([real]));
  assert.ok(
    !isGasCases([
      { ...real, history: real.history.map((h) => ({ ...h, trigger: 3 })) },
    ]),
  );
  // Without a recorded trigger (cases saved before E-14) the setup and source still show.
  const old = addChecklist(base(), list, "CABG", now).case;
  assert.doesNotMatch(itemBasis(old, old.checklist[0]), /^From/);
  assert.match(itemBasis(old, old.checklist[0]), /setup · .*Jaffe 6e/);
});

test("E-14: every other kind of item names its basis", () => {
  const c = base();
  const mk = (from: GasCase["checklist"][number]["from"], extra = {}) => ({
    text: "x",
    done: false,
    from,
    phase: "p",
    ...extra,
  });
  assert.equal(itemBasis(c, mk("mine", { source: "mine" })), "Your own item");
  assert.equal(itemBasis(c, mk("plan")), "Your plan, in your words");
  assert.equal(
    itemBasis(c, mk("attending", { source: "attending:attending a" })),
    "Attending A's saved preferences",
  );
  assert.match(itemBasis(c, mk("plan", { suggested: true })), /^Suggested/);
  const r = addRoomChecklist(
    { ...c, setupIds: ["setup-cabg"] },
    caseRoomChecklist({ ...c, setupIds: ["setup-cabg"] }),
    now,
  ).case;
  const bases = new Set(r.checklist.map((i) => itemBasis(r, i)));
  assert.deepEqual([...bases].sort(), [
    "Room setup for cardiac (bypass) cases · Jaffe 6e 6.1",
    "Room setup, every case (MS MAIDS)",
  ]);
  for (const i of [...r.checklist, ...c.checklist])
    assert.notEqual(itemBasis(r, i), "Added to this case");
});

test("E-14: once its input is undone, a source's trigger is no longer quoted", () => {
  const list = checklistFor("setup-cabg")!;
  let c = addChecklist(base(), list, "CABG", now, "CABG x3").case;
  const ticked = {
    ...c,
    checklist: c.checklist.map((i, k) => (k === 0 ? { ...i, done: true } : i)),
  };
  c = undoEvent(ticked, undoable(ticked)[0], now);
  assert.equal(c.checklist.length, 1, "the ticked item stays");
  assert.doesNotMatch(itemBasis(c, c.checklist[0]), /^From/);
});
