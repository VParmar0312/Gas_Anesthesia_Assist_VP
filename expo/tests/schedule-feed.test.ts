// K-33, K-34 (packet 027): connect a calendar link, preview, save, refresh (and fail), disconnect, against a local
// fixture server. The link's token must never reach the store, a message or the console. Synthetic feeds only.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { Store } from "../services/store";
import {
  connectFeed,
  disconnectFeed,
  linkKey,
  readFeed,
  refreshDue,
  refreshFeed,
  type FeedDeps,
} from "../services/scheduleFeedCore";
import {
  emptySchedule,
  feedLabel,
  feedStatus,
  isScheduleState,
  nextDays,
  previewLine,
  withFeedShifts,
  type ScheduleState,
} from "../content/scheduleFeeds";

const TOKEN = "s3cr3tTOKENsynthetic9876";
const ev = (...l: string[]) => ["BEGIN:VEVENT", ...l, "END:VEVENT"].join("\r\n");
const feed = (...events: string[]) =>
  ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Synthetic//EN", ...events, "END:VCALENDAR"].join("\r\n");
const FEED = feed(
  ev("UID:r1", "DTSTART;VALUE=DATE:20270104", "DTEND;VALUE=DATE:20270201", "SUMMARY:CA-2 OB Anesthesia Rotation"),
  ev("UID:c1", "DTSTART;TZID=America/New_York:20270111T170000", "DTEND;TZID=America/New_York:20270112T070000", "SUMMARY:OB Night Call", "LOCATION:Main", "DESCRIPTION:MRN 4417726 synthetic"),
  ev("UID:o1", "DTSTART;VALUE=DATE:20270113", "DTEND;VALUE=DATE:20270114", "SUMMARY:Vacation"),
  ev("UID:p1", "DTSTART;VALUE=DATE:20270112", "DTEND;VALUE=DATE:20270113", "SUMMARY:MRN 5512093 add-on"),
);

let status = 200;
let body = FEED;
let base = "";
const seen: string[] = [];
const server = http.createServer((q, r) => {
  seen.push(q.url ?? "");
  if (q.url?.startsWith("/endless/")) {
    // A chunked response with no content-length that passes the size cap and never ends on its own.
    r.statusCode = 200;
    r.setHeader("content-type", "text/calendar");
    r.write("BEGIN:VCALENDAR\r\n");
    const chunk = "X-SYNTHETIC:".padEnd(64 * 1024, "a");
    let sent = 0;
    const pump = () => {
      while (sent < 6_000_000 && !r.destroyed) {
        sent += chunk.length;
        if (!r.write(chunk)) return void r.once("drain", pump);
      }
    };
    pump();
    return;
  }
  r.statusCode = status;
  r.setHeader("content-type", "text/calendar");
  r.end(body);
});
before(() => new Promise<void>((done) => server.listen(0, "127.0.0.1", () => {
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  done();
})));
after(() => new Promise<void>((done) => {
  server.closeAllConnections();
  server.close(() => done());
}));

function memory() {
  const m = new Map<string, string>();
  return {
    m,
    kv: {
      getItem: async (k: string) => m.get(k) ?? null,
      setItem: async (k: string, v: string) => void m.set(k, v),
      removeItem: async (k: string) => void m.delete(k),
    },
  };
}

function deps(over: Partial<FeedDeps> = {}) {
  const links = memory();
  const disk = memory();
  let clock = Date.parse("2027-01-10T15:00:00Z");
  const d: FeedDeps = {
    links: links.kv,
    state: new Store<ScheduleState>(disk.kv, "gas:schedule:v1", emptySchedule, isScheduleState),
    // The fixture stands in for the vendor: https://cal.qgenda.com/... is served by the local server.
    // K-52: the stand-in reports the https address asked for, as the vendor would; the local server itself is http.
    fetch: async (url, init) => {
      const r = await fetch(url.replace(/^https:\/\/[^/]+/, base), init);
      return { ok: r.ok, status: r.status, url, headers: r.headers, text: () => r.text(), body: r.body };
    },
    now: () => new Date(clock),
    today: () => "2027-01-10",
    tz: "America/New_York",
    ...over,
  };
  return { d, links: links.m, disk: disk.m, tick: (ms: number) => (clock += ms) };
}
const LINK = `webcal://cal.qgenda.com/ical/${TOKEN}/feed.ics`;

