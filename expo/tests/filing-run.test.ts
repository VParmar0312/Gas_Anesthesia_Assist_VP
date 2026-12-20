/** S-058, D-72: Submit (one case, then the next opens by itself) and Submit all (n). Synthetic case labels only. */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  FilingRun,
  holdRun,
  oneByOne,
  releaseRun,
  stallSignal,
  STALL_REASONS,
  submitHold,
  parseRun,
  runParams,
  runProgress,
  runSummary,
  startAll,
  stepRun,
  stopNow,
  submitAllCount,
  submitAllQueue,
} from "../content/acgme/filingRun";
import { liveSite } from "../content/acgme/fillScript";
import { startUrl } from "../content/acgme/learnedSite";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const A = "G-AAAA2";
const B = "G-AAAA3";
const C = "G-AAAA4";
const D = "G-AAAA5";

test("Submit: after the case is filed (read back), the next ready case opens without a tap and is not submitted", () => {
  const r = stepRun(oneByOne, { type: "filed", caseId: A, ready: [B, C] });
  assert.deepEqual(r.effect, { type: "open", caseId: B, run: oneByOne });
  assert.deepEqual(runParams(r.run), {}, "the next case carries no Submit all");
  // On the next case's screen, a ready match card does nothing until the resident taps Submit.
  assert.deepEqual(stepRun(oneByOne, { type: "cardReady", caseId: B }).effect, {
    type: "none",
  });
});

test("Submit: the last ready case stays on its Filed card", () => {
  assert.deepEqual(
    stepRun(oneByOne, { type: "filed", caseId: A, ready: [] }).effect,
    { type: "none" },
  );
  assert.deepEqual(
    stepRun(oneByOne, { type: "filed", caseId: A, ready: [A] }).effect,
    { type: "none" },
    "the filed case itself is never reopened",
  );
});

test("Submit: a failure on one case does nothing on its own (the resident is on that case)", () => {
  for (const signal of [
    { type: "needsResident", caseId: A, reason: "x" },
    { type: "notFiled", caseId: A, reason: "x" },
    { type: "cancel" },
  ] as const)
    assert.deepEqual(stepRun(oneByOne, signal), {
      run: oneByOne,
      effect: { type: "none" },
    });
});

test("Submit all (n): n is the case on screen plus the other ready cases, without repeats", () => {
  assert.deepEqual(submitAllQueue(B, [A, B, C, D]), [B, A, C, D]);
  assert.equal(submitAllCount(B, [A, B, C, D]), 4);
  assert.equal(submitAllCount(A, [A, A]), 1, "one case: the button is Submit");
  assert.equal(submitAllCount(A, []), 1);
});

test("Submit all files every case in turn: submit on a ready card, open the next after read-back", () => {
  let run: FilingRun = startAll(A, [A, B, C, D]);
  assert.equal(runProgress(run), "Filing 1 of 4…");
  let r = stepRun(run, { type: "cardReady", caseId: A });
  assert.deepEqual(r.effect, { type: "submit", caseId: A });
  r = stepRun(r.run, { type: "filed", caseId: A, ready: [B, C, D] });
  assert.equal(r.effect.type, "open");
  assert.equal(r.effect.type === "open" && r.effect.caseId, B);
  run = r.run;
  assert.equal(runProgress(run), "Filing 2 of 4…");

  // The run crosses to the next case's screen in its route parameters, matched against the run the screen holds in
  // memory (the screen calls holdRun on every change of its run).
  holdRun(run);
  const carried = parseRun(B, runParams(run));
  assert.deepEqual(carried, run);

  r = stepRun(carried, { type: "cardReady", caseId: B });
  assert.deepEqual(r.effect, { type: "submit", caseId: B });
  r = stepRun(r.run, { type: "filed", caseId: B, ready: [C, D] });
  r = stepRun(r.run, { type: "cardReady", caseId: C });
  r = stepRun(r.run, { type: "filed", caseId: C, ready: [D] });
  r = stepRun(r.run, { type: "cardReady", caseId: D });
  assert.deepEqual(r.effect, { type: "submit", caseId: D });
  r = stepRun(r.run, { type: "filed", caseId: D, ready: [] });
  assert.deepEqual(r.effect, {
    type: "report",
    message: "Submit all finished: 4 of 4 filed.",
  });
  assert.equal(runProgress(r.run), "");
});

