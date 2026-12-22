/**
 * S-231: links that arrive while the native Start a case sheet is up. A link to the sheet itself switches its mode and
 * keeps the way out, so the next link (a crisis page) still leaves; log mode then starts on Today and an untouched
 * sheet is no draft. Synthetic text and fixed dates only.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { redirectSystemPath } from "../app/+native-intent";
import { heldCapture, holdCapture, releaseCapture } from "../content/captureHold";
import { captureWhen, OTHER_DAY, seedDay, startOption, switchDay } from "../content/captureWhen";
import { serviceDay } from "../content/serviceDay";
import {
  capturePage,
  openFromRoot,
  registerSheetLeave,
  sheetTakesLink,
  staysOnCapture,
} from "../content/sheetOpener";
import { fileText } from "./helpers/source";

const T = "2026-12-19";
const YESTERDAY = "2026-12-18";
const TOMORROW = "2026-12-20";
const noop = () => {};

test("S-231: two links in a row both leave the sheet, until it closes", () => {
  const left: string[] = [];
  const pushed: string[] = [];
  const cleanup = registerSheetLeave((h) => left.push(h));
  const warm = (path: string) => redirectSystemPath({ path, initial: false });
  assert.equal(warm("gas-anesthesia://capture?mode=log"), null);
  assert.equal(warm("gas-anesthesia://or/crisis/mh"), null);
  openFromRoot({ push: (h) => pushed.push(h) }, "/shift");
  assert.deepEqual(left, ["/capture?mode=log", "/or/crisis/mh", "/shift"]);
  assert.deepEqual(pushed, []);
  cleanup();
  assert.equal(sheetTakesLink("/or/crisis/mh"), false);
  assert.equal(warm("gas-anesthesia://or/crisis/mh"), "/or/crisis/mh");
});

test("S-231: only a link to the same capture page stays on the sheet; crisis and another case's sheet leave it", () => {
  for (const href of ["/capture", "/capture/", "/capture?mode=log", "/capture?mode=board&into="])
    assert.equal(staysOnCapture(href, undefined), true, href);
  assert.equal(staysOnCapture("/capture?into=case-1&mode=plan", "case-1"), true);
  // The typed text belongs to one case: a link for another one leaves, so the draft is held for its own page.
  assert.equal(staysOnCapture("/capture?mode=log", "case-1"), false);
  assert.equal(staysOnCapture("/capture?into=case-2", "case-1"), false);
  assert.equal(staysOnCapture("/capture?into=case-1", undefined), false);
  for (const href of ["/or/crisis/mh", "/(tabs)/or/crisis", "/", "/captures", "/log?next=/capture", "/case/new"])
    assert.equal(staysOnCapture(href, undefined), false, href);
});

test("S-231: a link that stays on the sheet keeps the page's key, so its typed text is not remounted away", () => {
  // React remounts on any key change, and a missing key and "" are different keys; the router gives `into=` as "".
  for (const open of [undefined, "", "case-1"])
    for (const next of [undefined, "", "case-1", "case-2"]) {
      const href = next === undefined ? "/capture?mode=log" : `/capture?mode=log&into=${next}`;
      assert.equal(staysOnCapture(href, open), capturePage(open) === capturePage(next), `${open} to ${href}`);
    }
  assert.equal(capturePage(undefined), "");
  assert.equal(staysOnCapture("/capture?mode=board&into=", undefined), true);
  assert.equal(staysOnCapture("/capture?mode=log", ""), true);
  // The page's key is that same id, never the raw parameter.
  assert.match(
    fileText("features/capture/CaptureSheet.tsx"),
    /<CapturePage key=\{nativeSheetOn\(Platform\.OS, NATIVE_SHEET\) \? capturePage\(into\) : undefined\} \/>/,
  );
});

/** The day the sheet shows after opening in `from` (optionally a picked day) and then switching to `to`. */
function dayAfter(from: string | undefined, to: string | undefined, o: { picked?: string; typed?: boolean } = {}) {
  const first = serviceDay(T, o.picked ?? seedDay(from, T)).date;
  return switchDay(from, to, T, first, !!o.typed) ?? first;
}

