/**
 * C-23 (ADR-005 §3): the case-build escalation rule, run with a fake model and a fake meter (synthetic data only).
 * A resident's request: the routed call, one retry on the same model, then one call on the escalation model, each held
 * and charged on its own; a refusal ends the request; the evaluation makes exactly one call.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "./helpers/assertGuard.cjs";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const shared = join(__dirname, "..", "..", "supabase", "functions", "_shared");
// Computed paths keep the Deno files out of the app's type check; tsx runs them as plain TypeScript.
const attemptsMod = () => import(join(shared, "attempts.ts"));
const requestMod = () => import(join(shared, "request.ts"));
const data = JSON.parse(readFileSync(join(shared, "caseBuild.json"), "utf8"));

const VALID = JSON.stringify({
  fields: [],
  setups: [],
  prepare: [],
  calculators: [],
  attendingPrefs: [],
  questions: [],
});
const usage = { input_tokens: 1000, output_tokens: 200 };
const answer = (text: string, stop: string | null = "end_turn") => ({
  stop_reason: stop,
  content: [{ type: "text", text }],
  usage,
});

type Reply = ReturnType<typeof answer> | Error;

/** A fake Anthropic messages.create plus a fake meter with a dollar budget the holds draw on. */
function fakes(replies: Reply[], budgetUsd = 100, worstUsd = 0.5) {
  const sent: string[] = [];
  const holds: string[] = [];
  const settled: { holdId: number; model: string; cost: number }[] = [];
  let left = budgetUsd;
  let next = 1;
  const deps = {
    send: async (req: { model: string }) => {
      sent.push(req.model);
      const r = replies.shift();
      if (!r) throw new Error("no more replies");
      if (r instanceof Error) throw r;
      return { model: req.model, ...r };
    },
    hold: async (model: string) => {
      holds.push(model);
      if (left < worstUsd)
        return {
          ok: false,
          status: 429,
          body: { error: "monthly AI budget reached" },
        };
      left -= worstUsd;
      return {
        ok: true,
        holdId: next++,
        worstUsd,
        spentUsd: budgetUsd - left - worstUsd,
      };
    },
    settle: async (
      holdId: number,
      row: { model: string; cost_usd: number },
    ) => {
      settled.push({ holdId, model: row.model, cost: row.cost_usd });
    },
    releasable: (e: unknown) => (e as { status?: number }).status === 400,
  };
  return { deps, sent, holds, settled };
}

async function residentCall() {
  const { checkInput } = await requestMod();
  const r = checkInput(data, { clean: "lap chole, GETA" }, "user");
  assert.equal(r.ok, true);
  return r.call;
}

test("C-23: the shipped route escalates the plan task to Sonnet after two failed answers on Haiku", async () => {
  const { routeFor } = await requestMod();
  assert.deepEqual(routeFor(data, "case-build"), {
    model: "claude-haiku-5-5",
    effort: "low",
    escalate: { model: "claude-sonnet-5-5", after: 2 },
  });
  const call = await residentCall();
  const { attemptModels } = await attemptsMod();
  assert.deepEqual(attemptModels(call), [
    "claude-haiku-5-5",
    "claude-haiku-5-5",
    "claude-sonnet-5-5",
  ]);
});

test("C-23: a valid first answer is one call, charged once", async () => {
  const { runAttempts } = await attemptsMod();
  const f = fakes([answer(VALID)]);
  const r = await runAttempts(
    f.deps,
    data,
    await residentCall(),
    "user-1",
    "case-build",
  );
  assert.equal(r.kind, "answer");
  assert.equal(r.attempts, 1);
  assert.deepEqual(f.sent, ["claude-haiku-5-5"]);
  assert.equal(f.settled.length, 1);
  assert.equal(r.answer.content[0].text, VALID);
});

test("C-23: two invalid answers, then the escalated model: three calls, the third on Sonnet, all three charged", async () => {
  const { runAttempts } = await attemptsMod();
  const f = fakes([
    answer("not json"),
    answer('{"fields": []}'),
    answer(VALID),
  ]);
  const r = await runAttempts(
    f.deps,
    data,
    await residentCall(),
    "user-1",
    "case-build",
  );
  assert.equal(r.kind, "answer");
  assert.equal(r.attempts, 3);
  assert.deepEqual(f.sent, [
    "claude-haiku-5-5",
    "claude-haiku-5-5",
    "claude-sonnet-5-5",
  ]);
  assert.deepEqual(f.holds, f.sent, "each attempt is held before it is sent");
  assert.deepEqual(
    f.settled.map((s) => [s.holdId, s.model]),
    [
      [1, "claude-haiku-5-5"],
      [2, "claude-haiku-5-5"],
      [3, "claude-sonnet-5-5"],
    ],
  );
  // Each attempt is charged at its own model's price, and the total is what the meter is told.
  const p = data.prices;
  const cost = (m: string) =>
    (usage.input_tokens * p[m].input + usage.output_tokens * p[m].output) / 1e6;
  assert.ok(Math.abs(f.settled[2].cost - cost("claude-sonnet-5-5")) < 1e-6);
  assert.ok(
    Math.abs(
      r.chargedUsd - (2 * cost("claude-haiku-5-5") + cost("claude-sonnet-5-5")),
    ) < 1e-5,
  );
  assert.equal(r.answer.model, "claude-sonnet-5-5");
  assert.equal(r.answer.content[0].text, VALID);
});

