/**
 * C-22b (D-21): the case builder identifies the resident, checks the monthly budget and charges each call
 * (supabase/functions/_shared/charge.ts), with fake Supabase calls and synthetic ids only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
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
  record(row: unknown): Promise<void>;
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
  ): Promise<{ ok: true; decision: Decision } | Refusal>;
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
  opts: { spent?: number; spentThrows?: boolean; good?: string } = {},
) {
  const rows: unknown[] = [];
  const seen: string[] = [];
  const deps = {
    verify: async (jwt: string) => {
      seen.push(jwt);
      return jwt === (opts.good ?? "good-token") ? USER : null;
    },
    spent: async () => {
      if (opts.spentThrows) throw new Error("PGRST");
      return opts.spent ?? 0;
    },
    record: async (row: unknown) => {
      rows.push(row);
    },
  };
  return { deps, rows, seen };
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
  assert.ok(at("identify(deps") < at("await req.text()"));
  assert.ok(at("await req.text()") < at("reserve(deps"));
  assert.ok(at("reserve(deps") < at("client.messages.create"));
  assert.ok(at("client.messages.create") < at("deps.record(row)"));
  // The evaluation path is the only unmetered one, and it needs the exact token.
  assert.ok(src.includes('req.headers.get("x-gas-eval-token")'));
  assert.ok(src.includes("sameToken(evalToken, given)"));
  // Nothing from the request or the answer is logged.
  assert.equal((src.match(/console\./g) ?? []).length, 0);
  assert.ok(src.includes("charged = false"));
});
