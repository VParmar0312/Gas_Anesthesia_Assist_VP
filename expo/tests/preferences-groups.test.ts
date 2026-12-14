// S-057 (owner, run 137): Preferences in five folds, in IA order, with every setting kept.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const src = readFileSync(
  join(__dirname, "..", "app", "(tabs)", "today", "about.tsx"),
  "utf8",
);

test("S-057: the five groups appear in the order You, Appearance, Privacy & suggestions, Data, About", () => {
  const order = [
    "You:",
    "Appearance:",
    "Privacy & suggestions:",
    "Data:",
    "About Gas:",
  ].map((t) => src.indexOf(`title="${t}`));
  for (const i of order) assert.ok(i > 0);
  assert.deepEqual(
    [...order].sort((a, b) => a - b),
    order,
  );
  assert.match(src, /<Accordion title="Image credits"/);
});

test("S-057: no setting removed", () => {
  for (const s of [
    'label="Appearance"',
    'label="Contrast"',
    'label="Glove mode"',
    'label="Slider input"',
    'label="Haptics"',
    'label="Home workspace"',
    'label="How you use Gas"',
    'label="Default view"',
    "<AppLockSettings />",
    "<ShiftReminderSettings />",
    "<AiConsent />",
    "<Recovery />",
    'title="Save local notes"',
    'title="Account (optional): sign in with an email code"',
    'title="Export case backup (JSON)"',
    'title="Export plans and checklists (JSON)"',
    'title="Export case history (CSV)"',
    '<Accordion title="Restore a Gas backup">',
    '<Accordion title="Import case backup">',
    '<Accordion title="Storage recovery">',
    "{judgmentReminder}",
  ])
    assert.ok(src.includes(s), s);
});
