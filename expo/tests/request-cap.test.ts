/**
 * C-14 (ADR-005 §4): a per-resident cap on model calls per UTC day, checked in the same locked hold as the dollar
 * ceilings (supabase/functions/_shared/charge.ts, public.ai_hold). Fake Supabase calls, a fake model and synthetic ids
 * only; no network.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PRICES } from "../content/ai/pricing";
import { CASE_BUILD_MAX_TOKENS } from "../content/ai/caseBuild";

const shared = join(__dirname, "..", "..", "supabase", "functions", "_shared");
const migrations = join(shared, "..", "..", "migrations");
type Refusal = { ok: false; status: number; body: Record<string, unknown> };
type HoldArgs = {
  userId: string;
  task: string;
  model: string;
  worstUsd: number;
  monthCeilingUsd: number;
  dayCeilingUsd: number;
  dayRequestCap: number;
};
type HoldAnswer = {
  allowed: boolean;
  scope: "requests" | "month" | "day" | null;
  monthSpentUsd: number;
  holdId: number | null;
};
type Deps = {
  verify(jwt: string): Promise<string | null>;
  spent(jwt: string): Promise<number>;
  spentToday(): Promise<number>;
  hold(a: HoldArgs): Promise<HoldAnswer>;
  settle(id: number, row: unknown): Promise<void>;
};
type Price = (typeof PRICES)[string];
// A computed path and local types keep the Deno files out of the app's type check; tsx runs them as plain TypeScript.
type Charge = {
  reserve(
    d: Deps,
    jwt: string,
    p: Price | undefined,
    chars: number,
    maxTokens: number,
    now: Date,
    dailyCeilingUsd?: number,
  ): Promise<{ ok: true; worstUsd: number } | Refusal>;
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
  usageRow(
    u: string,
    task: string,
    model: string,
    p: Price,
    usage: Record<string, number>,
  ): { cost_usd: number };
};
type Meter = {
  DAILY_REQUEST_CAP: number;
  dailyRequestCap(v: string | undefined | null): number;
};
let charge: Charge;
let meter: Meter;
test.before(async () => {
  charge = await import(join(shared, "charge.ts"));
  meter = await import(join(shared, "meter.ts"));
});

const A = "00000000-0000-4000-8000-0000000c1401";
const B = "00000000-0000-4000-8000-0000000c1402";
const haiku = PRICES["claude-haiku-5-5"];
const utcDay = (d: Date) => d.toISOString().slice(0, 10);

/**
 * A fake database with ai_hold's rules (C-14 migration): rows per user per UTC day of the clock; the request cap first,
 * then the month and day ceilings. JavaScript runs one callback at a time, so it is atomic like the locked function.
 */
function world(start: string) {
  const clock = { now: new Date(start) };
  const rows: { id: number; user: string; day: string; usd: number }[] = [];
  const seenCaps: number[] = [];
  const deps: Deps = {
    verify: async (jwt) => (jwt === "jwt-a" ? A : jwt === "jwt-b" ? B : null),
    spent: async () => 0,
    spentToday: async () => 0,
    hold: async (a) => {
      seenCaps.push(a.dayRequestCap);
      const today = utcDay(clock.now);
      const n = rows.filter(
        (r) => r.user === a.userId && r.day === today,
      ).length;
      if (n >= a.dayRequestCap)
        return {
          allowed: false,
          scope: "requests",
          monthSpentUsd: 0,
          holdId: null,
        };
      rows.push({
        id: rows.length + 1,
        user: a.userId,
        day: today,
        usd: a.worstUsd,
      });
      return {
        allowed: true,
        scope: null,
        monthSpentUsd: 0,
        holdId: rows.length,
      };
    },
    settle: async (id, row) => {
      const r = rows.find((x) => x.id === id);
      if (r) r.usd = (row as { cost_usd: number }).cost_usd;
    },
  };
  return { clock, rows, deps, seenCaps };
}

/**
 * The metered path of supabase/functions/case-build/index.ts, step for step: reserve, hold, and only then the model
 * call and the settle. The source-order test below holds index.ts to this order.
 */
async function call(
  w: ReturnType<typeof world>,
  user: string,
  model: { calls: number },
  cap: number,
) {
  const r = await charge.reserve(
    w.deps,
    "jwt",
    haiku,
    4_000,
    CASE_BUILD_MAX_TOKENS,
    w.clock.now,
    100,
  );
  if (!r.ok) return r;
  const h = await charge.hold(
    w.deps,
    user,
    "case-build",
    "claude-haiku-5-5",
    r.worstUsd,
    w.clock.now,
    100,
    cap,
  );
  if (!h.ok) return h;
  model.calls += 1;
  const usage = { input_tokens: 1000, output_tokens: 200 };
  await w.deps.settle(
    h.holdId,
    charge.usageRow(user, "case-build", "claude-haiku-5-5", haiku, usage),
  );
  return { ok: true as const, status: 200 };
}

