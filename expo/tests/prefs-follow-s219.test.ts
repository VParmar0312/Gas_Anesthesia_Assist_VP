// S-219: Preferences' Main site and Usual attending follow the store after a recovery (Reset preferences, Restore
// previous preferences, the C-08 erase), so leaving a field later cannot write the old text back. There is no render
// harness, so the wiring is pinned here and scripts/s4-w2-check.js drives the real screen on the web export.
import { test } from "node:test";
import assert from "node:assert/strict";
import { homeDraftsToSave, markTyped } from "../content/onboarding";
import { fileText } from "./helpers/source";

test("S-219: after a recovery both fields take what is stored, their marks and refusal clear, and nothing else does this", () => {
  const prefs = fileText("app/(tabs)/today/about.tsx").replace(/\s+/g, " ");
  const form = prefs.slice(prefs.indexOf("function SettingsForm()"), prefs.indexOf("export default function Settings()"));
  // Through the fields' own setters, then the marks those setters made are dropped. The recovery count alone runs it:
  // an ordinary write (another preference, a save) leaves the text being typed.
  assert.match(
    form,
    /React\.useEffect\(\(\) => \{ let seen = preferencesStore\.recoveries; return preferencesStore\.subscribe\(\(\) => \{ if \(preferencesStore\.recoveries === seen\) return; seen = preferencesStore\.recoveries; const stored = preferencesStore\.snapshot\(\)\.data; setHomeSite\(stored\.homeSite \?\? ""\); setHomeAttending\(stored\.homeAttending \?\? ""\); typed\.current = \{\}; setNameProblem\(null\); \}\); /,
  );
  // The form stays mounted: a remount would fold the groups and lose Recovery's "completed" line.
  assert.match(prefs, /return loaded \? \( <SettingsForm \/> \) : \(/);
});

test("S-219: why the marks are cleared: one made before the recovery would keep the lock from saving what is typed after it", () => {
  const typedBefore = markTyped({}, "homeSite", {}, 0);
  const drafts = { homeSite: "Synthetic North", homeAttending: "" };
  assert.deepEqual(homeDraftsToSave(drafts, {}, markTyped(typedBefore, "homeSite", {}, 1), 1), [], "the old mark stays first");
  assert.deepEqual(homeDraftsToSave(drafts, {}, markTyped({}, "homeSite", {}, 1), 1), ["homeSite"], "cleared, then typed");
});