test("C-23: a stop at max_tokens counts as a failed answer; three failures return the last one, no fourth call", async () => {
  const { runAttempts } = await attemptsMod();
  const f = fakes([
    answer("{", "max_tokens"),
    answer("[]"),
    answer("still not json"),
  ]);
  const r = await runAttempts(
    f.deps,
    data,
    await residentCall(),
    "user-1",
    "case-build",
  );
  assert.equal(r.kind, "answer");
  assert.equal(r.attempts, 3);
  assert.equal(f.sent.length, 3);
  assert.equal(r.answer.content[0].text, "still not json");
});

test("C-23: when the budget cannot cover another attempt, the request stops and returns the failure it has", async () => {
  const { runAttempts } = await attemptsMod();
  // Room for two holds only.
  const f = fakes(
    [answer("not json"), answer("not json either"), answer(VALID)],
    1.0,
    0.5,
  );
  const r = await runAttempts(
    f.deps,
    data,
    await residentCall(),
    "user-1",
    "case-build",
  );
  assert.equal(r.kind, "answer");
  assert.equal(r.attempts, 2);
  assert.deepEqual(f.sent, ["claude-haiku-5-5", "claude-haiku-5-5"]);
  assert.equal(
    f.holds.length,
    3,
    "the escalated attempt was asked for and refused",
  );
  assert.equal(f.settled.length, 2, "only attempts that ran are charged");
  assert.equal(r.answer.content[0].text, "not json either");
  // No budget at all: the first hold refuses and nothing is sent.
  const g = fakes([answer(VALID)], 0.1, 0.5);
  const none = await runAttempts(
    g.deps,
    data,
    await residentCall(),
    "user-1",
    "case-build",
  );
  assert.equal(none.kind, "refused");
  assert.equal(none.refusal.status, 429);
  assert.deepEqual(g.sent, []);
});

test("C-23: a refusal does not escalate or retry", async () => {
  const { runAttempts } = await attemptsMod();
  const f = fakes([answer("", "refusal"), answer(VALID), answer(VALID)]);
  const r = await runAttempts(
    f.deps,
    data,
    await residentCall(),
    "user-1",
    "case-build",
  );
  assert.equal(r.kind, "answer");
  assert.equal(r.attempts, 1);
  assert.deepEqual(f.sent, ["claude-haiku-5-5"]);
  assert.equal(r.answer.stop_reason, "refusal");
  assert.equal(f.settled.length, 1, "the refused call is still charged");
});

test("C-23: the evaluation keeps the model it chose and never retries or escalates", async () => {
  const { checkInput } = await requestMod();
  const { runAttempts } = await attemptsMod();
  for (const model of data.models) {
    const e = checkInput(
      data,
      { clean: "lap chole", model, effort: "low" },
      "eval",
    );
    assert.equal(e.ok, true);
    assert.equal(e.call.escalate, undefined);
    const f = fakes([answer("not json"), answer(VALID), answer(VALID)]);
    const r = await runAttempts(f.deps, data, e.call, null, "case-build-eval");
    assert.equal(r.kind, "answer");
    assert.equal(r.attempts, 1);
    assert.deepEqual(f.sent, [model]);
  }
});

test("C-23: a model error on a later attempt returns the earlier failure; on the first it is an error", async () => {
  const { runAttempts } = await attemptsMod();
  const refused = Object.assign(new Error("bad request"), { status: 400 });
  const f = fakes([answer("not json"), refused]);
  const r = await runAttempts(
    f.deps,
    data,
    await residentCall(),
    "user-1",
    "case-build",
  );
  assert.equal(r.kind, "answer");
  assert.equal(r.attempts, 1);
  assert.equal(r.answer.content[0].text, "not json");
  // The refused second call's hold is released to $0 (S-034e), the first stays charged.
  assert.deepEqual(
    f.settled.map((s) => [s.holdId, s.cost > 0]),
    [
      [1, true],
      [2, false],
    ],
  );
  const g = fakes([new Error("connection reset")]);
  const first = await runAttempts(
    g.deps,
    data,
    await residentCall(),
    "user-1",
    "case-build",
  );
  assert.equal(first.kind, "error");
  assert.equal(
    g.settled.length,
    0,
    "a call that may have been served keeps its worst-case hold",
  );
});

