#!/usr/bin/env node
/**
 * B-20d: walk every route of the web export on a clean phone (every store empty), with every gas:* store damaged, and
 * (S-347, ADR-007) with one case record damaged and with the marker of the case records damaged. Per route it records
 * page errors, the visible text length, whether an empty-state or storage notice is shown, and a screenshot of the
 * damaged state. Synthetic: "damaged" is the text "{not json", which Gas must report and never overwrite. The two
 * record states hold two synthetic cases, of which one is damaged. S-870 (18): a loading shape still on screen once the
 * route has settled is an error too; /catalogue draws the shapes as samples.
 *
 *   node scripts/states-audit.js expo/dist [--json out.json] [--shots dir]
 */
const waitForScreen = require("./wait-for-screen");
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");

const dist = process.argv[2] || "expo/dist";
const opt = (k, d) => {
  const i = process.argv.indexOf(`--${k}`);
  return i > 0 ? process.argv[i + 1] : d;
};
const shots = opt("shots", null);
const jsonOut = opt("json", null);

const ROUTES = [
  "/today", "/today/about", "/plan", "/or", "/or/tools", "/or/block-checklist", "/or/crisis/malignant-hyperthermia",
  "/log", "/log/new-case", "/log/rotations", "/library", "/library/setup-lap-chole", "/library/drug-1", "/tool/apfel",
  "/attending/missing-attending", "/case/new", "/case/missing-case", "/file/missing-case", "/case-plan", "/paste-plan", "/pre-chart", "/board",
  "/weekly-review", "/my-checklists", "/my-checklists/missing-list", "/account", "/catalogue", "/airway-assessment",
  "/pediatric-setup", "/preflight", "/new-case", "/appstore/calculators", "/appstore/pediatric", "/appstore/airway",
  "/appstore/references", "/appstore/crisis", "/appstore/crisis/malignant-hyperthermia", "/no-such-page",
];
const KEYS = [
  "gas:cases:v1", "gas:rotations:v1", "gas:board:v1", "gas:targets:v1", "gas:starting-totals:v1",
  "gas:siri-inbox:v1", "gas:ai-consent:v1", "gas:app-lock:v1", "gas:filing-reminder:v1",
  "gas:acgme-site:v1", "gas:acgme-spellings:v1", "gas:case-templates:v1", "gas:attending-prefs:v1", "gas:drug-sets:v1",
  "gas:plan-templates:v1", "gas:phrases:v1", "gas:entry-notes:v1", "gas:my-checklists:v1", "gas:preferences:v1", "gas:checklist:v1",
  "gas:crisis:v1", "gas:pediatric:v1", "gas:searches:v1",
  ...Object.values(require("./case-storage").KEYS.old),
];
const { KEYS: CASES } = require("./case-storage");
const { unreadCaseSeed } = require("./synthetic-lists");
const [recordOne, recordTwo] = [1, 2].map((n) => `${CASES.record}${String(n).padStart(6, "0")}`);
const oneUnread = unreadCaseSeed();
/** What each state puts in storage, and the keys that must be as they were after each route. */
const STATES = {
  clean: { put: {}, keep: [] },
  damaged: { put: Object.fromEntries(KEYS.map((k) => [k, "{not json"])), keep: KEYS },
  "damaged record": { put: oneUnread, keep: [recordOne, recordTwo] },
  "damaged marker": { put: { ...oneUnread, [CASES.marker]: "{not json" }, keep: [CASES.marker, recordOne, recordTwo] },
};
/** A loading shape (components/ui/ScreenSkeleton.tsx, Skeleton.tsx). A progress bar has a value; a shape has none. */
const LOADING = '[role="progressbar"]:not([aria-valuenow])';
const SAMPLES = ["/catalogue"];
const EMPTY = /No [a-z ]+ yet|Nothing planned|not found|could not find|No matching|belong here|No lists yet/i;

const server = http
  .createServer((q, r) => {
    let f = path.join(dist, decodeURIComponent(q.url.split("?")[0]));
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) {
      const h = f + ".html";
      f = fs.existsSync(h) ? h : path.join(dist, "index.html");
    }
    fs.createReadStream(f).pipe(r);
  })
  .listen(0, async () => {
    const base = `http://localhost:${server.address().port}`;
    const browser = await chromium.launch();
    const rows = [];
    for (const [state, { put, keep }] of Object.entries(STATES)) {
      const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 1 });
      await ctx.addInitScript((put) => Object.entries(put).forEach(([k, v]) => localStorage.setItem(k, v)), put);
      for (const route of ROUTES) {
        const page = await ctx.newPage();
        const errors = [];
        page.on("pageerror", (e) => errors.push(e.message.slice(0, 120)));
        await page.goto(base + route, { waitUntil: "networkidle" });
        await waitForScreen(page, route);
        await page.waitForTimeout(500);
        const text = await page.evaluate(() => document.body.innerText);
        if (!text.trim()) errors.push("Empty screen after initial render");
        const loading = await page.locator(LOADING).filter({ visible: true }).evaluateAll((all) => all.map((e) => e.getAttribute("aria-label") || "no name"));
        if (loading.length && !SAMPLES.includes(route)) errors.push(`Still loading: ${loading.join(", ")}`);
        const changed = await page.evaluate(([put, keep]) => keep.filter((key) => localStorage.getItem(key) !== put[key]), [put, keep]);
        if (changed.length) errors.push("Damaged keys changed: " + changed.join(", "));
        // Today, the Log and a link to a case say it; the crisis pages open as ever.
        const say = { "damaged record": "1 case could not be read", "damaged marker": "Gas could not read your" }[state];
        if (say && ["/today", "/log", "/case/missing-case"].includes(route) && !text.includes(say)) errors.push(`No notice: ${say}`);
        const row = {
          route,
          state,
          errors,
          chars: text.trim().length,
          empty: (text.match(EMPTY) || [""])[0],
          notice: /Gas could not read|could not be read/.test(text),
          other: (text.match(/(damaged data|Storage unavailable|Unsupported or damaged)[^\n]{0,60}/) || [""])[0],
        };
        if (shots && state !== "clean")
          await page.screenshot({ path: path.join(shots, (state === "damaged" ? "" : state.replace(" ", "-") + "_") + route.replace(/\//g, "_").replace(/^_/, "") + ".png") });
        rows.push(row);
        await page.close();
      }
      await ctx.close();
    }
    await browser.close();
    server.close();
    console.log("state   | route | page errors | text chars | empty-state text | storage notice | other error text");
    for (const r of rows)
      console.log(
        [r.state, r.route, r.errors.length ? r.errors.join("; ") : 0, r.chars, r.empty || "-", r.notice ? "yes" : "-", r.other || "-"].join(" | "),
      );
    const errs = rows.filter((r) => r.errors.length).length;
    console.log(`routes ${ROUTES.length}, states ${Object.keys(STATES).length}, rows with page errors ${errs}`);
    if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify(rows, null, 1));
    process.exitCode = errs ? 1 : 0;
  });
