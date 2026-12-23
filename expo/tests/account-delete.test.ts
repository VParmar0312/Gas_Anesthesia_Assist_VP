/** C-08: deleting the account from the app, against a fake Supabase server and fake phone storage (synthetic data only). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { IosStorage } from "./helpers/iosStorage";
import { fileText, whereIs } from "./helpers/source";
import { MARKER } from "../content/storedCase";
import { GasStorage } from "../services/gasStorage";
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
  eraseGas,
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
  const order: string[] = [];
  const n = await erasePhoneData({
    stores: [{ startFresh: async () => void fresh++ }, { startFresh: async () => void fresh++ }],
    keys: {
      getAllKeys: async () => [...kv.keys()],
      multiRemove: async (ks) => (order.push("keys"), ks.forEach((k) => kv.delete(k))),
    },
    links: { removeItem: async (k) => void links.delete(k) },
    linkKeys: ["gas.feed.f1"],
    notifications: { cancelAll: async () => void order.push("notifications") },
  });
  assert.deepEqual(order, ["keys", "notifications"], "scheduled reminders are cancelled once, after the data is gone");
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

test("C-08 review: erasing the phone cancels Gas's scheduled reminders; a failed cancel is reported, not hidden", async () => {
  const keys = { getAllKeys: async () => ["gas:preferences:v1"], multiRemove: async () => undefined };
  let cancelled = 0;
  await erasePhoneData({ stores: [], keys, notifications: { cancelAll: async () => void cancelled++ } });
  assert.equal(cancelled, 1);
  // Web has no scheduled notifications; the screen passes null and nothing is called.
  assert.equal(await erasePhoneData({ stores: [], keys, notifications: null }), 1);
  await assert.rejects(
    erasePhoneData({
      stores: [],
      keys,
      notifications: {
        cancelAll: async () => {
          throw new Error("unavailable");
        },
      },
    }),
  );
  // Through deleteMyAccount, a failed cancel shows the "did not finish" text rather than claiming a full erase.
  const r = await deleteMyAccount(
    {
      invoke: async () => ({ status: 200, body: { deleted: true } }),
      signOut: async () => ({ ok: true }),
      erasePhone: () =>
        erasePhoneData({
          stores: [],
          keys,
          notifications: {
            cancelAll: async () => {
              throw new Error("unavailable");
            },
          },
        }).then(() => undefined),
    },
    { confirmed: true, erasePhone: true },
  );
  assert.equal(r.ok, true);
  assert.match(r.text, /did not finish/);
  // The account screen passes expo-notifications' cancel-all on iOS and Android, and null elsewhere.
  const src = readFileSync(join(__dirname, "..", "app", "account.tsx"), "utf8");
  assert.match(src, /cancelAll:\s*Notifications\.cancelAllScheduledNotificationsAsync/);
  assert.match(src, /Platform\.OS === "ios" \|\| Platform\.OS === "android"/);
  // Gas schedules notifications in one place only, so cancelling all of them cancels only Gas's own.
  const root = join(__dirname, "..");
  const schedulers = ["app", "features", "components", "services", "content", "utils"]
    .flatMap((d) => readdirSync(join(root, d), { recursive: true }).map((f) => join(d, String(f))))
    .filter((f) => /\.tsx?$/.test(f) && /scheduleNotificationAsync\(/.test(readFileSync(join(root, f), "utf8")));
  assert.deepEqual(schedulers, [join("features", "FilingReminder.tsx")]);
});

test("C-08 review: a 401 after an earlier try says the account may already be deleted and to sign out, never to sign in again", () => {
  const t = deleteFailureText(401);
  assert.match(t, /may already be deleted/);
  assert.match(t, /Tap Sign out on this phone/);
  assert.match(t, /Nothing on this phone was changed/);
  assert.doesNotMatch(t, /sign in again|sign-in has expired/i);
});

test("C-08 review: the confirm step says the profile is deleted and the AI usage records are kept without the account", () => {
  assert.match(DELETE_ACCOUNT.deletes, /deletes your sign-in account and your profile/);
  assert.match(DELETE_ACCOUNT.deletes, /keeps the records of your AI suggestion use \(time, model, size and cost\) with no link to any account/);
  assert.match(DELETE_ACCOUNT.deletes, /spending limit/);
  assert.doesNotMatch(DELETE_ACCOUNT.deletes, /deletes[^.]*records of your AI/);
});

test("C-08a: while the deletion runs the confirm button says Deleting…, and every other busy button still says Saving…", () => {
  assert.equal(DELETE_ACCOUNT.busy, "Deleting…");
  const src = readFileSync(join(__dirname, "..", "app", "account.tsx"), "utf8");
  // The busy label is on the confirm button itself: the AsyncButton whose title is the confirm wording.
  const confirm = src.indexOf("erase ? DELETE_ACCOUNT.confirmErase : DELETE_ACCOUNT.confirm");
  assert.ok(confirm > 0);
  const open = src.lastIndexOf("<AsyncButton", confirm);
  const end = src.indexOf("action={", confirm);
  assert.match(src.slice(open, end), /busyTitle=\{DELETE_ACCOUNT\.busy\}/);
  assert.equal((src.match(/busyTitle=/g) ?? []).length, 1, "only the delete button changes its busy label");
  // The shared button shows the given busy label, and "Saving…" when none is given, so other callers are unchanged.
  const ui = fileText(whereIs("export function AsyncButton", "kit")[0]);
  const button = ui.slice(ui.indexOf("export function AsyncButton"), ui.indexOf("const s = StyleSheet.create"));
  assert.match(button, /busyTitle = "Saving…",/);
  assert.match(button, /title=\{busy \? busyTitle : title\}/);
  assert.doesNotMatch(button, /title=\{busy \? "Saving…"/);
});

test("S-346: the erase choice clears the kept Start a case note too: it is in the stores the account screen passes", () => {
  const src = readFileSync(join(__dirname, "..", "app", "account.tsx"), "utf8");
  assert.match(src, /stores: \[\.\.\.allStores\.map\(\(\{ store \}\) => store\), captureNote\]/);
  assert.ok(isGasKey("gas:capture-note:v1"));
});

test("S-347 (ADR-007 §7.1): the app's Erase says so in storage first, writes no store, takes the marker away last, and stays unfinished when refused", async () => {
  const phone = async (more: Partial<IosStorage> = {}) => {
    const raw = Object.assign(new IosStorage(), more);
    await raw.multiSet([["gas:board:v1", "synthetic".padEnd(1300)], [MARKER, '{"version":1,"state":"done"}']]);
    return { raw, storage: new GasStorage(raw) };
  };
  const { raw, storage } = await phone();
  const order: string[] = [];
  const real = { multiSet: raw.multiSet, multiRemove: raw.multiRemove, clear: raw.clear };
  raw.multiSet = async (pairs) => (order.push(...pairs.map(([k, v]) => `save ${k} ${v}`)), real.multiSet(pairs));
  raw.multiRemove = async (keys) => (order.push(`remove ${keys.join()}`), real.multiRemove(keys));
  raw.clear = async () => (order.push("clear"), real.clear());
  const d = {
    stores: [{ forget: async () => void order.push(`forget, ${storage.lock}`) }],
    links: { removeItem: async (k: string) => void order.push(`link ${k}`) },
    linkKeys: ["one"],
    notifications: { cancelAll: async () => void order.push("reminders") },
  };
  assert.equal(await eraseGas(storage, d), 1);
  assert.deepEqual(order, [
    `save ${MARKER} {"version":1,"state":"erasing"}`,
    "forget, running",
    "link one",
    "remove gas:board:v1",
    "reminders",
    `remove ${MARKER}`,
    "clear",
  ]);
  assert.deepEqual([raw.disk.keys(), storage.lock], [[], "open"]);

  const refused = await phone();
  refused.raw.multiRemove = async () => {
    throw Error("synthetic refusal");
  };
  await assert.rejects(eraseGas(refused.storage, d), /synthetic refusal/);
  assert.equal(refused.storage.lock, "erasing");
  assert.match(fileText("app/account.tsx"), /await eraseGas\(gasStorage, \{\s+stores: \[/);
});