test("C-14: under the cap calls go through; at the cap the next is 429 with scope requests, no model call, no charge", async () => {
  const w = world("2026-12-15T09:00:00Z");
  const model = { calls: 0 };
  for (let i = 0; i < 60; i++) {
    const r = await call(w, A, model, 60);
    assert.equal(r.ok, true, `call ${i + 1}`);
  }
  assert.equal(model.calls, 60);
  assert.equal(w.rows.length, 60);
  const charged = w.rows.reduce((s, r) => s + r.usd, 0);

  const over = await call(w, A, model, 60);
  assert.equal(over.ok, false);
  if (!over.ok && "body" in over) {
    assert.equal(over.status, 429);
    assert.deepEqual(over.body, {
      error: "daily request limit reached",
      scope: "requests",
      resumes: "2026-12-16",
    });
  }
  assert.equal(model.calls, 60, "no model call after the cap");
  assert.equal(w.rows.length, 60, "no row written");
  assert.equal(
    w.rows.reduce((s, r) => s + r.usd, 0),
    charged,
    "nothing charged",
  );
  // The cap the hold enforced is the one passed in.
  assert.ok(w.seenCaps.every((c) => c === 60));
});

test("C-14: the cap counts per resident and per UTC day", async () => {
  const w = world("2026-12-15T23:58:00Z");
  const model = { calls: 0 };
  for (let i = 0; i < 3; i++)
    assert.equal((await call(w, A, model, 3)).ok, true);
  assert.equal((await call(w, A, model, 3)).ok, false);
  // Another resident is not affected by A's count.
  assert.equal((await call(w, B, model, 3)).ok, true);
  // Just past midnight UTC A starts a new day; yesterday's rows no longer count.
  w.clock.now = new Date("2026-12-16T00:00:01Z");
  assert.equal((await call(w, A, model, 3)).ok, true);
  assert.equal(model.calls, 5);
  // Concurrent calls cannot pass the cap together: 10 at once with 2 left today, exactly 2 go through.
  const before = model.calls;
  const results = await Promise.all(
    Array.from({ length: 10 }, () => call(w, A, model, 3)),
  );
  assert.equal(results.filter((r) => r.ok).length, 2);
  assert.equal(model.calls - before, 2);
});

test("C-14: a requests refusal from the database is a 429 naming tomorrow; the default cap is passed when none is given", async () => {
  const seen: number[] = [];
  const deps = {
    ...world("2026-12-15T12:00:00Z").deps,
    hold: async (a: HoldArgs): Promise<HoldAnswer> => {
      seen.push(a.dayRequestCap);
      return {
        allowed: false,
        scope: "requests",
        monthSpentUsd: 3,
        holdId: null,
      };
    },
  };
  const r = await charge.hold(
    deps,
    A,
    "case-build",
    "m",
    0.01,
    new Date("2026-12-31T22:00:00Z"),
  );
  assert.ok(!r.ok);
  assert.equal(r.status, 429);
  assert.deepEqual(r.body, {
    error: "daily request limit reached",
    scope: "requests",
    resumes: "2027-01-01",
  });
  assert.deepEqual(seen, [60]);
});

test("C-14: the cap comes from GAS_DAILY_REQUEST_CAP, or 60 when unset or not a positive whole number", () => {
  assert.equal(meter.DAILY_REQUEST_CAP, 60);
  assert.equal(meter.dailyRequestCap("25"), 25);
  assert.equal(meter.dailyRequestCap("200"), 200);
  for (const v of [undefined, null, "", "0", "-3", "2.5", "ten", "Infinity"])
    assert.equal(meter.dailyRequestCap(v), 60, String(v));
});

test("C-14: the Edge Function passes the cap into the hold, and returns before the model when the hold refuses", () => {
  const src = readFileSync(
    join(shared, "..", "case-build", "index.ts"),
    "utf8",
  );
  const at = (s: string) => {
    const i = src.indexOf(s);
    assert.ok(i >= 0, s);
    return i;
  };
  assert.ok(
    src.includes('dailyRequestCap(Deno.env.get("GAS_DAILY_REQUEST_CAP"))'),
  );
  assert.ok(src.includes("p_day_requests: a.dayRequestCap"));
  assert.ok(at("dayCap, requestCap)") < at("if (!h.ok) return h;"));
  // C-23: a refused hold returns before runAttempts sends (case-build-escalate.test.ts), and a refused first hold
  // answers with the hold's own status.
  assert.ok(at("if (!h.ok) return h;") < at("const result = await runAttempts("));
  assert.ok(src.includes('if (result.kind === "refused") return json(result.refusal.body, result.refusal.status);'));
});

test("C-14: the request-cap hold runs as the caller, under the lock, for service_role only", () => {
  const raw = readFileSync(
    join(migrations, "20261215100000_ai_hold_request_cap.sql"),
    "utf8",
  );
  const sql = raw.replace(/--.*$/gm, "");
  const sig =
    "public.ai_hold(uuid, text, text, numeric, numeric, numeric, integer)";
  assert.match(sql, /create function public\.ai_hold\(/);
  assert.match(sql, /p_day_requests integer/);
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
  // Lock first, then the resident's count since the start of the UTC day, refused before any row is written.
  assert.ok(
    at("pg_advisory_xact_lock(hashtext('gas.ai_hold'))") <
      at("select count(*) into n"),
  );
  assert.match(
    sql,
    /select count\(\*\) into n\s+from public\.ai_usage\s+where user_id = p_user\s+and created_at >= date_trunc\('day', now\(\) at time zone 'utc'\) at time zone 'utc';/,
  );
  assert.ok(
    at("if n >= p_day_requests then") < at("insert into public.ai_usage"),
  );
  assert.ok(at("'requests'::text") < at("insert into public.ai_usage"));
  assert.match(sql, /p_day_requests is null or p_day_requests < 1/);
});
