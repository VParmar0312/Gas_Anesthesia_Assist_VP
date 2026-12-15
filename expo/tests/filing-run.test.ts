/** S-058, D-72: Submit (one case, then the next opens by itself) and Submit all (n). Synthetic case labels only. */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  FilingRun,
  oneByOne,
  parseRun,
  runParams,
  runProgress,
  startAll,
  stepRun,
  stopNow,
  submitAllCount,
  submitAllQueue,
} from "../content/acgme/filingRun";
import { liveSite } from "../content/acgme/fillScript";
import { startUrl } from "../content/acgme/learnedSite";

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

  // The run crosses to the next case's screen in its route parameters.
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
  const ok = { all: `${A},${B},${C}`, at: "1" };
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
  ])
    assert.equal(parseRun(B, params), oneByOne, JSON.stringify(params));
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
