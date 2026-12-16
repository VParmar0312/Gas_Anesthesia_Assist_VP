/**
 * C-06a: the session checks the deprecated `lock` option must keep passing when it is dropped for v3
 * (node_modules/@supabase/auth-js/migrations/lockless-coordination.md). Run 140 dropped it; the stranger review found
 * torn reads on the chunked Keychain store, so the store is now serialised per key and the lock stays until a phone
 * check. These checks hold: concurrent reads after an expired session spend one refresh token, the
 * rotated session is the one kept, and sign-out during a refresh is not undone. Synthetic tokens only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { chunkedStore, makeClient, KeyValue } from "../services/supabaseCore";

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

test("C-06a (review run 140): the client keeps processLock until the lockless path is checked on a phone", () => {
  const { kv, fetchImpl } = setup();
  const client = makeClient(
    { url: URL_, publishableKey: "sb_publishable_test" },
    kv,
    fetchImpl,
  );
  assert.equal(
    typeof (client.auth as unknown as { lock?: unknown }).lock,
    "function",
  );
  client.auth.stopAutoRefresh();
});

/** A base store whose every call waits 1-8 ms (fixed pseudo-random sequence), like SecureStore over the bridge. */
function slowBase() {
  const m = new Map<string, string>();
  let seed = 7;
  const tick = () => {
    seed = (seed * 48271) % 2147483647;
    return new Promise((r) => setTimeout(r, 1 + (seed % 8)));
  };
  const kv: KeyValue = {
    getItem: async (k) => (await tick(), m.get(k) ?? null),
    setItem: async (k, v) => void (await tick(), m.set(k, v)),
    removeItem: async (k) => void (await tick(), m.delete(k)),
  };
  return { m, kv };
}

test("C-06a review: a read that overlaps a write on the chunked store gets one whole value, never chunks of two", async () => {
  const store = chunkedStore(slowBase().kv, 100);
  const A = "A".repeat(450);
  const B = "B".repeat(480);
  await store.setItem(KEY, A);
  const reads: Promise<string | null>[] = [];
  for (let i = 0; i < 30; i++)
    reads.push(
      new Promise((r) => setTimeout(r, i)).then(() => store.getItem(KEY)),
    );
  const write = new Promise((r) => setTimeout(r, 3)).then(() =>
    store.setItem(KEY, B),
  );
  const got = await Promise.all(reads);
  await write;
  assert.ok(
    got.every((v) => v === A || v === B),
    got.map((v) => (v === A ? "A" : v === B ? "B" : "torn")).join(" "),
  );
  assert.ok(got.includes(B), "later reads see the new value");
  assert.equal(await store.getItem(KEY), B);
});

test("C-06a review: concurrent reads through the real client over the slow chunked store spend one refresh and agree", async () => {
  const { kv: slow } = slowBase();
  const kv = chunkedStore(slow, 300);
  const { kv: _unused, ...rest } = setup();
  void _unused;
  const now = Math.floor(Date.now() / 1000);
  await kv.setItem(
    KEY,
    JSON.stringify(session("old.access.token", "refresh-1", now - 60)),
  );
  const client = makeClient(
    { url: URL_, publishableKey: "sb_publishable_test" },
    kv,
    rest.fetchImpl,
  );
  client.auth.stopAutoRefresh();
  const got = await Promise.all(
    Array.from({ length: 5 }, () => client.auth.getSession()),
  );
  assert.deepEqual(rest.refreshes, ["refresh-1"]);
  assert.ok(
    got.every((r) => r.data.session?.access_token === "new.access.token"),
  );
  assert.equal(JSON.parse((await kv.getItem(KEY))!).refresh_token, "refresh-2");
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
