/**
 * C-31a: the capped evaluation (case-build with x-gas-eval-token, gas-dev only) counts against the all-accounts daily
 * dollar ceiling and is charged to ai_usage with no user (supabase/functions/_shared/charge.ts holdEval,
 * public.ai_hold_eval). Fake Supabase calls, a fake model and synthetic ids only; no network.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "./helpers/assertGuard.cjs";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PRICES } from "../content/ai/pricing";
import { CASE_BUILD_MAX_TOKENS } from "../content/ai/caseBuild";

const shared = join(__dirname, "..", "..", "supabase", "functions", "_shared");
const migrations = join(shared, "..", "..", "migrations");
type Refusal = { ok: false; status: number; body: Record<string, unknown> };
type Price = (typeof PRICES)[string];
type HoldArgs = {
  userId: string;
  task: string;
  model: string;
  worstUsd: number;
  monthCeilingUsd: number;
  dayCeilingUsd: number;
  dayRequestCap: number;
};
type EvalArgs = {
  task: string;
  model: string;
  worstUsd: number;
  dayCeilingUsd: number;
};
type EvalAnswer = {
  allowed: boolean;
  scope: "day" | null;
  holdId: number | null;
};
type Row = { user_id: string | null; task: string; cost_usd: number };
type Deps = {
  hold(a: HoldArgs): Promise<{
    allowed: boolean;
    scope: "requests" | "month" | "day" | null;
    monthSpentUsd: number;
    holdId: number | null;
  }>;
  holdEval(a: EvalArgs): Promise<EvalAnswer>;
  settle(id: number, row: Row): Promise<void>;
};
// A computed path and local types keep the Deno files out of the app's type check; tsx runs them as plain TypeScript.
type Charge = {
  hold(
    d: Deps,
    userId: string,
    task: string,
    model: string,
    worstUsd: number,
    now: Date,
    dailyCeilingUsd?: number,
    dailyRequestCap?: number,
  ): Promise<{ ok: true; holdId: number; spentUsd: number } | Refusal>;
  holdEval(
    d: Pick<Deps, "holdEval">,
    task: string,
    model: string,
    price: Price | undefined,
    inputChars: number,
    maxTokens: number,
    now: Date,
    dailyCeilingUsd?: number,
  ): Promise<{ ok: true; holdId: number; worstUsd: number } | Refusal>;
  usageRow(
    u: string | null,
    task: string,
    model: string,
    p: Price,
    usage: Record<string, number>,
  ): Row;
};
type Meter = {
  worstCaseUsd(p: Price, chars: number, maxTokens: number): number;
};
let charge: Charge;
let meter: Meter;
test.before(async () => {
  charge = await import(join(shared, "charge.ts"));
  meter = await import(join(shared, "meter.ts"));
});

const RESIDENT = "00000000-0000-4000-8000-0000000c31a1";
const now = new Date("2026-12-15T10:00:00Z");
const haiku = PRICES["claude-haiku-5-5"];
const MODEL = "claude-haiku-5-5";
const CHARS = 4_000;

/**
 * A fake ai_usage table with both holds' rules (ai_hold seven arguments, ai_hold_eval): one row per call, the day sum
 * over every row (user or none). JavaScript runs one callback at a time, so each hold is atomic like the locked function.
 */
function world(seedToday: number) {
  const rows: { id: number; user: string | null; task: string; usd: number }[] =
    [{ id: 1, user: RESIDENT, task: "seed", usd: seedToday }];
  const day = () => rows.reduce((s, r) => s + r.usd, 0);
  const deps: Deps = {
    hold: async (a) => {
      if (day() + a.worstUsd > a.dayCeilingUsd)
        return { allowed: false, scope: "day", monthSpentUsd: 0, holdId: null };
      rows.push({
        id: rows.length + 1,
        user: a.userId,
        task: a.task,
        usd: a.worstUsd,
      });
      return {
        allowed: true,
        scope: null,
        monthSpentUsd: 0,
        holdId: rows.length,
      };
    },
    holdEval: async (a) => {
      if (day() + a.worstUsd > a.dayCeilingUsd)
        return { allowed: false, scope: "day", holdId: null };
      rows.push({
        id: rows.length + 1,
        user: null,
        task: a.task,
        usd: a.worstUsd,
      });
      return { allowed: true, scope: null, holdId: rows.length };
    },
    // Matches the Edge Function's update: the id, and user_id equal to the row's (IS NULL for the evaluation).
    settle: async (id, row) => {
      const r = rows.find((x) => x.id === id && x.user === row.user_id);
      if (r) r.usd = row.cost_usd;
    },
  };
  return { rows, deps, day };
}

