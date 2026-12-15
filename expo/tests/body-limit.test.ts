/**
 * C-14 (ADR-005 §4): case-build refuses an oversize body by its size in bytes, before reading it into memory
 * (supabase/functions/_shared/body.ts). Synthetic bodies only; no network.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const shared = join(__dirname, "..", "..", "supabase", "functions", "_shared");
type BodyRead =
  | { ok: true; text: string; bytes: number }
  | { ok: false; status: 400 | 413; error: string };
type Source = {
  headers: { get(name: string): string | null };
  body: ReadableStream<Uint8Array> | null;
};
// A computed path keeps the Deno file out of the app's type check; tsx runs it as plain TypeScript.
let readCapped: (req: Source, maxBytes?: number) => Promise<BodyRead>;
let MAX_BODY_BYTES: number;
test.before(async () => {
  ({ readCapped, MAX_BODY_BYTES } = await import(join(shared, "body.ts")));
});

const enc = new TextEncoder();

/** A body sent in chunks, counting how many were pulled, optionally without end. */
function stream(chunks: Uint8Array[], forever?: Uint8Array) {
  const pulled = { n: 0, cancelled: false };
  let i = 0;
  const body = new ReadableStream<Uint8Array>(
    {
      pull(c) {
        pulled.n += 1;
        if (i < chunks.length) c.enqueue(chunks[i++]);
        else if (forever) c.enqueue(forever);
        else c.close();
      },
      cancel() {
        pulled.cancelled = true;
      },
    },
    // Pull only when read, so the count shows what the reader asked for.
    { highWaterMark: 0 },
  );
  return { body, pulled };
}

const headers = (h: Record<string, string>) => ({
  get: (n: string) => h[n.toLowerCase()] ?? null,
});

test("C-14: the byte limit leaves room for the largest body the server accepts", () => {
  // 6,000-character plan, 40 staff of 60 characters, 12 setups with 200-character titles, all at 3 bytes a character.
  const plan = "€".repeat(6000);
  const staff = Array.from({ length: 40 }, () => "€".repeat(60));
  const candidates = Array.from({ length: 12 }, (_, i) => ({
    id: `setup-${"x".repeat(30)}-${i}`,
    title: "€".repeat(200),
  }));
  const bytes = enc.encode(
    JSON.stringify({ clean: plan, staff, candidates }),
  ).byteLength;
  assert.ok(bytes <= MAX_BODY_BYTES, `${bytes} bytes`);
  assert.equal(MAX_BODY_BYTES, 40_000);
});

test("C-14: a content-length over the limit is refused with 413 before any of the body is read", async () => {
  const { body, pulled } = stream([enc.encode("{}")]);
  const r = await readCapped(
    {
      headers: headers({ "content-length": String(MAX_BODY_BYTES + 1) }),
      body,
    },
    MAX_BODY_BYTES,
  );
  assert.deepEqual(r, { ok: false, status: 413, error: "body too large" });
  assert.equal(pulled.n, 0, "nothing pulled from the body");
  // A content-length that is not a number is refused, not trusted.
  for (const bad of ["abc", "-1", "1e9", "12, 13"]) {
    const s = stream([enc.encode("{}")]);
    const x = await readCapped({
      headers: headers({ "content-length": bad }),
      body: s.body,
    });
    assert.equal(x.ok, false, bad);
    if (!x.ok) assert.equal(x.status, 400, bad);
    assert.equal(s.pulled.n, 0, bad);
  }
});

test("C-14: a streamed body without a content-length stops at the limit with 413", async () => {
  const chunk = new Uint8Array(1024).fill(0x61);
  const { body, pulled } = stream([], chunk);
  const r = await readCapped({ headers: headers({}), body }, 10_000);
  assert.deepEqual(r, { ok: false, status: 413, error: "body too large" });
  // 10 chunks fit in 10,000 bytes; the 10th crosses it, so reading stops there, not at the end of an endless body.
  assert.ok(pulled.n <= 12, `${pulled.n} chunks pulled`);
  assert.equal(pulled.cancelled, true);
  // A content-length that understates the body does not get it past the limit either.
  const lie = stream([], chunk);
  const r2 = await readCapped(
    { headers: headers({ "content-length": "10" }), body: lie.body },
    10_000,
  );
  assert.equal(r2.ok, false);
  if (!r2.ok) assert.equal(r2.status, 413);
});

test("C-14: multibyte text counts in bytes, not characters", async () => {
  // 5,000 characters of a 3-byte character: 15,000 bytes, refused under a 10,000-byte limit by size alone.
  const text = JSON.stringify({ clean: "€".repeat(5000) });
  assert.ok(text.length < 10_000);
  const big = enc.encode(text);
  const half = Math.floor(big.byteLength / 2) + 1; // splits a character across chunks
  const r = await readCapped(
    {
      headers: headers({}),
      body: stream([big.slice(0, half), big.slice(half)]).body,
    },
    10_000,
  );
  assert.equal(r.ok, false);
  if (!r.ok) assert.equal(r.status, 413);
  // Under the limit the text is decoded whole, even with a character split across chunks.
  const ok = await readCapped(
    {
      headers: headers({ "content-length": String(big.byteLength) }),
      body: stream([big.slice(0, half), big.slice(half)]).body,
    },
    20_000,
  );
  assert.ok(ok.ok);
  if (ok.ok) {
    assert.equal(ok.text, text);
    assert.equal(ok.bytes, 15_000 + '{"clean":""}'.length);
  }
  // Bytes that are not UTF-8 are refused.
  const bad = await readCapped({
    headers: headers({}),
    body: stream([new Uint8Array([0x7b, 0xff, 0x7d])]).body,
  });
  assert.equal(bad.ok, false);
  if (!bad.ok) assert.equal(bad.status, 400);
  // No body reads as empty text (the JSON check then refuses it).
  assert.deepEqual(await readCapped({ headers: headers({}), body: null }), {
    ok: true,
    text: "",
    bytes: 0,
  });
});

test("C-14: the Edge Function reads the body through the byte cap and keeps the 20,000-character check", () => {
  const src = readFileSync(
    join(shared, "..", "case-build", "index.ts"),
    "utf8",
  );
  assert.ok(src.includes("await readCapped(req, MAX_BODY_BYTES)"));
  assert.ok(
    src.includes(
      "if (!read.ok) return json({ error: read.error }, read.status);",
    ),
  );
  assert.ok(src.includes("const MAX_BODY = 20_000;"));
  assert.ok(
    src.includes(
      'if (raw.length > MAX_BODY) return json({ error: "body too large" }, 413);',
    ),
  );
  assert.equal(src.includes("req.text()"), false);
  assert.equal(src.includes("req.arrayBuffer()"), false);
});

test("C-14 review: a body whose stream fails mid-read (client aborted) is a 400 'body not read', not a thrown error", async () => {
  let sent = 0;
  const aborted = new ReadableStream<Uint8Array>(
    {
      pull(c) {
        if (sent++ === 0) c.enqueue(enc.encode('{"plan":"'));
        else c.error(new Error("connection reset"));
      },
    },
    { highWaterMark: 0 },
  );
  assert.deepEqual(await readCapped({ headers: headers({}), body: aborted }), {
    ok: false,
    status: 400,
    error: "body not read",
  });
  // A stream that fails on the first read, with a content-length under the limit, answers the same.
  const dead = new ReadableStream<Uint8Array>({
    start(c) {
      c.error(new Error("aborted"));
    },
  });
  assert.deepEqual(
    await readCapped({ headers: headers({ "content-length": "120" }), body: dead }),
    { ok: false, status: 400, error: "body not read" },
  );
});
