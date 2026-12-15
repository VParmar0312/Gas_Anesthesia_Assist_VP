/**
 * K-33, K-34 (packet 027 §3, §4; D-07, D-62, D-63): reading a calendar subscription link on the phone. No React and
 * no native import, so the whole flow runs in tests against a local fixture server; services/scheduleFeed.ts wires in
 * the Keychain and the app's store.
 *
 * The link is a bearer secret: anyone holding it can read the resident's schedule. It is kept in the Keychain only (one
 * key per feed), never in a Store, a backup, a console call or a message: every message names the host alone. Gas
 * fetches it from the phone directly, never through its own server or the model proxy. A build without the Keychain
 * (the web preview, or a binary from before expo-secure-store) cannot connect a feed rather than keep the link
 * elsewhere.
 */
import type { Store } from "./store";
import type { KeyValue } from "./supabaseCore";
import {
  feedHost,
  feedUrl,
  parseFeed,
  type FeedResult,
} from "../content/schedule";
import {
  feedDue,
  feedLabel,
  MAX_FEED_BYTES,
  withFeedShifts,
  type FeedMeta,
  type ScheduleState,
} from "../content/scheduleFeeds";

export type FeedDeps = {
  /** The Keychain, or null where there is none (then nothing can be connected). */
  links: KeyValue | null;
  state: Store<ScheduleState>;
  fetch: (
    url: string,
    init: {
      signal: AbortSignal;
      headers: Record<string, string>;
      /** K-53: always "manual"; Gas follows each redirect itself after checking where it goes. */
      redirect: "manual";
    },
  ) => Promise<{
    ok: boolean;
    status: number;
    /** The final URL after redirects, where the runtime reports it. */
    url?: string;
    /** True where the runtime followed a redirect on its own (it should not, with redirect "manual"). */
    redirected?: boolean;
    /** "opaqueredirect" where the runtime hides a redirect's status and Location (browsers do, with "manual"). */
    type?: string;
    headers: { get(name: string): string | null };
    text(): Promise<string>;
    /** Read as a stream where the runtime offers one, so the size cap holds while reading. */
    body?: {
      getReader(): {
        read(): Promise<{ done: boolean; value?: Uint8Array }>;
        cancel(): Promise<void>;
      };
    } | null;
  }>;
  now: () => Date;
  /** Local YYYY-MM-DD. */
  today: () => string;
  tz?: string;
  timeoutMs?: number;
  /**
   * K-35, D-79: the attendings the resident has already logged, in their logged spelling. A feed event naming one keeps
   * that logged spelling as a suggestion; every other name in the feed is removed (K-33).
   */
  attendings?: () => readonly string[] | Promise<readonly string[]>;
};

export const linkKey = (feedId: string) => `gas.feed.${feedId}`;

export type ReadResult =
  { ok: true; result: FeedResult } | { ok: false; message: string };

type FeedResponse = Awaited<ReturnType<FeedDeps["fetch"]>>;

/**
 * Review: the body as text, or null once it passes MAX_FEED_BYTES in UTF-8 bytes. A stream is stopped as soon as the
 * count passes the cap (a chunked reply has no content-length); without one, the whole text is measured in bytes.
 */
async function readCapped(
  res: FeedResponse,
  abort: AbortController,
): Promise<string | null> {
  const reader = res.body?.getReader?.();
  if (!reader) {
    const text = await res.text();
    return new TextEncoder().encode(text).length > MAX_FEED_BYTES ? null : text;
  }
  const decoder = new TextDecoder();
  let bytes = 0;
  let text = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;
    bytes += value.byteLength;
    if (bytes > MAX_FEED_BYTES) {
      await reader.cancel().catch(() => undefined);
      abort.abort();
      return null;
    }
    text += decoder.decode(value, { stream: true });
  }
  return text + decoder.decode();
}

/** K-53: the most redirects followed for one read. */
export const MAX_FEED_REDIRECTS = 5;

