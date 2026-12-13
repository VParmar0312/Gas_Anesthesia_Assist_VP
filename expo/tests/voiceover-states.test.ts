import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

// B-10 (116th run): the v1 screens' Pressables had no role (120 of 125 focusable controls on six routes in the web
// export) and no checked, selected or expanded state, so VoiceOver read a tab, a sex choice or a LEMON item as plain
// text. Every Pressable on those screens now names a role; one that shows a state (an "Active" style, a check mark or
// a fold-out) also reports it.
const dir = path.join(__dirname, "..", "app", "appstore");
const files = ["calculators.tsx", "airway.tsx", "pediatric.tsx", "references.tsx", "crisis/index.tsx", "crisis/[protocolId].tsx"];

function pressables(src: string): string[] {
  // The opening tag runs to its first onPress, which every Pressable on these screens has.
  return src
    .split("<Pressable")
    .slice(1)
    .map((s) => s.slice(0, s.indexOf("onPress")));
}

test("B-10: every Pressable on the v1 screens names a role", () => {
  for (const f of files) {
    const tags = pressables(fs.readFileSync(path.join(dir, f), "utf8"));
    assert.ok(tags.length > 0, f);
    tags.forEach((t, i) => assert.match(t, /accessibilityRole="(button|checkbox)"/, `${f} Pressable ${i + 1}`));
  }
});

test("B-10: a v1 control that shows a state reports it", () => {
  for (const f of files) {
    for (const t of pressables(fs.readFileSync(path.join(dir, f), "utf8"))) {
      if (!/Active\]|Active,|=== selected &&|isDone|expanded/.test(t)) continue;
      assert.match(t, /accessibilityState=\{\{ (selected|checked|expanded)/, `${f}: ${t.slice(0, 80)}`);
      assert.match(t, /aria-(pressed|checked|expanded)=/, `${f}: web state`);
      if (/accessibilityRole="checkbox"/.test(t)) assert.match(t, /checked/, `${f}: a checkbox reports checked`);
    }
  }
});

test("B-10: Show/Hide buttons report expanded through the shared Button", () => {
  const ui = fs.readFileSync(path.join(__dirname, "..", "components", "ui", "index.tsx"), "utf8");
  assert.match(ui, /accessibilityState=\{\{ disabled, selected, expanded \}\}/);
  assert.match(ui, /aria-expanded=\{expanded\}/);
  const uses: [string, string][] = [
    [path.join("app", "file", "[id].tsx"), "expanded={showPage}"],
    [path.join("features", "case", "CasePage.tsx"), "expanded={picking}"],
    [path.join("features", "LogNotices.tsx"), "expanded={showMismatches}"],
  ];
  for (const [f, s] of uses) assert.ok(fs.readFileSync(path.join(__dirname, "..", f), "utf8").includes(s), f);
});
