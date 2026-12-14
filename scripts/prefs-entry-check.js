#!/usr/bin/env node
// S-049: on each tab root (and /or/tools, run 139) the header has one Preferences button (44 pt or larger) that opens Preferences & data, and
// Back from there returns to that tab. Usage: node scripts/prefs-entry-check.js expo/dist (exits 1 on a failure)
const http = require("http"), fs = require("fs"), path = require("path");
const { chromium } = require(path.join(__dirname, "..", "expo", "node_modules", "playwright"));
let failed = 0;
const dist = path.resolve(process.argv[2] || "expo/dist");
const server = http.createServer((q, r) => { let f = path.join(dist, decodeURIComponent(q.url.split("?")[0])); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { const h = f + ".html"; f = fs.existsSync(h) ? h : path.join(dist, "index.html"); } r.setHeader("content-type", { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" }[path.extname(f)] || "application/octet-stream"); fs.createReadStream(f).pipe(r); });
server.listen(0, async () => {
  const base = `http://localhost:${server.address().port}`;
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 375, height: 667 }, reducedMotion: "reduce" })).newPage();
  for (const route of ["/today", "/plan", "/or", "/log", "/library", "/or/tools"]) {
    await page.goto(base + route, { waitUntil: "networkidle" }); await page.waitForTimeout(1200);
    const b = page.getByRole("button", { name: "Preferences", exact: true }).filter({ visible: true });
    const n = await b.count(); let box = null, opened = false;
    if (n) { box = await b.first().boundingBox(); await b.first().click(); opened = await page.getByText("Preferences & data").first().waitFor({ timeout: 5000 }).then(() => true, () => false); }
    let backTo = ""; if (opened) { await page.getByRole("button", { name: "‹ Back" }).first().click(); await page.waitForTimeout(1000); backTo = new URL(page.url()).pathname; }
    const ok = n === 1 && opened && box.width >= 44 && box.height >= 44 && backTo === route;
    if (!ok) failed++;
    console.log(`${ok ? "OK  " : "FAIL"} ${route}: Preferences button ${n}, ${box ? `${Math.round(box.width)}x${Math.round(box.height)}` : "none"}, opens ${opened}, Back returns to ${backTo || "nothing"}`);
  }
  await browser.close(); server.close();
  process.exit(failed ? 1 : 0);
});
