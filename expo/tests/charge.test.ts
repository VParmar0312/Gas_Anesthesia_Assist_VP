/**
 * C-22b (D-21): the case builder identifies the resident, checks the monthly budget and charges each call
 * (supabase/functions/_shared/charge.ts), with fake Supabase calls and synthetic ids only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "./helpers/assertGuard.cjs";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { callCost, PRICES } from "../content/ai/pricing";
import {
  CASE_BUILD_MAX_TOKENS,
  CASE_BUILD_MODELS,
} from "../content/ai/caseBuild";

const shared = join(__dirname, "..", "..", "supabase", "functions", "_shared");
// A computed path and a local type keep the Deno file (which imports "./meter.ts") out of the app's type check.
type Refusal = { ok: false; status: number; body: Record<string, unknown> };
type Decision = {
  allow: boolean;
  level: string;
  spentUsd: number;
  remainingUsd: number;
  resumes?: string;
};
type Deps = {
  verify(jwt: string): Promise<string | null>;
  spent(jwt: string): Promise<number>;
  spentToday(): Promise<number>;
  hold(a: {
    userId: string;
    task: string;
    model: string;
    worstUsd: number;
    monthCeilingUsd: number;
    dayCeilingUsd: number;
  }): Promise<{
    allowed: boolean;
    scope: "month" | "day" | null;
    monthSpentUsd: number;
    holdId: number | null;
  }>;
  settle(id: number, row: unknown): Promise<void>;
};
type Price = (typeof PRICES)[string];
type Row = {
  user_id: string;
  task: string;
  model: string;
  input_tokens: number;
  cache_read_tokens: number;
  cache_write_tokens: number;
  output_tokens: number;
  cost_usd: number;
};
type Charge = {
  bearer(h: string | null | undefined): string | null;
  identify(
    d: Deps,
    h: string | null | undefined,
  ): Promise<{ ok: true; userId: string; jwt: string } | Refusal>;
  reserve(
    d: Deps,
    jwt: string,
    p: Price | undefined,
    chars: number,
    maxTokens: number,
    now: Date,
    dailyCeilingUsd?: number,
  ): Promise<{ ok: true; decision: Decision; worstUsd: number } | Refusal>;
  hold(
    d: Deps,
    userId: string,
    task: string,
    model: string,
    worstUsd: number,
    now: Date,
    dailyCeilingUsd?: number,
  ): Promise<{ ok: true; holdId: number; spentUsd: number } | Refusal>;
  usageRow(
    u: string,
    task: string,
    model: string,
    p: Price,
    usage: Record<string, number | null | undefined>,
  ): Row;
  meterAfter(
    spent: number,
    cost: number,
    now: Date,
  ): { level: string; remainingUsd: number };
};
let charge: Charge;
test.before(async () => {
  charge = await import(join(shared, "charge.ts"));
});

const USER = "00000000-0000-4000-8000-000000000001";
const now = new Date("2026-12-09T18:00:00Z");
const haiku = PRICES["claude-haiku-5-5"];
const sonnet = PRICES["claude-sonnet-5-5"];

function fakes(
  opts: {
    spent?: number;
    spentThrows?: boolean;
    today?: number;
    todayThrows?: boolean;
    holdThrows?: boolean;
    good?: string;
  } = {},
) {
  const rows: unknown[] = [];
  const seen: string[] = [];
  const held: { id: number; usd: number }[] = [];
  const deps = {
    verify: async (jwt: string) => {
      seen.push(jwt);
      return jwt === (opts.good ?? "good-token") ? USER : null;
    },
    spent: async () => {
      if (opts.spentThrows) throw new Error("PGRST");
      return opts.spent ?? 0;
    },
    spentToday: async () => {
      if (opts.todayThrows) throw new Error("PGRST");
      return opts.today ?? 0;
    },
    // A fake ai_hold with the database's rule: under both ceilings, a row at the worst case. JavaScript runs one
    // callback at a time, so this fake is atomic the way the locked database function is.
    hold: async (a: Parameters<Deps["hold"]>[0]) => {
      if (opts.holdThrows) throw new Error("PGRST");
      const month = (opts.spent ?? 0) + held.reduce((x, h) => x + h.usd, 0);
      const day = (opts.today ?? 0) + held.reduce((x, h) => x + h.usd, 0);
      if (month + a.worstUsd > a.monthCeilingUsd)
        return {
          allowed: false,
          scope: "month" as const,
          monthSpentUsd: month,
          holdId: null,
        };
      if (day + a.worstUsd > a.dayCeilingUsd)
        return {
          allowed: false,
          scope: "day" as const,
          monthSpentUsd: month,
          holdId: null,
        };
      held.push({ id: held.length + 1, usd: a.worstUsd });
      return {
        allowed: true,
        scope: null,
        monthSpentUsd: month,
        holdId: held.length,
      };
    },
    settle: async (id: number, row: unknown) => {
      rows.push({ id, row });
    },
  };
  return { deps, rows, seen, held };
}

test("C-22b: only a Bearer token Supabase recognises gets through", async () => {
  const { deps, seen } = fakes();
  assert.equal(charge.bearer("Bearer abc.def"), "abc.def");
  assert.equal(charge.bearer("bearer   abc"), "abc");
  assert.equal(charge.bearer("Basic abc"), null);
  assert.equal(charge.bearer("Bearer"), null);
  assert.equal(charge.bearer(null), null);

  for (const h of [null, "", "Basic x", "Bearer forged"]) {
    const r = await charge.identify(deps, h);
    assert.equal(r.ok, false, String(h));
    if (!r.ok) assert.equal(r.status, 401);
  }
  // A header with no token never reaches Supabase.
  assert.deepEqual(seen, ["forged"]);
  const ok = await charge.identify(deps, "Bearer good-token");
  assert.deepEqual(ok, { ok: true, userId: USER, jwt: "good-token" });

  const throwing = {
    ...deps,
    verify: async () => {
      throw new Error("network");
    },
  };
  const r = await charge.identify(throwing, "Bearer good-token");
  assert.equal(r.ok, false);
});

test("C-22b: the budget check refuses at the ceiling, fails closed, and names the day it resumes", async () => {
  const maxTokens = CASE_BUILD_MAX_TOKENS;
  const fresh = await charge.reserve(
    fakes().deps,
    "t",
    haiku,
    30_000,
    maxTokens,
    now,
  );
  assert.ok(fresh.ok && fresh.decision.level === "normal");

  const warn = await charge.reserve(
    fakes({ spent: 11 }).deps,
    "t",
    haiku,
    30_000,
    maxTokens,
    now,
  );
  assert.ok(
    warn.ok && warn.decision.level === "warn" && warn.decision.spentUsd === 11,
  );

  // $14.99 spent: a Sonnet call's worst case (about $0.05) would cross $15, so it is refused.
  const full = await charge.reserve(
    fakes({ spent: 14.99 }).deps,
    "t",
    sonnet,
    30_000,
    maxTokens,
    now,
  );
  assert.equal(full.ok, false);
  if (!full.ok) {
    assert.equal(full.status, 429);
    assert.equal(full.body.resumes, "2027-01-01");
  }

  const down = await charge.reserve(
    fakes({ spentThrows: true }).deps,
    "t",
    haiku,
    30_000,
    maxTokens,
    now,
  );
  assert.ok(!down.ok && down.status === 503);
  const nan = await charge.reserve(
    { ...fakes().deps, spent: async () => NaN },
    "t",
    haiku,
    1,
    1,
    now,
  );
  assert.ok(!nan.ok && nan.status === 503);
  const unpriced = await charge.reserve(
    fakes().deps,
    "t",
    undefined,
    1,
    1,
    now,
  );
  assert.ok(!unpriced.ok && unpriced.status === 500);
});

test("L-25: a ceiling on every account's spend today refuses new calls, fails closed, and names tomorrow", async () => {
  // Synthetic: $9.99 spent across all accounts today, a $10 day ceiling, a Sonnet call (worst case about $0.05).
  const full = await charge.reserve(
    fakes({ today: 9.99 }).deps,
    "t",
    sonnet,
    4_000,
    CASE_BUILD_MAX_TOKENS,
    now,
    10,
  );
  assert.ok(!full.ok);
  assert.equal(full.status, 429);
  assert.deepEqual(full.body, {
    error: "daily AI limit reached",
    scope: "day",
    resumes: "2026-12-10",
  });
  // The same spend under a $20 ceiling (the owner's GAS_DAILY_CEILING_USD) leaves room.
  const room = await charge.reserve(
    fakes({ today: 9.99 }).deps,
    "t",
    sonnet,
    4_000,
    CASE_BUILD_MAX_TOKENS,
    now,
    20,
  );
  assert.ok(room.ok);
  // Without a value passed, the default ($10) applies.
  const dflt = await charge.reserve(
    fakes({ today: 9.99 }).deps,
    "t",
    sonnet,
    4_000,
    CASE_BUILD_MAX_TOKENS,
    now,
  );
  assert.ok(!dflt.ok && dflt.status === 429);
  // An unreadable or non-numeric day total refuses rather than letting the call through.
  for (const deps of [
    fakes({ todayThrows: true }).deps,
    { ...fakes().deps, spentToday: async () => NaN },
  ]) {
    const r = await charge.reserve(deps, "t", haiku, 1, 1, now, 10);
    assert.ok(!r.ok && r.status === 503);
  }
  // The resident's own monthly ceiling is checked first: at $15 that refusal wins, whatever today's total.
  const month = await charge.reserve(
    fakes({ spent: 15, today: 50 }).deps,
    "t",
    haiku,
    1,
    1,
    now,
    10,
  );
  assert.ok(!month.ok && month.status === 429);
  assert.equal(month.body.error, "monthly AI budget reached");
});

test("L-25: the day ceiling comes from GAS_DAILY_CEILING_USD, or $10 when unset or not a positive number", async () => {
  const meter = (await import(join(shared, "meter.ts"))) as {
    dailyCeiling(v: string | undefined | null): number;
    dayStart(now: Date): string;
  };
  assert.equal(meter.dailyCeiling("25"), 25);
  for (const v of [undefined, null, "", "0", "-3", "ten"])
    assert.equal(meter.dailyCeiling(v), 10, String(v));
  assert.equal(meter.dayStart(now), "2026-12-09T00:00:00.000Z");
  // The server reads the all-accounts total with the server key, and the database function is closed to residents.
  const sql = readFileSync(
    join(
      shared,
      "..",
      "..",
      "migrations",
      "20261210200000_ai_day_spend_all.sql",
    ),
    "utf8",
  );
  assert.match(sql, /security invoker/);
  assert.match(
    sql,
    /revoke execute on function public\.ai_day_spend_all\(\) from public, anon, authenticated/,
  );
  assert.match(
    sql,
    /grant execute on function public\.ai_day_spend_all\(\) to service_role/,
  );
});

test("C-22b: the usage row matches the app's price table and never undercounts", () => {
  const usage = {
    input_tokens: 2345,
    output_tokens: 1777,
    cache_read_input_tokens: 4100,
    cache_creation_input_tokens: null,
  };
  const row = charge.usageRow(
    USER,
    "case-build",
    "claude-haiku-5-5",
    haiku,
    usage,
  );
  assert.equal(row.user_id, USER);
  assert.equal(row.task, "case-build");
  assert.equal(row.input_tokens, 2345);
  assert.equal(row.cache_read_tokens, 4100);
  assert.equal(row.cache_write_tokens, 0);
  assert.equal(row.output_tokens, 1777);
  const exact = callCost("claude-haiku-5-5", usage);
  assert.ok(
    row.cost_usd >= exact && row.cost_usd - exact < 1e-6,
    `${row.cost_usd} vs ${exact}`,
  );
  assert.equal(Math.round(row.cost_usd * 1e6), row.cost_usd * 1e6);

  // Bad counts from upstream cannot make a negative or fractional row (the table's checks would refuse it).
  const odd = charge.usageRow(USER, "x".repeat(50), "m", haiku, {
    input_tokens: -5,
    output_tokens: 2.7,
  });
  assert.equal(odd.input_tokens, 0);
  assert.equal(odd.output_tokens, 2);
  assert.equal(odd.task.length, 40);
  assert.ok(odd.cost_usd >= 0);
});

test("C-22b: after a call the app hears the level and dollars left, after this call", () => {
  assert.deepEqual(charge.meterAfter(4.999, 0.002, now), {
    level: "over-target",
    remainingUsd: 9.99,
  });
  assert.deepEqual(charge.meterAfter(0, 0.002, now), {
    level: "normal",
    remainingUsd: 14.99,
  });
  assert.equal(charge.meterAfter(14.999, 0.01, now).remainingUsd, 0);
});

test("C-22b: every model the server can run has a price in the generated file", () => {
  const data = JSON.parse(readFileSync(join(shared, "caseBuild.json"), "utf8"));
  for (const m of Object.values(CASE_BUILD_MODELS)) {
    assert.ok(data.models.includes(m), m);
    assert.deepEqual(data.prices[m], PRICES[m], m);
  }
});

test("C-22b: the Edge Function asks for a resident before it reads the body, and charges after the call", () => {
  const src = readFileSync(
    join(shared, "..", "case-build", "index.ts"),
    "utf8",
  );
  const at = (s: string) => {
    const i = src.indexOf(s);
    assert.ok(i >= 0, s);
    return i;
  };
  // C-14: the body is read through the byte-capped reader (supabase/functions/_shared/body.ts), not req.text().
  assert.ok(at("identify(deps") < at("await readCapped(req"));
  assert.ok(at("await readCapped(req") < at("reserve(deps"));
  assert.equal(src.includes("req.text()"), false);
  assert.ok(at("reserve(deps") < at("hold(deps"));
  // C-23: the hold, the model call and the charge run per attempt in _shared/attempts.ts (runAttempts).
  assert.ok(at("hold(deps") < at("runAttempts("));
  assert.ok(src.includes("client.messages.create"));
  const attempts = readFileSync(join(shared, "attempts.ts"), "utf8");
  const inAttempts = (s: string) => {
    const i = attempts.indexOf(s);
    assert.ok(i >= 0, s);
    return i;
  };
  assert.ok(inAttempts("await deps.hold(model)") < inAttempts("await deps.send("));
  assert.ok(inAttempts("await deps.send(") < inAttempts("await deps.settle(h.holdId, row)"));
  // The evaluation path is the only unmetered one, and it needs the exact token (and, C-31, the dev-only switch).
  assert.ok(src.includes('req.headers.get("x-gas-eval-token")'));
  assert.ok(
    readFileSync(join(shared, "request.ts"), "utf8").includes(
      "sameToken(evalToken, given)",
    ),
  );
  assert.ok(at('Deno.env.get("GAS_ALLOW_EVAL_TOKEN")') < at("identify(deps"));
  // Nothing from the request or the answer is logged.
  assert.equal((src.match(/console\./g) ?? []).length, 0);
  // L-29: a failed correction leaves the hold at the worst case, and the meter the app sees says so.
  assert.ok(attempts.includes("Math.max(h.worstUsd, row.cost_usd)"));
});

test("L-29: requests in flight cannot pass the ceilings together; the hold refuses and fails closed", async () => {
  // Synthetic: $14.80 spent this month; 10 Sonnet requests at once (worst case about $0.05 each) under a $15 ceiling.
  const { deps, held } = fakes({ spent: 14.8 });
  const one = async () => {
    const r = await charge.reserve(
      deps,
      "good-token",
      sonnet,
      4_000,
      CASE_BUILD_MAX_TOKENS,
      now,
      100,
    );
    if (!r.ok) return r.status;
    const h = await charge.hold(
      deps,
      USER,
      "case-build",
      "claude-sonnet-5-5",
      r.worstUsd,
      now,
      100,
    );
    return h.ok ? 200 : h.status;
  };
  const results = await Promise.all(Array.from({ length: 10 }, one));
  const allowed = results.filter((x) => x === 200).length;
  // Each step-2 check saw $14.80 and passed; only as many holds as fit under $15 went through.
  assert.equal(results.filter((x) => x === 429).length, 10 - allowed);
  assert.ok(allowed >= 1 && allowed < 10, `${allowed} allowed`);
  assert.ok(14.8 + held.reduce((a, h) => a + h.usd, 0) <= 15 + 1e-9);

  // The same across accounts: today's ceiling, refused with the day wording.
  const day = fakes({ today: 9.99 });
  const d = await charge.hold(
    day.deps,
    USER,
    "case-build",
    "claude-sonnet-5-5",
    0.05,
    now,
    10,
  );
  assert.ok(!d.ok);
  assert.equal(d.status, 429);
  assert.deepEqual(d.body, {
    error: "daily AI limit reached",
    scope: "day",
    resumes: "2026-12-10",
  });
  const m = await charge.hold(
    fakes({ spent: 14.99 }).deps,
    USER,
    "case-build",
    "m",
    0.05,
    now,
    10,
  );
  assert.ok(!m.ok);
  assert.deepEqual(m.body, {
    error: "monthly AI budget reached",
    level: "ceiling",
    resumes: "2027-01-01",
  });

  // Unreadable answers refuse rather than let the call through.
  const broken = [
    fakes({ holdThrows: true }).deps,
    {
      ...fakes().deps,
      hold: async () => ({
        allowed: true,
        scope: null,
        monthSpentUsd: NaN,
        holdId: 1,
      }),
    },
    {
      ...fakes().deps,
      hold: async () => ({
        allowed: true,
        scope: null,
        monthSpentUsd: 0,
        holdId: null,
      }),
    },
    {
      ...fakes().deps,
      hold: async () => ({
        allowed: true,
        scope: null,
        monthSpentUsd: 0,
        holdId: 0,
      }),
    },
  ] as Deps[];
  for (const b of broken) {
    const r = await charge.hold(b, USER, "case-build", "m", 0.01, now, 10);
    assert.ok(!r.ok && r.status === 503);
  }
  const ok = await charge.hold(
    fakes({ spent: 2 }).deps,
    USER,
    "case-build",
    "m",
    0.01,
    now,
    10,
  );
  assert.ok(ok.ok && ok.holdId === 1 && ok.spentUsd === 2);
});