test("K-34: connect, preview and save; the link is in the Keychain only, never in the store", async () => {
  status = 200; body = FEED;
  const { d, links, disk } = deps();
  const r = await readFeed(LINK, "preview", d);
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.equal(seen.at(-1), `/ical/${TOKEN}/feed.ics`, "the webcal link is fetched as https at the same path");
  assert.equal(previewLine(r.result), "Found 3 assignments, Jan 2027 to Jan 2027: 1 rotation, 1 call shift, 1 day off. 1 event that looked like patient details left out.");
  assert.deepEqual(nextDays(r.result.shifts, "2027-01-10").map((x) => x.line), [
    "CA-2 OB Anesthesia Rotation", "OB Night Call · 17:00 to 07:00 · Main", "CA-2 OB Anesthesia Rotation", "Off", "CA-2 OB Anesthesia Rotation", "CA-2 OB Anesthesia Rotation", "CA-2 OB Anesthesia Rotation",
  ]);
  const meta = await connectFeed(LINK, r.result, d);
  assert.equal(meta.label, "QGenda");
  assert.equal(links.get(linkKey(meta.id)), `https://cal.qgenda.com/ical/${TOKEN}/feed.ics`);
  const saved = [...disk.values()].join("\n");
  assert.ok(saved.length > 0);
  assert.ok(!saved.includes(TOKEN), "no token in the store");
  assert.ok(!saved.includes("4417726") && !saved.includes("5512093"), "no synthetic MRN kept, from DESCRIPTION or SUMMARY");
  assert.ok(d.state.snapshot().data.shifts.every((s) => s.source === meta.id && s.id.startsWith(`${meta.id}|`)));
});

test("K-34: a refresh that fails keeps the last good copy and says so with the host only", async () => {
  status = 200; body = FEED;
  const { d, tick } = deps();
  const r = await readFeed(LINK, "preview", d);
  assert.ok(r.ok);
  if (!r.ok) return;
  const meta = await connectFeed(LINK, r.result, d);
  const before = d.state.snapshot().data.shifts;
  status = 503;
  tick(60_000);
  const f = await refreshFeed(meta.id, d);
  assert.equal(f.ok, false);
  if (!f.ok) {
    assert.match(f.message, /^cal\.qgenda\.com answered with an error \(503\)/);
    assert.ok(!f.message.includes(TOKEN));
  }
  const after = d.state.snapshot().data;
  assert.deepEqual(after.shifts, before);
  assert.match(feedStatus(after.feeds[0], "2027-01-10"), /^Could not read it at \d\d:\d\d; showing the copy from \d\d:\d\d$/);
  status = 200;
  tick(60_000);
  assert.ok((await refreshFeed(meta.id, d)).ok);
  assert.equal(d.state.snapshot().data.feeds[0].failedAt, undefined);
});

test("K-34: an unreachable host, a timeout or a thrown error never shows or logs the link", async () => {
  const logged: string[] = [];
  const keep = { log: console.log, warn: console.warn, error: console.error };
  for (const k of ["log", "warn", "error"] as const) console[k] = (...a: unknown[]) => void logged.push(a.map(String).join(" "));
  try {
    const { d } = deps({ fetch: async (url) => { throw new TypeError(`fetch failed for ${url}`); } });
    const r = await readFeed(LINK, "x", d);
    assert.equal(r.ok, false);
    if (!r.ok) assert.equal(r.message, "Could not reach cal.qgenda.com. Check the connection and try again.");
    const slow = deps({ timeoutMs: 20, fetch: (_u, init) => new Promise((_, no) => init.signal.addEventListener("abort", () => no(Error(`aborted ${LINK}`)))) });
    const t = await readFeed(LINK, "x", slow.d);
    assert.equal(t.ok, false);
    if (!t.ok) assert.ok(!t.message.includes(TOKEN));
  } finally {
    Object.assign(console, keep);
  }
  assert.ok(!logged.join("\n").includes(TOKEN), "nothing logged holds the token");
});

test("K-34: disconnect removes the link and that feed's assignments, and keeps another feed's", async () => {
  status = 200; body = FEED;
  const { d, links, tick } = deps();
  const r = await readFeed(LINK, "p", d);
  assert.ok(r.ok);
  if (!r.ok) return;
  const a = await connectFeed(LINK, r.result, d);
  tick(1000);
  const b = await connectFeed("https://calendar.google.com/calendar/ical/synthetic/basic.ics", r.result, d);
  assert.equal(b.label, "Google Calendar");
  await disconnectFeed(a.id, d);
  const s = d.state.snapshot().data;
  assert.deepEqual(s.feeds.map((f) => f.id), [b.id]);
  assert.ok(s.shifts.length > 0 && s.shifts.every((x) => x.source === b.id));
  assert.equal(links.has(linkKey(a.id)), false);
  assert.equal(links.has(linkKey(b.id)), true);
});

test("K-34 (D-63): feeds are read again only once 6 hours have passed, unless forced", async () => {
  status = 200; body = FEED;
  const { d, tick } = deps();
  const r = await readFeed(LINK, "p", d);
  assert.ok(r.ok);
  if (!r.ok) return;
  await connectFeed(LINK, r.result, d);
  const n = seen.length;
  tick(5 * 3600_000);
  assert.equal(await refreshDue(d), 0);
  assert.equal(await refreshDue(d, true), 1);
  tick(6 * 3600_000);
  assert.equal(await refreshDue(d), 1);
  assert.equal(seen.length, n + 2);
});

