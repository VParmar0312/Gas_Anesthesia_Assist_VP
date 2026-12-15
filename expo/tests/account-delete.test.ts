/** C-08: deleting the account from the app, against a fake Supabase server and fake phone storage (synthetic data only). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { DELETE_ACCOUNT, deleteFailureText, isGasKey } from "../content/account";
import {
  chunkedStore,
  functionInvoker,
  KeyValue,
  makeClient,
} from "../services/supabaseCore";
import {
  currentEmail,
  deleteMyAccount,
  erasePhoneData,
  signOut,
} from "../services/account";

const USER = "11111111-2222-4333-8444-555555555555";
const config = { url: "https://example-ref.supabase.co", publishableKey: "sb_publishable_test" };

const memory = () => {
  const m = new Map<string, string>();
  const kv: KeyValue = {
    getItem: async (k) => m.get(k) ?? null,
    setItem: async (k, v) => void m.set(k, v),
    removeItem: async (k) => void m.delete(k),
  };
  return { m, kv };
};

type Call = { url: string; method: string; auth: string | null; body: string | null };
/** A fake Auth server plus the delete-account function; `fn` decides the function's answer. */
function fakeServer(fn: () => Response | "offline") {
  const calls: Call[] = [];
  const json = (b: unknown, status = 200) =>
    new Response(JSON.stringify(b), { status, headers: { "content-type": "application/json" } });
  const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const headers = new Headers(init?.headers);
    calls.push({
      url,
      method: init?.method ?? "GET",
      auth: headers.get("authorization"),
      body: init?.body ? String(init.body) : null,
    });
    if (url.includes("/auth/v1/verify"))
      return json({
        access_token: "resident.access.token",
        token_type: "bearer",
        expires_in: 3600,
        expires_at: Math.floor(Date.now() / 1000) + 3600,
        refresh_token: "refresh-synthetic",
        user: {
          id: USER,
          aud: "authenticated",
          role: "authenticated",
          email: "resident@example.com",
          app_metadata: {},
          user_metadata: {},
          created_at: new Date().toISOString(),
        },
      });
    // After deletion the server no longer knows the user; supabase-js still clears the local session.
    if (url.includes("/auth/v1/logout")) return json({ code: "user_not_found" }, 404);
    if (url.includes("/functions/v1/delete-account")) {
      const a = fn();
      if (a === "offline") throw new TypeError("Failed to fetch");
      return a;
    }
    return json({ message: "unexpected" }, 500);
  }) as typeof fetch;
  return { calls, fetchImpl, json };
}

async function signedIn(fn: () => Response | "offline") {
  const { m, kv } = memory();
  const server = fakeServer(fn);
  const client = makeClient(config, chunkedStore(kv), server.fetchImpl);
  await client.auth.verifyOtp({ email: "resident@example.com", token: "123456", type: "email" });
  assert.equal(await currentEmail(client), "resident@example.com");
  return { client, server, m };
}

test("C-08: nothing is sent or changed until the resident confirms", async () => {
  let sent = 0,
    out = 0,
    erased = 0;
  const r = await deleteMyAccount(
    {
      invoke: async () => (sent++, { status: 200, body: { deleted: true } }),
      signOut: async () => (out++, { ok: true }),
      erasePhone: async () => void erased++,
    },
    { confirmed: false, erasePhone: true },
  );
  assert.equal(r.ok, false);
  assert.deepEqual([sent, out, erased], [0, 0, 0]);
});

test("C-08: success calls the function with the resident's token and no user id, then clears the stored session; cases stay", async () => {
  const { client, server, m } = await signedIn(() =>
    new Response(JSON.stringify({ deleted: true }), {
      status: 200,
      headers: { "content-type": "application/json" },
    }),
  );
  let erased = 0;
  const r = await deleteMyAccount(
    {
      invoke: functionInvoker(client, "delete-account"),
      signOut: () => signOut(client),
      erasePhone: async () => void erased++,
    },
    { confirmed: true, erasePhone: false },
  );
  assert.deepEqual(r, { ok: true, text: DELETE_ACCOUNT.done });
  const fn = server.calls.find((c) => c.url.endsWith("/functions/v1/delete-account"))!;
  assert.equal(fn.method, "POST");
  assert.equal(fn.auth, "Bearer resident.access.token");
  assert.doesNotMatch(fn.body ?? "", new RegExp(USER), "the user id is never sent; the server takes it from the token");
  assert.equal(await currentEmail(client), null, "signed out");
  assert.equal(
    [...m.keys()].some((k) => k.includes("auth-token")),
    false,
    "the session's Keychain items are removed",
  );
  assert.equal(erased, 0, "the phone's data is erased only when chosen (off by default)");
});

