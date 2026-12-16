/**
 * S-034e: a failed model call in case-build releases its hold to $0 only when the API refused the request (HTTP
 * 400-499). A connection error, timeout or abort is an APIError subclass in @anthropic-ai/sdk with no status, and a 5xx
 * answer may follow a served request; both keep the worst-case row (supabase/functions/_shared/release.ts). Fake error
 * classes shaped like the SDK's, fake rows and synthetic ids only; no network.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const shared = join(__dirname, "..", "..", "supabase", "functions", "_shared");

// The SDK's hierarchy (assumed from @anthropic-ai/sdk's error module, not installed in this repository): every class
// below extends APIError; the connection, timeout and abort errors carry no status.
class APIError extends Error {
  status: number | undefined;
  constructor(status?: number) {
    super("api error");
    this.status = status;
  }
}
class APIUserAbortError extends APIError {}
class APIConnectionError extends APIError {}
class APIConnectionTimeoutError extends APIConnectionError {}
class BadRequestError extends APIError {}
class RateLimitError extends APIError {}
class InternalServerError extends APIError {}
const sdk = { APIError, APIConnectionError, APIUserAbortError };

type Releasable = (e: unknown, s: typeof sdk) => boolean;
// A computed path keeps the Deno file out of the app's type check; tsx runs it as plain TypeScript.
let releasable: Releasable;
test.before(async () => {
  ({ releasable } = await import(join(shared, "release.ts")));
});

test("S-034e: only a 4xx answer from the API releases the hold", () => {
  for (const e of [
    new BadRequestError(400),
    new APIError(401),
    new APIError(403),
    new APIError(404),
    new APIError(413),
    new RateLimitError(429),
  ])
    assert.equal(releasable(e, sdk), true, String(e.status));
  for (const e of [
    new APIConnectionError(),
    new APIConnectionTimeoutError(),
    new APIUserAbortError(),
    // A connection error that somehow carries a status is still not an answer.
    new APIConnectionError(400),
    new APIConnectionTimeoutError(408),
    new APIUserAbortError(400),
    // 408 (request timeout) and 499 (client closed the request) may come after the model worked: keep the charge.
    new APIError(408),
    new APIError(499),
    new InternalServerError(500),
    new APIError(529),
    new APIError(399),
    new APIError(),
    new APIError(Number.NaN),
    new APIError(400.5),
    new Error("network"),
    { status: 400 },
    undefined,
    "400",
  ])
    assert.equal(releasable(e, sdk), false, String(e));
});

/**
 * The catch of supabase/functions/case-build/index.ts, step for step (the source test below holds index.ts to it):
 * an APIError that is releasable settles the hold to $0; anything else leaves the worst-case row.
 */
async function failedCall(
  rows: { id: number; user: string | null; usd: number }[],
  holdId: number,
  user: string | null,
  e: unknown,
) {
  const settle = async (id: number, usd: number) => {
    const r = rows.find((x) => x.id === id && x.user === user);
    if (r) r.usd = usd;
  };
  if (e instanceof APIError) {
    if (releasable(e, sdk)) await settle(holdId, 0);
    return {
      status: 502,
      body: { error: "model call failed", status: e.status ?? 0 },
    };
  }
  return { status: 502, body: { error: "model call failed" } };
}

test("S-034e: resident and evaluation holds stay at the worst case after a connection error, timeout, abort or 5xx", async () => {
  const WORST = 0.25;
  for (const user of ["00000000-0000-4000-8000-0000000034e1", null]) {
    for (const [e, kept] of [
      [new BadRequestError(400), false],
      [new RateLimitError(429), false],
      [new APIConnectionError(), true],
      [new APIConnectionTimeoutError(), true],
      [new APIUserAbortError(), true],
      [new InternalServerError(500), true],
      [new Error("socket hang up"), true],
    ] as const) {
      const rows = [{ id: 1, user, usd: WORST }];
      const r = await failedCall(rows, 1, user, e);
      assert.equal(r.status, 502);
      assert.equal(
        rows[0].usd,
        kept ? WORST : 0,
        `${user} ${e.constructor.name}`,
      );
    }
  }
});

test("S-034e: the Edge Function releases a hold only through releasable, with the SDK's own classes", () => {
  const src = readFileSync(
    join(shared, "..", "case-build", "index.ts"),
    "utf8",
  );
  const at = (s: string, from = 0) => {
    const i = src.indexOf(s, from);
    assert.ok(i >= 0, s);
    return i;
  };
  assert.ok(
    src.includes('import { releasable } from "../_shared/release.ts";'),
  );
  // C-23: the release moved with the model call into _shared/attempts.ts; the function passes the SDK's classes.
  assert.ok(
    at('import { releasable } from "../_shared/release.ts";') <
      at("releasable: (e) => releasable(e, Anthropic),"),
  );
  const attempts = readFileSync(join(shared, "attempts.ts"), "utf8");
  const inA = (s: string, from = 0) => {
    const i = attempts.indexOf(s, from);
    assert.ok(i >= 0, s);
    return i;
  };
  const caught = inA("} catch (e) {", inA("await deps.send("));
  const gate = inA("if (deps.releasable(e)) {", caught);
  assert.ok(gate < inA("await deps.settle(h.holdId, usageRow(userId, task, model, ZERO, {}));", gate));
  // The zero settle appears once, behind the gate.
  assert.equal(attempts.split("usageRow(userId, task, model, ZERO").length, 2);
});
