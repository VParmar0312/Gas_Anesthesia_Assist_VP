#!/usr/bin/env node
/**
 * B-20d: walk every route of the web export twice, on a clean phone (every store empty) and with every gas:* store
 * damaged, and record per route: page errors, the visible text length, whether an empty-state or storage notice is
 * shown, and a screenshot of the damaged state. Synthetic: no case data is written; "damaged" is the text "{not json"
 * in each store key, which services/store.ts must report and never overwrite.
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
  "/case/new", "/case/missing-case", "/file/missing-case", "/case-plan", "/paste-plan", "/pre-chart", "/board",
  "/weekly-review", "/my-checklists", "/my-checklists/missing-list", "/account", "/catalogue", "/airway-assessment",
  "/pediatric-setup", "/preflight", "/new-case", "/appstore/calculators", "/appstore/pediatric", "/appstore/airway",
  "/appstore/references", "/appstore/crisis", "/appstore/crisis/malignant-hyperthermia", "/no-such-page",
];
const KEYS = [
  "gas:cases:v1", "gas:acgme-cases:v1", "gas:acgme-trash:v1", "gas:rotations:v1", "gas:board:v1", "gas:targets:v1",
  "gas:siri-inbox:v1", "gas:ai-consent:v1", "gas:acgme-filing:v1", "gas:app-lock:v1", "gas:filing-reminder:v1",
  "gas:acgme-site:v1", "gas:case-templates:v1", "gas:cases-workspace:v1", "gas:attending-prefs:v1", "gas:drug-sets:v1",
  "gas:plan-templates:v1", "gas:phrases:v1", "gas:entry-notes:v1", "gas:my-checklists:v1", "gas:preferences:v1", "gas:checklist:v1",
  "gas:crisis:v1", "gas:pediatric:v1", "gas:searches:v1",
];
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
    for (const state of ["clean", "damaged"]) {
      const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 1 });
      if (state === "damaged")
        await ctx.addInitScript((keys) => keys.forEach((k) => localStorage.setItem(k, "{not json")), KEYS);
      for (const route of ROUTES) {
        const page = await ctx.newPage();
        const errors = [];
        page.on("pageerror", (e) => errors.push(e.message.slice(0, 120)));
        await page.goto(base + route, { waitUntil: "networkidle" });
        await waitForScreen(page, route);
        await page.waitForTimeout(500);
        const text = await page.evaluate(() => document.body.innerText);
        if (!text.trim()) errors.push("Empty screen after initial render");
        if (state === "damaged") {
          const changed = await page.evaluate(keys =>
            keys.filter(key => localStorage.getItem(key) !== "{not json"), KEYS);
          if (changed.length) errors.push("Damaged keys changed: " + changed.join(", "));
        }
        const row = {
          route,
          state,
          errors,
          chars: text.trim().length,
          empty: (text.match(EMPTY) || [""])[0],
          notice: text.includes("Gas could not read"),
          other: (text.match(/(damaged data|Storage unavailable|Unsupported or damaged)[^\n]{0,60}/) || [""])[0],
        };
        if (shots && state === "damaged")
          await page.screenshot({ path: path.join(shots, route.replace(/\//g, "_").replace(/^_/, "") + ".png") });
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
    console.log(`routes ${ROUTES.length}, states 2, rows with page errors ${errs}`);
    if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify(rows, null, 1));
    process.exitCode = errs ? 1 : 0;
  });
