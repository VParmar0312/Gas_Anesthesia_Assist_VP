/** Y-03 heuristic review: consistency findings that code can hold (ops/audits/2026-12-11-y03-heuristic-review.md). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { textOf, whereIs } from "./helpers/source";

const root = join(__dirname, "..");
const read = (p: string) => textOf(p);
/** The opening <Screen …> tag of a file, props included. */
const screenTag = (src: string) => src.match(/<Screen\b[\s\S]*?>/)?.[0] ?? "";

test("tab roots carry no Back button (Apple HIG: a tab's root has no back)", () => {
  for (const f of ["today", "log", "or", "discovery"]) {
    const tag = screenTag(read(f));
    assert.ok(tag, `${f} renders a Screen`);
    assert.doesNotMatch(tag, /\bback\b/, `${f}: tab root with a Back button`);
  }
});

test("Plan and Library each have their own title and share no subtitle", () => {
  // S-221: Plan no longer embeds the Library page, so Library's frame is its title alone, with no words for Plan.
  const src = read("discovery");
  assert.match(src, /<Screen title="Library">/);
  assert.doesNotMatch(src, /title === "Plan"|Equipment, context and a shared plan/);
  assert.match(read("plan"), /title="Plan"/);
});

test("one name for the reading view: View, Quick or In-depth, on every page", () => {
  const files: string[] = [];
  const walk = (d: string) =>
    readdirSync(join(root, d)).forEach((n) => {
      const p = join(d, n);
      if (statSync(join(root, p)).isDirectory()) walk(p);
      else if (p.endsWith(".tsx")) files.push(p);
    });
  ["app", "features", "components"].forEach(walk);
  for (const f of files) {
    if (f.startsWith(join("app", "appstore"))) continue; // v1.0.0 screens keep their own words (D-12)
    assert.doesNotMatch(read(f), /label="Reading depth"/, f);
    assert.doesNotMatch(read(f), /options=\{\["quick", "learn"\]\}/, f);
  }
});

test("stack screens: Back and Crisis share the stack's bar; a crisis protocol has no Crisis button", () => {
  // U1.8 (Y-11): the bar replaces the in-page top row. Its one Back (where onBack decides, or the screen is first in
  // its own stack, so the stack draws none) calls onBack, else closes the copy of the tabs that Crisis opened over a
  // tool, drug or case page (S-314), else steps back, else opens the start; the system Back and
  // swipe-back step aside only for onBack. Crisis stays on the right, one button in one style.
  const ui = read(whereIs("navigation.setOptions(", "kit")[0]);
  const bar = ui.slice(ui.indexOf("headerBackVisible"), ui.indexOf('accessibilityRole="header"'));
  assert.match(
    bar,
    // C2.5 (T-C2.5, S-838), table procedure: was `!onBack` and the steps inside BarBack's press; a tab's root has no system
    // Back, and the steps are one function, the native Back item's too.
    /headerBackVisible: !hasOnBack && !tabRoot,\s*gestureEnabled: !hasOnBack,\s*headerLeft:[\s\S]*<BarBack onPress=\{\(\) => leaveRef\.current\(\)\} \/>[\s\S]*crisis && headerCrisisOnRoot\(pathname\) && \([\s\S]*title="Crisis"/,
  );
  assert.match(
    ui,
    /const leave = \(\) =>\s*onBack\s*\? onBack\(\)\s*: \(firstInStack && closeTabsCopy\(navigation\)\) \|\| \(router\.canGoBack\(\) \? router\.back\(\) : router\.replace\("\/"\)\);/,
  );
  assert.match(ui, /const hasOnBack = onBack !== undefined;/);
  assert.match(ui, /leaveRef\.current = leave;/);
  assert.match(ui, /const tabRoot = !back && \(openedOn === "\/" \|\| \(TAB_ROOTS as readonly string\[\]\)\.includes\(openedOn\)\);/);
  // The fallback asks this stack alone: canGoBack() bubbles to the tabs and would hide Back on a screen opened first in
  // another tab's stack (Plan > Crisis to /or/crisis).
  assert.match(ui, /const ownBack = !!onBack \|\| \(back && firstInStack\);/);
  // C3.6d (S-255), table procedure: was `navigation.getState()` read while drawing, of which React Navigation warns. The same
  // question of the same stack, by its hook, asked of this page's own key.
  assert.match(ui, /const under = useAnotherUnder\(useRoute\(\)\.key\);\s*return <Page \{\.\.\.props\} under=\{under\} \/>;/);
  assert.match(ui, /const firstInStack = !under;/);
  assert.match(read("components/ui/StackPlace.ts"), /useNavigationState\(\(stack\) => stack\.routes\.findIndex\(\(r\) => r\.key === key\) > 0\)/);
  assert.doesNotMatch(ui, /navigation\.canGoBack\(\)/);
  assert.equal((read("kit").match(/accessibilityLabel="Back"/g) ?? []).length, 1, "one Back button, in the bar (BarBack)");
  assert.match(read("components/ui/BarBack.tsx"), /accessibilityLabel="Back"[\s\S]*onPress=\{onPress\}/);
  // One Crisis button in one style (subtle rose, bar height) on tab roots and stack screens, as in the v1 stack's bar.
  assert.equal((read("kit").match(/title="Crisis"/g) ?? []).length, 1, "one Crisis button in the bar");
  assert.match(read("kit"), /title="Crisis"\s+subtle\s+danger\s+onPress=\{\(\) => router\.push\("\/\(tabs\)\/or\/crisis"\)\}\s+bar\s/);
  assert.match(read("app/appstore/_layout.tsx"), /<Button\s+title="Crisis"\s+subtle\s+danger\s+onPress=\{\(\) => router\.push\("\/\(tabs\)\/or\/crisis"\)\}\s+bar\s/);
  assert.doesNotMatch(read("kit"), /GAS \/ COMPANION/);
  assert.doesNotMatch(read("kit"), /‹ Back/);
  assert.match(read("app/(tabs)/or/crisis/[protocolId].tsx"), /<Screen title=\{entry\.title\} back crisis=\{false\}>/);
});

test("Y-03f, S-006: Today carries no tagline at all; the date is its title (packet 006 removed the tagline)", () => {
  const today = read("today");
  assert.doesNotMatch(today, /thoughtfully within reach/);
  assert.match(today, /<Screen title=\{dayTitle\(today\)\}>/);
});