const REDIRECT_STATUS = new Set([301, 302, 303, 307, 308]);

/**
 * K-53: request the link with redirect "manual" and follow each redirect by hand, so the next address is checked
 * before anything is sent to it. A redirect onto anything but https is refused before that request goes out: the path
 * holds the secret, and over plain http it would cross the network in the clear. Every message names only the first
 * host (`host`), never a path, a token or a redirect target.
 *
 * Platform caveat. Verified: Node's fetch (the tests, against injected fakes and the local fixture server) returns the
 * 3xx with its Location header under redirect "manual". Not verified (no device in the session that wrote this):
 * React Native's fetch on iOS (NSURLSession) and Android (OkHttp). There, "manual" may be ignored, so the runtime
 * follows the redirect itself, or a redirect may come back opaque (status 0, or type "opaqueredirect") with no
 * readable Location. Both are handled safely rather than read: an opaque reply is refused as unreadable, and a reply
 * the runtime followed on its own is still checked by the K-52 guard below (its final URL must be https, and a
 * redirected reply that reports no final URL is refused). If the runtime follows on its own, an http hop could still
 * have been requested before Gas sees it; only the device can show which way it behaves.
 */
async function fetchChecked(
  first: string,
  host: string,
  abort: AbortController,
  deps: FeedDeps,
): Promise<FeedResponse | { ok: false; message: string }> {
  const insecure = {
    ok: false as const,
    message: `${host} sent the calendar to an insecure address, so it was not read.`,
  };
  let current = first;
  for (let hop = 0; ; hop++) {
    const res = await deps.fetch(current, {
      signal: abort.signal,
      headers: { Accept: "text/calendar" },
      redirect: "manual",
    });
    if (res.type === "opaqueredirect" || res.status === 0)
      return {
        ok: false,
        message: `${host} redirected the calendar in a way this phone cannot check, so it was not read.`,
      };
    // K-52, kept as a second guard for a runtime that follows redirects on its own despite "manual".
    if (res.url && !/^https:\/\//i.test(res.url)) return insecure;
    if (res.redirected && !res.url) return insecure;
    if (!REDIRECT_STATUS.has(res.status)) return res;
    // A redirect's own body is never read.
    await res.body?.getReader?.().cancel().catch(() => undefined);
    if (hop >= MAX_FEED_REDIRECTS)
      return {
        ok: false,
        message: `${host} redirected the calendar too many times, so it was not read.`,
      };
    const location = res.headers.get("location");
    let next: URL | null = null;
    try {
      next = location ? new URL(location, current) : null;
    } catch {
      next = null;
    }
    if (!next)
      return {
        ok: false,
        message: `${host} sent a redirect without a usable address, so it was not read.`,
      };
    if (next.protocol !== "https:") return insecure;
    current = next.href;
  }
}

/** Fetch and parse one link. Never throws; a failure says what happened and names only the host. */
export async function readFeed(
  link: string,
  source: string,
  deps: FeedDeps,
): Promise<ReadResult> {
  const url = feedUrl(link);
  if (!url)
    return {
      ok: false,
      message:
        "That is not a calendar link. Copy the subscription link that starts with webcal:// or https://.",
    };
  const host = feedHost(url);
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), deps.timeoutMs ?? 20_000);
  try {
    const res = await fetchChecked(url, host, abort, deps);
    if ("message" in res) return res;
    if (!res.ok)
      return {
        ok: false,
        message: `${host} answered with an error (${res.status}). Check the link in its app.`,
      };
    const tooLarge = {
      ok: false as const,
      message: `${host} sent a calendar too large to read.`,
    };
    // Review (run 139): a declared size over the limit is refused before the body is read into memory.
    const declared = Number(res.headers.get("content-length") ?? 0);
    if (declared > MAX_FEED_BYTES) return tooLarge;
    const text = await readCapped(res, abort);
    if (text === null) return tooLarge;
    if (!text.includes("BEGIN:VCALENDAR"))
      return { ok: false, message: `${host} did not send a calendar.` };
    const attendings = deps.attendings ? await deps.attendings() : [];
    return {
      ok: true,
      result: parseFeed(text, {
        source,
        today: deps.today(),
        tz: deps.tz,
        attendings,
      }),
    };
  } catch {
    // The error text can hold the full URL, so it is never shown or logged.
    return {
      ok: false,
      message: `Could not reach ${host}. Check the connection and try again.`,
    };
  } finally {
    clearTimeout(timer);
  }
}