test("Submit all never submits without a ready card and never counts a case before read-back", () => {
  const run = startAll(A, [A, B]);
  // A submitted case that is not yet read back: only `filed` moves the count, and only for the current case.
  assert.equal(stepRun(run, { type: "filed", caseId: B, ready: [] }).run, run);
  const r = stepRun(run, { type: "cardReady", caseId: B });
  assert.deepEqual(r.effect, { type: "none" }, "a stale card for another case");
});

test("Submit all stops at the first case that does not read back, leaving it open, and says how many were filed", () => {
  let r = stepRun(startAll(A, [A, B, C]), { type: "cardReady", caseId: A });
  r = stepRun(r.run, { type: "filed", caseId: A, ready: [B, C] });
  r = stepRun(r.run, { type: "cardReady", caseId: B });
  r = stepRun(r.run, {
    type: "notFiled",
    caseId: B,
    reason: "G-AAAA3 is not on this list yet.",
  });
  assert.deepEqual(r.effect, {
    type: "report",
    message:
      "Submit all stopped at G-AAAA3: G-AAAA3 is not on this list yet. 1 of 3 filed.",
  });
  assert.equal(runProgress(r.run), "");
  // Stopped: a later ready card is not submitted, and nothing opens on its own…
  assert.deepEqual(stepRun(r.run, { type: "cardReady", caseId: B }).effect, {
    type: "none",
  });
  assert.deepEqual(runParams(r.run), {});
  // …until the resident files B by hand; then it is Submit one by one again.
  const after = stepRun(r.run, { type: "filed", caseId: B, ready: [C] });
  assert.deepEqual(after.effect, { type: "open", caseId: C, run: oneByOne });
});

test("Submit all stops at a case that needs the resident (fields to set, form changed, failed tap)", () => {
  let r = stepRun(startAll(A, [A, B]), { type: "cardReady", caseId: A });
  r = stepRun(r.run, { type: "filed", caseId: A, ready: [B] });
  r = stepRun(r.run, {
    type: "needsResident",
    caseId: B,
    reason: "ACGME's form does not match Gas's field map.",
  });
  assert.equal(r.effect.type, "report");
  assert.match(
    r.effect.type === "report" ? r.effect.message : "",
    /stopped at G-AAAA3: .* 1 of 2 filed\.$/,
  );
});

test("Submit all stops when the next case in the queue is no longer ready", () => {
  let r = stepRun(startAll(A, [A, B, C]), { type: "cardReady", caseId: A });
  r = stepRun(r.run, { type: "filed", caseId: A, ready: [C] });
  assert.deepEqual(r.effect, {
    type: "report",
    message:
      "Submit all stopped: G-AAAA3 is no longer ready to file. 1 of 3 filed.",
  });
});

test("Submit all can be cancelled between cases: the case in flight finishes, nothing more is submitted", () => {
  let r = stepRun(startAll(A, [A, B, C]), { type: "cardReady", caseId: A });
  r = stepRun(r.run, { type: "cancel" });
  assert.equal(runProgress(r.run), "Filing 1 of 3… Stopping after this case.");
  assert.deepEqual(runParams(r.run), {});
  r = stepRun(r.run, { type: "filed", caseId: A, ready: [B, C] });
  assert.deepEqual(r.effect, {
    type: "report",
    message: "Submit all stopped by you: 1 of 3 filed.",
  });
});

test("Submit all cancelled before the next card is ready submits nothing more", () => {
  let r = stepRun(startAll(A, [A, B]), { type: "cardReady", caseId: A });
  r = stepRun(r.run, { type: "filed", caseId: A, ready: [B] });
  r = stepRun(r.run, { type: "cancel" });
  assert.deepEqual(stepRun(r.run, { type: "cardReady", caseId: B }).effect, {
    type: "none",
  });
});

test("Stay on this case while the next one is about to open ends Submit all with the count", () => {
  let r = stepRun(startAll(A, [A, B, C]), { type: "cardReady", caseId: A });
  r = stepRun(r.run, { type: "filed", caseId: A, ready: [B, C] });
  assert.equal(r.effect.type, "open");
  const stopped = stopNow(r.run);
  assert.deepEqual(stopped.effect, {
    type: "report",
    message: "Submit all stopped by you: 1 of 3 filed.",
  });
  assert.deepEqual(stopNow(oneByOne).effect, { type: "none" });
});

