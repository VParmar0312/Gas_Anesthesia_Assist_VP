/** C-06: email one-time-code sign-in, against a fake Supabase Auth server (synthetic addresses only). */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  authFailureText,
  cleanCode,
  isCode,
  isEmail,
  looksInstitutional,
  normalizeEmail,
  secondsUntilResend,
} from "../content/account";
import {
  backendConfig,
  chunkedStore,
  KeyValue,
  makeClient,
} from "../services/supabaseCore";
import {
  currentEmail,
  sendCode,
  signOut,
  verifyCode,
} from "../services/account";

const memory = () => {
  const m = new Map<string, string>();
  const kv: KeyValue = {
    getItem: async (k) => m.get(k) ?? null,
    setItem: async (k, v) => void m.set(k, v),
    removeItem: async (k) => void m.delete(k),
  };
  return { m, kv };
};

const URL_ = "https://example-ref.supabase.co";
const config = { url: URL_, publishableKey: "sb_publishable_test" };
const USER = "11111111-2222-4333-8444-555555555555";

type Call = { url: string; method: string; body: unknown; prefer?: string };
/** A fake Auth and REST server: answers OTP, verify, logout and the profile insert, and records every request. */
function fakeServer(answer?: (c: Call) => Response | undefined) {
  const calls: Call[] = [];
  const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const headers = new Headers(init?.headers);
    const call: Call = {
      url,
      method: init?.method ?? "GET",
      body: init?.body ? JSON.parse(String(init.body)) : undefined,
      prefer: headers.get("prefer") ?? undefined,
    };
    calls.push(call);
    const custom = answer?.(call);
    if (custom) return custom;
    const json = (b: unknown, status = 200) =>
      new Response(JSON.stringify(b), {
        status,
        headers: { "content-type": "application/json" },
      });
    if (url.includes("/auth/v1/otp")) return json({});
    if (url.includes("/auth/v1/verify"))
      return json({
        access_token: "header.payload.signature",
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
    if (url.includes("/auth/v1/logout"))
      return new Response(null, { status: 204 });
    if (url.includes("/rest/v1/profiles"))
      return new Response(null, { status: 201 });
    return json({ message: "unexpected" }, 500);
  }) as typeof fetch;
  return { calls, fetchImpl };
}

test("C-06: addresses and codes are checked before a request is spent", () => {
  assert.equal(
    normalizeEmail("  Resident@Example.COM "),
    "resident@example.com",
  );
  assert.ok(isEmail("resident@example.com"));
  for (const bad of [
    "",
    "resident",
    "resident@",
    "a b@example.com",
    "x@y",
    "x@example..com",
  ])
    assert.equal(isEmail(bad), false, bad);
  assert.equal(cleanCode(" 123-456 "), "123456");
  assert.ok(isCode("123 456"));
  assert.equal(isCode("12345"), false);
  assert.equal(isCode("12345678901"), false);
  assert.ok(looksInstitutional("r@med.example.edu"));
  assert.equal(looksInstitutional("r@example.com"), false);
  assert.equal(secondsUntilResend(0, 15_000), 45);
  assert.equal(secondsUntilResend(0, 90_000), 0);
  assert.equal(
    secondsUntilResend(5_000, 3_000),
    60,
    "a clock read before the send never shows more than 60 s",
  );
});

test("C-06: each Supabase Auth failure reads as one plain line; raw messages never shown", () => {
  assert.match(
    authFailureText({ code: "over_email_send_rate_limit" }),
    /Too many codes/,
  );
  assert.match(authFailureText({ status: 429 }), /Too many codes/);
  assert.match(authFailureText({ code: "otp_expired" }), /expired/);
  assert.match(
    authFailureText({ status: 0, message: "Failed to fetch" }),
    /No connection/,
  );
  const odd = authFailureText({
    code: "x",
    message: "relation auth.users does not exist",
  });
  assert.doesNotMatch(odd, /relation|auth\.users/);
});