test("S-231: switched to log mode the sheet starts on Today, with the chips of a fresh log sheet, and is no draft", () => {
  const fresh = captureWhen(T, serviceDay(T, seedDay("log", T)).date, noop, noop);
  for (const from of [undefined, "plan", "board"]) {
    const row = captureWhen(T, dayAfter(from, "log"), noop, noop);
    assert.equal(row.value, "Today", `from ${from}`);
    assert.deepEqual(row.options, fresh.options, `from ${from}`);
    assert.equal(row.options[2], OTHER_DAY);
    // draftDirty with no text is `choice.value !== startOption(mode)`.
    assert.equal(row.value, startOption("log"));
  }
  // Typing kept Tomorrow, but nobody chose it: log mode still starts on Today.
  assert.equal(dayAfter(undefined, "log", { typed: true }), T);
});

test("S-231: a day the resident picked stays through a mode switch", () => {
  assert.equal(dayAfter(undefined, "log", { picked: YESTERDAY }), YESTERDAY);
  assert.equal(dayAfter(undefined, "log", { picked: "2026-12-13" }), "2026-12-13");
  assert.equal(dayAfter("log", undefined, { picked: YESTERDAY }), YESTERDAY);
});

test("S-231: back from log mode an untouched sheet is on Tomorrow and no draft; a typed draft keeps its day", () => {
  const day = dayAfter("log", undefined);
  assert.equal(day, TOMORROW);
  assert.equal(captureWhen(T, day, noop, noop).value, startOption(undefined));
  assert.equal(dayAfter("log", "plan", { typed: true }), T);
  // Modes that start on the same day move nothing, so an untouched sheet still follows the clock.
  assert.equal(switchDay(undefined, "board", T, TOMORROW, false), undefined);
  assert.equal(switchDay("log", "log", T, T, false), undefined);
});

test("S-231: a typed draft stays through a link to the sheet, and is held and given back around a crisis link", () => {
  releaseCapture("");
  const went: string[] = [];
  const text = "lap chole";
  // What CaseEditorSheet's openLink does with the page's two callbacks (pinned in the next test).
  const cleanup = registerSheetLeave((h) => {
    if (!staysOnCapture(h, undefined)) holdCapture({ into: "", text, date: T });
    went.push(h);
  });
  redirectSystemPath({ path: "gas-anesthesia://capture?mode=log", initial: false });
  // Nothing was held: the draft is still on the page, so a later Start a case would not offer it a second time.
  assert.equal(heldCapture(""), undefined);
  redirectSystemPath({ path: "gas-anesthesia://or/crisis/mh", initial: false });
  cleanup();
  assert.deepEqual(went, ["/capture?mode=log", "/or/crisis/mh"]);
  assert.deepEqual(heldCapture(""), { into: "", text, date: T });
  releaseCapture("");
});

test("S-231: the sheet wires it: stay without letting the route go, else leave; the page moves its day with the mode", () => {
  const editor = fileText("features/CaseEditorSheet.tsx");
  assert.match(
    editor,
    /const openLink = \(href: Href\) => \{\s*if \(!staysFor\?\.\(String\(href\)\)\) return leaveSheet\(href\);\s*setConfirm\(false\);\s*router\.dismissTo\(href\);\s*\};/,
  );
  assert.match(editor, /leaveRef\.current = openLink;/);
  const sheet = fileText("features/capture/CaptureSheet.tsx");
  assert.equal((sheet.match(/staysFor=\{staysFor\}/g) ?? []).length, 3, "every page of the sheet");
  assert.match(sheet, /const staysFor = \(href: string\) => staysOnCapture\(href, into\);/);
  assert.match(sheet, /if \(mode !== shownMode\) \{\s*setShownMode\(mode\);\s*const day = switchDay\(shownMode, mode, today, date, !!text\.trim\(\)\);\s*if \(day\) pick\(day\);/);
});
