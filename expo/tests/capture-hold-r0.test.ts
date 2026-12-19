/**
 * S-159, S-158 / S-132, S-157 (5): the held Start a case draft lapses; root-level openers leave the native sheet first;
 * the "When" choice reads a kept day as a day. Synthetic text, explicit times, no waiting.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  CAPTURE_HOLD_TTL_MS,
  heldCapture,
  holdCapture,
  releaseCapture,
} from "../content/captureHold";
import {
  openFromRoot,
  registerSheetLeave,
  sheetTakesLink,
} from "../content/sheetOpener";
import { redirectSystemPath } from "../app/+native-intent";
import { addDays } from "../content/serviceDay";
import { whenTitle } from "../utils/dayTitle";

const read = (...p: string[]) =>
  readFileSync(join(__dirname, "..", ...p), "utf8");

test("S-159: a held draft lapses on a local-day change, even inside the window", () => {
  releaseCapture("");
  const at = new Date(2026, 11, 19, 23, 50).getTime();
  holdCapture({ into: "", text: "lap chole", date: "2026-12-20" }, at);
  // Still the same evening: given back.
  assert.equal(heldCapture("", at + 5 * 60_000)?.text, "lap chole");
  // 20 minutes later it is 00:10 the next day: inside 30 minutes, but another day.
  assert.equal(heldCapture("", at + 20 * 60_000), undefined);
  // The lapsed read dropped it: an earlier clock no longer finds it either.
  assert.equal(heldCapture("", at + 60_000), undefined);
});

test("S-159: a held draft is given back inside the window on the same day, and lapses after it", () => {
  assert.equal(CAPTURE_HOLD_TTL_MS, 1_800_000);
  releaseCapture("case-1");
  const at = new Date(2026, 11, 19, 10, 0).getTime();
  holdCapture({ into: "case-1", text: "add an arterial line" }, at);
  // 10:29:59: restored, in the shape the page reads (no hold time in it).
  assert.deepEqual(heldCapture("case-1", at + 29 * 60_000 + 59_000), {
    into: "case-1",
    text: "add an arterial line",
  });
  // One millisecond past the window: lapsed, and it stays dropped.
  assert.equal(heldCapture("case-1", at + CAPTURE_HOLD_TTL_MS + 1), undefined);
  assert.equal(heldCapture("case-1", at + 1000), undefined);
});

test("S-158: with the native sheet up, a root open dismisses first and never pushes; after cleanup it is a push", () => {
  const log: string[] = [];
  const router = { push: (h: string) => log.push("push:" + h) };
  const cleanup = registerSheetLeave((h) => {
    log.push("hold");
    log.push("dismissTo:" + h);
  });
  openFromRoot(router, "/file/x");
  assert.deepEqual(log, ["hold", "dismissTo:/file/x"]);
  cleanup();
  log.length = 0;
  openFromRoot(router, "/file/x");
  assert.deepEqual(log, ["push:/file/x"]);
  // A cleanup from an older sheet never removes a newer sheet's way out.
  const older = registerSheetLeave(() => log.push("older"));
  const newer = registerSheetLeave((h) => log.push("newer:" + h));
  older();
  log.length = 0;
  openFromRoot(router, "/shift");
  assert.deepEqual(log, ["newer:/shift"]);
  newer();
});

test("S-132: a warm deep link while the sheet is up is opened by the sheet; the cold start and no sheet are unchanged", () => {
  const taken: string[] = [];
  const cleanup = registerSheetLeave((h) => taken.push(h));
  // Cold start: the router navigates as before, and the sheet's way out is not used.
  assert.equal(
    redirectSystemPath({ path: "/library/drug-1", initial: true }),
    "/library/drug-1",
  );
  assert.deepEqual(taken, []);
  // Warm link with the sheet up: the sheet leaves to it, the router gets nothing.
  assert.equal(
    redirectSystemPath({ path: "gas-anesthesia://tool/lidocaine", initial: false }),
    null,
  );
  assert.deepEqual(taken, ["/tool/lidocaine"]);
  cleanup();
  // No sheet: a plain route, and sheetTakesLink says no.
  assert.equal(sheetTakesLink("/log"), false);
  assert.equal(
    redirectSystemPath({ path: "/library/drug-1", initial: false }),
    "/library/drug-1",
  );
});

test("S-158 / S-132: the root-level openers go through the sheet opener, and the native sheet registers its way out", () => {
  const reminder = read("features", "FilingReminder.tsx");
  const hook = reminder.slice(
    reminder.indexOf("export function useFilingReminder("),
    reminder.indexOf("function useTodayReminder("),
  );
  assert.ok(hook.length > 0);
  assert.doesNotMatch(hook, /router\.push\(/);
  assert.match(hook, /openFromRoot\(router\b/);
  assert.match(read("app", "+native-intent.tsx"), /!initial && sheetTakesLink\(route\)/);
  const editor = read("features", "CaseEditorSheet.tsx");
  assert.match(
    editor,
    /nativeSheet\s*\?\s*registerSheetLeave\(\(h\) => leaveRef\.current\(h as Href\)\)\s*:\s*undefined,\s*\[nativeSheet\],/,
  );
  // The sheet opener stays a slot in memory (no storage, no router of its own).
  assert.doesNotMatch(read("content", "sheetOpener.ts"), /^import /m);
});

test("S-157 (5): 'When' reads a kept day as a day, and keeps Today and Tomorrow as words", () => {
  assert.equal(whenTitle(addDays("2026-12-19", -2)), "Thu 17 Dec");
  assert.equal(whenTitle("Today"), "Today");
  assert.equal(whenTitle("Tomorrow"), "Tomorrow");
  assert.match(
    read("features", "capture", "CaptureSheet.tsx"),
    /<Choice label="When" \{\.\.\.choice\} display=\{whenTitle\} \/>/,
  );
});
