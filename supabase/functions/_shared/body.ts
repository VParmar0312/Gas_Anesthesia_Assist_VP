/**
 * C-14 (ADR-005 §4): read a request body with a byte limit, so an oversize request is refused before it is read into
 * memory. A `content-length` over the limit is refused without reading anything; a body sent without one (or with a
 * wrong one) is read chunk by chunk and dropped as soon as it passes the limit. Bytes, not characters: multibyte text
 * counts at its UTF-8 size. A body whose stream fails mid-read (the client aborted) is a 400 "body not read", never a
 * thrown error. Free of Deno APIs, so the app's tests run it (expo/tests/body-limit.test.ts).
 */

/**
 * The most bytes case-build reads. The largest body the server's own checks accept (6,000-character plan, 40 staff names
 * of 60 characters, 12 setups with 200-character titles, at up to 3 UTF-8 bytes a character) is about 34,000 bytes; an
 * English plan is under 10,000. The 20,000-character check after decoding still applies.
 */
export const MAX_BODY_BYTES = 40_000;

export type BodyRead =
  | { ok: true; text: string; bytes: number }
  | { ok: false; status: 400 | 413; error: string };

/** The parts of a Request this needs; a real Request fits. */
export type BodySource = {
  headers: { get(name: string): string | null };
  body: ReadableStream<Uint8Array> | null;
};

const tooLarge: BodyRead = { ok: false, status: 413, error: "body too large" };

export async function readCapped(
  req: BodySource,
  maxBytes: number = MAX_BODY_BYTES,
): Promise<BodyRead> {
  const declared = req.headers.get("content-length");
  if (declared !== null) {
    if (!/^\s*\d+\s*$/.test(declared))
      return { ok: false, status: 400, error: "bad content-length" };
    if (Number(declared) > maxBytes) return tooLarge;
  }
  if (!req.body) return { ok: true, text: "", bytes: 0 };
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    let step: ReadableStreamReadResult<Uint8Array>;
    try {
      step = await reader.read();
    } catch {
      // The client went away mid-body (or the stream failed): an answer, not a thrown error.
      return { ok: false, status: 400, error: "body not read" };
    }
    const { done, value } = step;
    if (done) break;
    if (!value) continue;
    total += value.byteLength;
    if (total > maxBytes) {
      // Stop reading; the rest of the body is never buffered.
      await reader.cancel().catch(() => undefined);
      return tooLarge;
    }
    chunks.push(value);
  }
  const all = new Uint8Array(total);
  let at = 0;
  for (const c of chunks) {
    all.set(c, at);
    at += c.byteLength;
  }
  try {
    return {
      ok: true,
      text: new TextDecoder("utf-8", { fatal: true }).decode(all),
      bytes: total,
    };
  } catch {
    return { ok: false, status: 400, error: "body must be UTF-8 JSON" };
  }
}
