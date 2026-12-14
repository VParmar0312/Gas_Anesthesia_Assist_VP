#!/usr/bin/env node
// S-055: save a tool favorite on its page, see it on Today, open it; 8 favorites show 6 + "All favorites (8)".
// Usage: node scripts/favorites-check.js expo/dist (exits 1 on a failure)
const http = require("http"), fs = require("fs"), path = require("path");
const { chromium } = require(path.join(__dirname, "..", "expo", "node_modules", "playwright"));
const dist = path.resolve(process.argv[2] || "expo/dist");
const server = http.createServer((q, r) => { let f = path.join(dist, decodeURIComponent(q.url.split("?")[0])); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { const h = f + ".html"; f = fs.existsSync(h) ? h : path.join(dist, "index.html"); } r.setHeader("content-type", { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" }[path.extname(f)] || "application/octet-stream"); fs.createReadStream(f).pipe(r); });
server.listen(0, async () => {
  const base = `http://localhost:${server.address().port}`;
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 375, height: 667 }, reducedMotion: "reduce" })).newPage();
  const out = [];
  await page.goto(base + "/tool/apfel", { waitUntil: "networkidle" }); await page.waitForTimeout(1200);
  await page.getByRole("button", { name: "Save favorite", exact: true }).click(); await page.waitForTimeout(500);
  out.push(["tool page toggles", await page.getByRole("button", { name: "Remove favorite", exact: true }).count() === 1]);
  await page.goto(base + "/today", { waitUntil: "networkidle" }); await page.waitForTimeout(1200);
  const title = await page.evaluate(() => JSON.parse(localStorage.getItem("gas:preferences:v1")).data.favorites);
  out.push(["saved", JSON.stringify(title) === '["apfel"]']);
  const chip = page.getByRole("button", { name: /Apfel/i }).filter({ visible: true });
  await chip.first().scrollIntoViewIfNeeded().catch(() => {});
  out.push(["chip on Today", await chip.count() === 1]);
  const before = page.url(); await chip.first().click(); await page.waitForTimeout(1200);
  out.push(["chip opens tool", /\/tool\/apfel/.test(page.url())]);
  await page.evaluate(() => { const k = "gas:preferences:v1"; const v = JSON.parse(localStorage.getItem(k)); v.data.favorites = ["apfel", "rcri", "stop-bang", "crcl", "ebv", "mac-age", "burns", "qtc"]; localStorage.setItem(k, JSON.stringify(v)); });
  await page.goto(base + "/today", { waitUntil: "networkidle" }); await page.waitForTimeout(1500);
  out.push(["8 saved: All favorites (8)", await page.getByRole("button", { name: "All favorites (8)" }).count() === 1]);
  out.push(["8 saved: 7th not shown", await page.getByRole("button", { name: /burns/i }).count() === 0]);
  for (const [k, v] of out) console.log(v ? "OK  " : "FAIL", k);
  await browser.close(); server.close(); process.exit(out.every(([, v]) => v) ? 0 : 1);
});
