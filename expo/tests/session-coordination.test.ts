/**
 * C-06a: the Supabase client runs without the deprecated `lock` option (auth-js 2.107+ coordinates refreshes itself;
 * the option goes away in v3, node_modules/@supabase/auth-js/migrations/lockless-coordination.md). These checks hold
 * what the lock used to give the phone: concurrent reads after an expired session spend one refresh token, the
 * rotated session is the one kept, and sign-out during a refresh is not undone. Synthetic tokens only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { makeClient, KeyValue } from "../services/supabaseCore";

const URL_ = "https://example-ref.supabase.co";
const KEY = "sb-example-ref-auth-token";
const USER = {
  id: "11111111-2222-4333-8444-555555555555",
  aud: "authenticated",
  role: "authenticated",
  email: "resident@example.com",
  app_metadata: {},
  user_metadata: {},
  created_at: "2026-12-01T00:00:00Z",
};
const session = (token: string, refresh: string, expiresAt: number) => ({
  access_token: token,
  token_type: "bearer",
  expires_in: 3600,
  expires_at: expiresAt,
  refresh_token: refresh,
  user: USER,
});

function setup(delayMs = 20) {
  const m = new Map<string, string>();
  const kv: KeyValue = {
    getItem: async (k) => m.get(k) ?? null,
    setItem: async (k, v) => void m.set(k, v),
    removeItem: async (k) => void m.delete(k),
  };
  const now = Math.floor(Date.now() / 1000);
  m.set(
    KEY,
    JSON.stringify(session("old.access.token", "refresh-1", now - 60)),
  );
  const refreshes: string[] = [];
  const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const json = (b: unknown, status = 200) =>
      new Response(JSON.stringify(b), {
        status,
        headers: { "content-type": "application/json" },
      });
    if (url.includes("grant_type=refresh_token")) {
      refreshes.push(JSON.parse(String(init?.body)).refresh_token);
      await new Promise((r) => setTimeout(r, delayMs));
      return json(session("new.access.token", "refresh-2", now + 3600));
    }
    if (url.includes("/auth/v1/logout"))
      return new Response(null, { status: 204 });
    return json({ message: "unexpected" }, 500);
  }) as typeof fetch;
  return { m, kv, refreshes, fetchImpl };
}

async function quietly<T>(fn: () => Promise<T>) {
  const warned: string[] = [];
  const orig = console.warn;
  console.warn = (...a: unknown[]) => void warned.push(a.map(String).join(" "));
  try {
    return { value: await fn(), warned };
  } finally {
    console.warn = orig;
  }
}

test("C-06a: the client is built without the deprecated lock and gives no deprecation warning", async () => {
  const { kv, fetchImpl } = setup();
  const { value: client, warned } = await quietly(async () =>
    makeClient(
      { url: URL_, publishableKey: "sb_publishable_test" },
      kv,
      fetchImpl,
    ),
  );
  assert.equal(
    (client.auth as unknown as { lock?: unknown }).lock ?? null,
    null,
  );
  assert.equal(
    warned.filter((w) => /lock/i.test(w)).length,
    0,
    warned.join("\n"),
  );
  client.auth.stopAutoRefresh();
});

test("C-06a: three reads at once after an expired session spend the refresh token once and keep the rotated session", async () => {
  const { m, kv, refreshes, fetchImpl } = setup();
  const client = makeClient(
    { url: URL_, publishableKey: "sb_publishable_test" },
    kv,
    fetchImpl,
  );
  client.auth.stopAutoRefresh();
  const results = await Promise.all([
    client.auth.getSession(),
    client.auth.getSession(),
    client.auth.getSession(),
  ]);
  assert.deepEqual(
    refreshes,
    ["refresh-1"],
    "one refresh, with the stored token",
  );
  for (const r of results)
    assert.equal(r.data.session?.access_token, "new.access.token");
  assert.equal(JSON.parse(m.get(KEY)!).refresh_token, "refresh-2");
});

test("C-06a: signing out while a refresh is in flight stays signed out", async () => {
  const { m, kv, fetchImpl } = setup(50);
  const client = makeClient(
    { url: URL_, publishableKey: "sb_publishable_test" },
    kv,
    fetchImpl,
  );
  client.auth.stopAutoRefresh();
  const read = client.auth.getSession();
  await new Promise((r) => setTimeout(r, 10));
  await client.auth.signOut({ scope: "local" });
  await read;
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(
    m.has(KEY),
    false,
    "the rotated session must not be written back after sign-out",
  );
  const after = await client.auth.getSession();
  assert.equal(after.data.session, null);
});