test("a malformed or stale link never starts Submit all", () => {
  let held = stepRun(startAll(A, [A, B, C]), { type: "cardReady", caseId: A });
  held = stepRun(held.run, { type: "filed", caseId: A, ready: [B, C] });
  holdRun(held.run);
  const ok = runParams(held.run) as { all: string; at: string; run: string };
  assert.deepEqual([ok.all, ok.at], [`${A},${B},${C}`, "1"]);
  assert.equal(parseRun(B, ok).mode, "all");
  assert.equal(parseRun(C, ok), oneByOne, "the queue's current case is B");
  for (const params of [
    {},
    { all: `${A},${B}` },
    { all: `${A},${B}`, at: "2" },
    { all: `${A},${B}`, at: "-1" },
    { all: `${A},${B}`, at: "0.5" },
    { all: `${A},${A}`, at: "1" },
    { all: `${A},bad`, at: "0" },
    { all: B, at: "0" },
    { all: [A, B], at: "1" },
    { all: `${A},${B},${C}`, at: "1" },
    { ...ok, run: "0".repeat(32) },
    { ...ok, at: "0" },
  ])
    assert.equal(parseRun(B, params), oneByOne, JSON.stringify(params));
  releaseRun();
});

test("D-13, D-72: a well-formed link with no live Submit all is one by one (it can never press Submit)", () => {
  releaseRun();
  // What a link from outside Gas could carry: gas-anesthesia://file/G-AAAA2?all=G-AAAA2,G-AAAA3&at=0, even with a
  // guessed or old token.
  for (const params of [
    { all: `${A},${B}`, at: "0" },
    { all: `${A},${B}`, at: "0", run: "0".repeat(32) },
  ]) {
    const run = parseRun(A, params);
    assert.equal(run, oneByOne, JSON.stringify(params));
    assert.deepEqual(stepRun(run, { type: "cardReady", caseId: A }).effect, {
      type: "none",
    });
  }
  // The token of a run that was live once is refused after it ends.
  const started = startAll(A, [A, B]);
  holdRun(started);
  const params = runParams(started);
  assert.equal(parseRun(A, params).mode, "all", "the live run itself");
  releaseRun(started.mode === "all" ? started.token : "");
  assert.equal(parseRun(A, params), oneByOne, "the screen went away");
});

test("D-13, D-72: a stopped or cancelled Submit all is not resurrected from its old route parameters", () => {
  let r = stepRun(startAll(A, [A, B, C]), { type: "cardReady", caseId: A });
  r = stepRun(r.run, { type: "filed", caseId: A, ready: [B, C] });
  holdRun(r.run);
  const params = runParams(r.run);
  assert.equal(parseRun(B, params).mode, "all");
  // Stopped on B (the screen holds every new run state), then the screen is re-created with the same parameters,
  // for example after a store read error clears.
  const stopped = stepRun(parseRun(B, params), {
    type: "needsResident",
    caseId: B,
    reason: "x",
  });
  holdRun(stopped.run);
  assert.equal(parseRun(B, params), oneByOne, "stopped");
  holdRun(r.run);
  holdRun(stepRun(r.run, { type: "cancel" }).run);
  assert.equal(parseRun(B, params), oneByOne, "cancelled");
  holdRun(r.run);
  holdRun(stopNow(r.run).run);
  assert.equal(parseRun(B, params), oneByOne, "Stay on this case");
  releaseRun();
});