/** The evaluation path of supabase/functions/case-build/index.ts: hold, then the model call, then the settle. */
async function evalCall(
  w: ReturnType<typeof world>,
  model: { calls: number },
  ceiling: number,
) {
  const h = await charge.holdEval(
    w.deps,
    "case-build-eval",
    MODEL,
    haiku,
    CHARS,
    CASE_BUILD_MAX_TOKENS,
    now,
    ceiling,
  );
  if (!h.ok) return h;
  model.calls += 1;
  const usage = { input_tokens: 1000, output_tokens: 200 };
  await w.deps.settle(
    h.holdId,
    charge.usageRow(null, "case-build-eval", MODEL, haiku, usage),
  );
  return { ok: true as const, status: 200 };
}

test("C-31a: evaluation calls hold against the shared day ceiling, are charged with no user, and stop at it", async () => {
  const worst = meter.worstCaseUsd(haiku, CHARS, CASE_BUILD_MAX_TOKENS);
  const real = charge.usageRow(null, "case-build-eval", MODEL, haiku, {
    input_tokens: 1000,
    output_tokens: 200,
  });
  assert.ok(real.cost_usd < worst);
  // Residents have spent $9.90 of a $10 day; room for a few evaluation calls at the worst case, then a refusal.
  const w = world(9.9);
  const model = { calls: 0 };
  let last: Awaited<ReturnType<typeof evalCall>> | undefined;
  for (let i = 0; i < 1000; i++) {
    last = await evalCall(w, model, 10);
    if (!last.ok) break;
  }
  assert.ok(last && !last.ok, "the evaluation was stopped");
  if (last && !last.ok) {
    assert.equal(last.status, 429);
    assert.deepEqual(last.body, {
      error: "daily AI limit reached",
      scope: "day",
      resumes: "2026-12-16",
    });
  }
  const evalRows = w.rows.filter((r) => r.task === "case-build-eval");
  assert.ok(model.calls >= 1);
  assert.equal(
    evalRows.length,
    model.calls,
    "one row per model call, none for the refusal",
  );
  assert.ok(
    evalRows.every((r) => r.user === null),
    "no user on an evaluation row",
  );
  assert.ok(
    evalRows.every((r) => r.usd === real.cost_usd),
    "each settled to the real cost",
  );
  assert.ok(w.day() <= 10 + 1e-9, `day total ${w.day()}`);
});

test("C-31a: a resident's call after evaluation calls sees them in the day total", async () => {
  const w = world(0);
  const model = { calls: 0 };
  // The evaluation alone fills the day to within one resident call's worst case.
  const worst = meter.worstCaseUsd(haiku, CHARS, CASE_BUILD_MAX_TOKENS);
  const ceiling = 0.5;
  while ((await evalCall(w, model, ceiling)).ok);
  assert.ok(model.calls > 0);
  const r = await charge.hold(
    w.deps,
    RESIDENT,
    "case-build",
    MODEL,
    worst,
    now,
    ceiling,
    60,
  );
  assert.ok(!r.ok);
  assert.equal(r.status, 429);
  assert.deepEqual(r.body, {
    error: "daily AI limit reached",
    scope: "day",
    resumes: "2026-12-16",
  });
  // And a resident's spend stops the evaluation the same way.
  const v = world(ceiling - worst / 2);
  assert.equal((await evalCall(v, { calls: 0 }, ceiling)).ok, false);
});

test("C-31a: evaluation calls arriving together cannot pass the day ceiling together", async () => {
  const worst = meter.worstCaseUsd(haiku, CHARS, CASE_BUILD_MAX_TOKENS);
  const w = world(10 - 2.5 * worst);
  const model = { calls: 0 };
  const results = await Promise.all(
    Array.from({ length: 10 }, () => evalCall(w, model, 10)),
  );
  assert.equal(results.filter((r) => r.ok).length, 2);
  assert.equal(model.calls, 2);
});

