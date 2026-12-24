// Y-11c / S-052: swipe is a shortcut on rows; every swipe action is also a tap (B-10). Synthetic data only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  SWIPE_THRESHOLD,
  swipeResult,
  wantsSwipe,
} from "../components/flow/model";

const read = (...p: string[]) =>
  readFileSync(join(__dirname, "..", ...p), "utf8");

test("Y-11c: only a clearly sideways drag toward a side with an action is a swipe", () => {
  const both = { left: true, right: true };
  assert.equal(wantsSwipe(30, 5, both), true);
  assert.equal(wantsSwipe(-30, 5, both), true);
  assert.equal(wantsSwipe(10, 0, both), false, "12 px or less is a tap");
  assert.equal(
    wantsSwipe(30, 20, both),
    false,
    "a diagonal drag stays a scroll",
  );
  assert.equal(
    wantsSwipe(30, 5, { left: true, right: false }),
    false,
    "no action on that side",
  );
});

test("Y-11c: a swipe runs its action only past the threshold", () => {
  const both = { left: true, right: true };
  assert.equal(SWIPE_THRESHOLD, 72);
  assert.equal(swipeResult(72, both), "right");
  assert.equal(swipeResult(-72, both), "left");
  assert.equal(swipeResult(71, both), null);
  assert.equal(swipeResult(-200, { left: false, right: true }), null);
});

test("Y-11c: the swipe panels are hidden from VoiceOver and hold no buttons (the tap path is the accessible one)", () => {
  const src = read("components", "flow", "SwipeRow.tsx");
  assert.match(src, /accessibilityElementsHidden/);
  assert.match(src, /importantForAccessibility="no-hide-descendants"/);
  assert.doesNotMatch(src, /Pressable|Button/);
  // B-06i: Reanimated stays out of the bundle
  assert.doesNotMatch(
    src,
    /from "react-native-(reanimated|worklets|gesture-handler)/,
  );
});

test("S-052: every swipe action on a case item has a tap twin on the same screen (B-10)", () => {
  const src = read("features", "CaseSections.tsx");
  assert.match(src, /<SwipeRow/);
  assert.match(src, /label: "Edit", onAction: \(\) => startEdit\(it\.k\)/);
  assert.match(src, /label: "Delete", onAction: \(\) => remove\(it\.k\)/);
  // the tap twins
  assert.match(src, /onPress=\{\(\) => startEdit\(it\.k\)\}/);
  assert.match(src, /onPress=\{\(\) => remove\(it\.k\)\}/);
  // suggested items are accepted or dismissed, never swiped
  assert.match(src, /enabled=\{it\.provenance !== "suggested"/);
});

test("Y-11c: a Log history row swipes to Repeat and Delete, and both are buttons on the row (B-10)", () => {
  const src = read("features", "CaseList.tsx");
  assert.match(src, /<SwipeRow/);
  assert.match(src, /label: "Repeat", onAction: \(\) => repeat\(c\)/);
  assert.match(
    src,
    /label: "Delete",\s*onAction: \(\) => void remove\(c\)\.catch\(notDeleted\)/,
  );
  assert.match(src, /title=\{`Repeat \$\{c\.caseId\}`\}/);
  assert.match(src, /title=\{`Delete \$\{c\.caseId\}`\}/);
  // S-374: a case's buttons sit closer to its own card (4) than to the next case's (20), outside the swiped card.
  assert.match(src, /<View key=\{c\.caseId\} style=\{\{ gap: 4, marginTop: 20 \}\}>\s*<SwipeRow\s+radius=\{22\}/);
  assert.ok(src.indexOf("</SwipeRow>") < src.indexOf("title={`Delete ${c.caseId}`}"));
});