test("Submit all never hangs: a case needing review, one already filed, or a screen that cannot press Submit stops it with the count", () => {
  let r = stepRun(startAll(A, [A, B, C]), { type: "cardReady", caseId: A });
  r = stepRun(r.run, { type: "filed", caseId: A, ready: [B, C] });
  for (const reason of ["reconcile", "preparation", "alreadyFiled"] as const) {
    const signal = stallSignal(r.run, B, reason);
    assert.deepEqual(signal, {
      type: "needsResident",
      caseId: B,
      reason: STALL_REASONS[reason],
    });
    const stopped = stepRun(r.run, signal!);
    assert.deepEqual(stopped.effect, {
      type: "report",
      message: `Submit all stopped at ${B}: ${STALL_REASONS[reason]} 1 of 3 filed.`,
    });
    assert.equal(runProgress(stopped.run), "");
  }
  // Only for the case Submit all is filing, and never one by one.
  assert.equal(stallSignal(r.run, C, "preparation"), null);
  assert.equal(stallSignal(oneByOne, B, "preparation"), null);
  assert.equal(stallSignal(stopNow(r.run).run, B, "preparation"), null);
  // submit() returns early when the screen is locked or covered, the card is not ready or the page is not open.
  assert.equal(submitHold({ card: true, page: true, inFront: true }), null);
  assert.equal(
    submitHold({ card: true, page: true, inFront: false }),
    "notInFront",
  );
  assert.equal(
    submitHold({ card: false, page: true, inFront: true }),
    "noCard",
  );
  assert.equal(
    submitHold({ card: true, page: false, inFront: true }),
    "noPage",
  );
  const held = stepRun(r.run, stallSignal(r.run, B, "notInFront")!);
  assert.match(
    held.effect.type === "report" ? held.effect.message : "",
    /^Submit all stopped at G-AAAA3: Gas did not press Submit because the screen was locked or another screen was open\. 1 of 3 filed\.$/,
  );
});

