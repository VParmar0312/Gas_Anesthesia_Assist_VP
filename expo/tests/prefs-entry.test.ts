// S-049 (owner, run 136): one way into Preferences from every tab root, and Back returns to that tab.
import { test } from "node:test";
import assert from "node:assert/strict";
import { source } from "./helpers/source";
import { headerPrefsOnRoot, prefsBackTarget, TAB_ROOTS } from "../content/routes";

test("S-049: Back from Preferences goes to the tab that opened it; anything else keeps the normal Back", () => {
  assert.deepEqual(
    [...TAB_ROOTS],
    ["/today", "/plan", "/or", "/log", "/library"],
  );
  assert.equal(prefsBackTarget("/plan"), "/plan");
  assert.equal(prefsBackTarget("/library"), "/library");
  assert.equal(
    prefsBackTarget("/today"),
    undefined,
    "Today is Preferences' own stack: plain Back",
  );
  assert.equal(prefsBackTarget("/case/case-1"), undefined);
  assert.equal(prefsBackTarget("https://example.com"), undefined);
  assert.equal(prefsBackTarget(undefined), undefined);
});

test("run 139: Back from Preferences opened on /or/tools returns to Tools, not to Today", () => {
  assert.equal(prefsBackTarget("/or/tools"), "/or/tools");
  assert.equal(prefsBackTarget("/today/about"), undefined);
  assert.equal(prefsBackTarget("/or/crisis/MH-1"), undefined, "ids keep the normal Back");
  assert.equal(prefsBackTarget("/orange"), undefined);
});

test("S-049, U2.6: every tab root header but Today's has a labelled Preferences button, 44 pt or larger", () => {
  const ui = source("kit");
  assert.match(
    ui,
    /\{!back && headerPrefsOnRoot\(pathname\) && \(\s*<PressableScale\s*accessibilityRole="button"\s*accessibilityLabel="Preferences"/,
  );
  // U2.6 (S-006): Today's one way in is its foot button, so its header has no gear; every other root keeps it.
  assert.equal(headerPrefsOnRoot("/today"), false);
  assert.equal(headerPrefsOnRoot("/"), false);
  for (const root of ["/plan", "/or", "/log", "/library", "/or/tools"])
    assert.equal(headerPrefsOnRoot(root), true, root);
  assert.match(ui, /minWidth: 44,\s*minHeight: 44/);
  assert.match(ui, /params: \{ from: pathname \}/);
});
