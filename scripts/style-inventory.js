#!/usr/bin/env node
/**
 * Y-02: count the distinct type sizes, weights, text and background colours, corner radii and spacing values that
 * the web export actually renders, per scheme, across the B-21 routes. The design system v2 (Y-09) is measured against
 * these counts. Reads computed styles of visible elements; writes nothing to the app.
 *
 *   node scripts/style-inventory.js expo/dist [--json out.json] [--routes /a,/b]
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
const ROUTES = opt(
  "routes",
  [
    "/today", "/plan", "/or", "/or/tools", "/or/crisis/malignant-hyperthermia", "/log", "/log/new-case", "/library",
    "/library/setup-lap-chole", "/library/drug-1", "/tool/apfel", "/case/new", "/paste-plan", "/today/pediatric-setup",
    "/account", "/appstore/calculators", "/appstore/pediatric", "/appstore/airway", "/appstore/references",
    "/appstore/crisis", "/appstore/crisis/malignant-hyperthermia",
  ].join(","),
).split(",");
const jsonOut = opt("json", null);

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
    const out = {};
    for (const scheme of ["light", "dark"]) {
      const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, colorScheme: scheme });
      const tally = { fontSize: {}, fontWeight: {}, fontFamily: {}, color: {}, background: {}, radius: {}, padding: {}, gap: {} };
      const bump = (k, v, route) => {
        if (v === undefined || v === null || v === "") return;
        const t = (tally[k][v] ??= { n: 0, routes: new Set() });
        t.n++;
        t.routes.add(route);
      };
      for (const route of ROUTES) {
        const page = await ctx.newPage();
        await page.goto(base + route, { waitUntil: "networkidle" });
        await waitForScreen(page, route);
        await page.waitForTimeout(400);
        const rows = await page.evaluate(() => {
          const res = [];
          for (const el of document.querySelectorAll("body *")) {
            const r = el.getBoundingClientRect();
            if (!r.width || !r.height) continue;
            const s = getComputedStyle(el);
            if (s.visibility === "hidden" || s.display === "none" || Number(s.opacity) === 0) continue;
            const ownText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
            res.push({
              text: ownText,
              fontSize: ownText ? s.fontSize : null,
              fontWeight: ownText ? s.fontWeight : null,
              fontFamily: ownText ? s.fontFamily.split(",")[0].replace(/"/g, "").trim() : null,
              color: ownText ? s.color : null,
              background: s.backgroundColor !== "rgba(0, 0, 0, 0)" ? s.backgroundColor : null,
              radius: s.borderTopLeftRadius !== "0px" ? s.borderTopLeftRadius : null,
              padding: [s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft].filter((p) => p !== "0px").join(" ") || null,
              gap: s.rowGap && s.rowGap !== "normal" && s.rowGap !== "0px" ? s.rowGap : null,
            });
          }
          return res;
        });
        for (const r of rows) for (const k of Object.keys(tally)) bump(k, r[k], route);
        await page.close();
      }
      await ctx.close();
      out[scheme] = Object.fromEntries(
        Object.entries(tally).map(([k, m]) => [
          k,
          Object.entries(m)
            .map(([v, t]) => ({ value: v, uses: t.n, routes: t.routes.size }))
            .sort((a, b) => b.uses - a.uses),
        ]),
      );
    }
    await browser.close();
    server.close();
    for (const scheme of Object.keys(out)) {
      console.log(`== ${scheme} (${ROUTES.length} routes, 393x852)`);
      for (const [k, list] of Object.entries(out[scheme]))
        console.log(
          `${k}: ${list.length} distinct; top ${list
            .slice(0, 8)
            .map((x) => `${x.value} (${x.uses})`)
            .join(", ")}`,
        );
    }
    if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify(out, null, 1));
  });