test("C-31a: the evaluation hold refuses an unpriced model, fails closed, and uses the $10 default ceiling", async () => {
  let called = 0;
  const seen: EvalArgs[] = [];
  const ok = async (a: EvalArgs): Promise<EvalAnswer> => {
    called += 1;
    seen.push(a);
    return { allowed: true, scope: null, holdId: 7 };
  };
  const unpriced = await charge.holdEval(
    { holdEval: ok },
    "case-build-eval",
    "m",
    undefined,
    CHARS,
    100,
    now,
  );
  assert.ok(!unpriced.ok && unpriced.status === 500);
  assert.equal(called, 0, "no hold for a model that cannot be charged");

  const good = await charge.holdEval(
    { holdEval: ok },
    "case-build-eval",
    MODEL,
    haiku,
    CHARS,
    100,
    now,
  );
  assert.ok(good.ok && good.holdId === 7);
  assert.equal(seen[0].dayCeilingUsd, 10);
  assert.equal(seen[0].task, "case-build-eval");
  assert.equal(seen[0].worstUsd, meter.worstCaseUsd(haiku, CHARS, 100));

  const broken: ((a: EvalArgs) => Promise<EvalAnswer>)[] = [
    async () => {
      throw new Error("PGRST");
    },
    async () => ({ allowed: true, scope: null, holdId: null }),
    async () => ({ allowed: true, scope: null, holdId: 0 }),
    async () => ({ allowed: true, scope: null, holdId: 1.5 }),
    async () => undefined as unknown as EvalAnswer,
  ];
  for (const b of broken) {
    const r = await charge.holdEval(
      { holdEval: b },
      "case-build-eval",
      MODEL,
      haiku,
      CHARS,
      100,
      now,
    );
    assert.ok(
      !r.ok && r.status === 503 && r.body.error === "meter unavailable",
    );
  }
});

test("C-31a: an evaluation usage row has no user and costs what a resident's would", () => {
  const usage = {
    input_tokens: 1234,
    output_tokens: 321,
    cache_read_input_tokens: 50,
  };
  const e = charge.usageRow(null, "case-build-eval", MODEL, haiku, usage);
  const r = charge.usageRow(RESIDENT, "case-build", MODEL, haiku, usage);
  assert.equal(e.user_id, null);
  assert.equal(e.task, "case-build-eval");
  assert.equal(e.cost_usd, r.cost_usd);
});

test("C-31a: the Edge Function holds the evaluation before the model and settles it after, with no user", () => {
  const src = readFileSync(
    join(shared, "..", "case-build", "index.ts"),
    "utf8",
  );
  const at = (s: string, from = 0) => {
    const i = src.indexOf(s, from);
    assert.ok(i >= 0, s);
    return i;
  };
  // The evaluation needs the server key, and is refused before the body is read without it.
  assert.ok(at('kind === "eval" && !admin') < at("await readCapped(req"));
  // Both paths hold before the model; the evaluation's hold sits in the branch with no resident.
  // C-23: the hold is per attempt (holdFor); the resident's branch returns before the evaluation's hold.
  const residentBranch = at("    if (caller) {", at("const holdFor"));
  assert.ok(
    at("spentUsd: h.spentUsd };\n    }", residentBranch) <
      at(
        "holdEval(deps, task, model, price, inputChars, d.maxTokens, new Date(), dayCap)",
      ),
  );
  const evalHold = at("holdEval(deps, task");
  // C-23: a refused hold returns before runAttempts sends anything (case-build-escalate.test.ts checks the order).
  assert.ok(at("if (!h.ok) return h;", evalHold) < at("const result = await runAttempts("));
  assert.ok(
    src.includes('const task = caller ? "case-build" : "case-build-eval";'),
  );
  // The settle after the answer and the release after a refused model call no longer need a resident.
  assert.equal(src.includes("if (caller && price && holdId !== null)"), false);
  assert.equal(src.includes("if (caller && holdId !== null)"), false);
  // C-23: the charge after each attempt is in _shared/attempts.ts, with the caller's user id or null for the evaluation.
  assert.ok(src.includes("caller ? caller.userId : null,\n    task,"));
  const attempts = readFileSync(join(shared, "attempts.ts"), "utf8");
  assert.ok(attempts.includes("usageRow(userId, task, model, price, answer.usage ?? {})"));
  assert.ok(attempts.indexOf("await deps.send(") < attempts.indexOf("await deps.settle(h.holdId, row)"));
  // The real calls: the service-only function, and an update that matches a null user with IS NULL.
  assert.ok(src.includes('admin.rpc("ai_hold_eval"'));
  assert.ok(src.includes('update.is("user_id", null)'));
  assert.ok(src.includes("p_day_ceiling: a.dayCeilingUsd"));
});

