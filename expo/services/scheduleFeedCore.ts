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
    init: { signal: AbortSignal; headers: Record<string, string> },
  ) => Promise<{
    ok: boolean;
    status: number;
    headers: { get(name: string): string | null };
    text(): Promise<string>;
  }>;
  now: () => Date;
  /** Local YYYY-MM-DD. */
  today: () => string;
  tz?: string;
  timeoutMs?: number;
};

export const linkKey = (feedId: string) => `gas.feed.${feedId}`;

export type ReadResult =
  { ok: true; result: FeedResult } | { ok: false; message: string };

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
    const res = await deps.fetch(url, {
      signal: abort.signal,
      headers: { Accept: "text/calendar" },
    });
    if (!res.ok)
      return {
        ok: false,
        message: `${host} answered with an error (${res.status}). Check the link in its app.`,
      };
    // Review (run 139): a declared size over the limit is refused before the body is read into memory.
    const declared = Number(res.headers.get("content-length") ?? 0);
    const text = declared > MAX_FEED_BYTES ? "" : await res.text();
    if (declared > MAX_FEED_BYTES || text.length > MAX_FEED_BYTES)
      return {
        ok: false,
        message: `${host} sent a calendar too large to read.`,
      };
    if (!text.includes("BEGIN:VCALENDAR"))
      return { ok: false, message: `${host} did not send a calendar.` };
    return {
      ok: true,
      result: parseFeed(text, { source, today: deps.today(), tz: deps.tz }),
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
    await deps.state.update((s) => ({
      feeds: [...s.feeds, meta],
      shifts: withFeedShifts(s, id, result.shifts),
    }));
  } catch (e) {
    await deps.links.removeItem(linkKey(id)).catch(() => undefined);
    throw e;
  }
  return meta;
}

/** Read one connected feed again. A failure keeps the last good shifts and records when it failed. */
export async function refreshFeed(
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
  await deps.state.update((s) => ({
    feeds: s.feeds.map((f) =>
      f.id !== feedId
        ? f
        : r.ok
          ? { ...f, updatedAt: at, failedAt: undefined }
          : { ...f, failedAt: at },
    ),
    shifts: r.ok ? withFeedShifts(s, feedId, r.result.shifts) : s.shifts,
  }));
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
