/** S-046 review fixes: findings from the code review of S-046. Synthetic data only. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  addPhase,
  listUsage,
  newChecklist,
  removeItem,
} from "../content/myChecklists";

const now = new Date("2026-12-15T12:00:00Z");

test("removing an item keeps an empty phase the resident just added; only the emptied phase goes", () => {
  const l = newChecklist("Synthetic", "Before:\nSuction on\nWarmer\nInduction:\nVL ready", "my-r", now).list;
  const withEmpty = addPhase(l, "After", now).list;
  const r = removeItem(withEmpty, 0, 0, now);
  assert.deepEqual(r.phases.map((p) => p.phase), ["Before", "Induction", "After"]);
  const r2 = removeItem(withEmpty, 1, 0, now);
  assert.deepEqual(r2.phases.map((p) => p.phase), ["Before", "After"], "the phase that lost its last item goes");
});

test("usage date without a case date is the phone's calendar day, not the UTC day", () => {
  const tz = process.env.TZ;
  process.env.TZ = "America/Los_Angeles";
  try {
    // 03:00 UTC on 10 Dec is the evening of 9 Dec in Los Angeles.
    const u = listUsage("my-1", [{ createdAt: "2026-12-10T03:00:00Z", checklist: [{ source: "my:my-1" }] }]);
    assert.deepEqual(u, { count: 1, last: "2026-12-09" });
  } finally {
    if (tz === undefined) delete process.env.TZ;
    else process.env.TZ = tz;
  }
});

test("a Move closes the open item editor (it is tracked by position) and a phase move clears the add fields", () => {
  const src = readFileSync(join(__dirname, "..", "app", "my-checklists", "[id].tsx"), "utf8");
  const handlers = [...src.matchAll(/onPress=\{\(\) => \{((?:(?!onPress)[\s\S])*?)void save\(\(l\) => (moveItem|movePhase)\(/g)];
  assert.equal(handlers.length, 4, "four Move handlers, each a block that runs before the save");
  for (const h of handlers) {
    assert.match(h[1], /setItem\(null\)/, `${h[2]} closes the editor`);
    if (h[2] === "movePhase") assert.match(h[1], /setDraft\(\{\}\)/, "phase move clears add fields");
  }
});
