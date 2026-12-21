/**
 * S-163 (owner item GAS2-S3-2), review fixes: a complete case dated after today is not ready to file, so nothing calls
 * it ready. The Weekly review counts it out of "Ready to file"; the log sheet's message, the case page's line, the Logged
 * card and the status word say when it can be filed, in the filing screen's words; the reminder hooks read the local day
 * so a case joins the reminder on its day. Synthetic data only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import type { AcgmeCase, ProcedureCase } from "../content/acgme/caseModel";
import { newCase, type GasCase } from "../content/caseWorkspace";
import { addDays } from "../content/serviceDay";
import { notFiled, weeklyReview } from "../content/weeklyReview";
import { loggedMessage } from "../content/logFlow";
import { fileFromLine } from "../content/acgme/filingScreen";
import { readyToFile } from "../content/acgme/batch";
import { statusWord } from "../features/case/caseStatus";

const TODAY = "2026-12-20";
const TOMORROW = addDays(TODAY, 1);
const complete: ProcedureCase = {
  kind: "procedure",
  caseId: "G-7K3Q9",
  date: TODAY,
  yearInProgram: 1,
  ageBand: "12 to <65 years",
  site: "Main OR",
  attending: "Attending A",
  asa: 2,
  emergency: false,
  anesthesia: ["General"],
  lifeThreatening: "None",
  difficultAirway: "None",
  airwayTechniques: [],
  vascularAccess: [],
  monitoring: [],
};
const row = (caseId: string, date: string): AcgmeCase => ({ ...complete, caseId, date });
const logged = (date: string): GasCase => ({
  ...newCase("case-1", row("G-7K3Q9", date), "manual", "x", new Date(`${TODAY}T12:00:00Z`)),
  loggedAt: `${TODAY}T12:00:00.000Z`,
});
const read = (...p: string[]) => fs.readFileSync(path.join(__dirname, "..", ...p), "utf8");

/** The lines the Weekly review card shows under "Logged but not filed" add up to its total. */
const partsAddUp = (n: { total: number; ready: number; submitted: number; incomplete: number; waiting: number }) =>
  assert.equal(n.ready + n.submitted + n.incomplete + n.waiting, n.total, `parts add up: ${JSON.stringify(n)}`);

test("S-163: Weekly review's Ready to file counts the cases Submit all offers; a case dated tomorrow counts as Can be filed later", () => {
  const now = row("G-AAAA2", TODAY);
  const later = row("G-BBBB3", TOMORROW);
  const counts = notFiled([now, later], {}, undefined, TODAY);
  assert.deepEqual(counts, {
    total: 2,
    ready: 1,
    submitted: 0,
    incomplete: 0,
    waiting: 1,
  });
  partsAddUp(counts);
  // With a submitted case and an incomplete one as well, every logged case not on the list is in exactly one line.
  const sub = row("G-CCCC4", TODAY);
  const owing = { ...row("G-DDDD5", TOMORROW), attending: "" };
  const mixed = notFiled([now, later, sub, owing], { [sub.caseId]: { status: "submitted", submittedAt: `${TODAY}T20:00:00`, mapVersion: 1, fingerprint: "x" } }, undefined, TODAY);
  assert.deepEqual(mixed, { total: 4, ready: 1, submitted: 1, incomplete: 1, waiting: 1 });
  partsAddUp(mixed);
  // The screen shows the waiting count as its own line, only when there is one.
  const screen = read("app", "weekly-review.tsx").replace(/\s+/g, " ");
  assert.match(
    screen,
    /\{r\.notFiled\.waiting \? \( <Txt>\{`Can be filed later: \$\{r\.notFiled\.waiting\} \(dated after today\)`\}<\/Txt> \) : null\}/,
  );
  const r = weeklyReview([now, later], [], null, TODAY);
  assert.equal(r.notFiled.ready, 1, "Ready to file: 1, the File ready cases button's (1)");
  assert.equal(r.notFiled.ready, r.readyToFile);
  assert.equal(r.notFiled.ready, readyToFile([now, later], {}, undefined, TODAY).length);
  assert.equal(r.notFiled.total, 2, "still logged but not filed");
  assert.equal(r.notFiled.waiting, 1, "Can be filed later: 1");
  partsAddUp(r.notFiled);
  // Only a case dated tomorrow: nothing is ready, so the screen shows no button and says Ready to file: 0.
  const only = weeklyReview([later], [], null, TODAY);
  assert.equal(only.notFiled.ready, 0);
  assert.equal(only.firstReady, null);
  assert.equal(only.notFiled.waiting, 1);
  partsAddUp(only.notFiled);
  // The next day it is ready, in both counts.
  const next = weeklyReview([now, later], [], null, TOMORROW);
  assert.equal(next.notFiled.ready, 2);
  assert.equal(next.readyToFile, 2);
  assert.equal(next.notFiled.waiting, 0, "on its day the line goes away");
  partsAddUp(next.notFiled);
});

test("S-163: the log sheet's message after logging a case dated tomorrow says when it can be filed", () => {
  const ready = { needs: [], faults: [] };
  assert.equal(loggedMessage(ready, true, false, "Mon 21 Dec"), "Logged · can be filed from Mon 21 Dec.");
  assert.equal(loggedMessage(ready, true), "Logged · ready to file.", "dated today or earlier: unchanged");
  assert.equal(loggedMessage(ready, false, false, "Mon 21 Dec"), "Logged.", "a role that does not file");
  assert.equal(loggedMessage({ needs: ["attending"], faults: [] }, true, false, "Mon 21 Dec"), "Logged. Still needs: attending.");
  const flow = read("features", "LogFlow.tsx");
  assert.match(flow, /const from = notYetFileable\(c\.draft, today\) \? fileDay\(c\.draft\.date, today\) : undefined;/);
});