test("C-23 review F1: a later attempt left at its worst case counts in the meter the app shows (L-29)", async () => {
  const { runAttempts } = await attemptsMod();
  // First answer is invalid and charged at its price; the retry fails in a way that may have been served, so its
  // hold stays at the worst case on the server. The meter returned to the app must include that worst case.
  const f = fakes([answer("not json"), new Error("connection reset")]);
  const r = await runAttempts(f.deps, data, await residentCall(), "user-1", "case-build");
  assert.equal(r.kind, "answer");
  assert.equal(r.attempts, 1);
  const firstCost = f.settled[0].cost;
  assert.ok(firstCost > 0);
  assert.equal(f.settled.length, 1, "the unreleasable hold is not settled");
  assert.ok(Math.abs(r.chargedUsd - (firstCost + 0.5)) < 1e-9, `${r.chargedUsd}`);
  // A releasable error is settled to $0 and adds nothing.
  const refused = Object.assign(new Error("bad request"), { status: 400 });
  const g = fakes([answer("not json"), refused]);
  const q = await runAttempts(g.deps, data, await residentCall(), "user-1", "case-build");
  assert.ok(Math.abs(q.chargedUsd - g.settled[0].cost) < 1e-9, `${q.chargedUsd}`);
});

test("C-23: a failed correction charges the worst case for that attempt (over, never under)", async () => {
  const { runAttempts } = await attemptsMod();
  const f = fakes([answer(VALID)], 100, 0.5);
  f.deps.settle = async () => {
    throw new Error("update failed");
  };
  const r = await runAttempts(
    f.deps,
    data,
    await residentCall(),
    "user-1",
    "case-build",
  );
  assert.equal(r.kind, "answer");
  assert.equal(r.chargedUsd, 0.5);
});

test("C-23: the server's schema check follows the structured-output schema", async () => {
  const { checkAnswer } = await attemptsMod();
  const s = data.schema;
  assert.equal(checkAnswer(answer(VALID), s), "ok");
  const good = {
    fields: [{ field: "asa", value: "3", evidence: "ASA 3" }],
    setups: [],
    prepare: [
      {
        item: "a-line",
        phase: data.schema.properties.prepare.items.properties.phase.enum[0],
        evidence: "x",
      },
    ],
    calculators: [],
    attendingPrefs: [],
    questions: [],
  };
  assert.equal(checkAnswer(answer(JSON.stringify(good)), s), "ok");
  for (const bad of [
    "",
    "not json",
    "[]",
    "{}",
    JSON.stringify({ ...good, extra: 1 }),
    JSON.stringify({
      ...good,
      fields: [{ field: "mrn", value: "1", evidence: "x" }],
    }),
    JSON.stringify({
      ...good,
      fields: [{ field: "asa", value: 3, evidence: "x" }],
    }),
    JSON.stringify({ ...good, setups: "none" }),
  ])
    assert.equal(checkAnswer(answer(bad), s), "invalid", bad.slice(0, 60));
  assert.equal(checkAnswer(answer(VALID, "max_tokens"), s), "invalid");
  assert.equal(checkAnswer(answer(VALID, "refusal"), s), "refusal");
});

test("C-23: a broken escalation in the route table is dropped, never widened", async () => {
  const { routeFor, checkInput } = await requestMod();
  const route = (escalate: unknown) => ({
    ...data,
    routes: {
      "case-build": { model: "claude-haiku-5-5", effort: "low", escalate },
    },
  });
  for (const escalate of [
    { model: "claude-opus-5-5", after: 2 },
    { model: "claude-sonnet-5-5", after: 0 },
    { model: "claude-sonnet-5-5", after: 3 },
    { model: "claude-sonnet-5-5", after: 1.5 },
    { model: 42, after: 2 },
    null,
  ]) {
    assert.deepEqual(routeFor(route(escalate), "case-build"), {
      model: "claude-haiku-5-5",
      effort: "low",
    });
    const r = checkInput(route(escalate), { clean: "lap chole" }, "user");
    assert.equal(r.call.escalate, undefined, JSON.stringify(escalate));
  }
  // An unpriced escalation model is dropped too: it could not be charged.
  const unpriced = {
    ...route({ model: "claude-sonnet-5-5", after: 2 }),
    prices: { "claude-haiku-5-5": data.prices["claude-haiku-5-5"] },
  };
  assert.equal(routeFor(unpriced, "case-build").escalate, undefined);
  // after = 1 is the smallest: one routed call, then the escalation.
  const one = routeFor(
    route({ model: "claude-sonnet-5-5", after: 1 }),
    "case-build",
  );
  assert.deepEqual(one.escalate, { model: "claude-sonnet-5-5", after: 1 });
});

test("C-23: the Edge Function runs every attempt through runAttempts with its own hold", () => {
  const src = readFileSync(
    join(shared, "..", "case-build", "index.ts"),
    "utf8",
  );
  assert.match(src, /const result = await runAttempts\(/);
  assert.match(src, /hold: holdFor,/);
  // One model call site, inside the send passed to runAttempts.
  assert.equal(src.split("client.messages.create").length, 2);
  assert.match(src, /attempts: result\.attempts,/);
});
