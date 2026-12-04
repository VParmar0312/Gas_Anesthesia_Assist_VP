import { test } from "node:test";
import assert from "node:assert/strict";
import { caseTypeRooms, caseTypeItems, roomGroups } from "../content/roomSetup";
import { caseSetups } from "../content/caseSetups";
import { sources } from "../content/sources";
import { checklistProgress } from "../content/preparation";

test("M-02 room setup by case type covers the planned case types", () => {
  const ids = caseTypeRooms.map((r) => r.id);
  for (const id of [
    "cardiac",
    "neuro",
    "obstetric",
    "pediatric",
    "thoracic",
    "vascular",
    "trauma",
    "nora",
  ]) {
    assert.ok(ids.includes(id), id);
  }
  assert.equal(new Set(ids).size, ids.length);
});

test("M-02 every case-type room is traceable to cited Jaffe setups", () => {
  for (const room of caseTypeRooms) {
    assert.ok(room.items.length >= 4, room.id);
    assert.ok(room.sources.length > 0, room.id);
    for (const src of room.sources) assert.ok(sources[src], src);
    for (const id of room.setups) {
      const setup = caseSetups.find((s) => s.id === id);
      assert.ok(setup, id);
      assert.ok(
        setup!.sources.some((s) => room.sources.includes(s)),
        `${id} cites ${room.sources.join(", ")}`,
      );
    }
    for (const item of room.items) {
      assert.ok(roomGroups.includes(item.group), item.label);
      assert.ok(item.label.length > 10, item.label);
    }
  }
});

test("M-02 case-type items get stable ids and count toward progress", () => {
  const items = caseTypeItems("thoracic");
  assert.equal(items[0].id, "type-thoracic-0");
  assert.equal(caseTypeItems("unknown").length, 0);
  const session = {
    checked: ["machine", items[0].id],
    custom: [],
    startedAt: new Date().toISOString(),
  };
  const base = checklistProgress(session);
  const withType = checklistProgress(
    session,
    undefined,
    items.map((i) => i.id),
  );
  assert.equal(base.done, 1);
  assert.equal(withType.done, 2);
  assert.equal(withType.total, base.total + items.length);
});