test("S-163: the Logged card of a complete case dated tomorrow has no filing rail and says when it can be filed", async () => {
  const { loggedCard } = await import("../features/log/logListsModel");
  const later = loggedCard(row("G-BBBB3", TOMORROW), undefined, false, true, TODAY);
  assert.notEqual(later.stage, "ready");
  assert.equal(later.next, "can be filed from Mon 21 Dec");
  assert.equal(later.next, fileFromLine(TOMORROW, TODAY).replace(/^C/, "c"), "the filing screen's words");
  const now = loggedCard(row("G-AAAA2", TODAY), undefined, false, true, TODAY);
  assert.equal(now.stage, "ready");
  assert.equal(now.next, "file on ACGME");
  // A submitted case dated tomorrow still says to confirm it on ACGME (read-back is never cut off, D-13).
  assert.equal(loggedCard(row("G-BBBB3", TOMORROW), "submitted", false, true, TODAY).next, "confirm on ACGME");
});

test("S-163: the status word of a logged complete case dated tomorrow says when it can be filed, not Ready to file", () => {
  assert.equal(statusWord(logged(TOMORROW), undefined, TODAY), "Can be filed from Mon 21 Dec");
  assert.equal(statusWord(logged(TOMORROW), "ready", TODAY), "Can be filed from Mon 21 Dec");
  assert.equal(statusWord(logged(TODAY), undefined, TODAY), "Ready to file");
  assert.equal(statusWord(logged(TOMORROW), undefined, TOMORROW), "Ready to file", "on its day");
  assert.equal(statusWord(logged(TOMORROW), "submitted", TODAY), "Check your ACGME list");
});

test("S-163: the case page's Logged line for a case dated tomorrow says when it can be filed", () => {
  const finish = read("features", "case", "FinishCase.tsx").replace(/\s+/g, " ");
  const fn = finish.slice(finish.indexOf("export function FinishCase("));
  assert.match(fn, /const today = useLocalDay\(\); const waiting = notYetFileable\(c\.draft, today\);/);
  assert.match(
    fn,
    /: waiting \? `In your case log\. \$\{fileFromLine\(c\.draft\.date, today\)\}\.` : "In your case log and ready to file\. It waits under Ready to file on the Log tab\."/,
  );
  // The hook is read before the one return, so the hook order holds.
  assert.ok(fn.indexOf("useLocalDay()") < fn.indexOf("return ("));
});

test("S-163: both reminder hooks read the local day, so a case dated tomorrow joins the reminder at midnight", () => {
  const src = read("features", "FilingReminder.tsx");
  const root = src.slice(src.indexOf("export function useFilingReminder("), src.indexOf("function useTodayReminder("));
  const today = src.slice(src.indexOf("function useTodayReminder("), src.indexOf("export function FilingStrip"));
  for (const [name, hook] of [
    ["useFilingReminder", root],
    ["useTodayReminder", today],
  ] as const) {
    assert.match(hook, /const today = useLocalDay\(\);/, name);
    assert.match(hook, /filingReminder\(cases, states, reviews, today\)/, name);
    assert.ok(hook.indexOf("useLocalDay()") < hook.indexOf("filingReminder("), name);
  }
  // The root hook reschedules when its key changes; the key holds the count, which the day now moves.
  assert.match(root, /const key = reminder \? `\$\{reminder\.ready\}:\$\{reminder\.firstCaseId\}` : "none";/);
  assert.match(src, /import \{ useLocalDay \} from "\.\.\/services\/useServiceDay";/);
});

test("S-163: finishing a To finish chip on a case dated tomorrow ends with when it can be filed, not Ready to file", async () => {
  const { finishWith, isToFinish } = await import("../features/log/toFinish");
  const { asUnfinished } = await import("../content/acgme/quickLog");
  const { notYetFileable } = await import("../content/acgme/batch");
  const { finishedNote } = await import("../content/logFlow");
  const owing = asUnfinished({ ...row("G-BBBB3", TOMORROW), attending: "" });
  assert.ok(isToFinish(owing));
  const done = finishWith(owing, "attending", "Attending A", new Date(`${TODAY}T18:00:00Z`));
  assert.ok(done);
  assert.equal(done.date, TOMORROW);
  assert.ok(notYetFileable(done, TODAY));
  assert.equal(readyToFile([done], {}, undefined, TODAY).length, 0, "not in Ready to file today");
  // The note the Log tab shows, built as finishInPlace builds it.
  const note = (day: string) =>
    finishedNote(done.caseId, "Attending A", notYetFileable(done, day) ? fileFromLine(done.date, day) : undefined);
  assert.equal(note(TODAY), "Finished G-BBBB3: Attending A. Can be filed from Mon 21 Dec.");
  assert.doesNotMatch(note(TODAY), /Ready to file/);
  assert.equal(note(TOMORROW), "Finished G-BBBB3: Attending A. Ready to file.", "on its day: unchanged");
  // finishInPlace reads the local day when the write lands and builds the note this way, never a fixed "Ready to file".
  const src = read("features", "log", "quickLogState.ts").replace(/\s+/g, " ");
  const fn = src.slice(src.indexOf("const finishInPlace = "), src.indexOf("const [busy, setBusy]"));
  assert.match(
    fn,
    /const day = localDate\(\); setNote\( finishedNote\( c\.caseId, value, notYetFileable\(done, day\) \? fileFromLine\(done\.date, day\) : undefined, \), \);/,
  );
  assert.doesNotMatch(fn, /\. Ready to file\.`/, "no fixed Ready to file in the note");
});
