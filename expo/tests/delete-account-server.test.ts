/**
 * C-08 (App Store guideline 5.1.1(v)): the delete-account Edge Function deletes only the account its access token
 * belongs to (supabase/functions/_shared/deleteAccount.ts), with fake Supabase calls and synthetic ids only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const functions = join(__dirname, "..", "..", "supabase", "functions");
const shared = join(functions, "_shared");
// A computed path and a local type keep the Deno file (which imports "./charge.ts") out of the app's type check.
type Deps = {
  verify(jwt: string): Promise<string | null>;
  deleteUser(userId: string): Promise<void>;
};
type Answer = { status: number; body: Record<string, unknown> };
const server = (): Promise<{
  deleteAccount(deps: Deps, method: string, auth: string | null | undefined): Promise<Answer>;
}> => import(join(shared, "deleteAccount.ts"));

const USER = "11111111-2222-4333-8444-555555555555";
const OTHER = "99999999-8888-4777-8666-555555555555";

function fakes(opts: { refuseDelete?: boolean } = {}) {
  const deleted: string[] = [];
  const deps: Deps = {
    verify: async (jwt) => (jwt === "good.access.token" ? USER : null),
    deleteUser: async (id) => {
      if (opts.refuseDelete) throw new Error("user_not_found");
      deleted.push(id);
    },
  };
  return { deps, deleted };
}

test("C-08: no token, a malformed header or a token Supabase does not know is 401, and nothing is deleted", async () => {
  const { deleteAccount } = await server();
  const { deps, deleted } = fakes();
  for (const auth of [null, undefined, "", "Basic abc", "Bearer", "Bearer wrong.token"]) {
    const r = await deleteAccount(deps, "POST", auth);
    assert.equal(r.status, 401, String(auth));
    assert.deepEqual(r.body, { error: "sign in required" });
  }
  const thrower: Deps = {
    verify: async () => {
      throw new Error("down");
    },
    deleteUser: async (id) => void deleted.push(id),
  };
  assert.equal((await deleteAccount(thrower, "POST", "Bearer good.access.token")).status, 401);
  assert.deepEqual(deleted, []);
});

test("C-08: only POST; other methods are 405 before the token is checked", async () => {
  const { deleteAccount } = await server();
  const { deps, deleted } = fakes();
  let verified = 0;
  const counting: Deps = { ...deps, verify: async (j) => (verified++, deps.verify(j)) };
  for (const m of ["GET", "PUT", "DELETE", "PATCH", "OPTIONS"]) {
    const r = await deleteAccount(counting, m, "Bearer good.access.token");
    assert.equal(r.status, 405, m);
    assert.deepEqual(r.body, { error: "POST only" });
  }
  assert.equal(verified, 0);
  assert.deepEqual(deleted, []);
});

test("C-08: a valid token deletes that token's user through Auth admin delete and answers {deleted: true}", async () => {
  const { deleteAccount } = await server();
  const { deps, deleted } = fakes();
  const r = await deleteAccount(deps, "POST", "Bearer good.access.token");
  assert.deepEqual(r, { status: 200, body: { deleted: true } });
  assert.deepEqual(deleted, [USER]);
});

test("C-08: the function never reads a user id from the request (the handler takes no body; a body naming another user changes nothing)", async () => {
  const { deleteAccount } = await server();
  assert.equal(deleteAccount.length, 3, "method, Authorization header and deps only: no body parameter");
  const { deps, deleted } = fakes();
  // Even a caller that could hand the handler extra arguments cannot steer it to another account.
  const r = await (deleteAccount as unknown as (...a: unknown[]) => Promise<Answer>)(
    deps,
    "POST",
    "Bearer good.access.token",
    { user_id: OTHER, userId: OTHER, id: OTHER },
  );
  assert.equal(r.status, 200);
  assert.deepEqual(deleted, [USER]);
  assert.ok(!deleted.includes(OTHER));

  // Source check: neither the handler nor the Edge Function reads the request body or a user id other than the token's.
  const index = readFileSync(join(functions, "delete-account", "index.ts"), "utf8");
  const core = readFileSync(join(shared, "deleteAccount.ts"), "utf8");
  for (const [name, src] of [["index.ts", index], ["deleteAccount.ts", core]] as const) {
    const code = src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
    assert.doesNotMatch(code, /\breq\.(json|text|body|formData|arrayBuffer|blob)\b/, name);
    assert.doesNotMatch(code, /\bawait\s+req\b/, name);
    assert.doesNotMatch(code, /user_id|searchParams|new URL\(/, name);
  }
  assert.match(index, /deleteUser\(userId\)/);
  assert.match(core, /deps\.deleteUser\(who\.userId\)/, "the id passed to delete is the verified token's");
});

test("C-08: a refused delete is 502 and says nothing more; neither file logs anything", async () => {
  const { deleteAccount } = await server();
  const { deps } = fakes({ refuseDelete: true });
  const r = await deleteAccount(deps, "POST", "Bearer good.access.token");
  assert.deepEqual(r, { status: 502, body: { error: "delete failed" } });
  for (const f of [join(functions, "delete-account", "index.ts"), join(shared, "deleteAccount.ts")])
    assert.doesNotMatch(readFileSync(f, "utf8"), /console\.|Deno\.stdout|Deno\.stderr/, f);
});

test("C-08: profiles and ai_usage rows go with the auth user (ON DELETE CASCADE), so the function deletes only the user", () => {
  const sql = readFileSync(
    join(__dirname, "..", "..", "supabase", "migrations", "20261209190000_profiles_ai_usage.sql"),
    "utf8",
  );
  assert.match(sql, /id uuid primary key references auth\.users \(id\) on delete cascade/);
  assert.match(sql, /user_id uuid not null references auth\.users \(id\) on delete cascade/);
  const index = readFileSync(join(functions, "delete-account", "index.ts"), "utf8");
  assert.match(index, /admin\.auth\.admin\.deleteUser\(userId\)/);
  assert.doesNotMatch(index, /shouldSoftDelete|\.from\(/, "hard delete; no table writes of its own");
});
