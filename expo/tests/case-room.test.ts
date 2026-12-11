import { test } from "node:test";
import assert from "node:assert/strict";
import {
  newCase,
  addRoomChecklist,
  undoEvent,
  undoable,
} from "../content/caseWorkspace";
import type { AcgmeCase } from "../content/acgme/caseModel";
import {
  caseRoomChecklist,
  caseRoomTypes,
  MS_MAIDS,
  ROOM_SOURCE,
  roomPhase,
} from "../content/caseRoom";
import { preparationItems } from "../content/preparation";
import { caseTypeRooms } from "../content/roomSetup";

const now = new Date("2026-12-11T12:00:00Z");
const base = (setupIds: string[] = []) => {
  const c = newCase("case-1", {} as AcgmeCase, "name", "Case", now);
  return { ...c, setupIds };
};

test("E-18: a case with no setup gets the general room items in MS MAIDS order", () => {
  const list = caseRoomChecklist(base());
  assert.deepEqual(
    list.phases.map((p) => p.phase),
    MS_MAIDS.map(roomPhase),
  );
  assert.equal(
    list.phases.flatMap((p) => p.items).length,
    preparationItems.length,
  );
});

test("E-18: a case's setups bring their case type's Jaffe room items, with the type named and its source kept", () => {
  const c = base(["setup-cabg"]);
  assert.deepEqual(
    caseRoomTypes(c).map((r) => r.id),
    ["cardiac"],
  );
  const items = caseRoomChecklist(c).phases.flatMap((p) => p.items);
  const cardiac = caseTypeRooms.find((r) => r.id === "cardiac")!;
  assert.equal(items.length, preparationItems.length + cardiac.items.length);
  const typed = items.filter((i) => i.text.endsWith(" · Cardiac (bypass)"));
  assert.equal(typed.length, cardiac.items.length);
  assert.ok(typed.every((i) => i.sources.join() === "jaffe6-6.1"));
  // Every case-type room maps into the seven letters.
  for (const r of caseTypeRooms) {
    const l = caseRoomChecklist(base(r.setups)).phases.flatMap((p) => p.items);
    assert.equal(l.length, preparationItems.length + r.items.length, r.id);
  }
});

test("E-18: added like attending preferences: setup ids untouched, no doubles, one undo takes them off", () => {
  const c = base(["setup-cesarean"]);
  const r = addRoomChecklist(c, caseRoomChecklist(c), now);
  assert.ok(r.added > preparationItems.length);
  assert.deepEqual(r.case.setupIds, ["setup-cesarean"]);
  assert.ok(r.case.checklist.every((i) => i.source === ROOM_SOURCE));
  assert.equal(
    addRoomChecklist(r.case, caseRoomChecklist(r.case), now).added,
    0,
  );
  const u = undoable(r.case);
  assert.equal(u.length, 1);
  const back = undoEvent(r.case, u[0], now);
  assert.equal(back.checklist.length, 0);
});
