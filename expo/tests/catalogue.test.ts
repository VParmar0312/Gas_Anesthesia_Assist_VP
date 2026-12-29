/** Y-10 / B-15: the component catalogue (app/catalogue.tsx) shows every shared component the UI kit exports. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { FEATURES } from "./helpers/source";

const root = join(__dirname, "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");
// Layout plumbing, hooks and helpers are not components to show on their own.
// BarBack is the bar's Back, which Screen draws on this page too (S-667). Answers is Choice's `answers` variant (C2.2),
// asserted below in the two states it has that no other control has. C2.5 (T-C2.5), table procedure: SystemItems is the same
// bar's items on an iPhone, which Screen draws on this page too. C3.2 (T-C3.2), table procedure: Pressable (S-443: moved into the
// kit's folder, unchanged) is the bare touch under PressableScale, which is shown; MessageFooter is ScreenFooter for a message,
// whose fade MotionLeave shows.
const NOT_SHOWN = new Set(["Screen", "ScrollView", "BarBack", "SystemItems", "Answers", "ScreenFooter", "MessageFooter", "Pressable", "Txt", "CitationPanel"]);

test("every exported UI component appears in the catalogue", () => {
  // C3.1: the named motions are one section of the page, in a file of its own.
  assert.match(read("app/catalogue.tsx"), /<Accordion title="Named motions">\s*<MotionCatalogue \/>/);
  // C3.2: the touch language is another.
  assert.match(read("app/catalogue.tsx"), /<Accordion title="Touch">\s*<TouchCatalogue \/>/);
  const page = read("app/catalogue.tsx") + read("features/dev/MotionCatalogue.tsx") + read("features/dev/TouchCatalogue.tsx");
  const exported = [
    ...FEATURES.kit,
    "components/ui/clinical.tsx",
  ].flatMap((f) =>
    [...read(f).matchAll(/^export function ([A-Z]\w*)/gm)].map((m) => m[1]),
  );
  const missing = exported.filter(
    (n) => !NOT_SHOWN.has(n) && !new RegExp(`<${n}[\\s>]`).test(page),
  );
  assert.deepEqual(missing, []);
  assert.match(page, /<AdaptiveSlider[\s>]/);
  assert.match(page, /<EntryRow[\s>]/);
  assert.match(page, /<Choice label="Question not answered" answers /);
  assert.match(page, /<Choice label="Question answered" answers /);
});

test("the catalogue shows each component's states", () => {
  const page = read("app/catalogue.tsx");
  for (const state of [
    " subtle ",
    " danger ",
    " selected ",
    " disabled ",
    " fill ",
    "Notice error",
    " checked=",
  ])
    assert.ok(page.includes(state), `catalogue lacks ${state.trim()}`);
});

test("packet 002: every Flowline component appears in the catalogue, one per file", () => {
  const page = read("app/catalogue.tsx");
  const index = read("components/flow/index.ts");
  const names = [...index.matchAll(/^export \{ (\w+) \} from "\.\/(\w+)";/gm)];
  assert.ok(names.length >= 9);
  for (const [, name, file] of names) {
    assert.equal(name, file, "one component per file, named for it");
    assert.match(page, new RegExp(`<${name}[\\s>]`), `catalogue lacks ${name}`);
  }
  for (const state of [
    "onAccept=",
    "onDismiss=",
    'kind="know"',
    " differ",
    'needs="',
    'size="hero"',
    'size="compact"',
    'stage="toFinish"',
    "defaultOpen",
    "multi: true",
    "problem=",
    "missing: true",
    "faults=",
  ])
    assert.ok(page.includes(state), `catalogue lacks ${state}`);
});