test("K-34: no Keychain, no connection; plain http and other text are refused before any request", async () => {
  const { d } = deps({ links: null });
  await assert.rejects(connectFeed(LINK, { shifts: [], skipped: { noDate: 0, looksLikePatient: 0, cancelled: 0 } }, d), /cannot keep a calendar link safely/);
  const n = seen.length;
  for (const bad of [`http://cal.qgenda.com/ical/${TOKEN}`, "OB call Tuesday", ""]) {
    const r = await readFeed(bad, "x", deps().d);
    assert.equal(r.ok, false);
    if (!r.ok) assert.ok(!r.message.includes(TOKEN));
  }
  assert.equal(seen.length, n);
  body = "<html>sign in</html>";
  const h = await readFeed(LINK, "x", deps().d);
  assert.equal(h.ok, false);
  if (!h.ok) assert.equal(h.message, "cal.qgenda.com did not send a calendar.");
  body = FEED;
});

test("K-34: the schedule store refuses a value that carries a link; labels come from the host only", () => {
  const feedMeta = { id: "feed-1", label: "QGenda", host: "cal.qgenda.com", connectedAt: "2027-01-10T15:00:00.000Z", updatedAt: "2027-01-10T15:00:00.000Z" };
  assert.equal(isScheduleState({ feeds: [feedMeta], shifts: [] }), true);
  assert.equal(isScheduleState({ feeds: [{ ...feedMeta, link: LINK }], shifts: [] }), false);
  assert.equal(isScheduleState({ feeds: [{ ...feedMeta, url: LINK }], shifts: [] }), false);
  assert.equal(feedLabel("www.amion.com"), "Amion");
  assert.equal(feedLabel("outlook.office365.com"), "Outlook");
  assert.equal(feedLabel("notqgenda.com"), "notqgenda.com");
});

test("K-33: no feed file calls the console, and only the Keychain is given the link", async () => {
  const { readFileSync } = await import("node:fs");
  const { join } = await import("node:path");
  const files = ["services/scheduleFeedCore.ts", "services/scheduleFeed.ts", "features/schedule/ConnectSchedule.tsx", "features/schedule/useFeedRefresh.ts", "content/scheduleFeeds.ts"];
  for (const f of files) assert.doesNotMatch(readFileSync(join(__dirname, "..", f), "utf8"), /console\./, f);
  const core = readFileSync(join(__dirname, "..", "services/scheduleFeedCore.ts"), "utf8");
  assert.deepEqual([...core.matchAll(/setItem\((.*)\);/g)].map((m) => m[1]), ["linkKey(id), url"]);
  assert.doesNotMatch(readFileSync(join(__dirname, "..", "services/scheduleFeed.ts"), "utf8"), /AsyncStorage/);
});

