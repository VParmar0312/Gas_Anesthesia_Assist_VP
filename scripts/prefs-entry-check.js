#!/usr/bin/env node
// S-049: on each tab root (and /or/tools, run 139) the header has one Preferences button (44 pt or larger) that opens Preferences & data, and
// Back from there returns to that tab. U1.8: Back is in the stack's bar, the kit's own "Back" where Preferences
// returns to another tab, else the stack's back button (a "Go back" link on the web). Plan > Crisis and Log > Crisis
// show a Back that leaves the crisis list, and the bar's Crisis looks the same on a tab root and on Preferences. Usage: node scripts/prefs-entry-check.js expo/dist (exits 1 on a failure)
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
    let backTo = ""; if (opened) { await page.getByRole("button", { name: "Back", exact: true }).or(page.getByRole("link", { name: "Go back", exact: true })).filter({ visible: true }).first().click(); await page.waitForTimeout(1000); backTo = new URL(page.url()).pathname; }
    const ok = n === 1 && opened && box.width >= 44 && box.height >= 44 && backTo === route;
    if (!ok) failed++;
    console.log(`${ok ? "OK  " : "FAIL"} ${route}: Preferences button ${n}, ${box ? `${Math.round(box.width)}x${Math.round(box.height)}` : "none"}, opens ${opened}, Back returns to ${backTo || "nothing"}`);
  }
  // U1.8 review: the crisis list opened from another tab is first in the OR stack, so the stack draws no Back; the kit's
  // Back must be there and leave the list for a tab root (where router.back() lands, as before U1.8).
  const back = () => page.getByRole("button", { name: "Back", exact: true }).or(page.getByRole("link", { name: "Go back", exact: true })).filter({ visible: true });
  const crisisLook = async () => page.getByRole("button", { name: "Crisis", exact: true }).filter({ visible: true }).first()
    .evaluate((e) => { const c = getComputedStyle(e); return `${c.backgroundColor} ${c.borderTopColor} ${Math.round(e.getBoundingClientRect().height)}`; }).catch(() => "none");
  const looks = {};
  for (const route of ["/plan", "/log"]) {
    await page.goto(base + route, { waitUntil: "networkidle" }); await page.waitForTimeout(1200);
    looks[route] = await crisisLook();
    const c = page.getByRole("button", { name: "Crisis", exact: true }).filter({ visible: true });
    const nc = await c.count(); if (nc) { await c.first().click(); await page.waitForTimeout(1200); }
    const at = new URL(page.url()).pathname, nb = await back().count();
    let backTo = ""; if (nb) { await back().first().click(); await page.waitForTimeout(1200); backTo = new URL(page.url()).pathname; }
    const ok = nc === 1 && at === "/or/crisis" && nb === 1 && ["/today", "/plan", "/or", "/log", "/library"].includes(backTo);
    if (!ok) failed++;
    console.log(`${ok ? "OK  " : "FAIL"} ${route} > Crisis: opens ${at}, Back ${nb}, Back goes to ${backTo || "nothing"}`);
  }
  // One Crisis control: the same look on a tab root and a pushed screen (Preferences).
  await page.goto(base + "/today/about", { waitUntil: "networkidle" }); await page.waitForTimeout(1200);
  looks["/today/about"] = await crisisLook();
  const same = new Set(Object.values(looks)).size === 1 && !Object.values(looks).includes("none");
  if (!same) failed++;
  console.log(`${same ? "OK  " : "FAIL"} Crisis looks the same on ${Object.keys(looks).join(", ")}: ${Object.entries(looks).map(([r, l]) => `${r} ${l}`).join("; ")}`);
  await browser.close(); server.close();
  process.exit(failed ? 1 : 0);
});