test("C-31a: ai_hold_eval runs as the caller, under the shared lock, for service_role only, with a null user", () => {
  const raw = readFileSync(
    join(migrations, "20261215140000_ai_hold_eval.sql"),
    "utf8",
  );
  const sql = raw.replace(/--.*$/gm, "");
  const sig = "public.ai_hold_eval(text, text, numeric, numeric)";
  assert.match(sql, /create function public\.ai_hold_eval\(/);
  assert.match(sql, /security invoker/);
  assert.match(sql, /set search_path = ''/);
  assert.doesNotMatch(sql, /security definer/i);
  assert.ok(
    sql.includes(
      `revoke execute on function ${sig} from public, anon, authenticated;`,
    ),
  );
  assert.ok(sql.includes(`grant execute on function ${sig} to service_role;`));
  assert.doesNotMatch(sql, /grant [^;]* to [^;]*\b(anon|authenticated)\b/);
  const at = (s: string) => {
    const i = sql.indexOf(s);
    assert.ok(i >= 0, s);
    return i;
  };
  // The same lock key as ai_hold, so evaluation and resident holds are serialised together.
  assert.ok(
    at("pg_advisory_xact_lock(hashtext('gas.ai_hold'))") <
      at("select coalesce(sum(cost_usd), 0) into d"),
  );
  assert.match(
    sql,
    /select coalesce\(sum\(cost_usd\), 0\) into d\s+from public\.ai_usage\s+where created_at >= date_trunc\('day', now\(\) at time zone 'utc'\) at time zone 'utc';/,
  );
  assert.ok(
    at("if d + p_worst > p_day_ceiling then") <
      at("insert into public.ai_usage"),
  );
  assert.match(
    sql,
    /values \(null, left\(p_task, 40\), left\(p_model, 60\), ceil\(p_worst \* 1000000\) \/ 1000000\)/,
  );
  // No resident in it: no per-user sum, count or ceiling.
  assert.doesNotMatch(sql, /user_id =|p_user|p_month_ceiling|p_day_requests/);
  // ai_hold still refuses a null user: the evaluation did not loosen the residents' hold.
  const cap = readFileSync(
    join(migrations, "20261215100000_ai_hold_request_cap.sql"),
    "utf8",
  );
  assert.match(cap, /if p_user is null or p_worst is null/);
});

test("C-31a: the evaluation script stops at a 429, since every later call would meet the same ceiling", () => {
  const src = readFileSync(
    join(__dirname, "..", "scripts", "eval-ai.ts"),
    "utf8",
  );
  assert.ok(
    src.includes(
      "res.status === 401 || res.status === 429 || res.status === 503) break;",
    ),
  );
});

test("S-034e: a run stopped early (429 and the other stops) says it is incomplete and exits non-zero, after logging spend", () => {
  const src = readFileSync(
    join(__dirname, "..", "scripts", "eval-ai.ts"),
    "utf8",
  );
  const at = (s: string, from = 0) => {
    const i = src.indexOf(s, from);
    assert.ok(i >= 0, s);
    return i;
  };
  // The same three statuses that stop the run mark it incomplete, before the stop.
  const mark = at(
    "if (res.status === 401 || res.status === 429 || res.status === 503)\n        stoppedEarly = `HTTP ${res.status} at plan ${n}`;",
  );
  assert.ok(mark < at("res.status === 503) break;"));
  assert.ok(
    at("stoppedEarly = `the $${maxUsd} spend cap") < at("const scored"),
  );
  assert.ok(src.includes("stoppedEarly = `a prompt mismatch at plan ${n}`;"));
  // The summary says so before the scores and in the report's version line, and again at the end.
  const incomplete = at("const incomplete = stoppedEarly");
  assert.ok(src.slice(incomplete, incomplete + 300).includes("INCOMPLETE RUN"));
  assert.ok(
    at("if (incomplete) console.log(incomplete") <
      at("formatReport(evaluatePlans(scored, rulesExtractor))"),
  );
  assert.ok(src.includes('${incomplete ? " (INCOMPLETE)" : ""}'));
  // The exit code is set after the spend row is written, so a stopped run still records what it cost.
  assert.ok(at("fs.appendFileSync(log, row)") < at("process.exitCode = 1;"));
  assert.ok(at("if (incomplete) {") < at("process.exitCode = 1;"));
});