test("K-34 (D-63): pulling down on Rotations reads every connected calendar again; other screens have no pull", async () => {
  const { readFileSync } = await import("node:fs");
  const { join } = await import("node:path");
  const flat = (f: string) => readFileSync(join(__dirname, "..", f), "utf8").replace(/\s+/g, " ");
  assert.match(flat("app/(tabs)/log/rotations.tsx"), /onRefresh=\{ deps\.links && schedule\.data\.feeds\.length \? \(\) => refreshDue\(deps, true\) : undefined \}/);
  assert.match(flat("components/ui/index.tsx"), /refreshControl=\{ onRefresh \? \( <RefreshControl/);
});

test("K-34 review: a declared size over the limit is refused without reading the body; Disconnect shows a failure", async () => {
  let read = false;
  const { d } = deps({
    fetch: async () => ({ ok: true, status: 200, headers: { get: (n: string) => (n === "content-length" ? "9000000" : null) }, text: async () => { read = true; return ""; } }),
  });
  const r = await readFeed(LINK, "x", d);
  assert.equal(r.ok, false);
  if (!r.ok) assert.equal(r.message, "cal.qgenda.com sent a calendar too large to read.");
  assert.equal(read, false);
  const { readFileSync } = await import("node:fs");
  const { join } = await import("node:path");
  const ui = readFileSync(join(__dirname, "..", "features/schedule/ConnectSchedule.tsx"), "utf8").replace(/\s+/g, " ");
  assert.match(ui, /<AsyncButton subtle title=\{`Disconnect \$\{f\.label\}`\} action=\{async \(\) => \{ await disconnectFeed/);
});

test("K-34 review: a refresh that finishes after Disconnect writes nothing back", async () => {
  status = 200; body = FEED;
  let release = () => {};
  const gate = new Promise<void>((go) => (release = go));
  let slow = false;
  const { d } = deps();
  const real = d.fetch;
  d.fetch = async (url, init) => {
    if (slow) await gate;
    return real(url, init);
  };
  const r = await readFeed(LINK, "p", d);
  assert.ok(r.ok);
  if (!r.ok) return;
  const meta = await connectFeed(LINK, r.result, d);
  slow = true;
  const pending = refreshFeed(meta.id, d);
  await new Promise((t) => setTimeout(t, 20));
  await disconnectFeed(meta.id, d);
  release();
  await pending;
  assert.deepEqual(d.state.snapshot().data, { feeds: [], shifts: [] }, "no orphan shifts after Disconnect");
});

test("K-34 review: shifts are never kept for a feed that is not connected", () => {
  const shift = { id: "x|u|2027-01-04", date: "2027-01-04", end: "2027-01-05", allDay: true, kind: "rotation", service: "Other", title: "Synthetic", source: "feed-gone" } as const;
  assert.deepEqual(withFeedShifts({ feeds: [], shifts: [shift] }, "feed-new", [shift]), []);
});

test("K-34 review: overlapping refreshes of one feed share one request", async () => {
  status = 200; body = FEED;
  let calls = 0;
  const { d } = deps();
  const real = d.fetch;
  const r = await readFeed(LINK, "p", d);
  assert.ok(r.ok);
  if (!r.ok) return;
  const meta = await connectFeed(LINK, r.result, d);
  d.fetch = async (url, init) => {
    calls++;
    await new Promise((t) => setTimeout(t, 20));
    return real(url, init);
  };
  const [a, b] = await Promise.all([refreshFeed(meta.id, d), refreshFeed(meta.id, d)]);
  assert.equal(calls, 1);
  assert.ok(a.ok && b.ok);
  assert.ok((await refreshFeed(meta.id, d)).ok);
  assert.equal(calls, 2, "a later refresh reads again");
});

test("K-34 review: a chunked body past the size cap is stopped while it streams", async () => {
  const { d } = deps({
    timeoutMs: 3000,
    fetch: async (url, init) => {
      const r = await fetch(url.replace(/^https:\/\/[^/]+/, `${base}/endless`), init);
      return { ok: r.ok, status: r.status, url, headers: r.headers, text: () => r.text(), body: r.body };
    },
  });
  const r = await readFeed(LINK, "x", d);
  assert.equal(r.ok, false);
  if (!r.ok) assert.equal(r.message, "cal.qgenda.com sent a calendar too large to read.");
});

test("K-34 review: without a stream, the size cap counts UTF-8 bytes, not characters", async () => {
  const big = `BEGIN:VCALENDAR\r\nX-SYNTHETIC:${"\u00e9".repeat(2_600_000)}\r\nEND:VCALENDAR`;
  const { d } = deps({
    fetch: async () => ({ ok: true, status: 200, headers: { get: () => null }, text: async () => big }),
  });
  const r = await readFeed(LINK, "x", d);
  assert.equal(r.ok, false);
  if (!r.ok) assert.equal(r.message, "cal.qgenda.com sent a calendar too large to read.");
});

test("K-34 review: a long host gets a label the store accepts", async () => {
  status = 200; body = FEED;
  const host = `${"a".repeat(60)}.${"b".repeat(60)}.example.org`;
  assert.ok(feedLabel(host).length <= 80);
  assert.equal(feedLabel("cal.example.org"), "cal.example.org");
  const { d } = deps();
  const link = `https://${host}/ical/${TOKEN}/feed.ics`;
  const r = await readFeed(link, "p", d);
  assert.ok(r.ok);
  if (!r.ok) return;
  const meta = await connectFeed(link, r.result, d);
  assert.equal(meta.host, host);
  assert.ok(isScheduleState(d.state.snapshot().data));
});

test("K-52: a redirect onto plain http is refused and the message names only the first host", async () => {
  const { d } = deps({
    fetch: async (url) => ({
      ok: true,
      status: 200,
      url: url.replace(/^https:/, "http:"),
      headers: { get: () => null },
      text: async () => "BEGIN:VCALENDAR\r\nEND:VCALENDAR",
    }),
  });
  const r = await readFeed(LINK, "feed-1", d);
  assert.equal(r.ok, false);
  if (!r.ok) {
    assert.match(r.message, /^cal\.qgenda\.com sent the calendar to an insecure address/);
    assert.doesNotMatch(r.message, new RegExp(TOKEN));
  }
  // an https redirect to another host is followed (calendar services use them)
  const ok = await readFeed(LINK, "feed-1", deps({ fetch: async () => ({ ok: true, status: 200, url: "https://cdn.example.org/x.ics", headers: { get: () => null }, text: async () => "BEGIN:VCALENDAR\r\nEND:VCALENDAR" }) }).d);
  assert.equal(ok.ok, true);
});