/** Keep a previewed feed: the link into the Keychain, the label and shifts into the schedule store. */
export async function connectFeed(
  link: string,
  result: FeedResult,
  deps: FeedDeps,
): Promise<FeedMeta> {
  if (!deps.links)
    throw Error(
      "This build cannot keep a calendar link safely. Import a calendar file instead.",
    );
  const url = feedUrl(link);
  if (!url) throw Error("That is not a calendar link.");
  const host = feedHost(url);
  const now = deps.now().toISOString();
  const id = `feed-${deps.now().getTime().toString(36)}`;
  await deps.links.setItem(linkKey(id), url);
  const meta: FeedMeta = {
    id,
    label: feedLabel(host),
    host,
    connectedAt: now,
    updatedAt: now,
  };
  try {
    await deps.state.update((s) => {
      const feeds = [...s.feeds, meta];
      return {
        feeds,
        shifts: withFeedShifts({ ...s, feeds }, id, result.shifts),
      };
    });
  } catch (e) {
    await deps.links.removeItem(linkKey(id)).catch(() => undefined);
    throw e;
  }
  return meta;
}

/** Review: one read per feed at a time; a second call while one runs gets the running one. */
const inFlight = new Map<string, Promise<ReadResult>>();

/** Read one connected feed again. A failure keeps the last good shifts and records when it failed. */
export function refreshFeed(
  feedId: string,
  deps: FeedDeps,
): Promise<ReadResult> {
  const running = inFlight.get(feedId);
  if (running) return running;
  const p = refreshOnce(feedId, deps).finally(() => inFlight.delete(feedId));
  inFlight.set(feedId, p);
  return p;
}

async function refreshOnce(
  feedId: string,
  deps: FeedDeps,
): Promise<ReadResult> {
  const link = deps.links ? await deps.links.getItem(linkKey(feedId)) : null;
  const r: ReadResult = link
    ? await readFeed(link, feedId, deps)
    : {
        ok: false,
        message:
          "The link for this calendar is not on this phone. Disconnect it and connect it again.",
      };
  const at = deps.now().toISOString();
  // Review: a feed disconnected while it was being read gets nothing written back.
  await deps.state.update((s) =>
    !s.feeds.some((f) => f.id === feedId)
      ? s
      : {
          feeds: s.feeds.map((f) =>
            f.id !== feedId
              ? f
              : r.ok
                ? { ...f, updatedAt: at, failedAt: undefined }
                : { ...f, failedAt: at },
          ),
          shifts: r.ok ? withFeedShifts(s, feedId, r.result.shifts) : s.shifts,
        },
  );
  return r;
}

/** D-63: every feed whose last attempt is 6 hours old; `force` reads them all (pull to refresh). */
export async function refreshDue(
  deps: FeedDeps,
  force = false,
): Promise<number> {
  await deps.state.load();
  const due = deps.state
    .snapshot()
    .data.feeds.filter((f) => force || feedDue(f, deps.now()));
  for (const f of due) await refreshFeed(f.id, deps);
  return due.length;
}

/** Remove the link from the Keychain, and the feed and every shift it brought. */
export async function disconnectFeed(
  feedId: string,
  deps: FeedDeps,
): Promise<void> {
  await deps.links?.removeItem(linkKey(feedId));
  await deps.state.update((s) => ({
    feeds: s.feeds.filter((f) => f.id !== feedId),
    shifts: s.shifts.filter((x) => x.source !== feedId),
  }));
}