test("C-08: with the erase choice, the phone's Gas data is erased after the server confirms", async () => {
  const { client } = await signedIn(() =>
    new Response(JSON.stringify({ deleted: true }), {
      status: 200,
      headers: { "content-type": "application/json" },
    }),
  );
  const order: string[] = [];
  const r = await deleteMyAccount(
    {
      invoke: async (b) => (order.push("server"), functionInvoker(client, "delete-account")(b)),
      signOut: async () => (order.push("sign out"), signOut(client)),
      erasePhone: async () => void order.push("erase"),
    },
    { confirmed: true, erasePhone: true },
  );
  assert.deepEqual(r, { ok: true, text: DELETE_ACCOUNT.doneErased });
  assert.deepEqual(order, ["server", "sign out", "erase"]);
});

test("C-08: a failed or unclear server answer keeps everything: still signed in, nothing erased, the reason in plain words", async () => {
  const j = (b: unknown, status: number) => () =>
    new Response(JSON.stringify(b), {
      status,
      headers: { "content-type": "application/json" },
    });
  const answers: [() => Response | "offline", number][] = [
    [j({ error: "delete failed" }, 502), 502],
    [j({ error: "sign in required" }, 401), 401],
    [j({ deleted: false }, 200), 200],
    [j({}, 200), 200],
    [() => new Response("not json", { status: 200 }), 200],
    [() => "offline", 0],
  ];
  for (const [fn, status] of answers) {
    const { client, m } = await signedIn(fn);
    const before = new Map(m);
    let erased = 0;
    const r = await deleteMyAccount(
      {
        invoke: functionInvoker(client, "delete-account"),
        signOut: () => signOut(client),
        erasePhone: async () => void erased++,
      },
      { confirmed: true, erasePhone: true },
    );
    assert.equal(r.ok, false, String(status));
    assert.equal(r.text, deleteFailureText(status));
    assert.match(r.text, /Nothing on this phone was changed/);
    assert.equal(await currentEmail(client), "resident@example.com", "still signed in");
    assert.equal(erased, 0);
    assert.deepEqual(new Map(m), before, "the stored session is untouched");
  }
});

test("C-08: erasing the phone empties every store and removes only Gas keys (with their copies) and calendar links", async () => {
  const kv = new Map<string, string>([
    ["gas:acgme-cases:v1", "{}"],
    ["gas:acgme-cases:v1:previous", "{}"],
    ["gas:acgme-cases:v1:recovery:1", "{}"],
    ["gas:preferences:v1", "{}"],
    ["anesthesia_case_logs", "[]"],
    ["sb-example-ref-auth-token.n", "1"],
    ["other-app-key", "x"],
  ]);
  const links = new Map([["gas.feed.f1", "https://example.com/feed"]]);
  let fresh = 0;
  const n = await erasePhoneData({
    stores: [{ startFresh: async () => void fresh++ }, { startFresh: async () => void fresh++ }],
    keys: {
      getAllKeys: async () => [...kv.keys()],
      multiRemove: async (ks) => ks.forEach((k) => kv.delete(k)),
    },
    links: { removeItem: async (k) => void links.delete(k) },
    linkKeys: ["gas.feed.f1"],
  });
  assert.equal(fresh, 2);
  assert.equal(n, 5);
  assert.deepEqual([...kv.keys()].sort(), ["other-app-key", "sb-example-ref-auth-token.n"]);
  assert.equal(links.size, 0);
  assert.ok(isGasKey("gas:board:v1") && !isGasKey("gasx"));
});

test("C-08: the account screen offers deletion behind a confirm step, with the erase choice off by default", () => {
  const src = readFileSync(join(__dirname, "..", "app", "account.tsx"), "utf8");
  assert.match(src, /title=\{DELETE_ACCOUNT\.open\}/);
  assert.match(src, /const \[erase, setErase\] = useState\(false\)/);
  assert.match(src, /functionInvoker\(client, "delete-account"\)/);
  assert.match(src, /<Check\s+label=\{DELETE_ACCOUNT\.eraseChoice\}/);
  assert.match(src, /title=\{DELETE_ACCOUNT\.cancel\}/);
  assert.match(DELETE_ACCOUNT.deletes, /cannot be undone/);
  assert.match(DELETE_ACCOUNT.stays, /stay here unless you also choose to erase them/);
});