test("the next case does not open over a screen the resident opened meanwhile: Submit all ends with the count", () => {
  let r = stepRun(startAll(A, [A, B, C]), { type: "cardReady", caseId: A });
  r = stepRun(r.run, { type: "filed", caseId: A, ready: [B, C] });
  const away = stopNow(r.run, "you left the filing screen.");
  assert.deepEqual(away.effect, {
    type: "report",
    message: "Submit all stopped: you left the filing screen. 1 of 3 filed.",
  });
  assert.deepEqual(runParams(away.run), {});
  // The screen checks focus when the timer fires, and only then replaces itself.
  const src = readFileSync(
    join(__dirname, "..", "app", "file", "[id].tsx"),
    "utf8",
  );
  assert.match(
    src,
    /openTimer\.current = setTimeout\(\(\) => \{\s*openTimer\.current = null;[\s\S]*?if \(!inFront\.current\) \{[\s\S]*?stopNow\(runNow\.current, "you left the filing screen\."\)[\s\S]*?return;\s*\}[\s\S]*?router\.replace\(/,
  );
  assert.match(src, /inFront\.current = focused;/);
});

test("the ACGME tab opens on the learned case entry form, never off ACGME or on a sign-in page", () => {
  const start = "https://apps.acgme.org/ads/";
  assert.equal(startUrl({}, start), start);
  assert.equal(
    startUrl({ entryPath: "/ads/CaseLogs/Entry" }, start, liveSite),
    "https://apps.acgme.org/ads/CaseLogs/Entry",
  );
  assert.equal(startUrl({ entryPath: "/ads/SignIn" }, start), start);
  assert.equal(startUrl({ entryPath: "ads/x" }, start), start);
  assert.equal(startUrl({ entryPath: "@evil.example/x" }, start), start);
});

test("S-067b: a Submit all cut off by the screen going away says so on that case, for ten minutes, and never resumes", async () => {
  const fr = await import("../content/acgme/filingRun");
  const run = fr.startAll("G-AAAAA", ["G-BBBBB", "G-CCCCC"], "tok-s067b");
  const step = fr.stepRun(run, {
    type: "filed",
    caseId: "G-AAAAA",
    ready: ["G-BBBBB", "G-CCCCC"],
  });
  fr.holdRun(step.run);
  const t0 = 1_000_000;
  fr.interruptRun(step.run, t0);
  // The run itself is over: its parameters no longer start anything.
  assert.deepEqual(fr.parseRun("G-BBBBB", fr.runParams(step.run)), fr.oneByOne);
  const line = fr.interruptedFor("G-BBBBB", t0 + 1000);
  assert.match(
    line,
    /^Submit all stopped: the filing screen closed or reloaded\. 1 of 3 filed\./,
  );
  assert.equal(
    fr.interruptedFor("G-CCCCC", t0 + 1000),
    "",
    "only the case it was on",
  );
  assert.equal(
    fr.interruptedFor("G-BBBBB", t0 + fr.INTERRUPTED_MS + 1),
    "",
    "stale after ten minutes",
  );
  // A new Submit all, or a tap on Submit, clears it.
  fr.holdRun(fr.startAll("G-BBBBB", ["G-CCCCC"], "tok-new"));
  assert.equal(fr.interruptedFor("G-BBBBB", t0 + 1000), "");
  fr.releaseRun("tok-new");
  fr.interruptRun(step.run, t0);
  fr.clearInterrupted();
  assert.equal(fr.interruptedFor("G-BBBBB", t0 + 1000), "");
  // A run that had already stopped, or one by one, leaves no line.
  fr.interruptRun(
    {
      ...(step.run as Extract<typeof step.run, { mode: "all" }>),
      stopped: "x",
    },
    t0,
  );
  fr.interruptRun(fr.oneByOne, t0);
  assert.equal(fr.interruptedFor("G-BBBBB", t0 + 1000), "");
});

test("S-067b: the filing screen ends an unhanded run with interruptRun and shows the line on mount; Submit clears it", () => {
  const src = readFileSync(
    join(__dirname, "..", "app", "file", "[id].tsx"),
    "utf8",
  );
  assert.match(
    src,
    /if \(!handedOff\.current && r\.mode === "all"\) interruptRun\(r\);/,
  );
  assert.match(src, /useState\(\(\) => interruptedFor\(id\)\)/);
  assert.match(src, /covered\)\s*return;\s*clearInterrupted\(\);/);
});

test("U3.4: the Submit all report lists the filed cases, and where and why it stopped", () => {
  // Still filing, or one by one: no summary.
  assert.equal(runSummary(oneByOne), null);
  assert.equal(runSummary(startAll(A, [A, B, C, D])), null);
  // Finished: every case filed, in order, nothing stopped.
  let r = stepRun(startAll(A, [A, B]), { type: "filed", caseId: A, ready: [B] });
  r = stepRun(r.run, { type: "filed", caseId: B, ready: [] });
  assert.deepEqual(r.effect, { type: "report", message: "Submit all finished: 2 of 2 filed." });
  assert.deepEqual(runSummary(r.run), { filed: [A, B] });
  // A list read that did not find the second case: one filed, stopped there, with the read's reason.
  r = stepRun(startAll(A, [A, B, C, D]), { type: "filed", caseId: A, ready: [B, C, D] });
  const notFiled = stepRun(r.run, { type: "notFiled", caseId: B, reason: "Gas did not find it on your list." });
  assert.equal(
    notFiled.effect.type === "report" ? notFiled.effect.message : "",
    "Submit all stopped at G-AAAA3: Gas did not find it on your list. 1 of 4 filed.",
  );
  assert.deepEqual(runSummary(notFiled.run), {
    filed: [A],
    stoppedAt: B,
    why: "Gas did not find it on your list.",
  });
  // Stopped by the resident after the first case: the next case is where it stopped.
  const cancelled = stepRun(stepRun(startAll(A, [A, B, C]), { type: "cancel" }).run, {
    type: "filed",
    caseId: A,
    ready: [B, C],
  });
  assert.deepEqual(runSummary(cancelled.run), { filed: [A], stoppedAt: B, why: "You stopped it." });
  // The next case is no longer ready: the stop names it, and the why is the report's own words.
  const gone = stepRun(startAll(A, [A, B, C]), { type: "filed", caseId: A, ready: [C] });
  assert.deepEqual(runSummary(gone.run), {
    filed: [A],
    stoppedAt: B,
    why: "G-AAAA3 is no longer ready to file.",
  });
  // The resident left the screen before the next case opened.
  const away = stopNow(r.run, "you left the filing screen.");
  assert.deepEqual(runSummary(away.run), { filed: [A], stoppedAt: B, why: "you left the filing screen." });
});

test("U3.4: the filing screen shows the summary under each report notice, as plain rows", () => {
  const src = readFileSync(join(__dirname, "..", "app", "file", "[id].tsx"), "utf8").replace(/\s+/g, " ");
  assert.equal(src.match(/\{report \? <RunSummaryRows run=\{filingRun\} \/> : null\}/g)?.length, 2);
  assert.equal(src.match(/\{report && !opening \? <RunSummaryRows run=\{filingRun\} \/> : null\}/g)?.length, 1);
  const rows = src.slice(src.indexOf("function RunSummaryRows("), src.indexOf("function SignalOnce("));
  assert.match(rows, /const summary = runSummary\(run\);/);
  assert.match(rows, /<RowGroup>/);
  assert.doesNotMatch(rows, /<Notice|tone=/, "no new notice and no tint");
});