test("C-06: the session is split into Keychain-sized chunks and read back whole", async () => {
  const { m, kv } = memory();
  const store = chunkedStore(kv, 100);
  const long = "x".repeat(250);
  await store.setItem("sb-ref-auth-token", long);
  assert.equal(await store.getItem("sb-ref-auth-token"), long);
  assert.equal(m.get("sb-ref-auth-token.n"), "3");
  assert.ok([...m.values()].every((v) => v.length <= 100));
  await store.setItem("sb-ref-auth-token", "short");
  assert.equal(await store.getItem("sb-ref-auth-token"), "short");
  assert.equal(m.has("sb-ref-auth-token.1"), false, "old chunks removed");
  await store.setItem("a key/with:odd chars", "v");
  assert.ok([...m.keys()].every((k) => /^[A-Za-z0-9._-]+$/.test(k)));
  await store.removeItem("sb-ref-auth-token");
  assert.equal(await store.getItem("sb-ref-auth-token"), null);
  assert.equal(
    [...m.keys()].some((k) => k.startsWith("sb-ref")),
    false,
  );
});

test("C-06: a build without both backend values has no client; http is refused", () => {
  assert.equal(backendConfig({}), null);
  assert.equal(backendConfig({ EXPO_PUBLIC_SUPABASE_URL: URL_ }), null);
  assert.equal(
    backendConfig({
      EXPO_PUBLIC_SUPABASE_URL: "http://example-ref.supabase.co",
      EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "k",
    }),
    null,
  );
  assert.deepEqual(
    backendConfig({
      EXPO_PUBLIC_SUPABASE_URL: ` ${URL_} `,
      EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test",
    }),
    config,
  );
});

test("C-06: sign-in sends only the address, then the code; the session is kept and the profile row made", async () => {
  const { kv, m } = memory();
  const server = fakeServer();
  const client = makeClient(config, chunkedStore(kv), server.fetchImpl);
  assert.deepEqual(await sendCode(client, " Resident@Example.com "), {
    ok: true,
  });
  const otp = server.calls.find((c) => c.url.includes("/auth/v1/otp"))!;
  assert.equal(otp.method, "POST");
  const body = otp.body as Record<string, unknown>;
  assert.equal(body.email, "resident@example.com");
  assert.equal(body.create_user, true);
  assert.deepEqual(
    Object.keys(body).filter(
      (k) =>
        ![
          "email",
          "create_user",
          "data",
          "gotrue_meta_security",
          "code_challenge",
          "code_challenge_method",
        ].includes(k),
    ),
    [],
    "nothing but the address and Auth's own fields",
  );
  assert.deepEqual(
    await verifyCode(client, "resident@example.com", "123 456"),
    { ok: true },
  );
  const verify = server.calls.find((c) => c.url.includes("/auth/v1/verify"))!;
  assert.deepEqual(
    {
      email: (verify.body as never)["email"],
      token: (verify.body as never)["token"],
      type: (verify.body as never)["type"],
    },
    { email: "resident@example.com", token: "123456", type: "email" },
  );
  const profile = server.calls.find((c) =>
    c.url.includes("/rest/v1/profiles"),
  )!;
  assert.match(profile.url, /on_conflict=id/);
  assert.match(profile.prefer ?? "", /resolution=ignore-duplicates/);
  assert.deepEqual(
    profile.body,
    { id: USER },
    "only the user's own id; role is never sent",
  );
  assert.equal(await currentEmail(client), "resident@example.com");
  assert.ok(
    [...m.keys()].some((k) => k.endsWith(".n")),
    "session stored through the chunked store",
  );
  assert.deepEqual(await signOut(client), { ok: true });
  assert.ok(
    server.calls.some((c) => /\/auth\/v1\/logout\?scope=local/.test(c.url)),
  );
  assert.equal(await currentEmail(client), null);
});

test("C-06: bad input never reaches the server; server failures come back as plain words", async () => {
  const server = fakeServer((c) =>
    c.url.includes("/auth/v1/otp")
      ? new Response(
          JSON.stringify({ code: "over_email_send_rate_limit", msg: "rate" }),
          {
            status: 429,
            headers: { "content-type": "application/json" },
          },
        )
      : undefined,
  );
  const client = makeClient(config, memory().kv, server.fetchImpl);
  assert.equal((await sendCode(client, "not an address")).ok, false);
  const short = await verifyCode(client, "resident@example.com", "12");
  assert.equal(short.ok, false);
  // gas-dev sends 8-digit codes (mailer_otp_length, read 16 Dec 2026), so the message must not promise 6.
  assert.match(!short.ok ? short.text : "", /6 to 10 digits/);
  assert.equal(server.calls.length, 0);
  const r = await sendCode(client, "resident@example.com");
  assert.equal(r.ok, false);
  assert.match(!r.ok ? r.text : "", /Too many codes/);
});
